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
    lion: {v: 'droit', z: 0.5, vire: 1, d: 0.44, m: 'souffle', h: 'vague', arc: 0.1},
    tortue: {v: 'piece', z: 0.54, d: 0.36, m: 'lance', h: 'or', w: 4, arc: 0.6},
    pegase: {v: 'aile', z: 0.54, d: 0.46, m: 'saut', h: 'cendre'},
    sanglier: {v: 'tourne', z: 0.7, d: 0.32, m: 'lance', h: 'scie', w: 22, arc: 0.12},
    ours: {v: 'sol', z: 1, d: 0.5, m: 'frappe', h: 'feuilles', q: 0.4},
    parasite: {v: 'tourne', z: 0.48, d: 0.36, m: 'lance', h: 'acide', w: 12, arc: 0.4},
    lutin: {v: 'piece', z: 0.46, d: 0.34, m: 'lance', h: 'poudre', w: 5, arc: 0.45},
    herisson: {v: 'tourne', z: 0.54, d: 0.46, m: 'saut', h: 'the', w: 7, arc: 1},
    chauve: {v: 'rayon', z: 0.2, d: 0.36, m: 'souffle', h: 'vitrail', q: 0.3, c: ['#ff5a6e', '#ffb03a', '#fff07a', '#5fe08a', '#5ab8ff', '#b07bff']},
    araignee: {v: 'tourne', z: 0.48, d: 0.4, m: 'lance', h: 'laine', w: 11, arc: 0.4, fil: '#f58fb4'},
    salamandre: {v: 'droit', z: 0.54, d: 0.34, m: 'souffle', h: 'cire', arc: 0.45},
    corbeau: {v: 'file', z: 0.6, d: 0.28, m: 'lance', h: 'encre', o: 2.25},
    souris: {v: 'file', z: 0.62, d: 0.28, m: 'lance', h: 'temps', o: -Math.PI / 4},
    grenouille: {v: 'saute', z: 0.6, d: 0.46, m: 'saut', h: 'lumiere'},
    lapin: {v: 'tourne', z: 0.62, d: 0.36, m: 'frappe', h: 'tambour', w: 16, arc: 0.3},
    loutre: {v: 'tourne', z: 0.54, d: 0.42, m: 'saut', h: 'sable', w: 9, arc: 0.8},
    chevre: {v: 'tourne', z: 0.64, d: 0.38, m: 'souffle', h: 'vent', w: 13, arc: 0.1},
    raton: {v: 'file', z: 0.6, d: 0.28, m: 'lance', h: 'or', o: 2.2},
    ecureuil: {v: 'file', z: 0.56, d: 0.4, m: 'souffle', h: 'eau', o: Math.PI / 2, arc: 0.7},
    ourson: {v: 'tourne', z: 0.56, d: 0.46, m: 'saut', h: 'miettes', w: 6, arc: 1.1},
    phoque: {v: 'tourne', z: 0.46, d: 0.44, m: 'frappe', h: 'glace', w: 6, arc: 0.9},
    roux: {v: 'aile', z: 0.66, d: 0.42, m: 'lance', h: 'vent', raide: 1},
    serpent: {v: 'mord', z: 0.8, d: 0.4, m: 'frappe', h: 'sceau', q: 0.4},
    abeille: {v: 'file', z: 0.56, d: 0.26, m: 'lance', h: 'miel', o: 2.2},
    blaireau: {v: 'chute', z: 0.8, d: 0.4, m: 'frappe', h: 'enclume', o: 0},
    hippocampe: {v: 'onde', z: 0.5, d: 0.38, m: 'saut', h: 'harpe', c: ['#a9b6ff', '#f3f0ff']},
    taupe: {v: 'tourne', z: 0.64, d: 0.42, m: 'frappe', h: 'lumiere', w: 13, arc: 0.6},
    dragon: {v: 'tourne', z: 0.56, d: 0.44, m: 'lance', h: 'potion', w: 8, arc: 1},
    carpe: {v: 'tourne', z: 0.58, d: 0.44, m: 'saut', h: 'vague', w: 5, arc: 0.8},
    paon: {v: 'tourne', z: 0.66, d: 0.36, m: 'lance', h: 'miroir', w: 9, arc: 0.3},
    cameleon: {v: 'file', z: 0.6, d: 0.4, m: 'lance', h: 'peinture', o: -Math.PI / 4, arc: 0.35}
  };
  /* 31 déc. 2026 : l'énergie de chaque attaque (GardeGL). g : comete (f : tête 0 boule, 1 cristal, 2 étoile, 3 goutte, 4 sans tête, pour suivre un objet), croissant, rayon, pics, cercle.
     c, d : couleur et ombre ; z : grosseur ; o : 1 = son objet peint reste en tête (marteau, enclume, fiole…) ; i : forme de l'impact ; l : 1 = coup lourd (souffle en plus). */
  const E = {
    panda: {g: 'rayon', f: 3, c: '#ffd95e', d: '#6a3a9c', z: 1, i: 0}, renard: {g: 'comete', f: 0, c: '#2fbcff', d: '#0b3a9c', z: 1.08, i: 3, l: 1}, rhino: {g: 'comete', f: 4, c: '#ff9340', d: '#7a2408', z: 1.25, o: 1, i: 0, l: 1}, globelin: {g: 'comete', f: 1, c: '#7fdcff', d: '#1d4fa8', z: 1.15, i: 1}, fantome: {g: 'rayon', f: 2, c: '#ff5a3c', d: '#6a0c1e', z: 1.3, i: 3},
    panthere: {g: 'comete', f: 4, c: '#86e03c', d: '#1f5a14', z: 1, o: 1, i: 2}, axolotl: {g: 'comete', f: 4, c: '#8fdc4a', d: '#2a6418', z: 1, o: 1, i: 2}, lion: {g: 'comete', f: 4, c: '#46b4f5', d: '#123c8c', z: 1.1, o: 1, i: 2, l: 1}, tortue: {g: 'comete', f: 4, c: '#ffc93e', d: '#80440a', z: 1, o: 1, i: 0}, pegase: {g: 'comete', f: 4, c: '#cfc6e6', d: '#5a4a78', z: 0.9, o: 1, i: 2}, sanglier: {g: 'comete', f: 4, c: '#ff8a4a', d: '#6e2a10', z: 0.95, o: 1, i: 3}, ours: {g: 'pics', c: '#7ed94a', d: '#2c6a26', z: 1.15, i: 2},
    parasite: {g: 'comete', f: 4, c: '#b8ea3c', d: '#44660c', z: 1.05, o: 1, i: 2}, lutin: {g: 'comete', f: 4, c: '#e8d9b0', d: '#6a5530', z: 0.85, o: 1, i: 0}, herisson: {g: 'comete', f: 4, c: '#f09a36', d: '#7c3208', z: 1.1, o: 1, i: 2, l: 1}, chauve: {g: 'rayon', f: 1, c: '#ff8ad8', d: '#4a2a8c', z: 0.85, i: 0}, araignee: {g: 'comete', f: 4, c: '#ff86b4', d: '#8c2456', z: 1, o: 1, i: 2}, salamandre: {g: 'comete', f: 4, c: '#ff9a24', d: '#a02406', z: 1.05, o: 1, i: 3},
    corbeau: {g: 'comete', f: 4, c: '#7a5ce0', d: '#1a0f3c', z: 1.1, o: 1, i: 2}, souris: {g: 'comete', f: 4, c: '#ff8fd0', d: '#8a1f5c', z: 1.05, o: 1, i: 0}, grenouille: {g: 'rayon', f: 0, c: '#fff07a', d: '#94700a', z: 0.8, i: 0}, lapin: {g: 'croissant', c: '#ff7a4a', d: '#8a1c1c', z: 1.15, i: 0, l: 1}, loutre: {g: 'comete', f: 4, c: '#f0c56a', d: '#80551c', z: 1, o: 1, i: 2}, chevre: {g: 'comete', f: 4, c: '#8ff0dc', d: '#1f7a80', z: 1.15, o: 1, i: 0}, raton: {g: 'comete', f: 4, c: '#8fa8ff', d: '#23307e', z: 1.05, o: 1, i: 0},
    ecureuil: {g: 'comete', f: 4, c: '#4ab8ff', d: '#10489c', z: 1.05, o: 1, i: 2}, ourson: {g: 'comete', f: 4, c: '#ffb04a', d: '#8c440c', z: 1.05, o: 1, i: 0}, phoque: {g: 'comete', f: 4, c: '#9fe4ff', d: '#2c6cc0', z: 1.1, o: 1, i: 1}, roux: {g: 'comete', f: 4, c: '#ff7a5c', d: '#8c1c28', z: 0.95, o: 1, i: 0}, serpent: {g: 'cercle', c: '#c07aff', d: '#4a1c94', z: 1.35, o: 1, i: 0}, abeille: {g: 'comete', f: 4, c: '#ffc02a', d: '#7a3e04', z: 0.95, o: 1, i: 0}, blaireau: {g: 'comete', f: 4, c: '#ff8a4e', d: '#6e2010', z: 1.5, o: 1, i: 0, l: 1},
    hippocampe: {g: 'croissant', c: '#b4b8ff', d: '#4a48b8', z: 1.15, i: 0}, cygne: {g: 'comete', f: 4, c: '#bfe2ff', d: '#2f5fae', z: 0.8, o: 1, i: 0}, taupe: {g: 'rayon', f: 0, c: '#ffc83e', d: '#8a4a08', z: 1, i: 0}, dragon: {g: 'comete', f: 4, c: '#c46aff', d: '#4c1690', z: 1, o: 1, i: 2, l: 1}, carpe: {g: 'comete', f: 4, c: '#ff9fd0', d: '#6a2c8c', z: 1.15, o: 1, i: 2, l: 1}, boussole: {g: 'rayon', f: 3, c: '#7fd0ff', d: '#1c3a9c', z: 1, i: 0}, paon: {g: 'comete', f: 4, c: '#3fe0cc', d: '#0c5c78', z: 0.95, o: 1, i: 0}, cameleon: {g: 'comete', f: 4, c: '#ff5f8a', d: '#7a1440', z: 1.05, o: 1, i: 2}
  };
  T.cygne = {v: 'file', z: 0.56, d: 0.34, m: 'lance', h: 'cristal', o: 0, arc: 0.25, oiseau: 1}; T.boussole = {v: 'file', z: 0.66, d: 0.28, m: 'lance', h: 'cristal', o: -Math.PI / 4};
  ['panda', 'taupe', 'grenouille'].forEach(k => { T[k].q = 0.25; T[k].d = 0.22; }); T.boussole.q = 0.25; T.boussole.d = 0.22;   /* un éclair ou un rayon touche tout de suite */
  Object.values(T).forEach(t => { t.d *= 0.78; });   /* plus vif : un coup se lit mieux quand il claque */
  /* le vol, version carte graphique ; rend l'objet peint à coller par-dessus (ou null) */
  const ecl = new Map(); let eclT = 0;
  function vol(s, p, k, c, im, mini) {
    const t = T[s.k], e = E[s.k], z = c * e.z * (s.cr ? 1.3 : 1), sd = ((s.x * 13 + s.y * 7) % 100) / 100, G = o => GardeGL.q({c: s.k === 'cameleon' ? ['#ff5f8a', '#ffd23f', '#4fc3ff'][Math.round(s.x + s.y) % 3] : e.c, d: s.k === 'cameleon' ? ['#7a1440', '#80500a', '#12509a'][Math.round(s.x + s.y) % 3] : e.d, s: sd, ...o});
    if (e.g === 'rayon') { if (e.f === 3) { const n = performance.now(), c0 = Math.round(s.x / 20) + '/' + Math.round(s.y / 20); if (n - eclT > 6) ecl.clear(); eclT = n; const j = (ecl.get(c0) || 0) + 1; ecl.set(c0, j); if (j > 2) return null; }   /* deux éclairs au plus par familier : plus, ils se soudent en bâton */ const dx = p.x - s.x, dy = p.y - s.y, l = Math.hypot(dx, dy) || 1; G({t: 'rayon', f: e.f, x: s.x + dx / 2, y: s.y + dy / 2, w: l / 2, h: z * (e.f === 3 ? 0.24 : 0.11), r: Math.atan2(dy, dx), k}); return null; }
    if (e.g === 'pics') { G({t: 'pics', x: p.x, y: p.y - c * 0.05, w: z * 0.55, h: z * 0.55, k}); return null; }
    if (e.g === 'cercle') { G({t: 'cercle', x: p.x, y: p.y + c * 0.2, w: z * 0.6, h: z * 0.6, k}); if (!im) return null; const u = Math.min(1, k / 0.4), y = c * 0.62, Y = p.y - c * (0.15 + 0.9 * (1 - u * u)), al = k > 0.75 ? (1 - k) * 4 : 1; return cx => { cx.save(); cx.globalAlpha = al; cx.translate(p.x, Y); cx.drawImage(im, -y / 2, -y * 0.75, y, y); cx.restore(); }; }   /* le sceau tombe au milieu du cercle */
    const a = at(t, s, p, k, c), b = at(t, s, p, Math.max(0, k - 0.05), c), r = k > 0.01 ? Math.atan2(a.y - b.y, a.x - b.x) : Math.atan2(p.y - s.y, p.x - s.x), gr = Math.min(1, k * 7);
    if (e.g === 'croissant') { for (let j = 1; j >= 0; j--) { const q = k - j * 0.13; if (q < 0) continue; const u = at(t, s, p, q, c); G({t: 'croissant', x: u.x, y: u.y, w: z * 0.3 * (0.6 + q * 0.5) * (1 - j * 0.16), h: z * 0.3 * (0.6 + q * 0.5) * (1 - j * 0.16), r, k: 0.1, a: 1 - j * 0.6, s: sd + j * 0.3}); } return null; }
    const w = z * 0.4 * (0.45 + 0.55 * gr), h = z * 0.128, av = w - h; G({t: 'comete', f: e.f === 4 && (s.vide || !im) ? 0 : e.f, a: 0.9,   /* sans objet en tête, la traînée finissait en rectangle */ x: a.x - Math.cos(r) * av, y: a.y - Math.sin(r) * av, w, h, r}); if (!mini) G({t: 'lueur', x: a.x, y: a.y, w: z * 0.36, h: z * 0.36, a: 0.6 * Math.min(1, k * 3)});
    if (!e.o || !im || s.vide) return null; const y = c * t.z * 0.86 * (s.cr ? 1.3 : 1) * (0.45 + 0.55 * Math.min(1, k * 2.6)), q = t.v === 'tourne' ? (s.sd || 1) * (0.6 + k * t.w * 1.3) : t.v === 'chute' ? t.o : t.v === 'file' ? r - t.o : t.v === 'aile' ? Math.sin(k * 9) * 0.25 : 0, lg = t.v === 'piece' ? Math.cos(k * t.w * Math.PI) || 0.01 : t.v === 'aile' && !t.raide ? 0.6 + 0.4 * Math.cos(k * 40) : 1;
    return cx => { cx.save(); cx.translate(a.x, a.y); cx.rotate(q); cx.scale(lg, t.oiseau && Math.cos(r) < 0 ? -1 : 1); if (t.vire && Math.cos(r) < 0) cx.scale(-1, 1); cx.drawImage(im, -y / 2, -y / 2, y, y); cx.restore(); };
  }
  /* le geste : q = temps depuis le coup, de 0 à 1 ; rend {x, y : déplacement en part de case vers la cible, r : rotation, sx, sy : étirement} */
  const out = (a, b, q) => q <= a ? 0 : q >= b ? 1 : 1 - Math.pow(1 - (q - a) / (b - a), 3);
  /* 31 déc. 2026 : gestes grossis de moitié ; à la taille d'une case, on ne les voyait pas */
  /* 31 déc. 2026 : chaque geste finit par un recul net, à l'opposé du tir (on voyait le coup partir d'un corps immobile) */
  function move(m, q) { const r = geste(m, q), rec = out(0.3, 0.4, q) * (1 - out(0.44, 0.9, q)), arm = out(0, 0.16, q) * (1 - out(0.2, 0.34, q)); r.x -= rec * 0.17; r.sx *= 1 + arm * 0.05 + rec * 0.1; r.sy *= 1 - arm * 0.06 - rec * 0.09 + out(0.24, 0.32, q) * (1 - out(0.33, 0.42, q)) * 0.14; r.r -= rec * 0.1; return r; }
  function geste(m, q) {
    const back = out(0, 0.22, q) * (1 - out(0.22, 0.42, q)) * 1.5, go = out(0.22, 0.42, q) * (1 - out(0.5, 1, q)) * 1.55;
    if (m === 'frappe') return {x: go * 0.12 - back * 0.08, y: -back * 0.06, r: go * 0.42 - back * 0.4, sx: 1 + go * 0.06, sy: 1 - go * 0.08};
    if (m === 'saut') return {x: 0, y: -Math.sin(Math.min(1, q * 1.25) * Math.PI) * 0.2, r: 0, sx: 1 + back * 0.12 - go * 0.05, sy: 1 - back * 0.16 + go * 0.1};
    if (m === 'souffle') return {x: -go * 0.05, y: 0, r: -back * 0.1 + go * 0.12, sx: 1 + back * 0.17 - go * 0.1, sy: 1 + back * 0.08 - go * 0.04};
    if (m === 'fouet') return {x: go * 0.08, y: -go * 0.08, r: Math.sin(q * Math.PI * 2) * 0.16 * (1 - q), sx: 1 - go * 0.12, sy: 1 + go * 0.15};
    return {x: go * 0.14 - back * 0.05, y: 0, r: go * 0.12, sx: 1, sy: 1};
  }
  /* où est l'objet : k de 0 à 1 */
  function at(t, s, p, k, c) {
    if (t.v === 'chute') return {x: p.x + (s.sd || 0) * c * 0.3 * (1 - k), y: p.y - c * 1.25 * (1 - k * k)};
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
GardeFx.ruban(cx, q => at(t, s, p, q, c), k, t.v === 'droit' || t.v === 'aile' ? 0.22 : 0.34, z * (t.v === 'droit' ? 0.4 : 0.27), col);
    if (im) { const u = a, y = z, q = k, g = c * t.z * 1.5; cx.save(); cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = 0.5; cx.drawImage(GardeFx.grain(col), a.x - g * 0.6, a.y - g * 0.6, g * 1.2, g * 1.2); cx.restore(); cx.save(); cx.translate(u.x, u.y); cx.rotate(spin(q)); const e = larg(q) || 0.01; /* il s'étire dans le sens de sa course */ cx.scale(e, 1); cx.drawImage(im, -y / 2, -y / 2, y, y); cx.restore(); }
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
      cx.save(); cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = 0.8; cx.drawImage(GardeFx.halo(t.v === 'rayon' && n > 5 ? '#ffd8a8' : t.c[n >> 1]), 0, -w * 2, l, w * 4); cx.restore();
      for (let j = 0; j < n; j++) lame(j / n * 2 - 1, (j + 1) / n * 2 - 1, t.c[j]); lame(-0.14, 0.14, '#fff');
      /* reflets qui courent dans la lumière, puis l'éclat au bout */
      cx.fillStyle = '#fff'; for (let j = 0; j < 4; j++) { const x = ((j / 4 + k * 1.7) % 1) * l, y = Math.sin(j * 5 + k * 9) * w * 0.7, r = w * 0.16; cx.beginPath(); cx.moveTo(x - r * 2.4, y); cx.lineTo(x, y - r * 0.6); cx.lineTo(x + r * 2.4, y); cx.lineTo(x, y + r * 0.6); cx.fill(); }
      const q = cx.createRadialGradient(l, 0, 0, l, 0, w * 1.5); q.addColorStop(0, '#fff'); q.addColorStop(0.3, t.c[n >> 1]); q.addColorStop(1, 'rgba(255,255,255,0)'); cx.globalCompositeOperation = 'lighter'; cx.fillStyle = q; cx.beginPath(); cx.arc(l, 0, w * 1.5, 0, 7); cx.fill();
    },
    /* giclée : une langue de liquide au bord ondulé, plus épaisse devant, foncée dessous et claire dessus, avec quelques gouttes qui s'en détachent */
    jet(cx, s, p, k, c, im, t, z) {
      const co = t.vif ? t.c[Math.abs(Math.round(s.x + s.y)) % t.c.length] : t.c[0], n = 14, kt = Math.min(1, k * 1.25), kq = Math.max(0, k * 1.25 - 0.42), P = []; if (kq >= 1) return; for (let j = 0; j <= n; j++) P.push(at(t, s, p, kq + (kt - kq) * j / n, c));
      const g = z * (s.cr ? 1.3 : 1), larg = j => g * (0.12 + 1.05 * Math.pow(j / n, 1.5)) * (1 + 0.24 * Math.sin(j * 1.5 - k * 26)) * (j === n ? 0.75 : 1);
      const lame = (f, e, dy) => { const L = [], R = []; P.forEach((q, j) => { const A = P[Math.max(0, j - 1)], B = P[Math.min(n, j + 1)], h = Math.hypot(B.x - A.x, B.y - A.y) || 1, w = larg(j) * e, nx = -(B.y - A.y) / h, ny = (B.x - A.x) / h; L.push([q.x + nx * w, q.y + ny * w + dy]); R.push([q.x - nx * w, q.y - ny * w + dy]); }); const F = L.concat(R.reverse()), m = F.length; cx.fillStyle = f; cx.beginPath(); cx.moveTo((F[0][0] + F[m - 1][0]) / 2, (F[0][1] + F[m - 1][1]) / 2); for (let j = 0; j < m; j++) { const a = F[j], b = F[(j + 1) % m]; cx.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); } cx.fill(); };
      const [r, v, b] = GardeFx.rvb(co), ton = f => `rgb(${[r, v, b].map(x => Math.round(f < 1 ? x * f : x + (255 - x) * (f - 1))).join()})`;
      lame(ton(0.45), 1.18, 1.5); lame(ton(0.8), 1, 0.6); lame(ton(1.12), 0.72, -g * 0.12); cx.globalAlpha = 0.85; lame(ton(1.75), 0.2, -g * 0.42); cx.globalAlpha = 1;
      for (let j = 0; j < 5; j++) { const q = kt - 0.05 - j * 0.09; if (q <= 0) continue; const u = at(t, s, p, q, c), a = j * 2.3 + (s.sd || 1), e = c * (0.13 + 0.1 * k), y = g * (0.42 - j * 0.045); cx.drawImage(GardeFx.goutte(co), u.x + Math.cos(a) * e - y, u.y + Math.sin(a) * e - y, y * 2, y * 2); }
    },
    /* arcs de son qui grandissent en avançant */
