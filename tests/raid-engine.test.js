const test = require('node:test');
const assert = require('node:assert/strict');
const raid = require('../raid-engine.js');

const week = '2026-12-07', day = week;
const now = Date.parse(day + 'T17:00:00Z'), end = now + 6 * 86400000;
const newRaid = (bossId = 1) => raid.createRaid(week, bossId, end, 'v10_0_beta');
const noCrit = () => .99;
const strike = (state, attackerId, damage, effect = '', opts = {}) =>
  raid.resolveAttack(state, {attackerId, damage, effect, now, day, cost: 5, key: 'g1', name: attackerId,
    critChance: .1, trait: 1, criticalTrait: 1, ...opts}, opts.rng || noCrit);

test('raid de guilde anticipé jusqu’au dimanche soir, puis reprise du lundi', () => {
  const legacyWeek = '2026-11-30', earlyWeek = '2026-12-03';
  const earlyEnd = +new Date(2026, 11, 7);
  const normalEnd = +new Date(2026, 11, 14);
  assert.equal(raid.raidWeekKey('2026-12-02', legacyWeek, true), legacyWeek);
  assert.equal(raid.raidWeekKey(earlyWeek, legacyWeek, false), legacyWeek);
  assert.equal(raid.rulesVersion(legacyWeek), 'legacy');
  for (const date of [earlyWeek, '2026-12-06']) {
    assert.equal(raid.raidWeekKey(date, legacyWeek, true), earlyWeek);
  }
  const early = raid.createRaid(earlyWeek, 1, +new Date(2026, 11, 10));
  assert.equal(early.rulesVersion, 'v10_2_beta');
  assert.equal(early.endsAt, earlyEnd);
  assert.equal(raid.rulesVersion(earlyWeek, 'v10_1_beta'), 'v10_1_beta');
  assert.equal(raid.raidWeekKey(week, week, true), week);
  const regular = raid.createRaid(week, 2, normalEnd);
  assert.equal(regular.rulesVersion, 'v10_2_beta');
  assert.equal(regular.endsAt, normalEnd);
});

test('victoire solo sans consommer sa réserve', () => {
  const before = newRaid();
  const first = strike(before, 'a', 500);
  const won = strike(first.state, 'a', 2500);
  assert.equal(won.state.tier, 2);
  assert.equal(won.state.hp, 2500);
  assert.equal(won.resonanceTriggered, 0);
  assert.deepEqual(won.state.resonanceQueue, [{playerId: 'a', amount: 125}, {playerId: 'a', amount: 625}]);
  assert.deepEqual(won.state.finisher, {attackerId: 'a', sourceId: null});
  assert.deepEqual(raid.rewards(won.state, 'a', end - 1), {gold: 15, chests: []});
  assert.deepEqual(raid.rewards(won.state, 'a', end), {gold: 15, chests: [1]});
  assert.equal(before.hp, 3000);
});

test('overflow sur plusieurs paliers, y compris les paliers Prestige', () => {
  const result = strike(newRaid(), 'a', 12035).state;
  assert.equal(result.tier, 5);
  assert.equal(result.hp, 3465);
  assert.equal(result.players.a.directDamage, 12035);
  assert.deepEqual(raid.rewards(result, 'a', end).chests, [1, 2, 3, 1]);
});

test('FIFO, propre bloc ignoré, consommation partielle et crédit au fournisseur', () => {
  const state = newRaid();
  state.resonanceQueue = [
    {playerId: 'a', amount: 100}, {playerId: 'b', amount: 50},
    {playerId: 'a', amount: 20}, {playerId: 'c', amount: 70}
  ];
  const result = strike(state, 'a', 100);
  assert.equal(result.resonanceTriggered, 100);
  assert.equal(result.state.hp, 2800);
  assert.equal(result.state.players.b.resonanceTriggeredByOthers, 50);
  assert.equal(result.state.players.c.resonanceTriggeredByOthers, 50);
  assert.deepEqual(result.state.resonanceQueue, [
    {playerId: 'a', amount: 100}, {playerId: 'a', amount: 20},
    {playerId: 'c', amount: 20}, {playerId: 'a', amount: 25}
  ]);
});

test('coup de grâce combiné et overflow sur le deuxième palier', () => {
  let state = strike(newRaid(), 'b', 2600).state;
  state.resonanceQueue.unshift({playerId: 'c', amount: 100});
  const result = strike(state, 'a', 250);
  assert.equal(result.resonanceTriggered, 250);
  assert.equal(result.state.tier, 2);
  assert.equal(result.state.hp, 2400);
  assert.deepEqual(result.state.finisher, {attackerId: 'a', sourceId: 'b'});
  assert.deepEqual(raid.rewards(result.state, 'a', end), {gold: 10, chests: []});
  assert.deepEqual(raid.rewards(result.state, 'b', end), {gold: 10, chests: [1]});
  assert.deepEqual(raid.rewards(result.state, 'c', end), {gold: 0, chests: []});
});

