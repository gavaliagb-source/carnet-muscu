/* ===================== Suivi d'objectif : le bilan de la semaine =====================
   Chaque semaine, le coach regarde les chiffres de la semaine finie, pose TOUTES les questions (choix du propriétaire), puis donne son mot :
   un constat, au plus UN ajustement proposé (appliqué seulement si la personne dit oui) et un focus pour la semaine.
   Le verdict vient de SuiviRules.verdict (coach-suivi.js) : jamais de coupe de calories pour quelqu'un d'épuisé ou qui n'a pas suivi son plan.
   Avec un vrai entraîneur (by = pt) : l'appli constate et envoie le bilan, c'est lui qui ajuste. */
/* Questions : 0 bien, 1 moyen, 2 difficile. f change de sens en prise de poids (appétit) */
const OJ_Q = up => [
  ['e', T('Ton énergie', 'Your energy'), [T('Bonne', 'Good'), T('Moyenne', 'Average'), T('À plat', 'Drained')]],
  ['s', T('Ton sommeil', 'Your sleep'), [T('Bon', 'Good'), T('Moyen', 'Average'), T('Mauvais', 'Poor')]],
  ['m', T('Ton stress', 'Your stress'), [T('Bas', 'Low'), T('Moyen', 'Medium'), T('Élevé', 'High')]],
  ['p', T('Des douleurs', 'Any pain'), [T('Aucune', 'None'), T('Une gêne', 'Discomfort'), T('Une douleur', 'Pain')]],
  ['r', T('Ta récupération', 'Your recovery'), [T('Bonne', 'Good'), T('Moyenne', 'Average'), T('Difficile', 'Hard')]],
  ['v', T('Ta motivation', 'Your motivation'), [T('Haute', 'High'), T('Moyenne', 'Medium'), T('Basse', 'Low')]],
  up ? ['f', T('Manger assez', 'Eating enough'), [T('Facile', 'Easy'), T('Correct', 'Okay'), T('Difficile', 'Hard')]] : ['f', T('Ta faim', 'Your hunger'), [T('Facile à gérer', 'Easy to manage'), T('Correcte', 'Okay'), T('Difficile', 'Hard')]],
  ['a', T('Ton alimentation', 'Your eating'), [T('Comme prévu', 'On plan'), T('À moitié', 'Halfway'), T('Très peu', 'Barely')]]];
const OJ_OB = () => [['temps', T('Le temps', 'Time')], ['fatigue', T('La fatigue', 'Fatigue')], ['envie', T('L’envie', 'Motivation')], ['imprevu', T('Un imprévu', 'Something came up')]];
/* Le focus de la semaine : [titre, conseil] */
const OJ_FO = () => ({
  continuer: [T('Garder le cap', 'Stay the course'), T('Refais simplement la même semaine.', 'Just repeat the same week.')],
  peser3: [T('Trois pesées', 'Three weigh-ins'), T('Le matin, après les toilettes, avant de manger.', 'In the morning, after the bathroom, before eating.')],
  noter: [T('Noter ce que tu manges 5 jours', 'Log what you eat for 5 days'), T('Même en gros. Sans ça, impossible de savoir d’où vient l’écart.', 'Even roughly. Without it, there’s no telling where the gap comes from.')],
  simplifier: [T('Simplifier tes repas', 'Simplify your meals'), T('Prépare deux repas d’avance et garde le même déjeuner toute la semaine.', 'Prep two meals ahead and keep the same breakfast all week.')],
  seances: [T('Faire tes jours prévus', 'Do your planned days'), T('Place-les dans ton calendrier maintenant, comme des rendez-vous.', 'Put them in your calendar now, like appointments.')],
  sommeil: [T('Dormir un peu plus', 'Sleep a bit more'), T('Couche-toi 30 minutes plus tôt cette semaine.', 'Go to bed 30 minutes earlier this week.')],
  bouger: [T('Marcher 20 minutes par jour', 'Walk 20 minutes a day'), T('Après un repas, c’est le plus facile à tenir.', 'After a meal is the easiest to stick to.')],
  faim: [T('Calmer la faim', 'Tame the hunger'), T('Des protéines et des légumes à chaque repas, et un grand verre d’eau avant.', 'Protein and vegetables at every meal, and a big glass of water before.')],
  prot: [T('Des protéines à chaque repas', 'Protein at every meal'), T('Elles protègent ton muscle pendant que tu perds du poids.', 'It protects your muscle while you lose weight.')],
  manger: [T('Manger à ta cible', 'Eat to your target'), T('Pas en dessous : ton énergie et ton muscle en dépendent.', 'Not under it: your energy and muscle depend on it.')],
  liquide: [T('Boire une partie de tes calories', 'Drink some of your calories'), T('Lait, boisson fouettée, jus : plus facile quand l’appétit manque.', 'Milk, a shake, juice: easier when appetite is low.')],
  recup: [T('Récupérer', 'Recover'), T('Du repos, du sommeil, et rien qui réveille la douleur.', 'Rest, sleep, and nothing that wakes the pain up.')],
  pratique: [T('Faire ton exercice visé deux fois', 'Do your target exercise twice'), T('Une fois lourd, une fois plus léger avec plus de répétitions.', 'Once heavy, once lighter with more reps.')],
  varier: [T('Changer la recette', 'Change the recipe'), T('Cette semaine : plus de répétitions avec une charge un peu plus légère.', 'This week: more reps with a slightly lighter weight.')],
  sortir: [T('Deux sorties', 'Two outings'), T('Même courtes. La régularité passe avant la distance.', 'Even short ones. Consistency comes before distance.')],
  longue: [T('Allonger ta plus longue sortie', 'Lengthen your longest outing'), T('Ajoute environ 10 % à ta plus longue sortie, pas plus.', 'Add about 10% to your longest outing, no more.')],
  court: [T('Des séances courtes', 'Short workouts'), T('20 à 30 minutes suffisent. Une courte vaut mieux qu’aucune.', '20 to 30 minutes is enough. A short one beats none.')],
  petit: [T('Commencer par 10 minutes', 'Start with 10 minutes'), T('Promets-toi seulement 10 minutes. La plupart du temps, tu continueras.', 'Promise yourself just 10 minutes. Most of the time, you’ll keep going.')]});
