/* Le Puits des Runes (12.213.0, mode test) : écran du jeu de cartes. Règles dans rf-engine.js.
   Ouvert depuis le hall de l'Arène (bouton du mode test). Run en cours gardée sur l'appareil (localStorage runelift-rf) ;
   progression (paquets, mises, album, records) dans S.rf, donc synchronisée. Aucune récompense tant que le propriétaire n'a pas validé le jeu.
   Look : fond qui tourbillonne (WebGL, basse résolution), effet d'écran ancien, police pixel (assets/rf/), cartes en 3D qui flottent.
   Toutes les classes d'état sont préfixées rf- et uniques (12.211.0 : « flash » de l'appli ; 12.212.0 : rf-pop était déjà la fenêtre). */
const RFUI = (() => {
  'use strict';
  const t = (fr, en) => T(fr, en), nm = n => t(n[0], n[1]), en = () => { try { return isEN(); } catch (e) { return false; } };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
  const KEY = 'runelift-rf';
  /* Icônes Lucide (tracés d'origine) */
  const IP = {
    f: '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>',
    g: '<line x1="2" x2="22" y1="12" y2="12"/><line x1="12" x2="12" y1="2" y2="22"/><path d="m20 16-4-4 4-4"/><path d="m4 8 4 4-4 4"/><path d="m16 4-4 4-4-4"/><path d="m8 20 4-4 4 4"/>',
    e: '<path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z"/>',
    o: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
    heart: '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>',
    coins: '<circle cx="8" cy="8" r="6"/><path d="M18.09 10.37A6 6 0 1 1 10.34 18"/><path d="M7 6h1v4"/><path d="m16.71 13.88.7.71-2.82 2.82"/>',
    x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
    roll: '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
    help: '<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><path d="M12 17h.01"/>',
    crown: '<path d="M11.562 3.266a.5.5 0 0 1 .876 0L15.39 8.87a1 1 0 0 0 1.516.294L21.183 5.5a.5.5 0 0 1 .798.519l-2.834 10.246a1 1 0 0 1-.956.734H5.81a1 1 0 0 1-.957-.734L2.02 6.02a.5.5 0 0 1 .798-.519l4.276 3.664a1 1 0 0 0 1.516-.294z"/><path d="M5 21h14"/>',
    skull: '<path d="m12.5 17-.5-1-.5 1h1z"/><path d="M15 22a1 1 0 0 0 1-1v-1a2 2 0 0 0 1.56-3.25 8 8 0 1 0-11.12 0A2 2 0 0 0 8 20v1a1 1 0 0 0 1 1z"/><circle cx="15" cy="12" r="1"/><circle cx="9" cy="12" r="1"/>',
    left: '<path d="m15 18-6-6 6-6"/>', right: '<path d="m9 18 6-6-6-6"/>',
    spark: '<path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"/>',
    book: '<path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H19a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H6.5a1 1 0 0 1 0-5H20"/>',
    scroll: '<path d="M15 12h-5"/><path d="M15 8h-5"/><path d="M19 17V5a2 2 0 0 0-2-2H4"/><path d="M8 21h12a2 2 0 0 0 2-2v-1a1 1 0 0 0-1-1H11a1 1 0 0 0-1 1v1a2 2 0 1 1-4 0V5a2 2 0 1 0-4 0v2a1 1 0 0 0 1 1h3"/>',
    gem: '<path d="M6 3h12l4 6-10 13L2 9Z"/><path d="M11 3 8 9l4 13 4-13-3-6"/><path d="M2 9h20"/>',
    layers: '<path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z"/><path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65"/><path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65"/>',
    sword: '<path d="M14.5 17.5 3 6V3h3l11.5 11.5"/><path d="m13 19 6-6"/><path d="m16 16 4 4"/><path d="m19 21 2-2"/>',
    trash: '<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>',
    list: '<path d="M3 12h.01"/><path d="M3 18h.01"/><path d="M3 6h.01"/><path d="M8 12h13"/><path d="M8 18h13"/><path d="M8 6h13"/>',
    tag: '<path d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z"/><circle cx="7.5" cy="7.5" r="1.5"/>',
    ticket: '<path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z"/><path d="M13 5v2"/><path d="M13 17v2"/><path d="M13 11v2"/>',
    lock: '<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
    album: '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M3 9h18"/><path d="M9 21V9"/>',
    skip: '<path d="m6 17 5-5-5-5"/><path d="m13 17 5-5-5-5"/>',
    dumbbell: '<path d="M14.4 14.4 9.6 9.6"/><path d="M18.657 21.485a2 2 0 1 1-2.829-2.828l-1.767 1.768a2 2 0 1 1-2.829-2.829l6.364-6.364a2 2 0 1 1 2.829 2.829l-1.768 1.767a2 2 0 1 1 2.828 2.829z"/><path d="m21.5 21.5-1.4-1.4"/><path d="M3.9 3.9 2.5 2.5"/><path d="M6.404 12.768a2 2 0 1 1-2.829-2.829l1.768-1.767a2 2 0 1 1-2.828-2.829l2.828-2.828a2 2 0 1 1 2.829 2.828l1.767-1.768a2 2 0 1 1 2.829 2.829z"/>'
  };
  const i = (k, sz = 16) => `<svg width="${sz}" height="${sz}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IP[k] || ''}</svg>`;
  /* Couleurs des éléments sur une carte claire */
  const SC = {f: '#d9480f', g: '#0b74b5', e: '#b7791f', o: '#6d28d9'};
  /* Images de Runes déjà faites (Arène) quand le thème va ; sinon une tuile dessinée */
  const RPIC = {fureur: 'colere', orage: 'tempete', jumeaux: 'jumeaux', duelliste: 'duel', echo: 'echo', hydre: 'hydre', phenix: 'phenix', sang: 'soif', miroir: 'lien', glacon: 'sangfroid', forgeron: 'forgevive', lance: 'perce', acrobate: 'elan', sournois: 'chasseur', couronne: 'maitre', trinite: 'faux', banniere: 'egide', mystere: 'pacte', vampire: 'vampire', elixir: 'fiole', os: 'secours', cambrioleur: 'bourreau', randonneur: 'premier', bottes: 'rempart', fruit: 'festin', patience: 'sablier', eclaboussure: 'contagion', supernova: 'eternel'};
  const RICO = {braise: 'f', glace: 'g', nuit: 'o', agate: 'g', pointe: 'o', sanguine: 'f', tresor: 'e', bourse: 'coins', avare: 'coins', nuage: 'coins', lune: 'o', fusee: 'spark', marchand: 'coins', oeuf: 'gem', savant: 'book', constellation: 'spark', devineresse: 'scroll', astrologue: 'book', baron: 'crown', rois: 'crown', reine: 'crown', masque: 'skull', midas: 'crown', portrait: 'album', sourire: 'spark', quatre: 'layers', raccourci: 'skip', alliage: 'layers', abstrait: 'gem', eclipse: 'o', ouroboros: 'roll', titan: 'dumbbell', cascadeur: 'dumbbell', cerveau: 'spark'};
  const runeArt = id => RPIC[id] ? `<img src="assets/arena/rune_${RPIC[id]}.webp" alt="" draggable="false">` : `<span class="rf-rico">${i(RICO[id] || 'spark', 24)}</span>`;
  const DIR = 'assets/dungeon/';
  const foeName = id => { try { const d = ArenaEngine.FOE_INFO[id]; return d ? nm(d.name) : id; } catch (e) { return id; } };
  const foeArt = id => { try { return DIR + ArenaEngine.FOE_INFO[id].art + '.webp'; } catch (e) { return ''; } };
  const sfx = (k, a, b) => { try { RogueSfx.play(k, a, b); } catch (e) {} };
  const music = k => { try { RogueMusic.play(k); } catch (e) {} };
  const buzz = ms => { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {} };
  const fmt = n => { n = Math.round(n); try { return n.toLocaleString(typeof LOC === 'function' ? LOC() : 'fr-CA'); } catch (e) { return String(n); } };
  const fmtM = m => { const v = Math.round(m * 100) / 100; return (v >= 1000 ? fmt(v) : String(v)).replace('.', t(',', '.')); };
  const reduce = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
  let speed = 1;
  const wait = ms => new Promise(r => setTimeout(r, reduce() ? Math.min(ms, 30) : ms / speed));

  let el = null, run = null, screen = 'hall', busy = false, pop = null, anim = null, dealt = [], pick = {deck: 'braise', stake: 0};

  /* ---------- Progression gardée (S.rf, synchronisée) ---------- */
  const M0 = () => ({ante: 0, wins: 0, runs: 0, dmg: 0, lvl: 1, dw: [], st: {}, al: []});
  function meta() { try { S.rf = S.rf && typeof S.rf === 'object' ? S.rf : M0(); const m = S.rf; Object.entries(M0()).forEach(([k, v]) => { if (m[k] == null) m[k] = v; }); return m; } catch (e) { return M0(); } }
  const gym = () => { try { return (S.history || []).length; } catch (e) { return 0; } };
  const metaFor = () => { const m = meta(); return {ante: m.ante, wins: m.wins, lvl: m.lvl, gym: gym(), decksWon: m.dw.length}; };
  const saveS = () => { try { save(); } catch (e) {} };
  function metaRun(r, won) {
    const m = meta(); m.ante = Math.max(m.ante, r.ante); m.dmg = Math.max(m.dmg, r.best | 0); m.lvl = Math.max(m.lvl, ...RF.HK.map(k => r.hl[k].lv));
    (r.seen || []).forEach(id => { if (!m.al.includes(id)) m.al.push(id); });
    if (won) { m.wins++; if (!m.dw.includes(r.deck0)) m.dw.push(r.deck0); m.st[r.deck0] = Math.max(m.st[r.deck0] == null ? -1 : m.st[r.deck0], r.stake); }
    saveS();
  }
  const stakeMax = d => { const s = meta().st[d]; return Math.min(RF.STAKES.length - 1, s == null ? 0 : s + 1); };

  const store = () => { try { if (run && !run.over) localStorage.setItem(KEY, JSON.stringify(run)); else localStorage.removeItem(KEY); } catch (e) {} };
  const stored = () => { try { const r = JSON.parse(localStorage.getItem(KEY) || 'null'); return r && r.v === 3 ? r : null; } catch (e) { return null; } };
  const cls = () => { try { const k = (S.attr || {}).cls || 'g'; return RF.CLASSES[k] ? k : 'g'; } catch (e) { return 'g'; } };
  const KIND = k => [t('Petit ennemi', 'Small foe'), t('Gros ennemi', 'Big foe'), t('Boss', 'Boss')][k];
  const where = () => `${t('Prof.', 'Depth')} ${run.ante}${run.ante <= RF.TUNE.antes ? '/' + RF.TUNE.antes : ''} · ${KIND(run.kind)}`;

  /* ---------- Fond qui tourbillonne (WebGL, rendu en basse résolution puis agrandi) ---------- */
  const BGC = {hall: [[.55, .12, .2], [.08, .05, .16]], select: [[.12, .32, .45], [.03, .07, .12]], fight: [[.1, .4, .3], [.02, .09, .08]], boss: [[.62, .1, .12], [.1, .02, .04]], shop: [[.45, .25, .08], [.09, .05, .02]], win: [[.6, .45, .1], [.1, .06, .02]], fail: [[.5, .08, .1], [.08, .02, .03]], pack: [[.38, .14, .55], [.07, .03, .12]], end: [[.35, .1, .4], [.06, .02, .08]]};
  const BG = {gl: null, raf: 0, c: null, t0: 0, col: BGC.hall, tgt: BGC.hall, kick: 0};
  function bgInit(cv) {
    try {
      const gl = cv.getContext('webgl', {antialias: false, alpha: false, preserveDrawingBuffer: false}); if (!gl) return false;
      const vs = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
      const fs = `precision mediump float;uniform vec2 r;uniform float t;uniform vec3 a;uniform vec3 b;uniform float k;
        void main(){vec2 uv=(gl_FragCoord.xy-.5*r)/min(r.x,r.y);float d=length(uv);float an=atan(uv.y,uv.x)+t*.12+d*(2.6+k*2.)-t*.05;
        vec2 q=vec2(cos(an),sin(an))*d*3.;for(int i=0;i<4;i++){q+=vec2(sin(q.y*1.7+t*.21),cos(q.x*1.5-t*.17))*.42;}
        float v=.5+.5*sin(q.x*1.3+q.y*1.1+t*.3);float w=smoothstep(.15,.95,v);vec3 c=mix(b,a,w);c+=a*.25*smoothstep(.85,1.,v);
        c*=1.-.55*smoothstep(.35,1.25,d);gl_FragColor=vec4(c,1.);}`;
      const sh = (ty, src) => { const s = gl.createShader(ty); gl.shaderSource(s, src); gl.compileShader(s); return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null; };
      const v = sh(gl.VERTEX_SHADER, vs), f = sh(gl.FRAGMENT_SHADER, fs); if (!v || !f) return false;
      const pr = gl.createProgram(); gl.attachShader(pr, v); gl.attachShader(pr, f); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return false;
      gl.useProgram(pr); const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      BG.gl = gl; BG.c = cv; BG.u = {r: gl.getUniformLocation(pr, 'r'), t: gl.getUniformLocation(pr, 't'), a: gl.getUniformLocation(pr, 'a'), b: gl.getUniformLocation(pr, 'b'), k: gl.getUniformLocation(pr, 'k')};
      return true;
    } catch (e) { return false; }
  }
  function bgFrame(now) {
    BG.raf = 0; if (!el || !BG.gl) return;
    const gl = BG.gl, cv = BG.c, w = Math.max(60, Math.round(el.clientWidth / 4)), h = Math.max(100, Math.round(el.clientHeight / 4));
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; gl.viewport(0, 0, w, h); }
    BG.col = BG.col.map((c, j) => c.map((x, k) => x + (BG.tgt[j][k] - x) * .04)); BG.kick *= .94;
    gl.uniform2f(BG.u.r, w, h); gl.uniform1f(BG.u.t, (now - BG.t0) / 1000); gl.uniform3fv(BG.u.a, BG.col[0]); gl.uniform3fv(BG.u.b, BG.col[1]); gl.uniform1f(BG.u.k, BG.kick);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (!reduce() && !document.hidden) BG.raf = requestAnimationFrame(bgFrame);
  }
  const bgGo = () => { if (BG.gl && !BG.raf) BG.raf = requestAnimationFrame(bgFrame); };
  const bgMood = k => { BG.tgt = BGC[k] || BGC.hall; bgGo(); };
  document.addEventListener('visibilitychange', () => { if (!document.hidden && el) bgGo(); });

  function css() {
    if (document.getElementById('rf-css')) return;
    const s = document.createElement('style'); s.id = 'rf-css';
    s.textContent = `
@font-face{font-family:RfPix;src:url(assets/rf/pixelify-sans-latin-400-normal.woff2) format('woff2');font-weight:400;font-display:swap}
@font-face{font-family:RfPix;src:url(assets/rf/pixelify-sans-latin-700-normal.woff2) format('woff2');font-weight:700 900;font-display:swap}
.rf{position:fixed;inset:0;z-index:9500;background:#0b0a0f;color:#f4f1ea;display:flex;flex-direction:column;overflow:hidden;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent;font-variant-numeric:tabular-nums;touch-action:manipulation}
.rf-bg{position:absolute;inset:0;width:100%;height:100%;image-rendering:pixelated;z-index:0;background:radial-gradient(circle at 50% 35%,#3b1530,#0b0a0f 75%)}
.rf:after{content:"";position:absolute;inset:0;pointer-events:none;z-index:5;background:repeating-linear-gradient(0deg,rgba(0,0,0,.16) 0 1px,transparent 1px 3px),radial-gradient(ellipse at center,transparent 55%,rgba(0,0,0,.55))}
.rf>.rf-wrap{position:relative;z-index:2}
.rf-ch,.rf-mu,.rf-tot,.rf-title b,.rf-btn,.rf-gold,.rf-hn,.rf-fhp span,.rf-price,.rf-stats b{font-family:RfPix,inherit;letter-spacing:.3px}
.rf-wrap{flex:1;display:flex;flex-direction:column;gap:7px;padding:calc(env(safe-area-inset-top) + 8px) 10px calc(env(safe-area-inset-bottom) + 10px);max-width:560px;width:100%;margin:0 auto;min-height:0}
.rf-scroll{overflow-y:auto;flex:1;display:flex;flex-direction:column;gap:8px;min-height:0}
.rf-top{display:flex;align-items:center;gap:7px}.rf-top b{flex:1;font-size:15px;line-height:1.15;min-width:0}.rf-top small{display:block;font-weight:600;color:#c9c2b4;font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.rf-ib{width:38px;height:38px;border-radius:11px;border:2px solid #000;background:#2a2533;color:#f4f1ea;display:grid;place-items:center;flex:none;padding:0;box-shadow:0 3px 0 #000}
.rf-gold{display:flex;align-items:center;gap:4px;font-weight:700;font-size:18px;color:#fde047;background:#2b2210;border:2px solid #000;border-radius:11px;padding:0 9px;height:38px;box-shadow:0 3px 0 #000}
.rf-lives{display:flex;gap:1px;color:#ef4444;align-items:center;height:38px;filter:drop-shadow(0 2px 0 #000)}.rf-lives .rf-lx{color:#3f3a45}
.rf-panel{background:rgba(16,14,22,.82);border:2px solid #000;border-radius:14px;box-shadow:0 4px 0 rgba(0,0,0,.6),inset 0 0 0 1px rgba(255,255,255,.06)}
.rf-bar1{display:flex;gap:6px;align-items:stretch}
.rf-runes{flex:1;display:flex;gap:5px;min-width:0;touch-action:none}
.rf-rune{flex:1;max-width:58px;aspect-ratio:1;border-radius:11px;border:2px solid var(--rc,#555);background:#16131b;padding:0;display:grid;place-items:center;overflow:hidden;position:relative;color:var(--rc);box-shadow:0 3px 0 #000;animation:rfBob 3.2s ease-in-out infinite;animation-delay:calc(var(--k,0) * -.7s)}
@keyframes rfBob{50%{transform:translateY(-2px) rotate(.6deg)}}
.rf-rune img{width:100%;height:100%;object-fit:cover}.rf-rune.rf-slot{border-style:dashed;border-color:#3a3442;opacity:.5;animation:none;box-shadow:none}.rf-rune.rf-off{filter:grayscale(1) brightness(.45)}
.rf-rune .rf-rv{position:absolute;bottom:1px;right:3px;font-size:10px;font-weight:900;color:#fff;text-shadow:0 1px 2px #000}
.rf-rico{display:grid;place-items:center;width:100%;height:100%;background:radial-gradient(circle at 50% 38%,color-mix(in srgb,var(--rc) 40%,transparent),#120f17 75%)}
.rf-jig{animation:rfJig .34s ease-out!important}@keyframes rfJig{0%{transform:none}30%{transform:scale(1.25) rotate(-8deg)}60%{transform:scale(1.08) rotate(5deg)}100%{transform:none}}
.rf-cons{display:flex;gap:5px}.rf-con{width:40px;border-radius:9px;border:2px solid #6d28d9;background:linear-gradient(170deg,#2e1d4a,#15101f);color:#c4b5fd;display:grid;place-items:center;padding:0;box-shadow:0 3px 0 #000}.rf-con.rf-g{border-color:#0e7490;background:linear-gradient(170deg,#0f3446,#101820);color:#67e8f9}.rf-con.rf-slot{border:2px dashed #3a3442;background:none;box-shadow:none}
.rf-foe{display:flex;gap:10px;align-items:center;padding:7px 10px}
.rf-foe img{width:70px;height:70px;object-fit:contain;flex:none;filter:drop-shadow(0 5px 8px #000);animation:rfBreathe 2.6s ease-in-out infinite}@keyframes rfBreathe{50%{transform:scale(1.04) translateY(-1px)}}
.rf-foe.rf-hit img{animation:rfHit .45s}@keyframes rfHit{0%,100%{transform:none}25%{transform:translateX(-9px) scale(.92);filter:brightness(3) drop-shadow(0 0 14px #ef4444)}55%{transform:translateX(8px)}}
.rf-fi{flex:1;min-width:0;display:flex;flex-direction:column;gap:4px}.rf-fi b{font-size:15px}.rf-fhp{display:flex;align-items:center;gap:7px;font-weight:700;font-size:18px}
.rf-bar{flex:1;height:12px;border-radius:6px;background:#2a2430;overflow:hidden;border:2px solid #000}.rf-bar i{display:block;height:100%;background:linear-gradient(180deg,#f87171,#b91c1c);transition:width .5s}
.rf-mod{background:#3a1220;border:2px solid #000;color:#fecaca;border-radius:10px;padding:5px 8px;font-size:12px;line-height:1.3;box-shadow:0 3px 0 rgba(0,0,0,.6)}.rf-mod b{color:#fff}
.rf-score{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:6px;padding:7px 8px;position:relative;transition:box-shadow .2s}
.rf-hn{grid-column:1/-1;text-align:center;font-weight:700;font-size:18px;min-height:22px}.rf-hn small{color:#c9c2b4;font-weight:400;margin-left:6px;font-size:14px}
.rf-ch,.rf-mu{border-radius:11px;padding:6px 4px;text-align:center;font-size:30px;font-weight:700;line-height:1;transition:transform .09s;border:2px solid #000;text-shadow:0 2px 0 rgba(0,0,0,.45)}
.rf-ch{background:#2563eb;box-shadow:inset 0 -4px 0 #1e3a8a,0 3px 0 #000}.rf-mu{background:#e11d48;box-shadow:inset 0 -4px 0 #881337,0 3px 0 #000}
.rf-x{font-size:24px;font-weight:900;color:#fde68a;text-shadow:0 2px 0 #000}.rf-bump{transform:scale(var(--bs,1.16)) rotate(var(--br,0deg))}
.rf-tot{grid-column:1/-1;text-align:center;font-weight:700;font-size:15px;color:#e7e2d6;min-height:24px}.rf-tot b{font-size:22px;color:#fde68a}
.rf-tot.rf-big b{font-size:clamp(32px,11vw,48px);color:#fff;text-shadow:0 0 18px #f59e0b,0 3px 0 #000;display:inline-block;animation:rfBoom .45s ease-out}@keyframes rfBoom{0%{transform:scale(.3)}60%{transform:scale(1.25)}100%{transform:scale(1)}}
.rf-score.rf-blaze{box-shadow:0 0 0 2px #f59e0b,0 0 26px 6px rgba(245,158,11,.55),0 -14px 30px -4px rgba(239,68,68,.7);animation:rfBlaze .35s ease-in-out infinite alternate}@keyframes rfBlaze{to{box-shadow:0 0 0 3px #fde047,0 0 40px 12px rgba(245,158,11,.75),0 -26px 44px -2px rgba(239,68,68,.9)}}
.rf-info{display:flex;gap:6px;justify-content:center;font-size:12.5px;font-weight:800;flex-wrap:wrap}.rf-info>*{background:#1a1621;border:2px solid #000;border-radius:9px;padding:4px 9px;display:flex;align-items:center;gap:5px;color:#e7e2d6;font-weight:800;font-size:12.5px;font-family:inherit;box-shadow:0 2px 0 #000}.rf-info .rf-h{color:#93c5fd}.rf-info .rf-d{color:#fca5a5}
.rf-table{flex:1;min-height:92px;display:flex;align-items:center;justify-content:center;gap:4px;position:relative}
.rf-table .rf-hint{color:#c9c2b4;font-size:13px;text-align:center;padding:0 10px;text-shadow:0 1px 2px #000}
.rf-hand{position:relative;height:calc(var(--cw) * 1.4 + 46px);margin:0 8px;touch-action:none}
.rf-card,.rf-rune{-webkit-touch-callout:none;touch-action:none}
.rf-rune.rf-drag{z-index:20;transition:none;animation:none;box-shadow:0 0 0 3px #fde68a,0 8px 14px rgba(0,0,0,.6)}
.rf-hand .rf-card{position:absolute;left:var(--x);bottom:22px;transform:translateY(var(--y)) rotate(var(--r));transform-origin:50% 120%;transition:transform .16s ease-out,left .22s ease-out}
.rf-hand .rf-card.rf-sel{transform:translateY(calc(var(--y) - 26px)) rotate(var(--r))}
.rf-hand .rf-card.rf-drag{transition:none;z-index:50!important;transform:translateY(calc(var(--y) - 14px)) rotate(0deg) scale(1.08)}
.rf-card{--cw:62px;width:var(--cw);height:calc(var(--cw) * 1.4);padding:0;flex:none;font-family:inherit;position:relative;background:none;border:0;perspective:420px}
.rf-cf{position:absolute;inset:0;border-radius:8px;background:linear-gradient(165deg,#fdf6e6,#eadcbe);border:2px solid #1a140e;box-shadow:0 4px 0 rgba(0,0,0,.55),0 6px 10px rgba(0,0,0,.35);color:var(--sc);overflow:hidden;transform:rotateX(var(--tx,0deg)) rotateY(var(--ty,0deg));transition:transform .12s;animation:rfFloat 3.4s ease-in-out infinite;animation-delay:calc(var(--k,0) * -.43s)}
@keyframes rfFloat{50%{translate:0 -3px}}
.rf-sel .rf-cf{box-shadow:0 0 0 3px #fde68a,0 10px 18px rgba(0,0,0,.6)}
.rf-cf:before{content:"";position:absolute;inset:0;pointer-events:none;background:radial-gradient(circle at var(--gx,30%) var(--gy,20%),rgba(255,255,255,.45),transparent 45%);opacity:.6;mix-blend-mode:soft-light}
.rf-card .rf-cr{position:absolute;top:3px;left:4px;display:flex;flex-direction:column;align-items:center;font-weight:700;font-family:RfPix,inherit;font-size:calc(var(--cw) * .3);line-height:1;gap:1px}
.rf-card .rf-cr2{top:auto;left:auto;bottom:3px;right:4px;transform:rotate(180deg)}
.rf-card .rf-cc{position:absolute;inset:0;display:grid;place-items:center}
.rf-card .rf-art{position:absolute;top:21%;bottom:15%;left:11%;right:11%;border:2px solid currentColor;border-radius:4px;background:#111 center/cover no-repeat;image-rendering:pixelated;box-shadow:inset 0 0 0 1px rgba(0,0,0,.5)}
.rf-card .rf-fl{font-weight:700;font-family:RfPix,Georgia,serif;font-size:calc(var(--cw) * .44);width:56%;height:48%;display:grid;place-items:center;border:2px solid currentColor;border-radius:6px;background:color-mix(in srgb,var(--sc) 14%,transparent)}
.rf-card .rf-badge{position:absolute;left:50%;bottom:3px;transform:translateX(-50%);font-size:10px;font-weight:900;padding:0 5px;border-radius:6px;color:#fff;white-space:nowrap;font-family:RfPix,inherit}
.rf-card .rf-seal{position:absolute;right:3px;top:4px;width:11px;height:11px;border-radius:50%;box-shadow:0 0 0 1.5px #fff8}
.rf-card .rf-pcv{position:absolute;left:3px;bottom:3px;font-size:9px;font-weight:900;color:#1d4ed8;font-family:RfPix,inherit}
.rf-e-bonus .rf-cf{background:linear-gradient(165deg,#e3efff,#b9d1f5)}.rf-e-mult .rf-cf{background:linear-gradient(165deg,#ffe4e4,#f5b5b5)}
.rf-e-verre .rf-cf{background:linear-gradient(135deg,rgba(235,247,255,.95),rgba(170,205,235,.7) 55%,rgba(235,247,255,.9));border-color:#3f7fae}
.rf-e-acier .rf-cf{background:linear-gradient(160deg,#e2e8f0,#94a3b8 50%,#cbd5e1)}.rf-e-or .rf-cf{background:linear-gradient(160deg,#fff1b8,#e9b949 50%,#fbe08a);border-color:#6b4a0e}
.rf-e-chance .rf-cf{background:linear-gradient(165deg,#e7fbe9,#b6e8bd)}.rf-e-pierre .rf-cf{background:radial-gradient(circle at 30% 30%,#9ca3af,#4b5563 70%);color:#f3f4f6;border-color:#111}
.rf-d-brill .rf-cf:after,.rf-d-holo .rf-cf:after,.rf-d-poly .rf-cf:after{content:"";position:absolute;inset:0;pointer-events:none;mix-blend-mode:screen;background-size:250% 250%;animation:rfSheen 3s linear infinite}
.rf-d-brill .rf-cf:after{background-image:linear-gradient(115deg,transparent 30%,rgba(120,180,255,.55) 45%,rgba(255,255,255,.7) 50%,rgba(120,180,255,.55) 55%,transparent 70%)}
.rf-d-holo .rf-cf:after{background-image:linear-gradient(115deg,rgba(255,0,128,.35),rgba(0,255,255,.35),rgba(255,255,0,.35),rgba(255,0,128,.35))}
.rf-d-poly .rf-cf{animation:rfFloat 3.4s ease-in-out infinite,rfPoly 4s linear infinite}.rf-d-poly .rf-cf:after{background-image:linear-gradient(60deg,rgba(255,80,80,.3),rgba(80,255,120,.3),rgba(80,120,255,.3),rgba(255,80,80,.3))}
@keyframes rfSheen{from{background-position:0% 0%}to{background-position:250% 250%}}@keyframes rfPoly{to{filter:hue-rotate(360deg)}}
.rf-card.rf-dim .rf-cf{filter:brightness(.45) saturate(.5)}
.rf-card.rf-boing .rf-cf{animation:rfCard .3s ease-out}@keyframes rfCard{0%{transform:none}35%{transform:translateY(-12px) scale(1.16) rotate(-4deg)}100%{transform:none}}
.rf-hand .rf-card.rf-boing .rf-cf{animation:none;box-shadow:0 0 0 3px #fde68a,0 0 18px #fde68a}
.rf-hand .rf-card.rf-deal{animation:rfDeal .38s cubic-bezier(.2,.9,.3,1.2) backwards}@keyframes rfDeal{from{transform:translate(160px,60px) rotate(35deg) scale(.6);opacity:0}}
.rf-hand .rf-card.rf-out{transition:transform .3s ease-in,opacity .3s;transform:translate(-180px,-120px) rotate(-40deg) scale(.5)!important;opacity:0}
.rf-table .rf-card{animation:rfUp .3s cubic-bezier(.2,.9,.3,1.2) backwards}@keyframes rfUp{from{transform:translateY(140px) scale(.85);opacity:.3}}
.rf-table .rf-card.rf-on{margin-top:-16px}
.rf-btns{display:flex;gap:7px}.rf-btn{flex:1;min-height:50px;border-radius:13px;border:2px solid #000;background:#2a2533;color:#fff;font-weight:700;font-size:17px;display:flex;align-items:center;justify-content:center;gap:6px;padding:0 8px;box-shadow:0 4px 0 #000;transition:transform .06s,box-shadow .06s;text-shadow:0 2px 0 rgba(0,0,0,.4)}
.rf-btn:active:not(:disabled){transform:translateY(3px) scale(.97);box-shadow:0 1px 0 #000}
.rf-btn.rf-pri{background:linear-gradient(180deg,#3b82f6,#1d4ed8)}.rf-btn.rf-red{background:linear-gradient(180deg,#f43f5e,#be123c)}.rf-btn.rf-gld{background:linear-gradient(180deg,#eab308,#a16207)}
.rf-btn:disabled{opacity:.38}.rf-btn small{font-weight:400;opacity:.85;font-size:12px}
.rf-sort{flex:0 0 auto;min-width:0;padding:0 10px;font-size:13px;flex-direction:column;gap:0;line-height:1.1}
.rf-why{text-align:center;color:#fca5a5;font-size:12px;min-height:16px;font-weight:700;text-shadow:0 1px 2px #000}
.rf-float{position:fixed;z-index:9600;pointer-events:none;font-weight:700;font-family:RfPix,inherit;font-size:22px;text-shadow:0 2px 0 #000,0 0 3px #000;animation:rfFl .75s ease-out forwards;white-space:nowrap}
.rf-float.rf-fch{color:#7cb7ff}.rf-float.rf-fmu{color:#ff7a8a}.rf-float.rf-fxm{color:#fff;background:#e11d48;padding:1px 8px;border-radius:8px;border:2px solid #000;font-size:26px}.rf-float.rf-fgo{color:#fde047}.rf-float.rf-fdm{color:#fff;font-size:42px}.rf-float.rf-fx{color:#d1d5db;font-size:15px}
@keyframes rfFl{0%{transform:translate(-50%,0) scale(.5);opacity:0}20%{opacity:1;transform:translate(-50%,-14px) scale(1.18)}100%{transform:translate(-50%,-54px) scale(1);opacity:0}}
.rf-emb{position:fixed;z-index:9590;pointer-events:none;width:var(--s,7px);height:var(--s,7px);background:var(--c,#fbbf24);border:1px solid #000;animation:rfEmb var(--d,.8s) cubic-bezier(.2,.7,.4,1) forwards}
@keyframes rfEmb{to{transform:translate(var(--dx),var(--dy)) rotate(var(--rot));opacity:0}}
.rf.rf-shake .rf-wrap{animation:rfShake var(--sd,.4s)}@keyframes rfShake{0%,100%{transform:none}20%{transform:translate(calc(var(--sa,7px) * -1),3px)}40%{transform:translate(var(--sa,7px),-4px)}60%{transform:translate(-4px,2px)}80%{transform:translate(3px,-1px)}}
.rf-flashv{position:absolute;inset:0;z-index:4;background:#fff;opacity:0;pointer-events:none}.rf-flashv.rf-go{animation:rfFlash .35s}@keyframes rfFlash{20%{opacity:.3}}
.rf-card2{background:rgba(16,14,22,.86);border:2px solid #000;border-radius:14px;padding:11px;box-shadow:0 4px 0 rgba(0,0,0,.6)}
.rf-card2 h3{margin:0 0 8px;font-size:15px;color:#fde68a;letter-spacing:.4px;text-transform:uppercase;font-family:RfPix,inherit;font-weight:700}
.rf-title{text-align:center;padding:6px 0}.rf-title b{display:block;font-size:34px;line-height:1.05;text-shadow:0 0 20px rgba(225,29,72,.6),0 3px 0 #000;animation:rfTitle 3s ease-in-out infinite}@keyframes rfTitle{50%{transform:scale(1.03) rotate(-.6deg)}}.rf-title small{color:#d6cfc1;text-shadow:0 1px 2px #000}
.rf-stats{display:grid;grid-template-columns:repeat(3,1fr);gap:7px}.rf-stats div{background:rgba(16,14,22,.86);border:2px solid #000;border-radius:13px;padding:9px 4px;text-align:center;box-shadow:0 3px 0 #000}.rf-stats b{display:block;font-size:22px}.rf-stats small{color:#c9c2b4;font-size:11px}
.rf-shop{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.rf-it{background:#1a1621;border:2px solid var(--rc,#3a3442);border-radius:13px;padding:9px;display:flex;flex-direction:column;gap:6px;align-items:center;text-align:center;color:#f4f1ea;font-family:inherit;box-shadow:0 4px 0 #000;transition:transform .08s}
.rf-it:active:not(:disabled){transform:translateY(3px)}
.rf-it .rf-rune,.rf-it .rf-pk{width:62px;height:62px;flex:none;max-width:none}.rf-it b{font-size:13.5px;line-height:1.2}.rf-it em{font-style:normal;font-size:11px;font-weight:800;color:var(--rc)}
.rf-price{display:flex;align-items:center;gap:4px;color:#fde047;font-weight:700;font-size:16px}.rf-it.rf-sold{opacity:.3}.rf-free{color:#4ade80}
.rf-pk{border-radius:12px;display:grid;place-items:center;color:#fff;background:linear-gradient(160deg,var(--pa),var(--pb));box-shadow:inset 0 0 0 2px rgba(255,255,255,.25),0 3px 0 #000;width:62px;height:62px;flex:none;border:2px solid #000}
.rf-pay{display:flex;flex-direction:column;gap:6px;font-weight:700}.rf-pay div{display:flex;justify-content:space-between;border-bottom:1px dashed #3a3442;padding-bottom:5px}.rf-pay span:last-child{color:#fde047;font-family:RfPix,inherit;font-size:17px}
.rf-pop{position:fixed;inset:0;z-index:9700;background:rgba(0,0,0,.62);display:flex;align-items:flex-end;justify-content:center}
.rf-sheet{width:100%;max-width:560px;background:#16131b;border:2px solid #000;border-radius:20px 20px 0 0;padding:16px 16px calc(env(safe-area-inset-bottom) + 16px);display:flex;flex-direction:column;gap:10px;max-height:88vh;overflow-y:auto;animation:rfSheet .22s ease-out}@keyframes rfSheet{from{transform:translateY(40px);opacity:0}}
.rf-sheet h2{margin:0;font-size:21px;font-family:RfPix,inherit}.rf-sheet p{margin:0;color:#d6cfc1;line-height:1.45;font-size:14px}.rf-row{display:flex;align-items:center;gap:11px}.rf-row>div{flex:1;min-width:0}
.rf-tbl{width:100%;border-collapse:collapse;font-size:13.5px}.rf-tbl td{padding:6px 4px;border-bottom:1px solid #2a2430}.rf-tbl td:nth-child(2){text-align:center;color:#b9b3a6}.rf-tbl .rf-c{color:#7cb7ff;font-weight:900;text-align:right;font-family:RfPix,inherit}.rf-tbl .rf-m{color:#ff8080;font-weight:900;font-family:RfPix,inherit}
.rf-deck{display:flex;flex-direction:column;gap:6px}.rf-deck>div{display:flex;flex-wrap:wrap;gap:3px}.rf-deck .rf-card{--cw:36px}.rf-deck .rf-art{top:34%;bottom:8%}.rf-deck .rf-card .rf-cf{animation:none}.rf-deck .rf-card.rf-gone{opacity:.25}
.rf-grid{display:flex;flex-wrap:wrap;gap:6px;justify-content:center}.rf-grid .rf-card{--cw:58px}.rf-grid .rf-card.rf-sel{transform:translateY(-6px)}
.rf-opts{display:flex;gap:8px;justify-content:center;flex-wrap:wrap}.rf-opts .rf-it{width:150px}.rf-opts .rf-card{--cw:66px}
.rf-pagehd{display:flex;align-items:center;gap:8px;justify-content:space-between}
.rf-blinds{display:grid;grid-template-columns:repeat(3,1fr);gap:7px;flex:1;min-height:0;align-content:center;align-items:start}
.rf-bl{background:rgba(16,14,22,.88);border:2px solid #000;border-radius:14px;padding:8px 6px;display:flex;flex-direction:column;align-items:center;gap:5px;text-align:center;box-shadow:0 4px 0 #000;opacity:.55;transition:transform .2s}
.rf-bl.rf-now{opacity:1;border-color:var(--bc,#fde68a);transform:translateY(-6px);box-shadow:0 0 0 2px var(--bc,#fde68a),0 8px 0 #000}
.rf-bl.rf-done{opacity:.35;filter:grayscale(1)}
.rf-bl img{width:62px;height:62px;object-fit:contain;filter:drop-shadow(0 4px 6px #000)}.rf-bl b{font-size:13px;line-height:1.15}.rf-bl .rf-hpv{font-family:RfPix,inherit;font-size:19px;color:#fca5a5;font-weight:700}
.rf-bl small{font-size:11px;color:#c9c2b4;line-height:1.3}.rf-bl .rf-btn{min-height:38px;font-size:14px;width:100%;flex:none}
.rf-tagc{display:flex;flex-direction:column;align-items:center;gap:3px;border:2px dashed #6b5e7a;border-radius:10px;padding:5px;width:100%;color:#fde68a;background:none;font-family:inherit}
.rf-tagc small{color:#d6cfc1}
.rf-decks{display:flex;gap:8px;overflow-x:auto;padding:4px 2px 8px;scroll-snap-type:x mandatory}
.rf-dk{flex:0 0 128px;scroll-snap-align:center;background:#1a1621;border:2px solid #000;border-radius:13px;padding:9px;display:flex;flex-direction:column;gap:6px;align-items:center;text-align:center;color:#f4f1ea;box-shadow:0 4px 0 #000;font-family:inherit}
.rf-dk.rf-on{border-color:#fde68a;box-shadow:0 0 0 2px #fde68a,0 4px 0 #000}.rf-dk.rf-lock{opacity:.55}
.rf-dk b{font-size:13px}.rf-dk small{font-size:11px;color:#c9c2b4;line-height:1.3}
.rf-back{width:52px;height:72px;border-radius:7px;border:2px solid #000;background:url(assets/rf/back.webp) center/90% no-repeat,repeating-linear-gradient(45deg,var(--b1) 0 6px,var(--b2) 6px 12px);display:grid;place-items:center;color:#fff;box-shadow:0 3px 0 #000}
.rf-back{position:relative}.rf-won{position:absolute;right:-6px;top:-6px;width:24px;height:24px;border-radius:50%;background:#16131b;border:2px solid #000;display:grid;place-items:center;color:#fde68a}
.rf-stk{display:flex;gap:5px;flex-wrap:wrap}.rf-stk button{flex:1;min-width:70px;border:2px solid #000;border-radius:10px;padding:6px 4px;background:#2a2533;color:#fff;font-family:RfPix,inherit;font-size:14px;box-shadow:0 3px 0 #000}.rf-stk button.rf-on{background:linear-gradient(180deg,#eab308,#a16207)}.rf-stk button:disabled{opacity:.35}
.rf-alb{display:grid;grid-template-columns:repeat(auto-fill,minmax(54px,1fr));gap:6px}.rf-alb .rf-rune{max-width:none;animation:none}.rf-alb .rf-unk{border-color:#2a2430;color:#4b4255;background:#0e0c12}
@media (max-height:740px){.rf-foe img{width:54px;height:54px}.rf-ch,.rf-mu{font-size:24px}.rf-btn{min-height:44px}.rf-table{min-height:76px}.rf-wrap{gap:5px}.rf-bl img{width:48px;height:48px}}
@media (prefers-reduced-motion:reduce){.rf *,.rf{animation-duration:.01s!important;transition-duration:.01s!important}}`;
    document.head.appendChild(s);
  }

  /* ---------- Cartes ---------- */
  function cardHtml(c, {cls = '', style = '', act = 'card', small, k} = {}) {
    if (!c) return '';
    const stn = c.en === 'pierre', rk = stn ? '' : RF.rankTxt(c.r, en()), face = !stn && c.r >= 11 && c.r <= 13;
    const kl = ['rf-card', c.en ? 'rf-e-' + c.en : '', c.ed ? 'rf-d-' + c.ed : '', cls].filter(Boolean).join(' ');
    const corner = stn ? '' : `<span class="rf-cr">${rk}${i(c.s, small ? 8 : 11)}</span><span class="rf-cr rf-cr2">${rk}${i(c.s, small ? 8 : 11)}</span>`;
    const mid = stn ? i('gem', small ? 14 : 26) : face ? `<span class="rf-art" style="background-image:url(assets/rf/face_${c.s}_${c.r}.webp)"></span>` : i(c.s, small ? 14 : 28);
    const badge = c.en === 'bonus' ? ['+30', '#2563eb'] : c.en === 'mult' ? ['+4', '#dc2626'] : c.en === 'verre' ? ['×2', '#0e7490'] : c.en === 'acier' ? ['×1,5', '#475569'] : c.en === 'or' ? ['+3', '#a16207'] : c.en === 'chance' ? ['?', '#15803d'] : c.en === 'pierre' ? ['+50', '#111827'] : null;
    const lab = stn ? t('Pierre', 'Stone') : `${rk} ${nm(RF.SUITS[c.s].n)}${c.en ? ', ' + nm(RF.ENH[c.en].n) : ''}${c.ed ? ', ' + nm(RF.EDI[c.ed].n) : ''}`;
    return `<button class="${kl}" data-rf="${act}" data-cid="${c.id}"${k != null ? ` data-k="${k}"` : ''} style="--sc:${stn ? '#f3f4f6' : SC[c.s]};${style}" aria-label="${esc(lab)}"><span class="rf-cf">${corner}<span class="rf-cc">${mid}</span>${badge && !small ? `<span class="rf-badge" style="background:${badge[1]}">${badge[0].replace(',', t(',', '.'))}</span>` : ''}${c.sc ? `<span class="rf-seal" style="background:${c.sc === 'rouge' ? '#dc2626' : '#eab308'}"></span>` : ''}${c.pc && !small ? `<span class="rf-pcv">+${c.pc}</span>` : ''}</span></button>`;
  }
  const card = id => RF.cardOf(run, id);
  let handGeo = null;
  /* Main en éventail : position, rotation et creux calculés selon le nombre de cartes */
  function handHtml() {
    const f = run.fight, n = f.hand.length, W = Math.min(el ? el.clientWidth - 58 : 332, 510), cw = Math.min(84, Math.max(46, Math.floor(W / Math.max(5.1, n * .66))));
    const step = n > 1 ? Math.min(cw + 4, (W - cw) / (n - 1)) : 0, x0 = (W - (step * (n - 1) + cw)) / 2, mid = (n - 1) / 2;
    handGeo = {x0, step, cw, n};
    return `<div class="rf-hand" id="rf-hand" style="--cw:${cw}px">${f.hand.map((id, k) => {
      const d = k - mid, sel = f.sel.includes(id), di = dealt.indexOf(id);
      return cardHtml(card(id), {cls: (sel ? 'rf-sel ' : '') + (di >= 0 ? 'rf-deal' : ''), style: `--cw:${cw}px;--k:${k};--x:${(x0 + k * step).toFixed(1)}px;--r:${(d * 1.5).toFixed(1)}deg;--y:${(d * d * 1.3).toFixed(1)}px;z-index:${k + 1};animation-delay:${Math.max(0, di) * 55}ms`});
    }).join('')}</div>`;
  }

  /* ---------- Morceaux d'écran ---------- */
  const lives = () => `<span class="rf-lives" aria-label="${t('Vies', 'Lives')} ${run.lives}/${run.livesMax}">${Array.from({length: run.livesMax}, (x, k) => `<span class="${k < run.lives ? '' : 'rf-lx'}">${i('heart', 15)}</span>`).join('')}</span>`;
  const top = (title, sub) => `<div class="rf-top"><button class="rf-ib" data-rf="close" aria-label="${t('Quitter', 'Leave')}">${i('x', 18)}</button><b>${title}${sub ? `<small>${sub}</small>` : ''}</b>${run ? lives() + `<span class="rf-gold" id="rf-gold">${i('coins', 15)}${run.gold}</span>` : ''}<button class="rf-ib" data-rf="${run ? 'info' : 'help'}" aria-label="${run ? t('Ma run', 'My run') : t('Comment jouer', 'How to play')}">${i(run ? 'list' : 'help', 18)}</button></div>`;
  function runeTile(id, k, off, tag = 'rinfo') {
    const R0 = RF.RUNES[id], col = RF.RAR[R0.r].col, v = RF.cnt(run, id);
    return `<button class="rf-rune${off ? ' rf-off' : ''}" data-rf="${tag}" data-k="${k}" style="--rc:${col};--k:${k}" aria-label="${esc(nm(R0.n))}">${runeArt(id)}${v ? `<span class="rf-rv">${v}</span>` : ''}</button>`;
  }
  function runesRow() {
    const n = RF.slots(run), f = run.fight, off = f && !f.over && f.mod === 'voleur' ? run.runes.length - 1 : -1, L = [];
    for (let k = 0; k < Math.max(n, run.runes.length); k++) L.push(run.runes[k] ? runeTile(run.runes[k], k, k === off) : `<span class="rf-rune rf-slot"></span>`);
    const C = []; for (let k = 0; k < Math.max(RF.consSlots(run), run.cons.length); k++) { const id = run.cons[k]; C.push(id ? `<button class="rf-con${RF.CONS[id].kind === 'grim' ? ' rf-g' : ''}" data-rf="cinfo" data-k="${k}" aria-label="${esc(nm(RF.CONS[id].n))}">${i(RF.CONS[id].kind === 'grim' ? 'book' : 'scroll', 20)}</button>` : `<span class="rf-con rf-slot"></span>`); }
    return `<div class="rf-bar1"><div class="rf-runes">${L.join('')}</div><div class="rf-cons">${C.join('')}</div></div>`;
  }
  const modBox = mod => mod ? `<div class="rf-mod"><b>${esc(nm(RF.MODS[mod].n))}</b> · ${esc(nm(RF.MODS[mod].d))}</div>` : '';

  function fightHtml() {
    const f = run.fight, foe = f.foe, A = anim;
    let hn = '', ch = '', mu = '';
    if (A) { hn = A.hn || ''; ch = fmt(A.ch); mu = fmtM(A.mu); }
    else if (f.sel.length) { const ev = RF.evalHand(RF.selCards(run, f), RF.flags(run, f)), hv = RF.handVal(run, ev.type), half = f.mod === 'fer'; hn = `${esc(nm(RF.HANDS[ev.type].n))}<small>${t('niv.', 'lvl')} ${hv.lv}</small>`; ch = fmt(half ? Math.ceil(hv.ch / 2) : hv.ch); mu = fmtM(half ? Math.max(1, Math.ceil(hv.mu / 2)) : hv.mu); }
    const can = RF.canPlay(run, f), why = !A && f.sel.length && !can.ok ? (can.why === 'psyche' ? t('La Psyché : joue 5 cartes.', 'The Psyche: play 5 cards.') : can.why === 'oeil' ? t('L’Œil : cette main a déjà été jouée.', 'The Eye: this hand was already played.') : can.why === 'bouche' ? t('La Bouche : rejoue la même sorte de main.', 'The Mouth: play the same hand type again.') : '') : '';
    const table = A && A.played ? A.played.map(id => cardHtml(card(id) || A.gone[id], {act: 'x', cls: (A.sc.includes(id) ? 'rf-on' : 'rf-dim'), style: '--cw:64px'})).join('') : `<div class="rf-hint">${f.n === 0 ? t('Touche jusqu’à 5 cartes pour former une main. Glisse une carte ou une Rune pour la ranger.', 'Tap up to 5 cards to make a hand. Drag a card or a Rune to reorder it.') : t('Choisis ta prochaine main.', 'Pick your next hand.')}</div>`;
    return `${top(where(), esc(foeName(foe.id)))}
      ${runesRow()}
      <div class="rf-foe rf-panel" id="rf-foe"><img src="${foeArt(foe.id)}" alt="" onerror="this.style.visibility='hidden'"><div class="rf-fi"><b>${esc(foeName(foe.id))}</b>
        <div class="rf-fhp">${i('heart', 15)}<div class="rf-bar"><i id="rf-fbar" style="width:${foe.hp / foe.max * 100}%"></i></div><span id="rf-fhpn">${fmt(foe.hp)}</span></div></div></div>
      ${modBox(f.mod)}
      <div class="rf-score rf-panel" id="rf-score"><div class="rf-hn" id="rf-hn">${hn || '&nbsp;'}</div><div class="rf-ch" id="rf-ch">${ch || '0'}</div><div class="rf-x">×</div><div class="rf-mu" id="rf-mu">${mu || '0'}</div><div class="rf-tot" id="rf-tot">&nbsp;</div></div>
      <div class="rf-info"><span class="rf-h">${i('sword', 13)} ${t('Frappes', 'Strikes')} ${f.hands}</span><span class="rf-d">${i('trash', 13)} ${t('Défausses', 'Discards')} ${f.discards}</span><button data-rf="deck">${i('layers', 13)} ${f.pile.length}/${run.deck.length}</button><button data-rf="hands">${i('list', 13)} ${t('Mains', 'Hands')}</button></div>
      <div class="rf-table" id="rf-table">${table}</div>
      <div class="rf-why">${why}</div>
      ${handHtml()}
      <div class="rf-btns"><button class="rf-btn rf-sort" data-rf="sort">${t('Trier', 'Sort')}<small>${f.sort === 's' ? t('élément', 'suit') : f.sort === 'm' ? t('à la main', 'manual') : t('valeur', 'rank')}</small></button><button class="rf-btn rf-red" data-rf="disc" ${f.sel.length && f.discards > 0 && !A ? '' : 'disabled'}>${t('Défausser', 'Discard')}</button><button class="rf-btn rf-pri" data-rf="play" ${can.ok && !A ? '' : 'disabled'}>${t('Jouer', 'Play')}</button></div>`;
  }

  const TAGI = {econ: 'coins', rare: 'gem', peu: 'gem', coupon: 'ticket', relance: 'roll', grim: 'book', parch: 'scroll', cartes: 'layers', runes: 'gem', orbital: 'spark', jongle: 'layers', adresse: 'coins', invest: 'coins', bossr: 'skull', bon: 'ticket', double: 'tag'};
  function selectHtml() {
    const L = RF.blinds(run), C = ['#60a5fa', '#f59e0b', '#ef4444'];
    const card3 = b => {
      const art = b.kind === 2 ? foeArt(b.foe) : '', tg = b.tag ? RF.TAGS[b.tag] : null;
      return `<div class="rf-bl${b.now ? ' rf-now' : ''}${b.done ? ' rf-done' : ''}" style="--bc:${C[b.kind]}"><b style="color:${C[b.kind]}">${KIND(b.kind)}</b>
        ${art ? `<img src="${art}" alt="" onerror="this.style.visibility='hidden'">` : `<span class="rf-pk" style="--pa:${C[b.kind]};--pb:#111">${i(b.kind ? 'sword' : 'skull', 26)}</span>`}
        <small>${t('Vie', 'Health')}</small><span class="rf-hpv">${fmt(b.hp)}</span><small>${b.pay ? t(`Gain : ${b.pay} Or`, `Reward: ${b.pay} Gold`) : t('Pas d’Or', 'No Gold')}</small>
        ${b.mod ? `<small style="color:#fecaca"><b>${esc(nm(RF.MODS[b.mod].n))}</b><br>${esc(nm(RF.MODS[b.mod].d))}</small>` : ''}
        ${b.now ? `<button class="rf-btn rf-red" data-rf="fight">${t('Jouer', 'Play')}</button>${tg ? `<button class="rf-tagc" data-rf="skip">${i(TAGI[b.tag] || 'tag', 18)}<small><b>${t('Sauter', 'Skip')}</b> : ${esc(nm(tg.n))}</small></button>` : ''}` : tg && !b.done ? `<span class="rf-tagc" style="opacity:.6">${i(TAGI[b.tag] || 'tag', 16)}<small>${esc(nm(tg.n))}</small></span>` : ''}
      </div>`;
    };
    const cur = L[run.kind], tg = cur.tag ? RF.TAGS[cur.tag] : null;
    return `${top(`${t('Profondeur', 'Depth')} ${run.ante}`, nm(RF.DECKS[run.deck0].n) + ' · ' + t('Mise', 'Stake') + ' ' + nm(RF.STAKES[run.stake].n))}
      ${runesRow()}
      <div class="rf-blinds">${L.map(card3).join('')}</div>
      ${tg ? `<div class="rf-card2" style="padding:8px 11px"><p style="margin:0;font-size:13px;color:#d6cfc1">${i('tag', 13)} <b>${esc(nm(tg.n))}</b> · ${esc(nm(tg.d))}</p></div>` : ''}
      <div class="rf-info"><button data-rf="deck">${i('layers', 13)} ${t('Paquet', 'Deck')} ${run.deck.length}</button><button data-rf="hands">${i('list', 13)} ${t('Mains', 'Hands')}</button>${run.dbl ? `<span>${i('tag', 13)} ×${run.dbl + 1}</span>` : ''}</div>`;
  }

  function winHtml() {
    const p = run.last || {}, line = (a, b) => b ? `<div><span>${a}</span><span>+${b}</span></div>` : '';
    const tot = (p.base || 0) + (p.left || 0) + (p.interest || 0) + (p.extra || 0);
    return `${top(t('Ennemi vaincu', 'Enemy slain'), where())}
      <div class="rf-title"><b>${run.kind === 2 ? t('Boss abattu', 'Boss down') : t('Victoire', 'Victory')}</b><small>${t('Plus gros coup', 'Biggest hit')} : ${fmt(run.best)}</small></div>
      <div class="rf-card2"><h3>${t('Or gagné', 'Gold earned')} · +${tot}</h3><div class="rf-pay">${line(KIND(run.kind), p.base)}${line(p.green ? t('Frappes et Défausses restantes', 'Strikes and Discards left') : t(`Frappes restantes (${p.left})`, `Strikes left (${p.left})`), p.left)}${line(t('Intérêts', 'Interest'), p.interest)}${line(t('Runes, cartes et classe', 'Runes, cards and class'), p.extra)}</div>
      ${(p.gone || []).length ? `<p style="margin:8px 0 0;color:#fca5a5;font-size:13px">${t('Perdu', 'Lost')} : ${p.gone.map(id => esc(nm(RF.RUNES[id].n))).join(', ')}</p>` : ''}</div>
      <div style="flex:1"></div>
      <div class="rf-btns"><button class="rf-btn rf-gld" data-rf="toshop">${t('À la boutique', 'To the shop')} ${i('right', 18)}</button></div>`;
  }
  function failHtml() {
    const f = run.fight, saved = run.last && run.last.saved;
    return `${top(t('Il a survécu', 'It survived'), where())}
      <div class="rf-title"><b>${saved ? t('L’Os se brise', 'The Bone breaks') : t('−1 Vie', '−1 Life')}</b><small>${esc(foeName(f.foe.id))} ${t(`garde ${fmt(f.foe.hp)} de vie.`, `keeps ${fmt(f.foe.hp)} health.`)}</small></div>
      <div class="rf-card2"><p style="margin:0;color:#d6cfc1;line-height:1.45">${saved ? t('L’Os du héros t’a sauvé : tu gardes ta Vie.', 'The Hero’s bone saved you: you keep your Life.') : t(`Il te reste ${run.lives} Vie${run.lives > 1 ? 's' : ''}. Pas d’Or pour ce combat.`, `You have ${run.lives} ${run.lives > 1 ? 'Lives' : 'Life'} left. No Gold for this fight.`)} ${run.retry ? t('Le dernier Boss doit tomber : tu le recommences après la boutique.', 'The final Boss must fall: you fight it again after the shop.') : t('Monte tes mains avec des Grimoires et cherche des Runes qui multiplient.', 'Level up your hands with Grimoires and look for Runes that multiply.')}</p></div>
      <div style="flex:1"></div>
      <div class="rf-btns"><button class="rf-btn rf-gld" data-rf="toshop">${t('À la boutique', 'To the shop')} ${i('right', 18)}</button></div>`;
  }

  const PKC = {pr: ['#7c3aed', '#3b0764', 'gem'], pg: ['#0e7490', '#083344', 'book'], pp: ['#6d28d9', '#2e1065', 'scroll'], pc: ['#b45309', '#431407', 'layers']};
  const consTile = id => { const g = RF.CONS[id].kind === 'grim'; return `<span class="rf-pk" style="--pa:${g ? '#0e7490' : '#6d28d9'};--pb:${g ? '#083344' : '#2e1065'}">${i(g ? 'book' : 'scroll', 28)}</span>`; };
  const priceTxt = p => p ? `<span class="rf-price">${i('coins', 14)}${p}</span>` : `<span class="rf-price rf-free">${t('Gratuit', 'Free')}</span>`;
  function shopHtml() {
    const s = run.shop, nk = run.retry ? 2 : run.kind, B = run.boss;
    const items = s.items.map((o, k) => {
      if (o.t === 'rune') { const R0 = RF.RUNES[o.id], col = RF.RAR[R0.r].col; return `<button class="rf-it${o.sold ? ' rf-sold' : ''}" style="--rc:${col}" data-rf="sitem" data-k="${k}" ${o.sold ? 'disabled' : ''}><span class="rf-rune" style="--rc:${col};animation:none">${runeArt(o.id)}</span><b>${esc(nm(R0.n))}</b><em>${esc(nm(RF.RAR[R0.r].n))}</em>${priceTxt(o.p)}</button>`; }
      const C = RF.CONS[o.id]; return `<button class="rf-it${o.sold ? ' rf-sold' : ''}" style="--rc:${C.kind === 'grim' ? '#22d3ee' : '#a78bfa'}" data-rf="sitem" data-k="${k}" ${o.sold ? 'disabled' : ''}>${consTile(o.id)}<b>${esc(nm(C.n))}</b><em>${C.kind === 'grim' ? t('Grimoire', 'Grimoire') : t('Parchemin', 'Scroll')}</em>${priceTxt(o.p)}</button>`;
    }).join('');
    const packs = s.packs.map((o, k) => { const P = RF.PACKS[o.k], c = PKC[o.k]; return `<button class="rf-it${o.sold ? ' rf-sold' : ''}" style="--rc:${c[0]}" data-rf="spack" data-k="${k}" ${o.sold ? 'disabled' : ''}><span class="rf-pk" style="--pa:${c[0]};--pb:${c[1]}">${i(c[2], 28)}</span><b>${esc(nm(P.n))}</b><em>${esc(nm(P.d))}</em>${priceTxt(o.p)}</button>`; }).join('');
    const vouch = (run.vOffer || []).map((k, j) => `<button class="rf-it" style="--rc:#f472b6;flex-direction:row;text-align:left" data-rf="svo" data-k="${j}"><span class="rf-pk" style="--pa:#be185d;--pb:#4a044e;width:52px;height:52px">${i('ticket', 24)}</span><span style="flex:1;display:flex;flex-direction:column;gap:2px"><b>${esc(nm(RF.VOUCH[k].n))}</b><small style="color:#cfc8ba;font-size:12px">${esc(nm(RF.VOUCH[k].d))}</small></span>${priceTxt(RF.price(run, RF.TUNE.vouch))}</button>`).join('');
    const nextTxt = nk === 2 ? `${t('Ensuite : le Boss', 'Next: the Boss')} ${esc(foeName(B.foe))}` : `${t('Ensuite', 'Next')} : ${KIND(nk).toLowerCase()} · ${t('vie', 'health')} ${fmt(RF.hpOf(run.ante, nk, run.stake))}`;
    return `${top(t('Boutique', 'Shop'), where())}
      ${runesRow()}
      <div class="rf-scroll">
        <div class="rf-card2"><div class="rf-pagehd"><h3 style="margin:0">${t('À vendre', 'For sale')}</h3><button class="rf-btn" style="flex:0 0 auto;min-height:34px;font-size:13px" data-rf="hands">${i('list', 14)} ${t('Mains', 'Hands')}</button></div><div class="rf-shop" style="margin-top:8px">${items}</div></div>
        ${vouch ? `<div class="rf-card2"><h3>${t('Bon de la Profondeur', 'Depth voucher')}</h3><div style="display:flex;flex-direction:column;gap:8px">${vouch}</div></div>` : ''}
        <div class="rf-card2"><h3>${t('Paquets', 'Packs')}</h3><div class="rf-shop">${packs}</div></div>
        <div class="rf-card2"><h3>${nextTxt}</h3>${nk === 2 ? modBox(B.mod) : `<p style="margin:0;color:#c9c2b4;font-size:13px">${t('Boss de cette Profondeur', 'This Depth’s Boss')} : ${esc(foeName(B.foe))}, ${esc(nm(RF.MODS[B.mod].n))} (${esc(nm(RF.MODS[B.mod].d))})</p>`}</div>
      </div>
      <div class="rf-btns"><button class="rf-btn" data-rf="srr" ${run.gold < s.cost ? 'disabled' : ''}>${i('roll', 17)} ${t('Relancer', 'Reroll')} · ${s.cost}</button><button class="rf-btn rf-red" data-rf="go">${t('Continuer', 'Continue')} ${i('right', 18)}</button></div>`;
  }

  function packHtml() {
    const P = run.pack, D = RF.PACKS[P.k];
    let opts = '';
    if (P.k === 'pr') opts = P.opts.map((id, k) => { const R0 = RF.RUNES[id], col = RF.RAR[R0.r].col; return `<button class="rf-it" style="--rc:${col}" data-rf="popt" data-k="${k}"><span class="rf-rune" style="--rc:${col}">${runeArt(id)}</span><b>${esc(nm(R0.n))}</b><em>${esc(nm(RF.RAR[R0.r].n))}</em><small style="color:#cfc8ba;font-size:12px;line-height:1.35">${esc(t(...R0.d(run)))}</small></button>`; }).join('');
    else if (P.k === 'pc') opts = P.opts.map((c, k) => `<div class="rf-it" style="--rc:#f59e0b;width:110px">${cardHtml(c, {act: 'popt', k, style: '--cw:66px'})}<small style="color:#cfc8ba;font-size:11.5px;line-height:1.3">${esc(cardDesc(c))}</small></div>`).join('');
    else opts = P.opts.map((id, k) => { const C = RF.CONS[id]; return `<button class="rf-it" style="--rc:${C.kind === 'grim' ? '#22d3ee' : '#a78bfa'}" data-rf="popt" data-k="${k}">${consTile(id)}<b>${esc(nm(C.n))}</b><small style="color:#cfc8ba;font-size:12px;line-height:1.35">${esc(t(...C.d(run)))}</small></button>`; }).join('');
    const grid = P.hand ? `<div class="rf-card2"><h3>${t('Choisis d’abord les cartes à changer', 'First pick the cards to change')} (${P.sel.length})</h3><div class="rf-grid">${P.hand.map(id => cardHtml(card(id), {act: 'pcard', cls: P.sel.includes(id) ? 'rf-sel' : ''})).join('')}</div></div>` : '';
    return `${top(nm(D.n), nm(D.d))}
      <div class="rf-scroll"><div class="rf-opts">${opts}</div>${grid}</div>
      <div class="rf-btns"><button class="rf-btn" data-rf="pskip">${t('Passer', 'Skip')}</button></div>`;
  }
  function cardDesc(c) {
    const L = [c.en === 'pierre' ? nm(RF.ENH.pierre.n) : `${RF.rankTxt(c.r, en())} ${t('de', 'of')} ${nm(RF.SUITS[c.s].n)}`];
    if (c.en) L.push((c.en === 'pierre' ? '' : nm(RF.ENH[c.en].n) + ' : ') + nm(RF.ENH[c.en].d));
    if (c.ed) L.push(nm(RF.EDI[c.ed].n) + ' : ' + nm(RF.EDI[c.ed].d)); if (c.sc) L.push(nm(RF.SEAL[c.sc].n) + ' : ' + nm(RF.SEAL[c.sc].d));
    return L.join(' · ');
  }

  const DKC = {braise: ['#c2410c', '#7c2d12'], givre: ['#0369a1', '#0c4a6e'], or: ['#ca8a04', '#713f12'], seve: ['#15803d', '#14532d'], obsidienne: ['#3f3f46', '#09090b'], mage: ['#7e22ce', '#3b0764'], astres: ['#1e40af', '#172554'], damier: ['#c2410c', '#0369a1'], depouille: ['#78716c', '#44403c'], peintre: ['#db2777', '#0891b2'], colosse: ['#b91c1c', '#1c1917']};
  function lockTxt(k) {
    const u = RF.DECKS[k].un, m = metaFor();
    if (u.t === 'gym') return t(`${m.gym}/${u.v} séances au gym`, `${m.gym}/${u.v} gym sessions`);
    if (u.t === 'ante') return t(`Atteindre la Profondeur ${u.v}`, `Reach Depth ${u.v}`);
    if (u.t === 'win') return t('Gagner une run', 'Win a run');
    if (u.t === 'wins') return t(`Gagner avec ${u.v} paquets différents`, `Win with ${u.v} different decks`);
    if (u.t === 'level') return t(`Monter une main au niveau ${u.v}`, `Level a hand up to ${u.v}`);
    return '';
  }
  function hallHtml() {
    const m = meta(), mf = metaFor(), k = stored(), C = RF.CLASSES[cls()];
    if (!RF.unlocked(pick.deck, mf)) pick.deck = 'braise';
    const smax = stakeMax(pick.deck); pick.stake = Math.min(pick.stake, smax);
    const decks = Object.keys(RF.DECKS).map(d => { const D = RF.DECKS[d], ok = RF.unlocked(d, mf), c = DKC[d], won = m.st[d];
      return `<button class="rf-dk${pick.deck === d ? ' rf-on' : ''}${ok ? '' : ' rf-lock'}" data-rf="dk" data-d="${d}"><span class="rf-back" style="--b1:${c[0]};--b2:${c[1]}">${ok ? (won != null ? `<span class="rf-won">${i('crown', 14)}</span>` : '') : `<span class="rf-won">${i('lock', 16)}</span>`}</span><b>${esc(nm(D.n))}</b><small>${ok ? esc(nm(D.d)) : esc(lockTxt(d))}</small></button>`; }).join('');
    const stakes = RF.STAKES.map((S0, s) => `<button class="${pick.stake === s ? 'rf-on' : ''}" data-rf="stk" data-s="${s}" ${s <= smax ? '' : 'disabled'}>${s > smax ? i('lock', 12) + ' ' : ''}${esc(nm(S0.n))}</button>`).join('');
    return `${top(t('Le Puits des Runes', 'The Rune Well'), t('Mode test', 'Test mode'))}
      <div class="rf-scroll">
      <div class="rf-title"><b>${t('Le Puits des Runes', 'The Rune Well')}</b><small>${t('8 Profondeurs, 3 combats chacune, puis l’infini', '8 Depths, 3 fights each, then endless')}</small></div>
      <div class="rf-stats"><div><b>${m.ante || '–'}</b><small>${t('Profondeur record', 'Best depth')}</small></div><div><b>${m.dmg ? fmt(m.dmg) : '–'}</b><small>${t('plus gros coup', 'biggest hit')}</small></div><div><b>${m.wins}</b><small>${t('runs gagnées', 'runs won')}</small></div></div>
      <div class="rf-card2"><h3>${t('Paquet de départ', 'Starting deck')}</h3><div class="rf-decks">${decks}</div>
        <h3 style="margin-top:4px">${t('Mise', 'Stake')} : ${esc(nm(RF.STAKES[pick.stake].n))}</h3><div class="rf-stk">${stakes}</div><p style="margin:7px 0 0;color:#c9c2b4;font-size:12.5px">${esc(RF.STAKES.slice(1, pick.stake + 1).map(x => nm(x.d)).join(' ') || nm(RF.STAKES[0].d))} ${pick.stake < RF.STAKES.length - 1 ? t('Gagne avec ce paquet pour ouvrir la mise suivante.', 'Win with this deck to open the next stake.') : ''}</p></div>
      <div class="rf-card2"><h3>${t('Ta classe', 'Your class')}</h3><p style="margin:0"><b>${esc(nm(C.n))}</b> · ${esc(nm(C.d))}</p><p style="margin:6px 0 0;color:#c9c2b4;font-size:12.5px">${i('dumbbell', 13)} ${t(`Tes séances au gym débloquent des paquets (${mf.gym} séances).`, `Your gym sessions unlock decks (${mf.gym} sessions).`)}</p></div>
      <div class="rf-info"><button data-rf="album">${i('album', 13)} ${t('Album', 'Collection')} ${m.al.length}/${Object.keys(RF.RUNES).length}</button><button data-rf="help">${i('help', 13)} ${t('Comment jouer', 'How to play')}</button></div>
      <p class="rf-why" style="color:#a39d90">${t('Mode test : sans Clé et sans récompense.', 'Test mode: no Key, no rewards.')}</p>
      </div>
      <div class="rf-btns">${k ? `<button class="rf-btn" data-rf="new">${t('Nouvelle run', 'New run')}</button><button class="rf-btn rf-red" data-rf="resume">${t('Reprendre', 'Resume')} · ${t('Prof.', 'Depth')} ${k.ante}</button>` : `<button class="rf-btn rf-red" data-rf="new">${t('Commencer', 'Start')}</button>`}</div>`;
  }
  function endHtml() {
    const w = run.over === 'win';
    return `${top(w ? t('Victoire', 'Victory') : t('Fin de la run', 'Run over'), where())}
      <div class="rf-title"><b>${w ? t('Le Puits est vaincu', 'The Well is conquered') : t('Tu es tombé', 'You fell')}</b><small>${w ? t('Les 8 Profondeurs sont à toi.', 'All 8 Depths are yours.') : t(`Profondeur ${run.ante}, ${KIND(run.kind).toLowerCase()}.`, `Depth ${run.ante}, ${KIND(run.kind).toLowerCase()}.`)}</small></div>
      <div class="rf-stats"><div><b>${fmt(run.best)}</b><small>${t('plus gros coup', 'biggest hit')}</small></div><div><b>${run.kills}</b><small>${t('ennemis vaincus', 'enemies slain')}</small></div><div><b>${run.hands}</b><small>${t('mains jouées', 'hands played')}</small></div></div>
      ${run.runes.length ? `<div class="rf-card2"><h3>${t('Tes Runes', 'Your Runes')}</h3>${runesRow()}</div>` : ''}
      ${w ? `<div class="rf-card2"><p style="margin:0;color:#fde68a">${t('Mise suivante débloquée pour ce paquet.', 'Next stake unlocked for this deck.')}</p></div>` : ''}
      <div style="flex:1"></div>
      <div class="rf-btns">${w ? `<button class="rf-btn" data-rf="hall">${t('Terminer', 'Finish')}</button><button class="rf-btn rf-red" data-rf="endless">${t('Mode infini', 'Endless')}</button>` : `<button class="rf-btn" data-rf="hall">${t('Quitter', 'Leave')}</button><button class="rf-btn rf-red" data-rf="again">${t('Rejouer', 'Play again')}</button>`}</div>`;
  }

  /* Fenêtres du bas */
  function popHtml() {
    if (!pop) return '';
    const sheet = (body, cta = '') => `<div class="rf-pop" data-rf="popx"><div class="rf-sheet" data-rf="stay">${body}${cta}<button class="rf-btn" data-rf="popx">${t('Fermer', 'Close')}</button></div></div>`;
    const rar = R0 => `<em style="color:${RF.RAR[R0.r].col};font-style:normal;font-weight:800;font-size:12px">${esc(nm(RF.RAR[R0.r].n))}</em>`;
    const rtile = id => `<span class="rf-rune" style="--rc:${RF.RAR[RF.RUNES[id].r].col};width:64px;max-width:64px;flex:none;animation:none">${runeArt(id)}</span>`;
    if (pop.t === 'rune') { const id = run.runes[pop.k]; if (!id) return ''; const R0 = RF.RUNES[id];
      return sheet(`<div class="rf-row">${rtile(id)}<div><h2>${esc(nm(R0.n))}</h2>${rar(R0)}</div></div><p>${esc(t(...R0.d(run)))}</p><p style="color:#a39d90;font-size:12.5px">${t('Les Runes jouent de gauche à droite : mets celles qui multiplient (×) à droite.', 'Runes trigger left to right: put the ones that multiply (×) on the right.')}</p>`,
        `<div class="rf-btns"><button class="rf-btn" data-rf="mv" data-d="-1" ${pop.k > 0 && !busy ? '' : 'disabled'}>${i('left', 18)}</button><button class="rf-btn" data-rf="mv" data-d="1" ${pop.k < run.runes.length - 1 && !busy ? '' : 'disabled'}>${i('right', 18)}</button><button class="rf-btn rf-gld" data-rf="sell" ${busy ? 'disabled' : ''}>${t('Vendre', 'Sell')} +${RF.sellPrice(run, id)}</button></div>`); }
    if (pop.t === 'cons') { const id = run.cons[pop.k]; if (!id) return ''; const C = RF.CONS[id], f = run.fight, inF = screen === 'fight' && f && !f.over, need = C.kind === 'parch' ? C.sel : [0, 0], n = inF ? f.sel.length : 0, ok = need[1] === 0 || (inF && n >= need[0] && n <= need[1]);
      const hint = need[1] > 0 ? (inF ? t(`Cartes choisies dans ta main : ${n}.`, `Cards selected in your hand: ${n}.`) : t('À utiliser pendant un combat, sur des cartes choisies dans ta main.', 'Use it during a fight, on cards selected in your hand.')) : '';
      return sheet(`<div class="rf-row">${consTile(id)}<div><h2>${esc(nm(C.n))}</h2></div></div><p>${esc(t(...C.d(run)))}</p>${hint ? `<p style="color:#fde68a;font-size:13px">${hint}</p>` : ''}`,
        `<div class="rf-btns"><button class="rf-btn rf-gld" data-rf="csell">${t('Vendre', 'Sell')} +1</button><button class="rf-btn rf-pri" data-rf="cuse" ${ok && !busy ? '' : 'disabled'}>${t('Utiliser', 'Use')}</button></div>`); }
    if (pop.t === 'sitem') { const o = run.shop.items[pop.k]; const isR = o.t === 'rune', D = isR ? RF.RUNES[o.id] : RF.CONS[o.id];
      return sheet(`<div class="rf-row">${isR ? rtile(o.id) : consTile(o.id)}<div><h2>${esc(nm(D.n))}</h2>${isR ? rar(D) : ''}</div></div><p>${esc(t(...D.d(run)))}</p>`,
        `<button class="rf-btn rf-gld" data-rf="buy" ${run.gold >= o.p && !o.sold ? '' : 'disabled'}>${t('Acheter', 'Buy')} · ${o.p ? i('coins', 15) + ' ' + o.p : t('gratuit', 'free')}</button>`); }
    if (pop.t === 'spack') { const o = run.shop.packs[pop.k], P = RF.PACKS[o.k], c = PKC[o.k];
      return sheet(`<div class="rf-row"><span class="rf-pk" style="--pa:${c[0]};--pb:${c[1]}">${i(c[2], 28)}</span><div><h2>${esc(nm(P.n))}</h2></div></div><p>${esc(nm(P.d))}</p>`, `<button class="rf-btn rf-gld" data-rf="open" ${run.gold >= o.p && !o.sold ? '' : 'disabled'}>${t('Ouvrir', 'Open')} · ${i('coins', 15)} ${o.p}</button>`); }
    if (pop.t === 'hands') return sheet(`<h2>${t('Tes mains', 'Your hands')}</h2><table class="rf-tbl">${RF.HK.slice().reverse().map(k => { const v = RF.handVal(run, k); return `<tr><td><b>${esc(nm(RF.HANDS[k].n))}</b></td><td>${t('niv.', 'lvl')} ${v.lv}</td><td class="rf-c">${v.ch}</td><td class="rf-m">× ${v.mu}</td><td style="text-align:right;color:#a39d90">${run.hl[k].n}×</td></tr>`; }).join('')}</table><p style="color:#a39d90;font-size:12.5px">${t('Les Grimoires montent une main d’un niveau. Dernière colonne : combien de fois tu l’as jouée.', 'Grimoires level up a hand. Last column: how many times you played it.')}</p>`);
    if (pop.t === 'deck') { const f = run.fight && !run.fight.over ? run.fight : null, pile = f ? f.pile : null, gone = c => pile && !pile.includes(c.id) ? 'rf-gone' : '';
      return sheet(`<h2>${t('Ton paquet', 'Your deck')} · ${run.deck.length}</h2>${pile ? `<p style="font-size:13px">${t(`${pile.length} cartes à piocher ; les cartes pâles sont déjà sorties.`, `${pile.length} cards left to draw; faded cards are already out.`)}</p>` : ''}<div class="rf-deck">${RF.SK.map(s => `<div>${run.deck.filter(c => c.s === s && c.en !== 'pierre').sort((a, b) => b.r - a.r).map(c => cardHtml(c, {act: 'x', small: 1, cls: gone(c)})).join('')}</div>`).join('')}<div>${run.deck.filter(c => c.en === 'pierre').map(c => cardHtml(c, {act: 'x', small: 1, cls: gone(c)})).join('')}</div></div>`); }
    if (pop.t === 'info') { const st = RF.stats(run);
      return sheet(`<h2>${t('Ma run', 'My run')}</h2><p><b>${esc(nm(RF.DECKS[run.deck0].n))}</b> · ${esc(nm(RF.DECKS[run.deck0].d))}</p><p>${t('Mise', 'Stake')} <b>${esc(nm(RF.STAKES[run.stake].n))}</b> · ${t('Classe', 'Class')} <b>${esc(nm(RF.CLASSES[run.cls].n))}</b> (${esc(nm(RF.CLASSES[run.cls].d))})</p>
        <p>${t(`${st.hands} Frappes, ${st.discards} Défausses, ${st.size} cartes en main, ${st.slots} places de Rune, intérêts jusqu’à ${st.icap} Or.`, `${st.hands} Strikes, ${st.discards} Discards, ${st.size} cards in hand, ${st.slots} Rune slots, interest up to ${st.icap} Gold.`)}</p>
        <h2 style="font-size:16px">${t('Bons', 'Vouchers')}</h2>${run.vo.length ? run.vo.map(k => `<p>${i('ticket', 13)} <b>${esc(nm(RF.VOUCH[k].n))}</b> · ${esc(nm(RF.VOUCH[k].d))}</p>`).join('') : `<p style="color:#a39d90">${t('Aucun pour l’instant : un Bon est en vente à chaque Profondeur.', 'None yet: one Voucher is on sale each Depth.')}</p>`}
        ${(run.qt || []).length || run.invest || run.nextSize ? `<h2 style="font-size:16px">${t('Tags en attente', 'Pending tags')}</h2>${run.qt.map(k => `<p>${i('tag', 13)} ${esc(nm(RF.TAGS[k].n))}</p>`).join('')}${run.invest ? `<p>${i('tag', 13)} ${esc(nm(RF.TAGS.invest.n))} ×${run.invest}</p>` : ''}${run.nextSize ? `<p>${i('tag', 13)} ${esc(nm(RF.TAGS.jongle.n))}</p>` : ''}` : ''}`,
        `<button class="rf-btn" data-rf="help">${i('help', 16)} ${t('Comment jouer', 'How to play')}</button>`); }
    if (pop.t === 'album') { const m = meta(), ids = Object.keys(RF.RUNES);
      return sheet(`<h2>${t('Album des Runes', 'Rune collection')} · ${m.al.length}/${ids.length}</h2><p style="font-size:13px">${t('Une Rune entre dans l’album la première fois que tu l’obtiens. Touche-en une pour la lire.', 'A Rune enters the collection the first time you get it. Tap one to read it.')}</p>
        <div class="rf-alb">${ids.map(id => { const R0 = RF.RUNES[id], got = m.al.includes(id); return got ? `<button class="rf-rune" data-rf="alr" data-id="${id}" style="--rc:${RF.RAR[R0.r].col}" aria-label="${esc(nm(R0.n))}">${runeArt(id)}</button>` : `<span class="rf-rune rf-unk" style="--rc:#2a2430">${i('help', 18)}</span>`; }).join('')}</div>
        ${pop.id ? `<div class="rf-card2"><b>${esc(nm(RF.RUNES[pop.id].n))}</b> · ${rar(RF.RUNES[pop.id])}<p style="margin:5px 0 0">${esc(t(...RF.RUNES[pop.id].d({runes: [], rv: {}, deck: [], ante: 1, gold: 0})))}</p></div>` : ''}`); }
    if (pop.t === 'help') return sheet(`<h2>${t('Comment jouer', 'How to play')}</h2>
      <p>${t('<b>Un combat.</b> Tu as 8 cartes en main. Touche de 1 à 5 cartes, puis « Jouer » (une Frappe) ou « Défausser » (pour en piocher d’autres). Glisse une carte de côté pour la ranger.', '<b>A fight.</b> You hold 8 cards. Tap 1 to 5 cards, then “Play” (a Strike) or “Discard” (to draw new ones). Drag a card sideways to reorder it.')}</p>
      <p>${t('<b>Les mains.</b> Carte haute, Paire, Double paire, Brelan, Suite (5 valeurs qui se suivent), Couleur (5 du même élément), Full, Carré, Quinte flush. Seules les cartes qui forment la main comptent.', '<b>Hands.</b> High card, Pair, Two pair, Three of a kind, Straight (5 ranks in a row), Flush (5 of one element), Full house, Four of a kind, Straight flush. Only the cards that make the hand score.')}</p>
      <p>${t('<b>Le calcul.</b> Points de la main + points de chaque carte qui compte (As 11, figures 10), puis les Runes de gauche à droite. Dégâts = points × multi.', '<b>Scoring.</b> Hand chips + each scoring card’s chips (Ace 11, faces 10), then Runes left to right. Damage = chips × mult.')}</p>
      <p>${t('<b>Avant chaque combat</b>, tu peux sauter le petit ou le gros ennemi pour gagner un Tag (Rune gratuite, Paquet, Or…). Le Boss ne se saute pas, et sa règle est annoncée d’avance.', '<b>Before each fight</b>, you can skip the small or big foe to earn a Tag (free Rune, Pack, Gold…). The Boss can’t be skipped, and its rule is shown in advance.')}</p>
      <p>${t('<b>Si l’ennemi survit</b> à tes Frappes, tu perds une Vie. Plus de Vies : fin de la run.', '<b>If the enemy survives</b> your Strikes, you lose a Life. No Lives left: the run ends.')}</p>
      <p>${t('<b>La boutique.</b> Runes, Grimoires (montent une main), Parchemins (changent tes cartes), Paquets, et un Bon permanent par Profondeur. Garder de l’Or rapporte des intérêts.', '<b>The shop.</b> Runes, Grimoires (level up a hand), Scrolls (change your cards), Packs, and one permanent Voucher per Depth. Saving Gold earns interest.')}</p>
      <p>${t('<b>Progression.</b> Gagner ouvre des mises plus dures ; atteindre des Profondeurs et tes séances au gym débloquent de nouveaux paquets de départ.', '<b>Progression.</b> Winning opens harder stakes; reaching Depths and your gym sessions unlock new starting decks.')}</p>
      <p style="color:#a39d90;font-size:12.5px">${t('Pendant le calcul, touche l’écran pour accélérer.', 'During scoring, tap the screen to speed up.')}</p>`);
    return '';
  }

  function draw() {
    if (!el) return;
    bgMood(screen === 'fight' && run && run.kind === 2 ? 'boss' : screen);
    if (screen !== 'fight') el.querySelectorAll('.rf-float,.rf-emb').forEach(x => x.remove());
    const body = !run ? hallHtml() : screen === 'fight' && run.fight ? fightHtml() : screen === 'select' ? selectHtml() : screen === 'win' ? winHtml() : screen === 'fail' ? failHtml() : screen === 'pack' && run.pack ? packHtml() : screen === 'shop' && run.shop ? shopHtml() : screen === 'end' ? endHtml() : hallHtml();
    const w = el.querySelector('.rf-wrap'), pp = el.querySelector('.rf-pop');
    const nw = document.createElement('div'); nw.className = 'rf-wrap'; nw.innerHTML = body;
    if (w) w.replaceWith(nw); else el.appendChild(nw);
    if (pp) pp.remove(); if (pop) { const d = document.createElement('div'); d.innerHTML = popHtml(); if (d.firstElementChild) el.appendChild(d.firstElementChild); }
    dealt = [];
  }

  /* ---------- Effets : chiffres qui volent, braises, secousse, éclair ---------- */
  function float(target, txt, k) {
    if (!el || !target) return; const r = target.getBoundingClientRect(), d = document.createElement('div');
    d.className = 'rf-float ' + k; d.textContent = txt; d.style.left = (r.left + r.width / 2) + 'px'; d.style.top = (r.top - 2) + 'px';
    el.appendChild(d); setTimeout(() => d.remove(), 800);
  }
  function embers(target, n, cols) {
    if (!el || !target || reduce()) return; const r = target.getBoundingClientRect();
    for (let k = 0; k < n; k++) { const d = document.createElement('div'), a = Math.random() * Math.PI * 2, v = 40 + Math.random() * 110;
      d.className = 'rf-emb'; d.style.left = (r.left + r.width / 2 + (Math.random() - .5) * r.width * .6) + 'px'; d.style.top = (r.top + r.height / 2) + 'px';
      d.style.setProperty('--dx', Math.cos(a) * v + 'px'); d.style.setProperty('--dy', (Math.sin(a) * v - 60) + 'px'); d.style.setProperty('--rot', (Math.random() * 360) + 'deg');
      d.style.setProperty('--c', cols[k % cols.length]); d.style.setProperty('--s', (4 + Math.random() * 6) + 'px'); d.style.setProperty('--d', (.5 + Math.random() * .6) + 's');
      el.appendChild(d); setTimeout(() => d.remove(), 1200); }
  }
  let shakeT = 0;
  function shake(power) { if (!el || reduce()) return; const d = .25 + Math.min(.35, power * .06); el.style.setProperty('--sa', Math.min(14, 3 + power * 3) + 'px'); el.style.setProperty('--sd', d + 's'); el.classList.remove('rf-shake'); void el.offsetWidth; el.classList.add('rf-shake'); clearTimeout(shakeT); const me = el; shakeT = setTimeout(() => me.classList.remove('rf-shake'), d * 1000 + 30); }
  function flash() { const f = el && el.querySelector('.rf-flashv'); if (!f || reduce()) return; f.classList.remove('rf-go'); void f.offsetWidth; f.classList.add('rf-go'); }
  const q = s => el && el.querySelector(s);
  const kick = (x, c) => { if (!x) return; x.classList.remove(c); void x.offsetWidth; x.classList.add(c); };
  const setNum = (s, v, pw = 1) => { const x = q(s); if (x) { x.textContent = v; x.style.setProperty('--bs', 1 + Math.min(.4, .12 * pw)); x.style.setProperty('--br', ((Math.random() - .5) * 6 * pw) + 'deg'); kick(x, 'rf-bump'); setTimeout(() => x && x.classList.remove('rf-bump'), 100); } };

  /* ---------- Le calcul animé ---------- */
  async function playTurn() {
    if (busy || !run || !run.fight || !RF.canPlay(run, run.fight).ok) return; const me = el;
    try { await turn(me); } catch (e) { try { console.error(e); } catch (x) {} }
    if (el === me && busy) { busy = false; anim = null; if (run) draw(); }
  }
  async function turn(me) {
    const f = run.fight; busy = true; speed = 1;
    const ids = f.hand.filter(id => f.sel.includes(id)), gone = {}; ids.forEach(id => { gone[id] = {...card(id)}; });
    const hand0 = f.hand.slice(), res = RF.play(run, f); if (!res) { busy = false; draw(); return; }
    store();
    anim = {played: ids, sc: res.scoring, gone, hn: '', ch: 0, mu: 0, k: 0};
    const after = f.hand.slice(); f.hand = hand0.filter(id => !ids.includes(id)); draw(); f.hand = after;
    sfx('toss'); buzz(8); await wait(380);
    for (const e of res.ev) {
      if (el !== me) return;
      if (e.t === 'hand') { anim.hn = `${esc(nm(RF.HANDS[e.type].n))}<small>${t('niv.', 'lvl')} ${e.lv}</small>`; const hn = q('#rf-hn'); if (hn) { hn.innerHTML = anim.hn; kick(hn, 'rf-jig'); } anim.ch = e.ch; anim.mu = e.mu; setNum('#rf-ch', fmt(e.ch)); setNum('#rf-mu', fmtM(e.mu)); sfx('land', 0, 1); await wait(420); continue; }
      const d = e.d || {}; let tgt = null;
      if (e.t === 'rune') tgt = q(`.rf-runes [data-k="${e.at}"]`);
      else if (e.t === 'cons') tgt = q(`.rf-cons [data-k="${e.at}"]`);
      else if (e.t === 'held') tgt = q(`.rf-hand [data-cid="${e.id}"]`);
      else tgt = q(`.rf-table [data-cid="${e.id}"]`);
      if (e.t === 'dead') { if (tgt) { kick(tgt, 'rf-jig'); float(tgt, t('Neutralisée', 'Debuffed'), 'rf-fx'); } sfx('drop'); await wait(260); continue; }
      if (tgt) kick(tgt, e.t === 'rune' || e.t === 'cons' ? 'rf-jig' : 'rf-boing');
      if (e.t === 'rune' && e.id != null) { const c2 = q(`.rf-table [data-cid="${e.id}"]`) || q(`.rf-hand [data-cid="${e.id}"]`); if (c2) kick(c2, 'rf-boing'); }
      const step = ++anim.k;
      if (d.ch) { float(tgt, '+' + fmt(d.ch), 'rf-fch'); setNum('#rf-ch', fmt(e.ch), 1); }
      if (d.mu) { float(tgt, '+' + fmtM(d.mu) + ' ' + t('multi', 'mult'), 'rf-fmu'); setNum('#rf-mu', fmtM(e.mu), 1.5); }
      if (d.xm && d.xm !== 1) { float(tgt, '×' + fmtM(d.xm), 'rf-fxm'); setNum('#rf-mu', fmtM(e.mu), 3); shake(1 + d.xm); embers(q('#rf-mu'), 10, ['#fb7185', '#fde047', '#fff']); buzz(15); }
      if (d.go) { float(tgt, '+' + d.go + ' ' + t('Or', 'Gold'), 'rf-fgo'); const g = q('#rf-gold'); if (g) kick(g, 'rf-jig'); }
      anim.ch = e.ch; anim.mu = e.mu;
      if (d.xm && d.xm !== 1) sfx('mult', step + 4); else if (d.mu) sfx('mult', step); else if (d.go) sfx('gold'); else sfx('pop', step);
      await wait(Math.max(100, 330 - step * 14));
    }
    if (el !== me) return;
    /* le total monte, l'écran tremble selon la taille du coup */
    const dmg = res.dmg, foe = f.foe, hp0 = foe.hp + dmg, kill = foe.hp <= 0, tot = q('#rf-tot'), sc = q('#rf-score'), ratio = dmg / Math.max(1, hp0);
    BG.kick = Math.min(1.5, ratio * 1.5);
    if (tot) { tot.classList.add('rf-big'); const N = 16; for (let s = 1; s <= N; s++) { tot.innerHTML = `<b>${fmt(dmg * s / N)}</b>`; if (sc && dmg * s / N >= hp0) sc.classList.add('rf-blaze'); if (s % 4 === 0) sfx('tick'); await wait(30); } }
    const big = kill || ratio >= .5; sfx(kill ? 'crit' : big ? 'slam' : 'impact', .9, anim.k);
    if (big) { shake(kill ? 4 : 2.5); flash(); embers(q('#rf-score'), kill ? 36 : 18, ['#f59e0b', '#ef4444', '#fde047', '#fff']); buzz(kill ? [20, 40, 30] : 20); }
    const fe = q('#rf-foe'); if (fe) { kick(fe, 'rf-hit'); float(fe.querySelector('img'), '−' + fmt(dmg), 'rf-fdm'); embers(fe.querySelector('img'), kill ? 24 : 8, ['#ef4444', '#7f1d1d', '#fca5a5']); }
    const bar = q('#rf-fbar'), num = q('#rf-fhpn'); if (bar) bar.style.width = (foe.hp / foe.max * 100) + '%';
    if (num) { const N = 10; for (let s = 1; s <= N; s++) { num.textContent = fmt(hp0 - (hp0 - foe.hp) * s / N); await wait(30); } }
    await wait(650);
    if (el !== me) return;
    busy = false; anim = null;
    if (res.lvup) say(t(`L’Astrologue monte « ${nm(RF.HANDS[res.lvup].n)} » !`, `The Astrologer levels up “${nm(RF.HANDS[res.lvup].n)}”!`));
    if (res.gone && res.gone.length) say(t('Rune épuisée : ', 'Rune spent: ') + res.gone.map(id => nm(RF.RUNES[id].n)).join(', '));
    if (res.win) { if (run.over === 'win') { metaRun(run, true); store(); screen = 'end'; sfx('win'); music('victory'); draw(); return; } screen = 'win'; sfx('win'); music('camp'); metaRun(run, false); store(); draw(); embers(q('.rf-title'), 30, ['#fde047', '#f59e0b', '#fff']); return; }
    if (res.fail) { metaRun(run, false); if (run.over) { store(); screen = 'end'; sfx('lose'); music('calm'); draw(); return; } screen = 'fail'; sfx('hurt'); store(); draw(); shake(2); return; }
    dealt = f.hand.filter(id => !hand0.includes(id)); sfx('toss'); draw();
    if (res.hooked && res.hooked.length) say(t('Le Crochet a défaussé 2 cartes.', 'The Hook discarded 2 cards.'));
  }
  async function doDiscard() {
    const f = run.fight; if (busy || !f.sel.length || f.discards <= 0) return; busy = true;
    f.sel.forEach(id => { const x = q(`.rf-hand [data-cid="${id}"]`); if (x) x.classList.add('rf-out'); }); sfx('drop'); buzz(8); await wait(280);
    if (!el || run.fight !== f) { busy = false; return; }
    const before = f.hand.slice(); RF.discard(run, f); dealt = f.hand.filter(id => !before.includes(id)); busy = false; store(); sfx('toss'); draw();
  }

  /* ---------- Toucher : cartes qui penchent sous le doigt, glisser pour ranger ---------- */
  let drag = null, noClick = 0;
  function tilt(c, ev) { const r = c.getBoundingClientRect(), cf = c.querySelector('.rf-cf'); if (!cf) return; const px = (ev.clientX - r.left) / r.width - .5, py = (ev.clientY - r.top) / r.height - .5; cf.style.setProperty('--ty', (px * 22).toFixed(1) + 'deg'); cf.style.setProperty('--tx', (-py * 22).toFixed(1) + 'deg'); cf.style.setProperty('--gx', ((px + .5) * 100) + '%'); cf.style.setProperty('--gy', ((py + .5) * 100) + '%'); }
  function untilt() { if (!el) return; el.querySelectorAll('.rf-cf').forEach(cf => { cf.style.removeProperty('--tx'); cf.style.removeProperty('--ty'); }); }
  function onDown(ev) {
    const rn = ev.target.closest('.rf-runes .rf-rune[data-k]');
    if (rn && !busy && run && run.runes.length > 1) { drag = {rune: 1, c: rn, k: +rn.dataset.k, x0: ev.clientX, y0: ev.clientY, x: ev.clientX, on: false, pid: ev.pointerId}; return; }
    const c = ev.target.closest('.rf-card'); if (!c || busy) return; tilt(c, ev);
    if (screen === 'fight' && c.closest('#rf-hand') && handGeo) drag = {c, id: +c.dataset.cid, x0: ev.clientX, y0: ev.clientY, on: false, left: parseFloat(getComputedStyle(c).left) || 0, pid: ev.pointerId};
  }
  function onMove(ev) {
    const c = ev.target.closest && ev.target.closest('.rf-card'); if (c && !drag) tilt(c, ev);
    if (!drag) return; const dx = ev.clientX - drag.x0; drag.x = ev.clientX;
    if (!drag.on && Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(ev.clientY - drag.y0) * .6) { drag.on = true; drag.c.classList.add('rf-drag'); try { drag.c.setPointerCapture(drag.pid); } catch (e) {} sfx('tick'); buzz(6); }
    if (!drag.on) return;
    if (drag.rune) { drag.c.style.transform = `translateX(${dx}px) scale(1.12)`; return; }
    drag.c.style.left = (drag.left + dx) + 'px'; tilt(drag.c, ev);
  }
  function onUp() {
    untilt(); if (!drag) return; const d = drag; drag = null;
    if (!d.on || !run) return;
    if (d.rune) { noClick = Date.now(); const tiles = [...el.querySelectorAll('.rf-runes > *')].slice(0, run.runes.length); let to = 0; tiles.forEach((t, j) => { if (j === d.k) return; const r = t.getBoundingClientRect(); if (r.left + r.width / 2 < d.x) to++; }); RF.moveRune(run, d.k, to); sfx('land', 0, 1); store(); draw(); return; }
    if (!run.fight) return;
    noClick = Date.now(); const g = handGeo, x = parseFloat(d.c.style.left) || 0, to = Math.round((x - g.x0) / Math.max(1, g.step));
    RF.moveCard(run, run.fight, d.id, Math.max(0, Math.min(g.n - 1, to))); sfx('land', 0, 1); store(); draw();
  }

  function moodFight() { music(run && run.fight ? (run.kind === 2 ? 'boss' : run.kind === 1 ? 'elite' : 'fight') : 'calm'); }
  function goSelect() { screen = 'select'; if (RF.nextFreePack(run)) screen = 'pack'; store(); music('calm'); draw(); }
  function goFight() { RF.startFight(run); screen = 'fight'; dealt = run.fight.hand.slice(); store(); moodFight(); sfx('toss'); draw(); }
  function newRun() { run = RF.newRun({cls: cls(), deck: pick.deck, stake: pick.stake, free: true}); const m = meta(); m.runs++; saveS(); pop = null; goSelect(); }
  const say = m => { try { toast(m); } catch (e) {} };

  function onClick(ev) {
    if (busy && anim && !ev.target.closest('[data-rf="close"]')) { speed = 3; return; }
    if (Date.now() - noClick < 350) return;
    const b = ev.target.closest('[data-rf]'); if (!b || !el) return; const a = b.dataset.rf, k = +b.dataset.k;
    if (a === 'stay' || a === 'x') return;
    if (a === 'popx') { pop = null; draw(); return; }
    if (a === 'close') { close(); return; }
    if (a === 'help') { pop = {t: 'help'}; draw(); return; }
    if (a === 'album') { pop = {t: 'album'}; draw(); return; }
    if (a === 'alr') { pop = {t: 'album', id: b.dataset.id}; sfx('tick'); draw(); return; }
    if (!run) {
      if (a === 'dk') { const d = b.dataset.d; if (RF.unlocked(d, metaFor())) { pick.deck = d; pick.stake = Math.min(pick.stake, stakeMax(d)); sfx('tick'); } else { say(lockTxt(d)); sfx('drop'); } draw(); return; }
      if (a === 'stk') { pick.stake = +b.dataset.s; sfx('tick'); draw(); return; }
      if (a === 'new') { newRun(); return; }
      if (a === 'resume') { run = stored(); if (!run) { draw(); return; } screen = run.pack ? 'pack' : run.phase === 'fight' && run.fight && !run.fight.over ? 'fight' : run.phase; if (screen === 'shop' && !run.shop) run.shop = RF.newShop(run); if (screen === 'fight') dealt = run.fight.hand.slice(); moodFight(); draw(); return; }
      return;
    }
    if (a === 'hall') { if (run.over) { try { localStorage.removeItem(KEY); } catch (e) {} } run = null; screen = 'hall'; music('calm'); draw(); return; }
    if (a === 'again') { try { localStorage.removeItem(KEY); } catch (e) {} pick.deck = run.deck0; pick.stake = run.stake; newRun(); return; }
    if (a === 'info') { pop = {t: 'info'}; draw(); return; }
    if (a === 'hands') { pop = {t: 'hands'}; draw(); return; }
    if (a === 'deck') { pop = {t: 'deck'}; draw(); return; }
    if (a === 'rinfo') { pop = {t: 'rune', k}; draw(); return; }
    if (a === 'cinfo') { pop = {t: 'cons', k}; draw(); return; }
    if (busy) return;
    if (a === 'mv' && pop) { RF.move(run, pop.k, +b.dataset.d); pop.k += +b.dataset.d; sfx('tick'); store(); draw(); return; }
    if (a === 'sell' && pop) { RF.sell(run, pop.k); pop = null; sfx('gold'); store(); draw(); return; }
    if (a === 'csell' && pop) { RF.sellCons(run, pop.k); pop = null; sfx('gold'); store(); draw(); return; }
    if (a === 'cuse' && pop) { const id = run.cons[pop.k], r = RF.consUse(run, pop.k); if (r === 'ok') { pop = null; sfx(RF.CONS[id].kind === 'grim' ? 'mult' : 'buy', 6); say(nm(RF.CONS[id].n)); metaRun(run, false); } else if (r === 'full') say(t('Plus de place.', 'No room left.')); else say(t('Choisis le bon nombre de cartes dans ta main.', 'Select the right number of cards in your hand.')); store(); draw(); return; }
    if (screen === 'select') {
      if (a === 'fight') { goFight(); return; }
      if (a === 'skip') { const tg = RF.skip(run); if (tg) { sfx('buy'); say(nm(RF.TAGS[tg].n)); if (run.lastTag && run.lastTag.tag === 'orbital') { say(t(`+3 niveaux : ${nm(RF.HANDS[run.lastTag.hand].n)}`, `+3 levels: ${nm(RF.HANDS[run.lastTag.hand].n)}`)); run.lastTag = null; } } goSelect(); return; }
    }
    if (screen === 'fight') {
      const f = run.fight;
      if (a === 'card') { const id = +b.dataset.cid; if (f.hand.includes(id) && RF.toggle(run, f, id)) { sfx('tick'); buzz(5); } draw(); return; }
      if (a === 'sort') { RF.sortHand(run, f, f.sort === 's' ? 'r' : 's'); sfx('tick'); store(); draw(); return; }
      if (a === 'play') { playTurn(); return; }
      if (a === 'disc') { doDiscard(); return; }
    }
    if (a === 'toshop') { RF.next(run); screen = 'shop'; music('calm'); store(); draw(); return; }
    if (screen === 'shop') {
      if (a === 'sitem') { pop = {t: 'sitem', k}; draw(); return; }
      if (a === 'spack') { pop = {t: 'spack', k}; draw(); return; }
      if (a === 'svo') { const r = RF.buyVouch(run, k); if (r === 'ok') { sfx('mult', 8); embers(b, 20, ['#f472b6', '#fde047']); say(t('Bon acheté', 'Voucher bought')); } else say(t('Pas assez d’Or.', 'Not enough Gold.')); store(); draw(); return; }
      if (a === 'buy' && pop) { const r = RF.buy(run, pop.k); if (r === 'ok') { sfx('buy'); pop = null; metaRun(run, false); } else if (r === 'full') say(t('Tes places de Runes sont pleines : vends-en une d’abord.', 'Your Rune slots are full: sell one first.')); else if (r === 'cfull') say(t('Tes places de consommables sont pleines.', 'Your consumable slots are full.')); store(); draw(); return; }
      if (a === 'open' && pop) { if (RF.openPack(run, pop.k) === 'ok') { pop = null; screen = 'pack'; sfx('buy'); } store(); draw(); return; }
      if (a === 'srr') { if (RF.reroll(run)) sfx('reroll'); store(); draw(); return; }
      if (a === 'go') { RF.leaveShop(run); goSelect(); return; }
    }
    if (screen === 'pack' && run.pack) {
      const P = run.pack, back = () => { screen = run.shop ? 'shop' : 'select'; if (!run.shop && RF.nextFreePack(run)) screen = 'pack'; };
      if (a === 'pcard') { const id = +b.dataset.cid, j = P.sel.indexOf(id); if (j >= 0) P.sel.splice(j, 1); else if (P.sel.length < 3) P.sel.push(id); sfx('tick'); draw(); return; }
      if (a === 'popt') { const r = RF.packPick(run, k); if (r === 'ok') { sfx(P.k === 'pg' ? 'mult' : 'buy', 6); metaRun(run, false); back(); } else if (r === 'full') say(t('Plus de place pour une Rune : vends-en une ou passe.', 'No room for a Rune: sell one or skip.')); else if (r === 'sel') { const C = RF.CONS[P.opts[k]], s0 = C.sel[0], s1 = C.sel[1]; say(t(`Choisis ${s0 === s1 ? s0 : s0 + ' à ' + s1} carte${s1 > 1 ? 's' : ''} en bas d’abord.`, `Pick ${s0 === s1 ? s0 : s0 + ' to ' + s1} card${s1 > 1 ? 's' : ''} below first.`)); } store(); draw(); return; }
      if (a === 'pskip') { RF.skipPack(run); back(); store(); draw(); return; }
    }
    if (a === 'endless') { RF.goEndless(run); screen = 'shop'; store(); draw(); return; }
  }

  function open() {
    if (el) return; css();
    el = document.createElement('div'); el.className = 'rf'; el.id = 'rf';
    el.innerHTML = '<canvas class="rf-bg" aria-hidden="true"></canvas><div class="rf-flashv"></div>';
    el.addEventListener('click', onClick); el.addEventListener('pointerdown', onDown); el.addEventListener('pointermove', onMove); el.addEventListener('pointerup', onUp); el.addEventListener('pointercancel', onUp); el.addEventListener('pointerleave', untilt);
    try { document.documentElement.classList.add('dnj-on'); } catch (e) {}
    el._onclose = () => { try { store(); } catch (e) {} if (BG.raf) cancelAnimationFrame(BG.raf); BG.raf = 0; BG.gl = null; el = null; run = null; pop = null; busy = false; anim = null; drag = null; screen = 'hall'; try { document.documentElement.classList.remove('dnj-on'); } catch (e) {} try { RogueMusic.stop(); } catch (e) {} try { render(); } catch (e) {} };
    document.body.appendChild(el); try { modals.push(el); } catch (e) {}
    BG.t0 = performance.now(); bgInit(el.querySelector('.rf-bg'));
    screen = 'hall'; run = null; pop = null; music('calm'); draw();
  }
  function close() { if (!el) return; try { if (modals[modals.length - 1] === el) { closeModal(); return; } const k = modals.indexOf(el); if (k >= 0) modals.splice(k, 1); } catch (e) {} const f = el._onclose; el.remove(); f(); }
  window.addEventListener('resize', () => { if (el && screen === 'fight' && !busy) draw(); });
  /* Pour les tests */
  return {open, close, _state: () => ({screen, run, busy, pop, gl: !!BG.gl}), _set: (r, sc) => { run = r; screen = sc || (r && r.shop ? 'shop' : 'fight'); draw(); }, _draw: () => draw(), _meta: meta};
})();
