/* ---------- Score du jour, note des repas, familier du journal, récompenses et progrès (demande du propriétaire, 26 déc. 2026) ----------
   Règles pures : food-score.js (FoodScore). Ici : lire la journée, afficher, payer.
   Option du journal `day` (FD_OPT, activée) : score, notes des repas et cartes de progrès. Le familier suit l'option du jeu (GAME, compOn).
   Récompenses (une seule fois chacune, giveGold/giveXp) : repas noté 3 Or (4 repas par jour), pesée 5 Or par jour, palier de poids
   40 Or (1 kg ou 2 lb vers l'objectif, poids tendance), journée d'hier à 80 ou plus 20 XP. Passe de saison : FS_TRK points par journée
   à 70 ou plus (src/js/jeu-hebdo/piste-du-mois.js, depuis FS_TRK0). */
var FS_TRK = 15, FS_TRK0 = '2026-12-26', FS_MEAL_G = 3, FS_WEIGH_G = 5, FS_KG_G = 40, FS_GOOD_XP = 20;
var FS_COL = ['#f97316', '#facc15', '#22c55e', '#38bdf8'];
const fsGrade = g => [T('À améliorer', 'Needs work'), T('Correct', 'Fair'), T('Bien', 'Good'), T('Excellent', 'Excellent')][g] || '';
const fsOn = () => { try { return fdO('day'); } catch (e) { return false; } };

