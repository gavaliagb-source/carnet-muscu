/* ===================== Signalement automatique des bugs =====================
   Une erreur dans l'appli est envoyée (sans tes séances ni tes données) pour que les bugs soient corrigés sans avoir à les décrire. */
const BUG = {n: 0, seen: new Set(), q: [], t: null, log: []}, BUG_DAY = 20;
function bugCatch(msg, line, col, err) {
  try {
    const m = String(msg || (err && err.message) || '').slice(0, 300); if (!m) return;
    if (/ResizeObserver|^Script error|extension:\/\/|NetworkError|Failed to fetch|Load failed|net::|AbortError|QuotaExceeded|The operation was aborted|client is offline|unavailable/i.test(m)) return;
    const k = m + '|' + line; if (BUG.seen.has(k) || BUG.n >= 15) return; BUG.seen.add(k); BUG.n++;
    BUG.q.push({m, s: String((err && err.stack) || '').slice(0, 1500), l: (line || 0) + ':' + (col || 0), v: APP_VERSION, w: String((stack && stack.length && cur().v) || ''), a: S && S.active ? 1 : 0,
      p: isNative() ? (isIOSApp() ? 'iphone-natif' : 'android') : (typeof isIOS !== 'undefined' && isIOS ? (isStandalone() ? 'iphone-app' : 'iphone-web') : 'web'), ua: navigator.userAgent.slice(0, 160), t: new Date().toISOString()});
    BUG.log = [...BUG.log, BUG.q[BUG.q.length - 1]].slice(-5); /* joint au rapport écrit par le joueur (signaler-bug.js) */
    clearTimeout(BUG.t); BUG.t = setTimeout(bugSend, 5000);
  } catch (e) {}
}
/* 10.5.12 : une panne rattrapée par le code (refus du serveur, sauvegarde manquée) n'affichait rien dans les rapports.
   Elle passe presque toujours par console.warn : on la signale donc comme une vraie erreur, sans rien changer d'autre. */
