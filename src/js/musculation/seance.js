/* ---------- Séance ---------- */
/* ----- Conversion lb ↔ kg (machine dans l'autre unité) ----- */
const KG = 2.20462;
function scaleAmount(obj, key, factor) {
  const v = obj[key];
  if (v === '' || v == null || !Number.isFinite(+v)) return;
  const raw = +v * factor, hundredth = Math.round(raw * 100) / 100;
  const n = Math.abs(raw - hundredth) < 1e-7 ? hundredth : Math.round(raw * 1e8) / 1e8;
  obj[key] = typeof v === 'string' ? String(n) : n;
}
function scaleWorkoutWeights(workout, factor) {
  for (const e of workout.exercises || []) {
    for (const s of e.sets || []) {
      scaleAmount(s, 'w', factor);
      scaleAmount(s, 'sc', factor);
    }
  }
}
function scaleStateWeights(state, unit, extraRoutine) {
  if (!['lb', 'kg'].includes(unit) || unit === (state.settings.unit || 'lb')) return;
  const factor = unit === 'kg' ? 1 / KG : KG;
  const scale = (obj, key) => scaleAmount(obj, key, factor);
  const convertedSets = new WeakSet();
  const routine = r => r.exercises.forEach(e => {
    scale(e, 'weight');
    for (const s of e.sl || []) {
      if (convertedSets.has(s)) continue;
      convertedSets.add(s);
      scale(s, 'w');
    }
  });
  (state.history || []).forEach(h => scaleWorkoutWeights(h, factor));
  (state.routines || []).forEach(routine);
  const active = state.active || state.syncWorkout;
  if (active) {
    scaleWorkoutWeights(active, factor);
    routine({exercises: active.exercises.map(e => e.target).filter(Boolean)});
    (active.prQ || []).forEach(s => scale(s, 'w'));
  }
  if (extraRoutine) routine(extraRoutine);
  const lenFactor = unit === 'kg' ? 2.54 : 1 / 2.54;
  [state.boss, ...Object.values(state.bossX || {}).map(x => x && x.b2)].forEach(b => { if (b && !b.ty) ['target', 'from'].forEach(k => { if (+b[k] > 0) b[k] = Math.round(b[k] * factor * 2) / 2; }); }); /* boss du mois en force : la cible suit l'unité */
  (state.body || []).forEach(b => {
    scale(b, 'w');
    Object.keys(b.m || {}).forEach(k => scaleAmount(b.m, k, lenFactor));
  });
  for (const key of ['inc', 'dbStep', 'bar', 'bwDefault']) scale(state.settings, key);
  Object.keys(state.incs || {}).forEach(k => scale(state.incs, k));
  Object.values(state.side || {}).forEach(x => scale(x, 'bar'));
  Object.values(state.stagPlan || {}).forEach(p => {
    scale(p, 'w');
    (p.steps || []).forEach(s => scale(s, 'w'));
  });
  if (state.settings.recomp) { scale(state.settings.recomp, 'v'); state.settings.recomp.u = unit; }
  state.settings.unit = unit;
}
/* 12.289.0 : passer de km à milles convertit les distances déjà notées (avant, une course de 5 km devenait « 5 mi »). Les plans cardio et les tracés GPS restent en km. */
const MI = 1.609344;
function scaleStateDist(state, dist) {
  if (!['km', 'mi'].includes(dist) || dist === (state.settings.dist || 'km')) return;
  const f = dist === 'mi' ? 1 / MI : MI, one = w => (w && w.exercises || []).forEach(e => (e.sets || []).forEach(s => scaleAmount(s, 'km', f)));
  (state.history || []).forEach(one); one(state.active || state.syncWorkout);
  state.settings.dist = dist;
}
function convertDist(dist) { if (dist === kmU()) return; scaleStateDist(S, dist); RC = {}; DV++; PC = {}; prcMemo = null; save(); }
/* deux carnets dans les mêmes unités avant de les comparer ou de les fusionner */
function scaleState(state, unit, dist) { scaleStateWeights(state, unit); scaleStateDist(state, dist); }
function convertWeightUnit(unit) {
  if (!['lb', 'kg'].includes(unit) || unit === U()) return;
  scaleStateWeights(S, unit, cur().v === 'redit' ? rdraft : null);
  PC = {}; prcMemo = null; bwMemo.clear();
  save();
}
/* Convertisseur lb ↔ kg (menu de l'exercice) : on tape dans l'une ou l'autre unité, l'autre suit.
   « Appliquer » met la charge dans ton unité sur les séries non cochées et retient la charge de la machine dans l'autre unité. */
