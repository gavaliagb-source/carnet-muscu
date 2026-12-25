/* ===================== Suivi d'objectif par le coach (choix du propriétaire, 25 déc. 2026) =====================
   Un vrai suivi, comme avec un coach : un objectif mesurable, un bilan chaque semaine avec toutes les questions, au plus UN ajustement
   proposé (jamais appliqué sans un oui), des félicitations en chemin, une vraie réussite à la fin, et une fin honnête sinon.
   Règles pures : coach-suivi.js (SuiviRules). Ce fichier : l'état et les mesures tirées du carnet.
   Écrans : suivi-ecrans.js (carte de Jour, page), suivi-creation.js (choisir son objectif), suivi-bilan.js (bilan de la semaine), suivi-fetes.js (jalons, réussite, fin).
   État : S.suivi = {on, no (invitation fermée), id, k (poids | maint | force | course | regul | plan), a (départ), d (jour visé), v0, v, u,
     la, lv (nouveau départ de la ligne prévue après un ajustement), ex, r, bw (force : exercice, répétitions, au poids du corps), ak (course : run | walk | bike),
     n, w, nh (regul : jours par semaine, semaines, anciens nombres de jours), pg (plan : programme suivi),
     rl (relance : 1 doux, 2 normal, 3 serré), by (app | pt), ci [bilans {w, t, q, x, c, j, ok, fo}], pz {a, b} (semaine de maintien),
     au {ms {jalon: jour}, fx (jalon à fêter), sem (dernière semaine complète fêtée), fin (fin déjà montrée)}, h [objectifs passés]}.
   Le poids visé reste dans S.settings.wGoal (le plan nutrition le lit) : le suivi n'en garde que le départ et la date.
   Rien de nouveau ne part en ligne : S.suivi suit la sauvegarde habituelle (après l'accord sur les données de santé). */
const OJ_MI = 1.609344, OJ_CI = 16;
const ojS = () => { const s = S.suivi; return s && typeof s === 'object' && !Array.isArray(s) ? s : null; };
const ojOn = k => { const s = ojS(); return !!(s && s.on && s.k && s.a && (!k || s.k === k)); };
const ojToday = () => dkey(new Date());
const ojKgU = () => U() === 'kg' ? 1 : KG;
const ojCv = (v, u) => !u || u === U() ? +v || 0 : Math.round((u === 'kg' ? +v * KG : +v / KG) * 10) / 10;
const ojKmU = km => Math.round((kmU() === 'mi' ? km / OJ_MI : km) * 100) / 100; /* vrais km → unité du joueur */
const ojBy = () => { const s = ojS(), c = ptC(); return s && s.by === 'pt' && c && !c.stop ? 'pt' : 'app'; };
const ojCis = () => { const s = ojS(); return s && Array.isArray(s.ci) ? s.ci.filter(c => c && typeof c.w === 'string') : []; };
const ojAu = () => { const s = ojS(); if (!s) return {ms: {}}; if (!s.au || typeof s.au !== 'object') s.au = {}; if (!s.au.ms || typeof s.au.ms !== 'object') s.au.ms = {}; return s.au; };
const ojRl = () => { const s = ojS(), v = s ? +s.rl : 0; return v >= 1 && v <= 3 ? v : 2; };
const ojWkOf = d => dkey(weekStart(new Date(d + 'T12:00:00')));
const ojD = (s, o) => new Date(s + 'T12:00:00').toLocaleDateString(LOC(), o || {day: 'numeric', month: 'long'});
/* L'objectif en cours, prêt pour les règles (valeurs dans l'unité du joueur) ; null s'il n'y en a pas ou s'il n'est plus lisible */
function ojG() {
  const s = ojS(); if (!s || !s.on || !s.k || !s.a) return null;
  const g = {k: s.k, a: s.a, d: s.d || '', id: s.id || ''};
  if (s.la) { g.la = s.la; g.lv = s.k === 'course' ? +s.lv || 0 : ojCv(s.lv, s.u); }
  if (s.k === 'poids') { const w = wGoal(); if (!w) return null; g.v = w.v; g.v0 = ojCv(s.v0, s.u); if (!(g.v0 > 0)) return null; }
  else if (s.k === 'maint') { g.v = ojCv(s.v, s.u); g.w = Math.max(1, +s.w || 4); if (!(g.v > 0)) return null; }
  else if (s.k === 'force') { g.ex = String(s.ex || ''); g.bw = s.bw ? 1 : 0; g.r = Math.max(1, +s.r || 1); g.v = g.bw ? 0 : ojCv(s.v, s.u); g.v0 = g.bw ? +s.v0 || 0 : ojCv(s.v0, s.u); g.tv = g.bw ? g.r : SuiviRules.e1(g.v, g.r); if (!g.ex || !(g.tv > 0)) return null; }
  else if (s.k === 'course') { g.v = +s.v || 0; g.v0 = +s.v0 || 0; g.ak = ['run', 'walk', 'bike'].includes(s.ak) ? s.ak : 'run'; if (!(g.v > 0)) return null; }
  else if (s.k === 'regul') { g.n = Math.max(1, Math.min(7, +s.n || 3)); g.w = Math.max(1, Math.min(52, +s.w || 8)); }
  else if (s.k === 'plan') { const p = progOn(); if (!p || p.v !== 2 || p.id !== s.pg) return null; g.a = p.a; g.w = p.w; g.pn = p.n; }
  else return null;
  return g;
}
/* Le poids du suivi : la moyenne des pesées des 7 derniers jours (ce qu'un coach regarde), jamais une seule pesée.
   {v, n (pesées), lag (âge moyen des pesées, en jours)} ; sans pesée dans les 7 jours : la dernière connue, avec n = 0 et old (jours depuis). */
