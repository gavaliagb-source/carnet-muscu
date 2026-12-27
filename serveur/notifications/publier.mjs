/* Publie le serveur de notifications sur Cloudflare (joué par .github/workflows/notifications.yml).
   Un seul secret à donner : CLOUDFLARE_API_TOKEN (modèle « Edit Cloudflare Workers »). Le reste se crée tout seul la première fois :
   adresse workers.dev, rangement KV, clé d'envoi (jamais affichée, jamais dans le dépôt). */
import {execFileSync} from 'node:child_process';
import {writeFileSync, rmSync} from 'node:fs';
import {webcrypto, randomBytes} from 'node:crypto';
import {fileURLToPath} from 'node:url';
const NAME = 'runelift-notifs', dir = fileURLToPath(new URL('.', import.meta.url)), tk = process.env.CLOUDFLARE_API_TOKEN;
if (!tk) { console.log('::warning::Secret CLOUDFLARE_API_TOKEN absent : serveur non publié.'); process.exit(0); }
const api = async (p, method = 'GET', body) => { const r = await fetch('https://api.cloudflare.com/client/v4' + p, {method, headers: {Authorization: 'Bearer ' + tk, 'Content-Type': 'application/json'}, body: body && JSON.stringify(body)}), j = await r.json().catch(() => ({}));
  return {ok: r.ok && j.success !== false, res: j.result, err: `${method} ${p.replace(/[0-9a-f]{32}/g, '…')} : ${r.status} ${(j.errors || []).map(e => e.code + ' ' + e.message).join(' ; ')}`}; };
const must = x => { if (!x.ok) { console.log('::error::' + x.err); process.exit(1); } return x.res; };

const acc = must(await api('/accounts')); if (!acc.length) { console.log('::error::Cette clé ne voit aucun compte Cloudflare (droit « Account Settings : Read » manquant).'); process.exit(1); }
const A = '/accounts/' + acc[0].id;
let sub = await api(A + '/workers/subdomain'); if (!sub.ok || !sub.res || !sub.res.subdomain) sub = {res: must(await api(A + '/workers/subdomain', 'PUT', {subdomain: 'runelift-' + randomBytes(3).toString('hex')}))};
const L = must(await api(A + '/storage/kv/namespaces?per_page=100')), kv = L.find(x => x.title === NAME) || must(await api(A + '/storage/kv/namespaces', 'POST', {title: NAME}));
const conf = dir + 'wrangler.json';
writeFileSync(conf, JSON.stringify({name: NAME, main: 'worker.js', compatibility_date: '2026-10-01', account_id: acc[0].id, workers_dev: true, preview_urls: false, observability: {enabled: false}, vars: {PROJECT: 'carnet-muscu-d4a6a'}, kv_namespaces: [{binding: 'SUBS', id: kv.id}]}));
try { execFileSync('npx', ['-y', 'wrangler@4', 'deploy', '--config', conf], {stdio: 'inherit', cwd: dir}); } finally { rmSync(conf, {force: true}); }
const S = A + `/workers/scripts/${NAME}/secrets`;
if (!must(await api(S)).some(x => x.name === 'VAPID_JWK')) { /* une seule fois : une nouvelle clé couperait tous les téléphones déjà abonnés */
  const k = await webcrypto.subtle.generateKey({name: 'ECDSA', namedCurve: 'P-256'}, true, ['sign', 'verify']), {kty, crv, x, y, d} = await webcrypto.subtle.exportKey('jwk', k.privateKey);
  must(await api(S, 'PUT', {name: 'VAPID_JWK', type: 'secret_text', text: JSON.stringify({kty, crv, x, y, d})}));
}
const url = `https://${NAME}.${sub.res.subdomain}.workers.dev`; let ok = false, why = '';
/* une adresse workers.dev toute neuve peut mettre plusieurs minutes à avoir son certificat */
for (let i = 0; i < 60 && !ok; i++) { try { const r = await fetch(url + '/k'), t = await r.text(); why = r.status + ' ' + t.slice(0, 120); const j = JSON.parse(t); ok = typeof j.k === 'string' && j.k.length === 87; } catch (e) { why = why && !e.cause ? why : String((e.cause && (e.cause.code || e.cause.message)) || e.message); } if (!ok) await new Promise(r => setTimeout(r, 6000)); }
if (ok) { /* faux jeton : le vrai serveur (et Firestore derrière) doit refuser */
  const st = async (p, b) => (await fetch(url + p, {method: 'POST', headers: {Authorization: 'Bearer a.b.c', 'Content-Type': 'application/json'}, body: JSON.stringify(b)})).status;
  const got = [await st('/m', {to: 'essai', id: 'a_1_0', d: {from: 'a', type: 'sh', name: 'x', t: 'x'}}), await st('/s', {s: {}}), await st('/m', {to: 'essai', id: 'a_1_0', d: {type: 'autre'}})];
  if (got.join() !== '401,401,400') { console.log('::error::Refus inattendus : ' + got.join()); process.exit(1); }
}
console.log(ok ? `::notice::Serveur prêt : ${url}` : `::error::Publié, mais ${url}/k ne répond pas encore (${why}).`); process.exit(ok ? 0 : 1);
