const test = require('node:test');
const assert = require('node:assert/strict');
const Runes = require('../rogue-runes.js');
const MapGen = require('../rogue-map.js');
const Engine = require('../rogue-engine.js');

const rune = (id, plus) => plus ? {id, plus: true} : {id};
const bar = (...ids) => [0, 1, 2, 3].map(i => ids[i] ? (typeof ids[i] === 'string' ? rune(ids[i]) : ids[i]) : null);
const player = (over = {}) => ({...Engine.playerStats({level: 10, endurance: 10, critChance: 0, classKey: 'ms', weapon: 'n'}), baseDmg: 22, ...over});
const run = (over = {}) => ({...Engine.newRun({seed: 7, player: over.player || player(), gold: over.gold || 0, bonuses: over.bonuses}), ...over});
const fight = (over = {}, enemy = 'golem', floor = 1) => Engine.startCombat(run(over), enemy, floor);
const play = (combat, ...types) => types.reduce((acc, type) => {
  const out = Engine.act(acc.state, typeof type === 'string' ? {type} : type);
  assert.equal(out.error, undefined, `action refusée : ${JSON.stringify(type)} (${out.error})`);
  return {state: out.state, events: acc.events.concat(out.events)};
}, {state: combat, events: []});
const hits = events => events.filter(e => e.t === 'hit');
const dmg = (slots, ctx) => Runes.evaluate(slots, {kind: 'damage', action: 'basic', base: 20, ...ctx}).total;

/* ---------- Catalogue ---------- */
test('le Grimoire contient 24 Runes : 16 de départ, 8 verrouillées, aux prix du cahier des charges', () => {
  assert.equal(Runes.CATALOG.length, 24);
  assert.equal(new Set(Runes.CATALOG.map(r => r.id)).size, 24);
  assert.equal(Runes.starters().length, 16);
  const locked = Runes.CATALOG.filter(r => r.locked);
  assert.deepEqual(locked.map(r => r.id).sort(), ['citadelle', 'contre', 'dette', 'faucheuse', 'miroir', 'tempete', 'titan', 'vampire']);
  assert.ok(locked.every(r => r.rarity === 'epic' && r.unlock[0] && r.unlock[1]));
  const prices = Object.fromEntries(Runes.CATALOG.map(r => [r.id, r.price]));
  assert.deepEqual(prices, {echo: 50, surcharge: 55, tempo: 85, metronome: 90, miroir: 130, tempete: 140, rempart: 45, epines: 50, bastion: 95, belier: 90,
    contre: 125, citadelle: 135, lame: 50, plaie: 55, sanguinaire: 90, hemorragie: 95, vampire: 130, faucheuse: 140, lingot: 50, midas: 85, critique: 50,
    familier: 85, dette: 120, titan: 150});
  assert.ok(Runes.CATALOG.every(r => r.name[0] && r.name[1] && r.desc[0] && r.desc[1]));
});

/* ---------- Évaluateur : ordre gauche → droite ---------- */
test('l’ordre compte : une addition placée à gauche d’un multiplicateur vaut plus', () => {
  const ctx = {enemyBleed: 5};
  assert.equal(dmg(bar('plaie', 'sanguinaire'), ctx), (20 + 20) * 1.5);
  assert.equal(dmg(bar('sanguinaire', 'plaie'), ctx), 20 * 1.5 + 20);
  assert.ok(dmg(bar('plaie', 'sanguinaire'), ctx) > dmg(bar('sanguinaire', 'plaie'), ctx));
});

test('les étapes d’animation suivent les Runes qui ont agi, dans l’ordre', () => {
  const res = Runes.evaluate(bar('lingot', 'plaie', 'titan'), {kind: 'damage', action: 'basic', base: 20, gold: 100, enemyBleed: 0});
  assert.deepEqual(res.steps.map(s => [s.slot, s.id, s.op, s.total]), [[0, 'lingot', '+', 30], [2, 'titan', '×', 60]]);
});

test('Miroir copie la Rune à sa droite, se chaîne, et reste inerte en dernière position', () => {
  assert.equal(dmg(bar('titan')), 40);
  assert.equal(dmg(bar('miroir', 'titan')), 80);
  assert.equal(dmg(bar('miroir', 'miroir', 'titan')), 160);
  assert.equal(dmg(bar('titan', null, null, 'miroir')), 40);
  assert.equal(dmg(bar('miroir', null, 'titan')), 40, 'un emplacement vide à droite ne se copie pas');
  assert.deepEqual(Runes.effective(bar('miroir', 'titan')).map(r => [r.id, r.slot, r.mirror]), [['titan', 0, true], ['titan', 1, false]]);
});

test('une Rune « + » a un bonus augmenté de 50 %, et un Miroir « + » copie en version « + »', () => {
  assert.equal(dmg(bar(rune('plaie', true)), {enemyBleed: 1}), 20 + 30);
  assert.equal(dmg(bar(rune('titan', true))), 20 * 2.5);
  assert.equal(dmg(bar(rune('miroir', true), 'titan')), 20 * 2.5 * 2);
  assert.equal(Runes.price(rune('titan', true)), 225);
});

