const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const raid = require('../raid-engine');
const tactics = require('../raid-tactics');
const talents = require('../raid-talents');
const cfg = require('../runelift-config');
const version = require('../version.json');

const DAY = 86400000, week = '2026-12-07', now = Date.parse(week) + 12 * 3600000;
const end = Date.parse(week) + 7 * DAY;
const create = (boss = 0, version = cfg.RAID_RULES_V10_1) => raid.createRaid(week, boss, end, version);
const weaponEffects = {wpf: 'wcrit', wpl: 'pierce', wpt: 'bleed', wpg: 'dual'};
const times = t => new Date(t).toISOString().slice(0, 10);
function attack(state, key = 'g1', attackerId = 'a', options = {}) {
  const time = options.now ?? now;
  return raid.resolveAttack(state, {key, attackerId, name: attackerId, now: time, day: times(time),
    weapon: key.startsWith('wp'), effect: weaponEffects[key] || '', damage: 100, nominal: 10,
    cost: 10, baseCrit: .1, critChance: .1, trait: 1, criticalTrait: 1, ...options}, options.rng || (() => .99));
}
const mark = (element, owner = 'ally', expiresAt = now + DAY) => ({element, appliedByPlayerId: owner, expiresAt});
const queue = (state, id = 'other', amount = 300) => ({...state, resonanceQueue: [{playerId: id, amount}]});

test('Embrasement dans les deux ordres, crédit direct et dépassement du palier', () => {
  for (const [element, key, weaponDamage] of [['feu', 'wpv', 100], ['vent', 'wpf', 200]]) {
    const state = {...create(), hp: 250, activeElementalMark: mark(element)};
    const result = attack(state, key);
    assert.equal(result.directDamage, weaponDamage + 200);
    assert.equal(result.state.players.a.directDamage, weaponDamage + 200);
    assert.equal(result.state.tier, 2);
    assert.equal(result.state.hp, 2500 - (weaponDamage + 200 - 250));
    assert.deepEqual(result.state.finisher, {attackerId: 'a', sourceId: null});
    assert.equal(result.state.activeElementalMark, null);
    assert.ok(result.state.comboLog[0].tags.includes('ignition:200'));
    assert.equal(state.hp, 250);
  }
});

test('Surcharge attend un coup non bloqué, éventuellement sur la seconde dague', () => {
  const loaded = attack({...create(), activeElementalMark: mark('glace')}, 'wpl').state;
  assert.equal(loaded.nextHitGuaranteedCrit, true);
  const result = attack({...loaded, isGuardActive: true}, 'wpg', 'b');
  assert.deepEqual(result.hits.map(h => [h.amount, h.critical, h.guarded]), [[50, false, true], [200, true, false]]);
  assert.equal(result.state.nextHitGuaranteedCrit, false);
});

test('Fracture bonifie le saignement actif ou nouvellement posé, sinon ajoute 150 dégâts', () => {
  const applied = attack({...create(), activeElementalMark: mark('glace')}, 'wpt').state;
  assert.deepEqual(applied.pending, [{t: now + DAY, playerId: 'a', amount: 150}]);
  assert.equal(raid.advanceRaid(applied, now + DAY).players.a.directDamage, 250);
  const active = attack({...create(), activeElementalMark: mark('terre'), pending: [{t: now + DAY, playerId: 'ally', amount: 100}]}, 'wpf');
  assert.equal(active.state.pending[0].amount, 150);
  assert.equal(active.directDamage, 200);
  const missing = attack({...create(), activeElementalMark: mark('terre')}, 'wpf');
  assert.equal(missing.directDamage, 350);
  assert.equal(missing.state.activeElementalMark, null);
});

test('Estoc prolonge de 24 h, marque expirée, même joueur et paires non réactives', () => {
  const state = create();
  const extended = attack({...state, activeElementalMark: mark('feu')}, 'wpn');
  assert.deepEqual(extended.state.activeElementalMark, mark('feu', 'ally', now + 2 * DAY));
  assert.equal(extended.directDamage, 100);
  assert.equal(attack({...state, activeElementalMark: mark('feu', 'ally', now)}, 'wpn').directDamage, 115);
  for (const activeElementalMark of [mark('feu', 'a'), mark('foudre')]) {
    const result = attack({...state, activeElementalMark}, 'wpv');
    assert.equal(result.directDamage, 100);
    assert.deepEqual(result.state.activeElementalMark, mark('vent', 'a'));
  }
});

