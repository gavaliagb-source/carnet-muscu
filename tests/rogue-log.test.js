const test = require('node:test');
const assert = require('node:assert/strict');
const Engine = require('../rogue-engine.js');
const Log = require('../rogue-log.js');

const player = () => ({...Engine.playerStats({level: 10, endurance: 10, critChance: 0, classKey: 'ms', weapon: 'n'}), baseDmg: 22, parry: 26});

test('journal : un combat réel donne une ligne compacte avec PV, tours et dégâts subis', () => {
  const run = Engine.newRun({seed: 11, player: player(), gold: 0});
  const log = Log.ensure(run);
  let c = Engine.startCombat(run, 'golem', 1, {flat: true});
  const hp0 = c.player.hp;
  let lost = 0, guard = 0;
  while (!c.over && guard++ < 200) {
    const out = Engine.act(c, {type: c.ap > 0 ? 'basic' : 'endTurn'});
    const next = out.error ? Engine.act(c, {type: 'endTurn'}) : out;
    Log.note(log, next.events, c.player.hp);
    for (const e of next.events) if (e.t === 'hurt') lost += e.loss || 0;
    c = next.state;
  }
  assert.ok(c.over);
  const row = Log.fight(log, {floor: 1, id: 'golem', name: 'Golem', type: 'combat', turns: c.turn, hp: c.player.hp, maxHp: c.player.maxHp, maxHit: c.stats.maxHit, result: c.over === 'win' ? 'victoire' : 'defaite'});
  assert.equal(row.pvAvant, hp0);
  assert.equal(row.degatsSubis, lost);
  assert.equal(row.tours, c.turn);
  assert.ok(row.plusGrosCoup > 0);
  assert.equal(log.cur, null);
  assert.equal(log.fights.length, 1);
});

test('journal : les effets notables sont comptés par nom', () => {
  const log = Log.fresh();
  Log.note(log, [{t: 'petrify'}, {t: 'distort'}, {t: 'hurt', loss: 12}, {t: 'hit'}], 80);
  Log.note(log, [{t: 'petrify'}, {t: 'hurt', loss: 5}], 68);
  const row = Log.fight(log, {floor: 12, id: 'medusa', name: 'Méduse', type: 'boss', turns: 4, hp: 63, maxHp: 100, result: 'victoire'});
  assert.deepEqual(row.effets, {petrifications: 2, melangesBarre: 1});
  assert.equal(row.pvAvant, 80);
  assert.equal(row.degatsSubis, 17);
});

test('journal : économie, résultat et build final dans le document exporté', () => {
  const log = Log.fresh();
  Log.spend(log, 'achat', 30); Log.spend(log, 'achat', 12); Log.spend(log, 'relance', 8); Log.spend(log, 'epuration', 0); Log.spend(log, 'vente', -15); Log.spend(log, 'evenement', 20);
  Log.fight(log, {floor: 1, id: 'golem', name: 'Golem', type: 'combat', turns: 3, hp: 90, maxHp: 100, result: 'victoire'});
  const meta = {version: '10.5.45', seed: 'RL-1234', biome: 'forge', palier: 3, deck: 'chasseur', deckRunes: ['oeil'], reason: 'lose', boss: false, floor: 4, top: 12, goldTotal: 140, gold: 70,
    runes: [{id: 'oeil', name: 'Œil de Faucon', plus: true, ed: 'or', n: 3}, null], relics: ['calice'], mastery: {basic: 2}};
  const d = Log.build(meta, log);
  assert.deepEqual(d.economie, {orGagne: 140, orDepense: 70, orRestant: 70, achats: 2, relances: 1, epurations: 1, ventes: 1, evenementsPayants: 1});
  assert.equal(d.resultat.type, 'defaite');
  assert.equal(d.resultat.etageAtteint, 4);
  assert.equal(d.resultat.combatsGagnes, 1);
  assert.deepEqual(d.deckDepart, {id: 'chasseur', runes: ['oeil']});
  assert.deepEqual(d.buildFinal.runes, [{id: 'oeil', nom: 'Œil de Faucon', plus: true, edition: 'or', compteur: 3}]);
  assert.deepEqual(d.buildFinal.reliques, ['calice']);
  assert.equal(Log.build({...meta, reason: 'cash', boss: true}, log).resultat.type, 'victoire');
  assert.equal(Log.build({...meta, reason: 'quit'}, log).resultat.type, 'abandon');
  assert.equal(Log.build({...meta, reason: 'running'}, log).resultat.type, 'en cours');
  const json = JSON.stringify(d);
  assert.deepEqual(JSON.parse(json), d);
  const txt = Log.text(d);
  assert.match(txt, /Seed RL-1234/);
  assert.match(txt, /Golem \[combat\] victoire/);
  assert.match(txt, /Œil de Faucon\+ \[or\] \(3\)/);
  assert.equal(Log.fileName(d, 'json'), 'runelift-run-RL-1234-forge-p3.json');
});

test('journal : reste léger (plafond de combats, vieux journaux réparés)', () => {
  const log = Log.fresh();
  for (let k = 0; k < Log.MAX_FIGHTS + 20; k++) Log.fight(log, {floor: k, id: 'golem', name: 'Golem', type: 'combat', turns: 2, hp: 50, maxHp: 100, result: 'victoire'});
  assert.equal(log.fights.length, Log.MAX_FIGHTS);
  assert.ok(JSON.stringify(log).length < 20000);
  const old = {log: {fights: 'x'}};
  assert.deepEqual(Log.ensure(old).fights, []);
  assert.equal(Log.build({version: 'x', biome: 'catacombes', reason: 'quit', floor: 0, top: 12}, undefined).combats.length, 0);
});
