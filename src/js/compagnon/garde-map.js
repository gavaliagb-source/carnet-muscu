/* Garde du Refuge : les maps peintes, le chemin, les monstres qui marchent et la forme du socle selon le rang (30 déc. 2026, sorti des pages d'essai et branché dans le vrai jeu).
   Toutes les maps (assets/garde/maps, 756 × 1344, images Gemini) ont la même mise en page : deux plateaux de même taille, chemin en U en haut, en U renversé en bas, une bande au milieu.
   Les mesures ci-dessous sont en pixels de la map ; garde-ui.js les met à l'échelle de l'écran (k) et les décale (ox, oy). */
const GardeMap = (() => {
  const LIST = [{f: 'jardin', n: ['Le jardin du Refuge', 'The Refuge garden'], c: '#16281c'}, {f: 'ruines', n: ['Les ruines runiques', 'The runic ruins'], c: '#1c2616'}, {f: 'forge', n: ['La grande forge', 'The great forge'], c: '#2a120a'},
    {f: 'sommet', n: ['Le sommet gelé', 'The frozen summit'], c: '#2b4560'}, {f: 'ciel', n: ['Les îles du ciel', 'The sky islands'], c: '#c98a8a'}, {f: 'grotte', n: ['La grotte de cristal', 'The crystal cave'], c: '#171335'}];
  const MW = 756, MH = 1344, TOP = {b: [158, 599, 288, 546], p: [95, 662, 602, 232, 236]}, BOT = {b: [158, 599, 798, 1058], p: [95, 662, 748, 1168, 1168]}, MID = 675;
  /* chemin en U aux coins ronds, mesuré une fois : [points, distances] */
  const mk = ([l, r, y, s, e]) => { const g = y > s ? 1 : -1, L = [], co = 58, ad = (a, b) => L.push([a, b]); for (let i = 0; i <= 20; i++) ad(l, s + (y - g * co - s) * i / 20); for (let i = 1; i <= 12; i++) { const a = i / 12 * Math.PI / 2; ad(l + co - co * Math.cos(a), y - g * co + g * co * Math.sin(a)); }
    for (let i = 1; i <= 24; i++) ad(l + co + (r - l - 2 * co) * i / 24, y); for (let i = 1; i <= 12; i++) { const a = i / 12 * Math.PI / 2; ad(r - co + co * Math.sin(a), y - g * co + g * co * Math.cos(a)); } for (let i = 1; i <= 20; i++) ad(r, y - g * co + (e - y + g * co) * i / 20);
    const D = [0]; for (let i = 1; i < L.length; i++) D.push(D[i - 1] + Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1])); return [L, D]; };
  const PT = mk(TOP.p), PB = mk(BOT.p);
  function at(g, p) { const [L, D] = g.path, q = Math.max(0, Math.min(1, p)) * D[D.length - 1]; let i = 1; while (i < D.length - 1 && D[i] < q) i++; const f = (q - D[i - 1]) / (D[i] - D[i - 1] || 1); return {x: g.ox + g.k * (L[i - 1][0] + (L[i][0] - L[i - 1][0]) * f), y: g.oy + g.k * (L[i - 1][1] + (L[i][1] - L[i - 1][1]) * f)}; }
  /* Place la map : hd et bas = ce que les bandeaux de l'écran cachent en haut et en bas. Les deux portails et les deux portes restent visibles. */
  function layout(W, H, hd, bas, solo) {
    const y0 = solo ? 640 : 118, y1 = 1236, k = Math.min((H - hd - bas) / (y1 - y0), W / 664, 1.15), ox = (W - MW * k) / 2 - (378.5 - MW / 2) * k, oy = solo ? H - bas - y1 * k : hd + ((H - hd - bas) - (y1 - y0) * k) / 2 - y0 * k;
    const side = (S, path) => { const [x0, x1, a, b] = S.b, [l, r, yb, ys] = S.p; return {map: 1, k, ox, oy, path, pw: 78 * k, cell: (x1 - x0) / 5 * k, ch: (b - a) / 3 * k, bw: (x1 - x0) * k, bh: (b - a) * k, bx: ox + x0 * k, by: oy + a * k, lx: ox + l * k, rx: ox + r * k, yb: oy + yb * k, y0: oy + ys * k, top: oy + Math.min(yb, ys) * k - 39 * k}; };
    return {a: side(BOT, PB), b: solo ? null : side(TOP, PT), mid: oy + MID * k, k, ox, oy};
  }
  function paint(b, im, L, W, H, m, solo) {
    b.fillStyle = m.c; b.fillRect(0, 0, W, H); if (!im) return; const w = MW * L.k, h = MH * L.k;
    /* écran plus large que la map : la même image, agrandie et sombre, remplit les côtés */
    if (L.ox > 0.5 || L.oy > 0.5 || L.oy + h < H - 0.5) { const s = Math.max(W / MW, H / MH) * 1.15; b.drawImage(im, (W - MW * s) / 2, (H - MH * s) / 2, MW * s, MH * s); b.fillStyle = 'rgba(8,7,26,.55)'; b.fillRect(0, 0, W, H); }
    b.drawImage(im, L.ox, L.oy, w, h);
    if (L.ox > 0.5) { [[L.ox, 1], [L.ox + w, -1]].forEach(([x, d]) => { const g = b.createLinearGradient(x, 0, x + d * 26, 0); g.addColorStop(0, 'rgba(8,7,26,.75)'); g.addColorStop(1, 'rgba(8,7,26,0)'); b.fillStyle = g; b.fillRect(d > 0 ? x : x - 26, 0, 26, H); }); }
    if (solo) { const y = L.oy + 662 * L.k, g = b.createLinearGradient(0, y - 190 * L.k, 0, y + 30 * L.k); g.addColorStop(0, 'rgba(12,10,38,.9)'); g.addColorStop(1, 'rgba(12,10,38,0)'); b.fillStyle = 'rgba(12,10,38,.9)'; b.fillRect(0, 0, W, Math.max(0, y - 190 * L.k)); b.fillStyle = g; b.fillRect(0, y - 190 * L.k, W, 220 * L.k); }
  }

  /* ---------- Monstres : des marionnettes (corps, deux bras, deux jambes) découpées dans assets/garde/marche ---------- */
  const MB = {"m-n":{"w":670,"h":684,"g":[0,0,82,78,62,496,170,550],"d":[84,0,96,84,383,515,470,560],"a":[182,0,120,103,0,228,170,300],"b":[304,0,105,78,460,324,520,420],"c":[411,0,242,310,105,0,0,0]},"m-f":{"w":615,"h":677,"g":[0,0,107,77,24,482,170,540],"d":[109,0,84,87,358,503,410,550],"a":[195,0,130,94,0,240,185,315],"b":[327,0,90,60,402,351,450,415],"c":[419,0,292,311,30,0,0,0]},"m-e":{"w":707,"h":660,"g":[0,0,94,68,75,477,180,520],"d":[96,0,109,94,385,471,470,520],"a":[207,0,153,150,0,129,230,220],"b":[362,0,83,105,541,219,575,330],"c":[447,0,260,282,117,0,0,0]},"m-x":{"w":605,"h":669,"g":[0,0,84,60,48,516,160,560],"d":[86,0,75,71,375,527,435,565],"a":[163,0,100,80,0,281,140,340],"b":[265,0,84,59,438,363,480,420],"c":[351,0,240,310,79,0,0,0]},"dodo":{"w":644,"h":712,"g":[0,0,75,70,121,572,200,610],"d":[77,0,91,76,382,553,460,600],"a":[170,0,68,60,27,367,125,405],"b":[240,0,76,60,491,403,530,440],"c":[318,0,310,323,0,0,0,0]},"meute":{"w":740,"h":642,"g":[0,0,98,77,111,437,230,480],"d":[100,0,100,102,417,439,510,490],"a":[202,0,140,134,0,90,205,165],"b":[344,0,112,170,515,100,590,200],"c":[458,0,298,262,29,0,0,0]},"meteore":{"w":686,"h":668,"g":[0,0,101,78,60,478,170,520],"d":[103,0,90,94,375,479,460,525],"a":[195,0,122,120,0,218,170,290],"b":[319,0,123,133,440,275,515,350],"c":[444,0,265,293,26,0,0,0]},"verdict":{"w":725,"h":707,"g":[0,0,88,86,87,536,170,580],"d":[90,0,90,84,393,534,470,580],"a":[182,0,143,170,0,179,210,260],"b":[327,0,142,130,442,268,510,400],"c":[471,0,210,319,120,0,0,0]},"pousse":{"w":711,"h":709,"g":[0,0,64,57,129,595,205,625],"d":[66,0,68,58,419,592,470,625],"a":[136,0,75,76,5,349,110,400],"b":[213,0,87,50,498,397,540,440],"c":[302,0,356,335,0,0,0,0]},"fievre":{"w":598,"h":710,"g":[0,0,89,66,82,578,170,610],"d":[91,0,77,69,375,564,450,600],"a":[170,0,128,92,0,310,180,385],"b":[300,0,93,62,404,360,455,420],"c":[395,0,288,328,21,0,0,0]},"scission":{"w":673,"h":699,"g":[0,0,82,84,85,524,180,575],"d":[84,0,94,88,385,522,470,570],"a":[180,0,133,121,0,255,190,330],"b":[315,0,92,106,488,318,550,380],"c":[409,0,284,328,85,0,0,0]}};
  const FO = {n: 'm-n', m: 'm-x', x: 'm-x', f: 'm-f', e: 'm-e'}, TA = {n: 74, f: 62, e: 98, m: 50, x: 56, b: 158, p: 146};
  const name = f => f.type === 'b' || f.type === 'p' ? (f.pow || f.look || 'meute') : FO[f.type] || 'm-n';
  const size = f => (f.half ? 104 : TA[f.type] || 70);
  /* La foulée suit le chemin parcouru (les pieds ne glissent pas) ; les jambes se croisent, les bras balancent à l'opposé, le corps monte et descend. Il sort du portail en gelée. Le Léviathan rampe. */
  function monster(cx, im, f, x, y, k, still) {
    const q = name(f), R = MB[q], big = f.type === 'b' || f.type === 'p', h = size(f) * 1.08 * k, stop = f.rootT > 0; if (!im) return h;
    f._h = Math.max(0, (f._h || 0) - 0.11); const av = Math.max(0, f.p - (f._p == null ? f.p : f._p)); f._p = f.p; f._d = (f._d == null ? (f.id * 1.7) % 6 : f._d) + (stop || still ? 0 : Math.max(av * (big ? 95 : f.type === 'e' ? 115 : f.type === 'f' ? 135 : 150), big ? 0.05 : 0.09));
    const s = Math.sin(f._d), c = Math.cos(f._d), ne = Math.min(1, Math.max(0.12, f.p / 0.045)), jj = f.p / 0.075, je = jj < 1 && !still ? Math.cos(jj * 8.5) * (1 - jj) * 0.42 : 0, sol = y + 20 * k, Rw = R ? R.w : im.naturalWidth, Rh = R ? R.h : im.naturalHeight, Z = h * (R ? 1 : 0.8) * ne / Rh, jump = R ? Math.abs(c) * h * ne * (big ? 0.045 : 0.075) : 0;
    cx.fillStyle = 'rgba(0,0,0,.36)'; cx.beginPath(); cx.ellipse(x, sol - 2, Rw * Z * (0.36 - Math.abs(c) * 0.04), Math.max(3, 8.5 * k * ne), 0, 0, 7); cx.fill();
    cx.save(); cx.translate(x + (f._h > 0.6 ? (Math.random() - 0.5) * 4 : 0), sol); if (f.type === 'p') cx.globalAlpha = 0.75; if (ne < 1) cx.globalAlpha *= 0.25 + ne * 0.75; cx.scale(Z * (1 - je) * (1 + f._h * 0.12), Z * (1 + je) * (1 - f._h * 0.1)); cx.translate(-Rw / 2, -Rh);
    const S0 = jump / Z, m = (n, an, sy, dy) => { const r = R[n]; cx.save(); cx.translate(r[6], r[7] + dy); cx.rotate(an); cx.scale(1, sy); cx.drawImage(im, r[0], 0, r[2], r[3], r[4] - r[6], r[5] - r[7], r[2] * 2, r[3] * 2); cx.restore(); };
    const body = () => { if (!R) { cx.save(); cx.translate(Rw / 2, Rh); cx.rotate(s * 0.035); cx.scale(1 + s * 0.06, 1 - s * 0.055); cx.drawImage(im, -Rw / 2, -Rh, Rw, Rh); cx.restore(); return; }
      const u = (1 - s) / 2, am = big ? 0.85 : 1.05, G = Math.max(0, -c), D = Math.max(0, c); m('g', -u * am, 1 - G * 0.2, -S0 * 0.4 - G * Rh * 0.035); m('d', u * am, 1 - D * 0.2, -S0 * 0.4 - D * Rh * 0.035); m('a', -u * 0.75, 1, -S0); m('b', u * (q === 'm-e' || q === 'meteore' ? 0.22 : 0.42), 1, -S0);
      cx.save(); cx.translate(Rw / 2, Rh * 0.8 - S0); cx.rotate(0.03 - s * 0.045); cx.scale(1 + Math.abs(s) * 0.025, 1 - Math.abs(s) * 0.03); cx.translate(-Rw / 2, -Rh * 0.8); const r = R.c; cx.drawImage(im, r[0], 0, r[2], r[3], r[4], r[5], r[2] * 2, r[3] * 2); cx.restore(); };
    body(); if (f._h > 0.3 || f.type === 'p') { cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = f.type === 'p' ? 0.35 : f._h * 0.6; body(); } cx.restore();
    if (stop) { cx.strokeStyle = '#bfe9ff'; cx.lineWidth = 2; cx.beginPath(); cx.ellipse(x, sol - 2, Rw * Z * 0.42, 6, 0, 0, 7); cx.stroke(); }
    return h;
  }

  /* ---------- Forme du socle selon le rang (demande du propriétaire, 30 déc. 2026 : « ils changent de forme ») ----------
     1 rond, 2 losange, 3 écusson, 4 hexagone, 5 fleur, 6 étoile, 7 soleil. Le bord change aussi de métal. */
  const EDGE = ['#e9e2d0', '#c9f0a8', '#8fd8ff', '#d3a6ff', '#ffd75e', '#ff9a6a', '#fff3b0'], POLY = (n, r2, rot) => Array.from({length: r2 ? n * 2 : n}, (_, i) => { const a = rot + i * Math.PI * 2 / (r2 ? n * 2 : n), q = r2 && i % 2 ? r2 : 1; return [Math.cos(a) * q, Math.sin(a) * q]; });
  const V = {2: POLY(4, 0, -Math.PI / 2), 4: POLY(6, 0, -Math.PI / 2), 5: POLY(6, 0.8, -Math.PI / 2), 6: POLY(5, 0.66, -Math.PI / 2), 7: POLY(12, 0.82, -Math.PI / 2)};
  function shape(cx, rk, x, y, r) {
    cx.beginPath(); if (rk <= 1) { cx.arc(x, y, r * 0.9, 0, 7); return; }
    if (rk === 3) { const a = r * 0.9; cx.moveTo(x, y - a); cx.quadraticCurveTo(x + a * 0.5, y - a * 0.72, x + a * 0.92, y - a * 0.78); cx.quadraticCurveTo(x + a * 1.08, y + a * 0.42, x, y + a * 1.06); cx.quadraticCurveTo(x - a * 1.08, y + a * 0.42, x - a * 0.92, y - a * 0.78); cx.quadraticCurveTo(x - a * 0.5, y - a * 0.72, x, y - a); cx.closePath(); return; }
    const L = V[Math.min(7, rk)], z = r * (rk === 2 ? 1.06 : rk === 6 ? 1.1 : 1), n = L.length, co = rk === 2 ? 0.2 : 0.16; for (let i = 0; i < n; i++) { const A = L[(i + n - 1) % n], B = L[i], C = L[(i + 1) % n], a = [B[0] + (A[0] - B[0]) * co, B[1] + (A[1] - B[1]) * co], c = [B[0] + (C[0] - B[0]) * co, B[1] + (C[1] - B[1]) * co]; if (i) cx.lineTo(x + a[0] * z, y + a[1] * z); else cx.moveTo(x + a[0] * z, y + a[1] * z); cx.quadraticCurveTo(x + B[0] * z, y + B[1] * z, x + c[0] * z, y + c[1] * z); } cx.closePath();
  }
  const mix = (h, t, q) => { const n = parseInt(h.slice(1), 16), a = [n >> 16 & 255, n >> 8 & 255, n & 255].map(v => Math.round(v + (t - v) * q)); return 'rgb(' + a.join(',') + ')'; };
  /* le socle est peint une fois par forme, couleur et taille */
  const CA = new Map();
  function badge(rk, col, r, d) { rk = Math.max(1, Math.min(7, rk)); const key = rk + col + Math.round(r * d); let c = CA.get(key); if (c) return c; if (CA.size > 160) CA.clear(); const z = r * 2.7; c = document.createElement('canvas'); c.width = c.height = Math.ceil(z * d); c.z = z; const q = c.getContext('2d'); q.scale(d, d); const o = z / 2;
    q.fillStyle = 'rgba(10,8,30,.45)'; shape(q, rk, o, o + r * 0.13, r * 1.04); q.fill(); q.lineJoin = 'round'; q.strokeStyle = '#17112e'; q.lineWidth = r * 0.26; shape(q, rk, o, o, r * 0.94); q.stroke(); q.strokeStyle = EDGE[rk - 1]; q.lineWidth = r * 0.15; shape(q, rk, o, o, r * 0.94); q.stroke();
    const g = q.createLinearGradient(0, o - r, 0, o + r); g.addColorStop(0, mix(col, 255, 0.35)); g.addColorStop(0.5, mix(col, 20, 0.12)); g.addColorStop(1, mix(col, 20, 0.5)); q.fillStyle = g; shape(q, rk, o, o, r * 0.87); q.fill(); q.save(); q.clip(); q.fillStyle = 'rgba(255,255,255,.2)'; q.beginPath(); q.ellipse(o, o - r * 0.62, r * 1.05, r * 0.5, 0, 0, 7); q.fill(); q.restore(); CA.set(key, c); return c; }
  return {LIST, layout, at, paint, monster, name, size, badge, shape, EDGE, src: m => 'assets/garde/maps/' + m.f + '.webp', foe: f => { const q = name(f); return q === 'chaos' ? 'assets/dungeon/boss_neant_leviathan_c.webp' : 'assets/garde/marche/' + q + '.webp'; }};
})();