const convNum = v => { const x = parseFloat(String(v ?? '').replace(',', '.')); return x > 0 ? x : 0; };
const convRound = x => Math.round(x * 10) / 10;
const convTo = (x, u) => convRound(u === 'kg' ? x / KG : x * KG); /* x est dans l'autre unité que u */
function convPair() {
  const lb = convNum(($('#conv-lb') || {}).value), kg = convNum(($('#conv-kg') || {}).value);
  return {lb, kg};
}
function openConv(ei) {
  const e = S.active.exercises[ei], me = U(), other = me === 'lb' ? 'kg' : 'lb';
  const ref = e.sets.find(s => s.t !== 'W' && !s.done && +s.w > 0) || e.sets.find(s => s.t !== 'W' && +s.w > 0);
  const start = e.mach && e.mach.u === other && +e.mach.v > 0 ? {[other]: +e.mach.v, [me]: convTo(+e.mach.v, me)}
    : ref ? {[me]: convRound(+ref.w), [other]: convTo(+ref.w, other)} : {};
  const box = u => `<div><label for="conv-${u}">${u === me ? T('Ton unité', 'Your unit') : T('Autre machine', 'Other machine')} · <b>${u}</b></label>
    <input id="conv-${u}" data-conv="${u}" inputmode="decimal" placeholder="${u}" value="${start[u] ? dec1(start[u]).replace(',', '.') : ''}"></div>`;
  modal(`<h2>${ic('scale', 20)} ${T('Convertisseur lb ↔ kg', 'lb ↔ kg converter')}</h2>
    <p class="muted small">${esc(exerciseLabel(e.name))} · ${T('Entre une charge en lb ou en kg : l’autre case se met à jour. C’est pratique quand ta machine habituelle est occupée et que l’autre utilise une autre unité.', 'Type a weight in lb or kg and the other box updates. Handy when your usual machine is taken and the other one uses a different unit.')}</p>
    <div class="convbox">${box('lb')}<span class="eq">=</span>${box('kg')}</div>
    <button class="btn primary block" data-act="conv-apply" data-e="${ei}" id="conv-go"></button>
    <button class="btn block" data-act="close" style="margin-top:8px">${T('Fermer', 'Close')}</button>`);
  const label = () => { const v = convPair()[me]; $('#conv-go').textContent = v ? T(`Appliquer ${dec1(v)} ${me} aux séries non cochées`, `Apply ${dec1(v)} ${me} to unchecked sets`) : T('Appliquer aux séries non cochées', 'Apply to unchecked sets'); };
  for (const u of ['lb', 'kg']) $('#conv-' + u).addEventListener('input', ev => {
    const x = convNum(ev.target.value), o = u === 'lb' ? 'kg' : 'lb';
    $('#conv-' + o).value = x ? String(convTo(x, o)) : '';
    label();
  });
  /* 12.16.3 : pas de vol du curseur si une case a déjà été touchée pendant ces 50 ms (le texte partait dans l'autre case) */
  label(); setTimeout(() => { const f = $('#conv-' + other), act = document.activeElement; if (f && !(act && act.matches && act.matches('[data-conv]'))) f.focus(); }, 50);
}
/* Fourchette de reps d'un exercice de routine (« 8-12 » ou « 10 »), pour la partager avec les amis */
function rgOf(t) {
  if (!t || t.cardio) return ''; const w = setsOf(t).find(x => x.t !== 'W'), m = repRange(w && w.r !== '' && w.r != null ? w.r : (t.reps ?? ''));
  return !m || m[0] < 1 || m[1] > 999 ? '' : m[0] === m[1] ? String(m[0]) : m[0] + '-' + m[1];
}
const sRg = v => { const g = String(v ?? '').match(/^(\d{1,3})(?:-(\d{1,3}))?$/); return g && +g[1] > 0 && (!g[2] || +g[2] >= +g[1]) ? g[0] : ''; };
function repRange(reps) {
  const m = String(reps).replace(/[–—]/g, '-').match(/^\s*(\d+)\s*(?:-\s*(\d+))?/);
  if (!m) return null;
  const a = +m[1], b = m[2] ? +m[2] : a;
  return [Math.min(a, b), Math.max(a, b)];
}
/* Double progression : si toutes les séries de travail de la dernière fois ont atteint le haut de la fourchette, on monte la charge */
/* 12.92 : premier essai d'un exercice. 12.291 : série test jusqu'au bout (rien à deviner), sauf à la barre lourde où l'on
   demande les reps qui restaient (0 à 4+). Epley, précise entre 5 et 12 reps : au-delà de 15 reps (ou du haut de la plage + 5) on propose une 2e série test.
   Visée = le BAS de la plage de la routine avec 2 reps en réserve (choix du propriétaire : on monte ensuite les reps jusqu'au haut,
   puis la double progression monte la charge), arrondie au cran de l'exercice. */
const flHeavy = e => { const L = typeof libEntry === 'function' ? libEntry(e.name) : null; return !!(L && ['barbell', 'smith'].includes(L.eq)) || /barbell|\bbarre\b|soulevé de terre|deadlift/i.test(e.name || ''); };
const flStep = e => { const db = isDB(e.name) && +S.settings.dbStep > 0 ? +S.settings.dbStep : 0; return db || incFor(e.name) || (U() === 'kg' ? 2.5 : 5); };
let flCtx = null;
function flCalc(e, w, r, rir) {
  if (!(w > 0) || !(r > 0)) return null;
  const rg = repRange(e.target && e.target.reps) || [8, 12], hi = rg[1], one = w * (1 + (r + rir) / 30), raw = one / (1 + (rg[0] + 2) / 30), st = flStep(e);
  const rd = x => Math.max(st, Math.round(x / st) * st);
  return {w: rd(raw), lo: rg[0], hi, st, light: r + rir > Math.max(15, hi + 5) ? rd(one / (1 + 10 / 30)) : 0};
}
function openFirstLoad(ei) {
  const e = S.active && S.active.exercises[ei]; if (!e) return;
  flCtx = {ei, w: '', r: '', rir: flHeavy(e) ? 2 : 0};
  modal(`${shHead(T('Trouver ma charge', 'Find my weight'))}<div id="flbox"></div>`, {id: 'flsheet'});
  flDraw();
}
function flDraw() {
  const b = $('#flbox'), A = S.active; if (!b || !flCtx || !A) return;
  const e = A.exercises[flCtx.ei]; if (!e) return;
  const hv = flHeavy(e), rg = repRange(e.target && e.target.reps) || [8, 12], st = flStep(e), res = flCalc(e, +flCtx.w, +flCtx.r, hv ? flCtx.rir : 0);
  const tag = t => `<span class="pill" style="margin:0 6px 6px 0;display:inline-block">${t}</span>`;
  b.innerHTML = `<div>${tag(T(`Objectif : ${rg[0]} à ${rg[1]} répétitions`, `Goal: ${rg[0]} to ${rg[1]} reps`))}${tag(T(`Cran : ${dec1(st)} ${U()}`, `Step: ${dec1(st)} ${U()}`))}</div>
    <p class="small muted" style="margin:4px 0 10px">${hv ? T('Prends une charge que tu crois pouvoir faire 6 à 10 fois. Fais tes répétitions avec une bonne technique, sans aller à l’échec à la barre.', 'Pick a weight you think you can do 6 to 10 times. Do your reps with good form, without going to failure on the barbell.') : T('Prends une charge que tu crois pouvoir faire 8 à 12 fois. Fais le plus de répétitions possible en gardant une bonne technique.', 'Pick a weight you think you can do 8 to 12 times. Do as many reps as you can with good form.')}</p>
    <div class="grid2"><div><label>${T('Charge', 'Weight')} (${U()}${sideOf(e.name) ? T(' par côté', ' per side') : ''})</label><input id="flw" inputmode="decimal" value="${esc(flCtx.w)}"></div><div><label>${hv ? T('Répétitions faites', 'Reps done') : T('Répétitions faites (maximum)', 'Reps done (max)')}</label><input id="flr" inputmode="numeric" value="${esc(flCtx.r)}"></div></div>
    ${hv ? `<label>${T('Combien de répétitions de plus aurais-tu pu faire avec une bonne technique?', 'How many more reps could you have done with good form?')}</label>
    <div class="chips">${[0, 1, 2, 3, 4].map(v => `<button class="chip${flCtx.rir === v ? ' on' : ''}" data-act="fl-rir" data-v="${v}">${v === 4 ? '4+' : v}</button>`).join('')}</div>
    <p class="small muted" style="margin:4px 0 12px">${T('0 = tu n’aurais pas pu en faire une de plus.', '0 = you couldn’t have done one more.')}</p>` : ''}
    ${res ? res.light ? `<div class="sug sug2"><span>${T(`C’était trop léger pour être précis. Refais une série test à <b>${dec1(res.light)} ${U()}</b> après 2 minutes de repos.`, `That was too light to be accurate. Do another test set at <b>${dec1(res.light)} ${U()}</b> after a 2-minute rest.`)}<br><button class="btn small" data-act="fl-again" style="margin-top:8px">${T('Garder cette série et refaire un test', 'Keep this set and test again')}</button></span></div>`
      : `<div class="sug sug2"><span>${T('Charge conseillée', 'Suggested weight')} : <b>${dec1(res.w)} ${U()}</b> ${T(`pour ${res.lo} répétitions`, `for ${res.lo} reps`)}${res.hi > res.lo ? T(`, puis monte jusqu’à ${res.hi} avant d’ajouter du poids`, `, then build up to ${res.hi} before adding weight`) : ''}.<br><span class="small muted">${T('Ta série test est gardée comme échauffement. Repose-toi 2 min avant la série 1.', 'Your test set is kept as a warm-up. Rest 2 min before set 1.')}</span><br><button class="btn primary small" data-act="fl-apply" style="margin-top:8px">${T('Appliquer et lancer le repos', 'Apply and start rest')}</button></span></div>`
      : `<p class="small muted">${T('Entre la charge et les répétitions de ta série test.', 'Enter the weight and reps of your test set.')}</p>`}`;
  try { iconize(b); } catch (e2) {}
  ['flw', 'flr'].forEach(id => { const i = $('#' + id); if (i) i.addEventListener('change', () => { flCtx[id === 'flw' ? 'w' : 'r'] = i.value.replace(',', '.'); flDraw(); }); });
}
/* La série test entre dans la séance comme échauffement coché (gardée dans l'historique, jamais une série de travail). */
function flKeep(e) {
  const w = +flCtx.w, r = +flCtx.r; if (!(w > 0) || !(r > 0)) return;
  const k = e.sets.findIndex(x => x.t !== 'W');
  e.sets.splice(k < 0 ? e.sets.length : k, 0, {w: String(w), r: String(r), ph: String(r), t: 'W', done: true, ta: Date.now(), ft: 1});
}
/* 12.291 : charge en réglage (1re et 2e fois qu'on fait l'exercice). Après une série de travail cochée, les séries suivantes
   pas encore faites (et pas changées à la main) montent d'un cran au-dessus de la plage (deux si 3 reps de trop ou plus),
   et descendent d'un cran seulement s'il manque 2 reps ou plus. La dernière série ne change rien : la fatigue y est normale. */
