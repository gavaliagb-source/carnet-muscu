/* La Garde du Refuge (garde-engine.js) : invocation, fusion, renforts, vagues, boss, Runes, même graine = même partie */
const test = require('node:test'), assert = require('node:assert/strict'), G = require('../garde-engine.js');
const run = (st, sec) => { for (let i = 0; i < sec * 30 && !st.over; i++) { G.step(st, 1 / 30); } return st; };

test('invoquer : 10 Éclats, puis 10 de plus à chaque fois, jamais sur une case prise', () => {
  const st = G.start({seed: 3}); assert.equal(st.shards, 100); const at = [];
  for (const c of [10, 20, 30, 40]) { assert.equal(G.cost(st), c); at.push(G.spawn(st)); }
  assert.equal(st.shards, 0); assert.equal(new Set(at).size, 4); assert.equal(G.spawn(st), -1, 'plus assez d’Éclats');
  st.shards = 1e6; for (let i = 0; i < 20; i++) G.spawn(st); assert.equal(G.free(st).length, 0); assert.equal(st.grid.filter(Boolean).length, 15);
});
test('fusion : même espèce et même rang seulement, un rang de plus, 7 au plus', () => {
  const st = G.start({seed: 5}); st.grid[0] = {k: 'panda', rk: 1, cd: 0, n: 0}; st.grid[1] = {k: 'panda', rk: 1, cd: 0, n: 0}; st.grid[2] = {k: 'lion', rk: 1, cd: 0, n: 0}; st.grid[3] = {k: 'panda', rk: 2, cd: 0, n: 0};
  assert.ok(!G.canMerge(st, 0, 2)); assert.ok(!G.canMerge(st, 0, 3)); assert.ok(!G.canMerge(st, 0, 0)); assert.ok(G.merge(st, 0, 1));
  assert.equal(st.grid[0], null); assert.equal(st.grid[1].rk, 2); assert.ok(G.KEYS.includes(st.grid[1].k));
  st.grid[5] = {k: 'lion', rk: 7, cd: 0, n: 0}; st.grid[6] = {k: 'lion', rk: 7, cd: 0, n: 0}; assert.ok(!G.merge(st, 5, 6));
});
test('renforcer : 100, 200, 400, 700 puis plus rien', () => {
  const st = G.start({seed: 1}); st.shards = 1400;
  for (const c of [100, 200, 400, 700]) { assert.equal(G.lvCost(st, 'panda'), c); assert.ok(G.upgrade(st, 'panda')); }
  assert.equal(st.shards, 0); assert.equal(G.lvOf(st, 'panda'), 5); assert.equal(G.lvCost(st, 'panda'), null); st.shards = 999; assert.ok(!G.upgrade(st, 'panda'));
});
test('vagues : un boss toutes les 5, chacun son pouvoir ; un monstre qui passe coûte une vie, un boss deux', () => {
  const st = G.start({seed: 9}), seen = []; let guard = 0;
  while (st.wave < 15 && guard++ < 5000) { G.step(st, 0.5); st.ev.filter(e => e.t === 'wave').forEach(e => seen.push(e.boss)); st.ev.length = 0; st.foes = []; st.left = []; st.lives = 3; st.over = false; }
  assert.deepEqual(seen.map((b, i) => b ? i + 1 + ':' + b : '').filter(Boolean), ['5:dodo', '10:meute', '15:chaos']);
  const a = G.start({seed: 2}); run(a, 60); assert.ok(a.over, 'sans familier, le Refuge tombe'); assert.equal(a.lives, 0);
  const b = G.start({seed: 2}); b.wave = 4; b.pause = 0; b.left = []; G.step(b, 0.1); assert.equal(b.wave, 5); run(b, 60); assert.ok(b.over);
});
test('pouvoirs des boss : endormir 2 familiers, sbires sans Éclats, espèces changées sans toucher au rang', () => {
  const mk = () => { const st = G.start({seed: 4}); for (let i = 0; i < 6; i++) st.grid[i] = {k: 'tortue', rk: 3, cd: 99, n: 0}; return st; };
  const go = (w) => { const st = mk(); st.wave = w - 1; st.pause = 0; for (let i = 0; i < 30 * 5; i++) G.step(st, 1 / 30); return st; };
  const a = go(5); assert.equal(a.grid.filter(u => u && u.sleep > 0).length, 2);
  const b = go(10); assert.ok(b.foes.filter(f => f.type === 'm').length >= 3); assert.equal(G.KIND.m.e, 0);
  const c = go(15); assert.equal(c.grid.filter(u => u && u.k !== 'tortue').length, 3); assert.ok(c.grid.filter(Boolean).every(u => u.rk === 3));
});
test('Runes : chacune change vraiment la partie ; une Rune inconnue est ignorée', () => {
  assert.deepEqual(G.okRunes({panda: 'oeil', lion: 'brasier', tortue: 7}), {panda: 'oeil', renard: '', axolotl: '', lion: '', tortue: '', panthere: '', pegase: '', rhino: ''});
  const crit = r => { const st = G.start({seed: 11, runes: r}); st.grid[7] = {k: 'panda', rk: 2, cd: 0, n: 0}; let n = 0; for (let i = 0; i < 30 * 25; i++) { G.step(st, 1 / 30); n += st.ev.filter(e => e.t === 'hit' && e.cr).length; st.ev.length = 0; } return n; };
  assert.equal(crit({}), 0); assert.ok(crit({panda: 'oeil'}) > 3);
  const gain = r => { const st = G.start({seed: 1, runes: r}); st.grid[0] = {k: 'tortue', rk: 1, cd: 99, n: 0}; st.pause = 99; for (let i = 0; i < 30 * 11; i++) G.step(st, 1 / 30); return st.shards - 100; };
  assert.equal(gain({}), 12); assert.equal(gain({tortue: 'tresor'}), 20);
  const waves = r => { let s = 0; for (let k = 1; k <= 12; k++) s += G.botRun({seed: k * 7, runes: r}).wave; return s; };
  assert.ok(waves({panda: 'oeil', renard: 'brasier', axolotl: 'mousse', lion: 'abysse', tortue: 'veilleuse'}) > waves({}) + 12, 'un groupe gravé tient plus longtemps');
});
test('même graine, mêmes gestes : même partie ; le joueur simulé passe le premier boss le plus souvent', () => {
  const a = G.botRun({seed: 42}), b = G.botRun({seed: 42}); assert.deepEqual([a.wave, a.kills, Math.round(a.t)], [b.wave, b.kills, Math.round(b.t)]);
  let ok = 0; for (let s = 1; s <= 20; s++) if (G.botRun({seed: s * 13}).wave > 5) ok++; assert.ok(ok >= 14, ok + ' parties sur 20 passent la vague 5');
});
test('groupe choisi : 5 espèces différentes, sinon le groupe de départ ; seuls ses familiers sortent, seules ses Runes comptent', () => {
  assert.deepEqual(G.start({deck: ['panda', 'panda', 'lion', 'rhino', 'pegase']}).deck, G.DECK); assert.deepEqual(G.start({deck: ['panda', 'zzz', 'lion', 'rhino', 'pegase']}).deck, G.DECK);
  const d = ['panthere', 'pegase', 'rhino', 'panda', 'lion'], st = G.start({seed: 8, deck: d, runes: {renard: 'flambee'}}); st.shards = 1e6; for (let i = 0; i < 15; i++) G.spawn(st);
  assert.ok(st.grid.every(u => d.includes(u.k))); assert.ok(!G.upgrade(st, 'renard')); assert.ok(G.upgrade(st, 'rhino'));
  const dmg = (grid, runes, sec = 20) => { const s = G.start({seed: 6, deck: d, runes}); grid.forEach(([i, k]) => { s.grid[i] = {k, rk: 2, cd: 0, n: 0}; }); s.pause = 0; let n = 0; for (let i = 0; i < 30 * sec; i++) { const b = s.foes.reduce((a, f) => a + f.hp, 0) + s.kills * 1e-9; G.step(s, 1 / 30); s.ev.length = 0; } return s.kills; };
  assert.ok(dmg([[6, 'panda'], [7, 'pegase']], {}) >= dmg([[6, 'panda'], [9, 'pegase']], {}), 'la Phalène aide son voisin');
  for (const k of G.KEYS) assert.equal(G.RUNES[k].length, 2);
  let a = 0, b = 0; for (let s = 1; s <= 10; s++) { a += G.botRun({seed: s * 5, deck: d}).wave; b += G.botRun({seed: s * 5, deck: d, runes: {panthere: 'venin', pegase: 'halo', rhino: 'rouille', panda: 'oeil', lion: 'abysse'}}).wave; } assert.ok(b > a, 'les Runes des nouveaux familiers comptent');
});
