/* Banc d’essai « sans Rune » (12.74.0) : node scripts/rogue-gauntlet.js [graines]
   Étages 1 à 6 à la suite, sans Rune ni boutique, avec le héros du propriétaire (330 PV, 24 dégâts, Parade 40), en règles complètes (run.vet).
   Dit à quel étage on meurt, la durée des combats et les PV perdus, pour 3 joueurs simulés. Étalonné sur un journal réel (12.73.0). */
const E = require('../rogue-engine.js'), Sim = require('./rogue-sim.js'), M = require('../rogue-map.js');
const base = E.playerStats({level: 24, endurance: 20, power: 14, classKey: 'g', weapon: 'f', critChance: .12, load: 'l'});
const hero = {...base, maxHp: 330, hp: 330, baseDmg: 24, parry: 40};
const N = +(process.argv[2] || 300), path = process.argv[3] === 'mobs' ? [['mob', 1], ['mob', 2], ['mob', 3], ['mob', 4], ['mob', 5], ['mob', 6]] : [['mob', 1], ['mob', 2], ['mob', 3], ['mob', 4], ['elite', 5], ['mob', 6]]; /* « mobs » : le chemin sans Élite */
for (const skill of ['casual', 'expert', 'pro']) { Sim.setSkill(skill); const died = {}, turns = {}, lost = {}; let alive = 0;
  for (let s = 1; s <= N; s++) { /* 12.80.0 : FAM=damage|heal|break donne un familier éveillé (stade 2) qui se bat (PV, garde, dé du familier) ; FAMOLD=1 : familier d'avant (sans PV) pour comparer */
    const fk = process.env.FAM, pl = fk ? {...hero, familiar: fk, famPow: 1.5} : hero;
    let run = {...E.newRun({seed: s * 37, player: pl, fam: !!fk && !process.env.FAMOLD}), vet: 1}; let dead = 0;
    /* 12.78.0 : BAG=lame,lame ajoute des dés au sac ; CUT=3 retire 3 dés classiques d'abord (pour mesurer un sac mince) */
    for (let k = 0; k < +(process.env.CUT || 0); k++) run = E.removeDie(run, 0) || run;
    for (const id of (process.env.BAG || '').split(',').filter(Boolean)) run = E.addDie(run, id) || run;
    for (const [kind, f] of path) { const pool = kind === 'elite' ? M.ELITES : M.MOBS, enemy = pool[(s + f) % pool.length];
      const hp0 = run.player.hp; const {c} = Sim.fight(run, enemy, f, false);
      turns[f] = (turns[f] || 0) + c.turn; lost[f] = (lost[f] || 0) + (hp0 - Math.max(0, c.player.hp)); turns['n' + f] = (turns['n' + f] || 0) + 1;
      if (c.over !== 'win') { died[f] = (died[f] || 0) + 1; dead = 1; break; }
      run = E.afterCombat ? E.afterCombat(run, c).run || run : run; run.player.hp = Math.min(run.player.maxHp, Math.max(1, c.player.hp) + Math.round(run.player.maxHp * .15)); }
    if (!dead) alive++; }
  console.log(skill.padEnd(7), 'meurt à l’étage', path.map(([, f]) => f + ':' + Math.round(100 * (died[f] || 0) / N) + '%').join(' '), '| passe tout', Math.round(100 * alive / N) + '%', '| tours', path.map(([, f]) => (turns[f] / turns['n' + f]).toFixed(1)).join(' '), '| PV perdus', path.map(([, f]) => Math.round(lost[f] / turns['n' + f])).join(' ')); }
