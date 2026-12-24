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
  BSN.sel = -1; BSN.paused = false; BSN.foeImg = {};
  const el = $('#bastion');
  el.innerHTML = `<div class="bsn-top"><span class="bsn-hud" id="bsn-hud"></span><button class="bsn-x" data-act="bsn-pause" aria-label="${T('Pause', 'Pause')}">${ic('pause', 20)}</button></div>
    <div class="bsn-cv"><canvas id="bsn-c"></canvas></div>
    <div class="bsn-bar"><div class="bsn-up" id="bsn-up"></div><button class="bsn-sum" data-act="bsn-sum" id="bsn-sum"></button></div>`;
  const cv = $('#bsn-c');
  cv.addEventListener('pointerdown', bsnDown); cv.addEventListener('pointerup', bsnUp);
  bsnFit(); window.addEventListener('resize', bsnFit);
  BSN.last = performance.now(); bsnHud(true);
  BSN.raf = requestAnimationFrame(bsnLoop);
}
function bsnFit() {
  const cv = $('#bsn-c'); if (!cv || !BSN) return;
  const box = cv.parentElement.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
  const W = Math.floor(box.width), H = Math.floor(box.height);
  cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px';
  const L = Math.max(26, Math.min(48, W * 0.1)), m = L * 0.6 + 2;
  const ix0 = m + L * 0.7, ix1 = W - m - L * 0.7, iy0 = m + L * 0.7, iy1 = H - 6, gap = 10;
  const half = (iy1 - iy0 - gap) / 2, cell = Math.floor(Math.min((ix1 - ix0) / Bastion.COLS, half / Bastion.ROWS));
  const gw = cell * Bastion.COLS, gh = cell * Bastion.ROWS, gx = (ix0 + ix1 - gw) / 2;
  BSN.L = {W, H, dpr, lane: L, m, cell, gx, gy: [iy0 + (half - gh) / 2 + half + gap, iy0 + (half - gh) / 2]};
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
function bsnDown(e) { if (!BSN || !BSN.st || BSN.st.over || BSN.paused) return; BSN.down = bsnHit(...bsnXY(e)); }
function bsnUp(e) {
  if (!BSN || !BSN.st || BSN.st.over || BSN.paused) return;
  const st = BSN.st, s = st.sides[0], up = bsnHit(...bsnXY(e)), dn = BSN.down;
  BSN.down = -1;
  if (dn >= 0 && up >= 0 && dn !== up && Bastion.canMerge(s, dn, up)) { Bastion.merge(st, 0, dn, up); BSN.sel = -1; bsnSfx('merge'); bsnHud(true); return; }
  if (up < 0) { BSN.sel = -1; return; }
  if (BSN.sel >= 0 && BSN.sel !== up && Bastion.canMerge(s, BSN.sel, up)) { Bastion.merge(st, 0, BSN.sel, up); BSN.sel = -1; bsnSfx('merge'); bsnHud(true); return; }
  BSN.sel = s.grid[up] && BSN.sel !== up ? up : -1;
}
function bsnSfx(k) { try { if (typeof sfx === 'function') sfx(k === 'merge' ? 'ok' : 'tap'); } catch (e) {} }
function bsnSum() { if (!BSN || !BSN.st || BSN.st.over || BSN.paused) return; if (Bastion.spawn(BSN.st, 0) >= 0) bsnSfx('sum'); bsnHud(true); }
function bsnUpg(k) { if (!BSN || !BSN.st || BSN.paused) return; if (Bastion.upgrade(BSN.st, 0, k)) bsnSfx('up'); bsnHud(true); }
function bsnHud(full) {
  const st = BSN && BSN.st; if (!st) return;
  const s = st.sides[0], hud = $('#bsn-hud'), sum = $('#bsn-sum'), up = $('#bsn-up');
  if (hud) hud.innerHTML = `<span>${T('Vague', 'Wave')} <b>${st.wave}</b></span><span class="bsn-lv">${ic('heart', 14)} <b>${st.lives}</b></span><span>${ic('sword', 14)} <b>${fmtBig(st.dmg)}</b></span>`;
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
  bsnDraw(); bsnHud(false);
  if (BSN.st.over) { bsnEnd(); return; }
  BSN.raf = requestAnimationFrame(bsnLoop);
}
function bsnFoeSrc(f) {
  const list = f.boss ? BSN_BOSSES : f.elite ? BSN_ELITES : BSN_FOES, n = list[f.img % list.length];
  return `assets/dungeon/${n}_c.webp`;
}
function bsnDraw() {
  const cv = $('#bsn-c'); if (!cv || !BSN.L) return;
  const g = cv.getContext('2d'), {W, H, dpr, lane, m, cell} = BSN.L, st = BSN.st;
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
  /* chemin */
  g.lineJoin = 'round'; g.lineCap = 'round';
  g.strokeStyle = 'rgba(255,255,255,.07)'; g.lineWidth = lane;
  g.beginPath(); g.moveTo(m, H + 2); g.lineTo(m, m); g.lineTo(W - m, m); g.lineTo(W - m, H + 2); g.stroke();
  g.strokeStyle = 'rgba(255,255,255,.05)'; g.lineWidth = 1; g.setLineDash([4, 6]);
  g.beginPath(); g.moveTo(m, H); g.lineTo(m, m); g.lineTo(W - m, m); g.lineTo(W - m, H); g.stroke(); g.setLineDash([]);
  /* plateaux */
  [1, 0].forEach(si => {
    const s = st.sides[si];
    for (let i = 0; i < Bastion.SLOTS; i++) {
      const [x, y] = bsnCell(si, i), u = s.grid[i], pad = 3;
      const sel = si === 0 && BSN.sel === i, tgt = si === 0 && BSN.sel >= 0 && BSN.sel !== i && Bastion.canMerge(s, BSN.sel, i);
      g.fillStyle = si === 0 ? 'rgba(255,255,255,.06)' : 'rgba(255,255,255,.03)';
      bsnRound(g, x + pad, y + pad, cell - 2 * pad, cell - 2 * pad, 8); g.fill();
      if (sel || tgt) { g.strokeStyle = sel ? '#fff' : 'rgba(255,255,255,.55)'; g.lineWidth = sel ? 2.5 : 1.5; g.stroke(); }
      if (!u) continue;
      const cx = x + cell / 2, cy = y + cell / 2, r = cell / 2 - 7, col = BSN_COL[u.k];
      const im = bsnImg(bsnArt(u.k));
      g.save(); g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.closePath();
      g.fillStyle = '#1c1c24'; g.fill();
      if (im && im.complete && im.naturalWidth) { g.clip(); g.drawImage(im, cx - r, cy - r, 2 * r, 2 * r); }
      g.restore();
      g.strokeStyle = col; g.lineWidth = 2.5; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.stroke();
      /* rang : petites runes en bas */
      const n = u.rk, dw = Math.min(6, (2 * r) / (n + 1));
      for (let j = 0; j < n; j++) { g.fillStyle = col; g.beginPath(); g.arc(cx - (n - 1) * dw / 2 + j * dw, cy + r - 1, dw * 0.38, 0, Math.PI * 2); g.fill(); }
      if (si === 1) { g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill(); }
    }
  });
  g.fillStyle = 'rgba(255,255,255,.35)'; g.font = '600 10px system-ui,sans-serif'; g.textAlign = 'center';
  g.fillText(T('Allié', 'Ally'), W / 2, BSN.L.gy[1] - 3); g.fillText(T('Toi', 'You'), W / 2, BSN.L.gy[0] - 3);
  /* tirs */
  st.fx.forEach(x => {
    const f = st.foes.find(o => o.id === x.id); if (!f) return;
    const [cx, cy] = bsnCell(x.si, x.i), [fx, fy] = bsnPath(f.p), u = st.sides[x.si].grid[x.i];
    g.strokeStyle = u ? BSN_COL[u.k] : '#fff'; g.globalAlpha = Math.min(1, x.t * 8); g.lineWidth = 2;
    g.beginPath(); g.moveTo(cx + cell / 2, cy + cell / 2); g.lineTo(fx, fy); g.stroke(); g.globalAlpha = 1;
  });
  /* ennemis */
  st.foes.forEach(f => {
    const [x, y] = bsnPath(f.p), s = lane * (f.boss ? 1.5 : f.elite ? 1.1 : 0.8), im = bsnImg(bsnFoeSrc(f));
    if (im && im.complete && im.naturalWidth) g.drawImage(im, x - s / 2, y - s / 2, s, s);
    else { g.fillStyle = f.boss ? '#ef4444' : '#a1a1aa'; g.beginPath(); g.arc(x, y, s / 3, 0, Math.PI * 2); g.fill(); }
    if (f.stunT > 0 || f.slow > 0) { g.strokeStyle = f.stunT > 0 ? '#fde047' : '#34d399'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, s / 2.2, 0, Math.PI * 2); g.stroke(); }
    const bw = s * 0.9, pr = Math.max(0, f.hp / f.max);
    g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(x - bw / 2, y - s / 2 - 6, bw, 4);
    g.fillStyle = f.boss ? '#ef4444' : f.poison ? '#a3e635' : '#f8fafc'; g.fillRect(x - bw / 2, y - s / 2 - 6, bw * pr, 4);
  });
  if (st.nextWave > 0 && st.spawnLeft <= 0 && st.foes.length === 0) {
    g.fillStyle = 'rgba(255,255,255,.7)'; g.font = '700 15px system-ui,sans-serif';
    g.fillText(((st.wave + 1) % 10 === 0 ? T('Boss dans ', 'Boss in ') : T('Vague suivante dans ', 'Next wave in ')) + Math.ceil(st.nextWave), W / 2, (BSN.L.gy[1] + BSN.L.gy[0] + cell * Bastion.ROWS) / 2 + 4);
  }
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
    case 'bsn-again': { const p = BSN && BSN.pick; if (BSN) cancelAnimationFrame(BSN.raf); const e = $('.bsn-end'); if (e) e.remove(); if (BSN) { BSN.pick = p; bsnGo(); } return true; }
    case 'bsn-deck': { if (BSN) { cancelAnimationFrame(BSN.raf); BSN.st = null; window.removeEventListener('resize', bsnFit); } bsnPickDraw(); return true; }
    case 'bsn-quit': bastionClose(); return true;
  }
  return false;
}
