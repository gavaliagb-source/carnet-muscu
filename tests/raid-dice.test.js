/* Phase 5.1 : règles pures du raid aux 5 dés (raid-dice.js) et miroir des règles Firestore raid11 */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const RD = require('../raid-dice.js');
const E = require('../rogue-engine.js');

test('énergie par séance : 0, 1, 2 ou 3', () => {
  assert.strictEqual(RD.energyOf({sets: 2, min: 60}), 0);
  assert.strictEqual(RD.energyOf({sets: 3, min: 10}), 1);
  assert.strictEqual(RD.energyOf({sets: 12, min: 10}), 2);
  assert.strictEqual(RD.energyOf({sets: 5, min: 30}), 2);
  assert.strictEqual(RD.energyOf({sets: 5, min: 10, pr: 1}), 3);
});

test('stock : plafond de 6, dépenses rejouées dans l’ordre', () => {
  const g = [{t: 1, e: 3}, {t: 2, e: 3}, {t: 3, e: 3}];
  assert.strictEqual(RD.energy(g, [], 6, 10).stock, 6);
  assert.strictEqual(RD.energy(g, [4, 5], 6, 10).stock, 4);
  /* l'énergie gagnée au-delà du plafond est perdue, même si on dépense ensuite */
  assert.strictEqual(RD.energy([{t: 1, e: 3}, {t: 2, e: 3}, {t: 3, e: 3}, ], [4], 6, 10).stock, 5);
  assert.strictEqual(RD.energy(g, [], 7, 10).stock, 7);
});

test('PV du boss selon la taille de la guilde', () => {
  assert.strictEqual(RD.hpFor(1), 5000);
  assert.strictEqual(RD.hpFor(4), 20000);
  assert.strictEqual(RD.hpFor(40), 60000);
});

test('apply : dégâts plafonnés, PV jamais négatifs, un seul membre change', () => {
  let st = RD.empty('2026-12-07', 2, 1, 0);
  const a = RD.apply(st, 'u1', 'Ana', 9999, 1);
  assert.strictEqual(a.p.u1.d, RD.ASSAULT_CAP);
  assert.strictEqual(a.hp, 5000 - RD.ASSAULT_CAP);
  assert.ok(RD.validStep(st, a, 'u1'));
  const b = RD.apply(a, 'u2', 'Bo', 3000, 2);
  assert.strictEqual(b.hp, 0);
  assert.strictEqual(b.p.u2.d, 5000 - RD.ASSAULT_CAP);
  assert.ok(RD.done(b));
  assert.deepStrictEqual(RD.rows(b).map(x => x.uid), ['u1', 'u2']);
  assert.ok(Math.abs(RD.share(b, 'u1') - .8) < 1e-9);
});

test('assaut : 3 tours joués avec le moteur du Donjon, dégâts mesurés', () => {
  const player = {...E.playerStats({level: 10, endurance: 10, critChance: 0, classKey: 'ms', weapon: 'n'}), baseDmg: 22, parry: 26};
  let {combat: c} = RD.start(E, player, {week: '2026-12-07', uid: 'u1', n: 1, boss: 0});
  const Sim = require('../scripts/rogue-sim.js');
  assert.ok(c.raid11);
  assert.strictEqual(c.enemy.maxHp, c.enemy.hp);
  let guard = 0;
  while (!RD.over(c) && guard++ < 200) {
    const t = c.turn; c = Sim.playTurn(c);
    if (c.turn === t && !c.over) c = E.act(c, {type: 'endTurn'}).state;
  }
  assert.ok(RD.over(c));
  const d = RD.damage(c);
  assert.ok(d > 0 && d <= RD.ASSAULT_CAP, String(d));
  assert.ok(c.raid11 && c.raid11.week === '2026-12-07');
});

test('même semaine, même joueur, même numéro : même hasard', () => {
  assert.strictEqual(RD.seed('2026-12-07', 'u1', 1), RD.seed('2026-12-07', 'u1', 1));
  assert.notStrictEqual(RD.seed('2026-12-07', 'u1', 1), RD.seed('2026-12-07', 'u1', 2));
  assert.strictEqual(typeof RD.seed('2026-12-07', 'u1', 1), 'number');
});

test('firestore.rules : raid11 lisible par les membres, écriture bornée', () => {
  const r = fs.readFileSync(path.join(__dirname, '..', 'firestore.rules'), 'utf8');
  assert.match(r, /match \/raid11\/\{week\}/);
  assert.match(r, /after\.d - before\.d <= 4000/);
  assert.match(r, /n\.p\.diff\(o\.p\)\.affectedKeys\(\)\.hasOnly\(\[me\]\)/);
  assert.match(r, /duration\.value\(20, 's'\)/);
  assert.strictEqual(RD.ASSAULT_CAP, 4000);
});
