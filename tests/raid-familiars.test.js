const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Raid = require('../raid-engine.js');
const F = require('../raid-familiars.js');

const week = '2026-12-07';
const DAY = 86400000;
const now = Date.parse(week) + 12 * 3600000;
const end = Date.parse(week) + 7 * DAY;
const raid = (boss = 0) => Raid.createRaid(week, boss, end, 'v10_2_beta');
const familiar = (id, stage = 4, mood = 'happy', extras = {}) => F.profile({id, stage, mood, ...extras});
const effects = {wpl: 'pierce', wpf: 'wcrit', wpt: 'bleed', wpg: 'dual', g3: 'team', rf: 'team', s3: 'pure'};
function hit(state, id, opts = {}, player = 'a') {
  const {key = 'g1', damage = 100, time = now, ...extra} = opts;
  const day = new Date(time).toISOString().slice(0, 10);
  return Raid.resolveAttack(state, {attackerId: player, name: player, key, damage, day, now: time, nominal: 10,
    cost: 10, value: .1, effect: effects[key] || '', weapon: key.startsWith('wp'), critChance: .1,
    familiar: id ? familiar(id) : F.profile(), ...extra}, opts.rng || (() => .99));
}
const marked = (state, element, player = 'ally') => ({
  ...state, activeElementalMark: {element, appliedByPlayerId: player, expiresAt: now + DAY}
});

test('Six stades, quatre humeurs et exemption Impatient du Fantôme', () => {
  const expected = [0, .03, .05, .07, .09, .12];
  for (let stage = 0; stage < expected.length; stage++) {
    assert.equal(familiar('panda', stage).bond, expected[stage]);
    assert.equal(familiar('panda', stage, 'sleep').bond, expected[stage]);
    assert.equal(familiar('panda', stage, 'idle').bond, expected[stage] / 2);
    assert.equal(familiar('panda', stage, 'sad').bond, 0);
  }
  assert.equal(familiar('panda', 5).ultimate, true);
  assert.equal(familiar('panda', 5, 'sleep').rank, 1);
  assert.equal(familiar('panda', 5, 'idle').rank, 0);
  assert.equal(familiar('panda', 5, 'sad').rank, 0);
  assert.equal(familiar('fantome', 5, 'idle').rank, 1);
  assert.equal(familiar('fantome', 5, 'idle').bond, .12);
  assert.equal(familiar('fantome', 5, 'sad').bond, 0);
  assert.equal(familiar('panda', 2, 'happy', {weakness: 'feu'}).affinity, 0);
  assert.equal(familiar('panda', 3, 'happy', {weakness: 'feu', modifier: .5}).affinity, .10);
  assert.equal(familiar('panda', 3, 'happy', {modifier: .5}).bond, .07 * 1.5);
  assert.equal(familiar('parasite', 5, 'happy', {weakness: 'siphon'}).affinity, 0);
  assert.equal(Object.keys(F.species).length, 12);
});

test('Panda, Braise différée de 24 h et Feu contre Hrimvald sans confusion avec le saignement', () => {
  const r = hit(raid(4), 'panda');
  assert.deepEqual(r.state.pending, [{t: now + DAY, playerId: 'a', amount: 110, kind: 'ember', resonance: true}]);
  const before = Raid.advanceRaid(r.state, now + DAY - 1);
  assert.equal(before.pending.length, 1);
  assert.equal(before.players.a.directDamage, r.directDamage);
  const after = Raid.advanceRaid(before, now + DAY);
  assert.equal(after.lastFireAt, now + DAY);
  assert.equal(after.players.a.directDamage, r.directDamage + 143);
  assert.equal(after.resonanceQueue.at(-1).amount, 72);
  assert.equal(Raid.advanceRaid(after, now + DAY + 1).hp, after.hp);
  assert.equal(hit(r.state, 'panda').state.pending.length, 1);
  const lower = hit(raid(), 'panda', {familiar: familiar('panda', 2)});
  assert.equal(lower.state.pending[0].amount, 60);
  const fracture = hit(marked(r.state, 'terre'), '', {key: 'wpf'}, 'b');
  assert.equal(fracture.state.pending[0].amount, 110);
  assert.equal(fracture.directDamage, 260 + 150);
});

