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
    musKeys: (n, L) => L.p, recOf: (k, rc) => rc.f[k] || 0, exTired: (n, L, rc, lim) => L.p.filter(k => (rc.f[k] || 0) >= lim),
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
  assert.match(rest, /Forme du jour.*Récupération en cours/);
  assert.doesNotMatch(rest, /faible|demain|rcchip/);
  scope.cycleOn = () => true;
  scope.cycSeq = () => [{r: routines[0]}, {r: routines[1]}];
  assert.equal(call.formeData().r.id, 'pull');
});

test('12.134.0 : plus de maximum par potion, la place du Coffre décide ; potion de coffre en attente si le Coffre est plein', () => {
  const S = {inv: {scroll: 4, echo: 3}, pots: {luck: 7}};
  let room = false; const taken = [];
  const Gear = {fits: () => room, take: o => { taken.push(o.key); if (room) { o.add(); return true; } return false; }, fullTxt: () => 'plein'};
  const {call} = load(['invAdd', 'potAdd', 'shopPotionFull', 'grantChestPotion'], {
    S, Gear, POT: {luck: {n: ['Fiole', 'Vial']}, big: {}, garde: {}},
    INV: {scroll: {n: ['Parchemin', 'Scroll']}, oil: {}, echo: {}}, SHOP_P: {scroll: 80, luck: 60, oil: 50},
    invN: key => S.inv[key] || 0, potN: key => S.pots[key] || 0, pots: () => S.pots, potName: () => 'Fiole', potSvg: () => '', invImg: () => '', save: () => {}, T: (a) => a,
    goldAdd: () => true
  }, ['potionMax', 'potFits']);
  assert.equal(call.shopPotionFull({id: 'scroll', k: 'mo'}), true, 'Coffre plein : achat bloqué');
  assert.equal(call.shopPotionFull({id: 'pack3', k: 'mo'}), true);
  room = true;
  assert.equal(call.shopPotionFull({id: 'luck', pot: 'luck', k: 'pot'}), false, 'de la place : achat permis');
  for (let i = 0; i < 20; i++) assert.equal(call.potAdd('luck'), true, 'plus de maximum par sorte');
  assert.equal(S.pots.luck, 27);
  for (let i = 0; i < 10; i++) assert.equal(call.invAdd('echo'), true);
  room = false; const chest = {id: 'set'};
  call.grantChestPotion(chest, 'scroll');
  assert.equal(chest.potionWait.scroll, 1, 'potion en attente');
  assert.equal(S.inv.scroll, 4);
  room = true; call.grantChestPotion(chest, 'luck');
  assert.equal(S.pots.luck, 28); assert.deepEqual(taken, ['p:scroll', 'p:luck']);
});

test('Les entrées de la cloche routent vers l’objet précis et gardent trente lignes', () => {
  let nextId = 0;
  const S = {appMessages: [{id: 'text', type: 'toast', imp: 1, view: 'settings', t: '2026-12-04'}]};
  const {call} = load(['NOTIFS', 'notifChallengeId', 'notifByText', 'vilTo', 'wallTo', 'notifDestination', 'ntfClean', 'notifEntries', 'notifTrim', 'notifAdd', 'notifUnread'], {
    S, notifSid: n => n.s, RW_KINDS: ['fx'], NTF_LINKS: [[/record/, {view: 'st-rec'}]], VIEWS: {settings: true}, uid: () => 'id-' + ++nextId,
    saveLocal() {}, bellUpd() {}
  }, ['NOTIF_MAX', 'NTF_KEEP', 'NTF_NOISE', 'ntfShown']);
  for (const [n, view, target, id] of [
    [{type: 'req'}, 'friends', 'requests'], [{type: 'acc'}, 'friends', 'requests'],
    [{type: 'gg', key: 'ggt:c42'}, 'friends', 'challenge', 'c42'],
    [{type: 'cha', chid: 'c43'}, 'friends', 'challenge', 'c43'],
    [{type: 'react', s: 'sess'}, 'history', 'workout', 'sess'],
    [{type: 'raidCombo'}, 'graid', 'combo'], [{type: 'raidEvent'}, 'graid'],
    [{type: 'reward', key: 'raid-tiers:2026-12-07'}, 'graid'],
    [{type: 'moon'}, 'guild'], [{type: 'league'}, 'ranks'], [{type: 'reward', key: 'rw:fx:ice'}, 'trophies'],
    [{type: 'toast', view: 'settings', txt: 'Nouveau record! 225×6'}, 'st-rec']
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
    isCardio: e => e.name === 'Vélo', sessVol: () => 500}, ['CH_XPWK', 'chStretch', 'chPts', 'chDurations']);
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
  assert.match(rules, /d\(\)\.from == request\.auth\.uid\s+&& d\(\)\.keys\(\)\.hasOnly\(\['from','type','name','t','id','k','e','gid','gn','rn','h','n','ref'\]\)/); /* 12.252.0 : liste fermée */
  assert.match(rules, /str\(d\(\)\.type, 10\) && optStr\('name', 60\)/);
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
  assert.match(APP_DISPLAY_VERSION, /^v?\d+\.\d+/); /* le numéro lui-même est écrit par scripts/publier.js */
  /* 12.166.0 : la page porte sa version (meta rl-page) : sinon une page en cache plus vieille que les scripts n'est pas vue */
  assert.equal(require('fs').readFileSync(require('path').join(__dirname, '..', 'index.html'), 'utf8').match(/<meta name="rl-page" content="([^"]+)">/)[1], APP_VERSION);
  assert.equal(CURRENT_RAID_RULES_VERSION, 'v10_2_beta');
  assert.ok(vm.runInContext("verCmp('10.3.0', '10.2.0') > 0 && verCmp('10.5.0', '10.4.0') > 0", scope));
});

