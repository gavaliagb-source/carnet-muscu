/* ----- Corps ----- */
const MEAS = [['waist', 'Tour de taille'], ['chest', 'Poitrine'], ['shoulders', 'Épaules'], ['arm', 'Bras'], ['thigh', 'Cuisse'], ['calf', 'Mollet'], ['hips', 'Hanches']];
/* 12.170.0 : mesures ajoutées par le joueur : S.settings.meas = [{k, n, u}] (u vide = cm ou po) ; valeurs au même endroit, dans e.m[k] */
const MEAS_SUG = () => [[T('Cou', 'Neck'), ''], [T('Avant-bras', 'Forearm'), ''], [T('Gras corporel', 'Body fat'), '%'], [T('Tension (haut)', 'Blood pressure (high)'), 'mmHg'], [T('Tension (bas)', 'Blood pressure (low)'), 'mmHg'], [T('Pouls au repos', 'Resting heart rate'), T('bpm', 'bpm')]];
const measMine = () => Array.isArray(S.settings.meas) ? S.settings.meas.filter(x => x && x.k && x.n) : [];
const measAll = () => [...MEAS.map(([k, l]) => [k, tr(l), MU()]), ...measMine().map(x => [x.k, x.n, x.u || MU()])];
function measOpen() {
  const L = measMine(), has = new Set(L.map(x => norm(x.n))), sg = MEAS_SUG().filter(([n]) => !has.has(norm(n)));
  modal(`${shHead(T('Mes mesures', 'My measurements'))}
    <p class="muted small" style="margin:0 0 10px">${T('Ajoute ce que tu veux suivre. Chaque mesure a son graphique.', 'Add anything you want to track. Each measurement gets its own chart.')}</p>
    ${L.map(x => `<div class="row between" style="padding:8px 0;border-bottom:1px solid var(--line);gap:8px"><span style="min-width:0">${esc(x.n)} <span class="muted small">${esc(x.u || MU())}</span></span><button class="btn sm" data-act="meas-del" data-k="${esc(x.k)}">${T('Retirer', 'Remove')}</button></div>`).join('')}
    ${L.length >= 12 ? `<p class="muted small">${T('12 mesures au maximum.', '12 measurements at most.')}</p>` : `${sg.length ? `<div class="chips" style="flex-wrap:wrap;margin-top:12px">${sg.map(([n, u]) => `<button class="chip" data-act="meas-add" data-n="${esc(n)}" data-u="${esc(u)}">+ ${esc(n)}</button>`).join('')}</div>` : ''}
    <label style="margin-top:14px">${T('Autre mesure', 'Another measurement')}</label><input id="msn" maxlength="30" placeholder="${T('Nom', 'Name')}">
    <label>${T('Unité', 'Unit')}</label><input id="msu" maxlength="8" placeholder="${MU()}">
    <button class="btn primary block" style="margin-top:12px" data-act="meas-add">${T('Ajouter', 'Add')}</button>`}`, {id: 'meassheet'});
}
function measAdd(n, u) {
  n = String(n || '').trim().slice(0, 30); u = String(u || '').trim().slice(0, 8); if (!n) { toast(T('Écris un nom', 'Enter a name')); return; }
  if (measAll().some(x => norm(x[1]) === norm(n))) { toast(T('Cette mesure existe déjà', 'This measurement already exists')); return; }
  if (measMine().length >= 12) return;
  S.settings.meas = [...measMine(), {k: 'x' + uid(), n, ...(u && u !== MU() ? {u} : {})}]; save(); closeModal(); render(); measOpen();
}
const NUTRI = [['kcal', 'Calories', 'kcal'], ['prot', 'Protéines', 'g'], ['steps', 'Pas', 'pas']];
function bodySeries(metric) {
  return S.body.slice().sort((a, b) => a.d.localeCompare(b.d)).map(e => ({d: e.d, v: metric === 'w' ? e.w : NUTRI.some(n => n[0] === metric) ? (e.n || {})[metric] : (e.m || {})[metric]})).filter(p => p.v != null && p.v !== '' && !isNaN(p.v));
}
let bodyTab = (() => { try { return localStorage.getItem('rl-bt') || 'obj'; } catch (e) { return 'obj'; } })();
let phTabN = 30;
function photosTab() {
  const L = allPh().sort((a, b) => b.d.localeCompare(a.d));
  setTimeout(phFill, 0);
  if (Date.now() - phPullT > 60e3) { phPullT = Date.now(); cpMissing().then(m => { if (m.length) cpPull(true); }).catch(() => {}); }
  return `<div class="phtab"><div class="row between phh"><h3 style="margin:0">${T('Photos de progrès', 'Progress photos')} (${L.length})${ib(T('Photos de progrès', 'Progress photos'), T('Tes photos sont privées. Touche une photo puis « Partager avec mes amis » pour la montrer à tes amis.', 'Your photos are private. Tap a photo, then “Share with my friends” to show it to your friends.') + '<br><br>' + T('Prends une photo toutes les 2 à 4 semaines, même pose et même lumière : c\'est la meilleure façon de voir tes progrès.', 'Take a photo every 2–4 weeks, same pose and same light: it\'s the best way to see your progress.'))}</h3>${L.length > 1 ? `<button class="btn sm" data-act="ph-cmp" data-id="${L[0].id}">${ic('repeat', 15)} ${T('Comparer', 'Compare')}</button>` : ''}</div>
    ${L.length ? `<div class="phgrid">${L.slice(0, phTabN).map(p => `<button class="phth" data-act="ph-view" data-id="${p.id}"><img data-ph="${p.id}" alt="">${frPhShared(p.id) ? `<i class="phsh">${ic('users', 13)}</i>` : ''}<span>${new Date(p.d + 'T12:00').toLocaleDateString(LOC(), {day: 'numeric', month: 'short'})}</span></button>`).join('')}</div>${L.length > phTabN ? `<button class="btn block" data-act="ph-tabmore" style="margin-top:10px">${T(`Voir plus (${L.length - phTabN})`, `Show more (${L.length - phTabN})`)}</button>` : ''}`
      : `<div class="empty">${T('Prends une photo toutes les 2 à 4 semaines, même pose et même lumière.', 'Take a photo every 2 to 4 weeks, same pose and same light.')}</div>`}
    <div class="phadd"><button class="btn primary block" data-act="ph-add">${ic('camera', 18)} ${T('Ajouter une photo', 'Add a photo')}</button></div></div>`;
}
function vBody() {
  const ws = bodySeries('w');
  let stats = '';
  if (ws.length) {
    const lastE = ws[ws.length - 1], lastT = new Date(lastE.d + 'T12:00').getTime();
    const wk = ws.filter(p => lastT - new Date(p.d + 'T12:00').getTime() <= 6 * 864e5);
    const avg = wk.reduce((s, p) => s + +p.v, 0) / wk.length;
    const prev = ws.length > 1 ? ws[ws.length - 2] : null;
    const delta = prev ? +lastE.v - +prev.v : null;
    const pw = ws.filter(p => { const t = lastT - new Date(p.d + 'T12:00').getTime(); return t > 6 * 864e5 && t <= 13 * 864e5; }), pavg = pw.length ? pw.reduce((s, p) => s + +p.v, 0) / pw.length : null, dw = pavg == null ? null : avg - pavg;
    stats = `<div class="card wavg"><div class="row between" style="align-items:flex-end"><div><span class="muted small">${T('Poids moyen sur 7 jours', '7-day average weight')}</span><div class="wavgv">${dec1(avg)} <small>${U()}</small></div></div>
      <div style="text-align:right"><span class="muted small">${T('par rapport aux 7 jours précédents', 'vs previous 7 days')}</span><div><b style="color:${dw == null ? 'var(--muted)' : Math.abs(dw) < .05 ? 'var(--text)' : dw < 0 ? '#60a5fa' : '#fb923c'}">${dw == null ? '—' : (dw > 0 ? '+' : '') + dec1(dw) + ' ' + U()}</b></div></div></div>
      <div class="small muted" style="margin-top:6px">${T('Dernière pesée', 'Last weigh-in')} : ${DN(lastE.v)} ${U()}${delta == null ? '' : ` (${delta > 0 ? '+' : ''}${DN(Math.round(delta * 10) / 10)})`} · ${T('le poids d\'un jour varie avec l\'eau et le sel : la moyenne est plus fiable.', 'one day\'s weight moves with water and salt: the average is more reliable.')}</div></div>`;
  }
  const opts = [['w', T('Poids', 'Weight') + ' (' + U() + ')'], ...measAll().map(([k, l, u]) => [k, l + ' (' + u + ')']), ...NUTRI.map(([k, l, u]) => [k, l + ' (' + u + ')'])];
  const pts = bodySeries(bodyMetric);
  const today = dkey(new Date());
  const lastEntry = S.body.slice().sort((a, b) => a.d.localeCompare(b.d)).pop();
  const nut = NUTRI.map(([k, l, u]) => { const pts = bodySeries(k).filter(x => Date.now() - new Date(x.d + 'T12:00') <= 7 * 864e5); return pts.length ? `<div class="stat"><span class="muted small">${l} · 7 j</span><b>${Math.round(pts.reduce((a, x) => a + +x.v, 0) / pts.length).toLocaleString(LOC())}</b><span class="muted small">${u}/jour</span></div>` : ''; }).join('');
  const tabs = pgSeg('bt', bodyTab, [['obj', T('Objectif', 'Goal')], ['mes', T('Mesures', 'Measurements')], ['pho', T('Photos', 'Photos')]], 'bttabs');
  if (bodyTab === 'obj') return tabs + meCard() + wGoalCard(ws) + nutriCard(false) + goalWeek();
  if (bodyTab === 'pho') return tabs + photosTab();
  const BL = S.body.filter(e => e.w != null || (e.m && measAll().some(([k]) => e.m[k] != null))).sort((a, b) => b.d.localeCompare(a.d)); /* 12.17.2 : pesées et mensurations seulement */
  return tabs + stats + (nut ? `<div class="row" style="margin-bottom:12px;align-items:stretch">${nut}</div>` : '') + `
    <div class="bmrow">${opts.map(([k, l]) => `<button class="btn sm ${k === bodyMetric ? 'on' : ''}" data-act="bm-pick" data-k="${k}">${esc(l)}</button>`).join('')}</div>
    <div class="card" style="margin-top:12px">${pts.length ? `<canvas id="chart"></canvas>${NUTRI.some(x => x[0] === bodyMetric) || measMine().some(x => x.k === bodyMetric) ? '' : predictHtml(pts.map(p => ({d: p.d + 'T12:00', v: +p.v})), bodyMetric === 'w' ? 'body' : 'cm')}` : `<div class="empty">${T('Aucune donnée pour cette mesure.', 'No data for this measurement yet.')}</div>`}</div>
    <details class="card" id="bodyNew"><summary class="nomark" style="cursor:pointer;font-weight:800;font-size:16px">＋ ${T('Nouvelle mesure', 'New measurement')}</summary>
      <label>${T('Date', 'Date')}</label><input type="date" id="bd" value="${today}">
      <label>${T('Poids', 'Weight')} (${U()})</label><input id="bw" inputmode="decimal" placeholder="${lastEntry && lastEntry.w != null ? esc(lastEntry.w) : ''}">
      <p class="muted small" style="margin:10px 0 0">${T(`Mensurations (${MU()}), facultatif :`, `Measurements (${MU()}), optional:`)}</p>
      <div class="grid2">${measAll().map(([k, l, u]) => `<div><label>${esc(l)}${u === MU() ? '' : ` (${esc(u)})`}</label><input id="bm_${k}" inputmode="decimal" placeholder="${lastEntry && lastEntry.m && lastEntry.m[k] != null ? esc(lastEntry.m[k]) : ''}"></div>`).join('')}</div>
      <button class="linkbtn small" style="margin-top:8px" data-act="meas-open">${T('Ajouter ou retirer des mesures', 'Add or remove measurements')}</button>
      <p class="muted small" style="margin:12px 0 0">${T('Nutrition et activité du jour, facultatif :', 'Today\'s nutrition and activity, optional:')}</p>
      <div class="grid2">${NUTRI.map(([k, l, u]) => `<div><label>${k === 'steps' ? l : `${l} (${u})`}</label><input id="bn_${k}" inputmode="numeric"></div>`).join('')}</div>
      <div class="gap"></div><button class="btn primary block" data-act="body-save">${T('Enregistrer', 'Save')}</button>
    </details>
    ${BL.length ? `<div class="card"><h3>${T('Historique des mesures', 'Measurement history')}</h3><ul class="exlist">${BL.slice(0, 30).map(e => `<li><span>${new Date(e.d + 'T12:00').toLocaleDateString(LOC(), {day: 'numeric', month: 'short', year: 'numeric'})}</span><span class="row" style="flex:1;min-width:0;justify-content:flex-end;gap:8px"><span class="tag" style="white-space:normal;text-align:right;min-width:0">${[e.w != null ? DN(e.w) + ' ' + U() : '', ...measAll().filter(([k]) => e.m && e.m[k] != null).map(([k, l, u]) => `${esc(l.toLowerCase())} ${DN(e.m[k])}${u === MU() ? '' : ' ' + esc(u)}`)].filter(Boolean).join(' · ')}</span><button class="btn danger sm" style="flex:none;min-width:44px;margin-left:auto" data-act="body-del" data-id="${e.id}">✕</button></span></li>`).join('')}</ul></div>` : ''}`;
}
/* Objectif de poids : une cible, une barre de progression et une date estimée d'après la tendance. */
let wgPace = null;
function wGoal() { const g = S.settings.wGoal; if (!g || !(+g.v > 0)) return null; const k = g.u === U() ? 1 : U() === 'kg' ? 1 / 2.20462 : 2.20462; return {v: Math.round(g.v * k * 10) / 10, from: Math.round(g.from * k * 10) / 10}; }
/* Rythme visé selon l'objectif : % du poids par semaine (doux, recommandé, rapide) */
const GOAL_PACE = {fat: [0.5, 0.75, 1], fit: [0.25, 0.5, 0.75]};
/* Prise de muscle : plus on est avancé, plus le muscle vient lentement (% du poids par semaine ; ≈ 1-2 %/mois débutant, 0,5-1 % intermédiaire, 0,25-0,5 % avancé) */
const GAIN_PACE = {beg: [0.25, 0.35, 0.5], int: [0.12, 0.2, 0.3], adv: [0.06, 0.1, 0.15]};
const goalPcts = o => o === 'muscle' || o === 'force' ? GAIN_PACE[S.settings.exp] || GAIN_PACE.int : GOAL_PACE[o] || GOAL_PACE.fit;
const fmtPace = (v, dir) => { const m = Math.abs(v) * 52 / 12; return dir > 0 && m < 4 ? `${v > 0 ? '+' : ''}${dec1(v * 52 / 12)} ${U()}/${T('mois', 'mo')}` : `${v > 0 ? '+' : ''}${dec1(v)} ${U()}/${T('sem.', 'wk')}`; };
function goalDir() { const g = wGoal(), ws = bodySeries('w'); if (!g || !ws.length) return 0; const cur = +ws[ws.length - 1].v; return Math.abs(g.v - cur) < .3 ? 0 : g.v > cur ? 1 : -1; }
function goalPace(kg) { // kg par semaine (+ = prise), ou null si pas d'objectif de poids
  const g = wGoal(), ws = bodySeries('w'); if (!g || !ws.length) return null; const dir = goalDir(); if (!dir) return null;
  const obj = S.settings.obj || 'muscle', lv = Math.max(0, Math.min(2, S.settings.wGoal.p ?? 1)), pct = goalPcts(obj)[lv];
  return {kgWk: dir * kg * pct / 100, pct, lv, dir};
}
function goalFit() { // l'objectif choisi et le poids visé vont-ils dans le même sens?
  const d = goalDir(), o = S.settings.obj || 'muscle';
  if (d < 0 && (o === 'muscle' || o === 'force')) return T('Ton poids visé est plus bas, mais ton objectif est la prise de muscle. Pour descendre, choisis « Perdre du gras ».', 'Your target weight is lower but your goal is muscle gain. To go down, pick “Lose fat”.');
  if (d > 0 && o === 'fat') return T('Ton poids visé est plus haut, mais ton objectif est la perte de gras. Pour monter, choisis « Prendre de la masse ».', 'Your target weight is higher but your goal is fat loss. To go up, pick “Build muscle”.');
  return '';
}
function recompCard(ws) {
  const cur = +ws[ws.length - 1].v, d0 = Date.now() - 28 * 864e5, old = ws.filter(x => new Date(x.d + 'T12:00') <= d0).pop() || ws[0], base = S.settings.recomp && S.settings.recomp.v ? +S.settings.recomp.v : +old.v, band = U() === 'kg' ? 1 : 2;
  const pr = predict(ws.map(x => ({d: x.d + 'T12:00', v: +x.v}))), real = pr ? pr.slope * 30 : null, inBand = Math.abs(cur - base) <= band;
  const wl = S.body.filter(b => b.m && +b.m.waist > 0).map(b => ({d: b.d, v: +b.m.waist})).sort((a, b) => a.d.localeCompare(b.d)), w0 = wl.find(x => new Date(x.d + 'T12:00') >= d0) || wl[0], w1 = wl[wl.length - 1], dw = w0 && w1 && w0 !== w1 ? w1.v - w0.v : null;
  const pc = prCounts(), prs = S.history.filter(h => new Date(h.date) >= d0).reduce((a, h) => a + (pc.get(h.id) || 0), 0);
  const cell = (l, v, ok) => `<div><span class="small muted">${l}</span><b style="${ok === true ? 'color:var(--ok)' : ok === false ? 'color:var(--warm)' : ''}">${v}</b></div>`;
  const good = [inBand, dw == null ? null : dw <= 0, prs > 0].filter(x => x === true).length;
  return `<div class="card goalc"><div class="row between"><b>${ic('target', 18)} ${T('Mon objectif', 'My goal')}</b><button class="btn sm" data-act="wg-open">${T('Modifier', 'Edit')}</button></div>
    <div class="goalh"><span class="small muted">${T('Recomposition', 'Recomposition')}</span><b>${T('Poids stable', 'Stable weight')} : ${dec1(base - band)} – ${dec1(base + band)} ${U()}</b></div>
    <p class="small muted" style="margin:6px 0 0">${T('En recomposition, la balance bouge peu : on suit plutôt ton tour de taille (il doit baisser ou rester stable) et ta force (elle doit monter).', 'In a recomposition the scale barely moves: track your waist (it should drop or hold) and your strength (it should go up).')}</p>
    <div class="goalg">${cell(T('Poids', 'Weight'), `${dec1(cur)} ${U()}${real != null ? ` · ${real > 0 ? '+' : ''}${dec1(real)}/${T('mois', 'mo')}` : ''}`, inBand)}${cell(T('Tour de taille (4 sem.)', 'Waist (4 wk)'), dw == null ? T('à mesurer', 'to measure') : `${dw > 0 ? '+' : ''}${dec1(dw)} ${MU()}`, dw == null ? null : dw <= 0)}${cell(T('Records (4 sem.)', 'PRs (4 wk)'), String(prs), prs > 0)}${cell(T('Protéines visées', 'Protein target'), (nutriPlan() || {}).prot ? nutriPlan().prot + ' g' : '—')}</div>
    <p class="small" style="margin:8px 0 0">${good >= 2 ? `<b style="color:var(--ok)">${T('Ça avance bien', 'Going well')}</b>` : `<b style="color:var(--warm)">${T('À surveiller', 'Keep an eye on it')}</b>`}${!inBand ? ' · ' + (cur > base ? T('Ton poids monte : enlève environ 150 kcal par jour.', 'Your weight is going up: cut about 150 kcal a day.') : T('Ton poids baisse : ajoute environ 150 kcal par jour.', 'Your weight is going down: add about 150 kcal a day.')) : prs === 0 ? ' · ' + T('Pas de record ce mois-ci : vise une répétition ou une petite charge de plus à chaque séance.', 'No PR this month: aim for one more rep or a bit more weight each workout.') : ''}</p></div>`;
}
function wGoalCard(ws) {
  if (!ws.length) return '';
  if ((S.settings.obj || 'muscle') === 'recomp') return recompCard(ws);
  const g = wGoal(), tw0 = trendW(), cur = tw0 ? Math.round(tw0.cur * 10) / 10 : +ws[ws.length - 1].v, o = (OB_GOALS().find(x => x[0] === (S.settings.obj || 'muscle')) || [])[2] || '';
  if (!g) return `<div class="card goalc"><div class="row between"><b>${ic('target', 18)} ${T('Mon objectif', 'My goal')}</b><span class="small muted">${esc(o)}</span></div><p class="small" style="margin:6px 0 10px">${T('Fixe un poids visé et un rythme : ton plan nutrition, ta date d\'arrivée et tes conseils s\'adaptent.', 'Set a target weight and a pace: your nutrition plan, finish date and tips adapt to it.')}</p><button class="btn primary block" data-act="wg-open">${T('Fixer mon objectif', 'Set my goal')}</button></div>`;
  const kgU = U() === 'kg' ? 1 : 2.20462, curKg = cur / kgU, gp = goalPace(curKg), tot = g.v - g.from, done = tot ? Math.max(0, Math.min(1, (cur - g.from) / tot)) : 1, left = Math.round(Math.abs(g.v - cur) * 10) / 10;
  const hit = tot >= 0 ? cur >= g.v : cur <= g.v, pr = predict(ws.map(x => ({d: x.d + 'T12:00', v: +x.v}))), real = pr ? pr.slope * 7 : null, plan = gp ? gp.kgWk * kgU : 0;
  const fmtR = v => fmtPace(v, tot >= 0 ? 1 : -1);
  let st = '', tip = '';
  if (hit) st = `<b style="color:var(--ok)">${T('Objectif atteint, bravo!', 'Goal reached, well done!')}</b>`;
  else if (real == null) st = T('Pèse-toi 3 fois par semaine : ton vrai rythme apparaît après 2 semaines.', 'Weigh yourself 3 times a week: your real pace shows after 2 weeks.');
  else if (plan) { const ratio = real / plan;
    st = ratio >= .7 && ratio <= 1.4 ? `<b style="color:var(--ok)">${T('Dans les temps', 'On track')}</b>` : ratio > 1.4 ? `<b style="color:#f5c542">${T('Plus vite que prévu', 'Faster than planned')}</b>` : `<b style="color:var(--warm)">${ratio <= 0 ? T('Dans le mauvais sens', 'Going the wrong way') : T('Plus lent que prévu', 'Slower than planned')}</b>`;
    if (ratio < .7) tip = plan < 0 ? T('Conseil : enlève environ 150 kcal par jour (une collation), ou ajoute 2 000 pas par jour. Vérifie de nouveau dans 2 semaines.', 'Tip: cut about 150 kcal a day (one snack), or add 2,000 steps a day. Check again in 2 weeks.') : T('Conseil : ajoute environ 150 kcal par jour (un verre de lait, une poignée de noix). Vérifie de nouveau dans 2 semaines.', 'Tip: add about 150 kcal a day (a glass of milk, a handful of nuts). Check again in 2 weeks.');
    else if (ratio > 1.4) tip = plan < 0 ? T('Tu perds vite : ajoute 100 à 150 kcal par jour pour garder ton muscle et ton énergie.', 'You are losing fast: add 100 to 150 kcal a day to keep your muscle and energy.') : T('Tu montes vite : enlève 100 à 150 kcal par jour pour prendre moins de gras.', 'You are gaining fast: cut 100 to 150 kcal a day to gain less fat.'); }
  let oj = false; try { oj = ojOn('poids'); } catch (e) {} if (oj) tip = ''; /* suivi par le coach : c'est son bilan de la semaine qui conseille (src/js/coach/suivi-bilan.js), pas deux voix à la fois */
  const eta = !hit && plan ? Math.round(Math.abs((g.v - cur) / plan) * 7) : 0, etaR = !hit && real && (g.v - cur) * real > 0 ? Math.round((g.v - cur) / real * 7) : 0;
  const warn = goalFit();
  return `<div class="card goalc"><div class="row between"><b>${ic('target', 18)} ${T('Mon objectif', 'My goal')}</b><button class="btn sm" data-act="wg-open">${T('Modifier', 'Edit')}</button></div>
    <div class="goalh"><span class="small muted">${esc(o)}</span><b>${dec1(cur)} → ${g.v} ${U()}</b><span class="small muted">${T('Poids tendance (moyenne lissée)', 'Trend weight (smoothed average)')}${tw0 && Math.abs(tw0.scale - tw0.cur) >= .3 ? ` · ${T('balance', 'scale')} ${dec1(tw0.scale)}` : ''}</span></div>
    <div class="pbar" style="margin:8px 0 6px"><div style="width:${Math.round(done * 100)}%"></div></div>
    <div class="row between small muted"><span>${T('départ', 'start')} ${dec1(g.from)}</span><span>${hit ? '' : T(`encore ${dec1(left)} ${U()}`, `${dec1(left)} ${U()} to go`)}</span></div>
    ${warn ? `<p class="small" style="color:var(--warm);margin:8px 0 0">${warn} <button class="linkbtn small" data-act="wg-open">${T('Corriger', 'Fix')}</button></p>` : ''}
    <div class="goalg">${plan ? `<div><span class="small muted">${T('Rythme prévu', 'Planned pace')}</span><b>${fmtR(plan)}</b></div>` : ''}<div><span class="small muted">${T('Ton rythme (tendance)', 'Your pace (trend)')}</span><b>${real == null ? '—' : fmtR(real)}</b></div>
      ${eta && eta < 1500 ? `<div><span class="small muted">${T('Arrivée prévue', 'Planned finish')}</span><b>${fmtDay(eta)}</b></div>` : ''}${etaR && etaR < 1500 ? `<div><span class="small muted">${T('À ton rythme', 'At your pace')}</span><b>${fmtDay(etaR)}</b></div>` : ''}</div>
    <p class="small" style="margin:8px 0 0">${st}</p>${tip ? `<p class="small muted" style="margin:4px 0 0">${tip}</p>` : ''}
    ${oj ? `<button class="btn sm block" data-act="oj-open" style="margin-top:10px">${ic('target', 15)} ${T('Voir mon suivi avec le coach', 'See my follow-up with the coach')}</button>` : `<button class="btn sm block" data-act="oj-new" data-v="wg" style="margin-top:10px">${ic('target', 15)} ${T('Être suivi par le coach jusqu’à cet objectif', 'Get followed by the coach to this goal')}</button>`}</div>`;
}
/* Cette semaine : les petites habitudes qui font avancer l'objectif */
function goalWeek() {
  if (!S.body.length && !S.history.length) return '';
  const ws0 = weekStart(new Date()), inWk = d => new Date(d + 'T12:00') >= ws0, wIn = S.body.filter(b => +b.w > 0 && inWk(b.d)).length;
  const lastPh = allPh().map(p => p.d).sort().pop(), phD = lastPh ? Math.floor((Date.now() - new Date(lastPh + 'T12:00')) / 864e5) : null;
  const lastWaist = S.body.filter(b => b.m && +b.m.waist > 0).map(b => b.d).sort().pop(), wsD = lastWaist ? Math.floor((Date.now() - new Date(lastWaist + 'T12:00')) / 864e5) : null;
  const sess = S.history.filter(h => new Date(h.date) >= ws0).length, goal = +S.settings.goal || 3;
  const n = nutriPlan(), pts = bodySeries('prot').filter(x => Date.now() - new Date(x.d + 'T12:00') <= 7 * 864e5), pAvg = pts.length ? Math.round(pts.reduce((a, x) => a + +x.v, 0) / pts.length) : null;
  const row = (ok, t, sub, act) => `<div class="gwrow${ok ? ' ok' : ''}">${ic(ok ? 'ccheck' : 'circle', 18)}<span style="flex:1;min-width:0"><b>${t}</b><br><span class="small muted">${sub}</span></span>${act || ''}</div>`;
  return `<div class="card"><b>${T('Cette semaine', 'This week')}</b>
    ${row(wIn >= 3, T(`Pesées : ${wIn} / 3`, `Weigh-ins: ${wIn} / 3`), T('Le matin, après les toilettes, avant de manger. La moyenne compte, pas une pesée.', 'In the morning, after the bathroom, before eating. The average counts, not one weigh-in.'), wIn >= 3 ? '' : `<button class="btn sm primary" data-act="bw-quick">+ ${T('Poids', 'Weight')}</button>`)}
    ${row(sess >= goal, T(`Séances : ${sess} / ${goal}`, `Workouts: ${sess} / ${goal}`), T('Ton objectif de séances par semaine.', 'Your weekly workout goal.'))}
    ${n && !n.miss ? row(pAvg != null && pAvg >= n.prot * .9, T(`Protéines : ${pAvg == null ? '—' : pAvg + ' g'} / ${n.prot} g`, `Protein: ${pAvg == null ? '—' : pAvg + ' g'} / ${n.prot} g`), T('Moyenne des 7 derniers jours (bouton « Noter » de ton plan nutrition).', 'Average of the last 7 days (“Log” button in your nutrition plan).')) : ''}
    ${row(phD != null && phD <= 28, phD == null ? T('Photo de progrès : aucune', 'Progress photo: none') : T(`Photo de progrès : il y a ${phD} j`, `Progress photo: ${phD} d ago`), T('Une photo toutes les 2 à 4 semaines, même pose et même lumière.', 'One photo every 2 to 4 weeks, same pose and same light.'), phD != null && phD <= 14 ? '' : `<button class="btn sm" data-act="ph-add">${ic('camera', 15)}</button>`)}
    ${row(wsD != null && wsD <= 31, wsD == null ? T('Tour de taille : jamais mesuré', 'Waist: never measured') : T(`Tour de taille : il y a ${wsD} j`, `Waist: ${wsD} d ago`), T('Une fois par mois : il montre si tu perds du gras même quand le poids bouge peu.', 'Once a month: it shows fat loss even when the weight barely moves.'))}</div>`;
}
const WG_OPTS = () => [['fat', 'flame', '#fb923c', T('Perdre du gras', 'Lose fat'), T('Léger déficit, tu gardes ton muscle', 'Small deficit, you keep your muscle')], ['recomp', 'target', '#38bdf8', T('Recomposition', 'Recomposition'), T('Même poids : moins de gras, plus de muscle', 'Same weight: less fat, more muscle')], ['muscle', 'dumbbell', '#4ade80', T('Prendre de la masse', 'Gain mass'), T('Léger surplus pour construire plus vite', 'Small surplus to build faster')], ['force', 'zap', '#facc15', T('Gagner en force', 'Get stronger'), T('Charges lourdes, 4 à 6 répétitions', 'Heavy weights, 4 to 6 reps')], ['fit', 'heart', '#f472b6', T('Rester en forme', 'Stay fit'), T('Maintien, entraînement équilibré', 'Maintenance, balanced training')]];
function wGoalOpen() {
  const g = wGoal(), ws = bodySeries('w'), cur = ws.length ? ws[ws.length - 1].v : '', o = S.settings.obj || 'muscle', pl = S.settings.wGoal ? (S.settings.wGoal.p ?? 1) : 1;
  const kg = cur ? (U() === 'kg' ? +cur : +cur / 2.20462) : 0, pace = goalPcts(o).map(pc => kg * pc / 100 * (U() === 'kg' ? 1 : 2.20462)), up = o === 'muscle' || o === 'force';
  modal(`<div class="row between"><h2 style="margin:0">${T('Mon objectif', 'My goal')}</h2><button class="btn sm" data-act="close">✕</button></div>
    <p class="muted small" style="margin:6px 0 10px">${T('Ton poids actuel', 'Your current weight')}${CLN()} <b>${cur || '—'} ${U()}</b></p>
    ${nFragileNow() ? `<p class="small" style="margin:0 0 10px;color:var(--warm)">${nFragTxt()}</p>` : ''}<label>${T('Ce que tu veux', 'What you want')}</label><div style="display:flex;flex-direction:column;gap:8px;margin-bottom:12px">${WG_OPTS().filter(x => x[0] !== 'fat' || !nFragileNow()).map(x => `<button data-act="wg-obj" data-v="${x[0]}" style="display:flex;align-items:center;gap:12px;text-align:left;padding:12px 14px;border-radius:14px;background:var(--card2,rgba(255,255,255,.03));border:1.5px solid ${o === x[0] ? x[2] : 'rgba(255,255,255,.08)'};color:inherit;width:100%"><span style="flex:none;width:38px;height:38px;border-radius:11px;display:grid;place-items:center;background:${x[2]}22;color:${x[2]}">${ic(x[1], 20)}</span><span style="flex:1;min-width:0"><b style="display:block;font-size:15px">${x[3]}</b><span class="small muted">${x[4]}</span></span><span style="flex:none;width:20px;height:20px;border-radius:50%;border:2px solid ${o === x[0] ? x[2] : 'rgba(255,255,255,.2)'};background:${o === x[0] ? x[2] : 'transparent'}"></span></button>`).join('')}</div>
    ${o === 'recomp' ? `<p class="small" style="margin:4px 0 0">${T(`Ton poids reste autour de <b>${cur} ${U()}</b>. Tes calories restent au maintien et tes protéines sont plus hautes (environ 2,2 g par kg), pour construire du muscle sans prendre de gras. Ce qui compte : ton tour de taille et ta force.`, `We keep your weight around <b>${cur} ${U()}</b>. Calories stay at maintenance and protein is higher (about 2.2 g per kg), to build muscle without gaining fat. What matters: your waist and your strength.`)}</p><button class="btn primary block" data-act="wg-recomp" style="margin-top:12px">${T('Enregistrer', 'Save')}</button>` : `<label>${T('Poids visé', 'Target weight')} (${U()}) <span class="muted" style="font-weight:500">· ${T('facultatif', 'optional')}</span></label><input id="wgv" inputmode="decimal" value="${g ? g.v : ''}" placeholder="${T('ex.', 'e.g.')} ${cur ? Math.round(+cur + (up ? 10 : o === 'fat' ? -10 : 0)) : ''}">
    <label style="margin-top:10px">${T('Rythme', 'Pace')}</label><div class="seg" style="margin-bottom:4px">${[T('Doux', 'Easy'), T('Recommandé', 'Recommended'), T('Rapide', 'Fast')].map((l, i) => `<button class="${pl === i ? 'on' : ''}" data-act="wg-pace" data-v="${i}">${l}<br><small>${pace[i] ? '≈ ' + (up ? fmtPace(pace[i], 1) : fmtPace(-pace[i], -1)).replace(/^[+-]/, '') : ''}</small></button>`).join('')}</div>
    <p class="small muted">${o === 'fat' ? T('Perdre 0,5 à 1 % de ton poids par semaine garde ton muscle et ton énergie.', 'Losing 0.5 to 1% of your weight per week keeps your muscle and energy.') : up ? (S.settings.exp === 'adv' ? T('Niveau avancé : le muscle vient lentement. Monter plus vite ajoute surtout du gras.', 'Advanced level: muscle comes slowly. Gaining faster mostly adds fat.') : S.settings.exp === 'beg' ? T('Débutant : tu peux prendre du muscle assez rapidement.', 'Beginner: you can build muscle fairly quickly.') : T('Prendre lentement limite le gras : le muscle se construit doucement.', 'Gaining slowly limits fat: muscle builds slowly.')) : T('Le rythme sert seulement si ton poids visé est différent de ton poids actuel.', 'The pace only matters if your target weight differs from your current weight.')} ${T('Sans poids visé, ton plan nutrition suit seulement ton objectif.', 'Without a target weight, your nutrition plan just follows your goal.')}</p>
    <button class="btn primary block" data-act="wg-save" style="margin-top:8px">${T('Enregistrer', 'Save')}</button>
    ${g ? `<button class="btn block" data-act="wg-del" style="margin-top:8px">${T('Retirer le poids visé', 'Remove the target weight')}</button>` : ''}`}`, {id: 'wgoal'});
}
/* un poids de personne : de 20 à 500 kg (sinon tous les calculs, calories et niveaux deviennent faux) */
const okKg = v => { const k = +v / (U() === 'kg' ? 1 : KG); return k >= 20 && k <= 500; };
function saveBody() {
  const d = $('#bd').value || dkey(new Date());
  const num = id => { const v = ($('#' + id).value || '').replace(',', '.').trim(); return v !== '' && !isNaN(v) && +v >= 0 ? +v : null; };
  const w = num('bw'), m = {}, nn = {};
  measAll().forEach(([k]) => { const v = num('bm_' + k); if (v != null) m[k] = v; });
  NUTRI.forEach(([k]) => { const v = num('bn_' + k); if (v != null) nn[k] = v; });
  if (w != null && !okKg(w)) { toast(T('Vérifie le poids entré', 'Check the weight you entered')); return; }
  if (w == null && !Object.keys(m).length && !Object.keys(nn).length) { toast('Entre au moins une valeur'); return; }
  let e = S.body.find(x => x.d === d);
  if (!e) { e = {id: uid(), d, w: null, m: {}}; S.body.push(e); }
  if (w != null) e.w = w;
  e.m = Object.assign(e.m || {}, m);
  if (Object.keys(nn).length) e.n = Object.assign(e.n || {}, nn);
  save(); render(); scrollTo({top: 0}); toast('✅ Mesure enregistrée'); if (w != null) try { fdPayWeigh(); } catch (er) {}
}

