/* v12.14 : étages 1 à 3, prime « Combat propre », fin des Runes après un combat normal, et les 20 Runes de la Vague 1 */
const test = require('node:test');
const assert = require('node:assert/strict');
const Engine = require('../rogue-engine.js');
const Runes = require('../rogue-runes.js');
const MapGen = require('../rogue-map.js');
const Dice = Engine.Dice;

const hero = () => ({...Engine.playerStats({level: 10, endurance: 10, critChance: 0, classKey: 'ms', weapon: 'n'}), baseDmg: 20, parry: 26});
const bar = (...list) => Runes.fit(list.map(x => x == null ? null : typeof x === 'string' ? {id: x} : x), 0);
/* 12.78.0 : ces tests jouent les règles des dés sur 5 dés fixes (run d'avant le sac) : le dé n° k de la run est le dé n° k en jeu. Le sac a ses propres tests. */
const five = r => { const {kinds, ...rest} = r; return {...rest, dice: r.dice.slice(0, 5), mats: (r.mats || []).slice(0, 5), ...(r.fmats ? {fmats: r.fmats.slice(0, 5)} : {})}; };
const mk = (runes = [], over = {}) => ({...five(Engine.newRun({seed: 7, player: hero(), gold: 0, deck: 'marchand'})), gold: 0, runes: bar(...runes), ...over});
/* combat de règles : pas de critique, arme jamais prête, ennemi increvable */
function duel(run, opts = {}) {
  const c = Engine.startCombat(run, opts.enemy || 'golem', opts.floor || 1, {flat: true, ...opts});
  c.weaponReadyTurn = 99; c.player.critChance = 0; c.enemy.hp = c.enemy.maxHp = 1e9; c.enemy.guard = 0; c.player.hp = c.player.maxHp = 1e6;
  return c;
}
const deal = (c, faces) => { c.hand = faces.map(f => ({f, lock: false})); return c; };
const launch = c => Engine.act(c, {type: 'volley'});
const ctx = (over = {}) => ({kind: 'damage', action: 'basic', base: 100, critChance: 0, scale: {d: 1, s: 1}, ...over});
const total = (runes, over) => Runes.evaluate(bar(...runes), ctx(over)).total;
const won = (run, c) => Engine.finishCombat(run, {...c, over: 'win'});

test('v12.14 étages 1 à 3 : les ennemis normaux ont +20 % de PV et +15 % de dégâts, pas les Élites, le Gardien ni l’étage 4', () => {
  const run = mk(), keep = {...Engine.TUNE.early};
  const at = (enemy, floor, opts) => { const c = Engine.startCombat(run, enemy, floor, opts); return [c.enemy.maxHp, c.enemy.scale]; };
  const cases = [[MapGen.MOBS[0], 1, {}], [MapGen.MOBS[0], 3, {}], [MapGen.MOBS[0], 4, {}], [MapGen.ELITES[0], 2, {}], [MapGen.ELITES[0], 3, {guardian: true}]];
  const now = cases.map(([e, f, o]) => at(e, f, o));
  Object.assign(Engine.TUNE.early, {hp: 1, dmg: 1});
  const plain = cases.map(([e, f, o]) => at(e, f, o));
  Object.assign(Engine.TUNE.early, keep);
  const ratio = k => [Math.round(100 * now[k][0] / plain[k][0]) / 100, Math.round(100 * now[k][1] / plain[k][1]) / 100];
  assert.deepEqual([ratio(0), ratio(1), ratio(2), ratio(3), ratio(4)], [[1.2, 1.15], [1.2, 1.15], [1, 1], [1, 1], [1, 1]]);
});

