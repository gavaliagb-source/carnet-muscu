/* Runelift, Bastion des Runes (mode test, 2026-12-23) : défense coopérative de la guilde, sans écran (écran : src/js/raid/bastion.js).
   Deux plateaux de 5 × 3 cases (le tien en bas, celui d'un allié de guilde en haut) défendent le même chemin en U.
   On invoque une classe au hasard de son deck de 5 avec de l'énergie ; deux unités de la même classe et du même rang fusionnent
   en une classe au hasard du deck, un rang plus haut ; on renforce une classe pour toute la partie avec de l'énergie.
   Les vagues grossissent sans fin, un boss toutes les 10 vagues ; 3 vies partagées, un boss qui passe = défaite.
   Hasard fixé par une graine (même partie = même suite) : rejouable et testable (tests/bastion-core.test.js). */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Bastion = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const COLS = 5, ROWS = 3, SLOTS = COLS * ROWS, RK_MAX = 7, LV_MAX = 5;
  const LV_COST = [100, 200, 400, 700];
  /* d : dégâts, i : secondes entre deux coups ; effets lus par step() */
  const CLS = {
    g: {d: 34, i: 1.6},                 /* Guerrier : gros coup lent */
    r: {d: 9, i: 0.45, multi: 2},       /* Rôdeur : rafale sur les 2 premiers */
    m: {d: 14, i: 0.8, crit: 0.2},      /* Moine : coups critiques */
    s: {d: 5, i: 1.0, aura: 0.1},       /* Soigneur : accélère ses voisins */
    gm: {d: 16, i: 1.0, stun: 0.1},     /* Templier : étourdit */
    gs: {d: 18, i: 1.1, boss: 3},       /* Paladin : triple contre les boss et les élites */
    gr: {d: 20, i: 1.3, splash: 0.5},   /* Lame du Col : touche aussi ceux d'à côté */
    mr: {d: 6, i: 0.9, poison: 4},      /* Ombre : poison */
    rs: {d: 8, i: 0.9, slow: 0.2},      /* Druide : ralentit */
    ms: {d: 7, i: 1.0, mana: 5}         /* Sage : donne de l'énergie */
  };
  const KEYS = Object.keys(CLS);
  /* Runes : après chaque vague 5, 10, 15… nettoyée, la guilde choisit 1 rune parmi 3, valable pour toute la partie et les deux plateaux.
     Image : assets/arena/rune_<clé>.webp ; textes dans src/js/raid/bastion.js (BSN_RUNE). */
  const RUNES = ['tranchant', 'tempete', 'perce', 'colere', 'toxine', 'sablier', 'echo', 'moisson', 'fertile', 'maitre', 'phenix', 'egide'];
  const LIVES_MAX = 5;
  const DECK_DEF = ['g', 'r', 'm', 'gr', 'ms'];

  function rng(seed) { let a = (seed >>> 0) || 1; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const okDeck = d => Array.isArray(d) && d.length === 5 && new Set(d).size === 5 && d.every(k => CLS[k]);

  function side(deck, ai) { return {deck: okDeck(deck) ? deck.slice() : DECK_DEF.slice(), ai: !!ai, energy: 100, spawns: 0, lv: {}, grid: Array(SLOTS).fill(null), aiT: 0, manaT: 0, cm: 1, um: 1}; }
  function start(o = {}) {
    return {seed: o.seed || 1, R: rng(o.seed || 1), t: 0, wave: 0, lives: 3, over: false, dmg: 0, kills: 0, nid: 1,
      sides: [side(o.deck, false), side(o.ally, true)], foes: [], fx: [], spawnLeft: 0, spawnT: 0, nextWave: 2, runes: {}, offer: null, offerAt: 0, shield: 0};
  }
  const cost = s => Math.round((10 + 10 * s.spawns) * (s.cm || 1));
  const has = (st, k) => !!(st.runes && st.runes[k]);
  function offerRunes(st) {
    const pool = RUNES.filter(k => k === 'phenix' ? st.lives < LIVES_MAX : k === 'egide' || !has(st, k));
    for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(st.R() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
    return pool.slice(0, 3);
  }
  function pickRune(st, k) {
    if (!st.offer || !st.offer.includes(k)) return false;
    st.runes[k] = (st.runes[k] || 0) + 1; st.offer = null;
    if (k === 'phenix') st.lives = Math.min(LIVES_MAX, st.lives + 1);
    if (k === 'egide') st.shield += 2;
    if (k === 'fertile') st.sides.forEach(s => { s.cm = 0.75; });
    if (k === 'maitre') st.sides.forEach(s => { s.um = 0.7; });
    return true;
  }
  const killE = (st, f) => Math.round((f.boss ? 80 : f.elite ? 20 : 4) * (has(st, 'moisson') ? 1.6 : 1));
  const lvOf = (s, k) => s.lv[k] || 1;
  const lvCost = (s, k) => lvOf(s, k) >= LV_MAX ? null : Math.round(LV_COST[lvOf(s, k) - 1] * (s.um || 1));
  const free = s => s.grid.map((u, i) => u ? -1 : i).filter(i => i >= 0);

  function spawn(st, si) {
    const s = st.sides[si], f = free(s), c = cost(s);
    if (st.over || !f.length || s.energy < c) return -1;
    s.energy -= c; s.spawns++;
    const at = f[Math.floor(st.R() * f.length)];
    s.grid[at] = {k: s.deck[Math.floor(st.R() * 5)], rk: 1, cd: 0.3};
    return at;
  }
  const canMerge = (s, a, b) => a !== b && s.grid[a] && s.grid[b] && s.grid[a].k === s.grid[b].k && s.grid[a].rk === s.grid[b].rk && s.grid[a].rk < RK_MAX;
  function merge(st, si, a, b) {
    const s = st.sides[si];
    if (st.over || !canMerge(s, a, b)) return false;
    const rk = s.grid[b].rk + 1;
    s.grid[a] = null; s.grid[b] = {k: s.deck[Math.floor(st.R() * 5)], rk, cd: 0.3};
    return true;
  }
  function upgrade(st, si, k) {
    const s = st.sides[si], c = lvCost(s, k);
    if (st.over || c == null || !s.deck.includes(k) || s.energy < c) return false;
    s.energy -= c; s.lv[k] = lvOf(s, k) + 1; return true;
  }

  /* Vagues : PV +12 % par vague, élites toutes les 5, boss toutes les 10 */
  const hpOf = w => Math.round(40 * Math.pow(1.12, w - 1));
  function newWave(st) {
    st.wave++;
    const w = st.wave;
    if (w % 10 === 0) { st.spawnLeft = 4; st.bossNext = true; } else st.spawnLeft = Math.min(20, 6 + Math.floor(w * 0.8));
    st.spawnT = 0; st.nextWave = 6 + st.spawnLeft * 0.9;
  }
  function spawnFoe(st) {
    const w = st.wave, boss = st.bossNext, elite = !boss && w % 5 === 0 && st.spawnLeft === 1;
    st.bossNext = false;
    const hp = hpOf(w) * (boss ? 45 : elite ? 5 : 1);
    st.foes.push({id: st.nid++, hp, max: hp, p: 0, spd: (boss ? 0.028 : 0.055) * Math.min(1.6, 1 + w * 0.012), boss, elite, slowT: 0, slow: 0, stunT: 0, poison: 0, img: Math.floor(st.R() * 1000)});
  }

  function hit(st, si, f, dmg) {
    if (f.hp <= 0) return;
    const d = Math.min(f.hp, dmg);
    f.hp -= dmg; st.dmg += d;
    if (f.hp <= 0) { st.kills++; st.sides[si].energy += killE(st, f); }
  }
  function speedMul(s, i) {
    let m = 1;
    const c = i % COLS, r = Math.floor(i / COLS);
    [[c - 1, r], [c + 1, r], [c, r - 1], [c, r + 1]].forEach(([x, y]) => {
      if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return;
      const u = s.grid[y * COLS + x];
      if (u && u.k === 's') m += CLS.s.aura * (1 + 0.5 * (u.rk - 1));
    });
    return m;
  }
  function attack(st, si, i, u, order) {
    const s = st.sides[si], C = CLS[u.k], lvM = 1 + 0.45 * (lvOf(s, u.k) - 1), rkM = 1 + 0.25 * (u.rk - 1);
    const n = C.multi ? Math.min(order.length, C.multi) : 1;
    for (let j = 0; j < n; j++) {
      const f = order[j];
      let d = C.d * lvM * rkM * (has(st, 'tranchant') ? 1.25 : 1), cr = false;
      const cc = (C.crit ? C.crit + 0.05 * (u.rk - 1) : 0) + (has(st, 'perce') ? 0.12 : 0);
      if (cc && st.R() < cc) { d *= 2.5; cr = true; }
      if (C.boss && (f.boss || f.elite)) d *= C.boss;
      if (has(st, 'colere') && (f.boss || f.elite)) d *= 1.6;
      hit(st, si, f, d);
      if (has(st, 'echo') && st.R() < 0.15) hit(st, si, f, d);
      if (has(st, 'toxine')) f.poison = Math.max(f.poison, 2 * u.rk * lvM);
      if (C.splash) st.foes.forEach(g => { if (g !== f && Math.abs(g.p - f.p) < 0.04) hit(st, si, g, d * C.splash); });
      if (C.stun && st.R() < C.stun + 0.03 * (u.rk - 1)) f.stunT = f.boss ? 0.2 : 0.6;
      if (C.slow) { f.slow = Math.max(f.slow, Math.min(0.6, C.slow + 0.05 * (u.rk - 1))); f.slowT = 2; }
      if (C.poison) f.poison = Math.max(f.poison, C.poison * lvM * u.rk);
      st.fx.push({si, i, id: f.id, t: 0.12, d: Math.round(d), cr, k: u.k}); /* pour l'écran : tir, chiffre de dégâts */
    }
    return C.i / (1 + 0.15 * (u.rk - 1)) / (has(st, 'tempete') ? 1.2 : 1);
  }

  /* Petite intelligence de l'allié : fusionner d'abord, puis invoquer, puis renforcer */
  function aiAct(st, si) {
    const s = st.sides[si];
    for (let rk = 1; rk < RK_MAX; rk++) {
      const idx = s.grid.map((u, i) => u && u.rk === rk ? i : -1).filter(i => i >= 0);
      for (const a of idx) for (const b of idx) if (canMerge(s, a, b)) { merge(st, si, a, b); return; }
    }
    if (free(s).length && s.energy >= cost(s)) { spawn(st, si); return; }
    const k = s.deck.slice().sort((a, b) => lvOf(s, a) - lvOf(s, b))[0], c = lvCost(s, k);
    if (c != null && s.energy >= c + 40) upgrade(st, si, k);
  }

  function step(st, dt) {
    if (st.over || st.offer) return st;
    if (st.wave && st.wave % 5 === 0 && st.offerAt !== st.wave && st.spawnLeft <= 0 && !st.foes.length) {
      st.offerAt = st.wave; st.offer = offerRunes(st);
      if (!st.offer.length) st.offer = null;
      else if (st.sides.every(s => s.ai)) pickRune(st, st.offer[0]); /* simulation sans joueur */
      if (st.offer) return st;
    }
    st.t += dt;
    st.nextWave -= dt;
    if (st.nextWave <= 0 && st.spawnLeft <= 0) newWave(st);
    if (st.spawnLeft > 0) { st.spawnT -= dt; if (st.spawnT <= 0) { spawnFoe(st); st.spawnLeft--; st.spawnT = 0.9; } }
    st.foes.forEach(f => {
      if (f.poison) { const d = Math.min(f.hp, f.poison * dt); f.hp -= f.poison * dt; st.dmg += d; if (f.hp <= 0) { st.kills++; st.sides[0].energy += killE(st, f); } }
      if (f.stunT > 0) { f.stunT -= dt; return; }
      if (f.slowT > 0) f.slowT -= dt; else f.slow = 0;
      f.p += f.spd * (1 - f.slow) * (has(st, 'sablier') ? 0.88 : 1) * dt;
      if (f.p >= 1 && f.hp > 0) { if (!f.boss && st.shield > 0) { st.shield--; f.blocked = true; } else st.lives -= f.boss ? 99 : f.elite ? 2 : 1; f.hp = 0; f.leak = true; }
    });
    st.foes = st.foes.filter(f => f.hp > 0);
    if (st.lives <= 0) { st.lives = 0; st.over = true; return st; }
    const order = st.foes.slice().sort((a, b) => b.p - a.p);
    st.sides.forEach((s, si) => {
      s.grid.forEach((u, i) => {
        if (!u) return;
        if (u.k === 'ms') { u.mt = (u.mt || 0) + dt; if (u.mt >= 6) { u.mt = 0; s.energy += CLS.ms.mana * u.rk; } }
        u.cd -= dt * speedMul(s, i);
        if (u.cd <= 0 && order.length) { const live = order.filter(f => f.hp > 0); if (live.length) u.cd = attack(st, si, i, u, live); }
      });
      if (s.ai) { s.aiT -= dt; if (s.aiT <= 0) { s.aiT = 0.8; aiAct(st, si); } }
    });
    st.foes = st.foes.filter(f => f.hp > 0);
    st.fx = st.fx.filter(x => (x.t -= dt) > 0);
    return st;
  }

  /* Dégâts envoyés au boss de guilde : le total de la partie (mode test : rien n'est envoyé) */
  const score = st => Math.round(st.dmg);

  return {COLS, ROWS, SLOTS, RK_MAX, LV_MAX, CLS, KEYS, RUNES, LIVES_MAX, pickRune, DECK_DEF, start, step, spawn, merge, canMerge, upgrade, cost, lvOf, lvCost, aiAct, hpOf, score, okDeck};
});