function bugNote(tag, detail) {
  try {
    const m = (String(tag || '') + ' \u00b7 ' + String(detail || '')).slice(0, 300); if (!m.trim()) return;
    if (/ResizeObserver|^Script error|extension:\/\/|NetworkError|Failed to fetch|Load failed|net::|AbortError|QuotaExceeded|The operation was aborted|client is offline|unavailable/i.test(m)) return;
    if (BUG.seen.has(m) || BUG.n >= 15) return; BUG.seen.add(m); BUG.n++;
    let vue = ''; try { vue = String((stack && stack.length && cur().v) || ''); } catch (e) {}
    BUG.q.push({m, s: '', l: 'gere', v: APP_VERSION, w: vue, a: S && S.active ? 1 : 0,
      p: isNative() ? (isIOSApp() ? 'iphone-natif' : 'android') : (typeof isIOS !== 'undefined' && isIOS ? (isStandalone() ? 'iphone-app' : 'iphone-web') : 'web'), ua: navigator.userAgent.slice(0, 160), t: new Date().toISOString()});
    BUG.log = [...BUG.log, BUG.q[BUG.q.length - 1]].slice(-5); /* joint au rapport écrit par le joueur (signaler-bug.js) */
    clearTimeout(BUG.t); BUG.t = setTimeout(bugSend, 5000);
  } catch (e) {}
}
const bugWarn = console.warn.bind(console);
console.warn = function () {
  const a = Array.prototype.slice.call(arguments);
  try { bugNote('gere', a.map(x => { try { return x && x.message ? x.message : (x && typeof x === 'object' ? JSON.stringify(x).slice(0, 120) : String(x)); } catch (e) { return ''; } }).join(' ').slice(0, 280)); } catch (e) {}
  bugWarn.apply(console, a);
};
window.addEventListener('error', e => { if (e && e.message) bugCatch(e.message, e.lineno, e.colno, e.error); });
window.addEventListener('unhandledrejection', e => { const r = e && e.reason; bugCatch(r && r.message || String(r || ''), 0, 0, r instanceof Error ? r : null); });
async function bugSend() {
  if (!bugAuto()) { BUG.q.length = 0; return; } /* pas d'accord du joueur (accord-diagnostic.js) : rien ne part, rien n'attend */
  if (!BUG.q.length || !navigator.onLine || typeof firebase === 'undefined') return;
  let u = null; try { u = firebase.auth().currentUser; } catch (e) {} if (!u) return;
  /* Audit du 2026-12-25 (S9) : 20 rapports par jour au plus par joueur (identifiant imposé : empreinte du compte, jour, numéro). L'empreinte évite d'écrire
     l'identifiant du compte en clair dans un rapport automatique. */
  let key = ''; try { key = await uidPrint(u.uid); } catch (e) { return; }
  for (const x of BUG.q.splice(0, 10)) { try { if (!await fsDaily('bugs', key, BUG_DAY, {...x, u: u.uid.slice(0, 6)})) break; } catch (e) { break; } }
}
async function bugList() {
  modal(`<h2>${T('Rapports de bugs', 'Bug reports')}</h2><div id="buglist" class="small muted">${T('Chargement…', 'Loading…')}</div>`);
  try {
    const q = await fbDb().collection('bugs').orderBy('t', 'desc').limit(80).get(), g = new Map();
    q.docs.forEach(d => { const x = d.data(), k = x.m + '|' + x.l; const o = g.get(k) || {x, n: 0, last: x.t, ps: new Set()}; o.n++; o.ps.add(x.p + ' v' + x.v); g.set(k, o); });
    const arr = [...g.values()]; window._bugTxt = arr.map(o => `[${o.n}×] ${o.x.m}\n  écran: ${o.x.w} · ${[...o.ps].join(', ')} · ${o.last}\n  ${o.x.l} ${o.x.s.split('\n').slice(0, 4).join('\n  ')}`).join('\n\n');
    $('#buglist').innerHTML = arr.length ? `<button class="btn sm block" data-act="bug-copy" style="margin-bottom:8px">📋 ${T('Copier pour Claude', 'Copy for Claude')}</button>` + arr.map(o => `<div class="card" style="padding:8px 10px;margin:6px 0"><b style="color:var(--text)">${o.n}× ${esc(o.x.m)}</b><br>${esc(o.x.w)} · ${esc([...o.ps].join(', '))}<br>${esc(dateFr(o.last))}</div>`).join('') : T('Aucun bug signalé. 🎉', 'No bugs reported. 🎉');
  } catch (e) { $('#buglist').innerHTML = esc(T('Lecture impossible : ', 'Cannot read: ') + (e.code === 'permission-denied' ? T('règles Firebase à mettre à jour (collection bugs).', 'Firebase rules need updating (bugs collection).') : e.message)); }
}

