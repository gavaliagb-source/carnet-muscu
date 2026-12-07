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

/* v12.14 : journal d'équilibrage */
function playOut(run, log, enemy, opts = {}) {
  let c = Engine.startCombat(run, enemy, 1, {flat: true, ...opts});
  let guard = 0;
  const seen = {dealt: 0, lost: 0};
  while (!c.over && guard++ < 400) {
    const out = Engine.act(c, {type: c.ap > 0 ? 'basic' : 'endTurn'});
    const next = out.error ? Engine.act(c, {type: 'endTurn'}) : out;
    Log.note(log, next.events, c.player.hp, next.state.player.shield || 0);
    for (const e of next.events) { if (e.t === 'hit' || e.t === 'poisonTick' || e.t === 'bleedTick') seen.dealt += e.dmg || 0; if (e.t === 'hurt') seen.lost += e.loss || 0; }
    c = next.state;
  }
  const row = Log.fight(log, {floor: 1, id: enemy, name: enemy, type: 'combat', turns: c.turn, hp: c.player.hp, maxHp: c.player.maxHp, maxHit: c.stats.maxHit, enemyMaxHp: c.enemy.maxHp, enemyHp: c.enemy.hp,
    result: c.over === 'win' ? 'victoire' : 'defaite', curses: [c.curse, c.curse2], affix: c.affix || null, bar: c.runes.map(x => x ? x.id : '-')});
  return {row, seen, c};
}

test('journal v2 : les dégâts attribués aux Runes et à la base retombent sur le total infligé', () => {
  const run = Engine.newRun({seed: 21, player: player(), gold: 0});
  run.runes = Engine.fitRunes(run, [{id: 'lame'}, {id: 'titan'}, null, null, null]) || run.runes;
  const log = Log.ensure(run), {row, seen} = playOut(run, log, 'golem');
  assert.equal(row.degatsInfliges, Math.round(seen.dealt));
  const parts = Object.values(row.parSource).reduce((a, b) => a + b, 0);
  assert.ok(Math.abs(parts - row.degatsInfliges) <= Object.keys(row.parSource).length);
  const hits = Object.entries(row.parSource).filter(([k]) => k !== 'poison' && k !== 'saignement').reduce((a, [, n]) => a + n, 0);
  const given = (row.degatsDeBase || 0) + Object.values(row.runes || {}).reduce((a, r) => a + (r.degats || 0), 0);
  assert.ok(Math.abs(given - hits) <= 2 + Object.keys(row.runes || {}).length, `attribué ${given} pour ${hits} de coups`);
  assert.deepEqual(row.barre.slice(0, 2), ['lame', 'titan']);
  assert.equal(row.degatsSubis, seen.lost);
});

test('journal v2 : Malédiction, Affixe et PV payés figurent sur la ligne du combat', () => {
  const run = Engine.newRun({seed: 22, player: player(), gold: 0});
  const log = Log.ensure(run);
  Log.note(log, [{t: 'force', cost: 7}, {t: 'titan', cost: 5}, {t: 'curse', id: 'taxe', cost: 4}, {t: 'hurt', source: 'thorns', loss: 3, absorbed: 2}, {t: 'turn'}, {t: 'hurt', source: 'attack', loss: 9}], 100, 0);
  const row = Log.fight(log, {floor: 3, id: 'x', name: 'X', type: 'elite', turns: 2, hp: 0, maxHp: 100, result: 'defaite', enemyMaxHp: 200, enemyHp: 50, curses: ['taxe', null], affix: 'epineux'});
  assert.deepEqual(row.maledictions, ['taxe']);
  assert.equal(row.affixe, 'epineux');
  assert.deepEqual(row.pvPayes, {relanceForcee: 7, titan: 5, taxe: 4});
  assert.deepEqual(row.subisParSource, {thorns: 3, attack: 9});
  assert.equal(row.pireTour, 19);
  assert.deepEqual(row.coupFatal, {source: 'attack', degats: 9});
  assert.equal(row.pvEnnemiRestant, 50);
  const doc = Log.build({version: 'x', reason: 'lose', floor: 3, top: 15, runes: [], biome: 'catacombes'}, log);
  assert.equal(doc.format, 2);
  assert.equal(doc.resultat.mort.ennemi, 'x');
  assert.deepEqual(doc.resultat.mort.coupFatal, {source: 'attack', degats: 9});
  assert.match(Log.text(doc), /Mort : x \[elite\]/);
});

