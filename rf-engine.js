/* Le Puits des Runes (12.213.0) : règles pures, sans écran. Jeu de cartes façon Balatro.
   Paquet de cartes de Runes (4 éléments × 13 valeurs). Chaque combat : on pioche 8 cartes, on joue des mains de poker
   (paire, suite, couleur…) qui font des points × un multi ; l'ennemi meurt quand ses PV tombent à 0.
   Avant chaque combat : le jouer, ou le sauter (petit et gros seulement) contre un Tag. Entre deux combats : la boutique
   (Runes = jokers, Grimoires = niveaux de main, Parchemins = cartes changées, Paquets, un Bon permanent par Profondeur).
   Paquets de départ (DECKS) et Mises (STAKES) choisis au départ ; ce qui est débloqué est gardé par l'écran (S.rf).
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
  const stone = c => c.en === 'pierre';
  const isFace = c => !stone(c) && c.r >= 11 && c.r <= 13;
  const cardChips = c => (stone(c) ? 50 : chipsOf(c.r) + (c.en === 'bonus' ? 30 : 0)) + (c.pc || 0);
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
  const cardOf = (run, id) => run.deck.find(c => c.id === id);
  const ixOf = run => { const M = new Map(); run.deck.forEach(c => M.set(c.id, c)); return M; };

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

  /* Trouve la meilleure main dans les cartes jouées. four = Couleur et Suite à 4 cartes ; gap = Suite avec un trou ; smear = 2 couleurs d'éléments. */
  function evalHand(cards, {four = false, gap = false, smear = false, splash = false} = {}) {
    const real = cards.filter(c => !stone(c)), stones = cards.filter(stone);
    const need = four ? 4 : 5, by = {};
    real.forEach(c => { (by[c.r] = by[c.r] || []).push(c); });
    const groups = Object.values(by).sort((a, b) => b.length - a.length || b[0].r - a[0].r);
    const suitKey = c => smear ? (c.s === 'f' || c.s === 'e' ? 'w' : 'c') : c.s;
    const bs = {}; real.forEach(c => { (bs[suitKey(c)] = bs[suitKey(c)] || []).push(c); });
    const flushSet = Object.values(bs).find(a => a.length >= need) || null;
    let straightSet = null; {
      const rs = [...new Set(real.map(c => c.r))]; if (rs.includes(14)) rs.push(1); rs.sort((a, b) => a - b);
      let best = [];
      for (let i = 0; i < rs.length; i++) { const L = [rs[i]]; for (let j = i + 1; j < rs.length; j++) { const d = rs[j] - L[L.length - 1]; if (d === 1 || (gap && d === 2)) L.push(rs[j]); else break; } if (L.length > best.length) best = L; }
      if (best.length >= need) straightSet = best.map(r => r === 1 ? 14 : r).map(r => real.find(c => c.r === r));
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
    else if (real.length) sc = [real.slice().sort((a, b) => b.r - a.r)[0]];
    sc = splash ? cards.slice() : cards.filter(c => sc.includes(c) || stone(c));
    return {type, scoring: sc, has};
  }

  /* ---------- Runes (les jokers) ---------- */
  const cnt = (run, id) => (run.rv && run.rv[id]) | 0;
  const add = (run, id, n, min = -1e9) => { run.rv = run.rv || {}; run.rv[id] = Math.max(min, cnt(run, id) + n); };
  const SUITRUNE = (s, n) => ({r: 'c', p: 5, n, d: () => [`+3 multi pour chaque carte de ${SUITS[s].n[0]} qui compte.`, `+3 mult for each ${SUITS[s].n[1]} card scored.`], card: (x, c) => x.suit(c, s) ? {mu: 3} : null});
  const HASR = (k, o) => x => x.has[k] ? o : null;
  const HN = k => HANDS[k].n;
  const RUNES = {
    /* --- Communes --- */
    fureur: {r: 'c', p: 2, n: ['Fureur', 'Fury'], d: () => ['+4 multi.', '+4 mult.'], end: () => ({mu: 4})},
    braise: SUITRUNE('f', ['Braise', 'Ember']),
    glace: SUITRUNE('g', ['Glace', 'Ice']),
    orage: SUITRUNE('e', ['Orage', 'Thunder']),
    nuit: SUITRUNE('o', ['Nuit', 'Night']),
    jumeaux: {r: 'c', p: 3, n: ['Jumeaux', 'Twins'], d: () => ['+8 multi si la main contient une Paire.', '+8 mult if the hand contains a Pair.'], end: HASR('paire', {mu: 8})},
    trio: {r: 'c', p: 4, n: ['Trio', 'Trio'], d: () => ['+12 multi si la main contient un Brelan.', '+12 mult if the hand contains Three of a kind.'], end: HASR('brelan', {mu: 12})},
    fous: {r: 'c', p: 4, n: ['Les Fous', 'The Fools'], d: () => ['+10 multi si la main contient une Double paire.', '+10 mult if the hand contains Two pair.'], end: HASR('double', {mu: 10})},
    serpent: {r: 'c', p: 4, n: ['Serpent', 'Serpent'], d: () => ['+12 multi si la main contient une Suite.', '+12 mult if the hand contains a Straight.'], end: HASR('suite', {mu: 12})},
    maree: {r: 'c', p: 4, n: ['Marée', 'Tide'], d: () => ['+10 multi si la main contient une Couleur.', '+10 mult if the hand contains a Flush.'], end: HASR('couleur', {mu: 10})},
    duelliste: {r: 'c', p: 3, n: ['Duelliste', 'Duelist'], d: () => ['+50 points si la main contient une Paire.', '+50 chips if the hand contains a Pair.'], end: HASR('paire', {ch: 50})},
    sournois: {r: 'c', p: 4, n: ['Sournois', 'Sneak'], d: () => ['+100 points si la main contient un Brelan.', '+100 chips if the hand contains Three of a kind.'], end: HASR('brelan', {ch: 100})},
    ruse: {r: 'c', p: 4, n: ['La Ruse', 'Cunning'], d: () => ['+80 points si la main contient une Double paire.', '+80 chips if the hand contains Two pair.'], end: HASR('double', {ch: 80})},
    devin: {r: 'c', p: 4, n: ['Le Devin', 'The Seer'], d: () => ['+100 points si la main contient une Suite.', '+100 chips if the hand contains a Straight.'], end: HASR('suite', {ch: 100})},
    artisan: {r: 'c', p: 4, n: ['L’Artisan', 'The Artisan'], d: () => ['+80 points si la main contient une Couleur.', '+80 chips if the hand contains a Flush.'], end: HASR('couleur', {ch: 80})},
    petite: {r: 'c', p: 5, n: ['Petite main', 'Small hand'], d: () => ['+20 multi si tu joues 3 cartes ou moins.', '+20 mult if you play 3 cards or fewer.'], end: x => x.played.length <= 3 ? {mu: 20} : null},
    banniere: {r: 'c', p: 5, n: ['Bannière', 'Banner'], d: () => ['+30 points par Défausse qui te reste.', '+30 chips per Discard left.'], end: x => x.f.discards ? {ch: 30 * x.f.discards} : null},
    cime: {r: 'c', p: 5, n: ['Cime', 'Summit'], d: () => ['+15 multi quand il ne te reste aucune Défausse.', '+15 mult when you have no Discards left.'], end: x => x.f.discards === 0 ? {mu: 15} : null},
    pair: {r: 'c', p: 4, n: ['Le Pair', 'Even'], d: () => ['+4 multi pour chaque 10, 8, 6, 4 ou 2 qui compte.', '+4 mult for each 10, 8, 6, 4 or 2 scored.'], card: (x, c) => !stone(c) && c.r <= 10 && c.r % 2 === 0 ? {mu: 4} : null},
    impair: {r: 'c', p: 4, n: ['L’Impair', 'Odd'], d: () => ['+31 points pour chaque As, 9, 7, 5 ou 3 qui compte.', '+31 chips for each Ace, 9, 7, 5 or 3 scored.'], card: (x, c) => !stone(c) && (c.r === 14 || (c.r <= 9 && c.r % 2 === 1)) ? {ch: 31} : null},
    savant: {r: 'c', p: 4, n: ['Savant', 'Scholar'], d: () => ['Chaque As qui compte : +20 points et +4 multi.', 'Each Ace scored: +20 chips and +4 mult.'], card: (x, c) => !stone(c) && c.r === 14 ? {ch: 20, mu: 4} : null},
    masque: {r: 'c', p: 4, n: ['Masque', 'Mask'], d: () => ['+30 points pour chaque figure (V, D, R) qui compte.', '+30 chips for each face card (J, Q, K) scored.'], card: (x, c) => isFace(c) ? {ch: 30} : null},
    sourire: {r: 'c', p: 4, n: ['Sourire', 'Smile'], d: () => ['+5 multi pour chaque figure (V, D, R) qui compte.', '+5 mult for each face card (J, Q, K) scored.'], card: (x, c) => isFace(c) ? {mu: 5} : null},
    spirale: {r: 'c', p: 5, n: ['Spirale', 'Spiral'], d: () => ['+8 multi pour chaque As, 2, 3, 5 ou 8 qui compte.', '+8 mult for each Ace, 2, 3, 5 or 8 scored.'], card: (x, c) => !stone(c) && [14, 2, 3, 5, 8].includes(c.r) ? {mu: 8} : null},
    signal: {r: 'c', p: 4, n: ['Signal', 'Signal'], d: () => ['Chaque 10 ou 4 qui compte : +10 points et +4 multi.', 'Each 10 or 4 scored: +10 chips and +4 mult.'], card: (x, c) => !stone(c) && (c.r === 10 || c.r === 4) ? {ch: 10, mu: 4} : null},
    agate: {r: 'c', p: 5, n: ['Agate', 'Agate'], d: () => ['+7 multi pour chaque carte de Givre qui compte.', '+7 mult for each Frost card scored.'], card: (x, c) => x.suit(c, 'g') ? {mu: 7} : null},
    pointe: {r: 'c', p: 5, n: ['Pointe de flèche', 'Arrowhead'], d: () => ['+50 points pour chaque carte d’Ombre qui compte.', '+50 chips for each Shadow card scored.'], card: (x, c) => x.suit(c, 'o') ? {ch: 50} : null},
    poing: {r: 'c', p: 5, n: ['Poing levé', 'Raised fist'], d: () => ['Ajoute au multi le double de la plus petite carte gardée en main.', 'Adds double the lowest card held in hand to mult.'], end: x => { const h = x.held.filter(c => !stone(c)); if (!h.length) return null; return {mu: 2 * chipsOf(h.reduce((a, c) => c.r < a.r ? c : a).r)}; }},
    avare: {r: 'c', p: 5, n: ['Avare', 'Miser'], d: () => ['+2 points pour chaque Or que tu as.', '+2 chips for each Gold you have.'], end: x => x.run.gold > 0 ? {ch: 2 * x.run.gold} : null},
    bottes: {r: 'c', p: 6, n: ['Bottes ferrées', 'Iron boots'], d: () => ['+2 multi pour chaque 5 Or que tu as.', '+2 mult for every 5 Gold you have.'], end: x => x.run.gold >= 5 ? {mu: 2 * Math.floor(x.run.gold / 5)} : null},
    bourse: {r: 'c', p: 6, n: ['Bourse', 'Purse'], d: () => ['+4 Or à la fin de chaque combat gagné.', '+4 Gold at the end of each fight won.'], win: run => { run.gold += 4; return 4; }},
    patience: {r: 'c', p: 4, n: ['Patience', 'Patience'], d: () => ['+2 Or par Défausse si tu n’en as utilisé aucune pendant le combat.', '+2 Gold per Discard if you used none during the fight.'], win: (run, f) => { if (f.discards < f.disc0 || !f.discards) return 0; run.gold += 2 * f.discards; return 2 * f.discards; }},
    abstrait: {r: 'c', p: 4, n: ['Abstrait', 'Abstract'], d: run => [`+3 multi par Rune que tu as (${3 * run.runes.length}).`, `+3 mult per Rune you own (${3 * run.runes.length}).`], end: x => ({mu: 3 * x.run.runes.length})},
    fruit: {r: 'c', p: 5, n: ['Fruit mûr', 'Ripe fruit'], d: () => ['+15 multi. 1 chance sur 6 de pourrir à chaque combat gagné.', '+15 mult. 1 in 6 chance to rot after each fight won.'], end: () => ({mu: 15}), win: (run, f, out) => { if (R(run) < 1 / 6) out.gone.push('fruit'); return 0; }},
    mais: {r: 'c', p: 5, n: ['Maïs grillé', 'Popcorn'], d: run => [`+${Math.max(0, 20 - 4 * cnt(run, 'mais'))} multi, 4 de moins après chaque combat gagné.`, `+${Math.max(0, 20 - 4 * cnt(run, 'mais'))} mult, 4 less after each fight won.`], end: x => ({mu: Math.max(0, 20 - 4 * cnt(x.run, 'mais'))}), win: (run, f, out) => { add(run, 'mais', 1); if (cnt(run, 'mais') >= 5) out.gone.push('mais'); return 0; }},
    oeuf: {r: 'c', p: 4, n: ['Œuf de dragon', 'Dragon egg'], d: run => [`Gagne 3 Or de valeur de revente à chaque combat gagné (vente : ${sellPrice(run, 'oeuf')}).`, `Gains 3 Gold of sell value after each fight won (sells for ${sellPrice(run, 'oeuf')}).`], win: run => { add(run, 'oeuf', 3); return 0; }},
    nuage: {r: 'c', p: 6, n: ['Nuage neuf', 'Cloud nine'], d: run => [`+1 Or par 9 dans ton paquet à la fin de chaque combat (${run.deck.filter(c => c.r === 9 && !stone(c)).length}).`, `+1 Gold per 9 in your deck at the end of each fight (${run.deck.filter(c => c.r === 9 && !stone(c)).length}).`], win: run => { const n = run.deck.filter(c => c.r === 9 && !stone(c)).length; run.gold += n; return n; }},
    marchand: {r: 'c', p: 4, n: ['Marchand', 'Merchant'], d: () => ['Chaque figure qui compte : 1 chance sur 2 de donner 2 Or.', 'Each face card scored: 1 in 2 chance to give 2 Gold.'], card: (x, c) => isFace(c) && x.commit && R(x.run) < .5 ? {go: 2} : null},
    jongleur: {r: 'c', p: 4, n: ['Jongleur', 'Juggler'], d: () => ['+1 carte en main.', '+1 card in hand.'], size: 1},
    ivrogne: {r: 'c', p: 4, n: ['Ivrogne', 'Drunkard'], d: () => ['+1 Défausse à chaque combat.', '+1 Discard every fight.'], disc: 1},
    diligence: {r: 'c', p: 5, n: ['Diligence', 'Stagecoach'], d: run => [`+1 multi de plus à chaque main jouée sans figure, remis à 0 sinon (${cnt(run, 'diligence')}).`, `Gains +1 mult per hand played without face cards, resets otherwise (${cnt(run, 'diligence')}).`], end: x => { const ok = !x.scoring.some(isFace); if (x.commit) { if (ok) add(x.run, 'diligence', 1); else x.run.rv.diligence = 0; } const v = ok ? cnt(x.run, 'diligence') + (x.commit ? 0 : 1) : 0; return v ? {mu: v} : null; }},
    /* --- Peu communes --- */
    bougie: {r: 'u', p: 6, n: ['Bougie verte', 'Green candle'], d: run => [`+1 multi par main jouée, −1 par Défausse (${cnt(run, 'bougie')}).`, `+1 mult per hand played, −1 per Discard (${cnt(run, 'bougie')}).`], play: run => add(run, 'bougie', 1), dsc: run => add(run, 'bougie', -1, 0), end: x => cnt(x.run, 'bougie') ? {mu: cnt(x.run, 'bougie')} : null},
    glacon: {r: 'u', p: 5, n: ['Glaçon', 'Ice cube'], d: run => [`+${Math.max(0, 100 - 5 * cnt(run, 'glacon'))} points, fond de 5 à chaque main jouée.`, `+${Math.max(0, 100 - 5 * cnt(run, 'glacon'))} chips, melts by 5 each hand played.`], play: run => add(run, 'glacon', 1), end: x => ({ch: Math.max(0, 100 - 5 * cnt(x.run, 'glacon'))})},
    echo: {r: 'u', p: 6, n: ['Écho', 'Echo'], d: () => ['La première carte qui compte compte 2 fois de plus.', 'The first scored card scores 2 more times.'], re: (x, c, i) => i === 0 ? 2 : 0},
    lance: {r: 'u', p: 6, n: ['Lance', 'Spear'], d: () => ['Les 2, 3, 4 et 5 qui comptent comptent deux fois.', 'Scored 2s, 3s, 4s and 5s score twice.'], re: (x, c) => !stone(c) && c.r <= 5 ? 1 : 0},
    couronne: {r: 'u', p: 6, n: ['Couronne', 'Crown'], d: () => ['Les figures qui comptent comptent deux fois.', 'Scored face cards score twice.'], re: (x, c) => isFace(c) ? 1 : 0},
    quatre: {r: 'u', p: 7, n: ['Quatre doigts', 'Four fingers'], d: () => ['Couleur et Suite se font avec 4 cartes.', 'Flushes and Straights need only 4 cards.'], flag: 'four'},
    raccourci: {r: 'u', p: 7, n: ['Raccourci', 'Shortcut'], d: () => ['Tes Suites peuvent sauter une valeur (ex. 3 5 6 8 9).', 'Straights can skip one rank (e.g. 3 5 6 8 9).'], flag: 'gap'},
    alliage: {r: 'u', p: 7, n: ['Alliage', 'Alloy'], d: () => ['Feu et Foudre comptent comme le même élément, Givre et Ombre aussi.', 'Fire and Storm count as the same element, so do Frost and Shadow.'], flag: 'smear'},
    eclaboussure: {r: 'u', p: 6, n: ['Éclaboussure', 'Splash'], d: () => ['Toutes les cartes jouées comptent, même hors de la main.', 'Every played card scores, even outside the hand.'], flag: 'splash'},
    baron: {r: 'u', p: 8, n: ['Baron', 'Baron'], d: () => ['Chaque Roi qui reste dans ta main : ×1,5 multi.', 'Each King held in hand: ×1.5 mult.'], held: (x, c) => !stone(c) && c.r === 13 ? {xm: 1.5} : null},
    reine: {r: 'u', p: 6, n: ['Reine de lune', 'Moon queen'], d: () => ['Chaque Dame qui reste dans ta main : +13 multi.', 'Each Queen held in hand: +13 mult.'], held: (x, c) => !stone(c) && c.r === 12 ? {mu: 13} : null},
    constellation: {r: 'u', p: 6, n: ['Constellation', 'Constellation'], d: run => [`×0,1 multi par Grimoire utilisé (×${r2(1 + .1 * cnt(run, 'constellation'))}).`, `×0.1 mult per Grimoire used (×${r2(1 + .1 * cnt(run, 'constellation'))}).`], grim: run => add(run, 'constellation', 1), end: x => cnt(x.run, 'constellation') ? {xm: r2(1 + .1 * cnt(x.run, 'constellation'))} : null},
    devineresse: {r: 'u', p: 6, n: ['Devineresse', 'Fortune teller'], d: run => [`+1 multi par Parchemin utilisé (${cnt(run, 'devineresse')}).`, `+1 mult per Scroll used (${cnt(run, 'devineresse')}).`], parch: run => add(run, 'devineresse', 1), end: x => cnt(x.run, 'devineresse') ? {mu: cnt(x.run, 'devineresse')} : null},
    forgeron: {r: 'u', p: 7, n: ['Forgeron', 'Smith'], d: run => [`+4 points chaque fois qu’une carte compte, pour toujours (+${4 * cnt(run, 'forgeron')}).`, `+4 chips every time a card is scored, forever (+${4 * cnt(run, 'forgeron')}).`], card: x => { if (x.commit) add(x.run, 'forgeron', 1); return null; }, end: x => cnt(x.run, 'forgeron') ? {ch: 4 * cnt(x.run, 'forgeron')} : null},
    randonneur: {r: 'u', p: 6, n: ['Randonneur', 'Hiker'], d: () => ['Chaque carte qui compte gagne +5 points pour toujours.', 'Every scored card permanently gains +5 chips.'], card: (x, c) => { if (x.commit) x.post.push(() => { c.pc = (c.pc || 0) + 5; }); return null; }},
    tresor: {r: 'u', p: 6, n: ['Trésor', 'Treasure'], d: () => ['Les cartes de Foudre qui comptent donnent 1 Or.', 'Scored Storm cards give 1 Gold.'], card: (x, c) => x.suit(c, 'e') ? {go: 1} : null},
    mystere: {r: 'u', p: 6, n: ['Mystère', 'Mystery'], d: () => ['+0 à +23 multi au hasard.', '+0 to +23 mult at random.'], end: x => x.commit ? {mu: Math.floor(R(x.run) * 24)} : null},
    acrobate: {r: 'u', p: 6, n: ['Acrobate', 'Acrobat'], d: () => ['×3 multi sur ta dernière Frappe du combat.', '×3 mult on your last Strike of the fight.'], end: x => x.f.hands === 1 ? {xm: 3} : null},
    supernova: {r: 'u', p: 6, n: ['Supernova', 'Supernova'], d: () => ['+ multi égal au nombre de fois que cette sorte de main a été jouée.', '+ mult equal to the number of times this hand type was played.'], end: x => ({mu: x.run.hl[x.type].n + 1})},
    coureur: {r: 'u', p: 6, n: ['Coureur', 'Runner'], d: run => [`+15 points de plus à chaque Suite jouée (${cnt(run, 'coureur')}).`, `Gains +15 chips per Straight played (${cnt(run, 'coureur')}).`], end: x => { if (x.has.suite && x.commit) add(x.run, 'coureur', 15); const v = cnt(x.run, 'coureur') + (x.has.suite && !x.commit ? 15 : 0); return v ? {ch: v} : null; }},
    ceinture: {r: 'u', p: 6, n: ['Ceinture de champion', 'Champion belt'], d: run => [`+2 multi de plus à chaque Double paire jouée (${cnt(run, 'ceinture')}).`, `Gains +2 mult per Two pair played (${cnt(run, 'ceinture')}).`], end: x => { if (x.has.double && x.commit) add(x.run, 'ceinture', 2); const v = cnt(x.run, 'ceinture') + (x.has.double && !x.commit ? 2 : 0); return v ? {mu: v} : null; }},
    puits: {r: 'u', p: 6, n: ['Puits profond', 'Deep well'], d: () => ['+2 points par carte qui reste à piocher.', '+2 chips per card left to draw.'], end: x => x.f.pile.length ? {ch: 2 * x.f.pile.length} : null},
    carriere: {r: 'u', p: 6, n: ['Carrière', 'Quarry'], d: run => [`+25 points par carte de Pierre dans ton paquet (${run.deck.filter(stone).length}).`, `+25 chips per Stone card in your deck (${run.deck.filter(stone).length}).`], end: x => { const n = x.run.deck.filter(stone).length; return n ? {ch: 25 * n} : null; }},
    erosion: {r: 'u', p: 6, n: ['Érosion', 'Erosion'], d: run => [`+4 multi par carte qui manque sous 52 dans ton paquet (${4 * Math.max(0, 52 - run.deck.length)}).`, `+4 mult per card below 52 in your deck (${4 * Math.max(0, 52 - run.deck.length)}).`], end: x => { const n = Math.max(0, 52 - x.run.deck.length); return n ? {mu: 4 * n} : null; }},
    portrait: {r: 'u', p: 6, n: ['Portrait', 'Portrait'], d: () => ['La première figure qui compte : ×2 multi.', 'The first face card scored: ×2 mult.'], card: (x, c) => isFace(c) && x.scoring.find(isFace) === c ? {xm: 2} : null},
    sanguine: {r: 'u', p: 7, n: ['Pierre de sang', 'Bloodstone'], d: () => ['Chaque carte de Feu qui compte : 1 chance sur 2 de ×1,5 multi.', 'Each Fire card scored: 1 in 2 chance of ×1.5 mult.'], card: (x, c) => x.suit(c, 'f') && x.commit && R(x.run) < .5 ? {xm: 1.5} : null},
    astrologue: {r: 'u', p: 6, n: ['Astrologue', 'Astrologer'], d: () => ['1 chance sur 4 de monter d’un niveau la main jouée.', '1 in 4 chance to level up the played hand.'], play: (run, res) => { if (R(run) < .25) { run.hl[res.type].lv++; res.lvup = res.type; } }},
    cambrioleur: {r: 'u', p: 6, n: ['Cambrioleur', 'Burglar'], d: () => ['+3 Frappes à chaque combat, mais aucune Défausse.', '+3 Strikes every fight, but no Discards.'], fstart: (run, f) => { f.hands += 3; f.discards = 0; f.disc0 = 0; }},
    troubadour: {r: 'u', p: 6, n: ['Troubadour', 'Troubadour'], d: () => ['+2 cartes en main, −1 Frappe.', '+2 cards in hand, −1 Strike.'], size: 2, hand: -1},
    tricheur: {r: 'u', p: 7, n: ['Tricheur', 'Card sharp'], d: () => ['×3 multi si cette sorte de main a déjà été jouée pendant ce combat.', '×3 mult if this hand type was already played this fight.'], end: x => x.f.used.includes(x.type) ? {xm: 3} : null},
    tableau: {r: 'u', p: 7, n: ['Tableau noir', 'Blackboard'], d: () => ['×3 multi si toutes les cartes gardées en main sont de Givre ou d’Ombre.', '×3 mult if every card held in hand is Frost or Shadow.'], end: x => x.held.every(c => x.suit(c, 'g') || x.suit(c, 'o')) ? {xm: 3} : null},
    bouquet: {r: 'u', p: 7, n: ['Bouquet', 'Bouquet'], d: () => ['×3 multi si les cartes qui comptent ont les 4 éléments.', '×3 mult if the scored cards include all 4 elements.'], end: x => SK.every(s => x.scoring.some(c => x.suit(c, s))) ? {xm: 3} : null},
    double_vue: {r: 'u', p: 7, n: ['Double vue', 'Double sight'], d: () => ['×2 multi si une carte de Givre et une carte d’un autre élément comptent.', '×2 mult if a Frost card and a card of another element both score.'], end: x => x.scoring.some(c => x.suit(c, 'g')) && x.scoring.some(c => !stone(c) && c.s !== 'g') ? {xm: 2} : null},
    elixir: {r: 'u', p: 6, n: ['Élixir', 'Elixir'], d: run => [`Toutes les cartes qui comptent comptent deux fois, pour encore ${10 - cnt(run, 'elixir')} mains.`, `All scored cards score twice, for ${10 - cnt(run, 'elixir')} more hands.`], re: () => 1, play: (run, res) => { add(run, 'elixir', 1); if (cnt(run, 'elixir') >= 10) res.gone.push('elixir'); }},
    vampire: {r: 'u', p: 7, n: ['Vampire', 'Vampire'], d: run => [`×0,1 multi de plus par carte améliorée qui compte, qui perd son amélioration (×${r2(1 + .1 * cnt(run, 'vampire'))}).`, `Gains ×0.1 mult per enhanced card scored, which loses its enhancement (×${r2(1 + .1 * cnt(run, 'vampire'))}).`], card: (x, c) => { if (x.commit && c.en && !stone(c)) { add(x.run, 'vampire', 1); x.post.push(() => { delete c.en; }); } return null; }, end: x => cnt(x.run, 'vampire') ? {xm: r2(1 + .1 * cnt(x.run, 'vampire'))} : null},
    midas: {r: 'u', p: 7, n: ['Masque de Midas', 'Midas mask'], d: () => ['Les figures qui comptent deviennent des cartes d’Or.', 'Scored face cards become Gold cards.'], card: (x, c) => { if (x.commit && isFace(c)) x.post.push(() => { c.en = 'or'; }); return null; }},
    fusee: {r: 'u', p: 6, n: ['Fusée', 'Rocket'], d: run => [`+${1 + cnt(run, 'fusee')} Or à chaque combat gagné, +2 de plus à chaque Boss.`, `+${1 + cnt(run, 'fusee')} Gold per fight won, +2 more after each Boss.`], win: run => { const g = 1 + cnt(run, 'fusee'); run.gold += g; return g; }, boss: run => add(run, 'fusee', 2)},
    lune: {r: 'u', p: 6, n: ['Lune d’argent', 'Silver moon'], d: () => ['Intérêts en plus : +1 Or par 5 Or que tu as à la fin d’un combat.', 'Extra interest: +1 Gold per 5 Gold you have at the end of a fight.'], win: run => { const g = Math.min(10, Math.floor(Math.max(0, run.gold) / 5)); run.gold += g; return g; }},
    chat: {r: 'u', p: 6, n: ['Chat porte-bonheur', 'Lucky cat'], d: run => [`×0,25 multi de plus à chaque fois qu’une carte Chance gagne (×${r2(1 + .25 * cnt(run, 'chat'))}).`, `Gains ×0.25 mult each time a Lucky card triggers (×${r2(1 + .25 * cnt(run, 'chat'))}).`], end: x => cnt(x.run, 'chat') ? {xm: r2(1 + .25 * cnt(x.run, 'chat'))} : null},
    os: {r: 'u', p: 5, n: ['Os du héros', 'Hero’s bone'], d: () => ['Si un ennemi survit, tu ne perds pas de Vie. L’Os se brise.', 'If an enemy survives, you lose no Life. The Bone breaks.']},
    cascadeur: {r: 'r', p: 8, n: ['Cascadeur', 'Stuntman'], d: () => ['+250 points, −2 cartes en main.', '+250 chips, −2 cards in hand.'], end: () => ({ch: 250}), size: -2},
    miroir: {r: 'r', p: 10, n: ['Miroir', 'Mirror'], d: () => ['Copie l’effet de la Rune à sa droite.', 'Copies the Rune to its right.']},
    cerveau: {r: 'r', p: 10, n: ['Grand esprit', 'Great mind'], d: () => ['Copie l’effet de la Rune la plus à gauche.', 'Copies the leftmost Rune.']},
    /* --- Rares : × multi --- */
    duo: {r: 'r', p: 8, n: ['Le Duo', 'The Duo'], d: () => ['×2 multi si la main contient une Paire.', '×2 mult if the hand contains a Pair.'], end: HASR('paire', {xm: 2})},
    trinite: {r: 'r', p: 8, n: ['La Trinité', 'The Trinity'], d: () => ['×3 multi si la main contient un Brelan.', '×3 mult if the hand contains Three of a kind.'], end: HASR('brelan', {xm: 3})},
    famille: {r: 'r', p: 8, n: ['La Famille', 'The Family'], d: () => ['×4 multi si la main contient un Carré.', '×4 mult if the hand contains Four of a kind.'], end: HASR('carre', {xm: 4})},
    ordre: {r: 'r', p: 8, n: ['L’Ordre', 'The Order'], d: () => ['×3 multi si la main contient une Suite.', '×3 mult if the hand contains a Straight.'], end: HASR('suite', {xm: 3})},
    tribu: {r: 'r', p: 8, n: ['La Tribu', 'The Tribe'], d: () => ['×2 multi si la main contient une Couleur.', '×2 mult if the hand contains a Flush.'], end: HASR('couleur', {xm: 2})},
    hydre: {r: 'r', p: 9, n: ['Hydre', 'Hydra'], d: run => [`×0,25 multi de plus pour chaque carte ajoutée au paquet (×${r2(1 + .25 * cnt(run, 'hydre'))}).`, `Gains ×0.25 mult for each card added to your deck (×${r2(1 + .25 * cnt(run, 'hydre'))}).`], end: x => cnt(x.run, 'hydre') ? {xm: r2(1 + .25 * cnt(x.run, 'hydre'))} : null},
    phenix: {r: 'r', p: 9, n: ['Phénix', 'Phoenix'], d: run => [`×0,1 multi de plus à chaque carte brisée ou détruite (×${r2(1 + .1 * cnt(run, 'phenix'))}).`, `Gains ×0.1 mult each time a card is shattered or destroyed (×${r2(1 + .1 * cnt(run, 'phenix'))}).`], end: x => cnt(x.run, 'phenix') ? {xm: r2(1 + .1 * cnt(x.run, 'phenix'))} : null},
    rois: {r: 'r', p: 9, n: ['Le Trône', 'The Throne'], d: () => ['Chaque Roi ou Dame qui compte : ×2 multi.', 'Each King or Queen scored: ×2 mult.'], card: (x, c) => !stone(c) && (c.r === 12 || c.r === 13) ? {xm: 2} : null},
    sang: {r: 'r', p: 9, n: ['Soif de sang', 'Bloodthirst'], d: run => [`×0,5 multi de plus à chaque Boss vaincu (×${r2(1 + .5 * cnt(run, 'sang'))}).`, `Gains ×0.5 mult for each Boss slain (×${r2(1 + .5 * cnt(run, 'sang'))}).`], boss: run => add(run, 'sang', 1), end: x => cnt(x.run, 'sang') ? {xm: r2(1 + .5 * cnt(x.run, 'sang'))} : null},
    fruitor: {r: 'r', p: 9, n: ['Fruit d’or', 'Golden fruit'], d: () => ['×3 multi. 1 chance sur 40 de pourrir à chaque combat gagné.', '×3 mult. 1 in 40 chance to rot after each fight won.'], end: () => ({xm: 3}), win: (run, f, out) => { if (R(run) < 1 / 40) out.gone.push('fruitor'); return 0; }},
    /* --- Légendaires (Paquets de Runes seulement, rarement) --- */
    eclipse: {r: 'l', p: 15, n: ['Éclipse', 'Eclipse'], d: () => ['Chaque carte qui compte : ×1,5 multi.', 'Each scored card: ×1.5 mult.'], card: () => ({xm: 1.5})},
    ouroboros: {r: 'l', p: 15, n: ['Ouroboros', 'Ouroboros'], d: () => ['Toutes les cartes qui comptent comptent deux fois.', 'All scored cards score twice.'], re: () => 1},
    titan: {r: 'l', p: 15, n: ['Titan du Puits', 'Well Titan'], d: run => [`×1 multi de plus par Profondeur atteinte (×${run.ante}).`, `×1 mult per Depth reached (×${run.ante}).`], end: x => x.run.ante > 1 ? {xm: x.run.ante} : null}
  };
  const RAR = {c: {n: ['Commune', 'Common'], w: 70, col: '#a1a1aa'}, u: {n: ['Peu commune', 'Uncommon'], w: 25, col: '#4ade80'}, r: {n: ['Rare', 'Rare'], w: 5, col: '#f87171'}, l: {n: ['Légendaire', 'Legendary'], w: 0, col: '#c084fc'}};
  /* Runes actives de gauche à droite (le Miroir copie sa voisine de droite, le Grand esprit la plus à gauche ; le Voleur du Boss coupe la plus à droite) */
  function active(run, f) {
    let L = run.runes.slice(); if (f && f.mod === 'voleur' && L.length) L = L.slice(0, -1);
    const copy = (id, i) => id === 'miroir' ? L[i + 1] : id === 'cerveau' ? L[0] : id;
    return L.map((id, i) => { const c = copy(id, i); return c && c !== 'miroir' && c !== 'cerveau' ? {id: c, at: i} : null; }).filter(Boolean);
  }
  const flags = (run, f) => { const o = {}; active(run, f).forEach(a => { const F = RUNES[a.id].flag; if (F) o[F] = true; }); return o; };
  const sellPrice = (run, id) => { if (typeof run === 'string') { id = run; run = null; } return Math.max(1, Math.floor(RUNES[id].p / 2)) + (run && id === 'oeuf' ? cnt(run, 'oeuf') : 0); };

  /* ---------- Bons : améliorations permanentes de la run (un par Profondeur à la boutique) ---------- */
  const VOUCH = {
    frappe: {n: ['Glaive', 'Glaive'], d: ['+1 Frappe à chaque combat.', '+1 Strike every fight.']},
    frappe2: {n: ['Glaive runique', 'Runic glaive'], d: ['+1 Frappe de plus à chaque combat.', '+1 more Strike every fight.'], req: 'frappe'},
    disc: {n: ['Corbeille', 'Wastebasket'], d: ['+1 Défausse à chaque combat.', '+1 Discard every fight.']},
    disc2: {n: ['Grande corbeille', 'Big wastebasket'], d: ['+1 Défausse de plus à chaque combat.', '+1 more Discard every fight.'], req: 'disc'},
    slot: {n: ['Autel', 'Altar'], d: ['+1 place de Rune.', '+1 Rune slot.']},
    slot2: {n: ['Grand autel', 'Grand altar'], d: ['+1 place de Rune de plus.', '+1 more Rune slot.'], req: 'slot'},
    cons: {n: ['Sacoche', 'Satchel'], d: ['+1 place de consommable.', '+1 consumable slot.']},
    main: {n: ['Main agile', 'Nimble hand'], d: ['+1 carte en main.', '+1 card in hand.']},
    main2: {n: ['Mains de maître', 'Master hands'], d: ['+1 carte en main de plus.', '+1 more card in hand.'], req: 'main'},
    rabais: {n: ['Rabais', 'Discount'], d: ['Tout coûte 25 % de moins.', 'Everything costs 25% less.']},
    rabais2: {n: ['Liquidation', 'Clearance'], d: ['Tout coûte 50 % de moins.', 'Everything costs 50% less.'], req: 'rabais'},
    relance: {n: ['Relance futée', 'Smart reroll'], d: ['Relancer la boutique coûte 2 Or de moins.', 'Rerolling the shop costs 2 Gold less.']},
    relance2: {n: ['Relance de maître', 'Master reroll'], d: ['Relancer coûte encore 2 Or de moins.', 'Rerolling costs 2 more Gold less.'], req: 'relance'},
    vitrine: {n: ['Grande vitrine', 'Big window'], d: ['+1 offre dans la boutique.', '+1 offer in the shop.']},
    vitrine2: {n: ['Galerie', 'Gallery'], d: ['+1 offre de plus dans la boutique.', '+1 more offer in the shop.'], req: 'vitrine'},
    interet: {n: ['Coffre-fort', 'Vault'], d: ['Intérêts jusqu’à 10 Or.', 'Interest up to 10 Gold.']},
    interet2: {n: ['Banque runique', 'Runic bank'], d: ['Intérêts jusqu’à 20 Or.', 'Interest up to 20 Gold.'], req: 'interet'},
    grim: {n: ['Bibliothèque', 'Library'], d: ['Les Grimoires sont deux fois plus fréquents dans la boutique.', 'Grimoires show up twice as often in the shop.']},
    grim2: {n: ['Observatoire', 'Observatory'], d: ['Chaque Grimoire gardé dans tes places : ×1,5 multi pour sa main.', 'Each Grimoire kept in your slots: ×1.5 mult for its hand.'], req: 'grim'},
    parch: {n: ['Scriptorium', 'Scriptorium'], d: ['Les Parchemins sont deux fois plus fréquents dans la boutique.', 'Scrolls show up twice as often in the shop.']},
    rare: {n: ['Chasseur de reliques', 'Relic hunter'], d: ['Les Runes Peu communes et Rares sont deux fois plus fréquentes.', 'Uncommon and Rare Runes are twice as common.']}
  };
  const vo = (run, k) => !!(run.vo && run.vo.includes(k));

  /* ---------- Paquets de départ et Mises ---------- */
  const DECKS = {
    braise: {n: ['Paquet de Braise', 'Ember deck'], d: ['+1 Défausse à chaque combat.', '+1 Discard every fight.'], un: {t: 'free'}},
    givre: {n: ['Paquet de Givre', 'Frost deck'], d: ['+1 Frappe à chaque combat.', '+1 Strike every fight.'], un: {t: 'gym', v: 5}},
    or: {n: ['Paquet d’Or', 'Gold deck'], d: ['Commence avec 10 Or de plus.', 'Starts with 10 more Gold.'], un: {t: 'ante', v: 3}},
    seve: {n: ['Paquet de Sève', 'Sap deck'], d: ['Pas d’intérêts, mais +2 Or par Frappe et +1 par Défausse qui te restent.', 'No interest, but +2 Gold per Strike and +1 per Discard left.'], un: {t: 'ante', v: 5}},
    obsidienne: {n: ['Paquet d’Obsidienne', 'Obsidian deck'], d: ['+1 place de Rune, −1 Frappe.', '+1 Rune slot, −1 Strike.'], un: {t: 'win', v: 1}},
    mage: {n: ['Paquet du Mage', 'Mage deck'], d: ['Commence avec le Bon Sacoche et 2 Parchemins.', 'Starts with the Satchel voucher and 2 Scrolls.'], un: {t: 'gym', v: 15}},
    astres: {n: ['Paquet des Astres', 'Star deck'], d: ['Commence avec les Bons Bibliothèque et Observatoire, −1 place de consommable.', 'Starts with the Library and Observatory vouchers, −1 consumable slot.'], un: {t: 'level', v: 5}},
    damier: {n: ['Paquet Bicolore', 'Checkered deck'], d: ['Seulement du Feu et du Givre (26 cartes de chaque).', 'Only Fire and Frost (26 cards of each).'], un: {t: 'gym', v: 30}},
    depouille: {n: ['Paquet Dépouillé', 'Stripped deck'], d: ['Pas de figures : 40 cartes seulement.', 'No face cards: only 40 cards.'], un: {t: 'wins', v: 2}},
    peintre: {n: ['Paquet du Peintre', 'Painter deck'], d: ['+2 cartes en main, −1 place de Rune.', '+2 cards in hand, −1 Rune slot.'], un: {t: 'gym', v: 60}},
    colosse: {n: ['Paquet du Colosse', 'Colossus deck'], d: ['Paire, Brelan et Carré commencent au niveau 3.', 'Pair, Three of a kind and Four of a kind start at level 3.'], un: {t: 'gym', v: 100}}
  };
  const STAKES = [
    {n: ['Pierre', 'Stone'], d: ['La mise de base.', 'The base stake.']},
    {n: ['Bronze', 'Bronze'], d: ['Le petit ennemi ne paie pas d’Or.', 'The small foe pays no Gold.']},
    {n: ['Argent', 'Silver'], d: ['La vie des ennemis monte plus vite.', 'Enemy health grows faster.']},
    {n: ['Or', 'Gold'], d: ['−1 Défausse à chaque combat.', '−1 Discard every fight.']},
    {n: ['Rubis', 'Ruby'], d: ['Une Vie de moins.', 'One fewer Life.']},
    {n: ['Runique', 'Runic'], d: ['Les ennemis ont 25 % de vie en plus.', 'Enemies have 25% more health.']}
  ];
  /* Ce qui est débloqué : progression gardée par l'écran (meta = {ante, wins, lvl, gym, decksWon}) */
  const unlocked = (k, m = {}) => { const u = DECKS[k] && DECKS[k].un; if (!u) return false; return u.t === 'free' || (u.t === 'gym' && (m.gym | 0) >= u.v) || (u.t === 'ante' && (m.ante | 0) >= u.v) || (u.t === 'win' && (m.wins | 0) >= u.v) || (u.t === 'wins' && (m.decksWon | 0) >= u.v) || (u.t === 'level' && (m.lvl | 0) >= u.v); };

  /* ---------- Consommables : Grimoires (monter une main) et Parchemins (changer des cartes) ---------- */
  const GRIM = Object.fromEntries(HK.map(k => ['g_' + k, {kind: 'grim', p: 3, hand: k, n: [`Grimoire : ${HN(k)[0]}`, `Grimoire: ${HN(k)[1]}`], d: () => [`Monte la main « ${HN(k)[0]} » d’un niveau (+${HANDS[k].up[0]} points, +${HANDS[k].up[1]} multi).`, `Levels up “${HN(k)[1]}” (+${HANDS[k].up[0]} chips, +${HANDS[k].up[1]} mult).`]}]));
  const ENHP = (k, max) => ({kind: 'parch', p: 3, sel: [1, max], n: [`Parchemin : ${ENH[k].n[0]}`, `Scroll: ${ENH[k].n[1]}`], d: () => [`${max > 1 ? `Jusqu’à ${max} cartes choisies deviennent` : 'Une carte choisie devient'} « ${ENH[k].n[0]} » : ${ENH[k].d[0]}`, `${max > 1 ? `Up to ${max} selected cards become` : 'One selected card becomes'} “${ENH[k].n[1]}”: ${ENH[k].d[1]}`], go: (run, cs) => cs.forEach(c => { c.en = k; })});
  const SUITP = s => ({kind: 'parch', p: 3, sel: [1, 3], n: [`Parchemin : ${SUITS[s].n[0]}`, `Scroll: ${SUITS[s].n[1]}`], d: () => [`Jusqu’à 3 cartes choisies deviennent du ${SUITS[s].n[0]}.`, `Up to 3 selected cards become ${SUITS[s].n[1]}.`], go: (run, cs) => cs.forEach(c => { c.s = s; })});
  const PARCH = {
    p_bonus: ENHP('bonus', 2), p_mult: ENHP('mult', 2), p_verre: ENHP('verre', 1), p_acier: ENHP('acier', 1), p_or: ENHP('or', 1), p_pierre: ENHP('pierre', 1), p_chance: ENHP('chance', 2),
    p_f: SUITP('f'), p_g: SUITP('g'), p_e: SUITP('e'), p_o: SUITP('o'),
    p_force: {kind: 'parch', p: 3, sel: [1, 2], n: ['Parchemin : Force', 'Scroll: Strength'], d: () => ['Jusqu’à 2 cartes choisies montent d’une valeur (le Roi devient As).', 'Up to 2 selected cards go up one rank (King becomes Ace).'], go: (run, cs) => cs.forEach(c => { c.r = c.r >= 14 ? 2 : c.r + 1; })},
    p_mort: {kind: 'parch', p: 3, sel: [2, 2], n: ['Parchemin : Reflet', 'Scroll: Reflection'], d: () => ['Choisis 2 cartes : celle de gauche devient une copie de celle de droite.', 'Pick 2 cards: the left one becomes a copy of the right one.'], go: (run, cs) => { const [a, b] = cs; ['r', 's', 'en', 'ed', 'sc', 'pc'].forEach(k => { if (b[k] === undefined) delete a[k]; else a[k] = b[k]; }); }},
    p_pendu: {kind: 'parch', p: 3, sel: [1, 2], n: ['Parchemin : Bûcher', 'Scroll: Pyre'], d: () => ['Détruit jusqu’à 2 cartes choisies (paquet plus petit, mains plus faciles).', 'Destroys up to 2 selected cards (smaller deck, easier hands).'], go: (run, cs) => destroy(run, cs)},
    p_sceau: {kind: 'parch', p: 4, sel: [1, 1], n: ['Parchemin : Sceau rouge', 'Scroll: Red seal'], d: () => ['Une carte choisie reçoit un Sceau rouge : elle compte deux fois.', 'One selected card gets a Red seal: it scores twice.'], go: (run, cs) => cs.forEach(c => { c.sc = 'rouge'; })},
    p_ermite: {kind: 'parch', p: 3, sel: [0, 0], n: ['Parchemin : Ermite', 'Scroll: Hermit'], d: () => ['Double ton Or (20 de plus au maximum).', 'Doubles your Gold (20 more at most).'], go: run => { run.gold += Math.min(20, Math.max(0, run.gold)); }},
    p_jugement: {kind: 'parch', p: 3, sel: [0, 0], n: ['Parchemin : Jugement', 'Scroll: Judgement'], d: () => ['Crée une Rune au hasard (s’il te reste une place).', 'Creates a random Rune (if you have a free slot).'], ok: run => run.runes.length < slots(run), go: run => { const id = rollRune(run); if (id) gain(run, id); }},
    p_etoile: {kind: 'parch', p: 3, sel: [0, 0], n: ['Parchemin : Étoile', 'Scroll: Star'], d: () => ['Crée 2 Grimoires au hasard (s’il te reste de la place).', 'Creates 2 random Grimoires (if you have room).'], go: run => { for (let k = 0; k < 2 && run.cons.length < consSlots(run); k++) run.cons.push('g_' + pick(run, HK.slice(0, 8))); }}
  };
  const CONS = {...GRIM, ...PARCH};
  function destroy(run, cs) { const ids = cs.map(c => c.id); run.deck = run.deck.filter(c => !ids.includes(c.id)); const f = run.fight; if (f) { f.hand = f.hand.filter(i => !ids.includes(i)); f.pile = f.pile.filter(i => !ids.includes(i)); f.sel = f.sel.filter(i => !ids.includes(i)); } if (run.runes.includes('phenix')) add(run, 'phenix', cs.length); }
  const gain = (run, id) => { run.runes.push(id); run.seen = run.seen || []; if (!run.seen.includes(id)) run.seen.push(id); };
  const lose = (run, id) => { const i = run.runes.indexOf(id); if (i >= 0) run.runes.splice(i, 1); if (run.rv) delete run.rv[id]; };

  /* ---------- Tags : la récompense d'un combat sauté ---------- */
  const TAGS = {
    econ: {n: ['Tag d’économie', 'Economy tag'], d: ['Double ton Or (25 de plus au maximum).', 'Doubles your Gold (25 more at most).']},
    rare: {n: ['Tag rare', 'Rare tag'], d: ['La prochaine boutique offre une Rune Rare gratuite.', 'The next shop offers a free Rare Rune.']},
    peu: {n: ['Tag peu commun', 'Uncommon tag'], d: ['La prochaine boutique offre une Rune Peu commune gratuite.', 'The next shop offers a free Uncommon Rune.']},
    coupon: {n: ['Tag coupon', 'Coupon tag'], d: ['Les premières offres de la prochaine boutique sont gratuites.', 'The first offers in the next shop are free.']},
    relance: {n: ['Tag de relance', 'Reroll tag'], d: ['Les relances de la prochaine boutique commencent à 0 Or.', 'Rerolls in the next shop start at 0 Gold.']},
    grim: {n: ['Tag céleste', 'Celestial tag'], d: ['Ouvre un Paquet de Grimoires gratuit.', 'Opens a free Grimoire pack.']},
    parch: {n: ['Tag mystique', 'Mystic tag'], d: ['Ouvre un Paquet de Parchemins gratuit.', 'Opens a free Scroll pack.']},
    cartes: {n: ['Tag des cartes', 'Card tag'], d: ['Ouvre un Paquet de cartes gratuit.', 'Opens a free Card pack.']},
    runes: {n: ['Tag de Runes', 'Rune tag'], d: ['Ouvre un Paquet de Runes gratuit.', 'Opens a free Rune pack.']},
    orbital: {n: ['Tag orbital', 'Orbital tag'], d: ['+3 niveaux à une main au hasard.', '+3 levels to a random hand.']},
    jongle: {n: ['Tag de jonglerie', 'Juggle tag'], d: ['+3 cartes en main au prochain combat.', '+3 cards in hand next fight.']},
    adresse: {n: ['Tag d’adresse', 'Handy tag'], d: ['+1 Or par main jouée depuis le début de la run.', '+1 Gold per hand played this run.']},
    invest: {n: ['Tag d’investissement', 'Investment tag'], d: ['+25 Or après le prochain Boss vaincu.', '+25 Gold after the next Boss is slain.']},
    bossr: {n: ['Tag du Boss', 'Boss tag'], d: ['Change la règle du Boss de cette Profondeur.', 'Changes this Depth’s Boss rule.']},
    bon: {n: ['Tag de bon', 'Voucher tag'], d: ['Un Bon de plus dans la prochaine boutique.', 'One more Voucher in the next shop.']},
    double: {n: ['Tag double', 'Double tag'], d: ['Copie le prochain Tag que tu prends.', 'Copies the next Tag you take.']}
  };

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
    aiguille: {n: ['L’Aiguille', 'The Needle'], d: ['Une seule Frappe, mais moitié moins de vie.', 'Only one Strike, but half the health.']},
    masque: {n: ['Le Masque', 'The Mask'], d: ['Les figures ne comptent pas.', 'Face cards don’t score.']},
    plomb: {n: ['Le Plomb', 'The Lead'], d: ['La main jouée perd un niveau à chaque Frappe.', 'The played hand loses a level each Strike.']}
  };
  const BIOMES = [
    {k: 'catacombes', mob: ['loup', 'araignee', 'spectre', 'rat', 'garde_os', 'nuee'], big: ['chevalier', 'hydre', 'alchimiste', 'fossoyeur'], boss: ['medusa', 'givrefer', 'devoreur', 'colosse']},
    {k: 'givre', mob: ['revenant', 'stalker', 'harpie', 'esprit_glace', 'yeti'], big: ['sentinelle_glace', 'sorciere'], boss: ['blizzard', 'reine_givre']},
    {k: 'forge', mob: ['pyromancien', 'golem_laitier', 'diablotin', 'molosse', 'automate'], big: ['forgeron', 'chaines'], boss: ['ignis', 'titan_enclume']},
    {k: 'neant', mob: ['eclat', 'acolyte', 'oeil', 'ombre', 'creux'], big: ['gardien_astral', 'oracle'], boss: ['leviathan', 'archonte']}
  ];
  const biome = ante => BIOMES[Math.floor((ante - 1) / 2) % BIOMES.length];
  /* Réglages : la vie des ennemis suit les mises de Balatro (×1 petit, ×1,5 gros, ×2 Boss) */
  const TUNE = {antes: 8, hp: [0, 300, 800, 2000, 5000, 11000, 20000, 35000, 50000], loop: 3, kindMul: [1, 1.5, 2], hands: 4, discards: 3, handSize: 8, lives: 3, gold0: 4, pay: [3, 4, 5], interest: 5, slots: 5, cons: 2, reroll: 5, shopN: 2, vouch: 10};
  const hpOf = (ante, kind, stake = 0) => {
    const b = ante <= TUNE.antes ? TUNE.hp[ante] : TUNE.hp[TUNE.antes] * Math.pow(TUNE.loop, ante - TUNE.antes);
    return Math.round(b * TUNE.kindMul[kind] * (stake >= 2 ? 1 + .1 * (ante - 1) : 1) * (stake >= 5 ? 1.25 : 1));
  };

  /* ---------- Classes (la classe du héros dans l'appli) ---------- */
  const CLASSES = {
    g: {n: ['Guerrier', 'Warrior'], d: ['+1 Frappe à chaque combat.', '+1 Strike every fight.']},
    r: {n: ['Rôdeur', 'Ranger'], d: ['+1 Défausse à chaque combat.', '+1 Discard every fight.']},
    m: {n: ['Moine', 'Monk'], d: ['+1 carte en main.', '+1 card in hand.']},
    s: {n: ['Soigneur', 'Healer'], d: ['+1 Vie.', '+1 Life.']},
    gm: {n: ['Templier', 'Templar'], d: ['Commence avec la Rune Fureur.', 'Starts with the Fury Rune.']},
    gs: {n: ['Paladin', 'Paladin'], d: ['Commence avec 10 Or de plus.', 'Starts with 10 more Gold.']},
    gr: {n: ['Lame du Col', 'Pass Blade'], d: ['Paire et Brelan commencent un niveau plus haut.', 'Pair and Three of a kind start one level higher.']},
    mr: {n: ['Ombre', 'Shade'], d: ['+2 Or à chaque combat gagné.', '+2 Gold for each fight won.']},
    rs: {n: ['Druide', 'Druid'], d: ['+1 place de consommable.', '+1 consumable slot.']},
    ms: {n: ['Sage', 'Sage'], d: ['+1 place de Rune.', '+1 Rune slot.']}
  };
  /* Frappes, Défausses, cartes en main et places, tout compris (classe, paquet, bons, Runes, mise) */
  function stats(run) {
    const A = run.runes, d = run.deck0, c = run.cls, sum = k => A.reduce((s, id) => s + ((RUNES[id] || {})[k] || 0), 0);
    return {
      hands: TUNE.hands + (c === 'g') + (d === 'givre') - (d === 'obsidienne') + vo(run, 'frappe') + vo(run, 'frappe2') + sum('hand'),
      discards: Math.max(0, TUNE.discards + (c === 'r') + (d === 'braise') + vo(run, 'disc') + vo(run, 'disc2') + sum('disc') - (run.stake >= 3)),
      size: TUNE.handSize + (c === 'm') + (d === 'peintre' ? 2 : 0) + vo(run, 'main') + vo(run, 'main2') + sum('size'),
      slots: TUNE.slots + (c === 'ms') + (d === 'obsidienne') - (d === 'peintre') + vo(run, 'slot') + vo(run, 'slot2'),
      cons: TUNE.cons + (c === 'rs') + vo(run, 'cons') - (d === 'astres'),
      icap: vo(run, 'interet2') ? 20 : vo(run, 'interet') ? 10 : TUNE.interest
    };
  }
  const slots = run => stats(run).slots, consSlots = run => stats(run).cons;
  const price = (run, p) => Math.max(1, Math.round(p * (vo(run, 'rabais2') ? .5 : vo(run, 'rabais') ? .75 : 1)));

  /* ---------- Run ---------- */
  function deckOf(run, k) {
    const d = [], suits = k === 'damier' ? ['f', 'f', 'g', 'g'] : SK;
    suits.forEach(s => { for (let r = 2; r <= 14; r++) if (!(k === 'depouille' && r >= 11 && r <= 13)) d.push({id: ++run.uid, r, s}); });
    return d;
  }
  function newRun({seed = Date.now() % 2147483647, cls = 'g', deck = 'braise', stake = 0, free = true} = {}) {
    if (!DECKS[deck]) deck = 'braise';
    const run = {v: 3, seed: seed | 0, n: 0, uid: 0, cls: CLASSES[cls] ? cls : 'g', deck0: deck, stake: Math.max(0, Math.min(STAKES.length - 1, stake | 0)),
      gold: TUNE.gold0 + (cls === 'gs' ? 10 : 0) + (deck === 'or' ? 10 : 0), ante: 1, kind: 0, runes: [], rv: {}, cons: [], vo: [], tags: [], qt: [], seen: [],
      hl: Object.fromEntries(HK.map(k => [k, {lv: 1, n: 0}])), deck: [], fight: null, shop: null, pack: null, phase: 'select', over: null, endless: false, free: !!free,
      best: 0, kills: 0, hands: 0, skips: 0, last: null, dbl: 0, invest: 0, nextSize: 0};
    run.livesMax = TUNE.lives + (run.cls === 's') - (run.stake >= 4); run.lives = run.livesMax;
    if (run.cls === 'gm') gain(run, 'fureur');
    if (run.cls === 'gr') { run.hl.paire.lv++; run.hl.brelan.lv++; }
    if (deck === 'colosse') ['paire', 'brelan', 'carre'].forEach(k => { run.hl[k].lv = Math.max(run.hl[k].lv, 3); });
    if (deck === 'mage') { run.vo.push('cons'); run.cons.push(pick(run, Object.keys(PARCH)), pick(run, Object.keys(PARCH))); }
    if (deck === 'astres') run.vo.push('grim', 'grim2');
    run.deck = deckOf(run, deck); rollBoss(run); return run;
  }
  /* Le Boss de la Profondeur et les Tags des combats sautables sont connus d'avance */
  function rollBoss(run) {
    const B = biome(run.ante), keep = run.boss && run.boss.ante === run.ante ? run.boss.mod : null, L = Object.keys(MODS).filter(k => k !== keep && !(run.ante === 1 && ['aiguille', 'psyche', 'plomb'].includes(k)));
    run.boss = {ante: run.ante, mod: pick(run, L), foe: keep ? run.boss.foe : pick(run, B.boss)};
    if (!keep) run.tags = [pick(run, Object.keys(TAGS)), pick(run, Object.keys(TAGS))];
    return run.boss;
  }
  /* Les 3 combats de la Profondeur, pour l'écran de choix */
  function blinds(run) { const B = run.boss; return [0, 1, 2].map(k => ({kind: k, hp: Math.round(hpOf(run.ante, k, run.stake) * (k === 2 ? (B.mod === 'mur' ? 2 : B.mod === 'aiguille' ? .5 : 1) : 1)), pay: k === 0 && run.stake >= 1 ? 0 : TUNE.pay[k], tag: k < 2 ? run.tags[k] : null, mod: k === 2 ? B.mod : null, foe: k === 2 ? B.foe : null, done: k < run.kind, now: k === run.kind})); }
  function startFight(run) {
    const B = biome(run.ante), kind = run.kind, list = kind === 2 ? B.boss : kind === 1 ? B.big : B.mob;
    if (!run.boss || run.boss.ante !== run.ante) rollBoss(run);
    const mod = kind === 2 ? run.boss.mod : null, st = stats(run);
    let hp = hpOf(run.ante, kind, run.stake); if (mod === 'mur') hp *= 2; if (mod === 'aiguille') hp = Math.round(hp / 2);
    const f = {foe: {id: kind === 2 ? run.boss.foe : pick(run, list), hp, max: hp}, biome: B.k, mod, hands: mod === 'aiguille' ? 1 : Math.max(1, st.hands), discards: st.discards,
      size: Math.max(3, st.size - (mod === 'poids' ? 1 : 0) + (run.nextSize | 0)), pile: shuffle(run, run.deck.map(c => c.id)), hand: [], sel: [], used: [], over: null, n: 0, sort: run.sort || 'r'};
    f.disc0 = f.discards; run.nextSize = 0;
    run.runes.slice().forEach(id => { const R0 = RUNES[id]; if (R0.fstart) R0.fstart(run, f); });
    run.fight = f; run.phase = 'fight'; drawUp(run, f); return f;
  }
  function drawUp(run, f) { while (f.hand.length < f.size && f.pile.length) f.hand.push(f.pile.shift()); sortHand(run, f); }
  function sortHand(run, f, by) {
    if (by) { f.sort = by; run.sort = by; if (by === 'm') return; }
    if (f.sort === 'm') return;
    const so = SK.indexOf.bind(SK), M = ixOf(run);
    f.hand.sort((a, b) => { const A = M.get(a), B = M.get(b); if (!A || !B) return 0; const ra = stone(A) ? 0 : A.r, rb = stone(B) ? 0 : B.r; return f.sort === 's' ? (so(A.s) - so(B.s) || rb - ra) : (rb - ra || so(A.s) - so(B.s)); });
  }
  /* Déplacer une carte dans la main (glisser) : l'ordre devient manuel */
  function moveCard(run, f, id, to) { const i = f.hand.indexOf(id); if (i < 0) return; f.hand.splice(i, 1); f.hand.splice(Math.max(0, Math.min(f.hand.length, to)), 0, id); f.sort = 'm'; run.sort = 'm'; }
  function toggle(run, f, id) {
    const i = f.sel.indexOf(id); if (i >= 0) { f.sel.splice(i, 1); return true; }
    if (f.sel.length >= 5) return false; f.sel.push(id); return true;
  }
  const selCards = (run, f, ids = f.sel, M = ixOf(run)) => f.hand.filter(i => ids.includes(i)).map(i => M.get(i));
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
    const deb = f.mod && MODS[f.mod].deb, sm = s => fl.smear ? (s === 'f' || s === 'e' ? 'w' : 'c') : s;
    const dead = c => (f.mod === 'masque' && isFace(c)) || (deb && !stone(c) && sm(c.s) === sm(deb));
    const half = f.mod === 'fer', held = f.hand.filter(i => !ids.includes(i)).map(i => M.get(i));
    const st = {ch: half ? Math.ceil(hv.ch / 2) : hv.ch, mu: half ? Math.max(1, Math.ceil(hv.mu / 2)) : hv.mu, go: 0}, ev = [{t: 'hand', type: ev0.type, lv: hv.lv, ch: st.ch, mu: st.mu}];
    const A = active(run, f), broke = [], rv0 = JSON.stringify(run.rv || {});
    const x = {run, f, played, held, scoring: ev0.scoring, has: ev0.has, type: ev0.type, commit, post: [], suit: (c, s) => !stone(c) && sm(c.s) === sm(s)};
    const put = (d, src) => { if (!d) return; let any = false;
      if (d.ch) { st.ch += d.ch; any = true; } if (d.mu) { st.mu = r2(st.mu + d.mu); any = true; } if (d.xm && d.xm !== 1) { st.mu = r2(st.mu * d.xm); any = true; } if (d.go) { st.go += d.go; any = true; }
      if (any) ev.push({...src, d, ch: st.ch, mu: st.mu}); };
    ev0.scoring.forEach((c, i) => {
      if (dead(c)) { ev.push({t: 'dead', id: c.id, ch: st.ch, mu: st.mu}); return; }
      let times = 1 + (c.sc === 'rouge' ? 1 : 0); A.forEach(a => { const R0 = RUNES[a.id]; if (R0.re) times += R0.re(x, c, i) || 0; });
      for (let t = 0; t < times; t++) {
        const src = {t: 'card', id: c.id, re: t > 0};
        put({ch: cardChips(c)}, src);
        if (c.en === 'mult') put({mu: 4}, src);
        if (c.en === 'chance' && commit) { let hit = 0; if (R(run) < .2) { put({mu: 20}, {...src, luck: 1}); hit = 1; } if (R(run) < 1 / 15) { put({go: 20}, {...src, luck: 1}); hit = 1; } if (hit && run.runes.includes('chat')) add(run, 'chat', 1); }
        if (c.ed === 'brill') put({ch: 50}, src); if (c.ed === 'holo') put({mu: 10}, src); if (c.ed === 'poly') put({xm: 1.5}, src);
        if (c.en === 'verre') put({xm: 2}, src);
        if (c.sc === 'or') put({go: 3}, src);
        A.forEach(a => { const R0 = RUNES[a.id]; if (R0.card) put(R0.card(x, c, i), {t: 'rune', rid: a.id, at: a.at, id: c.id}); });
      }
      if (commit && c.en === 'verre' && R(run) < .25) broke.push(c);
    });
    held.forEach(c => {
      if (dead(c)) return;
      if (c.en === 'acier') put({xm: 1.5}, {t: 'held', id: c.id});
      A.forEach(a => { const R0 = RUNES[a.id]; if (R0.held) put(R0.held(x, c), {t: 'rune', rid: a.id, at: a.at, id: c.id, held: 1}); });
    });
    A.forEach(a => { const R0 = RUNES[a.id]; if (R0.end) put(R0.end(x), {t: 'rune', rid: a.id, at: a.at}); });
    /* Observatoire : chaque Grimoire de cette main gardé dans les places */
    if (vo(run, 'grim2')) run.cons.forEach((id, k) => { if (id === 'g_' + ev0.type) put({xm: 1.5}, {t: 'cons', at: k}); });
    if (!commit) run.rv = JSON.parse(rv0); else x.post.forEach(fn => fn());
    const dmg = Math.floor(st.ch * st.mu);
    return {ev, type: ev0.type, lv: hv.lv, scoring: ev0.scoring.map(c => c.id), ch: st.ch, mu: st.mu, go: st.go, dmg, broke: broke.map(c => c.id)};
  }

  /* Jouer la main choisie */
  function play(run, f) {
    const can = canPlay(run, f); if (!can.ok) return null;
    const ids = f.sel.slice(), res = score(run, f, ids, true); res.gone = [];
    f.hands--; f.n++; run.hands++; f.used.push(res.type); run.hl[res.type].n++;
    f.foe.hp = Math.max(0, f.foe.hp - res.dmg); run.gold += res.go; run.best = Math.max(run.best, res.dmg);
    run.runes.slice().forEach(id => { const R0 = RUNES[id]; if (R0.play) R0.play(run, res, f); });
    res.gone.forEach(id => lose(run, id));
    if (f.mod === 'plomb' && run.hl[res.type].lv > 1) run.hl[res.type].lv--;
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
    run.runes.slice().forEach(id => { const R0 = RUNES[id]; if (R0.dsc) R0.dsc(run, n); });
    drawUp(run, f); return true;
  }
  function win(run, f) {
    f.over = 'win'; run.kills++; run.phase = 'win';
    const st = stats(run), base = run.kind === 0 && run.stake >= 1 ? 0 : TUNE.pay[run.kind];
    const green = run.deck0 === 'seve', left = green ? 2 * f.hands + f.discards : f.hands, interest = green ? 0 : Math.min(st.icap, Math.floor(Math.max(0, run.gold) / 5));
    let extra = 0; const out = {gone: []};
    f.hand.map(i => cardOf(run, i)).forEach(c => { if (c && c.en === 'or') { run.gold += 3; extra += 3; } });
    run.runes.slice().forEach(id => { const R0 = RUNES[id]; if (R0.win) extra += R0.win(run, f, out) || 0; if (run.kind === 2 && R0.boss) R0.boss(run); });
    if (run.cls === 'mr') { run.gold += 2; extra += 2; }
    if (run.kind === 2 && run.invest) { run.gold += 25 * run.invest; extra += 25 * run.invest; run.invest = 0; }
    out.gone.forEach(id => lose(run, id));
    run.gold += base + left + interest;
    run.last = {base, left, interest, extra, win: 1, gone: out.gone, green};
    if (run.kind === 2 && run.ante === TUNE.antes && !run.endless) run.over = 'win';
    return run.last;
  }
  /* L'ennemi survit : une Vie perdue (sauf l'Os du héros), on passe à la suite sans être payé */
  function fail(run, f) {
    f.over = 'fail'; run.phase = 'fail'; run.last = {lost: 1};
    if (run.runes.includes('os')) { lose(run, 'os'); run.last = {saved: 1}; }
    else run.lives--;
    if (run.lives <= 0) { run.lives = 0; run.over = 'lose'; }
    else if (run.kind === 2 && run.ante === TUNE.antes && !run.endless) run.retry = 1; /* le dernier Boss doit être vaincu : on le recommence */
    return run.last;
  }
  /* Après un combat : la boutique, puis le choix du combat suivant */
  function next(run) {
    if (run.retry) { run.retry = 0; run.fight = null; run.shop = newShop(run); run.phase = 'shop'; return run.shop; }
    run.kind++; if (run.kind > 2) { run.kind = 0; run.ante++; rollBoss(run); }
    run.fight = null; run.shop = newShop(run); run.phase = 'shop'; return run.shop;
  }
  function goEndless(run) { run.endless = true; run.over = null; return next(run); }
  function leaveShop(run) { run.shop = null; run.pack = null; run.phase = 'select'; return run; }
  /* Sauter le petit ou le gros combat : on prend son Tag */
  function skip(run) {
    if (run.phase !== 'select' || run.kind > 1) return null;
    const tag = run.tags[run.kind]; run.skips++;
    const times = tag === 'double' ? 1 : 1 + run.dbl; if (tag !== 'double') run.dbl = 0;
    for (let k = 0; k < times; k++) applyTag(run, tag);
    run.kind++; return tag;
  }
  function applyTag(run, tag) {
    if (tag === 'double') { run.dbl++; return; }
    if (tag === 'econ') run.gold += Math.min(25, Math.max(0, run.gold));
    else if (tag === 'orbital') { const k = pick(run, HK.slice(0, 7)); run.hl[k].lv += 3; run.lastTag = {tag, hand: k}; }
    else if (tag === 'jongle') run.nextSize = (run.nextSize | 0) + 3;
    else if (tag === 'adresse') run.gold += run.hands;
    else if (tag === 'invest') run.invest++;
    else if (tag === 'bossr') rollBoss(run);
    else if (['grim', 'parch', 'cartes', 'runes'].includes(tag)) { run.packQ = run.packQ || []; run.packQ.push({grim: 'pg', parch: 'pp', cartes: 'pc', runes: 'pr'}[tag]); }
    else run.qt.push(tag);
  }
  /* Paquet offert par un Tag : s'ouvre tout de suite (avant de choisir le combat suivant) */
  function nextFreePack(run) { if (run.pack || !run.packQ || !run.packQ.length) return false; fillPack(run, run.packQ.shift()); return true; }

  /* ---------- Boutique ---------- */
  function rollRune(run, rar) {
    const pool = Object.keys(RUNES).filter(id => !run.runes.includes(id) && RUNES[id].r !== 'l');
    if (!pool.length) return null;
    if (!rar) { const w = vo(run, 'rare') ? 2 : 1, cu = RAR.c.w, uu = RAR.u.w * w, rr = RAR.r.w * w, x = R(run) * (cu + uu + rr); rar = x < cu ? 'c' : x < cu + uu ? 'u' : 'r'; }
    const L = pool.filter(id => RUNES[id].r === rar); return pick(run, L.length ? L : pool);
  }
  function offer(run) {
    const wg = vo(run, 'grim') ? 2 : 1, wp = vo(run, 'parch') ? 2 : 1, x = R(run) * (70 + 15 * wg + 15 * wp);
    if (x < 70) { const id = rollRune(run); if (id) return {t: 'rune', id, p: price(run, RUNES[id].p)}; }
    if (x < 70 + 15 * wg) { const k = 'g_' + pick(run, HK.slice(0, 8)); return {t: 'cons', id: k, p: price(run, CONS[k].p)}; }
    const k = pick(run, Object.keys(PARCH)); return {t: 'cons', id: k, p: price(run, CONS[k].p)};
  }
  const PACKS = {
    pr: {n: ['Paquet de Runes', 'Rune pack'], d: ['Choisis 1 Rune parmi 2.', 'Choose 1 of 2 Runes.'], p: 5, of: 2},
    pg: {n: ['Paquet de Grimoires', 'Grimoire pack'], d: ['Choisis 1 Grimoire parmi 3, utilisé tout de suite.', 'Choose 1 of 3 Grimoires, used right away.'], p: 4, of: 3},
    pp: {n: ['Paquet de Parchemins', 'Scroll pack'], d: ['Choisis 1 Parchemin parmi 3, utilisé tout de suite sur 8 cartes de ton paquet.', 'Choose 1 of 3 Scrolls, used right away on 8 cards from your deck.'], p: 4, of: 3},
    pc: {n: ['Paquet de cartes', 'Card pack'], d: ['Choisis 1 carte spéciale parmi 3 à ajouter à ton paquet.', 'Choose 1 of 3 special cards to add to your deck.'], p: 4, of: 3}
  };
  const nextVouch = run => { const L = Object.keys(VOUCH).filter(k => !vo(run, k) && (!VOUCH[k].req || vo(run, VOUCH[k].req)) && !(run.vOffer || []).includes(k)); return L.length ? pick(run, L) : null; };
  function newShop(run, rr = 0) {
    const n = TUNE.shopN + vo(run, 'vitrine') + vo(run, 'vitrine2'), items = [];
    for (let i = 0; i < n; i++) items.push(offer(run));
    const pk = Object.keys(PACKS), packs = [pick(run, pk), pick(run, pk)].map(k => ({k, p: price(run, PACKS[k].p)}));
    if (run.vAnte !== run.ante) { run.vAnte = run.ante; run.vOffer = []; const k = nextVouch(run); if (k) run.vOffer.push(k); }
    const base = Math.max(0, TUNE.reroll - 2 * vo(run, 'relance') - 2 * vo(run, 'relance2'));
    const s = {items, packs, rr, base, cost: base + rr};
    if (!rr) { /* Tags gardés pour la prochaine boutique */
      (run.qt || []).forEach(tag => {
        if (tag === 'rare' || tag === 'peu') { const id = rollRune(run, tag === 'rare' ? 'r' : 'u'); if (id) s.items.unshift({t: 'rune', id, p: 0, free: 1}); }
        if (tag === 'coupon') s.items.forEach(o => { o.p = 0; o.free = 1; });
        if (tag === 'relance') { s.base = 0; s.cost = 0; }
        if (tag === 'bon') { const k = nextVouch(run); if (k) run.vOffer.push(k); }
      });
      run.qt = [];
    }
    return s;
  }
  function buy(run, i) {
    const s = run.shop, o = s && s.items[i]; if (!o || o.sold) return 'no'; if (run.gold < o.p) return 'gold';
    if (o.t === 'rune' && run.runes.length >= slots(run)) return 'full';
    if (o.t === 'cons' && run.cons.length >= consSlots(run)) return 'cfull';
    run.gold -= o.p; o.sold = 1; if (o.t === 'rune') gain(run, o.id); else run.cons.push(o.id); return 'ok';
  }
  function buyVouch(run, i) {
    const k = run.vOffer && run.vOffer[i]; if (!k || vo(run, k)) return 'no'; const p = price(run, TUNE.vouch); if (run.gold < p) return 'gold';
    run.gold -= p; run.vo.push(k); run.vOffer.splice(i, 1);
    const s = run.shop; if (!s) return 'ok';
    if (k === 'vitrine' || k === 'vitrine2') s.items.push(offer(run));
    if (k === 'relance' || k === 'relance2') { s.base = Math.max(0, s.base - 2); s.cost = s.base + s.rr; }
    if (k === 'rabais' || k === 'rabais2') { s.items.forEach(o => { if (!o.free) o.p = price(run, o.t === 'rune' ? RUNES[o.id].p : CONS[o.id].p); }); s.packs.forEach(o => { o.p = price(run, PACKS[o.k].p); }); }
    return 'ok';
  }
  function sell(run, i) { const id = run.runes[i]; if (!id) return 0; const g = sellPrice(run, id); lose(run, id); run.gold += g; return g; }
  function sellCons(run, i) { if (!run.cons[i]) return 0; run.cons.splice(i, 1); run.gold += 1; return 1; }
  function moveRune(run, from, to) { if (from === to || !run.runes[from]) return; const [id] = run.runes.splice(from, 1); run.runes.splice(Math.max(0, Math.min(run.runes.length, to)), 0, id); }
  function move(run, i, d) { const j = i + d; if (j < 0 || j >= run.runes.length) return; [run.runes[i], run.runes[j]] = [run.runes[j], run.runes[i]]; }
  function reroll(run) { const s = run.shop; if (!s || run.gold < s.cost) return false; run.gold -= s.cost; const ns = newShop(run, s.rr + 1); s.items = ns.items; s.rr++; s.cost = s.base + s.rr; return true; }
  function special(run) {
    const c = {id: ++run.uid, r: 2 + Math.floor(R(run) * 13), s: pick(run, SK)}, x = R(run);
    if (x < .55) c.en = pick(run, Object.keys(ENH)); else if (x < .8) c.ed = pick(run, Object.keys(EDI)); else c.sc = pick(run, Object.keys(SEAL));
    if (R(run) < .15 && !c.ed) c.ed = pick(run, Object.keys(EDI)); return c;
  }
  function fillPack(run, k) {
    const P = PACKS[k], opts = [];
    if (k === 'pr') { const leg = Object.keys(RUNES).filter(i => RUNES[i].r === 'l' && !run.runes.includes(i)); for (let j = 0; j < P.of + 4 && opts.length < P.of; j++) { const id = leg.length && R(run) < .03 ? pick(run, leg) : rollRune(run, j === 0 && R(run) < .3 ? 'u' : null); if (id && !opts.includes(id)) opts.push(id); } }
    if (k === 'pg') shuffle(run, HK.slice(0, 9)).slice(0, P.of).forEach(h => opts.push('g_' + h));
    if (k === 'pp') shuffle(run, Object.keys(PARCH)).slice(0, P.of).forEach(id => opts.push(id));
    if (k === 'pc') for (let j = 0; j < P.of; j++) opts.push(special(run));
    run.pack = {k, opts, hand: k === 'pp' ? shuffle(run, run.deck.map(c => c.id)).slice(0, 8) : null, sel: []};
  }
  function openPack(run, i) {
    const s = run.shop, o = s && s.packs[i]; if (!o || o.sold) return 'no'; if (run.gold < o.p) return 'gold';
    run.gold -= o.p; o.sold = 1; fillPack(run, o.k); return 'ok';
  }
  function packPick(run, i) {
    const P = run.pack; if (!P) return 'no'; const o = P.opts[i]; if (o == null) return 'no';
    if (P.k === 'pr') { if (run.runes.length >= slots(run)) return 'full'; gain(run, o); }
    if (P.k === 'pg') useCons(run, o, []);
    if (P.k === 'pp') { const r = useCons(run, o, P.sel.map(id => cardOf(run, id)).filter(Boolean)); if (r !== 'ok') return r; }
    if (P.k === 'pc') { run.deck.push(o); if (run.runes.includes('hydre')) add(run, 'hydre', 1); }
    run.pack = null; return 'ok';
  }
  const skipPack = run => { run.pack = null; };
  function useCons(run, id, cards) {
    const C = CONS[id]; if (!C) return 'no';
    if (C.kind === 'grim') { run.hl[C.hand].lv++; run.runes.slice().forEach(r => { if (RUNES[r].grim) RUNES[r].grim(run); }); return 'ok'; }
    const [lo, hi] = C.sel; if (cards.length < lo || cards.length > hi) return 'sel';
    if (C.ok && !C.ok(run)) return 'full';
    C.go(run, cards); run.runes.slice().forEach(r => { if (RUNES[r].parch) RUNES[r].parch(run); });
    if (run.fight) sortHand(run, run.fight); return 'ok';
  }
  function consUse(run, i) {
    const id = run.cons[i]; if (!id) return 'no'; const f = run.fight;
    const r = useCons(run, id, f && !f.over ? selCards(run, f) : []); if (r === 'ok') { run.cons.splice(i, 1); if (f) f.sel = f.sel.filter(x => f.hand.includes(x)); } return r;
  }

  /* ---------- Bot (équilibrage) ---------- */
  function subsets(ids) { const out = []; const n = ids.length; for (let m = 1; m < (1 << n); m++) { let c = 0; for (let k = 0; k < n; k++) if (m & (1 << k)) c++; if (c > 5) continue; const s = []; for (let k = 0; k < n; k++) if (m & (1 << k)) s.push(ids[k]); out.push(s); } return out; }
  function botBest(run, f) { let best = null, bd = -1; for (const s of subsets(f.hand.slice(0, 10))) { if (!canPlay(run, f, s).ok) continue; const d = score(run, f, s).dmg; if (d > bd) { bd = d; best = s; } } return {sel: best || [], dmg: bd}; }
  function botFight(run) {
    const f = run.fight;
    while (!f.over) {
      const b = botBest(run, f);
      if (b.dmg * f.hands < f.foe.hp && f.discards > 0) {
        const M = ixOf(run), cs = f.hand.map(i => M.get(i)), bs = {}, br = {}; cs.forEach(c => { (bs[c.s] = bs[c.s] || []).push(c.id); (br[c.r] = br[c.r] || []).push(c.id); });
        const keepS = Object.values(bs).sort((a, b) => b.length - a.length)[0], keepR = Object.values(br).filter(a => a.length >= 2).flat();
        const keep = keepS.length >= 4 ? keepS : keepR.length ? keepR : keepS;
        f.sel = f.hand.filter(i => !keep.includes(i)).slice(0, 5); if (f.sel.length) { discard(run, f); continue; }
      }
      f.sel = b.sel; if (!b.sel.length || !play(run, f)) { f.hands = 0; f.sel = []; fail(run, f); }
    }
  }
  function botShop(run) {
    const s = run.shop, fav = HK.slice().sort((a, b) => run.hl[b].n - run.hl[a].n)[0];
    if (run.vOffer && run.vOffer.length && run.gold >= price(run, TUNE.vouch) + 8) buyVouch(run, 0);
    s.items.forEach((o, i) => { if (o.t === 'rune' && run.gold >= o.p + 2) buy(run, i); if (o.t === 'cons' && o.id === 'g_' + fav && run.gold >= o.p) buy(run, i); });
    for (let k = run.cons.length - 1; k >= 0; k--) if (CONS[run.cons[k]].kind === 'grim') { useCons(run, run.cons[k], []); run.cons.splice(k, 1); }
    s.packs.forEach((o, i) => { if (o.k === 'pr' && run.runes.length < slots(run) && run.gold >= o.p + 4 && openPack(run, i) === 'ok') { if (packPick(run, 0) !== 'ok') skipPack(run); } });
  }
  function botRun(seed, cls = 'g', o = {}) {
    const run = newRun({seed, cls, deck: o.deck, stake: o.stake}), maxAnte = o.maxAnte || TUNE.antes;
    while (!run.over) {
      while (nextFreePack(run)) { if (packPick(run, 0) !== 'ok') skipPack(run); }
      if (o.skip && run.kind === 0) { skip(run); continue; }
      startFight(run); botFight(run); if (run.over) break; if (run.ante >= maxAnte && run.kind === 2) break;
      next(run); botShop(run); leaveShop(run);
    }
    return {ante: run.ante, kind: run.kind, win: run.over === 'win', lives: run.lives, best: run.best, runes: run.runes.slice(), gold: run.gold, vo: run.vo.slice()};
  }

  return {SUITS, SK, RANKN, rankTxt, chipsOf, cardChips, isFace, ENH, EDI, SEAL, HANDS, HK, RUNES, RAR, GRIM, PARCH, CONS, MODS, BIOMES, PACKS, CLASSES, TUNE, VOUCH, DECKS, STAKES, TAGS,
    handVal, evalHand, hpOf, biome, rollBoss, blinds, stats, price, unlocked, newRun, startFight, toggle, sortHand, moveCard, selCards, canPlay, score, play, discard, next, goEndless, newShop, buy, buyVouch, sell, sellCons, sellPrice, move, moveRune, reroll, leaveShop,
    skip, nextFreePack, openPack, packPick, skipPack, useCons, consUse, cardOf, slots, consSlots, active, flags, cnt, rollRune, botRun, botBest};
})();
if (typeof module !== 'undefined') module.exports = RF;
