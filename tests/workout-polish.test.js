const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const {test} = require('node:test');
const vm = require('node:vm');

const source = readFileSync(join(__dirname, '..', 'index.html'), 'utf8');
const lines = source.split('\n');
const T = (fr, en) => fr;
const testGlobals = {T, esc: String, ic: () => '', ib: () => '', dec1: value => String(value).replace('.', ',')};

function renderFunctions(names, globals) {
  const helpers = names.map(name => {
    const start = lines.findIndex(line => line.startsWith(`function ${name}(`));
    assert.ok(start >= 0, name);
    if (lines[start].trimEnd().endsWith('}')) return lines[start];
    return lines.slice(start, lines.indexOf('}', start + 1) + 1).join('\n');
  });
  const constants = lines.filter(line => /^(const (RPE_VALUES)|var (BOND_SRC|BOND_DAY)) =/.test(line));
  const bond = source.match(/^var BOND = \[\[[\s\S]*?\]\];/m);
  assert.ok(bond);
  return vm.runInNewContext([...helpers, ...constants, bond[0], `({${names.join(',')}})`].join('\n'), {
    ...testGlobals, ...globals
  });
}

test('Paliers d’amitié : 0, 20, 60, 130 et 250 cœurs', () => {
  const {bondLv} = renderFunctions(['bondLv'], {S: {}});
  assert.deepEqual([0, 19, 20, 59, 60, 130, 249, 250, 999].map(bondLv), [0, 0, 1, 1, 2, 3, 3, 4, 4]);
});

test('5.2 : la fiche du familier ne montre plus de pouvoirs de raid', () => {
  const src = readFileSync(join(__dirname, '../index.html'), 'utf8');
  assert.doesNotMatch(src, /compRaidDetails|data-comp-raid/);
});

test('Le sélecteur RPE affiche les notes du carnet et présélectionne la valeur enregistrée', () => {
  let sheet;
  const {rpeOpen} = renderFunctions(['rpeOpen'], {
    S: {active: {exercises: [{sets: [{rpe: '8.5'}]}]}},
    modal: (html, options) => { sheet = {html, id: options.id}; }
  });
  rpeOpen(8, 0);
  assert.equal(sheet, undefined);
  rpeOpen(0, 0);
  assert.equal(sheet.id, 'rpe-sheet');
  assert.deepEqual([...sheet.html.matchAll(/data-v="([0-9.]+)"/g)].map(x => +x[1]), [6, 7, 7.5, 8, 8.5, 9, 9.5, 10]);
  assert.match(sheet.html, /data-v="8.5" aria-pressed="true">8,5/);
  assert.match(sheet.html, /data-v="">Effacer la note/);
});
