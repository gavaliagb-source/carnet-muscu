const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const {test} = require('node:test');
const vm = require('node:vm');

/* Séance en cours : échauffement qui suit la charge, choix de la série à retirer, conversion lb ↔ kg.
   Les fonctions sont lues telles quelles dans index.html. */
const lines = readFileSync(join(__dirname, '..', 'index.html'), 'utf8').split('\n');
function block(prefix) {
  const start = lines.findIndex(line => line.startsWith(prefix));
  assert.ok(start >= 0, prefix);
  if (lines[start].trimEnd().endsWith(';') || lines[start].trimEnd().endsWith('}')) return lines[start];
  return lines.slice(start, lines.indexOf('}', start + 1) + 1).join('\n');
}
function load(globals = {}) {
  const code = ['function wuInc(', 'function warmRef(', 'function warmRescale(', 'function setToRemove(', 'const convRound', 'const convTo'].map(block).join('\n');
  return vm.runInNewContext(code + '\n({warmRef, warmRescale, setToRemove, convTo})', {
    KG: 2.20462, incr: () => 5, setLiveWeight: (s, w) => { s.w = w; delete s.weightEntry; }, ...globals
  });
}
const W = (w, done = false) => ({t: 'W', w, done});
const N = (w, done = false) => ({w, done});

test('85 → 90 lb : les échauffements gardent leur pourcentage, arrondis vers le bas au palier', () => {
  const {warmRescale} = load();
  const e = {sets: [W(30, true), W(45), W(65), W(''), N(90), N(90)]};
  assert.equal(warmRescale(e, 85, 90), 0);
  assert.deepEqual(e.sets.map(s => s.w), [30, 45, 65, '', 90, 90], 'cochée et vide inchangées ; arrondi vers le bas (12.201.0)');
});

test('Un échauffement reste toujours sous la charge de travail', () => {
  const {warmRescale} = load();
  const e = {sets: [W(80), N(100)]};
  warmRescale(e, 85, 100);
  assert.equal(e.sets[0].w, 90);
  const light = {sets: [W(5), N(10)]};
  warmRescale(light, 10, 7);
  assert.equal(light.sets[0].w, 5, 'jamais sous un palier');
  assert.equal(warmRescale({sets: [W(45)]}, 0, 90), 0, 'sans charge de départ, rien ne change');
});

test('La référence est la 1re série de travail non cochée avec une charge', () => {
  const {warmRef} = load();
  const done = N(80, true), open = N(85);
  assert.equal(warmRef({sets: [W(40), done, open]}), open);
  assert.equal(warmRef({sets: [W(40), done, N('')]}), done);
  assert.equal(warmRef({sets: [W(40)]}), null);
});

test('Retrait : dernière série non cochée du bon type, jamais la dernière série de travail', () => {
  const {setToRemove} = load();
  const sets = [W(45, true), W(65), N(90), N(90), N(90, true)];
  assert.equal(setToRemove(sets, true), 1);
  assert.equal(setToRemove(sets, false), 3);
  assert.equal(setToRemove([W(45, true), N(90, true), N(90, true)], false), 2, 'tout coché : la dernière, après confirmation');
  assert.equal(setToRemove([W(45), N(90)], false), -1);
  assert.equal(setToRemove([N(90), N(90)], true), -1);
});

test('Conversion dans les deux sens, au dixième', () => {
  const {convTo} = load();
  assert.equal(convTo(100, 'kg'), 45.4);
  assert.equal(convTo(40, 'lb'), 88.2);
  assert.equal(convTo(convTo(20, 'lb'), 'kg'), 20);
});
