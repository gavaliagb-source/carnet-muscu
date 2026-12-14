const test = require('node:test');
const assert = require('node:assert/strict');
const Runes = require('../rogue-runes.js');
const MapGen = require('../rogue-map.js');
const Engine = require('../rogue-engine.js');

const rune = (id, plus) => plus ? {id, plus: true} : {id};
const bar = (...ids) => [0, 1, 2, 3].map(i => ids[i] ? (typeof ids[i] === 'string' ? rune(ids[i]) : ids[i]) : null);
const player = (over = {}) => ({...Engine.playerStats({level: 10, endurance: 10, critChance: 0, classKey: 'ms', weapon: 'n'}), baseDmg: 22, parry: 26, ...over});
const run = (over = {}) => ({...Engine.newRun({seed: 7, player: over.player || player(), gold: over.gold || 0, bonuses: over.bonuses}), ...over});
/* Les tests de règles utilisent des ennemis « à plat » (sans mise à l'échelle du joueur) : leurs chiffres ne bougent pas quand on règle l'équilibrage */
const fight = (over = {}, enemy = 'golem', floor = 1) => Engine.startCombat(run(over), enemy, floor, {flat: true});
const play = (combat, ...types) => types.reduce((acc, type) => {
  const out = Engine.act(acc.state, typeof type === 'string' ? {type} : type);
  assert.equal(out.error, undefined, `action refusée : ${JSON.stringify(type)} (${out.error})`);
  return {state: out.state, events: acc.events.concat(out.events)};
}, {state: combat, events: []});
const hits = events => events.filter(e => e.t === 'hit');
/* Une main neutre (5 faces Or) : la volée ne frappe pas et ne pare pas, elle passe juste le tour */
const idle = c => ({...c, hand: ['or', 'or', 'or', 'or', 'or'].map(f => ({f, lock: false}))});
const dmg = (slots, ctx) => Runes.evaluate(slots, {kind: 'damage', action: 'basic', base: 20, ...ctx}).total;

