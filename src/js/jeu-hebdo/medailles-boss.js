/* ===================== 12.302.0 : médailles frappées des boss du mois =====================
   « La pièce qui tourne » (demandée par le propriétaire, essai « Les douze trophées ») : une médaille de métal par boss, sa forme et son métal à elle, « … vaincu » et le mois gravés dessus.
   - Le relief est dessiné à partir du dessin du boss (boss/bc<n>.webp) dans un canvas 1024 (bmRelief), puis éclairé par un programme (bmFs) : même contexte WebGL et même boucle que les anneaux (rgGl, rgOn, anneaux.js).
   - Toucher = deux tours ; glisser = on la fait tourner au doigt. Sans WebGL ou avec le mouvement réduit : image fixe med/m<n>.webp (refaite par scripts/anneaux.js), aussi utilisée sur le mur.
   - La même gravure bouge sur la bannière équipée (bbScan) : le programme des cartes (bcFs) sur fond noir. */
const BM_METAL = {bronze: [[.17, .125, .085], [.66, .47, .27]], argent: [[.13, .135, .15], [.68, .68, .66]], cuivre: [[.20, .09, .055], [.74, .40, .25]], fer: [[.085, .085, .09], [.40, .39, .38]], or: [[.24, .16, .05], [.84, .64, .27]]};
/* [métal, forme (g dents, s festons, p polygone, e étoile, c rond), nombre] */
const BM_DEF = [['fer', 'g', 18], ['cuivre', 's', 12], ['or', 'p', 4], ['argent', 'p', 7], ['fer', 'p', 8], ['cuivre', 'e', 16], ['argent', 's', 9], ['fer', 'e', 9], ['bronze', 'p', 6], ['or', 's', 8], ['argent', 'e', 12], ['bronze', 'c', 0]];
const bmFs = `precision highp float;uniform sampler2D A;float h(vec2 q){q=fract(q*vec2(.1031,.1030));q+=dot(q,q.yx+33.33);return fract((q.x+q.y)*q.x*43.7);}
float n(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float fb(vec2 q){return n(q)*.55+n(q*2.1+3.)*.3+n(q*4.3+7.)*.15;}
uniform float r,px;uniform vec2 m;uniform vec3 m0,m1,enc;
vec4 X(vec2 u){return texture2D(A,u)*step(abs(u.x-.5),.5)*step(abs(u.y-.5),.5);}float H(vec2 u){return texture2D(A,u).r;}
void main(){
 vec2 p=vec2(gl_FragCoord.x/px,1.-gl_FragCoord.y/px);
 float c=cos(r),s=sin(r)*sign(c),ac=max(abs(c),.03);vec2 q=(p-.5)*2.08;float ep=.085*abs(sin(r)),sg=sign(sin(r)*c);
 vec2 w=vec2(q.x/ac,q.y)*.5+.5;float face=X(w).a,tr=0.;for(int i=1;i<=9;i++)tr=max(tr,X(vec2((q.x+sg*ep*float(i)/9.)/ac,q.y)*.5+.5).a);
 float e=1.6/1024.,e2=5./1024.;vec2 g=vec2(H(w+vec2(e,0))-H(w-vec2(e,0)),H(w+vec2(0,e))-H(w-vec2(0,e)))+.55*vec2(H(w+vec2(e2,0))-H(w-vec2(e2,0)),H(w+vec2(0,e2))-H(w-vec2(0,e2)));
 vec4 tx=X(w);float em=tx.g;
 g+=((vec2(n(w*420.),n(w*420.+9.))-.5)*.035+(vec2(n(w*vec2(40.,900.)),n(w*vec2(900.,40.)))-.5)*.02)*(1.-em*.8);
 vec3 N=normalize(vec3(-g*3.4,1.));N=vec3(N.x*abs(c)+N.z*s,N.y,abs(N.z*abs(c)-N.x*s));
 vec3 L=normalize(vec3(-.55+m.x*.9,-.75+m.y*.9,.75)),hv=normalize(L+vec3(0,0,1));float df=max(dot(N,L),0.),nh=max(dot(N,hv),0.),sp=pow(nh,46.),sp2=pow(nh,9.);
 vec3 rf=reflect(vec3(0,0,-1),N);float ci=smoothstep(-.25,.75,-rf.y)*.55+.30*smoothstep(.35,.42,-rf.y+rf.x*.4)*smoothstep(.72,.6,-rf.y+rf.x*.4);
 float us=smoothstep(.30,.75,tx.r),pt=fb(w*7.)*.5+.5*fb(w*23.);
 vec3 mt=mix(m0,m1,us*(.55+.45*pt));vec3 k=mt*(.16+.95*df+.75*ci)+mix(vec3(1.,.9,.75),m1/max(m1.r,.1),.4)*(sp*.75*(.35+.65*us)+sp2*.16*us);
 vec3 eb=mix(enc*enc*1.15,vec3(dot(enc*enc,vec3(.3,.55,.15))),.28)+.012;vec3 el=eb*(.35+.8*df)*(.9+.2*pt)+vec3(1.)*pow(nh,90.)*.35+enc*ci*.10;k=mix(k,el,em*(1.-smoothstep(.27,.36,tx.r)));
 vec3 tk=mix(m0,m1,.4)*(.45+.6*smoothstep(-.9,.2,-q.y))*(.75+.25*step(.5,fract(q.y*46.)));
 float a=max(face,tr);k=mix(tk,k,face/max(a,.01));gl_FragColor=vec4(k*a,a);}`;