test('Rhinocéros et Renard, crans de Garde, bris, énergie et génération', () => {
  const rhino = hit({...raid(1), guardHitCounter: 1}, 'rhino', {familiar: familiar('rhino', 2)});
  assert.equal(rhino.state.guardHitCounter, 1);
  assert.equal(hit(rhino.state, 'rhino', {familiar: familiar('rhino', 2)}).state.guardHitCounter, 2);
  const broken = hit({...raid(3), isGuardActive: true}, 'rhino');
  assert.equal(broken.directDamage, 115);
  assert.equal(broken.energyCost, 10);
  const guarded = {...raid(3), isGuardActive: true};
  const fox = hit(guarded, 'renard', {nominal: 5, cost: 5});
  assert.equal(fox.state.players.a.received, 1);
  assert.equal(fox.energyCost, 5);
  assert.equal(fox.resonanceGenerated, 50);
  const next = hit({...fox.state, isGuardActive: true}, 'renard', {nominal: 5, cost: 5});
  assert.equal(next.energyCost, 6);
  assert.equal(next.state.players.a.received, 1);
  assert.equal(next.resonanceGenerated, 25);
});

test('Axolotl amplifie 15 ou 25 % et le retour FIFO garde le crédit de la source', () => {
  const state = {...raid(), resonanceQueue: [{playerId: 'a', amount: 10}, {playerId: 'b', amount: 120}]};
  const a = hit(state, 'axolotl', {familiar: familiar('axolotl', 2)});
  assert.equal(a.resonanceTriggered, 115);
  const b = hit(state, 'axolotl');
  assert.equal(b.resonanceTriggered, 125);
  assert.equal(b.state.players.b.resonanceTriggeredByOthers, 125);
  assert.deepEqual(b.state.resonanceQueue, [
    {playerId: 'a', amount: 10}, {playerId: 'b', amount: 20}, {playerId: 'b', amount: 10}, {playerId: 'a', amount: 25}
  ]);
});

test('Lion, bonus au prochain allié et plafonds de critique et d’équipe', () => {
  const rally = hit(raid(1), 'lion', {key: 'rf', damage: 0, value: .05});
  assert.deepEqual(rally.state.nextAllyBoosts, [{playerId: 'a', value: .15, crit: .10}]);
  const extra = hit(rally.state, '', {rng: () => .15}, 'b');
  assert.equal(extra.directDamage, 230);
  assert.deepEqual(extra.state.nextAllyBoosts, []);
  const capped = hit(rally.state, '', {rawPersonal: 0, scale: {nominal: 10, damagePerEnergy: 10, multiplier: 1, team: .24,
    party: 0, trap: 0, elixir: 0, curse: 0}, critBonus: .24, rng: () => .36}, 'b');
  assert.equal(capped.directDamage, 125);
});

test('Pégase, deux séances différentes maximum, Malédiction et Marque de Lumière', () => {
  const a = hit(raid(1), 'pegase', {cardioToken: 'a', curseDay: '2026-12-06'});
  assert.equal(a.directDamage, 115);
  assert.equal(a.state.dispelledCurseDay, '2026-12-06');
  assert.equal(hit(a.state, 'pegase', {cardioToken: 'a'}).directDamage, 100);
  const b = hit({...a.state, guardHitCounter: 0}, 'pegase', {cardioToken: 'b'});
  assert.equal(b.directDamage, 115);
  const c = hit({...b.state, guardHitCounter: 0}, 'pegase', {cardioToken: 'c'});
  assert.equal(c.directDamage, 100);
  assert.equal(c.state.players.a.familiarUses.pegasus, 2);
  assert.equal(hit(raid(), 'pegase', {familiar: familiar('pegase', 5)}).state.activeElementalMark.element, 'lumiere');
});

test('Sanglier et Panthère utilisent l’énergie nominale, la Garde et le plafond critique', () => {
  const boar = hit({...raid(3), isGuardActive: true}, 'sanglier', {key: 'ms', nominal: 15, cost: 11});
  assert.equal(boar.directDamage, 86);
  assert.equal(boar.energyCost, 12);
  const panther = hit(marked(raid(1), 'terre'), 'panthere', {rng: () => .19});
  assert.equal(panther.directDamage, 200);
  assert.equal(panther.resonanceGenerated, 100);
  assert.equal(hit(raid(1), 'panthere', {rng: () => .19}).directDamage, 100);
});

