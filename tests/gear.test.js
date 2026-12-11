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
    assert.ok(!(f.brk > .8) && !(f.crit > .15) && !(f.hp > .25) && !(f.dmg > .25), `${t} : ${JSON.stringify(f)}`);
  }
  assert.deepEqual(Object.keys(V2.itemParts({k: 'cuir', r: 0, il: 1}).base), ['hp']);
  assert.deepEqual(Object.keys(V2.itemParts({k: 'saphir', r: 0, il: 1}).base), ['crit']);
  assert.deepEqual(Object.keys(V2.itemParts({k: 'onyx', r: 0, il: 1}).base), ['pay']);
});

test('armures et anneaux d’avant la Phase 3 : rareté donnée, bonus gardé ou meilleur, migration sans effet la 2e fois', () => {
  const s = {inv: {armors: {}, rings: {}, equipped: {}}};
  const old = {};
  for (const [k, g] of Object.entries(V2.GEAR).filter(([, g]) => g.gold)) for (const lv of [0, 3, 10]) { /* les modèles d'avant la Phase 3 */
    const id = `${k}${lv}`; s.inv[g.slot === 'armor' ? 'armors' : 'rings'][id] = {k, lv};
    old[id] = g[g.hp ? 'hp' : g.crit ? 'crit' : 'pay'] * V2.gearMul(lv);
  }
  V2.migrateItems(s);
  const once = clone(s);
  V2.migrateItems(s);
  assert.deepEqual(s, once);
  for (const bag of ['armors', 'rings']) for (const [id, it] of Object.entries(s.inv[bag])) {
    assert.ok(it.r >= 0 && it.r <= 4 && it.il >= 1 && it.il <= 60, id);
    const v = Object.values(V2.itemParts(it).base)[0];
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
  assert.deepEqual([w.t, V2.MODELS[w.m].t, w.r, w.il, w.lv, w.at, w.en.length, w.gs, !!V2.LEGEND[w.u]], ['bow', 'bow', 4, 12, 0, 5, 3, 3, true]);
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

test('Phase 3.1 : catalogue de 36 armes (6 par type), 9 armures (3 par poids), 8 anneaux ; effets propres connus du moteur', () => {
  const FX = new Set(['wb', 'dmg', 'crit', 'hp', 'parry', 'brk', 'bleed', 'poison', 'heal', 'pay', 'first', 'roll1', 'cdm', 'shield0']);
  assert.equal(Object.keys(V2.MODELS).length, 36);
  for (const t of V2.WTYPES) assert.equal(V2.MODELS_OF(t).length, 6, t);
  for (const [k, M] of Object.entries(V2.MODELS)) {
    assert.ok(Engine.WEAPONS[M.atk], k); assert.ok(M.w > 0 && M.n[0] && M.n[1], k);
    assert.ok(Object.keys(M.imp).length && Object.keys(M.imp).every(x => FX.has(x)), k);
  }
  assert.equal(new Set(Object.values(V2.MODELS).map(M => M.n[0])).size, 36, 'noms uniques');
  const A = V2.ARMORS.map(k => V2.GEAR[k]);
  assert.equal(A.length, 9); for (const c of ['l', 'm', 'h']) assert.equal(A.filter(g => g.wt === c).length, 3, c);
  assert.ok(Math.max(...A.filter(g => g.wt === 'l').map(g => g.w)) < Math.min(...A.filter(g => g.wt === 'h').map(g => g.w)), 'les légères pèsent moins que les lourdes');
  assert.equal(V2.RINGS_ALL.length, 8);
  for (const k of V2.RINGS_ALL) assert.ok(V2.RING_BASE[V2.GEAR[k].kind] > 0, k);
  for (const g of [...A, ...V2.RINGS_ALL.map(k => V2.GEAR[k])]) assert.ok(Object.keys(g.imp).every(x => FX.has(x)));
  for (const [k, L] of Object.entries(V2.LEGEND)) assert.ok(Object.keys(L.fx).every(x => FX.has(x)) && L.n[1], k);
  for (const k of Object.keys(V2.ENCH)) assert.ok(FX.has(k), k);
});

test('Phase 3.1 : la rareté donne enchantements, emplacements de Gemme et effet unique ; l’objet garde ses tirages', () => {
  const rng = V2.seeded('rar');
  for (let r = 0; r < 5; r++) for (let i = 0; i < 20; i++) {
    const it = V2.rollItem(rng, {weights: [0, 0, 0, 0, 0].map((_, j) => j === r ? 1 : 0), il: 20});
    assert.equal(it.en.length, V2.ENCH_N[r]); assert.equal(it.gs, V2.GEM_N[r]); assert.equal(!!it.u, r === 4);
    assert.equal(new Set(it.en.map(e => e[0])).size, it.en.length, 'enchantements différents');
    assert.ok(it.en.every(e => e[1] >= .75 && e[1] <= 1.25));
  }
  assert.equal(V2.rollItem(V2.seeded('m'), {slot: 'weapon', model: 'hallebarde'}).m, 'hallebarde');
  /* Un enchantement compte dans les effets, plus fort à haut niveau d'objet */
  const a = {t: 'bow', m: 'court', r: 1, il: 1, lv: 0, en: [['parry', 1]], gs: 1}, b = {...a, il: 60};
  assert.ok(V2.itemFx(a).parry > 0 && V2.itemFx(b).parry > V2.itemFx(a).parry);
  assert.equal(V2.itemFx({t: 'bow', m: 'court', r: 4, il: 1, lv: 0, en: [], gs: 3, u: 'execution'}).first, 1, 'plafonné à 1');
  assert.equal(V2.atkOf({t: 'heavy', m: 'bourreau'}), 't'); assert.equal(V2.weightOf({t: 'heavy', m: 'bourreau'}), 13); assert.equal(V2.weightOf({k: 'harnois'}), 18);
});

test('Phase 3.1 : les objets d’avant le catalogue reçoivent un modèle, des enchantements et des Gemmes, pareil sur chaque appareil', () => {
  const mk = () => ({inv: {weapons: {a: {t: 'heavy', s: 2, r: 3, il: 10, lv: 1}, b: {t: 'staff', s: 0, r: 0, il: 5, lv: 0}, squat: {lv: 0}}, armors: {c: {k: 'cuir', r: 4, il: 9, lv: 0}}, rings: {d: {k: 'jade', r: 1, il: 3, lv: 0}}}});
  const s = V2.migrateCatalog(mk()), t = V2.migrateCatalog(mk());
  assert.deepEqual(s, t, 'même graine, même résultat');
  assert.equal(s.inv.weapons.a.m, 'hache'); assert.equal(s.inv.weapons.b.m, 'pelerin');
  assert.deepEqual([s.inv.weapons.a.en.length, s.inv.weapons.a.gs, s.inv.armors.c.en.length, !!s.inv.armors.c.u, s.inv.rings.d.gs], [2, 2, 3, true, 1]);
  assert.deepEqual(s.inv.weapons.squat, {lv: 0}, 'une entrée sans type n’est pas touchée');
  const once = JSON.stringify(s); V2.migrateCatalog(s); assert.equal(JSON.stringify(s), once, 'une seule fois');
  /* L'arme de départ d'un compte neuf a son modèle */
  const u = V2.migrateToV2({}, {heroLevel: 3});
  assert.equal(u.inv.weapons.starter.m, 'glaive'); assert.equal(u.inv.weapons.starter.gs, 1);
});

test('Phase 3.1 : Donjon, Relance en plus au 1er tour, Attaque d’arme plus tôt, Bouclier de départ', () => {
  const base = Engine.playerStats({level: 10, endurance: 10, critChance: 0, weapon: 'f'});
  const p = Engine.playerStats({level: 10, endurance: 10, critChance: 0, weapon: 'f', gear: {roll1: 1, cdm: 1, shield0: .1}});
  assert.deepEqual([p.roll1, p.cdm, p.shield0], [1, 1, .1]);
  assert.ok(!('roll1' in base) && !('shield0' in base), 'sans équipement : fiche inchangée');
  assert.deepEqual([Engine.playerStats({gear: {roll1: 9, shield0: 2}}).roll1, Engine.playerStats({gear: {roll1: 9, shield0: 2}}).shield0], [2, .3], 'bornés');
  const start = pl => Engine.startCombat(Engine.newRun({seed: 7, player: pl}), 'golem', 1, {flat: true});
  const c0 = start(base), c1 = start(p);
  assert.equal(c1.player.shield, c0.player.shield + Math.round(p.maxHp * .1));
  assert.equal(c1.rolls, c0.rolls + 1);
  const v0 = Engine.preview(c0), v1 = Engine.preview(c1);
  assert.equal(v1.weapon.cooldown, v0.weapon.cooldown - 1);
});

test('Phase 3.2 : enchantements Maudits, bonus contre malus, seulement sur le butin', () => {
  for (const [k, c] of Object.entries(V2.CURSE)) {
    assert.ok(c.n[0] && c.n[1], k);
    assert.ok(Object.values(c.up).every(v => v > 0) && Object.values(c.down).every(v => v < 0), k);
  }
  const it = {t: 'heavy', m: 'hache', r: 2, il: 30, lv: 0, en: [], gs: 2};
  const plain = V2.itemFx(it), cursed = V2.itemFx({...it, cu: ['sang', 1]});
  assert.ok(cursed.dmg > (plain.dmg || 0) + .15 && cursed.hp === -.08);
  assert.equal(V2.itemFx({...it, cu: ['chaines', 1]}).roll1, -1);
  assert.equal(V2.curseOf({...it, cu: ['inconnu', 1]}), null);
  /* Butin : chance par rareté ; Forge et boutiques (curse = 0) jamais */
  const always = () => 0;
  assert.equal(V2.rollItem(always, {weights: [0, 1, 0, 0, 0]}).cu, undefined);
  assert.ok(V2.CURSE[V2.rollItem(always, {weights: [0, 1, 0, 0, 0], curse: 1}).cu[0]]);
  assert.equal(V2.rollItem(always, {weights: [1, 0, 0, 0, 0], curse: 1}).cu, undefined);
  /* Rituel et purification */
  assert.equal(V2.cursable({...it, r: 0}), false);
  assert.equal(V2.cursable(it), true);
  assert.equal(V2.cursable({...it, cu: ['sang', 1]}), false);
  assert.ok(V2.purifyCost({r: 4}).gold > V2.purifyCost({r: 1}).gold);
  /* Le Donjon applique les malus (PV, Relances, critique, Parade) sans descendre sous zéro */
  const S = {inv: {weapons: {w: {...it, cu: ['chaines', 1]}}, armors: {}, rings: {}, equipped: {weapon: 'w'}}, village: {}};
  const g = V2.gearFx(S);
  assert.equal(g.roll1, -1);
  const p = Engine.playerStats({level: 10, gear: {hp: -.1, crit: -.2, parry: -.3, roll1: -1, heal: -.5}});
  const p0 = Engine.playerStats({level: 10});
  assert.ok(p.maxHp < p0.maxHp && p.critChance === 0 && p.parry < p0.parry && p.roll1 === -1 && p.runeHeal === -.15);
});

test('Phase 3.3 : charge, capacité par Force et Endurance, 4 paliers et leurs effets au Donjon', () => {
  assert.equal(V2.capOf(0, 0), V2.capOf(6, 6));
  assert.ok(V2.capOf(30, 20) > V2.capOf(10, 10));
  assert.deepEqual([.3, .4, .55, .7, .9, 1, 1.2].map(r => V2.loadTier(r * 40, 40).k), ['l', 'l', 'b', 'b', 'h', 'h', 'o']);
  const S = {inv: {weapons: {w: {t: 'heavy', m: 'bourreau', r: 0, il: 1, en: [], gs: 1}}, armors: {a: {k: 'harnois', r: 0, il: 1, en: [], gs: 1}}, rings: {r: {k: 'cuivre', r: 0, il: 1}}, equipped: {weapon: 'w', armor: 'a', ring: 'r'}}};
  const L = V2.loadOf(S, 6, 6);
  assert.equal(L.w, 13 + 18 + 0);
  assert.equal(L.tier, 'o');
  assert.equal(V2.loadOf(S, 6, 6, {armor: {k: 'cuir', r: 0, il: 1}}).w, 18);
  assert.equal(V2.loadOf(S, 40, 40).tier, 'b');
  /* Moteur : esquive, Parade, Relances du 1er tour, Attaque d'arme plus tôt */
  const P = load => Engine.playerStats({level: 10, load});
  assert.equal(P('l').dodge, .1); assert.equal(P('b').dodge, .04); assert.equal(P('h').dodge, undefined); assert.equal(P('o').dodge, undefined);
  assert.ok(P('h').parry > P('b').parry && P('l').parry < P('b').parry && P('o').parry < P('b').parry);
  assert.equal(P('').load, undefined);
});

test('Phase 3.3 : au combat, Léger relance plus et frappe plus tôt, Surchargé relance moins', () => {
  const P = load => Engine.playerStats({level: 10, endurance: 10, critChance: 0, weapon: 'f', load});
  const start = pl => Engine.startCombat(Engine.newRun({seed: 7, player: pl}), 'golem', 1, {flat: true});
  const b = start(P('b')), l = start(P('l')), o = start(P('o')), h = start(P('h'));
  assert.equal(l.rolls, b.rolls + 1);
  assert.equal(o.rolls, b.rolls - 1);
  assert.equal(h.rolls, b.rolls);
  assert.equal(Engine.preview(l).weapon.cooldown, Engine.preview(b).weapon.cooldown - 1);
});

test('Phase 3.6 : chaque arme frappe avec son attribut, l’Agilité donne de l’esquive si la charge le permet', () => {
  const ev = {f: 20, e: 10, d: 4, s: 6};
  assert.equal(V2.powerOf('heavy', ev), 20); assert.equal(V2.powerOf('daggers', ev), 4); assert.equal(V2.powerOf('staff', ev), 6);
  assert.equal(V2.powerOf('spear', ev), 7); assert.equal(V2.powerOf('shield', ev), 15);
  assert.equal(V2.powerOf('', ev), 20, 'sans arme : le meilleur attribut');
  assert.ok(V2.WTYPES.every(t => V2.WSCALE[t]));
  const P = (load, agility) => Engine.playerStats({level: 10, load, agility});
  assert.equal(P('l', 20).dodge, .14); assert.equal(P('b', 20).dodge, .08); assert.equal(P('b', 100).dodge, .12, 'bonus plafonné à 8 %');
  assert.equal(P('h', 40).dodge, undefined); assert.equal(P('o', 40).dodge, undefined); assert.equal(P('', 40).dodge, undefined);
});

test('Phase 3.7 : arbre de talents de combat (1 point tous les 5 niveaux) et 24 titres de combat', () => {
  assert.equal(Object.keys(V2.CTREE).length, 4);
  assert.ok(Object.values(V2.CTREE).every(B => B.nodes.length === 5));
  assert.equal(V2.ctPoints(4), 0); assert.equal(V2.ctPoints(10), 2); assert.equal(V2.ctPoints(50), 10);
  assert.equal(V2.ctCanAdd({}, 'fu2', 50), false, 'demande le talent du dessus');
  assert.equal(V2.ctCanAdd({}, 'fu1', 50), true);
  assert.equal(V2.ctCanAdd({fu1: 1, fu2: 1}, 're1', 10), false, 'plus de point');
  assert.equal(V2.ctCanDel({fu1: 1, fu2: 1}, 'fu1'), false, 'on rend le dernier de la branche d’abord');
  assert.equal(V2.ctCanDel({fu1: 1, fu2: 1}, 'fu2'), true);
  assert.deepEqual(V2.ctValid({fu2: 1, re1: 1}, 50), ['re1'], 'un talent sans son prérequis ne compte pas');
  assert.deepEqual(V2.ctFx({fu1: 1, fu2: 1, re1: 1}, 15), {dmg: .04, brk: .08, hp: .05});
  assert.deepEqual(V2.ctFx({fu1: 1, fu2: 1, re1: 1}, 10), {dmg: .04, brk: .08}, 'limité aux points du niveau');
  /* Titres */
  let n = 0; for (const a of ['f', 'e', 'd', 's']) for (const t of V2.WTYPES) { const ti = V2.titleOf({f: 1, e: 1, d: 1, s: 1, [a]: 30}, t); assert.equal(ti.a, a); assert.ok(ti.n[0] && ti.n[1]); n++; }
  assert.equal(n, 24);
  assert.equal(new Set(Object.values(V2.TITLES).flatMap(o => Object.values(o).map(x => x[0]))).size, 24, '24 noms différents');
  assert.equal(V2.domAttr({f: 20, d: 20}, 'daggers'), 'd', 'égalité : l’attribut de l’arme');
  assert.equal(V2.titleOf({}, 'heavy'), null);
  assert.deepEqual(V2.titleOf({f: 30}, 'spear').fx, {dmg: .06, parry: .1});
  /* Somme bornée et branchement au moteur (esquive des talents seulement avec une charge qui permet d'esquiver) */
  assert.deepEqual(V2.addFx({roll1: 2, first: 1}, {roll1: 1, first: 1, dodge: .5}), {roll1: 2, first: 1, dodge: .2});
  assert.equal(Engine.playerStats({level: 10, load: 'b', gear: {dodge: .07}}).dodge, .11);
  assert.equal(Engine.playerStats({level: 10, load: 'h', gear: {dodge: .07}}).dodge, undefined);
});

test('Phase 4 : la puissance du familier (stade) renforce son action au Donjon', () => {
  const p1 = Engine.playerStats({level: 10, familiar: 'damage'}), p2 = Engine.playerStats({level: 10, familiar: 'damage', famPow: 1.5});
  assert.equal(p1.famPow, undefined); assert.equal(p2.famPow, 1.5);
  const start = pl => Engine.startCombat(Engine.newRun({seed: 7, player: pl}), 'golem', 1, {flat: true});
  assert.ok(Engine.preview(start(p2)).familiar.dmg > Engine.preview(start(p1)).familiar.dmg);
});