function flAdjust(e, si) {
  const s = e.sets[si]; if (!s || !s.done || s.t === 'W' || s.t === 'D' || s.u === 's') return;
  if (isTimed(e) || isCardio(e) || isBWEx(e.name) || exSessions(e.name).length >= 2) return;
  const rg = repRange(e.target && e.target.reps); if (!rg) return;
  const w = +String(s.w).replace(',', '.'), r = +s.r; if (!(w > 0) || !(r > 0)) return;
  const next = e.sets.filter((x, i) => i > si && !x.done && x.t !== 'W' && x.t !== 'D'); if (!next.length) return;
  const d = r > rg[1] ? (r - rg[1] >= 3 ? 2 : 1) : r <= rg[0] - 2 ? -1 : 0; if (!d) return;
  const st = flStep(e), nw = Math.max(st, Math.round((w + d * st) / st) * st);
  let n = 0; next.forEach(x => { const xw = +String(x.w).replace(',', '.'); if (x.w === '' || x.w == null || xw === w) { setLiveWeight(x, String(nw)); n++; } });
  if (n) toast(d > 0 ? T(`${r} répétitions, au-dessus de ${rg[1]} : séries suivantes à ${dec1(nw)} ${U()}`, `${r} reps, above ${rg[1]}: next sets at ${dec1(nw)} ${U()}`) : T(`${r} répétitions, sous ${rg[0]} : séries suivantes à ${dec1(nw)} ${U()}`, `${r} reps, below ${rg[0]}: next sets at ${dec1(nw)} ${U()}`));
}
/* 12.170.0 : quand proposer plus lourd, au choix par exercice (S.prog, sinon S.settings.prog pour tous).
   all = toutes les séries au haut de la plage · first = la 1re série suffit · rir = toutes au haut, avec 2 reps en réserve (RPE 8 ou moins) · off = jamais */
const PROG_R = () => [['all', T('Toutes les séries', 'Every set'), T('Plus lourd quand toutes tes séries atteignent le haut de ta plage de répétitions.', 'Heavier once every set reaches the top of your rep range.')],
  ['first', T('1re série', 'First set'), T('Plus lourd dès que ta 1re série atteint le haut de la plage. Bon si tu vas à l’échec.', 'Heavier as soon as your first set reaches the top of the range. Good if you train to failure.')],
  ['rir', T('Avec réserve', 'With reserve'), T('Plus lourd seulement s’il te restait 2 répétitions en réserve (RPE 8 ou moins). Note ton effort dans la colonne RPE.', 'Heavier only if you still had 2 reps in reserve (RPE 8 or less). Rate your effort in the RPE column.')],
  ['off', T('Jamais', 'Never'), T('Aucune charge suggérée pour cet exercice.', 'No suggested weight for this exercise.')]];
