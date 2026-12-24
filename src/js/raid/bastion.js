/* ===================== Bastion des Runes (mode test, 2026-12-23) =====================
   Défense coopérative de la guilde : règles dans bastion-core.js (Bastion). Ouvert seulement depuis le mode test (labOpen, « lab-bastion »).
   Ton plateau en bas, celui d'un allié de guilde joué par l'appli en haut ; les ennemis suivent le chemin en U autour.
   Toucher « Invoquer » : une classe au hasard de ton deck. Toucher une unité puis une autre pareille (même classe, même rang),
   ou la glisser dessus : fusion. Les boutons des classes renforcent la classe pour la partie.
   Rien n'est envoyé ni gardé dans S : seul le record et le deck choisi sont gardés sur le téléphone (localStorage). */
const BSN_DECK_KEY = 'runelift-bastion-deck', BSN_BEST_KEY = 'runelift-bastion-best';
const BSN_FOES = ['enemy_forge_automate', 'enemy_forge_chaines', 'enemy_forge_diablotin', 'enemy_forge_golem', 'enemy_forge_molosse', 'enemy_givre_esprit', 'enemy_givre_harpie', 'enemy_givre_revenant', 'enemy_givre_yeti', 'enemy_neant_acolyte', 'enemy_neant_creux', 'enemy_neant_oeil', 'enemy_neant_ombre'];
const BSN_ELITES = ['elite_chevalier', 'elite_fossoyeur', 'elite_hydre', 'elite_alchimiste'];
const BSN_BOSSES = ['boss_colosse', 'boss_devoreur', 'boss_forge_titan', 'boss_givre_reine', 'boss_neant_leviathan', 'boss_medusa'];
const BSN_COL = {g: '#f87171', r: '#4ade80', m: '#60a5fa', s: '#a78bfa', gm: '#fb923c', gs: '#fde047', gr: '#e879f9', mr: '#94a3b8', rs: '#34d399', ms: '#38bdf8'};
const BSN_TIP = {
  g: ['Gros coup lent', 'Slow heavy hit'], r: ['Rafale sur 2 ennemis', 'Volley on 2 enemies'], m: ['Coups critiques', 'Critical hits'],
  s: ['Accélère ses voisins', 'Speeds up neighbours'], gm: ['Étourdit', 'Stuns'], gs: ['Triple contre élites et boss', 'Triple vs elites and bosses'],
  gr: ['Touche aussi les voisins', 'Hits nearby enemies too'], mr: ['Poison', 'Poison'], rs: ['Ralentit', 'Slows'], ms: ['Donne de l\'énergie', 'Gives energy']};
let BSN = null;
const bsnLs = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } };
const bsnDeck = () => { try { const d = JSON.parse(bsnLs(BSN_DECK_KEY) || 'null'); return Bastion.okDeck(d) ? d : Bastion.DECK_DEF.slice(); } catch (e) { return Bastion.DECK_DEF.slice(); } };
const bsnBest = () => { try { return JSON.parse(bsnLs(BSN_BEST_KEY) || 'null') || {w: 0, d: 0}; } catch (e) { return {w: 0, d: 0}; } };
const bsnArt = k => { try { const a = pclArt(k); return a ? `hero/b/${a}.webp` : ''; } catch (e) { return ''; } };
function bsnImg(src) {
  if (!src) return null;
  const c = BSN.imgs[src];
  if (c) return c;
  const im = new Image(); im.src = src; BSN.imgs[src] = im; return im;
}

/* ---------- Écran d'avant-partie : choisir son deck de 5 ---------- */
function bastionOpen() {
  if (typeof Bastion === 'undefined') { toast(T('Le Bastion n\'est pas chargé', 'The Bastion is not loaded')); return; }
  bastionClose();
  BSN = {pick: bsnDeck(), imgs: {}, st: null, raf: 0, sel: -1, down: -1, last: 0};
  const el = document.createElement('div'); el.id = 'bastion'; el.className = 'bsn'; document.body.appendChild(el);
  document.body.classList.add('bsn-on');
  bsnPickDraw();
}
function bsnPickDraw() {
  const el = $('#bastion'); if (!el || !BSN) return;
  const best = bsnBest();
  el.innerHTML = `<div class="bsn-top"><b>${T('Bastion des Runes', 'Rune Bastion')}</b><span class="small muted">${T('Mode test', 'Test mode')}</span><button class="bsn-x" data-act="bsn-quit" aria-label="${T('Quitter', 'Quit')}">${ic('x', 20)}</button></div>
    <div class="bsn-pick">
      <p class="small" style="margin:0 0 6px">${T('Défends le chemin avec un allié de ta guilde. Choisis les 5 classes de ton deck : « Invoquer » en donne une au hasard, et deux unités pareilles de même rang fusionnent en une plus forte.', 'Defend the path with a guild ally. Pick the 5 classes of your deck: “Summon” gives one at random, and two identical units of the same rank merge into a stronger one.')}</p>
      <p class="small muted" style="margin:0 0 10px">${T('Choisies', 'Picked')} : <b>${BSN.pick.length}/5</b>${best.w ? ` · ${T('Record', 'Best')} : ${T('vague', 'wave')} ${best.w}, ${fmtBig(best.d)} ${T('dégâts', 'damage')}` : ''}</p>
      <div class="bsn-cls">${Bastion.KEYS.map(k => { const on = BSN.pick.includes(k), a = bsnArt(k); return `<button class="bsn-c${on ? ' on' : ''}" data-act="bsn-pick" data-k="${k}" style="--bc:${BSN_COL[k]}" aria-pressed="${on}">
        <span class="bsn-pt">${a ? `<img src="${a}" alt="">` : pclIc(k, 26)}</span><b>${esc(pclName(k))}</b><span class="small muted">${esc(T(BSN_TIP[k][0], BSN_TIP[k][1]))}</span></button>`; }).join('')}</div>
    </div>
    <div class="bsn-foot"><button class="btn primary block" data-act="bsn-go"${BSN.pick.length === 5 ? '' : ' disabled'}>${ic('play', 18)} ${T('Jouer', 'Play')}</button></div>`;
}
const fmtBig = n => { n = Math.round(n || 0); return n >= 1e6 ? (n / 1e6).toFixed(1) + ' M' : n >= 1e4 ? Math.round(n / 1000) + ' k' : String(n); };
function bsnPick(k) {
  if (!BSN) return;
  const i = BSN.pick.indexOf(k);
  if (i >= 0) BSN.pick.splice(i, 1); else if (BSN.pick.length < 5) BSN.pick.push(k); else { BSN.pick.shift(); BSN.pick.push(k); }
  bsnPickDraw();
}