test('une Rune désactivée est inerte et ne peut pas être copiée', () => {
  assert.equal(Runes.evaluate(bar('titan', 'plaie'), {kind: 'damage', action: 'basic', base: 20, enemyBleed: 1}, 0).total, 40);
  assert.equal(Runes.evaluate(bar('miroir', 'titan'), {kind: 'damage', action: 'basic', base: 20}, 1).total, 20);
});

test('chaque Rune de dégâts respecte sa condition', () => {
  assert.equal(dmg(bar('surcharge'), {hitsThisTurn: 3}), 20 + 36);
  assert.equal(dmg(bar('tempo'), {tempo: false}), 20);
  assert.equal(dmg(bar('tempo'), {tempo: true}), 27);
  assert.equal(dmg(bar('tempete'), {retriggers: 4}), 80);
  assert.equal(dmg(bar('belier'), {shield: 70}), 20);
  assert.equal(dmg(bar('belier'), {shield: 70, action: 'weapon'}), 90);
  assert.equal(dmg(bar('citadelle'), {shield: 50}), 20);
  assert.equal(dmg(bar('citadelle'), {shield: 51}), 36);
  assert.equal(dmg(bar('lingot'), {gold: 199}), 20 + 2 * 9);
  assert.equal(dmg(bar('dette'), {rerolled: false}), 20);
  assert.equal(dmg(bar('dette'), {rerolled: true}), 40);
  assert.equal(dmg(bar('contre'), {action: 'riposte'}), 50);
  assert.equal(dmg(bar('contre')), 20);
  const crit = Runes.evaluate(bar('critique'), {kind: 'damage', action: 'basic', base: 20, critChance: .1});
  assert.equal(Math.round(crit.critChance * 100), 25);
  assert.equal(crit.critMult, 2.2);
  assert.equal(Runes.evaluate(bar('rempart', 'titan'), {kind: 'shield', action: 'parry', base: 22}).total, 32, 'seul Rempart touche la Parade');
});

test('un combo de Runes dépasse 1 000 dégâts, et bien plus : aucun plafond', () => {
  const combo = bar('belier', 'sanguinaire', 'citadelle', 'titan');
  const ctx = {kind: 'damage', action: 'weapon', base: 30 * 2.2, shield: 200, enemyBleed: 10};
  const total = Runes.evaluate(combo, ctx).total;
  assert.equal(total, (66 + 200) * 1.5 * 1.8 * 2);
  assert.ok(total > 1000);
  assert.ok(total > Runes.evaluate(bar('titan', 'citadelle', 'sanguinaire', 'belier'), ctx).total, 'le même combo mal rangé fait moins');
  const absurd = Runes.evaluate(bar('miroir', 'miroir', 'miroir', 'titan'), {...ctx, base: 80000}).total;
  assert.equal(absurd, 80000 * 16);
  assert.equal(Runes.fmt(absurd), '1.3M');
});

test('les grands nombres restent lisibles', () => {
  assert.deepEqual([999, 1000, 12400, 123456, 1200000, 5e8, 3.4e9, 2e12].map(Runes.fmt), ['999', '1k', '12.4k', '123k', '1.2M', '500M', '3.4Md', '2T']);
});

/* ---------- Carte ---------- */
test('500 graines donnent 500 cartes valides : 6 étages, 2 à 3 cases, chemins complets, Boss au sommet', () => {
  for (let seed = 1; seed <= 500; seed++) {
    const map = MapGen.generate(seed);
    assert.deepEqual(MapGen.validate(map), [], `graine ${seed}`);
    assert.equal(map.floors.length, 6);
    assert.ok([2, 3].includes(map.floors[0].length) && map.floors[0].every(n => n.type === 'combat'));
    assert.equal(map.floors[5][0].enemy, map.boss);
    assert.ok(MapGen.BOSSES.includes(map.boss));
    const types = map.floors.flat().map(n => n.type);
    assert.ok(types.includes('shop') && types.includes('elite'), `boutique et élite garanties (graine ${seed})`);
    assert.ok(map.floors[4].some(n => n.type === 'camp'), `feu de camp avant le Boss (graine ${seed})`);
    assert.ok(map.floors[1].every(n => ['combat', 'mystery'].includes(n.type)));
  }
});

test('la carte est reproductible, varie d’une graine à l’autre, et des chemins se croisent', () => {
  assert.deepEqual(MapGen.generate(42), MapGen.generate(42));
  assert.notDeepEqual(MapGen.generate(42).floors, MapGen.generate(43).floors);
  let branching = 0;
  for (let seed = 1; seed <= 100; seed++) if (MapGen.generate(seed).floors.flat().some(n => n.next.length > 1)) branching++;
  assert.ok(branching > 90);
  const map = MapGen.generate(5);
  assert.deepEqual(MapGen.choices(map, null).map(n => n.id), map.floors[0].map(n => n.id));
  assert.deepEqual(MapGen.choices(map, map.floors[4][0].id).map(n => n.type), ['boss']);
});

