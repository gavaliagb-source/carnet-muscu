'use strict';
const test = require('node:test'), assert = require('node:assert');
const R = require('../restos.js');
test('12.155 : le format n’est jamais confondu ni deviné', () => {
  assert.equal(R.restoFind('Grande poutine Buffalo du mc do')[3], 2020);
  assert.equal(R.restoFind('poutine buffalo format classique du mcdo')[3], 1010);
  assert.equal(R.restoFind('poutine buffalo mcdo'), null, 'format non dit : pas de choix au hasard');
});
test('12.155 : article le plus précis', () => {
  assert.equal(R.restoFind('un big mac')[1], 'Big Mac');
  assert.equal(R.restoFind('double big mac')[1], 'Double Big Mac');
  assert.equal(R.restoFind('junior chicken mcdonalds')[1], 'Poulet Junior');
  assert.equal(R.restoFind('frites moyennes mcdo'), null);
});
test('12.155 : données complètes et cohérentes', () => {
  R.RESTO_IT.forEach(it => { assert.ok(R.RESTO_CH[it[0]], it[1]); assert.equal(it.length, 7, it[1]); const [k, p, c, f] = it.slice(3); assert.ok(k > 0 && p >= 0 && c >= 0 && f >= 0, it[1]); assert.ok(Math.abs(p * 4 + c * 4 + f * 9 - k) <= Math.max(40, k * .12), 'macros ≈ calories : ' + it[1]); });
});
test('12.156 : un mot qui change l’article empêche la reconnaissance', () => {
  ['mcpoulet épicé mcdo', 'big mac sans sauce', 'big mac bacon mcdo', 'grand big mac', 'poutine buffalo grande sans fromage mcdo'].forEach(t => assert.equal(R.restoFind(t), null, t));
  assert.equal(R.restoFind('junior chicken mcdonalds')[1], 'Poulet Junior');
});
