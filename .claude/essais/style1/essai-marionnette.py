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
    const q = (now - (an.at || -9e9)) / 460, on = q >= 0 && q < 1, W = now / 1000 + (an.ph || 0), l = asleep ? 0 : 1, dx = an.dx || 0, dy = an.dy || 0;
    let bx = 0, by = Math.sin(W * 3.1) * 0.006 * l, br = Math.sin(W * 1.7) * 0.03 * l, sx = 1 - Math.sin(W * 3.1) * 0.012, sy = 1 + Math.sin(W * 3.1) * 0.018, ox = 0, oy = Math.sin(W * 3.1 - 0.9) * 0.012 * l, or = Math.sin(W * 1.7 - 0.8) * 0.06 * l, oz = 1;
    if (on) { const arme = os(0, 0.3, q) * (1 - os(0.34, 0.5, q)), coup = os(0.34, 0.46, q) * (1 - os(0.52, 1, q)), rb = q > 0.5 ? Math.sin((q - 0.5) * 22) * (1 - q) * 0.12 : 0;
      if (u.k === 'panthere') { oy -= arme * 0.2; or -= arme * 0.5 - coup * 0.9; oz += arme * 0.1; ox += dx * coup * 0.16; oy += dy * coup * 0.12; br -= arme * 0.12 - coup * 0.14; }
      else if (u.k === 'souris') { oz += arme * 0.12 + coup * 0.34; oy -= arme * 0.06 + coup * 0.1; or += Math.sin(q * 40) * 0.1 * coup; sx += coup * 0.06; sy -= coup * 0.08; by += coup * 0.03; }
      else if (u.k === 'blaireau') { oy -= arme * 0.56 - coup * 0.06; oz += arme * 0.08; sy += arme * 0.1 - coup * 0.16; sx -= arme * 0.06 - coup * 0.13; by -= arme * 0.03 - coup * 0.04; }
      else if (u.k === 'panda') { oy += arme * 0.07 - coup * 0.13; oz += coup * 0.08 - arme * 0.06; or += dx * (arme * -0.12 + coup * 0.22); br += dx * (coup * 0.12 - arme * 0.1); by += arme * 0.025 - coup * 0.03; }
      else { const v = os(0, 0.55, q) * (1 - os(0.55, 1, q)); const lance = os(0.3, 0.5, q) * (1 - os(0.5, 0.56, q)), rev = os(0.62, 1, q); oy += v * 0.05 - lance * 0.16; ox += dx * lance * 0.3; or += Math.sin(q * 34) * 0.16 * v; oz = q > 0.5 && q < 0.62 ? 0.01 : q >= 0.62 ? rev * (1 + Math.sin(rev * Math.PI) * 0.25) : 1 + v * 0.16; sy += v * 0.07; sx -= v * 0.04; br += Math.sin(q * 30) * 0.05 * (1 - q); }
      bx += dx * (coup * 0.07 - arme * 0.05); by += dy * (coup * 0.05 - arme * 0.03); sy += rb; sx -= rb * 0.7; }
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
open(p,'w').write(s)