test('Garde après 4 coups, ou 3 enragé, ou 2 contre Murmagma', () => {
  for (const [boss, enraged, expected] of [[1, false, 4], [1, true, 3], [0, false, 2], [0, true, 2]]) {
    let state = newRaid(boss);
    if (enraged) state.hp = 1400;
    assert.equal(raid.getGuardInterval(boss, enraged), expected);
    for (let i = 0; i < expected; i++) {
      const result = strike(state, 'a', 10);
      assert.equal(result.directDamage, 10);
      state = result.state;
      assert.equal(state.isGuardActive, i === expected - 1);
    }
    const guarded = strike(state, 'a', 10);
    assert.equal(guarded.directDamage, 5);
    assert.equal(guarded.state.guardHitCounter, 0);
    assert.equal(guarded.state.isGuardActive, false);
  }
  const serpent = newRaid(5);
  serpent.hp = 2100;
  assert.ok(raid.isEnraged(serpent));
  assert.ok(raid.isEnraged(strike(newRaid(), 'a', 3000).state));
});

test('Poing de fer et Percée brisent la Garde, et le Marteau perd son critique garanti', () => {
  for (const effect of ['unblk', 'pierce']) {
    const state = {...newRaid(0), isGuardActive: true};
    const result = strike(state, 'a', 100, effect);
    assert.equal(result.directDamage, 100);
    assert.equal(result.state.isGuardActive, false);
    assert.equal(result.state.guardHitCounter, 0);
  }
  const state = {...newRaid(3), isGuardActive: true};
  assert.equal(strike({...state, isGuardActive: false}, 'a', 100, 'wcrit').directDamage, 200);
  const guarded = strike(state, 'a', 100, 'wcrit', {rng: () => 0});
  assert.equal(guarded.directDamage, 50);
  assert.equal(guarded.energyCost, 6);
  assert.equal(guarded.hits[0].critical, false);
});

test('Purification et Aura suspendent la Garde, et les Dagues résolvent les coups en ordre', () => {
  for (const key of ['s3', 'gs3']) {
    const state = {...newRaid(0), isGuardActive: true};
    const pure = strike(state, 'a', 100, 'pure', {key});
    assert.equal(pure.directDamage, 100);
    assert.equal(pure.state.guardDisabledUntil, now + 24 * 3600000);
    const next = strike(pure.state, 'b', 100);
    assert.equal(next.state.guardHitCounter, 0);
    assert.equal(next.state.isGuardActive, false);
    const later = strike(next.state, 'b', 100, '', {now: pure.state.guardDisabledUntil});
    assert.equal(later.state.guardHitCounter, 1);
  }
  const guarded = strike({...newRaid(), isGuardActive: true}, 'a', 100, 'dual');
  assert.deepEqual(guarded.hits.map(h => h.amount), [50, 100]);
  assert.equal(guarded.state.guardHitCounter, 1);
  const approaching = strike({...newRaid(), guardHitCounter: 3}, 'a', 100, 'dual');
  assert.deepEqual(approaching.hits.map(h => h.amount), [100, 50]);
});

test('conserve une version de règles antérieure déjà inscrite sur un raid', () => {
  assert.equal(raid.rulesVersion('2026-11-30'), 'legacy');
  assert.equal(raid.usesBeta('2026-11-30'), false);
  assert.equal(raid.usesBeta(week, 'v9_233'), false);
  assert.equal(raid.usesBeta(week), true);
  assert.equal(newRaid().rulesVersion, 'v10_0_beta');
});

test('Élixir de force appliqué séparément au plafond personnel', () => {
  const input = {nominal: 5, damagePerEnergy: 20, multiplier: 1, team: 0, party: 0, trap: 0,
    personal: 1, curse: 0};
  assert.equal(Math.round(raid.scaleDamage({...input, elixir: .15})), 230);
  assert.equal(raid.scaleDamage({...input, elixir: 0}), 200);
});

test('le crédit de Résonance ne remplace pas les dégâts directs pour le butin', () => {
  const state = strike(newRaid(), 'ally', 3000).state;
  state.players.ally.resonanceTriggeredByOthers = 10000;
  state.players.ally.directDamage = 749;
  assert.deepEqual(raid.rewards(state, 'ally', end).chests, []);
  state.players.ally.directDamage = 750;
  assert.deepEqual(raid.rewards(state, 'ally', end).chests, [1]);
});

test('l’inactivité soigne le palier actif une seule fois et le saignement différé conserve son crédit', () => {
  const struck = strike(newRaid(), 'a', 3400, 'bleed').state;
  const due = now + 24 * 3600000;
  const healed = raid.advanceRaid(struck, due - 1, [{key: '2026-12-08', at: due - 2}]);
  assert.equal(healed.tier, 2);
  assert.equal(healed.hp, 2250);
  const bled = raid.advanceRaid(healed, due, [{key: '2026-12-08', at: due - 2}]);
  assert.equal(bled.tier, 3);
  assert.equal(bled.hp, 1850);
  assert.equal(bled.players.a.directDamage, 6800);
  assert.deepEqual(bled.resonanceQueue, [{playerId: 'a', amount: 850}]);
});
