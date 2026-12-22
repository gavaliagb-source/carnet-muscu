/* ===================== Séance express ===================== */
function estMin(exs) { // durée estimée d'une séance (minutes)
  const defR = +S.settings.rest || 150, ssR = +S.settings.restSS || 15; let sec = 0; const seen = new Set();
  exs.forEach((e, i) => {
    if (e.ss && seen.has(e.ss)) return;
    const grp = e.ss ? exs.filter(x => x.ss === e.ss) : [e]; if (e.ss) seen.add(e.ss);
    const n = Math.max(...grp.map(x => (x.sets || []).length || +x.n || 3)), rest = +e.rest > 0 ? +e.rest : +e.rest === -1 ? 0 : defR;
    if (grp.some(isCardio)) { sec += grp.reduce((a, x) => a + (x.sets || []).reduce((b, s) => b + (s.u === 'c' ? (+s.r || 10) * 60 : 60), 0), 0); return; }
    sec += 60 * grp.length + n * (grp.length * 40 + (grp.length - 1) * ssR) + Math.max(0, n - 1) * rest + (i < exs.length - 1 ? 30 : 0);
  });
  return Math.max(5, Math.round(sec / 60 / 5) * 5);
}
function expressify(A) {
  let ex = A.exercises.filter(e => !isCardio(e));
  if (ex.length > 5) ex = ex.slice(0, 5);
  ex.forEach((e, i) => {
    const w = e.sets.filter(s => s.t === 'W'), wk = e.sets.filter(s => s.t !== 'W');
    e.sets = [...(i === 0 ? w.slice(-1) : []), ...wk.slice(0, 2)];
    if (+e.rest !== -1) e.rest = Math.min(+e.rest > 0 ? +e.rest : (+S.settings.rest || 150), 75);
  });
  // jumelle 2 exercices de suite qui ne travaillent pas les mêmes muscles (supersets)
  for (let i = 0; i + 1 < ex.length; i++) {
    const a = ex[i], b = ex[i + 1]; if (a.ss || b.ss) continue;
    const La = libEntry(a.name), Lb = libEntry(b.name);
    if (La && Lb && La.p && Lb.p && La.p.some(m => Lb.p.includes(m))) continue;
    if (i === 0 && ex.length > 3) continue; // le premier gros exercice reste seul
    a.ss = b.ss = 'x' + i; i++;
  }
  A.exercises = ex; A.express = 1;
}
/* Version express avec un temps choisi : on raccourcit par étapes jusqu'à tenir dans le temps */
function expressTo(A, target) {
  let ex = A.exercises.filter(e => !isCardio(e));
  const est = () => estMin(ex), wk = e => e.sets.filter(s => s.t !== 'W');
  const capRest = m => ex.forEach(e => { if (+e.rest !== -1) e.rest = Math.min(+e.rest > 0 ? +e.rest : (+S.settings.rest || 150), m); });
  const capSets = n => ex.forEach((e, i) => { const w = e.sets.filter(s => s.t === 'W'); e.sets = [...(i === 0 ? w.slice(-1) : []), ...wk(e).slice(0, n)]; });
  const pair = () => { for (let i = 0; i + 1 < ex.length; i++) { const a = ex[i], b = ex[i + 1]; if (a.ss || b.ss) continue; const La = libEntry(a.name), Lb = libEntry(b.name); if (La && Lb && La.p && Lb.p && La.p.some(m => Lb.p.includes(m))) continue; if (i === 0 && ex.length > 3) continue; a.ss = b.ss = 'x' + i; i++; } };
  const steps = [() => capRest(120), () => capSets(3), () => capRest(90), pair, () => capRest(75), () => capSets(2), () => { ex = ex.slice(0, 6); }, () => { ex = ex.slice(0, 5); }, () => { ex = ex.slice(0, 4); }, () => capSets(1), () => { ex = ex.slice(0, 3); }];
  for (const f of steps) { if (est() <= target) break; f(); }
  const ids = new Set(ex.map(e => e.ss).filter(Boolean)); ex.forEach(e => { if (e.ss && ex.filter(x => x.ss === e.ss).length < 2) delete e.ss; }); void ids;
  A.exercises = ex; A.express = 1; return est();
}
function startExpressT(rid, target) {
  startWorkout(rid); if (!S.active || S.active.routineId !== rid) return;
  const m = expressTo(S.active, target); S.active.routineName += ' ⚡'; save(); closeAll(); render();
  toast(T(`Version express : environ ${m} min`, `Express version: about ${m} min`));
}
function openExpress(rid) {
  const r = S.routines.find(x => x.id === rid); if (!r) return;
  const full = r.exercises.map(e => ({...e, sets: mkSetsFromRoutine(e, null)})), before = estMin(full);
  const opts = [20, 30, 40, 45, 60, 75, 90].filter(t => t < before - 3).map(t => { const A = {exercises: JSON.parse(JSON.stringify(full.map(e => ({name: e.name, ss: e.ss, rest: e.rest, sets: e.sets, cardio: e.cardio}))))}; const m = expressTo(A, t); return {t, m, n: A.exercises.length, s: A.exercises.reduce((k, e) => k + e.sets.filter(x => x.t !== 'W').length, 0)}; });
  modal(`<div class="row between"><h2 style="margin:0">${T('Combien de temps as-tu?', 'How much time do you have?')}</h2><button class="btn sm" data-act="close">✕</button></div>
    <p class="muted small" style="margin:4px 0 12px">${esc(r.name)} · ${T('complète', 'full')} ≈ ${before} min. ${T('On garde les exercices du début, avec moins de séries et des repos plus courts.', 'We keep the first exercises, with fewer sets and shorter rests.')}</p>
    <div class="exopts">${opts.map(o => `<button class="exopt" data-act="start-exp-t" data-rid="${r.id}" data-t="${o.t}"><b>${o.t} min</b><span class="small muted">${o.n} ${T('exercices', 'exercises')} · ${o.s} ${T('séries', 'sets')} · ≈ ${o.m} min</span></button>`).join('') || `<p class="muted">${T('Cette routine est déjà courte.', 'This routine is already short.')}</p>`}</div>`, {id: 'express'});
}
function startExpress(rid) {
  startWorkout(rid); if (!S.active || S.active.routineId !== rid) return;
  expressify(S.active); S.active.routineName += ' ⚡'; save(); render();
  toast(T(`⚡ Version express : environ ${estMin(S.active.exercises)} min`, `⚡ Express version: about ${estMin(S.active.exercises)} min`));
}
function expressBtn(r) {
  if (!r.exercises.length) return '';
  const full = r.exercises.map(e => ({...e, sets: mkSetsFromRoutine(e, null)}));
  const A = {exercises: JSON.parse(JSON.stringify(full.map(e => ({name: e.name, ss: e.ss, rest: e.rest, sets: e.sets, cardio: e.cardio}))))};
  const before = estMin(full), after = (expressify(A), estMin(A.exercises));
  if (after >= before - 5) return '';
  return `<button class="btn block btnexp" data-act="open-express" data-rid="${r.id}" style="margin-top:8px">${ic('zap', 17)} ${T('Pas le temps? Version express', 'Short on time? Express version')} <span class="small">${T('choisir', 'pick')} ›</span></button>`;
}
