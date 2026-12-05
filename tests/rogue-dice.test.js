const test = require('node:test');
const assert = require('node:assert/strict');
const Dice = require('../rogue-dice.js');
const Runes = require('../rogue-runes.js');
const Engine = require('../rogue-engine.js');

const player = (over = {}) => ({...Engine.playerStats({level: 10, endurance: 10, critChance: 0, classKey: 'ms', weapon: 'n'}), baseDmg: 20, parry: 20, ...over});
const run = (over = {}) => ({...Engine.newRun({seed: 7, player: over.player || player(), gold: over.gold || 0, deck: over.deck}), ...over});
const bar = (...ids) => [0, 1, 2, 3].map(i => ids[i] ? (typeof ids[i] === 'string' ? {id: ids[i]} : ids[i]) : null);
/* Combat « à plat », arme pas encore prête : chaque Épée est une Attaque de base simple */
const fight = (over = {}, enemy = 'golem', hand) => { const c = Engine.startCombat(run(over), enemy, 1, {flat: true}); c.weaponReadyTurn = 99; c.enemy.hp = c.enemy.maxHp = 100000; if (hand) c.hand = hand.map(f => ({f, lock: false})); return c; };
const play = (c, action) => { const out = Engine.act(c, typeof action === 'string' ? {type: action} : action); assert.equal(out.error, undefined, `refusé : ${out.error}`); return out; };
const hits = ev => ev.filter(e => e.t === 'hit');
const T = Engine.TUNE.dice;
/* Dégâts d'une Épée, calculés dans le même ordre que le moteur (x : force de la face, m : combinaison, over : bonus de Surcharge) */
const sw = (x = 1, m = 1, over = 1, rune = 1) => Math.round(20 * (T.sword * x * m) * over * rune);

/* ---------- Module pur ---------- */
test('dés : 5 dés de 6 faces, et chaque Deck a ses faces', () => {
  assert.deepEqual([Dice.DICE, Dice.SIDES, Dice.ROLLS], [5, 6, 2]);
  const tally = deck => { const out = {}; for (const f of Dice.DECK_FACES[deck]) out[f] = (out[f] || 0) + 1; return out; };
  assert.deepEqual(tally('aventurier'), {epee: 2, bouclier: 2, surcharge: 1, or: 1});
  assert.deepEqual(tally('chasseur'), {epee: 2, bouclier: 1, surcharge: 2, or: 1}, 'un Bouclier devient une Surcharge');
  assert.deepEqual(tally('alchimiste'), {epee: 1, bouclier: 2, surcharge: 1, poison: 2}, 'une Épée et l’Or deviennent 2 Poisons');
  assert.deepEqual(tally('marchand'), {epee: 2, bouclier: 2, or: 2}, 'une face Or de plus');
  for (const deck of Object.keys(Engine.DECKS)) { const d = Dice.forDeck(deck); assert.ok(Dice.valid(d)); assert.deepEqual(d[0], Dice.DECK_FACES[deck]); assert.notEqual(d[0], d[1], 'chaque dé est indépendant'); }
  assert.ok(Dice.valid(Dice.forDeck('inconnu')));
  assert.equal(Dice.valid([['epee']]), false);
  assert.deepEqual(Dice.SPECIAL.sort(), ['epee2', 'epineux', 'joker', 'lingot', 'poison2', 'surcharge2']);
  for (const f of Object.values(Dice.FACES)) assert.ok(f.name[0] && f.name[1] && f.desc[0] && f.desc[1]);
  for (const c of Object.values(Dice.COMBOS)) assert.ok(c.name[0] && c.name[1] && c.desc[0].includes('#') && c.desc[1].includes('#'));
});