const progOf = name => { const v = exercisePreference(S.prog, name) || S.settings.prog; return ['all', 'first', 'rir', 'off'].includes(v) ? v : 'all'; };
const setEffort = s => +s.rpe > 0 ? 10 - s.rpe : s.rir != null && s.rir !== '' ? +s.rir : null;
function progReady(name, sets, hi) {
  const m = progOf(name); if (m === 'off' || !sets.length) return false;
  if (m === 'first') return +sets[0].r >= hi;
  if (!sets.every(s => +s.r >= hi)) return false;
  if (m !== 'rir') return true;
  const ef = sets.map(setEffort).filter(x => x != null); return ef.length > 0 && Math.min(...ef) >= 2;
}
/* 2 séances de suite sous le bas de la plage, à la même charge et sans progrès : on propose environ 10 % de moins */
function suggestDown(e, lo, hi) {
  const L = exSessions(e.name).filter(x => !S.active || x.h.id !== S.active.id).slice(-2).map(x => work(noBoss(x.e.sets))); if (L.length < 2 || L.some(x => !x.length)) return null;
  const [a, b] = L.map(x => x[0]), w = +b.w; if (!(w > 0) || Math.abs(+a.w - w) > w * .01 || !(+a.r > 0) || !(+b.r > 0) || +a.r >= lo || +b.r >= lo || +b.r > +a.r) return null;
  const sd = sideOf(e.name), bar = sd ? +sd.bar || 0 : 0, st = isDB(e.name) && +S.settings.dbStep > 0 ? +S.settings.dbStep : incFor(e.name);
  const cut = v => { let x = Math.round(v * .9 / st) * st; if (x >= v) x = v - st; return Math.round(x * 100) / 100; };
  const dn = v => sd ? Math.round((cut((v - bar) / 2) * 2 + bar) * 100) / 100 : cut(v);
  const next = L[1].map(s => ({w: dn(+s.w || w)})); if (next.some(x => !(x.w > 0))) return null;
  const work0 = e.sets.filter(s => s.t !== 'W' && !s.done); if (!work0.length || work0.every(s => +s.w > 0 && +s.w <= next[0].w)) return null;
  return {down: 1, next, lo, hi, top: next[0].w, bw: false, from: L[1].map(s => `${sd ? wShow(e.name, s.w) : DN(s.w)}×${s.r}`).join(', ')};
}
function suggestFor(e) {
  if (deloadOn() || progOf(e.name) === 'off') return null;
  const last = lastFor(e.name); if (!last || !last.sets.length) return null;
  const rg = repRange(e.target.reps); if (!rg) return null;
  const [lo, hi] = rg;
  if (!progReady(e.name, last.sets, hi)) return suggestDown(e, lo, hi);
  const inc = incFor(e.name), db = isDB(e.name) && +S.settings.dbStep > 0 ? +S.settings.dbStep : 0;
  const up0 = w => { let x = Math.round((w + inc) * 100) / 100; if (db && w > 0) { x = Math.ceil((w + inc - 1e-9) / db) * db; if (x <= w) x = w + db; } return Math.round(x * 100) / 100; };
  const sd = sideOf(e.name), bar = sd ? +sd.bar || 0 : 0; /* 12.101.0 : charge par côté : le saut s'applique à chaque côté */
  const up = w => sd && w > 0 ? Math.round((up0((w - bar) / 2) * 2 + bar) * 100) / 100 : up0(w);
  const next = last.sets.map(s => ({w: up(s.w === '' || s.w == null ? 0 : +s.w)}));
  const work0 = e.sets.filter(s => s.t !== 'W' && !s.done);
  if (!work0.length || work0.every((s, k) => +s.w === next[Math.min(k, next.length - 1)].w)) return null;
  return {next, lo, hi, top: Math.max(...next.map(x => x.w)), bw: last.sets.every(s => s.w === '' || s.w == null || +s.w === 0),
    from: last.sets.map(s => `${s.w === '' || s.w == null ? BWL() : sd ? wShow(e.name, s.w) : DN(s.w)}×${s.r}`).join(', ')};
}
/* Ajouter / retirer : un compteur par type (séries de travail, échauffements), sur le modèle des boutons d'ajout.
   Le retrait vise la dernière série non cochée de ce type ; une série cochée demande confirmation ; « Annuler » rétablit tout. */
function setToRemove(sets, warm) {
  const idx = sets.map((s, i) => i).filter(i => (sets[i].t === 'W') === warm);
  if (!idx.length || (!warm && idx.length <= 1)) return -1;
  const free = idx.filter(i => !sets[i].done);
  return free.length ? free[free.length - 1] : idx[idx.length - 1];
}
/* 12.15.8 : façon Hevy, un seul bouton « Ajouter une série » ; on retire une série en la glissant vers la gauche,
   on change son type (échauffement, échec, dropset) en touchant son numéro ; l'échauffement auto est dans le menu ⋯. */