test('v12.14 Combat propre : +6 Or pour une victoire sans perdre de PV ; le Bouclier ne casse pas la prime, un coût payé soi-même si', () => {
  const start = () => { const c = Engine.startCombat(mk(), MapGen.MOBS[0], 1, {duel: false, sabotage: false}); c.player.critChance = 0; return c; };
  const kill = c => { c.enemy.hp = 1; c.enemy.guard = 0; return launch(deal(c, ['epee', 'epee', 'epee', 'or', 'bouclier'])); };
  const a = kill(start());
  assert.equal(a.state.over, 'win'); assert.equal(a.state.clean, true);
  assert.deepEqual(a.events.filter(e => e.t === 'gold' && e.clean).map(e => e.amount), [Engine.CLEAN]);
  assert.equal(Engine.CLEAN, 6);
  /* un coup encaissé sans Bouclier : pas de prime */
  { let c = start(); c.player.shield = 0; c = Engine.act(c, {type: 'endTurn'}).state; assert.ok(c.player.hp < c.player.maxHp); assert.equal(c.bled, true); const b = kill(c); assert.equal(b.state.over, 'win'); assert.ok(!b.state.clean); assert.ok(!b.events.some(e => e.clean)); }
  /* tout est absorbé par le Bouclier : la prime reste */
  { let c = start(); c.player.shield = 1e6; const hp = c.player.hp; c = Engine.act(c, {type: 'endTurn'}).state; assert.equal(c.player.hp, hp); assert.ok(!c.bled); assert.equal(kill(c).state.clean, true); }
  /* une Relance forcée se paie en PV : pas de prime */
  { let c = start(); c.rolls = 0; c = Engine.act(c, {type: 'force'}).state; assert.equal(c.bled, true); assert.ok(!kill(c).state.clean); }
  /* la prime entre dans l'Or du combat */
  { const run = mk(), c = kill(Engine.startCombat(run, MapGen.MOBS[0], 1, {duel: false, sabotage: false})).state; assert.equal(Engine.finishCombat(run, c).gold, c.goldEarned); assert.ok(c.goldEarned >= 6); }
});

test('v12.14 butin : un combat normal ne donne plus de Rune ; parfois une face spéciale, qu’on pose sur un dé', () => {
  let faces = 0;
  for (let seed = 1; seed <= 200; seed++) { const w = Engine.rollReward({...mk(), rng: seed}, 'combat', Runes.CATALOG.map(r => r.id)).reward; assert.deepEqual([w.offer, w.rune, w.alt], [[], null, 0]); assert.ok(w.gold >= Engine.REWARD.combat[0] && w.gold <= Engine.REWARD.combat[1]); if (w.face) { faces++; assert.ok(Dice.FACES[w.face].special && !w.potion); } }
  assert.ok(faces > 10);
  const run = mk(['sculpteur', 'ames']), up = Engine.giftFace(run, 'epee2', 2, 5);
  assert.equal(up.dice[2][5], 'epee2'); assert.deepEqual(up.runes.slice(0, 2).map(r => r.n), [1, 1]);
  assert.equal(Engine.giftFace(run, 'epee', 0, 0), null, 'seulement une face spéciale');
  assert.equal(Engine.giftFace(run, 'epee2', 9, 0), null);
});

test('v12.14 catalogue : 20 Runes de plus aux bonnes raretés, toutes disponibles dès le départ, Cavendish à part', () => {
  const want = {grimoire: 'rare', sculpteur: 'rare', sangfroid: 'common', chatnoir: 'epic', bucher: 'rare', taureau: 'rare', mendiant: 'epic', oeuf: 'common', credit: 'common', crepuscule: 'rare', acrobate: 'rare', repetition: 'rare', petillant: 'common', dague: 'rare', vide: 'epic', folie: 'epic', alchimie: 'rare', tri: 'common', boussole: 'common', michel: 'common'};
  for (const [id, rarity] of Object.entries(want)) { const d = Runes.get(id); assert.ok(d, id); assert.equal(d.rarity, rarity, id); assert.ok(Runes.starters().includes(id), id); assert.ok(d.desc[0].length > 20 && d.desc[1].length > 20 && d.name[1]); assert.ok(Engine.runeCost({id}) >= 25); }
  assert.ok(Runes.get('cavendish').token && !Runes.starters().includes('cavendish'));
  for (const id of Runes.STACKS) assert.ok(Runes.get(id), id);
  for (const id of ['grimoire', 'sculpteur', 'chatnoir', 'bucher', 'folie', 'sangfroid', 'oeuf', 'petillant', 'dague']) assert.ok(Runes.status({id, n: 2}, {d: 1, s: 1})[1].length > 5, id);
});

