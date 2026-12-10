/* Runelift 2.0, Phase 3 : objets (raretés, 6 types d'armes, effets), butin, gestion du sac, migration et branchement au Donjon */
const test = require('node:test');
const assert = require('node:assert/strict');
const V2 = require('../runelift-v2.js');
const Engine = require('../rogue-engine.js');

const clone = o => JSON.parse(JSON.stringify(o));
const seq = (...xs) => { let i = 0; return () => xs[i++ % xs.length]; };

test('5 raretés et 6 types d’arme, chacun avec une compétence de Donjon connue', () => {
  assert.deepEqual(V2.RAR.map(r => r.k), ['c', 'u', 'r', 'e', 'l']);
  assert.deepEqual(V2.WTYPES, ['heavy', 'daggers', 'spear', 'bow', 'staff', 'shield']);
  for (const t of V2.WTYPES) {
    const W = V2.WTYPE[t];
    assert.equal(W.atk.length, W.n.length, t);
    for (const k of W.atk) assert.ok(Engine.WEAPONS[k], `${t} : compétence ${k}`);
    assert.ok(W.d[0] && W.d[1] && W.g[0] && W.g[1], t);
  }
  assert.deepEqual(Object.keys(V2.EL_TYPE).sort(), ['', 'feu', 'fou', 'gla', 'ter', 'ven']);
});

test('la puissance monte avec la rareté, le niveau d’objet et l’amélioration ; effets bornés', () => {
  const P = o => V2.itemPow({t: 'heavy', s: 0, r: 0, il: 10, lv: 0, ...o});
  assert.ok(P({r: 1}) > P({}) && P({r: 4}) > P({r: 3}));
  assert.ok(P({il: 40}) > P({il: 10}) && P({lv: 5}) > P({}));
  assert.equal(P({il: 999}), P({il: 60}), 'niveau d’objet plafonné à 60');
  assert.equal(P({lv: 15}), P({lv: 10}), 'amélioration plafonnée à +10');
  for (const t of V2.WTYPES) {
    const f = V2.itemFx({t, s: 0, r: 4, il: 60, lv: 10});
    assert.ok(f.wb > 0 && f.wb < .3, t);
    assert.ok(!(f.brk > .7) && !(f.crit > .15) && !(f.hp > .25) && !(f.dmg > .25), `${t} : ${JSON.stringify(f)}`);
  }
  assert.deepEqual(Object.keys(V2.itemFx({k: 'cuir', r: 0, il: 1})), ['hp']);
  assert.deepEqual(Object.keys(V2.itemFx({k: 'saphir', r: 0, il: 1})), ['crit']);
  assert.deepEqual(Object.keys(V2.itemFx({k: 'onyx', r: 0, il: 1})), ['pay']);
});

test('armures et anneaux d’avant la Phase 3 : rareté donnée, bonus gardé ou meilleur, migration sans effet la 2e fois', () => {
  const s = {inv: {armors: {}, rings: {}, equipped: {}}};
  const old = {};
  for (const [k, g] of Object.entries(V2.GEAR)) for (const lv of [0, 3, 10]) {
    const id = `${k}${lv}`; s.inv[g.slot === 'armor' ? 'armors' : 'rings'][id] = {k, lv};
    old[id] = g[g.hp ? 'hp' : g.crit ? 'crit' : 'pay'] * V2.gearMul(lv);
  }
  V2.migrateItems(s);
  const once = clone(s);
  V2.migrateItems(s);
  assert.deepEqual(s, once);
  for (const bag of ['armors', 'rings']) for (const [id, it] of Object.entries(s.inv[bag])) {
    assert.ok(it.r >= 0 && it.r <= 4 && it.il >= 1 && it.il <= 60, id);
    const v = Object.values(V2.itemFx(it))[0];
    assert.ok(v >= old[id] - .001, `${id} : ${v} ≥ ${old[id]}`);
    assert.ok(v <= old[id] * 1.15 + .002, `${id} : pas de gros cadeau (${v} pour ${old[id]})`);
  }
  assert.equal(s.inv.armors.harnois0.r, 4);
  /* migrateToV2 l'appelle aussi */
  const t = V2.migrateToV2({inv: {armors: {x: {k: 'plates', lv: 2}}}, v2: {v0: 1}});
  assert.equal(t.inv.armors.x.r, 3);
});

