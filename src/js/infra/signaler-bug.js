/* ===================== 12.290.0 : signaler un bug à la main (texte et captures) =====================
   Firestore : tickets/{uid}_{jour}_{0-4} = {by, txt, w (écran), v, p, ua, log (dernières erreurs), ni (nombre de captures), st: 'new'|'done', ts} : 5 par jour et par joueur, imposé par l'identifiant.
   Captures : tickets/{id}/i/{0-2} = {d, by}, JPEG réduit ; lues seulement quand le responsable ouvre le rapport, effacées quand il touche « Réglé ».
   Le joueur garde la liste de ses rapports en attente sur son téléphone (rl-tk) et les relit au plus deux fois par jour : « réglé » = un message dans l'appli.
   Secouer le téléphone l'ouvre aussi, jamais pendant une séance ou un minuteur ; se coupe dans Réglages > Aide. */
const BUG_IMG = 3, BUG_LEN = 300000, BUG_TXT = 1500;
let brD = null;
const brGet = (k, d) => { try { return JSON.parse(localStorage.getItem(k) || 'null') || d; } catch (e) { return d; } }, brPut = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
const brPlat = () => isNative() ? (isIOSApp() ? 'iphone-natif' : 'android') : isIOS ? (isStandalone() ? 'iphone-app' : 'iphone-web') : 'web';
function brOpen() {
  if ($('#brs')) return;
  let w = ''; try { const m = modals[modals.length - 1], h = m && m.querySelector('h1,h2,h3'); w = String(cur().v || '') + (h ? ' > ' + h.textContent.trim() : ''); } catch (e) {}
  brD = {im: [], w: w.slice(0, 80), busy: 0};
  modal(`${shHead(T('Signaler un bug', 'Report a bug'))}<div class="sbd">
    <label for="brt">${T('Qu’est-ce qui s’est passé?', 'What happened?')}</label>
    <textarea id="brt" rows="5" maxlength="${BUG_TXT}" placeholder="${T('Exemple : j’ai touché « Terminer » et l’écran est resté vide', 'Example: I tapped “Finish” and the screen stayed blank')}">${esc(brGet('rl-brd', ''))}</textarea>
    <div class="brl">${T('Captures d’écran', 'Screenshots')} <span class="muted small">${T(`(optionnel, ${BUG_IMG} au plus)`, `(optional, up to ${BUG_IMG})`)}</span></div>
    <div class="brims" id="brims"></div>
    <p class="small muted">${T('Nous recevons aussi l’écran où tu étais, la version, le type de téléphone et les dernières erreurs. Jamais tes séances. Vérifie que tes captures ne montrent rien de privé.', 'We also get the screen you were on, the version, the phone type and the latest errors. Never your workouts. Check that your screenshots show nothing private.')}</p></div>
    <div class="sft"><button class="btn primary block" id="brgo" data-act="br-send">${T('Envoyer', 'Send')}</button></div>`, {id: 'brs'});
  brImgs();
}
function brImgs() {
  const b = $('#brims'); if (!b || !brD) return;
  b.innerHTML = brD.im.map((d, i) => `<div class="brim"><img src="${d}" alt="${T('Capture', 'Screenshot')} ${i + 1}"><button data-act="br-rm" data-i="${i}" aria-label="${T('Retirer la capture', 'Remove screenshot')} ${i + 1}">${ic('x', 16)}</button></div>`).join('')
    + (brD.im.length < BUG_IMG ? `<label class="brim bradd">${ic('image', 22)}<span>${T('Ajouter', 'Add')}</span><input type="file" id="brf" accept="image/*" multiple data-nopick hidden></label>` : '');
}
async function brShrink(f) {
  for (const [m, q] of [[1700, .74], [1400, .66], [1100, .6], [800, .5]]) { const d = await shrinkImg(f, m, q); if (d.length <= BUG_LEN) return d; }
  throw new Error(T('Image trop volumineuse', 'Image too large'));
}
async function brAdd(files) {
  const D = brD; if (!D) return; const L = [...files].filter(f => /^image\//.test(f.type || 'image/')), free = BUG_IMG - D.im.length;
  if (L.length > free) toast(T(`${BUG_IMG} captures au plus`, `Up to ${BUG_IMG} screenshots`));
  for (const f of L.slice(0, free)) { try { const d = await brShrink(f); if (D.im.length < BUG_IMG) D.im.push(d); } catch (e) { toast(e.message || T('Image illisible', 'Unreadable image')); } }
  if (brD === D) brImgs();
}
document.addEventListener('change', e => { const t = e.target; if (t && t.id === 'brf') { const L = [...t.files]; t.value = ''; brAdd(L); } });
document.addEventListener('input', e => { if (e.target && e.target.id === 'brt') brPut('rl-brd', e.target.value.slice(0, BUG_TXT)); }); /* le texte survit si le téléphone ferme l'appli pendant qu'on cherche la capture */
async function brSend() {
  const D = brD, el = $('#brt'), btn = $('#brgo'); if (!D || !el || D.busy) return; const txt = el.value.trim().slice(0, BUG_TXT);
  if (txt.length < 10) { toast(T('Décris le problème en quelques mots', 'Describe the problem in a few words')); el.focus(); return; }
  if (!navigator.onLine) { toast(T('Aucune connexion Internet. Ton texte est conservé. Réessaie plus tard.', 'No internet connection. Your text is saved. Try again later.')); return; }
  D.busy = 1; btn.disabled = true; btn.textContent = T('Envoi…', 'Sending…');
  try {
    const u = await fdShWait(fbSignIn(false), 8000); if (!u) throw new Error('auth');
    const db = fbDb(), day = Math.floor(Date.now() / 864e5) * 864e5, sent = brGet('rl-tkd', {}), x = {by: u.uid, txt, w: D.w, v: APP_VERSION, p: brPlat(), ua: navigator.userAgent.slice(0, 200), log: brLog(), ni: D.im.length, st: 'new', ts: firebase.firestore.FieldValue.serverTimestamp()};
    let id = '', err = null;
    for (let n = sent.d === day ? sent.n : 0; n < 5 && !id; n++) {
      const k = `${u.uid}_${day}_${n}`, r = db.collection('tickets').doc(k), b = db.batch(); b.set(r, x); D.im.forEach((d, i) => b.set(r.collection('i').doc(String(i)), {d, by: u.uid}));
      try { await b.commit(); id = k; brPut('rl-tkd', {d: day, n: n + 1}); } catch (e) { err = e; if (!/permission/.test(e.code || '')) throw e; } /* refusé = numéro déjà pris (autre téléphone) : le suivant */
    }
    if (!id) throw err || new Error('max');
    brPut('rl-tk', [...brGet('rl-tk', []), {id, t: Date.now(), x: txt.slice(0, 60)}].slice(-10)); try { localStorage.removeItem('rl-brd'); } catch (e) {}
    brD = null; closeModal(); toast(T('Merci! Ton rapport est envoyé. Tu auras un message quand ce sera réglé.', 'Thanks! Your report was sent. You’ll get a message when it’s fixed.'));
  } catch (e) {
    D.busy = 0; if (btn.isConnected) { btn.disabled = false; btn.textContent = T('Envoyer', 'Send'); }
    toast(e.message === 'auth' ? T('Connecte-toi pour envoyer un rapport', 'Sign in to send a report') : e.message === 'max' || /permission/.test(e.code || '') ? T('5 rapports par jour au plus. Ton texte est gardé pour demain.', 'Up to 5 reports a day. Your text is saved for tomorrow.') : T('Envoi impossible pour l’instant. Ton texte est gardé.', 'Can’t send right now. Your text is saved.'));
  }
}
const brLog = () => (BUG.log || []).slice(-5).map(x => `${x.t.slice(11, 19)} ${x.w} ${x.l} ${x.m}`).join('\n').slice(0, 1500);
/* « Réglé » : une lecture par rapport en attente, deux fois par jour au plus ; un rapport de plus de 4 mois n'est plus suivi */
async function brCheck() {
  const L = brGet('rl-tk', []); if (!L.length || !navigator.onLine || !fbMe() || Date.now() - brGet('rl-tkt', 0) < 12 * 36e5) return; brPut('rl-tkt', Date.now());
  const keep = [], uid = fbMe().uid;
  for (const x of L) {
    if (Date.now() - x.t > 120 * 864e5) continue; if (!x.id.startsWith(uid + '_')) { keep.push(x); continue; }
    try { const d = await fbDb().collection('tickets').doc(x.id).get(); if (!d.exists) continue; if (d.data().st === 'done') notice(T(`Réglé! Le bug que tu as signalé est corrigé : « ${x.x} ». Merci!`, `Fixed! The bug you reported is solved: "${x.x}". Thank you!`)); else keep.push(x); } catch (e) { keep.push(x); }
  }
  brPut('rl-tk', keep);
}
/* Suppression du compte : les rapports et leurs captures partent aussi */
async function brWipe(db, uid) { const q = await db.collection('tickets').where('by', '==', uid).get(); for (const d of q.docs) { for (let i = 0; i < BUG_IMG; i++) await d.ref.collection('i').doc(String(i)).delete().catch(() => {}); await d.ref.delete(); } }

/* ---------- Côté responsable (mod/{uid}.adm) ---------- */
let brL = null, brCt = 0;
async function brCount() {
  if (!mdrAdm() || Date.now() - brCt < 36e5 || !navigator.onLine) return; brCt = Date.now();
  try { const c = (await fbDb().collection('tickets').where('st', '==', 'new').limit(20).get()).docs.length, was = brGet('rl-tkn', 0); brPut('rl-tkn', c); if (c > was) notice(T(`${c} bug${c > 1 ? 's' : ''} signalé${c > 1 ? 's' : ''} par les joueurs`, `${c} bug${c > 1 ? 's' : ''} reported by players`)); if (c !== was && !$('.sheet')) render(); } catch (e) {}
}
const brDay = () => { const c = mdrAdm() ? brGet('rl-tkn', 0) : 0; return c ? `<div class="card"><div class="row between" style="gap:10px"><span><b>${T('Bugs signalés', 'Reported bugs')}</b><br><span class="small muted">${T(`${c} à regarder`, `${c} to review`)}</span></span><button class="btn primary sm" data-act="br-list">${T('Regarder', 'Review')}</button></div></div>` : ''; };
async function brList() {
  if (!mdrAdm()) return; modal(`${shHead(T('Bugs signalés', 'Reported bugs'))}<div class="sbd" id="brb"><p class="small muted">${T('Chargement…', 'Loading…')}</p></div>`, {fs: true, id: 'brls'});
  try { const q = await fbDb().collection('tickets').orderBy('ts', 'desc').limit(40).get(); brL = q.docs.map(d => ({id: d.id, ...d.data(), im: null})); brDraw(); }
  catch (e) { const b = $('#brb'); if (b) b.innerHTML = `<p class="small">${esc(T('Lecture impossible : ', 'Cannot read: ') + (e.message || e))}</p>`; }
}
const brWhen = x => { try { return dateFr(x.ts && x.ts.toDate ? x.ts.toDate().toISOString() : new Date(+x.id.split('_').slice(-2)[0]).toISOString()); } catch (e) { return ''; } };
function brDraw() {
  const b = $('#brb'); if (!b || !brL) return; const N = brL.filter(x => x.st !== 'done'), F = brL.filter(x => x.st === 'done'); brPut('rl-tkn', Math.min(20, N.length));
  const card = x => `<div class="card brc"><p class="brx">${esc(x.txt)}</p><p class="small muted">${esc([brWhen(x), x.w, x.p, 'v' + x.v].filter(Boolean).join(' · '))}</p>
    ${x.im ? `<div class="brims">${x.im.map((d, i) => `<button class="brim" data-act="br-see" data-id="${esc(x.id)}" data-i="${i}" aria-label="${T('Agrandir la capture', 'Enlarge screenshot')} ${i + 1}"><img src="${d}" alt=""></button>`).join('')}</div>` : x.ni && x.st !== 'done' ? `<button class="btn sm" data-act="br-img" data-id="${esc(x.id)}">${ic('image', 16)} ${T(`Voir ${x.ni} capture${x.ni > 1 ? 's' : ''}`, `View ${x.ni} screenshot${x.ni > 1 ? 's' : ''}`)}</button>` : ''}
    <div class="brbt">${x.st === 'done' ? '' : `<button class="btn primary sm" data-act="br-done" data-id="${esc(x.id)}">${ic('check', 16)} ${T('Réglé', 'Fixed')}</button><button class="btn sm" data-act="br-share" data-id="${esc(x.id)}">${T('Envoyer à Claude', 'Send to Claude')}</button>`}<button class="btn sm ghost" data-act="br-del" data-id="${esc(x.id)}">${T('Supprimer', 'Delete')}</button></div></div>`;
  b.innerHTML = (N.map(card).join('') || `<p class="small muted">${T('Aucun bug à regarder', 'No bugs to review')}</p>`) + (F.length ? `<details class="slab"><summary class="shd">${ic('chevr', 14)}${T('Réglés', 'Fixed')} (${F.length})</summary>${F.map(card).join('')}</details>` : '');
}
const brOne = id => (brL || []).find(x => x.id === id), brRef = id => fbDb().collection('tickets').doc(id);
/* Seules de vraies images JPEG sont affichées, même si quelqu'un écrit dans la base sans passer par l'appli */
async function brLoad(x) { if (x.im) return x.im; const L = []; for (let i = 0; i < Math.min(BUG_IMG, +x.ni || 0); i++) { const d = await brRef(x.id).collection('i').doc(String(i)).get(), s = d.exists ? String(d.data().d || '') : ''; if (/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(s)) L.push(s); } return x.im = L; }
const brText = x => `${T('Bug signalé par un joueur de Runelift', 'Bug reported by a Runelift player')}\n\n${x.txt}\n\n${T('Écran', 'Screen')} : ${x.w}\nVersion : ${x.v} · ${x.p}\n${x.ua}\n${brWhen(x)}${x.log ? `\n\n${T('Dernières erreurs', 'Latest errors')} :\n${x.log}` : ''}`;
/* Une seule image avec toutes les captures côte à côte : le partage d'Android n'envoie qu'un fichier */
async function brSheet(L) {
  const I = await Promise.all(L.map(s => new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = s; }))), H = Math.min(1700, Math.max(...I.map(i => i.height))), W = I.map(i => Math.round(i.width * H / i.height)), c = document.createElement('canvas');
  c.width = W.reduce((a, b) => a + b, 0) + 20 * (I.length - 1); c.height = H; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, H); let x = 0; I.forEach((i, k) => { g.drawImage(i, x, 0, W[k], H); x += W[k] + 20; });
  return new Promise(ok => c.toBlob(ok, 'image/jpeg', .85));
}
async function brAct(a, t) {
  const x = brOne(t.dataset.id); if (!x || x.busy) return; x.busy = 1;
  try {
    if (a === 'br-img') { await brLoad(x); brDraw(); }
    else if (a === 'br-see') modal(`${shHead(T('Capture', 'Screenshot'))}<div class="sbd"><img src="${x.im[+t.dataset.i]}" alt="" style="width:100%;border-radius:12px"></div>`, {fs: true});
    else if (a === 'br-share') { const ok = await copyTxt(brText(x)); const L = await brLoad(x); if (L.length) { await shareOut(new File([await brSheet(L)], 'bug-runelift.jpg', {type: 'image/jpeg'}), 'Bug Runelift'); if (ok) toast(T('Texte copié : colle-le avec l’image', 'Text copied: paste it with the image')); } }
    else if (a === 'br-done') { const n = +x.ni || 0; await brRef(x.id).update({st: 'done'}); x.st = 'done'; x.im = null; for (let i = 0; i < n; i++) await brRef(x.id).collection('i').doc(String(i)).delete().catch(() => {}); brDraw(); toast(T('Le joueur sera averti', 'The player will be notified')); }
    else if (a === 'br-del' && await askConfirm(T('Supprimer ce rapport? Le joueur ne sera pas averti.', 'Delete this report? The player won’t be notified.'))) { for (let i = 0; i < BUG_IMG; i++) await brRef(x.id).collection('i').doc(String(i)).delete().catch(() => {}); await brRef(x.id).delete(); brL = brL.filter(y => y !== x); brDraw(); }
  } catch (e) { toast(T('Impossible pour l’instant', 'Can’t do that right now')); } finally { x.busy = 0; }
}