test('v12.14 Grimoire Vivant et Sculpteur : +0,15× par Arcane utilisé, +0,08× par face transformée, trempée ou scellée', () => {
  let run = {...mk(['grimoire', 'sculpteur']), gold: 40, arcana: ['fortune', 'forge']};
  run = Engine.useArcana(run, {slot: 0}).run; assert.deepEqual(run.runes.slice(0, 2).map(r => r.n || 0), [1, 0]);
  run = Engine.useArcana(run, {slot: 1}, {die: 0, side: 0}).run; assert.deepEqual(run.runes.slice(0, 2).map(r => r.n || 0), [2, 1]);
  run = Engine.setFaceSeal(run, 1, 1, 'rouge'); assert.equal(run.runes[1].n, 2);
  run = Engine.setFaceMat(run, 1, 2, 'verre'); assert.equal(run.runes[1].n, 3);
  assert.equal(Engine.setFaceMat(run, 1, 2, null).runes[1].n, 3, 'retirer un Matériau ne compte pas');
  assert.equal(total([{id: 'grimoire', n: 2}]), 130);
  assert.equal(total([{id: 'sculpteur', n: 5}]), 140);
  assert.equal(total([{id: 'grimoire'}, {id: 'sculpteur'}]), 100);
});

test('v12.14 Sang-Froid : +6 dégâts par tour sans Relance, −6 par tour avec Relance, jamais sous zéro', () => {
  let c = deal(duel(mk(['sangfroid'])), ['epee', 'or', 'or', 'bouclier', 'bouclier']);
  c = launch(c).state; assert.equal(c.runes[0].n, 1);
  c = launch(deal(c, ['epee', 'or', 'or', 'bouclier', 'bouclier'])).state; assert.equal(c.runes[0].n, 2);
  c = Engine.act(deal(c, ['epee', 'or', 'or', 'bouclier', 'bouclier']), {type: 'reroll'}).state;
  const out = launch(c); assert.equal(out.state.runes[0].n, 1); assert.ok(out.events.some(e => e.t === 'stack' && e.id === 'sangfroid' && e.by === -1));
  c = out.state; c.runes[0].n = 0; c = Engine.act(c, {type: 'reroll'}).state; assert.equal(launch(c).state.runes[0].n, 0);
  assert.equal(total([{id: 'sangfroid', n: 3}]), 118);
  assert.equal(total([{id: 'sangfroid', n: 3}], {scale: {d: 2, s: 1}}), 136, 'le bonus suit les dégâts du héros');
});

test('v12.14 Chat Noir : +0,02× par coup critique et par Sceau de face déclenché', () => {
  let c = duel(mk(['chatnoir'])); c.player.critChance = 1;
  c = launch(deal(c, ['epee', 'epee', 'or', 'bouclier', 'surcharge'])).state;
  assert.equal(c.runes[0].n, 2, '2 Épées, 2 critiques');
  let d = duel({...mk(['chatnoir']), fseals: Dice.grid([['or'], [null, 'rouge']], Dice.SEALS)});
  d.hand = [{f: 'or', s: 0, lock: false}, {f: 'bouclier', s: 1, lock: false}, {f: 'surcharge', lock: false}, {f: 'or', lock: false}, {f: 'bouclier', lock: false}];
  d = launch(d).state; assert.equal(d.runes[0].n, 2, 'un Sceau Or et un Sceau Rouge joués');
  assert.equal(total([{id: 'chatnoir', n: 50}]), 200);
});

test('v12.14 Bûcher : +0,25× chaque fois qu’une face en Verre se brise', () => {
  let c = duel({...mk(['bucher']), fmats: Dice.grid(Array.from({length: 5}, () => Array(6).fill('verre')), Dice.MATS)}), broken = 0;
  for (let k = 0; k < 40; k++) { c.hand = [0, 1, 2, 3, 4].map(n => ({f: 'bouclier', s: k % 6, lock: false})); const out = launch(c); broken += out.events.filter(e => e.t === 'shatter').length; c = out.state; }
  assert.ok(broken > 0); assert.equal(c.runes[0].n, broken);
  assert.equal(total([{id: 'bucher', n: 2}]), 150);
});

test('v12.14 Taureau d’Or : +2 dégâts par tranche de 5 Or, 60 tranches au plus, rien avec un Or négatif', () => {
  assert.deepEqual([0, 4, 23, 300, 5000, -40].map(gold => total(['taureau'], {gold})), [100, 100, 108, 220, 220, 100]);
  assert.equal(total(['lingot'], {gold: -40}), 100); assert.equal(total(['avarice'], {gold: -40}), 100);
});