test('combinaisons : Paire, Double Paire, Brelan, Full, Carré / Quinte, aux multiplicateurs du cahier des charges', () => {
  const k = hand => Dice.combo(hand.split(' '), {});
  assert.deepEqual([k('epee bouclier surcharge or poison').id, k('epee bouclier surcharge or poison').mult], [null, 1]);
  assert.deepEqual([k('epee epee bouclier surcharge or').id, k('epee epee bouclier surcharge or').mult, k('epee epee bouclier surcharge or').kinds], ['paire', 1.25, ['E']]);
  assert.deepEqual([k('epee epee bouclier bouclier or').id, k('epee epee bouclier bouclier or').mult, k('epee epee bouclier bouclier or').kinds], ['double', 1.5, ['E', 'B']]);
  assert.deepEqual([k('or or or bouclier epee').id, k('or or or bouclier epee').mult, k('or or or bouclier epee').kinds], ['brelan', 1.75, ['O']]);
  const full = k('epee epee epee bouclier bouclier');
  assert.deepEqual([full.id, full.mult, full.kinds, full.again, full.crit], ['full', 2, ['E', 'B'], true, false]);
  const four = k('epee epee epee epee or'), five = k('bouclier bouclier bouclier bouclier bouclier');
  assert.deepEqual([four.id, four.mult, four.kinds, four.crit, four.size], ['carre', 3, ['E'], true, 4]);
  assert.deepEqual([five.id, five.mult, five.kinds, five.crit, five.size], ['carre', 3, ['B'], true, 5]);
  /* une face spéciale compte dans la famille de sa face simple */
  assert.equal(k('epee epee2 or bouclier poison').id, 'paire');
  assert.equal(k('bouclier epineux epineux or poison').id, 'brelan');
});

test('Joker : il rejoint le plus gros groupe pour compléter la combinaison', () => {
  const k = hand => Dice.combo(hand.split(' '), {});
  assert.deepEqual([k('epee joker bouclier or poison').id, k('epee joker bouclier or poison').as[1]], ['paire', 'E']);
  assert.equal(k('epee epee joker bouclier bouclier').id, 'full', '2 + 2 + Joker = Full');
  assert.equal(k('or or or joker epee').id, 'carre');
  assert.equal(k('joker joker joker joker joker').id, 'carre', '5 Jokers : une Quinte d’Épées');
  assert.deepEqual(k('joker joker joker joker joker').as, ['E', 'E', 'E', 'E', 'E']);
  assert.deepEqual(k('bouclier bouclier joker or poison').kinds, ['B']);
});

test('Sceaux de Combinaison : +1 niveau, aux gains du cahier des charges, jusqu’au niveau 9', () => {
  const gain = id => Math.round((Dice.multOf({[id]: 1}, id) - Dice.multOf({}, id)) * 100) / 100;
  assert.deepEqual(Dice.ORDER.map(gain), [.75, .5, .4, .3, .25], 'Carré/Quinte, Full, Brelan, Double Paire, Paire');
  let lv = {};
  lv = Dice.levelUp(lv, 'paire'); lv = Dice.levelUp(lv, 'paire');
  assert.deepEqual([Dice.levelOf(lv, 'paire'), Dice.multOf(lv, 'paire'), Dice.levelOf(lv, 'full')], [3, 1.75, 1]);
  assert.equal(Dice.combo(['epee', 'epee', 'or', 'bouclier', 'poison'], lv).mult, 1.75);
  assert.equal(Dice.combo(['epee', 'epee', 'or', 'bouclier', 'poison'], lv).level, 3);
  assert.equal(Dice.levelUp(lv, 'inconnu'), null);
  let top = {}; for (let n = 0; n < 8; n++) top = Dice.levelUp(top, 'carre');
  assert.equal(Dice.levelOf(top, 'carre'), 9);
  assert.equal(Dice.levelUp(top, 'carre'), null, 'niveau maximum');
});

test('Booster de Faces : remplacer une face d’un dé sans toucher aux autres', () => {
  const dice = Dice.forDeck('aventurier'), next = Dice.setFace(dice, 2, 5, 'joker');
  assert.equal(next[2][5], 'joker');
  assert.equal(dice[2][5], 'or', 'l’original n’est pas modifié');
  assert.deepEqual(next[1], dice[1]);
  assert.equal(Dice.setFace(dice, 9, 0, 'joker'), null);
  assert.equal(Dice.setFace(dice, 0, 0, 'inconnue'), null);
});