test('Ours, énergie des premières séances, jours de soin couverts et riposte réduite', () => {
  const r = hit(raid(), 'ours', {bearEnergy: 2, bearRestDays: [week, week], strikeProtection: {[week]: 'bear'}});
  assert.equal(r.state.players.a.bearEnergy, 2);
  assert.deepEqual(r.state.players.a.bearRestDays, [week, week]);
  const events = ['2026-12-08', '2026-12-09'];
  assert.deepEqual(F.strikeProtection({}, events, () => false, familiar('ours')), {
    '2026-12-08': 'bear', '2026-12-09': 'bear'
  });
  assert.equal(F.strikeLoss('bear', 3), 2);
});

test('Tortue renforce les réactions et les buffs d’équipe sans écraser Gardien', () => {
  const r = hit(marked(raid(1), 'feu'), 'tortue', {key: 'wpv'});
  assert.equal(r.directDamage, 380);
  const team = hit(raid(1), 'tortue', {key: 'g3'});
  assert.equal(team.state.players.a.buffs[0].until, now + DAY * 1.25);
  assert.equal(hit(raid(1), 'tortue', {key: 'g3', talents: ['guardian']}).state.players.a.buffs[0].until, now + DAY * 1.5);
});

test('Fantôme traverse Garde et phase, protège d’une riposte et prépare une Embuscade', () => {
  const base = {...raid(2), isGuardActive: true};
  const t = now + DAY;
  const a = hit(base, 'fantome', {time: t});
  assert.equal(a.directDamage, 100);
  const b = hit(a.state, 'fantome', {time: t});
  assert.equal(b.directDamage, 100);
  const c = hit(b.state, 'fantome', {time: t});
  assert.equal(c.directDamage, 50);
  const strikes = F.strikeProtection({}, ['d1', 'd2'], () => false, familiar('fantome'));
  assert.deepEqual(strikes, {d1: 'ghost', d2: 'none'});
  const ambush = hit(raid(1), 'fantome', {familiar: familiar('fantome', 5), time: t, yesterday: week, ambushEnergy: 8});
  assert.equal(ambush.directDamage, 120);
  assert.equal(ambush.state.players.a.familiarUses.ambush, 1);
  assert.equal(hit(ambush.state, 'fantome', {familiar: familiar('fantome', 5), time: t, yesterday: week, ambushEnergy: 8}).directDamage, 100);
});

test('Parasite, Siphon plafonné, impulsion alliée, soins, Infestation et fin des 24 h', () => {
  let state = {...raid(5), hp: 1500};
  for (let i = 0; i < 4; i++) state = hit(state, 'parasite').state;
  assert.equal(state.players.a.received, 3);
  assert.equal(state.players.a.familiarUses.siphon, 3);
  assert.ok(state.resonanceQueue.some(b => b.playerId === 'a' && b.amount === 80));
  const infected = hit(raid(), 'parasite', {key: 'wpv', familiar: familiar('parasite', 5)});
  assert.equal(infected.state.infestationUntil, now + DAY);
  assert.equal(infected.resonanceGenerated, 40);
  const ally = hit(infected.state, '', {}, 'b');
  assert.equal(ally.resonanceGenerated, 40);
  assert.equal(ally.state.resonanceQueue.filter(b => b.playerId === 'a' && b.amount === 80).length, 1);
  const healed = hit({...infected.state, guardHitCounter: 0}, 'parasite', {time: now + DAY, healAttempt: true});
  assert.equal(healed.resonanceGenerated, 25);
  assert.equal(healed.state.resonanceQueue.at(-1).amount, 80);
  const second = hit(healed.state, 'parasite', {time: now + DAY, key: 'wpv', familiar: familiar('parasite', 5)});
  assert.equal(second.state.infestationUntil, now + DAY);
});

test('Marques de Meilleur ami et Lien sauvage sur deux attaques distinctes', () => {
  const options = {familiar: familiar('panda', 5), talents: ['wildBond'], companionElement: 'feu', bossWeakness: 'feu'};
  const weapon = hit(raid(4), 'panda', {...options, key: 'wpv'});
  assert.equal(weapon.state.activeElementalMark.element, 'feu');
  assert.equal(weapon.state.players.a.familiarDays.ultimateMark, week);
  assert.equal(weapon.state.players.a.wildMarkDay, undefined);
  assert.equal(hit(weapon.state, 'panda', options).state.players.a.wildMarkDay, week);
  for (const id of ['fantome', 'parasite']) {
    const state = hit(marked(raid(1), 'feu'), id, {talents: ['deepBond'], companionElement: familiar(id).element}).state;
    assert.equal(state.activeElementalMark.element, 'feu');
    assert.equal(state.players.a.directDamage, 100);
  }
});

