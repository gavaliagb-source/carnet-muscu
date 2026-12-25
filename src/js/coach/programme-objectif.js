/* ===================== Programmes avec un objectif daté (choix du propriétaire, 25 déc. 2026) =====================
   Bloc PROGRAMME du coach (règles pures : coach-prog.js, ProgRules) → carte « Voir le programme » → page d'aperçu complète → Appliquer.
   Appliqué : S.coachProg = {id, v: 2, n, a (lundi de départ), w (semaines, 52 au plus), dl, g (objectif), w0 (poids de départ), nu (nutrition par semaines),
   wk: [{f, dl, it: [{d (0 = lundi), k: mu|cd|st, id, n, l (allégé)}]}], fw (semaine du dernier suivi), nk (phase de nutrition appliquée)}.
   Les plans cardio créés portent pg = id du programme (retirés quand il est remplacé ou arrêté).
   Effets : weekPlan (musculation du jour) → pgWeekPlan ; plToday (cardio, étirements) → pgToday ; coachWoAdj (séance allégée) → pgLite ;
   suivi du lundi et phases de nutrition → pgFollow (dans coachMoreCards). Sécurité : ProgRules.check, un danger bloque Appliquer. */
let pgDraft = null;
const pgW0 = () => { try { const ws = bodySeries('w'); return ws.length ? +ws[ws.length - 1].v : 0; } catch (e) { return 0; } };
function pgParse(body) { const P = ProgRules.parse(body, {today: dkey(new Date()), unit: U()}); P.chk = ProgRules.check(P, {w0: pgW0(), u: U(), today: dkey(new Date())}); return P; }
const pgDanger = P => P.chk.some(x => x.lv === 'danger');
const pgD = (s, o) => new Date(s + 'T12:00:00').toLocaleDateString(LOC(), o || {day: 'numeric', month: 'long', year: 'numeric'});
function pgMsg(c) {
  const M = {
    date: ['Il manque la date de l’objectif : demande à ton coach de la préciser.', 'The goal date is missing: ask your coach to add it.'],
    past: ['La date de l’objectif est déjà passée.', 'The goal date has already passed.'],
    long: [`Plus d’un an : le programme s’arrête à ${ProgRules.MAXW} semaines.`, `More than a year: the program stops at ${ProgRules.MAXW} weeks.`],
    wnone: ['Le poids visé est illisible.', 'The target weight can’t be read.'],
    w0: ['Pèse-toi d’abord (Profil > Mesures) : la vitesse de perte ne peut pas être vérifiée sans ton poids actuel.', 'Weigh yourself first (Profile > Measurements): the pace can’t be checked without your current weight.'],
    wlow: ['Poids visé trop bas pour être sain.', 'Target weight too low to be healthy.'],
    wfast: [`Pas sécuritaire : ${DN(c.per)} ${c.u} par semaine, soit ${DN(c.pct)} % de ton poids. Au plus 1 % par semaine : il faudrait au moins ${c.ok} semaines.`, `Not safe: ${DN(c.per)} ${c.u} a week, ${DN(c.pct)}% of your weight. At most 1% a week: it would take at least ${c.ok} weeks.`],
    wbrisk: [`Rythme soutenu : ${DN(c.pct)} % de ton poids par semaine. Faisable, mais garde tes protéines hautes.`, `Brisk pace: ${DN(c.pct)}% of your weight a week. Doable, but keep your protein high.`],
    wgain: [`Prise rapide : ${DN(c.pct)} % par semaine, une partie sera du gras.`, `Fast gain: ${DN(c.pct)}% a week, some of it will be fat.`],
    kcal: [`Pas sécuritaire : ${c.kcal} kcal par jour, c’est trop peu. Jamais sous 1 200 kcal sans suivi médical.`, `Not safe: ${c.kcal} kcal a day is too little. Never below 1,200 kcal without medical supervision.`],
    kcallow: [`${c.kcal} kcal par jour, c’est bas : surveille ton énergie et ton sommeil.`, `${c.kcal} kcal a day is low: watch your energy and sleep.`],
    prot: [`${c.p} g de protéines par jour, c’est beaucoup plus que nécessaire.`, `${c.p} g of protein a day is far more than needed.`],
    racefast: [`Trop court pour préparer ${DN(c.km)} km sans risque de blessure : prévois au moins ${c.min} semaines.`, `Too short to train for ${DN(c.km)} km without injury risk: plan at least ${c.min} weeks.`],
    jump: [`Le volume de cardio monte de plus de 35 % en semaine ${c.w} : risque de blessure.`, `Cardio volume jumps more than 35% in week ${c.w}: injury risk.`],
    empty: ['Le programme ne contient aucune séance.', 'The program has no sessions.'],
    holes: [`${c.n} ${c.n > 1 ? 'semaines sans rien de prévu' : 'semaine sans rien de prévu'}.`, `${c.n} week${c.n > 1 ? 's' : ''} with nothing planned.`],
    miss: [`Introuvable dans ton carnet : ${c.n}. Applique d’abord la carte de la routine, ou demande à ton coach de la créer.`, `Not found in your log: ${c.n}. Apply the routine card first, or ask your coach to create it.`]
  };
  return T(...(M[c.code] || ['', '']));
}
/* Une séance d'un jour : code SEANCE (cardio, étirement) ou nom d'une routine de musculation */
function pgRes(P, o) {
  const s = P.ses[o.ref.toLowerCase()], nm = x => norm(x || '');
  if (s && s.k === 'cd') return {k: 'cd', n: s.n, s};
  if (s && s.k === 'st') { const r = stAll().find(x => nm(x.n[0]) === nm(s.n) || nm(x.n[1]) === nm(s.n)) || stAll().find(x => nm(x.n[0]).includes(nm(s.n)) || nm(s.n).includes(nm(x.n[0]))); return {k: 'st', n: s.n, id: r ? r.id : '', miss: !r}; }
  const r = S.routines.find(x => nm(x.name) === nm(o.ref)) || S.routines.find(x => nm(x.name).includes(nm(o.ref)) || nm(o.ref).includes(nm(x.name)));
  return {k: 'mu', n: r ? r.name : o.ref, id: r ? r.id : '', miss: !r};
}
function pgChecks(P) { const miss = new Set(); P.wk.forEach(W => W.it.forEach(o => { const x = pgRes(P, o); if (x.miss) miss.add(x.n); })); return [...P.chk, ...(miss.size ? [{lv: 'warn', code: 'miss', n: [...miss].slice(0, 4).join(', ')}] : [])]; }
function pgGoalTxt(g, w0) {
  if (!g) return ''; const d = g.d ? pgD(g.d) : '';
  if (g.k === 'poids') return T(`Objectif : ${DN(g.v)} ${g.u} le ${d}`, `Goal: ${DN(g.v)} ${g.u} by ${d}`) + (w0 ? T(` (départ : ${DN(w0)} ${U()})`, ` (start: ${DN(w0)} ${U()})`) : '');
  if (g.k === 'course') return T(`Course : ${esc(g.t)} · ${d}`, `Race: ${esc(g.t)} · ${d}`);
  if (g.k === 'force') return T(`Objectif de force : ${esc(g.t)} le ${d}`, `Strength goal: ${esc(g.t)} by ${d}`);
  return T(`Objectif : ${esc(g.t)} · ${d}`, `Goal: ${esc(g.t)} · ${d}`);
}
const PG_DAY = () => days().map(x => x.slice(0, 3));
function pgWeekHtml(P, i, live) {
  const W = P.wk[i], a = ProgRules.addD(P.a, i * 7), v = ProgRules.weekVol(P, i), now = live && ProgRules.dayOf(P.a, P.w, dkey(new Date()));
  const cur = now && now.w === i + 1, rows = W.it.slice().sort((x, y) => x.d - y.d).map(o => { const x = pgRes(P, o), tot = x.s ? cdpTotTxt(x.s.steps) : '';
    return `<div class="pgday"><span class="pgdn">${esc(PG_DAY()[o.d])}</span><span class="pgdk pg-${x.k}">${ic(x.k === 'mu' ? 'dumbbell' : x.k === 'cd' ? 'heartp' : 'yoga', 14)}</span><div class="pgdt"><b${x.miss ? ' class="pgmiss"' : ''}>${esc(x.n)}${o.lite ? ` <span class="pgl">${T('allégée', 'lighter')}</span>` : ''}</b>${tot ? `<small>${esc(tot)}${x.s && x.s.steps.some(s => s.s) ? ' · ' + esc(cdpSum(x.s.steps)) : ''}</small>` : ''}</div></div>`; }).join('');
  const sum = [W.it.length ? T(`${W.it.length} ${W.it.length > 1 ? 'séances' : 'séance'}`, `${W.it.length} session${W.it.length > 1 ? 's' : ''}`) : T('Rien de prévu', 'Nothing planned'), v.sec ? Math.round(v.sec / 60) + ' min' : '', v.km ? cdpKmTxt(v.km) : ''].filter(Boolean).join(' · ');
  return `<details class="pgwk${W.dl ? ' dl' : ''}${cur ? ' cur' : ''}"${cur ? ' open' : ''}><summary><span class="pgwn">${T('S', 'W')}${i + 1}</span><div class="pgws"><b>${esc(W.f || T(`Semaine ${i + 1}`, `Week ${i + 1}`))}${W.dl ? ` <span class="pgl">${T('légère', 'light')}</span>` : ''}${cur ? ` <span class="pgl now">${T('en cours', 'current')}</span>` : ''}</b><small>${pgD(a, {day: 'numeric', month: 'short'})} · ${sum}</small></div>${ic('chevr', 16)}</summary>${rows || `<p class="small muted" style="margin:6px 0 0">${T('Repos ou rien de prévu.', 'Rest or nothing planned.')}</p>`}</details>`;
}
function pgChart(P, w0) {
  const g = P.g; if (!g || g.k !== 'poids' || !(g.v > 0) || !(w0 > 0)) return '';
  const cv = v => g.u === U() ? v : g.u === 'kg' ? v * 2.2046 : v / 2.2046, tv = cv(g.v), end = g.d, a = P.a, W = 320, H = 110;
  const pts = (() => { try { return bodySeries('w').filter(x => x.d >= a && x.d <= end); } catch (e) { return []; } })();
  const lo = Math.min(tv, w0, ...pts.map(x => +x.v)) - 1, hi = Math.max(tv, w0, ...pts.map(x => +x.v)) + 1, span = Math.max(1, new Date(end + 'T12:00:00') - new Date(a + 'T12:00:00'));
  const X = d => 10 + (new Date(d + 'T12:00:00') - new Date(a + 'T12:00:00')) / span * (W - 20), Y = v => 8 + (hi - v) / (hi - lo) * (H - 24);
  return `<div class="pgchart"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${T('Poids prévu', 'Planned weight')}"><line x1="${X(a)}" y1="${Y(w0)}" x2="${X(end)}" y2="${Y(tv)}" class="pgln"/>${pts.map(x => `<circle cx="${X(x.d).toFixed(1)}" cy="${Y(+x.v).toFixed(1)}" r="3" class="pgpt"/>`).join('')}<text x="10" y="${H - 4}" class="pgtx">${DN(Math.round(w0 * 10) / 10)} ${U()}</text><text x="${W - 10}" y="${H - 4}" text-anchor="end" class="pgtx">${DN(Math.round(tv * 10) / 10)} ${U()}</text></svg><small class="muted">${T('Ligne : poids prévu. Points : tes pesées.', 'Line: planned weight. Dots: your weigh-ins.')}</small></div>`;
}
/* La page d'aperçu (fenêtre plein écran) : draft = programme proposé par le coach ; sinon le programme appliqué */
function pgOpen(P, draft) {
  pgDraft = draft ? {P, ...draft} : null;
  const live = !draft, w0 = live ? +(S.coachProg.w0 || 0) : pgW0(), chk = live ? [] : pgChecks(P), bad = chk.some(x => x.lv === 'danger'), old = !live && progOn();
  const end = ProgRules.addD(P.a, P.w * 7 - 1);
  const box = chk.length ? `<div class="pgchk">${chk.map(c => `<p class="pg-${c.lv}">${ic('alert', 15)} ${pgMsg(c)}</p>`).join('')}</div>` : '';
  const nu = P.nu.length ? `<div class="pgsec"><b>${T('Alimentation', 'Nutrition')}</b>${P.nu.map(n => `<div class="row between small"><span>${T(n.a === n.b ? `Semaine ${n.a}` : `Semaines ${n.a} à ${n.b}`, n.a === n.b ? `Week ${n.a}` : `Weeks ${n.a} to ${n.b}`)}</span><span>${n.kcal} kcal${n.p ? ` · ${n.p} g ${T('protéines', 'protein')}` : ''}</span></div>`).join('')}<small class="muted">${T('Appliqué à ton journal alimentaire, semaine par semaine.', 'Applied to your food diary, week by week.')}</small></div>` : '';
  const foot = live ? `<div class="row" style="gap:8px"><button class="btn" data-act="close" style="flex:1">${T('Fermer', 'Close')}</button><button class="btn" data-act="pg-stop" style="flex:1">${T('Arrêter le programme', 'Stop the program')}</button></div>`
    : bad ? `<button class="btn primary block" data-act="pg-ask" data-q="${esc(T('Ce programme n’est pas sécuritaire. Refais-le avec un objectif réaliste (date plus loin ou objectif plus petit), sans descendre sous 1 200 kcal.', 'This program isn’t safe. Redo it with a realistic goal (a later date or a smaller target), never below 1,200 kcal.'))}">${T('Demander un plan sécuritaire', 'Ask for a safe plan')}</button><p class="small muted" style="margin:6px 0 0;text-align:center">${T('Appliquer est bloqué : ce plan pourrait te faire du mal.', 'Apply is blocked: this plan could hurt you.')}</p>`
    : `<button class="btn primary block" data-act="pg-apply">${ic('check', 16)} ${T('Appliquer', 'Apply')}</button><p class="small muted" style="margin:6px 0 0;text-align:center">${old ? T(`Remplace ton programme « ${esc(old.n)} ».`, `Replaces your program “${esc(old.n)}”.`) : T('Tu pourras l’arrêter quand tu veux.', 'You can stop it anytime.')}</p>`;
  modal(`${shHead(esc(P.n), `${pgGoalTxt(P.g, w0)}<br>${T(`${P.w} semaines · du ${pgD(P.a, {day: 'numeric', month: 'short'})} au ${pgD(end, {day: 'numeric', month: 'short', year: 'numeric'})}`, `${P.w} weeks · ${pgD(P.a, {day: 'numeric', month: 'short'})} to ${pgD(end, {day: 'numeric', month: 'short', year: 'numeric'})}`)}`)}<div class="sbd pgbody">${box}${pgChart(P, w0)}${nu}<div class="pgsec"><b>${T('Semaine par semaine', 'Week by week')}</b>${P.wk.map((_, i) => pgWeekHtml(P, i, live)).join('')}</div></div><div class="sft">${foot}</div>`, {fs: true, id: 'pgsheet'});
}
/* Programme appliqué → même forme que le lecteur, pour la page */
function pgLiveP() {
  const p = progOn(); if (!p || p.v !== 2) return null; const ses = {};
  const wk = p.wk.map(W => ({f: W.f, dl: W.dl, it: W.it.map(o => { const key = (o.k + ':' + (o.id || o.n)).toLowerCase(); if (o.k === 'cd') { const c = (S.cplans || []).find(x => x.id === o.id); ses[key] = {k: 'cd', n: c ? c.n : o.n, steps: c ? cdpSteps(c) : []}; } else if (o.k === 'st') ses[key] = {k: 'st', n: o.n}; return {d: o.d, ref: o.k === 'mu' ? o.n : key, lite: o.l}; })}));
  return {n: p.n, g: p.g, a: p.a, w: p.w, nu: p.nu || [], wk, ses, chk: []};
}
const pgFd = (kc, p) => { p = p || Math.round(kc * .25 / 4); const f = Math.round(kc * .27 / 9); return {on: 1, mode: 'g', kcal: kc, p, c: Math.max(0, Math.round((kc - p * 4 - f * 9) / 4)), f}; };
function pgApply() {
  const D = pgDraft; if (!D || pgDanger(D.P)) return; const P = D.P, id = 'pg' + uid(), old = S.coachProg;
  if (old && old.v === 2) S.cplans = (S.cplans || []).filter(c => c.pg !== old.id);
  const cp = {}; S.cplans = S.cplans || [];
  Object.entries(P.ses).forEach(([k, s]) => { if (s.k === 'cd' && s.steps.length) { const c = {id: 'cp' + uid(), n: s.n.slice(0, 40), k: s.a || 'run', gps: false, note: '', steps: s.steps, pg: id}; S.cplans.push(c); cp[k] = c.id; } });
  const wk = P.wk.map(W => ({f: W.f, dl: W.dl, it: W.it.map(o => { const x = pgRes(P, o); return {d: o.d, k: x.k, id: x.k === 'cd' ? cp[o.ref.toLowerCase()] || '' : x.id, n: x.n.slice(0, 48), ...(o.lite ? {l: 1} : {})}; }).filter(o => o.k !== 'cd' || o.id)}));
  const w0 = pgW0();
  S.coachProg = {id, v: 2, t: dkey(new Date()), n: P.n, a: P.a, w: P.w, dl: P.dl, g: P.g, w0, nu: P.nu, wk};
  if (P.g && P.g.k === 'poids' && P.g.v > 0) S.settings.wGoal = {v: P.g.u === U() ? P.g.v : Math.round((P.g.u === 'kg' ? P.g.v * 2.2046 : P.g.v / 2.2046) * 10) / 10, u: U(), p: 1, from: w0 || P.g.v, d: P.g.d};
  pgNut(true);
  if (D.i != null) { const m = coachS.msgs[D.i]; if (m) { m.done = {...(m.done || {}), [D.j]: 1}; coachKeep(); } }
  pgDraft = null; save(); closeAll(); render(); toast(T(`Programme appliqué : ${P.n}`, `Program applied: ${P.n}`));
}
/* Le jour d'un programme appliqué */
function pgDay(date) { const p = progOn(); if (!p || p.v !== 2) return null; const o = ProgRules.dayOf(p.a, p.w, dkey(date)); if (!o) return null; const W = p.wk[o.w - 1]; return W ? {w: o.w, dl: W.dl, f: W.f, it: W.it.filter(x => x.d === o.d)} : null; }
const pgHas = k => { const p = progOn(); return !!(p && p.v === 2 && p.wk.some(W => W.it.some(o => o.k === k))); };
/* Musculation de la semaine en cours, si le programme en prévoit (sinon ton horaire habituel reste) */
function pgWeekPlan() {
  if (!pgHas('mu')) return null; const m = new Date(); m.setDate(m.getDate() - dayIdx(m));
  return days().map((_, i) => { const d = new Date(m); d.setDate(m.getDate() + i); const x = pgDay(d), o = x && x.it.find(y => y.k === 'mu'); const r = o && (S.routines.find(y => y.id === o.id) || S.routines.find(y => norm(y.name) === norm(o.n)));
    return r ? {r, lite: o.l ? 1 : 0, prog: 1} : {rest: true, prog: 1}; });
}
/* Cardio ou étirement du jour : null = le programme n'en prévoit pas (le planning habituel décide) */
function pgToday(k) {
  if (k !== 'cd' && k !== 'st' || !pgHas(k)) return null; const x = pgDay(new Date()), o = x && x.it.find(y => y.k === k); if (!o) return '';
  if (k === 'st') { const r = stAll().find(y => y.id === o.id) || stAll().find(y => norm(y.n[0]) === norm(o.n)); return r ? r.id : ''; }
  return (S.cplans || []).some(y => y.id === o.id) ? o.id : '';
}
function pgLite(a) { const x = pgDay(new Date()), o = x && x.it.find(y => y.k === 'mu' && y.l); return !!(o && a && (a.routineId === o.id || norm(a.routineName) === norm(o.n))); }
/* Phase de nutrition de la semaine en cours → objectif du journal (une fois par phase) */
function pgNut(force) {
  const p = progOn(); if (!p || p.v !== 2 || !(p.nu || []).length) return; const o = ProgRules.dayOf(p.a, p.w, dkey(new Date())); if (!o) return;
  const i = p.nu.findIndex(n => o.w >= n.a && o.w <= n.b); if (i < 0 || (!force && p.nk === i + ':' + p.nu[i].kcal)) return;
  S.settings.fdGoal = pgFd(p.nu[i].kcal, p.nu[i].p); p.nk = i + ':' + p.nu[i].kcal; if (!force) save();
}
/* Suivi du lundi (écran Jour) : poids comparé à la ligne prévue, séances de la semaine passée. Toujours une proposition à confirmer. */
function pgFollow(card) {
  const p = progOn(); if (!p || p.v !== 2) return ''; try { pgNut(); } catch (e) {}
  const t = dkey(new Date()), wk = coachWkKey(), o = ProgRules.dayOf(p.a, p.w, t); if (!o || o.w < 2 || p.fw === wk) return '';
  const g = p.g || {}, no = `<button class="btn sm" data-act="pg-no">${T('Pas cette semaine', 'Not this week')}</button>`;
  if (g.k === 'poids' && g.v > 0 && p.w0 > 0) {
    const ws = (() => { try { return bodySeries('w').filter(x => x.d >= fdShift(t, -6) && x.d <= t); } catch (e) { return []; } })();
    if (!ws.length) return card('scale', T(`Programme « ${esc(p.n)} »`, `Program “${esc(p.n)}”`), T('Pèse-toi cette semaine', 'Weigh in this week'), T('Sans pesée, ton coach ne peut pas vérifier si tu suis la ligne prévue.', 'Without a weigh-in, your coach can’t check whether you’re on track.'), `<button class="btn sm primary" data-act="go" data-v="measures">${T('Me peser', 'Weigh in')}</button>${no}`);
    const cv = v => g.u === U() ? v : g.u === 'kg' ? v * 2.2046 : v / 2.2046, avg = ws.reduce((s, x) => s + +x.v, 0) / ws.length, exp = ProgRules.lineAt(p.a, p.w0, cv(g.v), g.d, t), thr = U() === 'kg' ? .5 : 1, cut = cv(g.v) < p.w0, diff = Math.round((avg - exp) * 10) / 10;
    const kc = S.settings.fdGoal && S.settings.fdGoal.kcal, behind = cut ? diff > thr : diff < -thr, ahead = cut ? diff < -2 * thr : diff > 2 * thr;
    if (behind && kc) { const d = cut ? -150 : 150; if (cut && kc + d < 1200) return ''; return card('scale', T(`Programme « ${esc(p.n)} »`, `Program “${esc(p.n)}”`), T(`${DN(Math.abs(diff))} ${U()} ${diff > 0 ? 'au-dessus' : 'sous'} la ligne prévue`, `${DN(Math.abs(diff))} ${U()} ${diff > 0 ? 'above' : 'below'} the planned line`), T(`Moyenne de la semaine : ${DN(Math.round(avg * 10) / 10)} ${U()}, prévu : ${DN(Math.round(exp * 10) / 10)} ${U()}. Je te propose ${cut ? 'de baisser' : 'd’augmenter'} tes calories de 150 pour la suite (${kc + d} kcal).`, `This week’s average: ${DN(Math.round(avg * 10) / 10)} ${U()}, planned: ${DN(Math.round(exp * 10) / 10)} ${U()}. I suggest ${cut ? 'lowering' : 'raising'} your calories by 150 from now on (${kc + d} kcal).`), `<button class="btn sm primary" data-act="pg-adj" data-d="${d}">${T('Oui, ajuste', 'Yes, adjust')}</button>${no}`); }
    if (ahead && kc) { const d = cut ? 150 : -150; return card('scale', T(`Programme « ${esc(p.n)} »`, `Program “${esc(p.n)}”`), T('Tu vas plus vite que prévu', 'You’re ahead of plan'), T(`Moyenne : ${DN(Math.round(avg * 10) / 10)} ${U()}, prévu : ${DN(Math.round(exp * 10) / 10)} ${U()}. Aller trop vite fait perdre du muscle : je te propose ${kc + d} kcal.`, `Average: ${DN(Math.round(avg * 10) / 10)} ${U()}, planned: ${DN(Math.round(exp * 10) / 10)} ${U()}. Going too fast costs muscle: I suggest ${kc + d} kcal.`), `<button class="btn sm primary" data-act="pg-adj" data-d="${d}">${T('Oui, ajuste', 'Yes, adjust')}</button>${no}`); }
  }
  /* Séances de la semaine passée */
  const last = p.wk[o.w - 2]; if (!last || !last.it.length) return '';
  const a = ProgRules.addD(p.a, (o.w - 2) * 7), b = ProgRules.addD(a, 7), inW = x => { const k = dkey(x.date); return k >= a && k < b; };
  const did = {mu: S.history.filter(x => inW(x) && x.routineName !== 'Cardio').length, cd: S.history.filter(x => inW(x) && x.routineName === 'Cardio').length, st: (S.stretchLog || []).filter(inW).length};
  const plan = {mu: 0, cd: 0, st: 0}; last.it.forEach(x => plan[x.k]++); const P = plan.mu + plan.cd + plan.st, D = Math.min(did.mu, plan.mu) + Math.min(did.cd, plan.cd) + Math.min(did.st, plan.st);
  if (P >= 2 && D < P / 2) return card('calendar', T(`Programme « ${esc(p.n)} »`, `Program “${esc(p.n)}”`), T(`Semaine passée : ${D} ${D > 1 ? 'séances' : 'séance'} sur ${P}`, `Last week: ${D} of ${P} sessions`), T('Ça arrive. Veux-tu que ton coach adapte les prochaines semaines?', 'It happens. Want your coach to adapt the coming weeks?'), `<button class="btn sm primary" data-act="pg-ask" data-q="${esc(T(`Semaine passée, j’ai fait ${D} séances sur ${P} de mon programme « ${p.n} ». Adapte les prochaines semaines pour que j’atteigne quand même mon objectif sans me blesser.`, `Last week I did ${D} of ${P} sessions of my program “${p.n}”. Adapt the coming weeks so I still reach my goal without getting hurt.`))}">${T('Adapter', 'Adapt')}</button>${no}`);
  return '';
}
function pgAct(act, b) {
  if (act === 'pg-view') { const m = coachS.msgs[+b.dataset.i], bl = m && coachParse(m.t, m.vid).blocks[+b.dataset.j]; if (bl) pgOpen(pgParse(bl.body), {i: +b.dataset.i, j: +b.dataset.j}); return true; }
  if (act === 'pg-live') { const P = pgLiveP(); if (P) pgOpen(P); return true; }
  if (act === 'pg-apply') { pgApply(); return true; }
  if (act === 'pg-stop') { const p = S.coachProg; if (!p) return true; if (!confirm(T(`Arrêter le programme « ${p.n} »? Ses plans cardio seront retirés.`, `Stop the program “${p.n}”? Its cardio plans will be removed.`))) return true; if (p.v === 2) S.cplans = (S.cplans || []).filter(c => c.pg !== p.id); p.x = 1; save(); closeAll(); render(); toast(T('Programme arrêté', 'Program stopped')); return true; }
  if (act === 'pg-adj') { const p = progOn(), d = +b.dataset.d; if (!p) return true; const o = ProgRules.dayOf(p.a, p.w, dkey(new Date())); (p.nu || []).forEach(n => { if (o && n.b >= o.w) n.kcal = Math.max(1200, n.kcal + d); }); if (S.settings.fdGoal && S.settings.fdGoal.kcal) S.settings.fdGoal = pgFd(Math.max(1200, S.settings.fdGoal.kcal + d), S.settings.fdGoal.p); p.fw = coachWkKey(); p.nk = ''; pgNut(true); save(); render(); toast(T('Calories ajustées', 'Calories adjusted')); return true; }
  if (act === 'pg-no') { const p = progOn(); if (p) { p.fw = coachWkKey(); save(); render(); } return true; }
  if (act === 'pg-ask') { const q = b.dataset.q || ''; closeAll(); setRoot('coach'); setTimeout(() => coachAsk(q, q), 50); return true; }
  return false;
}
/* Carte dans la discussion du coach */
function pgCard(b, i, j, done) {
  const P = pgParse(b.body), chk = pgChecks(P), bad = chk.some(x => x.lv === 'danger');
  return `<div class="cbr"><b>${T(`Programme « ${esc(P.n)} »`, `Program “${esc(P.n)}”`)}</b><span class="small muted">${pgGoalTxt(P.g, pgW0())} · ${T(`${P.w} semaines`, `${P.w} weeks`)}</span>${bad ? `<span class="small pg-danger">${ic('alert', 14)} ${T('Pas sécuritaire : ouvre pour voir pourquoi.', 'Not safe: open to see why.')}</span>` : chk.length ? `<span class="small pg-warn">${ic('alert', 14)} ${T(`${chk.length} ${chk.length > 1 ? 'points à lire' : 'point à lire'} avant d’appliquer`, `${chk.length} thing${chk.length > 1 ? 's' : ''} to read before applying`)}</span>` : ''}${done ? `<span class="small" style="color:#22c55e">${ic('check', 14)} ${T('Appliqué', 'Applied')}</span>` : ''}<button class="btn primary sm block" data-act="pg-view" data-i="${i}" data-j="${j}">${T('Voir le programme', 'View the program')}</button></div>`;
}
