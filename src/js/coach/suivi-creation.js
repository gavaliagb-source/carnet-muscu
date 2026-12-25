/* ===================== Suivi d'objectif : choisir son objectif =====================
   Trois étapes : ce que tu veux, la cible (vérifiée par SuiviRules.checkGoal : un objectif dangereux ne démarre pas), puis comment tu veux être suivi.
   ojStart écrit S.suivi ; l'objectif de poids écrit aussi S.settings.wGoal et S.settings.obj, que le plan nutrition lit. */
let ojN = null;
const OJ_K = () => [
  ['perte', 'flame', T('Perdre du poids', 'Lose weight'), T('Un poids visé, un rythme sain, des calories qui suivent', 'A target weight, a healthy pace, calories that follow')],
  ['prise', 'dumbbell', T('Prendre du poids et du muscle', 'Gain weight and muscle'), T('Monter lentement pour bâtir du muscle, pas du gras', 'Go up slowly to build muscle, not fat')],
  ['force', 'zap', T('Devenir plus fort sur un exercice', 'Get stronger on one lift'), T('Une charge et un nombre de répétitions à atteindre', 'A weight and a rep count to reach')],
  ['course', 'heartp', T('Aller plus loin en cardio', 'Go farther in cardio'), T('Une distance à faire d’un coup : course, marche ou vélo', 'A distance in one go: run, walk or bike')],
  ['regul', 'calendar', T('M’entraîner régulièrement', 'Train regularly'), T('Un nombre de jours par semaine, tenu semaine après semaine', 'A number of days a week, held week after week')]];