test('Un changement par semaine et un seul consommable par jour', () => {
  const a = hit(raid(1), 'panda', {consumable: 'horn'});
  const b = hit(a.state, 'rhino');
  assert.deepEqual(b.state.players.a.familiar, {id: 'rhino', swaps: 1});
  assert.equal(hit(b.state, 'panda').error, 'familiar-locked');
  assert.equal(hit(b.state, 'rhino', {consumable: 'breach'}).error, 'consumable-used');
  assert.equal(hit(b.state, 'rhino', {time: now + DAY, consumable: 'horn'}).state.tacticalDay, '2026-12-08');
  assert.equal(a.state.players.a.familiar.swaps, 0);
});

test('Huile, Philtre, Cor, recettes et récompenses par rareté', () => {
  const oil = hit(raid(3), '', {consumable: 'oil', oilElement: 'lumiere'});
  assert.equal(oil.state.activeElementalMark.element, 'lumiere');
  assert.equal(hit(raid(), '', {key: 'wpv', consumable: 'oil', oilElement: 'terre'}).error, 'oil-unavailable');
  const guarded = {...raid(3), isGuardActive: true};
  assert.equal(hit(guarded, '', {consumable: 'breach'}).directDamage, 100);
  assert.equal(hit(guarded, '', {consumable: 'breach'}).energyCost, 10);
  assert.equal(hit(raid(3), '', {consumable: 'horn'}).resonanceGenerated, 50);
  for (const id of ['oil', 'breach']) {
    assert.deepEqual(F.craft(id, 2, {}, 5), {vials: 0, inventory: {[id]: 1}});
    assert.equal(F.craft(id, 1, {}, 5), null);
    assert.equal(F.craft(id, 2, {[id]: 5}, 5), null);
  }
  assert.equal(F.craft('horn', 2, {}, 5), null);
  const sequence = (...r) => () => r.shift();
  assert.deepEqual(F.rollChest(0, sequence(0)), {});
  assert.deepEqual(F.rollChest(1, sequence(.04)), {shards: 4});
  assert.deepEqual(F.rollChest(1, sequence(.18, .40)), {item: 'breach'});
  assert.deepEqual(F.rollChest(1, sequence(.90)), {});
  assert.deepEqual(F.rollChest(2, sequence(.04, .20)), {shards: 8, item: 'scroll'});
  assert.deepEqual(F.rollChest(2, sequence(.90)), {shards: 8});
  assert.deepEqual(F.rollChest(3), {shards: 16, gold: 100, energy: 2});
});

test('Schéma Firestore v10.2 et reçu quotidien atomique, validation statique', () => {
  const rules = fs.readFileSync(path.join(__dirname, '../firestore.rules'), 'utf8');
  const v11 = Raid.createRaid(week, 0, end, 'v10_1_beta');
  for (const field of Object.keys(raid()).filter(k => !(k in v11))) assert.match(rules, new RegExp('state\\.' + field));
  const updated = hit(raid(), 'panda', {consumable: 'horn'}).state;
  const sameBefore = hit(v11).state;
  for (const key of Object.keys(updated.players.a).filter(key => !(key in sameBefore.players.a))) {
    assert.match(rules, new RegExp('p\\.' + key), 'Champ du joueur absent: ' + key);
  }
  assert.match(rules, /v10_2_beta' && raidFamiliars/);
  assert.match(rules, /!exists\(path\) && getAfter\(path\)/);
  assert.match(rules, /allow create: if isMe\(uid\) && raidDay\(day\)/);
  assert.match(rules, /hit\.kind == 'ember'/);
  assert.match(rules, /str\(entry\.summary, 3\)/);
  assert.match(rules, /p\.familiarRank in \[0, 1, 2\] && raidDay\(p\.familiarRankDay\)/);
  assert.match(rules, /state\.nextHitCritChance == null \|\| state\.nextHitCritChance == 0\.75\s*\|\| \(familiars && state\.nextHitCritChance == 0\.9375\)/);
  assert.equal(v11.rulesVersion, 'v10_1_beta');
  assert.equal(hit(v11, 'panda', {consumable: 'horn'}).state.pending.length, 0);
});
