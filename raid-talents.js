/* Talents de classe (Table des talents de la Maison, page Classe du grimoire) : 5 paliers (niveaux 10, 20, 30, 40, 50), 1 choix sur 2 par palier.
   Les choix sont enregistrés par classe et par palier (index du choix, S.ctal). 12.131.0 : réécrits pour le combat actuel, sans bonus d'XP.
   Effet (6e case) : mêmes leviers que l'équipement au Donjon et au raid (heroFx d'index.html → gearOf() d'arena-ui.js) :
   dmg = Épées et Fauchages, parry = Boucliers, heal = Soins, poison = Poison (en %), hp = PV max, roll1 = Relance au 1er tour, pay = Or de fin de run,
   fam = dés et PV du familier ; wp = bonus de l'arme (eqCur) ; raid seulement (heroRaid) : raid = dégâts envoyés au boss, nrg = énergie stockable, posture = Posture du boss. */
const RaidTalents = (() => {
  const options = {
    g: [
      [['heavyGrip', 'Poigne lourde', 'Heavy grip', 'Épées et Fauchages +5 %.', 'Swords and Cleaves +5%.', {dmg: .05}],
        ['ironSkin', 'Peau de fer', 'Iron skin', 'PV max +5 %.', 'Max HP +5%.', {hp: .05}]],
      [['weaponMaster', 'Maître d’armes', 'Weapon master', 'Bonus de ton arme +15 %.', 'Your weapon bonus +15%.', {wp: .15}],
        ['warCry', 'Cri de guerre', 'War cry', '+1 Relance au 1er tour de chaque combat.', '+1 Reroll on turn 1 of each fight.', {roll1: 1}]],
      [['execution', 'Exécution', 'Execution', 'Dégâts envoyés au boss du raid +6 %.', 'Damage dealt to the raid boss +6%.', {raid: .06}],
        ['ironBlood', 'Sang de fer', 'Iron blood', 'Boucliers +10 %.', 'Shields +10%.', {parry: .10}]],
      [['legendaryWeapon', 'Arme légendaire', 'Legendary weapon', 'Bonus de ton arme +25 %.', 'Your weapon bonus +25%.', {wp: .25}],
        ['warSmith', 'Forgeron de guerre', 'Warsmith', 'Épées et Fauchages +6 %.', 'Swords and Cleaves +6%.', {dmg: .06}]],
      [['titan', 'Titan', 'Titan', 'Épées et Fauchages +8 %.', 'Swords and Cleaves +8%.', {dmg: .08}],
        ['shieldBreaker', 'Brise-bouclier', 'Shieldbreaker', 'Dégâts envoyés au boss du raid +10 %.', 'Damage dealt to the raid boss +10%.', {raid: .10}]]
    ],
    r: [
      [['stride', 'Foulée', 'Stride', 'Boucliers +10 %.', 'Shields +10%.', {parry: .10}],
        ['enduring', 'Endurant', 'Enduring', 'PV max +5 %.', 'Max HP +5%.', {hp: .05}]],
      [['wolfStride', 'Pas de loup', 'Wolf stride', '+1 énergie de raid stockable.', '+1 storable raid energy.', {nrg: 1}],
        ['tracker', 'Traqueur', 'Tracker', 'La Posture du boss du raid se remplit 10 % plus vite.', 'The raid boss’s Posture fills 10% faster.', {posture: .10}]],
      [['longBreath', 'Souffle long', 'Long breath', 'PV max +8 %.', 'Max HP +8%.', {hp: .08}],
        ['openingShot', 'Tir d’ouverture', 'Opening shot', '+1 Relance au 1er tour de chaque combat.', '+1 Reroll on turn 1 of each fight.', {roll1: 1}]],
      [['livingWall', 'Rempart vivant', 'Living wall', 'Boucliers +15 %.', 'Shields +15%.', {parry: .15}],
        ['wildBond', 'Lien sauvage', 'Wild bond', 'Ton familier +15 % (ses dés et ses PV).', 'Your familiar +15% (its dice and HP).', {fam: .15}]],
      [['eliteHunter', 'Chasseur d’élite', 'Elite hunter', 'Dégâts envoyés au boss du raid +8 %.', 'Damage dealt to the raid boss +8%.', {raid: .08}],
        ['steadfast', 'Inébranlable', 'Steadfast', 'Boucliers +10 % et PV max +5 %.', 'Shields +10% and max HP +5%.', {parry: .10, hp: .05}]]
    ],
    m: [
      [['innerFlow', 'Flux intérieur', 'Inner flow', '+1 Relance au 1er tour de chaque combat.', '+1 Reroll on turn 1 of each fight.', {roll1: 1}],
        ['calm', 'Calme', 'Calm', 'Épées et Fauchages +4 %.', 'Swords and Cleaves +4%.', {dmg: .04}]],
      [['rhythm', 'Rythme', 'Rhythm', 'Épées et Fauchages +5 %.', 'Swords and Cleaves +5%.', {dmg: .05}],
        ['venomPalm', 'Paume venimeuse', 'Venom palm', 'Poison +8 %.', 'Poison +8%.', {poison: 8}]],
      [['clearMind', 'Esprit clair', 'Clear mind', '+1 Relance au 1er tour de chaque combat.', '+1 Reroll on turn 1 of each fight.', {roll1: 1}],
        ['activeMeditation', 'Méditation active', 'Active meditation', 'Soins +8 %.', 'Heals +8%.', {heal: .08}]],
      [['ironFist', 'Poing de fer', 'Iron fist', 'Dégâts envoyés au boss du raid +6 %.', 'Damage dealt to the raid boss +6%.', {raid: .06}],
        ['fistEcho', 'Écho du poing', 'Fist echo', 'Poison +10 %.', 'Poison +10%.', {poison: 10}]],
      [['enlightenment', 'Illumination', 'Enlightenment', 'Épées et Fauchages +7 %.', 'Swords and Cleaves +7%.', {dmg: .07}],
        ['grandmaster', 'Grand maître', 'Grandmaster', 'Bonus de ton arme +20 %.', 'Your weapon bonus +20%.', {wp: .20}]]
    ],
    s: [
      [['lightMending', 'Soin léger', 'Light mending', 'Ton familier +10 % (ses dés et ses PV).', 'Your familiar +10% (its dice and HP).', {fam: .10}],
        ['clarity', 'Clarté', 'Clarity', 'Soins +8 %.', 'Heals +8%.', {heal: .08}]],
      [['beastFriend', 'Ami des bêtes', 'Beast friend', 'Ton familier +15 % (ses dés et ses PV).', 'Your familiar +15% (its dice and HP).', {fam: .15}],
        ['harmony', 'Harmonie', 'Harmony', 'PV max +5 %.', 'Max HP +5%.', {hp: .05}]],
      [['wellspring', 'Source', 'Wellspring', 'Soins +12 %.', 'Heals +12%.', {heal: .12}],
        ['keenEye', 'Œil vif', 'Keen eye', 'Épées et Fauchages +5 %.', 'Swords and Cleaves +5%.', {dmg: .05}]],
      [['deepBond', 'Lien profond', 'Deep bond', 'Ton familier +20 % (ses dés et ses PV).', 'Your familiar +20% (its dice and HP).', {fam: .20}],
        ['harvest', 'Récolte', 'Harvest', 'Or de fin de descente au Donjon +10 %.', 'Gold at the end of a Dungeon run +10%.', {pay: .10}]],
      [['guardian', 'Gardien', 'Guardian', 'Dégâts envoyés au boss du raid +8 %.', 'Damage dealt to the raid boss +8%.', {raid: .08}],
        ['blessing', 'Bénédiction', 'Blessing', 'Soins +15 % et PV max +5 %.', 'Heals +15% and max HP +5%.', {heal: .15, hp: .05}]]
    ]
  };
  /* Classes doubles : le 1er choix de chacune des deux classes de départ */
  const hybrids = {gm: ['g', 'm'], gs: ['g', 's'], gr: ['g', 'r'], mr: ['m', 'r'], rs: ['r', 's'], ms: ['m', 's']};
  const choices = (classId, tier) => {
    const parts = hybrids[classId];
    if (!parts) return options[classId]?.[tier] || [];
    const [a, b] = parts;
    return [options[a][tier][0], options[b][tier][0]];
  };
  return {choices, options};
})();

if (typeof module !== 'undefined') module.exports = RaidTalents;
