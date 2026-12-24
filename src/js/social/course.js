/* ===================== 12.300.0 : la course « Premier à… » entre deux amis =====================
   Le premier qui atteint le nombre gagne ; si personne n'y arrive à temps, c'est celui qui en a fait le plus.
   Défi {k: 'race', x: exercice (CRS), n: but, d: jours, v: 4}. Pompes, squats, fentes, burpees, planche : seulement ce que la caméra a compté (gage-cam.js) ; cardio et km : les vraies séances.
   S.race[id du défi] = {début du passage devant la caméra: [répétitions, fin]} : deux téléphones s'additionnent sans jamais compter deux fois le même passage.
   Le score publié (cp) est un seul nombre : le compte, ou, une fois arrivé, but + 1 + secondes d'avance sur la fin. Le premier arrivé a donc toujours le plus grand score : chCheck, gages et historique marchent sans rien changer. */
const CRS = {
  push: {n: ['pompes', 'push-ups'], cam: 'push', pre: [100, 300, 500, 1000], hi: 100}, squat: {n: ['squats', 'squats'], cam: 'squat', pre: [100, 300, 500, 1000], hi: 200},
  lunge: {n: ['fentes', 'lunges'], cam: 'lunge', pre: [100, 200, 500, 1000], hi: 150}, burpee: {n: ['burpees', 'burpees'], cam: 'burpee', pre: [50, 100, 200, 300], hi: 60},
  plank: {n: ['min de planche', 'min of plank'], cam: 'plank', u: 60, pre: [5, 10, 20, 30], hi: 10}, min: {n: ['min de cardio', 'min of cardio'], pre: [60, 120, 200, 300], hi: 120}, km: {n: ['km à pied', 'km on foot'], pre: [5, 10, 20, 40], hi: 15}};
