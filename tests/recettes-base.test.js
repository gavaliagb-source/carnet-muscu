/* Recettes de l'appli : les sources se fabriquent sans erreur et recettes.json est à jour */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), {execFileSync} = require('child_process');
const ROOT = path.join(__dirname, '..');
test('scripts/recettes se vérifient', () => { const out = execFileSync('node', [path.join(ROOT, 'scripts/build_recettes.js'), '--verifier'], {encoding: 'utf8'}); assert.match(out, /Recettes OK : \d+ recettes/); });
test('recettes.json correspond aux sources (refaire node scripts/build_recettes.js)', () => {
  const d = JSON.parse(fs.readFileSync(path.join(ROOT, 'recettes.json'), 'utf8'));
  const src = fs.readdirSync(path.join(ROOT, 'scripts/recettes')).filter(f => /^recettes-.*\.txt$/.test(f)).flatMap(f => fs.readFileSync(path.join(ROOT, 'scripts/recettes', f), 'utf8').split('\n').filter(l => l.startsWith('=')).map(l => l.slice(1).split('|')[0].trim()));
  assert.deepEqual(d.r.map(r => r[0]), src); assert.ok(d.r.length >= 300, d.r.length);
  d.r.forEach(r => { r[8].forEach(i => assert.ok(d.ing[i[0]], `${r[0]} : ${i[0]}`)); assert.equal(r[9].length, r[10].length, r[0]); assert.ok(r[11][0] > 0, r[0]); });
  const cnt = k => d.r.filter(r => r[3].includes(k)).length; assert.ok(cnt('p') >= 100 && cnt('d') >= 60 && cnt('r') >= 60 && cnt('s') >= 50, JSON.stringify([cnt('p'), cnt('d'), cnt('r'), cnt('s')]));
});
