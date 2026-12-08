/* Donjon roguelite (V1) : catalogue des Runes (98 en v12.15) et évaluateur pur.
   Règle centrale : à chaque action, on part de la valeur de base puis on parcourt les Runes de GAUCHE à DROITE.
   Une Rune d'addition ajoute au total courant, une Rune multiplicative multiplie le total courant : l'ordre compte.
   Aucun plafond de dégâts. Aucun accès au DOM, à l'horloge ni au hasard : tout est testable. */
const RogueRunes = (() => {
  /* v12.5 : 5 emplacements de base (comme les 5 dés), 7 au plus avec les Runes Négatives et le Sceau du Vide */
  /* v12.8 : chaque Rune Négative ajoute un emplacement réel. Le plafond (10) n'est là que pour que la barre tienne à l'écran. */
  const SLOTS = 5, MAX_SLOTS = 10;
  /* Éditions spéciales : un bonus posé sur la Rune, en plus de son effet. Il s'applique à chaque coup, à la place de la Rune dans la barre. */
  const EDITIONS = {
    or: {name: ['Dorée', 'Gilded'], add: 20, price: 30, desc: ['+# dégâts à chaque coup, en plus de son effet.', '+# damage on every hit, on top of its effect.']},
    prisme: {name: ['Prismatique', 'Prismatic'], mult: 1.5, price: 55, desc: ['×1,5 dégâts à chaque coup, en plus de son effet.', '×1.5 damage on every hit, on top of its effect.']},
    neg: {name: ['Négative', 'Negative'], slot: 1, price: 70, desc: ['+1 emplacement de Rune tant que tu la gardes.', '+1 Rune slot for as long as you keep it.']}
  };
  /* Nombre d'emplacements : 5, plus 1 par Rune Négative (10 au maximum) */
  /* extra : emplacements offerts par une Relique (Sceau du Vide) */
  const capacity = (runes, extra = 0) => Math.min(MAX_SLOTS, SLOTS + extra + (runes || []).filter(r => r && r.ed === 'neg').length);
  /* Remet la barre à la bonne longueur. null si elle contient plus de Runes que d'emplacements. */
  function fit(runes, extra = 0) {
    /* v12.10.5 : chaque Rune garde l'emplacement choisi par le joueur (il peut laisser une case vide exprès, pour isoler un Miroir par exemple).
       Seules les ventes et les Épurations referment le trou qu'elles créent (rogue-engine.js). */
    const list = (runes || []).slice(), cap = capacity(list, extra);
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
  /* v12.14 : nombre de combats de la Rune Pétillante, chances de destruction de Gros Michel et de Cavendish, seuil de l'Acrobate, plafond du Taureau d'Or */
  /* v12.15.1 : Client Fidèle grandit 10 fois au plus */
  const CLIENT_CAP = 10, FIZZ = 10, PEEL = {michel: 1 / 6, cavendish: 1 / 1000}, ACROBAT = .4, BULL = {per: 5, cap: 60};
  const CATALOG = [
    R('echo', 'Rune d’Écho', 'Echo Rune', 'common', 50, 'echo', {v: 1, p: 2},
      'Ta 1re Attaque de base de chaque tour se déclenche # fois de plus.', 'Your 1st Basic attack each turn triggers # more time(s).'),
    R('surcharge', 'Rune Surcharge', 'Overload Rune', 'common', 55, 'echo', add(12),
      '+# dégâts pour chaque attaque déjà jouée ce tour.', '+# damage for each attack already played this turn.'),
    R('tempo', 'Rune Tempo', 'Tempo Rune', 'rare', 85, 'echo', mul(1.35),
      'Chaque attaque jouée ce tour multiplie les dégâts de la suivante par ×#.', 'Each attack played this turn multiplies the next one by ×#.'),
    /* v12.12 : dès la Double Paire (Brelan avant), et +12 Bouclier au tour suivant même sans version + */
    R('metronome', 'Rune Métronome', 'Metronome Rune', 'rare', 90, 'echo', {v: 12, p: 20},
      'Si ton Lancer fait une Double Paire ou mieux, gagne +1 Relance et +# Bouclier au tour suivant.', 'If your Launch is a Two Pair or better, gain +1 Reroll and +# Shield next turn.'),
    /* v12.5 : la Rune de Copie « à droite » n'est plus verrouillée, et passe rare (elle s'enchaîne, avec un garde-fou contre les boucles) */
    R('miroir', 'Rune Miroir', 'Mirror Rune', 'rare', 95, 'echo', {v: 0, p: 1},
      'Copie intégralement l’effet de la Rune placée immédiatement à sa droite. Plusieurs Miroirs d’affilée copient tous la même Rune.', 'Fully copies the effect of the Rune immediately to its right. Several Mirrors in a row all copy the same Rune.'),
    R('tempete', 'Rune Tempête d’acier', 'Steel Storm Rune', 'epic', 140, 'echo', add(25),
      'Chaque fois qu’une attaque se redéclenche, toutes tes attaques gagnent +# dégâts pour le combat.', 'Each time an attack retriggers, all your attacks gain +# damage for the fight.',
      'Déclencher 5 attaques en un seul tour', 'Trigger 5 attacks in a single turn'),
    R('rempart', 'Rune Rempart', 'Rampart Rune', 'common', 45, 'fort', add(16),
      '+# Bouclier sur chaque Parade.', '+# Shield on each Parry.'),
    R('epines', 'Rune Épines', 'Thorns Rune', 'common', 50, 'fort', {v: .9, p: 1.35},
      'Quand tu encaisses un coup avec du Bouclier, renvoie #% de ton Bouclier en dégâts.', 'When you take a hit with Shield up, deal #% of your Shield back as damage.'),
    R('bastion', 'Rune Bastion', 'Bastion Rune', 'rare', 95, 'fort', {v: 0, p: 5},
      'Ton Bouclier ne disparaît plus à la fin du tour : il s’accumule, jusqu’à 100 % de tes PV max.', 'Your Shield no longer fades at end of turn: it stacks, up to 100% of your max HP.'),
    R('belier', 'Rune Bouclier-Bélier', 'Shield-Ram Rune', 'rare', 90, 'fort', {v: 1, p: 1.5},
      'Ton Attaque d’arme (ta 1re Épée quand l’arme est prête) ajoute #% de ton Bouclier actuel à ses dégâts.', 'Your Weapon attack adds #% of your current Shield to its damage.'),
    R('contre', 'Rune Contre-maître', 'Countermaster Rune', 'epic', 125, 'fort', mul(2.5),
      'Tes Ripostes de Parade parfaite font ×# dégâts et doublent ton Bouclier actuel.', 'Your Perfect-Parry Ripostes deal ×# damage and double your current Shield.',
      'Terminer un combat avec 60 de Bouclier ou plus', 'Finish a fight with 60 or more Shield'),
    /* v12.12 : seuil de Bouclier 20 au lieu de 50, ×2 au lieu de ×1,8 (avec 50, la Rune faisait perdre des runs : 50 % de victoire contre 63 % sans elle) */
    R('citadelle', 'Rune Citadelle', 'Citadel Rune', 'epic', 135, 'fort', mul(2),
      'Si ton Bouclier dépasse 20, toutes tes attaques font ×# dégâts.', 'If your Shield is above 20, all your attacks deal ×# damage.',
      'Réussir 3 Parades parfaites en une run', 'Land 3 Perfect Parries in one run'),
    R('lame', 'Rune Lame crantée', 'Serrated Blade Rune', 'common', 50, 'bleed', add(14),
      'Tes Attaques de base appliquent # de Saignement.', 'Your Basic attacks apply # Bleed.'),
    R('plaie', 'Rune Plaie ouverte', 'Open Wound Rune', 'common', 55, 'bleed', add(20),
      '+# dégâts contre les ennemis qui saignent ou sont empoisonnés.', '+# damage against bleeding or poisoned enemies.'),
    R('sanguinaire', 'Rune Sanguinaire', 'Bloodthirst Rune', 'rare', 90, 'bleed', mul(1.5),
      'Si l’ennemi saigne ou est empoisonné, tes attaques font ×# dégâts.', 'If the enemy is bleeding or poisoned, your attacks deal ×# damage.'),
    R('hemorragie', 'Rune Hémorragie', 'Hemorrhage Rune', 'rare', 95, 'bleed', {v: 2, p: 3},
      'Ton Attaque d’arme multiplie par # le Saignement actuel de l’ennemi.', 'Your Weapon attack multiplies the enemy’s current Bleed by #.'),
    R('vampire', 'Rune Vampire', 'Vampire Rune', 'epic', 130, 'bleed', {v: .1, p: .15},
      'Le Saignement se déclenche à chaque attaque (en plus de la fin de tour) et te soigne de #% de ses dégâts.', 'Bleed triggers on every attack (as well as end of turn) and heals you for #% of its damage.',
      'Cumuler 60 de Saignement ou plus sur un ennemi', 'Stack 60 or more Bleed on one enemy'),
    /* v12.12 : seule avec une source de Saignement, elle faisait perdre des runs. Le Saignement se déclenche maintenant 2 fois en fin de tour, +30 % par déclenchement (25 % avant). */
    R('faucheuse', 'Rune Faucheuse', 'Reaper Rune', 'epic', 140, 'bleed', {v: .3, p: .45},
      'Le Saignement se déclenche 2 fois en fin de tour, et chaque déclenchement l’augmente de #% au lieu de le diminuer (moitié moins sur les déclenchements de Vampire).', 'Bleed triggers twice at end of turn, and each trigger grows it by #% instead of shrinking it (half as much on Vampire triggers).',
      'Tuer un Boss uniquement avec des dégâts de Saignement', 'Kill a Boss with Bleed damage only'),
    R('lingot', 'Rune Lingot', 'Ingot Rune', 'common', 50, 'gold', add(5),
      '+# dégâts par tranche de 20 Or en ta possession (25 tranches au maximum).', '+# damage per 20 Gold you hold (25 steps at most).'),
    R('midas', 'Rune Midas', 'Midas Rune', 'rare', 85, 'gold', {v: 7, p: 10},
      'Chaque coup critique te rapporte +# Or immédiatement.', 'Each critical hit earns you +# Gold right away.'),
    R('critique', 'Rune Critique affûté', 'Honed Critical Rune', 'common', 50, 'gold', {v: .15, p: .22, cm: 2.2, cmp: 2.3},
      '+#% de chance de critique ; tes critiques font ×2,2 au lieu de ×2.', '+#% critical chance; your crits deal ×2.2 instead of ×2.'),
    R('familier', 'Rune Lien du Familier', 'Familiar Bond Rune', 'rare', 85, 'gold', {v: 12, p: 18, m: 1.5, mp: 1.75},
      'Chaque fois que ton familier agit, gagne +# Bouclier et ta prochaine attaque fait ×1,5.', 'Each time your familiar acts, gain +# Shield and your next attack deals ×1.5.'),
    R('dette', 'Rune Dette d’Or', 'Gold Debt Rune', 'epic', 120, 'gold', {v: .15, p: .225},
      'Chaque relance de Boutique ajoute +#× dégâts à cette Rune pour toute la run.', 'Each Shop reroll adds +#× damage to this Rune for the whole run.',
      'Dépenser 110 Or ou plus dans une seule boutique', 'Spend 110 or more Gold in a single shop'),
    R('titan', 'Rune Titan', 'Titan Rune', 'epic', 150, 'gold', mul(2),
      'Multiplie tes dégâts par ×#, mais chaque Lancer de barre qui contient une Épée te coûte 6 % de tes PV max (jamais ton dernier PV).', 'Multiplies your damage by ×#, but each bar Launch that holds a Sword costs you 6% of your max HP (never your last HP).',
      'Faire 1 000 dégâts ou plus en un seul coup', 'Deal 1,000 or more damage in a single hit'),

    /* ---- Pack 2 : 24 Runes. Celles qui grandissent pendant la run gardent leur compteur dans rune.n (rune.on pour le Phénix). ---- */
    R('oeil', 'Rune Œil de Faucon', 'Hawkeye Rune', 'common', 50, 'crit', {v: .12, p: .18},
      '+#% de chance de critique ; chaque critique donne +1 point de Familier.', '+#% critical chance; each crit gives +1 Familiar point.'),
    R('execution', 'Rune Exécution', 'Execution Rune', 'rare', 90, 'crit', {v: .5, p: .65},
      'Tes attaques contre un ennemi sous #% de PV sont des critiques garantis.', 'Your attacks against an enemy under #% HP are guaranteed crits.'),
    R('scalpel', 'Rune Scalpel', 'Scalpel Rune', 'rare', 95, 'crit', {v: .05, p: .075},
      'Chaque critique infligé augmente tes dégâts critiques de +#× pour toute la run.', 'Each crit you land raises your critical damage by +#× for the whole run.'),
    R('destin', 'Rune Dé du Destin', 'Die of Fate Rune', 'epic', 135, 'crit', {v: 3, p: 4, c: .2, cp: .3},
      '1 chance sur 3 d’infliger ×# dégâts ; sinon, +20 % de chance de critique sur ton coup suivant.', '1 chance in 3 to deal ×# damage; otherwise, +20% critical chance on your next hit.',
      'Infliger 3 critiques dans le même tour', 'Land 3 crits in the same turn'),
    /* v12.15 (Vague 2) : +15 % par Potion au lieu de +25 % */
    R('alambic', 'Rune Alambic', 'Alembic Rune', 'common', 55, 'alch', {v: .25, p: .375},
      'Utiliser une Potion rend +1 Relance ce tour et donne +#% de dégâts jusqu’à la fin du combat.', 'Using a Potion gives back +1 Reroll this turn and +#% damage until the end of the fight.'),
    R('collection', 'Rune Collectionneur', 'Collector Rune', 'rare', 90, 'alch', {v: 1.12, p: 1.18},
      '×# dégâts pour chaque Relique que tu possèdes (6 Reliques comptées au plus). Copiée ou en double, chaque effet après le premier ne vaut que la moitié.', '×# damage for each Relic you own (6 Relics counted at most). Copied or doubled, each effect after the first is worth only half.'),
    R('erudit', 'Rune Érudit', 'Scholar Rune', 'rare', 85, 'alch', mul(1.2),
      '×# dégâts pour chaque niveau de Maîtrise gagné par Parchemin durant la run.', '×# damage for each Mastery level gained from a Scroll during the run.'),
    R('catalyseur', 'Rune Catalyseur', 'Catalyst Rune', 'epic', 130, 'alch', {v: .5, p: .75},
      '#% de chance de créer une Potion au hasard au début du combat si tu as une place libre ; tes Potions sont 50 % plus puissantes.', '#% chance to create a random Potion at the start of the fight if you have a free slot; your Potions are 50% stronger.',
      'Boire 2 Potions dans le même combat', 'Drink 2 Potions in the same fight'),
    /* v12.15 (Vague 2) : l'Élan ne donne plus de Relance ; chaque Épée jouée renforce les suivantes */
    R('elan', 'Rune Élan', 'Momentum Rune', 'common', 50, 'echo', add(3),
      'Chaque face Épée jouée donne +# dégâts à tes Épées jusqu’à la fin du combat (cumulable).', 'Each Sword face played gives your Swords +# damage until the end of the fight (it stacks).'),
    R('sablier_noir', 'Rune Sablier Noir', 'Black Hourglass Rune', 'rare', 90, 'echo', mul(1.25),
      'Réduit la recharge de ton Attaque d’arme de 1 tour (1 au minimum) et lui donne ×# dégâts.', 'Cuts your Weapon attack recharge by 1 turn (1 at least) and gives it ×# damage.'),
    R('cascade', 'Rune Cascade', 'Cascade Rune', 'rare', 85, 'echo', {v: 2, p: 3},
      'Après ta Compétence de classe, ta prochaine Attaque de base se déclenche # fois de plus.', 'After your Class skill, your next Basic attack triggers # more time(s).'),
    R('horloge', 'Rune Horloge Infernale', 'Infernal Clock Rune', 'epic', 140, 'echo', mul(2.5),
      'Tous les 5 coups (le compteur se garde d’un combat à l’autre), ton attaque inflige ×# dégâts.', 'Every 5 hits (the counter carries over between fights), your attack deals ×# damage.',
      'Gagner un combat en 3 tours ou moins', 'Win a fight in 3 turns or fewer'),
    R('berserk', 'Rune Berserk', 'Berserk Rune', 'common', 50, 'sang', {v: 1, p: 1.5},
      '+# % de dégâts pour chaque 1 % de PV qu’il te manque.', '+#% damage for each 1% of HP you are missing.'),
    R('pacte', 'Rune Pacte de Sang', 'Blood Pact Rune', 'rare', 95, 'sang', mul(1.3),
      'Au début de ton tour, perds 5 % de tes PV max (jamais sous 1 PV) pour gagner +1 Relance et ×# dégâts ce tour-ci.', 'At the start of your turn, lose 5% of your max HP (never below 1 HP) to gain +1 Reroll and ×# damage this turn.'),
    R('frenesie', 'Rune Frénésie', 'Frenzy Rune', 'rare', 90, 'sang', add(4),
      'Chaque fois que tu perds des PV, cette Rune gagne +# dégâts pour toute la run.', 'Each time you lose HP, this Rune gains +# damage for the whole run.'),
    R('phenix', 'Rune Cendre du Phénix', 'Phoenix Ash Rune', 'epic', 150, 'sang', {v: 2, p: 2.5, h: .4, hp: .6},
      'Une fois par run, si tu dois mourir, tu survis avec 40 % de tes PV et cette Rune fait ensuite ×# dégâts.', 'Once per run, if you would die, you survive with 40% of your HP and this Rune then deals ×# damage.',
      'Gagner un combat avec moins de 10 % de tes PV', 'Win a fight with less than 10% of your HP'),
    R('banquier', 'Rune Banquier', 'Banker Rune', 'common', 50, 'gold', {v: 15, p: 22, g: 5, gp: 8},
      'Le plafond des intérêts de fin de combat monte de +# Or, et chaque combat gagné rapporte +5 Or.', 'The end-of-fight interest cap rises by +# Gold, and every fight won earns +5 Gold.'),
    R('avarice', 'Rune Avarice', 'Greed Rune', 'rare', 95, 'gold', mul(1.1),
      '×# dégâts par tranche de 25 Or en ta possession (×3 au maximum).', '×# damage per 25 Gold you hold (×3 at most).'),
    R('client', 'Rune Client Fidèle', 'Loyal Customer Rune', 'rare', 85, 'gold', add(5),
      'Chaque achat ou relance en Boutique ajoute +# dégâts à cette Rune pour toute la run (10 fois au plus).', 'Each purchase or reroll in a Shop adds +# damage to this Rune for the whole run (10 times at most).'),
    R('couronne', 'Rune Couronne d’Or', 'Golden Crown Rune', 'epic', 145, 'gold', {v: .1, p: .15, g: 30, gp: 45},
      '+30 Or par victoire. Si tu quittes une Boutique en ayant dépensé moins de 50 Or, cette Rune gagne +#× dégâts pour toute la run.', '+30 Gold per win. If you leave a Shop having spent less than 50 Gold, this Rune gains +#× damage for the whole run.',
      'Avoir 300 Or de run ou plus à la fin d’un combat', 'Hold 300 or more run Gold at the end of a fight'),
    R('riposte', 'Rune Riposte Vive', 'Swift Riposte Rune', 'common', 55, 'fort', {v: 2, p: 2.5, b: 8, bp: 12},
      'Tes Ripostes de Parade parfaite infligent ×# dégâts et font saigner l’ennemi.', 'Your Perfect-Parry Ripostes deal ×# damage and make the enemy bleed.'),
    R('armure', 'Rune Armure Vivante', 'Living Armour Rune', 'common', 50, 'fort', {v: .5, p: .75},
      'Au début de ton tour, tu conserves #% du Bouclier qu’il te restait.', 'At the start of your turn, you keep #% of the Shield you had left.'),
    R('marteau', 'Rune Marteau-Bouclier', 'Shield-Hammer Rune', 'rare', 90, 'fort', add(6),
      'Chaque attaque ennemie entièrement bloquée ajoute +# dégâts à cette Rune pour toute la run.', 'Each enemy attack you fully block adds +# damage to this Rune for the whole run.'),
    R('forgeron', 'Rune Cœur de Forge', 'Forge Heart Rune', 'epic', 140, 'fort', {v: 1.5, p: 1.75, m: 1.25, mp: 1.375},
      '×# dégâts si tu as du Bouclier au moment d’attaquer, et tes Parades donnent +25 % de Bouclier.', '×# damage if you have Shield when you attack, and your Parries give +25% Shield.',
      'Bloquer entièrement 3 attaques dans le même combat', 'Fully block 3 attacks in the same fight'),

    /* ---- Runes de position : leur effet dépend de leurs voisines dans la barre ---- */
    R('repeteur', 'Rune Écho Runique', 'Runic Echo Rune', 'rare', 95, 'echo', {v: .75, p: 1},
      'Rejoue l’effet de la Rune juste à sa gauche, à #% de sa puissance.', 'Replays the effect of the Rune just to its left, at #% of its power.'),
    R('ampli', 'Rune Amplificateur', 'Amplifier Rune', 'epic', 140, 'alch', {v: 1.35, p: 1.5, c: .15, cp: .22},
      '×# dégâts s’il y a une Rune juste à sa gauche, et +15 % de chance de critique s’il y en a une juste à sa droite.', '×# damage if there is a Rune just to its left, and +15% critical chance if there is one just to its right.',
      'Gagner un combat avec 6 Runes ou plus dans ta barre', 'Win a fight with 6 or more Runes in your bar'),

    /* ---- v12.5 « Rupture & Abîme » : 7 Runes casse-jeu (copie, redéclenchement, Relances, Lancers de barre, Bouclier en dégâts) ---- */
    R('souvenir', 'Rune Réminiscence', 'Reminiscence Rune', 'epic', 135, 'echo', {v: 0, p: 1},
      'Copie l’effet de la Rune la plus à gauche de ta barre.', 'Copies the effect of the leftmost Rune in your bar.',
      'Réussir un Carré ou une Quinte', 'Roll a Four or Five of a kind'),
    R('resonance', 'Rune Résonance', 'Resonance Rune', 'epic', 145, 'echo', {v: 1, p: 2},
      'Les Épées de ta combinaison se déclenchent # fois de plus, à 40 % de leur valeur.', 'The Swords of your combination trigger # more time(s), at 40% of their value.',
      'Déclencher 5 attaques en un seul tour', 'Trigger 5 attacks in a single turn'),
    R('torrent', 'Rune Torrent', 'Torrent Rune', 'rare', 90, 'echo', {v: 2, p: 3},
      '+# Relances à chaque tour.', '+# Rerolls every turn.'),
    R('acharnement', 'Rune Acharnement', 'Relentless Rune', 'rare', 95, 'echo', {v: .1, p: .15},
      'Chaque Relance utilisée dans ce combat ajoute +#× dégâts à tes attaques.', 'Each Reroll used in this fight adds +#× damage to your attacks.'),
    R('cambrioleur', 'Rune Cambrioleur', 'Burglar Rune', 'epic', 140, 'echo', {v: 2, p: 1},
      'Tu lances ta barre 2 fois par tour avant que l’ennemi attaque : tes 5 dés se relancent tout seuls entre les deux. En échange : −# Relances par tour.', 'You launch your bar 2 times per turn before the enemy attacks: your 5 dice reroll by themselves in between. In exchange: −# Rerolls per turn.',
      'Gagner un combat en 3 tours ou moins', 'Win a fight in 3 turns or fewer'),
    R('deferlante', 'Rune Déferlante', 'Onslaught Rune', 'rare', 95, 'echo', {v: 1, p: 2},
      'Un Full, un Carré ou une Quinte te donne +# Lancer de barre ce tour-ci (une fois par tour, 3 fois par combat au plus). Tes dés se relancent tout seuls, tes Relances restantes sont gardées.', 'A Full house, Four or Five of a kind gives you +# bar Launch this turn (once per turn, 3 times per fight at most). Your dice reroll by themselves, your remaining Rerolls are kept.'),
    R('ardent', 'Rune Rempart Ardent', 'Blazing Bulwark Rune', 'epic', 135, 'fort', {v: 1.5, p: 2.25},
      'Plus ton Bouclier est haut, plus tu frappes fort : jusqu’à ×# dégâts quand ton Bouclier vaut tes PV max.', 'The higher your Shield, the harder you hit: up to ×# damage when your Shield equals your max HP.',
      'Terminer un combat avec 60 de Bouclier ou plus', 'Finish a fight with 60 or more Shield'),
    /* ---- v12.14 « Vague 1 » : 20 Runes (et Cavendish, qui n'apparaît qu'après la destruction de Gros Michel : token) ---- */
    R('grimoire', 'Rune Grimoire Vivant', 'Living Grimoire Rune', 'rare', 90, 'alch', {v: .15, p: .225},
      'Gagne +#× dégâts, pour toute la run, à chaque Arcane utilisé.', 'Gains +#× damage, for the whole run, each time you use an Arcanum.'),
    /* cahier des charges : +0,2× ; 87 % de victoire (une Trempe compte 2 faces). +0,08× : environ 76 %. */
    R('sculpteur', 'Rune Sculpteur', 'Sculptor Rune', 'rare', 95, 'alch', {v: .08, p: .12},
      'Gagne +#× dégâts, pour toute la run, chaque fois qu’une face de dé est transformée, trempée ou scellée.', 'Gains +#× damage, for the whole run, each time a die face is transformed, tempered or sealed.'),
    R('sangfroid', 'Rune Sang-Froid', 'Cool Head Rune', 'common', 50, 'echo', add(6),
      'Gagne +# dégâts, pour toute la run, à chaque tour terminé sans Relance. Chaque tour où tu relances, elle en perd autant.', 'Gains +# damage, for the whole run, each turn ended without a Reroll. Each turn you reroll, it loses the same amount.'),
    /* cahier des charges : +0,25× ; à ce pas, 98 % de victoire (un critique ou un Sceau, c'est plusieurs fois par tour). Réglé par simulation. */
    R('chatnoir', 'Rune Chat Noir', 'Black Cat Rune', 'epic', 140, 'crit', {v: .02, p: .03},
      'Gagne +#× dégâts, pour toute la run, à chaque coup critique et à chaque Sceau de face déclenché.', 'Gains +#× damage, for the whole run, on every critical hit and every face Seal triggered.'),
    R('bucher', 'Rune Bûcher', 'Pyre Rune', 'rare', 85, 'alch', {v: .25, p: .375},
      'Gagne +#× dégâts, pour toute la run, chaque fois qu’une face en Verre se brise.', 'Gains +#× damage, for the whole run, each time a Glass face shatters.'),
    R('taureau', 'Rune Taureau d’Or', 'Golden Bull Rune', 'rare', 90, 'gold', add(2),
      '+# dégâts par tranche de 5 Or en ta possession (60 tranches au maximum).', '+# damage per 5 Gold you hold (60 steps at most).'),
    R('mendiant', 'Rune Mendiant', 'Beggar Rune', 'epic', 125, 'gold', {v: 20, p: 35},
      'Si tu commences un combat avec # Or ou moins, la victoire te donne 1 Arcane au hasard (s’il te reste une place).', 'If you start a fight with # Gold or less, winning gives you 1 random Arcanum (if you have a free slot).'),
    R('oeuf', 'Rune Œuf Runique', 'Runic Egg Rune', 'common', 40, 'gold', {v: 18, p: 27},
      'Sa valeur de revente monte de +# Or après chaque combat gagné.', 'Its sell value rises by +# Gold after each fight won.'),
    R('credit', 'Rune Dette de Sang', 'Blood Debt Rune', 'common', 50, 'gold', {v: 50, p: 75},
      'En Boutique, tu peux acheter à crédit : ton Or peut descendre jusqu’à −#.', 'In Shops, you can buy on credit: your Gold can go down to −#.'),
    R('crepuscule', 'Rune Crépuscule', 'Dusk Rune', 'rare', 95, 'echo', {v: 1, p: 2},
      'Une fois par combat : la 1re fois que tu lances ta barre sans Relance restante, chaque dé se déclenche # fois de plus.', 'Once per fight: the 1st time you launch your bar with no Reroll left, every die triggers # more time(s).'),
    R('acrobate', 'Rune Acrobate', 'Acrobat Rune', 'rare', 90, 'sang', mul(2.5),
      '×# dégâts quand tu es sous 40 % de tes PV max.', '×# damage while you are under 40% of your max HP.'),
    R('repetition', 'Rune Répétition', 'Rehearsal Rune', 'rare', 90, 'echo', mul(2),
      '×# dégâts si ton Lancer fait la même combinaison que celui du tour précédent.', '×# damage if your Launch makes the same combination as the one from the previous turn.'),
    R('petillant', 'Rune Pétillante', 'Fizzy Rune', 'common', 45, 'echo', {v: 1, p: 2},
      'Tes faces spéciales se déclenchent # fois de plus. Elle se détruit après 10 combats gagnés.', 'Your special faces trigger # more time(s). It destroys itself after 10 fights won.'),
    /* cahier des charges : +2 par Or ; 91 % de victoire. +1 par Or : 83 %. */
    R('dague', 'Rune Dague Cérémonielle', 'Ceremonial Dagger Rune', 'rare', 90, 'sang', {v: 1, p: 1.5},
      'Au début d’un combat contre une Élite, un Gardien ou un Boss, détruit la Rune juste à sa droite (sauf Éternelle) et gagne, pour toute la run, +# dégâts par Or de sa valeur de revente.', 'At the start of a fight against an Elite, a Guardian or a Boss, destroys the Rune just to its right (unless Eternal) and gains, for the whole run, +# damage per Gold of its sell value.'),
    R('vide', 'Rune Vide Fertile', 'Fertile Void Rune', 'epic', 135, 'echo', mul(1.3),
      '×# dégâts pour chaque emplacement de Rune vide dans ta barre.', '×# damage for each empty Rune slot in your bar.'),
    R('folie', 'Rune Folie Pure', 'Pure Madness Rune', 'epic', 130, 'sang', {v: .35, p: .525},
      'Au début de chaque combat, gagne +#× dégâts pour toute la run, mais détruit 1 autre Rune au hasard (sauf Éternelle).', 'At the start of every fight, gains +#× damage for the whole run, but destroys 1 other Rune at random (unless Eternal).'),
    R('alchimie', 'Rune Alchimie Noire', 'Dark Alchemy Rune', 'rare', 90, 'alch', {v: 1, p: 2},
      'Si ton 1er Lancer du combat fait une Paire ou moins, une face de tes dés prise au hasard reçoit, pour toute la run, un Sceau Or ou de l’Acier (# fois).', 'If your 1st Launch of the fight is a Pair or less, a random face of your dice gets, for the whole run, a Gold Seal or Steel (# time(s)).'),
    R('tri', 'Rune Épuration', 'Refining Rune', 'common', 45, 'gold', {v: 12, p: 18},
      'La 1re fois du combat où tu relances exactement 1 dé : +# Or.', 'The 1st time in a fight you reroll exactly 1 die: +# Gold.'),
    R('boussole', 'Rune Boussole', 'Compass Rune', 'common', 55, 'echo', {v: 2, p: 4},
      'Tes combinaisons sont plus faciles : 2 faces identiques comptent comme un Brelan, 3 comme un Carré. +# Or à chaque combinaison ainsi facilitée.', 'Your combinations are easier: 2 matching faces count as Three of a kind, 3 as Four of a kind. +# Gold for each combination eased this way.'),
    /* ---- v12.15 « Vague 2 » : 13 Runes de dés (position, Relances, Bouclier, Poison, Potions). Élan et Alambic sont réécrites plus haut. ---- */
    R('etincelle', 'Rune Étincelle', 'Spark Rune', 'common', 50, 'echo', {v: 1, p: 1.5},
      'Quand une face Or ou Surcharge tombe pendant une Relance, tu gagnes son effet tout de suite (×#), même si tu relances ce dé ensuite.', 'When a Gold or Overload face comes up during a Reroll, you get its effect right away (×#), even if you reroll that die afterwards.'),
    R('contagion', 'Rune Contagion', 'Contagion Rune', 'rare', 90, 'alch', {v: 1, p: 1.25},
      'Si deux dés côte à côte montrent la même face, le dé de droite reçoit le Matériau et le Sceau du dé de gauche pour ce tour.', 'If two side-by-side dice show the same face, the right one gets the Material and Seal of the left one for this turn.'),
    R('embuscade', 'Rune Embuscade', 'Ambush Rune', 'rare', 90, 'crit', mul(2.8),
      'Si tu termines un tour sans jouer aucune face Épée, ton Lancer suivant inflige ×# dégâts.', 'If you end a turn without playing any Sword face, your next Launch deals ×# damage.'),
    R('aimant', 'Rune Aimant', 'Magnet Rune', 'rare', 85, 'echo', {v: 1, p: 2},
      'Au début de chaque tour, avant tes Relances, le dé n° 5 prend la face du dé n° 1.', 'At the start of every turn, before your Rerolls, die no. 5 takes the face of die no. 1.'),
    R('martyr', 'Rune Martyr', 'Martyr Rune', 'epic', 135, 'sang', {v: .15, p: .225},
      'Chaque fois que tu perds des PV en combat (ennemi, Titan, Malédiction, face Sanglante…), gagne +#× dégâts jusqu’à la fin du combat.', 'Each time you lose HP in a fight (enemy, Titan, Curse, Bloody face…), gain +#× damage until the end of the fight.'),
    R('debordement', 'Rune Débordement', 'Overflow Rune', 'rare', 95, 'fort', {v: .6, p: .9},
      'Après le tour ennemi, le Bouclier qui te reste inflige #% de sa valeur en dégâts directs, sans être dépensé.', 'After the enemy turn, the Shield you have left deals #% of its value as direct damage, without being spent.'),
    R('pivot', 'Rune Pivot', 'Pivot Rune', 'rare', 90, 'echo', {v: 1, p: 2},
      'Le dé du milieu (dé n° 3) se déclenche # fois de plus.', 'The middle die (die no. 3) triggers # more time(s).'),
    R('arcenciel', 'Rune Prisme', 'Prism Rune', 'rare', 95, 'alch', mul(2.2),
      '×# dégâts si ton Lancer contient au moins 3 types de faces différents.', '×# damage if your Launch holds at least 3 different face types.'),
    R('reserve', 'Rune Réserve', 'Reserve Rune', 'common', 55, 'echo', {v: .25, p: .375},
      '+#% de dégâts par Relance inutilisée au moment de lancer la barre.', '+#% damage for each unused Reroll when you launch the bar.'),
    R('venin', 'Rune Venin Pur', 'Pure Venom Rune', 'rare', 85, 'bleed', {v: 6, p: 9},
      'Tes faces Poison posent 50 % de Poison en plus, le Poison peut faire des coups critiques, et un Brelan ou mieux ajoute +# Poison.', 'Your Poison faces apply 50% more Poison, Poison can land critical hits, and a Three of a kind or better adds +# Poison.'),
    R('rempart_vivant', 'Rune Rempart Vivant', 'Living Rampart Rune', 'rare', 90, 'fort', {v: .25, p: .375},
      'Chaque tour où tu bloques 100 % des dégâts ennemis, gagne +#× dégâts jusqu’à la fin du combat.', 'Each turn you block 100% of the enemy damage, gain +#× damage until the end of the fight.'),
    R('extremes', 'Rune Écho des Extrêmes', 'Echo of Extremes Rune', 'epic', 140, 'echo', {v: 1, p: 2},
      'Si le dé n° 1 et le dé n° 5 montrent la même face, ils se déclenchent tous les deux # fois de plus.', 'If die no. 1 and die no. 5 show the same face, both trigger # more time(s).'),
    R('cadence', 'Rune Cadence', 'Cadence Rune', 'common', 45, 'echo', {v: 2, p: 3},
      '+# Relances au premier tour de chaque combat.', '+# Rerolls on the first turn of every fight.'),
    R('michel', 'Rune Gros Michel', 'Gros Michel Rune', 'common', 45, 'gold', add(35),
      '+# dégâts. 1 chance sur 6 de se détruire à la fin de chaque combat gagné.', '+# damage. 1 chance in 6 to destroy itself at the end of each fight won.'),
    {...R('cavendish', 'Rune Cavendish', 'Cavendish Rune', 'common', 60, 'gold', mul(3),
      '×# dégâts. 1 chance sur 1 000 de se détruire à la fin de chaque combat gagné. N’apparaît en Boutique qu’après la destruction de Gros Michel, pour le reste de la run.', '×# damage. 1 chance in 1,000 to destroy itself at the end of each fight won. Only shows up in Shops after Gros Michel has been destroyed, for the rest of the run.'), token: true},
    /* v12.9 : Runes Légendaires. Jamais dans les tirages ordinaires : un tirage exceptionnel en Boutique, l'Autel de sang, ou le butin d'une Élite ou d'un Gardien. */
    R('souverain', 'Souverain de Forge', 'Forge Sovereign', 'legendary', 180, 'legend', {v: 2, p: 2.5},
      'Chaque face portant un Matériau (Verre, Acier, Lourd) jouée dans ton Lancer de barre multiplie tes dégâts par ×#.', 'Each face bearing a Material (Glass, Steel, Heavy) played in your Bar launch multiplies your damage by ×#.'),
    R('ames', 'Forgeron d’Âmes', 'Soulsmith', 'legendary', 180, 'legend', {v: .5, p: .75},
      'Gagne +#× dégâts, pour toute la run, chaque fois qu’une face en Verre se brise ou qu’une face de dé est transformée.', 'Gains +#× damage, for the whole run, every time a Glass face shatters or a die face is transformed.'),
    R('sablier_eternel', 'Sablier Éternel', 'Eternal Hourglass', 'legendary', 180, 'legend', {v: 25, p: 20},
      'Toutes les # Relances faites en combat pendant la run, gagne +1× dégâts pour toute la run. Le compteur ne repart jamais de zéro.', 'Every # Rerolls made in fights during the run, gains +1× damage for the whole run. The counter never resets.'),
    R('architecte', 'L’Architecte', 'The Architect', 'legendary', 180, 'legend', {v: 1, p: 2},
      'En quittant la Boutique, copie # fois un Arcane que tu possèdes. La copie est Négative : elle ne prend pas de place. Sans Arcane, il copie une de tes Potions dans une place libre.', 'On leaving the Shop, copies an Arcanum you hold, # time(s). The copy is Negative: it takes no slot. With no Arcanum, he copies one of your Potions into a free slot.'),
    R('briseur', 'Briseur de Sceaux', 'Sealbreaker', 'legendary', 180, 'legend', {v: 1, p: 2},
      'Les Élites, les Gardiens et les Boss perdent leur pouvoir spécial et ne sabotent plus tes dés. Contre eux, Relances en plus à chaque tour : #.', 'Elites, Guardians and Bosses lose their special power and no longer sabotage your dice. Against them, extra Rerolls each turn: #.')
  ];
  /* Runes qui grandissent : ce que vaut leur compteur en ce moment (pour la pop-up et le Grimoire). null si la Rune n'a pas de compteur. */
  const STACKS = ['scalpel', 'frenesie', 'client', 'couronne', 'marteau', 'horloge', 'phenix', 'dette', 'ames', 'sablier_eternel', 'grimoire', 'sculpteur', 'sangfroid', 'chatnoir', 'bucher', 'folie', 'dague', 'oeuf', 'petillant'];
  /* Runes dont le compteur est un multiplicateur (+v× par cran) */
  const GROWERS = ['dette', 'couronne', 'ames', 'grimoire', 'sculpteur', 'chatnoir', 'bucher', 'folie'];
  const CLOCK = 5;
  function status(rune, scale = {}) {
    const n = rune.n || 0, v = STACKS.includes(rune.id) ? amount(rune, scale) : 0, x = k => String(Math.round(k * 1000) / 1000).replace('.', ',');
    switch (rune.id) {
      case 'scalpel': return [`Actuellement : +${x(v * n)}× sur tes critiques (${n} critique${n > 1 ? 's' : ''}).`, `Right now: +${v * n}× on your crits (${n} crit${n > 1 ? 's' : ''}).`];
      case 'grimoire': case 'sculpteur': case 'chatnoir': case 'bucher': case 'folie': return [`Actuellement : ×${x(1 + v * n)} dégâts (${n} fois).`, `Right now: ×${Math.round((1 + v * n) * 1000) / 1000} damage (${n} time${n > 1 ? 's' : ''}).`];
      case 'dague': return [`Actuellement : +${Math.round(n * (scale.d || 1))} dégâts.`, `Right now: +${Math.round(n * (scale.d || 1))} damage.`];
      case 'oeuf': return [`Valeur de revente gagnée : +${v * n} Or (${n} combat${n > 1 ? 's' : ''}).`, `Sell value gained: +${v * n} Gold (${n} fight${n > 1 ? 's' : ''}).`];
      case 'petillant': return [`Combats restants : ${Math.max(0, FIZZ - n)}.`, `Fights left: ${Math.max(0, FIZZ - n)}.`];
      case 'sangfroid': case 'frenesie': case 'client': case 'marteau': return [`Actuellement : +${v * n} dégâts (${n} fois).`, `Right now: +${v * n} damage (${n} time${n > 1 ? 's' : ''}).`];
      case 'couronne': case 'dette': return [`Actuellement : ×${x(1 + v * n)} dégâts.`, `Right now: ×${Math.round((1 + v * n) * 1000) / 1000} damage.`];
      case 'horloge': return [`Compteur : ${n} / ${CLOCK} coups.`, `Counter: ${n} / ${CLOCK} hits.`];
      case 'ames': return [`Actuellement : ×${x(1 + v * n)} dégâts (${n} face${n > 1 ? 's' : ''} brisée${n > 1 ? 's' : ''} ou transformée${n > 1 ? 's' : ''}).`, `Right now: ×${Math.round((1 + v * n) * 1000) / 1000} damage (${n} face${n > 1 ? 's' : ''} shattered or transformed).`];
      case 'sablier_eternel': return [`Actuellement : ×${1 + Math.floor(n / v)} dégâts. Relances comptées : ${n} (prochain palier à ${(Math.floor(n / v) + 1) * v}).`, `Right now: ×${1 + Math.floor(n / v)} damage. Rerolls counted: ${n} (next step at ${(Math.floor(n / v) + 1) * v}).`];
      case 'phenix': return rune.on ? [`Renaissance utilisée : ×${x(v)} dégâts.`, `Rebirth used: ×${v} damage.`] : ['Renaissance prête.', 'Rebirth ready.'];
    }
    return null;
  }
  const BY_ID = Object.fromEntries(CATALOG.map(r => [r.id, r]));
  const get = id => BY_ID[id] || null;
  const val = (rune, key = 'v') => { const d = BY_ID[rune.id]; return rune.plus ? d[key === 'v' ? 'p' : key + 'p'] : d[key]; };
  /* Les bonus fixes suivent le héros : « +12 dégâts » est écrit pour 20 dégâts de base et grandit avec les dégâts du joueur (d),
     « +10 Bouclier » grandit avec sa Parade (s). Sans échelle (1), on retrouve les valeurs du catalogue. */
  /* Plafonds des Runes d'Or : garder tout son Or ne doit pas multiplier les dégâts sans limite */
  const GOLD_CAP = {lingot: 25, avarice: 3};
  const FLAT = {surcharge: 'd', tempete: 'd', plaie: 'd', lingot: 'd', lame: 'd', rempart: 's', familier: 's', metronome: 's', bastion: 's', frenesie: 'd', client: 'd', marteau: 'd', elan: 'd', venin: 'd', sangfroid: 'd', taureau: 'd', michel: 'd'};
  const amount = (rune, scale = {}) => { const v = val(rune), k = FLAT[rune.id] === 'd' ? scale.d : FLAT[rune.id] === 's' ? scale.s : 0; return k ? Math.round(v * k) : v; };

  /* Liste des Runes qui agissent vraiment, dans l'ordre. Les Runes de Copie prennent l'identité d'une autre Rune :
     le Miroir celle de sa droite, la Réminiscence celle la plus à gauche de la barre. Elles s'enchaînent (un Miroir peut copier une Réminiscence…).
     Garde-fou : une Rune déjà visitée dans la chaîne arrête la copie (Miroir tout à droite, Réminiscence la plus à gauche, deux Copies qui se regardent) : jamais de boucle.
     Une Copie « + » copie sa cible en version « + ». Une Rune désactivée (Dévoreur) est inerte et ne se copie pas. */
  const COPIES = ['miroir', 'souvenir'];
  /* disabledSlot : un emplacement éteint, ou une liste (v12.11 : une Malédiction de Boss peut en éteindre plusieurs) */
  function effective(slots, disabledSlot = -1) {
    const list = (slots || []).slice(0, MAX_SLOTS), offs = Array.isArray(disabledSlot) ? disabledSlot : [disabledSlot];
    const leftmost = list.findIndex(Boolean);
    const resolve = (i, seen) => {
      const r = list[i];
      if (!r || offs.includes(i) || !BY_ID[r.id] || seen.includes(i)) return null;
      if (!COPIES.includes(r.id)) return {id: r.id, plus: !!r.plus, n: r.n || 0, on: !!r.on, src: i};
      const target = resolve(r.id === 'miroir' ? i + 1 : leftmost, [...seen, i]);
      return target && {...target, plus: target.plus || !!r.plus};
    };
    return list.map((r, slot) => { const e = resolve(slot, []); return e && {...e, slot, mirror: !!r && COPIES.includes(r.id)}; }).filter(Boolean);
  }
  const count = (eff, id) => eff.filter(r => r.id === id).length;
  const sum = (eff, id, key = 'v', scale) => eff.filter(r => r.id === id).reduce((a, r) => a + (key === 'v' ? amount(r, scale) : val(r, key)), 0);
  const prod = (eff, id, key = 'v') => eff.filter(r => r.id === id).reduce((a, r) => a * val(r, key), 1);

  /* Évalue UNE action. ctx décrit la situation au moment du coup :
     {kind: 'damage'|'shield', action: 'basic'|'skill'|'weapon'|'riposte'|'parry', base, hitsThisTurn, tempo (bool),
      retriggers, shield, enemyBleed, gold, famCharge (bool), rerolled (bool), critChance, scale: {d, s}}
     Retour : {total, critChance, critMult, steps[], used: {famCharge}} — steps sert aux animations (une entrée par Rune qui a agi). */
  const CITADEL = 20, COLLECT_CAP = 6, COLLECT_NEXT = .5, TITAN_COST = .06;
  function evaluate(slots, ctx, disabledSlot = -1) {
    const eff = effective(slots, disabledSlot);
    let total = ctx.base, critChance = ctx.critChance || 0, critMult = 2, critAdd = 0, usedFam = false, forceCrit = false, nextCrit = 0;
    const rolls = (ctx.rolls || []).slice(), proc = ctx.proc || [];
    const steps = [];
    /* pw : puissance de l'effet en cours. 1 en temps normal, 0,5 ou 0,75 quand l'Écho Runique rejoue sa voisine. */
    let pw = 1, collected = 0;
    const plus = (r, n) => { if (pw !== 1) n = Math.round(n * pw); if (!n) return; total += n; steps.push({slot: r.slot, id: r.id, op: '+', value: n, total, ...(pw !== 1 ? {echo: true} : {})}); };
    const times = (r, m) => { if (pw !== 1) m = 1 + (m - 1) * pw; if (m === 1) return; total *= m; steps.push({slot: r.slot, id: r.id, op: '×', value: m, total, ...(pw !== 1 ? {echo: true} : {})}); };
    const crit = (r, n) => { critChance += n * pw; steps.push({slot: r.slot, id: r.id, op: 'crit', value: n * pw, total}); };
    const attack = ctx.kind === 'damage', scale = ctx.scale || {}, kd = scale.d || 1, ks = scale.s || 1;
    const at = slot => eff.find(x => x.slot === slot);
    function fire(r, v) {
      switch (r.id) {
        case 'surcharge': plus(r, v * (ctx.hitsThisTurn || 0)); break;
        case 'tempo': if (ctx.tempo) times(r, v); break;
        case 'tempete': plus(r, v * (ctx.retriggers || 0)); break;
        case 'belier': if (ctx.action === 'weapon') plus(r, Math.round(v * (ctx.shield || 0) * kd / ks)); break;
        case 'contre': if (ctx.action === 'riposte') times(r, v); break;
        case 'citadelle': if ((ctx.shield || 0) > Math.round(CITADEL * ks)) times(r, v); break;
        case 'plaie': if (ctx.enemyBleed > 0) plus(r, v); break;
        case 'sanguinaire': if (ctx.enemyBleed > 0) times(r, v); break;
        case 'lingot': plus(r, v * Math.min(GOLD_CAP.lingot, Math.floor(Math.max(0, ctx.gold || 0) / 20))); break;
        case 'critique': critMult = Math.max(critMult, val(r, 'cm')); crit(r, v); break;
        case 'familier': if (ctx.famCharge) { times(r, val(r, 'm')); usedFam = true; } break;
        case 'dette': if (r.n) times(r, 1 + v * r.n); break;
        /* v12.9 : Légendaires. Souverain : ×v par face à Matériau jouée dans le lancer. Forgeron d'Âmes : +v× par face brisée ou transformée.
           Sablier Éternel : +1× par tranche de v Relances faites en combat depuis le début de la run. */
        case 'souverain': if (ctx.matFaces > 0) times(r, Math.pow(v, ctx.matFaces)); break;
        case 'ames': if (r.n) times(r, 1 + v * r.n); break;
        case 'sablier_eternel': if (Math.floor((r.n || 0) / v) > 0) times(r, 1 + Math.floor((r.n || 0) / v)); break;
        /* v12.5 : Acharnement (Relances utilisées dans ce combat) et Rempart Ardent (Bouclier en multiplicateur) */
        case 'acharnement': if (ctx.rerollsUsed) times(r, 1 + v * ctx.rerollsUsed); break;
        case 'ardent': if ((ctx.shield || 0) > 0 && ctx.maxHp) times(r, 1 + v * ctx.shield / ctx.maxHp); break;
        case 'titan': times(r, v); break;
        case 'oeil': crit(r, v); break;
        case 'execution': if (ctx.enemyHpPct != null && ctx.enemyHpPct < v) { forceCrit = true; steps.push({slot: r.slot, id: r.id, op: 'crit', value: 1, total}); } break;
        case 'scalpel': critAdd += v * r.n * pw; break;
        case 'destin': { const roll = rolls.length ? rolls.shift() : 1; if (roll < 1 / 3) times(r, v); else nextCrit += val(r, 'c') * pw; break; }
        case 'alambic': if (ctx.potions) times(r, 1 + v * ctx.potions); break;
        /* v12.10.2 : 6 Reliques comptées au plus ; dans un même coup, chaque Collectionneur après le premier (double, Miroir, Réminiscence) ne vaut que la moitié */
        case 'collection': if (ctx.relics) { const m = Math.pow(v, Math.min(COLLECT_CAP, ctx.relics)); times(r, collected++ ? 1 + (m - 1) * COLLECT_NEXT : m); } break;
        case 'erudit': if (ctx.scrolls) times(r, Math.pow(v, ctx.scrolls)); break;
        case 'sablier_noir': if (ctx.action === 'weapon') times(r, v); break;
        case 'horloge': if (proc.includes(r.src)) times(r, v); break;
        case 'berserk': if (ctx.missing > 0) times(r, 1 + Math.round(ctx.missing * 100) / 100 * v); break;
        case 'pacte': if (ctx.pacte) times(r, v); break;
        case 'frenesie': case 'client': case 'marteau': case 'sangfroid': plus(r, v * r.n); break;
        /* v12.14 */
        case 'grimoire': case 'sculpteur': case 'chatnoir': case 'bucher': case 'folie': if (r.n) times(r, 1 + v * r.n); break;
        case 'taureau': plus(r, v * Math.min(BULL.cap, Math.floor(Math.max(0, ctx.gold || 0) / BULL.per))); break;
        case 'acrobate': if (ctx.missing > 1 - ACROBAT) times(r, v); break;
        case 'repetition': if (ctx.sameCombo) times(r, v); break;
        case 'vide': if (ctx.empty > 0) times(r, Math.pow(v, ctx.empty)); break;
        case 'dague': if (r.n) plus(r, Math.round(r.n * kd)); break;
        case 'michel': plus(r, v); break;
        case 'cavendish': times(r, v); break;
        case 'phenix': if (r.on) times(r, v); break;
        /* v12.15 Vague 2 : Élan (Épées jouées dans le combat), Embuscade, Martyr (pertes de PV), Prisme (types de faces), Réserve (Relances gardées), Rempart Vivant (tours tout bloqués) */
        case 'elan': if ((ctx.action === 'basic' || ctx.action === 'weapon') && ctx.swords) plus(r, v * ctx.swords); break;
        case 'embuscade': if (ctx.ambush) times(r, v); break;
        case 'martyr': if (ctx.wounds) times(r, 1 + v * ctx.wounds); break;
        case 'arcenciel': if (ctx.variety >= 3) times(r, v); break;
        case 'reserve': if (ctx.rollsLeft > 0) times(r, 1 + v * ctx.rollsLeft); break;
        case 'rempart_vivant': if (ctx.walls) times(r, 1 + v * ctx.walls); break;
        case 'avarice': times(r, Math.min(GOLD_CAP.avarice, Math.pow(v, Math.floor(Math.max(0, ctx.gold || 0) / 25)))); break;
        case 'couronne': if (r.n) times(r, 1 + v * r.n); break;
        case 'riposte': if (ctx.action === 'riposte') times(r, v); break;
        case 'forgeron': if ((ctx.shield || 0) > 0) times(r, v); break;
        /* Amplificateur : regarde ses deux voisines */
        case 'ampli': if (at(r.slot - 1)) times(r, v); if (at(r.slot + 1)) crit(r, val(r, 'c')); break;
      }
    }
    for (const r of eff) {
      const v = amount(r, scale);
      if (!attack) { if (ctx.action === 'parry') { if (r.id === 'rempart') plus(r, v); else if (r.id === 'forgeron') times(r, val(r, 'm')); } continue; }
      const ed = (slots[r.slot] || {}).ed, before = steps.length;
      if (r.id === 'repeteur') {
        /* Écho Runique : rejoue la voisine de gauche à puissance réduite (v12.15.1 : la gauche, pour ne plus doubler le Miroir). Le badge s'affiche sur l'Écho. Deux Échos ne s'enchaînent pas. */
        const left = at(r.slot - 1);
        if (left && left.id !== 'repeteur') { pw = v; fire({...left, slot: r.slot}, amount(left, scale)); pw = 1; }
      } else fire(r, v);
      /* Full (dés) : la 1re Rune de la barre se déclenche une 2e fois */
      if (ctx.again && r === eff[0] && r.id !== 'repeteur') { const from = steps.length; fire(r, v); for (let k = from; k < steps.length; k++) steps[k].again = true; }
      /* Gravure (événements) : des dégâts fixes ajoutés à cette Rune pour la run */
      if (slots[r.slot] && slots[r.slot].b) { plus(r, Math.round(slots[r.slot].b * kd)); steps[steps.length - 1].engraved = true; }
      if (ed === 'or') plus(r, Math.round(EDITIONS.or.add * kd));
      else if (ed === 'prisme') times(r, EDITIONS.prisme.mult);
      if ((ed === 'or' || ed === 'prisme') && steps.length > before) steps[steps.length - 1].ed = ed;
    }
    return {total, critChance: Math.min(1, critChance), critMult: Math.round((critMult + critAdd) * 1000) / 1000, forceCrit, nextCrit, steps, used: {famCharge: usedFam}};
  }

  /* 12.4k, 1.2M, 3.4B, 5.6T, puis notation scientifique (7.89e18) : lisible même quand l'Abîme casse les maths (v12.5) */
  function fmt(n) {
    if (!Number.isFinite(n)) return n > 0 ? '∞' : n < 0 ? '-∞' : '0';
    n = Math.round(n);
    if (Math.abs(n) >= 1e15) { const e = Math.floor(Math.log10(Math.abs(n))), m = n / Math.pow(10, e); return (Math.round(m * 100) / 100) + 'e' + e; }
    const units = [[1e12, 'T'], [1e9, 'B'], [1e6, 'M'], [1e3, 'k']];
    for (const [size, unit] of units) {
      if (Math.abs(n) >= size) { const x = n / size; return (x >= 100 ? Math.round(x) : Math.round(x * 10) / 10) + unit; }
    }
    return String(n);
  }

  const price = rune => { const d = BY_ID[rune.id]; return Math.round(d.price * (rune.plus ? 1.5 : 1)) + (EDITIONS[rune.ed] ? EDITIONS[rune.ed].price : 0); };
  /* Les Runes de départ : ni verrouillées, ni Légendaires */
  const starters = () => CATALOG.filter(r => !r.locked && !r.token && r.rarity !== 'legendary').map(r => r.id);
  return {CLIENT_CAP, FIZZ, PEEL, ACROBAT, BULL, GROWERS, CITADEL, COLLECT_CAP, COLLECT_NEXT, TITAN_COST, GOLD_CAP, SLOTS, MAX_SLOTS, EDITIONS, STACKS, CLOCK, status, capacity, fit, CATALOG, FLAT, get, val, amount, effective, count, sum, prod, evaluate, fmt, price, starters};
})();

if (typeof module !== 'undefined') module.exports = RogueRunes;
