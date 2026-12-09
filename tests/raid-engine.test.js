const test = require('node:test');
const assert = require('node:assert/strict');
const raid = require('../raid-engine.js');
const cfg = require('../runelift-config.js');

/* Runelift 2.0, phase 1 : une seule version de règles (v10.2). Le détail des tactiques est dans raid-tactics.test.js et raid-familiars.test.js. */
const week = '2026-12-07', day = week;
const now = Date.parse(day + 'T17:00:00Z'), end = now + 6 * 86400000;
const newRaid = (bossId = 5) => raid.createRaid(week, bossId, end);
const noCrit = () => .99;
const strike = (state, attackerId, damage, effect = '', opts = {}) =>
  raid.resolveAttack(state, {attackerId, damage, effect, now, day, cost: 10, nominal: 10, key: 'g1', name: attackerId,
    baseCrit: .1, critChance: .1, trait: 1, criticalTrait: 1, ...opts}, opts.rng || noCrit);
const lifeLeft = state => { let hp = state.hp; for (let t = state.tier + 1; t <= 8; t++) hp += raid.tierHP(t); return hp; };

test('une seule version de règles : la base active', () => {
  assert.equal(cfg.CURRENT_RAID_RULES_VERSION, 'v10_2_beta');
  for (const w of ['2026-11-30', '2026-12-02', week, '2027-03-01']) assert.equal(raid.rulesVersion(w), cfg.CURRENT_RAID_RULES_VERSION);
  assert.equal(raid.rulesVersion(week, 'v10_2_beta'), 'v10_2_beta');
  assert.equal(raid.supported(), true);
  assert.equal(raid.supported('v10_2_beta'), true);
  for (const old of ['legacy', 'v9_233', 'v10_0_beta', 'v10_1_beta', 'v11_0']) assert.equal(raid.supported(old), false);
  for (const gone of ['raidWeekKey', 'raidEndsAt', 'usesBeta', 'usesTactics', 'usesFamiliars']) assert.equal(gone in raid, false, gone);
});

test('un raid neuf porte tous les champs v10.2 et finit à la date donnée', () => {
  const state = newRaid(2);
  assert.equal(state.rulesVersion, 'v10_2_beta');
  assert.equal(state.endsAt, end);
  assert.equal(state.tier, 1);
  assert.equal(state.hp, 3000);
  for (const key of ['activeElementalMark', 'comboLog', 'nextAllyBoosts', 'infestationUntil', 'dispelledCurseDay', 'tacticalDay']) assert.ok(key in state, key);
});

test('un raid d’une autre version de règles n’est pas joué', () => {
  const old = {...newRaid(), rulesVersion: 'v10_0_beta'};
  assert.throws(() => strike(old, 'a', 100), /raid-update-required/);
});

test('paliers : 3000, 2500, 3000, puis 3500 sans fin', () => {
  assert.deepEqual([1, 2, 3, 4, 5, 9].map(raid.tierHP), [3000, 2500, 3000, 3500, 3500, 3500]);
});

test('victoire solo : palier suivant, coup de grâce, butin à la fin du raid seulement', () => {
  const before = newRaid();
  const first = strike(before, 'a', 500);
  const won = strike(first.state, 'a', 2500);
  const dealt = first.directDamage + won.directDamage;
  assert.ok(dealt >= 3000, 'assez de dégâts pour le premier palier');
  assert.equal(won.state.tier, 2);
  assert.equal(won.state.players.a.directDamage, dealt);
  assert.equal(lifeLeft(newRaid()) - lifeLeft(won.state), dealt);
  assert.equal(won.resonanceTriggered, 0, 'on ne déclenche pas sa propre Résonance');
  assert.deepEqual(won.state.finisher, {attackerId: 'a', sourceId: null});
  assert.deepEqual(raid.rewards(won.state, 'a', end - 1), {gold: 15, chests: []});
  assert.deepEqual(raid.rewards(won.state, 'a', end), {gold: 15, chests: [1]});
  assert.equal(before.hp, 3000, 'l’état d’entrée n’est jamais modifié');
});

test('un gros coup traverse plusieurs paliers : un coffre par palier vidé', () => {
  const result = strike(newRaid(), 'a', 12035);
  assert.equal(lifeLeft(newRaid()) - lifeLeft(result.state), result.directDamage);
  const cleared = result.state.tier - 1;
  assert.ok(cleared >= 4);
  assert.deepEqual(raid.rewards(result.state, 'a', end).chests, [1, 2, 3, 1, 1, 1, 1].slice(0, cleared));
});

test('la Résonance d’un allié est déclenchée et créditée à celui qui l’a posée', () => {
  const state = {...newRaid(), resonanceQueue: [{playerId: 'a', amount: 100}, {playerId: 'b', amount: 50}]};
  const result = strike(state, 'a', 200);
  assert.ok(result.resonanceTriggered > 0 && result.resonanceTriggered <= 50);
  assert.equal(result.state.players.b.resonanceTriggeredByOthers, result.resonanceTriggered);
  assert.equal(result.state.players.a.directDamage, result.directDamage);
  assert.ok(result.state.resonanceQueue.some(b => b.playerId === 'a' && b.amount === 100), 'son propre bloc reste en file');
});

test('Élixir de force appliqué séparément au plafond personnel', () => {
  const input = {nominal: 5, damagePerEnergy: 20, multiplier: 1, team: 0, party: 0, trap: 0,
    personal: 1, curse: 0};
  assert.equal(Math.round(raid.scaleDamage({...input, elixir: .15})), 230);
  assert.equal(raid.scaleDamage({...input, elixir: 0}), 200);
});

test('le crédit de Résonance ne remplace pas les dégâts directs pour le butin', () => {
  const state = strike(newRaid(), 'ally', 3000).state;
  assert.equal(state.tier, 2);
  state.players.ally.resonanceTriggeredByOthers = 10000;
  state.players.ally.directDamage = 749;
  assert.deepEqual(raid.rewards(state, 'ally', end).chests, []);
  state.players.ally.directDamage = 750;
  assert.deepEqual(raid.rewards(state, 'ally', end).chests, [1]);
});

test('l’inactivité soigne le palier actif une seule fois, 6 % des PV du palier', () => {
  const struck = strike(newRaid(), 'a', 1000).state;
  const at = now + 3600000, heal = [{key: '2026-12-08', at}];
  const healed = raid.advanceRaid(struck, at + 1, heal);
  assert.equal(healed.hp, struck.hp + 180);
  assert.equal(raid.advanceRaid(healed, at + 2, heal).hp, healed.hp);
  assert.equal(struck.healedDays.length, 0, 'l’état d’entrée n’est jamais modifié');
});

test('un dégât différé (saignement) arrive à son heure et garde son auteur', () => {
  const state = {...newRaid(), pending: [{t: now + 1000, playerId: 'a', amount: 400}]};
  assert.equal(raid.advanceRaid(state, now, []).hp, 3000);
  const due = raid.advanceRaid(state, now + 1000, []);
  assert.equal(due.hp, 2600);
  assert.equal(due.players.a.directDamage, 400);
  assert.deepEqual(due.pending, []);
});
