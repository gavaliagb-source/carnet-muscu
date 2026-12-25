const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const V2 = require('../runelift-v2.js');

const clone = v => JSON.parse(JSON.stringify(v));
const dayOf = d => String(d).slice(0, 10);
/* Un compte d'avant Runelift 2.0 : Or, niveau (séances), cosmétiques, forge, Pierres d'âme, compagnon, sac, données mortes. */
const oldAccount = () => ({
  version: 3, gold: 1234, gk: {w1: 15}, eco2: {t: '2026-06-01T00:00:00.000Z'},
  settings: {game: true, cos: {emblem: '\u{1F525}', frame: 'gold'}, cosSeen: {'emblem:⭐': 1, 'frame:gold': 1}},
  history: [{id: 'h1', date: '2026-12-01T10:00:00.000Z', exercises: [{name: 'Squat', sets: [{w: 100, r: 5}]}]}],
  xpb: [{k: 'chest', id: 'c1', xp: 60}], prestige: [], chests: [{id: 'c1', open: true}], shopOwn: {f1: 1},
  attr: {p: {str: 4}, cls: 'g', stones: 2, v2: 1},
  forge: {sp: 40, lv: {squat: 3, bench: 1}, t0: '2026-11-01T00:00:00.000Z', bonus: 5},
  eq: 'squat', inv: {horn: 2, scroll: 1}, pots: {luck: 1},
  comp: {act: 'ours', own: {ours: {h: 170, n: 'kiwi'}, panda: {h: 20}}, eggs: 1},
  stretchLog: [{id: 'stretch-1', date: '2026-12-02T10:00:00.000Z', sec: 300}], medLog: [],
  raidW: {'2026-11-30': {log: []}}, tal: {a: 1}, frag: 0, frags: {liche: 0}, raidLoot: {w1: 1}
});
/* Phase 3.0 : les armes de record forgées sont remboursées (squat +3, bench +1) */
const REF = [0, 1, 2, 0].reduce((o, l) => ({ore: o.ore + V2.upCost(l).ore, gold: o.gold + V2.upCost(l).gold}), {ore: 0, gold: 0});
const ctx = {oreLeft: () => 77, heroLevel: 12, embKey: e => ({'\u{1F525}': 'phoenix', '⭐': 'aven'})[e] || e, now: Date.parse('2026-12-09T12:00:00Z')};

test('migrateToV2 : un ancien compte passe en v2 sans rien perdre', () => {
  const before = oldAccount(), s = V2.migrateToV2(oldAccount(), ctx);
  /* Or, niveau (séances et XP bonus), cosmétiques et historique : identiques */
  assert.equal(s.gold, before.gold + REF.gold, 'Or + remboursement de la Forge des records');
  for (const k of ['gk', 'history', 'xpb', 'chests', 'shopOwn', 'prestige', 'stretchLog', 'comp', 'pots', 'raidLoot']) assert.deepEqual(s[k], before[k], k);
  assert.equal(s.settings.cos.frame, 'gold');
  assert.equal(s.attr.cls, 'g'); assert.deepEqual(s.attr.p, {str: 4});
  /* Matériaux : éclats de forge → ore, Pierres d'âme → soulStone */
  assert.deepEqual(s.mats, {ore: 77 + REF.ore, wood: 0, herb: 0, raidCore: 0, soulStone: 2, bossEss: 0});
  assert.equal('stones' in s.attr, false);
  /* Inventaire : le sac reste ; les records deviennent des trophées (Phase 3.0) : arme de départ portée à la place */
  assert.equal(s.inv.horn, 2); assert.equal(s.inv.scroll, 1);
  assert.deepEqual(Object.keys(s.inv.weapons), ['starter']);
  assert.deepEqual(s.inv.equipped, {weapon: 'starter', armor: '', ring: ''});
  assert.deepEqual([s.inv.armors, s.inv.rings, s.inv.presets], [{}, {}, {}]);
  /* Village : Maison au niveau 1, les autres à 0 ou 1 selon ce que le joueur a déjà */
  assert.deepEqual(s.village, {house: 0, forge: 0, alchemy: 0, runes: 0, sanctuary: 0, refuge: 0, monument: 0}, 'tout le monde commence en ruines');
  /* Familiers : créature actuelle gardée, cœurs → XP et niveau */
  assert.equal(s.familiars.active, 'ours');
  assert.deepEqual(Object.keys(s.familiars.list).sort(), ['ours', 'panda']);
  const ours = V2.famOf(s, 'ours'), panda = V2.famOf(s, 'panda');
  assert.ok(ours.lv >= 20 && ours.lv < 30 && ours.stage === 3, 'Ami fidèle (130 cœurs et plus) = stade 3');
  assert.deepEqual([panda.lv, panda.ev, panda.xp], [ours.lv, ours.ev, ours.xp], 'un seul niveau, le meilleur, pour tous');
  /* Cosmétiques : emblèmes renommés, données mortes retirées */
  assert.equal(s.settings.cos.emblem, 'phoenix');
  assert.deepEqual(s.settings.cosSeen, {'emblem:aven': 1, 'frame:gold': 1});
  for (const dead of ['raidW', 'tal', 'frag', 'frags', 'eq', 'forge']) assert.equal(dead in s, false, dead);
  assert.equal(s.v2.n, 1);
});

