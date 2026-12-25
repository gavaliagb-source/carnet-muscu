/* ===================== Mon plan nutrition : calories et macros selon ton profil et ton objectif =====================
   Mifflin-St Jeor × activité (séances par semaine), ajusté à l'objectif. Protéines et lipides par kilo (poids de référence
   plafonné à un IMC de 25 pour ne pas gonfler les chiffres), glucides = le reste. Ce sont des points de départ. */
/* ---------- Comme MacroFactor : poids tendance, dépense réelle, bilan de la semaine ---------- */
/* Poids tendance : moyenne lissée jour par jour (l'eau et le sel font bouger la balance, pas la tendance) */
function trendW() {
  const ws = bodySeries('w'); if (!ws.length) return null;
  const day = d => Math.floor(new Date(d + 'T12:00') / 864e5); let t = +ws[0].v, last = day(ws[0].d); const out = [{d: ws[0].d, v: t}];
  for (const x of ws.slice(1)) { const g = Math.max(1, day(x.d) - last), a = 1 - Math.pow(0.9, g); t = t + a * (+x.v - t); last = day(x.d); out.push({d: x.d, v: t}); }
  return {cur: t, scale: +ws[ws.length - 1].v, s: out};
}
/* Dépense réelle : ce que tu manges moins ce que ton poids tendance a changé (1 kg ≈ 7 700 kcal), sur 4 semaines */
function realTdee() {
  const tw = trendW(); if (!tw) return null; const now = Date.now(), d0 = now - 28 * 864e5;
  const kc = S.body.filter(b => b.n && +b.n.kcal > 600 && new Date(b.d + 'T12:00') >= d0).map(b => +b.n.kcal); if (kc.length < 10) return {n: kc.length};
  const pts = tw.s.filter(x => new Date(x.d + 'T12:00') >= d0); if (pts.length < 4) return {n: kc.length};
  const days = Math.max(7, (new Date(pts[pts.length - 1].d) - new Date(pts[0].d)) / 864e5), dv = (pts[pts.length - 1].v - pts[0].v) / (U() === 'kg' ? 1 : 2.20462);
  const avg = kc.reduce((a, v) => a + v, 0) / kc.length, t = avg - dv * 7700 / days;
  return {n: kc.length, tdee: Math.round(t / 10) * 10, avg: Math.round(avg)};
}
/* Ajustement automatique (9.195) : toutes les 2 semaines, on compare le poids moyen réel au rythme visé et on corrige de 100 à 200 kcal.
   Seulement si tu ne notes pas ce que tu manges (sinon la dépense réelle corrige déjà le plan). */
function nAdjust(kg, obj, gp, tdSrc) {
  const A = S.settings.kAdj = S.settings.kAdj || {v: 0}; if (tdSrc === 'r') return A;
  try { if ((ojOn('poids') || ojOn('maint')) && ojBy() === 'app') return A; } catch (e) {} /* suivi par le coach : c'est le bilan de la semaine qui propose, et la personne confirme (suivi-bilan.js) */
  const now = Date.now(); if (A.t && now - A.t < 14 * 864e5) return A;
  const ws = bodySeries('w'), avgIn = (a, b) => { const L = ws.filter(p => { const t = now - new Date(p.d + 'T12:00'); return t >= a * 864e5 && t < b * 864e5; }); return L.length >= 2 ? L.reduce((s, p) => s + +p.v, 0) / L.length : null; };
  const w1 = avgIn(0, 7), w0 = avgIn(14, 21); if (w1 == null || w0 == null) { if (!A.t) A.t = now; return A; }
  const k = U() === 'kg' ? 1 : 1 / 2.20462, act = (w1 - w0) * k / 2, tgt = gp ? gp.kgWk : ({fat: -.005, muscle: .0025, force: .001}[obj] || 0) * kg, diff = act - tgt;
  let step = 0; if (Math.abs(diff) > .15) step = (diff > 0 ? -1 : 1) * (Math.abs(diff) > .4 ? 200 : 100);
  A.v = Math.max(-500, Math.min(500, (+A.v || 0) + step)); A.t = now; A.last = step; A.d = dkey(new Date()); try { saveLocal(); } catch (e) {}
  return A;
}
/* Audit du 2026-12-25 (L10) : l'appli ne remet jamais un plan de perte de poids à une personne mineure, ni à quelqu'un dont le poids est déjà bas
   (indice de masse corporelle sous 18,5). Le plan reste au maintien et l'objectif « Perdre du gras » n'est plus offert (corps.js). */
