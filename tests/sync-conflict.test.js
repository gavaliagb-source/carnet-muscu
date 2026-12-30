const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const {test} = require('node:test');
const vm = require('node:vm');

/* Sauvegarde et synchro : détection des conflits entre appareils et clé des vidéos d'exercice.
   Les fonctions sont lues telles quelles dans index.html (pas de copie à maintenir). */
const lines = readFileSync(join(__dirname, '..', 'index.html'), 'utf8').split('\n');

function block(prefix) {
  const start = lines.findIndex(line => line.startsWith(prefix));
  assert.ok(start >= 0, prefix);
  const first = lines[start].trimEnd();
  if (first.endsWith(';') || (prefix.startsWith('function') && first.endsWith('}'))) return first;
  const end = lines.findIndex((line, i) => i > start && (line === '}' || line === '};'));
  return lines.slice(start, end + 1).join('\n');
}

function load(globals = {}) {
  const code = [
    'const dataObject', 'function sameData(', 'const CB_LIST_KEYS', 'const CB_BALANCES', 'const CB_HIGHEST', 'function cbListKey(', 'function mergeSnapshotValue(',
    'const CB_AUTO', 'function conflictPaths(', 'function accountConflicts(', 'function reconcileAccount(',
    'function exercisePreference(', 'function exYtSet(', 'const exYt '
  ].map(block).join('\n');
  const scope = vm.createContext({
    clone: v => structuredClone(v), norm: s => String(s).toLowerCase().trim(),
    scaleStateWeights: () => {}, scaleState: () => {}, mergeData: b => b, EX_TERMS: new Map(), GOLD2: {med: 20}, ...globals
  });
  const api = vm.runInContext(code + '\n({conflictPaths, accountConflicts, reconcileAccount, exYt, exYtSet})', scope);
  const plain = v => v === undefined ? v : JSON.parse(JSON.stringify(v)); /* objets créés dans le contexte vm → objets ordinaires */
  return Object.fromEntries(Object.entries(api).map(([name, fn]) => [name, (...args) => plain(fn(...args))]));
}

const account = extra => ({settings: {unit: 'lb'}, routines: [{id: 'r1', name: 'Jambes', exercises: []}], history: [], ...extra});

test('Même donnée changée des deux côtés : conflit, avec le nom de la routine', () => {
  const {accountConflicts} = load();
  const base = account(), here = account(), there = account();
  here.routines[0].name = 'Jambes (vieux brouillon)';
  there.routines[0].name = 'Jambes B';
  assert.deepEqual(accountConflicts(base, here, there), [{path: 'routines.*.name', item: 'Jambes (vieux brouillon)'}]);
});

test('Changements sur des données différentes : aucun conflit, la fusion garde les deux', () => {
  const {accountConflicts, reconcileAccount} = load();
  const base = account(), here = account({exYt: {'lib:0025': 'https://youtu.be/a'}}), there = account();
  there.routines.push({id: 'r2', name: 'Bras', exercises: []});
  there.settings.theme = 'noir';
  assert.deepEqual(accountConflicts(base, here, there), []);
  const merged = reconcileAccount(base, here, there);
  assert.deepEqual(merged.routines.map(r => r.id), ['r1', 'r2']);
  assert.equal(merged.settings.theme, 'noir');
  assert.equal(merged.exYt['lib:0025'], 'https://youtu.be/a');
});

test('Le choix décide qui gagne sur les données en conflit, le reste est gardé', () => {
  const {reconcileAccount} = load();
  const base = account(), mine = account({exNotes: {squat: 'mine'}}), cloud = account();
  mine.routines[0].name = 'Vieux';
  cloud.routines[0].name = 'Récent';
  cloud.settings.theme = 'noir';
  const keepHere = reconcileAccount(base, mine, cloud), keepCloud = reconcileAccount(base, cloud, mine);
  assert.equal(keepHere.routines[0].name, 'Vieux');
  assert.equal(keepCloud.routines[0].name, 'Récent');
  for (const result of [keepHere, keepCloud]) {
    assert.equal(result.exNotes.squat, 'mine');
    assert.equal(result.settings.theme, 'noir');
  }
});