test('Mode Infini : les étages s’ajoutent sans fin et les ennemis montent de 45 % par étage', () => {
  let map = MapGen.generate(9);
  for (let i = 0; i < 9; i++) map = MapGen.extend(map);
  assert.equal(map.floors.length, 15);
  assert.deepEqual(MapGen.validate(map), []);
  assert.deepEqual([9, 12, 15].map(f => map.floors[f - 1][0].type), ['boss', 'boss', 'boss']);
  assert.equal(MapGen.scale(1), 1);
  assert.equal(MapGen.scale(6), 1.75);
  assert.ok(Math.abs(MapGen.scale(7) / MapGen.scale(6) - 1.45) < 1e-9);
  assert.ok(Math.abs(MapGen.scale(12) / MapGen.scale(11) - 1.45) < 1e-9);
  assert.deepEqual(MapGen.extend(MapGen.generate(9)), MapGen.extend(MapGen.generate(9)));
});

/* ---------- Combat : bases ---------- */
test('stats du joueur : PV, dégâts de base lisibles et Parade', () => {
  assert.equal(Engine.playerStats({level: 30, endurance: 20}).maxHp, 100 + 120 + 40);
  assert.equal(Engine.playerStats({}).baseDmg, 20);
  assert.equal(Engine.playerStats({weaponBonus: 5, power: 99}).baseDmg, 35);
  assert.equal(Engine.playerStats({level: 10, endurance: 8}).parry, 26);
});

test('3 PA par tour : Attaque 1 PA, Parade 1 PA, Compétence et Arme 2 PA', () => {
  const start = fight({}, 'loup');
  assert.equal(start.ap, 3);
  assert.equal(start.enemy.hp, 95);
  const a = play(start, 'basic');
  assert.equal(a.state.ap, 2);
  assert.equal(a.state.enemy.hp, 95 - 22);
  const b = play(a.state, 'weapon');
  assert.equal(b.state.ap, 0);
  assert.equal(hits(b.events)[0].dmg, Math.round(22 * 2.6), 'Estoc de l’Épée');
  assert.equal(Engine.act(b.state, {type: 'basic'}).error, 'ap');
  assert.equal(start.enemy.hp, 95, 'l’état de départ n’est jamais modifié');
});

test('l’Attaque d’arme se recharge pendant 2 tours', () => {
  const a = play(fight({}, 'chevalier'), 'weapon', 'endTurn');
  assert.equal(Engine.available(a.state).weapon, false);
  assert.equal(Engine.act(a.state, {type: 'weapon'}).error, 'cooldown');
  const b = play(a.state, 'endTurn');
  assert.equal(Engine.available(b.state).weaponIn, 1);
  const c = play(b.state, 'endTurn');
  assert.equal(Engine.available(c.state).weapon, true);
});

test('l’ennemi annonce son intention et l’exécute ; le Bouclier encaisse avant les PV puis retombe à 0', () => {
  const start = fight({}, 'loup');
  assert.deepEqual([Engine.intentView(start).dmg, Engine.intentView(start).hits], [6, 2]);
  const a = play(start, 'parry', 'endTurn');
  assert.equal(a.state.player.hp, start.player.hp, 'la Parade de 26 absorbe 12');
  assert.equal(a.state.player.shield, 0);
  assert.equal(Engine.intentView(a.state).dmg, 13);
  const b = play(a.state, 'endTurn');
  assert.equal(b.state.player.hp, start.player.hp - 13);
});

test('Parade parfaite : Riposte à 100 % des dégâts de base et +1 PA au tour suivant', () => {
  const a = play(fight({}, 'loup'), 'parry', 'endTurn');
  assert.ok(a.events.some(e => e.t === 'perfectParry'));
  const riposte = hits(a.events).find(h => h.action === 'riposte');
  assert.equal(riposte.dmg, 22);
  assert.equal(a.state.ap, 4);
  assert.equal(a.state.stats.perfectParries, 1);
  const noAttack = play(fight({}, 'golem'), 'parry', 'endTurn');
  assert.ok(!noAttack.events.some(e => e.t === 'perfectParry'), 'pas de Riposte si l’ennemi n’attaque pas');
  const pierced = play(fight({}, 'golem'), 'endTurn', 'parry', 'endTurn');
  assert.ok(pierced.state.player.hp === pierced.state.player.maxHp && pierced.events.some(e => e.t === 'perfectParry'), '26 de Bouclier absorbent 22');
});

