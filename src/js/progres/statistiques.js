/* ---------- Statistiques ---------- */
/* Bilan de la semaine : s'ouvre tout seul une fois, à la première ouverture de la semaine suivante. */
function wkStats(d0) {
  const t0 = d0.getTime(), e = new Date(d0); e.setDate(e.getDate() + 7); const t1 = e.getTime();
  const hs = S.history.filter(h => { const t = +new Date(h.date); return t >= t0 && t < t1; });
  return {n: hs.length, vol: hs.reduce((a, h) => a + sessVol(h), 0), dur: hs.reduce((a, h) => a + (+h.duration || 0), 0), pr: hs.reduce((a, h) => a + sessPRs(h).length, 0), sets: hs.reduce((a, h) => a + h.exercises.reduce((n, x) => n + work(x.sets).length, 0), 0)};
}
function wkRecapHtml() {
  const d1 = weekStart(new Date()); d1.setDate(d1.getDate() - 7); const d0 = new Date(d1); d0.setDate(d0.getDate() - 7);
  const a = wkStats(d1), b = wkStats(d0);
  const end = new Date(d1); end.setDate(end.getDate() + 6);
  const fd = d => d.toLocaleDateString(LOC(), {day: 'numeric', month: 'short'});
  const dl = (x, y) => !y ? '' : x === y ? `<span class="muted small">=</span>` : `<span class="small" style="color:${x > y ? 'var(--ok)' : 'var(--warm)'}">${x > y ? '+' : '−'}${Math.abs(Math.round((x - y) / y * 100))} %</span>`;
  const tile = (l, v, d) => `<div class="stat"><span class="muted small">${l}</span><b style="display:block;font-size:20px">${v}</b>${d || '<span class="small">&nbsp;</span>'}</div>`;
  const msg = !a.n ? T('Aucune séance la semaine dernière. Cette semaine est une nouvelle chance.', 'No workout last week. This week is a fresh start.')
    : a.n > b.n ? T('Plus de séances que la semaine d\'avant. Continue comme ça!', 'More workouts than the week before. Keep it up!')
    : a.pr ? T(`${a.pr} record${a.pr > 1 ? 's' : ''} battu${a.pr > 1 ? 's' : ''} cette semaine-là. Beau travail!`, `${a.pr} record${a.pr > 1 ? 's' : ''} broken that week. Nice work!`)
    : T('Une semaine de plus au compteur. La régularité, c\'est ce qui paie.', 'One more week in the books. Consistency is what pays off.');
  return {a, html: `<p class="muted small" style="margin-top:-4px">${fd(d1)} – ${fd(end)}${b.n ? ' · ' + T('comparée à la semaine d\'avant', 'compared to the week before') : ''}</p>
    <div class="row" style="margin-bottom:8px">${tile(T('Séances', 'Workouts'), a.n, dl(a.n, b.n))}${tile(T('Temps', 'Time'), hm(a.dur), dl(a.dur, b.dur))}</div>
    <div class="row" style="margin-bottom:10px">${tile('Volume', Math.round(a.vol).toLocaleString(LOC()) + ' ' + U(), dl(a.vol, b.vol))}${tile('Records', a.pr, dl(a.pr, b.pr))}</div>
    <p class="small" style="margin:0 0 12px">${msg}</p>`};
}
function weekRecap(auto) {
  const d1 = weekStart(new Date()); d1.setDate(d1.getDate() - 7);
  const key = dkey(d1);
  if (auto) { if (S.settings.wkSeen === key) return; const first = !S.settings.wkSeen; S.settings.wkSeen = key; saveLocal(); if (first) return; }
  const r = wkRecapHtml();
  if (auto && !r.a.n) return;
  modal(`${shHead(`${ic('calendar', 20)} ${T('Ta semaine', 'Your week')}`)}${r.html}
    <button class="btn primary block" data-act="close">${T('Super!', 'Great!')}</button>`);
}
setTimeout(() => { try { if (S.settings.onboarded && !S.active && !modals.length && !$('#ob')) weekRecap(true); } catch (e) {} }, 2600);
setTimeout(() => { try { hlthNote(); } catch (e) {} }, 4200); /* 12.171.0 : une fois, après le bilan de la semaine s'il y en a un */
try { if (S.settings.lbOn == null && !S.settings.lbOff) S.settings.lbOn = true; } catch (e) {} // classement : tout le monde participe de base
setTimeout(() => { try { stRestore(S.syncStretch); if (stp && cur().v === 'stretch') render(); } catch (e) {} }, 400);
/* Sous-onglets d'une page (Bilans, Muscles, Records, Mesures) */
const pgSeg = (k, v, opts, cls = '') => `<div class="seg pgseg ${cls}" role="tablist">${opts.map(([x, l]) => `<button class="${String(v) === String(x) ? 'on' : ''}" role="tab" aria-selected="${String(v) === String(x)}" data-act="pg-tab" data-k="${k}" data-v="${x}">${l}</button>`).join('')}</div>`;
let bilT = 'wk', musT = 'map', rtT = 'rec';
const f1c = v => dec1(v);
const RGROUPS = [['Dos', ['lats', 'upper back', 'spine', 'traps']], ['Pectoraux', ['pectorals']], ['Abdos', ['abs', 'serratus anterior']],
  ['Épaules', ['delts']], ['Bras', ['biceps', 'triceps', 'forearms']], ['Jambes', ['quads', 'hamstrings', 'glutes', 'calves', 'adductors', 'abductors']]];
let radP = 30;
const grpVals = out => RGROUPS.map(([, ks]) => ks.reduce((t, k) => t + (out[k] || 0), 0));
const HEAT = ['#38bdf8', '#34d399', '#facc15', '#fb923c', '#ef4444'];
const heatLv = (v, max) => v > 0 ? Math.min(4, Math.floor(v / max * 5 - 1e-9)) : -1;
let bmP = 7, bmSelection = '';
function bodyVolumeMap() {
  const now = new Date(), D = 864e5;
  const {out, sessions} = volumeBy(new Date(+now - bmP * D), new Date(+now + D));
  return {out, sessions, max: Math.max(1, ...Object.values(out))};
}
let topP = 90;
let mon = {y: now0.getFullYear(), m: now0.getMonth()};

