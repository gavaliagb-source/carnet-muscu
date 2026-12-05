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
  assert.deepEqual(d.economie, {orDepart: 0, orGagne: 140, orVentes: 0, orEvenements: 0, orDepense: 70, orRestant: 70, achats: 2, relances: 1, epurations: 1, ventes: 1, evenementsPayants: 1});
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

test('journal 10.5.46 : chemin, acquisitions datées, Or des ventes et des événements, Bouclier max', () => {
  const log = Log.fresh();
  Log.spend(log, 'depart', 40); Log.spend(log, 'vente', 35); Log.spend(log, 'gainEvenement', 60); Log.spend(log, 'achat', 50);
  Log.visit(log, 1, 'combat'); Log.visit(log, 2, 'shop');
  Log.sync(log, 0, ['oeil'], []);
  assert.deepEqual(log.gets, [], 'le premier relevé ne compte pas comme une acquisition');
  Log.sync(log, 2, ['oeil', 'lame'], ['calice']);
  Log.sync(log, 2, ['oeil', 'lame'], ['calice']);
  Log.sync(log, 5, ['lame', 'lame'], ['calice']);
  assert.deepEqual(log.gets, [{etage: 2, type: 'rune', id: 'lame'}, {etage: 2, type: 'relique', id: 'calice'}, {etage: 5, type: 'rune', id: 'lame'}]);
  Log.note(log, [{t: 'hurt', loss: 3}], 100, 40); Log.note(log, [], 97, 25);
  const row = Log.fight(log, {floor: 1, id: 'golem', name: 'Golem', type: 'combat', turns: 2, hp: 97, maxHp: 100, goldBefore: 75, result: 'victoire'});
  assert.deepEqual([row.bouclierMax, row.orAvant], [40, 75]);
  const d = Log.build({version: 'x', biome: 'forge', reason: 'quit', floor: 5, top: 12, goldTotal: 100, gold: 185}, log);
  const e = d.economie;
  assert.equal(e.orDepart + e.orGagne + e.orVentes + e.orEvenements - e.orDepense, e.orRestant, 'les comptes tombent juste');
  assert.deepEqual(d.chemin, [{etage: 1, salle: 'combat'}, {etage: 2, salle: 'shop'}]);
  assert.equal(d.acquisitions.length, 3);
  assert.match(Log.text(d), /Chemin : 1:combat > 2:shop/);
  assert.match(Log.text(d), /Et\.2 relique calice/);
  /* un journal de la 10.5.45, sans ces champs, est complété sans rien perdre */
  const old = {log: {eco: {depense: 5, achats: 1, relances: 0, epurations: 0, ventes: 0, evenements: 0}, fights: [{etage: 1}], cur: null}};
  const fixed = Log.ensure(old);
  assert.deepEqual([fixed.fights.length, fixed.path, fixed.gets, fixed.eco.ventesOr, fixed.eco.depense], [1, [], [], 0, 5]);
});

test('journal v11 : combinaisons réalisées par combat, total de la run, niveaux et dés du build final', () => {
  const log = Log.fresh();
  Log.fight(log, {floor: 1, id: 'golem', name: 'Golem', type: 'combat', turns: 3, hp: 90, maxHp: 100, result: 'victoire', combos: {paire: 2, brelan: 1}});
  Log.fight(log, {floor: 2, id: 'loup', name: 'Loup', type: 'combat', turns: 2, hp: 80, maxHp: 100, result: 'victoire', combos: {brelan: 1, carre: 1}});
  Log.fight(log, {floor: 3, id: 'loup', name: 'Loup', type: 'combat', turns: 1, hp: 80, maxHp: 100, result: 'victoire', combos: {}});
  assert.deepEqual(log.fights.map(f => f.combinaisons), [{paire: 2, brelan: 1}, {brelan: 1, carre: 1}, undefined]);
  const dice = Array.from({length: 5}, () => ['epee', 'epee', 'bouclier', 'bouclier', 'surcharge', 'or']); dice[2][5] = 'joker';
  const d = Log.build({version: '11.0.0', biome: 'forge', deck: 'aventurier', reason: 'quit', floor: 3, top: 12, combos: {brelan: 2, full: 1}, dice}, log);
  assert.deepEqual(d.combinaisons, {paire: 2, brelan: 2, carre: 1});
  assert.deepEqual(d.buildFinal.niveauxCombinaisons, {paire: 1, double: 1, brelan: 3, full: 2, carre: 1});
  assert.equal(d.buildFinal.des.length, 5);
  assert.equal(d.buildFinal.des[2][5], 'joker');
  const txt = Log.text(d);
  assert.match(txt, /paire 2, brelan 1/);
  assert.match(txt, /Combinaisons \(niveaux\) : .*brelan 3/);
  assert.match(txt, /Des : .*joker/);
  assert.deepEqual(JSON.parse(JSON.stringify(d)), d);
});
