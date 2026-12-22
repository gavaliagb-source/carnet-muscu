/* ---------- Profil ---------- */
let pfMetric = (() => { try { return JSON.parse(localStorage.getItem('cm-pfm')) || 'act'; } catch (e) { return 'act'; } })(), pfWeeks = 12, pfSel = null;
function weekly(n) {
  const ws = weekStart(new Date()), out = [];
  for (let i = n - 1; i >= 0; i--) { const s = new Date(ws); s.setDate(s.getDate() - 7 * i); const e = new Date(s); e.setDate(e.getDate() + 7); out.push({s, e, dur: 0, vol: 0, reps: 0, n: 0}); }
  S.history.forEach(h => { const t = new Date(h.date); const b = out.find(x => t >= x.s && t < x.e); if (!b) return; b.n++; b.dur += (+h.duration || 0) / 60; b.vol += sessVol(h); b.reps += sessReps(h); });
  return out;
}
function niceMax(m) { const p = Math.pow(10, Math.floor(Math.log10(m))); for (const k of [1, 1.5, 2, 3, 4, 5, 6, 8, 10]) if (k * p >= m) return k * p; return 10 * p; }
function barsSVG(vals, labels, fmt, tips, sel) {
  const H = 170, pb = 22, pt = 10, n = vals.length;
  const top = niceMax(Math.max(1, ...vals));
  const bw = Math.max(30, 290 / n), W = Math.round(n * bw + 22);
  let ax = '', g = '';
  for (let i = 0; i <= 3; i++) {
    const v = top * i / 3, y = (pt + (H - pt - pb) * (1 - i / 3)).toFixed(1);
    ax += `<text x="36" y="${+y + 4}" text-anchor="end" style="fill:var(--muted);font-size:10px">${fmt(v)}</text>`;
    g += `<line x1="0" x2="${W}" y1="${y}" y2="${y}" style="stroke:var(--line)"/>`;
  }
  vals.forEach((v, i) => {
    const bh = (H - pt - pb) * v / top, x = 4 + i * bw, cx = x + bw / 2;
    g += `<g data-act="bar" data-i="${i}" style="cursor:pointer"><rect x="${x.toFixed(1)}" y="0" width="${bw.toFixed(1)}" height="${H}" fill="transparent"/>` +
      `<rect x="${(x + bw * 0.16).toFixed(1)}" y="${(H - pb - bh).toFixed(1)}" width="${(bw * 0.68).toFixed(1)}" height="${Math.max(0, bh).toFixed(1)}" rx="4" class="bar" style="fill:url(#bgr);opacity:${sel == null || sel === i ? 1 : 0.45};animation-delay:${(i * 0.015).toFixed(3)}s"/></g>`;
    if (labels[i]) {
      const last = i === n - 1, anc = last ? 'end' : 'middle', lx = last ? x + bw + 14 : cx;
      g += `<text x="${lx.toFixed(1)}" y="${H - 6}" text-anchor="${anc}" style="fill:var(--muted);font-size:10px;pointer-events:none">${labels[i]}</text>`;
    }
  });
  return `<div class="chartw"><svg width="40" height="${H}" class="yax">${ax}</svg><div class="chs" id="chs"><svg width="${W}" height="${H}" role="img" aria-label="${T('Graphique hebdomadaire', 'Weekly chart')}" class="bars${ANIM ? ' anim' : ''}"><defs><linearGradient id="bgr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--accent)"/><stop offset="1" stop-color="var(--accent)" stop-opacity=".45"/></linearGradient></defs>${g}</svg></div></div>`;
}
function allWeeks() {
  if (!S.history.length) return 12;
  const f = weekStart(new Date(Math.min(...S.history.map(x => +new Date(x.date))))), n = weekStart(new Date());
  return Math.round((n - f) / (7 * 864e5)) + 1;
}
/* ---------- Anneaux de la semaine (séances, volume, cardio) ---------- */
/* ---------- Grille d'activité de l'année ---------- */
function actGrid(inner) { const k = 'ag' + (inner ? 1 : 0) + LOC() + dkey(new Date()); return PC[k] || (PC[k] = actGrid0(inner)); }
function actGrid0(inner) {
  if (!S.history.length) return '';
  const vol = {}; S.history.forEach(h => { const k = dkey(new Date(h.date)); vol[k] = (vol[k] || 0) + Math.max(1, sessVol(h)); });
  const vals = Object.values(vol).sort((a, b) => a - b), q = f => vals[Math.min(vals.length - 1, Math.floor(vals.length * f))];
  const lv = v => !v ? 0 : v <= q(.25) ? 1 : v <= q(.5) ? 2 : v <= q(.8) ? 3 : 4;
  const end = new Date(); end.setHours(0, 0, 0, 0); const st = new Date(end); st.setDate(st.getDate() - 7 * 25 - ((end.getDay() + 6) % 7));
  let cols = '', d = new Date(st), days = 0, act = 0, mLab = '', lastM = -1, ci = 0, lastL = -9;
  while (d <= end) {
    let c = '';
    for (let i = 0; i < 7; i++) { const k = dkey(d), fut = d > end; if (!fut) { days++; if (vol[k]) act++; } c += `<i class="ag${fut ? ' fut' : ' l' + lv(vol[k])}"${fut ? '' : ` data-act="ag-day" data-k="${k}"`}></i>`; d.setDate(d.getDate() + 1); }
    const m = new Date(d - 7 * 864e5).getMonth(); if (m !== lastM) { if (ci - lastL >= 3) { lastL = ci; mLab += `<span style="grid-column:${ci + 1}">${new Date(2026, m, 1).toLocaleDateString(LOC(), {month: 'short'}).replace('.', '')}</span>`; } lastM = m; }
    cols += `<div class="agc">${c}</div>`; ci++;
  }
  return `${inner ? '<div>' : '<div class="card">'}<div class="row between"><b>${T('Mon activité', 'My activity')}${ib(T('Mon activité', 'My activity'), T('Chaque carré = 1 jour, chaque colonne = 1 semaine. Plus la couleur est vive, plus tu as soulevé ce jour-là. Touche un carré pour voir le détail.', 'Each square = 1 day, each column = 1 week. The brighter the color, the more you lifted that day. Tap a square for details.'))}</b><span class="muted small">${act} ${T('jours actifs', 'active days')} · 6 ${T('mois', 'months')}</span></div>
    <div class="agw"><div class="agm" style="grid-template-columns:repeat(${ci + 1},1fr)"><span></span>${mLab.replace(/grid-column:(\d+)/g, (m, n) => 'grid-column:' + (+n + 1))}</div><div class="agg"><div class="agc agl">${wdl().map((x, i) => `<i class="ag agd">${i % 2 === 0 ? x : ''}</i>`).join('')}</div>${cols}</div></div>
    <div class="row small muted" style="justify-content:flex-end;gap:4px;margin-top:6px">${T('Léger', 'Light')} <i class="ag l1"></i><i class="ag l2"></i><i class="ag l3"></i><i class="ag l4"></i> ${T('Intense', 'Hard')}</div></div>`;
}
