/* Runelift, la Garde du Refuge (mode test, 2026-12-27) : règles pures, sans écran (écran : garde-ui.js).
   Tes familiers défendent le Refuge : un plateau de 5 × 3 cases, les monstres suivent le chemin en U autour.
   Invoquer coûte des Éclats de rune (10, puis 10 de plus à chaque fois) et pose un familier au hasard de ton groupe de 5.
   Deux familiers pareils et de même rang fusionnent en un familier au hasard du groupe, un rang plus haut (7 au plus).
   2026-12-28 : chaque familier a sa RÈGLE (position, nombre, fusion), d'après .claude/rush-royale-analyse.md :
   Renuit vise un monstre de plus par Renuit voisin · Follet attaque bien plus vite sans Follet voisin · Mousselin se fusionne avec
   n'importe qui de son rang, qui monte d'un rang en gardant son espèce · Épavine frappe plus fort selon le total des rangs du plateau ·
   Reliquaire rend des Éclats quand il est fusionné · Suiron double son poison s'ils sont 1, 3 ou 5 · Phalène renforce ses voisins ·
   Rouillard change de place avec n'importe qui (ou va sur une case vide). Les boss se contrent par un geste (réveiller, fusionner, déplacer).
   Renforcer une espèce (4 fois au plus : 100, 200, 400, 700 Éclats) vaut pour toute la partie.
   Chaque espèce porte une Rune choisie avant la partie (a ou b, ou aucune) qui change sa façon de se battre.
   Vagues sans fin ; un boss toutes les 5 vagues, chacun avec un pouvoir sur le plateau. 3 vies : Élite et boss en coûtent 2.
   Hasard fixé par une graine : même partie = même suite (tests/garde.test.js). Rien ici ne lit S. */
