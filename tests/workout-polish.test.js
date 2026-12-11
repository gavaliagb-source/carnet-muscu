const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const {test} = require('node:test');
const vm = require('node:vm');
const RaidFamiliars = require('../raid-familiars');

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
  const constants = lines.filter(line => /^(const (STAGE_H|RPE_VALUES)|var (BOND_SRC|BOND_DAY)) =/.test(line));
  const bond = source.match(/^var BOND = \[\[[\s\S]*?\]\];/m);
  assert.ok(bond);
  return vm.runInNewContext([...helpers, ...constants, bond[0], `({${names.join(',')}})`].join('\n'), {
    ...testGlobals, ...globals
  });
}

test('La frise montre les quatre formes (niveaux 1, 10, 20, 30) et indique l’évolution en cours', () => {
  const {compEvolutionTrack} = renderFunctions(['compEvolutionTrack'], {});
  const html = compEvolutionTrack({st: 1}, {f: 'ours', n: [['Ourson'], ['Ourson de mousse'], ['Ours']]});
  /* Phase 4 : les formes suivent les niveaux du familier (éveils aux niveaux 10 et 20, forme dorée au 30) */
  assert.deepEqual([...html.matchAll(/data-lv="(\d+)"/g)].map(x => +x[1]), [1, 10, 20, 30]);
  assert.match(html, /data-lv="10" class="current" aria-current="step"/);
  assert.equal((html.match(/<img /g) || []).length, 2);
});

test('Le lien affiche la progression, les cinq sources et leur état quotidien', () => {
  const {bondHtml, bondLv} = renderFunctions(['bondHtml', 'bondLv'], {
    bondDay: () => ({g: {wo: 1, pr: 1}}), bondPend: () => 4, S: {},
    RuneliftV2: {famOf: () => ({lv: 7, cap: 10, cur: 7, need: 14, ready: false, golden: false})}
  });
  assert.equal(bondLv(60), 2);
  const html = bondHtml(40, 4, {col: '#7bc96f', sp: 'ours'});
  /* Phase 4 : la progression affichée est celle du familier (niveau et XP) */
  assert.match(html, /aria-valuenow="50"/);
  assert.match(html, /niveau 7\/10/);
  assert.match(html, /Niveau 8 : encore 7 XP/);
  assert.match(html, /4 à lui donner/);
  assert.deepEqual([...html.matchAll(/data-heart-source="(\w+)"/g)].map(x => x[1]), ['wo', 'pr', 'q', 'cd', 'st']);
  assert.match(html, /Séance<small>Validé/);
  assert.match(html, /Disponible · 1\/2/);
  assert.match(bondHtml(250, 10, {col: '#7bc96f'}), /Limite du jour/);
});

test('Les trois cartes de raid reflètent les paliers et les pouvoirs déterminés par l’humeur', () => {
  const {compRaidDetails, bondLv} = renderFunctions(['compRaidDetails', 'bondLv'], {RaidFamiliars});
  const states = html => [...html.matchAll(/data-state="(\w+)"/g)].map(m => m[1]);
  const pet = {st: 0, h: 20, sp: 'ours', mood: 'happy'};
  assert.match(compRaidDetails(pet), /\+5 % de base/);
  assert.deepEqual(states(compRaidDetails(pet)), ['active', 'locked', 'locked']);
  assert.deepEqual(states(compRaidDetails({...pet, h: 250, mood: 'sleep'})), ['active', 'ready', 'ready']);
  assert.deepEqual(states(compRaidDetails({...pet, h: 250, mood: 'sad'})), ['ready', 'ready', 'ready']);
  assert.deepEqual(states(compRaidDetails({...pet, h: 250})), ['ready', 'active', 'active']);
  assert.match(compRaidDetails({...pet, sp: 'fantome', h: 250}), /Embuscade spectrale/);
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