test('Ce qui se règle seul ne déclenche pas de conflit', () => {
  const {accountConflicts} = load();
  const base = account({gold: 100, inv: {cle: 2}, qPick: {}, settings: {unit: 'lb', wkSeen: 'w1'}});
  const here = account({gold: 130, inv: {cle: 3}, qPick: {'2026-12-07': 'a'}, settings: {unit: 'lb', wkSeen: 'w2'}});
  const there = account({gold: 90, inv: {cle: 1}, qPick: {'2026-12-07': 'b'}, settings: {unit: 'lb', wkSeen: 'w3'}});
  here.history = [{id: 'h1', editedAt: 2, exercises: [{name: 'a'}]}];
  there.history = [{id: 'h1', editedAt: 5, exercises: [{name: 'b'}]}];
  base.history = [{id: 'h1', editedAt: 1, exercises: []}];
  assert.deepEqual(accountConflicts(base, here, there), []);
});

test('Sans base commune : seules les valeurs présentes des deux côtés et différentes comptent', () => {
  const {accountConflicts} = load();
  const here = account({exYt: {'lib:0025': 'https://youtu.be/a'}});
  const there = account({exYt: {'lib:0040': 'https://youtu.be/b'}});
  assert.deepEqual(accountConflicts(null, here, there), []);
  there.routines[0].name = 'Autre';
  assert.deepEqual(accountConflicts(null, here, there).map(c => c.path), ['routines.*.name']);
});

test('Runelift 2.0 : matériaux et XP du familier s’additionnent, bâtiments et armes gardent le plus haut niveau, sans conflit', () => {
  const {accountConflicts, reconcileAccount} = load();
  const v2 = (mats, village, lv, xp, act) => account({mats, village, inv: {horn: 1, weapons: {squat: {lv}}}, familiars: {active: 'ours', list: {ours: {xp}}}, act});
  const base = v2({ore: 10, herb: 0}, {house: 1, forge: 1}, 2, 100, {d: '2026-12-08', n: {med: 1}, seen: ['med:a']});
  const here = v2({ore: 4, herb: 3}, {house: 2, forge: 1}, 3, 108, {d: '2026-12-09', n: {med: 1}, seen: ['med:a', 'med:b']});
  const there = v2({ore: 22, herb: 4}, {house: 1, forge: 3}, 4, 120, {d: '2026-12-09', n: {st: 1}, seen: ['med:a', 'st:c']});
  assert.deepEqual(accountConflicts(base, here, there), []);
  const merged = reconcileAccount(base, here, there);
  assert.deepEqual(merged.mats, {ore: 16, herb: 7});
  assert.deepEqual(merged.village, {house: 2, forge: 3});
  assert.equal(merged.inv.weapons.squat.lv, 4);
  assert.equal(merged.familiars.list.ours.xp, 128);
});

test('Garde du Refuge : la nourriture gagnée et mangée sur deux appareils s’additionne, sans conflit', () => {
  const {accountConflicts, reconcileAccount} = load(), g = (c, o, panda, ours) => account({gfam: {v: 1, fd: {c, o}, at: {panda, ours}}});
  const base = g(6, 6, 0, 0), here = g(0, 26, 6, 0), there = g(4, 16, 2, 5); assert.deepEqual(accountConflicts(base, here, there), []);
  assert.deepEqual(reconcileAccount(base, here, there).gfam, {v: 1, fd: {c: 0, o: 36}, at: {panda: 8, ours: 5}});
});

test('Une vidéo supprimée d’un côté et changée de l’autre est un conflit', () => {
  const {accountConflicts} = load();
  const base = account({exYt: {'lib:0025': 'https://youtu.be/a'}});
  const here = account({exYt: {}}), there = account({exYt: {'lib:0025': 'https://youtu.be/b'}});
  assert.deepEqual(accountConflicts(base, here, there).map(c => c.path), ['exYt.lib:0025']);
});

test('Vidéo d’exercice : rangée sous l’identité de l’exercice, retrouvée sous tous ses noms', () => {
  const ids = {'développé couché (barre)': '0025', 'bench press (barbell)': '0025'};
  const exerciseId = name => ids[String(name).toLowerCase()] || null;
  const S = {exYt: {'développé couché (barre)': 'https://youtu.be/ancien'}};
  const {exYt, exYtSet} = load({
    S, exerciseId, exerciseKey: name => exerciseId(name) ? 'lib:' + exerciseId(name) : String(name).toLowerCase(),
    EX_TERMS: new Map([['0025', new Set(['développé couché (barre)', 'bench press (barbell)'])]])
  });
  assert.equal(exYt('Bench Press (Barbell)'), 'https://youtu.be/ancien', 'ancienne clé en français lue en anglais');
  exYtSet('Bench Press (Barbell)', 'https://youtu.be/nouveau');
  assert.deepEqual({...S.exYt}, {'lib:0025': 'https://youtu.be/nouveau'}, 'une seule entrée, plus d’ancienne clé');
  assert.equal(exYt('Développé couché (Barre)'), 'https://youtu.be/nouveau');
  exYtSet('Développé couché (Barre)', '');
  assert.deepEqual({...S.exYt}, {});
  exYtSet('Mon exo perso', 'https://youtu.be/perso');
  assert.equal(exYt('mon exo perso'), 'https://youtu.be/perso');
});

