const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs'), path = require('path');
const FV = require('../fam-voice.js');
const {build, MOMENTS} = require('../scripts/build_voix.js');

/* 12.208.0 : voix des familiers. Les sources scripts/voix/*.txt font fam/voix/*.json et le bloc FICHES de fam-voice.js */
const ROOT = path.join(__dirname, '..');
const SEANCE = ['rest', 'set', 'pr', 'start', 'last', 'end', 'big', 'back', 'night', 'morn', 'cd_start', 'cd_step', 'cd_mid', 'cd_end', 'st_start', 'st_end', 'med_pre', 'med_end'];
const data = p => JSON.parse(fs.readFileSync(path.join(ROOT, 'fam', 'voix', p + '.json'), 'utf8'));

test('les sources sont valides et les fichiers faits sont à jour', () => {
  const {json, block, errs} = build();
  assert.deepEqual(errs, []);
  for (const [p, s] of Object.entries(json)) assert.equal(fs.readFileSync(path.join(ROOT, 'fam', 'voix', p + '.json'), 'utf8'), s, `fam/voix/${p}.json pas à jour : node scripts/build_voix.js`);
  assert.ok(fs.readFileSync(path.join(ROOT, 'fam-voice.js'), 'utf8').includes(block), 'bloc FICHES pas à jour : node scripts/build_voix.js');
});

test('les 13 familiers de COMP ont leur fiche, leur fichier et leur voix', () => {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8'), comp = {};
  for (const m of html.matchAll(/^\s+(\w+): \{f: '\w+', p: '(\w+)'/gm)) comp[m[1]] = m[2];
  assert.equal(Object.keys(comp).length, 13);
  for (const [id, p] of Object.entries(comp)) {
    const F = FV.FICHES[id]; assert.ok(F, 'fiche de ' + id); assert.equal(F.p, p);
    for (const k of ['trait', 'lore', 'persona']) assert.ok(F[k][0].length > 20 && F[k][1].length > 20, `${id} ${k}`);
    assert.equal(data(p).id, id); assert.ok(FV.VO[id], 'voix de ' + id);
  }
});

test('assez de phrases à chaque stade pour ne pas se répéter (repos, séries, records et tous les moments des séances)', () => {
  const min = {rest: 28, set: 20, pr: 9, cd_mid: 1};
  for (const F of Object.values(FV.FICHES)) {
    const d = data(F.p);
    for (const m of SEANCE) for (const st of [0, 1, 2]) {
      const n = FV.pool(d, m, st).length;
      assert.ok(n >= (min[m] || 2), `${F.p} ${m} stade ${st} : ${n}`);
    }
    for (const m of Object.keys(d.m)) assert.ok(MOMENTS.includes(m));
  }
});

test('les trous sont remplis, et une phrase dont le trou n’a pas de valeur est écartée', () => {
  const d = {m: {rest: [['{seances} séances', '{seances} workouts', 4], ['Salut', 'Hi']]}};
  assert.deepEqual(FV.pool(d, 'rest', 2, {seances: 12}).map(x => x.fr), ['12 séances', 'Salut']);
  assert.deepEqual(FV.pool(d, 'rest', 2, {}).map(x => x.fr), ['Salut'], 'sans le nombre de séances');
  assert.deepEqual(FV.pool(d, 'rest', 0, {seances: 12}).map(x => x.fr), ['Salut'], 'phrase d’adulte cachée au bébé');
});

test('anti-répétition : un tour complet sans doublon, jamais deux fois de suite, et chaque phrase revient aussi souvent', () => {
  const L = 'abcdefgh'.split('').map(c => ({h: c, fr: c, en: c})), seen = [];
  let x = 1; const r = () => (x = (x * 48271) % 2147483647) / 2147483647;
  const got = Array.from({length: 400}, () => FV.pickFrom(L, seen, r).h);
  assert.equal(new Set(got.slice(0, 8)).size, 8, 'premier tour complet');
  for (let i = 1; i < got.length; i++) assert.notEqual(got[i], got[i - 1], 'deux fois de suite à ' + i);
  const n = {}; got.forEach(h => n[h] = (n[h] || 0) + 1); const v = Object.values(n);
  assert.ok(Math.max(...v) - Math.min(...v) <= 3, JSON.stringify(n));
});
