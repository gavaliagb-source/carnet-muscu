/* 12.131.0 : chaque effet affiché agit vraiment (talents de classe, Esquive, familier, face d'arme, Charge) */
const test = require('node:test'), assert = require('node:assert/strict');
const A = require('../arena-engine.js'), V2 = require('../runelift-v2.js'), RT = require('../raid-talents.js');
const stats = {maxHp: 330, baseDmg: 24, parry: 40, classKey: 'g', familiar: 'damage', famPow: 1};
/* Leviers lus par le Donjon (gearFx), par eqCur (wp) et par le raid (heroRaid : raid, nrg, posture) */
const LIVE = ['dmg', 'parry', 'heal', 'poison', 'hp', 'roll1', 'pay', 'fam', 'wp', 'raid', 'nrg', 'posture'];

test('talents de classe : 40 choix, chacun avec un effet branché, sans XP ni ancien raid', () => {
  const all = ['g', 'r', 'm', 's'].flatMap(k => RT.options[k].flat());
  assert.equal(all.length, 40);
  for (const [id, fr, en, dFr, dEn, fx] of all) {
    assert.ok(fx && Object.keys(fx).length, `${id} : un effet`);
    assert.ok(Object.keys(fx).every(k => LIVE.includes(k)), `${id} : seulement des leviers branchés (${Object.keys(fx)})`);
    assert.ok(fr && en && dFr && dEn, `${id} : textes fr et en`);
    assert.ok(!/Résonance|Marque|Réaction|énergie par séance|XP|Garde/.test(dFr), `${id} : plus de mécanique de l’ancien raid ni d’XP`);
  }
  assert.equal(new Set(all.map(o => o[0])).size, 40, 'identifiants uniques');
  for (const k of ['gm', 'gs', 'gr', 'mr', 'rs', 'ms']) for (let i = 0; i < 5; i++) assert.equal(RT.choices(k, i).length, 2, `${k} palier ${i}`);
  const combat = Object.values(V2.CTREE).flatMap(B => B.nodes.map(n => n[1][0]));
  assert.ok(all.every(o => !combat.includes(o[1])), 'aucun talent de classe ne porte le nom d’un talent de combat');
});

test('gearFx : Esquive, familier et face d’arme, bornés', () => {
  const g = A.gearFx({weapon: {t: 'staff', r: 1, gems: []}, fx: {dodge: .08, fam: .2, cdm: 1}}, 0);
  assert.equal(g.dr, .08); assert.equal(g.mul.fam, 1.2); assert.deepEqual(g.face, {k: 'psn', v: 3}, 'Bâton : Poison 2 + 1 point');
  const big = A.gearFx({fx: {dodge: .9, fam: 3}}, 0);
  assert.equal(big.dr, .15); assert.equal(big.mul.fam, 1.5);
  assert.equal(A.gearFx({fx: {}}, 0).dr, 0);
});

test('Esquive : le héros prend moins, le familier non ; au moins 1 dégât', () => {
  const run = A.newRun({stats, seed: 3, gear: {fx: {dodge: .1}}});
  assert.equal(run.gx.dr, .1);
  const c = A.startFight(run);
  assert.equal(A.hitOn(c, 'hero', 100), 90); assert.equal(A.hitOn(c, 'fam', 100), 100); assert.equal(A.hitOn(c, 'hero', 1), 1);
  const f = c.foes[0]; f.intent = {dmg: 50, hits: 1, guard: 0, target: 'both'}; c.foes.slice(1).forEach(x => { x.intent = {dmg: 0, hits: 1, guard: 0, target: 'hero'}; });
  const inc = A.incoming(c);
  assert.equal(inc.hero.raw, 45); assert.equal(inc.fam.raw, 50);
  const nod = A.startFight(A.newRun({stats, seed: 3}));
  assert.equal(A.hitOn(nod, 'hero', 100), 100, 'sans Esquive, rien ne change');
});

test('familier : ses dés et ses PV comptent plus', () => {
  const base = A.newRun({stats, seed: 4}), up = A.newRun({stats, seed: 4, gear: {fx: {fam: .2}}});
  assert.equal(up.allies[1].maxHp, Math.round(base.allies[1].maxHp * 1.2));
  const c = A.startFight(up), d = c.dice.find(x => x.owner === 'fam'), h = c.dice.find(x => x.owner === 'hero'), f = {k: 'atk', v: 2};
  assert.equal(A.amount(c, f, d), Math.round(A.points(c, f, d) * c.unit.atk * 1.2));
  assert.equal(A.amount(c, f, h), Math.round(A.points(c, f, h) * c.unit.atk), 'les dés du héros ne changent pas');
});