test('compétences de classe : Sage rend 1 PA, Guerrier ignore la Garde, Moine frappe 2 fois, Rôdeur marque', () => {
  const sage = play(fight({}, 'chevalier'), 'skill');
  assert.equal(hits(sage.events)[0].dmg, Math.round(22 * 1.6));
  assert.equal(sage.state.ap, 2);
  const guarded = play(fight({player: player({classKey: 'g'})}, 'golem'), 'endTurn');
  assert.equal(guarded.state.enemy.guard, 18);
  const warrior = play(guarded.state, 'skill');
  assert.equal(warrior.state.enemy.hp, 120 - Math.round(22 * 1.8));
  assert.equal(warrior.state.enemy.guard, 18);
  const blocked = play(play(fight({}, 'golem'), 'endTurn').state, 'basic');
  assert.equal(blocked.state.enemy.hp, 120 - 4, 'sans Brise-garde, la Garde absorbe 18 des 22');
  const monk = play(fight({player: player({classKey: 'm'})}, 'chevalier'), 'skill');
  assert.deepEqual(hits(monk.events).map(h => h.dmg), [20, 20]);
  const ranger = play(fight({player: player({classKey: 'r'})}, 'chevalier'), 'skill', 'basic');
  assert.deepEqual(hits(ranger.events).map(h => h.dmg), [Math.round(22 * 1.2), Math.round(22 * 1.25)]);
  assert.equal(Object.keys(Engine.SKILLS).length, 10, 'une compétence pour chacune des 10 classes');
});

test('le familier agit à 3 charges ou tous les 2 tours', () => {
  const withFam = kind => fight({player: player({familiar: kind})}, 'chevalier');
  const fast = play(withFam('damage'), 'basic', 'basic', 'basic', 'endTurn');
  assert.ok(fast.events.some(e => e.t === 'familiar'), '3 Attaques de base le chargent');
  assert.equal(fast.state.enemy.hp, 230 - 66 - Math.round(22 * .6));
  const slow = play(withFam('heal'), 'endTurn');
  assert.ok(!slow.events.some(e => e.t === 'familiar'));
  assert.ok(play(slow.state, 'endTurn').events.some(e => e.t === 'familiar'), 'sinon il agit au 2e tour');
  const breaker = play(withFam('break'), 'endTurn', 'endTurn');
  assert.equal(breaker.state.enemy.guard, 0);
});

/* ---------- Combat : Runes ---------- */
test('Écho rejoue la 1re Attaque de base du tour avec toute la chaîne ; Tempête d’acier grandit à chaque redéclenchement', () => {
  const a = play(fight({runes: bar('echo', 'surcharge')}, 'chevalier'), 'basic', 'basic');
  assert.deepEqual(hits(a.events).map(h => [h.dmg, h.retrigger]), [[22, false], [22 + 12, true], [22 + 24, false]]);
  const storm = play(fight({runes: bar('echo', 'tempete')}, 'chevalier'), 'basic', 'endTurn', 'basic');
  assert.deepEqual(hits(storm.events).map(h => h.dmg), [22, 22 + 15, 22 + 15, 22 + 30]);
  const mirrored = play(fight({runes: bar('miroir', 'echo')}, 'chevalier'), 'basic');
  assert.equal(hits(mirrored.events).length, 3, 'Miroir + Écho : 2 redéclenchements');
});

test('Tempo multiplie le coup suivant du même tour, pas le premier', () => {
  const a = play(fight({runes: bar('tempo')}, 'chevalier'), 'basic', 'basic', 'endTurn', 'basic');
  assert.deepEqual(hits(a.events).map(h => h.dmg), [22, Math.round(22 * 1.35), 22]);
});

test('Métronome : exactement 3 actions donnent +1 PA au tour suivant', () => {
  const three = play(fight({runes: bar('metronome')}, 'chevalier'), 'basic', 'basic', 'basic', 'endTurn');
  assert.equal(three.state.ap, 4);
  const two = play(fight({runes: bar('metronome')}, 'chevalier'), 'basic', 'skill', 'endTurn');
  assert.equal(two.state.ap, 3);
});

test('Forteresse : Rempart, Bastion, Épines, Bouclier-Bélier, Contre-maître et Citadelle', () => {
  const stack = play(fight({runes: bar('rempart', 'bastion')}, 'golem'), 'parry', 'parry', 'endTurn');
  assert.equal(stack.state.player.shield, 72, 'le Bouclier (26 + 10) × 2 reste au tour suivant');
  const thorns = play(fight({runes: bar('epines')}, 'loup'), 'parry', 'endTurn');
  assert.equal(thorns.state.enemy.hp, 95 - 13 - 10 - 22, 'Épines : 50 % de 26 puis de 20, puis la Riposte');
  const ram = play(fight({runes: bar('bastion', 'belier')}, 'chevalier'), 'parry', 'parry', 'parry', 'endTurn', 'weapon');
  assert.equal(hits(ram.events)[0].dmg, Math.round(22 * 2.6) + 78);
  const master = play(fight({runes: bar('contre')}, 'loup'), 'parry', 'parry', 'endTurn');
  assert.equal(hits(master.events)[0].dmg, 55, 'Riposte ×2,5');
  assert.ok(master.events.some(e => e.t === 'perfectParry'));
  const citadel = play(fight({runes: bar('citadelle')}, 'chevalier'), 'parry', 'parry', 'basic');
  assert.equal(hits(citadel.events)[0].dmg, Math.round(22 * 1.8));
});

