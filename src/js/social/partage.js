/* ===================== Partager avec un ami (lien d'import) ===================== */
const b64u = u8 => { let s = ''; u8.forEach(c => s += String.fromCharCode(c)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const ub64u = s => { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
async function packShare(obj) {
  const raw = new TextEncoder().encode(JSON.stringify(obj));
  try { if ('CompressionStream' in window) { const cs = new Blob([raw]).stream().pipeThrough(new CompressionStream('deflate-raw')); return 'z' + b64u(new Uint8Array(await new Response(cs).arrayBuffer())); } } catch (e) {}
  return 'j' + b64u(raw);
}
async function unpackShare(s) {
  const u = ub64u(s.slice(1));
  if (s[0] === 'z') { /* 12.248.0 : 4 Mo au plus une fois décompressé (un lien piégé ne peut plus remplir la mémoire du téléphone) */
    const rd = new Blob([u]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(), parts = []; let n = 0;
    for (;;) { const {done, value} = await rd.read(); if (done) break; n += value.length; if (n > 4e6) { try { rd.cancel(); } catch (e) {} throw new Error('share-too-big'); } parts.push(value); }
    return JSON.parse(await new Blob(parts).text()); }
  return JSON.parse(new TextDecoder().decode(u));
}
const cleanRoutine = r => ({name: r.name, exercises: r.exercises.map(e => { const o = {...e}; delete o.target; return o; })});
/* 12.223.0 (choix du propriétaire) : partage par petit lien pour tout (routines, programmes, minuteurs, étirements).
   Le contenu (packShare) est rangé dans Firestore shares/<id> (règle shareOk) ; le message envoyé = titre + lien.
   Lien : https://runelift.web.app/p/<id> (page du dossier hosting/, publiée par .github/workflows/hosting.yml, qui ouvre l'appli avec #p=<id>) ;
   tant que cette page ne répond pas (ok.json), lien de secours APP_URL#p=<id>. Créer un lien demande d'être connecté ; l'ouvrir, non. */
const SH_HOST = 'https://runelift.web.app';
let shPending = null;
function shId() { const a = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789', r = crypto.getRandomValues(new Uint8Array(8)); return Array.from(r, x => a[x % a.length]).join(''); }
async function sharePut(id, doc) { await fbDb().collection('shares').doc(id).set({...doc, ts: firebase.firestore.FieldValue.serverTimestamp()}); }
async function shareGet(id) { await fbLoad(); const d = await fbDb().collection('shares').doc(id).get(); return d.exists ? d.data() : null; }
async function shHostOk() {
  let c = null; try { c = JSON.parse(localStorage.getItem('rl-shh') || 'null'); } catch (e) {}
  if (c && Date.now() - c.t < (c.ok ? 7 : 1) * 864e5) return !!c.ok;
  let ok = false; try { const ac = new AbortController(), tm = setTimeout(() => ac.abort(), 2500); const r = await fetch(SH_HOST + '/ok.json', {cache: 'no-store', signal: ac.signal}); clearTimeout(tm); ok = r.ok && !!(await r.json()).ok; } catch (e) {}
  try { localStorage.setItem('rl-shh', JSON.stringify({ok, t: Date.now()})); } catch (e) {}
  return ok;
}
async function shareLink(id) { return (await shHostOk()) ? `${SH_HOST}/p/${id}` : `${APP_URL}#p=${id}`; }
/* Vidéo et image de chaque exercice d'une routine (lien perso ou trouvé par l'IA) : partent avec le partage.
   12.225.0 : aussi la note de l'exercice (exNote, la même que dans la séance), le lien vers la bibliothèque d'un exercice renommé (lk)
   et la fiche d'un exercice créé par le joueur (cx) ; les photos prises par le joueur partent par shPhotos */
function shMedia(r, pers = true) { const {cl, ...r0} = r; /* cl = routine d'un client de l'entraîneur : mes notes personnelles restent chez moi */ return {...r0, exercises: r.exercises.map(e => { const o = {...e}, v = shVid(exYt(e.name)), i = imgOk(exercisePreference(S.exImgUrl, e.name)); if (v) o.yt = v; if (i) o.img = i;
  const n = cl ? '' : exNote(e.name); if (n) o.note = n; if (!pers) delete o.note;
  const un = uniPref(e.name); if (un.on != null) o.un = {on: un.on ? 1 : 0, r: +un.r || 0}; /* un côté à la fois */
  const c = cusOf(e.name), L = c ? null : exerciseGuideEntry(e.name);
  if (c) o.cx = xsOut(c);
  else if (L && L.id && !String(L.id).startsWith('c_') && exerciseId(e.name) !== L.id) o.lk = L.id;
  return o; })}; }
/* Pareil pour une routine d'étirement : image, vidéo, image de wger.de et fiche d'un étirement créé */
function stMedia(rt) { return {...rt, items: (rt.items || []).map(it => { const o = {...it}, N = stNames(it), w = wgOf(it.wg), i = imgOk(it.img) || N.map(n => imgOk(exercisePreference(S.exImgUrl, n))).find(Boolean), v = shVid(it.yt) || N.map(n => shVid(exYt(n))).find(Boolean), c = N.map(n => cusOf(n)).find(Boolean);
  delete o.wg; if (i) o.img = i; else delete o.img; if (v) o.yt = v; if (w) o.wi = {u: w.u, a: w.a}; if (c) o.cx = xsOut(c); return o; })}; }
/* 12.225.0 : photos prises par le joueur (machine, exercice, étirement) : réduites en JPEG, rangées une seule fois dans Firestore shimg/<empreinte> (lecture sans compte) ;
   le partage ne garde que l'empreinte (ph). Déjà envoyées : localStorage rl-shimg (pas de lecture en double) */
async function shOwnPh(name) { const m = S.exerciseMedia || {}, id = m[exerciseKey(name)]; return id ? (phCache[id] || await phSrc(id)) : ''; }
function shSmall(src, max = 900, q = .74) { return new Promise((ok, ko) => { const im = new Image(); im.onload = () => { const k = Math.min(1, max / Math.max(im.width, im.height, 1)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(im.width * k)); c.height = Math.max(1, Math.round(im.height * k)); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); ok(c.toDataURL('image/jpeg', q)); }; im.onerror = () => ko(new Error('img')); im.src = src; }); }
async function shImgHash(d) { const b = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(d))); return btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').slice(0, 22); }
async function shImgPut(h, d, by) { const ref = fbDb().collection('shimg').doc(h); if ((await ref.get()).exists) return; await ref.set({d, by, ts: firebase.firestore.FieldValue.serverTimestamp()}); }
async function shImgGet(h) { await fbLoad(); const d = await fbDb().collection('shimg').doc(h).get(); return d.exists ? String(d.data().d || '') : ''; }
async function shPhotos(kind, items, by, pers = true) {
  if (kind === 'c') { /* photo d'une recette : le numéro local devient l'empreinte ; sans photo lisible, la recette part quand même */
    for (const r of items) { const id = r.ph; delete r.ph; if (!id) continue; try { const src = await phSrc(id), d = src ? await shSmall(src) : ''; if (d && d.length <= 390000) { const h = await shImgHash(d); await shImgPut(h, d, by); r.ph = h; } } catch (e) {} }
    return; }
  if (!pers || (kind !== 'r' && kind !== 'f' && kind !== 's')) return;
  let M = {}; try { M = JSON.parse(localStorage.getItem('rl-shimg') || '{}') || {}; } catch (e) {}
  const done = {}, one = async name => { const src = await shOwnPh(name); if (!src) return ''; if (done[src]) return done[src];
    const d = await shSmall(src); if (d.length > 390000) return ''; const h = await shImgHash(d);
    if (!M[h]) { await shImgPut(h, d, by); M[h] = 1; } return (done[src] = h); };
  for (const r of items) for (const e of (kind === 's' ? r.items : r.exercises) || []) { try { for (const n of kind === 's' ? stNames(e) : [e.name]) { const h = await one(n); if (h) { e.ph = h; break; } } } catch (er) {} }
  const ks = Object.keys(M); if (ks.length > 300) ks.slice(0, ks.length - 300).forEach(k => delete M[k]); try { localStorage.setItem('rl-shimg', JSON.stringify(M)); } catch (e) {}
}
/* À l'import : exercice d'un ami (sans rien écraser de ce que le joueur a déjà : son lien, sa fiche, sa note, sa photo) */
function shImpEx(o, phs) {
  const k = norm(o.name), mine = (S.links && Object.hasOwn(S.links, k)) || !!cusOf(o.name) || !!exerciseId(o.name);
  if (o.cx) { if (!mine && typeof xsPut === 'function') { try { xsPut({name: o.name, ...o.cx, ...(o.cx.cid ? {sh: 2} : {})}); } catch (e) {} } delete o.cx; }
  if (o.lk) { if (!mine && LIBMAP[o.lk]) { S.links = S.links || {}; S.links[k] = o.lk; } delete o.lk; }
  if (o.note) { const N = exNotes(); if (!exercisePreference(N, o.name)) N[exerciseKey(o.name)] = o.note; }
  if (o.un) { if (exercisePreference(S.uni, o.name) == null) (S.uni = S.uni || {})[exerciseKey(o.name)] = o.un.r ? o.un : {on: o.un.on}; delete o.un; }
  if (o.ph) { phs.push([o.name, o.ph]); delete o.ph; }
}
/* Un étirement reçu (partage, séance d'un ami, entraîneur) : fiche, image de wger.de et photo, sans écraser les miennes */
function shStIn(it, phs) {
  const o = {...it}, n = o.n[0];
  if (o.cx) { if (!stNames(o).some(x => cusOf(x) || exerciseId(x))) { try { xsPut({name: n, ...o.cx, st: 1, ...(o.cx.cid ? {sh: 2} : {})}); } catch (e) {} } delete o.cx; }
  if (o.wi) { const k = wgKey(o.en || o.lib || n); (S.wgImg = S.wgImg && typeof S.wgImg === 'object' ? S.wgImg : {}); if (!wgOf(k)) S.wgImg[k] = o.wi; o.wg = k; delete o.wi; }
  if (o.ph) { phs.push([n, o.ph]); delete o.ph; }
  return o;
}
async function shImpPh(list) {
  const got = {};
  for (const [name, h] of list) { try { if ((S.exerciseMedia || {})[exerciseKey(name)]) continue; /* il garde sa propre photo */
    const d = got[h] ?? (got[h] = await shImgGet(h)); if (typeof d === 'string' && d.length < 400000 && /^data:image\/(jpeg|webp|png);base64,[A-Za-z0-9+/=]+$/.test(d)) await exmPut(name, d); } catch (e) {} }
  if (list.length) { try { render(); } catch (e) {} }
}
/* Range le contenu dans shares/<id> et rend l'identifiant (aussi utilisé par l'entraîneur : src/js/entraineur) */
async function sharePack(kind, items, folder, u, pers = true) {
  const data = {v: 2, k: kind, from: (S.settings.name || '').trim().slice(0, 40), items: kind === 'r' || kind === 'f' ? items.map(r => shMedia(r, pers)) : kind === 's' ? items.map(stMedia) : JSON.parse(JSON.stringify(items))}; if (folder) data.f = folder;
  await shPhotos(kind, data.items, u.uid, pers);
  const z = await packShare(data), key = 'rl-shid', h = z.length + ':' + Array.from(z).reduce((x, c) => (x * 31 + c.charCodeAt(0)) >>> 0, 7).toString(36);
  let M = {}; try { M = JSON.parse(localStorage.getItem(key) || '{}') || {}; } catch (e) {}
  let id = M[h]; /* le même contenu partagé deux fois garde le même lien (une seule écriture) */
  if (!id) { id = shId(); await sharePut(id, {k: kind, from: data.from, z, by: u.uid}); M[h] = id; const ks = Object.keys(M); if (ks.length > 60) delete M[ks[0]]; try { localStorage.setItem(key, JSON.stringify(M)); } catch (e) {} }
  return id;
}
async function shareItem(kind, items, label, folder) {
  if (typeof mdrBan === 'function' && mdrBan()) { toast(T('Ton accès au partage en ligne est suspendu', 'Your access to online sharing is suspended')); return; }
  if (!(await ugcGate())) return;
  let u = null; try { u = await fbSignIn(false); } catch (e) {}
  if (!u) { shPending = [kind, items, label, folder]; modal(`${shHead(T('Partager', 'Share'))}<div class="sbd"><p style="margin:0 0 14px">${T('Pour envoyer à un ami dans Runelift, connecte-toi une fois avec Google.', 'To send to a friend in Runelift, sign in once with Google.')}</p></div>
    <div class="sft"><button class="btn primary block" data-act="sh-login">${T('Se connecter avec Google', 'Sign in with Google')}</button><button class="btn block ghost" data-act="close">${T('Pas maintenant', 'Not now')}</button></div>`, {id: 'shlog'}); return; }
  const who = (S.settings.name || '').trim();
  const what = (who ? {r: T('sa routine', 'their routine'), f: T('son programme', 'their program'), t: T('son minuteur', 'their timer'), s: T('ses étirements', 'their stretching routine'), c: T('sa recette', 'their recipe'), m: T('son repas', 'their meal')} : {r: T('ma routine', 'my routine'), f: T('mon programme', 'my program'), t: T('mon minuteur', 'my timer'), s: T('mes étirements', 'my stretching routine'), c: T('ma recette', 'my recipe'), m: T('mon repas', 'my meal')})[kind];
  const head = T(`${who ? who + ' te partage' : 'Je te partage'} ${what} « ${label} » sur Runelift :`, `${who ? who + ' shared' : 'Here\'s'} ${what} “${label}” on Runelift:`);
  toast(T('Préparation du partage…', 'Preparing to share…')); let id = null;
  try { id = await sharePack(kind, items, folder, u); } catch (e) { toast(T('⚠️ Partage impossible : vérifie ta connexion Internet', '⚠️ Couldn’t share: check your Internet connection')); return; }
  shDeliver({id, kind, label, head, uid: u.uid});
}
/* 12.227.0 (choix du propriétaire) : le partage se fait dans l'appli, d'ami à ami (sur iPhone, un lien s'ouvre dans Safari, jamais dans l'appli de l'écran d'accueil).
   Le contenu reste dans shares/<id> ; l'ami reçoit un message de boîte de réception « sh » (inboxAdd, en direct) puis une notification et une fenêtre « Voir ». */
let shOut = null;
function shDeliver(o) {
  shOut = o; const L = FRS().list.filter(f => String(f.c).startsWith('fb:') && !isBlk(f.c));
  const what = {r: T('Routine', 'Routine'), f: T('Programme', 'Program'), t: T('Minuteur', 'Timer'), s: T('Étirements', 'Stretching'), c: T('Recette', 'Recipe'), m: T('Repas', 'Meal')}[o.kind];
  if (!L.length) { modal(`${shHead(T('Partager', 'Share'), esc(what + ' « ' + o.label + ' »'))}<div class="sbd"><p style="margin:0 0 14px">${T('Le partage se fait entre amis, directement dans Runelift. Ajoute d’abord ton ami : il recevra ensuite tout ce que tu lui envoies dans son appli.', 'Sharing happens between friends, right inside Runelift. Add your friend first: they’ll then get everything you send in their app.')}</p></div>
    <div class="sft"><button class="btn primary block" data-act="sh-add">${T('Ajouter un ami', 'Add a friend')}</button><button class="btn block" data-act="fr-share">${T('Inviter quelqu’un sur Runelift', 'Invite someone to Runelift')}</button></div>`, {id: 'shto'}); return; }
  modal(`${shHead(T('Envoyer à un ami', 'Send to a friend'), esc(what + ' « ' + o.label + ' »'))}<div class="sbd"><div class="menu">${L.map(f => { const d = (frData[f.c] && frData[f.c].d) || {}, n = d.name || f.n || '…';
    return `<button class="btn block row" style="gap:10px;justify-content:flex-start" data-act="sh-to" data-c="${esc(f.c)}"><span class="frav sm">${esc(String(n)[0].toUpperCase())}</span><span style="flex:1;text-align:left;min-width:0;overflow:hidden;text-overflow:ellipsis">${esc(n)}</span><span class="small muted" data-shst>${T('Envoyer', 'Send')}</span></button>`; }).join('')}</div>
    <p class="small muted" style="margin:12px 0 0">${T('Ton ami le reçoit dans son appli, avec un bouton pour l’ajouter.', 'Your friend gets it in their app, with a button to add it.')}</p></div>
    <div class="sft"><button class="btn block ghost" data-act="close">${T('Terminé', 'Done')}</button></div>`, {id: 'shto'});
}
async function shSendTo(b) {
  const o = shOut, c = b.dataset.c, st = b.querySelector('[data-shst]'); if (!o || !c || b.disabled) return; b.disabled = true; if (st) st.textContent = '…';
  try { await inboxAdd(c.slice(3), inboxPayload(o.uid, myNm(), {type: 'sh', id: o.id, k: o.kind, n: String(o.label || '').slice(0, 60)})); if (st) { st.innerHTML = ic('check', 16) + ' ' + T('Envoyé', 'Sent'); st.classList.remove('muted'); } }
  catch (e) { b.disabled = false; if (st) st.textContent = T('Réessayer', 'Retry');
    if (e && e.message === 'inbox-not-friend') { fbNotifyAdd(c); const n = ((frData[c] && frData[c].d) || {}).name || (FRS().list.find(f => f.c === c) || {}).n || T('Cet ami', 'This friend'); toast(T(`${n} doit d’abord accepter ta demande d’ami. Elle vient de repartir.`, `${n} needs to accept your friend request first. It was just sent again.`)); return; }
    toast(/inbox-full|permission|insufficient/i.test(String((e && (e.code || e.message)) || '')) ? T('⚠️ Limite d’envois à cet ami atteinte aujourd’hui. Réessaie demain.', '⚠️ You’ve reached today’s limit for this friend. Try again tomorrow.') : T('⚠️ Envoi impossible : vérifie ta connexion Internet', '⚠️ Couldn’t send: check your Internet connection')); }
}
const SH_KIND = k => ({r: T('sa routine', 'their routine'), f: T('son programme', 'their program'), t: T('son minuteur', 'their timer'), s: T('ses étirements', 'their stretching routine'), c: T('sa recette', 'their recipe'), m: T('son repas', 'their meal')})[k] || T('une routine', 'a routine');
function shInShow(m) {
  if (document.getElementById('shpop') || !S.settings.onboarded) return;
  const o = document.createElement('div'); o.id = 'shpop'; o.className = 'reqpop';
  o.innerHTML = `<div class="row" style="gap:10px"><span class="frav sm">${esc((m.name || '?')[0].toUpperCase())}</span><div style="flex:1;min-width:0"><b>${esc(m.name || '')}</b><div class="muted small">${T('te partage', 'shared')} ${SH_KIND(m.k)}${m.n ? ' « ' + esc(m.n) + ' »' : ''}</div></div></div>
    <div class="row" style="gap:8px;margin-top:10px"><button class="btn primary sm" style="flex:1" data-act="sh-in" data-id="${esc(m.id)}">${T('Voir', 'View')}</button><button class="btn sm" style="flex:1" data-act="sh-later">${T('Plus tard', 'Later')}</button></div>`;
  document.body.appendChild(o); if (S.settings.haptic !== false) haptic([40, 30, 40]); setTimeout(() => { if (o.isConnected) o.remove(); }, 20000);
}
/* Ouvre un partage reçu par lien (#p=<id>, ou lien collé) : lecture sans compte */
async function shOpen(id) {
  if (window._impPt && window._impPt.sid !== id) window._impPt = null; toast(T('Ouverture du partage…', 'Opening the share…'));
  let d = null; try { d = await shareGet(id); } catch (e) { toast(T('⚠️ Connexion Internet requise pour ouvrir ce partage', '⚠️ Internet connection required to open this share')); return; }
  if (!d || typeof d.z !== 'string') { toast(T('⚠️ Partage introuvable (lien effacé ou mal copié)', '⚠️ Share not found (link deleted or miscopied)')); return; }
  try { showImport(await unpackShare(d.z), id); } catch (e) { toast(T('⚠️ Partage endommagé', '⚠️ Damaged share')); }
}
const SH_RE = /(?:runelift\.web\.app\/p\/|#p=)([A-Za-z0-9]{8})(?![A-Za-z0-9])/;
function showImport(d, sid) {
  d = cleanShare(d); if (!d) { toast(T('⚠️ Lien de partage invalide ou incomplet', '⚠️ Invalid or incomplete share link')); return; }
  if (d.k === 'c' || d.k === 'm') { fdRxOpen(d, sid); return; } /* recette ou repas : src/js/nutrition/partage-repas.js */
  window._imp = d;
  const from = d.from ? esc(d.from) : T('Un ami', 'A friend');
  let list = '';
  if (d.k === 'r' || d.k === 'f') list = d.items.map(r => `<div class="preview"><b>${esc(r.name)}</b><br><span class="small muted">${r.exercises.map(e => `${esc(e.name)} — ${+e.sets || 0}×${esc(e.reps)}`).join('<br>')}</span></div>`).join('');
  else if (d.k === 't') list = d.items.map(t => `<div class="preview"><b>⏱ ${esc(tmN(t))}</b> · ${mmss(tmTotal(t))}</div>`).join('');
  else if (d.k === 's') list = d.items.map(rt => `<div class="preview"><b>🧘 ${esc(T(rt.n[0], rt.n[1] || rt.n[0]))}</b><br><span class="small muted">${rt.items.map(it => esc(stName(it))).join(', ')}</span></div>`).join('');
  const defF = d.f || T(`Partagé par ${d.from || 'un ami'}`, `Shared by ${d.from || 'a friend'}`);
  modal(`<h2>📩 ${T(`${from} te partage :`, `${from} shared with you:`)}</h2>${list}
    ${d.k === 'r' || d.k === 'f' ? `<label>${T('Ajouter dans le dossier', 'Add to folder')}</label><input id="impf" value="${esc(defF)}">` : ''}
    <button class="btn primary block" data-act="imp-ok" style="margin-top:10px">⬇ ${T('Ajouter dans mon appli', 'Add to my app')}</button>
    <button class="btn block" data-act="close" style="margin-top:8px">${T('Non merci', 'No thanks')}</button>`);
}
function openPasteCode(kind) {
  modal(`<div class="row between"><h2>📥 ${T('Coller un partage', 'Paste a share')}</h2><button class="btn sm" data-act="close">✕</button></div>
    <p class="muted small">${T('Colle le lien reçu de ton ami (ou un ancien message avec la ligne CARNET:).', 'Paste the link from your friend (or an older message with the CARNET: line).')}</p>
    <textarea id="pcode" class="short" style="min-height:140px"></textarea>
    <div class="row" style="margin-top:10px"><button class="btn" data-act="pcode-clip">📋 ${T('Coller', 'Paste')}</button><button class="btn primary" style="flex:1" data-act="pcode-ok" data-k="${kind}">${T('Ajouter', 'Add')}</button></div>`);
}
async function pasteCodeOk() {
  const v = ($('#pcode') || {}).value || '', L = v.match(SH_RE); if (L) { closeModal(); shOpen(L[1]); return; } /* 12.223.0 : lien de partage */
  const m = v.match(/CARNET:\s*([A-Za-z0-9_-]+)/);
  if (!m) { toast(T('⚠️ Code introuvable : colle le message au complet', '⚠️ Code not found: paste the whole message')); return; }
  try { const d = await unpackShare(m[1]); closeModal(); showImport(d); } catch (e) { toast(T('⚠️ Code incomplet ou endommagé', '⚠️ Incomplete or damaged code')); }
}
async function checkImport() {
  const p = location.hash.match(/#p=([A-Za-z0-9]{8})(?![A-Za-z0-9])/);
  if (p) { try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {} shOpen(p[1]); return; } /* 12.223.0 : petit lien */
  const m = location.hash.match(/#imp=([A-Za-z0-9_-]+)/); if (!m) return;
  try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
  let d; try { d = await unpackShare(m[1]); } catch (e) { toast(T('⚠️ Lien de partage invalide ou incomplet', '⚠️ Invalid or incomplete share link')); return; }
  if (!d || !Array.isArray(d.items) || !d.items.length) return;
  showImport(d);
}
/* Un exercice reçu : sa vidéo, son image, sa note et sa fiche rangées sans écraser les miennes (aussi src/js/entraineur/programmes.js) */
function shExIn(e, phs) { const o = {...e}; try { shImpEx(o, phs); } catch (er) { delete o.cx; delete o.lk; delete o.ph; } if (o.yt) { o.vidl = o.yt; delete o.yt; } try { exMediaFrom(o); } catch (er) { delete o.img; delete o.vidl; } return o; }
function doImport() {
  const d = window._imp; if (!d) return; let msg = ''; const phs = [];
  if (d.k === 'r' || d.k === 'f') {
    const f = (($('#impf') || {}).value || '').trim() || DEF_FOLDER;
    if (!S.folders.includes(f)) S.folders.push(f);
    d.items.forEach(r => S.routines.push({id: uid(), name: r.name, folder: f, exercises: r.exercises.map(e => shExIn(e, phs))})); /* 12.223.0 : vidéo et image de l'exercice, sans écraser les siennes ; 12.225.0 : note, lien, fiche et photo (shImpEx) */
    msg = T(`✅ ${d.items.length} routine${d.items.length > 1 ? 's' : ''} ajoutée${d.items.length > 1 ? 's' : ''} dans « ${f} »`, `✅ ${d.items.length} routine${d.items.length > 1 ? 's' : ''} added to “${f}”`);
    setRoot('train');
  } else if (d.k === 't') { S.timers = S.timers || []; d.items.forEach(t => S.timers.unshift({...t, id: 'tm' + uid()})); msg = T('✅ Minuteur ajouté', '✅ Timer added'); setRoot('timers'); }
  else if (d.k === 's') { S.stretches = S.stretches || []; const add = d.items.map(rt => ({...rt, id: 's' + uid(), items: rt.items.map(it => shStIn(it, phs))})); add.forEach(rt => S.stretches.push(rt)); /* 12.225.0 : photo prise par l'ami (shImpPh) */ setTimeout(() => add.forEach(rt => { try { stWgFill(rt); } catch (e) {} }), 400); /* 12.223.0 : image retrouvée pour un étirement sans image */ msg = T('✅ Routine d\'étirement ajoutée', '✅ Stretching routine added'); setRoot('stretch'); }
  window._imp = null; save(); try { ptImported(); } catch (e) {} closeAll(); render(); toast(msg);
  if (phs.length) shImpPh(phs).then(() => save()).catch(() => {});
}


