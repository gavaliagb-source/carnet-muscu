/* Les textes de l'appli : ni franglais ni écriture fautive (règles : .claude/textes.md ; corriger : node scripts/textes.js verifier) */
const test = require('node:test'), assert = require('node:assert');
let ok = true; try { require('acorn'); } catch (e) { ok = false; }
test('aucun mot ni écriture interdits dans les textes affichés', {skip: ok ? false : 'acorn absent'}, () => { assert.deepEqual(require('../scripts/textes.js').check(), []); });
test('consignes des exercices : complètes, sans calque de l\'anglais ni faute d\'accord connue', () => {
  const fs = require('node:fs'), path = require('node:path'), rd = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
  const fr = JSON.parse(rd('exos-fr.json')), en = JSON.parse(rd('exos-en.json')), {EXOS, EXOS_PLUS} = new Function(rd('exos.js') + ';' + rd('exos-plus.js') + ';return {EXOS, EXOS_PLUS};')();
  assert.equal(fr.length, EXOS.length); assert.equal(en.length, EXOS.length);
  fr.forEach((l, i) => /* 1689 n'a jamais eu de consignes */ assert.ok((l.length || EXOS[i][0] === '1689') && l.length === en[i].length && l.every(Boolean) && en[i].every(Boolean), 'étapes de ' + EXOS[i][1]));
  const bad = /répète (?:le|pour le) nombre|machine à câble|\b(?:box|rack|stepbox)\b|\b(?:un|le|du|au) (?:kettlebell|sangle)\b|face vers le bas|pousse à travers|en menant avec/i;
  assert.deepEqual(fr.concat(EXOS_PLUS.map(x => x[10])).flat().filter(s => bad.test(s)), []);
  assert.deepEqual(en.flat().filter(s => /towards|amount of repetitions/.test(s)), []);
});
