/* ===================== Copie complète d'une séance pour mes amis (26 déc. 2026, demande du propriétaire) =====================
   Règle : peu importe comment un ami prend ma séance (« Rejoindre » en direct, « Faire cette séance » dans le fil, l'enregistrer), il reçoit
   tout pareil : séries, repos, supersets, consignes, images, vidéos, exercices créés. Seules les charges restent chez moi.
   Comment : la séance est rangée comme un partage (sharePack → shares/<id>, sans charges) ; la fiche en direct (v.sh) et la séance finie (h.sh,
   S.stretchLog[].sh, recopiée dans ma carte d'ami) ne gardent que ce petit numéro. Le même contenu garde le même numéro : refaire la même
   routine n'écrit rien de plus. Mes notes et mes photos d'exercice ne partent qu'avec mon accord (S.settings.shPers, demandé une fois). */
const SESS_Q = 'rl-shq';
let sessL = {sid: '', k: '', id: '', at: 0}, sessBusy = false, sessAsked = '', sessQ = null;

/* Séance de muscu → routine sans aucune charge */
function sessR(a) {
  return {name: String(a.routineName || T('Séance', 'Workout')).slice(0, 80), exercises: (a.exercises || []).filter(e => e && e.name && (e.sets || []).length).slice(0, 40).map(e => {
    const t = e.target || {}, o = {...t}, S0 = e.sets, c = S0.some(s => s.u === 'c') || isCardio(e); ['wAt', 'mach', 'target', 'inc', 'sl', 'ss', 'rest', 'note'].forEach(k => delete o[k]);
    o.name = e.name; o.weight = ''; if (e.rest) o.rest = e.rest; if (e.ss) o.ss = e.ss; if (t.note) o.note = t.note;
    if (c) { o.cardio = true; o.sets = 1; o.reps = String(Math.max(1, Math.round(S0.reduce((n, s) => n + (+s.r || +s.ph || 0), 0)) || 20)); return o; }
    const sl = Array.isArray(t.sl) ? t.sl : []; o.sl = S0.slice(0, 20).map((s, i) => ({w: '', r: String((sl[i] && sl[i].r) || t.reps || s.ph || s.r || '10').slice(0, 12), ...(['W', 'F', 'D'].includes(s.t) ? {t: s.t} : {})}));
    o.sets = Math.max(1, S0.filter(s => s.t !== 'W').length); o.reps = String(t.reps || (o.sl.find(s => !s.t) || o.sl[0]).r); if (S0.some(s => s.u === 's')) o.timed = true; return o; })};
}
/* Routine d'étirements en cours → contenu à partager */
const sessSt = rt => ({n: rt.n, ...(rt.d ? {d: rt.d} : {}), items: (rt.items || []).map(it => ({...it}))});
/* La séance que je fais en ce moment, si elle peut être montrée ; rien pour la routine d'un client de l'entraîneur ni l'étirement libre */
function sessNow() {
  if (invisNow()) return null; const a = S.active;
  if (a) { const R = !a.cl && (a.exercises || []).length ? sessR(a) : null; return R && R.exercises.length ? {kind: 'r', sid: a.start, R} : null; }
  return typeof stp !== 'undefined' && stp && !stp.done && stp.rt && !stp.rt.free && (stp.rt.items || []).length ? {kind: 's', sid: 'stretch-' + stp.t0, R: sessSt(stp.rt)} : null;
}
const sessSid = () => S.active ? S.active.start : typeof stp !== 'undefined' && stp && !stp.done ? 'stretch-' + stp.t0 : '';
const sessSh = () => sessL.id && sessL.sid === sessSid() ? sessL.id : '';
/* J'ai des amis en ligne, j'ai accepté les règles et je suis connecté */
function sessUser() {
  const fr = S.settings.fr; if (!fr || !fr.fb || !fr.on || !S.settings.ugcOk || !navigator.onLine || !(fr.list || []).some(f => fbIs(f.c)) || (typeof mdrBan === 'function' && mdrBan())) return null;
  return typeof firebase !== 'undefined' && firebase.apps && firebase.apps.length ? firebase.auth().currentUser : null;
}
/* Y a-t-il une note ou une photo à moi dedans? */
function sessPers(n) {
  const M = S.exerciseMedia || {}, ph = x => !!M[exerciseKey(x)];
  return n.kind === 's' ? n.R.items.some(it => stNames(it).some(ph)) : n.R.exercises.some(e => ph(e.name) || !!exNote(e.name));
}
function sessPersAsk() {
  modal(`${shHead(T('Tes notes et tes photos aussi?', 'Your notes and photos too?'))}<div class="sbd">
    <p class="small" style="margin:0 0 8px">${T('Quand un ami rejoint ou refait ta séance, il reçoit les mêmes exercices, séries, repos, images et vidéos que toi, sans tes charges.', 'When a friend joins or repeats your workout, they get the same exercises, sets, rest times, pictures and videos as you, without your weights.')}</p>
    <p class="small" style="margin:0 0 12px">${T('Veux-tu qu’il reçoive aussi tes notes d’exercice et les photos que tu as prises? Tu peux changer d’avis dans Réglages > Notifications et rappels.', 'Do you also want them to get your exercise notes and the photos you took? You can change your mind in Settings > Notifications and reminders.')}</p>
    <button class="btn primary block" data-act="sh-pers" data-v="1">${T('Oui, avec mes notes et photos', 'Yes, with my notes and photos')}</button>
    <button class="btn block" data-act="sh-pers" data-v="0" style="margin-top:8px">${T('Non, sans elles', 'No, without them')}</button></div>`, {id: 'shpers'});
}
function sessPersPick(yes) { S.settings.shPers = !!yes; save(); closeModal(); sessL.at = 0; sessTick(); }
/* Appelé toutes les 5 secondes (setInterval de en-direct.js) : n'écrit que si le contenu a changé, au plus une fois par minute */
async function sessTick() {
  if (sessBusy) return; let u = null; try { u = sessUser(); } catch (e) {} if (!u) return;
  sessBusy = true;
  try {
    await sessFlush(u); const n = sessNow(); if (!n) return;
    const pers = S.settings.shPers === true, k = JSON.stringify([n.kind, n.R, pers]);
    if (S.settings.shPers == null && sessAsked !== n.sid && !modals.length && sessPers(n)) { sessAsked = n.sid; sessPersAsk(); }
    if (sessL.sid === n.sid && (sessL.k === k || Date.now() - sessL.at < 60000)) return;
    const was = sessL.sid === n.sid ? sessL.id : ''; sessL = {sid: n.sid, k: '', id: was, at: Date.now()};
    const id = await sharePack(n.kind, [n.R], null, u, pers); if (sessL.sid !== n.sid) return;
    sessL.k = k; if (id !== was) { sessL.id = id; if (sessNow()) liveSync(true); }
  } catch (e) { console.warn('copie de séance', e); } finally { sessBusy = false; }
}
/* Fin de séance : la copie du moment est rangée (tout de suite, ou plus tard si le réseau manque) puis notée sur la séance */
const sessQGet = () => { if (!sessQ) { try { sessQ = JSON.parse(localStorage.getItem(SESS_Q) || '[]'); } catch (e) {} if (!Array.isArray(sessQ)) sessQ = []; } return sessQ; };
const sessQPut = L => { sessQ = L; try { if (L.length) localStorage.setItem(SESS_Q, JSON.stringify(L)); else localStorage.removeItem(SESS_Q); } catch (e) {} };
function sessEnd(kind, id, src) {
  const fr = S.settings.fr; if (!fr || !fr.fb || !fr.on || src.cl) return;
  const R = kind === 'r' ? sessR(src) : sessSt(src); if (!(R.exercises || R.items).length) return;
  sessQPut([...sessQGet().filter(x => x.id !== id), {kind, id, R}].slice(-5)); setTimeout(sessTick, 400);
}
async function sessFlush(u) {
  let n = 0;
  for (const q of sessQGet().slice()) {
    const rec = q.kind === 'r' ? S.history.find(h => h.id === q.id) : (S.stretchLog || []).find(x => x.id === q.id);
    if (rec) { rec.sh = await sharePack(q.kind, [q.R], null, u, S.settings.shPers === true); n++; }
    sessQPut(sessQGet().filter(x => x.id !== q.id));
  }
  if (n) { save(); try { if (frOn()) frQueue(false); } catch (e) {} }
}

