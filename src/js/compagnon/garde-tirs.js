/* ---------- La Garde du Refuge : la façon d'attaquer de chaque familier (30 déc. 2026, demande du propriétaire : « chacun attaque de façon différente… on voit les marteaux qui volent ») ----------
   Trois temps : l'élan (move : le corps se prépare et frappe), le vol (fly : un vrai objet peint, assets/garde/tirs/<espèce>.webp), l'impact (hit : ce que ça fait sur le monstre).
   T[espèce] = {v: façon de voler, z: grosseur (part d'une case), d: durée du vol en secondes, m: geste du corps, h: impact, o: angle du dessin (radians) quand il doit pointer vers sa cible}
   v : tourne (objet qui tournoie), file (comète qui pointe vers sa cible), fouet (filament qui part du familier), chute (tombe du ciel sur la cible).
   Une espèce absente d'ici garde l'ancien tir (drawShot, garde-ui.js). Rien ici ne touche au moteur : les dégâts sont déjà comptés, le monstre battu attend juste que le coup arrive (ghosts, garde-ui.js). */
const GardeTirs = (() => {
  const T = {
    panda: {v: 'tourne', z: 0.46, d: 0.36, m: 'saut', h: 'etoiles', w: 9, arc: 0.35},
    renard: {v: 'file', z: 0.62, d: 0.3, m: 'souffle', h: 'feu', o: 0},
    rhino: {v: 'tourne', z: 0.66, d: 0.42, m: 'frappe', h: 'choc', w: 15, arc: 0.75},
    globelin: {v: 'chute', z: 0.56, d: 0.38, m: 'souffle', h: 'glace', o: Math.PI},
    fantome: {v: 'fouet', z: 0, d: 0.34, m: 'fouet', h: 'braise'},
    panthere: {v: 'tourne', z: 0.52, d: 0.44, m: 'lance', h: 'venin', w: 8, arc: 1}
  };
  /* le geste : q = temps depuis le coup, de 0 à 1 ; rend {x, y : déplacement en part de case vers la cible, r : rotation, sx, sy : étirement} */
  const out = (a, b, q) => q <= a ? 0 : q >= b ? 1 : 1 - Math.pow(1 - (q - a) / (b - a), 3);
  function move(m, q) {
    const back = out(0, 0.22, q) * (1 - out(0.22, 0.42, q)), go = out(0.22, 0.42, q) * (1 - out(0.5, 1, q));
    if (m === 'frappe') return {x: go * 0.12 - back * 0.08, y: -back * 0.06, r: go * 0.42 - back * 0.4, sx: 1 + go * 0.06, sy: 1 - go * 0.08};
    if (m === 'saut') return {x: 0, y: -Math.sin(Math.min(1, q * 1.25) * Math.PI) * 0.2, r: 0, sx: 1 + back * 0.12 - go * 0.05, sy: 1 - back * 0.16 + go * 0.1};
    if (m === 'souffle') return {x: -go * 0.05, y: 0, r: -back * 0.1 + go * 0.12, sx: 1 + back * 0.17 - go * 0.1, sy: 1 + back * 0.08 - go * 0.04};
    if (m === 'fouet') return {x: go * 0.08, y: -go * 0.08, r: Math.sin(q * Math.PI * 2) * 0.16 * (1 - q), sx: 1 - go * 0.12, sy: 1 + go * 0.15};
    return {x: go * 0.14 - back * 0.05, y: 0, r: go * 0.12, sx: 1, sy: 1};
  }
  /* où est l'objet : k de 0 à 1 */
  function at(t, s, p, k, c) {
    if (t.v === 'chute') return {x: p.x + (s.sd || 0) * c * 0.3 * (1 - k), y: p.y - c * 1.7 * (1 - k * k)};
    return {x: s.x + (p.x - s.x) * k, y: s.y + (p.y - s.y) * k - Math.sin(k * Math.PI) * c * (t.arc || 0)};
  }
  /* Le vol. cx : dessin, s : le tir, p : la cible {x, y}, k : 0 à 1, c : une case en pixels, im : l'image, col : sa couleur */
  function fly(cx, s, p, k, c, im, col) {
    const t = T[s.k], a = at(t, s, p, k, c), z = c * t.z * (s.cr ? 1.35 : 1);
    if (t.v === 'fouet') return whip(cx, s, p, k, c, col);
    if (t.v === 'chute') { cx.globalAlpha = 0.35 * k; cx.fillStyle = '#14112f'; cx.beginPath(); cx.ellipse(p.x, p.y + c * 0.2, c * 0.24 * k, c * 0.09 * k, 0, 0, 7); cx.fill(); cx.globalAlpha = 1; }
    /* la traînée : l'objet laisse des reflets de lui-même */
    const b = at(t, s, p, Math.max(0, k - 0.04), c), dir = Math.atan2(a.y - b.y, a.x - b.x), spin = q => t.v === 'tourne' ? (s.sd || 1) * (0.6 + q * t.w) : t.v === 'chute' ? t.o : dir - t.o;
    if (im) for (let j = 3; j >= 0; j--) { const q = Math.max(0, k - j * 0.07); if (j && !q) continue; const u = at(t, s, p, q, c), y = z * (1 - j * 0.14); cx.save(); cx.globalAlpha = j ? 0.4 - j * 0.1 : 1; cx.translate(u.x, u.y); cx.rotate(spin(q)); cx.drawImage(im, -y / 2, -y / 2, y, y); cx.restore(); }
    else { cx.fillStyle = col; cx.beginPath(); cx.arc(a.x, a.y, z * 0.3, 0, 7); cx.fill(); }
  }
  /* Filament de braise : part du familier, claque sur le monstre, revient */
  function whip(cx, s, p, k, c, col) {
    const r = k < 0.55 ? 1 - Math.pow(1 - k / 0.55, 2) : 1 - Math.pow((k - 0.55) / 0.45, 2), n = 16, dx = p.x - s.x, dy = p.y - s.y, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, pt = [];
    for (let j = 0; j <= n; j++) { const q = j / n * r, w = Math.sin(j / n * Math.PI) * c * 0.42 * (s.sd || 1) * (1 - k * 1.3) + Math.sin(j * 0.9 + k * 16) * c * 0.05; pt.push([s.x + dx * q + nx * w, s.y + dy * q + ny * w]); }
    /* une lanière qui s'amincit, cernée de nuit, avec un cœur de braise ; tracée d'un seul contour, sans bourrelets */
    const lane = (w, f) => { cx.fillStyle = f; cx.beginPath(); const L = [], R = []; for (let j = 0; j <= n; j++) { const a = pt[Math.max(0, j - 1)], b = pt[Math.min(n, j + 1)], h = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, e = c * w * (1 - j / n * 0.8) + 0.6, ux = -(b[1] - a[1]) / h * e, uy = (b[0] - a[0]) / h * e; L.push([pt[j][0] + ux, pt[j][1] + uy]); R.push([pt[j][0] - ux, pt[j][1] - uy]); } L.concat(R.reverse()).forEach((q, j) => j ? cx.lineTo(q[0], q[1]) : cx.moveTo(q[0], q[1])); cx.closePath(); cx.fill(); };
    lane(0.088, '#2a0d18'); lane(0.058, col); lane(0.02, '#ffdc9a');
    const e = pt[n], u = c * 0.13 * (0.8 + 0.3 * Math.sin(k * 40)); cx.save(); cx.globalCompositeOperation = 'lighter'; const q = cx.createRadialGradient(e[0], e[1], 0, e[0], e[1], u * 2.2); q.addColorStop(0, '#fff2c8'); q.addColorStop(0.3, '#ff8a3a'); q.addColorStop(1, 'rgba(255,80,20,0)'); cx.fillStyle = q; cx.beginPath(); cx.arc(e[0], e[1], u * 2.2, 0, 7); cx.fill(); cx.restore();
  }
  /* L'impact : liste d'éclats à ajouter ; fx = {burst, ring, spark} donnés par garde-ui.js */
  function hit(k, p, c, fx, cr) {
    const h = T[k].h, g = cr ? 1.5 : 1;
    if (h === 'etoiles') { fx.ring(p.x, p.y, c * 0.38 * g, '#ffe07a', 3); fx.spark(p.x, p.y, '#ffe07a', 5, 190 * g, 4.5, 1); }
    else if (h === 'feu') { fx.ring(p.x, p.y, c * 0.75 * g, '#69d7ff', 5); fx.burst(p.x, p.y, '#69d7ff', 11, 170 * g, 4.2); fx.burst(p.x, p.y, '#eaffff', 4, 80, 3); }
    else if (h === 'choc') { fx.ring(p.x, p.y + c * 0.12, c * 0.6 * g, '#ffd08a', 6); fx.burst(p.x, p.y, '#b06a3c', 9, 200 * g, 4); fx.spark(p.x, p.y, '#fff1dc', 5, 240 * g, 3.4, 0); fx.shake(3 * g); }
    else if (h === 'glace') { fx.spark(p.x, p.y, '#dff6ff', 7, 170 * g, 4.6, 0); fx.burst(p.x, p.y, '#8fdcff', 6, 110, 3); }
    else if (h === 'venin') { fx.ring(p.x, p.y, c * 0.5 * g, '#b6f05a', 5); fx.spark(p.x, p.y, '#e8fbd0', 5, 190 * g, 3, 0); fx.burst(p.x, p.y, '#8fe04a', 12, 130 * g, 5); }
    else if (h === 'braise') { fx.burst(p.x, p.y, '#ff6a3a', 9, 150 * g, 3.4); fx.burst(p.x, p.y, '#ffd08a', 4, 90, 2.4); }
  }
  return {T, move, fly, hit, src: k => `assets/garde/tirs/${k}.webp`};
})();