test('Murmagma ouvre une Brèche sur un bris ou une désactivation pendant 24 h', () => {
  for (const [key, effect] of [['gm', 'unblk'], ['wpl', 'pierce'], ['s3', 'pure'], ['gs3', 'pure']]) {
    const result = attack({...create(), isGuardActive: true}, key, 'a', {effect});
    assert.equal(result.state.breachUntil, now + DAY);
    assert.equal(result.hits[0].amount, 125);
    assert.equal(attack(result.state, 'g1', 'a', {now: now + DAY}).hits[0].amount, 100);
  }
  assert.equal(attack({...create(), isGuardActive: true}).state.breachUntil, null);
});

test('Orfeld utilise le coût nominal d’Éveil et déclenche Surchauffe avec une Réaction', () => {
  const base = create(1);
  assert.equal(attack(base, 'g1', 'a', {nominal: 5}).directDamage, 75);
  const awakened = {nominal: 15, cost: 11, effect: 'refund', rng: () => .2};
  assert.equal(attack(base, 'ms', 'a', awakened).directDamage, 125);
  const warmed = attack({...base, activeElementalMark: mark('feu')}, 'wpv').state;
  assert.equal(warmed.overheatUntil, now + DAY);
  assert.equal(attack(warmed, 'ms', 'b', awakened).directDamage, 250);
  assert.equal(attack(warmed, 'g1', 'b', {nominal: 5, rng: () => .2}).directDamage, 75);
  assert.equal(attack(warmed, 'ms', 'b', {...awakened, now: now + DAY}).directDamage, 125);
});

test('Sablegueule réduit les dégâts et double la génération les jours 2, 4 et 6', () => {
  for (let i = 0; i < 7; i++) {
    const date = now + i * DAY, under = i % 2 === 1;
    const result = attack(create(2), 'g1', 'a', {now: date});
    assert.equal(tactics.isUnderground(result.state, times(date)), under);
    assert.equal(result.directDamage, under ? 50 : 100);
    assert.equal(result.state.resonanceQueue[0].amount, 25);
    assert.equal(attack(create(2), 'wpl', 'a', {now: date}).state.resonanceQueue[0].amount, under ? 50 : 25);
  }
});

test('Tissedemain valorise critiques, Pièges et réactions et les étirements ignorent une Garde par jour', () => {
  const guarded = {...create(3), isGuardActive: true};
  assert.equal(attack(guarded, 'g1', 'a', {stretchSeconds: 599}).energyCost, 11);
  const stretched = attack(guarded, 'g1', 'a', {stretchSeconds: 600});
  assert.equal(stretched.directDamage, 100);
  assert.equal(stretched.energyCost, 10);
  assert.equal(attack({...stretched.state, isGuardActive: true}, 'g1', 'a', {stretchSeconds: 600}).directDamage, 50);
  assert.equal(attack({...stretched.state, isGuardActive: true}, 'g1', 'a', {stretchSeconds: 600, now: now + DAY}).directDamage, 100);
  assert.equal(attack({...create(3), guardHitCounter: 3}, 'wpg', 'a', {stretchSeconds: 600}).directDamage, 200);
  assert.equal(attack(create(3), 'g1', 'a', {rng: () => 0}).directDamage, 250);
  assert.equal(attack(create(3), 'rs', 'a', {effect: 'trap', value: .1}).directDamage, 125);
  assert.equal(attack({...create(3), activeElementalMark: mark('feu')}, 'wpv').directDamage, 350);
});

test('Hrimvald gèle sa Garde à 2 coups après 24 h et le Feu restaure 4/3', () => {
  const later = now + DAY, state = create(4);
  assert.equal(tactics.guardInterval(state, now, false), 4);
  assert.equal(tactics.guardInterval(state, later, true), 2);
  for (const key of ['m1', 'm2', 'gm', 'gm3', 'wpf']) {
    const result = attack({...state, guardHitCounter: 2}, key, 'a', {now: later});
    assert.equal(result.directDamage, key === 'wpf' ? 260 : 130);
    assert.equal(result.state.lastFireAt, later);
    assert.equal(result.state.guardHitCounter, 3);
    assert.equal(tactics.guardInterval(result.state, later, false), 4);
    assert.equal(tactics.guardInterval(result.state, later, true), 3);
    assert.equal(tactics.guardInterval(result.state, later + DAY, true), 2);
  }
});