test('v12.14 Mendiant : un combat commencé avec 20 Or ou moins donne un Arcane à la victoire', () => {
  const end = gold => { const run = {...mk(['mendiant']), gold}, c = Engine.startCombat(run, MapGen.MOBS[0], 1, {duel: false, sabotage: false}); c.enemy.hp = 1; c.enemy.guard = 0; const out = launch(deal(c, ['epee', 'epee', 'epee', 'or', 'bouclier'])); return [out, Engine.finishCombat(run, out.state)]; };
  const [poor, after] = end(20), [rich, same] = end(21);
  assert.equal(poor.events.filter(e => e.t === 'arcane' && e.beggar).length, 1);
  assert.equal(Engine.arcanaOf(after).filter(Boolean).length, 1); assert.ok(Engine.ARCANA[Engine.arcanaOf(after).find(Boolean)]);
  assert.equal(rich.events.filter(e => e.t === 'arcane').length, 0); assert.equal(Engine.arcanaOf(same).filter(Boolean).length, 0);
});

test('v12.14 Œuf Runique : +18 Or de revente après chaque combat gagné (+12 avant la v12.15.1)', () => {
  let run = mk(['oeuf']); const base = Engine.sellValue(run.runes[0]);
  for (let k = 0; k < 3; k++) run = won(run, duel(run));
  assert.equal(run.runes[0].n, 3); assert.equal(Engine.sellValue(run.runes[0]), base + 54, 'v12.15.1 : +18 par combat');
  assert.equal(Engine.shopSell(run, 0).run.gold, run.gold + base + 54);
  assert.equal(Engine.sellValue({id: 'oeuf', plus: true, n: 2}) - Engine.sellValue({id: 'oeuf', plus: true}), 54);
});

test('v12.14 Dette de Sang : on peut descendre à −50 Or en Boutique, pas plus bas, et un Or négatif ne rapporte pas d’intérêts négatifs', () => {
  const shop = {items: [{id: 'lame', price: 40, sold: false}, {id: 'rempart', price: 30, sold: false}], rerolls: 0, spent: 0, free: 0};
  assert.equal(Engine.shopBuy({...mk(), gold: 10}, shop, 0).error, 'gold');
  const a = Engine.shopBuy({...mk(['credit']), gold: 10}, shop, 0); assert.equal(a.run.gold, -30);
  assert.equal(Engine.shopBuy(a.run, a.shop, 1).error, 'gold', '−60 dépasserait le crédit');
  assert.equal(Engine.shopBuy({...a.run, gold: -20}, a.shop, 1).run.gold, -50);
  assert.equal(Engine.credit(mk(['credit', {id: 'credit', plus: true}])), 125);
  assert.ok(Engine.poor({...mk(), gold: 5}, 6) && !Engine.poor({...mk(['credit']), gold: 5}, 55) && Engine.poor({...mk(['credit']), gold: 5}, 56));
  const run = {...mk(['credit']), gold: -50}, after = won(run, duel(run)); assert.equal(after.interest, 0); assert.equal(after.gold, -50);
  assert.equal(Engine.shopToll({...run, shopDebt: 15}).toll, 0);
});

test('v12.14 Crépuscule : une fois par combat, au 1er Lancer sans Relance restante, chaque dé se déclenche une fois de plus', () => {
  const start = rolls => { const c = deal(duel(mk(['crepuscule'])), ['epee', 'epee', 'bouclier', 'or', 'poison']); c.rolls = rolls; return c; };
  const sum = (out, t, key) => out.events.filter(e => e.t === t).reduce((a, e) => a + (e[key] || 0), 0), count = (out, t) => out.events.filter(e => e.t === t).length;
  const a = launch(start(2)), b = launch(start(0));
  assert.deepEqual([count(a, 'hit'), count(a, 'shield'), sum(a, 'gold', 'amount'), a.events.some(e => e.t === 'dusk')], [2, 1, 3, false]);
  assert.deepEqual([count(b, 'hit'), count(b, 'shield'), sum(b, 'gold', 'amount'), b.events.some(e => e.t === 'dusk')], [4, 2, 6, true]);
  assert.equal(sum(b, 'poisoned', 'amount'), 2 * sum(a, 'poisoned', 'amount'));
  /* le tour suivant, toujours sans Relance : plus rien, c'est une fois par combat */
  const next = deal(b.state, ['epee', 'epee', 'bouclier', 'or', 'poison']); next.rolls = 0; const c = launch(next);
  assert.deepEqual([count(c, 'hit'), c.events.some(e => e.t === 'dusk')], [2, false]);
  /* un Lancer avec des Relances en main ne consomme pas la Rune */
  const later = deal(a.state, ['epee', 'epee', 'bouclier', 'or', 'poison']); later.rolls = 0; assert.ok(launch(later).events.some(e => e.t === 'dusk'));
  const none = deal(duel(mk()), ['epee', 'epee', 'bouclier', 'or', 'surcharge']); none.rolls = 0; assert.equal(count(launch(none), 'hit'), 2);
});


