/* Garde du Refuge : le moment de la fusion (31 déc. 2026). Avant, une fusion et une invocation faisaient le même nuage blanc : rien ne disait « il est plus fort ».
   Trois temps : l'un glisse dans l'autre (VOL), éclair en étoile et anneau de la couleur du rang, puis le nouveau jaillit plus gros que nature (saut). Au rang 4 et plus : des rayons ; au rang 5 et plus : un deuxième anneau.
   pose(cx, F, now, P, z, C, im) dessine une fusion ; rend false quand elle est finie. F = {a, b, k, rk, t, vol} ; P(i) = centre de la case i. */
const GardeFusion = (() => {
  const VOL = 130, FIN = 560, D = '#17112e';
  const out = k => 1 - Math.pow(1 - k, 3), cap = k => Math.max(0, Math.min(1, k));
  function branches(cx, n, r, c, w) { cx.beginPath(); for (let i = 0; i < n * 2; i++) { const a = i * Math.PI / n, q = i % 2 ? r * c : r; cx.lineTo(Math.cos(a) * q, Math.sin(a) * q); } cx.closePath(); if (w) { cx.lineWidth = w; cx.stroke(); } cx.fill(); }
  /* taille du nouveau, q en secondes depuis l'éclair : 0,4 puis 1,24 puis 1 */
  function saut(q) { if (q <= 0) return 0; if (q > 0.34) return 1; const k = q / 0.34, s = 2.9; return 0.4 + 0.6 * (1 + (s + 1) * Math.pow(k - 1, 3) + s * Math.pow(k - 1, 2)); }
  function pose(cx, F, now, P, z, C, im) {
    const vol = F.vol ? VOL : 0, q = now - F.t - vol, b = P(F.b); if (q > FIN) return false;
    if (q < 0) { const a = P(F.a), k = cap(1 + q / vol), e = k * k, x = a.x + (b.x - a.x) * e, y = a.y + (b.y - a.y) * e - Math.sin(k * Math.PI) * z * 0.2, s = z * (1.05 - 0.35 * e); if (im) { cx.save(); cx.translate(x, y); cx.scale(1 - 0.15 * e, 1 + 0.15 * e); cx.drawImage(im, -s / 2, -s / 2, s, s); cx.restore(); } return true; }
    const haut = F.rk >= 4, g = 1 + 0.07 * (F.rk - 2); cx.save(); cx.translate(b.x, b.y); cx.lineJoin = 'round';
    if (haut && q < 480) { const k = q / 480; cx.save(); cx.rotate(q / 900); cx.globalAlpha = 0.55 * (1 - k); cx.fillStyle = C; for (let i = 0; i < 8; i++) { cx.rotate(Math.PI / 4); cx.beginPath(); cx.moveTo(0, 0); const r = z * (0.7 + 0.75 * out(k)); cx.lineTo(r, -r * 0.13); cx.lineTo(r, r * 0.13); cx.fill(); } cx.restore(); }
    const anneau = (d, r1, w) => { const k = (q - d) / 300; if (k <= 0 || k >= 1) return; const r = z * (0.3 + (r1 - 0.3) * out(k)), l = z * w * (1 - k) + 1; cx.globalAlpha = 1 - k * k; cx.strokeStyle = D; cx.lineWidth = l + 3.5; cx.beginPath(); cx.arc(0, 0, r, 0, 7); cx.stroke(); cx.strokeStyle = C; cx.lineWidth = l; cx.stroke(); cx.strokeStyle = '#fff'; cx.lineWidth = l * 0.3; cx.stroke(); };
    anneau(0, 0.86 * g, 0.15); if (F.rk >= 5) anneau(110, 1.35 * g, 0.12);
    if (q < 190) { const k = q / 190; cx.save(); cx.rotate(0.2 + k * 0.5); cx.globalAlpha = k < 0.55 ? 1 : (1 - k) / 0.45; cx.strokeStyle = C; cx.fillStyle = '#fff9d6'; branches(cx, 8, z * 0.88 * g * (0.45 + 0.55 * out(k)), 0.55, z * 0.09); cx.restore(); }
    const n = haut ? 12 : 8, k = cap(q / 460); for (let i = 0; i < n; i++) { const a = i * 6.283 / n + F.b * 0.7, r = z * (0.3 + (i % 2 ? 0.82 : 0.58) * out(k) * g), s = z * (i % 2 ? 0.1 : 0.075) * (k < 0.5 ? 1 : 2 * (1 - k)); if (s < 0.5) continue; cx.save(); cx.globalAlpha = 1; cx.translate(Math.cos(a) * r, Math.sin(a) * r + k * k * z * 0.22); cx.rotate(a + k * 3); cx.strokeStyle = D; cx.fillStyle = i % 2 ? '#ffe06a' : C; branches(cx, 4, s * 1.5, 0.42, 3); cx.restore(); }
    cx.restore(); return true;
  }
  return {pose, saut, VOL, FIN};
})();
if (typeof module !== 'undefined') module.exports = GardeFusion;