/* ---------- Partie ---------- */
function bsnGo() {
  if (!BSN || BSN.pick.length !== 5) return;
  bsnLs(BSN_DECK_KEY, JSON.stringify(BSN.pick));
  const seed = (Date.now() % 2147483647) || 7, rest = Bastion.KEYS.filter(k => !BSN.pick.includes(k));
  let a = seed; const R = () => (a = (a * 48271) % 2147483647) / 2147483647;
  const ally = Bastion.KEYS.slice().sort(() => R() - 0.5).slice(0, 5);
  BSN.st = Bastion.start({seed, deck: BSN.pick, ally: Bastion.okDeck(ally) ? ally : rest.concat(BSN.pick).slice(0, 5)});
  BSN.sel = -1; BSN.paused = false; BSN.vfx = null; BSN.drag = null; BSN.down = -1;
  const el = $('#bastion');
  el.innerHTML = `<div class="bsn-top"><span class="bsn-hud" id="bsn-hud"></span><button class="bsn-x" data-act="bsn-pause" aria-label="${T('Pause', 'Pause')}">${ic('pause', 20)}</button></div>
    <div class="bsn-cv"><canvas id="bsn-c"></canvas></div>
    <div class="bsn-bar"><div class="bsn-up" id="bsn-up"></div><button class="bsn-sum" data-act="bsn-sum" id="bsn-sum"></button></div>`;
  const cv = $('#bsn-c');
  cv.addEventListener('pointerdown', bsnDown); cv.addEventListener('pointermove', bsnMove); cv.addEventListener('pointerup', bsnUp); cv.addEventListener('pointercancel', () => { if (BSN) { BSN.down = -1; BSN.drag = null; } });
  bsnFit(); window.addEventListener('resize', bsnFit);
  BSN.last = performance.now(); bsnHud(true);
  BSN.raf = requestAnimationFrame(bsnLoop);
}
function bsnFit() {
  const cv = $('#bsn-c'); if (!cv || !BSN) return;
  const box = cv.parentElement.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
  const W = Math.floor(box.width), H = Math.floor(box.height);
  cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px';
  const L = Math.max(30, Math.min(56, W * 0.12)), m = L * 0.55 + 2;
  const ix0 = m + L * 0.7, ix1 = W - m - L * 0.7, iy0 = m + L * 0.7, iy1 = H - 6, gap = 10;
  const half = (iy1 - iy0 - gap) / 2, cell = Math.floor(Math.min((ix1 - ix0) / Bastion.COLS, half / Bastion.ROWS));
  const gw = cell * Bastion.COLS, gh = cell * Bastion.ROWS, gx = (ix0 + ix1 - gw) / 2;
  BSN.L = {W, H, dpr, lane: L, m, cell, gx, gy: [iy0 + (half - gh) / 2 + half + gap, iy0 + (half - gh) / 2], bgc: null};
}
function bsnPath(p) {
  const {W, H, m} = BSN.L, a = H - 4 - m, b = W - 2 * m, tot = 2 * a + b;
  let d = Math.max(0, Math.min(1, p)) * tot;
  if (d < a) return [m, H - 4 - d];
  d -= a; if (d < b) return [m + d, m];
  d -= b; return [W - m, m + d];
}
const bsnCell = (si, i) => { const {cell, gx, gy} = BSN.L; return [gx + (i % Bastion.COLS) * cell, gy[si] + Math.floor(i / Bastion.COLS) * cell]; };
function bsnHit(x, y) {
  const {cell, gx, gy} = BSN.L, c = Math.floor((x - gx) / cell), r = Math.floor((y - gy[0]) / cell);
  return c >= 0 && r >= 0 && c < Bastion.COLS && r < Bastion.ROWS ? r * Bastion.COLS + c : -1;
}
function bsnXY(e) { const r = e.target.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
function bsnDown(e) { if (!BSN || !BSN.st || BSN.st.over || BSN.paused) return; const [x, y] = bsnXY(e); BSN.down = bsnHit(x, y); BSN.d0 = [x, y]; BSN.drag = null; try { e.target.setPointerCapture(e.pointerId); } catch (er) {} }
function bsnMove(e) { if (!BSN || BSN.down < 0 || !BSN.st || !BSN.st.sides[0].grid[BSN.down]) return; const [x, y] = bsnXY(e); if (BSN.drag || Math.hypot(x - BSN.d0[0], y - BSN.d0[1]) > 8) BSN.drag = {x, y}; }
function bsnRing(i) { const [x, y] = bsnCell(0, i), u = BSN.st.sides[0].grid[i]; bsnVfx().rings.push({x: x + BSN.L.cell / 2, y: y + BSN.L.cell / 2, t: 0.5, c: u ? BSN_COL[u.k] : '#fff'}); }
function bsnUp(e) {
  if (!BSN || !BSN.st || BSN.st.over || BSN.paused) return;
  const st = BSN.st, s = st.sides[0], up = bsnHit(...bsnXY(e)), dn = BSN.down;
  BSN.down = -1; const dragged = !!BSN.drag; BSN.drag = null;
  if (dn >= 0 && up >= 0 && dn !== up && Bastion.canMerge(s, dn, up)) { Bastion.merge(st, 0, dn, up); bsnRing(up); BSN.sel = -1; bsnSfx('merge'); bsnHud(true); return; }
  if (dragged) { BSN.sel = -1; return; }
  if (up < 0) { BSN.sel = -1; return; }
  if (BSN.sel >= 0 && BSN.sel !== up && Bastion.canMerge(s, BSN.sel, up)) { Bastion.merge(st, 0, BSN.sel, up); bsnRing(up); BSN.sel = -1; bsnSfx('merge'); bsnHud(true); return; }
  BSN.sel = s.grid[up] && BSN.sel !== up ? up : -1;
}
function bsnSfx(k) { try { if (typeof sfx === 'function') sfx(k === 'merge' ? 'ok' : 'tap'); } catch (e) {} }
function bsnSum() { if (!BSN || !BSN.st || BSN.st.over || BSN.paused) return; const at = Bastion.spawn(BSN.st, 0); if (at >= 0) { bsnRing(at); bsnSfx('sum'); } bsnHud(true); }
function bsnUpg(k) { if (!BSN || !BSN.st || BSN.paused) return; if (Bastion.upgrade(BSN.st, 0, k)) bsnSfx('up'); bsnHud(true); }
/* Runes (assets/arena/rune_<clé>.webp, les mêmes que l'Arène) : nom et effet */
const BSN_RUNE = {
  tranchant: () => [T('Rune Tranchante', 'Keen Rune'), T('+25 % de dégâts pour toutes les unités.', '+25% damage for every unit.')],
  tempete: () => [T('Rune de Tempête', 'Storm Rune'), T('Toutes les unités frappent 20 % plus vite.', 'Every unit attacks 20% faster.')],
  perce: () => [T('Rune Perçante', 'Piercing Rune'), T('+12 % de chances de coup critique pour toutes les unités.', '+12% critical chance for every unit.')],
  colere: () => [T('Rune de Colère', 'Wrath Rune'), T('+60 % de dégâts contre les élites et les boss.', '+60% damage against elites and bosses.')],
  toxine: () => [T('Rune Toxique', 'Toxin Rune'), T('Chaque coup empoisonne l\'ennemi.', 'Every hit poisons the enemy.')],
  sablier: () => [T('Rune du Sablier', 'Hourglass Rune'), T('Les ennemis avancent 12 % moins vite.', 'Enemies move 12% slower.')],
  echo: () => [T('Rune d\'Écho', 'Echo Rune'), T('15 % des coups frappent deux fois.', '15% of hits strike twice.')],
  moisson: () => [T('Rune de Moisson', 'Harvest Rune'), T('+60 % d\'énergie pour chaque ennemi vaincu.', '+60% energy for every enemy defeated.')],
  fertile: () => [T('Rune Fertile', 'Fertile Rune'), T('Invoquer coûte 25 % de moins.', 'Summoning costs 25% less.')],
  maitre: () => [T('Rune du Maître', 'Master Rune'), T('Les renforcements coûtent 30 % de moins.', 'Upgrades cost 30% less.')],
  phenix: () => [T('Rune du Phénix', 'Phoenix Rune'), T('Rend une vie (5 au plus).', 'Restores one life (5 at most).')],
  egide: () => [T('Rune d\'Égide', 'Aegis Rune'), T('Bloque les 2 prochains ennemis qui passent (pas les boss).', 'Blocks the next 2 enemies that get through (not bosses).')]
};
const bsnRuneSrc = k => `assets/arena/rune_${k}.webp`;
function bsnOffer() {
  const st = BSN && BSN.st; if (!st || !st.offer || $('#bsnr')) return;
  BSN.paused = true; BSN.sel = -1; BSN.drag = null; bsnSfx('up');
  const box = document.createElement('div'); box.className = 'bsn-end bsn-rn'; box.id = 'bsnr';
  box.innerHTML = `<div class="bsn-rnc"><h2>${T('Choisis une rune', 'Choose a rune')}</h2><p class="small muted">${T('Elle vaut pour toi et ton allié jusqu\'à la fin de la partie.', 'It works for you and your ally until the end of the game.')}</p>
    <div class="bsn-rns">${st.offer.map((k, i) => { const [n, d] = BSN_RUNE[k](); return `<button class="bsn-r" data-act="bsn-rune" data-k="${k}" style="animation-delay:${i * 0.12}s"><img src="${bsnRuneSrc(k)}" alt=""><b>${esc(n)}</b><span>${esc(d)}</span>${st.runes[k] ? `<em>${T('Déjà', 'Owned')} ×${st.runes[k]}</em>` : ''}</button>`; }).join('')}</div></div>`;
  $('#bastion').appendChild(box);
}
function bsnRune(k) {
  const st = BSN && BSN.st; if (!st || !Bastion.pickRune(st, k)) return;
  const p = $('#bsnr'); if (p) p.remove(); BSN.paused = false; BSN.last = performance.now();
  const V = bsnVfx(); V.banner = {txt: BSN_RUNE[k]()[0], boss: false, rune: k, t: 1.6}; bsnHud(true);
}
function bsnHud(full) {
  const st = BSN && BSN.st; if (!st) return;
  const s = st.sides[0], hud = $('#bsn-hud'), sum = $('#bsn-sum'), up = $('#bsn-up');
  if (hud) hud.innerHTML = `<span>${T('Vague', 'Wave')} <b>${st.wave}</b></span><span class="bsn-lv">${ic('heart', 14)} <b>${st.lives}</b></span><span>${ic('sword', 14)} <b>${fmtBig(st.dmg)}</b></span>${st.shield ? `<span>${ic('shield', 14)} <b>${st.shield}</b></span>` : ''}${Object.keys(st.runes || {}).length ? `<span class="bsn-hr">${Object.keys(st.runes).map(k => `<img src="${bsnRuneSrc(k)}" alt="${esc(BSN_RUNE[k]()[0])}">`).join('')}</span>` : ''}`;
  const c = Bastion.cost(s), full16 = !s.grid.some(u => !u);
  if (sum) { sum.innerHTML = `<span class="bsn-en">${ic('zap', 16)} <b>${Math.floor(s.energy)}</b></span><b>${full16 ? T('Plateau plein', 'Board full') : T('Invoquer', 'Summon')}</b><span class="small">${ic('zap', 12)} ${c}</span>`; sum.disabled = full16 || s.energy < c; }
  if (up && (full || BSN.upKey !== s.energy >> 0)) {
    BSN.upKey = s.energy >> 0;
    up.innerHTML = s.deck.map(k => { const lv = Bastion.lvOf(s, k), uc = Bastion.lvCost(s, k), a = bsnArt(k); return `<button class="bsn-u" data-act="bsn-upg" data-k="${k}" style="--bc:${BSN_COL[k]}"${uc == null || s.energy < uc ? ' disabled' : ''} aria-label="${esc(pclName(k))} ${T('niveau', 'level')} ${lv}">
      <span class="bsn-pt">${a ? `<img src="${a}" alt="">` : pclIc(k, 18)}</span><span class="bsn-ul">${T('Niv.', 'Lv')} ${lv}</span><span class="bsn-uc">${uc == null ? T('Max', 'Max') : `${ic('zap', 10)}${uc}`}</span></button>`; }).join('');
  }
}
function bsnLoop(now) {
  if (!BSN || !BSN.st) return;
  const dt = Math.min(0.05, (now - BSN.last) / 1000); BSN.last = now;
  if (!BSN.paused && !document.hidden) {
    let left = dt; while (left > 0) { const h = Math.min(1 / 30, left); Bastion.step(BSN.st, h); left -= h; }
  }
  bsnDraw(BSN.paused ? 0 : dt); bsnHud(BSN.st.offer && !$('#bsnr'));
  if (BSN.st.offer) bsnOffer();
  if (BSN.st.over) { bsnEnd(); return; }
  BSN.raf = requestAnimationFrame(bsnLoop);
}
function bsnFoeSrc(f) {
  const list = f.boss ? BSN_BOSSES : f.elite ? BSN_ELITES : BSN_FOES, n = list[f.img % list.length];
  return `assets/dungeon/${n}_c.webp`;
}
/* ---------- Dessin : fond, chemin, plateaux, unités, tirs, ennemis, effets ---------- */
const BSN_BG = 'assets/dungeon/arena_dungeon_bg2.webp';
const BSN_ROM = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
function bsnVfx() { if (!BSN.vfx) BSN.vfx = {pops: [], parts: [], rings: [], banner: null, shake: 0, flash: 0, prev: new Map(), seen: new WeakSet(), wave: 0, hit: new Map(), fhit: new Map()}; return BSN.vfx; }
function bsnFx(dt) {
  const V = bsnVfx(), st = BSN.st, now = st.t;
  /* nouvelle vague, boss */
  if (st.wave !== V.wave) { V.wave = st.wave; if (st.wave) V.banner = {txt: st.wave % 10 === 0 ? T('Boss', 'Boss') : T('Vague ', 'Wave ') + st.wave, boss: st.wave % 10 === 0, t: 1.6}; }
  /* coups : chiffres, éclat sur l'unité */
  st.fx.forEach(x => {
    if (V.seen.has(x)) return; V.seen.add(x);
    const f = st.foes.find(o => o.id === x.id); if (!f) return;
    const [fx, fy] = bsnPath(f.p);
    if (x.si === 0 || x.cr) V.pops.push({x: fx + (Math.random() - .5) * 14, y: fy - 12, v: x.d, cr: x.cr, t: 0.8, c: BSN_COL[x.k] || '#fff'});
    V.hit.set(x.si + ':' + x.i, now); V.fhit.set(x.id, now);
  });
  /* ennemis disparus : vaincus (éclats) ou passés (flash rouge) */
  const cur = new Map(st.foes.map(f => [f.id, f]));
  V.prev.forEach((o, id) => {
    if (cur.has(id)) return;
    if (o.p > 0.97) { V.flash = 0.5; V.shake = Math.max(V.shake, o.boss ? 0.6 : 0.25); }
    else { const n = o.boss ? 40 : o.elite ? 22 : 12; for (let k = 0; k < n; k++) { const a = Math.random() * Math.PI * 2, sp = 40 + Math.random() * (o.boss ? 180 : 110); V.parts.push({x: o.x, y: o.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 30, t: 0.5 + Math.random() * 0.4, c: o.boss ? '#f87171' : o.elite ? '#fbbf24' : '#e5e7eb'}); } if (o.boss) V.shake = 0.5; }
  });
  st.foes.forEach(f => { if (!V.prev.has(f.id) && f.boss) V.shake = 0.6; });
  V.prev = new Map(st.foes.map(f => { const [x, y] = bsnPath(f.p); return [f.id, {x, y, p: f.p, boss: f.boss, elite: f.elite}]; }));
  V.pops = V.pops.filter(o => (o.t -= dt) > 0); V.pops.forEach(o => { o.y -= 34 * dt; });
  V.parts = V.parts.filter(o => (o.t -= dt) > 0); V.parts.forEach(o => { o.x += o.vx * dt; o.y += o.vy * dt; o.vy += 260 * dt; });
  V.rings = V.rings.filter(o => (o.t -= dt) > 0);
  if (V.banner && (V.banner.t -= dt) <= 0) V.banner = null;
  V.shake = Math.max(0, V.shake - dt); V.flash = Math.max(0, V.flash - dt);
}
/* Fond fixe dessiné une seule fois (redessiné si la taille change ou quand l'image de l'arène arrive) : arène, dalles, pavés du chemin, bordures, mousse, cadres et cases des plateaux */
function bsnBg() {
  const L = BSN.L, {W, H, dpr, lane, m, cell, gx} = L, bg = bsnImg(BSN_BG), ok = !!(bg && bg.complete && bg.naturalWidth);
  if (L.bgc && L.bgOk === ok) return L.bgc;
  const c = document.createElement('canvas'); c.width = W * dpr; c.height = H * dpr;
  const g = c.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
  let sd = 1337; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  if (ok) { const r = Math.max(W / bg.naturalWidth, H / bg.naturalHeight), w = bg.naturalWidth * r, h = bg.naturalHeight * r; g.drawImage(bg, (W - w) / 2, (H - h) / 2, w, h); } else { g.fillStyle = '#0d0d13'; g.fillRect(0, 0, W, H); }
  g.fillStyle = 'rgba(6,6,10,.62)'; g.fillRect(0, 0, W, H);
  /* dalles de la cour, à l'intérieur du U */
  const ix0 = m + lane / 2, ix1 = W - m - lane / 2, iy0 = m + lane / 2, fs = Math.max(34, cell * 0.95);
  g.save(); g.beginPath(); g.rect(ix0, iy0, ix1 - ix0, H - iy0); g.clip();
  for (let y = iy0; y < H; y += fs) for (let x = ix0 - ((y / fs) % 2) * fs / 2; x < ix1; x += fs) {
    const v = 30 + Math.floor(R() * 16); g.fillStyle = `rgb(${v + 2},${v},${v + 6})`; g.fillRect(x + 1, y + 1, fs - 2, fs - 2);
    if (R() < 0.25) { g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 1; g.beginPath(); const cx = x + R() * fs, cy = y + R() * fs; g.moveTo(cx, cy); g.lineTo(cx + (R() - .5) * fs * 0.6, cy + (R() - .5) * fs * 0.6); g.lineTo(cx + (R() - .5) * fs * 0.8, cy + (R() - .5) * fs * 0.8); g.stroke(); }
  }
  [[ix0 + 10, iy0 + 10], [ix1 - 10, iy0 + 10], [ix0 + 10, H * 0.5], [ix1 - 10, H * 0.5], [ix0 + 10, H - 20], [ix1 - 10, H - 20]].forEach(([x, y]) => { const wg = g.createRadialGradient(x, y, 0, x, y, W * 0.38); wg.addColorStop(0, 'rgba(255,170,90,.16)'); wg.addColorStop(1, 'rgba(255,170,90,0)'); g.fillStyle = wg; g.fillRect(ix0, iy0, ix1 - ix0, H - iy0); });
  const ig = g.createRadialGradient(W / 2, H * 0.55, 10, W / 2, H * 0.55, Math.max(W, H) * 0.6); ig.addColorStop(0, 'rgba(0,0,0,0)'); ig.addColorStop(1, 'rgba(0,0,0,.45)'); g.fillStyle = ig; g.fillRect(ix0, iy0, ix1 - ix0, H - iy0);
  g.restore();
  /* pavés du chemin */
  const segs = [[m - lane / 2, m - lane / 2, lane, H - m + lane / 2], [m - lane / 2, m - lane / 2, W - 2 * m + lane, lane], [W - m - lane / 2, m - lane / 2, lane, H - m + lane / 2]];
  segs.forEach(([x0, y0, w, h]) => {
    g.save(); g.beginPath(); g.rect(x0, y0, w, h); g.clip();
    g.fillStyle = '#141218'; g.fillRect(x0, y0, w, h);
    const sh = lane / 3.4;
    for (let y = y0; y < y0 + h; y += sh) { let x = x0 - R() * sh; while (x < x0 + w) { const sw = sh * (0.9 + R() * 0.9), v = 46 + Math.floor(R() * 22);
      bsnRound(g, x + 1.2, y + 1.2, sw - 2.4, sh - 2.4, 3.5); g.fillStyle = `rgb(${v},${v - 4},${v + 8})`; g.fill();
      g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(x + 2, y + 2, sw - 5, 1.5); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x + 2, y + sh - 4, sw - 5, 1.5);
      x += sw; } }
    g.restore();
  });
  /* bordures et mousse */
  const edge = d => { g.beginPath(); g.moveTo(m - d, H + 4); g.lineTo(m - d, m - d); g.lineTo(W - m + d, m - d); g.lineTo(W - m + d, H + 4); };
  [lane / 2, -lane / 2].forEach(d => { g.strokeStyle = 'rgba(0,0,0,.7)'; g.lineWidth = 5; edge(d); g.stroke(); g.strokeStyle = '#5b5564'; g.lineWidth = 2.5; edge(d); g.stroke(); g.strokeStyle = 'rgba(255,255,255,.12)'; g.lineWidth = 1; edge(d - 1); g.stroke(); });
  for (let k = 0; k < 22; k++) { const p = R(), [x, y] = bsnPath(p), side = R() < 0.5 ? -1 : 1, ox = (Math.abs(x - m) < 2 || Math.abs(x - (W - m)) < 2) ? side * lane / 2 : 0, oy = Math.abs(y - m) < 2 ? side * lane / 2 : 0;
    const mg = g.createRadialGradient(x + ox, y + oy, 0, x + ox, y + oy, 4 + R() * 7); mg.addColorStop(0, 'rgba(74,110,58,.55)'); mg.addColorStop(1, 'rgba(74,110,58,0)'); g.fillStyle = mg; g.fillRect(x + ox - 12, y + oy - 12, 24, 24); }
  /* cadres et cases des plateaux */
  [1, 0].forEach(si => {
    const gy = L.gy[si], gw = cell * Bastion.COLS, gh = cell * Bastion.ROWS;
    g.save(); g.shadowColor = 'rgba(0,0,0,.7)'; g.shadowBlur = 14; bsnRound(g, gx - 8, gy - 8, gw + 16, gh + 16, 14); g.fillStyle = '#1d1a24'; g.fill(); g.restore();
    const fg = g.createLinearGradient(0, gy - 8, 0, gy + gh + 8); fg.addColorStop(0, '#4b4554'); fg.addColorStop(1, '#25212c');
    bsnRound(g, gx - 8, gy - 8, gw + 16, gh + 16, 14); g.strokeStyle = fg; g.lineWidth = 3; g.stroke();
    bsnRound(g, gx - 4, gy - 4, gw + 8, gh + 8, 11); g.strokeStyle = si === 0 ? 'rgba(167,139,250,.45)' : 'rgba(255,255,255,.08)'; g.lineWidth = 1; g.stroke();
    [[gx - 8, gy - 8], [gx + gw + 8, gy - 8], [gx - 8, gy + gh + 8], [gx + gw + 8, gy + gh + 8]].forEach(([x, y]) => { const sg = g.createRadialGradient(x - 1.5, y - 1.5, 0, x, y, 6); sg.addColorStop(0, '#e6e0ee'); sg.addColorStop(1, '#3f3a47'); g.fillStyle = sg; g.beginPath(); g.arc(x, y, 5.5, 0, Math.PI * 2); g.fill(); });
    for (let i = 0; i < Bastion.SLOTS; i++) {
      const x = gx + (i % Bastion.COLS) * cell, y = gy + Math.floor(i / Bastion.COLS) * cell, p = 3, w = cell - 2 * p;
      bsnRound(g, x + p, y + p, w, w, 8); const tg = g.createLinearGradient(x, y, x + cell, y + cell); tg.addColorStop(0, '#34303c'); tg.addColorStop(1, '#1f1c25'); g.fillStyle = tg; g.fill();
      g.strokeStyle = 'rgba(255,255,255,.08)'; g.lineWidth = 1; bsnRound(g, x + p + .5, y + p + .5, w - 1, w - 1, 8); g.stroke();
      g.strokeStyle = 'rgba(0,0,0,.5)'; g.beginPath(); g.moveTo(x + p + 8, y + cell - p - .5); g.lineTo(x + cell - p - 8, y + cell - p - .5); g.stroke();
      g.save(); g.globalAlpha = si === 0 ? 0.1 : 0.06; g.strokeStyle = '#c4b5fd'; g.lineWidth = 1.3; const cx = x + cell / 2, cy = y + cell / 2, r = cell * 0.16;
      g.beginPath(); g.moveTo(cx, cy - r); g.lineTo(cx + r * 0.8, cy); g.lineTo(cx, cy + r); g.lineTo(cx - r * 0.8, cy); g.closePath(); g.moveTo(cx, cy - r * 1.5); g.lineTo(cx, cy + r * 1.5); g.stroke(); g.restore();
    }
  });
  L.bgc = c; L.bgOk = ok; return c;
}
function bsnDraw(dt = 0) {
  const cv = $('#bsn-c'); if (!cv || !BSN.L) return;
  const g = cv.getContext('2d'), {W, H, dpr, lane, m, cell} = BSN.L, st = BSN.st, V = bsnVfx(), now = st.t;
  bsnFx(dt);
  const sh = V.shake > 0 ? V.shake * 10 : 0;
  g.setTransform(dpr, 0, 0, dpr, sh ? (Math.random() - .5) * sh * dpr : 0, sh ? (Math.random() - .5) * sh * dpr : 0);
  g.clearRect(-20, -20, W + 40, H + 40);
  g.drawImage(bsnBg(), 0, 0, W, H);
  bsnDecor(g, now, false);
  /* portail d'entrée et porte de sortie */
  const pulse = 0.5 + 0.5 * Math.sin(now * 3);
  g.save(); g.shadowColor = '#a78bfa'; g.shadowBlur = 14 + 8 * pulse; g.fillStyle = `rgba(167,139,250,${0.35 + 0.25 * pulse})`; g.beginPath(); g.ellipse(m, H - 6, lane * 0.45, lane * 0.22, 0, 0, Math.PI * 2); g.fill(); g.restore();
  g.save(); g.shadowColor = '#ef4444'; g.shadowBlur = 10 + 10 * (V.flash * 2); g.fillStyle = `rgba(239,68,68,${0.3 + V.flash})`; g.beginPath(); g.ellipse(W - m, H - 6, lane * 0.45, lane * 0.22, 0, 0, Math.PI * 2); g.fill(); g.restore();
  /* plateaux */
  [1, 0].forEach(si => {
    const s = st.sides[si];
    for (let i = 0; i < Bastion.SLOTS; i++) {
      const [x, y] = bsnCell(si, i), u = s.grid[i], pad = 3;
      const sel = si === 0 && BSN.sel === i, tgt = si === 0 && BSN.sel >= 0 && BSN.sel !== i && Bastion.canMerge(s, BSN.sel, i);
      bsnRound(g, x + pad, y + pad, cell - 2 * pad, cell - 2 * pad, 8);
      if (tgt) { g.save(); g.shadowColor = '#fff'; g.shadowBlur = 8 + 6 * pulse; g.strokeStyle = `rgba(255,255,255,${0.5 + 0.4 * pulse})`; g.lineWidth = 2; g.stroke(); g.restore(); }
      if (!u || (si === 0 && BSN.drag && BSN.down === i)) continue;
      const hitAt = V.hit.get(si + ':' + i), kick = hitAt != null && now - hitAt < 0.15 ? 1 + 0.12 * (1 - (now - hitAt) / 0.15) : 1;
      const br = 1 + 0.025 * Math.sin(now * 2.4 + i);
      const cx = x + cell / 2, cy = y + cell / 2, r = (cell / 2 - 7) * br * kick, col = BSN_COL[u.k];
      if (sel) { g.save(); g.shadowColor = col; g.shadowBlur = 18; g.strokeStyle = '#fff'; g.lineWidth = 2.5; g.beginPath(); g.arc(cx, cy, r + 4, 0, Math.PI * 2); g.stroke(); g.restore(); }
      bsnUnit(g, u, cx, cy, r, si === 1);
    }
  });
  g.fillStyle = 'rgba(255,255,255,.45)'; g.font = '700 10px system-ui,sans-serif'; g.textAlign = 'center';
  g.fillText(T('ALLIÉ', 'ALLY'), W / 2, BSN.L.gy[1] - 10); g.fillText(T('TOI', 'YOU'), W / 2, BSN.L.gy[0] - 10);
  /* tirs : un dessin par classe */
  g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
  st.fx.forEach(x => {
    const f = st.foes.find(o => o.id === x.id); if (!f) return;
    const [ux, uy] = bsnCell(x.si, x.i), [fx, fy] = bsnPath(f.p), sx = ux + cell / 2, sy = uy + cell / 2, k = Math.min(1, 1 - x.t / 0.12);
    const px = sx + (fx - sx) * k, py = sy + (fy - sy) * k, col = BSN_COL[x.k] || '#fff', ang = Math.atan2(fy - sy, fx - sx), A = x.si === 1 ? 0.55 : 1;
    g.globalAlpha = A;
    const trail = (len, w) => { const t0 = Math.max(0, k - len), tx = sx + (fx - sx) * t0, ty = sy + (fy - sy) * t0, lg = g.createLinearGradient(tx, ty, px, py); lg.addColorStop(0, 'rgba(0,0,0,0)'); lg.addColorStop(1, col); g.strokeStyle = lg; g.lineWidth = w; g.beginPath(); g.moveTo(tx, ty); g.lineTo(px, py); g.stroke(); };
    const orb = r => { const og = g.createRadialGradient(px, py, 0, px, py, r * 2.2); og.addColorStop(0, '#fff'); og.addColorStop(0.35, col); og.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = og; g.beginPath(); g.arc(px, py, r * 2.2, 0, Math.PI * 2); g.fill(); };
    switch (x.k) {
      case 'r': { trail(0.18, 1.5); g.save(); g.translate(px, py); g.rotate(ang); g.fillStyle = '#f5f5dc'; g.beginPath(); g.moveTo(6, 0); g.lineTo(-3, -3); g.lineTo(-3, 3); g.closePath(); g.fill(); g.restore(); break; }
      case 'g': case 'gr': { if (k > 0.55) { const a0 = ang - 1.2, q = (k - 0.55) / 0.45; g.strokeStyle = x.k === 'g' ? '#fecaca' : '#f5d0fe'; g.lineWidth = x.k === 'g' ? 5 : 3.5; g.globalAlpha = A * (1 - q * 0.6); g.beginPath(); g.arc(fx, fy, lane * (x.k === 'gr' ? 0.7 : 0.5), a0, a0 + 2.4 * q); g.stroke(); } else trail(0.35, 3); break; }
      case 'gm': { g.strokeStyle = '#fde68a'; g.lineWidth = 2; g.beginPath(); g.moveTo(sx, sy); const n = 6; for (let j = 1; j <= n; j++) { const q = j / n * k, jx = sx + (fx - sx) * q + (j < n ? (Math.random() - .5) * 12 : 0), jy = sy + (fy - sy) * q + (j < n ? (Math.random() - .5) * 12 : 0); g.lineTo(jx, jy); } g.stroke(); orb(2.5); break; }
      case 'gs': { if (k > 0.5) { const q = (k - 0.5) / 0.5, bw = lane * 0.5, lg = g.createLinearGradient(0, fy - lane * 2, 0, fy); lg.addColorStop(0, 'rgba(253,224,71,0)'); lg.addColorStop(1, `rgba(253,230,138,${0.8 * (1 - q * 0.5)})`); g.fillStyle = lg; g.fillRect(fx - bw / 2, fy - lane * 2, bw, lane * 2); } else orb(3); break; }
      case 'mr': { trail(0.4, 2); orb(2.2); if (k > 0.8) { g.fillStyle = 'rgba(132,204,22,.5)'; g.beginPath(); g.arc(fx, fy, lane * 0.4, 0, Math.PI * 2); g.fill(); } break; }
      case 'rs': { const sw = Math.sin(k * 12) * 6; g.strokeStyle = '#6ee7b7'; g.lineWidth = 2; g.beginPath(); g.moveTo(sx, sy); g.quadraticCurveTo((sx + px) / 2 + sw, (sy + py) / 2 - sw, px, py); g.stroke(); orb(2.6); break; }
      case 'ms': { trail(0.3, 2.5); orb(3.2); for (let j = 0; j < 3; j++) { const a = k * 20 + j * 2.1; g.fillStyle = '#e0f2fe'; g.fillRect(px + Math.cos(a) * 7 - 1, py + Math.sin(a) * 7 - 1, 2, 2); } break; }
      default: { trail(0.25, x.cr ? 4 : 2.5); orb(x.cr ? 4 : 2.6); }
    }
    if (x.cr && k > 0.85) { g.strokeStyle = '#fde047'; g.lineWidth = 2; for (let j = 0; j < 6; j++) { const a = j * 1.047; g.beginPath(); g.moveTo(fx + Math.cos(a) * 6, fy + Math.sin(a) * 6); g.lineTo(fx + Math.cos(a) * 14, fy + Math.sin(a) * 14); g.stroke(); } }
  });
  g.restore(); g.globalAlpha = 1;
  /* ennemis, du plus loin au plus proche de la sortie */
  st.foes.slice().sort((a, b) => a.p - b.p).forEach(f => {
    const [x, y0] = bsnPath(f.p), bob = Math.sin(now * 8 + f.id) * 1.5, y = y0 + bob, s = lane * (f.boss ? 1.6 : f.elite ? 1.15 : 0.85), im = bsnImg(bsnFoeSrc(f));
    g.fillStyle = 'rgba(0,0,0,.45)'; g.beginPath(); g.ellipse(x, y0 + s * 0.38, s * 0.32, s * 0.1, 0, 0, Math.PI * 2); g.fill();
    if (f.boss) { g.save(); g.shadowColor = '#ef4444'; g.shadowBlur = 16 + 10 * pulse; }
    const ht = V.fhit.get(f.id), kb = ht != null && now - ht < 0.1 ? (1 - (now - ht) / 0.1) : 0;
    if (im && im.complete && im.naturalWidth) { g.drawImage(im, x - s / 2, y - s / 2 - kb * 2, s, s); if (kb) { g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = kb * 0.6; g.drawImage(im, x - s / 2, y - s / 2 - kb * 2, s, s); g.restore(); } }
    else { g.fillStyle = f.boss ? '#ef4444' : '#a1a1aa'; g.beginPath(); g.arc(x, y, s / 3, 0, Math.PI * 2); g.fill(); }
    if (f.boss) g.restore();
    if (f.stunT > 0) { g.fillStyle = '#fde047'; for (let k = 0; k < 3; k++) { const a = now * 6 + k * 2.1; g.beginPath(); g.arc(x + Math.cos(a) * s * 0.3, y - s * 0.42 + Math.sin(a) * 3, 2.2, 0, Math.PI * 2); g.fill(); } }
    if (f.slow > 0) { g.strokeStyle = 'rgba(52,211,153,.8)'; g.lineWidth = 2; g.beginPath(); g.ellipse(x, y0 + s * 0.36, s * 0.36, s * 0.12, 0, 0, Math.PI * 2); g.stroke(); }
    if (f.poison) { g.fillStyle = 'rgba(163,230,53,.7)'; g.beginPath(); g.arc(x + s * 0.25, y - s * 0.2 - ((now * 20 + f.id) % 10), 2, 0, Math.PI * 2); g.fill(); }
    const bw = f.boss ? s * 1.1 : s * 0.9, pr = Math.max(0, f.hp / f.max), by = y - s / 2 - 7;
    g.fillStyle = 'rgba(0,0,0,.7)'; bsnRound(g, x - bw / 2 - 1, by - 1, bw + 2, f.boss ? 7 : 5, 3); g.fill();
    g.fillStyle = f.boss ? '#ef4444' : f.elite ? '#fbbf24' : f.poison ? '#a3e635' : '#f1f5f9'; if (pr > 0) { bsnRound(g, x - bw / 2, by, bw * pr, f.boss ? 5 : 3, 2); g.fill(); }
  });
  bsnDecor(g, now, true);
  /* éclats, anneaux de fusion, chiffres */
  V.parts.forEach(o => { g.globalAlpha = Math.min(1, o.t * 2); g.fillStyle = o.c; g.fillRect(o.x - 1.5, o.y - 1.5, 3, 3); }); g.globalAlpha = 1;
  V.rings.forEach(o => { const k = 1 - o.t / 0.5; g.strokeStyle = o.c; g.globalAlpha = 1 - k; g.lineWidth = 3; g.beginPath(); g.arc(o.x, o.y, cell * (0.3 + 0.7 * k), 0, Math.PI * 2); g.stroke(); g.globalAlpha = 1; });
  g.textAlign = 'center';
  V.pops.forEach(o => { g.globalAlpha = Math.min(1, o.t * 2.5); g.font = `800 ${o.cr ? 15 : 11}px system-ui,sans-serif`; g.lineWidth = 3; g.strokeStyle = 'rgba(0,0,0,.8)'; const tx = (o.cr ? '!' : '') + fmtBig(o.v); g.strokeText(tx, o.x, o.y); g.fillStyle = o.cr ? '#fde047' : '#fff'; g.fillText(tx, o.x, o.y); }); g.globalAlpha = 1;
  /* unité glissée sous le doigt */
  if (BSN.drag && BSN.down >= 0) { const u = st.sides[0].grid[BSN.down]; if (u) { g.globalAlpha = 0.85; bsnUnit(g, u, BSN.drag.x, BSN.drag.y - 10, cell / 2 - 4, false); g.globalAlpha = 1; } }
  /* compte à rebours entre les vagues */
  const midY = (BSN.L.gy[1] + cell * Bastion.ROWS + BSN.L.gy[0]) / 2;
  if (st.nextWave > 0 && st.spawnLeft <= 0 && st.foes.length === 0 && !V.banner) {
    g.fillStyle = 'rgba(255,255,255,.75)'; g.font = '700 14px system-ui,sans-serif';
    g.fillText(((st.wave + 1) % 10 === 0 ? T('Boss dans ', 'Boss in ') : T('Vague suivante dans ', 'Next wave in ')) + Math.ceil(st.nextWave), W / 2, midY + 5);
  }
  /* bannière de vague */
  if (V.banner) {
    const k = V.banner.t, a = Math.min(1, k * 2, (1.6 - k) * 4), sc = 1 + 0.2 * Math.max(0, k - 1.3);
    g.save(); g.globalAlpha = a; g.translate(W / 2, midY); g.scale(sc, sc);
    const bw = W * 0.36, bo = V.banner.boss, c1 = bo ? '#7f1d1d' : '#2e1065', c2 = bo ? '#450a0a' : '#1e1b4b', gold = bo ? '#fca5a5' : '#e9d5ff';
    /* bannière de tissu : pointes en queue d'aronde, bord doré, lueur */
    const flag = () => { g.beginPath(); g.moveTo(-bw - 22, -24); g.lineTo(bw + 22, -24); g.lineTo(bw + 6, 0); g.lineTo(bw + 22, 24); g.lineTo(-bw - 22, 24); g.lineTo(-bw - 6, 0); g.closePath(); };
    g.save(); g.shadowColor = bo ? '#ef4444' : '#8b5cf6'; g.shadowBlur = 26; flag(); const fg = g.createLinearGradient(0, -24, 0, 24); fg.addColorStop(0, c1); fg.addColorStop(1, c2); g.fillStyle = fg; g.fill(); g.restore();
    flag(); g.strokeStyle = '#d4a845'; g.lineWidth = 2; g.stroke();
    g.strokeStyle = 'rgba(212,168,69,.45)'; g.lineWidth = 1; g.beginPath(); g.moveTo(-bw, -18); g.lineTo(bw, -18); g.moveTo(-bw, 18); g.lineTo(bw, 18); g.stroke();
    [-1, 1].forEach(sd => { g.save(); g.translate(sd * (bw - 14), 0); g.rotate(Math.PI / 4); g.fillStyle = '#d4a845'; g.fillRect(-4, -4, 8, 8); g.restore(); });
    const sweep = ((1.6 - k) / 1.6) * (bw * 2 + 80) - bw - 40; g.save(); flag(); g.clip(); const sg = g.createLinearGradient(sweep - 30, 0, sweep + 30, 0); sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(.5, 'rgba(255,255,255,.22)'); sg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = sg; g.fillRect(-bw - 30, -30, bw * 2 + 60, 60); g.restore();
    if (V.banner.rune) { const ri = bsnImg(bsnRuneSrc(V.banner.rune)); if (ri && ri.complete && ri.naturalWidth) { g.save(); g.shadowColor = '#d4a845'; g.shadowBlur = 16; g.drawImage(ri, -26, -86, 52, 52); g.restore(); } }
    g.font = `900 ${bo ? 26 : 21}px Georgia,'Times New Roman',serif`; g.textAlign = 'center'; g.lineWidth = 4; g.strokeStyle = 'rgba(0,0,0,.6)'; g.strokeText(V.banner.txt.toUpperCase(), 0, 9);
    const tg = g.createLinearGradient(0, -12, 0, 12); tg.addColorStop(0, '#fff'); tg.addColorStop(1, gold); g.fillStyle = tg; g.fillText(V.banner.txt.toUpperCase(), 0, 9); g.restore();
  }
  if (V.flash > 0) { g.fillStyle = `rgba(239,68,68,${V.flash * 0.35})`; g.fillRect(0, 0, W, H); }
}
/* Décors dessinés par l'appli : brume, runes du chemin, torches, braises (remplacés plus tard par les images du propriétaire si elles arrivent) */
function bsnDecor(g, now, front) {
  const {W, H, lane, m} = BSN.L, V = bsnVfx();
  if (!V.embers) V.embers = Array.from({length: 26}, () => ({x: Math.random() * W, y: Math.random() * H, s: 0.6 + Math.random() * 1.6, v: 8 + Math.random() * 18, ph: Math.random() * 6}));
  if (!front) {
    /* brume lente */
    g.save(); g.globalAlpha = 0.18;
    for (let k = 0; k < 4; k++) { const x = ((now * (6 + k * 3) + k * W * 0.4) % (W * 1.6)) - W * 0.3, y = H * (0.2 + k * 0.2); const fg = g.createRadialGradient(x, y, 0, x, y, W * 0.45); fg.addColorStop(0, 'rgba(180,170,210,.55)'); fg.addColorStop(1, 'rgba(180,170,210,0)'); g.fillStyle = fg; g.fillRect(x - W * 0.45, y - W * 0.45, W * 0.9, W * 0.9); }
    g.restore();
    /* runes gravées sur le chemin */
    const tot = 2 * (H - 4 - m) + (W - 2 * m), step = 64, n = Math.floor(tot / step);
    g.save(); g.strokeStyle = '#a78bfa'; g.lineWidth = 1.4;
    for (let k = 1; k < n; k++) { const p = (k * step) / tot, [x, y] = bsnPath(p), a = 0.15 + 0.25 * (0.5 + 0.5 * Math.sin(now * 1.6 - k * 0.7)); g.globalAlpha = a; const r = lane * 0.16;
      g.beginPath(); switch (k % 4) { case 0: g.moveTo(x, y - r); g.lineTo(x, y + r); g.moveTo(x, y - r * 0.3); g.lineTo(x + r * 0.7, y - r); break; case 1: g.moveTo(x - r * 0.6, y + r); g.lineTo(x, y - r); g.lineTo(x + r * 0.6, y + r); break; case 2: g.moveTo(x - r * 0.6, y - r); g.lineTo(x + r * 0.6, y + r); g.moveTo(x + r * 0.6, y - r); g.lineTo(x - r * 0.6, y + r); break; default: g.moveTo(x, y - r); g.lineTo(x + r * 0.7, y); g.lineTo(x, y + r); g.lineTo(x - r * 0.7, y); g.closePath(); }
      g.stroke(); }
    g.restore();
    return;
  }
  /* torches aux coins et le long du chemin */
  const T0 = [[m, m], [W - m, m], [m, H * 0.55], [W - m, H * 0.55], [W / 2, m]];
  T0.forEach(([x0, y0], k) => {
    const ox = x0 < W / 2 - 1 ? -lane * 0.62 : x0 > W / 2 + 1 ? lane * 0.62 : 0, oy = k === 4 || y0 === m ? -lane * 0.55 : 0, x = Math.max(6, Math.min(W - 6, x0 + ox)), y = Math.max(10, y0 + oy);
    const fl = 0.75 + 0.25 * Math.sin(now * 13 + k * 3) * Math.sin(now * 7.3 + k);
    g.save(); g.globalCompositeOperation = 'lighter';
    const lg = g.createRadialGradient(x, y, 0, x, y, lane * 1.6 * fl); lg.addColorStop(0, 'rgba(255,170,80,.35)'); lg.addColorStop(1, 'rgba(255,120,40,0)'); g.fillStyle = lg; g.fillRect(x - lane * 2, y - lane * 2, lane * 4, lane * 4);
    g.restore();
    g.fillStyle = '#3f3a44'; g.fillRect(x - 1.5, y + 2, 3, 9); g.fillStyle = '#57505e'; g.fillRect(x - 4, y, 8, 3);
    const fg = g.createRadialGradient(x, y - 3, 0, x, y - 3, 7 * fl); fg.addColorStop(0, '#fff7d6'); fg.addColorStop(0.4, '#ffb347'); fg.addColorStop(1, 'rgba(255,80,20,0)');
    g.fillStyle = fg; g.beginPath(); g.ellipse(x, y - 4, 4 * fl, 7 * fl, 0, 0, Math.PI * 2); g.fill();
  });
  /* braises qui montent */
  g.save(); g.globalCompositeOperation = 'lighter';
  V.embers.forEach(e => { e.y -= e.v * (BSN.paused ? 0 : 1 / 60); e.x += Math.sin(now * 1.3 + e.ph) * 0.3; if (e.y < -6) { e.y = H + 6; e.x = Math.random() * W; }
    g.globalAlpha = 0.35 + 0.35 * Math.sin(now * 3 + e.ph); g.fillStyle = '#ffb066'; g.beginPath(); g.arc(e.x, e.y, e.s, 0, Math.PI * 2); g.fill(); });
  g.restore(); g.globalAlpha = 1;
}
function bsnUnit(g, u, cx, cy, r, dim) {
  const col = BSN_COL[u.k], im = bsnImg(bsnArt(u.k));
  if (u.rk >= 3) { const t = performance.now() / 1000, n = u.rk >= 6 ? 2 : 1; g.save(); g.globalCompositeOperation = 'lighter'; for (let j = 0; j < n; j++) { g.strokeStyle = u.rk >= 7 ? '#fde68a' : col; g.globalAlpha = 0.55; g.lineWidth = 1.5; g.setLineDash([4, 5]); g.lineDashOffset = (j ? 1 : -1) * t * 20; g.beginPath(); g.arc(cx, cy, r + 4 + j * 4, 0, Math.PI * 2); g.stroke(); } g.setLineDash([]); g.restore(); }
  g.save(); g.shadowColor = col; g.shadowBlur = u.rk >= 4 ? 10 + u.rk * 2 : 0;
  g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fillStyle = '#16141d'; g.fill(); g.restore();
  g.save(); g.beginPath(); g.arc(cx, cy, r - 1, 0, Math.PI * 2); g.clip();
  if (im && im.complete && im.naturalWidth) g.drawImage(im, cx - r, cy - r * 0.92, 2 * r, 2 * r);
  else { g.fillStyle = col; g.fillRect(cx - r, cy - r, 2 * r, 2 * r); }
  const sh = g.createLinearGradient(0, cy, 0, cy + r); sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,.55)'); g.fillStyle = sh; g.fillRect(cx - r, cy, 2 * r, r);
  if (dim) { g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(cx - r, cy - r, 2 * r, 2 * r); }
  g.restore();
  g.strokeStyle = col; g.lineWidth = 2.5; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke();
  /* rang : écusson en chiffres romains */
  const bx = cx + r * 0.62, by = cy + r * 0.62, bs = Math.max(9, r * 0.42);
  g.fillStyle = col; g.beginPath(); g.moveTo(bx - bs, by - bs * 0.8); g.lineTo(bx + bs, by - bs * 0.8); g.lineTo(bx + bs, by + bs * 0.3); g.lineTo(bx, by + bs); g.lineTo(bx - bs, by + bs * 0.3); g.closePath(); g.fill();
  g.strokeStyle = 'rgba(0,0,0,.6)'; g.lineWidth = 1; g.stroke();
  g.fillStyle = '#0b0b10'; g.font = `800 ${Math.max(8, bs * 0.95)}px Georgia,serif`; g.textAlign = 'center'; g.fillText(BSN_ROM[u.rk] || u.rk, bx, by + bs * 0.32);
}
function bsnRound(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function bsnPause() {
  if (!BSN || !BSN.st || BSN.st.over || $('#bsnp')) return;
  BSN.paused = true;
  const box = document.createElement('div'); box.className = 'bsn-end'; box.id = 'bsnp';
  box.innerHTML = `<div class="bsn-endc"><h2 style="margin:0 0 6px">${T('Pause', 'Pause')}</h2><p class="small muted" style="margin:0 0 12px">${T('Vague', 'Wave')} ${BSN.st.wave} · ${fmtBig(BSN.st.dmg)} ${T('dégâts', 'damage')}</p>
    <button class="btn primary block" data-act="bsn-resume">${ic('play', 16)} ${T('Reprendre', 'Resume')}</button>
    <button class="btn block" data-act="bsn-quit" style="margin-top:8px">${T('Abandonner', 'Give up')}</button></div>`;
  $('#bastion').appendChild(box);
}
function bsnResume() { const p = $('#bsnp'); if (p) p.remove(); if (BSN) { BSN.paused = false; BSN.last = performance.now(); } }
function bsnEnd() {
  const st = BSN.st, best = bsnBest(), rec = st.wave > best.w || (st.wave === best.w && st.dmg > best.d);
  if (rec) bsnLs(BSN_BEST_KEY, JSON.stringify({w: st.wave, d: Math.round(st.dmg)}));
  cancelAnimationFrame(BSN.raf);
  const el = $('#bastion'); if (!el) return;
  const box = document.createElement('div'); box.className = 'bsn-end';
  box.innerHTML = `<div class="bsn-endc"><h2 style="margin:0 0 6px">${rec ? T('Nouveau record', 'New record') : T('Le bastion est tombé', 'The bastion has fallen')}</h2>
    <p style="margin:0">${T('Vague', 'Wave')} <b>${st.wave}</b> · ${st.kills} ${T('ennemis vaincus', 'enemies defeated')}</p>
    <p style="margin:6px 0 2px">${T('Dégâts envoyés au boss de guilde', 'Damage sent to the guild boss')} : <b>${fmtBig(st.dmg)}</b></p>
    ${Object.keys(st.runes || {}).length ? `<div class="bsn-er">${Object.keys(st.runes).map(k => `<img src="${bsnRuneSrc(k)}" alt="${esc(BSN_RUNE[k]()[0])}" title="${esc(BSN_RUNE[k]()[0])}">`).join('')}</div>` : ''}
    <p class="small muted" style="margin:0 0 14px">${T('Mode test : rien n\'est envoyé à ta guilde.', 'Test mode: nothing is sent to your guild.')}</p>
    <button class="btn primary block" data-act="bsn-again">${T('Rejouer', 'Play again')}</button>
    <button class="btn block" data-act="bsn-deck" style="margin-top:8px">${T('Changer de deck', 'Change deck')}</button>
    <button class="btn block ghost" data-act="bsn-quit" style="margin-top:8px">${T('Quitter', 'Quit')}</button></div>`;
  el.appendChild(box);
}
function bastionClose() {
  if (BSN) cancelAnimationFrame(BSN.raf);
  window.removeEventListener('resize', bsnFit);
  const el = $('#bastion'); if (el) el.remove();
  document.body.classList.remove('bsn-on');
  BSN = null;
}
function bsnAct(a, b) {
  switch (a) {
    case 'bsn-pick': bsnPick(b.dataset.k); return true;
    case 'bsn-go': bsnGo(); return true;
    case 'bsn-sum': bsnSum(); return true;
    case 'bsn-upg': bsnUpg(b.dataset.k); return true;
    case 'bsn-pause': bsnPause(); return true;
    case 'bsn-resume': bsnResume(); return true;
    case 'bsn-rune': bsnRune(b.dataset.k); return true;
    case 'bsn-again': { const p = BSN && BSN.pick; if (BSN) cancelAnimationFrame(BSN.raf); const e = $('.bsn-end'); if (e) e.remove(); if (BSN) { BSN.pick = p; bsnGo(); } return true; }
    case 'bsn-deck': { if (BSN) { cancelAnimationFrame(BSN.raf); BSN.st = null; window.removeEventListener('resize', bsnFit); } bsnPickDraw(); return true; }
    case 'bsn-quit': bastionClose(); return true;
  }
  return false;
}
