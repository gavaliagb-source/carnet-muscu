/* Les textes de l'appli : ni franglais ni écriture fautive (règles : .claude/textes.md ; corriger : node scripts/textes.js verifier) */
const test = require('node:test'), assert = require('node:assert');
let ok = true; try { require('acorn'); } catch (e) { ok = false; }
test('aucun mot ni écriture interdits dans les textes affichés', {skip: ok ? false : 'acorn absent'}, () => { assert.deepEqual(require('../scripts/textes.js').check(), []); });