function ojAvg(ws, d) {
  const a = fdShift(d, -7), L = ws.filter(x => x.d > a && x.d <= d);
  if (L.length) return {v: L.reduce((p, x) => p + +x.v, 0) / L.length, n: L.length, lag: L.reduce((p, x) => p + SuiviRules.gap(x.d, d), 0) / L.length};
  let last = null; for (const x of ws) { if (x.d <= d) last = x; else break; } return last ? {v: +last.v, n: 0, lag: 0, old: SuiviRules.gap(last.d, d)} : null;
}
const ojCurW = () => { try { const A = ojAvg(bodySeries('w'), ojToday()); return A ? Math.round(A.v * 10) / 10 : 0; } catch (e) { return 0; } };
/* Séries de travail d'un exercice depuis un jour : [{d, w, r}] */
function ojExSets(ex, from) {
  const k = exerciseKey(ex), out = [];
  S.history.forEach(h => { const d = dkey(h.date); if (from && d < from) return; (h.exercises || []).forEach(e => { if (exerciseKey(e.name) !== k) return; work(e.sets || []).forEach(x => { if (x.u === 's' || x.u === 'c' || !(+x.r > 0)) return; out.push({d, w: +x.w || 0, r: +x.r}); }); }); });
  return out;
}
const ojScore = (g, x) => g.bw ? x.r : SuiviRules.e1(x.w, x.r);
/* Sorties de cardio depuis un jour : [{d, km (vrais km), min}] ; une marche compte aussi les courses */
function ojRuns(ak, from) {
  const out = [], f = kmU() === 'mi' ? OJ_MI : 1;
  S.history.forEach(h => { const d = dkey(h.date); if (from && d < from) return; (h.exercises || []).forEach(e => { const L = (e.sets || []).filter(x => x.u === 'c' && x.done !== false); if (!L.length) return; const kd = CARDIO_KIND(e.name || ''); if (!(kd === ak || (ak === 'walk' && kd === 'run'))) return;
    const km = L.reduce((a, x) => a + (+x.km || 0), 0); if (km > 0) out.push({d, km: km * f, min: L.reduce((a, x) => a + (+x.r || 0), 0)}); }); });
  return out;
}
/* Jours d'entraînement faits dans la semaine qui commence à `a` (3 séries, 15 min de cardio ou 5 min d'étirements : même mesure que le défi de la semaine) */
const ojSesN = a => { try { return wcDays(a, fdShift(a, 7)).size; } catch (e) { return 0; } };
/* Jours d'entraînement prévus cette semaine-là */
function ojPlanN(a) {
  const s = ojS();
  if (s && s.on && s.k === 'regul') { const o = (Array.isArray(s.nh) ? s.nh : []).find(x => Array.isArray(x) && a < x[0]); return Math.max(1, Math.min(7, +(o ? o[1] : s.n) || 3)); }
  try { const p = progOn(); if (p && p.v === 2) { let n = 0, any = 0; for (let i = 0; i < 7; i++) { const o = ProgRules.dayOf(p.a, p.w, fdShift(a, i)); if (!o) continue; any = 1; const W = p.wk[o.w - 1]; if (W && W.it.some(x => x.d === o.d)) n++; } if (any) return n; } } catch (e) {}
  if (+S.settings.goal > 0) return Math.min(7, +S.settings.goal);
  try { const n = weekPlan().filter(x => x && x.r && x.r.id).length; if (n) return n; } catch (e) {}
  return 3;
}
/* Les semaines finies depuis le départ : [{k, n (jours faits), t (jours prévus)}], 60 au plus. Gardé en mémoire tant que le carnet ne change pas. */
let ojWkM = {sig: '', L: []};
function ojWks(g) {
  const s = ojS(), cur = coachWkKey(), sig = [g.id, g.a, cur, S.history.length, (S.history[S.history.length - 1] || {}).id, (S.stretchLog || []).length, s && s.n, JSON.stringify((s && s.nh) || 0), +S.settings.goal || 0, (progOn() || {}).id || ''].join('|');
  if (ojWkM.sig === sig) return ojWkM.L;
  const L = []; let k = ojWkOf(g.a); for (let i = 0; i < 60 && k < cur; i++) { L.push({k, n: ojSesN(k), t: ojPlanN(k)}); k = fdShift(k, 7); }
  ojWkM = {sig, L}; return L;
}
/* Les mesures pour les règles */
function ojM(g) {
  const t = ojToday();
  if (g.k === 'poids' || g.k === 'maint') {
    const ws = bodySeries('w'), A = ojAvg(ws, t);
    return {cur: A ? Math.round(A.v * 10) / 10 : 0, n7: A ? A.n : 0, lag: A ? A.lag : 0, old: A && A.old ? A.old : 0, nAll: ws.filter(x => x.d >= g.a).length, kgU: ojKgU()};
  }
  if (g.k === 'force') { const L = ojExSets(g.ex, g.a); return {cur: L.reduce((a, x) => Math.max(a, ojScore(g, x)), 0), hit: L.some(x => g.bw ? x.r >= g.r : x.w >= g.v - .01 && x.r >= g.r)}; }
  if (g.k === 'course') return {cur: ojRuns(g.ak, g.a).reduce((a, x) => Math.max(a, x.km), 0)};
  if (g.k === 'regul') return {wk: ojWks(g)};
  if (g.k === 'plan') { const L = ojWks(g).filter(x => x.t > 0); return {done: L.reduce((a, x) => a + Math.min(x.n, x.t), 0), plan: L.reduce((a, x) => a + x.t, 0)}; }
  return {};
}
/* Objectif, mesures et progression, calculés une fois par affichage */
function ojP() {
  if (RC.oj !== undefined) return RC.oj;
  let o = null; try { const g = ojG(); if (g) { const m = ojM(g), s = ojS(); o = {g, m, P: SuiviRules.prog(g, m, ojToday())};
    if (s.au && s.au.hit && !o.P.hit && (g.k === 'poids' || g.k === 'maint')) Object.assign(o.P, {hit: true, st: 'atteint', p: 1, left: 0}); } } catch (e) { o = null; } /* une réussite constatée reste une réussite, même si la balance remonte un peu avant la fête */
  return (RC.oj = o);
}
/* Semaine de maintien en cours (le déficit est mis en pause : plan-nutrition.js et food.js la lisent) */
function ojPause() { const s = ojS(), t = ojToday(); return !!(s && s.on && s.pz && s.pz.a <= t && t <= s.pz.b && (s.k === 'poids')); }
/* Plancher de calories : jamais moins que 1 300 (femme) ou 1 600 kcal, ni que le métabolisme de base */
function ojFloor() {
  const m = ME(), L = SuiviRules.LIM; let f = m.sex === 'f' ? L.kf : L.km;
  try { const w = ojCurW(); if (w > 0 && +m.h > 0 && +m.age > 0) f = Math.max(f, Math.round((10 * w / ojKgU() + 6.25 * +m.h - 5 * +m.age + (m.sex === 'f' ? -161 : 5)) * 1.05 / 10) * 10); } catch (e) {}
  return f;
}
/* Calories visées et d'où elles viennent : 'r' le plan se corrige seul avec la vraie dépense, 'f' formule, 'man' objectif entré à la main, par un programme ou par l'entraîneur */
function ojKc() { let n = null; try { n = fdTarget(); } catch (e) {} if (!n || !(+n.kcal > 0)) return null; return {kcal: +n.kcal, prot: +n.prot || 0, src: n.man ? 'man' : n.tdSrc === 'r' ? 'r' : 'f', tdee: +n.tdee || 0}; }
/* La semaine regardée par le bilan : celle qui vient de finir (wk = premier jour de la semaine en cours) */
function ojWeek(g, wk) {
  const s = ojS() || {}, a = fdShift(wk, -7), end = fdShift(wk, -1), t = ojToday(), R = SuiviRules;
  const W = {wk, a, b: end, kgU: ojKgU(), ses: ojSesN(a), sesP: ojPlanN(a), age: R.gap(g.a, t)};
  const ws = bodySeries('w'), in1 = ws.filter(x => x.d >= a && x.d <= end), in0 = ws.filter(x => x.d >= fdShift(a, -7) && x.d < a), avg = L => L.length ? L.reduce((x, y) => x + +y.v, 0) / L.length : null;
  W.wn = in1.length; W.w1 = avg(in1); W.w0 = avg(in0);
  if (g.k === 'poids' || g.k === 'maint') {
    /* Rythme : écart entre deux moyennes de 7 jours, sur 2 semaines quand c'est possible (moins de bruit), sinon sur une. Jamais calculé avec moins de 2 pesées par moyenne. */
    { const e = ojAvg(ws, end), b14 = ojAvg(ws, fdShift(end, -14)), b7 = ojAvg(ws, fdShift(end, -7)), ok = x => x && x.n >= 2; W.rate = null; W.bw = ojCurW();
      if (ok(e) && ok(b14)) W.rate = (e.v - b14.v) / 2; else if (ok(e) && ok(b7)) W.rate = e.v - b7.v; }
    if (g.k === 'poids' && g.d) { const la = g.la || g.a, l0 = g.la ? g.lv : g.v0; W.pw = (g.v - l0) / Math.max(1, R.gap(la, g.d) / 7); }
    const kc = ojKc(); if (kc) { W.kcT = kc.kcal; W.kcSrc = kc.src; W.prT = kc.prot; } W.floor = ojFloor();
    const fd = []; for (let i = 0; i < 7; i++) { const L = S.food ? fdDay(fdShift(a, i)) : []; if (L.length) fd.push(fdSum(L)); }
    W.fdN = fd.length; W.kc = fd.length ? Math.round(fd.reduce((x, y) => x + y.k, 0) / fd.length) : 0; W.pr = fd.length ? Math.round(fd.reduce((x, y) => x + y.p, 0) / fd.length) : 0;
    const pz = s.pz && s.pz.b ? s.pz : null; W.pzIn = !!(pz && pz.a <= end && pz.b >= a); W.pzW = pz && pz.b < t ? Math.floor(R.gap(pz.b, t) / 7) : pz ? 0 : 99;
    W.defW = Math.floor(R.gap(pz && pz.b > g.a ? pz.b : g.a, t) / 7); W.pace = Math.max(0, Math.min(2, (S.settings.wGoal || {}).p ?? 1));
  }
  if (g.k === 'force') {
    const L = ojExSets(g.ex, ''), last = L.reduce((x, y) => y.d > x ? y.d : x, ''); W.exD = last ? R.gap(last, t) : null;
    const best = L.reduce((x, y) => Math.max(x, ojScore(g, y)), 0), when = L.filter(y => ojScore(g, y) >= best - .001).reduce((x, y) => !x || y.d < x ? y.d : x, ''); W.stall = when && L.some(y => y.d > when) ? Math.floor(R.gap(when, t) / 7) : 0;
    const dl = S.settings.deload && S.settings.deload.until ? S.settings.deload.until : S.coachDl ? fdShift(S.coachDl, 6) : ''; W.dlW = dl ? Math.max(0, Math.floor(R.gap(dl, t) / 7)) : 99;
  }
  if (g.k === 'course') {
    const km = (x, y) => ojRuns(g.ak, x).filter(o => o.d <= y).reduce((p, o) => p + o.km, 0), k1 = km(a, end), k0 = km(fdShift(a, -7), fdShift(a, -1));
    W.cdN = ojRuns(g.ak, a).filter(o => o.d <= end).length; W.km1 = k1; W.jump = k0 >= 5 && k1 > k0 * 1.35;
  }
  return W;
}
/* Le bilan de cette semaine est-il à faire? (jamais la semaine où l'objectif commence) */
function ojDue() { const s = ojS(), o = ojOn() ? ojP() : null; if (!o || o.P.hit || o.P.st === 'fini') return false; const wk = coachWkKey(); return s.a < wk && !ojCis().some(c => c.w === wk); } /* atteint ou date passée : on fête ou on fait le point d'abord */
const ojCiOf = wk => ojCis().find(c => c.w === wk) || null;
/* Faits pour les jalons */
function ojFacts(g) {
  const F = {okW: ojWks(g).filter(x => x.t > 0 && x.n >= x.t).length, ci: ojCis().length, laps: 0, half: false};
  try { if (cycleOn()) { const n = cycRs().length, c = S.history.filter(h => dkey(h.date) >= g.a && cycInRot(h) >= 0).length; F.laps = n ? Math.floor(c / n) : 0; } } catch (e) {}
  try { const p = progOn(); F.half = !!(p && p.w >= 4 && progWeek() > p.w / 2); } catch (e) {}
  return F;
}
/* Titre court de l'objectif */
function ojTitle(g) {
  if (g.k === 'poids') return g.v < g.v0 ? T(`Descendre à ${DN(g.v)} ${U()}`, `Get down to ${DN(g.v)} ${U()}`) : T(`Monter à ${DN(g.v)} ${U()}`, `Get up to ${DN(g.v)} ${U()}`);
  if (g.k === 'maint') return T(`Garder ${DN(g.v)} ${U()}`, `Hold ${DN(g.v)} ${U()}`);
  if (g.k === 'force') return g.bw ? T(`${exerciseLabel(g.ex)} : ${g.r} répétitions`, `${exerciseLabel(g.ex)}: ${g.r} reps`) : `${exerciseLabel(g.ex)}${CLN()} ${DN(g.v)} ${U()} × ${g.r}`;
  if (g.k === 'course') { const d = `${DN(ojKmU(g.v))} ${kmU()}`; return g.ak === 'bike' ? T(`Rouler ${d}`, `Ride ${d}`) : g.ak === 'walk' ? T(`Marcher ${d}`, `Walk ${d}`) : T(`Courir ${d}`, `Run ${d}`); }
  if (g.k === 'regul') return T(`${g.n} ${g.n > 1 ? 'jours' : 'jour'} d’entraînement par semaine`, `${g.n} training ${g.n > 1 ? 'days' : 'day'} a week`);
  if (g.k === 'plan') return T(`Finir « ${g.pn || 'mon programme'} »`, `Finish “${g.pn || 'my program'}”`);
  return '';
}
/* Nombre affiché avec son unité selon le type d'objectif */
function ojNum(g, v) {
  if (g.k === 'poids' || g.k === 'maint') return `${dec1(v)} ${U()}`;
  if (g.k === 'force') return g.bw ? T(`${Math.round(v)} rép.`, `${Math.round(v)} reps`) : `${DN(Math.round(v))} ${U()}`;
  if (g.k === 'course') return `${dec1(ojKmU(v))} ${kmU()}`;
  return String(Math.round(v));
}
/* Fin d'un objectif : gardé dans l'historique, puis l'état repart à neuf (le niveau de relance et l'entraîneur restent) */
function ojClose(r) {
  const s = ojS(); if (!s || !s.on) return null; const o = ojP(), e = o ? SuiviRules.endSum(o.g, o.P) : {r: 'stop', pct: 0};
  const row = {id: s.id || 'oj' + uid(), k: s.k, t: (o ? ojTitle(o.g) : String(s.tt || '')).slice(0, 80), a: s.a, b: ojToday(), r: r || e.r, p: e.pct};
  s.h = [...(Array.isArray(s.h) ? s.h : []).filter(x => x && x.id !== row.id), row].slice(-12);
  ['on', 'id', 'k', 'a', 'd', 'v0', 'v', 'u', 'la', 'lv', 'ex', 'r', 'bw', 'ak', 'n', 'w', 'nh', 'pg', 'ci', 'pz', 'au', 'tt'].forEach(k => delete s[k]);
  RC = {}; save(); try { coachRs(); } catch (e2) {} return row;
}
/* Petit ménage à chaque affichage de Jour : poids visé changé ou retiré, programme arrêté, entraîneur parti, jalons, semaine complète. Ne fait rien si le carnet n'a pas bougé. */
let ojTickSig = '';
function ojTick() {
  const s = ojS(); if (!s || !s.on) return;
  const sig = [ojToday(), s.id, S.history.length, (S.history[S.history.length - 1] || {}).id, S.body.length, (S.stretchLog || []).length, JSON.stringify(S.settings.wGoal || 0), (progOn() || {}).id || '', ojCis().length, ptC() ? 1 : 0].join('|');
  if (sig === ojTickSig) return; ojTickSig = sig; let ch = false;
  if (s.by === 'pt' && ojBy() !== 'pt') { s.by = 'app'; ch = true; }
  if (s.k === 'poids') {
    const w = wGoal();
    if (!w) { ojClose('stop'); return; }
    if (Math.abs(w.v - ojCv(s.v, s.u)) > .05) { /* poids visé changé dans Profil : le suivi repart de maintenant */
      const cur = ojCurW() || w.from; s.v = w.v; s.u = U(); s.v0 = cur; s.a = ojToday(); delete s.la; delete s.lv; delete s.pz;
      s.d = S.settings.wGoal.d && S.settings.wGoal.d > s.a ? S.settings.wGoal.d : fdShift(s.a, 7 * ojWeeksFor(cur, w.v).weeks); S.settings.wGoal.d = s.d; s.pc = S.settings.wGoal.p ?? 1; ['p25', 'p50', 'p75'].forEach(k => delete ojAu().ms[k]); delete ojAu().hit; ch = true; }
    else if (s.pc != null && (S.settings.wGoal.p ?? 1) !== s.pc && !S.coachProg) { /* rythme changé dans Profil : la ligne prévue repart d'ici avec la nouvelle date, le chemin fait reste */
      const cur = ojCurW() || ojCv(s.v0, s.u); s.pc = S.settings.wGoal.p ?? 1; RC.oj = undefined; if (ojP()) { ojReline(fdShift(ojToday(), 7 * ojWeeksFor(cur, w.v).weeks)); ch = true; } }
    else if (s.pc == null) { s.pc = S.settings.wGoal.p ?? 1; ch = true; }
  }
  if (s.k === 'plan' && !ojG()) { ojClose('stop'); return; }
  RC.oj = undefined; let o = ojP(); if (!o) { if (ch) save(); return; }
  const au = ojAu(), t = ojToday();
  { const tt = ojTitle(o.g).slice(0, 80); if (s.tt !== tt) { s.tt = tt; ch = true; } } /* le titre, gardé pour l'historique si l'objectif devient illisible (programme arrêté, poids visé retiré) */
  /* Départ inconnu (exercice ou distance jamais faits avant) : le premier jour fait devient le départ, sinon la première séance compterait comme du chemin */
  if ((s.k === 'force' || s.k === 'course') && !(+s.v0 > 0) && !o.P.hit) { const L = s.k === 'force' ? ojExSets(o.g.ex, o.g.a).map(x => ({d: x.d, v: ojScore(o.g, x)})) : ojRuns(o.g.ak, o.g.a).map(x => ({d: x.d, v: x.km})), d0 = L.reduce((a, x) => !a || x.d < a ? x.d : a, ''), b0 = L.filter(x => x.d === d0).reduce((a, x) => Math.max(a, x.v), 0);
    if (b0 > 0) { s.v0 = Math.round(b0 * 100) / 100; if (s.k === 'force' && !s.bw) s.u = U(); ch = true; RC.oj = undefined; o = ojP(); if (!o) { save(); return; } } }
  if (o.P.hit && !au.hit) { au.hit = t; ch = true; }
  if (!o.P.hit) { const N = SuiviRules.miles(o.g, o.P, ojFacts(o.g), au.ms); if (N.length) { N.forEach(id => { au.ms[id] = t; }); au.fx = SuiviRules.topMile(N); ch = true; } }
  { const wk = coachWkKey(), n = ojSesN(wk), p = ojPlanN(wk); if (p > 0 && n >= p && au.sem !== wk) { au.sem = wk; ch = true; if (!navigator.webdriver) setTimeout(() => { try { toast(T(`Semaine complète : ${n} ${n > 1 ? 'jours' : 'jour'} sur ${p}. Bravo!`, `Full week: ${n} of ${p} ${p > 1 ? 'days' : 'day'}. Well done!`)); confetti(40); } catch (e) {} }, 900); } }
  if (ch) { save(); try { coachRs(); } catch (e) {} }
}
/* Semaines réalistes pour aller de cur à v au rythme choisi. En perte, le plan nutrition ne descend jamais sous le plancher de calories :
   si le rythme demandé voudrait plus de déficit que ça, la date est calculée avec ce que le plancher permet (cap = rythme réaliste par semaine, 0 si rien n'est limité). */
