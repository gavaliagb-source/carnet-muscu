/* Runelift : tracé d'une séance cardio (12.249.0). Règles pures, sans écran : testées en Node (tests/cardio-track.test.js).
   Un tracé : {k: activité, p: [[lat, lon, t, alt|null], …] (t en secondes depuis le départ), b: [index des points qui ouvrent un nouveau morceau, après une pause],
   h: [[t, bpm], …], m: mètres}. Le résumé (summary) est petit (dessin du parcours en 90 points au plus) : c'est lui qui est gardé avec la séance et synchronisé ; le tracé complet ne vit que pendant la séance. */
(function (root) {
  'use strict';
  const R = 6371000, RAD = Math.PI / 180;
  const hav = (a, b) => { const dLa = (b[0] - a[0]) * RAD, dLo = (b[1] - a[1]) * RAD, x = Math.sin(dLa / 2) ** 2 + Math.cos(a[0] * RAD) * Math.cos(b[0] * RAD) * Math.sin(dLo / 2) ** 2; return 2 * R * Math.asin(Math.min(1, Math.sqrt(x))); };
  /* vitesse la plus haute acceptée (m/s) : au-delà, c'est un saut du GPS ; vitesse sous laquelle on est arrêté */
  const VMAX = {walk: 4.5, run: 9, bike: 25}, VMIN = {walk: .35, run: .6, bike: 1.2};
  const STEP = 4; /* mètres entre deux points gardés */
  function make(k) { return {v: 1, k: k || 'run', p: [], b: [], h: [], s: [], m: 0}; }
  /* Ajoute une position. t = secondes depuis le départ. brk = premier point après une pause (ni distance ni temps depuis le point d'avant). Rend les mètres ajoutés. */
  function add(tr, lat, lon, t, acc, alt, brk) {
    if (!tr || !isFinite(lat) || !isFinite(lon) || !isFinite(t) || Math.abs(lat) > 90 || Math.abs(lon) > 180) return 0;
    if (acc != null && isFinite(acc) && acc > 35) return 0;
    const P = tr.p, L = P[P.length - 1], n = [Math.round(lat * 1e6) / 1e6, Math.round(lon * 1e6) / 1e6, Math.round(t * 10) / 10, alt != null && isFinite(alt) ? Math.round(alt * 10) / 10 : null];
    if (!L || brk || tr._brk) { if (L && n[2] < L[2]) return 0; if (L) tr.b.push(P.length); tr._brk = 0; P.push(n); return 0; }
    const dt = n[2] - L[2]; if (dt <= 0) return 0;
    const d = hav(L, n); if (d < STEP) return 0;
    if (d / dt > (VMAX[tr.k] || VMAX.run)) return 0; /* saut : on garde l'ancien point comme repère */
    P.push(n); tr.m += d; return d;
  }
  /* le prochain point ouvrira un nouveau morceau (pause, reprise) */
  function cut(tr) { if (tr && tr.p.length) tr._brk = 1; }
  function hr(tr, t, bpm) { if (!tr || !(bpm >= 30 && bpm <= 240)) return; const H = tr.h, L = H[H.length - 1]; if (L && t - L[0] < 4) return; H.push([Math.round(t), Math.round(bpm)]); }
  /* Segments en mouvement : [{d, s, t (fin), up}] ; un long arrêt entre deux points ne compte pas dans le temps */
  function legs(tr) {
    const P = tr.p, B = new Set(tr.b), vmin = VMIN[tr.k] || VMIN.run, out = [];
    for (let i = 1; i < P.length; i++) { if (B.has(i)) continue; const a = P[i - 1], b = P[i], d = hav(a, b), dt = b[2] - a[2]; if (dt <= 0) continue;
      const stop = dt > 8 && d / dt < vmin; out.push({d, s: stop ? Math.min(dt, d / vmin) : dt, t: b[2], up: a[3] != null && b[3] != null ? b[3] - a[3] : 0}); }
    return out;
  }
  /* Meilleur temps sur une distance (fenêtre glissante sur le temps en mouvement), en secondes, ou 0 */
  function best(L, dist) {
    let bst = 0, i = 0, d = 0, s = 0;
    for (let j = 0; j < L.length; j++) { d += L[j].d; s += L[j].s;
      while (i < j && d - L[i].d >= dist) { d -= L[i].d; s -= L[i].s; i++; }
      if (d >= dist) { const over = d - dist, f = L[i].d > 0 ? Math.min(1, over / L[i].d) : 0, tt = s - L[i].s * f; if (!bst || tt < bst) bst = tt; } }
    return Math.round(bst);
  }
  const ZF = [0, .6, .7, .8, .9];
  /* Résumé gardé avec la séance. o = {unit: mètres d'un kilomètre ou d'un mille, maxHr} */
  function summary(tr, o) {
    o = o || {}; const unit = o.unit || 1000, L = legs(tr), out = {v: 1};
    let m = 0, mv = 0, up = 0, acc = 0, accS = 0, climb = 0; const sp = [];
    L.forEach(x => { m += x.d; mv += x.s; climb += x.up; if (climb > 2) { up += climb; climb = 0; } else if (climb < -2) climb = 0;
      let d = x.d, s = x.s; while (acc + d >= unit) { const f = (unit - acc) / d; accS += s * f; sp.push(Math.round(accS)); d -= unit - acc; s -= s * f; acc = 0; accS = 0; } acc += d; accS += s; });
    out.m = Math.round(m); out.mv = Math.round(mv); if (sp.length) out.sp = sp.slice(0, 120); if (acc > 20) out.lp = [Math.round(acc), Math.round(accS)]; if (up >= 3) out.up = Math.round(up);
    const be = {}; [[1000, 'a'], [5000, 'b'], [10000, 'c']].forEach(([d, k]) => { if (m >= d) { const b = best(L, d); if (b) be[k] = b; } }); if (Object.keys(be).length) out.be = be;
    const H = tr.h || []; if (H.length > 2) { let sum = 0, mx = 0; const z = [0, 0, 0, 0, 0], mh = o.maxHr || 190;
      for (let i = 0; i < H.length; i++) { const b = H[i][1], dt = i ? Math.min(30, H[i][0] - H[i - 1][0]) : 5; sum += b; if (b > mx) mx = b; let zi = 0; ZF.forEach((f, k) => { if (b / mh >= f) zi = k; }); z[zi] += dt; }
      out.hr = [Math.round(sum / H.length), mx]; out.z = z.map(Math.round); out.hc = thin(H.map(x => x[1]), 72); }
    if (H.length > 2) { const ef = effort(H, o.maxHr || 190, o.rest || 60); if (ef > 0) out.ef = ef; out.mh = o.maxHr || 190; }
    /* Pas, cadence et vitesse dans le temps (tapis et marche : tr.s = [[t, pas, vitesse de la montre m/s | null], …]) */
    const Q = tr.s || []; if (Q.length > 2) { const cd = [], vs = []; let nv = 0;
      for (let i = 1; i < Q.length; i++) { const dt = Q[i][0] - Q[i - 1][0]; if (dt <= 0) continue; const c = Math.max(0, (Q[i][1] - Q[i - 1][1]) / (dt / 60)); if (c > 260) continue;
        cd.push(Math.round(c)); const w = Q[i][2]; if (w != null && w >= 0) { nv++; vs.push(Math.round(w * 36)); } else vs.push(Math.round(c * (o.stride || .9) * 60 / 1000 * 10)); }
      out.st = Math.round(Q[Q.length - 1][1]); if (cd.length > 2) { out.cd = thin(cd, 72); out.vs = thin(vs, 72); if (nv < vs.length / 2) out.ve = 1; } }
    if (o.dm > 0 && !(out.m > 20)) out.dm = Math.round(o.dm);
    { const du = Math.max(H.length ? H[H.length - 1][0] : 0, Q.length ? Q[Q.length - 1][0] : 0); if (du > 0) out.du = Math.round(du); }
    if (tr.p.length > 2 && m > 50) out.rt = pack(simplify(tr, 90));
    return out;
  }
  /* Effort de 0 à 21 (comme un score d'intensité) : charge de Banister sur la fréquence de réserve, courbe qui monte de moins en moins vite.
     1 h en endurance ≈ 12, 30 min à 80 % du max ≈ 11, 30 min de marche ≈ 3 à 5, au-delà de 18 il faut une très grosse séance. */
  function effort(H, mh, rest) {
    if (!H || H.length < 3 || !(mh > rest)) return 0; let tr = 0;
    for (let i = 1; i < H.length; i++) { const dt = Math.min(30, H[i][0] - H[i - 1][0]) / 60; if (dt <= 0) continue; const r = Math.max(0, Math.min(1, ((H[i][1] + H[i - 1][1]) / 2 - rest) / (mh - rest))); tr += dt * r * .64 * Math.exp(1.92 * r); }
    return Math.round(21 * (1 - Math.exp(-tr / 60)) * 10) / 10;
  }
  /* un échantillon de pas toutes les 10 s au plus (v = vitesse de la montre en m/s, ou null) */
  function steps(tr, t, n, v) { if (!tr || !(n >= 0) || !isFinite(t)) return; tr.s = tr.s || []; const L = tr.s[tr.s.length - 1]; if (L && (t - L[0] < 10 || n < L[1])) return; tr.s.push([Math.round(t), Math.round(n), v != null && v >= 0 && v < 15 ? Math.round(v * 100) / 100 : null]); if (tr.s.length > 1500) tr.s = tr.s.filter((x, i) => i % 2 === 0 || i === tr.s.length - 1); }
  function thin(a, n) { if (a.length <= n) return a.slice(); const out = []; for (let i = 0; i < n; i++) { const s = Math.floor(i * a.length / n), e = Math.max(s + 1, Math.floor((i + 1) * a.length / n)); let t = 0; for (let j = s; j < e; j++) t += a[j]; out.push(Math.round(t / (e - s))); } return out; }
  /* n points au plus, répartis sur la distance ; rend [[lat, lon], …] avec null entre deux morceaux */
  function simplify(tr, n) {
    const P = tr.p, B = new Set(tr.b); if (P.length <= n) return P.flatMap((p, i) => (B.has(i) ? [null, [p[0], p[1]]] : [[p[0], p[1]]]));
    const step = Math.max(1, tr.m / n), out = [[P[0][0], P[0][1]]]; let d = 0;
    for (let i = 1; i < P.length; i++) { if (B.has(i)) { out.push(null, [P[i][0], P[i][1]]); d = 0; continue; } d += hav(P[i - 1], P[i]); if (d >= step || i === P.length - 1) { out.push([P[i][0], P[i][1]]); d = 0; } }
    return out;
  }
  /* Tracé en texte court : premier point en clair, puis écarts en cent-millièmes de degré ; « | » sépare deux morceaux */
  function pack(pts) {
    let s = '', L = null;
    pts.forEach(p => { if (!p) { s += '|'; L = null; return; } const a = Math.round(p[0] * 1e5), b = Math.round(p[1] * 1e5);
      s += (L ? (s.endsWith('|') ? '' : ';') + (a - L[0]) + ',' + (b - L[1]) : (s && !s.endsWith('|') ? ';' : '') + a + ',' + b); L = [a, b]; });
    return s;
  }
  function unpack(s) {
    const out = []; String(s || '').split('|').forEach((seg, k) => { if (!seg) return; if (out.length) out.push(null); let L = null;
      seg.split(';').forEach(x => { const q = x.split(','), a = +q[0], b = +q[1]; if (!isFinite(a) || !isFinite(b)) return; L = L ? [L[0] + a, L[1] + b] : [a, b]; out.push([L[0] / 1e5, L[1] / 1e5]); }); });
    return out;
  }
  /* Dessin du tracé dans un cadre w × h : {d: chemin SVG, a: [x, y] départ, z: [x, y] arrivée} */
  function draw(pts, w, h, pad) {
    const P = pts.filter(Boolean); if (P.length < 2) return null; pad = pad == null ? 10 : pad;
    let la0 = 90, la1 = -90, lo0 = 180, lo1 = -180; P.forEach(p => { la0 = Math.min(la0, p[0]); la1 = Math.max(la1, p[0]); lo0 = Math.min(lo0, p[1]); lo1 = Math.max(lo1, p[1]); });
    const kx = Math.cos((la0 + la1) / 2 * RAD), dx = Math.max(1e-6, (lo1 - lo0) * kx), dy = Math.max(1e-6, la1 - la0), sc = Math.min((w - 2 * pad) / dx, (h - 2 * pad) / dy);
    const ox = (w - dx * sc) / 2, oy = (h - dy * sc) / 2, xy = p => [Math.round((ox + (p[1] - lo0) * kx * sc) * 10) / 10, Math.round((oy + (la1 - p[0]) * sc) * 10) / 10];
    let d = '', pen = 0; pts.forEach(p => { if (!p) { pen = 0; return; } const q = xy(p); d += (pen ? 'L' : 'M') + q[0] + ' ' + q[1]; pen = 1; });
    return {d, a: xy(P[0]), z: xy(P[P.length - 1])};
  }
  const api = {make, add, cut, hr, steps, effort, legs, best, summary, simplify, pack, unpack, draw, hav, STEP};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.CardioTrack = api;
})(typeof self !== 'undefined' ? self : this);