function setCtl(e, ei) {
  /* 12.200.0 : « + Échauffement » à côté de « + Série » (l'échauffement auto était caché dans le menu ⋯) */
  return `<div class="setctl"><button class="btn addset" data-act="add-set" data-e="${ei}">${ic('plus', 16)} ${T('Série', 'Set')}</button><button class="btn addset addwu" data-act="warm-auto" data-e="${ei}">${ic('flame', 16)} ${T('Échauffement', 'Warm-up')}</button></div>`;
}
/* Échauffement qui suit la charge de travail : série de référence = 1re série de travail non cochée avec une charge (sinon la 1re avec une charge). */
function warmRef(e) {
  const work = e.sets.filter(s => s.t !== 'W' && +s.w > 0);
  return work.find(s => !s.done) || work[0] || null;
}
/* Garde le même pourcentage de la charge de travail pour chaque échauffement non coché, arrondi au palier, toujours sous la charge de travail. */
/* 12.200.0 : palier des échauffements : 5 lb ou 2,5 kg au moins (des disques simples à charger) */
function wuInc() { const k = typeof U === 'function' && U() === 'kg'; return Math.max(typeof incr === 'function' ? +incr() || 0 : 0, k ? 2.5 : 5); }
function warmRescale(e, from, to) {
  if (!(from > 0) || !(to > 0) || Math.abs(from - to) < 1e-9) return 0;
  const inc = wuInc(), rnd = x => Math.max(inc, Math.floor(x / inc + 1e-9) * inc); /* 12.201.0 : vers le bas */
  let n = 0;
  for (const s of e.sets) {
    if (s.t !== 'W' || s.done || !(+s.w > 0)) continue;
    let w = Math.round(rnd(+s.w * to / from) * 100) / 100;
    if (w >= to) w = Math.max(inc, Math.round((to - inc) * 100) / 100);
    if (w !== +s.w) { setLiveWeight(s, w); n++; }
  }
  return n;
}
/* Échauffement automatique */
const WARM =[['Léger', [[0.6, 6]]], ['Standard', [[0.55, 8], [0.75, 4]]], ['Complet', [[0.5, 8], [0.7, 5], [0.85, 2]]]];
let warmCtx = null;
function openWarmAuto(ei) {
  const e = S.active.exercises[ei], bw = isBWEx(e.name);
  const ws = e.sets.find(s => s.t !== 'W' && +s.w > 0);
  if (!ws && !bw) { toast(T('Entre d’abord ta charge de travail', 'Enter your working weight first')); return; }
  /* 12.200.0 : palier 5 lb ou 2,5 kg ; 12.201.0 : arrondi vers le bas (un échauffement prépare sans fatiguer) et poids du corps */
  const W = ws ? +ws.w : 0, inc = wuInc(), dn = x => Math.round(Math.floor(x / inc + 1e-9) * inc * 100) / 100;
  const w1 = e.sets.find(s => s.t !== 'W'), R = Math.max(2, +String((w1 && (w1.r || w1.ph)) || e.reps || 8).match(/\d+/)?.[0] || 8), half = Math.max(2, Math.ceil(R / 2)), qtr = Math.max(1, Math.round(R / 4));
  const NM = [T('Léger', 'Light'), T('Standard', 'Standard'), T('Complet', 'Full')];
  let plans;
  if (bw) { /* au poids du corps : moins de reps ; lesté : d'abord sans lest, puis la moitié du lest */
    const hw = dn(W / 2), lw = W > 0 && hw >= inc && hw < W;
    plans = [[NM[0], [{w: 0, r: half}]], [NM[1], [{w: 0, r: half}, lw ? {w: hw, r: qtr} : {w: 0, r: qtr}]]];
  } else plans = WARM.map(([n, steps], i) => {
    const arr = [];
    steps.forEach(([pc, r]) => { const w = dn(W * pc); if (w >= inc && w < W && !arr.some(a => a.w === w)) arr.push({w, r}); });
    return [NM[i], arr];
  });
  warmCtx = {ei, plans};
  const wl = w => w > 0 ? `${bw ? '+' : ''}${w} ${U()}` : BWL();
  modal(`${shHead(T('Échauffement', 'Warm-up'), esc(e.name))}
    <p class="muted small" style="margin:0 0 6px">${bw ? (W > 0 ? T(`Au poids du corps d’abord, puis la moitié de ton lest (${W} ${U()})`, `Bodyweight first, then half your added weight (${W} ${U()})`) : T('Au poids du corps, avec moins de répétitions que ta série de travail', 'Bodyweight, with fewer reps than your working set')) : T('Calculé à partir de ta charge de travail', 'Based on your working weight') + `${CLN()} <b>${W} ${U()}</b>`}</p>
    ${plans.map(([n, arr], i) => `<button class="btn block" style="margin:6px 0;text-align:left" data-act="warm-apply" data-k="${i}" ${arr.length ? '' : 'disabled'}><b>${n}</b> <span class="muted small">(${arr.length} ${T(arr.length > 1 ? 'séries' : 'série', arr.length > 1 ? 'sets' : 'set')})</span><br><span class="small muted">${arr.map(a => `${wl(a.w)} × ${a.r}`).join('  →  ') || T('Charge trop légère', 'Weight too light')}</span></button>`).join('')}
  `, {id: 'warmsheet'});
}

const MENTOR = {
  "g": [["Orvan", "Orvan"], [["Lourd aujourd'hui. Le reste, c'est du bruit.", "Heavy today. The rest is noise."], ["L'enclume ne compte pas tes excuses.", "The anvil doesn't count excuses."], ["Les pieds d'abord. Ensuite, tu soulèves.", "Feet first. Then you lift."]]],
  "r": [["Sève", "Sève"], [["La piste est longue. Tant mieux.", "The trail's long. Good."], ["Ne regarde pas le bout. Regarde le prochain pas.", "Don't look at the end. Look at the next step."], ["Les loups se fatiguent avant nous. Toujours.", "Wolves tire before we do. Always."]]],
  "m": [["Yun", "Yun"], [["La cour est sale. Prends le balai.", "The courtyard's dirty. Grab the broom."], ["Hier ne compte plus. Aujourd'hui, si.", "Yesterday's done. Today counts."], ["Même geste qu'hier. Un peu mieux.", "Same move as yesterday. A little better."]]],
  "s": [["Ilse", "Ilse"], [["Écoute ton corps. Il parle bas.", "Listen to your body. It speaks softly."], ["Doucement. L'eau claire ne se presse pas.", "Easy. Clear water doesn't rush."], ["Ce qui plie ne casse pas.", "What bends doesn't break."]]],
  "gm": [["Aldric", "Aldric"], [["Ton nom est dans le livre. Remplis la page.", "Your name's in the book. Fill the page."], ["L'armure pèse. C'est son travail.", "The armor's heavy. That's its job."], ["Présent. C'est tout ce que je demande.", "Present. That's all I ask."]]],
  "gs": [["Frère Tibald", "Brother Tibald"], [["Porte lourd. Quelqu'un comptera sur ces bras.", "Lift heavy. Someone will need those arms."], ["La palissade ne se relèvera pas toute seule.", "The palisade won't raise itself."], ["Prends soin de ce bras. Moi, je ne l'ai pas fait.", "Look after that arm. I didn't."]]],
  "gr": [["Léonas", "Leonas"], [["Un col ne se garde pas assis.", "You don't hold a pass sitting down."], ["Bouclier haut. Souffle long.", "Shield up. Breathe long."], ["On court d'abord. On parle après. Ou jamais.", "We run first. We talk later. Or never."]]],
  "mr": [["Le Corbeau", "The Crow"], [["Personne ne te verra aujourd'hui. Parfait.", "Nobody will see you today. Perfect."], ["Pas de bruit. Pas de pause.", "No sound. No pause."], ["La cible ne dort pas. Toi non plus.", "The target doesn't sleep. Neither do you."]]],
  "rs": [["Mère-Ronce", "Mother Bramble"], [["La forêt respire. Respire avec elle.", "The forest breathes. Breathe with it."], ["Les racines poussent lentement. Elles poussent quand même.", "Roots grow slow. They still grow."], ["Va courir. Les arbres t'attendront.", "Go run. The trees will wait."]]],
  "ms": [["L'Ermite", "The Hermit"], [["Une marche. Puis une autre. C'est tout.", "One step. Then another. That's all."], ["Le sommet ne bouge pas. Toi, si.", "The summit doesn't move. You do."], ["Assouplis-toi d'abord. La montagne est patiente.", "Loosen up first. The mountain's patient."]]]
}; /* le mentor de ta classe, une réplique au début de la séance */
function mentorSay() { try { if (!GAME()) return; const k = clsCur(), M = MENTOR[k]; if (!M) return; const td = dkey(new Date()); if (S.mentorD === td) return; S.mentorD = td; saveLocal();
  const L = M[1][hashStr(td + k) % M[1].length], cn = PCL[k] ? T(...PCL[k][1]) : '';
  /* 10.5.27 : on dit qui parle (le mentor de ta classe), et la phrase ne s'empile plus dans les notifications */
  toast(T(`${M[0][0]}, ton mentor${cn ? ` de ${cn}` : ''} : « ${L[0]} »`, `${M[0][1]}, your${cn ? ` ${cn}` : ''} mentor: “${L[1]}”`), false, false); } catch (e) {} }