/* ---------- Chez l'ami ---------- */
/* La copie complète, ou null (vieille version de l'appli, hors ligne) */
async function sessGet(id, kind) {
  if (!id) return null;
  try { const d = await Promise.race([shareGet(id), new Promise(r => setTimeout(() => r(null), 7000))]); if (!d || typeof d.z !== 'string') return null;
    const o = cleanShare(await unpackShare(d.z)); return o && o.k === kind && o.items[0] ? o.items[0] : null; } catch (e) { return null; }
}
const sessPoor = () => T('Copie simple : les images et les vidéos de ton ami n’ont pas pu être chargées.', 'Basic copy: your friend’s pictures and videos couldn’t be loaded.');
const frNameOf = c => (frData[c] && frData[c].d && frData[c].d.name) || '?';
const sessPh = phs => { if (phs.length) shImpPh(phs).then(() => save()).catch(() => {}); };
/* Exercices de la copie : médias, notes et fiches rangés chez moi sans écraser les miens ; jamais de charge */
const sessEx = (R, phs) => R.exercises.map(e => { const o = shExIn(e, phs); o.weight = ''; delete o.mach; if (o.sl) o.sl = o.sl.map(s => ({...s, w: ''})); return o; });
/* Ancienne copie (noms, séries, reps) */
const sessLight = ex => (Array.isArray(ex) ? ex : []).filter(e => e && e.n).slice(0, 25).map(e => e.k === 'c' ? {name: e.n, sets: 1, reps: String(Math.max(1, Math.round(+e.r || 20))), weight: '', cardio: true} : {name: e.n, sets: Math.max(1, Math.min(10, +e.ns || 3)), reps: sRg(e.rg) || String(Math.max(1, Math.round(+e.r || 10))), weight: ''});
/* Étirements d'une séance finie, sans copie complète */
const sessLightSt = s => ({n: [s.n, s.n], items: (s.ex || []).filter(e => e && e.n).slice(0, 25).map(e => ({n: [e.n, e.n], k: 'hold', sec: Math.max(5, +e.r || 30), sets: Math.max(1, Math.min(10, +e.ns || 1)), sides: false}))});

