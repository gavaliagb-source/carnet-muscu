const assert = require('node:assert/strict');
const fs = require('node:fs');
const test = require('node:test');
const vm = require('node:vm');

const RaidEngine = require('../raid-engine.js');
const RaidTactics = require('../raid-tactics.js');
const RaidFamiliars = require('../raid-familiars.js');
const read = name => fs.readFileSync(require.resolve('../' + name), 'utf8');
const raidSource = read('raid-beta.js');
const rules = read('firestore.rules');
const attacks = read('index.html').match(/const RA_ATK = \{\n[\s\S]+?\n\};/)[0];
const week = '2026-12-02';
const now = Date.parse(week + 'T18:00:00Z');
const uid = 'sage';
const guildId = 'runelift';
const raidPath = `guilds/${guildId}/raidWeeks/${week}`;
const dayKey = value => new Date(value).toISOString().slice(0, 10);

function ruleLimit(pattern) {
  const match = rules.match(pattern);
  assert.ok(match, 'Limite Firestore introuvable : ' + pattern);
  return Number(match[1]);
}

/* Vérifie les écritures du client contre le contrat des règles, hors service Firebase. */
function assertRaidWrite({path, data}, previous) {
  assert.equal(path, raidPath);
  const keys = rules.match(/match \/raidWeeks\/\{week\} \{[^}]+hasOnly\(\[([^\]]+)\]/)[1].match(/\w+/g);
  assert.deepEqual(Object.keys(data).sort(), keys.sort());
  assert.equal(data.lastActor, uid);
  const state = data.state;
  assert.equal(state.week, week);
  assert.equal(state.rulesVersion, 'v10_2_beta');
  assert.equal(state.bossId, 5);
  assert.ok(Number.isInteger(state.endsAt) && state.endsAt > now);
  assert.ok(state.endsAt - now <= ruleLimit(/endsAt <= request\.time\.toMillis\(\) \+ (\d+)/));
  assert.ok(Number.isInteger(state.tier) && state.tier >= 1);
  assert.ok(Number.isInteger(state.hp) && state.hp > 0 && state.hp <= ruleLimit(/\.state\.hp <= (\d+)/));
  assert.ok(Number.isInteger(state.guardHitCounter) && state.guardHitCounter >= 0
    && state.guardHitCounter < ruleLimit(/\.state\.guardHitCounter < (\d+)/));
  assert.equal(typeof state.isGuardActive, 'boolean');
  assert.ok(state.guardDisabledUntil === null || Number.isInteger(state.guardDisabledUntil));
  assert.equal(state.revision, previous ? previous.revision + 1 : 1);
  if (previous) {
    for (const key of ['endsAt', 'bossId', 'rulesVersion']) assert.equal(state[key], previous[key], key);
    assert.ok(state.updatedAt >= previous.updatedAt && state.tier >= previous.tier);
  }
  assert.ok(Array.isArray(state.resonanceQueue));
  assert.ok(Array.isArray(state.pending));
  assert.ok(Array.isArray(state.healedDays) && state.healedDays.length <= 5);
  assert.ok(Array.isArray(state.nextAllyBoosts) && state.nextAllyBoosts.length <= 500);
  assert.equal(typeof state.nextHitGuaranteedCrit, 'boolean');
  assert.ok([null, .75, .9375].includes(state.nextHitCritChance));
  for (const field of ['breachUntil', 'overheatUntil', 'lastFireAt', 'infestationUntil']) {
    assert.ok(state[field] === null || Number.isInteger(state[field]), field);
  }
  assert.ok(state.lastAttackPlayerId === null || (typeof state.lastAttackPlayerId === 'string' && state.lastAttackPlayerId.length <= 128));
  assert.ok(state.dispelledCurseDay === null || /^\d{4}-\d{2}-\d{2}$/.test(state.dispelledCurseDay));
  if (state.activeElementalMark) {
    const mark = state.activeElementalMark;
    assert.deepEqual(Object.keys(mark).sort(), ['appliedByPlayerId', 'element', 'expiresAt']);
    assert.ok(RaidFamiliars.validMark(mark.element) && Number.isInteger(mark.expiresAt));
    assert.ok(typeof mark.appliedByPlayerId === 'string' && mark.appliedByPlayerId.length <= 128);
  }
  const summaryLimit = ruleLimit(/str\(entry\.summary, (\d+)\)/);
  assert.ok(Array.isArray(state.comboLog) && state.comboLog.length <= ruleLimit(/log\.size\(\) <= (\d+)/));
  for (const entry of state.comboLog) {
    assert.deepEqual(Object.keys(entry).sort(), ['playerId', 'summary', 'tags', 'timestamp']);
    assert.ok(Number.isInteger(entry.timestamp));
    assert.ok(typeof entry.playerId === 'string' && entry.playerId.length <= 128);
    assert.ok(typeof entry.summary === 'string' && entry.summary.length <= summaryLimit);
    assert.ok(Array.isArray(entry.tags) && entry.tags.length <= ruleLimit(/entry\.tags\.size\(\) <= (\d+)/));
  }
  const p = state.players[uid];
  assert.deepEqual(p.familiar, {id: 'ours', swaps: 0});
  assert.ok([0, 1, 2].includes(p.familiarRank));
  assert.match(p.familiarRankDay, /^\d{4}-\d{2}-\d{2}$/);
  if ('lastStrikeDay' in p) assert.match(p.lastStrikeDay, /^\d{4}-\d{2}-\d{2}$/);
  for (const key of ['tacticalUses', 'dailyNetEnergy', 'strikeProtection']) {
    assert.ok(p[key] && !Array.isArray(p[key]) && Object.keys(p[key]).length <= 7);
  }
  assert.ok(Array.isArray(p.activityDays) && p.activityDays.length <= 7);
  assert.ok(Array.isArray(p.bearRestDays) && p.bearRestDays.length <= 49);
  assert.ok([0, 1, 2].includes(p.bearEnergy));
  assert.deepEqual(p.familiarUses, {});
  assert.deepEqual(p.familiarDays, {});
  assert.deepEqual(p.tacticalUses, previous?.players[uid].tacticalUses || {});
  assert.equal(state.tacticalDay, null);
  if (state.pending.length) {
    const hit = state.pending.at(-1);
    assert.deepEqual(Object.keys(hit).sort(), ['amount', 'playerId', 't']);
    assert.ok(Number.isInteger(hit.t) && Number.isInteger(hit.amount) && hit.amount > 0);
    assert.ok(typeof hit.playerId === 'string' && hit.playerId.length <= 128);
  }
}

