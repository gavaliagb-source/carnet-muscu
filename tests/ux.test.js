const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {test} = require('node:test');
const vm = require('node:vm');
const {join} = require('node:path');

const source = readFileSync(join(__dirname, '..', 'index.html'), 'utf8');
const rules = readFileSync(join(__dirname, '..', 'firestore.rules'), 'utf8');
const raidFamiliars = require('../raid-familiars');

function load(names, globals = {}, declarations = []) {
  const lines = source.split('\n');
  const functions = names.map(name => {
    const start = lines.findIndex(line => line.startsWith(`function ${name}(`));
    assert.ok(start >= 0, name);
    const end = lines[start].trimEnd().endsWith('}') ? start : lines.indexOf('}', start + 1);
    return lines.slice(start, end + 1).join('\n');
  });
  const statements = declarations.map(name => {
    const line = source.split('\n').find(line => line.startsWith(`const ${name} =`));
    assert.ok(line, name);
    return line;
  });
  const scope = vm.createContext({Date, Math, ...globals});
  return {scope, call: vm.runInContext([...functions, ...statements, `({${names.join(',')}})`].join('\n'), scope)};
}

test('Une séance terminée cible seulement la séance planifiée du lendemain', () => {
  const routines = [{id: 'push', name: 'Push B', exercises: [{name: 'push'}]},
    {id: 'pull', name: 'Pull B', exercises: [{name: 'pull'}]}];
  const S = {history: [{date: new Date().toISOString(), routineId: 'push', routineName: 'Push B'}]};
  const {scope, call} = load(['formeData', 'formeCard', 'rtTired'], {
    S, T: fr => fr, dayIdx: () => 1, schedR: i => routines[i - 1],
    cycleOn: () => false, dkey: date => new Date(date).toISOString().slice(0, 10),
    recScore: () => null, recovery: () => ({f: {push: .9, pull: .7}}), libEntry: name => ({p: [name]}),
    HC: () => false, esc: x => x, musN: x => x, musTN: x => x, norm: x => x.toLowerCase(), CHEV: '›'
  });
  assert.equal(call.formeData().done, true);
  assert.match(call.formeCard(), /Pour Pull B demain/);
  assert.doesNotMatch(call.formeCard(), /Encore fatigués pour Push B/);
  scope.schedR = i => i === 1 ? routines[0] : null;
  const rest = call.formeCard();
  assert.match(rest, /Séance du jour terminée · récupération en cours/);
  assert.doesNotMatch(rest, /faible|demain|rcchip/);
  scope.cycleOn = () => true;
  scope.cycSeq = () => [{r: routines[0]}, {r: routines[1]}];
  assert.equal(call.formeData().r.id, 'pull');
});

test('Les dix plafonds préservent le surplus existant et le coffre verse la moitié du prix', () => {
  const S = {inv: {scroll: 4, echo: 3}, pots: {luck: 7}};
  const credits = new Map();
  const {call} = load(['invAdd', 'potAdd', 'shopPotionFull', 'grantChestPotion'], {
    S, POT_MAX: 5, POT: {luck: {}, big: {}, garde: {}},
    INV: {scroll: {}, oil: {}, echo: {}}, SHOP_P: {scroll: 80, luck: 60, oil: 50},
    invN: key => S.inv[key] || 0, potN: key => S.pots[key] || 0, pots: () => S.pots,
    goldAdd: (key, amount) => {
      if (credits.has(key)) return false;
      credits.set(key, amount);
      return true;
    }
  }, ['potionMax']);
  assert.equal(call.shopPotionFull({id: 'scroll', k: 'mo'}), true);
  assert.equal(call.shopPotionFull({id: 'pack3', k: 'mo'}), true);
  assert.equal(call.shopPotionFull({id: 'luck', pot: 'luck', k: 'pot'}), true);
  const chest = {id: 'set'};
  call.grantChestPotion(chest, 'scroll');
  call.grantChestPotion(chest, 'scroll');
  call.grantChestPotion(chest, 'luck');
  assert.equal(credits.size, 2);
  assert.equal(chest.potionGold.scroll, 40);
  assert.equal(chest.potionGold.luck, 30);
  assert.equal(S.inv.scroll, 4);
  assert.equal(S.pots.luck, 7);
  for (const key of ['scroll', 'echo', 'sleeper', 'oil', 'breach', 'horn', 'incense', 'luck', 'big', 'garde']) {
    const limited = ['scroll', 'echo', 'sleeper'].includes(key) ? 3 : 5;
    delete S.inv[key];
    for (let i = 0; i < limited; i++) assert.equal(call.invAdd(key), true);
    assert.equal(call.invAdd(key), false, key);
  }
  for (const id of Object.keys(raidFamiliars.items).filter(id => raidFamiliars.items[id].recipe)) {
    assert.equal(raidFamiliars.craft(id, 7, {[id]: 5}, 5), null);
    assert.equal(raidFamiliars.craft(id, 7, {[id]: 4}, 5).vials, 5);
  }
});

