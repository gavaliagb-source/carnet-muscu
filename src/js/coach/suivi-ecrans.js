/* ===================== Suivi d'objectif : la carte de Jour et la page du suivi =====================
   Le chemin (ojPath) est le dessin du suivi : le départ à gauche, le drapeau à droite, la personne dessus (son familier en mode Aventure),
   les étapes en route et un petit trait qui montre où le plan la voyait aujourd'hui. État et mesures : suivi-donnees.js. */
const OJ_ST = () => ({debut: [T('On démarre', 'Getting started'), ''], ok: [T('Dans les temps', 'On track'), 'ok'], avance: [T('En avance', 'Ahead of plan'), 'ok'], retard: [T('En retard sur le plan', 'Behind plan'), 'warm'], atteint: [T('Objectif atteint', 'Goal reached'), 'ok'], fini: [T('On fait le point', 'Time to review'), 'warm']});
function ojPill(o) {
  let x = OJ_ST()[o.P.st] || OJ_ST().debut;
  if (o.g.k === 'maint' && o.P.st === 'ok') x = [T('Stable', 'Stable'), 'ok']; if (o.g.k === 'maint' && o.P.st === 'retard') x = [T('Hors de la zone', 'Outside the range'), 'warm'];
  return `<span class="ojpill ${x[1]}">${x[0]}</span>`;
}
const ojWkTxt = P => P.wks ? T(`Semaine ${Math.min(P.wkN, P.wks)} sur ${P.wks}`, `Week ${Math.min(P.wkN, P.wks)} of ${P.wks}`) : T(`Semaine ${P.wkN}`, `Week ${P.wkN}`);
/* Le petit trait « où le plan te voyait aujourd'hui » : montré seulement s'il se lit à côté du point (à 4 % ou plus), sinon la personne est sur la ligne */
function ojExpPc(o) { const P = o.P; if (P.exp == null || P.hit || !['poids', 'force', 'course'].includes(o.g.k) || P.st === 'debut') return null; const e = Math.round(P.exp * 100); return e <= 96 && Math.abs(e - Math.round(P.p * 100)) >= 4 ? e : null; }
/* Le chemin : départ, étapes, position, drapeau */
function ojPath(o, big) {
  const g = o.g, P = o.P, m = o.m, pc = Math.round(P.p * 100), per = coachPer(), wkS = n => T(`Sem. ${n}`, `Wk ${n}`);
  let a = '', b = '', now = pc + ' %', st = [25, 50, 75];
  if (g.k === 'poids') { a = ojNum(g, g.v0); b = ojNum(g, g.v); now = m.cur > 0 ? ojNum(g, m.cur) : '—'; }
  else if (g.k === 'course') { a = ojNum(g, g.v0); b = ojNum(g, g.v); now = ojNum(g, Math.max(m.cur || 0, g.v0)); }
  else if (g.k === 'force') { a = T('Départ', 'Start'); b = g.bw ? T(`${g.r} rép.`, `${g.r} reps`) : `${DN(g.v)} × ${g.r}`; }
  else { const w = P.wks || 1, n = g.k === 'regul' ? P.okW || 0 : Math.min(w, P.wkN); a = g.k === 'regul' ? T('Départ', 'Start') : wkS(1); b = g.k === 'regul' ? T(`${w} sem.`, `${w} wk`) : wkS(w); now = g.k === 'regul' ? T(`${n} sem.`, `${n} wk`) : wkS(n); st = w <= 12 ? Array.from({length: w - 1}, (_, i) => Math.round((i + 1) / w * 100)) : [25, 50, 75]; }
  const exp = ojExpPc(o);
  const me = per ? `<img src="${per.img}" alt="" width="34" height="34">` : '<i></i>';
  return `<div class="ojpath${big ? ' big' : ''}${per ? ' fam' : ''}${P.hit ? ' hit' : ''}" style="--p:${pc}%" data-p="${pc}" role="img" aria-label="${esc(T(`${pc} % du chemin fait`, `${pc}% of the way there`))}">
    <b class="ojnow" style="left:clamp(11%,${pc}%,89%)">${now}</b>
    <div class="ojtr"><i class="ojfill"></i>${st.map(x => `<span class="ojstn${pc >= x ? ' on' : ''}" style="left:${x}%"></span>`).join('')}${exp != null ? `<span class="ojexp" style="left:${exp}%"></span>` : ''}<span class="ojme">${me}</span><span class="ojflag${P.hit ? ' on' : ''}">${ic('flag', big ? 16 : 14)}</span></div>
    <div class="ojends"><span>${a}</span><span>${b}</span></div></div>`;
}
/* Où en est la semaine : [{ok, t, sub, btn}] */
function ojWeekRows(o) {
  const g = o.g, wk = coachWkKey(), t = ojToday(), n = ojSesN(wk), p = ojPlanN(wk), R = [];
  if (p > 0) R.push({ok: n >= p, t: T(`Entraînements : ${n} ${n > 1 ? 'jours' : 'jour'} sur ${p}`, `Workouts: ${n} of ${p} ${p > 1 ? 'days' : 'day'}`), sub: n >= p ? T('Semaine complète.', 'Full week.') : T(`Encore ${p - n} cette semaine.`, `${p - n} more this week.`)});
  if (g.k === 'poids' || g.k === 'maint') {
    const wn = bodySeries('w').filter(x => x.d >= wk).length; R.push({ok: wn >= 3, t: T(`Pesées : ${wn} sur 3`, `Weigh-ins: ${wn} of 3`), sub: T('Le matin, avant de manger. La moyenne compte, pas une pesée.', 'In the morning, before eating. The average counts, not one weigh-in.'), btn: wn >= 3 ? '' : `<button class="btn sm primary" data-act="oj-bw">${ic('plus', 14)} ${T('Poids', 'Weight')}</button>`});
    const kc = ojKc(); let fd = 0, days = 0, sum = 0; for (let i = 0; i < 7; i++) { const d = fdShift(wk, i); if (d > t) break; days++; const L = S.food ? fdDay(d) : []; if (L.length) { fd++; sum += fdSum(L).k; } }
    if (kc) R.push({ok: fd >= Math.max(1, days - 1), t: fd ? T(`Alimentation : ${fd} ${fd > 1 ? 'jours notés' : 'jour noté'} sur ${days}`, `Food: ${fd} of ${days} ${days > 1 ? 'days' : 'day'} logged`) : T('Alimentation : rien de noté cette semaine', 'Food: nothing logged this week'), sub: fd ? T(`Moyenne ${Math.round(sum / fd).toLocaleString(LOC())} kcal, objectif ${kc.kcal.toLocaleString(LOC())}.`, `Average ${Math.round(sum / fd).toLocaleString(LOC())} kcal, target ${kc.kcal.toLocaleString(LOC())}.`) : T(`Ton objectif : ${kc.kcal.toLocaleString(LOC())} kcal par jour. Noter ce que tu manges rend le suivi bien plus précis.`, `Your target: ${kc.kcal.toLocaleString(LOC())} kcal a day. Logging what you eat makes the follow-up far more accurate.`), btn: `<button class="btn sm" data-act="oj-go" data-v="food">${T('Noter', 'Log')}</button>`});
  }
  if (g.k === 'force') { const L = ojExSets(g.ex, wk), all = ojExSets(g.ex, ''), last = all.reduce((x, y) => y.d > x ? y.d : x, ''), en = esc(exerciseLabel(g.ex)); R.push({ok: L.length > 0, t: L.length ? T(`${en} : fait cette semaine`, `${en}: done this week`) : T(`${en} : pas encore cette semaine`, `${en}: not yet this week`), sub: last ? T(`Dernière fois : ${fdLbl(last, true).toLowerCase()}.`, `Last time: ${fdLbl(last, true).toLowerCase()}.`) : T('Jamais fait pour l’instant.', 'Never done so far.')}); }
  if (g.k === 'course') { const L = ojRuns(g.ak, wk), mx = L.reduce((x, y) => Math.max(x, y.km), 0); R.push({ok: L.length >= 2, t: T(`Sorties : ${L.length} cette semaine`, `Outings: ${L.length} this week`), sub: mx ? T(`La plus longue : ${ojNum(g, mx)}.`, `Longest: ${ojNum(g, mx)}.`) : T('Deux ou trois sorties par semaine font avancer la distance.', 'Two or three outings a week move the distance forward.')}); }
  return R;
}
/* La phrase du coach sur l'état */
function ojSay(o) {
  const g = o.g, P = o.P, m = o.m;
  if (P.st === 'atteint') return T('Tu y es. Bravo!', 'You made it. Well done!');
  if (P.st === 'fini') return T('La date est arrivée. Regardons ensemble le chemin fait et la suite.', 'The date is here. Let’s look at how far you’ve come and what’s next.');
  if (g.k === 'poids') {
    if (P.st === 'debut') return T('On démarre. Pèse-toi 3 fois par semaine, le matin : c’est la moyenne qui compte, pas une pesée.', 'We’re getting started. Weigh in 3 times a week, in the morning: the average counts, not one weigh-in.');
    const d = Math.abs(P.gapV || 0), x = `${dec1(d)} ${U()}`;
    if (P.st === 'ok') return T(`Tu suis la ligne prévue. Il reste ${ojNum(g, P.left)}.`, `You’re following the planned line. ${ojNum(g, P.left)} to go.`);
    if (P.st === 'avance') return T(`Tu es en avance de ${x} sur la ligne prévue.`, `You’re ${x} ahead of the planned line.`);
    return T(`Tu es à ${x} de la ligne prévue. On regarde pourquoi au prochain bilan, sans rien précipiter.`, `You’re ${x} off the planned line. We’ll look at why at the next check-in, no rush.`);
  }
  if (g.k === 'maint') return P.st === 'retard' ? ((P.drift || 0) > 0 ? T(`Ton poids est remonté de ${dec1(P.drift)} ${U()}. On ajuste doucement au bilan.`, `Your weight is up ${dec1(P.drift)} ${U()}. We’ll adjust gently at the check-in.`) : T(`Ton poids descend encore (${dec1(-P.drift)} ${U()} sous la cible). Il faut manger un peu plus.`, `Your weight is still dropping (${dec1(-P.drift)} ${U()} under target). You need to eat a little more.`)) : T(`Ton poids reste dans la zone (${dec1(g.v - P.band)} à ${dec1(g.v + P.band)} ${U()}). C’est le but.`, `Your weight is staying in range (${dec1(g.v - P.band)} to ${dec1(g.v + P.band)} ${U()}). That’s the goal.`);
  if (g.k === 'force') {
    if (!(m.cur > 0)) return T(`Fais ${esc(exerciseLabel(g.ex))} une première fois : ton coach saura d’où tu pars.`, `Do ${esc(exerciseLabel(g.ex))} once: your coach will know where you start.`);
    const best = g.bw ? T(`${Math.round(m.cur)} répétitions`, `${Math.round(m.cur)} reps`) : T(`${ojNum(g, m.cur)} en 1RM estimé`, `${ojNum(g, m.cur)} estimated 1RM`);
    return P.st === 'retard' ? T(`Ton meilleur depuis le départ : ${best}. La force monte par paliers : on garde le cap.`, `Your best since the start: ${best}. Strength comes in steps: we stay the course.`) : T(`Ton meilleur depuis le départ : ${best}.`, `Your best since the start: ${best}.`);
  }
  if (g.k === 'course') return m.cur > 0 ? T(`Ta plus longue sortie depuis le départ : ${ojNum(g, m.cur)}.`, `Your longest outing since the start: ${ojNum(g, m.cur)}.`) : T('Fais une première sortie : ton coach saura d’où tu pars.', 'Do a first outing: your coach will know where you start.');
  if (g.k === 'regul') { const n = P.okW || 0; return P.st === 'debut' ? T('Première semaine : fais tes jours prévus, c’est tout.', 'First week: just do your planned days.') : P.st === 'retard' ? T('Deux semaines manquées. Ça arrive : on rend l’objectif plus facile à tenir au bilan.', 'Two missed weeks. It happens: we’ll make the goal easier to hold at the check-in.') : T(`${n} ${n > 1 ? 'semaines réussies' : 'semaine réussie'} sur ${g.w}. Une semaine manquée ne remet rien à zéro.`, `${n} of ${g.w} ${g.w > 1 ? 'weeks' : 'week'} done. A missed week never resets anything.`); }
  if (g.k === 'plan') { const pc = Math.round((P.adh == null ? 1 : P.adh) * 100); return P.st === 'debut' ? T('Le programme démarre. Suis les séances prévues, une à la fois.', 'The program is starting. Follow the planned sessions, one at a time.') : T(`Tu as fait ${pc} % des séances prévues jusqu’ici.`, `You’ve done ${pc}% of the planned sessions so far.`); }
  return '';
}
/* Ce que la carte de Jour demande en ce moment */
function ojNext(o) {
  const s = ojS(), g = o.g, wk = coachWkKey(), n = ojSesN(wk), p = ojPlanN(wk);
  if (ojPause()) return T(`Semaine de maintien jusqu’au ${ojD(s.pz.b)} : tes calories sont remontées, c’est voulu.`, `Maintenance week until ${ojD(s.pz.b)}: your calories are back up, on purpose.`);
  if (g.k === 'poids' || g.k === 'maint') { const wn = bodySeries('w').filter(x => x.d >= wk).length; if (wn < 3) return T(`Pesées cette semaine : ${wn} sur 3.`, `Weigh-ins this week: ${wn} of 3.`); }
  if (p > 0 && n < p) return T(`Entraînements cette semaine : ${n} ${n > 1 ? 'jours' : 'jour'} sur ${p}.`, `Workouts this week: ${n} of ${p} ${p > 1 ? 'days' : 'day'}.`);
  const c = ojCis().slice(-1)[0], f = c && c.fo && OJ_FO()[c.fo]; return f ? T(`Ton focus : ${f[0].toLowerCase()}.`, `Your focus: ${f[0].toLowerCase()}.`) : T('Semaine complète. Continue comme ça.', 'Full week. Keep it up.');
}
/* La carte en haut de Jour */
function ojCard() {
  const s = ojS(); try { ojTick(); } catch (e) {}
  const head = (icn, sub, title, right) => `<div class="row" style="gap:12px;align-items:center"><span class="sh-round dyic">${ic(icn, 20)}</span><div style="flex:1;min-width:0"><span class="sh-sub">${sub}</span><b class="dyn">${title}</b></div>${right || ''}</div>`;
  if (!ojOn() || !ojP()) {
    if (s && s.no) return ''; let pg = null; try { const p = progOn(); pg = p && p.v === 2 && p.g ? p : null; } catch (e) {}
    return `<div class="card sh-card dyrow ojinv">${head('target', pg ? T(`Programme « ${esc(pg.n)} »`, `Program “${esc(pg.n)}”`) : T('Ton coach te suit chaque semaine, jusqu’au bout', 'Your coach follows you every week, all the way'), pg ? T('Être suivi jusqu’à ton objectif', 'Get followed to your goal') : T('Fixe ton objectif', 'Set your goal'), `<button class="btn sm ghost" data-act="oj-no" aria-label="${T('Fermer', 'Close')}">${ic('x', 16)}</button>`)}
      <button class="btn sm primary block" data-act="oj-new" style="margin-top:10px">${T('Choisir mon objectif', 'Choose my goal')}</button></div>`;
  }
  const o = ojP(), au = ojAu(), P = o.P; let foot = '', line = '', bravo = '';
  if (au.fx && OJ_MS()[au.fx.replace(/\d+$/, '')] && !P.hit) { bravo = `<div class="row between ojbr"><b class="ojbravo">${ic('medal', 15)} ${ojMsTxt(au.fx)}</b><button class="btn sm ghost" data-act="oj-fx-x" aria-label="${T('Fermer', 'Close')}">${ic('x', 16)}</button></div>`; if (au.fxs !== au.fx) { au.fxs = au.fx; if (!navigator.webdriver) setTimeout(() => { try { confetti(60); } catch (e) {} }, 500); } }
  if (P.hit) foot = `<button class="btn primary block" data-act="oj-win">${ic('trophy', 16)} ${T('Voir ma réussite', 'See my achievement')}</button>`;
  else if (P.st === 'fini') { line = ojSay(o); foot = `<button class="btn primary block" data-act="oj-end">${T('Faire le point', 'Review it')}</button>`; }
  else if ((c => c && c.j && c.ok == null)(ojCiOf(coachWkKey()))) { line = T('Ton coach t’a proposé un ajustement. Rien ne change tant que tu n’as pas répondu.', 'Your coach suggested an adjustment. Nothing changes until you answer.'); foot = `<button class="btn primary block" data-act="oj-ci">${T('Voir la proposition', 'See the suggestion')}</button>`; }
  else if (ojDue()) { line = T('Ton bilan de la semaine est prêt. Deux minutes pour faire le point.', 'Your weekly check-in is ready. Two minutes to take stock.'); foot = `<button class="btn primary block" data-act="oj-ci">${T('Faire mon bilan', 'Do my check-in')}</button>`; }
  else line = ojNext(o);
  return `<div class="card sh-card dyrow ojcard" data-act="oj-open" role="button" tabindex="0">${head('target', T('Mon objectif', 'My goal'), `${esc(ojTitle(o.g))}<span class="dychev">${ic('chevr', 16)}</span>`)}
    ${ojPath(o)}<div class="row between ojstat">${ojPill(o)}<span class="small muted">${ojWkTxt(P)}</span></div>${bravo}${line ? `<p class="small ojline">${ojNb(line)}</p>` : ''}${foot ? `<div class="ojfoot">${foot}</div>` : ''}</div>`;
}
/* ---------- Graphique : une série (trait ou colonnes), une référence en pointillé, lecture au toucher ---------- */
function ojNice(lo, hi, zero) {
  if (zero) lo = 0; if (!(hi > lo)) hi = lo + 1; const raw = (hi - lo) / 3.2, mag = Math.pow(10, Math.floor(Math.log10(raw))), f = raw / mag, step = (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * mag;
  const T0 = []; for (let v = Math.ceil(lo / step - 1e-9) * step; v <= hi + step / 1e6; v += step) T0.push(Math.round(v * 1000) / 1000 + 0); /* + 0 : jamais « -0 » sur l'axe */
  if (zero) hi = Math.max(hi, T0[T0.length - 1]);
  return {lo, hi, ticks: T0};
}
let ojCh = null;
function ojChartData(o) {
  const g = o.g, t = ojToday(), cur = coachWkKey(), wl = k => ojD(k, {day: 'numeric', month: 'short'});
  const D = {type: 'line', pts: [], raw: [], plan: null, ref: null, refLab: '', band: null, x0: g.a, x1: t, zero: false, cap: '', fmt: v => ojNum(g, v), unit: ''};
  if (g.k === 'poids' || g.k === 'maint') {
    const ws = bodySeries('w'), from = fdShift(g.a, -3); D.raw = ws.filter(x => x.d >= from).map(x => ({d: x.d, v: +x.v})); if (!D.raw.length) return null;
    D.pts = D.raw.map(x => ({d: x.d, v: ojAvg(ws, x.d).v, l: ojD(x.d, {day: 'numeric', month: 'short'})}));
    D.x0 = from; D.fmt = v => `${dec1(v)} ${U()}`; D.unit = U();
    if (g.k === 'poids' && g.d) { D.plan = [{d: g.la || g.a, v: g.la ? g.lv : g.v0}, {d: g.d, v: g.v}]; D.x1 = g.d > t ? g.d : t; D.refLab = T(`Prévu : ${ojNum(g, g.v)}`, `Planned: ${ojNum(g, g.v)}`); }
    if (g.k === 'maint') { const b = SuiviRules.band(g.v, ojKgU()); D.band = [g.v - b, g.v + b]; D.x1 = fdShift(g.a, g.w * 7); D.refLab = T(`Zone : ${dec1(g.v - b)} à ${dec1(g.v + b)} ${U()}`, `Range: ${dec1(g.v - b)} to ${dec1(g.v + b)} ${U()}`); }
    D.cap = T('Trait : ta moyenne sur 7 jours. Points : tes pesées.', 'Line: your 7-day average. Dots: your weigh-ins.');
  } else if (g.k === 'force' || g.k === 'course') {
    const from = ojWkOf(fdShift(g.a, -28)), by = new Map();
    if (g.k === 'force') ojExSets(g.ex, from).forEach(x => { const k = ojWkOf(x.d); by.set(k, Math.max(by.get(k) || 0, ojScore(g, x))); });
    else ojRuns(g.ak, from).forEach(x => { const k = ojWkOf(x.d); by.set(k, Math.max(by.get(k) || 0, x.km)); });
    D.pts = [...by.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([d, v]) => ({d, v, l: T(`Semaine du ${wl(d)}`, `Week of ${wl(d)}`)}));
    D.x0 = from; D.x1 = g.d && g.d > t ? g.d : t; D.ref = g.k === 'force' ? g.tv : g.v;
    D.refLab = g.k === 'course' ? T(`Objectif : ${ojNum(g, g.v)}`, `Goal: ${ojNum(g, g.v)}`) : g.bw ? T(`Objectif : ${g.r} répétitions`, `Goal: ${g.r} reps`) : T(`Objectif : ${ojNum(g, g.tv)} en 1RM estimé`, `Goal: ${ojNum(g, g.tv)} estimated 1RM`);
    D.cap = g.k === 'course' ? T('Ta plus longue sortie de chaque semaine.', 'Your longest outing each week.') : g.bw ? T('Ton meilleur nombre de répétitions, semaine par semaine.', 'Your best rep count, week by week.') : T('Ton meilleur 1RM estimé (charge et répétitions), semaine par semaine.', 'Your best estimated 1RM (weight and reps), week by week.');
    if (g.k === 'course') { D.type = 'cols'; D.zero = true; }
  } else {
    const L = [...ojWks(g), {k: cur, n: ojSesN(cur), t: ojPlanN(cur), now: 1}].slice(-16);
    D.type = 'cols'; D.zero = true; D.pts = L.map(x => ({d: x.k, v: x.n, t: x.t, now: x.now, l: T(`Semaine du ${wl(x.k)}`, `Week of ${wl(x.k)}`)})); D.fmt = v => T(`${v} ${v > 1 ? 'jours' : 'jour'}`, `${v} ${v > 1 ? 'days' : 'day'}`);
    if (g.k === 'regul') { D.ref = g.n; D.refLab = T(`Objectif : ${g.n} ${g.n > 1 ? 'jours' : 'jour'}`, `Goal: ${g.n} ${g.n > 1 ? 'days' : 'day'}`); }
    D.cap = T('Tes jours d’entraînement, semaine par semaine. La dernière colonne est la semaine en cours.', 'Your training days, week by week. The last column is the current week.');
  }
  return D;
}
function ojChart(o) {
  const D = ojChartData(o); ojCh = null; if (!D || !D.pts.length) return '';
  const W = 340, H = 158, mL = 38, mR = 12, mT = 22, mB = 22, pw = W - mL - mR, ph = H - mT - mB, day = d => +new Date(d + 'T12:00:00') / 864e5;
  const vals = [...D.pts.map(p => p.v), ...D.raw.map(p => p.v), ...(D.plan ? D.plan.map(p => p.v) : []), ...(D.ref != null ? [D.ref] : []), ...(D.band || []), ...D.pts.map(p => p.t).filter(v => v != null)];
  const lo = Math.min(...vals), hi = Math.max(...vals), pad = Math.max((hi - lo) * .14, D.unit ? .5 : .1), N = ojNice(lo - pad, hi + (D.zero ? Math.max(pad, 1) : pad), D.zero);
  const Y = v => mT + (N.hi - v) / (N.hi - N.lo) * ph, cols = D.type === 'cols', n = D.pts.length, slot = pw / Math.max(n, cols ? 6 : 1);
  const X = cols ? (p, i) => mL + slot * (i + .5) : p => mL + (day(p.d) - day(D.x0)) / Math.max(1, day(D.x1) - day(D.x0)) * pw, f1 = v => (Math.round(v * 10) / 10).toFixed(1);
  const tick = v => DN(v), grid = N.ticks.map(v => `<line x1="${mL}" x2="${W - mR}" y1="${f1(Y(v))}" y2="${f1(Y(v))}" class="ojgr"/><text x="${mL - 6}" y="${f1(Y(v) + 3.5)}" text-anchor="end" class="ojtx">${tick(v)}</text>`).join('');
  const px = D.pts.map((p, i) => X(p, i)), last = D.pts[n - 1]; let marks = '', refs = '';
  if (D.band) refs += `<rect x="${mL}" y="${f1(Y(D.band[1]))}" width="${pw}" height="${f1(Y(D.band[0]) - Y(D.band[1]))}" class="ojband"/><text x="${W - mR}" y="${f1(Y(D.band[1]) - 5)}" text-anchor="end" class="ojtx">${esc(D.refLab)}</text>`;
  if (D.plan) refs += `<line x1="${f1(X(D.plan[0]))}" y1="${f1(Y(D.plan[0].v))}" x2="${f1(X(D.plan[1]))}" y2="${f1(Y(D.plan[1].v))}" class="ojref"/><text x="${W - mR}" y="${f1(D.plan[1].v < D.plan[0].v ? Math.min(H - mB - 4, Y(D.plan[1].v) + 13) : Math.max(mT - 8, Y(D.plan[1].v) - 7))}" text-anchor="end" class="ojtx">${esc(D.refLab)}</text>`;
  if (D.ref != null) refs += `<line x1="${mL}" x2="${W - mR}" y1="${f1(Y(D.ref))}" y2="${f1(Y(D.ref))}" class="ojref"/><text x="${W - mR}" y="${f1(Y(D.ref) - 6)}" text-anchor="end" class="ojtx">${esc(D.refLab)}</text>`;
  if (cols) { const bw = Math.min(24, slot * .62);
    marks = D.pts.map((p, i) => { const x = px[i] - bw / 2, y = Y(p.v), h = Y(0) - y, r = Math.min(4, h); return (p.v > 0 ? `<path d="M${f1(x)} ${f1(Y(0))}V${f1(y + r)}a${r} ${r} 0 0 1 ${r} -${r}h${f1(bw - 2 * r)}a${r} ${r} 0 0 1 ${r} ${r}V${f1(Y(0))}z" class="ojcol${p.now ? ' now' : ''}"/>` : '') + (p.t != null && D.ref == null && p.t > 0 ? `<line x1="${f1(x - 2)}" x2="${f1(x + bw + 2)}" y1="${f1(Y(p.t))}" y2="${f1(Y(p.t))}" class="ojref"/>` : ''); }).join('');
    marks += `<text x="${f1(px[n - 1])}" y="${f1(Y(last.v) - 6)}" text-anchor="middle" class="ojval">${tick(Math.round(last.v * 10) / 10)}</text>`;
  } else {
    marks = D.raw.map(p => `<circle cx="${f1(X(p))}" cy="${f1(Y(p.v))}" r="2.2" class="ojraw"/>`).join('') + (n > 1 ? `<polyline points="${D.pts.map((p, i) => f1(px[i]) + ',' + f1(Y(p.v))).join(' ')}" class="ojln"/>` : '');
    const ex = px[n - 1], ey = Y(last.v), right = ex > W - mR - 46; marks += `<circle cx="${f1(ex)}" cy="${f1(ey)}" r="4" class="ojend"/><text x="${f1(right ? ex - 8 : ex + 8)}" y="${f1(ey - 8)}" text-anchor="${right ? 'end' : 'start'}" class="ojval">${tick(Math.round(last.v * 10) / 10)}</text>`;
  }
  const xl = cols ? `<text x="${f1(px[0])}" y="${H - 6}" text-anchor="middle" class="ojtx">${esc(ojD(D.pts[0].d, {day: 'numeric', month: 'short'}))}</text>${n > 3 ? `<text x="${f1(px[n - 1])}" y="${H - 6}" text-anchor="middle" class="ojtx">${esc(ojD(last.d, {day: 'numeric', month: 'short'}))}</text>` : ''}`
    : `<text x="${mL}" y="${H - 6}" class="ojtx">${esc(ojD(D.x0, {day: 'numeric', month: 'short'}))}</text><text x="${W - mR}" y="${H - 6}" text-anchor="end" class="ojtx">${esc(ojD(D.x1, {day: 'numeric', month: 'short'}))}</text>`;
  const planAt = d => D.plan ? D.plan[0].v + (D.plan[1].v - D.plan[0].v) * Math.max(0, Math.min(1, (day(d) - day(D.plan[0].d)) / Math.max(1, day(D.plan[1].d) - day(D.plan[0].d)))) : null;
  const read = p => { const pl = planAt(p.d); return `<b>${esc(p.l)}</b> ${esc(D.fmt(Math.round(p.v * 10) / 10))}${pl != null && p.d >= D.plan[0].d ? ` <span class="muted">${T('prévu', 'planned')} ${esc(D.fmt(Math.round(pl * 10) / 10))}</span>` : ''}${p.t != null ? ` <span class="muted">${T('sur', 'of')} ${p.t}</span>` : ''}`; };
  ojCh = {px, tx: D.pts.map(read), W, top: mT, bot: H - mB};
  return `<div class="card ojchart" id="ojch"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(D.cap)}">${grid}${refs}${marks}<line class="ojcross" x1="0" x2="0" y1="${mT}" y2="${H - mB}" style="display:none"/>${xl}</svg>
    <p class="small ojread" id="ojread" aria-live="polite">${ojCh.tx[n - 1]}</p><p class="small muted" style="margin:2px 0 0">${D.cap}${D.plan ? ' ' + T('Pointillé : la ligne prévue.', 'Dashed: the planned line.') : ''}</p>
    <details class="ojtbl"><summary>${T('Voir les chiffres', 'See the numbers')}</summary>${D.pts.slice(-14).reverse().map(p => `<div class="row between small"><span>${esc(p.l)}</span><span>${read(p).replace(/^<b>.*?<\/b> /, '')}</span></div>`).join('')}</details></div>`;
}
/* Toucher ou glisser sur le graphique : la ligne de lecture suit le doigt */
function ojChartBind() {
  const box = $('#ojch'), sv = box && box.querySelector('svg'), C = ojCh; if (!sv || !C) return;
  const cross = sv.querySelector('.ojcross'), out = $('#ojread');
  const at = e => { const r = sv.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * C.W; let bi = 0; C.px.forEach((v, i) => { if (Math.abs(v - x) < Math.abs(C.px[bi] - x)) bi = i; }); cross.setAttribute('x1', C.px[bi]); cross.setAttribute('x2', C.px[bi]); cross.style.display = ''; out.innerHTML = C.tx[bi]; };
  sv.addEventListener('pointerdown', at); sv.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' || e.buttons || e.pressure > 0) at(e); });
}
/* ---------- La page du suivi ---------- */
function ojOpen() {
  try { ojTick(); } catch (e) {} const o = ojP(), s = ojS(); if (!o) { ojNew(); return; }
  const g = o.g, P = o.P, au = ojAu(), by = ojBy(), c = ptC(), wk = coachWkKey(), ci = ojCiOf(wk), due = ojDue(), rl = ojRl();
  if (au.fx) { delete au.fx; save(); }
  const sub = `${g.d ? T(`Du ${ojD(g.a)} au ${ojD(g.d, {day: 'numeric', month: 'long', year: 'numeric'})}`, `${ojD(g.a)} to ${ojD(g.d, {day: 'numeric', month: 'long', year: 'numeric'})}`) : T(`Depuis le ${ojD(g.a)}`, `Since ${ojD(g.a)}`)}<br>${ojWkTxt(P)}`;
  const rows = ojWeekRows(o).map(r => `<div class="gwrow${r.ok ? ' ok' : ''}">${ic(r.ok ? 'ccheck' : 'circle', 18)}<span style="flex:1;min-width:0"><b>${r.t}</b><br><span class="small muted">${r.sub}</span></span>${r.btn || ''}</div>`).join('');
  const who = by === 'pt' ? `<div class="row" style="gap:10px;align-items:center">${ptAv(c.n)}<div style="flex:1;min-width:0"><b>${esc(c.n)}</b><div class="small muted">${T('Ton entraîneur reçoit tes bilans et ajuste ton plan.', 'Your coach gets your check-ins and adjusts your plan.')}</div></div></div>`
    : `<div class="row" style="gap:10px;align-items:center">${ojAv()}<div style="flex:1;min-width:0"><b>${esc(coachNm())}</b><div class="small muted">${T('Fait le point avec toi chaque semaine. Rien ne change sans ton accord.', 'Checks in with you every week. Nothing changes without your OK.')}</div></div></div>`;
  const next = P.hit ? `<button class="btn primary block" data-act="oj-win" style="margin-top:12px">${ic('trophy', 16)} ${T('Voir ma réussite', 'See my achievement')}</button>` : P.st === 'fini' ? `<button class="btn primary block" data-act="oj-end" style="margin-top:12px">${T('Faire le point', 'Review it')}</button>`
    : due ? `<button class="btn primary block" data-act="oj-ci" style="margin-top:12px">${T('Faire mon bilan de la semaine', 'Do my weekly check-in')}</button>` : `<p class="small muted" style="margin:10px 0 0">${ci ? T(`Bilan fait. Le prochain : ${ojD(fdShift(wk, 7), {weekday: 'long', day: 'numeric', month: 'long'})}.`, `Check-in done. Next one: ${ojD(fdShift(wk, 7), {weekday: 'long', day: 'numeric', month: 'long'})}.`) : T(`Premier bilan : ${ojD(fdShift(wk, 7), {weekday: 'long', day: 'numeric', month: 'long'})}.`, `First check-in: ${ojD(fdShift(wk, 7), {weekday: 'long', day: 'numeric', month: 'long'})}.`)}${ci ? ` <button class="linkbtn small" data-act="oj-ci">${T('Le revoir', 'Review it')}</button>` : ''}</p>`;
  const lastCi = ojCis().slice(-1)[0], fo = lastCi && lastCi.fo && OJ_FO()[lastCi.fo];
  const ms = Object.entries(au.ms).filter(([id]) => OJ_MS()[id.replace(/\d+$/, '')]).sort((a, b) => b[1].localeCompare(a[1]) || b[0].localeCompare(a[0])).slice(0, 8);
  const cis = ojCis().slice().reverse().slice(0, 8), H = (Array.isArray(s.h) ? s.h : []).slice().reverse().slice(0, 5);
  const pz = ojPause() ? `<div class="ojnote">${ic('leaf', 16)}<span>${T(`Semaine de maintien jusqu’au ${ojD(s.pz.b)}. Tes calories sont remontées au maintien : c’est voulu, pour repartir en forme.`, `Maintenance week until ${ojD(s.pz.b)}. Your calories are back up to maintenance: on purpose, so you come back strong.`)}</span></div>` : '';
  modal(`${shHead(esc(ojTitle(g)), sub)}<div class="sbd ojhub">
    <div class="ojhero">${ojPath(o, 1)}<div class="ojstat">${ojPill(o)}</div><p class="ojsay">${ojNb(ojSay(o))}</p>${(g.k === 'poids' || g.k === 'maint') && o.m.cur > 0 ? `<p class="small muted" style="margin:8px 0 0">${o.m.n7 ? T(`${ojNum(g, o.m.cur)} : la moyenne de tes ${o.m.n7 > 1 ? o.m.n7 + ' pesées' : 'pesées (une seule)'} des 7 derniers jours.`, `${ojNum(g, o.m.cur)}: the average of your ${o.m.n7 > 1 ? o.m.n7 + ' weigh-ins' : 'weigh-ins (only one)'} from the last 7 days.`) : T(`Aucune pesée depuis ${o.m.old} jours : ce chiffre date.`, `No weigh-in for ${o.m.old} days: this number is old.`)}</p>` : ''}${ojExpPc(o) != null ? `<p class="small muted ojleg"><span class="ojexp"></span>${T('Où le plan te voyait aujourd’hui', 'Where the plan had you today')}</p>` : ''}</div>
    ${pz}${(g.k === 'poids' || g.k === 'maint') && !ojKc() ? `<div class="ojnote info">${ic('info', 16)}<span>${T('Il manque ta taille, ton âge ou ton sexe : sans eux, ton coach ne peut pas régler tes calories.', 'Your height, age or sex is missing: without them, your coach can’t set your calories.')} <button class="linkbtn small" data-act="oj-go" data-v="profil">${T('Compléter mon profil', 'Complete my profile')}</button></span></div>` : ''}${ojChart(o)}
    <div class="card"><b>${T('Cette semaine', 'This week')}</b>${rows || `<p class="small muted" style="margin:6px 0 0">${T('Rien de prévu cette semaine.', 'Nothing planned this week.')}</p>`}${fo ? `<div class="ojfocus"><span class="small muted">${T('Ton focus, choisi au dernier bilan', 'Your focus, set at the last check-in')}</span><b>${fo[0]}</b><span class="small">${fo[1]}</span></div>` : ''}</div>
    <div class="card"><b>${T('Ton suivi', 'Your follow-up')}</b><div style="margin-top:10px">${who}</div>${next}
      <label class="ojlab">${T('Relances', 'Reminders')}</label><div class="seg ojseg" role="group" aria-label="${T('Relances', 'Reminders')}">${OJ_RL().map(([v, l]) => `<button class="${rl === v ? 'on' : ''}" aria-pressed="${rl === v}" data-act="oj-rl" data-v="${v}">${l}</button>`).join('')}</div>
      <p class="small muted" style="margin:6px 0 0">${OJ_RL(g.k === 'poids' || g.k === 'maint').find(x => x[0] === rl)[2]}${notifOn() || (typeof LV === 'function' && LV()) ? '' : ' ' + T('Active les notifications de Runelift dans Réglages pour les recevoir.', 'Turn on Runelift notifications in Settings to get them.')}</p>
      ${ptC() && !ptC().stop ? `<label class="ojlab">${T('Qui te suit', 'Who follows you')}</label><div class="seg ojseg">${[['app', T('Le coach de l’appli', 'The app coach')], ['pt', esc(ptC().n)]].map(([v, l]) => `<button class="${by === v ? 'on' : ''}" data-act="oj-by" data-v="${v}">${l}</button>`).join('')}</div>` : ''}</div>
    ${ms.length ? `<div class="card"><b>${T('Étapes franchies', 'Milestones reached')}</b>${ms.map(([id, d]) => `<div class="row between small ojms"><span>${ic('medal', 15)} ${ojMsTxt(id)}</span><span class="muted">${ojD(d, {day: 'numeric', month: 'short'})}</span></div>`).join('')}</div>` : ''}
    ${cis.length ? `<div class="card"><b>${T('Tes bilans', 'Your check-ins')}</b>${cis.map(x => `<button class="ojcirow" data-act="oj-ci-see" data-w="${x.w}"><span><b>${T('Semaine du', 'Week of')} ${ojD(fdShift(x.w, -7))}</b><br><span class="small muted">${esc(ojCiSum(x))}</span></span>${ic('chevr', 16)}</button>`).join('')}</div>` : ''}
    ${H.length ? `<div class="card"><b>${T('Objectifs passés', 'Past goals')}</b>${H.map(x => `<div class="row between small ojms"><span>${esc(x.t || '')}</span><span class="muted">${x.r === 'ok' ? T('Atteint', 'Reached') : x.r === 'stop' ? T('Arrêté', 'Stopped') : T(`${+x.p || 0} % du chemin`, `${+x.p || 0}% of the way`)}</span></div>`).join('')}</div>` : ''}
    <p class="small muted" style="margin:14px 2px 0">${T('Ce suivi ne remplace pas un professionnel de la santé. Pour une douleur, un malaise ou un doute sur ta santé, consulte.', 'This follow-up doesn’t replace a health professional. For pain, feeling unwell or a health concern, see one.')}</p></div>
    <div class="sft"><div class="row" style="gap:8px">${g.k === 'maint' || g.k === 'plan' ? '' : `<button class="btn" style="flex:1" data-act="oj-edit">${T('Modifier', 'Edit')}</button>`}<button class="btn" style="flex:1" data-act="oj-stop">${T('Arrêter le suivi', 'Stop the follow-up')}</button></div></div>`, {fs: true, id: 'ojhub', onclose: ojShut});
  ojChartBind();
  { const el = document.querySelector('#ojhub .ojpath'), p = el && el.dataset.p; if (el && !matchMedia('(prefers-reduced-motion: reduce)').matches && !navigator.webdriver) { el.style.setProperty('--p', '0%'); requestAnimationFrame(() => requestAnimationFrame(() => { el.classList.add('anim'); el.style.setProperty('--p', p + '%'); })); } }
}
/* Espaces insécables du français : « : » et les guillemets ne passent jamais seuls à la ligne */
const ojNb = t => String(t).replace(/ ([:;»])/g, '\u00a0$1').replace(/« /g, '«\u00a0');
/* Une fenêtre du suivi redessinée sur place (étapes) : mêmes finitions que modal() */
function ojFill(box) { try { iconize(box); } catch (e) {} try { a11yFix(box); const h = box.querySelector('h1,h2,h3'); if (h) { h.id = h.id || 'ojh' + Date.now().toString(36); box.setAttribute('aria-labelledby', h.id); } } catch (e) {} }
/* Une fenêtre du suivi se ferme : la carte de Jour derrière elle se remet à jour (bilan fait, relance changée, étape vue) */
function ojShut() { setTimeout(() => { try { if (!modals.length && (cur().v === 'day' || cur().v === 'measures')) render(); } catch (e) {} }, 0); }
/* Le visage du coach : le familier en mode Aventure, sinon le robot */
function ojAv() { const p = coachPer(); return p ? `<img class="ojav" src="${p.img}" alt="" width="40" height="40">` : `<span class="ojoi">${ic('bot', 20)}</span>`; }
/* Niveaux de relance (w = objectif de poids : les pesées en font partie) */
const OJ_RL = w => [[1, T('Doux', 'Light'), T('Un seul rappel : ton bilan de la semaine.', 'One reminder only: your weekly check-in.')],
  [2, T('Normal', 'Regular'), w ? T('Ton bilan, plus un mot à mi-semaine s’il manque des pesées ou des entraînements.', 'Your check-in, plus a midweek note if weigh-ins or workouts are missing.') : T('Ton bilan, plus un mot à mi-semaine s’il manque des entraînements.', 'Your check-in, plus a midweek note if workouts are missing.')],
  [3, T('Serré', 'Close'), w ? T('Ton bilan, la mi-semaine, la fin de semaine et les pesées.', 'Your check-in, midweek, the end of the week and weigh-ins.') : T('Ton bilan, la mi-semaine et la fin de semaine.', 'Your check-in, midweek and the end of the week.')]];
/* Actions du suivi (branchées dans evenements.js) */
function ojAct(act, b) {
  const s = ojS(), v = b.dataset.v;
  switch (act) {
    case 'oj-open': ojOpen(); return true;
    case 'oj-no': (S.suivi = ojS() || {}).no = 1; save(); render(); return true;
    case 'oj-new': closeAll(); ojNew(false, v === 'wg'); return true;
    case 'oj-edit': closeAll(); ojNew(true); return true;
    case 'oj-rl': if (s) { s.rl = Math.max(1, Math.min(3, +v || 2)); save(); try { coachRs(); } catch (e) {} closeAll(); ojOpen(); } return true;
    case 'oj-by': if (s) { s.by = v === 'pt' && ptC() ? 'pt' : 'app'; save(); closeAll(); ojOpen(); } return true;
    case 'oj-fx-x': if (s) { delete ojAu().fx; save(); render(); } return true;
    case 'oj-bw': ojBack = 1; bwQuick(); return true;
    case 'oj-go': closeAll(); if (v === 'food') go('food', {d: ojToday()}); else if (v === 'measures') go('measures'); else if (v === 'coach') { setRoot('coach'); render(); } else if (v === 'hurt') { setRoot('profile'); go('setp', {k: 'hurt'}); } else if (v === 'profil') openOnboard('edit'); return true;
    case 'oj-stop': if (!ask(T('Arrêter le suivi de cet objectif? Tes bilans seront retirés ; tes séances, ton poids et ton plan nutrition restent.', 'Stop following this goal? Your check-ins will be removed; your workouts, weight and nutrition plan stay.'))) return true; closeAll(); ojEnd(true); return true;
  }
  return ojActCi(act, b) || ojActNew(act, b) || ojActFin(act, b);
}
/* Après une pesée rapide lancée depuis la page du suivi : on y revient */
let ojBack = 0;
function ojAfter() { if (!ojBack) return; ojBack = 0; if (ojOn()) setTimeout(() => { try { ojOpen(); } catch (e) {} }, 60); }
