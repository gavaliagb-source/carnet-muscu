/* ---------- Rang par muscle : force (par rapport à ton poids) + volume des 8 dernières semaines ---------- */
const MR_MUS = ['pectorals', 'delts', 'triceps', 'biceps', 'forearms', 'abs', 'traps', 'upper back', 'lats', 'spine', 'glutes', 'quads', 'hamstrings', 'calves', 'adductors'];
const MR_SMALL = {forearms: 6, calves: 8, abs: 8, traps: 6, adductors: 6, biceps: 9, triceps: 9, spine: 6};
const isRowBB = n => /rowing|row\b/.test(n) && /barre|barbell|penche|bent/.test(n) && !/haltere|dumbbell|poulie|cable|machine/.test(n);
const isDip = n => /\bdips?\b/.test(n) && !/machine|assist/.test(n);
const isCurlBB = n => /curl/.test(n) && /barre|barbell|ez/.test(n) && !/poignet|wrist|jambe|leg/.test(n);
const MR_STD = [[isBench, ['pectorals'], 1.75], [isSquat, ['quads', 'glutes'], 2.25], [isDead, ['hamstrings', 'spine', 'glutes'], 2.5], [isOHP, ['delts'], 1.1],
  [isRowBB, ['upper back', 'lats'], 1.5], [isPullUp, ['lats', 'biceps'], 1.8, 1], [isDip, ['triceps'], 1.9, 1], [isCurlBB, ['biceps'], .75], [n => /hip thrust/.test(n), ['glutes'], 2.5]];
const myBW = () => { const L = (S.body || []).filter(b => b.w != null && +b.w > 0).sort((a, b) => a.d.localeCompare(b.d)).pop(); return L ? +L.w : (+S.settings.bwDefault || 0); };
const MR_TH = [[85, 'S'], [70, 'A'], [55, 'B'], [40, 'C'], [22, 'D'], [0.01, 'E']];
function muscleRanks() {
  const now = Date.now(), D = 864e5, bw = myBW();
  const {out} = volumeBy(new Date(now - 56 * D), new Date(now + D));
  const str = {}, strEx = {};
  if (bw > 0) S.history.forEach(x => { if (+new Date(x.date) < now - 183 * D) return; x.exercises.forEach(e => { const nn = norm(e.name); const st = MR_STD.find(r => r[0](nn)); if (!st) return;
    work(e.sets).forEach(s => { if (s.u === 's' || s.u === 'c' || !(+s.r > 0)) return; const load = st[3] ? bw + (+s.w || 0) : +s.w || 0; if (!(load > 0)) return; const v = e1rm(load, s.r) / bw / st[2] * 100;
      st[1].forEach(m => { if (v > (str[m] || 0)) { str[m] = v; strEx[m] = {name: e.name, r: e1rm(load, s.r) / bw}; } }); }); }); });
  const res = {};
  MR_MUS.forEach(m => {
    const wk = (out[m] || 0) / 8, tgt = MR_SMALL[m] || 12, vol = Math.min(100, wk / tgt * 100);
    const sc = str[m] != null ? Math.min(100, str[m]) : null;
    const score = sc != null ? (vol * .5 + sc * .5) : vol;
    const rk = (MR_TH.find(t => score >= t[0]) || [0, null])[1];
    res[m] = {m, wk, tgt, vol, str: sc, ex: strEx[m], score, rk};
  });
  return {res, bw};
}
let mrSel = null;