function wearInit() {
  const W = WR(); if (!W || wearInit.done) return; wearInit.done = 1;
  W.addListener('cmd', d => { try { wearCmd(d || {}); } catch (e) { console.warn('wear', e); } });
  setInterval(hrLive, 5000);
  W.status().then(r => { wearNodes = +(r && r.nodes) || 0; wearNodesT = Date.now(); if (!wearNo(r) && wearNodes > 0) wearPush(true); }, e => { wearNodes = 0; wearNo(e); });
}
function wearBody() {
  if (!wearSt) { if (!wearBody.wait) { wearBody.wait = 1; WR().status().then(r => { wearBody.wait = 0; wearSt = r || {nodes: 0}; render(); }, () => { wearBody.wait = 0; wearSt = {nodes: 0}; render(); }); } return `<p class="muted small">${T('Recherche de ta montre…', 'Looking for your watch…')}</p>`; }
  const ok = wearSt.nodes > 0, nm = (wearSt.names || []).join(', ');
  return `<p class="small" style="margin:4px 0 8px">${ok ? `<b style="color:var(--accent)">${T('Montre connectée', 'Watch connected')}</b>${nm ? ' · ' + esc(nm) : ''}` : `<b>${T('Aucune montre connectée', 'No watch connected')}</b>`}${wearSeen ? ` · ${T('appli Runelift active sur la montre', 'Runelift app active on the watch')}` : ''}</p>
    <p class="muted small" style="margin:0 0 10px">${T('Avec l\'appli Runelift installée sur ta montre : démarre une routine depuis la montre, vois l\'exercice et la série en cours, ajuste la charge et les répétitions (écran ou lunette), coche tes séries au poignet, termine ta séance, le repos vibre sur la montre et ta fréquence cardiaque s\'affiche en direct pendant la séance. Ouvre Runelift sur la montre après avoir lancé ta séance sur le téléphone.', 'With the Runelift app installed on your watch: start a routine from the watch, see the current exercise and set, adjust weight and reps (screen or bezel), check sets from your wrist, finish your workout, rest vibrates on the watch and your heart rate shows live during the workout. Open Runelift on the watch after starting your workout on the phone.')}</p>
    <button class="btn sm block" data-act="wear-refresh">${T('Vérifier la connexion', 'Check connection')}</button>`;
}
var hrTried = {};
function hcHeart() { return hcOn() && !!(hcSt && (hcSt.granted || []).includes('heart')); }
/* Pas du cardio sur tapis relus dans Health Connect après coup : si la montre a décroché pendant la séance, la distance est corrigée */
function hcSteps() { return hcOn() && !!(hcSt && (hcSt.granted || []).includes('steps')); }
const stTried = {};
/* 27 déc. 2026 : Samsung Health écrit les pas du jour d'un seul bloc, de minuit à minuit. Health Connect rend alors, pour n'importe quelle période, une part du total
   selon sa durée : ce ne sont pas les pas faits pendant la séance, et la « correction » écrivait une distance fausse (0,1 km pour une demi-heure de tapis).
   On reconnaît un bloc en lisant la même durée 12 heures plus loin dans la même journée : le nombre est le même, même pour une heure à venir.
   Vrai = un bloc, ou lecture impossible : dans le doute on ne corrige pas (nouvel essai 15 minutes plus tard). */
async function hcStepsBloc(a, b, st) {
  const j0 = new Date(a); j0.setHours(0, 0, 0, 0); const j1 = new Date(j0); j1.setDate(j1.getDate() + 1);
  const dur = b - a; let x = a + 12 * 36e5; if (x + dur > j1.getTime()) x = a - 12 * 36e5; if (x < j0.getTime()) return true;
  try { const r = await HC().readSteps({start: new Date(x).toISOString(), end: new Date(x + dur).toISOString()}); return Math.abs(Math.round(+(r && r.steps) || 0) - st) <= Math.max(1, st * .02); } catch (e) { return true; }
}
async function hcStepsFill() {
  if (!hcOn()) return 0; if (!hcSt) await hcStatus(); if (!hcSteps()) return 0;
  const now = Date.now(); let n = 0;
  for (const h of S.history.slice(-30)) {
    const s = h.exercises.length === 1 && h.exercises[0].sets.length === 1 ? h.exercises[0].sets[0] : null; if (!s || !s.ka) continue;
    const a = new Date(h.date).getTime(), b = a + Math.max(1, +h.duration || +s.r || 1) * 60000;
    if (now - b < 2 * 60000 || now - b > 3 * 864e5 || (stTried[h.id] && now - stTried[h.id] < 15 * 60000)) continue;
    stTried[h.id] = now;
    let r; try { r = await HC().readSteps({start: new Date(a).toISOString(), end: new Date(b).toISOString()}); } catch (e) { break; }
    const st = Math.round(+(r && r.steps) || 0); if (st < 30 || st <= (+s.steps || 0) + 20) continue;
    if (await hcStepsBloc(a, b, st)) continue; /* une part du total du jour, pas les pas de la séance */
    const k = s.k || CARDIO_KIND(h.exercises[0].name), m = st * (k === 'run' ? strideR() : strideW());
    s.steps = st; s.km = Math.round(m / 1000 / (kmU() === 'mi' ? 1.609 : 1) * 100) / 100; n++;
  }
  if (n) { RC = {}; DV++; save(); } return n;
}