test('Saignement : il ignore la Garde, baisse de 1 par tour, et Hémorragie le double', () => {
  const a = play(fight({runes: bar('lame')}, 'golem'), 'basic', 'basic', 'endTurn');
  assert.equal(a.state.enemy.bleed, 11);
  assert.equal(a.state.enemy.hp, 120 - 44 - 12);
  const b = play(a.state, 'endTurn');
  assert.equal(b.state.enemy.hp, 120 - 44 - 12 - 11, 'la Garde de 18 ne protège pas du Saignement');
  const axe = play(fight({player: player({weapon: 't'}), runes: bar('hemorragie')}, 'chevalier'), 'weapon');
  assert.equal(axe.state.enemy.bleed, 30);
  const twice = play(fight({player: player({weapon: 't'}), runes: bar('miroir', 'hemorragie')}, 'chevalier'), 'weapon');
  assert.equal(twice.state.enemy.bleed, 60);
});

test('Vampire saigne à chaque attaque et soigne ; Faucheuse fait grandir le Saignement', () => {
  const start = fight({player: player({weapon: 't'}), runes: bar('vampire'), hp: 50}, 'chevalier');
  const a = play(start, 'weapon', 'basic');
  const ticks = a.events.filter(e => e.t === 'bleedTick');
  assert.deepEqual(ticks.map(t => t.dmg), [15]);
  assert.equal(a.state.player.hp, 50 + 2);
  const reaper = play(fight({player: player({weapon: 't'}), runes: bar('faucheuse')}, 'chevalier'), 'weapon', 'endTurn', 'endTurn');
  assert.equal(reaper.state.enemy.bleed, Math.ceil(Math.ceil(15 * 1.25) * 1.25));
});

test('Or : Lingot compte l’Or possédé, Midas paie chaque critique', () => {
  const rich = play(fight({runes: bar('lingot'), gold: 200}, 'chevalier'), 'basic');
  assert.equal(hits(rich.events)[0].dmg, 22 + 20);
  const hammer = play(fight({player: player({weapon: 'f'}), runes: bar('midas')}, 'chevalier'), 'weapon');
  assert.equal(hits(hammer.events)[0].crit, true);
  assert.equal(hammer.state.goldEarned, 15);
  assert.equal(Engine.finishCombat(run({gold: 40}), {...hammer.state, over: 'win'}).gold, 55);
});

test('Lien du Familier donne du Bouclier et ×1,5 sur la prochaine attaque ; Titan coûte 10 % des PV à l’Attaque d’arme', () => {
  const bond = play(fight({player: player({familiar: 'heal'}), runes: bar('familier', 'bastion')}, 'chevalier'), 'endTurn', 'endTurn', 'basic', 'basic');
  assert.deepEqual(hits(bond.events).map(h => h.dmg), [33, 22]);
  const titan = play(fight({runes: bar('titan')}, 'chevalier'), 'weapon');
  assert.equal(titan.state.player.hp, titan.state.player.maxHp - Math.floor(titan.state.player.maxHp * .1));
  assert.equal(hits(titan.events)[0].dmg, Math.round(22 * 2.6 * 2));
});

test('réordonner les Runes est gratuit, possible en plein combat, et change le résultat', () => {
  const start = fight({runes: bar('titan', 'lingot'), gold: 100}, 'chevalier');
  const swapped = play(start, {type: 'reorder', order: [1, 0, 2, 3]});
  assert.equal(swapped.state.ap, 3);
  assert.deepEqual(swapped.state.runes.map(r => r && r.id), ['lingot', 'titan', null, null]);
  assert.equal(hits(play(start, 'basic').events)[0].dmg, 22 * 2 + 10);
  assert.equal(hits(play(swapped.state, 'basic').events)[0].dmg, (22 + 10) * 2);
  assert.equal(Engine.act(start, {type: 'reorder', order: [0, 0, 1, 2]}).error, 'order');
});

/* ---------- Ennemis ---------- */
test('mécaniques spéciales : épines de la Sentinelle, vol de vie du Spectre, rage du Seigneur Givre-Fer', () => {
  const sentinel = play(fight({}, 'sentinelle'), 'endTurn', 'basic');
  assert.equal(sentinel.state.player.hp, sentinel.state.player.maxHp - 6 - 4, 'frapper sa Garde renvoie 4');
  const specter = play(play(fight({}, 'spectre'), 'basic').state, 'endTurn');
  assert.equal(specter.state.enemy.hp, 100 - 22 + 11);
  const guardedSpecter = play(fight({}, 'spectre'), 'basic', 'parry', 'endTurn');
  assert.equal(guardedSpecter.state.enemy.hp, 100 - 22 - 22, 'avec du Bouclier il ne se soigne pas (et la Riposte le touche)');
  const boss = fight({}, 'givrefer', 6);
  assert.equal(Engine.intentView(boss).enraged, false);
  const hurt = {...boss, enemy: {...boss.enemy, hp: Math.floor(boss.enemy.maxHp / 2)}};
  assert.equal(Engine.intentView(hurt).dmg, Math.round(Math.round(16 * 1.75) * 1.5));
});