const CRS_MAX = 10000, crU = c => CRS[c.x].u || 1;
const crOk = c => !!(c && Object.hasOwn(CRS, c.x) && +c.n > 0 && +c.n <= CRS_MAX * crU(c));
/* Unité affichée : la planche en minutes, les km dans l'unité du joueur */
const crK = c => c.x === 'km' && kmU() === 'mi' ? 1 / 1.609 : 1 / crU(c);
const crNum = (c, v) => { const q = Math.max(0, v) * crK(c); return (c.x === 'km' || c.x === 'plank' ? Math.round(q * 10) / 10 : Math.floor(q + 1e-6)).toLocaleString(LOC()); };
const crUnit = c => c.x === 'km' && kmU() === 'mi' ? T('milles à pied', 'miles on foot') : T(...CRS[c.x].n);
const crName = c => T(`Premier à ${crNum(c, c.n)} ${crUnit(c)}`, `First to ${crNum(c, c.n)} ${crUnit(c)}`);
const chName = c => c.k === 'race' && crOk(c) ? crName(c) : `${CH_KINDS[c.k][1]} ${T(...CH_KINDS[c.k][0])}`;
/* Mon compte et l'instant où j'ai atteint le but (ou null) */
function crMine(c) {
  const a = +new Date(c.from), b = +new Date(c.end0 || c.until), L = []; let v = 0, at = null;
  if (CRS[c.x].cam) Object.values((S.race || {})[c.id] || {}).forEach(q => { if (Array.isArray(q) && +q[0] > 0) L.push([+q[1], +q[0]]); });
  else S.history.forEach(h => { const t = +new Date(h.date); if (!(t >= a && t < b)) return; let m = 0;
    (h.exercises || []).forEach(e => (e.sets || []).forEach(s => { if (s.u !== 'c' || s.done === false) return; m += c.x === 'min' ? wcMin(e.name, s) : ['run', 'walk'].includes(CARDIO_KIND(e.name || '')) ? (+s.km || 0) * (kmU() === 'mi' ? 1.609 : 1) : 0; })); if (m) L.push([t, m]); });
  L.filter(q => q[0] >= a && q[0] <= b).sort((x, y) => x[0] - y[0]).forEach(([t, m]) => { v += m; if (at === null && v >= c.n - 1e-6) at = t; });
  return {v: Math.min(v, +c.n), at};
}
const crScore = c => { const m = crMine(c); return m.at === null ? Math.round(m.v * 100) / 100 : +c.n + 1 + Math.round((+new Date(c.end0 || c.until) - m.at) / 1000); };
const crAt = (c, sc) => sc > +c.n ? Math.max(+new Date(c.from), +new Date(c.end0 || c.until) - (sc - c.n - 1) * 1000) : null;
/* La course s'arrête quand le premier arrive (appelé par chList) */
function crEnd(c) {
  if (c.k !== 'race' || c.st !== 'on') return c; c.end0 = c.until; const d = frData[c.other] && frData[c.other].d, th = d && d.cp ? +d.cp[c.id] || 0 : 0, L = [crMine(c).at, crAt(c, th)].filter(x => x !== null);
  if (L.length) c.until = new Date(Math.min(...L, +new Date(c.end0))).toISOString(); return c;
}
const crLate = c => Date.now() > +new Date(c.end0 || c.until) + 3 * 864e5; /* le téléphone de l'ami n'a jamais répondu : on tranche avec ce qu'on sait */
const crDays = c => c.st === 'on' ? Math.max(1, Math.ceil((+new Date(c.end0 || c.until) - Date.now()) / 864e5)) : chDays(c);
function crPerDay(c, v = 0) { const n = Math.max(0, c.n - v), d = crDays(c), q = n * crK(c) / d; return (q < 10 && ['km', 'plank'].includes(c.x) ? Math.round(q * 10) / 10 : Math.ceil(q)).toLocaleString(LOC()); }
const crHard = c => c.n / crU(c) / crDays(c) > CRS[c.x].hi;
/* La carte d'une course en cours ou finie */
function crRow(c, nm, me, th, fd) {
  const over = Date.now() >= +new Date(c.until), mine = crMine(c), tv = Math.min(+c.n, th || 0), ms = +new Date(c.until) - Date.now(), left = ms < 864e5 ? `${Math.max(1, Math.ceil(ms / 3600e3))} h` : `${Math.ceil(ms / 864e5)} ${T('j', 'd')}`;
  const bar = (av, n, v, k) => `<div class="crl${k}">${av}<div><div class="row between small"><b>${n}</b><span>${crNum(c, v)} / ${crNum(c, c.n)}</span></div><div class="crb"><i style="width:${Math.min(100, v / c.n * 100).toFixed(1)}%"></i></div></div></div>`;
  const res = !over ? '' : me > (th || 0) ? `<b style="color:var(--ok)">${mine.at !== null ? T('Arrivé premier!', 'You got there first!') : T('Gagné : tu en as fait le plus', 'Won: you did the most')}</b>` : me < (th || 0) ? `<b>${T(`${esc(nm)} gagne la course`, `${esc(nm)} wins the race`)}</b>` : T('Égalité', 'Tie');
  return `<div data-challenge-id="${esc(c.id)}" class="chrow"><div class="row between small" style="gap:8px"><b style="font-size:15px">${esc(crName(c))}</b><span class="muted" style="flex:none">${over ? T('terminé', 'over') : left}</span></div>
    ${bar(chAvMe(), T('Moi', 'Me'), mine.v, ' me')}${bar(fd ? frAv(fd, c.other, 'sm') : `<span class="frav sm">${esc((nm[0] || '?').toUpperCase())}</span>`, esc(nm), tv, '')}
    ${over ? `<div class="small" style="margin-top:8px">${res}</div>` : `${CRS[c.x].cam ? ggCamOk() ? `<button class="btn primary block" style="margin-top:12px" data-act="cr-cam" data-id="${esc(c.id)}">${ic('camera', 18)} ${T('Compter devant la caméra', 'Count on camera')}</button>` : `<p class="small muted" style="margin:10px 0 0">${T('Cet appareil n’a pas de caméra : ouvre Runelift sur ton téléphone pour avancer.', 'This device has no camera: open Runelift on your phone to move forward.')}</p>` : `<p class="small muted" style="margin:10px 0 0">${T('Ton cardio fait avancer la course automatiquement.', 'Your cardio moves the race forward automatically.')}</p>`}
    <div class="small muted" style="margin-top:8px">${T(`Il te reste environ ${crPerDay(c, mine.v)} par jour.`, `About ${crPerDay(c, mine.v)} a day to go.`)}${ggOf(c) ? ` ${T('Gage', 'Forfeit')}${CLN()} ${esc(ggName(ggOf(c)))}` : ''}</div>${fbIs(c.other) ? `<div class="chtx">${CH_TX.map(e => `<button data-act="ch-tx" data-id="${esc(c.id)}" data-e="${e}">${e}</button>`).join('')}</div>` : ''}`}${ggCardAction(c)}</div>`;
}
/* Ce que je vois avant d'accepter */
const crInfo = c => `<br><span class="muted">${T(`Environ ${crPerDay(c)} par jour`, `About ${crPerDay(c)} a day`)}${CRS[c.x].cam ? ` · ${T('compté par la caméra', 'counted by the camera')}` : ''}</span>${crHard(c) ? `<br><span style="color:var(--warm)">${crWarn()}</span>` : ''}`;
const crWarn = () => T('C’est beaucoup si tu n’es pas habitué. Répartis l’effort dans la journée et arrête en cas de douleur.', 'That’s a lot if you’re not used to it. Spread it through the day and stop if it hurts.');
/* Écran de création */
function crForm() {
  const D = chDraft, k = CRS[D.x], c = {x: D.x, n: crTarget(), d: D.d, st: ''};
  return `<label style="margin-top:12px">${T('Quel est l’objectif?', 'What’s the goal?')}</label><div class="chips">${Object.keys(CRS).map(x => `<button class="chip ${D.x === x ? 'on' : ''}" data-act="cr-x" data-x="${x}">${esc(crUnit({x}).replace(/^./, s => s.toUpperCase()))}</button>`).join('')}</div>
    <div class="crn"><input type="number" inputmode="decimal" min="1" max="${CRS_MAX}" id="crn" value="${esc(D.n)}" aria-label="${T('Nombre', 'Number')}" data-noic><span>${esc(crUnit(c))}</span></div><div class="chips">${k.pre.map(n => `<button class="chip ${+D.n === n ? 'on' : ''}" data-act="cr-n" data-n="${n}">${n.toLocaleString(LOC())}</button>`).join('')}</div>
    <p class="small" id="crd" style="margin:8px 0 0">${crDraftTx()}</p>`;
}
const crTarget = () => { const n = Math.min(CRS_MAX, Math.max(0, +String(chDraft.n).replace(',', '.') || 0)); return Math.round(n / crK({x: chDraft.x}) * 100) / 100; };
function crDraftTx() {
  const c = {x: chDraft.x, n: crTarget(), d: chDraft.d, st: ''}; if (!crOk(c)) return `<span class="muted">${T('Entre un nombre.', 'Enter a number.')}</span>`;
  return `<b>${T(`Environ ${crPerDay(c)} par jour`, `About ${crPerDay(c)} a day`)}</b> <span class="muted">${CRS[c.x].cam ? T('· la caméra compte, sur le téléphone ou dans le navigateur. Rien n’est filmé ni envoyé.', '· the camera counts, on the phone or in the browser. Nothing is recorded or sent.') : c.x === 'min' ? T('· une marche compte pour la moitié.', '· walking counts for half.') : T('· course et marche de tes séances de cardio.', '· runs and walks from your cardio.')}</span>${crHard(c) ? `<br><span style="color:var(--warm)">${crWarn()}</span>` : ''}`;
}
/* Caméra : C = passage ouvert (ggC). Gardé toutes les 5 répétitions, au cas où l'appli se ferme */
function crCam(id) { const c = chList().find(x => x.id === id && x.k === 'race'); if (!c || !CRS[c.x].cam || c.st !== 'on' || Date.now() >= +new Date(c.until)) { render(); return; } ggCamOpen(id, '', c); }
function crKeep(C, end) {
  const n = Math.min(C.n, C.tot - C.p0); if (!(n > 0)) return; const R = S.race = S.race && typeof S.race === 'object' ? S.race : {}, o = R[C.id] = R[C.id] || {}; if (!o[C.ck] || o[C.ck][0] < n) o[C.ck] = [n, Date.now()];
  if (!end) { saveLocal(); return; } save(); crTick(); if (frOn()) frQueue(true);
}
/* Prévient l'ami à la moitié et à l'arrivée, une fois ; oublie les vieilles courses */
function crTick() {
  const fr = FRS(), M = fr.crM = fr.crM || {}; let ch = false; const L = chList().filter(c => c.k === 'race');
  L.forEach(c => { if (c.st !== 'on' || Date.now() > +new Date(c.end0) + 864e5) return; const m = crMine(c), s = m.at !== null ? 2 : m.v >= c.n / 2 ? 1 : 0; if (s <= (M[c.id] || 0)) return; M[c.id] = s; ch = true; chSend(c.other, {type: 'chr', id: c.id, k: s === 2 ? 'w' : 'h'}); });
  Object.keys(M).forEach(k => { if (!L.some(c => c.id === k)) { delete M[k]; ch = true; } });
  Object.entries(S.race || {}).forEach(([k, o]) => { if (Math.max(0, ...Object.values(o || {}).map(q => +(q || [])[1] || 0)) < Date.now() - 45 * 864e5) { delete S.race[k]; ch = true; } });
  if (ch) save();
}
function raceMerge(B, R) { /* deux appareils : tous les passages, le plus grand compte pour un même passage */
  if (!R.race || typeof R.race !== 'object') return; const X = B.race = B.race && typeof B.race === 'object' ? B.race : {};
  Object.entries(R.race).forEach(([id, o]) => { if (!o || typeof o !== 'object') return; const b = X[id] = X[id] || {}; Object.entries(o).forEach(([k, q]) => { if (Array.isArray(q) && (!b[k] || +q[0] > +b[k][0])) b[k] = q; }); });
}