function bmProf(k, n, a) {
  if (k === 'c') return 1;
  if (k === 'p') { const s = 2 * Math.PI / n, x = ((a + Math.PI / 2) % s + s) % s - s / 2; return Math.min(Math.cos(Math.PI / n) / Math.cos(x), n === 4 ? .93 : .985); }
  if (k === 'g') return .955 + .045 * Math.max(-1, Math.min(1, Math.sin(a * n) * 2.6));
  if (k === 's') return .93 + .07 * Math.abs(Math.cos(a * n / 2));
  return .90 + .10 * Math.abs(((a * n / 6.2832) % 1 + 1) % 1 - .5) * 2;
}
/* Le relief : rouge = hauteur du métal, vert = émail de couleur, transparence = contour */
function bmRelief(im, i, top, bot) {
  const S = 1024, [, k, n] = BM_DEF[i], I = k === 'p' ? Math.min(1, Math.cos(Math.PI / n) * 1.03) : k === 'c' ? 1 : .93, mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }, [c, y] = mk(S, S), g = (v, e = 0) => `rgb(${v},${e},0)`;
  const path = q => { y.beginPath(); for (let j = 0; j <= 720; j++) { const a = j / 720 * 6.28319, R = 490 * bmProf(k, n, a) * q; y[j ? 'lineTo' : 'moveTo'](512 + Math.cos(a) * R, 512 + Math.sin(a) * R); } y.closePath(); };
  y.save(); path(1); y.clip(); y.fillStyle = g(60); y.fillRect(0, 0, S, S); const Ri = k === 'p' && n < 6 ? .70 : .735, ro = 490 * I * Ri;
  y.fillStyle = g(60, 255); y.beginPath(); y.arc(512, 512, ro, 0, 7); y.fill();
  y.filter = 'blur(4px)'; y.strokeStyle = g(215); y.lineWidth = 34; path(.972); y.stroke(); y.filter = 'blur(2px)'; y.strokeStyle = g(175); y.lineWidth = 7; y.beginPath(); y.arc(512, 512, ro, 0, 7); y.stroke();
  const Rt = 490 * I * (Ri + .105); y.filter = 'blur(1.4px)'; y.fillStyle = g(205); y.textAlign = 'center'; y.textBaseline = 'middle';
  const arc = (s, mid, f) => { if (!s) return; let fs = Math.round(68 * I), A, tt; do { y.font = fs + 'px "Fell SC",Georgia,serif'; A = [...s].map(h => y.measureText(h).width + 4); tt = A.reduce((a, b) => a + b, 0) / Rt; fs -= 3; } while (tt > 2.5 && fs > 30); let a = mid - f * tt / 2; [...s].forEach((h, j) => { const d = A[j] / Rt / 2 * f; a += d; y.save(); y.translate(512 + Math.cos(a) * Rt, 512 + Math.sin(a) * Rt); y.rotate(a + f * Math.PI / 2); y.fillText(h, 0, 0); y.restore(); a += d; }); };
  arc(top, -Math.PI / 2, 1); arc(bot, Math.PI / 2, -1); for (const a of [0, Math.PI]) { y.beginPath(); y.arc(512 + Math.cos(a) * Rt, 512, 10, 0, 7); y.fill(); }
  const Z = Math.round(ro * 1.60), [c3, z] = mk(Z, Z); z.drawImage(im, 0, 0, Z, Z); const D = z.getImageData(0, 0, Z, Z), d = D.data, [l0, l1] = BC_DEF[i][1];
  for (let j = 0; j < d.length; j += 4) { const l = (.3 * d[j] + .55 * d[j + 1] + .15 * d[j + 2]) / 255; d[j] = Math.min(255, Math.max(80, 105 + 150 * (l - l0) / (l1 - l0))); d[j + 1] = 0; d[j + 2] = 0; d[j + 3] = d[j + 3] > 110 ? 255 : d[j + 3] * 2.2; } z.putImageData(D, 0, 0);
  const [c4, s] = mk(Z, Z); s.drawImage(im, 0, 0, Z, Z); s.globalCompositeOperation = 'source-in'; s.fillStyle = g(150); s.fillRect(0, 0, Z, Z); const Y = 512 - Z * .51;
  y.filter = 'blur(7px)'; y.drawImage(c4, 512 - Z / 2, Y); y.filter = 'blur(1.1px)'; y.globalAlpha = .86; y.drawImage(c3, 512 - Z / 2, Y); y.restore(); return c;
}
/* Programmes et images, dans le contexte partagé. Une image de relief pèse 4 Mo : on garde les 2 dernières */
const bmPg = {}, bmT = new Map();
function bmProg(k, fs, names) {
  const g = rgGl(); if (!g) return null; if (bmPg[k] && bmPg[k].g === g) return bmPg[k].p ? bmPg[k] : null; g.getExtension('OES_standard_derivatives');
  const mk = (t, s) => { const x = g.createShader(t); g.shaderSource(x, s); g.compileShader(x); return x; }, p = g.createProgram();
  g.attachShader(p, mk(g.VERTEX_SHADER, 'attribute vec2 v;void main(){gl_Position=vec4(v,0.,1.);}')); g.attachShader(p, mk(g.FRAGMENT_SHADER, fs)); g.bindAttribLocation(p, 0, 'v'); g.linkProgram(p);
  if (!g.getProgramParameter(p, g.LINK_STATUS)) { console.warn('médaille', k); bmPg[k] = {g, p: null}; return null; }
  const U = {}; names.forEach(n => { U[n] = g.getUniformLocation(p, n); }); return (bmPg[k] = {g, p, U});
}
function bmTex(key, src) {
  const g = rgGl(); if (!g) return null; const o = bmT.get(key); if (o && o.g === g) return o.t; const t = g.createTexture(); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, t); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, src);
  [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T].forEach(w => g.texParameteri(g.TEXTURE_2D, w, g.CLAMP_TO_EDGE)); [g.TEXTURE_MIN_FILTER, g.TEXTURE_MAG_FILTER].forEach(w => g.texParameteri(g.TEXTURE_2D, w, g.LINEAR));
  bmT.set(key, {g, t}); const L = [...bmT.keys()].filter(x => x[0] === key[0]); if (L.length > 2) { const x = bmT.get(L[0]); if (x.g === g) g.deleteTexture(x.t); bmT.delete(L[0]); } return t;
}
function bmPaint(P, tex, cv, set) {
  const g = P.g, w = cv.width, h = cv.height; if (g.canvas.width !== w) g.canvas.width = w; if (g.canvas.height !== h) g.canvas.height = h; g.viewport(0, 0, w, h); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); g.useProgram(P.p); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
  g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, tex); g.uniform1i(P.U.A, 0); set(g, P.U); g.drawArrays(g.TRIANGLES, 0, 3); const x = cv.getContext('2d'); x.clearRect(0, 0, w, h); x.drawImage(g.canvas, 0, 0); return true;
}
const bmImgs = {}, bmImg = i => bmImgs[i] || (bmImgs[i] = (async () => { const im = new Image(); im.src = `boss/bc${i}.webp`; await im.decode(); return im; })().catch(e => { delete bmImgs[i]; throw e; }));
/* Une image de la médaille : a = angle, x et y = d'où vient la lumière */
function bmDraw(i, src, key, cv, a, x, y) {
  const P = bmProg('m', bmFs, ['A', 'r', 'px', 'm', 'm0', 'm1', 'enc']); if (!P) return false; const M = BM_METAL[BM_DEF[i][0]];
  return bmPaint(P, bmTex(key, src), cv, (g, U) => { g.uniform1f(U.px, cv.width); g.uniform1f(U.r, a); g.uniform2f(U.m, x, y); g.uniform3f(U.m0, ...M[0]); g.uniform3f(U.m1, ...M[1]); g.uniform3f(U.enc, ...BC_DEF[i][0]); });
}
const bmTop = i => bcName(i).n + (/^(Mère|Cend|Douce)/.test(BOSSES[i][0]) ? T(' vaincue', ' defeated') : T(' vaincu', ' defeated'));
const bmStage = (i, cls = '') => `<button class="bmed ${cls}" data-act="bm-spin" data-i="${i}" aria-label="${esc(T('Médaille de ', 'Medal of ') + bcName(i).n + T(', touche pour la faire tourner', ', tap to spin it'))}"><img src="med/m${i}.webp" alt=""></button>`;
/* Anime la médaille `.bmed` de cette fenêtre ; y = année gagnée, 0 = pas encore */
async function bmPlay(root, y) {
  const el = root.querySelector('.bmed'); if (!el || rgCalm() || !rgGl()) return; const i = +el.dataset.i;
  try {
    const [im] = await Promise.all([bmImg(i), Promise.race([document.fonts.load('60px "Fell SC"'), new Promise(r => setTimeout(r, 1500))]).catch(() => {})]); if (!el.isConnected) return;
    const rel = bmRelief(im, i, bmTop(i), bcMonth(i, y)), cv = document.createElement('canvas'), key = 'm' + i + LOC() + (y || ''); cv.width = cv.height = Math.min(680, Math.round(el.offsetWidth * Math.min(2.5, devicePixelRatio || 1))); cv.setAttribute('aria-hidden', 'true');
    const s = el.bm = {a: 0, v: 0, t0: performance.now(), from: 0, spin: 1, drag: null, lx: 0, tx: 0};
    const d = (id, c, t) => { const n = performance.now(), dt = Math.min(.1, (n - (s.n || n)) / 1000); s.n = n; s.lx += (s.tx - s.lx) * .12;
      if (s.spin) { const e = Math.min(1, (n - s.t0) / 2400); s.a = s.from + (1 - (1 - e) ** 3) * Math.PI * 4; if (e >= 1) { s.spin = 0; s.a %= Math.PI * 2; } } else if (s.drag === null) { s.a += s.v * dt; s.v *= Math.pow(.18, dt); if (Math.abs(s.v) < .6) { const r = Math.round(s.a / Math.PI) * Math.PI; s.v = 0; s.a += (r - s.a) * Math.min(1, dt * 5); } }
      return bmDraw(i, rel, key, c, s.a + (s.drag === null ? .2 * Math.sin(t * .7) : 0), s.lx * .6 + .55 * Math.sin(t * .55), .2 * Math.cos(t * .43)); };
    if (!d(i, cv, 0)) return; el.appendChild(cv); el.classList.add('on'); rgOn.set(el, {el, id: i, cv, d}); if (!rgT) rgT = requestAnimationFrame(rgTick);
    el.addEventListener('pointerdown', e => { s.drag = e.clientX; s.px = e.clientX; s.pt = performance.now(); s.mv = 0; try { el.setPointerCapture(e.pointerId); } catch (x) {} });
    el.addEventListener('pointermove', e => { const b = el.getBoundingClientRect(); s.tx = ((e.clientX - b.left) / b.width - .5) * 2; if (s.drag === null) return; const dx = e.clientX - s.px, n = performance.now(); if (Math.abs(e.clientX - s.drag) > 6) { s.mv = 1; s.spin = 0; } if (s.mv) { s.a += dx * .016; s.v = Math.max(-14, Math.min(14, dx * 16 / Math.max(8, n - s.pt))); } s.px = e.clientX; s.pt = n; });
    ['pointerup', 'pointercancel'].forEach(k => el.addEventListener(k, () => { s.drag = null; s.tx = 0; }));
  } catch (e) { console.warn('médaille', e); }
}
function bmSpin(el) { const s = el && el.bm; if (!s || s.mv) { if (s) s.mv = 0; return; } if (s.spin) return; s.from = s.a; s.t0 = performance.now(); s.spin = 1; try { haptic([18]); } catch (e) {} }