onde(cx, s, p, k, c, im, t, z) { const d = Math.atan2(p.y - s.y, p.x - s.x), I = GardeFx.croissant(t.c[0]); for (let j = 2; j >= 0; j--) { const q = k - j * 0.13; if (q <= 0) continue; const r = z * (0.75 + q * 0.9); cx.save(); cx.globalAlpha = 1 - j * 0.3; cx.translate(s.x + (p.x - s.x) * q, s.y + (p.y - s.y) * q); cx.rotate(d + Math.sin(q * 12) * 0.06); cx.drawImage(I, -r * 0.8, -r / 2, r, r); cx.restore(); } }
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
    cristal: {a: [[0.4, '#e8f4ff', 4]], e: [['#fff3c8', 6, 200, 3.6, 0]]},
    peinture: {b: [['#ff5f8a', 5, 160, 5], ['#ffd23f', 5, 140, 5], ['#4fc3ff', 5, 150, 5]]}
  };
  let fort = -9e9, fortC = -9e9;
  /* L'impact : liste d'éclats à ajouter ; fx = {burst, ring, spark} donnés par garde-ui.js */
  function hit(k, p, c, fx, cr, dir) {
    if (fx.gl && GardeGL.ok()) {
      const e = E[k], g = cr ? 1.4 : e.l ? 1.12 : 0.88, n0 = performance.now(), D = Math.random, plein = n0 - fort < 170;   /* plusieurs coups au même endroit : un seul grand éclat, les autres ne lancent que des étincelles */
      if (cr ? n0 - fortC < 140 : plein) { if (!cr) return; } if (cr) fortC = n0;   /* dix coups au même endroit : un seul éclat net, pas une boule blanche */
      if (!plein || cr) { fort = n0; fx.gl({t: 'gerbe', f: [0, 2, 4, 3][e.i] || 0, x: p.x, y: p.y, w: c * 0.48 * g, h: c * 0.48 * g, r: dir || 0, c: e.c, d: e.d, s: D()}, cr ? 0.34 : 0.26); if (e.l || cr) fx.gl({t: 'souffle', x: p.x, y: p.y + c * 0.1, w: c * 0.56 * g, h: c * 0.36 * g, c: e.c, d: e.d, s: D(), a: 0.85}, 0.3); if (e.l) fx.shake(k === 'blaireau' ? 5 : 2); }
      if (k === 'phoque' && !plein) fx.gl({t: 'pics', x: p.x, y: p.y, w: c * 0.55, h: c * 0.55, c: e.c, d: e.d, s: D()}, 0.45);   /* la boule de neige laisse ses cristaux */
      if (!plein || cr) fx.burst(p.x, p.y, e.c, cr ? 5 : 2, 140 * g, c * 0.06);   /* des morceaux qui retombent */
      fx.gl({t: 'lueur', x: p.x, y: p.y, w: c * 0.5, h: c * 0.5, c: e.c, a: plein ? 0.2 : 0.45}, 0.12); const b = D() * 6.28, n = cr ? 5 : 0; for (let j = 0; j < n; j++) fx.trait(p.x, p.y, b + j / n * 6.283 + D() * 0.6, (120 + D() * 130) * g, c * (0.055 + D() * 0.04), e.c); return; }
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
  return {T, E, vol, move, fly, hit, nu, src: k => `assets/garde/tirs/${k}.webp`};
})();
