const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
/* Garde du Refuge : familles, nourriture, niveau propre à chaque familier (src/js/compagnon/nourriture.js) */
const src = fs.readFileSync(path.join(__dirname, '../src/js/compagnon/nourriture.js'), 'utf8');
const load = (S = {settings: {lab: true}}, game = true) => { const c = vm.createContext({S, GAME: () => game, T: (f, e) => f, Math, goldN: () => S.gold || 0}); vm.runInContext(src + ';this.G = {GF_FAM, GF_K, GF_OF, GF_START, GF_COST, GF_MAX, gfSt, gfN, gfInfo, gfLv, gfAdd, gfFeed, gfSwap, gfFrom, gfPlay, gfOf};', c); return c.G; };
const plain = x => JSON.parse(JSON.stringify(x));

test('chaque familier a une famille ; les cinq de départ en ont une chacun', () => {
  const G = load(), comp = [...fs.readFileSync(path.join(__dirname, '../src/js/compagnon/compagnon.js'), 'utf8').matchAll(/^  (\w+): \{f: '/gm)].map(m => m[1]);
  assert.equal(comp.length, 40); comp.forEach(k => assert.ok(G.GF_FAM[G.GF_OF[k]], k + ' sans famille')); assert.equal(Object.keys(G.GF_OF).length, 40);
  assert.equal(new Set(G.GF_START.map(k => G.GF_OF[k])).size, 5);
});
test('niveaux : 1 à 15, le compte des portions tombe juste, on ne mange jamais plus que le besoin', () => {
  const S = {settings: {lab: true}}, G = load(S); G.gfSt(); assert.deepEqual(plain(S.gfam.fd), {n: 6, f: 6, g: 6, c: 6, o: 6}, 'cadeau de départ'); G.gfSt(); assert.equal(S.gfam.fd.n, 6, 'donné une seule fois');
  G.gfAdd('c', 1e4); let n = 0; while (G.gfFeed('panda')) n++; assert.equal(n, 14); assert.equal(G.gfLv('panda'), 15); assert.equal(S.gfam.fd.c, 10006 - G.GF_COST.reduce((a, b) => a + b)); assert.equal(G.gfInfo('panda').need, 0); assert.equal(G.gfLv('pegase'), 1, 'lui seul');
  G.gfAdd('o', 1); S.gfam.fd.o = 1; assert.deepEqual(plain(G.gfFeed('panthere')), {n: 1, up: false, lv: 1}); assert.equal(G.gfFeed('panthere'), null); assert.equal(G.gfFeed('inconnu'), null);
});
test('échange : 3 de la plus grosse autre réserve contre 1, jamais sans de quoi payer', () => {
  const S = {settings: {lab: true}}, G = load(S); G.gfSt(); S.gfam.fd = {n: 2, f: 9, g: 4, c: 0, o: 50}; assert.equal(G.gfSwap('o'), 'f'); assert.deepEqual(plain(S.gfam.fd), {n: 2, f: 6, g: 4, c: 0, o: 51});
  S.gfam.fd = {n: 2, f: 2, g: 2, c: 2, o: 9}; assert.equal(G.gfSwap('o'), ''); assert.equal(S.gfam.fd.o, 9);
});
test('arène : gagner paie plus que perdre, une famille du groupe joué, un coffre toutes les 5 victoires ; rien pour un abandon rapide ni hors du mode test', () => {
  const S = {settings: {lab: true}, gold: 0}, G = load(S), deck = ['panda', 'pegase', 'chauve', 'panthere', 'corbeau'], sum = r => r.food.reduce((a, x) => a + x[1], 0); G.gfSt();
  for (let i = 0; i < 30; i++) { const r = G.gfPlay({res: 'win', wave: 8, deck, wins: 1}); assert.equal(sum(r), 10); assert.ok(['c', 'o'].includes(r.food[0][0])); assert.equal(r.gold, 5); } assert.equal(S.gold, 150);
  const c = G.gfPlay({res: 'win', wave: 8, deck, wins: 10}); assert.deepEqual([c.chest, sum(c), c.gold], [1, 50, 30]); assert.equal(sum(G.gfPlay({res: 'loss', wave: 6, deck})), 3); assert.equal(sum(G.gfPlay({res: 'draw', wave: 6, deck})), 5);
  assert.equal(G.gfPlay({res: 'loss', wave: 2, deck}), null); assert.equal(G.gfPlay({res: 'solo', wave: 3, deck}), null); assert.equal(sum(G.gfPlay({res: 'solo', wave: 17, deck})), 8); assert.equal(sum(G.gfPlay({res: 'solo', wave: 200, deck})), 15);
  const S2 = {settings: {}, gold: 0}, H = load(S2); assert.equal(H.gfPlay({res: 'win', wave: 9, deck, wins: 1}), null); assert.equal(S2.gfam, undefined, 'aucune trace hors du mode test');
});
test('carnet abîmé : valeurs folles remises d’aplomb', () => {
  const S = {settings: {lab: true}, gfam: {v: 1, fd: {n: -4, f: 'x', g: 2.7}, at: {panda: -9}}}, G = load(S); G.gfSt(); assert.deepEqual(plain(S.gfam.fd), {n: 0, f: 0, g: 2, c: 0, o: 0}); assert.equal(G.gfLv('panda'), 1);
});