function ojMaxLoss() { try { const np = nutriPlan(); return np && !np.miss && np.tdee > 0 ? Math.max(0, (np.tdee - ojFloor()) * 7 / 7700) * ojKgU() : null; } catch (e) { return null; } }
function ojWeeksFor(cur, v, p, obj) {
  const pct = ojPacePct(p, obj); let weeks = SuiviRules.paceWeeks(cur, v, pct), cap = 0;
  if (v < cur) { const mx = ojMaxLoss(); if (mx != null && cur * pct / 100 > mx * 1.05) { cap = Math.max(mx, cur * .0025); weeks = Math.max(weeks, Math.ceil((cur - v) / cap)); } }
  return {weeks, cap, pct};
}
/* Pourcentage du poids par semaine pour le rythme choisi (objectif de poids) */
function ojPacePct(p, obj) { const o = obj || S.settings.obj || 'muscle', lv = Math.max(0, Math.min(2, p ?? (S.settings.wGoal || {}).p ?? 1)); return goalPcts(o)[lv]; }
/* Une ligne pour le coach IA : l'objectif suivi, où il en est, le dernier bilan. L'IA explique et conseille ; les calories se règlent au bilan, avec l'accord de la personne. */
function ojCoachP() {
  const o = ojP(); if (!o) return ''; const g = o.g, P = o.P, c = ojCis().slice(-1)[0], st = (OJ_ST()[P.st] || OJ_ST().debut)[0].toLowerCase(), pt = ojBy() === 'pt' ? ptC() : null, pc = Math.round(P.p * 100);
  let v = ''; try { v = c ? ojVdTxt({code: c.c, adj: c.j}, o, {}, c).h : ''; } catch (e) {}
  const wk = P.wks ? T(`semaine ${P.wkN} sur ${P.wks}`, `week ${P.wkN} of ${P.wks}`) : T(`semaine ${P.wkN}`, `week ${P.wkN}`);
  const adj = !c ? '' : !c.j ? T('aucun ajustement', 'no adjustment') : c.ok ? T('ajustement proposé accepté', 'suggested adjustment accepted') : c.ok === 0 ? T('ajustement proposé refusé', 'suggested adjustment declined') : T('ajustement proposé en attente', 'suggested adjustment pending');
  const last = c ? T(` Dernier bilan (semaine du ${fdShift(c.w, -7)}) : ${v}, ${adj}.`, ` Last check-in (week of ${fdShift(c.w, -7)}): ${v}, ${adj}.`) : '';
  const rule = pt ? T('Un vrai entraîneur le suit et ajuste son plan : ne le contredis pas.', 'A real coach follows them and adjusts their plan: don’t contradict it.') : T('Les calories de cet objectif se règlent au bilan de la semaine de l’appli, avec son accord : ne propose pas d’autres chiffres de calories, renvoie-le à son bilan.', 'Calories for this goal are set at the app’s weekly check-in, with their OK: don’t suggest other calorie numbers, send them to their check-in.');
  return T(`Objectif suivi dans l’appli : « ${ojTitle(g)} », ${pc} % du chemin, ${wk}, état : ${st}.`, `Goal followed in the app: “${ojTitle(g)}”, ${pc}% of the way, ${wk}, status: ${st}.`) + last + ' ' + rule;
}
/* Ce que l'entraîneur voit de l'objectif suivi : le titre exact seulement si le poids est partagé (un poids visé est un poids) */
function ojPtSum(sh) {
  const o = ojP(); if (!o) return null; const g = o.g, w = g.k === 'poids' || g.k === 'maint';
  return {k: g.k, t: (w && !+((sh || {}).w) ? T('Objectif de poids', 'Weight goal') : ojTitle(g)).slice(0, 60), p: Math.round(o.P.p * 100), st: o.P.st, d: g.d || '', w: Math.min(99, o.P.wkN || 0), wn: Math.min(99, o.P.wks || 0), by: ojBy()};
}
/* Rappels du suivi, ajoutés aux avis du coach (coachNotifs) : mêmes heures, une seule fois chacun */
function ojNotifs() {
  if (!ojOn()) return []; const s = ojS(), o = ojP(); if (!o) return [];
  const wk = coachWkKey(), wn = bodySeries('w').filter(x => x.d >= wk).length;
  const L = SuiviRules.notifs({lv: ojRl(), today: ojToday(), wk, due: ojDue(), k: s.k, wn, ses: ojSesN(wk), sesP: ojPlanN(wk), d: o.g.d, hit: o.P.hit, over: o.P.st === 'fini'});
  const TX = {
    bilan: () => [T('Ton bilan de la semaine est prêt', 'Your weekly check-in is ready'), T('Deux minutes pour faire le point avec ton coach.', 'Two minutes to check in with your coach.')],
    peser: x => [T('Pesée de la semaine', 'Weekly weigh-in'), x.n ? T('Une seule pesée cette semaine. Pèse-toi demain matin pour un bilan fiable.', 'Only one weigh-in this week. Weigh yourself tomorrow morning for a reliable check-in.') : T('Pas encore de pesée cette semaine. Pèse-toi demain matin : ton coach en a besoin pour t’aider.', 'No weigh-in yet this week. Weigh yourself tomorrow morning: your coach needs it to help you.')],
    peser1: () => [T('Nouvelle semaine', 'New week'), T('Pèse-toi demain matin, avant de manger.', 'Weigh yourself tomorrow morning, before eating.')],
    seances: x => [T('Mi-semaine', 'Midweek'), T(`Il te reste ${x.n} ${x.n > 1 ? 'jours' : 'jour'} d’entraînement cette semaine. Lequel aujourd’hui?`, `You have ${x.n} training ${x.n > 1 ? 'days' : 'day'} left this week. Which one today?`)],
    seances2: x => [T('Fin de semaine', 'End of the week'), x.n === 1 ? T('Plus qu’un entraînement pour finir ta semaine.', 'One more workout to finish your week.') : T(`Encore ${x.n} entraînements prévus cette semaine. Même un court compte.`, `${x.n} workouts still planned this week. Even a short one counts.`)],
    fin: () => [T('La date de ton objectif est arrivée', 'Your goal date is here'), T('Ouvre Runelift : on regarde le chemin fait et on choisit la suite.', 'Open Runelift: we look at how far you’ve come and choose what’s next.')],
    bientot: () => [T('Plus qu’une semaine', 'One week to go'), T(`Ton objectif arrive le ${ojD(o.g.d)}. Ouvre ton suivi pour voir où tu en es.`, `Your goal date is ${ojD(o.g.d)}. Open your follow-up to see where you stand.`)]
  };
  return L.map(x => { const tx = TX[x.code] ? TX[x.code](x) : null; return tx ? {id: x.id, d: x.d, t: tx[0], b: tx[1]} : null; }).filter(Boolean);
}