const Garde = (() => {
  const COLS = 5, ROWS = 3, SLOTS = COLS * ROWS, RK_MAX = 7, LV_MAX = 5, LV_COST = [100, 200, 400, 700], LIVES = 3;
  /* d : dégâts, i : secondes entre deux coups. Clés = espèces de COMP (src/js/compagnon/compagnon.js). */
  const FAM = {
    panda: {d: 9, i: 0.5},                  /* Renuit : une cible de plus par Renuit voisin */
    renard: {d: 15, i: 1.3, splash: 0.6, solo: 0.58},   /* Follet : explose autour de sa cible ; sans Follet voisin, attaque bien plus vite */
    axolotl: {d: 6, i: 0.9, slow: 0.22, graft: 1},    /* Mousselin : ralentit ; fusion avec n'importe qui du même rang */
    lion: {d: 32, i: 1.9, big: 1, board: 0.028},   /* Épavine : gros coup sur le plus costaud, plus fort par rang présent sur le plateau */
    tortue: {d: 5, i: 1.2, gain: 6, refund: 14},   /* Reliquaire : donne des Éclats, et en rend quand il est fusionné */
    panthere: {d: 5, i: 0.8, poison: 5, odd: 2},   /* Suiron : empoisonne ; poison doublé s'ils sont 1, 3 ou 5 */
    pegase: {d: 4, i: 1.3, aura: 0.15},     /* Phalène de cendre : ses voisins frappent plus fort */
    rhino: {d: 20, i: 1.5, stun: 0.14, swap: 1},  /* Rouillard : étourdit ; change de place avec n'importe qui */
    sanglier: {d: 12, i: 1.0, eat: 0.12},         /* Mange-Rouille : mange un familier de rang égal ou plus petit, +12 % de dégâts par rang mangé */
    ours: {d: 13, i: 1.1, root: 0.1},             /* Racinier : +10 % toutes les 4 s tant qu'on ne le déplace pas (jusqu'à +200 %) */
    fantome: {d: 10, i: 0.9, exec: 0.18},         /* Méduse de braise : achève un monstre sous 18 % de vie (moitié pour Élite et boss) */
    parasite: {d: 10, i: 0.8, grow: 0.05},        /* Larve de rouille : +5 % par fusion faite dans la partie (40 au plus) */
    lutin: {d: 8, i: 1.0, copy: 1},               /* Lutin des poussières : glissé sur un familier de son rang, il devient sa copie */
    globelin: {d: 9, i: 1.0, crowd: 6},           /* Globelin : dès 6 monstres sur le chemin, il les frappe tous */
    /* 28 déc. 2026 : six nouveaux familiers (images du propriétaire, fam/<nom>-*.webp ; pas encore dans COMP, voir garde-ui.js NEWF) */
    herisson: {d: 6, i: 1.2, pool: 5},            /* Infusette : toutes les 5 s, verse une flaque de thé brûlant sur le chemin */
    chauve: {d: 13, i: 1.0, parity: 1},           /* Vitrelle : en nombre impair, lente et en zone ; en nombre pair, rapide sur le premier */
    araignee: {d: 9, i: 1.0, back: 0.1},          /* Filandre : 1 coup sur 10 renvoie le monstre au début du chemin (jamais un boss) */
    salamandre: {d: 9, i: 0.7, focus: 0.12},      /* Cirelle : +12 % par coup sur la même cible (jusqu'à +240 %) */
    corbeau: {d: 7, i: 0.9, ink: 0.25},           /* Plumencre : tache un monstre, qui subit 25 % de dégâts en plus de tout le monde */
    souris: {d: 7, i: 1.1, clock: 8}              /* Tictac : toutes les 8 s, arrête tous les monstres un instant */
  };
  const KEYS = Object.keys(FAM), DECK = KEYS.slice(0, 5);
  /* Raretés (28 déc. 2026, comme le jeu modèle) : c commune, r rare, e épique, l légendaire. Les familiers secrets sont légendaires (décision du propriétaire). */
  const RAR = {panda: 'c', renard: 'c', panthere: 'c', ours: 'c', herisson: 'c', tortue: 'r', pegase: 'r', corbeau: 'r', chauve: 'r', araignee: 'r',
    rhino: 'e', lion: 'e', sanglier: 'e', souris: 'e', salamandre: 'e', axolotl: 'l', fantome: 'l', parasite: 'l', lutin: 'l', globelin: 'l'};
  /* Héros (28 déc. 2026) : la classe du joueur dans Runelift donne un pouvoir à déclencher. Il se charge tout seul, plus vite avec plus de familiers posés (le « moral »). */
  const HEROES = ['', 'g', 'r', 'm', 's', 'gm', 'gs', 'gr', 'mr', 'rs', 'ms'], HERO_T = 32;
  const WEAK = 0.6, NAP = 2;   /* une copie du Lutin frappe à 60 % ; Rouillard dort 2 s après un échange */
  /* Runes du premier palier : deux par espèce. Noms et textes dans garde-ui.js (RUNE). */
  const RUNES = {panda: ['constellation', 'oeil'], renard: ['brasier', 'flambee'], axolotl: ['racines', 'mousse'], lion: ['abysse', 'ressac'], tortue: ['tresor', 'veilleuse'], panthere: ['venin', 'peste'], pegase: ['halo', 'cendre'], rhino: ['enclume', 'rouille'],
    sanglier: ['gloutonnerie', 'festin'], ours: ['seve', 'souche'], fantome: ['faucheuse', 'eclat'], parasite: ['mue', 'essaim'], lutin: ['malice', 'poussiere'], globelin: ['tempete', 'gel'],
    herisson: ['bouilloire', 'tisane'], chauve: ['rosace', 'eclats'], araignee: ['toile', 'pelote'], salamandre: ['meche', 'cire'], corbeau: ['tache', 'encrier'], souris: ['ressort', 'minuit']};
  const BOSSES = ['dodo', 'meute', 'meteore', 'chaos'];   /* endort 2 familiers (un toucher réveille) · appelle des sbires · vise une case (la vider à temps) · marque 3 familiers puis change leur espèce (les fusionner avant) */
  const MET_T = 3.5, MARK_T = 3;
  const SPLASH = 0.05;

  function rng(seed) { let a = (seed >>> 0) || 1; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const okRunes = r => { const o = {}; KEYS.forEach(k => { o[k] = r && RUNES[k].includes(r[k]) ? r[k] : ''; }); return o; };
  const okDeck = d => Array.isArray(d) && d.length === 5 && new Set(d).size === 5 && d.every(k => FAM[k]);
  function start(o = {}) {
    return {deck: okDeck(o.deck) ? o.deck.slice() : DECK.slice(), seed: o.seed || 1, R: rng(o.seed || 1), t: 0, wave: 0, lives: LIVES, over: false, kills: 0, nid: 1, shards: 100, spawns: 0, lv: {}, ru: okRunes(o.runes),
      grid: Array(SLOTS).fill(null), foes: [], ev: [], left: [], spawnT: 0, pause: 1.5, boss: null, met: null, merges: 0, pools: [], stopAt: -99,
      hero: HEROES.includes(o.hero) ? o.hero : '', hc: 0, fury: 0, guard: 0};
  }
  const has = (st, r) => st.deck.some(k => st.ru[k] === r);
  const cost = st => 10 + 10 * st.spawns;
  const lvOf = (st, k) => st.lv[k] || 1;
  /* Renforcer une espèce (niveaux 2 à 5) : +50 % de dégâts par niveau pour tous, et pour les familiers de soutien ou de contrôle leur pouvoir propre monte aussi (lvp = niveaux au-dessus du premier).
     Sans cela, renforcer un familier qui ne frappe presque pas ne servait à rien. */
  const lvp = (st, k) => lvOf(st, k) - 1;
  const lvCost = (st, k) => lvOf(st, k) >= LV_MAX ? null : LV_COST[lvOf(st, k) - 1];
  const free = st => st.grid.map((u, i) => u ? -1 : i).filter(i => i >= 0);
  const pickK = st => st.deck[Math.floor(st.R() * 5)];

  function spawn(st) {
    const f = free(st), c = cost(st);
    if (st.over || !f.length || st.shards < c) return -1;
    st.shards -= c; st.spawns++;
    const at = f[Math.floor(st.R() * f.length)];
    st.grid[at] = {k: pickK(st), rk: 1, cd: 0.4, n: 0};
    return at;
  }
  /* Fusion : même rang, et même espèce OU l'un des deux est un Mousselin (greffe) */
  const isCopy = (st, a, b) => !!st.grid[a] && !!st.grid[b] && st.grid[a].k !== st.grid[b].k && (!!FAM[st.grid[a].k].copy || !!FAM[st.grid[b].k].copy);
  const canMerge = (st, a, b) => a !== b && !!st.grid[a] && !!st.grid[b] && !(st.grid[a].nap > 0) && !(st.grid[b].nap > 0) && st.grid[a].rk === st.grid[b].rk && (isCopy(st, a, b) || (st.grid[a].rk < RK_MAX && (st.grid[a].k === st.grid[b].k || !!FAM[st.grid[a].k].graft || !!FAM[st.grid[b].k].graft)));
  function merge(st, a, b) {
    if (st.over || !canMerge(st, a, b)) return false;
    if (isCopy(st, a, b)) {   /* Lutin : pas de rang gagné, il devient l'autre */
      const lu = FAM[st.grid[a].k].copy ? a : b, o = st.grid[lu === a ? b : a], up = st.ru.lutin === 'malice' && o.rk < RK_MAX && st.R() < 0.25;
      st.grid[lu] = {k: o.k, rk: o.rk + (up ? 1 : 0), cd: 0.4, n: 0, weak: 1}; if (st.ru.lutin === 'poussiere') { st.shards += 15; st.ev.push({t: 'gain', i: lu, n: 15}); } st.ev.push({t: 'copy', i: lu}); return true;
    }
    st.merges++;
    const A = st.grid[a], B = st.grid[b], rk = B.rk + 1, ga = FAM[A.k].graft, gb = FAM[B.k].graft;
    const k = A.k !== B.k ? (ga ? B.k : A.k) : ga ? A.k : pickK(st);   /* greffe : l'autre garde son espèce ; deux Mousselin : un Mousselin plus haut ; sinon, hasard du groupe */
    let back = 0; [A, B].forEach(u => { if (FAM[u.k].refund) back += FAM[u.k].refund * u.rk; });
    if (back) { st.shards += back; st.ev.push({t: 'gain', i: b, n: back}); }
    st.grid[a] = null; st.grid[b] = {k, rk, cd: 0.4, n: 0};
    return true;
  }
  /* Rouillard : change de place avec n'importe quel familier, ou va sur une case vide */
  const napping = u => !!u && u.nap > 0;
  const canSwap = (st, a, b) => a !== b && a >= 0 && b >= 0 && a < SLOTS && b < SLOTS && !!st.grid[a] && ((!!FAM[st.grid[a].k].swap) || (!!st.grid[b] && !!FAM[st.grid[b].k].swap)) && (!st.grid[b] || st.grid[b].rk === st.grid[a].rk) && !napping(st.grid[a]) && !napping(st.grid[b]);
  function swap(st, a, b) {
    if (st.over || !canSwap(st, a, b)) return false;
    const A = st.grid[a], B = st.grid[b]; st.grid[a] = B; st.grid[b] = A; A.cd = Math.max(A.cd, 0.3); if (B) B.cd = Math.max(B.cd, 0.3);
    [A, B].forEach(u => { if (u && u.age) u.age = st.ru.ours === 'souche' ? u.age / 2 : 0; if (u) { if (FAM[u.k].swap) u.nap = NAP; else delete u.weak; } });   /* un Racinier déplacé repart de zéro */
    return true;
  }
  /* Mange-Rouille : glissé sur un familier de rang égal ou plus petit, il le mange et grossit */
  const canEat = (st, a, b) => a !== b && !!st.grid[a] && !!st.grid[b] && !!FAM[st.grid[a].k].eat && st.grid[b].rk <= st.grid[a].rk && !napping(st.grid[b]);
  function eat(st, a, b) {
    if (st.over || !canEat(st, a, b)) return false;
    const A = st.grid[a], B = st.grid[b]; A.fed = (A.fed || 0) + B.rk * (st.ru.sanglier === 'gloutonnerie' ? 1.5 : 1);
    if (st.ru.sanglier === 'festin') { const n = 10 * B.rk; st.shards += n; st.ev.push({t: 'gain', i: a, n}); }
    st.grid[b] = null; st.ev.push({t: 'eat', a, b}); return true;
  }
  /* Pouvoir du héros : prêt quand st.hc atteint 1 */
  const heroReady = st => !st.over && st.hc >= 1;
  function heroCast(st) {
    if (!heroReady(st)) return false;
    const h = st.hero, live = st.foes.filter(f => f.hp > 0).sort((a, b) => b.p - a.p), base = hpOf(Math.max(1, st.wave)), units = st.grid.map((u, i) => u ? i : -1).filter(i => i >= 0);
    const stun = (f, T) => { f.rootT = Math.max(f.rootT, f.type === 'b' ? T * 0.4 : T); };
    if (h === 'g') { if (!live.length) return false; live.forEach((f, j) => { if (j === 0 || Math.abs(f.p - live[0].p) < SPLASH * 2) hurt(st, f, base * (j === 0 ? 6 : 3), -2); }); }
    else if (h === 'r') { if (!live.length) return false; live.forEach(f => { if (live[0].p - f.p < 0.12) stun(f, 3.5); }); }
    else if (h === 'm' || h === '') { st.fury = h === 'm' ? 6 : 4; }
    else if (h === 's') { if (st.lives < LIVES) st.lives++; else st.shards += cost(st); }
    else if (h === 'gm') { if (!live.length) return false; live.forEach(f => { stun(f, 2); hurt(st, f, base * 1.2, -2); }); }
    else if (h === 'gs') { st.guard = 1; }
    else if (h === 'gr') { if (!live.length) return false; live.forEach(f => hurt(st, f, f.hp * (f.type === 'b' ? 0.1 : 0.3), -2)); }
    else if (h === 'mr') { if (!live.length) return false; const f = live[0]; hurt(st, f, f.type === 'b' ? f.max * 0.15 : f.hp + 1, -2); }
    else if (h === 'rs') { const ok = units.filter(i => st.grid[i].rk < RK_MAX); if (!ok.length) return false; const i = ok[Math.floor(st.R() * ok.length)]; st.grid[i].rk++; st.ev.push({t: 'up', i}); }
    else if (h === 'ms') { const n = cost(st) * 2; st.shards += n; st.ev.push({t: 'gain', i: units.length ? units[0] : 7, n}); }
    st.hc = 0; st.ev.push({t: 'hero', h}); return true;
  }
  /* Un toucher réveille un familier endormi par un boss */
  function wake(st, i) { const u = st.grid[i]; if (st.over || !u || !(u.sleep > 0)) return false; u.sleep = 0; st.ev.push({t: 'wake', i}); return true; }
  const near = (st, i, k) => { let n = 0; const c = i % COLS, r = Math.floor(i / COLS); [[c - 1, r], [c + 1, r], [c, r - 1], [c, r + 1]].forEach(([x, y]) => { if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return; const u = st.grid[y * COLS + x]; if (u && u.k === k) n++; }); return n; };
  const count = (st, k) => st.grid.reduce((n, u) => n + (u && u.k === k ? 1 : 0), 0);
  const ranks = st => st.grid.reduce((n, u) => n + (u ? u.rk : 0), 0);
  /* Ce que la règle d'un familier lui donne en ce moment (0 = rien) : sert à l'écran et aux tests */
  function rule(st, i) {
    const u = st.grid[i]; if (!u) return 0; const C = FAM[u.k];
    if (u.k === 'panda') return near(st, i, 'panda');
    if (C.solo) return near(st, i, u.k) ? 0 : 1;
    if (C.odd) { const n = count(st, u.k); return n === 1 || n === 4 || n === 7 || n === 10 ? 1 : 0; }
    if (C.board) return ranks(st);
    if (C.eat) return u.fed || 0;
    if (C.root) return Math.min(20, Math.floor((u.age || 0) / 4));
    if (C.grow) return Math.min(40, st.merges + (st.ru.parasite === 'essaim' ? 6 : 0));
    if (C.crowd) return st.foes.filter(f => f.hp > 0).length >= (st.ru.globelin === 'tempete' ? 4 : C.crowd) ? 1 : 0;
    if (C.parity) return count(st, u.k) % 2 ? 1 : 2;   /* 1 = impair (zone), 2 = pair (rapide) */
    if (C.focus) return Math.min(20, u.fc || 0);
    return 0;
  }
  function upgrade(st, k) {
    const c = lvCost(st, k);
    if (st.over || c == null || !st.deck.includes(k) || st.shards < c) return false;
    st.shards -= c; st.lv[k] = lvOf(st, k) + 1; return true;
  }

  /* Vagues. Sortes : n normal, f rapide et fragile, e Élite (lent, costaud), b boss, m sbire d'un boss (ne donne rien). */
  const hpOf = w => Math.round(38 * Math.pow(1.17, w - 1) * (1 + w * 0.05));
  const KIND = {n: {hp: 1, spd: 1, e: 5, cost: 1}, f: {hp: 0.45, spd: 1.7, e: 4, cost: 1}, e: {hp: 7, spd: 0.7, e: 30, cost: 2}, b: {hp: 28, spd: 0.42, e: 120, cost: 2}, m: {hp: 0.5, spd: 1.5, e: 0, cost: 1}, x: {hp: 0.55, spd: 1.2, e: 2, cost: 1}};   /* x : monstre envoyé par le rival pendant un duel */
  function newWave(st) {
    const w = ++st.wave; st.left = st.hold ? st.left.slice() : [];   /* en duel, ce qui n'est pas encore sorti du portail reste à sortir */
    if (w % 5 === 0) st.left.push('b');
    else {
      const n = Math.min(24, 6 + Math.floor(w * 0.9));
      for (let j = 0; j < n; j++) st.left.push(w > 1 && j % 3 === 2 ? 'f' : 'n');
      if (w > 2 && w % 5 >= 3) st.left.push('e');
    }
    st.spawnT = 0; st.ev.push({t: 'wave', w, boss: w % 5 === 0 ? BOSSES[(w / 5 - 1) % BOSSES.length] : ''});
  }
  function addFoe(st, type, p) {
    const w = st.wave, K = KIND[type], hp = Math.max(1, Math.round(hpOf(w) * K.hp));
    const f = {id: st.nid++, type, hp, max: hp, p: p || 0, spd: 0.052 * K.spd * Math.min(1.5, 1 + w * 0.01), slow: 0, slowT: 0, rootT: 0, burn: 0, burnT: 0, psn: 0, psnT: 0, markT: 0, rust: 0, img: Math.floor(st.R() * 1000)};
    if (type === 'b') { f.pow = BOSSES[(w / 5 - 1) % BOSSES.length]; f.powT = 3.5; }
    st.foes.push(f); return f;
  }
  function hurt(st, f, dmg, src) {
    if (f.hp <= 0) return;
    if (f.slowT > 0 && has(st, 'mousse')) dmg *= 1.25;
    if (f.markT > 0) dmg *= 1.2;
    if (f.inkT > 0) dmg *= 1 + (FAM.corbeau.ink + 0.05 * lvp(st, 'corbeau')) * (st.ru.corbeau === 'tache' ? 1.6 : 1);
    if (f.rust) dmg *= 1 + 0.04 * f.rust;
    f.hp -= dmg;
    if (f.hp <= 0) { st.kills++; const e = Math.round(KIND[f.type].e * (1 + st.wave * 0.04) * (st.eco || 1));   /* eco : butin du rival en duel, selon son niveau */ st.shards += e; st.ev.push({t: 'kill', id: f.id, p: f.p, type: f.type, e, src});
      if (f.psnT > 0 && has(st, 'peste')) st.foes.forEach(g => { if (g !== f && g.hp > 0 && Math.abs(g.p - f.p) < SPLASH * 1.6) { g.psn = Math.max(g.psn, f.psn); g.psnT = 4; } }); }
    return dmg;
  }
  function speedMul(st, i) {
    if (!has(st, 'veilleuse')) return 1;
    let m = 1; const c = i % COLS, r = Math.floor(i / COLS);
    [[c - 1, r], [c + 1, r], [c, r - 1], [c, r + 1]].forEach(([x, y]) => {
      if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return;
      const u = st.grid[y * COLS + x]; if (u && u.k === 'tortue') m += 0.18 + 0.04 * (u.rk - 1);
    });
    return m;
  }
  /* Phalène : les voisins frappent plus fort (avec « halo », les diagonales aussi) */
  function dmgAura(st, i) {
    let m = 1; const c = i % COLS, r = Math.floor(i / COLS), diag = has(st, 'halo');
    for (let y = r - 1; y <= r + 1; y++) for (let x = c - 1; x <= c + 1; x++) {
      if (x < 0 || y < 0 || x >= COLS || y >= ROWS || (x === c && y === r) || (!diag && x !== c && y !== r)) continue;
      const u = st.grid[y * COLS + x]; if (u && u.k === 'pegase' && !(u.sleep > 0)) m += FAM.pegase.aura + 0.05 * (u.rk - 1) + 0.04 * lvp(st, 'pegase');
    }
    return m;
  }
  function attack(st, i, u, live) {
    const C = FAM[u.k], ru = st.ru[u.k], mul = (1 + 0.5 * (lvOf(st, u.k) - 1)) * (u.weak ? WEAK : 1);   /* le rang ne change que la vitesse d'attaque (voir la fin de attack) */
    const f = C.big ? live.reduce((a, b) => b.hp > a.hp ? b : a) : C.ink ? (live.find(g => !(g.inkT > 0)) || live[0]) : live[0];
    if (C.focus) { if (u.ft === f.id) u.fc = (u.fc || 0) + (st.ru.salamandre === 'meche' ? 2 : 1); else { u.fc = st.ru.salamandre === 'cire' ? Math.floor((u.fc || 0) / 2) : 0; u.ft = f.id; } }
    const rl = rule(st, i);
    let d = C.d * mul * dmgAura(st, i) * (C.board ? 1 + C.board * rl : 1) * (C.eat ? 1 + C.eat * rl : 1) * (C.root ? 1 + C.root * rl : 1) * (C.grow ? 1 + (ru === 'mue' ? 0.08 : C.grow) * rl : 1) * (C.focus ? 1 + C.focus * rl : 1) * (C.parity ? (rl === 1 ? 1.5 : 0.8) : 1), cr = false; u.n++;
    if (ru === 'oeil' && st.R() < 0.25) { d *= 3; cr = true; }
    if (ru === 'abysse' && (f.type === 'b' || f.type === 'e')) d *= 2.2;
    st.ev.push({t: 'hit', i, id: f.id, d: Math.round(d), cr, k: u.k});
    hurt(st, f, d, i);
    if (C.splash) { const big = ru === 'flambee'; live.forEach(g => { if (g !== f && Math.abs(g.p - f.p) < SPLASH * (big ? 1.7 : 1)) hurt(st, g, d * (big ? 0.8 : C.splash), i); }); }
    if (ru === 'brasier') live.forEach(g => { if (Math.abs(g.p - f.p) < SPLASH && g.hp > 0) { g.burn = Math.max(g.burn, d * 0.35); g.burnT = 3; } });
    if (C.slow) { f.slow = Math.max(f.slow, Math.min(0.6, C.slow + 0.05 * (u.rk - 1) + 0.03 * lvp(st, u.k))); f.slowT = 2.2; if (ru === 'racines' && st.R() < 0.12 + 0.02 * (u.rk - 1)) f.rootT = f.type === 'b' ? 0.25 : 0.9; }
    if (C.parity && rl === 1) live.forEach(g => { if (g !== f && g.hp > 0 && Math.abs(g.p - f.p) < SPLASH * (ru === 'rosace' ? 2.4 : 1.5)) hurt(st, g, d * 0.7, i); });
    if (C.ink && f.hp > 0) { f.inkT = 5; if (ru === 'encrier') live.forEach(g => { if (g !== f && g.hp > 0 && Math.abs(g.p - f.p) < SPLASH) g.inkT = 5; }); }
    if (C.back && f.hp > 0 && f.type !== 'b' && !f.sent && st.R() < ((ru === 'toile' ? 0.16 : C.back) + 0.02 * lvp(st, u.k)) * (f.type === 'e' ? 0.5 : 1)) { st.ev.push({t: 'back', id: f.id, p: f.p}); f.p = 0; f.sent = 1; if (ru === 'pelote') { f.slow = Math.max(f.slow, 0.4); f.slowT = 4; } }
    if (C.crowd && rl) live.forEach(g => { if (g !== f && g.hp > 0) { st.ev.push({t: 'hit', i, id: g.id, d: Math.round(d), cr: false, k: u.k, x: 1}); hurt(st, g, d, i); if (ru === 'gel') { g.slow = Math.max(g.slow, 0.3); g.slowT = 2; } } });
    if (C.exec && f.hp > 0 && f.hp / f.max < ((ru === 'faucheuse' ? 0.26 : C.exec) + 0.015 * lvp(st, u.k)) * (f.type === 'b' || f.type === 'e' ? 0.5 : 1)) { const boom = f.max * 0.3, at = f.p; st.ev.push({t: 'exec', id: f.id, i}); hurt(st, f, f.hp + 1, i); if (ru === 'eclat') live.forEach(g => { if (g !== f && g.hp > 0 && Math.abs(g.p - at) < SPLASH * 1.6) hurt(st, g, boom, i); }); }
    if (u.k === 'panda' && rl) live.slice(1, 1 + rl).forEach(g => { if (g.hp > 0) { st.ev.push({t: 'hit', i, id: g.id, d: Math.round(d), cr: false, k: u.k, x: 1}); hurt(st, g, d, i); } });
    if (C.poison && f.hp > 0) { const base = C.poison * mul * u.rk * (rl ? C.odd : 1); f.psn = ru === 'venin' && f.psnT > 0 ? Math.min(base * 3, f.psn + base * 0.5) : Math.max(f.psn, base); f.psnT = 4; }
    if (C.stun && f.hp > 0 && st.R() < C.stun + 0.03 * (u.rk - 1) + 0.02 * lvp(st, u.k)) f.rootT = (f.type === 'b' ? 0.2 : 0.6) * (ru === 'enclume' ? 2 : 1);
    if (ru === 'rouille' && f.hp > 0) f.rust = Math.min(10, f.rust + 1);
    if (ru === 'cendre' && f.hp > 0) f.markT = 3;
    if (ru === 'ressac' && f.hp > 0) f.p = Math.max(0, f.p - (f.type === 'b' ? 0.008 : 0.04));
    if (ru === 'constellation' && u.n % 4 === 0) live.slice(1, 3).forEach(g => { if (g !== f && g.hp > 0) { st.ev.push({t: 'hit', i, id: g.id, d: Math.round(d), cr: false, k: u.k, x: 1}); hurt(st, g, d, i); } });
    return C.i * (C.solo && rl ? C.solo : 1) * (C.parity ? (rl === 1 ? 1.5 : 0.6) : 1) * (C.parity && rl === 2 && ru === 'eclats' ? 0.8 : 1) / u.rk;
  }
  function bossPower(st, f) {
    const idx = st.grid.map((u, i) => u ? i : -1).filter(i => i >= 0);
    const take = n => { const o = []; for (let j = 0; j < n && idx.length; j++) o.push(idx.splice(Math.floor(st.R() * idx.length), 1)[0]); return o; };
    if (f.pow === 'dodo') { take(2).forEach(i => { st.grid[i].sleep = 7; st.ev.push({t: 'sleep', i}); }); f.powT = 6; }
    else if (f.pow === 'meute') { for (let j = 0; j < 3; j++) addFoe(st, 'm', Math.max(0, f.p - 0.02 * j)); st.ev.push({t: 'meute', id: f.id}); f.powT = 5; }
    else if (f.pow === 'meteore') { if (idx.length && !st.met) { const top = idx.reduce((a, b) => st.grid[b].rk > st.grid[a].rk ? b : a); st.met = {i: top, t: MET_T}; st.ev.push({t: 'aim', i: top}); } f.powT = 6.5; }
    else { take(3).forEach(i => { st.grid[i].mark = MARK_T; st.ev.push({t: 'mark', i}); }); f.powT = 8; }
  }

  function step(st, dt) {
    if (st.over) return st;
    st.t += dt;
    if (st.wave > 0 && st.hc < 1) st.hc = Math.min(1, st.hc + dt * (0.6 + 0.05 * st.grid.filter(Boolean).length) / HERO_T);
    if (st.fury > 0) st.fury -= dt;
    if (!st.hold && !st.left.length && !st.foes.length) { st.pause -= dt; if (st.pause <= 0) { newWave(st); st.pause = 2.5; } }   /* en duel (hold), c'est duelStep qui lance les vagues */
    if (st.left.length) { st.spawnT -= dt; if (st.spawnT <= 0) { addFoe(st, st.left.shift()); st.spawnT = 0.85; } }
    if (st.pools.length) { st.pools.forEach(q => { q.t -= dt; st.foes.forEach(f => { if (f.hp > 0 && Math.abs(f.p - q.p) < SPLASH * 1.3) { hurt(st, f, q.d * dt, -1); if (q.slow && f.hp > 0) { f.slow = Math.max(f.slow, 0.25); f.slowT = 0.5; } } }); }); st.pools = st.pools.filter(q => q.t > 0); }
    st.foes.forEach(f => {
      if (f.inkT > 0) f.inkT -= dt;
      if (f.burnT > 0) { f.burnT -= dt; hurt(st, f, f.burn * dt, -1); if (f.hp <= 0) return; }
      if (f.psnT > 0) { f.psnT -= dt; hurt(st, f, f.psn * dt, -1); if (f.hp <= 0) return; }
      if (f.markT > 0) f.markT -= dt;
      if (f.pow && (f.powT -= dt) <= 0) bossPower(st, f);
      if (f.rootT > 0) { f.rootT -= dt; return; }
      if (f.slowT > 0) f.slowT -= dt; else f.slow = 0;
      f.p += f.spd * (1 - f.slow) * dt;
      if (f.p >= 1) { f.hp = 0; if (st.guard > 0) { st.guard = 0; st.ev.push({t: 'guard'}); } else { st.lives -= KIND[f.type].cost; st.ev.push({t: 'leak', type: f.type}); } }
    });
    st.foes = st.foes.filter(f => f.hp > 0);
    if (st.lives <= 0) { st.lives = 0; st.over = true; return st; }
    if (st.met && (st.met.t -= dt) <= 0) { const i = st.met.i, u = st.grid[i]; st.met = null; if (u) st.grid[i] = null; st.ev.push({t: 'boom', i, hit: !!u}); }
    st.grid.forEach((u, i) => {
      if (!u) return;
      if (u.mark > 0 && (u.mark -= dt) <= 0) { const o = st.deck.filter(k => k !== u.k); u.k = o[Math.floor(st.R() * o.length)]; u.mark = 0; st.ev.push({t: 'chaos', i}); }
      if (u.sleep > 0) { u.sleep -= dt; return; }
      if (u.nap > 0) { u.nap -= dt; return; }
      if (FAM[u.k].root) u.age = (u.age || 0) + dt * (st.ru.ours === 'seve' ? 2 : 1);
      if (FAM[u.k].pool) { u.pt = (u.pt || 0) + dt; const lead = st.foes.filter(f => f.hp > 0).sort((a, b) => b.p - a.p)[0]; if (u.pt >= FAM[u.k].pool && lead) { u.pt = 0; const m = (1 + 0.5 * (lvOf(st, u.k) - 1)) * u.rk; st.pools.push({p: Math.min(0.97, lead.p + 0.03), t: st.ru.herisson === 'bouilloire' ? 6 : 4, d: 14 * m, slow: st.ru.herisson === 'tisane' ? 1 : 0}); st.ev.push({t: 'pool', i, p: Math.min(0.97, lead.p + 0.03)}); } }
      if (FAM[u.k].clock) { u.ct = (u.ct || 0) + dt; if (u.ct >= FAM[u.k].clock * (st.ru.souris === 'ressort' ? 0.75 : 1) && st.foes.some(f => f.hp > 0) && st.t - st.stopAt >= 4) { u.ct = 0; st.stopAt = st.t; const T = (0.9 + 0.15 * (u.rk - 1) + 0.12 * lvp(st, u.k)) * (st.ru.souris === 'minuit' ? 1.5 : 1); st.foes.forEach(f => { if (f.hp > 0) f.rootT = Math.max(f.rootT, f.type === 'b' ? T * 0.3 : T); }); st.ev.push({t: 'stop', i}); } }
      if (FAM[u.k].gain) { u.gt = (u.gt || 0) + dt; if (u.gt >= 5) { u.gt = 0; const n = Math.round(FAM[u.k].gain * u.rk * (1 + 0.25 * lvp(st, u.k)) * (st.ru.tortue === 'tresor' ? 1.7 : 1) * (st.eco || 1));   /* eco : le butin du rival en duel s'applique aussi à ses Reliquaires */ st.shards += n; st.ev.push({t: 'gain', i, n}); } }
      u.cd -= dt * speedMul(st, i) * (st.fury > 0 ? 2 : 1);
      if (u.cd <= 0) { const live = st.foes.filter(f => f.hp > 0).sort((a, b) => b.p - a.p); if (live.length) u.cd = attack(st, i, u, live); }
    });
    st.foes = st.foes.filter(f => f.hp > 0);
    return st;
  }
  /* Duel (28 déc. 2026, demande du propriétaire : « se battre contre un bot pour l'instant, plus tard d'autres joueurs ») : deux plateaux, les mêmes vagues en même temps.
     Chaque monstre tué part chez l'autre (un Élite en envoie deux) ; un monstre envoyé ne repart pas. Une vague dure 32 s au plus : la suivante arrive même s'il reste du monde.
     Le premier Refuge qui tombe perd ; s'ils tombent au même instant, celui qui a tué le plus de monstres gagne. Le rival est joué par botAct ;
     son niveau (0 à 10) règle son butin (eco) et un peu sa vitesse : la vitesse seule ne changeait presque rien dans les simulations. */
  const WAVE_MAX = 32, SEND = {n: 1, f: 1, e: 2};
  function duel(o = {}) {
    const seed = o.seed || 1, level = Math.max(0, Math.min(10, o.level | 0));
    const a = start({...(o.me || {}), seed}), b = start({...(o.bot || {}), seed: seed + 7919});
    a.hold = b.hold = true; b.eco = 0.45 + 0.085 * level;   /* niveau 0 : le rival gagne moitié moins d'Éclats ; vers le niveau 6 : autant que toi ; niveau 10 : 30 % de plus */
    return {a, b, t: 0, waveT: 0, pause: 1.5, over: false, win: '', level, botT: 2, botEvery: Math.round((2.1 - 0.13 * level) * 100) / 100, sent: {a: 0, b: 0}, bev: []};
  }
  function duelSend(d, from, to, who) {
    let k = 0;
    from.ev.forEach(e => { if (e.t !== 'kill' || e.sent || !SEND[e.type]) return; e.sent = 1; for (let j = 0; j < SEND[e.type]; j++) { addFoe(to, 'x', -0.014 * k++); d.sent[who]++; } to.ev.push({t: 'sent', n: SEND[e.type]}); });
  }
  function duelStep(d, dt) {
    if (d.over) return d;
    d.t += dt;
    const idle = st => !st.left.length && !st.foes.some(f => f.type !== 'x');
    if ((idle(d.a) && idle(d.b)) || d.waveT >= WAVE_MAX) { d.pause -= dt; if (d.pause <= 0) { newWave(d.a); newWave(d.b); d.waveT = 0; d.pause = 2.5; } }
    else d.waveT += dt;
    step(d.a, dt); step(d.b, dt);
    duelSend(d, d.a, d.b, 'a'); duelSend(d, d.b, d.a, 'b');
    if ((d.botT -= dt) <= 0) { d.botT = d.botEvery; botAct(d.b); }
    if (d.b.ev.length) { d.bev.push(...d.b.ev); d.b.ev.length = 0; if (d.bev.length > 120) d.bev.splice(0, d.bev.length - 120); }
    if (d.a.over || d.b.over) { d.over = true; d.win = d.a.over && d.b.over ? (d.a.kills > d.b.kills ? 'a' : d.b.kills > d.a.kills ? 'b' : 'draw') : d.b.over ? 'a' : 'b'; }
    return d;
  }
  /* Deux joueurs simulés l'un contre l'autre (réglage et tests) : le « joueur » agit toutes les meEvery secondes */
  function duelRun(o = {}) { const d = duel(o), me = o.meEvery || 0.5; let a = 0; for (let j = 0; j < 60 * 30 * 30 && !d.over; j++) { duelStep(d, 1 / 30); d.a.ev.length = 0; d.bev.length = 0; if (o.meEvery !== Infinity && (a -= 1 / 30) <= 0) { a = me; botAct(d.a); } } return d; }

  /* Joueur simulé (réglage et tests) : fusionne, invoque, puis renforce l'espèce la plus présente */
  function botAct(st) {
    if (heroReady(st) && st.foes.length > 2 && heroCast(st)) return true;
    for (let i = 0; i < SLOTS; i++) if (st.grid[i] && st.grid[i].sleep > 0) return wake(st, i);
    if (st.met && st.grid[st.met.i]) { const m = st.met.i; for (let b = 0; b < SLOTS; b++) if (canMerge(st, m, b)) return merge(st, m, b); const f = free(st); if (f.length && canSwap(st, m, f[0])) return swap(st, m, f[0]); for (let b = 0; b < SLOTS; b++) if (st.grid[b] && st.grid[b].rk < st.grid[m].rk && canSwap(st, m, b)) return swap(st, m, b); }
    for (let a = 0; a < SLOTS; a++) if (st.grid[a] && st.grid[a].mark > 0) for (let b = 0; b < SLOTS; b++) if (canMerge(st, a, b)) return merge(st, a, b);
    for (let a = 0; a < SLOTS; a++) for (let b = 0; b < SLOTS; b++) if (canMerge(st, a, b) && (free(st).length < 3 || st.grid[a].rk < 3)) return merge(st, a, b);
    if (free(st).length && st.shards >= cost(st)) return spawn(st) >= 0;
    const n = {}; st.grid.forEach(u => { if (u) n[u.k] = (n[u.k] || 0) + u.rk; });
    const k = st.deck.filter(x => lvCost(st, x) != null).sort((x, y) => (n[y] || 0) - (n[x] || 0))[0];
    return k ? upgrade(st, k) : false;
  }
  function botRun(o = {}) { const st = start(o); let a = 0; for (let j = 0; j < 60 * 30 * 20 && !st.over; j++) { step(st, 1 / 30); st.ev.length = 0; if ((a -= 1 / 30) <= 0) { a = 0.5; botAct(st); } } return st; }

  return {COLS, ROWS, SLOTS, RK_MAX, LV_MAX, LIVES, FAM, KEYS, DECK, RAR, WEAK, NAP, RUNES, BOSSES, KIND, start, step, spawn, merge, canMerge, swap, canSwap, eat, canEat, wake, HEROES, HERO_T, heroReady, heroCast, duel, duelStep, duelRun, WAVE_MAX, rule, MET_T, MARK_T, upgrade, cost, lvOf, lvCost, free, hpOf, okRunes, okDeck, botAct, botRun};
})();
if (typeof module !== 'undefined') module.exports = Garde;