const ojNumIn = id => { const v = parseFloat(String(($('#' + id) || {}).value || '').replace(',', '.')); return isFinite(v) ? v : NaN; };
/* Meilleur niveau actuel pour un exercice (90 jours) ou une distance (60 jours) */
function ojExNow(ex) { const L = ojExSets(ex, fdShift(ojToday(), -90)), bw = isBWEx(ex) && !L.some(x => x.w > 0), g = {bw}; return {bw, best: L.reduce((a, x) => Math.max(a, ojScore(g, x)), 0), top: L.reduce((a, x) => !a || ojScore(g, x) > ojScore(g, a) ? x : a, null)}; }
const ojRunNow = ak => ojRuns(ak, fdShift(ojToday(), -60)).reduce((a, x) => Math.max(a, x.km), 0);
function ojNew(edit, wg) {
  const s = ojS() || {}, cur = edit ? ojG() : null; let pg = null; try { const p = progOn(); pg = p && p.v === 2 && p.g && !ojOn() ? p : null; } catch (e) {}
  ojN = {step: 1, edit: !!(edit && cur), k: '', rl: ojRl(), by: ojBy(), pace: (S.settings.wGoal || {}).p ?? 1, wks: 12, ak: 'run', n: Math.max(2, Math.min(6, +S.settings.goal || 3)), w: 8, r: 5, pg};
  if (ojN.edit) { const k = cur.k; Object.assign(ojN, {step: 2, k: k === 'poids' ? (cur.v < cur.v0 ? 'perte' : 'prise') : k, v: k === 'course' ? ojKmU(cur.v) : cur.v, ex: cur.ex || '', r: cur.r || 5, bw: cur.bw, ak: cur.ak || 'run', n: cur.n || ojN.n, w: cur.w || 8, wks: cur.d ? Math.max(1, Math.round(SuiviRules.gap(ojToday(), cur.d) / 7)) : 12});
    if (k === 'maint' || k === 'plan') { toast(T('Cet objectif ne se modifie pas : tu peux l’arrêter et en choisir un autre.', 'This goal can’t be edited: you can stop it and pick another.')); ojN = null; ojOpen(); return; } }
  if (wg && !ojN.edit) { const w = wGoal(), c = ojCurW(); if (w && c > 0 && Math.abs(w.v - c) >= .5 * ojKgU()) Object.assign(ojN, {k: w.v < c ? 'perte' : 'prise', v: w.v, step: 3}); } /* depuis la carte d'objectif du Profil : le poids visé est déjà entré */
  modal('', {fs: true, id: 'ojnew', onclose: () => { ojN = null; ojShut(); }});
  ojNewDraw();
}
/* Objectif tiré du programme du coach en cours */
function ojFromProg(p) {
  const g = p.g || {}, t = ojToday(), a = p.a <= t ? p.a : t;
  if (g.k === 'poids' && g.v > 0 && wGoal()) return {k: 'poids', v: wGoal().v, v0: ojCv(p.w0, U()) || ojCurW(), a, d: g.d, prog: 1};
  if (g.k === 'course' && g.km > 0) return {k: 'course', v: +g.km, v0: ojRuns('run', fdShift(a, -60)).filter(x => x.d < a).reduce((x, y) => Math.max(x, y.km), 0), ak: 'run', a, d: g.d, prog: 1};
  if (g.k === 'force' && g.ex && g.v > 0) { const L = ojExSets(g.ex, fdShift(a, -90)).filter(x => x.d < a), v = ojCv(g.v, g.u); return {k: 'force', ex: g.ex, v, r: 1, bw: 0, v0: L.reduce((x, y) => Math.max(x, SuiviRules.e1(y.w, y.r)), 0), a, d: g.d, prog: 1}; }
  return {k: 'plan', pg: p.id, a: p.a, d: ProgRules.addD(p.a, p.w * 7 - 1), prog: 1};
}
/* Ce que donnent les réponses : {def (objectif prêt), chk (vérifications), err (champ manquant)} */
function ojNewDef() {
  const N = ojN, t = ojToday(), R = SuiviRules, m = ME(); if (N.def0) return {def: N.def0, chk: ojDefChk(N.def0)};
  if (N.k === 'perte' || N.k === 'prise') {
    const cur = ojCurW(), v = +N.v; if (!(cur > 0)) return {err: T('Entre ton poids actuel.', 'Enter your current weight.')}; if (!(v > 0) || !okKg(v)) return {err: T('Entre un poids visé valide.', 'Enter a valid target weight.')};
    if ((N.k === 'perte') !== (v < cur)) return {err: N.k === 'perte' ? T('Pour perdre du poids, le poids visé doit être plus bas que ton poids actuel.', 'To lose weight, the target must be lower than your current weight.') : T('Pour prendre du poids, le poids visé doit être plus haut que ton poids actuel.', 'To gain weight, the target must be higher than your current weight.')};
    const obj = N.k === 'perte' ? 'fat' : ['muscle', 'force'].includes(S.settings.obj) ? S.settings.obj : 'muscle', wf = ojWeeksFor(cur, v, N.pace, obj), weeks = wf.weeks;
    const def = {k: 'poids', v, v0: cur, a: t, d: fdShift(t, weeks * 7), obj, pace: N.pace, weeks, cap: wf.cap}; return {def, chk: [...ojDefChk(def), ...(wf.cap ? [{lv: 'warn', code: 'cap', per: wf.cap}] : [])]};
  }
  if (N.k === 'force') {
    if (!N.ex) return {err: T('Choisis un exercice.', 'Choose an exercise.')}; const now = ojExNow(N.ex), bw = N.bw != null ? !!N.bw : now.bw, r = Math.round(+N.r), v = bw ? 0 : +N.v;
    if (!(r >= 1 && r <= 100)) return {err: T('Entre un nombre de répétitions.', 'Enter a number of reps.')}; if (!bw && !(v > 0 && v < 3000)) return {err: T('Entre la charge visée.', 'Enter the target weight.')};
    const def = {k: 'force', ex: N.ex, v, r, bw: bw ? 1 : 0, v0: now.best, a: t, d: fdShift(t, N.wks * 7), weeks: N.wks}; return {def, chk: ojDefChk(def)};
  }
  if (N.k === 'course') { const d = +N.v; if (!(d > 0 && d < 1000)) return {err: T('Entre une distance.', 'Enter a distance.')}; const km = kmU() === 'mi' ? d * OJ_MI : d, def = {k: 'course', v: Math.round(km * 100) / 100, v0: ojRunNow(N.ak), ak: N.ak, a: t, d: fdShift(t, N.wks * 7), weeks: N.wks}; return {def, chk: ojDefChk(def)}; }
  if (N.k === 'regul') { const def = {k: 'regul', n: N.n, w: N.w, a: t, d: ''}; return {def, chk: ojDefChk(def)}; }
  return {err: T('Choisis un objectif.', 'Choose a goal.')};
}
function ojDefChk(d) {
  const R = SuiviRules, t = ojToday(), m = ME(), weeks = d.weeks || (d.d ? Math.max(1, Math.round(R.gap(t, d.d) / 7)) : 1);
  if (d.k === 'poids') { let fr = false; try { fr = nFragileNow(); } catch (e) {} return R.checkGoal('poids', {w0: d.prog ? ojCurW() || d.v0 : d.v0, v: d.v, kgU: ojKgU(), weeks, hm: +m.h > 0 ? +m.h / 100 : 0, fragile: fr}); }
  if (d.k === 'force') return R.checkGoal('force', {cur: d.v0, tv: d.bw ? d.r : R.e1(d.v, d.r), weeks});
  if (d.k === 'course') return R.checkGoal('course', {cur: d.v0, v: d.v, weeks});
  if (d.k === 'regul') { let cur = null; try { const wk = coachWkKey(); cur = Math.round((ojSesN(fdShift(wk, -7)) + ojSesN(fdShift(wk, -14))) / 2); } catch (e) {} return R.checkGoal('regul', {n: d.n, cur: S.history.length ? cur : null}); }
  return [];
}
function ojChkTxt(c, d) {
  const u = U(), M = {
    w0: ['Pèse-toi d’abord : sans ton poids actuel, impossible de vérifier que le rythme est sain.', 'Weigh in first: without your current weight, the pace can’t be checked.'],
    wnone: ['Le poids visé est illisible.', 'The target weight can’t be read.'],
    same: ['Ton poids visé est presque ton poids actuel. Choisis plutôt de le garder, ou vise un autre poids.', 'Your target is almost your current weight. Choose to hold it instead, or aim for another weight.'],
    fragile: [nFragTxt(), nFragTxt()],
    wlow: ['Ce poids est trop bas pour être sain. Je ne peux pas te suivre vers cet objectif.', 'That weight is too low to be healthy. I can’t follow you toward this goal.'],
    bas: [`Ce poids est trop bas pour ta taille. Le plus bas que je peux suivre : ${c.min} ${u}.`, `That weight is too low for your height. The lowest I can follow: ${c.min} ${u}.`],
    wfast: [`Trop rapide : ${DN(c.per)} ${u} par semaine, soit ${DN(c.pct)} % de ton poids. Au plus 1 % par semaine : il faut au moins ${c.ok} semaines.`, `Too fast: ${DN(c.per)} ${u} a week, ${DN(c.pct)}% of your weight. At most 1% a week: it takes at least ${c.ok} weeks.`],
    wbrisk: [`Rythme soutenu : ${DN(c.pct)} % de ton poids par semaine. Faisable, avec des protéines hautes et du sommeil.`, `Brisk pace: ${DN(c.pct)}% of your weight a week. Doable, with high protein and sleep.`],
    wgain: [`Prise rapide : ${DN(c.pct)} % par semaine. Une partie sera du gras : un rythme plus doux donne un meilleur résultat.`, `Fast gain: ${DN(c.pct)}% a week. Some will be fat: a gentler pace gives a better result.`],
    cap: [`Ton plan ne descend jamais sous ton plancher de calories. Le rythme réaliste est donc d’environ ${dec1(c.per)} ${u} par semaine : la date en tient compte.`, `Your plan never goes below your calorie floor. So the realistic pace is about ${dec1(c.per)} ${u} a week: the date accounts for it.`],
    fnone: ['La cible est illisible.', 'The target can’t be read.'],
    deja: ['Tu y es déjà. Vise un peu plus haut.', 'You’re already there. Aim a bit higher.'],
    ffast: [`C’est ambitieux pour cette date. Pour que ce soit réaliste, compte plutôt ${c.ok} semaines.`, `That’s ambitious for this date. To be realistic, count on about ${c.ok} weeks.`],
    fnew: ['Tu n’as pas encore fait cet exercice dans Runelift : je saurai d’où tu pars après ta première séance.', 'You haven’t done this exercise in Runelift yet: I’ll know your starting point after your first session.'],
    cnone: ['La distance est illisible.', 'The distance can’t be read.'],
    racefast: [`Trop court pour préparer ${DN(ojKmU(c.km))} ${kmU()} sans risque de blessure : prévois au moins ${c.min} semaines.`, `Too short to train for ${DN(ojKmU(c.km))} ${kmU()} without injury risk: plan at least ${c.min} weeks.`],
    rnone: ['Choisis de 1 à 7 jours.', 'Pick 1 to 7 days.'],
    rrepos: ['Garde au moins un jour de repos complet par semaine.', 'Keep at least one full rest day a week.'],
    rsaut: [`C’est un gros saut : tu fais ${c.cur} ${c.cur > 1 ? 'jours' : 'jour'} par semaine en ce moment. Commencer plus petit se tient mieux.`, `That’s a big jump: you train ${c.cur} ${c.cur > 1 ? 'days' : 'day'} a week right now. Starting smaller holds better.`]};
  return T(...(M[c.code] || ['', '']));
}
function ojNewDraw() {
  const N = ojN, box = $('#ojnew'); if (!N || !box) return; const seg = (k, opts, cls) => `<div class="seg ojseg${cls || ''}" role="group">${opts.map(([v, l, sub]) => `<button class="${String(N[k]) === String(v) ? 'on' : ''}" aria-pressed="${String(N[k]) === String(v)}" data-act="oj-n-set" data-k="${k}" data-v="${v}">${l}${sub ? `<br><small>${sub}</small>` : ''}</button>`).join('')}</div>`;
  const back = N.step > 1 && !(N.edit && N.step === 2) ? `<button class="btn" data-act="oj-n-back">${T('Retour', 'Back')}</button>` : '';
  let fr = false; try { fr = nFragileNow(); } catch (e) {}
  if (N.step === 1) {
    const pg = N.pg ? `<button class="ojopt main" data-act="oj-k" data-v="prog"><span class="ojoi">${ic('trophy', 20)}</span><span><b>${T('L’objectif de mon programme', 'My program’s goal')}</b><span class="small muted">${esc(N.pg.n)}${N.pg.g && N.pg.g.t ? ' : ' + esc(N.pg.g.t) : ''}</span></span>${ic('chevr', 16)}</button>` : '';
    box.innerHTML = `${shHead(T('Ton objectif', 'Your goal'), T('Qu’est-ce que tu veux atteindre?', 'What do you want to reach?'))}<div class="sbd ojnew">${pg}
      ${OJ_K().filter(x => x[0] !== 'perte' || !fr).map(([k, icn, n, sub]) => `<button class="ojopt" data-act="oj-k" data-v="${k}"><span class="ojoi">${ic(icn, 20)}</span><span><b>${n}</b><span class="small muted">${sub}</span></span>${ic('chevr', 16)}</button>`).join('')}
      ${fr ? `<p class="small" style="color:var(--warm);margin:10px 2px 0">${nFragTxt()}</p>` : ''}
      <p class="small muted" style="margin:14px 2px 0">${T('Un seul objectif suivi à la fois : c’est comme ça qu’on avance vraiment.', 'One followed goal at a time: that’s how you really move forward.')}</p></div>`;
    ojFill(box); return;
  }
  if (N.step === 2) {
    let h = '', title = (OJ_K().find(x => x[0] === N.k) || [])[2] || '';
    if (N.k === 'perte' || N.k === 'prise') {
      const cur = ojCurW(), up = N.k === 'prise', pcts = up ? GAIN_PACE[S.settings.exp] || GAIN_PACE.int : GOAL_PACE.fat, mx = up ? null : ojMaxLoss(), lim = mx != null && cur ? Math.max(mx, cur * .0025) : 0, per = i => lim ? Math.min(lim, cur * pcts[i] / 100) : cur * pcts[i] / 100;
      h = `${cur > 0 ? `<p class="small muted" style="margin:0 0 12px">${T('Ton poids actuel (moyenne de la semaine)', 'Your current weight (weekly average)')}${CLN()} <b>${dec1(cur)} ${U()}</b></p>` : `<label for="ojnw">${T('Ton poids actuel', 'Your current weight')} (${U()})</label><input id="ojnw" inputmode="decimal" placeholder="${U() === 'kg' ? '80' : '175'}">`}
        <label for="ojnv">${T('Poids visé', 'Target weight')} (${U()})</label><input id="ojnv" inputmode="decimal" value="${N.v > 0 ? esc(String(N.v)) : ''}" placeholder="${cur ? Math.round(cur * (up ? 1.04 : .93)) : ''}">
        <label class="ojlab">${T('Rythme', 'Pace')}</label>${seg('pace', [T('Doux', 'Easy'), T('Recommandé', 'Recommended'), T('Rapide', 'Fast')].map((l, i) => [i, l, cur ? '≈ ' + dec1(per(i)) + ' ' + U() + T('/sem.', '/wk') : '']))}
        ${lim && cur * pcts[2] / 100 > lim * 1.05 ? `<p class="small muted" style="margin:6px 0 0">${T(`Ton plan ne descend jamais sous ton plancher de calories : ça limite le rythme à environ ${dec1(lim)} ${U()} par semaine.`, `Your plan never goes below your calorie floor: that limits the pace to about ${dec1(lim)} ${U()} a week.`)}</p>` : ''}
        <p class="small muted" style="margin:6px 0 0">${up ? T('Le muscle se construit lentement : monter plus vite ajoute surtout du gras.', 'Muscle builds slowly: gaining faster mostly adds fat.') : T('Perdre 0,5 à 1 % de ton poids par semaine garde ton muscle et ton énergie. Jamais plus.', 'Losing 0.5 to 1% of your weight a week keeps your muscle and energy. Never more.')}</p>`;
    } else if (N.k === 'force') {
      const now = N.ex ? ojExNow(N.ex) : null, bw = N.ex ? (N.bw != null ? !!N.bw : now.bw) : false;
      h = `<label>${T('Exercice', 'Exercise')}</label><button class="ojopt" data-act="oj-ex"><span class="ojoi">${ic('dumbbell', 20)}</span><span><b>${N.ex ? esc(exerciseLabel(N.ex)) : T('Choisir un exercice', 'Choose an exercise')}</b>${now ? `<span class="small muted">${now.top ? T(`Ta meilleure série (90 jours) : ${bw ? now.top.r + ' répétitions' : DN(now.top.w) + ' ' + U() + ' × ' + now.top.r}`, `Your best set (90 days): ${bw ? now.top.r + ' reps' : DN(now.top.w) + ' ' + U() + ' × ' + now.top.r}`) : T('Pas encore fait dans Runelift', 'Not done in Runelift yet')}</span>` : ''}</span>${ic('chevr', 16)}</button>
        ${N.ex ? `<div class="row" style="gap:10px;margin-top:4px">${bw ? '' : `<div style="flex:1"><label for="ojnv">${T('Charge visée', 'Target weight')} (${U()})</label><input id="ojnv" inputmode="decimal" value="${N.v > 0 ? esc(String(N.v)) : ''}"></div>`}<div style="flex:1"><label for="ojnr">${T('Répétitions', 'Reps')}</label><input id="ojnr" inputmode="numeric" value="${esc(String(N.r || ''))}"></div></div>
        <label class="ojlab">${T('Dans combien de temps', 'How soon')}</label>${seg('wks', [8, 12, 16, 24].map(w => [w, T(`${w} sem.`, `${w} wk`)]))}` : ''}`;
    } else if (N.k === 'course') {
      const cur = ojRunNow(N.ak), pre = kmU() === 'mi' ? [3.1, 6.2, 13.1, 26.2] : [5, 10, 21.1, 42.2], bike = N.ak === 'bike';
      h = `<label>${T('Activité', 'Activity')}</label>${seg('ak', [['run', T('Course', 'Run')], ['walk', T('Marche', 'Walk')], ['bike', T('Vélo', 'Bike')]])}
        <label for="ojnv" class="ojlab">${T('Distance à faire d’un coup', 'Distance in one go')} (${kmU()})</label><input id="ojnv" inputmode="decimal" value="${N.v > 0 ? esc(String(N.v)) : ''}" placeholder="${bike ? 40 : pre[1]}">
        ${bike ? '' : `<div class="row ojpre" style="gap:6px;margin-top:8px">${pre.map(v => `<button class="chip${+N.v === v ? ' on' : ''}" data-act="oj-n-set" data-k="v" data-v="${v}">${DN(v)} ${kmU()}</button>`).join('')}</div>`}
        <p class="small muted" style="margin:8px 0 0">${cur > 0 ? T(`Ta plus longue sortie des 60 derniers jours : ${dec1(ojKmU(cur))} ${kmU()}.`, `Your longest outing in the last 60 days: ${dec1(ojKmU(cur))} ${kmU()}.`) : T('Aucune sortie notée dans les 60 derniers jours : on part de zéro, et c’est très bien.', 'No outing logged in the last 60 days: we start from zero, and that’s fine.')}</p>
        <label class="ojlab">${T('Dans combien de temps', 'How soon')}</label>${seg('wks', [4, 8, 12, 16, 24].map(w => [w, T(`${w} sem.`, `${w} wk`)]))}`;
    } else if (N.k === 'regul') {
      h = `<label>${T('Jours d’entraînement par semaine', 'Training days a week')}</label>${seg('n', [2, 3, 4, 5, 6].map(v => [v, String(v)]))}
        <p class="small muted" style="margin:6px 0 0">${T('Un jour compte avec 3 séries de musculation, 15 minutes de cardio ou 5 minutes d’étirements.', 'A day counts with 3 lifting sets, 15 minutes of cardio or 5 minutes of stretching.')}</p>
        <label class="ojlab">${T('Pendant combien de semaines', 'For how many weeks')}</label>${seg('w', [4, 8, 12].map(v => [v, T(`${v} semaines`, `${v} weeks`)]))}
        <p class="small muted" style="margin:6px 0 0">${T('Les semaines réussies s’additionnent. Une semaine manquée ne remet jamais le compteur à zéro.', 'Successful weeks add up. A missed week never resets the count.')}</p>`;
    }
    box.innerHTML = `${shHead(esc(title), N.edit ? T('Modifier la cible', 'Edit the target') : T('La cible', 'The target'))}<div class="sbd ojnew">${h}</div><div class="sft"><div class="row" style="gap:8px">${back}<button class="btn primary" style="flex:1" data-act="oj-n-next">${T('Continuer', 'Continue')}</button></div></div>`;
    ojFill(box); return;
  }
  /* étape 3 : le suivi et le récapitulatif */
  const R = ojNewDef(), d = R.def, chk = R.chk || [], bad = chk.some(c => c.lv === 'danger'), c = ptC();
  const g = ojDefG(d), tt = g ? ojTitle(g) : '', when = d.k === 'regul' ? T(`${d.w} semaines réussies à atteindre`, `${d.w} successful weeks to reach`) : d.d ? T(`Arrivée prévue : ${ojD(d.d, {day: 'numeric', month: 'long', year: 'numeric'})}`, `Planned finish: ${ojD(d.d, {day: 'numeric', month: 'long', year: 'numeric'})}`) : '';
  const lines = [T('Chaque semaine, un bilan de deux minutes : tes chiffres, quelques questions, puis le mot de ton coach.', 'Every week, a two-minute check-in: your numbers, a few questions, then your coach’s take.'),
    d.k === 'poids' ? T('Si un ajustement de tes calories aide, il te le propose. Rien ne change sans ton accord.', 'If adjusting your calories helps, your coach suggests it. Nothing changes without your OK.') : T('Si un ajustement aide, il te le propose. Rien ne change sans ton accord.', 'If an adjustment helps, your coach suggests it. Nothing changes without your OK.'),
    d.k === 'poids' ? T('Pèse-toi 3 fois par semaine, le matin : la moyenne compte, pas une pesée.', 'Weigh in 3 times a week, in the morning: the average counts, not one weigh-in.') : '',
    T('Des étapes fêtées en chemin, et une vraie fête à l’arrivée.', 'Milestones celebrated along the way, and a real celebration at the finish.')].filter(Boolean);
  box.innerHTML = `${shHead(T('Ton suivi', 'Your follow-up'), esc(tt))}<div class="sbd ojnew">
    <div class="ojrecap"><b>${esc(tt)}</b>${when ? `<span class="small muted">${when}</span>` : ''}</div>
    ${chk.length ? `<div class="pgchk">${chk.map(x => `<p class="pg-${x.lv}">${ic('alert', 15)} ${ojChkTxt(x, d)}</p>`).join('')}</div>` : ''}
    ${bad ? '' : `<label class="ojlab">${T('Tes relances', 'Your reminders')}</label>${seg('rl', OJ_RL().map(x => [x[0], x[1]]))}<p class="small muted" style="margin:6px 0 0">${OJ_RL(d.k === 'poids').find(x => x[0] === N.rl)[2]}</p>
    ${c && !c.stop ? `<label class="ojlab">${T('Qui te suit', 'Who follows you')}</label>${seg('by', [['app', T('Le coach de l’appli', 'The app coach')], ['pt', esc(c.n)]])}<p class="small muted" style="margin:6px 0 0">${N.by === 'pt' ? T(`${esc(c.n)} reçoit ton bilan chaque semaine et c’est lui qui ajuste ton plan.`, `${esc(c.n)} gets your check-in every week and adjusts your plan.`) : T('Le coach de l’appli fait le point avec toi et te propose les ajustements.', 'The app coach checks in with you and suggests adjustments.')}</p>` : ptOn() ? `<p class="small muted" style="margin:12px 0 0">${T('Tu as un vrai entraîneur? Relie-le dans Réglages > Mon entraîneur : il pourra recevoir tes bilans.', 'Have a real coach? Link them in Settings > My coach: they can get your check-ins.')}</p>` : ''}
    <div class="ojhow">${lines.map(l => `<div class="row" style="gap:10px;align-items:flex-start">${ic('check', 16)}<span class="small">${l}</span></div>`).join('')}</div>`}
    <p class="small muted" style="margin:14px 2px 0">${T('Ce suivi ne remplace pas un professionnel de la santé.', 'This follow-up doesn’t replace a health professional.')}</p></div>
    <div class="sft"><div class="row" style="gap:8px">${N.def0 ? `<button class="btn" data-act="oj-n-back">${T('Retour', 'Back')}</button>` : back}${bad ? '' : `<button class="btn primary" style="flex:1" data-act="oj-start">${N.edit ? T('Enregistrer', 'Save') : T('Commencer', 'Start')}</button>`}</div>${bad ? `<p class="small muted" style="margin:8px 0 0;text-align:center">${T('Cet objectif ne peut pas démarrer tel quel : il pourrait te faire du mal.', 'This goal can’t start as is: it could hurt you.')}</p>` : ''}</div>`;
  ojFill(box);
}
/* L'objectif d'un brouillon, sous la forme lue par les règles (pour le titre) */
function ojDefG(d) {
  if (!d) return null;
  if (d.k === 'poids') return {k: 'poids', v: d.v, v0: d.v0};
  if (d.k === 'force') return {k: 'force', ex: d.ex, bw: d.bw, r: d.r, v: d.v};
  if (d.k === 'course') return {k: 'course', v: d.v, ak: d.ak};
  if (d.k === 'regul') return {k: 'regul', n: d.n, w: d.w};
  if (d.k === 'maint') return {k: 'maint', v: d.v};
  if (d.k === 'plan') { const p = progOn(); return {k: 'plan', pn: p ? p.n : ''}; }
  return null;
}
/* Démarrer (ou modifier) le suivi. def : {k, v, v0, a, d, …} dans l'unité du joueur ; course en vrais km */
function ojStart(def, o = {}) {
  const old = ojS() || {}, t = ojToday(), keep = o.edit && old.on && old.k === def.k;
  const s = S.suivi = {...(old.h ? {h: old.h} : {}), ...(old.rw ? {rw: old.rw} : {}), on: 1, id: keep ? old.id : 'oj' + uid(), k: def.k, a: keep ? old.a : def.a || t, d: def.d || '', rl: Math.max(1, Math.min(3, +o.rl || +old.rl || 2)), by: (o.by || old.by) === 'pt' && ptC() ? 'pt' : 'app',
    ci: keep ? ojCis() : [], au: keep && old.au ? old.au : {ms: {}}};
  if (def.k === 'poids') {
    const cur = ojCurW() || def.v0; s.v0 = keep ? ojCv(old.v0, old.u) : def.v0; s.v = def.v; s.u = U();
    if (!def.prog) { S.settings.obj = def.obj || S.settings.obj || 'fat'; S.settings.wGoal = {v: def.v, u: U(), p: def.pace ?? 1, from: keep ? ojCv(old.v0, old.u) : cur, d: def.d}; delete S.settings.nck; }
    s.pc = def.prog ? (S.settings.wGoal || {}).p ?? 1 : def.pace ?? 1;
    if (keep) { s.la = t; s.lv = cur; ['p25', 'p50', 'p75'].forEach(k => { if ((s.v - s.v0) * (cur - s.v0) <= 0) delete s.au.ms[k]; }); delete s.au.hit; }
  } else if (def.k === 'maint') { s.v = def.v; s.u = def.u || U(); s.w = def.w || 4; s.d = fdShift(s.a, s.w * 7); }
  else if (def.k === 'force') { s.ex = def.ex; s.r = def.r; s.bw = def.bw ? 1 : 0; s.v = def.bw ? 0 : def.v; s.u = def.bw ? '' : U(); s.v0 = keep && old.ex === def.ex ? (old.bw ? +old.v0 || 0 : ojCv(old.v0, old.u)) : def.v0 || 0; if (keep && old.ex === def.ex) { s.la = t; s.lv = Math.max(ojExNow(def.ex).best, s.v0); } else if (keep) { s.a = t; s.ci = []; s.au = {ms: {}}; } }
  else if (def.k === 'course') { s.v = def.v; s.ak = def.ak || 'run'; s.v0 = keep && old.ak === s.ak ? +old.v0 || 0 : def.v0 || 0; if (keep && old.ak === s.ak) { s.la = t; s.lv = Math.max(ojRuns(s.ak, s.a).reduce((x, y) => Math.max(x, y.km), 0), s.v0); } else if (keep) { s.a = t; s.ci = []; s.au = {ms: {}}; } }
  else if (def.k === 'regul') { s.n = def.n; s.w = def.w; if (keep && +old.n !== +def.n) s.nh = [...(Array.isArray(old.nh) ? old.nh : []), [coachWkKey(), +old.n || 3]].slice(-8); else if (keep && old.nh) s.nh = old.nh; if (!o.noGoal) S.settings.goal = def.n; }
  else if (def.k === 'plan') { s.pg = def.pg; }
  { const wk = coachWkKey(); try { if (ojSesN(wk) >= ojPlanN(wk)) s.au.sem = wk; } catch (e) {} }
  ojTickSig = ''; RC = {}; save(); try { coachRs(); } catch (e) {}
  return s;
}
function ojActNew(act, b) {
  const N = ojN, v = b.dataset.v; if (!N && act !== 'oj-start') return false;
  const read = () => { if ($('#ojnv')) { const x = ojNumIn('ojnv'); N.v = isFinite(x) ? x : 0; } if ($('#ojnr')) { const x = ojNumIn('ojnr'); N.r = isFinite(x) ? x : 0; }
    if ($('#ojnw')) { const x = ojNumIn('ojnw'); if (isFinite(x) && okKg(x)) { const d = ojToday(); let e = S.body.find(y => y.d === d); if (!e) { e = {id: uid(), d, w: null, m: {}}; S.body.push(e); } e.w = x; RC = {}; save(); } } };
  switch (act) {
    case 'oj-k': if (v === 'prog' && N.pg) { N.def0 = ojFromProg(N.pg); N.k = N.def0.k; N.step = 3; } else { N.def0 = null; N.k = v; N.v = 0; N.step = 2; if (v === 'force') N.r = 5; } ojNewDraw(); return true;
    case 'oj-n-back': read(); N.step = N.def0 ? 1 : Math.max(1, N.step - 1); if (N.step === 1) N.def0 = null; ojNewDraw(); return true;
    case 'oj-n-set': { read(); const k = b.dataset.k; N[k] = ['ak', 'by'].includes(k) ? v : +v; ojNewDraw(); return true; }
    case 'oj-ex': read(); openPicker({title: T('Exercice visé', 'Target exercise'), cb: p => { if (!ojN) return; ojN.ex = p.name; ojN.bw = null; ojN.v = 0; ojNewDraw(); }}); return true;
    case 'oj-n-next': { read(); const R = ojNewDef(); if (R.err) { toast(R.err, false); return true; } N.step = 3; ojNewDraw(); return true; }
    case 'oj-start': { if (!N) return true; const R = ojNewDef(); if (R.err || (R.chk || []).some(c => c.lv === 'danger')) return true; ojStart(R.def, {rl: N.rl, by: N.by, edit: N.edit}); const ed = N.edit; closeAll(); render(); toast(ed ? T('Objectif mis à jour', 'Goal updated') : T('C’est parti. Ton coach te suit.', 'Here we go. Your coach is with you.')); setTimeout(() => { try { ojOpen(); } catch (e) {} }, 250); return true; }
  }
  return false;
}
