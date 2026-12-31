/* Garde du Refuge : les deux dalles du plateau (31 déc. 2026). Règle : garde-engine.js, dalles(). Rouge « flamme » : 2 fois plus fort. Bleue « éclair » : 2 fois plus vite. Une fusion qui arrive sur l'une ou l'autre garde l'espèce.
   sol : la dalle dans la pierre, sous le familier. coin : l'icône au coin quand quelqu'un est dessus. vol : elles filent de l'ancienne case à la nouvelle au début d'une vague. Icônes Lucide « flame » et « zap ». */
const GardeDalles = (() => {
  const P2 = typeof Path2D === 'function' ? {f: new Path2D('M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z'), v: new Path2D('M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z')} : null, C = {f: ['#ff7a3a', '#a32410', '#ffd9a8'], v: ['#3fb8ff', '#0f4aa8', '#d6f3ff']}, D = '#17112e';
  const rond = (cx, x, y, w, h, r) => { cx.beginPath(); if (cx.roundRect) cx.roundRect(x, y, w, h, r); else cx.rect(x, y, w, h); };
  function icone(cx, k, x, y, z, plein) { if (!P2) return; const s = z / 24; cx.save(); cx.translate(x - 12 * s, y - 12 * s); cx.scale(s, s); cx.lineJoin = cx.lineCap = 'round'; cx.strokeStyle = D; cx.lineWidth = 5.5; cx.stroke(P2[k]); cx.fillStyle = plein || C[k][2]; cx.fill(P2[k]); cx.restore(); }
  function sol(cx, k, x, y, w, h, now, pris) {
    const c = C[k], p = 0.5 + 0.5 * Math.sin(now / 420 + (k === 'v' ? 2 : 0)), W = w - 5, H = h - 5; cx.save();
    const q = GardeMap.glow(c[0]), g = w * (1.75 + 0.12 * p); cx.globalAlpha = 0.6 + 0.25 * p; cx.drawImage(q, x - g / 2, y - g / 2, g, g); cx.globalAlpha = 1;
    cx.fillStyle = D; rond(cx, x - W / 2 - 1, y - H / 2 - 1, W + 2, H + 2, w * 0.16); cx.fill(); const d = cx.createLinearGradient(0, y - H / 2, 0, y + H / 2); d.addColorStop(0, c[0]); d.addColorStop(1, c[1]); cx.fillStyle = d; rond(cx, x - W / 2 + 1.5, y - H / 2 + 1.5, W - 3, H - 3, w * 0.13); cx.fill();
    cx.strokeStyle = 'rgba(255,255,255,' + (0.35 + 0.4 * p) + ')'; cx.lineWidth = 2; rond(cx, x - W / 2 + 4, y - H / 2 + 4, W - 8, H - 8, w * 0.1); cx.stroke();
    if (!pris) icone(cx, k, x, y, w * (0.6 + 0.04 * p)); cx.restore();
  }
  function coin(cx, k, x, y, w, h, seul) { const r = w * 0.155, X = x - w / 2 + r + 2, Y = y - h / 2 + r + 1; cx.save(); cx.fillStyle = D; cx.beginPath(); cx.arc(X, Y, r + 2, 0, 7); cx.fill(); cx.fillStyle = C[k][0]; cx.beginPath(); cx.arc(X, Y, r, 0, 7); cx.fill(); icone(cx, k, X, Y, r * 1.45, '#fff'); if (seul) { cx.restore(); return; } cx.font = '400 ' + (w * 0.24).toFixed(1) + 'px Lilita,system-ui,sans-serif'; cx.textAlign = 'left'; cx.lineJoin = 'round'; cx.lineWidth = w * 0.09; cx.strokeStyle = D; cx.strokeText('×2', X + r + 2, Y + w * 0.085); cx.fillStyle = C[k][2]; cx.fillText('×2', X + r + 2, Y + w * 0.085); cx.restore(); }
  /* t : 0 à 1 */
  function vol(cx, k, a, b, t, w) { const e = t * t * (3 - 2 * t), x = a.x + (b.x - a.x) * e, y = a.y + (b.y - a.y) * e - Math.sin(t * Math.PI) * w * 0.9, z = w * (0.7 + 0.35 * Math.sin(t * Math.PI)); cx.save(); const q = GardeMap.glow(C[k][0]); cx.drawImage(q, x - z, y - z, z * 2, z * 2); icone(cx, k, x, y, z); cx.restore(); }
  return {sol, coin, vol, C};
})();