test('tirage d’un objet : emplacement, type imposé, niveau d’objet, rareté selon les poids', () => {
  const w = V2.rollItem(seq(.99, .2), {slot: 'weapon', type: 'bow', il: 12, now: 5});
  assert.deepEqual(w, {t: 'bow', s: 0, r: 4, il: 12, lv: 0, at: 5});
  assert.equal(V2.slotOf(V2.rollItem(seq(.5), {slot: 'armor'})), 'armor');
  assert.equal(V2.slotOf(V2.rollItem(seq(.5), {slot: 'ring'})), 'ring');
  assert.equal(V2.rollItem(seq(.1), {slot: 'weapon', il: 500}).il, 60);
  /* Distribution : 4 000 tirages suivent les poids */
  const rng = V2.seeded('dist'), n = [0, 0, 0, 0, 0];
  for (let i = 0; i < 4000; i++) n[V2.rollItem(rng, {weights: V2.LOOT.raid}).r]++;
  assert.equal(n[0] + n[1], 0, 'le raid donne Rare ou mieux');
  assert.ok(Math.abs(n[2] / 4000 - .65) < .04 && Math.abs(n[4] / 4000 - .07) < .02, JSON.stringify(n));
  const core = [0, 0, 0, 0, 0]; for (let i = 0; i < 500; i++) core[V2.rollItem(rng, {weights: V2.LOOT.core}).r]++;
  assert.equal(core[0] + core[1] + core[2], 0, 'un Cœur de raid garantit Épique ou Légendaire');
  /* Le Palier déplace les chances vers le haut sans changer le total */
  const sh = V2.tierShift(V2.LOOT.dungeonWin, 5), sum = a => a.reduce((x, y) => x + y, 0);
  assert.ok(Math.abs(sum(sh) - sum(V2.LOOT.dungeonWin)) < 1e-9 && sh[0] < V2.LOOT.dungeonWin[0] && sh[4] > V2.LOOT.dungeonWin[4]);
  assert.deepEqual(V2.tierShift(V2.LOOT.dungeonWin, 1), V2.LOOT.dungeonWin);
  for (let i = 0; i < 50; i++) { const il = V2.dropIl(rng, 20); assert.ok(il >= 18 && il <= 22); }
});

test('sac : ajout, plein à 60 (vendu tout de suite), retrait interdit pour un objet porté, builds nettoyés', () => {
  const s = {inv: {weapons: {squat: {lv: 2}}, armors: {}, rings: {}, equipped: {weapon: 'a', armor: '', ring: ''}, presets: {p1: {w: 'b', a: '', r: ''}}}};
  assert.deepEqual(V2.addItem(s, {t: 'bow', s: 0, r: 1, il: 5, lv: 0}, 'a'), {id: 'a'});
  assert.deepEqual(V2.addItem(s, {k: 'cuir', r: 0, il: 5, lv: 0}, 'b'), {id: 'b'});
  assert.deepEqual(V2.itemsOf(s).map(x => [x.id, x.slot]), [['a', 'weapon'], ['b', 'armor']], 'l’arme de record n’est pas un objet du sac');
  assert.equal(V2.removeItem(s, 'a'), false, 'arme portée');
  assert.equal(V2.removeItem(s, 'squat'), false, 'arme de record');
  assert.equal(V2.removeItem(s, 'b'), true);
  assert.equal(s.inv.presets.p1.w, '', 'build nettoyé');
  for (let i = 0; i < 70; i++) V2.addItem(s, {k: 'cuir', r: 0, il: 1, lv: 0}, 'x' + i);
  assert.equal(V2.itemsOf(s).length, V2.BAG_MAX);
  const r = V2.addItem(s, {k: 'cuir', r: 4, il: 30, lv: 0}, 'z');
  assert.ok(r.sold > 0 && !s.inv.armors.z);
});

