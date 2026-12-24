const test = require('node:test');
const assert = require('node:assert/strict');
const B = require('../bastion-core.js');

/* Bastion des Runes (mode test) : règles pures */
test('invoquer coûte 10 de plus à chaque fois et remplit une case libre', () => {
  const st = B.start({seed: 3});
  assert.equal(B.cost(st.sides[0]), 10);
  const at = B.spawn(st, 0);
  assert.ok(at >= 0 && st.sides[0].grid[at]);
  assert.equal(st.sides[0].energy, 90);
  assert.equal(B.cost(st.sides[0]), 20);
});
test('fusion : même classe et même rang seulement, un rang plus haut', () => {
  const st = B.start({seed: 5}), s = st.sides[0];
  s.grid[0] = {k: 'g', rk: 1, cd: 0}; s.grid[1] = {k: 'g', rk: 1, cd: 0}; s.grid[2] = {k: 'g', rk: 2, cd: 0}; s.grid[3] = {k: 'r', rk: 1, cd: 0};
  assert.equal(B.canMerge(s, 0, 2), false);
  assert.equal(B.canMerge(s, 0, 3), false);
  assert.equal(B.merge(st, 0, 0, 1), true);
  assert.equal(s.grid[0], null);
  assert.equal(s.grid[1].rk, 2);
  assert.ok(s.deck.includes(s.grid[1].k));
});
test('renforcer coûte de l\'énergie et s\'arrête au niveau 5', () => {
  const st = B.start({seed: 1}), s = st.sides[0];
  s.energy = 5000;
  for (let i = 0; i < 6; i++) B.upgrade(st, 0, 'g');
  assert.equal(B.lvOf(s, 'g'), 5);
  assert.equal(s.energy, 5000 - 100 - 200 - 400 - 700);
  assert.equal(B.upgrade(st, 0, 'gs'), false, 'hors du deck');
});
test('même graine, même partie ; une partie finit toujours', () => {
  const run = seed => { const st = B.start({seed}); st.sides[0].ai = true; while (!st.over && st.t < 3600) B.step(st, 1 / 30); return [st.wave, Math.round(st.dmg)]; };
  assert.deepEqual(run(11), run(11));
  const [w] = run(11);
  assert.ok(w >= 10 && w < 60, 'vague atteinte par deux joueurs automatiques : ' + w);
});
test('un boss qui passe fait perdre la partie', () => {
  const st = B.start({seed: 2});
  st.foes.push({id: 99, hp: 1e9, max: 1e9, p: 0.999, spd: 1, boss: true, elite: false, slowT: 0, slow: 0, stunT: 0, poison: 0, img: 0});
  B.step(st, 0.1);
  assert.equal(st.over, true);
  assert.equal(st.lives, 0);
});

test('runes : offre de 3 après la vague 5 nettoyée, le jeu attend le choix, les effets s\'appliquent', () => {
  const st = B.start({seed: 7});
  st.sides[1].ai = true;
  st.wave = 5; st.spawnLeft = 0; st.foes = []; st.nextWave = 3;
  B.step(st, 1 / 30);
  assert.equal(st.offer.length, 3);
  const t0 = st.t; B.step(st, 1); assert.equal(st.t, t0, 'en pause pendant le choix');
  assert.equal(B.pickRune(st, 'pas-une-rune'), false);
  st.offer = ['fertile', 'phenix', 'egide'];
  const c0 = B.cost(st.sides[0]); assert.ok(B.pickRune(st, 'fertile')); assert.ok(B.cost(st.sides[0]) < c0);
  assert.equal(st.offer, null);
  B.step(st, 1 / 30); assert.equal(st.offer, null, 'une seule offre par vague');
  st.offer = ['phenix']; B.pickRune(st, 'phenix'); assert.equal(st.lives, 4);
  st.offer = ['egide']; B.pickRune(st, 'egide'); st.foes = [{id: 99, hp: 10, max: 10, p: 0.999, spd: 1, slow: 0, slowT: 0, stunT: 0, poison: 0}];
  B.step(st, 0.1); assert.equal(st.lives, 4, 'l\'égide bloque la fuite'); assert.equal(st.shield, 1);
});
test('runes : une simulation sans joueur choisit seule et ne bloque jamais', () => {
  const st = B.start({seed: 3}); st.sides[0].ai = true;
  for (let i = 0; i < 30 * 400 && !st.over; i++) B.step(st, 1 / 30);
  assert.ok(Object.keys(st.runes).length >= 1); assert.equal(st.offer, null);
});