/* ---------- Tour de jeu ---------- */
test('début de tour : 5 dés lancés tout seuls, 2 Relances, et la même graine donne le même lancer', () => {
  const a = Engine.startCombat(run(), 'golem', 1), b = Engine.startCombat(run(), 'golem', 1), other = Engine.startCombat({...run(), rng: 99}, 'golem', 1);
  assert.equal(a.hand.length, 5);
  assert.ok(a.hand.every((h, k) => a.dice[k].includes(h.f) && h.lock === false));
  assert.deepEqual([a.rolls, Engine.ROLLS, Engine.available(a).rolls, Engine.available(a).reroll, Engine.available(a).volley], [2, 2, 2, true, true]);
  assert.deepEqual(a.hand, b.hand);
  const seen = new Set(); for (let s = 1; s <= 30; s++) seen.add(Engine.startCombat({...run(), rng: s}, 'golem', 1).hand.map(h => h.f).join());
  assert.ok(seen.size > 20, 'les lancers varient avec la graine');
  assert.ok(other.hand);
  /* les dés ne décalent pas le hasard du combat (critiques, intentions) */
  assert.equal(a.rng, run().rng);
});

test('verrouiller et relancer : seuls les dés libres changent, 2 fois par tour', () => {
  let c = fight({}, 'golem', ['epee', 'epee', 'or', 'or', 'or']);
  c = play(c, {type: 'lock', k: 0}).state; c = play(c, {type: 'lock', k: 1}).state;
  assert.deepEqual(c.hand.map(h => h.lock), [true, true, false, false, false]);
  const out = play(c, 'reroll');
  assert.deepEqual(out.events[0].rolled, [false, false, true, true, true]);
  assert.deepEqual([out.state.hand[0].f, out.state.hand[1].f, out.state.rolls], ['epee', 'epee', 1]);
  assert.ok(out.state.hand.every((h, k) => out.state.dice[k].includes(h.f)));
  const two = play(out.state, 'reroll').state;
  assert.equal(two.rolls, 0);
  assert.equal(Engine.act(two, {type: 'reroll'}).error, 'rolls');
  assert.equal(Engine.available(two).reroll, false);
  /* déverrouiller, puis tout verrouiller : rien à relancer */
  assert.equal(play(c, {type: 'lock', k: 0}).state.hand[0].lock, false);
  let all = c; for (const k of [2, 3, 4]) all = play(all, {type: 'lock', k}).state;
  assert.equal(Engine.act(all, {type: 'reroll'}).error, 'locked');
  assert.equal(Engine.act(c, {type: 'lock', k: 7}).error, 'die');
  /* un lancer donne bien toutes les faces du dé au fil des graines */
  const faces = new Set(); for (let s = 1; s <= 60; s++) faces.add(play({...fight(), drng: s}, 'reroll').state.hand[0].f);
  assert.deepEqual([...faces].sort(), ['bouclier', 'epee', 'or', 'surcharge']);
});

test('volée : chaque Épée est une Attaque de base, chaque Bouclier une Parade, puis l’ennemi joue', () => {
  const c = fight({}, 'golem', ['epee', 'bouclier', 'surcharge', 'or', 'poison']);
  const out = play(c, 'volley'), ev = out.events, s = out.state;
  assert.deepEqual([ev[0].t, ev[0].combo, ev[0].mult], ['volley', null, 1]);
  assert.equal(hits(ev).length, 1);
  assert.equal(hits(ev)[0].action, 'basic');
  assert.equal(hits(ev)[0].dmg, sw(1, 1, 1 + T.over), 'une Épée, boostée par la Surcharge du même tour');
  assert.equal(ev.find(e => e.t === 'shield').amount, Math.round(20 * T.shield));
  assert.equal(ev.find(e => e.t === 'gold').amount, T.gold);
  assert.equal(ev.find(e => e.t === 'poisoned').amount, Math.round(20 * T.poison));
  assert.equal(ev.find(e => e.t === 'poisonTick').dmg, Math.round(20 * T.poison), 'le Poison frappe dès la fin du tour');
  assert.equal(s.enemy.poison, Math.floor(Math.round(20 * T.poison) * T.poisonKeep));
  assert.ok(ev.some(e => e.t === 'enemy'), 'l’ennemi joue juste après');
  assert.deepEqual([s.turn, s.hand.length, s.rolls, s.goldEarned], [2, 5, 2, T.gold], 'tour suivant : nouveaux dés, 2 Relances');
  assert.equal(ev.filter(e => e.t === 'roll' && e.first).length, 1);
  /* ordre : Boucliers, Surcharges, Épées, Poison, Or */
  const order = ev.filter(e => ['shield', 'over', 'hit', 'poisoned', 'gold'].includes(e.t)).map(e => e.t);
  assert.deepEqual(order, ['shield', 'over', 'hit', 'poisoned', 'gold']);
});

