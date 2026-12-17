/* Arène (mode test) : nouveau combat du Donjon, construit à côté de l'actuel.
   12.91.0 : une run complète de 10 combats (Boss au 5e et au 10e), Runes neuves, dé de classe, ennemis à pouvoirs.
   Règles pures, sans écran : dés fixes (un dé appartient à un combattant), faces vides, 3 Relances,
   un dé joué à la fois sur une cible, plusieurs ennemis qui annoncent qui ils frappent, familier = 2e combattant.
   Rien ici ne lit ni n'écrit S. */
(function (root) {
  'use strict';
  const ROLLS = 3, STAGES = 10;
  /* Sortes de faces. target : foe (un ennemi), ally (toi ou ton familier), none (tout de suite), null (ne se joue pas). */
  const KINDS = {
    atk: {target: 'foe', sword: 1, name: ['Épée', 'Sword'], desc: ['Frappe un ennemi.', 'Hits one enemy.']},
    all: {target: 'none', name: ['Fauchage', 'Cleave'], desc: ['Frappe tous les ennemis.', 'Hits every enemy.']},
    prc: {target: 'foe', sword: 1, name: ['Estoc', 'Thrust'], desc: ['Frappe un ennemi en ignorant sa Garde.', 'Hits one enemy, ignoring its Guard.']},
    dbl: {target: 'foe', sword: 1, name: ['Double frappe', 'Double Strike'], desc: ['Frappe un ennemi deux fois.', 'Hits one enemy twice.']},
    psn: {target: 'foe', name: ['Poison', 'Poison'], desc: ['L’ennemi perd cette vie à la fin de chaque tour, jusqu’à la fin du combat.', 'The enemy loses this much health at the end of every turn, until the fight ends.']},
    def: {target: 'ally', name: ['Bouclier', 'Shield'], desc: ['Protège toi ou ton familier jusqu’à la fin du tour ennemi.', 'Protects you or your familiar until the end of the enemy turn.']},
    heal: {target: 'ally', name: ['Soin', 'Heal'], desc: ['Rend de la vie à toi ou à ton familier.', 'Restores health to you or your familiar.']},
    blank: {target: null, name: ['Vide', 'Blank'], desc: ['Ne fait rien. Relance-la.', 'Does nothing. Reroll it.']},
    /* 12.194.0 : faces spéciales à deux effets (base : la sorte dont elles suivent les Runes et les bonus ; sp : le 2e effet) */
    vpn: {target: 'foe', sword: 1, base: 'atk', sp: 'psn', name: ['Lame venimeuse', 'Venom Blade'], desc: ['Frappe un ennemi et l’empoisonne de la moitié des points.', 'Hits one enemy and poisons it for half the points.']},
    vmp: {target: 'foe', sword: 1, base: 'atk', sp: 'vmp', name: ['Lame vampire', 'Vampire Blade'], desc: ['Frappe un ennemi ; celui qui joue le dé récupère la moitié des dégâts faits.', 'Hits one enemy; whoever plays the die recovers half the damage dealt.']},
    hsh: {target: 'ally', base: 'heal', sp: 'def', name: ['Soin-bouclier', 'Healing Ward'], desc: ['Soigne un allié et lui donne un Bouclier de la moitié des points.', 'Heals an ally and gives it a Shield worth half the points.']},
    fpn: {target: 'none', base: 'all', sp: 'psn', name: ['Fauchage toxique', 'Toxic Cleave'], desc: ['Frappe tous les ennemis et empoisonne chacun d’1 point.', 'Hits every enemy and poisons each one for 1 point.']}
  };
  /* Sorte de base d'une face (une face spéciale suit les Runes de sa base) */
  const B = k => (KINDS[k] && KINDS[k].base) || k;
  const F = (k, v = 0) => ({k, v});
  /* Dés de départ : 2 faces vides chacun (1 sur le dé de classe). C'est ce qui rend la Relance risquée et les faces gagnées précieuses. */
  const DICE = {
    lame: {name: ['Dé de lame', 'Blade die'], faces: [F('atk', 2), F('atk', 2), F('atk', 1), F('atk', 1), F('blank'), F('blank')]},
    garde: {name: ['Dé de garde', 'Guard die'], faces: [F('def', 2), F('def', 2), F('def', 1), F('def', 1), F('blank'), F('blank')]},
    hache: {name: ['Dé de hache', 'Axe die'], faces: [F('atk', 3), F('atk', 2), F('all', 1), F('all', 1), F('blank'), F('blank')]},
    pavois: {name: ['Dé de pavois', 'Pavise die'], faces: [F('def', 2), F('def', 2), F('heal', 1), F('def', 1), F('blank'), F('blank')]},
    venin: {name: ['Dé de venin', 'Venom die'], faces: [F('psn', 2), F('psn', 1), F('psn', 1), F('atk', 1), F('blank'), F('blank')]},
    pari: {name: ['Dé du parieur', 'Gambler die'], faces: [F('atk', 4), F('def', 3), F('all', 1), F('blank'), F('blank'), F('blank')]},
    solo: {name: ['Dé d’aventure', 'Venture die'], faces: [F('atk', 2), F('def', 2), F('atk', 1), F('def', 1), F('heal', 1), F('blank')]},
    /* Dé de classe (4e dé du héros) : un par classe, 10 classes à part entière */
    cls_g: {name: ['Dé du guerrier', 'Warrior die'], faces: [F('atk', 3), F('atk', 2), F('atk', 2), F('all', 1), F('def', 1), F('blank')]},
    cls_r: {name: ['Dé du rôdeur', 'Ranger die'], faces: [F('def', 3), F('def', 2), F('def', 2), F('atk', 2), F('atk', 1), F('blank')]},
    cls_m: {name: ['Dé du moine', 'Monk die'], faces: [F('dbl', 1), F('dbl', 1), F('atk', 2), F('atk', 2), F('def', 2), F('def', 1)]},
    cls_s: {name: ['Dé du soigneur', 'Healer die'], faces: [F('heal', 2), F('heal', 2), F('def', 2), F('def', 1), F('atk', 2), F('blank')]},
    cls_gm: {name: ['Dé du templier', 'Templar die'], faces: [F('atk', 3), F('atk', 2), F('def', 3), F('def', 2), F('def', 1), F('blank')]},
    cls_gs: {name: ['Dé du paladin', 'Paladin die'], faces: [F('def', 2), F('def', 2), F('heal', 2), F('atk', 3), F('atk', 1), F('blank')]},
    cls_gr: {name: ['Dé de la Lame du Col', 'Blade of the Pass die'], faces: [F('atk', 1), F('atk', 1), F('def', 1), F('def', 1), F('all', 1), F('heal', 1)]},
    cls_mr: {name: ['Dé de l’ombre', 'Shadow die'], faces: [F('psn', 2), F('psn', 1), F('atk', 2), F('dbl', 1), F('atk', 1), F('blank')]},
    cls_rs: {name: ['Dé du druide', 'Druid die'], faces: [F('heal', 2), F('psn', 2), F('psn', 2), F('def', 1), F('atk', 2), F('blank')]},
    cls_ms: {name: ['Dé du sage', 'Sage die'], faces: [F('all', 1), F('all', 1), F('atk', 2), F('def', 2), F('heal', 1), F('blank')]},
    fam_damage: {name: ['Dé du familier', 'Familiar die'], faces: [F('atk', 2), F('atk', 1), F('atk', 1), F('def', 1), F('blank'), F('blank')]},
    fam_heal: {name: ['Dé du familier', 'Familiar die'], faces: [F('heal', 2), F('heal', 1), F('def', 1), F('atk', 1), F('blank'), F('blank')]},
    fam_break: {name: ['Dé du familier', 'Familiar die'], faces: [F('def', 2), F('def', 1), F('atk', 1), F('psn', 1), F('blank'), F('blank')]}
  };
  /* Ennemis : PV en « Épées 1 » du héros, dégâts en part des PV max du héros. pat : ce qu'il fait, tour après tour.
     d dégâts, h coups, g Garde (absorbe tes coups ce tour), both : frappe les deux alliés, wait : se prépare.
     Pouvoirs : psn (poison sur sa cible, 3 tours), steal (se soigne de ce qu'il inflige), heal (soigne l'ennemi le plus blessé),
     buff (frappe plus fort jusqu'à la fin), stone (pétrifie n de tes dés au tour suivant), chill (−n Relance au tour suivant). */
  const FOES = {
    loup: {tier: 'mob', hp: 5, pat: [{d: .06, h: 2}, {d: .1}]},
    araignee: {tier: 'mob', hp: 4, pat: [{d: .06, psn: .025}, {d: .1}, {d: .1}]},
    spectre: {tier: 'mob', hp: 4, pat: [{d: .08, steal: 1}, {d: .08, steal: 1}, {d: .12, steal: 1}]},
    golem: {tier: 'mob', hp: 7, pat: [{g: 3}, {d: .15}]},
    sentinelle: {tier: 'mob', hp: 6, pat: [{g: 2, d: .05}, {d: .1}]},
    revenant: {tier: 'mob', hp: 5, pat: [{d: .05, h: 2}, {d: .08, chill: 1}, {d: .08}]},
    stalker: {tier: 'mob', hp: 5, pat: [{d: .14}, {g: 3}, {d: .08}]},
    pyromancien: {tier: 'mob', hp: 4, pat: [{d: .06, both: true}, {d: .09}]},
    golem_laitier: {tier: 'mob', hp: 7, pat: [{d: .07}, {d: .09}, {d: .11}, {d: .13}]},
    eclat: {tier: 'mob', hp: 4, pat: [{d: .07}, {d: .06, h: 2}]},
    acolyte: {tier: 'mob', hp: 4, pat: [{d: .06}, {heal: .25}, {d: .1}]},
    chevalier: {tier: 'elite', hp: 15, pat: [{g: 5}, {wait: true}, {d: .28}]},
    hydre: {tier: 'elite', hp: 14, pat: [{d: .06, h: 2}, {d: .06, h: 2}, {d: .08, both: true}]},
    alchimiste: {tier: 'elite', hp: 13, pat: [{d: .07, psn: .03}, {d: .12}, {heal: .2, g: 2}]},
    sentinelle_glace: {tier: 'elite', hp: 16, pat: [{g: 4, d: .05}, {d: .12, chill: 1}, {g: 4}]},
    forgeron: {tier: 'elite', hp: 14, pat: [{d: .1}, {d: .1}, {buff: .25}]},
    medusa: {tier: 'boss', hp: 30, pat: [{d: .12}, {d: .08, stone: 1}, {d: .07, h: 2}, {g: 6, d: .05}]},
    givrefer: {tier: 'boss', hp: 30, pat: [{d: .13}, {g: 6, d: .06, chill: 1}, {d: .08, h: 2}]},
    devoreur: {tier: 'boss', hp: 32, pat: [{d: .12, steal: 1}, {d: .07, h: 2}, {d: .09, both: true, stone: 1}, {g: 6, d: .06, buff: .15}]},
    colosse: {tier: 'boss', hp: 33, pat: [{g: 5, d: .08}, {d: .1, both: true}, {wait: true, g: 5}, {d: .3}]},
    gardien_astral: {tier: 'elite', hp: 15, pat: [{g: 4, d: .06}, {d: .1, stone: 1}, {d: .14}]},
    blizzard: {tier: 'boss', hp: 32, pat: [{d: .1, chill: 1}, {d: .08, both: true}, {g: 6, d: .06}, {d: .14}]},
    reine_givre: {tier: 'boss', hp: 33, pat: [{d: .08, h: 2}, {d: .1, stone: 1}, {heal: .1, g: 5}, {d: .16}]},
    ignis: {tier: 'boss', hp: 32, pat: [{d: .09, both: true}, {d: .11, psn: .03}, {buff: .2, g: 4}, {d: .08, h: 2}]},
    titan_enclume: {tier: 'boss', hp: 36, pat: [{g: 7}, {wait: true, g: 4}, {d: .3}, {d: .09, both: true}]},
    leviathan: {tier: 'boss', hp: 34, pat: [{d: .11, steal: 1}, {d: .08, both: true, chill: 1}, {d: .06, h: 3}, {g: 6, heal: .08}]},
    archonte: {tier: 'boss', hp: 33, pat: [{d: .1, stone: 1}, {d: .12}, {d: .08, both: true}, {g: 7, buff: .2}]},
    /* 12.108.0 : 16 ennemis de plus (3 normaux et 1 Élite par biome), de la même force que ceux de leur rang. Pouvoirs selon le biome :
       Catacombes = Poison et vol de vie ; Givre = glace et dés pétrifiés ; Forge = gros coups préparés et Garde ; Néant = frappe les deux alliés, se soigne. */
    rat: {tier: 'mob', hp: 4, pat: [{d: .05, h: 2}, {d: .07, psn: .02}]},
    garde_os: {tier: 'mob', hp: 6, pat: [{g: 2, d: .05}, {d: .11}]},
    nuee: {tier: 'mob', hp: 4, pat: [{d: .04, h: 3}, {d: .07, steal: 1}]},
    fossoyeur: {tier: 'elite', hp: 14, pat: [{d: .08, psn: .03}, {heal: .2, g: 3}, {d: .14, steal: 1}]},
    harpie: {tier: 'mob', hp: 4, pat: [{d: .05, h: 2}, {d: .09, chill: 1}]},
    esprit_glace: {tier: 'mob', hp: 4, pat: [{g: 2, d: .05}, {d: .09, stone: 1}]},
    yeti: {tier: 'mob', hp: 7, pat: [{wait: true, g: 2}, {d: .16}]},
    sorciere: {tier: 'elite', hp: 14, pat: [{d: .08, chill: 1}, {d: .07, both: true}, {d: .1, stone: 1}]},
    diablotin: {tier: 'mob', hp: 4, pat: [{d: .07}, {d: .05, h: 2}, {buff: .15}]},
    molosse: {tier: 'mob', hp: 5, pat: [{d: .12}, {d: .06, h: 2}]},
    automate: {tier: 'mob', hp: 7, pat: [{g: 3}, {wait: true, g: 2}, {d: .18}]},
    chaines: {tier: 'elite', hp: 15, pat: [{g: 4, d: .06}, {d: .08, both: true}, {wait: true}, {d: .26}]},
    oeil: {tier: 'mob', hp: 4, pat: [{d: .05, both: true}, {d: .09}]},
    ombre: {tier: 'mob', hp: 5, pat: [{d: .09, steal: 1}, {d: .06, h: 2}]},
    creux: {tier: 'mob', hp: 6, pat: [{g: 3, d: .05}, {d: .07, both: true}]},
    oracle: {tier: 'elite', hp: 14, pat: [{heal: .2, g: 3}, {d: .08, both: true}, {d: .12, stone: 1}]}
  };
  /* Biomes (12.98.0) : les combats vont par actes de 5. Acte 1 : les Catacombes. Ensuite un autre biome à chaque acte (ordre tiré avec la graine, run.biomes),
     avec ses ennemis, ses Élites, son Boss et son décor. Un biome a peu d'ennemis à lui : on y croise aussi ceux des Catacombes. */
  const BIOMES = {
    catacombes: {mob: ['loup', 'araignee', 'spectre', 'golem', 'sentinelle', 'rat', 'garde_os', 'nuee'], elite: ['chevalier', 'hydre', 'alchimiste', 'fossoyeur'], boss: ['medusa', 'givrefer', 'devoreur', 'colosse']},
    givre: {mob: ['revenant', 'stalker', 'harpie', 'esprit_glace', 'yeti'], elite: ['sentinelle_glace', 'sorciere'], boss: ['blizzard', 'reine_givre']},
    forge: {mob: ['pyromancien', 'golem_laitier', 'diablotin', 'molosse', 'automate'], elite: ['forgeron', 'chaines'], boss: ['ignis', 'titan_enclume']},
    neant: {mob: ['eclat', 'acolyte', 'oeil', 'ombre', 'creux'], elite: ['gardien_astral', 'oracle'], boss: ['leviathan', 'archonte']}
  };
  const ACT = 5;
  const biomeAt = (run, stage) => { const a = Math.floor(stage / ACT), seq = ['catacombes', ...(run.biomes || ['givre', 'forge', 'neant'])]; return seq[a % seq.length]; };
  /* Les 10 combats. m ennemi normal, e Élite, B Boss du milieu, Z Boss final. small : meute de 4, chacun moins solide. */
  const PLAN = [{w: 'mmm'}, {w: 'mmm'}, {w: 'em'}, {w: 'mmmm', small: 1}, {w: 'Bmm', boss: 1}, {w: 'mmm'}, {w: 'emm'}, {w: 'ee'}, {w: 'mmmm', small: 1}, {w: 'Zem', boss: 1}];
  /* Réglage d'ensemble (étalonné au joueur simulé) : PV et dégâts de tous les ennemis, et leur montée d'un combat au suivant */
  const TUNE = {legElite: .34, frenzy: 3, eliteHp: 1.2, eliteDmg: 1.1, tierHp: .12, hp: .62, dmg: 2.8, small: .75, famAim: .35, psnTurns: 3, upHp: .09, upDmg: .025, loopHp: .3, loopDmg: .15};
  /* Mode infini (12.94.0) : après le 10e combat, les 10 combats recommencent en boucle ; chaque boucle rend les ennemis plus solides et plus violents (loopHp, loopDmg). */
  const loopOf = k => Math.floor(k / STAGES);
  const scaleAt = k => ({hp: (1 + TUNE.upHp * k) * (1 + TUNE.loopHp * loopOf(k)), dmg: (1 + TUNE.upDmg * k) * (1 + TUNE.loopDmg * loopOf(k))});
  /* Faces à gagner (une sur trois proposées, à poser sur un dé) */
  const FORGE = [F('atk', 3), F('def', 3), F('heal', 2), F('all', 2), F('psn', 2), F('atk', 2), F('def', 2), F('all', 1), F('heal', 1), F('psn', 1)];
  const FORGE_LATE = [F('atk', 4), F('def', 4), F('heal', 3), F('all', 3), F('psn', 3)];
  /* 12.194.0 : une des faces proposées est toujours spéciale (+1 point à partir du 6e combat, +1 par boucle du Mode infini) */
  const FORGE_SP = [F('vpn', 2), F('vmp', 2), F('hsh', 2), F('fpn', 1)];
  /* Runes : un bonus simple, toujours actif, pour toute la run. need : fam = seulement avec un familier. */
  const RUNES = {
    tranchant: {icon: 'sword', color: '#ff6b6b', name: ['Tranchant', 'Keen Edge'], desc: ['Tes Épées gagnent 1 point.', 'Your Swords gain 1 point.']},
    rempart: {icon: 'shield', color: '#7dd3fc', name: ['Rempart', 'Rampart'], desc: ['Tes Boucliers gagnent 1 point.', 'Your Shields gain 1 point.']},
    herboriste: {icon: 'heart', color: '#86efac', name: ['Herboriste', 'Herbalist'], desc: ['Tes Soins gagnent 1 point.', 'Your Heals gain 1 point.']},
    faux: {icon: 'swords', color: '#ff9f43', name: ['Grande faux', 'Great Scythe'], desc: ['Tes Fauchages gagnent 1 point.', 'Your Cleaves gain 1 point.']},
    fiole: {icon: 'drop', color: '#8fd05a', name: ['Fiole noire', 'Black Vial'], desc: ['Tes Poisons gagnent 1 point.', 'Your Poisons gain 1 point.']},
    sablier: {icon: 'roll', color: '#f3cf7a', name: ['Sablier', 'Hourglass'], desc: ['1 Relance de plus à chaque tour.', '1 more Reroll every turn.']},
    elan: {icon: 'roll', color: '#fde68a', name: ['Élan', 'Head Start'], desc: ['Au premier tour de chaque combat : 2 Relances de plus.', 'On the first turn of each fight: 2 more Rerolls.']},
    garde: {icon: 'shield', color: '#bfe6fb', name: ['Garde haute', 'High Guard'], desc: ['Tu commences chaque tour avec un Bouclier de 1 point.', 'You start every turn with a 1-point Shield.']},
    epines: {icon: 'star', color: '#f0a060', name: ['Épines', 'Thorns'], desc: ['Un ennemi qui frappe un allié perd la valeur d’une Épée de 1 point.', 'An enemy that hits an ally loses the value of a 1-point Sword.']},
    vampire: {icon: 'heart', color: '#fb7185', name: ['Vampire', 'Vampire'], desc: ['Tuer un ennemi te rend la valeur d’un Soin de 2 points.', 'Killing an enemy restores the value of a 2-point Heal to you.']},
    premier: {icon: 'sword', color: '#ffd66b', name: ['Premier sang', 'First Blood'], desc: ['Ta première Épée de chaque tour frappe deux fois plus fort.', 'Your first Sword each turn hits twice as hard.']},
    bourreau: {icon: 'skull', color: '#fca5a5', name: ['Bourreau', 'Executioner'], desc: ['Tes Épées font +50 % à un ennemi qui a perdu plus de la moitié de sa vie.', 'Your Swords deal +50% to an enemy below half health.']},
    fertile: {icon: 'x', color: '#c084fc', name: ['Vide fertile', 'Fertile Void'], desc: ['Quand tu finis de relancer, chaque face Vide te donne un Bouclier de 1 point.', 'When you finish rerolling, each Blank face gives you a 1-point Shield.']},
    phenix: {icon: 'heart', color: '#fb923c', name: ['Cendre du phénix', 'Phoenix Ash'], desc: ['Une fois par combat, au lieu de tomber, tu reviens avec un quart de ta vie.', 'Once per fight, instead of falling, you come back with a quarter of your health.']},
    colere: {icon: 'sword', color: '#ef4444', name: ['Colère', 'Wrath'], desc: ['Sous la moitié de ta vie, tes Épées et tes Fauchages gagnent 1 point.', 'Below half health, your Swords and Cleaves gain 1 point.']},
    toxine: {icon: 'drop', color: '#b6ec84', name: ['Toxine', 'Toxin'], desc: ['Tes Épées font +30 % à un ennemi empoisonné.', 'Your Swords deal +30% to a poisoned enemy.']},
    medic: {icon: 'heart', color: '#a7f3d0', name: ['Médecin de guerre', 'War Medic'], desc: ['Un Soin donne aussi la moitié de sa valeur en Bouclier.', 'A Heal also grants half its value as Shield.']},
    perce: {icon: 'sword', color: '#e5e7eb', name: ['Perce-garde', 'Guard Piercer'], desc: ['Tes Épées ignorent la Garde des ennemis.', 'Your Swords ignore enemy Guard.']},
    echo: {icon: 'roll', color: '#c4b5fd', name: ['Écho', 'Echo'], desc: ['Le premier dé que tu joues à chaque tour est joué deux fois.', 'The first die you play each turn is played twice.']},
    chasseur: {icon: 'skull', color: '#fde68a', name: ['Tueur de géants', 'Giant Slayer'], desc: ['Tes Épées gagnent 1 point contre les Élites et les Boss.', 'Your Swords gain 1 point against Elites and Bosses.']}
  };
  Object.assign(RUNES, {
    jumeaux: {icon: 'star', color: '#fde68a', name: ['Jumeaux', 'Twins'], desc: ['Quand deux de tes dés montrent exactement la même face, chacun gagne 1 point.', 'When two of your dice show exactly the same face, each gains 1 point.']},
    secours: {icon: 'shield', color: '#c084fc', name: ['Dé de secours', 'Spare Die'], desc: ['Une face Vide peut se jouer comme un Bouclier de 1 point.', 'A Blank face can be played as a 1-point Shield.']},
    berserk: {icon: 'swords', color: '#ef4444', name: ['Berserk', 'Berserk'], desc: ['Tes Épées gagnent 2 points, mais tes Boucliers en perdent 1.', 'Your Swords gain 2 points, but your Shields lose 1.']},
    ange: {icon: 'paw', color: '#a7f3d0', need: 'fam', name: ['Ange gardien', 'Guardian Angel'], desc: ['Une fois par combat, ton familier survit avec 1 de vie au lieu de tomber.', 'Once per fight, your familiar survives at 1 health instead of falling.']},
    maitre: {icon: 'swords', color: '#ffd66b', name: ['Maître d’armes', 'Weapon Master'], desc: ['La troisième Épée que tu joues dans un tour frappe tous les ennemis.', 'The third Sword you play in a turn hits every enemy.']},
    usure: {icon: 'drop', color: '#94a3b8', name: ['Usure', 'Attrition'], desc: ['À la fin de chaque tour, chaque ennemi perd 4 % de sa vie max.', 'At the end of every turn, each enemy loses 4% of its max health.']},
    sangfroid: {icon: 'shield', color: '#93c5fd', name: ['Sang-froid', 'Cool Head'], desc: ['Quand tu finis de relancer, chaque Relance qu’il te reste te donne un Bouclier de 1 point.', 'When you finish rerolling, each Reroll you have left gives you a 1-point Shield.']},
    duel: {icon: 'sword', color: '#fca5a5', name: ['Duel', 'Duel'], desc: ['Quand il ne reste qu’un ennemi, tes Épées gagnent 1 point.', 'When only one enemy is left, your Swords gain 1 point.']},
    moisson: {icon: 'roll', color: '#86efac', name: ['Moisson', 'Harvest'], desc: ['Chaque ennemi tué te donne 1 Relance de plus au tour suivant.', 'Each enemy killed gives you 1 more Reroll next turn.']},
    festin: {icon: 'heart', color: '#fbbf24', name: ['Festin', 'Feast'], desc: ['Si tu joues tes 5 dés dans le même tour, tu récupères la valeur d’un Soin de 1 point.', 'If you play all 5 of your dice in the same turn, you recover the value of a 1-point Heal.']}
  });
  /* 12.194.0 : Runes légendaires (t: 'l'), proposées seulement après un combat d'Élite choisi à une porte ou un Boss */
  Object.assign(RUNES, {
    tempete: {t: 'l', icon: 'swords', color: '#f59e0b', name: ['Tempête', 'Tempest'], desc: ['Tes Fauchages gagnent 1 point et frappent deux fois.', 'Your Cleaves gain 1 point and hit twice.']},
    hydre: {t: 'l', icon: 'skull', color: '#f97316', name: ['Hydre', 'Hydra'], desc: ['Une fois par tour, quand une Épée tue un ennemi, son dé se rejoue.', 'Once per turn, when a Sword kills an enemy, its die can be played again.']},
    egide: {t: 'l', icon: 'shield', color: '#38bdf8', name: ['Égide tranchante', 'Bladed Aegis'], desc: ['À la fin de ton tour, ton Bouclier frappe l’ennemi le plus faible pour la moitié de sa valeur.', 'At the end of your turn, your Shield strikes the weakest enemy for half its value.']},
    contagion: {t: 'l', icon: 'drop', color: '#84cc16', name: ['Contagion', 'Contagion'], desc: ['Tes Poisons gagnent 1 point. Quand un ennemi empoisonné tombe, son Poison passe sur tous les autres.', 'Your Poisons gain 1 point. When a poisoned enemy falls, its Poison spreads to all the others.']},
    vide: {t: 'l', icon: 'x', color: '#a855f7', name: ['Vide hurlant', 'Howling Void'], desc: ['Quand tu finis de relancer, chaque face Vide frappe tous les ennemis comme une Épée de 2 points.', 'When you finish rerolling, each Blank face hits every enemy like a 2-point Sword.']},
    pacte: {t: 'l', icon: 'heart', color: '#e11d48', name: ['Pacte de sang', 'Blood Pact'], desc: ['Tes Soins frappent aussi tous les ennemis, comme un Fauchage du même nombre de points.', 'Your Heals also strike every enemy, like a Cleave with the same points.']},
    lien: {t: 'l', icon: 'paw', color: '#2dd4bf', need: 'fam', name: ['Lien d’âme', 'Soul Bond'], desc: ['Le dé de ton familier est joué deux fois.', 'Your familiar’s die is played twice.']},
    forgevive: {t: 'l', icon: 'up', color: '#fbbf24', name: ['Forge vivante', 'Living Forge'], desc: ['Après chaque combat gagné, la face la plus faible de chacun de tes dés gagne 1 point.', 'After every fight you win, the weakest face of each of your dice gains 1 point.']},
    frenesie: {t: 'l', icon: 'swords', color: '#ef4444', name: ['Frénésie', 'Frenzy'], desc: ['Chaque Épée que tu joues dans un tour frappe 1,5 fois plus fort que la précédente (×3 au plus).', 'Each Sword you play in a turn hits 1.5 times harder than the one before (×3 at most).']},
    soif: {t: 'l', icon: 'heart', color: '#be123c', name: ['Soif de sang', 'Bloodthirst'], desc: ['Tes Épées te rendent 25 % des dégâts qu’elles font.', 'Your Swords give you back 25% of the damage they deal.']},
    eternel: {t: 'l', icon: 'roll', color: '#facc15', name: ['Sablier éternel', 'Eternal Hourglass'], desc: ['1 Relance de plus à chaque tour, et celles que tu n’utilises pas sont gardées pour le tour suivant (5 au plus).', '1 more Reroll every turn, and the ones you don’t use are kept for the next turn (5 at most).']}
  });
  /* Rareté : c (commune, un bonus simple), k (combo : change ta façon de jouer), l (légendaire). Chaque choix de Rune contient au moins une combo. */
  ['vampire', 'premier', 'moisson', 'bourreau', 'fertile', 'phenix', 'toxine', 'medic', 'perce', 'echo', 'jumeaux', 'secours', 'berserk', 'ange', 'maitre', 'usure', 'sangfroid', 'festin'].forEach(id => { RUNES[id].t = 'k'; });
  Object.keys(RUNES).forEach(id => { if (!RUNES[id].t) RUNES[id].t = 'c'; });
  /* Ce qui va bien avec une Rune : une sorte de face sur tes dés (psn, dbl, all, heal, def, atk), blank3 (3 faces Vides ou plus), atk3 (6 Épées ou plus),
     big (une face de 3 points ou plus), twin (deux dés pareils), fam (un familier), une Rune que tu as, ou ta classe. Lu par combosOf pour « Combo avec : … ». */
  const LIKES = {vampire: ['all', 'maitre', 'moisson', 'tempete'], premier: ['tranchant', 'berserk', 'echo', 'g'], moisson: ['all', 'vampire', 'hydre', 'sablier'], bourreau: ['psn', 'dbl', 'usure', 'premier'], fertile: ['blank3', 'secours', 'vide'], phenix: ['colere', 'vampire', 'pacte'],
    toxine: ['psn', 'fiole', 'contagion', 'mr'], medic: ['heal', 'herboriste', 'pacte', 's', 'rs'], perce: ['dbl', 'tranchant', 'berserk'], echo: ['premier', 'big', 'pacte', 'hydre'], jumeaux: ['twin'], secours: ['blank3', 'fertile', 'rempart', 'vide'], berserk: ['tranchant', 'premier', 'echo', 'dbl'],
    ange: ['fam', 'lien'], maitre: ['atk3', 'tranchant', 'vampire', 'hydre'], usure: ['def', 'heal', 'bourreau'], sangfroid: ['sablier', 'elan', 'eternel', 'm'], festin: ['sablier', 'eternel', 'm'],
    tempete: ['all', 'faux', 'vampire', 'moisson'], hydre: ['dbl', 'premier', 'bourreau', 'tranchant'], egide: ['def', 'rempart', 'garde', 'sangfroid', 'r', 'gs'], contagion: ['psn', 'fiole', 'toxine', 'mr'], vide: ['blank3', 'fertile', 'secours'],
    pacte: ['heal', 'herboriste', 'medic', 's', 'rs'], lien: ['fam', 's', 'rs', 'ange'], forgevive: ['big'], eternel: ['sablier', 'elan', 'sangfroid', 'm'],
    frenesie: ['atk3', 'echo', 'hydre', 'maitre', 'dbl'], soif: ['atk3', 'berserk', 'tranchant', 'premier', 'dbl']};
  /* Trait de classe : une règle toujours active, propre à la classe du héros (run.cls). Les traits qui parlent du familier ont un effet de rechange sans familier. */
  const TRAITS = {
    g: {name: ['Guerrier', 'Warrior'], desc: ['Ta première Épée de chaque tour gagne 1 point.', 'Your first Sword each turn gains 1 point.']},
    r: {name: ['Rôdeur', 'Ranger'], desc: ['La moitié du Bouclier qu’il te reste est gardée au tour suivant.', 'Half of your leftover Shield carries over to the next turn.']},
    m: {name: ['Moine', 'Monk'], desc: ['1 Relance de plus à chaque tour.', '1 more Reroll every turn.']},
    s: {name: ['Soigneur', 'Healer'], desc: ['Les faces du dé de ton familier gagnent 1 point. Sans familier : tes Soins gagnent 1 point.', 'Your familiar’s die faces gain 1 point. Without a familiar: your Heals gain 1 point.']},
    gm: {name: ['Templier', 'Templar'], desc: ['Quand un coup est bloqué en entier, l’attaquant perd la valeur d’une Épée de 2 points.', 'When a hit is fully blocked, the attacker loses the value of a 2-point Sword.']},
    gs: {name: ['Paladin', 'Paladin'], desc: ['Un Bouclier posé sur un allié protège aussi l’autre, à moitié. Sans familier : tu commences chaque tour avec un Bouclier de 1 point.', 'A Shield placed on one ally also protects the other, by half. Without a familiar: you start every turn with a 1-point Shield.']},
    gr: {name: ['Lame du Col', 'Blade of the Pass'], desc: ['Sur tes dés, une face de 1 point vaut 2 points.', 'On your dice, a 1-point face counts as 2 points.']},
    mr: {name: ['Ombre', 'Shadow'], desc: ['Le Poison que tu poses agit une fois tout de suite.', 'The Poison you apply acts once right away.']},
    rs: {name: ['Druide', 'Druid'], desc: ['Une fois par combat, ton familier se relève avec la moitié de sa vie. Sans familier : tes Soins gagnent 1 point.', 'Once per fight, your familiar gets back up at half health. Without a familiar: your Heals gain 1 point.']},
    ms: {name: ['Sage', 'Sage'], desc: ['Une fois par tour, tu choisis la face d’un de tes dés au lieu de la lancer.', 'Once per turn, you choose the face of one of your dice instead of rolling it.']}
  };
  /* Équipement du héros → Arène. Les chiffres de la fiche ne rendent pas le combat plus facile (les ennemis se règlent sur le héros) :
     l'avantage de l'équipement passe seulement par ces bonus, volontairement plafonnés.
     Arme : une face spéciale à la place d'une face vide du premier dé (+1 point à la rareté Légendaire).
     Gemmes serties : chacune est une Rune de départ, en plus des Runes à gagner (12.194.0 : elle ne prend plus la place d'une récompense). Armure : Bouclier (ou Relance, armure légère) au premier tour de chaque combat. Anneau : vie max. Maîtrise : le dé de classe. */
  const WFACE = {heavy: F('all', 1), daggers: F('dbl', 1), spear: F('prc', 2), bow: F('atk', 2), staff: F('psn', 2), shield: F('def', 2)};
  const GEM_RUNE = {crit: 'premier', bleed: 'fiole', burn: 'tranchant', vamp: 'vampire'};
  const rb = r => (r >= 4 ? 1 : 0);
  function gearFx(gear, mastery) {
    const g = gear || {}, out = {face: null, runes: [], shield: 0, rolls1: 0, hp: 0, mast: Math.max(0, Math.min(5, mastery | 0))};
    if (g.weapon && WFACE[g.weapon.t]) { const f = WFACE[g.weapon.t]; out.face = F(f.k, f.v + rb(g.weapon.r | 0)); (g.weapon.gems || []).forEach(x => { const id = GEM_RUNE[x && x.k]; if (id && !out.runes.includes(id)) out.runes.push(id); }); }
    if (g.armor) { const r = rb(g.armor.r | 0); if (g.armor.wt === 'h') out.shield = 2 + r; else if (g.armor.wt === 'm') out.shield = 1 + r; else out.rolls1 = 1 + r; }
    if (g.ring) out.hp = .01 * (Math.max(0, Math.min(4, g.ring.r | 0)) + 1);
    /* 12.102.0 : bonus chiffrés de l'équipement, des enchantements, des talents de combat, du titre, du familier et de la bénédiction (RuneliftV2.gearFx + addFx), bornés.
       Les ennemis ne les suivent pas : c'est de la vraie puissance en plus. dmg, crit, brk, first → Épées et Fauchages ; parry, shield0 → Boucliers ; heal → Soins ; poison, bleed → Poison ; pay → Or de fin de run.
       12.131.0 : dodge → Esquive (les coups ennemis font moins de dégâts au héros, dr) ; fam → dés et PV du familier ; cdm → la face de l'arme gagne 1 point. */
    if (g.fx && typeof g.fx === 'object') { const x = g.fx, n = k => +x[k] || 0, cl = (v, lo, hi) => Math.round(Math.max(lo, Math.min(hi, v)) * 1000) / 1000;
      out.hp = cl(n('hp'), -.3, .5); out.rolls1 = Math.max(-1, Math.min(3, out.rolls1 + Math.round(n('roll1'))));
      out.mul = {atk: 1 + cl(n('dmg') + n('crit') * .5 + n('brk') * .1 + (x.first ? .03 : 0), -.3, .5), def: 1 + cl(n('parry') + n('shield0'), -.3, .6), heal: 1 + cl(n('heal'), -.3, .5), psn: 1 + cl((n('poison') + n('bleed')) / 100, 0, .5)};
      out.pay = cl(n('pay'), 0, .5); out.dr = cl(n('dodge'), 0, .15); out.mul.fam = 1 + cl(n('fam'), 0, .5);
      if (out.face && n('cdm') > 0) out.face = F(out.face.k, out.face.v + 1); }
    return out;
  }
  /* Runes disponibles dès la première run ; les autres se débloquent par les Exploits */
  const BASE_RUNES = ['tranchant', 'rempart', 'herboriste', 'faux', 'fiole', 'sablier', 'elan', 'garde', 'epines', 'vampire', 'premier', 'moisson',
    /* 12.194.0 : 6 combos ouvertes dès la première run, et 5 légendaires (les 6 autres viennent des Exploits) */
    'echo', 'jumeaux', 'berserk', 'toxine', 'bourreau', 'maitre', 'tempete', 'hydre', 'egide', 'frenesie', 'soif'];
  /* Styles : les 3 premiers dés du héros (le 4e est le dé de classe, le 5e celui du familier) */
  const STYLES = {
    equilibre: {dice: ['lame', 'lame', 'garde'], name: ['Équilibré', 'Balanced'], desc: ['Deux dés de lame, un dé de garde. Le style de départ.', 'Two blade dice, one guard die. The starting style.']},
    gardien: {dice: ['lame', 'garde', 'pavois'], name: ['Gardien', 'Guardian'], desc: ['Un seul dé de lame, deux dés de défense avec du Soin. Lent mais solide.', 'A single blade die, two defence dice with Healing. Slow but sturdy.']},
    berserker: {dice: ['lame', 'lame', 'hache'], name: ['Berserker', 'Berserker'], desc: ['Aucun dé de garde : trois dés d’attaque, dont une hache qui fauche.', 'No guard die: three attack dice, including an axe that cleaves.']},
    venin: {dice: ['lame', 'venin', 'garde'], name: ['Empoisonneur', 'Poisoner'], desc: ['Un dé de venin à la place d’une lame : le Poison s’empile tour après tour.', 'A venom die instead of a blade: Poison stacks up turn after turn.']},
    parieur: {dice: ['pari', 'pari', 'garde'], name: ['Parieur', 'Gambler'], desc: ['Deux dés à 3 faces vides et 3 faces énormes. Tout ou rien.', 'Two dice with 3 blank faces and 3 huge faces. All or nothing.']}
  };
  /* Paliers de difficulté : chaque Palier garde les règles des précédents et en ajoute une. Gagner une run à un Palier ouvre le suivant. */
  const TIERS = [
    {name: ['Palier 0', 'Tier 0'], rule: ['Les règles de base.', 'The base rules.']},
    {name: ['Palier 1', 'Tier 1'], rule: ['Les ennemis ont 12 % de vie en plus.', 'Enemies have 12% more health.'], hp: 1.12},
    {name: ['Palier 2', 'Tier 2'], rule: ['Les ennemis frappent 10 % plus fort.', 'Enemies hit 10% harder.'], dmg: 1.1},
    {name: ['Palier 3', 'Tier 3'], rule: ['Tu récupères moins de vie entre deux combats (15 % au lieu de 25 %).', 'You recover less health between fights (15% instead of 25%).'], rest: .15},
    {name: ['Palier 4', 'Tier 4'], rule: ['Les Boss ont 30 % de vie en plus.', 'Bosses have 30% more health.'], bossHp: 1.3},
    {name: ['Palier 5', 'Tier 5'], rule: ['Les ennemis visent ton familier une fois sur deux.', 'Enemies aim at your familiar half the time.'], famAim: .5},
    {name: ['Palier 6', 'Tier 6'], rule: ['Tu n’as que 2 Relances au premier tour de chaque combat.', 'You only get 2 Rerolls on the first turn of each fight.'], firstRolls: -1},
    {name: ['Palier 7', 'Tier 7'], rule: ['Les récompenses proposent 2 choix au lieu de 3.', 'Rewards offer 2 choices instead of 3.'], offer: 2},
    {name: ['Palier 8', 'Tier 8'], rule: ['Les ennemis ont encore 15 % de vie et 10 % de dégâts en plus.', 'Enemies get another 15% health and 10% damage.'], hp: 1.15, dmg: 1.1},
    {name: ['Palier 9', 'Tier 9'], rule: ['Les Élites et les Boss gagnent 15 % de force à chaque tour qui passe.', 'Elites and Bosses gain 15% power every turn that passes.'], rage: .15},
    {name: ['Palier 10', 'Tier 10'], rule: ['Cauchemar : le Boss final vient avec deux Élites.', 'Nightmare: the final Boss comes with two Elites.'], finalPack: 1}
  ];
  /* Règles cumulées d'un Palier */
  function tierMods(tier) {
    const m = {hp: 1, dmg: 1, rest: null, bossHp: 1, famAim: null, firstRolls: 0, offer: 3, rage: 0, finalPack: 0};
    for (let k = 0; k <= Math.min(TIERS.length - 1, tier || 0); k++) { const T = TIERS[k]; if (k) m.hp *= 1 + TUNE.tierHp; /* 12.137.0 : chaque Palier ajoute aussi un peu de vie aux ennemis */ if (T.hp) m.hp *= T.hp; if (T.dmg) m.dmg *= T.dmg; if (T.rest != null) m.rest = T.rest; if (T.bossHp) m.bossHp *= T.bossHp; if (T.famAim != null) m.famAim = T.famAim; if (T.firstRolls) m.firstRolls += T.firstRolls; if (T.offer) m.offer = T.offer; if (T.rage) m.rage += T.rage; if (T.finalPack) m.finalPack = 1; }
    return m;
  }
  const REST = {heal: .25, fam: .5, boss: 1};

  const clone = x => JSON.parse(JSON.stringify(x));
  /* Tirage reproductible : l'état porte sa graine. */
  const rnd = s => { s.seed = (s.seed + 0x6D2B79F5) | 0; let t = s.seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  /* Nom et image de chaque ennemi (repris de l'ancien Donjon, 12.102.0) et nom des biomes */
  const FOE_INFO = {loup: {name: ['Loup des cendres', 'Ash wolf'], art: 'mob_loup_c'}, araignee: {name: ['Araignée runique', 'Runic spider'], art: 'mob_araignee_c'}, spectre: {name: ['Spectre affamé', 'Starving specter'], art: 'mob_spectre_c'}, golem: {name: ['Golem de givre', 'Frost golem'], art: 'mob_golem_c'}, sentinelle: {name: ['Sentinelle de fer', 'Iron sentinel'], art: 'mob_sentinelle_c'}, revenant: {name: ['Revenant du Givre', 'Frost revenant'], art: 'enemy_givre_revenant_c'}, stalker: {name: ['Stalker Boréal', 'Boreal stalker'], art: 'enemy_givre_stalker_c'}, pyromancien: {name: ['Pyromancien de Cendre', 'Ash pyromancer'], art: 'enemy_forge_pyromancien_c'}, golem_laitier: {name: ['Golem de Laitier', 'Slag golem'], art: 'enemy_forge_golem_c'}, eclat: {name: ['Éclat Mnémonique', 'Mnemonic shard'], art: 'enemy_neant_eclat_c'}, acolyte: {name: ['Acolyte du Vide', 'Void acolyte'], art: 'enemy_neant_acolyte_c'}, chevalier: {name: ['Chevalier d’obsidienne', 'Obsidian knight'], art: 'elite_chevalier_c'}, hydre: {name: ['Hydre des brumes', 'Mist hydra'], art: 'elite_hydre_c'}, alchimiste: {name: ['Alchimiste fou', 'Mad alchemist'], art: 'elite_alchimiste_c'}, sentinelle_glace: {name: ['Sentinelle de Glace', 'Ice sentinel'], art: 'enemy_givre_sentinelle_c'}, forgeron: {name: ['Forgeron des Cendres', 'Ash smith'], art: 'enemy_forge_forgeron_c'}, medusa: {name: ['Méduse Pétrifiante', 'Petrifying Medusa'], art: 'boss_medusa_c'}, givrefer: {name: ['Seigneur Givre-Fer', 'Lord Frost-Iron'], art: 'boss_givrefer_c'}, devoreur: {name: ['Dévoreur de Runes', 'Rune devourer'], art: 'boss_devoreur_c'}, colosse: {name: ['Colosse de la Forge', 'Forge colossus'], art: 'boss_colosse_c'}, gardien_astral: {name: ['Gardien Astral', 'Astral guardian'], art: 'enemy_neant_gardien_c'}, blizzard: {name: ['Seigneur du Blizzard', 'Lord of the Blizzard'], art: 'boss_givre_blizzard_c'}, reine_givre: {name: ['Reine du Givre Éternel', 'Queen of Eternal Frost'], art: 'boss_givre_reine_c'}, ignis: {name: ['Maître-Fondeur Ignis', 'Master Smelter Ignis'], art: 'boss_forge_ignis_c'}, titan_enclume: {name: ['Titan de l’Enclume', 'Anvil titan'], art: 'boss_forge_titan_c'}, leviathan: {name: ['Léviathan du Vide', 'Void leviathan'], art: 'boss_neant_leviathan_c'}, archonte: {name: ['Archonte du Néant', 'Void archon'], art: 'boss_neant_archonte_c'}, rat: {name: ['Rat des cryptes', 'Crypt rat'], art: 'mob_rat_c'}, garde_os: {name: ['Garde d’os', 'Bone guard'], art: 'mob_garde_os_c'}, nuee: {name: ['Nuée runique', 'Rune bats'], art: 'mob_nuee_c'}, fossoyeur: {name: ['Fossoyeur', 'Gravedigger'], art: 'elite_fossoyeur_c'}, harpie: {name: ['Harpie de givre', 'Frost harpy'], art: 'enemy_givre_harpie_c'}, esprit_glace: {name: ['Esprit de glace', 'Ice wisp'], art: 'enemy_givre_esprit_c'}, yeti: {name: ['Yéti des cryptes', 'Crypt yeti'], art: 'enemy_givre_yeti_c'}, sorciere: {name: ['Sorcière du blizzard', 'Blizzard witch'], art: 'enemy_givre_sorciere_c'}, diablotin: {name: ['Diablotin de braise', 'Ember imp'], art: 'enemy_forge_diablotin_c'}, molosse: {name: ['Molosse de lave', 'Lava hound'], art: 'enemy_forge_molosse_c'}, automate: {name: ['Automate rouillé', 'Rusted automaton'], art: 'enemy_forge_automate_c'}, chaines: {name: ['Maître des chaînes', 'Chain master'], art: 'enemy_forge_chaines_c'}, oeil: {name: ['Œil du Vide', 'Void eye'], art: 'enemy_neant_oeil_c'}, ombre: {name: ['Ombre rampante', 'Creeping shade'], art: 'enemy_neant_ombre_c'}, creux: {name: ['Chevalier creux', 'Hollow knight'], art: 'enemy_neant_creux_c'}, oracle: {name: ['Oracle du Néant', 'Void oracle'], art: 'enemy_neant_oracle_c'}};
  const BIOME_NAMES = {catacombes: ['Les Catacombes Runiques', 'The Runic Catacombs'], givre: ['La Crypte de Givre', 'The Frost Crypt'], forge: ['La Forge Abyssale', 'The Abyssal Forge'], neant: ['Le Sanctuaire du Néant', 'The Void Sanctuary']};
  /* Fiche du héros (12.102.0, reprise de l'ancien Donjon) : PV selon le niveau et l'Endurance, dégâts de base selon l'arme et son attribut, Parade en part des PV */
  function playerStats({level = 1, endurance = 0, weaponBonus = 0, power = 0, classKey = 'g', familiar = null, famPow = 1} = {}) {
    const base = 100 + Math.max(1, +level || 1) * 4 + Math.max(0, +endurance || 0) * 2;
    return {maxHp: base, baseDmg: 20 + Math.max(0, Math.min(15, Math.round((+weaponBonus || 0) * 40 + (+power || 0) * .2))), parry: Math.round(base * .13), classKey: TRAITS[classKey] ? classKey : 'g',
      familiar: ['damage', 'heal', 'break'].includes(familiar) ? familiar : familiar === 'breakDmg' ? 'break' : null, famPow: Math.max(1, Math.min(2, +famPow || 1))};
  }
  /* Expédition de raid (12.102.0) : une run courte, 4 combats du Donjon puis le boss de raid seul. Le boss ne meurt pas : on compte les dégâts faits en RAID.turns tours. */
  const RAID = {stages: 5, turns: 5, mark: .2};
  const stagesOf = run => run && run.raid ? RAID.stages : STAGES;
  const pick = (s, n) => Math.min(n - 1, Math.floor(rnd(s) * n));
  const draw = (s, list, n) => { const pool = list.slice(), out = []; while (out.length < n && pool.length) out.push(pool.splice(pick(s, pool.length), 1)[0]); return out; };

  /* stats : {maxHp, baseDmg, parry, classKey, familiar: 'damage'|'heal'|'break'|null, famPow} tirés de la fiche du héros */
  function newRun({stats, seed = 1, tier = 0, style = 'equilibre', unlocked = null, daily = null, gear = null, mastery = 0, raid = null, deck = null}) {
    const fam = stats.familiar && DICE['fam_' + stats.familiar] ? stats.familiar : null, clsKey = TRAITS[stats.classKey] ? stats.classKey : 'g', clsDie = 'cls_' + clsKey, gx = gearFx(daily ? null : gear, daily ? 0 : mastery);
    const unit = {atk: Math.max(1, Math.round(stats.baseDmg / 2)), def: Math.max(1, Math.round(stats.parry / 2)), heal: Math.max(1, Math.round(stats.maxHp * .05))};
    const hp = Math.round(stats.maxHp * (1 + gx.hp)), allies = [{id: 'hero', hp, maxHp: hp}];
    if (fam) { const m = Math.max(1, Math.round(stats.maxHp * .4 * (stats.famPow || 1) * ((gx.mul && gx.mul.fam) || 1))); allies.push({id: 'fam', hp: m, maxHp: m, kind: fam}); }
    const st = STYLES[style] ? style : 'equilibre', ids = [...STYLES[st].dice, clsDie, fam ? 'fam_' + fam : 'solo'];
    const dice = ids.map(id => ({id, owner: id.startsWith('fam_') ? 'fam' : 'hero', faces: clone(DICE[id].faces)}));
    /* Arme : sa face prend la place d'une face vide du premier dé */
    if (gx.face) { const k = dice[0].faces.findIndex(f => f.k === 'blank'); dice[0].faces[k < 0 ? 5 : k] = {...gx.face, w: 1}; }
    /* Maîtrise de classe : Aguerri (2) puis Maître (4) donnent chacun 1 point à la face la plus faible du dé de classe */
    for (const lv of [2, 4]) if (gx.mast >= lv) { const fs = dice[3].faces.filter(f => f.k !== 'blank'); if (fs.length) fs.reduce((a, f) => f.v < a.v ? f : a).v++; }
    const base = {seed: seed | 0}, biomes = draw(base, ['givre', 'forge', 'neant'], 3);
    return {seed: base.seed, rid: base.seed, biomes, stage: 0, tier: raid ? 0 : Math.max(0, Math.min(TIERS.length - 1, tier | 0)), style: st, unlocked: unlocked ? unlocked.slice() : null, ...(daily ? {daily} : {}), cls: clsKey, baseHp: stats.maxHp, gx: {shield: gx.shield, rolls1: gx.rolls1, start: gx.runes.slice(), ...(gx.mul ? {mul: gx.mul} : {}), ...(gx.pay ? {pay: gx.pay} : {}), ...(gx.dr ? {dr: gx.dr} : {})}, unit, allies, dice, runes: [...new Set([...gx.runes, ...(raid && Array.isArray(deck) ? deck : [])])].filter(id => RUNES[id]), over: null, pending: null,
      ...(raid ? {raid: {boss: FOES[raid.boss] ? raid.boss : 'colosse', relays: (raid.relays || []).filter(k => k === 'poi' || k === 'mar'), broken: !!raid.broken, weak: raid.weak === 'psn' ? 'psn' : 'hit'}} : {}),
      stats: {turns: 0, kills: 0, heals: 0, psnKills: 0, fullBlocks: 0, famKo: 0, maxPts: 0, maxKillsTurn: 0, allDice: 0, cleanFights: 0, eliteKills: 0, lowWins: 0, clutch: 0}};
  }
  const has = (c, id) => (c.runes || []).includes(id);
  const ally = (c, id) => c.allies.find(a => a.id === id);
  const alive = list => list.filter(x => x.hp > 0);
  const face = d => d.faces[d.side];
  /* Points d'une face, bonus des Runes compris (d : le dé qui la porte, pour la Meute) */
  function points(c, f, d) {
    if (f.k === 'blank') return 0;
    let v = f.v; const sword = !!KINDS[f.k].sword, fam = c.allies && c.allies.some(a => a.id === 'fam');
    if (c.cls === 'gr' && v === 1 && !(d && d.owner === 'fam')) v = 2;
    const b = B(f.k);
    if (sword && has(c, 'tranchant')) v++;
    if (sword && has(c, 'berserk')) v += 2;
    if (sword && has(c, 'duel') && c.foes && alive(c.foes).length === 1) v++;
    if ((c.cls === 's' || c.cls === 'rs') && !fam && b === 'heal') v++;
    if (c.cls === 's' && d && d.owner === 'fam') v++;
    if (b === 'def' && has(c, 'berserk')) v = Math.max(0, v - 1);
    if (d && has(c, 'jumeaux') && c.dice && c.dice.some(x => x !== d && !x.out && !x.stone && x.side != null && d.side != null && x.faces[x.side].k === f.k && x.faces[x.side].v === f.v && d.faces[d.side] === f)) v++;
    if (b === 'def' && has(c, 'rempart')) v++;
    if (b === 'heal' && has(c, 'herboriste')) v++;
    if (b === 'all' && has(c, 'faux')) v++;
    if (b === 'all' && has(c, 'tempete')) v++;
    if (b === 'psn' && has(c, 'fiole')) v++;
    if (b === 'psn' && has(c, 'contagion')) v++;
    if ((sword || b === 'all') && has(c, 'colere') && c.allies) { const h = ally(c, 'hero'); if (h && h.hp < h.maxHp / 2) v++; }
    return v;
  }
  const amount = (c, f, d) => { const b = B(f.k), k = b === 'def' ? 'def' : b === 'heal' ? 'heal' : 'atk', G = c.gx && c.gx.mul, m = (G ? G[b === 'psn' ? 'psn' : k] || 1 : 1) * (G && d && d.owner === 'fam' ? G.fam || 1 : 1); return Math.round(points(c, f, d) * c.unit[k] * m); };
  /* 12.131.0 : Esquive : un coup ennemi sur le héros perd la part c.gx.dr (au moins 1 dégât) */
  const hitOn = (c, id, dmg) => id === 'hero' && c.gx && c.gx.dr > 0 && dmg > 0 ? Math.max(1, Math.round(dmg * (1 - c.gx.dr))) : dmg;

  function waveFor(run) {
    if (run.raid && run.stage >= RAID.stages - 1) return [run.raid.boss];
    const plan = PLAN[run.stage % PLAN.length], used = [], B = BIOMES[biomeAt(run, run.stage)], home = B === BIOMES.catacombes;
    /* hors des Catacombes : 2 ennemis sur 3 sont du biome, 1 sur 3 vient des Catacombes ; les Élites du biome d'abord */
    const mobs = home ? B.mob : [...B.mob, ...B.mob, ...BIOMES.catacombes.mob.slice(0, 2)], elites = home ? B.elite : [...B.elite, ...BIOMES.catacombes.elite];
    const one = pool => { const left = pool.filter(id => !used.includes(id)), from = left.length ? left : pool, id = from[pick(run, from.length)]; used.push(id); return id; };
    const w0 = plan.w === 'Zem' && tierMods(run.tier).finalPack ? 'Zee' : plan.w, w = run.route === 'elite' ? w0.replace('m', 'e') : w0; /* porte « Élite » : un ennemi normal devient une Élite */
    return w.split('').map(ch => ch === 'm' ? mobs[pick(run, mobs.length)] : ch === 'e' ? (home ? one(elites) : used.includes(B.elite[0]) ? one(elites) : (used.push(B.elite[0]), B.elite[0])) : one(B.boss));
  }
  function intentFor(c, foe) {
    const def = FOES[foe.id], p = def.pat[(c.turn - 1 + foe.off) % def.pat.length], fam = ally(c, 'fam');
    const tm = tierMods(c.tier), rage = tm.rage && foe.tier !== 'mob' ? 1 + tm.rage * (c.turn - 1) : 1, up = scaleAt(c.stage).dmg * tm.dmg, sc = up * TUNE.dmg * (foe.pow || 1) * (foe.ed || 1) * rage;
    const target = p.both ? 'both' : fam && fam.hp > 0 && rnd(c) < (tm.famAim != null ? tm.famAim : TUNE.famAim) ? 'fam' : 'hero';
    const raw = p.d ? Math.max(1, Math.round(p.d * c.heroMax * sc)) : 0;
    return {dmg: target === 'hero' ? hitOn(c, 'hero', raw) : raw, hits: p.h || 1, guard: p.g ? p.g * c.unit.atk : 0, wait: !!p.wait, target,
      psn: p.psn ? Math.max(1, Math.round(p.psn * c.heroMax * up)) : 0, steal: !!p.steal, heal: p.heal || 0, buff: p.buff || 0, stone: p.stone || 0, chill: p.chill || 0};
  }
  function rollAll(c) { c.dice.forEach(d => { const o = ally(c, d.owner); d.used = false; d.lock = false; d.stone = false; d.out = !(o && o.hp > 0); d.side = pick(c, 6); }); }
  function startTurn(c, ev) {
    const hero = ally(c, 'hero'), fam0 = ally(c, 'fam'), keep = c.cls === 'r' ? Math.floor((hero.shield || 0) / 2) : 0, gx = c.gx || {};
    c.allies.forEach(a => { a.shield = 0; });
    hero.shield = keep + (has(c, 'garde') ? c.unit.def : 0) + (c.cls === 'gs' && !fam0 ? c.unit.def : 0) + (c.turn === 1 ? (gx.shield || 0) * c.unit.def : 0);
    alive(c.foes).forEach(f => { f.intent = intentFor(c, f); f.guard = f.intent.guard; });
    c.phase = 'roll'; c.first = {atk: false, use: false, swords: 0, kills: 0, set: false};
    c.rolls = Math.max(0, ROLLS + (c.cls === 'm' ? 1 : 0) + (c.turn === 1 ? gx.rolls1 || 0 : 0) + (c.harvest || 0) + (has(c, 'sablier') ? 1 : 0) + (has(c, 'eternel') ? 1 : 0) + (c.turn === 1 && has(c, 'elan') ? 2 : 0) + (c.turn === 1 ? tierMods(c.tier).firstRolls : 0) + (c.saved || 0) - (c.chill || 0)); c.rollsMax = c.rolls; c.chill = 0; c.harvest = 0; c.saved = 0;
    rollAll(c);
    /* Pétrification annoncée au tour d'avant : n dés au hasard ne peuvent être ni relancés ni joués */
    if (c.stoneNext > 0) { const live = c.dice.map((d, k) => d.out ? -1 : k).filter(k => k >= 0); draw(c, live, c.stoneNext).forEach(k => { c.dice[k].stone = true; }); if (ev) ev.push({t: 'stone', n: c.stoneNext}); }
    c.stoneNext = 0;
  }
  function startFight(run) {
    const r = {seed: run.seed, stage: run.stage, tier: run.tier, biomes: run.biomes, raid: run.raid, route: run.route}, ids = waveFor(r), plan = PLAN[run.stage % PLAN.length], sc = scaleAt(run.stage), tm = tierMods(run.tier);
    const c = {seed: r.seed, stage: run.stage, biome: biomeAt(run, run.stage), tier: run.tier || 0, cls: run.cls || 'g', gx: run.gx || {}, druid: false, harvest: 0, boss: !!plan.boss, st: {hp0: run.allies[0].hp, lost: 0, heals: 0, psnKills: 0, fullBlocks: 0, famKo: 0, maxPts: 0, maxKillsTurn: 0, allDice: 0, eliteKills: 0, low: false}, ange: false, turn: 1, unit: run.unit, heroMax: run.baseHp || run.allies[0].maxHp, over: null, runes: run.runes.slice(), kills: 0, phenix: false, chill: 0, stoneNext: 0,
      allies: run.allies.map(a => ({...a, shield: 0, psn: 0, psnT: 0})), dice: clone(run.dice),
      foes: ids.map((id, n) => ({id, tier: FOES[id].tier, n, off: n, hp: Math.max(1, Math.round(FOES[id].hp * run.unit.atk * sc.hp * TUNE.hp * tm.hp * (FOES[id].tier === 'boss' ? tm.bossHp : 1) * (plan.small ? TUNE.small : 1) * (run.route === 'elite' ? TUNE.eliteHp : 1))), guard: 0, psn: 0, pow: 1, ...(run.route === 'elite' ? {ed: TUNE.eliteDmg} : {})}))}; /* 12.197.0 : force de la porte Élite à part (ed), sans le badge « plus fort » */
    c.foes.forEach(f => { f.maxHp = f.hp; });
    /* Boss de raid : vie « infinie », dégâts comptés (hit = coups, psn = Poison) ; relais laissés par la guilde : Poison au départ, Marque = +20 % au premier tour */
    if (run.raid && run.stage >= RAID.stages - 1) { const f = c.foes[0]; f.hp = f.maxHp = 1e7; f.raid = 1; c.boss = true; c.raid = {turns: RAID.turns, hit: 0, psn: 0, weak: run.raid.weak, broken: run.raid.broken, relays: run.raid.relays.slice(), mark: run.raid.relays.includes('mar')}; if (run.raid.relays.includes('poi')) f.psn = 2 * run.unit.atk; }
    startTurn(c, null);
    return c;
  }
  /* Ce qu'un dé peut viser en ce moment : liste de cibles ('f0', 'f1'… ou 'hero', 'fam'), [] s'il ne se joue pas, ['*'] s'il se joue sans cible */
  function targets(c, k) {
    const d = c.dice[k]; if (!d || d.used || d.out || d.stone || c.over || c.phase !== 'use') return [];
    const t = face(d).k === 'blank' && has(c, 'secours') ? 'ally' : KINDS[face(d).k].target;
    if (t === 'foe') return alive(c.foes).map(f => 'f' + f.n);
    if (t === 'ally') return alive(c.allies).map(a => a.id);
    return t === 'none' ? ['*'] : [];
  }
  function hurtFoe(c, ev, f, dmg, why, pierce) {
    if (f.hp <= 0) return;
    if (f.raid && c.raid && c.raid.mark && c.turn === 1) dmg = Math.round(dmg * (1 + RAID.mark));
    const blocked = pierce ? 0 : Math.min(f.guard || 0, dmg), loss = Math.min(f.hp, dmg - blocked);
    if (f.raid && c.raid) c.raid[why === 'psn' ? 'psn' : 'hit'] += loss;
    f.guard = (f.guard || 0) - blocked; f.hp -= loss;
    ev.push({t: 'foeHurt', n: f.n, loss, blocked, why, hp: f.hp});
    if (why === 'atk' || why === 'all') c.st.maxPts = Math.max(c.st.maxPts, Math.floor(dmg / c.unit.atk));
    if (f.hp <= 0) { c.kills++; if (has(c, 'moisson')) c.harvest = (c.harvest || 0) + 1; if (why === 'psn') c.st.psnKills++; if (f.tier !== 'mob') c.st.eliteKills++; if (c.first) { c.first.kills++; c.st.maxKillsTurn = Math.max(c.st.maxKillsTurn, c.first.kills); } ev.push({t: 'foeDie', n: f.n});
      if (has(c, 'vampire')) { const h = ally(c, 'hero'), got = Math.min(h.maxHp - h.hp, 2 * c.unit.heal); if (h.hp > 0 && got > 0) { h.hp += got; ev.push({t: 'heal', id: 'hero', got, hp: h.hp, rune: 'vampire'}); } }
      if (has(c, 'contagion') && f.psn > 0) alive(c.foes).forEach(y => { y.psn += f.psn; ev.push({t: 'psn', n: y.n, total: y.psn, rune: 'contagion'}); }); }
  }
  function hurtAlly(c, ev, a, dmg, from, raw) {
    const blocked = raw ? 0 : Math.min(a.shield || 0, dmg), loss = Math.min(a.hp, dmg - blocked);
    a.shield = (a.shield || 0) - blocked; a.hp -= loss;
    ev.push({t: 'allyHurt', id: a.id, loss, blocked, from, hp: a.hp, psn: !!raw});
    if (a.id === 'hero') { c.st.lost += loss; if (a.hp > 0 && a.hp < a.maxHp / 2) c.st.low = true; }
    if (!raw && loss === 0 && blocked > 0) c.st.fullBlocks++;
    if (a.hp <= 0 && a.id === 'fam' && has(c, 'ange') && !c.ange) { c.ange = true; a.hp = 1; ev.push({t: 'ange'}); }
    if (a.hp <= 0 && a.id === 'fam' && c.cls === 'rs' && !c.druid) { c.druid = true; a.hp = Math.max(1, Math.round(a.maxHp / 2)); ev.push({t: 'revive', hp: a.hp}); }
    if (a.hp <= 0 && a.id === 'hero' && has(c, 'phenix') && !c.phenix) { c.phenix = true; a.hp = Math.max(1, Math.round(a.maxHp * .25)); ev.push({t: 'phenix', hp: a.hp}); }
    if (a.hp <= 0) { if (a.id === 'fam') c.st.famKo++; ev.push({t: a.id === 'hero' ? 'heroDie' : 'famKo'}); }
    return loss;
  }
  function checkEnd(c, ev) {
    if (c.over) return;
    if (ally(c, 'hero').hp <= 0) { c.over = 'lose'; ev.push({t: 'lose'}); }
    else if (!alive(c.foes).length) { c.over = 'win'; ev.push({t: 'win'}); }
  }
  const aims = (c, it) => { const fam = ally(c, 'fam'), up = fam && fam.hp > 0; return it.target === 'both' ? (up ? ['hero', 'fam'] : ['hero']) : [it.target === 'fam' && up ? 'fam' : 'hero']; };
  /* Prévision : ce que chaque allié va perdre à la fin du tour, Boucliers posés déduits (le poison passe à travers) */
  function incoming(c) {
    const out = {}; c.allies.forEach(a => { out[a.id] = {raw: 0, psn: a.hp > 0 && a.psnT > 0 ? a.psn : 0, loss: 0}; });
    alive(c.foes).forEach(f => { const it = f.intent; if (!it || !it.dmg) return; aims(c, it).forEach(id => { out[id].raw += (it.target === 'both' ? hitOn(c, id, it.dmg) : it.dmg) * it.hits; }); });
    c.allies.forEach(a => { const o = out[a.id]; o.loss = a.hp > 0 ? Math.min(a.hp, Math.max(0, o.raw - (a.shield || 0)) + o.psn) : 0; o.dead = a.hp > 0 && o.loss >= a.hp && !(a.id === 'hero' && has(c, 'phenix') && !c.phenix); });
    return out;
  }
  function enemyTurn(c, ev) {
    alive(c.foes).forEach(f => { if (f.psn > 0 && !c.over) hurtFoe(c, ev, f, f.psn, 'psn', true); });
    if (has(c, 'usure')) alive(c.foes).forEach(f => hurtFoe(c, ev, f, f.raid ? 2 * c.unit.atk : Math.max(1, Math.round(f.maxHp * .04)), 'usure', true));
    checkEnd(c, ev);
    if (!c.over) alive(c.allies).forEach(a => { if (a.psnT > 0 && a.psn > 0) { hurtAlly(c, ev, a, a.psn, -1, true); a.psnT--; if (a.psnT <= 0) a.psn = 0; } });
    checkEnd(c, ev);
    for (const f of c.foes) { if (c.over) break; if (f.hp <= 0) continue; const it = f.intent; if (!it) continue;
      let dealt = 0;
      if (it.dmg) { const who = aims(c, it); ev.push({t: 'foeAct', n: f.n, target: it.target});
        for (let h = 0; h < it.hits && !c.over && f.hp > 0; h++) { who.forEach(id => { const a = ally(c, id); if (a && a.hp > 0) { const sh = a.shield || 0, hit = it.target === 'both' ? hitOn(c, id, it.dmg) : it.dmg, got = hurtAlly(c, ev, a, hit, f.n); dealt += got; if (has(c, 'epines')) hurtFoe(c, ev, f, c.unit.atk, 'thorn', true); if (c.cls === 'gm' && got === 0 && sh >= hit) hurtFoe(c, ev, f, 2 * c.unit.atk, 'thorn', true); } }); checkEnd(c, ev); }
        if (it.psn && !c.over) who.forEach(id => { const a = ally(c, id); if (a && a.hp > 0) { a.psn = Math.max(a.psn || 0, it.psn); a.psnT = TUNE.psnTurns; ev.push({t: 'allyPsn', id, n: a.psn}); } }); }
      if (c.over || f.hp <= 0) continue;
      if (it.steal && dealt > 0) { const got = Math.min(f.maxHp - f.hp, dealt); if (got > 0) { f.hp += got; ev.push({t: 'foeHeal', n: f.n, got, hp: f.hp}); } }
      if (it.heal) { const x = alive(c.foes).slice().sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0], got = Math.min(x.maxHp - x.hp, Math.round(x.maxHp * it.heal)); if (got > 0) { x.hp += got; ev.push({t: 'foeHeal', n: x.n, got, hp: x.hp, by: f.n}); } }
      if (it.buff) { f.pow = (f.pow || 1) + it.buff; ev.push({t: 'foeBuff', n: f.n, pow: f.pow}); }
      if (it.stone) c.stoneNext = (c.stoneNext || 0) + it.stone;
      if (it.chill) c.chill = (c.chill || 0) + it.chill;
    }
  }
  function toUse(c, ev) {
    if (has(c, 'sangfroid') && c.rolls > 0) { const h = ally(c, 'hero'); h.shield = (h.shield || 0) + c.rolls * c.unit.def; ev.push({t: 'shield', id: 'hero', total: h.shield, rune: 'sangfroid'}); }
    c.phase = 'use'; c.dice.forEach(d => { d.lock = false; });
    if (has(c, 'fertile')) { const n = c.dice.filter(d => !d.out && !d.stone && face(d).k === 'blank').length; if (n > 0) { const h = ally(c, 'hero'); h.shield = (h.shield || 0) + n * c.unit.def; ev.push({t: 'shield', id: 'hero', total: h.shield, rune: 'fertile'}); } }
    if (has(c, 'eternel') && c.rolls > 0) { c.saved = Math.min(5, c.rolls); ev.push({t: 'saved', n: c.saved}); }
    if (has(c, 'vide')) { const n = c.dice.filter(d => !d.out && !d.stone && face(d).k === 'blank').length, dmg = amount(c, F('atk', 2), null);
      for (let k = 0; k < n && alive(c.foes).length; k++) { ev.push({t: 'vide'}); alive(c.foes).forEach(x => hurtFoe(c, ev, x, dmg, 'all')); } checkEnd(c, ev); }
  }
  /* Applique l'effet d'un dé joué (appelé deux fois avec la Rune Écho) */
  function apply(c, ev, d, f, to, n) {
    if (KINDS[f.k].sword) { const x = c.foes[+to.slice(1)]; if (!x || x.hp <= 0) return; const hp0 = x.hp, all0 = c.foes.reduce((s0, y) => s0 + Math.max(0, y.hp), 0), fz = Math.min(TUNE.frenzy, Math.pow(1.5, c.first.fz || 0));
      for (let h = 0; h < (f.k === 'dbl' ? 2 : 1) && x.hp > 0; h++) { let dmg = n; const calc = [];
        /* 12.194.0 : chaque bonus est noté (calc) pour montrer le calcul des gros coups */
        if (c.cls === 'g' && !c.first.atk) { dmg += c.unit.atk; calc.push(['+', c.unit.atk, 'g']); }
        if (has(c, 'chasseur') && x.tier !== 'mob') { dmg += c.unit.atk; calc.push(['+', c.unit.atk, 'chasseur']); }
        if (has(c, 'premier') && !c.first.atk) { dmg *= 2; calc.push(['×', 2, 'premier']); }
        if (has(c, 'bourreau') && x.hp < x.maxHp / 2) { dmg = Math.round(dmg * 1.5); calc.push(['×', 1.5, 'bourreau']); }
        if (has(c, 'toxine') && x.psn > 0) { dmg = Math.round(dmg * 1.3); calc.push(['×', 1.3, 'toxine']); }
        if (has(c, 'frenesie') && fz > 1) { dmg = Math.round(dmg * fz); calc.push(['×', Math.round(fz * 100) / 100, 'frenesie']); }
        if (calc.some(q => q[0] === '×')) ev.push({t: 'calc', n: x.n, base: n, calc, total: dmg});
        c.first.atk = true; c.first.swords++; const pierce = f.k === 'prc' || has(c, 'perce');
        if (has(c, 'maitre') && c.first.swords === 3) { ev.push({t: 'maitre'}); alive(c.foes).forEach(y => hurtFoe(c, ev, y, dmg, 'atk', pierce)); }
        else hurtFoe(c, ev, x, dmg, 'atk', pierce); }
      /* Faces spéciales : Lame venimeuse (Poison de la moitié), Lame vampire (le lanceur récupère la moitié des dégâts faits) */
      if (f.k === 'vpn' && x.hp > 0) { x.psn += Math.max(c.unit.atk, Math.round(n / 2)); ev.push({t: 'psn', n: x.n, total: x.psn}); }
      if (f.k === 'vmp') { const a = ally(c, d.owner), got = a && a.hp > 0 ? Math.min(a.maxHp - a.hp, Math.round((hp0 - Math.max(0, x.hp)) / 2)) : 0; if (got > 0) { a.hp += got; ev.push({t: 'heal', id: a.id, got, hp: a.hp}); } }
      c.first.fz = (c.first.fz || 0) + 1;
      if (has(c, 'soif')) { const h = ally(c, 'hero'), dealt = all0 - c.foes.reduce((s0, y) => s0 + Math.max(0, y.hp), 0), got = h && h.hp > 0 ? Math.min(h.maxHp - h.hp, Math.round(dealt * .25)) : 0; if (got > 0) { h.hp += got; ev.push({t: 'heal', id: 'hero', got, hp: h.hp, rune: 'soif'}); } } }
    else if (f.k === 'blank') { const a = ally(c, to); a.shield = (a.shield || 0) + c.unit.def; ev.push({t: 'shield', id: to, total: a.shield, rune: 'secours'}); }
    else if (B(f.k) === 'all') { for (let h = 0; h < (has(c, 'tempete') ? 2 : 1) && alive(c.foes).length; h++) { if (h) ev.push({t: 'tempete'}); alive(c.foes).forEach(x => hurtFoe(c, ev, x, n, 'all')); }
      if (f.k === 'fpn') { const p = Math.round(c.unit.atk * ((c.gx && c.gx.mul && c.gx.mul.psn) || 1)); alive(c.foes).forEach(x => { x.psn += p; ev.push({t: 'psn', n: x.n, total: x.psn}); }); } }
    else if (f.k === 'psn') { const x = c.foes[+to.slice(1)]; if (!x || x.hp <= 0) return; x.psn += n; ev.push({t: 'psn', n: x.n, total: x.psn}); if (c.cls === 'mr') hurtFoe(c, ev, x, n, 'psn', true); }
    else if (f.k === 'def') { const a = ally(c, to); a.shield = (a.shield || 0) + n; ev.push({t: 'shield', id: to, total: a.shield});
      if (c.cls === 'gs') { const o = c.allies.find(y => y.id !== to && y.hp > 0); if (o) { o.shield = (o.shield || 0) + Math.round(n / 2); ev.push({t: 'shield', id: o.id, total: o.shield, trait: 1}); } } }
    else if (B(f.k) === 'heal') { const a = ally(c, to), got = Math.min(a.maxHp - a.hp, n); a.hp += got; c.st.heals++; ev.push({t: 'heal', id: to, got, hp: a.hp}); if (has(c, 'medic')) { a.shield = (a.shield || 0) + Math.round(n / 2); ev.push({t: 'shield', id: to, total: a.shield, rune: 'medic'}); }
      if (f.k === 'hsh') { a.shield = (a.shield || 0) + Math.max(1, Math.round(points(c, f, d) * c.unit.def / 2)); ev.push({t: 'shield', id: to, total: a.shield}); }
      if (has(c, 'pacte') && alive(c.foes).length) { const dm = Math.round(points(c, f, d) * c.unit.atk * ((c.gx && c.gx.mul && c.gx.mul.atk) || 1)); ev.push({t: 'pacte'}); alive(c.foes).forEach(x => hurtFoe(c, ev, x, dm, 'all')); } }
  }
  function act(state, action) {
    const refuse = why => ({state, events: [], error: why});
    if (state.over) return refuse('over');
    const c = clone(state), ev = [], type = action && action.type;
    if (type === 'lock') { const d = c.dice[action.k]; if (c.phase !== 'roll' || !d || d.out || d.stone) return refuse('lock'); d.lock = !d.lock; return {state: c, events: [{t: 'lock', k: action.k, on: d.lock}]}; }
    if (type === 'roll') {
      if (c.phase !== 'roll' || c.rolls < 1) return refuse('rolls');
      const which = c.dice.map((d, k) => !d.lock && !d.out && !d.stone ? k : -1).filter(k => k >= 0); if (!which.length) return refuse('none');
      which.forEach(k => { c.dice[k].side = pick(c, 6); }); c.rolls--;
      ev.push({t: 'roll', which, left: c.rolls});
      return {state: c, events: ev};
    }
    if (type === 'set') { const d = c.dice[action.k]; if (c.cls !== 'ms' || c.phase !== 'roll' || c.first.set || !d || d.out || d.stone || !d.faces[action.side]) return refuse('set'); d.side = action.side; d.lock = true; c.first.set = true; return {state: c, events: [{t: 'set', k: action.k}]}; }
    if (type === 'done') { if (c.phase !== 'roll') return refuse('phase'); ev.push({t: 'done'}); toUse(c, ev); return {state: c, events: ev}; }
    if (type === 'use') {
      const k = action.k, d = c.dice[k], can = targets(c, k); if (!can.length) return refuse('die');
      const f = face(d), n = amount(c, f, d), to = can[0] === '*' ? '*' : action.to; if (!can.includes(to)) return refuse('target');
      d.used = true; ev.push({t: 'use', k, to, kind: f.k, n});
      const twice = has(c, 'echo') && !c.first.use, kills0 = c.kills; c.first.use = true;
      apply(c, ev, d, f, to, n);
      if (twice && alive(c.foes).length) { ev.push({t: 'echo', k}); apply(c, ev, d, f, to, n); }
      if (has(c, 'lien') && d.owner === 'fam' && alive(c.foes).length) { ev.push({t: 'lien', k}); apply(c, ev, d, f, to, n); }
      /* Hydre : une Épée qui tue rend son dé, une fois par tour */
      if (has(c, 'hydre') && KINDS[f.k].sword && c.kills > kills0 && !c.first.hydre && alive(c.foes).length) { c.first.hydre = true; d.used = false; ev.push({t: 'hydre', k}); }
      if (!c.over && c.dice.every(x => x.used)) { c.st.allDice++; if (has(c, 'festin')) { const h = ally(c, 'hero'), got = Math.min(h.maxHp - h.hp, c.unit.heal); if (got > 0) { h.hp += got; ev.push({t: 'heal', id: 'hero', got, hp: h.hp, rune: 'festin'}); } } }
      checkEnd(c, ev);
      return {state: c, events: ev};
    }
    if (type === 'end') {
      if (c.phase === 'roll') toUse(c, ev);
      ev.push({t: 'end'});
      if (has(c, 'egide') && !c.over) { const h = ally(c, 'hero'), x = alive(c.foes).sort((p, q) => p.hp - q.hp)[0]; if (h.shield > 0 && x) { ev.push({t: 'egide'}); hurtFoe(c, ev, x, Math.max(1, Math.round(h.shield / 2)), 'egide', true); checkEnd(c, ev); } }
      enemyTurn(c, ev);
      if (!c.over && c.raid && c.turn >= c.raid.turns) { c.over = 'time'; ev.push({t: 'time'}); }
      if (!c.over) { c.turn++; startTurn(c, ev); ev.push({t: 'turn', turn: c.turn}); }
      return {state: c, events: ev};
    }
    return refuse('type');
  }
  /* Runes proposables : pas celles qu'on a, pas celles qui demandent un familier absent */
  const runePool = run => Object.keys(RUNES).filter(id => (!run.unlocked || run.unlocked.includes(id)) && !run.runes.includes(id) && !(RUNES[id].need === 'fam' && !run.allies.some(a => a.id === 'fam')));
  /* Fin d'un combat : vie reportée, repos, puis récompense. Combats 1, 3, 5… : une Rune ; 2, 4, 6… : une face. */
  function finish(run, c) {
    const next = clone(run); next.seed = c.seed;
    next.allies = c.allies.map(a => ({id: a.id, hp: a.hp, maxHp: a.maxHp, ...(a.kind ? {kind: a.kind} : {})}));
    next.stats.turns += c.turn; next.stats.kills += c.kills || 0;
    { const S0 = next.stats, t0 = c.st || {}; ['heals', 'psnKills', 'fullBlocks', 'famKo', 'allDice', 'eliteKills'].forEach(k => { S0[k] = (S0[k] || 0) + (t0[k] || 0); }); S0.maxPts = Math.max(S0.maxPts || 0, t0.maxPts || 0); S0.maxKillsTurn = Math.max(S0.maxKillsTurn || 0, t0.maxKillsTurn || 0);
      if (c.over === 'win') { if (!t0.lost) S0.cleanFights = (S0.cleanFights || 0) + 1; if (t0.low) S0.lowWins = (S0.lowWins || 0) + 1; const h = c.allies[0]; if (h.hp <= h.maxHp * .1) S0.clutch = (S0.clutch || 0) + 1; } }
    /* Raid : le combat du boss finit toujours l'expédition (temps écoulé ou héros tombé) et ses dégâts comptent ; tomber avant le boss ne rapporte rien */
    if (run.raid && c.raid) { next.over = 'raid'; next.raidOut = {hit: c.raid.hit, psn: c.raid.psn, weak: c.raid.weak, broken: c.raid.broken, left: [...(c.foes[0].psn > 0 ? ['poi'] : []), ...(c.over === 'time' ? ['mar'] : [])]}; return next; }
    if (c.over !== 'win') { next.over = 'lose'; if (run.raid) next.raidOut = {hit: 0, psn: 0, weak: run.raid.weak, broken: run.raid.broken, left: []}; return next; }
    next.stage = run.stage + 1; const elite = run.route === 'elite'; delete next.route;
    /* Forge vivante : sur chaque dé, la face la plus faible (pas vide) gagne 1 point */
    if (next.runes.includes('forgevive')) next.dice.forEach(d => { let lo = null; d.faces.forEach(f => { if (f.k !== 'blank' && (!lo || f.v < lo.v)) lo = f; }); if (lo) lo.v++; });
    /* 10e combat gagné : la run est gagnée. Le joueur peut continuer en Mode infini (endless). */
    if (next.stage === STAGES && !run.endless) { next.over = 'win'; return next; }
    return reward(next, run.stage, c.boss, elite);
  }
  /* 12.194.0 : choix de Rune. Toujours au moins une combo (k). rare 2 (après un Boss) : une légendaire (l) sûre, le reste en combos.
     rare 1 (après une Élite choisie à une porte) : seulement des combos, avec une légendaire une fois sur trois (TUNE.legElite). Jamais de légendaire ailleurs. */
  function runeOffer(s, pool, n, rare) {
    const T = t => pool.filter(id => RUNES[id].t === t), L = T('l'), K = T('k'), C = T('c');
    const first = rare === 2 || (rare && rnd(s) < TUNE.legElite) ? draw(s, L, 1) : [], second = draw(s, K, first.length ? 0 : 1);
    let out = first.concat(second), rest = (rare ? K : C.concat(K)).filter(id => !out.includes(id));
    out = out.concat(draw(s, rest, n - out.length));
    if (out.length < n) out = out.concat(draw(s, pool.filter(id => !out.includes(id) && RUNES[id].t !== 'l'), n - out.length));
    return draw(s, out, out.length);
  }
  function reward(next, stage, boss, elite) {
    const tm = tierMods(next.tier), k = boss ? REST.boss : tm.rest != null ? tm.rest : REST.heal, n = tm.offer;
    next.allies.forEach(a => { if (a.hp <= 0) a.hp = Math.max(1, Math.round(a.maxHp * Math.max(REST.fam, k))); else a.hp = Math.min(a.maxHp, a.hp + Math.round(a.maxHp * k)); });
    /* En Mode infini, les faces proposées grossissent d'un point par boucle : les dés suivent les ennemis */
    const late = stage >= STAGES ? FORGE_LATE.map(f => F(f.k, f.v + loopOf(stage))) : stage >= 5 ? FORGE.concat(FORGE_LATE) : FORGE;
    const sp = FORGE_SP.map(f => F(f.k, f.v + (stage >= 5 ? 1 : 0) + loopOf(stage))), faces = () => draw(next, draw(next, sp, 1).concat(draw(next, late, n - 1)), n);
    /* 12.194.0 : les Gemmes (Runes de départ) ne prennent plus la place d'une récompense. Rune aux combats 1, 3, 5, 7, 9, après un Boss et après une Élite choisie à une porte. */
    const rare = boss ? 2 : elite ? 1 : 0, runeTurn = stage % 2 === 0 || rare;
    if (runeTurn) { const offer = runeOffer(next, runePool(next), n, rare); next.pending = offer.length ? {type: 'rune', offer, ...(rare ? {rare: 1} : {})} : {type: 'face', offer: faces()}; }
    else next.pending = {type: 'face', offer: faces()};
    return next;
  }
  /* 12.194.0 : portes avant les combats 2, 4, 7 et 9 de chaque boucle (jamais au raid) : Combat, Élite (plus dur, Rune rare) ou Feu de camp (à la place du combat) */
  const DOORS = [1, 3, 6, 8], CAMP = {heal: .4, sharpen: 1};
  const doorCheck = next => { if (!next.over && !next.raid && !next.pending && DOORS.includes(next.stage % STAGES)) next.pending = {type: 'door', offer: ['fight', 'elite', 'camp']}; return next; };
  function door(run, k) {
    if (!run.pending || run.pending.type !== 'door') return run;
    const next = clone(run), ch = next.pending.offer[k] || 'fight'; next.pending = null;
    next.path = {...(next.path || {}), [next.stage]: ch === 'elite' ? 'e' : ch === 'camp' ? 'c' : 'f'};
    if (ch === 'elite') next.route = 'elite'; else if (ch === 'camp') next.pending = {type: 'camp'};
    return next;
  }
  /* Feu de camp : rest = +40 % de vie (familier aussi), sharpen = +1 point à une face (pas vide). Il tient la place du combat. */
  function camp(run, choice, die, side) {
    if (!run.pending || run.pending.type !== 'camp') return run;
    const next = clone(run);
    if (choice === 'rest') next.allies.forEach(a => { a.hp = Math.min(a.maxHp, Math.max(0, a.hp) + Math.round(a.maxHp * CAMP.heal)); });
    else if (choice === 'sharpen') { const f = next.dice[die] && next.dice[die].faces[side]; if (!f || f.k === 'blank') return run; f.v += CAMP.sharpen; next.fv = {k: die, s: side}; }
    else return run;
    next.pending = null; next.stage++;
    return next;
  }
  /* « Combo avec : … » : ce qui, dans ta run, va avec cette Rune ([fr, en], 3 au plus) */
  function combosOf(run, id) {
    const like = LIKES[id] || [], fs = [].concat(...(run.dice || []).map(d => d.faces)), toks = new Set();
    fs.forEach(f => { if (f.k !== 'blank') { toks.add(B(f.k)); if (KINDS[f.k] && KINDS[f.k].sp) toks.add(KINDS[f.k].sp); if (KINDS[f.k] && KINDS[f.k].sword) toks.add('atk'); if (f.v >= 3) toks.add('big'); } });
    if (f3(fs, 'blank') >= 3) toks.add('blank3'); if (fs.filter(f => KINDS[f.k] && KINDS[f.k].sword).length >= 6) toks.add('atk3');
    const ids = (run.dice || []).map(d => d.id); if (ids.some((x, k) => ids.indexOf(x) !== k)) toks.add('twin');
    if ((run.allies || []).some(a => a.id === 'fam')) toks.add('fam'); (run.runes || []).forEach(r => toks.add(r)); if (run.cls) toks.add(run.cls);
    const TOK = {psn: ['tes faces Poison', 'your Poison faces'], dbl: ['tes Doubles frappes', 'your Double Strikes'], all: ['tes Fauchages', 'your Cleaves'], heal: ['tes Soins', 'your Heals'], def: ['tes Boucliers', 'your Shields'], blank3: ['tes faces Vides', 'your Blank faces'], atk3: ['tes nombreuses Épées', 'your many Swords'], big: ['tes grosses faces', 'your big faces'], twin: ['tes dés en double', 'your matching dice'], fam: ['ton familier', 'your familiar']};
    return like.filter(x => toks.has(x)).slice(0, 3).map(x => TOK[x] || (RUNES[x] && RUNES[x].name) || (TRAITS[x] && TRAITS[x].name) || [x, x]);
  }
  const f3 = (fs, k) => fs.filter(f => f.k === k).length;
  /* Run gagnée : on continue en Mode infini. Toute la vie revient et la récompense du Boss final est donnée. */
  function goEndless(run) {
    if (run.over !== 'win' || run.endless) return run;
    const next = clone(run); next.over = null; next.endless = true;
    return reward(next, STAGES - 1, true);
  }
  /* Prend la Rune proposée (ou passe : k < 0) */
  function takeRune(run, k) {
    if (!run.pending || run.pending.type !== 'rune') return run;
    const next = clone(run); if (k >= 0 && next.pending.offer[k]) next.runes.push(next.pending.offer[k]);
    next.pending = null; return doorCheck(next);
  }
  /* Pose la face choisie (ou passe : pickK < 0) */
  function forge(run, pickK, die, side) {
    if (!run.pending || run.pending.type !== 'face') return run;
    const next = clone(run);
    if (pickK >= 0) { const f = next.pending.offer[pickK], d = next.dice[die]; if (!f || !d || !d.faces[side]) return run; d.faces[side] = {k: f.k, v: f.v}; }
    next.pending = null;
    return doorCheck(next);
  }
  /* ---------- Progression d'une run à l'autre (12.96.0) ----------
     meta : ce que le joueur garde entre les runs. L'écran le range ; ici, seulement les règles.
     Exploits : un but à atteindre en jouant ; chacun débloque une Rune (rune) ou un Style (style). 12.194.0 : 6 Exploits ouvrent une Rune légendaire (leurs combos sont ouvertes dès le départ). m : meta à jour, r : run après le combat, c : combat fini. */
  const win = c => c.over === 'win';
  const EXPLOITS = [
    {id: 'combat4', rune: 'pacte', name: ['Premiers pas', 'First Steps'], desc: ['Atteins le combat 4.', 'Reach fight 4.'], test: (m, r) => r.stage >= 3},
    {id: 'boss1', rune: 'duel', style: 'gardien', name: ['Tueur de Boss', 'Boss Slayer'], desc: ['Bats le premier Boss.', 'Beat the first Boss.'], test: (m, r) => r.stage >= 5},
    {id: 'combat8', rune: 'usure', name: ['Endurant', 'Enduring'], desc: ['Atteins le combat 8.', 'Reach fight 8.'], test: (m, r) => r.stage >= 7},
    {id: 'run', rune: 'forgevive', name: ['Champion', 'Champion'], desc: ['Gagne une run.', 'Win a run.'], test: (m, r) => r.stage >= STAGES},
    {id: 'propre', rune: 'fertile', name: ['Intouchable', 'Untouchable'], desc: ['Gagne un combat sans perdre de vie.', 'Win a fight without losing health.'], test: (m, r, c) => win(c) && !c.st.lost},
    {id: 'poison', rune: 'contagion', name: ['Mort lente', 'Slow Death'], desc: ['Tue un ennemi avec le Poison.', 'Kill an enemy with Poison.'], test: (m, r, c) => c.st.psnKills > 0},
    {id: 'gros', rune: 'perce', name: ['Coup de maître', 'Master Stroke'], desc: ['Porte un coup de 6 points ou plus.', 'Land a hit worth 6 points or more.'], test: (m, r, c) => c.st.maxPts >= 6},
    {id: 'fil', rune: 'phenix', name: ['Sur le fil', 'By a Thread'], desc: ['Gagne un combat avec 10 % de vie ou moins.', 'Win a fight with 10% health or less.'], test: (m, r, c) => win(c) && c.allies[0].hp <= c.allies[0].maxHp * .1},
    {id: 'retour', rune: 'colere', name: ['Retour de flamme', 'Comeback'], desc: ['Gagne un combat après être passé sous la moitié de ta vie.', 'Win a fight after dropping below half health.'], test: (m, r, c) => win(c) && c.st.low},
    {id: 'soins', rune: 'medic', name: ['Infirmier', 'Field Nurse'], desc: ['Joue 10 Soins dans la même run.', 'Play 10 Heals in the same run.'], test: (m, r) => r.stats.heals >= 10},
    {id: 'elite', rune: 'chasseur', name: ['Chasseur d’Élites', 'Elite Hunter'], desc: ['Vaincs une Élite.', 'Defeat an Elite.'], test: (m, r, c) => c.st.eliteKills > 0},
    {id: 'double', rune: 'vide', name: ['Coup double', 'Double Kill'], desc: ['Tue 2 ennemis dans le même tour.', 'Kill 2 enemies in the same turn.'], test: (m, r, c) => c.st.maxKillsTurn >= 2},
    {id: 'mur', rune: 'sangfroid', name: ['Mur de fer', 'Iron Wall'], desc: ['Bloque en entier 5 coups dans le même combat.', 'Fully block 5 hits in the same fight.'], test: (m, r, c) => c.st.fullBlocks >= 5},
    {id: 'cinq', rune: 'festin', name: ['Main pleine', 'Full Hand'], desc: ['Joue tes 5 dés dans le même tour, 10 fois dans une run.', 'Play all 5 of your dice in the same turn, 10 times in a run.'], test: (m, r) => r.stats.allDice >= 10},
    {id: 'ange', rune: 'ange', name: ['Inséparables', 'Inseparable'], desc: ['Gagne une run sans que ton familier tombe.', 'Win a run without your familiar falling.'], test: (m, r) => r.stage >= STAGES && r.allies.length > 1 && !r.stats.famKo},
    {id: 'palier1', rune: 'lien', name: ['Palier 1', 'Tier 1'], desc: ['Gagne une run au Palier 1.', 'Win a run at Tier 1.'], test: (m, r) => r.stage >= STAGES && r.tier >= 1},
    {id: 'palier2', style: 'parieur', name: ['Palier 2', 'Tier 2'], desc: ['Gagne une run au Palier 2.', 'Win a run at Tier 2.'], test: (m, r) => r.stage >= STAGES && r.tier >= 2},
    {id: 'palier3', rune: 'eternel', name: ['Palier 3', 'Tier 3'], desc: ['Gagne une run au Palier 3.', 'Win a run at Tier 3.'], test: (m, r) => r.stage >= STAGES && r.tier >= 3},
    {id: 'infini', rune: 'secours', name: ['Sans fin', 'Endless'], desc: ['Atteins le combat 15 en Mode infini.', 'Reach fight 15 in Endless Mode.'], test: (m, r) => r.stage >= 14},
    {id: 'venin10', style: 'venin', name: ['Apothicaire', 'Apothecary'], desc: ['Tue 10 ennemis avec le Poison, toutes runs confondues.', 'Kill 10 enemies with Poison, across all runs.'], test: m => m.tot.psnKills >= 10},
    {id: 'cent', style: 'berserker', name: ['Massacre', 'Slaughter'], desc: ['Vaincs 100 ennemis, toutes runs confondues.', 'Defeat 100 enemies, across all runs.'], test: m => m.tot.kills >= 100}
  ];
  const newMeta = () => ({runs: 0, wins: 0, best: 0, tier: 0, done: {}, tot: {kills: 0, psnKills: 0}, daily: {}, log: []});
  const cleanMeta = m => { const b = newMeta(); return m && typeof m === 'object' ? {...b, ...m, done: {...(m.done || {})}, tot: {...b.tot, ...(m.tot || {})}, daily: {...(m.daily || {})}, log: Array.isArray(m.log) ? m.log.slice(0, 10) : []} : b; };
  /* Après chaque combat fini : compteurs, Exploits gagnés, Palier ouvert, record. r = la run rendue par finish. */
  function metaAfter(meta0, r, c) {
    const m = cleanMeta(meta0), earned = [];
    m.tot.kills += c.kills || 0; m.tot.psnKills += (c.st && c.st.psnKills) || 0;
    const reached = r.stage + (r.over === 'lose' ? 1 : 0);
    if (r.over === 'lose' || (r.over === 'win' && !r.endless)) { if (!r.endless) m.runs++; if (r.over === 'win') { m.wins++; if (!r.daily) m.tier = Math.min(TIERS.length - 1, Math.max(m.tier, (r.tier || 0) + 1)); } }
    if (!r.daily) m.best = Math.max(m.best, reached);
    else if (r.over) m.daily = {day: r.daily, best: Math.max(m.daily.day === r.daily ? m.daily.best || 0 : 0, reached)};
    /* Journal des 10 dernières runs : une ligne par run, mise à jour si elle continue en Mode infini */
    if (r.over) { const rid = r.rid == null ? r.seed : r.rid, line = {s: rid, c: r.cls || 'g', t: r.tier || 0, y: r.style || 'equilibre', n: reached, w: r.over === 'win' || r.endless ? 1 : 0, e: r.endless ? 1 : 0, d: r.daily ? 1 : 0}; if (m.log[0] && m.log[0].s === rid && r.endless && m.log[0].w) m.log[0] = line; else m.log.unshift(line); m.log = m.log.slice(0, 10); }
    EXPLOITS.forEach(x => { if (!m.done[x.id]) { let ok = false; try { ok = !!x.test(m, r, c); } catch (e) {} if (ok) { m.done[x.id] = 1; earned.push(x.id); } } });
    return {meta: m, earned};
  }
  const unlockedRunes = m => BASE_RUNES.concat(EXPLOITS.filter(x => x.rune && cleanMeta(m).done[x.id]).map(x => x.rune));
  const unlockedStyles = m => ['equilibre'].concat(EXPLOITS.filter(x => x.style && cleanMeta(m).done[x.id]).map(x => x.style));
  /* Défi du jour : même graine pour tout le monde ce jour-là, style Équilibré, Palier 0, toutes les Runes */
  const dailySeed = day => { let h = 2166136261; for (const ch of String(day)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h | 0; };

  /* Joueur simulé (équilibrage) : garde ce qui n'est pas vide, protège qui va mourir ou perdre le plus, achève ce qui peut l'être. */
  function botTurn(c0) {
    let c = c0; const go = a => { const o = act(c, a); if (!o.error) c = o.state; return o; };
    if (c.cls === 'ms' && c.phase === 'roll') { /* le Sage pose la meilleure face de son dé de classe */ const d = c.dice[3]; if (d && !d.out && !d.stone) { let b = 0; d.faces.forEach((f, s2) => { if (f.k !== 'blank' && points(c, f, d) > points(c, d.faces[b], d)) b = s2; }); go({type: 'set', k: 3, side: b}); } }
    while (c.phase === 'roll' && c.rolls > 0) {
      c.dice.forEach((d, k) => { if (d.out || d.stone) return; const f = face(d), keep = (f.k !== 'blank' || has(c, 'vide')) && !(f.v === 1 && c.rolls >= 2 && d.faces.some(x => x.k === f.k && x.v > 1)); if (d.lock !== keep) go({type: 'lock', k}); });
      if (c.dice.every(d => d.lock || d.out || d.stone)) break;
      go({type: 'roll'});
    }
    go({type: 'done'});
    for (const kind of ['def', 'heal', 'all', 'psn', 'prc', 'dbl', 'atk']) for (let again = 0; again < 2; again++) c.dice.forEach((d, k) => { if (c.over || d.used || d.out || d.stone || B(face(d).k) !== kind) return; /* again : un dé rendu par l'Hydre */
      if (kind === 'def') { const inc = incoming(c), ids = alive(c.allies).map(a => a.id).sort((a, b) => (inc[b].dead - inc[a].dead) || (b === 'hero') - (a === 'hero') || inc[b].loss - inc[a].loss); go({type: 'use', k, to: ids.find(id => inc[id].loss > 0) || 'hero'}); }
      else if (kind === 'heal') go({type: 'use', k, to: alive(c.allies).sort((x, y) => x.hp / x.maxHp - y.hp / y.maxHp)[0].id});
      else if (kind === 'all') go({type: 'use', k});
      else { const n = amount(c, face(d), d), foes = alive(c.foes); if (!foes.length) return;
        const threat = f => (f.intent.dmg * f.intent.hits) + (f.intent.heal ? 1e3 : 0) + (f.intent.buff ? 500 : 0), kill = foes.filter(f => f.hp + (f.guard || 0) <= n).sort((a, b) => threat(b) - threat(a))[0];
        const to = kind === 'psn' ? foes.slice().sort((a, b) => b.hp - a.hp)[0] : kill || foes.slice().sort((a, b) => (a.guard || 0) - (b.guard || 0) || a.hp - b.hp)[0];
        go({type: 'use', k, to: 'f' + to.n}); } });
    if (!c.over) go({type: 'end'});
    return c;
  }
  /* 12.157.0 : fiche du Défi du jour, la même pour tout le monde : classe et familier tirés avec la date, niveau et force fixes */
  function dailyStats(day) { const h = dailySeed('cls|' + day) >>> 0, K = Object.keys(TRAITS), fams = ['damage', 'heal', 'break'];
    return playerStats({level: 20, classKey: K[h % K.length], familiar: fams[Math.floor(h / 97) % 3]}); }
  /* 12.157.0 : dégâts d'arme et attribut de l'arme au Donjon. Les ennemis suivent baseDmg, donc on rend une part en vrai bonus d'Épées (10 % au plus). Au raid, baseDmg compte déjà. */
  const weaponMul = st => Math.round(Math.max(0, Math.min(15, ((st && st.baseDmg) || 20) - 20)) / 15 * 100) / 1000;
  function botRun(stats, seed, opts) {
    let run = newRun({stats, seed, ...(opts || {})}); const turns = [];
    while (!run.over) {
      let c = startFight(run), guard = 0;
      while (!c.over && guard++ < 80) c = botTurn(c);
      if (!c.over) c.over = 'lose';
      turns.push(c.turn); run = finish(run, c); if (run.over === 'raid') break;
      if (run.pending && run.pending.type === 'rune') { const o = run.pending.offer, lg = o.findIndex(id => RUNES[id].t === 'l'); run = takeRune(run, lg >= 0 ? lg : pick(run, o.length)); }
      else if (run.pending && run.pending.type !== 'face') {}
      else if (run.pending) { /* une face : à la place d'une face vide, sinon de la plus faible du même genre */
        const f = run.pending.offer[0]; let best = null;
        run.dice.forEach((d, k) => d.faces.forEach((x, s) => { const score = x.k === 'blank' ? 100 + d.faces.filter(y => y.k === 'blank').length : x.k === f.k && x.v < f.v ? 10 - x.v : -1; if (score >= 0 && (!best || score > best.score)) best = {k, s, score}; }));
        run = best ? forge(run, 0, best.k, best.s) : forge(run, -1); }
      /* Portes : feu de camp si la vie est basse, Élite si elle est haute ; au camp, repos sous 60 % de vie, sinon +1 à la face la plus faible */
      if (run.pending && run.pending.type === 'door') { const h = run.allies[0], r = h.hp / h.maxHp, pol = (opts && opts.doors) || 'auto'; run = door(run, pol === 'fight' ? 0 : r < .45 ? 2 : r > .75 && pol !== 'safe' ? 1 : 0); }
      if (run.pending && run.pending.type === 'camp') { const h = run.allies[0]; if (h.hp / h.maxHp < .6) run = camp(run, 'rest'); else { let lo = null; run.dice.forEach((d, k) => d.faces.forEach((f, s) => { if (f.k !== 'blank' && (!lo || f.v < lo.v)) lo = {k, s, v: f.v}; })); run = lo ? camp(run, 'sharpen', lo.k, lo.s) : camp(run, 'rest'); } }
    }
    return {win: run.over === 'win', stage: run.stage, turns, hp: run.allies[0].hp, runes: run.runes, raidOut: run.raidOut || null};
  }
  const api = {B, FORGE_SP, DOORS, CAMP, LIKES, door, camp, combosOf, runeOffer, dailyStats, weaponMul, hitOn, FOE_INFO, BIOME_NAMES, playerStats, RAID, stagesOf, BIOMES, ACT, biomeAt, TRAITS, WFACE, GEM_RUNE, gearFx, EXPLOITS, newMeta, cleanMeta, metaAfter, unlockedRunes, unlockedStyles, dailySeed, BASE_RUNES, STYLES, TIERS, tierMods, TUNE, ROLLS, STAGES, KINDS, DICE, FOES, PLAN, RUNES, FORGE, FORGE_LATE, REST, scaleAt, newRun, startFight, waveFor, act, targets, incoming, points, amount, face, finish, forge, takeRune, runePool, goEndless, loopOf, botTurn, botRun, alive, has};
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.ArenaEngine = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
