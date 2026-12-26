const test = require('node:test'), assert = require('node:assert/strict');
const T = require('../raid-talents'), RF = require('../rf-engine');
/* Talents de classe : deux vrais choix à chaque palier, aucun mot des anciens dés, et chaque levier agit pour de vrai dans le Puits */
const KNOWN = ['ch', 'mu', 'hp', 'dodge', 'def', 'ph', 'wh', 'hx', 'gold', 'f1', 'ex', 'ry', 'burn', 'pierce', 'd0', 'd2', 'wp', 'pay', 'raid', 'nrg', 'posture'];
test('talents : deux choix différents par palier, pour les 10 classes, et des leviers connus', () => {
  for (const k of ['g', 'r', 'm', 's', 'gm', 'gs', 'gr', 'mr', 'rs', 'ms']) for (let i = 0; i < 5; i++) {
    const o = T.choices(k, i); assert.equal(o.length, 2, k + i);
    assert.notDeepEqual(o[0][5], o[1][5], `${k} palier ${i} : ${o[0][1]} et ${o[1][1]} font la même chose`);
    for (const [, fr, , df, de, fx] of o) { assert.ok(Object.keys(fx).length, fr); for (const q of Object.keys(fx)) assert.ok(KNOWN.includes(q), `${fr} : ${q}`); assert.doesNotMatch(df + de, /(^|[ (])dés?[ ).,]|\bdice\b|Épées|Fauchages|Relance|Reroll/); }
  }
});
test('talents : dans une classe, un même effet monte avec les paliers', () => {
  for (const k of ['g', 'r', 'm', 's']) { const max = {}; for (let i = 0; i < 5; i++) { const now = {}; for (const o of T.choices(k, i)) { const e = Object.entries(o[5]); if (e.length === 1) { const [q, v] = e[0]; if (max[q] != null) assert.ok(v > max[q], `${k} ${o[1]} : pas mieux qu’avant`); now[q] = v; } } Object.assign(max, now); } }
});
const duel = (hero, kind = 0) => { const run = RF.newRun({seed: 5, cls: 'r', hero}); run.kind = kind; const f = RF.startFight(run); f.foe.hp = f.foe.max = 1e6; f.foe.plan = ['guard']; f.sel = f.hand.slice(0, 1); return {run, f}; };
const dmg = (hero, kind, prep) => { const {run, f} = duel(hero, kind); if (prep) prep(run, f); return RF.score(run, f).dmg; };
test('talents : 1re Frappe, rythme, exécution, Boss et multi changent les dégâts annoncés', () => {
  const b0 = dmg({}, 0); assert.ok(dmg({f1: .3}, 0) > b0); assert.equal(dmg({f1: .3}, 0, (r, f) => { f.n = 1; }), b0);
  assert.equal(dmg({ry: .1}, 0), b0); assert.ok(dmg({ry: .1}, 0, (r, f) => { f.n = 3; }) > b0);
  assert.equal(dmg({ex: .3}, 0), b0); assert.ok(dmg({ex: .3}, 0, (r, f) => { f.foe.hp = 1000; }) > b0);
  assert.equal(dmg({boss: .3}, 0), b0); assert.ok(dmg({boss: .3}, 2) > dmg({}, 2)); assert.equal(dmg({boss: .3}, 2, r => { r.raid = {el: 'f'}; }), dmg({}, 2, r => { r.raid = {el: 'f'}; }), 'au raid, le bonus est déjà compté par heroRaid');
  assert.ok(dmg({mu: 1}, 0) > b0);
});
test('talents : Défausses, Brûlure, Carapace, soins', () => {
  assert.equal(duel({d0: 1}).f.discards, duel({}).f.discards + 1); assert.equal(duel({d0: 1}, 1).f.discards, duel({}, 1).f.discards); assert.equal(duel({d2: 1}, 2).f.discards, duel({}, 2).f.discards + 1);
  { const {run, f} = duel({burn: .1}), r = RF.play(run, f); assert.ok(r.foe.steps.some(s => s.t === 'burn' && s.v === Math.round(r.dmg * .1))); }
  { const {run, f} = duel({pierce: 1}); f.foe.armor = 5000; const r = RF.play(run, f); assert.equal(r.pierce, 1); assert.equal(r.hit, r.dmg); }
  { const win = hero => { const {run, f} = duel(hero); run.hp = 50; f.foe.hp = 1; RF.play(run, f); return run.hp - 50; }; assert.equal(win({}), 0); assert.equal(win({wh: 4}), 4); assert.equal(win({wh: 4, hx: .5}), 6); }
});
