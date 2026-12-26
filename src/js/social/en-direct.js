/* ===================== En direct : qui s'entraîne en ce moment ===================== */
/* Audit du 2026-12-25 (P2) : la séance en cours est écrite dans la petite fiche users/{moi}/x/live, plus dans la grosse fiche (carte d'ami) que chaque ami
   à l'écoute retéléchargeait en entier à chaque série. Au plus une écriture par minute, sauf au début et à la fin ; rien du tout à l'ouverture de l'appli
   quand il n'y a pas de séance (le dernier état envoyé est retenu sur l'appareil). Les amis restés à une vieille version lisent encore l'ancien champ live. */
const LIVE_KEY = 'rl-live';
let liveLast = (() => { try { return localStorage.getItem(LIVE_KEY) || ''; } catch (e) { return ''; } })(), liveAt = 0;
let frLiveX = {}; /* séance en direct de chaque ami, lue dans sa fiche x/live (fbWatch) */
function liveState() { const a = S.active; if (invisNow()) return null; /* mode invisible */
  if (!a && typeof stp !== 'undefined' && stp && !stp.done && stp.rt) { const st = stp.steps[stp.i] || {k: 0}; return {k: 'st', r: T(stp.rt.n[0], stp.rt.n[1] || stp.rt.n[0]), st: new Date(stp.t0).toISOString(), s: stp.i, e: st.k + 1, n: stp.rt.items.length, it: stp.rt.items.slice(0, 25).map(x => ({n: stName(x), k: stK(x), sec: +x.sec || 30, sets: stSets(x), sides: !!x.sides, reps: stK(x) === 'reps' ? stRepsN(x) : 0, hold: +x.hold || 0, ...(sessSh() ? {} : liveExt({...x, img: stItImg(x)}))})), ...(sessSh() ? {sh: sessSh()} : {})}; }
  if (!a) return null; const ex = a.exercises || [], done = ex.reduce((n, e) => n + (e.sets || []).filter(x => x.done).length, 0), exd = ex.filter(e => (e.sets || []).some(x => x.done)).length; return {r: a.routineName || T('Séance', 'Workout'), st: a.start, s: done, e: exd, n: ex.length, ...(sessSh() ? {sh: sessSh()} : {})}; }
async function liveSync(force) {
  const fr = S.settings.fr; if (!fr || !fr.fb || !fr.on || !navigator.onLine) return;
  if (typeof firebase === 'undefined' || !firebase.apps.length) return;
  const u = firebase.auth().currentUser; if (!u) return;
  const st = liveState(), k = JSON.stringify(st), was = liveLast;
  if (!force && k === liveLast && (!st || Date.now() - liveAt < 240000)) return;
  const edge = !st || !was || was === 'null'; /* début ou fin de séance : tout de suite */
  if (!force && !edge && Date.now() - liveAt < 60000) return; /* sinon, au plus une écriture par minute */
  liveLast = k; liveAt = Date.now();
  try { await fbDb().collection('users').doc(u.uid).collection('x').doc('live').set({v: st, up: new Date().toISOString()}); try { localStorage.setItem(LIVE_KEY, k); } catch (e) {} }
  catch (e) { liveLast = ''; fbErr(e, 'liveSync'); }
}
/* Fiche x/live d'un ami → même forme que l'ancien champ live */
function liveIn(d) { return d && d.v && typeof d.v === 'object' ? safeLive({...d.v, up: d.up}) : null; }
/* 12.15.7 : au retour dans l'appli (Android met la connexion Firestore en veille), on rouvre la connexion.
   Les écoutes reprennent avec leur jeton de reprise : seuls les documents changés sont relus (quota Spark). */
