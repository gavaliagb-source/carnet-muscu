/* ---------- Le chantier : l'animation quand un bâtiment se construit ou s'améliore (29 déc. 2026, demande du propriétaire) ----------
   La carte se rapproche ; les matériaux volent jusqu'au terrain (d'un coffre qui s'ouvre, quand c'est le coffre de départ qui paie) ;
   l'échafaudage monte ; trois coups de marteau font sortir le bâtiment du sol, étage par étage ; l'échafaudage éclate et la poussière retombe.
   Un toucher pendant le chantier l'accélère. o = {map, box: [x, y, l, h] en pixels de la carte 1080 x 1920, nu: image du nouveau bâtiment ou null,
   old: ancienne image, coffre, fini(): le bâtiment est debout, apres(): la caméra est revenue}. */
const CHT = {vol: .95, coup: [1.15, 1.6, 2.05], fin: 2.5, sortie: 3.35, zoom: 1.5};
function chantier(o) {
  const {map, box, nu, old} = o, W = map.clientWidth, H = map.clientHeight, dpr = Math.min(2, devicePixelRatio || 1), q = W / 1080;
  const bx = box[0] * q, by = box[1] * q, bw = box[2] * q, bh = box[3] * q, cx = bx + bw / 2, sol = by + bh * .9, R = (a, b) => a + Math.random() * (b - a);
  const cv = document.createElement('canvas'); cv.className = 'vlcht'; cv.width = W * dpr; cv.height = H * dpr; cv.setAttribute('aria-hidden', 'true'); map.appendChild(cv);
  const g = cv.getContext('2d'); g.scale(dpr, dpr);
  const im = {}; if (o.coffre) ['c', 'o'].forEach(k => { im[k] = new Image(); im[k].src = `chest/${k}2.webp`; });
  /* point d'où viennent les matériaux : le coffre posé devant le terrain, sinon la bourse en haut de l'écran */
  const kx = Math.max(34, Math.min(W - 34, cx + (cx < W / 2 ? 1 : -1) * bw * .42)), ky = Math.min(H - 30, sol + 20), sx = o.coffre ? kx : W / 2, sy = o.coffre ? ky - 22 : Math.max(0, by - H * .32);
  const P = [], M = Array.from({length: 16}, (_, i) => ({k: i % 4, d: (o.coffre ? .38 : .06) + i * .03, x: cx + R(-.34, .34) * bw, y: sol + R(-.06, .05) * bh, h: R(.25, .5) * bh + 26, r: R(0, 6), z: R(.85, 1.25)}));
  const pousse = (x, y, n, f) => { for (let i = 0; i < n; i++) { const a = R(Math.PI, Math.PI * 2), v = R(20, 70) * f; P.push({t: 'f', x: x + R(-.3, .3) * bw * .4, y, vx: Math.cos(a) * v * 1.5, vy: Math.sin(a) * v * .55, r: R(5, 12) * f, l: R(.5, .95), m: .95}); } };
  const eclat = (x, y, n, f) => { for (let i = 0; i < n; i++) { const a = R(Math.PI * 1.05, Math.PI * 1.95), v = R(70, 190) * f; P.push({t: 'e', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: R(1.2, 2.8), l: R(.35, .8), m: .8}); } };
  const planche = () => { for (let i = 0; i < 14; i++) P.push({t: 'p', x: bx + R(.05, .95) * bw, y: by + R(.15, .85) * bh, vx: R(-120, 120), vy: R(-190, -60), r: R(12, 26), a: R(0, 6), va: R(-9, 9), l: 1.1, m: 1.1}); };
  const rap = () => { fast = 3.2; }; let t = 0, last = 0, fast = 1, coup = 0, deb = 0, fini = 0, sec = 0, hs = 0, hc = 0, lum = 0, stop = 0;
  map.addEventListener('pointerdown', rap);
  /* rapprochement : le terrain au milieu de ce qu'on voit, sans jamais montrer le bord de la carte ; les repères s'effacent */
  const vue = (map.parentElement || map).getBoundingClientRect(), mr = map.getBoundingClientRect(), vl = Math.max(0, vue.left - mr.left), vt = Math.max(0, vue.top - mr.top), vw = Math.min(W, vue.width), vh = Math.min(H, vue.height);
  const zo = Math.max(1.12, Math.min(CHT.zoom, vw * .86 / bw, vh * .62 / bh)), bor = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const tx = bor(vl + vw / 2 - zo * cx, vl + vw - zo * W, vl), ty = bor(vt + vh * .48 - zo * (by + bh / 2), vt + vh - zo * H, vt);
  map.classList.add('vlcam'); map.style.transformOrigin = '0 0'; map.style.transition = 'transform .7s cubic-bezier(.3,.7,.2,1)'; map.style.transform = `translate(${tx.toFixed(1)}px,${ty.toFixed(1)}px) scale(${zo.toFixed(3)})`;
  if (nu) { nu.style.transition = 'none'; nu.style.opacity = 1; nu.style.clipPath = 'inset(100% -20% 0 -20%)'; nu.style.transformOrigin = '50% 92%'; }
  const ease = x => 1 - Math.pow(1 - Math.max(0, Math.min(1, x)), 3);
  function mat(m, x, y, a) { g.save(); g.translate(x, y); g.rotate(a); g.scale(m.z, m.z); g.lineWidth = 1; g.strokeStyle = '#1c120a';
    if (m.k === 0) { g.fillStyle = '#8a5a2e'; g.fillRect(-8, -2.6, 16, 5.2); g.strokeRect(-8, -2.6, 16, 5.2); g.fillStyle = '#d9a566'; g.beginPath(); g.ellipse(8, 0, 1.7, 2.6, 0, 0, 7); g.fill(); g.stroke(); }
    else if (m.k === 1) { g.fillStyle = '#7f93a8'; g.beginPath(); g.moveTo(-5, 1); g.lineTo(-2, -5); g.lineTo(4, -4); g.lineTo(6, 1); g.lineTo(1, 5); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#c6d6e4'; g.beginPath(); g.moveTo(-2, -5); g.lineTo(4, -4); g.lineTo(0, 0); g.closePath(); g.fill(); }
    else if (m.k === 2) { g.fillStyle = '#6fa04a'; g.beginPath(); g.ellipse(0, 0, 6.5, 2.8, 0, 0, 7); g.fill(); g.stroke(); }
    else { g.fillStyle = '#f0b43a'; g.beginPath(); g.ellipse(0, 0, 4.6, 4.6 * Math.abs(Math.cos(a * 1.5)) + .6, 0, 0, 7); g.fill(); g.stroke(); }
    g.restore(); }
  function bois(x1, y1, x2, y2, e) { g.lineCap = 'round'; g.strokeStyle = '#2a190c'; g.lineWidth = e + 1.6; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); g.strokeStyle = '#a9743c'; g.lineWidth = e; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); }
  function pas(n) {
    if (stop) return; if (!cv.isConnected) { bout(); return; }
    const dt = Math.min(.3, (n - (last || n)) / 1000) * fast; /* téléphone lent : on saute des images, le chantier ne dure pas plus longtemps */ last = n; t += dt; g.clearRect(0, 0, W, H);
    if (!deb && t > .75) { deb = 1; pousse(cx, sol, 14, 1); }
    while (coup < 3 && t >= CHT.coup[coup]) { coup++; hc = coup / 3; sec = 1; try { sfx('hammer'); } catch (e) {} pousse(cx, sol, 12, 1.05); eclat(cx, by + bh * (1 - hc * .8), 16, 1); }
    if (!fini && t >= CHT.fin) { fini = 1; lum = 1; sec = 1.5; planche(); pousse(cx, sol, 30, 1.5); eclat(cx, by + bh * .35, 46, 1.5); if (old) old.style.opacity = 0; if (nu) { nu.style.clipPath = ''; } map.style.transition = 'transform .75s cubic-bezier(.4,0,.2,1)'; map.style.transform = 'translate(0px,0px) scale(1)'; map.classList.remove('vlcam'); o.fini && o.fini(); }
    /* le bâtiment sort du sol, avec un rebond à chaque coup */
    hs += (hc - hs) * Math.min(1, dt * 11); sec = Math.max(0, sec - dt * 3.4);
    if (nu) { if (!fini) nu.style.clipPath = `inset(${((1 - hs) * 100).toFixed(1)}% -20% 0 -20%)`; const b = Math.sin(sec * 9) * sec * .035; nu.style.transform = sec > 0 ? `scale(${(1 - b).toFixed(3)},${(1 + b * 1.6).toFixed(3)})` : ''; }
    /* coffre de départ */
    if (o.coffre && t < CHT.fin + .3) { const ou = t > .36, e = ease(t / .22), i = ou ? im.o : im.c, z = 54 * e * (ou ? 1 + .16 * Math.max(0, 1 - (t - .36) * 4) : 1), al = Math.min(1, (CHT.fin + .3 - t) * 4); if (i.complete && i.naturalWidth) { g.save(); g.globalAlpha = al; g.translate(kx, ky); if (!ou) g.rotate(Math.sin(t * 60) * .07); g.drawImage(i, -z / 2, -z * .9, z, z * i.naturalHeight / i.naturalWidth); g.restore(); } }
    /* matériaux qui volent, puis restent en tas jusqu'au premier coup */
    M.forEach(m => { const u = (t - m.d) / .5; if (u <= 0 || t > CHT.coup[1]) return; const v = Math.min(1, u); if (v >= 1 && !m.ok) { m.ok = 1; if (Math.random() < .5) pousse(m.x, m.y, 2, .5); } g.globalAlpha = Math.min(1, (CHT.coup[1] - t) * 5); mat(m, sx + (m.x - sx) * v, sy + (m.y - sy) * v - Math.sin(v * Math.PI) * m.h, m.r + (1 - v) * 9); g.globalAlpha = 1; });
    /* échafaudage : il monte un peu plus haut que le bâtiment */
    if (t > .7 && !fini) { const e = ease((t - .7) / .3) * (.3 + .72 * Math.max(hs, Math.min(1, (t - .9) / 1.1))), x1 = bx + bw * .1, x2 = bx + bw * .9, y1 = sol - bh * .86 * e, n2 = Math.max(1, Math.ceil(e * 3)); bois(x1, sol, x1, y1, 3.2); bois(x2, sol, x2, y1, 3.2); bois(cx, sol, cx, y1, 2.4); for (let i = 1; i <= n2; i++) { const y = sol - (sol - y1) * i / n2, y0 = sol - (sol - y1) * (i - 1) / n2; bois(x1 - 5, y, x2 + 5, y, 2.6); bois(i % 2 ? x1 : cx, y0, i % 2 ? cx : x2, y, 1.7); } }
    /* marteau qui frappe */
    const c1 = CHT.coup.find(c => c > t - .06); if (c1 && t > c1 - .4 && !fini) { const u = (t - (c1 - .4)) / .4, a = u < .62 ? -1.15 * ease(u / .62) : -1.15 + 1.75 * Math.pow((u - .62) / .38, 2), y = by + bh * (1 - Math.max(.18, hc) * .8); g.save(); g.translate(cx + 24, y + 12); g.rotate(Math.min(.6, a)); g.globalAlpha = Math.min(1, u * 5); bois(0, 0, -24, -14, 3.4); g.translate(-24, -14); g.rotate(-1.05); g.fillStyle = '#8d9aa6'; g.strokeStyle = '#1c1a18'; g.lineWidth = 1.4; g.beginPath(); g.roundRect(-7, -10, 14, 20, 3); g.fill(); g.stroke(); g.fillStyle = '#d5dee6'; g.fillRect(-5, -8, 3, 16); g.restore(); }
    /* éclat final : halo et rayons */
    if (lum > 0) { const e = 1 - lum, r = bw * (.35 + e * .8), G = g.createRadialGradient(cx, by + bh * .5, 2, cx, by + bh * .5, r); G.addColorStop(0, `rgba(255,236,170,${lum * .75})`); G.addColorStop(1, 'rgba(255,200,90,0)'); g.globalCompositeOperation = 'lighter'; g.fillStyle = G; g.fillRect(cx - r, by + bh * .5 - r, r * 2, r * 2); g.save(); g.translate(cx, by + bh * .5); g.rotate(t * .5); g.fillStyle = `rgba(255,220,130,${lum * .28})`; for (let i = 0; i < 10; i++) { g.rotate(Math.PI / 5); g.beginPath(); g.moveTo(0, 0); g.lineTo(-r * .07, -r * 1.15); g.lineTo(r * .07, -r * 1.15); g.fill(); } g.restore(); g.globalCompositeOperation = 'source-over'; lum = Math.max(0, lum - dt * 1.35); }
    for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; p.l -= dt; if (p.l <= 0) { P.splice(i, 1); continue; } const k = p.l / p.m; p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.t === 'f') { p.vx *= .95; p.vy *= .94; g.globalAlpha = k * .5; g.fillStyle = '#d9c7a4'; g.beginPath(); g.arc(p.x, p.y, p.r * (1.7 - k), 0, 7); g.fill(); }
      else if (p.t === 'e') { p.vy += 330 * dt; g.globalAlpha = Math.min(1, k * 2); g.fillStyle = k > .5 ? '#fff1b8' : '#ffb347'; g.beginPath(); g.arc(p.x, p.y, p.r, 0, 7); g.fill(); }
      else { p.vy += 430 * dt; p.a += p.va * dt; g.save(); g.globalAlpha = Math.min(1, k * 2.5); g.translate(p.x, p.y); g.rotate(p.a); bois(-p.r / 2, 0, p.r / 2, 0, 2.6); g.restore(); } }
    g.globalAlpha = 1;
    if (t >= CHT.sortie) { bout(); return; } requestAnimationFrame(pas);
  }
  function bout() { if (stop) return; stop = 1; cv.remove(); map.classList.remove('vlcam'); map.removeEventListener('pointerdown', rap); map.style.transform = map.style.transition = map.style.transformOrigin = ''; if (nu) nu.style.transform = nu.style.clipPath = nu.style.transition = nu.style.opacity = nu.style.transformOrigin = ''; if (!fini) { fini = 1; o.fini && o.fini(); } o.apres && o.apres(); }
  requestAnimationFrame(pas);
}
