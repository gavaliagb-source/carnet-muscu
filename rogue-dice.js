/* Donjon roguelite (v11) : les 5 Dés Runiques. Module pur : faces, dés de départ, combinaisons et niveaux.
   Aucun accès au DOM ni au hasard : le moteur fournit les tirages.
   Une Épée joue une Attaque de base, un Bouclier joue une Parade : les Runes de la barre gardent donc tout leur sens. */
const RogueDice = (() => {
  const DICE = 5, SIDES = 6, ROLLS = 2, LEVEL_MAX = 9;
  /* kind : la famille de la face, celle qui compte pour les combinaisons. x : sa force par rapport à la face simple. */
  const FACES = {
    epee: {kind: 'E', x: 1, name: ['Épée', 'Sword'], desc: ['Une Attaque de base.', 'One Basic attack.']},
    bouclier: {kind: 'B', x: 1, name: ['Bouclier', 'Shield'], desc: ['Une Parade : du Bouclier pour ce tour.', 'One Parry: Shield for this turn.']},
    surcharge: {kind: 'S', x: 1, name: ['Surcharge', 'Overload'], desc: ['+25 % de dégâts et +10 % de chance de critique ce tour. 2 Surcharges ou plus : ta Compétence de classe part.', '+25% damage and +10% critical chance this turn. 2 Overloads or more: your Class skill fires.']},
    or: {kind: 'O', x: 1, name: ['Or', 'Gold'], desc: ['+3 Or de run.', '+3 run Gold.']},
    poison: {kind: 'P', x: 1, name: ['Poison', 'Poison'], desc: ['Empoisonne l’ennemi : il perd des PV à chaque fin de tour, sans tenir compte de sa Garde. Le Poison se cumule et ne baisse pas.', 'Poisons the enemy: it loses HP at every end of turn, ignoring its Guard. Poison stacks and does not wear off.']},
    /* Faces spéciales : seulement par un Booster de Faces */
    epee2: {kind: 'E', x: 2, special: true, name: ['Double Épée', 'Twin Sword'], desc: ['Une Attaque de base qui fait ×2 dégâts.', 'One Basic attack dealing ×2 damage.']},
    epineux: {kind: 'B', x: 1, thorns: true, special: true, name: ['Bouclier Épineux', 'Spiked Shield'], desc: ['Une Parade, et chaque coup ennemi de ce tour lui renvoie des dégâts.', 'One Parry, and every enemy hit this turn deals damage back to it.']},
    surcharge2: {kind: 'S', x: 2, special: true, name: ['Surcharge ×2', 'Overload ×2'], desc: ['+50 % de dégâts et +20 % de chance de critique ce tour.', '+50% damage and +20% critical chance this turn.']},
    poison2: {kind: 'P', x: 2, special: true, name: ['Poison+', 'Poison+'], desc: ['Deux fois plus de Poison.', 'Twice as much Poison.']},
    lingot: {kind: 'O', x: 3, special: true, name: ['Lingot d’Or', 'Gold Ingot'], desc: ['+9 Or de run.', '+9 run Gold.']},
    joker: {kind: 'J', x: 1, special: true, name: ['Joker', 'Joker'], desc: ['Compte comme la face qu’il te faut pour compléter une combinaison.', 'Counts as whatever face you need to complete a combination.']},
    /* Face Vide (v12) : posée par une Malédiction ennemie pour un tour. Elle ne fait rien et ne compte dans aucune combinaison. */
    vide: {kind: 'V', x: 0, curse: true, name: ['Face Vide', 'Void face'], desc: ['Maudite pour ce tour : elle ne fait rien et ne compte dans aucune combinaison.', 'Cursed for this turn: it does nothing and counts in no combination.']}
  };
  const KINDS = {E: 'epee', B: 'bouclier', S: 'surcharge', O: 'or', P: 'poison'};
  const SPECIAL = Object.keys(FACES).filter(id => FACES[id].special);
  /* Les 6 faces d'un dé, selon le Deck de départ */
  const DECK_FACES = {
    aventurier: ['epee', 'epee', 'bouclier', 'bouclier', 'surcharge', 'or'],
    chasseur: ['epee', 'epee', 'bouclier', 'surcharge', 'surcharge', 'or'],
    alchimiste: ['epee', 'poison', 'bouclier', 'bouclier', 'surcharge', 'poison'],
    marchand: ['epee', 'epee', 'bouclier', 'bouclier', 'or', 'or']
  };
  const forDeck = deck => Array.from({length: DICE}, () => (DECK_FACES[deck] || DECK_FACES.aventurier).slice());
  const valid = dice => Array.isArray(dice) && dice.length === DICE && dice.every(d => Array.isArray(d) && d.length === SIDES && d.every(f => FACES[f] && !FACES[f].curse));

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
     Retour : {id, level, mult, kinds: familles boostées, as: famille jouée par chaque dé, size: taille du plus gros groupe, crit, again} */
  function combo(hand, levels) {
    const kinds = (hand || []).map(f => (FACES[f] || FACES.epee).kind), count = {};
    for (const k of kinds) if (k !== 'J' && k !== 'V') count[k] = (count[k] || 0) + 1;
    const jokers = kinds.filter(k => k === 'J').length;
    /* À égalité de taille, l'ordre des familles départage toujours de la même façon */
    const groups = Object.entries(count).sort((a, b) => b[1] - a[1] || 'EBSPO'.indexOf(a[0]) - 'EBSPO'.indexOf(b[0]));
    const top = groups.length ? groups[0][0] : 'E';
    if (!groups.length) groups.push([top, 0]);
    groups[0][1] += jokers;
    const as = kinds.map(k => k === 'J' ? top : k), a = groups[0][1], b = groups[1] ? groups[1][1] : 0;
    const id = a >= 4 ? 'carre' : a === 3 && b >= 2 ? 'full' : a === 3 ? 'brelan' : a === 2 && b === 2 ? 'double' : a === 2 ? 'paire' : null;
    if (!id) return {id: null, level: 0, mult: 1, kinds: [], as, size: a, crit: false, again: false};
    const two = id === 'full' || id === 'double';
    return {id, level: levelOf(levels, id), mult: multOf(levels, id), kinds: two ? [groups[0][0], groups[1][0]] : [groups[0][0]], as, size: a, crit: !!COMBOS[id].crit, again: !!COMBOS[id].again};
  }

  /* Remplace une face d'un dé (Booster de Faces). null si la demande n'a pas de sens. */
  function setFace(dice, die, side, face) {
    if (!valid(dice) || !FACES[face] || FACES[face].curse || !(die >= 0 && die < DICE) || !(side >= 0 && side < SIDES)) return null;
    const next = dice.map(d => d.slice());
    next[die][side] = face;
    return next;
  }
  return {DICE, SIDES, ROLLS, LEVEL_MAX, FACES, KINDS, SPECIAL, DECK_FACES, COMBOS, ORDER, forDeck, valid, levelOf, multOf, levelUp, combo, setFace};
})();

if (typeof module !== 'undefined') module.exports = RogueDice;
