/* Runelift : serveur de notifications entre amis (Cloudflare Workers).
   Il ne connaît que : identifiant du joueur → adresses de notification de ses appareils (web, iPhone) ou jeton Google (appli Android). Aucun nom, aucun message gardé, aucun journal.
   Sécurité : le message est écrit dans Firestore AVEC le jeton de l'expéditeur. Ce sont donc les règles Firestore (ami, blocage, bannissement, 10 par jour)
   qui décident ; refusé = aucune notification. Le texte affiché est composé sur le téléphone qui reçoit (sw.js ; RLBgWorker.friendPush sur Android), jamais ici. */
const enc = new TextEncoder();
const b64 = u8 => { let s = ''; for (const c of new Uint8Array(u8)) s += String.fromCharCode(c); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const un64 = s => Uint8Array.from(atob(String(s).replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const cat = (...a) => { const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of a) { o.set(x, i); i += x.length; } return o; };
const TYPES = ['sh', 'req', 'add', 'acc', 'cheer', 'ch', 'cha', 'go'];
const HOSTS = /(^|\.)(push\.apple\.com|fcm\.googleapis\.com|push\.services\.mozilla\.com|notify\.windows\.com)$/;
const CORS = {'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Access-Control-Allow-Headers': 'authorization, content-type', 'Access-Control-Max-Age': '86400'};
const rep = (o, status = 200, h = {}) => new Response(JSON.stringify(o), {status, headers: {'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...CORS, ...h}});

/* Jeton Firebase : signature de Google, projet, dates */
let KEYS = null, KEYS_T = 0;
async function whoIs(req, env) {
  const tk = (req.headers.get('authorization') || '').replace(/^Bearer /, ''), p = tk.split('.'); if (p.length !== 3) return '';
  let h, c; try { h = JSON.parse(new TextDecoder().decode(un64(p[0]))); c = JSON.parse(new TextDecoder().decode(un64(p[1]))); } catch (e) { return ''; }
  const now = Date.now() / 1000; if (h.alg !== 'RS256' || c.aud !== env.PROJECT || c.iss !== 'https://securetoken.google.com/' + env.PROJECT || !(c.exp > now) || !(c.iat < now + 300) || !okId(c.sub)) return '';
  if (!KEYS || Date.now() - KEYS_T > 36e5 || !KEYS.some(k => k.kid === h.kid)) { const r = await fetch('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'); if (!r.ok) return ''; KEYS = (await r.json()).keys; KEYS_T = Date.now(); }
  const k = KEYS.find(x => x.kid === h.kid); if (!k) return '';
  const key = await crypto.subtle.importKey('jwk', k, {name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256'}, false, ['verify']);
  return await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, un64(p[2]), enc.encode(p[0] + '.' + p[1])) ? c.sub : '';
}
const okId = s => typeof s === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(s);
const okEnd = e => { try { const u = new URL(e); return e.length < 1000 && u.protocol === 'https:' && HOSTS.test(u.hostname); } catch (x) { return false; } };

/* Clé VAPID : clé privée dans le secret VAPID_JWK, la clé publique en est tirée */
const pubOf = jwk => cat(new Uint8Array([4]), un64(jwk.x), un64(jwk.y));
async function vapid(env, endpoint) {
  const jwk = JSON.parse(env.VAPID_JWK), key = await crypto.subtle.importKey('jwk', jwk, {name: 'ECDSA', namedCurve: 'P-256'}, false, ['sign']);
  const t = b64(enc.encode(JSON.stringify({typ: 'JWT', alg: 'ES256'}))) + '.' + b64(enc.encode(JSON.stringify({aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: 'mailto:runelift.app@gmail.com'})));
  return `vapid t=${t}.${b64(await crypto.subtle.sign({name: 'ECDSA', hash: 'SHA-256'}, key, enc.encode(t)))}, k=${b64(pubOf(jwk))}`;
}
/* Chiffrement du contenu (RFC 8291, aes128gcm) : seul le téléphone qui reçoit peut le lire */
async function hkdf(salt, ikm, info, bits) { const k = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']); return new Uint8Array(await crypto.subtle.deriveBits({name: 'HKDF', hash: 'SHA-256', salt, info}, k, bits)); }
export async function seal(p256dh, auth, text) {
  const ua = un64(p256dh), me = await crypto.subtle.generateKey({name: 'ECDH', namedCurve: 'P-256'}, true, ['deriveBits']), mine = new Uint8Array(await crypto.subtle.exportKey('raw', me.publicKey));
  const pub = await crypto.subtle.importKey('raw', ua, {name: 'ECDH', namedCurve: 'P-256'}, false, []), sec = new Uint8Array(await crypto.subtle.deriveBits({name: 'ECDH', public: pub}, me.privateKey, 256));
  const ikm = await hkdf(un64(auth), sec, cat(enc.encode('WebPush: info\0'), ua, mine), 256), salt = crypto.getRandomValues(new Uint8Array(16));
  const cek = await crypto.subtle.importKey('raw', await hkdf(salt, ikm, enc.encode('Content-Encoding: aes128gcm\0'), 128), 'AES-GCM', false, ['encrypt']), iv = await hkdf(salt, ikm, enc.encode('Content-Encoding: nonce\0'), 96);
  return cat(salt, new Uint8Array([0, 0, 16, 0, 65]), mine, new Uint8Array(await crypto.subtle.encrypt({name: 'AES-GCM', iv}, cek, cat(enc.encode(text), new Uint8Array([2])))));
}

/* Appli Android : envoi par Google (FCM). Secret FCM_SA {client_email, private_key} : un compte de service qui peut SEULEMENT envoyer des notifications
   (publier.mjs refuse une clé plus puissante). Sans lui, les jetons sont gardés mais rien ne part, et l'appli continue de vérifier elle-même. */
const okTok = s => typeof s === 'string' && /^[\w:-]{60,400}$/.test(s);
let GTK = '', GT = 0;
async function gToken(env) {
  if (GTK && Date.now() < GT) return GTK;
  const kept = await env.SUBS.get('fcm', 'json'); if (kept && Date.now() < kept.x) { GTK = kept.k; GT = kept.x; return GTK; }
  const sa = JSON.parse(env.FCM_SA), now = Math.floor(Date.now() / 1000), der = Uint8Array.from(atob(sa.private_key.replace(/-----[^-]+-----|\s/g, '')), c => c.charCodeAt(0));
  const key = await crypto.subtle.importKey('pkcs8', der, {name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256'}, false, ['sign']), aud = 'https://oauth2.googleapis.com/token';
  const t = b64(enc.encode(JSON.stringify({alg: 'RS256', typ: 'JWT'}))) + '.' + b64(enc.encode(JSON.stringify({iss: sa.client_email, scope: 'https://www.googleapis.com/auth/firebase.messaging', aud, iat: now, exp: now + 3600})));
  const r = await fetch(aud, {method: 'POST', headers: {'Content-Type': 'application/x-www-form-urlencoded'}, body: 'grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer&assertion=' + t + '.' + b64(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, enc.encode(t)))});
  if (!r.ok) throw new Error('google ' + r.status); const j = await r.json(); GTK = j.access_token; GT = Date.now() + 3e6; await env.SUBS.put('fcm', JSON.stringify({k: GTK, x: GT}), {expirationTtl: 3600}); return GTK;
}
/* Message sans aucun texte : l'APK (RLPushService.kt) l'écrit lui-même, avec le nom pris dans MA liste d'amis */
async function pushAnd(env, s, d, mid) {
  if (!env.FCM_SA) return 0;
  const r = await fetch(`https://fcm.googleapis.com/v1/projects/${env.PROJECT}/messages:send`, {method: 'POST', headers: {Authorization: 'Bearer ' + await gToken(env), 'Content-Type': 'application/json'}, body: JSON.stringify({message: {token: s.g, data: {rl: 'ami', y: String(d.type), f: String(d.from), k: String(d.k || ''), m: mid}, android: {priority: 'HIGH', ttl: d.type === 'go' ? '7200s' : '172800s'}}})});
  return r.status;
}

async function pushAll(env, to, d, mid) {
  const rec = await env.SUBS.get('s:' + to, 'json'); if (!rec || !Array.isArray(rec.d)) return;
  const text = JSON.stringify({y: d.type, f: d.from, k: d.k || '', t: d.t || ''}), gone = [];
  await Promise.all(rec.d.map(async s => { if ((s.no || []).includes(d.type)) return;
    try { if (s.g) { if (await pushAnd(env, s, d, mid) === 404) gone.push(s.e); return; }
      const r = await fetch(s.e, {method: 'POST', headers: {Authorization: await vapid(env, s.e), 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', TTL: d.type === 'go' ? '7200' : '172800', Urgency: 'high'}, body: await seal(s.p, s.a, text)}); if (r.status === 404 || r.status === 410) gone.push(s.e); } catch (e) {} }));
  if (gone.length) await keep(env, to, rec.d.filter(s => !gone.includes(s.e)));
}
const keep = (env, uid, d) => d.length ? env.SUBS.put('s:' + uid, JSON.stringify({d}), {expirationTtl: 200 * 86400}) : env.SUBS.delete('s:' + uid);
const fsv = v => typeof v === 'number' ? {integerValue: String(Math.trunc(v))} : {stringValue: String(v)};

export default {
  async fetch(req, env, ctx) {
    const path = new URL(req.url).pathname;
    if (req.method === 'OPTIONS') return new Response(null, {status: 204, headers: CORS});
    if (req.method === 'GET' && path === '/k') return rep({k: b64(pubOf(JSON.parse(env.VAPID_JWK))), g: env.FCM_SA ? 1 : 0}, 200, {'Cache-Control': 'public, max-age=3600'});
    if (req.method !== 'POST') return rep({e: 'nf'}, 404);
    const raw = await req.text(); if (raw.length > 4000) return rep({e: 'big'}, 413);
    let b; try { b = JSON.parse(raw); } catch (e) { return rep({e: 'json'}, 400); } if (!b || typeof b !== 'object') return rep({e: 'json'}, 400);
    try {
      /* Envoyer un message à la boîte d'un ami, puis le prévenir */
      if (path === '/m') {
        const d = b.d; if (!okId(b.to) || !okId(b.id) || !d || typeof d !== 'object' || !TYPES.includes(d.type)) return rep({e: 'bad'}, 400);
        const fields = {}; for (const [k, v] of Object.entries(d)) { if (typeof v !== 'string' && typeof v !== 'number') return rep({e: 'bad'}, 400); fields[k] = fsv(v); }
        const r = await fetch(`https://firestore.googleapis.com/v1/projects/${env.PROJECT}/databases/(default)/documents/inbox/${b.to}/m?documentId=${b.id}`, {method: 'POST', headers: {Authorization: req.headers.get('authorization') || '', 'Content-Type': 'application/json'}, body: JSON.stringify({fields})});
        if (r.status === 403 || r.status === 409) return rep({e: 'permission-denied'}, 403);
        if (!r.ok) return rep({e: 'fs'}, r.status === 401 ? 401 : 502);
        ctx.waitUntil(pushAll(env, b.to, d, b.id).catch(() => {})); return rep({ok: 1});
      }
      /* Cet appareil accepte les notifications */
      if (path === '/s') {
        const uid = await whoIs(req, env); if (!uid) return rep({e: 'auth'}, 401);
        const no = (Array.isArray(b.no) ? b.no : []).filter(x => TYPES.includes(x));
        if (b.g !== undefined) { if (!okTok(b.g)) return rep({e: 'bad'}, 400); const rec = await env.SUBS.get('s:' + uid, 'json'), d = ((rec && rec.d) || []).filter(x => x.e !== b.g).slice(-3); d.push({e: b.g, g: b.g, no}); await keep(env, uid, d); return rep({ok: 1, g: env.FCM_SA ? 1 : 0}); }
        const s = b.s || {}, k = s.keys || {}; let size = 0; try { size = un64(k.p256dh).length * 100 + un64(k.auth).length; } catch (e) {}
        if (!okEnd(s.endpoint) || size !== 6516) return rep({e: 'bad'}, 400);
        const rec = await env.SUBS.get('s:' + uid, 'json'), d = ((rec && rec.d) || []).filter(x => x.e !== s.endpoint).slice(-3);
        d.push({e: s.endpoint, p: k.p256dh, a: k.auth, no}); await keep(env, uid, d); return rep({ok: 1});
      }
      /* Plus de notifications ici : connaître l'adresse secrète de l'appareil suffit (utile même après la déconnexion) */
      if (path === '/u') {
        if (!okId(b.u) || !(okEnd(b.e) || okTok(b.e))) return rep({e: 'bad'}, 400); const rec = await env.SUBS.get('s:' + b.u, 'json');
        if (rec && rec.d.some(x => x.e === b.e)) await keep(env, b.u, rec.d.filter(x => x.e !== b.e)); return rep({ok: 1});
      }
    } catch (e) { return rep({e: 'err'}, 502); }
    return rep({e: 'nf'}, 404);
  }
};