test('le Dévoreur désactive la Rune la plus à gauche pendant 1 tour, tous les 3 tours', () => {
  const a = play(fight({runes: bar('titan', 'lingot'), gold: 100}, 'devoreur', 1), 'endTurn', 'endTurn');
  assert.equal(Engine.intentView(a.state).devour, true);
  const b = play(a.state, 'endTurn');
  assert.equal(b.state.runes[0].off, true);
  assert.equal(hits(play(b.state, 'basic').events)[0].dmg, 22 + 10, 'Titan est éteint, Lingot agit encore');
  const moved = play(b.state, {type: 'reorder', order: [1, 0, 2, 3]}, 'basic');
  assert.equal(hits(moved.events)[0].dmg, 22 + 10, 'déplacer la Rune éteinte ne la rallume pas');
  const c = play(b.state, 'endTurn');
  assert.ok(!c.state.runes[0].off, 'elle revient au tour suivant');
});

test('le Colosse garde son armure d’un tour à l’autre ; l’Hydre frappe 2 fois ; l’Alchimiste affaiblit', () => {
  const colossus = play(fight({}, 'colosse'), 'endTurn', 'endTurn', 'endTurn');
  assert.equal(colossus.state.enemy.guard, 30);
  assert.equal(Engine.intentView(fight({}, 'hydre')).hits, 2);
  const weak = play(fight({}, 'alchimiste'), 'endTurn', 'basic');
  assert.equal(hits(weak.events)[0].dmg, Math.round(22 * .75));
});

/* ---------- Bonus de séance du jour ---------- */
test('bonus de séance : critique garanti au 1er coup (record), +1 PA au tour 1 (cardio), 50 % de Garde ignorée (séance lourde)', () => {
  const pr = play(fight({bonuses: {pr: true}}, 'chevalier'), 'basic', 'basic');
  assert.deepEqual(hits(pr.events).map(h => [h.dmg, h.crit]), [[44, true], [22, false]]);
  const cardio = fight({bonuses: {cardio: true}}, 'loup');
  assert.equal(cardio.ap, 4);
  assert.equal(play(cardio, 'endTurn').state.ap, 3);
  const heavy = play(play(fight({bonuses: {heavy: true}}, 'golem'), 'endTurn').state, 'basic');
  assert.equal(heavy.state.enemy.hp, 120 - (22 - 9));
});

/* ---------- Run, sauvegarde, déblocages ---------- */
test('déterminisme : même graine et mêmes actions donnent exactement le même état, et l’état survit à une sauvegarde JSON', () => {
  const script = ['basic', 'skill', 'endTurn', 'parry', 'weapon', 'endTurn', 'basic', 'basic', 'basic', 'endTurn'];
  const one = play(fight({player: player({critChance: .5}), runes: bar('critique', 'midas', 'echo', 'lame')}, 'chevalier', 8), ...script);
  const two = play(fight({player: player({critChance: .5}), runes: bar('critique', 'midas', 'echo', 'lame')}, 'chevalier', 8), ...script);
  assert.ok(hits(one.events).some(h => h.crit) && hits(one.events).some(h => !h.crit), 'le hasard joue vraiment');
  assert.deepEqual(one.state, two.state);
  assert.deepEqual(one.events, two.events);
  const saved = JSON.parse(JSON.stringify(play(fight({runes: bar('echo')}, 'chevalier'), 'basic', 'endTurn').state));
  assert.deepEqual(play(saved, 'basic', 'endTurn').state, play(play(fight({runes: bar('echo')}, 'chevalier'), 'basic', 'endTurn').state, 'basic', 'endTurn').state);
  assert.deepEqual(JSON.parse(JSON.stringify(run())), run());
});

test('victoire : +30 % des PV max ; défaite : seule la run s’arrête', () => {
  const base = run({hp: 40});
  const won = Engine.finishCombat(base, {...Engine.startCombat(base, 'loup'), over: 'win'});
  assert.equal(won.hp, 40 + Math.round(base.player.maxHp * .3));
  assert.equal(won.over, null);
  assert.equal(won.stats.wins, 1);
  let state = Engine.startCombat(run({hp: 5}), 'golem');
  state = play(state, 'endTurn', 'endTurn').state;
  assert.equal(state.over, 'lose');
  assert.equal(Engine.act(state, {type: 'basic'}).error, 'over');
  const lost = Engine.finishCombat(run({hp: 5, gold: 90}), state);
  assert.equal(lost.over, 'lose');
  assert.equal(lost.gold, 90, 'la défaite ne touche à rien d’autre que la run');
  assert.deepEqual(Object.keys(lost).sort(), Object.keys(run()).sort(), 'une run ne contient aucune donnée de musculation');
});

