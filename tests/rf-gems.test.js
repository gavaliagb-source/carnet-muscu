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

test('12.261.0 : malédictions de l’équipement, malus pendant la run', () => {
  const a = RF.newRun({seed: 5, cls: 'g'}), b = RF.newRun({seed: 5, cls: 'g', curse: ['sang', 'chaines', 'zz', 'fureur']});
  assert.deepStrictEqual(b.curse, ['sang', 'chaines']);
  assert.strictEqual(b.hpMax, Math.round(a.hpMax * .85));
  assert.strictEqual(RF.startFight(b).size, RF.startFight(a).size - 1);
  const c = RF.newRun({seed: 5, cls: 'g', curse: ['fureur', 'fievre']}), fc = RF.startFight(c), fa = a.fight;
  assert.strictEqual(fc.discards, fa.discards - 1); assert.ok(c.hp < c.hpMax);
  const d = RF.newRun({seed: 5, cls: 'g', curse: ['ombre']}), fd = RF.startFight(d);
  fa.sel = [fa.hand[0]]; fd.sel = [fd.hand[0]];
  assert.ok(RF.score(d, fd).ch < RF.score(a, fa).ch);
  const V2 = require('../runelift-v2.js');
  Object.keys(V2.CURSE).forEach(k => assert.ok(RF.CURSES[k], k));
  assert.strictEqual(V2.cursable({k: 'jade', r: 2, il: 3, lv: 0}), false);
});

test('12.263.0 : la Charge donne un malus de run', () => {
  const a = RF.newRun({seed: 5, cls: 'g'}), h = RF.newRun({seed: 5, cls: 'g', load: 'h'}), o = RF.newRun({seed: 5, cls: 'g', load: 'o'}), x = RF.newRun({seed: 5, cls: 'g', load: 'zz'});
  const fa = RF.startFight(a), fh = RF.startFight(h), fo = RF.startFight(o);
  assert.strictEqual(x.load, undefined);
  assert.strictEqual(fh.discards, fa.discards - 1); assert.strictEqual(fh.size, fa.size);
  assert.strictEqual(fo.discards, fa.discards - 1); assert.strictEqual(fo.size, fa.size - 1);
});

test('12.265.0 : six potions, une par run', () => {
  const mk = o => { const r = RF.newRun({seed: 5, cls: 'g', ...o}); return [r, RF.startFight(r)]; };
  const [a, fa] = mk({});
  assert.deepStrictEqual(Object.keys(RF.POTIONS).sort(), ['fortune', 'fureur', 'main', 'pure', 'soin', 'souffle']);
  assert.strictEqual(mk({potion: 'zz'})[0].potion, undefined);
  assert.strictEqual(mk({potion: 'souffle'})[1].discards, fa.discards + 1);
  assert.strictEqual(mk({potion: 'main'})[1].size, fa.size + 1);
  const [p] = mk({potion: 'pure', curse: ['chaines', 'sang'], load: 'o'}); assert.deepStrictEqual(p.curse, []); assert.strictEqual(p.load, undefined); assert.strictEqual(p.hpMax, a.hpMax); assert.strictEqual(p.fight.size, fa.size);
  const [u, fu] = mk({potion: 'fureur'}); fu.foe.max = fu.foe.hp = 1e6; fa.foe.max = fa.foe.hp = 1e6; fa.sel = [fa.hand[0]]; fu.sel = [fu.hand[0]];
  const d0 = RF.play(a, fa).hit, d1 = RF.play(u, fu); assert.strictEqual(d1.hit, d0 * 2); assert.strictEqual(d1.fury, 1);
  fu.sel = [fu.hand[0]]; assert.ok(!RF.play(u, fu).fury, 'seulement la première Frappe du combat');
});