test('volée : le multiplicateur de la combinaison ne touche que ses faces', () => {
  const dmgOf = hand => hits(play(fight({}, 'golem', hand), 'volley').events).map(h => h.dmg);
  const one = sw();
  assert.deepEqual(dmgOf(['epee', 'bouclier', 'or', 'poison', 'surcharge'].slice(0, 4).concat('poison')), [one]);
  assert.deepEqual(dmgOf(['epee', 'epee', 'bouclier', 'or', 'poison']), [sw(1, 1.25), sw(1, 1.25)], 'Paire d’Épées');
  assert.deepEqual(dmgOf(['epee', 'bouclier', 'bouclier', 'or', 'poison']), [one], 'Paire de Boucliers : l’Épée reste à ×1');
  const pairB = play(fight({}, 'golem', ['epee', 'bouclier', 'bouclier', 'or', 'poison']), 'volley').events.filter(e => e.t === 'shield').map(e => e.amount);
  assert.deepEqual(pairB, [Math.round(20 * T.shield * 1.25), Math.round(20 * T.shield * 1.25)]);
  const dbl = play(fight({}, 'golem', ['epee', 'epee', 'or', 'or', 'poison']), 'volley').events;
  assert.deepEqual([hits(dbl)[0].dmg, dbl.find(e => e.t === 'gold').amount], [sw(1, 1.5), Math.round(T.gold * 2 * 1.5)], 'Double Paire : ×1,5 sur les deux');
  const lv = play(fight({combos: {paire: 2}}, 'golem', ['epee', 'epee', 'bouclier', 'or', 'poison']), 'volley').events;
  assert.deepEqual([lv[0].level, lv[0].mult, hits(lv)[0].dmg], [3, 1.75, sw(1, 1.75)], 'Paire Niv. 3');
});

test('Carré / Quinte : ×3 et tous les coups sont critiques. Full : ×2 et la 1re Rune rejoue', () => {
  const four = play(fight({}, 'golem', ['epee', 'epee', 'epee', 'epee', 'or']), 'volley').events;
  assert.equal(hits(four).length, 4);
  assert.ok(hits(four).every(h => h.crit && h.dmg === Math.round(20 * (T.sword * 3) * 2)));
  assert.equal(four.find(e => e.t === 'gold').amount, T.gold, 'le 5e dé reste à ×1');
  const plain = play(fight({runes: bar('plaie')}, 'golem', ['epee', 'epee', 'epee', 'or', 'poison']), 'volley').events;
  assert.ok(hits(plain).every(h => !h.crit));
  /* Full : Surcharge (+12 par attaque déjà jouée) compte deux fois sur chaque coup */
  const full = play(fight({runes: bar('surcharge')}, 'golem', ['epee', 'epee', 'epee', 'bouclier', 'bouclier']), 'volley').events;
  const base = 20 * (T.sword * 2);
  assert.deepEqual(hits(full).map(h => h.dmg), [Math.round(base), Math.round(base + 12 * 2), Math.round(base + 24 * 2)]);
  assert.equal(hits(full)[1].steps.filter(s => s.id === 'surcharge').length, 2);
  assert.equal(hits(full)[1].steps.filter(s => s.again).length, 1);
  const brelan = play(fight({runes: bar('surcharge')}, 'golem', ['epee', 'epee', 'epee', 'bouclier', 'or']), 'volley').events;
  assert.equal(hits(brelan)[1].steps.filter(s => s.id === 'surcharge').length, 1, 'un Brelan ne rejoue pas la Rune');
  assert.equal(Runes.evaluate(bar('plaie', 'sanguinaire'), {kind: 'damage', action: 'basic', base: 10, enemyBleed: 1, again: true}).total, (10 + 20 + 20) * 1.5, 'seule la 1re Rune rejoue');
});

