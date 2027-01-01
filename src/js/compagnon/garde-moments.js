/* ---------- La Garde du Refuge : les grands moments d'une partie (30 déc. 2026, comparés image par image avec un vrai duel du jeu modèle) ----------
   Rien ici ne touche au moteur. garde-ui.js appelle ces fonctions avec cx (le dessin), les temps en secondes et la grosseur d'une case.
   pose : l'arrivée d'un familier (anneau sur la case, il tombe du ciel, il s'écrase dans la poussière). plus : « Plus fort! » sur chaque familier renforcé.
   aspire et portail : le Refuge tombé, un portail avale ses familiers un par un. boule : le boss de la manche, tiré comme à la loterie puis nommé. */
const GardeMoments = (() => {
  const TOMBE = 0.3, POSE = 0.52;
  /* q = temps depuis l'invocation ; rend {h : hauteur en cases, z : grosseur, sx, sy, a : visible, sol : vient de toucher} */
  function pose(q) {
    if (q < 0.08) return {h: 2, z: 1.3, sx: 1, sy: 1, a: 0};
    if (q < TOMBE) { const k = (q - 0.08) / (TOMBE - 0.08); return {h: 1.9 * (1 - k * k), z: 1.32 - 0.32 * k * k, sx: 0.94, sy: 1.08, a: Math.min(1, k * 4)}; }
    if (q < POSE) { const k = (q - TOMBE) / (POSE - TOMBE), e = Math.cos(k * Math.PI * 1.5) * (1 - k); return {h: 0, z: 1, sx: 1 + e * 0.24, sy: 1 - e * 0.26, a: 1}; }
    return null;
  }
  /* l'anneau doré qui annonce la case */
  function anneau(cx, x, y, c, q) { if (q < 0 || q > TOMBE + 0.05) return; const k = Math.min(1, q / 0.16); cx.save(); cx.globalAlpha = Math.min(1, (TOMBE + 0.05 - q) * 8); cx.lineWidth = c * 0.075; cx.strokeStyle = '#7a5a10'; cx.beginPath(); cx.ellipse(x, y + 1.5, c * 0.34 * k, c * 0.25 * k, 0, 0, 7); cx.stroke(); cx.strokeStyle = '#ffe75a'; cx.beginPath(); cx.ellipse(x, y, c * 0.34 * k, c * 0.25 * k, 0, 0, 7); cx.stroke(); cx.restore(); }
  /* q de 0 à 1 ; im = le mot déjà peint (GardeMap.text) */
  function plus(cx, x, y, c, q, im) {
    const z = q < 0.18 ? 0.3 + q / 0.18 * 0.95 : q < 0.3 ? 1.25 - (q - 0.18) / 0.12 * 0.25 : 1, a = q > 0.75 ? (1 - q) * 4 : 1, yy = y - c * 0.5 - q * c * 0.14;   /* au-dessus du familier, jamais sur son visage */
    cx.save(); cx.globalAlpha = Math.max(0, a); cx.lineJoin = 'round';
    for (let j = 0; j < 3; j++) { const m = (q * 2.2 + j / 3) % 1, w = c * (j === 1 ? 0.2 : 0.13), X = x + (j - 1) * c * 0.33, Y = yy - c * 0.12 - m * c * 0.42; cx.globalAlpha = Math.max(0, a) * (1 - m); cx.fillStyle = '#ffd23e'; cx.strokeStyle = '#7a3a06'; cx.lineWidth = 3; cx.beginPath(); cx.moveTo(X, Y - w); cx.lineTo(X + w, Y); cx.lineTo(X + w * 0.45, Y); cx.lineTo(X + w * 0.45, Y + w * 0.9); cx.lineTo(X - w * 0.45, Y + w * 0.9); cx.lineTo(X - w * 0.45, Y); cx.lineTo(X - w, Y); cx.closePath(); cx.stroke(); cx.fill(); }
    if (!im) { cx.restore(); return; } cx.globalAlpha = Math.max(0, a); const k = Math.min(1, c * 0.98 / im.w) * z; cx.drawImage(im, x - im.w * k / 2, yy - im.b * k + c * 0.14, im.w * k, im.h * k); cx.restore();
  }
  /* le familier i est avalé : t = secondes depuis la chute du Refuge */
  function aspire(t, i) { const k = Math.max(0, Math.min(1, (t - 0.75 - i * 0.045) / 0.4)); return {k: k * k, z: 1 - 0.85 * k * k, r: k * k * 5}; }
  function portail(cx, x, y, c, t) {
    const k = t < 0.3 ? 0 : t < 0.65 ? (t - 0.3) / 0.35 : t < 1.85 ? 1 : Math.max(0, 1 - (t - 1.85) / 0.25); if (k <= 0) return; const r = c * 1.05 * (k < 1 && t < 1 ? k * (1.6 - 0.6 * k) : k);
    if (GardeGL.ok()) { GardeGL.q({t: 'lueur', x, y, w: r * 2.1, h: r * 1.5, c: '#8a35e8', a: 0.9}); GardeGL.q({t: 'etat', f: 6, x, y, w: r * 1.35, h: r * 0.9, s: 0.37, c: '#a04cf0', d: '#1a0638'}); return; }
    cx.save(); cx.translate(x, y); cx.scale(1, 0.62); const q = cx.createRadialGradient(0, 0, 0, 0, 0, r); q.addColorStop(0, '#0d0420'); q.addColorStop(0.42, '#3a0f78'); q.addColorStop(0.75, '#8a35e8'); q.addColorStop(0.9, '#d9a4ff'); q.addColorStop(1, 'rgba(170,90,255,0)'); cx.fillStyle = q; cx.beginPath(); cx.arc(0, 0, r, 0, 7); cx.fill();
    cx.lineCap = 'round'; for (let j = 0; j < 4; j++) { cx.strokeStyle = j % 2 ? 'rgba(236,208,255,.75)' : 'rgba(150,80,240,.9)'; cx.lineWidth = c * 0.05; cx.beginPath(); const a = t * 7 + j * 1.57; for (let n = 0; n < 12; n++) { const R = r * (0.2 + n * 0.055), b = a + n * 0.17; if (n) cx.lineTo(Math.cos(b) * R, Math.sin(b) * R); else cx.moveTo(Math.cos(b) * R, Math.sin(b) * R); } cx.stroke(); }
    cx.restore();
  }
  /* t : secondes depuis le début de la pause, T : sa durée. L = tous les boss possibles, K = ceux qui viennent ; face(k, x, y, r) dessine un portrait, mot(s, z) rend un texte peint */
  function boule(cx, x, y, t, T, L, K, face, mot, nom) {
    if (t < 0.25 || t > T) return; const q = t - 0.25, fin = T - 0.25, stop = 1.25, k = q < 0.22 ? q / 0.22 * (1.5 - 0.5 * q / 0.22) : t > T - 0.22 ? Math.max(0, (T - t) / 0.22) : 1, n = K.length, r = (n > 1 ? 27 : 35) * k, ok = q > stop, saut = ok ? Math.max(0, 1 - (q - stop) / 0.25) : 0; if (r < 2) return;
    cx.save(); K.forEach((kd, j) => { const X = x + (j - (n - 1) / 2) * 68 * k, R = r * (1 + saut * 0.22);
      if (ok) { cx.save(); cx.translate(X, y); cx.rotate(t * 0.6); cx.fillStyle = 'rgba(255,214,90,.55)'; for (let m = 0; m < 10; m++) { cx.rotate(0.6283); cx.beginPath(); cx.moveTo(-R * 0.12, 0); cx.lineTo(-R * 0.3, -R * 1.65); cx.lineTo(R * 0.3, -R * 1.65); cx.lineTo(R * 0.12, 0); cx.fill(); } cx.restore(); }
      cx.fillStyle = '#17112e'; cx.beginPath(); cx.arc(X, y + 2, R + 7, 0, 7); cx.fill(); cx.fillStyle = '#ffc94d'; cx.beginPath(); cx.arc(X, y, R + 4.5, 0, 7); cx.fill();
      const pas = q < 0.7 ? q / 0.075 : 0.7 / 0.075 + (q - 0.7) / 0.15; face(ok ? kd : L[(Math.floor(pas) + j * 3) % L.length], X, y, R); cx.fillStyle = 'rgba(255,255,255,.35)'; cx.beginPath(); cx.ellipse(X - R * 0.32, y - R * 0.55, R * 0.34, R * 0.16, -0.5, 0, 7); cx.fill(); });
    if (ok && t < fin + 0.25) { const s = n > 1 ? n + ' boss' : nom(K[0]), im = mot(s, 21), z = 1 + saut * 0.3; cx.globalAlpha = k; { const w = im.w * z + 22, h = 30; cx.fillStyle = '#17112e'; cx.beginPath(); cx.roundRect ? cx.roundRect(x - w / 2, y + r + 5, w, h, 15) : cx.rect(x - w / 2, y + r + 5, w, h); cx.fill(); cx.strokeStyle = '#ffc94d'; cx.lineWidth = 2.5; cx.stroke(); } cx.drawImage(im, x - im.w * z / 2, y + r + 12 - im.b * z + 16, im.w * z, im.h * z); }
    cx.restore();
  }
  /* Le verdict, en travers de l'écran dès que le dernier cœur tombe : or et confettis, ou ardoise. t = secondes depuis la chute */
  /* Un cadre peint étiré, comme border-image : s = le coin dans l'image, b = sa taille à l'écran */
  function cadre(cx, im, x, y, w, h, s, b) { const I = im.naturalWidth, J = im.naturalHeight, X = [0, s, I - s, I], Y = [0, s, J - s, J], P = [x, x + b, x + w - b, x + w], Q = [y, y + b, y + h - b, y + h]; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) cx.drawImage(im, X[i], Y[j], X[i + 1] - X[i], Y[j + 1] - Y[j], P[i], Q[j], P[i + 1] - P[i] + 0.3, Q[j + 1] - Q[j] + 0.3); }
  function verdict(cx, x, y, t, gagne, W, H, mot, s, ruban) {
    if (t < 0.12) return; const q = t - 0.12, k = Math.min(1, q / 0.24), z = k < 1 ? 0.4 + 0.6 * (1 + 2.6 * Math.pow(k - 1, 3) + 1.6 * Math.pow(k - 1, 2)) : 1 + 0.012 * Math.sin(q * 5), h = 84 * z;
    cx.save(); cx.globalAlpha = (gagne ? 0.6 : 0.66) * k; cx.fillStyle = '#0d0a28'; cx.fillRect(0, 0, W, H); cx.globalAlpha = 1;
    if (gagne) { cx.save(); cx.globalCompositeOperation = 'lighter'; cx.translate(x, y); cx.rotate(q * 0.25); const R = Math.min(W * 0.62, H * 0.3) * k, g0 = cx.createRadialGradient(0, 0, W * 0.05, 0, 0, Math.max(1, R)); g0.addColorStop(0, 'rgba(255,226,140,.62)'); g0.addColorStop(0.45, 'rgba(255,214,190,.2)'); g0.addColorStop(1, 'rgba(120,110,255,0)'); cx.fillStyle = g0; for (let i = 0; i < 14; i++) { cx.rotate(Math.PI / 7); const l = 0.1 + 0.05 * Math.sin(i * 2.3 + q * 2); cx.beginPath(); cx.moveTo(0, 0); cx.lineTo(-R * l, -R); cx.lineTo(R * l, -R); cx.fill(); } cx.restore(); }   /* des rayons de lumière qui s'éteignent, plus des lames pleines au bout coupé */
    if (ruban) { const w = Math.min(W * 1.06, 520) * z, rh = w * ruban.naturalHeight / ruban.naturalWidth * 1.18, im = mot(s, 44), f = Math.min(1, w * 0.5 / im.w) * z; cx.save(); cx.shadowColor = 'rgba(10,6,30,.7)'; cx.shadowBlur = 18; cx.shadowOffsetY = 8; cx.drawImage(ruban, x - w / 2, y - rh * 0.46, w, rh); cx.restore(); cx.drawImage(im, x - im.w * f / 2, y - im.h * f / 2 - rh * 0.05, im.w * f, im.h * f); } else {
    /* un grand coup de pinceau, plein au milieu et effilé aux bords (avant : une bande plate au trait blanc) */
    const bande = (m, st) => { cx.fillStyle = st; cx.beginPath(); const n = 26, larg = (u, c) => (h / 2 + m) * (0.5 + 0.5 * Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, u))), 0.45)) + 3.2 * Math.sin(u * 31 + c) * z; for (let i = 0; i <= n; i++) cx.lineTo(W * i / n, y - larg(i / n, 1)); for (let i = n; i >= 0; i--) cx.lineTo(W * i / n, y + larg(i / n, 4)); cx.closePath(); cx.fill(); };
    const cl = gagne ? ['#ffcf68', '#f2a132', '#c9651a'] : ['#7d84a8', '#5b6288', '#3f4566'], g = cx.createLinearGradient(0, y - h / 2, 0, y + h / 2); cl.forEach((c, i) => g.addColorStop(i / 2, c)); bande(5, '#17112e'); bande(0, g);
    cx.lineCap = 'round'; for (let i = 0; i < 12; i++) { const v = Math.abs(Math.sin(i * 91.7)), yy = y + (i / 11 - 0.5) * h * 0.72, x0 = W * (0.06 + 0.5 * v), L = W * (0.16 + 0.3 * Math.abs(Math.sin(i * 37.1))); cx.strokeStyle = i % 2 ? cl[0] : cl[2]; cx.globalAlpha = 0.34; cx.lineWidth = 2 + 4 * v; cx.beginPath(); cx.moveTo(x0, yy); cx.quadraticCurveTo(x0 + L / 2, yy - 3, Math.min(W * 0.95, x0 + L), yy + 1); cx.stroke(); } cx.globalAlpha = 1;
    const im = mot(s, 50), f = Math.min(1, (W - 40) / im.w) * z; cx.drawImage(im, x - im.w * f / 2, y - im.h * f / 2, im.w * f, im.h * f);
    }
    if (gagne) for (let i = 0; i < 46; i++) { const r = j => { const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5; return v - Math.floor(v); }, a = -Math.PI * (0.05 + 0.9 * r(1)), v = 260 + 380 * r(2), px = x + (r(3) - 0.5) * W * 0.7 + Math.cos(a) * v * q * 0.55, py = y + Math.sin(a) * v * q + 420 * q * q, c = 5 + 6 * r(4); if (py > H + 20) continue; cx.save(); cx.translate(px, py); cx.rotate(q * (4 + 6 * r(5)) + i); cx.scale(1, Math.cos(q * 9 + i)); cx.fillStyle = ['#ffd23e', '#ff5a7a', '#4fc3ff', '#7be05a', '#c77bff'][i % 5]; cx.fillRect(-c / 2, -c / 3, c, c * 0.66); cx.restore(); }
    cx.restore();
  }
  /* Le pouvoir du héros balaie le chemin : une lame de lumière, pleine à l'avant et effilée derrière (elle remplace des cercles qui ressemblaient à un ressort). k : 0 à 1 ; at(p) : le chemin */
  function lame(cx, at, k, c, col) {
    const tete = k * 1.35, L = 0.34, N = 34, T = [], larg = q => q < 0.13 ? Math.sqrt(1 - Math.pow(1 - q / 0.13, 2)) : Math.pow(1 - (q - 0.13) / 0.87, 1.25); for (let j = 0; j <= N; j++) { const u = tete - L * j / N; if (u >= 0 && u <= 1) { const p = at(u); T.push({x: p.x, y: p.y, w: larg(j / N)}); } } if (T.length < 3) return;
    const trait = (z, st, a) => { const n = T.map((p, i) => { const q = T[Math.max(0, i - 1)], r = T[Math.min(T.length - 1, i + 1)], l = Math.hypot(r.x - q.x, r.y - q.y) || 1; return [(q.y - r.y) / l, (r.x - q.x) / l]; }); cx.globalAlpha = a; cx.fillStyle = st; cx.beginPath(); T.forEach((p, i) => cx.lineTo(p.x + n[i][0] * p.w * z, p.y + n[i][1] * p.w * z)); for (let i = T.length - 1; i >= 0; i--) cx.lineTo(T[i].x - n[i][0] * T[i].w * z, T[i].y - n[i][1] * T[i].w * z); cx.closePath(); cx.fill(); };
    cx.save(); trait(c * 0.56, '#17112e', 0.85); trait(c * 0.47, col, 0.95); trait(c * 0.3, '#fff2c8', 0.85); trait(c * 0.15, '#fff', 1);
    for (let j = 0; j < 9; j++) { const u = tete - L * (0.25 + j * 0.11), v = (k * 3.3 + j * 0.37) % 1; if (u < 0 || u > 1) continue; const p = at(u), a = j * 2.4, r = c * (0.2 + 0.5 * v), z = c * 0.09 * (1 - v); cx.globalAlpha = 1; cx.fillStyle = '#17112e'; cx.beginPath(); cx.arc(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r, z + 1.5, 0, 7); cx.fill(); cx.fillStyle = j % 2 ? '#fff' : col; cx.beginPath(); cx.arc(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r, z, 0, 7); cx.fill(); }
    const h = T[Math.min(3, T.length - 1)]; if (tete <= 1) { const z = c * 2.6, q = GardeMap.glow(col); cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = 0.9; cx.drawImage(q, h.x - z / 2, h.y - z / 2, z, z); } cx.restore();
  }
  /* Un boss battu. t : secondes ; h : sa hauteur ; corps() le dessine ; bang() joue une fois, quand il éclate. Rend faux quand c'est fini */
  const GONFLE = 0.42;
  function eclate(cx, x, y, h, t, corps, bang, m) {
    if (t < GONFLE) { const k = t / GONFLE, z = 1 + 0.28 * k * k, d = h * 0.035 * k; cx.save(); cx.translate(x + Math.sin(t * 95) * d, y + Math.cos(t * 83) * d); cx.scale(z, z); cx.translate(-x, -y); corps(); cx.restore();
      cx.save(); cx.translate(x, y); cx.globalCompositeOperation = 'lighter'; const n = Math.ceil(k * 7); for (let j = 0; j < n; j++) { const a = j * 2.4 + 0.5, q = Math.min(1, (k * 7 - j)), L = h * (0.5 + 0.7 * k) * q; cx.save(); cx.rotate(a); { const q2 = cx.createLinearGradient(0, 0, Math.max(1, L), 0); q2.addColorStop(0, 'rgba(255,244,205,.8)'); q2.addColorStop(0.45, 'rgba(255,214,130,.3)'); q2.addColorStop(1, 'rgba(255,190,90,0)'); cx.fillStyle = q2; } cx.beginPath(); cx.moveTo(0, 0); cx.lineTo(L, -L * 0.13); cx.lineTo(L, L * 0.13); cx.closePath(); cx.fill(); cx.restore(); }
      const g = GardeMap.glow('#fff0b8'), r = h * (0.5 + 1.3 * k * k); cx.globalAlpha = 0.3 + 0.7 * k; cx.drawImage(g, -r / 2, -r / 2, r, r); cx.restore(); return true; }
    if (!m.bang) { m.bang = 1; bang(); } const q = (t - GONFLE) / 0.5; if (q >= 1) return false; const e = 1 - Math.pow(1 - q, 3);
    cx.save(); cx.globalCompositeOperation = 'lighter'; { const g = GardeMap.glow('#fff0b8'), r = h * (2.2 + 1.4 * e); cx.globalAlpha = Math.pow(1 - q, 2); cx.drawImage(g, x - r / 2, y - r / 2, r, r); } cx.globalCompositeOperation = 'source-over';
    if (q < 0.2) { cx.globalAlpha = 1 - q / 0.2; cx.fillStyle = '#fff'; cx.beginPath(); for (let j = 0; j < 20; j++) { const R = h * (j % 2 ? 0.45 : 1.15) * (0.6 + e), a = j * Math.PI / 10; cx.lineTo(x + Math.cos(a) * R, y + Math.sin(a) * R); } cx.closePath(); cx.fill(); } cx.restore(); return true;
  }
  return {cadre, lame, eclate, pose, anneau, plus, verdict, aspire, portail, boule, TOMBE, FIN: 2300};
})();