/* ---------- La bannière équipée bouge comme la carte ---------- */
const bbFs = (() => { const cut = bcFs.indexOf(' k=mix(k,noir,smoothstep(1.115-aa'), sw = [
  ['varying vec2 p;uniform sampler2D A,B;', 'uniform sampler2D A;uniform vec4 bw;uniform vec2 sz;'], ['vec2 P=vec2(p.x,p.y*1.4);', 'vec2 p=vec2(gl_FragCoord.x,sz.y-gl_FragCoord.y)/sz,P=p*bw.xy+bw.zw;'], ['k=pap;', 'k=noir*(.9+.35*fb(P*9.));'],
  ['float cad=step(.062,P.x)*step(P.x,.938)*step(.062,P.y)*step(P.y,1.115),', 'float cad=1.,'], ['k=mix(k,pap,si);k=mix(k,noir,N', 'k=mix(k,pap,max(si,smoothstep(.06,.16,al)));k=mix(k,noir,N']];
  return sw.reduce((s, [a, b]) => { if (!s.includes(a)) console.warn('bannière', a); return s.replace(a, b); }, bcFs.slice(0, cut)) + '\n float ga=p.x<.48?mix(.627,.565,p.x/.48):mix(.565,.125,clamp((p.x-.48)/.34,0.,1.));k*=1.-ga*dk;gl_FragColor=vec4(k,1.);}'; })().replace('uniform float t,r,px,K;', 'uniform float t,r,px,K,dk;');