function client(savedContext) {
  class RaidDate extends Date {
    constructor(...args) { super(...(args.length ? args : [now])); }
    static now() { return now; }
  }
  const ref = path => ({path, doc: id => ref(path + '/' + id), collection: name => ref(path + '/' + name)});
  const writes = [], errors = [];
  const db = {
    collection: ref,
    runTransaction: callback => callback({
      get: async ({path}) => {
        assert.equal(path, raidPath);
        const previous = writes.at(-1)?.data;
        return {exists: !!previous, data: () => previous};
      },
      set: ({path}, data) => { writes.push({path, data: structuredClone(data)}); }
    })
  };
  const sandbox = vm.createContext({
    Date: RaidDate, RaidEngine, RaidTactics, RaidFamiliars,
    S: {guild: {id: guildId, me: uid, mem: []}, raidBetaSessions: {[week]: savedContext},
      history: [{id: 'today', date: new Date(now).toISOString(), exercises: []}]},
    navigator: {onLine: true}, console: {warn: (_label, _details, error) => errors.push(error)},
    document: {addEventListener() {}, querySelector: () => null},
    dkey: dayKey, wkKey: () => week, wkRange: () => [Date.parse(week), Date.parse('2026-12-07')],
    fbMe: () => ({uid}), fbSignIn: async () => ({uid}), fbDb: () => db,
    FRS: () => ({list: []}), frData: {}, cardRa: () => null, raBossIdx: () => 5, raHeal: () => ({days: []}),
    raDays: () => [week], raBossActs: () => [], raEarn: () => 28,
    compSt: () => ({act: 'ours', own: {ours: {h: 170}}}), compOn: () => true, GAME: () => true,
    bondLv: () => 3, compOf: () => ({st: 1}), compRaidMood: () => 'happy', compRaidB: () => 0, COMP_EL: {ours: 'ter'},
    RA_WEAK: {5: 'ter'}, RA_PT: 18, attrB: {dmg: () => 0, crit: () => 0, beast: () => 0},
    clsCur: () => 'ms', raList: () => ['ms1', 'ms3'], myNm: () => 'Camille',
    wpAtkK: () => 'wpt', eqCur: () => ({bon: .28, fl: 5}), ctSelected: () => [],
    raBon: value => value, forceB: () => 0, raCritMult: () => 1.5, raStreak: () => 1,
    T: text => text, cur: () => ({v: 'train'}), save() {}, raFx() {}, sfx() {}, raShare() {},
    RA_SND: {}, toast() {}
  });
  vm.runInContext(attacks + '\nconst raMult = key => RA_ATK[key][3];\nMath.random = () => .99;\n' + raidSource, sandbox);
  return {
    attack: async key => {
      const count = writes.length;
      await vm.runInContext(`raidBetaAttack(raidBetaContext(wkKey(new Date())), ${JSON.stringify(key)})`, sandbox);
      if (errors.length) throw errors.shift();
      assert.equal(writes.length, count + 1, key);
      return writes.at(-1);
    }
  };
}

test('Le client crée puis met à jour le même raid après Méditation profonde', async () => {
  const app = client();
  const meditate = await app.attack('ms3');
  assertRaidWrite(meditate);
  assert.equal(meditate.data.state.hp, 3000);
  assert.equal(meditate.data.state.players[uid].spent, -2);
  const orb = await app.attack('ms1');
  assertRaidWrite(orb, meditate.data.state);
  assert.ok(orb.data.state.hp < meditate.data.state.hp);
  assert.equal(orb.data.state.lastAttackPlayerId, uid);
  assert.equal(orb.data.state.players[uid].lastStrikeDay, week);
  const gash = await app.attack('wpt');
  assertRaidWrite(gash, orb.data.state);
  assert.equal(gash.data.state.pending.length, 1);
  assert.equal(gash.data.state.activeElementalMark.element, 'terre');
});

test('Orbe de lumière et Entaille peuvent créer le raid sans Méditation', async () => {
  for (const key of ['ms1', 'wpt']) {
    const write = await client().attack(key);
    assertRaidWrite(write);
    assert.ok(write.data.state.hp < 3000);
  }
});

test('Une session fusionnée utilise le chemin et les champs d’un raid de guilde', async () => {
  for (const id of [week, week + '~1~2~3']) {
    const app = client({week, guildId, playerId: uid, id, participants: [uid, 'ami']});
    const write = await app.attack('ms1');
    assertRaidWrite(write);
    assert.ok(write.data.state.hp < 3000);
  }
});
