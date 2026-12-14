/* Arène (mode test) : règles du nouveau combat (arena-engine.js) */
const test = require('node:test'), assert = require('node:assert/strict');
const A = require('../arena-engine.js');
const stats = {maxHp: 330, baseDmg: 24, parry: 40, familiar: 'damage', famPow: 1.5};
const fresh = (s = stats, seed = 5) => { const run = A.newRun({stats: s, seed}); return {run, c: A.startFight(run)}; };
const setFaces = (c, list) => { c.dice.forEach((d, k) => { d.faces = d.faces.map(() => ({k: list[k][0], v: list[k][1] || 0})); }); return c; };

test('Arène : dés fixes, 2 faces vides par dé de départ, le familier a son dé', () => {
  const {run, c} = fresh();
  assert.equal(run.dice.length, 5); assert.deepEqual(run.dice.map(d => d.owner), ['hero', 'hero', 'hero', 'hero', 'fam']);
  assert.ok(run.dice.every(d => d.faces.length === 6 && d.faces.filter(f => f.k === 'blank').length === 2));
  assert.ok(run.dice.every(d => d.faces.every(f => f.k !== 'or' && A.KINDS[f.k])), 'pas d’Or ni d’Éclair sur les dés');
  assert.deepEqual(run.unit, {atk: 12, def: 20, heal: 17});
  assert.equal(run.allies.length, 2); assert.equal(run.allies[1].maxHp, Math.round(330 * .4 * 1.5));
  assert.equal(A.newRun({stats: {maxHp: 200, baseDmg: 16, parry: 26}, seed: 1}).allies.length, 1, 'sans familier : le héros seul, avec 5 dés à lui');
  assert.deepEqual([c.phase, c.rolls, c.turn, c.foes.length], ['roll', 3, 1, 3]);
  assert.ok(c.foes.every(f => f.hp === f.maxHp && f.intent && ['hero', 'fam', 'both'].includes(f.intent.target)), 'chaque ennemi annonce sa cible');
});

test('Arène : 3 Relances, les dés gardés ne bougent pas', () => {
  let {c} = fresh();
  c = A.act(c, {type: 'lock', k: 0}).state; const kept = c.dice[0].side;
  for (let n = 0; n < 3; n++) { const o = A.act(c, {type: 'roll'}); assert.equal(o.error, undefined); assert.ok(!o.events[0].which.includes(0)); c = o.state; assert.equal(c.dice[0].side, kept); }
  assert.equal(c.rolls, 0); assert.equal(A.act(c, {type: 'roll'}).error, 'rolls');
  assert.equal(A.act(c, {type: 'use', k: 0, to: 'f0'}).error, 'die', 'on ne joue pas un dé avant d’avoir fini de relancer');
});

test('Arène : un dé à la fois, sur la cible choisie', () => {
  let {c} = fresh(); setFaces(c, [['atk', 2], ['def', 2], ['heal', 1], ['all', 1], ['blank']]);
  c = A.act(c, {type: 'done'}).state;
  assert.deepEqual(A.targets(c, 0), ['f0', 'f1', 'f2']); assert.deepEqual(A.targets(c, 1), ['hero', 'fam']); assert.deepEqual(A.targets(c, 3), ['*']); assert.deepEqual(A.targets(c, 4), [], 'une face vide ne se joue pas');
  const hp1 = c.foes[1].hp; let o = A.act(c, {type: 'use', k: 0, to: 'f1'});
  assert.equal(o.state.foes[1].hp, Math.max(0, hp1 - 24)); assert.equal(o.state.foes[0].hp, c.foes[0].hp, 'les autres ennemis ne sont pas touchés');
  assert.equal(A.act(o.state, {type: 'use', k: 0, to: 'f1'}).error, 'die', 'un dé ne se joue qu’une fois');
  assert.equal(A.act(c, {type: 'use', k: 0, to: 'hero'}).error, 'target');
  c = o.state; o = A.act(c, {type: 'use', k: 1, to: 'fam'}); assert.equal(o.state.allies[1].shield, 40); assert.equal(o.state.allies[0].shield, 0);
  c = o.state; c.allies[0].hp -= 10; o = A.act(c, {type: 'use', k: 2, to: 'hero'}); assert.equal(o.state.allies[0].hp, c.allies[0].hp + 10, 'le Soin ne dépasse pas les PV max');
  c = o.state; const before = c.foes.map(f => f.hp); o = A.act(c, {type: 'use', k: 3});
  assert.deepEqual(o.state.foes.map(f => f.hp), before.map(h => Math.max(0, h - 12)), 'le Fauchage touche tous les ennemis');
});

