/* Le Puits des Runes (12.217.0, run v4) : règles pures, sans écran. Un duel aux cartes.
   Paquet de cartes de Runes (4 éléments × 13 valeurs). Chaque combat : on pioche 8 cartes, on joue des mains de poker
   (paire, suite, couleur…) qui font des points × un multi = les dégâts de la Frappe.
   Ce qui fait le duel (12.217.0) : le héros a des PV (plus de Vies) ; l'ennemi annonce ce qu'il fera après la prochaine Frappe
   (attaque, charge puis gros coup, Carapace, Rage) et le fait s'il est encore debout ; à bout de Frappes, il frappe 3 fois plus fort et on fuit.
   Les 4 éléments comptent : 3 cartes jouées du même élément = une Résonance (Feu : Brûlure, Givre : Rempart, Foudre : Surcharge, Ombre : Drain) ;
   chaque lieu a son élément (il y résiste) et sa faiblesse (dégâts multipliés). La Parade (familier) bloque une attaque par combat.
   Avant chaque combat : le jouer, ou le sauter (petit et gros seulement) contre un Tag. Entre deux combats : la boutique
   (Runes = jokers, Grimoires = niveaux de main, Parchemins = cartes changées, Paquets, un Bon permanent par Profondeur, le Feu de camp qui soigne).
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
  /* Le cycle des éléments : le Feu fait fondre le Givre, le Givre fige la Foudre, la Foudre perce l'Ombre, l'Ombre étouffe le Feu */
  const BEATS = {f: 'g', g: 'e', e: 'o', o: 'f'};
  const weakOf = el => SK.find(k => BEATS[k] === el);
  /* Résonance : 3, 4 ou 5 cartes jouées du même élément (v = force de l'effet à chaque palier) */
  const RESO = {
    f: {n: ['Brûlure', 'Burn'], v: [15, 30, 50], d: v => [`L’ennemi brûle : ${v} % des dégâts de la Frappe en plus, juste avant son action.`, `The enemy burns: ${v}% of the Strike’s damage again, right before it acts.`]},
    g: {n: ['Rempart', 'Bulwark'], v: [30, 60, 100], d: v => [`Bloque ${v} % de sa prochaine attaque.`, `Blocks ${v}% of its next attack.`]},
    e: {n: ['Surcharge', 'Overload'], v: [1, 2, 3], d: v => [`+${v} Défausse${v > 1 ? 's' : ''}, et la Frappe traverse la Carapace.`, `+${v} Discard${v > 1 ? 's' : ''}, and the Strike goes through Carapace.`]},
    o: {n: ['Drain', 'Drain'], v: [3, 6, 12], d: v => [`Te soigne de ${v} PV.`, `Heals you for ${v} HP.`]}
  };
  const WEAKX = [1.2, 1.35, 1.5]; /* Faiblesse : × toute la Frappe selon la Résonance (3, 4, 5 cartes). Était 1,3 / 1,6 / 2 : une Couleur de l’élément qui bat l’ennemi doublait toute la Frappe, la stratégie Couleur écrasait les autres (12.279.0, mesuré) */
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
  const SUITRUNE = (s, n) => ({need: s, r: 'c', p: 5, n, d: () => [`+3 multi pour chaque carte ${s === 'o' ? 'd’' : 'de '}${SUITS[s].n[0]} qui compte.`, `+3 mult for each ${SUITS[s].n[1]} card scored.`], card: (x, c) => x.suit(c, s) ? {mu: 3} : null});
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
    sournois: {r: 'c', p: 4, n: ['Embusqué', 'Ambusher'], d: () => ['+100 points si la main contient un Brelan.', '+100 chips if the hand contains Three of a kind.'], end: HASR('brelan', {ch: 100})},
    ruse: {r: 'c', p: 4, n: ['Stratège', 'Strategist'], d: () => ['+80 points si la main contient une Double paire.', '+80 chips if the hand contains Two pair.'], end: HASR('double', {ch: 80})},
    devin: {r: 'c', p: 4, n: ['Le Devin', 'The Seer'], d: () => ['+100 points si la main contient une Suite.', '+100 chips if the hand contains a Straight.'], end: HASR('suite', {ch: 100})},
    artisan: {r: 'c', p: 4, n: ['Orfèvre', 'Goldsmith'], d: () => ['+80 points si la main contient une Couleur.', '+80 chips if the hand contains a Flush.'], end: HASR('couleur', {ch: 80})},
    petite: {r: 'c', p: 5, n: ['Petite main', 'Small hand'], d: () => ['+20 multi si tu joues 3 cartes ou moins.', '+20 mult if you play 3 cards or fewer.'], end: x => x.played.length <= 3 ? {mu: 20} : null},
    banniere: {r: 'c', p: 5, n: ['Étendard du camp', 'Camp standard'], d: () => ['+30 points par Défausse qui te reste.', '+30 chips per Discard left.'], end: x => x.f.discards ? {ch: 30 * x.f.discards} : null},
    cime: {r: 'c', p: 5, n: ['Ascète', 'Ascetic'], d: () => ['+15 multi quand il ne te reste aucune Défausse.', '+15 mult when you have no Discards left.'], end: x => x.f.discards === 0 ? {mu: 15} : null},
    pair: {r: 'c', p: 4, n: ['Symétrie', 'Symmetry'], d: () => ['+4 multi pour chaque 10, 8, 6, 4 ou 2 qui compte.', '+4 mult for each 10, 8, 6, 4 or 2 scored.'], card: (x, c) => !stone(c) && c.r <= 10 && c.r % 2 === 0 ? {mu: 4} : null},
    impair: {r: 'c', p: 4, n: ['Asymétrie', 'Asymmetry'], d: () => ['+31 points pour chaque As, 9, 7, 5 ou 3 qui compte.', '+31 chips for each Ace, 9, 7, 5 or 3 scored.'], card: (x, c) => !stone(c) && (c.r === 14 || (c.r <= 9 && c.r % 2 === 1)) ? {ch: 31} : null},
    savant: {r: 'c', p: 4, n: ['Maître d’armes', 'Weapon master'], d: () => ['Chaque As qui compte : +20 points et +4 multi.', 'Each Ace scored: +20 chips and +4 mult.'], card: (x, c) => !stone(c) && c.r === 14 ? {ch: 20, mu: 4} : null},
    masque: {need: 'face', r: 'c', p: 4, n: ['Gargouille', 'Gargoyle'], d: () => ['+30 points pour chaque figure (V, D, R) qui compte.', '+30 chips for each face card (J, Q, K) scored.'], card: (x, c) => isFace(c) ? {ch: 30} : null},
    sourire: {need: 'face', r: 'c', p: 4, n: ['Courtisan', 'Courtier'], d: () => ['+5 multi pour chaque figure (V, D, R) qui compte.', '+5 mult for each face card (J, Q, K) scored.'], card: (x, c) => isFace(c) ? {mu: 5} : null},
    spirale: {r: 'c', p: 5, n: ['Spirale', 'Spiral'], d: () => ['+8 multi pour chaque As, 2, 3, 5 ou 8 qui compte.', '+8 mult for each Ace, 2, 3, 5 or 8 scored.'], card: (x, c) => !stone(c) && [14, 2, 3, 5, 8].includes(c.r) ? {mu: 8} : null},
    signal: {r: 'c', p: 4, n: ['Signal', 'Signal'], d: () => ['Chaque 10 ou 4 qui compte : +10 points et +4 multi.', 'Each 10 or 4 scored: +10 chips and +4 mult.'], card: (x, c) => !stone(c) && (c.r === 10 || c.r === 4) ? {ch: 10, mu: 4} : null},
    agate: {need: 'g', r: 'c', p: 5, n: ['Jais', 'Jet'], d: () => ['+7 multi pour chaque carte de Givre qui compte.', '+7 mult for each Frost card scored.'], card: (x, c) => x.suit(c, 'g') ? {mu: 7} : null},
    pointe: {need: 'o', r: 'c', p: 5, n: ['Éclat de silex', 'Flint shard'], d: () => ['+50 points pour chaque carte d’Ombre qui compte.', '+50 chips for each Shadow card scored.'], card: (x, c) => x.suit(c, 'o') ? {ch: 50} : null},
    poing: {r: 'c', p: 5, n: ['Poigne de fer', 'Iron grip'], d: () => ['Ajoute au multi le double de la plus petite carte gardée en main.', 'Adds double the lowest card held in hand to mult.'], end: x => { const h = x.held.filter(c => !stone(c)); if (!h.length) return null; return {mu: 2 * chipsOf(h.reduce((a, c) => c.r < a.r ? c : a).r)}; }},
    avare: {r: 'c', p: 5, n: ['Avare', 'Miser'], d: () => ['+2 points pour chaque Or que tu as.', '+2 chips for each Gold you have.'], end: x => x.run.gold > 0 ? {ch: 2 * x.run.gold} : null},
    bottes: {r: 'c', p: 6, n: ['Bottes ferrées', 'Iron boots'], d: () => ['+2 multi pour chaque 5 Or que tu as.', '+2 mult for every 5 Gold you have.'], end: x => x.run.gold >= 5 ? {mu: 2 * Math.floor(x.run.gold / 5)} : null},
    bourse: {r: 'c', p: 6, n: ['Bourse', 'Purse'], d: () => ['+4 Or à la fin de chaque combat gagné.', '+4 Gold at the end of each fight won.'], win: run => { run.gold += 4; return 4; }},
    patience: {r: 'c', p: 4, n: ['Patience', 'Patience'], d: () => ['+2 Or par Défausse si tu n’en as utilisé aucune pendant le combat.', '+2 Gold per Discard if you used none during the fight.'], win: (run, f) => { if (f.discards < f.disc0 || !f.discards) return 0; run.gold += 2 * f.discards; return 2 * f.discards; }},
    abstrait: {tag: run => ['+', 3 * run.runes.length], r: 'c', p: 4, n: ['Cercle de runes', 'Rune circle'], d: run => [`+3 multi par Rune que tu as (${3 * run.runes.length}).`, `+3 mult per Rune you own (${3 * run.runes.length}).`], end: x => ({mu: 3 * x.run.runes.length})},
    fruit: {r: 'c', p: 5, n: ['Fruit mûr', 'Ripe fruit'], d: () => ['+15 multi. 1 chance sur 6 de pourrir à chaque combat gagné.', '+15 mult. 1 in 6 chance to rot after each fight won.'], end: () => ({mu: 15}), win: (run, f, out) => { if (R(run) < 1 / 6) out.gone.push('fruit'); return 0; }},
    mais: {tag: run => ['+', Math.max(0, 20 - 4 * cnt(run, 'mais'))], r: 'c', p: 5, n: ['Feu de paille', 'Straw fire'], d: run => [`+${Math.max(0, 20 - 4 * cnt(run, 'mais'))} multi, 4 de moins après chaque combat gagné.`, `+${Math.max(0, 20 - 4 * cnt(run, 'mais'))} mult, 4 less after each fight won.`], end: x => ({mu: Math.max(0, 20 - 4 * cnt(x.run, 'mais'))}), win: (run, f, out) => { add(run, 'mais', 1); if (cnt(run, 'mais') >= 5) out.gone.push('mais'); return 0; }},
    oeuf: {r: 'c', p: 4, n: ['Œuf de dragon', 'Dragon egg'], d: run => [`Gagne 3 Or de valeur de revente à chaque combat gagné (vente : ${sellPrice(run, 'oeuf')}).`, `Gains 3 Gold of sell value after each fight won (sells for ${sellPrice(run, 'oeuf')}).`], win: run => { add(run, 'oeuf', 3); return 0; }},
    nuage: {r: 'c', p: 6, n: ['Neuvaine', 'Novena'], d: run => [`+1 Or par 9 dans ton paquet à la fin de chaque combat (${run.deck.filter(c => c.r === 9 && !stone(c)).length}).`, `+1 Gold per 9 in your deck at the end of each fight (${run.deck.filter(c => c.r === 9 && !stone(c)).length}).`], win: run => { const n = run.deck.filter(c => c.r === 9 && !stone(c)).length; run.gold += n; return n; }},
    marchand: {need: 'face', r: 'c', p: 4, n: ['Marchand', 'Merchant'], d: () => ['Chaque figure qui compte : 1 chance sur 2 de donner 2 Or.', 'Each face card scored: 1 in 2 chance to give 2 Gold.'], card: (x, c) => isFace(c) && x.commit && R(x.run) < .5 ? {go: 2} : null},
    jongleur: {r: 'c', p: 4, n: ['Sac sans fond', 'Bottomless bag'], d: () => ['+1 carte en main.', '+1 card in hand.'], size: 1},
    ivrogne: {r: 'c', p: 4, n: ['Tavernier', 'Innkeeper'], d: () => ['+1 Défausse à chaque combat.', '+1 Discard every fight.'], disc: 1},
    diligence: {tag: run => ['+', cnt(run, 'diligence')], r: 'c', p: 5, n: ['Diligence', 'Stagecoach'], d: run => [`+1 multi de plus à chaque main jouée sans figure, remis à 0 sinon (${cnt(run, 'diligence')}).`, `Gains +1 mult per hand played without face cards, resets otherwise (${cnt(run, 'diligence')}).`], end: x => { const ok = !x.scoring.some(isFace); if (x.commit) { if (ok) add(x.run, 'diligence', 1); else x.run.rv.diligence = 0; } const v = ok ? cnt(x.run, 'diligence') + (x.commit ? 0 : 1) : 0; return v ? {mu: v} : null; }},
    /* --- Peu communes --- */
    bougie: {tag: run => ['+', cnt(run, 'bougie')], r: 'u', p: 6, n: ['Bougie verte', 'Green candle'], d: run => [`+1 multi par main jouée, −1 par Défausse (${cnt(run, 'bougie')}).`, `+1 mult per hand played, −1 per Discard (${cnt(run, 'bougie')}).`], play: run => add(run, 'bougie', 1), dsc: run => add(run, 'bougie', -1, 0), end: x => cnt(x.run, 'bougie') ? {mu: cnt(x.run, 'bougie')} : null},
    glacon: {r: 'u', p: 5, n: ['Glaçon', 'Ice cube'], d: run => [`+${Math.max(0, 100 - 5 * cnt(run, 'glacon'))} points, fond de 5 à chaque main jouée.`, `+${Math.max(0, 100 - 5 * cnt(run, 'glacon'))} chips, melts by 5 each hand played.`], play: (run, res) => { add(run, 'glacon', 1); if (cnt(run, 'glacon') >= 20) res.gone.push('glacon'); }, end: x => ({ch: Math.max(0, 100 - 5 * cnt(x.run, 'glacon'))}), tag: run => ['+', Math.max(0, 100 - 5 * cnt(run, 'glacon'))]},
    echo: {r: 'u', p: 6, n: ['Écho', 'Echo'], d: () => ['La première carte qui compte compte 2 fois de plus.', 'The first scored card scores 2 more times.'], re: (x, c, i) => i === 0 ? 2 : 0},
    lance: {r: 'u', p: 6, n: ['Lance', 'Spear'], d: () => ['Les 2, 3, 4 et 5 qui comptent comptent deux fois.', 'Scored 2s, 3s, 4s and 5s score twice.'], re: (x, c) => !stone(c) && c.r <= 5 ? 1 : 0},
    couronne: {need: 'face', r: 'u', p: 6, n: ['Couronne', 'Crown'], d: () => ['Les figures qui comptent comptent deux fois.', 'Scored face cards score twice.'], re: (x, c) => isFace(c) ? 1 : 0},
    quatre: {r: 'u', p: 7, n: ['Griffe', 'Claw'], d: () => ['Couleur et Suite se font avec 4 cartes.', 'Flushes and Straights need only 4 cards.'], flag: 'four'},
    raccourci: {r: 'u', p: 7, n: ['Sentier caché', 'Hidden path'], d: () => ['Tes Suites peuvent sauter une valeur (ex. 3 5 6 8 9).', 'Straights can skip one rank (e.g. 3 5 6 8 9).'], flag: 'gap'},
    alliage: {r: 'u', p: 7, n: ['Alliage', 'Alloy'], d: () => ['Feu et Foudre comptent comme le même élément, Givre et Ombre aussi.', 'Fire and Storm count as the same element, so do Frost and Shadow.'], flag: 'smear'},
    eclaboussure: {r: 'u', p: 6, n: ['Raz-de-marée', 'Tidal wave'], d: () => ['Toutes les cartes jouées comptent, même hors de la main.', 'Every played card scores, even outside the hand.'], flag: 'splash'},
    baron: {need: 'face', r: 'u', p: 8, n: ['Suzerain', 'Overlord'], d: () => ['Chaque Roi qui reste dans ta main : ×1,5 multi.', 'Each King held in hand: ×1.5 mult.'], held: (x, c) => !stone(c) && c.r === 13 ? {xm: 1.5} : null},
    reine: {need: 'face', r: 'u', p: 6, n: ['Reine de lune', 'Moon queen'], d: () => ['Chaque Dame qui reste dans ta main : +13 multi.', 'Each Queen held in hand: +13 mult.'], held: (x, c) => !stone(c) && c.r === 12 ? {mu: 13} : null},
    constellation: {tag: run => ['×', r2(1 + .1 * cnt(run, 'constellation'))], r: 'u', p: 6, n: ['Carte du ciel', 'Star chart'], d: run => [`×0,1 multi par Grimoire utilisé (×${r2(1 + .1 * cnt(run, 'constellation'))}).`, `×0.1 mult per Grimoire used (×${r2(1 + .1 * cnt(run, 'constellation'))}).`], grim: run => add(run, 'constellation', 1), end: x => cnt(x.run, 'constellation') ? {xm: r2(1 + .1 * cnt(x.run, 'constellation'))} : null},
    devineresse: {tag: run => ['+', cnt(run, 'devineresse')], r: 'u', p: 6, n: ['Oracle', 'Oracle'], d: run => [`+1 multi par Parchemin utilisé (${cnt(run, 'devineresse')}).`, `+1 mult per Scroll used (${cnt(run, 'devineresse')}).`], parch: run => add(run, 'devineresse', 1), end: x => cnt(x.run, 'devineresse') ? {mu: cnt(x.run, 'devineresse')} : null},
    forgeron: {tag: run => ['+', 4 * cnt(run, 'forgeron')], r: 'u', p: 7, n: ['Forgeron', 'Smith'], d: run => [`+4 points chaque fois qu’une carte compte, pour toujours (+${4 * cnt(run, 'forgeron')}).`, `+4 chips every time a card is scored, forever (+${4 * cnt(run, 'forgeron')}).`], card: x => { if (x.commit) add(x.run, 'forgeron', 1); return null; }, end: x => cnt(x.run, 'forgeron') ? {ch: 4 * cnt(x.run, 'forgeron')} : null},
    randonneur: {r: 'u', p: 6, n: ['Pèlerin', 'Pilgrim'], d: () => ['Chaque carte qui compte gagne +5 points pour toujours.', 'Every scored card permanently gains +5 chips.'], card: (x, c) => { if (x.commit) x.post.push(() => { c.pc = (c.pc || 0) + 5; }); return null; }},
    tresor: {need: 'e', r: 'u', p: 6, n: ['Trésor', 'Treasure'], d: () => ['Les cartes de Foudre qui comptent donnent 1 Or.', 'Scored Storm cards give 1 Gold.'], card: (x, c) => x.suit(c, 'e') ? {go: 1} : null},
    mystere: {r: 'u', p: 6, n: ['Mystère', 'Mystery'], d: () => ['+0 à +23 multi au hasard.', '+0 to +23 mult at random.'], end: x => x.commit ? {mu: Math.floor(R(x.run) * 24)} : null},
    acrobate: {r: 'u', p: 6, n: ['Coup de grâce', 'Final blow'], d: () => ['×3 multi sur ta dernière Frappe du combat.', '×3 mult on your last Strike of the fight.'], end: x => x.f.hands === 1 ? {xm: 3} : null},
    supernova: {r: 'u', p: 6, n: ['Rémanence', 'Afterglow'], d: () => ['+ multi égal au nombre de fois que cette sorte de main a été jouée.', '+ mult equal to the number of times this hand type was played.'], end: x => ({mu: x.run.hl[x.type].n + 1})},
    coureur: {tag: run => ['+', cnt(run, 'coureur')], r: 'u', p: 6, n: ['Marathonien', 'Marathoner'], d: run => [`+15 points de plus à chaque Suite jouée (${cnt(run, 'coureur')}).`, `Gains +15 chips per Straight played (${cnt(run, 'coureur')}).`], end: x => { if (x.has.suite && x.commit) add(x.run, 'coureur', 15); const v = cnt(x.run, 'coureur') + (x.has.suite && !x.commit ? 15 : 0); return v ? {ch: v} : null; }},
    ceinture: {tag: run => ['+', cnt(run, 'ceinture')], r: 'u', p: 6, n: ['Ceinture de champion', 'Champion belt'], d: run => [`+2 multi de plus à chaque Double paire jouée (${cnt(run, 'ceinture')}).`, `Gains +2 mult per Two pair played (${cnt(run, 'ceinture')}).`], end: x => { if (x.has.double && x.commit) add(x.run, 'ceinture', 2); const v = cnt(x.run, 'ceinture') + (x.has.double && !x.commit ? 2 : 0); return v ? {mu: v} : null; }},
    puits: {r: 'u', p: 6, n: ['Puits profond', 'Deep well'], d: () => ['+2 points par carte qui reste à piocher.', '+2 chips per card left to draw.'], end: x => x.f.pile.length ? {ch: 2 * x.f.pile.length} : null},
    carriere: {r: 'u', p: 6, n: ['Carrière', 'Quarry'], d: run => [`+25 points par carte de Pierre dans ton paquet (${run.deck.filter(stone).length}).`, `+25 chips per Stone card in your deck (${run.deck.filter(stone).length}).`], end: x => { const n = x.run.deck.filter(stone).length; return n ? {ch: 25 * n} : null; }},
    erosion: {r: 'u', p: 6, n: ['Usure', 'Attrition'], d: run => [`+4 multi par carte qui manque sous 52 dans ton paquet (${4 * Math.max(0, 52 - run.deck.length)}).`, `+4 mult per card below 52 in your deck (${4 * Math.max(0, 52 - run.deck.length)}).`], end: x => { const n = Math.max(0, 52 - x.run.deck.length); return n ? {mu: 4 * n} : null; }},
    portrait: {need: 'face', r: 'u', p: 6, n: ['Effigie', 'Effigy'], d: () => ['La première figure qui compte : ×2 multi.', 'The first face card scored: ×2 mult.'], card: (x, c) => isFace(c) && x.scoring.find(isFace) === c ? {xm: 2} : null},
    sanguine: {need: 'f', r: 'u', p: 7, n: ['Grenat', 'Garnet'], d: () => ['Chaque carte de Feu qui compte : 1 chance sur 2 de ×1,5 multi.', 'Each Fire card scored: 1 in 2 chance of ×1.5 mult.'], card: (x, c) => x.suit(c, 'f') && x.commit && R(x.run) < .5 ? {xm: 1.5} : null},
    astrologue: {r: 'u', p: 6, n: ['Astrologue', 'Astrologer'], d: () => ['1 chance sur 4 de monter d’un niveau la main jouée.', '1 in 4 chance to level up the played hand.'], play: (run, res) => { if (R(run) < .25) { run.hl[res.type].lv++; res.lvup = res.type; } }},
    cambrioleur: {r: 'u', p: 6, n: ['Pillard', 'Raider'], d: () => ['+3 Frappes à chaque combat, mais aucune Défausse.', '+3 Strikes every fight, but no Discards.'], fstart: (run, f) => { f.hands += 3; f.discards = 0; f.disc0 = 0; }},
    troubadour: {r: 'u', p: 6, n: ['Ménestrel', 'Minstrel'], d: () => ['+2 cartes en main, −1 Frappe.', '+2 cards in hand, −1 Strike.'], size: 2, hand: -1},
    tricheur: {r: 'u', p: 7, n: ['Habitué', 'Regular'], d: () => ['×3 multi si cette sorte de main a déjà été jouée pendant ce combat.', '×3 mult if this hand type was already played this fight.'], end: x => x.f.used.includes(x.type) ? {xm: 3} : null},
    tableau: {r: 'u', p: 7, n: ['Nuit noire', 'Pitch dark'], d: () => ['×3 multi si toutes les cartes gardées en main sont de Givre ou d’Ombre.', '×3 mult if every card held in hand is Frost or Shadow.'], end: x => x.held.every(c => x.suit(c, 'g') || x.suit(c, 'o')) ? {xm: 3} : null},
    bouquet: {r: 'u', p: 7, n: ['Rose des vents', 'Compass rose'], d: () => ['×3 multi si les cartes qui comptent ont les 4 éléments.', '×3 mult if the scored cards include all 4 elements.'], end: x => SK.every(s => x.scoring.some(c => x.suit(c, s))) ? {xm: 3} : null},
    double_vue: {need: 'g', r: 'u', p: 7, n: ['Dualité', 'Duality'], d: () => ['×2 multi si une carte de Givre et une carte d’un autre élément comptent.', '×2 mult if a Frost card and a card of another element both score.'], end: x => x.scoring.some(c => x.suit(c, 'g')) && x.scoring.some(c => !stone(c) && c.s !== 'g') ? {xm: 2} : null},
    elixir: {tag: run => ['', Math.max(0, 10 - cnt(run, 'elixir'))], r: 'u', p: 6, n: ['Élixir', 'Elixir'], d: run => [`Toutes les cartes qui comptent comptent deux fois, pour encore ${10 - cnt(run, 'elixir')} mains.`, `All scored cards score twice, for ${10 - cnt(run, 'elixir')} more hands.`], re: () => 1, play: (run, res) => { add(run, 'elixir', 1); if (cnt(run, 'elixir') >= 10) res.gone.push('elixir'); }},
    vampire: {tag: run => ['×', r2(1 + .1 * cnt(run, 'vampire'))], r: 'u', p: 7, n: ['Strige', 'Strix'], d: run => [`×0,1 multi de plus par carte améliorée qui compte, qui perd son amélioration (×${r2(1 + .1 * cnt(run, 'vampire'))}).`, `Gains ×0.1 mult per enhanced card scored, which loses its enhancement (×${r2(1 + .1 * cnt(run, 'vampire'))}).`], card: (x, c) => { if (x.commit && c.en && !stone(c)) { add(x.run, 'vampire', 1); x.post.push(() => { delete c.en; }); } return null; }, end: x => cnt(x.run, 'vampire') ? {xm: r2(1 + .1 * cnt(x.run, 'vampire'))} : null},
    midas: {need: 'face', r: 'u', p: 7, n: ['Alchimie', 'Alchemy'], d: () => ['Les figures qui comptent deviennent des cartes d’Or.', 'Scored face cards become Gold cards.'], card: (x, c) => { if (x.commit && isFace(c)) x.post.push(() => { c.en = 'or'; }); return null; }},
    fusee: {tag: run => ['+', 1 + cnt(run, 'fusee')], r: 'u', p: 6, n: ['Comète', 'Comet'], d: run => [`+${1 + cnt(run, 'fusee')} Or à chaque combat gagné, +2 de plus à chaque Boss.`, `+${1 + cnt(run, 'fusee')} Gold per fight won, +2 more after each Boss.`], win: run => { const g = 1 + cnt(run, 'fusee'); run.gold += g; return g; }, boss: run => add(run, 'fusee', 2)},
    lune: {r: 'u', p: 6, n: ['Lune d’argent', 'Silver moon'], d: () => ['Intérêts en plus : +1 Or par 5 Or que tu as à la fin d’un combat.', 'Extra interest: +1 Gold per 5 Gold you have at the end of a fight.'], win: run => { const g = Math.min(10, Math.floor(Math.max(0, run.gold) / 5)); run.gold += g; return g; }},
    chat: {tag: run => ['×', r2(1 + .25 * cnt(run, 'chat'))], r: 'u', p: 6, n: ['Trèfle', 'Clover'], d: run => [`×0,25 multi de plus à chaque fois qu’une carte Chance gagne (×${r2(1 + .25 * cnt(run, 'chat'))}).`, `Gains ×0.25 mult each time a Lucky card triggers (×${r2(1 + .25 * cnt(run, 'chat'))}).`], end: x => cnt(x.run, 'chat') ? {xm: r2(1 + .25 * cnt(x.run, 'chat'))} : null},
    os: {r: 'u', p: 5, n: ['Os du héros', 'Hero’s bone'], d: () => ['Si un coup devait te tuer, tu survis avec 10 PV. L’Os se brise.', 'If a blow would kill you, you survive with 10 HP. The Bone breaks.']},
    /* --- Le duel (12.217.0) : PV du héros, attaques de l'ennemi, Résonances --- */
    sangsue: {r: 'c', p: 5, n: ['Sangsue', 'Leech'], d: () => ['Te soigne de 2 PV à chaque Frappe.', 'Heals you for 2 HP on every Strike.'], play: (run, res) => { res.heal = (res.heal || 0) + heal(run, 2); }},
    souffle: {r: 'c', p: 5, n: ['Second souffle', 'Second wind'], d: () => ['Te soigne de 8 PV après chaque combat gagné.', 'Heals you for 8 HP after each fight won.'], win: (run, f, out) => { out.heal = (out.heal || 0) + heal(run, 8); return 0; }},
    rancune: {r: 'c', p: 5, n: ['Rancune', 'Grudge'], d: () => ['+8 multi pour chaque attaque encaissée pendant ce combat.', '+8 mult for each attack you took this fight.'], end: x => x.f.hits ? {mu: 8 * x.f.hits} : null},
    egide: {r: 'u', p: 6, n: ['Égide', 'Aegis'], d: () => ['Les attaques ennemies te font 25 % de dégâts en moins.', 'Enemy attacks deal 25% less damage to you.'], hurt: d => d * .75},
    epines: {r: 'u', p: 6, n: ['Épines', 'Thorns'], d: () => ['Quand l’ennemi t’attaque, il perd 8 % de sa vie.', 'When the enemy attacks you, it loses 8% of its health.'], struck: (run, f, step) => { const v = Math.round(f.foe.max * .08); f.foe.hp = Math.max(0, f.foe.hp - v); step.thorns = (step.thorns || 0) + v; }},
    brasier: {r: 'u', p: 6, n: ['Brasier', 'Inferno'], d: () => ['Ta Brûlure fait le double de dégâts.', 'Your Burn deals double damage.']},
    catalyseur: {r: 'u', p: 7, n: ['Catalyseur', 'Catalyst'], d: () => ['×1,5 multi quand une Résonance se déclenche.', '×1.5 mult when a Resonance triggers.'], end: x => x.reso && !x.reso.immune ? {xm: 1.5} : null},
    prisme: {r: 'r', p: 8, n: ['Prisme', 'Prism'], d: () => ['Tes Résonances se déclenchent dès 2 cartes et comptent une carte de plus.', 'Your Resonances trigger from 2 cards and count one more card.']},
    berserker: {tag: run => ['×', r2(1 + .02 * Math.max(0, (run.hpMax | 0) - (run.hp | 0)))], r: 'r', p: 8, n: ['Berserker', 'Berserker'], d: run => [`×0,02 multi de plus par PV qui te manque (×${r2(1 + .02 * Math.max(0, (run.hpMax | 0) - (run.hp | 0)))}).`, `Gains ×0.02 mult per HP you are missing (×${r2(1 + .02 * Math.max(0, (run.hpMax | 0) - (run.hp | 0)))}).`], end: x => { const m = Math.max(0, x.run.hpMax - x.run.hp); return m ? {xm: r2(1 + .02 * m)} : null; }},
    cascadeur: {r: 'r', p: 8, n: ['Haltérophile', 'Weightlifter'], d: () => ['+250 points, −2 cartes en main.', '+250 chips, −2 cards in hand.'], end: () => ({ch: 250}), size: -2},
    miroir: {r: 'r', p: 10, n: ['Miroir', 'Mirror'], d: () => ['Copie l’effet de la Rune à sa droite.', 'Copies the Rune to its right.']},
    cerveau: {r: 'r', p: 10, n: ['Grand esprit', 'Great spirit'], d: () => ['Copie l’effet de la Rune la plus à gauche.', 'Copies the leftmost Rune.']},
    /* --- Rares : × multi --- */
    duo: {r: 'r', p: 8, n: ['Le Couple', 'The Couple'], d: () => ['×2 multi si la main contient une Paire.', '×2 mult if the hand contains a Pair.'], end: HASR('paire', {xm: 2})},
    trinite: {r: 'r', p: 8, n: ['Le Triskèle', 'The Triskelion'], d: () => ['×3 multi si la main contient un Brelan.', '×3 mult if the hand contains Three of a kind.'], end: HASR('brelan', {xm: 3})},
    famille: {r: 'r', p: 8, n: ['Le Clan', 'The Clan'], d: () => ['×4 multi si la main contient un Carré.', '×4 mult if the hand contains Four of a kind.'], end: HASR('carre', {xm: 4})},
    ordre: {r: 'r', p: 8, n: ['La Procession', 'The Procession'], d: () => ['×3 multi si la main contient une Suite.', '×3 mult if the hand contains a Straight.'], end: HASR('suite', {xm: 3})},
    tribu: {r: 'r', p: 8, n: ['La Horde', 'The Horde'], d: () => ['×2 multi si la main contient une Couleur.', '×2 mult if the hand contains a Flush.'], end: HASR('couleur', {xm: 2})},
    hydre: {tag: run => ['×', r2(1 + .25 * cnt(run, 'hydre'))], r: 'r', p: 9, n: ['Hydre', 'Hydra'], d: run => [`×0,25 multi de plus pour chaque carte ajoutée au paquet (×${r2(1 + .25 * cnt(run, 'hydre'))}).`, `Gains ×0.25 mult for each card added to your deck (×${r2(1 + .25 * cnt(run, 'hydre'))}).`], end: x => cnt(x.run, 'hydre') ? {xm: r2(1 + .25 * cnt(x.run, 'hydre'))} : null},
    phenix: {tag: run => ['×', r2(1 + .1 * cnt(run, 'phenix'))], r: 'r', p: 9, n: ['Phénix', 'Phoenix'], d: run => [`×0,1 multi de plus à chaque carte brisée ou détruite (×${r2(1 + .1 * cnt(run, 'phenix'))}).`, `Gains ×0.1 mult each time a card is shattered or destroyed (×${r2(1 + .1 * cnt(run, 'phenix'))}).`], end: x => cnt(x.run, 'phenix') ? {xm: r2(1 + .1 * cnt(x.run, 'phenix'))} : null},
    rois: {need: 'face', r: 'r', p: 9, n: ['Le Trône', 'The Throne'], d: () => ['Chaque Roi ou Dame qui compte : ×2 multi.', 'Each King or Queen scored: ×2 mult.'], card: (x, c) => !stone(c) && (c.r === 12 || c.r === 13) ? {xm: 2} : null},
    sang: {tag: run => ['×', r2(1 + .5 * cnt(run, 'sang'))], r: 'r', p: 9, n: ['Soif de sang', 'Bloodthirst'], d: run => [`×0,5 multi de plus à chaque Boss vaincu (×${r2(1 + .5 * cnt(run, 'sang'))}).`, `Gains ×0.5 mult for each Boss slain (×${r2(1 + .5 * cnt(run, 'sang'))}).`], boss: run => add(run, 'sang', 1), end: x => cnt(x.run, 'sang') ? {xm: r2(1 + .5 * cnt(x.run, 'sang'))} : null},
    fruitor: {r: 'r', p: 9, n: ['Fruit d’or', 'Golden fruit'], d: () => ['×3 multi. 1 chance sur 40 de pourrir à chaque combat gagné.', '×3 mult. 1 in 40 chance to rot after each fight won.'], end: () => ({xm: 3}), win: (run, f, out) => { if (R(run) < 1 / 40) out.gone.push('fruitor'); return 0; }},
    /* --- Légendaires (Paquets de Runes seulement, rarement) --- */
    eclipse: {r: 'l', p: 15, n: ['Éclipse', 'Eclipse'], d: () => ['Chaque carte qui compte : ×1,5 multi.', 'Each scored card: ×1.5 mult.'], card: () => ({xm: 1.5})},
    ouroboros: {r: 'l', p: 15, n: ['Ouroboros', 'Ouroboros'], d: () => ['Toutes les cartes qui comptent comptent deux fois.', 'All scored cards score twice.'], re: () => 1},
    titan: {tag: run => ['×', Math.max(1, run.ante | 0)], r: 'l', p: 15, n: ['Titan du Puits', 'Well Titan'], d: run => [`×1 multi de plus par Profondeur atteinte (×${run.ante}).`, `×1 mult per Depth reached (×${run.ante}).`], end: x => x.run.ante > 1 ? {xm: x.run.ante} : null}
  };
  const RAR = {c: {n: ['Commune', 'Common'], w: 70, col: '#a1a1aa'}, u: {n: ['Peu commune', 'Uncommon'], w: 25, col: '#4ade80'}, r: {n: ['Rare', 'Rare'], w: 5, col: '#f87171'}, l: {n: ['Légendaire', 'Legendary'], w: 0, col: '#c084fc'}};
  /* Runes actives de gauche à droite (le Miroir copie sa voisine de droite, le Grand esprit la plus à gauche ; le Voleur du Boss coupe la plus à droite) */
  function active(run, f) {
    let L = run.runes.slice(); if (f && f.mod === 'voleur' && L.length) L = L.slice(0, -1);
    const copy = (id, i) => id === 'miroir' ? L[i + 1] : id === 'cerveau' ? L[0] : id;
    return L.map((id, i) => { const c = copy(id, i); return c && c !== 'miroir' && c !== 'cerveau' ? {id: c, at: i} : null; }).filter(Boolean);
  }
  const flags = (run, f) => { const o = {}; active(run, f).forEach(a => { const F = RUNES[a.id].flag; if (F) o[F] = true; }); return o; };
  /* Les Runes qui agissent hors du calcul (soin, Or de fin de combat, attaque encaissée, compteurs) : toutes, sauf la plus à droite contre le Voleur. Elle ne fait vraiment plus rien, comme le dit sa règle. */
  const live = (run, f) => f && f.mod === 'voleur' ? run.runes.slice(0, -1) : run.runes.slice();
  /* Pourquoi une Rune ne fait rien en ce moment, pour que l'écran le dise : 'voleur' (la plus à droite, coupée par ce Boss), 'deb' (la règle du Boss neutralise les cartes dont elle a besoin : need = un élément ou 'face'), 'copy' (Miroir ou Grand esprit sans Rune à copier). Rend {id: raison}. */
  function runeOff(run, f) {
    const o = {}, L = run.runes, live = !!(f && !f.over), cut = live && f.mod === 'voleur' ? L.length - 1 : -1;
    const sm = smOf(live ? flags(run, f) : {}), deb = live && f.mod ? MODS[f.mod].deb : null;
    L.forEach((id, i) => {
      if (i === cut) { o[id] = 'voleur'; return; }
      const cp = id === 'miroir' || id === 'cerveau', c = id === 'miroir' ? L[i + 1] : id === 'cerveau' ? L[0] : id;
      if (cp && (!c || c === 'miroir' || c === 'cerveau' || (id === 'miroir' && i + 1 === cut))) { o[id] = 'copy'; return; }
      const need = (RUNES[c] || {}).need; if (!need || !live) return;
      if (need === 'face' ? f.mod === 'masque' : !!deb && sm(need) === sm(deb)) o[id] = 'deb';
    });
    return o;
  }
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
    rabais2: {n: ['Grande braderie', 'Bargain hall'], d: ['Tout coûte 50 % de moins.', 'Everything costs 50% less.'], req: 'rabais'},
    relance: {n: ['Relance futée', 'Smart reroll'], d: ['Relancer la boutique coûte 2 Or de moins.', 'Rerolling the shop costs 2 Gold less.']},
    relance2: {n: ['Relance de maître', 'Master reroll'], d: ['Relancer coûte encore 2 Or de moins.', 'Rerolling costs 2 more Gold less.'], req: 'relance'},
    vitrine: {n: ['Grande vitrine', 'Big window'], d: ['+1 offre dans la boutique.', '+1 offer in the shop.']},
    vitrine2: {n: ['Galerie', 'Gallery'], d: ['+1 offre de plus dans la boutique.', '+1 more offer in the shop.'], req: 'vitrine'},
    interet: {n: ['Coffre-fort', 'Vault'], d: ['Intérêts jusqu’à 10 Or.', 'Interest up to 10 Gold.']},
    interet2: {n: ['Banque runique', 'Runic bank'], d: ['Intérêts jusqu’à 20 Or.', 'Interest up to 20 Gold.'], req: 'interet'},
    grim: {n: ['Bibliothèque', 'Library'], d: ['Les Grimoires sont deux fois plus fréquents dans la boutique.', 'Grimoires show up twice as often in the shop.']},
    grim2: {n: ['Tour des astres', 'Star tower'], d: ['Chaque Grimoire gardé dans tes places : ×1,5 multi pour sa main.', 'Each Grimoire kept in your slots: ×1.5 mult for its hand.'], req: 'grim'},
    parch: {n: ['Scriptorium', 'Scriptorium'], d: ['Les Parchemins sont deux fois plus fréquents dans la boutique.', 'Scrolls show up twice as often in the shop.']},
    rare: {n: ['Chasseur de reliques', 'Relic hunter'], d: ['Les Runes Peu communes et Rares sont deux fois plus fréquentes.', 'Uncommon and Rare Runes are twice as common.']},
    coeur: {n: ['Cœur de fer', 'Iron heart'], d: ['+25 PV max, et te soigne de 25 PV.', '+25 max HP, and heals you for 25 HP.']},
    cuirasse: {n: ['Cuirasse', 'Cuirass'], d: ['Les attaques ennemies te font 15 % de dégâts en moins.', 'Enemy attacks deal 15% less damage to you.']}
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
    astres: {n: ['Paquet des Astres', 'Star deck'], d: ['Commence avec les Bons Bibliothèque et Tour des astres, −1 place de consommable.', 'Starts with the Library and Star tower vouchers, −1 consumable slot.'], un: {t: 'level', v: 5}},
    damier: {n: ['Paquet du Solstice', 'Solstice deck'], d: ['Seulement du Feu et du Givre (26 cartes de chaque) ; la Résonance vaut moitié moins.', 'Only Fire and Frost (26 cards of each); Resonance is worth half as much.'], un: {t: 'gym', v: 30}},
    depouille: {n: ['Paquet Dépouillé', 'Stripped deck'], d: ['Pas de figures : 40 cartes seulement.', 'No face cards: only 40 cards.'], un: {t: 'wins', v: 2}},
    peintre: {n: ['Paquet du Cartographe', 'Cartographer deck'], d: ['+2 cartes en main, −1 place de Rune.', '+2 cards in hand, −1 Rune slot.'], un: {t: 'gym', v: 60}},
    colosse: {n: ['Paquet du Colosse', 'Colossus deck'], d: ['Paire, Brelan et Carré commencent au niveau 3.', 'Pair, Three of a kind and Four of a kind start at level 3.'], un: {t: 'gym', v: 100}}
  };
  const STAKES = [
    {n: ['Pierre', 'Stone'], d: ['La mise de base.', 'The base stake.']},
    {n: ['Bronze', 'Bronze'], d: ['Le petit ennemi ne paie pas d’Or.', 'The small foe pays no Gold.']},
    {n: ['Argent', 'Silver'], d: ['La vie des ennemis monte plus vite.', 'Enemy health grows faster.']},
    {n: ['Or', 'Gold'], d: ['−1 Défausse à chaque combat.', '−1 Discard every fight.']},
    {n: ['Rubis', 'Ruby'], d: ['25 PV max de moins.', '25 fewer max HP.']},
    {n: ['Runique', 'Runic'], d: ['Les ennemis ont 25 % de vie en plus.', 'Enemies have 25% more health.']}
  ];
  /* Ce qui est débloqué : progression gardée par l'écran (meta = {ante, wins, lvl, gym, decksWon}) */
  const unlocked = (k, m = {}) => { const u = DECKS[k] && DECKS[k].un; if (!u) return false; return u.t === 'free' || (u.t === 'gym' && (m.gym | 0) >= u.v) || (u.t === 'ante' && (m.ante | 0) >= u.v) || (u.t === 'win' && (m.wins | 0) >= u.v) || (u.t === 'wins' && (m.decksWon | 0) >= u.v) || (u.t === 'level' && (m.lvl | 0) >= u.v); };

  /* ---------- Consommables : Grimoires (monter une main) et Parchemins (changer des cartes) ---------- */
  const GRIM = Object.fromEntries(HK.map(k => ['g_' + k, {kind: 'grim', p: 3, hand: k, n: [`Grimoire : ${HN(k)[0]}`, `Grimoire: ${HN(k)[1]}`], d: () => [`Monte la main « ${HN(k)[0]} » d’un niveau (+${HANDS[k].up[0]} points, +${HANDS[k].up[1]} multi).`, `Levels up “${HN(k)[1]}” (+${HANDS[k].up[0]} chips, +${HANDS[k].up[1]} mult).`]}]));
  const ENHP = (k, max) => ({kind: 'parch', p: 3, sel: [1, max], n: [`Parchemin : ${ENH[k].n[0]}`, `Scroll: ${ENH[k].n[1]}`], d: () => [`${max > 1 ? `Jusqu’à ${max} cartes choisies deviennent` : 'Une carte choisie devient'} « ${ENH[k].n[0]} » : ${ENH[k].d[0]}`, `${max > 1 ? `Up to ${max} selected cards become` : 'One selected card becomes'} “${ENH[k].n[1]}”: ${ENH[k].d[1]}`], go: (run, cs) => cs.forEach(c => { c.en = k; })});
  const SUITP = s => ({kind: 'parch', p: 3, sel: [1, 3], n: [`Parchemin : ${SUITS[s].n[0]}`, `Scroll: ${SUITS[s].n[1]}`], d: () => [`Jusqu’à 3 cartes choisies deviennent des cartes ${s === 'o' ? 'd’' : 'de '}${SUITS[s].n[0]}.`, `Up to 3 selected cards become ${SUITS[s].n[1]} cards.`], go: (run, cs) => cs.forEach(c => { c.s = s; })});
  const PARCH = {
    p_bonus: ENHP('bonus', 2), p_mult: ENHP('mult', 2), p_verre: ENHP('verre', 1), p_acier: ENHP('acier', 1), p_or: ENHP('or', 1), p_pierre: ENHP('pierre', 1), p_chance: ENHP('chance', 2),
    p_f: SUITP('f'), p_g: SUITP('g'), p_e: SUITP('e'), p_o: SUITP('o'),
    p_force: {kind: 'parch', p: 3, sel: [1, 2], n: ['Parchemin : Force', 'Scroll: Strength'], d: () => ['Jusqu’à 2 cartes choisies montent d’une valeur (le Roi devient As).', 'Up to 2 selected cards go up one rank (King becomes Ace).'], go: (run, cs) => cs.forEach(c => { c.r = c.r >= 14 ? 2 : c.r + 1; })},
    p_mort: {kind: 'parch', p: 3, sel: [2, 2], n: ['Parchemin : Reflet', 'Scroll: Reflection'], d: () => ['Choisis 2 cartes : celle de gauche devient une copie de celle de droite (glisse-les pour changer l’ordre).', 'Pick 2 cards: the left one becomes a copy of the right one (drag them to change the order).'], go: (run, cs) => { const [a, b] = cs; ['r', 's', 'en', 'ed', 'sc', 'pc'].forEach(k => { if (b[k] === undefined) delete a[k]; else a[k] = b[k]; }); }},
    p_pendu: {kind: 'parch', p: 3, sel: [1, 2], n: ['Parchemin : Bûcher', 'Scroll: Pyre'], d: () => ['Détruit jusqu’à 2 cartes choisies (paquet plus petit, mains plus faciles).', 'Destroys up to 2 selected cards (smaller deck, easier hands).'], go: (run, cs) => destroy(run, cs)},
    p_sceau: {kind: 'parch', p: 4, sel: [1, 1], n: ['Parchemin : Sceau rouge', 'Scroll: Red seal'], d: () => ['Une carte choisie reçoit un Sceau rouge : elle compte deux fois.', 'One selected card gets a Red seal: it scores twice.'], go: (run, cs) => cs.forEach(c => { c.sc = 'rouge'; })},
    p_ermite: {kind: 'parch', p: 3, sel: [0, 0], n: ['Parchemin : Ermite', 'Scroll: Hermit'], d: () => ['Double ton Or (20 de plus au maximum).', 'Doubles your Gold (20 more at most).'], go: run => { run.gold += Math.min(20, Math.max(0, run.gold)); }},
    p_jugement: {kind: 'parch', p: 3, sel: [0, 0], n: ['Parchemin : Jugement', 'Scroll: Judgment'], d: () => ['Crée une Rune au hasard (s’il te reste une place).', 'Creates a random Rune (if you have a free slot).'], ok: run => run.runes.length < slots(run), go: run => { const id = rollRune(run, null, shopRunes(run)); if (id) gain(run, id); }},
    p_etoile: {kind: 'parch', p: 3, sel: [0, 0], n: ['Parchemin : Étoile', 'Scroll: Star'], d: () => ['Crée 2 Grimoires au hasard (s’il te reste de la place).', 'Creates 2 random Grimoires (if you have room).'], go: run => { for (let k = 0; k < 2 && run.cons.length < consSlots(run); k++) run.cons.push('g_' + pick(run, HK.slice(0, 8))); }}
  };
  const CONS = {...GRIM, ...PARCH};
  /* ---------- Cartes d'arme (essai, 12.234.0) ----------
     L'arme portée devient une carte du paquet, rangée à part dans run.arms ({id, w, p}) : elle se pioche comme les autres,
     ne se joue pas seule, se pose sur une carte de la main (armPlace) et agit dans la Frappe où cette carte est jouée.
     p = puissance 0 à 6 (rareté et niveau de l'arme), n = nombre d'armes de ce type dans la Frappe. */
  const ARMORCAP = 60;
  const ARMS = {
    spear: {n: ['Lance', 'Spear'], ic: 'swords', sc: (p, n) => ({mu: 2 + 2 * p + n}),
      d: p => [`+${2 + 2 * p} multi, et +1 par Lance jouée.`, `+${2 + 2 * p} mult, and +1 per Spear played.`]},
    heavy: {n: ['Arme lourde', 'Heavy weapon'], ic: 'swords', sc: (p, n) => ({ch: (25 + 10 * p) * n}),
      d: p => [`+${25 + 10 * p} points par Arme lourde jouée. Brise la Carapace.`, `+${25 + 10 * p} chips per Heavy weapon played. Breaks the Carapace.`]},
    daggers: {n: ['Dagues', 'Daggers'], ic: 'swords', sc: p => ({mu: 3 + 2 * p}),
      d: p => [`Pioche 2 cartes. +${3 + 2 * p} multi. Frappe gratuite.`, `Draw 2 cards. +${3 + 2 * p} mult. Free Strike.`]},
    bow: {n: ['Arc', 'Bow'], ic: 'swords', pc: p => 3 + .5 * p,
      d: p => [`L’ennemi perd ${String(3 + .5 * p).replace('.', ',')} % de sa vie par Arc joué.`, `The enemy loses ${3 + .5 * p}% of its health per Bow played.`]},
    staff: {n: ['Bâton', 'Staff'], ic: 'swords', pc: p => 15 + 5 * p,
      d: p => [`+1 carte pour ta Résonance, effet +${15 + 5 * p} %.`, `+1 card for your Resonance, effect +${15 + 5 * p}%.`]},
    shield: {n: ['Épée et bouclier', 'Sword and shield'], ic: 'shield', pc: p => 1 + .25 * p,
      d: p => ['Riposte : son prochain coup est bloqué et renvoyé.', 'Riposte: its next hit is blocked and sent back.']}
  };
  /* L'armure (12.238.0, idée validée par le propriétaire) : le miroir de l'arme. Elle se pose sur une carte que l'on GARDE :
     tant que cette carte reste dans la main, chaque coup de l'ennemi est réduit ; jouée ou défaussée, l'armure est perdue pour le combat. */
  ARMS.armor = {n: ['Armure', 'Armor'], ic: 'shield', keep: 1, pc: p => 15 + 3 * p,
    d: p => [`Coups de l’ennemi −${15 + 3 * p} % tant que sa carte reste en main.`, `Enemy hits −${15 + 3 * p}% while its card stays in your hand.`]};
  const ARMCAP = 3, RIPK = .4;
  const armorPct = f => { let v = 0; if (f && f.arm) Object.keys(f.arm).forEach(k => { if (f.hand.includes(+k)) f.arm[k].forEach(a => { if (a.w === 'armor') v += ARMS.armor.pc(a.p); }); }); return Math.min(ARMORCAP, v); };
  const armOf = (run, id) => (run.arms || []).find(a => a.id === id) || null;
  const armsOn = (f, cid) => (f && f.arm && f.arm[cid]) || [];
  const armsIn = (f, ids) => { const o = {}; ids.forEach(i => armsOn(f, i).forEach(a => { const g = o[a.w] = o[a.w] || {n: 0, ps: [], on: []}; g.n++; g.ps.push(a.p); g.on.push(i); })); return o; };
  /* 12.258.0, choix du propriétaire : chaque sorte de Gemme sertie dans l'arme fait copier une chose. La carte qui porte l'arme prend,
     le temps de la Frappe, ce que porte la carte jouée juste à sa droite : saignement → sceau, brûlure → élément, vampirisme → matériau, critique → édition.
     Elle ne perd jamais ce qu'elle a : rien à copier, rien ne change. */
  const GEMS = {bleed: {f: 'sc', n: ['son sceau', 'its seal']}, burn: {f: 's', n: ['son élément', 'its element']}, vamp: {f: 'en', n: ['son matériau', 'its material']}, crit: {f: 'ed', n: ['son édition', 'its edition']}};
  const gemsOf = g => Array.isArray(g) ? g.filter((k, i) => GEMS[k] && g.indexOf(k) === i).slice(0, 4) : [];
  /* Pose les copies sur les cartes choisies et rend la fonction qui les retire (une valeur changée entre-temps par une Rune est gardée). */
  function gemOn(run, f, ids = f.sel, M = ixOf(run)) {
    const cs = f.hand.filter(i => ids.includes(i)).map(i => M.get(i)).filter(Boolean), snap = cs.map(c => ({s: c.s, en: c.en, ed: c.ed, sc: c.sc})), undo = [];
    cs.forEach((c, i) => { const nb = snap[i + 1]; if (!nb) return;
      const ks = []; armsOn(f, c.id).forEach(a => gemsOf(a.g).forEach(k => { if (!ks.includes(k)) ks.push(k); }));
      ks.forEach(k => { const fl = GEMS[k].f, v = nb[fl]; if (v == null || v === c[fl] || (fl === 's' && (nb.en === 'pierre' || c.en === 'pierre'))) return; undo.push([c, fl, c[fl], v]); c[fl] = v; }); });
    return () => undo.reverse().forEach(([c, fl, o, v]) => { if (c[fl] !== v) return; if (o === undefined) delete c[fl]; else c[fl] = o; });
  }
  /* Ce que les Gemmes changent pour ce choix : [{id, f, v}] (pour l'écran). */
  function gemPeek(run, f, ids = f.sel) { const M = ixOf(run), before = new Map(f.hand.map(i => [i, {...(M.get(i) || {})}])), off = gemOn(run, f, ids, M), out = [];
    f.hand.forEach(i => { const c = M.get(i), b = before.get(i); if (c) ['sc', 's', 'en', 'ed'].forEach(k => { if (c[k] !== b[k]) out.push({id: i, f: k, v: c[k]}); }); }); off(); return out; }
  /* 12.261.0, choix du propriétaire : les malédictions restent. Une arme ou une armure Maudite donne +2 de puissance à sa carte (côté écran)
     contre un vrai malus pendant toute la descente ; la purification du Sanctuaire retire les deux. run.curse = clés, 2 au plus. */
  const CURSES = {
    chaines: {n: ['Chaînes du destin', 'Chains of fate'], d: ['1 carte de moins dans ta main.', '1 fewer card in your hand.']},
    ombre: {n: ['Pacte d’ombre', 'Shadow pact'], d: ['La première carte qui compte à chaque Frappe vaut la moitié de ses points.', 'The first card scored in each Strike is worth half its chips.']},
    sang: {n: ['Soif de sang', 'Bloodthirst'], d: ['15 % de PV max en moins.', '15% less max HP.']},
    fureur: {n: ['Fureur aveugle', 'Blind fury'], d: ['1 Défausse de moins par combat.', '1 fewer Discard per fight.']},
    fievre: {n: ['Fièvre noire', 'Black fever'], d: ['Tu perds 4 % de tes PV max au début de chaque combat.', 'You lose 4% of your max HP at the start of each fight.']},
    hemo: {n: ['Hémorragie', 'Hemorrhage'], d: ['Les ennemis frappent 10 % plus fort.', 'Enemies hit 10% harder.']},
    avarice: {n: ['Avarice', 'Greed'], d: ['3 Or de moins à chaque combat gagné.', '3 less Gold for each fight won.']}
  };
  /* 12.263.0, choix du propriétaire : la Charge (poids de l'arme, de l'armure et de l'anneau portés contre la capacité, Force et Endurance)
     donne un malus de run. Léger et Équilibré : rien. Lourd (h) : 1 Défausse de moins. Surchargé (o) : 1 Défausse et 1 carte en main de moins. */
  const LOADS = {h: {n: ['Lourd', 'Heavy'], d: ['1 Défausse de moins par combat.', '1 fewer Discard per fight.']}, o: {n: ['Surchargé', 'Overloaded'], d: ['1 Défausse de moins par combat et 1 carte de moins dans ta main.', '1 fewer Discard per fight and 1 fewer card in your hand.']}};
  /* 12.265.0, choix du propriétaire : six potions, une seule emportée par run (run.potion). « soin » est bue par l'écran (potionSip). */
  const POTIONS = {
    soin: {n: ['Potion de soin', 'Healing potion'], d: ['Bue automatiquement après le premier combat fini sous la moitié de tes PV : rend la moitié de tes PV max. Si elle ne sert pas, elle revient dans ton Coffre.', 'Drunk automatically after the first fight you finish below half HP: restores half your max HP. If unused, it returns to your Chest.']},
    souffle: {n: ['Potion de second souffle', 'Second wind potion'], d: ['1 Défausse de plus par combat, pendant toute la descente.', '1 more Discard per fight, for the whole run.']},
    main: {n: ['Potion de main large', 'Wide hand potion'], d: ['1 carte de plus dans ta main pendant le premier combat de chaque Profondeur.', '1 more card in your hand during the first fight of each Depth.']},
    fureur: {n: ['Potion de fureur', 'Fury potion'], d: ['Ta première Frappe de chaque combat fait le double de dégâts.', 'Your first Strike of each fight deals double damage.']},
    fortune: {n: ['Potion de fortune', 'Fortune potion'], d: ['3 Or de plus après chaque combat gagné.', '3 more Gold after each fight won.']},
    pure: {n: ['Potion de pureté', 'Purity potion'], d: ['Annule pour cette descente les malus de tes malédictions et de ta Charge.', 'Cancels the drawbacks of your curses and your Load for this run.']}
  };
  const cursesOf = c => Array.isArray(c) ? c.filter((k, i) => CURSES[k] && c.indexOf(k) === i).slice(0, 2) : [];
  const cursed = (run, k) => !!(run && Array.isArray(run.curse) && run.curse.includes(k));
  const armNew = (run, w, p, g) => { const a = {id: ++run.uid, w, p: Math.max(0, Math.min(11, p | 0))}; if (gemsOf(g).length) a.g = gemsOf(g);   /* 12.256.0 : jusqu'à 8 avec les Gemmes serties et l'anneau */ (run.arms = run.arms || []).push(a); return a; };
  /* Poser l'arme wid sur la carte cid : c'est définitif. La carte d'arme quitte la main et une carte est piochée à sa place (2 pour les Dagues). */
  function armPlace(run, f, wid, cid) {
    if (!f || f.over) return null; const a = armOf(run, wid);
    if (!a || wid === cid || !f.hand.includes(wid) || !f.hand.includes(cid) || !cardOf(run, cid)) return null;
    f.arm = f.arm || {}; (f.arm[cid] = f.arm[cid] || []).push({id: a.id, w: a.w, p: a.p, ...(a.g ? {g: a.g} : {})});
    f.hand = f.hand.filter(i => i !== wid); f.sel = f.sel.filter(i => i !== wid);
    const drew = []; let k = a.w === 'daggers' ? 2 : 1;
    while (k-- > 0 && f.pile.length && f.hand.length < f.size + ARMCAP) { const id = f.pile.shift(); f.hand.push(id); drew.push(id); }
    sortHand(run, f); return {ok: true, w: a.w, on: cid, drew};
  }
  /* Le Parchemin Reflet avec une carte d'arme : la même règle que pour les autres cartes (choix du propriétaire, 12.235.0),
     la carte de gauche (a) devient une copie de celle de droite (b). Arme à droite : une arme de plus. Arme à gauche : elle devient une carte normale.
     Rend {gone: carte ou arme remplacée, id: la nouvelle, arm: vrai si c'est une arme}. */
  function armCopy(run, a, b) {
    const A = armOf(run, a), B = armOf(run, b); if (!A && !B) return null;
    if (B) { if (A) run.arms = run.arms.filter(x => x.id !== a); else { if (!cardOf(run, a)) return null; run.deck = run.deck.filter(c => c.id !== a); } return {gone: a, id: armNew(run, B.w, B.p, B.g).id, arm: true}; }
    const src = cardOf(run, b); if (!src) return null;
    run.arms = run.arms.filter(x => x.id !== a); const c = {...src, id: ++run.uid}; run.deck.push(c); return {gone: a, id: c.id, arm: false};
  }
  function destroy(run, cs) { const ids = cs.map(c => c.id); run.deck = run.deck.filter(c => !ids.includes(c.id)); const f = run.fight; if (f) { f.hand = f.hand.filter(i => !ids.includes(i)); f.pile = f.pile.filter(i => !ids.includes(i)); f.sel = f.sel.filter(i => !ids.includes(i)); } if (run.runes.includes('phenix')) add(run, 'phenix', cs.length); }
  const gain = (run, id) => { if (run.runes.includes(id)) return; run.runes.push(id); run.seen = run.seen || []; if (!run.seen.includes(id)) run.seen.push(id); };
  const lose = (run, id) => { const i = run.runes.indexOf(id); if (i >= 0) run.runes.splice(i, 1); if (run.rv) delete run.rv[id]; };

  /* ---------- Tags : la récompense d'un combat sauté ---------- */
  const TAGS = {
    econ: {n: ['Insigne de trésor', 'Treasure tag'], d: ['Double ton Or (25 de plus au maximum).', 'Doubles your Gold (25 more at most).']},
    rare: {n: ['Insigne rare', 'Rare tag'], d: ['La prochaine boutique offre une Rune Rare gratuite.', 'The next shop offers a free Rare Rune.']},
    peu: {n: ['Insigne peu commun', 'Uncommon tag'], d: ['La prochaine boutique offre une Rune Peu commune gratuite.', 'The next shop offers a free Uncommon Rune.']},
    coupon: {n: ['Insigne d’aubaine', 'Bargain tag'], d: ['Les premières offres de la prochaine boutique sont gratuites.', 'The first offers in the next shop are free.']},
    relance: {n: ['Insigne de relance', 'Reroll tag'], d: ['Les relances de la prochaine boutique commencent à 0 Or.', 'Rerolls in the next shop start at 0 Gold.']},
    grim: {n: ['Insigne des grimoires', 'Grimoire tag'], d: ['Ouvre un Paquet de Grimoires gratuit.', 'Opens a free Grimoire pack.']},
    parch: {n: ['Insigne des parchemins', 'Scroll tag'], d: ['Ouvre un Paquet de Parchemins gratuit.', 'Opens a free Scroll pack.']},
    cartes: {n: ['Insigne des cartes', 'Card tag'], d: ['Ouvre un Paquet de cartes gratuit.', 'Opens a free Card pack.']},
    runes: {n: ['Insigne de Runes', 'Rune tag'], d: ['Ouvre un Paquet de Runes gratuit.', 'Opens a free Rune pack.']},
    orbital: {n: ['Insigne d’astre', 'Star tag'], d: ['+3 niveaux à une main au hasard.', '+3 levels to a random hand.']},
    jongle: {n: ['Insigne de poche', 'Pocket tag'], d: ['+3 cartes en main au prochain combat.', '+3 cards in hand next fight.']},
    adresse: {n: ['Insigne du vétéran', 'Veteran tag'], d: ['+1 Or par main jouée depuis le début de la descente.', '+1 Gold per hand played this run.']},
    invest: {n: ['Insigne d’épargne', 'Savings tag'], d: ['+25 Or après le prochain Boss vaincu.', '+25 Gold after the next Boss is slain.']},
    bossr: {n: ['Insigne du Boss', 'Boss tag'], d: ['Change la règle du Boss de cette Profondeur.', 'Changes this Depth’s Boss rule.']},
    bon: {n: ['Insigne de bon', 'Voucher tag'], d: ['Un Bon de plus dans la prochaine boutique.', 'One more Voucher in the next shop.']},
    double: {n: ['Insigne double', 'Double tag'], d: ['Copie le prochain insigne que tu prends.', 'Copies the next Tag you take.']},
    soin: {n: ['Insigne de soin', 'Healing tag'], d: ['Te soigne de 35 PV.', 'Heals you for 35 HP.']}
  };

  /* ---------- Ennemis et Boss ---------- */
  const MODS = {
    mur: {n: ['Le Bastion', 'The Bastion'], d: ['Il a deux fois plus de vie.', 'It has twice the health.']},
    mf: {n: ['L’Éteignoir', 'The Snuffer'], d: ['Les cartes de Feu ne comptent pas.', 'Fire cards don’t score.'], deb: 'f'},
    mg: {n: ['Le Dégel', 'The Thaw'], d: ['Les cartes de Givre ne comptent pas.', 'Frost cards don’t score.'], deb: 'g'},
    me: {n: ['La Terre', 'The Ground'], d: ['Les cartes de Foudre ne comptent pas.', 'Storm cards don’t score.'], deb: 'e'},
    mo: {n: ['L’Aube', 'The Dawn'], d: ['Les cartes d’Ombre ne comptent pas.', 'Shadow cards don’t score.'], deb: 'o'},
    fer: {n: ['Le Fer', 'The Iron'], d: ['Les points et le multi de base des mains sont divisés par deux.', 'Base chips and mult of hands are halved.']},
    oeil: {n: ['Le Veilleur', 'The Watcher'], d: ['Chaque sorte de main ne peut être jouée qu’une fois.', 'Each hand type can only be played once.']},
    bouche: {n: ['Le Bâillon', 'The Gag'], d: ['Une seule sorte de main pendant ce combat.', 'Only one hand type this fight.']},
    poids: {n: ['Le Poids', 'The Weight'], d: ['Une carte de moins en main.', 'One fewer card in hand.']},
    psyche: {n: ['Le Tyran', 'The Tyrant'], d: ['Tu dois jouer 5 cartes.', 'You must play 5 cards.']},
    crochet: {n: ['Le Charognard', 'The Scavenger'], d: ['Après chaque Frappe, 2 cartes de ta main sont défaussées au hasard.', 'After each Strike, 2 random cards in hand are discarded.']},
    voleur: {n: ['Le Voleur', 'The Thief'], d: ['Ta Rune la plus à droite est désactivée.', 'Your rightmost Rune is disabled.']},
    aiguille: {n: ['Le Bourreau', 'The Executioner'], d: ['Une seule Frappe, mais moitié moins de vie.', 'Only one Strike, but half the health.']},
    masque: {n: ['Le Sans-Visage', 'The Faceless'], d: ['Les figures ne comptent pas.', 'Face cards don’t score.']},
    plomb: {n: ['Le Plomb', 'The Lead'], d: ['La main jouée perd un niveau à chaque Frappe.', 'The played hand loses a level each Strike.']}
  };
  const BIOMES = [
    {k: 'catacombes', el: 'o', n: ['Catacombes', 'Catacombs'], mob: ['loup', 'araignee', 'spectre', 'rat', 'garde_os', 'nuee'], big: ['chevalier', 'hydre', 'alchimiste', 'fossoyeur'], boss: ['medusa', 'givrefer', 'devoreur', 'colosse']},
    {k: 'givre', el: 'g', n: ['Cavernes de givre', 'Frost caverns'], mob: ['revenant', 'stalker', 'harpie', 'esprit_glace', 'yeti'], big: ['sentinelle_glace', 'sorciere'], boss: ['blizzard', 'reine_givre']},
    {k: 'forge', el: 'f', n: ['Forge engloutie', 'Sunken forge'], mob: ['pyromancien', 'golem_laitier', 'diablotin', 'molosse', 'automate'], big: ['forgeron', 'chaines'], boss: ['ignis', 'titan_enclume']},
    {k: 'neant', el: 'e', n: ['Le Néant', 'The Void'], mob: ['eclat', 'acolyte', 'oeil', 'ombre', 'creux'], big: ['gardien_astral', 'oracle'], boss: ['leviathan', 'archonte']}
  ];
  const biome = ante => BIOMES[Math.floor((ante - 1) / 2) % BIOMES.length];
  /* Réglages : la vie des ennemis suit les mises de Balatro (×1 petit, ×1,5 gros, ×2 Boss) */
  /* Le duel : PV du héros, attaque de l'ennemi par Profondeur (× kindAtk), gros coup chargé × big, coup dans le dos (à bout de Frappes) × flee, Carapace = armor × sa vie max */
  const TUNE = {antes: 8, hp: [0, 300, 800, 2000, 5000, 11000, 20000, 35000, 50000], loop: 3, kindMul: [1, 1.5, 2], hands: 4, discards: 3, handSize: 8, gold0: 4, pay: [3, 4, 5], interest: 5, slots: 5, cons: 2, reroll: 5, shopN: 2, vouch: 10,
    life: 100, atk: [0, 4, 5, 6, 7, 9, 10, 12, 14], kindAtk: [1, 1.35, 1.75], big: 2.5, flee: 3, armor: .12, rage: 1.3, bossHeal: 25, rest: 15, fleeHp: [.5, .6, .8], hpX: 1.5};
  const hpOf = (ante, kind, stake = 0) => {
    const b = ante <= TUNE.antes ? TUNE.hp[ante] : TUNE.hp[TUNE.antes] * Math.pow(TUNE.loop, ante - TUNE.antes);
    return Math.round(b * TUNE.kindMul[kind] * (ante > 1 ? TUNE.hpX : 1) * (stake >= 2 ? 1 + .1 * (ante - 1) : 1) * (stake >= 5 ? 1.25 : 1));
  };
  const atkOf = (ante, kind) => Math.max(1, Math.round((ante <= TUNE.antes ? TUNE.atk[ante] : TUNE.atk[TUNE.antes] * Math.pow(1.2, ante - TUNE.antes)) * TUNE.kindAtk[kind]));
  /* Ce que fait l'ennemi, tour après tour (un plan tiré au départ du combat, qui tourne en boucle) */
  const PLANS = [
    [['atk', 'atk', 'guard'], ['atk', 'guard', 'atk'], ['guard', 'atk', 'atk']],
    [['atk', 'charge', 'big', 'guard'], ['charge', 'big', 'atk', 'guard'], ['guard', 'atk', 'charge', 'big']],
    [['atk', 'rage', 'charge', 'big', 'guard'], ['rage', 'atk', 'guard', 'charge', 'big'], ['charge', 'big', 'rage', 'atk', 'guard']]
  ];
  function heal(run, n) { const b = run.hp; run.hp = Math.min(run.hpMax, run.hp + Math.max(0, Math.round(n * (1 + ((run.hero && run.hero.hx) || 0))))); return run.hp - b; }

  /* ---------- Classes (la classe du héros dans l'appli) ---------- */
  const CLASSES = {
    g: {n: ['Guerrier', 'Warrior'], d: ['+1 Frappe à chaque combat, et 10 % de dégâts reçus en moins.', '+1 Strike every fight, and 10% less damage taken.']},
    r: {n: ['Rôdeur', 'Ranger'], d: ['+1 Défausse à chaque combat.', '+1 Discard every fight.']},
    m: {n: ['Moine', 'Monk'], d: ['+1 carte en main.', '+1 card in hand.']},
    s: {n: ['Soigneur', 'Healer'], d: ['+25 PV max, et +5 PV après chaque combat gagné.', '+25 max HP, and +5 HP after each fight won.']},
    gm: {n: ['Templier', 'Templar'], d: ['Commence avec la Rune Fureur.', 'Starts with the Fury Rune.']},
    gs: {n: ['Paladin', 'Paladin'], d: ['Commence avec 10 Or de plus.', 'Starts with 10 more Gold.']},
    gr: {n: ['Lame du Col', 'Pass Blade'], d: ['Paire et Brelan commencent un niveau plus haut.', 'Pair and Three of a kind start one level higher.']},
    mr: {n: ['Ombre', 'Shade'], d: ['+2 Or à chaque combat gagné.', '+2 Gold for each fight won.']},
    rs: {n: ['Druide', 'Druid'], d: ['+1 place de consommable.', '+1 consumable slot.']},
    ms: {n: ['Sage', 'Sage'], d: ['+1 place de Rune.', '+1 Rune slot.']}
  };
  /* Frappes, Défausses, cartes en main et places, tout compris (classe, paquet, bons, Runes, mise) */
  function stats(run, A = run.runes) {
    const d = run.deck0, c = run.cls, sum = k => A.reduce((s, id) => s + ((RUNES[id] || {})[k] || 0), 0);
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
  /* forme = PV max offerts par les séances de la semaine (calculés par l'écran, 15 au plus) */
  /* Leviers des talents de classe (raid-talents.js) et leur borne : absents de run.hero quand ils valent 0 */
  const HX = {mu: 3, wh: 10, hx: .5, f1: .3, ex: .3, ry: .1, burn: .15, pierce: 1, d0: 1, d2: 1, boss: .3};
  /* Dégâts en plus de la Frappe : 1re du combat, Frappes déjà jouées, ennemi presque mort, Boss (au raid, le même bonus est déjà compté par heroRaid) */
  const heroXm = (run, f) => { const h = run.hero || {}; return (f.n === 0 && h.f1 ? 1 + h.f1 : 1) * (h.ry ? 1 + h.ry * f.n : 1) * (h.ex && f.foe.hp < f.foe.max * .3 ? 1 + h.ex : 1) * (h.boss && run.kind === 2 && !raidOn(run) ? 1 + h.boss : 1); };
  function newRun({seed = Date.now() % 2147483647, cls = 'g', deck = 'braise', stake = 0, free = true, forme = 0, arm = null, armor = null, hero = null, curse = null, load = '', potion = ''} = {}) {
    if (!DECKS[deck]) deck = 'braise';
    const run = {v: 4, seed: seed | 0, n: 0, uid: 0, cls: CLASSES[cls] ? cls : 'g', deck0: deck, stake: Math.max(0, Math.min(STAKES.length - 1, stake | 0)),
      gold: TUNE.gold0 + (cls === 'gs' ? 10 : 0) + (deck === 'or' ? 10 : 0), ante: 1, kind: 0, runes: [], rv: {}, cons: [], vo: [], tags: [], qt: [], seen: [],
      hl: Object.fromEntries(HK.map(k => [k, {lv: 1, n: 0}])), deck: [], fight: null, shop: null, pack: null, phase: 'select', over: null, endless: false, free: !!free,
      best: 0, kills: 0, hands: 0, skips: 0, last: null, dbl: 0, invest: 0, nextSize: 0, arms: []};
    run.forme = Math.max(0, Math.min(15, forme | 0)); run.curse = cursesOf(curse); if (LOADS[load]) run.load = load;
    if (POTIONS[potion]) { run.potion = potion; if (potion === 'pure') { run.curse = []; delete run.load; } }
    /* 12.256.0 : le héros de l'appli dans le Puits, bornes fixées ici : hp = part de PV max en plus (Endurance, bénédiction de la Garde), ch = points en plus par carte comptée (Force),
       dodge = chance d'esquiver une attaque (Agilité), ph = PV rendus quand la Parade bloque (éveil du familier, familier en soutien, Esprit), first = le premier coup de la descente est bloqué (Refuge niv. 5) ; run.fst = déjà servi */
    { const h = hero && typeof hero === 'object' ? hero : {}, b = (v, hi) => Math.max(0, Math.min(hi, +v || 0)); run.hero = {hp: b(h.hp, .4), ch: Math.floor(b(h.ch, 14)), dodge: b(h.dodge, .15), ph: Math.round(b(h.ph, 40)), ...(h.first ? {first: 1} : {}), ...(h.pv > 0 ? {pv: Math.floor(b(h.pv, 6))} : {}), def: b(h.def, .2), gold: Math.floor(b(h.gold, 4))};
      Object.entries(HX).forEach(([k, hi]) => { const v = b(h[k], hi); if (v > 0) run.hero[k] = v; }); }   /* def = part des coups ennemis en moins, gold = Or par combat gagné (talents de classe) */
    run.hpMax = Math.round((TUNE.life + (run.cls === 's' ? 25 : 0) - (run.stake >= 4 ? 25 : 0) + run.forme + (run.hero.pv || 0)) * (1 + run.hero.hp) * (cursed(run, 'sang') ? .85 : 1)); run.hp = run.hpMax; run.hurt = 0;
    if (hero && hero.or0 > 0) run.gold += Math.min(5, Math.floor(hero.or0));   /* or0 = Or de départ offert par la Maison (niv. 3) */
    if (run.cls === 'gm') gain(run, 'fureur');
    if (run.cls === 'gr') { run.hl.paire.lv++; run.hl.brelan.lv++; }
    if (deck === 'colosse') ['paire', 'brelan', 'carre'].forEach(k => { run.hl[k].lv = Math.max(run.hl[k].lv, 3); });
    if (deck === 'mage') { run.vo.push('cons'); run.cons.push(pick(run, Object.keys(PARCH)), pick(run, Object.keys(PARCH))); }
    if (deck === 'astres') run.vo.push('grim', 'grim2');
    run.deck = deckOf(run, deck); if (arm && ARMS[arm.w]) armNew(run, arm.w, arm.p, arm.g); if (armor) armNew(run, 'armor', armor.p); rollBoss(run); return run;
  }
  /* Le Boss de la Profondeur et les Tags des combats sautables sont connus d'avance */
  function rollBoss(run) {
    const B = biome(run.ante), keep = run.boss && run.boss.ante === run.ante ? run.boss.mod : null, L = Object.keys(MODS).filter(k => k !== keep && !(run.ante === 1 && ['aiguille', 'psyche', 'plomb'].includes(k)));
    run.boss = {ante: run.ante, mod: pick(run, L), foe: keep ? run.boss.foe : pick(run, B.boss)};
    if (!keep) run.tags = [pick(run, Object.keys(TAGS)), pick(run, Object.keys(TAGS))];
    return run.boss;
  }
  /* Les 3 combats de la Profondeur, pour l'écran de choix */
  function blinds(run) { const B = run.boss, el = biome(run.ante).el; const L = [0, 1, 2].map(k => ({el, weak: weakOf(el), atk: atkOf(run.ante, k), kind: k, hp: Math.round(hpOf(run.ante, k, run.stake) * (k === 2 ? (B.mod === 'mur' ? 2 : B.mod === 'aiguille' ? .5 : 1) : 1)), pay: k === 0 && run.stake >= 1 ? 0 : TUNE.pay[k], tag: k < 2 ? run.tags[k] : null, mod: k === 2 ? B.mod : null, foe: k === 2 ? B.foe : null, done: k < run.kind, now: k === run.kind})); if (run.raid && run.ante === 1) { const re = SK.includes(run.raid.el) ? run.raid.el : el; Object.assign(L[2], {hp: RAID.hp, el: re, weak: weakOf(re), mod: null, pay: 0}); } return L; }
  /* Noms et images des ennemis (12.256.0 : repris d'arena-engine.js, retiré avec l'Arène aux dés ; images dans assets/dungeon/) */
  const FOES = {acolyte: {name: ['Acolyte du Vide', 'Void acolyte'], art: 'enemy_neant_acolyte_c'}, alchimiste: {name: ['Alchimiste fou', 'Mad alchemist'], art: 'elite_alchimiste_c'}, araignee: {name: ['Araignée runique', 'Runic spider'], art: 'mob_araignee_c'}, archonte: {name: ['Archonte du Néant', 'Void archon'], art: 'boss_neant_archonte_c'}, automate: {name: ['Automate rouillé', 'Rusted automaton'], art: 'enemy_forge_automate_c'}, blizzard: {name: ['Seigneur du Blizzard', 'Lord of the Blizzard'], art: 'boss_givre_blizzard_c'}, chaines: {name: ['Maître des chaînes', 'Chain master'], art: 'enemy_forge_chaines_c'}, chevalier: {name: ['Chevalier d’obsidienne', 'Obsidian knight'], art: 'elite_chevalier_c'}, colosse: {name: ['Colosse de la Forge', 'Forge colossus'], art: 'boss_colosse_c'}, creux: {name: ['Chevalier creux', 'Hollow knight'], art: 'enemy_neant_creux_c'}, devoreur: {name: ['Dévoreur de Runes', 'Rune devourer'], art: 'boss_devoreur_c'}, diablotin: {name: ['Diablotin de braise', 'Ember imp'], art: 'enemy_forge_diablotin_c'}, eclat: {name: ['Éclat Mnémonique', 'Mnemonic shard'], art: 'enemy_neant_eclat_c'}, esprit_glace: {name: ['Esprit de glace', 'Ice wisp'], art: 'enemy_givre_esprit_c'}, forgeron: {name: ['Forgeron des Cendres', 'Ash smith'], art: 'enemy_forge_forgeron_c'}, fossoyeur: {name: ['Fossoyeur', 'Gravedigger'], art: 'elite_fossoyeur_c'}, garde_os: {name: ['Garde d’os', 'Bone guard'], art: 'mob_garde_os_c'}, gardien_astral: {name: ['Gardien Astral', 'Astral guardian'], art: 'enemy_neant_gardien_c'}, givrefer: {name: ['Seigneur Givre-Fer', 'Lord Frost-Iron'], art: 'boss_givrefer_c'}, golem_laitier: {name: ['Golem de Laitier', 'Slag golem'], art: 'enemy_forge_golem_c'}, harpie: {name: ['Harpie de givre', 'Frost harpy'], art: 'enemy_givre_harpie_c'}, hydre: {name: ['Hydre des brumes', 'Mist hydra'], art: 'elite_hydre_c'}, ignis: {name: ['Maître-Fondeur Ignis', 'Master Smelter Ignis'], art: 'boss_forge_ignis_c'}, leviathan: {name: ['Léviathan du Vide', 'Void leviathan'], art: 'boss_neant_leviathan_c'}, loup: {name: ['Loup des cendres', 'Ash wolf'], art: 'mob_loup_c'}, medusa: {name: ['Méduse Pétrifiante', 'Petrifying Medusa'], art: 'boss_medusa_c'}, molosse: {name: ['Molosse de lave', 'Lava hound'], art: 'enemy_forge_molosse_c'}, nuee: {name: ['Nuée runique', 'Rune bats'], art: 'mob_nuee_c'}, oeil: {name: ['Œil du Vide', 'Void eye'], art: 'enemy_neant_oeil_c'}, ombre: {name: ['Ombre rampante', 'Creeping shade'], art: 'enemy_neant_ombre_c'}, oracle: {name: ['Oracle du Néant', 'Void oracle'], art: 'enemy_neant_oracle_c'}, pyromancien: {name: ['Pyromancien de Cendre', 'Ash pyromancer'], art: 'enemy_forge_pyromancien_c'}, rat: {name: ['Rat des cryptes', 'Crypt rat'], art: 'mob_rat_c'}, reine_givre: {name: ['Reine du Givre Éternel', 'Queen of Eternal Frost'], art: 'boss_givre_reine_c'}, revenant: {name: ['Revenant du Givre', 'Frost revenant'], art: 'enemy_givre_revenant_c'}, sentinelle_glace: {name: ['Sentinelle de Glace', 'Ice sentinel'], art: 'enemy_givre_sentinelle_c'}, sorciere: {name: ['Sorcière du blizzard', 'Blizzard witch'], art: 'enemy_givre_sorciere_c'}, spectre: {name: ['Spectre affamé', 'Starving specter'], art: 'mob_spectre_c'}, stalker: {name: ['Traqueur boréal', 'Boreal stalker'], art: 'enemy_givre_stalker_c'}, titan_enclume: {name: ['Titan de l’Enclume', 'Anvil titan'], art: 'boss_forge_titan_c'}, yeti: {name: ['Yéti des cryptes', 'Crypt yeti'], art: 'enemy_givre_yeti_c'}};
  /* ---------- 12.255.0 : Expédition de raid. Une run courte (Profondeur 1 : petit ennemi, gros ennemi, boutiques), puis le boss de la guilde à la place du Boss.
     Sa barre de vie est une cible : la vider = le maximum de dégâts pour la guilde. À bout de Frappes (ou à terre), l'expédition s'arrête et compte ce qui a été fait.
     raidDmg ramène les dégâts du Puits (qui montent très vite) à l'échelle du raid (0 à 4 000) : chaque doublement vaut 330 (réglé sur 600 expéditions du robot : médiane 1 000 à 1 400, comme l'ancien raid). ---------- */
  const RAID = {hp: 300000, base: 300, step: 330, cap: 4000, burn: 60};
  const raidDmg = d => Math.max(0, Math.min(RAID.cap, Math.round(RAID.step * Math.log2(1 + Math.max(0, +d || 0) / RAID.base))));
  const raidOn = run => !!(run && run.raid && run.kind === 2 && run.ante === 1);
  /* Ce que l'expédition a fait au boss : dégâts du Puits, dégâts de raid, relais laissés à la guilde (mar = tenu jusqu'au bout, poi = le boss brûle encore) */
  function raidOut(run) {
    const f = run.fight, at = raidOn(run) && f, d = at ? Math.max(0, f.foe.max - Math.max(0, f.foe.hp)) : 0, left = [];
    if (at && run.hp > 0) left.push('mar'); if (at && f.foe.hp > 0 && f.foe.burn > 0) left.push('poi');
    return {reached: !!at, raw: d, rf: raidDmg(d), left, kill: !!(at && f.foe.hp <= 0)};
  }
  function startFight(run) {
    const B = biome(run.ante), kind = run.kind, list = kind === 2 ? B.boss : kind === 1 ? B.big : B.mob;
    if (!run.boss || run.boss.ante !== run.ante) rollBoss(run);
    const mod = kind === 2 && !raidOn(run) ? run.boss.mod : null, st = stats(run, mod === 'voleur' ? run.runes.slice(0, -1) : run.runes);
    const rd = raidOn(run) ? run.raid : null;
    let hp = hpOf(run.ante, kind, run.stake); if (mod === 'mur') hp *= 2; if (mod === 'aiguille') hp = Math.round(hp / 2); if (rd) hp = RAID.hp;
    const f = {foe: {id: kind === 2 ? run.boss.foe : pick(run, list), hp, max: hp, el: B.el, atk: atkOf(run.ante, kind), armor: 0, burn: 0, plan: pick(run, PLANS[kind]), pi: 0}, biome: B.k, mod, shield: 0, parade: 0, pUsed: run.pAnte === run.ante ? 1 : 0, hits: 0, hands: mod === 'aiguille' ? 1 : Math.max(1, st.hands), discards: st.discards,
      size: Math.max(3, st.size - (mod === 'poids' ? 1 : 0) + (run.nextSize | 0)), pile: shuffle(run, run.deck.map(c => c.id).concat((run.arms || []).map(a => a.id))), hand: [], sel: [], used: [], over: null, n: 0, sort: run.sort || 'r', arm: {}, rip: null};
    if (rd) { if (SK.includes(rd.el)) f.foe.el = rd.el; const rl = Array.isArray(rd.relays) ? rd.relays : []; if (rl.includes('mar')) f.hands++; if (rl.includes('poi')) f.foe.burn = RAID.burn; }   /* relais laissés par la guilde : une Frappe de plus, le boss brûle déjà */
    /* malédictions de l'équipement porté */
    if (cursed(run, 'chaines')) f.size = Math.max(3, f.size - 1);
    if (run.load === 'h' || run.load === 'o') f.discards = Math.max(0, f.discards - 1);
    if (run.load === 'o') f.size = Math.max(3, f.size - 1);
    if (run.potion === 'souffle') f.discards++;
    if (run.hero && ((run.hero.d0 && !run.kind) || (run.hero.d2 && kind === 2))) f.discards++;
    if (run.potion === 'main' && !run.kind) f.size++;
    if (run.potion === 'fureur') f.fury = 1;
    if (cursed(run, 'fureur')) f.discards = Math.max(0, f.discards - 1);
    if (cursed(run, 'hemo')) f.foe.atk = Math.round(f.foe.atk * 1.1);
    if (cursed(run, 'fievre')) run.hp = Math.max(1, run.hp - Math.max(1, Math.round(run.hpMax * .04)));
    f.disc0 = f.discards; run.nextSize = 0;
    live(run, f).forEach(id => { const R0 = RUNES[id]; if (R0.fstart) R0.fstart(run, f); });
    run.fight = f; run.phase = 'fight'; drawUp(run, f); return f;
  }
  function drawUp(run, f) { while (f.hand.length < f.size && f.pile.length) f.hand.push(f.pile.shift()); sortHand(run, f); }
  function sortHand(run, f, by) {
    if (by) { f.sort = by; run.sort = by; if (by === 'm') return; }
    if (f.sort === 'm') return;
    const so = SK.indexOf.bind(SK), M = ixOf(run);
    f.hand.sort((a, b) => { const A = M.get(a), B = M.get(b); if (!A || !B) return (A ? 0 : 1) - (B ? 0 : 1); const ra = stone(A) ? 0 : A.r, rb = stone(B) ? 0 : B.r; return f.sort === 's' ? (so(A.s) - so(B.s) || rb - ra) : (rb - ra || so(A.s) - so(B.s)); });
  }
  /* Déplacer une carte dans la main (glisser) : l'ordre devient manuel */
  function moveCard(run, f, id, to) { const i = f.hand.indexOf(id); if (i < 0) return; f.hand.splice(i, 1); f.hand.splice(Math.max(0, Math.min(f.hand.length, to)), 0, id); f.sort = 'm'; run.sort = 'm'; }
  function toggle(run, f, id) {
    const i = f.sel.indexOf(id); if (i >= 0) { f.sel.splice(i, 1); return true; }
    if (f.sel.length >= 5) return false; f.sel.push(id); return true;
  }
  const selCards = (run, f, ids = f.sel, M = ixOf(run)) => f.hand.filter(i => ids.includes(i)).map(i => M.get(i)).filter(Boolean);
  function canPlay(run, f, ids = f.sel) {
    if (!ids.length || f.hands <= 0 || f.over) return {ok: false};
    if (ids.some(i => armOf(run, i))) return {ok: false, why: 'arm'};
    if (f.mod === 'psyche' && ids.length < 5) return {ok: false, why: 'psyche'};
    const gOff = gemOn(run, f, ids), ev = evalHand(selCards(run, f, ids), flags(run, f)); gOff();
    if (f.mod === 'oeil' && f.used.includes(ev.type)) return {ok: false, why: 'oeil', type: ev.type};
    if (f.mod === 'bouche' && f.used.length && f.used[0] !== ev.type) return {ok: false, why: 'bouche', type: ev.type};
    return {ok: true, type: ev.type};
  }

  /* Le calcul d'une main. Rend les étapes (pour l'animation) et le total ; commit = vraie Frappe (hasard tiré, compteurs qui grandissent). */
  /* Une carte neutralisée par la règle du Boss : elle ne compte pas et ne nourrit pas de Résonance */
  const smOf = fl => s => fl.smear ? (s === 'f' || s === 'e' ? 'w' : 'c') : s;
  function debuffed(run, f, c, fl = flags(run, f)) { const deb = f.mod && MODS[f.mod].deb, sm = smOf(fl); return !!((f.mod === 'masque' && isFace(c)) || (deb && !stone(c) && sm(c.s) === sm(deb))); }
  /* La Résonance des cartes jouées : l'élément présent 3 fois ou plus (2 avec le Prisme), qu'elles comptent dans la main ou non. Rend null s'il n'y en a pas. */
  function resoOf(run, f, ids = f.sel, M = ixOf(run)) { const gOff = gemOn(run, f, ids, M); try { return resoRaw(run, f, ids, M); } finally { gOff(); } }
  function resoRaw(run, f, ids, M) {
    const fl = flags(run, f), sm = smOf(fl), pr = active(run, f).some(a => a.id === 'prisme');
    const live = selCards(run, f, ids, M).filter(c => c && !stone(c) && !debuffed(run, f, c, fl)), by = {};
    live.forEach(c => { (by[sm(c.s)] = by[sm(c.s)] || []).push(c); });
    let best = null; Object.values(by).forEach(a => { if (!best || a.length > best.length) best = a; });
    const stf = armsIn(f, f.hand.filter(i => ids.includes(i))).staff, sn = stf ? stf.n : 0;
    if (!best || best.length + sn < (pr ? 2 : 3)) return null;
    const cn = {}; best.forEach(c => { cn[c.s] = (cn[c.s] | 0) + 1; });
    const el = best.map(c => c.s).reduce((a, s) => cn[s] > cn[a] ? s : a, best[0].s);
    const n = Math.min(5, best.length + sn + (pr ? 1 : 0)), tier = Math.max(0, Math.min(2, n - 3)), fe = f.foe.el;
    let v = RESO[el].v[tier]; if (run.deck0 === 'damier') v = Math.round(v / 2); /* Paquet du Solstice : la Résonance vient presque toujours, elle vaut moitié moins (mesuré, 12.278.0) */ if (sn) { v = Math.round(v * (1 + stf.ps.reduce((a, p) => a + ARMS.staff.pc(p), 0) / 100)); if (el === 'g') v = Math.min(100, v); }
    return {el, n, tier, ids: best.map(c => c.id), immune: el === fe, weak: BEATS[el] === fe, v, staff: sn, xw: BEATS[el] === fe ? WEAKX[tier] : 1};
  }
  function score(run, f, ids = f.sel, commit = false) { const gOff = gemOn(run, f, ids); try { return scoreRaw(run, f, ids, commit); } finally { gOff(); } }
  function scoreRaw(run, f, ids, commit) {
    const M = ixOf(run), played = selCards(run, f, ids, M), fl = flags(run, f), ev0 = evalHand(played, fl), hv = handVal(run, ev0.type);
    const sm = smOf(fl), dead = c => debuffed(run, f, c, fl), rs = resoOf(run, f, ids, M);
    const half = f.mod === 'fer', held = f.hand.filter(i => !ids.includes(i)).map(i => M.get(i)).filter(Boolean);
    const st = {ch: half ? Math.ceil(hv.ch / 2) : hv.ch, mu: half ? Math.max(1, Math.ceil(hv.mu / 2)) : hv.mu, go: 0}, ev = [{t: 'hand', type: ev0.type, lv: hv.lv, ch: st.ch, mu: st.mu}];
    const A = active(run, f), broke = [], rv0 = JSON.stringify(run.rv || {});
    const x = {run, f, played, held, scoring: ev0.scoring, has: ev0.has, type: ev0.type, commit, reso: rs, post: [], suit: (c, s) => !stone(c) && sm(c.s) === sm(s)};
    const put = (d, src) => { if (!d) return; let any = false;
      if (d.ch) { st.ch += d.ch; any = true; } if (d.mu) { st.mu = r2(st.mu + d.mu); any = true; } if (d.xm && d.xm !== 1) { st.mu = r2(st.mu * d.xm); any = true; } if (d.go) { st.go += d.go; any = true; }
      if (any) ev.push({...src, d, ch: st.ch, mu: st.mu}); };
    /* les armes posées sur les cartes jouées, avant les cartes : leur bonus passe sous tous les multiplicateurs */
    const W = armsIn(f, played.map(c => c.id));
    played.forEach(c => armsOn(f, c.id).forEach(a => { const A0 = ARMS[a.w]; if (A0 && A0.sc) put(A0.sc(a.p, W[a.w].n), {t: 'arm', id: c.id, w: a.w}); }));
    ev0.scoring.forEach((c, i) => {
      if (dead(c)) { ev.push({t: 'dead', id: c.id, ch: st.ch, mu: st.mu}); return; }
      /* by = qui fait recompter la carte à chaque passage en plus : la place d'une Rune, ou -1 pour le Sceau rouge */
      const by = c.sc === 'rouge' ? [-1] : []; A.forEach(a => { const R0 = RUNES[a.id], n = R0.re ? R0.re(x, c, i) || 0 : 0; for (let j = 0; j < n; j++) by.push(a.at); });
      const times = 1 + by.length;
      for (let t = 0; t < times; t++) {
        const src = {t: 'card', id: c.id, re: t > 0, pass: t}; if (t > 0) src.by = by[t - 1];
        put({ch: (i === 0 && t === 0 && cursed(run, 'ombre') ? Math.ceil(cardChips(c) / 2) : cardChips(c)) + ((run.hero && run.hero.ch) | 0)}, src);
        if (c.en === 'mult') put({mu: 4}, src);
        if (c.en === 'chance' && commit) { let hit = 0; if (R(run) < .2) { put({mu: 20}, {...src, luck: 1}); hit = 1; } if (R(run) < 1 / 15) { put({go: 20}, {...src, luck: 1}); hit = 1; } if (hit && live(run, f).includes('chat')) add(run, 'chat', 1); }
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
    if (run.hero && run.hero.mu) put({mu: run.hero.mu}, {t: 'hero'});
    A.forEach(a => { const R0 = RUNES[a.id]; if (R0.end) put(R0.end(x), {t: 'rune', rid: a.id, at: a.at}); });
    /* Tour des astres : chaque Grimoire de cette main gardé dans les places */
    if (vo(run, 'grim2')) run.cons.forEach((id, k) => { if (id === 'g_' + ev0.type) put({xm: 1.5}, {t: 'cons', at: k}); });
    /* Faiblesse : la Résonance de l'élément qui bat celui de l'ennemi multiplie toute la Frappe */
    if (rs && rs.weak) put({xm: rs.xw}, {t: 'weak', el: rs.el});
    /* Talents de classe du héros */
    { const xm = heroXm(run, f); if (xm > 1) put({xm}, {t: 'hero'}); }
    if (!commit) run.rv = JSON.parse(rv0); else x.post.forEach(fn => fn());
    const dmg = Math.floor(st.ch * st.mu);
    return {ev, type: ev0.type, lv: hv.lv, scoring: ev0.scoring.map(c => c.id), ch: st.ch, mu: st.mu, go: st.go, dmg, broke: broke.map(c => c.id), reso: rs, arms: W};
  }

  /* Ce qu'une attaque de l'ennemi fait vraiment au héros (Égide, Cuirasse) */
  const mitig = (run, f, d) => { live(run, f).forEach(id => { const R0 = RUNES[id]; if (R0 && R0.hurt) d = R0.hurt(d, run, f); }); if (vo(run, 'cuirasse')) d *= .85; if (run.cls === 'g') d *= .9; const ap = armorPct(f); if (ap) d *= 1 - ap / 100; if (run.hero && run.hero.def > 0) d *= 1 - run.hero.def; return Math.max(0, Math.round(d)); };
  const rawOf = (foe, it, run) => Math.round(it === 'flee' ? Math.max(foe.atk * TUNE.flee, run ? run.hpMax * (TUNE.fleeHp[run.kind] || 0) : 0) : foe.atk * (it === 'big' ? TUNE.big : 1));
  /* Ce que l'ennemi fera après la prochaine Frappe s'il est encore debout (annoncé à l'écran). Dernière Frappe : le coup dans le dos. */
  const firstOn = run => !!(run.hero && run.hero.first && !run.fst);
  const ripOf = (run, f, raw) => Math.max(1, Math.round(f.foe.max * Math.min(.5, raw / Math.max(1, run.hpMax) * RIPK * f.rip.k)));
  function intent(run, f) {
    const foe = f.foe, it = f.hands <= 1 ? 'flee' : foe.plan[foe.pi % foe.plan.length];
    if (it === 'guard') return {t: it, v: Math.round(foe.max * TUNE.armor)};
    if (it === 'charge') return {t: it, v: mitig(run, f, rawOf(foe, 'big'))};
    if (it === 'rage') return {t: it, v: Math.round(foe.atk * TUNE.rage)};
    const raw = rawOf(foe, it, run); return {t: it, raw, ...(f.rip ? {rip: ripOf(run, f, raw)} : {}), v: f.rip || f.parade || firstOn(run) ? 0 : mitig(run, f, raw - Math.round(raw * f.shield / 100))};
  }
  /* La Parade (ton familier) : une fois par Profondeur (12.283.0, choix du propriétaire : avant, une fois par combat), elle bloque en entier la prochaine attaque. On peut la reprendre tant qu'elle n'a pas servi ; elle ne compte comme utilisée que quand elle bloque vraiment (`run.pAnte`). */
  function parade(run, f) { if (!f || f.over) return false; if (f.parade) { f.parade = 0; f.pUsed = 0; return true; } if (f.pUsed) return false; f.parade = 1; f.pUsed = 1; return true; }
  /* L'action annoncée de l'ennemi. flee = le héros est à bout de Frappes : coup dans le dos. Rend les étapes, pour l'écran. */
  function foeTurn(run, f, flee) {
    const foe = f.foe, steps = [];
    if (foe.burn > 0) { const v = foe.burn; foe.burn = 0; foe.hp = Math.max(0, foe.hp - v); steps.push({t: 'burn', v}); if (foe.hp <= 0) return {steps}; }
    const it = flee ? 'flee' : foe.plan[foe.pi % foe.plan.length]; if (!flee) foe.pi++;
    if (it === 'guard') { foe.armor = Math.round(foe.max * TUNE.armor); steps.push({t: it, v: foe.armor}); }
    else if (it === 'charge') steps.push({t: it});
    else if (it === 'rage') { foe.atk = Math.round(foe.atk * TUNE.rage); steps.push({t: it, v: foe.atk}); }
    else {
      const raw = rawOf(foe, it, run), step = {t: it, raw}; let d = raw;
      if (f.rip) { step.rip = ripOf(run, f, raw); f.rip = null; d = 0; foe.hp = Math.max(0, foe.hp - step.rip); }
      else if (f.parade) { f.parade = 0; run.pAnte = run.ante; step.parade = 1; d = 0; if (run.hero && run.hero.ph > 0) step.heal = heal(run, run.hero.ph); }
      else if (raw > 0 && firstOn(run)) { run.fst = 1; step.first = 1; d = 0; }
      else if (run.hero && run.hero.dodge > 0 && raw > 0 && R(run) < run.hero.dodge) { step.dodge = 1; d = 0; }
      else { if (f.shield > 0) { step.block = Math.round(raw * f.shield / 100); d -= step.block; f.shield = 0; } d = mitig(run, f, d); const ap = armorPct(f); if (ap && raw > 0) step.arm = ap; }
      step.v = d; run.hp -= d; run.hurt = (run.hurt | 0) + d; if (d > 0) f.hits++;
      if (run.hp <= 0 && live(run, f).includes('os')) { lose(run, 'os'); run.hp = Math.min(10, run.hpMax); step.os = 1; }
      run.hp = Math.max(0, run.hp);
      live(run, f).forEach(id => { const R0 = RUNES[id]; if (R0.struck) R0.struck(run, f, step); });
      steps.push(step);
    }
    return {steps};
  }
  /* Après la riposte : ennemi mort (Brûlure, Épines), héros mort, ou à bout de Frappes */
  function after(run, f, res) {
    if (f.foe.hp <= 0) { res.win = win(run, f); return true; }
    if (run.hp <= 0) { f.over = 'dead'; run.phase = 'fail'; run.over = 'lose'; run.last = {dead: 1}; res.dead = 1; return true; }
    if (f.hands <= 0) { res.fail = fail(run, f); return true; }
    return false;
  }
  /* Jouer la main choisie : la Frappe (Carapace, Résonance), puis la riposte de l'ennemi s'il est encore debout */
  function play(run, f) {
    const can = canPlay(run, f); if (!can.ok) return null;
    const ids = f.sel.slice(), res = score(run, f, ids, true), foe = f.foe; res.gone = []; res.heal = 0; res.armor = 0;
    const W = res.arms || {}, dg = W.daggers ? W.daggers.n : 0;
    f.hands--; f.n++; run.hands++; f.used.push(res.type); run.hl[res.type].n++;
    if (dg) { f.hands++; res.free = 1; if (dg > 1) { res.dgd = dg - 1; f.discards += res.dgd; } }
    const rs = res.reso && !res.reso.immune ? res.reso : null; let hit = res.dmg;
    if (f.fury && hit > 0) { hit *= 2; res.fury = 1; f.fury = 0; }   /* Potion de fureur */
    if (foe.armor > 0 && hit > 0) { if (W.heavy) { res.pierce = 1; res.smash = foe.armor * Math.min(4, W.heavy.n); hit += res.smash; } else if ((rs && rs.el === 'e') || (run.hero && run.hero.pierce)) res.pierce = 1; else { res.armor = Math.min(foe.armor, hit); hit -= res.armor; } foe.armor = 0; }
    res.hit = hit; foe.hp = Math.max(0, foe.hp - hit); run.gold += res.go; run.best = Math.max(run.best, res.dmg);
    if (W.bow && foe.hp > 0) { res.arrow = Math.max(1, Math.round(foe.max * Math.min(.5, W.bow.ps.reduce((a, p) => a + ARMS.bow.pc(p) * W.bow.n, 0) / 100))); foe.hp = Math.max(0, foe.hp - res.arrow); }
    if (W.shield) { const k = W.shield.ps.reduce((a, p) => a + ARMS.shield.pc(p) * W.shield.n, 0); f.rip = {k: (f.rip ? f.rip.k : 0) + k}; res.rip = 1; }
    if (f.arm) ids.forEach(i => { delete f.arm[i]; });
    if (rs) {
      res.fx = {el: rs.el, tier: rs.tier, n: rs.n, v: rs.v};
      if (rs.el === 'f') { res.fx.v = Math.round(res.dmg * rs.v / 100 * (live(run, f).includes('brasier') ? 2 : 1)); foe.burn += res.fx.v; }
      else if (rs.el === 'g') f.shield = Math.max(f.shield, rs.v);
      else if (rs.el === 'e') f.discards += rs.v;
      else if (rs.el === 'o') res.fx.v = heal(run, rs.v);
    }
    if (run.hero && run.hero.burn && foe.hp > 0) foe.burn += Math.round(res.dmg * run.hero.burn);
    live(run, f).forEach(id => { const R0 = RUNES[id]; if (R0.play) R0.play(run, res, f); });
    res.gone.forEach(id => lose(run, id));
    if (f.mod === 'plomb' && run.hl[res.type].lv > 1) run.hl[res.type].lv--;
    if (res.broke.length) destroy(run, res.broke.map(i => cardOf(run, i)).filter(Boolean));
    f.hand = f.hand.filter(i => !ids.includes(i)); f.sel = [];
    if (foe.hp <= 0) { res.win = win(run, f); return res; }
    res.foe = foeTurn(run, f, f.hands <= 0);
    if (after(run, f, res)) return res;
    drawUp(run, f);
    if (f.mod === 'crochet') { const k = shuffle(run, f.hand.slice()).slice(0, 2); f.hand = f.hand.filter(i => !k.includes(i)); if (f.arm) k.forEach(i => { delete f.arm[i]; }); res.hooked = k; drawUp(run, f); }
    return res;
  }
  function discard(run, f) {
    if (!f.sel.length || f.discards <= 0 || f.over) return false;
    const n = f.sel.length; if (f.arm) f.sel.forEach(i => { delete f.arm[i]; }); f.hand = f.hand.filter(i => !f.sel.includes(i)); f.sel = []; f.discards--;
    live(run, f).forEach(id => { const R0 = RUNES[id]; if (R0.dsc) R0.dsc(run, n); });
    drawUp(run, f); return true;
  }
  function win(run, f) {
    f.over = 'win'; run.kills++; run.phase = 'win';
    const st = stats(run), base = run.kind === 0 && run.stake >= 1 ? 0 : TUNE.pay[run.kind];
    const green = run.deck0 === 'seve', left = green ? 2 * f.hands + f.discards : f.hands, interest = green ? 0 : Math.min(st.icap, Math.floor(Math.max(0, run.gold) / 5));
    let extra = 0; const out = {gone: [], heal: 0};
    f.hand.map(i => cardOf(run, i)).forEach(c => { if (c && c.en === 'or') { run.gold += 3; extra += 3; } });
    live(run, f).forEach(id => { const R0 = RUNES[id]; if (R0.win) extra += R0.win(run, f, out) || 0; if (run.kind === 2 && R0.boss) R0.boss(run); });
    if (run.cls === 'mr') { run.gold += 2; extra += 2; }
    if (run.hero && run.hero.gold > 0) { run.gold += run.hero.gold; extra += run.hero.gold; }
    if (run.potion === 'fortune') { run.gold += 3; extra += 3; }
    if (cursed(run, 'avarice')) { const lost = Math.min(3, Math.max(0, run.gold)); run.gold -= lost; extra -= lost; }
    if (run.kind === 2 && run.invest) { run.gold += 25 * run.invest; extra += 25 * run.invest; run.invest = 0; }
    out.gone.forEach(id => lose(run, id));
    if (run.cls === 's') out.heal += heal(run, 5);
    if (run.hero && run.hero.wh) out.heal += heal(run, run.hero.wh);
    if (run.kind === 2) out.heal += heal(run, TUNE.bossHeal);
    run.gold += base + left + interest;
    run.last = {base, left, interest, extra, win: 1, gone: out.gone, green, heal: out.heal};
    if (run.kind === 2 && run.ante === TUNE.antes && !run.endless) run.over = 'win';
    if (raidOn(run)) run.over = 'raid';
    return run.last;
  }
  /* À bout de Frappes, l'ennemi est encore debout : il a frappé dans le dos (foeTurn), on fuit sans être payé */
  function fail(run, f) {
    f.over = 'fail'; run.phase = 'fail'; run.last = {lost: 1};
    if (raidOn(run)) { run.over = 'raid'; return run.last; }
    if (run.kind === 2 && run.ante === TUNE.antes && !run.endless) run.retry = 1; /* le dernier Boss doit être vaincu : on le recommence */
    return run.last;
  }
  /* Aucune main jouable (règle du Boss, paquet vide) : stuck le dit, retreat fait fuir tout de suite (coup dans le dos compris) */
  function stuck(run, f) { if (!f || f.over || f.hands <= 0) return false; if (f.discards > 0 && f.hand.length && f.pile.length) return false; return !subsets(f.hand.slice(0, 12)).some(s => canPlay(run, f, s).ok); }
  function retreat(run, f) {
    if (!f || f.over) return null; const res = {retreat: 1}; f.hands = 0; f.sel = [];
    res.foe = foeTurn(run, f, true); after(run, f, res); return res;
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
    else if (tag === 'soin') heal(run, 35);
    else if (['grim', 'parch', 'cartes', 'runes'].includes(tag)) { run.packQ = run.packQ || []; run.packQ.push({grim: 'pg', parch: 'pp', cartes: 'pc', runes: 'pr'}[tag]); }
    else run.qt.push(tag);
  }
  /* Paquet offert par un Tag : s'ouvre tout de suite (avant de choisir le combat suivant) */
  function nextFreePack(run) { if (run.pack || !run.packQ || !run.packQ.length) return false; fillPack(run, run.packQ.shift()); return true; }

  /* ---------- Défis (12.232.0) : une Rune Rare ou Légendaire de cette liste n'apparaît nulle part tant que son défi n'est pas réussi (run.lk = ids encore bloqués, posé par l'écran).
     ok(run, m) : m = {wins, dw (paquets gagnants), dmg (plus gros coup)}. hid = défi caché (« ????? » dans l'album). Les Rares absentes de la liste sont libres dès le départ. ---------- */
  const lvMax = run => Math.max(...HK.map(k => run.hl[k].lv)), wonNow = run => !!(run.fight && run.fight.over === 'win');
  const CHAL = {
    prisme: {d: ['Monte une main au niveau 3 dans une descente.', 'Level a hand up to 3 in one run.'], ok: r => lvMax(r) >= 3},
    berserker: {d: ['Gagne un combat avec 10 PV ou moins.', 'Win a fight with 10 HP or less.'], ok: r => wonNow(r) && r.hp > 0 && r.hp <= 10},
    cascadeur: {d: ['Fais un coup de 3 000 dégâts ou plus.', 'Land a hit of 3,000 damage or more.'], ok: r => (r.best | 0) >= 3000},
    cerveau: {d: ['Achète 3 Bons dans une même descente.', 'Buy 3 Vouchers in one run.'], ok: r => r.vo.length >= 3},
    trinite: {d: ['Joue 4 Brelans dans une même descente.', 'Play 4 Three of a kind in one run.'], ok: r => r.hl.brelan.n >= 4},
    famille: {d: ['Joue un Carré.', 'Play a Four of a kind.'], ok: r => r.hl.carre.n >= 1},
    ordre: {d: ['Joue 4 Suites dans une même descente.', 'Play 4 Straights in one run.'], ok: r => r.hl.suite.n >= 4},
    hydre: {d: ['Aie 58 cartes ou plus dans ton paquet.', 'Have 58 cards or more in your deck.'], ok: r => r.deck.length >= 58},
    phenix: {d: ['Réduis ton paquet à 46 cartes ou moins.', 'Trim your deck down to 46 cards or fewer.'], ok: r => r.deck.length <= 46},
    rois: {d: ['Monte une main au niveau 5 dans une descente.', 'Level a hand up to 5 in one run.'], ok: r => lvMax(r) >= 5},
    sang: {d: ['Bats 3 Boss dans une même descente.', 'Beat 3 Bosses in one run.'], ok: r => r.ante >= 4},
    fruitor: {d: ['Aie 40 Or en même temps.', 'Hold 40 Gold at once.'], ok: r => r.gold >= 40},
    eclipse: {hid: 1, d: ['Fais un coup de 30 000 dégâts ou plus.', 'Land a hit of 30,000 damage or more.'], ok: (r, m) => Math.max(r.best | 0, m.dmg | 0) >= 30000},
    ouroboros: {hid: 1, d: ['Gagne une descente avec 2 paquets de départ différents.', 'Win a run with 2 different starting decks.'], ok: (r, m) => (m.dw | 0) >= 2},
    titan: {hid: 1, d: ['Gagne une descente.', 'Win a run.'], ok: (r, m) => (m.wins | 0) >= 1}
  };
  const chalNew = (run, m, have = []) => Object.keys(CHAL).filter(id => !have.includes(id) && CHAL[id].ok(run, m || {}));
  const lk = run => run.lk || [];
  /* ---------- Boutique ---------- */
  function rollRune(run, rar, ex = []) {
    const pool = Object.keys(RUNES).filter(id => !run.runes.includes(id) && !ex.includes(id) && RUNES[id].r !== 'l' && !lk(run).includes(id));
    if (!pool.length) return null;
    if (!rar) { const w = vo(run, 'rare') ? 2 : 1, cu = RAR.c.w, uu = RAR.u.w * w, rr = RAR.r.w * w, x = R(run) * (cu + uu + rr); rar = x < cu ? 'c' : x < cu + uu ? 'u' : 'r'; }
    const L = pool.filter(id => RUNES[id].r === rar); return pick(run, L.length ? L : pool);
  }
  /* Une offre de la boutique. have = ce qui est déjà en vitrine : jamais deux fois la même chose */
  function offer(run, have = []) {
    const wg = vo(run, 'grim') ? 2 : 1, wp = vo(run, 'parch') ? 2 : 1, x = R(run) * (70 + 15 * wg + 15 * wp), ex = have.map(o => o.id), fresh = L => { const F = L.filter(k => !ex.includes(k)); return F.length ? F : L; };
    if (x < 70) { const id = rollRune(run, null, ex); if (id) return {t: 'rune', id, p: price(run, RUNES[id].p)}; }
    if (x < 70 + 15 * wg) { const k = pick(run, fresh(HK.slice(0, 8).map(h => 'g_' + h))); return {t: 'cons', id: k, p: price(run, CONS[k].p)}; }
    const k = pick(run, fresh(Object.keys(PARCH))); return {t: 'cons', id: k, p: price(run, CONS[k].p)};
  }
  const shopRunes = run => run.shop ? run.shop.items.filter(o => o.t === 'rune' && !o.sold).map(o => o.id) : [];
  const PACKS = {
    pr: {n: ['Paquet de Runes', 'Rune pack'], d: ['Choisis 1 Rune parmi 2.', 'Choose 1 of 2 Runes.'], p: 5, of: 2},
    pg: {n: ['Paquet de Grimoires', 'Grimoire pack'], d: ['Choisis 1 Grimoire parmi 3, utilisé tout de suite.', 'Choose 1 of 3 Grimoires, used right away.'], p: 4, of: 3},
    pp: {n: ['Paquet de Parchemins', 'Scroll pack'], d: ['Choisis 1 Parchemin parmi 3, utilisé tout de suite sur 8 cartes de ton paquet.', 'Choose 1 of 3 Scrolls, used right away on 8 cards from your deck.'], p: 4, of: 3},
    pc: {n: ['Paquet de cartes', 'Card pack'], d: ['Choisis 1 carte spéciale parmi 3 à ajouter à ton paquet.', 'Choose 1 of 3 special cards to add to your deck.'], p: 4, of: 3}
  };
  /* Un Bon ne revient pas deux Profondeurs de suite, ni lui ni sa version améliorée (famille = sa clé sans le « 2 ») : vPrev = familles offertes à la Profondeur d'avant, vNow = à celle-ci */
  const vFam = k => k.replace(/2$/, '');
  const nextVouch = run => {
    const L = Object.keys(VOUCH).filter(k => !vo(run, k) && (!VOUCH[k].req || vo(run, VOUCH[k].req)) && !(run.vOffer || []).includes(k));
    const seen = (run.vPrev || []).concat(run.vNow || []), F = L.filter(k => !seen.includes(vFam(k))), P = F.length ? F : L, k = P.length ? pick(run, P) : null;
    if (k) { run.vNow = run.vNow || []; run.vNow.push(vFam(k)); } return k;
  };
  function newShop(run, rr = 0) {
    const n = TUNE.shopN + vo(run, 'vitrine') + vo(run, 'vitrine2'), items = [];
    for (let i = 0; i < n; i++) items.push(offer(run, items));
    const pk = Object.keys(PACKS), packs = [pick(run, pk), pick(run, pk)].map(k => ({k, p: price(run, PACKS[k].p)}));
    if (run.vAnte !== run.ante) { run.vAnte = run.ante; run.vOffer = []; run.vPrev = run.vNow || []; run.vNow = []; const k = nextVouch(run); if (k) run.vOffer.push(k); }
    const base = Math.max(0, TUNE.reroll - 2 * vo(run, 'relance') - 2 * vo(run, 'relance2'));
    const s = {items, packs, rr, base, cost: base + rr, rest: {p: price(run, 2 + run.ante), used: 0}};
    if (!rr) { /* Tags gardés pour la prochaine boutique */
      (run.qt || []).forEach(tag => {
        if (tag === 'rare' || tag === 'peu') { const id = rollRune(run, tag === 'rare' ? 'r' : 'u', s.items.map(o => o.id)); if (id) s.items.unshift({t: 'rune', id, p: 0, free: 1}); }
        if (tag === 'coupon') s.items.forEach(o => { o.p = 0; o.free = 1; });
        if (tag === 'relance') { s.base = 0; s.cost = 0; }
        if (tag === 'bon') { const k = nextVouch(run); if (k) run.vOffer.push(k); }
      });
      run.qt = [];
    }
    return s;
  }
  /* Ce que donnerait un achat, sans rien changer : 'ok', 'gold' (pas assez d'Or), 'full' (places de Rune pleines), 'cfull' (places de consommable pleines), 'no'.
     kind : 'item' (Rune, Parchemin ou Grimoire en vente), 'pack' (Paquet), 'vouch' (Bon). Les trois achats passent par ici : l'écran annonce donc toujours le vrai résultat. */
  function canBuy(run, kind, i) {
    const s = run.shop; if (!s) return 'no';
    if (kind === 'pack') { const o = s.packs[i]; return !o || o.sold ? 'no' : run.gold < o.p ? 'gold' : 'ok'; }
    if (kind === 'vouch') { const k = run.vOffer && run.vOffer[i]; return !k || vo(run, k) ? 'no' : run.gold < price(run, TUNE.vouch) ? 'gold' : 'ok'; }
    const o = s.items[i]; if (!o || o.sold) return 'no'; if (run.gold < o.p) return 'gold';
    if (o.t === 'rune') return run.runes.includes(o.id) ? 'no' : run.runes.length >= slots(run) ? 'full' : 'ok';
    return run.cons.length >= consSlots(run) ? 'cfull' : 'ok';
  }
  function buy(run, i) {
    const c = canBuy(run, 'item', i); if (c !== 'ok') return c; const o = run.shop.items[i];
    run.gold -= o.p; o.sold = 1; if (o.t === 'rune') gain(run, o.id); else run.cons.push(o.id); return 'ok';
  }
  function buyVouch(run, i) {
    const c = canBuy(run, 'vouch', i); if (c !== 'ok') return c; const k = run.vOffer[i], p = price(run, TUNE.vouch);
    run.gold -= p; run.vo.push(k); run.vOffer.splice(i, 1);
    if (k === 'coeur') { run.hpMax += 25; heal(run, 25); }
    const s = run.shop; if (!s) return 'ok';
    if ((k === 'rabais' || k === 'rabais2') && s.rest && !s.rest.used) s.rest.p = price(run, 2 + run.ante);
    if (k === 'vitrine' || k === 'vitrine2') s.items.push(offer(run, s.items));
    if (k === 'relance' || k === 'relance2') { s.base = Math.max(0, s.base - 2); s.cost = s.base + s.rr; }
    if (k === 'rabais' || k === 'rabais2') { s.items.forEach(o => { if (!o.free) o.p = price(run, o.t === 'rune' ? RUNES[o.id].p : CONS[o.id].p); }); s.packs.forEach(o => { o.p = price(run, PACKS[o.k].p); }); }
    return 'ok';
  }
  /* Le Feu de camp de la boutique : une fois par boutique, soigne contre de l'Or */
  function rest(run) { const s = run.shop, r = s && s.rest; if (!r || r.used) return 'no'; if (run.hp >= run.hpMax) return 'full'; if (run.gold < r.p) return 'gold'; run.gold -= r.p; r.used = 1; r.v = heal(run, TUNE.rest); return 'ok'; }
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
    if (k === 'pr') { const ex = shopRunes(run), leg = Object.keys(RUNES).filter(i => RUNES[i].r === 'l' && !run.runes.includes(i) && !lk(run).includes(i)); for (let j = 0; j < P.of + 4 && opts.length < P.of; j++) { const id = leg.length && R(run) < .03 ? pick(run, leg) : rollRune(run, j === 0 && R(run) < .3 ? 'u' : null, ex.concat(opts)); if (id && !opts.includes(id)) opts.push(id); } }
    if (k === 'pg') shuffle(run, HK.slice(0, 9)).slice(0, P.of).forEach(h => opts.push('g_' + h));
    if (k === 'pp') shuffle(run, Object.keys(PARCH)).slice(0, P.of).forEach(id => opts.push(id));
    if (k === 'pc') for (let j = 0; j < P.of; j++) opts.push(special(run));
    let hand = null;
    if (k === 'pp') { const M = ixOf(run), so = SK.indexOf.bind(SK); hand = shuffle(run, run.deck.map(c => c.id).concat((run.arms || []).map(a => a.id))).slice(0, 8).sort((a, b) => { const A = M.get(a), B = M.get(b); if (!A || !B) return (A ? 0 : 1) - (B ? 0 : 1); return (stone(B) ? 0 : B.r) - (stone(A) ? 0 : A.r) || so(A.s) - so(B.s); }); }
    run.pack = {k, opts, hand, sel: []};
  }
  /* Ranger une carte du Paquet de Parchemins (glisser) : l'ordre compte pour le Reflet (gauche = celle qui change) */
  function packMove(run, id, to) { const P = run.pack; if (!P || !P.hand) return; const i = P.hand.indexOf(id); if (i < 0) return; P.hand.splice(i, 1); P.hand.splice(Math.max(0, Math.min(P.hand.length, to)), 0, id); }
  function openPack(run, i) {
    const c = canBuy(run, 'pack', i); if (c !== 'ok') return c; const o = run.shop.packs[i];
    run.gold -= o.p; o.sold = 1; fillPack(run, o.k); return 'ok';
  }
  function packPick(run, i) {
    const P = run.pack; if (!P) return 'no'; const o = P.opts[i]; if (o == null) return 'no';
    if (P.k === 'pr') { if (run.runes.includes(o)) return 'no'; if (run.runes.length >= slots(run)) return 'full'; gain(run, o); }
    if (P.k === 'pg') useCons(run, o, []);
    if (P.k === 'pp' && P.sel.some(x => armOf(run, x))) {
      const two = P.hand.filter(x => P.sel.includes(x)); if (o !== 'p_mort' || two.length !== 2 || !armCopy(run, two[0], two[1])) return 'sel';
      run.runes.slice().forEach(r => { if (RUNES[r].parch) RUNES[r].parch(run); });
    } else if (P.k === 'pp') { const r = useCons(run, o, P.hand.filter(id => P.sel.includes(id)).map(id => cardOf(run, id)).filter(Boolean)); if (r !== 'ok') return r; }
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
    if (f && !f.over && f.sel.some(x => armOf(run, x))) {
      const two = f.hand.filter(x => f.sel.includes(x)), cp = id === 'p_mort' && two.length === 2 ? armCopy(run, two[0], two[1]) : null; if (!cp) return 'sel';
      if (f.arm) delete f.arm[cp.gone]; f.hand[f.hand.indexOf(cp.gone)] = cp.id; f.pile = f.pile.filter(x => x !== cp.gone); f.sel = [];
      run.cons.splice(i, 1); run.runes.slice().forEach(r => { if (RUNES[r].parch) RUNES[r].parch(run); }); sortHand(run, f); return 'ok';
    }
    const r = useCons(run, id, f && !f.over ? selCards(run, f) : []); if (r === 'ok') { run.cons.splice(i, 1); if (f) f.sel = f.sel.filter(x => f.hand.includes(x)); } return r;
  }

  /* ---------- Bot (équilibrage) ---------- */
  function subsets(ids) { const out = []; const n = ids.length; for (let m = 1; m < (1 << n); m++) { let c = 0; for (let k = 0; k < n; k++) if (m & (1 << k)) c++; if (c > 5) continue; const s = []; for (let k = 0; k < n; k++) if (m & (1 << k)) s.push(ids[k]); out.push(s); } return out; }
  function botBest(run, f) { let best = null, bd = -1; for (const s of subsets(f.hand.slice(0, 10))) { if (!canPlay(run, f, s).ok) continue; const d = score(run, f, s).dmg; if (d > bd) { bd = d; best = s; } } return {sel: best || [], dmg: bd}; }
  function botFight(run) {
    const f = run.fight;
    while (!f.over) {
      if (!f.hand.length) { retreat(run, f); break; }
      const wq = f.hand.find(i => armOf(run, i));
      if (wq) { const b0 = botBest(run, f), M0 = ixOf(run), kp = armOf(run, wq).w === 'armor' ? f.hand.filter(i => M0.get(i) && !b0.sel.includes(i)).sort((x, y) => (M0.get(x).r || 0) - (M0.get(y).r || 0))[0] : null; if (b0.sel.length && armPlace(run, f, wq, kp != null ? kp : b0.sel[0])) continue; f.hand = f.hand.filter(i => i !== wq); if (!f.hand.length) { if (f.pile.length) { drawUp(run, f); continue; } retreat(run, f); break; } continue; }
      const b = botBest(run, f);
      if (b.dmg * Math.min(f.hands, 3) < f.foe.hp && f.discards > 0) {
        const M = ixOf(run), cs = f.hand.map(i => M.get(i)).filter(Boolean), bs = {}, br = {}; cs.forEach(c => { (bs[c.s] = bs[c.s] || []).push(c.id); (br[c.r] = br[c.r] || []).push(c.id); });
        const keepS = Object.values(bs).sort((a, b) => b.length - a.length)[0], keepR = Object.values(br).filter(a => a.length >= 2).flat();
        const keep = keepS.length >= 4 ? keepS : keepR.length ? keepR : keepS;
        f.sel = f.hand.filter(i => !keep.includes(i)).slice(0, 5); if (f.sel.length) { discard(run, f); continue; }
      }
      /* la Parade : contre le gros coup ou le coup dans le dos, ou quand la vie est basse */
      if (!f.pUsed) { const it = intent(run, f); if (it.t === 'big' || it.t === 'flee' || (it.t === 'atk' && run.hp <= it.v * 3)) parade(run, f); }
      f.sel = b.sel; if (!b.sel.length || !play(run, f)) retreat(run, f);
    }
  }
  function botShop(run) {
    const s = run.shop, fav = HK.slice().sort((a, b) => run.hl[b].n - run.hl[a].n)[0];
    if (s.rest && run.hp < run.hpMax * .6 && run.gold >= s.rest.p) rest(run);
    if (run.vOffer && run.vOffer.length && run.gold >= price(run, TUNE.vouch) + 8) buyVouch(run, 0);
    s.items.forEach((o, i) => { if (o.t === 'rune' && run.gold >= o.p + 2) buy(run, i); if (o.t === 'cons' && o.id === 'g_' + fav && run.gold >= o.p) buy(run, i); });
    for (let k = run.cons.length - 1; k >= 0; k--) if (CONS[run.cons[k]].kind === 'grim') { useCons(run, run.cons[k], []); run.cons.splice(k, 1); }
    s.packs.forEach((o, i) => { if (o.k === 'pr' && run.runes.length < slots(run) && run.gold >= o.p + 4 && openPack(run, i) === 'ok') { if (packPick(run, 0) !== 'ok') skipPack(run); } });
  }
  function botRun(seed, cls = 'g', o = {}) {
    const run = newRun({seed, cls, deck: o.deck, stake: o.stake, forme: o.forme, arm: o.arm, armor: o.armor, hero: o.hero, curse: o.curse, load: o.load, potion: o.potion}), maxAnte = o.maxAnte || TUNE.antes;
    while (!run.over) {
      while (nextFreePack(run)) { if (packPick(run, 0) !== 'ok') skipPack(run); }
      if (o.skip && run.kind === 0) { skip(run); continue; }
      startFight(run); botFight(run); if (run.over) break; if (run.ante >= maxAnte && run.kind === 2) break;
      next(run); botShop(run); leaveShop(run);
    }
    return {ante: run.ante, kind: run.kind, win: run.over === 'win', hp: run.hp, hurt: run.hurt, best: run.best, runes: run.runes.slice(), gold: run.gold, vo: run.vo.slice()};
  }

  return {FOES, RAID, raidDmg, raidOn, raidOut, botFight, botShop, ARMS, ARMORCAP, armorPct, armOf, armsOn, armsIn, armPlace, armNew, armCopy, GEMS, gemsOf, gemOn, gemPeek, CURSES, cursesOf, cursed, LOADS, POTIONS, CHAL, chalNew, SUITS, SK, BEATS, weakOf, RESO, WEAKX, RANKN, rankTxt, chipsOf, cardChips, isFace, ENH, EDI, SEAL, HANDS, HK, RUNES, RAR, GRIM, PARCH, CONS, MODS, BIOMES, PACKS, CLASSES, TUNE, VOUCH, DECKS, STAKES, TAGS,
    handVal, evalHand, hpOf, atkOf, biome, rollBoss, blinds, stats, price, unlocked, newRun, startFight, toggle, sortHand, moveCard, selCards, canPlay, score, resoOf, debuffed, intent, parade, play, retreat, stuck, discard, next, goEndless, newShop, canBuy, buy, buyVouch, sell, sellCons, sellPrice, move, moveRune, reroll, rest, leaveShop,
    skip, nextFreePack, openPack, packPick, packMove, skipPack, useCons, consUse, cardOf, slots, consSlots, active, flags, runeOff, cnt, rollRune, botRun, botBest};
})();
if (typeof module !== 'undefined') module.exports = RF;