function startWorkout(rid) {
  if (S.active && !ask('Une séance est déjà en cours. La remplacer?')) { openWorkout(); return; }
  const r = S.routines.find(x => x.id === rid); if (!r) return;
  S.active = {routineId: r.id, routineName: r.name, start: new Date().toISOString(),
    exercises: r.exercises.map(e => { const sets = mkSetsFromRoutine(e, lastFor(e.name)); return {name: e.name, orig: e.name, n0: sets.length, n0w: sets.filter(s => s.t !== 'W').length, ss: e.ss, rest: e.rest, note: '', target: {...e}, sets}; })};
  try { coachWoAdj(S.active); } catch (e) {} /* 12.136.0 : remplacements temporaires et séance allégée du coach (coach.js) */
  ggInject(S.active); save(); openWorkout(); setTimeout(mentorSay, 1200); ghostNight(); try { if (frOn()) frQueue(false); } catch (e) {} setTimeout(() => liveSync(true), 300); setTimeout(frGo, 2500);
}
/* Mes amis sont prévenus que je commence une séance (un petit message dans leur boîte, lu par leur téléphone même appli fermée) */
async function frGo() {
  try {
    const a = S.active; if (a && shAsk()) { shChoose(); return; } /* 1re fois : le joueur choisit (invisible.js) */
    if (!a || S.settings.goShare !== true || invisNow() || typeof firebase === 'undefined') return;
    const fr = FRS(); if (!fr.fb) return; const u = firebase.auth().currentUser; if (!u) return;
    if (frGo.k === a.start) return; frGo.k = a.start;
    const L = (fr.list || []).filter(f => fbIs(f.c) && !isBlk(f.c.slice(3))).slice(0, 30); if (!L.length) return;
    const o = inboxPayload(u.uid, myNm(), {type: 'go', rn: String(a.routineName || '').slice(0, 40)});
    await Promise.all(L.map(f => inboxAdd(f.c.slice(3), o).catch(() => {})));
  } catch (e) {}
}
function openWorkout() { stack = S.active && S.active.cl ? [{v: 'cardio'}, {v: 'clive'}] : [{v: 'train'}, {v: 'workout'}]; render(); window.scrollTo(0, 0); setTimeout(scrollCur, 30); hSync(); }
/* Exercice en cours = premier exercice avec une série non cochée */
let justChk = null;
/* Confettis : deux canons dans les coins du bas. fete = fin de séance ou essai : la victoire équipée (victoires.js) joue à la place */
let celeForce = null;
function confetti(fete) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (fete === true) { const id = celeForce != null ? celeForce : myCos('cele'); if (id && viPlay(id)) return; }
  if (document.querySelector('.vicv')) return; /* la fête de fin de séance suffit */
  const W = innerWidth, H = innerHeight, dpr = Math.min(2, devicePixelRatio || 1), R = (a, b) => a + Math.random() * (b - a);
  const c = document.createElement('canvas'); c.className = 'confetti'; c.width = W * dpr; c.height = H * dpr; document.body.appendChild(c);
  const g = c.getContext('2d'); g.scale(dpr, dpr);
  const cols = ['#ff4d6d', '#ffd54a', '#4cc9f0', '#7cff6b', '#c77dff', getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#c6f135'], ps = [], dur = 2800, t0 = performance.now(); let fr = 0;
  [0, 1].forEach(side => { for (let i = 0; i < 70; i++) { const a = side ? R(-2.4, -1.9) : R(-1.25, -.75), sp = R(9, 17); ps.push({x: side ? W + 5 : -5, y: H * .92, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, rot: R(0, 6), vr: R(-.3, .3), w: R(6, 11), h: R(3, 6), fl: R(0, 6), col: cols[Math.floor(Math.random() * cols.length)], d: Math.floor(i / 12)}); } });
  (function f(t) {
    const k = (t - t0) / dur; g.clearRect(0, 0, W, H); fr++; g.globalAlpha = Math.max(0, k < .78 ? 1 : 1 - (k - .78) / .22);
    ps.forEach(p => { if (p.d && fr < p.d) return; p.vy += .32; p.vx *= .985; p.vy *= .985; p.x += p.vx; p.y += p.vy; p.rot += p.vr; p.fl += .2; g.save(); g.translate(p.x, p.y); g.rotate(p.rot); g.scale(1, Math.cos(p.fl)); g.fillStyle = p.col; g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); g.restore(); });
    if (k < 1) requestAnimationFrame(f); else c.remove();
  })(t0);
}
/* Petit texte qui s'envole quand on coche une série : +XP (mode jeu) ou le volume (classique) */
/* Le compagnon pendant la séance : il réagit à tes séries (parfois) et à tes records (toujours) */
/* Voix des compagnons : chaque espèce parle à sa façon (repos, série, record, début, retour après une pause, nuit, matin) */
const COMP_VOICE = {"globelin": {"gen": [["Rien ne presse. La neige tombe à son rythme.", "No rush. Snow falls at its own pace."], ["Une de plus sur la pile de neige.", "One more on the snow pile."], ["La lumière est petite. On la voit de très loin.", "The light is small. You can see it from very far."]]}, "lutin": {"gen": [["J'ai trouvé un bouton. Il est à toi maintenant.", "I found a button. It's yours now."], ["Personne ne monte jamais au grenier. Sauf toi.", "Nobody ever comes up to the attic. Except you."], ["Chaque objet perdu a une histoire.", "Every lost thing has a story."]], "set": [["Encore une! Je compte avec mes poussières.", "One more! I'm counting with my dust specks."], ["Tu soulèves, je range.", "You lift, I tidy."]], "pr": [["Un record! Je le garde dans mon sac.", "A record! I'm keeping it in my bag."]], "night": [["La lune passe par ma petite fenêtre.", "The moon comes in through my little window."]], "morn": [["Bonjour… j'ai dormi dans une vieille chaussette.", "Morning… I slept in an old sock."]]}, "fantome": {"gen": [["Tu t'entraînes à cette heure-ci, toi aussi?", "You train at this hour too?"], ["Ma lanterne brille mieux quand tu forces.", "My lantern glows brighter when you push."], ["Je ne pèse rien. Toi, si. Continue.", "I weigh nothing. You do. Keep going."], ["Merci de m'avoir ramené. Je ne me perdrai plus.", "Thanks for bringing me back. I won't get lost again."]], "set": [["Pfff… des étincelles! Euh… bravo.", "Fzzt… sparks! Uh… nice."], ["Encore une, je compte dans le noir.", "One more, I'm counting in the dark."], ["Ça, ça rallume les braises.", "Now that rekindles the embers."]], "pr": [["Record! Ma flamme a doublé!", "Record! My flame just doubled!"], ["Même mes filaments applaudissent.", "Even my tendrils are clapping."]], "night": [["La nuit, c'est chez moi. Bienvenue.", "Night is my home. Welcome."]], "morn": [["Le soleil… je vais me cacher dans ta poche.", "The sun… I'll hide in your pocket."]]}, "parasite": {"gen": [["Je ne mange presque plus d'XP. Presque.", "I barely eat XP anymore. Barely."], ["Tes muscles sentent bon. Je dis ça comme ça.", "Your muscles smell nice. Just saying."], ["Merci de m'avoir fait éclore. Je n'oublie pas.", "Thanks for hatching me. I don't forget."], ["Je m'accroche. C'est ce que je fais de mieux.", "I hang on. It's what I do best."]], "set": [["Miam. Euh… bravo.", "Yum. Uh… well done."], ["Encore une. Pour moi.", "One more. For me."], ["Ça, c'est nourrissant.", "Now that's nourishing."]], "pr": [["Ce record… je peux goûter?", "That record… can I taste it?"], ["Je grandis rien qu'à te regarder.", "I grow just watching you."]], "back": [["Tu m'as manqué. Ton XP aussi.", "Missed you. Your XP too."]], "night": [["La nuit, je brille un peu. C'est normal.", "At night I glow a little. That's normal."]]}, "panda": {"gen": [["J'ai compté. Enfin, jusqu'à cinq.", "I counted. Well, up to five."], ["Ta barre brille. C'est normal?", "Your bar's glowing. Is that normal?"], ["Encore une et je te prête une étoile.", "One more and I'll lend you a star."], ["J'ai fait un vœu. C'était pour ta prochaine série.", "I made a wish. It was for your next set."], ["Pas dodo après? Promis?", "No nap after this? Promise?"], ["J'ai caché ta gourde dans mon terrier. Pour la protéger.", "I hid your water in my den. To protect it."]], "set": [["Propre!", "Clean!"], ["Ça brille!", "Shining!"], ["Une de plus, une!", "One more, just one!"], ["Un… deux… beaucoup!", "One… two… lots!"], ["Belle étoile!", "Lovely star!"]], "pr": [["RECORD! Je peux hurler à la lune?", "RECORD! Can I howl at the moon?"], ["Je le savais! Bon, j'espérais. Mais je le savais!", "I knew it! Well, I hoped. But I knew it!"], ["Je brille de partout. De fierté.", "I'm glowing all over. Out of pride."]], "start": [["Première série! Je saute partout. C'est mon échauffement.", "First set! I'm bouncing everywhere. That's my warm-up."]], "back": [["Tu étais où? J'ai gardé une étoile allumée pour toi.", "Where've you been? I kept a star lit for you."]], "night": [["Il fait nuit. Enfin une heure normale.", "It's dark out. Finally, a normal hour."]], "morn": [["Trop tôt. Mes étoiles viennent de se coucher. Toi, tu es debout.", "Too early. My stars just went to bed. And you're up."]]}, "rhino": {"gen": [["Pousse.", "Push."], ["Lourd. Bien.", "Heavy. Good."], ["Tu recules? Moi non plus.", "Backing off? Me neither."], ["Le sol tient. Toi aussi.", "The ground holds. So do you."], ["Bois. Ensuite, on charge.", "Drink. Then we charge."], ["Pas de discours. La prochaine.", "No speeches. Next one."]], "set": [["Encore.", "Again."], ["Solide.", "Solid."], ["Ça, c'est du poids.", "Now that's weight."], ["Pas mal. Continue.", "Not bad. Keep going."], ["Hm. Bien.", "Hm. Good."]], "pr": [["Hm. …Bien. Très bien.", "Hm. …Good. Very good."], ["Record. Je cogne ma coquille pour fêter.", "Record. I'll bang my shell to celebrate."], ["Plus lourd qu'hier. Comme moi.", "Heavier than yesterday. Like me."]], "start": [["Échauffe. Puis on frappe.", "Warm up. Then we hit."]], "back": [["Te revoilà. On ne parle pas de la pause.", "You're back. We don't talk about the break."]], "night": [["Nuit. Personne. Parfait.", "Night. Nobody around. Perfect."]], "morn": [["Tôt. Le fer est froid. Réchauffe-le.", "Early. The iron's cold. Warm it up."]]}, "renard": {"gen": [["Je t'ai vu tricher sur la dernière. Je dirai rien.", "Saw you cheat that last rep. My lips are sealed."], ["Repos fini dans dix… je mens, trente.", "Rest's over in ten… kidding, thirty."], ["Quelqu'un te regarde. Fais comme si c'était facile.", "Someone's watching. Act like it's easy."], ["J'ai caché une répétition dans ta poche. Cherche.", "I hid a rep in your pocket. Go find it."], ["Une luciole a fait trois séries pendant ton repos. Je dis ça.", "A firefly did three sets during your rest. Just saying."], ["Respire. Les follets ne sont jamais pressés. Sauf quand oui.", "Breathe. Wisps never rush. Except when they do."]], "set": [["Malin.", "Smooth."], ["Pas mal, pour un humain.", "Not bad, for a human."], ["Vite fait, bien fait.", "Quick and clean."], ["Hop!", "Hop!"], ["Je l'ai vue, celle-là.", "Saw that one."]], "pr": [["Record! Je savais que tu en cachais un.", "Record! Knew you were hiding one."], ["Je le note. À l'encre, pas au crayon.", "Writing that down. In ink."], ["Joli coup. Même moi, je suis impressionné. Presque.", "Nice one. Even I'm impressed. Almost."]], "start": [["On commence doucement. Personne n'a besoin de le savoir.", "We start easy. Nobody needs to know."]], "back": [["Tiens, un revenant. J'ai gardé ta piste au chaud.", "Well, look who's back. I kept your trail warm."]], "night": [["La nuit, c'est l'heure des follets. Bienvenue.", "Night's wisp time. Welcome."]], "morn": [["Tôt, hein? Le brouillard dort encore. Parfait.", "Early, huh? The fog's still asleep. Perfect."]]}, "_": {"gen": [["Je suis là. Continue.", "Right here. Keep going."], ["Tu respires? Bien.", "Breathing? Good."], ["Je garde ta place.", "I'm keeping your spot."], ["Encore une, puis on verra.", "One more, then we'll see."]], "set": [["Propre!", "Clean!"], ["Encore!", "Again!"], ["Bien joué.", "Nice one."]], "pr": [["NOUVEAU RECORD! Je le savais!", "NEW RECORD! I knew it!"], ["Personne ne t'arrête aujourd'hui!", "Nobody stops you today!"]]}};
function compVoice(kind, sp) {
  let k; try { k = compOf(); } catch (e) { k = {}; } const V = COMP_VOICE[sp || k.sp] || COMP_VOICE._, pick = L => L[Math.floor(Math.random() * L.length)];
  if (kind === 'pr') return pick(V.pr || COMP_VOICE._.pr);
  const A = S.active, done = A ? A.exercises.reduce((t, e) => t + (e.sets || []).filter(x => x.done).length, 0) : 9, h = new Date().getHours();
  const ctx = done <= 1 ? (k.gap >= 7 ? 'back' : 'start') : h >= 22 || h < 5 ? 'night' : h < 8 ? 'morn' : '';
  if (ctx && V[ctx] && (done <= 1 || Math.random() < .35)) return pick(V[ctx]);
  return pick(V[kind] || V.gen || COMP_VOICE._.gen);
}
let cpRxT = 0, cpRxN = 0, cpRxS = '';
/* 12.208.0 : le familier choisit le moment (1re série, retour, nuit, matin, série, dernière série, record) et parle avec FamVoice (fam-voice.js) :
   phrases de son caractère et de son stade, jamais deux fois la même avant d'avoir tout dit, écrites lettre par lettre avec sa voix */
