#!/usr/bin/env node
/* Force de chaque Rune en Expédition de raid : le robot du Puits joue des expéditions avec une seule Rune de départ, contre les 4 éléments.
   Sert à refaire la liste XP_TOP de src/js/raid/expedition.js si les Runes changent. Lent (environ 15 minutes) : node scripts/raid-runes.js [parties par élément] */
const RF = require('../rf-engine.js');
function go(seed, deck, el) {
  const run = RF.newRun({seed, cls: 'g', deck: 'braise', stake: 0, free: true});
  run.raid = {wk: 'a', n: 1, name: '', art: '', el, broken: false, relays: []}; run.boss = {ante: 1, mod: null, foe: 'raid'};
  deck.forEach(id => { run.runes.push(id); run.seen.push(id); });
  for (let g = 0; !run.over && g < 20; g++) {
    while (RF.nextFreePack(run)) { if (RF.packPick(run, 0) !== 'ok') RF.skipPack(run); }
    RF.startFight(run); RF.botFight(run); if (run.over) break; RF.next(run); RF.botShop(run); RF.leaveShop(run);
  }
  return RF.raidOut(run).rf;
}
const n = +process.argv[2] || 24, mean = (d, el) => { let s = 0; for (let i = 1; i <= n; i++) s += go(i * 7919, d, el); return Math.round(s / n); };
console.log('sans Rune', RF.SK.map(e => mean([], e)).join(' '));
Object.keys(RF.RUNES).filter(k => RF.RUNES[k].r !== 'l').map(k => [k, ...RF.SK.map(e => mean([k], e))]).sort((a, b) => b.slice(1).reduce((x, y) => x + y) - a.slice(1).reduce((x, y) => x + y)).forEach(r => console.log(r.join(' ')));