test('les Runes voient les dés comme des actions : Écho, Tempo, Lame crantée, Rempart', () => {
  const echo = hits(play(fight({runes: bar('echo')}, 'golem', ['epee', 'or', 'or', 'bouclier', 'poison']), 'volley').events);
  assert.equal(echo.length, 2, 'la 1re Épée du tour se redéclenche');
  const tempo = hits(play(fight({runes: bar('tempo')}, 'golem', ['epee', 'epee', 'bouclier', 'or', 'poison']), 'volley').events);
  assert.equal(tempo[1].dmg, sw(1, 1.25, 1, 1.35));
  const lame = play(fight({runes: bar('lame')}, 'golem', ['epee', 'epee', 'epee', 'or', 'poison']), 'volley').events;
  assert.equal(lame.filter(e => e.t === 'bleed').length, 3);
  const rempart = play(fight({runes: bar('rempart')}, 'golem', ['bouclier', 'or', 'or', 'epee', 'poison']), 'volley').events;
  assert.equal(rempart.find(e => e.t === 'shield').amount, Math.round(20 * T.shield) + Runes.amount({id: 'rempart'}, {s: fight().ks}));
});

test('arme : quand elle est prête, la 1re Épée devient l’Attaque d’arme, puis elle recharge', () => {
  const c = fight({}, 'golem', ['epee', 'epee', 'or', 'bouclier', 'poison']); c.weaponReadyTurn = 1;
  const out = play(c, 'volley');
  assert.deepEqual(hits(out.events).map(h => h.action), ['weapon', 'basic']);
  assert.equal(hits(out.events)[0].dmg, Math.round(20 * (2.6 * (T.sword * 1.25))), 'Estoc ×2,6, avec la face et la Paire');
  assert.ok(out.state.weaponReadyTurn > 2);
  assert.equal(Engine.preview(c).dice.weaponReady, true);
  assert.equal(Engine.preview(out.state).dice.weaponReady, false);
  const next = {...out.state, hand: ['epee', 'or', 'or', 'bouclier', 'poison'].map(f => ({f, lock: false}))};
  assert.deepEqual(hits(play(next, 'volley').events).map(h => h.action), ['basic'], 'pas d’arme pendant la recharge');
  /* sans Épée, l'arme reste prête */
  const none = {...c, hand: ['or', 'or', 'or', 'bouclier', 'poison'].map(f => ({f, lock: false}))};
  assert.equal(play(none, 'volley').state.weaponReadyTurn, 1);
});

test('Compétence de classe : elle part avec 2 Surcharges ou plus, avant les Épées', () => {
  const one = play(fight({}, 'golem', ['surcharge', 'epee', 'or', 'bouclier', 'poison']), 'volley').events;
  assert.equal(one.filter(e => e.t === 'skill').length, 0);
  const two = play(fight({}, 'golem', ['surcharge', 'surcharge', 'epee', 'or', 'poison']), 'volley').events;
  assert.equal(two.filter(e => e.t === 'skill').length, 1);
  assert.deepEqual(hits(two).map(h => h.action), ['skill', 'basic']);
  const over = two.find(e => e.t === 'over');
  assert.deepEqual([over.dmg, over.crit], [Math.round(T.over * 2 * 1.25 * 100), Math.round(T.overCrit * 2 * 1.25 * 100)], 'Paire de Surcharges : le bonus est multiplié aussi');
  /* Surcharge ×2 vaut deux Surcharges pour le bonus, mais une seule face pour déclencher la Compétence */
  const big = play(fight({}, 'golem', ['surcharge2', 'epee', 'or', 'bouclier', 'poison']), 'volley').events;
  assert.equal(big.find(e => e.t === 'over').dmg, Math.round(T.over * 2 * 100));
  assert.equal(big.filter(e => e.t === 'skill').length, 0);
});

