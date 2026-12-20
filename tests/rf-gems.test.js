'use strict';
/* 12.258.0 : les Gemmes de l'arme font copier le sceau, l'élément, le matériau ou l'édition de la carte jouée à droite, le temps de la Frappe. */
const test = require('node:test');
const assert = require('node:assert');
const RF = require('../rf-engine.js');

function setup(g) {
  const run = RF.newRun({seed: 5, cls: 'g', arm: {w: 'spear', p: 2, g}});
  const f = RF.startFight(run), arm = run.arms[0];
  if (!f.hand.includes(arm.id)) f.hand.push(arm.id);
  const ids = f.hand.filter(i => !RF.armOf(run, i)), M = new Map(run.deck.map(c => [c.id, c]));
  const a = M.get(ids[0]), b = M.get(ids[1]);
  delete a.sc; delete a.en; delete a.ed; b.sc = 'rouge'; b.en = 'mult'; b.ed = 'holo';
  assert.ok(RF.armPlace(run, f, arm.id, a.id));
  f.sel = [a.id, b.id];
  return {run, f, a, b};
}

test('chaque sorte de Gemme copie une seule chose', () => {
  const want = {bleed: 'sc', burn: 's', vamp: 'en', crit: 'ed'};
  Object.keys(want).forEach(k => {
    const {run, f, a, b} = setup([k]);
    if (k === 'burn' && a.s === b.s) return;
    const p = RF.gemPeek(run, f);
    assert.deepStrictEqual(p.map(x => x.f), [want[k]], k);
    assert.strictEqual(p[0].id, a.id); assert.strictEqual(p[0].v, b[want[k]]);
  });
});

test('la copie ne dure que le temps du calcul, et la carte ne perd rien', () => {
  const {run, f, a, b} = setup(['bleed', 'burn', 'vamp', 'crit']);
  const before = JSON.stringify(a), plain = (() => { const s = setup([]); return RF.score(s.run, s.f).dmg; })();
  const r = RF.score(run, f);
  assert.strictEqual(JSON.stringify(a), before);
  assert.ok(r.dmg > plain, `${r.dmg} > ${plain}`);
  RF.canPlay(run, f); RF.resoOf(run, f); assert.strictEqual(JSON.stringify(a), before);
  delete b.sc; a.sc = 'or'; assert.ok(!RF.gemPeek(run, f).some(x => x.f === 'sc'));
  f.sel = [a.id]; assert.deepStrictEqual(RF.gemPeek(run, f), []);
});

test('une sorte inconnue est ignorée, le Reflet garde les Gemmes', () => {
  assert.deepStrictEqual(RF.gemsOf(['zz', 'crit', 'crit', null]), ['crit']);
  const run = RF.newRun({seed: 3, cls: 'g', arm: {w: 'spear', p: 1, g: ['crit']}}), c = run.deck[0];
  const r = RF.armCopy(run, c.id, run.arms[0].id);
  assert.deepStrictEqual(RF.armOf(run, r.id).g, ['crit']);
});
