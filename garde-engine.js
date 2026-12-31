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
   Seul : vagues sans fin ; un boss toutes les 5 vagues, chacun avec un pouvoir sur le plateau. 3 vies : Élite et boss en coûtent 2.
   Duel (voir plus bas) : chaque vague est une minuterie, puis le Reflet, puis un ou plusieurs boss.
   Chaque coup a 5 % de chances d'être critique (dégâts × 2). st.dm compte les dégâts de chaque espèce (écran de fin).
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
    /* 28 déc. 2026 : six nouveaux familiers (images du propriétaire, fam/<nom>-*.webp) */
    herisson: {d: 6, i: 1.2, pool: 5},            /* Infusette : toutes les 5 s, verse une flaque de thé brûlant sur le chemin */
    chauve: {d: 13, i: 1.0, parity: 1},           /* Vitrelle : en nombre impair, lente et en zone ; en nombre pair, rapide sur le premier */
    araignee: {d: 9, i: 1.0, back: 0.1},          /* Filandre : 1 coup sur 10 renvoie le monstre au début du chemin (jamais un boss) */
    salamandre: {d: 9, i: 0.7, focus: 0.12},      /* Cirelle : +12 % par coup sur la même cible (jusqu'à +240 %) */
    corbeau: {d: 7, i: 0.9, ink: 0.25},           /* Plumencre : tache un monstre, qui subit 25 % de dégâts en plus de tout le monde */
    souris: {d: 7, i: 1.1, clock: 8},             /* Tictac : toutes les 8 s, arrête tous les monstres un instant */
    /* 30 déc. 2026 : les vingt autres (dix par rareté en tout) */
    grenouille: {d: 12.5, i: 0.95, early: 1},       /* Lanterelle : vise le dernier monstre, jusqu'à deux fois plus fort près du portail */
    lapin: {d: 11, i: 0.85, drum: 4},             /* Tambourin : un coup sur 4 résonne (fort et en zone) */
    loutre: {d: 12, i: 0.95, hour: 0.05},         /* Sablette : +5 % de vitesse toutes les 2 s, repart à zéro à chaque vague */
    chevre: {d: 11, i: 0.95, puff: 0.02},         /* Souffletine : repousse un peu sa cible, de moins en moins (jamais un boss) */
    raton: {d: 14.5, i: 0.95, loot: 0.5},           /* Crochelet : un monstre qu'il achève donne moitié plus d'Éclats */
    ecureuil: {d: 8, i: 1.1, water: 0.18},         /* Arrosin : ses voisins attaquent plus vite */
    ourson: {d: 8, i: 1.2, bun: 6},               /* Fournelot : toutes les 6 s, une brioche au voisin le plus haut en rang : ses prochains coups doublent */
    phoque: {d: 8, i: 1.0, frost: 0.15},           /* Givrelin : ralentit sa cible et celles d'à côté */
    roux: {d: 11.5, i: 0.95, ends: 1},               /* Ventelin : frappe le premier et le dernier à la fois */
    serpent: {d: 8, i: 0.75, seal: 6},            /* Parchelin : 6 coups sur le même monstre et le parchemin explose */
    abeille: {d: 7.5, i: 1.0, honey: 6},            /* Bourdelle : toutes les 6 s, une flaque de miel qui ralentit */
    blaireau: {d: 24, i: 1.6, crush: 0.2},        /* Enclumot : parfois un coup d'enclume, trois fois plus fort */
    hippocampe: {d: 7, i: 1.2, harp: 6},          /* Harpelune : toutes les 6 s, ses voisins attaquent tout de suite, plus fort */
    cygne: {d: 14, i: 1.1, flock: 0.65},            /* Pliselle : touche autant de monstres que son rang */
    taupe: {d: 9, i: 1.1, trap: 6},               /* Taupelune : creuse un piège sur le chemin, qui saute au premier passage */
    dragon: {d: 13, i: 0.9, brew: 1},             /* Alambiquet : lance une potion au hasard (feu, givre, acide) */
    carpe: {d: 10, i: 1.0, tide: 8},              /* Nacrelle : toutes les 8 s, une vague balaie tout le chemin */
    boussole: {d: 11, i: 0.8, points: 0.3},       /* Cardinelle : +30 % par espèce différente collée à elle */
    paon: {d: 9, i: 0.8, mirror: 0.85},           /* Miroitin : prend la force de son voisin le plus fort */
    cameleon: {d: 11.5, i: 0.9, hue: 5}             /* Pigmente : change de couleur toutes les 5 s (rouge : fort, bleu : ralentit, jaune : vite) */
  };
  const KEYS = Object.keys(FAM), DECK = KEYS.slice(0, 5);
  /* Raretés (28 déc. 2026, comme le jeu modèle) : c commune, r rare, e épique, l légendaire. Les familiers secrets sont légendaires (décision du propriétaire). */
  const RAR = {panda: 'c', renard: 'c', panthere: 'c', ours: 'c', herisson: 'c', tortue: 'r', pegase: 'r', corbeau: 'r', chauve: 'r', araignee: 'r',
    rhino: 'e', lion: 'e', sanglier: 'e', souris: 'e', salamandre: 'e', axolotl: 'l', fantome: 'l', parasite: 'l', lutin: 'l', globelin: 'l',
    grenouille: 'c', lapin: 'c', loutre: 'c', chevre: 'c', raton: 'c', ecureuil: 'r', ourson: 'r', phoque: 'r', roux: 'r', serpent: 'r', abeille: 'e', blaireau: 'e', hippocampe: 'e', cygne: 'e', taupe: 'e', dragon: 'l', carpe: 'l', boussole: 'l', paon: 'l', cameleon: 'l'};
  const HUES = 3;
  /* Vedette (31 déc. 2026, essai demandé par le propriétaire : « t'as une unité qui est là avec son pouvoir, puis les autres sont là en soutien ») : o.star = l'espèce vedette du groupe.
     La vedette est le plus haut Follet du plateau. Sa flamme (st.fl, 0 à VD.max) monte quand une fusion tombe sur une case collée à lui (autant que le nouveau rang) et baisse quand elle tombe ailleurs.
     Pleine, la fusion suivante à côté de lui l'EMBRASE (st.br secondes) : le joueur garde donc une paire pour le bon moment. Le fusionner lui-même contre un autre familier coûte la moitié de la flamme. */
  const VD = {max: 8, far: 1, step: 0.12, T: 12, x: 4, back: 2, base: 1.6, aide: 0.35};   /* aide : les quatre autres frappent moitié moins fort, leur travail est d'aider */
  /* Héros (28 déc. 2026) : la classe du joueur dans Runelift donne un pouvoir à déclencher. Il se charge tout seul, plus vite avec plus de familiers posés (le « moral »). */
  /* Trois vedettes, trois façons de monter (31 déc. 2026) :
     renard : la flamme, en fusionnant à côté · panda : la chaîne, tous les Renuits collés les uns aux autres (6 = constellation : pluie d'étoiles) · panthere : le compte juste (1, 4, 7 ou 10), sinon ils s'éteignent. */
  const VEDETTES = {renard: {deck: ['renard', 'axolotl', 'tortue', 'pegase', 'rhino']}, panda: {deck: ['panda', 'rhino', 'axolotl', 'tortue', 'corbeau']}, panthere: {deck: ['panthere', 'sanglier', 'axolotl', 'tortue', 'phoque']}};   /* essayé puis retiré : Mange-Rouille (sanglier), qui gagne en mangeant ; il vide son propre plateau et perd 2 fois sur 3 */
  const VK = {cielD: 0.5, chaine: 0.08, ciel: 6, cielT: 8, juste: 2.4, faux: 0.85, sbase: 4.5, petit: 3, stot: 1.4, pan: 9.5, miam: 45};
  /* la plus longue chaîne de l'espèce vedette (cases collées) */
  function chaine(st) { const v = {}, k = st.vd; let best = []; for (let a = 0; a < SLOTS; a++) { if (v[a] || !st.grid[a] || st.grid[a].k !== k) continue; const q = [a], L = []; v[a] = 1; while (q.length) { const x = q.pop(); L.push(x); around(x).forEach(y => { if (!v[y] && st.grid[y] && st.grid[y].k === k) { v[y] = 1; q.push(y); } }); } if (L.length > best.length) best = L; } return best; }
  const juste = st => [1, 4, 7, 10, 13].includes(count(st, st.vd));
  /* ce que la vedette gagne en ce moment ; les autres du groupe frappent moins fort */
  function starMul(st, i, u) {
    if (!st.vd) return 1; if (u.k !== st.vd) return VD.aide;
    if (u.k === 'panda') { const L = st.ch || []; return VK.stot * (L.includes(i) ? 1 + VK.chaine * (L.length - 1) : 0.7); }
    if (u.k === 'panthere') return VK.pan * (juste(st) ? VK.juste : VK.faux);
    return starAt(st) === i ? (u.k === 'sanglier' ? VK.sbase : VD.base) * (1 + VD.step * st.fl) * (st.br > 0 ? VD.x : 1) : u.k === 'sanglier' ? VK.petit : 1;
  }
  const seul = st => st.vd === 'renard' || st.vd === 'sanglier';
  const starAt = st => { if (!seul(st)) return -1; let q = -1; st.grid.forEach((u, i) => { if (u && u.k === st.vd && !u.weak && (q < 0 || u.rk > st.grid[q].rk || (u.rk === st.grid[q].rk && u.vd && !st.grid[q].vd))) q = i; }); return q; };
  const ready = st => !!st.vd && st.fl >= VD.max && !(st.br > 0);
  /* après une fusion posée en b ; was = case de la vedette avant ; used = la vedette a servi à la fusion ; kept = le résultat est encore un Follet */
  function feed(st, b, was, used, kept) {
    if (!seul(st) || was < 0) return; if (st.vd === 'sanglier' && !used) return;
    if (used) { if (kept) st.grid[b].vd = 1; else { st.fl = Math.floor(st.fl / 2); st.br = 0; st.ev.push({t: 'flam', i: b, n: -1}); } return; }
    if (st.br > 0) return;
    if (around(was).includes(b)) {
      if (ready(st)) { st.br = VD.T; st.fl = VD.max; st.ev.push({t: 'brasier', i: was, a: b}); return; }
      const n = Math.min(VD.max - st.fl, st.grid[b] ? st.grid[b].rk : 1); st.fl += n; st.ev.push({t: 'flam', i: was, a: b, n, full: st.fl >= VD.max});
    } else if (st.fl > 0) { st.fl = Math.max(0, st.fl - VD.far); st.ev.push({t: 'flam', i: was, n: -VD.far}); }
  }
  const HEROES = ['', 'g', 'r', 'm', 's', 'gm', 'gs', 'gr', 'mr', 'rs', 'ms'], HERO_T = 32, PW_MAX = 4, HW_MAX = 2;
  const WEAK = 0.6, NAP = 2;   /* une copie du Lutin frappe à 60 % ; Rouillard dort 2 s après un échange */
  /* Runes du premier palier : deux par espèce. Noms et textes dans garde-ui.js (RUNE).
     RÈGLE du propriétaire (30 déc. 2026) : une Rune améliore ou change LE POUVOIR de son familier (celui de ROLE), jamais un bonus sans rapport (critique, brûlure, repousser…). */
  const RUNES = {panda: ['constellation', 'lien'], renard: ['flambee', 'solitude'], axolotl: ['greffe', 'bouture'], lion: ['abysse', 'ressac'], tortue: ['tresor', 'relique'], panthere: ['venin', 'peste'], pegase: ['halo', 'cendre'], rhino: ['enclume', 'elan'],
    sanglier: ['gloutonnerie', 'festin'], ours: ['seve', 'souche'], fantome: ['faucheuse', 'eclat'], parasite: ['mue', 'essaim'], lutin: ['malice', 'poussiere'], globelin: ['tempete', 'gel'],
    herisson: ['bouilloire', 'tisane'], chauve: ['rosace', 'eclats'], araignee: ['toile', 'pelote'], salamandre: ['meche', 'cire'], corbeau: ['tache', 'encrier'], souris: ['ressort', 'minuit'],
    grenouille: ['phare', 'luciole'], lapin: ['roulement', 'grossecaisse'], loutre: ['grain', 'sablier'], chevre: ['bourrasque', 'accordeon'], raton: ['passe', 'trousseau'], ecureuil: ['pluie', 'jardinier'], ourson: ['fournee', 'brioche'], phoque: ['blizzard', 'verglas'], roux: ['cerfvolant', 'courant'], serpent: ['sceau', 'paraphe'],
    abeille: ['ruche', 'gelee'], blaireau: ['massue', 'rebond'], hippocampe: ['arpege', 'choeur'], cygne: ['nuee', 'pliage'], taupe: ['mineur', 'galerie'], dragon: ['doubledose', 'distille'], carpe: ['raz', 'ecume'], boussole: ['rose', 'cardinal'], paon: ['facettes', 'doubleface'], cameleon: ['vernis', 'melange']};
  /* Arbre (30 déc. 2026) : au-dessus des deux Runes de départ, deux Runes au choix aux niveaux 5 et 10, une finale au niveau 15 (textes : garde-arbres.js).
     o.tree = {espèce: 'ab1'} : choix du niveau 5 (a, b ou -), du niveau 10 (a, b ou -), finale (1 ou -). st.rx = {'panda5a': 1…}, lu par on(st, id). */
  function okTree(t) { const o = {}; if (t && typeof t === 'object') KEYS.forEach(k => { const c = String(t[k] || ''); if (c[0] === 'a' || c[0] === 'b') o[k + '5' + c[0]] = 1; if (c[1] === 'a' || c[1] === 'b') o[k + '10' + c[1]] = 1; if (c[2] === '1') o[k + '15'] = 1; }); return o; }
  const on = (st, id) => st.rx[id] === 1;
  const bump = (st, id, n) => { st.c[id] = (st.c[id] || 0) + (n || 1); return st.c[id]; };   /* compteurs de la partie, communs à toute l'espèce */
  /* Boss. Les quatre premiers : endort 2 familiers (un toucher réveille) · appelle des sbires · vise une case (la vider à temps) · marque 3 familiers puis change leur espèce (les fusionner avant).
     28 déc. 2026, quatre de plus : verdict marque la moitié des familiers, qui perdent un rang (un rang 1 disparaît) sauf s'ils sont fusionnés avant, et rien ne le ralentit ·
     pousse fait glisser une rangée d'une case (un toucher sur la rangée la retient) · fievre rend un familier malade (il attaque bien moins vite) et le mal passe aux voisins (fusionner le malade le guérit) ·
     scission se dédouble en deux moitiés quand il tombe. */
  const BOSSES = ['dodo', 'meute', 'meteore', 'chaos', 'verdict', 'pousse', 'fievre', 'scission'];
  const MET_T = 3.5, MARK_T = 3, DOOM_T = 5, PUSH_T = 2.6, SICK_T = 8, SICK_SPREAD = 3, SICK_K = 0.4;
  const CRIT = 0.05, CRIT_X = 2;
  const SPLASH = 0.05;

  function rng(seed) { let a = (seed >>> 0) || 1; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const okRunes = r => { const o = {}; KEYS.forEach(k => { o[k] = r && RUNES[k].includes(r[k]) ? r[k] : ''; }); return o; };
  const okDeck = d => Array.isArray(d) && d.length === 5 && new Set(d).size === 5 && d.every(k => FAM[k]);
  function start(o = {}) {
    return {deck: okDeck(o.deck) ? o.deck.slice() : DECK.slice(), seed: o.seed || 1, R: rng(o.seed || 1), t: 0, wave: 0, lives: LIVES, over: false, kills: 0, nid: 1, vd: okDeck(o.deck) && o.deck.includes(o.star) ? o.star : '', fl: 0, br: 0, shards: 100, spawns: 0, lv: {}, ru: okRunes(o.runes), rx: okTree(o.tree), c: {}, tm: {},
      grid: Array(SLOTS).fill(null), foes: [], ev: [], left: [], spawnT: 0, pause: 1.5, boss: null, met: null, push: null, merges: 0, pools: [], stopAt: -99, dm: {}, ref: 0,
      hero: HEROES.includes(o.hero) ? o.hero : '', hc: 0, fury: 0, guard: 0, pw: okPw(o.pw), hw: Math.max(1, Math.min(HW_MAX, +o.hw || 1))};
  }
  /* Force venue de Runelift (28 déc. 2026, demande du propriétaire) : pw[k] multiplie les dégâts d'un familier (son niveau dans l'appli, l'équipement du héros),
     hw accélère la recharge du pouvoir du héros (son niveau). Sans rien, tout vaut 1 : c'est le joueur de départ, sur qui la vie des monstres est réglée. */
  function okPw(p) { const o = {}; if (p && typeof p === 'object') KEYS.forEach(k => { const v = +p[k]; if (v > 0) o[k] = Math.max(1, Math.min(PW_MAX, v)); }); return o; }
  const power = st => { const L = st.deck.map(k => st.pw[k] || 1); return L.reduce((a, b) => a + b, 0) / L.length; };
  const has = (st, r) => st.deck.some(k => st.ru[k] === r);
  const cost = st => { const n = 10 + Math.round(st.hold ? DU.cs * Math.min(st.spawns, DU.csn) + DU.cs2 * Math.max(0, st.spawns - DU.csn) : 10 * st.spawns); if (st.c.libre) return 0; return !on(st, 'tortue5b') && !st.c.passe ? n : Math.round(n * (on(st, 'tortue5b') ? 1 - Math.min(0.2, 0.05 * count(st, 'tortue')) : 1) * (st.c.passe ? 0.7 : 1)); };
  const lvOf = (st, k) => st.lv[k] || 1;
  /* Renforcer une espèce (niveaux 2 à 5) : +50 % de dégâts par niveau pour tous, et pour les familiers de soutien ou de contrôle leur pouvoir propre monte aussi (lvp = niveaux au-dessus du premier).
     Sans cela, renforcer un familier qui ne frappe presque pas ne servait à rien. */
  const lvp = (st, k) => lvOf(st, k) - 1;
  const lvCost = (st, k) => lvOf(st, k) >= LV_MAX ? null : LV_COST[lvOf(st, k) - 1];
  /* Déchaînement (31 déc. 2026) : dès la vague 5 toutes les cartes étaient au maximum et les Éclats ne servaient plus à rien. Une carte au maximum se touche encore : son espèce attaque deux fois plus vite pendant SUR.T secondes.
     Le prix monte à chaque fois, toutes espèces confondues : le garder pour le Reflet ou un boss est un vrai choix. */
  const SUR = {c: 300, plus: 150, T: 8};
  const surCost = st => SUR.c + SUR.plus * (st.surN || 0);
  function surge(st, k) { if (st.over || !st.deck.includes(k) || lvCost(st, k) != null || (st.sur && st.sur[k] > 0) || st.shards < surCost(st) || !count(st, k)) return false; st.shards -= surCost(st); st.surN = (st.surN || 0) + 1; (st.sur = st.sur || {})[k] = SUR.T; st.ev.push({t: 'surge', k}); return true; }
  const free = st => st.grid.map((u, i) => u ? -1 : i).filter(i => i >= 0);
  const pickK = st => st.deck[Math.floor(st.R() * 5)];

  function spawn(st) {
    const f = free(st), c = cost(st);
    if (st.over || !f.length || st.shards < c) return -1;
    st.shards -= c; st.spawns++; if (st.c.libre) st.c.libre--; else st.c.passe = 0;
    if (on(st, 'tortue10b') && st.spawns % 7 === 0 && c) { st.shards += c; st.ev.push({t: 'gain', i: 7, n: c}); }
    const at = f[Math.floor(st.R() * f.length)];
    st.grid[at] = {k: pickK(st), rk: 1, cd: 0.4, n: 0};
    return at;
  }
  /* Fusion : même rang, et même espèce OU l'un des deux est un Mousselin (greffe) */
  const isCopy = (st, a, b) => !!st.grid[a] && !!st.grid[b] && st.grid[a].k !== st.grid[b].k && (!!FAM[st.grid[a].k].copy || !!FAM[st.grid[b].k].copy);
  const canMerge = (st, a, b) => a !== b && !!st.grid[a] && !!st.grid[b] && !(st.grid[a].nap > 0) && !(st.grid[b].nap > 0) && st.grid[a].rk === st.grid[b].rk && (isCopy(st, a, b) || (st.grid[a].rk < RK_MAX && (st.grid[a].k === st.grid[b].k || !!FAM[st.grid[a].k].graft || !!FAM[st.grid[b].k].graft)));
  /* sur une dalle, une fusion garde l'espèce : c'est là qu'on construit son meilleur frappeur */
  const surDalle = (st, i) => !!(st.dal && DU.dalK && (st.dal.f === i || st.dal.v === i));
  function merge(st, a, b) {
    if (st.over || !canMerge(st, a, b)) return false;
    if (isCopy(st, a, b)) {   /* Lutin : pas de rang gagné, il devient l'autre */
      const lu = FAM[st.grid[a].k].copy ? a : b, o = st.grid[lu === a ? b : a], up = st.ru.lutin === 'malice' && o.rk < RK_MAX && st.R() < 0.25;
      st.grid[lu] = {k: o.k, rk: o.rk + (up ? 1 : 0), cd: 0.4, n: 0, weak: 1}; if (on(st, 'lutin5b')) { st.grid[lu].dash = 6; o.dash = 6; } if (on(st, 'lutin15')) st.grid.forEach(u => { if (u) { u.cd = 0; u.note = Math.max(u.note || 0, 1.5); } }); if (on(st, 'lutin10b')) st.c.passe = 1; if (on(st, 'lutin10a') && st.R() < 0.25) { const fr = free(st); if (fr.length) { const q = fr[Math.floor(st.R() * fr.length)]; st.grid[q] = {k: 'lutin', rk: 1, cd: 0.4, n: 0}; st.ev.push({t: 'grow', i: q}); } }
      if (st.ru.lutin === 'poussiere') { st.shards += 15; st.ev.push({t: 'gain', i: lu, n: 15}); } st.ev.push({t: 'copy', i: lu}); return true;
    }
    st.merges++; const sAt = starAt(st);
    const A = st.grid[a], B = st.grid[b], rk = B.rk + 1, ga = FAM[A.k].graft, gb = FAM[B.k].graft;
    const k = A.k !== B.k ? (ga ? B.k : A.k) : ga || surDalle(st, b) ? A.k : pickK(st);   /* greffe : l'autre garde son espèce ; deux Mousselin : un Mousselin plus haut ; sinon, hasard du groupe */
    let back = 0; [A, B].forEach(u => { if (FAM[u.k].refund) back += FAM[u.k].refund * u.rk * (st.ru[u.k] === 'relique' ? 2 : 1); });
    if (back) { back = Math.round(back * (st.eco || 1)); st.shards += back;   /* comme tout gain d'un rival de duel */ st.ev.push({t: 'gain', i: b, n: back}); }
    const graft = A.k !== B.k, up = graft && st.ru.axolotl === 'greffe' && rk < RK_MAX && st.R() < 0.2;   /* Greffe vive : deux rangs d'un coup */
    st.grid[a] = null; st.grid[b] = {k, rk: rk + (up ? 1 : 0), cd: 0.4, n: 0}; st.ev.push({t: 'fus', a, b, k: A.k, rk: st.grid[b].rk});
    /* L'élan (duel) : une fusion donne un coup de fouet aux quatre voisins de la case d'arrivée, plus long quand le rang est haut. OÙ on fusionne devient un choix (31 déc. 2026, propriétaire : « mes choix changent pas grand-chose »). */
    if (st.hold) around(b).forEach(j => { const v = st.grid[j]; if (v) v.fou = Math.max(v.fou || 0, DU.fouT + 0.5 * st.grid[b].rk); }); if (up) st.ev.push({t: 'up', i: b});
    feed(st, b, sAt, sAt === a || sAt === b, k === st.vd);
    if (graft && st.ru.axolotl === 'bouture' && st.R() < 0.35) { st.grid[a] = {k: 'axolotl', rk: 1, cd: 0.4, n: 0}; st.ev.push({t: 'grow', i: a}); }   /* Bouture : un petit repousse sur la case laissée */
    if (graft && on(st, 'axolotl5a')) st.grid[b].dash = 6;
    if (graft && on(st, 'axolotl15') && bump(st, 'greffe') % 4 === 0) { const L = st.grid.map((u, i) => u && i !== b && u.rk < RK_MAX ? i : -1).filter(i => i >= 0); if (L.length) { const i = L[Math.floor(st.R() * L.length)]; st.grid[i].rk++; st.ev.push({t: 'up', i}); } }
    if (A.k === 'parasite' && B.k === 'parasite' && on(st, 'parasite5a')) st.merges += 2;
    if (on(st, 'parasite10b')) st.grid.forEach(u => { if (u && u.k === 'parasite') u.cd = 0; });
    if (on(st, 'lion10b')) st.grid.forEach(u => { if (u && u.k === 'lion') { u.cd = 0; u.note = 1.5; } });
    if ((A.k === 'panthere' || B.k === 'panthere') && on(st, 'panthere10a')) st.foes.slice().forEach(f => { if (f.hp > 0 && f.psnT > 0) hurt(st, f, f.psn * 3, -1, f.psnK); });
    if (on(st, 'parasite15') && st.grid.some(u => u && u.k === 'parasite')) { if (bump(st, 'rouille') % 8 === 0) { st.c.essaim = 4; const i = st.grid.findIndex(u => u && u.k === 'parasite'); st.ev.push({t: 'arbre', k: 'parasite', i, all: 1}); } }
    if ((A.k === 'panda' || B.k === 'panda') && on(st, 'panda10b')) st.grid.forEach(u => { if (u && u.k === 'panda') { u.cd = 0; u.note = 2; } });
    return true;
  }
  /* Lâcher le familier a sur le familier b : c'est celui qu'on TIENT qui décide (28 déc. 2026 : un Rouillard glissé sur un Lutin se faisait copier, sur un Mousselin il fusionnait).
     Rend l'action à faire : 'swap', 'eat', 'merge' (fusion, greffe ou copie) ou ''. Deux pareils du même rang fusionnent toujours. */
  function drop(st, a, b) {
    const A = st.grid[a], B = st.grid[b]; if (st.over || a === b || !A || !B) return '';
    const F = FAM[A.k], same = A.k === B.k && A.rk === B.rk && canMerge(st, a, b);
    if (same) return 'merge';
    if (F.swap) return canSwap(st, a, b) ? 'swap' : canMerge(st, a, b) ? 'merge' : '';
    if (F.eat) return canEat(st, a, b) ? 'eat' : canMerge(st, a, b) ? 'merge' : '';
    return canMerge(st, a, b) ? 'merge' : canSwap(st, a, b) ? 'swap' : '';
  }
  /* Rouillard : change de place avec n'importe quel familier, ou va sur une case vide */
  const napping = u => !!u && u.nap > 0;
  const canSwap = (st, a, b) => a !== b && a >= 0 && b >= 0 && a < SLOTS && b < SLOTS && !!st.grid[a] && ((!!FAM[st.grid[a].k].swap) || (!!st.grid[b] && !!FAM[st.grid[b].k].swap)) && (!st.grid[b] || st.grid[b].rk === st.grid[a].rk) && !napping(st.grid[a]) && !napping(st.grid[b]);
  function swap(st, a, b) {
    if (st.over || !canSwap(st, a, b)) return false;
    const A = st.grid[a], B = st.grid[b]; st.grid[a] = B; st.grid[b] = A; A.cd = Math.max(A.cd, 0.3); if (B) B.cd = Math.max(B.cd, 0.3);
    [A, B].forEach(u => { if (u && u.age) u.age = st.ru.ours === 'souche' ? u.age / 2 : 0; if (u) { if (FAM[u.k].swap) { if (st.ru[u.k] === 'enclume') u.sure = 3; else u.nap = NAP; if (on(st, 'rhino5b')) u.ron = 3; } else { if (on(st, 'rhino10b')) u.rv = 6; delete u.weak; if (st.ru.rhino === 'elan') u.dash = 8; } } });
    if (on(st, 'rhino15') && st.t - (st.c.seisme == null ? -99 : st.c.seisme) >= 6) { st.c.seisme = st.t; st.foes.forEach(f => stunF(f, 1, 0.3)); st.ev.push({t: 'arbre', k: 'rhino', i: b, all: 1}); }   /* un Racinier déplacé repart de zéro */
    return true;
  }
  /* Mange-Rouille : glissé sur un familier de rang égal ou plus petit, il le mange et grossit */
  const canEat = (st, a, b) => a !== b && !!st.grid[a] && !!st.grid[b] && !!FAM[st.grid[a].k].eat && st.grid[b].rk <= st.grid[a].rk + (on(st, 'sanglier10a') ? 1 : 0) && !napping(st.grid[b]);
  function eat(st, a, b) {
    if (st.over || !canEat(st, a, b)) return false;
    const sA = starAt(st), A = st.grid[a], B = st.grid[b]; A.fed = (A.fed || 0) + B.rk * (st.ru.sanglier === 'gloutonnerie' ? 1.5 : 1);
    if (st.ru.sanglier === 'festin') { const n = 10 * B.rk; st.shards += n; st.ev.push({t: 'gain', i: a, n}); }
    st.grid[b] = null; if (on(st, 'sanglier5b')) A.dash = 6; if (on(st, 'sanglier10b') && bump(st, 'repas') % 3 === 0) st.grid[b] = {k: pickK(st), rk: 1, cd: 0.4, n: 0};
    st.ev.push({t: 'eat', a, b});
    if (st.vd === 'sanglier' && a === sA) { const n = Math.round(VK.miam * B.rk * (st.eco || 1)); st.shards += n; st.ev.push({t: 'gain', i: a, n}); }   /* chaque bouchée rend de quoi réinvoquer */
    if (st.vd === 'sanglier' && a === sA && !(st.br > 0)) { if (ready(st)) { st.br = VD.T; st.fl = VD.max; st.ev.push({t: 'brasier', i: a, a: b}); } else { const n = Math.min(VD.max - st.fl, B.rk); st.fl += n; st.ev.push({t: 'flam', i: a, a: b, n, full: st.fl >= VD.max}); } }
    return true;
  }
  /* Pouvoir du héros : prêt quand st.hc atteint 1 */
  const heroReady = st => !st.over && st.hc >= 1;
  function heroCast(st) {
    if (!heroReady(st)) return false;
    const h = st.hero, live = st.foes.filter(f => f.hp > 0).sort((a, b) => b.p - a.p), base = hpW(st), units = st.grid.map((u, i) => u ? i : -1).filter(i => i >= 0);
    const stun = (f, T) => { f.rootT = Math.max(f.rootT, big(f) ? T * 0.4 : T); };
    if (h === 'g') { if (!live.length) return false; live.forEach((f, j) => { if (j === 0 || Math.abs(f.p - live[0].p) < SPLASH * 2) hurt(st, f, base * (j === 0 ? 6 : 3), -2); }); }
    else if (h === 'r') { if (!live.length) return false; live.forEach(f => { if (live[0].p - f.p < 0.12) stun(f, 3.5); }); }
    else if (h === 'm' || h === '') { st.fury = h === 'm' ? 6 : 4; }
    else if (h === 's') { if (st.lives < LIVES) st.lives++; else st.shards += cost(st); }
    else if (h === 'gm') { if (!live.length) return false; live.forEach(f => { stun(f, 2); hurt(st, f, base * 1.2, -2); }); }
    else if (h === 'gs') { st.guard = 1; }
    else if (h === 'gr') { if (!live.length) return false; live.forEach(f => hurt(st, f, f.hp * (big(f) ? 0.1 : 0.3), -2)); }
    else if (h === 'mr') { if (!live.length) return false; const f = live[0]; hurt(st, f, big(f) ? f.max * 0.15 : f.hp + 1, -2); }
    else if (h === 'rs') { const ok = units.filter(i => st.grid[i].rk < RK_MAX); if (!ok.length) return false; const i = ok[Math.floor(st.R() * ok.length)]; st.grid[i].rk++; st.ev.push({t: 'up', i}); }
    else if (h === 'ms') { const n = Math.round(cost(st) * 2 * (st.eco || 1)); st.shards += n; st.ev.push({t: 'gain', i: units.length ? units[0] : 7, n}); }
    st.hc = 0; st.hn = (st.hn || 0) + 1; st.ev.push({t: 'hero', h}); return true;
  }
  /* Un toucher réveille un familier endormi par un boss */
  function wake(st, i) { const u = st.grid[i]; if (st.over || !u || !(u.sleep > 0)) return false; u.sleep = 0; st.ev.push({t: 'wake', i}); return true; }
  /* Un toucher sur la rangée visée par le vent la retient */
  function hold(st, i) { if (st.over || !st.push || i < 0 || i >= SLOTS || Math.floor(i / COLS) !== st.push.r) return false; const r = st.push.r; st.push = null; st.ev.push({t: 'held', r}); return true; }
  const around = i => { const c = i % COLS, r = Math.floor(i / COLS), o = []; if (c > 0) o.push(i - 1); if (c < COLS - 1) o.push(i + 1); if (r > 0) o.push(i - COLS); if (r < ROWS - 1) o.push(i + COLS); return o; };
  const near = (st, i, k) => { let n = 0; const c = i % COLS, r = Math.floor(i / COLS); [[c - 1, r], [c + 1, r], [c, r - 1], [c, r + 1]].forEach(([x, y]) => { if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return; const u = st.grid[y * COLS + x]; if (u && u.k === k) n++; }); return n; };
  const diags = i => { const c = i % COLS, r = Math.floor(i / COLS), o = []; [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([x, y]) => { if (c + x >= 0 && c + x < COLS && r + y >= 0 && r + y < ROWS) o.push((r + y) * COLS + c + x); }); return o; };
  const count = (st, k) => st.grid.reduce((n, u) => n + (u && u.k === k ? 1 : 0), 0);
  const ranks = st => st.grid.reduce((n, u) => n + (u ? u.rk : 0), 0);
  const hourMax = st => st.ru.loutre === 'sablier' ? 30 : 20;
  /* Ce que la règle d'un familier lui donne en ce moment (0 = rien) : sert à l'écran et aux tests */
  function rule(st, i) {
    const u = st.grid[i]; if (!u) return 0; const C = FAM[u.k];
    if (u.k === 'panda') return near(st, i, 'panda') + (st.ru.panda === 'constellation' ? diags(i).filter(j => st.grid[j] && st.grid[j].k === 'panda').length : 0) + (on(st, 'panda5b') ? [-2, 2].filter(d => i % COLS + d >= 0 && i % COLS + d < COLS && st.grid[i + d] && st.grid[i + d].k === 'panda').length : 0);
    if (C.solo && st.vd === u.k) return starAt(st) === i ? 1 : 0;   /* essai de la vedette : lui seul est vif, une règle à la fois */
    if (C.solo) return near(st, i, u.k) > (st.ru[u.k] === 'solitude' ? 1 : 0) ? 0 : 1;
    if (C.odd) { const n = count(st, u.k); return n === 1 || n === 4 || n === 7 || n === 10 ? 1 : 0; }
    if (C.board) return ranks(st) + (st.ru[u.k] === 'abysse' ? st.grid.reduce((n, x) => n + (x && x.rk >= 3 ? x.rk : 0), 0) : 0) + (on(st, 'lion5b') ? 4 * (count(st, 'lion') - 1) : 0);
    if (C.eat) return u.fed || 0;
    if (C.root) return Math.min(on(st, 'ours5b') ? 30 : 20, Math.floor((u.age || 0) / 4));
    if (C.grow) return Math.min(on(st, 'parasite10a') ? 60 : 40, st.merges + (st.ru.parasite === 'essaim' ? 6 : 0));
    if (C.crowd) return st.foes.filter(f => f.hp > 0).length >= (st.ru.globelin === 'tempete' ? 4 : C.crowd) ? 1 : 0;
    if (C.parity) return count(st, u.k) % 2 ? 1 : 2;   /* 1 = impair (zone), 2 = pair (rapide) */
    if (C.focus) return Math.min(20, u.fc || 0);
    if (C.drum) return u.n % (st.ru.lapin === 'roulement' ? 3 : C.drum);
    if (C.hour) return Math.min(hourMax(st), Math.floor((st.t - (st.wT || 0)) / (on(st, 'loutre5b') ? 1.4 : 2)) + (st.ru.loutre === 'grain' ? 6 : 0));
    if (C.points) { const o = {}; (on(st, 'boussole5b') ? around(i).concat(diags(i)) : around(i)).forEach(j => { const v = st.grid[j]; if (v && v.k !== u.k) o[v.k] = 1; }); return Math.min(4, Object.keys(o).length + (on(st, 'boussole5a') ? 4 - around(i).length : 0)); }
    if (C.flock) return u.rk + (st.ru.cygne === 'nuee' ? 1 : 0);
    if (C.hue) return u.hu || 1;   /* 1 rouge, 2 bleu, 3 jaune */
    return 0;
  }
  function upgrade(st, k) {
    const c = lvCost(st, k);
    if (st.over || c == null || !st.deck.includes(k) || st.shards < c) return false;
    st.shards -= c; st.lv[k] = lvOf(st, k) + 1; return true;
  }

  /* Vagues. Sortes : n normal, f rapide et fragile, e Élite (lent, costaud), b boss, m sbire d'un boss (ne donne rien), x monstre envoyé par le rival pendant un duel,
     p le Reflet d'un duel (ne meurt pas, ne coûte pas de vie : il compte ce qu'il encaisse dans st.ref). */
  const hpOf = w => Math.round(38 * Math.pow(1.17, w - 1) * (1 + w * 0.05));
  /* En duel la vie d'un monstre du flot monte avec le TEMPS de flot écoulé (tau, en secondes) et non par vague, en trois pentes : douce pendant les deux premières vagues (jusqu'à t1 : personne ne doit
     perdre une vie pendant que les plateaux se remplissent), raide jusqu'à t2 (vagues 3 à 5), puis presque plate : la pression vient alors des minuteries qui raccourcissent (les mêmes monstres sortent en 57 s, puis en 22 s).
     Face à un rival de haut niveau les monstres sont plus costauds (hl par niveau au-dessus de hl0, installé entre t1 et t1 + hlt) : les joueurs qui montent frappent deux fois plus fort que les débutants,
     et sans cela leur chemin resterait vide (tout meurt au portail) pendant les deux tiers du duel. Chiffres calés sur les dégâts par seconde mesurés du joueur simulé, débutant et habitué. */
  const hpFlow = (tau, level) => Math.round((DU.h0 + DU.h1 * Math.min(tau, DU.t1) + DU.h2 * Math.max(0, Math.min(tau, DU.t2) - DU.t1) + DU.h3 * Math.max(0, tau - DU.t2)) * (1 + DU.hl * Math.max(0, (level || 0) - DU.hl0) * Math.max(0, Math.min(1, (tau - DU.t1) / DU.hlt))));
  const hpW = st => st.hold ? (st.hpNow || hpFlow(0)) : hpOf(Math.max(1, st.wave));
  const KIND = {n: {hp: 1, spd: 1, e: 5, cost: 1}, f: {hp: 0.45, spd: 1.7, e: 4, cost: 1}, e: {hp: 7, spd: 0.7, e: 30, cost: 2}, b: {hp: 28, spd: 0.42, e: 120, cost: 2}, m: {hp: 0.5, spd: 1.5, e: 0, cost: 1}, x: {hp: 0.55, spd: 1.2, e: 2, cost: 1}, p: {hp: 1, spd: 1, e: 0, cost: 0}, o: {hp: 1.1, spd: 2.6, e: 0, cost: 0}};   /* o : coureur doré, pendant l'attente entre deux vagues d'un duel (DU.orT) ; il ne coûte jamais de vie */
  const big = f => f.type === 'b' || f.type === 'p';
  function newWave(st) {
    const w = ++st.wave; st.left = st.hold ? st.left.slice() : [];   /* en duel, ce qui n'est pas encore sorti du portail reste à sortir */
    if (w % 5 === 0) st.left.push('b');
    else {
      const n = Math.min(24, 6 + Math.floor(w * 0.9));
      for (let j = 0; j < n; j++) st.left.push(w > 1 && j % 3 === 2 ? 'f' : 'n');
      if (w > 2 && w % 5 >= 3) st.left.push('e');
    }
    st.spawnT = 0; st.wT = st.t; waveTree(st); if (w % 5 === 0) bossTree(st); st.ev.push({t: 'wave', w, boss: w % 5 === 0 ? BOSSES[(w / 5 - 1) % BOSSES.length] : ''});
  }
  /* o (duel et moitiés) : hp = vie imposée, spd = vitesse imposée, pow = pouvoir du boss, half = moitié d'un boss dédoublé (sans pouvoir, 1 vie), look = boss dont le Reflet prend l'allure */
  function addFoe(st, type, p, o) {
    const w = st.wave, K = KIND[type], hp = Math.max(1, Math.round(o && o.hp ? o.hp : hpW(st) * K.hp));
    const f = {id: st.nid++, type, hp, max: hp, p: p || 0, spd: 0.052 * (o && o.spd ? o.spd : K.spd) * Math.min(1.5, 1 + w * 0.01), slow: 0, slowT: 0, rootT: 0, psn: 0, psnT: 0, img: Math.floor(st.R() * 1000)};
    if (type === 'b') { if (o && o.half) f.half = 1; else { f.pow = o && o.pow ? o.pow : BOSSES[(Math.max(1, Math.round(w / 5)) - 1) % BOSSES.length]; f.powT = st.hold && w >= DU.dur ? DU.p1 : 3.5; if (f.pow === 'verdict') f.firm = 1; } }
    if (o && o.look) f.look = o.look;
    st.foes.push(f); return f;
  }
  /* src : case du familier qui frappe (−1 : poison, brûlure, flaque ; −2 : héros). k : espèce à qui compter les dégâts quand src ne le dit pas. */
  function hurt(st, f, dmg, src, k) {
    if (f.hp <= 0) return;
    if (f.inkT > 0) dmg *= 1 + (FAM.corbeau.ink + 0.05 * lvp(st, 'corbeau')) * (st.ru.corbeau === 'tache' ? 1.6 : 1);
    if (f.inkT > 0 && big(f) && on(st, 'corbeau10b')) dmg *= 1.16;   /* 25 % de base, 45 % avec Signature */
    if (f.inkT > 0 && src === -1 && on(st, 'corbeau10a')) dmg *= 1.4;
    if (f.vuT > 0) dmg *= 1 + f.vu;   /* fragilisé par une Rune de l'arbre : la plus forte compte, elles ne s'additionnent pas */
    if (f.honT > 0) dmg *= 1.2;   /* Bourdelle « Gelée royale » */
    const who = k || (src >= 0 && st.grid[src] ? st.grid[src].k : src === -2 ? 'hero' : '');
    if (who) st.dm[who] = (st.dm[who] || 0) + (f.type === 'p' ? dmg : Math.min(dmg, f.hp));
    if (f.type === 'p') { st.ref += dmg; return dmg; }   /* le Reflet ne meurt pas */
    f.hp -= dmg;
    if (f.hp <= 0) { killTree(st, f, src, who); st.kills++; const e = Math.round((st.hold ? DU.rew[f.type] * (1 + (f.type === 'e' || f.type === 'b' ? DU.rgb : DU.rg) * (st.wave - 1)) : KIND[f.type].e * (1 + st.wave * 0.04)) * (f.half ? 0.25 : 1) * (st.eco || 1) * lootMul(st, src, f));   /* eco : butin du rival en duel, selon son niveau */ st.shards += e; st.ev.push({t: 'kill', id: f.id, p: f.p, type: f.type, e, src, half: f.half || 0});
      if (f.psnT > 0 && st.ru.panthere === 'peste' && count(st, 'panthere') % 3 === 1) st.foes.forEach(g => { if (g !== f && g.hp > 0 && Math.abs(g.p - f.p) < SPLASH * 1.6) { g.psn = Math.max(g.psn, f.psn); g.psnK = f.psnK; g.psnT = 4; } });
      if (f.pow === 'scission') { for (let j = 0; j < 2; j++) addFoe(st, 'b', Math.max(0.01, f.p + (j ? -0.05 : 0.03)), {half: 1, look: 'scission', hp: f.max * 0.3, spd: 0.75}); st.ev.push({t: 'split', p: f.p}); } }
    return dmg;
  }
  /* Crochelet : ce qu'il achève rapporte plus ; avec « Trousseau », ce que ses voisins achèvent aussi */
  function lootMul(st, src, f) { const u = src >= 0 ? st.grid[src] : null; if (!u) return 1; if (FAM[u.k].loot) return (f && (f.type === 'e' || f.type === 'b') && on(st, 'raton5a') ? 2 : 1) * (1 + (st.ru.raton === 'passe' ? 0.9 : FAM[u.k].loot) + 0.1 * lvp(st, u.k)); return st.ru.raton === 'trousseau' && near(st, src, 'raton') ? 1.25 : 1; }
  /* Phalène « Ailes de cendre » : ses voisins attaquent aussi plus vite. Rouillard « Élan » : celui qu'il vient de déplacer attaque deux fois plus vite. */
  function speedMul(st, i) {
    let m = st.grid[i] && (st.grid[i].dash > 0 || (st.sur && st.sur[st.grid[i].k] > 0)) ? 2 : 1;
    if (st.ru.pegase === 'cendre') around(i).forEach(j => { const u = st.grid[j]; if (u && u.k === 'pegase' && !(u.sleep > 0)) m += 0.06 + 0.02 * (u.rk - 1); });
    if (st.deck.includes('ecureuil') || st.grid.some(u => u && u.k === 'ecureuil')) around(i).concat(st.ru.ecureuil === 'pluie' ? diags(i) : []).forEach(j => { const u = st.grid[j]; if (u && u.k === 'ecureuil' && !(u.sleep > 0)) m += (st.ru.ecureuil === 'jardinier' ? 0.27 : FAM.ecureuil.water) + 0.04 * (u.rk - 1) + 0.03 * lvp(st, 'ecureuil'); });
    const u = st.grid[i]; if (u && u.fou > 0) m *= DU.fou; if (u && st.dal && st.dal.v === i) m *= DU.dal; if (u) { const C = FAM[u.k]; if (C.hour) m += C.hour * rule(st, i); if (C.hue && hueOn(st, u, 3)) m += st.ru.cameleon === 'vernis' ? 1.3 : 1; }
    return m + speedTree(st, i);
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
  /* Pigmente : la couleur h agit-elle en ce moment ? Avec « Mélange », la couleur d'avant reste 2 s de plus */
  const hueOn = (st, u, h) => u.all > 0 || (u.hu || 1) === h || (st.ru.cameleon === 'melange' && u.hp && u.hp === h && u.ht < 2);
  /* Dégâts par seconde d'un familier au rang 1, sa règle comprise : ce que Miroitin copie */
  function force(st, j) { const u = st.grid[j], C = FAM[u.k], r = rule(st, j); return C.d / C.i * (st.pw[u.k] || 1) * (1 + 0.5 * lvp(st, u.k)) * weakOf(st, u) * (1 + (C.board || C.eat || C.root || C.grow || C.focus || C.points || 0) * r); }
  function mirror(st, i) { const L = (on(st, 'paon5b') ? around(i).concat(diags(i)) : around(i)).filter(j => st.grid[j] && st.grid[j].k !== 'paon').map(j => force(st, j)).sort((a, b) => b - a); return L.length ? L[0] * (st.ru.paon === 'facettes' ? 1.1 : FAM.paon.mirror) + (st.ru.paon === 'doubleface' && L[1] ? L[1] * 0.3 : 0) : 0; }
  const shove = (f, d) => { if (big(f) || f.firm) return; f.pu = (f.pu || 0) + 1; f.p = Math.max(0, f.p - d * (f.type === 'e' ? 0.5 : 1) / (1 + 0.3 * f.pu)); };
  /* ---------- Arbre de Runes : tout ce qui n'est pas un simple chiffre changé sur place ---------- */
  const weakOf = (st, u) => !u.weak ? 1 : on(st, 'lutin5a') ? 0.8 : WEAK;
  /* étourdir par une Rune : chaque fois compte un peu moins sur le même monstre, sinon trois familiers de contrôle figent le chemin pour toujours */
  const stunF = (f, T, TB) => { if (f.firm || f.type === 'p' || f.hp <= 0) return; const v = (f.type === 'b' ? TB || 0 : T) / (1 + 0.25 * (f.et || 0)); if (v) f.et = (f.et || 0) + 1; if (v) f.rootT = Math.max(f.rootT, v); };
  const slowF = (f, v, T) => { if (f.hp > 0) { f.slow = Math.max(f.slow, Math.min(0.6, v)); f.slowT = Math.max(f.slowT, T); } };
  const weaken = (f, v, T) => { if (!(f.vuT > 0) || v >= f.vu) { f.vu = v; f.vuT = Math.max(f.vuT || 0, T); } };
  const burn = (f, v, T, k) => { if (f.hp > 0) { f.psn = Math.max(f.psnT > 0 ? f.psn : 0, v); f.psnT = Math.max(f.psnT, T); f.psnK = k; } };
  const nextTo = (st, i, k) => around(i).filter(j => st.grid[j] && st.grid[j].k === k && !(st.grid[j].sleep > 0));
  const sameHue = (st, i) => { const u = st.grid[i]; return st.grid.filter((x, j) => x && j !== i && x.k === 'cameleon' && (x.hu || 1) === (u.hu || 1)).length; };
  /* En duel, monter d'un rang vaut plus que deux petits : sinon personne ne fusionne (3 fusions par minute mesurées avant le 31 déc. 2026) */
  const rkMul = (st, rk) => st.hold ? Math.pow(DU.rm, rk - 1) : 1;
  const baseD = (st, u) => rkMul(st, u.rk) * FAM[u.k].d * (st.pw[u.k] || 1) * (1 + 0.5 * lvp(st, u.k)) * u.rk;
  /* au début de chaque vague, et à l'arrivée d'un boss */
  function waveTree(st) { if (on(st, 'tortue15') && count(st, 'tortue')) { const n = Math.min(100, Math.round(st.shards * 0.25)); if (n) { st.shards += n; st.ev.push({t: 'gain', i: st.grid.findIndex(u => u && u.k === 'tortue'), n}); } } }
  function bossTree(st) { if (on(st, 'pegase15')) st.grid.forEach((u, i) => { if (u && u.k !== 'pegase' && nextTo(st, i, 'pegase').length) u.dash = 6; }); }
  function dmgTree(st, i, u, f, live, rl) {
    const X = s => on(st, u.k + s); let m = 1;
    if (u.k === 'panda') { if (rl >= 3 && X('5a')) m = 1.6; }
    else if (u.k === 'renard') { if (X('5b') && f.hp >= f.max) m = 1.7; }
    else if (u.k === 'rhino') { if (f.rootT > 0 && X('5a')) m = 1.6; }
    else if (u.k === 'fantome') { if (X('5a')) m = 1 + Math.min(0.6, 0.02 * (st.c.acheve || 0)); }
    else if (u.k === 'globelin') { if (!rl && X('5a')) m = 1.6; if (rl && X('10a')) m = 1 + Math.min(0.45, 0.03 * live.length); }
    else if (u.k === 'chauve') { if (X('10b')) m = 1 + 0.07 * (count(st, 'chauve') - 1); }
    else if (u.k === 'loutre') { if (rl >= hourMax(st) && X('5a')) m = 1.3; if (big(f) && X('10b')) m *= 1.25; }
    else if (u.k === 'raton') { if (X('10a')) m = 1.25; }
    else if (u.k === 'phoque') { if (f.slow > 0 && X('5a')) m = 1.35; if (f.rootT > 0 && X('10a')) m *= 2; }
    else if (u.k === 'dragon') { if (f.slow > 0 && f.psnT > 0 && X('10a')) m = 1.45; }
    else if (u.k === 'paon') { if (X('5a')) m = 1 + 0.06 * (count(st, 'paon') - 1); if (X('15')) m *= 1.25; }
    else if (u.k === 'cameleon') { if ((u.ht || 0) < 2 && u.hp && X('5a')) m = 1.6; if (X('5b')) m *= 1 + 0.15 * sameHue(st, i); }
    if (on(st, 'pegase5a') && nextTo(st, i, 'pegase').length >= 2) m *= 1.2;
    if (on(st, 'rhino5b') && u.k !== 'rhino' && around(i).some(j => st.grid[j] && st.grid[j].ron > 0)) m *= 1.4;
    if (on(st, 'ours10a') && u.k !== 'ours' && nextTo(st, i, 'ours').some(j => rule(st, j) >= (on(st, 'ours5b') ? 30 : 20))) m *= 1.15;
    if (on(st, 'boussole10b') && u.k !== 'boussole' && nextTo(st, i, 'boussole').length) m *= 1.1;
    return m;
  }
  function speedTree(st, i) {
    const u = st.grid[i]; if (!u) return 0; const X = s => on(st, u.k + s); let m = 0;
    if (u.k === 'renard') { if (u.em && X('10b')) m = Math.min(0.45, 0.03 * u.em); }
    else if (u.k === 'panthere') { if (X('5b') && !rule(st, i)) m = 0.35; }
    else if (u.k === 'ours') { if (X('5a')) m = Math.min(0.4, 0.02 * rule(st, i)); }
    else if (u.k === 'salamandre') { if (X('5a')) m = Math.min(0.4, 0.02 * (u.fc || 0)); }
    else if (u.k === 'grenouille') { if (X('10b')) m = 0.07 * (count(st, 'grenouille') - 1); }
    else if (u.k === 'raton') { if (X('5b') && st.shards < 60) m = 0.3; }
    else if (u.k === 'roux') { if (X('10b') && st.foes.length >= 6) m = 0.3; }
    else if (u.k === 'cygne') { if (X('10b')) m = 0.05 * u.rk; }
    else if (u.k === 'dragon') { if (X('5b')) m = 0.18; }
    else if (u.k === 'boussole') { if (X('10a') && rule(st, i) >= 4) m = 0.3; }
    if (u.bn > 0 && on(st, 'ourson10b')) m += 0.25;
    if (u.mar > 0) m += 0.25;
    if (u.wat > 0) m += 1;
    if (on(st, 'ecureuil10a')) nextTo(st, i, 'ecureuil').forEach(j => { const o = {}; around(j).forEach(q => { const v = st.grid[q]; if (v && v.k !== 'ecureuil') o[v.k] = 1; }); m += 0.04 * Object.keys(o).length; });
    return m;
  }
  /* un monstre tombe : f est encore dans la liste, sa vie est à zéro ou moins ; who = l'espèce qui l'a battu */
  function killTree(st, f, src, who) {
    if (st.c.creux > 3) return; const u = src >= 0 ? st.grid[src] : null, gain = (n, i) => { n = Math.max(1, Math.round(n * (st.eco || 1))); st.shards += n; st.ev.push({t: 'gain', i: i == null ? src : i, n}); };
    const blast = (part, r, k) => { st.c.creux = (st.c.creux || 0) + 1; st.ev.push({t: 'zone', p: f.p, k}); st.foes.slice().forEach(g => { if (g !== f && g.hp > 0 && Math.abs(g.p - f.p) < SPLASH * r) hurt(st, g, f.max * part, -1, k); }); st.c.creux--; };   /* creux : une réaction en chaîne s'arrête d'elle-même */
    if (who === 'renard' && on(st, 'renard10a') && f.type !== 'b') blast(0.25, 1.3, 'renard');
    if (f.sl > 0 && on(st, 'serpent10a')) { const g = st.foes.filter(x => x !== f && x.hp > 0 && x.type !== 'p').sort((a, b) => Math.abs(a.p - f.p) - Math.abs(b.p - f.p))[0]; if (g) g.sl = (g.sl || 0) + f.sl; }
    if (f.type === 'b' && !f.half && on(st, 'tortue10a')) { const n = Math.min(120, 12 * st.grid.reduce((a, x) => a + (x && x.k === 'tortue' ? x.rk : 0), 0)); if (n) gain(n, st.grid.findIndex(x => x && x.k === 'tortue')); }
    if (u && u.k === 'raton') {
      const n = bump(st, 'vols'); if (on(st, 'raton10b') && n % 12 === 0) gain(25);
      if (on(st, 'raton15') && n % 20 === 0) { st.c.libre = 1; st.ev.push({t: 'arbre', k: 'raton', i: src}); }
    }
    if (u && u.k === 'grenouille' && on(st, 'grenouille15') && st.t - (st.c.lune == null ? -9 : st.c.lune) >= 1) { st.c.lune = st.t; st.grid.forEach(x => { if (x && x.k === 'grenouille' && x !== u) x.cd = 0; }); st.ev.push({t: 'arbre', k: 'grenouille', i: src}); }
  }
  const inkT = st => on(st, 'corbeau5b') ? 9 : 5;
  /* après un coup : d = dégâts du coup, f = la cible */
  function hitTree(st, i, u, f, live, rl, d, h) {
    const X = s => on(st, u.k + s), n = u.n, also = h.hitAlso, zone = h.zone, all = (k, fn) => { live.forEach(g => { if (g.hp > 0) fn(g); }); st.ev.push({t: 'arbre', k, i, all: 1}); };
    if (u.k === 'panda') {
      const miss = rl + 1 - live.length; if (miss > 0 && X('10a')) hurt(st, f, d * 0.4 * miss, i);
      if (X('15') && bump(st, 'etoiles', Math.min(live.length, rl + 1)) >= 120) { st.c.etoiles = 0; all('panda', g => hurt(st, g, baseD(st, u) * 3, i)); }
    } else if (u.k === 'renard') {
      u.em = rl ? (u.em || 0) + 1 : 0;
      if (X('5a')) { const q = st.pools.find(q => q.k === 'renard' && Math.abs(q.p - f.p) < 0.03); if (q) { q.t = 3; q.d = Math.max(q.d, d * 0.35); } else st.pools.push({k: 'renard', p: f.p, t: 3, d: d * 0.35, slow: 0}); }
      if (rl && X('15')) also(live[1], 0.6);
    } else if (u.k === 'axolotl') {
      if (X('10a') && h.was > 0 && st.R() < 0.12) stunF(f, 0.8);
      if (X('5b')) zone(1.3, g => slowF(g, f.slow, 2.2));
      if (X('10b')) { weaken(f, 0.15, 2.2); if (X('5b')) zone(1.3, g => weaken(g, 0.15, 2.2)); }
    } else if (u.k === 'lion') {
      if (X('5a')) weaken(f, 0.2, 4); if (X('10a') && n % 4 === 0) { zone(1.5, g => hurt(st, g, d, i)); st.ev.push({t: 'zone', p: f.p, k: 'lion'}); }
      if (X('15') && rl >= 45 && f.hp > 0 && f.type !== 'p') hurt(st, f, f.hp * (f.type === 'b' ? 0.008 : 0.03), i);
    } else if (u.k === 'panthere') { if (X('15') && f.hp > 0) { f.tp = (f.tp || 0) + 1; if (f.tp % 8 === 0) { const v = f.psn * 2.5; st.ev.push({t: 'zone', p: f.p, k: 'panthere'}); hurt(st, f, v, i); zone(1.5, g => hurt(st, g, v, i)); } } }
    else if (u.k === 'pegase') { if (X('10a')) weaken(f, 0.12, 3); }
    else if (u.k === 'rhino') { if (X('10a') && h.stun) zone(1.4, g => stunF(g, f.rootT, 0.2)); }
    else if (u.k === 'sanglier') { for (let j = 1; X('5a') && j <= Math.min(3, Math.floor(rl / 8)); j++) also(live[j], 0.5); if (X('15') && rl >= 15) zone(1.4, g => hurt(st, g, d * 0.6, i)); }
    else if (u.k === 'ours') { if (X('15') && rl >= (on(st, 'ours5b') ? 30 : 20)) also(live[1], 1); }
    else if (u.k === 'parasite') { if (X('5b') && rl >= 15) zone(1.3, g => hurt(st, g, d * 0.6, i)); }
    else if (u.k === 'chauve') { if (X('5b') && count(st, 'chauve') % 2 === 0) also(live[1], 0.4); }
    else if (u.k === 'salamandre') { if (X('5b') && u.fc > 0 && u.fc % 5 === 0) burn(f, d * 0.4, 4, 'salamandre'); if (X('10a') && u.fc >= 8) also(live[1], 0.6); if (X('10b') && f.hp <= 0) { zone(1.4, g => hurt(st, g, d * 2, i)); st.ev.push({t: 'zone', p: f.p, k: 'salamandre'}); } if (X('15') && u.fc >= 10 && f.hp > 0 && f.type !== 'p') hurt(st, f, f.max * (f.type === 'b' ? 0.003 : 0.015), i); }
    else if (u.k === 'corbeau') { if (X('5a')) live.forEach(g => { if (g.inkT > 0) slowF(g, 0.18, 1.2); }); }
    else if (u.k === 'grenouille') { if (X('5a')) slowF(f, 0.2, 2); if (X('10a') && f.p < 0.34 + (st.hold ? 0.12 : 0)) live.filter(g => g !== f && Math.abs(g.p - f.p) < SPLASH * 2.5).slice(-2).forEach(g => also(g, 0.5)); if (X('5b') && n % 4 === 0) also(live[0], 1); }
    else if (u.k === 'loutre') { if (X('10a') && n % 5 === 0) zone(1.5, g => hurt(st, g, d, i)); if (X('15') && rl >= hourMax(st)) also(live[1], 0.6); }
    else if (u.k === 'chevre') { if (X('5a') && !big(f)) weaken(f, 0.18, 2); if (X('5b')) slowF(f, 0.2, 2); if (X('10b') && !big(f)) zone(0.6, g => stunF(g, 0.4)); }
    else if (u.k === 'phoque') { if (X('15')) { f.gl = (f.gl || 0) + 1; if (f.gl % 8 === 0) stunF(f, 1.5, 0.4); } }
    else if (u.k === 'roux') { if (X('5b')) shove(f, 0.006); if (X('10a')) live.slice(1, -1).forEach(g => { if (g.hp > 0) hurt(st, g, d * 0.15, i); }); if (X('15') && n % 10 === 0) all('roux', g => hurt(st, g, d, i)); }
    else if (u.k === 'cygne') { if (X('5a')) live.slice(0, rl).forEach((g, j) => also(live[j + 1], 0.3)); if (X('5b')) live.slice(0, rl).forEach(g => burn(g, d * 0.2, 3, 'cygne')); if (X('15') && n % 12 === 0) all('cygne', g => hurt(st, g, d, i)); }
    else if (u.k === 'boussole') { if (X('15') && rl >= 4) live.slice(1, 4).forEach(g => also(g, 0.4)); }
    else if (u.k === 'paon') { if (X('10a') && n % 8 === 0) stunF(f, 0.5); if (X('10b')) also(live[1], 0.4); }
    else if (u.k === 'cameleon') { if (X('10a') && hueOn(st, u, 1)) zone(1.3, g => hurt(st, g, d * 0.5, i)); if (X('10b') && hueOn(st, u, 2) && n % 6 === 0) stunF(f, 0.8); }
    if (h.fed && on(st, 'ourson10a')) zone(1.3, g => hurt(st, g, d * 0.4, i));
    if (on(st, 'ecureuil5a') && u.k !== 'ecureuil' && nextTo(st, i, 'ecureuil').length) slowF(f, 0.12, 1.5);
  }
  /* horloges communes à toute une espèce : cinq Globelins ne figent pas cinq fois plus souvent */
  function clockTree(st, dt) {
    const up = st.foes.some(f => f.hp > 0 && f.type !== 'p'), best = k => { let b = -1; st.grid.forEach((u, i) => { if (u && u.k === k && !(u.sleep > 0) && !(u.nap > 0) && (b < 0 || u.rk > st.grid[b].rk)) b = i; }); return b; };
    const every = (id, k, T, fn, always) => { if (!on(st, id)) return; const i = best(k); if (i < 0) return; st.tm[id] = (st.tm[id] || 0) + dt; if (st.tm[id] >= T && (up || always)) { st.tm[id] = 0; fn(i, st.grid[i]); if (always !== 2) st.ev.push({t: 'arbre', k, i, all: always ? 0 : 1}); } };
    every('globelin15', 'globelin', 12, (i, u) => st.foes.slice().forEach(f => { if (f.hp > 0) { slowF(f, 0.4, 3); hurt(st, f, baseD(st, u) * 4, i); } }));
    every('corbeau15', 'corbeau', 12, () => st.foes.forEach(f => { if (f.hp > 0) f.inkT = Math.max(f.inkT || 0, inkT(st)); }));
    every('chevre15', 'chevre', 15, () => st.foes.forEach(f => { if (!big(f) && !f.firm) f.p = Math.max(0, f.p - (f.type === 'e' ? 0.04 : 0.08)); }));
    every('araignee15', 'araignee', 20, () => { const L = st.foes.filter(f => f.hp > 0 && !big(f) && !f.firm).sort((a, b) => b.p - a.p); L.forEach(f => { if (L[0].p - f.p < SPLASH * 1.2) { st.ev.push({t: 'back', id: f.id, p: f.p}); f.back0 = 1; } }); L.forEach(f => { if (f.back0) { f.back0 = 0; f.p = 0; if (on(st, 'araignee5b')) hurt(st, f, f.max * 0.2, -1, 'araignee'); } }); });
    every('ecureuil10b', 'ecureuil', 10, () => st.grid.forEach((u, i) => { if (u && u.k !== 'ecureuil' && nextTo(st, i, 'ecureuil').length) u.wat = 2; }), 1);
    every('ecureuil15', 'ecureuil', 40, i => { const L = around(i).filter(j => st.grid[j] && st.grid[j].rk < 4).sort((a, b) => st.grid[a].rk - st.grid[b].rk); if (L.length) { st.grid[L[0]].rk++; st.ev.push({t: 'up', i: L[0]}); } }, 1);
    if (on(st, 'chauve10a') || on(st, 'chauve15')) { const n = count(st, 'chauve'); if (st.c.vit != null && n !== st.c.vit && n) { if (on(st, 'chauve10a')) st.grid.forEach(u => { if (u && u.k === 'chauve') u.dash = Math.max(u.dash || 0, 4); }); if (on(st, 'chauve15') && up) { let v = 0; st.grid.forEach(u => { if (u && u.k === 'chauve') v += baseD(st, u) * 2; }); st.foes.slice().forEach(f => hurt(st, f, v, -1, 'chauve')); st.ev.push({t: 'arbre', k: 'chauve', i: st.grid.findIndex(u => u && u.k === 'chauve'), all: 1}); } } st.c.vit = n; }
    if (st.c.essaim > 0) { st.c.essaim -= dt; let v = 0; st.grid.forEach(u => { if (u && u.k === 'parasite') v += baseD(st, u); }); st.foes.slice().forEach(f => hurt(st, f, v * 1.5 * dt, -1, 'parasite')); }
    if (on(st, 'abeille10b')) every('abeille10b', 'abeille', 8, (i, u) => { const f = st.foes.filter(f => f.hp > 0 && f.inH > 0).sort((a, b) => b.p - a.p)[0]; if (f) { hurt(st, f, baseD(st, u) * 6, i); st.ev.push({t: 'hit', i, id: f.id, d: Math.round(baseD(st, u) * 6), cr: true, k: 'abeille'}); } else st.tm.abeille10b = 7; }, 2);
  }
  function attack(st, i, u, live) {
    const C = FAM[u.k], ru = st.ru[u.k], mul = (1 + 0.5 * (lvOf(st, u.k) - 1)) * weakOf(st, u) * rkMul(st, u.rk) * (st.dal && st.dal.f === i ? DU.dal : 1);   /* le rang change la vitesse d'attaque (voir la fin de attack) et, en duel, un peu la force : rkMul */
    let f = C.big ? live.reduce((a, b) => b.hp > a.hp ? b : a) : C.ink ? (live.find(g => !(g.inkT > 0)) || live[0]) : C.early ? live[live.length - 1] : u.k === 'raton' && on(st, 'raton10a') ? live.reduce((a, b) => b.hp < a.hp ? b : a) : u.k === 'araignee' && on(st, 'araignee10b') ? live.find(g => g.type === 'e') || live[0] : live[0];
    if (C.focus) { if (u.ft === f.id) u.fc = (u.fc || 0) + (st.ru.salamandre === 'meche' ? 2 : 1); else { u.fc = st.ru.salamandre === 'cire' ? Math.floor((u.fc || 0) / 2) : 0; u.ft = f.id; } }
    const rl = rule(st, i), was = f.slow, fed = u.bn > 0; let stunned = false;
    let d = C.d * (st.pw[u.k] || 1) * mul * dmgAura(st, i) * (C.board ? 1 + C.board * rl : 1) * (C.eat ? 1 + C.eat * rl : 1) * (C.root ? 1 + C.root * rl : 1) * (C.grow ? 1 + (ru === 'mue' ? 0.08 : C.grow) * rl : 1) * (C.focus ? 1 + C.focus * rl : 1) * (C.parity ? (rl === 1 ? 1.5 : 0.8) : 1) * dmgTree(st, i, u, f, live, rl) * starMul(st, i, u), cr = false; u.n++;
    if (ru === 'lien') d *= 1 + 0.15 * rl;
    if (u.bn > 0) { u.bn--; d *= 2; }
    if (u.rv > 0) { u.rv--; d *= 2; }                     /* Rouillard « Relève » */                     /* brioche de Fournelot */
    if (u.note) { d *= u.note; if (u.cl) { d *= CRIT_X; cr = true; u.cl = 0; } if (u.nb > 0) u.nb--; else u.note = 0; }              /* note de Harpelune */
    if (C.early) d *= 1 + (ru === 'phare' ? 1.8 : C.early) * (1 - f.p);
    if (C.points) d *= 1 + (ru === 'rose' ? 0.42 : C.points) * rl;
    if (C.mirror) d = Math.max(d, mirror(st, i) * C.i * dmgAura(st, i) * (1 + 0.1 * lvp(st, u.k)));
    if (C.hue && hueOn(st, u, 1)) d *= ru === 'vernis' ? 2.3 : 2;
    if (C.ends && ru === 'courant') d *= 1 + 0.05 * Math.min(12, Math.max(0, live.length - 2));
    const crush = C.crush && st.R() < C.crush + 0.02 * lvp(st, u.k) + (u.arm || 0); if (C.crush && on(st, 'blaireau5b')) u.arm = crush ? 0 : (u.arm || 0) + 0.05; if (crush) { d *= (ru === 'massue' ? 4.2 : 3) * (on(st, 'blaireau15') ? 1.6 : 1); if (on(st, 'blaireau15')) f = live.reduce((a, b) => b.hp > a.hp ? b : a); st.ev.push({t: 'crush', id: f.id, i}); }
    const drum = C.drum && rl === (ru === 'roulement' ? 3 : C.drum) - 1; if (drum) { d *= (ru === 'grossecaisse' ? 3 : 2.4) * (on(st, 'lapin10a') ? 1 + Math.min(0.6, 0.06 * (u.cres = (u.cres || 0) + 1)) : 1); if (on(st, 'lapin5a')) around(i).forEach(j => { if (st.grid[j]) st.grid[j].mar = 2; }); if (on(st, 'lapin15')) st.grid.forEach(x => { if (x && x !== u && x.k === 'lapin' && rule(st, st.grid.indexOf(x)) !== (ru === 'roulement' ? 2 : C.drum - 1)) x.n++; }); }   /* rl compte les coups d'avant : le dernier du compte résonne */
    if (!cr && st.R() < CRIT + (on(st, 'pegase5b') && nextTo(st, i, 'pegase').length ? 0.1 : 0) + (rl === 1 && u.k === 'chauve' && on(st, 'chauve5a') ? 0.2 : 0) + (fed && on(st, 'ourson5a') ? 0.3 : 0)) { d *= CRIT_X; cr = true; }
    st.ev.push({t: 'hit', i, id: f.id, d: Math.round(d), cr, k: u.k});
    hurt(st, f, d * (C.flock && on(st, 'cygne10a') ? 1.45 : C.crowd && rl && was > 0 && on(st, 'globelin10b') ? 1.35 : 1), i);
    if (C.splash) { const big = (ru === 'flambee' && rl) || (st.br > 0 && u.k === st.vd); live.forEach(g => { if (g !== f && Math.abs(g.p - f.p) < SPLASH * (big ? 1.7 : 1)) hurt(st, g, d * (big ? 0.8 : C.splash), i); }); }
    const hitAlso = (g, k) => { if (g && g !== f && g.hp > 0) { st.ev.push({t: 'hit', i, id: g.id, d: Math.round(d * k), cr: false, k: u.k, x: 1}); hurt(st, g, d * k, i); } };
    const zone = (r, fn) => live.forEach(g => { if (g !== f && g.hp > 0 && Math.abs(g.p - f.p) < SPLASH * r) fn(g); });
    const chill = (g, v, T) => { if (g.hp > 0) { g.slow = Math.max(g.slow, Math.min(0.6, v)); g.slowT = Math.max(g.slowT, T); } };
    if (C.early && ru === 'luciole') hitAlso(live[live.length - 2], 0.6);
    if (drum) { zone(ru === 'grossecaisse' ? 2.2 : 1.3, g => hurt(st, g, d * 0.7, i)); st.ev.push({t: 'zone', p: f.p, k: u.k}); if (on(st, 'lapin5b')) stunF(f, 0.5); if (on(st, 'lapin10b')) { hurt(st, f, d * 0.4, i); zone(ru === 'grossecaisse' ? 2.2 : 1.3, g => hurt(st, g, d * 0.28, i)); } }
    if (C.puff && f.hp > 0) { const v = (ru === 'bourrasque' ? 1.8 : 1) * (C.puff + 0.004 * lvp(st, u.k)) * (on(st, 'chevre10a') ? 1 + f.p : 1); shove(f, v); if (ru === 'accordeon') zone(1.4, g => shove(g, v)); }
    if (C.frost) { const v = C.frost + 0.04 * (u.rk - 1) + 0.03 * lvp(st, u.k); const T = on(st, 'phoque5b') ? 4 : 2; chill(f, v, T); zone(ru === 'blizzard' ? 2.6 : 1.3, g => chill(g, v, T)); if (ru === 'verglas' && f.hp > 0 && !big(f) && !f.firm && st.R() < 0.15) f.rootT = Math.max(f.rootT, 0.7); }
    if (C.ends && live.length > 1) { hitAlso(live[live.length - 1], on(st, 'roux5a') ? 1.5 : 1); if (ru === 'cerfvolant' && live.length > 2) hitAlso(live[live.length >> 1], 0.7); }
    if (C.seal && f.hp > 0) { f.sl = (f.sl || 0) + 1; if (f.sl >= (ru === 'sceau' ? 5 : C.seal)) { f.sl = 0; const edit = on(st, 'serpent15') && bump(st, 'edit') % 6 === 0, sticky = on(st, 'serpent5a'); if (sticky) chill(f, 0.35, 2); hurt(st, f, d * (on(st, 'serpent5b') ? 7 : 5), i); zone(edit ? 99 : on(st, 'serpent10b') ? 3.2 : 1.6, g => { if (sticky) chill(g, 0.35, 2); hurt(st, g, d * 3, i); if (ru === 'paraphe' && g.hp > 0) g.sl = (g.sl || 0) + 2; }); st.ev.push({t: 'zone', p: f.p, k: u.k}); } }
    if (C.flock) live.slice(1, rl).forEach(g => hitAlso(g, ru === 'pliage' ? 0.9 : C.flock));
    if (C.points && ru === 'cardinal' && rl >= 4) hitAlso(live[1], 0.6);
    if (C.brew) { const pier = on(st, 'dragon15') && u.n % 8 === 0, q = on(st, 'dragon5a') ? u.n % 3 : Math.floor(st.R() * 3), all = pier || (ru === 'doubledose' && st.R() < 0.25), wide = on(st, 'dragon10b'), z = (ru === 'distille' ? 1.4 : 1) * (on(st, 'dragon5a') ? 1.25 : 1) * (pier ? 2 : 1);
      if (all || q === 0) { zone(1.5, g => hurt(st, g, d * 0.7 * z, i)); st.ev.push({t: 'zone', p: f.p, k: 'dragon'}); } if (all || q === 1) { chill(f, 0.3 * z, 2.2); if (wide) zone(1.4, g => chill(g, 0.3 * z, 2.2)); } if ((all || q === 2) && f.hp > 0) { f.psn = Math.max(f.psn, d * 0.45 * z); f.psnT = 3; f.psnK = 'dragon'; if (wide) zone(1.4, g => burn(g, d * 0.45 * z, 3, 'dragon')); } }
    if (C.hue && hueOn(st, u, 2)) chill(f, (ru === 'vernis' ? 0.45 : 0.35) + 0.02 * lvp(st, u.k), 2.2);
    if (C.slow) { f.slow = Math.max(f.slow, Math.min(0.6, C.slow + 0.05 * (u.rk - 1) + 0.03 * lvp(st, u.k))); f.slowT = 2.2; }
    if (C.parity && rl === 1) live.forEach(g => { if (g !== f && g.hp > 0 && Math.abs(g.p - f.p) < SPLASH * (ru === 'rosace' ? 2.4 : 1.5)) hurt(st, g, d * 0.7, i); });
    if (C.ink && f.hp > 0) { f.inkT = inkT(st); if (ru === 'encrier') live.forEach(g => { if (g !== f && g.hp > 0 && Math.abs(g.p - f.p) < SPLASH) g.inkT = inkT(st); }); }
    if (C.back && f.hp > 0 && !big(f) && !f.sent && st.R() < (u.pat || 0) + ((ru === 'toile' ? 0.16 : C.back) + 0.02 * lvp(st, u.k) + (on(st, 'araignee10a') ? 0.03 * near(st, i, 'araignee') : 0)) * (f.type === 'e' && !on(st, 'araignee10b') ? 0.5 : 1)) { st.ev.push({t: 'back', id: f.id, p: f.p}); f.p = 0; f.sent = 1; u.pat = -0.02; if (on(st, 'araignee5b')) hurt(st, f, f.max * 0.2, i); if (ru === 'pelote') { f.slow = Math.max(f.slow, 0.4); f.slowT = 4; } }
    if (C.back && on(st, 'araignee5a')) u.pat = Math.max(0, (u.pat || 0) + 0.02); else if (C.back) u.pat = 0;
    if (C.crowd && rl) live.forEach(g => { if (g !== f && g.hp > 0) { st.ev.push({t: 'hit', i, id: g.id, d: Math.round(d), cr: false, k: u.k, x: 1}); hurt(st, g, d * (g.slow > 0 && on(st, 'globelin10b') ? 1.35 : 1), i); if (on(st, 'globelin5b')) shove(g, 0.006); if (ru === 'gel') { g.slow = Math.max(g.slow, 0.3); g.slowT = 2; } } });
    if (C.exec && on(st, 'fantome10b')) hitAlso(live[1], 1);
    if (C.exec) (on(st, 'fantome10b') ? [f, live[1]] : [f]).forEach(f => { if (!f || f.hp <= 0 || f.type === 'p' || !(f.hp / f.max < ((ru === 'faucheuse' ? 0.26 : C.exec) + 0.015 * lvp(st, u.k)) * (f.type === 'b' || f.type === 'e' ? (on(st, 'fantome10a') ? 0.72 : 0.5) : 1))) return; const boom = f.max * 0.3, at = f.p; st.ev.push({t: 'exec', id: f.id, i}); hurt(st, f, f.hp + 1, i);
      const n = bump(st, 'acheve'); if (on(st, 'fantome5b')) { const q = Math.max(1, Math.round(2 * (st.eco || 1))); st.shards += q; st.ev.push({t: 'gain', i, n: q}); }
      if (on(st, 'fantome15') && n % 20 === 0) { st.foes.slice().forEach(g => { if (g !== f && g.hp > 0 && g.type !== 'p') hurt(st, g, g.hp * (g.type === 'b' ? 0.05 : 0.2), i); }); st.ev.push({t: 'arbre', k: 'fantome', i, all: 1}); } if (ru === 'eclat') live.forEach(g => { if (g !== f && g.hp > 0 && Math.abs(g.p - at) < SPLASH * 1.6) hurt(st, g, boom, i); }); });
    if (u.k === 'panda' && rl) live.slice(1, 1 + rl).forEach(g => { if (g.hp > 0) { st.ev.push({t: 'hit', i, id: g.id, d: Math.round(d), cr: false, k: u.k, x: 1}); hurt(st, g, d, i); } });
    /* Suiron vedette, compte juste : son venin éclabousse les voisins de la cible */
    if (st.vd === 'panthere' && u.k === 'panthere' && st.jus) live.forEach(g => { if (g !== f && g.hp > 0 && Math.abs(g.p - f.p) < SPLASH * 1.6) hurt(st, g, d * 0.6, i); });
    if (C.poison && f.hp > 0) { const base = C.poison * mul * u.rk * (st.vd === u.k ? starMul(st, i, u) * 0.7 : 1) * (st.vd === u.k ? 1 : rl ? (ru === 'venin' ? 3.5 : C.odd) : 1) * (on(st, 'panthere5a') ? 1 + 0.08 * Math.min(10, f.pc = f.psnT > 0 ? (f.pc || 0) + 1 : 0) : 1); f.psn = Math.max(f.psn, base); f.psnT = 4; f.psnK = u.k; }
    if (C.stun && f.hp > 0) { const sure = u.sure > 0; if (sure) u.sure--; if (sure || st.R() < C.stun + 0.03 * (u.rk - 1) + 0.02 * lvp(st, u.k)) { f.rootT = (f.type === 'b' ? 0.2 : 0.6) * (sure ? 2 : 1); stunned = true; } }
    if (ru === 'ressac' && rl >= 25) live.filter(g => g !== f && g.hp > 0).slice(0, 1).forEach(g => { { st.ev.push({t: 'hit', i, id: g.id, d: Math.round(d * 0.4), cr: false, k: u.k, x: 1}); hurt(st, g, d * 0.4, i); } });
    if (crush) { if (on(st, 'blaireau5a')) burn(f, d * 0.12, 3, 'blaireau'); if (on(st, 'blaireau10a')) { zone(1.5, g => hurt(st, g, d * 0.5, i)); st.ev.push({t: 'zone', p: f.p, k: 'blaireau'}); } if (on(st, 'blaireau10b')) stunF(f, 0.8, 0.25); }
    hitTree(st, i, u, f, live, rl, d, {hitAlso, zone, was, fed, stun: stunned});
    return C.i * (C.solo && rl ? C.solo : 1) * (C.parity ? (rl === 1 ? 1.5 : 0.6) : 1) * (C.parity && rl === 2 && ru === 'eclats' ? 0.8 : 1) / u.rk * (crush && ru === 'rebond' ? 0.4 : 1);
  }
  /* Un boss abattu avant la fin de son attaque ne la termine pas (31 déc. 2026, propriétaire : « si tu le tues avant, ça s'annule ») : la case visée, la rangée poussée, le verdict et le chaos tombent.
     Tant qu'un autre boss du même pouvoir marche encore, rien n'est annulé. (La fièvre se guérit déjà plus bas.) */
  function menace(st) {
    if (!st.men) return; const L = [];
    Object.keys(st.men).forEach(pow => {
      if (st.foes.some(f => f.pow === pow && f.hp > 0)) return; delete st.men[pow];
      if (pow === 'meteore' && st.met) { L.push(st.met.i); st.met = null; }
      else if (pow === 'pousse' && st.push) { for (let c = 0; c < COLS; c++) if (st.grid[st.push.r * COLS + c]) L.push(st.push.r * COLS + c); st.push = null; }
      else if (pow === 'verdict' || pow === 'chaos' || pow === 'dodo') { const q = pow === 'verdict' ? 'doom' : pow === 'dodo' ? 'sleep' : 'mark'; st.grid.forEach((u, i) => { if (u && u[q] > 0) { u[q] = 0; L.push(i); } }); }
    });
    if (L.length) st.ev.push({t: 'sauve', L});
  }
  function bossPower(st, f) {
    (st.men = st.men || {})[f.pow] = 1; bossCast(st, f); if (st.hold) f.powT *= plein(st) ? DU.pw2 : DU.pw;   /* en duel il y a un boss à chaque vague : doux aux vagues 1 et 2, ils frappent à plein régime ensuite (31 déc. 2026 : les ignorer ne coûtait rien) */
  }
  /* Règle unique dès la vague DU.dur (31 déc. 2026) : une attaque de boss qu'on n'a pas contrée coûte UN RANG (un rang 1 disparaît). Contrer : réveiller, retenir la rangée, fusionner le marqué ou le malade, vider la case, ou abattre le boss avant. */
  function perdRang(st, i) { const u = st.grid[i]; if (!u || !plein(st)) return false; st.rl = (st.rl || 0) + 1; if (u.rk <= 1) { st.grid[i] = null; st.ev.push({t: 'judged', i, lost: 1}); return true; } u.rk--; st.ev.push({t: 'judged', i}); return false; }
  const plein = st => !!st.hold && st.wave >= DU.dur;
  function bossCast(st, f) {
    const idx = st.grid.map((u, i) => u ? i : -1).filter(i => i >= 0);
    if (on(st, 'pegase10b') && f.pow !== 'scission') st.grid.forEach((u, i) => { if (u && u.k !== 'pegase' && nextTo(st, i, 'pegase').length) { u.cd = 0; u.note = Math.max(u.note || 0, 2); } });
    const take = n => { const o = []; for (let j = 0; j < n && idx.length; j++) o.push(idx.splice(Math.floor(st.R() * idx.length), 1)[0]); return o; };
    if (f.pow === 'dodo') { take(plein(st) ? 3 : 2).forEach(i => { st.grid[i].sleep = plein(st) ? DU.dodoT : 7; st.ev.push({t: 'sleep', i}); }); f.powT = 6; }
    else if (f.pow === 'meute') { for (let j = 0; j < (plein(st) ? 5 : 3); j++) addFoe(st, 'm', Math.max(0, f.p - 0.02 * j)); st.ev.push({t: 'meute', id: f.id}); f.powT = 5; }
    else if (f.pow === 'meteore') { if (idx.length && !st.met) { const top = idx.reduce((a, b) => st.grid[b].rk > st.grid[a].rk ? b : a); st.met = {i: top, t: MET_T}; st.ev.push({t: 'aim', i: top}); } f.powT = 6.5; }
    else if (f.pow === 'verdict') { take(Math.min(5, Math.ceil(idx.length / 2))).forEach(i => { st.grid[i].doom = DOOM_T; st.ev.push({t: 'doom', i}); }); f.powT = 16; }
    else if (f.pow === 'pousse') { const rows = [0, 1, 2].filter(r => idx.some(i => Math.floor(i / COLS) === r)); if (!st.push && rows.length) { st.push = {r: rows[Math.floor(st.R() * rows.length)], dir: st.R() < 0.5 ? 1 : -1, t: PUSH_T}; st.ev.push({t: 'gust', r: st.push.r, dir: st.push.dir}); } f.powT = 6.5; }
    else if (f.pow === 'fievre') { const ok = idx.filter(i => !(st.grid[i].sick > 0) && !st.grid[i].imm); if (ok.length) { const i = ok[Math.floor(st.R() * ok.length)]; st.grid[i].sick = SICK_T; st.grid[i].sp = 0; st.fev = 1; st.ev.push({t: 'sick', i}); } f.powT = 7; }
    else if (f.pow === 'scission') f.powT = 99;   /* son pouvoir joue à sa mort (hurt) */
    else { take(3).forEach(i => { st.grid[i].mark = MARK_T; st.ev.push({t: 'mark', i}); }); f.powT = 8; }
  }

  function step(st, dt) {
    if (st.over) return st;
    st.t += dt;
    if (st.wave > 0 && st.hc < 1) st.hc = Math.min(1, st.hc + dt * (st.hw || 1) * (0.6 + 0.05 * st.grid.filter(Boolean).length) / HERO_T);
    if (st.fury > 0) st.fury -= dt;
    clockTree(st, dt);
    if (!st.hold && !st.left.length && !st.foes.length) { st.pause -= dt; if (st.pause <= 0) { newWave(st); st.pause = 2.5; } }   /* en duel (hold), c'est duelStep qui lance les vagues */
    if (st.left.length) { st.spawnT -= dt; if (st.spawnT <= 0) { addFoe(st, st.left.shift()); st.spawnT = 0.85; } }
    if (st.pools.length) { st.pools.forEach(q => { q.t -= dt;
      if (q.trap) { const f = st.foes.find(g => g.hp > 0 && g.type !== 'p' && g.p >= q.p - 0.004 && g.p < q.p + 0.05); if (f) { q.t0 = q.t; q.t = 0; st.ev.push({t: 'zone', p: q.p, k: 'taupe'}); st.foes.slice().forEach(g => { if (g.hp > 0 && Math.abs(g.p - f.p) < SPLASH * (on(st, 'taupe5a') ? 2.7 : 1.7)) { hurt(st, g, q.d * (on(st, 'taupe5b') ? 1 + Math.min(1, 0.1 * (14 - q.t0)) : 1) * (on(st, 'taupe10b') && (g.type === 'e' || g.type === 'b') ? 1.8 : 1), -1, 'taupe'); if (on(st, 'taupe10a')) slowF(g, 0.4, 3); if (q.stun && g.hp > 0 && !g.firm) g.rootT = Math.max(g.rootT, big(g) ? 0.3 : 1); } }); } return; }
      st.foes.forEach(f => { if (f.hp > 0 && Math.abs(f.p - q.p) < SPLASH * 1.3 * (q.w || 1)) { if (q.k === 'abeille') { f.inH = 0.2; if (on(st, 'abeille15') && !q.vu.includes(f.id)) { q.vu.push(f.id); stunF(f, 0.8, 0.2); } } hurt(st, f, q.d * dt, -1, q.k || 'herisson'); if (q.slow && f.hp > 0) { f.slow = Math.max(f.slow, q.k ? q.slow : 0.25); f.slowT = 0.5; if (q.gel) f.honT = 0.5; } } }); if (!q.k) { if (on(st, 'herisson5b')) q.d *= 1 + 0.25 * dt; if (q.t <= 0 && on(st, 'herisson10b')) { st.ev.push({t: 'zone', p: q.p, k: 'herisson'}); st.foes.slice().forEach(f => { if (f.hp > 0 && Math.abs(f.p - q.p) < SPLASH * 1.8 * (q.w || 1)) hurt(st, f, q.d * 2, -1, 'herisson'); }); } } }); st.pools = st.pools.filter(q => q.t > 0); }
    st.foes.forEach(f => {
      if (f.inkT > 0) f.inkT -= dt; if (f.honT > 0) f.honT -= dt; if (f.vuT > 0) f.vuT -= dt; if (f.inH > 0) f.inH -= dt;
      if (f.psnT > 0) { f.psnT -= dt; hurt(st, f, f.psn * dt, -1, f.psnK); if (f.hp > 0 && f.psnK === 'panthere') { if (on(st, 'panthere10b')) slowF(f, 0.15, 0.3); } if (f.hp <= 0) return; }
      if (f.type === 'p') { f.p = Math.min(0.92, f.p + f.spd * dt); return; }   /* le Reflet avance sans rien craindre ; duelStep le retire */
      if (f.pow && (f.powT -= dt * (f.slow > 0 && on(st, 'phoque10b') ? 0.7 : 1)) <= 0) bossPower(st, f);
      if (f.firm) { f.rootT = 0; f.slow = 0; f.slowT = 0; }
      if (f.rootT > 0) { f.rootT -= dt; return; }
      if (f.slowT > 0) f.slowT -= dt; else f.slow = 0;
      f.p += f.spd * (1 - f.slow) * dt * (st.hold && f.p < Math.min(DU.rue, 0.15 * (st.wave - 1)) && FLOW[f.type] ? DU.rueK : 1);
      if (f.p >= 1) { f.hp = 0; if (f.type === 'b') st.bossLeak = (st.bossLeak || 0) + 1; const c0 = f.half ? 1 : KIND[f.type].cost, c = st.guard > 0 ? c0 - 1 : c0; if (st.guard > 0) { st.guard = 0; st.ev.push({t: 'guard'}); }   /* Égide : une vie sauvée, pas plus (30 déc. 2026, propriétaire : « dès qu'il y a un boss tu l'actives, tu manges jamais aucun dégât ») */ if (c > 0) { st.lives -= c; st.ev.push({t: 'leak', type: f.type}); } }
    });
    st.foes = st.foes.filter(f => f.hp > 0);
    if (st.lives <= 0) { st.lives = 0; st.over = true; return st; }
    menace(st); if (st.sur) for (const k in st.sur) if (st.sur[k] > 0) st.sur[k] -= dt;
    if (st.br > 0 && (st.br -= dt) <= 0) { st.br = 0; st.fl = VD.back; st.ev.push({t: 'cendre', i: starAt(st)}); }
    if (st.vd === 'panda') { st.ch = chaine(st); const plein6 = st.ch.length >= VK.ciel; if (plein6 && !st.ciel) st.ev.push({t: 'ciel', L: st.ch.slice(), on: 1}); st.ciel = plein6; if (plein6 && (st.cielT = (st.cielT || 0) + dt) >= VK.cielT && st.foes.some(f => f.hp > 0)) { st.cielT = 0; const D = st.ch.reduce((n, i) => n + baseD(st, st.grid[i]), 0) * VK.cielD; st.ev.push({t: 'ciel', L: st.ch.slice()}); st.foes.slice().forEach(f => { if (f.hp > 0) hurt(st, f, D * (big(f) ? 1.5 : 1), -1, 'panda'); }); } }
    else if (st.vd === 'panthere') { const j = juste(st) && count(st, 'panthere') > 0; if (j !== !!st.jus) { st.jus = j; st.ev.push({t: 'compte', ok: j ? 1 : 0, n: count(st, 'panthere')}); } }
    if (seul(st)) { const v = starAt(st); if (v >= 0 && !st.grid[v].vd) { st.grid.forEach(u => { if (u) delete u.vd; }); st.grid[v].vd = 1; } }   /* à rang égal, la couronne ne change pas de tête */
    if (st.fl > 0 && seul(st) && starAt(st) < 0) { st.fl = 0; st.br = 0; }
    if (st.met && (st.met.t -= dt) <= 0) { const i = st.met.i, u = st.grid[i]; st.met = null; if (u && i === starAt(st)) { st.fl = Math.floor(st.fl / 2); st.br = 0; } if (u) st.grid[i] = null; st.ev.push({t: 'boom', i, hit: !!u}); }
    if (st.push && (st.push.t -= dt) <= 0) {   /* le vent pousse la rangée d'une case ; celui qui sort d'un côté rentre de l'autre */
      const r = st.push.r, dir = st.push.dir, row = []; st.push = null; for (let c = 0; c < COLS; c++) row.push(st.grid[r * COLS + c]);
      for (let c = 0; c < COLS; c++) { const u = row[c]; st.grid[r * COLS + (c + dir + COLS) % COLS] = u || null; if (u && u.age) u.age = st.ru.ours === 'souche' ? u.age / 2 : 0; }
      if (plein(st)) perdRang(st, r * COLS + (dir > 0 ? 0 : COLS - 1));   /* celui qui tombe d'un bout remonte de l'autre, un rang plus bas */
      if (st.met && Math.floor(st.met.i / COLS) === r) st.met.i = r * COLS + (st.met.i % COLS + dir + COLS) % COLS;   /* la case visée suit son familier */
      st.ev.push({t: 'pushed', r, dir});
    }
    if (st.fev && !st.foes.some(f => f.pow === 'fievre' && f.hp > 0)) { st.fev = 0; st.grid.forEach(u => { if (u) { u.sick = 0; u.imm = 0; } }); }
    st.grid.forEach((u, i) => {
      if (!u) return;
      if (u.doom > 0 && (u.doom -= dt) <= 0) { u.doom = 0; if (u.rk <= 1) { st.grid[i] = null; st.ev.push({t: 'judged', i, lost: 1}); return; } u.rk--; st.ev.push({t: 'judged', i}); }
      if (u.sick > 0) { u.sick -= dt; u.sp = (u.sp || 0) + dt;
        if (u.sp >= SICK_SPREAD) { u.sp = 0; const nb = around(i).filter(j => st.grid[j] && !(st.grid[j].sick > 0) && !st.grid[j].imm); if (nb.length) { const j = nb[Math.floor(st.R() * nb.length)]; st.grid[j].sick = SICK_T; st.grid[j].sp = 0; st.ev.push({t: 'sick', i: j}); } }
        if (u.sick <= 0) { u.sick = 0; u.imm = 1; if (perdRang(st, i)) return; } }
      if (u.mark > 0 && (u.mark -= dt) <= 0) { const o = st.deck.filter(k => k !== u.k); u.k = o[Math.floor(st.R() * o.length)]; u.mark = 0; st.ev.push({t: 'chaos', i}); if (perdRang(st, i)) return; }
      if (u.sleep > 0) { if ((u.sleep -= dt) <= 0) { u.sleep = 0; perdRang(st, i); } return; }
      if (u.nap > 0) { u.nap -= dt; if (u.ron > 0) u.ron -= dt; return; }
      if (u.dash > 0) u.dash -= dt; if (u.fou > 0) u.fou -= dt; if (u.mar > 0) u.mar -= dt; if (u.wat > 0) u.wat -= dt; if (u.all > 0) u.all -= dt; if (u.ron > 0) u.ron -= dt;
      if (FAM[u.k].root) { if (!u.ini) { u.ini = 1; } if (!u.age) u.br = 0; u.age = (u.age || 0) + dt * (st.ru.ours === 'seve' ? 2 : 1);
        if (on(st, 'ours10b') && (u.br = (u.br || 0) + dt) >= 10) { const f = st.foes.filter(f => f.hp > 0 && f.type !== 'p').sort((a, b) => b.p - a.p)[0]; if (f) { u.br = 0; stunF(f, 1, 0.3); st.ev.push({t: 'zone', p: f.p, k: 'ours'}); } } }
      const dq = on(st, 'ecureuil5b') && u.k !== 'ecureuil' && nextTo(st, i, 'ecureuil').length ? dt * 1.2 : dt;
      if (FAM[u.k].pool) { u.pt = (u.pt || 0) + dq; const lead = st.foes.filter(f => f.hp > 0).sort((a, b) => b.p - a.p)[0]; if (u.pt >= FAM[u.k].pool && lead) { u.pt = 0; const m = (1 + 0.5 * (lvOf(st, u.k) - 1)) * u.rk * rkMul(st, u.rk); const w = on(st, 'herisson15') && bump(st, 'the') % 4 === 0 ? 2.6 : on(st, 'herisson5a') ? 1.6 : 1, T = st.ru.herisson === 'bouilloire' ? 6 : 4, sl = st.ru.herisson === 'tisane' ? 1 : 0; st.pools.push({p: Math.min(0.97, lead.p + 0.03), t: T, d: 14 * m, slow: sl, w}); if (on(st, 'herisson10a')) { const p2 = Math.min(0.97, lead.p + 0.15); st.pools.push({p: p2, t: T, d: 14 * m * 0.6, slow: sl, w: on(st, 'herisson5a') ? 1.6 : 1}); st.ev.push({t: 'pool', i, p: p2}); } st.ev.push({t: 'pool', i, p: Math.min(0.97, lead.p + 0.03)}); } }
      { const C = FAM[u.k], ru = st.ru[u.k], lm = 1 + 0.5 * lvp(st, u.k), pw = st.pw[u.k] || 1, up = st.foes.some(f => f.hp > 0);
        if (C.bun) { u.bt = (u.bt || 0) + dq; if (u.bt >= C.bun && up) { const fest = on(st, 'ourson15') && ((u.four || 0) + 1) % 4 === 0, L = (fest ? st.grid.map((_, j) => j) : on(st, 'ourson5b') ? [...new Set(around(i).flatMap(j => around(j)).concat(around(i)))].filter(j => j !== i) : around(i)).filter(j => st.grid[j] && st.grid[j].k !== 'ourson').sort((a, b) => st.grid[b].rk - st.grid[a].rk || force(st, b) - force(st, a)).slice(0, fest ? 15 : ru === 'fournee' ? 2 : 1); if (L.length) { u.bt = 0; u.four = (u.four || 0) + 1; L.forEach(j => { st.grid[j].bn = (ru === 'brioche' ? 7 : 4) + 2 * (u.rk - 1) + 2 * lvp(st, u.k); st.ev.push({t: 'bun', i: j}); }); } } }
        if (C.harp) { u.bt = (u.bt || 0) + dq; if (u.bt >= (ru === 'arpege' ? 4.5 : C.harp) && up) { u.bt = 0; const nt = bump(st, 'notes'); if (on(st, 'hippocampe10a')) st.foes.forEach(f => slowF(f, 0.2, 2)); if (on(st, 'hippocampe10b') && st.hc < 1) st.hc = Math.min(1, st.hc + 0.02); (on(st, 'hippocampe15') && nt % 3 === 0 ? st.grid.map((_, j) => j) : around(i).concat(ru === 'choeur' ? diags(i) : [])).forEach(j => { const w = st.grid[j]; if (w && w.k !== 'hippocampe' && !(w.sleep > 0) && !(w.nap > 0)) { w.cd = 0; w.note = (1.6 + 0.6 * (u.rk - 1) + 0.3 * lvp(st, u.k)); w.cl = on(st, 'hippocampe5b') ? 1 : 0; w.nb = on(st, 'hippocampe5a') ? 1 : 0; } }); st.ev.push({t: 'harp', i}); } }
        if (C.honey) { u.bt = (u.bt || 0) + dq; const lead = st.foes.reduce((a, f) => f.hp > 0 && (!a || f.p > a.p) ? f : a, null); if (u.bt >= C.honey && lead) { u.bt = 0; const two = on(st, 'abeille5a'); for (let n = 0; n < (two ? 2 : 1); n++) { const p = Math.min(0.95, lead.p + 0.03 + 0.12 * n); st.pools.push({k: 'abeille', p, vu: [], t: (ru === 'ruche' ? 6.5 : 4) * (two ? 0.7 : 1), d: 4 * lm * u.rk * pw * (on(st, 'abeille5b') ? 3 : 1), slow: Math.min(0.6, 0.23 + 0.04 * (u.rk - 1) + 0.03 * lvp(st, u.k) + (on(st, 'abeille10a') ? 0.12 : 0)), gel: ru === 'gelee' ? 1 : 0}); st.ev.push({t: 'pool', i, p, k: 'abeille'}); } } }
        if (C.trap) { u.bt = (u.bt || 0) + dq; const lead = st.foes.reduce((a, f) => f.hp > 0 && (!a || f.p > a.p) ? f : a, null); if (u.bt >= C.trap && lead) { u.bt = 0; const mines = on(st, 'taupe15') && bump(st, 'creuse') % 4 === 0; for (let n = 0; n < (mines ? 4 : ru === 'galerie' ? 2 : 1); n++) { const p = Math.min(0.96, lead.p + 0.05 + 0.07 * n); st.pools.push({k: 'taupe', trap: 1, p, t: 14, d: 56 * (ru === 'galerie' ? 0.75 : 1) * lm * u.rk * pw, stun: ru === 'mineur' ? 1 : 0}); st.ev.push({t: 'pool', i, p, k: 'taupe'}); } } }
        if (C.tide) { u.bt = (u.bt || 0) + dq; if (u.bt >= (ru === 'raz' ? 6 : C.tide) && up) { u.bt = 0; u.vg = (u.vg || 0) + 1; const tid = (on(st, 'carpe5a') ? 1 + Math.min(0.6, 0.06 * (u.vg - 1)) : 1) * (on(st, 'carpe15') && u.vg % 4 === 0 ? 3 : 1); st.foes.slice().forEach(f => { if (f.hp > 0) { hurt(st, f, C.d * 2.8 * lm * u.rk * pw * dmgAura(st, i) * tid, i); if (f.hp > 0) { if (on(st, 'carpe10b')) weaken(f, 0.15, 3); if (on(st, 'carpe5b')) hurt(st, f, C.d * 0.98 * lm * u.rk * pw * dmgAura(st, i) * tid, i); shove(f, on(st, 'carpe10a') ? 0.06 : 0.03); if (ru === 'ecume') { f.slow = Math.max(f.slow, 0.3); f.slowT = Math.max(f.slowT, 3); } } } }); st.ev.push({t: 'tide', i}); } }
        if (C.hue) { u.ht = (u.ht || 0) + dt; if (!u.hu) u.hu = 1 + Math.floor(st.R() * HUES); if (u.ht >= C.hue) { u.ht = 0; u.hp = u.hu; u.hu = u.hu % HUES + 1; if (on(st, 'cameleon15') && (u.tour = (u.tour || 0) + 1) % 3 === 0) u.all = 5; st.ev.push({t: 'hue', i, h: u.hu}); } } }
      if (FAM[u.k].clock) { u.ct = (u.ct || 0) + dq; if (u.ct >= FAM[u.k].clock * (st.ru.souris === 'ressort' ? 0.75 : 1) && st.foes.some(f => f.hp > 0) && st.t - st.stopAt >= 4) { u.ct = 0; st.stopAt = st.t; const T = (0.9 + 0.15 * (u.rk - 1) + 0.12 * lvp(st, u.k)) * (st.ru.souris === 'minuit' ? 1.5 : 1) * (on(st, 'souris15') && bump(st, 'arrets') % 3 === 0 ? 2 : 1); st.foes.slice().forEach(f => { if (f.hp > 0) { f.rootT = Math.max(f.rootT, f.type === 'b' ? T * (on(st, 'souris10b') ? 0.6 : 0.3) : T); if (on(st, 'souris5a')) slowF(f, 0.3, 2); if (on(st, 'souris5b')) hurt(st, f, baseD(st, u) * 1.3, i); } }); if (on(st, 'souris10a')) around(i).forEach(j => { if (st.grid[j] && st.grid[j].k !== 'souris') st.grid[j].cd = 0; }); st.ev.push({t: 'stop', i}); } }
      if (FAM[u.k].gain) { u.gt = (u.gt || 0) + dq; if (u.gt >= 5) { u.gt = 0; const n = Math.round(FAM[u.k].gain * u.rk * (1 + 0.25 * lvp(st, u.k)) * (st.ru.tortue === 'tresor' ? 1.7 : 1) * (st.eco || 1)) + (on(st, 'tortue5a') ? Math.min(8, Math.floor(st.shards / 40)) : 0);   /* eco : le butin du rival en duel s'applique aussi à ses Reliquaires */ st.shards += n; st.ev.push({t: 'gain', i, n}); } }
      u.cd -= dt * speedMul(st, i) * (st.fury > 0 ? 2 : 1) * (u.sick > 0 ? SICK_K : 1);
      /* le retard pris sur un pas de calcul est rendu au coup suivant : la cadence reste exacte (base ÷ rang) que le jeu calcule 30 ou 60 fois par seconde */
      if (u.cd <= 0) { const live = st.foes.filter(f => f.hp > 0 && !(st.hold && (f.p < DU.out && FLOW[f.type] || f.type === 'o' && f.p < 0.2))).sort((a, b) => b.p - a.p); if (live.length) u.cd = Math.max(u.cd, -dt) + attack(st, i, u, live); }
    });
    st.foes = st.foes.filter(f => f.hp > 0);
    return st;
  }
  /* Duel contre un rival (28 déc. 2026 : « se battre contre un bot pour l'instant, plus tard d'autres joueurs » ; boucle refaite le même jour d'après les vidéos du propriétaire, « comme dans Rush ») :
     deux plateaux, les mêmes monstres en même temps. Chaque vague est une MINUTERIE (60 s, puis 55, 45, 35, 25) pendant laquelle les monstres sortent en continu ;
     chaque monstre tué part chez l'autre (un Élite en envoie deux), un monstre envoyé ne repart pas. À zéro, les monstres restants disparaissent et le REFLET arrive :
     tout ce qu'un camp lui inflige pendant DU.ref secondes s'ajoute à la vie des boss de l'AUTRE camp (part qui monte à chaque vague). Puis les boss : 1 jusqu'à la vague 4, 2 jusqu'à la 8, 3 ensuite,
     les mêmes des deux côtés. Le premier camp qui abat tous ses boss sans en laisser passer gagne 2 % d'Éclats de plus jusqu'à la fin. Quand plus aucun boss ne marche, la vague suivante est annoncée (DU.next s).
     Après DU.rage secondes, les boss encore debout s'emballent : plus rien ne les arrête ni ne les repousse et ils vont une fois et demie plus vite (un camp qui retiendrait ses boss sans les battre ferait attendre l'autre sans fin).
     Le premier Refuge qui tombe perd ; s'ils tombent au même instant, gagne celui qui a le moins de vie de monstres sur son chemin, puis celui qui en a tué le plus.
     Le rival est joué par botAct ; son niveau (0 à 10) règle son butin (eco), sa vitesse et sa jugeote (iq). Chiffres réglés par simulation : voir .claude/audits/compagnon.md avant d'y toucher. */
  const SEND = {n: 1, f: 1, e: 2};
  /* 30 déc. 2026 (propriétaire : le chemin était vide) : 48 monstres par vague au lieu de 18, chacun q fois moins costaud et moins payant (même total), et fill grossit la vie des premières vagues, qui mouraient toutes au portail.
     Mesuré : chemin vide 3 à 7 % du temps (avant : 63 à 85 %), 3 monstres en vue à la vague 1, 8 à la vague 5. */
  /* n : monstres du flot par vague (costauds et vifs, fs fois plus rapides qu'en jeu seul : on les voit avancer et s'user au lieu de mourir au portail) ;
     rew : Éclats par monstre battu en duel (le plateau doit être plein vers la vague 3), rg : hausse par vague ; h0, h1, t1, h2, t2, h3 : vie d'un monstre du flot (voir hpFlow) ; ek : un Élite du flot vaut ek monstres ;
     bb × bg par vague × bk[nombre de boss] : vie de base d'un boss ; sh0 + sh1 par vague : part des dégâts du Reflet qui passe aux boss d'en face ; bspd : vitesse d'un boss ; pw : espacement de ses pouvoirs ; rage : secondes avant qu'il s'emballe ; first : prime au premier camp qui bat ses boss */
  /* out : en duel, on ne vise un monstre du flot qu'une fois sorti du portail (sinon il meurt avant qu'on l'ait vu) */
  const FLOW = {n: 1, f: 1, e: 1, x: 1};
  /* cs : ce que chaque invocation ajoute au prix de la suivante. rm : force de plus par rang. Avec rew × 1,4 : 9 fusions par minute au lieu de 3, rang 5 atteint au lieu de 3 (31 déc. 2026). */
  const DU = {deb: 1.2, cs: 5, csn: 32, cs2: 2, rm: 1.4, mgs: 0.5, mgv: 0.85, pre: 2.2, out: 0.08, ref: 6, next: 2.4, dix: 13, goutte: 9, avance: 40, dal: 2, dalK: 1, fou: 2, fouT: 2.5, fouV: 0.25, n: 90, q: 0.34, fill: [0.7, 2, 2.2, 1.6, 1.1, 0.95], fs: 0.75, h0: 46, h1: 2.6, t1: 115, h2: 11, t2: 250, h3: 38, hl: 0.11, hl0: 4, hlt: 85, ek: 5, bb: 544, bg: 1.3, bk: [1, 1, 0.72, 0.56], sh0: 1, sh1: 0, pk0: 3, pk1: 8, sp: 0.8, hx: 1.25, hxw: 8, pal: 10, el: [13, 35], rgb: 1, bspd: 0.8, pw: 1.7, pw2: 1.2, dur: 3, p1: 1.5, dodoT: 5, depart: 150, xdoux: 0.5, att: 4, rue: 0.45, rueK: 4, rest: 0.06, restM: 6, rage: 40, first: 1.02, orT: 0.62, rew: {o: 14, n: 5.88, f: 4.62, e: 98, b: 100, m: 0, x: 9.8, p: 0}, rg: 0.1,
    /* les 11 rivaux : [butin, jugeote]. Le duel grossit le moindre écart (le Reflet nourrit les boss d'en face) : 0,04 de butin change tout, d'où cette échelle serrée.
       Rivaux 0 à 4 : ils jouent en débutants, de plus en plus riches. Dès le 5 ils remplissent leur plateau avant de fusionner (bien plus fort) : leur butin repart donc de plus bas. */
    lv: [[0.67, 0], [0.79, 0.1], [0.86, 0.2], [0.91, 0.3], [0.96, 0.4], [0.86, 0.5], [0.92, 0.6], [0.98, 0.7], [1.07, 0.8], [1.2, 0.9], [1.42, 1]]};
  const waveT = w => w <= 1 ? 60 : w <= 4 ? 55 : w <= 6 ? 45 : w <= 8 ? 35 : 25;
  const bossCount = w => w <= 4 ? 1 : w <= 8 ? 2 : 3;
  const bossHp = (w, nb) => Math.round(DU.bb * Math.pow(DU.bg, w - 1) * DU.bk[nb]);
  const refShare = w => DU.sh0 + DU.sh1 * (w - 1);
  /* Quel monstre sort en j-ième d'une vague de n : un rapide sur quatre dès la vague 2, un Élite vers la 17e et la 37e seconde de chaque vague (DU.el) */
  const flowKind = (w, j, n) => { const pas = (waveT(w) - 3) / n; return DU.el.some(s => j < n && j === Math.ceil((s - 1) / pas)) ? 'e' : w > 1 && j % 4 === 3 ? 'f' : 'n'; };
  /* Vie d'un monstre du flot, par paliers de DU.pal secondes, avec un saut au début de chaque vague (relevé sur trois vidéos, 28 déc. 2026 : même forme à tous les rangs).
     La courbe hpFlow reste l'enveloppe : la moyenne de chaque vague ne change pas, seule la pente à l'intérieur d'une vague est adoucie (DU.sp) dès la vague 2. */
  const hpPal = (w, s, tau0, level) => { const wt = waveT(w), a = hpFlow(tau0, level), b = hpFlow(tau0 + wt, level), q = Math.min(1, (Math.floor(Math.max(0, s) / DU.pal) * DU.pal + DU.pal / 2) / wt);
    return Math.round((a + (b - a) * (0.5 + (w <= 1 ? 1 : DU.sp) * (q - 0.5))) * Math.pow(DU.hx, Math.max(0, w - DU.hxw))); };   /* hx : passé la vague 8, la vie s'emballe pour qu'un duel entre deux forts finisse */
  /* Comme dans le jeu modèle, les premières vagues ont la même vie pour tout le monde (un joueur fort les balaie) ; de la vague DU.pk0 à DU.pk1 la vie rattrape la force des deux camps, pour que le duel dure autant */
  /* Dès le rival 3, les deux premières vagues poussent plus : avant, rien ne passait le premier virage pendant deux minutes. Les deux camps ont les mêmes monstres. */
  const debut = d => d.wave < 3 ? 1 + DU.deb * Math.max(0, Math.min(1, (d.level - 1) / 4)) / d.wave : 1;
  const pK = (d, w) => Math.pow(d.P || 1, Math.max(0, Math.min(1, (w - DU.pk0) / (DU.pk1 - DU.pk0))));
  function pickBoss(d, w) { const o = []; while (o.length < bossCount(w)) { const k = d.bi < d.order.length ? d.order[d.bi] : d.order[4 + (d.bi - 4) % 8]; d.bi++; if (!o.includes(k)) o.push(k); } return o; }
  /* Les dalles (31 déc. 2026, idée venue deux fois de testeurs à l'aveugle) : deux cases du plateau, les mêmes des deux côtés. Sur « f », on frappe DU.dal fois plus fort ; sur « v », DU.dal fois plus vite. Elles changent de place à chaque vague : où fusionner redevient une question. */
  function dalles(d) { const R = rng(d.seed0 + d.wave * 7919), old = d.a.dal || {}, tire = no => { let i; do { i = Math.floor(R() * SLOTS); } while (no.includes(i)); return i; }, f = tire([old.f, old.v]), v = tire([old.f, old.v, f]); [d.a, d.b].forEach(st => { st.dal = {f, v}; st.ev.push({t: 'dalles', f, v}); }); }
  function duel(o = {}) {
    const seed = o.seed || 1, level = Math.max(0, Math.min(10, o.level | 0));
    const a = start({...(o.me || {}), seed}), P = power(a), bd = okDeck((o.bot || {}).deck) ? o.bot.deck : DECK, bpw = {}; bd.forEach(k => { bpw[k] = P; });
    /* son arbre de Runes est aussi ouvert que le mien : la part de mon groupe qui a une Rune à chaque étage, tirée pour chacun de ses familiers */
    const T = o.me && o.me.tree || {}, part = (j, no) => a.deck.filter(k => T[k] && T[k][j] && T[k][j] !== no).length / 5, Q = rng(seed + 5003), btree = {}; bd.forEach(k => { const c = () => Q() < 0.5 ? 'a' : 'b'; btree[k] = [0, 1].map(j => { const v = c(); return Q() < part(j, '-') ? v : '-'; }).join('') + (Q() < part(2, '-') ? '1' : '-'); });
    /* le rival a toujours ma force : des familiers au niveau moyen des miens, un héros au niveau du mien (plus tard, contre de vrais joueurs : un classement) */
    const b = start({tree: btree, ...(o.bot || {}), pw: bpw, hw: a.hw, seed: seed + 7919});
    a.hold = b.hold = true; a.shards = b.shards = DU.depart; a.iq = 1; b.eco = DU.lv[level][0]; b.iq = DU.lv[level][1];
    if (o.bot && STYLES[o.bot.sty]) { b.sty = o.bot.sty; b.eco *= styEco(b.sty, level); }
    /* ordre des boss : tiré une fois par duel, le même pour les deux camps ; le plus simple (les sbires) ouvre toujours */
    const R = rng(seed + 104729), mix = L => { for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)), x = L[i]; L[i] = L[j]; L[j] = x; } return L; };
    const L = ['meute'].concat(mix(['dodo', 'pousse', 'scission', 'fievre']).slice(0, 3), mix(BOSSES.slice()));   /* vagues 1 à 4 : les sbires puis trois boss doux ; ensuite les huit, mêlés */
    const d = {seed0: seed, a, b, t: 0, over: false, win: '', level, botT: 2, botEvery: Math.round((2.1 - 0.13 * level) * 100) / 100, sent: {a: 0, b: 0}, bev: [],
      wave: 0, ph: 'pre', pt: DU.pre, wt: DU.pre, tau: 0, P, order: L, bi: 0, kinds: [], nextK: [], ref: {a: 0, b: 0}, rest: {a: 0, b: 0}, first: '', spN: 0, spT: 0};
    d.P = P * (1 + 0.16 * (part(0, '-') + part(1, '-') + part(2, '-')));   /* la vie des monstres suit aussi l'arbre, sinon le duel ne finit plus */
    a.hpNow = b.hpNow = Math.round(hpPal(1, 0, 0, level) * pK(d, 1));
    d.nextK = pickBoss(d, 1); return d;
  }
  function duelSend(d, from, to, who) {
    let k = 0;
    from.ev.forEach(e => { if (e.t !== 'kill' || e.sent || !SEND[e.type]) return; e.sent = 1; if (d.ph !== 'run') return; for (let j = 0; j < SEND[e.type]; j++) { addFoe(to, 'x', -0.014 * k++, {spd: KIND.x.spd * DU.fs, hp: Math.max(1, Math.round(hpW(to) * KIND.x.hp * (d.wave < 3 ? DU.xdoux : 1)))});   /* vagues 1 et 2 : les monstres envoyés sont plus tendres, sinon un bon départ finissait le duel en deux minutes */ d.sent[who]++; } to.ev.push({t: 'sent', n: SEND[e.type]}); });
  }
  function duelStep(d, dt) {
    if (d.over) return d;
    d.t += dt; d.pt -= dt;
    const A = d.a, B = d.b, both = fn => { fn(A, 'a'); fn(B, 'b'); }, bossUp = st => st.foes.some(f => f.type === 'b' && f.hp > 0);
    if (d.ph === 'pre' || d.ph === 'next') {
      if (d.pt <= 0) { d.wave++; dalles(d); d.ph = 'run'; d.pt = d.wt = waveT(d.wave); d.spN = 0; d.spT = 1; d.tau0 = d.tau; d.kinds = d.nextK; d.nextK = pickBoss(d, d.wave + 1); d.first = ''; d.ref = {a: 0, b: 0};
        both(st => { st.wave = d.wave; st.wT = st.t; waveTree(st); st.ref = 0; st.bossLeak = 0; st.ev.push({t: 'wave', w: d.wave, boss: ''}); }); }
    } else if (d.ph === 'run') {
      d.tau += dt; A.hpNow = B.hpNow = Math.round(hpPal(d.wave, d.wt - d.pt, d.tau0 || 0, d.level) * pK(d, d.wave) * debut(d));
      if (d.spN < DU.n && (d.spT -= dt) <= 0) { const k = flowKind(d.wave, d.spN++, DU.n), fi = DU.fill[Math.min(d.wave, DU.fill.length) - 1], o = {spd: KIND[k].spd * DU.fs, hp: Math.max(1, Math.round(A.hpNow * fi * (k === 'e' ? DU.ek : KIND[k].hp * DU.q)))}; addFoe(A, k, 0, o); addFoe(B, k, 0, o); d.spT += (d.wt - 3) / DU.n; }
      if (d.pt <= 0) { d.ph = 'ref'; d.pt = d.wt = DU.ref;
        /* ce qui reste sur un chemin quand la minuterie finit va aux boss de ce camp-là (31 déc. 2026, propriétaire) : le compteur du Reflet d'en face part de là */
        const res = st => Math.round(Math.min(DU.rest * st.foes.reduce((n, f) => n + Math.max(0, f.hp), 0), DU.restM * bossHp(d.wave, 1) * pK(d, d.wave))); d.rest = {a: res(B), b: res(A)};
        both(st => { st.foes.forEach(f => { if (f.hp > 0) st.ev.push({t: 'gone', p: f.p, type: f.type}); }); st.foes = []; st.left = []; st.ref = 0; addFoe(st, 'p', 0, {hp: bossHp(d.wave, 1) * pK(d, d.wave), look: d.kinds[0]}); st.ev.push({t: 'reflet', kinds: d.kinds.slice()}); }); }
    } else if (d.ph === 'ref') {
      d.ref.a = A.ref + d.rest.a; d.ref.b = B.ref + d.rest.b;
      if (d.pt <= 0) { d.ph = 'boss'; d.pt = 0; d.raged = 0; const nb = d.kinds.length, sh = refShare(d.wave);
        both((st, who) => { const add = sh * (who === 'a' ? d.ref.b : d.ref.a) / nb; st.foes = st.foes.filter(f => f.type !== 'p'); st.bossLeak = 0;
          d.kinds.forEach((pow, j) => addFoe(st, 'b', -0.07 * j, {pow, hp: bossHp(d.wave, nb) * pK(d, d.wave) + add, spd: DU.bspd})); st.ev.push({t: 'boss', kinds: d.kinds.slice(), add: Math.round(add * nb)}); bossTree(st); }); }
    } else if (d.ph === 'boss') {
      if (!d.first) both((st, who) => { if (!d.first && !bossUp(st) && !st.bossLeak) { d.first = who; st.eco = (st.eco || 1) * DU.first; const n = Math.round(DU.avance * (1 + DU.rgb * (st.wave - 1))); st.shards += n; st.ev.push({t: 'first', n}); } });
      if (!d.raged && -d.pt >= DU.rage) { d.raged = 1; both(st => { let n = 0; st.foes.forEach(f => { if (f.type === 'b' && f.hp > 0) { f.firm = 1; f.spd *= 1.5; n++; } }); if (n) st.ev.push({t: 'rage'}); }); }
      /* 31 déc. 2026 : le plus rapide attendait 37 à 56 s par duel devant un chemin vide. Il n'attend plus que DU.att secondes ; le plus lent garde ses boss pendant la vague suivante, emballés. */
      const seul = bossUp(A) !== bossUp(B); d.seul = seul ? (d.seul || 0) + dt : 0; const presse = seul && d.seul >= DU.att;
      if (presse) both(st => st.foes.forEach(f => { if (f.type === 'b') f.firm = 1; }));
      if ((!bossUp(A) && !bossUp(B)) || presse) { d.seul = 0; d.ph = 'next'; d.pt = d.wt = DU.next; both(st => st.ev.push({t: 'next', w: d.wave + 1, kinds: d.nextK.slice()})); }
    }
    /* Plus de temps mort (31 déc. 2026, trois testeurs : « 8 secondes de vide après le boss ») : dès que mon boss est battu, des coureurs dorés traversent mon chemin jusqu'à la vague suivante */
    if (d.ph === 'boss' || d.ph === 'next') both(st => { if (bossUp(st) || (d.ph === 'boss' && !d.first)) return; if (st.orW !== d.wave) { st.orW = d.wave; st.orT = 0.35; st.ev.push({t: 'tresor'}); } if ((st.orT -= dt) <= 0) { st.orT += DU.orT; addFoe(st, 'o', 0, {spd: KIND.o.spd * DU.fs, hp: Math.max(1, Math.round((st.hpNow || 20) * KIND.o.hp))}); } });
    both(st => { st.bossIn = d.ph === 'run' ? d.pt : d.ph === 'ref' || d.ph === 'boss' ? 0 : 99; });   /* pour botAct : secondes avant le Reflet */
    step(A, dt); step(B, dt);
    /* Pendant le Reflet et le boss, on gagne en frappant : une goutte par seconde sur le Reflet, une poignée à chaque dixième de vie du boss. Avant, la réserve ne bougeait pas pendant 20 secondes sur 60 (relevé au film, 31 déc. 2026). */
    both(st => { const butin = (f, n) => { n = Math.round(n * (1 + DU.rgb * (st.wave - 1)) * (st.eco || 1)); st.shards += n; st.ev.push({t: 'butin', p: f.p, n}); };
      for (const f of st.foes) { if (f.type === 'p') { const s = Math.floor(d.wt - d.pt); if (s > (f.go || 0) && st.ref > (f.vu || 0)) { f.go = s; f.vu = st.ref; butin(f, DU.goutte); } }
        else if (f.type === 'b' && !f.half) { const n = Math.min(10, Math.floor(10 * (1 - Math.max(0, f.hp) / f.max) + 1e-9)); if (n > (f.dx || 0) && f.hp > 0) { butin(f, DU.dix * (n - (f.dx || 0)) / d.kinds.length); f.dx = n; } } } });
    duelSend(d, A, B, 'a'); duelSend(d, B, A, 'b');
    if ((d.botT -= dt) <= 0) { d.botT = d.botEvery; botAct(B); }
    if (B.ev.length) { d.bev.push(...B.ev); B.ev.length = 0; if (d.bev.length > 160) d.bev.splice(0, d.bev.length - 160); }
    if (A.over || B.over) { d.over = true; const left = st => st.foes.reduce((n, f) => n + (f.type === 'p' ? 0 : Math.max(0, f.hp)), 0);
      d.win = A.over && B.over ? (left(A) < left(B) ? 'a' : left(B) < left(A) ? 'b' : A.kills > B.kills ? 'a' : B.kills > A.kills ? 'b' : 'draw') : B.over ? 'a' : 'b'; }
    return d;
  }
  /* Deux joueurs simulés l'un contre l'autre (réglage et tests) : le « joueur » agit toutes les meEvery secondes */
  function duelRun(o = {}) { const d = duel(o), me = o.meEvery || 0.5; let a = 0; for (let j = 0; j < 60 * 30 * 45 && !d.over; j++) { duelStep(d, 1 / 30); d.a.ev.length = 0; d.bev.length = 0; if (o.meEvery !== Infinity && (a -= 1 / 30) <= 0) { a = me; botAct(d.a); } } return d; }

  /* Les rivaux (cinq, puis neuf ; 30 déc. 2026, demande du propriétaire ; étude : .claude/rush-royale-analyse.md, point 15). Chacun a son groupe, sa classe de héros et sa façon de jouer.
     k : l'espèce qu'il chouchoute ; w : ce qu'elle pèse de plus quand il choisit où placer et quoi fusionner ; ru : ses Runes préférées ; eat : son Mange-Rouille mange dès que le plateau est plein ;
     eco : correction de butin [niveaux 0 à 4, 5 à 8, 10], pour que les cinq se valent à niveau égal (mesurée : audit compagnon). */
  const STYLES = {
    damier: {deck: ['renard', 'rhino', 'pegase', 'corbeau', 'salamandre'], hero: 'r', k: 'renard', w: 2, ru: {renard: 'flambee', rhino: 'elan', pegase: 'halo', corbeau: 'tache', salamandre: 'meche'}, eco: [0.87, 0.74, 0.6]},
    bloc: {deck: ['panda', 'rhino', 'axolotl', 'pegase', 'souris'], hero: 'gs', k: 'panda', w: 2.4, ru: {panda: 'constellation', rhino: 'enclume', axolotl: 'greffe', pegase: 'cendre', souris: 'minuit'}, eco: [1.17, 0.78, 0.66]},
    compteur: {deck: ['panthere', 'chauve', 'araignee', 'herisson', 'axolotl'], hero: 'm', k: 'panthere', w: 4, ru: {panthere: 'venin', chauve: 'rosace', araignee: 'toile', herisson: 'bouilloire', axolotl: 'bouture'}, eco: [1.23, 1.08, 1.14]},
    ogre: {deck: ['sanglier', 'lion', 'renard', 'corbeau', 'ours'], hero: 'g', k: 'sanglier', w: 2, eat: 1, ru: {sanglier: 'gloutonnerie', lion: 'abysse', renard: 'solitude', corbeau: 'encrier', ours: 'seve'}, eco: [0.6, 0.9, 0.9]},
    econome: {deck: ['tortue', 'lion', 'herisson', 'araignee', 'ours'], hero: 'ms', k: 'tortue', w: 1.3, ru: {tortue: 'relique', lion: 'ressac', herisson: 'tisane', araignee: 'pelote', ours: 'souche'}, eco: [0.7, 0.62, 0.62]},
    /* 30 déc. 2026 : quatre de plus, avec les vingt nouveaux familiers */
    jardinier: {deck: ['boussole', 'ecureuil', 'hippocampe', 'grenouille', 'paon'], hero: 'rs', k: 'boussole', w: 1.4, ru: {boussole: 'rose', ecureuil: 'pluie', hippocampe: 'arpege', grenouille: 'phare', paon: 'doubleface'}, eco: [0.98, 0.68, 0.61]},
    sapeur: {deck: ['taupe', 'abeille', 'chevre', 'phoque', 'serpent'], hero: 'mr', k: 'taupe', w: 1.3, ru: {taupe: 'galerie', abeille: 'gelee', chevre: 'accordeon', phoque: 'blizzard', serpent: 'sceau'}, eco: [0.84, 0.64, 0.52]},
    alchimiste: {deck: ['dragon', 'cameleon', 'ourson', 'lapin', 'blaireau'], hero: 's', k: 'dragon', w: 1.3, ru: {dragon: 'doubledose', cameleon: 'melange', ourson: 'brioche', lapin: 'grossecaisse', blaireau: 'massue'}, eco: [0.79, 0.58, 0.52]},
    maree: {deck: ['carpe', 'cygne', 'roux', 'raton', 'loutre'], hero: 'gm', k: 'cygne', w: 1.4, ru: {carpe: 'ecume', cygne: 'nuee', roux: 'cerfvolant', raton: 'passe', loutre: 'grain'}, eco: [0.88, 0.68, 0.55]}
  };
  const STY = Object.keys(STYLES);
  const styEco = (k, lv) => { const e = STYLES[k].eco; return lv < 5 ? e[0] : lv <= 8 ? e[1] : e[1] + (e[2] - e[1]) * (lv - 8) / 2; };
  /* Le groupe d'un rival : son style, ses Runes (une chance sur dix de plus par niveau pour chacune), tirées avec la graine du duel */
  function rivalOf(sty, level, seed) { const S = STYLES[sty] || STYLES[STY[0]], R = rng((seed || 1) + 31), ru = {}; S.deck.forEach(k => { if (R() < level / 10) ru[k] = S.ru[k]; }); return {sty: STYLES[sty] ? sty : STY[0], deck: S.deck.slice(), runes: ru, hero: S.hero}; }

  /* Ce que vaut un plateau (dégâts par seconde estimés, règles des familiers comprises) : le rival compare ses gestes avec */
  function boardVal(st, g, more) {
    const S = STYLES[st.sty], cnt = {}; let R = 0, v = 0; g.forEach(u => { if (u) { cnt[u.k] = (cnt[u.k] || 0) + 1; R += u.rk; } });
    g.forEach((u, i) => {
      if (!u) return; const C = FAM[u.k], N = around(i), near4 = N.filter(j => g[j] && g[j].k === u.k).length, same = near4 + (u.k === 'panda' && st.ru.panda === 'constellation' ? diags(i).filter(j => g[j] && g[j].k === 'panda').length : 0), lm = 1 + 0.5 * lvp(st, u.k); let d = (st.dal && (st.dal.f === i || st.dal.v === i) ? DU.dal : 1) * C.d / C.i * u.rk * rkMul(st, u.rk) * lm * (u.weak ? WEAK : 1), m = 1;
      N.forEach(j => { if (g[j] && g[j].k === 'pegase') m += FAM.pegase.aura + 0.05 * (g[j].rk - 1) + 0.04 * lvp(st, 'pegase'); }); d *= m;
      if (u.k === 'panda') d *= 1 + 0.75 * same;
      if (st.vd === u.k && !u.weak) d *= st.vd === 'panthere' ? ([1, 4, 7, 10].includes(cnt.panthere) ? 2.3 : 0.5) : st.vd === 'panda' ? 1 + 0.4 * same : 1.6; if (C.splash) d *= 1.5; if (C.solo && same <= (st.ru[u.k] === 'solitude' ? 1 : 0)) d /= C.solo; if (C.board) d *= 1 + C.board * R; if (C.eat) d *= 1 + C.eat * (u.fed || 0);
      if (C.root) d *= 1 + C.root * Math.min(20, (u.age || 0) / 4); if (C.grow) d *= 1 + C.grow * Math.min(40, st.merges + (more || 0)); if (C.focus) d *= 1.8; if (C.crowd) d *= 2.5;
      if (C.parity) d *= cnt[u.k] % 2 ? 1.7 : 1.33;
      if (C.water || C.bun || C.harp) d += N.reduce((n, j) => n + (g[j] ? FAM[g[j].k].d / FAM[g[j].k].i * g[j].rk : 0), 0) * (C.water ? 0.18 + 0.04 * (u.rk - 1) : 0.12 + 0.03 * u.rk);
      if (C.points) { const o = {}; N.forEach(j => { if (g[j] && g[j].k !== u.k) o[g[j].k] = 1; }); d *= 1 + C.points * Object.keys(o).length; } if (C.mirror) d = Math.max(d, 0.85 * u.rk * N.reduce((n, j) => g[j] && g[j].k !== 'paon' ? Math.max(n, FAM[g[j].k].d / FAM[g[j].k].i) : n, 0));
      if (C.early || C.drum || C.hour || C.crush || C.brew || C.seal || C.hue) d *= 1.5; if (C.ends) d *= 1.8; if (C.flock) d *= 1 + 0.5 * Math.min(4, u.rk - 1); if (C.loot || C.puff) d += 5; if (C.frost || C.honey) d += 9; if (C.trap) d += 11 * u.rk; if (C.tide) d += 8 * u.rk;
      if (C.poison) d += C.poison * u.rk * lm * (cnt[u.k] % 3 === 1 ? C.odd : 1) * 0.6;
      if (C.ink) d += 10; if (C.slow) d += 7; if (C.stun) d += 4; if (C.gain) d += 4 * u.rk; if (C.pool) d += 9 * u.rk; if (C.back) d += 9; if (C.clock) d += 10;
      v += S && u.k === S.k ? d * S.w : d;
    });
    return v;
  }
  /* Valeur du plateau après une fusion (moyenne des cinq espèces quand elle est tirée au hasard) */
  function mergeVal(st, a, b) {
    const A = st.grid[a], B = st.grid[b], g = st.grid.slice(), put = (k, rk, weak) => { g[a] = null; g[b] = {k, rk, weak}; return boardVal(st, g, 1); };
    if (isCopy(st, a, b)) { const lu = FAM[A.k].copy ? a : b, o = lu === a ? B : A; g[lu] = {k: o.k, rk: o.rk, weak: 1}; return boardVal(st, g); }
    if (A.k !== B.k) return put(FAM[A.k].graft ? B.k : A.k, B.rk + 1); if (FAM[A.k].graft || surDalle(st, b)) return put(A.k, B.rk + 1);
    return st.deck.reduce((n, k) => n + put(k, B.rk + 1), 0) / 5;
  }
  /* La meilleure fusion (rang max au plus) ; un joueur distrait prend la première qu'il voit */
  /* ce que l'élan rapporterait aux voisins de b, dans la même monnaie que boardVal */
  function elanVal(st, a, b) { if (!st.hold) return 0; let n = 0; around(b).forEach(j => { const v = j !== a && st.grid[j]; if (v) n += FAM[v.k].d / FAM[v.k].i * v.rk * rkMul(st, v.rk) * (1 + 0.5 * (lvOf(st, v.k) - 1)); }); return n * (DU.fou - 1) * DU.fouV; }
  function pickMerge(st, max, lazy) { let q = null, bv = -1; for (let a = 0; a < SLOTS; a++) if (st.grid[a] && st.grid[a].rk <= max) for (let b = 0; b < SLOTS; b++) if (canMerge(st, a, b)) { if (lazy) return [a, b]; const v = mergeVal(st, a, b) + elanVal(st, a, b); if (v > bv) { bv = v; q = [a, b]; } } return q; }
  /* Le meilleur échange du Rouillard, s'il rapporte au moins 3 % */
  function pickSwap(st) {
    let q = null, bv = boardVal(st, st.grid) * 1.03;
    for (let a = 0; a < SLOTS; a++) if (st.grid[a] && FAM[st.grid[a].k].swap) for (let b = 0; b < SLOTS; b++) if (canSwap(st, a, b)) { const g = st.grid.slice(), A = {...g[a], age: 0}, B = g[b] ? {...g[b], age: 0} : null; g[a] = B; g[b] = A; const v = boardVal(st, g); if (v > bv) { bv = v; q = [a, b]; } }
    return q;
  }
  /* Un rival qui a du style. Rend true s'il a joué, false s'il hésite (il perd son tour), null si c'est au jeu de base de décider.
     Ses erreurs sont humaines et plus rares quand il est fort : il hésite, oublie un échange, fusionne la première paire venue, lance son héros trop tôt. */
  function styleAct(st, iq, danger) {
    const S = STYLES[st.sty], miss = 1 - iq;
    if (st.R() < 0.03 + 0.12 * miss) return false;
    if (danger) return null;
    if (st.R() < 0.25 + 0.75 * iq) { const q = pickSwap(st); if (q) return swap(st, q[0], q[1]); }
    const fr = free(st).length;
    if (iq < 0.5) { const q = st.R() < 0.6 ? pickMerge(st, fr < 3 ? RK_MAX : 2) : null; return q ? merge(st, q[0], q[1]) : null; }   /* le débutant fusionne aussi vite que d'habitude, mais il pense souvent à sa vedette */
    if (fr > 1) return null;
    if (S.eat && !fr) { let q = null, bv = 0; for (let a = 0; a < SLOTS; a++) for (let b = 0; b < SLOTS; b++) if (canEat(st, a, b) && st.grid[b].rk <= 2 && st.grid[b].k !== 'sanglier') { const v = (st.grid[a].fed || 0) + st.grid[a].rk * 3 - st.grid[b].rk; if (v > bv) { bv = v; q = [a, b]; } } if (q) return eat(st, q[0], q[1]); }
    const c = cost(st); if (st.shards < c * DU.mgs) return null;
    if (DU.rm > 1) { const z = pickMerge(st, RK_MAX, st.R() < 0.5 * miss); if (z && mergeVal(st, z[0], z[1]) >= boardVal(st, st.grid) * DU.mgv) return merge(st, z[0], z[1]); }
    const up = st.deck.some(k => lvCost(st, k) != null && count(st, k)), q = pickMerge(st, up ? 1 : RK_MAX, st.R() < 0.5 * miss);
    return q ? merge(st, q[0], q[1]) : null;
  }

  /* Joueur simulé (rival du duel, réglage, tests). st.iq (0 à 1, 1 si absent) = sa jugeote :
     sous 0,5 il joue en débutant (fusionne dès qu'il peut) ; dès 0,3 il retient la rangée que le vent pousse ; dès 0,5 il remplit son plateau avant de fusionner ;
     dès 0,8 il choisit le renfort qui rapporte le plus, garde de quoi invoquer une fois avant le Reflet et, plateau plein, fait manger un familier par son Mange-Rouille. */
  function botAct(st) {
    const iq = st.iq == null ? 1 : st.iq, tough = st.foes.some(f => big(f));
    const wait = st.sty && iq >= 0.6 && 'grm'.includes(st.hero) && !tough && st.bossIn != null && st.bossIn < 10 && !st.foes.some(f => f.p > 0.75);   /* un fort rival garde son coup de héros pour le Reflet et le boss */
    if (heroReady(st) && !wait && (st.foes.length > 2 || tough) && heroCast(st)) return true;
    if (st.sty) { const r = styleAct(st, iq, !!(st.push || st.met || st.grid.some(u => u && (u.sleep > 0 || u.mark > 0 || u.doom > 0 || u.sick > 0)))); if (r !== null) return r; }
    for (let i = 0; i < SLOTS; i++) if (st.grid[i] && st.grid[i].sleep > 0) return wake(st, i);
    if (st.push && iq >= 0.3) return hold(st, st.push.r * COLS);
    if (st.met && st.grid[st.met.i]) { const m = st.met.i; for (let b = 0; b < SLOTS; b++) if (canMerge(st, m, b)) return merge(st, m, b); const f = free(st); if (f.length && canSwap(st, m, f[0])) return swap(st, m, f[0]); for (let b = 0; b < SLOTS; b++) if (st.grid[b] && st.grid[b].rk < st.grid[m].rk && canSwap(st, m, b)) return swap(st, m, b); }
    for (let a = 0; a < SLOTS; a++) if (st.grid[a] && (st.grid[a].mark > 0 || st.grid[a].doom > 0 || st.grid[a].sick > 0)) for (let b = 0; b < SLOTS; b++) if (canMerge(st, a, b)) return merge(st, a, b);
    /* keep : avant le Reflet, l'habitué garde de quoi invoquer une fois (200 au plus) pour rebâtir après le boss ; ses renforts ne sont jamais retenus */
    const fr = free(st).length, smart = iq >= 0.5, wise = iq >= 0.8, keep = wise && st.bossIn != null && st.bossIn < 9 && fr < 6 ? Math.min(200, cost(st)) : 0, cash = st.shards - keep;
    const n = {}; st.grid.forEach(u => { if (u) n[u.k] = (n[u.k] || 0) + u.rk; });
    /* quel renfort : le débutant prend l'espèce la plus présente ; l'habitué celle qui rapporte le plus de dégâts par Éclat (dégâts déjà faits × gain du niveau / prix) */
    const worth = x => wise ? ((st.dm[x] || 0) + 1) * 0.5 / (1 + 0.5 * (lvOf(st, x) - 1)) / lvCost(st, x) : (n[x] || 0);
    const up = st.deck.filter(x => lvCost(st, x) != null && n[x]).sort((x, y) => worth(y) - worth(x))[0], upC = up ? lvCost(st, up) : 0;
    const pair = max => { for (let rk = 1; rk <= max; rk++) for (let a = 0; a < SLOTS; a++) if (st.grid[a] && st.grid[a].rk === rk) for (let b = 0; b < SLOTS; b++) if (canMerge(st, a, b)) return [a, b]; return null; };
    if (!smart) {   /* le débutant : fusionne dès qu'il peut, invoque, et ne renforce que quand il ne peut rien faire d'autre */
      const q = pair(fr < 3 ? RK_MAX : 2); if (q) return merge(st, q[0], q[1]);
      if (fr && cash >= cost(st)) return spawn(st) >= 0;
      return up && cash >= upC ? upgrade(st, up) : false;
    }
    /* l'habitué : il remplit son plateau (une fusion ne rapporte rien tant qu'il reste de la place, et coûte de la cadence dès le rang 3), puis renforce son meilleur attaquant */
    if (fr >= 2) { if (cash >= cost(st)) return spawn(st) >= 0; return up && st.shards >= upC && upC < cost(st) ? upgrade(st, up) : false; }
    const q1 = pair(1); if (q1 && st.shards >= cost(st) * 0.5) return merge(st, q1[0], q1[1]);
    if (fr && cash >= cost(st) && (!up || cost(st) <= upC)) return spawn(st) >= 0;
    if (wise && tough) { const k = st.deck.filter(x => lvCost(st, x) == null && !(st.sur && st.sur[x] > 0)).sort((x, y) => (st.dm[y] || 0) - (st.dm[x] || 0))[0]; if (k && surge(st, k)) return true; }
    if (up) return st.shards >= upC ? upgrade(st, up) : false;   /* il met de côté pour le renfort */
    if (!fr) for (let a = 0; a < SLOTS; a++) for (let b = 0; b < SLOTS; b++) if (canEat(st, a, b) && st.grid[b].rk < st.grid[a].rk) return eat(st, a, b);
    if (fr && cash >= cost(st)) return spawn(st) >= 0;
    const q = pair(RK_MAX); return q && cash >= cost(st) ? merge(st, q[0], q[1]) : false;
  }
  function botRun(o = {}) { const st = start(o); let a = 0; for (let j = 0; j < 60 * 30 * 20 && !st.over; j++) { step(st, 1 / 30); st.ev.length = 0; if ((a -= 1 / 30) <= 0) { a = 0.5; botAct(st); } } return st; }

  return {VEDETTES, VK, starMul, chaine, juste, seul, SUR, surge, surCost, VD, starAt, ready, around, COLS, ROWS, SLOTS, RK_MAX, LV_MAX, LIVES, FAM, KEYS, DECK, RAR, WEAK, NAP, RUNES, BOSSES, KIND, start, step, spawn, merge, canMerge, drop, swap, canSwap, eat, canEat, wake, hold, HUES, hueOn, mirror, HEROES, HERO_T, heroReady, heroCast,
    duel, duelStep, duelRun, DU, STYLES, STY, rivalOf, boardVal, pickMerge, pickSwap, waveT, bossCount, bossHp, refShare, hpFlow, hpPal, flowKind, power, PW_MAX, HW_MAX, rule, MET_T, MARK_T, DOOM_T, PUSH_T, SICK_T, CRIT, CRIT_X, upgrade, cost, lvOf, lvCost, free, hpOf, okRunes, okTree, on, okDeck, botAct, botRun, _addFoe: addFoe, _bossPower: bossPower};
})();
if (typeof module !== 'undefined') module.exports = Garde;
