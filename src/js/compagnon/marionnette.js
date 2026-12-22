/* ---------- Marionnette : anime l'image fixe d'un compagnon en déformant une grille (WebGL), sans vidéo ----------
   Réglages par stade (coordonnées de 0 à 1 dans l'image) : eyes [[x, y, rayonX, rayonY]…], head [centre, cou, rayon], tail [base, centre, rayon], glow [[x, y, rayon]…], ts/hs = force queue/tête.
   blinkOrder donne l'ordre des yeux pour un clignement décalé. tear fixe le point de départ de la larme. */
const PUP_VS = `attribute vec2 a;
uniform float br, bounce, hd, tl, sq, m;
uniform vec4 head; uniform float hr; uniform vec4 tail; uniform float trr;
varying vec2 uv;
vec2 rot(vec2 p, vec2 c, float a){ float s = sin(a), co = cos(a); p -= c; return c + vec2(co * p.x - s * p.y, s * p.x + co * p.y); }
void main(){
  uv = a; vec2 p = a;
  p.y = 1.0 - (1.0 - p.y) * (1.0 + br); p.x = 0.5 + (p.x - 0.5) * (1.0 - br * 0.45);
  { vec2 d = (a - head.xy) / hr; p = rot(p, head.zw, hd * exp(-dot(d, d) * 0.9)); }
  { vec2 d = (a - tail.zw) / trr; float far = clamp(length(a - tail.xy) / (trr * 1.6), 0.0, 1.0); p = rot(p, tail.xy, tl * exp(-dot(d, d) * 0.8) * far); }
  p.y -= bounce; p.y = 1.0 - (1.0 - p.y) * (1.0 - sq); p.x = 0.5 + (p.x - 0.5) * (1.0 + sq * 0.6);
  vec2 q = vec2(m + p.x * (1.0 - 2.0 * m), m + p.y * (1.0 - 2.0 * m));
  gl_Position = vec4(q.x * 2.0 - 1.0, 1.0 - q.y * 2.0, 0.0, 1.0);
}`;
const PUP_EYES = 5;
const PUP_FS = `precision mediump float;
varying vec2 uv; uniform sampler2D tex, tex2; uniform float t, dim, blink, full; uniform int blinkEye; uniform vec4 eyes[${PUP_EYES}]; uniform vec3 g0, g1, g2;
vec4 lid(vec4 c, vec2 e, vec2 r){
  if (r.x <= 0.0) return c;
  vec2 d = (uv - e) / r; float rr = dot(d, d);
  if (rr > 1.9) return c;
  vec4 z = texture2D(tex2, uv);
  return vec4(mix(c.rgb, z.rgb, smoothstep(1.8, 1.05, rr) * smoothstep(0.08, 0.6, blink)), c.a);
}
float fl(vec3 g, float k){ if (g.z <= 0.0) return 0.0; vec2 d = (uv - g.xy) / g.z;
  return exp(-dot(d, d)) * (0.22 + 0.2 * (sin(t * 9.0 + k) * 0.5 + sin(t * 13.7 + k * 2.3) * 0.3 + sin(t * 5.1 + uv.y * 30.0) * 0.2)); }
void main(){
  vec4 c = texture2D(tex, uv);
  if (full > 0.5) c = texture2D(tex2, uv);
  else if (blink >= 0.01) {
    for (int i = 0; i < ${PUP_EYES}; i++) {
      if (blinkEye < 0 || i == blinkEye) c = lid(c, eyes[i].xy, eyes[i].zw);
    }
  }
  c.rgb *= (1.0 + fl(g0, 0.0) + fl(g1, 1.7) + fl(g2, 3.1)) * dim;
  gl_FragColor = c;
}`;
let pupGL = null; // WebGL disponible ? (vérifié une fois)
const pupOk = () => { if (pupGL === null) { try { const c = document.createElement('canvas'); pupGL = !!(c.getContext('webgl')); const x = c.getContext('webgl'); const l = x && x.getExtension('WEBGL_lose_context'); if (l) l.loseContext(); } catch (e) { pupGL = false; } } return pupGL; };
class RlPup extends HTMLElement {
  connectedCallback() {
    if (this._on) return; this._on = 1;
    try { this._cfg = JSON.parse(this.getAttribute('cfg') || '{}'); } catch (e) { this._cfg = null; }
    if (!this._cfg || !this._cfg.eyes) { this.fallback(); return; }
    const go = () => { if (!this.isConnected) return; if (!this.clientWidth) { requestAnimationFrame(go); return; } this.init(); };
    go();
  }
  disconnectedCallback() { this._on = 0; cancelAnimationFrame(this._raf); this._raf = 0; if (this._io) this._io.disconnect(); try { const l = this._gl && this._gl.getExtension('WEBGL_lose_context'); if (l) l.loseContext(); } catch (e) {} this._gl = null; }
  fallback() { this.innerHTML = `<img src="${this.getAttribute('src')}" alt="" style="max-width:100%;max-height:100%;object-fit:contain">`; }
  init() {
    const cv = document.createElement('canvas'), dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(this.clientWidth * dpr); cv.height = Math.round(this.clientHeight * dpr); cv.style.cssText = 'width:100%;height:100%;display:block';
    const gl = cv.getContext('webgl', {premultipliedAlpha: false, alpha: true, antialias: true}); if (!gl) { this.fallback(); return; }
    const sh = (ty, src) => { const s = gl.createShader(ty); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, PUP_VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, PUP_FS)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { this.fallback(); return; }
    gl.useProgram(pr); this._gl = gl; this.appendChild(cv);
    const N = 56, v = [], idx = [];
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) v.push(i / N, j / N);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = j * (N + 1) + i; idx.push(k, k + 1, k + N + 1, k + 1, k + N + 2, k + N + 1); }
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW); this._n = idx.length;
    const al = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(al); gl.vertexAttribPointer(al, 2, gl.FLOAT, false, 0, 0);
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    this._U = {}; ['tex', 'tex2', 'full', 't', 'br', 'bounce', 'hd', 'tl', 'sq', 'm', 'head', 'hr', 'tail', 'trr', 'dim', 'blink', 'blinkEye', 'eyes[0]', 'g0', 'g1', 'g2'].forEach(n => this._U[n] = gl.getUniformLocation(pr, n));
    const im = new Image(); im.onload = () => {
      if (!this._gl) return;
      const S = 512, c2 = document.createElement('canvas'); c2.width = c2.height = S; const x = c2.getContext('2d'), k = S / Math.max(im.width, im.height);
      x.drawImage(im, (S - im.width * k) / 2, S - im.height * k, im.width * k, im.height * k); // pieds en bas, centré
      this._ox = (S - im.width * k) / 2 / S; this._sx = im.width * k / S; this._oy = 1 - im.height * k / S; this._sy = im.height * k / S;
      const eyes = new Float32Array(PUP_EYES * 4);
      this._cfg.eyes.forEach(([px, py, rx, ry], i) => {
        if (px >= 0) eyes.set([...this.P(px, py), rx * this._sx, ry * this._sy], i * 4);
      });
      gl.uniform4fv(this._U['eyes[0]'], eyes);
      const c3 = document.createElement('canvas'); c3.width = c3.height = S; const x3 = c3.getContext('2d'); x3.drawImage(c2, 0, 0);
      try { this.closeEyes(x3, x, S); } catch (e) {} // 2e image : les yeux effacés puis refermés d'un trait (clignement et sommeil)
      [c2, c3].forEach((cvs, n) => { gl.activeTexture(gl.TEXTURE0 + n); const tx = gl.createTexture(); if (n) this._t2 = tx; gl.bindTexture(gl.TEXTURE_2D, tx); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cvs);
        [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach(p => gl.texParameteri(gl.TEXTURE_2D, p, gl.LINEAR));
        [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(p => gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE)); });
      gl.uniform1i(this._U.tex, 0); gl.uniform1i(this._U.tex2, 1);
      const sc = this.getAttribute('src') || ''; // vraie image « yeux fermés » (fichier ...c.webp) : remplace l'œil effacé dès qu'elle est chargée
      if (!this.hasAttribute('data-procedural-blink') && /(^|\/)(comp\/[a-z]+\d|fam\/[a-z]+-\d)\.webp$/.test(sc)) { const im2 = new Image(); im2.onload = () => { if (!this._gl || !this._t2) return;
        try { const c4 = document.createElement('canvas'); c4.width = c4.height = S; const g4 = c4.getContext('2d'); g4.drawImage(im2, (S - im.width * k) / 2, S - im.height * k, im.width * k, im.height * k);
          this._real = 1; // en repos on affiche TON image yeux fermés en entier ; pour un clignement, seulement la zone des yeux
          gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this._t2); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c4); } catch (e) {} }; im2.src = sc.replace(/\.webp$/, 'c.webp') + '?v=' + APP_VERSION; }
      this._t0 = performance.now() - Math.random() * 3000; this._nb = 1 + Math.random() * 2;
      try { this.fxPos(); } catch (e) {}
      this._io = new IntersectionObserver(es => { this._vis = es[0].isIntersecting; if (this._vis && !this._raf) this.frame(); }, {threshold: 0}); this._io.observe(this);
      this._vis = true; this.frame();
    };
    im.onerror = () => this.fallback(); im.src = this.getAttribute('src');
  }
  closeEyes(x3, x2, S) { // efface l'œil en prolongeant la fourrure autour, puis trace une paupière fermée
    const src = x2.getImageData(0, 0, S, S), D = src.data, out = x3.getImageData(0, 0, S, S), O = out.data, c = this._cfg, ls = [];
    const px = (X, Y) => { X = Math.max(0, Math.min(S - 1, Math.round(X))); Y = Math.max(0, Math.min(S - 1, Math.round(Y))); const i = (Y * S + X) * 4; return [D[i], D[i + 1], D[i + 2]]; };
    const lum = p => .3 * p[0] + .59 * p[1] + .11 * p[2];
    c.eyes.forEach(e => { if (e[0] < 0) return;
      const cx = (this._ox + e[0] * this._sx) * S, cy = (this._oy + e[1] * this._sy) * S, rx = e[2] * this._sx * S, ry = e[3] * this._sy * S, a = Math.max(3, rx * 1.4), b = Math.max(3, ry * 1.4);
      let dk = [40, 20, 12], dl = 1e9;
      for (let Y = Math.floor(cy - ry); Y <= cy + ry; Y++) for (let X = Math.floor(cx - rx); X <= cx + rx; X++) { if (((X - cx) / rx) ** 2 + ((Y - cy) / ry) ** 2 > 1) continue; const p = px(X, Y), l = lum(p); if (l < dl) { dl = l; dk = p; } }
      const bs = []; for (let k = 0; k < 8; k++) { const an = k * Math.PI / 4, X = cx + Math.cos(an) * (a + 2), Y = cy + Math.sin(an) * (b + 2); bs.push({x: X, y: Y, c: px(X, Y)}); }
      const med = bs.map(s => lum(s.c)).sort((m, n) => m - n)[4], good = bs.filter(s => lum(s.c) >= med * .7), use = good.length >= 3 ? good : bs;
      for (let Y = Math.floor(cy - b); Y <= cy + b; Y++) for (let X = Math.floor(cx - a); X <= cx + a; X++) {
        const r2 = ((X - cx) / a) ** 2 + ((Y - cy) / b) ** 2; if (r2 >= 1) continue;
        let w = 0, R = 0, G = 0, B = 0; use.forEach(s => { const ww = 1 / ((X - s.x) ** 2 + (Y - s.y) ** 2 + 1); w += ww; R += s.c[0] * ww; G += s.c[1] * ww; B += s.c[2] * ww; });
        const f = Math.min(1, (1 - Math.sqrt(r2)) * 4), i = (Y * S + X) * 4; O[i] = D[i] * (1 - f) + R / w * f; O[i + 1] = D[i + 1] * (1 - f) + G / w * f; O[i + 2] = D[i + 2] * (1 - f) + B / w * f; }
      ls.push({cx, cy, rx, ry, dk}); });
    x3.putImageData(out, 0, 0);
    ls.forEach(l => { x3.strokeStyle = `rgba(${Math.round(l.dk[0] * .9)},${Math.round(l.dk[1] * .9)},${Math.round(l.dk[2] * .9)},.95)`; x3.lineWidth = Math.max(1.3, l.ry * .33); x3.lineCap = 'round';
      x3.beginPath(); x3.moveTo(l.cx - l.rx * .95, l.cy - l.ry * .1); x3.quadraticCurveTo(l.cx, l.cy + l.ry * 1.0, l.cx + l.rx * .95, l.cy - l.ry * .1); x3.stroke(); });
  }
  P(x, y) { return [this._ox + x * this._sx, this._oy + y * this._sy]; }
  fxPos() { // place la larme sous l'œil et les « z » au-dessus de la tête de CE compagnon (variables CSS sur le cadre)
    const par = this.parentElement, c = this._cfg; if (!par) return;
    const M = .05, pc = q => ((M + q * (1 - 2 * M)) * 100).toFixed(1) + '%';
    const hc = this.P(c.head[0][0], c.head[0][1]), hp = this.P(c.head[1][0], c.head[1][1]), hr = c.head[2] * this._sy;
    const turn = (q, a) => { const d = [(q[0] - hc[0]) / hr, (q[1] - hc[1]) / hr], w = Math.exp(-(d[0] * d[0] + d[1] * d[1]) * .9), r = a * w, sn = Math.sin(r), co = Math.cos(r), x = q[0] - hp[0], y = q[1] - hp[1]; return [hp[0] + co * x - sn * y, hp[1] + sn * x + co * y]; };
    const e = c.eyes[1][0] >= 0 ? c.eyes[1] : c.eyes[0];
    const tear = c.tear || [e[0] + e[2] * .2, e[1] + e[3] * .9];
    const t = turn(this.P(...tear), .09 * (c.hs || 1));
    const z = turn(this.P(Math.min(.95, c.head[0][0] + c.head[2] * .55), Math.max(.02, c.head[0][1] - c.head[2] * .8)), .07 * (c.hs || 1));
    const s0 = this.P(Math.max(.03, c.head[0][0] - c.head[2] * .85), c.head[0][1] - c.head[2] * .45), s1 = this.P(Math.min(.97, c.head[0][0] + c.head[2] * .85), c.head[0][1] - c.head[2] * .25);
    [['tx', t[0]], ['ty', t[1]], ['zx', z[0]], ['zy', z[1]], ['s0x', s0[0]], ['s0y', s0[1]], ['s1x', s1[0]], ['s1y', s1[1]]].forEach(([k, v]) => par.style.setProperty('--' + k, pc(v)));
    par.classList.add('cpfa');
  }
  frame() {
    this._raf = 0; const gl = this._gl; if (!gl || !this._vis) return;
    if (document.hidden) { this._raf = requestAnimationFrame(() => this.frame()); return; }
    const c = this._cfg, U = this._U, mood = this.getAttribute('mood') || 'idle', t = (performance.now() - this._t0) / 1000, TAU = Math.PI * 2;
    const slow = mood === 'sleep' ? .55 : mood === 'sad' ? .75 : 1;
    let br = (mood === 'sleep' ? .022 : .012) * (Math.sin(t * TAU / (4.2 / slow)) * .5 + .5);
    let blink = 0, blinkEye = -1;
    if (mood === 'sleep') blink = 1;
    else {
      const duration = .16, spacing = .23;
      if (t > this._nb) {
        this._bs = t;
        this._nb = t + (c.blinkOrder ? c.blinkOrder.length * spacing : 0) + 2 + Math.random() * 3;
      }
      let elapsed = t - (this._bs ?? -Infinity);
      if (c.blinkOrder) {
        const slot = Math.floor(elapsed / spacing);
        blinkEye = c.blinkOrder[slot] ?? -1;
        elapsed = blinkEye < 0 ? Infinity : elapsed - slot * spacing;
      }
      if (elapsed >= 0 && elapsed < duration) blink = Math.sin(elapsed / duration * Math.PI);
    }
    let hd = Math.sin(t * TAU / 5.3) * .035 + Math.sin(t * TAU / 2.9) * .012, tl = Math.sin(t * TAU / (2.4 / slow)) * (mood === 'happy' ? .2 : .1), bounce = 0, sq = 0, dim = 1;
    if (mood === 'happy') { const ph = (t * 1.6) % 1; bounce = Math.sin(ph * Math.PI) * .055; sq = ph < .12 ? (1 - ph / .12) * .04 : 0; hd += Math.sin(t * TAU * 1.6) * .03; }
    if (mood === 'sleep') { hd = .07 + Math.sin(t * TAU / 7.5) * .02; tl *= .4; dim = .9; }
    if (mood === 'sad') { hd = .09 + Math.sin(t * TAU / 6) * .012; tl = tl * .4 + .12; dim = .82; br *= .7; }
    const hc = this.P(...c.head[0]), hp = this.P(...c.head[1]), tb = this.P(...c.tail[0]), tc = this.P(...c.tail[1]);
    gl.uniform1f(U.t, t); gl.uniform1f(U.br, br); gl.uniform1f(U.blink, blink); gl.uniform1i(U.blinkEye, blinkEye); gl.uniform1f(U.full, mood === 'sleep' && this._real ? 1 : 0); gl.uniform1f(U.hd, hd * (c.hs || 1)); gl.uniform1f(U.tl, tl * (c.ts || 1));
    gl.uniform1f(U.bounce, bounce); gl.uniform1f(U.sq, sq); gl.uniform1f(U.m, .05); gl.uniform1f(U.dim, dim);
    gl.uniform4f(U.head, hc[0], hc[1], hp[0], hp[1]); gl.uniform1f(U.hr, c.head[2] * this._sy);
    gl.uniform4f(U.tail, tb[0], tb[1], tc[0], tc[1]); gl.uniform1f(U.trr, c.tail[2] * this._sy);
    const gs = (c.glow || []).concat([[0, 0, 0], [0, 0, 0], [0, 0, 0]]).slice(0, 3);
    gs.forEach((g, i) => { const q = this.P(g[0], g[1]); gl.uniform3f(U['g' + i], q[0], q[1], g[2] * this._sy * (mood === 'sad' || mood === 'sleep' ? .6 : 1)); });
    gl.viewport(0, 0, gl.canvas.width, gl.canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawElements(gl.TRIANGLES, this._n, gl.UNSIGNED_SHORT, 0);
    this._raf = requestAnimationFrame(() => this.frame());
  }
}
try { if (!customElements.get('rl-pup')) customElements.define('rl-pup', RlPup); } catch (e) {}
function compStill() { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } }
var COMP_MOODV = {}; // animations d'humeur dédiées (vidéo), ex. {panda0: ['happy']}
function compSrc(k) { return k.img; } /* 12.127.0 : plus d'animation vidéo (ancien dossier comp/ retiré) */
function compArt(k, cls = '') {
  const sl = k.st >= 0 && k.mood === 'sleep' && COMP[k.sp] && (COMP_SL[k.sp] || [])[Math.min(k.st, 2)];
  if (sl) { const src = compPic(k.sp, k.st, 's'); // v= : à augmenter quand on remplace ces images (sinon l'ancienne reste en cache) // au repos le compagnon dort couché : image dédiée, respiration lente, « z » au-dessus de sa tête
    return `<div class="cpw ${cls} slp m-sleep${k.st === 3 ? ' gold' : ''}" style="--cpm:url(${src})"><span class="cpsq" style="width:${Math.min(100, sl[0] / sl[1] * 100).toFixed(1)}%;aspect-ratio:${sl[0]}/${sl[1]};--zx:${sl[2]}%;--zy:${sl[3]}%"><img src="${src}" onerror="this.onerror=null;this.src='${k.img}'" alt="${esc(k.name)}" loading="lazy"><i class="cpfx">z</i><i class="cpfx b">z</i></span></div>`; }
  const own = k.st >= 0 && (COMP_MOODV[k.img.slice(5, -5)] || []).includes(k.mood), D = COMP[k.sp], pc = k.st >= 0 && D && D.pup && D.pup[Math.min(k.st, 2)];
  if (pc && !compStill() && pupOk()) return `<div class="cpw ${cls} pup m-${k.mood}${k.st === 3 ? ' gold' : ''}" style="--cpm:url(${k.img})"><rl-pup src="${k.img}" mood="${k.mood}" cfg='${JSON.stringify(pc)}'${D.blinkArt === false ? ' data-procedural-blink' : ''}></rl-pup><i class="cpfx">${k.mood === 'sleep' ? 'z' : k.mood === 'sad' ? ic('droplet', 12) : '✦'}</i><i class="cpfx b">${k.mood === 'sleep' ? 'z' : '✦'}</i></div>`;
  const tear = k.mood === 'sad' && pc && pc.tear;
  const tearStyle = tear ? ` style="left:${tear[0] * 100}%;top:${tear[1] * 100}%;right:auto;margin-left:-.5em"` : '';
  return `<div class="cpw ${cls} ${k.st < 0 ? 'egg' + (k.ready || k.L >= HATCH_LV - 1 ? ' near' : '') : own ? 'own' : 'm-' + k.mood}${k.st === 3 ? ' gold' : ''}" style="--cpm:url(${k.img})"><img src="${compSrc(k)}" onerror="this.onerror=null;this.src='${k.img}'" alt="${esc(k.name)}" loading="lazy"><i class="cpfx"${tearStyle}>${k.mood === 'sleep' ? 'z' : k.mood === 'sad' ? ic('droplet', 12) : '✦'}</i><i class="cpfx b">${k.mood === 'sleep' ? 'z' : '✦'}</i></div>`;
}
function compMoodTxt(k) {
  if (k.st < 0) return k.ready ? T('Il est prêt à éclore : choisis ton compagnon !', 'It\'s ready to hatch: choose your companion!') : k.L >= HATCH_LV - 1 ? T('Il bouge… il va bientôt éclore !', 'It\'s moving… it will hatch soon!') : T('Chaque séance le réchauffe.', 'Every workout warms it up.');
  return {happy: T('Content : tu t\'es entraîné aujourd\'hui !', 'Happy: you trained today!'), sleep: T('Il se repose avec toi.', 'Resting with you.'), idle: T('Il a hâte de retourner à l\'entraînement.', 'Eager to get back to training.'), sad: T(`Il s'ennuie de toi… ${k.gap} jours sans séance.`, `Misses you… ${k.gap} days without a workout.`)}[k.mood];
}
function compCard() {
  if (!compOn() || !GAME() || !S.history.length) return '';
  bondRest(); const k = compOf(), bl = k.st >= 0 ? bondLv(k.h) : -1, nx = k.st >= 0 && k.st < 3 ? STAGE_H[k.st + 1] : 0, egg = k.st >= 0 && compReady(k.L);
  const sub = k.st < 0 ? (k.ready ? `<b style="color:var(--accent)">${T('Touche pour choisir ton compagnon', 'Tap to choose your companion')}</b>` : T(`Éclot au niveau ${HATCH_LV}`, `Hatches at level ${HATCH_LV}`)) : egg ? `<b style="color:var(--accent)">${T('Un nouvel œuf t\'attend', 'A new egg is waiting')}</b>` : nx ? T(`Grandit à ${nx} cœurs`, `Grows at ${nx} hearts`) : '';
  const pd = k.st >= 0 ? bondPend() : 0;
  return `<button class="compc${bl >= 4 ? ' best' : ''}${pd ? ' cppend' : ''}" data-act="${k.ready ? 'comp-choose' : 'comp-info'}" style="--cc:${k.col}">${compArt(k)}<span style="flex:1;min-width:0"><span class="muted small">${T('Compagnon', 'Companion')}${bl >= 0 ? ` · ${ic('heart', 12)} ${esc(T(BOND[bl][1][0], BOND[bl][1][1]))}` : ''}</span><br><b>${esc(k.name)}</b><br><span class="small muted">${esc(compMoodTxt(k))}</span>${pd ? `<br><b class="small" style="color:var(--cc)">${ic('heart', 13)} ${T(`${pd} cœur${pd > 1 ? 's' : ''} à lui donner : touche pour le caresser`, `${pd} heart${pd > 1 ? 's' : ''} to give: tap to pet`)}</b>` : sub ? `<br><span class="small" style="color:var(--accent)">${sub}</span>` : ''}</span></button>`;
}
function compEvolutionTrack(k, species) {
  return `<section><div class="cpfhead"><h3>${T('Évolution', 'Evolution')}</h3>
    ${ib(T('Comment il grandit', 'How it grows'), T('Ton familier gagne de l’XP avec toutes tes activités. Au niveau 10 puis 20, il attend son rituel d’éveil au Refuge du Village pour changer de forme. Au niveau 30, il prend sa forme dorée et un nouvel œuf apparaît.', 'Your familiar earns XP from all your activities. At level 10 then 20, it waits for its awakening ritual at the Village Refuge to change form. At level 30, it takes its golden form and a new egg appears.'))}</div>
    <ol class="cpfstages">${[1, 10, 20, 30].map((hearts, i) => {
      const unlocked = i <= k.st, current = i === k.st;
      const name = i === 3 ? T('Doré', 'Golden') : T(...species.n[i]);
      return `<li data-lv="${hearts}" class="${current ? 'current' : ''}"${current ? ' aria-current="step"' : ''}>
        <span class="cpfstageart" title="${esc(unlocked ? name : T('Forme verrouillée', 'Locked form'))}">${unlocked
          ? `<img src="${compPic(k.sp, i)}" alt="${esc(name)}"${i === 3 ? ' style="filter:sepia(.9) saturate(2.4) brightness(1.08)"' : ''}>`
          : ic('lock', 17)}</span>
        <b class="cpfstagepoints" aria-label="${T(`niveau ${hearts}`, `level ${hearts}`)}">${T('niv.', 'lv.')} ${hearts}</b></li>`;
    }).join('')}</ol></section>`;
}
function compInfo() {
  const k = compOf(); if (k.st < 0) { if (k.ready) compChoose(); else modal(`<h2>${esc(k.name)}</h2><div class="cpbig" style="--cc:${k.col}">${compArt(k)}</div><p class="muted" style="text-align:center">${esc(compMoodTxt(k))}</p><p class="small muted">${T(`Ton œuf éclot au niveau ${HATCH_LV}. Tu choisiras alors ton compagnon parmi toutes les créatures.`, `Your egg hatches at level ${HATCH_LV}. You will then choose your companion among all the creatures, your class's one is suggested.`)}</p><button class="btn block" data-act="close">${T('Fermer', 'Close')}</button>`); return; }
  bondRest(); const c = compSt(), D = COMP[k.sp], me = c.own[k.sp];
  const others = Object.keys(c.own).filter(s => s !== k.sp && COMP[s]);
  const element = {feu: 'feu', foudre: 'fou', terre: 'ter', glace: 'gla', vent: 'ven', lumiere: 'lum'}[RaidFamiliars.species[k.sp]?.[0]];
  const hue = EL[element]?.[2] || k.col;
  const mood = {happy: T('Content', 'Happy'), sleep: T('Au repos', 'Resting'), idle: T('Impatient', 'Eager'), sad: T('Triste', 'Sad')}[k.mood];
  const pending = bondPend();
  modal(`<div class="cpfscroll" style="--cc:${hue}"><div class="cpfhero">
    <button class="btn sm cpfclose" data-act="close" aria-label="${T('Fermer', 'Close')}">${ic('x', 19)}</button>
    <div class="cpbig">${compArt(k)}</div>
    <h2 class="cpfname">${esc(k.name)}</h2>
    <p class="cpfkind">${esc(T(...D.s))}</p>${(() => { try { const F = FamVoice.fiche(k.sp); return F ? `<p class="cpftrait">${esc(T(...F.trait))}</p>${loreBtn('lore-f', k.sp, T('Lire sa légende', 'Read its legend'))}` : ''; } catch (e) { return ''; } })()}
    <span class="cpfmood" title="${esc(compMoodTxt(k))}">${mood}</span>
    </div><div class="cpfbody">
    ${compEvolutionTrack(k, D)}
    ${bondHtml(k.h, bondDay().n, k)}
    ${(() => { try { const tx = famPuits(k.sp); return tx ? `<section><div class="cpfhead"><h3>${T('Au Donjon et au raid', 'In the Dungeon and the raid')}</h3></div><p class="small" style="margin:4px 0 0">${esc(tx)}</p></section>` : ''; } catch (e) { return ''; } })()}
    ${compReady(k.L) ? `<button class="btn block chbtn" style="--cc:#eab308;margin-bottom:12px" data-act="comp-choose">${T('Un œuf t\'attend : choisis ton familier', 'An egg is waiting: choose your familiar')}</button>` : ''}
    ${others.length ? `<label class="small muted">${T('Mes compagnons', 'My companions')}</label><div class="cpown">${others.map(s => { const o = compOfSp(s); return `<div class="cpo" style="--cc:${o.col}"><img src="${o.img}" alt=""><span style="flex:1;min-width:0"><b>${esc(o.name)}</b><br><span class="small muted">${ic('heart', 11)} ${esc(T(BOND[bondLv(o.h)][1][0], BOND[bondLv(o.h)][1][1]))} · ${o.h}</span></span><button class="btn sm" data-act="comp-act" data-k="${s}">${T('Le prendre', 'Take along')}</button></div>`; }).join('')}</div>
      <p class="small muted" style="margin:6px 0 12px">${T('Seul ton compagnon actif gagne des cœurs. Chacun garde les siens quand tu changes.', 'Only your active companion earns hearts. Each one keeps its own when you switch.')}</p>` : ''}
    <button class="btn block" data-act="comp-ren" data-k="${k.sp}">${ic('pencil', 15)} ${T('Changer son nom', 'Change its name')}</button>
    </div></div><footer class="cpfactions"><button class="btn primary block" data-act="comp-pet">
      ${ic('heart', 18)} ${T('Caresser', 'Pet companion')}${pending ? ` · +${pending} ${pending === 1 ? T('cœur', 'heart') : T('cœurs', 'hearts')}` : ''}</button></footer>`, {id: 'cpinfo'});
}
/* 12.190.0 : le nom d'un familier se change quand on veut (Autel d'éveil, fiche) ; vide = son nom d'origine */
const famNameOk = v => String(v || '').replace(/\s+/g, ' ').trim().slice(0, 20);
function famRename(k) {
  const c = compSt(), me = c.own[k]; if (!me || !COMP[k]) return; const o = compOfSp(k);
  const m = modal(`${shHead(T('Changer son nom', 'Change its name'))}<div class="sbd"><div class="row" style="gap:12px;align-items:center"><img src="${o.img}" alt="" width="72" height="72"><input id="famnm" maxlength="20" value="${esc(me.n || '')}" placeholder="${esc(o.base)}" aria-label="${T('Nom du familier', 'Familiar name')}" style="flex:1;min-width:0"></div><p class="small muted" style="margin:8px 0 0">${T(`Laisse vide pour reprendre « ${esc(o.base)} ».`, `Leave empty to go back to “${esc(o.base)}”.`)}</p></div><div class="sft"><button class="btn primary block" data-act="comp-renok" data-k="${k}">${T('Enregistrer', 'Save')}</button></div>`, {id: 'famren'});
  const f = m.querySelector('#famnm'); f.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); m.querySelector('[data-act="comp-renok"]').click(); } });
}
function compOfSp(sp) { const c = compSt(), a = c.act; c.act = sp; try { return compOf(); } finally { c.act = a; } }
/* Choisir son compagnon à l'éclosion : toutes les créatures, celle de ta classe en premier (pv = aperçu du mode test, ne change rien) */
var chSel = '', chPv = false, chFav = [];
/* 12.190.0 (choix du propriétaire) : le joueur choisit son familier et l'obtient ; plus de 4 préférés ni de hasard. */
const chNeed = () => { const c = compSt(); return Math.min(1, compList().filter(k => chPv || !c.own[k]).length); };
function compChoose(pv) {
  if (pv !== undefined) { chPv = !!pv; chSel = ''; chFav = []; }
  const c = compSt(), sug = compSugg(), keys = Object.keys(COMP).filter(s => !COMP[s].egg && (!COMP[s].old || COMP[s].ok)).sort((a, b) => (b === sug) - (a === sug) || (!!COMP[a].old) - (!!COMP[b].old) || (!COMP[b].ok) - (!COMP[a].ok));
  chFav = chFav.filter(s => COMP[s] && COMP[s].ok && (chPv || !c.own[s])); const need = chNeed(), full = chFav.length >= need;
  const tile = s => { const D = COMP[s], mine = !chPv && c.own[s], on = chFav.includes(s), dis = !D.ok || mine; return `<button class="cpt${on ? ' on' : ''}${dis ? ' dis' : ''}" style="--cc:${D.c}" data-act="comp-sel" data-k="${s}" aria-pressed="${on}"${dis ? ' disabled' : ''}>${s === sug ? `<span class="cpsug">${T('Ta classe', 'Your class')}</span>` : ''}<img src="${D.ok ? compPic(s, 0) : 'fam/oeuf.webp'}" alt=""${D.ok ? '' : ' style="filter:grayscale(1) opacity(.5)"'}><b>${esc(T(D.s[0], D.s[1]))}</b><span class="small muted">${mine ? T('Déjà à toi', 'Already yours') : !D.ok ? T('Image à venir', 'Picture coming') : on ? T('Choisi', 'Chosen') : D.k ? esc(pclName(D.k)) : ''}</span></button>`; };
  const html = `<h2 style="margin:0 0 4px">${T('Choisis ton familier', 'Choose your familiar')}</h2><p class="small muted" style="margin:0 0 10px">${chPv ? T('Aperçu du mode test : rien ne change dans ta partie.', 'Test mode preview: nothing changes in your progress.') : T('Touche celui que tu veux : c’est lui qui sort de l’œuf. Les autres s’achètent au Refuge.', 'Tap the one you want: it’s the one that hatches. The others can be bought at the Refuge.')}${!chPv && c.carry ? ' ' + T('Les familiers ont été remis à zéro : celui qui sort de cet œuf reprend le niveau et les cœurs de ton meilleur familier d’avant.', 'Familiars have been reset: the one that hatches from this egg takes over the level and hearts of your best previous familiar.') : ''}</p>
    <div class="cpch">${keys.map(tile).join('')}</div>
    ${(() => { const s = chFav[0], F = s && (() => { try { return FamVoice.fiche(s); } catch (e) { return null; } })(); return F ? `<div class="cpchd" style="--cc:${COMP[s].c}"><b>${esc(T(...COMP[s].s))}</b><span>${esc(T(...F.trait))}</span>${loreBtn('lore-f', s, T('Lire sa légende', 'Read its legend'))}</div>` : `<p class="small muted" style="margin:8px 0 0;text-align:center">${T('Touche un familier pour voir son caractère.', 'Tap a familiar to see its character.')}</p>`; })()}
    <button class="btn primary block" style="margin-top:10px" data-act="comp-hatch" ${full && need > 0 ? '' : 'disabled'}>${full && need > 0 ? T(`Prendre : ${esc(T(COMP[chFav[0]].s[0], COMP[chFav[0]].s[1]))}`, `Take: ${esc(T(COMP[chFav[0]].s[0], COMP[chFav[0]].s[1]))}`) : T('Touche un familier', 'Tap a familiar')}</button>
    <button class="btn block" data-act="close" style="margin-top:8px">${chPv ? T('Fermer', 'Close') : T('Plus tard', 'Later')}</button>`;
  const m = document.querySelector('.modal .cpchm'); if (m) m.innerHTML = html; else modal(`<div class="cpchm">${html}</div>`);
}
function compHatch() { const need = chNeed(); if (!need || chFav.length < need) return; const s = chFav[0]; chFav = []; compPick(s); }
function compPick(s) {
  const D = COMP[s]; if (!D || !D.ok) return;
  if (chPv) { closeAll(); toast(T('Aperçu : rien n\'a changé', 'Preview: nothing changed')); return; }
  const c = compSt(); if (c.own[s]) return; const first = !c.act;
  if (!first) { if (!((c.eggs || 0) > 0)) return; c.eggs--; }
  const from = compOf(), kp = first && c.keep; c.own[s] = {h: kp ? +kp.h || 0 : 0, ...(kp && kp.n ? {n: kp.n} : {}), at: new Date().toISOString()}; c.act = s; if (kp) delete c.keep;
  /* 12.106.0 : niveau, éveil et cœurs repris du meilleur familier retiré par la remise à zéro */
  if (c.carry) { try { RuneliftV2.famOf(S); const F = S.familiars.list; F[s] = {...(F[s] || {}), xp: Math.max(0, +c.carry.xp || 0), ev: Math.max(0, Math.min(2, +c.carry.ev || 0))}; c.own[s].h = Math.max(+c.own[s].h || 0, +c.carry.h || 0); } catch (e) {} delete c.carry; }
  save(); closeAll(); render();
  compEvolve({...from, st: -1, img: compEgg(s), sp: '', mood: 'egg', name: first ? from.name : T('Nouvel œuf', 'New egg'), ready: true}, compOf()); /* l'œuf de la créature choisie éclot */
}
/* Mode test caché (7 touches sur le numéro de version) : voir toutes les créatures, stades, liens et humeurs sans rien changer à ta partie */
var labSel = {sp: 'panda', bl: 1, mood: 'happy'};
var SBL = [0, 2, 3, 4]; // palier de lien qui donne chaque stade
const labSecretCompanions = () => [GHOST_ART && 'fantome', PAR_ART && 'parasite'].filter(Boolean);
const compPreviewReady = sp => COMP[sp].ok || labSecretCompanions().includes(sp);
function compFake(sp, bl, mood) {
  const D = COMP[sp];
  if (bl < 0 || !compPreviewReady(sp)) { const nm = T('Œuf mystérieux', 'Mystery egg'); return {sp, st: -1, L: HATCH_LV, h: 0, img: compEgg(sp), base: nm, name: nm, col: D.c, mood: 'egg', gap: 1, ready: true, key: '-1:'}; }
  const h = BOND[bl][0], st = compStage(h), s2 = Math.min(st, 2), base = T(D.n[s2][0], D.n[s2][1]) + (st === 3 ? T(' doré', ' (golden)') : '');
  return {sp, st, L: 30, h, img: compPic(sp, s2), base, name: base, col: D.c, mood, gap: mood === 'sad' ? 9 : 1, ready: false, key: st + ':' + sp};
}
function labOpen() {
  const k = compFake(labSel.sp, labSel.bl, labSel.mood), chip = (a, v, l, on) => `<button class="btn sm${on ? ' primary' : ''}" data-act="lab-set" data-k="${a}" data-v="${v}">${l}</button>`;
  const speciesChip = sp => chip('sp', sp, `${esc(T(...COMP[sp].s))}${compPreviewReady(sp) ? '' : ` <span class="small" style="opacity:.7">· ${T('à venir', 'coming')}</span>`}`, labSel.sp === sp);
  const secrets = labSecretCompanions();
  const html = `<h2>🧪 ${T('Mode test', 'Test mode')}</h2><p class="small muted" style="margin-top:0">${T('Rien ici ne change ta partie : c\'est juste un aperçu. Ton vrai compagnon est dans Guilde, onglet Aujourd\'hui.', 'Nothing here changes your progress: it\'s just a preview. Your real companion is in Guild, Today tab.')}</p>
    ${GHOST_ART ? `<button class="btn primary block" data-act="lab-ghost" style="margin:4px 0 10px">${T('Tester la rencontre de la méduse', 'Test the jellyfish encounter')}</button>` : ''}
    ${secrets.length ? `<h3 class="small">${T('Créatures secrètes', 'Secret creatures')}</h3><div class="row" style="gap:6px;flex-wrap:wrap;margin:8px 0">${secrets.map(speciesChip).join('')}</div>` : ''}
    <button class="btn block" data-act="lab-choose" style="margin:4px 0 10px">${T('Voir l\'écran de choix', 'See the choice screen')}</button>
    <div class="row" style="gap:6px;flex-wrap:wrap;margin:8px 0">${Object.keys(COMP).filter(sp => !COMP[sp].egg).map(speciesChip).join('')}</div>
    <div class="row" style="gap:6px;flex-wrap:wrap;margin:8px 0">${chip('bl', -1, T('Œuf', 'Egg'), labSel.bl === -1)}${BOND.map((b, i) => chip('bl', i, esc(T(b[1][0], b[1][1])), labSel.bl === i)).join('')}</div>
    <div class="row" style="gap:6px;flex-wrap:wrap;margin:8px 0">${[['happy', T('Content', 'Happy')], ['sleep', T('Repos', 'Resting')], ['idle', T('Impatient', 'Eager')], ['sad', T('Triste', 'Sad')]].map(([v, l]) => chip('mood', v, l, labSel.mood === v)).join('')}</div>
    <div class="cpbig" style="--cc:${k.col}">${compArt(k)}</div><p class="muted small" style="text-align:center;margin:0 0 10px">${esc(compMoodTxt(k))}</p>
    <div class="compc${k.st >= 3 ? ' best' : ''}" style="--cc:${k.col};cursor:default">${compArt(k)}<span style="flex:1;min-width:0"><span class="muted small">${T('Compagnon', 'Companion')}${k.st >= 0 ? ` · ${ic('heart', 12)} ${esc(T(BOND[labSel.bl][1][0], BOND[labSel.bl][1][1]))}` : ''}</span><br><b>${esc(k.name)}</b><br><span class="small muted">${esc(compMoodTxt(k))}</span></span></div>
    ${k.st >= 0 ? `<div style="--cc:${k.col}">${bondHtml(k.h + (BOND[labSel.bl + 1] ? Math.round((BOND[labSel.bl + 1][0] - k.h) * .4) : 20), 6, k)}</div>
      <div class="small muted" style="margin:12px 0 6px">${T('Fin de séance', 'End of workout')}</div>
      <div class="cpfin" style="--cc:${k.col}"><img src="${k.img}" alt=""><span><b>${esc(k.name)}</b> <b class="cph">+5 ${ic('heart', 14)}</b>${labSel.bl >= 2 ? `<br>${T('Il t\'a rapporté un cadeau', 'Brought you a gift')} <b>+${GOLD2.comp[labSel.bl >= 4 ? 1 : 0]} ${T('Or', 'Gold')}</b>` : ''}${labSel.bl >= 4 ? `<br><b style="color:var(--cc)">${T('Un nouvel œuf t\'attend !', 'A new egg is waiting!')}</b>` : ''}</span></div>
      ${labSel.bl >= 1 ? `<div class="small muted" style="margin:12px 0 6px">${T('Pendant le repos', 'During rest')}</div><div class="labrest"><span id="tcompx"><img src="${k.img}" alt=""></span><span style="flex:1">${T('Repos', 'Rest')} <b>1:24</b></span><span class="small muted">« ${esc((l => T(l[0], l[1]))(compVoice('gen', k.sp)))} »</span></div>` : ''}` : ''}
    ${compPreviewReady(labSel.sp) ? `<button class="btn block" data-act="lab-evo" style="margin-top:12px">✨ ${k.st <= 0 ? T('Voir l\'éclosion', 'See the hatching') : T('Voir l\'évolution', 'See the evolution')}</button>` : ''}
    <button class="btn block" data-act="lab-off" style="margin-top:8px">${T('Cacher le mode test', 'Hide test mode')}</button>
    <button class="btn block" data-act="close" style="margin-top:8px">${T('Fermer', 'Close')}</button>`;
  const m = document.querySelector('.modal .labm');
  if (m) m.innerHTML = html; else modal(`<div class="labm">${html}</div>`);
}
function ghostTestStatus() {
  $('#ghost-test-status')?.remove();
  if (!labGhostRun || !$('#app')) return;
  const [view, fr, en] = GH_TEST_VIEWS[labGhostRun.n];
  const panel = document.createElement('div');
  panel.id = 'ghost-test-status';
  panel.className = 'card';
  panel.innerHTML = `<div class="row between"><b class="small" role="status">${T(`Test du fantôme · ${labGhostRun.n}/3`, `Ghost test · ${labGhostRun.n}/3`)}</b>
    <button class="btn sm" data-act="lab-ghost-cancel">${T('Quitter le test', 'End test')}</button></div>
    <details><summary class="small">${T('Indice', 'Hint')}</summary><p class="small" style="margin:6px 0">${T(fr, en)}</p>
    ${cur().v === view ? '' : `<button class="btn sm" data-act="go" data-v="${view}">${T('Ouvrir ce menu', 'Open this menu')}</button>`}</details>`;
  $('#app').prepend(panel);
}
function labGhost() {
  if (S.active) { toast(T('Termine ta séance avant de lancer le test.', 'Finish your workout before starting the test.')); return; }
  labGhostRun = {n: 0, v: GH_TEST_VIEWS[0][0]};
  closeAll();
  setRoot('profile');
  go(labGhostRun.v);
  toast(T('Cherche la méduse dans les menus. Le test ne donne aucune récompense dans ta partie.', 'Look for the jellyfish in the menus. The test doesn’t give you any rewards in your game.'));
}
/* Mode test : aperçu des classes et des coffres, sans rien changer à ta partie */
var labC = {k: 'g', look: 'm', lv: 0};
function labCls() {
  const chip = (a, v, l, on) => `<button class="btn sm${on ? ' primary' : ''}" data-act="lab-c" data-k="${a}" data-v="${v}">${l}</button>`, k = labC.k, x = PCL[k], lv = PCL_LV[labC.lv], nx = PCL_LV[labC.lv + 1];
  const html = `<h2>🧪 ${T('Classes', 'Classes')}</h2><p class="small muted" style="margin-top:0">${T('Rien ici ne change ta partie : c\'est juste un aperçu.', 'Nothing here changes your progress: it\'s just a preview.')}</p>
    <div class="row" style="gap:6px;flex-wrap:wrap;margin:8px 0">${PCL_ALL.map(c => chip('k', c, esc(pclName(c)), k === c)).join('')}</div>
    <div class="row" style="gap:6px;flex-wrap:wrap;margin:8px 0">${chip('look', 'm', T('Homme', 'Male'), labC.look === 'm')}${chip('look', 'f', T('Femme', 'Female'), labC.look === 'f')}</div>
    <div class="row" style="gap:6px;flex-wrap:wrap;margin:8px 0">${PCL_LV.map((l, i) => chip('lv', i, T(l[1][0], l[1][1]), labC.lv === i)).join('')}</div>
    <div style="text-align:center">${pclImg(k, 260, labC.look, labC.lv, true)}</div>
    <div class="card" style="margin-top:8px"><div class="sysh" style="margin:0">[ ${T('TA CLASSE', 'YOUR CLASS')} ]</div>
      <div class="row" style="gap:12px;align-items:center;margin-top:8px">${pclImg(k, 84, labC.look, labC.lv)}<div style="flex:1;min-width:0"><b class="bossn">${esc(pclName(k))} ${esc(T(lv[1][0], lv[1][1]))}</b><div class="small muted">${T('Maîtrise', 'Mastery')} ${labC.lv + 1} · ${lv[0]} ${T('jours', 'days')}</div></div></div>
      ${nx ? `<div class="goal sysbar" style="margin:8px 0 2px"><div style="width:50%"></div></div><div class="small muted">${T('Prochain titre dans', 'Next title in')} ${Math.round((nx[0] - lv[0]) / 2)} ${T('jours', 'days')}</div>` : `<div class="small" style="color:#f5c542;margin-top:6px">${T('Maîtrise maximale', 'Maximum mastery')}</div>`}</div>
    <p class="small muted" style="margin:8px 0">${esc(T(x[2][0], x[2][1]))}</p>
    <button class="btn block" data-act="lab-chests">🎁 ${T('Aperçu des coffres', 'Chest preview')}</button>
    <button class="btn block" data-act="close" style="margin-top:8px">${T('Fermer', 'Close')}</button>`;
  const m = document.querySelector('.modal .labc');
  if (m) m.innerHTML = html; else modal(`<div class="labc">${html}</div>`);
}
function labFrames() {
  const d = 60, cell = (k, lbl, extra = '', cls = '') => `<div style="text-align:center"><span class="frw ${cls}" style="--d:${d}px;--m:url(frm/ice.webp)"><span class="frph">A</span>${extra}</span><div class="small muted" style="margin-top:-6px">${lbl}</div></div>`;
  const img = '<img class="frimg" src="frm/ice.webp" alt="" draggable="false">', sp = [0, 60, 120, 180, 240, 300].map((a, i) => `<i class="frsp" style="--a:${a}deg;--dl:${(i * .35).toFixed(2)}s"></i>`).join('');
  modal(`<h2>🧪 ${T('Cadres peints', 'Painted frames')}</h2><p class="small muted" style="margin-top:0">${T('Aperçu du cadre Glace en 5 versions. Rien ne change dans ta partie.', 'Preview of the Ice frame in 5 versions. Nothing changes in your progress.')}</p>
    <div class="grid2" style="grid-template-columns:1fr 1fr;gap:4px 0">
      <div style="text-align:center"><span class="avatar${rkFrame('S', 'ice')}" style="width:${d}px;height:${d}px;display:inline-flex;margin:${d * .38}px;font-size:26px"><span style="margin:auto">A</span></span><div class="small muted" style="margin-top:-6px">${T('Actuel (anneau qui tourne)', 'Current (spinning ring)')}</div></div>
      ${cell('', T('Peint fixe', 'Painted, still'), img)}
      ${cell('', T('Peint qui tourne', 'Painted, rotating'), img, 'fra-rot')}
      ${cell('', T('Peint qui pulse', 'Painted, pulsing'), img, 'fra-pulse')}
      ${cell('', T('Peint avec reflet', 'Painted, with shine'), img, 'fra-sheen')}
      ${cell('', T('Peint avec étincelles', 'Painted, with sparkles'), img + sp)}
    </div>
    <button class="btn block" data-act="close" style="margin-top:8px">${T('Fermer', 'Close')}</button>`);
}
function labChests() {
  modal(`<h2>🎁 ${T('Coffres', 'Chests')}</h2><p class="small muted" style="margin-top:0">${T('Touche un coffre pour voir son ouverture. Rien ne change dans ta partie.', 'Tap a chest to see it open. Nothing changes in your progress.')}</p>
    <div class="grid2" style="gap:8px">${[0, 1, 2, 3].map(r => `<button class="btn" style="padding:8px;display:flex;flex-direction:column;align-items:center;gap:4px" data-act="lab-chest" data-r="${r}">${chestSvg(r, 96)}<b style="color:${CHR[r][2]}">${esc(T(CHR[r][0], CHR[r][1]))}</b></button>`).join('')}</div>
    <button class="btn block" data-act="close" style="margin-top:12px">${T('Fermer', 'Close')}</button>`);
}
function compEvolve(from, to) {
  const hatch = from.st < 0, gold = to.st === 3;
  modal(`<h2 style="text-align:center">${hatch ? T('Ton œuf éclot !', 'Your egg hatches!') : gold ? T('Forme dorée !', 'Golden form!') : T('Ton compagnon évolue !', 'Your companion evolves!')}</h2>
    <div class="cpbig cpevo" id="cpevo" style="--cc:${to.col}">${compArt(from)}<div class="cpflash"></div></div>
    <p style="text-align:center;margin:6px 0 2px"><b id="cpevon" style="font-size:18px">${esc(from.name)}</b></p><p class="muted small" style="text-align:center;margin:0 0 12px" id="cpevot">…</p>
    ${hatch && !to.fake ? `<div class="row" id="cpevonm" style="gap:8px;margin:0 0 12px;display:none"><input id="compnm" maxlength="20" placeholder="${esc(to.base)}"><button class="btn primary" data-act="comp-name">OK</button></div>` : ''}
    <button class="btn primary block" data-act="close">${T('Super !', 'Awesome!')}</button>`);
  setTimeout(() => { const w = $('#cpevo'); if (!w) return; w.classList.add('go'); setTimeout(() => { const t = document.createElement('div'); t.innerHTML = compArt(to); w.querySelector('.cpw').replaceWith(t.firstElementChild); if (!w.isConnected || !$('#cpevon')) return; $('#cpevon').textContent = to.name; $('#cpevot').textContent = hatch ? T('Il te suivra dans toute ton aventure. Donne-lui un nom :', 'It will follow you on your whole adventure. Give it a name:') : T(`${from.base} → ${to.base}`, `${from.base} → ${to.base}`); const nb = $('#cpevonm'); if (nb) nb.style.display = ''; if (S.settings.haptic !== false) haptic([40, 60, 40, 60, 200]); }, 560); }, 700);
}