/* ---------- Catalogue ---------- */
test('le Grimoire contient 103 Runes (96 en v12.15 + 7 Runes du sac en 12.78.0) : 79 de départ, 18 verrouillées, 5 Légendaires, Cavendish à part, aux prix du cahier des charges', () => {
  assert.equal(Runes.CATALOG.length, 103);
  assert.equal(new Set(Runes.CATALOG.map(r => r.id)).size, 103);
  assert.deepEqual(Runes.CATALOG.filter(r => r.arch === 'sac').map(r => r.id), ['ascete', 'arsenal', 'panoplie', 'mosaique', 'legion', 'meute', 'renouveau'], '12.78.0 : les Runes du sac, en fin de catalogue');
  assert.deepEqual(Runes.CATALOG.filter(r => r.token).map(r => r.id), ['cavendish']);
  assert.deepEqual(Runes.CATALOG.filter(r => r.rarity === 'legendary').map(r => r.id), ['souverain', 'ames', 'sablier_eternel', 'architecte', 'briseur']);
  assert.ok(Runes.CATALOG.filter(r => r.rarity === 'legendary').every(r => !r.locked && !Runes.starters().includes(r.id) && r.arch === 'legend'), 'les Légendaires ne sont ni de départ ni à débloquer');
  assert.equal(Runes.starters().length, 79);
  const locked = Runes.CATALOG.filter(r => r.locked);
  assert.deepEqual(locked.map(r => r.id).sort(), ['ampli', 'ardent', 'cambrioleur', 'catalyseur', 'citadelle', 'contre', 'couronne', 'destin', 'dette', 'faucheuse', 'forgeron', 'horloge', 'phenix', 'resonance', 'souvenir', 'tempete', 'titan', 'vampire']);
  const tally = k => Runes.CATALOG.slice(24, 48).filter(r => r.rarity === k).length;
  assert.deepEqual([tally('common'), tally('rare'), tally('epic')], [7, 11, 6], 'Pack 2 : 7 communes (Armure Vivante depuis la v12.15.1), 11 rares, 6 épiques');
  assert.ok(locked.every(r => r.rarity === 'epic' && r.unlock[0] && r.unlock[1]));
  const prices = Object.fromEntries(Runes.CATALOG.slice(0, 24).map(r => [r.id, r.price]));
  assert.deepEqual(prices, {echo: 50, surcharge: 55, tempo: 85, metronome: 90, miroir: 95, tempete: 140, rempart: 45, epines: 50, bastion: 95, belier: 90,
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
  assert.deepEqual(res.steps.map(s => [s.slot, s.id, s.op, s.total]), [[0, 'lingot', '+', 45], [2, 'titan', '×', 90]], 'v12.15.1 : Lingot +5 par tranche de 20 Or');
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
  assert.equal(dmg(bar('tempete'), {retriggers: 4}), 120);
  assert.equal(dmg(bar('belier'), {shield: 70}), 20);
  assert.equal(dmg(bar('belier'), {shield: 70, action: 'weapon'}), 90);
  /* v12.12 : seuil de Bouclier à 20 (50 avant), ×2 (×1,8 avant) */
  assert.equal(dmg(bar('citadelle'), {shield: 36}), 20);
  assert.equal(dmg(bar('citadelle'), {shield: 37}), 40); /* 12.72.0 : seuil 36 */
  assert.equal(dmg(bar('lingot'), {gold: 199}), 20 + 5 * 9);
  assert.equal(dmg(bar('dette'), {rerolled: true}), 20, 'v12.5 : Dette d’Or ne vaut rien sans relance de Boutique comptée');
  assert.equal(dmg(bar({id: 'dette', n: 4})), 20 * 1.6, '4 relances de Boutique : ×1,6');
  assert.equal(dmg(bar('contre'), {action: 'riposte'}), 50);
  assert.equal(dmg(bar('contre')), 20);
  const crit = Runes.evaluate(bar('critique'), {kind: 'damage', action: 'basic', base: 20, critChance: .1});
  assert.equal(Math.round(crit.critChance * 100), 25);
  assert.equal(crit.critMult, 2.2);
  assert.equal(Runes.evaluate(bar('rempart', 'titan'), {kind: 'shield', action: 'parry', base: 22}).total, 38, 'seul Rempart touche la Parade (+16 en v12.5)');
});

test('un combo de Runes dépasse 1 000 dégâts, et bien plus : aucun plafond', () => {
  const combo = bar('belier', 'sanguinaire', 'citadelle', 'titan');
  const ctx = {kind: 'damage', action: 'weapon', base: 30 * 2.2, shield: 200, enemyBleed: 10};
  const total = Runes.evaluate(combo, ctx).total;
  assert.equal(total, (66 + 200) * 1.5 * 2 * 2);
  assert.ok(total > 1000);
  assert.ok(total > Runes.evaluate(bar('titan', 'citadelle', 'sanguinaire', 'belier'), ctx).total, 'le même combo mal rangé fait moins');
  const absurd = Runes.evaluate(bar('miroir', 'miroir', 'miroir', 'titan'), {...ctx, base: 80000}).total;
  assert.equal(absurd, 80000 * 16);
  assert.equal(Runes.fmt(absurd), '1.3M');
});

test('les grands nombres restent lisibles', () => {
  assert.deepEqual([999, 1000, 12400, 123456, 1200000, 5e8, 3.4e9, 2e12].map(Runes.fmt), ['999', '1k', '12.4k', '123k', '1.2M', '500M', '3.4B', '2T']);
  /* v12.5 : l'Abîme peut casser les maths, la notation scientifique prend le relais */
  assert.deepEqual([1.5e15, 7.89e18, Infinity].map(Runes.fmt), ['1.5e15', '7.89e18', '∞']);
});

/* ---------- Carte ---------- */
test('500 graines donnent 500 cartes valides : 12 étages, Gardien à l’étage 6, Boss au sommet, chemins complets', () => {
  for (let seed = 1; seed <= 500; seed++) {
    const map = MapGen.generate(seed);
    assert.deepEqual(MapGen.validate(map), [], `graine ${seed}`);
    assert.equal(map.floors.length, 12);
    assert.deepEqual([map.floors[5].length, map.floors[5][0].type, MapGen.ELITES.includes(map.floors[5][0].enemy)], [1, 'guardian', true], 'le Gardien est seul à l’étage 6');
    assert.ok([2, 3].includes(map.floors[0].length) && map.floors[0].every(n => n.type === 'combat'));
    assert.equal(map.floors[11][0].enemy, map.boss);
    assert.ok(MapGen.BOSSES.includes(map.boss));
    const half = (a, b) => map.floors.slice(a - 1, b).flat().map(n => n.type);
    assert.ok(half(1, 5).includes('elite'), `une Élite avant le Gardien (graine ${seed})`);
    assert.equal(map.floors.flat().some(n => n.type === 'shop'), false, `v12.3 : plus de salle Boutique sur la carte (graine ${seed})`);
    assert.ok(half(7, 11).includes('elite'), `une Élite après le Gardien (graine ${seed})`);
    assert.ok(map.floors[4].some(n => n.type === 'camp') && map.floors[10].some(n => n.type === 'camp'), `feu de camp avant le Gardien et avant le Boss (graine ${seed})`);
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
  assert.deepEqual(MapGen.choices(map, map.floors[4][0].id).map(n => n.type), ['guardian']);
  assert.deepEqual(MapGen.choices(map, map.floors[10][0].id).map(n => n.type), ['boss']);
});

test('Mode Infini (v12.5, courbe v12.10) : les étages s’ajoutent sans fin et les PV des ennemis croissent de plus en plus vite', () => {
  let map = MapGen.generate(9);
  for (let i = 0; i < 9; i++) map = MapGen.extend(map);
  assert.equal(map.floors.length, 21);
  assert.deepEqual(MapGen.validate(map), []);
  assert.deepEqual([12, 15, 18, 21].map(f => map.floors[f - 1][0].type), ['boss', 'boss', 'boss', 'boss']);
  assert.ok(map.floors[12].length >= 2 && map.floors[13].length >= 2);
  assert.equal(MapGen.scale(1), 1);
  assert.equal(MapGen.scale(6), 1.45);
  assert.equal(MapGen.scale(12), 1.99);
  assert.ok(Math.abs(MapGen.scale(13) / MapGen.scale(12) - 1.5) < 1e-9);
  assert.ok(Math.abs(MapGen.scale(18) / MapGen.scale(17) - 1.8) < 1e-9);
  assert.ok(Math.abs(MapGen.scaleDmg(15) / MapGen.scaleDmg(12) - 1.12) < 1e-9, 'les coups, eux, ne montent que de 12 % par cycle');
  /* un Boss de l'Abîme a des PV à croissance exponentielle, et l'affichage reste lisible */
  const hero = Engine.playerStats({level: 30, endurance: 20, weaponBonus: .2, power: 20});
  const deep = f => Engine.startCombat(Engine.newRun({seed: 1, player: hero}), 'medusa', f).enemy.maxHp;
  assert.ok(deep(15) > deep(12) * 3 && deep(21) > 1e6 && deep(33) > 1e9, `${deep(12)} puis ${deep(15)} puis ${deep(21)}`);
  assert.match(Runes.fmt(deep(21)), /^[\d.]+(M|B|T)$|e/);
  assert.deepEqual(MapGen.extend(MapGen.generate(9)), MapGen.extend(MapGen.generate(9)));
});

/* ---------- Combat : bases ---------- */
test('stats du joueur : PV, dégâts de base lisibles et Parade', () => {
  assert.equal(Engine.playerStats({level: 30, endurance: 20}).maxHp, 100 + 120 + 40);
  assert.equal(Engine.playerStats({}).baseDmg, 20);
  assert.equal(Engine.playerStats({weaponBonus: 5, power: 99}).baseDmg, 35);
  assert.equal(Engine.playerStats({}).parry, 14);
  assert.equal(Engine.playerStats({level: 50, endurance: 0}).parry, 39, 'la Parade vaut 13 % des PV max : 39 pour 300 PV');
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
  assert.equal(warrior.state.enemy.hp, 100 - Math.round(22 * 1.8));
  assert.equal(warrior.state.enemy.guard, 18);
  const blocked = play(play(fight({}, 'golem'), 'endTurn').state, 'basic');
  assert.equal(blocked.state.enemy.hp, 100 - 4, 'sans Brise-garde, la Garde absorbe 18 des 22');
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
  assert.equal(fast.state.enemy.hp, 230 - 66 - Math.round(22 * Engine.FAMILIARS.damage));
  const slow = play(withFam('heal'), 'endTurn');
  assert.ok(!slow.events.some(e => e.t === 'familiar'));
  assert.ok(play(slow.state, 'endTurn').events.some(e => e.t === 'familiar'), 'sinon il agit au 2e tour');
  const breaker = play(withFam('break'), 'endTurn', 'endTurn');
  /* v12.2 : au tour où il arme son coup, le Chevalier se couvre d'une petite Garde */
  assert.equal(breaker.state.enemy.guard, Engine.FOE.idleGuard);
});

/* ---------- Combat : Runes ---------- */
test('Écho rejoue la 1re Attaque de base du tour avec toute la chaîne ; Tempête d’acier grandit à chaque redéclenchement', () => {
  const a = play(fight({runes: bar('echo', 'surcharge')}, 'chevalier'), 'basic', 'basic');
  assert.deepEqual(hits(a.events).map(h => [h.dmg, h.retrigger]), [[22, false], [22 + 12, true], [22 + 24, false]]);
  const storm = play(fight({runes: bar('echo', 'tempete')}, 'chevalier'), 'basic', 'endTurn', 'basic');
  assert.deepEqual(hits(storm.events).map(h => h.dmg), [22, 22 + 25, 22 + 25, 22 + 50], 'v12.15.1 : +25 par redéclenchement');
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
  assert.equal(stack.state.player.shield, 84, 'le Bouclier (26 + 16) × 2 reste au tour suivant (Rempart +16 en v12.5)');
  const thorns = play(fight({runes: bar('epines')}, 'loup'), 'parry', 'endTurn');
  assert.equal(thorns.state.enemy.hp, 95 - 23 - 18 - 22, 'v12.15.1 Épines : 90 % de 26 puis de 20, puis la Riposte');
  const ram = play(fight({runes: bar('bastion', 'belier')}, 'chevalier'), 'parry', 'parry', 'parry', 'endTurn', 'weapon');
  assert.equal(hits(ram.events)[0].dmg, Math.round(22 * 2.6) + 78);
  const master = play(fight({runes: bar('contre')}, 'loup'), 'parry', 'parry', 'endTurn');
  assert.equal(hits(master.events)[0].dmg, 55, 'Riposte ×2,5');
  assert.ok(master.events.some(e => e.t === 'perfectParry'));
  const citadel = play(fight({runes: bar('citadelle')}, 'chevalier'), 'parry', 'parry', 'basic');
  assert.equal(hits(citadel.events)[0].dmg, Math.round(22 * 2));
});

test('Saignement : il ignore la Garde, baisse de 1 par tour, et Hémorragie le double', () => {
  const a = play(fight({runes: bar('lame')}, 'golem'), 'basic', 'basic', 'endTurn');
  /* v12.12 : Lame crantée applique 9 de Saignement (6 avant) */
  assert.equal(a.state.enemy.bleed, 27, 'v12.15.1 : Lame crantée à 14');
  assert.equal(a.state.enemy.hp, 100 - 44 - 28);
  const b = play(a.state, 'endTurn');
  assert.equal(b.state.enemy.hp, 100 - 44 - 28 - 27, 'la Garde de 18 ne protège pas du Saignement');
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
  { let b = 15; for (let k = 0; k < 4; k++) b = Math.ceil(b * 1.3); assert.equal(reaper.state.enemy.bleed, b, 'v12.12 : 2 déclenchements par fin de tour, +30 % chacun'); }
});

test('Or : Lingot compte l’Or possédé, Midas paie chaque critique', () => {
  const rich = play(fight({runes: bar('lingot'), gold: 200}, 'chevalier'), 'basic');
  assert.equal(hits(rich.events)[0].dmg, 22 + 50, 'v12.15.1 : +5 par tranche de 20 Or');
  const hammer = play(fight({player: player({weapon: 'f'}), runes: bar('midas')}, 'chevalier'), 'weapon');
  assert.equal(hits(hammer.events)[0].crit, true);
  assert.equal(hammer.state.goldEarned, 7, 'v12.15.1 : +7 Or par critique');
  assert.equal(Engine.finishCombat(run({gold: 40}), {...hammer.state, over: 'win'}).gold, 47, '40 + 7 Or, pas encore d’intérêts (1 tranche de 50 Or)');
});

test('Lien du Familier donne du Bouclier et ×1,5 sur la prochaine attaque ; Titan double les dégâts (son coût se paie au Lancer de barre, v12.10.2)', () => {
  const bond = play(fight({player: player({familiar: 'heal'}), runes: bar('familier', 'bastion')}, 'chevalier'), 'endTurn', 'endTurn', 'basic', 'basic');
  assert.deepEqual(hits(bond.events).map(h => h.dmg), [33, 22]);
  const titan = play(fight({runes: bar('titan')}, 'chevalier'), 'weapon');
  assert.equal(titan.state.player.hp, titan.state.player.maxHp);
  assert.equal(hits(titan.events)[0].dmg, Math.round(22 * 2.6 * 2));
});

test('réordonner les Runes est gratuit, possible en plein combat, et change le résultat', () => {
  const start = fight({runes: bar('titan', 'lingot'), gold: 100}, 'chevalier');
  const swapped = play(start, {type: 'reorder', order: [1, 0, 2, 3]});
  assert.equal(swapped.state.ap, 3);
  assert.deepEqual(swapped.state.runes.map(r => r && r.id), ['lingot', 'titan', null, null]);
  assert.equal(hits(play(start, 'basic').events)[0].dmg, 22 * 2 + 25);
  assert.equal(hits(play(swapped.state, 'basic').events)[0].dmg, (22 + 25) * 2);
  assert.equal(Engine.act(start, {type: 'reorder', order: [0, 0, 1, 2]}).error, 'order');
});

/* ---------- Ennemis ---------- */
test('mécaniques spéciales : épines de la Sentinelle, vol de vie du Spectre, rage du Seigneur Givre-Fer', () => {
  const sentinel = play(fight({}, 'sentinelle'), 'endTurn', 'basic');
  assert.equal(sentinel.state.player.hp, sentinel.state.player.maxHp - 6 - 2, 'frapper sa Garde renvoie 2');
  const specter = play(play(fight({}, 'spectre'), 'basic').state, 'endTurn');
  assert.equal(specter.state.enemy.hp, 82 - 22 + 11, 'il se soigne de 100 % des dégâts non bloqués');
  const guardedSpecter = play(fight({}, 'spectre'), 'basic', 'parry', 'endTurn');
  assert.equal(guardedSpecter.state.enemy.hp, 82 - 22 - 22, 'avec du Bouclier il ne se soigne pas (et la Riposte le touche)');
  const boss = fight({}, 'givrefer', 6);
  assert.equal(Engine.intentView(boss).enraged, false);
  const hurt = {...boss, enemy: {...boss.enemy, hp: Math.floor(boss.enemy.maxHp / 2)}};
  assert.equal(Engine.intentView(hurt).dmg, Math.round(Math.round(16 * MapGen.scale(6)) * 1.3));
});

test('le Dévoreur désactive la Rune la plus à gauche pendant 1 tour, tous les 3 tours', () => {
  const a = play(fight({runes: bar('titan', 'lingot'), gold: 100}, 'devoreur', 1), 'endTurn', 'endTurn');
  assert.equal(Engine.intentView(a.state).devour, true);
  const b = play(a.state, 'endTurn');
  assert.equal(b.state.runes[0].off, true);
  assert.equal(hits(play(b.state, 'basic').events)[0].dmg, 22 + 25, 'Titan est éteint, Lingot agit encore');
  const moved = play(b.state, {type: 'reorder', order: [1, 0, 2, 3]}, 'basic');
  assert.equal(hits(moved.events)[0].dmg, 22 + 25, 'déplacer la Rune éteinte ne la rallume pas');
  const c = play(b.state, 'endTurn');
  assert.ok(!c.state.runes[0].off, 'elle revient au tour suivant');
});

test('le Colosse garde son armure d’un tour à l’autre ; l’Hydre frappe 2 fois ; l’Alchimiste affaiblit', () => {
  const colossus = play(fight({}, 'colosse'), 'endTurn', 'endTurn', 'endTurn');
  assert.equal(colossus.state.enemy.guard, 22 + 16 * 3, 'sa Garde de départ, plus 16 par tour');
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
  assert.equal(heavy.state.enemy.hp, 100 - (22 - 9));
});

/* ---------- Run, sauvegarde, déblocages ---------- */
test('déterminisme : même graine et mêmes actions donnent exactement le même état, et l’état survit à une sauvegarde JSON', () => {
  const script = ['basic', 'skill', 'endTurn', 'parry', 'weapon', 'endTurn', 'basic', 'basic', 'basic', 'endTurn'];
  const one = play(fight({player: player({critChance: .5}), runes: bar('critique', 'midas', 'echo', 'rempart')}, 'chevalier', 8), ...script);
  const two = play(fight({player: player({critChance: .5}), runes: bar('critique', 'midas', 'echo', 'rempart')}, 'chevalier', 8), ...script);
  assert.ok(hits(one.events).some(h => h.crit) && hits(one.events).some(h => !h.crit), 'le hasard joue vraiment');
  assert.deepEqual(one.state, two.state);
  assert.deepEqual(one.events, two.events);
  const saved = JSON.parse(JSON.stringify(play(fight({runes: bar('echo')}, 'chevalier'), 'basic', 'endTurn').state));
  assert.deepEqual(play(saved, 'basic', 'endTurn').state, play(play(fight({runes: bar('echo')}, 'chevalier'), 'basic', 'endTurn').state, 'basic', 'endTurn').state);
  assert.deepEqual(JSON.parse(JSON.stringify(run())), run());
});

test('victoire : +15 % des PV max ; défaite : seule la run s’arrête', () => {
  const base = run({hp: 40});
  const won = Engine.finishCombat(base, {...Engine.startCombat(base, 'loup'), over: 'win'});
  assert.equal(won.hp, 40 + Math.round(base.player.maxHp * .15));
  assert.equal(won.over, null);
  assert.equal(won.stats.wins, 1);
  let state = Engine.startCombat(run({hp: 5}), 'golem');
  state = play(state, 'endTurn', 'endTurn').state;
  assert.equal(state.over, 'lose');
  assert.equal(Engine.act(state, {type: 'basic'}).error, 'over');
  const lost = Engine.finishCombat(run({hp: 5, gold: 90}), state);
  assert.equal(lost.over, 'lose');
  assert.equal(lost.gold, 90, 'la défaite ne touche à rien d’autre que la run');
  assert.deepEqual(Object.keys(lost).filter(k => k !== 'nextAp').sort(), Object.keys(run()).sort(), 'une run ne contient aucune donnée de musculation');
});

test('les 7 déblocages de combat se déclenchent sur leurs conditions', () => {
  const r0 = run();
  const stats = over => ({...Engine.startCombat(r0, 'givrefer'), turn: 9, over: 'win', stats: {maxHit: 0, maxBleed: 0, maxActionsTurn: 0, maxAttacksTurn: 0, perfectParries: 0, bleedDmg: 0, otherDmg: 10, endShield: 0, ...over}});
  assert.deepEqual(Engine.unlocksFrom(r0, stats({})), []);
  assert.deepEqual(Engine.unlocksFrom(r0, stats({maxActionsTurn: 4})), ['souvenir'], 'v12.5 : le Miroir est libre, le Carré débloque la Réminiscence');
  assert.deepEqual(Engine.unlocksFrom(r0, stats({maxAttacksTurn: 5})), ['tempete', 'resonance']);
  assert.deepEqual(Engine.unlocksFrom(r0, stats({endShield: 60})), ['contre', 'ardent']);
  assert.deepEqual(Engine.unlocksFrom({...r0, stats: {...r0.stats, perfectParries: 2}}, stats({perfectParries: 1})), ['citadelle']);
  assert.deepEqual(Engine.unlocksFrom(r0, stats({maxBleed: 60})), ['vampire']);
  assert.deepEqual(Engine.unlocksFrom(r0, stats({bleedDmg: 400, otherDmg: 0})), ['faucheuse']);
  assert.deepEqual(Engine.unlocksFrom(r0, stats({maxHit: 1000})), ['titan']);
  const four = play(fight({}, 'loup', 12), 'parry', 'endTurn', 'basic', 'basic', 'basic', 'basic');
  assert.equal(four.state.stats.maxActionsTurn, 4, 'le PA d’une Parade parfaite permet 4 actions dans le tour');
  assert.ok(Engine.unlocksFrom(r0, four.state).includes('souvenir'));
});

test('un vrai combat produit un coup de plus de 1 000 dégâts et débloque Titan', () => {
  /* Bastion plafonne le Bouclier gardé à 100 % des PV max : il faut un héros solide pour dépasser 1 000 */
  let state = fight({player: player({weapon: 't', baseDmg: 30, maxHp: 420}), runes: bar('bastion', 'belier', 'titan', 'citadelle')}, 'colosse', 7);
  const turn = ['parry', 'parry', 'parry', 'endTurn'];
  state = play(state, ...turn, ...turn, ...turn, ...turn, ...turn, ...turn, 'weapon').state;
  assert.ok(state.stats.maxHit >= 1000, `plus gros coup : ${state.stats.maxHit}`);
  assert.ok(Engine.unlocksFrom(run(), state).includes('titan'));
});

test('récompenses (v12.15.2) : Combat 67–87 Or sans Rune, Élite 75–100 Or et une Rune rare ou épique, Boss 150 Or', () => {
  for (let seed = 1; seed <= 60; seed++) {
    const base = {...run(), deck: 'marchand', rng: seed, runes: bar('echo')};
    const combat = Engine.rollReward(base, 'combat').reward;
    assert.ok(combat.gold >= 67 && combat.gold <= 87 && combat.alt === 0, 'v12.15.2 : 67 à 87 Or');
    assert.deepEqual([combat.offer.length, combat.rune], [0, null], 'v12.14 : plus de Rune après un combat normal');
    assert.ok(!(combat.potion && combat.face), 'jamais une Potion et une face à la fois');
    if (combat.face) assert.ok(Engine.Dice.FACES[combat.face].special);
    const elite = Engine.rollReward(base, 'elite').reward;
    assert.ok(!Runes.get(elite.rune).locked && elite.rune !== 'echo', 'jamais une Rune verrouillée ni déjà équipée');
    assert.ok(elite.gold >= 75 && elite.gold <= 100 && (elite.legend ? Runes.get(elite.rune).rarity === 'legendary' : ['rare', 'epic'].includes(Runes.get(elite.rune).rarity)), 'la Rune garantie est rare ou épique (ou, très rarement, Légendaire)');
    assert.equal(Engine.rollReward(base, 'boss').reward.gold, 150);
  }
  const all = Runes.CATALOG.map(r => r.id);
  const rarities = new Set();
  for (let seed = 1; seed <= 60; seed++) rarities.add(Runes.get(Engine.rollReward({...run(), deck: 'marchand', rng: seed}, 'elite', all).reward.rune).rarity);
  /* rareté améliorée : le Gardien donne plus souvent une Épique que l'Élite */
  { const epics = type => { let n = 0; for (let seed = 1; seed <= 400; seed++) { const w = Engine.rollReward({...run(), deck: 'marchand', rng: seed}, type, all).reward; if (Runes.get(w.rune).rarity === 'epic') n++; } return n / 400; };
    const e = epics('elite'), g = epics('guardian'); assert.ok(e > .3 && e < .5 && g > .45 && g < .7 && g > e + .1, `Élite ${e}, Gardien ${g}`); }
  { let faces = 0, both = 0; for (let seed = 1; seed <= 600; seed++) { const w = Engine.rollReward({...run(), rng: seed}, 'combat').reward; if (w.face) faces++; if (w.face && w.potion) both++; } assert.ok(faces > 40 && faces < 110 && !both, `faces : ${faces} sur 600`); }
  assert.deepEqual([...rarities].filter(x => x !== 'legendary').sort(), ['epic', 'rare']);
  assert.deepEqual(Engine.rollReward({...run(), rng: 3}, 'combat'), Engine.rollReward({...run(), rng: 3}, 'combat'));
});

test('une Rune gagnée va dans le premier emplacement libre ; barre pleine : refus', () => {
  const one = Engine.addRune(run(), 'echo');
  assert.deepEqual(one.runes.map(r => r && r.id), ['echo', null, null, null, null], 'v12.5 : 5 emplacements');
  assert.equal(Engine.addRune({...run(), runes: ['echo', 'lame', 'plaie', 'tempo', 'titan'].map(id => ({id}))}, 'midas'), null);
});

/* ---------- Équilibrage : les ennemis se mesurent au joueur ---------- */
const HEROES = {
  debutant: Engine.playerStats({level: 1}),
  confirme: Engine.playerStats({level: 30, endurance: 20, weaponBonus: .2, power: 20, classKey: 'ms', weapon: 't'}),
  veteran: Engine.playerStats({level: 50, endurance: 50, weaponBonus: .3, power: 40, classKey: 'g', weapon: 'f'})
};
/* Un joueur simulé. smart : il pare les gros coups annoncés (2 Parades au plus), sinon il frappe. */
function bot(state, smart) {
  let parries = 0;
  for (let i = 0; i < 500 && !state.over; i++) {
    const can = Engine.available(state), view = Engine.intentView(state), incoming = view.dmg * view.hits;
    let type = can.weapon ? 'weapon' : can.basic ? 'basic' : can.skill ? 'skill' : 'endTurn';
    if (smart && incoming >= state.player.maxHp * .12 && state.player.shield < incoming && can.parry && parries < 2) type = 'parry';
    parries = type === 'parry' ? parries + 1 : type === 'endTurn' ? 0 : parries;
    state = Engine.act(state, {type}).state;
  }
  return state;
}
/* v12.2 : ces tests mesurent la difficulté moyenne. L'ennemi y joue donc son intention exacte ; ses vrais lancers ont la même moyenne (vérifié dans rogue-dice.test.js). */
const duel = (hero, enemy, floor, runes, smart, seed = 3) => bot(Engine.startCombat({...Engine.newRun({seed, player: hero}), easy: 1, runes: bar(...(runes || []))}, enemy, floor, {duel: false}), smart); /* 12.72.0 : garde-fous des 3 premières runs (easy) ; ensuite TUNE.vet ajoute des PV */
const FLOOR = {loup: 1, golem: 1, araignee: 2, sentinelle: 2, spectre: 3, chevalier: 3, hydre: 4, alchimiste: 5};

test('sans Rune et sans parer, un monstre normal tient 3 à 6 tours et coûte cher en PV, à tout niveau', () => {
  for (const [who, hero] of Object.entries(HEROES)) for (const enemy of MapGen.MOBS) {
    const end = duel(hero, enemy, FLOOR[enemy], null, false);
    assert.ok(end.turn >= 3 && end.turn <= 6, `${who} contre ${enemy} : ${end.turn} tours`);
    if (end.over === 'win') assert.ok(end.player.hp <= hero.maxHp * .8, `${who} contre ${enemy} : il reste ${end.player.hp} PV sur ${hero.maxHp}`);
    assert.equal(duel(hero, enemy, FLOOR[enemy], null, true).over, 'win', `${who} bat ${enemy} en parant`);
  }
});

test('la difficulté est la même à tout niveau : PV et coups des ennemis suivent le héros', () => {
  const turns = hero => MapGen.MOBS.map(enemy => duel(hero, enemy, 1, null, false).turn);
  const a = turns(HEROES.debutant), b = turns(HEROES.veteran);
  a.forEach((t, k) => assert.ok(Math.abs(t - b[k]) <= 2, `tours débutant ${a} / vétéran ${b}`));
  const wolf = hero => Engine.startCombat(Engine.newRun({seed: 1, player: hero}), 'loup', 1);
  assert.ok(wolf(HEROES.veteran).enemy.maxHp > wolf(HEROES.debutant).enemy.maxHp * 1.6);
  const share = hero => Engine.intentView(wolf(hero)).dmg * 2 / hero.maxHp;
  assert.ok(Math.abs(share(HEROES.veteran) - share(HEROES.debutant)) < .02, 'un coup pèse la même part des PV');
});

test('sans Rune, les Élites battent celui qui ne pare pas, et aucun Boss ne tombe, même en parant bien', () => {
  for (const [who, hero] of Object.entries(HEROES)) {
    for (const enemy of MapGen.ELITES) assert.equal(duel(hero, enemy, FLOOR[enemy], null, false).over, 'lose', `${who} contre ${enemy}`);
    for (const enemy of MapGen.BOSSES) {
      assert.equal(duel(hero, enemy, 6, null, false).over, 'lose', `${who} contre ${enemy} sans parer`);
      assert.equal(duel(hero, enemy, 6, null, true).over, 'lose', `${who} contre ${enemy} en parant`);
    }
  }
});

test('avec un vrai combo de Runes, chaque Élite et chaque Boss peut être battu aux dés, même par un joueur moyen (v12.4)', () => {
  /* v12.4 : les Élites et les Boss ont moins de PV et frappent plus fort, Fureur dès le tour 5. On joue donc avec les vrais dés,
     par le joueur simulé de scripts/rogue-sim.js : « casual » n'utilise qu'une Relance par tour. */
  const Sim = require('../scripts/rogue-sim.js');
  const builds = [[rune('lame', true), 'plaie', rune('sanguinaire', true), 'hemorragie'], [rune('echo', true), rune('surcharge', true), 'tempo', 'critique'], ['lame', 'plaie', 'sanguinaire', 'titan']];
  for (const skill of ['casual', 'expert']) { Sim.setSkill(skill);
    for (const [who, hero] of Object.entries(HEROES)) for (const enemy of [...MapGen.ELITES, ...MapGen.BOSSES]) {
      const wins = builds.filter(build => [1, 2, 3, 4, 5].filter(seed => Sim.fight({...Engine.newRun({seed: seed * 101, player: hero}), easy: 1, runes: bar(...build)}, enemy, FLOOR[enemy] || 6, false).c.over === 'win').length >= 3).length;
      /* v12.10.2 : Boss et Gardien renforcés. Un joueur moyen doit garder au moins un combo gagnant sur trois, un expert deux. */
      assert.ok(wins >= (skill === 'casual' ? 1 : 2), `${skill}, ${who} contre ${enemy} : ${wins} combos gagnants sur 3`);
    } }
  Sim.setSkill('expert');
});

test('Fureur (v12.4) : après le 5e tour, une Élite ou un Boss frappe 15 % plus fort à chaque tour ; pas un monstre normal', () => {
  const at = (enemy, turn) => { const c = Engine.startCombat(Engine.newRun({seed: 1, player: HEROES.debutant}), enemy, 1); return Engine.intentView({...c, turn, enemy: {...c.enemy, intent: {dmg: 10}}}); };
  assert.deepEqual([Engine.TUNE.furyFrom, Engine.TUNE.fury, Engine.TUNE.furyPierceDelay], [5, .15, 2]);
  assert.equal(at('colosse', 5).fury, 0);
  assert.equal(at('colosse', 9).fury, 60);
  assert.ok(at('colosse', 9).dmg > at('colosse', 5).dmg * 1.55);
  /* 12.68.0 : les monstres normaux aussi, 3 tours plus tard (dès le tour 8) */
  assert.equal(Engine.TUNE.furyMob, 3); assert.equal(at('loup', 8).fury, 0); assert.equal(at('loup', 10).fury, 30);
});

test('les bonus fixes des Runes grandissent avec le héros : +12 pour 20 dégâts de base devient +21 pour 35', () => {
  assert.equal(Runes.amount({id: 'surcharge'}, {d: 35 / 20}), 21);
  assert.equal(Runes.amount({id: 'rempart'}, {s: 3}), 48);
  assert.equal(Runes.amount({id: 'titan'}, {d: 3}), 2, 'un multiplicateur ne change pas');
  const c = Engine.startCombat({...Engine.newRun({seed: 1, player: HEROES.veteran}), runes: bar('lame')}, 'chevalier', 1);
  assert.equal(Engine.act(c, {type: 'basic'}).state.enemy.bleed, Math.round(14 * 35 / 20));
});

test('une seule Parade ne bloque plus un coup normal de monstre, et les monstres frappent à 13 % des PV ou plus', () => {
  for (const [who, hero] of Object.entries(HEROES)) for (const enemy of MapGen.MOBS) {
    let c = Engine.startCombat({...Engine.newRun({seed: 1, player: hero}), easy: 1}, enemy, 1), biggest = 0, smallest = Infinity;
    for (let turn = 1; turn <= 4; turn++) { const v = Engine.intentView({...c, turn, enemy: {...c.enemy, intent: Engine.ENEMIES[enemy].intent(turn)}}); if (v.dmg) { biggest = Math.max(biggest, v.dmg * v.hits); smallest = Math.min(smallest, v.dmg * v.hits); } }
    assert.ok(biggest > hero.parry, `${who} contre ${enemy} : gros coup ${biggest}, Parade ${hero.parry}`);
    assert.ok(biggest >= hero.maxHp * .13, `${who} contre ${enemy} : ${biggest} sur ${hero.maxHp} PV`);
  }
  const mine = Engine.playerStats({level: 50});
  const wolf = Engine.startCombat({...Engine.newRun({seed: 1, player: {...mine, baseDmg: 35}}), easy: 1}, 'loup', 1);
  /* 12.74.0 : en règles complètes (run.vet), TUNE.vet ajoute des PV aux monstres normaux */
  assert.ok(Math.abs(Engine.startCombat({...Engine.newRun({seed: 1, player: {...mine, baseDmg: 35}}), vet: 1}, 'loup', 1).enemy.maxHp / wolf.enemy.maxHp - Engine.TUNE.vet.mob) < .01);
  /* v12.4 : fini les sacs à PV, un monstre normal a environ 1,5 fois moins de PV qu'en v12.3 (520 à 610) */
  /* v12.10.2 : ×3,0 au lieu de ×2,3 pour que le combat dure plus d'un tour et demi */
  /* v12.14 : +20 % de PV et +15 % de dégâts pour les ennemis normaux des étages 1 à 3 */
  /* 12.71.0 : ×3,9 (ennemis plus longs à tuer, coups un peu moins forts) */ assert.ok(wolf.enemy.maxHp >= 700 && wolf.enemy.maxHp <= 850, `loup pour 35 dégâts de base : ${wolf.enemy.maxHp} PV`);
  assert.ok(Engine.intentView(wolf).dmg * 2 >= 40, 'il frappe à 40 ou plus pour 300 PV');
});

/* ---------- Potions et Reliques ---------- */
test('potions : 3 emplacements, gratuites, hors décompte des actions, et gardées d’un combat à l’autre', () => {
  const base = run({hp: 60, potions: ['soin', 'energie']});
  const c = fight({hp: 60, potions: ['soin', 'energie']}, 'chevalier');
  assert.deepEqual(c.potions, ['soin', 'energie', null]);
  const healed = play(c, {type: 'potion', slot: 0});
  assert.equal(healed.state.player.hp, 60 + Math.round(160 * .35));
  assert.equal(healed.state.ap, 3);
  assert.equal(healed.state.actionsThisTurn, 0, 'boire ne compte pas comme une action (Métronome)');
  assert.equal(Engine.act(healed.state, {type: 'potion', slot: 0}).error, 'empty');
  const energised = play(healed.state, {type: 'potion', slot: 1});
  assert.equal(energised.state.ap, 5);
  assert.deepEqual(Engine.finishCombat(base, {...energised.state, over: 'win'}).potions, [null, null, null]);
  assert.deepEqual(Engine.finishCombat(base, {...c, over: 'win'}).potions, ['soin', 'energie', null]);
  const rage = play(fight({potions: ['rage', 'bouclier'], runes: bar('plaie')}, 'chevalier'), {type: 'potion', slot: 0}, {type: 'potion', slot: 1}, 'basic', 'basic');
  assert.deepEqual(hits(rage.events).map(h => h.dmg), [44, 22], 'Rage : ×2 sur le prochain coup seulement');
  assert.equal(rage.state.player.shield, Math.round(160 * .27));
  assert.deepEqual(Engine.newRun({seed: 1, player: player()}).potions, ['soin', null, null], 'une potion de soin offerte au départ');
  assert.equal(Engine.POTION_SLOTS, 3);
  assert.deepEqual(Engine.addPotion({...base, potions: ['soin', 'rage']}, 'energie').potions, ['soin', 'rage', 'energie'], 'une 3e place');
  assert.equal(Engine.addPotion({...base, potions: ['soin', 'rage', 'bouclier']}, 'energie'), null, 'ceinture pleine');
  assert.deepEqual(Engine.addPotion({...base, potions: [null, 'rage']}, 'energie').potions, ['energie', 'rage', null]);
});

test('reliques : chaque passif fait ce qu’il annonce', () => {
  const withRelic = (id, over = {}) => ({...run(over), relics: [id]});
  assert.equal(Engine.startCombat(withRelic('sablier'), 'loup', 1, {flat: true}).ap, 4);
  assert.equal(play(Engine.startCombat(withRelic('sablier'), 'loup', 1, {flat: true}), 'endTurn').state.ap, 3, 'au tour 1 seulement');
  assert.equal(Engine.startCombat(withRelic('egide'), 'loup', 1, {flat: true}).player.shield, 26);
  assert.equal(hits(play(Engine.startCombat(withRelic('pierre'), 'chevalier', 1, {flat: true}), 'basic').events)[0].dmg, Math.round(22 * 1.1));
  const fang = play(Engine.startCombat(withRelic('croc'), 'chevalier', 1, {flat: true}), 'basic', 'basic');
  assert.equal(fang.state.enemy.bleed, 8, 'une seule fois par combat');
  const won = c => Engine.finishCombat(c.run, {...Engine.startCombat(c.run, 'loup', 1, {flat: true}), over: 'win'});
  assert.equal(won({run: withRelic('bandage', {hp: 10})}).hp, 10 + Math.round(160 * .3));
  assert.equal(won({run: run({hp: 10})}).hp, 10 + Math.round(160 * .15));
  for (let seed = 1; seed <= 30; seed++) {
    const plain = Engine.rollReward({...run(), rng: seed}, 'boss').reward.gold, rich = Engine.rollReward({...withRelic('bourse'), rng: seed}, 'boss').reward.gold;
    assert.equal(rich, Math.round(plain * 1.25));
  }
  const heart = Engine.addRelic(run({hp: 100}), 'coeur');
  assert.equal(heart.player.maxHp, 184);
  assert.equal(heart.hp, 124, 'les PV gagnés sont donnés tout de suite');
  const before = Engine.startCombat(run(), 'loup', 1), after = Engine.startCombat(heart, 'loup', 1);
  assert.equal(Engine.intentView(after).dmg, Engine.intentView(before).dmg, 'les ennemis ne frappent pas plus fort parce que tu as plus de PV');
  assert.equal(Engine.addRelic(heart, 'coeur'), null, 'jamais deux fois la même Relique');
  assert.equal(Engine.SHOP_RELICS.length, 8);
  assert.ok(Engine.SHOP_RELICS.map(id => Engine.RELICS[id]).concat(Object.values(Engine.POTIONS)).every(x => x.name[0] && x.name[1] && x.desc[0] && x.desc[1] && x.price > 0));
});

test('butin : 1 combat sur 3 laisse une potion, une Élite laisse une Relique que tu n’as pas', () => {
  let potions = 0;
  for (let seed = 1; seed <= 300; seed++) {
    const combat = Engine.rollReward({...run(), rng: seed}, 'combat').reward;
    if (combat.potion) { potions++; assert.ok(Engine.POTIONS[combat.potion]); }
    const elite = Engine.rollReward({...run(), rng: seed, relics: ['sablier', 'coeur']}, 'elite').reward;
    assert.ok(Engine.RELICS[elite.relic] && !['sablier', 'coeur'].includes(elite.relic));
    assert.equal(Engine.rollReward({...run(), rng: seed}, 'boss').reward.relic, null);
  }
  assert.ok(potions > 70 && potions < 135, `${potions} potions sur 300 combats`);
  assert.equal(Engine.rollReward({...run(), relics: Object.keys(Engine.RELICS)}, 'elite').reward.relic, null, 'plus rien à donner quand on a tout');
});

test('boutique : 2 potions et 1 Relique en vente, relance gratuite avec le Jeton du marchand', () => {
  const base = {...run(), rng: 8, gold: 500, potions: [null, null]};
  const {shop} = Engine.openShop(base);
  assert.equal(shop.potions.length, 2);
  assert.notEqual(shop.potions[0].id, shop.potions[1].id);
  assert.ok(Engine.RELICS[shop.relic.id] && shop.relic.price === Engine.relicCost(shop.relic.id) && shop.relic.price >= 55 && shop.relic.price <= 80);
  const p1 = Engine.shopBuyPotion(base, shop, 0);
  assert.deepEqual(p1.run.potions, [shop.potions[0].id, null, null]);
  assert.equal(p1.run.gold, 500 - shop.potions[0].price);
  assert.equal(Engine.shopBuyPotion(p1.run, p1.shop, 0).error, 'sold');
  assert.equal(Engine.shopBuyPotion({...base, potions: ['soin', 'rage', 'bouclier']}, shop, 0).error, 'full');
  const r1 = Engine.shopBuyRelic(p1.run, p1.shop);
  assert.deepEqual(r1.run.relics, [shop.relic.id]);
  assert.equal(r1.shop.spent, shop.potions[0].price + shop.relic.price);
  assert.equal(Engine.shopBuyRelic(r1.run, r1.shop).error, 'sold');
  const rolled = Engine.shopReroll(r1.run, r1.shop);
  assert.deepEqual([rolled.shop.potions, rolled.shop.relic], [r1.shop.potions, r1.shop.relic], 'la relance ne change que les Runes');
  assert.equal(Engine.openShop({...base, relics: Object.keys(Engine.RELICS)}).shop.relic, null);
  const token = Engine.openShop({...base, relics: ['jeton']}).shop;
  assert.equal(Engine.rerollCost(token), 0);
  const free = Engine.shopReroll({...base, relics: ['jeton']}, token);
  assert.equal(free.run.gold, 500);
  assert.equal(free.run.rerolled, true, 'une relance gratuite arme quand même Dette d’Or');
  assert.equal(Engine.rerollCost(free.shop), 5, 'la suivante reprend à 5 Or');
});

test('aperçu des actions : les vrais chiffres de chaque bouton', () => {
  const hero = Engine.playerStats({level: 50, weaponBonus: .375, classKey: 'ms', weapon: 't', familiar: 'damage'});
  assert.deepEqual([hero.maxHp, hero.baseDmg, hero.parry], [300, 35, 39]);
  const c = Engine.startCombat(Engine.newRun({seed: 1, player: hero}), 'loup', 1), v = Engine.preview(c);
  assert.deepEqual(v.basic, {dmg: 35, familiar: true, lv: 1});
  assert.equal(v.parry.shield, 39);
  assert.deepEqual([v.skill.dmg, v.skill.ap], [56, 1], 'Éveil : 56 dégâts, rend 1 PA');
  assert.deepEqual([v.weapon.dmg, v.weapon.bleed, v.weapon.cooldown], [77, Math.round(15 * 35 / 20), 2], 'Entaille : 77 dégâts, Saignement, recharge 2 tours');
  assert.deepEqual([v.familiar.kind, v.familiar.dmg, v.familiar.need], ['damage', Math.round(35 * Engine.FAMILIARS.damage), 3]);
  const real = Engine.act(c, {type: 'skill'});
  assert.equal(real.events.find(e => e.t === 'hit').base, v.skill.dmg, 'l’aperçu annonce exactement la valeur de base du coup');
  assert.equal(Engine.preview({...c, runes: bar('rempart')}).parry.shield, 39 + Runes.amount({id: 'rempart'}, {s: c.ks}));
  assert.equal(Engine.preview({...c, player: {...c.player, weak: 1}}).basic.dmg, Math.round(35 * .75));
});

/* ---------- Boutique ---------- */
test('boutique : 3 Runes différentes, jamais une Rune équipée ni verrouillée, prix de Boutique v12.4', () => {
  for (let seed = 1; seed <= 80; seed++) {
    const {shop, run: after} = Engine.openShop({...run(), rng: seed, runes: bar('echo', 'lame')});
    assert.equal(new Set(shop.items.map(i => i.id)).size, 3);
    assert.ok(shop.items.every(i => !Runes.get(i.id).locked && !['echo', 'lame'].includes(i.id) && i.price === Engine.runeCost(i) && i.price >= 25 && i.price <= (Runes.get(i.id).rarity === 'legendary' ? 120 : 100) && !i.sold));
    assert.notEqual(after.rng, seed);
  }
  const all = Runes.CATALOG.map(r => r.id), seen = new Set();
  for (let seed = 1; seed <= 80; seed++) Engine.openShop({...run(), rng: seed}, all).shop.items.forEach(i => seen.add(Runes.get(i.id).rarity));
  assert.deepEqual([...seen].filter(x => x !== 'legendary').sort(), ['common', 'epic', 'rare']);
});

test('boutique : acheter, remplacer (l’ancienne est revendue à 50 %), vendre', () => {
  const base = {...run(), rng: 5, gold: 300};
  const {shop} = Engine.openShop(base);
  const first = shop.items[0];
  const bought = Engine.shopBuy(base, shop, 0);
  assert.equal(bought.run.gold, 300 - first.price);
  assert.equal(bought.run.runes[0].id, first.id);
  assert.equal(bought.shop.items[0].sold, true);
  assert.equal(Engine.shopBuy(bought.run, bought.shop, 0).error, 'sold');
  assert.equal(Engine.shopBuy({...base, gold: 3}, shop, 0).error, 'gold');
  const full = {...base, runes: ['titan', 'midas', 'tempo', 'bastion', 'rempart'].map(id => ({id}))};
  assert.equal(Engine.shopBuy(full, shop, 1).error, 'full');
  const swapped = Engine.shopBuy(full, shop, 1, 0);
  assert.equal(swapped.run.runes[0].id, shop.items[1].id);
  assert.equal(swapped.run.gold, 300 - shop.items[1].price + 46, 'v12.15.1 : Titan (93 Or en Boutique) revendu 46');
  const sold = Engine.shopSell({...base, runes: bar(rune('titan', true), 'echo')}, 0);
  assert.equal(sold.run.gold, 300 + 46, 'la moitié du prix de Boutique (v12.15.1 : Épiques jusqu’à 93 Or)');
  /* v12.9.2 : la Rune vendue ne laisse pas de trou, celle d'à côté se tasse à gauche */
  assert.deepEqual(sold.run.runes.map(x => x && x.id), ['echo', null, null, null, null]);
  assert.equal(Engine.shopSell(base, 2).error, 'empty');
  assert.equal(base.gold, 300, 'la run de départ n’est jamais modifiée');
});

test('boutique : la relance coûte 5 Or puis +2 à chaque fois, et fait grandir la Rune Dette d’Or', () => {
  let state = {run: {...run(), rng: 9, gold: 500, runes: bar('dette')}, ...{shop: Engine.openShop({...run(), rng: 9}).shop}};
  const costs = [];
  for (let k = 0; k < 4; k++) { costs.push(Engine.rerollCost(state.shop)); const before = state.shop.items.map(i => i.id).join(); state = Engine.shopReroll(state.run, state.shop); assert.equal(state.shop.items.length, 3); assert.ok(state.shop.items.every(i => !i.sold)); assert.notEqual(state.shop.items.map(i => i.id).join(), before + 'x'); }
  assert.deepEqual(costs, [5, 7, 9, 11]);
  assert.equal(state.run.gold, 500 - 32);
  assert.equal(state.run.rerolled, true);
  assert.equal(Engine.shopReroll({...run(), gold: 4}, Engine.openShop(run()).shop).error, 'gold');
  assert.equal(state.run.runes[0].n, 4, 'v12.5 : +1 cran par relance de Boutique');
  const c = Engine.startCombat(state.run, 'chevalier', 1, {flat: true});
  assert.equal(hits(play(c, 'basic').events)[0].dmg, Math.round(22 * 1.6), 'Dette d’Or : ×1,6 après 4 relances');
  const after = Engine.finishCombat(state.run, {...c, over: 'win'});
  assert.deepEqual([after.rerolled, after.runes[0].n], [false, 4], 'le compteur reste pour toute la run');
});

test('boutique : dépenser 250 Or dans une seule boutique débloque Dette d’Or', () => {
  let state = {run: {...run(), rng: 4, gold: 2000}, shop: Engine.openShop({...run(), rng: 4}).shop};
  assert.ok(!state.run.earned.includes('dette'));
  while (state.shop.spent < 250) state = Engine.shopReroll(state.run, state.shop);
  assert.ok(state.run.earned.includes('dette'));
  const fresh = Engine.openShop(state.run).shop;
  assert.equal(fresh.spent, 0, 'le compteur repart à zéro dans la boutique suivante');
});

/* ---------- Événements mystère ---------- */
test('événements : chaque tirage est jouable, reproductible, et on peut toujours partir', () => {
  const seen = new Set();
  for (let seed = 1; seed <= 200; seed++) {
    const base = {...run(), rng: seed, runes: seed % 3 ? bar('echo', rune('lame', true)) : bar(), gold: seed % 2 ? 100 : 0};
    const {event} = Engine.rollEvent(base);
    seen.add(event.id);
    const options = Engine.eventOptions(base, event);
    assert.equal(options.at(-1).key, 'leave');
    assert.deepEqual(Engine.eventChoose(base, event, 'leave').run, base);
    if (!base.runes.some(Boolean)) assert.ok(!['mirror', 'smith'].includes(event.id), 'pas de miroir ni de forgeron sans Rune');
    for (const o of options) if (o.ok && o.key !== 'leave' && event.id !== 'smith') { const out = Engine.eventChoose(base, event, o.key, 1); assert.ok(out.result && (out.error === undefined || out.error === 'slot'), `${event.id} / ${o.key}`); if (out.run) assert.ok(out.run.hp >= 1 && out.run.gold >= 0 && Number.isFinite(out.run.hp)); }
    assert.deepEqual(Engine.rollEvent(base), Engine.rollEvent(base));
  }
  assert.deepEqual([...seen].sort(), ['altar', 'ambush', 'braises', 'coffre', 'colporteur', 'fontaine', 'mirror', 'ombres', 'smith', 'stele', 'tome']);
});

test('Autel : sacrifier 25 % des PV max donne une Rune épique, même pas encore débloquée ; refusé si ça tuerait', () => {
  const base = {...run(), rng: 3};
  const cost = Math.round(base.player.maxHp * .25);
  const out = Engine.eventChoose(base, {id: 'altar'}, 'sacrifice');
  assert.equal(out.run.hp, base.hp - cost);
  assert.equal(Runes.get(out.result.rune).rarity, out.result.legend ? 'legendary' : 'epic');
  /* v12.9 : environ 12 % de Légendaires à l'Autel, le reste en épiques */
  let leg = 0; for (let k = 0; k < 600; k++) { const o = Engine.eventChoose({...base, rng: 50 + k * 7919}, {id: 'altar'}, 'sacrifice').result; assert.equal(Runes.get(o.rune).rarity, o.legend ? 'legendary' : 'epic'); if (o.legend) leg++; }
  assert.ok(leg / 600 > .07 && leg / 600 < .18, 'Légendaires à l’Autel : ' + leg);
  assert.equal(Engine.eventChoose({...base, hp: cost}, {id: 'altar'}, 'sacrifice').error, 'hp');
});

test('Bassin miroir : copie une Rune équipée au hasard, avec son « + » ; refusé si la barre est pleine', () => {
  const out = Engine.eventChoose({...run(), rng: 3, runes: bar(rune('titan', true))}, {id: 'mirror'}, 'copy');
  assert.deepEqual(out.run.runes, [{id: 'titan', plus: true}, {id: 'titan', plus: true}, null, null]);
  assert.equal(Engine.eventChoose({...run(), runes: bar('echo', 'lame', 'plaie', 'tempo')}, {id: 'mirror'}, 'copy').error, 'full');
});

test('Forgeron : 60 Or pour passer une Rune en « + » ; refusé sans Or', () => {
  const base = {...run(), gold: 100, runes: bar('echo', rune('lame', true))};
  const out = Engine.eventChoose(base, {id: 'smith'}, 'upgrade', 0);
  assert.equal(out.run.gold, 40);
  assert.equal(out.run.runes[0].plus, true);
  assert.equal(Engine.eventChoose(base, {id: 'smith'}, 'upgrade', 1).error, 'slot', 'déjà en +');
  assert.equal(Engine.eventChoose({...base, gold: 59}, {id: 'smith'}, 'upgrade', 0).error, 'gold');
});

test('Combat surprise : un monstre 30 % plus fort', () => {
  const base = {...run(), rng: 6};
  const out = Engine.eventChoose(base, {id: 'ambush', enemy: 'loup'}, 'fight');
  assert.deepEqual(out.result, {type: 'fight', enemy: 'loup', hard: 1.3});
  const normal = Engine.startCombat(base, 'loup', 2), hard = Engine.startCombat(base, 'loup', 2, {hard: out.result.hard});
  assert.ok(Math.abs(hard.enemy.maxHp - normal.enemy.maxHp * 1.3) <= 1);
  assert.ok(Engine.intentView(hard).dmg > Engine.intentView(normal).dmg);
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
/* v12.11 : ces 6 ennemis attendent leur portrait (icône de secours en attendant). Retirer un nom d'ici dès que son image est livrée. */
const PENDING_ART = [];
test('chaque image annoncée par l’interface existe en WebP dans assets/dungeon, et rien ne traîne en trop', () => {
  const fs = require('node:fs'), path = require('node:path');
  const ui = fs.readFileSync(path.join(__dirname, '..', 'rogue-ui.js'), 'utf8');
  const listed = [...ui.match(/const ART = new Set\(\[(.*?)\]\)/s)[1].matchAll(/'([^']+)'/g)].map(m => m[1]).sort();
  const files = fs.readdirSync(path.join(__dirname, '..', 'assets', 'dungeon')).sort();
  assert.deepEqual(files, listed.map(n => n + '.webp'));
  /* v12.15.5 : les 34 Runes des Vagues 1 et 2 et les faces Miroir et Sanglante ont leur illustration : plus rien en attente */
  const WAVE1 = ['ascete', 'arsenal', 'panoplie', 'mosaique', 'legion', 'meute', 'renouveau']; /* 12.78.0 : Runes du sac, illustrations à fournir (pictogramme en attendant) */
  const PENDING_FACES = ['soin', 'ordre', 'morsure', 'garde']; /* 12.80.0 : faces du familier et Soin, illustrations à fournir */
  const expected = [...Runes.CATALOG.filter(r => !WAVE1.includes(r.id)).map(r => 'rune_' + r.id), /* 12.83.0 : monstres et Élites détourés (« _c ») ; les Boss gardent leur image carrée en attendant la leur */
    ...Object.entries(Engine.ENEMIES).filter(([id]) => !PENDING_ART.includes(id)).map(([id, e]) => (e.art || (e.tier === 'mob' ? 'mob_' : e.tier + '_') + id) + (e.tier === 'boss' ? '' : '_c')), ...Object.keys(Engine.POTIONS).map(id => 'potion_' + id), ...Object.keys(Engine.RELICS).map(id => 'relic_' + id), ...['givre', 'forge', 'neant'].flatMap(b => [`biome_${b}_arena2`, `biome_${b}_map2`]), 'biome_catacombes_map', 'arena_dungeon_bg2', 'campfire_bg', 'shop_bg',
    /* v11.1 : une illustration par face de dé */
    ...Object.keys(Engine.Dice.FACES).filter(f => !PENDING_FACES.includes(f)).map(f => 'face_' + f),
    /* v11.2 : illustrations de la Boutique */
    'shop_booster', 'shop_combo', 'shop_scroll', 'shop_prisme', 'shop_trempe',
    /* v12.9.2 : Arcanes, Sceau de face et Chartes de Marché */
    /* l'Arcane du Reflet (v12.10) attend encore son illustration : icône de secours en attendant */
    ...Object.keys(Engine.ARCANA).map(id => 'arcane_' + id), 'sceau_face', ...Object.keys(Engine.CHARTERS).map(id => 'charte_' + id),
    /* v12.6 : une illustration par Événement */
    ...['altar', 'mirror', 'smith', 'ambush', 'fontaine', 'stele', 'ombres', 'coffre', 'tome', 'colporteur', 'braises'].map(id => 'event_' + id)].sort();
  assert.deepEqual(listed, expected, 'les Runes, les 21 ennemis, les 4 potions, les 14 Reliques, les 3 décors, les 6 fonds de Biome et les 11 faces de dé');
  const weight = files.reduce((sum, f) => sum + fs.statSync(path.join(__dirname, '..', 'assets', 'dungeon', f)).size, 0);
  const faces = files.filter(f => f.startsWith('face_')).reduce((sum, f) => sum + fs.statSync(path.join(__dirname, '..', 'assets', 'dungeon', f)).size, 0);
  assert.ok(faces < 190e3, `poids des 15 faces de dé : ${Math.round(faces / 1024)} Ko`);
  assert.ok(!/c6f135/i.test(ui), 'plus de vert fluo dans le Donjon');
  /* v12.12 : 7 illustrations de plus (6 portraits, Arcane du Reflet) */
  /* v12.15.5 : +36 illustrations (34 Runes, 2 faces, environ 17 Ko chacune) */
  /* 12.82.0 : nouveaux décors (4 arènes, 4 cartes dont celle des Catacombes, nouvelle : +76 Ko) */
  /* 12.83.0 : 17 ennemis détourés (transparence : environ 47 Ko chacun) */
  assert.ok(weight < 4.9e6, `poids total des images du Donjon : ${Math.round(weight / 1024)} Ko`);
});

/* ---------- 10.5.34 : Parchemins, Éditions, intérêts, passifs d'ennemis ---------- */

test('Parchemins de Maîtrise : chaque niveau renforce son action, Niv. 3 d’arme réduit la recharge, Niv. 5 au plus', () => {
  let r = run();
  for (const k of Engine.ACTIONS) r = Engine.addScroll(r, k);
  assert.deepEqual(r.mastery, {basic: 1, parry: 1, skill: 1, weapon: 1});
  const c = Engine.startCombat(r, 'chevalier', 1, {flat: true}), v = Engine.preview(c);
  assert.deepEqual([v.basic.lv, v.basic.dmg, v.parry.shield, v.skill.dmg, v.weapon.dmg], [2, Math.round(22 * 1.15), Math.round(26 * 1.2), Math.round(22 * 1.6 * 1.15), Math.round(22 * 2.6 * 1.15)]);
  assert.equal(hits(play(c, 'basic').events)[0].dmg, Math.round(22 * 1.15));
  assert.equal(play(c, 'parry').state.player.shield, Math.round(26 * 1.2));
  assert.equal(Engine.preview(c).weapon.cooldown, 2);
  const quick = Engine.startCombat(Engine.addScroll(r, 'weapon'), 'chevalier', 1, {flat: true});
  assert.equal(Engine.preview(quick).weapon.cooldown, 1, 'Niv. 3 : recharge 1 tour');
  assert.equal(play(quick, 'weapon', 'endTurn', 'endTurn').state.weaponReadyTurn, 3);
  let top = run();
  for (let i = 0; i < 4; i++) top = Engine.addScroll(top, 'basic');
  assert.equal(Engine.addScroll(top, 'basic'), null, 'pas au-delà du Niv. 5');
  assert.equal(Engine.scrollPrice(run(), 'basic'), 60);
  assert.equal(Engine.scrollPrice(top, 'basic'), 60 + 4 * 25);
});

test('boutique : 2 Parchemins différents, achat = +1 niveau ; Élites : parfois un Parchemin en butin', () => {
  const {shop} = Engine.openShop({...run({gold: 200}), rng: 9});
  assert.equal(shop.scrolls.length, 2);
  assert.notEqual(shop.scrolls[0].id, shop.scrolls[1].id);
  const out = Engine.shopBuyScroll(run({gold: 200}), shop, 0);
  assert.equal(out.run.mastery[shop.scrolls[0].id], 1);
  assert.equal(out.run.gold, 200 - 40, 'v12.4 : Parchemin à 40 Or au Niv. 1');
  assert.equal(Engine.shopBuyScroll(out.run, out.shop, 0).error, 'sold');
  assert.equal(Engine.shopBuyScroll(run({gold: 10}), shop, 1).error, 'gold');
  let found = 0;
  for (let seed = 1; seed <= 60; seed++) if (Engine.rollReward({...run(), rng: seed}, 'elite').reward.scroll) found++;
  assert.ok(found > 12 && found < 40, `${found} Parchemins sur 60 Élites`);
});

test('Éditions : Dorée ajoute, Prismatique multiplie, à la place de la Rune dans la barre', () => {
  assert.equal(dmg([{id: 'tempo', ed: 'or'}, null, null, null], {}), 20 + 20, 'Dorée : +20 même si la Rune ne se déclenche pas');
  assert.equal(dmg([{id: 'tempo', ed: 'prisme'}, null, null, null], {}), 30);
  assert.equal(dmg([{id: 'tempo', ed: 'or'}, {id: 'tempo', ed: 'prisme'}, null, null], {}), (20 + 20) * 1.5, 'de gauche à droite');
  assert.equal(dmg([{id: 'tempo', ed: 'prisme'}, {id: 'tempo', ed: 'or'}, null, null], {}), 20 * 1.5 + 20);
  assert.equal(dmg([{id: 'tempo', ed: 'or'}, null, null, null], {scale: {d: 2}}), 20 + 40, 'le bonus Doré suit le héros');
  assert.equal(Runes.evaluate([{id: 'rempart', ed: 'or'}, null, null, null], {kind: 'shield', action: 'parry', base: 26}).total, 26 + Runes.amount({id: 'rempart'}, {}), 'aucun effet sur le Bouclier');
  assert.equal(Runes.price({id: 'tempo', ed: 'neg'}), Runes.get('tempo').price + 70);
  const devoured = Engine.startCombat(run({runes: [{id: 'tempo', ed: 'or'}, null, null, null]}), 'chevalier', 1, {flat: true});
  devoured.runes[0].off = true;
  assert.equal(hits(play(devoured, 'basic').events)[0].dmg, 22, 'une Rune éteinte perd aussi son Édition');
});

test('Édition Négative : +1 emplacement par Rune, 7 au plus (v12.5 : 5 de base) ; elle entre même dans une barre pleine', () => {
  const full = run({runes: ['echo', 'lame', 'plaie', 'tempo', 'titan'].map(id => ({id}))});
  assert.equal(Engine.addRune(full, 'surcharge'), null, 'barre pleine');
  const five = Engine.addRune(full, 'surcharge', false, 'neg');
  assert.equal(five.runes.length, 6);
  assert.deepEqual(five.runes[5], {id: 'surcharge', ed: 'neg'});
  assert.equal(Engine.addRune(five, 'critique'), null);
  const six = Engine.addRune(five, 'critique', false, 'neg'), seven = Engine.addRune({...six, runes: [...six.runes.slice(0, 6), null]}, 'midas', false, 'neg');
  assert.equal(six.runes.length, 7);
  assert.equal(seven.runes.length, 7, 'jamais plus de 7 emplacements');
  const c = Engine.startCombat(six, 'chevalier', 1, {flat: true});
  assert.equal(c.runes.length, 7);
  const swapped = Engine.act(c, {type: 'reorder', order: [6, 5, 4, 3, 2, 1, 0]});
  assert.equal(swapped.state.runes[0].id, 'critique');
  assert.equal(Engine.act(c, {type: 'reorder', order: [0, 1, 2, 3]}).error, 'order');
  assert.equal(Engine.finishCombat(six, {...swapped.state, over: 'win'}).runes[0].ed, 'neg', 'l’Édition survit au combat');
  assert.equal(Engine.shopSell(five, 5).error, undefined);
  assert.equal(Engine.shopSell(five, 5).run.runes.length, 5, 'vendre la Négative retire sa place');
  const moved = {...five, runes: [five.runes[5], ...five.runes.slice(0, 5)]};
  assert.equal(Engine.shopSell(moved, 0).run.runes.length, 5);
  assert.equal(Engine.shopSell(moved, 1).run.runes.length, 6, 'vendre une autre Rune garde les 6 emplacements');
  const plain = {items: [{id: 'midas', price: 100, sold: false}], rerolls: 0, spent: 0};
  assert.equal(Engine.shopBuy({...five, gold: 300}, plain, 0, 5).error, 'slots', 'remplacer la Négative par une Rune normale ne rentre pas : 6 Runes pour 5 places');
  assert.equal(Engine.shopBuy({...five, gold: 300}, plain, 0, 0).run.runes[0].id, 'midas');
  const shop = {items: [{id: 'midas', price: 100, ed: 'neg', sold: false}], rerolls: 0, spent: 0};
  assert.equal(Engine.shopBuy({...full, gold: 300}, shop, 0).run.runes.length, 6, 'achetée barre pleine, elle se pose au bout');
});

test('Éditions en boutique et en butin : rares, et le prix suit', () => {
  let shopEd = 0, lootEd = 0, items = 0;
  for (let seed = 1; seed <= 200; seed++) {
    for (const it of Engine.openShop({...run(), rng: seed}).shop.items) { items++; if (it.ed) { shopEd++; assert.equal(it.price, Engine.runeCost(it)); assert.ok(it.price <= 100); assert.ok(Runes.EDITIONS[it.ed]); } }
    lootEd += Object.keys(Engine.rollReward({...run(), rng: seed}, 'elite').reward.eds).length;
  }
  assert.ok(shopEd / items > .07 && shopEd / items < .22, `boutique : ${shopEd} sur ${items}`);
  assert.ok(lootEd > 15 && lootEd < 90, `butin : ${lootEd} sur 600`);
});

test('intérêts : +5 Or par tranche de 50 Or après une victoire, 25 au plus, rien après une défaite', () => {
  const won = gold => Engine.finishCombat(run({gold}), {...fight({gold}), over: 'win'});
  assert.deepEqual([won(0), won(49), won(50), won(149), won(250), won(900)].map(r => r.interest), [0, 0, 5, 10, 25, 25]);
  assert.equal(won(149).gold, 159);
  const lost = Engine.finishCombat(run({gold: 200}), {...fight({gold: 200}), over: 'lose'});
  assert.equal(lost.gold, 200);
});

test('chaque ennemi a un passif écrit dans les deux langues', () => {
  for (const [id, def] of Object.entries(Engine.ENEMIES)) {
    assert.ok(def.passive && def.passive.name.length === 2 && def.passive.desc.length === 2 && def.passive.desc.every(x => x.length > 20), id);
  }
});

test('Araignée : sa morsure empoisonne (−20 % de dégâts) jusqu’à la prochaine Parade ; bloquée, elle n’empoisonne pas', () => {
  const bitten = play(fight({}, 'araignee'), 'endTurn');
  assert.equal(bitten.state.player.poison, true);
  assert.equal(hits(play(bitten.state, 'basic').events)[0].dmg, Math.round(22 * .8));
  assert.equal(Engine.preview(bitten.state).basic.dmg, Math.round(22 * .8));
  const cured = play(bitten.state, 'parry');
  assert.equal(cured.state.player.poison, false);
  assert.ok(cured.events.some(e => e.t === 'cure'));
  assert.equal(hits(play(cured.state, 'basic').events)[0].dmg, 22);
  assert.equal(play(fight({}, 'araignee'), 'parry', 'endTurn').state.player.poison, false);
});

test('Colosse : briser toute sa Garde l’étourdit, il subit ×2 jusqu’à la fin du tour et saute son attaque', () => {
  const c = fight({}, 'colosse');
  assert.equal(c.enemy.guard, 22);
  const first = play(c, 'basic');
  assert.deepEqual([first.state.enemy.guard, first.state.enemy.stunned, first.state.enemy.hp], [0, true, c.enemy.hp]);
  assert.ok(first.events.some(e => e.t === 'break'));
  const second = play(first.state, 'basic');
  assert.equal(second.state.enemy.hp, c.enemy.hp - 44, '×2 dégâts');
  const after = play(second.state, 'endTurn');
  assert.equal(after.state.player.hp, c.player.hp, 'il n’attaque pas');
  assert.deepEqual([after.state.enemy.stunned, after.state.enemy.broken, after.state.enemy.guard], [false, false, 0]);
  assert.ok(after.events.some(e => e.t === 'stunned'));
  const next = play(after.state, 'endTurn');
  assert.equal(next.state.enemy.guard, 16, 'il reprend de la Garde au tour suivant');
  assert.ok(next.state.player.hp < c.player.hp);
  assert.equal(play(fight({}, 'golem'), 'endTurn', 'basic', 'basic').state.enemy.stunned, false, 'les autres ennemis ne sont pas étourdis');
});

test('Seigneur Givre-Fer : un dé gelé tous les 2 tours, pendant 1 tour, annoncé un tour avant', () => {
  const c = idle(fight({}, 'givrefer'));
  assert.equal(c.frozen, null);
  assert.equal(Engine.intentView(c).freezeNext, true);
  const t2 = play(c, 'volley');
  assert.ok(t2.state.frozen >= 0 && t2.state.frozen <= 4);
  assert.ok(t2.events.some(e => e.t === 'freeze' && e.die === t2.state.frozen));
  assert.equal(Engine.available(t2.state).frozen, t2.state.frozen);
  assert.equal(Engine.act(t2.state, {type: 'lock', k: t2.state.frozen}).error, 'frozen');
  /* le dé gelé garde sa face quand on relance tout le reste */
  const face = t2.state.hand[t2.state.frozen].f, again = play(t2.state, 'reroll');
  assert.equal(again.state.hand[t2.state.frozen].f, face);
  assert.equal(again.events[0].rolled[t2.state.frozen], false);
  const t3 = play(idle(t2.state), 'volley');
  assert.equal(t3.state.frozen, null);
  assert.ok(play(idle(t3.state), 'volley').state.frozen != null);
  const seen = new Set();
  for (let seed = 1; seed <= 60; seed++) seen.add(play({...c, rng: seed}, 'volley').state.frozen);
  assert.equal(seen.size, 5, 'les 5 dés peuvent geler');
});

test('Dévoreur : annonce au tour 3, Rune la plus à gauche éteinte pendant le tour 4 seulement', () => {
  const c = play(fight({runes: bar('tempo', 'surcharge')}, 'devoreur'), 'endTurn', 'endTurn').state;
  assert.equal(Engine.intentView(c).devour, true);
  const moved = Engine.act(c, {type: 'reorder', order: [1, 0, 2, 3]}).state, t4 = play(moved, 'endTurn').state;
  assert.deepEqual(t4.runes.map(r => r && !!r.off), [true, false, null, null]);
  assert.equal(t4.runes[0].id, 'surcharge', 'la Rune glissée à gauche est sacrifiée à la place');
  assert.ok(play(t4, 'endTurn').state.runes.every(r => !r || !r.off));
});

/* ---------- 10.5.36 : Pack 2, 24 nouvelles Runes ---------- */
const one = (id, extra = {}) => [{id, ...extra}, null, null, null];
const lastHit = out => hits(out.events).pop();

test('Pack 2 · critique : Œil de Faucon, Exécution, Scalpel, Dé du Destin', () => {
  assert.equal(Runes.evaluate(one('oeil'), {kind: 'damage', action: 'basic', base: 20}).critChance, .12);
  assert.equal(Runes.evaluate(one('oeil', {plus: true}), {kind: 'damage', action: 'basic', base: 20}).critChance, .18);
  const eye = fight({runes: one('oeil'), player: {...player(), familiar: 'damage'}});
  eye.player.critChance = 1;
  const struck = play(eye, 'basic');
  assert.equal(struck.state.fam.charges, 2, '1 point pour l’Attaque, 1 pour le critique');
  assert.equal(Runes.evaluate(one('execution'), {kind: 'damage', action: 'basic', base: 20, enemyHpPct: .34}).forceCrit, true);
  assert.equal(Runes.evaluate(one('execution'), {kind: 'damage', action: 'basic', base: 20, enemyHpPct: .5}).forceCrit, false, 'v12.15.1 : sous 50 %');
  assert.equal(Runes.evaluate(one('execution', {plus: true}), {kind: 'damage', action: 'basic', base: 20, enemyHpPct: .49}).forceCrit, true);
  const low = fight({runes: one('execution')}, 'chevalier');
  low.enemy.hp = Math.floor(low.enemy.maxHp * .3);
  assert.equal(lastHit(play(low, 'basic')).crit, true);
  assert.equal(lastHit(play(fight({runes: one('execution')}, 'chevalier'), 'basic')).crit, false);
  assert.equal(Runes.evaluate(one('scalpel', {n: 3}), {kind: 'damage', action: 'basic', base: 20}).critMult, 2.15);
  assert.equal(Runes.evaluate([{id: 'scalpel', n: 3}, {id: 'critique'}, null, null], {kind: 'damage', action: 'basic', base: 20}).critMult, 2.35, 'il s’ajoute au ×2,2 de Critique affûté');
  const cut = fight({runes: one('scalpel')}, 'chevalier');
  cut.player.critChance = 1;
  const two = play(cut, 'basic', 'basic');
  assert.equal(two.state.runes[0].n, 2);
  assert.deepEqual(hits(two.events).map(h => h.dmg), [44, Math.round(22 * 2.05)], 'le 2e critique profite déjà du 1er (v12.15.1 : +0,05×)');
  assert.equal(Engine.finishCombat(run({runes: one('scalpel')}), {...two.state, over: 'win'}).runes[0].n, 2, 'le compteur reste pour la run');
  assert.equal(dmg(one('destin'), {rolls: [.2]}), 60);
  assert.equal(dmg(one('destin', {plus: true}), {rolls: [.2]}), 80);
  const miss = Runes.evaluate(one('destin'), {kind: 'damage', action: 'basic', base: 20, rolls: [.5]});
  assert.deepEqual([miss.total, miss.nextCrit], [20, .2]);
  let wins = 0, bonus = 0;
  for (let seed = 1; seed <= 300; seed++) { const out = play({...fight({runes: one('destin')}, 'chevalier'), rng: seed}, 'basic'); if (lastHit(out).dmg === 66) wins++; else { assert.equal(out.state.destin, .2); bonus++; } }
  assert.ok(wins > 70 && wins < 130, `${wins} réussites sur 300`);
  assert.equal(wins + bonus, 300);
});

test('Pack 2 · alchimie : Alambic, Collectionneur, Érudit, Catalyseur', () => {
  const still = Engine.act(fight({runes: one('alambic')}, 'chevalier'), {type: 'potion', slot: 0});
  assert.equal(still.state.ap, 4, '+1 PA');
  assert.equal(lastHit(play(still.state, 'basic')).dmg, Math.round(22 * 1.25), 'v12.15.1 : +25 % par Potion');
  const twice = Engine.act({...still.state, potions: ['soin', null]}, {type: 'potion', slot: 0});
  assert.equal(lastHit(play(twice.state, 'basic')).dmg, Math.round(22 * 1.5), 'chaque Potion bue compte');
  /* v12.10.2 : ×1,12 par Relique, 6 Reliques comptées au plus ; un Collectionneur copié ou en double ne vaut que la moitié après le premier */
  assert.ok(Math.abs(dmg(one('collection'), {relics: 3}) - 20 * 1.12 ** 3) < 1e-9);
  assert.equal(dmg(one('collection'), {relics: 0}), 20);
  assert.ok(Math.abs(dmg(one('collection'), {relics: 9}) - 20 * 1.12 ** 6) < 1e-9, 'plafond à 6 Reliques');
  { const m = 1.12 ** 4, two = dmg(bar('collection', 'collection'), {relics: 4}), copied = dmg(bar('miroir', 'collection'), {relics: 4});
    assert.ok(Math.abs(two - 20 * m * (1 + (m - 1) * .5)) < 1e-9 && Math.abs(copied - two) < 1e-9, 'le 2e effet ne vaut que la moitié, en double comme en copie'); }
  assert.equal(lastHit(play(fight({runes: one('collection'), relics: ['jeton', 'bourse']}, 'chevalier'), 'basic')).dmg, Math.round(22 * 1.12 * 1.12));
  assert.ok(Math.abs(dmg(one('erudit'), {scrolls: 4}) - 20 * 1.2 ** 4) < 1e-9, 'v12.5 : ×1,2 par niveau');
  assert.equal(lastHit(play(fight({runes: one('erudit'), mastery: {parry: 2, skill: 1}}, 'chevalier'), 'basic')).dmg, Math.round(22 * 1.2 ** 3));
  let made = 0;
  for (let seed = 1; seed <= 200; seed++) { const c = Engine.startCombat({...run({runes: one('catalyseur')}), rng: seed}, 'golem', 1, {flat: true}); if (c.potions[1]) { made++; assert.ok(Engine.POTIONS[c.potions[1]]); } }
  assert.ok(made > 70 && made < 130, `${made} Potions créées sur 200`);
  assert.deepEqual(Engine.startCombat({...run({runes: one('catalyseur'), potions: ['soin', 'rage', 'bouclier']}), rng: 3}, 'golem', 1, {flat: true}).potions, ['soin', 'rage', 'bouclier'], 'ceinture pleine : rien');
  const strong = fight({runes: one('catalyseur'), potions: ['energie', 'rage']}, 'chevalier');
  strong.potions = ['energie', 'rage'];
  const drunk = Engine.act(Engine.act(strong, {type: 'potion', slot: 0}).state, {type: 'potion', slot: 1});
  assert.equal(drunk.state.ap, 3 + 3, 'Potion d’énergie : +3 PA au lieu de +2');
  assert.equal(lastHit(play(drunk.state, 'basic')).dmg, 22 * 3, 'Rage ×3 au lieu de ×2');
  const hurt = fight({runes: one('catalyseur'), potions: ['soin', 'bouclier']}, 'chevalier');
  hurt.potions = ['soin', 'bouclier']; hurt.player.hp = 1;
  const healed = Engine.act(Engine.act(hurt, {type: 'potion', slot: 0}).state, {type: 'potion', slot: 1}).state;
  assert.deepEqual([healed.player.hp, healed.player.shield], [1 + Math.round(hurt.player.maxHp * .35 * 1.5), Math.round(hurt.player.maxHp * .27 * 1.5)]);
});

/* v12.15 : l'Élan a été réécrit (Vague 2) ; ses tests sont dans rogue-wave2.test.js */
test('Pack 2 · tempo : Sablier Noir, Cascade, Horloge Infernale', () => {
  assert.equal(play(fight({runes: one('elan')}, 'chevalier'), 'basic', 'basic', 'basic', 'endTurn').state.ap, 3, 'v12.15 : l’Élan ne donne plus de Relance');
  const black = fight({runes: one('sablier_noir')}, 'chevalier');
  assert.equal(Engine.preview(black).weapon.cooldown, 1);
  const fired = play(black, 'weapon');
  assert.equal(lastHit(fired).dmg, Math.round(22 * 2.6 * 1.25));
  assert.equal(fired.state.weaponReadyTurn, 3);
  assert.equal(lastHit(play(black, 'basic')).dmg, 22, 'seulement l’Attaque d’arme');
  assert.equal(Engine.preview(fight({runes: [{id: 'sablier_noir'}, {id: 'sablier_noir'}, null, null], mastery: {weapon: 2}}, 'chevalier')).weapon.cooldown, 1, 'jamais moins de 1 tour');
  const flow = play(fight({runes: one('cascade')}, 'chevalier'), 'skill', 'basic');
  assert.equal(hits(flow.events).filter(h => h.action === 'basic').length, 3, 'v12.12 : Cascade rejoue l’Attaque 2 fois (1 avant)');
  assert.equal(flow.state.cascade, 0);
  assert.equal(hits(play(flow.state, 'endTurn', 'basic').events).length, 1, 'une seule fois');
  assert.equal(hits(play(fight({runes: [{id: 'cascade', plus: true}, {id: 'echo'}, null, null]}, 'chevalier'), 'skill', 'basic').events).filter(h => h.action === 'basic').length, 5, 'se cumule avec l’Écho (Cascade+ : 3 de plus)');
  const clock = fight({runes: one('horloge', {n: 3})}, 'chevalier');
  const ticks = play(clock, 'basic', 'basic', 'basic');
  assert.deepEqual(hits(ticks.events).map(h => h.dmg), [22, 55, 22], 'le 5e coup fait ×2,5');
  assert.equal(ticks.state.runes[0].n, 1);
  assert.equal(Engine.finishCombat(run({runes: one('horloge')}), {...ticks.state, over: 'win'}).runes[0].n, 1, 'compteur gardé entre les combats');
  const mirrored = play(fight({runes: [{id: 'miroir'}, {id: 'horloge', n: 4}, null, null]}, 'chevalier'), 'basic');
  assert.equal(lastHit(mirrored).dmg, Math.round(22 * 2.5 * 2.5), 'le Miroir sonne avec l’Horloge, sans avoir son propre compteur');
  assert.equal(mirrored.state.runes[0].n, undefined);
});

test('Pack 2 · sang : Berserk, Pacte de Sang, Frénésie, Cendre du Phénix', () => {
  assert.equal(dmg(one('berserk'), {missing: .4}), 28);
  assert.equal(dmg(one('berserk', {plus: true}), {missing: .4}), 32);
  assert.equal(dmg(one('berserk'), {missing: 0}), 20);
  const pact = fight({runes: one('pacte')}, 'chevalier'), cost = Math.round(pact.player.maxHp * .05);
  assert.deepEqual([pact.ap, pact.player.hp, pact.pacte], [4, pact.player.maxHp - cost, true], 'dès le 1er tour');
  assert.equal(lastHit(play(pact, 'basic')).dmg, Math.round(22 * 1.3));
  const next = play(pact, 'parry', 'endTurn');
  assert.ok(next.events.some(e => e.t === 'pacte' && e.cost === cost));
  assert.equal(next.state.ap, 4, '3 PA, +1 du Pacte');
  const dying = fight({runes: one('pacte')}, 'chevalier');
  dying.player.hp = 2;
  assert.equal(play(dying, 'parry', 'endTurn').state.player.hp, 1, 'jamais sous 1 PV');
  const fr = play(fight({runes: one('frenesie')}, 'loup'), 'endTurn');
  assert.equal(fr.state.runes[0].n, 2, 'le Loup mord deux fois : 2 pertes de PV');
  assert.equal(lastHit(play(fr.state, 'basic')).dmg, 22 + 8, 'v12.15.1 : +4 par perte de PV');
  assert.equal(play(fight({runes: one('frenesie')}, 'loup'), 'parry', 'endTurn').state.runes[0].n || 0, 0, 'tout bloquer ne compte pas');
  assert.equal(fight({runes: [{id: 'pacte'}, {id: 'frenesie'}, null, null]}, 'chevalier').runes[1].n, 1, 'le Pacte de Sang nourrit la Frénésie');
  const doomed = fight({runes: one('phenix')}, 'golem');
  doomed.player.hp = 1;
  const risen = play(doomed, 'endTurn', 'endTurn');
  assert.equal(risen.state.over, null);
  assert.equal(risen.state.player.hp, Math.round(doomed.player.maxHp * .4));
  assert.equal(risen.state.runes[0].on, true);
  assert.ok(risen.events.some(e => e.t === 'phenix'));
  assert.equal(lastHit(play(risen.state, 'basic')).dmg, 44, '×2 ensuite');
  const again = {...risen.state, player: {...risen.state.player, hp: 1, shield: 0}};
  assert.equal(play(again, 'endTurn', 'endTurn').state.over, 'lose', 'une seule fois par run');
  assert.equal(Engine.finishCombat(run({runes: one('phenix')}), {...risen.state, over: 'win'}).runes[0].on, true);
  assert.equal(dmg(one('phenix'), {}), 20, 'rien tant qu’elle n’a pas servi');
});

test('Pack 2 · économie : Banquier, Avarice, Client Fidèle, Couronne d’Or', () => {
  const won = (gold, runes = bar()) => Engine.finishCombat(run({gold, runes}), {...fight({gold, runes}), over: 'win'});
  assert.deepEqual([won(900, one('banquier')).interest, won(900, one('banquier')).interestCap, won(900).interest], [40, 40, 25]);
  assert.equal(won(900, one('banquier', {plus: true})).interest, 47, 'version + : plafond à 47');
  assert.equal(won(100, one('banquier')).interest, 10);
  assert.ok(Math.abs(dmg(one('avarice'), {gold: 110}) - 20 * 1.1 ** 4) < 1e-9, 'v12.15.1 : ×1,1 par tranche de 25 Or');
  assert.equal(dmg(one('avarice'), {gold: 24}), 20);
  const shop = Engine.openShop({...run({gold: 500, runes: one('client')}), rng: 5}).shop;
  let r = run({gold: 500, runes: one('client')});
  let out = Engine.shopReroll(r, shop);
  assert.equal(out.run.runes[0].n, 1, 'une relance compte');
  out = Engine.shopBuyPotion(out.run, out.shop, 0);
  out = Engine.shopBuyScroll(out.run, out.shop, 0);
  out = Engine.shopBuy(out.run, out.shop, 0);
  assert.equal(out.run.runes[0].n, 4);
  assert.equal(lastHit(play(Engine.startCombat(out.run, 'chevalier', 1, {flat: true}), 'basic')).dmg >= 22 + 20, true);
  assert.equal(dmg(one('client', {n: 3}), {}), 35);
  assert.equal(dmg(one('client', {n: 3, plus: true}), {scale: {d: 2}}), 20 + 48);
  assert.equal(Engine.shopSell(out.run, 1).run.runes[0].n, 4, 'vendre ne compte pas');
  const crown = won(0, one('couronne'));
  assert.deepEqual([crown.crown, crown.gold], [30, 30]);
  assert.equal(won(0, one('couronne', {plus: true})).gold, 45);
  const idle = Engine.leaveShop(run({runes: one('couronne')}), {spent: 49});
  assert.deepEqual([idle.crown, idle.run.runes[0].n], [true, 1]);
  assert.equal(Engine.leaveShop(run({runes: one('couronne')}), {spent: 50}).crown, false);
  assert.equal(Engine.leaveShop(run({runes: one('lame')}), {spent: 0}).crown, false);
  assert.equal(dmg(one('couronne', {n: 2}), {}), 24, 'v12.3 : +0,1× par Boutique quittée');
  assert.equal(dmg(one('couronne'), {}), 20);
});

test('Pack 2 · garde : Riposte Vive, Armure Vivante, Marteau-Bouclier, Cœur de Forge', () => {
  const rip = play(fight({runes: one('riposte')}, 'loup', 12), 'parry', 'endTurn');
  assert.equal(hits(rip.events).find(h => h.action === 'riposte').dmg, 44);
  assert.equal(rip.state.enemy.bleed, 8);
  assert.equal(hits(play(fight({runes: [{id: 'riposte'}, {id: 'contre'}, null, null]}, 'loup', 12), 'parry', 'endTurn').events).find(h => h.action === 'riposte').dmg, 110, 'se multiplie avec Contre-maître');
  const kept = play(fight({runes: one('armure')}, 'chevalier'), 'parry', 'parry', 'endTurn');
  assert.equal(kept.state.player.shield, 26, 'la moitié des 52 de Bouclier');
  assert.equal(play(fight({runes: one('armure', {plus: true})}, 'chevalier'), 'parry', 'parry', 'endTurn').state.player.shield, 39);
  assert.equal(play(fight({}, 'chevalier'), 'parry', 'parry', 'endTurn').state.player.shield, 0);
  const ham = play(fight({runes: one('marteau')}, 'loup'), 'parry', 'endTurn');
  assert.equal(ham.state.runes[0].n, 2, 'deux morsures entièrement bloquées');
  assert.equal(ham.state.stats.fullBlocks, 2);
  assert.equal(hits(play(ham.state, 'basic').events).pop().dmg, 22 + 6, '12.72.0 : +3 par coup bloqué (avant +6)');
  assert.equal(play(fight({runes: one('marteau')}, 'loup'), 'endTurn').state.runes[0].n || 0, 0);
  const forge = fight({runes: one('forgeron')}, 'chevalier');
  assert.equal(lastHit(play(forge, 'basic')).dmg, 22, 'sans Bouclier : rien');
  const guarded = play(forge, 'parry');
  assert.equal(guarded.state.player.shield, Math.round(26 * 1.25));
  assert.equal(lastHit(play(guarded.state, 'basic')).dmg, 33);
});

test('Pack 2 · déblocages des 6 épiques et valeurs affichées', () => {
  const r0 = run(), base = Engine.startCombat(r0, 'givrefer');
  const end = (over, extra = {}) => ({...base, turn: 9, over: 'win', ...extra, stats: {...base.stats, otherDmg: 10, ...over}});
  assert.deepEqual(Engine.unlocksFrom(r0, end({maxCritsTurn: 3})), ['destin']);
  assert.deepEqual(Engine.unlocksFrom(r0, end({potions: 2})), ['catalyseur']);
  assert.deepEqual(Engine.unlocksFrom(r0, end({}, {turn: 3})), ['horloge', 'cambrioleur']);
  assert.deepEqual(Engine.unlocksFrom(r0, end({}, {player: {...base.player, hp: 5}})), ['phenix']);
  assert.deepEqual(Engine.unlocksFrom(r0, end({}, {goldEarned: 300})), ['couronne']);
  assert.deepEqual(Engine.unlocksFrom(r0, end({fullBlocks: 3})), ['forgeron']);
  const crits = fight({}, 'chevalier'); crits.player.critChance = 1;
  assert.equal(play(crits, 'basic', 'basic', 'basic').state.stats.maxCritsTurn, 3);
  assert.equal(Engine.act(Engine.act({...fight({}, 'chevalier'), potions: ['soin', 'rage']}, {type: 'potion', slot: 0}).state, {type: 'potion', slot: 1}).state.stats.potions, 2);
  assert.match(Runes.status({id: 'scalpel', n: 4})[0], /\+0,2×/);
  assert.match(Runes.status({id: 'frenesie', n: 3}, {d: 2})[0], /\+24 dégâts/);
  assert.match(Runes.status({id: 'couronne', n: 2})[0], /×1,2/);
  assert.match(Runes.status({id: 'horloge', n: 3})[0], /3 \/ 5/);
  assert.match(Runes.status({id: 'phenix', on: true})[0], /utilisée/);
  assert.equal(Runes.status({id: 'lame'}), null);
  for (const id of Runes.STACKS) assert.ok(Runes.status({id})[1].length > 5, id);
});

test('Pack 2 · chaque Rune a une version + plus forte, et aucune ne casse un combat joué de bout en bout', () => {
  for (const d of Runes.CATALOG.slice(24)) {
    /* Sablier Éternel : sa version + demande moins de Relances (12 au lieu de 15), c'est bien un gain */
    /* Cambrioleur (v12.10.1) : sa version + ne coûte plus aucune Relance (0 au lieu de 1) */
    assert.ok(d.p > d.v || ['elan', 'sablier_eternel', 'cambrioleur'].includes(d.id), `${d.id} : la version + est plus forte`);
    /* v12.5 : les Runes à compteur (Dette d'Or, Couronne…) gardent n ; les autres l'ignorent */
    for (const plus of [false, true]) {
      const end = bot(Engine.startCombat({...Engine.newRun({seed: 4, player: HEROES.confirme}), runes: bar({id: d.id, plus, n: 2}, 'lame', 'plaie')}, 'golem', 1), true);
      assert.ok(end.over, d.id);
      assert.ok(Number.isFinite(end.enemy.hp) && Number.isFinite(end.player.hp) && Number.isFinite(end.ap), d.id);
    }
  }
});

/* ---------- 10.5.37 : Biomes ---------- */
const inBiome = (biome, over = {}) => ({...Engine.newRun({seed: over.seed || 7, player: over.player || player(), gold: over.gold || 0, biome}), ...over});

test('Biomes : 4 Biomes, Boss attitré, Aléatoire donne +25 Or et tire un des quatre', () => {
  assert.deepEqual(Object.keys(Engine.BIOMES), ['catacombes', 'givre', 'forge', 'neant']);
  for (const b of Object.values(Engine.BIOMES)) assert.ok(b.name[1] && b.rule[1] && b.desc[0].length > 20 && b.desc[1].length > 20);
  const boss = r => r.map.floors[r.map.floors.length - 1][0].enemy;
  for (let seed = 1; seed <= 12; seed++) {
    /* v12.11 : le Boss de l'étage 12 est tiré entre les 2 Boss du Biome */
    assert.ok(['blizzard', 'reine_givre'].includes(boss(Engine.newRun({seed, player: player(), biome: 'givre'}))));
    assert.ok(['titan_enclume', 'ignis'].includes(boss(Engine.newRun({seed, player: player(), biome: 'forge'}))));
    const v = Engine.newRun({seed, player: player(), biome: 'neant'});
    assert.ok(['archonte', 'leviathan'].includes(boss(v))); assert.deepEqual([v.map.boss, v.biome], [boss(v), 'neant']);
    assert.ok(MapGen.validate(v.map));
  }
  const classic = Engine.newRun({seed: 3, player: player()});
  assert.equal(classic.biome, 'catacombes');
  { const strip = m => ({...m, floors: m.floors.map(f => f.map(({curse, affix, ...n}) => n))});
    assert.deepEqual(strip(Engine.newRun({seed: 3, player: player(), biome: 'catacombes'}).map), MapGen.generate(3), 'les Catacombes ne changent rien à la carte (hors Malédiction du Boss, v12.11)'); }
  const seen = new Set();
  for (let seed = 1; seed <= 40; seed++) { const r = Engine.newRun({seed, player: player(), biome: 'random', gold: 10}); seen.add(r.biome); assert.equal(r.gold, 35); }
  assert.equal(seen.size, 4);
  assert.equal(Engine.newRun({seed: 1, player: player(), biome: 'inconnu'}).biome, 'catacombes');
});

test('Crypte de Givre : Bouclier au départ, −10 % de dégâts jusqu’à la 1re Parade du combat', () => {
  const c = Engine.startCombat(inBiome('givre'), 'chevalier', 1, {flat: true});
  assert.equal(c.player.shield, Math.round(c.player.maxHp * .15));
  assert.equal(hits(play(c, 'basic').events)[0].dmg, Math.round(22 * .9));
  assert.equal(Engine.preview(c).basic.dmg, Math.round(22 * .9));
  assert.equal(Engine.preview(c).parry.thaw, true);
  const warm = play(c, 'parry');
  assert.ok(warm.events.some(e => e.t === 'thaw'));
  assert.equal(hits(play(warm.state, 'basic').events)[0].dmg, 22);
  assert.equal(hits(play(warm.state, 'endTurn', 'basic').events).pop().dmg, 22, 'une seule Parade suffit pour tout le combat');
  assert.equal(Engine.startCombat(inBiome('catacombes'), 'chevalier', 1, {flat: true}).player.shield, 0);
});

test('Forge Abyssale : +15 % de dégâts pour le héros et pour les ennemis, un Parchemin de plus en Boutique', () => {
  const hot = Engine.startCombat(inBiome('forge'), 'loup', 1, {flat: true}), cold = Engine.startCombat(inBiome('catacombes'), 'loup', 1, {flat: true});
  assert.equal(hits(play(hot, 'basic').events)[0].dmg, Math.round(22 * 1.15));
  assert.equal(Engine.intentView(hot).dmg, Math.round(Engine.intentView(cold).dmg * 1.15));
  assert.equal(play(hot, 'endTurn').state.player.hp, hot.player.hp - Engine.intentView(hot).dmg * 2);
  assert.equal(Engine.openShop({...inBiome('forge'), rng: 4}).shop.scrolls.length, 3);
  assert.equal(Engine.openShop({...inBiome('givre'), rng: 4}).shop.scrolls.length, 2);
  assert.equal(Engine.BIOMES.forge.campHeal, .2);
});

test('Sanctuaire du Néant : Éditions 2 fois plus fréquentes, Fureur dès le tour 4 (v12.4)', () => {
  const count = biome => { let n = 0, all = 0; for (let seed = 1; seed <= 400; seed++) for (const it of Engine.openShop({...inBiome(biome), rng: seed}).shop.items) { all++; if (it.ed) n++; } return n / all; };
  const plain = count('catacombes'), voided = count('neant');
  assert.ok(voided > plain * 1.6 && voided < plain * 2.4, `${plain.toFixed(3)} puis ${voided.toFixed(3)}`);
  const loot = biome => { let n = 0; for (let seed = 1; seed <= 400; seed++) n += Object.keys(Engine.rollReward({...inBiome(biome), rng: seed}, 'elite').reward.eds).length; return n; };
  assert.ok(loot('neant') > loot('catacombes') * 1.5);
  const at = (biome, turn) => Engine.intentView({...Engine.startCombat(inBiome(biome, {player: HEROES.confirme}), 'chevalier', 3), turn, enemy: {...Engine.startCombat(inBiome(biome, {player: HEROES.confirme}), 'chevalier', 3).enemy, intent: {dmg: 42}}}).fury;
  assert.deepEqual([at('neant', 4), at('neant', 5), at('neant', 7), at('catacombes', 5), at('catacombes', 6)], [0, 15, 45, 0, 15]);
});

test('Biomes : les familles favorisées sortent plus souvent, en Boutique comme en récompense', () => {
  const share = (biome, fams) => { let hit = 0, all = 0;
    for (let seed = 1; seed <= 500; seed++) {
      for (const it of Engine.openShop({...inBiome(biome), rng: seed}).shop.items) { all++; if (fams.includes(Runes.get(it.id).arch)) hit++; }
      for (const id of Engine.rollReward({...inBiome(biome), rng: seed}, 'elite').reward.offer) { all++; if (fams.includes(Runes.get(id).arch)) hit++; }
    } return hit / all; };
  for (const [id, b] of Object.entries(Engine.BIOMES)) {
    if (!b.loot.length) continue;
    const base = share('catacombes', b.loot), boosted = share(id, b.loot);
    assert.ok(boosted > base + .06 && boosted < base + .22, `${id} : ${base.toFixed(3)} puis ${boosted.toFixed(3)}`);
  }
});

test('Biomes : un combat se joue de bout en bout dans chaque Biome, pour les trois héros', () => {
  for (const id of Object.keys(Engine.BIOMES)) for (const hero of Object.values(HEROES)) {
    const end = bot(Engine.startCombat({...Engine.newRun({seed: 3, player: hero, biome: id}), runes: bar('lame', 'plaie', 'sanguinaire')}, 'golem', 1), true);
    assert.equal(end.over, 'win', id);
  }
});

/* ---------- 10.5.38 : 12 étages, Gardien, Paliers, Reliques de Boss, 6 événements ---------- */

test('Gardien : une Élite renforcée, qui laisse le choix entre 3 Reliques de Boss différentes', () => {
  const r = {...Engine.newRun({seed: 5, player: HEROES.confirme}), rng: 5};
  const plain = Engine.startCombat(r, 'chevalier', 6), guard = Engine.startCombat(r, 'chevalier', 6, {guardian: true});
  assert.ok(Math.abs(guard.enemy.maxHp - plain.enemy.maxHp * Engine.TUNE.guardianHp) <= 1 && Engine.TUNE.guardianHp === 1.5, 'v12.10.2 : Gardien à ×1,5 PV');
  assert.equal(guard.guardian, true);
  for (let seed = 1; seed <= 60; seed++) {
    const {reward} = Engine.rollReward({...r, rng: seed}, 'guardian');
    assert.equal(reward.bossRelics.length, 3);
    assert.equal(new Set(reward.bossRelics).size, 3);
    assert.ok(reward.bossRelics.every(id => Engine.BOSS_RELICS.includes(id)));
    assert.equal(reward.relic, null, 'pas de Relique ordinaire en plus');
    assert.ok(reward.gold >= 75 && (reward.rune || reward.offer.length === 2));
  }
  const owned = Engine.rollReward({...r, rng: 3, relics: ['calice', 'sceau', 'maudite', 'ages']}, 'guardian').reward.bossRelics;
  assert.deepEqual(owned.sort(), ['coeurtitan', 'roi']);
  assert.equal(Engine.BOSS_RELICS.length, 6);
  for (let seed = 1; seed <= 200; seed++) {
    const shop = Engine.openShop({...r, rng: seed}).shop, loot = Engine.rollReward({...r, rng: seed}, 'elite').reward;
    assert.ok(!Engine.BOSS_RELICS.includes(shop.relic.id) && !Engine.BOSS_RELICS.includes(loot.relic), 'jamais en boutique ni sur une Élite');
  }
  for (const id of Engine.BOSS_RELICS) assert.ok(Engine.RELICS[id].name[1] && Engine.RELICS[id].desc[0].includes('Mais'), id);
});

test('Reliques de Boss : Calice de Sang Noir et Sceau du Vide', () => {
  const cup = Engine.addRelic(run({hp: 40}), 'calice');
  const c = Engine.startCombat(cup, 'chevalier', 1, {flat: true});
  assert.equal(c.ap, 4);
  assert.equal(play(c, 'endTurn').state.ap, 4, '+1 PA à chaque tour');
  assert.equal(Engine.finishCombat(cup, {...c, over: 'win'}).hp, 40, 'aucun soin après la victoire');
  assert.equal(Engine.campHeal(cup), 0);
  assert.equal(Engine.campHeal(run()), Math.round(run().player.maxHp * .5));
  assert.equal(Engine.eventChoose({...cup, rng: 2}, {id: 'braises'}, 'warm').run.hp, 40);
  const pot = Engine.act({...c, potions: ['soin', null]}, {type: 'potion', slot: 0});
  assert.ok(pot.state.player.hp > 40, 'les soins en combat marchent toujours');
  const base = run({runes: ['echo', 'lame', 'plaie', 'tempo', 'titan'].map(id => ({id}))}), seal = Engine.addRelic(base, 'sceau');
  assert.equal(seal.runes.length, 6, 'v12.5 : 5 emplacements, +1 avec le Sceau du Vide');
  assert.equal(seal.player.maxHp, Math.round(base.player.maxHp * .8));
  assert.equal(seal.hp, seal.player.maxHp);
  const five = Engine.addRune(seal, 'surcharge');
  assert.equal(five.runes[5].id, 'surcharge');
  assert.equal(Engine.addRune(five, 'critique'), null);
  assert.equal(Engine.addRune(five, 'critique', false, 'neg').runes.length, 7);
  assert.equal(Engine.addRune(Engine.addRune(five, 'critique', false, 'neg'), 'midas', false, 'neg').runes.length, 8, 'v12.8 : chaque Négative ajoute sa place');
  assert.equal(Engine.shopSell(five, 0).run.runes.length, 6, 'l’emplacement du Sceau reste');
  assert.equal(Engine.fitRunes(seal, [...seal.runes]).length, 6);
  assert.equal(Engine.startCombat(five, 'chevalier', 1, {flat: true}).runes.length, 6);
  assert.equal(Engine.intentView(Engine.startCombat(seal, 'loup', 1)).dmg, Engine.intentView(Engine.startCombat(base, 'loup', 1)).dmg, 'les ennemis ne frappent pas moins fort');
});

test('Reliques de Boss : Bourse du Marchand Maudit et Cœur de Titan', () => {
  const rich = {...Engine.addRelic(run({gold: 200}), 'maudite'), rng: 6}, plain = {...run({gold: 200}), rng: 6};
  assert.equal(Engine.rollReward(rich, 'combat').reward.gold, Math.round(Engine.rollReward(plain, 'combat').reward.gold * 1.5));
  assert.equal(Engine.finishCombat(rich, {...Engine.startCombat(rich, 'loup'), over: 'win'}).interest, 30, '20 Or d’intérêts, +50 %');
  const a = Engine.openShop(rich).shop, b = Engine.openShop(plain).shop;
  assert.deepEqual(a.items.map(i => i.price), b.items.map(i => Math.round(i.price * 1.2)));
  assert.deepEqual([a.potions[0].price, a.relic.price, a.scrolls[0].price], [Math.round(b.potions[0].price * 1.2), Math.round(b.relic.price * 1.2), Math.round(b.scrolls[0].price * 1.2)]);
  const base = run({hp: 100}), big = Engine.addRelic(base, 'coeurtitan');
  assert.deepEqual([big.player.maxHp, big.hp], [Math.round(base.player.maxHp * 1.35), 100 + Math.round(base.player.maxHp * 1.35) - base.player.maxHp]);
  const c = Engine.startCombat({...big, bonuses: {cardio: true}}, 'chevalier', 1, {flat: true});
  assert.equal(play(c, 'parry').state.player.shield, Math.round(26 * 1.15));
  /* v11 : la contrepartie du Cœur de Titan est 1 Relance de moins à chaque tour */
  const plainFight = Engine.startCombat(base, 'chevalier', 1, {flat: true}), titanFight = Engine.startCombat(big, 'chevalier', 1, {flat: true});
  assert.deepEqual([plainFight.rolls, titanFight.rolls, c.rolls], [2, 1, 2], 'le bonus cardio rend la Relance au tour 1');
  assert.equal(play(idle(titanFight), 'volley').state.rolls, 1);
  assert.match(Engine.RELICS.coeurtitan.desc[0], /1 Relance de moins/);
  assert.equal(Engine.preview(play(c, 'endTurn').state).cost.basic, 1, 'le compte repart à chaque tour');
});

test('Reliques de Boss : Sablier des Âges et Lame Brisée du Roi', () => {
  const ages = {...run({runes: [{id: 'frenesie'}, {id: 'horloge'}, {id: 'client'}, {id: 'couronne'}]}), relics: ['ages']};
  const hurt = play(Engine.startCombat(ages, 'golem', 1, {flat: true}), 'endTurn', 'endTurn');
  assert.equal(hurt.state.runes[0].n, 2, 'Frénésie : +2 au lieu de +1');
  const clock = play(Engine.startCombat(ages, 'chevalier', 1, {flat: true}), 'basic', 'basic', 'basic');
  assert.equal(clock.state.runes[1].n, 1, '3 coups comptent pour 6 : l’Horloge a sonné et repart de 1');
  assert.equal(hits(clock.events)[2].dmg > hits(clock.events)[0].dmg * 2, true);
  const shop = Engine.openShop({...ages, gold: 300, rng: 4}).shop;
  assert.equal(Engine.shopReroll({...ages, gold: 300}, shop).run.runes[2].n, 2);
  assert.equal(Engine.leaveShop(ages, {spent: 0}).run.runes[3].n, 2);
  const fury = (r, turn) => Engine.intentView({...Engine.startCombat({...r, player: HEROES.confirme, hp: 999}, 'chevalier', 3), turn}).fury;
  assert.deepEqual([fury(ages, 4), fury(ages, 5), fury(run(), 5), fury(run(), 6)], [0, 15, 0, 15]);
  const king = {...run(), relics: ['roi', 'egide'], biome: 'givre'}, c = Engine.startCombat(king, 'loup', 1, {flat: true});
  assert.equal(c.player.shield, 0, 'ni Égide ni Froid Mordant : 0 Bouclier');
  assert.equal(hits(play(c, 'parry', 'basic').events)[0].dmg, Math.round(22 * 1.25));
  const parried = play(c, 'parry', 'parry', 'endTurn');
  assert.equal(parried.state.player.hp, c.player.hp, 'tout est bloqué');
  assert.equal(parried.events.some(e => e.t === 'perfectParry'), false, 'mais pas de Parade parfaite');
  assert.equal(parried.state.ap, 3);
  assert.equal(Engine.preview(c).noPerfect, true);
});

test('Paliers (refonte v12.11) : chaque Palier ajoute une vraie règle, l’Or de combat monte de 7 % par Palier (v12.15.2 ; 5 % depuis la v12.12)', () => {
  assert.deepEqual(Engine.tierMods(1), {tier: 1, hp: 1, dmg: 1, heal: 1, reroll: 1, price: 1, fury: 0, big: 1, eternal: 0, bossRoll: 0, curse2: 0, gold: 1});
  const m = Engine.tierMods(10);
  assert.deepEqual([m.hp, m.dmg, m.heal, m.reroll, m.price, m.fury, m.big, m.eternal, m.bossRoll, m.curse2].map(x => Math.round(x * 100) / 100), [1.3, 1.2, .6, 1.25, 1.15, 2, 1.15, .25, 1, 1]); /* 12.67.0 : Paliers 2 à 4 plus marqués (PV +20 % puis +10 %, dégâts +15 % puis +5 %) */
  assert.ok(Math.abs(m.gold - 1.63) < 1e-9, 'v12.15.2 : ×1,63 au Palier 10');
  assert.equal(Engine.tierMods(99).tier, 10);
  assert.equal(Engine.tierMods(undefined).tier, 1);
  for (let t = 2; t <= 10; t++) assert.ok(Engine.TIER_STEPS[t].text[0].length > 8 && Engine.TIER_STEPS[t].text[1].length > 8);
  const at = tier => Engine.newRun({seed: 5, player: HEROES.confirme, tier});
  assert.equal(at(4).tier, 4);
  const hp = (tier, enemy) => Engine.startCombat(at(tier), enemy, 3).enemy.maxHp, hit = tier => Engine.intentView(Engine.startCombat(at(tier), 'loup', 3, {duel: false})).dmg;
  assert.ok(Math.abs(hp(2, 'loup') / hp(1, 'loup') - 1.2) < .01);
  assert.ok(Math.abs(hp(10, 'loup') / hp(1, 'loup') - 1.3) < .01, 'PV : +20 % au Palier 2, +10 % au Palier 4, rien après');
  assert.ok(Math.abs(hp(10, 'chevalier') / hp(1, 'chevalier') - 1.3 * 1.15) < .01, 'Palier 10 : Élites, Gardien et Boss à +15 %');
  assert.equal(hit(2), hit(1));
  assert.ok(Math.abs(hit(3) / hit(1) - 1.15) < .03 && Math.abs(hit(10) / hit(1) - 1.2) < .03);
  assert.equal(Engine.campHeal(at(5)), Math.round(at(5).player.maxHp * .5)); assert.equal(Engine.campHeal(at(6)), Math.round(at(6).player.maxHp * .5 * .6));
  const won = tier => { const r = {...at(tier), hp: 10}; return Engine.finishCombat(r, {...Engine.startCombat(r, 'loup'), over: 'win'}).hp; };
  assert.equal(won(6), 10 + Math.round(at(6).player.maxHp * .15 * .6));
  const s5 = Engine.openShop({...at(5), rng: 3}).shop, s1 = Engine.openShop({...at(1), rng: 3}).shop;
  assert.deepEqual([Engine.rerollCost(s1), Engine.rerollCost(s5)], [5, 6], 'Palier 5 : relance 25 % plus chère');
  assert.equal(Engine.rerollCost({...s5, rerolls: 2}), Math.round(Engine.rerollCost({...s1, rerolls: 2}) * 1.25));
  assert.deepEqual(Engine.openShop({...at(9), rng: 3}).shop.items.map(i => i.price), s1.items.map(i => Math.round(i.price * 1.15)), 'Palier 9 : prix +15 %');
  assert.deepEqual(Engine.openShop({...at(8), rng: 3}).shop.items.map(i => i.price), s1.items.map(i => i.price));
  const fury = (tier, turn) => Engine.intentView({...Engine.startCombat(at(tier), 'chevalier', 3), turn}).fury;
  assert.deepEqual([fury(6, 5), fury(7, 5), fury(7, 4)], [0, 30, 15], 'v12.12 : Palier 7, Fureur 2 tours plus tôt');
  assert.equal(Engine.rollReward({...at(6), rng: 2}, 'combat').reward.gold, Math.round(Engine.rollReward({...at(1), rng: 2}, 'combat').reward.gold * 1.35), 'Palier 6 : +35 % d’Or de combat (v12.15.2 : 7 % par Palier)');
});

test('Événements : Fontaine d’Éther, Stèle des Anciens, Marchand d’Ombres', () => {
  const base = {...run({hp: 50, gold: 200}), rng: 9}, max = base.player.maxHp;
  const drink = Engine.eventChoose(base, {id: 'fontaine'}, 'drink');
  assert.deepEqual([drink.run.hp, drink.run.nextAp, drink.result.heal], [50 + Math.round(max * .4), 1, Math.round(max * .4)]);
  const c = Engine.startCombat(drink.run, 'loup', 1, {flat: true});
  assert.equal(c.ap, 4);
  assert.equal(play(c, 'endTurn').state.ap, 4, '+1 PA pendant tout le combat suivant');
  assert.equal(Engine.finishCombat(drink.run, {...c, over: 'win'}).nextAp, 0, 'un seul combat');
  const smash = Engine.eventChoose({...base, potions: [null, null]}, {id: 'fontaine'}, 'smash');
  assert.deepEqual([smash.run.hp, smash.run.gold, smash.run.potions.filter(Boolean).length], [50 - Math.round(max * .1), 225, 1]);
  assert.equal(Engine.eventChoose({...base, hp: 5}, {id: 'fontaine'}, 'smash').error, 'hp');
  let won = 0, lost = 0;
  for (let seed = 1; seed <= 200; seed++) { const out = Engine.eventChoose({...base, rng: seed}, {id: 'stele'}, 'pray');
    if (out.result.type === 'rune') { won++; assert.equal(Runes.get(out.result.rune).rarity, 'rare'); assert.equal(out.run.hp, 50); } else { lost++; assert.equal(out.run.hp, Math.max(1, 50 - Math.round(max * .25))); } }
  assert.ok(won > 75 && lost > 75, `${won} Runes, ${lost} blessures`);
  assert.equal(Engine.eventChoose({...base, hp: 3}, {id: 'stele'}, 'pray').run.hp >= 1, true, 'la prière ne tue pas');
  const carved = Engine.eventChoose(base, {id: 'stele'}, 'engrave');
  assert.equal(Object.values(carved.run.mastery).reduce((a, n) => a + n, 0), 1);
  assert.equal(carved.run.mastery[carved.result.action], 1);
  const rolled = Engine.rollEvent({...base, rng: 1});
  let offer = null;
  for (let seed = 1; seed <= 80 && !offer; seed++) { const e = Engine.rollEvent({...base, rng: seed}).event; if (e.id === 'ombres') offer = e; }
  assert.equal(offer.offer.kind, 'relic');
  assert.equal(offer.offer.price, Math.round(Engine.RELICS[offer.offer.id].price * .7));
  const deal = Engine.eventChoose(base, offer, 'deal');
  assert.deepEqual([deal.run.relics, deal.run.gold, deal.run.shopDebt], [[offer.offer.id], 200 - offer.offer.price, 15]);
  assert.equal(Engine.eventChoose({...base, gold: 10}, offer, 'deal').error, 'gold');
  const toll = Engine.shopToll(deal.run);
  assert.deepEqual([toll.toll, toll.run.gold, toll.run.shopDebt], [15, deal.run.gold - 15, 0]);
  assert.equal(Engine.shopToll({...base, gold: 4, shopDebt: 15}).run.gold, 0);
  assert.equal(Engine.shopToll(base).toll, 0);
  let runeOffer = null;
  for (let seed = 1; seed <= 200 && !runeOffer; seed++) { const e = Engine.rollEvent({...base, relics: [...Engine.SHOP_RELICS], rng: seed}).event; if (e.id === 'ombres') runeOffer = e; }
  assert.equal(runeOffer.offer.kind, 'rune');
  assert.equal(Engine.eventChoose(base, runeOffer, 'deal').run.runes[0].id, runeOffer.offer.id);
  assert.ok(rolled.event.id);
});

test('Événements : Coffre de l’Alchimiste, Tome Interdit, Carrefour des Braises', () => {
  const base = {...run({hp: 50, gold: 10, runes: bar('lame', 'plaie'), potions: [null, null]}), rng: 4}, max = base.player.maxHp;
  const open = Engine.eventChoose(base, {id: 'coffre'}, 'open');
  assert.deepEqual([open.run.potions.filter(Boolean).length, open.run.hp, open.result.potions.length], [2, 50 - Math.round(max * .12), 2]);
  assert.equal(Engine.eventChoose({...base, potions: ['soin', 'rage', null]}, {id: 'coffre'}, 'open').result.potions.length, 1, 'une seule place : une seule Potion');
  assert.equal(Engine.eventChoose({...base, hp: 2}, {id: 'coffre'}, 'open').run.hp, 1);
  assert.equal(Engine.eventChoose(base, {id: 'coffre'}, 'disarm').run.gold, 55);
  const read = Engine.eventChoose(base, {id: 'tome'}, 'read');
  assert.equal(read.run.hp, 50 - Math.round(max * .15));
  assert.deepEqual(read.run.runes.filter(Boolean).map(r => r.b || 0).sort(), [0, 25]);
  assert.equal(Engine.eventChoose({...base, runes: bar()}, {id: 'tome'}, 'read').error, 'none');
  assert.equal(Engine.eventChoose({...base, hp: 10}, {id: 'tome'}, 'read').error, 'hp');
  const burn = Engine.eventChoose(base, {id: 'tome'}, 'burn');
  assert.equal(burn.run.gold, 40);
  assert.ok(['skill', 'weapon'].includes(burn.result.action) && burn.run.mastery[burn.result.action] === 1);
  assert.equal(Engine.eventChoose(base, {id: 'braises'}, 'warm').run.hp, 50 + Math.round(max * .2));
  const sharp = Engine.eventChoose({...base, runes: [null, {id: 'tempo'}, {id: 'lame'}, null]}, {id: 'braises'}, 'sharpen');
  assert.deepEqual(sharp.run.runes[1], {id: 'tempo', b: 10}, 'la Rune la plus à gauche');
  assert.equal(dmg([{id: 'tempo', b: 10}, null, null, null], {}), 30, 'la gravure s’ajoute à chaque coup, même si la Rune ne se déclenche pas');
  assert.equal(dmg([{id: 'tempo', b: 35}, {id: 'surcharge', b: 10}, null, null], {scale: {d: 2}}), 20 + 70 + 20);
  const fought = Engine.startCombat(sharp.run, 'chevalier', 1, {flat: true});
  assert.equal(hits(play(fought, 'basic').events)[0].dmg, 32);
  assert.equal(Engine.finishCombat(sharp.run, {...fought, over: 'win'}).runes[1].b, 10, 'gardée pour toute la run');
  assert.equal(Engine.eventChoose({...base, runes: bar()}, {id: 'braises'}, 'sharpen').error, 'none');
});

test('carte longue : une run complète de 12 étages se joue du début à la fin avec un bot', () => {
  for (const seed of [2, 9]) {
    let r = {...Engine.newRun({seed, player: HEROES.confirme}), runes: bar(rune('lame', true), 'plaie', rune('sanguinaire', true), 'hemorragie')};
    let node = null, fights = 0;
    for (let floor = 1; floor <= 12; floor++) {
      node = MapGen.choices(r.map, node ? node.id : null)[0];
      assert.equal(node.floor, floor);
      if (!node.enemy) continue;
      const end = bot(Engine.startCombat({...r, hp: r.player.maxHp}, node.enemy, floor, {guardian: node.type === 'guardian'}), true);
      assert.ok(end.over, `étage ${floor}`);
      fights++;
    }
    assert.equal(node.type, 'boss');
    assert.ok(fights >= 4);
  }
});

/* ---------- 10.5.40 : économie, Runes de position ---------- */

/* v12.15.1 : l'Écho Runique rejoue la Rune de GAUCHE (avant : la droite, comme le Miroir en moins bien) */
test('Écho Runique : rejoue la Rune de gauche à 75 % (100 % en version +), à sa propre place dans la barre', () => {
  assert.equal(dmg([{id: 'titan'}, {id: 'repeteur'}, null, null], {}), 20 * 2 * 1.75, 'le vrai ×2, puis ×2 rejoué à 75 % = ×1,75');
  assert.equal(dmg([{id: 'titan'}, {id: 'repeteur', plus: true}, null, null], {}), 20 * 2 * 2);
  assert.equal(dmg([{id: 'surcharge'}, {id: 'repeteur'}, null, null], {hitsThisTurn: 2}), 20 + 24 + 18, '+24 rejoué à 75 % = +18');
  assert.equal(dmg([{id: 'repeteur'}, {id: 'titan'}, null, null], {}), 40, 'rien à sa gauche : aucun effet');
  assert.equal(dmg([{id: 'titan'}, null, {id: 'repeteur'}, null], {}), 40, 'il faut la Rune JUSTE à gauche');
  assert.equal(dmg([{id: 'titan'}, {id: 'repeteur'}, {id: 'repeteur'}, null], {}), 20 * 2 * 1.75, 'deux Échos ne s’enchaînent pas');
  assert.equal(dmg([{id: 'tempo'}, {id: 'repeteur'}, null, null], {}), 20, 'une Rune qui ne se déclenche pas n’est pas rejouée non plus');
  const res = Runes.evaluate([{id: 'critique'}, {id: 'repeteur'}, null, null], {kind: 'damage', action: 'basic', base: 20});
  assert.ok(Math.abs(res.critChance - .2625) < 1e-9, '+15 % de critique rejoué à 75 %');
  const steps = Runes.evaluate([{id: 'titan'}, {id: 'repeteur'}, null, null], {kind: 'damage', action: 'basic', base: 20}).steps;
  assert.deepEqual(steps.map(s => [s.slot, s.id, s.value, !!s.echo]), [[0, 'titan', 2, false], [1, 'titan', 1.75, true]], 'le badge de l’Écho saute sur l’Écho');
  assert.equal(dmg([{id: 'titan'}, {id: 'repeteur', ed: 'or'}, null, null], {}), 20 * 2 * 1.75 + 20, 'son Édition s’applique après l’écho');
  const c = fight({runes: [{id: 'titan'}, {id: 'repeteur'}, null, null]}, 'chevalier');
  assert.equal(hits(play(c, 'basic').events)[0].dmg, 77, 'v12.5 : 22 × 1,75 × 2');
  assert.equal(play(c, 'basic').events.filter(e => e.t === 'titan').length, play(fight({runes: [{id: 'titan'}, null, null, null]}, 'chevalier'), 'basic').events.filter(e => e.t === 'titan').length, 'le coût du Titan n’est payé qu’une fois');
});

test('Amplificateur : ×1,35 s’il a une voisine à gauche, +15 % de critique s’il en a une à droite', () => {
  const ev = slots => Runes.evaluate(slots, {kind: 'damage', action: 'basic', base: 20});
  assert.deepEqual([ev([{id: 'tempo'}, {id: 'ampli'}, null, null]).total, ev([{id: 'tempo'}, {id: 'ampli'}, null, null]).critChance], [27, 0]);
  assert.deepEqual([ev([{id: 'ampli'}, {id: 'tempo'}, null, null]).total, ev([{id: 'ampli'}, {id: 'tempo'}, null, null]).critChance], [20, .15]);
  const both = ev([{id: 'tempo'}, {id: 'ampli'}, {id: 'tempo'}, null]);
  assert.deepEqual([both.total, both.critChance], [27, .15]);
  assert.deepEqual([ev([{id: 'ampli'}, null, {id: 'tempo'}, null]).total, ev([{id: 'ampli'}, null, {id: 'tempo'}, null]).critChance], [20, 0], 'seule, elle ne fait rien');
  const plus = ev([{id: 'tempo'}, {id: 'ampli', plus: true}, {id: 'tempo'}, null]);
  assert.deepEqual([plus.total, plus.critChance], [30, .22]);
  assert.equal(Runes.get('ampli').locked, true);
  const five = {...Engine.startCombat(run({runes: [{id: 'lame'}, {id: 'plaie'}, {id: 'tempo'}, {id: 'echo'}, {id: 'titan'}, {id: 'midas', ed: 'neg'}]}), 'golem'), turn: 9, over: 'win'};
  assert.ok(Engine.unlocksFrom(run(), five).includes('ampli'), 'v12.5 : 6 Runes dans la barre à la victoire');
});

test('Scellés d’Édition : un par boutique, posé sur une Rune sans Édition', () => {
  const seen = new Set();
  for (let seed = 1; seed <= 60; seed++) { const seal = Engine.openShop({...run(), rng: seed}).shop.seal; seen.add(seal.ed); assert.equal(seal.price, {or: 60, prisme: 70, neg: 80}[seal.ed]); }
  assert.deepEqual([...seen].sort(), ['neg', 'or', 'prisme']);
  const base = run({gold: 400, runes: [{id: 'lame'}, {id: 'plaie', ed: 'or'}, {id: 'tempo'}, {id: 'echo'}, {id: 'titan'}]});
  const shop = {...Engine.openShop({...base, rng: 3}).shop, seal: {ed: 'prisme', price: 140, sold: false}};
  const out = Engine.shopBuySeal(base, shop, 0);
  assert.deepEqual([out.run.runes[0], out.run.gold, out.shop.seal.sold, out.shop.spent], [{id: 'lame', ed: 'prisme'}, 260, true, 140]);
  assert.equal(Engine.shopBuySeal(base, shop, 1).error, 'slot', 'pas sur une Rune qui a déjà une Édition');
  assert.equal(Engine.shopBuySeal({...base, gold: 100}, shop, 0).error, 'gold');
  assert.equal(Engine.shopBuySeal(out.run, out.shop, 2).error, 'sold');
  const neg = Engine.shopBuySeal(base, {...shop, seal: {ed: 'neg', price: 160, sold: false}}, 3);
  assert.equal(neg.run.runes.length, 6, 'un Scellé Négatif ouvre un 6e emplacement');
  assert.equal(Engine.openShop({...Engine.newRun({seed: 1, player: player(), tier: 8}), rng: 3}).shop.seal.price % 1, 0);
  assert.ok(Engine.openShop({...Engine.newRun({seed: 1, player: player(), tier: 8}), rng: 3}).shop.seal.price > 65, 'le Palier 8 monte aussi le prix des Scellés');
});

test('vendre une Relique en boutique, Épurer une Rune au Feu de camp', () => {
  const base = Engine.addRelic(Engine.addRelic(run({hp: 100, gold: 10}), 'coeur'), 'jeton'), hp0 = run().player.maxHp;
  const sold = Engine.shopSellRelic(base, 'jeton');
  assert.deepEqual([sold.run.relics, sold.run.gold, sold.gold], [['coeur'], 10 + 27, 27], 'v12.4 : la moitié du prix de Boutique (55 Or)');
  const heart = Engine.shopSellRelic(base, 'coeur');
  assert.deepEqual([heart.run.player.maxHp, heart.run.gold], [hp0, 10 + 33], 'vendre le Cœur de pierre rend ses PV max');
  assert.equal(Engine.shopSellRelic(base, 'egide').error, 'relic');
  assert.equal(Engine.shopSellRelic(Engine.addRelic(base, 'calice'), 'calice').error, 'relic', 'une Relique de Boss ne se vend pas');
  assert.equal(Engine.relicValue('roi'), 0);
  const r = run({hp: 50, runes: bar('lame', 'plaie')}), clean = Engine.purge(r, 0);
  assert.deepEqual(clean.runes.map(x => x && x.id), ['plaie', null, null, null, null], 'v12.9.2 : pas de trou dans la barre');
  assert.deepEqual([clean.player.maxHp, clean.hp], [Math.round(r.player.maxHp * 1.06), 50 + Math.round(r.player.maxHp * 1.06) - r.player.maxHp]);
  assert.equal(Engine.purge(r, 3), null);
  assert.equal(Engine.intentView(Engine.startCombat(clean, 'loup', 1)).dmg, Engine.intentView(Engine.startCombat(r, 'loup', 1)).dmg);
  const five = run({runes: [{id: 'lame'}, {id: 'plaie'}, {id: 'tempo'}, {id: 'echo'}, {id: 'titan'}, {id: 'midas', ed: 'neg'}]});
  assert.equal(Engine.purge(five, 5).runes.length, 5);
  assert.equal(Engine.purge(five, 0).runes.length, 6);
});

test('choix payants en salle Mystère : Colporteur de Runes et offrande à la Stèle', () => {
  const base = {...run({gold: 100, runes: bar('lame', rune('plaie', true))}), rng: 6};
  let rare = 0, epic = 0;
  for (let seed = 1; seed <= 200; seed++) { const out = Engine.eventChoose({...base, rng: seed}, {id: 'colporteur'}, 'buyrune'); assert.equal(out.run.gold, 35); assert.equal(out.result.type, 'rune'); Runes.get(out.result.rune).rarity === 'epic' ? epic++ : rare++; }
  assert.ok(epic > 35 && epic < 90 && rare > 110, `${rare} rares, ${epic} épiques`);
  assert.equal(Engine.eventChoose({...base, gold: 64}, {id: 'colporteur'}, 'buyrune').error, 'gold');
  const polished = Engine.eventChoose(base, {id: 'colporteur'}, 'polish');
  assert.deepEqual([polished.run.runes[0], polished.run.gold, polished.result.rune], [{id: 'lame', plus: true}, 55, 'lame']);
  assert.equal(Engine.eventChoose({...base, runes: bar(rune('plaie', true))}, {id: 'colporteur'}, 'polish').error, 'none');
  const offer = Engine.eventChoose(base, {id: 'stele'}, 'offer');
  assert.deepEqual([offer.run.gold, offer.run.hp, Runes.get(offer.result.rune).rarity], [35, base.hp, 'rare'], 'payer : la Rune rare est garantie, sans risque');
  assert.equal(Engine.eventChoose({...base, gold: 0}, {id: 'stele'}, 'offer').error, 'gold');
  assert.deepEqual(Engine.eventOptions(base, {id: 'colporteur'}).map(o => o.key), ['buyrune', 'polish', 'leave']);
});

test('Or total de la run : chaque victoire ajoute l’Or du combat, les intérêts et la Couronne', () => {
  const r = run({gold: 100, runes: bar('couronne')}), c = {...Engine.startCombat(r, 'loup'), goldEarned: 12, over: 'win'};
  const next = Engine.finishCombat(r, c);
  assert.equal(next.goldTotal, 12 + 10 + 30);
  assert.equal(Engine.finishCombat(next, {...Engine.startCombat(next, 'loup'), over: 'win'}).goldTotal, 52 + next.gold - next.gold + Engine.finishCombat(next, {...Engine.startCombat(next, 'loup'), over: 'win'}).interest + 30);
});

/* ---------- 10.5.41 : musiques ---------- */
test('musique : les 5 pistes annoncées existent dans assets/audio, en MP3 léger, et rien ne traîne en trop', () => {
  const fs = require('node:fs'), path = require('node:path');
  const src = fs.readFileSync(path.join(__dirname, '..', 'rogue-music.js'), 'utf8');
  const tracks = Object.fromEntries([...src.match(/const TRACKS = \{(.*?)\};/s)[1].matchAll(/(\w+): '([^']+)'/g)].map(m => [m[1], m[2]]));
  assert.deepEqual(tracks, {calm: 'music_run', camp: 'music_run', fight: 'music_run', elite: 'music_run', guardian: 'music_run', boss: 'music_run', victory: 'music_victoire'});
  /* v12.7 : un seul thème pour la run, coloré selon l'écran : plus discret et plus feutré au calme, tel quel en combat, un peu plus présent sous tension */
  global.document = undefined; const Music = require('../rogue-music.js'), T = Music.TONE;
  assert.deepEqual(Object.keys(T).sort(), Object.keys(tracks).sort());
  assert.ok(T.calm === T.camp && T.elite === T.guardian && T.guardian === T.boss);
  assert.deepEqual(T.fight, {gain: 1, cut: 18000, lift: 0, bass: 0});
  assert.deepEqual(T.calm, {gain: .48, cut: 1400, lift: 0, bass: 0}, 'v12.7.1 : calme nettement plus feutré');
  assert.ok(T.boss.gain > 1 && T.boss.gain <= 1.12 && T.boss.lift >= 3.5 && T.boss.lift <= 4.5 && T.boss.bass >= 2 && T.boss.bass <= 3.5 && T.boss.cut >= T.fight.cut, 'tension : perceptible, jamais agressive');
  assert.ok(/createDynamicsCompressor/.test(src) && /lim\.threshold\.value = -3/.test(src), 'un limiteur protège la sortie de la musique');
  assert.equal(Music.DUCK, .45);
  assert.ok(Music.FILE_LEVEL * T.boss.gain <= .9, 'au volume 100 %, le gain de la piste reste sous 1 : pas de saturation');
  const dir = path.join(__dirname, '..', 'assets', 'audio'), files = fs.readdirSync(dir).sort();
  assert.deepEqual(files, [...new Set(Object.values(tracks))].map(n => n + '.mp3').sort());
  let total = 0;
  for (const f of files) { const size = fs.statSync(path.join(dir, f)).size; total += size; assert.ok(size > 2e5 && size < 1.6e6, `${f} : ${size} octets`); }
  assert.ok(total < 2.6e6, `poids total : ${total}`);
  const sw = fs.readFileSync(path.join(__dirname, '..', 'sw.js'), 'utf8');
  assert.ok(!/music_/.test(sw), 'les musiques ne sont pas préchargées à l’installation');
  assert.ok(/mp3\|ogg\|m4a/.test(sw), 'le service worker laisse le navigateur lire l’audio');
});

/* ---------- 10.5.42 : Méduse et ennemis des Biomes ---------- */

test('27 ennemis (v12.11) : chacun a un passif, un portrait et un combat jouable ; chaque Biome a son monstre, son Élite et son Boss', () => {
  assert.equal(Object.keys(Engine.ENEMIES).length, 27);
  for (const [id, def] of Object.entries(Engine.ENEMIES)) assert.ok(def.passive.desc[0].length > 20 && def.passive.desc[1].length > 20 && def.name[1], id);
  assert.deepEqual(MapGen.BOSSES, ['givrefer', 'devoreur', 'colosse', 'medusa']);
  assert.equal(MapGen.ALL_BOSSES.length, 10);
  for (const [b, foes] of Object.entries(Engine.BIOME_FOES)) {
    assert.deepEqual([Engine.ENEMIES[foes.mob].tier, Engine.ENEMIES[foes.elite].tier, Engine.ENEMIES[foes.boss].tier], ['mob', 'elite', 'boss']);
    assert.equal(Engine.BIOMES[b].boss, foes.boss);
    for (const k of ['mob', 'elite', 'boss', 'mob2', 'boss2']) assert.equal(Engine.ENEMIES[foes[k]].biome, b);
    assert.deepEqual([Engine.ENEMIES[foes.mob2].tier, Engine.ENEMIES[foes.boss2].tier], ['mob', 'boss'], 'v12.11 : un 2e ennemi normal et un 2e Boss par Biome');
  }
  for (const id of Object.keys(Engine.ENEMIES)) for (const hero of Object.values(HEROES)) {
    const end = bot(Engine.startCombat({...Engine.newRun({seed: 3, player: hero}), runes: bar('lame', 'plaie', 'sanguinaire', 'tempo')}, id, 2), true);
    assert.ok(end.over && Number.isFinite(end.player.hp) && Number.isFinite(end.enemy.hp), id);
  }
});

test('Biomes : la carte mêle les ennemis du Biome aux autres ; v12.11 : Gardien du Biome ou commun, Boss tiré entre les 2 du Biome', () => {
  for (const [b, foes] of Object.entries(Engine.BIOME_FOES)) {
    let own = 0, other = 0, eliteOwn = 0, eliteOther = 0; const guards = {}, bosses = {}, mobs = {};
    for (let seed = 1; seed <= 60; seed++) {
      const r = Engine.newRun({seed, player: player(), biome: b}), nodes = r.map.floors.flat();
      const g = r.map.floors[5][0].enemy, top = r.map.floors[11][0].enemy; guards[g] = (guards[g] || 0) + 1; bosses[top] = (bosses[top] || 0) + 1;
      assert.ok(g === foes.elite || MapGen.ELITES.includes(g), 'Gardien : Élite du Biome ou Élite commune');
      assert.ok([foes.boss, foes.boss2].includes(top), 'Boss : un des 2 du Biome'); assert.equal(r.map.boss, top);
      assert.deepEqual(MapGen.validate(r.map), []);
      for (const n of nodes) { if (n.type === 'combat') { [foes.mob, foes.mob2].includes(n.enemy) ? own++ : other++; mobs[n.enemy] = (mobs[n.enemy] || 0) + 1; } if (n.type === 'elite') n.enemy === foes.elite ? eliteOwn++ : eliteOther++; }
      assert.deepEqual(Engine.newRun({seed, player: player(), biome: b}).map, r.map, 'reproductible');
    }
    assert.ok(own > other * .7 && own < other * 1.4, `${b} : ${own} monstres du Biome, ${other} autres`);
    assert.ok(eliteOwn > 10 && eliteOther > 10);
    assert.ok(guards[foes.elite] >= 15 && 60 - guards[foes.elite] >= 15, `${b} : le Gardien varie ${JSON.stringify(guards)}`);
    assert.ok(bosses[foes.boss] >= 15 && bosses[foes.boss2] >= 15, `${b} : les 2 Boss sortent ${JSON.stringify(bosses)}`);
    assert.ok(mobs[foes.mob] > 40 && mobs[foes.mob2] > 40, `${b} : les 2 ennemis normaux du Biome sortent`);
  }
  const classic = Engine.newRun({seed: 8, player: player()}).map.floors.flat().filter(n => n.enemy).map(n => n.enemy);
  assert.ok(classic.every(id => !Engine.ENEMIES[id].biome), 'les Catacombes gardent les ennemis d’origine');
  const seen = new Set();
  for (let seed = 1; seed <= 80; seed++) seen.add(Engine.newRun({seed, player: player()}).map.boss);
  assert.deepEqual([...seen].sort(), ['colosse', 'devoreur', 'givrefer', 'medusa'], 'la Méduse est un des Boss des Catacombes');
  let map = MapGen.generate(3); const inf = new Set();
  for (let k = 0; k < 90; k++) { map = MapGen.extend(map); const top = map.floors[map.floors.length - 1]; if (top[0].type === 'boss') inf.add(top[0].enemy); }
  assert.ok(inf.has('medusa') && inf.size >= 6, 'Mode Infini : tous les Boss reviennent, la Méduse aussi');
});

test('Méduse : son regard change une Rune au hasard en pierre pendant 1 tour, tous les 2 ou 3 tours', () => {
  const c = fight({runes: bar('tempo', 'surcharge', 'lame')}, 'medusa');
  assert.deepEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(turn => !!Engine.ENEMIES.medusa.intent(turn).petrify), [false, true, false, false, true, false, true, false, false, true], 'tours 2, 5, 7, 10 : un écart de 2 ou 3 tours');
  const t2 = play(c, 'endTurn').state;
  assert.equal(Engine.intentView(t2).petrify, true, 'annoncé dans son intention');
  assert.ok(Engine.intentView(t2).dmg > 0, 'elle frappe quand même');
  const t3 = play(t2, 'endTurn');
  const stone = t3.state.runes.filter(r => r && r.stone);
  assert.equal(stone.length, 1);
  assert.equal(stone[0].off, true);
  assert.ok(t3.events.some(e => e.t === 'petrify' && t3.state.runes[e.slot].stone));
  assert.ok(t3.state.player.hp < c.player.hp);
  const t4 = play(t3.state, 'endTurn').state;
  assert.ok(t4.runes.every(r => !r || (!r.stone && !r.off)), 'elle redevient normale au tour suivant');
  const slots = new Set();
  for (let seed = 1; seed <= 60; seed++) slots.add(play({...t2, rng: seed}, 'endTurn').state.runes.findIndex(r => r && r.stone));
  assert.deepEqual([...slots].sort(), [0, 1, 2], 'n’importe quelle Rune peut être touchée, jamais un emplacement vide');
  const lone = play(play(fight({runes: [null, {id: 'titan'}, null, null]}, 'medusa'), 'endTurn').state, 'endTurn').state;
  assert.equal(hits(play(lone, 'basic').events)[0].dmg, 22, 'une Rune pétrifiée ne se déclenche pas');
  assert.equal(play(play(fight({}, 'medusa'), 'endTurn').state, 'endTurn').state.over, null, 'sans Rune : rien à pétrifier, pas d’erreur');
});

test('Crypte de Givre : le Revenant et le Blizzard glacent, la Sentinelle de Glace garde sa Garde et pique', () => {
  const rev = play(fight({}, 'revenant'), 'endTurn', 'endTurn');
  assert.equal(rev.state.player.chill, true);
  assert.ok(rev.events.some(e => e.t === 'chill'));
  assert.equal(hits(play(rev.state, 'basic').events)[0].dmg, Math.round(22 * .9));
  const warm = play(rev.state, 'parry');
  assert.equal(warm.state.player.chill, false);
  assert.equal(hits(play(warm.state, 'basic').events)[0].dmg, 22);
  assert.equal(play(fight({}, 'revenant'), 'endTurn', 'parry', 'endTurn').state.player.chill, false, 'coup bloqué : pas de froid');
  const inCrypt = Engine.startCombat({...run(), biome: 'givre'}, 'revenant', 1, {flat: true});
  assert.equal(hits(play(play(inCrypt, 'endTurn', 'endTurn').state, 'basic').events)[0].dmg, Math.round(22 * .9), 'le froid ne se cumule pas avec celui du Biome');
  const ice = play(fight({}, 'sentinelle_glace'), 'endTurn', 'endTurn');
  assert.equal(ice.state.enemy.guard, 34, 'sa Garde s’accumule');
  assert.ok(play(ice.state, 'basic').state.player.hp < ice.state.player.hp, 'frapper sa Garde renvoie des dégâts');
  const storm = play(fight({}, 'blizzard'), 'endTurn', 'endTurn');
  assert.deepEqual([Engine.intentView(storm.state).hits, Engine.intentView(storm.state).chill], [3, true]);
  assert.ok(storm.state.enemy.guard > 0);
  assert.equal(play(storm.state, 'endTurn').state.player.chill, true);
});

test('Forge Abyssale : le Golem de Laitier et le Titan montent en dégâts, le Forgeron trempe son arme', () => {
  const g = fight({}, 'golem_laitier');
  assert.deepEqual([1, 2, 4].map(turn => Engine.intentView({...g, turn, enemy: {...g.enemy, intent: {dmg: 20}}}).dmg), [20, 23, 29], '+15 % par tour');
  assert.equal(Engine.intentView({...g, turn: 4}).ramp, 45);
  const smith = fight({}, 'forgeron');
  assert.deepEqual([Engine.intentView(smith).temper, Engine.intentView(smith).dmg], [.25, 0], 'il trempe au lieu de frapper');
  const t2 = play(smith, 'endTurn');
  assert.ok(t2.events.some(e => e.t === 'temper' && e.total === 25));
  assert.equal(t2.state.player.hp, smith.player.hp);
  assert.equal(Engine.intentView(t2.state).dmg, Math.round(15 * 1.25));
  assert.equal(Engine.intentView(play(t2.state, 'endTurn', 'endTurn', 'endTurn').state).dmg, Math.round(15 * 1.5), 'chaque trempe s’ajoute');
  const titan = fight({}, 'titan_enclume');
  assert.equal(Engine.intentView(play(titan, 'endTurn').state).charge, true);
  assert.equal(Engine.intentView(play(titan, 'endTurn', 'endTurn').state).dmg, Math.round(30 * 1.08), 'coup massif au tour 3, avec +4 % par tour');
});

test('Sanctuaire du Néant : Siphon de l’Acolyte, coups imprévisibles du Gardien Astral, Distorsion de l’Archonte', () => {
  const a = play(fight({}, 'acolyte'), 'endTurn', 'parry', 'parry');
  assert.equal(a.state.player.shield, 52);
  const drained = play(a.state, 'endTurn');
  assert.ok(drained.events.some(e => e.t === 'siphon' && e.amount === 26), 'la moitié du Bouclier dissoute avant le coup');
  assert.equal(drained.state.player.hp, a.state.player.hp);
  const sapped = play(drained.state, 'endTurn');
  assert.ok(sapped.events.some(e => e.t === 'sap'));
  assert.equal(sapped.state.ap, 2, '1 PA de moins au tour suivant');
  assert.equal(play(drained.state, 'parry', 'endTurn').state.ap, 4, 'coup bloqué : pas de PA perdu (et Parade parfaite)');
  const seen = new Set(); let twice = 0;
  for (let seed = 1; seed <= 30; seed++) { let c = {...fight({}, 'gardien_astral'), rng: seed}, last = null;
    for (let k = 0; k < 8 && !c.over; k++) { const v = Engine.intentView(c), key = [v.dmg, v.hits, v.guard, v.pierce].join(); seen.add(key); if (key === last) twice++; last = key; c = play({...c, player: {...c.player, hp: 999}}, 'endTurn').state; } }
  assert.equal(seen.size, 4, '4 actions possibles');
  assert.equal(twice, 0, 'jamais deux fois de suite la même');
  const astral = {...fight({}, 'gardien_astral'), enemy: {...fight({}, 'gardien_astral').enemy, intent: {dmg: 14, pierce: .5}}};
  const pierced = play({...astral, ap: 9}, 'parry', 'endTurn');
  assert.equal(pierced.state.player.hp, astral.player.hp - (14 - 13), 'la moitié du Bouclier (26) ne compte pas');
  assert.ok(!pierced.events.some(e => e.t === 'perfectParry'));
  const arch = play(fight({runes: bar('tempo', 'surcharge', 'lame', 'plaie')}, 'archonte'), 'endTurn', 'endTurn').state;
  assert.equal(Engine.intentView(arch).distort, true);
  const mixed = play(arch, 'endTurn');
  assert.ok(mixed.events.some(e => e.t === 'distort'));
  assert.notDeepEqual(mixed.state.runes.map(r => r.id), ['tempo', 'surcharge', 'lame', 'plaie']);
  assert.deepEqual(mixed.state.runes.map(r => r.id).sort(), ['lame', 'plaie', 'surcharge', 'tempo'], 'aucune Rune perdue');
  assert.equal(Engine.act(mixed.state, {type: 'reorder', order: [0, 1, 2, 3]}).error, 'locked', 'la barre est verrouillée pendant le tour qui suit');
  assert.deepEqual([mixed.state.locked, Engine.available(mixed.state).reorder, Engine.available(mixed.state).locked], [true, false, true]);
  assert.equal(Engine.act(mixed.state, {type: 'basic'}).error, undefined, 'on peut toujours attaquer');
  const freed = play(mixed.state, 'endTurn').state;
  assert.deepEqual([freed.locked, Engine.act(freed, {type: 'reorder', order: [3, 2, 1, 0]}).error], [false, undefined], 'le verrou saute au tour d’après');
  assert.equal(play(fight({runes: bar('tempo')}, 'archonte'), 'endTurn', 'endTurn', 'endTurn').state.runes[0].id, 'tempo');
});

/* ---------- 10.5.44 : Decks de départ ---------- */
test('Classes de départ (v12.13) : Aventurier, Chasseur, Alchimiste, Marchand, puis Forgeron, Occultiste, Parieur', () => {
  assert.deepEqual(Object.keys(Engine.DECKS), ['aventurier', 'chasseur', 'alchimiste', 'marchand', 'forgeron', 'occultiste', 'parieur']);
  for (const d of Object.values(Engine.DECKS)) assert.ok(d.name[1] && d.tag[1] && d.desc[0].length > 20 && d.desc[1].length > 20);
  const base = player(), mk = deck => Engine.newRun({seed: 4, player: base, deck});
  const classic = mk('aventurier');
  assert.deepEqual([classic.deck, classic.runes, classic.potions, classic.gold, classic.player.maxHp], ['aventurier', [null, null, null, null, null], ['soin', null, null], 0, base.maxHp]);
  assert.deepEqual(Engine.newRun({seed: 4, player: base}), classic, 'sans choix : le départ classique, inchangé');
  assert.equal(mk('inconnu').deck, 'aventurier');
  const hunter = mk('chasseur');
  assert.deepEqual([hunter.runes[0], hunter.player.maxHp, hunter.hp], [{id: 'oeil'}, base.maxHp, base.maxHp], 'v12.13 : plus de malus de PV');
  assert.ok(Math.abs(Engine.startCombat(hunter, 'loup', 1, {flat: true}).player.critChance - (base.critChance + .05)) < 1e-9, '+5 % de critique en combat');
  assert.equal(Engine.startCombat(classic, 'loup', 1, {flat: true}).player.critChance, base.critChance);
  assert.equal(Engine.intentView(Engine.startCombat(hunter, 'loup', 1)).dmg, Engine.intentView(Engine.startCombat(classic, 'loup', 1)).dmg, 'les ennemis ne frappent pas moins fort');
  const alch = mk('alchimiste');
  assert.deepEqual([alch.runes[0], alch.potions, alch.player.maxHp], [null, ['soin', 'soin', null], base.maxHp], 'v12.13 : un passif de classe remplace Lame crantée');
  const merchant = mk('marchand');
  assert.deepEqual([merchant.gold, merchant.player.maxHp, merchant.runes], [50, Math.round(base.maxHp * .9), [null, null, null, null, null]]);
  const shop = Engine.openShop({...merchant, rng: 3}).shop;
  assert.deepEqual([shop.free, Engine.rerollCost(shop)], [1, 0]);
  const again = Engine.shopReroll(merchant, shop);
  assert.deepEqual([again.run.gold, Engine.rerollCost(again.shop)], [50, 5], 'la 1re relance est gratuite, la suivante coûte 5 Or');
  assert.equal(Engine.openShop({...merchant, relics: ['jeton'], rng: 3}).shop.free, 2, 'se cumule avec le Jeton du marchand');
  assert.equal(Engine.openShop({...classic, rng: 3}).shop.free, 0);
  assert.equal(Engine.newRun({seed: 4, player: base, deck: 'marchand', biome: 'random'}).gold, 75, '+50 du Marchand, +25 d’Aléatoire');
});

test('10.5.46 : Avarice plafonne à ×3 et Lingot à 25 tranches, quel que soit l’Or gardé', () => {
  const total = (id, gold) => Runes.evaluate(bar(id), {kind: 'damage', action: 'basic', base: 100, gold}).total;
  assert.equal(total('avarice', 0), 100);
  assert.ok(total('avarice', 250) > 100 && total('avarice', 250) < 300);
  assert.equal(total('avarice', 600), 300);
  assert.equal(total('avarice', 5000), 300, 'plus de croissance sans fin');
  assert.equal(total('lingot', 500), total('lingot', 5000));
  assert.ok(total('lingot', 500) > total('lingot', 480));
  assert.deepEqual(Runes.GOLD_CAP, {lingot: 25, avarice: 3});
});

test('10.5.46 : Bastion garde le Bouclier d’un tour à l’autre, mais pas plus que 100 % des PV max', () => {
  let state = fight({runes: bar('bastion')}, 'colosse', 1);
  const cap = state.player.maxHp;
  for (let k = 0; k < 14 && !state.over; k++) state = play(state, 'parry', 'parry', 'parry', 'endTurn').state;
  assert.ok(!state.over);
  assert.ok(state.player.shield <= cap, `Bouclier ${state.player.shield} pour ${cap} PV max`);
  assert.ok(state.player.shield > 0, 'le Bouclier reste bien d’un tour à l’autre');
});

test('10.5.46 / v12.4 : en Fureur, 5 % des dégâts des Élites et Boss traversent le Bouclier par tour de plus après 2 tours, 50 % au plus', () => {
  const real = turn => { const c = Engine.startCombat(run(), 'chevalier', 1); c.turn = turn; c.enemy.intent = {dmg: 10}; return c; };
  assert.equal(Engine.intentView(real(5)).through, 0, 'rien avant la Fureur');
  assert.equal(Engine.intentView(real(7)).through, 0, 'ni pendant ses 2 premiers tours');
  assert.ok(Math.abs(Engine.intentView(real(9)).through - .1) < 1e-9);
  assert.equal(Engine.intentView(real(40)).through, .5);
  const mob = Engine.startCombat(run(), 'golem', 1); mob.turn = 10; mob.enemy.intent = {dmg: 10};
  assert.equal(Engine.intentView(mob).through, 0, '12.68.0 : 3 tours plus tard pour un ennemi normal'); mob.turn = 12; assert.ok(Math.abs(Engine.intentView(mob).through - .1) < 1e-9);
  /* le coup passe vraiment au travers */
  const c = real(22); c.player.shield = 100000; const hp = c.player.hp;
  const out = Engine.act(c, {type: 'endTurn'});
  const hurt = out.events.find(e => e.t === 'hurt');
  assert.equal(hurt.loss, Math.round(hurt.dmg * .5), 'la moitié du coup passe au travers');
  assert.equal(out.state.player.hp, hp - hurt.loss);
});

test('10.5.46 / v12.5 : dans l’Abîme, les PV montent bien plus vite que les dégâts', () => {
  assert.equal(MapGen.scaleDmg(12), MapGen.scale(12));
  assert.equal(MapGen.scaleDmg(5), MapGen.scale(5));
  assert.ok(Math.abs(MapGen.scaleDmg(18) / MapGen.scaleDmg(12) - Math.pow(1.12, 2)) < 1e-9);
  assert.ok(Math.abs(MapGen.scale(18) / MapGen.scale(12) - Math.pow(1.5, 3) * Math.pow(1.8, 3)) < 1e-9, 'v12.10.2 : ×1,5 par étage au cycle 1, ×1,8 au cycle 2');
  const at = floor => Engine.startCombat(run(), 'devoreur', floor);
  assert.ok(at(18).enemy.maxHp / at(12).enemy.maxHp > 5.9);
  assert.ok(at(18).enemy.scale / at(12).enemy.scale < 3.1);
});

test('10.5.46 : le Gardien n’est jamais aussi une Élite de la même carte', () => {
  for (let seed = 1; seed <= 300; seed++) {
    const map = MapGen.generate(seed), nodes = map.floors.flat(), warden = nodes.find(n => n.type === 'guardian');
    assert.ok(warden && MapGen.ELITES.includes(warden.enemy));
    assert.ok(nodes.filter(n => n.type === 'elite').every(n => n.enemy !== warden.enemy && MapGen.ELITES.includes(n.enemy)), `seed ${seed}`);
    assert.deepEqual(MapGen.generate(seed), map, 'toujours reproductible');
  }
});

test('10.5.48 : esquiver un combat contre un Présage (butin doublé, relances gratuites, Éditions, souffle)', () => {
  const base = {...run({gold: 100}), hp: 50};
  const a = Engine.omenFor({...base, rng: 3}), b = Engine.omenFor({...base, rng: 3});
  assert.equal(a.omen, b.omen, 'même graine, même Présage');
  assert.ok(Engine.OMENS[a.omen]);
  const seen = new Set(); for (let s = 1; s <= 80; s++) seen.add(Engine.omenFor({...base, rng: s}).omen);
  assert.deepEqual([...seen].sort(), Object.keys(Engine.OMENS).sort(), 'les 4 Présages peuvent sortir');
  for (let s = 1; s <= 80; s++) assert.notEqual(Engine.omenFor({...base, relics: ['calice'], rng: s}).omen, 'souffle', 'jamais de soin avec le Calice');
  for (const o of Object.values(Engine.OMENS)) assert.ok(o.name[1] && o.desc[0].length > 10 && o.desc[1].length > 10);
  assert.equal(Engine.dodge(base, 'inconnu'), null);
  /* rien n'est gagné sur le moment : ni Or, ni Rune */
  for (const id of Object.keys(Engine.OMENS)) { const out = Engine.dodge(base, id); assert.equal(out.gold, 100); assert.deepEqual(out.runes, base.runes); assert.equal(out.dodges, 1); }
  assert.equal(Engine.dodge(base, 'butin').ambush, true);
  assert.equal(Engine.dodge(base, 'souffle').hp, 50 + Math.round(base.player.maxHp * .15));
  assert.equal(Engine.dodge({...base, hp: base.player.maxHp - 2}, 'souffle').hp, base.player.maxHp, 'jamais au-dessus du maximum');
  /* Bon du marchand : 2 relances gratuites dans la prochaine Boutique, puis c'est consommé */
  const bon = Engine.dodge(base, 'bon'), shop = Engine.openShop(bon);
  assert.deepEqual([bon.omenFree, shop.shop.free, shop.run.omenFree], [2, 2, 0]);
  assert.equal(Engine.rerollCost(shop.shop), 0);
  assert.equal(Engine.openShop(shop.run).shop.free, 0);
  /* Éclat runique : toutes les Runes du prochain butin portent une Édition, une seule fois */
  const ec = Engine.dodge(base, 'eclat');
  for (let s = 1; s <= 30; s++) {
    const out = Engine.rollReward({...ec, rng: s}, 'elite');
    assert.ok(out.reward.offer.length && out.reward.offer.every((id, k) => out.reward.eds[id] || (out.reward.legend && k === 0)), 'chaque Rune offerte a une Édition');
    assert.equal(out.run.omenEd, false);
  }
  assert.equal(Engine.rollReward({...ec, rng: 4}, 'boss').run.omenEd, true, 'un butin sans Rune ne consomme pas l’Éclat');
});

test('11.4 : jamais 2 Feux de camp d’affilée sur deux salles reliées, et les garanties tiennent toujours', () => {
  const linked = map => map.floors.flatMap((nodes, i) => nodes.flatMap(n => n.next.map(id => [n, (map.floors[i + 1] || []).find(x => x.id === id)]))).filter(([, up]) => up);
  let fixed = 0;
  for (let seed = 1; seed <= 600; seed++) {
    const map = MapGen.generate(seed), nodes = map.floors.flat();
    for (const [low, up] of linked(map)) assert.ok(!(low.type === up.type && ['shop', 'camp'].includes(low.type)), `seed ${seed} : ${low.type} ${low.id} puis ${up.id}`);
    assert.deepEqual(MapGen.validate(map), [], `seed ${seed}`);
    assert.ok(map.floors[4].some(n => n.type === 'camp') && map.floors[10].some(n => n.type === 'camp'), `Feu de camp avant le Gardien et avant le Boss, seed ${seed}`);
    assert.equal(nodes.some(n => n.type === 'shop'), false, `aucune salle Boutique, seed ${seed}`);
    assert.ok(nodes.filter(n => n.type === 'combat' || n.type === 'elite').every(n => n.enemy), 'chaque combat a son ennemi');
    assert.deepEqual(MapGen.generate(seed), map, 'toujours reproductible');
    /* Mode Infini : la règle vaut aussi pour les étages ajoutés */
    let far = map; for (let k = 0; k < 8; k++) far = MapGen.extend(far);
    for (const [low, up] of linked(far)) assert.ok(!(low.type === up.type && ['shop', 'camp'].includes(low.type)), `Infini, seed ${seed}`);
    if (nodes.some(n => n.type === 'combat' && n.floor > 2 && n.floor !== 6)) fixed++;
  }
  /* le validateur signale bien une carte fautive */
  const bad = MapGen.generate(3); const a = bad.floors[6][0], b = bad.floors[7].find(n => n.id === a.next[0]); a.type = 'camp'; b.type = 'camp';
  assert.ok(MapGen.validate(bad).includes('repeat-' + a.id));
});

test('v12.15.3 : relancer la Boutique ne ramène pas les mêmes Runes en boucle', () => {
  const pool = Runes.starters();
  let repeats = 0, seenAgain = 0, total = 0;
  for (let seed = 1; seed <= 60; seed++) {
    let r = {...Engine.newRun({seed, player: player()}), gold: 5000};
    const o = Engine.openShop(r, pool); r = o.run; let shop = o.shop;
    const first = shop.items.map(x => x.id);
    const seen = new Set(first);
    for (let k = 0; k < 4; k++) {
      const prev = new Set(shop.items.map(x => x.id)), out = Engine.shopReroll(r, shop, pool);
      r = out.run; shop = out.shop;
      for (const it of shop.items) { total++; if (prev.has(it.id)) repeats++; if (seen.has(it.id)) seenAgain++; seen.add(it.id); }
      assert.ok(shop.seen.length <= 40, 'liste des Runes vues bornée');
    }
    /* sans relance, l'étal ne change pas : les Seeds restent les mêmes */
    assert.deepEqual(Engine.openShop({...Engine.newRun({seed, player: player()}), gold: 5000}, pool).shop.items.map(x => x.id), first);
  }
  assert.equal(repeats, 0, 'jamais une Rune de l’étal précédent');
  assert.ok(seenAgain / total < .05, 'presque jamais une Rune déjà vue dans cette Boutique : ' + seenAgain + '/' + total);
});

test('12.70.0 Focus : une Parade parfaite recharge l’Attaque d’arme pour le tour suivant', () => {
  const src = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'rogue-engine.js'), 'utf8');
  assert.match(src, /const focus = c\.weaponReadyTurn > c\.turn \+ 1; if \(focus\) c\.weaponReadyTurn = c\.turn \+ 1;/);
  /* joué pour vrai : l'arme vient de servir (recharge en cours), puis un tour ennemi entièrement bloqué après une Parade */
  const c = Engine.startCombat(Engine.newRun({seed: 3, player: HEROES.confirme}), 'loup', 1);
  c.weaponReadyTurn = c.turn + 3; c.parried = true; c.player.shield = 100000; c.enemy.intent = {dmg: 10};
  const out = Engine.act(c, {type: 'endTurn'});
  const pp = out.events.find(e => e.t === 'perfectParry');
  assert.ok(pp && pp.focus, 'la Parade parfaite annonce le Focus');
  assert.ok(out.state.turn >= out.state.weaponReadyTurn, 'Attaque d’arme prête au tour suivant');
});