function bbDraw(i, im, cv, t, box) {
  const P = bmProg('b', bbFs, ['A', 't', 'r', 'px', 'K', 'dk', 'bw', 'sz', 'm', 'enc', 'lum', 'mv']); if (!P) return false; const D = BC_DEF[i];
  /* place du dessin dans l'image fixe ban/bn-mb<n>.webp (1024 × 570) : une unité de carte = 546,5 px, centre à 699 px */
  const u = box.w / 1024 * 546.5, W = cv.width, H = cv.height;
  return bmPaint(P, bmTex('b' + i, im), cv, (g, U) => { g.uniform1f(U.t, t); g.uniform1f(U.r, (t + 6) % 9 - .2 < 0 ? 99 : (t + 6) % 9 - .2); g.uniform1f(U.px, u); g.uniform1f(U.K, i); g.uniform1f(U.dk, box.dk); g.uniform2f(U.sz, W, H); g.uniform4f(U.bw, W / u, H / u, .5 - (box.x + box.w * .6829) / u, .063 - box.y / u); g.uniform3f(U.enc, ...D[0]); g.uniform3f(U.lum, ...D[1]); g.uniform3f(U.mv, ...D[2]); });
}
/* Appelé par rgScan : les grandes bannières de boss (profil, fiche d'un ami, aperçu, carte de héros) */
function bbScan() {
  document.querySelectorAll(':is(.pfhead,.frhero,.pvbn,.hcbn)[class*=" bn-mb"]:not([data-bb])').forEach(el => {
    const i = +(el.className.match(/ bn-mb(\d+)/) || [])[1], w = el.clientWidth, h = el.clientHeight; if (!BC_DEF[i] || w < 200 || !h) return; el.dataset.bb = i; if (rgCalm() || rgSlow || !rgGl()) return;
    bmImg(i).then(im => {
      if (!el.isConnected || el.querySelector(':scope>.bbcv')) return; const q = Math.min(2, devicePixelRatio || 1), cv = document.createElement('canvas'), hc = el.closest('.hcwrap.big') && el.classList.contains('hcbn'); cv.className = 'bbcv'; cv.width = Math.round(w * q); cv.height = Math.round(h * q); cv.setAttribute('aria-hidden', 'true');
      const W = cv.width, H = cv.height, bw = hc ? H * .64 * 1024 / 570 : Math.max(W, H * 1024 / 570), bh = bw * 570 / 1024, box = hc ? {w: bw, x: W - bw, y: (H - bh) * .06, dk: 0} : {w: bw, x: (W - bw) / 2, y: (H - bh) * .6, dk: 1};
      let l = -9; const d = (id, c, t) => { if (t - l > 0 && t - l < .08) return true; l = t; return bbDraw(i, im, c, t, box); }; /* 12 images par seconde, comme la carte */
      if (!d(i, cv, 3)) return; el.prepend(cv); el.classList.add('bblive'); rgOn.set(cv, {el: cv, id: i, cv, d}); if (!rgT) rgT = requestAnimationFrame(rgTick);
    }).catch(() => {});
  });
}