/* Ce que la journée a fait bouger : séance, cardio, étirements ou méditation notés ce jour-là */
function fsMoved(d) {
  const at = x => x && x.date && dkey(x.date) === d;
  return S.history.some(at) || (S.stretchLog || []).some(at) || (S.medLog || []).some(at);
}
/* Jour de repos prévu : seulement si l'horaire de la semaine a des jours d'entraînement */
function fsRest(d) {
  try { const v = fdWp(); if (v.length !== 7 || !v.some(Boolean)) return false; return !v[dayIdx(new Date(d + 'T12:00:00'))]; } catch (e) { return false; }
}
const fsStepGoal = () => Math.max(1000, +(S.settings.stepGoal || 0) || 8000);
function fsVit(t) { /* part de l'apport conseillé pour chaque vitamine ou minéral connu (les plafonds et les fibres à part) */
  return FD_NUT.filter(x => !FD_LIM.includes(x[0]) && x[0] !== 'fi' && x[4] && t[x[0] + 'n']).map(x => t[x[0]] / x[4]);
}
let fsC = {};
function fdScore(d) {
  const list = fdDay(d); if (!list.length || d > fdToday()) return null;
  const sig = d + '|' + list.length + '|' + list.reduce((a, e) => a + (+e.q || 0), 0) + '|' + S.history.length + '|' + ((fdStepC || {})[d] || {}).n;
  if (fsC[d] && fsC[d].sig === sig && Date.now() - fsC[d].t < 3000) return fsC[d].v;
  const t = fdSum(list), n = fdGoalFor(d), today = d === fdToday();
  let steps = null; if (today || d >= fdShift(fdToday(), -2)) { try { steps = fdSteps(d); } catch (e) {} }
  const v = FoodScore.day({cnt: list.length, k: t.k, p: t.p, fi: t.fi, fin: t.fin, su: t.su, sun: t.sun, na: t.na, nan: t.nan, vit: fsVit(t),
    kcal: n ? n.kcal : 0, prot: n ? n.prot : 0, frac: today ? FoodScore.frac(new Date().getHours() + new Date().getMinutes() / 60) : 1,
    moved: fsMoved(d), rest: fsRest(d), steps, stepGoal: fsStepGoal()});
  fsC[d] = {sig, t: Date.now(), v}; return v;
}
function fdMealScore(d, m, L) {
  L = L || fdDay(d).filter(e => e.m === m); if (!L.length) return null; const t = fdSum(L), n = fdGoalFor(d);
  const share = {0: 25, 1: 30, 2: 30, 3: 15}, tg = n ? (fdMealGoal(m, n) || (share[m] != null ? Math.round(n.kcal * share[m] / 100) : 0)) : 0;
  return FoodScore.meal({cnt: L.length, k: t.k, p: t.p, fi: t.fi, fin: t.fin, su: t.su, sun: t.sun, ns: L.map(e => e.ns).filter(Boolean), target: tg});
}
/* Texte de chaque raison (codes de food-score.js) */
function fsWhy(w) {
  const v = Math.abs(+w.v || 0).toLocaleString(LOC());
  return ({
    kok: T('Calories dans ta cible', 'Calories on target'), kover: T(`${v} kcal de plus que ton objectif`, `${v} kcal over your goal`), kunder: T(`${v} kcal sous ton objectif`, `${v} kcal under your goal`),
    nogoal: T('Pas encore d’objectif de calories', 'No calorie goal yet'), pok: T('Assez de protéines', 'Enough protein'), plow: T(`Encore ${v} g de protéines pour être à jour`, `${v} g of protein to catch up`),
    fiok: T('Bonnes fibres', 'Good fiber'), filow: T('Peu de fibres', 'Low fiber'), suhi: T('Beaucoup de sucres', 'Lots of sugar'), nahi: T('Beaucoup de sodium', 'Lots of sodium'),
    vitok: T('Vitamines et minéraux au rendez-vous', 'Vitamins and minerals covered'), moved: T('Tu as bougé aujourd’hui', 'You moved today'), rest: T('Jour de repos prévu : respecté', 'Planned rest day: respected'),
    still: T('Pas encore d’activité notée', 'No activity logged yet'), steps: T(`${v} pas : objectif atteint`, `${v} steps: goal reached`),
    mprot: T(`Riche en protéines (${v} g)`, `High in protein (${v} g)`), mpmid: T(`${v} g de protéines`, `${v} g of protein`), mplow: T(`Peu de protéines (${v} g)`, `Low in protein (${v} g)`),
    mbig: T(`Plus gros que ta part du repas (${v} kcal)`, `Bigger than your meal share (${v} kcal)`), msmall: T(`Plus petit que ta part du repas (${v} kcal)`, `Smaller than your meal share (${v} kcal)`),
    mnsok: T('Produits bien cotés (Nutri-Score)', 'Well-rated products (Nutri-Score)'), mnsmid: T('Produits moyens (Nutri-Score)', 'Average products (Nutri-Score)'), mnslow: T('Produits mal cotés (Nutri-Score)', 'Poorly rated products (Nutri-Score)'),
    mfib: T('Bonnes fibres', 'Good fiber'), msug: T(`Beaucoup de sucres (${v} g)`, `Lots of sugar (${v} g)`)})[w.c] || '';
}
const fsRing = (v, sz = 64, col = FS_COL[FoodScore.grade(v)]) => { const R = 26, C = 2 * Math.PI * R; return `<svg viewBox="0 0 64 64" width="${sz}" height="${sz}" aria-hidden="true"><circle cx="32" cy="32" r="${R}" fill="none" stroke="var(--line)" stroke-width="7"/><circle cx="32" cy="32" r="${R}" fill="none" stroke="${col}" stroke-width="7" stroke-linecap="round" stroke-dasharray="${(C * v / 100).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 32 32)"/><text x="32" y="38" text-anchor="middle" font-size="18" font-weight="800" fill="currentColor">${v}</text></svg>`; };
const FS_PARTS = () => [['eat', T('Manger', 'Eating'), 'utensils'], ['prot', T('Protéines', 'Protein'), 'drumstick'], ['qual', T('Qualité', 'Quality'), 'leaf'], ['move', T('Bouger', 'Moving'), 'dumbbell']];
function fdScoreCard(d) {
  if (!fsOn()) return ''; const s = fdScore(d); if (!s) return '';
  return `<button class="card fsday" data-act="fs-day" data-d="${d}"><span class="fsrg">${fsRing(s.tot)}</span><span class="fsdt"><b>${s.today ? T('Score du jour', 'Today’s score') : T('Score de la journée', 'Day score')} · <span style="color:${FS_COL[s.grade]}">${fsGrade(s.grade)}</span></b>
    <span class="fsbars">${FS_PARTS().map(([k, l]) => `<span><i style="--w:${Math.round(s.parts[k] / s.max[k] * 100)}%"></i><small>${l}</small></span>`).join('')}</span></span>${ic('chevr', 18)}</button>`;
}
function fdMealChip(d, m, L) {
  if (!fsOn() || !L || !L.length || d > fdToday()) return ''; const s = fdMealScore(d, m, L); if (!s) return '';
  return `<button class="fschip" style="--c:${FS_COL[s.grade]}" data-act="fs-meal" data-d="${d}" data-m="${m}" aria-label="${T(`Note du repas : ${s.tot} sur 100`, `Meal score: ${s.tot} out of 100`)}">${s.tot}</button>`;
}
const fsList = W => W.map(w => { const x = fsWhy(w); return x ? `<div class="fsw ${w.g ? 'ok' : 'no'}">${ic(w.g ? 'check' : 'alert', 15)}<span>${esc(x)}</span></div>` : ''; }).join('');
function fdScoreOpen(d) {
  const s = fdScore(d); if (!s) return;
  const meals = FDM().map((mn, m) => { const L = fdDay(d).filter(e => e.m === m), x = fdMealScore(d, m, L); return x ? `<button class="fjrow" data-act="fs-meal" data-d="${d}" data-m="${m}"><span class="fschip" style="--c:${FS_COL[x.grade]}">${x.tot}</span><span class="fjn"><b>${esc(T(...mn))}</b><span class="small muted">${fsGrade(x.grade)}</span></span>${ic('chevr', 16)}</button>` : ''; }).join('');
  modal(`${shHead(s.today ? T('Score du jour', 'Today’s score') : T('Score de la journée', 'Day score'))}<div class="sbd">
    <div class="fsbig">${fsRing(s.tot, 104)}<b style="color:${FS_COL[s.grade]}">${fsGrade(s.grade)}</b>${s.today ? `<p class="small muted">${T('Il monte pendant la journée, à chaque repas noté et chaque fois que tu bouges.', 'It goes up during the day, with each meal you log and each time you move.')}</p>` : ''}</div>
    ${FS_PARTS().map(([k, l, i]) => `<div class="fspart"><span class="fjmh"><span>${ic(i, 16)} ${l}</span><b>${s.parts[k]} / ${s.max[k]}</b></span><div class="fjbar"><i style="width:${Math.round(s.parts[k] / s.max[k] * 100)}%"></i></div></div>`).join('')}
    <div class="fjsec">${T('Pourquoi', 'Why')}</div>${fsList(s.why)}
    ${meals ? `<div class="fjsec">${T('Tes repas', 'Your meals')}</div>${meals}` : ''}
    <p class="small muted" style="margin:12px 0 0">${T('Manger 30, protéines 25, qualité 20 (fibres, sucres, sodium, vitamines), bouger 25 (séance ou repos prévu, pas). Une valeur que tes aliments ne donnent pas compte à moitié.', 'Eating 30, protein 25, quality 20 (fiber, sugar, sodium, vitamins), moving 25 (workout or planned rest, steps). A value your foods don’t give counts for half.')}${GAME() ? ' ' + T(`Une journée à 80 ou plus donne ${FS_GOOD_XP} XP le lendemain, et chaque journée à 70 ou plus fait avancer le Passe de saison.`, `A day at 80 or more gives ${FS_GOOD_XP} XP the next day, and each day at 70 or more moves the Season pass forward.`) : ''}</p></div>`, {id: 'fsday'});
}
function fsMealOpen(d, m) {
  const L = fdDay(d).filter(e => e.m === m), s = fdMealScore(d, m, L); if (!s) return;
  modal(`${shHead(T('Note du repas', 'Meal score') + ' · ' + esc(fdMN(m)))}<div class="sbd"><div class="fsbig">${fsRing(s.tot, 96)}<b style="color:${FS_COL[s.grade]}">${fsGrade(s.grade)}</b></div>
    ${fsList(s.why)}<p class="small muted" style="margin:12px 0 0">${T('Protéines 35 (grammes pour 100 kcal), taille 20 (près de ta part du repas), qualité 25 (Nutri-Score, sinon fibres), sucres 20.', 'Protein 35 (grams per 100 kcal), size 20 (close to your meal share), quality 25 (Nutri-Score, else fiber), sugar 20.')}</p></div>`, {id: 'fsmeal'});
}