test('v12.14 Acrobate, Répétition, Vide Fertile, Gros Michel, Cavendish : valeurs', () => {
  assert.deepEqual([0, .6, .61, .9].map(missing => total(['acrobate'], {missing})), [100, 100, 250, 250]);
  assert.deepEqual([total(['repetition'], {sameCombo: true}), total(['repetition'], {sameCombo: false})], [200, 100]);
  assert.deepEqual([0, 1, 4].map(empty => Math.round(total(['vide'], {empty}) * 100) / 100), [100, 130, 285.61], 'v12.15.1 : ×1,3 par case vide');
  assert.equal(total(['michel']), 135); assert.equal(total(['cavendish']), 300);
  /* en combat : la barre de 5 emplacements avec une seule Rune a 4 cases vides */
  const out = launch(deal(duel(mk(['vide'])), ['epee', 'or', 'or', 'bouclier', 'bouclier']));
  assert.equal(out.events.find(e => e.t === 'hit').steps.find(s => s.id === 'vide').value, Math.pow(1.3, 4));
});

test('v12.14 Répétition : ×2 quand le Lancer refait la combinaison du tour précédent', () => {
  let c = duel(mk(['repetition']));
  const turn = faces => { const out = launch(deal(c, faces)); c = out.state; return out.events.filter(e => e.t === 'hit').some(h => h.steps.some(s => s.id === 'repetition')); };
  assert.equal(turn(['epee', 'epee', 'or', 'bouclier', 'surcharge']), false, '1re Paire : rien à répéter');
  assert.equal(turn(['epee', 'epee', 'or', 'bouclier', 'surcharge']), true, 'Paire après Paire');
  assert.equal(turn(['epee', 'epee', 'epee', 'bouclier', 'surcharge']), false, 'Brelan après Paire');
  assert.equal(turn(['epee', 'or', 'poison', 'bouclier', 'surcharge']), false, 'aucune combinaison');
  assert.equal(turn(['epee', 'or', 'poison', 'bouclier', 'surcharge']), false, 'deux tours sans combinaison ne comptent pas');
});

test('v12.14 Rune Pétillante : les faces spéciales rejouent, et elle se détruit après 10 combats gagnés', () => {
  const hits = runes => launch(deal(duel(mk(runes)), ['epee2', 'epee', 'or', 'bouclier', 'surcharge'])).events.filter(e => e.t === 'hit').length;
  assert.deepEqual([hits([]), hits(['petillant'])], [2, 3]);
  let run = mk(['petillant', 'lame']);
  for (let k = 0; k < Runes.FIZZ - 1; k++) run = won(run, duel(run));
  assert.equal(run.runes[0].n, 9); assert.ok(!run.lost);
  run = won(run, duel(run)); assert.deepEqual(run.lost, ['petillant']); assert.deepEqual(run.runes.filter(Boolean).map(r => r.id), ['lame']); assert.equal(run.runes.length, 5);
});