test('faces spéciales : Double Épée, Bouclier Épineux, Poison+, Lingot d’Or', () => {
  const sword = hits(play(fight({}, 'golem', ['epee2', 'or', 'surcharge', 'bouclier', 'poison']), 'volley').events);
  assert.equal(sword[0].dmg, sw(2, 1, 1 + T.over));
  const gold = play(fight({}, 'golem', ['lingot', 'epee', 'surcharge', 'bouclier', 'poison']), 'volley').events.find(e => e.t === 'gold');
  assert.equal(gold.amount, T.gold * 3);
  const poison = play(fight({}, 'golem', ['poison2', 'epee', 'surcharge', 'bouclier', 'or']), 'volley').events.find(e => e.t === 'poisoned');
  assert.equal(poison.amount, Math.round(20 * T.poison * 2));
  /* Bouclier Épineux : chaque coup ennemi du tour lui renvoie des dégâts */
  const c = fight({}, 'loup', ['epineux', 'or', 'or', 'or', 'or']);
  const out = play(c, 'volley'), enemyHits = out.events.filter(e => e.t === 'hurt' && e.source === 'attack').length;
  assert.equal(enemyHits, 2, 'le Loup mord deux fois au tour 1');
  const riposte = hits(out.events).filter(h => h.action === 'riposte').reduce((a, h) => a + h.dmg, 0);
  assert.equal(c.enemy.hp - out.state.enemy.hp - riposte, 2 * Math.round(20 * T.spikes));
  assert.equal(out.state.spikes, 0, 'remis à zéro au tour suivant');
});

test('Poison : il se cumule, ignore la Garde et baisse d’un quart à chaque fin de tour', () => {
  let c = fight({}, 'colosse', ['poison', 'poison', 'poison', 'or', 'bouclier']);
  const guard = c.enemy.guard;
  assert.ok(guard > 0);
  const out = play(c, 'volley'), amount = Math.round(20 * T.poison * 3 * 1.75);
  assert.equal(out.events.find(e => e.t === 'poisoned').amount, amount, 'Brelan de Poison ×1,75');
  assert.equal(c.enemy.hp - out.state.enemy.hp, amount, 'la Garde n’absorbe rien');
  const second = play({...out.state, hand: ['poison', 'or', 'or', 'bouclier', 'bouclier'].map(f => ({f, lock: false}))}, 'volley');
  assert.equal(second.events.find(e => e.t === 'poisoned').total, Math.floor(amount * T.poisonKeep) + Math.round(20 * T.poison), 'il se cumule');
});

