/* Les choix sont enregistrés par classe et par niveau. Les identifiants servent au moteur. */
const RaidTalents = (() => {
  const options = {
    g: [
      [['heavyGrip', 'Poigne lourde', 'Heavy grip', '+8 % sur les attaques à 15 énergie ou plus.', '+8% damage on attacks costing 15+ energy.'],
        ['shieldBreaker', 'Brise-bouclier', 'Shieldbreaker', 'Retire 2 crans de Garde. Briser une Garde ajoute 15 % à ce coup.', 'Removes 2 Guard ticks. Breaking Guard adds 15% to the hit.']],
      [['heavyLoad', 'Charge lourde', 'Heavy load', 'Après 5 séries lourdes de 6 reps max, +20 % de Résonance sur la prochaine attaque et +15 % d’XP pour la séance.', 'After 5 heavy sets of up to 6 reps, your next attack generates 20% more Resonance and the workout earns 15% extra XP.', {xpHeavy: .15}],
        ['amplifiedCry', 'Cri amplifié', 'Amplified cry', 'Cri de guerre, Phalange et Marteau sacré donnent +10 points de Résonance à l’équipe pendant 24 h.', 'War cry, Phalanx and Holy hammer add 10 points to team Resonance generation for 24h.']],
      [['weaponMaster', 'Maître d’armes', 'Weapon master', '+15 % sur le bonus d’arme. Tes Marques durent 48 h.', '+15% to your weapon bonus. Your Marks last 48h.', {wp: .15}],
        ['ironBlood', 'Sang de fer', 'Iron blood', '+1 énergie par séance. La Garde laisse passer 70 % des dégâts.', '+1 energy per workout. Guard lets 70% of your damage through.', {nrg: 1}]],
      [['execution', 'Exécution', 'Execution', '+15 % sous 30 % des PV du palier ou en Overkill.', '+15% damage below 30% tier HP or in Overkill.'],
        ['warSmith', 'Forgeron de guerre', 'Warsmith', '+25 % d’éclats de forge et +10 points de critique sur les attaques d’arme.', '+25% forge shards and +10 points to weapon attack crit chance.', {mat: .25}]],
      [['colossus', 'Colosse', 'Colossus', '+15 % de dégâts au raid, ou +20 % sans Résonance consommée.', '+15% raid damage, or +20% when no Resonance is used.', {dmg: .15}],
        ['legendaryWeapon', 'Arme légendaire', 'Legendary weapon', '+30 % sur le bonus d’arme. Une Réaction te rend 3 énergie.', '+30% to your weapon bonus. A Reaction gives you back 3 energy.', {wp: .30}]]
    ],
    r: [
      [['stride', 'Foulée', 'Stride', '+1 énergie par séance.', '+1 energy per workout.', {nrg: 1}],
        ['openingShot', 'Tir d’ouverture', 'Opening shot', 'Flèche et Lame d’ombre retirent la Garde et ignorent ses malus.', 'Arrow and Shadow blade remove Guard without taking its penalties.']],
      [['wolfStride', 'Pas de loup', 'Wolf stride', 'Après 45 min de séance ou 20 min de cardio, la prochaine attaque déclenche la Résonance à 125 %. +15 % d’XP pour la séance.', 'After a 45-minute workout or 20 minutes of cardio, your next attack triggers Resonance at 125% power. The workout earns 15% extra XP.', {xpLong: .15}],
        ['tracker', 'Traqueur', 'Tracker', 'Piège, Marque de l’ombre et Ronces ajoutent +10 points de Résonance générée sur le boss pendant 24 h.', 'Trap, Shadow mark and Thorns add 10 points to Resonance generation on the boss for 24h.']],
      [['catalyst', 'Catalyseur', 'Catalyst', 'Une Réaction place 150 dégâts dans la file de Résonance. +25 % d’éclats de forge.', 'A Reaction queues 150 damage as Resonance. +25% forge shards.', {mat: .25}],
        ['quickArrow', 'Flèche rapide', 'Swift arrow', '+5 points de critique, et 10 de plus sur les attaques à 5 énergie ou moins.', '+5 points to crit chance, with 10 more on attacks costing 5 energy or less.', {crit: .05}]],
      [['secondWind', 'Second souffle', 'Second wind', '+1 énergie par séance. Les attaques à 5 énergie ou moins préservent les préparations d’attaque lourde.', '+1 energy per workout. Attacks costing 5 energy or less preserve heavy attack preparations.', {nrg: 1}],
        ['wildBond', 'Lien sauvage', 'Wild bond', 'Bonus du compagnon +25 %. S’il correspond à la faiblesse du boss, il peut poser une Marque une fois par jour.', '+25% companion bonus. If it matches the boss’s weakness, it can apply a Mark once a day.', {beast: .25}]],
      [['tireless', 'Infatigable', 'Tireless', '+2 énergie par séance. Les attaques à 5 énergie ou moins génèrent 50 % de Résonance.', '+2 energy per workout. Attacks costing 5 energy or less generate 50% Resonance.', {nrg: 2}],
        ['eliteHunter', 'Chasseur d’élite', 'Elite hunter', '+12 % de dégâts au raid, ou +20 % si le boss porte un Piège ou une Marque.', '+12% raid damage, or +20% if the boss carries a Trap or Mark.', {dmg: .12}]]
    ],
    m: [
      [['innerFlow', 'Flux intérieur', 'Inner flow', '+8 % de dégâts après l’attaque d’un allié et +5 % d’XP par séance.', '+8% damage after an ally’s attack and +5% XP per workout.', {xp: .05}],
        ['calm', 'Calme', 'Calm', '+4 points de critique.', '+4 points to crit chance.', {crit: .04}]],
      [['constancy', 'Constance', 'Constancy', 'Dès 3 jours d’entraînement sur 7, +10 % de dégâts et +15 % d’XP.', 'Train on 3 days out of 7 to gain +10% damage and +15% XP.', {xpStreak: .15}],
        ['rhythmBreaker', 'Rythme briseur', 'Guardbreaking rhythm', 'Dès 3 jours d’affilée, Combo, Flamme sacrée et Assassinat ignorent la Garde.', 'After 3 consecutive training days, Combo, Sacred flame and Assassinate ignore Guard.']],
      [['clearMind', 'Esprit clair', 'Clear mind', '+5 points de critique. Les critiques génèrent 35 % de Résonance.', '+5 points to crit chance. Critical hits generate 35% Resonance.', {crit: .05}],
        ['activeMeditation', 'Méditation active', 'Active meditation', '+1 énergie par séance. Méditation et Méditation profonde rendent 3 énergie.', '+1 energy per workout. Meditation and Deep meditation restore 3 energy.', {nrg: 1}]],
      [['ironFist', 'Poing de fer', 'Iron fist', '+10 % de dégâts au raid, ou +15 % en consommant de la Résonance.', '+10% raid damage, or +15% when using Resonance.', {dmg: .10}],
        ['resonantMonk', 'Résonance', 'Resonance', '+1 énergie quand un allié déclenche ta Résonance (max 3 par semaine) et +15 % d’XP par séance.', '+1 energy when an ally triggers your Resonance (3 per week max) and +15% XP per workout.', {xp: .15}]],
      [['enlightenment', 'Illumination', 'Enlightenment', 'Dès 3 jours sur 7, les attaques d’arme et spéciales doublent leur Résonance. +20 % d’XP.', 'Train on 3 days out of 7 to double Resonance from weapon and special attacks, and gain +20% XP.', {xpStreak: .20}],
        ['grandmaster', 'Grand maître', 'Grandmaster', '+20 % sur le bonus d’arme. L’attaque d’arme coûte 2 énergie de moins.', '+20% to your weapon bonus. Your weapon attack costs 2 less energy.', {wp: .20}]]
    ],
    s: [
      [['clarity', 'Clarté', 'Clarity', 'Purification et Aura de protection brisent la Garde et donnent +15 % à la prochaine attaque alliée.', 'Purify and Protective aura break Guard and give the next ally attack +15% damage.'],
        ['lightMending', 'Soin léger', 'Light mending', 'Bonus du compagnon +15 %. Les attaques de soutien génèrent 100 % de Résonance. +5 % d’XP par séance.', '+15% companion bonus. Support attacks generate 100% Resonance. +5% XP per workout.', {beast: .15, xp: .05}]],
      [['harmony', 'Harmonie', 'Harmony', 'Après 6 exercices en séance, ta prochaine attaque donne +10 % à la prochaine attaque alliée. +15 % d’XP pour la séance.', 'After a workout with 6 exercises, your next attack gives the next ally strike +10% damage. The workout earns 15% extra XP.', {xpVar: .15}],
        ['beastFriend', 'Ami des bêtes', 'Beast friend', 'Bonus du compagnon +25 %. Son bonus de lien s’ajoute à la Résonance générée.', '+25% companion bonus. Its bond bonus adds to Resonance generation.', {beast: .25}]],
      [['wellspring', 'Source', 'Wellspring', '+1 énergie par séance. Bénédiction et Régénération transfèrent 12 énergie.', '+1 energy per workout. Blessing and Regrowth transfer 12 energy.', {nrg: 1}],
        ['keenEye', 'Œil vif', 'Keen eye', '+5 points de critique. Les critiques posent la Marque de l’arme, même sur une attaque de classe.', '+5 points to crit chance. Critical hits apply your weapon’s Mark, including on class attacks.', {crit: .05}]],
      [['tacticalHarvest', 'Récolte tactique', 'Tactical harvest', '+25 % d’éclats de forge. Le soutien coûte 2 énergie de moins.', '+25% forge shards. Support attacks cost 2 less energy.', {mat: .25}],
        ['deepBond', 'Lien profond', 'Deep bond', 'Bonus du compagnon +30 %. Il peut déclencher une Réaction compatible avec une Marque alliée à 75 % de puissance.', '+30% companion bonus. It can trigger a compatible Reaction with an ally’s Mark at 75% power.', {beast: .30}]],
      [['guardian', 'Gardien', 'Guardian', '+12 % de dégâts au raid. Les bonus d’équipe durent 36 h.', '+12% raid damage. Team buffs last 36h.', {dmg: .12}],
        ['blessing', 'Bénédiction', 'Blessing', '+8 points de critique. Les alliés qui déclenchent ta Résonance gagnent +10 points de critique sur ce coup.', '+8 points to crit chance. Allies who trigger your Resonance gain +10 crit chance points on that strike.', {crit: .08}]]
    ]
  };
  const hybrids = {gm: ['g', 'm'], gs: ['g', 's'], gr: ['g', 'r'], mr: ['m', 'r'], rs: ['r', 's'], ms: ['m', 's']};
  const choices = (classId, tier) => {
    const parts = hybrids[classId];
    if (!parts) return options[classId]?.[tier] || [];
    const [a, b] = parts;
    return [options[a][tier][0], options[b][tier][0]];
  };
  return {choices};
})();

if (typeof module !== 'undefined') module.exports = RaidTalents;