test('v12.14 Dague Cérémonielle : contre une Élite, un Gardien ou un Boss, détruit sa voisine de droite et gagne 1 dégât par Or de revente', () => {
  const run = mk(['dague', 'lame', 'rempart']), value = Engine.sellValue({id: 'lame'});
  const elite = Engine.startCombat(run, MapGen.ELITES[0], 3);
  assert.deepEqual(elite.runes.map(r => r && r.id), ['dague', null, 'rempart', null, null]); assert.equal(elite.runes[0].n, value);
  assert.deepEqual(elite.intro, [{t: 'sacrifice', by: 'dague', slot: 0, lost: 'lame', at: 1, gain: value}]);
  const mob = Engine.startCombat(run, MapGen.MOBS[0], 3); assert.deepEqual(mob.runes.map(r => r && r.id), ['dague', 'lame', 'rempart', null, null]); assert.deepEqual(mob.intro, []);
  assert.equal(Engine.startCombat(run, MapGen.MOBS[0], 6, {guardian: true}).runes[1], null, 'le Gardien compte');
  assert.equal(Engine.startCombat(mk(['dague', {id: 'lame', et: true}]), MapGen.ELITES[0], 3).runes[1].id, 'lame', 'une Rune Éternelle est épargnée');
  assert.equal(Engine.startCombat(mk(['dague', null, 'lame']), MapGen.ELITES[0], 3).runes[2].id, 'lame', 'case vide à droite : rien');
  assert.equal(Engine.finishCombat(run, {...elite, over: 'win'}).runes[0].n, value, 'le gain reste pour la run');
  assert.equal(total([{id: 'dague', n: 50}]), 150); assert.equal(total([{id: 'dague', n: 50}], {scale: {d: 2, s: 1}}), 200);
  /* l'Œuf Runique vendu cher nourrit la Dague */
  assert.equal(Engine.startCombat(mk(['dague', {id: 'oeuf', n: 5}]), MapGen.ELITES[0], 3).runes[0].n, Engine.sellValue({id: 'oeuf'}) + 90);
});

test('v12.14 Folie Pure : +0,35× à chaque début de combat, et une autre Rune non Éternelle est détruite au hasard', () => {
  const run = mk(['lame', 'folie', {id: 'rempart', et: true}, 'plaie']), c = Engine.startCombat(run, MapGen.MOBS[0], 2);
  assert.equal(c.runes.find(r => r && r.id === 'folie').n, 1);
  assert.equal(c.runes.filter(Boolean).length, 3); assert.ok(c.runes.some(r => r && r.id === 'rempart'), 'l’Éternelle reste');
  assert.equal(c.intro.length, 1); assert.ok(['lame', 'plaie'].includes(c.intro[0].lost));
  const alone = Engine.startCombat(mk(['folie', {id: 'rempart', et: true}]), MapGen.MOBS[0], 2);
  assert.equal(alone.runes.filter(Boolean).length, 2); assert.equal(alone.runes[0].n, 1); assert.equal(alone.intro[0].lost, null);
  assert.equal(total([{id: 'folie', n: 2}]), 170);
  const flat = Engine.startCombat(run, MapGen.MOBS[0], 2, {flat: true}); assert.equal(flat.runes.filter(Boolean).length, 4, 'les combats de règles ne détruisent rien');
});

test('v12.14 Alchimie Noire : 1er Lancer du combat en Paire ou moins, une face reçoit un Sceau Or ou de l’Acier pour la run', () => {
  const run = mk(['alchimie', 'sculpteur']);
  const first = launch(deal(duel(run), ['epee', 'epee', 'or', 'bouclier', 'surcharge'])), ev = first.events.filter(e => e.t === 'transmute');
  assert.equal(ev.length, 1); const {die, side} = ev[0];
  assert.ok(ev[0].seal ? first.state.fseals[die][side] === 'or' : first.state.fmats[die][side] === 'acier');
  assert.equal(first.state.runes[1].n, 1, 'Sculpteur grandit');
  const kept = won(run, first.state); assert.ok(ev[0].seal ? kept.fseals[die][side] === 'or' : kept.fmats[die][side] === 'acier');
  assert.equal(launch(deal(first.state, ['epee', 'or', 'poison', 'bouclier', 'surcharge'])).events.filter(e => e.t === 'transmute').length, 0, 'seulement le 1er Lancer');
  assert.equal(launch(deal(duel(run), ['epee', 'epee', 'epee', 'bouclier', 'surcharge'])).events.filter(e => e.t === 'transmute').length, 0, 'un Brelan : rien');
  assert.equal(launch(deal(duel(mk([{id: 'alchimie', plus: true}])), ['epee', 'or', 'poison', 'bouclier', 'surcharge'])).events.filter(e => e.t === 'transmute').length, 2);
});