let ojCiO = null;
/* Réponses proposées d'avance quand l'appli le sait déjà (douleurs notées, journal alimentaire) */
function ojCiPre(W) {
  const q = {}; try { const lv = Math.max(0, ...Object.values(hurtMap()).map(v => +v || 0)); if (lv >= 2) q.p = 2; else if (lv === 1) q.p = 1; } catch (e) {}
  if (W.fdN >= 4 && W.kcT > 0) { const r = Math.abs(W.kc - W.kcT) / W.kcT; q.a = r <= .1 ? 0 : r <= .2 ? 1 : 2; }
  return q;
}
function ojCiOpen(wk, see) {
  const o = ojP(); if (!o) return; wk = wk || coachWkKey(); const old = ojCiOf(wk), W = ojWeek(o.g, wk);
  const pre = ojCiPre(W); ojCiO = {wk, W, pre, q: old ? {...(old.q || {})} : {...pre}, x: old ? old.x || '' : '', step: old || see ? 2 : 1, old: !!old, v: null};
  modal('', {fs: true, id: 'ojci', onclose: () => { ojCiO = null; ojShut(); }});
  ojCiDraw();
}
/* Les chiffres de la semaine, en tuiles */
function ojCiFacts(o, W) {
  const g = o.g, L = [], add = (l, v, sub) => L.push(`<div><span class="small muted">${l}</span><b>${v}</b>${sub ? `<span class="small muted">${sub}</span>` : ''}</div>`), sg = v => (v > 0 ? '+' : v < 0 ? '−' : '') + dec1(Math.abs(v));
  if (W.sesP > 0) add(T('Entraînements', 'Workouts'), T(`${W.ses} ${W.ses > 1 ? 'jours' : 'jour'} sur ${W.sesP}`, `${W.ses} of ${W.sesP} ${W.sesP > 1 ? 'days' : 'day'}`));
  if (g.k === 'poids' || g.k === 'maint') {
    add(T('Poids moyen', 'Average weight'), W.w1 != null ? `${dec1(W.w1)} ${U()}` : '—', W.w1 != null && W.w0 != null ? T(`${sg(W.w1 - W.w0)} depuis la semaine d’avant`, `${sg(W.w1 - W.w0)} since the week before`) : T(`${W.wn} ${W.wn > 1 ? 'pesées' : 'pesée'}`, `${W.wn} ${W.wn === 1 ? 'weigh-in' : 'weigh-ins'}`));
    if (g.k === 'poids' && W.pw) add(T('Ton rythme', 'Your pace'), W.rate != null ? T(`${sg(W.rate)} ${U()} par sem.`, `${sg(W.rate)} ${U()} a week`) : '—', T(`prévu ${sg(W.pw)}`, `planned ${sg(W.pw)}`));
    if (W.kcT) add(T('Calories', 'Calories'), W.fdN ? `${W.kc.toLocaleString(LOC())} kcal` : T('pas notées', 'not logged'), W.fdN ? T(`${W.fdN} ${W.fdN > 1 ? 'jours notés' : 'jour noté'}, objectif ${W.kcT.toLocaleString(LOC())}`, `${W.fdN} ${W.fdN > 1 ? 'days' : 'day'} logged, target ${W.kcT.toLocaleString(LOC())}`) : T(`objectif ${W.kcT.toLocaleString(LOC())} kcal`, `target ${W.kcT.toLocaleString(LOC())} kcal`));
    if (W.fdN && W.prT) add(T('Protéines', 'Protein'), `${W.pr} g`, T(`objectif ${W.prT} g`, `target ${W.prT} g`));
  }
  if (g.k === 'force') { const S1 = ojExSets(g.ex, W.a).filter(x => x.d <= W.b), best = S1.reduce((x, y) => !x || ojScore(g, y) > ojScore(g, x) ? y : x, null); add(esc(exerciseLabel(g.ex)), best ? (g.bw ? T(`${best.r} répétitions`, `${best.r} reps`) : `${DN(best.w)} ${U()} × ${best.r}`) : T('pas fait', 'not done'), best ? T('ta meilleure série', 'your best set') : ''); add(T('Chemin fait', 'Progress'), Math.round(o.P.p * 100) + ' %'); }
  if (g.k === 'course') { add(T('Sorties', 'Outings'), String(W.cdN || 0), W.km1 ? T(`${dec1(ojKmU(W.km1))} ${kmU()} en tout`, `${dec1(ojKmU(W.km1))} ${kmU()} total`) : ''); add(T('Plus longue sortie', 'Longest outing'), ojNum(g, Math.max(o.m.cur || 0, g.v0)), T(`objectif ${ojNum(g, g.v)}`, `goal ${ojNum(g, g.v)}`)); }
  if (g.k === 'regul') add(T('Semaines réussies', 'Weeks done'), T(`${o.P.okW || 0} sur ${g.w}`, `${o.P.okW || 0} of ${g.w}`));
  return `<div class="ojfacts">${L.join('')}</div>`;
}
function ojCiDraw() {
  const C = ojCiO, o = ojP(), box = $('#ojci'); if (!C || !o || !box) return; const g = o.g, W = C.W, by = ojBy();
  const head = shHead(T('Bilan de la semaine', 'Weekly check-in'), T(`Semaine du ${ojD(W.a)} au ${ojD(W.b)}`, `Week of ${ojD(W.a)} to ${ojD(W.b)}`));
  if (C.step === 1) {
    const up = g.k === 'poids' && g.v > g.v0, miss = W.sesP > 0 && W.ses < W.sesP;
    const qs = OJ_Q(up).map(([k, n, op]) => `<div class="ojq" data-q="${k}"><b>${n}</b><div class="ojqr" role="group" aria-label="${esc(n)}">${op.map((l, i) => `<button class="${C.q[k] === i ? 'on' : ''}" aria-pressed="${C.q[k] === i}" data-act="oj-q" data-k="${k}" data-v="${i}">${l}</button>`).join('')}</div>${C.pre[k] != null && C.pre[k] === C.q[k] ? `<span class="small muted ojpreh">${k === 'a' ? T('Proposé d’après ton journal alimentaire. Change-le si ce n’est pas ça.', 'Suggested from your food diary. Change it if that’s not right.') : T('Proposé d’après les douleurs notées dans Réglages.', 'Suggested from the pain logged in Settings.')}</span>` : ''}</div>`).join('');
    const ob = miss ? `<div class="ojq" data-q="o"><b>${T('Ce qui a bloqué tes entraînements', 'What got in the way of your workouts')}</b><div class="ojqr wrap" role="group">${OJ_OB().map(([k, l]) => `<button class="${C.q.o === k ? 'on' : ''}" aria-pressed="${C.q.o === k}" data-act="oj-q" data-k="o" data-v="${k}">${l}</button>`).join('')}</div></div>` : '';
    box.innerHTML = `${head}<div class="sbd ojci"><p class="ojstep">${T('Ta semaine en chiffres', 'Your week in numbers')}</p>${ojCiFacts(o, W)}
      <p class="ojstep">${T('Comment ça s’est passé', 'How it went')}</p>${qs}${ob}
      <label for="ojcix" class="ojlab">${T('Un mot pour ton coach (facultatif)', 'A note for your coach (optional)')}</label><textarea id="ojcix" class="short" maxlength="300" placeholder="${T('Ce qui a bien été, ce qui a été dur…', 'What went well, what was hard…')}">${esc(C.x)}</textarea></div>
      <div class="sft"><button class="btn primary block" data-act="oj-ci-go">${T('Voir le mot de mon coach', 'See my coach’s take')}</button></div>`;
    ojFill(box); return;
  }
  const c = ojCiOf(C.wk); if (!c) { C.step = 1; ojCiDraw(); return; }
  const v = {code: c.c, adj: c.j || null, focus: c.fo, flags: c.fl || [], tone: c.tn || 'ok'}, tx = ojVdTxt(v, o, W, c), fo = OJ_FO()[v.focus] || OJ_FO().continuer, pt = by === 'pt' ? ptC() : null;
  const flags = (v.flags || []).filter(f => !(f === 'douleur' && v.code === 'douleur') && f !== 'vite').map(f => `<div class="ojnote">${ic('alert', 16)}<span>${f === 'douleur' ? T('Tu as noté une douleur. Règle-la dans Réglages pour que tes exercices s’adaptent, et consulte si elle dure.', 'You reported pain. Set it in Settings so your exercises adapt, and see someone if it lasts.') + ` <button class="linkbtn small" data-act="oj-go" data-v="hurt">${T('Noter ma douleur', 'Log my pain')}</button>` : T('Ton volume de cardio a monté de plus de 35 % d’un coup. Garde le même volume cette semaine pour éviter une blessure.', 'Your cardio volume jumped more than 35% at once. Keep the same volume this week to avoid an injury.')}</span></div>`).join('');
  const live = C.wk === coachWkKey();
  const adj = v.adj ? `<div class="ojadj${c.ok != null || !live ? ' done' : ''}"><span class="small muted">${T('Ce que je te propose', 'What I suggest')}</span><b>${ojAdjTxt(v.adj, W)}</b>
      ${c.ok == null && !live ? `<p class="small muted" style="margin:8px 0 0">${T('Cette proposition est restée sans réponse : rien n’a changé.', 'This suggestion went unanswered: nothing changed.')}</p>` : c.ok == null ? `<div class="row" style="gap:8px;margin-top:10px"><button class="btn primary" style="flex:1" data-act="oj-adj" data-v="1">${T('Oui, applique', 'Yes, apply it')}</button><button class="btn" style="flex:1" data-act="oj-adj" data-v="0">${T('Non, garde mon plan', 'No, keep my plan')}</button></div><p class="small muted" style="margin:8px 0 0">${T('Rien ne change tant que tu n’as pas dit oui.', 'Nothing changes until you say yes.')}</p>` : `<p class="small" style="margin:8px 0 0">${c.ok ? ic('check', 14) + ' ' + T('Appliqué.', 'Applied.') : T('Tu as gardé ton plan. C’est noté.', 'You kept your plan. Noted.')}</p>`}</div>` : '';
  const crisis = c.x && crisisHit(c.x) ? crisisCard() : '';
  let auto = ''; try { const np = (g.k === 'poids' || g.k === 'maint') && C.wk === coachWkKey() ? nutriPlan() : null; if (np && !np.miss && np.tdSrc === 'r' && np.chk && !(S.settings.fdGoal && S.settings.fdGoal.on)) auto = `<div class="ojnote info">${ic('refresh', 16)}<span>${T(`Ton plan nutrition s’est recalculé avec ta vraie dépense, mesurée par ton journal et tes pesées : ${np.chk.from.toLocaleString(LOC())} → ${np.chk.to.toLocaleString(LOC())} kcal par jour cette semaine.`, `Your nutrition plan recalculated from your real expenditure, measured by your diary and weigh-ins: ${np.chk.from.toLocaleString(LOC())} → ${np.chk.to.toLocaleString(LOC())} kcal a day this week.`)}</span></div>`; } catch (e) {}
  const send = pt && (live || c.pt) ? `<div class="card ojsend"><b>${T(`Ce que ${esc(pt.n)} reçoit`, `What ${esc(pt.n)} gets`)}</b><p class="small muted" style="margin:4px 0 0">${esc(ojPtNote(c, pt)) || T('Tes notes de la semaine.', 'Your ratings for the week.')}</p>${c.pt ? `<p class="small" style="margin:8px 0 0">${ic('check', 14)} ${T('Envoyé.', 'Sent.')}</p>` : `<button class="btn primary block" data-act="oj-ci-pt" style="margin-top:10px">${T(`Envoyer à ${esc(pt.n)}`, `Send to ${esc(pt.n)}`)}</button>`}</div>` : '';
  box.innerHTML = `${head}<div class="sbd ojci"><div class="ojmsg ${v.tone}"><div class="row" style="gap:10px;align-items:center;margin-bottom:8px">${pt ? ptAv(pt.n) : ojAv()}<b>${pt ? T('Constat de l’appli', 'What the app sees') : esc(coachNm())}</b></div><h3>${tx.h}</h3><p>${tx.t}</p>${pt ? `<p class="small muted">${T(`C’est ${esc(pt.n)} qui ajuste ton plan : l’appli ne change rien de son côté.`, `${esc(pt.n)} adjusts your plan: the app changes nothing on its own.`)}</p>` : ''}</div>
      ${crisis}${flags}${adj}${auto}
      <div class="ojfocus solo"><span class="small muted">${T('Ton focus cette semaine', 'Your focus this week')}</span><b>${fo[0]}</b><span class="small">${ojNb(fo[1])}</span></div>${send}
      <button class="btn block" data-act="oj-ci-ai" style="margin-top:12px">${ic('bot', 16)} ${T('En parler avec le coach', 'Talk it over with the coach')}</button>
      ${live ? `<button class="linkbtn small" data-act="oj-ci-redo" style="margin-top:10px">${T('Changer mes réponses', 'Change my answers')}</button>` : ''}</div>
    <div class="sft"><button class="btn primary block" data-act="oj-ci-done">${T('Terminer', 'Done')}</button></div>`;
  ojFill(box);
}
/* Le mot du coach pour un verdict : {h (titre), t (texte)} */
function ojVdTxt(v, o, W, c) {
  const g = o.g, up = g.k === 'poids' && g.v > g.v0, sg = x => dec1(Math.abs(x)), pt = ojBy() === 'pt', kc = W.kcT || 0, d = v.adj && v.adj.k === 'kcal' ? Math.abs(v.adj.d) : 0;
  const days = n => T(`${n} ${n > 1 ? 'jours' : 'jour'}`, `${n} ${n > 1 ? 'days' : 'day'}`), ex = g.ex ? esc(exerciseLabel(g.ex)) : '';
  const M = {
    bien: () => [T('Dans les temps', 'On track'), g.k === 'poids' ? (W.rate != null ? (up ? T(`Ton poids monte d’environ ${sg(W.rate)} ${U()} par semaine, comme prévu. On garde le plan.`, `Your weight is going up about ${sg(W.rate)} ${U()} a week, as planned. We keep the plan.`) : T(`Ton poids descend d’environ ${sg(W.rate)} ${U()} par semaine, comme prévu. On ne change rien : c’est exactement ce qu’on veut.`, `Your weight is coming down about ${sg(W.rate)} ${U()} a week, as planned. We change nothing: that’s exactly what we want.`)) : T('Tout suit le plan. On ne change rien.', 'Everything is on plan. We change nothing.'))
      : g.k === 'force' ? T(`Ta force avance et tu fais ${ex} régulièrement. On garde le cap.`, `Your strength is moving and you’re doing ${ex} regularly. We stay the course.`)
      : g.k === 'course' ? T('Tes sorties s’enchaînent. Allonge la plus longue un peu à la fois.', 'Your outings are adding up. Lengthen the longest one a little at a time.')
      : W.sesP > 0 ? T(`${days(W.ses)} sur ${W.sesP} : semaine réussie. C’est comme ça qu’on y arrive.`, `${W.ses} of ${days(W.sesP)}: week done. That’s how you get there.`) : T('Rien n’était prévu la semaine passée. On repart cette semaine.', 'Nothing was planned last week. We start again this week.')],
    peser: () => [T('Pas assez de pesées', 'Not enough weigh-ins'), T('Avec moins de deux pesées dans la semaine, je ne peux pas savoir où tu en es vraiment. Je ne change rien. Cette semaine : trois pesées, le matin.', 'With fewer than two weigh-ins in the week, I can’t really tell where you stand. I’m changing nothing. This week: three weigh-ins, in the morning.')],
    eau: () => [T('Départ rapide, c’est normal', 'A fast start is normal'), T('Les premières semaines, on perd surtout de l’eau : la balance descend vite. On garde le plan et on juge le vrai rythme dans une ou deux semaines.', 'In the first weeks you mostly lose water: the scale drops fast. We keep the plan and judge the real pace in a week or two.')],
    attendre: () => [T('Une semaine lente, ça arrive', 'A slow week happens'), g.k === 'maint' ? T('Ton poids est un peu au-dessus de la zone. Une semaine ne veut rien dire : on regarde la prochaine avant de toucher à quoi que ce soit.', 'Your weight is a bit above the range. One week means nothing: we look at the next one before touching anything.') : up ? T('Ton poids a peu monté cette semaine. On attend une semaine de plus avant de toucher au plan.', 'Your weight barely went up this week. We wait one more week before touching the plan.') : T('La balance a peu bougé cette semaine. L’eau, le sel et les hormones font ça souvent. Tu as suivi ton plan : on ne change rien et on regarde la semaine prochaine.', 'The scale barely moved this week. Water, salt and hormones often do that. You followed your plan: we change nothing and look again next week.')],
    lent: () => [T('Deux semaines lentes', 'Two slow weeks'), T(`Ça fait deux semaines que ton poids descend moins vite que prévu, et tu suis bien ton plan. Je te propose d’enlever ${d} kcal par jour. C’est petit, exprès.`, `For two weeks your weight has come down slower than planned, and you’re following your plan. I suggest cutting ${d} kcal a day. It’s small on purpose.`)],
    lentauto: () => [T('Deux semaines lentes', 'Two slow weeks'), T('Ton plan se recalcule déjà chaque semaine avec ta vraie dépense : il va s’ajuster automatiquement. De ton côté, ajoute un peu de mouvement : 20 minutes de marche par jour font une vraie différence.', 'Your plan already recalculates every week from your real expenditure: it will adjust on its own. On your side, add a little movement: 20 minutes of walking a day makes a real difference.')],
    plancher: () => [T('On ne descend pas plus bas', 'We don’t go lower'), T(`Tes calories sont déjà au plus bas que je recommande. Je n’enlève rien. Pour avancer : plus de mouvement dans la journée, ou un peu plus de temps pour ton objectif.`, `Your calories are already as low as I recommend. I’m cutting nothing. To move forward: more movement in your day, or a bit more time for your goal.`)],
    suivre: () => [T('On règle d’abord le quotidien', 'First we fix the day-to-day'), W.sesP >= 2 && W.ses < W.sesP / 2 && c.q.a !== 2 ? T('Il a manqué des entraînements cette semaine. Je ne touche pas à ton alimentation : on remet d’abord tes séances en place.', 'Some workouts were missed this week. I’m not touching your food: first we get your sessions back in place.') : T('Le plan a été difficile à suivre cette semaine. Le rendre plus dur ne servirait à rien : on le rend plus simple. Je ne touche pas à tes calories.', 'The plan was hard to follow this week. Making it harder would be pointless: we make it simpler. I’m not touching your calories.')],
    ralentir: () => [T('Un rythme plus doux', 'A gentler pace'), T('Deux semaines que le plan est dur à suivre et que la motivation est basse. Un rythme plus doux, tenu jusqu’au bout, bat un rythme rapide abandonné. Je te propose de ralentir : tu manges un peu plus, et la date recule.', 'For two weeks the plan has been hard to follow and motivation is low. A gentler pace you finish beats a fast one you drop. I suggest slowing down: you eat a little more, and the date moves back.')],
    rapide: () => [T('Un peu plus vite que prévu', 'A bit faster than planned'), v.adj ? T('Tu perds un peu plus vite que le plan, et tu le sens. Je te propose 100 kcal de plus par jour pour garder ton énergie et ton muscle.', 'You’re losing a bit faster than the plan, and you can feel it. I suggest 100 more kcal a day to keep your energy and muscle.') : T('Tu perds un peu plus vite que le plan, sans danger, et tu te sens bien. On garde, avec des protéines à chaque repas.', 'You’re losing a bit faster than the plan, safely, and you feel good. We keep it, with protein at every meal.')],
    vite: () => [T('Tu perds trop vite', 'You’re losing too fast'), T(`Tu perds environ ${dec1(Math.abs(W.rate / W.bw * 100))} % de ton poids par semaine. Au-delà de 1 %, on perd du muscle et de l’énergie.`, `You’re losing about ${dec1(Math.abs(W.rate / W.bw * 100))}% of your weight a week. Past 1%, you lose muscle and energy.`) + ' ' + (pt ? T('Dis-le à ton entraîneur dès maintenant.', 'Tell your coach right away.') : v.adj ? T(`Je te propose ${d} kcal de plus par jour.`, `I suggest ${d} more kcal a day.`) : T('Ton plan va remonter automatiquement avec ta vraie dépense. D’ici là, mange un peu plus.', 'Your plan will come back up on its own with your real expenditure. Until then, eat a little more.'))],
    epuise: () => [T('Ton corps demande une pause', 'Your body is asking for a break'), T('Fatigue, faim ou sommeil difficiles : ce sont les signes d’un déficit qui pèse. Je ne coupe rien. Je te propose une semaine de maintien : tu manges à ta dépense pendant 7 jours, puis on reprend. On ne perd pas de terrain, on recharge.', 'Tired, hungry or sleeping badly: these are signs the deficit is weighing on you. I’m cutting nothing. I suggest a maintenance week: you eat at your expenditure for 7 days, then we resume. You lose no ground, you recharge.')],
    fatigue: () => [T('D’abord récupérer', 'Recover first'), g.k === 'force' ? T('Tu es fatigué et la récupération ne suit pas. Une semaine plus légère te fera repartir plus fort.', 'You’re tired and recovery isn’t keeping up. A lighter week will get you going stronger.') : g.k === 'course' ? T('Tu es fatigué. Cette semaine : des sorties faciles seulement, et une de moins si ton corps le demande.', 'You’re tired. This week: easy outings only, and one fewer if your body asks for it.') : T('Tu es à plat, et ce n’est pas ton alimentation qui t’épuise. Cette semaine, la priorité est le sommeil et le stress. Je ne change rien au plan.', 'You’re drained, and it isn’t your eating that’s wearing you out. This week the priority is sleep and stress. I’m changing nothing in the plan.')],
    fatigue2: () => [T('Encore à plat', 'Still drained'), T('Tu sors d’une semaine de maintien et la fatigue est encore là. Un rythme plus doux te conviendra mieux pour la suite. Si ça dure, parles-en à un professionnel de la santé.', 'You’re just out of a maintenance week and the fatigue is still there. A gentler pace will suit you better from here. If it lasts, talk to a health professional.')],
    longue: () => [T('12 semaines de suite', '12 weeks in a row'), T('Ça fait 12 semaines que tu es en déficit. Le corps et la tête ont besoin d’une pause : je te propose une semaine au maintien. Ensuite on reprend, et ça descend souvent mieux après.', 'You’ve been in a deficit for 12 weeks. Body and mind need a break: I suggest a week at maintenance. Then we resume, and it often comes down better afterward.')],
    bas: () => [T('On arrête la perte ici', 'We stop the loss here'), T('Ton poids est maintenant bas pour ta taille. Continuer à descendre ne serait pas sain. Je te propose de passer au maintien : garder ce poids, et bâtir de la force.', 'Your weight is now low for your height. Going lower wouldn’t be healthy. I suggest switching to maintenance: hold this weight, and build strength.')],
    retour: () => [T('On reprend le plan', 'Back to the plan'), T('Ta semaine de maintien est finie. La balance a pu monter un peu : c’est de l’eau, pas du gras. Tes calories reviennent au plan, et on juge la suite la semaine prochaine.', 'Your maintenance week is over. The scale may have gone up a little: that’s water, not fat. Your calories go back to the plan, and we judge what’s next in a week.')],
    gras: () => [T('Ça monte vite', 'It’s going up fast'), T('Ton poids monte plus vite que prévu : une partie serait du gras.', 'Your weight is going up faster than planned: some of it would be fat.') + (v.adj ? ' ' + T('Je te propose d’enlever 100 kcal par jour.', 'I suggest cutting 100 kcal a day.') : '')],
    manger: () => [T('Il faut manger plus', 'You need to eat more'), T('Deux semaines que ton poids monte peu, et tu suis ton plan.', 'For two weeks your weight has barely gone up, and you’re following your plan.') + (v.adj ? ' ' + T('Je te propose 150 kcal de plus par jour.', 'I suggest 150 more kcal a day.') : ' ' + T('Ton plan va s’ajuster automatiquement avec ta vraie dépense.', 'Your plan will adjust on its own with your real expenditure.'))],
    stable: () => [T('Stable', 'Stable'), T('Ton poids reste dans la zone. C’est exactement le but du maintien : rien à changer.', 'Your weight is staying in range. That’s exactly the point of maintenance: nothing to change.')],
    descend: () => [T('Tu descends encore', 'You’re still dropping'), T('Ton poids continue de baisser alors qu’on veut le garder.', 'Your weight keeps dropping when we want to hold it.') + (v.adj ? ' ' + T('Je te propose 150 kcal de plus par jour.', 'I suggest 150 more kcal a day.') : ' ' + T('Mange un peu plus cette semaine.', 'Eat a little more this week.'))],
    remonte: () => [T('Ça remonte', 'It’s creeping up'), T('Deux semaines au-dessus de la zone.', 'Two weeks above the range.') + (v.adj ? ' ' + T('Je te propose d’enlever 100 kcal par jour, pas plus.', 'I suggest cutting 100 kcal a day, no more.') : ' ' + T('Ajoute un peu de marche chaque jour.', 'Add a little walking each day.'))],
    douleur: () => [T('La douleur d’abord', 'Pain comes first'), T('Tu as noté une douleur. On ne force pas dessus : note-la dans l’appli pour que tes exercices s’adaptent, et consulte si elle dure ou si elle est vive.', 'You reported pain. We don’t push through it: log it in the app so your exercises adapt, and see someone if it lasts or is sharp.') + ` <button class="linkbtn small" data-act="oj-go" data-v="hurt">${T('Noter ma douleur', 'Log my pain')}</button>`],
    pratique: () => g.k === 'course' ? [T('Pas de sortie cette semaine', 'No outing this week'), T('Aucune sortie la semaine passée. La distance se construit sortie après sortie : deux cette semaine, même courtes.', 'No outing last week. Distance is built one outing at a time: two this week, even short ones.')] : [T('Il manque l’exercice visé', 'The target exercise is missing'), W.exD == null ? T(`Tu n’as pas encore fait ${ex}. Pour progresser dessus, il faut le pratiquer : une à deux fois cette semaine.`, `You haven’t done ${ex} yet. To progress on it you have to practise it: once or twice this week.`) : T(`Tu n’as pas fait ${ex} depuis ${W.exD} jours. Pour progresser dessus, il faut le pratiquer : une à deux fois cette semaine.`, `You haven’t done ${ex} for ${W.exD} days. To progress on it you have to practise it: once or twice this week.`)],
    plateau: () => [T('Un plateau', 'A plateau'), T('Trois semaines sans progrès sur ton exercice. C’est normal et ça se débloque.', 'Three weeks without progress on your exercise. It’s normal and it breaks.') + ' ' + (v.adj ? T('Je te propose une semaine de décharge, puis on repart.', 'I suggest a deload week, then we go again.') : T('Cette semaine, change un peu la recette : plus de répétitions avec une charge plus légère.', 'This week, change the recipe a little: more reps with a lighter weight.'))],
    patience: () => [T('Ça avance, moins vite que la ligne', 'Moving, slower than the line'), T('Tu progresses, mais moins vite que prévu pour la date. On continue comme ça : on fera le point sur la date si l’écart reste.', 'You’re progressing, but slower than planned for the date. We keep going: we’ll revisit the date if the gap stays.')],
    manque: () => [T('Semaine manquée', 'A missed week'), T(`${days(W.ses)} sur ${W.sesP} la semaine passée. Ça arrive à tout le monde, et rien n’est perdu : on repart cette semaine.`, `${W.ses} of ${days(W.sesP)} last week. It happens to everyone, and nothing is lost: we go again this week.`)],
    baisser: () => [T('On vise plus petit', 'We aim smaller'), T(`Deux semaines manquées de suite. Mieux vaut ${days(v.adj ? v.adj.n : g.n)} tenus que ${days(g.n)} manqués.`, `Two missed weeks in a row. ${days(v.adj ? v.adj.n : g.n)} you hold beat ${days(g.n)} you miss.`)],
    adapter: () => [T('Le programme ne colle plus', 'The program no longer fits'), T('Deux semaines que les séances prévues ne rentrent pas dans ta vie. Demande à ton coach d’adapter les prochaines semaines.', 'For two weeks the planned sessions haven’t fit your life. Ask your coach to adapt the coming weeks.')]
  };
  const x = (M[v.code] || M.bien)(); return {h: x[0], t: ojNb(x[1]), kc};
}
/* L'ajustement proposé, en une phrase */
function ojAdjTxt(j, W) {
  if (j.k === 'kcal') { const to = W.kcT ? Math.round((W.kcT + j.d) / 10) * 10 : 0; return j.d > 0 ? T(`Ajouter ${j.d} kcal par jour${to ? ` (${to.toLocaleString(LOC())} kcal)` : ''}`, `Add ${j.d} kcal a day${to ? ` (${to.toLocaleString(LOC())} kcal)` : ''}`) : T(`Enlever ${-j.d} kcal par jour${to ? ` (${to.toLocaleString(LOC())} kcal)` : ''}`, `Cut ${-j.d} kcal a day${to ? ` (${to.toLocaleString(LOC())} kcal)` : ''}`); }
  if (j.k === 'maint') return T('Une semaine de maintien : 7 jours à ta dépense, puis on reprend', 'A maintenance week: 7 days at your expenditure, then we resume');
  if (j.k === 'pace') return T('Passer à un rythme plus doux (la date recule)', 'Switch to a gentler pace (the date moves back)');
  if (j.k === 'ses') return T(`Passer à ${j.n} ${j.n > 1 ? 'jours' : 'jour'} d’entraînement par semaine`, `Switch to ${j.n} training ${j.n > 1 ? 'days' : 'day'} a week`);
  if (j.k === 'deload') return T('Une semaine de décharge : charges à 90 % jusqu’à la fin de la semaine', 'A deload week: weights at 90% until the end of the week');
  if (j.k === 'stop') return T('Arrêter la perte et passer au maintien', 'Stop the loss and switch to maintenance');
  return '';
}
/* Une ligne de résumé pour la liste des bilans */
function ojCiSum(c) { const o = ojP(); if (!o) return ''; let h = ''; try { h = ojVdTxt({code: c.c, adj: c.j}, o, {}, c).h; } catch (e) { h = ''; } return h + (c.j ? ' · ' + (c.ok ? T('ajustement appliqué', 'adjustment applied') : c.ok === 0 ? T('plan gardé', 'plan kept') : T('proposition en attente', 'suggestion pending')) : ''); }
/* Enregistrer les réponses et calculer le mot du coach */
function ojCiSave() {
  const C = ojCiO, o = ojP(), s = ojS(); if (!C || !o || !s) return false;
  C.x = String(($('#ojcix') || {}).value || '').trim().slice(0, 300);
  const up = o.g.k === 'poids' && o.g.v > o.g.v0, need = OJ_Q(up).map(q => q[0]).filter(k => C.q[k] == null), miss = C.W.sesP > 0 && C.W.ses < C.W.sesP && !C.q.o;
  if (need.length || miss) { const el = document.querySelector(`#ojci .ojq[data-q="${need[0] || 'o'}"]`); if (el) { el.scrollIntoView({block: 'center', behavior: 'smooth'}); el.classList.add('miss'); setTimeout(() => el.classList.remove('miss'), 1600); } const n = need.length + (miss ? 1 : 0); toast(T(`Il reste ${n} ${n > 1 ? 'questions' : 'question'}`, `${n} ${n > 1 ? 'questions' : 'question'} left`), false); return false; }
  const old = ojCiOf(C.wk), H = ojCis().filter(c => c.w < C.wk);
  let fragile = false; try { fragile = o.g.k === 'poids' && o.g.v < o.g.v0 && nFragileNow(); } catch (e) {}
  const v = SuiviRules.verdict(o.g, o.P, C.W, C.q, H, {by: ojBy(), fragile});
  const row = {w: C.wk, t: Date.now(), q: {...C.q}, x: C.x, c: v.code, fo: v.focus, tn: v.tone, ...(v.flags.length ? {fl: v.flags} : {}), ...(v.adj ? {j: v.adj} : {}), ...(v.pt ? {pt1: 1} : {})};
  if (old && old.ok != null && JSON.stringify(old.j || null) === JSON.stringify(row.j || null)) row.ok = old.ok; /* même proposition déjà réglée : on ne la repose pas */
  if (old && old.ok === 1) { row.j = old.j; row.ok = 1; row.c = old.c; row.tn = old.tn; row.fo = old.fo; } /* un ajustement déjà appliqué cette semaine reste : jamais deux dans la même semaine */
  if (old && old.pt) row.pt = old.pt;
  s.ci = [...ojCis().filter(c => c.w !== C.wk), row].sort((a, b) => a.w.localeCompare(b.w)).slice(-OJ_CI);
  save(); try { coachRs(); } catch (e) {}
  return true;
}
/* Mode Aventure : faire son bilan de la semaine = 10 Or et 2 herbes, comme répondre à un suivi du coach (même récompense du jour, jamais deux fois).
   Donnée en quittant le bilan, quelle que soit la réponse à l'ajustement : on récompense l'habitude du bilan, jamais le fait d'accepter de manger moins. */