test('Journal alimentaire : deux appareils ajoutent au même jour, rien ne se perd', () => {
  const {accountConflicts, reconcileAccount} = load();
  const e = (id, n) => ({id, m: 0, n, per: {k: 100, p: 1, c: 1, f: 1}, q: 1, ug: 100, ul: 'g'});
  const base = account({food: {log: {'2026-12-14': [e('a', 'Pomme')]}, mine: [], meals: [], w: {'2026-12-14': 2}}});
  const here = structuredClone(base), there = structuredClone(base);
  here.food.log['2026-12-14'].push(e('b', 'Riz')); here.food.w['2026-12-14'] = 4;
  there.food.log['2026-12-14'].push(e('c', 'Poulet')); there.food.w['2026-12-14'] = 3;
  there.food.meals.push({id: 'r1', n: 'Déjeuner', it: []});
  assert.deepEqual(accountConflicts(base, here, there), []);
  const m = reconcileAccount(base, here, there);
  assert.deepEqual(m.food.log['2026-12-14'].map(x => x.id).sort(), ['a', 'b', 'c']);
  assert.equal(m.food.w['2026-12-14'], 4);
  assert.equal(m.food.meals.length, 1);
});

test('Même notification créée sur les deux appareils : pas de conflit, une seule gardée, rien de perdu (12.285.0)', () => {
  const {accountConflicts, reconcileAccount} = load();
  const note = (id, t, key) => ({id, t, key, name: 'Ombre'});
  const base = account({notifs: [], notifSeen: {}});
  const here = account({notifs: [note('a', '2026-12-21T10:00:00Z', 'rw:fx:shadow'), note('c', '2026-12-21T09:00:00Z', 'pc')], notifSeen: {'rw:fx:shadow': 1, pc: 1}});
  const there = account({notifs: [note('b', '2026-12-21T10:00:05Z', 'rw:fx:shadow')], notifSeen: {'rw:fx:shadow': 2}});
  assert.deepEqual(accountConflicts(base, here, there), []);
  assert.deepEqual(reconcileAccount(base, here, there).notifs.map(n => n.key).sort(), ['pc', 'rw:fx:shadow']);
});

test('Même médaille payée sur les deux appareils : pas de conflit, payée une seule fois (12.285.0)', () => {
  const {accountConflicts, reconcileAccount} = load();
  const base = account({gold: 100, gk: {}, medG: ['x']}), here = account({gold: 140, gk: {}, medG: ['x', 'a', 'b']}), there = account({gold: 120, gk: {}, medG: ['x', 'a']});
  assert.deepEqual(accountConflicts(base, here, there), []);
  const r = reconcileAccount(base, here, there); assert.deepEqual([...r.medG].sort(), ['a', 'b', 'x']); assert.equal(r.gold, 140);
});

test('Même gain reçu sur les deux appareils (défi, podium, mise) : pas de conflit, payé une seule fois (12.288.0)', () => {
  const {accountConflicts, reconcileAccount} = load(), at = d => ({settings: {unit: 'lb'}, history: [], hDel: [], routines: [], ...d}), e = (g, d) => ({k: 'ch', id: 'duel1', xp: 0, g, d});
  const base = at({gold: 100, xpb: [], gk: {}}), here = at({gold: 230, xpb: [e(20, '2026-12-22T10:00:00Z')], gk: {'bet|duel1': 100, a: 10}}), there = at({gold: 225, xpb: [e(20, '2026-12-22T11:00:00Z')], gk: {'bet|duel1': 100, b: 5}});
  assert.deepEqual(accountConflicts(base, here, there), []);
  const r = reconcileAccount(base, here, there); assert.equal(r.gold, 235); assert.equal(r.xpb.length, 1);
});
