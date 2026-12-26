/* Score du jour et note des repas (food-score.js) : règles pures */
const test = require('node:test'), assert = require('node:assert');
const F = require('../food-score.js');

test('journée parfaite près de 100, journée vide = rien', () => {
  const d = F.day({cnt: 8, k: 2200, p: 170, fi: 32, fin: 6, su: 40, sun: 5, na: 1800, nan: 5, vit: [1, 1, .9], kcal: 2200, prot: 170, frac: 1, moved: true, steps: 9000});
  assert.ok(d.tot >= 97, 'tot ' + d.tot); assert.equal(d.grade, 3);
  assert.equal(F.day({cnt: 0}), null);
});

test('trop manger fait baisser Manger, jamais sous 0', () => {
  const a = F.day({cnt: 5, k: 2200, p: 150, kcal: 2200, prot: 150, frac: 1}), b = F.day({cnt: 5, k: 3300, p: 150, kcal: 2200, prot: 150, frac: 1}), c = F.day({cnt: 5, k: 9000, p: 150, kcal: 2200, prot: 150, frac: 1});
  assert.equal(a.parts.eat, 30); assert.equal(b.parts.eat, 0); assert.equal(c.parts.eat, 0); assert.ok(b.why.some(w => w.c === 'kover'));
});

test('le matin, avoir peu mangé n’est pas une faute', () => {
  const m = F.day({cnt: 1, k: 450, p: 30, kcal: 2200, prot: 150, frac: F.frac(9)});
  assert.ok(m.parts.eat >= 25, 'eat ' + m.parts.eat); assert.ok(m.parts.prot >= 18, 'prot ' + m.parts.prot); assert.ok(m.today);
  assert.equal(F.frac(3), .15); assert.equal(F.frac(22), 1);
});

test('valeurs inconnues : à moitié, pas à zéro', () => {
  const d = F.day({cnt: 3, k: 2000, p: 150, kcal: 2000, prot: 150, frac: 1});
  assert.equal(d.parts.qual, 10);
});

test('bouger : séance, jour de repos prévu, pas', () => {
  const b = {cnt: 3, k: 2000, p: 150, kcal: 2000, prot: 150, frac: 1};
  assert.equal(F.day({...b, moved: true}).parts.move, 25);
  assert.equal(F.day({...b, rest: true}).parts.move, 20);
  assert.equal(F.day({...b, rest: true, steps: 8000}).parts.move, 25);
  assert.equal(F.day({...b, steps: 4000}).parts.move, 5);
  assert.equal(F.day(b).parts.move, 0);
});

test('repas : protéiné et bien coté > sucré et pauvre', () => {
  const good = F.meal({cnt: 3, k: 550, p: 45, ns: ['a', 'b'], su: 8, sun: 2, target: 600});
  const bad = F.meal({cnt: 2, k: 900, p: 8, ns: ['e', 'd'], su: 70, sun: 2, target: 400});
  assert.ok(good.tot >= 85, 'good ' + good.tot); assert.ok(bad.tot <= 20, 'bad ' + bad.tot);
  assert.ok(bad.why.some(w => w.c === 'msug') && bad.why.some(w => w.c === 'mbig'));
  assert.equal(F.meal({cnt: 0, k: 0}), null);
});

test('paliers de poids : perte et prise, kg et lb', () => {
  assert.deepEqual(F.steps(90, 80, 87.4, 'kg'), {n: 2, all: 10, st: 1, next: .4, dir: -1});
  assert.equal(F.steps(150, 170, 155, 'lb').n, 2);
  assert.equal(F.steps(90, 80, 92, 'kg').n, 0, 'en sens inverse : aucun palier');
  assert.equal(F.steps(90, 80, 70, 'kg').n, 10, 'au-delà de l’objectif : plafonné');
  assert.equal(F.steps(90, 90, 90, 'kg'), null);
});