function ojRew() { try { if (!GAME()) return; if (giveGold('coach', cToday(), 10, T('+10 Or et 2 herbes : bilan de la semaine fait', '+10 Gold and 2 herbs: weekly check-in done'))) { matGain('herb', 2); save(); } } catch (e) {} }
/* Appliquer l'ajustement accepté */
function ojKcalAdd(d) {
  const g = S.settings.fdGoal, lim = ojFloor(), fix = k => Math.round((d < 0 ? Math.max(lim, k + d) : k + d) / 10) * 10;
  if (g && g.on && +g.kcal > 0) {
    let p = null, o = null; try { p = progOn(); o = p && p.v === 2 && (p.nu || []).length ? ProgRules.dayOf(p.a, p.w, ojToday()) : null; } catch (e) {}
    if (o) { p.nu.forEach(n => { if (n.b >= o.w) n.kcal = fix(n.kcal); }); p.nk = ''; pgNut(true); return; }
    const nk = fix(+g.kcal); if (g.mode !== '%') g.c = Math.max(0, Math.round((+g.c || 0) + (nk - g.kcal) / 4)); g.kcal = nk; return;
  }
  const A = S.settings.kAdj = S.settings.kAdj || {v: 0}; A.v = Math.max(-500, Math.min(500, (+A.v || 0) + d)); A.t = Date.now(); A.last = d; A.d = ojToday(); delete S.settings.nck;
}
/* La ligne prévue repart d'où la personne est (le chemin déjà fait reste) */
function ojReline(d) { const s = ojS(), o = ojP(); if (!s || !o) return; if (s.k === 'poids' && S.settings.wGoal) s.pc = S.settings.wGoal.p ?? 1; if (s.k !== 'course') { ['v0', 'v'].forEach(k => { if (s[k] != null) s[k] = ojCv(s[k], s.u); }); if (s.u) s.u = U(); } s.la = ojToday(); s.lv = Math.max(o.m.cur || 0, 0) || (s.k === 'course' ? +s.v0 : ojCv(s.v0, s.u)); s.d = d; if (s.k === 'poids' && S.settings.wGoal) S.settings.wGoal.d = d; }
function ojApply(c) {
  const s = ojS(), j = c.j, t = ojToday(), o = ojP(); if (!s || !j || !o) return '';
  if (j.k === 'kcal') { ojKcalAdd(j.d); return j.d > 0 ? T(`+${j.d} kcal par jour : c’est appliqué`, `+${j.d} kcal a day: applied`) : T(`−${-j.d} kcal par jour : c’est appliqué`, `−${-j.d} kcal a day: applied`); }
  if (j.k === 'maint') { s.pz = {a: t, b: fdShift(t, (+j.days || 7) - 1)}; delete S.settings.nck; return T(`Semaine de maintien jusqu’au ${ojD(s.pz.b)}`, `Maintenance week until ${ojD(s.pz.b)}`); }
  if (j.k === 'pace') { const g = S.settings.wGoal; if (!g) return ''; g.p = Math.max(0, (g.p ?? 1) - 1); delete S.settings.nck; ojReline(fdShift(t, 7 * ojWeeksFor(o.m.cur || o.g.v0, o.g.v, g.p).weeks)); return T(`Rythme plus doux : arrivée prévue le ${ojD(s.d)}`, `Gentler pace: planned finish ${ojD(s.d)}`); }
  if (j.k === 'ses') { s.nh = [...(Array.isArray(s.nh) ? s.nh : []), [coachWkKey(), +s.n || 3]].slice(-8); s.n = Math.max(1, +j.n || 1); return T(`${s.n} ${s.n > 1 ? 'jours' : 'jour'} par semaine à partir de maintenant`, `${s.n} ${s.n > 1 ? 'days' : 'day'} a week from now on`); }
  if (j.k === 'deload') { const wk = coachWkKey(); S.coachDl = wk; S.settings.deload = {pct: 10, until: fdShift(wk, 6)}; return T('Semaine de décharge : charges −10 % jusqu’à la fin de la semaine', 'Deload week: weights −10% until the end of the week'); }
  if (j.k === 'stop') { const cur = o.m.cur || o.g.v; c.ok = 1; ojClose('stop'); delete S.settings.wGoal; S.settings.obj = 'fit'; delete S.settings.nck; ojStart({k: 'maint', v: cur, u: U(), w: 4}); return T('Tu passes au maintien', 'You’re switching to maintenance'); }
  return '';
}
/* Ce que l'entraîneur reçoit : les notes vont dans son bilan habituel (1 à 5), le reste en une ligne */
function ojPtNote(c, pt) {
  const q = c.q || {}, lab = (k, i) => { const x = OJ_Q(false).find(y => y[0] === k); return x ? `${x[1].replace(/^(Ton|Ta|Tes|Des|Your|Any) /, '').replace(/^./, m => m.toUpperCase())}${CLN()} ${x[2][i].toLowerCase()}` : ''; };
  const L = ['f', 'r', 'v'].filter(k => q[k] != null).map(k => lab(k, q[k])); if (q.p != null && +((pt || {}).sh || {}).h) L.push(lab('p', q.p)); if (q.o) L.push(T('Blocage', 'Obstacle') + CLN() + ' ' + (OJ_OB().find(x => x[0] === q.o) || ['', ''])[1].toLowerCase());
  return (L.join(' · ') + (c.x ? (L.length ? '. ' : '') + c.x : '')).slice(0, 400);
}
function ojPtSend(c) {
  const pt = ptC(); if (!pt || pt.stop) return; const q = c.q || {}, up = v => v == null ? 0 : [5, 3, 1][v], wk = calendarWeekKey(new Date());
  const row = {wk, t: Date.now(), e: up(q.e), s: up(q.s), f: up(q.a), m: q.m == null ? 0 : [1, 3, 5][q.m], x: ojPtNote(c, pt)};
  pt.ci = [...(pt.ci || []).filter(x => x.wk !== wk), row].slice(-8); c.pt = Date.now(); save();
  ptSync(true).then(ok => { if (ok) ptPing(pt.u, 'b'); return ok; }).then(ok => toast(ok ? T('Bilan envoyé', 'Check-in sent') : T('Il sera envoyé quand tu seras en ligne', 'It will be sent when you’re online'))).catch(() => {});
}
/* Tout envoyer au coach (IA) pour en parler : facultatif, l'appli marche sans */
function ojCiAi(c) {
  const o = ojP(); if (!o) return; const g = o.g, W = ojWeek(g, c.w), tx = ojVdTxt({code: c.c, adj: c.j}, o, W, c), q = c.q || {}, up = g.k === 'poids' && g.v > g.v0;
  const ans = OJ_Q(up).filter(x => q[x[0]] != null).map(x => `${x[1]}${CLN()} ${x[2][q[x[0]]].toLowerCase()}`).join(' ; ');
  const num = [W.sesP ? T(`entraînements ${W.ses} jours sur ${W.sesP}`, `workouts ${W.ses} of ${W.sesP} days`) : '', W.w1 != null ? T(`poids moyen ${dec1(W.w1)} ${U()}`, `average weight ${dec1(W.w1)} ${U()}`) : '', W.rate != null ? T(`rythme ${dec1(W.rate)} ${U()} par semaine (prévu ${dec1(W.pw || 0)})`, `pace ${dec1(W.rate)} ${U()} a week (planned ${dec1(W.pw || 0)})`) : '', W.fdN ? T(`alimentation notée ${W.fdN} jours, moyenne ${W.kc} kcal (objectif ${W.kcT})`, `food logged ${W.fdN} days, average ${W.kc} kcal (target ${W.kcT})`) : ''].filter(Boolean).join(', ');
  const strip = t => String(t).replace(/<[^>]+>/g, '');
  closeAll();
  coachAsk(T('Mon bilan de la semaine', 'My weekly check-in'), T(`Voici mon bilan de la semaine pour mon objectif « ${ojTitle(g)} » (${Math.round(o.P.p * 100)} % du chemin, semaine ${o.P.wkN}). Chiffres : ${num || 'peu de données'}. Mes réponses : ${ans}.${c.x ? ` Mon mot : « ${c.x} ».` : ''} Le bilan de l'appli a conclu : « ${tx.h}. ${strip(tx.t)} »${c.j ? ` Ajustement proposé : ${ojAdjTxt(c.j, W)}${c.ok ? ' (accepté)' : c.ok === 0 ? ' (refusé)' : ''}.` : ''} Explique-moi ce bilan en mots simples, puis donne-moi 2 ou 3 conseils concrets pour cette semaine. Ne change pas toi-même mes calories : c'est le bilan qui les règle.`,
    `Here is my weekly check-in for my goal “${ojTitle(g)}” (${Math.round(o.P.p * 100)}% of the way, week ${o.P.wkN}). Numbers: ${num || 'little data'}. My answers: ${ans}.${c.x ? ` My note: “${c.x}”.` : ''} The app's check-in concluded: “${tx.h}. ${strip(tx.t)}”${c.j ? ` Suggested adjustment: ${ojAdjTxt(c.j, W)}${c.ok ? ' (accepted)' : c.ok === 0 ? ' (declined)' : ''}.` : ''} Explain this check-in in plain words, then give me 2 or 3 concrete tips for this week. Don't change my calories yourself: the check-in sets them.`), {big: 1, k: 'week'});
}
function ojActCi(act, b) {
  const C = ojCiO, v = b.dataset.v;
  switch (act) {
    case 'oj-ci': closeAll(); ojCiOpen(); return true;
    case 'oj-ci-see': closeAll(); ojCiOpen(b.dataset.w, 1); return true;
    case 'oj-q': if (C) { const k = b.dataset.k; C.q[k] = k === 'o' ? v : +v; b.parentElement.querySelectorAll('button').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); }); const h = b.closest('.ojq').querySelector('.ojpreh'); if (h) h.remove(); } return true;
    case 'oj-ci-go': if (C && ojCiSave()) { C.step = 2; ojCiDraw(); const bd = document.querySelector('#ojci .sbd'); if (bd) bd.scrollTop = 0; } return true;
    case 'oj-ci-redo': if (C && C.wk === coachWkKey()) { C.x = (ojCiOf(C.wk) || {}).x || C.x; C.step = 1; ojCiDraw(); } return true;
    case 'oj-adj': { const c = C && ojCiOf(C.wk); if (!c || !c.j || c.ok != null || C.wk !== coachWkKey()) return true; if (v === '1') { const m = ojApply(c); if (c.j && c.j.k !== 'stop') c.ok = 1; save(); RC = {}; try { coachRs(); } catch (e) {} if (m) toast(m); if (!ojOn() || c.j.k === 'stop') { closeAll(); render(); return true; } } else { c.ok = 0; save(); } ojCiDraw(); return true; }
    case 'oj-ci-pt': { const c = C && ojCiOf(C.wk); if (c) { ojPtSend(c); ojCiDraw(); } return true; }
    case 'oj-ci-ai': { const c = C && ojCiOf(C.wk); if (c) ojCiAi(c); return true; }
    case 'oj-ci-done': { const done = !!(C && ojCiOf(C.wk)); closeAll(); render(); if (done) ojRew(); return true; }
  }
  return false;
}