/* S'entraîner avec un ami : sa séance, avec MES poids (ma dernière fois sur chaque exercice) */
function frTrainFrom(name, L, who) {
  if (!L.length) { toast(T('Rien à copier dans cette séance', 'Nothing to copy in this workout')); return false; }
  if (S.active && !ask(T('Une séance est déjà en cours. La remplacer?', 'A workout is already in progress. Replace it?'))) { openWorkout(); return false; }
  let mine = 0;
  S.active = {routineId: null, routineName: T(`${name} avec ${who}`, `${name} with ${who}`).slice(0, 80), start: new Date().toISOString(), with: who,
    exercises: L.map(e => { const last = lastFor(e.name); if (last) mine++; const sets = e.cardio ? [{w: '', r: '', ph: String(parseInt(e.reps, 10) || 20), u: 'c', done: false}] : mkSetsFromRoutine(e, last);
      return {name: e.name, orig: e.name, n0: sets.length, n0w: sets.filter(s => s.t !== 'W').length, ...(e.ss ? {ss: e.ss} : {}), ...(e.rest ? {rest: e.rest} : {}), note: '', target: {...e}, sets}; })};
  fixSS(S.active.exercises); ggInject(S.active); save(); closeAll(); openWorkout(); try { frQueue(false); } catch (e) {} setTimeout(() => liveSync(true), 300);
  const nw = L.length - mine;
  toast(T(`Séance de ${who} copiée : ${mine} exercice${mine > 1 ? 's' : ''} avec tes poids${nw ? `, ${nw} nouveau${nw > 1 ? 'x' : ''} pour toi` : ''}`, `${who}'s workout copied: ${mine} exercise${mine > 1 ? 's' : ''} with your weights${nw ? `, ${nw} new to you` : ''}`));
  return true;
}
const sessWait = () => toast(T('Copie de la séance…', 'Copying the workout…'));
async function frJoin(c) {
  const w = frLw(c), l = frLive(c), who = frNameOf(c); if (!w) { toast(T('Sa séance n\'est plus en cours', 'Their workout is no longer in progress')); return; }
  if (l && l.sh) sessWait(); const R = l && l.sh ? await sessGet(l.sh, 'r') : null, phs = [];
  if (frTrainFrom(w.n || T('Séance', 'Workout'), R ? sessEx(R, phs) : sessLight(w.ex), who)) { sessPh(phs); if (!R) toast(sessPoor()); }
}
async function frStJoin(c) {
  const l = frLive(c), who = frNameOf(c); if (!l || l.k !== 'st' || !(l.it || []).length) { toast(T('Ses étirements sont terminés', 'Their stretching session is over')); return; }
  if (l.sh) sessWait(); const R = l.sh ? await sessGet(l.sh, 's') : null;
  sessStGo(R || {n: [l.r, l.r], items: l.it.map(x => ({n: [x.n, x.n], k: x.k, sec: x.sec, sets: x.sets, sides: x.sides, ...(x.reps ? {reps: x.reps} : {}), ...(x.hold ? {hold: x.hold} : {}), ...liveExt(x)}))}, who, !R);
}
function sessStGo(R, who, poor) {
  const phs = [], rt = {...R, id: 'live', items: R.items.map(it => shStIn(it, phs))}; save(); startStretchObj(rt); sessPh(phs);
  setTimeout(() => { if (stp && !stp.done) stWgFill(stp.rt).then(n => { if (n) { stSave(); render(); } }).catch(() => {}); }, 500);
  toast(poor ? sessPoor() : T(`Tu t'étires avec ${who}`, `Stretching with ${who}`));
}
/* « Faire cette séance » : la démarrer tout de suite, ou la garder comme routine pour plus tard */
function frSessOf(c, sid) { const d = frData[c] && frData[c].d, s = d && Array.isArray(d.s) ? d.s.find(y => y && y.id === sid) : null; return s ? {d, s} : null; }
function frTrainAsk(c, sid) {
  const x = frSessOf(c, sid); if (!x) return; const n = (x.s.ex || []).filter(e => e && e.n).length, st = !!x.s.st, def = T('De mes amis', 'From friends'), who = esc(x.d.name || '?'), at = `data-c="${esc(c)}" data-s="${esc(sid)}"`;
  modal(`<div class="row between"><h2 style="margin:0">${esc(x.s.n || T('Séance', 'Workout'))}</h2><button class="btn sm" data-act="close">✕</button></div>
    <p class="small muted" style="margin:4px 0 12px">${st ? T(`Étirements de ${who} : tu fais exactement les mêmes.`, `${who}'s stretching: you do exactly the same.`) : T(`Séance de ${who} · ${n} exercice${n > 1 ? 's' : ''}. Tout vient de sa séance, sauf les charges : elles viennent de tes dernières séances.`, `${who}'s workout · ${n} exercise${n > 1 ? 's' : ''}. Everything comes from their workout except the weights, which come from your recent ones.`)}</p>
    <button class="btn primary block" data-act="fr-train-go" ${at}>${ic('play', 18)} ${T('Démarrer maintenant', 'Start now')}</button>
    <div class="sep" style="margin:14px 0 10px;border-top:1px solid var(--line)"></div>
    <label>${T('Ou l\'enregistrer comme routine', 'Or save it as a routine')}</label>
    <input id="ftn" value="${esc(`${x.s.n || T('Séance', 'Workout')} (${x.d.name || '?'})`.slice(0, 80))}">
    ${st ? '' : `<select id="ftf" style="margin-top:8px">${[...new Set([def, ...folders()])].map(f => `<option${f === def ? ' selected' : ''}>${esc(f)}</option>`).join('')}</select>`}
    <button class="btn block" style="margin-top:10px" data-act="fr-train-save" ${at}>${ic('save', 18)} ${T('Enregistrer la routine', 'Save the routine')}</button>`);
}
async function frTrainGo(c, sid) {
  const x = frSessOf(c, sid); if (!x) return; const who = x.d.name || '?', st = !!x.s.st; if (x.s.sh) sessWait(); const R = await sessGet(x.s.sh, st ? 's' : 'r'), phs = [];
  if (st) { sessStGo(R || sessLightSt(x.s), who, !R); return; }
  if (frTrainFrom(x.s.n || T('Séance', 'Workout'), R ? sessEx(R, phs) : sessLight(x.s.ex), who)) { sessPh(phs); if (!R) toast(sessPoor()); }
}
async function frTrainSave(c, sid) {
  const x = frSessOf(c, sid); if (!x) return; const st = !!x.s.st, f = (($('#ftf') || {}).value || T('De mes amis', 'From friends')).trim(), phs = []; let n = (($('#ftn') || {}).value || '').trim().slice(0, 80) || x.s.n || T('Séance', 'Workout');
  if (x.s.sh) sessWait(); const R = await sessGet(x.s.sh, st ? 's' : 'r'), uniq = taken => { const base = n; let k = 2; while (taken.has(norm(n))) n = `${base} (${k++})`; };
  if (st) { const Z = R || sessLightSt(x.s); if (!Z.items.length) return; S.stretches = S.stretches || []; uniq(new Set(S.stretches.map(r => norm(r.n[0])))); const rt = {...Z, id: 's' + uid(), n: [n, n], items: Z.items.map(it => shStIn(it, phs))}; S.stretches.push(rt); setTimeout(() => stWgFill(rt).catch(() => {}), 400); }
  else { const L = R ? sessEx(R, phs) : sessLight(x.s.ex); if (!L.length) return; if (!folders().includes(f)) { S.folders = S.folders || []; S.folders.push(f); } uniq(new Set(S.routines.filter(r => inFolder(r, f)).map(r => norm(r.name))));
    S.routines.push({id: uid(), name: n, folder: f, from: x.d.name || '', exercises: L.map(e => e.cardio ? {...e, reps: '', note: `${parseInt(e.reps, 10) || 20} min`} : e)}); S.settings.folded = S.settings.folded || {}; delete S.settings.folded[f]; }
  save(); closeAll(); render(); sessPh(phs);
  toast(R ? st ? T(`« ${n} » enregistrée dans tes étirements`, `“${n}” saved to your stretching`) : T(`Routine « ${n} » enregistrée dans ${f}`, `Routine “${n}” saved in ${f}`) : sessPoor());
}