function compReact(pr, ex, warm) {
  if (warm || !GAME() || !compOn() || matchMedia('(prefers-reduced-motion: reduce)').matches) return; const k = compOf(); if (!k || k.st < 0 || !k.img) return;
  const A = S.active, sets = A ? A.exercises.flatMap(e => (e.sets || []).filter(x => x.t !== 'W')) : [], done = sets.filter(x => x.done).length, h = new Date().getHours();
  const first = A && cpRxS !== A.start; if (first) cpRxS = A.start;
  const m = pr ? 'pr' : sets.length >= 3 && done === sets.length ? 'last' : first ? (k.gap >= 7 ? 'back' : h >= 22 || h < 5 ? 'night' : h < 8 ? 'morn' : 'start') : 'set';
  if (m === 'set') { cpRxN++; if (cpRxN % 3 !== 1 || Date.now() - cpRxT < 20000) return; }
  cpRxT = Date.now(); try { FamVoice.say(m, ex ? {ex} : {}); } catch (e) {}
}
function setFloat(ei, si, e, s) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const b = document.querySelector(`[data-act="done"][data-e="${ei}"][data-s="${si}"]`); if (!b) return;
  setFx(b, !!s.pr);
  let txt = '', gold = !!s.pr;
  if (GAME()) { if (s.t === 'W') return; txt = s.pr ? '+45 XP 🏆' : '+5 XP'; }
  else { if (s.pr) txt = T('Record! 🏆', 'Record! 🏆'); else { if (s.t === 'W' || s.u === 's' || s.u === 'c' || !(+s.w > 0) || !(+s.r > 0)) return; txt = `+${Math.round(+s.w * +s.r).toLocaleString(LOC())} ${U()}`; } }
  const r = b.getBoundingClientRect(), f = document.createElement('div');
  f.className = 'xpfloat' + (gold ? ' gold' : ''); f.textContent = txt;
  f.style.left = (r.left + r.width / 2) + 'px'; f.style.top = (r.top - 4) + 'px';
  document.body.appendChild(f); setTimeout(() => f.remove(), 1900);
}
function curEx() { const a = S.active; if (!a) return -1; return a.exercises.findIndex(e => e.sets.some(s => !s.done)); }
function scrollToEx(ei, smooth) {
  const c = document.getElementById('wex' + ei); if (!c) return;
  const row = c.querySelector('.setrow:not(.done)') ;
  const hdr = (document.querySelector('header') || {}).offsetHeight || 60;
  const y = (row && c.getBoundingClientRect().height > innerHeight * 0.7 ? row.getBoundingClientRect().top - 120 : c.getBoundingClientRect().top - 8) + scrollY - hdr;
  window.scrollTo({top: Math.max(0, y), behavior: smooth ? 'smooth' : 'auto'});
}
function scrollCur() { if (cur().v !== 'workout') return; const i = curEx(); if (i > 0) scrollToEx(i, false); }
/* Après avoir coché une série : superset → l'autre exercice; dernière série → exercice suivant */
function autoNext(ei) {
  if (S.settings.autoScroll === false) return;
  const L = S.active.exercises, e = L[ei], open = x => x && x.sets.some(s => !s.done);
  let t = -1;
  if (e.ss) {
    const grp = L.map((x, i) => x.ss === e.ss ? i : -1).filter(i => i >= 0);
    const k = grp.indexOf(ei);
    for (let j = 1; j <= grp.length; j++) { const g = grp[(k + j) % grp.length]; if (open(L[g])) { t = g; break; } }
    if (t === ei && !open(e)) t = -1;
  }
  if (t < 0 && !open(e)) { for (let j = ei + 1; j < L.length; j++) if (open(L[j])) { t = j; break; } if (t < 0) t = L.findIndex(open); }
  if (t >= 0 && t !== ei) setTimeout(() => scrollToEx(t, true), 350);
}