test('les 7 déblocages de combat se déclenchent sur leurs conditions', () => {
  const r0 = run();
  const stats = over => ({...Engine.startCombat(r0, 'givrefer'), over: 'win', stats: {maxHit: 0, maxBleed: 0, maxActionsTurn: 0, maxAttacksTurn: 0, perfectParries: 0, bleedDmg: 0, otherDmg: 10, endShield: 0, ...over}});
  assert.deepEqual(Engine.unlocksFrom(r0, stats({})), []);
  assert.deepEqual(Engine.unlocksFrom(r0, stats({maxActionsTurn: 4})), ['miroir']);
  assert.deepEqual(Engine.unlocksFrom(r0, stats({maxAttacksTurn: 5})), ['tempete']);
  assert.deepEqual(Engine.unlocksFrom(r0, stats({endShield: 60})), ['contre']);
  assert.deepEqual(Engine.unlocksFrom({...r0, stats: {...r0.stats, perfectParries: 2}}, stats({perfectParries: 1})), ['citadelle']);
  assert.deepEqual(Engine.unlocksFrom(r0, stats({maxBleed: 60})), ['vampire']);
  assert.deepEqual(Engine.unlocksFrom(r0, stats({bleedDmg: 400, otherDmg: 0})), ['faucheuse']);
  assert.deepEqual(Engine.unlocksFrom(r0, stats({maxHit: 1000})), ['titan']);
  const four = play(fight({}, 'loup', 6), 'parry', 'endTurn', 'basic', 'basic', 'basic', 'basic');
  assert.equal(four.state.stats.maxActionsTurn, 4, 'le PA d’une Parade parfaite permet 4 actions dans le tour');
  assert.ok(Engine.unlocksFrom(r0, four.state).includes('miroir'));
});

test('un vrai combat produit un coup de plus de 1 000 dégâts et débloque Titan', () => {
  let state = fight({player: player({weapon: 't', baseDmg: 30}), runes: bar('bastion', 'belier', 'titan', 'citadelle')}, 'colosse', 7);
  const turn = ['parry', 'parry', 'parry', 'endTurn'];
  state = play(state, ...turn, ...turn, ...turn, ...turn, ...turn, ...turn, 'weapon').state;
  assert.ok(state.stats.maxHit >= 1000, `plus gros coup : ${state.stats.maxHit}`);
  assert.ok(Engine.unlocksFrom(run(), state).includes('titan'));
});

test('récompenses : Combat 35–55 Or et 3 Runes au choix, Élite 75–100 Or et une Rune rare ou épique, Boss 150 Or', () => {
  for (let seed = 1; seed <= 60; seed++) {
    const base = {...run(), rng: seed, runes: bar('echo')};
    const combat = Engine.rollReward(base, 'combat').reward;
    assert.ok(combat.gold >= 35 && combat.gold <= 55 && combat.alt === 25);
    assert.equal(new Set(combat.offer).size, 3);
    assert.ok(combat.offer.every(id => !Runes.get(id).locked && id !== 'echo'), 'jamais une Rune verrouillée ni déjà équipée');
    const elite = Engine.rollReward(base, 'elite').reward;
    assert.ok(elite.gold >= 75 && elite.gold <= 100 && Runes.get(elite.rune).rarity === 'rare', 'sans Rune épique débloquée, la Rune garantie est rare');
    assert.equal(Engine.rollReward(base, 'boss').reward.gold, 150);
  }
  const all = Runes.CATALOG.map(r => r.id);
  const rarities = new Set();
  for (let seed = 1; seed <= 60; seed++) rarities.add(Runes.get(Engine.rollReward({...run(), rng: seed}, 'elite', all).reward.rune).rarity);
  assert.deepEqual([...rarities].sort(), ['epic', 'rare']);
  assert.deepEqual(Engine.rollReward({...run(), rng: 3}, 'combat'), Engine.rollReward({...run(), rng: 3}, 'combat'));
});

test('une Rune gagnée va dans le premier emplacement libre ; barre pleine : refus', () => {
  const one = Engine.addRune(run(), 'echo');
  assert.deepEqual(one.runes.map(r => r && r.id), ['echo', null, null, null]);
  assert.equal(Engine.addRune({...run(), runes: bar('echo', 'lame', 'plaie', 'tempo')}, 'midas'), null);
});