test('PA devenus Relances : Potion d’énergie, Calice, Sablier fêlé, Parade parfaite, Siphon, tempête du Blizzard', () => {
  const potion = Engine.act(fight({potions: ['energie', null]}), {type: 'potion', slot: 0}).state;
  assert.equal(potion.rolls, 4, '+2 Relances tout de suite');
  assert.equal(Engine.startCombat({...run(), relics: ['sablier']}, 'golem', 1, {flat: true}).rolls, 3);
  const calice = Engine.startCombat({...run(), relics: ['calice']}, 'golem', 1, {flat: true});
  assert.equal(calice.rolls, 3);
  assert.equal(play(calice, 'volley').state.rolls, 3, 'à chaque tour');
  /* Parade parfaite : +1 Relance au tour suivant */
  const block = fight({}, 'loup', ['bouclier', 'bouclier', 'bouclier', 'bouclier', 'bouclier']);
  const perfect = play(block, 'volley');
  assert.ok(perfect.events.some(e => e.t === 'perfectParry'));
  assert.equal(perfect.state.rolls, 3);
  /* Siphon de l'Acolyte : −1 Relance au tour d'après si son coup touche */
  let ac = fight({}, 'acolyte', ['or', 'or', 'or', 'or', 'or']);
  ac = play(ac, 'volley').state; ac = play({...ac, hand: ['or', 'or', 'or', 'or', 'or'].map(f => ({f, lock: false}))}, 'volley').state;
  const sapped = play({...ac, hand: ['or', 'or', 'or', 'or', 'or'].map(f => ({f, lock: false}))}, 'volley');
  assert.ok(sapped.events.some(e => e.t === 'sap'));
  assert.equal(sapped.state.rolls, 1);
  /* Blizzard : le tour où la tempête est annoncée, 1 Relance en moins */
  let bz = fight({}, 'blizzard', ['or', 'or', 'or', 'or', 'or']);
  assert.equal(bz.rolls, 2);
  bz = play(bz, 'volley').state;
  const storm = play({...bz, hand: ['or', 'or', 'or', 'or', 'or'].map(f => ({f, lock: false}))}, 'volley');
  assert.deepEqual([Engine.intentView(storm.state).gust, storm.state.rolls], [1, 1]);
  assert.ok(storm.events.some(e => e.t === 'gust'));
  assert.equal(play({...storm.state, hand: ['or', 'or', 'or', 'or', 'or'].map(f => ({f, lock: false}))}, 'volley').state.rolls, 2);
});

test('Élan et Métronome parlent le langage des dés', () => {
  const next = (runes, hand) => play(fight({runes: bar(...runes)}, 'golem', hand), 'volley').state.rolls;
  assert.equal(next(['elan'], ['epee', 'epee', 'epee', 'or', 'bouclier']), 3, '3 Épées : +1 Relance');
  assert.equal(next(['elan'], ['epee', 'epee', 'or', 'or', 'bouclier']), 2);
  assert.equal(next(['metronome'], ['or', 'or', 'or', 'epee', 'bouclier']), 3, 'Brelan tout juste');
  assert.equal(next(['metronome'], ['or', 'or', 'or', 'epee', 'epee']), 2, 'un Full n’est pas un Brelan');
  assert.equal(next(['metronome'], ['or', 'or', 'epee', 'bouclier', 'poison']), 2);
});

test('Méduse et Archonte gardent leurs mécaniques avec les dés', () => {
  let m = fight({runes: bar('plaie', 'lame')}, 'medusa', ['or', 'or', 'or', 'or', 'or']);
  m = play(m, 'volley').state;
  const gaze = play({...m, hand: ['or', 'or', 'or', 'or', 'or'].map(f => ({f, lock: false}))}, 'volley');
  assert.ok(gaze.events.some(e => e.t === 'petrify'));
  assert.equal(gaze.state.runes.filter(r => r && r.stone).length, 1);
  let a = fight({runes: bar('plaie', 'lame', 'echo')}, 'archonte', ['or', 'or', 'or', 'or', 'or']);
  for (let k = 0; k < 2; k++) a = play({...a, hand: ['or', 'or', 'or', 'or', 'or'].map(f => ({f, lock: false}))}, 'volley').state;
  const twist = play({...a, hand: ['or', 'or', 'or', 'or', 'or'].map(f => ({f, lock: false}))}, 'volley');
  assert.ok(twist.events.some(e => e.t === 'distort'));
  assert.equal(twist.state.locked, true);
  assert.equal(Engine.act(twist.state, {type: 'reorder', order: [1, 0, 2, 3]}).error, 'locked');
});

test('la volée qui tue l’ennemi termine le combat sans tour ennemi, et note les combinaisons', () => {
  const c = fight({}, 'golem', ['epee', 'epee', 'epee', 'epee', 'epee']); c.enemy.hp = 5;
  const out = play(c, 'volley');
  assert.equal(out.state.over, 'win');
  assert.ok(!out.events.some(e => e.t === 'enemy'));
  assert.deepEqual(out.state.stats.combos, {carre: 1});
  assert.equal(out.state.stats.maxActionsTurn, 5);
  assert.ok(Engine.unlocksFrom(run(), out.state).includes('miroir'), 'un Carré ou une Quinte débloque le Miroir');
  assert.equal(Engine.act(out.state, {type: 'volley'}).error, 'over');
  const done = Engine.finishCombat(run(), out.state);
  assert.ok(Dice.valid(done.dice));
});

