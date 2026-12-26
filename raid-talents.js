/* Talents de classe (Table des talents de la Maison, page Classe du grimoire) : 5 paliers (niveaux 10, 20, 30, 40, 50), 1 choix sur 2 par palier.
   Les choix sont enregistrés par classe et par palier (index du choix, S.ctal) : ne pas changer l'ordre.
   26 déc. 2026 : effets refaits pour le Puits des Runes (choix du propriétaire). Règles : chaque palier plus fort que le précédent, deux choix toujours différents
   (classes doubles comprises), l'effet va avec le nom, et le texte dit exactement ce que le jeu applique (tests/talents.test.js).
   Leviers (6e case), lus par puitsHero() puis RF.newRun : ch = points par carte comptée, mu = multi par Frappe, hp = PV max, dodge = Esquive, def = coups de l'ennemi en moins,
   ph = PV de plus quand la Parade bloque, wh = PV après un combat gagné, hx = tous les soins, gold = Or par combat gagné, f1 = 1re Frappe, ex = ennemi sous 30 % de sa vie,
   ry = par Frappe déjà jouée dans le combat, burn = Brûlure laissée par chaque Frappe, pierce = traverse la Carapace, d0 / d2 = Défausse au 1er combat / contre le Boss,
   wp = puissance de la carte d'arme (armPick de rf-ui.js), pay = Or de fin de descente (payRun), raid = dégâts contre les Boss (Puits, et raid par heroRaid), nrg et posture = raid seulement. */
