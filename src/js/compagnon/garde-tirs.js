/* ---------- La Garde du Refuge : la façon d'attaquer de chaque familier (30 déc. 2026, demande du propriétaire : « chacun attaque de façon différente… on voit les marteaux qui volent ») ----------
   Trois temps : l'élan (move : le corps se prépare et frappe), le vol (fly : un vrai objet peint, assets/garde/tirs/<espèce>.webp), l'impact (hit : ce que ça fait sur le monstre).
   T[espèce] = {v: façon de voler, z: grosseur (part d'une case), d: durée du vol en secondes, m: geste du corps, h: impact, o: angle du dessin (radians) quand il doit pointer vers sa cible}
   v : tourne (tournoie), file (pointe vers sa cible), fouet (filament), chute (tombe du ciel), piece (pièce qui se retourne), droit (reste debout, face à sa route), aile (bat des ailes en ondulant),
       sol (pousse sous le monstre), mord (se referme sur lui), rayon (faisceau), jet (giclée de gouttes), onde (arcs de son). c : couleurs du rayon, du jet, de l'onde. fil : couleur du fil qui relie l'objet au familier.
       q : moment du vol où le coup touche quand le dessin continue après (fouet, sol, mord, rayon).
   Une espèce absente d'ici garde l'ancien tir (drawShot, garde-ui.js). Rien ici ne touche au moteur : les dégâts sont déjà comptés, le monstre battu attend juste que le coup arrive (ghosts, garde-ui.js). */