/* ---------- Équilibrage de base ---------- */
const bot = (state, limit = 60) => {
  for (let i = 0; i < limit && !state.over; i++) {
    const can = Engine.available(state);
    state = Engine.act(state, {type: can.weapon ? 'weapon' : can.basic ? 'basic' : 'endTurn'}).state;
  }
  return state;
};
test('un joueur de niveau 1 sans Rune bat chaque monstre normal de l’étage 1 en frappant bêtement', () => {
  const novice = Engine.playerStats({level: 1});
  for (const enemy of MapGen.MOBS) {
    const end = bot(Engine.startCombat(Engine.newRun({seed: 3, player: novice}), enemy, 1));
    assert.equal(end.over, 'win', enemy);
    assert.ok(end.player.hp >= novice.maxHp * .4, `${enemy} : il reste ${end.player.hp} PV`);
  }
});

test('sans Rune ni Parade, les Élites font mal et le Boss de l’étage 6 gagne : il faut un build', () => {
  const novice = Engine.playerStats({level: 1}), veteran = Engine.playerStats({level: 30, endurance: 20, weaponBonus: .2, power: 20});
  for (const enemy of MapGen.BOSSES) assert.equal(bot(Engine.startCombat(Engine.newRun({seed: 3, player: novice}), enemy, 6)).over, 'lose', enemy);
  for (const enemy of MapGen.ELITES) assert.equal(bot(Engine.startCombat(Engine.newRun({seed: 3, player: veteran}), enemy, 3)).over, 'win', enemy);
});

/* ---------- Robustesse ---------- */
test('2 000 combats joués au hasard : jamais de plantage, de NaN ni de PV négatifs', () => {
  const ids = Runes.CATALOG.map(r => r.id), enemies = Object.keys(Engine.ENEMIES), classes = Object.keys(Engine.SKILLS), weapons = Object.keys(Engine.WEAPONS);
  const types = ['basic', 'basic', 'parry', 'skill', 'weapon', 'endTurn', 'reorder'];
  for (let seed = 1; seed <= 2000; seed++) {
    const r = MapGen.rng(seed);
    const stats = Engine.playerStats({level: r.int(1, 80), endurance: r.int(0, 40), power: r.int(0, 40), weaponBonus: r.next() * .3, critChance: r.next() * .4,
      classKey: r.pick(classes), weapon: r.pick(weapons), familiar: r.pick([null, 'damage', 'heal', 'break'])});
    const base = Engine.newRun({seed, player: stats, gold: r.int(0, 900), bonuses: {pr: r.next() < .3, cardio: r.next() < .3, heavy: r.next() < .3}});
    base.runes = [0, 1, 2, 3].map(() => r.next() < .8 ? {id: r.pick(ids), ...(r.next() < .3 ? {plus: true} : {})} : null);
    base.rerolled = r.next() < .5;
    let state = Engine.startCombat(base, r.pick(enemies), r.int(1, 12));
    for (let i = 0; i < 120 && !state.over; i++) {
      const type = r.pick(types);
      const out = Engine.act(state, type === 'reorder' ? {type, order: [[1, 0, 2, 3], [3, 2, 1, 0], [0, 2, 1, 3]][r.int(0, 2)]} : {type});
      state = out.state;
    }
    const text = JSON.stringify(state);
    assert.ok(!/NaN|Infinity/.test(text), `graine ${seed}`);
    assert.deepEqual(JSON.parse(text), state, `graine ${seed}`);
    assert.ok(Number.isFinite(state.player.hp) && state.player.hp >= 0 && state.enemy.hp >= 0 && state.player.shield >= 0 && state.enemy.guard >= 0, `graine ${seed}`);
    assert.ok(state.ap >= 0 && Number.isInteger(state.enemy.bleed) && state.enemy.bleed >= 0, `graine ${seed}`);
    if (state.over) assert.doesNotThrow(() => Engine.finishCombat(base, state));
  }
});

/* ---------- Images ---------- */
test('chaque image annoncée par l’interface existe en WebP dans assets/dungeon, et rien ne traîne en trop', () => {
  const fs = require('node:fs'), path = require('node:path');
  const ui = fs.readFileSync(path.join(__dirname, '..', 'rogue-ui.js'), 'utf8');
  const listed = [...ui.match(/const ART = new Set\(\[(.*?)\]\)/s)[1].matchAll(/'([^']+)'/g)].map(m => m[1]).sort();
  const files = fs.readdirSync(path.join(__dirname, '..', 'assets', 'dungeon')).sort();
  assert.deepEqual(files, listed.map(n => n + '.webp'));
  const expected = [...Runes.CATALOG.map(r => 'rune_' + r.id), ...Object.entries(Engine.ENEMIES).map(([id, e]) => (e.tier === 'mob' ? 'mob_' : e.tier + '_') + id), 'arena_dungeon_bg'].sort();
  assert.deepEqual(listed, expected, 'les 24 Runes, les 11 ennemis et le fond d’arène');
  const weight = files.reduce((sum, f) => sum + fs.statSync(path.join(__dirname, '..', 'assets', 'dungeon', f)).size, 0);
  assert.ok(weight < 1.2e6, `poids total des images du Donjon : ${Math.round(weight / 1024)} Ko`);
});
