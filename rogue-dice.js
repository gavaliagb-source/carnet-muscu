/* Donjon roguelite (v11) : les 5 Dés Runiques. Module pur : faces, dés de départ, combinaisons et niveaux.
   Aucun accès au DOM ni au hasard : le moteur fournit les tirages.
   Une Épée joue une Attaque de base, un Bouclier joue une Parade : les Runes de la barre gardent donc tout leur sens. */
const RogueDice = (() => {
  const DICE = 5, SIDES = 6, ROLLS = 2, LEVEL_MAX = 9;
  /* 12.78.0 : sac de dés. Une run possède BAG dés au départ (entre BAG_MIN et BAG_MAX ensuite) ; à chaque tour on en pige DICE. Une run d'avant (5 dés) joue comme avant. */
  const BAG = 8, BAG_MIN = 5, BAG_MAX = 12;
  /* kind : la famille de la face, celle qui compte pour les combinaisons. x : sa force par rapport à la face simple. */
  const FACES = {
    epee: {kind: 'E', x: 1, name: ['Épée', 'Sword'], desc: ['Une Attaque de base.', 'One Basic attack.']},
    bouclier: {kind: 'B', x: 1, name: ['Bouclier', 'Shield'], desc: ['Une Parade : du Bouclier pour ce tour.', 'One Parry: Shield for this turn.']},
    surcharge: {kind: 'S', x: 1, name: ['Éclair', 'Bolt'], desc: ['Ne frappe pas : remplit ta jauge de Compétence de 1. La jauge se garde d’un tour à l’autre. Pleine, tu lances ta Compétence de classe quand tu veux.', 'Does not hit: fills your Skill gauge by 1. The gauge carries over from turn to turn. When full, you fire your Class skill whenever you like.']},
    or: {kind: 'O', x: 1, name: ['Or', 'Gold'], desc: ['+3 Or de run.', '+3 run Gold.']},
    poison: {kind: 'P', x: 1, name: ['Poison', 'Poison'], desc: ['Empoisonne l’ennemi : il perd des PV à chaque fin de tour, sans tenir compte de sa Garde. Le Poison se cumule et ne baisse pas.', 'Poisons the enemy: it loses HP at every end of turn, ignoring its Guard. Poison stacks and does not wear off.']},
    /* Faces spéciales : seulement par un Booster de Faces */
    epee2: {kind: 'E', x: 2, special: true, name: ['Double Épée', 'Twin Sword'], desc: ['Une Attaque de base qui fait ×2 dégâts.', 'One Basic attack dealing ×2 damage.']},
    epineux: {kind: 'B', x: 1, thorns: true, special: true, name: ['Bouclier Épineux', 'Spiked Shield'], desc: ['Une Parade, et chaque coup ennemi de ce tour lui renvoie des dégâts.', 'One Parry, and every enemy hit this turn deals damage back to it.']},
    surcharge2: {kind: 'S', x: 2, special: true, name: ['Éclair ×2', 'Bolt ×2'], desc: ['Remplit ta jauge de Compétence de 2.', 'Fills your Skill gauge by 2.']},
    poison2: {kind: 'P', x: 2, special: true, name: ['Poison+', 'Poison+'], desc: ['Deux fois plus de Poison.', 'Twice as much Poison.']},
    lingot: {kind: 'O', x: 3, special: true, name: ['Lingot d’Or', 'Gold Ingot'], desc: ['+9 Or de run.', '+9 run Gold.']},
    /* v12.15 : le Joker devient le Caméléon (même identifiant, pour les runs en cours), face rare */
    joker: {kind: 'J', x: 1, special: true, rare: true, name: ['Caméléon', 'Chameleon'], desc: ['Compte comme la meilleure face possible pour compléter une combinaison (Paire, Brelan, Full, Carré).', 'Counts as the best possible face to complete a combination (Pair, Three of a kind, Full house, Four of a kind).']},
    /* Faces à synergie (v12.1), par un Booster de Faces. copy : prend la face du dé de gauche. grow : dégâts gagnés à chaque fois qu'elle est jouée. recoil : part des PV max perdue. */
    echo: {kind: 'X', x: 1, copy: true, special: true, name: ['Face Écho', 'Echo face'], desc: ['Copie la face du dé juste à sa gauche, y compris pour les combinaisons. Sur le dé n° 1, elle copie le dé n° 5.', 'Copies the face of the die just to its left, combinations included. On die no. 1, it copies die no. 5.']},
    croissance: {kind: 'E', x: 1, grow: 6, special: true, name: ['Face Croissance', 'Growth face'], desc: ['Une Attaque de base qui gagne +6 dégâts à chaque fois qu’elle est jouée, jusqu’à la fin du combat.', 'One Basic attack that gains +6 damage every time it is played, until the end of the fight.']},
    berserk: {kind: 'E', x: 2.5, recoil: .05, special: true, name: ['Face Berserk', 'Berserk face'], desc: ['Une Attaque de base qui fait ×2,5 dégâts, mais tu perds 5 % de tes PV max (jamais en dessous de 1 PV).', 'One Basic attack dealing ×2.5 damage, but you lose 5% of your max HP (never below 1 HP).']},
    /* v12.15 : faces rares, seulement dans les Boosters de Faces de la Boutique (jamais en butin de combat ni par l'Arcane de la Mue).
       mirror : copie la face, le Matériau et le Sceau du dé juste à sa gauche (en position 1, celui du dé n° 2). */
    miroir: {kind: 'X', x: 1, copy: true, mirror: true, special: true, rare: true, name: ['Face Miroir', 'Mirror face'], desc: ['Copie la face, le Matériau et le Sceau du dé juste à sa gauche. Sur le dé n° 1, elle copie le dé n° 2.', 'Copies the face, Material and Seal of the die just to its left. On die no. 1, it copies die no. 2.']},
    sanglante: {kind: 'E', x: 3, recoil: .05, special: true, rare: true, name: ['Face Sanglante', 'Bloody face'], desc: ['Une Attaque de base qui fait ×3 dégâts, mais tu perds 5 % de tes PV max quand elle est jouée (jamais en dessous de 1 PV).', 'One Basic attack dealing ×3 damage, but you lose 5% of your max HP when it is played (never below 1 HP).']},
    /* 12.80.0 : Soin (famille H) : rend des PV à toi ou à ton familier, au choix. Faces du familier (famille F, seulement sur le dé du familier) :
       Ordre (il fait son action tout de suite), Morsure (il frappe, plus fort s'il a beaucoup de PV), Garde (il encaisse à ta place tout le prochain tour ennemi). Sans familier debout, une face F ne fait rien. */
    soin: {kind: 'H', x: 1, special: true, name: ['Soin', 'Heal'], desc: ['Rend 6 % de tes PV max, à toi ou à ton familier : touche le bouton Soin pour choisir.', 'Restores 6% of your max HP, to you or your familiar: tap the Heal button to choose.']},
    ordre: {kind: 'F', x: 1, fam: 'order', name: ['Ordre', 'Command'], desc: ['Ton familier fait son action tout de suite, sans attendre.', 'Your familiar acts right away, without waiting.']},
    morsure: {kind: 'F', x: 1, fam: 'bite', name: ['Morsure', 'Bite'], desc: ['Ton familier frappe. Plus il a de PV, plus il frappe fort.', 'Your familiar strikes. The more HP it has, the harder it hits.']},
    garde: {kind: 'F', x: 1, fam: 'guard', name: ['Garde du familier', 'Familiar guard'], desc: ['Ton familier encaisse à ta place tout ce qui passe ton Bouclier au prochain tour ennemi.', 'Your familiar takes for you everything that gets past your Shield on the next enemy turn.']},
    /* Face Vide (v12) : posée par une Malédiction ennemie pour un tour. Elle ne fait rien et ne compte dans aucune combinaison. */
    vide: {kind: 'V', x: 0, curse: true, name: ['Face Vide', 'Void face'], desc: ['Maudite pour ce tour : elle ne fait rien et ne compte dans aucune combinaison.', 'Cursed for this turn: it does nothing and counts in no combination.']}
  };
  /* Matériaux (v12.1) : le corps du dé. Un seul par dé, pour toute la run. x : multiplicateur de la valeur de la face.
     shatter : chance de se briser, tirée une seule fois par Lancer de barre (v12.5.2 : le dé perd alors son Matériau et redevient un dé normal). shield : Bouclier donné si le dé est verrouillé. fixed : jamais relancé. */
  const MATS = {
    verre: {x: 2, shatter: .15, name: ['Dé en Verre', 'Glass die'], desc: ['La valeur de sa face est ×2. Après chaque Lancer de barre où il est joué, 15 % de chances de se briser : il perd son Verre et redevient un dé normal pour le reste de la run.', 'Its face is worth ×2. After each Bar launch where it is played, 15% chance to shatter: it loses its Glass and becomes a normal die again for the rest of the run.']},
    acier: {x: 1, shield: 15, name: ['Dé d’Acier', 'Steel die'], desc: ['S’il est verrouillé quand tu lances la barre : +15 Bouclier, en plus de sa face.', 'If it is locked when you launch the bar: +15 Shield, on top of its face.']},
    lourd: {x: 1.5, fixed: true, name: ['Dé Lourd', 'Heavy die'], desc: ['Sa face vaut +50 %, mais il reste sur son premier jet : impossible de le relancer.', 'Its face is worth +50%, but it stays on its first roll: it cannot be rerolled.']}
  };
  const matX = mat => MATS[mat] ? MATS[mat].x : 1;
  /* v12.9 : Sceaux de face. Un seul par face, cumulable avec un Matériau. rouge : la face se déclenche 1 fois de plus quand elle est jouée.
     or : +4 Or de run quand elle est jouée. violet : la 1re fois du combat où elle est jouée ou relancée, elle donne un Arcane. */
  const SEALS = {
    rouge: {color: '#ef4444', again: 1, name: ['Sceau Rouge', 'Red Seal'], desc: ['Quand cette face est jouée, elle se déclenche 1 fois de plus.', 'When this face is played, it triggers 1 more time.']},
    or: {color: '#ffc857', gold: 4, name: ['Sceau Or', 'Gold Seal'], desc: ['Quand cette face est jouée : +4 Or de run.', 'When this face is played: +4 run Gold.']},
    violet: {color: '#c084fc', arcana: 1, name: ['Sceau Violet', 'Purple Seal'], desc: ['La 1re fois du combat où cette face est jouée ou relancée, tu gagnes un Arcane au hasard (s’il te reste une place).', 'The 1st time in a fight this face is played or rerolled, you gain a random Arcanum (if you have a free slot).']}
  };
  /* Grille 5 dés × 6 faces (Matériaux ou Sceaux par face), nettoyée : toute valeur inconnue devient null */
  const grid = (g, table, n) => Array.from({length: Math.min(BAG_MAX, Math.max(DICE, n || 0, Array.isArray(g) ? g.length : 0))}, (_, k) => Array.from({length: SIDES}, (_, s) => { const v = Array.isArray(g) && Array.isArray(g[k]) ? g[k][s] : null; return table[v] ? v : null; }));
  /* Les faces réellement jouées : une Face Écho prend la face du dé à sa gauche (en chaîne s'il le faut). Cinq Échos ne copient rien.
     v12.15 : une Face Miroir regarde aussi à sa gauche, sauf en position 1 où elle regarde le dé n° 2. source(hand, i) : le dé copié. */
  const source = (hand, i) => { const n = hand.length; return FACES[hand[i]] && FACES[hand[i]].mirror ? (i === 0 ? Math.min(1, n - 1) : i - 1) : (i - 1 + n) % n; };
  /* Le dé d'origine d'une face copiée (lui-même s'il ne copie rien). -1 : la chaîne tourne en rond, la face ne vaut rien. */
  function origin(hand, i) {
    const n = (hand || []).length, copy = f => !!(FACES[f] && FACES[f].copy);
    let j = i, steps = 0; while (copy(hand[j]) && steps < n) { j = source(hand, j); steps++; }
    return copy(hand[j]) ? -1 : j;
  }
  function resolve(hand) {
    return (hand || []).map((f, i) => { const j = origin(hand, i); return j < 0 ? 'vide' : hand[j]; });
  }
  const KINDS = {E: 'epee', B: 'bouclier', S: 'surcharge', O: 'or', P: 'poison', H: 'soin', F: 'morsure'};
  const SPECIAL = Object.keys(FACES).filter(id => FACES[id].special);
  /* v12.15 : faces courantes (butins, Arcane de la Mue) et faces rares (Boosters de la Boutique seulement) */
  const COMMON = SPECIAL.filter(id => !FACES[id].rare), RARE = SPECIAL.filter(id => FACES[id].rare);
  /* Les 6 faces d'un dé, selon le Deck de départ */
  const DECK_FACES = {
    aventurier: ['epee', 'epee', 'bouclier', 'bouclier', 'surcharge', 'or'],
    chasseur: ['epee', 'epee', 'bouclier', 'surcharge', 'surcharge', 'or'],
    alchimiste: ['epee', 'poison', 'bouclier', 'bouclier', 'surcharge', 'poison'],
    marchand: ['epee', 'epee', 'bouclier', 'bouclier', 'or', 'or'],
    /* v12.13 : les 3 classes à débloquer jouent les dés classiques */
    forgeron: ['epee', 'epee', 'bouclier', 'bouclier', 'surcharge', 'or'],
    occultiste: ['epee', 'epee', 'bouclier', 'bouclier', 'surcharge', 'or'],
    parieur: ['epee', 'epee', 'bouclier', 'bouclier', 'surcharge', 'or']
  };
  /* 12.78.0 : types de dés du sac. classique = les 6 faces du Deck de la run. Les autres s'ajoutent au sac (butin d'Élite, Boutique). risk : dé qui blesse son porteur. */
  const TYPES = {
    classique: {color: '#c9cfd9', name: ['Dé classique', 'Classic die'], desc: ['Les 6 faces de ton Deck : un peu de tout.', 'Your Deck’s 6 faces: a bit of everything.']},
    lame: {color: '#ef6b6b', faces: ['epee', 'epee', 'epee', 'epee', 'bouclier', 'surcharge'], name: ['Dé Lame', 'Blade die'], desc: ['4 Épées, 1 Bouclier, 1 Éclair. Attaque fiable.', '4 Swords, 1 Shield, 1 Bolt. Reliable attack.']},
    rempart: {color: '#7dd3fc', faces: ['bouclier', 'bouclier', 'bouclier', 'bouclier', 'epee', 'surcharge'], name: ['Dé Rempart', 'Rampart die'], desc: ['4 Boucliers, 1 Épée, 1 Éclair. Défense fiable.', '4 Shields, 1 Sword, 1 Bolt. Reliable defence.']},
    eclair: {color: '#f5b942', faces: ['surcharge', 'surcharge', 'surcharge', 'epee', 'epee', 'bouclier'], name: ['Dé Éclair', 'Bolt die'], desc: ['3 Éclairs, 2 Épées, 1 Bouclier. Charge ta Compétence.', '3 Bolts, 2 Swords, 1 Shield. Charges your Skill.']},
    fortune: {color: '#ffc857', faces: ['or', 'or', 'or', 'epee', 'epee', 'bouclier'], name: ['Dé Fortune', 'Fortune die'], desc: ['3 Or, 2 Épées, 1 Bouclier. Enrichit la run, faible en combat.', '3 Gold, 2 Swords, 1 Shield. Feeds the run, weak in a fight.']},
    venin: {color: '#8fd05a', faces: ['poison', 'poison', 'poison', 'epee', 'epee', 'bouclier'], name: ['Dé Venin', 'Venom die'], desc: ['3 Poisons, 2 Épées, 1 Bouclier. Dégâts dans la durée.', '3 Poisons, 2 Swords, 1 Shield. Damage over time.']},
    maudit: {color: '#c084fc', risk: true, faces: ['berserk', 'berserk', 'berserk', 'sanglante', 'epee', 'epee'], name: ['Dé Maudit', 'Cursed die'], desc: ['3 Berserk (×2,5), 1 Sanglante (×3), 2 Épées. Très fort, mais 4 faces te coûtent 5 % de tes PV max.', '3 Berserk (×2.5), 1 Bloody (×3), 2 Swords. Very strong, but 4 faces cost you 5% of your max HP.']}
  };
  /* 12.80.0 : le dé du familier, un par sorte de familier (FAM_DIE). Il entre dans le sac au départ de la run et ne se gagne ni ne s'achète. */
  Object.assign(TYPES, {
    croc: {color: '#f0a060', fam: 'damage', faces: ['morsure', 'morsure', 'ordre', 'epee', 'epee', 'bouclier'], name: ['Dé du familier', 'Familiar die'], desc: ['2 Morsures, 1 Ordre, 2 Épées, 1 Bouclier.', '2 Bites, 1 Command, 2 Swords, 1 Shield.']},
    carapace: {color: '#f0a060', fam: 'break', faces: ['garde', 'garde', 'ordre', 'epee', 'bouclier', 'bouclier'], name: ['Dé du familier', 'Familiar die'], desc: ['2 Gardes du familier, 1 Ordre, 1 Épée, 2 Boucliers.', '2 Familiar guards, 1 Command, 1 Sword, 2 Shields.']},
    baume: {color: '#f0a060', fam: 'heal', faces: ['soin', 'soin', 'ordre', 'epee', 'bouclier', 'surcharge'], name: ['Dé du familier', 'Familiar die'], desc: ['2 Soins, 1 Ordre, 1 Épée, 1 Bouclier, 1 Éclair.', '2 Heals, 1 Command, 1 Sword, 1 Shield, 1 Bolt.']}
  });
  const FAM_DIE = {damage: 'croc', break: 'carapace', heal: 'baume'};
  const TYPE_IDS = Object.keys(TYPES).filter(id => TYPES[id].faces && !TYPES[id].fam);
  const forDeck = (deck, n = DICE) => Array.from({length: n}, () => (DECK_FACES[deck] || DECK_FACES.aventurier).slice());
  /* ROGUE_BAG : crochet des tests navigateur (5 = dés fixes d'avant le sac) */
  const bagFor = deck => forDeck(deck, Math.min(BAG_MAX, Math.max(DICE, (typeof globalThis !== 'undefined' && +globalThis.ROGUE_BAG) || BAG)));
  /* v12.7.6 : répartition des 6 faces d'un dé sur un cube, la face `front` devant. Renvoie [devant, dos, droite, gauche, dessus, dessous].
     On essaie les 120 rangements des 5 autres faces et on garde le meilleur. Par ordre d'importance :
     1) les trois faces visibles à l'arrêt (devant, dessus, flanc droit) montrent trois icônes différentes, autant que le dé le permet ;
     2) comme sur un vrai dé, deux faces identiques vont en vis-à-vis (devant/dos, droite/gauche, dessus/dessous) ;
     3) le moins possible de faces identiques côte à côte sur le reste du cube. À égalité, le premier rangement trouvé gagne : le résultat est stable. */
  function cubeLayout(list, front) {
    const rest = (list || []).slice(), at = rest.indexOf(front);
    if (at >= 0) rest.splice(at, 1);
    while (rest.length < 5) rest.push(front);
    rest.length = 5;
    /* indices : 0 devant, 1 dos, 2 droite, 3 gauche, 4 dessus, 5 dessous */
    const OPP = [[0, 1], [2, 3], [4, 5]], ADJ = [];
    for (let a = 0; a < 6; a++) for (let b = a + 1; b < 6; b++) if (!OPP.some(([x, y]) => x === a && y === b)) ADJ.push([a, b]);
    const score = c => (c[4] === c[0] ? 1000 : 0) + (c[2] === c[0] ? 1000 : 0) + (c[4] === c[2] ? 1000 : 0) + ADJ.reduce((n, [a, b]) => n + (c[a] === c[b] ? 10 : 0), 0) - OPP.reduce((n, [a, b]) => n + (c[a] === c[b] ? 3 : 0), 0);
    let best = null, bestScore = Infinity;
    const walk = (left, placed) => {
      if (!left.length) { const c = [front, ...placed], s = score(c); if (s < bestScore) { bestScore = s; best = c; } return; }
      const seen = new Set();
      for (let k = 0; k < left.length; k++) { if (seen.has(left[k])) continue; seen.add(left[k]); walk([...left.slice(0, k), ...left.slice(k + 1)], [...placed, left[k]]); }
    };
    walk(rest, []);
    return best;
  }
  /* v12.9 : même répartition, mais en numéros de face (0 à 5) : chaque face du cube sait quelle face du dé elle montre, donc quel Matériau
     et quel Sceau afficher. front = numéro de la face tirée. Renvoie [devant, dos, droite, gauche, dessus, dessous]. */
  function cubeSides(list, front) {
    const faces = (list || []).slice(0, SIDES), at = front >= 0 && front < faces.length ? front : 0, ids = cubeLayout(faces, faces[at]), left = faces.map((_, k) => k).filter(k => k !== at);
    return [at, ...ids.slice(1).map(id => { const k = left.findIndex(s => faces[s] === id), s = k >= 0 ? left.splice(k, 1)[0] : left.length ? left.shift() : at; return s; })];
  }
  const valid = dice => Array.isArray(dice) && dice.length >= DICE && dice.length <= BAG_MAX && dice.every(d => Array.isArray(d) && d.length === SIDES && d.every(f => FACES[f] && !FACES[f].curse));

  /* Combinaisons, de la plus forte à la plus faible. base : multiplicateur au Niv. 1. step : gain par niveau de Sceau. */
  const COMBOS = {
    carre: {base: 3, step: .75, crit: true, name: ['Carré / Quinte', 'Four / Five of a kind'], desc: ['4 ou 5 faces identiques : ×# sur cette face et coup critique garanti.', '4 or 5 matching faces: ×# on that face and a guaranteed critical hit.']},
    full: {base: 2, step: .5, again: true, name: ['Full', 'Full house'], desc: ['3 + 2 : ×# sur les deux faces, et ta 1re Rune se déclenche une 2e fois.', '3 + 2: ×# on both faces, and your 1st Rune triggers a 2nd time.']},
    brelan: {base: 1.75, step: .4, name: ['Brelan', 'Three of a kind'], desc: ['3 faces identiques : ×# sur cette face.', '3 matching faces: ×# on that face.']},
    double: {base: 1.5, step: .3, name: ['Double Paire', 'Two pairs'], desc: ['2 + 2 : ×# sur les deux faces.', '2 + 2: ×# on both faces.']},
    paire: {base: 1.25, step: .25, name: ['Paire', 'Pair'], desc: ['2 faces identiques : ×# sur cette face.', '2 matching faces: ×# on that face.']}
  };
  const ORDER = Object.keys(COMBOS);
  const levelOf = (levels, id) => Math.max(1, Math.min(LEVEL_MAX, 1 + (((levels || {})[id]) | 0)));
  const multOf = (levels, id) => Math.round((COMBOS[id].base + COMBOS[id].step * (levelOf(levels, id) - 1)) * 100) / 100;
  /* +1 niveau sur une combinaison. null si elle est déjà au maximum. */
  function levelUp(levels, id) {
    if (!COMBOS[id] || levelOf(levels, id) >= LEVEL_MAX) return null;
    return {...(levels || {}), [id]: (((levels || {})[id]) | 0) + 1};
  }

  /* La meilleure combinaison d'un lancer. Les Jokers rejoignent le plus gros groupe.
     Retour : {id, level, mult, kinds: familles boostées, as: famille jouée par chaque dé, faces: face jouée par chaque dé (Échos résolus), size: taille du plus gros groupe, crit, again} */
  /* v12.14 : ease (Rune Boussole) : 2 faces identiques comptent comme un Brelan, 3 comme un Carré. Le Full et la Double Paire ne changent pas. eased : la combinaison a été facilitée. */
  function combo(hand, levels, ease = false) {
    const faces = resolve(hand), kinds = faces.map(f => (FACES[f] || FACES.epee).kind), count = {};
    for (const k of kinds) if (k !== 'J' && k !== 'V') count[k] = (count[k] || 0) + 1;
    const jokers = kinds.filter(k => k === 'J').length;
    /* À égalité de taille, l'ordre des familles départage toujours de la même façon */
    const groups = Object.entries(count).sort((a, b) => b[1] - a[1] || 'EBSPOHF'.indexOf(a[0]) - 'EBSPOHF'.indexOf(b[0]));
    const top = groups.length ? groups[0][0] : 'E';
    if (!groups.length) groups.push([top, 0]);
    groups[0][1] += jokers;
    const as = kinds.map(k => k === 'J' ? top : k), a = groups[0][1], b = groups[1] ? groups[1][1] : 0;
    const plain = a >= 4 ? 'carre' : a === 3 && b >= 2 ? 'full' : a === 3 ? 'brelan' : a === 2 && b === 2 ? 'double' : a === 2 ? 'paire' : null;
    const id = !ease ? plain : plain === 'brelan' ? 'carre' : plain === 'paire' ? 'brelan' : plain, eased = id !== plain;
    if (!id) return {id: null, level: 0, mult: 1, kinds: [], as, faces, size: a, crit: false, again: false};
    const two = id === 'full' || id === 'double';
    return {id, level: levelOf(levels, id), mult: multOf(levels, id), kinds: two ? [groups[0][0], groups[1][0]] : [groups[0][0]], as, faces, size: a, crit: !!COMBOS[id].crit, again: !!COMBOS[id].again, ...(eased ? {eased: true} : {})};
  }

  /* Remplace une face d'un dé (Booster de Faces). null si la demande n'a pas de sens. */
  function setFace(dice, die, side, face) {
    if (!valid(dice) || !FACES[face] || FACES[face].curse || !(die >= 0 && die < dice.length) || !(side >= 0 && side < SIDES)) return null;
    const next = dice.map(d => d.slice());
    next[die][side] = face;
    return next;
  }
  return {DICE, BAG, BAG_MIN, BAG_MAX, bagFor, TYPES, TYPE_IDS, FAM_DIE, SIDES, ROLLS, LEVEL_MAX, FACES, MATS, matX, resolve, origin, source, KINDS, SPECIAL, COMMON, RARE, DECK_FACES, COMBOS, ORDER, forDeck, cubeLayout, cubeSides, SEALS, grid, valid, levelOf, multOf, levelUp, combo, setFace};
})();

if (typeof module !== 'undefined') module.exports = RogueDice;
