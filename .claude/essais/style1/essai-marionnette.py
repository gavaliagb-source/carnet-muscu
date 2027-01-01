p='/tmp/essai/garde-ui.js'; s=open('/home/claude/carnet-muscu/garde-ui.js').read()
# rang : petits points sur le bord
a=s.index("  function rangDraw(u, a, now) {"); b=s.index("  const RANG = [",a)
s=s[:a]+'''  function rangDraw(u, a, now) {
    const g = geo, n = Math.min(7, u.rk), r = Math.min(g.cell, g.ch * 1.06) * 0.47, y = a.y + r * 0.93, or = n > 3, N = n === 7 ? 1 : or ? n - 3 : n, e = Math.max(2.4, r * 0.105) * (or ? 1.15 : 1), up = now - (anim.get(u) || {}).up, z = up < 420 ? 1 + 0.6 * Math.sin(up / 420 * Math.PI) : 1;
    cx.save(); cx.translate(a.x, y); cx.scale(z, z); for (let i = 0; i < N; i++) { const x = (i - (N - 1) / 2) * e * 2.5; cx.beginPath(); if (n === 7) { for (let j = 0; j < 10; j++) { const t = -Math.PI / 2 + j * Math.PI / 5, q = e * (j % 2 ? 1 : 2.1); cx[j ? 'lineTo' : 'moveTo'](x + Math.cos(t) * q, Math.sin(t) * q); } cx.closePath(); } else cx.arc(x, 0, e, 0, 7); cx.lineJoin = 'round'; cx.strokeStyle = '#2b2148'; cx.lineWidth = e * 0.75; cx.stroke(); cx.fillStyle = or ? '#ffc93c' : '#fff'; cx.fill(); } cx.restore();
  }
  const TEINTE = {panthere: '#a9b84f', souris: '#dd869f', blaireau: '#cf6338', panda: '#7f8ad8', renard: '#35a5a4'};
  const ROND = new Map();
  function rond(k, r, d) { const key = k + Math.round(r * d); let c = ROND.get(key); if (c) return c; const z = r * 2.4, o = z / 2; c = document.createElement('canvas'); c.width = c.height = Math.ceil(z * d); c.z = z; const q = c.getContext('2d'), T = TEINTE[k] || col(k); q.scale(d, d); q.fillStyle = 'rgba(20,12,40,.38)'; q.beginPath(); q.ellipse(o, o + r * 0.09, r, r, 0, 0, 7); q.fill(); q.fillStyle = T; q.beginPath(); q.arc(o, o, r, 0, 7); q.fill(); q.fillStyle = '#fff'; q.beginPath(); q.arc(o, o, r * 0.895, 0, 7); q.fill(); const g = q.createRadialGradient(o, o - r * 0.3, r * 0.1, o, o, r); g.addColorStop(0, T + '22'); g.addColorStop(1, T + '66'); q.fillStyle = g; q.beginPath(); q.arc(o, o, r * 0.895, 0, 7); q.fill(); ROND.set(key, c); return c; }
  /* h : hauteur, y : place, en part du jeton (corps puis outil) */
  const PART = {panthere: [0.84, -0.045, 0.28, 0.27], souris: [0.78, -0.03, 0.31, 0.26], blaireau: [0.84, -0.045, 0.27, 0.27], panda: [0.8, -0.05, 0.4, 0.22], renard: [0.86, -0.045, 0.31, 0.26]};
  const os = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  function pantin(u, a, now, D, an, asleep, lifted) {
    const P = PART[u.k], B = img('assets/essai/' + u.k + '-c.webp'), O = img('assets/essai/' + u.k + '-o.webp'); if (!P || !B || !O) return false;
    const q = (now - (an.at || -9e9)) / 440, on = q >= 0 && q < 1, W = now / 1000 + (an.ph || 0), l = asleep ? 0 : 1, dx = an.dx || 0, dy = an.dy == null ? -1 : an.dy;
    let bx = 0, by = Math.sin(W * 3.1) * 0.01 * l, br = Math.sin(W * 1.7) * 0.035 * l, sx = 1 - Math.sin(W * 3.1) * 0.016, sy = 1 + Math.sin(W * 3.1) * 0.024, ox = 0, oy = Math.sin(W * 3.1 - 0.9) * 0.016 * l, or = Math.sin(W * 1.7 - 0.8) * 0.07 * l, oz = 1;
    /* trois temps francs : élan (130 ms), coup (45 ms), retour qui rebondit (260 ms) */
    if (on) { const E = os(0, 0.3, q) * (1 - os(0.3, 0.4, q)), C = os(0.3, 0.4, q) * (1 - os(0.48, 0.8, q)), R = q > 0.48 ? Math.sin((q - 0.48) * 20) * (1 - q) * 0.22 : 0, part = q > 0.4 && q < 0.66 ? 0 : q >= 0.66 ? os(0.66, 0.9, q) * (1 + Math.sin(os(0.66, 1, q) * Math.PI) * 0.3) : 1;
      bx += dx * (C * 0.13 - E * 0.07); by += dy * (C * 0.11 - E * 0.06); sx += E * 0.1 - C * 0.1 - R * 0.6; sy += -E * 0.13 + C * 0.15 + R; br += dx * (C * 0.16 - E * 0.12);
      if (u.k === 'panthere') { ox += -dx * E * 0.12 + dx * C * 0.34; oy += -E * 0.2 + dy * C * 0.3; or += -E * 0.7 * (dx < 0 ? -1 : 1) + C * 1.2 * (dx < 0 ? -1 : 1); oz = part * (1 + E * 0.3 + C * 0.25); }
      else if (u.k === 'souris') { oy -= E * -0.03 + C * 0.13; oz = 1 - E * 0.18 + C * 0.75; or += Math.sin(q * 46) * 0.16 * C; }
      else if (u.k === 'blaireau') { oy += -E * 0.5 + C * 0.1 + dy * C * 0.12; ox += dx * C * 0.16; oz = part * (1 + E * 0.16 + C * 0.3); sy -= C * 0.24; sx += C * 0.22; }
      else if (u.k === 'panda') { ox += dx * (C * 0.16 - E * 0.1); oy += dy * (C * 0.16 - E * 0.1) - C * 0.03; oz = 1 - E * 0.14 + C * 0.3; or += dx * (C * 0.35 - E * 0.25); }
      else { ox += -dx * E * 0.1 + dx * C * 0.36; oy += E * 0.05 + dy * C * 0.32; or += Math.sin(q * 50) * 0.2 * E + C * 0.8; oz = part * (1 + E * 0.35 + C * 0.2); } }
    if (oz < 0.02) oz = 0.02;
    cx.save(); if (asleep) cx.globalAlpha = 0.8; cx.translate(a.x, a.y + (lifted ? -8 : 0)); const pose = (im, h, x, y, r, kx, ky, pv) => { const H = D * h, w = H * im.width / im.height; cx.save(); cx.translate(x * D, (y + h * pv) * D); cx.rotate(r); cx.scale(kx, ky); cx.drawImage(im, -w / 2, -H * (0.5 + pv), w, H); cx.restore(); };
    pose(B, P[0], bx, P[1] + by, br, sx, sy, 0.42); pose(O, P[2], ox + bx * 0.6, P[3] + oy + by, or, oz, oz, 0); cx.restore(); return true; }
'''+s[b:]
# jeton
a=s.index("bd = GardeMap.jeton(u.rk"); b=s.index(", w = bd.z * Math.min(1, born) * pu",a)
s=s[:a]+"bd = rond(u.k, Math.min(g.cell, g.ch * 1.06) * 0.47, g.d || (duel ? mapL.a.d : 2))"+s[b:]
# corps
t="    if (im) { const TI = GardeTirs.T[u.k], mq"
assert s.count(t)==1
s=s.replace(t,"    if (PART[u.k] && pantin(u, {x: a.x, y: a.y - hop * g.cell * 0.3 - (ch ? ch.h * g.cell : 0)}, now, Math.min(g.cell, g.ch * 1.06) * 0.94 * Math.min(1.15, born) * (lifted ? 1.12 : 1), an, asleep, lifted)) ;\n"+t.replace('if (im)','else if (im)'))

