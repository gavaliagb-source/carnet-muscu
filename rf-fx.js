/* Le Puits des Runes : moteur d'effets (12.217.0). Aucune règle du jeu ici, seulement ce qui bouge.
   - Le fond : le puits vu d'en haut, ses anneaux de pierres qui montent vers nous quand on descend (WebGL, rendu à demi-résolution).
     Les phases envoyées au shader sont bouclées (jamais un grand nombre) : l'animation reste fluide même sur un téléphone en précision moyenne.
   - Les « sprites » : cartes et Runes vivent dans une couche à part et glissent vers leur place ; elles ne sont jamais recréées pendant un combat.
   - Particules (canvas 2D), flammes, étiquettes qui sautent, projectile, secousse, éclair.
   Une seule boucle d'animation pour tout. Chargé avant rf-ui.js ; rien ne s'exécute au chargement. */
const RFFX = (() => {
  'use strict';
  let root = null, world = null, stage = null, labs = null, cv = null, ctx = null, bgc = null, gl = null, U = null, raf = 0, last = 0, W = 0, H = 0, dpr = 1, speed = 1, T = 0, shakeT = 0, dirty = false;
  const SP = new Map(), PT = [], TW = [], FIRE = new Map();
  const reduce = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

  /* ---------- Le fond : le puits ---------- */
  /* a = pierre, b = joints et abîme, c = lueur des runes gravées, v = vitesse de descente */
  const MOODS = {
    hall: {a: [.37, .31, .39], b: [.05, .03, .07], c: [.95, .30, .42], v: .2},
    o: {a: [.37, .31, .46], b: [.05, .03, .09], c: [.68, .42, 1], v: .26},
    g: {a: [.40, .56, .68], b: [.03, .07, .12], c: [.46, .88, 1], v: .26},
    f: {a: [.43, .26, .20], b: [.09, .03, .02], c: [1, .50, .15], v: .26},
    e: {a: [.27, .26, .36], b: [.03, .02, .06], c: [1, .86, .34], v: .26},
    shop: {a: [.45, .34, .23], b: [.08, .04, .02], c: [1, .68, .28], v: .04},
    dead: {a: [.30, .24, .24], b: [.06, .02, .02], c: [.92, .14, .14], v: .03}
  };
  const BG = {col: null, tgt: MOODS.hall, v: .2, travel: 0, spin: 0, mist: 0, pulse: 0, kick: 0, dive: 0};
  const FS = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 r;uniform vec4 ph;uniform vec3 ca;uniform vec3 cb;uniform vec3 cc;uniform float k;
float hash(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);}
void main(){
vec2 p=(gl_FragCoord.xy-.5*r)/min(r.x,r.y);p.y-=.05;
float d=length(p)+.0001;
float an=atan(p.y,p.x)/6.2831853+.5;
float z=(1.5+.2*k)/d;
float v=z+ph.x;
float row=floor(v);
float u=(an+ph.y)*18.+.5*mod(row,2.);
vec2 id=vec2(mod(floor(u),18.),mod(row,16.));
vec2 q=vec2(fract(u),fract(v));
float m=smoothstep(0.,.08,q.x)*smoothstep(1.,.92,q.x)*smoothstep(0.,.12,q.y)*smoothstep(1.,.88,q.y);
float tone=.62+.38*hash(id);
vec3 col=mix(cb,ca*tone*(.8+.4*q.y),m);
float rs=step(.88,hash(id+7.3));
float gx=abs(q.x-.5);float gy=q.y-.5;
float dm=gx*.8+abs(gy);float glyph=max(step(abs(dm-.26),.045),step(dm,.07));
float pulse=.55+.45*sin(ph.w+hash(id+3.1)*6.2831853);
col+=cc*rs*m*(glyph*.75+.10)*pulse*smoothstep(1.9,3.3,z);
float fog=smoothstep(.06,.5,d);
col=mix(cb*.35+cc*(.10+.5*k),col,fog);
col+=cc*.05*(.5+.5*sin(an*18.849556+z*.9+ph.z))*fog;
col*=1.-.55*smoothstep(.5,1.15,d);
col+=(hash(gl_FragCoord.xy+ph.w)-.5)*.018;
gl_FragColor=vec4(col,1.);}`;
  function bgInit() {
    gl = null;
    try {
      const g = bgc.getContext('webgl', {antialias: false, alpha: false, preserveDrawingBuffer: false, powerPreference: 'low-power'}); if (!g) return;
      const sh = (ty, src) => { const s = g.createShader(ty); g.shaderSource(s, src); g.compileShader(s); return g.getShaderParameter(s, g.COMPILE_STATUS) ? s : null; };
      const v = sh(g.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'), f = sh(g.FRAGMENT_SHADER, FS); if (!v || !f) return;
      const pr = g.createProgram(); g.attachShader(pr, v); g.attachShader(pr, f); g.linkProgram(pr); if (!g.getProgramParameter(pr, g.LINK_STATUS)) return;
      g.useProgram(pr); const buf = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, buf); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
      const loc = g.getAttribLocation(pr, 'p'); g.enableVertexAttribArray(loc); g.vertexAttribPointer(loc, 2, g.FLOAT, false, 0, 0);
      U = {}; ['r', 'ph', 'ca', 'cb', 'cc', 'k'].forEach(n => { U[n] = g.getUniformLocation(pr, n); });
      gl = g;
    } catch (e) { gl = null; }
  }
  function bgDraw(dt) {
    if (!gl) return;
    const still = reduce(), M = BG.tgt, PI2 = Math.PI * 2;
    if (!BG.col) BG.col = {a: M.a.slice(), b: M.b.slice(), c: M.c.slice()};
    ['a', 'b', 'c'].forEach(n => { for (let j = 0; j < 3; j++) BG.col[n][j] += (M[n][j] - BG.col[n][j]) * Math.min(1, dt * 2.2); });
    BG.v += (M.v - BG.v) * Math.min(1, dt * 1.5); BG.kick *= Math.exp(-dt * 3.2); BG.dive *= Math.exp(-dt * 1.6);
    if (!still) { BG.travel = (BG.travel + dt * (BG.v + BG.dive * 5)) % 16; BG.spin = (BG.spin + dt * .0035) % 1; BG.mist = (BG.mist + dt * .5) % PI2; BG.pulse = (BG.pulse + dt * 1.25) % PI2; }
    const sc = Math.min(.5, 520 / Math.max(W, H, 1)), w = Math.max(64, Math.round(W * sc)), h = Math.max(64, Math.round(H * sc));
    if (bgc.width !== w || bgc.height !== h) { bgc.width = w; bgc.height = h; gl.viewport(0, 0, w, h); }
    gl.uniform2f(U.r, w, h); gl.uniform4f(U.ph, BG.travel, BG.spin, BG.mist, BG.pulse); gl.uniform3fv(U.ca, BG.col.a); gl.uniform3fv(U.cb, BG.col.b); gl.uniform3fv(U.cc, BG.col.c); gl.uniform1f(U.k, Math.min(1.5, BG.kick));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  const mood = k => { BG.tgt = MOODS[k] || MOODS.hall; };
  const kick = v => { BG.kick = Math.max(BG.kick, Math.min(1.5, v)); };
  const dive = (v = 1) => { BG.dive = Math.max(BG.dive, v); };

  /* ---------- Sprites ---------- */
  /* Position (x, y) = le centre, dans le repère du « monde ». Chaque valeur glisse vers sa cible (tx, ty…) ; k = raideur. */
  function add(key, el, o = {}) {
    if (!stage) return null; kill(key);
    const s = {key, el, x: o.x || 0, y: o.y || 0, r: o.r || 0, s: o.s == null ? 1 : o.s, a: o.a == null ? 1 : o.a, fx: 1, w: o.w || 0, h: o.h || 0, k: o.k || 16, z: 0, vx: 0, t0: 0, onStart: null, held: false, j: null, fl: null, die: 0, tf: '', op: -1};
    s.tx = s.x; s.ty = s.y; s.tr = s.r; s.ts = s.s; s.ta = s.a;
    el.classList.add('rf-sp'); stage.appendChild(el); SP.set(key, s); if (o.z != null) setZ(s, o.z); write(s, 0); return s;
  }
  const get = key => SP.get(key);
  const has = key => SP.has(key);
  function setZ(s, z) { if (s.z !== z) { s.z = z; s.el.style.zIndex = String(z); } }
  /* Nouvelle cible. delay (ms) : la valeur reste où elle est jusque-là ; onStart est appelé au départ (un son, par exemple). */
  function to(key, o) {
    const s = typeof key === 'string' ? SP.get(key) : key; if (!s) return null;
    if (o.x != null) s.tx = o.x; if (o.y != null) s.ty = o.y; if (o.r != null) s.tr = o.r; if (o.s != null) s.ts = o.s; if (o.a != null) s.ta = o.a;
    if (o.k != null) s.k = o.k; if (o.z != null) setZ(s, o.z); if (o.w != null) { s.w = o.w; s.h = o.h; s.tf = ''; }
    if (o.delay != null) { s.t0 = T + o.delay; s.onStart = o.onStart || null; } else if (o.onStart) o.onStart();
    return s;
  }
  function set(key, o) { const s = to(key, o); if (!s) return null; s.x = s.tx; s.y = s.ty; s.r = s.tr; s.s = s.ts; s.a = s.ta; s.tf = ''; return s; }
  function kill(key) { const s = SP.get(key); if (!s) return; SP.delete(key); try { s.el.remove(); } catch (e) {} }
  /* Part vers une cible puis disparaît */
  function drop(key, o = {}) { const s = to(key, o); if (!s) return; s.die = T + (o.delay || 0) + (o.ms || 320); s.el.style.pointerEvents = 'none'; SP.delete(key); SP.set(key + '~' + Math.random().toString(36).slice(2, 7), s); }
  /* Le petit ressort qui donne du « jus » : la taille et l'angle oscillent puis se calment */
  function juice(key, amp = .22, rot = 5) { const s = SP.get(key); if (!s) return; s.j = {t: T, amp, rot: rot * (Math.random() < .5 ? -1 : 1)}; }
  /* Retourne le sprite sur lui-même ; mid est appelé quand il est de profil (c'est là qu'on change sa face) */
  function flip(key, mid, ms = 300) { const s = SP.get(key); if (!s) { if (mid) mid(); return; } s.fl = {t: T, ms, mid}; }
  const each = (prefix, fn) => { SP.forEach((s, key) => { if (key.startsWith(prefix) && key.indexOf('~') < 0) fn(s, key.slice(prefix.length)); }); };
  function write(s, lean, js = 1, jr = 0) {
    const tf = `translate3d(${(s.x - s.w / 2).toFixed(1)}px,${(s.y - s.h / 2).toFixed(1)}px,0) rotate(${(s.r + lean + jr).toFixed(2)}deg) scale(${(s.s * js * s.fx).toFixed(3)},${(s.s * js).toFixed(3)})`;
    if (tf !== s.tf) { s.tf = tf; s.el.style.transform = tf; }
    const op = Math.round(clamp(s.a, 0, 1) * 100); if (op !== s.op) { s.op = op; s.el.style.opacity = op >= 100 ? '' : String(op / 100); }
  }
  function stepSprites(dt) {
    const still = reduce();
    SP.forEach((s, key) => {
      if (s.die && T >= s.die) { SP.delete(key); try { s.el.remove(); } catch (e) {} return; }
      if (T >= s.t0) {
        if (s.onStart) { const f = s.onStart; s.onStart = null; try { f(); } catch (e) {} }
        const a = still ? 1 : 1 - Math.exp(-dt * s.k), px = s.x;
        s.x += (s.tx - s.x) * a; s.y += (s.ty - s.y) * a; s.r += (s.tr - s.r) * a; s.s += (s.ts - s.s) * a; s.a += (s.ta - s.a) * a;
        if (Math.abs(s.tx - s.x) < .05) s.x = s.tx; if (Math.abs(s.ty - s.y) < .05) s.y = s.ty; if (Math.abs(s.tr - s.r) < .02) s.r = s.tr; if (Math.abs(s.ts - s.s) < .002) s.s = s.ts;
        const v = dt > 0 ? (s.x - px) / dt : 0; s.vx += (v - s.vx) * Math.min(1, dt * 14);
      }
      if (Math.abs(s.vx) < 2) s.vx = 0;
      let js = 1, jr = 0;
      if (s.j) { const jt = (T - s.j.t) / 1000; if (jt > .7 || still) s.j = null; else { const e = Math.exp(-6.5 * jt); js = 1 + s.j.amp * e * Math.sin(jt * 30 + .4); jr = s.j.rot * e * Math.sin(jt * 24 + .7); } }
      if (s.fl) { const ft = (T - s.fl.t) / s.fl.ms; if (ft >= .5 && s.fl.mid) { const f = s.fl.mid; s.fl.mid = null; try { f(); } catch (e) {} } if (ft >= 1) { s.fl = null; s.fx = 1; } else s.fx = Math.max(.02, Math.abs(Math.cos(ft * Math.PI))); }
      write(s, still ? 0 : clamp(s.vx * .016, -15, 15), js, jr);
    });
  }

  /* ---------- Particules (carrés de lumière), flammes, projectile ---------- */
  function burst(x, y, n, cols, o = {}) {
    if (reduce() || !ctx) return; const sp = o.spread == null ? 150 : o.spread, up = o.up == null ? 70 : o.up;
    for (let k = 0; k < n; k++) { const a = Math.random() * Math.PI * 2, v = sp * (.25 + Math.random() * .75);
      PT.push({x: x + (Math.random() - .5) * (o.w || 0), y: y + (Math.random() - .5) * (o.h || 0), vx: Math.cos(a) * v, vy: Math.sin(a) * v - up, g: o.g == null ? 420 : o.g, life: 0, max: (o.life || .7) * (.5 + Math.random() * .7), size: (o.size || 5) * (.5 + Math.random()), col: cols[k % cols.length], drag: o.drag == null ? 1.6 : o.drag}); }
  }
  /* Flammes qui montent du haut d'un rectangle tant qu'on ne les arrête pas (fire(clé) sans rectangle) */
  function fire(key, rc, power = 1) { if (!rc) { FIRE.delete(key); return; } FIRE.set(key, {x: rc.x, y: rc.y, w: rc.w, p: power, acc: 0}); }
  const FCOL = ['#fff7c2', '#fde047', '#fb923c', '#ef4444', '#7f1d1d'];
  function stepParticles(dt) {
    if (!ctx) return;
    if (!reduce()) FIRE.forEach(F => { F.acc += dt * 150 * F.p; while (F.acc >= 1) { F.acc--; PT.push({x: F.x + Math.random() * F.w, y: F.y + 6 - Math.random() * 6, vx: (Math.random() - .5) * 34, vy: -(50 + Math.random() * 120) * (.7 + .3 * F.p), g: -40, life: 0, max: .4 + Math.random() * .6, size: 4 + Math.random() * 7, fire: 1, drag: .7}); } });
    if (!PT.length && !dirty) return;   /* rien à effacer : on ne touche pas au canvas */
    ctx.clearRect(0, 0, W, H); dirty = PT.length > 0; if (!PT.length) return;
    ctx.globalCompositeOperation = 'lighter';
    for (let k = PT.length - 1; k >= 0; k--) {
      const p = PT[k]; p.life += dt; if (p.life >= p.max) { PT.splice(k, 1); continue; }
      const dr = Math.exp(-p.drag * dt); p.vx *= dr; p.vy = p.vy * dr + p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      const q = p.life / p.max, sz = p.size * (p.fire ? 1 - q * .6 : 1 - q * .4);
      ctx.globalAlpha = p.fire ? (1 - q) * .85 : 1 - q * q; ctx.fillStyle = p.fire ? FCOL[Math.min(4, Math.floor(q * 5))] : p.col; ctx.fillRect(p.x - sz / 2, p.y - sz / 2, sz, sz);
    }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    if (PT.length > 900) PT.splice(0, PT.length - 900);
  }
  /* Un trait de lumière qui file d'un point à un autre (la Frappe, la riposte) */
  function shoot(x0, y0, x1, y1, cols, ms = 230) {
    if (reduce()) return wait(20);
    const bend = (Math.random() < .5 ? -1 : 1) * Math.min(60, Math.abs(y1 - y0) * .25);
    return tween(ms, q => { const e = q * q, x = x0 + (x1 - x0) * e + Math.sin(q * Math.PI) * bend, y = y0 + (y1 - y0) * e;
      for (let k = 0; k < 5; k++) PT.push({x: x + (Math.random() - .5) * 10, y: y + (Math.random() - .5) * 10, vx: (Math.random() - .5) * 50, vy: (Math.random() - .5) * 50, g: 0, life: 0, max: .22 + Math.random() * .2, size: 5 + Math.random() * 7, col: cols[k % cols.length], drag: 3}); });
  }

  /* ---------- Étiquettes, secousse, éclair, attentes ---------- */
  function label(x, y, text, cls = '', o = {}) {
    if (!labs) return null; const d = document.createElement('div'); d.className = 'rf-lab ' + cls;
    if (o.slot) { labs.querySelectorAll('.rf-lab').forEach(x => { if (x.dataset.slot === o.slot) x.remove(); }); d.dataset.slot = o.slot; }   /* 12.245.0 : une seule étiquette par place, la nouvelle chasse l'ancienne */
    if (o.html) d.innerHTML = text; else d.textContent = text;
    const ms = (o.ms || 900) / (reduce() ? 1 : speed);
    d.style.top = clamp(y, 18, Math.max(18, H - 18)).toFixed(0) + 'px'; d.style.setProperty('--dy', (o.dy == null ? -30 : o.dy) + 'px'); d.style.animationDuration = ms + 'ms';
    labs.appendChild(d); const hw = d.offsetWidth / 2 + 6; d.style.left = clamp(x, hw, Math.max(hw, W - hw)).toFixed(0) + 'px';   /* jamais coupée par le bord de l'écran */
    setTimeout(() => d.remove(), ms + 60); return d;
  }
  function shake(power = 1) {
    if (!world || reduce()) return; const d = .22 + Math.min(.4, power * .06);
    world.style.setProperty('--sa', Math.min(16, 2 + power * 3) + 'px'); world.style.setProperty('--sd', d + 's');
    world.classList.remove('rf-shake'); void world.offsetWidth; world.classList.add('rf-shake');
    clearTimeout(shakeT); const w = world; shakeT = setTimeout(() => w.classList.remove('rf-shake'), d * 1000 + 40);
  }
  function flash(col = '#fff') { const f = root && root.querySelector('.rf-flashv'); if (!f || reduce()) return; f.style.background = col; f.classList.remove('rf-go'); void f.offsetWidth; f.classList.add('rf-go'); }
  const wait = ms => new Promise(r => setTimeout(r, reduce() ? Math.min(ms, 30) : ms / speed));
  /* fn(q) est appelé à chaque image, q allant de 0 à 1 ; la promesse se règle à la fin */
  function tween(ms, fn) { return new Promise(res => { if (reduce() || !root) { try { fn(1); } catch (e) {} res(); return; } TW.push({t: 0, ms, fn, res}); }); }
  function stepTweens(dms) {
    for (let k = TW.length - 1; k >= 0; k--) { const w = TW[k]; w.t += dms; const q = Math.min(1, w.t / w.ms); try { w.fn(q); } catch (e) {} if (q >= 1) { TW.splice(k, 1); w.res(); } }
  }
  /* Rectangle d'un élément dans le repère du monde (la secousse déplace les deux pareil) */
  function rect(el) {
    if (!el || !world) return null; const a = el.getBoundingClientRect(), b = world.getBoundingClientRect();
    return {x: a.left - b.left, y: a.top - b.top, w: a.width, h: a.height, cx: a.left - b.left + a.width / 2, cy: a.top - b.top + a.height / 2};
  }
  const point = ev => { const b = world.getBoundingClientRect(); return {x: ev.clientX - b.left, y: ev.clientY - b.top}; };

  /* ---------- Boucle ---------- */
  function size() {
    W = root.clientWidth; H = root.clientHeight; dpr = Math.min(2, window.devicePixelRatio || 1);
    if (cv) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); ctx = cv.getContext('2d'); if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
  }
  function frame(now) {
    raf = 0; if (!root) return;
    const dt0 = clamp((now - last) / 1000 || .016, .001, .05); last = now; const dt = dt0 * speed; T += dt * 1000;
    if (root.clientWidth !== W || root.clientHeight !== H) size();
    bgDraw(dt0); stepSprites(dt); stepTweens(dt * 1000); stepParticles(dt);
    raf = requestAnimationFrame(frame);
  }
  function mount(el) {
    unmount(); root = el;
    el.innerHTML = '<canvas class="rf-bg" aria-hidden="true"></canvas><div class="rf-world"><div class="rf-wrap"></div><div class="rf-stage"></div><canvas class="rf-fxc" aria-hidden="true"></canvas><div class="rf-labs" aria-hidden="true"></div></div><div class="rf-flashv"></div>';
    bgc = el.querySelector('.rf-bg'); world = el.querySelector('.rf-world'); stage = el.querySelector('.rf-stage'); cv = el.querySelector('.rf-fxc'); labs = el.querySelector('.rf-labs');
    BG.col = null; BG.kick = 0; BG.dive = 0; speed = 1; T = 0; last = performance.now();
    size(); bgInit(); raf = requestAnimationFrame(frame);
    return {wrap: el.querySelector('.rf-wrap'), world, stage};
  }
  function unmount() {
    if (raf) cancelAnimationFrame(raf); raf = 0; clearTimeout(shakeT);
    SP.clear(); PT.length = 0; FIRE.clear(); TW.splice(0).forEach(w => { try { w.res(); } catch (e) {} });
    root = world = stage = labs = cv = ctx = bgc = gl = U = null;
  }
  const visible = () => { if (root && !raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };
  try { document.addEventListener('visibilitychange', () => { if (!document.hidden) visible(); }); } catch (e) {}

  return {mount, unmount, mood, kick, dive, add, get, has, to, set, kill, drop, juice, flip, each, burst, fire, shoot, label, shake, flash, wait, tween, rect, point, reduce,
    get speed() { return speed; }, set speed(v) { speed = clamp(+v || 1, .25, 8); }, get gl() { return !!gl; }, get size() { return {w: W, h: H}; }, get count() { return SP.size; }, MOODS};
})();
if (typeof module !== 'undefined') module.exports = RFFX;