/* ---------- Le familier sur la barre de calories ---------- */
function fdFamOf() { try { if (!GAME() || !compOn()) return null; const k = compOf(); return k && k.st >= 0 ? k : null; } catch (e) { return null; } }
function fdFamLine(d, t, n) {
  if (d !== fdToday()) return ''; const k = fdFamOf(); if (!k) return '';
  const h = new Date().getHours(), left = n ? Math.round(n.kcal - t.k) : null, s = fdScore(d), cnt = fdDay(d).length, N = v => Math.abs(v).toLocaleString(LOC());
  let L;
  if (!cnt) L = h < 11 ? T('On commence la journée? Je garde ta place pour le déjeuner.', 'Shall we start the day? I’m saving your spot for breakfast.') : T('Rien de noté encore. Je t’attends!', 'Nothing logged yet. I’m waiting for you!');
  else if (left != null && left < -150) L = T(`On a dépassé de ${N(left)} kcal. Pas grave : on bouge un peu et demain on repart.`, `We went ${N(left)} kcal over. No big deal: let’s move a bit and start fresh tomorrow.`);
  else if (left != null && left <= 150) L = T('Pile dans ta cible. Bravo!', 'Right on target. Well done!');
  else if (s && s.tot >= 85) L = T(`Score de ${s.tot}! Cette journée brille.`, `A score of ${s.tot}! This day is shining.`);
  else if (n && h >= 17 && t.p < n.prot * .7) L = T(`Il manque ${Math.round(n.prot - t.p)} g de protéines. Un bon souper et c’est réglé.`, `You’re ${Math.round(n.prot - t.p)} g of protein short. A good dinner will fix it.`);
  else if (left != null) L = T(`Encore ${N(left)} kcal à manger aujourd’hui.`, `${N(left)} kcal left to eat today.`);
  else L = T('Bien noté. Continue comme ça!', 'Nicely logged. Keep it up!');
  return `<button class="fsfam" data-act="${s ? 'fs-day' : 'fs-fam'}" data-d="${d}"><img src="${k.img}" alt="" decoding="async" draggable="false"><span><b>${esc(k.name)}</b>${esc(L)}</span></button>`;
}