test('v12.14 Rune Épuration : +8 Or la 1re fois du combat où l’on relance exactement 1 dé', () => {
  let c = deal(duel(mk(['tri'])), ['epee', 'epee', 'or', 'bouclier', 'surcharge']); c.rolls = 3;
  const many = Engine.act(c, {type: 'reroll'}); assert.ok(!many.events.some(e => e.refine));
  c = many.state; for (let k = 0; k < 4; k++) c = Engine.act(c, {type: 'lock', k}).state;
  const one = Engine.act(c, {type: 'reroll'}); assert.deepEqual(one.events.filter(e => e.refine).map(e => e.amount), [12]); assert.equal(one.state.goldEarned, 12);
  assert.ok(!Engine.act(one.state, {type: 'reroll'}).events.some(e => e.refine), 'une seule fois par combat');
});

test('v12.14 Boussole : 2 faces identiques comptent comme un Brelan, 3 comme un Carré ; Full et Double Paire inchangés', () => {
  const id = (faces, ease) => Dice.combo(faces, {}, ease).id;
  const hands = [['epee', 'epee', 'or', 'bouclier', 'surcharge'], ['epee', 'epee', 'epee', 'bouclier', 'surcharge'], ['epee', 'epee', 'epee', 'bouclier', 'bouclier'], ['epee', 'epee', 'or', 'bouclier', 'bouclier'], ['epee', 'or', 'poison', 'bouclier', 'surcharge'], ['epee', 'epee', 'epee', 'epee', 'surcharge']];
  assert.deepEqual(hands.map(h => id(h, false)), ['paire', 'brelan', 'full', 'double', null, 'carre']);
  assert.deepEqual(hands.map(h => id(h, true)), ['brelan', 'carre', 'full', 'double', null, 'carre']);
  assert.deepEqual(hands.map(h => !!Dice.combo(h, {}, true).eased), [true, true, false, false, false, false]);
  const out = launch(deal(duel(mk(['boussole'])), hands[0])), vol = out.events.find(e => e.t === 'volley');
  assert.equal(vol.combo, 'brelan'); assert.deepEqual(out.events.filter(e => e.compass).map(e => e.amount), [2]);
  const off = deal(duel(mk(['boussole'])), hands[0]); off.runes[0].off = true; assert.equal(launch(off).events.find(e => e.t === 'volley').combo, 'paire', 'une Boussole éteinte ne compte pas');
  assert.equal(launch(deal(duel(mk()), hands[0])).events.find(e => e.t === 'volley').combo, 'paire');
});

test('v12.14 Gros Michel : 1 chance sur 6 de se détruire en fin de combat gagné, ce qui ouvre Cavendish en Boutique pour la run', () => {
  let gone = 0; const N = 600;
  for (let seed = 1; seed <= N; seed++) { const run = {...mk(['michel']), rng: seed * 7919}, after = won(run, {...duel(run), rng: seed * 7919});
    if ((after.lost || []).includes('michel')) { gone++; assert.deepEqual(after.tokens, ['cavendish']); assert.ok(!after.runes.some(r => r && r.id === 'michel')); } else assert.ok(!after.tokens); }
  assert.ok(gone > N / 6 * .7 && gone < N / 6 * 1.3, `${gone} destructions sur ${N}`);
  const all = Runes.CATALOG.map(r => r.id), seen = tokens => { let n = 0; for (let seed = 1; seed <= 300; seed++) n += Engine.openShop({...mk(), rng: seed, ...(tokens ? {tokens} : {})}, all).shop.items.filter(it => it.id === 'cavendish').length; return n; };
  assert.equal(seen(null), 0, 'jamais Cavendish avant'); assert.ok(seen(['cavendish']) > 0, 'Cavendish peut sortir ensuite');
  { let n = 0; for (let seed = 1; seed <= 200; seed++) { const run = {...mk(['cavendish']), rng: seed * 31}; if ((won(run, {...duel(run), rng: seed * 31}).lost || []).length) n++; } assert.ok(n <= 2, 'Cavendish ne se détruit presque jamais'); }
  for (let seed = 1; seed <= 100; seed++) { const w = Engine.rollReward({...mk(), rng: seed}, 'elite', all).reward; assert.notEqual(w.rune, 'cavendish'); }
});