test('Les entrées de la cloche routent vers l’objet précis et gardent trente lignes', () => {
  let nextId = 0;
  const S = {appMessages: [{id: 'text', type: 'toast', imp: 1, view: 'settings', t: '2026-12-04'}]};
  const {call} = load(['NOTIFS', 'notifChallengeId', 'notifDestination', 'ntfClean', 'notifEntries', 'notifTrim', 'notifAdd', 'notifUnread'], {
    S, notifSid: n => n.s, VIEWS: {settings: true}, uid: () => 'id-' + ++nextId,
    saveLocal() {}, bellUpd() {}
  }, ['NOTIF_MAX', 'NTF_KEEP', 'NTF_NOISE', 'ntfShown']);
  for (const [n, view, target, id] of [
    [{type: 'req'}, 'friends', 'requests'], [{type: 'acc'}, 'friends', 'requests'],
    [{type: 'gg', key: 'ggt:c42'}, 'friends', 'challenge', 'c42'],
    [{type: 'cha', chid: 'c43'}, 'friends', 'challenge', 'c43'],
    [{type: 'react', s: 'sess'}, 'history', 'workout', 'sess'],
    [{type: 'raidCombo'}, 'graid', 'combo'], [{type: 'raidEvent'}, 'graid'],
    [{type: 'reward', key: 'raid-tiers:2026-12-07'}, 'garmory', 'chests'],
    [{type: 'moon'}, 'garmory', 'chests'], [{type: 'league'}, 'gleague'],
    [{type: 'toast', view: 'settings'}, 'settings']
  ]) {
    const destination = call.notifDestination(n);
    assert.equal(destination.view, view);
    assert.equal(destination.target, target);
    assert.equal(destination.id, id);
  }
  for (let i = 1; i <= 31; i++) call.notifAdd({key: 'old:' + i, t: new Date(Date.UTC(2026, 10, i)).toISOString()});
  call.notifAdd({type: 'react', s: 'sess', key: 'one', c: 'a', t: '2026-12-02', e: '❤️'});
  call.notifAdd({type: 'react', s: 'sess', key: 'two', c: 'b', t: '2026-12-03', e: '🔥'});
  assert.equal(call.notifEntries().length, 30);
  assert.equal(call.notifUnread(), 30);
  assert.equal(call.notifEntries()[1].actors.length, 2);
  assert.equal(call.notifAdd({key: 'old:1'}), false);
});

test('Le journal existant permet d’attribuer uniquement les réactions sur sa Marque', () => {
  const {call} = load(['raidNoticeDelta']);
  const id = 'me';
  const state = {revision: 5, tier: 2, players: {me: {resonanceTriggeredByOthers: 170}},
    comboLog: [
      {playerId: 'ally', tags: ['ignition:200']},
      {playerId: 'other', tags: ['mark:feu']},
      {playerId: 'ally', tags: ['ignition:200', 'mark:vent']}
    ]};
  const delta = call.raidNoticeDelta({revision: 2, resonance: 100, markOwner: id}, state, id);
  assert.equal(delta.resonance, 70);
  assert.equal(delta.reactions.length, 1);
  assert.equal(delta.reactions[0].revision, 3);
  assert.equal(delta.reactions[0].actor, 'ally');
  assert.equal(call.raidNoticeDelta(delta.next, state, id).reactions.length, 0);
});

test('Les nouvelles métriques incluent le cardio et les étirements, les anciens défis restent calculables', () => {
  const a = '2026-12-01T10:00:00Z', b = '2026-12-05T10:00:00Z';
  const S = {
    history: [{date: '2026-12-02', exercises: [
      {name: 'Pompes', sets: [{r: 10}]}, {name: 'Squat', sets: [{r: 5, w: 100}]},
      {name: 'Vélo', sets: [{r: 15, u: 'c'}]}
    ]}],
    stretchLog: [{date: '2026-12-03', sec: 420}]
  };
  const {call} = load(['chMine'], {S, U: () => 'kg', work: sets => sets, norm: x => x.toLowerCase(),
    isCardio: e => e.name === 'Vélo', sessVol: () => 500}, ['CH_XP', 'chStretch', 'chPts', 'chDurations']);
  const score = (k, v = 3) => call.chMine({k, from: a, until: b, v});
  assert.equal(score('duel'), 9);
  assert.equal(score('mins'), 22);
  assert.equal(score('sess'), 2);
  assert.equal(score('vol'), 500);
  assert.equal(score('reps'), 15);
  assert.equal(score('sess', 2), 1);
  assert.equal(score('push', 2), 10);
  assert.equal(score('squat', 2), 100);
});