test('Tordorage multiplie la fréquence critique par 1,5 et ajoute 15 points de Résonance par critique', () => {
  const result = attack(create(5), 'g1', 'a', {rng: () => .14});
  assert.equal(result.directDamage, 200);
  assert.equal(result.state.resonanceQueue[0].amount, 80);
  const blocked = attack({...create(5), isGuardActive: true}, 'g1', 'a', {rng: () => 0});
  assert.equal(blocked.state.resonanceQueue[0].amount, 13);
  assert.ok(raid.isEnraged({...create(5), hp: 2100}));
});

test('Brise-bouclier retire deux crans et ajoute 15 % lors d’un bris', () => {
  const state = create(1), options = {talents: ['shieldBreaker']};
  assert.equal(attack({...state, guardHitCounter: 2}, 'g1', 'a', options).state.guardHitCounter, 1);
  const broken = attack({...state, isGuardActive: true}, 'g1', 'a', options);
  assert.equal(broken.directDamage, 115);
  assert.equal(broken.state.isGuardActive, false);
  assert.ok(broken.state.comboLog[0].tags.includes('guardBroken'));
});

test('Pas de loup utilise une préparation une fois et conserve le FIFO', () => {
  const state = queue(create(), 'ally', 200);
  const options = {talents: ['wolfStride', 'secondWind'], preparations: {wolfStride: 'session-01'}};
  const small = attack(state, 'r1', 'a', {...options, nominal: 3});
  assert.equal(small.resonanceTriggered, 100);
  assert.equal(small.state.players.a.preparations, undefined);
  const wolf = attack({...small.state, isGuardActive: false}, 'r2', 'a', options);
  assert.equal(wolf.resonanceTriggered, 125);
  assert.equal(wolf.state.players.ally.resonanceTriggeredByOthers, 225);
  const repeat = attack(queue({...wolf.state, isGuardActive: false}, 'ally'), 'r2', 'a', options);
  assert.equal(repeat.resonanceTriggered, 100);
});

test('Méditation active donne 3 énergie, Source en transfère 12 et Gardien dure 36 h', () => {
  const base = create();
  const meditation = attack(base, 'ms3', 'a', {damage: 0, effect: 'med', cost: -2, value: 2, talents: ['activeMeditation']});
  assert.equal(meditation.energyCost, -3);
  assert.equal(meditation.state.players.a.spent, -3);
  const gift = attack(base, 's2', 'a', {effect: 'gift', value: 10, targetId: 'b', talents: ['wellspring']});
  assert.equal(gift.state.players.b.received, 12);
  const buffs = {effect: 'team', value: .1, talents: ['guardian', 'amplifiedCry']};
  const cry = attack(base, 'g3', 'a', buffs).state;
  assert.deepEqual(cry.players.a.buffs.map(b => [b.kind, b.until]), [['team', now + 1.5 * DAY], ['resonanceTeam', now + 1.5 * DAY]]);
  assert.equal(attack(base, 'rf', 'a', {...buffs, damage: 0}).state.players.a.buffs[0].until, now + DAY);
});

test('Les six classes avancées héritent d’un choix de chacune de leurs classes de base', () => {
  for (const [hybrid, parents] of Object.entries({gm: 'gm', gs: 'gs', gr: 'gr', mr: 'mr', rs: 'rs', ms: 'ms'})) {
    for (let tier = 0; tier < 5; tier++) {
      assert.deepEqual(talents.choices(hybrid, tier).map(o => o[0]), Array.from(parents, parent => talents.choices(parent, tier)[0][0]));
    }
  }
  assert.deepEqual(talents.choices('ms', 2).map(o => o[0]), ['clearMind', 'wellspring']);
  assert.equal(new Set(['g', 'r', 'm', 's'].flatMap(k => Array.from({length: 5}, (_, i) => talents.choices(k, i))).flat().map(o => o[0])).size, 40);
});

test('Forge +5 retire un cran ou prolonge la Marque, +10 augmente la Résonance sur l’arme seule', () => {
  const state = create(1);
  assert.equal(attack(state, 'wpv', 'a', {forgeLevel: 4}).state.activeElementalMark.expiresAt, now + DAY);
  const forged = attack(state, 'wpv', 'a', {forgeLevel: 5});
  assert.equal(forged.state.activeElementalMark.expiresAt, now + 2 * DAY);
  const tick = attack({...state, guardHitCounter: 2}, 'wpv', 'a', {forgeLevel: 5});
  assert.equal(tick.state.guardHitCounter, 2);
  assert.equal(tick.state.activeElementalMark.expiresAt, now + DAY);
  assert.equal(attack(state, 'wpv', 'a', {forgeLevel: 10}).state.resonanceQueue[0].amount, 50);
  assert.equal(attack(state, 'g1', 'a', {forgeLevel: 10}).state.resonanceQueue[0].amount, 25);
});

