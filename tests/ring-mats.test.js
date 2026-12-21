'use strict';
/* 12.259.0 : l'anneau porté donne plus d'un seul matériau, et ne compte plus dans le Puits. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const V2 = require('../runelift-v2.js');

test('chaque anneau a son matériau, le bonus suit la rareté', () => {
  const seen = new Set();
  Object.keys(V2.GEAR || {}).filter(k => V2.GEAR[k].slot === 'ring').forEach(k => {
    const R = V2.ringMat({k, r: 0}); assert.ok(R && ['wood', 'herb', 'ore'].includes(R.k), k); seen.add(R.k);
  });
  if (V2.GEAR) assert.strictEqual(seen.size, 3);
  assert.strictEqual(V2.ringMat({k: 'jade', r: 0}).p, .10);
  assert.strictEqual(V2.ringMat({k: 'jade', r: 4}).p, .50);
  assert.strictEqual(V2.ringMat({k: 'jade', r: 9}).p, .50);
  assert.strictEqual(V2.ringMat({t: 'sword', r: 2}), null);
});

test('l’anneau ne monte plus la puissance des cartes du Puits', () => {
  const ui = fs.readFileSync(__dirname + '/../rf-ui.js', 'utf8');
  assert.match(ui, /const ringUp = \(\) => 0;/);
  const html = fs.readFileSync(__dirname + '/../index.html', 'utf8');
  assert.match(html, /function matGain\(k, n\)/);
});

test('12.277.0 : arme ou armure lourde = +1 de puissance dans le Puits', () => {
  const H = (m) => V2.heavyOf({t: V2.MODELS[m].t, m, r: 1, il: 1, lv: 0});
  assert.deepStrictEqual(['bourreau', 'hallebarde', 'pavois', 'epeelourde'].map(H), [true, true, true, true]);
  assert.deepStrictEqual(['voleur', 'epieu', 'court', 'masse'].map(H), [false, false, false, false]);
  assert.strictEqual(V2.heavyOf({k: 'harnois', r: 0, il: 1, lv: 0}), true);
  assert.strictEqual(V2.heavyOf({k: 'maille', r: 0, il: 1, lv: 0}), false);
  assert.strictEqual(V2.heavyOf({k: 'jade', r: 0}), false);
  const ui = fs.readFileSync(__dirname + '/../rf-ui.js', 'utf8');
  assert.equal((ui.match(/RuneliftV2\.heavyOf\(it\)/g) || []).length, 2);
});
