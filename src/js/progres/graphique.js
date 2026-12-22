/* ===================== Graphique ===================== */
function drawChart(pts, proj = []) {
  const c = $('#chart'); if (!c || !pts.length) return;
  const n0 = pts.length; if (proj.length) pts = pts.concat(proj);
  const dpr = window.devicePixelRatio || 1, W = c.clientWidth, H = c.clientHeight;
  c.width = W * dpr; c.height = H * dpr;
  const g = c.getContext('2d'); g.scale(dpr, dpr);
  const css = getComputedStyle(document.documentElement);
  const accent = css.getPropertyValue('--accent').trim(), line = css.getPropertyValue('--line').trim(), muted = css.getPropertyValue('--muted').trim();
  const pad = {l: 42, r: 12, t: 12, b: 24};
  const vals = pts.map(p => p.v);
  let mn = Math.min(...vals), mx = Math.max(...vals);
  if (mn === mx) { mn -= 5; mx += 5; }
  const span = mx - mn; mn -= span * .1; mx += span * .1;
  const ts = pts.map(p => +new Date(p.d)), t0 = ts[0], t1 = ts[ts.length - 1], timeX = proj.length && t1 > t0;
  const x = i => pad.l + (pts.length === 1 ? (W - pad.l - pad.r) / 2 : timeX ? (ts[i] - t0) / (t1 - t0) * (W - pad.l - pad.r) : i * (W - pad.l - pad.r) / (pts.length - 1));
  const y = v => pad.t + (1 - (v - mn) / (mx - mn)) * (H - pad.t - pad.b);
  g.strokeStyle = line; g.fillStyle = muted; g.font = '11px sans-serif'; g.lineWidth = 1;
  for (let i = 0; i <= 3; i++) {
    const v = mn + (mx - mn) * i / 3, yy = y(v);
    g.beginPath(); g.moveTo(pad.l, yy); g.lineTo(W - pad.r, yy); g.stroke();
    g.fillText(Math.abs(mx - mn) >= 30 ? Math.round(v).toLocaleString(LOC()) : dec1(v), 4, yy + 4);
  }
  g.textAlign = 'left'; g.fillText(dateFr(pts[0].d), pad.l, H - 6);
  if (pts.length > 1) { g.textAlign = 'right'; g.fillText(dateFr(pts[pts.length - 1].d), W - pad.r, H - 6); }
  // courbe lissée + dégradé dessous + records en or, dessinée de gauche à droite
  const PP = pts.map((p, i) => [x(i), y(p.v)]), P = PP.slice(0, n0);
  const path = () => { g.beginPath(); g.moveTo(P[0][0], P[0][1]); for (let i = 1; i < P.length; i++) { const [x0, y0] = P[i - 1], [x1, y1] = P[i], mx2 = (x0 + x1) / 2; g.bezierCurveTo(mx2, y0, mx2, y1, x1, y1); } };
  let best = -Infinity; const pr = pts.slice(0, n0).map(p => { const b = p.v > best; if (b) best = p.v; return b; });
  const snap = g.getImageData(0, 0, c.width, c.height);
  const paint = k => {
    g.putImageData(snap, 0, 0); g.save(); g.beginPath(); g.rect(0, 0, pad.l + (W - pad.l) * k + 2, H); g.clip();
    if (P.length > 1) {
      const gr = g.createLinearGradient(0, pad.t, 0, H - pad.b); gr.addColorStop(0, accent.length === 7 ? accent + '55' : accent); gr.addColorStop(1, accent.length === 7 ? accent + '00' : 'transparent');
      path(); g.lineTo(P[P.length - 1][0], H - pad.b); g.lineTo(P[0][0], H - pad.b); g.closePath(); g.fillStyle = gr; g.fill();
      g.strokeStyle = accent; g.lineWidth = 2.5; g.lineJoin = 'round'; g.lineCap = 'round'; path(); g.stroke();
    }
    P.forEach(([px, py], i) => { if (pr[i] && i > 0) { g.beginPath(); g.arc(px, py, 6, 0, 7); g.fillStyle = 'rgba(245,197,66,.25)'; g.fill(); g.beginPath(); g.arc(px, py, 4, 0, 7); g.fillStyle = '#f5c542'; g.fill(); } else { g.beginPath(); g.arc(px, py, 3, 0, 7); g.fillStyle = accent; g.fill(); } });
    if (PP.length > n0) { const [ax, ay] = PP[n0 - 1], [bx, by] = PP[n0]; g.setLineDash([5, 5]); g.strokeStyle = accent; g.globalAlpha = .7; g.lineWidth = 2; g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
      g.beginPath(); g.arc(bx, by, 4, 0, 7); g.strokeStyle = accent; g.lineWidth = 2; g.stroke(); g.fillStyle = accent; g.font = 'bold 11px sans-serif'; g.textAlign = 'right'; g.fillText(Math.round(pts[n0].v).toLocaleString(LOC()), bx - 6, by - 8); }
    g.restore();
  };
  if (!ANIM || matchMedia('(prefers-reduced-motion: reduce)').matches || P.length < 2) { paint(1); return; }
  const a0 = performance.now(); (function f(t) { const k = Math.min(1, (t - a0) / 650); paint(1 - Math.pow(1 - k, 3)); if (k < 1) requestAnimationFrame(f); })(a0);
}

