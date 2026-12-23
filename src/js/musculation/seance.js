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
    <p class="muted small">${esc(exerciseLabel(e.name))} · ${T('Tape une charge en lb ou en kg : l’autre case se met à jour. Pratique quand ta machine habituelle est prise et que l’autre affiche une autre unité.', 'Type a weight in lb or kg and the other box updates. Handy when your usual machine is taken and the other one uses a different unit.')}</p>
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
  b.innerHTML = `<div>${tag(T(`Objectif : ${rg[0]} à ${rg[1]} reps`, `Goal: ${rg[0]} to ${rg[1]} reps`))}${tag(T(`Cran : ${dec1(st)} ${U()}`, `Step: ${dec1(st)} ${U()}`))}</div>
    <p class="small muted" style="margin:4px 0 10px">${hv ? T('Prends une charge que tu crois pouvoir faire 6 à 10 fois. Fais tes reps avec une belle forme, sans aller à l’échec à la barre.', 'Pick a weight you think you can do 6 to 10 times. Do your reps with good form, without going to failure on the barbell.') : T('Prends une charge que tu crois pouvoir faire 8 à 12 fois. Fais le maximum de reps avec une belle forme, jusqu’au bout.', 'Pick a weight you think you can do 8 to 12 times. Do as many reps as you can with good form, all the way.')}</p>
    <div class="grid2"><div><label>${T('Charge', 'Weight')} (${U()}${sideOf(e.name) ? T(' par côté', ' per side') : ''})</label><input id="flw" inputmode="decimal" value="${esc(flCtx.w)}"></div><div><label>${hv ? T('Reps faites', 'Reps done') : T('Reps faites (max)', 'Reps done (max)')}</label><input id="flr" inputmode="numeric" value="${esc(flCtx.r)}"></div></div>
    ${hv ? `<label>${T('Combien de reps de plus tu aurais pu faire, avec une belle forme ?', 'How many more reps could you have done with good form?')}</label>
    <div class="chips">${[0, 1, 2, 3, 4].map(v => `<button class="chip${flCtx.rir === v ? ' on' : ''}" data-act="fl-rir" data-v="${v}">${v === 4 ? '4+' : v}</button>`).join('')}</div>
    <p class="small muted" style="margin:4px 0 12px">${T('0 = tu ne pouvais plus en faire une seule.', '0 = you could not do a single one more.')}</p>` : ''}
    ${res ? res.light ? `<div class="sug sug2"><span>${T(`C’était trop léger pour être précis. Refais une série test à <b>${dec1(res.light)} ${U()}</b> après 2 minutes de repos.`, `That was too light to be accurate. Do another test set at <b>${dec1(res.light)} ${U()}</b> after a 2-minute rest.`)}<br><button class="btn small" data-act="fl-again" style="margin-top:8px">${T('Garder cette série et refaire un test', 'Keep this set and test again')}</button></span></div>`
      : `<div class="sug sug2"><span>${T('Charge conseillée', 'Suggested weight')} : <b>${dec1(res.w)} ${U()}</b> ${T(`pour ${res.lo} reps`, `for ${res.lo} reps`)}${res.hi > res.lo ? T(`, puis monte jusqu’à ${res.hi} avant d’ajouter du poids`, `, then build up to ${res.hi} before adding weight`) : ''}.<br><span class="small muted">${T('Ta série test est gardée comme échauffement. Repose-toi 2 min avant la série 1.', 'Your test set is kept as a warm-up. Rest 2 min before set 1.')}</span><br><button class="btn primary small" data-act="fl-apply" style="margin-top:8px">${T('Appliquer et lancer le repos', 'Apply and start rest')}</button></span></div>`
      : `<p class="small muted">${T('Entre la charge et les reps de ta série test.', 'Enter the weight and reps of your test set.')}</p>`}`;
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
  if (n) toast(d > 0 ? T(`${r} reps, au-dessus de ${rg[1]} : séries suivantes à ${dec1(nw)} ${U()}`, `${r} reps, above ${rg[1]}: next sets at ${dec1(nw)} ${U()}`) : T(`${r} reps, sous ${rg[0]} : séries suivantes à ${dec1(nw)} ${U()}`, `${r} reps, below ${rg[0]}: next sets at ${dec1(nw)} ${U()}`));
}
/* 12.170.0 : quand proposer plus lourd, au choix par exercice (S.prog, sinon S.settings.prog pour tous).
   all = toutes les séries au haut de la plage · first = la 1re série suffit · rir = toutes au haut, avec 2 reps en réserve (RPE 8 ou moins) · off = jamais */