test('Arène : les ennemis frappent la cible annoncée, le Bouclier ne dure qu’un tour, la prévision est juste', () => {
  let {c} = fresh(); setFaces(c, [['def', 1], ['blank'], ['blank'], ['blank'], ['blank']]);
  c.foes.forEach((f, n) => { f.intent = {dmg: 30, hits: 1, guard: 0, target: n === 0 ? 'fam' : 'hero'}; });
  c = A.act(c, {type: 'done'}).state; c = A.act(c, {type: 'use', k: 0, to: 'hero'}).state;
  const inc = A.incoming(c); assert.deepEqual([inc.hero.raw, inc.hero.loss, inc.fam.raw, inc.fam.loss], [60, 40, 30, 30]);
  const hp = c.allies.map(a => a.hp), o = A.act(c, {type: 'end'});
  assert.deepEqual(o.state.allies.map(a => a.hp), [hp[0] - 40, hp[1] - 30]);
  assert.equal(o.state.turn, 2); assert.equal(o.state.allies[0].shield, 0); assert.equal(o.state.rolls, 3); assert.equal(o.state.phase, 'roll');
});

test('Arène : familier K.-O. = son dé ne roule plus et les coups vont au héros ; héros mort = perdu ; tous morts = gagné', () => {
  let {c} = fresh(); c.allies[1].hp = 1; c.foes.forEach(f => { f.intent = {dmg: 5, hits: 1, guard: 0, target: 'fam'}; });
  const hero = c.allies[0].hp; let o = A.act(c, {type: 'end'});
  assert.ok(o.events.some(e => e.t === 'famKo')); assert.equal(o.state.allies[1].hp, 0); assert.equal(o.state.dice[4].out, true);
  assert.equal(o.state.allies[0].hp, hero - 10, 'les 2 coups restants passent au héros');
  assert.ok(o.state.foes.every(f => f.intent.target !== 'fam'), 'plus personne ne vise un familier K.-O.');
  c = o.state; c.allies[0].hp = 1; c.foes.forEach(f => { f.intent = {dmg: 5, hits: 1, guard: 0, target: 'hero'}; });
  assert.equal(A.act(c, {type: 'end'}).state.over, 'lose');
  ({c} = fresh()); setFaces(c, [['all', 9], ['blank'], ['blank'], ['blank'], ['blank']]); c.foes.forEach(f => { f.hp = 1; }); c = A.act(c, {type: 'done'}).state;
  o = A.act(c, {type: 'use', k: 0}); assert.equal(o.state.over, 'win'); assert.equal(A.act(o.state, {type: 'end'}).error, 'over');
});

test('Arène : Garde ennemie et Poison', () => {
  let {c} = fresh(); setFaces(c, [['atk', 1], ['psn', 2], ['blank'], ['blank'], ['blank']]);
  c.foes.forEach(f => { f.intent = {dmg: 0, hits: 1, guard: 0, target: 'hero'}; f.guard = 0; }); c.foes[0].guard = 10; c.foes[1].hp = c.foes[1].maxHp = 1000;
  c = A.act(c, {type: 'done'}).state; const h0 = c.foes[0].hp;
  c = A.act(c, {type: 'use', k: 0, to: 'f0'}).state; assert.deepEqual([c.foes[0].guard, c.foes[0].hp], [0, h0 - 2], 'la Garde absorbe d’abord');
  c = A.act(c, {type: 'use', k: 1, to: 'f1'}).state; assert.equal(c.foes[1].psn, 24);
  c = A.act(c, {type: 'end'}).state; assert.equal(c.foes[1].hp, 976); c = A.act(c, {type: 'end'}).state; assert.equal(c.foes[1].hp, 952, 'le Poison reste jusqu’à la fin du combat');
});

test('Arène : entre deux combats, la vie remonte et une face se pose sur un dé', () => {
  let {run, c} = fresh(); c.over = 'win'; c.allies[0].hp = 100; c.allies[1].hp = 0;
  run = A.finish(run, c);
  assert.equal(run.fight, 1); assert.equal(run.over, null); assert.equal(run.pending.offer.length, 3);
  assert.equal(run.allies[0].hp, 100 + Math.round(330 * A.REST.heal)); assert.equal(run.allies[1].hp, Math.round(run.allies[1].maxHp * A.REST.fam), 'le familier K.-O. revient');
  const f = run.pending.offer[1], side = run.dice[0].faces.findIndex(x => x.k === 'blank'); run = A.forge(run, 1, 0, side);
  assert.deepEqual(run.dice[0].faces[side], {k: f.k, v: f.v}); assert.equal(run.pending, null);
  const next = A.startFight(run); assert.equal(next.fight, 1); assert.deepEqual(next.dice[0].faces[side], {k: f.k, v: f.v}, 'la face posée est gardée au combat suivant');
  c = A.startFight(run); c.over = 'lose'; assert.equal(A.finish(run, c).over, 'lose');
  let r2 = {...run, fight: A.FIGHTS - 1}; c = A.startFight(r2); c.over = 'win'; assert.equal(A.finish(r2, c).over, 'win', 'dernier combat gagné : essai réussi');
});

test('Arène : même graine, même partie ; le joueur simulé gagne environ une fois sur deux', () => {
  assert.deepEqual(A.botRun(stats, 42), A.botRun(stats, 42));
  assert.deepEqual(A.TUNE, {hp: .55, dmg: 2.2});
  let win = 0; const N = 200; for (let s = 1; s <= N; s++) if (A.botRun(stats, s * 97).win) win++;
  assert.ok(win / N > .35 && win / N < .8, `victoires du joueur simulé : ${Math.round(100 * win / N)} %`);
});
