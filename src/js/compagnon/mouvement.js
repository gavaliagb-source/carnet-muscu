/* Familiers en mouvement (28 déc. 2026, demande du propriétaire) : chaque image fixe (fam/<nom>-<âge>.webp) est pliée par le code, sans nouvelle image ni morceau découpé.
   Une seule image se déforme en douceur, donc rien n'est caché derrière et rien ne peut apparaître en double.
   RIG[nom][âge - 1] = {h: la tête (ou le haut du corps), m: ampleur de la tête, a: les parties souples}, tout en fraction de l'image :
     h = [pivot x, y, centre x, y, longueur de la transition, demi-largeur, rayon autour du centre au-delà duquel rien ne suit (facultatif)] ;
     a = [racine x, y, bout x, y, demi-largeur, ampleur, retard du bout (0 = rigide comme une aile), tours par cycle, bord net (facultatif : largeur du fondu, pour un petit objet collé à autre chose)].
   bake() prépare un petit film (FN poses au repos, FA pour un coup) par familier et par âge, quelques millisecondes à la fois ; draw() le joue. */
const FamMove = (() => {
  const B = (m = 1) => ({h: [0.5, 0.85, 0.5, 0.4, 0.55, 0.7], m});
  const FL = (x, y) => [x, y, x, y - 0.09, 0.04, 0.012, 1, 3];
  const RIG = {
    renuit: [{h: [0.42, 0.58, 0.42, 0.35, 0.2, 0.4], a: [[0.72, 0.8, 0.85, 0.63, 0.1, 0.035, 1.5, 1]]}, {h: [0.3, 0.55, 0.3, 0.28, 0.17, 0.24], a: [[0.7, 0.52, 0.84, 0.26, 0.15, 0.042, 1.6, 1]]}, {h: [0.3, 0.43, 0.24, 0.2, 0.12, 0.26], a: [[0.68, 0.52, 0.92, 0.68, 0.17, 0.036, 1.8, 1]]}],
    follet: [{...B(), a: [[0.5, 0.42, 0.66, 0.17, 0.25, 0.034, 2, 2]]}, {...B(), a: [[0.5, 0.4, 0.7, 0.12, 0.28, 0.045, 2, 2]]}, {...B(0.8), a: [[0.5, 0.42, 0.62, 0.12, 0.35, 0.04, 2, 2], [0.55, 0.72, 0.57, 0.9, 0.08, 0.025, 0, 1]]}],
    mousselin: [{...B(), a: [[0.42, 0.3, 0.4, 0.18, 0.1, 0.02, 0.5, 1]]}, {...B(), a: [[0.42, 0.31, 0.41, 0.18, 0.12, 0.02, 0.5, 1]]}, {...B(0.8), a: [[0.46, 0.34, 0.47, 0.12, 0.2, 0.022, 0.5, 1]]}],
    epavine: [{h: [0.5, 0.42, 0.5, 0.22, 0.05, 0.18], m: 0.35, a: [[0.35, 0.8, 0.22, 0.79, 0.07, 0.022, 1, 1], [0.66, 0.8, 0.78, 0.79, 0.07, -0.022, 1, 1]]},
      {...B(0), a: [[0.26, 0.68, 0.08, 0.58, 0.09, 0.026, 1.5, 1], [0.28, 0.76, 0.12, 0.88, 0.07, 0.024, 1.5, 1], [0.79, 0.7, 0.9, 0.6, 0.05, -0.024, 1.2, 1], [0.7, 0.78, 0.88, 0.84, 0.06, -0.024, 1.5, 1], [0.52, 0.8, 0.64, 0.94, 0.07, 0.022, 1.5, 1]]},
      {...B(0), a: [[0.22, 0.62, 0.13, 0.48, 0.055, 0.024, 1.5, 1], [0.28, 0.77, 0.14, 0.87, 0.08, 0.024, 1.5, 1], [0.8, 0.72, 0.88, 0.78, 0.08, -0.024, 1.5, 1], [0.54, 0.78, 0.68, 0.87, 0.07, 0.02, 1.5, 1], [0.29, 0.355, 0.29, 0.465, 0.045, 0.011, 0, 2, 0.018]]}],
    reliquaire: [{h: [0.5, 0.47, 0.5, 0.25, 0.08, 0.5], m: 0.6, a: [FL(0.5, 0.21)]}, {h: [0.5, 0.41, 0.5, 0.2, 0.06, 0.5], m: 0.6, a: [FL(0.45, 0.16), FL(0.57, 0.2)]}, {h: [0.5, 0.445, 0.5, 0.2, 0.06, 0.5], m: 0.45, a: [[0.28, 0.52, 0.2, 0.75, 0.08, 0.022, 1.8, 1], [0.76, 0.52, 0.82, 0.64, 0.06, 0.02, 1.8, 1]]}],
    suiron: [{...B(), a: [[0.5, 0.25, 0.47, 0.13, 0.2, 0.018, 2, 2], [0.27, 0.45, 0.15, 0.4, 0.16, 0.02, 2, 2], [0.7, 0.45, 0.82, 0.45, 0.16, 0.016, 2, 2]]}, {h: [0.36, 0.53, 0.36, 0.3, 0.1, 0.22], m: 0.8, a: [[0.72, 0.6, 0.82, 0.25, 0.14, 0.036, 1.4, 1], [0.55, 0.48, 0.68, 0.43, 0.05, 0.02, 1.8, 2]]}, {h: [0.35, 0.46, 0.35, 0.22, 0.09, 0.18], m: 0.8, a: [[0.74, 0.62, 0.82, 0.24, 0.18, 0.034, 1.3, 1]]}],
    phalene: [{...B(0.45), a: [[0.35, 0.37, 0.26, 0.18, 0.05, 0.012, 0.6, 1, 0.03], [0.53, 0.37, 0.63, 0.18, 0.05, -0.012, 0.6, 1, 0.03], [0.65, 0.47, 0.8, 0.34, 0.12, -0.022, 0, 2]]},
      {h: [0.48, 0.85, 0.48, 0.4, 0.4, 0.1], m: 0.5, a: [[0.35, 0.5, 0.09, 0.28, 0.26, 0.055, 0.5, 2], [0.59, 0.5, 0.91, 0.28, 0.26, -0.055, 0.5, 2]]}, {h: [0.5, 0.75, 0.5, 0.36, 0.35, 0.05], m: 0.5, a: [[0.43, 0.46, 0.06, 0.25, 0.32, 0.06, 0.5, 2], [0.57, 0.46, 0.94, 0.25, 0.32, -0.06, 0.5, 2]]}],
    rouillard: [{...B(0), a: [[0.3, 0.64, 0.31, 0.79, 0.06, 0.012, 0, 2], [0.45, 0.66, 0.45, 0.79, 0.06, -0.012, 0, 2]]}, {h: [0.5, 0.74, 0.5, 0.4, 0.06, 0.34], m: 0.35, a: [[0.3, 0.68, 0.15, 0.8, 0.12, 0.016, 0.5, 2], [0.73, 0.64, 0.86, 0.8, 0.11, -0.016, 0.5, 2], [0.6, 0.76, 0.5, 0.88, 0.1, 0.016, 0, 1]]},
      {...B(0), a: [[0.34, 0.23, 0.17, 0.34, 0.045, 0.02, 1.5, 1, 0.03], [0.22, 0.68, 0.12, 0.88, 0.07, 0.012, 0.5, 2], [0.8, 0.7, 0.88, 0.86, 0.06, -0.012, 0.5, 2]]}],
    mangerouille: [{h: [0.47, 0.54, 0.31, 0.53, 0.1, 0.2, 0.15], m: 0.45}, {h: [0.36, 0.54, 0.21, 0.53, 0.08, 0.16, 0.13], m: 0.6, a: [[0.7, 0.56, 0.94, 0.6, 0.08, 0.036, 1.4, 1]]}, {h: [0.35, 0.55, 0.21, 0.54, 0.08, 0.17, 0.14], m: 0.6, a: [[0.72, 0.56, 0.95, 0.62, 0.08, 0.036, 1.4, 1]]}],
    racinier: [{h: [0.4, 0.46, 0.38, 0.25, 0.12, 0.3], a: [[0.68, 0.5, 0.72, 0.39, 0.06, 0.022, 0.8, 2]]}, {h: [0.38, 0.46, 0.38, 0.25, 0.13, 0.27], a: [[0.67, 0.48, 0.71, 0.39, 0.06, 0.02, 0.8, 2]]}, {h: [0.37, 0.44, 0.37, 0.25, 0.13, 0.36], a: [[0.7, 0.5, 0.73, 0.42, 0.05, 0.018, 0.8, 2]]}],
    meduse: [{...B(0.7), a: [[0.5, 0.5, 0.5, 0.8, 0.22, 0.038, 2.6, 1]]}, {...B(0.7), a: [[0.5, 0.46, 0.5, 0.9, 0.26, 0.042, 3, 1]]}, {...B(0.7), a: [[0.5, 0.48, 0.5, 0.9, 0.3, 0.042, 3, 1]]}],
    larve: [{h: [0.6, 0.52, 0.25, 0.52, 0.3, 0.4], m: 0.55}, {h: [0.6, 0.55, 0.25, 0.55, 0.3, 0.4], m: 0.55, a: [[0.27, 0.37, 0.18, 0.26, 0.04, 0.012, 0.5, 1, 0.03], [0.4, 0.37, 0.46, 0.24, 0.04, -0.012, 0.5, 1, 0.03]]}, {h: [0.55, 0.7, 0.6, 0.3, 0.4, 0.4], a: [[0.3, 0.76, 0.06, 0.82, 0.12, 0.022, 1.2, 1], [0.57, 0.2, 0.6, 0.09, 0.04, 0.018, 0.8, 2], [0.69, 0.22, 0.77, 0.13, 0.04, -0.018, 0.8, 2]]}],
    lutin: [{...B(), a: [[0.75, 0.3, 0.88, 0.2, 0.2, 0.01, 1, 2]]}, {...B(), a: [[0.8, 0.56, 0.91, 0.49, 0.06, 0.022, 0, 2], [0.3, 0.7, 0.25, 0.88, 0.1, 0.014, 0, 1]]}, {h: [0.42, 0.42, 0.42, 0.22, 0.12, 0.2], m: 0.8, a: [[0.55, 0.72, 0.9, 0.78, 0.13, 0.034, 2, 1], [0.48, 0.78, 0.7, 0.95, 0.09, 0.026, 2, 1], [0.18, 0.54, 0.18, 0.76, 0.06, 0.018, 0, 1]]}],
    globelin: [{...B(0), a: [[0.22, 0.44, 0.14, 0.36, 0.05, 0.014, 0.5, 1, 0.02], [0.37, 0.44, 0.5, 0.38, 0.035, -0.012, 0.5, 1, 0.02]]}, {...B(0), a: [[0.25, 0.27, 0.16, 0.16, 0.05, 0.022, 0.8, 2], [0.34, 0.27, 0.35, 0.14, 0.05, -0.022, 0.8, 2], [0.375, 0.64, 0.38, 0.78, 0.05, 0.016, 0.8, 1]]}, {...B(0), a: [[0.19, 0.28, 0.15, 0.1, 0.07, 0.018, 0.8, 1], [0.25, 0.28, 0.35, 0.1, 0.07, -0.018, 0.8, 1], [0.285, 0.67, 0.29, 0.84, 0.05, 0.016, 0.8, 1]]}],
    infusette: [{h: [0.42, 0.6, 0.24, 0.5, 0.18, 0.26, 0.2], m: 0.7}, {h: [0.42, 0.6, 0.24, 0.5, 0.18, 0.26, 0.2], m: 0.7, a: [[0.84, 0.29, 0.86, 0.14, 0.05, 0.028, 3, 2]]}, {h: [0.4, 0.6, 0.2, 0.53, 0.14, 0.18, 0.17], m: 0.8, a: [[0.86, 0.23, 0.86, 0.06, 0.05, 0.028, 3, 2]]}],
    vitrelle: [{h: [0.5, 0.65, 0.5, 0.35, 0.17, 0.24], m: 0.8, a: [[0.32, 0.56, 0.07, 0.48, 0.15, 0.05, 0.4, 3], [0.71, 0.56, 0.93, 0.48, 0.15, -0.05, 0.4, 3]]}, {h: [0.5, 0.57, 0.5, 0.3, 0.11, 0.2], m: 0.8, a: [[0.37, 0.53, 0.05, 0.5, 0.2, 0.055, 0.4, 2], [0.65, 0.53, 0.95, 0.5, 0.2, -0.055, 0.4, 2]]}, {h: [0.52, 0.49, 0.52, 0.25, 0.08, 0.17], m: 0.8, a: [[0.41, 0.5, 0.04, 0.48, 0.25, 0.055, 0.4, 2], [0.63, 0.5, 0.95, 0.48, 0.25, -0.055, 0.4, 2]]}],
    filandre: [{h: [0.56, 0.62, 0.34, 0.42, 0.18, 0.3, 0.23], m: 0.45}, {h: [0.52, 0.56, 0.36, 0.42, 0.15, 0.2, 0.17], m: 0.6, a: [[0.3, 0.6, 0.14, 0.72, 0.1, 0.016, 0.5, 2], [0.75, 0.6, 0.86, 0.72, 0.09, -0.016, 0.5, 2]]}, {h: [0.42, 0.62, 0.67, 0.41, 0.17, 0.24, 0.19], m: 0.6, a: [[0.28, 0.66, 0.14, 0.78, 0.09, 0.014, 0.5, 2], [0.78, 0.66, 0.89, 0.77, 0.08, -0.014, 0.5, 2]]}],
    cirelle: [{h: [0.44, 0.54, 0.27, 0.44, 0.13, 0.2, 0.18], m: 0.55, a: [[0.72, 0.7, 0.9, 0.65, 0.1, 0.042, 1.5, 1], FL(0.59, 0.28)]}, {h: [0.4, 0.54, 0.24, 0.48, 0.1, 0.16, 0.15], m: 0.55, a: [[0.72, 0.62, 0.87, 0.4, 0.14, 0.045, 1.6, 1], FL(0.58, 0.31)]}, {h: [0.36, 0.51, 0.2, 0.45, 0.1, 0.13, 0.13], m: 0.6, a: [[0.87, 0.6, 0.72, 0.86, 0.1, 0.018, 1, 1], FL(0.52, 0.29)]}],
    plumencre: [{...B(), a: [[0.3, 0.6, 0.14, 0.62, 0.1, 0.025, 0.4, 2]]}, {h: [0.52, 0.48, 0.52, 0.27, 0.1, 0.17], a: [[0.38, 0.5, 0.08, 0.3, 0.2, 0.055, 0.5, 2], [0.68, 0.5, 0.92, 0.34, 0.18, -0.055, 0.5, 2], [0.36, 0.72, 0.16, 0.77, 0.08, 0.02, 0.8, 1]]}, {h: [0.55, 0.45, 0.55, 0.27, 0.08, 0.11], a: [[0.44, 0.5, 0.1, 0.12, 0.24, 0.036, 0.5, 2], [0.67, 0.5, 0.9, 0.14, 0.2, -0.036, 0.5, 2], [0.42, 0.76, 0.1, 0.84, 0.1, 0.026, 1.4, 1]]}],
    tictac: [{h: [0.5, 0.53, 0.5, 0.3, 0.14, 0.4], a: [[0.78, 0.84, 0.88, 0.88, 0.08, 0.026, 1.2, 1]]}, {h: [0.5, 0.53, 0.5, 0.3, 0.14, 0.4], a: [[0.76, 0.84, 0.88, 0.88, 0.08, 0.026, 1.2, 1]]}, {h: [0.46, 0.435, 0.46, 0.22, 0.06, 0.32], m: 0.6, a: [[0.76, 0.8, 0.85, 0.37, 0.12, 0.028, 1.2, 1, 0.05]]}]
  };
  /* Côté où regarde chaque image (bébé, jeune, adulte) : -1 gauche, 1 droite, 0 de face. Un coup part toujours de ce côté-là ; dans la Garde, le familier se retourne vers sa cible (jamais s'il est de face). */
  const DIR = {renuit: [-1, -1, -1], follet: [0, 0, 0], mousselin: [0, 0, 0], epavine: [0, -1, -1], reliquaire: [0, 0, 0], suiron: [0, -1, -1], phalene: [-1, 0, 0], rouillard: [-1, -1, 0], mangerouille: [-1, -1, -1], racinier: [-1, -1, -1], meduse: [0, 0, 0], larve: [-1, -1, 1], lutin: [0, 1, 0], globelin: [-1, -1, -1], infusette: [-1, -1, -1], vitrelle: [0, 0, 0], filandre: [-1, -1, 1], cirelle: [-1, -1, -1], plumencre: [1, 1, 1], tictac: [-1, -1, -1]};
  const dir = (n, s) => (DIR[n] || [])[s - 1] || 0;
  const FN = 32, FA = 10, T = 2800, TA = 460, MAX = 32, still = (() => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } })();
  const ss = (x, k) => { x = Math.max(0, Math.min(1, x / k)); return x * x * (3 - 2 * x); };
  /* Champs de déplacement d'une image, calculés une fois : chaque pose est ensuite une simple somme pondérée. */
  function fields(R, N) { const out = []; for (let q = 0; q <= (R.a || []).length; q++) field(R, N, q, out); return out; }
  function field(R, N, part, out) {   /* part 0 = la tête, puis une partie souple à la fois : la préparation se fait par petites bouchées */
    const n = N * N, put = (vx, vy, c) => out.push({vx, vy, c}), H = R.h;
    if (!part) { const [px, py, cx, cy, f, r, lim] = H, L = Math.hypot(cx - px, cy - py), ux = (cx - px) / L, uy = (cy - py) / L, rx = new Float32Array(n), ry = new Float32Array(n), w = new Float32Array(n);
      for (let j = 0, i = 0; j < N; j++) for (let k = 0; k < N; k++, i++) { const x = (k + 0.5) / N - px, y = (j + 0.5) / N - py, d = x * ux + y * uy; if (d <= 0) continue; const q = ss(d, f) * (1 - ss(Math.abs(y * ux - x * uy) - r, 0.12)) * (lim ? 1 - ss(Math.hypot(x + px - cx, y + py - cy) - lim, 0.1) : 1); w[i] = q; rx[i] = -y * q; ry[i] = x * q; }
      const z = new Float32Array(n); put(rx, ry, p => p.hr); put(w, z, p => p.hx); put(z, w, p => p.hy); }
    else { const [px, py, tx, ty, r, am, lag, tr, net] = R.a[part - 1], L = Math.hypot(tx - px, ty - py), ux = (tx - px) / L, uy = (ty - py) / L, ax = new Float32Array(n), ay = new Float32Array(n), bx = new Float32Array(n), by = new Float32Array(n);
      for (let j = 0, i = 0; j < N; j++) for (let k = 0; k < N; k++, i++) { const x = (k + 0.5) / N - px, y = (j + 0.5) / N - py, d = (x * ux + y * uy) / L; if (d <= 0) continue; const q = Math.min(1.25, d), w = Math.pow(q, 1.5) * (1 - ss(Math.abs(y * ux - x * uy) - r, net || 0.05 + r * 0.25)) * (1 - (net ? ss(d - 1, net / L) : ss(d - 1.15, 0.35))) * am; if (!w) continue; const c = w * Math.cos(lag * q), s = -w * Math.sin(lag * q); ax[i] = -uy * c; ay[i] = ux * c; bx[i] = -uy * s; by[i] = ux * s; }
      put(ax, ay, p => Math.sin(p.ph * tr) + p.wh); put(bx, by, p => Math.cos(p.ph * tr)); }
  }
  /* Pose : f = moment du cycle de repos (0 à 1) ; k = moment d'un coup (0 à 1), ou -1 */
  function pose(R, f, k, D = 0) { const a = f * Math.PI * 2, m = R.m == null ? 1 : R.m, d = k >= 0 ? Math.exp(-k * 4.2) * Math.cos(k * 9) : 0;
    return {ph: a, wh: -0.8 * d, hr: m * (0.045 * Math.sin(a) + D * 0.13 * d), hx: D * 0.024 * m * d, hy: m * (0.009 * Math.sin(2 * a + 1) + (D ? 0.016 : Math.min(0.045, R.h[4] * 0.2)) * d)}; }
  /* Plie src (2N x 2N) vers une case N x N de g, sans trame ni couture : chaque point va chercher sa couleur là d'où il vient. */
  let sumX = null, sumY = null;
  function warp(F, p, src, N, g, x0, y0, buf) {
    const c = F.map(e => e.c(p)), S = N * 2, D = buf.data, n = N * N; if (!sumX || sumX.length !== n) { sumX = new Float32Array(n); sumY = new Float32Array(n); } const X = sumX, Y = sumY; X.fill(0); Y.fill(0);
    F.forEach((e, q) => { const a = c[q] * N; if (a) for (let i = 0; i < n; i++) { X[i] += e.vx[i] * a; Y[i] += e.vy[i] * a; } });
    for (let j = 0, i = 0; j < N; j++) for (let k = 0; k < N; k++, i++) {
      /* d'où vient ce point ? on cherche l'endroit q de l'image tel que q + déplacement(q) = ici (quatre approches). Prendre le déplacement mesuré ici même coupait le contour des mentons. */
      let dx = X[i], dy = Y[i]; for (let q = 0; q < 4; q++) { const x = Math.max(0, Math.min(N - 1.01, k - dx)), y = Math.max(0, Math.min(N - 1.01, j - dy)), a = x | 0, b = y | 0, u = x - a, v = y - b, o = b * N + a, w = (1 - u) * (1 - v), w1 = u * (1 - v), w2 = (1 - u) * v, w3 = u * v; dx = X[o] * w + X[o + 1] * w1 + X[o + N] * w2 + X[o + N + 1] * w3; dy = Y[o] * w + Y[o + 1] * w1 + Y[o + N] * w2 + Y[o + N + 1] * w3; }
      dx /= N; dy /= N;
      const x = Math.max(0, Math.min(S - 1.01, (k + 0.5) * 2 - 0.5 - dx * S)), y = Math.max(0, Math.min(S - 1.01, (j + 0.5) * 2 - 0.5 - dy * S)), xi = x | 0, yi = y | 0, fx = x - xi, fy = y - yi, o = (yi * S + xi) * 4, t = i * 4;
      const w0 = (1 - fx) * (1 - fy) * src[o + 3], w1 = fx * (1 - fy) * src[o + 7], w2 = (1 - fx) * fy * src[o + S * 4 + 3], w3 = fx * fy * src[o + S * 4 + 7], A = w0 + w1 + w2 + w3;
      if (A < 1) { D[t + 3] = 0; continue; }
      D[t] = (src[o] * w0 + src[o + 4] * w1 + src[o + S * 4] * w2 + src[o + S * 4 + 4] * w3) / A; D[t + 1] = (src[o + 1] * w0 + src[o + 5] * w1 + src[o + S * 4 + 1] * w2 + src[o + S * 4 + 5] * w3) / A; D[t + 2] = (src[o + 2] * w0 + src[o + 6] * w1 + src[o + S * 4 + 2] * w2 + src[o + S * 4 + 6] * w3) / A; D[t + 3] = A;
    }
    g.putImageData(buf, x0, y0);
  }
  function pixels(im, S) { const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d', {willReadFrequently: true}); g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, S, S); return g.getImageData(0, 0, S, S).data; }
  const films = new Map(); let dead = false;
  const rig = (n, s) => RIG[n] && RIG[n][s - 1];
  /* Film prêt à jouer, ou null tant qu'il se prépare (on dessine alors l'image fixe) */
  function film(n, s, im, size) {
    if (dead || still || !im) return null; const key = n + s; let f = films.get(key);
    if (f) { f.used = performance.now(); return f.i >= FN + FA ? f : null; }
    const R = rig(n, s); if (!R) return null; const N = size;
    const t = performance.now(); if (films.size >= MAX) { let o = null; films.forEach((e, k) => { if (!o || e.used < films.get(o).used) o = k; }); if (t - films.get(o).used < 3000) return null; films.delete(o); }   /* un film encore à l'écran n'est jamais jeté : le familier de trop garde son image fixe */
    films.set(key, {n, s, R, N, i: 0, fi: 0, F: [], im, used: t}); return null;
  }
  /* À appeler une fois par image du jeu : avance la préparation pendant ms millisecondes au plus */
  function bake(ms = 4) {
    if (dead) return; const t0 = performance.now();
    try { for (const f of films.values()) while (f.i < FN + FA) {
      if (!f.src) f.src = pixels(f.im, f.N * 2);
      else if (f.fi <= (f.R.a || []).length) field(f.R, f.N, f.fi++, f.F);
      else if (!f.cv) { f.cv = document.createElement('canvas'); f.cv.width = f.N * 8; f.cv.height = f.N * Math.ceil((FN + FA) / 8); f.g = f.cv.getContext('2d'); f.buf = f.g.createImageData(f.N, f.N); }
      else { warp(f.F, f.i < FN ? pose(f.R, f.i / FN, -1) : pose(f.R, 0, (f.i - FN) / FA, dir(f.n, f.s)), f.src, f.N, f.g, (f.i % 8) * f.N, (f.i >> 3) * f.N, f.buf); f.i++; if (f.i >= FN + FA) f.src = f.g = f.im = null; }
      if (performance.now() - t0 > ms) return; } } catch (e) { dead = true; films.clear(); }
  }
  const clear = () => films.clear();   /* à la fin d'une partie : la mémoire est rendue */
  /* Dessine la pose du moment dans g, comme drawImage. t = temps en ms, at = début du dernier coup (ms), ph = décalage propre à ce familier (0 à 6) */
  function draw(g, f, t, at, ph, x, y, w, h) { const k = (t - at) / TA, i = k >= 0 && k < 1 ? FN + Math.min(FA - 1, (k * FA) | 0) : (((t / T + ph) % 1 + 1) % 1 * FN) | 0; g.drawImage(f.cv, (i % 8) * f.N, (i >> 3) * f.N, f.N, f.N, x, y, w, h); }
  /* Clignement : la même pose pliée depuis l'image aux yeux fermés, calculée sur demande (une par battement) */
  function blink(f, imc, t, ph) { if (!f.blk) { const c = document.createElement('canvas'); c.width = c.height = f.N; f.blk = {cv: c, g: c.getContext('2d'), src: pixels(imc, f.N * 2), i: -1}; } const b = f.blk, i = (((t / T + ph) % 1 + 1) % 1 * FN) | 0; if (b.i !== i) { warp(f.F, pose(f.R, i / FN, -1), b.src, f.N, b.g, 0, 0, f.buf); b.i = i; } return b.cv; }
  /* Grand format (fiche d'un familier) : une seule image, pliée en direct dans un canevas ; toucher = un coup. Rend une fonction d'arrêt. */
  function live(cv, n, s, im, imc, ready) {
    const R = rig(n, s); if (!R) return () => {}; const N = cv.width, g = cv.getContext('2d'); let F, src, sc, buf, on = true, at = -9e9, bl = performance.now() + 1800, last = 0;
    const hit = () => { at = performance.now(); const D = dir(n, s); try { if (!still) cv.animate([{transform: 'none'}, {transform: D ? `translateX(${D * 9}%) rotate(${D * 7}deg)` : 'translateY(-6%) scale(1.06)', offset: 0.25}, {transform: 'none'}], {duration: 420, easing: 'ease-out'}); } catch (e) {} }; cv.addEventListener('pointerdown', hit);
    const step = t => { if (!on) return; if (!cv.isConnected && last) { on = false; return; }
      if (t - last > 30 && im.complete && im.naturalWidth) { try { if (!F) { F = fields(R, N); src = pixels(im, N * 2); buf = g.createImageData(N, N); if (ready) ready(); } last = t; if (t > bl + 140) bl = t + 2200 + Math.random() * 3500; const shut = t > bl && imc && imc.complete && imc.naturalWidth; if (shut && !sc) sc = pixels(imc, N * 2);
        const k = (t - at) / TA; if (!still || k < 1) warp(F, pose(R, still ? 0 : (t / T) % 1, k >= 0 && k < 1 ? k : -1, dir(n, s)), shut ? sc : src, N, g, 0, 0, buf); else if (!step.d) { step.d = 1; warp(F, pose(R, 0, -1), src, N, g, 0, 0, buf); } } catch (e) { on = false; return; } }
      requestAnimationFrame(step); };
    requestAnimationFrame(step); return () => { on = false; };
  }
  return {RIG, DIR, dir, film, bake, draw, blink, live, clear, warp, pixels, _fields: fields, _pose: pose, _films: films};
})();