test('revente, recyclage par type et fabrication', () => {
  const it = r => ({t: 'heavy', s: 0, r, il: 20, lv: 0});
  assert.ok(V2.sellValue(it(4)) > V2.sellValue(it(0)) && V2.sellValue({...it(0), lv: 5}) > V2.sellValue(it(0)));
  assert.deepEqual(V2.recycleMats(it(0), 0), {});
  assert.ok(V2.recycleMats(it(2), .5).ore > 0);
  assert.ok(V2.recycleMats({t: 'staff', s: 0, r: 2, il: 20, lv: 0}, .5).wood > 0);
  assert.ok(V2.recycleMats({k: 'jade', r: 2, il: 20, lv: 0}, .5).herb > 0);
  const up = V2.recycleMats({...it(0), lv: 3}, .5).ore - V2.recycleMats(it(0), .5).ore;
  assert.ok(up >= Math.floor((20 + 40 + 60) * .5) - 1, 'les éclats d’amélioration reviennent en partie');
  assert.ok(V2.craftCost('weapon', 'bow', 10).wood > 0 && V2.craftCost('ring', '', 10).herb > 0 && V2.craftCost('armor', '', 10).ore > 0);
  assert.equal(V2.craftCost('weapon', 'heavy', 10, true).raidCore, 1);
  assert.deepEqual(V2.craftWeights({village: {forge: 1}}), V2.LOOT.craft[1]);
  assert.deepEqual(V2.craftWeights({village: {forge: 5}}, true), V2.LOOT.core);
});

test('boutique de la Forge : taille selon le niveau, la même pour une semaine donnée', () => {
  assert.deepEqual(V2.forgeItems({village: {forge: 0}}, 'w1', 10), []);
  const a = V2.forgeItems({village: {forge: 4}}, '2026-W50', 10), b = V2.forgeItems({village: {forge: 4}}, '2026-W50', 10), c = V2.forgeItems({village: {forge: 4}}, '2026-W51', 10);
  assert.equal(a.length, 4);
  assert.deepEqual(a, b);
  assert.notDeepEqual(a.map(x => x.it), c.map(x => x.it));
  assert.ok(a.every(x => x.price.gold > 0 && x.price.ore > 0 && V2.slotOf(x.it)));
});

test('bonus au Donjon : arme de butin, armure, anneau ; ancienne armure sans rareté', () => {
  const s = {inv: {weapons: {L: {t: 'spear', s: 0, r: 3, il: 30, lv: 2}}, armors: {A: {k: 'plates', r: 2, il: 20, lv: 0}}, rings: {R: {k: 'argent', r: 1, il: 10, lv: 0}}, equipped: {weapon: 'L', armor: 'A', ring: 'R'}}};
  const g = V2.gearFx(s, 0), f = V2.itemFx(s.inv.weapons.L);
  assert.equal(g.wb, f.wb); assert.equal(g.brk, f.brk);
  assert.ok(g.hp > 0 && g.crit > 0);
  s.inv.equipped.weapon = 'squat';
  assert.equal(V2.gearFx(s, 0).wb, 0, 'un nom d’exercice n’est plus une arme');
  assert.equal(V2.atkOf({t: 'heavy', s: 2}), 't', 'une Hache garde son Entaille');
  assert.equal(V2.atkOf({t: 'staff'}), 'a');
  const legacy = V2.gearFx({inv: {armors: {x: {k: 'cuir', lv: 2}}, equipped: {armor: 'x'}}}, 0);
  assert.equal(legacy.hp, Math.round(.04 * V2.gearMul(2) * 1000) / 1000);
});