test('Gage accompli respecte les règles inbox déployées et ne peut pas écraser son auteur', () => {
  const {call} = load(['inboxPayload']);
  const date = new Date('2026-12-02T10:00:00Z');
  const payload = call.inboxPayload('authenticated-user', '🏋️'.repeat(42),
    {type: 'gage', id: 'challenge-id', from: 'someone-else', name: 'evil', ref: 1, arbitrary: true}, date);
  assert.match(rules, /d\(\)\.from == request\.auth\.uid && d\(\)\.keys\(\)\.size\(\) <= 16/);
  assert.match(rules, /str\(d\(\)\.type, 10\).*str\(d\(\)\.name, 60\)/);
  assert.equal(payload.from, 'authenticated-user');
  assert.equal(payload.type, 'gage');
  assert.ok(payload.type.length <= 10);
  assert.ok(payload.name.length <= 60);
  assert.ok(Object.keys(payload).length <= 16);
  assert.deepEqual(Object.keys(payload).sort(), ['from', 'id', 'name', 't', 'type']);
  assert.equal(payload.id, 'challenge-id');
  assert.throws(() => call.inboxPayload('me', '', {type: 'not-allowed'}), /Unknown inbox message/);
});

test('La révision de mise à jour est indépendante du numéro affiché et des règles du raid', () => {
  const {APP_VERSION, APP_DISPLAY_VERSION, CURRENT_RAID_RULES_VERSION} = require('../runelift-config');
  const release = require('../version.json');
  const {scope} = load([], {}, ['verCmp']);
  assert.equal(release.v, APP_VERSION);
  assert.equal(release.display, APP_DISPLAY_VERSION);
  assert.equal(APP_DISPLAY_VERSION, 'v12.14-beta');
  assert.equal(CURRENT_RAID_RULES_VERSION, 'v10_2_beta');
  assert.ok(vm.runInContext("verCmp('10.3.0', '10.2.0') > 0 && verCmp('10.5.0', '10.4.0') > 0", scope));
});

test('L’Œuf prend 25 % de l’Or de séance et rend la moitié au quatrième entraînement', () => {
  const S = {egg: {wk: '2026-11-30', t0: Date.now(), n: 0, x: 0}, xpb: [], gold: 100};
  const {scope, call} = load(['eggFinish', 'eggReturn', 'eggTick', 'giveXp', 'goldAdd'], {
    S, T: fr => fr, gFmt: String, GAME: () => true, goldN: () => S.gold, prCounts: () => new Map(),
    work: sets => sets, save: () => {}, setTimeout: () => {}, parGrant: () => {}, notifAdd: () => {},
    eggOn: () => !S.egg.done, FRS: () => ({list: []}),
    EGG_PCT: .3, EGG_GOLD_PCT: .25, EGG_N: 4, EGG_DAYS: 28, EGG_BACK: .5,
    eggResources: (xp, gold) => `${xp} XP et ${gold} Or`
  });
  vm.runInContext(source.match(/const eggGoldTotal = [\s\S]+?, 0\);/)[0], scope);
  const workout = id => ({id, date: new Date().toISOString(), exercises: [{sets: [{}, {}, {}]}]});
  for (const [id, gross, taken] of [['a', 15, 4], ['b', 20, 5], ['c', 0, 0], ['d', 30, 8]]) {
    const h = workout(id), result = call.eggFinish(h, gross);
    assert.equal(result.xp, 35);
    assert.equal(result.gold, taken);
    assert.equal(call.eggFinish(h, gross), null);
    if (gross) call.goldAdd('w' + id, gross - taken);
  }
  assert.equal(S.egg.done, 'ok');
  assert.equal(S.egg.n, 4);
  assert.equal(S.xpb.find(entry => entry.k === 'eggb').xp, 70);
  assert.equal(S.gk['egg-return:2026-11-30'], 9);
  assert.equal(S.gold, 100 + 11 + 15 + 22 + 9);
  call.eggReturn(S.egg, .5);
  assert.equal(S.gold, 157);

  S.egg = {wk: '2026-12-07', t0: Date.now() - 28 * 864e5, n: 1, x: 35};
  S.xpb.push({k: 'egg', id: 'expired', eggWeek: S.egg.wk, goldAbsorbed: 4});
  call.eggTick();
  assert.equal(S.egg.done, 'lost');
  assert.equal(S.gold, 157);

  S.egg = {wk: '2026-12-14', t0: Date.now(), n: 2, x: 70};
  S.guild = {};
  scope.raidState = () => ({done: true});
  scope.toast = () => {};
  S.xpb.push({k: 'egg', id: 'cleared', eggWeek: S.egg.wk, goldAbsorbed: 5});
  call.eggTick();
  assert.equal(S.egg.done, 'lift');
  assert.equal(S.gk['egg-return:2026-12-14'], 5);
  assert.equal(S.xpb.find(entry => entry.k === 'eggb' && entry.id === S.egg.wk).xp, 70);
});