test('Compagnons tactiques, Catalyseur, dons de Résonance et critique de Bénédiction', () => {
  const ally = {...create(3), activeElementalMark: mark('feu')};
  const deep = attack(ally, 'g1', 'a', {talents: ['deepBond', 'catalyst', 'legendaryWeapon'], companionElement: 'vent'});
  assert.equal(deep.directDamage, 288);
  assert.equal(deep.state.resonanceQueue[0].amount, 222);
  assert.equal(deep.state.players.a.received, 3);
  const overload = attack({...create(), activeElementalMark: mark('glace')}, 'g1', 'a',
    {talents: ['deepBond'], companionElement: 'foudre'}).state;
  assert.equal(overload.nextHitGuaranteedCrit, false);
  assert.equal(attack(overload, 'g1', 'a', {rng: () => .749}).hits[0].critical, true);
  const noCrit = attack(overload, 'g1', 'a', {rng: () => .75});
  assert.equal(noCrit.hits[0].critical, false);
  assert.equal(noCrit.state.nextHitCritChance, null);
  const wild = attack(create(2), 'g1', 'a', {talents: ['wildBond'], companionElement: 'vent', bossWeakness: 'vent'});
  assert.deepEqual(wild.state.activeElementalMark, mark('vent', 'a'));
  assert.equal(attack({...wild.state, activeElementalMark: null}, 'g1', 'a',
    {talents: ['wildBond'], companionElement: 'vent', bossWeakness: 'vent'}).state.activeElementalMark, null);
  let current = attack(create(3), 'g1', 'd', {talents: ['resonantMonk', 'blessing']}).state;
  for (let i = 0; i < 4; i++) {
    const result = attack(queue({...current, isGuardActive: false}, 'd'), 'g1', 'a', {rng: () => .15});
    assert.equal(result.hits[0].critical, true);
    current = result.state;
  }
  assert.equal(current.players.d.received, 3);
});

test('Journal limité à dix actions et schéma Firestore compatible avec les validations en dépôt', () => {
  let state = create();
  for (let i = 0; i < 12; i++) state = attack(state, 'g1', 'a', {now: now + i}).state;
  assert.equal(state.comboLog.length, 10);
  assert.equal(state.comboLog[0].timestamp, now + 2);
  const src = fs.readFileSync(path.join(__dirname, '../firestore.rules'), 'utf8');
  const tacticsRules = src.slice(src.indexOf('function raidTactics('), src.indexOf('function raidWeek('));
  const betaFields = Object.keys(create()).filter(k => !(k in create(0, 'v10_0_beta')));
  for (const field of betaFields) assert.match(tacticsRules, new RegExp('state\\.' + field));
  assert.match(src, /next\.rulesVersion == 'v10_0_beta'\s*\|\| \(next\.rulesVersion == 'v10_1_beta' && raidTactics\(next, prior\)\)/);
  assert.match(src, /stable = \['week', 'rulesVersion', 'endsAt', 'bossId'\][\s\S]+!changed\.hasAny\(stable\)/);
  assert.match(src, /size > 0 && size <= 10/);
  assert.match(src, /match \/guilds\/\{gid\}[\s\S]+match \/m\/\{uid\}[\s\S]+d\(\)\.ra\.ds\.size\(\) <= 7/);
});

test('v10.0 et v9.233 gardent leurs règles et la version de publication reste indépendante', () => {
  const prior = {...create(0, 'v10_0_beta'), isGuardActive: true};
  const result = attack(prior, 'wpl', 'a', {talents: ['shieldBreaker'], forgeLevel: 10});
  assert.equal(result.state.rulesVersion, 'v10_0_beta');
  assert.equal(result.state.hp, 2900);
  assert.deepEqual(result.state.resonanceQueue, [{playerId: 'a', amount: 25}]);
  assert.equal(result.state.activeElementalMark, undefined);
  assert.equal(raid.usesBeta(week, 'v9_233'), false);
  assert.equal(raid.createRaid(week, 0, end).rulesVersion, 'v10_2_beta');
  assert.equal(version.v, cfg.APP_VERSION);
  assert.equal(version.display, cfg.APP_DISPLAY_VERSION);
  assert.equal(cfg.APP_DISPLAY_VERSION, 'v12.16-beta');
  assert.match(cfg.APP_VERSION, /^\d+\.\d+\.\d+$/);
  const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
  assert.match(html, /\{v, display\} = await r\.json\(\); if \(!v \|\| verCmp\(v, APP_VERSION\) <= 0\)/);
});