/* ---------- Récompenses (aujourd'hui seulement, jamais pour un jour planifié) ---------- */
function fdPayMeals(d) {
  if (!GAME() || d !== fdToday()) return; const got = [];
  [0, 1, 2, 3].forEach(m => { if (fdDay(d).some(e => e.m === m) && giveGold('fdm', d + '-' + m, FS_MEAL_G, '')) got.push(m); });
  if (got.length) toast(T(`Repas noté : +${FS_MEAL_G * got.length} Or`, `Meal logged: +${FS_MEAL_G * got.length} Gold`));
}
function fdPayWeigh() {
  if (!GAME()) return; const d = dkey(new Date()), e = (S.body || []).find(x => x.d === d && +x.w > 0);
  if (e && giveGold('fdw', d, FS_WEIGH_G, '')) toast(T(`Pesée notée : +${FS_WEIGH_G} Or`, `Weigh-in logged: +${FS_WEIGH_G} Gold`));
  const p = fdKgSteps(); if (!p) return; let paid = 0;
  for (let i = 1; i <= p.n; i++) if (giveGold('fdkg', String(i), FS_KG_G, '')) paid++;
  if (paid) { try { confetti(); } catch (er) {} toast(T(`Palier de poids atteint : +${FS_KG_G * paid} Or`, `Weight milestone reached: +${FS_KG_G * paid} Gold`)); }
}
function fdKgSteps() { try { const g = wGoal(), tw = trendW(); if (!g || !tw) return null; return FoodScore.steps(g.from, g.v, tw.cur, U()); } catch (e) { return null; } }
function fdPayScore() {
  if (!GAME() || !fsOn()) return; const y = fdShift(fdToday(), -1), s = fdScore(y);
  if (s && s.tot >= 80) giveXp('fdsc', y, FS_GOOD_XP, T(`Belle journée hier (score ${s.tot}) : +${FS_GOOD_XP} XP`, `Great day yesterday (score ${s.tot}): +${FS_GOOD_XP} XP`));
}
/* Passe de saison : journées à 70 ou plus du mois, depuis la sortie */
function fdGoodDays(from, to) {
  if (!fsOn()) return 0; let n = 0, d = from < FS_TRK0 ? FS_TRK0 : from; const end = to > fdShift(fdToday(), 1) ? fdShift(fdToday(), 1) : to;
  for (let i = 0; d < end && i < 40; i++, d = fdShift(d, 1)) { const s = fdScore(d); if (s && s.tot >= 70) n++; }
  return n;
}

