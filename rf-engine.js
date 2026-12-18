/* Le Puits des Runes (12.212.0) : règles pures, sans écran. Jeu de cartes façon Balatro.
   Paquet de 52 cartes de Runes (4 éléments × 13 valeurs). Chaque combat : on pioche 8 cartes, on joue des mains de poker
   (paire, suite, couleur…) qui font des points × un multi ; l'ennemi meurt quand ses PV tombent à 0.
   Les Runes (5 places) sont les jokers ; les Grimoires montent une main de niveau ; les Parchemins changent des cartes.
   Testé en Node (tests/rf.test.js) ; équilibré avec le bot (botRun). */
const RF = (() => {
  'use strict';
  /* Hasard reproductible : chaque tirage avance run.n */
  const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const R = run => { const r = rng(run.seed + run.n * 7919); run.n++; return r(); };
  const pick = (run, a) => a[Math.floor(R(run) * a.length)];
  const shuffle = (run, a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R(run) * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const r2 = n => Math.round(n * 100) / 100;

  /* ---------- Cartes ---------- */
  const SUITS = {f: {n: ['Feu', 'Fire'], col: '#f97316'}, g: {n: ['Givre', 'Frost'], col: '#38bdf8'}, e: {n: ['Foudre', 'Storm'], col: '#facc15'}, o: {n: ['Ombre', 'Shadow'], col: '#a78bfa'}};
  const SK = ['f', 'g', 'e', 'o'];
  const RANKN = {11: ['V', 'J'], 12: ['D', 'Q'], 13: ['R', 'K'], 14: ['A', 'A']};
  const rankTxt = (r, en) => RANKN[r] ? RANKN[r][en ? 1 : 0] : String(r);
  const chipsOf = r => r === 14 ? 11 : r >= 11 ? 10 : r;
  const isFace = c => c.en !== 'pierre' && c.r >= 11 && c.r <= 13;
  /* Améliorations, éditions et sceaux (posés par les Parchemins, ou trouvés dans les Paquets) */
  const ENH = {
    bonus: {n: ['Bonus', 'Bonus'], d: ['+30 points quand elle compte.', '+30 chips when scored.']},
    mult: {n: ['Multi', 'Mult'], d: ['+4 multi quand elle compte.', '+4 mult when scored.']},
    verre: {n: ['Verre', 'Glass'], d: ['×2 multi quand elle compte. 1 chance sur 4 de se briser.', '×2 mult when scored. 1 in 4 chance to shatter.']},
    acier: {n: ['Acier', 'Steel'], d: ['×1,5 multi si elle reste dans ta main.', '×1.5 mult while held in hand.']},
    or: {n: ['Or', 'Gold'], d: ['+3 Or si elle est dans ta main à la fin du combat.', '+3 Gold if held in hand at the end of the fight.']},
    pierre: {n: ['Pierre', 'Stone'], d: ['+50 points. Pas de valeur ni d’élément, compte toujours.', '+50 chips. No rank or element, always scores.']},
    chance: {n: ['Chance', 'Lucky'], d: ['1 chance sur 5 : +20 multi. 1 sur 15 : +20 Or.', '1 in 5: +20 mult. 1 in 15: +20 Gold.']}
  };
  const EDI = {
    brill: {n: ['Brillante', 'Foil'], d: ['+50 points.', '+50 chips.']},
    holo: {n: ['Holo', 'Holo'], d: ['+10 multi.', '+10 mult.']},
    poly: {n: ['Polychrome', 'Polychrome'], d: ['×1,5 multi.', '×1.5 mult.']}
  };
  const SEAL = {
    rouge: {n: ['Sceau rouge', 'Red seal'], d: ['La carte compte deux fois.', 'The card scores twice.']},
    or: {n: ['Sceau d’or', 'Gold seal'], d: ['+3 Or quand elle compte.', '+3 Gold when scored.']}
  };
  function deck0(run) { const d = []; SK.forEach(s => { for (let r = 2; r <= 14; r++) d.push({id: ++run.uid, r, s}); }); return d; }
  const cardOf = (run, id) => run.deck.find(c => c.id === id);

  /* ---------- Mains de poker ---------- */
  const HANDS = {
    haute: {n: ['Carte haute', 'High card'], ch: 5, mu: 1, up: [10, 1]},
    paire: {n: ['Paire', 'Pair'], ch: 10, mu: 2, up: [15, 1]},
    double: {n: ['Double paire', 'Two pair'], ch: 20, mu: 2, up: [20, 1]},
    brelan: {n: ['Brelan', 'Three of a kind'], ch: 30, mu: 3, up: [20, 2]},
    suite: {n: ['Suite', 'Straight'], ch: 30, mu: 4, up: [30, 3]},
    couleur: {n: ['Couleur', 'Flush'], ch: 35, mu: 4, up: [15, 2]},
    full: {n: ['Full', 'Full house'], ch: 40, mu: 4, up: [25, 2]},
    carre: {n: ['Carré', 'Four of a kind'], ch: 60, mu: 7, up: [30, 3]},
    qflush: {n: ['Quinte flush', 'Straight flush'], ch: 100, mu: 8, up: [40, 4]},
    cinq: {n: ['Cinq pareilles', 'Five of a kind'], ch: 120, mu: 12, up: [35, 3]}
  };
  const HK = ['haute', 'paire', 'double', 'brelan', 'suite', 'couleur', 'full', 'carre', 'qflush', 'cinq'];
  const handVal = (run, k) => { const H = HANDS[k], lv = (run.hl[k] || {}).lv || 1; return {ch: H.ch + H.up[0] * (lv - 1), mu: H.mu + H.up[1] * (lv - 1), lv}; };

  /* Trouve la meilleure main dans les cartes jouées. four = Couleur et Suite à 4 cartes ; gap = Suite avec un trou. */
  function evalHand(cards, {four = false, gap = false, smear = false} = {}) {
    const real = cards.filter(c => c.en !== 'pierre'), stones = cards.filter(c => c.en === 'pierre');
    const need = four ? 4 : 5, by = {};
    real.forEach(c => { (by[c.r] = by[c.r] || []).push(c); });
    const groups = Object.values(by).sort((a, b) => b.length - a.length || b[0].r - a[0].r);
    const suitKey = c => smear ? (c.s === 'f' || c.s === 'e' ? 'w' : 'c') : c.s;
    const bs = {}; real.forEach(c => { (bs[suitKey(c)] = bs[suitKey(c)] || []).push(c); });
    const flushSet = Object.values(bs).find(a => a.length >= need) || null;
    /* Suite : valeurs distinctes consécutives (As haut ou bas), un trou d'une valeur permis avec gap */
    let straightSet = null; {
      const rs = [...new Set(real.map(c => c.r))]; if (rs.includes(14)) rs.push(1); rs.sort((a, b) => a - b);
      let best = [];
      for (let i = 0; i < rs.length; i++) { const run = [rs[i]]; for (let j = i + 1; j < rs.length; j++) { const d = rs[j] - run[run.length - 1]; if (d === 1 || (gap && d === 2)) run.push(rs[j]); else if (d > 2 || !gap) break; } if (run.length > best.length) best = run; }
      if (best.length >= need) { const want = best.map(r => r === 1 ? 14 : r); straightSet = want.map(r => real.find(c => c.r === r)); }
    }
    const n0 = groups[0] ? groups[0].length : 0, n1 = groups[1] ? groups[1].length : 0;
    const has = {haute: real.length > 0, paire: n0 >= 2, double: n0 >= 2 && n1 >= 2, brelan: n0 >= 3, carre: n0 >= 4, cinq: n0 >= 5, suite: !!straightSet, couleur: !!flushSet, full: n0 >= 3 && n1 >= 2};
    has.qflush = has.suite && has.couleur && straightSet.every(c => flushSet.includes(c));
    let type = 'haute', sc = [];
    if (has.cinq) { type = 'cinq'; sc = groups[0]; }
    else if (has.qflush) { type = 'qflush'; sc = [...new Set([...straightSet, ...flushSet])]; }
    else if (has.carre) { type = 'carre'; sc = groups[0]; }
    else if (has.full) { type = 'full'; sc = [...groups[0], ...groups[1]]; }
    else if (has.couleur) { type = 'couleur'; sc = flushSet; }
    else if (has.suite) { type = 'suite'; sc = straightSet; }
    else if (has.brelan) { type = 'brelan'; sc = groups[0]; }
    else if (has.double) { type = 'double'; sc = [...groups[0], ...groups[1]]; }
    else if (has.paire) { type = 'paire'; sc = groups[0]; }
    else if (real.length) { sc = [real.slice().sort((a, b) => b.r - a.r)[0]]; }
    if (!real.length && stones.length) type = 'haute';
    sc = [...sc, ...stones];
    /* garder l'ordre joué */
    sc = cards.filter(c => sc.includes(c));
    return {type, scoring: sc, has};
  }

  /* ---------- Runes (les jokers) ---------- */
  const SUITRUNE = (s, n) => ({r: 'c', p: 5, n, d: () => [`+3 multi pour chaque carte de ${SUITS[s].n[0]} qui compte.`, `+3 mult for each ${SUITS[s].n[1]} card scored.`], card: (x, c) => x.suit(c, s) ? {mu: 3} : null});
  const HASRUNE = (k, mu, ch, xm) => x => x.has[k] ? (xm ? {xm} : ch ? {ch} : {mu}) : null;
  const RUNES = {
    /* Communes */
    fureur: {r: 'c', p: 2, n: ['Fureur', 'Fury'], d: () => ['+4 multi.', '+4 mult.'], end: () => ({mu: 4})},
    braise: SUITRUNE('f', ['Braise', 'Ember']),
    glace: SUITRUNE('g', ['Glace', 'Ice']),
    orage: SUITRUNE('e', ['Orage', 'Thunder']),
    nuit: SUITRUNE('o', ['Nuit', 'Night']),
    jumeaux: {r: 'c', p: 3, n: ['Jumeaux', 'Twins'], d: () => ['+8 multi si la main contient une Paire.', '+8 mult if the hand contains a Pair.'], end: HASRUNE('paire', 8)},
    trio: {r: 'c', p: 4, n: ['Trio', 'Trio'], d: () => ['+12 multi si la main contient un Brelan.', '+12 mult if the hand contains Three of a kind.'], end: HASRUNE('brelan', 12)},
    serpent: {r: 'c', p: 4, n: ['Serpent', 'Serpent'], d: () => ['+12 multi si la main contient une Suite.', '+12 mult if the hand contains a Straight.'], end: HASRUNE('suite', 12)},
    maree: {r: 'c', p: 4, n: ['Marée', 'Tide'], d: () => ['+10 multi si la main contient une Couleur.', '+10 mult if the hand contains a Flush.'], end: HASRUNE('couleur', 10)},
    duelliste: {r: 'c', p: 3, n: ['Duelliste', 'Duelist'], d: () => ['+50 points si la main contient une Paire.', '+50 chips if the hand contains a Pair.'], end: HASRUNE('paire', 0, 50)},
    sournois: {r: 'c', p: 4, n: ['Sournois', 'Sneak'], d: () => ['+100 points si la main contient un Brelan.', '+100 chips if the hand contains Three of a kind.'], end: HASRUNE('brelan', 0, 100)},
    petite: {r: 'c', p: 5, n: ['Petite main', 'Small hand'], d: () => ['+20 multi si tu joues 3 cartes ou moins.', '+20 mult if you play 3 cards or fewer.'], end: x => x.played.length <= 3 ? {mu: 20} : null},
    banniere: {r: 'c', p: 5, n: ['Bannière', 'Banner'], d: () => ['+30 points par Défausse qui te reste.', '+30 chips per Discard left.'], end: x => x.f.discards ? {ch: 30 * x.f.discards} : null},
    cime: {r: 'c', p: 5, n: ['Cime', 'Summit'], d: () => ['+15 multi quand il ne te reste aucune Défausse.', '+15 mult when you have no Discards left.'], end: x => x.f.discards === 0 ? {mu: 15} : null},
    pair: {r: 'c', p: 4, n: ['Le Pair', 'Even'], d: () => ['+4 multi pour chaque 10, 8, 6, 4 ou 2 qui compte.', '+4 mult for each 10, 8, 6, 4 or 2 scored.'], card: (x, c) => c.en !== 'pierre' && c.r <= 10 && c.r % 2 === 0 ? {mu: 4} : null},
    impair: {r: 'c', p: 4, n: ['L’Impair', 'Odd'], d: () => ['+31 points pour chaque As, 9, 7, 5 ou 3 qui compte.', '+31 chips for each Ace, 9, 7, 5 or 3 scored.'], card: (x, c) => c.en !== 'pierre' && (c.r === 14 || (c.r <= 9 && c.r % 2 === 1)) ? {ch: 31} : null},
    savant: {r: 'c', p: 4, n: ['Savant', 'Scholar'], d: () => ['Chaque As qui compte : +20 points et +4 multi.', 'Each Ace scored: +20 chips and +4 mult.'], card: (x, c) => c.en !== 'pierre' && c.r === 14 ? {ch: 20, mu: 4} : null},
    masque: {r: 'c', p: 4, n: ['Masque', 'Mask'], d: () => ['+30 points pour chaque figure (V, D, R) qui compte.', '+30 chips for each face card (J, Q, K) scored.'], card: (x, c) => isFace(c) ? {ch: 30} : null},
    sourire: {r: 'c', p: 4, n: ['Sourire', 'Smile'], d: () => ['+5 multi pour chaque figure (V, D, R) qui compte.', '+5 mult for each face card (J, Q, K) scored.'], card: (x, c) => isFace(c) ? {mu: 5} : null},
    avare: {r: 'c', p: 5, n: ['Avare', 'Miser'], d: () => ['+2 points pour chaque Or que tu as.', '+2 chips for each Gold you have.'], end: x => x.run.gold > 0 ? {ch: 2 * x.run.gold} : null},
    bourse: {r: 'c', p: 6, n: ['Bourse', 'Purse'], d: () => ['+4 Or à la fin de chaque combat gagné.', '+4 Gold at the end of each fight won.'], win: run => { run.gold += 4; return 4; }},
    abstrait: {r: 'c', p: 4, n: ['Abstrait', 'Abstract'], d: run => [`+3 multi par Rune que tu as (${3 * run.runes.length}).`, `+3 mult per Rune you own (${3 * run.runes.length}).`], end: x => ({mu: 3 * x.run.runes.length})},
    /* Peu communes */
    bougie: {r: 'u', p: 6, n: ['Bougie verte', 'Green candle'], d: run => [`+1 multi par main jouée, −1 par Défausse (${cnt(run, 'bougie')}).`, `+1 mult per hand played, −1 per Discard (${cnt(run, 'bougie')}).`], play: run => add(run, 'bougie', 1), disc: run => add(run, 'bougie', -1, 0), end: x => cnt(x.run, 'bougie') ? {mu: cnt(x.run, 'bougie')} : null},
    glacon: {r: 'u', p: 5, n: ['Glaçon', 'Ice cube'], d: run => [`+${100 - 5 * cnt(run, 'glacon')} points, fond de 5 à chaque main jouée.`, `+${100 - 5 * cnt(run, 'glacon')} chips, melts by 5 each hand played.`], play: run => add(run, 'glacon', 1), end: x => ({ch: Math.max(0, 100 - 5 * cnt(x.run, 'glacon'))})},
    echo: {r: 'u', p: 6, n: ['Écho', 'Echo'], d: () => ['La première carte qui compte compte 2 fois de plus.', 'The first scored card scores 2 more times.'], re: (x, c, i) => i === 0 ? 2 : 0},
    lance: {r: 'u', p: 6, n: ['Lance', 'Spear'], d: () => ['Les 2, 3, 4 et 5 qui comptent comptent deux fois.', 'Scored 2s, 3s, 4s and 5s score twice.'], re: (x, c) => c.en !== 'pierre' && c.r <= 5 ? 1 : 0},
    couronne: {r: 'u', p: 6, n: ['Couronne', 'Crown'], d: () => ['Les figures qui comptent comptent deux fois.', 'Scored face cards score twice.'], re: (x, c) => isFace(c) ? 1 : 0},
    quatre: {r: 'u', p: 7, n: ['Quatre doigts', 'Four fingers'], d: () => ['Couleur et Suite se font avec 4 cartes.', 'Flushes and Straights need only 4 cards.'], flag: 'four'},
    raccourci: {r: 'u', p: 7, n: ['Raccourci', 'Shortcut'], d: () => ['Tes Suites peuvent sauter une valeur (ex. 3 5 6 8 9).', 'Straights can skip one rank (e.g. 3 5 6 8 9).'], flag: 'gap'},
    alliage: {r: 'u', p: 7, n: ['Alliage', 'Alloy'], d: () => ['Feu et Foudre comptent comme le même élément, Givre et Ombre aussi.', 'Fire and Storm count as the same element, so do Frost and Shadow.'], flag: 'smear'},
    baron: {r: 'u', p: 8, n: ['Baron', 'Baron'], d: () => ['Chaque Roi qui reste dans ta main : ×1,5 multi.', 'Each King held in hand: ×1.5 mult.'], held: (x, c) => c.en !== 'pierre' && c.r === 13 ? {xm: 1.5} : null},
    constellation: {r: 'u', p: 6, n: ['Constellation', 'Constellation'], d: run => [`×0,1 multi par Grimoire utilisé (×${r2(1 + .1 * cnt(run, 'constellation'))}).`, `×0.1 mult per Grimoire used (×${r2(1 + .1 * cnt(run, 'constellation'))}).`], end: x => cnt(x.run, 'constellation') ? {xm: r2(1 + .1 * cnt(x.run, 'constellation'))} : null},
    forgeron: {r: 'u', p: 7, n: ['Forgeron', 'Smith'], d: run => [`+4 points chaque fois qu’une carte compte, pour toujours (+${4 * cnt(run, 'forgeron')}).`, `+4 chips every time a card is scored, forever (+${4 * cnt(run, 'forgeron')}).`], card: (x, c) => { if (x.commit) add(x.run, 'forgeron', 1); return null; }, end: x => cnt(x.run, 'forgeron') ? {ch: 4 * cnt(x.run, 'forgeron')} : null},
    tresor: {r: 'u', p: 6, n: ['Trésor', 'Treasure'], d: () => ['Les cartes qui comptent donnent 1 Or si elles sont de Foudre.', 'Scored Storm cards give 1 Gold.'], card: (x, c) => x.suit(c, 'e') ? {go: 1} : null},
    mystere: {r: 'u', p: 6, n: ['Mystère', 'Mystery'], d: () => ['+0 à +23 multi au hasard.', '+0 to +23 mult at random.'], end: x => x.commit ? {mu: Math.floor(R(x.run) * 24)} : null},
    acrobate: {r: 'u', p: 6, n: ['Acrobate', 'Acrobat'], d: () => ['×3 multi sur ta dernière Frappe du combat.', '×3 mult on your last Strike of the fight.'], end: x => x.f.hands === 1 ? {xm: 3} : null},
    miroir: {r: 'r', p: 10, n: ['Miroir', 'Mirror'], d: () => ['Copie l’effet de la Rune à sa droite.', 'Copies the Rune to its right.']},
    /* Rares : × multi */
    duo: {r: 'r', p: 8, n: ['Le Duo', 'The Duo'], d: () => ['×2 multi si la main contient une Paire.', '×2 mult if the hand contains a Pair.'], end: HASRUNE('paire', 0, 0, 2)},
    tribu: {r: 'r', p: 8, n: ['La Tribu', 'The Tribe'], d: () => ['×2 multi si la main contient une Couleur.', '×2 mult if the hand contains a Flush.'], end: HASRUNE('couleur', 0, 0, 2)},
    ordre: {r: 'r', p: 8, n: ['L’Ordre', 'The Order'], d: () => ['×3 multi si la main contient une Suite.', '×3 mult if the hand contains a Straight.'], end: HASRUNE('suite', 0, 0, 3)},
    famille: {r: 'r', p: 8, n: ['La Famille', 'The Family'], d: () => ['×4 multi si la main contient un Carré.', '×4 mult if the hand contains Four of a kind.'], end: HASRUNE('carre', 0, 0, 4)},
    trinite: {r: 'r', p: 8, n: ['La Trinité', 'The Trinity'], d: () => ['×3 multi si la main contient un Brelan.', '×3 mult if the hand contains Three of a kind.'], end: HASRUNE('brelan', 0, 0, 3)},
    hydre: {r: 'r', p: 9, n: ['Hydre', 'Hydra'], d: run => [`×0,25 multi de plus pour chaque carte ajoutée au paquet (×${r2(1 + .25 * cnt(run, 'hydre'))}).`, `Gains ×0.25 mult for each card added to your deck (×${r2(1 + .25 * cnt(run, 'hydre'))}).`], end: x => cnt(x.run, 'hydre') ? {xm: r2(1 + .25 * cnt(x.run, 'hydre'))} : null},
    phenix: {r: 'r', p: 9, n: ['Phénix', 'Phoenix'], d: run => [`×0,1 multi de plus à chaque carte de Verre brisée ou détruite (×${r2(1 + .1 * cnt(run, 'phenix'))}).`, `Gains ×0.1 mult each time a card is shattered or destroyed (×${r2(1 + .1 * cnt(run, 'phenix'))}).`], end: x => cnt(x.run, 'phenix') ? {xm: r2(1 + .1 * cnt(x.run, 'phenix'))} : null},
    rois: {r: 'r', p: 9, n: ['Le Trône', 'The Throne'], d: () => ['Chaque Roi ou Dame qui compte : ×2 multi.', 'Each King or Queen scored: ×2 mult.'], card: (x, c) => c.en !== 'pierre' && (c.r === 12 || c.r === 13) ? {xm: 2} : null},
    sang: {r: 'r', p: 9, n: ['Soif de sang', 'Bloodthirst'], d: run => [`×0,5 multi de plus à chaque Boss vaincu (×${r2(1 + .5 * cnt(run, 'sang'))}).`, `Gains ×0.5 mult for each Boss slain (×${r2(1 + .5 * cnt(run, 'sang'))}).`], boss: run => add(run, 'sang', 1), end: x => cnt(x.run, 'sang') ? {xm: r2(1 + .5 * cnt(x.run, 'sang'))} : null},
    /* Légendaires */
    eclipse: {r: 'l', p: 15, n: ['Éclipse', 'Eclipse'], d: () => ['Chaque carte qui compte : ×1,5 multi.', 'Each scored card: ×1.5 mult.'], card: () => ({xm: 1.5})},
    ouroboros: {r: 'l', p: 15, n: ['Ouroboros', 'Ouroboros'], d: () => ['Toutes les cartes qui comptent comptent deux fois.', 'All scored cards score twice.'], re: () => 1}
  };
  const cnt = (run, id) => (run.rv && run.rv[id]) | 0;
  const add = (run, id, n, min = -1e9) => { run.rv = run.rv || {}; run.rv[id] = Math.max(min, cnt(run, id) + n); };
  const RAR = {c: {n: ['Commune', 'Common'], w: 70, col: '#a1a1aa'}, u: {n: ['Peu commune', 'Uncommon'], w: 25, col: '#4ade80'}, r: {n: ['Rare', 'Rare'], w: 5, col: '#f87171'}, l: {n: ['Légendaire', 'Legendary'], w: 0, col: '#c084fc'}};
  /* Runes actives de gauche à droite (le Miroir copie sa voisine de droite ; le Voleur du Boss coupe la plus à droite) */
  function active(run, f) {
    let L = run.runes.slice(); if (f && f.mod === 'voleur' && L.length) L = L.slice(0, -1);
    return L.map((id, i) => id === 'miroir' ? (L[i + 1] && L[i + 1] !== 'miroir' ? {id: L[i + 1], at: i} : null) : {id, at: i}).filter(Boolean);
  }
  const flags = (run, f) => { const o = {}; active(run, f).forEach(a => { const F = RUNES[a.id].flag; if (F) o[F] = true; }); return o; };

  /* ---------- Consommables : Grimoires (monter une main) et Parchemins (changer des cartes) ---------- */
  const GRIM = Object.fromEntries(HK.map(k => ['g_' + k, {kind: 'grim', p: 3, hand: k, n: [`Grimoire : ${HANDS[k].n[0]}`, `Grimoire: ${HANDS[k].n[1]}`], d: () => [`Monte la main « ${HANDS[k].n[0]} » d’un niveau (+${HANDS[k].up[0]} points, +${HANDS[k].up[1]} multi).`, `Levels up “${HANDS[k].n[1]}” (+${HANDS[k].up[0]} chips, +${HANDS[k].up[1]} mult).`]}]));
  const ENHP = (k, max) => ({kind: 'parch', p: 3, sel: [1, max], n: [`Parchemin : ${ENH[k].n[0]}`, `Scroll: ${ENH[k].n[1]}`], d: () => [`${max > 1 ? `Jusqu’à ${max} cartes choisies deviennent` : 'Une carte choisie devient'} « ${ENH[k].n[0]} » : ${ENH[k].d[0]}`, `${max > 1 ? `Up to ${max} selected cards become` : 'One selected card becomes'} “${ENH[k].n[1]}”: ${ENH[k].d[1]}`], go: (run, cs) => cs.forEach(c => { c.en = k; })});
  const SUITP = s => ({kind: 'parch', p: 3, sel: [1, 3], n: [`Parchemin : ${SUITS[s].n[0]}`, `Scroll: ${SUITS[s].n[1]}`], d: () => [`Jusqu’à 3 cartes choisies deviennent du ${SUITS[s].n[0]}.`, `Up to 3 selected cards become ${SUITS[s].n[1]}.`], go: (run, cs) => cs.forEach(c => { c.s = s; })});
  const PARCH = {
    p_bonus: ENHP('bonus', 2), p_mult: ENHP('mult', 2), p_verre: ENHP('verre', 1), p_acier: ENHP('acier', 1), p_or: ENHP('or', 1), p_pierre: ENHP('pierre', 1), p_chance: ENHP('chance', 2),
    p_f: SUITP('f'), p_g: SUITP('g'), p_e: SUITP('e'), p_o: SUITP('o'),
    p_force: {kind: 'parch', p: 3, sel: [1, 2], n: ['Parchemin : Force', 'Scroll: Strength'], d: () => ['Jusqu’à 2 cartes choisies montent d’une valeur (le Roi devient As).', 'Up to 2 selected cards go up one rank (King becomes Ace).'], go: (run, cs) => cs.forEach(c => { c.r = c.r >= 14 ? 2 : c.r + 1; })},
    p_mort: {kind: 'parch', p: 3, sel: [2, 2], n: ['Parchemin : Reflet', 'Scroll: Reflection'], d: () => ['Choisis 2 cartes : celle de gauche devient une copie de celle de droite.', 'Pick 2 cards: the left one becomes a copy of the right one.'], go: (run, cs) => { const [a, b] = cs; ['r', 's', 'en', 'ed', 'sc'].forEach(k => { if (b[k] === undefined) delete a[k]; else a[k] = b[k]; }); }},
    p_pendu: {kind: 'parch', p: 3, sel: [1, 2], n: ['Parchemin : Bûcher', 'Scroll: Pyre'], d: () => ['Détruit jusqu’à 2 cartes choisies (paquet plus petit, mains plus faciles).', 'Destroys up to 2 selected cards (smaller deck, easier hands).'], go: (run, cs) => destroy(run, cs)},
    p_ermite: {kind: 'parch', p: 3, sel: [0, 0], n: ['Parchemin : Ermite', 'Scroll: Hermit'], d: () => ['Double ton Or (20 de plus au maximum).', 'Doubles your Gold (20 more at most).'], go: run => { run.gold += Math.min(20, Math.max(0, run.gold)); }},
    p_jugement: {kind: 'parch', p: 3, sel: [0, 0], n: ['Parchemin : Jugement', 'Scroll: Judgement'], d: () => ['Crée une Rune au hasard (s’il te reste une place).', 'Creates a random Rune (if you have a free slot).'], ok: run => run.runes.length < slots(run), go: run => { const id = rollRune(run); if (id) run.runes.push(id); }},
    p_etoile: {kind: 'parch', p: 3, sel: [0, 0], n: ['Parchemin : Étoile', 'Scroll: Star'], d: () => ['Crée 2 Grimoires au hasard (s’il te reste de la place).', 'Creates 2 random Grimoires (if you have room).'], go: run => { for (let k = 0; k < 2 && run.cons.length < consSlots(run); k++) run.cons.push('g_' + pick(run, HK.slice(0, 8))); }}
  };
  const CONS = {...GRIM, ...PARCH};
  function destroy(run, cs) { const ids = cs.map(c => c.id); run.deck = run.deck.filter(c => !ids.includes(c.id)); const f = run.fight; if (f) { f.hand = f.hand.filter(i => !ids.includes(i)); f.pile = f.pile.filter(i => !ids.includes(i)); f.sel = f.sel.filter(i => !ids.includes(i)); } if (run.runes.includes('phenix')) add(run, 'phenix', cs.length); }

  /* ---------- Ennemis et Boss ---------- */
  const MODS = {
    mur: {n: ['Le Mur', 'The Wall'], d: ['Il a deux fois plus de vie.', 'It has twice the health.']},
    mf: {n: ['L’Éteignoir', 'The Snuffer'], d: ['Les cartes de Feu ne comptent pas.', 'Fire cards don’t score.'], deb: 'f'},
    mg: {n: ['Le Dégel', 'The Thaw'], d: ['Les cartes de Givre ne comptent pas.', 'Frost cards don’t score.'], deb: 'g'},
    me: {n: ['La Terre', 'The Ground'], d: ['Les cartes de Foudre ne comptent pas.', 'Storm cards don’t score.'], deb: 'e'},
    mo: {n: ['L’Aube', 'The Dawn'], d: ['Les cartes d’Ombre ne comptent pas.', 'Shadow cards don’t score.'], deb: 'o'},
    fer: {n: ['Le Fer', 'The Iron'], d: ['Les points et le multi de base des mains sont divisés par deux.', 'Base chips and mult of hands are halved.']},
    oeil: {n: ['L’Œil', 'The Eye'], d: ['Chaque sorte de main ne peut être jouée qu’une fois.', 'Each hand type can only be played once.']},
    bouche: {n: ['La Bouche', 'The Mouth'], d: ['Une seule sorte de main pendant ce combat.', 'Only one hand type this fight.']},
    poids: {n: ['Le Poids', 'The Weight'], d: ['Une carte de moins en main.', 'One fewer card in hand.']},
    psyche: {n: ['La Psyché', 'The Psyche'], d: ['Tu dois jouer 5 cartes.', 'You must play 5 cards.']},
    crochet: {n: ['Le Crochet', 'The Hook'], d: ['Après chaque Frappe, 2 cartes de ta main sont défaussées au hasard.', 'After each Strike, 2 random cards in hand are discarded.']},
    voleur: {n: ['Le Voleur', 'The Thief'], d: ['Ta Rune la plus à droite ne marche pas.', 'Your rightmost Rune doesn’t work.']},
    aiguille: {n: ['L’Aiguille', 'The Needle'], d: ['Une seule Frappe, mais moitié moins de vie.', 'Only one Strike, but half the health.']}
  };
  const BIOMES = [
    {k: 'catacombes', mob: ['loup', 'araignee', 'spectre', 'rat', 'garde_os', 'nuee'], big: ['chevalier', 'hydre', 'alchimiste', 'fossoyeur'], boss: ['medusa', 'givrefer', 'devoreur', 'colosse']},
    {k: 'givre', mob: ['revenant', 'stalker', 'harpie', 'esprit_glace', 'yeti'], big: ['sentinelle_glace', 'sorciere'], boss: ['blizzard', 'reine_givre']},
    {k: 'forge', mob: ['pyromancien', 'golem_laitier', 'diablotin', 'molosse', 'automate'], big: ['forgeron', 'chaines'], boss: ['ignis', 'titan_enclume']},
    {k: 'neant', mob: ['eclat', 'acolyte', 'oeil', 'ombre', 'creux'], big: ['gardien_astral', 'oracle'], boss: ['leviathan', 'archonte']}
  ];
  const biome = ante => BIOMES[Math.floor((ante - 1) / 2) % BIOMES.length];
  /* Réglages : la vie des ennemis suit les mises de Balatro (×1 petit, ×1,5 gros, ×2 Boss) */
  const TUNE = {antes: 8, hp: [0, 300, 800, 2000, 5000, 11000, 20000, 35000, 50000], loop: 3, kindMul: [1, 1.5, 2], hands: 4, discards: 3, handSize: 8, lives: 3, gold0: 4, pay: [3, 4, 5], interest: 5, slots: 5, cons: 2, reroll: 5, shopN: 2};
  const hpOf = (ante, kind) => { const b = ante <= TUNE.antes ? TUNE.hp[ante] : TUNE.hp[TUNE.antes] * Math.pow(TUNE.loop, ante - TUNE.antes); return Math.round(b * TUNE.kindMul[kind]); };

  /* ---------- Classes (la classe du héros dans l'appli) ---------- */
  const CLASSES = {
    g: {n: ['Guerrier', 'Warrior'], d: ['+1 Frappe à chaque combat.', '+1 Strike every fight.']},
    r: {n: ['Rôdeur', 'Ranger'], d: ['+1 Défausse à chaque combat.', '+1 Discard every fight.']},
    m: {n: ['Moine', 'Monk'], d: ['+1 carte en main.', '+1 card in hand.']},
    s: {n: ['Soigneur', 'Healer'], d: ['+1 Vie.', '+1 Life.']},
    gm: {n: ['Templier', 'Templar'], d: ['Commence avec la Rune Fureur.', 'Starts with the Fury Rune.']},
    gs: {n: ['Paladin', 'Paladin'], d: ['Commence avec 10 Or de plus.', 'Starts with 10 more Gold.']},
    gr: {n: ['Lame du Col', 'Pass Blade'], d: ['Paire et Brelan commencent au niveau 2.', 'Pair and Three of a kind start at level 2.']},
    mr: {n: ['Ombre', 'Shade'], d: ['+2 Or à chaque combat gagné.', '+2 Gold for each fight won.']},
    rs: {n: ['Druide', 'Druid'], d: ['+1 place de consommable.', '+1 consumable slot.']},
    ms: {n: ['Sage', 'Sage'], d: ['+1 place de Rune.', '+1 Rune slot.']}
  };
  const slots = run => TUNE.slots + (run.cls === 'ms' ? 1 : 0);
  const consSlots = run => TUNE.cons + (run.cls === 'rs' ? 1 : 0);

  /* ---------- Run ---------- */
  function newRun({seed = Date.now() % 2147483647, cls = 'g', free = true} = {}) {
    const run = {v: 2, seed: seed | 0, n: 0, uid: 0, cls: CLASSES[cls] ? cls : 'g', gold: TUNE.gold0 + (cls === 'gs' ? 10 : 0), ante: 1, kind: 0, runes: cls === 'gm' ? ['fureur'] : [], rv: {}, cons: [],
      hl: Object.fromEntries(HK.map(k => [k, {lv: 1, n: 0}])), deck: [], fight: null, shop: null, pack: null, over: null, endless: false, free: !!free, best: 0, kills: 0, hands: 0, last: null};
    run.livesMax = TUNE.lives + (run.cls === 's' ? 1 : 0); run.lives = run.livesMax;
    if (run.cls === 'gr') { run.hl.paire.lv = 2; run.hl.brelan.lv = 2; }
    run.deck = deck0(run); rollBoss(run); return run;
  }
  function startFight(run) {
    const B = biome(run.ante), kind = run.kind, list = kind === 2 ? B.boss : kind === 1 ? B.big : B.mob;
    if (kind === 2 && (!run.boss || run.boss.ante !== run.ante)) rollBoss(run);
    const mod = kind === 2 ? run.boss.mod : null;
    let hp = hpOf(run.ante, kind); if (mod === 'mur') hp *= 2; if (mod === 'aiguille') hp = Math.round(hp / 2);
    const f = {foe: {id: kind === 2 ? run.boss.foe : pick(run, list), hp, max: hp}, biome: B.k, mod, hands: mod === 'aiguille' ? 1 : TUNE.hands + (run.cls === 'g' ? 1 : 0), discards: TUNE.discards + (run.cls === 'r' ? 1 : 0),
      size: TUNE.handSize + (run.cls === 'm' ? 1 : 0) - (mod === 'poids' ? 1 : 0), pile: shuffle(run, run.deck.map(c => c.id)), hand: [], sel: [], used: [], over: null, n: 0, sort: run.sort || 'r'};
    run.fight = f; drawUp(run, f); return f;
  }
  /* Le Boss de la Profondeur est connu d'avance (montré à la boutique) */
  function rollBoss(run) { const B = biome(run.ante); run.boss = {ante: run.ante, mod: pick(run, Object.keys(MODS)), foe: pick(run, B.boss)}; return run.boss; }
  function drawUp(run, f) { while (f.hand.length < f.size && f.pile.length) f.hand.push(f.pile.shift()); sortHand(run, f); }
  function sortHand(run, f, by) {
    if (by) { f.sort = by; run.sort = by; }
    const so = SK.indexOf.bind(SK);
    f.hand.sort((a, b) => { const A = cardOf(run, a), B = cardOf(run, b); if (!A || !B) return 0; const ra = A.en === 'pierre' ? 0 : A.r, rb = B.en === 'pierre' ? 0 : B.r; return f.sort === 's' ? (so(A.s) - so(B.s) || rb - ra) : (rb - ra || so(A.s) - so(B.s)); });
  }
  function toggle(run, f, id) {
    const i = f.sel.indexOf(id); if (i >= 0) { f.sel.splice(i, 1); return true; }
    if (f.sel.length >= 5) return false; f.sel.push(id); return true;
  }
  const ixOf = run => { const M = new Map(); run.deck.forEach(c => M.set(c.id, c)); return M; };
  const selCards = (run, f, ids = f.sel, M = ixOf(run)) => f.hand.filter(i => ids.includes(i)).map(i => M.get(i));
  /* Peut-on jouer ces cartes ? (règles du Boss) */
  function canPlay(run, f, ids = f.sel) {
    if (!ids.length || f.hands <= 0 || f.over) return {ok: false};
    if (f.mod === 'psyche' && ids.length < 5) return {ok: false, why: 'psyche'};
    const ev = evalHand(selCards(run, f, ids), flags(run, f));
    if (f.mod === 'oeil' && f.used.includes(ev.type)) return {ok: false, why: 'oeil', type: ev.type};
    if (f.mod === 'bouche' && f.used.length && f.used[0] !== ev.type) return {ok: false, why: 'bouche', type: ev.type};
    return {ok: true, type: ev.type};
  }

  /* Le calcul d'une main. Rend les étapes (pour l'animation) et le total ; commit = vraie Frappe (hasard tiré, compteurs qui grandissent). */
  function score(run, f, ids = f.sel, commit = false) {
    const M = ixOf(run), played = selCards(run, f, ids, M), fl = flags(run, f), ev0 = evalHand(played, fl), hv = handVal(run, ev0.type);
    const deb = f.mod && MODS[f.mod].deb, dead = c => deb && c.en !== 'pierre' && (c.s === deb || (fl.smear && ((deb === 'f' || deb === 'e') ? (c.s === 'f' || c.s === 'e') : (c.s === 'g' || c.s === 'o'))));
    const half = f.mod === 'fer';
    const st = {ch: half ? Math.ceil(hv.ch / 2) : hv.ch, mu: half ? Math.max(1, Math.ceil(hv.mu / 2)) : hv.mu, go: 0}, ev = [{t: 'hand', type: ev0.type, lv: hv.lv, ch: st.ch, mu: st.mu}];
    const A = active(run, f), broke = [];
    const x = {run, f, played, scoring: ev0.scoring, has: ev0.has, type: ev0.type, commit, suit: (c, s) => c.en !== 'pierre' && (c.s === s || (fl.smear && ((s === 'f' || s === 'e') ? (c.s === 'f' || c.s === 'e') : (c.s === 'g' || c.s === 'o')))) };
    const put = (d, src) => { if (!d) return; let any = false;
      if (d.ch) { st.ch += d.ch; any = true; } if (d.mu) { st.mu = r2(st.mu + d.mu); any = true; } if (d.xm && d.xm !== 1) { st.mu = r2(st.mu * d.xm); any = true; } if (d.go) { st.go += d.go; any = true; }
      if (any) ev.push({...src, d, ch: st.ch, mu: st.mu}); };
    ev0.scoring.forEach((c, i) => {
      if (dead(c)) { ev.push({t: 'dead', id: c.id, ch: st.ch, mu: st.mu}); return; }
      let times = 1 + (c.sc === 'rouge' ? 1 : 0); A.forEach(a => { const R0 = RUNES[a.id]; if (R0.re) times += R0.re(x, c, i) || 0; });
      for (let t = 0; t < times; t++) {
        const src = {t: 'card', id: c.id, re: t > 0};
        put({ch: c.en === 'pierre' ? 50 : chipsOf(c.r) + (c.en === 'bonus' ? 30 : 0)}, src);
        if (c.en === 'mult') put({mu: 4}, src);
        if (c.en === 'chance') { if (commit) { if (R(run) < .2) put({mu: 20}, {...src, luck: 1}); if (R(run) < 1 / 15) put({go: 20}, {...src, luck: 1}); } }
        if (c.ed === 'brill') put({ch: 50}, src); if (c.ed === 'holo') put({mu: 10}, src); if (c.ed === 'poly') put({xm: 1.5}, src);
        if (c.en === 'verre') put({xm: 2}, src);
        if (c.sc === 'or') put({go: 3}, src);
        A.forEach(a => { const R0 = RUNES[a.id]; if (R0.card) put(R0.card(x, c, i), {t: 'rune', rid: a.id, at: a.at, id: c.id}); });
      }
      if (commit && c.en === 'verre' && R(run) < .25) broke.push(c);
    });
    /* Cartes gardées en main */
    f.hand.filter(i => !ids.includes(i)).map(i => M.get(i)).forEach(c => {
      if (dead(c)) return;
      if (c.en === 'acier') put({xm: 1.5}, {t: 'held', id: c.id});
      A.forEach(a => { const R0 = RUNES[a.id]; if (R0.held) put(R0.held(x, c), {t: 'rune', rid: a.id, at: a.at, id: c.id, held: 1}); });
    });
    /* Runes, de gauche à droite */
    const rv0 = JSON.stringify(run.rv || {});
    A.forEach(a => { const R0 = RUNES[a.id]; if (R0.end) put(R0.end(x), {t: 'rune', rid: a.id, at: a.at}); });
    if (!commit) run.rv = JSON.parse(rv0);
    const dmg = Math.floor(st.ch * st.mu);
    return {ev, type: ev0.type, lv: hv.lv, scoring: ev0.scoring.map(c => c.id), ch: st.ch, mu: st.mu, go: st.go, dmg, broke: broke.map(c => c.id)};
  }

  /* Jouer la main choisie */
  function play(run, f) {
    const can = canPlay(run, f); if (!can.ok) return null;
    const ids = f.sel.slice(), res = score(run, f, ids, true);
    f.hands--; f.n++; run.hands++; f.used.push(res.type); run.hl[res.type].n++;
    f.foe.hp = Math.max(0, f.foe.hp - res.dmg); run.gold += res.go; run.best = Math.max(run.best, res.dmg);
    RUNES_OF(run).forEach(id => { const R0 = RUNES[id]; if (R0.play) R0.play(run); });
    if (res.broke.length) destroy(run, res.broke.map(i => cardOf(run, i)).filter(Boolean));
    f.hand = f.hand.filter(i => !ids.includes(i)); f.sel = [];
    if (f.foe.hp <= 0) { res.win = win(run, f); return res; }
    if (f.hands <= 0) { res.fail = fail(run, f); return res; }
    drawUp(run, f);
    if (f.mod === 'crochet') { const k = shuffle(run, f.hand.slice()).slice(0, 2); f.hand = f.hand.filter(i => !k.includes(i)); res.hooked = k; drawUp(run, f); }
    return res;
  }
  function discard(run, f) {
    if (!f.sel.length || f.discards <= 0 || f.over) return false;
    const n = f.sel.length; f.hand = f.hand.filter(i => !f.sel.includes(i)); f.sel = []; f.discards--;
    RUNES_OF(run).forEach(id => { const R0 = RUNES[id]; if (R0.disc) R0.disc(run, n); });
    drawUp(run, f); return true;
  }
  const RUNES_OF = run => run.runes.slice();
  function win(run, f) {
    f.over = 'win'; run.kills++;
    const base = TUNE.pay[run.kind], left = f.hands, interest = Math.min(TUNE.interest, Math.floor(Math.max(0, run.gold) / 5));
    let extra = 0;
    f.hand.map(i => cardOf(run, i)).forEach(c => { if (c && c.en === 'or') { run.gold += 3; extra += 3; } });
    RUNES_OF(run).forEach(id => { const R0 = RUNES[id]; if (R0.win) extra += R0.win(run) || 0; if (run.kind === 2 && R0.boss) R0.boss(run); });
    if (run.cls === 'mr') { run.gold += 2; extra += 2; }
    run.gold += base + left + interest;
    run.last = {base, left, interest, extra, win: 1};
    if (run.kind === 2 && run.ante === TUNE.antes && !run.endless) run.over = 'win';
    return run.last;
  }
  /* L'ennemi survit : une Vie perdue, on passe au combat suivant sans être payé */
  function fail(run, f) {
    f.over = 'fail'; run.lives--; run.last = {lost: 1};
    if (run.lives <= 0) { run.lives = 0; run.over = 'lose'; }
    else if (run.kind === 2 && run.ante === TUNE.antes && !run.endless) run.over = 'win';
    return run.last;
  }
  /* Combat suivant : petit → gros → Boss → Profondeur suivante, avec la boutique entre deux */
  function next(run) {
    run.kind++; if (run.kind > 2) { run.kind = 0; run.ante++; rollBoss(run); }
    run.fight = null; run.shop = newShop(run); return run.shop;
  }
  function goEndless(run) { run.endless = true; run.over = null; return next(run); }

  /* ---------- Boutique ---------- */
  function rollRune(run, rar) {
    const pool = Object.keys(RUNES).filter(id => !run.runes.includes(id) && RUNES[id].r !== 'l');
    if (!pool.length) return null;
    if (!rar) { const x = R(run) * 100; rar = x < RAR.c.w ? 'c' : x < RAR.c.w + RAR.u.w ? 'u' : 'r'; }
    const L = pool.filter(id => RUNES[id].r === rar); return pick(run, L.length ? L : pool);
  }
  /* Une offre : Rune (70 %), Grimoire (15 %) ou Parchemin (15 %) ; prix en Or */
  function offer(run) {
    const x = R(run);
    if (x < .7) { const id = rollRune(run); if (id) return {t: 'rune', id, p: RUNES[id].p}; }
    if (x < .85) { const k = 'g_' + pick(run, HK.slice(0, 8)); return {t: 'cons', id: k, p: CONS[k].p}; }
    const k = pick(run, Object.keys(PARCH)); return {t: 'cons', id: k, p: CONS[k].p};
  }
  const PACKS = {
    pr: {n: ['Paquet de Runes', 'Rune pack'], d: ['Choisis 1 Rune parmi 2.', 'Choose 1 of 2 Runes.'], p: 5, of: 2},
    pg: {n: ['Paquet de Grimoires', 'Grimoire pack'], d: ['Choisis 1 Grimoire parmi 3, utilisé tout de suite.', 'Choose 1 of 3 Grimoires, used right away.'], p: 4, of: 3},
    pp: {n: ['Paquet de Parchemins', 'Scroll pack'], d: ['Choisis 1 Parchemin parmi 3, utilisé tout de suite sur 8 cartes de ton paquet.', 'Choose 1 of 3 Scrolls, used right away on 8 cards from your deck.'], p: 4, of: 3},
    pc: {n: ['Paquet de cartes', 'Card pack'], d: ['Choisis 1 carte spéciale parmi 3 à ajouter à ton paquet.', 'Choose 1 of 3 special cards to add to your deck.'], p: 4, of: 3}
  };
  function newShop(run, rr = 0) {
    const items = []; for (let i = 0; i < TUNE.shopN; i++) items.push(offer(run));
    const pk = Object.keys(PACKS), packs = [pick(run, pk), pick(run, pk)].map(k => ({k, p: PACKS[k].p}));
    return {items, packs, rr, cost: TUNE.reroll + rr};
  }
  const sellPrice = id => Math.max(1, Math.floor(RUNES[id].p / 2));
  function buy(run, i) {
    const s = run.shop, o = s && s.items[i]; if (!o || o.sold) return 'no'; if (run.gold < o.p) return 'gold';
    if (o.t === 'rune' && run.runes.length >= slots(run)) return 'full';
    if (o.t === 'cons' && run.cons.length >= consSlots(run)) return 'cfull';
    run.gold -= o.p; o.sold = 1; if (o.t === 'rune') run.runes.push(o.id); else run.cons.push(o.id); return 'ok';
  }
  function sell(run, i) { const id = run.runes[i]; if (!id) return 0; run.runes.splice(i, 1); const g = sellPrice(id); run.gold += g; return g; }
  function sellCons(run, i) { if (!run.cons[i]) return 0; run.cons.splice(i, 1); run.gold += 1; return 1; }
  function move(run, i, d) { const j = i + d; if (j < 0 || j >= run.runes.length) return; [run.runes[i], run.runes[j]] = [run.runes[j], run.runes[i]]; }
  function reroll(run) { const s = run.shop; if (!s || run.gold < s.cost) return false; run.gold -= s.cost; const packs = s.packs; run.shop = newShop(run, s.rr + 1); run.shop.packs = packs; return true; }
  function leaveShop(run) { run.shop = null; run.pack = null; return startFight(run); }
  /* Ouvrir un paquet : un choix à faire avant de revenir à la boutique */
  function special(run) {
    const c = {id: ++run.uid, r: 2 + Math.floor(R(run) * 13), s: pick(run, SK)}, x = R(run);
    if (x < .55) c.en = pick(run, Object.keys(ENH)); else if (x < .8) c.ed = pick(run, Object.keys(EDI)); else c.sc = pick(run, Object.keys(SEAL));
    if (R(run) < .15 && !c.ed) c.ed = pick(run, Object.keys(EDI)); return c;
  }
  function openPack(run, i) {
    const s = run.shop, o = s && s.packs[i]; if (!o || o.sold) return 'no'; if (run.gold < o.p) return 'gold';
    run.gold -= o.p; o.sold = 1; const P = PACKS[o.k], opts = [];
    if (o.k === 'pr') { for (let k = 0; k < P.of; k++) { const id = rollRune(run, k === 0 && R(run) < .3 ? 'u' : null); if (id && !opts.includes(id)) opts.push(id); } }
    if (o.k === 'pg') { const L = shuffle(run, HK.slice(0, 9)); L.slice(0, P.of).forEach(k => opts.push('g_' + k)); }
    if (o.k === 'pp') { const L = shuffle(run, Object.keys(PARCH)); L.slice(0, P.of).forEach(k => opts.push(k)); }
    if (o.k === 'pc') { for (let k = 0; k < P.of; k++) opts.push(special(run)); }
    run.pack = {k: o.k, opts, hand: o.k === 'pp' ? shuffle(run, run.deck.map(c => c.id)).slice(0, 8) : null, sel: []};
    return 'ok';
  }
  function packPick(run, i) {
    const P = run.pack; if (!P) return 'no'; const o = P.opts[i]; if (o == null) return 'no';
    if (P.k === 'pr') { if (run.runes.length >= slots(run)) return 'full'; run.runes.push(o); }
    if (P.k === 'pg') useCons(run, o, []);
    if (P.k === 'pp') { const r = useCons(run, o, P.sel.map(id => cardOf(run, id)).filter(Boolean)); if (r !== 'ok') return r; }
    if (P.k === 'pc') { run.deck.push(o); if (run.runes.includes('hydre')) add(run, 'hydre', 1); }
    run.pack = null; return 'ok';
  }
  const skipPack = run => { run.pack = null; };
  /* Utiliser un consommable (en combat : sur les cartes choisies de la main ; dans un paquet de Parchemins : sur les cartes montrées) */
  function useCons(run, id, cards) {
    const C = CONS[id]; if (!C) return 'no';
    if (C.kind === 'grim') { run.hl[C.hand].lv++; if (run.runes.includes('constellation')) add(run, 'constellation', 1); return 'ok'; }
    const [lo, hi] = C.sel; if (cards.length < lo || cards.length > hi) return 'sel';
    if (C.ok && !C.ok(run)) return 'full';
    C.go(run, cards); if (run.fight) sortHand(run, run.fight); return 'ok';
  }
  function consUse(run, i) {
    const id = run.cons[i]; if (!id) return 'no'; const f = run.fight;
    const r = useCons(run, id, f && !f.over ? selCards(run, f) : []); if (r === 'ok') { run.cons.splice(i, 1); if (f) f.sel = f.sel.filter(x => f.hand.includes(x)); } return r;
  }

  /* ---------- Bot (équilibrage) ---------- */
  function subsets(ids) { const out = []; const n = ids.length; for (let m = 1; m < (1 << n); m++) { let c = 0; for (let k = 0; k < n; k++) if (m & (1 << k)) c++; if (c > 5) continue; const s = []; for (let k = 0; k < n; k++) if (m & (1 << k)) s.push(ids[k]); out.push(s); } return out; }
  function botBest(run, f) { let best = null, bd = -1; for (const s of subsets(f.hand)) { if (!canPlay(run, f, s).ok) continue; const d = score(run, f, s).dmg; if (d > bd) { bd = d; best = s; } } return {sel: best || [], dmg: bd}; }
  function botFight(run) {
    const f = run.fight;
    while (!f.over) {
      const b = botBest(run, f);
      if (b.dmg * f.hands < f.foe.hp && f.discards > 0) {
        /* garder la plus grosse famille de valeur ou d'élément, défausser le reste (5 au plus) */
        const cs = f.hand.map(i => cardOf(run, i)), bs = {}, br = {}; cs.forEach(c => { (bs[c.s] = bs[c.s] || []).push(c.id); (br[c.r] = br[c.r] || []).push(c.id); });
        const keepS = Object.values(bs).sort((a, b) => b.length - a.length)[0], keepR = Object.values(br).filter(a => a.length >= 2).flat();
        const keep = keepS.length >= 4 ? keepS : keepR.length ? keepR : keepS;
        f.sel = f.hand.filter(i => !keep.includes(i)).slice(0, 5); if (f.sel.length) { discard(run, f); continue; }
      }
      f.sel = b.sel; if (!b.sel.length || !play(run, f)) { f.hands = 0; f.sel = []; fail(run, f); }
    }
  }
  function botShop(run) {
    const s = run.shop; const fav = HK.slice().sort((a, b) => run.hl[b].n - run.hl[a].n)[0];
    s.items.forEach((o, i) => { if (o.t === 'rune' && run.gold >= o.p + 2) buy(run, i); if (o.t === 'cons' && o.id === 'g_' + fav && run.gold >= o.p) { buy(run, i); } });
    for (let k = run.cons.length - 1; k >= 0; k--) if (CONS[run.cons[k]].kind === 'grim') { useCons(run, run.cons[k], []); run.cons.splice(k, 1); }
    s.packs.forEach((o, i) => { if (o.k === 'pr' && run.runes.length < slots(run) && run.gold >= o.p + 4 && openPack(run, i) === 'ok') { if (packPick(run, 0) !== 'ok') skipPack(run); } });
  }
  function botRun(seed, cls = 'g', maxAnte = TUNE.antes) {
    const run = newRun({seed, cls}); startFight(run);
    while (!run.over) { botFight(run); if (run.over) break; if (run.ante >= maxAnte && run.kind === 2) break; next(run); botShop(run); leaveShop(run); }
    return {ante: run.ante, kind: run.kind, win: run.over === 'win', lives: run.lives, best: run.best, runes: run.runes.slice(), gold: run.gold};
  }

  return {SUITS, SK, RANKN, rankTxt, chipsOf, ENH, EDI, SEAL, HANDS, HK, RUNES, RAR, GRIM, PARCH, CONS, MODS, BIOMES, PACKS, CLASSES, TUNE,
    handVal, evalHand, hpOf, biome, rollBoss, newRun, startFight, toggle, sortHand, selCards, canPlay, score, play, discard, next, goEndless, newShop, buy, sell, sellCons, sellPrice, move, reroll, leaveShop,
    openPack, packPick, skipPack, useCons, consUse, cardOf, slots, consSlots, active, flags, cnt, rollRune, botRun, botBest};
})();
if (typeof module !== 'undefined') module.exports = RF;
