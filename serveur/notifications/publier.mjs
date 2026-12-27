/* Publie le serveur de notifications sur Cloudflare (joué par .github/workflows/notifications.yml).
   Un seul secret à donner : CLOUDFLARE_API_TOKEN (modèle « Edit Cloudflare Workers »). Le reste se crée tout seul la première fois :
   adresse workers.dev, rangement KV, clé d'envoi (jamais affichée, jamais dans le dépôt). */
import {execFileSync} from 'node:child_process';
import {writeFileSync, rmSync} from 'node:fs';
import {webcrypto, randomBytes, createSign} from 'node:crypto';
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
/* Appli Android : secret GitHub FCM_ENVOI_SA = compte de service qui a SEULEMENT le rôle « Administrateur de l'API Firebase Cloud Messaging ».
   Une clé qui peut aussi toucher à la base ou aux comptes est refusée : elle n'a rien à faire chez un deuxième hébergeur (l'ancienne, FCM_SA_JSON, peut tout effacer). */
if (process.env.FCM_ENVOI_SA) {
  let sa; try { sa = JSON.parse(process.env.FCM_ENVOI_SA); } catch (e) {} if (!sa || !sa.private_key || !sa.client_email) { console.log('::error::FCM_ENVOI_SA : colle tout le contenu du fichier JSON, de { à }.'); process.exit(1); }
  const b = o => Buffer.from(JSON.stringify(o)).toString('base64url'), now = Math.floor(Date.now() / 1000), aud = 'https://oauth2.googleapis.com/token', t = b({alg: 'RS256', typ: 'JWT'}) + '.' + b({iss: sa.client_email, scope: 'https://www.googleapis.com/auth/cloud-platform', aud, iat: now, exp: now + 600});
  const r = await (await fetch(aud, {method: 'POST', body: new URLSearchParams({grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: t + '.' + createSign('RSA-SHA256').update(t).sign(sa.private_key, 'base64url')})})).json();
  if (!r.access_token) { console.log('::error::Google refuse la clé FCM_ENVOI_SA : ' + (r.error_description || r.error)); process.exit(1); }
  const bad = ['datastore.entities.get', 'datastore.entities.delete', 'firebaseauth.users.delete', 'firebaserules.releases.update', 'storage.objects.delete', 'iam.serviceAccountKeys.create', 'resourcemanager.projects.setIamPolicy'], q = await fetch('https://cloudresourcemanager.googleapis.com/v1/projects/carnet-muscu-d4a6a:testIamPermissions', {method: 'POST', headers: {Authorization: 'Bearer ' + r.access_token, 'Content-Type': 'application/json'}, body: JSON.stringify({permissions: ['cloudmessaging.messages.create', ...bad]})}), has = (await q.json()).permissions || [];
  if (!q.ok || !has.includes('cloudmessaging.messages.create')) { console.log('::error::Cette clé ne peut pas envoyer de notifications : donne-lui le rôle « Administrateur de l\'API Firebase Cloud Messaging » (' + q.status + ').'); process.exit(1); }
  if (has.some(x => bad.includes(x))) { console.log('::error::Clé trop puissante, refusée : elle peut aussi toucher à la base ou aux comptes. Il faut un compte de service à part, avec un seul rôle.'); process.exit(1); }
  must(await api(S, 'PUT', {name: 'FCM_SA', type: 'secret_text', text: JSON.stringify({client_email: sa.client_email, private_key: sa.private_key})})); console.log('::notice::Clé Android en place (envoi seulement).');
} else console.log('Pas de secret FCM_ENVOI_SA : pas de notification sur l\'appli Android.');
const url = `https://${NAME}.${sub.res.subdomain}.workers.dev`; let ok = false, why = '';
/* une adresse workers.dev toute neuve peut mettre plusieurs minutes à avoir son certificat */
for (let i = 0; i < 60 && !ok; i++) { try { const r = await fetch(url + '/k'), t = await r.text(); why = r.status + ' ' + t.slice(0, 120); const j = JSON.parse(t); ok = typeof j.k === 'string' && j.k.length === 87; } catch (e) { why = why && !e.cause ? why : String((e.cause && (e.cause.code || e.cause.message)) || e.message); } if (!ok) await new Promise(r => setTimeout(r, 6000)); }
if (ok) { /* faux jeton : le vrai serveur (et Firestore derrière) doit refuser */
  const st = async (p, b) => (await fetch(url + p, {method: 'POST', headers: {Authorization: 'Bearer a.b.c', 'Content-Type': 'application/json'}, body: JSON.stringify(b)})).status;
  const got = [await st('/m', {to: 'essai', id: 'a_1_0', d: {from: 'a', type: 'sh', name: 'x', t: 'x'}}), await st('/s', {s: {}}), await st('/m', {to: 'essai', id: 'a_1_0', d: {type: 'autre'}})];
  if (got.join() !== '401,401,400') { console.log('::error::Refus inattendus : ' + got.join()); process.exit(1); }
}
console.log(ok ? `::notice::Serveur prêt : ${url}` : `::error::Publié, mais ${url}/k ne répond pas encore (${why}).`); process.exit(ok ? 0 : 1);