let liveHidAt = 0, fbNetP = null;
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') { liveHidAt = Date.now(); return; }
  if (!liveHidAt || Date.now() - liveHidAt < 15000) return;
  liveHidAt = 0;
  if (typeof firebase === 'undefined' || !firebase.apps.length || !firebase.auth().currentUser || !navigator.onLine) return;
  const db = fbDb(); if (typeof db.disableNetwork !== 'function') { fbWatch(); liveSync(true); return; }
  fbNetP = db.disableNetwork().then(() => db.enableNetwork()).catch(() => {}).then(() => { fbNetP = null; fbWatch(); liveSync(true); });
});
setInterval(() => { liveSync(false); sessTick(); }, 5000); // n'écrit que si l'état change (début, nouvelle série, fin) : un ami voit le début en quelques secondes
const frLw = c => { const d = frData[c] && frData[c].d, w = d && d.lw; if (!w || typeof w !== 'object' || !Array.isArray(w.ex) || !w.ex.length || !(Date.now() - new Date(w.st) < 4 * 3600e3)) return null; return {st: sStr(w.st, 40), n: sStr(w.n, 80), ex: w.ex.slice(0, 25).map(e => e && typeof e === 'object' ? {n: sStr(e.n, 100), ns: sInt(e.ns, 1, 1, 20), r: sNum(e.r), ...(e.k === 'c' ? {k: 'c'} : sRg(e.rg) ? {rg: sRg(e.rg)} : {})} : null).filter(e => e && e.n)}; };
const frLiveOk = L => !!(L && L.up && Date.now() - new Date(L.up) < 12 * 60000);
/* La plus récente des deux sources : la petite fiche x/live (versions à jour) et l'ancien champ live de la carte d'ami */
const frLive = c => [frLiveX[c], frData[c] && frData[c].live].filter(frLiveOk).sort((a, b) => new Date(b.up) - new Date(a.up))[0] || null;
function liveCard() {
  const fr = FRS(), L = (fr.list || []).map(f => ({f, L: frLive(f.c)})).filter(x => x.L); if (!L.length) return '';
  return `<div class="card livec"><b>🟢 ${T('En direct', 'Live')}</b>${L.map(({f, L: l}) => `<div class="row between" style="margin-top:8px;gap:8px"><span class="small"><b>${esc(f.n || '')}</b> ${l.k === 'st' ? T('s\'étire', 'is stretching') : T('s\'entraîne', 'is training')} · ${esc(l.r)}<br><span class="muted">${l.k === 'st' ? `${T('étirement', 'stretch')} ${l.e}/${l.n}` : `${l.s} ${T('séries', 'sets')} · ${l.e}/${l.n} ${T('exercices', 'exercises')}`} · ${T('depuis', 'for')} ${Math.max(1, Math.round((Date.now() - new Date(l.st)) / 60000))} min</span></span>${l.k === 'st' && (l.it || []).length ? `<button class="btn sm primary" data-act="fr-stjoin" data-c="${f.c}">${T('Rejoindre', 'Join')}</button>` : ''}${l.k !== 'st' && frLw(f.c) ? `<button class="btn sm primary" data-act="fr-join" data-c="${esc(f.c)}">${T('Rejoindre', 'Join')}</button>` : ''}<button class="btn sm" data-act="fr-cheer" data-c="${f.c}">🔥 ${T('Encourager', 'Cheer')}</button></div>`).join('')}</div>`;
}
const cheerT = {};
async function frCheer(c) {
  if (cheerT[c] && Date.now() - cheerT[c] < 120000) { toast(T('🔥 Déjà envoyé. Patiente un peu.', '🔥 Already sent. Wait a moment.')); return; }
  const u = firebase.auth().currentUser; if (!u || !fbIs(c)) return; cheerT[c] = Date.now();
  try { await inboxAdd(c.slice(3), inboxPayload(u.uid, myNm(), {type: 'cheer', e: '🔥'})); toast(T('🔥 Encouragement envoyé!', '🔥 Cheer sent!')); } catch (e) { toast('⚠️ ' + e.message); }
}
/* Remercier un ami qui m'a encouragé (un seul petit message, une fois par encouragement) */
async function frThank(uidTo, nid) {
  const u = fbMe(), n = nid && NOTIFS().find(x => x.id === nid); if (!u || !uidTo || isBlk(uidTo)) return;
  if (n && n.ty) return; const k = 'ty:' + uidTo; if (cheerT[k] && Date.now() - cheerT[k] < 60000 && !n) return; cheerT[k] = Date.now();
  if (n) { n.ty = 1; n.read = true; saveLocal(); }
  document.querySelectorAll(`[data-act="fr-thank"][data-u="${uidTo}"]${nid ? `[data-id="${nid}"]` : ''}`).forEach(b => { b.outerHTML = `<span class="muted small">${T('Remercié', 'Thanked')}</span>`; });
  try { await inboxAdd(uidTo, inboxPayload(u.uid, myNm(), {type: 'ty'})); toast(T('Merci envoyé!', 'Thanks sent!')); }
  catch (e) { if (n) { n.ty = 0; saveLocal(); } toast('⚠️ ' + e.message); }
}
const thankBtn = n => n.ty ? `<span class="muted small" style="flex:none">${T('Remercié', 'Thanked')}</span>` : `<button class="btn sm" style="flex:none" data-act="fr-thank" data-u="${esc(n.uid || String(n.c || '').replace(/^fb:/, ''))}" data-id="${esc(n.id)}">${T('Merci', 'Thank')}</button>`;
function cheerShow(m) {
  if (Date.now() - new Date(m.t || 0) > 30 * 60000) return;
  const o = document.createElement('div'); o.className = 'cheero'; o.innerHTML = `<span>${esc(m.e || '🔥')}</span><div><b>${esc(m.name || '')}</b> ${T('t\'encourage!', 'cheers you on!')}</div>${m.from && m.nid ? `<button class="btn sm primary" data-act="fr-thank" data-u="${esc(m.from)}" data-id="${esc(m.nid)}">${T('Merci', 'Thank')}</button>` : ''}`; document.body.appendChild(o);
  if (S.settings.haptic !== false) haptic([60, 40, 60]); setTimeout(() => o.remove(), 6000);
}

