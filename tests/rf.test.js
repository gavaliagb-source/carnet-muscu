const test = require('node:test');
const assert = require('node:assert/strict');
const RF = require('../rf-engine.js');

/* Le Puits des Runes (12.210.0) : règles pures */
test('une run commence avec 5 dés, 100 PV, 4 Or et le premier combat', () => {
  const run = RF.newRun({seed: 7, cls: 'g'}); const c = RF.startFight(run);
  assert.equal(run.dice.length, 5); assert.equal(run.hp, 100); assert.equal(run.gold, 4);
  assert.equal(c.foe.hp, RF.TUNE.hp[1]); assert.equal(c.rolls, RF.TUNE.rolls); assert.equal(c.face.length, 5);
});
test('dégâts = points × multi, les Runes × multiplient à la fin', () => {
  const run = RF.newRun({seed: 1, cls: 's'}), c = RF.startFight(run);
  run.dice[0] = [{k: 'atk', v: 10}]; run.dice[1] = [{k: 'mul', v: 2}]; c.face = [0, 0, 0, 0, 0];
  let r = RF.score(run, c, [0, 1]); assert.equal(r.ch, 10); assert.equal(r.mu, 3); assert.equal(r.dmg, 30);
  run.runes = ['fureur']; r = RF.score(run, c, [0, 1]); assert.equal(r.mu, 7); assert.equal(r.dmg, 70);
  assert.ok(r.ev.some(e => e.t === 'rune' && e.id === 'fureur'), 'l’étape de la Rune est rendue pour l’écran');
});
test('la classe compte : Guerrier +2 par Épée, Moine commence à 3', () => {
  const g = RF.newRun({seed: 1, cls: 'g'}), cg = RF.startFight(g); g.dice[0] = [{k: 'atk', v: 10}]; cg.face = [0, 0, 0, 0, 0];
  assert.equal(RF.score(g, cg, [0]).ch, 12);
  const m = RF.newRun({seed: 1, cls: 'm'}), cm = RF.startFight(m); m.dice[0] = [{k: 'atk', v: 10}]; cm.face = [0, 0, 0, 0, 0];
  assert.equal(RF.score(m, cm, [0]).mu, 3);
});
test('relancer change seulement les dés non choisis, puis s’arrête', () => {
  const run = RF.newRun({seed: 3}), c = RF.startFight(run); RF.toggle(run, c, 0); const f0 = c.face[0];
  for (let k = 0; k < 5; k++) RF.reroll(run, c);
  assert.equal(c.face[0], f0); assert.equal(c.rolls, 0); assert.equal(RF.reroll(run, c), false);
});
test('l’ennemi frappe quand son compte à rebours tombe à 0, le Bouclier bloque', () => {
  const run = RF.newRun({seed: 5}), c = RF.startFight(run); c.foe.hp = c.foe.max = 1e9; c.foe.cd = 1; c.foe.atk = 20;
  run.dice[0] = [{k: 'def', v: 8}]; c.face[0] = 0; c.sel = [0];
  const res = RF.play(run, c); assert.equal(res.hits[0].loss, 12); assert.equal(run.hp, 88); assert.equal(c.foe.cd, c.foe.cdMax);
});
test('une victoire paie l’Or, puis la boutique ; acheter, vendre', () => {
  const run = RF.newRun({seed: 9}), c = RF.startFight(run); c.foe.hp = 1; run.dice[0] = [{k: 'atk', v: 9}]; c.face[0] = 0; c.sel = [0];
  const g0 = run.gold, res = RF.play(run, c); assert.equal(c.over, 'win'); assert.ok(run.gold > g0); assert.ok(res.pay.base > 0);
  const s = RF.next(run); assert.equal(run.kind, 1); assert.ok(s.runes.length && s.items.length);
  run.gold = 99; assert.equal(RF.buyRune(run, 0), 'ok'); assert.equal(run.runes.length, 1);
  const g1 = run.gold; RF.sell(run, 0); assert.equal(run.runes.length, 0); assert.ok(run.gold > g1);
  RF.leaveShop(run); assert.ok(run.fight && !run.shop);
});
test('le Boss a une règle, et la Profondeur 8 gagnée finit la run', () => {
  const run = RF.newRun({seed: 11}); run.kind = 2; const c = RF.startFight(run); assert.equal(c.mod.length, 1); assert.ok(RF.MODS[c.mod[0]]);
  run.ante = RF.TUNE.antes; c.foe.hp = 1; run.dice[0] = [{k: 'atk', v: 9}]; c.face[0] = 0; c.sel = [0]; RF.play(run, c); assert.equal(run.over, 'win');
  RF.goEndless(run); assert.equal(run.ante, RF.TUNE.antes + 1); assert.equal(run.over, null);
});
test('toutes les Runes se calculent sans erreur et les textes sont en deux langues', () => {
  for (const id of Object.keys(RF.RUNES)) {
    const run = RF.newRun({seed: 2, cls: 'gr'}), c = RF.startFight(run); run.runes = [id, 'fureur']; c.sel = [0, 1, 2];
    const d = RF.RUNES[id].d(run); assert.equal(d.length, 2); assert.ok(d[0] && d[1]);
    const r = RF.score(run, c); assert.ok(Number.isFinite(r.dmg), id); RF.play(run, c);
  }
});
test('équilibrage : le bot gagne rarement, mais passe souvent la Profondeur 3', () => {
  let win = 0, deep = 0; const N = 80;
  for (let s = 1; s <= N; s++) { const r = RF.botRun(s * 97); if (r.win) win++; if (r.ante >= 4) deep++; }
  assert.ok(win / N < .25, 'trop facile : ' + win); assert.ok(deep / N > .4, 'trop dur : ' + deep);
});