test('migrateToV2 : la relancer ne change plus rien (idempotente)', () => {
  const once = V2.migrateToV2(oldAccount(), ctx), twice = V2.migrateToV2(clone(once), {...ctx, oreLeft: () => 999});
  assert.deepEqual(twice, once);
  assert.deepEqual(V2.migrateToV2(clone(twice), ctx), once);
});

test('migrateToV2 : un compte neuf, et ce qu’un ancien appareil renvoie après coup', () => {
  const fresh = V2.migrateToV2({settings: {}, history: [], routines: []}, {oreLeft: () => 0, heroLevel: 1});
  assert.deepEqual(fresh.mats, {ore: 0, wood: 0, herb: 0, raidCore: 0, soulStone: 0, bossEss: 0});
  assert.deepEqual(fresh.village, {house: 0, forge: 0, alchemy: 0, runes: 0, sanctuary: 0, refuge: 0, monument: 0});
  assert.deepEqual(fresh.familiars, {list: {}, active: ''});
  /* Un appareil pas encore à jour gagne une Pierre, forge une arme et change d'arme : rien n'est perdu ni compté deux fois */
  const s = V2.migrateToV2(oldAccount(), ctx);
  s.attr.stones = 1; s.forge = {sp: 100, lv: {squat: 2, curl: 4}}; s.eq = 'curl';
  V2.migrateToV2(s, ctx);
  assert.equal(s.mats.soulStone, 3);
  assert.equal(s.mats.ore, 77 + REF.ore, 'les éclats ne sont convertis (et remboursés) qu’une fois');
  assert.deepEqual(Object.keys(s.inv.weapons), ['starter'], 'les armes de record renvoyées par un vieil appareil sont retirées');
  assert.equal(s.inv.equipped.weapon, 'starter');
  /* Un bâtiment déjà monté ne redescend pas */
  s.village.forge = 4; s.village.runes = 9;
  V2.migrateToV2(s, {...ctx, heroLevel: 1});
  assert.equal(s.village.forge, 4); assert.equal(s.village.runes, 5);
});