test('L’Œuf prend 25 % de l’Or de séance et rend la moitié au quatrième entraînement', () => {
  const S = {egg: {wk: '2026-11-30', t0: Date.now(), n: 0, x: 0}, xpb: [], gold: 100};
  const {scope, call} = load(['eggFinish', 'eggReturn', 'eggTick', 'giveXp', 'goldAdd', 'xpHas', 'xpOldKeys'], {
    xpOldSet: null, xpOldN: -1, /* 12.128.0 : giveXp passe par xpHas */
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

  /* 12.128.0 : l'ancien raid est retiré, un Œuf ne peut plus être levé par une victoire de raid */
});

test('12.149.1 : chaque partie de l’épaule est lue à part (côté, avant, arrière)', () => {
  const {call} = load(['deltHeads'], {norm: x => String(x).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')});
  const D = (n, en, p = ['delts'], s = []) => [...call.deltHeads(n, {name: en, p, s})].join('+');
  assert.equal(D('Élévation Latérale (Haltère)', 'Dumbbell Lateral Raise'), 'side');
  assert.equal(D('Oiseau (Machine)', 'Lever Seated Reverse Fly'), 'rear');
  assert.equal(D('Mon oiseau', 'Dumbbell Rear Lateral Raise'), 'rear');
  assert.equal(D('Élévation Frontale (Haltère)', 'Dumbbell Front Raise'), 'front');
  assert.equal(D('Développé Épaules (Machine)', 'Lever Shoulder Press'), 'front+side');
  assert.equal(D('Tirage Menton', 'Barbell Upright Row'), 'side');
  assert.equal(D('Tirage Vertical (Poulie)', 'Cable Bar Lateral Pulldown', ['lats'], ['delts']), 'rear');
  assert.equal(D('Développé Incliné (Barre)', 'Barbell Incline Bench Press', ['pectorals'], ['delts']), 'front');
  assert.equal(D('Extension triceps', 'Cable High Pulley Overhead Tricep Extension', ['triceps'], ['delts']), 'front');
  assert.equal(D('Shrug (Haltère)', 'Dumbbell Shrug', ['traps'], ['delts']), '');
});

test('12.252.0 : plus aucune boîte du téléphone pour écrire un nom ou une valeur (askText)', () => {
  const fs = require('node:fs'), root = join(__dirname, '..');
  for (const f of fs.readdirSync(root).filter(x => /\.(js|html)$/.test(x) && !/^(runelift|sw)\./.test(x) || x === 'index.html')) {
    const t = fs.readFileSync(join(root, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    assert.equal((t.match(/(^|[^.\w])prompt\(T\(|window\.prompt\(/g) || []).length, 0, f + ' : utiliser askText() au lieu de prompt()');
  }
  assert.match(source, /function askText\(msg, def, o = \{\}\) \{/);
  assert.ok((source.match(/askText\(T\(/g) || []).length >= 10, 'les dix saisies passent par askText');
});

test('Accord : « 3 séance(s) » s’affiche « 3 séances », « 1 séance(s) » « 1 séance » (12.286.0)', () => {
  const src = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'index.html'), 'utf8'), i = src.indexOf('const plurS = ');
  const plurS = new Function(src.slice(i, src.indexOf('const T = ', i)) + '; return plurS;')();
  assert.equal(plurS('3 séance(s), 1 jour(s)', false), '3 séances, 1 jour'); assert.equal(plurS('1 aliment(s) importé(s)', false), '1 aliment importé');
  assert.equal(plurS('0 food(s)', true), '0 foods'); assert.equal(plurS('1,5 portion(s)', false), '1,5 portion'); assert.equal(plurS('Push (s)', false), 'Push (s)');
});