const GardeTirs = (() => {
  const T = {
    panda: {v: 'tourne', z: 0.46, d: 0.36, m: 'saut', h: 'etoiles', w: 9, arc: 0.35},
    renard: {v: 'file', z: 0.62, d: 0.3, m: 'souffle', h: 'feu', o: 0},
    rhino: {v: 'tourne', z: 0.66, d: 0.42, m: 'frappe', h: 'choc', w: 15, arc: 0.75},
    globelin: {v: 'chute', z: 0.56, d: 0.38, m: 'souffle', h: 'glace', o: Math.PI},
    fantome: {v: 'fouet', z: 0, d: 0.34, m: 'fouet', h: 'braise', q: 0.55},
    panthere: {v: 'tourne', z: 0.52, d: 0.44, m: 'lance', h: 'venin', w: 8, arc: 1},
    axolotl: {v: 'tourne', z: 0.54, d: 0.42, m: 'saut', h: 'spores', w: 7, arc: 0.9},
    lion: {v: 'droit', z: 0.86, d: 0.44, m: 'souffle', h: 'vague', arc: 0.1},
    tortue: {v: 'piece', z: 0.42, d: 0.36, m: 'lance', h: 'or', w: 4, arc: 0.6},
    pegase: {v: 'aile', z: 0.54, d: 0.46, m: 'saut', h: 'cendre'},
    sanglier: {v: 'tourne', z: 0.58, d: 0.32, m: 'lance', h: 'scie', w: 22, arc: 0.12},
    ours: {v: 'sol', z: 1, d: 0.5, m: 'frappe', h: 'feuilles', q: 0.4},
    parasite: {v: 'tourne', z: 0.48, d: 0.36, m: 'lance', h: 'acide', w: 12, arc: 0.4},
    lutin: {v: 'piece', z: 0.46, d: 0.34, m: 'lance', h: 'poudre', w: 5, arc: 0.45},
    herisson: {v: 'tourne', z: 0.54, d: 0.46, m: 'saut', h: 'the', w: 7, arc: 1},
    chauve: {v: 'rayon', z: 0.2, d: 0.36, m: 'souffle', h: 'vitrail', q: 0.3, c: ['#ff5a6e', '#ffb03a', '#fff07a', '#5fe08a', '#5ab8ff', '#b07bff']},
    araignee: {v: 'tourne', z: 0.48, d: 0.4, m: 'lance', h: 'laine', w: 11, arc: 0.4, fil: '#f58fb4'},
    salamandre: {v: 'file', z: 0.52, d: 0.32, m: 'souffle', h: 'cire', o: Math.PI / 2, arc: 0.5},
    corbeau: {v: 'file', z: 0.6, d: 0.28, m: 'lance', h: 'encre', o: 2.25},
    souris: {v: 'file', z: 0.62, d: 0.28, m: 'lance', h: 'temps', o: -Math.PI / 4},
    grenouille: {v: 'saute', z: 0.42, d: 0.46, m: 'saut', h: 'lumiere'},
    lapin: {v: 'tourne', z: 0.62, d: 0.36, m: 'frappe', h: 'tambour', w: 16, arc: 0.3},
    loutre: {v: 'tourne', z: 0.54, d: 0.42, m: 'saut', h: 'sable', w: 9, arc: 0.8},
    chevre: {v: 'tourne', z: 0.72, d: 0.36, m: 'souffle', h: 'vent', w: 14, arc: 0},
    raton: {v: 'file', z: 0.6, d: 0.28, m: 'lance', h: 'or', o: 2.2},
    ecureuil: {v: 'jet', z: 0.115, d: 0.4, m: 'souffle', h: 'eau', c: ['#4fb4ff', '#d9f4ff'], arc: 0.7},
    ourson: {v: 'tourne', z: 0.56, d: 0.46, m: 'saut', h: 'miettes', w: 6, arc: 1.1},
    phoque: {v: 'mord', z: 0.95, d: 0.4, m: 'frappe', h: 'glace', q: 0.4},
    roux: {v: 'aile', z: 0.66, d: 0.42, m: 'lance', h: 'vent', raide: 1},
    serpent: {v: 'mord', z: 0.8, d: 0.4, m: 'frappe', h: 'sceau', q: 0.4},
    abeille: {v: 'file', z: 0.56, d: 0.26, m: 'lance', h: 'miel', o: 2.2},
    blaireau: {v: 'chute', z: 0.8, d: 0.4, m: 'frappe', h: 'enclume', o: 0},
    hippocampe: {v: 'onde', z: 0.5, d: 0.38, m: 'saut', h: 'harpe', c: ['#a9b6ff', '#f3f0ff']},
    taupe: {v: 'rayon', z: 0.24, d: 0.32, m: 'souffle', h: 'lumiere', q: 0.3, c: ['#ffb23a', '#ffe58a', '#fffbe0', '#ffe58a', '#ffb23a']},
    dragon: {v: 'tourne', z: 0.56, d: 0.44, m: 'lance', h: 'potion', w: 8, arc: 1},
    carpe: {v: 'droit', z: 0.8, d: 0.44, m: 'saut', h: 'vague', arc: 0.15},
    paon: {v: 'rayon', z: 0.14, d: 0.3, m: 'souffle', h: 'miroir', q: 0.3, c: ['#2fb7b0', '#b9fff6', '#ffffff', '#b9fff6', '#2fb7b0']},
    cameleon: {v: 'jet', z: 0.135, d: 0.42, m: 'souffle', h: 'peinture', c: ['#ff5f8a', '#ffd23f', '#4fc3ff', '#7ee06a'], arc: 0.6, vif: 1}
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
    if (t.v === 'saute') { const b = k < 0.6 ? k / 0.6 : (k - 0.6) / 0.4; return {x: s.x + (p.x - s.x) * k, y: s.y + (p.y - s.y) * k - Math.sin(b * Math.PI) * c * (k < 0.6 ? 0.75 : 0.35)}; }
    if (t.v === 'aile') { const l = Math.hypot(p.x - s.x, p.y - s.y) || 1, w = Math.sin(k * Math.PI * 2) * c * 0.35 * (s.sd || 1); return {x: s.x + (p.x - s.x) * k - (p.y - s.y) / l * w, y: s.y + (p.y - s.y) * k + (p.x - s.x) / l * w}; }
    return {x: s.x + (p.x - s.x) * k, y: s.y + (p.y - s.y) * k - Math.sin(k * Math.PI) * c * (t.arc || 0)};
  }
  /* Le vol. cx : dessin, s : le tir, p : la cible {x, y}, k : 0 à 1, c : une case en pixels, im : l'image, col : sa couleur */
  function fly(cx, s, p, k, c, im, col) {
    const t = T[s.k], a = at(t, s, p, k, c), z = c * t.z * (s.cr ? 1.35 : 1);
    if (t.v === 'fouet') return whip(cx, s, p, k, c, col);
    if (AUTRE[t.v]) return AUTRE[t.v](cx, s, p, k, c, im, t, z);
    if (t.fil) { cx.strokeStyle = t.fil; cx.lineWidth = Math.max(1.5, c * 0.035); cx.beginPath(); cx.moveTo(s.x, s.y); cx.quadraticCurveTo((s.x + a.x) / 2, (s.y + a.y) / 2 + c * 0.35 * (1 - k), a.x, a.y); cx.stroke(); }
    if (t.v === 'chute') { cx.globalAlpha = 0.35 * k; cx.fillStyle = '#14112f'; cx.beginPath(); cx.ellipse(p.x, p.y + c * 0.2, c * 0.24 * k, c * 0.09 * k, 0, 0, 7); cx.fill(); cx.globalAlpha = 1; }
    /* la traînée : l'objet laisse des reflets de lui-même */
    const b = at(t, s, p, Math.max(0, k - 0.04), c), dir = Math.atan2(a.y - b.y, a.x - b.x), sens = p.x < s.x ? -1 : 1, spin = q => t.v === 'tourne' ? (s.sd || 1) * (0.6 + q * t.w) : t.v === 'chute' ? t.o : t.v === 'file' ? dir - t.o : t.v === 'droit' ? Math.sin(q * 9) * 0.12 : t.v === 'aile' ? Math.sin(q * 8) * 0.2 : 0, larg = q => t.v === 'piece' ? Math.cos(q * t.w * Math.PI) : t.v === 'droit' ? sens : t.v === 'aile' && !t.raide ? 0.55 + 0.45 * Math.cos(q * 34) : 1;
    if (im) for (let j = 3; j >= 0; j--) { const q = Math.max(0, k - j * 0.07); if (j && !q) continue; const u = at(t, s, p, q, c), y = z * (1 - j * 0.14); cx.save(); cx.globalAlpha = j ? 0.4 - j * 0.1 : 1; cx.translate(u.x, u.y); cx.rotate(spin(q)); if (larg(q) !== 1) cx.scale(larg(q) || 0.01, 1); cx.drawImage(im, -y / 2, -y / 2, y, y); cx.restore(); }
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
  /* Les attaques sans objet qui voyage. Même signature pour toutes. */
  const AUTRE = {
    /* pousse sous le monstre, puis se retire */
    sol(cx, s, p, k, c, im, t, z) { if (!im) return; const g = k < 0.4 ? 1 - Math.pow(1 - k / 0.4, 3) : 1, a = k < 0.7 ? 1 : (1 - k) / 0.3; cx.globalAlpha = a; cx.translate(p.x, p.y + c * 0.36); cx.rotate(Math.sin(k * 22) * 0.07); cx.scale(1.15 - g * 0.15, g); cx.drawImage(im, -z / 2, -z, z, z); cx.globalAlpha = 1; },
    /* grand au-dessus du monstre, s'écrase dessus, reste un instant */
    mord(cx, s, p, k, c, im, t, z) { if (!im) return; const g = Math.min(1, k / 0.4), y = z * (k < 0.4 ? 1.7 - 0.8 * g * g : 0.9 + 0.12 * Math.sin((k - 0.4) * 20) * (1 - k)); cx.globalAlpha = k < 0.4 ? 0.35 + 0.65 * g : Math.min(1, (1 - k) / 0.35); cx.translate(p.x, p.y - c * 0.55 * (1 - g * g)); cx.rotate((1 - g) * 0.35 * (s.sd || 1)); cx.drawImage(im, -y / 2, -y / 2, y, y); cx.globalAlpha = 1; },
    /* faisceau de plusieurs couleurs : jaillit, tient, s'amincit */
    rayon(cx, s, p, k, c, im, t, z) {
      const g = Math.min(1, k / 0.3), w = z * (k < 0.3 ? 1 : 1 - Math.pow((k - 0.3) / 0.7, 1.6)), n = t.c.length, dx = p.x - s.x, dy = p.y - s.y, l = (Math.hypot(dx, dy) || 1) * g; if (w < 0.5) return; cx.translate(s.x, s.y); cx.rotate(Math.atan2(dy, dx));
      const lame = (a, b, f) => { cx.fillStyle = f; cx.beginPath(); cx.moveTo(0, a * w * 0.2); cx.lineTo(l, a * w * 0.58); cx.lineTo(l, b * w * 0.58); cx.lineTo(0, b * w * 0.2); cx.fill(); };
      cx.save(); cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = 0.16; for (const h of [2.6, 1.9, 1.4]) lame(-h, h, t.c[n >> 1]); cx.restore();
      for (let j = 0; j < n; j++) lame(j / n * 2 - 1, (j + 1) / n * 2 - 1, t.c[j]); lame(-0.14, 0.14, '#fff');
      /* reflets qui courent dans la lumière, puis l'éclat au bout */
      cx.fillStyle = '#fff'; for (let j = 0; j < 4; j++) { const x = ((j / 4 + k * 1.7) % 1) * l, y = Math.sin(j * 5 + k * 9) * w * 0.7, r = w * 0.16; cx.beginPath(); cx.moveTo(x - r * 2.4, y); cx.lineTo(x, y - r * 0.6); cx.lineTo(x + r * 2.4, y); cx.lineTo(x, y + r * 0.6); cx.fill(); }
      const q = cx.createRadialGradient(l, 0, 0, l, 0, w * 1.5); q.addColorStop(0, '#fff'); q.addColorStop(0.3, t.c[n >> 1]); q.addColorStop(1, 'rgba(255,255,255,0)'); cx.globalCompositeOperation = 'lighter'; cx.fillStyle = q; cx.beginPath(); cx.arc(l, 0, w * 1.5, 0, 7); cx.fill();
    },
    /* giclée : des gouttes qui se tiennent, cernées d'un seul trait, avec des éclaboussures autour */
    jet(cx, s, p, k, c, im, t, z) {
      const D = []; for (let j = 13; j >= 0; j--) { const q = k * 1.3 - j * 0.03; if (q <= 0 || q > 1) continue; const u = at(t, s, p, q, c), w = Math.sin(j * 2.4) * c * 0.035; D.push([u.x + w, u.y - w, z * (1 - j * 0.055) * (s.cr ? 1.3 : 1), j]); }
      const E = []; for (let j = 0; j < 5; j++) { const q = k * 1.2 - 0.05 - j * 0.07; if (q <= 0 || q > 1) continue; const u = at(t, s, p, q, c), a = j * 2.3 + k * 5; E.push([u.x + Math.cos(a) * c * 0.17, u.y + Math.sin(a) * c * 0.17, z * 0.28, j]); }
      const L = D.concat(E), R = (f, g) => L.forEach(d => { cx.fillStyle = f(d); cx.beginPath(); cx.arc(d[0], d[1], g(d[2]), 0, 7); cx.fill(); });
      R(() => '#17112e', r => r + 1.1); const co = t.vif ? t.c[Math.abs(Math.round(s.x + s.y)) % t.c.length] : t.c[0]; /* une couleur par jet */ R(() => co, r => r); cx.globalAlpha = 0.8; cx.fillStyle = t.vif ? '#fff' : t.c[1]; D.forEach(d => { cx.beginPath(); cx.arc(d[0] - d[2] * 0.25, d[1] - d[2] * 0.35, d[2] * (t.vif ? 0.26 : 0.42), 0, 7); cx.fill(); }); cx.globalAlpha = 1;
    },
    /* arcs de son qui grandissent en avançant */
    onde(cx, s, p, k, c, im, t, z) { const d = Math.atan2(p.y - s.y, p.x - s.x); for (let j = 0; j < 3; j++) { const q = k - j * 0.13; if (q <= 0) continue; const x = s.x + (p.x - s.x) * q, y = s.y + (p.y - s.y) * q, r = z * (0.35 + q * 0.65); cx.globalAlpha = 1 - j * 0.28; cx.lineCap = 'round'; for (const [w, f] of [[0.13, '#1d1a4a'], [0.085, t.c[0]], [0.03, t.c[1]]]) { cx.strokeStyle = f; cx.lineWidth = c * w; cx.beginPath(); cx.arc(x - Math.cos(d) * r, y - Math.sin(d) * r, r, d - 0.75, d + 0.75); cx.stroke(); } } cx.globalAlpha = 1; }
  };
  /* Impacts décrits par des nombres : a anneaux [grosseur, couleur, trait], b poussières [couleur, combien, vitesse, grosseur], e éclats droits [couleur, combien, vitesse, grosseur, étoile], t secousse */
  const HIT = {
    spores: {a: [[0.55, '#9be06a', 5]], b: [['#b9f07a', 10, 90, 5], ['#ffe9b0', 5, 130, 3]]}, vague: {a: [[0.7, '#8fdcff', 6]], b: [['#5ab8ff', 12, 190, 4.5], ['#eafaff', 7, 130, 3.6]]},
    or: {a: [[0.42, '#ffe07a', 4]], b: [['#ffc93e', 6, 150, 4]], e: [['#fff3b8', 4, 200, 4, 1]]}, cendre: {b: [['#8d857c', 9, 70, 5], ['#ff9a4a', 5, 120, 2.6]]},
    scie: {e: [['#ffd98a', 8, 260, 3.4, 0]], b: [['#b06a3c', 5, 150, 3.4]]}, feuilles: {a: [[0.45, '#7ee06a', 4]], b: [['#7ee06a', 9, 130, 4.4], ['#7a5230', 5, 110, 3.6]]},
    acide: {a: [[0.45, '#b6f05a', 4]], b: [['#8fe04a', 10, 140, 4.4]]}, poudre: {b: [['#f0d48a', 9, 90, 4.4]], e: [['#fff3b8', 5, 170, 4, 1]]},
    the: {a: [[0.55, '#ffb765', 5]], b: [['#d9822b', 11, 160, 4.6], ['#fff6e8', 5, 60, 5]]}, vitrail: {e: [['#ff5a6e', 3, 210, 4, 0], ['#5ab8ff', 3, 190, 4, 0], ['#ffe15a', 3, 230, 4, 0]]},
    laine: {a: [[0.4, '#f7b6c8', 5], [0.62, '#f58fb4', 3]], b: [['#f58fb4', 6, 110, 3.6]]}, cire: {a: [[0.45, '#ffb03a', 5]], b: [['#ffd45e', 8, 130, 5], ['#ff7a2a', 5, 170, 3]]},
    encre: {a: [[0.4, '#8f72e8', 4]], b: [['#1d1436', 12, 150, 5]]}, temps: {a: [[0.35, '#ffe9a8', 3], [0.6, '#69c8ff', 4]], e: [['#ffe9a8', 4, 180, 3.4, 0]]},
    lumiere: {a: [[0.6, '#fff0a8', 6]], e: [['#fff7d0', 6, 180, 4.4, 1]]}, tambour: {a: [[0.4, '#ffcf9a', 5], [0.7, '#ff7a4a', 6]], b: [['#ff9c5a', 6, 170, 3.6]], t: 2},
    sable: {b: [['#f4d48a', 14, 140, 4], ['#c99a4a', 6, 90, 3.4]]}, vent: {a: [[0.45, '#e8fbff', 4], [0.72, '#8fdcff', 3]], e: [['#e8fbff', 5, 220, 3, 0]]},
    eau: {a: [[0.45, '#8fdcff', 4]], b: [['#4fb4ff', 10, 150, 4.2], ['#e8fbff', 4, 90, 3]]}, miettes: {a: [[0.4, '#ffc978', 4]], b: [['#d98a3a', 9, 150, 4.6], ['#ffe2ac', 5, 110, 3.6]]},
    sceau: {a: [[0.55, '#b07bff', 6]], b: [['#7a3fc0', 9, 150, 4.6]], e: [['#e8d2ff', 4, 180, 3.6, 1]]}, miel: {a: [[0.4, '#ffc93e', 4]], b: [['#ffb020', 9, 110, 5]]},
    enclume: {a: [[0.8, '#ffd08a', 7]], b: [['#8a93a8', 7, 200, 4]], e: [['#fff1dc', 8, 270, 4, 0]], t: 5}, harpe: {a: [[0.4, '#f3f0ff', 3], [0.65, '#a9b6ff', 4]], e: [['#dfe4ff', 5, 170, 4, 1]]},
    potion: {a: [[0.55, '#d07bff', 5]], b: [['#ff9a4a', 5, 160, 4.4], ['#a45aff', 6, 140, 4.4], ['#5fd0ff', 4, 170, 3.8]]}, miroir: {a: [[0.45, '#b9fff6', 4]], e: [['#ffffff', 6, 220, 3.8, 0]]},
    peinture: {b: [['#ff5f8a', 5, 160, 5], ['#ffd23f', 5, 140, 5], ['#4fc3ff', 5, 150, 5]]}
  };
  /* L'impact : liste d'éclats à ajouter ; fx = {burst, ring, spark} donnés par garde-ui.js */
  function hit(k, p, c, fx, cr) {
    const h = T[k].h, g = cr ? 1.5 : 1, H = HIT[h];
    if (H) { (H.a || []).forEach(a => fx.ring(p.x, p.y, c * a[0] * g, a[1], a[2])); (H.b || []).forEach(a => fx.burst(p.x, p.y, a[0], a[1], a[2] * g, a[3])); (H.e || []).forEach(a => fx.spark(p.x, p.y, a[0], a[1], a[2] * g, a[3], a[4])); if (H.t) fx.shake(H.t * g); return; }
    if (h === 'etoiles') { fx.ring(p.x, p.y, c * 0.38 * g, '#ffe07a', 3); fx.spark(p.x, p.y, '#ffe07a', 5, 190 * g, 4.5, 1); }
    else if (h === 'feu') { fx.ring(p.x, p.y, c * 0.75 * g, '#69d7ff', 5); fx.burst(p.x, p.y, '#69d7ff', 11, 170 * g, 4.2); fx.burst(p.x, p.y, '#eaffff', 4, 80, 3); }
    else if (h === 'choc') { fx.ring(p.x, p.y + c * 0.12, c * 0.6 * g, '#ffd08a', 6); fx.burst(p.x, p.y, '#b06a3c', 9, 200 * g, 4); fx.spark(p.x, p.y, '#fff1dc', 5, 240 * g, 3.4, 0); fx.shake(3 * g); }
    else if (h === 'glace') { fx.spark(p.x, p.y, '#dff6ff', 7, 170 * g, 4.6, 0); fx.burst(p.x, p.y, '#8fdcff', 6, 110, 3); }
    else if (h === 'venin') { fx.ring(p.x, p.y, c * 0.5 * g, '#b6f05a', 5); fx.spark(p.x, p.y, '#e8fbd0', 5, 190 * g, 3, 0); fx.burst(p.x, p.y, '#8fe04a', 12, 130 * g, 5); }
    else if (h === 'braise') { fx.burst(p.x, p.y, '#ff6a3a', 9, 150 * g, 3.4); fx.burst(p.x, p.y, '#ffd08a', 4, 90, 2.4); }
  }
  /* celles qui n'ont pas d'image */
  const nu = k => /^(fouet|rayon|jet|onde)$/.test(T[k].v);
  return {T, move, fly, hit, nu, src: k => `assets/garde/tirs/${k}.webp`};
})();