test('Phase 3.0 : les records deviennent des trophées (remboursement, Gemmes rendues, arme de départ), une seule fois', () => {
  const s = {gold: 100, mats: {ore: 5}, v2: {v0: 1}, inv: {weapons: {squat: {lv: 3, runes: ['crit', 'bleed']}, curl: {lv: 0}, 'développé couché': {lv: 1}},
    armors: {}, rings: {}, equipped: {weapon: 'squat', armor: '', ring: ''}, presets: {p1: {w: 'squat', a: '', r: ''}, p2: {w: 'curl', a: '', r: ''}}, rune_crit: 1}};
  let ore = 0, gold = 0; for (const l of [0, 1, 2, 0]) { ore += V2.upCost(l).ore; gold += V2.upCost(l).gold; }
  const r = V2.migrateArsenal(s, {heroLevel: 14, elOf: n => n === 'squat' ? 'feu' : ''});
  assert.deepEqual({ore: r.ore, gold: r.gold, gems: r.gems, n: r.n}, {ore, gold, gems: 2, n: 2});
  assert.equal(s.mats.ore, 5 + ore); assert.equal(s.gold, 100 + gold);
  assert.equal(s.inv.rune_crit, 2); assert.equal(s.inv.rune_bleed, 1);
  assert.deepEqual(Object.keys(s.inv.weapons), ['starter']);
  assert.deepEqual(s.inv.weapons.starter, {t: 'heavy', s: 0, r: 0, il: 14, lv: 0, at: 0}, 'arme de départ du type de l’ancienne arme portée');
  assert.equal(s.inv.equipped.weapon, 'starter');
  assert.deepEqual([s.inv.presets.p1.w, s.inv.presets.p2.w], ['starter', '']);
  assert.equal(s.v2.p30.seen, 0);
  const again = JSON.stringify(s);
  assert.equal(V2.migrateArsenal(s, {heroLevel: 14}), null);
  assert.equal(JSON.stringify(s), again, 'sans effet la 2e fois');
  /* Qui a déjà une arme de butin la garde, sans arme de départ */
  const t = {inv: {weapons: {x: {t: 'bow', s: 0, r: 2, il: 5, lv: 0}, curl: {lv: 2}}, equipped: {weapon: 'curl'}}};
  const r2 = V2.migrateArsenal(t, {heroLevel: 3});
  assert.equal(r2.starter, ''); assert.equal(t.inv.equipped.weapon, ''); assert.deepEqual(Object.keys(t.inv.weapons), ['x']);
  /* Nouveau compte : arme de départ Épée et bouclier, portée ; migrateToV2 s'en charge */
  const u = V2.migrateToV2({}, {heroLevel: 1});
  assert.deepEqual([u.inv.weapons.starter.t, u.inv.equipped.weapon, !!u.v2.p30], ['shield', 'starter', true]);
});

test('Donjon : Garde ignorée, 1er coup critique, Poison du Bâton, Bouclier du coup de bouclier', () => {
  const p = Engine.playerStats({level: 10, endurance: 10, critChance: 0, weapon: 'a', gear: {brk: .5, first: 1, poison: 7, parry: .5}});
  assert.equal(p.brk, .5); assert.equal(p.firstCrit, true); assert.equal(p.wpPoison, 7);
  assert.ok(Math.abs(p.parry - Engine.playerStats({level: 10, endurance: 10}).parry * 1.5) <= 1);
  assert.equal(Engine.playerStats({gear: {brk: 3}}).brk, .8, 'borné');
  const none = Engine.playerStats({level: 10, endurance: 10});
  assert.ok(!('brk' in none) && !('firstCrit' in none) && !('wpPoison' in none), 'sans équipement : fiche inchangée');
  const fight = player => Engine.startCombat(Engine.newRun({seed: 7, player}), 'chevalier', 1, {flat: true});
  const go = (c, ...types) => types.reduce((acc, type) => { const o = Engine.act(acc.state, {type}); assert.equal(o.error, undefined, type); return {state: o.state, events: acc.events.concat(o.events)}; }, {state: c, events: []});
  const staff = go(fight({...p, baseDmg: 22}), 'weapon');
  assert.ok(staff.events.some(e => e.t === 'poisoned' && e.amount === 13), 'Trait arcanique : 6 + 7 de Poison');
  assert.ok(staff.events.filter(e => e.t === 'hit')[0].crit, '1er coup critique');
  const sh = go(fight({...Engine.playerStats({level: 10, endurance: 10, critChance: 0, weapon: 'b'}), baseDmg: 22}), 'weapon');
  assert.ok(sh.events.some(e => e.t === 'shield' && e.amount > 0), 'Coup de bouclier : du Bouclier');
});