const RaidTalents = (() => {
  const options = {
    g: [
      [['heavyGrip', 'Poigne lourde', 'Heavy grip', '+1 point par carte comptée.', '+1 chip per scored card.', {ch: 1}],
        ['ironSkin', 'Peau de fer', 'Iron skin', 'PV max +5 %.', 'Max HP +5%.', {hp: .05}]],
      [['weaponMaster', 'Maître d’armes', 'Weapon master', 'Ta carte d’arme gagne 1 de puissance.', 'Your weapon card gains 1 power.', {wp: 1}],
        ['warCry', 'Cri de guerre', 'War cry', 'La 1re Frappe de chaque combat fait 10 % de dégâts en plus.', 'The 1st Strike of each fight deals 10% more damage.', {f1: .10}]],
      [['execution', 'Exécution', 'Execution', '+15 % de dégâts quand l’ennemi a moins de 30 % de sa vie.', '+15% damage while the enemy is below 30% health.', {ex: .15}],
        ['ironBlood', 'Sang de fer', 'Iron blood', 'Les coups de l’ennemi te font 5 % de dégâts en moins.', 'Enemy hits deal 5% less damage to you.', {def: .05}]],
      [['legendaryWeapon', 'Arme légendaire', 'Legendary weapon', 'Ta carte d’arme gagne 2 de puissance.', 'Your weapon card gains 2 power.', {wp: 2}],
        ['warSmith', 'Forgeron de guerre', 'Warsmith', '+2 points par carte comptée.', '+2 chips per scored card.', {ch: 2}]],
      [['titan', 'Titan', 'Titan', '+3 points par carte comptée.', '+3 chips per scored card.', {ch: 3}],
        ['shieldBreaker', 'Brise-bouclier', 'Shieldbreaker', 'Tes Frappes traversent la Carapace. Dégâts contre les Boss +6 %.', 'Your Strikes go through Carapace. Damage to Bosses +6%.', {pierce: 1, raid: .06}]]
    ],
    r: [
      [['stride', 'Foulée', 'Stride', 'Esquive +2 %.', 'Dodge +2%.', {dodge: .02}],
        ['enduring', 'Endurant', 'Enduring', 'PV max +5 %.', 'Max HP +5%.', {hp: .05}]],
      [['wolfStride', 'Pas de loup', 'Wolf stride', '+1 Défausse au 1er combat de chaque Profondeur. Au raid, 1 énergie de plus en réserve.', '+1 Discard in the 1st fight of each Depth. In the raid, 1 more stored energy.', {d0: 1, nrg: 1}],
        ['tracker', 'Traqueur', 'Tracker', 'Dégâts contre les Boss +5 %. Au raid, leur Posture se remplit 10 % plus vite.', 'Damage to Bosses +5%. In the raid, their Posture fills 10% faster.', {raid: .05, posture: .10}]],
      [['longBreath', 'Souffle long', 'Long breath', 'PV max +8 %.', 'Max HP +8%.', {hp: .08}],
        ['openingShot', 'Tir d’ouverture', 'Opening shot', 'La 1re Frappe de chaque combat fait 15 % de dégâts en plus.', 'The 1st Strike of each fight deals 15% more damage.', {f1: .15}]],
      [['livingWall', 'Rempart vivant', 'Living wall', 'Les coups de l’ennemi te font 6 % de dégâts en moins.', 'Enemy hits deal 6% less damage to you.', {def: .06}],
        ['wildBond', 'Lien sauvage', 'Wild bond', 'La Parade de ton familier te rend 6 PV de plus.', 'Your familiar’s Parry restores 6 more HP.', {ph: 6}]],
      [['eliteHunter', 'Chasseur d’élite', 'Elite hunter', 'Dégâts contre les Boss +12 %.', 'Damage to Bosses +12%.', {raid: .12}],
        ['steadfast', 'Inébranlable', 'Steadfast', 'PV max +8 %, et les coups de l’ennemi te font 6 % de dégâts en moins.', 'Max HP +8%, and enemy hits deal 6% less damage to you.', {hp: .08, def: .06}]]
    ],
    m: [
      [['innerFlow', 'Flux intérieur', 'Inner flow', '+1 Défausse au 1er combat de chaque Profondeur.', '+1 Discard in the 1st fight of each Depth.', {d0: 1}],
        ['calm', 'Calme', 'Calm', '+1 point par carte comptée.', '+1 chip per scored card.', {ch: 1}]],
      [['rhythm', 'Rythme', 'Rhythm', 'Dans un combat, chaque Frappe fait 4 % de dégâts de plus que la précédente.', 'In a fight, each Strike deals 4% more damage than the last.', {ry: .04}],
        ['venomPalm', 'Paume venimeuse', 'Venom palm', 'Chaque Frappe laisse une Brûlure de 5 % de ses dégâts.', 'Each Strike leaves a Burn worth 5% of its damage.', {burn: .05}]],
      [['clearMind', 'Esprit clair', 'Clear mind', '+1 Défausse contre chaque Boss.', '+1 Discard against each Boss.', {d2: 1}],
        ['activeMeditation', 'Méditation active', 'Active meditation', 'Tu récupères 3 PV après chaque combat gagné.', 'You recover 3 HP after each fight won.', {wh: 3}]],
      [['ironFist', 'Poing de fer', 'Iron fist', 'Dégâts contre les Boss +8 %.', 'Damage to Bosses +8%.', {raid: .08}],
        ['fistEcho', 'Écho du poing', 'Fist echo', 'Chaque Frappe laisse une Brûlure de 8 % de ses dégâts.', 'Each Strike leaves a Burn worth 8% of its damage.', {burn: .08}]],
      [['enlightenment', 'Illumination', 'Enlightenment', '+1 multi à chaque Frappe.', '+1 mult on every Strike.', {mu: 1}],
        ['grandmaster', 'Grand maître', 'Grandmaster', 'Ta carte d’arme gagne 2 de puissance, et +1 point par carte comptée.', 'Your weapon card gains 2 power, and +1 chip per scored card.', {wp: 2, ch: 1}]]
    ],
    s: [
      [['lightMending', 'Soin léger', 'Light mending', 'Tu récupères 2 PV après chaque combat gagné.', 'You recover 2 HP after each fight won.', {wh: 2}],
        ['clarity', 'Clarté', 'Clarity', 'Tous tes soins +15 %.', 'All your healing +15%.', {hx: .15}]],
      [['beastFriend', 'Ami des bêtes', 'Beast friend', 'La Parade de ton familier te rend 4 PV de plus.', 'Your familiar’s Parry restores 4 more HP.', {ph: 4}],
        ['harmony', 'Harmonie', 'Harmony', 'PV max +6 %.', 'Max HP +6%.', {hp: .06}]],
      [['wellspring', 'Source', 'Wellspring', 'Tous tes soins +25 %.', 'All your healing +25%.', {hx: .25}],
        ['keenEye', 'Œil vif', 'Keen eye', '+2 points par carte comptée.', '+2 chips per scored card.', {ch: 2}]],
      [['deepBond', 'Lien profond', 'Deep bond', 'La Parade de ton familier te rend 8 PV de plus.', 'Your familiar’s Parry restores 8 more HP.', {ph: 8}],
        ['harvest', 'Récolte', 'Harvest', '+1 Or à chaque combat gagné. Or de fin de descente +10 %.', '+1 Gold for each fight won. End-of-run Gold +10%.', {gold: 1, pay: .10}]],
      [['guardian', 'Gardien', 'Guardian', 'Dégâts contre les Boss +8 %, et les coups de l’ennemi te font 5 % de dégâts en moins.', 'Damage to Bosses +8%, and enemy hits deal 5% less damage to you.', {raid: .08, def: .05}],
        ['blessing', 'Bénédiction', 'Blessing', 'PV max +8 %, et tu récupères 4 PV après chaque combat gagné.', 'Max HP +8%, and you recover 4 HP after each fight won.', {hp: .08, wh: 4}]]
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
