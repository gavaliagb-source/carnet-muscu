const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
/* Garde du Refuge : familles, nourriture, niveau propre à chaque familier (src/js/compagnon/nourriture.js) */
const src = fs.readFileSync(path.join(__dirname, '../src/js/compagnon/nourriture.js'), 'utf8');
const load = (S = {settings: {lab: true}}, game = true) => { const c = vm.createContext({S, GAME: () => game, T: (f, e) => f, Math}); vm.runInContext(src + ';this.G = {GF_FAM, GF_K, GF_OF, GF_START, GF_COST, GF_MAX, gfSt, gfN, gfInfo, gfLv, gfAdd, gfFeed, gfSwap, gfFrom, gfWorkout, gfChest, gfOf};', c); return c.G; };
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
test('gains : une fois par séance et par coffre ; rien pour un coffre acheté ou brisé, rien hors du mode test, rien sans coffre (un import n’en donne pas)', () => {
  const S = {settings: {lab: true}}, G = load(S), tot = () => Object.values(S.gfam.fd).reduce((a, b) => a + b); G.gfSt(); const c = {rar: 3};
  assert.equal(G.gfWorkout(c)[1], 20); assert.equal(G.gfWorkout(c), null); assert.equal(G.gfChest(c)[1], 40); assert.equal(G.gfChest(c), null); assert.equal(tot(), 90);
  assert.equal(G.gfWorkout(null), null); assert.equal(G.gfChest({rar: 1, shop: 1}), null); assert.equal(G.gfChest({rar: 1, broke: 1}), null); assert.equal(tot(), 90);
  const S2 = {settings: {}}, H = load(S2); assert.equal(H.gfWorkout({rar: 1}), null); assert.equal(H.gfChest({rar: 1}), null); assert.equal(S2.gfam, undefined, 'aucune trace hors du mode test');
});
test('carnet abîmé : valeurs folles remises d’aplomb', () => {
  const S = {settings: {lab: true}, gfam: {v: 1, fd: {n: -4, f: 'x', g: 2.7}, at: {panda: -9}}}, G = load(S); G.gfSt(); assert.deepEqual(plain(S.gfam.fd), {n: 0, f: 0, g: 2, c: 0, o: 0}); assert.equal(G.gfLv('panda'), 1);
});
