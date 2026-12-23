/* ===================== Séance du jour générée selon la récupération ===================== */
var GEN_POOL = ['Développé couché', 'Développé incliné haltères', 'Développé militaire haltères', 'Dips', 'Élévations latérales', 'Extension triceps poulie', 'Tirage vertical', 'Rowing barre', 'Rowing poulie assis', 'Oiseau (deltoïde arrière)', 'Curl haltères', 'Curl marteau', 'Squat', 'Presse à cuisses', 'Soulevé de terre roumain', 'Fentes bulgares', 'Leg curl', 'Leg extension', 'Hip thrust', 'Mollets debout'];
var genSt = {min: 45, seed: 0, list: []};
function genBuild() {
  const rcv = recovery(), now = Date.now(), sets7 = {}, known = {}, cnt = {};
  S.history.forEach(h => { const age = (now - new Date(h.date)) / 864e5; if (age > 90) return;
    h.exercises.forEach(e => { const L = libEntry(e.name), n = work(e.sets).length; if (!L || !n) return; cnt[e.name] = (cnt[e.name] || 0) + 1; known[e.name] = known[e.name] || null;
      if (age <= 7) { L.p.forEach(m => sets7[m] = (sets7[m] || 0) + n); L.s.forEach(m => sets7[m] = (sets7[m] || 0) + n * .5); } }); });
  S.routines.forEach(r => r.exercises.forEach(e => { if (libEntry(e.name)) known[e.name] = e; }));
  let pool = Object.keys(known);
  if (pool.length < 10) { const X = n => { if (!isEN()) return n; const en = EXN_EN[n] || n, L = libEntry(n); if (L && en !== n) { S.links = S.links || {}; S.links[norm(en)] = L.id; } return en; };
    GEN_POOL.forEach(n => { const nm = X(n); if (libEntry(nm) && !pool.some(k => libId(k) === libId(nm))) { pool.push(nm); known[nm] = null; } }); }
  const tiredOf = (m, name, L) => m === 'delts' ? Math.max(0, ...musKeys(name, L, [m]).map(k => recOf(k, rcv))) : recOf(m, rcv);
  const score = (m, name, L) => { const f = tiredOf(m, name, L); return f > .35 ? -1 : (1 - f) * (1 - f) * (.6 + 1 / (1 + (sets7[m] || 0) / 5)); };
  let rsc = null; try { const q = recScore(); rsc = q ? q.sc : null; } catch (e) {}
  genSt.light = !!genSt.lightAsk || (rsc != null && rsc < 50);
  const n = Math.max(3, (genSt.min <= 30 ? 4 : genSt.min <= 45 ? 5 : genSt.min <= 60 ? 6 : 8) - (genSt.light ? 1 : 0)), lv = expLv(), nSets = Math.max(2, (lv === 'beg' ? 2 : 3) - (genSt.light ? 1 : 0)), cov = {}, picks = [];
  const rnd = k => { const x = Math.sin((genSt.seed + 1) * 9973 + k * 131) * 43758.5453; return x - Math.floor(x); };
  const R = genSt.light ? ['10-12', '12-15', '12-15'] : ({force: ['3-6', '6-10', '8-12'], fat: ['8-12', '12-15', '15-20'], muscle: ['6-10', '8-12', '10-15']})[S.settings.obj] || ['6-10', '8-12', '10-15'];
  for (let i = 0; i < n; i++) {
    let best = null, bv = 0;
    pool.forEach((name, k) => { if (picks.some(x => x.name === name || libId(x.name) === libId(name))) return; const L = libEntry(name); if (!L || !L.p.length) return;
      if (isCardio(known[name] || {name}) || L.p.some(m => /^cardio/i.test(m)) || /^cardio/i.test(L.cat || L.c || '')) return; /* 12.17.1 : pas de marche ni de vélo en 3 × 10-15 */
      if (L.p.some(m => score(m, name, L) < 0) || L.s.some(m => tiredOf(m, name, L) > .5)) return;
      if (hurtOf(name).some(h => h.lv >= 2)) return; // zone en douleur ou blessée
      let v = L.p.reduce((a, m) => a + score(m, name, L) * Math.pow(.3, cov[m] || 0), 0) / Math.sqrt(L.p.length) + L.s.reduce((a, m) => a + Math.max(0, score(m, name, L)) * .2 * Math.pow(.3, cov[m] || 0), 0);
      const comp = L.p.length + L.s.length >= 3 || (L.p.includes('delts') && L.s.includes('triceps')); if (comp && i < 3) v *= 1.25;
      v *= 1 + Math.min(.25, (cnt[name] || 0) * .03) + (genSt.seed ? rnd(k) * 1.3 : 0);
      if (v > bv) { bv = v; best = {name, L, comp}; } });
    if (!best) break;
    best.L.p.forEach(m => cov[m] = (cov[m] || 0) + 1); best.L.s.forEach(m => cov[m] = (cov[m] || 0) + .4); picks.push(best);
  }
  picks.sort((a, b) => (b.comp ? 1 : 0) - (a.comp ? 1 : 0));
  genSt.list = picks.map((x, i) => { const src = known[x.name]; const e = src ? {...src, ss: undefined} : ex(x.name, x.comp && lv === 'adv' ? 4 : nSets, x.comp ? (i === 0 ? R[0] : R[1]) : R[2]);
    if (genSt.light) { e.sets = Math.max(2, (+e.sets || 3) - 1); e.reps = x.comp ? R[1] : R[2]; delete e.sl; delete e.fplan; e.note = T('Séance légère : garde 3 reps en réserve', 'Light session: keep 3 reps in reserve'); }
    return {e, mus: x.L.p}; });
  genSt.tired = [...Object.keys(rcv.f).filter(m => m !== 'delts'), ...Object.keys(rcv.heads).map(h => 'delts:' + h)].filter(k => recOf(k, rcv) > .35);
}
function openGen(keep) {
  if (!keep) genSt.seed = 0; genBuild(); closeAll();
  const L = genSt.list, seg = [30, 45, 60, 90].map(m => `<button class="${genSt.min === m ? 'on' : ''}" data-act="gen-min" data-m="${m}">${m} min</button>`).join('');
  modal(`${shHead(`${ic('spark', 20)} ${T('Séance générée', 'Generated workout')}`)}
    <p class="muted small" style="margin:0 0 10px">${T('Choisie pour toi selon tes muscles reposés et ce que tu as moins travaillé cette semaine.', 'Picked for you from your rested muscles and what you trained less this week.')}${genSt.light ? ' <b style="color:#f5c542">' + T('Version légère : moins de séries, charges plus légères, sans aller à l\'échec.', 'Light version: fewer sets, lighter weights, no training to failure.') + '</b>' : ''}</p>
    <div class="seg" style="margin-bottom:10px">${seg}</div>
    ${L.length ? L.map(x => `<div class="row between" style="padding:8px 0;border-bottom:1px solid var(--line);gap:8px"><span style="min-width:0"><b>${esc(x.e.name)}</b><br><span class="muted small">${x.mus.map(musN).join(', ')}</span></span><span class="muted small" style="white-space:nowrap">${x.e.sets} × ${esc(String(x.e.reps || ''))}</span></div>`).join('') : `<p class="center muted" style="margin:18px 0">${T('Tous tes muscles sont encore fatigués. Une journée de repos ou des étirements seraient mieux aujourd\'hui.', 'All your muscles are still tired. A rest day or some stretching would be better today.')}</p>`}
    ${hurtOn() ? `<p class="muted small" style="margin:10px 0 0">${ic('alert', 13)} ${T('Adaptée à tes douleurs', 'Adapted to your pain')}${CLN()} ${esc(HURT_Z.filter(([z]) => +hurtMap()[z] >= 2).map(([z]) => hurtZN(z)).join(', ') || T('gênes légères seulement', 'mild discomfort only'))}</p>` : ''}
    ${genSt.tired.length && L.length ? `<p class="muted small" style="margin:10px 0 0">${T('Laissés au repos', 'Left to rest')}${CLN()} ${genSt.tired.map(musTN).join(', ')}</p>` : ''}
    ${L.length ? `<button class="btn primary block" data-act="gen-go" style="margin-top:12px">${T('Démarrer cette séance', 'Start this workout')}</button><button class="btn block" data-act="gen-other" style="margin-top:8px">${T('Autre proposition', 'Another suggestion')}</button>` : ''}`, {id: 'gensheet'});
}
function genStart() {
  if (!genSt.list.length) return;
  if (S.active && !ask(T('Une séance est déjà en cours. La remplacer?', 'A workout is already in progress. Replace it?'))) { closeAll(); openWorkout(); return; }
  S.active = {routineId: null, routineName: T('Séance générée', 'Generated workout'), start: new Date().toISOString(),
    exercises: genSt.list.map(({e}) => { const sets = mkSetsFromRoutine(e, lastFor(e.name)); return {name: e.name, orig: e.name, n0: sets.length, n0w: sets.filter(s => s.t !== 'W').length, rest: e.rest, note: '', target: {...e}, sets}; })};
  ggInject(S.active); save(); closeAll(); openWorkout();
}
/* S'entraîner avec un ami : sa séance (exercices, nombre de séries, reps), avec MES poids (ma dernière fois sur chaque exercice) */
/* « Faire cette séance » : la démarrer tout de suite, ou la garder comme routine pour plus tard */
function frSessOf(c, sid) { const d = frData[c] && frData[c].d, s = d && Array.isArray(d.s) ? d.s.find(y => y && y.id === sid) : null; return s ? {d, s} : null; }
function frTrainAsk(c, sid) {
  const x = frSessOf(c, sid); if (!x) return; const ex = (x.s.ex || []).filter(e => e && e.n), fs = folders(), def = T('De mes amis', 'From friends');
  modal(`<div class="row between"><h2 style="margin:0">${esc(x.s.n || T('Séance', 'Workout'))}</h2><button class="btn sm" data-act="close">✕</button></div>
    <p class="small muted" style="margin:4px 0 12px">${T(`Séance de ${esc(x.d.name || '?')} · ${ex.length} exercice${ex.length > 1 ? 's' : ''}. Les séries et les fourchettes de reps viennent de sa séance, les poids de tes dernières fois.`, `${esc(x.d.name || '?')}'s workout · ${ex.length} exercise${ex.length > 1 ? 's' : ''}. Sets and rep ranges come from their workout, weights from your last times.`)}</p>
    <button class="btn primary block" data-act="fr-train-go" data-c="${esc(c)}" data-s="${esc(sid)}">${ic('play', 18)} ${T('Démarrer maintenant', 'Start now')}</button>
    <div class="sep" style="margin:14px 0 10px;border-top:1px solid var(--line)"></div>
    <label>${T('Ou l\'enregistrer comme routine', 'Or save it as a routine')}</label>
    <input id="ftn" value="${esc(T(`${x.s.n || 'Séance'} (${x.d.name || '?'})`, `${x.s.n || 'Workout'} (${x.d.name || '?'})`).slice(0, 80))}">
    <select id="ftf" style="margin-top:8px">${[...new Set([def, ...fs])].map(f => `<option${f === def ? ' selected' : ''}>${esc(f)}</option>`).join('')}</select>
    <button class="btn block" style="margin-top:10px" data-act="fr-train-save" data-c="${esc(c)}" data-s="${esc(sid)}">${ic('save', 18)} ${T('Enregistrer la routine', 'Save the routine')}</button>`);
}
function frTrainSave(c, sid) {
  const x = frSessOf(c, sid); if (!x) return; const ex = (x.s.ex || []).filter(e => e && e.n).slice(0, 25); if (!ex.length) return;
  const f = (($('#ftf') || {}).value || T('De mes amis', 'From friends')).trim(); let n = (($('#ftn') || {}).value || '').trim().slice(0, 80) || x.s.n || T('Séance', 'Workout');
  if (!folders().includes(f)) { S.folders = S.folders || []; S.folders.push(f); }
  const taken = new Set(S.routines.filter(r => inFolder(r, f)).map(r => norm(r.name))), base = n; let k = 2; while (taken.has(norm(n))) n = `${base} (${k++})`;
  S.routines.push({id: uid(), name: n, folder: f, from: x.d.name || '', exercises: ex.map(e => ({name: e.n, sets: Math.max(1, Math.min(10, +e.ns || 3)), reps: e.k === 'c' ? '' : sRg(e.rg) || String(Math.max(1, Math.round(+e.r || 10))), weight: '', note: e.k === 'c' && e.r ? T(`${Math.round(+e.r)} min`, `${Math.round(+e.r)} min`) : ''}))});
  S.settings.folded = S.settings.folded || {}; delete S.settings.folded[f];
  save(); closeAll(); render(); toast(T(`Routine « ${n} » enregistrée dans ${f}`, `Routine “${n}” saved in ${f}`));
}
function frTrainFrom(name, ex, who) {
  ex = (Array.isArray(ex) ? ex : []).filter(e => e && e.n).slice(0, 25); if (!ex.length) { toast(T('Rien à copier dans cette séance', 'Nothing to copy in this workout')); return; }
  if (S.active && !ask(T('Une séance est déjà en cours. La remplacer?', 'A workout is already in progress. Replace it?'))) { openWorkout(); return; }
  let mine = 0;
  S.active = {routineId: null, routineName: T(`${name} avec ${who}`, `${name} with ${who}`).slice(0, 80), start: new Date().toISOString(), with: who,
    exercises: ex.map(e => { const last = lastFor(e.n); if (last) mine++; const card = e.k === 'c';
      const tgt = {name: e.n, sets: Math.max(1, Math.min(10, +e.ns || 3)), reps: card ? '' : sRg(e.rg) || String(Math.max(1, Math.round(+e.r || 10)))};
      const sets = card ? [{w: '', r: '', ph: String(Math.round(+e.r || 20)), u: 'c', done: false}] : mkSetsFromRoutine(tgt, last);
      return {name: e.n, orig: e.n, n0: sets.length, n0w: sets.length, note: '', target: tgt, sets}; })};
  ggInject(S.active); save(); closeAll(); openWorkout(); try { frQueue(false); } catch (e) {}
  toast(T(`Séance de ${who} copiée : ${mine} exercice${mine > 1 ? 's' : ''} avec tes poids${ex.length - mine ? `, ${ex.length - mine} nouveau${ex.length - mine > 1 ? 'x' : ''} pour toi` : ''}`, `${who}'s workout copied: ${mine} exercise${mine > 1 ? 's' : ''} with your weights${ex.length - mine ? `, ${ex.length - mine} new to you` : ''}`));
}
function startEmpty() {
  if (S.active && !ask('Une séance est déjà en cours. La remplacer?')) { openWorkout(); return; }
  S.active = {routineId: null, routineName: 'Entraînement libre', start: new Date().toISOString(), exercises: []};
  ggInject(S.active); save(); openWorkout(); setTimeout(mentorSay, 1200); ghostNight();
  setTimeout(() => openPicker({title: 'Ajouter un exercice', cb: addExercise}), 150);
}
/* 12.289.0 : une séance terminée n'est jamais perdue ni comptée deux fois. Si une récompense ou un calcul plante après l'enregistrement,
   la séance est quand même gardée, fermée et sauvegardée ; l'erreur part dans les rapports de bugs. */
function finishWorkout() {
  const a = S.active, id = a && a.syncId;
  try { finishWorkout0(); }
  catch (e) {
    const saved = a && S.history.some(h => h.date === a.start && (!id || h.id === id)); if (!saved) throw e;
    console.warn('fin de séance', e); focusOn = false; S.active = null; RC = {}; DV++;
    try { save(); } catch (x) {} saveLocalNow(); try { stopTimer(); clearNotif(); } catch (x) {} setRoot('profile'); render();
    modal(`<h2>${T('Séance enregistrée', 'Workout saved')}</h2><p class="small">${T('Le bilan n’a pas pu s’afficher, mais ta séance est bien gardée.', 'The summary couldn’t be shown, but your workout is safely saved.')}</p><button class="btn primary block" data-act="close">OK</button>`);
  }
}
/* Fin réelle d'une séance : si « Terminer » a été oublié (dernière série cochée il y a plus de 90 min), la séance finit 5 min après cette série, pas maintenant */
function woEnd(a) {
  if (+a.endAt) return +a.endAt; const last = Math.max(0, ...a.exercises.flatMap(e => e.sets.map(s => s.done ? +s.ta || 0 : 0)));
  return last > +new Date(a.start) && Date.now() - last > 90 * 60e3 ? last + 5 * 60e3 : Date.now();
}
function finishWorkout0() {
  const a = S.active; if (!a) return;
  if (a.exercises.some(e => e.sets.some(s => (s.done || +s.r > 0) && s.w && !Number.isFinite(+s.w)))) {
    toast(T('Corrige la charge invalide avant de terminer la séance.', 'Correct the invalid weight before finishing the workout.'));
    return;
  }
  /* Une série compte si elle est cochée ou si ses répétitions sont saisies (le nombre grisé n'est qu'une suggestion, s.ph).
     Une seule question : rien de rempli = abandonner ; sinon, des séries non cochées = terminer quand même. */
  const kept = s => s.done || (s.r !== '' && +s.r > 0);
  const filled = a.exercises.reduce((n, e) => n + e.sets.filter(kept).length, 0);
  if (!filled) {
    if (ask(T('Aucune série remplie : ni cochée, ni avec des répétitions saisies. Abandonner la séance? Elle ne sera pas enregistrée.', 'No set filled in: none checked, none with reps entered. Discard the workout? It will not be saved.'))) { S.active = null; save(); stopTimer(); setRoot('train'); render(); }
    return;
  }
  const unKept = a.exercises.reduce((n, e) => n + e.sets.filter(s => !s.done && kept(s)).length, 0), unEmpty = a.exercises.reduce((n, e) => n + e.sets.filter(s => !kept(s)).length, 0);
  if (unKept + unEmpty && !ask(T(`${unKept + unEmpty} série${unKept + unEmpty > 1 ? 's ne sont pas cochées' : " n'est pas cochée"} : ${unKept} remplie${unKept > 1 ? 's' : ''} (gardée${unKept > 1 ? 's' : ''}), ${unEmpty} vide${unEmpty > 1 ? 's' : ''} (ignorée${unEmpty > 1 ? 's' : ''}). Terminer quand même?`,
    `${unKept + unEmpty} set${unKept + unEmpty > 1 ? 's are' : ' is'} not checked: ${unKept} filled in (kept), ${unEmpty} empty (ignored). Finish anyway?`))) return;
  sw = null;
  const prevH = [...S.history].reverse().find(x => (a.routineId && x.routineId === a.routineId) || norm(x.routineName) === norm(a.routineName));
  const exercises = a.exercises.map(e => {
    const tm = isTimed(e);
    const o = {name: e.name, sets: e.sets.filter(s => s.done || (s.r !== '' && +s.r > 0)).map(s => {
      const x = {w: s.w === '' ? '' : +s.w, r: +s.r || +s.ph || 0};
      if (s.t) x.t = s.t; if (s.n) x.n = s.n; if (s.bs) x.bs = 1; if (s.rir != null && s.rir !== '') x.rir = +s.rir; if (+s.rpe) x.rpe = +s.rpe; if (tm) x.u = 's';
      if (isCardio(e)) { x.u = 'c'; x.w = ''; if (s.km !== '' && s.km != null) x.km = +s.km; if (s.inc !== '' && s.inc != null) x.inc = +s.inc; const c = cardioCalc(CARDIO_KIND(e.name), x.r, x.km, x.inc, bodyKg()); if (c) { x.kc = c.kcal; x.st = c.steps; } if (s.tk && typeof s.tk === 'object') x.tk = s.tk; /* 12.249.0 : bilan du tracé (parcours, temps par km, pouls) */ }
      return x;
    })};
    if (e.note) o.note = e.note; if (e.ss) o.ss = e.ss; if (!tm && !isCardio(e)) { const rg = rgOf(e.target); if (rg) o.rg = rg; } return o;
  }).filter(e => e.sets.length);
  if (!exercises.length) { if (ask(T('Aucune série remplie : ni cochée, ni avec des répétitions saisies. Abandonner la séance? Elle ne sera pas enregistrée.', 'No set filled in: none checked, none with reps entered. Discard the workout? It will not be saved.'))) { S.active = null; save(); stopTimer(); setRoot('train'); render(); } return; }
  const id = a.syncId || uid(), prs = [];
  const bestOf = sets => sets.reduce((b, s) => e1rm(s.w, s.r) > e1rm(b.w, b.r) ? s : b, sets[0]);
  exercises.forEach(e => {
    const ws = work(e.sets); if (!ws.length || ws.some(s => s.u === 'c')) return;
    const prevSets = S.history.flatMap(h => h.exercises.filter(x => exerciseKey(x.name) === exerciseKey(e.name)).flatMap(x => work(x.sets)));
    if (!prevSets.length) return;
    const nb = bestOf(ws), pb = bestOf(prevSets);
    const nv = e1rm(nb.w, nb.r), pv = e1rm(pb.w, pb.r);
    if (nv > 0 && pv > 0 && nv > pv) prs.push({name: e.name, from: `${DN(pb.w)}×${pb.r}`, to: `${DN(nb.w)}×${nb.r}`});
    else if (nv === 0 && pv === 0) { const nr = Math.max(...ws.map(s => +s.r)), pr = Math.max(...prevSets.map(s => +s.r)); if (nr > pr) prs.push({name: e.name, from: pr + ' reps', to: nr + ' reps'}); }
  });
  const meBefore = medalsEarned(), medBefore = meBefore.got, huBefore = hunter(meBefore);
  S.history = S.history.filter(h => h.id !== id); /* même séance déjà enregistrée : remplacée, jamais doublée */
  S.history.push({id, routineId: a.routineId, routineName: a.routineName, date: a.start, duration: Math.max(0, Math.round((woEnd(a) - new Date(a.start)) / 60000)), exercises, ...(hrSum(a.hrl) ? {hr: hrSum(a.hrl)} : {}), ...(a.wid ? {wid: a.wid} : {})}); RC = {}; DV++;
  const wasFree = !a.routineId;
  const rtR = S.routines.find(x => x.id === a.routineId), rtCh = routineChanges(a, rtR);
  window._rtUpd = rtCh.length ? {rid: a.routineId, ex: JSON.parse(JSON.stringify(a.exercises))} : null;
  const chest = GAME() ? chestRoll(id, exercises, prs.length) : null;
  const sysNew = syncSystem(); const evX2 = GAME() ? evDoubleXp(S.history[S.history.length - 1]) : 0, clsX = GAME() ? clsBonus(S.history[S.history.length - 1]) : 0, powX = GAME() ? powFinish(S.history[S.history.length - 1]) : 0, talX = GAME() ? attrFinish(S.history[S.history.length - 1]) : 0; try { if (GAME()) backFinish(S.history[S.history.length - 1]); } catch (e) {} try { spCheck(S.history[S.history.length - 1]); } catch (e) {} if (GAME()) stCheck(); if (GAME()) evCheck();
  const session = S.history.at(-1);
  try { if (GAME()) RogueUI.onWorkout(null); } catch (e) {} /* crée l'état du Donjon (Clés de départ) avant de compter */ const keys0 = (S.rogue && S.rogue.keys) || 0; if (GAME()) rogueKey(session, true); /* Donjon : 1 Clé par séance de 3 séries ou plus */
  let actR = null; try { actR = actWorkout(session, -1); } catch (e) {} /* Runelift 2.0 : matériaux, XP du familier ; 12.57.1 : affichés dans le bilan de séance */
  let welcome = ''; if (GAME() && !S.welcomeGift && S.history.length > 1) S.welcomeGift = 1; /* joueurs déjà installés : rien */ if (GAME() && !S.welcomeGift) { S.welcomeGift = 1; S.gold = goldN() + 150; matAdd('ore', 25); matAdd('wood', 10); matAdd('herb', 10); save(); welcome = T('Cadeau de bienvenue : +150 Or, 25 éclats, 10 bois, 10 herbes, de quoi bâtir ta Forge', 'Welcome gift: +150 Gold, 25 shards, 10 wood, 10 herbs, enough to build your Forge'); } /* 12.58.0 : première séance en mode jeu */
  const lootKeys = Math.max(0, ((S.rogue && S.rogue.keys) || 0) - keys0) + (actR && actR.key ? 1 : 0), lootLine = GAME() ? [actR ? matsTxt(actR.mats) : '', lootKeys ? T(`+${lootKeys} Clé${lootKeys > 1 ? 's' : ''} de Donjon`, `+${lootKeys} Dungeon Key${lootKeys > 1 ? 's' : ''}`) : '', actR && actR.fam && actR.fam.xp ? T('XP pour ton familier', 'XP for your familiar') : '', (() => { try { if (!S.guild || !S.guild.id) return ''; prcMemo = null; const g = r11Gains(wkKey(new Date())).find(x => x.t === +new Date(session.date)); const e = g ? +g.e || 0 : 0; return e ? T(`+${e} énergie de raid`, `+${e} raid energy`) : ''; } catch (e) { return ''; } })()].filter(Boolean).join(' · ') : ''; /* 12.59.0 : énergie du raid dans le butin */
  const grossGold = GAME() && S.gk?.['w' + id] == null && goldWoOk(exercises) ? GOLD.wo + GOLD.pr * Math.min(3, prs.length) : 0;
  const egg = GAME() ? eggFinish(session, grossGold) : null;
  const workoutGold = grossGold - (egg?.gold || 0);
  if (grossGold && goldAdd('w' + id, workoutGold)) {
    goldWoPaid(id);
    setTimeout(() => notice(T(`Séance terminée · +${workoutGold} Or`, `Workout complete · +${workoutGold} Gold`)), 1800);
  }
  const cpB = compOn() && GAME() ? compOf(huBefore) : null, cpBond = cpB ? compBondWorkout(S.history[S.history.length - 1], prs.length, !!sysNew.quest) : null; if (cpB && cpB.sp) compPot(id);
  const meAfter = medalsEarned(), huAfter = hunter(meAfter), medDefs = meAfter.defs, medNew = Object.keys(meAfter.got).filter(k => !medBefore[k]).map(k => medDefs.find(d => d.id === k)).filter(Boolean); let medG = 0; try { if (GAME()) medG = medGold() * GOLD2.med; } catch (e) {}
  const cpA = compOn() && GAME() ? compSync(huAfter) : null, cpEvo = cpB && cpA && cpA.sp && cpB.sp === cpA.sp && cpA.st > cpB.st, cpRdy = cpA && compReady(huAfter.p ? 100 : huAfter.lvl); window._cpEvo = cpEvo ? [cpB, cpA] : null;
  setTimeout(() => queueCloud(1500), 0); setTimeout(remindSync, 500); try { expCheck(); } catch (e) {}
  if (!GAME()) {}
  else if (huAfter.rk !== huBefore.rk) setTimeout(() => awaken(huBefore.rk, huAfter), 900);
  focusOn = false; focusKeep(); focusEx = null; foldEx = null; focusWakeSet(false);
  S.active = null; save(); saveLocalNow(); stopTimer(); clearNotif(); setRoot('profile'); render(); setTimeout(() => confetti(true), 200);
  /* 12.208.0 : le familier commente la fin : grosse séance (volume 30 % au-dessus de la moyenne des 5 dernières), cardio, ou fin normale */
  const fvM = (() => { try { const H = S.history, nh = H[H.length - 1]; if (nh.exercises.length && nh.exercises.every(isCardio)) return 'cd_end'; const prev = H.slice(-6, -1).map(sessVol).filter(v => v > 0); return prev.length >= 3 && sessVol(nh) >= 1.3 * prev.reduce((x, v) => x + v, 0) / prev.length ? 'big' : 'end'; } catch (e) { return 'end'; } })();
  const fvQ = cpBond && (cpBond.add || cpBond.gift) ? (() => { try { return FamVoice.fin(fvM, {}, {bare: 1, wait: 700}); } catch (e) { return ''; } })() : '', fvB = fvQ || !GAME() ? '' : (() => { try { return FamVoice.fin(fvM, {}, {wait: 700}); } catch (e) { return ''; } })();
  modal(`<h2>Séance enregistrée 💪</h2><span data-wfin hidden></span>
    <div class="row" style="margin:10px 0"><div class="stat"><span class="muted small">Durée</span><b>${hm(S.history[S.history.length - 1].duration)}</b></div><div class="stat"><span class="muted small">Exercices</span><b data-cnt="${exercises.length}">${exercises.length}</b></div><div class="stat"><span class="muted small">Séries</span><b data-cnt="${exercises.reduce((n, e) => n + work(e.sets).length, 0)}">${exercises.reduce((n, e) => n + work(e.sets).length, 0)}</b></div></div>
    ${cdTkLast()}
    ${prs.length ? `<div class="pr" style="margin:10px 0 4px">🏆 ${prs.length > 1 ? prs.length + ' nouveaux records' : 'Nouveau record'}!</div>${prs.map(r => `<p style="margin:4px 0">${esc(r.name)} : <span class="muted">${esc(r.from)}</span> → <b class="pr">${esc(r.to)}</b></p>`).join('')}` : ''}
    ${(() => { if (!prevH) return ''; const nh = S.history[S.history.length - 1];
      const row = (l, nv, pv, f) => { const pc = pv ? Math.round((nv - pv) / pv * 100) : null; return `<div class="row between" style="padding:5px 0"><span class="muted">${l}</span><span><b>${f(nv)}</b> ${pc == null ? '' : `<span class="small" style="color:${pc >= 0 ? 'var(--ok)' : 'var(--danger)'}">${pc >= 0 ? '▲' : '▼'} ${Math.abs(pc)} %</span>`}</span></div>`; };
      return `<div class="card" style="margin:8px 0"><b>Par rapport au ${dateFr(prevH.date)}</b>${row('Volume', sessVol(nh), sessVol(prevH), v => Math.round(v).toLocaleString(LOC()) + ' ' + U())}${row('Réps', sessReps(nh), sessReps(prevH), v => v)}${prevH.duration ? row('Durée', nh.duration, prevH.duration, v => hm(v)) : ''}</div>`; })()}
    ${GAME() ? `<div class="card lvup" style="--rc:${huAfter.col}"><div class="sysh">[ ${T('GUILDE', 'GUILD')} ]</div>
      ${huAfter.lvl > huBefore.lvl ? `<b style="font-size:18px;letter-spacing:1px">${T('NIVEAU SUPÉRIEUR!', 'LEVEL UP!')}</b><div style="margin:4px 0">${T('Niveau', 'Level')} ${huBefore.lvl} → <b style="color:var(--rc);font-size:20px">${huAfter.lvl}</b></div>` : `<div>${T('Niveau', 'Level')} <b>${huAfter.lvl}</b></div>`}
      ${huAfter.rk !== huBefore.rk ? `<div style="margin:6px 0">${T('Nouveau rang', 'New rank')}${CLN()} ${rkBadgeH(huAfter.rk, 'mrk lvrk')} <b style="color:var(--rc)">${esc(huAfter.title)}</b></div>` : ''}
      ${evX2 ? `<div style="margin:6px 0">🎪 ${T('Bonus d\'événement (double XP)', 'Event bonus (double XP)')} <b>+${evX2} XP</b></div>` : ''}
      ${clsX ? `<div style="margin:6px 0;display:flex;align-items:center;justify-content:center;gap:8px">${pclImg(clsCur(), 22)} ${T('Bonus de classe', 'Class bonus')} (${esc(pclName(clsCur()))}) <b>+${clsX} XP</b></div>` : ''}
      ${sysNew.quest ? `<div style="margin:6px 0">✨ ${T('Quête quotidienne accomplie', 'Daily quest complete')} <b>+${GOLD.q} ${T('Or', 'Gold')}</b></div>` : ''}
      ${sysNew.dungeon ? `<div style="margin:6px 0">⚔️ ${T('Défi de la semaine réussi', 'Weekly challenge complete')} <b>+${sysNew.dgGold || GOLD.dg} ${T('Or', 'Gold')}</b>${sysNew.dgChest ? ` · ${T(`un coffre ${CHR[sysNew.dgChest.rar][0].toLowerCase()} t'attend dans tes coffres`, `a ${CHR[sysNew.dgChest.rar][1]} chest awaits in your chests`)}` : ''}</div>` : ''}
      ${sysNew.dgPlus ? `<div style="margin:6px 0">${ic('trophy', 16)} ${T('Mieux que d’habitude', 'Better than usual')} <b>${wcPlusTxt()}</b></div>` : ''}
      ${fvB}${cpBond && (cpBond.add || cpBond.gift) ? `<div class="cpfin" style="--cc:${cpBond.k.col}"><img src="${cpBond.k.img}" alt=""><span><b>${esc(cpBond.k.name)}</b>${fvQ} ${cpBond.add ? `<b class="cph">+${cpBond.add} ${ic('heart', 14)}</b><br><span class="small muted">${T('Caresse-le au Refuge du Village pour les lui donner', 'Pet it at the Village Refuge to give them')}</span>` : ''}${cpBond.gift ? `<br>${T('Il t\'a rapporté un cadeau', 'Brought you a gift')} <b>+${cpBond.gift} ${T('Or', 'Gold')}</b>` : ''}${cpBond.egg ? `<br><b style="color:#eab308">${T('Meilleur ami : un nouvel œuf t\'attend !', 'Best friend: a new egg is waiting!')}</b>` : ''}${cpBond.lvA > cpBond.lvB ? `<br><b style="color:var(--cc)">${T('Nouveau lien', 'New bond')} : ${esc(T(BOND[cpBond.lvA][1][0], BOND[cpBond.lvA][1][1]))}</b><br><span class="small muted">${esc(T(BOND[cpBond.lvA][2][0], BOND[cpBond.lvA][2][1]))}</span>` : ''}</span></div>` : ''}
      ${sysNew.boss ? sysNew.boss.filter(b => b.no < 3).map(b => `<div style="margin:8px 0;font-size:17px">${ic('skull', 18)} <b>${T('BOSS VAINCU!', 'BOSS DEFEATED!')}</b> ${esc(b.name)}</div>${trkBtn(b.k, b.no)}`).join('') : ''}
      ${lootLine ? `<div class="finloot"><span class="sysh">[ ${T('BUTIN DE LA SÉANCE', 'WORKOUT LOOT')} ]</span><b>${lootLine}</b>${welcome ? `<small style="color:#f0d49c">${welcome}</small>` : ''}<small>${T('À dépenser au Village : Forge, bâtiments, Donjon.', 'Spend it in the Village: Forge, buildings, Dungeon.')}</small></div>` : ''}${chest ? chestBtn(chest) : ''}${GAME() ? dgLine() : ''}${svCard()}
      ${cpEvo ? `<button class="btn block chbtn" style="--cc:${cpA.col}" data-act="comp-evo">✨ ${cpA.st === 3 ? T('Forme dorée !', 'Golden form!') : T('Ton compagnon grandit !', 'Your companion grows!')} <b>${T('Voir', 'See')}</b></button>` : ''}
      ${cpRdy ? `<button class="btn block chbtn" style="--cc:#eab308;margin-top:8px" data-act="comp-choose">${T('Ton œuf mystère est prêt : fais-le éclore', 'Your mystery egg is ready: hatch it')}</button>` : ''}
      ${prs.length ? `<div class="small" style="margin:6px 0;color:var(--accent)">⚔️ ${prs.length > 1 ? T(`${prs.length} armes améliorées`, `${prs.length} weapons upgraded`) : T('Arme améliorée', 'Weapon upgraded')}${CLN()} ${prs.map(r => esc(r.name)).join(', ')}</div>` : ''}
      ${egg ? `<p class="small muted" data-egg-workout>${esc(T(`Œuf parasite · ${eggResources(egg.xp, egg.gold)} absorbés`, `Parasite egg · ${eggResources(egg.xp, egg.gold)} absorbed`))}</p>` : ''}
      <div class="finxp"><div class="row between small"><span id="finlv">${T('Niv.', 'Lv.')} ${huBefore.lvl}</span><b id="finxpn" data-cnt="${huAfter.xp - huBefore.xp}" data-pre="+" data-suf=" XP">+${(huAfter.xp - huBefore.xp).toLocaleString(LOC())} XP</b></div><div class="xpbar"><div id="finbar" style="width:${Math.round(huBefore.cur / huBefore.need * 100)}%"></div></div></div></div>` : ''}
    ${medNew.length ? `<div class="card" style="border-color:var(--accent);margin:8px 0"><b>🏅 ${T(medNew.length > 1 ? 'Nouvelles médailles!' : 'Nouvelle médaille!', medNew.length > 1 ? 'New medals!' : 'New medal!')}</b>${medNew.map(d => `<div style="margin-top:6px;display:flex;align-items:center;gap:8px">${rkBadge(d.rk, 'mrk lvrk')} ${d.ic} ${esc(d.t)}</div>`).join('')}${medG ? `<div class="small" style="margin-top:6px;color:#f8cf4a;font-weight:700">${goldIc(14)} +${medG} ${T('Or', 'Gold')}</div>` : ''}</div>` : ''}
    ${rtCh.length ? `<div class="card" id="rtupd" style="border-color:var(--accent);margin:8px 0"><b>✏️ ${T('Tu as modifié cette séance', 'You changed this workout')}</b>
      <ul class="small" style="margin:6px 0 10px;padding-left:18px">${rtCh.slice(0, 6).map(c => `<li>${esc(c)}</li>`).join('')}${rtCh.length > 6 ? `<li>…</li>` : ''}</ul>
      <button class="btn primary block" data-act="rt-upd">${T('Mettre à jour « ' + esc(rtR.name) + ' »', 'Update “' + esc(rtR.name) + '”')}</button>
      <button class="btn block" data-act="rt-keep" style="margin-top:8px">${T('Garder la routine comme avant', 'Keep the routine as it was')}</button>
      <p class="muted small" style="margin:6px 0 0">${T('« Garder » : les changements restent seulement dans cette séance.', '“Keep”: the changes stay only in this workout.')}</p></div>` : ''}
    <div id="sessph">${sessPhBox(id)}</div>
    ${wasFree ? `<button class="btn block" data-act="save-as-routine" data-hid="${id}" style="margin-bottom:8px">💾 ${T('Enregistrer comme routine', 'Save as routine')}</button>` : ''}
    <button class="btn block" data-act="hist-img" data-hid="${id}" style="margin-bottom:8px;border-color:var(--accent)">${ic('share', 16)} ${T('Partager ma séance (story)', 'Share my workout (story)')}</button>
    <button class="btn block" data-act="st-go" data-id="${stSuggest(S.history[S.history.length - 1])}" style="margin-bottom:8px">🧘 ${T('Étirements', 'Stretching')} ${esc(T(ST_PRESETS.find(x => x.id === stSuggest(S.history[S.history.length - 1])).n[0], ST_PRESETS.find(x => x.id === stSuggest(S.history[S.history.length - 1])).n[1]).toLowerCase())} (≈ ${fmtMin(stDur(ST_PRESETS.find(x => x.id === stSuggest(S.history[S.history.length - 1]))))})</button>
    <button class="btn primary block" data-act="close">Super</button>`, {id: 'finsheet', onclose: () => { try { localStorage.removeItem('rl-finpend'); } catch (e) {} }});
  try { localStorage.setItem('rl-finpend', JSON.stringify({hid: id, t: Date.now()})); } catch (e) {}
  setTimeout(() => finAnim(huBefore, huAfter), 60);
  /* 12.51.0 : les records ne sont plus publiés dans le chat de guilde */
  if (GAME() && a.prQ && a.prQ.length) setTimeout(() => { const x = a.prQ[a.prQ.length - 1]; try { prWin({name: x.n}, {w: x.w, r: x.r}); } catch (er) {} }, 1200); // grand écran de record : à la fin de la séance seulement
}
/* L'appli a été rechargée pendant l'écran de fin (souvent quand l'appareil photo s'ouvre sur Android) : on le rouvre en version courte */