/* ---------- Boutique et récompenses ---------- */
test('Boutique : Booster de Faces à 35 Or (1 face parmi 3) et Sceau de Combinaison à 30 Or (1 parmi 3)', () => {
  const r = run({gold: 100}), shop = Engine.openShop(r).shop;
  assert.deepEqual([shop.booster.price, shop.booster.faces.length, shop.combo.price, shop.combo.offer.length], [35, 3, 30, 3]);
  assert.ok(shop.booster.faces.every(f => Dice.SPECIAL.includes(f)) && new Set(shop.booster.faces).size === 3);
  assert.ok(shop.combo.offer.every(id => Dice.COMBOS[id]) && new Set(shop.combo.offer).size === 3);
  const face = shop.booster.faces[1], b = Engine.shopBuyBooster(r, shop, 1, 3, 2);
  assert.deepEqual([b.run.gold, b.run.dice[3][2], b.shop.booster.sold, b.shop.spent], [65, face, true, 35]);
  assert.deepEqual(b.run.dice[0], r.dice[0], 'les autres dés ne bougent pas');
  assert.equal(Engine.shopBuyBooster(b.run, b.shop, 0, 0, 0).error, 'sold');
  assert.equal(Engine.shopBuyBooster({...r, gold: 10}, shop, 0, 0, 0).error, 'gold');
  assert.equal(Engine.shopBuyBooster(r, shop, 5, 0, 0).error, 'pick');
  assert.equal(Engine.shopBuyBooster(r, shop, 0, 9, 0).error, 'slot');
  const id = shop.combo.offer[0], k = Engine.shopBuyCombo(b.run, b.shop, 0);
  assert.deepEqual([k.run.gold, k.run.combos[id], k.shop.combo.sold, k.shop.spent], [35, 1, true, 65]);
  assert.equal(Engine.shopBuyCombo(k.run, k.shop, 0).error, 'sold');
  assert.equal(Engine.shopBuyCombo({...r, gold: 5}, shop, 0).error, 'gold');
  /* la face achetée se retrouve bien dans les combats suivants */
  assert.equal(Engine.startCombat(b.run, 'golem', 1).dice[3][2], face);
  assert.equal(Engine.startCombat(k.run, 'golem', 1).combos[id], 1);
  /* relancer la Boutique garde le Booster et le Sceau */
  const again = Engine.shopReroll(r, shop).shop;
  assert.deepEqual([again.booster, again.combo], [shop.booster, shop.combo]);
  assert.equal(Engine.SHOP.reroll, 5);
  assert.equal(Engine.SHOP.rerollStep, 2);
});

test('une Élite laisse un Sceau de Combinaison au choix parmi 3, pas le Gardien ni les combats normaux', () => {
  for (let s = 1; s <= 15; s++) {
    const elite = Engine.rollReward({...run(), rng: s}, 'elite').reward;
    assert.ok(elite.combos.length === 3 && new Set(elite.combos).size === 3 && elite.combos.every(id => Dice.COMBOS[id]));
    assert.equal(Engine.rollReward({...run(), rng: s}, 'combat').reward.combos, null);
    assert.equal(Engine.rollReward({...run(), rng: s}, 'guardian').reward.combos, null);
  }
  const up = Engine.addCombo(run(), 'full');
  assert.deepEqual(up.combos, {full: 1});
  assert.equal(Engine.addCombo(run(), 'rien'), null);
});

test('équilibrage v11 : le soin après victoire est de 15 % et la relance de Boutique part de 5 Or', () => {
  const r = {...run(), hp: 10}, c = Engine.startCombat(r, 'golem', 1, {flat: true});
  assert.equal(Engine.finishCombat(r, {...c, over: 'win'}).hp, 10 + Math.round(r.player.maxHp * .15));
  assert.equal(Engine.rerollCost(Engine.openShop(run()).shop), 5);
});
