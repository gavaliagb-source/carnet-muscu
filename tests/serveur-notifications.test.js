/* Serveur de notifications (serveur/notifications/worker.js) : chiffrement lisible par le téléphone, signature, droits, appareils effacés */
const test = require('node:test'), assert = require('node:assert/strict'), {webcrypto: C, createECDH, createDecipheriv, hkdfSync} = require('node:crypto'), fs = require('node:fs'), path = require('node:path');
const b64 = b => Buffer.from(b).toString('base64url');
const load = () => import('data:text/javascript;base64,' + fs.readFileSync(path.join(__dirname, '../serveur/notifications/worker.js')).toString('base64'));
const phone = () => { const e = createECDH('prime256v1'); e.generateKeys(); const auth = Buffer.from(C.getRandomValues(new Uint8Array(16))); return {e, auth, keys: {p256dh: b64(e.getPublicKey()), auth: b64(auth)},
  open(body) { const B = Buffer.from(body), salt = B.subarray(0, 16), as = B.subarray(21, 86), ct = B.subarray(86), H = (ikm, s, info, n) => Buffer.from(hkdfSync('sha256', ikm, s, info, n));
    const ikm = H(e.computeSecret(as), auth, Buffer.concat([Buffer.from('WebPush: info\0'), e.getPublicKey(), as]), 32), d = createDecipheriv('aes-128-gcm', H(ikm, salt, Buffer.from('Content-Encoding: aes128gcm\0'), 16), H(ikm, salt, Buffer.from('Content-Encoding: nonce\0'), 12));
    d.setAuthTag(ct.subarray(-16)); const t = Buffer.concat([d.update(ct.subarray(0, -16)), d.final()]); assert.equal(t.at(-1), 2); return JSON.parse(t.subarray(0, -1)); }}; };