function nFragile(age, kg, hm) { return (age > 0 && age < 18) || (kg > 0 && hm > 0 && kg / (hm * hm) < 18.5); }
function nFragileNow() { try { const m = ME(), L = S.body.filter(b => b.w != null && +b.w > 0).sort((a, b) => a.d.localeCompare(b.d)).pop(); return nFragile(+m.age, L ? (U() === 'kg' ? 1 : 1 / 2.20462) * +L.w : 0, +m.h / 100); } catch (e) { return false; } }
const nFragTxt = () => T('Pour perdre du poids à ton âge ou à ton poids, parle d’abord à un professionnel de la santé. En attendant, ton plan reste au maintien.', 'To lose weight at your age or your weight, talk to a health professional first. Until then, your plan stays at maintenance.');
function nutriPlan() {
  const L = S.body.filter(b => b.w != null && +b.w > 0).sort((a, b) => a.d.localeCompare(b.d)).pop(), m = ME();
  const miss = [!L && T('ton poids', 'your weight'), !m.h && T('ta taille', 'your height'), !m.age && T('ton âge', 'your age'), !m.sex && T('ton sexe', 'your sex')].filter(Boolean);
  if (miss.length) return {miss};
  const tw = trendW(), kg = (U() === 'kg' ? 1 : 1 / 2.20462) * (tw ? tw.cur : +L.w), hm = +m.h / 100, f = m.sex === 'f', days = +S.settings.goal || 3, obj = S.settings.obj || 'muscle';
  const bmr = 10 * kg + 6.25 * +m.h - 5 * +m.age + (f ? -161 : 5);
  const act = days <= 1 ? 1.2 : days <= 3 ? 1.375 : days <= 5 ? 1.55 : 1.725; let tdee = bmr * act;
  const rt = realTdee(), tdF = tdee; let tdSrc = 'f';
  if (rt && rt.tdee) { const w = Math.min(1, rt.n / 21), cl = Math.max(tdF * .75, Math.min(tdF * 1.25, rt.tdee)); tdee = Math.round(tdF * (1 - w) + cl * w); tdSrc = 'r'; }
  let adj = {fat: -0.2, muscle: S.settings.exp === 'beg' ? 0.12 : 0.08, force: 0.05, fit: 0, recomp: kg / (hm * hm) > 25 ? -0.05 : 0}[obj] ?? 0;
  /* Objectif de poids avec un rythme : les calories suivent le rythme choisi (1 kg de gras ≈ 7 700 kcal) */
  const gp = obj === 'recomp' ? null : goalPace(kg); if (gp) adj = (gp.kgWk * 7700 / 7) / tdee;
  let pz = false; try { pz = ojPause(); } catch (e) {} if (pz && adj < 0) adj = 0; /* semaine de maintien proposée par le coach et acceptée (suivi-donnees.js) : le déficit attend */
  const fragile = nFragile(+m.age, kg, hm), frag = fragile && (adj < 0 || obj === 'fat'), keep = Math.round(tdee / 10) * 10; if (fragile && adj < 0) adj = 0;
  let kcal = Math.max(tdee * (1 + adj), f ? 1300 : 1600, bmr * 1.05); kcal = Math.round(kcal / 10) * 10;
  const ka = nAdjust(kg, obj, gp, tdSrc); if (ka.v && !(pz && ka.v < 0)) kcal = Math.max(f ? 1300 : 1600, kcal + ka.v);
  if (fragile) kcal = Math.max(kcal, keep);
  /* Bilan de la semaine : l'objectif ne bouge qu'une fois par semaine (le lundi), sauf si tu changes d'objectif */
  const wk = dkey(weekStart(new Date())), sig = [obj, S.settings.wGoal ? S.settings.wGoal.v + '/' + (S.settings.wGoal.p ?? 1) : '', days, m.age, m.h, ...(pz ? ['pz'] : [])].join('|'), ck = S.settings.nck;
  let chk = null;
  if (ck && ck.wk === wk && ck.sig === sig && +ck.kcal > 0) kcal = +ck.kcal;
  else { if (ck && ck.sig === sig && ck.wk !== wk && Math.abs(kcal - ck.kcal) >= 30) chk = {from: +ck.kcal, to: kcal}; S.settings.nck = {wk, sig, kcal, chk: chk || (ck && ck.wk === wk ? ck.chk : null)}; try { saveLocal(); } catch (e) {} }
  chk = S.settings.nck.chk || null; if (S.settings.nckSeen && S.settings.nckSeen !== wk) delete S.settings.nckSeen;
  if (fragile) kcal = Math.max(kcal, keep); /* aussi pour un objectif gardé d'avant cette protection */
  const ref = Math.min(kg, 25 * hm * hm), prot = Math.round(ref * ({fat: 2.1, muscle: 1.8, force: 1.8, fit: 1.6, recomp: 2.2}[obj] || 1.8) / 5) * 5;
  const fat = Math.round(Math.max(ref * 0.8, kcal * 0.25 / 9) / 5) * 5, carb = Math.max(0, Math.round((kcal - prot * 4 - fat * 9) / 4 / 5) * 5);
  return {kcal, prot, fat, carb, tdee: Math.round(tdee / 10) * 10, tdF: Math.round(tdF / 10) * 10, tdSrc, rt, chk, tw, water: Math.round(kg * 0.035 * 10) / 10, obj, days, adj, gp, frag};
}
/* Aujourd'hui : on note ce qu'on a mangé en deux chiffres, et la dépense réelle s'affine toute seule */
function nToday(n) {
  const e = S.body.find(b => b.d === dkey(new Date())) || {}, k = e.n && +e.n.kcal || 0, pr = e.n && +e.n.prot || 0, rt = n.rt || {};
  const bar = (v, t, c) => `<div class="ntbar"><i style="width:${Math.min(100, t ? v / t * 100 : 0)}%;background:${c}"></i></div>`;
  return `<div class="ntoday"><div class="row between"><b class="small">${T('Aujourd\'hui', 'Today')}</b><button class="btn sm primary" data-act="n-log">${k || pr ? T('Modifier', 'Edit') : '+ ' + T('Noter', 'Log')}</button></div>
    <div class="ntrow"><span class="small">${T('Calories', 'Calories')} <b>${k ? k.toLocaleString(LOC()) : '—'}</b> / ${n.kcal.toLocaleString(LOC())}</span>${bar(k, n.kcal, '#facc15')}</div>
    <div class="ntrow"><span class="small">${T('Protéines', 'Protein')} <b>${pr || '—'}</b> / ${n.prot} g</span>${bar(pr, n.prot, '#60a5fa')}</div>
    <p class="small muted" style="margin:6px 0 0">${n.tdSrc === 'r' ? T(`Ta dépense réelle, d'après ton poids et ce que tu manges : <b>${n.tdee.toLocaleString(LOC())} kcal</b> (selon la formule : ${n.tdF.toLocaleString(LOC())}).`, `Your real expenditure, from your weight and intake: <b>${n.tdee.toLocaleString(LOC())} kcal</b> (formula estimate: ${n.tdF.toLocaleString(LOC())}).`) : T(`Note tes calories au moins 10 jours sur 4 semaines : l'appli calculera ta vraie dépense (${rt.n || 0}/10).`, `Log your calories at least 10 days over 4 weeks: the app will compute your real expenditure (${rt.n || 0}/10).`)}</p></div>`;
}
function nLog() {
  const e = S.body.find(b => b.d === dkey(new Date())) || {}, n = e.n || {};
  modal(`<div class="row between"><h2 style="margin:0">${T('Aujourd\'hui', 'Today')}</h2><button class="btn sm" data-act="close">✕</button></div>
    <p class="small muted" style="margin:4px 0 10px">${T('Le total de la journée. Une estimation suffit.', 'The day\'s total. An estimate is enough.')}</p>
    <label>${T('Calories', 'Calories')} (kcal)</label><input id="nlk" inputmode="numeric" value="${n.kcal || ''}" placeholder="${nutriPlan().kcal || ''}">
    <label style="margin-top:10px">${T('Protéines', 'Protein')} (g)</label><input id="nlp" inputmode="numeric" value="${n.prot || ''}" placeholder="${nutriPlan().prot || ''}">
    <button class="btn primary block" data-act="n-log-save" style="margin-top:14px">${T('Enregistrer', 'Save')}</button>`, {id: 'nlog'});
}
/* 12.127.0 : journal alimentaire dans food.js ; Gemini, import par captures et Coach IA dans coach.js */
