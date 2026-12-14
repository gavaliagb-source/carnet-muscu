/* Donjon roguelite (V1) : moteur de combat tour par tour, pur et déterministe.
   Chaque fonction reçoit un état, en renvoie un NOUVEAU (l'ancien n'est jamais modifié) avec la liste des événements à animer.
   L'état est du JSON simple : il se sauvegarde tel quel entre deux cases. Le hasard vient de la graine de la run.
   Ce module ne touche jamais aux données de musculation, à l'XP ni au Raid : il ne connaît que la run. */
const RogueEngine = (() => {
  const Runes = typeof module !== 'undefined' ? require('./rogue-runes.js') : RogueRunes;
  const MapGen = typeof module !== 'undefined' ? require('./rogue-map.js') : RogueMap;
  const Dice = typeof module !== 'undefined' ? require('./rogue-dice.js') : RogueDice;
  /* v12.5 : Lancers de barre. burglar : Lancers en plus avec le Cambrioleur. max : jamais plus de 5 Lancers dans un tour (garde-fou). */
  const THROWS = {burglar: 1, max: 5};
  const AP = 3, WEAPON_MULT = 2.2, WEAPON_COOLDOWN = 2, HEAL_AFTER_WIN = .15, WEAK = .75, FAMILIAR_CHARGES = 3, FAMILIAR_TURNS = 2;
  const clone = value => JSON.parse(JSON.stringify(value));
  /* Équilibrage : les ennemis se mesurent au joueur. Les valeurs des fiches d'ennemis sont écrites pour un héros de référence
     (20 dégâts de base, 110 PV). Leurs PV et leur Garde suivent les dégâts de base du joueur, leurs coups suivent ses PV max :
     un monstre normal tient 4 à 5 tours sans Rune, une Élite ou un Boss demande un vrai combo, à tout niveau. */
  /* v12.4 « Rythme & Économie » : fini les sacs à PV. PV ÷1,5 (normal), ÷2,4 (Élite, Gardien), ÷1,4 (Boss) ; coups relevés pour garder le même taux de victoire
     (simulation de runs entières, scripts/rogue-sim.js). v12.3 : hp {mob: 3.4, elite: 4.8, boss: 6}, dmg {mob: 1.9, elite: 1.5, boss: 1.2}, Fureur +10 % dès le tour 8. */
  /* v12.5 « Rupture & Abîme » : PV des étages 1 à 3 inchangés, puis courbe de fin de run (late) ; coups ajustés pour 5 emplacements de Runes.
     Simulation v12.10.2 (scripts/rogue-sim.js --smart, 6 000 runs) : joueur optimisé 60-63 % en expert et 36-39 % en jeu moyen, Normal ~2,3 tours, Élite ~2,7, Boss ~3,8.
     L'ancien joueur simulé (achète la Rune la plus chère, ne range jamais sa barre) tombe à 27-31 % en expert et 12-17 % en jeu moyen. */
  /* v12.10.2 (6 000 runs d'un joueur optimisé) : ennemis normaux ×3,0 au lieu de 2,3 et courbe de fin de run plus raide pour eux, Boss ×6,5 au lieu de 4,2, Gardien ×1,5 au lieu de 1,1.
     v12.11 : Boss ×5,8, pour compenser les Malédictions de Boss (simulation par Biome : 55 à 63 % en expert optimisé). */
  /* v12.14 : early = ennemis normaux des étages 1 à 3 (+20 % de PV, +15 % de dégâts) ; CLEAN = prime « Combat propre » */
  const CLEAN = 6;
  /* v12.15.1 : Venin Pur, +50 % de Poison posé par les faces Poison */
  const VENOM = .5;
  /* v12.15.1 : reso = valeur d'un redéclenchement de Résonance (Épées seulement) ; surgeMax = Lancers bonus de Déferlante par combat */
  const TUNE = {vet: {mob: 1.5, elite: 1.2, boss: 1.1}, vetDmg: {mob: 1.5, elite: 1, boss: 1}, vetRoll: 1, vetCurve: [1, 1.3, 1.8, 2, 1.25, .5], /* 12.74.0 : après les 3 premières runs : 1 Relance de moins par tour, monstres normaux qui frappent 50 % plus fort (on peut mourir dès l'étage 1), PV des monstres ×1,5 (avant ×2,2 : combats trop longs) */ gearK: .5, dusk: 1, duskOnce: true, reso: .4, surgeMax: 3, early: {to: 3, hp: 1.2, dmg: 1.15}, guardianHp: 1.5, refDmg: 20, refHp: 110, hp: {mob: 3.9, elite: 2.75, boss: 7.6}, dmg: {mob: 1.65, elite: 1.9, boss: 1.15}, lateDmg: {mob: .06, elite: .03, boss: 0}, /* 12.66.0 : Élites et Boss plus durs (avant : Élite 2,0 et 1,95, Boss 5,8 et 1,15). 12.68.0 : lateDmg = à partir de l'étage 4, les coups des monstres normaux (+12 % par étage) et des Élites (+6 %) montent en plus de la courbe : chaque combat doit pouvoir se perdre, comme chaque manche de Balatro. Étages 1 à 3 inchangés (jouables sans Rune) */ guard: 1.6,
    /* Parade : 13 % des PV max. Une seule Parade ne bloque plus un coup normal en entier. */
    parry: .13,
    /* Fureur : une Élite ou un Boss frappe 15 % plus fort à chaque tour après le 5e (combats plus courts), et 2 tours plus tard le Bouclier commence à céder. */
    fury: .15, furyFrom: 5, furyMob: 3, furyPierce: .05, furyPierceMax: .5, furyPierceDelay: 2, bastionCap: 1,
    /* Dés Runiques (v11). sword, shield : ce que vaut une face par rapport à une Attaque de base ou une Parade entière.
       12.77.0 : la face Surcharge (éclair) est devenue la face Charge : chaque éclair joué remplit la jauge de Compétence (c.charge), qui reste d'un tour à l'autre pendant le combat ;
       skillAt : charges pour une Compétence, chargeMax : plafond de la jauge, hurtAt : part des PV max perdue en un tour ennemi qui donne hurtCharge charge(s). poison : part des dégâts de base posée en Poison, poisonKeep : ce qu'il en reste après chaque fin de tour (1 : il ne baisse pas).
       gold : Or d'une face Or. spikes : dégâts renvoyés par un Bouclier Épineux. */
    /* v12.5 : courbe de fin de run (5 emplacements de Runes et synergies). Étages 1 à 3 : PV de la v12.4. Ensuite, les PV montent plus vite :
       ×(1 + k × (étage − 3)^pow) selon le rang [k, pow] : bien plus raide pour les Élites et le Gardien. Au-delà du Boss (l'Abîme), c'est la croissance de RogueMap.scale qui prend le relais. */
    late: {from: 3, mob: [.55, 1.3], elite: [.35, 1], boss: [.08, 1.3]},
    dice: {sword: .5, shield: .45, poison: .5, poisonKeep: 1, gold: 3, spikes: .5, skillAt: 3, chargeMax: 6, hurtAt: .1, hurtCharge: 1,
      /* v12.8 : Emballement. Dans un même Lancer de barre, chaque coup après le premier frappe 12 % plus fort que le précédent, et ça se cumule
         (×1,12, ×1,25, ×1,40…). Trois Épées y gagnent peu ; une cascade de redéclenchements s'envole. */
      chain: .12}};

  /* Compétence de classe (2 PA). Les 4 classes de base et le Sage suivent le cahier des charges ; les 5 autres hybrides sont des propositions. */
  const SKILLS = {
    g: {name: ['Brise-garde', 'Guardbreaker'], mult: 1.8, pierce: 1},
    r: {name: ['Marque', 'Mark'], mult: 1.2, mark: .25},
    m: {name: ['Enchaînement', 'Flurry'], mult: .9, hits: 2},
    s: {name: ['Lumière', 'Light'], mult: 1.2, heal: .1},
    gm: {name: ['Poing de fer', 'Iron fist'], mult: 1.6, pierce: 1, shield: 8},
    gs: {name: ['Marteau sacré', 'Holy hammer'], mult: 1.5, heal: .08},
    gr: {name: ['Charge', 'Charge'], mult: 1.4, opener: 2},
    mr: {name: ['Assassinat', 'Assassinate'], mult: 1.3, crit: .5},
    rs: {name: ['Ronces', 'Thorns'], mult: 1.3, bleed: 8},
    ms: {name: ['Éveil', 'Awakening'], mult: 1.6, ap: 1}
  };
  /* Attaque d'arme (2 PA, recharge 2 tours), selon le type de l'arme équipée */
  const WEAPONS = {
    f: {name: ['Coup écrasant', 'Crushing blow'], crit: true},
    l: {name: ['Percée', 'Pierce'], pierce: 1},
    t: {name: ['Entaille', 'Gash'], bleed: 15},
    g: {name: ['Double lame', 'Twin blades'], hits: 2, mult: 1.1},
    v: {name: ['Tir lointain', 'Long shot'], ap: 1},
    n: {name: ['Estoc', 'Thrust'], mult: 2.6},
    /* Phase 3 : Bâton (le coup empoisonne) et Épée et bouclier (le coup donne du Bouclier) */
    a: {name: ['Trait arcanique', 'Arcane bolt'], mult: 2.2, poison: 6},
    b: {name: ['Coup de bouclier', 'Shield bash'], mult: 1.8, shield: .6}
  };
  /* Phase 4 : rééquilibré (le soin dominait) : dégâts 1,8 × dégâts de base, soin 2,8 % des PV max, brise-garde = Garde retirée + 0,9 × dégâts de base ; × puissance du stade */
  /* 12.80.0 : le familier se bat (run.fam). hp : ses PV max = PV max du héros × hp × stade (famPow). guard : part de ce qui passe ton Bouclier qu'il prend à ta place, selon sa posture
     (front devant : il encaisse plus mais n'agit pas ; side à tes côtés ; back derrière : il n'encaisse rien et charge son action 2 fois plus vite).
     ko : PV avec lesquels il revient au combat suivant après un K.-O. might : son action vaut lo à lo + span selon ses PV. bite : Morsure (× dégâts de base). heal : face Soin (part des PV max du héros). */
  const FAM = {hp: .25, guard: {front: .5, side: .2, back: 0}, back: 2, ko: .5, might: {lo: .5, span: .5}, bite: .5, heal: .06, POS: ['side', 'front', 'back']};
  const FAMILIARS = {damage: 2.5, heal: .04, break: 1, breakDmg: 1.25} /* 12.69.0 : familiers plus forts (avant 1,8 ; 0,028 ; 0,9) */;
  /* Potions : 3 emplacements, utilisables gratuitement pendant un combat (elles ne comptent pas comme une action).
     POTION_CASH : Or reçu quand on convertit une potion gagnée alors que la ceinture est pleine. */
  const POTION_SLOTS = 3, POTION_CASH = 10;
  const belt = list => Array.from({length: POTION_SLOTS}, (_, k) => (list || [])[k] || null);
  const POTIONS = {
    soin: {name: ['Potion de soin', 'Healing potion'], price: 50, heal: .35, desc: ['Rend 35 % de tes PV max.', 'Restores 35% of your max HP.']},
    energie: {name: ['Fiole de Relance', 'Reroll vial'], price: 55, ap: 2, desc: ['+2 Relances tout de suite, pour le tour en cours.', '+2 Rerolls right away, for the current turn.']},
    rage: {name: ['Potion de rage', 'Rage potion'], price: 55, rage: 2, desc: ['Ton prochain coup fait ×2 dégâts.', 'Your next hit deals ×2 damage.']},
    bouclier: {name: ['Potion de bouclier', 'Shield potion'], price: 45, shield: .27, desc: ['Bouclier égal à 27 % de tes PV max.', 'Shield equal to 27% of your max HP.']},
    /* v12 : potions tactiques. target = ce qu'il faut toucher avant qu'elles agissent. */
    miroir: {name: ['Huile de Miroir', 'Mirror oil'], price: 50, mirror: true, target: 'dice', desc: ['Touche un de tes dés, puis un second : le second copie la face du premier pour ce tour.', 'Tap one of your dice, then a second one: the second copies the face of the first for this turn.']},
    entrave: {name: ['Sceau d’Entrave', 'Binding seal'], price: 60, bind: true, target: 'foe', desc: ['Touche un dé de l’ennemi : il est brisé pour ce tour et ne fait rien.', 'Tap one of the enemy’s dice: it is broken for this turn and does nothing.']}
  };
  /* Dés de l'ennemi (v12) : 2 dés pour un ennemi normal, 3 pour une Élite, un Gardien ou un Boss. Ils découpent l'intention du tour, sans changer son total.
     Sabotage (Élites, Gardiens, Boss) : quand un dé est libre, il peut devenir Gel, Brûlure ou Malédiction. from : jamais avant ce tour. burn : dégâts de base de la Brûlure.
     cost : un ennemi qui sabote frappe moins fort ce tour-là (il y consacre un dé), pour que la difficulté d'ensemble ne bouge pas. */
  const EDICE = {mob: 5, elite: 5, boss: 5};
  /* Duel 5 contre 5 (v12.2) : l'ennemi lance 5 vrais dés. Les dés d'Attaque et de Garde ont 6 faces de force différente (x), et forment des combinaisons
     quand plusieurs montrent la même face. La valeur de base est réglée pour que la moyenne du tour reste exactement l'intention prévue :
     un bon lancer frappe plus fort, un mauvais moins fort. idleGuard : Garde de base d'un tour sans attaque ni Garde (il se couvre en préparant son coup). */
  const FOE = {
    faces: {A1: {k: 'atk', x: .7, name: ['Griffe', 'Claw']}, A2: {k: 'atk', x: 1, name: ['Frappe', 'Strike']}, A3: {k: 'atk', x: 1.4, name: ['Coup lourd', 'Heavy blow']},
      G1: {k: 'guard', x: 1, name: ['Garde', 'Guard']}, G2: {k: 'guard', x: 1.5, name: ['Rempart', 'Bulwark']}},
    dice: {mob: {atk: ['A1', 'A1', 'A1', 'A2', 'A2', 'A3'], guard: ['G1', 'G1', 'G1', 'G1', 'G2', 'G2']}, elite: {atk: ['A1', 'A2', 'A2', 'A2', 'A3', 'A3'], guard: ['G1', 'G1', 'G1', 'G2', 'G2', 'G2']}},
    combos: {quinte: 1.75, carre: 1.5, full: 1.35, brelan: 1.25, double: 1.15, paire: 1.1}, order: ['quinte', 'carre', 'full', 'brelan', 'double', 'paire'],
    names: {quinte: ['Quinte', 'Five of a kind'], carre: ['Carré', 'Four of a kind'], full: ['Full', 'Full house'], brelan: ['Brelan', 'Three of a kind'], double: ['Double Paire', 'Two pairs'], paire: ['Paire', 'Pair']},
    idleGuard: 6, plain: {atk: 'A2', guard: 'G1'}
  };
  const SABOTAGE = {chance: {elite: .4, boss: .5}, from: 2, burn: 5, cost: .15, kinds: ['gel', 'brulure', 'malediction'], home: {givre: 'gel', forge: 'brulure', neant: 'malediction'}, homeWeight: 2};
  /* Relance forcée : à 0 Relance, on peut en payer une en PV, 2 fois par tour au plus, jamais en dessous de 1 PV */
  const FORCE = {cost: .1, max: 0}; /* 12.89.0 : la relance forcée (payée en PV) est retirée à la demande du propriétaire : max 0 la coupe, le code reste pour les sauvegardes en cours */
  const EFFECTS = ['charge', 'weak', 'bleed', 'poison', 'chill', 'heal', 'temper', 'drain', 'sap', 'gust', 'petrify', 'distort', 'devour'];
  /* Reliques : un passif pour toute la run, sans prendre de place dans la barre de Runes */
  const RELICS = {
    sablier: {name: ['Sablier fêlé', 'Cracked hourglass'], price: 130, desc: ['+1 Relance au tour 1 de chaque combat.', '+1 Reroll on turn 1 of every fight.']},
    coeur: {name: ['Cœur de pierre', 'Stone heart'], price: 120, hp: .15, desc: ['+15 % de PV max pour toute la run.', '+15% max HP for the whole run.']},
    jeton: {name: ['Jeton du marchand', 'Merchant’s token'], price: 90, desc: ['La première relance de chaque boutique est gratuite.', 'The first reroll in every shop is free.']},
    pierre: {name: ['Pierre à aiguiser', 'Whetstone'], price: 140, dmg: 1.1, desc: ['+10 % de dégâts de base.', '+10% base damage.']},
    bandage: {name: ['Bandages bénis', 'Blessed bandages'], price: 110, heal: .3, desc: ['Après une victoire, tu récupères 30 % de tes PV max au lieu de 15 %.', 'After a win, you recover 30% of your max HP instead of 15%.']},
    bourse: {name: ['Bourse sans fond', 'Bottomless purse'], price: 100, gold: 1.25, desc: ['+25 % d’Or gagné en combat.', '+25% Gold earned from fights.']},
    egide: {name: ['Égide', 'Aegis'], price: 120, desc: ['Tu commences chaque combat avec une Parade entière de Bouclier.', 'You start every fight with one full Parry of Shield.']},
    croc: {name: ['Croc de loup', 'Wolf fang'], price: 110, bleed: 8, desc: ['Ton premier coup de chaque combat applique du Saignement.', 'Your first hit of every fight applies Bleed.']},
    /* Reliques de Boss : offertes par le Gardien de l'étage 6, un gros bonus et une contrepartie. Jamais en boutique ni sur les Élites. */
    calice: {boss: true, name: ['Calice de Sang Noir', 'Black Blood Chalice'], desc: ['+1 Relance à chaque tour. Mais tu ne te soignes plus hors combat : ni au Feu de camp, ni après une victoire, ni dans les salles Mystère.', '+1 Reroll every turn. But you no longer heal outside fights: not at the Campfire, not after a win, not in Mystery rooms.']},
    sceau: {boss: true, hp: .2, name: ['Sceau du Vide', 'Void Seal'], desc: ['+1 emplacement de Rune (6 au plus). Mais tu perds 20 % de tes PV max.', '+1 Rune slot (6 at most). But you lose 20% of your max HP.']},
    maudite: {boss: true, gold: 1.5, price: 1.2, name: ['Bourse du Marchand Maudit', 'Cursed Merchant’s Purse'], desc: ['+50 % d’Or gagné en combat et en intérêts. Mais tous les prix en Boutique montent de 20 %.', '+50% Gold from fights and interest. But every Shop price rises by 20%.']},
    coeurtitan: {boss: true, hp: .35, parry: 1.15, name: ['Cœur de Titan', 'Titan Heart'], desc: ['+35 % de PV max et +15 % de Bouclier sur tes Parades. Mais tu as 1 Relance de moins à chaque tour.', '+35% max HP and +15% Shield on your Parries. But you have 1 fewer Reroll every turn.']},
    ages: {boss: true, fury: 4, name: ['Sablier des Âges', 'Hourglass of Ages'], desc: ['Tes Runes à compteur gagnent le double à chaque déclenchement. Mais la Fureur des Élites et des Boss commence dès le tour 4.', 'Your counter Runes gain double on every trigger. But Elite and Boss Fury starts on turn 4.']},
    roi: {boss: true, dmg: 1.25, name: ['Lame Brisée du Roi', 'King’s Broken Blade'], desc: ['×1,25 dégâts sur toutes tes attaques. Mais tu commences chaque combat sans Bouclier et tu ne peux plus faire de Parade parfaite.', '×1.25 damage on all your attacks. But you start every fight with no Shield and can no longer land a Perfect Parry.']}
  };
  const BOSS_RELICS = Object.keys(RELICS).filter(id => RELICS[id].boss), SHOP_RELICS = Object.keys(RELICS).filter(id => !RELICS[id].boss);
  /* Paliers de difficulté : chaque Palier ajoute UNE règle à celles d'avant. L'Or gagné en combat monte de 8 % par Palier. */
  /* v12.12 : +5 % d'Or de combat par Palier (8 % avant) : l'excès d'Or rendait les Paliers 6 à 8 plus faciles que le 5 */
  /* v12.15.2 : +7 % d'Or par Palier (5 % avant), pour garder le Palier 10 autour de 40 % de victoire */
  const TIER_MAX = 10, TIER_GOLD = .07;
  /* v12.11 : Paliers refondus. Fini les doublons « encore +PV / encore +dégâts » : chaque Palier ajoute une vraie règle, Malédictions et Affixes compris. */
  const TIER_STEPS = [null, null,
    {hp: .2, text: ['Ennemis : +20 % de PV', 'Enemies: +20% HP']}, /* 12.67.0 : Paliers 2 à 4 plus marqués (avant +12 % PV, +10 % dégâts, rien de plus au 4) */
    {dmg: .15, text: ['Ennemis : +15 % de dégâts', 'Enemies: +15% damage']},
    {hp: .1, dmg: .05, text: ['Le Gardien de l’étage 6 reçoit aussi une Malédiction de Boss ; ennemis : encore +10 % de PV et +5 % de dégâts', 'The floor 6 Guardian also gets a Boss Curse; enemies: another +10% HP and +5% damage']},
    {reroll: .25, text: ['Chaque Élite porte un Affixe ; relances de Boutique 25 % plus chères', 'Every Elite carries an Affix; Shop rerolls cost 25% more']},
    {heal: -.4, text: ['Soins hors combat réduits de 40 %', 'Out-of-fight healing cut by 40%']},
    {fury: 2, text: ['Fureur des Élites et des Boss 2 tours plus tôt', 'Elite and Boss Fury starts 2 turns earlier']},
    {eternal: .25, text: ['Runes Éternelles : 1 Rune de Boutique sur 4 est Éternelle (impossible de la vendre ou de la remplacer)', 'Eternal Runes: 1 Shop Rune in 4 is Eternal (it cannot be sold or replaced)']},
    {price: .15, bossRoll: 1, text: ['Prix en Boutique : +15 % ; 1 Relance de moins par tour contre le Boss final (0 possible : Relance forcée)', 'Shop prices: +15%; 1 fewer Reroll per turn against the final Boss (0 possible: Forced reroll)']},
    {big: .15, curse2: 1, text: ['Le Boss final porte 2 Malédictions ; Élites, Gardien et Boss : +15 % de PV', 'The final Boss carries 2 Curses; Elites, Guardian and Bosses: +15% HP']}];
  function tierMods(tier) {
    const t = Math.max(1, Math.min(TIER_MAX, tier | 0 || 1)), m = {tier: t, hp: 1, dmg: 1, heal: 1, reroll: 1, price: 1, fury: 0, big: 1, eternal: 0, bossRoll: 0, curse2: 0, gold: 1 + TIER_GOLD * (t - 1)};
    for (let k = 2; k <= t; k++) for (const key of ['hp', 'dmg', 'heal', 'reroll', 'price', 'fury', 'big', 'eternal', 'bossRoll', 'curse2']) if (TIER_STEPS[k][key]) m[key] += TIER_STEPS[k][key];
    return m;
  }
  const mods = x => tierMods(x && x.tier);
  /* v12.8 : Chartes de Marché. Achetées en Boutique, elles changent toutes les Boutiques suivantes de la run (run.charters). Une seule de chaque.
     etal : +1 Rune en vente. rabais : tous les prix −20 %. flair : Runes rares et épiques plus fréquentes. relance : Relance de Boutique à moitié prix. */
  const CHARTERS = {
    etal: {name: ['Charte de l’Étal', 'Stall Charter'], cost: 55, icon: 'plus', size: 1},
    rabais: {name: ['Charte du Rabais', 'Discount Charter'], cost: 60, icon: 'coin', discount: .8},
    flair: {name: ['Charte du Flair', 'Flair Charter'], cost: 55, icon: 'star', weights: [['common', 34], ['rare', 44], ['epic', 22]]},
    relance: {name: ['Charte de la Relance', 'Reroll Charter'], cost: 45, icon: 'repeat', reroll: .5}
  };
  /* v12.8 : Arcanes. Cartes à usage unique vendues en Boutique : l'effet est immédiat, à l'achat. face : il faut choisir une face d'un de ses dés.
     forge : pose un Matériau tiré au hasard sur la face choisie. mue : la face choisie devient une face spéciale tirée au hasard.
     cachet : pose un Sceau tiré au hasard sur la face choisie. etoile : +1 niveau à une combinaison tirée au hasard. fortune : double ton Or de run, +25 au plus. */
  const ARCANA = {
    forge: {name: ['Arcane de la Forge', 'Arcanum of the Forge'], cost: 22, icon: 'shield', face: true},
    mue: {name: ['Arcane de la Mue', 'Arcanum of Change'], cost: 20, icon: 'repeat', face: true},
    cachet: {name: ['Arcane du Cachet', 'Arcanum of the Signet'], cost: 24, icon: 'lock', face: true},
    etoile: {name: ['Arcane de l’Étoile', 'Arcanum of the Star'], cost: 18, icon: 'star'},
    fortune: {name: ['Arcane de la Fortune', 'Arcanum of Fortune'], cost: 12, icon: 'coin', cap: 25},
    /* v12.10 : très rare. Copie une de tes Runes au hasard ; barre pleine, la copie est Négative (elle apporte sa place). */
    reflet: {name: ['Arcane du Reflet', 'Arcanum of the Mirror'], cost: 45, icon: 'copy', rare: true}
  };
  const ARCANA_COMMON = Object.keys(ARCANA).filter(id => !ARCANA[id].rare);
  /* Chance qu'un étal propose l'Arcane du Reflet à la place d'un de ses Arcanes : petit étal, étal d'Élite ou de Gardien ; doublée en Mode Infini */
  const REFLET = {small: .02, big: .07, endless: 2};
  /* v12.9 : 2 emplacements d'Arcanes. Un Arcane acheté ou gagné s'y range ; on l'utilise quand on veut, en Boutique ou au Feu de camp.
     run.arcanaNeg : copies Négatives (L'Architecte), qui ne prennent pas de place. */
  const ARCANA_SLOTS = 2;
  /* v12.13 : l'Occultiste a un 3e emplacement d'Arcane */
  const arcSlots = run => ARCANA_SLOTS + ((DECKS[run && run.deck] || {}).arcSlots || 0);
  const arcanaOf = run => Array.from({length: arcSlots(run)}, (_, k) => ARCANA[(run.arcana || [])[k]] ? run.arcana[k] : null);
  function takeArcana(run, id, neg = false) {
    if (!ARCANA[id]) return null;
    if (neg) return {...run, arcanaNeg: [...(run.arcanaNeg || []).filter(x => ARCANA[x]), id]};
    const arcana = arcanaOf(run), slot = arcana.indexOf(null);
    if (slot < 0) return null;
    arcana[slot] = id;
    return {...run, arcana};
  }
  const chartered = (run, id) => !!(run && Array.isArray(run.charters) && run.charters.includes(id));
  const has = (x, id) => (x.relics || []).includes(id);
  /* Parchemins de Maîtrise : chaque niveau gagné renforce une des 4 actions pour toute la run (Niv. 1 au départ, Niv. 5 au maximum) */
  const MASTERY = {max: 4, price: 60, priceStep: 25,
    basic: {step: .15, name: ['Parchemin d’Attaque', 'Attack scroll'], desc: ['Attaque (tes Épées) : +15 % de dégâts par niveau.', 'Attack (your Swords): +15% damage per level.']},
    parry: {step: .2, name: ['Parchemin de Parade', 'Parry scroll'], desc: ['Parade (tes Boucliers) : +20 % de Bouclier par niveau.', 'Parry (your Shields): +20% Shield per level.']},
    skill: {step: .15, name: ['Parchemin de Compétence', 'Skill scroll'], desc: ['Compétence de classe : +15 % de dégâts et d’effets par niveau.', 'Class skill: +15% damage and effects per level.']},
    weapon: {step: .15, quick: 2, name: ['Parchemin d’Arme', 'Weapon scroll'], desc: ['Attaque d’arme : +15 % de dégâts par niveau. Au Niv. 3, recharge réduite de 1 tour.', 'Weapon attack: +15% damage per level. At Lv. 3, recharge reduced by 1 turn.']}};
  const ACTIONS = ['basic', 'parry', 'skill', 'weapon'];
  const lvl = (x, k) => Math.max(0, Math.min(MASTERY.max, ((x && x.mastery) || {})[k] || 0));
  const ML = (x, k) => 1 + MASTERY[k].step * lvl(x, k);
  const cooldown = x => Math.max(1, WEAPON_COOLDOWN - (x.player && x.player.cdm ? 1 : 0) - (x.player && LOAD[x.player.load] && LOAD[x.player.load].quick ? 1 : 0) - (lvl(x, 'weapon') >= MASTERY.weapon.quick ? 1 : 0) - (x.runes ? Runes.count(Runes.effective(x.runes, x.runes.findIndex(r => r && r.off)), 'sablier_noir') : 0));
  const scrollPrice = (run, k) => MASTERY.price + MASTERY.priceStep * lvl(run, k);
  /* v12.4 : Parchemin en Boutique, 40 Or puis +12 par niveau déjà gagné (40, 52, 64, 76) */
  const scrollCost = (run, k) => 40 + 12 * lvl(run, k);
  function addScroll(run, k) {
    if (!MASTERY[k] || !MASTERY[k].step || lvl(run, k) >= MASTERY.max) return null;
    return {...run, mastery: {...(run.mastery || {}), [k]: lvl(run, k) + 1}};
  }
  /* Intérêts : après une victoire, +5 Or par tranche de 50 Or de run déjà en poche, 25 au plus */
  const INTEREST = {per: 50, gain: 5, cap: 25};
  const POISON = .8, POTION_BOOST = 1.5, GUARDIAN_HP = TUNE.guardianHp;
  /* Biomes : un décor, un Boss attitré, une règle et des familles de Runes favorisées. Les Catacombes sont le mode classique. */
  const BIOMES = {
    catacombes: {name: ['Les Catacombes Runiques', 'The Runic Catacombs'], rule: ['Mode classique', 'Classic mode'], short: ['Aucune règle en plus, Boss au hasard.', 'No extra rule, random Boss.'], boss: null, loot: [],
      desc: ['Aucune règle spéciale. Le Boss est tiré au hasard parmi les trois.', 'No special rule. The Boss is drawn at random among the three.']},
    givre: {name: ['La Crypte de Givre', 'The Frost Crypt'], rule: ['Froid Mordant', 'Biting Cold'], short: ['Bouclier au départ, −10 % de dégâts avant ta 1re Parade.', 'Shield at the start, −10% damage until your 1st Parry.'], boss: 'blizzard', loot: ['fort', 'echo'], shield: .15, cold: .9,
      desc: ['Tu commences chaque combat avec du Bouclier (15 % de tes PV max), mais tes attaques font −10 % de dégâts tant que tu n’as pas joué une Parade dans le combat.', 'You start every fight with Shield (15% of your max HP), but your attacks deal −10% damage until you have played a Parry in the fight.'],
      lootText: ['Runes de Garde et de Tempo plus fréquentes.', 'Guard and Tempo Runes show up more often.']},
    forge: {name: ['La Forge Abyssale', 'The Abyssal Forge'], rule: ['Chaleur de l’Enclume', 'Heat of the Anvil'], short: ['Tout le monde frappe 15 % plus fort.', 'Everyone hits 15% harder.'], boss: 'titan_enclume', loot: ['crit', 'sang'], heat: 1.15, campHeal: .2, scrolls: 1,
      desc: ['Tout le monde frappe 15 % plus fort, toi comme les ennemis. Au Feu de camp, Forger soigne aussi 20 % de tes PV.', 'Everyone hits 15% harder, you and the enemies alike. At the Campfire, Forging also heals 20% of your HP.'],
      lootText: ['Runes de Critique et de Sacrifice plus fréquentes, et un Parchemin de plus en Boutique.', 'Critical and Sacrifice Runes show up more often, and one more Scroll in the Shop.']},
    neant: {name: ['Le Sanctuaire du Néant', 'The Void Sanctuary'], rule: ['Distorsion Runique', 'Runic Distortion'], short: ['Éditions 2 fois plus fréquentes, Fureur dès le tour 4.', 'Editions twice as common, Fury from turn 4.'], boss: 'archonte', loot: ['alch', 'gold'], editions: 2, furyFrom: 4,
      desc: ['Les Éditions spéciales apparaissent 2 fois plus souvent, mais la Fureur des Élites et des Boss commence dès le tour 4 au lieu du tour 5.', 'Special Editions show up twice as often, but Elite and Boss Fury starts on turn 4 instead of turn 5.'],
      lootText: ['Runes d’Alchimie et d’Économie plus fréquentes.', 'Alchemy and Economy Runes show up more often.']}
  };
  /* v12.11 : Malédictions de Boss. Une par Boss (et par Gardien dès le Palier 4, et sur tous les Boss du Mode Infini), tirée à la création de la carte
     et posée sur le nœud (node.curse) : le joueur la lit sur la carte et s'y prépare en Boutique. Briseur de Sceaux l'annule. */
  const CURSES = {
    cecite: {name: ['Cécité', 'Blindness'], desc: ['À chaque tour, une de tes Runes au hasard est éteinte.', 'Each turn, one of your Runes at random is switched off.']},
    sablier: {name: ['Sablier Fêlé', 'Cracked Hourglass'], desc: ['Tu as 1 Relance de moins par tour. À 0, il te reste la Relance forcée, payée en PV.', 'You have 1 fewer Reroll per turn. At 0, you still have the Forced reroll, paid in HP.']},
    verre: {name: ['Verre Fragile', 'Brittle Glass'], desc: ['Tes faces en Verre ont 2 fois plus de chances de se briser.', 'Your Glass faces are twice as likely to shatter.']},
    taxe: {name: ['Taxe de Sang', 'Blood Tax'], desc: ['Tes faces Or ne rapportent rien et te coûtent chacune 5 % de tes PV max.', 'Your Gold faces earn nothing and each costs you 5% of your max HP.'], cost: .05},
    fer: {name: ['Loi du Fer', 'Iron Law'], desc: ['Tes coups non critiques font −25 % de dégâts.', 'Your non-critical hits deal −25% damage.'], mult: .75},
    carapace: {name: ['Carapace Absolue', 'Absolute Shell'], desc: ['Il ne peut pas perdre plus de 40 % de ses PV max par tour.', 'It cannot lose more than 40% of its max HP per turn.'], cap: .4},
    silence: {name: ['Silence Runique', 'Runic Silence'], desc: ['Tes Runes Communes sont éteintes.', 'Your Common Runes are switched off.']},
    miroir: {name: ['Miroir Brisé', 'Broken Mirror'], desc: ['Tes Runes de copie (Miroir, Réminiscence) sont éteintes.', 'Your copy Runes (Mirror, Remembrance) are switched off.']},
    poids: {name: ['Poids Mort', 'Dead Weight'], desc: ['Ton dé le plus à gauche garde son premier jet : impossible de le relancer.', 'Your leftmost die keeps its first roll: it cannot be rerolled.']},
    faim: {name: ['Faim d’Acier', 'Steel Hunger'], desc: ['Juste avant chacune de ses attaques, tu perds 30 % de ton Bouclier.', 'Right before each of its attacks, you lose 30% of your Shield.'], eat: .3},
    echo: {name: ['Écho Sourd', 'Deaf Echo'], desc: ['Tes Sceaux de face ne font rien.', 'Your Face Seals do nothing.']},
    chaos: {name: ['Chaos de Barre', 'Bar Chaos'], desc: ['Au tour 1, l’ordre de ta barre de Runes est mélangé et verrouillé.', 'On turn 1, the order of your Rune bar is shuffled and locked.']}
  };
  const REAPER_ON_HIT = .5;
  const CURSE_IDS = Object.keys(CURSES), CURSE_GUARDIAN_TIER = 4;
  /* Une ou deux Malédictions (Palier 10) sur le même combat */
  const hexed = (c, id) => !!c && (c.curse === id || c.curse2 === id);
  /* v12.11 : Affixes d'Élites, à partir du Palier 5 et en Mode Infini (node.affix, visible sur la carte) */
  const AFFIXES = {
    blinde: {name: ['Blindé', 'Armoured'], desc: ['Commence avec une Garde égale à 25 % de ses PV max.', 'Starts with Guard equal to 25% of its max HP.'], guard: .25},
    vampirique: {name: ['Vampirique', 'Vampiric'], desc: ['Se soigne de 50 % des dégâts que tu ne bloques pas.', 'Heals for 50% of the damage you do not block.'], lifesteal: .5},
    epineux: {name: ['Épineux', 'Thorny'], desc: ['Tant qu’il a plus de 50 % de ses PV, chaque coup que tu lui portes te renvoie des dégâts.', 'While above 50% HP, every hit you land deals damage back to you.'], thorns: 2},
    hatif: {name: ['Hâtif', 'Hasty'], desc: ['Sa Fureur commence 1 tour plus tôt.', 'Its Fury starts 1 turn earlier.'], fury: 1},
    pilleur: {name: ['Pilleur', 'Looter'], desc: ['Chaque tour où son coup te touche, il te vole 15 Or. Tu les récupères à sa mort.', 'Each turn its hit lands, it steals 15 Gold from you. You get it back when it dies.'], gold: 15}
  };
  const AFFIX_IDS = Object.keys(AFFIXES), AFFIX_TIER = 5;
  /* Classes de départ (v12.13) : chacune a un passif qui dure toute la run. Trois se débloquent en ouvrant un Palier (unlock = Palier à avoir ouvert dans un Biome).
     picks : choix en plus dans les butins de Runes (v12.14 : ceux des Élites et du Gardien) et les Boosters ; critRoll : Relance offerte au 1er critique d'un combat ; brew / poison : Alchimiste ;
     craft : prix des Trempes et Sceaux de face ; arcSlots, arcStart, arcMore : Occultiste ; slots, rolls : Parieur.
     Simulation (expert optimisé, Palier 1) : avec les valeurs demandées (+5 % par Potion, Poison +20 %), l'Alchimiste gagnait 27 % de ses runs, et le Parieur 44 % sans Or de départ :
     d'où +10 % par Potion, Poison ×2,5 et +75 Or. Le Forgeron montait à 73 % : −10 % de PV max. */
  const DECKS = {
    aventurier: {die: 'lame', name: ['Aventurier', 'Adventurer'], tag: ['Polyvalent', 'Versatile'], picks: 1,
      desc: ['Le butin de Rune d’une Élite ou d’un Gardien te laisse choisir entre 2 Runes, et chaque Booster de Faces a 1 choix de plus. Aucune Rune au départ, une Potion de soin. Dés classiques : 2 Épées, 2 Boucliers, 1 Éclair, 1 Or.', 'The Rune reward of an Elite or a Guardian lets you pick between 2 Runes, and every Face Booster has 1 more choice. No Rune at the start, one Healing potion. Classic dice: 2 Swords, 2 Shields, 1 Bolt, 1 Gold.']},
    /* v12.14.1 : +25 Or au départ (Chasseur) et 110 Or au lieu de 75 (Parieur), pour compenser la fin des Runes après les combats normaux (450 runs chacun : 54 → 60 % et 51 → 58 %) */
    chasseur: {die: 'eclair', name: ['Chasseur', 'Hunter'], tag: ['Critiques', 'Crits'], rune: 'oeil', crit: .05, critRoll: 1, gold: 25,
      desc: ['Rune Œil de Faucon, +25 Or au départ et +5 % de chance de critique. À ton 1er coup critique de chaque combat : +1 Relance (au tour suivant si ton tour est fini). Ses dés ont 2 Éclairs, mais un seul Bouclier.', 'Hawkeye Rune, +25 Gold at the start and +5% critical chance. On your 1st critical hit of each fight: +1 Reroll (next turn if your turn is over). Its dice have 2 Bolts but a single Shield.']},
    alchimiste: {die: 'venin', name: ['Alchimiste', 'Alchemist'], tag: ['Poison', 'Poison'], potions: ['soin', 'soin'], brew: .1, poison: 2.5,
      desc: ['Chaque Potion bue donne +10 % de dégâts pour toute la run, et ton Poison fait ×2,5 dégâts. 2 Potions de soin au départ. Ses dés ont 2 faces Poison à la place d’une Épée et de l’Or.', 'Every Potion you drink gives +10% damage for the whole run, and your Poison deals ×2.5 damage. 2 Healing potions at the start. Its dice have 2 Poison faces instead of one Sword and the Gold.']},
    marchand: {die: 'fortune', name: ['Marchand', 'Merchant'], tag: ['Économie', 'Economy'], gold: 50, reroll: 1, hp: -.1,
      desc: ['+50 Or au départ et une première relance gratuite dans chaque Boutique. Ses dés ont 2 faces Or, sans Éclair. −10 % de PV max.', '+50 Gold at the start and a free first reroll in every Shop. Its dice have 2 Gold faces and no Bolt. −10% max HP.']},
    forgeron: {die: 'rempart', name: ['Forgeron', 'Blacksmith'], tag: ['Dés trempés', 'Tempered dice'], unlock: 2, forged: ['acier', 'acier', 'verre', 'verre', null, null], craft: .7, hp: -.1,
      desc: ['Ton 1er dé est déjà trempé : 2 faces en Acier, 2 faces en Verre. Les Trempes de Dé et les Sceaux de face coûtent 30 % moins cher en Boutique. −10 % de PV max.', 'Your 1st die is already tempered: 2 Steel faces, 2 Glass faces. Die Tempering and Face Seals cost 30% less in the Shop. −10% max HP.']},
    occultiste: {die: 'eclair', name: ['Occultiste', 'Occultist'], tag: ['Arcanes', 'Arcana'], unlock: 3, arcSlots: 1, arcStart: 1, arcMore: 2,
      desc: ['1 Arcane au hasard en réserve dès le départ et 3 emplacements d’Arcanes. Chaque étal propose 1 Arcane de plus, et les Runes Négatives sortent 2 fois plus souvent.', '1 random Arcanum in reserve from the start and 3 Arcanum slots. Every stall offers 1 more Arcanum, and Negative Runes show up twice as often.']},
    parieur: {die: 'maudit', name: ['Parieur', 'Gambler'], tag: ['6 Runes', '6 Runes'], unlock: 4, slots: 1, rolls: -1, gold: 110,
      desc: ['6 emplacements de Runes dès le départ et +110 Or pour commencer à les remplir, mais 1 Relance de moins par tour.', '6 Rune slots from the start and +110 Gold to begin filling them, but 1 fewer Reroll per turn.']}
  };
  /* Une classe est ouverte si le joueur a ouvert son Palier dans au moins un Biome (best = plus haut Palier ouvert) */
  const deckOpen = (id, best = 1) => !!DECKS[id] && (DECKS[id].unlock || 1) <= Math.max(1, best | 0);
  const deckOf = x => DECKS[x && x.deck] || DECKS.aventurier;
  const BIOME_LOOT = .2, RANDOM_BIOME_GOLD = 25;
  const biome = x => BIOMES[x && x.biome] || BIOMES.catacombes;
  const pickBiome = seed => Object.keys(BIOMES)[Math.abs(seed | 0) % 4];
  /* Ce qui dépend des Reliques de Boss et du Palier */
  const slotsOf = x => (has(x, 'sceau') ? 1 : 0) + (deckOf(x).slots || 0);
  const fitRunes = (x, list) => Runes.fit(list, slotsOf(x));
  const healOut = (run, amount) => has(run, 'calice') ? 0 : Math.max(0, Math.round(amount * mods(run).heal));
  const priceOf = (run, base) => Math.round(base * mods(run).price * (has(run, 'maudite') ? RELICS.maudite.price : 1) * (chartered(run, 'rabais') ? CHARTERS.rabais.discount : 1));
  const goldOf = (run, base) => Math.round(base * mods(run).gold * (has(run, 'maudite') ? RELICS.maudite.gold : 1));
  const furyStart = c => Math.min(biome(c).furyFrom || TUNE.furyFrom, has(c, 'ages') ? RELICS.ages.fury : TUNE.furyFrom) - mods(c).fury - (c && c.affix === 'hatif' ? AFFIXES.hatif.fury : 0);
  const grow = x => has(x, 'ages') ? 2 : 1;
  const campHeal = run => healOut(run, run.player.maxHp * .5);
  const forgeHeal = run => healOut(run, run.player.maxHp * (biome(run).campHeal || 0));

  /* Ennemis : PV de base à l'étage 1 et suite d'intentions selon le numéro du tour. Les valeurs sont multipliées par l'échelle de l'étage. */
  const cycle = (turn, list) => list[(turn - 1) % list.length];
  const ENEMIES = {
    loup: {pack: 2, name: ['Loup des cendres', 'Ash wolf'], tier: 'mob', hp: 95, intent: t => cycle(t, [{dmg: 6, hits: 2}, {dmg: 13}]),
      passive: {name: ['Meute', 'Pack'], desc: ['Un tour sur deux, il mord deux fois : deux petits coups à bloquer.', 'Every other turn it bites twice: two small hits to block.']}},
    golem: {name: ['Golem de givre', 'Frost golem'], tier: 'mob', hp: 100, intent: t => cycle(t, [{guard: 18}, {dmg: 22}]),
      passive: {name: ['Carapace', 'Shell'], desc: ['Il se protège un tour, puis frappe très fort le suivant. Frappe-le quand sa Garde est tombée, pare son gros coup.', 'It guards one turn, then hits very hard the next. Strike when its Guard is down, parry its big hit.']}},
    araignee: {pack: 2, name: ['Araignée runique', 'Runic spider'], tier: 'mob', hp: 90, intent: t => cycle(t, [{dmg: 7, poison: true}, {dmg: 12}, {dmg: 12}]),
      passive: {name: ['Venin', 'Venom'], desc: ['Sa morsure empoisonne si elle te touche : tes dégâts baissent de 20 % jusqu’à ta prochaine Parade.', 'Its bite poisons you if it lands: your damage drops by 20% until your next Parry.']}},
    sentinelle: {name: ['Sentinelle de fer', 'Iron sentinel'], tier: 'mob', hp: 95, thorns: 2, intent: t => cycle(t, [{guard: 16, dmg: 6}, {dmg: 12}]),
      passive: {name: ['Piquants', 'Spikes'], desc: ['Tant qu’elle a de la Garde, chaque coup que tu lui portes te renvoie des dégâts.', 'While it has Guard, every hit you land on it deals damage back to you.']}},
    spectre: {name: ['Spectre affamé', 'Starving specter'], tier: 'mob', hp: 82, lifesteal: 1, intent: t => cycle(t, [{dmg: 11}, {dmg: 11}, {dmg: 15}]),
      passive: {name: ['Faim', 'Hunger'], desc: ['Il se soigne de 100 % des dégâts que tu ne bloques pas. Pare, ou tue-le vite.', 'It heals for 100% of the damage you do not block. Parry, or kill it fast.']}},
    chevalier: {name: ['Chevalier d’obsidienne', 'Obsidian knight'], tier: 'elite', hp: 230, intent: t => cycle(t, [{guard: 35}, {charge: true}, {dmg: 42}]),
      passive: {name: ['Coup chargé', 'Charged blow'], desc: ['Il se protège, prépare son coup pendant un tour, puis frappe énormément. Garde ta Parade pour ce tour-là.', 'It guards, winds up for a turn, then hits enormously. Save your Parry for that turn.']}},
    hydre: {name: ['Hydre des brumes', 'Mist hydra'], tier: 'elite', hp: 210, intent: t => cycle(t, [{dmg: 9, hits: 2}, {dmg: 9, hits: 2}, {dmg: 7, hits: 2, bleed: 3}]),
      passive: {name: ['Deux têtes', 'Two heads'], desc: ['Elle frappe toujours deux fois. Un tour sur trois, ses morsures te font saigner.', 'It always hits twice. Every third turn, its bites make you bleed.']}},
    alchimiste: {name: ['Alchimiste fou', 'Mad alchemist'], tier: 'elite', hp: 200, intent: t => cycle(t, [{weak: 2, dmg: 8}, {dmg: 16}, {heal: .12, guard: 10}]),
      passive: {name: ['Fioles', 'Vials'], desc: ['Il t’affaiblit (−25 % de dégâts pendant 2 tours), puis se soigne de 12 % de ses PV un tour sur trois.', 'It weakens you (−25% damage for 2 turns), then heals 12% of its HP every third turn.']}},
    givrefer: {name: ['Seigneur Givre-Fer', 'Lord Frost-Iron'], tier: 'boss', hp: 300, enrage: 1.3, freeze: 2, intent: t => cycle(t, [{dmg: 16}, {guard: 25, dmg: 8}, {dmg: 12, hits: 2}]),
      passive: {name: ['Gel', 'Frost'], desc: ['Tous les 2 tours, il gèle au hasard un de tes 5 dés pendant 1 tour : impossible de le relancer. Sous 50 % de PV, il frappe 30 % plus fort.', 'Every 2 turns, it freezes one of your 5 dice at random for 1 turn: it cannot be rerolled. Under 50% HP, it hits 30% harder.']}},
    devoreur: {name: ['Dévoreur de Runes', 'Rune devourer'], tier: 'boss', hp: 380, intent: t => cycle(t, [{dmg: 14}, {dmg: 8, bleed: 4}, {devour: true, dmg: 11}]),
      passive: {name: ['Dévoration', 'Devouring'], desc: ['Tous les 3 tours, il éteint ta Rune la plus à gauche pendant 1 tour. Il l’annonce un tour avant : glisse une Rune moins utile à gauche.', 'Every 3 turns, it switches off your leftmost Rune for 1 turn. It warns you a turn ahead: drag a less useful Rune to the left.']}},
    colosse: {name: ['Colosse de la Forge', 'Forge colossus'], tier: 'boss', hp: 380, keepGuard: true, breakStun: true, startGuard: 22, intent: t => cycle(t, [{guard: 16, dmg: 13}, {guard: 16, dmg: 13}, {guard: 16, dmg: 13}, {guard: 16, dmg: 26}]),
      passive: {name: ['Armure de forge', 'Forge armour'], desc: ['Il gagne de la Garde à chaque tour et la garde. Si tu brises toute sa Garde, il est étourdi : il subit ×2 dégâts jusqu’à la fin de ton tour et saute son attaque.', 'It gains Guard every turn and keeps it. If you break all its Guard, it is stunned: it takes ×2 damage until the end of your turn and skips its attack.']}},
    /* ---- Méduse : Boss des Catacombes et du Mode Infini ---- */
    medusa: {name: ['Méduse Pétrifiante', 'Petrifying Medusa'], tier: 'boss', hp: 335, art: 'boss_medusa', intent: t => cycle(t, [{dmg: 16}, {dmg: 14, petrify: true}, {dmg: 10, hits: 2}, {dmg: 16}, {dmg: 14, petrify: true}]),
      passive: {name: ['Regard pétrifiant', 'Petrifying gaze'], desc: ['Tous les 2 ou 3 tours, son regard change une de tes Runes en pierre, au hasard, pendant 1 tour : elle ne se déclenche pas. Elle frappe quand même.', 'Every 2 or 3 turns, her gaze turns one of your Runes to stone, at random, for 1 turn: it does not trigger. She still attacks.']}},
    /* ---- Crypte de Givre ---- */
    revenant: {pack: 1, name: ['Revenant du Givre', 'Frost revenant'], tier: 'mob', hp: 86, art: 'enemy_givre_revenant', biome: 'givre', intent: t => cycle(t, [{dmg: 6, hits: 2}, {dmg: 10, chill: true}, {dmg: 6, hits: 2}]),
      passive: {name: ['Morsure du froid', 'Bite of cold'], desc: ['Il frappe vite, souvent deux fois. Un tour sur trois, son coup te glace s’il te touche : −10 % de dégâts jusqu’à ta prochaine Parade.', 'It strikes fast, often twice. Every third turn, its hit chills you if it lands: −10% damage until your next Parry.']}},
    sentinelle_glace: {name: ['Sentinelle de Glace', 'Ice sentinel'], tier: 'elite', hp: 225, art: 'enemy_givre_sentinelle', biome: 'givre', thorns: 3, keepGuard: true, intent: t => cycle(t, [{guard: 26}, {dmg: 18, guard: 8}, {dmg: 30}]),
      passive: {name: ['Armure de givre', 'Frost armour'], desc: ['Sa Garde ne tombe jamais toute seule, et tant qu’elle en a, chaque coup que tu lui portes te renvoie des dégâts. Perce-la ou fais-la saigner.', 'Its Guard never drops by itself, and while it has some, every hit you land deals damage back to you. Pierce it or make it bleed.']}},
    blizzard: {name: ['Seigneur du Blizzard', 'Lord of the Blizzard'], tier: 'boss', hp: 320, art: 'boss_givre_blizzard', biome: 'givre', intent: t => cycle(t, [{dmg: 17}, {guard: 30, heal: .03}, {dmg: 8, hits: 3, chill: true, gust: 1}]),
      passive: {name: ['Tempête glaciale', 'Glacial storm'], desc: ['Tous les 3 tours, sa tempête frappe 3 fois et te glace si elle te touche : −10 % de dégâts jusqu’à ta prochaine Parade. Ce tour-là, le vent t’enlève 1 Relance. Le tour d’avant, il se protège et se soigne un peu.', 'Every 3 turns, its storm hits 3 times and chills you if it lands: −10% damage until your next Parry. On that turn the wind takes 1 Reroll from you. The turn before, it guards and heals a little.']}},
    /* v12.11 : un 2e ennemi normal et un 2e Boss par Biome */
    stalker: {name: ['Stalker Boréal', 'Boreal stalker'], tier: 'mob', hp: 92, art: 'enemy_givre_stalker', biome: 'givre', intent: t => cycle(t, [{dmg: 21}, {guard: 16}]),
      passive: {name: ['Embuscade', 'Ambush'], desc: ['Il frappe très fort dès le tour 1, puis se protège un tour, et recommence. Pare d’abord, frappe ensuite.', 'It hits very hard on turn 1, then guards for a turn, and repeats. Parry first, strike after.']}},
    reine_givre: {name: ['Reine du Givre Éternel', 'Queen of Eternal Frost'], tier: 'boss', hp: 330, art: 'boss_givre_reine', biome: 'givre', freezeMany: 2, freezeEvery: 2, intent: t => cycle(t, [{dmg: 16}, {guard: 26, dmg: 9}, {dmg: 11, hits: 2}, {guard: 26, dmg: 9}]),
      passive: {name: ['Givre éternel', 'Eternal frost'], desc: ['Tous les 2 tours, elle gèle 2 de tes dés pendant 1 tour (impossible de les relancer) et se couvre de Garde.', 'Every 2 turns, she freezes 2 of your dice for 1 turn (they cannot be rerolled) and covers herself in Guard.']}},
    /* ---- Forge Abyssale ---- */
    pyromancien: {pack: 1, name: ['Pyromancien de Cendre', 'Ash pyromancer'], tier: 'mob', hp: 80, art: 'enemy_forge_pyromancien', biome: 'forge', scorch: .05, intent: t => cycle(t, [{dmg: 8}, {dmg: 10}, {guard: 8, dmg: 8}]),
      passive: {name: ['Brûlure', 'Scorch'], desc: ['Chaque Relance que tu utilises te coûte 5 % de tes PV max. Garde ce que tu as, ou tue-le vite.', 'Every Reroll you use costs you 5% of your max HP. Keep what you have, or kill it fast.']}},
    ignis: {name: ['Maître-Fondeur Ignis', 'Master Smelter Ignis'], tier: 'boss', hp: 300, art: 'boss_forge_ignis', biome: 'forge', forgeCrit: .15, forgeCap: .45, molten: 1.2, intent: t => cycle(t, [{dmg: 14}, {dmg: 9, hits: 2}, {guard: 18, dmg: 9}, {dmg: 20}]),
      passive: {name: ['Métal en fusion', 'Molten metal'], desc: ['Chaque tour où tu fais un critique, il gagne +15 % de dégâts pour le reste du combat (+45 % au plus), mais ton prochain Lancer avec un Éclair lui fait +20 % de dégâts.', 'Each turn you land a crit, it gains +15% damage for the rest of the fight (+45% at most), but your next Launch with a Bolt deals +20% damage to it.']}},
    golem_laitier: {name: ['Golem de Laitier', 'Slag golem'], tier: 'mob', hp: 102, art: 'enemy_forge_golem', biome: 'forge', ramp: .15, intent: t => cycle(t, [{dmg: 9}, {dmg: 9}, {guard: 12, dmg: 7}]),
      passive: {name: ['Coulée', 'Molten flow'], desc: ['Il chauffe : ses coups font +15 % de dégâts à chaque tour qui passe. Ne fais pas durer le combat.', 'It heats up: its hits deal +15% damage with every passing turn. Do not let the fight drag on.']}},
    forgeron: {name: ['Forgeron des Cendres', 'Ash smith'], tier: 'elite', hp: 210, art: 'enemy_forge_forgeron', biome: 'forge', intent: t => cycle(t, [{temper: .25, guard: 22}, {dmg: 15}, {dmg: 15}]),
      passive: {name: ['Trempe', 'Tempering'], desc: ['Un tour sur trois, il trempe son arme au lieu de frapper : +25 % de dégâts pour tout le reste du combat. Plus le combat dure, plus il cogne.', 'Every third turn, it tempers its weapon instead of hitting: +25% damage for the rest of the fight. The longer the fight, the harder it hits.']}},
    titan_enclume: {name: ['Titan de l’Enclume', 'Anvil titan'], tier: 'boss', hp: 320, art: 'boss_forge_titan', biome: 'forge', ramp: .04, intent: t => cycle(t, [{dmg: 12}, {charge: true, guard: 20}, {dmg: 30}, {dmg: 12}]),
      passive: {name: ['Coup d’enclume', 'Anvil blow'], desc: ['Un tour sur quatre, il arme un coup massif : garde ta Parade pour le tour suivant. Tous ses coups font +4 % de dégâts à chaque tour qui passe.', 'Every fourth turn, it winds up a massive blow: save your Parry for the next turn. All its hits deal +4% damage with every passing turn.']}},
    /* ---- Sanctuaire du Néant ---- */
    eclat: {name: ['Éclat Mnémonique', 'Mnemonic shard'], tier: 'mob', hp: 84, art: 'enemy_neant_eclat', biome: 'neant', mnemo: .08, mnemoCap: .15, intent: t => cycle(t, [{dmg: 8}, {dmg: 9}, {dmg: 8, guard: 8}]),
      passive: {name: ['Mémoire', 'Memory'], desc: ['À partir du tour 2, il te renvoie 8 % des dégâts du Lancer que tu viens de faire (15 % de tes PV max au plus), en plus de son coup.', 'From turn 2, it throws 8% of the damage of the Launch you just made back at you (15% of your max HP at most), on top of its hit.']}},
    leviathan: {name: ['Léviathan du Vide', 'Void leviathan'], tier: 'boss', hp: 325, art: 'boss_neant_leviathan', biome: 'neant', invert: 3, intent: t => cycle(t, [{dmg: 17}, {dmg: 11, hits: 2}, {dmg: 20}]),
      passive: {name: ['Inversion', 'Inversion'], desc: ['Tous les 3 tours, tes faces Épée et Bouclier s’inversent pendant 1 tour : les Épées protègent, les Boucliers frappent. Il l’annonce un tour avant.', 'Every 3 turns, your Sword and Shield faces swap for 1 turn: Swords protect, Shields strike. It warns you a turn ahead.']}},
    acolyte: {pack: 2, name: ['Acolyte du Vide', 'Void acolyte'], tier: 'mob', hp: 84, art: 'enemy_neant_acolyte', biome: 'neant', intent: t => cycle(t, [{dmg: 10}, {dmg: 8, drain: .5}, {dmg: 9, sap: 1}]),
      passive: {name: ['Siphon', 'Siphon'], desc: ['Un tour sur trois, il dissout la moitié de ton Bouclier avant de frapper. Le tour suivant, si son coup te touche, tu as 1 Relance de moins au tour d’après.', 'Every third turn, it dissolves half your Shield before hitting. The turn after, if its hit lands, you have 1 fewer Reroll next turn.']}},
    gardien_astral: {name: ['Gardien Astral', 'Astral guardian'], tier: 'elite', hp: 200, art: 'enemy_neant_gardien', biome: 'neant', intent: () => ({dmg: 18}),
      random: [{dmg: 20}, {dmg: 10, hits: 2}, {guard: 24, dmg: 8}, {dmg: 14, pierce: .5}],
      passive: {name: ['Rythme astral', 'Astral rhythm'], desc: ['Ses actions ne suivent aucun ordre : lis son intention à chaque tour. Ses coups précis ignorent la moitié de ton Bouclier.', 'Its actions follow no order: read its intent every turn. Its precise strikes ignore half your Shield.']}},
    archonte: {name: ['Archonte du Néant', 'Void archon'], tier: 'boss', hp: 310, art: 'boss_neant_archonte', biome: 'neant', intent: t => cycle(t, [{dmg: 16}, {dmg: 10, hits: 2}, {distort: true, dmg: 20}]),
      passive: {name: ['Distorsion runique', 'Runic distortion'], desc: ['Il frappe lourd. Tous les 3 tours, il mélange l’ordre de ta barre de Runes et la verrouille pendant le tour suivant : tu dois jouer ce tour avec l’ordre qu’il t’impose.', 'It hits hard. Every 3 turns, it shuffles the order of your Rune bar and locks it for the next turn: you must play that turn with the order it gives you.']}}
  };
  /* Ennemis propres à chaque Biome : ils remplacent la moitié des combats normaux et des Élites, le Gardien de l'étage 6 et le Boss de l'étage 12 */
  const BIOME_FOES = {givre: {mob: 'revenant', mob2: 'stalker', elite: 'sentinelle_glace', boss: 'blizzard', boss2: 'reine_givre'}, forge: {mob: 'golem_laitier', mob2: 'pyromancien', elite: 'forgeron', boss: 'titan_enclume', boss2: 'ignis'}, neant: {mob: 'acolyte', mob2: 'eclat', elite: 'gardien_astral', boss: 'archonte', boss2: 'leviathan'}};
  /* v12.11 : tirages de variété (2e ennemi, 2e Boss, Gardien commun ou du Biome, Malédictions, Affixes), sur une suite de hasard à part pour ne décaler ni la carte ni les anciens tirages */
  function dressNodes(nodes, foes, v, {tier = 1, infinite = false} = {}) {
    nodes.forEach(n => {
      const a = v.next(), b = v.next();
      if (foes && n.type === 'combat' && n.enemy === foes.mob && a < .5) n.enemy = foes.mob2;
      if (foes && n.type === 'guardian' && a < .5) n.enemy = foes.elite;
      if (foes && n.type === 'boss' && a < .5) n.enemy = foes.boss2;
      const pickOf = ids => ids[Math.min(ids.length - 1, Math.floor(b * ids.length))];
      if (n.type === 'boss' || (n.type === 'guardian' && (tier >= CURSE_GUARDIAN_TIER || infinite))) n.curse = pickOf(CURSE_IDS);
      /* Palier 10 : le Boss final (étage 12) porte une 2e Malédiction, différente */
      if (n.type === 'boss' && n.floor === MapGen.FLOORS && tierMods(tier).curse2) n.curse2 = CURSE_IDS.filter(id => id !== n.curse)[Math.min(CURSE_IDS.length - 2, Math.floor(a * (CURSE_IDS.length - 1)))];
      if (n.type === 'elite' && (tier >= AFFIX_TIER || infinite)) n.affix = pickOf(AFFIX_IDS);
    });
  }
  const CHILL = .9;
  /* Phase 3.3 : palier de charge de l'équipement (Runelift 2.0). r = Relances à chaque tour, r1 = en plus au tour 1, dodge = esquive d'un coup,
     quick = Attaque d'arme 1 tour plus tôt, parry = Parade ×, big = Posture sur les gros coups (× dégâts reçus ; gros coup = 15 % des PV max
     ou plus), hold = Posture haute : Faiblesse 1 tour plus courte, Saignement reçu divisé par 2. */
  const LOAD = {
    l: {r1: 1, dodge: .1, quick: 1, parry: .85, big: 1.1},
    b: {dodge: .04},
    h: {parry: 1.12, hold: 1},
    o: {r1: -1, parry: .9}
  };
  const BIG_HIT = .15;

  /* Stats de combat du joueur à partir de sa fiche. weaponBonus = bonus de l'arme (0,02 à ~0,3), power = attribut principal effectif. */
  /* gear (Village, Runelift 2.0) : hp = part de PV max en plus (les ennemis gardent la force calculée sans elle : scaleHp),
     crit, dmg (Rune de Brûlure), bleed (Rune de Saignement : 1er coup de chaque combat), heal (Rune de Vampirisme : soin après une victoire) */
  /* Phase 3.6 : agility = Agilité (avec paliers) ; elle ajoute 0,2 % d'esquive par point (8 % au plus), seulement si la charge permet d'esquiver */
  function playerStats({level = 1, endurance = 0, weaponBonus = 0, power = 0, critChance = .1, classKey = 'g', weapon = 'n', familiar = null, gear = null, load = '', agility = 0, famPow = 1} = {}) {
    const LD = LOAD[load] || null;
    /* Phase 3.2 : un enchantement Maudit peut rendre hp, dmg, crit, parry, heal et roll1 négatifs (malus borné : sgn) */
    const base = 100 + level * 4 + endurance * 2, G = gear || {}, sgn = (v, lo, hi) => Math.max(lo, Math.min(hi, +v || 0));
    return {
      maxHp: G.hp ? Math.max(1, Math.round(base * (1 + sgn(G.hp, -.5, 1)))) : base, ...(G.hp ? {scaleHp: base} : {}), ...(G.hp > 0 ? {gearHp: 1 + sgn(G.hp, 0, 1)} : {}),
      ...(G.dmg ? {runeDmg: 1 + sgn(G.dmg, -.5, 1)} : {}), ...(G.bleed ? {runeBleed: Math.round(Math.max(0, Math.min(30, +G.bleed || 0)))} : {}), ...(G.heal ? {runeHeal: sgn(G.heal, -HEAL_AFTER_WIN, 1)} : {}),
      baseDmg: 20 + Math.max(0, Math.min(15, Math.round(weaponBonus * 40 + power * .2))),
      parry: Math.round((100 + level * 4 + endurance * 2) * TUNE.parry * (1 + sgn(G.parry, -.5, 2)) * (LD && LD.parry || 1)),
      ...(LD ? {load} : {}), ...(LD && LD.dodge ? {dodge: Math.round(Math.min(.3, LD.dodge + Math.min(.08, Math.max(0, +agility || 0) * .002) + Math.max(0, Math.min(.2, +G.dodge || 0))) * 1000) / 1000} : {}), /* 3.7 : G.dodge = talents et titre */
      /* Phase 3 : part de Garde ignorée (arme lourde, lance), 1er coup critique (arc), Poison de la compétence d'arme (bâton) */
      ...(G.brk ? {brk: Math.max(0, Math.min(.8, +G.brk || 0))} : {}),
      /* Phase 3.1 : +Relances au 1er tour, Attaque d'arme prête 1 tour plus tôt, Bouclier au début de chaque combat (part des PV max) */
      ...(G.roll1 ? {roll1: Math.max(-1, Math.min(2, Math.round(+G.roll1 || 0)))} : {}),
      ...(G.cdm ? {cdm: 1} : {}), ...(G.shield0 ? {shield0: Math.max(0, Math.min(.3, +G.shield0 || 0))} : {}), ...(G.first ? {firstCrit: true} : {}), ...(G.poison ? {wpPoison: Math.round(Math.max(0, Math.min(40, +G.poison || 0)))} : {}),
      critChance: Math.max(0, Math.min(1, critChance + sgn(G.crit, -.5, 1))), classKey: SKILLS[classKey] ? classKey : 'g', weapon: WEAPONS[weapon] ? weapon : 'n', ...(FAMILIARS[familiar] && +famPow > 1 ? {famPow: Math.min(2, +famPow)} : {}), familiar: FAMILIARS[familiar] ? familiar : null
    };
  }

  /* biome : 'catacombes', 'givre', 'forge', 'neant', ou 'random' (un des quatre au hasard, +25 Or de départ) */
  function newRun({seed, player, gold = 0, bonuses = {}, biome: wanted = 'catacombes', tier = 1, deck = 'aventurier', fam = false} = {}) {
    const kit = DECKS[deck] ? deck : 'aventurier', d = DECKS[kit];
    /* Malus de PV du Deck : les ennemis gardent leur force (scaleHp reste celui du héros) */
    if (d.hp) player = {...player, scaleHp: player.scaleHp || player.maxHp, maxHp: Math.max(1, Math.round(player.maxHp * (1 + d.hp)))};
    gold += d.gold || 0;
    const map = MapGen.generate(seed), random = wanted === 'random';
    const id = random ? pickBiome(seed) : BIOMES[wanted] ? wanted : 'catacombes', boss = BIOMES[id].boss;
    if (boss) { map.boss = boss; const top = map.floors[map.floors.length - 1]; top.forEach(n => { if (n.type === 'boss') n.enemy = boss; }); }
    /* Ennemis du Biome : un tirage à part, pour ne pas décaler le hasard de la carte */
    const foes = BIOME_FOES[id];
    if (foes) { const pick = MapGen.rng((seed | 0) ^ 0x5bd1e995);
      map.floors.flat().forEach(n => { const swap = pick.next() < .5; if (n.type === 'elite' && swap) n.enemy = foes.elite; else if (n.type === 'combat' && swap) n.enemy = foes.mob; }); }
    dressNodes(map.floors.flat(), foes, MapGen.rng((seed | 0) ^ 0x3c6ef372), {tier: tierMods(tier).tier});
    { const top = map.floors[map.floors.length - 1].find(n => n.type === 'boss'); if (top && top.enemy) map.boss = top.enemy; }
    if (random) gold += RANDOM_BIOME_GOLD;
    return {seed: seed | 0, biome: id, tier: tierMods(tier).tier, deck: kit, rng: map.rng, map, floor: 0, nodeId: null, player, hp: player.maxHp, runes: Runes.fit([d.rune ? {id: d.rune} : null], d.slots || 0), gold: Math.max(0, Math.floor(gold)),
      ...(d.forged ? {fmats: Array.from({length: Dice.bagFor(kit).length}, (_, k) => k === 0 ? d.forged.slice() : Array(Dice.SIDES).fill(null))} : {}),
      ...(d.arcStart ? {arcana: [ARCANA_COMMON[Math.min(ARCANA_COMMON.length - 1, Math.floor(MapGen.rng((seed | 0) ^ 0x1b873593).next() * ARCANA_COMMON.length))]]} : {}), brew: 0,
      rerolled: false, bonuses: {pr: !!bonuses.pr, cardio: !!bonuses.cardio, heavy: !!bonuses.heavy}, potions: belt(d.potions || ['soin']), relics: [],
      /* 12.79.0 : dans un sac, le dernier dé est le dé de la classe (DECKS[..].die) */
      ...(() => { const dice = Dice.bagFor(kit), bag = dice.length > Dice.DICE, sig = bag && Dice.TYPES[d.die] && Dice.TYPES[d.die].faces ? d.die : null, last = dice.length - 1; if (sig) dice[last] = Dice.TYPES[sig].faces.slice();
        /* 12.80.0 : fam = le familier se bat (PV, postures) et son dé remplace l'avant-dernier dé du sac */
        const fd = fam && bag && player.familiar && Dice.FAM_DIE[player.familiar]; if (fd) dice[last - 1] = Dice.TYPES[fd].faces.slice();
        return {dice, ...(fam && player.familiar ? {fam: 1} : {}), ...(bag ? {kinds: dice.map((_, k) => sig && k === last ? sig : fd && k === last - 1 ? fd : 'classique')} : {})}; })(), combos: {}, mats: Array(Dice.bagFor(kit).length).fill(null),
      mastery: {}, stats: {perfectParries: 0, maxHit: 0, maxBleed: 0, maxActionsTurn: 0, maxAttacksTurn: 0, wins: 0}, earned: [], over: null};
  }

  /* v12.10 « Mode Infini » : ajoute l'étage suivant. Au premier étage de chaque cycle, le Biome change (on boucle sur les 4) ;
     le Boss qui clôt le cycle est celui du Biome traversé. run.home garde le Biome de départ (records, Paliers, résumé). */
  function endless(run) {
    const map = MapGen.extend(run.map), floor = map.floors.length, ids = Object.keys(BIOMES), home = BIOMES[run.home] ? run.home : BIOMES[run.biome] ? run.biome : 'catacombes';
    const id = ids[(ids.indexOf(home) + MapGen.cycleOf(floor)) % ids.length], foes = BIOME_FOES[id], pick = MapGen.rng(((run.seed | 0) ^ 0x5bd1e995) + floor * 7919);
    map.floors[floor - 1].forEach(n => { const swap = pick.next() < .5; if (n.type === 'boss') { if (BIOMES[id].boss) n.enemy = BIOMES[id].boss; } else if (foes && n.type === 'elite' && swap) n.enemy = foes.elite; else if (foes && n.type === 'combat' && swap) n.enemy = foes.mob; });
    dressNodes(map.floors[floor - 1], foes, MapGen.rng(((run.seed | 0) ^ 0x3c6ef372) + floor * 104729), {tier: run.tier || 1, infinite: true});
    return {...run, infinite: true, map, home, biome: id};
  }
  /* Multiplicateur de PV de fin de run (v12.5), 1 jusqu'à l'étage TUNE.late.from */
  const lateHp = (floor, tier) => { const L = TUNE.late, f = Math.min(MapGen.FLOORS, floor || 1) - L.from, [k, pw] = L[tier] || L.elite; return f > 0 ? 1 + k * Math.pow(f, pw) : 1; };
  /* opts.flat : sans mise à l'échelle du joueur (tests de règles). opts.hard : multiplicateur d'un combat surprise. */
  /* 12.88.0 : sbires. Certains ennemis normaux (def.pack) viennent avec 1 ou 2 sbires dans les runs aux règles complètes, à partir de l'étage PACK.from.
     Un sbire a peu de PV (PACK.hp des PV du chef) et frappe à la fin du tour ennemi (PACK.dmg du coup moyen du chef). Le joueur choisit sa cible (action aim, c.aim) :
     les coups directs vont à la cible, le poison et le saignement restent sur le chef. Un coup ne déborde pas d'un sbire sur le chef. Chef mort = combat gagné, les sbires fuient.
     Le chef a moins de PV (PACK.cut par sbire). Pas de sbire au raid ni dans les combats flat. */
  const PACK = {from: 2, hp: .15, dmg: .25, cut: .2};
  function packFor(c, def, n) {
    let sum = 0; for (let t = 1; t <= 6; t++) { const it = def.intent(t) || {}; sum += (it.dmg || 0) * (it.hits || 1); }
    const dmg = Math.max(1, Math.round(sum / 6 * c.enemy.scale * PACK.dmg)), hp = Math.max(1, Math.round(c.enemy.maxHp * PACK.hp));
    c.enemy.maxHp = c.enemy.hp = Math.max(1, Math.round(c.enemy.maxHp * (1 - PACK.cut * n)));
    c.adds = Array.from({length: n}, () => ({hp, maxHp: hp, dmg})); c.aim = null;
  }
  const addsAlive = c => (c.adds || []).filter(a => a.hp > 0);
  function addsTurn(c, ev) { (c.adds || []).forEach((a, k) => { if (a.hp > 0 && !c.over) { ev.push({t: 'addHit', k, dmg: a.dmg}); hurtPlayer(c, ev, a.dmg, 'attack'); } }); }
  function startCombat(run, enemyId, floor = run.floor || 1, opts = {}) {
    const def = ENEMIES[enemyId];
    if (!def) throw new Error('unknown-enemy');
    const floorScale = MapGen.scale(floor), dmgScale = MapGen.scaleDmg(floor), tm = opts.flat ? tierMods(1) : mods(run), hard = (opts.hard || 1);
    const early = !opts.flat && def.tier === 'mob' && !opts.guardian && floor <= TUNE.early.to ? TUNE.early : {hp: 1, dmg: 1};
    const vetK = TUNE.vetCurve[Math.min(TUNE.vetCurve.length, Math.max(1, floor || 1)) - 1]; /* 12.75.0 : part du bonus des règles complètes selon l'étage : monte vite aux étages 2 à 4 (sans Rune on ne passe pas), puis la courbe late prend le relais */
    const tough = tm.hp * (def.tier === 'mob' ? 1 : tm.big) * (opts.guardian ? TUNE.guardianHp : 1) * early.hp * (run.easy && def.tier === 'elite' ? .85 : 1) * (run.vet && !opts.flat ? 1 + ((TUNE.vet[def.tier] || 1) - 1) * vetK : 1); /* 12.58.0 : premières runs plus douces. 12.72.0 : TUNE.vet = PV en plus hors des 3 premières runs (journaux du propriétaire : une volée de 4 ou 5 Épées sans Rune tuait un monstre de l'étage 1 en un tour) */
    /* 12.65.0 : les ennemis suivent aussi une part (TUNE.gearK) des bonus de dégâts et de PV de l'équipement, des talents et du familier.
       Avant, ils ne suivaient que le héros nu : un héros équipé gagnait presque toujours (simulation : 85 à 97 % de victoires). */
    const P0 = run.player, gk = opts.flat ? 0 : TUNE.gearK, gD = 1 + Math.max(0, (P0.runeDmg || 1) - 1) * gk, gH = 1 + Math.max(0, (P0.gearHp || 1) - 1) * gk; /* gearHp : PV de l'équipement seulement (pas les Reliques ni les Decks de la run) */
    const byDmg0 = opts.flat ? 1 : run.player.baseDmg / TUNE.refDmg, byDmg = byDmg0 * gD, byHp = opts.flat ? 1 : (run.player.scaleHp || run.player.maxHp) / TUNE.refHp * gH;
    const lateK = opts.flat ? 1 : lateHp(floor, def.tier);
    const hp = Math.round(def.hp * floorScale * hard * tough * lateK * (opts.flat ? 1 : byDmg * TUNE.hp[def.tier]));
    const lateD = opts.flat || run.easy ? 1 : 1 + (TUNE.lateDmg[def.tier] || 0) * Math.max(0, Math.min(MapGen.FLOORS, floor || 1) - TUNE.late.from);
    const scale = dmgScale * hard * tm.dmg * early.dmg * lateD * (run.vet && !opts.flat ? 1 + ((TUNE.vetDmg[def.tier] || 1) - 1) * vetK : 1) * (opts.flat ? 1 : byHp * TUNE.dmg[def.tier]), gscale = floorScale * hard * (opts.flat ? 1 : byDmg * TUNE.guard);
    const hpUnit = floorScale * hard * tough * lateK * (opts.flat ? 1 : byDmg * TUNE.hp[def.tier]);
    /* kd, ks : échelle des bonus fixes des Runes (dégâts et Bouclier) pour ce héros */
    const kd = opts.flat ? 1 : byDmg0, ks = opts.flat ? 1 : run.player.parry / (TUNE.refHp * TUNE.parry);
    const combat = {
      turn: 1, apPlus: (has(run, 'calice') ? 1 : 0) + (run.nextAp || 0), tier: run.tier || 1, guardian: !!opts.guardian,
      ap: AP + (run.bonuses.cardio ? 1 : 0) + (has(run, 'sablier') ? 1 : 0) + (has(run, 'calice') ? 1 : 0) + (run.nextAp || 0), apBonusNext: 0, shieldNext: 0, over: null, floor, rng: run.rng, kd, ks, flat: !!opts.flat, vet: !!run.vet && !opts.flat, /* run.vet : posé par le Donjon après les 3 premières runs (pas le raid, pas les combats flat) */
      player: {...run.player, critChance: Math.min(1, run.player.critChance + (deckOf(run).crit || 0)), hp: run.hp, shield: has(run, 'roi') ? 0 : (has(run, 'egide') ? run.player.parry : 0) + Math.round(run.player.maxHp * ((biome(run).shield || 0) + (run.player.shield0 || 0))), bleed: 0, weak: 0, poison: false},
      biome: run.biome || 'catacombes', parriedOnce: false,
      mastery: {...(run.mastery || {})}, frozen: null,
      potions: belt(run.potions), relics: [...(run.relics || [])], rage: false,
      enemy: {id: enemyId, tier: def.tier, hp, maxHp: hp, guard: def.startGuard ? Math.round(def.startGuard * gscale) : 0, bleed: 0, marked: 0, stunned: false, broken: false, scale, gscale, hpUnit, intent: null},
      runes: clone(run.runes), gold: run.gold, goldEarned: 0, rerolled: !!run.rerolled, bonuses: {...run.bonuses},
      hitsThisTurn: 0, actionsThisTurn: 0, tempo: false, basicUsed: false, parried: false, retriggers: 0, famCharge: false, firstHitDone: false,
      fam: {charges: 0, turns: 0}, weaponReadyTurn: 1,
      potionsDrunk: 0, cascade: 0, destin: 0, pacte: false, critsThisTurn: 0,
      stats: {maxHit: 0, maxBleed: 0, maxActionsTurn: 0, maxAttacksTurn: 0, perfectParries: 0, bleedDmg: 0, otherDmg: 0, endShield: 0, maxCritsTurn: 0, potions: 0, fullBlocks: 0}
    };
    combat.dice = Dice.valid(run.dice) ? clone(run.dice) : Dice.forDeck(run.deck); combat.combos = {...(run.combos || {})};
    /* 12.78.0 : plus de 5 dés = un sac. combat.bag garde tous les dés ; combat.dice (et mats, fmats, fseals, broken, grow) ne portent que les 5 dés pigés ce tour (bagDraw). */
    const bagAll = combat.dice.length > Dice.DICE ? combat.dice : null;
    /* 12.80.0 : PV du familier. run.famHp les garde d'un combat à l'autre (0 = K.-O. : il revient à FAM.ko de ses PV max). */
    if (run.fam && combat.player.familiar) { const max = Math.max(1, Math.round(combat.player.maxHp * FAM.hp * (combat.player.famPow || 1)));
      combat.famMax = max; combat.famHp = run.famHp == null ? max : run.famHp <= 0 ? Math.round(max * FAM.ko) : Math.min(max, run.famHp); combat.famPos = 'side'; combat.famAll = false; combat.healTo = null; }
    combat.bkinds = combat.dice.map((_, k) => Dice.TYPES[(run.kinds || [])[k]] ? run.kinds[k] : 'classique');
    /* Les dés ont leur propre suite de hasard, tirée de la graine : ils ne décalent pas les critiques ni le reste du combat */
    /* Matériaux des dés, Verre brisé et compteur des Faces Croissance : remis à neuf à chaque combat */
    combat.mats = combat.dice.map((_, k) => Dice.MATS[(run.mats || [])[k]] ? run.mats[k] : null); combat.broken = combat.dice.map(() => false); combat.grow = combat.dice.map(() => 0);
    /* v12.9 : Matériaux et Sceaux par face (5 dés × 6 faces). run.mats (un Matériau pour le dé entier) reste lu pour les runs commencées avant. */
    combat.fmats = Dice.grid(run.fmats, Dice.MATS, combat.dice.length); combat.fseals = Dice.grid(run.fseals, Dice.SEALS, combat.dice.length); combat.newArcana = []; combat.violet = {};
    if (bagAll) { const cut = a => a.slice(0, Dice.DICE);
      Object.assign(combat, {bag: bagAll, bmats: combat.mats, bfmats: combat.fmats, bfseals: combat.fseals, bbroken: combat.broken, bgrow: combat.grow, pile: bagAll.map((_, k) => k), disc: [], slots: null});
      Object.assign(combat, {dice: cut(bagAll), mats: cut(combat.mats), fmats: cut(combat.fmats), fseals: cut(combat.fseals), broken: cut(combat.broken), grow: cut(combat.grow)}); }
    /* Briseur de Sceaux : face à une Élite, un Gardien ou un Boss, plus de pouvoir spécial ni de sabotage */
    combat.sealBreak = (def.tier !== 'mob' || !!opts.guardian) && combat.runes.some(r => r && r.id === 'briseur' && !r.off);
    if (combat.sealBreak) combat.enemy.guard = 0;
    /* v12.11 : Malédiction de Boss et Affixe d'Élite, lus sur le nœud de la carte (ou donnés par opts). Briseur de Sceaux les annule. */
    { const node = run.map && run.nodeId ? MapGen.node(run.map, run.nodeId) : null, mine = node && node.enemy === enemyId && node.floor === floor ? node : {};
      const curse = opts.curse !== undefined ? opts.curse : mine.curse, affix = opts.affix !== undefined ? opts.affix : mine.affix, curse2 = opts.curse2 !== undefined ? opts.curse2 : mine.curse2;
      combat.curse = !combat.sealBreak && CURSES[curse] ? curse : null; combat.curse2 = !combat.sealBreak && CURSES[curse2] && curse2 !== curse ? curse2 : null;
      /* Palier 9 : 1 Relance de moins par tour contre le Boss final */
      combat.bossRoll = def.tier === 'boss' && floor === MapGen.FLOORS && !opts.flat ? tm.bossRoll : 0; combat.affix = !combat.sealBreak && AFFIXES[affix] ? affix : null;
      if (combat.affix === 'blinde') combat.enemy.guard += Math.round(hp * AFFIXES.blinde.guard);
      combat.stolen = 0; combat.turnDmg = 0; combat.lastLaunch = 0; combat.deck = run.deck; combat.brew = run.brew || 0; combat.huntDone = false; }
    /* v12.14 : Runes qui agissent au début du combat. intro : ce que l'écran doit annoncer. */
    combat.intro = []; combat.prevCombo = null; combat.launches = 0; combat.bled = false; combat.rolledTurn = false;
    combat.beggar = combat.runes.filter(r => r && r.id === 'mendiant' && run.gold <= Runes.val(r)).length;
    if (!opts.flat || opts.rites) {
      /* Folie Pure : grandit, puis détruit une autre Rune au hasard (jamais une Éternelle) */
      combat.runes.forEach((r, slot) => { if (!r || r.id !== 'folie') return; r.n = (r.n || 0) + grow(run);
        const others = combat.runes.map((x, k) => x && k !== slot && !x.et ? k : -1).filter(k => k >= 0);
        if (others.length) { const k = others[Math.min(others.length - 1, Math.floor(rand(combat) * others.length))]; combat.intro.push({t: 'sacrifice', by: 'folie', slot, lost: combat.runes[k].id, at: k}); combat.runes[k] = null; }
        else combat.intro.push({t: 'sacrifice', by: 'folie', slot, lost: null}); });
      /* Dague Cérémonielle : contre une Élite, un Gardien ou un Boss, elle détruit sa voisine de droite et garde 2 dégâts par Or de sa valeur de revente */
      if (def.tier !== 'mob' || opts.guardian) combat.runes.forEach((r, slot) => { const x = combat.runes[slot + 1]; if (!r || r.id !== 'dague' || !x || x.et) return;
        const gain = Math.round(Runes.val(r) * sellValue(x)); r.n = (r.n || 0) + gain; combat.intro.push({t: 'sacrifice', by: 'dague', slot, lost: x.id, at: slot + 1, gain}); combat.runes[slot + 1] = null; });
      if (combat.intro.length) combat.runes = Runes.fit(combat.runes, slotsOf(run)) || combat.runes;
    }
    combat.drng = ((run.rng | 0) ^ 0x2545f491) | 0; combat.hand = []; combat.rolls = 0; combat.spikes = 0; combat.vol = null; combat.enemy.poison = 0;
    combat.erng = ((run.rng | 0) ^ 0x1f123bb5) | 0; combat.sabotage = combat.sealBreak ? false : opts.sabotage == null ? !opts.flat : !!opts.sabotage;
    /* duel : les dés de l'ennemi sont vraiment lancés. Sans cela (tests de règles), il joue toujours ses faces simples et fait exactement son intention. */
    combat.duel = opts.duel == null ? !opts.flat : !!opts.duel;
    combat.enemy.intent = nextIntent(combat);
    /* Catalyseur : une Potion au hasard si une place est libre. Pacte de Sang : il agit dès le 1er tour. */
    for (const r of eff(combat).filter(x => x.id === 'catalyseur')) { const k = combat.potions.indexOf(null); if (k >= 0 && rand(combat) < Runes.val(r)) combat.potions[k] = Object.keys(POTIONS)[Math.min(3, Math.floor(rand(combat) * 4))]; }
    /* Chaos de Barre : la barre est mélangée et verrouillée pour le tour 1 */
    if (hexed(combat, 'chaos') && combat.runes.filter(Boolean).length > 1) { const before = combat.runes.map(r => r && r.id).join();
      for (let tries = 0; tries < 6; tries++) { for (let k = combat.runes.length - 1; k > 0; k--) { const j = Math.floor(rand(combat) * (k + 1)); [combat.runes[k], combat.runes[j]] = [combat.runes[j], combat.runes[k]]; } if (combat.runes.map(r => r && r.id).join() !== before) break; }
      combat.locked = true; }
    if (def.pack && run.vet && !opts.flat && !opts.guardian && def.tier === 'mob' && floor >= PACK.from) packFor(combat, def, def.pack);
    bloodPact(combat, []);
    dealHand(combat, [], combat.ap - AP);
    rollEnemyDice(combat, []);
    return combat;
  }

  const rand = c => { const [value, state] = MapGen.step(c.rng); c.rng = state; return value; };
  const drand = c => { const [value, state] = MapGen.step(c.drng | 0); c.drng = state; return value; };
  /* Le Matériau qui compte pour le dé k : celui de la face qu'il montre (v12.9), sinon celui du dé entier (anciennes runs) */
  const sideOf = (c, k) => { const h = (c.hand || [])[k]; return h && h.s != null ? h.s : null; };
  const matAt = (c, k, s) => (s != null && c.fmats && c.fmats[k] && c.fmats[k][s]) || (c.mats || [])[k] || null;
  const matOf = (c, k) => matAt(c, k, sideOf(c, k));
  const sealOf = (c, k) => { if (hexed(c, 'echo')) return null; const s = sideOf(c, k); return (s != null && c.fseals && c.fseals[k] && c.fseals[k][s]) || null; };
  /* Un jet : le numéro de la face tirée (0 à 5), et la face qu'elle porte */
  const rollSide = (c, k) => { const d = c.dice[k]; return Math.min(d.length - 1, Math.floor(drand(c) * d.length)); };
  const rollDie = (c, k) => c.dice[k][rollSide(c, k)];
  const freshDie = (c, k) => { const s = rollSide(c, k), f = c.dice[k][s]; return (c.broken || [])[k] ? {f: 'vide', lock: false, dead: true} : {f, s, lock: matAt(c, k, s) === 'lourd'}; };
  /* 12.78.0 Sac de dés. bagSave : ce qui a changé sur les 5 dés en jeu retourne dans le sac. bagDraw : ils vont à la défausse, on en pige 5 ;
     pioche vide : la défausse est remélangée (événement reshuffle). Les dés pigés sont rangés dans l'ordre du sac. */
  function bagSave(c) {
    if (!c.bag || !c.slots) return;
    c.slots.forEach((i, k) => { c.bag[i] = c.dice[k]; c.bmats[i] = (c.mats || [])[k] || null; c.bfmats[i] = c.fmats[k]; c.bfseals[i] = c.fseals[k]; c.bbroken[i] = !!(c.broken || [])[k]; c.bgrow[i] = (c.grow || [])[k] || 0; });
  }
  function bagDraw(c, ev) {
    if (!c.bag) return;
    bagSave(c);
    if (c.slots) c.disc.push(...c.slots);
    const out = [];
    while (out.length < Dice.DICE) {
      if (!c.pile.length) { c.pile = c.disc; c.disc = []; if (ev) ev.push({t: 'reshuffle', n: c.pile.length}); if (!c.pile.length) break;
        /* Rune Renouveau : chaque remélange charge la Compétence */
        { const gain = Runes.sum(eff(c), 'renouveau'); if (gain && ev) charge(c, ev, gain, 'renouveau'); } }
      out.push(c.pile.splice(Math.min(c.pile.length - 1, Math.floor(drand(c) * c.pile.length)), 1)[0]);
    }
    out.sort((a, b) => a - b); c.slots = out;
    c.dice = out.map(i => c.bag[i].slice()); c.mats = out.map(i => c.bmats[i] || null); c.fmats = out.map(i => c.bfmats[i].slice()); c.fseals = out.map(i => c.bfseals[i].slice());
    c.broken = out.map(i => !!c.bbroken[i]); c.grow = out.map(i => c.bgrow[i] || 0);
    /* Ce que lisent les Runes du sac : taille du sac, dés à thème en main, le type à thème le plus présent en main, types différents dans le sac */
    { const kinds = c.bkinds || [], inHand = out.map(i => kinds[i] || 'classique').filter(k => k !== 'classique'), count = {}; inHand.forEach(k => { count[k] = (count[k] || 0) + 1; });
      c.bagInfo = {bag: c.bag.length, themed: inHand.length, sameType: Math.max(0, ...Object.values(count)), types: new Set(kinds).size}; }
    if (ev) ev.push({t: 'draw', slots: out.slice(), pile: c.pile.length, disc: c.disc.length});
  }
  /* Sceau Violet : la 1re fois du combat où la face est jouée ou relancée, un Arcane au hasard est mis de côté pour la fin du combat */
  function violet(c, ev, k, s) {
    if (s == null || !c.fseals || !c.fseals[k] || c.fseals[k][s] !== 'violet') return;
    const vk = (c.slots ? c.slots[k] : k) + ':' + s; c.violet = c.violet || {}; if (c.violet[vk]) return; c.violet[vk] = true;
    const ids = ARCANA_COMMON, id = ids[Math.min(ids.length - 1, Math.floor(drand(c) * ids.length))];
    c.newArcana = [...(c.newArcana || []), id]; ev.push({t: 'arcane', id, die: k});
  }
  /* Briseur de Sceaux : l'ennemi garde ses dégâts, ses coups multiples, sa Garde et son coup chargé, rien d'autre */
  const plainIntent = i => { const out = {}; for (const key of ['dmg', 'hits', 'guard', 'charge']) if (i && i[key] != null) out[key] = i[key]; return out; };
  const PLAIN_DEF = {thorns: 0, lifesteal: 0, enrage: 0, freeze: 0, keepGuard: false, breakStun: false, startGuard: 0, ramp: 0, freezeMany: 0, scorch: 0, forgeCrit: 0, molten: 0, mnemo: 0, invert: 0};
  const foeDef = c => c.sealBreak ? {...ENEMIES[c.enemy.id], ...PLAIN_DEF} : ENEMIES[c.enemy.id];
  /* Début de tour : les 5 dés sont lancés. extra = Relances en plus des 2 de base (les anciens « +1 PA »). */
  function dealHand(c, ev, extra = 0) {
    const gust = (c.enemy.intent || {}).gust || 0;
    /* v12.5 : Torrent (+2 Relances par tour). v12.10.1 : Cambrioleur, 2 Lancers de barre par tour contre 1 Relance de moins (aucune en version +) ;
       les autres bonus de Relances (Torrent, Sablier, séance cardio...) comptent toujours. Avant : 0 Relance, quoi qu'on possède. */
    const list = eff(c), burglar = Runes.count(list, 'cambrioleur') > 0;
    c.rolls = Math.max(0, Dice.ROLLS - (burglar ? Runes.sum(list, 'cambrioleur') : 0) + extra + Runes.sum(list, 'torrent') + (c.turn === 1 ? Runes.sum(list, 'cadence') + (c.player.roll1 || 0) + ((LOAD[c.player.load] || {}).r1 || 0) : 0) + ((LOAD[c.player.load] || {}).r || 0) + (c.sealBreak ? Runes.sum(list, 'briseur') : 0) - (has(c, 'coeurtitan') ? 1 : 0) - gust + (deckOf(c).rolls || 0)); c.rollsMax = Math.max(Dice.ROLLS - (c.vet ? TUNE.vetRoll : 0), c.rolls);
    c.throws = 1 + (burglar ? THROWS.burglar : 0); c.surge = 0;
    /* Dé Lourd : verrouillé d'office sur son premier jet. Dé en Verre brisé : une Face Vide jusqu'à la fin du combat. */
    bagDraw(c, ev);
    c.hand = c.dice.map((_, k) => freshDie(c, k));
    /* Rune Meute : 3 dés à thème du même type pigés, des Relances en plus ce tour */
    if (c.bagInfo && c.bagInfo.sameType >= 3) { const more = Runes.sum(eff(c), 'meute'); if (more) { c.rolls += more; ev.push({t: 'pack', amount: more}); } }
    c.spikes = 0; c.vol = null; c.frozen = null; c.burnt = null; c.cursed = null; c.forced = 0; c.pinned = null; c.turnDmg = 0; c.ignisTurn = false; c.spark = 0; c.famAll = false;
    /* v12.11 : Malédictions de Boss qui agissent au début du tour */
    if (c.vet) { c.rolls = Math.max(Math.min(1, c.rolls), c.rolls - TUNE.vetRoll); c.rollsMax = Math.max(Dice.ROLLS - TUNE.vetRoll, c.rolls); } /* 12.74.0 : 1 Relance par tour après l'apprentissage (jamais moins de 1 à cause de cette règle) */
    if (hexed(c, 'sablier')) c.rolls = Math.max(0, c.rolls - 1); /* 12.79.0 : peut tomber à 0 (il reste la Relance forcée, payée en PV) : avec 1 Relance par tour, l'ancien plancher de 1 annulait la Malédiction */
    if (c.bossRoll) c.rolls = Math.max(0, c.rolls - c.bossRoll); /* 12.79.0 : idem, Palier 9 */
    if (hexed(c, 'poids')) c.pinned = [0];
    if (hexed(c, 'silence')) c.runes.forEach(r => { if (r && (Runes.get(r.id) || {}).rarity === 'common') { r.off = true; r.hex = true; } });
    if (hexed(c, 'miroir')) c.runes.forEach(r => { if (r && ['miroir', 'souvenir'].includes(r.id)) { r.off = true; r.hex = true; } });
    if (hexed(c, 'cecite')) { const slots = c.runes.map((r, k) => r && !r.off ? k : -1).filter(k => k >= 0); if (slots.length) { const k = slots[Math.min(slots.length - 1, Math.floor(rand(c) * slots.length))]; c.runes[k].off = true; c.runes[k].hex = true; ev.push({t: 'curse', id: 'cecite', slot: k}); } }
    /* Léviathan du Vide : Épées et Boucliers inversés un tour sur trois, annoncé le tour d'avant */
    { const inv = foeDef(c).invert || 0; c.inverted = !!inv && c.turn % inv === 0; c.invertSoon = !!inv && (c.turn + 1) % inv === 0; if (c.inverted) ev.push({t: 'invert'}); }
    /* v12.15 Aimant : avant les Relances, le dé n° 5 prend la face du dé n° 1 (version + : les dés n° 5 et n° 4). Il garde son Matériau et son Sceau. */
    { const pull = Math.min(2, Runes.sum(eff(c), 'aimant')), first = c.hand[0], moved = [];
      if (pull && first && !first.dead) for (let n = 0; n < pull; n++) { const h = c.hand[Dice.DICE - 1 - n]; if (h && !h.dead && h.f !== first.f) { h.f = first.f; moved.push(Dice.DICE - 1 - n); } }
      if (moved.length) ev.push({t: 'magnet', dice: moved, face: first.f}); }
    ev.push({t: 'roll', hand: c.hand.map(h => h.f), rolls: c.rolls, first: true});
    if (gust) ev.push({t: 'gust', amount: gust});
  }
  /* Rune Boussole : combinaisons facilitées (une Boussole éteinte ne compte pas) */
  const eased = c => (c.runes || []).some(r => r && r.id === 'boussole' && !r.off);
  const disabledSlot = c => c.runes.map((r, k) => r && r.off ? k : -1).filter(k => k >= 0);
  /* Runes qui grandissent : +1 au compteur de chaque vraie Rune de ce nom (pas les copies du Miroir, pas une Rune éteinte) */
  function stack(c, ev, id) {
    c.runes.forEach((r, slot) => { if (r && r.id === id && !r.off) { r.n = (r.n || 0) + grow(c); ev.push({t: 'stack', id, slot, n: r.n, by: grow(c)}); } });
  }
  /* v12.15 : une perte de PV en combat. Frénésie grandit (pour toute la run) et Martyr compte (pour ce combat). fren = false : Martyr seulement (Titan, Malédiction). */
  function wound(c, ev, fren = true) {
    if (fren) stack(c, ev, 'frenesie');
    c.wounds = (c.wounds || 0) + 1;
    if (Runes.count(eff(c), 'martyr')) ev.push({t: 'martyr', n: c.wounds});
  }
  function bloodPact(c, ev) {
    const list = eff(c).filter(r => r.id === 'pacte'), p = c.player;
    c.pacte = false;
    if (!list.length || c.over) return;
    const cost = Math.min(p.hp - 1, Math.round(p.maxHp * .05) * list.length);
    if (cost > 0) { p.hp -= cost; wound(c, ev); }
    c.ap += list.length; c.pacte = true;
    ev.push({t: 'pacte', cost, ap: list.length});
  }
  const eff = c => Runes.effective(c.runes, disabledSlot(c));
  const sc = c => ({d: c.kd || 1, s: c.ks || 1});
  const flat = (c, value, kind = 'd') => Math.round(value * (kind === 'd' ? c.kd || 1 : c.ks || 1));
  /* L'intention du tour : une suite fixe, ou un tirage au hasard pour les ennemis imprévisibles (jamais deux fois de suite la même) */
  function nextIntent(c) {
    const def = ENEMIES[c.enemy.id], seal = i => c.sealBreak ? plainIntent(i) : i;
    if (!def.random) return seal(def.intent(c.turn));
    let k = Math.floor(rand(c) * def.random.length);
    if (k === c.enemy.lastIntent) k = (k + 1) % def.random.length;
    c.enemy.lastIntent = k;
    return seal(def.random[k]);
  }
  /* Montée en puissance : Coulée (+x % par tour) et Trempe (+25 % à chaque fois) */
  const power = c => (1 + (foeDef(c).ramp || 0) * (c.turn - 1)) * (c.enemy.power || 1);
  const enraged = c => { const def = foeDef(c); return def.enrage && c.enemy.hp <= c.enemy.maxHp / 2 ? def.enrage : 1; };
  const scaled = (c, value) => Math.round(value * c.enemy.scale);
  /* 12.68.0 : la Fureur touche aussi les monstres normaux (comme les mains limitées de Balatro : chaque combat est une course, on ne gagne plus en parant sans fin) */
  const furyAt = c => furyStart(c) + (c.enemy.tier === 'mob' ? TUNE.furyMob : 0); /* monstres normaux : Fureur plus tard */
  const fury = c => c.flat ? 1 : 1 + TUNE.fury * Math.max(0, c.turn - furyAt(c));
  /* Après 4 tours de Fureur, à chaque tour de plus, 5 % des dégâts traversent le Bouclier (50 % au plus) : un combat qui traîne finit par devenir dangereux */
  const furyPierce = c => c.flat ? 0 : Math.min(TUNE.furyPierceMax, TUNE.furyPierce * Math.max(0, c.turn - furyAt(c) - TUNE.furyPierceDelay));
  /* Froid Mordant : −10 % tant qu'aucune Parade n'a été jouée. Chaleur de l'Enclume : +15 % pour tout le monde. */
  const climate = c => ((biome(c).cold && !c.parriedOnce) || c.player.chill ? CHILL : 1) * (biome(c).heat || 1) * (has(c, 'roi') ? RELICS.roi.dmg : 1);

  /* Ce que l'ennemi annonce pour son prochain tour, avec les vrais chiffres (échelle d'étage et rage comprises) */
  function rawView(c) {
    const i = c.enemy.intent || {}, rage = enraged(c), fur = fury(c);
    /* Tour de sabotage : son attaque est un peu plus faible */
    const soft = !foeDef(c).freeze && c.sabotage && Array.isArray(c.edice) && c.esig === JSON.stringify(i) && c.edice.some(d => SABOTAGE.kinds.includes(d.k)) ? 1 - SABOTAGE.cost : 1;
    return {dmg: i.dmg ? Math.round(scaled(c, i.dmg) * rage * fur * (biome(c).heat || 1) * power(c) * soft) : 0, soft: soft < 1, chill: !!i.chill, temper: i.temper || 0, drain: i.drain || 0, sap: i.sap || 0, gust: i.gust || 0, pierce: i.pierce || 0, through: i.dmg ? furyPierce(c) : 0, distort: !!i.distort, petrify: !!i.petrify,
      ramp: Math.round((power(c) - 1) * 100), fury: Math.round((fur - 1) * 100), hits: i.dmg ? i.hits || 1 : 0, guard: i.guard ? Math.round(i.guard * (c.enemy.gscale || c.enemy.scale)) : 0,
      bleed: i.bleed ? scaled(c, i.bleed) : 0, weak: i.weak || 0, heal: i.heal ? Math.round(c.enemy.maxHp * i.heal) : 0,
      devour: !!i.devour, charge: !!i.charge, poison: !!i.poison, stunned: !!c.enemy.stunned, enraged: rage > 1,
      freezeNext: !!foeDef(c).freeze && (c.turn + 1) % foeDef(c).freeze === 0};
  }

  /* ---------- Dés de l'ennemi ---------- */
  const sig = c => JSON.stringify(c.enemy.intent || {});
  const erand = c => { const [value, state] = MapGen.step(c.erng | 0); c.erng = state; return value; };
  /* Les dés du tour ne valent que pour l'intention qui les a créés (une vieille sauvegarde ou un test qui change l'intention retombe sur l'intention brute) */
  const liveDice = c => Array.isArray(c.edice) && c.esig === sig(c) && c.edice.every(d => d && d.k !== 'idle' && (d.k === 'atk' || d.k === 'guard' ? !!FOE.faces[d.f] : true)) && c.eexp ? c.edice : null;
  /* La combinaison des dés d'Attaque et de Garde encore actifs : plusieurs dés sur la même face */
  function foeCombo(faces) {
    const count = {};
    for (const f of faces) count[f] = (count[f] || 0) + 1;
    const groups = Object.entries(count).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)), a = groups[0] ? groups[0][1] : 0, b = groups[1] ? groups[1][1] : 0;
    const id = a >= 5 ? 'quinte' : a === 4 ? 'carre' : a === 3 && b >= 2 ? 'full' : a === 3 ? 'brelan' : a === 2 && b === 2 ? 'double' : a === 2 ? 'paire' : null;
    const two = id === 'full' || id === 'double';
    return {id, mult: id ? FOE.combos[id] : 1, faces: !id ? [] : two ? [groups[0][0], groups[1][0]] : [groups[0][0]]};
  }
  /* Poids d'un lancer : la somme des forces des faces, combinaison comprise, pour l'Attaque et pour la Garde */
  function foeWeight(faces) {
    const k = foeCombo(faces), w = {atk: 0, guard: 0};
    for (const f of faces) w[FOE.faces[f].k] += FOE.faces[f].x * (k.faces.includes(f) ? k.mult : 1);
    return {w, k};
  }
  /* Poids moyen de tous les lancers possibles de na dés d'Attaque et ng dés de Garde : c'est lui qui cale la valeur de base */
  const expectCache = {};
  function foeExpect(tier, na, ng) {
    const key = tier + na + ng;
    if (expectCache[key]) return expectCache[key];
    const set = FOE.dice[tier], sum = {atk: 0, guard: 0}; let n = 0;
    const walk = (hand, a, g) => {
      if (!a && !g) { const {w} = foeWeight(hand); sum.atk += w.atk; sum.guard += w.guard; n++; return; }
      for (const f of (a ? set.atk : set.guard)) walk([...hand, f], a ? a - 1 : 0, a ? g : g - 1);
    };
    walk([], na, ng);
    return expectCache[key] = {atk: sum.atk / n, guard: sum.guard / n};
  }
  const burnDmg = c => Math.max(1, scaled(c, SABOTAGE.burn));
  /* Compose les 5 dés du tour : un dé par effet de l'intention, le sabotage éventuel, et le reste en dés d'Attaque et de Garde */
  function layoutDice(c, sabo, random) {
    const i = c.enemy.intent || {}, tier = c.enemy.tier === 'mob' ? 'mob' : 'elite', hasA = !!i.dmg, hasG = !!i.guard;
    const specials = EFFECTS.filter(k => i[k]).map(k => ({k}));
    let free = Math.max(1, Dice.DICE - specials.length);
    if (sabo && free - 1 >= (hasA && hasG ? 2 : 1)) { specials.push({k: sabo.k, die: sabo.die}); free--; }
    /* Attaque et Garde le même tour : les dés se partagent selon ce que pèse chacune */
    let na = hasA ? free : 0, ng = hasA ? 0 : free;
    if (hasA && hasG) { const a = i.dmg * (i.hits || 1); na = Math.max(1, Math.min(free - 1, Math.round(free * a / (a + i.guard)))); ng = free - na; }
    const face = kind => random ? FOE.dice[tier][kind][Math.min(5, Math.floor(erand(c) * 6))] : FOE.plain[kind];
    const dice = [...Array.from({length: na}, () => ({k: 'atk', f: face('atk')})), ...Array.from({length: ng}, () => ({k: 'guard', f: face('guard')})), ...specials];
    const value = dice.filter(d => d.f).map(d => d.f);
    return {dice, exp: random ? foeExpect(tier, na, ng) : foeWeight(value).w, idle: !hasA && !hasG};
  }
  /* Ce que valent les dés en ce moment : la combinaison des dés encore actifs, le total d'Attaque et de Garde, et la part de chaque dé */
  function foeNow(c, dice, raw) {
    const live = dice.filter(d => d.f && !d.x), {w, k} = foeWeight(live.map(d => d.f)), exp = c.eexp || {atk: 0, guard: 0};
    const budget = {atk: raw.dmg * raw.hits, guard: c.eidle ? Math.round(FOE.idleGuard * (c.enemy.gscale || c.enemy.scale || 1)) : raw.guard};
    const total = {atk: exp.atk ? Math.round(budget.atk * w.atk / exp.atk) : 0, guard: exp.guard ? Math.round(budget.guard * w.guard / exp.guard) : 0};
    const out = dice.map(d => ({...d, v: 0, hot: false}));
    /* eplain : dés posés sans lancer (faces simples, combat sans duel) */
    /* v12.5 : chaque dé porte deux nombres. hit : ce qu'il fait vraiment (combinaison comprise), dont la somme est le total du tour.
       v : ce qu'il affiche, sa valeur de base (sans le bonus de combinaison, qui est écrit dans le bandeau). Ainsi un dé à 2 points montre
       toujours plus qu'un dé à 1 point, même quand le second est dans la combinaison. */
    if (c.eplain || !c.duel) for (const kind of ['atk', 'guard']) {
      const list = out.filter(d => d.k === kind && d.f && !d.x); let left = total[kind];
      list.forEach(d => { const F = FOE.faces[d.f]; d.hot = k.faces.includes(d.f); d.hit = w[kind] ? Math.round(total[kind] * F.x * (d.hot ? k.mult : 1) / w[kind]) : 0; left -= d.hit; });
      /* combat sans lancer (tests de règles) : les arrondis retombent sur le plus gros dé, la somme des dés est exactement l'intention */
      if (list.length && left) { const big = list.slice().sort((a, b) => b.hit - a.hit)[0]; big.hit = Math.max(0, big.hit + left); }
      list.forEach(d => { d.v = d.hot && k.mult > 1 ? Math.round(d.hit / k.mult) : d.hit; });
    }
    else {
      /* v12.4 : deux dés sur la même face montrent toujours la même valeur, et deux faces différentes jamais la même.
         Chaque face reçoit sa valeur de base exacte arrondie, rendue strictement croissante dans l'ordre des forces (points) ; le coup réel ajoute la combinaison.
         Le total est la somme des coups réels : un arrondi de quelques points au plus, et la moyenne des lancers reste l'intention. */
      const shown = out.filter(d => d.f && !d.x), groups = {};
      for (const d of shown) {
        const F = FOE.faces[d.f], kind = F.k; d.hot = k.faces.includes(d.f);
        const base = w[kind] ? total[kind] * F.x / w[kind] : 0;
        groups[d.f] = {f: d.f, base, hit: base * (d.hot ? k.mult : 1)};
      }
      let prev = -1;
      for (const g of Object.values(groups).sort((a, b) => a.base - b.base || (a.f < b.f ? -1 : 1))) { g.v = g.base > 0 ? Math.max(Math.round(g.base), prev + 1) : 0; if (g.v) prev = g.v; g.h = g.base > 0 ? Math.max(1, Math.round(g.hit)) : 0; }
      for (const d of shown) { d.v = groups[d.f].v; d.hit = groups[d.f].h; }
      for (const kind of ['atk', 'guard']) { const list = shown.filter(d => d.k === kind); if (list.length) total[kind] = list.reduce((a, d) => a + d.hit, 0); }
    }
    const i = c.enemy.intent || {};
    for (const d of out) {
      if (d.k === 'bleed') d.v = raw.bleed; else if (d.k === 'weak') d.v = raw.weak; else if (d.k === 'heal') d.v = raw.heal; else if (d.k === 'temper') d.v = Math.round(raw.temper * 100);
      else if (d.k === 'drain') d.v = Math.round(raw.drain * 100); else if (d.k === 'sap') d.v = raw.sap; else if (d.k === 'gust') d.v = i.gust || 0; else if (d.k === 'brulure') d.v = burnDmg(c);
    }
    return {dice: out, combo: k, total};
  }
  /* Les dés de l'ennemi tels qu'on les montre : {k, f, v, hot: dans la combinaison, x: brisé, done: sabotage éteint, die: ton dé visé} */
  function enemyDice(c) { const dice = liveDice(c); return dice ? foeNow(c, dice, rawView(c)).dice : []; }
  /* Début de tour : l'ennemi lance ses 5 dés, avant le joueur. Le sabotage s'applique tout de suite au dé visé. */
  function rollEnemyDice(c, ev) {
    const def = foeDef(c), tier = c.guardian ? 'boss' : c.enemy.tier;
    let sabo = null;
    /* Gel du Seigneur Givre-Fer : garanti tous les 2 tours */
    if (def.freeze && c.turn % def.freeze === 0) sabo = {k: 'gel', die: Math.min(Dice.DICE - 1, Math.floor(rand(c) * Dice.DICE))};
    else if (c.sabotage && SABOTAGE.chance[tier] && c.turn >= SABOTAGE.from) {
      const roll = erand(c), pick = erand(c), die = Math.min(Dice.DICE - 1, Math.floor(erand(c) * Dice.DICE));
      const home = SABOTAGE.home[c.biome], pool = SABOTAGE.kinds.flatMap(k => Array(k === home ? SABOTAGE.homeWeight : 1).fill(k));
      if (roll < SABOTAGE.chance[tier]) sabo = {k: pool[Math.min(pool.length - 1, Math.floor(pick * pool.length))], die};
    }
    /* Reine du Givre Éternel : 2 dés gelés tous les 2 tours, en plus du reste */
    if (def.freezeMany && c.turn % (def.freezeEvery || 2) === 0) { const a = Math.min(Dice.DICE - 1, Math.floor(rand(c) * Dice.DICE)), b = (a + 1 + Math.min(Dice.DICE - 2, Math.floor(rand(c) * (Dice.DICE - 1)))) % Dice.DICE; c.pinned = [...(c.pinned || []), a, b]; ev.push({t: 'freeze', die: a, many: true}); ev.push({t: 'freeze', die: b, many: true}); }
    const made = layoutDice(c, sabo, !!c.duel);
    c.esig = sig(c); c.edice = made.dice; c.eexp = made.exp; c.eidle = made.idle; c.eplain = !c.duel;
    const hit = c.edice.find(d => SABOTAGE.kinds.includes(d.k));
    if (hit) {
      if (hit.k === 'gel') { c.frozen = hit.die; ev.push({t: 'freeze', die: hit.die}); }
      else if (hit.k === 'brulure') { c.burnt = hit.die; ev.push({t: 'sabotage', k: 'brulure', die: hit.die, dmg: burnDmg(c)}); }
      else { const h = c.hand[hit.die]; h.was = h.f; h.f = 'vide'; h.lock = false; c.cursed = hit.die; ev.push({t: 'sabotage', k: 'malediction', die: hit.die}); }
    }
    ev.push({t: 'foeRoll', dice: c.edice.map(d => d.f || d.k)});
  }
  /* Pour une sauvegarde d'avant le 5 contre 5, ou une intention changée à la main : 5 dés simples, sans sabotage, qui font exactement l'intention */
  function ensureDice(c) { if (c && c.enemy && !liveDice(c)) { const made = layoutDice(c, null, false); c.esig = sig(c); c.edice = made.dice; c.eexp = made.exp; c.eidle = made.idle; c.eplain = true; } return c; }
  /* Brise un dé ennemi (Sceau d'Entrave). Un sabotage brisé est défait tout de suite. */
  function bindDie(c, k) {
    const d = c.edice[k], i = c.enemy.intent || {};
    d.x = true;
    if (d.k === 'gel' && c.frozen === d.die) c.frozen = null;
    if (d.k === 'brulure' && c.burnt === d.die) c.burnt = null;
    if (d.k === 'malediction' && c.cursed === d.die) { const h = c.hand[d.die]; h.f = h.was || h.f; delete h.was; c.cursed = null; if (matOf(c, d.die) === 'lourd') h.lock = true; }
    if (d.k === 'gust') { c.rolls = (c.rolls || 0) + (i.gust || 0); c.rollsMax = Math.max(c.rollsMax || 0, c.rolls); }
  }
  /* Ce que l'ennemi fera vraiment à son tour : ses dés, combinaison comprise, moins les dés brisés. strikes : les dégâts de chaque coup. */
  function intentView(c) {
    const raw = rawView(c), dice = liveDice(c);
    if (!dice) return {...raw, strikes: Array(raw.hits).fill(raw.dmg), total: raw.dmg * raw.hits, combo: null, comboMult: 1};
    const now = foeNow(c, dice, raw), list = now.dice, on = k => list.some(d => d.k === k && !d.x);
    /* Le total d'Attaque se partage entre ses coups (le reste de la division va au premier) */
    const n = raw.hits, each = n ? Math.floor(now.total.atk / n) : 0, strikes = Array.from({length: n}, (_, h) => each + (h === 0 ? now.total.atk - each * n : 0)).filter(v => v > 0);
    const flag = k => !!raw[k] && on(k), amount = k => raw[k] && on(k) ? raw[k] : 0;
    return {...raw, strikes, total: now.total.atk, hits: strikes.length, dmg: strikes.length ? strikes[strikes.length - 1] : 0, guard: now.total.guard, combo: now.combo.id, comboMult: now.combo.mult,
      chill: flag('chill'), temper: amount('temper'), drain: amount('drain'), sap: amount('sap'), gust: amount('gust'), distort: flag('distort'), petrify: flag('petrify'),
      bleed: amount('bleed'), weak: amount('weak'), heal: amount('heal'), devour: flag('devour'), charge: flag('charge'), poison: flag('poison'),
      pierce: strikes.length ? raw.pierce : 0, through: strikes.length ? raw.through : 0};
  }

  function win(c, ev) {
    if (c.over) return;
    c.over = 'win'; c.stats.endShield = c.player.shield;
    if (addsAlive(c).length) { c.adds.forEach(a => { a.hp = 0; }); c.aim = null; ev.push({t: 'addFlee'}); }
    if (c.stolen > 0) { c.goldEarned += c.stolen; ev.push({t: 'gold', amount: c.stolen, back: true}); c.stolen = 0; }
    /* Mendiant : un Arcane au hasard pour un combat commencé avec peu d'Or */
    for (let n = 0; n < (c.beggar || 0); n++) { const id = ARCANA_COMMON[Math.min(ARCANA_COMMON.length - 1, Math.floor(rand(c) * ARCANA_COMMON.length))]; c.newArcana = [...(c.newArcana || []), id]; ev.push({t: 'arcane', id, beggar: true}); }
    ev.push({t: 'win'});
  }
  function hurtEnemy(c, ev, amount, {ignore = 0, source = 'direct'} = {}) {
    const e = c.enemy;
    if (c.over || amount <= 0) return 0;
    let dmg = amount;
    const dot = source === 'bleed' || source === 'poison';
    /* 12.88.0 : cible = un sbire debout. Le coup s'arrête sur lui (pas de débordement) ; mort, la cible revient au chef. */
    if (!dot && c.adds && c.aim != null && c.adds[c.aim] && c.adds[c.aim].hp > 0) { const a = c.adds[c.aim], loss = Math.min(a.hp, Math.round(dmg)); a.hp -= loss; c.stats.otherDmg += loss; ev.push({t: 'addHurt', k: c.aim, loss, hp: a.hp});
      if (a.hp <= 0) { ev.push({t: 'addDie', k: c.aim}); c.aim = null; } return dmg; }
    if (!dot && e.marked) dmg = Math.round(dmg * (1 + e.marked));
    if (!dot && e.broken) dmg *= 2;
    if (dot) ignore = 1;
    else if (source === 'direct' && c.bonuses.heavy) ignore = Math.max(ignore, .5);
    if (!dot && source === 'direct' && c.player.brk) ignore = Math.max(ignore, c.player.brk);
    const guard = Math.floor(e.guard * (1 - ignore)), absorbed = Math.min(dmg, guard);
    let loss = Math.min(e.hp, dmg - absorbed);
    /* Carapace Absolue : pas plus de 40 % de ses PV max perdus dans le même tour */
    if (hexed(c, 'carapace') && e.maxHp < Number.MAX_VALUE) { const room = Math.max(0, Math.round(e.maxHp * CURSES.carapace.cap) - (c.turnDmg || 0)); if (loss > room) { loss = room; if (!c.capped) { c.capped = true; ev.push({t: 'curse', id: 'carapace'}); } } }
    c.turnDmg = (c.turnDmg || 0) + loss;
    e.guard -= absorbed; e.hp -= loss;
    if (source === 'bleed') c.stats.bleedDmg += loss; else c.stats.otherDmg += loss;
    if (absorbed) ev.push({t: 'guard', absorbed});
    if (absorbed && e.guard === 0) breakGuard(c, ev);
    if (e.hp <= 0) win(c, ev);
    return dmg;
  }
  /* Garde brisée (Colosse) : étourdi, il subit ×2 dégâts jusqu'à la fin du tour et saute sa prochaine attaque */
  function breakGuard(c, ev) {
    const e = c.enemy;
    if (!foeDef(c).breakStun || e.stunned || c.over) return;
    e.stunned = true; e.broken = true;
    ev.push({t: 'break'});
  }
  /* pierce : part du Bouclier que le coup ignore (Gardien Astral) */
  /* through : part des dégâts qui traverse le Bouclier quoi qu'il arrive (Fureur) */
  function hurtPlayer(c, ev, amount, source, pierce = 0, through = 0) {
    const p = c.player, direct = Math.round(amount * through), absorbed = source === 'bleed' || source === 'burn' ? 0 : Math.min(amount - direct, Math.floor(p.shield * (1 - pierce)));
    let loss = amount - absorbed;
    /* 12.80.0 : le familier prend sa part de ce qui passe le Bouclier (un coup ennemi seulement) */
    if (source === 'attack' && loss > 0 && c.famHp > 0) { const took = Math.min(c.famHp, Math.round(loss * (c.famAll ? 1 : FAM.guard[c.famPos] || 0)));
      if (took > 0) { c.famHp -= took; loss -= took; ev.push({t: 'famHurt', dmg: took, hp: c.famHp, max: c.famMax}); if (c.famHp <= 0) { c.famHp = 0; ev.push({t: 'famKo'}); } } }
    p.shield -= absorbed; p.hp = Math.max(0, p.hp - loss);
    ev.push({t: 'hurt', source, dmg: amount, absorbed, loss});
    if (loss > 0) wound(c, ev);
    if (source === 'attack' && loss === 0 && absorbed > 0) { c.stats.fullBlocks = (c.stats.fullBlocks || 0) + 1; stack(c, ev, 'marteau'); }
    if (p.hp <= 0 && !c.over) {
      /* Cendre du Phénix : une fois par run, on se relève */
      const ash = c.runes.find(r => r && r.id === 'phenix' && !r.on && !r.off);
      if (ash) { ash.on = true; p.hp = Math.max(1, Math.round(p.maxHp * Runes.val(ash, 'h'))); ev.push({t: 'phenix', hp: p.hp, slot: c.runes.indexOf(ash)}); }
    }
    if (p.hp <= 0 && !c.over) { c.over = 'lose'; ev.push({t: 'lose'}); }
    return loss;
  }
  function applyBleed(c, ev, amount) {
    if (c.over || amount <= 0) return;
    c.enemy.bleed += amount; c.stats.maxBleed = Math.max(c.stats.maxBleed, c.enemy.bleed);
    ev.push({t: 'bleed', amount, total: c.enemy.bleed});
  }
  /* Le Saignement frappe les PV directement (il ignore la Garde), puis baisse de 1. Faucheuse : il grandit à la place. */
  /* onHit : déclenchement dû à Vampire (à chaque attaque). La Faucheuse n'y fait grandir le Saignement qu'à moitié, pour que le trio Lame + Vampire + Faucheuse reste fort sans tout écraser (simulation : 92 % de victoire pour ce trio donné au départ). */
  function bleedTick(c, ev, onHit = false) {
    const e = c.enemy, list = eff(c);
    if (c.over || e.bleed <= 0) return;
    const dmg = e.bleed;
    hurtEnemy(c, ev, dmg, {source: 'bleed'});
    const heal = Math.round(dmg * Runes.sum(list, 'vampire'));
    if (heal) c.player.hp = Math.min(c.player.maxHp, c.player.hp + heal);
    const growth = Runes.sum(list, 'faucheuse') * (onHit ? REAPER_ON_HIT : 1);
    e.bleed = growth ? Math.ceil(e.bleed * (1 + growth)) : Math.max(0, e.bleed - Math.max(1, Math.round(c.kd || 1)));
    c.stats.maxBleed = Math.max(c.stats.maxBleed, e.bleed);
    ev.push({t: 'bleedTick', dmg, heal, left: e.bleed});
  }

  /* Un coup du joueur : valeur de base, Runes de gauche à droite, critique, puis Garde ennemie */
  function hit(c, ev, {action, mult = 1, pierce = 0, forceCrit = false, critBonus = 0, retrigger = false}) {
    if (c.over) return 0;
    const p = c.player, e = c.enemy, list = eff(c), def = foeDef(c);
    const vol = c.vol || null;
    const base = p.baseDmg * mult * (vol ? vol.dmg : 1) * (p.weak > 0 ? WEAK : 1) * (p.poison ? POISON : 1) * (has(c, 'pierre') ? RELICS.pierre.dmg : 1) * (p.runeDmg || 1) * climate(c), opening = !c.firstHitDone;
    /* Horloge Infernale : chaque coup avance son compteur ; au 5e, elle sonne. Dé du Destin : un tirage par dé. */
    const proc = [];
    c.runes.forEach((r, slot) => { if (r && r.id === 'horloge' && !r.off) { r.n = (r.n || 0) + grow(c); if (r.n >= Runes.CLOCK) { r.n -= Runes.CLOCK; proc.push(slot); } } });
    const rolls = list.filter(r => r.id === 'destin').map(() => rand(c));
    const res = Runes.evaluate(c.runes, {kind: 'damage', ...(c.bagInfo || {}), action, base, hitsThisTurn: c.hitsThisTurn, tempo: c.tempo, retriggers: c.retriggers,
      shield: p.shield, enemyBleed: e.bleed + (e.poison || 0), gold: c.gold + c.goldEarned, famCharge: c.famCharge, rerolled: c.rerolled, critChance: p.critChance + (c.destin || 0), scale: sc(c),
      enemyHpPct: e.hp / e.maxHp, relics: (c.relics || []).length, scrolls: Object.values(c.mastery || {}).reduce((a, n) => a + n, 0), potions: c.potionsDrunk || 0,
      missing: 1 - p.hp / p.maxHp, pacte: !!c.pacte, proc, rolls, again: !!(vol && vol.again), rerollsUsed: c.rerollsUsed || 0, maxHp: p.maxHp, matFaces: vol ? vol.matFaces || 0 : 0,
      sameCombo: !!(vol && vol.same), empty: c.runes.filter(x => !x).length,
      swords: c.swordsPlayed || 0, ambush: !!(vol && vol.ambush), wounds: c.wounds || 0, variety: vol ? vol.variety || 0 : 0, rollsLeft: vol ? vol.left || 0 : 0, walls: c.walls || 0}, disabledSlot(c));
    c.destin = res.nextCrit;
    if (res.used.famCharge) c.famCharge = false;
    if (c.rage) { const fury = c.rage === true ? POTIONS.rage.rage : c.rage; res.total *= fury; res.steps.push({slot: -1, id: 'rage', op: '×', value: fury, total: res.total}); c.rage = false; }
    /* v12.8 : Emballement. Chaque coup d'un même Lancer de barre frappe plus fort que le précédent, et le gain se cumule. */
    if (vol) { const n = vol.chain || 0; if (n > 0) { const x = Math.pow(1 + TUNE.dice.chain, n); res.total *= x; res.steps.push({slot: -1, id: 'chain', op: '×', value: x, total: res.total, n}); } vol.chain = n + 1; c.stats.maxChain = Math.max(c.stats.maxChain || 0, vol.chain); }
    const roll = rand(c), guaranteed = forceCrit || res.forceCrit || ((c.bonuses.pr || c.player.firstCrit) && !c.firstHitDone) || !!(vol && vol.crit);
    const crit = guaranteed || roll < Math.min(1, res.critChance + critBonus + (vol ? vol.critPlus : 0));
    /* Alchimiste : +5 % de dégâts par Potion bue depuis le début de la run */
    const brewed = 1 + (deckOf(c).brew || 0) * (c.brew || 0);
    const dmg = Math.round(res.total * brewed * (crit ? res.critMult : hexed(c, 'fer') ? CURSES.fer.mult : 1)), guarded = e.guard > 0;
    c.firstHitDone = true;
    const dealt = hurtEnemy(c, ev, dmg, {ignore: pierce});
    c.hitsThisTurn++; c.tempo = true;
    c.stats.maxHit = Math.max(c.stats.maxHit, dealt); if (vol) vol.sum = (vol.sum || 0) + dealt; c.stats.maxLaunch = Math.max(c.stats.maxLaunch || 0, vol ? vol.sum : dealt); c.stats.maxAttacksTurn = Math.max(c.stats.maxAttacksTurn, c.hitsThisTurn);
    ev.push({t: 'hit', action, base: Math.round(base), dmg: dealt, crit, critMult: res.critMult, retrigger, steps: res.steps});
    if (crit) {
      const gain = Runes.sum(list, 'midas'); if (gain) { c.goldEarned += gain; ev.push({t: 'gold', amount: gain}); }
      c.critsThisTurn = (c.critsThisTurn || 0) + 1; c.stats.maxCritsTurn = Math.max(c.stats.maxCritsTurn || 0, c.critsThisTurn);
      stack(c, ev, 'scalpel'); stack(c, ev, 'chatnoir');
      const eye = Runes.count(list, 'oeil'); if (eye && c.player.familiar) { c.fam.charges += eye; ev.push({t: 'famPoint', amount: eye}); }
    }
    /* Chasseur : au 1er critique du combat, +1 Relance. Tout de suite s'il reste un Lancer ce tour-ci, sinon au tour suivant. */
    if (crit && deckOf(c).critRoll && !c.huntDone && !c.over && e.maxHp < Number.MAX_VALUE) { c.huntDone = true; const now = (c.thrown || 0) + 1 < Math.min(THROWS.max, c.throws || 1); if (now) c.rolls = (c.rolls || 0) + 1; else c.apBonusNext = (c.apBonusNext || 0) + 1; ev.push({t: 'hunt', now}); }
    /* Maître-Fondeur Ignis : un critique par tour le renforce, et ouvre une faille pour la prochaine Surcharge */
    if (crit && def.forgeCrit && !c.ignisTurn && !c.over && e.maxHp < Number.MAX_VALUE) { c.ignisTurn = true; e.power = Math.min(1 + (def.forgeCap || 9), (e.power || 1) + def.forgeCrit); e.molten = true; ev.push({t: 'temper', total: Math.round((e.power - 1) * 100), ignis: true}); }
    if (guarded && def.thorns && action !== 'riposte') hurtPlayer(c, ev, scaled(c, def.thorns), 'thorns');
    if (c.affix === 'epineux' && e.hp > e.maxHp / 2 && action !== 'riposte' && !c.over && e.maxHp < Number.MAX_VALUE) hurtPlayer(c, ev, scaled(c, AFFIXES.epineux.thorns), 'thorns');
    if (opening && (has(c, 'croc') || c.player.runeBleed)) applyBleed(c, ev, flat(c, (has(c, 'croc') ? RELICS.croc.bleed : 0) + (c.player.runeBleed || 0)));
    if (Runes.count(list, 'vampire')) bleedTick(c, ev, true);
    return dealt;
  }

  const COST = {basic: 1, parry: 1, skill: 2, weapon: 2};
  /* Cœur de Titan : les attaques coûtent 1 PA de plus dès la 3e action du tour */
  const cost = (c, type) => COST[type];
  function available(c) {
    const open = !c.over;
    const free = k => c.frozen !== k;
    return {basic: open && c.ap >= cost(c, 'basic') && free('basic'), parry: open && c.ap >= cost(c, 'parry') && free('parry'), skill: open && c.ap >= cost(c, 'skill') && free('skill'), weapon: open && c.ap >= cost(c, 'weapon') && c.turn >= c.weaponReadyTurn && free('weapon'),
      weaponIn: Math.max(0, c.weaponReadyTurn - c.turn), frozen: c.frozen == null ? null : c.frozen, endTurn: open, reorder: open && !c.locked, locked: !!c.locked,
      rolls: c.rolls || 0, rollsMax: Math.max(Dice.ROLLS - (c.vet ? TUNE.vetRoll : 0), c.rollsMax || 0), reroll: open && (c.rolls || 0) > 0 && (c.hand || []).some((h, k) => rollable(c, k)), volley: open && (c.hand || []).length === Dice.DICE,
      fam: c.famMax ? {hp: c.famHp, max: c.famMax, pos: c.famPos, ko: c.famHp <= 0, all: !!c.famAll, healTo: c.healTo || null} : null,
      charge: c.charge || 0, chargeNeed: TUNE.dice.skillAt, cast: open && (c.hand || []).length === Dice.DICE && (c.charge || 0) >= TUNE.dice.skillAt,
      burnt: c.burnt == null ? null : c.burnt, cursed: c.cursed == null ? null : c.cursed, burn: c.burnt == null ? 0 : burnDmg(c),
      force: open && !(c.rolls > 0) && (c.forced || 0) < FORCE.max && c.player.hp > forceCost(c) && (c.hand || []).some((h, k) => rollable(c, k)), forceCost: forceCost(c), forceLeft: Math.max(0, FORCE.max - (c.forced || 0))};
  }

  /* Un dé peut être relancé s'il n'est ni verrouillé, ni gelé, ni maudit */
  const rollable = (c, k) => !c.hand[k].lock && c.frozen !== k && !(c.pinned || []).includes(k) && c.cursed !== k && !c.hand[k].dead && matOf(c, k) !== 'lourd';
  const steelGain = c => flat(c, Dice.MATS.acier.shield, 's');
  const forceCost = c => Math.max(1, Math.round(c.player.maxHp * FORCE.cost));
  function playBasic(c, ev, m = 1) {
    const first = !c.basicUsed, extra = (first ? Runes.sum(eff(c), 'echo') : 0) + (c.cascade || 0);
    c.basicUsed = true; c.cascade = 0;
    const strike = retrigger => { hit(c, ev, {action: 'basic', mult: ML(c, 'basic') * m, retrigger}); applyBleed(c, ev, Runes.sum(eff(c), 'lame', 'v', sc(c))); };
    strike(false);
    for (let i = 0; i < extra && !c.over; i++) { c.retriggers++; ev.push({t: 'retrigger', count: c.retriggers}); strike(true); }
    c.fam.charges++;
  }
  function playParry(c, ev, m = 1) {
    const res = Runes.evaluate(c.runes, {kind: 'shield', action: 'parry', base: c.player.parry * m * ML(c, 'parry') * (has(c, 'coeurtitan') ? RELICS.coeurtitan.parry : 1), scale: sc(c)}, disabledSlot(c));
    const gain = Math.round(res.total);
    c.player.shield += gain; c.parried = true;
    if ((biome(c).cold && !c.parriedOnce) || c.player.chill) ev.push({t: 'thaw'});
    c.parriedOnce = true; c.player.chill = false;
    if (c.player.poison) { c.player.poison = false; ev.push({t: 'cure'}); }
    ev.push({t: 'shield', amount: gain, total: c.player.shield, steps: res.steps});
  }
  /* 12.77.0 : jauge de Compétence. Elle se garde d'un tour à l'autre et se vide de skillAt à chaque Compétence lancée. */
  function charge(c, ev, n, why) {
    const T = TUNE.dice, before = c.charge || 0; c.charge = Math.min(T.chargeMax, Math.round((before + n) * 100) / 100);
    if (c.charge > before) ev.push({t: 'charge', amount: Math.round((c.charge - before) * 100) / 100, total: c.charge, need: T.skillAt, ...(why ? {why} : {})});
  }
  function playSkill(c, ev) {
    const s = SKILLS[c.player.classKey], p = c.player;
    const m = ML(c, 'skill'), mult = (s.opener && c.actionsThisTurn === 0 ? s.opener : s.mult) * m;
    for (let i = 0; i < (s.hits || 1) && !c.over; i++) hit(c, ev, {action: 'skill', mult, pierce: s.pierce || 0, critBonus: s.crit || 0});
    if (s.mark && !c.over) { c.enemy.marked = s.mark; ev.push({t: 'mark', value: s.mark}); }
    if (s.heal) { const heal = Math.round(p.maxHp * s.heal * m); p.hp = Math.min(p.maxHp, p.hp + heal); ev.push({t: 'heal', amount: heal}); }
    if (s.shield) { const gain = flat(c, s.shield * m, 's'); p.shield += gain; ev.push({t: 'shield', amount: gain, total: p.shield, steps: []}); }
    if (s.bleed) applyBleed(c, ev, flat(c, s.bleed * m));
    if (s.ap) { c.ap += s.ap; if (c.vol) c.apBonusNext += s.ap; else c.rolls = (c.rolls || 0) + s.ap; ev.push({t: 'ap', amount: s.ap}); }
    const cascade = Runes.sum(eff(c), 'cascade');
    if (cascade && !c.over) { c.cascade = (c.cascade || 0) + cascade; ev.push({t: 'cascade', amount: c.cascade}); }
  }
  function playWeapon(c, ev, m = 1) {
    const w = WEAPONS[c.player.weapon], p = c.player, list = eff(c);
    for (let i = 0; i < (w.hits || 1) && !c.over; i++) hit(c, ev, {action: 'weapon', mult: (w.mult || WEAPON_MULT) * ML(c, 'weapon') * m, pierce: w.pierce || 0, forceCrit: !!w.crit});
    if (w.bleed) applyBleed(c, ev, flat(c, w.bleed));
    if ((w.poison || p.wpPoison) && !c.over) { const amount = Math.max(1, Math.round((w.poison || 0) + (p.wpPoison || 0))); c.enemy.poison = (c.enemy.poison || 0) + amount; ev.push({t: 'poisoned', amount, total: c.enemy.poison}); }
    if (w.shield && !c.over) { const gain = Math.round(p.parry * w.shield); p.shield += gain; ev.push({t: 'shield', amount: gain, total: p.shield, steps: []}); }
    const factor = Runes.prod(list, 'hemorragie');
    if (factor > 1 && c.enemy.bleed > 0 && !c.over) applyBleed(c, ev, c.enemy.bleed * (factor - 1));
    if (w.ap) c.apBonusNext += w.ap;
    c.weaponReadyTurn = c.turn + cooldown(c) + 1;
  }

  /* Le Poison frappe les PV directement à chaque fin de tour, sans tenir compte de la Garde, et il ne baisse pas */
  function poisonTick(c, ev) {
    const e = c.enemy;
    if (c.over || !(e.poison > 0)) return;
    /* v12.15 Venin Pur : le Poison peut faire un critique (chance de critique du héros et des Runes Critique affûté et Œil de Faucon) */
    const list = eff(c), venom = Runes.count(list, 'venin') > 0;
    const crit = venom && rand(c) < Math.min(1, c.player.critChance + Runes.sum(list, 'critique') + Runes.sum(list, 'oeil'));
    const mult = crit ? Math.max(2, ...list.filter(r => r.id === 'critique').map(r => Runes.val(r, 'cm'))) : 1;
    const dmg = Math.round(e.poison * mult);
    hurtEnemy(c, ev, dmg, {source: 'poison'});
    e.poison = Math.floor(e.poison * TUNE.dice.poisonKeep);
    ev.push({t: 'poisonTick', dmg, left: e.poison, ...(crit ? {crit: true} : {})});
    /* v12.15.1 : un critique du Poison compte comme un critique pour Midas, Scalpel et Chat Noir */
    if (crit) { const gain = Runes.sum(list, 'midas'); if (gain) { c.goldEarned += gain; ev.push({t: 'gold', amount: gain}); } stack(c, ev, 'scalpel'); stack(c, ev, 'chatnoir'); }
  }
  /* « Lancer la barre » : les 5 dés s'appliquent (Boucliers, Surcharges, Épées, Poison, Or), chaque Épée déclenchant la barre de Runes de gauche à droite */
  /* Overkill (v12.4) : rejoue la fin d'une volée sur une copie dont l'ennemi ne peut pas tomber, et n'en garde que l'affichage des coups.
     L'événement win est déplacé à la fin : l'écran finit la cascade, montre les dégâts totaux, puis l'ennemi meurt. */
  function overkill(c, ev, play) {
    const g = clone(c); g.over = null; g.ev = [];
    g.enemy.hp = g.enemy.maxHp = Number.MAX_VALUE; g.enemy.guard = 0; g.enemy.stunned = false;
    play(g);
    /* v12.10.2 : les coups d'overkill comptent dans le plus gros Lancer de la run (c'est le Total affiché) */
    c.stats.maxLaunch = Math.max(c.stats.maxLaunch || 0, g.stats.maxLaunch || 0);
    const shown = g.ev.filter(e => e.t === 'hit' || e.t === 'retrigger').map(e => ({...e, overkill: true}));
    if (!shown.length) return;
    const k = ev.findIndex(e => e.t === 'win'), won = k >= 0 ? ev.splice(k, 1)[0] : null;
    ev.push(...shown);
    if (won) ev.push(won);
  }
  /* v12.15 : Matériau et Sceau de chaque dé pour un Lancer. faces : faces jouées (Échos et Miroirs résolus).
     Face Miroir : prend le Matériau et le Sceau du dé qu'elle copie (à sa gauche, le dé n° 2 en position 1), même vides.
     Rune Contagion : deux dés côte à côte sur la même face, celui de droite reçoit le Matériau et le Sceau de celui de gauche (de gauche à droite, donc en chaîne). x : ×1,25 en version +. */
  function bodies(c, faces) {
    const raw = c.hand.map(h => h.f), out = raw.map((_, i) => ({m: matOf(c, i), s: sealOf(c, i), x: 1})), done = {};
    const mirror = (i, depth = 0) => { if (raw[i] !== 'miroir' || done[i] || depth > Dice.DICE) return out[i]; done[i] = true; const src = mirror(Dice.source(raw, i), depth + 1); out[i] = {...out[i], m: src.m, s: src.s}; return out[i]; };
    raw.forEach((_, i) => mirror(i));
    const conta = eff(c).filter(r => r.id === 'contagion');
    if (conta.length) for (let i = 1; i < raw.length; i++) {
      if (c.hand[i].dead || c.hand[i - 1].dead || faces[i] === 'vide' || faces[i] !== faces[i - 1]) continue;
      const left = out[i - 1];
      out[i] = {m: left.m || out[i].m, s: left.s || out[i].s, x: Math.max(...conta.map(r => Runes.val(r))), conta: true};
    }
    return out;
  }
  function playVolley(c, ev) {
    /* Brûlure : le dé marqué est encore dans la main au moment de lancer la barre */
    if (c.burnt != null) { const die = c.burnt; c.burnt = null; ev.push({t: 'burn', die}); hurtPlayer(c, ev, burnDmg(c), 'burn'); if (c.over) return; }
    const k = Dice.combo(c.hand.map(h => h.f), c.combos, eased(c)), hand = k.faces, T = TUNE.dice;
    const m = kind => k.kinds.includes(kind) ? k.mult : 1;
    /* multiplicateur de combinaison d'un dé : celui de sa propre famille, même le tour où le Léviathan inverse Épées et Boucliers */
    const mk = d => k.kinds.includes(k.as[d.i]) ? k.mult : 1;
    /* Un Joker joue comme une face simple de la famille qu'il rejoint. Le Matériau du dé multiplie la valeur de sa face. */
    /* v12.9 : Sceau Rouge. La face se déclenche 1 fois de plus : une Épée ou un Bouclier rejoue, une Surcharge, un Poison ou un Or compte double. */
    /* v12.14 : Rune Pétillante (les faces spéciales rejouent) s'ajoute au Sceau Rouge. Crépuscule : une fois par combat (TUNE.duskOnce), au 1er Lancer fait sans Relance restante, chaque dé rejoue (TUNE.dusk : part de sa valeur).
       Sans limite, la Rune donnait 94 % de victoire ; à moitié de valeur à chaque tour, 87 % ; une fois par combat, 74 %. */
    const dusk = c.rolls === 0 && !(TUNE.duskOnce && c.duskDone) ? Runes.sum(eff(c), 'crepuscule') : 0, fizz = Runes.sum(eff(c), 'petillant'), live = i => !c.hand[i].dead && hand[i] !== 'vide';
    /* v12.15 : Matériau et Sceau de chaque dé pour ce Lancer (Face Miroir, Rune Contagion) */
    const body = bodies(c, hand), mat = i => body[i].m, seal = i => body[i].s;
    /* v12.15 : Pivot (le dé n° 3 rejoue) et Écho des Extrêmes (dés n° 1 et n° 5 sur la même face : les deux rejouent) */
    const pivot = Runes.sum(eff(c), 'pivot'), ends = live(0) && live(Dice.DICE - 1) && hand[0] === hand[Dice.DICE - 1] ? Runes.sum(eff(c), 'extremes') : 0;
    const red = i => c.hand[i].dead || hand[i] === 'vide' ? 0 : (seal(i) === 'rouge' ? Dice.SEALS.rouge.again : 0) + (fizz && Dice.FACES[c.hand[i].f] && Dice.FACES[c.hand[i].f].special ? fizz : 0)
      + (i === 2 ? pivot : 0) + (i === 0 || i === Dice.DICE - 1 ? ends : 0);
    /* Léviathan du Vide : ce tour-là, les Épées protègent et les Boucliers frappent */
    const asKind = i => c.inverted && k.as[i] === 'E' ? 'B' : c.inverted && k.as[i] === 'B' ? 'E' : k.as[i];
    const of = kind => hand.map((f, i) => ({i, f, x: (Dice.FACES[f].kind === 'J' ? 1 : Dice.FACES[f].x) * Dice.matX(mat(i)) * body[i].x * ('SPO'.includes(kind) ? 1 + red(i) + (live(i) ? dusk * TUNE.dusk : 0) : 1), thorns: !!Dice.FACES[f].thorns})).filter(d => asKind(d.i) === kind);
    const B = of('B'), S = of('S'), E = of('E'), P = of('P'), O = of('O'), total = list => list.reduce((a, d) => a + d.x, 0);
    /* Faces à Matériau jouées dans ce lancer (Souverain de Forge) */
    const matFaces = c.hand.filter((h, i) => !h.dead && hand[i] !== 'vide' && !!mat(i)).length;
    const molten = S.length && c.enemy.molten && foeDef(c).molten ? foeDef(c).molten : 1; if (molten > 1) { c.enemy.molten = false; ev.push({t: 'molten', mult: molten}); }
    /* v12.15 : Étincelle (Surcharges sorties pendant les Relances), Prisme (types de faces joués), Réserve (Relances gardées), Embuscade (armée au tour d'avant) */
    const over = total(S) * m('S') + (c.spark || 0), variety = new Set(c.hand.map((h, i) => live(i) ? k.as[i] : null).filter(x => x && 'EBSPO'.includes(x))).size;
    c.vol = {dmg: molten, crit: k.crit, critPlus: 0, again: k.again, swords: E.length, combo: k.id, matFaces, same: !!k.id && k.id === c.prevCombo,
      variety, left: Math.max(0, c.rolls || 0), ambush: !!c.ambush};
    c.spark = 0; c.ambush = false;
    if (dusk) { c.duskDone = true; ev.push({t: 'dusk', amount: dusk}); }
    if (k.eased) { const gain = Runes.sum(eff(c), 'boussole'); if (gain) { c.goldEarned += gain; ev.push({t: 'gold', amount: gain, compass: true}); } }
    /* Sceaux Or et Violet des faces jouées */
    c.hand.forEach((h, i) => { if (h.dead || hand[i] === 'vide') return; const sl = seal(i); if (sl === 'or') { c.goldEarned += Dice.SEALS.or.gold; ev.push({t: 'gold', amount: Dice.SEALS.or.gold, seal: true, die: i}); } if (sl === 'violet') violet(c, ev, i, h.s); if (sl) stack(c, ev, 'chatnoir'); });
    /* Alchimie Noire : 1er Lancer du combat en Paire ou moins, une face au hasard reçoit un Sceau Or ou de l'Acier, pour toute la run */
    if (!c.launches && (!k.id || k.id === 'paire')) for (let n = Runes.sum(eff(c), 'alchimie'); n > 0; n--) { const die = Math.min(Dice.DICE - 1, Math.floor(drand(c) * Dice.DICE)), side = Math.min(Dice.SIDES - 1, Math.floor(drand(c) * Dice.SIDES)), gold = drand(c) < .5;
      if (gold) c.fseals[die][side] = 'or'; else c.fmats[die][side] = 'acier';
      stack(c, ev, 'sculpteur'); ev.push({t: 'transmute', die, side, ...(gold ? {seal: 'or'} : {mat: 'acier'})}); }
    c.launches = (c.launches || 0) + 1;
    c.stats.combos = c.stats.combos || {};
    if (k.id) c.stats.combos[k.id] = (c.stats.combos[k.id] || 0) + 1;
    c.stats.maxActionsTurn = Math.max(c.stats.maxActionsTurn, k.size);
    ev.push({t: 'volley', hand: c.hand.map(h => h.f), faces: hand, combo: k.id, level: k.level, mult: k.mult, kinds: k.kinds, crit: k.crit, again: k.again});
    /* Dés d'Acier verrouillés (ou gelés) : du Bouclier en plus de leur face */
    const steel = c.hand.filter((h, i) => mat(i) === 'acier' && (h.lock || c.frozen === i) && !h.dead).length;
    if (steel) { const gain = steelGain(c) * steel; c.player.shield += gain; ev.push({t: 'steel', amount: gain, dice: steel, total: c.player.shield}); }
    const twice = d => 1 + red(d.i);
    for (const d of B) { for (let r = 0; r < twice(d); r++) { playParry(c, ev, T.shield * d.x * mk(d)); if (d.thorns) c.spikes += Math.max(1, Math.round(c.player.baseDmg * T.spikes * m('B'))); }
      for (let r = 0; r < (live(d.i) ? dusk : 0); r++) playParry(c, ev, T.shield * d.x * mk(d) * TUNE.dusk); }
    /* 12.77.0 : les éclairs (et ceux gardés par la Rune Étincelle) remplissent la jauge ; la Compétence ne part plus toute seule (action « cast ») */
    if (over > 0) charge(c, ev, over);
    /* 12.80.0 : faces Soin (toi ou ton familier, c.healTo ; sans choix : celui qui a perdu la plus grande part de ses PV) et faces du familier */
    { const H = of('H'), F = of('F'), p = c.player, alive = c.famHp > 0;
      for (const d of H) { const amount = Math.max(1, Math.round(p.maxHp * FAM.heal * d.x * (1 + red(d.i)) * m('H')));
        const to = !alive ? 'me' : c.healTo === 'me' || c.healTo === 'fam' ? c.healTo : c.famHp / c.famMax < p.hp / p.maxHp ? 'fam' : 'me';
        if (to === 'fam') { const before = c.famHp; c.famHp = Math.min(c.famMax, c.famHp + amount); ev.push({t: 'famHeal', amount: c.famHp - before, hp: c.famHp, max: c.famMax, die: d.i}); }
        else { const before = p.hp; p.hp = Math.min(p.maxHp, p.hp + amount); ev.push({t: 'heal', amount: p.hp - before, die: d.i}); } }
      for (const d of F) { if (c.over) break; const what = Dice.FACES[d.f].fam;
        if (!alive || !c.famMax) { ev.push({t: 'famIdle', die: d.i}); continue; }
        for (let r = 0; r <= red(d.i) && !c.over; r++) {
          if (what === 'order') famAct(c, ev);
          else if (what === 'bite') { ev.push({t: 'bite', die: d.i}); hurtEnemy(c, ev, Math.max(1, Math.round(p.baseDmg * FAM.bite * famMight(c) * d.x * m('F'))), {source: 'familiar'}); }
          else if (what === 'guard') { c.famAll = true; ev.push({t: 'famGuard', die: d.i}); } } } }
    /* v12.4 : quand un coup tue l'ennemi, les Épées qui restent sont quand même jouées « à blanc » (overkill) pour finir la cascade à l'écran.
       Elles tournent sur une copie : rien ne change dans l'état du combat, leurs coups portent overkill: true et la victoire est annoncée après. */
    const ghost = [];
    const sword = (c, ev, d, n) => {
      /* Face Croissance : son compteur s'ajoute aux dégâts de base, puis il monte */
      const def = Dice.FACES[d.f], bonus = def.grow ? (c.grow || [])[d.i] || 0 : 0, mult = T.sword * d.x * mk(d) + bonus / c.player.baseDmg;
      /* v12.10.2 Titan : chaque Lancer qui contient une Épée coûte 6 % des PV max par Titan (copies comprises), sans jamais prendre le dernier PV */
      if (n === 0) for (let i = 0; i < Runes.count(eff(c), 'titan'); i++) { const cost = Math.max(0, Math.min(c.player.hp - 1, Math.round(c.player.maxHp * Runes.TITAN_COST))); if (cost) { c.player.hp -= cost; ev.push({t: 'titan', cost}); wound(c, ev, false); } }
      if (n === 0 && c.turn >= c.weaponReadyTurn) { ev.push({t: 'weapon'}); playWeapon(c, ev, mult); } else playBasic(c, ev, mult);
      c.actionsThisTurn++; c.swordsPlayed = (c.swordsPlayed || 0) + 1; c.swordsTurn = (c.swordsTurn || 0) + 1;
      if (def.grow) { c.grow = c.grow || c.dice.map(() => 0); c.grow[d.i] = (c.grow[d.i] || 0) + flat(c, def.grow); ev.push({t: 'grow', die: d.i, total: c.grow[d.i]}); }
      /* Face Berserk : recul payé en PV, jamais sous 1 PV */
      if (def.recoil && !c.over) { const cost = Math.min(c.player.hp - 1, Math.max(1, Math.round(c.player.maxHp * def.recoil))); if (cost > 0) { c.player.hp -= cost; ev.push({t: 'recoil', die: d.i, cost, face: d.f}); wound(c, ev); } }
    };
    /* v12.5 : Résonance. Chaque dé de la combinaison se déclenche 1 fois de plus par exemplaire (2 en version +), Copies comprises.
       v12.15.1 : seulement les Épées, et chaque redéclenchement vaut TUNE.reso (40 %) de la face. Simulation : 90 % de victoire avant, sous 78 % après. */
    const echoes = Runes.sum(eff(c), 'resonance'), inCombo = d => !!k.id && k.kinds.includes(k.as[d.i]);
    const plays = [];
    E.forEach((d, n) => { plays.push([d, n]); for (let r = 0; r < (inCombo(d) ? echoes : 0); r++) plays.push([{...d, x: d.x * TUNE.reso}, n + 100, true]); for (let r = 0; r < red(d.i); r++) plays.push([d, n + 100, true]); for (let r = 0; r < (live(d.i) ? dusk : 0); r++) plays.push([{...d, x: d.x * TUNE.dusk, half: true}, n + 100, true]); });
    plays.forEach(([d, n, again]) => { if (c.over) { if (c.over === 'win') ghost.push([d, n, again]); return; } if (again) { c.retriggers++; ev.push({t: 'retrigger', count: c.retriggers, resonance: true}); } sword(c, ev, d, n); });
    if (ghost.length) overkill(c, ev, g => ghost.forEach(([d, n, again]) => { if (again) g.ev.push({t: 'retrigger', count: 0, resonance: true}); sword(g, g.ev, d, n); }));
    const res = () => 1;
    if (P.length && !c.over) { const amount = Math.max(1, Math.round(c.player.baseDmg * T.poison * total(P) * m('P') * res('P') * (deckOf(c).poison || 1) * (1 + VENOM * Runes.count(eff(c), 'venin')))); c.enemy.poison = (c.enemy.poison || 0) + amount; ev.push({t: 'poisoned', amount, total: c.enemy.poison}); }
    /* v12.15 Venin Pur : un Brelan ou mieux ajoute du Poison, même sans face Poison */
    if (['brelan', 'full', 'carre'].includes(k.id) && !c.over) { const amount = Runes.sum(eff(c), 'venin', 'v', sc(c)); if (amount) { c.enemy.poison = (c.enemy.poison || 0) + amount; ev.push({t: 'poisoned', amount, total: c.enemy.poison, venom: true}); } }
    if (O.length && hexed(c, 'taxe')) { if (!c.over) { const cost = Math.max(0, Math.min(c.player.hp - 1, Math.round(c.player.maxHp * CURSES.taxe.cost) * O.length)); c.player.hp -= cost; ev.push({t: 'curse', id: 'taxe', cost}); if (cost > 0) wound(c, ev, false); } }
    else if (O.length) { const amount = Math.round(T.gold * total(O) * m('O') * res('O')); c.goldEarned += amount; ev.push({t: 'gold', amount}); }
    /* Dé en Verre : chaque dé joué peut se briser, jusqu'à la fin du combat */
    /* v12.5.2 : un seul tirage par dé et par Lancer de barre, même si le dé a été redéclenché (Résonance, Écho). Brisé, il perd son Verre et
       redevient un dé normal pour le reste de la run : il reste jouable, il ne vaut juste plus ×2. */
    /* v12.9 : c'est la face en Verre qui se brise. Elle garde sa face de base et perd son Matériau ; le reste du dé n'est pas touché. Forgeron d'Âmes grandit. */
    if (!c.over) c.hand.forEach((h, i) => { if (matOf(c, i) === 'verre' && !h.dead && hand[i] !== 'vide' && drand(c) < Dice.MATS.verre.shatter * (hexed(c, 'verre') ? 2 : 1)) {
      const onFace = h.s != null && c.fmats && c.fmats[i] && c.fmats[i][h.s] === 'verre';
      if (onFace) c.fmats[i][h.s] = null; else c.mats = c.dice.map((_, k) => k === i ? null : (c.mats || [])[k] || null);
      c.runes.forEach(r => { if (r && r.id === 'ames' && !r.off) r.n = (r.n || 0) + 1; }); stack(c, ev, 'bucher');
      ev.push({t: 'shatter', die: i, ...(onFace ? {side: h.s} : {})}); } });
  }
  /* v12.5 : Lancer de barre en plus, avant le tour de l'ennemi. Cambrioleur : un 2e Lancer chaque tour. Déferlante : +1 Lancer après un Full, un Carré ou une Quinte
     (une fois par tour et par exemplaire). Les 5 dés se relancent tout seuls (sauf un Dé en Verre brisé) ; le sabotage de l'ennemi ne vaut que pour le 1er Lancer.
     Garde-fou : THROWS.max Lancers par tour au plus. */
  function extraThrow(c, ev) {
    const list = eff(c), burst = Runes.sum(list, 'deferlante'), big = c.vol && ['full', 'carre'].includes(c.vol.combo);
    c.thrown = (c.thrown || 0) + 1;
    if (burst && big && !c.surge && (c.surgeDone || 0) < TUNE.surgeMax) { c.surge = 1; c.surgeDone = (c.surgeDone || 0) + 1; c.throws = (c.throws || 1) + burst; ev.push({t: 'surge', amount: burst}); }
    if (c.thrown >= Math.min(THROWS.max, c.throws || 1)) { c.thrown = 0; return false; }
    c.stats.maxActionsTurn = Math.max(c.stats.maxActionsTurn, c.actionsThisTurn);
    c.vol = null; c.frozen = null; c.burnt = null; c.cursed = null;
    bagDraw(c, ev);
    c.hand = c.dice.map((_, k) => freshDie(c, k));
    ev.push({t: 'throw', hand: c.hand.map(h => h.f), left: Math.min(THROWS.max, c.throws) - c.thrown, rolls: c.rolls});
    return true;
  }
  function familiarTurn(c, ev) {
    const kind = c.player.familiar;
    /* 12.80.0 : K.-O. ou posté devant, il n'agit pas ; derrière, il charge 2 fois plus vite */
    if (c.famMax && (c.famHp <= 0 || c.famPos === 'front')) return;
    c.fam.turns += c.famMax && c.famPos === 'back' ? FAM.back : 1;
    if (!kind || c.over || (c.fam.charges < FAMILIAR_CHARGES && c.fam.turns < FAMILIAR_TURNS)) return;
    c.fam = {charges: 0, turns: 0};
    famAct(c, ev);
  }
  /* Force du familier : son stade, et ses PV du moment quand il se bat (12.80.0) */
  const famMight = c => (c.player.famPow || 1) * (c.famMax ? FAM.might.lo + FAM.might.span * c.famHp / c.famMax : 1);
  function famAct(c, ev) {
    const kind = c.player.familiar; if (!kind || c.over) return;
    ev.push({t: 'familiar', kind});
    const fp = famMight(c);
    if (kind === 'damage') hurtEnemy(c, ev, Math.round(c.player.baseDmg * FAMILIARS.damage * fp), {source: 'familiar'});
    else if (kind === 'heal') c.player.hp = Math.min(c.player.maxHp, c.player.hp + Math.round(c.player.maxHp * FAMILIARS.heal * fp));
    else if (kind === 'break') { const had = c.enemy.guard > 0; c.enemy.guard = 0; if (had) breakGuard(c, ev); if (!c.over) hurtEnemy(c, ev, Math.round(c.player.baseDmg * FAMILIARS.breakDmg * fp), {source: 'familiar'}); }
    const list = eff(c), shield = Runes.sum(list, 'familier', 'v', sc(c));
    if (shield) { c.player.shield += shield; c.famCharge = true; ev.push({t: 'shield', amount: shield, total: c.player.shield, steps: []}); }
  }

  function enemyTurn(c, ev) {
    const e = c.enemy, p = c.player, def = foeDef(c), view = intentView(c), list = eff(c);
    c.runes.forEach(r => { if (r) { delete r.off; delete r.stone; delete r.hex; } });
    c.locked = false;
    e.marked = 0;
    if (e.stunned) { e.stunned = false; e.broken = false; ev.push({t: 'stunned'}); return; }
    if (!def.keepGuard) e.guard = 0;
    ev.push({t: 'enemy', intent: view});
    /* Faim d'Acier : le Bouclier ne tient pas d'un tour à l'autre, la Malédiction le ronge donc au moment où il sert, juste avant le coup */
    if (hexed(c, 'faim') && p.shield > 0) { const gone = Math.ceil(p.shield * CURSES.faim.eat); p.shield -= gone; ev.push({t: 'curse', id: 'faim', amount: gone}); }
    if (view.heal) e.hp = Math.min(e.maxHp, e.hp + view.heal);
    if (view.guard) e.guard += view.guard;
    if (view.temper) { e.power = (e.power || 1) + view.temper; ev.push({t: 'temper', total: Math.round((e.power - 1) * 100)}); }
    if (view.drain && p.shield > 0) { const gone = Math.ceil(p.shield * view.drain); p.shield -= gone; ev.push({t: 'siphon', amount: gone}); }
    let attacked = 0, lost = 0;
    for (const blow of view.strikes) {
      if (c.over) break;
      const shieldBefore = p.shield, thorns = Math.round(shieldBefore * Runes.sum(list, 'epines') * (c.kd || 1) / (c.ks || 1));
      attacked += blow;
      /* Charge : esquive (coup évité) et Posture (gros coups) */
      if (p.dodge > 0 && rand(c) < p.dodge) { ev.push({t: 'dodge', dmg: blow}); c.stats.dodges = (c.stats.dodges || 0) + 1; continue; }
      const post = (LOAD[p.load] || {}).big || 1, big = post !== 1 && blow >= p.maxHp * BIG_HIT;
      const loss = hurtPlayer(c, ev, big ? Math.round(blow * post) : blow, 'attack', view.pierce, view.through);
      lost += loss;
      const steal = Math.max(def.lifesteal || 0, c.affix === 'vampirique' ? AFFIXES.vampirique.lifesteal : 0);
      if (steal && loss > 0 && e.hp > 0) { const drain = Math.min(e.maxHp - e.hp, Math.round(loss * steal)); e.hp += drain; if (drain) ev.push({t: 'drain', amount: drain}); }
      if (thorns && c.over !== 'lose') hurtEnemy(c, ev, thorns, {source: 'thorns'});
      if (c.spikes && !c.over) hurtEnemy(c, ev, c.spikes, {source: 'thorns'});
    }
    /* Éclat Mnémonique : dès le tour 2, une part du dernier Lancer du joueur lui revient */
    if (!c.over && def.mnemo && c.turn >= 2 && c.lastLaunch > 0) { const back = Math.max(1, Math.min(Math.round(c.lastLaunch * def.mnemo), Math.round(p.maxHp * def.mnemoCap))); ev.push({t: 'mnemo', dmg: back}); lost += hurtPlayer(c, ev, back, 'attack'); attacked += back; }
    /* 12.77.0 : encaisser un gros tour ennemi remplit la jauge de Compétence */
    if (!c.over && lost >= p.maxHp * TUNE.dice.hurtAt) charge(c, ev, TUNE.dice.hurtCharge, 'hurt');
    /* Pilleur : une fois par tour, si un coup a touché */
    if (!c.over && c.affix === 'pilleur' && lost > 0) { const take = Math.min(AFFIXES.pilleur.gold, Math.max(0, c.gold + c.goldEarned)); if (take > 0) { c.goldEarned -= take; c.stolen = (c.stolen || 0) + take; ev.push({t: 'loot', amount: take, total: c.stolen}); } }
    if (c.over) return;
    const hold = !!(LOAD[p.load] || {}).hold;
    if (view.bleed) p.bleed += hold ? Math.ceil(view.bleed / 2) : view.bleed;
    if (view.weak) p.weak = Math.max(p.weak, hold ? view.weak - 1 : view.weak);
    if (view.poison && lost > 0 && !p.poison) { p.poison = true; ev.push({t: 'poison'}); }
    if (view.chill && lost > 0 && !p.chill) { p.chill = true; ev.push({t: 'chill'}); }
    if (view.sap && lost > 0) { c.apBonusNext -= view.sap; ev.push({t: 'sap', amount: view.sap}); }
    if (view.petrify) { const slots = c.runes.map((r, k) => r ? k : -1).filter(k => k >= 0); if (slots.length) { const k = slots[Math.min(slots.length - 1, Math.floor(rand(c) * slots.length))]; c.runes[k].off = true; c.runes[k].stone = true; ev.push({t: 'petrify', slot: k}); } }
    if (view.distort && c.runes.filter(Boolean).length > 1) {
      /* Mélange de la barre : on tire jusqu'à obtenir un ordre différent */
      const before = c.runes.map(r => r && r.id).join();
      for (let tries = 0; tries < 6; tries++) { for (let k = c.runes.length - 1; k > 0; k--) { const j = Math.floor(rand(c) * (k + 1)); [c.runes[k], c.runes[j]] = [c.runes[j], c.runes[k]]; } if (c.runes.map(r => r && r.id).join() !== before) break; }
      /* La barre reste verrouillée pendant tout le tour qui suit : impossible de la remettre en ordre */
      c.locked = true;
      ev.push({t: 'distort'});
    }
    if (view.devour) { const first = c.runes.find(Boolean); if (first) { first.off = true; ev.push({t: 'devour', slot: c.runes.indexOf(first)}); } }
    /* v12.15 Rempart Vivant : un tour ennemi entièrement bloqué */
    if (attacked > 0 && lost === 0) { c.walls = (c.walls || 0) + 1; if (Runes.count(eff(c), 'rempart_vivant')) ev.push({t: 'rampart', n: c.walls}); }
    if (c.parried && attacked > 0 && lost === 0 && !has(c, 'roi')) {
      c.stats.perfectParries++; c.apBonusNext++;
      /* 12.70.0 Focus (No Rest for the Wicked : une parade réussie nourrit l'attaque d'arme) : une Parade parfaite recharge l'Attaque d'arme tout de suite */
      const focus = c.weaponReadyTurn > c.turn + 1; if (focus) c.weaponReadyTurn = c.turn + 1;
      ev.push({t: 'perfectParry', ...(focus ? {focus: true} : {})});
      hit(c, ev, {action: 'riposte'});
      const quick = eff(c).filter(r => r.id === 'riposte').reduce((a, r) => a + Runes.val(r, 'b'), 0);
      if (quick) applyBleed(c, ev, flat(c, quick));
      const doubles = Runes.count(eff(c), 'contre');
      if (doubles) p.shield *= Math.pow(2, doubles);
    }
  }

  function endTurn(c, ev) {
    const p = c.player;
    c.stats.maxActionsTurn = Math.max(c.stats.maxActionsTurn, c.actionsThisTurn);
    const metronome = eff(c).filter(r => r.id === 'metronome');
    /* Avec les dés : Métronome demande une Double Paire ou mieux (v12.12 ; un Brelan avant). v12.15 : l'Élan ne donne plus de Relance (il renforce les Épées). */
    const vol = c.vol, exact = vol ? ['double', 'brelan', 'full', 'carre'].includes(vol.combo) : c.actionsThisTurn === 3;
    /* v12.15 Embuscade : un tour fini sans aucune face Épée jouée arme le Lancer suivant */
    c.ambush = Runes.count(eff(c), 'embuscade') > 0 && !(c.swordsTurn > 0); c.swordsTurn = 0;
    if (c.ambush) ev.push({t: 'ambush'});
    c.lastLaunch = vol ? vol.sum || 0 : 0;
    /* v12.14 : Répétition compare au Lancer du tour d'avant. Sang-Froid : +1 cran sans Relance ce tour-ci, −1 sinon (jamais sous 0). */
    c.prevCombo = vol ? vol.combo || null : null;
    if (c.rolledTurn) c.runes.forEach((r, slot) => { if (r && r.id === 'sangfroid' && !r.off && r.n > 0) { r.n--; ev.push({t: 'stack', id: 'sangfroid', slot, n: r.n, by: -1}); } }); else stack(c, ev, 'sangfroid');
    c.rolledTurn = false;
    c.vol = null;
    if (exact && metronome.length) { c.apBonusNext += metronome.length; c.shieldNext += Runes.sum(metronome, 'metronome', 'v', sc(c)); ev.push({t: 'metronome'}); }
    if (p.weak > 0) p.weak--;
    familiarTurn(c, ev);
    bleedTick(c, ev);
    /* Faucheuse (v12.12) : un 2e déclenchement en fin de tour */
    if (Runes.count(eff(c), 'faucheuse')) bleedTick(c, ev);
    poisonTick(c, ev);
    if (c.over) return;
    c.hitsThisTurn = 0; c.tempo = false;
    enemyTurn(c, ev);
    if (c.over) return;
    addsTurn(c, ev);
    if (c.over) return;
    if (p.bleed > 0) { hurtPlayer(c, ev, p.bleed, 'bleed'); p.bleed = Math.max(0, p.bleed - Math.max(1, Math.round(c.enemy.scale))); }
    if (c.over) return;
    /* v12.15 Débordement : le Bouclier qui reste après le tour ennemi inflige des dégâts directs. v12.15.1 : il n'est plus dépensé (Bastion et Armure Vivante le gardent). */
    { const conv = Runes.sum(eff(c), 'debordement'), e = c.enemy;
      if (conv && p.shield > 0) { const dmg = Math.max(1, Math.round(p.shield * conv * (c.kd || 1) / (c.ks || 1))), absorbed = Math.min(dmg, Math.floor(e.guard || 0));
        ev.push({t: 'overflow', shield: p.shield, dmg, loss: Math.min(e.hp, dmg - absorbed)}); hurtEnemy(c, ev, dmg, {source: 'thorns'}); } }
    if (c.over) return;
    const list = eff(c), keep = Runes.count(list, 'bastion');
    p.shield = (keep ? Math.min(Math.round(p.maxHp * TUNE.bastionCap), p.shield + Runes.sum(list, 'bastion', 'v', sc(c))) : Math.round(p.shield * Math.min(1, Runes.sum(list, 'armure')))) + c.shieldNext;
    const extra = (c.apPlus || 0) + c.apBonusNext;
    c.turn++; c.ap = Math.max(1, AP + (c.apPlus || 0) + c.apBonusNext); c.apBonusNext = 0; c.shieldNext = 0;
    const apBefore = c.ap;
    c.hitsThisTurn = 0; c.actionsThisTurn = 0; c.tempo = false; c.basicUsed = false; c.parried = false; c.critsThisTurn = 0;
    c.enemy.intent = nextIntent(c);
    bloodPact(c, ev);
    ev.push({t: 'turn', turn: c.turn, ap: c.ap});
    const def = foeDef(c);
    dealHand(c, ev, extra + (c.ap - apBefore));
    /* L'ennemi lance ses dés avant toi : son intention du tour, et parfois un sabotage (Gel, Brûlure, Malédiction) sur un de tes dés */
    rollEnemyDice(c, ev);
  }

  const packRunes = list => { const held = list.filter(Boolean); return [...held, ...Array(list.length - held.length).fill(null)]; };
  /* v12.10.5 : le joueur place ses Runes où il veut, cases vides comprises. Déposée sur une case vide, la Rune y va et rien d'autre ne bouge ;
     déposée sur une autre Rune, elle prend sa place et les Runes entre les deux se décalent d'un cran. */
  function moveRune(runes, from, to) {
    const list = (runes || []).slice();
    if (!list[from] || from === to || to < 0 || to > list.length - 1) return list;
    if (!list[to]) { list[to] = list[from]; list[from] = null; return list; }
    list.splice(to, 0, list.splice(from, 1)[0]);
    return list;
  }
  /* Point d'entrée unique du combat. action = {type: 'basic'|'parry'|'skill'|'weapon'|'endTurn'} ou {type: 'reorder', order: [2, 0, 1, 3]} */
  /* v12.14 : prime « Combat propre ». Chaque action est relue : la moindre perte de PV (coup, coût payé soi-même) marque le combat ;
     une victoire sans aucune perte rapporte CLEAN Or. Les dégâts absorbés par le Bouclier ne comptent pas. */
  const BLEEDS = ['force', 'titan', 'recoil', 'scorch', 'curse', 'pacte'];
  function act(combat, action) {
    const out = play(combat, action);
    if (out.error || out.state === combat) return out;
    const s = out.state;
    if (out.events.some(e => (e.t === 'hurt' && e.loss > 0) || (BLEEDS.includes(e.t) && e.cost > 0))) s.bled = true;
    if (s.over === 'win' && !s.bled && !s.clean && !s.flat) { s.clean = true; s.goldEarned += CLEAN; out.events.push({t: 'gold', amount: CLEAN, clean: true}); }
    return out;
  }
  function play(combat, action) {
    const c = clone(combat), ev = [], can = available(c), type = action && action.type;
    const refuse = reason => ({state: combat, events: [], error: reason});
    if (c.over) return refuse('over');
    if (type === 'reorder' && combat.locked) return refuse('locked');
    if (type === 'reorder') {
      const order = action.order || [];
      if (order.length !== c.runes.length || [...order].sort().join() !== c.runes.map((_, k) => k).join()) return refuse('order');
      c.runes = order.map(i => c.runes[i] || null);
      return {state: c, events: [{t: 'reorder', order}]};
    }
    if (type === 'potion') {
      const id = c.potions[action.slot], def = POTIONS[id], p = c.player;
      if (!def) return refuse('empty');
      /* Potions à cible : rien n'est bu tant que la cible n'est pas bonne */
      if (def.mirror) { const a = c.hand[action.from], b = c.hand[action.to]; if (!a || !b || action.from === action.to || a.f === 'vide' || a.f === b.f || b.dead) return refuse('target'); }
      if (def.bind) { ensureDice(c); const d = c.edice[action.die]; if (!d || d.x || d.done) return refuse('target'); }
      c.potions[action.slot] = null;
      if (deckOf(c).brew) c.brew = (c.brew || 0) + 1;
      const out = {t: 'potion', id, ...(deckOf(c).brew ? {brew: c.brew} : {})}, list = eff(c), strong = Runes.count(list, 'catalyseur') ? POTION_BOOST : 1, still = Runes.count(list, 'alambic');
      if (def.heal) { out.heal = Math.min(p.maxHp - p.hp, Math.round(p.maxHp * def.heal * strong)); p.hp += out.heal; }
      if (def.ap) { out.ap = Math.round(def.ap * strong); c.ap += out.ap; c.rolls = (c.rolls || 0) + out.ap; c.rollsMax = Math.max(c.rollsMax || 0, c.rolls); }
      if (def.rage) c.rage = strong > 1 ? def.rage * strong : true;
      if (def.shield) { out.shield = Math.round(p.maxHp * def.shield * strong); p.shield += out.shield; }
      if (def.mirror) { const b = c.hand[action.to]; b.f = c.hand[action.from].f; delete b.was; out.from = action.from; out.to = action.to; out.face = b.f;
        if (c.cursed === action.to) { c.cursed = null; if (matOf(c, action.to) === 'lourd') b.lock = true; const d = (c.edice || []).find(x => x.k === 'malediction' && x.die === action.to); if (d) d.done = true; } }
      if (def.bind) { out.die = action.die; out.k = c.edice[action.die].k; bindDie(c, action.die); }
      c.potionsDrunk = (c.potionsDrunk || 0) + 1; c.stats.potions = (c.stats.potions || 0) + 1;
      if (still) { c.ap += still; c.rolls = (c.rolls || 0) + still; c.rollsMax = Math.max(c.rollsMax || 0, c.rolls); out.ap = (out.ap || 0) + still; out.alambic = true; }
      return {state: c, events: [out]};
    }
    /* Dés : verrouiller, relancer, puis lancer la barre (la volée joue les dés et termine le tour) */
    if (type === 'lock') {
      const h = c.hand[action.k];
      if (!h) return refuse('die');
      if (c.frozen === action.k || (c.pinned || []).includes(action.k)) return refuse('frozen');
      if (c.cursed === action.k) return refuse('cursed');
      if (h.dead) return refuse('dead');
      if (matOf(c, action.k) === 'lourd') return refuse('heavy');
      h.lock = !h.lock;
      return {state: c, events: [{t: 'lock', k: action.k, lock: h.lock}]};
    }
    if (type === 'reroll' || type === 'force') {
      const forced = type === 'force';
      if (forced ? c.rolls > 0 || (c.forced || 0) >= FORCE.max || c.player.hp <= forceCost(c) : !(c.rolls > 0)) return refuse(forced ? 'force' : 'rolls');
      const open = c.hand.map((h, k) => rollable(c, k));
      if (!open.some(Boolean)) return refuse('locked');
      /* Relance forcée : payée en PV, sans jamais descendre sous 1 PV */
      if (forced) { const cost = Math.min(c.player.hp - 1, forceCost(c)); c.player.hp -= cost; c.forced = (c.forced || 0) + 1; ev.push({t: 'force', cost, left: FORCE.max - c.forced}); wound(c, ev); }
      c.hand.forEach((h, k) => { if (open[k]) { violet(c, ev, k, h.s); const s = rollSide(c, k); h.s = s; h.f = c.dice[k][s]; if (matAt(c, k, s) === 'lourd') h.lock = true; } });
      if (!forced) c.rolls--;
      /* v12.15 Étincelle : une face Or ou Surcharge sortie pendant la Relance donne son effet tout de suite (Or gagné, Surcharge gardée pour le prochain Lancer de ce tour) */
      { const spark = Runes.sum(eff(c), 'etincelle');
        if (spark) c.hand.forEach((h, k) => { const d = open[k] && Dice.FACES[h.f]; if (!d || (d.kind !== 'O' && d.kind !== 'S')) return; const x = d.x * Dice.matX(matOf(c, k)) * spark;
          if (d.kind === 'O') { const amount = Math.max(1, Math.round(TUNE.dice.gold * x)); c.goldEarned += amount; ev.push({t: 'gold', amount, spark: true, die: k}); }
          else { c.spark = (c.spark || 0) + x; ev.push({t: 'spark', die: k, charge: x}); } }); }
      c.rolledTurn = true;
      /* Rune Épuration : la 1re Relance d'exactement 1 dé du combat rapporte de l'Or */
      if (!c.triDone && open.filter(Boolean).length === 1) { const gain = Runes.sum(eff(c), 'tri'); if (gain) { c.triDone = true; c.goldEarned += gain; ev.push({t: 'gold', amount: gain, refine: true}); } }
      /* Pyromancien de Cendre : chaque Relance brûle (jamais le dernier PV) */
      { const sc0 = foeDef(c).scorch || 0, burn = sc0 ? Math.max(0, Math.min(c.player.hp - 1, Math.round(c.player.maxHp * sc0))) : 0; if (burn) { c.player.hp -= burn; ev.push({t: 'scorch', cost: burn}); wound(c, ev); } }
      /* Sablier Éternel : chaque Relance faite en combat compte, pour toute la run */
      c.runes.forEach(r => { if (r && r.id === 'sablier_eternel' && !r.off) r.n = (r.n || 0) + 1; });
      /* Acharnement : chaque Relance utilisée dans le combat compte */
      c.rerollsUsed = (c.rerollsUsed || 0) + 1;
      /* Relancer le dé en flammes éteint la Brûlure */
      ev.push({t: 'roll', hand: c.hand.map(h => h.f), rolls: c.rolls, rolled: open, forced});
      if (c.burnt != null && open[c.burnt]) { const d = (c.edice || []).find(x => x.k === 'brulure' && x.die === c.burnt); if (d) d.done = true; ev.push({t: 'quench', die: c.burnt}); c.burnt = null; }
      return {state: c, events: ev};
    }
    if (type === 'volley') {
      if (!can.volley) return refuse('hand');
      playVolley(c, ev);
      if (!c.over && !extraThrow(c, ev)) endTurn(c, ev);
      return {state: c, events: ev};
    }
    /* 12.80.0 : posture du familier et cible des Soins, changées quand on veut pendant son tour */
    if (type === 'aim') { const k = action.k == null || action.k < 0 ? null : action.k; if (!c.adds || (k != null && !(c.adds[k] && c.adds[k].hp > 0))) return refuse('aim'); c.aim = k; return {state: c, events: [{t: 'aim', k}]}; }
    if (type === 'famPos') { if (!c.famMax || c.famHp <= 0 || !FAM.POS.includes(action.pos)) return refuse('fam'); c.famPos = action.pos; return {state: c, events: [{t: 'famPos', pos: c.famPos}]}; }
    if (type === 'healTo') { if (!c.famMax || !['me', 'fam'].includes(action.to)) return refuse('fam'); c.healTo = action.to; return {state: c, events: [{t: 'healTo', to: c.healTo}]}; }
    /* 12.77.0 : lancer la Compétence, quand on veut pendant son tour, jauge pleine (elle ne coûte ni dé ni Relance) */
    if (type === 'cast') {
      if (!can.cast) return refuse('charge');
      c.charge = Math.round((c.charge - TUNE.dice.skillAt) * 100) / 100; c.vol = null;
      ev.push({t: 'skill', cast: true}); playSkill(c, ev);
      return {state: c, events: ev};
    }
    if (type === 'endTurn') { endTurn(c, ev); return {state: c, events: ev}; }
    if (!COST[type]) return refuse('unknown');
    if (!can[type]) return refuse(c.frozen === type ? 'frozen' : type === 'weapon' && c.ap >= cost(c, 'weapon') ? 'cooldown' : 'ap');
    c.ap -= cost(c, type);
    ({basic: playBasic, parry: playParry, skill: playSkill, weapon: playWeapon})[type](c, ev);
    c.actionsThisTurn++; c.stats.maxActionsTurn = Math.max(c.stats.maxActionsTurn, c.actionsThisTurn);
    return {state: c, events: ev};
  }

  /* Conditions de déblocage permanent des 8 Runes verrouillées, lues dans les statistiques d'un combat et de la run */
  function unlocksFrom(run, c) {
    const out = [], s = c.stats, won = c.over === 'win';
    /* v12.5 : le Miroir n'est plus verrouillé ; le Carré ou la Quinte débloque la Réminiscence */
    if (s.maxActionsTurn >= 4) out.push('souvenir');
    if (s.maxAttacksTurn >= 5) out.push('tempete', 'resonance');
    if (won && s.endShield >= 60) out.push('contre', 'ardent');
    if (run.stats.perfectParries + s.perfectParries >= 3) out.push('citadelle');
    if (s.maxBleed >= 60) out.push('vampire');
    if (won && c.enemy.tier === 'boss' && s.otherDmg === 0 && s.bleedDmg > 0) out.push('faucheuse');
    if (s.maxHit >= 1000) out.push('titan');
    if ((s.maxCritsTurn || 0) >= 3) out.push('destin');
    if ((s.potions || 0) >= 2) out.push('catalyseur');
    if (won && c.turn <= 3) out.push('horloge', 'cambrioleur');
    if (won && c.player.hp < c.player.maxHp * .1) out.push('phenix');
    if (won && run.gold + c.goldEarned >= 300) out.push('couronne');
    if ((s.fullBlocks || 0) >= 3) out.push('forgeron');
    if (won && c.runes.filter(Boolean).length >= 6) out.push('ampli');
    return out;
  }

  /* Referme un combat dans la run. Défaite : seule la run s'arrête. Victoire : +30 % des PV max. */
  function finishCombat(run, combat) {
    if (!combat.over) throw new Error('combat-running');
    if (combat.bag) { combat = clone(combat); bagSave(combat); Object.assign(combat, {mats: combat.bmats, fmats: combat.bfmats, fseals: combat.bfseals}); }
    const next = clone(run), s = combat.stats;
    next.rng = combat.rng; next.runes = combat.runes.map(r => r ? {id: r.id, ...(r.plus ? {plus: true} : {}), ...(r.ed ? {ed: r.ed} : {}), ...(r.n ? {n: r.n} : {}), ...(r.on ? {on: true} : {}), ...(r.b ? {b: r.b} : {}), ...(r.et ? {et: true} : {})} : null);
    next.nextAp = 0;
    /* 12.80.0 : les PV du familier suivent la run ; debout après une victoire, il récupère comme le héros (HEAL_AFTER_WIN) */
    if (combat.famMax) next.famHp = combat.famHp > 0 ? Math.min(combat.famMax, combat.famHp + (combat.over === 'win' ? Math.round(combat.famMax * HEAL_AFTER_WIN) : 0)) : 0;
    next.gold = run.gold + combat.goldEarned; next.rerolled = false; if (combat.brew != null) next.brew = combat.brew; next.potions = belt(combat.potions || run.potions);
    /* Les Matériaux reviennent du combat : un Dé en Verre brisé a perdu le sien pour de bon */
    if (Array.isArray(combat.mats)) next.mats = combat.mats.map(m => Dice.MATS[m] ? m : null);
    if (Array.isArray(combat.fmats) && (run.fmats || combat.fmats.some(d => d.some(Boolean)))) next.fmats = Dice.grid(combat.fmats, Dice.MATS);
    /* v12.14 : Alchimie Noire peut poser un Sceau en plein combat */
    if (Array.isArray(combat.fseals) && (run.fseals || combat.fseals.some(d => d.some(Boolean)))) next.fseals = Dice.grid(combat.fseals, Dice.SEALS);
    /* Arcanes gagnés par les Sceaux Violets : rangés s'il reste une place */
    for (const id of combat.newArcana || []) { const kept = takeArcana(next, id); if (kept) next.arcana = kept.arcana; }
    next.earned = [...new Set([...run.earned, ...unlocksFrom(run, combat)])];
    next.stats.perfectParries += s.perfectParries;
    for (const key of ['maxHit', 'maxBleed', 'maxActionsTurn', 'maxAttacksTurn', 'maxLaunch']) next.stats[key] = Math.max(next.stats[key] || 0, s[key] || 0);
    if (combat.over === 'lose') { next.hp = 0; next.over = 'lose'; return next; }
    next.stats.wins++;
    /* v12.14 : fin de combat gagné. Œuf Runique : +1 cran de revente. Rune Pétillante : un combat de moins. Gros Michel et Cavendish : tirage de destruction.
       lost : ce que l'écran de victoire doit annoncer. Gros Michel détruit : Cavendish entre dans les tirages de la run (tokens). */
    { const v = MapGen.rng(next.rng), lost = [];
      next.runes = next.runes.map(r => {
        if (!r) return r;
        if (r.id === 'oeuf') return {...r, n: (r.n || 0) + 1};
        if (r.id === 'petillant') { const n = (r.n || 0) + 1; if (n >= Runes.FIZZ) { lost.push('petillant'); return null; } return {...r, n}; }
        if (Runes.PEEL[r.id] && v.next() < Runes.PEEL[r.id]) { lost.push(r.id); if (r.id === 'michel') next.tokens = [...new Set([...(next.tokens || []), 'cavendish'])]; return null; }
        return r; });
      if (lost.length) { next.runes = fitRunes(next, next.runes) || next.runes; next.lost = lost; } else delete next.lost;
      if (next.runes.some(r => r && Runes.PEEL[r.id]) || lost.some(id => Runes.PEEL[id])) next.rng = v.state; }
    const worn = Runes.effective(next.runes);
    next.interestCap = INTEREST.cap + Runes.sum(worn, 'banquier');
    next.interest = Math.round(Math.max(0, Math.min(next.interestCap, Math.floor(next.gold / INTEREST.per) * INTEREST.gain)) * (has(run, 'maudite') ? RELICS.maudite.gold : 1)); next.gold += next.interest;
    next.crown = worn.filter(r => r.id === 'couronne').reduce((a, r) => a + Runes.val(r, 'g'), 0); next.gold += next.crown;
    /* v12.15.1 : Banquier, de l'Or à chaque victoire */
    next.bank = worn.filter(r => r.id === 'banquier').reduce((a, r) => a + Runes.val(r, 'g'), 0); next.gold += next.bank;
    next.goldTotal = (run.goldTotal || 0) + combat.goldEarned + next.interest + next.crown + next.bank;
    next.hp = Math.min(run.player.maxHp, combat.player.hp + healOut(run, run.player.maxHp * ((has(run, 'bandage') ? RELICS.bandage.heal : HEAL_AFTER_WIN) + (run.player.runeHeal || 0))));
    return next;
  }

  /* Familles favorisées du Biome : 1 tirage sur 5 est pris dans ces familles, quand il y en a. Sans Biome spécial, aucun tirage en plus. */
  function favoured(run, r, options) {
    const fams = biome(run).loot, liked = fams.length ? options.filter(x => fams.includes(x.arch)) : [];
    return fams.length && r.next() < BIOME_LOOT && liked.length ? r.pick(liked) : r.pick(options);
  }
  /* Le pari : avant un combat normal, on peut l'esquiver contre un Présage. On renonce à l'Or, à la Rune et aux intérêts de ce combat. */
  const OMENS = {
    butin: {name: ['Butin doublé', 'Double loot'], desc: ['L’Or de ton prochain combat gagné est doublé.', 'The Gold of your next won fight is doubled.']},
    bon: {name: ['Bon du marchand', 'Merchant’s voucher'], free: 2, desc: ['2 relances gratuites dans ta prochaine Boutique.', '2 free rerolls in your next Shop.']},
    eclat: {name: ['Éclat runique', 'Runic shard'], desc: ['Les prochaines Runes gagnées en combat portent toutes une Édition.', 'The next Runes won in a fight all carry an Edition.']},
    souffle: {name: ['Souffle', 'Breather'], heal: .15, desc: ['Tu récupères 15 % de tes PV max tout de suite.', 'You recover 15% of your max HP right away.']}
  };
  function omenFor(run) {
    const r = MapGen.rng(run.rng), id = r.pick(Object.keys(OMENS).filter(k => k !== 'souffle' || !has(run, 'calice')));
    return {run: {...run, rng: r.state}, omen: id};
  }
  function dodge(run, id) {
    if (!OMENS[id]) return null;
    const next = {...run, dodges: (run.dodges || 0) + 1};
    if (id === 'butin') next.ambush = true;
    else if (id === 'bon') next.omenFree = (run.omenFree || 0) + OMENS.bon.free;
    else if (id === 'eclat') next.omenEd = true;
    else if (id === 'souffle') next.hp = Math.min(run.player.maxHp, run.hp + healOut(run, run.player.maxHp * OMENS.souffle.heal));
    return next;
  }
  /* v12.8 : la Négative est très rare. 2,5 % des Éditions tirées, soit environ 0,35 % des Runes vues en Boutique (14 % d'Éditions) et 0,2 % des Runes de récompense. */
  const ED_WEIGHTS = [['or', 57.5], ['prisme', 40], ['neg', 2.5]];
  /* more : l'Occultiste double le poids de l'édition Négative */
  const negMore = (weights, run) => deckOf(run).arcMore ? weights.map(([id, w]) => [id, id === 'neg' ? w * deckOf(run).arcMore : w]) : weights;
  const rollEdition = (r, chance, run) => r.next() < chance ? r.weighted(negMore(ED_WEIGHTS, run)) : null;
  /* Pose une Rune : dans l'emplacement demandé, sinon le premier libre, sinon au bout (une Négative apporte sa place). null si ça ne rentre pas. */
  function place(runes, rune, slot, extra = 0) {
    const list = runes.slice();
    if (slot == null) { const k = list.findIndex(x => !x); if (k >= 0) list[k] = rune; else list.push(rune); } else list[slot] = rune;
    return Runes.fit(list, extra);
  }
  /* Récompense d'une case : Or, et choix de Runes parmi celles que le joueur a débloquées (jamais une Rune déjà équipée) */
  /* v12.15.2 : Or des combats normaux 67 à 87 (55 à 75 avant) : compense les Épiques plus chères (simulation : Palier 1 de 47 à 57 %) */
  const REWARD = {combat: [67, 87], face: .18, elite: [['rare', 60], ['epic', 40]], guardian: [['rare', 30], ['epic', 70]]};
  /* Pose la face spéciale d'un butin sur un dé (comme un Booster de Faces, sans le prix) */
  function giftFace(run, face, die, side) {
    if (!Dice.FACES[face] || !Dice.FACES[face].special) return null;
    const dice = Dice.setFace(diceOf(run), die, side, face);
    return dice && forged({...run, dice});
  }
  function rollReward(run, type, unlocked = Runes.starters()) {
    const r = MapGen.rng(run.rng), owned = new Set(run.runes.filter(Boolean).map(x => x.id));
    const pool = Runes.CATALOG.filter(x => (unlocked.includes(x.id) || tokenOpen(run, x)) && tokenOk(run, x) && !owned.has(x.id) && x.rarity !== 'legendary');
    const draw = (rarities, taken) => {
      const options = pool.filter(x => rarities.includes(x.rarity) && !taken.includes(x.id));
      return options.length ? favoured(run, r, options).id : null;
    };
    const reward = {gold: 0, offer: [], alt: 0, rune: null, potion: null, relic: null, scroll: null, eds: {}, bossRelics: null, combos: null};
    const guardian = type === 'guardian';
    if (guardian) type = 'elite';
    if (type === 'combat') {
      /* v12.14 : un combat normal ne laisse plus de Rune. De l'Or, parfois une Potion ou une face spéciale à poser sur un dé (tirées plus bas). */
      reward.gold = r.int(REWARD.combat[0], REWARD.combat[1]);
    } else if (type === 'elite') {
      /* v12.14 : rareté améliorée. Élite : Épique 4 fois sur 10, Rare sinon. Gardien : Épique 7 fois sur 10. */
      const rarity = r.weighted(guardian ? REWARD.guardian : REWARD.elite);
      reward.gold = r.int(75, 100); reward.rune = draw([rarity], []) || draw(['rare', 'epic'], []) || draw(['common'], []);
      /* Aventurier : un 2e choix. Le butin devient une offre, sans Or à la place. */
      if (reward.rune && deckOf(run).picks) { reward.offer = [reward.rune]; for (let i = 0; i < deckOf(run).picks; i++) { const id = draw([r.weighted(guardian ? REWARD.guardian : REWARD.elite)], reward.offer) || draw(['rare', 'epic'], reward.offer); if (id) reward.offer.push(id); } reward.rune = null; }
    } else if (type === 'boss') reward.gold = 150;
    /* Butin en plus : 1 combat sur 3 laisse une potion, une Élite laisse une Relique */
    if (type === 'combat' && r.next() < .34) reward.potion = r.pick(Object.keys(POTIONS));
    /* Petit Booster de face : une face spéciale à poser sur un dé, jamais en même temps qu'une Potion */
    if (type === 'combat' && !reward.potion && r.next() < REWARD.face) reward.face = r.pick(Dice.COMMON);
    if (type === 'elite' && !guardian) { const left = SHOP_RELICS.filter(id => !has(run, id)); if (left.length) reward.relic = r.pick(left); }
    if (has(run, 'bourse')) reward.gold = Math.round(reward.gold * RELICS.bourse.gold);
    reward.gold = goldOf(run, reward.gold);
    /* Éditions spéciales et Parchemin : tirés en dernier, pour ne pas changer le reste du butin d'une même graine */
    for (const id of [...reward.offer, reward.rune].filter(Boolean)) { const ed = rollEdition(r, run.omenEd ? 1 : (type === 'elite' ? .2 : .08) * (biome(run).editions || 1), run); if (ed) reward.eds[id] = ed; }
    const shard = !!run.omenEd && [...reward.offer, reward.rune].some(Boolean);
    if (type === 'elite' && r.next() < .4) { const open = ACTIONS.filter(k => lvl(run, k) < MASTERY.max); if (open.length) reward.scroll = r.pick(open); }
    /* Le Gardien laisse le choix entre 3 Reliques de Boss */
    if (guardian) { const left = BOSS_RELICS.filter(id => !has(run, id)); reward.bossRelics = []; while (reward.bossRelics.length < 3 && left.length) reward.bossRelics.push(left.splice(Math.floor(r.next() * left.length), 1)[0]); }
    /* Une Élite laisse aussi un Sceau de Combinaison au choix parmi 3 (tiré en tout dernier) */
    if (type === 'elite' && !guardian) { const left = Dice.ORDER.filter(id => Dice.levelOf(run.combos, id) < Dice.LEVEL_MAX); reward.combos = []; while (reward.combos.length < 3 && left.length) reward.combos.push(left.splice(Math.floor(r.next() * left.length), 1)[0]); }
    /* v12.9 : Rune Légendaire, tirée en tout dernier. Elle remplace la Rune du butin d'une Élite (4 %) ou d'un Gardien (20 %). */
    if (type === 'elite' && (reward.rune || reward.offer.length)) { const legends = legendPool(run); if (legends.length && r.next() < (guardian ? SHOP.legend.guardian : SHOP.legend.elite)) { const id = r.pick(legends).id; if (reward.rune) { delete reward.eds[reward.rune]; reward.rune = id; } else { delete reward.eds[reward.offer[0]]; reward.offer[0] = id; } reward.legend = true; } }
    /* 12.78.0 : une Élite ou un Gardien laisse aussi un dé au choix parmi 3 (tirage à part : ne décale rien d'autre dans la Seed) */
    if (type === 'elite' && bagRun(run) && diceOf(run).length < Dice.BAG_MAX) { const dr = MapGen.rng((((run.rng | 0) ^ 0x6a09e667) + (run.floor || 0) * 977) | 0), left = Dice.TYPE_IDS.slice(); reward.dice = []; while (reward.dice.length < 3 && left.length) reward.dice.push(left.splice(Math.floor(dr.next() * left.length), 1)[0]); }
    return {run: {...run, rng: r.state, ...(shard ? {omenEd: false} : {})}, reward};
  }

  /* Place une Rune dans le premier emplacement libre. Renvoie null si la barre est pleine. */
  function addRune(run, id, plus = false, ed = null) {
    if (!Runes.get(id)) return null;
    const runes = place(run.runes, {id, ...(plus ? {plus: true} : {}), ...(ed ? {ed} : {})}, null, slotsOf(run));
    return runes && {...run, runes};
  }

  /* Range une potion dans le premier emplacement libre. null si la sacoche est pleine. */
  function addPotion(run, id) {
    const potions = belt(run.potions), slot = potions.indexOf(null);
    if (slot < 0 || !POTIONS[id]) return null;
    potions[slot] = id;
    return {...run, potions};
  }
  /* Ceinture pleine : la nouvelle potion prend la place d'une des 3 (l'ancienne est perdue) */
  function swapPotion(run, slot, id) {
    if (!POTIONS[id] || (slot | 0) !== slot || slot < 0 || slot >= POTION_SLOTS) return null;
    const potions = belt(run.potions);
    potions[slot] = id;
    return {...run, potions};
  }
  /* Ceinture pleine, potion gagnée en récompense : on peut la convertir en Or de run */
  const cashPotion = (run, id) => POTIONS[id] ? {...run, gold: run.gold + POTION_CASH} : null;
  /* Une Relique s'applique tout de suite. Cœur de pierre : les ennemis restent réglés sur tes PV d'origine, le bonus est donc un vrai gain. */
  function addRelic(run, id) {
    if (!RELICS[id] || has(run, id)) return null;
    let next = {...run, relics: [...(run.relics || []), id]};
    if (id === 'coeur' || id === 'coeurtitan') {
      const before = run.player.maxHp, maxHp = Math.round(before * (1 + RELICS[id].hp));
      next = {...next, player: {...run.player, scaleHp: run.player.scaleHp || before, maxHp}, hp: run.hp + (maxHp - before)};
    }
    if (id === 'sceau') {
      const before = run.player.maxHp, maxHp = Math.max(1, Math.round(before * (1 - RELICS.sceau.hp)));
      next = {...next, player: {...run.player, scaleHp: run.player.scaleHp || before, maxHp}, hp: Math.max(1, Math.min(run.hp, maxHp)), runes: Runes.fit(run.runes, 1) || run.runes};
    }
    return next;
  }
  /* Ce que fera chaque action, avec les vrais chiffres (avant les Runes) : sert aux boutons */
  function preview(c) {
    const p = c.player, s = SKILLS[p.classKey], w = WEAPONS[p.weapon];
    const b0 = p.baseDmg * (p.weak > 0 ? WEAK : 1) * (p.poison ? POISON : 1) * (has(c, 'pierre') ? RELICS.pierre.dmg : 1) * (p.runeDmg || 1) * climate(c), m = ML(c, 'skill');
    const shield = Math.round(Runes.evaluate(c.runes, {kind: 'shield', action: 'parry', base: p.parry * ML(c, 'parry') * (has(c, 'coeurtitan') ? RELICS.coeurtitan.parry : 1), scale: sc(c)}, disabledSlot(c)).total);
    return {
      dice: {sword: Math.round(b0 * ML(c, 'basic') * TUNE.dice.sword), shield: Math.round(shield * TUNE.dice.shield), poison: Math.max(1, Math.round(p.baseDmg * TUNE.dice.poison)), gold: TUNE.dice.gold, spikes: Math.max(1, Math.round(p.baseDmg * TUNE.dice.spikes)), steel: steelGain(c), grow: flat(c, Dice.FACES.croissance.grow), recoil: Math.max(1, Math.round(p.maxHp * Dice.FACES.berserk.recoil)), skillAt: TUNE.dice.skillAt, charge: c.charge || 0, weaponReady: c.turn >= c.weaponReadyTurn, weaponIn: Math.max(0, c.weaponReadyTurn - c.turn)},
      basic: {dmg: Math.round(b0 * ML(c, 'basic')), familiar: !!p.familiar, lv: lvl(c, 'basic') + 1},
      cost: {basic: cost(c, 'basic'), parry: cost(c, 'parry'), skill: cost(c, 'skill'), weapon: cost(c, 'weapon')}, noPerfect: has(c, 'roi'),
      parry: {shield, lv: lvl(c, 'parry') + 1, cure: !!p.poison, thaw: (!!biome(c).cold && !c.parriedOnce) || !!p.chill},
      skill: {dmg: Math.round(b0 * m * (s.opener && c.actionsThisTurn === 0 ? s.opener : s.mult)), hits: s.hits || 1, pierce: !!s.pierce, mark: s.mark || 0, heal: s.heal ? Math.round(p.maxHp * s.heal * m) : 0,
        shield: s.shield ? flat(c, s.shield * m, 's') : 0, bleed: s.bleed ? flat(c, s.bleed * m) : 0, ap: s.ap || 0, crit: s.crit || 0, opener: !!s.opener, lv: lvl(c, 'skill') + 1},
      weapon: {dmg: Math.round(b0 * ML(c, 'weapon') * (w.mult || WEAPON_MULT)), hits: w.hits || 1, crit: !!w.crit, pierce: !!w.pierce, bleed: w.bleed ? flat(c, w.bleed) : 0, ap: w.ap || 0, cooldown: cooldown(c), lv: lvl(c, 'weapon') + 1},
      familiar: p.familiar ? {kind: p.familiar, dmg: Math.round(p.baseDmg * FAMILIARS.damage * famMight(c)), heal: Math.round(p.maxHp * FAMILIARS.heal * famMight(c)), bite: Math.round(p.baseDmg * FAM.bite * famMight(c)), faceHeal: Math.max(1, Math.round(p.maxHp * FAM.heal)), charges: c.fam.charges, need: FAMILIAR_CHARGES, every: FAMILIAR_TURNS} : null
    };
  }

  /* ---------- Boutique de Runes ---------- */
  /* v12.4 « Rythme & Économie » : les prix suivent l'Or gagné par combat (35 à 55 Or), pour pouvoir acheter presque après chaque victoire.
     Articles de base (Rune commune, Booster de Faces, Trempe de Dé, Potion, Sceau de Combinaison) : 25 à 45 Or. Articles avancés (Rune rare ou épique, Relique, Scellé) : 55 à 80 Or.
     PRICES : part du prix de catalogue payée en Boutique, puis bornes basses et hautes. markup : 1, les étals d'après-combat ne coûtent plus plus cher. */
  const SHOP = {size: 3, edition: .14, scrolls: 2, booster: 32, rareFace: .3, combo: 28, temper: 28, reroll: 5, rerollStep: 2, sell: .5, seals: {or: 60, prisme: 70, neg: 80},
    /* v12.8 : le Scellé Négatif est rare (8 % des Scellés) et se paie aussi en PV max, pour toute la run */
    sealWeights: [['or', 50], ['prisme', 42], ['neg', 8]], negCost: .1,
    /* v12.9 : Sceau de face (30 Or), Trempe sur 2 faces, et chances de voir une Rune Légendaire : 1,5 % par étal, 4 % du butin d'une Élite, 20 % de celui d'un Gardien, 12 % à l'Autel de sang */
    faceSeal: 30, die: 45, dieStall: .34, again: 1.5, temperFaces: 2, legend: {shop: .015, elite: .04, guardian: .2, altar: .12}, purge: .06, debt: 110, markup: 1, weights: [['common', 45], ['rare', 43], ['epic', 12]],
    /* v12.15.1 : poids des Épiques selon le nombre d'Épiques débloquées (4 avec les 6 de départ, 12 quand les 24 sont ouvertes) */
    epicWeight: {from: 4, to: 12, start: 6, all: 24}};
  const epicW = n => { const E0 = SHOP.epicWeight; return Math.round((E0.from + (E0.to - E0.from) * Math.max(0, Math.min(1, (n - E0.start) / (E0.all - E0.start)))) * 100) / 100; };
  const shopWeights = unlocked => SHOP.weights.map(([k, w]) => [k, k === 'epic' ? epicW(Runes.CATALOG.filter(x => x.rarity === 'epic' && x.arch !== 'sac' && unlocked.includes(x.id)).length) : w]);
  const PRICES = {rune: {common: [.75, 25, 45], rare: [.68, 55, 70], epic: [.62, 78, 93], legendary: [.6, 100, 110]}, plus: 1.25, ed: .5, runeMax: 100, legendMax: 120, potion: [.6, 25, 45], relic: [.55, 55, 80], scroll: [40, 12]};
  const bound = (v, lo, hi) => Math.max(lo, Math.min(hi, Math.round(v)));
  /* Prix de base d'une Rune en Boutique (avant Palier et Reliques), Édition et version + comprises */
  function runeCost(rune) {
    const d = Runes.get(rune.id); if (!d) return 0;
    const [k, lo, hi] = PRICES.rune[d.rarity] || PRICES.rune.common, ed = Runes.EDITIONS[rune.ed];
    return Math.min(d.rarity === 'legendary' ? PRICES.legendMax : PRICES.runeMax, bound(d.price * k * (rune.plus ? PRICES.plus : 1), lo, hi) + (ed ? Math.round(ed.price * PRICES.ed) : 0));
  }
  const potionCost = id => bound(POTIONS[id].price * PRICES.potion[0], PRICES.potion[1], PRICES.potion[2]);
  const relicCost = id => bound(RELICS[id].price * PRICES.relic[0], PRICES.relic[1], PRICES.relic[2]);
  /* v12.3 : la Boutique s'ouvre après chaque combat gagné. Son étal dépend de l'ennemi battu : petit après un combat normal,
     plus fourni après une Élite (qui laisse déjà une Relique en butin), complet après un Gardien. dice : nombre d'articles de dés (Booster de Faces,
     Sceau de Combinaison, Trempe de Dé). SHOP.markup : les prix de ces étals sont 20 % plus hauts que ceux des anciennes salles Boutique.
     Réglé par simulation de runs entières (1 500 par profil) : Boss vaincu +2 points par rapport à la v12.2. */
  const STALL = {
    combat: {runes: 2, potions: 1, scrolls: 0, relic: false, seal: false, dice: 1, arcana: 1, charter: false},
    elite: {runes: 3, potions: 1, scrolls: 1, relic: false, seal: true, dice: 1, arcana: 2, charter: true},
    guardian: {runes: 3, potions: 2, scrolls: 2, relic: true, seal: true, dice: 3, arcana: 2, charter: true}
  };
  /* Les Runes Légendaires que la run n'a pas encore. Elles n'ont pas à être débloquées. */
  const legendPool = run => { const owned = new Set(run.runes.filter(Boolean).map(x => x.id)); return Runes.CATALOG.filter(x => x.rarity === 'legendary' && !owned.has(x.id)); };
  /* v12.14 : l'Œuf Runique vaut plus cher à chaque combat gagné */
  const sellValue = rune => Math.floor(runeCost(rune) * SHOP.sell) + (rune.id === 'oeuf' ? Runes.val(rune) * (rune.n || 0) : 0);
  /* Dette de Sang : crédit de Boutique. poor : le joueur ne peut pas payer ce prix. */
  const credit = run => (run.runes || []).reduce((a, r) => a + (r && r.id === 'credit' ? Runes.val(r) : 0), 0);
  const poor = (run, price) => price > 0 && run.gold - price < -credit(run);
  /* Runes à jeton (Cavendish) : hors des tirages tant que la run ne les a pas ouvertes */
  const tokenOpen = (run, x) => !!x.token && (run.tokens || []).includes(x.id);
  const tokenOk = (run, x) => (!x.token || (run.tokens || []).includes(x.id)) && (x.arch !== 'sac' || bagRun(run)); /* 12.78.0 : les Runes du sac ne sortent que dans une run à sac */
  const rerollCost = shop => shop.free > 0 ? 0 : Math.round((SHOP.reroll + SHOP.rerollStep * shop.rerolls) * (shop.rerollMult || 1) * (shop.charterReroll || 1));
  /* v12.15.3 : avoid = Runes déjà vues dans cette Boutique (relances). On tire d'abord parmi les jamais vues, puis parmi celles absentes de l'étal
     qu'on vient de relancer, et seulement en dernier recours une Rune déjà vue. Même nombre de tirages : les Seeds ne bougent pas avant la 1re relance. */
  const fresh = (list, avoid, last) => { if (!avoid) return list; const a = list.filter(x => !avoid.has(x.id)); if (a.length) return a; const b = last ? list.filter(x => !last.has(x.id)) : []; return b.length ? b : list; };
  function stock(run, unlocked, r, size = SHOP.size, markup = 1, avoid = null, last = null) {
    const owned = new Set(run.runes.filter(Boolean).map(x => x.id)), pool = Runes.CATALOG.filter(x => (unlocked.includes(x.id) || tokenOpen(run, x)) && tokenOk(run, x) && !owned.has(x.id) && x.rarity !== 'legendary'), items = [];
    /* Chartes : un article de plus (Étal), raretés plus généreuses (Flair) */
    const count = size + (chartered(run, 'etal') ? CHARTERS.etal.size : 0), weights = chartered(run, 'flair') ? CHARTERS.flair.weights : shopWeights(unlocked);
    for (let i = 0; i < count; i++) {
      const rarity = r.weighted(weights), free = pool.filter(x => !items.some(it => it.id === x.id));
      const options = fresh(free.filter(x => x.rarity === rarity), avoid, last), rest = fresh(free, avoid, last);
      const pick = options.length ? favoured(run, r, options) : rest.length ? r.pick(rest) : null;
      if (pick) items.push({id: pick.id, price: priceOf(run, runeCost({id: pick.id}) * markup), sold: false});
    }
    /* Palier 8 : Runes Éternelles, sur un tirage à part */
    { const share = mods(run).eternal; if (share) { const v = MapGen.rng(((run.rng | 0) ^ 0x7f4a7c15) + (run.floor || 0) * 613); for (const it of items) if (v.next() < share) it.et = true; } }
    for (const it of items) { const ed = rollEdition(r, SHOP.edition * (biome(run).editions || 1), run); if (ed) { it.ed = ed; it.price = priceOf(run, runeCost({id: it.id, ed}) * markup); } }
    /* Tirage exceptionnel, en tout dernier : une Rune Légendaire prend la place du dernier article */
    const legends = legendPool(run);
    if (items.length && legends.length && r.next() < SHOP.legend.shop) { const id = r.pick(legends).id; items[items.length - 1] = {id, price: priceOf(run, runeCost({id}) * markup), sold: false}; }
    return items;
  }
  /* Dépenser 110 Or (SHOP.debt) ou plus dans une seule boutique débloque la Rune Dette d'Or */
  /* Après chaque achat ou relance : déblocage de Dette d'Or, et +1 au compteur de Client Fidèle */
  const debtCheck = (run, shop) => {
    const next = shop.spent >= SHOP.debt && !run.earned.includes('dette') ? {...run, earned: [...run.earned, 'dette']} : run;
    return next.runes.some(r => r && r.id === 'client') ? {...next, runes: next.runes.map(r => r && r.id === 'client' ? {...r, n: Math.min(Runes.CLIENT_CAP, (r.n || 0) + grow(next))} : r)} : next;
  };
  /* En quittant la Boutique : la Couronne d'Or grandit si tu as dépensé moins de 50 Or */
  const CROWN_SPEND = 50;
  function leaveShop(run, shop) {
    let next = run, crown = false, copies = [];
    if (shop && shop.spent < CROWN_SPEND && run.runes.some(r => r && r.id === 'couronne')) { next = {...next, runes: next.runes.map(r => r && r.id === 'couronne' ? {...r, n: (r.n || 0) + grow(run)} : r)}; crown = true; }
    /* v12.9 : L'Architecte. Une copie Négative d'un Arcane possédé (2 en version +) ; sans Arcane, une copie d'une Potion dans une place libre. */
    const count = Runes.sum(next.runes.filter(Boolean).map((r, slot) => ({...r, slot})), 'architecte');
    if (count > 0) {
      const r = MapGen.rng(next.rng);
      for (let n = 0; n < count; n++) {
        const held = [...arcanaOf(next).filter(Boolean), ...(next.arcanaNeg || []).filter(x => ARCANA[x])], potions = belt(next.potions).filter(Boolean);
        if (held.length) { const id = r.pick(held); next = takeArcana(next, id, true); copies.push({arcana: id}); }
        else if (potions.length) { const id = r.pick(potions), up = addPotion(next, id); if (up) { next = up; copies.push({potion: id}); } }
      }
      next = {...next, rng: r.state};
    }
    return {run: next, crown, copies};
  }
  /* v12.8 : Arcanes et Charte de l'étal. Tirés en dernier, pour ne pas décaler les tirages des autres articles d'une même Seed. */
  function extras(run, r, arcana, charter, markup = 1, dieSure = false) {
    const ids = ARCANA_COMMON, picked = [];
    while (picked.length < arcana && picked.length < ids.length) picked.push(r.pick(ids.filter(x => !picked.includes(x))));
    const left = Object.keys(CHARTERS).filter(id => !chartered(run, id)), ch = charter && left.length ? r.pick(left) : null;
    const sealId = charter ? r.pick(Object.keys(Dice.SEALS)) : null;
    /* Reflet : tirage à part, pour ne décaler aucun autre tirage de la Seed */
    if (picked.length && MapGen.rng(((run.rng | 0) ^ 0x2f6e2b15) + (run.floor || 0) * 131).next() < (charter ? REFLET.big : REFLET.small) * (run.infinite ? REFLET.endless : 1)) picked[picked.length - 1] = 'reflet';
    return {arcana: picked.map(id => ({id, price: priceOf(run, ARCANA[id].cost * markup), sold: false})), charter: ch ? {id: ch, price: priceOf(run, CHARTERS[ch].cost * markup), sold: false} : null,
      fseal: sealId ? {id: sealId, price: priceOf(run, SHOP.faceSeal * markup * (deckOf(run).craft || 1)), sold: false} : null,
      /* 12.78.0 : un dé à vendre (toujours dans une Boutique, 1 étal sur 3), tirage à part */
      die: (() => { if (!bagRun(run) || diceOf(run).length >= Dice.BAG_MAX) return null; const dr = MapGen.rng((((run.rng | 0) ^ 0x3c2b1a09) + (run.floor || 0) * 613) | 0); if (!dieSure && dr.next() >= SHOP.dieStall) return null; return {id: dr.pick(Dice.TYPE_IDS), price: priceOf(run, SHOP.die * markup), sold: false}; })(),
      charterReroll: chartered(run, 'relance') ? CHARTERS.relance.reroll : 1};
  }
  /* Acheter la Charte de l'étal : elle vaut tout de suite pour cette Boutique (prochaine relance) et pour toutes les suivantes */
  function shopBuyCharter(run, shop) {
    const item = shop.charter;
    if (!item || item.sold || !CHARTERS[item.id] || chartered(run, item.id)) return {error: 'sold'};
    if (poor(run, item.price)) return {error: 'gold'};
    const next = {...shop, charter: {...item, sold: true}, spent: shop.spent + item.price, charterReroll: item.id === 'relance' ? CHARTERS.relance.reroll : shop.charterReroll || 1};
    return {run: debtCheck({...run, charters: [...(run.charters || []), item.id], gold: run.gold - item.price}, next), shop: next};
  }
  /* v12.9 : faces. Une face = {die, side}. */
  const diceOf = run => Dice.valid(run.dice) ? run.dice : Dice.forDeck(run.deck);
  const isFace = (t, run) => !!t && (t.die | 0) === t.die && t.die >= 0 && t.die < (run ? diceOf(run).length : Dice.DICE) && (t.side | 0) === t.side && t.side >= 0 && t.side < Dice.SIDES;
  /* 12.78.0 : le sac change pendant la run. run.kinds (type de chaque dé) marque une run à sac. addDie : un dé de plus (BAG_MAX au plus). removeDie : un de moins (jamais sous BAG_MIN), avec ses Matériaux et ses Sceaux. */
  const kindsOf = run => diceOf(run).map((_, k) => Dice.TYPES[(run.kinds || [])[k]] ? run.kinds[k] : 'classique');
  const bagRun = run => Array.isArray(run.kinds);
  const bagParts = run => { const dice = diceOf(run), n = dice.length; return {dice: dice.map(d => d.slice()), kinds: kindsOf(run), mats: Array.from({length: n}, (_, k) => Dice.MATS[(run.mats || [])[k]] ? run.mats[k] : null), fmats: Dice.grid(run.fmats, Dice.MATS, n), fseals: Dice.grid(run.fseals, Dice.SEALS, n)}; };
  function addDie(run, type) {
    const T = Dice.TYPES[type]; if (!T || !T.faces || !bagRun(run)) return null;
    const p = bagParts(run); if (p.dice.length >= Dice.BAG_MAX) return null;
    const blank = () => Array(Dice.SIDES).fill(null);
    return {...run, dice: [...p.dice, T.faces.slice()], kinds: [...p.kinds, type], mats: [...p.mats, null], fmats: [...p.fmats, blank()], fseals: [...p.fseals, blank()]};
  }
  function removeDie(run, die) {
    if (!bagRun(run)) return null;
    const p = bagParts(run); if (p.dice.length <= Dice.BAG_MIN || (die | 0) !== die || die < 0 || die >= p.dice.length) return null;
    const cut = a => a.filter((_, k) => k !== die);
    return {...run, dice: cut(p.dice), kinds: cut(p.kinds), mats: cut(p.mats), fmats: cut(p.fmats), fseals: cut(p.fseals)};
  }
  /* 12.79.0 : changer l'ordre du sac (hors combat). En combat les dés pigés sont rangés dans cet ordre : le dé n° 1 du sac est toujours le plus à gauche quand il sort (Aimant, Écho des Extrêmes). */
  function moveDie(run, from, to) {
    if (!bagRun(run)) return null;
    const p = bagParts(run), n = p.dice.length; if ((from | 0) !== from || (to | 0) !== to || from < 0 || to < 0 || from >= n || to >= n || from === to) return null;
    const mv = a => { const out = a.slice(), [x] = out.splice(from, 1); out.splice(to, 0, x); return out; };
    return {...run, dice: mv(p.dice), kinds: mv(p.kinds), mats: mv(p.mats), fmats: mv(p.fmats), fseals: mv(p.fseals)};
  }
  /* Dé vendu en Boutique */
  function shopBuyDie(run, shop) {
    const item = shop.die;
    if (!item || item.sold || !Dice.TYPES[item.id]) return {error: 'sold'};
    if (poor(run, item.price)) return {error: 'gold'};
    const up = addDie(run, item.id);
    if (!up) return {error: 'full'};
    const after = {...shop, die: {...item, sold: true}, spent: shop.spent + item.price};
    return {run: debtCheck({...up, gold: run.gold - item.price}, after), shop: after};
  }
  /* Pose un Matériau (ou null pour l'enlever) sur une face */
  function setFaceMat(run, die, side, mat) {
    if (!isFace({die, side}, run) || (mat != null && !Dice.MATS[mat])) return null;
    const fmats = Dice.grid(run.fmats, Dice.MATS, diceOf(run).length);
    if (fmats[die][side] === (mat || null)) return null;
    fmats[die][side] = mat || null;
    return mat ? bump({...run, fmats}, 'sculpteur') : {...run, fmats};
  }
  /* Pose un Sceau sur une face. Il remplace celui qu'elle avait. */
  function setFaceSeal(run, die, side, seal) {
    if (!isFace({die, side}, run) || !Dice.SEALS[seal]) return null;
    const fseals = Dice.grid(run.fseals, Dice.SEALS, diceOf(run).length);
    if (fseals[die][side] === seal) return null;
    fseals[die][side] = seal;
    return bump({...run, fseals}, 'sculpteur');
  }
  /* Une face de dé vient d'être transformée (Booster de Faces, Arcane de la Mue) : Forgeron d'Âmes grandit */
  /* v12.14 : bump = +1 au compteur d'une Rune de la run. Sculpteur grandit à chaque face transformée, trempée ou scellée ; Grimoire Vivant à chaque Arcane utilisé. */
  const bump = (run, id, by = 1) => run.runes.some(r => r && r.id === id) ? {...run, runes: run.runes.map(r => r && r.id === id ? {...r, n: (r.n || 0) + by} : r)} : run;
  const forged = run => bump(bump(run, 'ames'), 'sculpteur');
  /* L'effet d'un Arcane. target = {die, side} pour ceux qui visent une face. Renvoie {run, what} ou {error}. */
  function applyArcana(run, id, target) {
    const def = ARCANA[id];
    if (!def) return {error: 'sold'};
    if (def.face && !isFace(target, run)) return {error: 'slot'};
    const r = MapGen.rng(run.rng);
    let next = run, what = null;
    if (id === 'forge') { const now = Dice.grid(run.fmats, Dice.MATS, diceOf(run).length)[target.die][target.side], mat = r.pick(Object.keys(Dice.MATS).filter(m => m !== now)), up = setFaceMat(next, target.die, target.side, mat); if (!up) return {error: 'slot'}; next = up; what = {mat, die: target.die, side: target.side}; }
    else if (id === 'mue') {
      const dice = diceOf(run), from = dice[target.die][target.side], face = r.pick(Dice.COMMON.filter(f => f !== from)), changed = Dice.setFace(dice, target.die, target.side, face);
      if (!changed) return {error: 'slot'};
      next = forged({...next, dice: changed}); what = {die: target.die, side: target.side, from, face};
    }
    else if (id === 'cachet') { const now = Dice.grid(run.fseals, Dice.SEALS, diceOf(run).length)[target.die][target.side], seal = r.pick(Object.keys(Dice.SEALS).filter(x => x !== now)), up = setFaceSeal(next, target.die, target.side, seal); if (!up) return {error: 'slot'}; next = up; what = {seal, die: target.die, side: target.side}; }
    else if (id === 'etoile') { const open = Dice.ORDER.filter(x => Dice.levelOf(run.combos, x) < Dice.LEVEL_MAX); if (!open.length) return {error: 'max'}; const combo = r.pick(open), up = addCombo(next, combo); if (!up) return {error: 'max'}; next = up; what = {combo, level: Dice.levelOf(up.combos, combo)}; }
    else if (id === 'fortune') { const gain = Math.max(0, Math.min(def.cap, next.gold)); next = {...next, gold: next.gold + gain}; what = {gold: gain}; }
    else if (id === 'reflet') {
      const held = next.runes.filter(Boolean); if (!held.length) return {error: 'empty'};
      const from = r.pick(held), free = next.runes.some(x => !x), copy = {...from};
      if (free) { if (copy.ed === 'neg') delete copy.ed; } else copy.ed = 'neg';
      const runes = place(next.runes, copy, null, slotsOf(next)); if (!runes) return {error: 'full'};
      next = {...next, runes}; what = {copy: from.id, neg: !free};
    }
    return {run: bump({...next, rng: r.state}, 'grimoire'), what};
  }
  /* Acheter un Arcane. Sans opts.use : il va dans un emplacement libre (erreur 'full' s'il n'y en a pas). Avec opts.use : il sert tout de suite,
     sur opts.target s'il vise une face. */
  function shopBuyArcana(run, shop, index, opts = {}) {
    const item = (shop.arcana || [])[index], def = item && ARCANA[item.id];
    if (!item || item.sold || !def) return {error: 'sold'};
    if (poor(run, item.price)) return {error: 'gold'};
    const paid = {...run, gold: run.gold - item.price}, after = {...shop, arcana: shop.arcana.map((it, k) => k === index ? restock(run, it, ARCANA_COMMON[(ARCANA_COMMON.indexOf(it.id) + 1 + ARCANA_COMMON.length) % ARCANA_COMMON.length]) : it), spent: shop.spent + item.price};
    if (!opts.use) { const kept = takeArcana(paid, item.id); if (!kept) return {error: 'full'}; return {run: debtCheck(kept, after), shop: after, kept: true}; }
    const out = applyArcana(paid, item.id, opts.target);
    if (out.error) return out;
    return {run: debtCheck(out.run, after), shop: after, what: out.what};
  }
  /* Utiliser un Arcane rangé. where = {slot: n} (emplacement) ou {neg: n} (copie Négative). */
  function useArcana(run, where, target) {
    const neg = where && where.neg != null, list = neg ? (run.arcanaNeg || []).filter(x => ARCANA[x]) : arcanaOf(run), k = neg ? where.neg : where && where.slot, id = list[k];
    if (!ARCANA[id]) return {error: 'empty'};
    const out = applyArcana(run, id, target);
    if (out.error) return out;
    const rest = list.slice(); if (neg) rest.splice(k, 1); else rest[k] = null;
    return {run: {...out.run, ...(neg ? {arcanaNeg: rest} : {arcana: rest})}, what: out.what, id};
  }
  /* v12.13 : en Mode Infini, une Trempe, un Sceau de face ou un Arcane acheté revient aussitôt sur l'étal, 50 % plus cher (again = nombre de rachats) */
  const restock = (run, item, nextId) => run.infinite ? {...item, ...(nextId ? {id: nextId} : {}), price: Math.round(item.price * SHOP.again), again: (item.again || 0) + 1, sold: false} : {...item, sold: true};
  /* Sceau de face vendu en Boutique : sur la face de ton choix */
  function shopBuyFaceSeal(run, shop, target) {
    const item = shop.fseal;
    if (!item || item.sold || !Dice.SEALS[item.id]) return {error: 'sold'};
    if (poor(run, item.price)) return {error: 'gold'};
    if (!isFace(target, run)) return {error: 'slot'};
    const up = setFaceSeal(run, target.die, target.side, item.id);
    if (!up) return {error: 'slot'};
    const sealIds = Object.keys(Dice.SEALS), after = {...shop, fseal: restock(run, item, sealIds[(sealIds.indexOf(item.id) + 1) % sealIds.length]), spent: shop.spent + item.price};
    return {run: debtCheck({...up, gold: run.gold - item.price}, after), shop: after};
  }
  /* Étal d'après-combat : moins d'articles qu'une ancienne salle Boutique, mais à chaque victoire */
  /* v12.15 : faces rares (Caméléon, Miroir, Sanglante). Tirées en dernier pour ne pas décaler le reste de l'étal : SHOP.rareFace de chances
     qu'une d'elles prenne la dernière place du Booster de Faces. */
  function rareFace(r, booster) {
    if (!booster || !booster.faces.length || r.next() >= SHOP.rareFace) return;
    booster.faces[booster.faces.length - 1] = r.pick(Dice.RARE);
  }
  function openStall(run, unlocked, kind) {
    const S0 = STALL[kind], M = SHOP.markup, r = MapGen.rng(run.rng), items = stock(run, unlocked, r, S0.runes, M);
    const ids = Object.keys(POTIONS), potions = [];
    while (potions.length < S0.potions) { const id = r.pick(ids.filter(x => !potions.includes(x))); potions.push(id); }
    const left = SHOP_RELICS.filter(id => !has(run, id)), relicId = S0.relic && left.length ? r.pick(left) : null;
    const open = ACTIONS.filter(k => lvl(run, k) < MASTERY.max), scrolls = [];
    while (scrolls.length < S0.scrolls + (S0.scrolls ? biome(run).scrolls || 0 : 0) && open.length) { const k = r.pick(open); open.splice(open.indexOf(k), 1); scrolls.push({id: k, price: priceOf(run, scrollCost(run, k) * M), sold: false}); }
    const sealEd = S0.seal ? r.weighted(negMore(SHOP.sealWeights, run)) : null;
    const draw3 = (list, n = 3) => { const rest = list.slice(), out = []; while (out.length < n && rest.length) out.push(rest.splice(Math.floor(r.next() * rest.length), 1)[0]); return out; };
    /* Articles de dés : tirés parmi les trois, sans doublon */
    /* dice peut être une fraction : 0,5 = un article de dés une fois sur deux */
    const nDice = Math.floor(S0.dice) + (S0.dice % 1 && r.next() < S0.dice % 1 ? 1 : 0), kinds = ['booster', 'combo', 'temper'], on = []; while (on.length < nDice) on.push(kinds.splice(Math.floor(r.next() * kinds.length), 1)[0]);
    const booster = on.includes('booster') ? {price: priceOf(run, SHOP.booster * M), faces: draw3(Dice.COMMON, 3 + (deckOf(run).picks || 0)), sold: false} : null;
    const comboOffer = on.includes('combo') ? draw3(Dice.ORDER.filter(id => Dice.levelOf(run.combos, id) < Dice.LEVEL_MAX)) : [], combo = comboOffer.length ? {price: priceOf(run, SHOP.combo * M), offer: comboOffer, sold: false} : null;
    const craft = deckOf(run).craft || 1;
    let temper = on.includes('temper') ? {price: priceOf(run, SHOP.temper * M * craft), offer: Object.keys(Dice.MATS), sold: false} : null;
    const more = extras(run, r, S0.arcana + (deckOf(run).arcMore ? 1 : 0), S0.charter, M);
    /* v12.13 Mode Infini : l'étal a toujours une Trempe, un Sceau de face et un Arcane, et ils se rachètent (prix ×1,5 à chaque achat) : un débouché pour l'Or accumulé */
    if (run.infinite) {
      if (!temper) temper = {price: priceOf(run, SHOP.temper * M * craft), offer: Object.keys(Dice.MATS), sold: false};
      if (!more.fseal) more.fseal = {id: r.pick(Object.keys(Dice.SEALS)), price: priceOf(run, SHOP.faceSeal * M * craft), sold: false};
      if (!more.arcana.length) { const id = r.pick(ARCANA_COMMON); more.arcana = [{id, price: priceOf(run, ARCANA[id].cost * M), sold: false}]; }
    }
    rareFace(r, booster);
    return {run: {...run, rng: r.state, omenFree: 0}, shop: {...more, stall: kind, items, scrolls, booster, combo, temper, potions: potions.map(id => ({id, price: priceOf(run, potionCost(id) * M), sold: false})),
      relic: relicId ? {id: relicId, price: priceOf(run, relicCost(relicId) * M), sold: false} : null, rerolls: 0, spent: 0, free: (has(run, 'jeton') ? 1 : 0) + (deckOf(run).reroll || 0) + (run.omenFree || 0), rerollMult: mods(run).reroll,
      seal: sealEd ? {ed: sealEd, price: priceOf(run, SHOP.seals[sealEd] * M), sold: false} : null}};
  }
  /* kind : 'combat', 'elite' ou 'guardian' pour l'étal d'après-combat. Sans kind : l'ancienne Boutique complète (Colporteur, anciennes sauvegardes). */
  function openShop(run, unlocked = Runes.starters(), kind = null) {
    if (STALL[kind]) return openStall(run, unlocked, kind);
    const r = MapGen.rng(run.rng), items = stock(run, unlocked, r);
    const ids = Object.keys(POTIONS), first = r.pick(ids), second = r.pick(ids.filter(id => id !== first));
    const left = SHOP_RELICS.filter(id => !has(run, id)), relicId = left.length ? r.pick(left) : null;
    const open = ACTIONS.filter(k => lvl(run, k) < MASTERY.max), scrolls = [];
    while (scrolls.length < SHOP.scrolls + (biome(run).scrolls || 0) && open.length) { const k = r.pick(open); open.splice(open.indexOf(k), 1); scrolls.push({id: k, price: priceOf(run, scrollCost(run, k)), sold: false}); }
    const sealEd = r.weighted(negMore(SHOP.sealWeights, run));
    /* Booster de Faces et Sceau de Combinaison : tirés en dernier */
    const draw3 = (list, n = 3) => { const left = list.slice(), out = []; while (out.length < n && left.length) out.push(left.splice(Math.floor(r.next() * left.length), 1)[0]); return out; };
    const booster = {price: priceOf(run, SHOP.booster), faces: draw3(Dice.COMMON, 3 + (deckOf(run).picks || 0)), sold: false};
    const comboOffer = draw3(Dice.ORDER.filter(id => Dice.levelOf(run.combos, id) < Dice.LEVEL_MAX)), combo = comboOffer.length ? {price: priceOf(run, SHOP.combo), offer: comboOffer, sold: false} : null;
    /* Trempe de Dé : les 3 Matériaux, sans tirage */
    const temper = {price: priceOf(run, SHOP.temper * (deckOf(run).craft || 1)), offer: Object.keys(Dice.MATS), sold: false};
    const more = extras(run, r, 0, false, 1, true);
    rareFace(r, booster);
    return {run: {...run, rng: r.state, omenFree: 0}, shop: {...more, items, scrolls, booster, combo, temper, potions: [first, second].map(id => ({id, price: priceOf(run, potionCost(id)), sold: false})),
      relic: relicId ? {id: relicId, price: priceOf(run, relicCost(relicId)), sold: false} : null, rerolls: 0, spent: 0, free: (has(run, 'jeton') ? 1 : 0) + (deckOf(run).reroll || 0) + (run.omenFree || 0), rerollMult: mods(run).reroll,
      seal: {ed: sealEd, price: priceOf(run, SHOP.seals[sealEd]), sold: false}}};
  }
  function shopReroll(run, shop, unlocked = Runes.starters()) {
    const cost = rerollCost(shop);
    if (poor(run, cost)) return {error: 'gold'};
    const last = new Set(shop.items.map(it => it.id)), seen = new Set([...(shop.seen || []), ...last]);
    const r = MapGen.rng(run.rng), items = stock(run, unlocked, r, STALL[shop.stall] ? STALL[shop.stall].runes : SHOP.size, STALL[shop.stall] ? SHOP.markup : 1, seen, last);
    const next = {...shop, items, seen: [...seen, ...items.map(it => it.id)].filter((id, k, all) => all.indexOf(id) === k).slice(-40), rerolls: shop.rerolls + (shop.free > 0 ? 0 : 1), free: Math.max(0, (shop.free || 0) - 1), spent: shop.spent + cost};
    /* v12.5 : Dette d'Or grandit à chaque relance de Boutique */
    const runes = run.runes.map(x => x && x.id === 'dette' ? {...x, n: (x.n || 0) + grow(run)} : x);
    return {run: debtCheck({...run, runes, rng: r.state, gold: run.gold - cost, rerolled: true}, next), shop: next};
  }
  /* slot absent : premier emplacement libre. slot occupé : la Rune remplacée est revendue à 50 %. */
  function shopBuy(run, shop, index, slot) {
    const item = shop.items[index];
    if (!item || item.sold) return {error: 'sold'};
    if (poor(run, item.price)) return {error: 'gold'};
    const fresh = {id: item.id, ...(item.ed ? {ed: item.ed} : {}), ...(item.et ? {et: true} : {})}, old = slot == null ? null : run.runes[slot];
    if (old && old.et) return {error: 'eternal'};
    if (slot != null && (slot < 0 || slot >= run.runes.length)) return {error: 'full'};
    const runes = place(run.runes, fresh, slot, slotsOf(run));
    /* Barre pleine : il faut choisir une Rune à remplacer. Remplacer une Négative qui porte une Rune en trop est refusé. */
    if (!runes) return {error: slot == null ? 'full' : 'slots'};
    const next = {...shop, items: shop.items.map((it, k) => k === index ? {...it, sold: true} : it), spent: shop.spent + item.price};
    return {run: debtCheck({...run, runes, gold: run.gold - item.price + (old ? sellValue(old) : 0)}, next), shop: next};
  }
  /* slot : ceinture pleine, la potion achetée remplace celle de cet emplacement */
  function shopBuyPotion(run, shop, index, slot) {
    const item = (shop.potions || [])[index];
    if (!item || item.sold) return {error: 'sold'};
    if (poor(run, item.price)) return {error: 'gold'};
    const withPotion = addPotion(run, item.id) || (slot == null ? null : swapPotion(run, slot, item.id));
    if (!withPotion) return {error: slot == null ? 'full' : 'slot'};
    const next = {...shop, potions: shop.potions.map((it, k) => k === index ? {...it, sold: true} : it), spent: shop.spent + item.price};
    return {run: debtCheck({...withPotion, gold: run.gold - item.price}, next), shop: next};
  }
  function shopBuyScroll(run, shop, index) {
    const item = (shop.scrolls || [])[index];
    if (!item || item.sold) return {error: 'sold'};
    if (poor(run, item.price)) return {error: 'gold'};
    const up = addScroll(run, item.id);
    if (!up) return {error: 'max'};
    const next = {...shop, scrolls: shop.scrolls.map((it, k) => k === index ? {...it, sold: true} : it), spent: shop.spent + item.price};
    return {run: debtCheck({...up, gold: run.gold - item.price}, next), shop: next};
  }
  /* Booster de Faces : on choisit 1 face parmi 3, puis le dé et la face à remplacer */
  function shopBuyBooster(run, shop, pick, die, side) {
    const item = shop.booster, face = item && item.faces[pick];
    if (!item || item.sold) return {error: 'sold'};
    if (!face) return {error: 'pick'};
    if (poor(run, item.price)) return {error: 'gold'};
    const dice = Dice.setFace(Dice.valid(run.dice) ? run.dice : Dice.forDeck(run.deck), die, side, face);
    if (!dice) return {error: 'slot'};
    const next = {...shop, booster: {...item, sold: true}, spent: shop.spent + item.price};
    return {run: debtCheck(forged({...run, dice, gold: run.gold - item.price}), next), shop: next};
  }
  /* Trempe de Dé : pose un Matériau sur un des 5 dés, pour toute la run. Il remplace celui que le dé avait déjà. */
  function setMat(run, die, mat) {
    if (!Dice.MATS[mat] || !(die >= 0 && die < Dice.DICE) || (die | 0) !== die) return null;
    const mats = Array.from({length: Dice.DICE}, (_, k) => Dice.MATS[(run.mats || [])[k]] ? run.mats[k] : null);
    if (mats[die] === mat) return null;
    mats[die] = mat;
    return {...run, mats};
  }
  function shopBuyTemper(run, shop, pick, die) {
    const item = shop.temper, mat = item && item.offer[pick];
    if (!item || item.sold) return {error: 'sold'};
    if (!mat) return {error: 'pick'};
    if (poor(run, item.price)) return {error: 'gold'};
    /* v12.9 : die = liste de faces [{die, side}, …] (2 au plus, SHOP.temperFaces). Un simple numéro de dé reste accepté : le dé entier, comme avant. */
    let next = null;
    if (Array.isArray(die)) {
      const faces = die.filter(t => isFace(t, run)), keys = new Set(faces.map(t => t.die + ':' + t.side));
      if (!faces.length || faces.length !== die.length || keys.size !== faces.length || faces.length > SHOP.temperFaces) return {error: 'slot'};
      next = run; for (const t of faces) { const up = setFaceMat(next, t.die, t.side, mat); if (!up) return {error: 'slot'}; next = up; }
    } else next = setMat(run, die, mat);
    if (!next) return {error: 'slot'};
    const after = {...shop, temper: restock(run, item), spent: shop.spent + item.price};
    return {run: debtCheck({...next, gold: run.gold - item.price}, after), shop: after};
  }
  /* Sceau de Combinaison : +1 niveau sur une combinaison pour toute la run */
  const addCombo = (run, id) => { const combos = Dice.levelUp(run.combos, id); return combos && {...run, combos}; };
  function shopBuyCombo(run, shop, pick) {
    const item = shop.combo, id = item && item.offer[pick];
    if (!item || item.sold) return {error: 'sold'};
    if (!id) return {error: 'pick'};
    if (poor(run, item.price)) return {error: 'gold'};
    const up = addCombo(run, id);
    if (!up) return {error: 'max'};
    const next = {...shop, combo: {...item, sold: true}, spent: shop.spent + item.price};
    return {run: debtCheck({...up, gold: run.gold - item.price}, next), shop: next};
  }
  /* Scellé d'Édition : pose une Édition sur une Rune équipée qui n'en a pas */
  function shopBuySeal(run, shop, slot) {
    const item = shop.seal, rune = run.runes[slot];
    if (!item || item.sold) return {error: 'sold'};
    if (!rune || rune.ed) return {error: 'slot'};
    if (poor(run, item.price)) return {error: 'gold'};
    const list = run.runes.slice(); list[slot] = {...rune, ed: item.ed};
    const runes = fitRunes(run, list);
    if (!runes) return {error: 'slots'};
    const next = {...shop, seal: {...item, sold: true}, spent: shop.spent + item.price};
    /* Contrepartie du Scellé Négatif : −10 % de PV max, définitivement */
    let paid = {...run, runes, gold: run.gold - item.price};
    if (item.ed === 'neg') { const before = run.player.maxHp, maxHp = Math.max(1, Math.round(before * (1 - SHOP.negCost))); paid = {...paid, player: {...run.player, scaleHp: run.player.scaleHp || before, maxHp}, hp: Math.max(1, Math.min(run.hp, maxHp))}; }
    return {run: debtCheck(paid, next), shop: next, hpLost: item.ed === 'neg' ? run.player.maxHp - paid.player.maxHp : 0};
  }
  /* Vendre une Relique ordinaire : la moitié de son prix. Les Reliques de Boss ne se vendent pas. */
  const relicValue = id => RELICS[id] && !RELICS[id].boss ? Math.floor(relicCost(id) * SHOP.sell) : 0;
  function shopSellRelic(run, id) {
    if (!has(run, id) || !relicValue(id)) return {error: 'relic'};
    let next = {...run, relics: run.relics.filter(x => x !== id), gold: run.gold + relicValue(id)};
    if (id === 'coeur') { const maxHp = Math.max(1, Math.round(run.player.maxHp / (1 + RELICS.coeur.hp))); next = {...next, player: {...run.player, maxHp}, hp: Math.max(1, Math.min(run.hp, maxHp))}; }
    return {run: next, gold: relicValue(id)};
  }
  /* Épurer (Feu de camp) : retire une Rune pour de bon, contre +6 % de PV max */
  function purge(run, slot) {
    if (!run.runes[slot] || run.runes[slot].et) return null;
    /* la Rune retirée ne laisse pas de trou : celles de droite se décalent d'un cran (les cases vides voulues ailleurs restent) */
    const list = run.runes.slice(); list.splice(slot, 1); list.push(null);
    const runes = fitRunes(run, list);
    if (!runes) return null;
    const before = run.player.maxHp, maxHp = Math.round(before * (1 + SHOP.purge));
    return {...run, runes, player: {...run.player, scaleHp: run.player.scaleHp || before, maxHp}, hp: run.hp + (maxHp - before)};
  }
  function shopBuyRelic(run, shop) {
    const item = shop.relic;
    if (!item || item.sold) return {error: 'sold'};
    if (poor(run, item.price)) return {error: 'gold'};
    const withRelic = addRelic(run, item.id);
    if (!withRelic) return {error: 'sold'};
    const next = {...shop, relic: {...item, sold: true}, spent: shop.spent + item.price};
    return {run: debtCheck({...withRelic, gold: run.gold - item.price}, next), shop: next};
  }
  function shopSell(run, slot) {
    const rune = run.runes[slot];
    if (!rune) return {error: 'empty'};
    if (rune.et) return {error: 'eternal'};
    /* la Rune retirée ne laisse pas de trou : celles de droite se décalent d'un cran (les cases vides voulues ailleurs restent) */
    const list = run.runes.slice(); list.splice(slot, 1); list.push(null);
    const runes = fitRunes(run, list);
    /* Vendre une Négative alors que sa place en plus est occupée : il faut d'abord libérer un emplacement */
    if (!runes) return {error: 'slots'};
    return {run: {...run, runes, gold: run.gold + sellValue(rune)}};
  }

  /* ---------- Événements mystère : toujours un choix risqué et une porte de sortie ---------- */
  const EVENT = {altar: .25, smith: 60, ambush: 1.3, buyrune: 65, polish: 45, offer: 65, drink: .4, smash: .1, smashGold: 25, pray: .25, deal: .7, curse: 15, trap: .12, disarm: 45, read: .15, readDmg: 25, burnGold: 30, warm: .2, sharpen: 10};
  function rollEvent(run, unlocked = Runes.starters()) {
    const r = MapGen.rng(run.rng), runes = run.runes.filter(Boolean);
    const pool = ['altar', 'ambush', ...(runes.length ? ['mirror'] : []), ...(runes.some(x => !x.plus) ? ['smith'] : []), 'fontaine', 'stele', 'ombres', 'coffre', 'tome', 'braises', 'colporteur'];
    const id = r.pick(pool), event = {id};
    if (id === 'ambush') event.enemy = r.pick(MapGen.MOBS);
    /* v12.15.1 : l'Autel de sang ne donne que des Épiques déjà débloquées (liste gardée sur l'événement, sans tirage) */
    if (id === 'altar') event.epics = Runes.CATALOG.filter(x => x.rarity === 'epic' && unlocked.includes(x.id)).map(x => x.id);
    if (id === 'ombres') {
      /* Le Marchand d'Ombres vend une Relique (ou une Rune si tu les as toutes) à −30 % */
      const relics = SHOP_RELICS.filter(x => !has(run, x)), owned = new Set(runes.map(x => x.id));
      if (relics.length) { const pick = r.pick(relics); event.offer = {kind: 'relic', id: pick, price: Math.round(priceOf(run, RELICS[pick].price) * EVENT.deal)}; }
      else { const pick = r.pick(Runes.CATALOG.filter(x => unlocked.includes(x.id) && tokenOk(run, x) && !owned.has(x.id))); event.offer = {kind: 'rune', id: pick.id, price: Math.round(priceOf(run, pick.price) * EVENT.deal)}; }
    }
    return {run: {...run, rng: r.state}, event};
  }
  /* Ce que le joueur peut choisir, avec ce qui bloque chaque choix. « leave » est toujours possible. */
  function eventOptions(run, event) {
    const runes = run.runes.filter(Boolean), free = run.runes.some(x => !x), cost = Math.round(run.player.maxHp * EVENT.altar), pct = k => Math.round(run.player.maxHp * k), leave = {key: 'leave', ok: true};
    if (event.id === 'altar') return [{key: 'sacrifice', cost, ok: run.hp > cost, why: run.hp > cost ? null : 'hp'}, leave];
    if (event.id === 'mirror') return [{key: 'copy', ok: runes.length > 0 && free, why: !runes.length ? 'none' : free ? null : 'full'}, leave];
    if (event.id === 'smith') { const can = runes.some(x => !x.plus); return [{key: 'upgrade', cost: EVENT.smith, ok: can && run.gold >= EVENT.smith, why: !can ? 'none' : run.gold >= EVENT.smith ? null : 'gold'}, leave]; }
    if (event.id === 'fontaine') return [{key: 'drink', heal: healOut(run, pct(EVENT.drink)), ok: true}, {key: 'smash', cost: pct(EVENT.smash), gold: EVENT.smashGold, ok: run.hp > pct(EVENT.smash), why: 'hp'}, leave];
    if (event.id === 'stele') { const can = ACTIONS.some(k => lvl(run, k) < MASTERY.max); return [{key: 'pray', cost: pct(EVENT.pray), ok: true}, {key: 'engrave', ok: can, why: 'max'}, {key: 'offer', cost: EVENT.offer, ok: run.gold >= EVENT.offer, why: 'gold'}, leave]; }
    if (event.id === 'colporteur') { const can = runes.some(x => !x.plus);
      return [{key: 'buyrune', cost: EVENT.buyrune, ok: run.gold >= EVENT.buyrune, why: 'gold'}, {key: 'polish', cost: EVENT.polish, ok: can && run.gold >= EVENT.polish, why: can ? 'gold' : 'none'}, leave]; }
    if (event.id === 'ombres') { const o = event.offer, fits = o.kind === 'relic' || !!place(run.runes, {id: o.id}, null, slotsOf(run));
      return [{key: 'deal', cost: o.price, curse: EVENT.curse, ok: run.gold >= o.price && fits, why: run.gold < o.price ? 'gold' : 'full'}, leave]; }
    if (event.id === 'coffre') return [{key: 'open', cost: pct(EVENT.trap), ok: true}, {key: 'disarm', gold: EVENT.disarm, ok: true}, leave];
    if (event.id === 'tome') return [{key: 'read', cost: pct(EVENT.read), ok: runes.length > 0 && run.hp > pct(EVENT.read), why: runes.length ? 'hp' : 'none'}, {key: 'burn', gold: EVENT.burnGold, ok: true}, leave];
    if (event.id === 'braises') return [{key: 'warm', heal: healOut(run, pct(EVENT.warm)), ok: true}, {key: 'sharpen', ok: runes.length > 0, why: 'none'}, leave];
    return [{key: 'fight', ok: true}, leave];
  }
  function eventChoose(run, event, key, slot) {
    const option = eventOptions(run, event).find(o => o.key === key);
    if (!option || !option.ok) return {error: option ? option.why : 'unknown'};
    if (key === 'leave') return {run, result: {type: 'leave'}};
    const r = MapGen.rng(run.rng);
    const note = (next, data = {}) => ({run: {...next, rng: r.state}, result: {type: 'note', event: event.id, key, ...data}});
    const hurt = n => Math.max(1, run.hp - n), healed = n => Math.min(run.player.maxHp, run.hp + n);
    /* lost : les potions trouvées qui ne rentrent pas dans la ceinture. L'interface propose alors d'en remplacer une ou de les convertir en Or. */
    const potions = count => { let next = run; const got = [], lost = []; for (let k = 0; k < count; k++) { const id = r.pick(Object.keys(POTIONS)), w = addPotion(next, id); if (w) { next = w; got.push(id); } else lost.push(id); } return {next, got, lost}; };
    const engrave = (k, amount) => run.runes.map((x, i) => i === k ? {...x, b: (x.b || 0) + amount} : x);
    if (event.id === 'altar') {
      const owned = new Set(run.runes.filter(Boolean).map(x => x.id)), free = Runes.CATALOG.filter(x => x.rarity === 'epic' && !owned.has(x.id)), open = free.filter(x => !event.epics || event.epics.includes(x.id)), epics = open.length ? open : free;
      /* v12.9 : l'Autel a 12 % de chances de rendre une Rune Légendaire. Tiré après l'épique, pour ne pas changer les anciennes Seeds. */
      const epic = r.pick(epics).id, legends = legendPool(run), legend = legends.length && r.next() < SHOP.legend.altar ? r.pick(legends).id : null;
      return {run: {...run, rng: r.state, hp: run.hp - option.cost}, result: {type: 'rune', rune: legend || epic, cost: option.cost, ...(legend ? {legend: true} : {})}};
    }
    if (event.id === 'mirror') {
      const source = r.pick(run.runes.filter(Boolean)), runes = run.runes.slice();
      runes[runes.findIndex(x => !x)] = {id: source.id, ...(source.plus ? {plus: true} : {})};
      return {run: {...run, rng: r.state, runes}, result: {type: 'copy', rune: source.id}};
    }
    if (event.id === 'smith') {
      const rune = run.runes[slot];
      if (!rune || rune.plus) return {error: 'slot'};
      const runes = run.runes.slice(); runes[slot] = {...rune, plus: true};
      return {run: {...run, runes, gold: run.gold - option.cost}, result: {type: 'upgrade', rune: rune.id}};
    }
    if (event.id === 'fontaine') {
      if (key === 'drink') return note({...run, hp: healed(option.heal), nextAp: (run.nextAp || 0) + 1}, {heal: healed(option.heal) - run.hp});
      const p = potions(1);
      return note({...p.next, hp: hurt(option.cost), gold: run.gold + option.gold}, {potions: p.got, potionsLost: p.lost, gold: option.gold, cost: option.cost});
    }
    if (event.id === 'stele') {
      if (key === 'offer') { const owned = new Set(run.runes.filter(Boolean).map(x => x.id)), rares = Runes.CATALOG.filter(x => x.rarity === 'rare' && !owned.has(x.id));
        return {run: {...run, rng: r.state, gold: run.gold - option.cost}, result: {type: 'rune', event: 'stele', paid: option.cost, rune: r.pick(rares).id}}; }
      if (key === 'engrave') { const k = r.pick(ACTIONS.filter(a => lvl(run, a) < MASTERY.max)); return note(addScroll(run, k), {action: k}); }
      if (r.next() < .5) {
        const owned = new Set(run.runes.filter(Boolean).map(x => x.id)), rares = Runes.CATALOG.filter(x => x.rarity === 'rare' && !owned.has(x.id));
        return {run: {...run, rng: r.state}, result: {type: 'rune', event: 'stele', rune: r.pick(rares).id}};
      }
      return note({...run, hp: hurt(option.cost)}, {cost: run.hp - hurt(option.cost), failed: true});
    }
    if (event.id === 'colporteur') {
      if (key === 'polish') { const slots = run.runes.map((x, i) => x && !x.plus ? i : -1).filter(i => i >= 0), k = r.pick(slots);
        return note({...run, gold: run.gold - option.cost, runes: run.runes.map((x, i) => i === k ? {...x, plus: true} : x)}, {rune: run.runes[k].id, price: option.cost}); }
      const owned = new Set(run.runes.filter(Boolean).map(x => x.id)), rarity = r.next() < .3 ? 'epic' : 'rare', list = Runes.CATALOG.filter(x => x.rarity === rarity && !owned.has(x.id));
      return {run: {...run, rng: r.state, gold: run.gold - option.cost}, result: {type: 'rune', event: 'colporteur', paid: option.cost, rune: r.pick(list).id}};
    }
    if (event.id === 'ombres') {
      const o = event.offer, paid = {...run, gold: run.gold - o.price, shopDebt: (run.shopDebt || 0) + EVENT.curse};
      if (o.kind === 'relic') return note(addRelic(paid, o.id), {relic: o.id, price: o.price});
      return note({...paid, runes: place(run.runes, {id: o.id}, null, slotsOf(run))}, {rune: o.id, price: o.price});
    }
    if (event.id === 'coffre') {
      if (key === 'disarm') return note({...run, gold: run.gold + option.gold}, {gold: option.gold});
      const p = potions(2);
      return note({...p.next, hp: hurt(option.cost)}, {potions: p.got, potionsLost: p.lost, cost: run.hp - hurt(option.cost)});
    }
    if (event.id === 'tome') {
      if (key === 'read') { const slots = run.runes.map((x, i) => x ? i : -1).filter(i => i >= 0), k = r.pick(slots);
        return note({...run, runes: engrave(k, EVENT.readDmg), hp: run.hp - option.cost}, {rune: run.runes[k].id, bonus: EVENT.readDmg, cost: option.cost}); }
      const open = ['skill', 'weapon'].filter(a => lvl(run, a) < MASTERY.max), k = open.length ? r.pick(open) : null;
      return note({...(k ? addScroll(run, k) : run), gold: run.gold + option.gold}, {gold: option.gold, action: k});
    }
    if (event.id === 'braises') {
      if (key === 'warm') return note({...run, hp: healed(option.heal)}, {heal: healed(option.heal) - run.hp});
      const k = run.runes.findIndex(Boolean);
      return note({...run, runes: engrave(k, EVENT.sharpen)}, {rune: run.runes[k].id, bonus: EVENT.sharpen});
    }
    return {run, result: {type: 'fight', enemy: event.enemy, hard: EVENT.ambush}};
  }
  /* Entrée en boutique : la malédiction du Marchand d'Ombres prélève son dû */
  function shopToll(run) { const toll = Math.max(0, Math.min(run.gold, run.shopDebt || 0)); return {run: {...run, gold: run.gold - toll, shopDebt: 0}, toll}; }

  return {PACK, addsAlive, FAM, addDie, removeDie, moveDie, shopBuyDie, kindsOf, bagRun, LOAD, BIG_HIT, VENOM, epicW, shopWeights, CLEAN, REWARD, giftFace, credit, poor, eased, deckOpen, arcSlots, restock, CURSES, AFFIXES, CURSE_GUARDIAN_TIER, AFFIX_TIER, dressNodes, moveRune, packRunes, endless, REFLET, lateHp, THROWS, extraThrow, PRICES, runeCost, potionCost, relicCost, scrollCost, AP, ROLLS: Dice.ROLLS, Dice, STALL, FOE, foeCombo, POTION_CASH, swapPotion, cashPotion, setMat, shopBuyTemper, ED_WEIGHTS, CHARTERS, ARCANA, ARCANA_SLOTS, arcanaOf, takeArcana, applyArcana, useArcana, setFaceMat, setFaceSeal, shopBuyFaceSeal, legendPool, matAt, chartered, shopBuyCharter, shopBuyArcana, EDICE, SABOTAGE, FORCE, enemyDice, ensureDice, shopBuyBooster, shopBuyCombo, addCombo, TUNE, OMENS, omenFor, dodge, DECKS, BIOME_FOES, shopBuySeal, shopSellRelic, relicValue, purge, BOSS_RELICS, SHOP_RELICS, TIER_MAX, TIER_STEPS, TIER_GOLD, tierMods, pickBiome, fitRunes, campHeal, forgeHeal, healOut, shopToll, GUARDIAN_HP, BIOMES, RANDOM_BIOME_GOLD, leaveShop, CROWN_SPEND, POTION_BOOST, MASTERY, INTEREST, ACTIONS, addScroll, scrollPrice, shopBuyScroll, SHOP, EVENT, SKILLS, WEAPONS, ENEMIES, FAMILIARS, POTIONS, RELICS, POTION_SLOTS, addPotion, addRelic, preview, shopBuyPotion, shopBuyRelic, playerStats, newRun, startCombat, act, available, intentView, finishCombat, unlocksFrom, rollReward, addRune,
    openShop, shopReroll, shopBuy, shopSell, sellValue, rerollCost, rollEvent, eventOptions, eventChoose};
})();

if (typeof module !== 'undefined') module.exports = RogueEngine;