test('journal v2 : boutiques, taux de prise et choix', () => {
  const log = Log.fresh();
  Log.shopOpen(log, 2, 'boutique', {items: [{id: 'lame', price: 40}, {id: 'titan', price: 60, ed: 'or'}], relic: {id: 'jeton', price: 90}, potions: [{id: 'soin'}]}, 120);
  Log.shopBuy(log, {type: 'rune', id: 'lame', prix: 40});
  Log.shopSee(log, {items: [{id: 'lame', price: 40}, {id: 'midas', price: 55, et: true}]});
  Log.shopEnd(log, 75);
  Log.pick(log, {etage: 3, type: 'recompense', offre: ['titan', 'oeil'], choix: 'or'});
  Log.pick(log, {etage: 4, type: 'recompense', offre: ['titan', 'oeil'], choix: 'oeil'});
  const doc = Log.build({version: 'x', reason: 'running', floor: 4, top: 15, runes: [{id: 'lame'}, null, {id: 'oeil', et: true}], biome: 'catacombes', fmats: [['acier', null]], arcana: ['reflet']}, log);
  assert.deepEqual(doc.offres.lame, {vue: 2, prise: 1});
  assert.deepEqual(doc.offres.titan, {vue: 3, prise: 0});
  assert.deepEqual(doc.offres.oeil, {vue: 2, prise: 1});
  assert.equal(doc.boutiques[0].orSortie, 75);
  assert.equal(doc.boutiques[0].relances, 1);
  assert.deepEqual(doc.buildFinal.barre, ['lame', null, 'oeil']);
  assert.equal(doc.buildFinal.runes[1].eternelle, true);
  assert.deepEqual(doc.buildFinal.facesMateriaux, [['acier', null]]);
  assert.match(Log.text(doc), /BOUTIQUES[\s\S]*CHOIX/);
});

test('journal v2 : au-delà du plafond, les lignes tournent mais le bilan compte tout et le dernier combat reste', () => {
  const log = Log.fresh();
  for (let k = 0; k < Log.MAX_FIGHTS + 25; k++) { Log.note(log, [{t: 'hit', action: 'basic', dmg: 10, base: 5, steps: [{id: 'lame', op: '+', value: 5, total: 10}]}], 50, 0); Log.fight(log, {floor: k + 1, id: 'm' + k, name: 'M', type: 'combat', turns: 1, hp: 50, maxHp: 50, result: 'victoire', bar: ['lame', 'titan+[or]!', '-']}); }
  assert.equal(log.fights.length, Log.MAX_FIGHTS);
  assert.equal(log.fights[log.fights.length - 1].id, 'm' + (Log.MAX_FIGHTS + 24));
  assert.equal(log.fights[0].id, 'm0');
  const doc = Log.build({version: 'x', reason: 'running', floor: 1, top: 15, runes: [], biome: 'catacombes'}, log);
  assert.equal(doc.bilan.combats, Log.MAX_FIGHTS + 25);
  assert.equal(doc.resultat.combatsNonDetailles, 25);
  const lame = doc.runes.find(r => r.id === 'lame'), titan = doc.runes.find(r => r.id === 'titan');
  assert.equal(lame.degats, 5 * (Log.MAX_FIGHTS + 25));
  assert.equal(lame.part, 50);
  assert.equal(titan.combatsPortee, Log.MAX_FIGHTS + 25);
  assert.equal(titan.combatsActive, 0);
  assert.ok(JSON.stringify(log).length < 60000);
});

test('journal v2 : une sauvegarde d’avant la v12.14 reste lisible', () => {
  const run = {log: {eco: {depense: 0, achats: 0, relances: 0, epurations: 0, ventes: 0, evenements: 0}, fights: [{etage: 1, ennemi: 'A', id: 'a', type: 'combat', tours: 2, pvAvant: 10, pvApres: 5, pvMax: 10, degatsSubis: 5, plusGrosCoup: 3, issue: 'victoire'}], cur: {hp0: 9, pris: 1, fx: {}}}};
  const log = Log.ensure(run);
  Log.note(log, [{t: 'hurt', loss: 2}], 9, 0);
  Log.fight(log, {floor: 2, id: 'b', name: 'B', type: 'combat', turns: 1, hp: 6, maxHp: 10, result: 'victoire'});
  const doc = Log.build({version: 'x', reason: 'running', floor: 2, top: 15, runes: [], biome: 'catacombes'}, log);
  assert.equal(doc.combats.length, 2);
  assert.equal(doc.combats[1].degatsSubis, 3);
  assert.ok(Log.text(doc).length > 50);
});
