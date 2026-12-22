/* ---------- Calendrier façon Hevy ---------- */
/* 12.17.3 : 4 activités dans le calendrier. Chaque jour actif a un anneau partagé selon le temps de chaque activité
   (muscu, cardio, étirements, méditation : --c-lift, --c-cardio, --c-st, --c-med). Filtre commun avec l'historique (histF).
   Affichage : day (Aujourd'hui), week, month, year ; calOff = décalage en jours (day) ou en semaines (week). */
let calMonths = 1, calMode = 'month', calYear = new Date().getFullYear(), calOff = 0;
const ACT_K = ['lift', 'cardio', 'st', 'med'];
const ACT_N = () => ({lift: T('Muscu', 'Lifting'), cardio: 'Cardio', st: T('Étirements', 'Stretching'), med: T('Méditation', 'Meditation')});
const calWd = () => { const a = isEN() ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] : ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim']; return sunFirst() ? [a[6], ...a.slice(0, 6)] : a; };
function actByDay() { /* {jour: {lift, cardio, st, med (minutes), items: [{t, kind, n, o}]}} */
  const o = {}, put = (k, kind, min, it) => { const d = o[k] || (o[k] = {lift: 0, cardio: 0, st: 0, med: 0, items: []}); d[kind] += min; it.kind = it.kind || kind; d.items.push(it); };
  S.history.forEach(h => { const k = dkey(h.date), dur = Math.max(1, +h.duration || 0), all = hKind({h}) === 'cardio';
    const cm = all ? dur : Math.min(dur * .8, h.exercises.filter(e => isCardio(e)).reduce((a, e) => a + e.sets.filter(x => x.u === 'c').reduce((b, x) => b + (+x.r || 0), 0), 0));
    if (cm > 0) put(k, 'cardio', cm, all ? {t: h.date, n: h.routineName, o: {t: h.date, h}} : {t: h.date, n: h.routineName, o: {t: h.date, h}, part: 1});
    if (!all) put(k, 'lift', dur - cm, {t: h.date, n: h.routineName, o: {t: h.date, h}}); });
  (S.stretchLog || []).forEach(x => put(dkey(x.date), 'st', Math.max(1, (+x.sec || 0) / 60), {t: x.date, n: x.name || T('Étirements', 'Stretching'), o: {t: x.date, x}}));
  (S.medLog || []).forEach(m => put(dkey(m.date), 'med', Math.max(1, (+m.sec || 0) / 60), {t: m.date, n: m.name || T('Méditation', 'Meditation'), o: {t: m.date, m}}));
  Object.values(o).forEach(d => d.items.sort((a, b) => new Date(a.t) - new Date(b.t)));
  return o;
}
const calOn = d => !!d && (histF === 'all' ? ACT_K.some(k => d[k] > 0) : d[histF] > 0);
const calItems = (d, f = histF) => d ? d.items.filter(it => it.o && (f === 'all' ? !it.part : it.kind === f)) : [];
function calMaxMonths() {
  const ts = [...S.history, ...(S.stretchLog || []), ...(S.medLog || [])].map(h => +new Date(h.date)).filter(Boolean);
  if (!ts.length) return 1;
  const o = new Date(Math.min(...ts)), n = new Date();
  return (n.getFullYear() - o.getFullYear()) * 12 + n.getMonth() - o.getMonth() + 1;
}
const calLegend = () => `<div class="calleg">${ACT_K.map(k => `<span class="${histF === 'all' || histF === k ? '' : 'off'}"><i style="background:var(--c-${k})"></i>${ACT_N()[k]}</span>`).join('')}</div>`;
const calMinTxt = m => hm(Math.round(m));
function calSplit(days) { /* temps par activité sur plusieurs jours (selon le filtre) */
  const t = {lift: 0, cardio: 0, st: 0, med: 0}; days.forEach(d => d && ACT_K.forEach(k => { t[k] += d[k]; }));
  return ACT_K.filter(k => t[k] > 0 && (histF === 'all' || histF === k)).map(k => `<div class="calsp"><i style="background:var(--c-${k})"></i><span>${ACT_N()[k]}</span><b>${calMinTxt(t[k])}</b></div>`).join('');
}
const calList = its => its.length ? its.slice().reverse().map(it => histItem(it.o)).join('') : `<p class="muted small center" style="margin:16px 0">${T('Aucune activité sur cette période.', 'No activity in this period.')}</p>`;
/* Profil : ta semaine en un coup d'œil (remplace l'historique) ; touche-la pour le calendrier */
function pfWeek() {
  const byDay = actByDay(), ws = weekStart(new Date()), today = dkey(new Date());
  const ks = Array.from({length: 7}, (_, i) => { const a = new Date(ws); a.setDate(a.getDate() + i); return a; }), ds = ks.map(a => byDay[dkey(a)]);
  const its = ds.flatMap(d => calItems(d, 'all')), min = ds.reduce((a, d) => a + (d ? ACT_K.reduce((b, k) => b + d[k], 0) : 0), 0);
  const wd = calWd();
  return `<button class="card pfwk" data-act="cal-week" aria-label="${T('Ouvrir le calendrier', 'Open the calendar')}"><div class="pfwk-h"><span><b>${T('Cette semaine', 'This week')}</b><span class="muted small">${its.length} ${T(its.length > 1 ? 'activités' : 'activité', its.length !== 1 ? 'activities' : 'activity')} · ${calMinTxt(min)}</span></span>${ic('chevr', 18)}</div>
    <div class="pfwk-d">${ks.map((a, i) => { const d = ds[i], on = d && ACT_K.some(k => d[k] > 0); let r = '';
      if (on) { const tot = ACT_K.reduce((x, k) => x + d[k], 0); let acc = 0; r = `conic-gradient(${ACT_K.filter(k => d[k] > 0).map(k => { const s0 = acc / tot * 360; acc += d[k]; return `var(--c-${k}) ${s0.toFixed(1)}deg ${(acc / tot * 360).toFixed(1)}deg`; }).join(',')})`; }
      return `<span class="${on ? 'on' : ''}${dkey(a) === today ? ' td' : ''}"><small>${wd[i]}</small><i${on ? ` style="--ring:${r}"` : ''}>${a.getDate()}</i></span>`; }).join('')}</div></button>`;
}
function calLoadMore() {
  if (calMode !== 'month' || calMonths >= calMaxMonths()) return;
  const fromBottom = document.documentElement.scrollHeight - scrollY;
  calMonths += 6; cur().scrolled = true; render();
  window.scrollTo(0, document.documentElement.scrollHeight - fromBottom);
}
let calObs = null;
function calWatch() {
  if (calObs) { calObs.disconnect(); calObs = null; }
  const el = document.getElementById('calmore'); if (!el || !('IntersectionObserver' in window)) return;
  calObs = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { calObs.disconnect(); calObs = null; setTimeout(calLoadMore, 60); } }, {rootMargin: '200px 0px 0px 0px'});
  setTimeout(() => calObs && calObs.observe(el), 400);
}