test('familier : niveaux 1 à 30, stades 1 à 3, cœurs convertis aux mêmes paliers', () => {
  assert.equal(V2.famLv(0), 1); assert.equal(V2.famXpAt(1), 0);
  for (let lv = 1; lv < 30; lv++) { assert.equal(V2.famLv(V2.famXpAt(lv + 1) - 1), lv); assert.equal(V2.famLv(V2.famXpAt(lv + 1)), lv + 1); }
  assert.equal(V2.famLv(1e9), 30);
  assert.deepEqual([1, 9, 10, 19, 20, 30].map(V2.famStage), [1, 1, 2, 2, 3, 3]);
  assert.deepEqual([0, 60, 130, 250, 400].map(h => V2.famLv(V2.heartsToXp(h))), [1, 10, 20, 30, 30]);
  let last = -1; for (let h = 0; h <= 260; h++) { const xp = V2.heartsToXp(h); assert.ok(xp >= last); last = xp; }
  const s = {comp: {act: 'ours', own: {ours: {h: 0}}}};
  const up = V2.famAdd(s, V2.famXpAt(2));
  assert.deepEqual([up.lv, up.up, up.stage], [2, true, 1]);
  assert.equal(V2.famAdd({comp: {own: {}}}, 10), null, 'sans familier, rien');
});

test('Méditation (S.medLog) et étirements : XP, Or, Clé, herbes, XP du familier', () => {
  const day = '2026-12-09';
  const s = V2.migrateToV2({...oldAccount(), medLog: [{id: 'med-1', date: day + 'T08:00:00Z', sec: 300}]}, ctx);
  const xp0 = s.familiars.list.ours.xp;
  const med = V2.actReward(s, 'med', {id: 'med-1', day, sec: 300});
  assert.deepEqual({xp: med.xp, gold: med.gold, key: med.key, mats: med.mats}, {xp: 30, gold: 5, key: true, mats: {ore: 1, wood: 1, herb: 3}});
  assert.equal(s.mats.herb, 3); assert.equal(s.mats.ore, 78 + REF.ore); assert.equal(s.mats.wood, 1);
  assert.equal(s.familiars.list.ours.xp, xp0 + V2.ACT.med.fam);
  assert.equal(V2.actReward(s, 'med', {id: 'med-1', day, sec: 300}), null, 'une séance ne paie qu’une fois');
  const st = V2.actReward(s, 'st', {id: 'stretch-9', day, sec: 700});
  assert.deepEqual(st.mats, {ore: 2, wood: 2, herb: 4});
  assert.equal(st.key, true, 'première séance d’étirements du jour');
  assert.equal(s.mats.herb, 7);
});

test('plafond du jour : 2 méditations et 2 étirements récompensés, trop court = rien, remise à zéro le lendemain', () => {
  const day = '2026-12-09', s = V2.migrateToV2(oldAccount(), ctx);
  assert.equal(V2.actReward(s, 'med', {id: 'short', day, sec: 119}), null);
  assert.equal(V2.actLeft(s, 'med', day), 2);
  const a = V2.actReward(s, 'med', {id: 'm1', day, sec: 120}), b = V2.actReward(s, 'med', {id: 'm2', day, sec: 120});
  assert.deepEqual([a.key, b.key, b.left], [true, false, 0]);
  const herb = s.mats.herb;
  assert.equal(V2.actReward(s, 'med', {id: 'm3', day, sec: 900}), null);
  assert.equal(s.mats.herb, herb);
  for (const id of ['s1', 's2']) assert.ok(V2.actReward(s, 'st', {id, day, sec: 200}));
  assert.equal(V2.actReward(s, 'st', {id: 's3', day, sec: 200}), null);
  assert.ok(V2.actReward(s, 'med', {id: 'm4', day: '2026-12-10', sec: 200}), 'le lendemain, ça repart');
  assert.equal(V2.actReward(s, 'med', {id: 'm1', day: '2026-12-10', sec: 200}), null, 'une vieille séance ne repaie pas');
});