/* ---------- Secouer le téléphone ---------- */
const shkAsk = () => isIOS && typeof DeviceMotionEvent !== 'undefined' && typeof DeviceMotionEvent.requestPermission === 'function'; /* iPhone : permission demandée quand on allume le réglage. Chrome a la même fonction, mais n'en a pas besoin. */
const shkHas = () => typeof DeviceMotionEvent !== 'undefined' && matchMedia('(pointer: coarse)').matches;
const shkUse = () => shkHas() && (shkAsk() ? S.settings.shake === 1 : S.settings.shake !== 0);
/* Jamais pendant une séance, un repos, un étirement, un minuteur, une méditation ou un chronomètre, ni pendant qu'on écrit */
function shkFree() {
  try { const f = document.activeElement; return shkUse() && !!S.settings.onboarded && !S.active && !(timerEnd > Date.now()) && !(stp && !stp.done) && !(tmp && !tmp.done) && !(medp && !medp.done) && !chr.start && !document.hidden && !$('#brs') && !$('#shk') && !(f && /^(INPUT|TEXTAREA|SELECT)$/.test(f.tagName)); } catch (e) { return false; }
}
/* Secousse voulue = 5 allers-retours francs en 1,2 s. En courant ou en marchant, le téléphone ne dépasse jamais 1 g vers le bas : aucun aller-retour ne compte. */
const SHK = {v: null, L: [], end: 0};
function shkFeed(x, y, z, now) {
  if (now < SHK.end || Math.hypot(x, y, z) < 18) return false;
  const p = SHK.v; if (p && x * p[0] + y * p[1] + z * p[2] >= 0) return false;
  SHK.v = [x, y, z]; if (p) SHK.L.push(now); SHK.L = SHK.L.filter(t => now - t < 1200);
  if (SHK.L.length < 5) return false; SHK.L = []; SHK.v = null; SHK.end = now + 4000; return true;
}
function shkMove(e) { const a = e.acceleration; if (!a || a.x == null) return; if (shkFeed(a.x, a.y, a.z, Date.now()) && shkFree()) shkOpen(); }
function shkOpen() {
  try { navigator.vibrate && navigator.vibrate(40); } catch (e) {}
  modal(`<div id="shk"><h2>${T('Un problème?', 'Something wrong?')}</h2><p class="small muted">${T('Fais d’abord ta capture d’écran si tu veux la montrer, puis ouvre le rapport.', 'Take your screenshot first if you want to show it, then open the report.')}</p>
    <button class="btn primary block" data-act="br-shk">${T('Signaler un bug', 'Report a bug')}</button><button class="btn block" data-act="close" style="margin-top:8px">${T('Non, c’est une erreur', 'No, it was a mistake')}</button>
    <button class="btn block ghost" data-act="br-shkoff" style="margin-top:8px">${T('Ne plus ouvrir en secouant', 'Don’t open when I shake')}</button></div>`);
}
async function shkSet(on) {
  if (on && shkAsk()) { let r = ''; try { r = await DeviceMotionEvent.requestPermission(); } catch (e) {} if (r !== 'granted') { on = false; toast(T('Ton iPhone a refusé l’accès au mouvement', 'Your iPhone denied motion access')); } }
  S.settings.shake = on ? 1 : 0; save(); shkSync(); render();
}
let shkL = false;
function shkSync() { const w = shkUse() && !document.hidden; if (w === shkL) return; shkL = w; window[w ? 'addEventListener' : 'removeEventListener']('devicemotion', shkMove); }
document.addEventListener('visibilitychange', () => { shkSync(); if (!document.hidden) setTimeout(brCheck, 4000); });
/* iPhone : la permission se redemande à chaque ouverture, au premier toucher (sans question si elle est déjà donnée) */
document.addEventListener('click', () => { if (shkAsk() && shkUse()) DeviceMotionEvent.requestPermission().catch(() => {}); }, {once: true});
setTimeout(shkSync, 4000); setTimeout(() => { brCheck(); brCount(); }, 14000);
