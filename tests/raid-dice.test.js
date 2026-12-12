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
  assert.match(r, /after\.d - before\.d <= \(brk \? 6000 : 4000\)/);
  assert.match(r, /n\.p\.diff\(o\.p\)\.affectedKeys\(\)\.hasOnly\(\[me\]\)/);
  assert.match(r, /duration\.value\(20, 's'\)/);
  assert.strictEqual(RD.ASSAULT_CAP, 4000);
});

/* ---------- 5.2 : Posture partagée et relais de statuts ---------- */
test('Posture : se remplit, se brise à 100 pour 6 h, dégâts × 1,5 et plafond 6 000', () => {
  let st = RD.empty('2026-12-07', 0, 4, 0);
  st = RD.apply(st, 'u1', 'A', 800, 1000, {gain: 30});
  assert.strictEqual(st.po, 30);
  assert.ok(RD.validStep(RD.empty('2026-12-07', 0, 4, 0), st, 'u1'));
  const before = {...st, po: 80};
  const br = RD.apply(before, 'u2', 'B', 800, 50000, {gain: 30});
  assert.strictEqual(br.po, 0);
  assert.strictEqual(br.bt, 50000);
  assert.ok(RD.validStep(before, br, 'u2'));
  assert.ok(RD.broken(br, 50000 + RD.BREAK_MS - 1));
  assert.ok(!RD.broken(br, 50000 + RD.BREAK_MS));
  assert.strictEqual(RD.capFor(br, 60000), 6000);
  /* brisé : la Posture ne bouge pas, 6 000 au plus */
  const hit = RD.apply(br, 'u1', 'A', 9000, 80000, {gain: 40});
  assert.strictEqual(hit.po, 0);
  assert.strictEqual(hit.p.u1.d, 800 + 6000);
  assert.ok(RD.validStep(br, hit, 'u1'));
  /* tricher : gain trop gros, rupture trop tôt */
  assert.ok(!RD.validStep(st, {...RD.apply(st, 'u1', 'A', 100, 70000), po: st.po + 50}, 'u1'));
  assert.ok(!RD.validStep(st, {...RD.apply(st, 'u1', 'A', 100, 70000), po: 0, bt: 70000}, 'u1'));
});

test('Posture gagnée : dégâts et statuts laissés, bonus du Monument, plafond 46', () => {
  assert.strictEqual(RD.postureGain(0, 0), 10);
  assert.strictEqual(RD.postureGain(800, 0), 20);
  assert.strictEqual(RD.postureGain(800, 2), 32);
  assert.strictEqual(RD.postureGain(5000, 3), 40);
  assert.strictEqual(RD.postureGain(5000, 3, .15), 46);
});

test('Relais : un par sorte, 6 h, seul l’auteur pose le sien', () => {
  const st0 = RD.empty('2026-12-07', 0, 2, 0);
  const st = RD.apply(st0, 'u1', 'A', 500, 1000, {gain: 10, left: ['poi', 'mar']});
  assert.deepStrictEqual(RD.relays(st, 2000), ['poi', 'mar']);
  assert.deepStrictEqual(RD.relays(st, 1000 + RD.RELAY_MS), []);
  assert.ok(RD.validStep(st0, st, 'u1'));
  const forged = {...RD.apply(st, 'u2', 'B', 500, 30000), rl: {...st.rl, ble: {u: 'u1', t: 30000}}};
  assert.ok(!RD.validStep(st, forged, 'u2'), 'un relais au nom d’un autre est refusé');
  const gone = {...RD.apply(st, 'u2', 'B', 500, 30000), rl: {}};
  assert.ok(!RD.validStep(st, gone, 'u2'), 'un relais ne disparaît pas');
});

test('assaut avec relais et boss brisé : statuts au départ, dégâts × 1,5', () => {
  const player = {...E.playerStats({level: 10, endurance: 10, critChance: 0, classKey: 'ms', weapon: 'n'}), baseDmg: 22, parry: 26};
  const {combat: c} = RD.start(E, player, {week: '2026-12-07', uid: 'u1', n: 1, boss: 2, relays: ['poi', 'ble', 'mar'], broken: true});
  assert.ok(c.enemy.poison > 0 && c.enemy.bleed > 0 && c.enemy.marked > 0);
  assert.deepStrictEqual(RD.leftOf(c), ['poi', 'ble', 'mar']);
  c.enemy.hp = c.enemy.maxHp - 1000;
  assert.strictEqual(RD.damage(c), 1500);
  c.enemy.hp = c.enemy.maxHp - 5000;
  assert.strictEqual(RD.damage(c), 6000);
});

test('firestore.rules : Posture et relais contrôlés', () => {
  const r = fs.readFileSync(path.join(__dirname, '..', 'firestore.rules'), 'utf8');
  assert.match(r, /n\.po >= 0 && n\.po < 100/);
  assert.match(r, /n\.po == 0 && op >= 54 && n\.bt == request\.time/);
  assert.match(r, /brk \? 6000 : 4000/);
  assert.match(r, /function raid11Relay/);
  assert.strictEqual(RD.PO_MAX - RD.PO_CAP, 54);
});

test('12.37.1 : le cardio seul donne de l’énergie (1 dès 20 min, 2 dès 45 min)', () => {
  assert.strictEqual(RD.energyOf({sets: 1, min: 15, cmin: 15}), 0);
  assert.strictEqual(RD.energyOf({sets: 1, min: 20, cmin: 20}), 1);
  assert.strictEqual(RD.energyOf({sets: 1, min: 30, cmin: 30}), 1);
  assert.strictEqual(RD.energyOf({sets: 1, min: 45, cmin: 45}), 2);
  assert.strictEqual(RD.energyOf({sets: 4, min: 10, cmin: 0}), 1, 'la muscu ne change pas');
});

/* 12.55.0 : Expédition de raid */
test('expédition : vagues, faiblesse de la semaine, dégâts du boss seulement', () => {
  assert.equal(RD.WAVES.length, 4);
  assert.equal(RD.waveFoe('2026-W50', 'u', 1, 0), RD.waveFoe('2026-W50', 'u', 1, 0), 'même ennemi pour le même assaut');
  assert.ok(['ble', 'hit'].includes(RD.weakOf('2026-W50')));
  const wave = {enemy: {maxHp: 100, hp: 0}, raid11: {wave: 2}, stats: {}};
  assert.equal(RD.damage(wave), 0, 'une vague ne compte pas pour la guilde');
  const boss = w => ({enemy: {maxHp: 1e7, hp: 1e7 - 1000}, raid11: {boss: 1, weak: w}, stats: {bleedDmg: 400}});
  assert.equal(RD.damage(boss('ble')), Math.round(1000 + 400 * .6 - 600 * .2), 'faible au Saignement');
  assert.equal(RD.damage(boss('hit')), Math.round(1000 - 400 * .3 + 600 * .25), 'faible aux coups');
  assert.ok(RD.over({turn: 5, raid11: {wave: 1, turns: 99}}) === false && RD.over({turn: 4, raid11: {boss: 1, turns: 3}}));
});