test('spécialités : Muscu = minerai, Cardio = bois, et personne n’est bloqué sans un type de séance', () => {
  const day = '2026-12-09', s = V2.migrateToV2({settings: {}, history: []}, {oreLeft: 0, heroLevel: 1});
  const lift = V2.actReward(s, 'lift', {id: 'w1', day, sets: 12, matBonus: .25});
  assert.deepEqual(lift.mats, {ore: 15, wood: 4, herb: 4}); /* 12.137.0 : 2 + séries / 5 */
  assert.deepEqual([lift.xp, lift.gold, lift.key, lift.fam], [0, 0, false, null], 'XP, Or et Clé de la séance restent ceux de la séance ; pas de familier = pas d’erreur');
  assert.deepEqual(V2.actReward(s, 'lift', {id: 'w2', day, sets: 50, cardio: true}).mats, {ore: 30, wood: 10, herb: 8});
  assert.deepEqual(V2.actReward(s, 'lift', {id: 'w3', day, sets: 2}).mats, {ore: 2, wood: 0, herb: 0});
  assert.equal(V2.actReward(s, 'lift', {id: 'w4', day, sets: 10}), null, '3 séances récompensées par jour');
  assert.equal(V2.actReward(s, 'cardio', {id: 'c0', day, sec: 599}), null);
  const cardio = V2.actReward(s, 'cardio', {id: 'c1', day, sec: 1800});
  assert.deepEqual({key: cardio.key, mats: cardio.mats}, {key: true, mats: {ore: 2, wood: 5, herb: 2}});
  assert.equal(V2.actReward(s, 'cardio', {id: 'c2', day, sec: 36000}).mats.wood, 8);
  /* Chaque activité donne les trois matériaux : on peut tout obtenir sans jamais faire un type précis */
  for (const [kind, info] of [['lift', {sets: 6}], ['cardio', {sec: 900}], ['st', {sec: 300}], ['med', {sec: 300}]]) {
    const r = V2.actReward({}, kind, {id: 'x', day, ...info});
    assert.ok(r.mats.ore > 0 && r.mats.wood > 0 && r.mats.herb > 0, kind);
  }
});

test('attaque « Méditation » du raid : lit S.medLog, et une séance ou des étirements comptent aussi', () => {
  const day = '2026-12-09', other = '2026-12-08';
  assert.equal(V2.activeToday({medLog: [{date: day + 'T07:00:00Z'}], history: []}, day, dayOf), true);
  assert.equal(V2.meditatedToday({medLog: [{date: day + 'T07:00:00Z'}]}, day, dayOf), true);
  assert.equal(V2.activeToday({medLog: [{date: other}], history: [], stretchLog: []}, day, dayOf), false);
  assert.equal(V2.activeToday({history: [{date: day}]}, day, dayOf), true);
  assert.equal(V2.activeToday({stretchLog: [{date: day}]}, day, dayOf), true);
  assert.equal(V2.activeToday({}, day, dayOf), false);
});

test('ménage : plus de code mort ni d’émoji dans les blasons, les classes et les quêtes', () => {
  const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
  for (const dead of ['S.raidW', 'legacyRaidState', 'raidProgress', 'RAID_PER', 'RAID_XP', 'RA_KILL', 'myWeekReps', 'gldReps', 'RAID_EARLY_WINDOW',
    'HCLASSES', 'hClass', 'FRAG_T', 'FRAGS', 'frOk', 'fragPanelOld', 'CH_XP ', 'RAID_RULES_V10', 'fgEarned'])
    assert.equal(html.includes(dead), false, dead);
  const emoji = /[\u{1F300}-\u{1FAFF}☀-➿⭐♾]/u;
  const line = name => html.split('\n').find(l => l.startsWith(name)) || '';
  assert.equal(emoji.test(line('const GLD_CREST')), false);
  const pcl = html.slice(html.indexOf('const PCL = {'), html.indexOf('const pclIc'));
  assert.equal(emoji.test(pcl), false, 'PCL');
  assert.equal(/ic: '[^a-z]/.test(html.slice(html.indexOf('function dailyQuest'), html.indexOf('function shadowArmy'))), false, 'quêtes');
  for (const f of ['sw.js', 'scripts/check_syntax.py']) assert.match(fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), /runelift-v2\.js/);
  assert.match(html, /<script src="runelift-v2\.js"><\/script>/);
});

