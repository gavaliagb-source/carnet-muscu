/* ---------- La Garde du Refuge : la vedette du groupe (31 déc. 2026, essai) ----------
   Une unité frappe, les quatre autres l'aident. Règles : VD, starAt, feed dans garde-engine.js. Ici, seulement ce qu'on voit :
   socle : la jauge de flamme autour de la case, derrière le familier. flammes : le brasier, dessiné par la carte graphique. devant : couronne et mot « Prêt ». aide : ce que vaut une fusion sur chaque case, pendant qu'on tient un familier. */
const GardeVedette = (() => {
  const C = '#48c8ff', D = '#0f3aa8';
  /* couronne : l'icône Lucide « crown » */
  const COUR = typeof Path2D === 'function' ? new Path2D('M11.562 3.266a.5.5 0 0 1 .876 0L15.39 8.87a1 1 0 0 0 1.516.294L21.183 5.5a.5.5 0 0 1 .798.519l-2.834 10.246a1 1 0 0 1-.956.734H5.81a1 1 0 0 1-.957-.734L2.02 6.02a.5.5 0 0 1 .798-.519l4.276 3.664a1 1 0 0 0 1.516-.294z') : null;
  const arc = (cx, x, y, r, a, b) => { cx.beginPath(); cx.arc(x, y, r, a, b); cx.stroke(); };
  function socle(cx, x, y, z, st, max, now) {
    const r = z * 0.47, n = max, on = st.br > 0, plein = !on && st.fl >= n, pu = 0.5 + 0.5 * Math.sin(now / (plein ? 130 : 420)); cx.save(); cx.lineCap = 'butt';
    if (plein || on) { const g = GardeMap.glow(on ? C : '#ffd45e'), w = z * (1.75 + 0.15 * pu); cx.globalAlpha = 0.75 + 0.25 * pu; cx.drawImage(g, x - w / 2, y - w / 2, w, w); cx.globalAlpha = 1; }
    cx.strokeStyle = '#120c33'; cx.lineWidth = z * 0.15; arc(cx, x, y, r, 0, 6.3);
    if (on) { const k = Math.max(0, st.br / Garde.VD.T); cx.strokeStyle = '#e8fbff'; cx.lineWidth = z * 0.09; arc(cx, x, y, r, -Math.PI / 2, -Math.PI / 2 + 6.283 * k); cx.restore(); return; }
    for (let j = 0; j < n; j++) { const a = -Math.PI / 2 + j * 6.283 / n + 0.05, b = a + 6.283 / n - 0.1; cx.strokeStyle = j < st.fl ? (plein ? (pu > 0.5 ? '#fff3b8' : '#ffc93e') : C) : '#3b3568'; cx.lineWidth = z * 0.09; arc(cx, x, y, r, a, b); }
    cx.restore();
  }
  function flammes(x, y, z, now, petit) {
    if (!GardeGL.ok()) return; const t = now / 1000, w = petit ? 0.7 : 1;
[[-0.46, 0.85, 0], [0.46, 0.85, 0.4], [-0.33, 0.62, 0.7], [0.33, 0.62, 0.2]].forEach(([dx, h, s]) => { const v = 1 + 0.14 * Math.sin(t * 9 + s * 20); GardeGL.q({t: 'comete', x: x + dx * z, y: y - z * h * 0.42 * v, w: z * h * v * w, h: z * 0.3 * w, r: Math.PI / 2 - dx * 0.5, c: C, d: D, s, k: 0.2, a: 0.95}); });   /* sur les côtés : son visage reste libre */
  }
  function devant(cx, x, y, z, st, max, now, mot) {
    const k0 = z * 0.4 / 24, b = Math.sin(now / 380) * z * 0.02; if (!mot && COUR) { cx.save(); cx.translate(x - 12 * k0, y - z * 0.84 + b); cx.scale(k0, k0); cx.lineJoin = 'round'; cx.strokeStyle = '#1a1140'; cx.lineWidth = 5; cx.stroke(COUR); cx.fillStyle = '#ffce3a'; cx.fill(COUR); cx.fillStyle = 'rgba(255,255,255,.45)'; cx.fillRect(7, 12, 10, 1.6); cx.restore(); }
    if (mot) { cx.save(); cx.font = '400 ' + Math.round(z * 0.25) + 'px Lilita,system-ui,sans-serif'; cx.textAlign = 'center'; cx.lineJoin = 'round'; cx.lineWidth = z * 0.09; cx.strokeStyle = '#1a1140'; const k = 1 + 0.06 * Math.sin(now / 130); cx.translate(x, y - z * 0.86); cx.scale(k, k); cx.strokeText(mot, 0, 0); cx.fillStyle = '#ffe27a'; cx.fillText(mot, 0, 0); cx.restore(); }
  }
  /* pastille au coin d'une case : ce que la fusion y ferait à la flamme */
  function aide(cx, x, y, z, tx, bon) { cx.save(); cx.font = '400 ' + Math.max(11, Math.round(z * 0.25)) + 'px Lilita,system-ui,sans-serif'; cx.textAlign = 'center'; const w = cx.measureText(tx).width + z * 0.2, h = z * 0.32; cx.fillStyle = bon ? '#1c7ed0' : '#a33a4c'; cx.strokeStyle = '#120c33'; cx.lineWidth = 2; cx.beginPath(); if (cx.roundRect) cx.roundRect(x - w / 2, y - h / 2, w, h, h / 2); else cx.rect(x - w / 2, y - h / 2, w, h); cx.fill(); cx.stroke(); cx.fillStyle = '#fff'; cx.fillText(tx, x, y + z * 0.085); cx.restore(); }
  /* coup du brasier : un éclat bien plus gros */
  let dernier = 0; function coup(p, z, fx) { const n = performance.now(); if (n - dernier < 180) return; dernier = n; if (GardeGL.ok()) { fx.gl({t: 'impact', f: 0, x: p.x, y: p.y, w: z * 1.5, h: z * 1.5, c: C, d: D, s: (n % 10) / 10}, 0.32); fx.gl({t: 'souffle', x: p.x, y: p.y, w: z * 1.7, h: z * 1.7, c: C, d: D, s: (n % 7) / 7}, 0.36); } else fx.ring(p.x, p.y, z * 1.3, C, 6); fx.shake(3); }
  return {socle, flammes, devant, aide, coup, C, D};
})();
