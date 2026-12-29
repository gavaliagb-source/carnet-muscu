/* Voir ce qui bouge chez les familiers (réglages RIG de src/js/compagnon/mouvement.js), avant de publier.
   python3 -m http.server 8770   puis   NODE_PATH=$(npm root -g) node scripts/mouvement-voir.js <dossier> [nom-âge …]     (sans nom : les 60)
   Écrit <dossier>/voir-1.jpg, voir-2.jpg… Une ligne par image : ce qui bouge en couleur à la taille du jeu (96), pareil en grand (256), repos x 2, coup x 2.
   Rouge = la tête. Bleu, orange, vert, violet, jaune = chaque partie libre (l). Vert d'eau = zone souple (a). Gris = ne bouge pas. */
const {chromium} = require('playwright'), fs = require('fs'), path = require('path');
const [out, ...A] = process.argv.slice(2); if (!out) { console.log('Usage : node scripts/mouvement-voir.js <dossier> [nom-âge …]'); process.exit(1); }
(async () => {
  const b = await chromium.launch(), p = await b.newPage(); p.on('pageerror', e => console.log(e.message)); await p.goto('http://localhost:8770/fam/');
  await p.addScriptTag({content: fs.readFileSync(path.join(__dirname, '../src/js/compagnon/mouvement.js'), 'utf8').replace('const FamMove', 'window.FamMove')});
  const r = await p.evaluate(async A => {
    const Z = 256, PAR = 6, COL = [[0, 160, 255], [255, 140, 0], [0, 190, 80], [200, 0, 220], [240, 210, 0]], res = []; if (!A.length) for (const n of Object.keys(FamMove.RIG)) for (let s = 1; s < 4; s++) A.push(n + '-' + s);
    const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
    const paint = (R, K, F, px, N) => { const t = cv(N, N), g = t.getContext('2d'), d = g.createImageData(N, N);
      for (let i = 0; i < N * N; i++) { const o = ((i / N | 0) * 4 * N + (i % N) * 2) * 4, l = (px[o] * 0.3 + px[o + 1] * 0.6 + px[o + 2] * 0.1) * 0.5 + 110; let C = [l, l, l]; const w = F[1].vx[i]; if (w > 0 && R.m !== 0) C = [l + (255 - l) * w * 0.7, l * (1 - w * 0.75), l * (1 - w * 0.75)];
        K.parts.forEach((e, a) => { if (e.M[i]) { const z = 0.35 + 0.6 * e.v[i]; C = C.map((v, j) => v * (1 - z) + COL[a % 5][j] * z); } });
        (R.a || []).forEach((e, a) => { const f = F[3 + a * 2], h = F[4 + a * 2], m = Math.min(1, (Math.hypot(f.vx[i], f.vy[i]) + Math.hypot(h.vx[i], h.vy[i])) / Math.abs(e[5])); if (m > 0.05) C = [C[0] * (1 - m * 0.6), C[1] * (1 - m * 0.3) + 60 * m, C[2] * (1 - m * 0.3) + 60 * m]; }); d.data.set([...C, px[o + 3]], i * 4); }
      g.putImageData(d, 0, 0); return t; };
    for (let q = 0; q < A.length; q += PAR) { const L = A.slice(q, q + PAR), c = cv(Z * 6, Z * L.length), g = c.getContext('2d'); g.fillStyle = '#cdc8d7'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#fff'; g.fillRect(0, 0, Z * 2, c.height);
      for (let k = 0; k < L.length; k++) { const [n, s] = L[k].split('-'), im = new Image(); im.src = '/fam/' + L[k] + '.webp'; await im.decode(); const R = FamMove.RIG[n][s - 1]; let F, K;
        [96, Z].forEach((N, x) => { F = FamMove._fields(R, N); K = FamMove.split(im, N, R); g.drawImage(paint(R, K, F, FamMove.pixels(im, N * 2), N), x * Z, k * Z, Z, Z); });
        const t = cv(Z, Z), tg = t.getContext('2d'), buf = tg.createImageData(Z, Z); [[0.25, -1], [0.75, -1], [0, 0], [0, 0.33]].forEach(([f, h], j) => { FamMove.warp(F, FamMove._pose(R, f, h, FamMove.dir(n, +s)), K, Z, tg, 0, 0, buf); g.drawImage(t, (j + 2) * Z, k * Z); });
        g.fillStyle = '#c00'; g.font = 'bold 18px sans-serif'; g.fillText(L[k] + (K.parts.length === (R.l || []).length ? '' : ' : PARTIE INTROUVABLE'), 6, k * Z + 20); }
      res.push(c.toDataURL('image/jpeg', 0.88)); }
    return res; }, A);
  fs.mkdirSync(out, {recursive: true}); r.forEach((u, i) => fs.writeFileSync(path.join(out, `voir-${i + 1}.jpg`), Buffer.from(u.split(',')[1], 'base64'))); console.log(`${r.length} images dans ${out}`); await b.close();
})();
