/* Donjon roguelite (V1) : catalogue des 24 Runes et évaluateur pur.
   Règle centrale : à chaque action, on part de la valeur de base puis on parcourt les Runes de GAUCHE à DROITE.
   Une Rune d'addition ajoute au total courant, une Rune multiplicative multiplie le total courant : l'ordre compte.
   Aucun plafond de dégâts. Aucun accès au DOM, à l'horloge ni au hasard : tout est testable. */
const RogueRunes = (() => {
  const SLOTS = 4, MAX_SLOTS = 6;
  /* Éditions spéciales : un bonus posé sur la Rune, en plus de son effet. Il s'applique à chaque coup, à la place de la Rune dans la barre. */
  const EDITIONS = {
    or: {name: ['Dorée', 'Gilded'], add: 20, price: 30, desc: ['+# dégâts à chaque coup, en plus de son effet.', '+# damage on every hit, on top of its effect.']},
    prisme: {name: ['Prismatique', 'Prismatic'], mult: 1.5, price: 55, desc: ['×1,5 dégâts à chaque coup, en plus de son effet.', '×1.5 damage on every hit, on top of its effect.']},
    neg: {name: ['Négative', 'Negative'], slot: 1, price: 70, desc: ['+1 emplacement de Rune tant que tu la gardes.', '+1 Rune slot for as long as you keep it.']}
  };
  /* Nombre d'emplacements : 4, plus 1 par Rune Négative (6 au maximum) */
  const capacity = runes => Math.min(MAX_SLOTS, SLOTS + (runes || []).filter(r => r && r.ed === 'neg').length);
  /* Remet la barre à la bonne longueur. null si elle contient plus de Runes que d'emplacements. */
  function fit(runes) {
    const list = (runes || []).slice(), cap = capacity(list);
    if (list.filter(Boolean).length > cap) return null;
    while (list.length > cap) list.splice(list.lastIndexOf(null), 1);
    while (list.length < cap) list.push(null);
    return list;
  }
  /* v = valeur normale, p = valeur de la version « + » (bonus augmenté de 50 %) */
  const add = v => ({v, p: Math.round(v * 1.5)});
  const mul = m => ({v: m, p: Math.round((1 + (m - 1) * 1.5) * 1000) / 1000});
  const R = (id, fr, en, rarity, price, arch, val, descFr, descEn, lockFr, lockEn) =>
    ({id, name: [fr, en], rarity, price, arch, ...val, desc: [descFr, descEn], locked: !!lockFr, unlock: lockFr ? [lockFr, lockEn] : null});
  const CATALOG = [
    R('echo', 'Rune d’Écho', 'Echo Rune', 'common', 50, 'echo', {v: 1, p: 2},
      'Ta 1re Attaque de base de chaque tour se déclenche # fois de plus.', 'Your 1st Basic attack each turn triggers # more time(s).'),
    R('surcharge', 'Rune Surcharge', 'Overload Rune', 'common', 55, 'echo', add(12),
      '+# dégâts pour chaque attaque déjà jouée ce tour.', '+# damage for each attack already played this turn.'),
    R('tempo', 'Rune Tempo', 'Tempo Rune', 'rare', 85, 'echo', mul(1.35),
      'Chaque attaque jouée ce tour multiplie les dégâts de la suivante par ×#.', 'Each attack played this turn multiplies the next one by ×#.'),
    R('metronome', 'Rune Métronome', 'Metronome Rune', 'rare', 90, 'echo', {v: 0, p: 10},
      'Si tu joues exactement 3 actions dans un tour, gagne +1 PA au tour suivant.', 'If you play exactly 3 actions in a turn, gain +1 AP next turn.'),
    R('miroir', 'Rune Miroir', 'Mirror Rune', 'epic', 130, 'echo', {v: 0, p: 1},
      'Copie intégralement l’effet de la Rune placée immédiatement à sa droite.', 'Fully copies the effect of the Rune immediately to its right.',
      'Jouer 4 actions en un seul tour', 'Play 4 actions in a single turn'),
    R('tempete', 'Rune Tempête d’acier', 'Steel Storm Rune', 'epic', 140, 'echo', add(15),
      'Chaque fois qu’une attaque se redéclenche, toutes tes attaques gagnent +# dégâts pour le combat.', 'Each time an attack retriggers, all your attacks gain +# damage for the fight.',
      'Déclencher 5 attaques en un seul tour', 'Trigger 5 attacks in a single turn'),
    R('rempart', 'Rune Rempart', 'Rampart Rune', 'common', 45, 'fort', add(10),
      '+# Bouclier sur chaque Parade.', '+# Shield on each Parry.'),
    R('epines', 'Rune Épines', 'Thorns Rune', 'common', 50, 'fort', {v: .5, p: .75},
      'Quand tu encaisses un coup avec du Bouclier, renvoie #% de ton Bouclier en dégâts.', 'When you take a hit with Shield up, deal #% of your Shield back as damage.'),
    R('bastion', 'Rune Bastion', 'Bastion Rune', 'rare', 95, 'fort', {v: 0, p: 5},
      'Ton Bouclier ne disparaît plus à la fin du tour : il s’accumule.', 'Your Shield no longer fades at end of turn: it stacks.'),
    R('belier', 'Rune Bouclier-Bélier', 'Shield-Ram Rune', 'rare', 90, 'fort', {v: 1, p: 1.5},
      'Ton Attaque d’arme ajoute #% de ton Bouclier actuel à ses dégâts.', 'Your Weapon attack adds #% of your current Shield to its damage.'),
    R('contre', 'Rune Contre-maître', 'Countermaster Rune', 'epic', 125, 'fort', mul(2.5),
      'Tes Ripostes de Parade parfaite font ×# dégâts et doublent ton Bouclier actuel.', 'Your Perfect-Parry Ripostes deal ×# damage and double your current Shield.',
      'Terminer un combat avec 60 de Bouclier ou plus', 'Finish a fight with 60 or more Shield'),
    R('citadelle', 'Rune Citadelle', 'Citadel Rune', 'epic', 135, 'fort', mul(1.8),
      'Si ton Bouclier dépasse 50, toutes tes attaques font ×# dégâts.', 'If your Shield is above 50, all your attacks deal ×# damage.',
      'Réussir 3 Parades parfaites en une run', 'Land 3 Perfect Parries in one run'),
    R('lame', 'Rune Lame crantée', 'Serrated Blade Rune', 'common', 50, 'bleed', add(6),
      'Tes Attaques de base appliquent # de Saignement.', 'Your Basic attacks apply # Bleed.'),
    R('plaie', 'Rune Plaie ouverte', 'Open Wound Rune', 'common', 55, 'bleed', add(20),
      '+# dégâts contre les ennemis qui saignent.', '+# damage against bleeding enemies.'),
    R('sanguinaire', 'Rune Sanguinaire', 'Bloodthirst Rune', 'rare', 90, 'bleed', mul(1.5),
      'Si l’ennemi saigne, tes attaques font ×# dégâts.', 'If the enemy is bleeding, your attacks deal ×# damage.'),
    R('hemorragie', 'Rune Hémorragie', 'Hemorrhage Rune', 'rare', 95, 'bleed', {v: 2, p: 3},
      'Ton Attaque d’arme multiplie par # le Saignement actuel de l’ennemi.', 'Your Weapon attack multiplies the enemy’s current Bleed by #.'),
    R('vampire', 'Rune Vampire', 'Vampire Rune', 'epic', 130, 'bleed', {v: .1, p: .15},
      'Le Saignement se déclenche à chaque attaque (en plus de la fin de tour) et te soigne de #% de ses dégâts.', 'Bleed triggers on every attack (as well as end of turn) and heals you for #% of its damage.',
      'Cumuler 60 de Saignement ou plus sur un ennemi', 'Stack 60 or more Bleed on one enemy'),
    R('faucheuse', 'Rune Faucheuse', 'Reaper Rune', 'epic', 140, 'bleed', {v: .25, p: .375},
      'Chaque fois que le Saignement se déclenche, il augmente de #% au lieu de diminuer.', 'Each time Bleed triggers, it grows by #% instead of shrinking.',
      'Tuer un Boss uniquement avec des dégâts de Saignement', 'Kill a Boss with Bleed damage only'),
    R('lingot', 'Rune Lingot', 'Ingot Rune', 'common', 50, 'gold', add(2),
      '+# dégâts par tranche de 20 Or en ta possession.', '+# damage per 20 Gold you hold.'),
    R('midas', 'Rune Midas', 'Midas Rune', 'rare', 85, 'gold', {v: 15, p: 22},
      'Chaque coup critique te rapporte +# Or immédiatement.', 'Each critical hit earns you +# Gold right away.'),
    R('critique', 'Rune Critique affûté', 'Honed Critical Rune', 'common', 50, 'gold', {v: .15, p: .22, cm: 2.2, cmp: 2.3},
      '+#% de chance de critique ; tes critiques font ×2,2 au lieu de ×2.', '+#% critical chance; your crits deal ×2.2 instead of ×2.'),
    R('familier', 'Rune Lien du Familier', 'Familiar Bond Rune', 'rare', 85, 'gold', {v: 12, p: 18, m: 1.5, mp: 1.75},
      'Chaque fois que ton familier agit, gagne +# Bouclier et ta prochaine attaque fait ×1,5.', 'Each time your familiar acts, gain +# Shield and your next attack deals ×1.5.'),
    R('dette', 'Rune Dette d’Or', 'Gold Debt Rune', 'epic', 120, 'gold', mul(2),
      '×# dégâts si tu as fait au moins 1 relance de boutique avant ce combat.', '×# damage if you rerolled a shop at least once before this fight.',
      'Dépenser 250 Or ou plus dans une seule boutique', 'Spend 250 or more Gold in a single shop'),
    R('titan', 'Rune Titan', 'Titan Rune', 'epic', 150, 'gold', mul(2),
      'Multiplie tes dégâts par ×#, mais chaque Attaque d’arme te coûte 10 % de tes PV actuels.', 'Multiplies your damage by ×#, but each Weapon attack costs 10% of your current HP.',
      'Faire 1 000 dégâts ou plus en un seul coup', 'Deal 1,000 or more damage in a single hit')
  ];
  const BY_ID = Object.fromEntries(CATALOG.map(r => [r.id, r]));
  const get = id => BY_ID[id] || null;
  const val = (rune, key = 'v') => { const d = BY_ID[rune.id]; return rune.plus ? d[key === 'v' ? 'p' : key + 'p'] : d[key]; };
  /* Les bonus fixes suivent le héros : « +12 dégâts » est écrit pour 20 dégâts de base et grandit avec les dégâts du joueur (d),
     « +10 Bouclier » grandit avec sa Parade (s). Sans échelle (1), on retrouve les valeurs du catalogue. */
  const FLAT = {surcharge: 'd', tempete: 'd', plaie: 'd', lingot: 'd', lame: 'd', rempart: 's', familier: 's', metronome: 's', bastion: 's'};
  const amount = (rune, scale = {}) => { const v = val(rune), k = FLAT[rune.id] === 'd' ? scale.d : FLAT[rune.id] === 's' ? scale.s : 0; return k ? Math.round(v * k) : v; };

  /* Liste des Runes qui agissent vraiment, dans l'ordre. Le Miroir prend l'identité de la Rune à sa droite.
     Un Miroir « + » copie sa voisine en version « + ». Une Rune désactivée (Dévoreur) est inerte et ne se copie pas. */
  function effective(slots, disabledSlot = -1) {
    const list = (slots || []).slice(0, MAX_SLOTS);
    const resolve = (i, depth) => {
      const r = list[i];
      if (!r || i === disabledSlot || !BY_ID[r.id]) return null;
      if (r.id !== 'miroir') return {id: r.id, plus: !!r.plus};
      if (depth > MAX_SLOTS) return null;
      const right = resolve(i + 1, depth + 1);
      return right && {id: right.id, plus: right.plus || !!r.plus};
    };
    return list.map((r, slot) => { const e = resolve(slot, 0); return e && {...e, slot, mirror: r.id === 'miroir'}; }).filter(Boolean);
  }
  const count = (eff, id) => eff.filter(r => r.id === id).length;
  const sum = (eff, id, key = 'v', scale) => eff.filter(r => r.id === id).reduce((a, r) => a + (key === 'v' ? amount(r, scale) : val(r, key)), 0);
  const prod = (eff, id, key = 'v') => eff.filter(r => r.id === id).reduce((a, r) => a * val(r, key), 1);

  /* Évalue UNE action. ctx décrit la situation au moment du coup :
     {kind: 'damage'|'shield', action: 'basic'|'skill'|'weapon'|'riposte'|'parry', base, hitsThisTurn, tempo (bool),
      retriggers, shield, enemyBleed, gold, famCharge (bool), rerolled (bool), critChance, scale: {d, s}}
     Retour : {total, critChance, critMult, steps[], used: {famCharge}} — steps sert aux animations (une entrée par Rune qui a agi). */
  function evaluate(slots, ctx, disabledSlot = -1) {
    const eff = effective(slots, disabledSlot);
    let total = ctx.base, critChance = ctx.critChance || 0, critMult = 2, usedFam = false;
    const steps = [];
    const plus = (r, n) => { if (!n) return; total += n; steps.push({slot: r.slot, id: r.id, op: '+', value: n, total}); };
    const times = (r, m) => { if (m === 1) return; total *= m; steps.push({slot: r.slot, id: r.id, op: '×', value: m, total}); };
    const attack = ctx.kind === 'damage', scale = ctx.scale || {}, kd = scale.d || 1, ks = scale.s || 1;
    for (const r of eff) {
      const v = amount(r, scale);
      if (!attack) { if (r.id === 'rempart' && ctx.action === 'parry') plus(r, v); continue; }
      const ed = (slots[r.slot] || {}).ed, before = steps.length;
      switch (r.id) {
        case 'surcharge': plus(r, v * (ctx.hitsThisTurn || 0)); break;
        case 'tempo': if (ctx.tempo) times(r, v); break;
        case 'tempete': plus(r, v * (ctx.retriggers || 0)); break;
        case 'belier': if (ctx.action === 'weapon') plus(r, Math.round(v * (ctx.shield || 0) * kd / ks)); break;
        case 'contre': if (ctx.action === 'riposte') times(r, v); break;
        case 'citadelle': if ((ctx.shield || 0) > Math.round(50 * ks)) times(r, v); break;
        case 'plaie': if (ctx.enemyBleed > 0) plus(r, v); break;
        case 'sanguinaire': if (ctx.enemyBleed > 0) times(r, v); break;
        case 'lingot': plus(r, v * Math.floor((ctx.gold || 0) / 20)); break;
        case 'critique': critChance += v; critMult = Math.max(critMult, val(r, 'cm')); steps.push({slot: r.slot, id: r.id, op: 'crit', value: v, total}); break;
        case 'familier': if (ctx.famCharge) { times(r, val(r, 'm')); usedFam = true; } break;
        case 'dette': if (ctx.rerolled) times(r, v); break;
        case 'titan': times(r, v); break;
      }
      if (ed === 'or') plus(r, Math.round(EDITIONS.or.add * kd));
      else if (ed === 'prisme') times(r, EDITIONS.prisme.mult);
      if ((ed === 'or' || ed === 'prisme') && steps.length > before) steps[steps.length - 1].ed = ed;
    }
    return {total, critChance: Math.min(1, critChance), critMult, steps, used: {famCharge: usedFam}};
  }

  /* 12.4k, 1.2M, 3.4Md… : lisible même quand un combo explose */
  function fmt(n) {
    n = Math.round(n);
    const units = [[1e12, 'T'], [1e9, 'Md'], [1e6, 'M'], [1e3, 'k']];
    for (const [size, unit] of units) {
      if (Math.abs(n) >= size) { const x = n / size; return (x >= 100 ? Math.round(x) : Math.round(x * 10) / 10) + unit; }
    }
    return String(n);
  }

  const price = rune => { const d = BY_ID[rune.id]; return Math.round(d.price * (rune.plus ? 1.5 : 1)) + (EDITIONS[rune.ed] ? EDITIONS[rune.ed].price : 0); };
  const starters = () => CATALOG.filter(r => !r.locked).map(r => r.id);
  return {SLOTS, MAX_SLOTS, EDITIONS, capacity, fit, CATALOG, FLAT, get, val, amount, effective, count, sum, prod, evaluate, fmt, price, starters};
})();

if (typeof module !== 'undefined') module.exports = RogueRunes;