test('serveur de notifications', async () => {
  const W = await load(), w = W.default, vk = await C.subtle.generateKey({name: 'ECDSA', namedCurve: 'P-256'}, true, ['sign', 'verify']), rsa = await C.subtle.generateKey({name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256'}, true, ['sign', 'verify']);
  const kv = new Map(), env = {PROJECT: 'p', VAPID_JWK: JSON.stringify(await C.subtle.exportKey('jwk', vk.privateKey)), SUBS: {get: async k => kv.has(k) ? JSON.parse(kv.get(k)) : null, put: async (k, v) => { kv.set(k, v); }, delete: async k => { kv.delete(k); }}};
  const now = Math.floor(Date.now() / 1000), token = async (sub, o = {}, key = rsa.privateKey) => { const s = b64(JSON.stringify({alg: 'RS256', kid: 'a'})) + '.' + b64(JSON.stringify({aud: 'p', iss: 'https://securetoken.google.com/p', sub, iat: now, exp: now + 3600, ...o})); return s + '.' + b64(await C.subtle.sign('RSASSA-PKCS1-v1_5', key, Buffer.from(s))); };
  let fire = 200, oauth = [], gone = [], sent = [], fsReq = []; const real = globalThis.fetch;
  globalThis.fetch = async (u, o = {}) => { u = String(u);
    if (u.includes('/jwk/')) return new Response(JSON.stringify({keys: [{...await C.subtle.exportKey('jwk', rsa.publicKey), kid: 'a'}]}));
    if (u.startsWith('https://firestore.')) { fsReq.push([u, o]); return new Response('{}', {status: fire}); }
    if (u.includes('oauth2.googleapis')) { oauth.push(o.body); return new Response('{"access_token":"ACCES"}'); }
    sent.push([u, o]); return new Response('', {status: gone.includes(u) ? 410 : 201}); };
  const call = async (p, body, tk) => { const wait = [], r = await w.fetch(new Request('https://x.dev' + p, {method: body ? 'POST' : 'GET', headers: tk ? {authorization: 'Bearer ' + tk} : {}, body: body && JSON.stringify(body)}), env, {waitUntil: x => wait.push(x)}); await Promise.all(wait); return [r.status, await r.json()]; };
  try {
    const A = phone(), B = phone(), ea = 'https://web.push.apple.com/a', eb = 'https://fcm.googleapis.com/fcm/send/b';
    const [, {k}] = await call('/k'); assert.equal(Buffer.from(k, 'base64url').length, 65);
    /* Abonnement : vrai jeton obligatoire, adresse d'un vrai service seulement */
    const other = await C.subtle.generateKey({name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256'}, true, ['sign', 'verify']);
    for (const t of ['', await token('zoe', {aud: 'autre'}), await token('zoe', {exp: now - 5}), await token('zoe', {}, other.privateKey)]) assert.equal((await call('/s', {s: {endpoint: ea, keys: A.keys}}, t))[0], 401);
    const z = await token('zoe'); for (const e of ['https://mechant.com/x', 'http://web.push.apple.com/a', 'https://web.push.apple.com.mechant.com/a']) assert.equal((await call('/s', {s: {endpoint: e, keys: A.keys}}, z))[0], 400);
    assert.equal((await call('/s', {s: {endpoint: ea, keys: {p256dh: 'AAAA', auth: 'BB'}}}, z))[0], 400);
    assert.equal((await call('/s', {s: {endpoint: ea, keys: A.keys}}, z))[0], 200); await call('/s', {s: {endpoint: ea, keys: A.keys}}, z); await call('/s', {s: {endpoint: eb, keys: B.keys}, no: ['go']}, z); assert.equal(JSON.parse(kv.get('s:zoe')).d.length, 2);
    /* Envoi : écrit avec le jeton de l'expéditeur, chaque téléphone lit le sien */
    const d = {from: 'moi', type: 'sh', name: 'Moi', t: '2026-12-26T12:00:00Z', id: 'abcd1234', k: 'r', n: 'Jambes'}, m = (o = {}) => call('/m', {to: 'zoe', id: 'moi_1766707200000_0', d: {...d, ...o}}, 'JETON');
    assert.deepEqual(await m(), [200, {ok: 1}]); assert.equal(fsReq[0][0], 'https://firestore.googleapis.com/v1/projects/p/databases/(default)/documents/inbox/zoe/m?documentId=moi_1766707200000_0'); assert.equal(fsReq[0][1].headers.Authorization, 'Bearer JETON');
    assert.deepEqual(JSON.parse(fsReq[0][1].body).fields.k, {stringValue: 'r'}); assert.equal(sent.length, 2);
    assert.deepEqual([A, B].map((p, i) => p.open(sent.find(s => s[0] === [ea, eb][i])[1].body)), Array(2).fill({y: 'sh', f: 'moi', k: 'r', t: d.t})); /* ni nom ni titre ne passent par ici */
    const au = sent.find(s => s[0] === ea)[1].headers.Authorization, [, t, pk] = au.match(/^vapid t=(.+), k=(.+)$/), [h, c, s] = t.split('.'); assert.equal(pk, k); assert.equal(JSON.parse(Buffer.from(c, 'base64url')).aud, 'https://web.push.apple.com');
    assert.ok(await C.subtle.verify({name: 'ECDSA', hash: 'SHA-256'}, vk.publicKey, Buffer.from(s, 'base64url'), Buffer.from(h + '.' + c)));
    sent = []; await m({type: 'go'}); assert.deepEqual(sent.map(x => x[0]), [ea], 'type coupé sur l’autre appareil');
    /* Règles : refusé = aucune notification */
    sent = []; for (const [f, r] of [[403, 403], [409, 403], [401, 401], [500, 502]]) { fire = f; assert.equal((await m())[0], r); } fire = 200; assert.equal(sent.length, 0);
    fsReq = []; for (const o of [{type: 'pub'}, {name: {a: 1}}]) assert.equal((await m(o))[0], 400); assert.equal((await call('/m', {to: 'zoe/../x', id: 'a', d}, 'J'))[0], 400); assert.equal(fsReq.length, 0);
    /* Appareil disparu : effacé. Désabonnement : seulement avec la bonne adresse */
    gone = [eb]; await m(); assert.deepEqual(JSON.parse(kv.get('s:zoe')).d.map(x => x.e), [ea]); await call('/u', {u: 'zoe', e: 'https://web.push.apple.com/autre'}); assert.ok(kv.has('s:zoe')); await call('/u', {u: 'zoe', e: ea}); assert.ok(!kv.has('s:zoe'));
    /* Appli Android : rien sans clé ; avec elle, envoyé par Google avec un jeton limité aux notifications, gardé une heure */
    const tok = 'abc:' + 'x'.repeat(120); gone = []; sent = []; assert.equal((await call('/s', {g: 'court'}, z))[0], 400); assert.deepEqual(await call('/s', {g: tok}, z), [200, {ok: 1, g: 0}]); await m(); assert.equal(sent.length, 0);
    const sa = await C.subtle.exportKey('pkcs8', rsa.privateKey); env.FCM_SA = JSON.stringify({client_email: 'n@p', private_key: '-----BEGIN PRIVATE KEY-----\n' + Buffer.from(sa).toString('base64').replace(/(.{64})/g, '$1\n') + '\n-----END PRIVATE KEY-----\n'}); assert.equal((await call('/k'))[1].g, 1);
    await m({name: 'Zoé'}); await m({type: 'req', name: 'Pirate'}); assert.equal(oauth.length, 1); const as = new URLSearchParams(oauth[0]).get('assertion').split('.'); assert.equal(JSON.parse(Buffer.from(as[1], 'base64url')).scope, 'https://www.googleapis.com/auth/firebase.messaging'); assert.ok(await C.subtle.verify('RSASSA-PKCS1-v1_5', rsa.publicKey, Buffer.from(as[2], 'base64url'), Buffer.from(as[0] + '.' + as[1])));
    const g = JSON.parse(sent[0][1].body).message; assert.equal(sent.length, 2); assert.deepEqual([g.token, g.data, g.android.priority, g.notification], [tok, {rl: 'ami', y: 'sh', f: 'moi', k: 'r', m: 'moi_1766707200000_0'}, 'HIGH', undefined]); assert.ok(!sent[0][1].body.includes('Zoé')); assert.equal(sent[0][1].headers.Authorization, 'Bearer ACCES');
    await call('/u', {u: 'zoe', e: tok}); assert.ok(!kv.has('s:zoe'));
  } finally { globalThis.fetch = real; }
});

test('clé d’envoi collée depuis un téléphone', async () => {
  const {generateKeyPairSync, createPrivateKey} = require('node:crypto'), {lireCle} = await import('../serveur/notifications/lire-cle.mjs');
  const pem = generateKeyPairSync('rsa', {modulusLength: 2048, privateKeyEncoding: {type: 'pkcs8', format: 'pem'}, publicKeyEncoding: {type: 'spki', format: 'pem'}}).privateKey, j = JSON.stringify({type: 'service_account', private_key: pem, client_email: 'n@p-1.iam.gserviceaccount.com'}, null, 2);
  for (const t of [j, '\uFEFF' + j + '\n', j + j, j.replace(/"/g, '”'), j.replace(/(.{70})/g, '$1\n').replace('BEGIN\n', 'BEGIN'), j.replace(/ {2}/g, '\u00A0 ')]) { const r = lireCle(t); if (r.err) { assert.ok(/BEGIN|END/.test(r.err) || /clé/.test(r.err)); continue; } assert.equal(r.client_email, 'n@p-1.iam.gserviceaccount.com'); assert.equal(createPrivateKey(r.private_key).export({type: 'pkcs8', format: 'pem'}), pem); }
  for (const t of [j, '\uFEFF' + j, j + j, j.replace(/"/g, '”')]) assert.ok(!lireCle(t).err);
  const cut = lireCle(j.slice(0, 700)); assert.ok(cut.err); assert.ok(!cut.err.includes(pem.slice(40, 60))); assert.ok(lireCle('').err);
});