test('Phase 4 : S.familiars seule source, éveil par rituel (niveaux 10 et 20), compétence propre à chaque familier', () => {
  /* Migration : l'éveil reprend le plus haut stade déjà atteint (cœurs ou niveau) */
  const s = {comp: {own: {panda: {h: 70}, ours: {h: 10}, lion: {h: 0}}, act: 'panda'}, familiars: {list: {lion: {xp: V2.famXpAt(25)}}}};
  V2.famSync(s);
  assert.deepEqual([s.familiars.list.panda.ev, s.familiars.list.ours.ev, s.familiars.list.lion.ev], [2, 2, 2], 'le meilleur éveil vaut pour tous');
  /* Plafond : bébé niveau 10, jeune 20, adulte 30 */
  const t = {comp: {own: {ours: {h: 0}}, act: 'ours'}};
  const r = V2.famAdd(t, V2.famXpAt(12));
  assert.equal(r.lv, 10); assert.equal(r.wait, true);
  let f = V2.famOf(t);
  assert.deepEqual([f.ev, f.cap, f.ready, f.need, f.bank], [0, 10, true, 0, V2.famXpAt(12) - V2.famXpAt(10)]);
  assert.deepEqual(V2.evolveCheck(t, 'ours').cost, {herb: 30, gold: 200});
  assert.equal(V2.famEvolve(t, 'ours'), true);
  assert.equal(V2.famOf(t).lv, 12, 'XP gagnée en attendant le rituel : rien de perdu');
  assert.equal(V2.famEvolve(t, 'ours'), false, 'pas prêt : niveau 12 sur 20');
  V2.famAdd(t, 100000); f = V2.famOf(t);
  assert.deepEqual([f.lv, f.cap, f.ready], [20, 20, true]);
  assert.ok(V2.evolveCheck(t, 'ours').cost.raidCore === 1);
  V2.famEvolve(t, 'ours'); const g = V2.famAdd(t, 100000);
  assert.deepEqual([g.lv, g.gold, V2.famOf(t).golden], [30, true, true]);
  assert.equal(V2.evolveCheck(t, 'ours').cost, null);
  /* Compétence : action + passif, plus forts à chaque stade */
  for (const k of Object.keys(V2.FAM_SKILL)) assert.ok(['damage', 'heal', 'break'].includes(V2.FAM_SKILL[k].kind), k);
  const b = V2.famSkill('ours', {ev: 0}), a = V2.famSkill('ours', {ev: 2, golden: true});
  assert.deepEqual([b.pow, b.fx.hp, a.pow, a.fx.hp], [1, .02, 1.7, .048]);
  assert.equal(V2.famCombat(t).kind, 'heal');
  assert.equal(V2.famCombat({comp: {own: {}}}), null);
});

test('Un seul niveau pour tous les familiers : personne ne recule, un nouveau arrive au même niveau, le rituel vaut pour tous', () => {
  const s = {comp: {own: {panda: {h: 5}, ours: {h: 12}, lion: {h: 3}}, act: 'panda'}, familiars: {list: {panda: {xp: 100, ev: 0}, ours: {xp: V2.famXpAt(20), ev: 1}, lion: {xp: V2.famXpAt(30), ev: 2}}}};
  V2.famSync(s);
  for (const k of ['panda', 'ours', 'lion']) assert.deepEqual([V2.famOf(s, k).lv, V2.famOf(s, k).ev], [30, 2], k);
  assert.deepEqual([s.comp.own.lion.h, s.comp.own.panda.h, s.comp.own.ours.h], [250, 5, 12], 'la forme dorée déjà gagnée reste (amitié 250), les autres gardent leurs cœurs');
  const t = {comp: {own: {panda: {h: 0}}, act: 'panda'}}; V2.famAdd(t, V2.famXpAt(10) + 7); t.comp.own.rhino = {h: 0}; t.comp.act = 'rhino';
  assert.deepEqual([V2.famOf(t).lv, V2.famOf(t).bank], [10, 7]); assert.equal(V2.famEvolve(t, 'rhino'), true); assert.equal(V2.famOf(t, 'panda').ev, 1);
  const once = JSON.stringify(t); V2.famSync(t); assert.equal(JSON.stringify(t), once, 'relancer ne change rien');
});