/* ---------- Progrès nutrition ---------- */
function fdProgOpen() {
  const t0 = fdToday(), D14 = [], N = v => Math.round(v).toLocaleString(LOC());
  for (let i = 13; i >= 0; i--) D14.push(fdShift(t0, -i));
  const sc = D14.map(d => { const s = fdScore(d); return s ? s.tot : null; }), last7 = sc.slice(7).filter(v => v != null);
  const avg = last7.length ? Math.round(last7.reduce((a, b) => a + b, 0) / last7.length) : null;
  const bars = `<div class="fsch">${D14.map((d, i) => `<span title="${d}"><i style="height:${sc[i] || 0}%;background:${sc[i] == null ? 'var(--line)' : FS_COL[FoodScore.grade(sc[i])]}"></i><small>${new Date(d + 'T12:00:00').toLocaleDateString(LOC(), {weekday: 'narrow'})}</small></span>`).join('')}</div>`;
  /* Chemin de poids */
  const g = (() => { try { return wGoal(); } catch (e) { return null; } })(), p = fdKgSteps(), tw = (() => { try { return trendW(); } catch (e) { return null; } })();
  const path = g && p ? `<div class="card"><b>${T('Chemin de poids', 'Weight path')}</b><p class="small muted" style="margin:4px 0 8px">${N(g.from)} → ${N(g.v)} ${U()} · ${T('poids tendance', 'trend weight')} <b>${(Math.round(tw.cur * 10) / 10).toLocaleString(LOC())} ${U()}</b></p>
    <div class="fspath">${Array.from({length: p.all}, (_, i) => `<i class="${i < p.n ? 'on' : ''}"></i>`).join('')}</div>
    <p class="small" style="margin:8px 0 0">${p.n >= p.all ? T('Objectif atteint!', 'Goal reached!') : T(`${p.n} palier${p.n > 1 ? 's' : ''} sur ${p.all} · prochain dans ${p.next.toLocaleString(LOC())} ${U()}`, `${p.n} of ${p.all} milestones · next in ${p.next.toLocaleString(LOC())} ${U()}`)}${GAME() ? ' · ' + T(`${FS_KG_G} Or chacun`, `${FS_KG_G} Gold each`) : ''}</p></div>`
    : `<div class="card"><b>${T('Chemin de poids', 'Weight path')}</b><p class="small muted" style="margin:4px 0 8px">${T('Choisis un objectif de poids et pèse-toi : chaque palier (1 kg ou 2 lb) sera marqué ici.', 'Pick a weight goal and weigh in: each milestone (1 kg or 2 lb) will be marked here.')}</p><button class="btn sm" data-act="go" data-v="measures">${T('Mon poids', 'My weight')}</button></div>`;
  /* Régularité : 28 jours */
  const D28 = []; for (let i = 27; i >= 0; i--) D28.push(fdShift(t0, -i)); const on = D28.map(d => fdDay(d).length > 0), nOn = on.filter(Boolean).length;
  /* Variété et aliments les plus notés */
  const key = e => String(e.n || '').trim().toLowerCase(), set = days => new Set(days.flatMap(d => fdDay(d).map(key)).filter(Boolean));
  const wk = set(D14.slice(7)), pw = set(D14.slice(0, 7)), cnt = {};
  for (let i = 0; i < 30; i++) fdDay(fdShift(t0, -i)).forEach(e => { const k = key(e); if (k) cnt[k] = cnt[k] || {n: e.n, c: 0}, cnt[k].c++; });
  const top = Object.values(cnt).sort((a, b) => b.c - a.c).slice(0, 8);
  modal(`${shHead(T('Progrès nutrition', 'Nutrition progress'))}<div class="sbd">
    <div class="card"><div class="row between"><b>${T('Score des 14 derniers jours', 'Score, last 14 days')}</b>${avg != null ? `<span class="small">${T('7 jours', '7 days')} : <b style="color:${FS_COL[FoodScore.grade(avg)]}">${avg}</b></span>` : ''}</div>${bars}</div>
    ${path}
    <div class="card"><div class="row between"><b>${T('Régularité', 'Consistency')}</b><span class="small"><b>${nOn}</b> / 28 ${T('jours notés', 'days logged')}</span></div><div class="fsreg">${on.map((v, i) => `<i class="${v ? 'on' : ''}${D28[i] === t0 ? ' td' : ''}"></i>`).join('')}</div></div>
    <div class="card"><b>${T('Variété de l’assiette', 'Plate variety')}</b><p style="margin:6px 0 0"><b style="font-size:22px">${wk.size}</b> ${T('aliments différents cette semaine', 'different foods this week')}${pw.size ? ` <span class="small muted">· ${T(`${pw.size} la semaine d’avant`, `${pw.size} the week before`)}</span>` : ''}</p>${wk.size && wk.size < 15 ? `<p class="small muted" style="margin:4px 0 0">${T('Essaie un légume ou un fruit de plus cette semaine.', 'Try one more vegetable or fruit this week.')}</p>` : ''}</div>
    ${top.length ? `<div class="card"><b>${T('Tes aliments les plus notés', 'Your most-logged foods')}</b><span class="small muted"> · 30 ${T('jours', 'days')}</span>${top.map(x => `<div class="fjmh" style="padding:5px 0"><span style="overflow:hidden;text-overflow:ellipsis">${esc(x.n)}</span><b>${x.c}×</b></div>`).join('')}</div>` : ''}
  </div>`, {fs: true, id: 'fsprog'});
}
function fsAct(act, b) {
  const d = b.dataset.d || fdToday();
  if (act === 'fs-day') { fdScoreOpen(d); return true; }
  if (act === 'fs-meal') { closeModal('fsday'); fsMealOpen(d, +b.dataset.m); return true; }
  if (act === 'fs-prog') { fdProgOpen(); return true; }
  if (act === 'fs-fam') { toast(T('Note un repas pour voir ton score du jour.', 'Log a meal to see today’s score.')); return true; }
  return false;
}