# le halo blanc du jeton, moins fort
s=s.replace("cx.globalAlpha *= (tir - 0.35) * 0.9;","cx.globalAlpha *= (tir - 0.35) * 0.3;")
s=s.replace("n - an.at < 260","n - an.at < 420")
# le tir part au moment du coup, et rien ne passe par-dessus un familier
s=s.replace("shots = shots.filter(s => { s.l += dt; return !drawShot(s); });","horsJetons(() => { shots = shots.filter(s => { if (!s._r) { s._r = 1; s.l -= 0.14; } s.l += dt; return s.l < 0 || !drawShot(s); }); });")
t="GardeGL.pose(cx, W, H, now, Math.min(1.5, qual)); ondeDraw(now);"; assert t in s
s=s.replace(t,"horsJetons(() => { GardeGL.pose(cx, W, H, now, Math.min(1.5, qual)); ondeDraw(now); });")
t="objs.forEach(o => o(cx)); objs.length = 0; parts = parts.filter"; assert t in s
s=s.replace(t,"horsJetons(() => objs.forEach(o => o(cx))); objs.length = 0; parts = parts.filter")
t="  function draw(now, dt) {"; assert s.count(t)==1
s=s.replace(t,"""  function horsJetons(f) { cx.save(); cx.beginPath(); cx.rect(-50, -50, W + 100, H + 100); const G0 = geo, tour = (G, L) => { if (!G || !L) return; geo = G; const r = Math.min(G.cell, G.ch * 1.06) * 0.47; L.forEach((u, i) => { if (!u || (drag && drag.on && drag.i === i && G === G0)) return; const a = slotXY(i); cx.moveTo(a.x + r, a.y); cx.arc(a.x, a.y, r, 0, 7); }); geo = G0; }; tour(geo, st.grid); if (duel && geoB) tour(geoB, duel.b.grid); cx.clip('evenodd'); try { f(); } finally { cx.restore(); } }
"""+t)
# l'anneau de Tictac : fin, pale, derriere les familiers
t="if (p.cer) { const e = 1 - a * a * a, r = p.r * e, w = 4 + 11 * a;"; i=s.index(t); j=s.index("}",i)+1
s=s[:i]+"if (p.cer) horsJetons(() => { const e = 1 - a * a * a, r = p.r * e; cx.globalAlpha = Math.min(0.55, a * 1.1); cx.strokeStyle = p.c; cx.lineWidth = 2 + 6 * a; cx.beginPath(); cx.arc(p.x, p.y, r, 0, 7); cx.stroke(); cx.globalAlpha *= 0.3; cx.lineWidth = 8 + 16 * a; cx.stroke(); });"+s[j:]
# pastilles de dalle : petit symbole seul, dans le coin
t="mini || sel === d[k] || now - ((anim.get(u) || {}).txT || 0) < 1300)"; assert t in s
s=s.replace(t,"true)").replace("GardeDalles.coin(cx, k, a.x, a.y, g.cell, g.ch,","GardeDalles.coin(cx, k, a.x - g.cell * 0.09, a.y - g.ch * 0.1, g.cell * 0.9, g.ch * 0.9,")
open(p,'w').write(s)