let medFilter = 'all';
/* Mode jeu (XP, niveaux, rangs, quêtes, donjons, boss, classes, ombres) : au choix. Tout continue de se calculer en arrière-plan. */
const GAME = () => S.settings.game !== false;
/* Pagination simple : 6 éléments par page */
const PGS = {}, PG_N = 6;
const pgSlice = (key, arr) => { const np = Math.max(1, Math.ceil(arr.length / PG_N)); PGS[key] = Math.max(0, Math.min(PGS[key] || 0, np - 1)); return arr.slice(PGS[key] * PG_N, PGS[key] * PG_N + PG_N); };
const pgBar = (key, n) => { const np = Math.ceil(n / PG_N); if (np < 2) return ''; const p = PGS[key] || 0; return `<div class="pgbar"><button class="btn sm" data-act="pg" data-k="${key}" data-d="-1" ${p ? '' : 'disabled'}>‹</button><span class="small muted">${p + 1} / ${np}</span><button class="btn sm" data-act="pg" data-k="${key}" data-d="1" ${p < np - 1 ? '' : 'disabled'}>›</button></div>`; };
/* Glisser à gauche / à droite pour changer de page (armurerie, médailles) */
(function () {
  let x0 = 0, y0 = 0, t0 = null, ok = false;
  const hScroller = el => { for (let n = el; n && n !== document.body; n = n.parentElement) { if (n.scrollWidth > n.clientWidth + 4) { const o = getComputedStyle(n).overflowX; if (o === 'auto' || o === 'scroll') return true; } } return false; };
  document.addEventListener('touchstart', e => { if (e.touches.length !== 1) { ok = false; return; } const t = e.touches[0]; x0 = t.clientX; y0 = t.clientY; t0 = e.target; ok = !hScroller(t0); }, {passive: true});
  document.addEventListener('touchend', e => {
    if (!ok || !t0 || !e.changedTouches.length) return; ok = false;
    const t = e.changedTouches[0], dx = t.clientX - x0, dy = t.clientY - y0; if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    for (let n = t0; n && n !== document.body; n = n.parentElement) {
      const bar = n.querySelector && n.querySelector('.pgbar'); if (!bar) continue;
      const b = bar.querySelectorAll('button')[dx < 0 ? 1 : 0]; if (b && !b.disabled) b.click(); return;
    }
  }, {passive: true});
})();
function vMedals() {
  const me = medalsEarned(), {got: got0, st, defs: defs0} = me, hu = hunter(me);
  const defs = GAME() ? defs0 : defs0.filter(d => d.cat !== 'sys'), got = GAME() ? got0 : Object.fromEntries(Object.entries(got0).filter(([k]) => defs.some(d => d.id === k)));
  const n = Object.keys(got).length;
  const fmtN = v => Math.round(v).toLocaleString(LOC());
  const card = d => { const ok = got[d.id], cur = Math.min(st[d.g] || 0, d.v);
    return `<div class="card medal ${ok ? 'ok' : ''}" style="--rc:${RKC[d.rk]}">${rkBadge(d.rk)}<div class="mic2">${d.ic}</div><b class="small">${esc(d.t)}</b>${d.s ? `<div class="small muted msub">${esc(d.s)}</div>` : ''}<div class="small muted">${ok ? dateFr(ok) + ' ' + new Date(ok).getFullYear() : `${fmtN(cur)} / ${fmtN(d.v)}`}</div>${ok ? '' : `<div class="goal" style="margin-top:6px"><div style="width:${Math.round(cur / d.v * 100)}%"></div></div>`}</div>`; };
  const list = defs.filter(d => medFilter === 'all' || (medFilter === 'ok' ? got[d.id] : !got[d.id]));
  const pct = Math.min(100, Math.round(hu.cur / hu.need * 100));
  return `${true ? `<div class="card"><div class="row between" style="align-items:center"><div><span class="muted small">${T('Médailles gagnées', 'Medals earned')}</span><br><b style="font-size:22px">${n}</b> <span class="muted">/ ${defs.length}</span></div></div></div>` : ''}
    <div class="seg" style="margin:14px 0 4px"><button class="${medFilter === 'all' ? 'on' : ''}" data-act="med-f" data-f="all">${T('Toutes', 'All')}</button><button class="${medFilter === 'ok' ? 'on' : ''}" data-act="med-f" data-f="ok">${T('Gagnées', 'Earned')} (${n})</button><button class="${medFilter === 'todo' ? 'on' : ''}" data-act="med-f" data-f="todo">${T('À débloquer', 'Locked')} (${defs.length - n})</button></div>
    ${MCATS.filter(([c]) => GAME() || c !== 'sys').map(([c, nmC]) => { const L = list.filter(d => d.cat === c); if (!L.length) return ''; const gotC = defs.filter(d => d.cat === c && got[d.id]).length, totC = defs.filter(d => d.cat === c).length;
      const op = (S.settings.medOpen || {})[c]; return `<details class="mcatd" data-c="${c}"${op ? ' open' : ''}><summary class="mcat"><span>${T(nmC[0], nmC[1])}</span> <span class="muted small">${gotC} / ${totC}</span><span class="mbar"><i style="width:${Math.round(gotC / totC * 100)}%"></i></span></summary><div class="grid2" style="margin-top:10px">${pgSlice('med:' + c, L).map(card).join('')}</div>${pgBar('med:' + c, L.length)}</details>`; }).join('')}`;
}

