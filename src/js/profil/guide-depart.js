/* ===================== Guide de départ : pour qu'un nouveau ne soit jamais perdu ===================== */
function startGuide() {
  if (S.settings.guideOff || S.history.length >= 8) return '';
  const m = ME(), hasW = S.body.some(b => +b.w > 0), fr = (S.settings.fr || {}).list || [];
  const steps = [
    /* Déjà fait à l'accueil : la liste ne part jamais de zéro (audit des 9 lois, 27 déc. 2026) */
    [true, T('Choisis ton objectif et ton programme', 'Choose your goal and your program'), T('Fait à ton arrivée : tu peux les changer quand tu veux', 'Done when you arrived: change them anytime'), ''],
    [!!(m.h && m.age && m.sex), T('Complète ton profil', 'Complete your profile'), T('Taille, âge et objectif : pour adapter tes séries, tes répétitions et ton plan nutrition', 'Height, age, goal: for your reps, sets and nutrition plan'), 'data-act="ob-edit"'],
    [hasW, T('Ajoute ton poids', 'Add your weight'), T('Pour suivre tes progrès et calculer tes calories', 'To track progress and work out your calories'), 'data-act="go" data-v="measures"'],
    [S.settings.hurtSeen || hurtOn(), T('Dis-nous si tu as mal quelque part', 'Tell us if something hurts'), T('Dos, genoux, épaules… tout s\'adapte', 'Back, knees, shoulders… everything adapts'), 'data-act="guide-hurt"'],
    [S.history.length > 0, T('Fais ta première séance', 'Do your first workout'), T('Touche « Démarrer » sur une routine : les charges se rempliront ensuite automatiquement', 'Tap “Start” on a routine: after that, weights fill in automatically'), ''],
    [!!S.settings.nutriSeen, T('Regarde ton plan nutrition', 'See your nutrition plan'), T('Calories, protéines, glucides et lipides pour ton objectif', 'Calories, protein, carbs and fat for your goal'), 'data-act="nutri-info"'],
    [fr.length > 0, T('Ajoute un ami', 'Add a friend'), T('On progresse mieux à deux', 'Progress comes easier together'), 'data-act="go" data-v="friends"']];
  { const c = chGuide(); if (c) steps.splice(5, 0, c); } /* chaîne de départ du Village, après la première séance */
  const done = steps.filter(x => x[0]).length; if (done === steps.length) return '';
  return `<div class="card guide"><div class="row between"><b>${T('Bien démarrer', 'Get started')}</b><span class="row" style="gap:8px"><span class="small muted">${done}/${steps.length}</span><button class="btn sm ghost" data-act="guide-off" aria-label="${T('Masquer', 'Hide')}">${ic('x', 14)}</button></span></div>
    <div class="gbar"><i style="width:${Math.round(done / steps.length * 100)}%"></i></div>
    ${steps.map(([ok, t, sub, a]) => `<button class="grow${ok ? ' ok' : ''}" ${ok || !a ? 'disabled' : a}><span class="gck">${ok ? ic('check', 14) : ''}</span><span style="flex:1;min-width:0;text-align:left"><b>${t}</b><br><span class="small muted">${sub}</span></span>${ok || !a ? '' : `<span class="chev">${CHEV}</span>`}</button>`).join('')}</div>`;
}
const PF_IDS = ['food', 'body', 'year', 'stag', 'chart', 'tiles'], PF_NAMES = {food: ['Journal alimentaire', 'Food diary'], nutri: ['Plan nutrition', 'Nutrition plan'], body: ['Poids et photos', 'Weight & photos'], friends: ['Amis', 'Friends'], year: ['Bilan de l\'année', 'Year review'], stag: ['Rappel de stagnation', 'Plateau reminder'], chart: ['Graphique d\'activité', 'Activity chart'], tiles: ['Tableau de bord (tuiles)', 'Dashboard (tiles)']};
function pfOrder() { const o = (S.settings.pfOrder || []).filter(x => PF_IDS.includes(x)); PF_IDS.forEach(x => { if (!o.includes(x)) o.push(x); }); return o; }
function pfCustom() {
  const o = pfOrder(), hid = S.settings.pfHide || [];
  modal(`<div class="row between"><h2 style="margin:0">${T('Sections du profil', 'Profile sections')}</h2><button class="btn sm" data-act="close">✕</button></div><p class="small muted">${T('Choisis ce que tu veux voir et dans quel ordre.', 'Choose what you want to see and in which order.')}</p>
  ${o.map((id, i) => `<div class="row between" style="padding:8px 0;border-top:1px solid var(--line);gap:8px"><label style="display:flex;gap:10px;align-items:center;flex:1;margin:0"><input type="checkbox" data-act="pf-vis" data-id="${id}" ${hid.includes(id) ? '' : 'checked'}> ${esc(T(PF_NAMES[id][0], PF_NAMES[id][1]))}</label><button class="btn sm" data-act="pf-mv" data-id="${id}" data-d="-1" ${i ? '' : 'disabled'}>↑</button><button class="btn sm" data-act="pf-mv" data-id="${id}" data-d="1" ${i < o.length - 1 ? '' : 'disabled'}>↓</button></div>`).join('')}
  <button class="btn primary block" style="margin-top:12px" data-act="close">OK</button>`);
}
function vProfile() {
  const nm = S.settings.name || 'Mon profil';
  const nW = pfWeeks || Math.max(12, allWeeks());
  const wk = weekly(nW), last = wk[wk.length - 1];
  const vals = wk.map(b => pfMetric === 'dur' ? b.dur : pfMetric === 'vol' ? b.vol : b.reps);
  const step = Math.max(30, 290 / wk.length) >= 44 ? 1 : 2;
  const labels = wk.map((b, i) => (wk.length - 1 - i) % step === 0 ? dateFr(b.s) : '');
  const fmtT = b => pfMetric === 'dur' ? hm(b.dur * 60) : pfMetric === 'vol' ? Math.round(b.vol).toLocaleString(LOC()) + ' ' + U() : b.reps + T(' rép.', ' reps');
  window._chtips = wk.map(b => T(`Semaine du ${dateFr(b.s)} : <b>${fmtT(b)}</b> · ${b.n} séance${b.n > 1 ? 's' : ''}`, `Week of ${dateFr(b.s)}: <b>${fmtT(b)}</b> · ${b.n} workout${b.n !== 1 ? 's' : ''}`));
  if (pfSel != null && pfSel >= wk.length) pfSel = null;
  setTimeout(() => { const c = $('#chs'); if (c) c.scrollLeft = c.scrollWidth; }, 0);
  const fmtV = {dur: v => (Math.round(v * 10) / 10) + ' h', vol: v => v >= 1000 ? (Math.round(v / 100) / 10) + 'k' : Math.round(v) + '', reps: v => Math.round(v) + ''}[pfMetric];
  const f1 = v => dec1(v);
  const headline = pfMetric === 'dur' ? `<b>${hm(last.dur * 60)}</b> <span class="muted">cette semaine</span>`
    : pfMetric === 'vol' ? `<b>${Math.round(last.vol).toLocaleString(LOC())} ${U()}</b> <span class="muted">cette semaine</span>` : `<b>${last.reps} rép.</b> <span class="muted">cette semaine</span>`;
  const n0 = new Date();
  const month = S.history.filter(h => { const d = new Date(h.date); return d.getMonth() === n0.getMonth() && d.getFullYear() === n0.getFullYear(); }).length;
  const PFS = {
    nutri: () => '', food: () => foodProfileCard(), body: () => bodyCard(), friends: () => '', year: () => yearBanner(), stag: () => stagCard(),
    chart: () => `${!S.history.length ? '' : `<div class="card pfchart"><div class="seg" style="margin:0 0 12px">${[['act', T('Activité', 'Activity')], ['dur', T('Durée', 'Time')], ['vol', 'Volume'], ['reps', T('Rép.', 'Reps')]].map(([k, l]) => `<button class="${pfMetric === k ? 'on' : ''}" data-act="pf-metric" data-m="${k}">${l}</button>`).join('')}</div>
    ${pfMetric === 'act' ? actGrid(true) : `<div class="row between"><span>${headline}</span><select style="width:auto" data-pf="range"><option value="12" ${pfWeeks === 12 ? 'selected' : ''}>3 derniers mois</option><option value="26" ${pfWeeks === 26 ? 'selected' : ''}>6 mois</option><option value="52" ${pfWeeks === 52 ? 'selected' : ''}>1 an</option><option value="0" ${pfWeeks === 0 ? 'selected' : ''}>Tout</option></select></div>
    <div style="margin-top:8px">${barsSVG(vals, labels, fmtV, window._chtips, pfSel)}<div class="chtip" id="chtip">${pfSel != null ? window._chtips[pfSel] : T('Touche une barre pour voir le détail · glisse pour voir les semaines d’avant', 'Tap a bar for details · swipe to see earlier weeks')}</div></div>`}</div>`}`,
    tiles: () => `<p class="muted" style="margin:16px 0 8px">Tableau de bord</p>
    <div class="grid2">
      <button class="btn tile" data-act="go" data-v="stats">${IC('chart', '📈')} ${T('Statistiques', 'Statistics')}</button>
      <button class="btn tile" data-act="go" data-v="exercises">${IC('dumbbell', '🏋️')} ${T('Exercices', 'Exercises')}</button>
    </div>${GAME() ? '' : `<button class="btn tile block" style="margin-top:10px" data-act="go" data-v="medals">${IC('medal', '🏅')} ${T('Médailles', 'Medals')}</button>`}${S.history.length || (S.stretchLog || []).length || (S.medLog || []).length ? pfWeek() : ''}`};
  return `<div class="row pfhead${bannerCls(myCos('banner'))}" style="gap:14px;margin-bottom:16px"><span class="pfgrad" aria-hidden="true"></span><button class="pfcust" data-act="pfcust" aria-label="${T('Personnaliser le profil', 'Customize profile')}">${ic('pencil', 16)}</button><button class="avatar${S.history.length ? rkFrame(GAME() ? hunter().rk : '', myFrame()) : ''}" data-act="avatar" aria-label="${T('Photo de profil', 'Profile photo')}">${S.settings.avatar ? `<img src="${S.settings.avatar}" alt="">` : esc((nm.trim()[0] || '?').toUpperCase())}<span class="cam">📷</span></button>
      <div class="pfinfo" style="flex:1;min-width:0"><h2 style="font-size:20px;margin-bottom:0${mySet() ? ';text-shadow:0 0 12px ' + mySet().c : ''}">${esc(nm)} ${emblemOf(myCos('emblem'), true)}</h2>${mySet() ? `<div class="small" style="color:${mySet().c};font-weight:800">${T('Ensemble', 'Set')} ${esc(T(mySet().n[0], mySet().n[1]))}</div>` : ''}${(() => { if (!S.history.length || !GAME()) return ''; const hu = hunter(); return `<button class="rkchip" style="--rc:${hu.col}" data-act="go" data-v="medals">${rkBadgeH(hu.rk)} ${T('Niv.', 'Lv.')} ${hu.lvl} · ${clsCur() ? esc(pclName(clsCur())) : esc(hu.title)}</button><div class="small pftitle" style="--rc:${hu.col}">${esc(hu.title)}${myTitle() ? ` · <span style="white-space:nowrap">« ${esc(myTitle())} »</span>` : ''}</div>`; })()}
      <div class="pfstats"><div><span class="muted small">${T('Séances', 'Workouts')}</span><br><b>${S.history.length}</b></div><div><span class="muted small">${T('Série', 'Streak')}</span><br><b>🔥 ${streakWeeks()} sem.</b></div><div><span class="muted small">Ce mois</span><br><b>${month}</b></div></div></div></div>${ptCard()}${secTop('pf')}${pfOrder().filter(id => !(S.settings.pfHide || []).includes(id)).map(id => secWrap('pf', id, PFS[id]())).join('')}${secHidden('pf')}
`;
}
let histLim = 40;
function stHistItems(x) {
  const routines = stAll();
  const rt = routines.find(r => r.id === x.rid);
  /* 26 déc. 2026 : la séance ne garde que noms et durées ; image, vidéo et consignes reviennent de la routine d'origine */
  if (Array.isArray(x.items)) return x.items.map(it => { const o = rt && rt.items.find(y => norm(y.n[0]) === norm(it.n[0])); if (!o) return it; const r = {...it}; ['img', 'yt', 'ts', 'en', 'wg', 'note', 'lib'].forEach(k => { if (r[k] == null && o[k] != null) r[k] = o[k]; }); return r; });
  if (rt) return rt.items;
  const name = norm(x.name || '');
  const matches = name ? routines.filter(r => r.n.some(n => norm(n || '') === name)) : [];
  return matches.length === 1 ? matches[0].items : [];
}
function stHistCard(x, open = false) {
  const items = stHistItems(x), d = new Date(x.date), id = esc(x.id || x.date);
  return `<details class="card hist" data-hid="${id}" ${open ? 'open' : ''}><summary>
    <div class="row between"><div><h3>${esc(x.name || T('Étirements', 'Stretching'))}</h3>
    <span class="muted small">${d.toLocaleDateString(LOC(), {weekday: 'long', day: 'numeric', month: 'long'})} · ${d.toLocaleTimeString(LOC(), {hour: 'numeric', minute: '2-digit'})} · ${fmtDur((+x.sec || 0) * 1000)}</span></div>
    <span class="tag">${items.length} ${items.length === 1 ? T('exercice', 'exercise') : T('exercices', 'exercises')} ▾</span></div>
    </summary>
    ${items.length ? `<ul class="exlist">${items.map((it, i) => `<li><span class="row" style="gap:8px">${stTh(it, i, 32)}${esc(stName(it))}</span><span class="tag">${stVolTxt(it)}</span></li>`).join('')}</ul>`
      : `<p class="muted small">${T('La liste des exercices de cette séance est introuvable.', 'The exercise list for this session is unavailable.')}</p>`}
    <div class="row hacts">${items.length ? `<button class="btn sm" data-act="sthist-routine" data-id="${id}">${T('En routine', 'As routine')}</button>` : ''}<button class="btn sm" data-act="sthist-edit" data-id="${id}">${ic('pencil', 16)} ${T('Modifier', 'Edit')}</button><button class="btn danger sm" data-act="sthist-del" data-id="${id}">${T('Supprimer', 'Delete')}</button></div>
    </details>`;
}
/* 12.15.10 : corriger une séance d'étirements passée (nom, date, durée), ex. quand on a oublié de l'arrêter. */
function openStHistEdit(key) {
  const x = (S.stretchLog || []).find(o => (o.id || o.date) === key); if (!x) return;
  if (!x.id) x.id = x.date; /* même clé de synchro qu'avant (id || date) : pas de doublon sur l'autre appareil */
  const sec = Math.max(0, Math.round(+x.sec || 0)), h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s2 = sec % 60;
  modal(`<h2>${T('Modifier la séance', 'Edit session')}</h2>
    <label>${T('Nom', 'Name')}</label><input id="sthe-n" value="${esc(x.name || '')}" placeholder="${T('Étirements', 'Stretching')}">
    <label>${T('Date et heure', 'Date and time')}</label><input id="sthe-d" type="datetime-local" value="${toLocalInput(x.date)}">
    <label>${T('Durée', 'Duration')}</label>
    <div class="grid3" style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px">
      <div><input id="sthe-h" inputmode="numeric" value="${h}" aria-label="${T('Heures', 'Hours')}"><span class="small muted">h</span></div>
      <div><input id="sthe-m" inputmode="numeric" value="${m}" aria-label="${T('Minutes', 'Minutes')}"><span class="small muted">min</span></div>
      <div><input id="sthe-s" inputmode="numeric" value="${s2}" aria-label="${T('Secondes', 'Seconds')}"><span class="small muted">s</span></div>
    </div>
    <div class="row" style="margin-top:14px"><button class="btn" data-act="close">${T('Annuler', 'Cancel')}</button>
    <button class="btn primary" style="flex:1" data-act="sthist-save" data-id="${esc(x.id)}">${T('Enregistrer', 'Save')}</button></div>`);
}
/* 12.17.2 : toutes les activités, avec un filtre rapide (gardé sur l'appareil) */
let histF = (() => { try { return localStorage.getItem('rl-hf') || 'all'; } catch (e) { return 'all'; } })();
const hKind = o => o.x ? 'st' : o.m ? 'med' : o.h.exercises.length && o.h.exercises.every(e => isCardio(e)) ? 'cardio' : 'lift';
const histAllL = () => [...S.history.map(h => ({t: h.date, h})), ...(S.stretchLog || []).map(x => ({t: x.date, x})), ...(S.medLog || []).map(m => ({t: m.date, m}))].sort((a, b) => new Date(b.t) - new Date(a.t));
const histFilt = L => histF === 'all' ? L : L.filter(o => hKind(o) === histF);
const histChips = () => `<div class="hfilt">${[['all', T('Tout', 'All')], ['lift', T('Muscu', 'Lifting')], ['cardio', 'Cardio'], ['st', T('Étirements', 'Stretching')], ['med', T('Méditation', 'Meditation')]].map(([k, l]) => `<button class="chip${histF === k ? ' on' : ''}" data-act="h-filt" data-k="${k}" aria-pressed="${histF === k}">${l}</button>`).join('')}</div>`;
function medHistCard(m) {
  const d = new Date(m.date), id = esc(m.id || m.date);
  return `<div class="card hist medh" data-hid="${id}"><div class="row between"><div style="min-width:0"><h3>${esc(m.name || T('Méditation', 'Meditation'))}</h3>
    <span class="muted small">${d.toLocaleDateString(LOC(), {weekday: 'long', day: 'numeric', month: 'long'})} · ${d.toLocaleTimeString(LOC(), {hour: 'numeric', minute: '2-digit'})} · ${fmtDur((+m.sec || 0) * 1000)}</span></div>
    <button class="btn sm ghost" data-act="medh-del" data-id="${id}" aria-label="${T('Supprimer', 'Delete')}">${ic('trash', 17)}</button></div></div>`;
}
const histItem = (o, focus) => o.h ? histCard(o.h, o.h.id === focus) : o.x ? stHistCard(o.x, (o.x.id || o.x.date) === focus) : medHistCard(o.m);