const PROG_R = () => [['all', T('Toutes les séries', 'Every set'), T('Plus lourd quand toutes tes séries atteignent le haut de ta plage de reps.', 'Heavier once every set reaches the top of your rep range.')],
  ['first', T('1re série', 'First set'), T('Plus lourd dès que ta 1re série atteint le haut de la plage. Bon si tu vas à l’échec.', 'Heavier as soon as your first set reaches the top of the range. Good if you train to failure.')],
  ['rir', T('Avec réserve', 'With reserve'), T('Plus lourd seulement si tu avais encore 2 reps en réserve (RPE 8 ou moins). Note ton effort dans la colonne RPE.', 'Heavier only if you still had 2 reps in reserve (RPE 8 or less). Rate your effort in the RPE column.')],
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
    <p class="muted small" style="margin:0 0 6px">${bw ? (W > 0 ? T(`Au poids du corps d’abord, puis la moitié de ton lest (${W} ${U()})`, `Bodyweight first, then half your added weight (${W} ${U()})`) : T('Au poids du corps, avec moins de reps que ta série de travail', 'Bodyweight, with fewer reps than your working set')) : T('Calculé à partir de ta charge de travail', 'Based on your working weight') + `${CLN()} <b>${W} ${U()}</b>`}</p>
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
    const a = S.active; if (!a || S.settings.goShare === false || typeof firebase === 'undefined') return;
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
let celeForce = null;
function confetti(n = 90) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const W = innerWidth, H = innerHeight, dpr = Math.min(2, devicePixelRatio || 1);
  const c = document.createElement('canvas'); c.className = 'confetti'; c.width = W * dpr; c.height = H * dpr; document.body.appendChild(c);
  const g = c.getContext('2d'); g.scale(dpr, dpr);
  const acc = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#c6f135';
  let st = celeForce != null ? celeForce : typeof myCos === 'function' ? myCos('cele') : '';
  const R = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
  const flash = (cls, ms) => { const f = document.createElement('div'); f.className = 'flash' + (cls ? ' ' + cls : ''); document.body.appendChild(f); setTimeout(() => f.remove(), ms); };
  let ps = [], dur = 2600, extra = null, add = false; const t0 = performance.now();
  const star = (r, k = .45) => { g.beginPath(); for (let i = 0; i < 10; i++) { const rr = i % 2 ? r * k : r, a = i * Math.PI / 5 - Math.PI / 2; g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } g.closePath(); g.fill(); };
  if (st === 'fireworks' || st === 'gm') { // fusées qui montent puis éclatent
    const cols = st === 'gm' ? [['#ffd54a', '#fff3c4'], ['#b26bff', '#e9d5ff'], ['#ffcc33', '#ffffff']] : [['#ff4d6d', '#ffd1dc'], ['#4cc9f0', '#e0f7ff'], ['#ffd54a', '#fff3c4'], ['#7cff6b', '#eaffe5'], ['#c77dff', '#f3e8ff']];
    for (let i = 0; i < (st === 'gm' ? 4 : 6); i++) ps.push({k: 'rocket', x: R(W * .15, W * .85), y: H + 10, vy: -R(9, 12.5), ty: R(H * .14, H * .42), d: i * R(14, 24), col: pick(cols)});
    dur = 3000;
    if (st === 'gm') { flash('divine', 1400); extra = (t, k) => { // couronne dorée qui descend au centre
      const y = Math.min(H * .3, -60 + (t / 700) * (H * .3 + 60)), a = k < .8 ? 1 : 1 - (k - .8) / .2; g.save(); g.globalAlpha = Math.max(0, a); g.translate(W / 2, y); g.shadowColor = '#ffd54a'; g.shadowBlur = 30;
        g.fillStyle = '#ffcf33'; g.beginPath(); g.moveTo(-46, 22); g.lineTo(-52, -18); g.lineTo(-26, 4); g.lineTo(0, -32); g.lineTo(26, 4); g.lineTo(52, -18); g.lineTo(46, 22); g.closePath(); g.fill();
        g.fillStyle = '#b8860b'; g.fillRect(-46, 16, 92, 10); g.shadowBlur = 0; [[-52, -18, '#ff4d6d'], [0, -32, '#4cc9f0'], [52, -18, '#7cff6b']].forEach(([x, yy, cc]) => { g.fillStyle = cc; g.beginPath(); g.arc(x, yy, 5, 0, 7); g.fill(); }); g.restore(); }; }
  } else if (st === 'stars') { // grandes étoiles scintillantes qui tombent
    ps = Array.from({length: 38}, (_, i) => ({k: 'star', x: R(0, W), y: R(-H * .6, -20), vx: R(-.4, .4), vy: R(1.6, 3.4), r: R(5, 13), rot: R(0, 6), vr: R(-.05, .05), tw: R(0, 6), col: pick(['#ffffff', '#fff3c4', '#ffe066', '#b3e5ff']), d: i * 2}));
    dur = 3000; add = true;
  } else if (st === 'fire') { // flammes qui montent du bas de l'écran
    extra = (t, k) => { if (k < .7) for (let i = 0; i < 9; i++) ps.push({k: 'flame', x: R(0, W), y: H + 10, vx: R(-.6, .6), vy: -R(3, 7.5), r: R(10, 24), life: 0, max: R(45, 80)});
      const gr = g.createLinearGradient(0, H, 0, H * .6); gr.addColorStop(0, `rgba(255,90,0,${.45 * (1 - k)})`); gr.addColorStop(1, 'rgba(255,90,0,0)'); g.fillStyle = gr; g.fillRect(0, H * .6, W, H * .4); };
    dur = 2600; add = true;
  } else if (st === 'gold') { // pièces d'or qui tombent, tournent et rebondissent
    ps = Array.from({length: 46}, (_, i) => ({k: 'coin', x: R(0, W), y: R(-H * .7, -20), vx: R(-.8, .8), vy: R(2, 5), r: R(8, 13), sp: R(.12, .3), ph: R(0, 6), b: 0, d: i}));
    dur = 3000;
  } else if (st === 'dfire') { // souffle du dragon : un jet de flammes traverse l'écran
    flash('', 500);
    extra = (t, k) => { if (k < .55) for (let i = 0; i < 14; i++) { const y0 = H * .42 + Math.sin(t / 160) * H * .08; ps.push({k: 'flame', x: -20, y: y0 + R(-18, 18), vx: R(9, 15), vy: R(-1.6, 1.6), r: R(14, 30), life: 0, max: R(40, 70), gx: 1}); }
      const gr = g.createLinearGradient(0, 0, W, 0); gr.addColorStop(0, `rgba(255,80,0,${.3 * (1 - k)})`); gr.addColorStop(1, 'rgba(255,80,0,0)'); g.fillStyle = gr; g.fillRect(0, H * .25, W, H * .35); };
    dur = 2600; add = true;
  } else if (st === 'gems') { // gemmes taillées qui tombent, brillent et rebondissent
    ps = Array.from({length: 44}, (_, i) => ({k: 'gem', x: R(0, W), y: R(-H * .7, -20), vx: R(-.7, .7), vy: R(2, 4.5), r: R(8, 14), rot: R(-.4, .4), vr: R(-.04, .04), b: 0, d: i, tw: R(0, 6), col: pick([['#ff4d6d', '#ffc2cf'], ['#4cc9f0', '#d6f5ff'], ['#7cff6b', '#e3ffdc'], ['#c084fc', '#f1e4ff'], ['#ffd54a', '#fff6cc']])}));
    dur = 3000;
  } else if (st === 'snow') { // vrais flocons
    ps = Array.from({length: 70}, () => ({k: 'flake', x: R(0, W), y: R(-H * .8, -10), vy: R(.8, 2.2), r: R(3, 9), rot: R(0, 6), vr: R(-.02, .02), sw: R(0, 6)}));
    dur = 3400;
  } else if (st === 'sakura') { // pétales qui virevoltent avec le vent
    ps = Array.from({length: 60}, () => ({k: 'petal', x: R(-W * .4, W), y: R(-H * .6, -10), vx: R(1.2, 2.6), vy: R(1, 2.4), r: R(6, 11), rot: R(0, 6), vr: R(-.06, .06), fl: R(0, 6), col: pick(['#ffb3d1', '#ff8fc0', '#ffd6e7', '#fff0f6'])}));
    dur = 3400;
  } else if (st === 'rainbow') { // arc-en-ciel lumineux qui se dessine, avec nuages et poussière d'étoiles
    const cl = (x, y, r, al) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(255,255,255,${al})`); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
    extra = (t, k) => { const p = Math.min(1, t / 1100), a = k < .75 ? 1 : 1 - (k - .75) / .25, cx = W / 2, cy = H * .66, R0 = Math.min(W * .46, H * .4), bw = Math.max(9, R0 * .075), cols = ['#ff5d5d', '#ff9a3c', '#ffe45c', '#5be37d', '#4cc9f0', '#6a7bff', '#b583ff'];
      g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'; g.shadowBlur = 22;
      cols.forEach((cc, i) => { g.strokeStyle = cc; g.shadowColor = cc; g.globalAlpha = Math.max(0, a) * .55; g.lineWidth = bw; g.beginPath(); g.arc(cx, cy, R0 - i * bw * .95, Math.PI, Math.PI + Math.PI * p); g.stroke(); }); g.restore();
      g.globalAlpha = Math.max(0, a); [cx - R0, cx + R0].forEach((x, i) => { const q = i ? Math.max(0, (p - .6) / .4) : Math.min(1, p * 4); cl(x, cy + 6, R0 * .3, .75 * q); cl(x + (i ? -1 : 1) * R0 * .14, cy + 14, R0 * .22, .6 * q); }); g.globalAlpha = 1;
      if (p < 1) { const an = Math.PI + Math.PI * p; for (let i = 0; i < 3; i++) ps.push({k: 'spark', x: cx + Math.cos(an) * R(R0 - bw * 7, R0 + bw), y: cy + Math.sin(an) * R(R0 - bw * 7, R0 + bw), vx: R(-1, 1), vy: R(-1.8, .4), r: R(2, 4), life: 0, max: 60, col: pick(['#ffffff', '#fff3c4', '#ffe0f0'])}); } };
    dur = 2800; add = true;
  } else if (st === 'storm') { // éclairs + pluie
    flash('', 700); setTimeout(() => flash('', 500), 900);
    ps = Array.from({length: 140}, () => ({k: 'rain', x: R(-W * .2, W * 1.1), y: R(-H, 0), vx: -3, vy: R(14, 20), l: R(10, 22)}));
    const bolts = [0, 850, 1500].map(d => ({d, x: R(W * .15, W * .85)}));
    extra = (t) => { bolts.forEach(b => { const tt = t - b.d; if (tt < 0 || tt > 260) return; if (!b.pts) { b.pts = [[b.x, 0]]; let x = b.x, y = 0; while (y < H * .75) { y += R(18, 38); x += R(-26, 26); b.pts.push([x, y]); } }
      g.save(); g.globalAlpha = 1 - tt / 260; g.strokeStyle = '#fffbe6'; g.shadowColor = '#a5b4fc'; g.shadowBlur = 24; g.lineWidth = 3.5; g.beginPath(); b.pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); g.lineWidth = 1.2; g.stroke(); g.restore(); }); };
    dur = 2400;
  } else if (st === 'galaxy') { // spirale qui tourne
    ps = Array.from({length: 180}, (_, i) => ({k: 'orb', arm: i % 3, a0: R(0, .9), r0: R(4, 30), sp: R(.8, 1.3), s: R(1, 3.2), col: pick(['#c4b5fd', '#818cf8', '#f0abfc', '#ffffff', '#67e8f9'])}));
    dur = 2800; add = true;
  } else if (st === 'meteor') { // météores lumineux en diagonale
    ps = Array.from({length: 26}, (_, i) => ({k: 'met', x: R(-W * .3, W * .9), y: R(-H * .5, -20), vx: R(6, 9), vy: R(7, 10), r: R(2.5, 4.5), d: i * 7, col: pick(['#fde68a', '#fb923c', '#ffffff', '#93c5fd'])}));
    dur = 2800; add = true;
  } else if (st === 'divine') { // rayons divins + plumes de lumière
    flash('divine', 1400);
    ps = Array.from({length: 60}, () => ({k: 'feather', x: R(0, W), y: R(-H * .6, -10), vy: R(1.2, 2.6), rot: R(-.6, .6), sw: R(0, 6), r: R(7, 13)}));
    extra = (t, k) => { const a = k < .7 ? 1 : 1 - (k - .7) / .3; g.save(); g.translate(W / 2, -40); g.rotate(t / 4000); g.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 12; i++) { g.rotate(Math.PI / 6); const gr = g.createLinearGradient(0, 0, 0, H * 1.2); gr.addColorStop(0, `rgba(255,236,170,${.28 * a})`); gr.addColorStop(1, 'rgba(255,236,170,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(0, 0); g.lineTo(-40, H * 1.2); g.lineTo(40, H * 1.2); g.closePath(); g.fill(); }
      g.restore(); };
    dur = 3200;
  } else { // confettis : deux canons dans les coins du bas
    const cols = ['#ff4d6d', '#ffd54a', '#4cc9f0', '#7cff6b', '#c77dff', acc];
    [0, 1].forEach(side => { for (let i = 0; i < 70; i++) { const a = side ? R(-2.4, -1.9) : R(-1.25, -.75), sp = R(9, 17); ps.push({k: 'conf', x: side ? W + 5 : -5, y: H * .92, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, rot: R(0, 6), vr: R(-.3, .3), w: R(6, 11), h: R(3, 6), fl: R(0, 6), col: pick(cols), d: Math.floor(i / 12)}); } });
    dur = 2800;
  }
  let fr = 0;
  (function f(t) {
    const el = t - t0, k = el / dur; g.clearRect(0, 0, W, H); fr++;
    if (add) g.globalCompositeOperation = 'lighter'; else g.globalCompositeOperation = 'source-over';
    const fade = Math.max(0, k < .78 ? 1 : 1 - (k - .78) / .22);
    for (let i = ps.length - 1; i >= 0; i--) { const p = ps[i]; if (p.d && fr < p.d) continue;
      g.save();
      if (p.k === 'conf') { p.vy += .32; p.vx *= .985; p.vy *= .985; p.x += p.vx; p.y += p.vy; p.rot += p.vr; p.fl += .2; g.globalAlpha = fade; g.translate(p.x, p.y); g.rotate(p.rot); g.scale(1, Math.cos(p.fl)); g.fillStyle = p.col; g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); }
      else if (p.k === 'rocket') { if (!p.boom) { p.y += p.vy; p.vy *= .985; g.fillStyle = '#fff'; g.globalAlpha = .9; g.beginPath(); g.arc(p.x, p.y, 2.2, 0, 7); g.fill(); g.fillStyle = p.col[0]; g.globalAlpha = .5; g.fillRect(p.x - 1, p.y, 2, 22);
          if (p.y <= p.ty) { p.boom = 1; const m = 70; for (let j = 0; j < m; j++) { const a = j / m * 6.283, sp = R(2.5, 6.5); ps.push({k: 'spark', x: p.x, y: p.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: R(1.6, 2.8), life: 0, max: R(55, 80), col: j % 3 ? p.col[0] : p.col[1], gr: .05}); } } } }
      else if (p.k === 'spark') { p.life++; p.vx *= .965; p.vy = p.vy * .965 + (p.gr || 0); p.x += p.vx; p.y += p.vy; const a = Math.max(0, 1 - p.life / p.max); g.globalAlpha = a * fade; g.fillStyle = p.col; g.shadowColor = p.col; g.shadowBlur = 8; g.beginPath(); g.arc(p.x, p.y, p.r, 0, 7); g.fill(); if (p.life > p.max) ps.splice(i, 1); }
      else if (p.k === 'star') { p.x += p.vx; p.y += p.vy; p.rot += p.vr; p.tw += .15; g.globalAlpha = fade * (.65 + .35 * Math.sin(p.tw)); g.translate(p.x, p.y); g.rotate(p.rot); g.fillStyle = p.col; g.shadowColor = p.col; g.shadowBlur = 16; star(p.r); }
      else if (p.k === 'flame') { p.life++; p.x += p.vx + (p.gx ? 0 : Math.sin((el + p.x) / 120) * .6); p.y += p.vy + (p.gx ? -.15 : 0); p.r *= p.gx ? 1.012 : .985; const q = p.life / p.max; if (q > 1) { ps.splice(i, 1); g.restore(); continue; }
        const col = q < .3 ? '255,230,120' : q < .6 ? '255,140,30' : '220,50,20'; const gr = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r); gr.addColorStop(0, `rgba(${col},${.55 * (1 - q) * fade})`); gr.addColorStop(1, `rgba(${col},0)`); g.fillStyle = gr; g.beginPath(); g.arc(p.x, p.y, p.r, 0, 7); g.fill(); }
      else if (p.k === 'coin') { p.vy += .18; p.x += p.vx; p.y += p.vy; if (p.y > H - 24 && p.vy > 0 && p.b < 2) { p.vy *= -.45; p.b++; } p.ph += p.sp; const sx = Math.cos(p.ph);
        g.globalAlpha = fade; g.translate(p.x, p.y); g.scale(Math.max(.12, Math.abs(sx)), 1); g.fillStyle = sx > 0 ? '#ffcf33' : '#e6a700'; g.beginPath(); g.arc(0, 0, p.r, 0, 7); g.fill(); g.strokeStyle = '#a87500'; g.lineWidth = 1.6; g.stroke(); g.fillStyle = '#fff3c4'; g.beginPath(); g.arc(-p.r * .3, -p.r * .3, p.r * .28, 0, 7); g.fill(); }
      else if (p.k === 'gem') { p.vy += .16; p.x += p.vx; p.y += p.vy; p.rot += p.vr; p.tw += .2; if (p.y > H - 26 && p.vy > 0 && p.b < 2) { p.vy *= -.42; p.b++; }
        g.globalAlpha = fade; g.translate(p.x, p.y); g.rotate(p.rot); const r = p.r; g.shadowColor = p.col[0]; g.shadowBlur = 10;
        g.fillStyle = p.col[0]; g.beginPath(); g.moveTo(-r, -r * .3); g.lineTo(-r * .55, -r * .8); g.lineTo(r * .55, -r * .8); g.lineTo(r, -r * .3); g.lineTo(0, r); g.closePath(); g.fill();
        g.shadowBlur = 0; g.fillStyle = p.col[1]; g.globalAlpha = fade * .85; g.beginPath(); g.moveTo(-r * .55, -r * .8); g.lineTo(r * .55, -r * .8); g.lineTo(r * .3, -r * .3); g.lineTo(-r * .3, -r * .3); g.closePath(); g.fill();
        g.globalAlpha = fade * .35; g.beginPath(); g.moveTo(-r * .3, -r * .3); g.lineTo(0, r); g.lineTo(-r, -r * .3); g.closePath(); g.fill();
        if (Math.sin(p.tw) > .85) { g.globalAlpha = fade; g.fillStyle = '#fff'; g.translate(r * .35, -r * .55); star(r * .45, .25); } }
      else if (p.k === 'flake') { p.sw += .03; p.x += Math.sin(p.sw) * .7; p.y += p.vy; p.rot += p.vr; g.globalAlpha = fade * .95; g.translate(p.x, p.y); g.rotate(p.rot); g.strokeStyle = '#fff'; g.lineWidth = 1.4; g.lineCap = 'round'; g.shadowColor = '#cfe8ff'; g.shadowBlur = 6;
        for (let j = 0; j < 6; j++) { g.rotate(Math.PI / 3); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -p.r); g.moveTo(0, -p.r * .55); g.lineTo(p.r * .28, -p.r * .78); g.moveTo(0, -p.r * .55); g.lineTo(-p.r * .28, -p.r * .78); g.stroke(); } }
      else if (p.k === 'petal') { p.fl += .08; p.x += p.vx + Math.sin(p.fl) * .8; p.y += p.vy; p.rot += p.vr; g.globalAlpha = fade; g.translate(p.x, p.y); g.rotate(p.rot); g.scale(1, Math.abs(Math.sin(p.fl)) * .7 + .3); g.fillStyle = p.col;
        g.beginPath(); g.moveTo(0, -p.r); g.bezierCurveTo(p.r * .9, -p.r * .6, p.r * .6, p.r * .7, 0, p.r); g.bezierCurveTo(-p.r * .6, p.r * .7, -p.r * .9, -p.r * .6, 0, -p.r); g.fill(); }
      else if (p.k === 'rain') { p.x += p.vx; p.y += p.vy; if (p.y > H) { p.y = R(-60, 0); p.x = R(0, W * 1.1); } g.globalAlpha = .45 * fade; g.strokeStyle = '#bfdbfe'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x + p.vx * 1.2, p.y + p.l); g.stroke(); }
      else if (p.k === 'orb') { const tt = el / 1000, ang = p.arm * 2.094 + p.a0 * 6 + tt * 2.4 * p.sp, rad = p.r0 + tt * 95 * p.sp + p.a0 * 60; g.globalAlpha = fade * .9; g.fillStyle = p.col; g.shadowColor = p.col; g.shadowBlur = 10; g.beginPath(); g.arc(W / 2 + Math.cos(ang) * rad, H * .42 + Math.sin(ang) * rad * .55, p.s, 0, 7); g.fill(); }
      else if (p.k === 'met') { p.x += p.vx; p.y += p.vy; g.globalAlpha = fade; const gr = g.createLinearGradient(p.x, p.y, p.x - p.vx * 9, p.y - p.vy * 9); gr.addColorStop(0, p.col); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.strokeStyle = gr; g.lineWidth = p.r * 1.3; g.lineCap = 'round'; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * 9, p.y - p.vy * 9); g.stroke(); g.fillStyle = '#fff'; g.shadowColor = p.col; g.shadowBlur = 18; g.beginPath(); g.arc(p.x, p.y, p.r, 0, 7); g.fill(); }
      else if (p.k === 'feather') { p.sw += .04; p.x += Math.sin(p.sw) * 1.1; p.y += p.vy; g.globalAlpha = fade * .9; g.translate(p.x, p.y); g.rotate(p.rot + Math.sin(p.sw) * .5); g.fillStyle = '#fff8e1'; g.shadowColor = '#ffd54a'; g.shadowBlur = 14; g.beginPath(); g.ellipse(0, 0, p.r * .38, p.r, 0, 0, 7); g.fill(); g.strokeStyle = '#e6c25a'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, -p.r); g.lineTo(0, p.r * 1.3); g.stroke(); }
      g.restore();
    }
    g.globalCompositeOperation = 'source-over'; if (extra) { g.save(); extra(el, k); g.restore(); }
    if (k < 1) requestAnimationFrame(f); else c.remove();
  })(t0);
}
/* Petit texte qui s'envole quand on coche une série : +XP (mode jeu) ou le volume (classique) */
/* Effet visuel au moment de cocher une série (cosmétique à débloquer dans la Guilde) */
function setFx(b, pr, force) {
  const fx = force !== undefined ? force : typeof myCos === 'function' ? myCos('fx') : ''; if (!fx && !pr) return;
  const P = {gm: ['#ffd54a', '#b26bff', '#ffffff', '#ff4d6d'], starfall: ['#fde68a', '#ffffff', '#facc15', '#c4b5fd'], spark: ['#ffffff', '#fff3c4', 'var(--accent)'], bolt: ['#fff176', '#ffffff', '#4fc3f7'], fire: ['#ff3d00', '#ff9100', '#ffd54f'], gold: ['#ffd54a', '#ffb300', '#fff3c4'], cosmic: ['#b388ff', '#4cc9f0', '#ff6fae', '#ffffff'],
    frost: ['#e0f7ff', '#7dd3fc', '#ffffff'], leaf: ['#4ade80', '#a3e635', '#166534'], blood: ['#ef4444', '#7f1d1d', '#fca5a5'], shadow: ['#6d28d9', '#1a1030', '#a78bfa'], prism: ['#ff5a5f', '#ffcc33', '#3ee6b0', '#4cc9f0', '#b388ff'], holy: ['#ffffff', '#fff3c4', '#ffd54a'], void: ['#000000', '#7c3aed', '#22d3ee'], supernova: ['#ffffff', '#c4b5fd', '#60a5fa', '#f0abfc', '#fde68a'], dragon: ['#ff3d00', '#ff9100', '#ffd54f', '#b91c1c']}[fx] || ['#f5c542', '#ffffff'];
  const r = b.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, n = ['supernova', 'dragon', 'gm'].includes(fx) ? 46 : ['cosmic', 'prism', 'void', 'holy'].includes(fx) ? 30 : 22;
  { const gl = document.createElement('div'), c0 = P[0]; gl.className = 'fxglow'; gl.style.cssText = `left:${cx}px;top:${cy}px;--gc:${c0}`; document.body.appendChild(gl); setTimeout(() => gl.remove(), 700);
    if (!['bolt', 'cosmic', 'holy', 'void', 'dragon', 'starfall', 'supernova', 'gm'].includes(fx)) { const ring = document.createElement('div'); ring.className = 'fxring'; ring.style.cssText = `left:${cx}px;top:${cy}px;border-color:${c0};box-shadow:0 0 14px ${c0}`; document.body.appendChild(ring); setTimeout(() => ring.remove(), 600); } }
  if (fx === 'supernova') [0, 120].forEach(dl => setTimeout(() => { const ring = document.createElement('div'); ring.className = 'fxring fx-supernova'; ring.style.left = cx + 'px'; ring.style.top = cy + 'px'; document.body.appendChild(ring); setTimeout(() => ring.remove(), 800); }, dl));
  if (fx === 'bolt') { const z = document.createElement('div'); z.className = 'fxbolt'; z.style.left = cx + 'px'; z.style.top = cy + 'px'; document.body.appendChild(z); setTimeout(() => z.remove(), 450); }
  if (fx === 'frost') { const z = document.createElement('div'); z.className = 'fxfrost'; z.style.left = cx + 'px'; z.style.top = cy + 'px'; document.body.appendChild(z); setTimeout(() => z.remove(), 1100); }
  if (fx === 'starfall') { for (let k = 0; k < 7; k++) { const z = document.createElement('i'); z.className = 'fxp star fxsf'; z.style.cssText = `left:${cx + (Math.random() - .5) * 90}px;top:${cy - 70 - Math.random() * 30}px;background:#fde68a;color:#fde68a;--dx:${(Math.random() - .5) * 20}px;--dy:${70 + Math.random() * 30}px;animation-duration:${.6 + Math.random() * .4}s;animation-delay:${k * 40}ms`; document.body.appendChild(z); setTimeout(() => z.remove(), 1300); } }
  if (fx === 'gm') [0, 150].forEach(dl => setTimeout(() => { const ring = document.createElement('div'); ring.className = 'fxring fx-gm'; ring.style.left = cx + 'px'; ring.style.top = cy + 'px'; document.body.appendChild(ring); setTimeout(() => ring.remove(), 800); }, dl));
  if (['bolt', 'cosmic', 'holy', 'void', 'dragon', 'starfall'].includes(fx)) { const ring = document.createElement('div'); ring.className = 'fxring fx-' + fx; ring.style.left = cx + 'px'; ring.style.top = cy + 'px'; document.body.appendChild(ring); setTimeout(() => ring.remove(), 600); }
  for (let i = 0; i < n; i++) {
    const d = document.createElement('i'), a = (i / n) * 6.28 + Math.random() * .4, dist = (fx === 'supernova' ? 60 : 42) + Math.random() * (fx === 'supernova' ? 80 : 56), fall = fx === 'frost', up = fx === 'fire' || fx === 'holy' || fx === 'shadow' || fx === 'dragon';
    d.className = 'fxp' + (['gold', 'cosmic', 'frost', 'prism', 'holy', 'supernova', 'starfall', 'gm'].includes(fx) ? ' star' : fx === 'leaf' ? ' leaf' : '');
    d.style.cssText = `left:${cx}px;top:${cy}px;background:${P[i % P.length]};color:${P[i % P.length]};--dx:${(Math.cos(a) * dist * (up ? .5 : 1)).toFixed(1)}px;--dy:${(up ? -(20 + Math.random() * 40) : fall ? 18 + Math.random() * 40 : Math.sin(a) * dist).toFixed(1)}px;animation-duration:${(fall ? 1.1 : fx === 'bolt' ? .38 : fx === 'fire' ? .8 : .6) + Math.random() * .25}s`;
    document.body.appendChild(d); setTimeout(() => d.remove(), 1100);
  }
}
/* Le compagnon pendant la séance : il réagit à tes séries (parfois) et à tes records (toujours) */
/* Voix des compagnons : chaque espèce parle à sa façon (repos, série, record, début, retour après une pause, nuit, matin) */
const COMP_VOICE = {"lutin": {"gen": [["J'ai trouvé un bouton. Il est à toi maintenant.", "I found a button. It's yours now."], ["Personne ne monte jamais au grenier. Sauf toi.", "Nobody ever comes up to the attic. Except you."], ["Chaque objet perdu a une histoire.", "Every lost thing has a story."]], "set": [["Encore une ! Je compte avec mes poussières.", "One more! I'm counting with my dust specks."], ["Tu soulèves, je range.", "You lift, I tidy."]], "pr": [["Un record ! Je le garde dans mon sac.", "A record! I'm keeping it in my bag."]], "night": [["La lune passe par ma petite fenêtre.", "The moon comes in through my little window."]], "morn": [["Bonjour… j'ai dormi dans une vieille chaussette.", "Morning… I slept in an old sock."]]}, "fantome": {"gen": [["Tu t'entraînes à cette heure-ci, toi aussi?", "You train at this hour too?"], ["Ma lanterne brille mieux quand tu forces.", "My lantern glows brighter when you push."], ["Je ne pèse rien. Toi, si. Continue.", "I weigh nothing. You do. Keep going."], ["Merci de m'avoir ramené. Je ne me perdrai plus.", "Thanks for bringing me back. I won't get lost again."]], "set": [["Pfff… des étincelles! Euh… bravo.", "Fzzt… sparks! Uh… nice."], ["Encore une, je compte dans le noir.", "One more, I'm counting in the dark."], ["Ça, ça rallume les braises.", "Now that rekindles the embers."]], "pr": [["Record! Ma flamme a doublé!", "Record! My flame just doubled!"], ["Même mes filaments applaudissent.", "Even my tendrils are clapping."]], "night": [["La nuit, c'est chez moi. Bienvenue.", "Night is my home. Welcome."]], "morn": [["Le soleil… je vais me cacher dans ta poche.", "The sun… I'll hide in your pocket."]]}, "parasite": {"gen": [["Je ne mange presque plus d'XP. Presque.", "I barely eat XP anymore. Barely."], ["Tes muscles sentent bon. Je dis ça comme ça.", "Your muscles smell nice. Just saying."], ["Merci de m'avoir fait éclore. Je n'oublie pas.", "Thanks for hatching me. I don't forget."], ["Je m'accroche. C'est ce que je fais de mieux.", "I hang on. It's what I do best."]], "set": [["Miam. Euh… bravo.", "Yum. Uh… well done."], ["Encore une. Pour moi.", "One more. For me."], ["Ça, c'est nourrissant.", "Now that's nourishing."]], "pr": [["Ce record… je peux goûter?", "That record… can I taste it?"], ["Je grandis rien qu'à te regarder.", "I grow just watching you."]], "back": [["Tu m'as manqué. Ton XP aussi.", "Missed you. Your XP too."]], "night": [["La nuit, je brille un peu. C'est normal.", "At night I glow a little. That's normal."]]}, "panda": {"gen": [["J'ai compté. Enfin, jusqu'à cinq.", "I counted. Well, up to five."], ["Ta barre fume. C'est normal?", "Your bar's smoking. Is that normal?"], ["Encore une et je te prête ma pince.", "One more and I'll lend you my tongs."], ["J'ai léché la poignée. Pour la chance.", "I licked the handle. For luck."], ["On fait la sieste après? Promis?", "Nap after this? Promise?"], ["Je garde ta gourde au chaud. Trop chaud, peut-être.", "I'm keeping your water warm. Too warm, maybe."]], "set": [["Propre!", "Clean!"], ["Ça chauffe!", "Heating up!"], ["Une de plus, une!", "One more, just one!"], ["Un… deux… beaucoup!", "One… two… lots!"], ["Chaud devant!", "Hot stuff coming through!"]], "pr": [["RECORD! Je peux mettre le feu à quelque chose?", "RECORD! Can I set something on fire?"], ["Je le savais! Bon, j'espérais. Mais je le savais!", "I knew it! Well, I hoped. But I knew it!"], ["Ma cheminée fume. De fierté.", "My chimney's smoking. Out of pride."]], "start": [["Première série! Je m'échauffe aussi. Littéralement.", "First set! I'm warming up too. Literally."]], "back": [["Tu étais où? J'ai gardé ta place au chaud.", "Where've you been? I kept your spot warm."]], "night": [["Il fait nuit. Les braises brillent mieux, la nuit.", "It's dark out. Embers glow better at night."]], "morn": [["Trop tôt. Mes flammes dorment encore. Les tiennes, non.", "Too early. My flames are still asleep. Yours aren't."]]}, "rhino": {"gen": [["Pousse.", "Push."], ["Lourd. Bien.", "Heavy. Good."], ["Tu recules? Moi non plus.", "Backing off? Me neither."], ["Le sol tient. Toi aussi.", "The ground holds. So do you."], ["Bois. Ensuite, on charge.", "Drink. Then we charge."], ["Pas de discours. La prochaine.", "No speeches. Next one."]], "set": [["Encore.", "Again."], ["Solide.", "Solid."], ["Ça, c'est du poids.", "Now that's weight."], ["Pas mal. Continue.", "Not bad. Keep going."], ["Hm. Bien.", "Hm. Good."]], "pr": [["Hm. …Bien. Très bien.", "Hm. …Good. Very good."], ["Record. Je cogne ma coquille pour fêter.", "Record. I'll bang my shell to celebrate."], ["Plus lourd qu'hier. Comme moi.", "Heavier than yesterday. Like me."]], "start": [["Échauffe. Puis on frappe.", "Warm up. Then we hit."]], "back": [["Te revoilà. On ne parle pas de la pause.", "You're back. We don't talk about the break."]], "night": [["Nuit. Personne. Parfait.", "Night. Nobody around. Perfect."]], "morn": [["Tôt. Le fer est froid. Réchauffe-le.", "Early. The iron's cold. Warm it up."]]}, "renard": {"gen": [["Je t'ai vu tricher sur la dernière. Je dirai rien.", "Saw you cheat that last rep. My lips are sealed."], ["Repos fini dans dix… je mens, trente.", "Rest's over in ten… kidding, thirty."], ["Quelqu'un te regarde. Fais comme si c'était facile.", "Someone's watching. Act like it's easy."], ["J'ai caché une rep dans ta poche. Cherche.", "I hid a rep in your pocket. Go find it."], ["Une luciole a fait trois séries pendant ton repos. Je dis ça.", "A firefly did three sets during your rest. Just saying."], ["Respire. Les follets ne sont jamais pressés. Sauf quand oui.", "Breathe. Wisps never rush. Except when they do."]], "set": [["Malin.", "Smooth."], ["Pas mal, pour un humain.", "Not bad, for a human."], ["Vite fait, bien fait.", "Quick and clean."], ["Hop!", "Hop!"], ["Je l'ai vue, celle-là.", "Saw that one."]], "pr": [["Record! Je savais que tu en cachais un.", "Record! Knew you were hiding one."], ["Je le note. À l'encre, pas au crayon.", "Writing that down. In ink."], ["Joli coup. Même moi, je suis impressionné. Presque.", "Nice one. Even I'm impressed. Almost."]], "start": [["On commence doucement. Personne n'a besoin de le savoir.", "We start easy. Nobody needs to know."]], "back": [["Tiens, un revenant. J'ai gardé ta piste au chaud.", "Well, look who's back. I kept your trail warm."]], "night": [["La nuit, c'est l'heure des follets. Bienvenue.", "Night's wisp time. Welcome."]], "morn": [["Tôt, hein? Le brouillard dort encore. Parfait.", "Early, huh? The fog's still asleep. Perfect."]]}, "_": {"gen": [["Je suis là. Continue.", "Right here. Keep going."], ["Tu respires? Bien.", "Breathing? Good."], ["Je garde ta place.", "I'm keeping your spot."], ["Encore une, puis on verra.", "One more, then we'll see."]], "set": [["Propre!", "Clean!"], ["Encore!", "Again!"], ["Bien joué.", "Nice one."]], "pr": [["NOUVEAU RECORD! Je le savais!", "NEW RECORD! I knew it!"], ["Personne ne t'arrête aujourd'hui!", "Nobody stops you today!"]]}};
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
