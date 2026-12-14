const test = require('node:test');
const assert = require('node:assert/strict');
const Dice = require('../rogue-dice.js');
const Runes = require('../rogue-runes.js');
const Engine = require('../rogue-engine.js');

const player = (over = {}) => ({...Engine.playerStats({level: 10, endurance: 10, critChance: 0, classKey: 'ms', weapon: 'n'}), baseDmg: 20, parry: 20, ...over});
/* 12.74.0 : easy = règles des 3 premières runs (2 Relances, ennemis de base) ; les règles d'après (TUNE.vet, vetDmg, vetRoll) ont leur propre test */
/* 12.78.0 : ces tests jouent les règles des dés sur 5 dés fixes (run d'avant le sac) : le dé n° k de la run est le dé n° k en jeu. Le sac a ses propres tests. */
const five = r => { const {kinds, ...rest} = r; return {...rest, dice: r.dice.slice(0, 5), mats: (r.mats || []).slice(0, 5), ...(r.fmats ? {fmats: r.fmats.slice(0, 5)} : {})}; };
const run = (over = {}) => ({...five(Engine.newRun({seed: 7, player: over.player || player(), gold: over.gold || 0, deck: over.deck})), easy: 1, ...over});
const bar = (...ids) => [0, 1, 2, 3].map(i => ids[i] ? (typeof ids[i] === 'string' ? {id: ids[i]} : ids[i]) : null);
/* Combat « à plat », arme pas encore prête : chaque Épée est une Attaque de base simple */
const fight = (over = {}, enemy = 'golem', hand) => { const c = Engine.startCombat(run(over), enemy, 1, {flat: true}); c.weaponReadyTurn = 99; c.enemy.hp = c.enemy.maxHp = 100000; if (hand) c.hand = hand.map(f => ({f, lock: false})); return c; };
const play = (c, action) => { const out = Engine.act(c, typeof action === 'string' ? {type: action} : action); assert.equal(out.error, undefined, `refusé : ${out.error}`); return out; };
const hits = ev => ev.filter(e => e.t === 'hit');
/* v12.4 : en duel, le total ennemi est la somme des dés affichés (même valeur pour une même face), à un arrondi près de l'intention */
const near = (a, b, msg, tol = 3) => assert.ok(Math.abs(a - b) <= tol, `${msg || ''} ${a} au lieu de ${b} (±${tol})`);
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
  assert.deepEqual(Dice.SPECIAL.sort(), ['berserk', 'croissance', 'echo', 'epee2', 'epineux', 'joker', 'lingot', 'miroir', 'poison2', 'sanglante', 'soin', 'surcharge2']);
  /* v12.15 : Caméléon (ancien Joker), Miroir et Sanglante sont rares : Boosters de la Boutique seulement */
  assert.deepEqual(Dice.RARE.slice().sort(), ['joker', 'miroir', 'sanglante']);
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
  assert.equal(hits(ev)[0].dmg, sw(1, 1, 1), 'une Épée, boostée par la Surcharge du même tour');
  assert.equal(ev.find(e => e.t === 'shield').amount, Math.round(20 * T.shield));
  assert.equal(ev.find(e => e.t === 'gold').amount, T.gold);
  assert.equal(ev.find(e => e.t === 'poisoned').amount, Math.round(20 * T.poison));
  assert.equal(ev.find(e => e.t === 'poisonTick').dmg, Math.round(20 * T.poison), 'le Poison frappe dès la fin du tour');
  assert.equal(s.enemy.poison, Math.floor(Math.round(20 * T.poison) * T.poisonKeep));
  assert.ok(ev.some(e => e.t === 'enemy'), 'l’ennemi joue juste après');
  assert.deepEqual([s.turn, s.hand.length, s.rolls, s.goldEarned], [2, 5, 2, T.gold], 'tour suivant : nouveaux dés, 2 Relances');
  assert.equal(ev.filter(e => e.t === 'roll' && e.first).length, 1);
  /* ordre : Boucliers, Surcharges, Épées, Poison, Or */
  const order = ev.filter(e => ['shield', 'charge', 'hit', 'poisoned', 'gold'].includes(e.t)).map(e => e.t);
  assert.deepEqual(order, ['shield', 'charge', 'hit', 'poisoned', 'gold']);
});

test('volée : le multiplicateur de la combinaison ne touche que ses faces', () => {
  const dmgOf = hand => hits(play(fight({}, 'golem', hand), 'volley').events).map(h => h.dmg);
  const one = sw();
  assert.deepEqual(dmgOf(['epee', 'bouclier', 'or', 'poison', 'surcharge'].slice(0, 4).concat('poison')), [one]);
  /* v12.8 : Emballement, le 2e coup du même lancer frappe ×(1 + T.chain) */
  assert.deepEqual(dmgOf(['epee', 'epee', 'bouclier', 'or', 'poison']), [sw(1, 1.25), Math.round(20 * T.sword * 1.25 * (1 + T.chain))], 'Paire d’Épées');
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
  assert.ok(hits(four).every((h, n) => h.crit && h.dmg === Math.round(20 * (T.sword * 3) * Math.pow(1 + T.chain, n) * 2)), 'Emballement : chaque coup ×1,12 de plus que le précédent');
  assert.deepEqual(hits(four).map(h => (h.steps.find(s => s.id === 'chain') || {n: 0}).n), [0, 1, 2, 3]);
  assert.equal(four.find(e => e.t === 'gold').amount, T.gold, 'le 5e dé reste à ×1');
  const plain = play(fight({runes: bar('plaie')}, 'golem', ['epee', 'epee', 'epee', 'or', 'poison']), 'volley').events;
  assert.ok(hits(plain).every(h => !h.crit));
  /* Full : Surcharge (+12 par attaque déjà jouée) compte deux fois sur chaque coup */
  const full = play(fight({runes: bar('surcharge')}, 'golem', ['epee', 'epee', 'epee', 'bouclier', 'bouclier']), 'volley').events;
  const base = 20 * (T.sword * 2);
  assert.deepEqual(hits(full).map(h => h.dmg), [Math.round(base), Math.round((base + 12 * 2) * (1 + T.chain)), Math.round((base + 24 * 2) * Math.pow(1 + T.chain, 2))]);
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
  assert.equal(tempo[1].dmg, Math.round(20 * T.sword * 1.25 * 1.35 * (1 + T.chain)));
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

test('12.77.0 face Charge : chaque éclair remplit la jauge, qui se garde d’un tour à l’autre ; jauge pleine, la Compétence se lance quand on veut', () => {
  assert.deepEqual([T.skillAt, T.chargeMax, T.hurtAt, T.hurtCharge], [3, 6, .1, 1]);
  const one = play(fight({}, 'golem', ['surcharge', 'epee', 'or', 'bouclier', 'poison']), 'volley');
  assert.equal(one.events.filter(e => e.t === 'skill').length, 0, 'la Compétence ne part plus toute seule');
  assert.deepEqual(one.events.filter(e => e.t === 'charge').map(e => [e.amount, e.total, e.need]), [[1, 1, 3]]);
  assert.equal(hits(one.events)[0].dmg, sw(), 'un éclair ne donne plus de dégâts en plus');
  assert.equal(one.state.charge, 1, 'la jauge survit au tour ennemi');
  assert.equal(Engine.act(one.state, {type: 'cast'}).error, 'charge', 'jauge pas pleine : refusé');
  /* Une Paire d'éclairs charge ×1,25 ; un éclair ×2 vaut 2 charges */
  assert.equal(play(fight({}, 'golem', ['surcharge', 'surcharge', 'epee', 'or', 'poison']), 'volley').state.charge, 2.5);
  assert.equal(play(fight({}, 'golem', ['surcharge2', 'epee', 'or', 'bouclier', 'poison']), 'volley').state.charge, 2);
  /* Jauge pleine : la Compétence se lance avant les dés, sans dépenser ni dé ni Relance, et la jauge se vide de 3 */
  const full = fight({}, 'golem', ['epee', 'epee', 'or', 'bouclier', 'poison']); full.charge = 4;
  assert.equal(Engine.available(full).cast, true);
  const cast = Engine.act(full, {type: 'cast'});
  assert.deepEqual(hits(cast.events).map(h => h.action), ['skill']);
  assert.deepEqual([cast.state.charge, cast.state.hand.length, cast.state.turn, cast.state.hand.some(h => h.lock)], [1, 5, full.turn, false]);
  assert.equal(Engine.available(cast.state).cast, false);
  assert.deepEqual(hits(play(cast.state, 'volley').events).map(h => h.action), ['basic', 'basic'], 'le Lancer se joue ensuite normalement');
  /* La jauge est plafonnée */
  const cap = fight({}, 'golem', ['surcharge', 'surcharge', 'surcharge', 'surcharge', 'surcharge']); cap.charge = 5;
  assert.equal(play(cap, 'volley').state.charge, T.chargeMax);
  /* Encaisser 10 % de ses PV max ou plus en un tour ennemi donne 1 charge */
  const hurt = real('golem'); hurt.hand = ['epee', 'or', 'or', 'or', 'or'].map(f => ({f, lock: false})); hurt.player.shield = 0;
  const after = Engine.act(hurt, {type: 'volley'});
  const lost = hurt.player.hp - after.state.player.hp;
  assert.equal(after.state.charge || 0, lost >= hurt.player.maxHp * T.hurtAt ? 1 : 0);
  assert.equal(after.events.some(e => e.t === 'charge' && e.why === 'hurt'), lost >= hurt.player.maxHp * T.hurtAt);
});

test('faces spéciales : Double Épée, Bouclier Épineux, Poison+, Lingot d’Or', () => {
  const sword = hits(play(fight({}, 'golem', ['epee2', 'or', 'surcharge', 'bouclier', 'poison']), 'volley').events);
  assert.equal(sword[0].dmg, sw(2, 1, 1));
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
  assert.equal(next(['elan'], ['epee', 'epee', 'epee', 'or', 'bouclier']), 2, 'v12.15 : l’Élan ne donne plus de Relance (il renforce les Épées)');
  assert.equal(next(['elan'], ['epee', 'epee', 'or', 'or', 'bouclier']), 2);
  assert.equal(next(['metronome'], ['or', 'or', 'or', 'epee', 'bouclier']), 3, 'Brelan');
  assert.equal(next(['metronome'], ['or', 'or', 'or', 'epee', 'epee']), 3, 'v12.5 : un Full compte aussi (Brelan ou mieux)');
  assert.equal(next(['metronome'], ['or', 'or', 'or', 'or', 'epee']), 3, 'et un Carré');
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
  assert.ok(Engine.unlocksFrom(run(), out.state).includes('souvenir'), 'v12.5 : un Carré ou une Quinte débloque la Réminiscence (le Miroir est libre)');
  assert.equal(Engine.act(out.state, {type: 'volley'}).error, 'over');
  const done = Engine.finishCombat(run(), out.state);
  assert.ok(Dice.valid(done.dice));
});

/* ---------- Boutique et récompenses ---------- */
test('Boutique : Booster de Faces à 32 Or (1 face parmi 3) et Sceau de Combinaison à 28 Or (1 parmi 3)', () => {
  const r = run({gold: 100}), shop = Engine.openShop(r).shop;
  assert.deepEqual([shop.booster.price, shop.booster.faces.length, shop.combo.price, shop.combo.offer.length], [32, 4, 28, 3], 'v12.13 : l’Aventurier voit 4 faces dans un Booster');
  assert.ok(shop.booster.faces.every(f => Dice.SPECIAL.includes(f)) && new Set(shop.booster.faces).size === 4);
  assert.ok(shop.combo.offer.every(id => Dice.COMBOS[id]) && new Set(shop.combo.offer).size === 3);
  const face = shop.booster.faces[1], b = Engine.shopBuyBooster(r, shop, 1, 3, 2);
  assert.deepEqual([b.run.gold, b.run.dice[3][2], b.shop.booster.sold, b.shop.spent], [68, face, true, 32]);
  assert.deepEqual(b.run.dice[0], r.dice[0], 'les autres dés ne bougent pas');
  assert.equal(Engine.shopBuyBooster(b.run, b.shop, 0, 0, 0).error, 'sold');
  assert.equal(Engine.shopBuyBooster({...r, gold: 10}, shop, 0, 0, 0).error, 'gold');
  assert.equal(Engine.shopBuyBooster(r, shop, 5, 0, 0).error, 'pick');
  assert.equal(Engine.shopBuyBooster(r, shop, 0, 9, 0).error, 'slot');
  const id = shop.combo.offer[0], k = Engine.shopBuyCombo(b.run, b.shop, 0);
  assert.deepEqual([k.run.gold, k.run.combos[id], k.shop.combo.sold, k.shop.spent], [40, 1, true, 60]);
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

/* ---------- v12 : le Duel de Dés ---------- */
const E12 = Engine;
const M12 = require('../rogue-map.js');
const real = (enemy, opts = {}, over = {}) => { const c = E12.startCombat(run(over), enemy, opts.floor || 1, {sabotage: false, ...opts}); c.weaponReadyTurn = 99; return c; };
/* Pose un sabotage à la main, comme le ferait le lancer de l'ennemi */
const sabotaged = (kind, die = 2, enemy = 'chevalier') => { const c = real(enemy); c.turn = 3; c.enemy.intent = {dmg: 40}; c.esig = JSON.stringify(c.enemy.intent);
  c.edice = [{k: 'atk', f: 'A3'}, {k: 'atk', f: 'A2'}, {k: 'atk', f: 'A2'}, {k: 'atk', f: 'A1'}, {k: kind, die}]; c.eexp = {atk: 1.4 + 2 * 1.1 + .7, guard: 0}; c.eidle = false;
  c.hand = ['epee', 'epee', 'bouclier', 'or', 'surcharge'].map(f => ({f, lock: false}));
  if (kind === 'gel') c.frozen = die; if (kind === 'brulure') c.burnt = die; if (kind === 'malediction') { c.hand[die].was = c.hand[die].f; c.hand[die].f = 'vide'; c.cursed = die; }
  return c; };

test('v12.2 duel 5 contre 5 : tous les ennemis lancent 5 vrais dés, un par effet et le reste en Attaque et en Garde', () => {
  assert.deepEqual(E12.EDICE, {mob: 5, elite: 5, boss: 5});
  for (const [id, def] of Object.entries(E12.ENEMIES)) {
    const intents = def.random || Array.from({length: 6}, (_, k) => def.intent(k + 1));
    intents.forEach((intent, k) => {
      const c = real(id); c.turn = k + 1; c.enemy.intent = intent; c.esig = null; E12.ensureDice(c);
      const dice = E12.enemyDice(c), view = E12.intentView(c), where = `${id} tour ${k + 1}`;
      assert.equal(dice.length, 5, where + ' : 5 dés');
      assert.equal(dice.some(d => d.k === 'idle' || (!d.f && !d.k)), false, where + ' : aucun dé vide');
      for (const fx of ['charge', 'weak', 'bleed', 'poison', 'chill', 'heal', 'temper', 'drain', 'sap', 'gust', 'petrify', 'distort', 'devour']) assert.equal(dice.filter(d => d.k === fx).length, intent[fx] ? 1 : 0, where + ' : ' + fx);
      assert.equal(dice.filter(d => d.k === 'atk').length > 0, !!intent.dmg, where + ' : dés d’Attaque');
      if (intent.guard) assert.ok(dice.some(d => d.k === 'guard'), where + ' : dés de Garde');
      for (const d of dice.filter(x => x.f)) assert.ok(E12.FOE.faces[d.f] && E12.FOE.faces[d.f].k === d.k);
      /* sans lancer (faces simples), il fait exactement son intention, et la somme des dés est le total affiché */
      const hits = intent.dmg ? intent.hits || 1 : 0, raw = E12.intentView({...c, edice: null});
      assert.deepEqual([view.total, view.hits, view.dmg], [raw.dmg * hits, hits, raw.dmg], where + ' : attaque');
      assert.equal(dice.filter(d => d.k === 'atk').reduce((a, d) => a + (d.hit || 0), 0), view.total, where + ' : somme des dés d’Attaque');
      assert.equal(dice.filter(d => d.k === 'guard').reduce((a, d) => a + (d.hit || 0), 0), view.guard, where + ' : somme des dés de Garde');
      if (intent.guard) assert.equal(view.guard, raw.guard, where + ' : Garde');
    });
  }
  /* Attaque et Garde le même tour : les dés se partagent selon ce que pèse chacune */
  const mix = real('sentinelle'); assert.deepEqual(E12.enemyDice(mix).map(d => d.k).sort(), ['atk', 'guard', 'guard', 'guard', 'guard']);
  /* un tour sans attaque ni Garde (le Chevalier arme son coup) : il se couvre avec une petite Garde, jamais de dé vide */
  const knight = real('chevalier', {flat: true}); knight.turn = 2; knight.enemy.intent = {charge: true}; knight.esig = null; E12.ensureDice(knight);
  assert.deepEqual(E12.enemyDice(knight).map(d => d.k), ['guard', 'guard', 'guard', 'guard', 'charge']);
  assert.deepEqual([E12.intentView(knight).guard, E12.intentView(knight).total, E12.intentView(knight).charge], [E12.FOE.idleGuard, 0, true]);
  /* les dés sont lancés à chaque début de tour, avant le joueur */
  const next = E12.act(real('loup'), {type: 'volley'});
  assert.ok(next.events.findIndex(e => e.t === 'foeRoll') > next.events.findIndex(e => e.t === 'roll' && e.first));
  assert.equal(next.events.find(e => e.t === 'foeRoll').dice.length, 5);
});

test('v12.2 combinaisons ennemies : Paire, Double Paire, Brelan, Full, Carré, Quinte, sur les dés qui montrent la même face', () => {
  const combo = faces => E12.foeCombo(faces);
  assert.deepEqual(combo(['A1', 'A2', 'A3', 'G1', 'G2']), {id: null, mult: 1, faces: []});
  assert.deepEqual(combo(['A2', 'A2', 'A3', 'G1', 'G2']), {id: 'paire', mult: 1.1, faces: ['A2']});
  assert.deepEqual(combo(['A2', 'A2', 'G1', 'G1', 'A3']), {id: 'double', mult: 1.15, faces: ['A2', 'G1']});
  assert.deepEqual(combo(['A2', 'A2', 'A2', 'G1', 'A3']), {id: 'brelan', mult: 1.25, faces: ['A2']});
  assert.deepEqual(combo(['A2', 'A2', 'A2', 'G1', 'G1']), {id: 'full', mult: 1.35, faces: ['A2', 'G1']});
  assert.deepEqual(combo(['A2', 'A2', 'A2', 'A2', 'G1']), {id: 'carre', mult: 1.5, faces: ['A2']});
  assert.deepEqual(combo(['A3', 'A3', 'A3', 'A3', 'A3']), {id: 'quinte', mult: 1.75, faces: ['A3']});
  assert.deepEqual(combo([]), {id: null, mult: 1, faces: []});
  assert.deepEqual(E12.FOE.order, ['quinte', 'carre', 'full', 'brelan', 'double', 'paire']);
  for (const id of E12.FOE.order) assert.ok(E12.FOE.names[id][0] && E12.FOE.names[id][1] && E12.FOE.combos[id] > 1);
  /* faces plus modestes sur un ennemi normal, plus fortes sur une Élite ou un Boss */
  const mean = list => list.reduce((a, f) => a + E12.FOE.faces[f].x, 0) / list.length;
  assert.ok(mean(E12.FOE.dice.mob.atk) < mean(E12.FOE.dice.elite.atk) && mean(E12.FOE.dice.mob.guard) < mean(E12.FOE.dice.elite.guard));
  /* en combat : seuls les dés de la combinaison sont multipliés, et le résumé donne la combinaison et les totaux */
  const c = real('chevalier'); c.turn = 3; c.enemy.intent = {dmg: 40}; c.esig = JSON.stringify(c.enemy.intent); c.eidle = false;
  c.edice = [{k: 'atk', f: 'A3'}, {k: 'atk', f: 'A3'}, {k: 'atk', f: 'A3'}, {k: 'atk', f: 'A1'}, {k: 'weak'}]; c.eexp = {atk: 4, guard: 0};
  const budget = E12.intentView({...c, edice: null}).dmg, v = E12.intentView(c), dice = E12.enemyDice(c);
  assert.deepEqual([v.combo, v.comboMult, dice.map(d => d.hot)], ['brelan', 1.25, [true, true, true, false, false]]);
  near(v.total, Math.round(budget * (3 * 1.4 * 1.25 + .7) / 4));
  assert.equal(dice[0].hit > dice[3].hit * 2, true, 'coup réel : le Coup lourd de la combinaison frappe plus de 2 fois la Griffe');
  assert.ok(dice[0].v >= dice[3].v * 1.9 && dice[0].v < dice[0].hit, 'valeur affichée : la valeur de base, sans le bonus de combinaison (v12.5)');
  assert.equal(dice.slice(0, 4).reduce((a, d) => a + (d.hit || 0), 0), v.total);
  /* plusieurs coups : le total se partage, le reste de la division va au premier coup */
  const multi = {...c, enemy: {...c.enemy, intent: {dmg: 10, hits: 3}}}; multi.esig = JSON.stringify(multi.enemy.intent);
  const mv = E12.intentView(multi);
  assert.equal(mv.strikes.length, 3);
  assert.equal(mv.strikes.reduce((a, n) => a + n, 0), mv.total);
  assert.ok(mv.strikes[0] - mv.strikes[2] >= 0 && mv.strikes[0] - mv.strikes[2] < 3 && mv.strikes[1] === mv.strikes[2] && mv.dmg === mv.strikes[2]);
  assert.equal(E12.act({...multi, player: {...multi.player, shield: 0, hp: 1e6, maxHp: 1e6}}, {type: 'endTurn'}).events.filter(e => e.t === 'hurt' && e.source === 'attack').length, 3);
});

test('v12.2 équilibrage : les vrais lancers gardent en moyenne exactement les dégâts et la Garde de l’intention', () => {
  const mean = (enemy, duel, floor = 6) => { let atk = 0, guard = 0, n = 0, combos = new Set(), spread = new Set();
    for (let seed = 1; seed <= 300; seed++) { let c = E12.startCombat({...run(), rng: seed * 7919}, enemy, floor, {duel, sabotage: false}); c.enemy.hp = c.enemy.maxHp = 1e9; c.player.hp = c.player.maxHp = 1e9;
      for (let t = 0; t < 6; t++) { const v = E12.intentView(c); atk += v.total; guard += v.guard; n++; if (v.combo) combos.add(v.combo); if (t === 0) spread.add(v.total); c = E12.act(c, {type: 'endTurn'}).state; } }
    return {atk: atk / n, guard: guard / n, combos, spread}; };
  for (const enemy of ['loup', 'golem', 'sentinelle', 'chevalier', 'hydre', 'givrefer', 'blizzard', 'colosse', 'gardien_astral']) {
    const flat = mean(enemy, false), rolled = mean(enemy, true);
    assert.ok(Math.abs(rolled.atk - flat.atk) <= Math.max(1, flat.atk * .03), `${enemy} : attaque moyenne ${rolled.atk.toFixed(1)} au lieu de ${flat.atk.toFixed(1)}`);
    assert.ok(Math.abs(rolled.guard - flat.guard) <= Math.max(1, flat.guard * .03), `${enemy} : Garde moyenne ${rolled.guard.toFixed(1)} au lieu de ${flat.guard.toFixed(1)}`);
    if (!E12.ENEMIES[enemy].random) assert.equal(flat.spread.size <= 2, true, enemy + ' : sans lancer, le même coup à chaque fois');
    assert.ok(rolled.combos.size >= 3, `${enemy} : plusieurs combinaisons différentes (${[...rolled.combos]})`);
  }
  assert.ok(mean('loup', true).spread.size >= 6, 'un vrai lancer : le coup du tour 1 varie');
  /* un combat « à plat » des tests de règles ne lance pas : toujours l'intention exacte */
  assert.deepEqual([fight({}, 'loup').duel, real('loup').duel, E12.startCombat(run(), 'loup', 1, {duel: false}).duel], [false, true, false]);
});

test('v12 sabotage : jamais pour un ennemi normal ni au tour 1, un seul par tour, et le Biome oriente le tirage', () => {
  assert.deepEqual([E12.SABOTAGE.kinds, E12.SABOTAGE.cost, E12.SABOTAGE.chance], [['gel', 'brulure', 'malediction'], .15, {elite: .4, boss: .5}]);
  const kinds = (enemy, biome, guardian) => { const seen = {}; let turns = 0;
    for (let seed = 1; seed <= 40; seed++) { let c = E12.startCombat({...run({biome}), rng: seed * 7919, hp: 1e6, player: player({maxHp: 1e6})}, enemy, 1, {sabotage: true, duel: false, guardian}); c.enemy.hp = c.enemy.maxHp = 1e9;
      assert.equal(E12.enemyDice(c).some(d => E12.SABOTAGE.kinds.includes(d.k)), false, 'rien au tour 1');
      for (let k = 0; k < 6; k++) { c = E12.act(c, {type: 'endTurn'}).state; turns++; const s = E12.enemyDice(c).filter(d => E12.SABOTAGE.kinds.includes(d.k));
        assert.ok(s.length <= 1, 'un seul sabotage par tour'); if (s[0]) { seen[s[0].k] = (seen[s[0].k] || 0) + 1; assert.ok(s[0].die >= 0 && s[0].die < 5);
          assert.equal(E12.enemyDice(c).length, 5); const soft = E12.intentView(c), full = E12.intentView({...c, edice: null}); assert.equal(soft.soft, true); assert.ok(Math.abs(soft.dmg - full.dmg * (1 - E12.SABOTAGE.cost)) <= 1, 'un tour de sabotage frappe 15 % moins fort'); } } }
    return {seen, turns}; };
  assert.deepEqual(kinds('loup').seen, {});
  const elite = kinds('hydre'), boss = kinds('medusa'), guard = kinds('hydre', undefined, true);
  const count = x => Object.values(x.seen).reduce((a, n) => a + n, 0);
  assert.deepEqual(Object.keys(elite.seen).sort(), ['brulure', 'gel', 'malediction']);
  assert.ok(Math.abs(count(elite) / elite.turns - .4) < .1, `Élite : environ 40 % des tours (${count(elite)}/${elite.turns})`);
  assert.ok(Math.abs(count(boss) / boss.turns - .5) < .1, `Boss : environ 50 % des tours (${count(boss)}/${boss.turns})`);
  assert.ok(count(guard) > count(elite), 'un Gardien sabote comme un Boss');
  const forge = kinds('forgeron', 'forge').seen, givre = kinds('sentinelle_glace', 'givre').seen;
  assert.ok(forge.brulure > forge.gel && forge.brulure > forge.malediction, 'Forge : surtout des Brûlures');
  assert.ok(givre.gel > givre.brulure && givre.gel > givre.malediction, 'Givre : surtout du Gel');
  /* combat « à plat » des tests de règles : pas de sabotage au hasard */
  let flat = fight({}, 'hydre'); for (let k = 0; k < 8; k++) { flat = E12.act(flat, {type: 'endTurn'}).state; assert.equal(E12.enemyDice(flat).some(d => E12.SABOTAGE.kinds.includes(d.k)), false); }
});

test('v12 Gel : le dé visé reste sur sa face, ni relance ni verrouillage', () => {
  const c = sabotaged('gel', 3);
  assert.equal(E12.available(c).frozen, 3);
  assert.equal(E12.act(c, {type: 'lock', k: 3}).error, 'frozen');
  const out = play(c, 'reroll');
  assert.equal(out.state.hand[3].f, 'or');
  assert.equal(out.events[0].rolled[3], false);
  /* le Gel du Seigneur Givre-Fer passe par un dé ennemi, tous les 2 tours */
  const boss = play(fight({}, 'givrefer'), 'volley').state;
  assert.equal(boss.turn, 2);
  const ice = E12.enemyDice(boss).find(d => d.k === 'gel');
  assert.ok(ice && ice.die === boss.frozen);
});

test('v12 Brûlure : des dégâts en lançant la barre, sauf si le dé est relancé avant', () => {
  const c = sabotaged('brulure', 1), cost = E12.available(c).burn;
  assert.deepEqual([E12.available(c).burnt, cost, E12.enemyDice(c)[4].v], [1, Math.max(1, Math.round(E12.SABOTAGE.burn * c.enemy.scale)), cost]);
  /* gardé : la Brûlure frappe les PV sans passer par le Bouclier, avant la volée */
  const kept = {...c, player: {...c.player, shield: 500}}, out = play(kept, 'volley');
  const burn = out.events.find(e => e.t === 'hurt' && e.source === 'burn');
  assert.deepEqual([burn.loss, burn.absorbed], [cost, 0]);
  assert.ok(out.events.findIndex(e => e.t === 'burn') < out.events.findIndex(e => e.t === 'volley'));
  assert.equal(out.state.burnt, null);
  /* verrouillé pendant la relance : il brûle toujours */
  const locked = play(play(c, {type: 'lock', k: 1}).state, 'reroll').state;
  assert.equal(locked.burnt, 1);
  /* relancé : les flammes s'éteignent, plus aucun dégât */
  const rolled = play(c, 'reroll');
  assert.equal(rolled.state.burnt, null);
  assert.ok(rolled.events.some(e => e.t === 'quench' && e.die === 1));
  assert.equal(E12.enemyDice(rolled.state)[4].done, true);
  assert.equal(play(rolled.state, 'volley').events.some(e => e.source === 'burn'), false);
  /* une Brûlure peut achever : la volée ne part pas */
  const dying = play({...c, player: {...c.player, hp: 1}}, 'volley');
  assert.equal(dying.state.over, 'lose');
  assert.equal(dying.events.some(e => e.t === 'volley'), false);
});

test('v12 Malédiction : une Face Vide pour ce tour, hors combinaison, ni relancée ni verrouillée', () => {
  assert.equal(Dice.FACES.vide.kind, 'V');
  assert.equal(Dice.combo(['epee', 'epee', 'vide', 'vide', 'vide']).id, 'paire', 'les Faces Vides ne forment pas de combinaison');
  assert.equal(Dice.combo(['vide', 'vide', 'vide', 'vide', 'vide']).id, null);
  assert.equal(Dice.combo(['epee', 'joker', 'vide', 'or', 'bouclier']).id, 'paire', 'un Joker ne rejoint jamais une Face Vide');
  assert.equal(Dice.setFace(Dice.forDeck('aventurier'), 0, 0, 'vide'), null, 'jamais sur un vrai dé');
  assert.equal(Dice.SPECIAL.includes('vide'), false);
  const c = sabotaged('malediction', 2); c.player.hp = c.player.maxHp = 100000; /* v12.4 : le coup de 40 du Chevalier tuerait le héros avant le tour suivant */
  assert.deepEqual([c.hand[2].f, E12.available(c).cursed], ['vide', 2]);
  assert.equal(E12.act(c, {type: 'lock', k: 2}).error, 'cursed');
  const rolled = play(c, 'reroll');
  assert.equal(rolled.state.hand[2].f, 'vide');
  assert.equal(rolled.events[0].rolled[2], false);
  /* la volée joue 4 dés : le Bouclier maudit ne donne rien */
  const out = play(c, 'volley');
  assert.equal(out.events.some(e => e.t === 'shield'), false);
  assert.equal(out.events.find(e => e.t === 'volley').combo, 'paire');
  /* au tour suivant, le dé est de nouveau normal */
  assert.equal(out.state.cursed, null);
  assert.ok(out.state.hand.every(h => h.f !== 'vide' && h.was === undefined));
});

test('v12 relance forcée : à 0 Relance, −10 % des PV max, 2 fois par tour, jamais sous 1 PV', () => {
  assert.deepEqual(E12.FORCE, {cost: .1, max: 2});
  const base = fight({}, 'golem', ['epee', 'or', 'or', 'bouclier', 'surcharge']), cost = Math.round(base.player.maxHp * .1);
  assert.equal(E12.available(base).force, false, 'pas tant qu’il reste des Relances');
  assert.equal(E12.act(base, {type: 'force'}).error, 'force');
  const dry = {...base, rolls: 0};
  assert.deepEqual([E12.available(dry).force, E12.available(dry).forceCost, E12.available(dry).forceLeft, E12.available(dry).reroll], [true, cost, 2, false]);
  assert.equal(E12.act(dry, {type: 'reroll'}).error, 'rolls');
  const one = play({...dry, hand: dry.hand.map((h, k) => ({...h, lock: k < 2}))}, 'force');
  assert.equal(one.state.player.hp, dry.player.hp - cost);
  assert.deepEqual([one.state.rolls, one.state.forced], [0, 1]);
  assert.deepEqual(one.events.find(e => e.t === 'force'), {t: 'force', cost, left: 1});
  assert.deepEqual(one.events.find(e => e.t === 'roll').rolled, [false, false, true, true, true], 'les dés verrouillés ne bougent pas');
  const two = play(one.state, 'force');
  assert.equal(two.state.player.hp, dry.player.hp - 2 * cost);
  assert.deepEqual([E12.available(two.state).force, E12.available(two.state).forceLeft], [false, 0]);
  assert.equal(E12.act(two.state, {type: 'force'}).error, 'force', '2 fois par tour au plus');
  /* le compteur repart au tour suivant */
  assert.equal(play(two.state, 'volley').state.forced, 0);
  /* pas assez de PV pour survivre au coût : bouton éteint */
  const weak = {...dry, player: {...dry.player, hp: cost}};
  assert.equal(E12.available(weak).force, false);
  assert.equal(E12.act(weak, {type: 'force'}).error, 'force');
  assert.equal(play({...dry, player: {...dry.player, hp: cost + 1}}, 'force').state.player.hp, 1);
  /* tout est verrouillé : rien à relancer, rien à payer */
  assert.equal(E12.available({...dry, hand: dry.hand.map(h => ({...h, lock: true}))}).force, false);
  /* le sacrifice nourrit la Rune Frénésie, comme toute perte de PV */
  const fr = play({...dry, runes: bar('frenesie')}, 'force');
  assert.ok(fr.events.some(e => e.t === 'stack' && e.id === 'frenesie'));
});

test('v12 potions : Fiole de Relance, Huile de Miroir et Sceau d’Entrave', () => {
  assert.deepEqual(Object.keys(E12.POTIONS), ['soin', 'energie', 'rage', 'bouclier', 'miroir', 'entrave']);
  for (const p of Object.values(E12.POTIONS)) assert.ok(p.name[0] && p.name[1] && p.desc[0] && p.desc[1] && p.price > 0);
  assert.equal(E12.POTIONS.energie.name[0], 'Fiole de Relance');
  const withPot = (c, id) => ({...c, potions: [id, null]});
  /* Fiole de Relance : +2 Relances tout de suite */
  const base = fight({}, 'golem', ['epee', 'or', 'or', 'bouclier', 'surcharge']);
  const vial = play(withPot({...base, rolls: 0}, 'energie'), {type: 'potion', slot: 0});
  assert.deepEqual([vial.state.rolls, vial.state.potions[0], E12.available(vial.state).force], [2, null, false]);
  /* Huile de Miroir : le second dé copie le premier, la combinaison suit */
  const oil = withPot(base, 'miroir');
  assert.equal(Dice.combo(oil.hand.map(h => h.f)).id, 'paire');
  for (const bad of [{}, {from: 0}, {from: 0, to: 0}, {from: 9, to: 1}, {from: 1, to: 2}]) { const out = E12.act(oil, {type: 'potion', slot: 0, ...bad}); assert.equal(out.error, 'target'); assert.equal(out.state.potions[0], 'miroir', 'la potion n’est pas perdue'); }
  const copied = play(oil, {type: 'potion', slot: 0, from: 1, to: 0});
  assert.deepEqual(copied.state.hand.map(h => h.f), ['or', 'or', 'or', 'bouclier', 'surcharge']);
  assert.equal(Dice.combo(copied.state.hand.map(h => h.f)).id, 'brelan');
  assert.equal(copied.state.potions[0], null);
  assert.deepEqual([copied.events[0].from, copied.events[0].to, copied.events[0].face], [1, 0, 'or']);
  assert.equal(play(copied.state, 'volley').state.hand.length, 5);
  /* sur un dé maudit : la copie chasse la Face Vide ; une Face Vide ne se copie pas */
  const hex = withPot(sabotaged('malediction', 2), 'miroir');
  assert.equal(E12.act(hex, {type: 'potion', slot: 0, from: 2, to: 0}).error, 'target');
  const cleansed = play(hex, {type: 'potion', slot: 0, from: 0, to: 2}).state;
  assert.deepEqual([cleansed.hand[2].f, cleansed.cursed, E12.enemyDice(cleansed)[4].done], ['epee', null, true]);
  /* sur un dé gelé : il change de face mais reste gelé */
  const iced = play(withPot(sabotaged('gel', 3), 'miroir'), {type: 'potion', slot: 0, from: 0, to: 3}).state;
  assert.deepEqual([iced.hand[3].f, iced.frozen], ['epee', 3]);

  /* Sceau d'Entrave : brise un dé de l'ennemi pour ce tour. Sa combinaison et son total sont recalculés tout de suite. */
  const seal = withPot(sabotaged('gel', 3), 'entrave'), before = E12.intentView(seal), dice0 = E12.enemyDice(seal);
  assert.deepEqual([before.combo, before.strikes, dice0.map(d => d.hot)], ['paire', [before.total], [false, true, true, false, false]], 'A3, A2, A2, A1 : une Paire de Frappes');
  assert.equal(dice0.slice(0, 4).reduce((a, d) => a + (d.hit || 0), 0), before.total);
  for (const bad of [{}, {die: 7}]) assert.equal(E12.act(seal, {type: 'potion', slot: 0, ...bad}).error, 'target');
  /* briser une Frappe casse la Paire : il perd le dé ET le multiplicateur de l'autre */
  const broken = play(seal, {type: 'potion', slot: 0, die: 1}).state, after = E12.intentView(broken), budget = E12.intentView({...seal, edice: null}).dmg;
  assert.deepEqual([E12.enemyDice(broken)[1].x, after.combo, after.comboMult, E12.enemyDice(broken).map(d => d.hot)], [true, null, 1, [false, false, false, false, false]]);
  near(before.total, Math.round(budget * (1.4 + 2 * 1.1 + .7) / 4.3));
  near(after.total, Math.round(budget * (1.4 + 1 + .7) / 4.3), 'le total suit');
  assert.ok(before.total - after.total > dice0[1].hit - 2, 'la menace baisse de plus que la valeur du dé seul');
  assert.equal(E12.enemyDice(broken).filter(d => d.k === 'atk').reduce((a, d) => a + (d.hit || 0), 0), after.total, 'la somme des dés restants est le nouveau total');
  assert.equal(E12.act(withPot(broken, 'entrave'), {type: 'potion', slot: 0, die: 1}).error, 'target', 'pas deux fois le même dé');
  const hp = c => play({...c, player: {...c.player, shield: 0}}, 'endTurn').state.player.hp;
  assert.equal(seal.player.hp - hp(broken), after.total, 'et c’est bien ce qu’il inflige');
  /* briser un dé hors combinaison : la Paire tient */
  const side = E12.intentView(play(seal, {type: 'potion', slot: 0, die: 0}).state);
  assert.equal(side.combo, 'paire'); near(side.total, Math.round(budget * (2 * 1.1 + .7) / 4.3));
  /* tous les dés d'attaque brisés : il ne frappe pas du tout */
  let none = seal; for (const die of [0, 1, 2, 3]) none = play(withPot(none, 'entrave'), {type: 'potion', slot: 0, die}).state;
  assert.deepEqual([E12.intentView(none).strikes, E12.intentView(none).hits, E12.intentView(none).total, hp(none)], [[], 0, 0, seal.player.hp]);
  /* un sabotage brisé est défait tout de suite */
  assert.equal(play(seal, {type: 'potion', slot: 0, die: 4}).state.frozen, null);
  assert.equal(play(withPot(sabotaged('brulure', 1), 'entrave'), {type: 'potion', slot: 0, die: 4}).state.burnt, null);
  const freed = play(withPot(sabotaged('malediction', 2), 'entrave'), {type: 'potion', slot: 0, die: 4}).state;
  assert.deepEqual([freed.hand[2].f, freed.cursed], ['bouclier', null]);
  /* Garde, effets : un dé brisé n'agit pas */
  const g = real('golem', {duel: false}); assert.deepEqual(E12.enemyDice(g).map(d => [d.k, d.f].join()), Array(5).fill('guard,G1'));
  const cut = play(withPot(g, 'entrave'), {type: 'potion', slot: 0, die: 0}).state, full = E12.intentView(g).guard;
  assert.deepEqual([E12.intentView(g).combo, E12.intentView(cut).combo], ['quinte', 'carre']);
  assert.equal(E12.intentView(cut).guard, Math.round(full * (4 * 1.5) / (5 * 1.75)), 'la Quinte devient un Carré');
  assert.equal(play(cut, 'endTurn').state.enemy.guard, E12.intentView(cut).guard);
  const spider = withPot(real('araignee', {duel: false}), 'entrave'), venom = E12.enemyDice(spider).findIndex(d => d.k === 'poison');
  assert.ok(venom >= 0);
  const safe = play(play(spider, {type: 'potion', slot: 0, die: venom}).state, 'endTurn');
  assert.equal(safe.state.player.poison, false, 'le Venin brisé n’empoisonne pas');
  assert.ok(safe.events.some(e => e.t === 'hurt' && e.loss > 0), 'mais la morsure touche quand même');
  /* la Tempête brisée rend la Relance volée */
  const storm = real('blizzard'); storm.turn = 3; storm.enemy.intent = E12.ENEMIES.blizzard.intent(3); storm.esig = null; E12.ensureDice(storm); storm.rolls = 1;
  assert.equal(play(withPot(storm, 'entrave'), {type: 'potion', slot: 0, die: E12.enemyDice(storm).findIndex(d => d.k === 'gust')}).state.rolls, 2);
});

test('v12 : une sauvegarde d’avant les dés ennemis se joue quand même', () => {
  const old = real('loup'); delete old.edice; delete old.esig; delete old.erng; delete old.sabotage;
  assert.deepEqual(E12.enemyDice(old), []);
  assert.deepEqual(E12.intentView(old).strikes.length, 2);
  const out = play(old, 'volley');
  assert.equal(E12.enemyDice(out.state).length, 5);
  assert.equal(E12.enemyDice(E12.ensureDice({...old})).length, 5);
  /* des dés d'une version précédente (2 ou 3 dés, autre format) sont refaits à neuf */
  const v121 = {...real('loup'), edice: [{k: 'atk', hit: 0, share: 1}, {k: 'atk', hit: 1, share: 1}], eexp: undefined};
  assert.deepEqual(E12.enemyDice(v121), []);
  assert.equal(E12.enemyDice(E12.ensureDice(v121)).length, 5);
});

/* ---------- v12.1 : la Forge des Dés ---------- */
const forged = (mats, hand, over = {}) => { const c = fight({mats, ...over}, 'golem', hand); return c; };
const shieldOf = ev => ev.filter(e => e.t === 'shield').reduce((a, e) => a + e.amount, 0);

test('v12.1 Matériaux : un seul par dé, posés pour toute la run', () => {
  assert.deepEqual(Object.keys(Dice.MATS), ['verre', 'acier', 'lourd']);
  assert.deepEqual([Dice.matX('verre'), Dice.matX('acier'), Dice.matX('lourd'), Dice.matX(null), Dice.matX('inconnu')], [2, 1, 1.5, 1, 1]);
  for (const m of Object.values(Dice.MATS)) assert.ok(m.name[0] && m.name[1] && m.desc[0] && m.desc[1]);
  const r = run();
  assert.deepEqual(r.mats, [null, null, null, null, null]);
  const a = Engine.setMat(r, 2, 'verre');
  assert.deepEqual(a.mats, [null, null, 'verre', null, null]);
  assert.deepEqual(r.mats, [null, null, null, null, null], 'la run d’origine ne bouge pas');
  assert.deepEqual(Engine.setMat(a, 2, 'lourd').mats, [null, null, 'lourd', null, null], 'le nouveau Matériau remplace l’ancien');
  for (const bad of [[5, 'verre'], [-1, 'verre'], [1.5, 'verre'], [0, 'bois']]) assert.equal(Engine.setMat(r, ...bad), null);
  assert.equal(Engine.setMat(a, 2, 'verre'), null, 'déjà ce Matériau : rien à faire');
  /* une vieille sauvegarde sans Matériaux se joue quand même */
  const old = run(); delete old.mats;
  assert.deepEqual(Engine.startCombat(old, 'golem', 1, {flat: true}).mats, [null, null, null, null, null]);
  assert.deepEqual(Engine.setMat(old, 0, 'acier').mats, ['acier', null, null, null, null]);
  assert.deepEqual(Engine.startCombat({...run(), mats: ['verre', 'bois', null, null, 'lourd']}, 'golem', 1, {flat: true}).mats, ['verre', null, null, null, 'lourd']);
});

test('v12.5.2 Dé en Verre : face ×2, 15 % de chances de se briser par Lancer de barre, puis il redevient un dé normal', () => {
  const plain = play(forged([], ['epee', 'or', 'bouclier', 'surcharge', 'poison']), 'volley');
  const glass = c => play(c, 'volley');
  /* ×2 sur chaque famille de face */
  const sword = glass(forged(['verre'], ['epee', 'or', 'bouclier', 'surcharge', 'poison']));
  assert.deepEqual([hits(plain.events)[0].base, hits(sword.events)[0].base], [sw(1, 1, 1), sw(2, 1, 1)]);
  assert.equal(glass(forged([null, 'verre'], ['epee', 'or', 'bouclier', 'surcharge', 'poison'])).events.find(e => e.t === 'gold').amount, T.gold * 2);
  assert.equal(shieldOf(glass(forged([null, null, 'verre'], ['epee', 'or', 'bouclier', 'surcharge', 'poison'])).events), shieldOf(plain.events) * 2);
  assert.equal(glass(forged([null, null, null, 'verre'], ['epee', 'or', 'bouclier', 'surcharge', 'poison'])).events.find(e => e.t === 'charge').amount, 2);
  assert.equal(glass(forged([null, null, null, null, 'verre'], ['epee', 'or', 'bouclier', 'surcharge', 'poison'])).events.find(e => e.t === 'poisoned').amount, plain.events.find(e => e.t === 'poisoned').amount * 2);
  /* avec une combinaison : ×2 du Verre et multiplicateur de la Paire */
  const pair = glass(forged(['verre'], ['epee', 'epee', 'or', 'bouclier', 'surcharge']));
  assert.deepEqual(hits(pair.events).filter(h => !h.retrigger).map(h => h.base), [sw(2, 1.25, 1), sw(1, 1.25, 1)]);
  /* v12.5.2 : 15 % par Lancer de barre, jamais sans Verre */
  assert.equal(Dice.MATS.verre.shatter, .15);
  assert.ok(/15 %/.test(Dice.MATS.verre.desc[0]) && /dé normal/.test(Dice.MATS.verre.desc[0]) && /15%/.test(Dice.MATS.verre.desc[1]) && /normal die/.test(Dice.MATS.verre.desc[1]));
  const rate = (over, hand) => { let broke = 0; for (let seed = 1; seed <= 600; seed++) { const out = glass({...forged(['verre'], hand, over), drng: seed * 7919}), n = out.events.filter(e => e.t === 'shatter').length; assert.ok(n <= 1, 'un seul bris par dé et par lancer'); broke += n; } return broke / 600; };
  const alone = rate({}, ['epee', 'or', 'or', 'bouclier', 'surcharge']);
  assert.ok(Math.abs(alone - .15) < .04, `bris : ${alone}`);
  for (let seed = 1; seed <= 40; seed++) assert.equal(glass({...forged([], ['epee', 'or', 'or', 'bouclier', 'surcharge']), drng: seed * 7919}).events.some(e => e.t === 'shatter'), false);
  /* redéclenché plusieurs fois dans le même lancer (Résonance +, Écho Runique, Full) : toujours un seul tirage, donc la même chance */
  const combo = ['epee', 'epee', 'epee', 'epee', 'or'], again = {runes: [{id: 'resonance', plus: true}, {id: 'repeteur'}, {id: 'lame'}, null, null]};
  const plain4 = glass(forged(['verre'], combo)), echoed = glass(forged(['verre'], combo, again));
  assert.ok(hits(echoed.events).length > hits(plain4.events).length, 'le dé est bien rejoué plusieurs fois');
  const many = rate(again, combo);
  assert.ok(Math.abs(many - .15) < .04, `bris avec redéclenchements : ${many}`);
  assert.equal(many, rate({}, combo), 'exactement les mêmes bris, avec ou sans redéclenchement');
  /* brisé : il perd son Verre et redevient un dé normal, tout de suite et pour le reste de la run */
  let c = forged(['verre', 'verre'], ['epee', 'epee', 'or', 'bouclier', 'surcharge']), turns = 0;
  while (c.mats[0] === 'verre' && turns++ < 200) c = E12.act({...c, hand: ['epee', 'epee', 'or', 'bouclier', 'surcharge'].map(f => ({f, lock: false})), enemy: {...c.enemy, intent: {}}, esig: null}, {type: 'volley'}).state;
  assert.equal(c.mats[0], null);
  assert.ok(c.hand.every(h => h.f !== 'vide' && !h.dead), 'aucun emplacement mort');
  assert.equal(E12.act(c, {type: 'lock', k: 0}).error, undefined, 'il se verrouille et se relance comme un autre');
  assert.equal(play(c, 'reroll').events[0].rolled[0], true);
  const after = play({...c, mats: [null, null, null, null, null], hand: ['epee', 'or', 'or', 'bouclier', 'poison'].map(f => ({f, lock: false})), enemy: {...c.enemy, intent: {}}, esig: null}, 'volley');
  assert.equal(hits(after.events)[0].base, sw(1, 1, 1), 'il joue sa face, sans le ×2');
  assert.equal(after.events.some(e => e.t === 'shatter'), false, 'un dé normal ne se brise pas');
  /* la perte suit la run : le combat suivant commence sans ce Verre, et la Trempe de Dé peut en reposer un */
  const run0 = {...run(), mats: ['verre', 'verre', null, null, null]}, done = E12.finishCombat(run0, {...c, over: 'win'});
  assert.equal(done.mats[0], null);
  assert.deepEqual(done.mats.slice(2), [null, null, null]);
  assert.equal(Engine.startCombat(done, 'golem', 2, {flat: true}).mats[0], null);
  assert.deepEqual(Engine.setMat(done, 0, 'verre').mats[0], 'verre');
  /* un combat sans bris laisse les Matériaux intacts */
  const intact = Engine.startCombat(run0, 'golem', 1, {flat: true});
  assert.deepEqual(E12.finishCombat(run0, {...intact, over: 'win'}).mats, ['verre', 'verre', null, null, null]);
  /* une Face Vide (Malédiction) sur un Dé en Verre n'est pas « jouée » : pas de bris */
  for (let seed = 1; seed <= 60; seed++) { const hex = {...forged(['verre'], ['vide', 'or', 'or', 'bouclier', 'surcharge']), drng: seed * 7919, cursed: 0}; assert.equal(glass(hex).events.some(e => e.t === 'shatter'), false); }
});

test('v12.1 Dé d’Acier : +15 Bouclier par dé verrouillé (ou gelé) au moment de lancer la barre', () => {
  assert.equal(Dice.MATS.acier.shield, 15);
  const hand = ['epee', 'or', 'or', 'surcharge', 'poison'], lock = (c, ...ks) => ({...c, hand: c.hand.map((h, k) => ({...h, lock: ks.includes(k)}))});
  const free = play(forged(['acier', 'acier'], hand), 'volley');
  assert.equal(free.events.some(e => e.t === 'steel'), false, 'pas verrouillé : rien');
  const one = play(lock(forged(['acier', 'acier'], hand), 0), 'volley');
  assert.deepEqual(one.events.find(e => e.t === 'steel'), {t: 'steel', amount: 15, dice: 1, total: 15});
  assert.deepEqual(play(lock(forged(['acier', 'acier'], hand), 0, 1), 'volley').events.find(e => e.t === 'steel').amount, 30, 'cumulable');
  /* en plus de sa face : un Bouclier d'Acier verrouillé donne sa Parade et les 15 */
  const both = play(lock(forged(['acier'], ['bouclier', 'or', 'or', 'surcharge', 'poison']), 0), 'volley'), parry = play(forged([], ['bouclier', 'or', 'or', 'surcharge', 'poison']), 'volley');
  assert.equal(both.events.find(e => e.t === 'steel').amount + shieldOf(both.events), 15 + shieldOf(parry.events));
  /* le Bouclier d'Acier encaisse le coup du tour */
  const hurt = c => play({...c, enemy: {...c.enemy, intent: {dmg: 10}}, esig: null}, 'volley').state.player.hp;
  assert.equal(hurt(lock(forged(['acier'], hand), 0)) - hurt(forged(['acier'], hand)), 10);
  /* un dé d'Acier gelé compte comme verrouillé ; verrouiller un autre dé ne donne rien */
  assert.equal(play({...forged(['acier'], hand), frozen: 0}, 'volley').events.find(e => e.t === 'steel').amount, 15);
  assert.equal(play(lock(forged(['acier'], hand), 3), 'volley').events.some(e => e.t === 'steel'), false);
  /* mise à l'échelle du héros, comme les bonus fixes des Runes */
  const real = Engine.startCombat({...run(), mats: ['acier', null, null, null, null]}, 'golem', 1);
  assert.equal(Engine.preview(real).dice.steel, Math.round(15 * real.ks));
});

test('v12.1 Dé Lourd : verrouillé d’office sur son premier jet, jamais relancé, face +50 %', () => {
  const c = Engine.startCombat({...run(), mats: [null, 'lourd', null, null, null]}, 'golem', 1, {flat: true});
  assert.deepEqual(c.hand.map(h => h.lock), [false, true, false, false, false]);
  assert.equal(E12.act(c, {type: 'lock', k: 1}).error, 'heavy');
  let s = c; const first = c.hand[1].f;
  for (let k = 0; k < 2; k++) { const out = play(s, 'reroll'); assert.equal(out.events[0].rolled[1], false); s = out.state; assert.equal(s.hand[1].f, first); }
  assert.equal(play({...s, rolls: 0}, 'force').state.hand[1].f, first, 'même une relance forcée ne le bouge pas');
  /* tous les dés Lourds : plus rien à relancer */
  const all = Engine.startCombat({...run(), mats: Array(5).fill('lourd')}, 'golem', 1, {flat: true});
  assert.deepEqual([Engine.available(all).reroll, E12.act(all, {type: 'reroll'}).error], [false, 'locked']);
  /* +50 % sur la face */
  const heavy = play(forged(['lourd'], ['epee', 'or', 'bouclier', 'surcharge', 'poison']), 'volley'), plain = play(forged([], ['epee', 'or', 'bouclier', 'surcharge', 'poison']), 'volley');
  assert.equal(hits(heavy.events)[0].base, sw(1.5, 1, 1));
  assert.ok(hits(heavy.events)[0].base > hits(plain.events)[0].base);
  assert.equal(play(forged([null, 'lourd'], ['epee', 'or', 'bouclier', 'surcharge', 'poison']), 'volley').events.find(e => e.t === 'gold').amount, Math.round(T.gold * 1.5));
  /* au tour suivant, il est de nouveau verrouillé sur son nouveau premier jet */
  assert.deepEqual(play(c, 'volley').state.hand.map(h => h.lock), [false, true, false, false, false]);
  /* Malédiction puis Sceau d'Entrave : il retrouve sa face et son verrou */
  const hex = {...c, potions: ['entrave', null], cursed: 1, hand: c.hand.map((h, k) => k === 1 ? {f: 'vide', was: 'epee', lock: false} : h), enemy: {...c.enemy, intent: {dmg: 5}}};
  hex.esig = JSON.stringify(hex.enemy.intent); hex.edice = [{k: 'atk', f: 'A2'}, {k: 'atk', f: 'A2'}, {k: 'atk', f: 'A2'}, {k: 'atk', f: 'A2'}, {k: 'malediction', die: 1}]; hex.eexp = {atk: 6, guard: 0};
  assert.deepEqual(play(hex, {type: 'potion', slot: 0, die: 4}).state.hand[1], {f: 'epee', lock: true});
});

test('v12.1 Face Écho : copie le dé de gauche, le dé n° 1 copie le dé n° 5, et les Échos s’enchaînent', () => {
  assert.deepEqual(Dice.resolve(['epee', 'echo', 'or', 'bouclier', 'surcharge']), ['epee', 'epee', 'or', 'bouclier', 'surcharge']);
  assert.deepEqual(Dice.resolve(['echo', 'or', 'or', 'bouclier', 'surcharge']), ['surcharge', 'or', 'or', 'bouclier', 'surcharge'], 'le dé n° 1 copie le dé n° 5');
  assert.deepEqual(Dice.resolve(['epee', 'echo', 'echo', 'echo', 'or']), ['epee', 'epee', 'epee', 'epee', 'or'], 'en chaîne');
  assert.deepEqual(Dice.resolve(['echo', 'echo', 'or', 'bouclier', 'poison']), ['poison', 'poison', 'or', 'bouclier', 'poison'], 'la chaîne fait le tour');
  assert.deepEqual(Dice.resolve(['echo', 'echo', 'echo', 'echo', 'echo']), ['vide', 'vide', 'vide', 'vide', 'vide'], 'cinq Échos ne copient rien');
  assert.deepEqual(Dice.resolve(['vide', 'echo', 'or', 'or', 'or']), ['vide', 'vide', 'or', 'or', 'or'], 'copier une Face Vide donne une Face Vide');
  assert.deepEqual(Dice.resolve([]), []);
  /* le type copié compte pour les combinaisons */
  assert.equal(Dice.combo(['epee', 'echo', 'or', 'bouclier', 'surcharge']).id, 'paire');
  assert.deepEqual([Dice.combo(['epee', 'echo', 'echo', 'echo', 'or']).id, Dice.combo(['epee', 'echo', 'echo', 'echo', 'echo']).id], ['carre', 'carre']);
  assert.deepEqual(Dice.combo(['epee', 'echo', 'or', 'bouclier', 'surcharge']).faces, ['epee', 'epee', 'or', 'bouclier', 'surcharge']);
  assert.equal(Dice.combo(['joker', 'echo', 'or', 'bouclier', 'surcharge']).id, 'brelan', 'un Joker copié reste un Joker');
  /* en combat : l'Écho joue vraiment la face copiée, avec sa force */
  const out = play(forged([], ['epee2', 'echo', 'or', 'bouclier', 'poison']), 'volley');
  assert.deepEqual(hits(out.events).filter(h => !h.retrigger).map(h => h.base), [sw(2, 1.25), sw(2, 1.25)]);
  assert.deepEqual([out.events.find(e => e.t === 'volley').hand[1], out.events.find(e => e.t === 'volley').faces[1], out.events.find(e => e.t === 'volley').combo], ['echo', 'epee2', 'paire']);
  /* il copie la face, pas le Matériau : chaque dé garde le sien */
  const mats = play(forged(['verre', null], ['epee', 'echo', 'or', 'bouclier', 'poison']), 'volley');
  assert.deepEqual(hits(mats.events).filter(h => !h.retrigger).map(h => h.base), [sw(2, 1.25), sw(1, 1.25)]);
  assert.equal(play(forged([], ['or', 'echo', 'echo', 'bouclier', 'poison']), 'volley').events.find(e => e.t === 'gold').amount, Math.round(T.gold * 3 * Dice.multOf({}, 'brelan')));
  /* un Booster peut la poser sur un dé, et l'Huile de Miroir peut la copier */
  assert.ok(Dice.setFace(Dice.forDeck('aventurier'), 0, 0, 'echo'));
  assert.equal(play({...forged([], ['echo', 'or', 'bouclier', 'surcharge', 'epee']), potions: ['miroir', null]}, {type: 'potion', slot: 0, from: 0, to: 1}).state.hand[1].f, 'echo');
});

test('v12.1 Face Croissance : +6 dégâts à chaque fois qu’elle est jouée, jusqu’à la fin du combat', () => {
  assert.deepEqual([Dice.FACES.croissance.kind, Dice.FACES.croissance.grow], ['E', 6]);
  let c = forged([], ['croissance', 'or', 'or', 'bouclier', 'surcharge']);
  assert.deepEqual(c.grow, [0, 0, 0, 0, 0]);
  const seen = [];
  for (let turn = 0; turn < 3; turn++) { c = {...c, hand: ['croissance', 'or', 'bouclier', 'poison', 'poison'].map(f => ({f, lock: false})), enemy: {...c.enemy, intent: {}}, esig: null}; const out = play(c, 'volley'); seen.push(hits(out.events)[0].base); assert.deepEqual(out.events.find(e => e.t === 'grow'), {t: 'grow', die: 0, total: 6 * (turn + 1)}); c = out.state; }
  assert.deepEqual(seen, [sw(), sw() + 6, sw() + 12], 'comme une Épée, puis +6 à chaque fois');
  assert.deepEqual(c.grow, [18, 0, 0, 0, 0]);
  /* chaque dé a son compteur : un Écho qui la copie fait grandir le sien */
  const duo = play(forged([], ['croissance', 'echo', 'or', 'bouclier', 'poison']), 'volley');
  assert.deepEqual(duo.state.grow, [6, 6, 0, 0, 0]);
  assert.deepEqual(duo.events.filter(e => e.t === 'grow').map(e => e.die), [0, 1]);
  /* elle compte comme une Épée dans les combinaisons, et le compteur s'ajoute après le multiplicateur */
  const pair = play({...forged([], ['croissance', 'epee', 'or', 'bouclier', 'poison']), grow: [12, 0, 0, 0, 0]}, 'volley');
  assert.equal(pair.events.find(e => e.t === 'volley').combo, 'paire');
  assert.deepEqual(hits(pair.events).filter(h => !h.retrigger).map(h => h.base), [sw(1, 1.25) + 12, sw(1, 1.25)]);
  /* nouveau combat : le compteur repart de zéro */
  assert.deepEqual(Engine.startCombat(run(), 'golem', 2, {flat: true}).grow, [0, 0, 0, 0, 0]);
  assert.equal(Engine.preview(forged([], ['croissance', 'or', 'or', 'bouclier', 'surcharge'])).dice.grow, 6);
});

test('v12.1 Face Berserk : une Attaque plus forte que la Double Épée, payée 5 % des PV max, jamais sous 1 PV', () => {
  assert.deepEqual([Dice.FACES.berserk.kind, Dice.FACES.berserk.x, Dice.FACES.berserk.recoil], ['E', 2.5, .05]);
  assert.ok(Dice.FACES.berserk.x > Dice.FACES.epee2.x, 'sinon la Double Épée serait toujours meilleure');
  const c = forged([], ['berserk', 'or', 'or', 'bouclier', 'poison']), cost = Math.round(c.player.maxHp * .05);
  const out = play({...c, enemy: {...c.enemy, intent: {}}, esig: null}, 'volley');
  assert.equal(hits(out.events)[0].base, sw(2.5, 1));
  assert.deepEqual(out.events.find(e => e.t === 'recoil'), {t: 'recoil', die: 0, cost, face: 'berserk'});
  assert.equal(out.state.player.hp, c.player.hp - cost);
  assert.equal(Engine.preview(c).dice.recoil, cost);
  /* le recul ne passe pas par le Bouclier, et ne tue jamais */
  const low = play({...c, player: {...c.player, hp: 2, shield: 500}, enemy: {...c.enemy, intent: {}}, esig: null}, 'volley');
  assert.deepEqual([low.state.player.hp, low.state.over, low.events.find(e => e.t === 'recoil').cost], [1, null, 1]);
  const last = play({...c, player: {...c.player, hp: 1}, enemy: {...c.enemy, intent: {}}, esig: null}, 'volley');
  assert.deepEqual([last.state.player.hp, last.events.some(e => e.t === 'recoil')], [1, false]);
  /* deux Berserk : deux reculs ; avec la Rune Frénésie, chaque recul la nourrit */
  const two = play({...forged([], ['berserk', 'berserk', 'or', 'bouclier', 'poison'], {runes: bar('frenesie')}), enemy: {...c.enemy, intent: {}}, esig: null}, 'volley');
  assert.equal(two.events.filter(e => e.t === 'recoil').length, 2);
  assert.equal(two.events.filter(e => e.t === 'stack' && e.id === 'frenesie').length, 2);
  assert.equal(two.events.find(e => e.t === 'volley').combo, 'paire');
});

test('v12.1 Boutique : la Trempe de Dé propose les 3 Matériaux et en pose 1 sur un dé', () => {
  assert.equal(Engine.SHOP.temper, 28, 'v12.9 : 28 Or, le Matériau ne couvre plus que 2 faces');
  const r = run({gold: 100}), {shop} = Engine.openShop(r);
  assert.deepEqual(shop.temper, {price: 28, offer: ['verre', 'acier', 'lourd'], sold: false});
  /* elle ne décale aucun tirage de la Boutique */
  const base = Engine.openShop(run({gold: 100})).shop;
  assert.deepEqual([shop.items, shop.booster, shop.combo, shop.potions], [base.items, base.booster, base.combo, base.potions]);
  const out = Engine.shopBuyTemper(r, shop, 1, 3);
  assert.deepEqual([out.run.mats, out.run.gold, out.shop.temper.sold, out.shop.spent], [[null, null, null, 'acier', null], 72, true, 28]);
  assert.equal(Engine.shopBuyTemper(out.run, out.shop, 0, 0).error, 'sold', 'une seule Trempe par Boutique');
  assert.equal(Engine.shopBuyTemper({...r, gold: 27}, shop, 0, 0).error, 'gold');
  assert.equal(Engine.shopBuyTemper(r, shop, 7, 0).error, 'pick');
  assert.equal(Engine.shopBuyTemper(r, shop, 0, 9).error, 'slot');
  assert.equal(Engine.shopBuyTemper({...r, mats: ['verre', null, null, null, null]}, shop, 0, 0).error, 'slot', 'ce dé a déjà ce Matériau : l’Or n’est pas dépensé');
  /* remplacer un Matériau */
  const again = Engine.shopBuyTemper({...r, mats: ['verre', null, null, null, null]}, shop, 2, 0);
  assert.deepEqual(again.run.mats, ['lourd', null, null, null, null]);
  /* le Matériau suit la run au combat suivant, et relancer la Boutique garde la Trempe */
  assert.deepEqual(Engine.startCombat(out.run, 'golem', 2, {flat: true}).mats, [null, null, null, 'acier', null]);
  assert.deepEqual(Engine.shopReroll(r, shop).shop.temper, shop.temper);
  /* les 3 nouvelles faces sortent des Boosters */
  const faces = new Set();
  for (let seed = 1; seed <= 80; seed++) Engine.openShop({...run(), rng: seed * 104729}).shop.booster.faces.forEach(f => faces.add(f));
  for (const f of ['echo', 'croissance', 'berserk']) assert.ok(faces.has(f), `${f} dans un Booster`);
  assert.equal(faces.has('vide'), false);
});

test('v12.2 ceinture : 3 potions, et pleine, on remplace une potion ou on convertit la nouvelle en +10 Or', () => {
  assert.deepEqual([E12.POTION_SLOTS, E12.POTION_CASH], [3, 10]);
  const full = run({potions: ['soin', 'rage', 'bouclier'], gold: 100});
  assert.equal(E12.addPotion(full, 'miroir'), null, 'pleine : rien n’est rangé tout seul');
  /* remplacer une des 3 */
  const swapped = E12.swapPotion(full, 1, 'miroir');
  assert.deepEqual([swapped.potions, swapped.gold, full.potions], [['soin', 'miroir', 'bouclier'], 100, ['soin', 'rage', 'bouclier']]);
  for (const bad of [[3, 'miroir'], [-1, 'miroir'], [1.5, 'miroir'], [0, 'inconnue']]) assert.equal(E12.swapPotion(full, ...bad), null);
  /* ou convertir la potion gagnée en Or */
  const cashed = E12.cashPotion(full, 'miroir');
  assert.deepEqual([cashed.gold, cashed.potions], [110, ['soin', 'rage', 'bouclier']]);
  assert.equal(E12.cashPotion(full, 'inconnue'), null);
  /* Boutique : pleine sans emplacement choisi, l'achat attend ; avec un emplacement, la potion remplace l'ancienne */
  const {shop} = E12.openShop({...full, rng: 8}), want = shop.potions[0];
  assert.equal(E12.shopBuyPotion(full, shop, 0).error, 'full');
  const bought = E12.shopBuyPotion(full, shop, 0, 2);
  assert.deepEqual([bought.run.potions, bought.run.gold, bought.shop.potions[0].sold], [['soin', 'rage', want.id], 100 - want.price, true]);
  assert.equal(E12.shopBuyPotion(full, shop, 0, 5).error, 'slot');
  assert.equal(E12.shopBuyPotion({...full, gold: 0}, shop, 0, 2).error, 'gold', 'toujours payant');
  /* avec une place libre, l'emplacement demandé ne sert pas : rien n'est écrasé */
  assert.deepEqual(E12.shopBuyPotion({...full, potions: ['soin', null, 'bouclier']}, shop, 0, 0).run.potions, ['soin', want.id, 'bouclier']);
  /* les 3 potions suivent en combat et reviennent après */
  const c = E12.startCombat(full, 'golem', 1, {flat: true});
  assert.deepEqual(c.potions, ['soin', 'rage', 'bouclier']);
  const drunk = play(c, {type: 'potion', slot: 2});
  assert.deepEqual(E12.finishCombat(full, {...drunk.state, over: 'win'}).potions, ['soin', 'rage', null]);
  /* une vieille sauvegarde à 2 emplacements gagne le 3e */
  assert.deepEqual(E12.startCombat({...full, potions: ['soin', 'rage']}, 'golem', 1, {flat: true}).potions, ['soin', 'rage', null]);
  assert.deepEqual(E12.addPotion({...full, potions: ['soin', 'rage']}, 'miroir').potions, ['soin', 'rage', 'miroir']);
});

test('v12.2 vitesse de combat : ×1 par défaut, ×2 divise toutes les durées par 2', () => {
  const cfg = require('../runelift-config.js');
  assert.deepEqual(cfg.ROGUE_SPEEDS, [1, 2]);
  assert.deepEqual([cfg.rogueSpeed({}), cfg.rogueSpeed(null), cfg.rogueSpeed(undefined), cfg.rogueSpeed({rogueFast: false}), cfg.rogueSpeed({rogueFast: 'oui'})], [1, 1, 1, 1, 1], 'tout ce qui n’est pas le réglage coché reste en ×1');
  assert.equal(cfg.rogueSpeed({rogueFast: true}), 2);
  assert.deepEqual([350, 420, 400, 750, 1200, 0, 1].map(ms => cfg.rogueMs(ms, {rogueFast: true})), [175, 210, 200, 375, 600, 0, 1]);
  assert.deepEqual([350, 420, 1200].map(ms => cfg.rogueMs(ms, {})), [350, 420, 1200]);
  assert.equal(cfg.rogueMs(-5, {rogueFast: true}), 0);
});

/* ---------- v12.3 : Boutique après chaque victoire ---------- */
test('v12.3 carte : plus aucune salle Boutique, et les autres salles gardent leurs règles', () => {
  const MapGen = require('../rogue-map.js'), seen = new Set();
  for (let seed = 1; seed <= 300; seed++) {
    const map = MapGen.generate(seed);
    for (const n of map.floors.flat()) seen.add(n.type);
    assert.deepEqual(MapGen.validate(map), [], `graine ${seed}`);
    let far = map; for (let k = 0; k < 9; k++) far = MapGen.extend(far);
    assert.equal(far.floors.flat().some(n => n.type === 'shop'), false, `Mode Infini, graine ${seed}`);
  }
  assert.deepEqual([...seen].sort(), ['boss', 'camp', 'combat', 'elite', 'guardian', 'mystery']);
});

test('v12.3 étal d’après-combat : petit après un combat, plus fourni après une Élite, complet après un Gardien', () => {
  assert.deepEqual(Object.keys(E12.STALL), ['combat', 'elite', 'guardian']);
  assert.equal(E12.SHOP.markup, 1, 'v12.4 : plus de majoration des étals');
  const open = (kind, seed = 5, over = {}) => E12.openShop({...run({gold: 500, ...over}), rng: seed * 7919}, undefined, kind).shop;
  const count = s => [s.booster, s.combo, s.temper].filter(Boolean).length;
  let diceCombat = 0;
  for (let seed = 1; seed <= 200; seed++) {
    const c = open('combat', seed), e = open('elite', seed), g = open('guardian', seed);
    assert.deepEqual([c.stall, c.items.length, c.potions.length, c.scrolls.length, c.relic, c.seal], ['combat', 2, 1, 0, null, null]);
    assert.equal(count(c), 1, 'v12.4 : un article de dés après chaque combat'); diceCombat += count(c);
    assert.deepEqual([e.stall, e.items.length, e.potions.length, e.scrolls.length, e.relic, !!e.seal, count(e)], ['elite', 3, 1, 1, null, true, 1], 'une Élite laisse déjà une Relique en butin');
    assert.deepEqual([g.stall, g.items.length, g.potions.length, g.scrolls.length, !!g.relic, !!g.seal, count(g)], ['guardian', 3, 2, 2, true, true, 3]);
    assert.notEqual(g.potions[0].id, g.potions[1].id);
    for (const s of [c, e, g]) { assert.equal(new Set(s.items.map(i => i.id)).size, s.items.length); assert.deepEqual([s.rerolls, s.spent], [0, 0]); }
  }
  assert.equal(diceCombat, 200);
  /* v12.4 : mêmes prix que dans une ancienne salle Boutique, calés sur l'Or gagné par combat */
  const g = open('guardian'), old = E12.openShop({...run({gold: 500}), rng: 5 * 7919}).shop;
  assert.equal(old.stall, undefined, 'sans kind : l’ancienne Boutique complète, inchangée');
  assert.deepEqual([old.items.length, old.potions.length, old.scrolls.length, !!old.relic, !!old.booster, !!old.temper], [3, 2, 2, true, true, true]);
  assert.deepEqual([g.booster.price, g.temper.price, g.combo.price], [32, 28, 28]);
  for (const it of g.potions) assert.equal(it.price, E12.potionCost(it.id));
  for (const it of g.items) assert.equal(it.price, E12.runeCost(it));
  assert.equal(g.relic.price, E12.relicCost(g.relic.id));
  /* la relance garde la taille de l'étal et ses prix, et coûte comme avant : 5 Or puis +2 */
  const r0 = {...run({gold: 500}), rng: 9}, c = E12.openShop(r0, undefined, 'combat'), again = E12.shopReroll(c.run, c.shop);
  assert.deepEqual([E12.rerollCost(c.shop), again.shop.items.length, again.shop.stall, E12.rerollCost(again.shop), again.run.gold], [5, 2, 'combat', 7, 495]);
  for (const it of again.shop.items) assert.equal(it.price, E12.runeCost(it));
  /* acheter dans un étal marche comme dans une Boutique */
  const buy = E12.shopBuyPotion(c.run, c.shop, 0);
  assert.equal(buy.run.gold, 500 - c.shop.potions[0].price);
  assert.equal(E12.shopBuyRelic(c.run, c.shop).error !== undefined, true, 'pas de Relique dans un petit étal');
  /* Jeton du marchand : 1re relance gratuite dans chaque étal */
  assert.equal(E12.rerollCost(E12.openShop({...r0, relics: ['jeton']}, undefined, 'combat').shop), 0);
});

test('v12.3 économie : Dette d’Or ×1,5, Couronne d’Or +0,1× par Boutique, déblocage de la Dette à 110 Or (v12.4)', () => {
  assert.equal(Runes.val({id: 'dette'}), .15, 'v12.5 : Dette d’Or grandit de +0,15× par relance de Boutique');
  assert.equal(Runes.val({id: 'couronne'}), .1);
  assert.equal(E12.SHOP.debt, 110);
  const r = {...run({gold: 500}), rng: 3}, g = E12.openShop(r, undefined, 'guardian');
  let s = g, spent = 0;
  for (let k = 0; k < 3 && spent < 110; k++) { const out = E12.shopBuy(s.run, s.shop, k); if (!out.error) { s = out; spent = out.shop.spent; } }
  if (spent < 110) { const out = E12.shopBuyRelic(s.run, s.shop); if (!out.error) { s = out; spent = out.shop.spent; } }
  assert.ok(spent >= 110, 'un étal de Gardien permet de dépenser 110 Or');
  assert.ok(s.run.earned.includes('dette'));
  /* dix Boutiques quittées sans presque rien dépenser : ×2, comme les 3 ou 4 Boutiques d'avant donnaient ×1,75 à ×2 */
  let crown = run({runes: bar('couronne')});
  for (let k = 0; k < 10; k++) crown = E12.leaveShop(crown, {spent: 0}).run;
  assert.equal(crown.runes[0].n, 10);
  assert.match(Runes.status(crown.runes[0])[0], /×2\b/);
});

test('v12.3 Événements : une potion trouvée qui ne rentre pas est signalée, pour être remplacée ou convertie', () => {
  const base = {...run({hp: 50, gold: 10, potions: ['soin', 'rage', null]}), rng: 4};
  const open = E12.eventChoose(base, {id: 'coffre'}, 'open');
  assert.deepEqual([open.result.potions.length, open.result.potionsLost.length, open.run.potions.filter(Boolean).length], [1, 1, 3], 'une place : une potion rangée, l’autre à choisir');
  assert.ok(E12.POTIONS[open.result.potionsLost[0]]);
  const full = E12.eventChoose({...base, potions: ['soin', 'rage', 'bouclier']}, {id: 'coffre'}, 'open');
  assert.deepEqual([full.result.potions, full.result.potionsLost.length, full.run.potions], [[], 2, ['soin', 'rage', 'bouclier']]);
  const none = E12.eventChoose({...base, potions: [null, null, null]}, {id: 'coffre'}, 'open');
  assert.deepEqual([none.result.potions.length, none.result.potionsLost], [2, []]);
  const fountain = E12.eventChoose({...base, potions: ['soin', 'rage', 'bouclier']}, {id: 'fontaine'}, 'smash');
  assert.deepEqual([fountain.result.potions, fountain.result.potionsLost.length], [[], 1]);
  /* puis l'interface applique le même choix que pour une récompense */
  const id = fountain.result.potionsLost[0];
  assert.deepEqual(E12.swapPotion(fountain.run, 0, id).potions, [id, 'rage', 'bouclier']);
  assert.equal(E12.cashPotion(fountain.run, id).gold, fountain.run.gold + 10);
});

/* ---------- v12.4 « Rythme & Économie » ---------- */
test('v12.4 combinaisons ennemies affichées : Paire, Double Paire, Brelan, Full, Carré, Quinte, et des valeurs qui ne trompent jamais', () => {
  /* On pose les 5 dés à la main sur un vrai duel : la combinaison annoncée, les dés en surbrillance et les valeurs doivent concorder */
  const cases = [
    [['A2', 'A2', 'A3', 'A1', 'A3'], 'double', 2 + 2],
    [['A2', 'A2', 'A3', 'A1', 'G1'], 'paire', 2],
    [['A2', 'A2', 'A2', 'A1', 'A3'], 'brelan', 3],
    [['A2', 'A2', 'A2', 'A3', 'A3'], 'full', 5],
    [['A2', 'A2', 'A2', 'A2', 'A3'], 'carre', 4],
    [['A1', 'A1', 'A1', 'A1', 'A1'], 'quinte', 5],
    [['G1', 'G1', 'G1', 'G1', 'G2'], 'carre', 4],
    [['A1', 'A2', 'A3', 'G1', 'G2'], null, 0]
  ];
  for (const [faces, id, hot] of cases) {
    const c = real('alchimiste', {floor: 3}); c.turn = 2; c.enemy.intent = {dmg: 16, guard: 10}; c.esig = JSON.stringify(c.enemy.intent); c.eidle = false; c.eplain = false;
    c.edice = faces.map(f => ({k: E12.FOE.faces[f].k, f})); c.eexp = {atk: 3, guard: 2};
    const v = E12.intentView(c), dice = E12.enemyDice(c), where = faces.join(' ');
    assert.equal(v.combo, id, where);
    assert.equal(dice.filter(d => d.hot).length, hot, where + ' : dés en surbrillance');
    /* même face : même valeur ; faces différentes : valeurs différentes */
    for (const a of dice) for (const b of dice) if (a.f && b.f && a.v && b.v) assert.equal(a.v === b.v, a.f === b.f, `${where} : ${a.f}=${a.v} / ${b.f}=${b.v}`);
    assert.equal(dice.filter(d => d.k === 'atk').reduce((s, d) => s + (d.hit || 0), 0), v.total, where + ' : le total est la somme des coups réels des dés');
    /* v12.5 : un dé à plus de points montre toujours plus qu'un dé à moins de points, combinaison ou pas */
    for (const a of dice) for (const b of dice) if (a.f && b.f && a.k === b.k && E12.FOE.faces[a.f].x > E12.FOE.faces[b.f].x) assert.ok(a.v > b.v, `${where} : ${a.f}=${a.v} / ${b.f}=${b.v}`);
  }
  /* le cas remonté en v12.3 : quatre dés à 10 sur l'Alchimiste fou affichaient « Brelan ». Sur de vrais lancers, quatre valeurs égales sont toujours un Carré. */
  let checked = 0;
  for (let seed = 1; seed <= 300; seed++) {
    let c = E12.startCombat({...run(), rng: seed * 7919}, ['alchimiste', 'chevalier', 'hydre', 'loup'][seed % 4], 3, {sabotage: false}); c.player.hp = c.player.maxHp = 1e7; c.enemy.hp = c.enemy.maxHp = 1e8;
    for (let t = 0; t < 6; t++) {
      const dice = E12.enemyDice(c).filter(d => d.f && !d.x && d.v), v = E12.intentView(c), count = {};
      for (const d of dice) count[d.k + d.v] = (count[d.k + d.v] || 0) + 1;
      const most = Math.max(0, ...Object.values(count));
      if (most >= 4) { assert.equal(v.combo, most === 5 ? 'quinte' : 'carre'); checked++; }
      if (most === 3) assert.ok(['brelan', 'full', 'carre', 'quinte'].includes(v.combo) || Object.keys(count).length === 1, `3 valeurs égales : ${v.combo}`);
      c = E12.act(c, {type: 'endTurn'}).state;
    }
  }
  assert.ok(checked > 5, `${checked} Carrés ou Quintes vérifiés`);
});

test('v12.4 Boutique : base 25 à 45 Or, avancé 55 à 80 Or, un article de dés après chaque victoire', () => {
  const base = [...Runes.CATALOG.filter(r => r.rarity === 'common').map(r => E12.runeCost({id: r.id})), ...Object.keys(E12.POTIONS).map(E12.potionCost), E12.SHOP.booster, E12.SHOP.temper, E12.SHOP.combo];
  assert.ok(base.every(p => p >= 25 && p <= 45), `articles de base : ${base}`);
  const adv = [...Runes.CATALOG.filter(r => r.rarity !== 'common' && r.rarity !== 'legendary').map(r => E12.runeCost({id: r.id})), ...E12.SHOP_RELICS.map(E12.relicCost), ...Object.values(E12.SHOP.seals)];
  assert.ok(adv.every(p => p >= 55 && p <= 93), `articles avancés : ${adv}`);
  /* Éditions et versions + : jamais plus de 80 Or au Palier 1 */
  for (const r of Runes.CATALOG) for (const ed of [null, 'or', 'prisme', 'neg']) assert.ok(E12.runeCost({id: r.id, ed, plus: true}) <= (r.rarity === 'legendary' ? 120 : 100), r.id);
  /* v12.9 : une Rune Légendaire coûte 100 à 110 Or */
  for (const r of Runes.CATALOG.filter(x => x.rarity === 'legendary')) assert.ok(E12.runeCost({id: r.id}) >= 100 && E12.runeCost({id: r.id}) <= 110, r.id);
  /* après n'importe quelle victoire, avec l'Or d'un combat (35 à 55 Or), on peut acheter quelque chose */
  let cheap = 0, all = 0;
  for (let seed = 1; seed <= 200; seed++) for (const kind of ['combat', 'elite', 'guardian']) {
    const s = E12.openShop({...run({gold: 35}), rng: seed * 31}, undefined, kind).shop;
    const prices = [...s.items.map(i => i.price), ...s.potions.map(p => p.price), ...s.scrolls.map(p => p.price), ...[s.booster, s.combo, s.temper, s.relic, s.seal].filter(Boolean).map(x => x.price)];
    assert.ok(Math.min(...prices) <= 40, `${kind}, graine ${seed} : le moins cher coûte ${Math.min(...prices)}`);
    if (Math.min(...prices) <= 35) cheap++; all++;
  }
  assert.ok(cheap / all > .9, `avec 35 Or seulement : ${cheap} étals sur ${all}`);
  assert.deepEqual([E12.STALL.combat.dice, E12.SHOP.markup, E12.SHOP.debt], [1, 1, 110]);
  /* revendre rapporte la moitié du prix de Boutique */
  assert.equal(E12.sellValue({id: 'titan'}), Math.floor(E12.runeCost({id: 'titan'}) / 2));
});

test('v12.4 rythme : moins de PV, des coups plus durs, Fureur dès le tour 5', () => {
  assert.deepEqual(E12.TUNE.hp, {mob: 3.9, elite: 2.75, boss: 7.6}, '12.71.0 : ennemis plus longs à tuer (avant 3,0 ; 2,2 ; 6,4)');
  assert.deepEqual(E12.TUNE.dmg, {mob: 1.65, elite: 1.9, boss: 1.15}, '12.71.0 : coups un peu moins forts en échange des PV (avant 1,9 ; 2,2 ; 1,3)');
  /* v12.3 : {mob: 3.4, elite: 4.8, boss: 6}. Les Élites et le Gardien ont 2,4 fois moins de PV. */
  assert.ok(4.8 / E12.TUNE.hp.elite >= 1.6 && 4.8 / E12.TUNE.hp.elite <= 2.5);
  assert.deepEqual([E12.TUNE.furyFrom, E12.TUNE.fury, E12.TUNE.furyPierceDelay, E12.BIOMES.neant.furyFrom, E12.RELICS.ages.fury], [5, .15, 2, 4, 4]);
  /* l'Alchimiste fou de l'étage 3 (1 500 PV en v12.3 pour un héros à 26 dégâts de base) : environ 625 PV */
  const hero = {...E12.playerStats({level: 30, endurance: 20}), baseDmg: 26};
  const alch = E12.startCombat({...E12.newRun({seed: 1, player: hero}), easy: 1}, 'alchimiste', 3);
  assert.ok(alch.enemy.maxHp >= 690 && alch.enemy.maxHp <= 900, `${alch.enemy.maxHp} PV`); /* 12.71.0 : Élites ×2,75 */
});

test('v12.4 coup fatal : la cascade va au bout (coups « overkill » à blanc), la victoire est annoncée après, et rien d’autre ne change', () => {
  const c = fight({}, 'golem', ['epee', 'epee', 'epee', 'epee', 'or']); c.enemy.hp = 5; c.enemy.guard = 0;
  const out = play(c, 'volley'), ev = out.events, hitsAll = hits(ev);
  assert.equal(out.state.over, 'win');
  assert.equal(hitsAll.filter(h => !h.overkill).length, 1, 'un seul vrai coup tue');
  assert.equal(hitsAll.filter(h => h.overkill).length, 3, 'les 3 autres Épées sont jouées à blanc');
  const win = ev.findIndex(e => e.t === 'win');
  assert.ok(win > ev.map(e => e.t).lastIndexOf('hit'), 'la victoire vient après le dernier coup');
  /* l'état du combat est le même qu'avant la v12.4 : les coups à blanc ne comptent ni en PV ni dans les statistiques */
  assert.equal(out.state.enemy.hp, 0);
  assert.equal(out.state.stats.maxHit, Math.max(...hitsAll.filter(h => !h.overkill).map(h => h.dmg)));
  /* sans coup fatal, aucun coup à blanc */
  const live = fight({}, 'golem', ['epee', 'epee', 'or', 'or', 'or']);
  assert.equal(hits(play(live, 'volley').events).some(h => h.overkill), false);
});

/* ---------- v12.5 « Rupture & Abîme » ---------- */
const bar5 = (...ids) => [0, 1, 2, 3, 4, 5].slice(0, Math.max(5, ids.length)).map(i => ids[i] ? (typeof ids[i] === 'string' ? {id: ids[i]} : ids[i]) : null);
const dmg5 = (slots, ctx = {}) => Runes.evaluate(slots, {kind: 'damage', action: 'basic', base: 20, ...ctx}).total;

test('v12.5 : 5 emplacements de Runes par défaut ; v12.8 : +1 emplacement réel par Rune Négative, 10 au plus', () => {
  assert.deepEqual([Runes.SLOTS, Runes.MAX_SLOTS], [5, 10]);
  assert.equal(E12.newRun({seed: 1, player: player()}).runes.length, 5);
  assert.deepEqual(E12.newRun({seed: 1, player: player(), deck: 'chasseur'}).runes.map(r => r && r.id), ['oeil', null, null, null, null]);
  /* une vieille run à 4 emplacements s'agrandit toute seule */
  assert.equal(E12.fitRunes(run(), [{id: 'lame'}, null, null, null]).length, 5);
  assert.equal(Runes.capacity([{id: 'a', ed: 'neg'}, {id: 'b', ed: 'neg'}, {id: 'c', ed: 'neg'}]), 8, 'la 3e Négative ajoute bien sa place');
  for (let n = 0; n <= 5; n++) assert.equal(Runes.capacity(Array.from({length: n}, (_, k) => ({id: 'r' + k, ed: 'neg'}))), 5 + n);
  assert.equal(Runes.capacity(Array.from({length: 9}, (_, k) => ({id: 'r' + k, ed: 'neg'}))), 10, 'plafond d’affichage');
  /* barre pleine de 5 Runes ordinaires : une Négative entre quand même, puis une 2e, une 3e… sans jamais répondre « Barre pleine » */
  const ids = Runes.CATALOG.map(r => r.id);
  let full = {...run(), gold: 9999, runes: ids.slice(0, 5).map(id => ({id}))};
  for (let n = 0; n < 4; n++) {
    const shop = {items: [{id: ids[5 + n], price: 10, ed: 'neg', sold: false}], rerolls: 0, spent: 0}, out = E12.shopBuy(full, shop, 0);
    assert.ok(!out.error, `Négative n° ${n + 1} : ${out.error}`); assert.equal(out.run.runes.length, 6 + n); assert.equal(out.run.runes.filter(Boolean).length, 6 + n); full = out.run;
  }
  /* avec le Sceau du Vide en plus, sa place reste comptée */
  assert.equal(E12.fitRunes({...full, relics: ['sceau']}, [...full.runes]).length, 10);
  /* rareté : la Négative pèse 2,5 % des Éditions, soit environ 0,35 % des Runes en Boutique */
  const w = Object.fromEntries(E12.ED_WEIGHTS), sum = Object.values(w).reduce((a, b) => a + b, 0);
  assert.equal(w.neg / sum, .025); assert.ok(E12.SHOP.edition * w.neg / sum > .002 && E12.SHOP.edition * w.neg / sum < .005);
  let neg = 0, seen = 0, r0 = run();
  for (let k = 0; k < 4000; k++) { const o = E12.openShop({...r0, rng: 1000 + k * 7919}, Runes.CATALOG.map(r => r.id), 'guardian'); seen += o.shop.items.length; neg += o.shop.items.filter(i => i.ed === 'neg').length; }
  assert.ok(neg / seen < .008, `Négatives naturelles : ${neg} sur ${seen}`);
  /* Scellé Négatif : rare, et il coûte 10 % des PV max */
  let seals = {or: 0, prisme: 0, neg: 0};
  for (let k = 0; k < 3000; k++) seals[E12.openShop({...r0, rng: 500 + k * 104729}, Runes.starters(), 'elite').shop.seal.ed]++;
  assert.ok(seals.neg / 3000 > .04 && seals.neg / 3000 < .13, 'Scellé Négatif environ 8 % : ' + JSON.stringify(seals));
  const before = {...r0, gold: 500, hp: r0.player.maxHp, runes: [{id: ids[0]}, null, null, null, null]}, bought = E12.shopBuySeal(before, {seal: {ed: 'neg', price: 80, sold: false}, rerolls: 0, spent: 0}, 0);
  assert.deepEqual([bought.run.runes.length, bought.run.runes[0].ed, bought.run.player.maxHp, bought.run.hp, bought.hpLost], [6, 'neg', Math.round(r0.player.maxHp * .9), Math.round(r0.player.maxHp * .9), r0.player.maxHp - Math.round(r0.player.maxHp * .9)]);
  const gold = E12.shopBuySeal(before, {seal: {ed: 'or', price: 60, sold: false}, rerolls: 0, spent: 0}, 0);
  assert.deepEqual([gold.run.player.maxHp, gold.hpLost], [r0.player.maxHp, 0], 'les autres Scellés ne coûtent pas de PV');
});

test('v12.5 Copie : le Miroir copie sa droite, la Réminiscence la Rune la plus à gauche, et aucune boucle n’est possible', () => {
  assert.equal(dmg5(bar5('miroir', 'titan')), 80);
  assert.equal(dmg5(bar5('titan', 'souvenir')), 80, 'Réminiscence : copie la Rune la plus à gauche');
  assert.equal(dmg5(bar5('titan', 'miroir', 'souvenir')), 160, 'un Miroir copie une Réminiscence qui copie le Titan');
  assert.equal(dmg5(bar5('souvenir', 'titan')), 40, 'la plus à gauche, c’est elle-même : rien');
  assert.equal(dmg5(bar5('miroir', 'souvenir')), 20, 'deux Copies qui se regardent : rien, et pas de boucle');
  assert.equal(dmg5(bar5('titan', {id: 'souvenir', plus: true})), 20 * 2 * 2.5, 'une Copie + copie en version +');
  /* toutes les barres possibles faites de Copies et d'un Titan se résolvent, vite */
  const ids = ['miroir', 'souvenir', 'titan', null], t0 = Date.now();
  let n = 0;
  for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) for (let c = 0; c < 4; c++) for (let d = 0; d < 4; d++) for (let e = 0; e < 4; e++) {
    const slots = [a, b, c, d, e].map(k => ids[k] && {id: ids[k]}), total = dmg5(slots);
    assert.ok(Number.isFinite(total) && total >= 20 && total <= 20 * 32, `${slots.map(x => x && x.id)} : ${total}`); n++;
  }
  assert.equal(n, 1024);
  assert.ok(Date.now() - t0 < 1500, 'aucun calcul ne s’emballe');
});

/* v12.15.1 : seulement les Épées de la combinaison, à 40 % de leur valeur */
test('v12.5 Résonance : les Épées de la combinaison se déclenchent une fois de plus (deux en version +), à 40 %', () => {
  const swords = (runes, hand) => hits(play(fight({runes: bar5(...runes)}, 'golem', hand), 'volley').events).length;
  assert.equal(swords([], ['epee', 'epee', 'epee', 'or', 'bouclier']), 3);
  assert.equal(swords(['resonance'], ['epee', 'epee', 'epee', 'or', 'bouclier']), 6, 'le Brelan d’Épées frappe 6 fois');
  assert.equal(swords([{id: 'resonance', plus: true}], ['epee', 'epee', 'epee', 'or', 'bouclier']), 9);
  assert.equal(swords(['resonance'], ['epee', 'or', 'or', 'or', 'bouclier']), 1, 'une Épée hors combinaison ne se redéclenche pas');
  const shield = play(fight({runes: bar5('resonance')}, 'golem', ['bouclier', 'bouclier', 'or', 'epee', 'poison']), 'volley').events.filter(e => e.t === 'shield').length;
  assert.equal(shield, 2, 'v12.15.1 : les Boucliers ne se redéclenchent plus');
  const gold = play(fight({runes: bar5('resonance')}, 'golem', ['or', 'or', 'or', 'epee', 'bouclier']), 'volley').events.find(e => e.t === 'gold').amount;
  assert.equal(gold, Math.round(T.gold * 3 * Dice.multOf({}, 'brelan')), 'ni l’Or');
  const echo = hits(play(fight({runes: bar5('resonance')}, 'golem', ['epee', 'epee', 'epee', 'or', 'bouclier']), 'volley').events);
  assert.ok(Math.abs(echo[1].base / echo[0].base - .4) < .02, 'le redéclenchement vaut 40 %');
  const ev = play(fight({runes: bar5('resonance')}, 'golem', ['epee', 'epee', 'or', 'bouclier', 'poison']), 'volley').events;
  assert.ok(ev.some(e => e.t === 'retrigger' && e.resonance), 'l’écran sait que c’est la Résonance');
});

test('v12.5 Relances : Torrent (+2 par tour) et Acharnement (grandit à chaque Relance du combat)', () => {
  const rolls = runes => E12.startCombat(run({runes: bar5(...runes)}), 'golem', 1, {flat: true}).rolls;
  assert.deepEqual([rolls([]), rolls(['torrent']), rolls([{id: 'torrent', plus: true}])], [2, 4, 5]);
  assert.equal(play(fight({runes: bar5('torrent')}, 'golem', ['or', 'or', 'or', 'or', 'or']), 'volley').state.rolls, 4, 'à chaque tour');
  let c = fight({runes: bar5('acharnement')}, 'golem', ['epee', 'or', 'or', 'bouclier', 'poison']);
  c.rolls = 5;
  for (let k = 0; k < 4; k++) c = play(c, 'reroll').state;
  assert.equal(c.rerollsUsed, 4);
  c.hand = ['epee', 'or', 'bouclier', 'poison', 'surcharge'].map(f => ({f, lock: false}));
  const base = hits(play(fight({}, 'golem', ['epee', 'or', 'bouclier', 'poison', 'surcharge']), 'volley').events)[0].dmg;
  assert.ok(Math.abs(hits(play(c, 'volley').events)[0].dmg - base * 1.4) <= 1, 'v12.15.1 : 4 Relances : ×1,4');
  assert.equal(E12.startCombat(run({runes: bar5('acharnement')}), 'golem', 1, {flat: true}).rerollsUsed || 0, 0, 'le compteur repart à chaque combat');
});

test('v12.5 Lancers de barre : Cambrioleur (2 par tour, 1 Relance de moins depuis la v12.10.1) et Déferlante (+1 sur un Full, un Carré ou une Quinte)', () => {
  let c = fight({runes: bar5('cambrioleur')}, 'golem', ['or', 'or', 'bouclier', 'epee', 'poison']);
  c = E12.startCombat(run({runes: bar5('cambrioleur')}), 'golem', 1, {flat: true}); c.enemy.hp = c.enemy.maxHp = 1e6;
  assert.equal(c.rolls, 0, 'v12.15.1 : Cambrioleur, 2 Relances de moins');
  assert.equal(E12.startCombat(run({runes: bar5({id: 'cambrioleur', plus: true})}), 'golem', 1, {flat: true}).rolls, 1, 'version + : 1 Relance de moins');
  assert.equal(E12.startCombat(run({runes: bar5('cambrioleur', 'torrent')}), 'golem', 1, {flat: true}).rolls, 2, 'les autres bonus de Relances comptent toujours (Torrent : +2)');
  assert.equal(c.throws, 2);
  const first = play(c, 'volley');
  assert.deepEqual([first.state.turn, first.events.some(e => e.t === 'enemy'), first.events.some(e => e.t === 'throw')], [1, false, true], '1er Lancer : l’ennemi n’a pas encore joué');
  const second = play(first.state, 'volley');
  assert.deepEqual([second.state.turn, second.events.some(e => e.t === 'enemy')], [2, true], '2e Lancer : puis l’ennemi attaque');
  /* Déferlante : un Carré donne un Lancer en plus, une seule fois par tour */
  let d = fight({runes: bar5('deferlante')}, 'golem', ['epee', 'epee', 'epee', 'epee', 'or']);
  const big = play(d, 'volley');
  assert.deepEqual([big.state.turn, big.events.some(e => e.t === 'surge')], [1, true]);
  big.state.hand = ['epee', 'epee', 'epee', 'epee', 'or'].map(f => ({f, lock: false}));
  const again = play(big.state, 'volley');
  assert.equal(again.state.turn, 2, 'une seule fois par tour');
  const pair = play(fight({runes: bar5('deferlante')}, 'golem', ['epee', 'epee', 'or', 'bouclier', 'poison']), 'volley');
  assert.equal(pair.state.turn, 2, 'une Paire ne donne rien');
  /* garde-fou : Cambrioleur, Déferlante + et leurs Copies ne dépassent jamais 5 Lancers dans un tour */
  let wild = E12.startCombat(run({runes: bar5('cambrioleur', 'miroir', {id: 'deferlante', plus: true}, 'souvenir', 'miroir')}), 'golem', 1, {flat: true}); wild.enemy.hp = wild.enemy.maxHp = 1e9;
  let throws = 0;
  for (let k = 0; k < 20 && wild.turn === 1; k++) { wild.hand = ['epee', 'epee', 'epee', 'epee', 'epee'].map(f => ({f, lock: false})); wild = play(wild, 'volley').state; throws++; }
  assert.ok(throws <= E12.THROWS.max && wild.turn === 2, `${throws} Lancers`);
});

test('v12.5 Rempart Ardent : le Bouclier devient un multiplicateur de dégâts', () => {
  assert.equal(dmg5(bar5('ardent'), {shield: 0, maxHp: 100}), 20);
  assert.equal(dmg5(bar5('ardent'), {shield: 50, maxHp: 100}), 20 * 1.75);
  assert.equal(dmg5(bar5({id: 'ardent', plus: true}), {shield: 100, maxHp: 100}), 20 * 3.25);
  /* en combat : les Boucliers de la volée passent avant les Épées */
  const out = play(fight({runes: bar5('ardent')}, 'golem', ['bouclier', 'bouclier', 'epee', 'or', 'poison']), 'volley');
  assert.ok(hits(out.events)[0].steps.some(s => s.id === 'ardent'));
});

test('v12.5 Runes modifiées : Miroir libre et rare, Dette d’Or qui grandit, Érudit, Rempart, Lingot, Écho Runique, Métronome', () => {
  assert.deepEqual([Runes.get('miroir').locked, Runes.get('miroir').rarity], [false, 'rare']);
  assert.deepEqual([Runes.val({id: 'erudit'}), Runes.val({id: 'rempart'}), Runes.val({id: 'lingot'}), Runes.val({id: 'repeteur'})], [1.2, 16, 5, .75]);
  assert.match(Runes.status({id: 'dette', n: 4})[0], /×1,6/);
  assert.ok(Runes.STACKS.includes('dette'));
});

test('v12.5 build casse-jeu : Copies + Résonance + Lancers en plus, joué de bout en bout sans boucle ni blocage', () => {
  const Sim = require('../scripts/rogue-sim.js');
  const hero = E12.playerStats({level: 30, endurance: 20, weaponBonus: .2, power: 20});
  const build = bar5('titan', 'souvenir', 'miroir', {id: 'resonance', plus: true}, {id: 'deferlante', plus: true}, {id: 'cambrioleur', ed: 'neg'});
  const t0 = Date.now();
  let wins = 0, biggest = 0;
  for (const [enemy, floor] of [['loup', 1], ['chevalier', 5], ['colosse', 12], ['medusa', 15], ['archonte', 18]]) {
    const {c} = Sim.fight({...E12.newRun({seed: 6, player: hero}), easy: 1, runes: build}, enemy, floor, false);
    assert.ok(c.over, `${enemy} : le combat se termine`);
    assert.ok(Number.isFinite(c.enemy.hp) && Number.isFinite(c.player.hp) && Number.isFinite(c.stats.maxHit), enemy);
    if (c.over === 'win') wins++;
    biggest = Math.max(biggest, c.stats.maxHit);
  }
  assert.ok(Date.now() - t0 < 4000, `5 combats joués en ${Date.now() - t0} ms`);
  assert.ok(wins >= 3 && biggest > 1000, `${wins} victoires, plus gros coup ${biggest}`);
});

test('v12.5 courbe de PV : étages 1 à 3 comme en v12.4, puis plus raide pour les Élites, le Gardien et le Boss', () => {
  for (const tier of ['mob', 'elite', 'boss']) for (const f of [1, 2, 3]) assert.equal(E12.lateHp(f, tier), 1);
  assert.ok(E12.lateHp(6, 'elite') > 2 && E12.lateHp(6, 'mob') > 2 && E12.lateHp(12, 'boss') > 2, 'v12.10.2 : les ennemis normaux suivent aussi la courbe de fin de run');
  for (let f = 4; f <= 12; f++) assert.ok(E12.lateHp(f, 'elite') > E12.lateHp(f - 1, 'elite'));
  assert.equal(E12.lateHp(20, 'boss'), E12.lateHp(12, 'boss'), 'au-delà, c’est l’Abîme qui fait monter les PV');
  const hero = player(), hp = (enemy, f) => E12.startCombat(E12.newRun({seed: 1, player: hero}), enemy, f).enemy.maxHp;
  assert.ok(hp('chevalier', 9) > hp('chevalier', 3) * 3, 'une Élite de l’étage 9 a plus de 3 fois les PV de celle de l’étage 3');
});

/* ---------- v12.7.6 : répartition des faces sur le cube ---------- */
test('cube : jamais la même icône sur deux faces visibles, et les faces identiques en vis-à-vis', () => {
  const D = require('../rogue-dice.js'), sorted = a => a.slice().sort().join();
  const lists = [...Object.values(D.DECK_FACES), ['epee', 'epee', 'epee', 'bouclier', 'or', 'surcharge'], ['epee', 'epee', 'epee', 'epee', 'or', 'bouclier'], ['epee', 'epee', 'epee', 'bouclier', 'bouclier', 'bouclier'], ['epee', 'epee', 'epee', 'epee', 'or', 'or'],
    ['epee', 'bouclier', 'bouclier', 'bouclier', 'or', 'surcharge'], ['or', 'or', 'or', 'or', 'or', 'or'], ['epee', 'bouclier', 'or', 'surcharge', 'poison', 'echo']];
  for (const list of lists) for (const front of new Set(list)) {
    const c = D.cubeLayout(list, front), [f, back, right, left, top, bottom] = c, axes = [[f, back], [right, left], [top, bottom]], count = id => list.filter(x => x === id).length, kinds = new Set(list).size;
    assert.equal(f, front); assert.equal(sorted(c), sorted(list), `les 6 faces du dé, ni plus ni moins : ${list} / ${front}`);
    /* les 3 faces visibles (devant, dessus, flanc droit) : toutes différentes dès que le dé a 3 icônes différentes, et le devant jamais répété dès qu'il en a 2 hors devant */
    if (kinds >= 3) assert.equal(new Set([f, top, right]).size, 3, `trois icônes différentes visibles : ${c}`);
    if (kinds === 2 && count(front) <= 4) assert.ok(top !== front || right !== front, `le devant n’est pas répété partout : ${c}`);
    /* une face présente exactement 2 fois occupe un axe entier quand tout le dé est fait de paires ou de faces seules */
    if (list.every(x => count(x) <= 2)) for (const id of new Set(list)) if (count(id) === 2) assert.ok(axes.some(([a, b]) => a === id && b === id), `${id} en vis-à-vis dans ${list} (devant ${front}) : ${c}`);
    assert.deepEqual(D.cubeLayout(list, front), c, 'résultat stable');
  }
  assert.deepEqual(D.cubeLayout(D.DECK_FACES.aventurier, 'epee'), ['epee', 'epee', 'bouclier', 'bouclier', 'surcharge', 'or']);
  /* 4 Épées : les deux Épées en trop vont à gauche et dessous, hors de vue */
  assert.deepEqual(D.cubeLayout(['epee', 'epee', 'epee', 'epee', 'or', 'bouclier'], 'epee'), ['epee', 'epee', 'or', 'epee', 'bouclier', 'epee']);
  assert.deepEqual(D.cubeLayout([], 'epee'), ['epee', 'epee', 'epee', 'epee', 'epee', 'epee']);
  /* une face maudite (hors de la liste du dé) passe devant, et on ne voit toujours pas deux fois la même icône */
  const cursed = D.cubeLayout(D.DECK_FACES.aventurier, 'vide'); assert.equal(cursed[0], 'vide'); assert.equal(new Set([cursed[0], cursed[4], cursed[2]]).size, 3);
});

/* ---------- v12.8 : Chartes de Marché, Arcanes, Emballement ---------- */
test('v12.8 Chartes de Marché : vendues après une Élite ou un Gardien, elles changent les Boutiques suivantes', () => {
  const base = {...run(), gold: 500}, pool = Runes.CATALOG.map(r => r.id), open = (r, kind, seed) => E12.openShop({...r, rng: seed}, pool, kind);
  assert.deepEqual(Object.keys(E12.CHARTERS).sort(), ['etal', 'flair', 'rabais', 'relance']);
  assert.equal(open(base, 'combat', 5).shop.charter, null, 'pas de Charte après un combat normal');
  for (const kind of ['elite', 'guardian']) { const s = open(base, kind, 7).shop; assert.ok(E12.CHARTERS[s.charter.id] && s.charter.price === E12.CHARTERS[s.charter.id].cost && !s.charter.sold, kind); }
  /* on ne revoit jamais une Charte déjà possédée ; quand on les a toutes, l'étal n'en propose plus */
  for (let k = 0; k < 60; k++) assert.notEqual(open({...base, charters: ['etal', 'flair']}, 'elite', 100 + k * 31).shop.charter.id === 'etal' || open({...base, charters: ['etal', 'flair']}, 'elite', 100 + k * 31).shop.charter.id === 'flair', true);
  assert.equal(open({...base, charters: Object.keys(E12.CHARTERS)}, 'guardian', 3).shop.charter, null);
  /* achat : une seule fois, l'Or part, la Charte est rangée dans la run */
  const o = open(base, 'elite', 7), bought = E12.shopBuyCharter(o.run, o.shop);
  assert.deepEqual([bought.run.charters, bought.run.gold, bought.shop.charter.sold, bought.shop.spent], [[o.shop.charter.id], 500 - o.shop.charter.price, true, o.shop.charter.price]);
  assert.equal(E12.shopBuyCharter(bought.run, bought.shop).error, 'sold'); assert.equal(E12.shopBuyCharter({...o.run, gold: 3}, o.shop).error, 'gold');
  /* Étal : 1 Rune de plus, relances comprises */
  const plain = open(base, 'combat', 11).shop, wide = open({...base, charters: ['etal']}, 'combat', 11).shop;
  assert.equal(wide.items.length, plain.items.length + 1); assert.equal(E12.shopReroll({...base, charters: ['etal'], rng: 4}, wide, pool).shop.items.length, plain.items.length + 1);
  /* Rabais : −20 % sur tout */
  const cheap = open({...base, charters: ['rabais']}, 'guardian', 11).shop, full = open(base, 'guardian', 11).shop;
  assert.deepEqual(cheap.items.map(i => i.id), full.items.map(i => i.id)); full.items.forEach((it, k) => assert.equal(cheap.items[k].price, Math.round(Math.round(it.price / 1) * .8) === cheap.items[k].price ? cheap.items[k].price : Math.round(E12.runeCost({id: it.id, ed: it.ed}) * .8)));
  assert.equal(cheap.booster.price, Math.round(E12.SHOP.booster * .8)); assert.equal(cheap.potions[0].price, Math.round(E12.potionCost(cheap.potions[0].id) * .8));
  /* Relance : moitié prix, dès l'achat dans la Boutique en cours */
  const rr = open({...base, charters: ['relance']}, 'combat', 11).shop; assert.equal(E12.rerollCost({...rr, free: 0}), Math.round(E12.SHOP.reroll * .5));
  const now = E12.shopBuyCharter(base, {...plain, charter: {id: 'relance', price: 45, sold: false}}); assert.equal(E12.rerollCost({...now.shop, free: 0}), Math.round(E12.SHOP.reroll * .5));
  /* Flair : nettement plus de Runes rares et épiques */
  const share = charters => { let fine = 0, all = 0; for (let k = 0; k < 500; k++) for (const it of open({...base, charters}, 'guardian', 900 + k * 7919).shop.items) { all++; if (Runes.get(it.id).rarity !== 'common') fine++; } return fine / all; };
  const a = share([]), b = share(['flair']); assert.ok(b > a + .08, `rares et épiques : ${a.toFixed(2)} sans Flair, ${b.toFixed(2)} avec (v12.15.1 : plus de Rares sans Flair)`);
});

test('v12.9 Arcanes : 2 emplacements, on les range ou on les utilise tout de suite, et ils visent une face', () => {
  const base = {...run(), gold: 200}, pool = Runes.starters();
  assert.deepEqual(Object.keys(E12.ARCANA).sort(), ['cachet', 'etoile', 'forge', 'fortune', 'mue', 'reflet']);
  assert.deepEqual([E12.openShop({...base, rng: 3}, pool, 'combat').shop.arcana.length, E12.openShop({...base, rng: 3}, pool, 'elite').shop.arcana.length, E12.openShop({...base, rng: 3}, pool, 'guardian').shop.arcana.length], [1, 2, 2]);
  const two = E12.openShop({...base, rng: 3}, pool, 'guardian').shop.arcana; assert.notEqual(two[0].id, two[1].id, 'pas deux fois le même Arcane dans un étal');
  const shopWith = id => ({arcana: [{id, price: E12.ARCANA[id].cost, sold: false}], rerolls: 0, spent: 0}), face = {die: 3, side: 2};
  /* acheter sans utiliser : l'Arcane est rangé ; au 3e, plus de place */
  const k1 = E12.shopBuyArcana(base, shopWith('fortune'), 0);
  assert.deepEqual([k1.run.arcana, k1.run.gold, k1.shop.arcana[0].sold, k1.kept], [['fortune', null], 200 - 12, true, true]);
  const k2 = E12.shopBuyArcana(k1.run, shopWith('etoile'), 0); assert.deepEqual(k2.run.arcana, ['fortune', 'etoile']);
  assert.equal(E12.shopBuyArcana(k2.run, shopWith('mue'), 0).error, 'full'); assert.equal(E12.ARCANA_SLOTS, 2);
  /* l'utiliser plus tard, depuis son emplacement */
  const used = E12.useArcana(k2.run, {slot: 0}); assert.deepEqual([used.run.arcana, used.run.gold, used.what.gold, used.id], [[null, 'etoile'], 200 - 12 - 18 + 25, 25, 'fortune']);
  assert.equal(E12.useArcana(used.run, {slot: 0}).error, 'empty');
  /* Fortune utilisée tout de suite : double l'Or restant, +25 au plus */
  const f1 = E12.shopBuyArcana({...base, gold: 30}, shopWith('fortune'), 0, {use: true}); assert.deepEqual([f1.run.gold, f1.what.gold, (f1.run.arcana || []).filter(Boolean).length], [(30 - 12) * 2, 18, 0]);
  assert.equal(E12.shopBuyArcana({...base, gold: 5}, shopWith('fortune'), 0, {use: true}).error, 'gold');
  /* Étoile : +1 niveau à une combinaison */
  const s1 = E12.shopBuyArcana(base, shopWith('etoile'), 0, {use: true}); assert.equal(E12.Dice.levelOf(s1.run.combos, s1.what.combo), E12.Dice.levelOf(base.combos, s1.what.combo) + 1);
  /* Forge : un Matériau sur LA face choisie, jamais celui qu'elle avait ; les 29 autres faces ne bougent pas */
  assert.equal(E12.shopBuyArcana(base, shopWith('forge'), 0, {use: true}).error, 'slot', 'il faut choisir une face');
  assert.equal(E12.shopBuyArcana(base, shopWith('forge'), 0, {use: true, target: {die: 9, side: 0}}).error, 'slot');
  for (let k = 0; k < 30; k++) { const g = E12.shopBuyArcana({...base, rng: k * 13 + 1, fmats: E12.setFaceMat(base, 3, 2, 'acier').fmats}, shopWith('forge'), 0, {use: true, target: face});
    assert.ok(E12.Dice.MATS[g.what.mat] && g.what.mat !== 'acier' && g.run.fmats[3][2] === g.what.mat && g.run.fmats.flat().filter(Boolean).length === 1); }
  /* Mue : la face choisie devient une face spéciale ; le dé garde 6 faces */
  const m = E12.shopBuyArcana(base, shopWith('mue'), 0, {use: true, target: face}), before = E12.Dice.forDeck(base.deck)[3];
  assert.ok(E12.Dice.SPECIAL.includes(m.what.face) && m.what.from === before[2] && m.run.dice[3][2] === m.what.face && m.run.dice[3].length === 6);
  assert.equal(m.run.dice[3].filter((f, k) => f !== before[k]).length, 1, 'une seule face change'); assert.deepEqual(m.run.dice[0], E12.Dice.forDeck(base.deck)[0], 'les autres dés ne bougent pas');
  /* Cachet : un Sceau au hasard sur la face choisie */
  const c1 = E12.shopBuyArcana(base, shopWith('cachet'), 0, {use: true, target: face}); assert.ok(E12.Dice.SEALS[c1.what.seal] && c1.run.fseals[3][2] === c1.what.seal && c1.run.fseals.flat().filter(Boolean).length === 1);
  /* même Seed, même tirage */
  assert.deepEqual(E12.shopBuyArcana({...base, rng: 77}, shopWith('mue'), 0, {use: true, target: face}).what, E12.shopBuyArcana({...base, rng: 77}, shopWith('mue'), 0, {use: true, target: face}).what);
  /* copies Négatives : elles ne prennent pas de place et s'utilisent pareil */
  const neg = E12.takeArcana(k2.run, 'fortune', true); assert.deepEqual([neg.arcana, neg.arcanaNeg], [['fortune', 'etoile'], ['fortune']]);
  const un = E12.useArcana(neg, {neg: 0}); assert.deepEqual([un.run.arcanaNeg, un.run.arcana, un.what.gold], [[], ['fortune', 'etoile'], 25]);
});

test('v12.8 Emballement : chaque coup d’un même lancer frappe plus fort que le précédent, et repart de zéro au lancer suivant', () => {
  assert.equal(T.chain, .12);
  const ev = play(fight({}, 'golem', ['epee', 'epee', 'epee', 'or', 'poison']), 'volley').events, h = hits(ev), base = 20 * T.sword * ev.find(e => e.t === 'volley').mult;
  assert.deepEqual(h.map(x => x.dmg), [Math.round(base), Math.round(base * 1.12), Math.round(base * 1.12 * 1.12)]);
  assert.deepEqual(h.map(x => x.steps.filter(s => s.id === 'chain').map(s => +s.value.toFixed(4))), [[], [1.12], [1.2544]]);
  /* une cascade de 9 coups : le dernier vaut 2,5 fois le premier */
  const long = hits(play(fight({runes: bar({id: 'resonance', plus: true})}, 'golem', ['epee', 'epee', 'epee', 'or', 'poison']), 'volley').events);
  assert.equal(long.length, 9); { const x = long[8].steps.find(s => s.id === 'chain').value; assert.ok(x > 2.3 && x < 2.6, 'le 9e coup : ×' + x); }
  /* nouveau lancer : le compteur repart */
  const c1 = play(fight({}, 'golem', ['epee', 'epee', 'or', 'or', 'poison']), 'volley').state; c1.hand = ['epee', 'bouclier', 'or', 'or', 'poison'].map(f => ({f, lock: false}));
  if (!c1.over) assert.equal(hits(E12.act(c1, {type: 'volley'}).events).filter(x => !x.overkill)[0].steps.filter(s => s.id === 'chain').length, 0);
});

/* ---------- v12.9 : Matériaux et Sceaux par face, Runes Légendaires ---------- */
/* un combat où chaque dé montre la face voulue : sides[k] = numéro de la face du dé k */
const faceFight = (over, sides, enemy = 'golem') => { const c = fight(over, enemy); c.hand = sides.map((s, k) => ({f: c.dice[k][s], s, lock: false})); return c; };
test('v12.9 Matériaux par face : seule la face qui sort compte, et le reste du dé n’est pas touché', () => {
  /* aventurier : faces 0 et 1 = Épée, 2 et 3 = Bouclier, 4 = Surcharge, 5 = Or */
  let r = run(); r = E12.setFaceMat(r, 0, 0, 'verre'); r = E12.setFaceMat(r, 1, 2, 'acier'); r = E12.setFaceMat(r, 2, 5, 'lourd');
  assert.deepEqual([r.fmats[0][0], r.fmats[1][2], r.fmats[2][5], r.fmats.flat().filter(Boolean).length], ['verre', 'acier', 'lourd', 3]);
  assert.equal(E12.setFaceMat(r, 0, 0, 'verre'), null, 'déjà posé'); assert.equal(E12.setFaceMat(r, 7, 0, 'verre'), null); assert.equal(E12.setFaceMat(r, 0, 0, 'plomb'), null);
  /* Verre sur l'Épée du dé 1 : ×2 quand cette face sort, ×1 quand c'est l'autre Épée du même dé */
  const on = hits(play(faceFight(r, [0, 5, 4, 5, 5]), 'volley').events)[0].dmg, off = hits(play(faceFight(r, [1, 5, 4, 5, 5]), 'volley').events)[0].dmg;
  assert.ok(Math.abs(on - off * 2) <= 1, `Verre : ${on} contre ${off}`);
  /* Lourd : la face Or du dé 3 vaut +50 % et verrouille le dé quand elle sort ; une autre face du même dé reste libre */
  const heavy = faceFight(r, [1, 5, 5, 5, 5]); heavy.hand[2].lock = true;
  const hv = play(heavy, 'volley').events; assert.equal(hv.find(e => e.t === 'gold').amount, Math.round(T.gold * (1 + 1 + 1.5 + 1) * hv.find(e => e.t === 'volley').mult), 'Carré d’Or, dont une face Lourde à ×1,5');
  assert.equal(E12.act(faceFight(r, [1, 5, 5, 5, 5]), {type: 'lock', k: 2}).error, 'heavy'); assert.equal(E12.act(faceFight(r, [1, 5, 4, 5, 5]), {type: 'lock', k: 2}).error, undefined);
  /* Acier : +Bouclier seulement si le dé est verrouillé sur sa face d'Acier */
  const steel = faceFight(r, [5, 2, 5, 5, 5]); steel.hand[1].lock = true; assert.ok(play(steel, 'volley').events.some(e => e.t === 'steel'));
  const noSteel = faceFight(r, [5, 3, 5, 5, 5]); noSteel.hand[1].lock = true; assert.ok(!play(noSteel, 'volley').events.some(e => e.t === 'steel'));
  /* un lancer de dé tire un numéro de face, et la face Lourde tirée verrouille le dé d'office */
  const fresh = fight({...r, fmats: Array.from({length: 5}, () => Array(6).fill('lourd'))}); assert.ok(fresh.hand.every(h => h.lock && h.s >= 0 && h.s < 6 && fresh.dice[0][h.s] === h.f));
  /* Verre brisé : la face perd son Verre et garde sa face de base ; les autres faces et les autres dés ne bougent pas */
  let broke = null;
  for (let seed = 1; seed < 200 && !broke; seed++) { const c = faceFight({...r, rng: seed}, [0, 5, 4, 5, 5]); const out = play(c, 'volley'); if (out.events.some(e => e.t === 'shatter')) broke = out; }
  assert.ok(broke, 'le Verre finit par se briser');
  const sh = broke.events.find(e => e.t === 'shatter'); assert.deepEqual([sh.die, sh.side], [0, 0]);
  assert.deepEqual([broke.state.fmats[0][0], broke.state.fmats[1][2], broke.state.fmats[2][5], broke.state.dice[0][0]], [null, 'acier', 'lourd', 'epee']);
  const after = E12.finishCombat(r, {...broke.state, over: 'win'}); assert.deepEqual([after.fmats[0][0], after.fmats.flat().filter(Boolean).length, after.dice[0][0]], [null, 2, 'epee']);
  /* une run commencée avant la 12.9 garde ses dés entiers */
  const old = faceFight({mats: ['verre', null, null, null, null]}, [1, 5, 4, 5, 5]); assert.ok(Math.abs(hits(play(old, 'volley').events)[0].dmg - off * 2) <= 1);
});

test('v12.9 Trempe de Dé : 2 faces au choix, sur un ou deux dés', () => {
  const base = {...run(), gold: 100}, shop = {temper: {price: 36, offer: ['verre', 'acier', 'lourd'], sold: false}, rerolls: 0, spent: 0};
  assert.equal(E12.SHOP.temperFaces, 2);
  const two = E12.shopBuyTemper(base, shop, 0, [{die: 0, side: 0}, {die: 3, side: 4}]);
  assert.deepEqual([two.run.fmats[0][0], two.run.fmats[3][4], two.run.fmats.flat().filter(Boolean).length, two.run.gold, two.shop.temper.sold, (two.run.mats || []).filter(Boolean).length], ['verre', 'verre', 2, 64, true, 0]);
  assert.equal(E12.shopBuyTemper(base, shop, 0, [{die: 0, side: 0}]).run.fmats.flat().filter(Boolean).length, 1, 'une seule face, c’est permis');
  for (const bad of [[], [{die: 0, side: 0}, {die: 0, side: 0}], [{die: 0, side: 0}, {die: 0, side: 1}, {die: 0, side: 2}], [{die: 9, side: 0}]]) assert.equal(E12.shopBuyTemper(base, shop, 0, bad).error, 'slot');
  assert.equal(E12.shopBuyTemper({...base, gold: 5}, shop, 0, [{die: 0, side: 0}]).error, 'gold');
});

test('v12.9 Sceaux de face : Rouge rejoue, Or paie, Violet donne un Arcane', () => {
  let r = run();
  for (const id of ['rouge', 'or', 'violet']) assert.ok(E12.Dice.SEALS[id]);
  r = E12.setFaceSeal(r, 0, 0, 'rouge'); assert.equal(r.fseals[0][0], 'rouge'); assert.equal(E12.setFaceSeal(r, 0, 0, 'rouge'), null); assert.equal(E12.setFaceSeal(r, 0, 0, 'bleu'), null);
  /* Rouge sur une Épée : 2 coups au lieu de 1 ; sur l'autre Épée du dé, 1 seul */
  assert.equal(hits(play(faceFight(r, [0, 5, 4, 5, 2]), 'volley').events).length, 2); assert.equal(hits(play(faceFight(r, [1, 5, 4, 5, 2]), 'volley').events).length, 1);
  /* Rouge sur un Bouclier : 2 Parades ; sur un Or : compte double */
  const rb = E12.setFaceSeal(run(), 1, 2, 'rouge'); assert.equal(play(faceFight(rb, [5, 2, 4, 5, 5]), 'volley').events.filter(e => e.t === 'shield').length, 2);
  const ro = E12.setFaceSeal(run(), 1, 5, 'rouge'), plain = play(faceFight(run(), [0, 5, 4, 2, 2]), 'volley').events.find(e => e.t === 'gold').amount;
  assert.equal(play(faceFight(ro, [0, 5, 4, 2, 2]), 'volley').events.find(e => e.t === 'gold' && !e.seal).amount, plain * 2);
  /* Rouge et Verre sur la même face : les deux comptent */
  const both = E12.setFaceMat(r, 0, 0, 'verre'), bh = hits(play(faceFight(both, [0, 5, 4, 5, 2]), 'volley').events);
  assert.equal(bh.length, 2); assert.ok(Math.abs(bh[0].dmg - hits(play(faceFight(run(), [0, 5, 4, 5, 2]), 'volley').events)[0].dmg * 2) <= 1);
  /* Or : +4 Or quand la face est jouée */
  const g = E12.setFaceSeal(run(), 0, 0, 'or'), ge = play(faceFight(g, [0, 2, 4, 2, 2]), 'volley');
  assert.deepEqual(ge.events.filter(e => e.t === 'gold' && e.seal).map(e => e.amount), [4]); assert.equal(ge.state.goldEarned, 4);
  /* Violet : un Arcane la 1re fois qu'elle est jouée, pas la 2e ; rangé à la fin du combat s'il reste une place */
  const v = E12.setFaceSeal(run(), 0, 0, 'violet'), c1 = faceFight(v, [0, 2, 4, 2, 2]), o1 = play(c1, 'volley');
  assert.equal(o1.events.filter(e => e.t === 'arcane').length, 1); assert.ok(E12.ARCANA[o1.state.newArcana[0]]);
  if (!o1.state.over) { o1.state.hand = [0, 2, 4, 2, 2].map((s, k) => ({f: o1.state.dice[k][s], s, lock: false})); assert.equal(play(o1.state, 'volley').events.filter(e => e.t === 'arcane').length, 0, 'une fois par combat'); }
  const done = E12.finishCombat(v, {...o1.state, over: 'win'}); assert.deepEqual(done.arcana, [o1.state.newArcana[0], null]);
  assert.deepEqual(E12.finishCombat({...v, arcana: ['fortune', 'etoile']}, {...o1.state, over: 'win'}).arcana, ['fortune', 'etoile'], 'emplacements pleins : il est perdu');
  /* Violet relancé : l'Arcane tombe aussi */
  const c2 = faceFight(v, [0, 2, 4, 2, 2]); c2.rolls = 2; c2.hand.forEach((h, k) => { h.lock = k !== 0; });
  assert.equal(play(c2, 'reroll').events.filter(e => e.t === 'arcane').length, 1);
  /* Sceau vendu en Boutique */
  const shop = {fseal: {id: 'or', price: 30, sold: false}, rerolls: 0, spent: 0}, buy = E12.shopBuyFaceSeal({...run(), gold: 50}, shop, {die: 2, side: 3});
  assert.deepEqual([buy.run.fseals[2][3], buy.run.gold, buy.shop.fseal.sold], ['or', 20, true]); assert.equal(E12.shopBuyFaceSeal({...run(), gold: 50}, shop).error, 'slot');
  assert.ok(E12.openShop({...run(), rng: 9}, Runes.starters(), 'elite').shop.fseal && !E12.openShop({...run(), rng: 9}, Runes.starters(), 'combat').shop.fseal, 'vendu après une Élite ou un Gardien');
});

test('v12.9 Runes Légendaires : Souverain, Forgeron d’Âmes, Sablier Éternel, Architecte, Briseur de Sceaux', () => {
  /* Souverain de Forge : ×2 par face à Matériau jouée dans le lancer */
  let r = run({runes: bar('souverain')}); r = E12.setFaceMat(r, 0, 0, 'acier'); r = E12.setFaceMat(r, 1, 5, 'acier');
  const none = hits(play(faceFight(run({runes: bar('souverain')}), [0, 5, 4, 2, 2]), 'volley').events)[0].dmg;
  const near = (a, b) => Math.abs(a - b) <= 2;
  assert.ok(near(hits(play(faceFight(r, [0, 2, 4, 2, 2]), 'volley').events)[0].dmg, none * 2), '1 face à Matériau : ×2');
  assert.ok(near(hits(play(faceFight(r, [0, 5, 4, 2, 2]), 'volley').events)[0].dmg, none * 4), '2 faces à Matériau : ×4');
  assert.ok(near(hits(play(faceFight(r, [1, 2, 4, 2, 2]), 'volley').events)[0].dmg, none), 'aucune face à Matériau jouée : rien');
  assert.equal(Runes.evaluate(bar({id: 'souverain', plus: true}), {kind: 'damage', action: 'basic', base: 10, matFaces: 2}).total, 10 * 2.5 * 2.5);
  /* Forgeron d'Âmes : +0,5× par face brisée ou transformée, pour toute la run */
  assert.equal(Runes.evaluate(bar({id: 'ames', n: 3}), {kind: 'damage', action: 'basic', base: 10}).total, 25); assert.equal(Runes.evaluate(bar('ames'), {kind: 'damage', action: 'basic', base: 10}).total, 10);
  const smith = {...run({runes: bar('ames')}), gold: 200}, mue = E12.shopBuyArcana(smith, {arcana: [{id: 'mue', price: 20, sold: false}], rerolls: 0, spent: 0}, 0, {use: true, target: {die: 0, side: 0}});
  assert.equal(mue.run.runes[0].n, 1, 'une face transformée par la Mue');
  const boost = E12.shopBuyBooster(smith, {booster: {price: 32, faces: ['epee2', 'joker', 'lingot'], sold: false}, rerolls: 0, spent: 0}, 0, 1, 2); assert.equal(boost.run.runes[0].n, 1, 'une face transformée par le Booster');
  let glass = null; const gr = E12.setFaceMat(run({runes: bar('ames')}), 0, 0, 'verre');
  for (let seed = 1; seed < 200 && !glass; seed++) { const out = play(faceFight({...gr, rng: seed}, [0, 5, 4, 5, 5]), 'volley'); if (out.events.some(e => e.t === 'shatter')) glass = out; }
  assert.equal(glass.state.runes[0].n, 1, 'une face en Verre brisée'); assert.equal(E12.finishCombat(gr, {...glass.state, over: 'win'}).runes[0].n, 1, 'le compteur revient dans la run');
  /* Sablier Éternel : +1× toutes les 15 Relances, sans remise à zéro */
  assert.equal(Runes.evaluate(bar({id: 'sablier_eternel', n: 14}), {kind: 'damage', action: 'basic', base: 10}).total, 10);
  assert.equal(Runes.evaluate(bar({id: 'sablier_eternel', n: 25}), {kind: 'damage', action: 'basic', base: 10}).total, 20); assert.equal(Runes.evaluate(bar({id: 'sablier_eternel', n: 74}), {kind: 'damage', action: 'basic', base: 10}).total, 30, 'v12.15.1 : toutes les 25 Relances');
  assert.equal(Runes.evaluate(bar({id: 'sablier_eternel', plus: true, n: 20}), {kind: 'damage', action: 'basic', base: 10}).total, 20);
  const hg = fight({runes: bar({id: 'sablier_eternel', n: 13})}); hg.hand.forEach(h => { h.lock = false; });
  const rolled = play(hg, 'reroll'); assert.equal(rolled.state.runes[0].n, 14); assert.equal(E12.finishCombat(run({runes: bar({id: 'sablier_eternel', n: 13})}), {...rolled.state, over: 'win'}).runes[0].n, 14);
  /* L'Architecte : copie Négative d'un Arcane possédé en quittant la Boutique ; sinon une Potion dans une place libre */
  const arch = {...run({runes: bar('architecte')}), arcana: ['etoile', null]}, left = E12.leaveShop(arch, {spent: 0});
  assert.deepEqual([left.run.arcanaNeg, left.run.arcana, left.copies], [['etoile'], ['etoile', null], [{arcana: 'etoile'}]]);
  assert.equal(E12.leaveShop({...arch, runes: bar({id: 'architecte', plus: true})}, {spent: 0}).run.arcanaNeg.length, 2, 'version + : 2 copies');
  const pot = E12.leaveShop({...run({runes: bar('architecte')}), potions: ['soin', null, null]}, {spent: 0}); assert.deepEqual([pot.run.potions, pot.copies], [['soin', 'soin', null], [{potion: 'soin'}]]);
  assert.deepEqual(E12.leaveShop({...run({runes: bar('architecte')}), potions: [null, null, null]}, {spent: 0}).copies, [], 'rien à copier');
  assert.deepEqual(E12.leaveShop(run(), {spent: 0}).copies, []);
  /* Briseur de Sceaux : face à une Élite ou un Boss, plus de pouvoir spécial ni de sabotage, et +1 Relance */
  const knight = E12.startCombat(run({runes: bar('briseur')}), 'sentinelle_glace', 5), plainK = E12.startCombat(run(), 'sentinelle_glace', 5);
  assert.deepEqual([knight.sealBreak, knight.sabotage, knight.rolls, plainK.sealBreak, plainK.rolls], [true, false, E12.ROLLS + 1, false, E12.ROLLS]);
  assert.equal(E12.startCombat(run({runes: bar({id: 'briseur', plus: true})}), 'chevalier', 5).rolls, E12.ROLLS + 2);
  const mob = E12.startCombat(run({runes: bar('briseur')}), 'sentinelle', 2); assert.deepEqual([mob.sealBreak, mob.rolls], [false, E12.ROLLS], 'aucun effet contre un ennemi ordinaire');
  assert.equal(E12.startCombat(run({runes: bar('briseur')}), 'loup', 6, {guardian: true}).sealBreak, true, 'un Gardien compte');
  /* intentions : seuls dégâts, coups, Garde et coup chargé restent */
  for (const id of ['alchimiste', 'hydre', 'devoreur', 'medusa', 'givrefer', 'blizzard']) { const c = E12.startCombat(run({runes: bar('briseur')}), id, 8, {flat: true});
    for (let turn = 1; turn <= 6; turn++) { c.turn = turn; const i = E12.nextIntent ? E12.nextIntent(c) : c.enemy.intent; assert.deepEqual(Object.keys(i).filter(k => !['dmg', 'hits', 'guard', 'charge'].includes(k)), [], `${id} tour ${turn} : ${JSON.stringify(i)}`); } }
  /* rareté et accès */
  const legends = Runes.CATALOG.filter(x => x.rarity === 'legendary').map(x => x.id);
  let shopLegend = 0, stalls = 0; for (let k = 0; k < 3000; k++) { stalls++; if (E12.openShop({...run(), rng: 31 + k * 7919}, Runes.starters(), 'guardian').shop.items.some(i => legends.includes(i.id))) shopLegend++; }
  assert.ok(shopLegend / stalls > .004 && shopLegend / stalls < .03, `Légendaire en Boutique : ${shopLegend} étals sur ${stalls}`);
  let gl = 0, el = 0; for (let k = 0; k < 1500; k++) { if (E12.rollReward({...run(), rng: 77 + k * 104729}, 'guardian').reward.legend) gl++; if (E12.rollReward({...run(), rng: 77 + k * 104729}, 'elite').reward.legend) el++; }
  assert.ok(gl / 1500 > .14 && gl / 1500 < .27 && el / 1500 > .015 && el / 1500 < .07, `butin : Gardien ${gl}, Élite ${el} sur 1500`);
  for (let k = 0; k < 300; k++) assert.ok(E12.rollReward({...run(), rng: 5 + k * 7919}, 'combat', Runes.CATALOG.map(x => x.id)).reward.offer.every(id => !legends.includes(id)), 'jamais dans un butin ordinaire');
  assert.deepEqual(E12.legendPool(run({runes: bar('souverain', 'briseur')})).map(x => x.id), ['ames', 'sablier_eternel', 'architecte'], 'jamais une Légendaire déjà équipée');
});

test('v12.9 cube : chaque face du cube sait quelle face du dé elle montre', () => {
  const D = E12.Dice;
  for (const list of Object.values(D.DECK_FACES)) for (let front = 0; front < 6; front++) {
    const sides = D.cubeSides(list, front), ids = D.cubeLayout(list, list[front]);
    assert.equal(sides[0], front); assert.deepEqual(sides.slice().sort(), [0, 1, 2, 3, 4, 5], 'les 6 faces du dé, une fois chacune');
    assert.deepEqual(sides.map(s => list[s]), ids, 'même répartition que les icônes');
  }
  assert.deepEqual(D.grid([['verre', 'plomb'], null, 7], D.MATS)[0].slice(0, 2), ['verre', null]); assert.equal(D.grid(null, D.MATS).length, 5);
});

test('v12.10.5 : une vente ou une Épuration referme son trou, sans toucher aux cases vides choisies par le joueur', () => {
  assert.deepEqual(Runes.fit([null, {id: 'a'}, null, {id: 'b'}, null]).map(x => x && x.id), [null, 'a', null, 'b', null], 'la barre garde les emplacements choisis');
  assert.equal(Runes.fit(Array.from({length: 6}, (_, k) => ({id: 'r' + k}))), null);
  const ids = Runes.starters(), full = {...run(), gold: 500, runes: ids.slice(0, 5).map(id => ({id}))};
  assert.deepEqual(E12.shopSell(full, 1).run.runes.map(x => x && x.id), [ids[0], ids[2], ids[3], ids[4], null]);
  assert.deepEqual(E12.purge(full, 0).runes.map(x => x && x.id), [ids[1], ids[2], ids[3], ids[4], null]);
  const gap = {...run(), gold: 500, runes: [{id: ids[0]}, {id: ids[1]}, null, null, {id: ids[2]}]};
  assert.deepEqual(E12.shopSell(gap, 0).run.runes.map(x => x && x.id), [ids[1], null, null, ids[2], null], 'seul le trou de la Rune vendue se referme');
});

/* ---------- v12.10 « Mode Infini » ---------- */
test('v12.10 Mode Infini : cycles de 3 étages, PV à croissance accélérée, coups à +12 % par cycle', () => {
  assert.deepEqual([12, 13, 15, 16, 18, 19, 30].map(f => M12.cycleOf(f)), [0, 1, 1, 2, 2, 3, 6]);
  assert.ok(Math.abs(M12.scale(13) / M12.scale(12) - 1.5) < 1e-9 && Math.abs(M12.scale(16) / M12.scale(15) - 1.8) < 1e-9 && Math.abs(M12.scale(19) / M12.scale(18) - 1.85) < 1e-9 && Math.abs(M12.scale(22) / M12.scale(21) - 1.9) < 1e-9, 'v12.10.2 : ×1,5 puis ×1,8, puis +0,05 par cycle');
  assert.ok(Math.abs(M12.scaleDmg(15) / M12.scaleDmg(12) - 1.12) < 1e-9 && Math.abs(M12.scaleDmg(18) / M12.scaleDmg(12) - 1.12 * 1.12) < 1e-9, '+12 % de dégâts par cycle');
  assert.ok(M12.scaleDmg(30) / M12.scaleDmg(12) < 2, 'au cycle 6, les coups n’ont même pas doublé');
  /* centaines de milliers, millions, milliards, puis e12 et plus */
  const boss = f => E12.startCombat(run(), 'medusa', f).enemy.maxHp, hp = [15, 18, 21, 24, 27, 30, 33, 36, 39, 42].map(boss);
  assert.ok(hp.every((x, k) => !k || x > hp[k - 1] * 5), 'chaque Boss de cycle est un mur plus haut : ' + hp.map(Runes.fmt).join(' '));
  assert.ok(hp[1] >= 1e5 && hp[2] >= 1e6 && hp[6] >= 1e9 && hp[9] >= 1e12, hp.map(Runes.fmt).join(' '));
  assert.match(Runes.fmt(hp[1]), /k$/); assert.match(Runes.fmt(hp[2]), /M$/); assert.match(Runes.fmt(hp[6]), /B$/); assert.match(Runes.fmt(hp[9]), /T$/); assert.match(Runes.fmt(boss(60)), /^\d(\.\d+)?e\d+$/);
  assert.ok(Number.isFinite(boss(120)) && boss(120) > 0, 'aucun dépassement, même très loin');
});
test('v12.10 Mode Infini : le Biome change à chaque cycle, le Boss du cycle est le sien, le Biome de départ est gardé', () => {
  let r = {...run(), biome: 'givre'}; const ids = Object.keys(E12.BIOMES), seen = [];
  for (let k = 0; k < 13; k++) { r = E12.endless(r); seen.push(r.biome); assert.equal(r.map.floors.length, 13 + k); }
  assert.equal(r.infinite, true); assert.equal(r.home, 'givre');
  const at = c => ids[(ids.indexOf('givre') + c) % ids.length];
  assert.deepEqual(seen, [1, 1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 4, 5].map(at), 'un Biome par cycle, en boucle');
  assert.equal(seen[9], 'givre', 'au 4e cycle, on est revenu au Biome de départ');
  for (const f of [15, 18, 21, 24]) { const n = r.map.floors[f - 1]; assert.equal(n.length, 1); assert.equal(n[0].type, 'boss'); const b = E12.BIOMES[at(M12.cycleOf(f))].boss; if (b) assert.equal(n[0].enemy, b); }
  assert.deepEqual(M12.validate(r.map), []);
  assert.ok(r.map.floors.slice(12).flat().every(n => !n.enemy || E12.ENEMIES[n.enemy]), 'tous les ennemis existent');
});
test('v12.10 Arcane du Reflet : copie une Rune au hasard ; barre pleine, la copie est Négative ; très rare en Boutique', () => {
  const base = {...run(), gold: 200}, shopWith = id => ({arcana: [{id, price: E12.ARCANA[id].cost, sold: false}], rerolls: 0, spent: 0});
  assert.equal(E12.ARCANA.reflet.rare, true);
  assert.equal(E12.shopBuyArcana({...base, runes: Runes.fit([])}, shopWith('reflet'), 0, {use: true}).error, 'empty', 'sans Rune, rien à copier');
  const one = E12.shopBuyArcana({...base, runes: Runes.fit([{id: 'echo', plus: true}])}, shopWith('reflet'), 0, {use: true});
  assert.deepEqual(one.run.runes.filter(Boolean), [{id: 'echo', plus: true}, {id: 'echo', plus: true}]); assert.deepEqual(one.what, {copy: 'echo', neg: false}); assert.equal(one.run.gold, 200 - E12.ARCANA.reflet.cost);
  const full = Runes.fit(['echo', 'tempo', 'surcharge', 'resonance', 'ardent'].map(id => ({id})));
  const neg = E12.useArcana({...base, runes: full, arcana: ['reflet', null]}, {slot: 0});
  assert.equal(neg.run.runes.filter(Boolean).length, 6, 'barre pleine : une 6e Rune, sur son propre emplacement'); assert.equal(neg.run.runes.filter(x => x && x.ed === 'neg').length, 1); assert.equal(neg.what.neg, true); assert.deepEqual(neg.run.arcana, [null, null]);
  let r = {...base, runes: full}; for (let k = 0; k < 5; k++) r = E12.useArcana({...r, arcana: ['reflet', null]}, {slot: 0}).run;
  assert.equal(r.runes.filter(Boolean).length, Runes.MAX_SLOTS); assert.equal(E12.useArcana({...r, arcana: ['reflet', null]}, {slot: 0}).error, 'full', 'jamais plus de 10 emplacements');
  /* rareté : jamais tiré par les Sceaux Violets, rare en Boutique, deux fois moins rare en Mode Infini */
  const count = (stall, extra) => { let n = 0; for (let k = 1; k <= 1500; k++) if (E12.openShop({...base, ...extra, rng: k * 7919}, Runes.starters(), stall).shop.arcana.some(a => a.id === 'reflet')) n++; return n / 1500; };
  const small = count('combat'), big = count('guardian'), deep = count('guardian', {infinite: true});
  assert.ok(small > .005 && small < .04 && big > .04 && big < .11 && deep > big * 1.5, `${small} ${big} ${deep}`);
});
test('v12.10 : le plus gros lancer de la run est gardé (total d’une barre lancée)', () => {
  const r0 = run(); assert.equal(r0.stats.maxLaunch || 0, 0);
  const done = E12.finishCombat(r0, {...E12.startCombat(r0, 'loup', 1), over: 'win', stats: {...E12.startCombat(r0, 'loup', 1).stats, maxHit: 40, maxLaunch: 130}});
  assert.equal(done.stats.maxLaunch, 130);
  const old = E12.finishCombat({...r0, stats: {...r0.stats, maxLaunch: undefined}}, {...E12.startCombat(r0, 'loup', 1), over: 'win'});
  assert.ok(Number.isFinite(old.stats.maxLaunch), 'une ancienne sauvegarde sans ce champ reste saine');
});

/* ---------- v12.10.2 : passe d'équilibrage ---------- */
test('v12.10.2 Titan : chaque Lancer de barre avec une Épée coûte 6 % des PV max par Titan, jamais le dernier PV', () => {
  const start = runes => { const c = E12.startCombat(run({runes}), 'golem', 1, {flat: true}); c.hand = ['epee', 'epee', 'or', 'or', 'or'].map(f => ({f, lock: false})); return c; };
  const one = E12.act(start(bar5('titan')), {type: 'volley'}), paid = one.events.filter(e => e.t === 'titan');
  assert.deepEqual(paid.map(e => e.cost), [Math.round(one.state.player.maxHp * Runes.TITAN_COST)], 'une seule fois par Lancer, quel que soit le nombre d’Épées');
  assert.equal(Runes.TITAN_COST, .06);
  const two = E12.act(start(bar5('miroir', 'titan')), {type: 'volley'});
  assert.equal(two.events.filter(e => e.t === 'titan').length, 2, 'un Titan copié se paie aussi');
  const none = start(bar5('titan')); none.hand = ['bouclier', 'or', 'or', 'or', 'or'].map(f => ({f, lock: false}));
  assert.equal(E12.act(none, {type: 'volley'}).events.filter(e => e.t === 'titan').length, 0, 'sans Épée, rien à payer');
  const low = start(bar5('titan')); low.player.hp = 3;
  const out = E12.act(low, {type: 'volley'});
  assert.deepEqual(out.events.filter(e => e.t === 'titan').map(e => e.cost), [2], 'il laisse toujours 1 PV');
});
test('v12.10.2 : les coups d’overkill comptent dans le plus gros Lancer', () => {
  const c = E12.startCombat(run({runes: bar5('titan')}), 'golem', 1, {flat: true}); c.enemy.hp = 1; c.hand = ['epee', 'epee', 'epee', 'epee', 'epee'].map(f => ({f, lock: false}));
  const out = E12.act(c, {type: 'volley'}), hits = out.events.filter(e => e.t === 'hit');
  assert.equal(out.state.over, 'win'); assert.ok(hits.some(h => h.overkill));
  assert.equal(out.state.stats.maxLaunch, hits.reduce((a, h) => a + h.dmg, 0), 'le Total affiché, overkill compris');
});

test('v12.10.5 : on pose une Rune où on veut, cases vides comprises ; sur une autre Rune, elle prend sa place', () => {
  const ids = l => l.map(x => x ? x.id : null);
  const bar = [{id: 'pacte'}, {id: 'echo'}, null, null, null];
  assert.deepEqual(ids(E12.moveRune(bar, 0, 4)), [null, 'echo', null, null, 'pacte'], 'dans la 5e case : elle y reste, rien d’autre ne bouge');
  assert.deepEqual(ids(E12.moveRune(bar, 1, 2)), ['pacte', null, 'echo', null, null]);
  assert.deepEqual(ids(E12.moveRune(bar, 1, 0)), ['echo', 'pacte', null, null, null], 'sur une autre Rune : échange de voisines');
  assert.deepEqual(ids(E12.moveRune([{id: 'a'}, {id: 'b'}, {id: 'c'}, null, null], 0, 2)), ['b', 'c', 'a', null, null], 'les Runes entre les deux se décalent');
  assert.deepEqual(ids(E12.moveRune(bar, 3, 0)), ['pacte', 'echo', null, null, null], 'une case vide ne se déplace pas');
  assert.equal(bar[0].id, 'pacte', 'la barre d’origine n’est pas modifiée');
  /* toutes les combinaisons : aucune Rune perdue ni dupliquée, la Rune déplacée est bien à l'emplacement visé ; pareil en combat */
  for (let n = 1; n <= 5; n++) { const list = Runes.fit(['echo', 'tempo', 'surcharge', 'pacte', 'critique'].slice(0, n).map(id => ({id})));
    for (let from = 0; from < n; from++) for (let to = 0; to < 5; to++) {
      const out = E12.moveRune(list, from, to); assert.ok(out.length === 5 && ids(out).filter(Boolean).sort().join() === ids(list).filter(Boolean).sort().join() && out[to].id === list[from].id, `${n} Runes, ${from} vers ${to}`);
      const c = E12.startCombat(run({runes: list}), 'golem', 1, {flat: true}), order = [0, 1, 2, 3, 4]; if (!list[to]) { order[to] = from; order[from] = to; } else order.splice(to, 0, order.splice(from, 1)[0]);
      const done = E12.act(c, {type: 'reorder', order}); assert.deepEqual(ids(done.state.runes), ids(out), `en combat : ${n} Runes, ${from} vers ${to}`);
    } }
});

/* ---------- v12.11 : Malédictions de Boss, nouveaux monstres, Affixes d'Élites ---------- */
const hand11 = (c, faces) => { c.hand = faces.map(f => ({f, lock: false})); return c; };
const cursed = (curse, over = {}, enemy = 'golem') => { const c = E12.startCombat(run(over), enemy, 1, {flat: true, curse}); c.weaponReadyTurn = 99; return c; };
test('v12.11 Malédictions : 12 au total, posées sur la carte selon le Palier et en Mode Infini', () => {
  assert.equal(Object.keys(E12.CURSES).length, 12);
  for (const d of Object.values(E12.CURSES)) assert.ok(d.name[0] && d.name[1] && d.desc[0].length > 15 && d.desc[1].length > 15);
  const seen = new Set();
  for (let seed = 1; seed <= 200; seed++) for (const tier of [1, 3, 4, 10]) {
    const r = E12.newRun({seed, player: run().player, tier, biome: ['catacombes', 'givre', 'forge', 'neant'][seed % 4]}), boss = r.map.floors[11][0], guard = r.map.floors[5][0];
    assert.ok(E12.CURSES[boss.curse], 'le Boss de l’étage 12 est maudit dès le Palier 1'); seen.add(boss.curse);
    assert.equal(!!guard.curse, tier >= 4, 'le Gardien l’est à partir du Palier 4');
    const elites = r.map.floors.flat().filter(n => n.type === 'elite');
    assert.ok(elites.every(n => tier >= 5 ? E12.AFFIXES[n.affix] : !n.affix), 'Affixes d’Élites à partir du Palier 5');
    assert.ok(r.map.floors.flat().every(n => n.type === 'boss' || n.type === 'guardian' ? true : !n.curse));
    assert.deepEqual(E12.newRun({seed, player: run().player, tier, biome: ['catacombes', 'givre', 'forge', 'neant'][seed % 4]}).map, r.map, 'reproductible');
  }
  assert.equal(seen.size, 12, 'les 12 Malédictions sortent');
  /* Mode Infini : chaque Boss de cycle est maudit, chaque Élite porte un Affixe, même au Palier 1 */
  let r = E12.newRun({seed: 5, player: run().player}); const aff = new Set();
  for (let k = 0; k < 30; k++) { r = E12.endless(r); for (const n of r.map.floors[r.map.floors.length - 1]) { if (n.type === 'boss') assert.ok(E12.CURSES[n.curse]); if (n.type === 'elite') { assert.ok(E12.AFFIXES[n.affix]); aff.add(n.affix); } } }
  assert.ok(aff.size >= 4);
  /* le combat lit la Malédiction sur le nœud */
  const r0 = E12.newRun({seed: 9, player: run().player}), top = r0.map.floors[11][0];
  assert.equal(E12.startCombat({...r0, nodeId: top.id, floor: 12}, top.enemy, 12).curse, top.curse);
  assert.equal(E12.startCombat({...r0, nodeId: top.id, floor: 12}, 'loup', 3).curse, null, 'un autre combat n’en hérite pas');
});
test('v12.11 Malédictions : Cécité, Silence Runique, Miroir Brisé éteignent des Runes ; Briseur de Sceaux annule tout', () => {
  const blind = cursed('cecite', {runes: bar5('echo', 'tempo', 'titan')});
  assert.equal(blind.runes.filter(r => r && r.off).length, 1, 'une Rune éteinte dès le tour 1');
  const first = blind.runes.findIndex(r => r && r.off), next = E12.act(hand11(blind, ['or', 'or', 'or', 'or', 'or']), {type: 'volley'}).state;
  assert.equal(next.turn, 2); assert.equal(next.runes.filter(r => r && r.off).length, 1, 'une seule à chaque tour'); assert.ok(first >= 0);
  const mute = cursed('silence', {runes: bar5('echo', 'tempo', 'titan', 'surcharge')});
  assert.deepEqual(mute.runes.filter(Boolean).map(r => !!r.off), [true, false, false, true], 'les Communes (Écho, Surcharge) sont éteintes, pas les autres');
  assert.deepEqual(Runes.effective(mute.runes, mute.runes.map((r, k) => r && r.off ? k : -1).filter(k => k >= 0)).map(r => r.id), ['tempo', 'titan']);
  const hitOf = c => E12.act(hand11(c, ['epee', 'or', 'or', 'or', 'or']), {type: 'volley'}).events.find(e => e.t === 'hit').dmg;
  const base = () => { const c = cursed(null, {runes: bar5('miroir', 'titan')}); c.player.critChance = 0; c.firstHitDone = true; return c; };
  const broken = () => { const c = cursed('miroir', {runes: bar5('miroir', 'titan')}); c.player.critChance = 0; c.firstHitDone = true; return c; };
  assert.equal(hitOf(base()), hitOf(broken()) * 2, 'Miroir Brisé : le Miroir ne copie plus le Titan');
  const free = E12.startCombat(run({runes: bar5('briseur', 'echo')}), 'chevalier', 1, {flat: true, curse: 'silence', affix: 'blinde'});
  assert.deepEqual([free.sealBreak, free.curse, free.affix, free.runes.filter(r => r && r.off).length], [true, null, null, 0], 'Briseur de Sceaux : ni Malédiction ni Affixe');
});
test('v12.11 Malédictions : Sablier Fêlé, Poids Mort, Faim d’Acier, Chaos de Barre', () => {
  assert.equal(cursed('sablier').rolls, E12.ROLLS - 1); assert.equal(cursed('sablier', {relics: ['coeurtitan']}).rolls, 0, '12.79.0 : peut tomber à 0, il reste la Relance forcée');
  { const c0 = cursed('sablier', {relics: ['coeurtitan']}); assert.equal(Engine.available(c0).reroll, false); assert.equal(Engine.available(c0).force, true, 'la Relance forcée reste possible'); }
  assert.equal(cursed(null).rolls, E12.ROLLS);
  const heavy = cursed('poids'); hand11(heavy, ['or', 'or', 'or', 'or', 'or']);
  assert.equal(E12.act(heavy, {type: 'lock', k: 0}).error, 'frozen');
  for (let k = 0; k < 6; k++) { const out = E12.act(cursed('poids'), {type: 'reroll'}); assert.equal(out.state.hand[0].f, cursed('poids').hand[0].f, 'le dé de gauche garde son premier jet'); }
  const hungry = cursed('faim'); hand11(hungry, ['bouclier', 'bouclier', 'bouclier', 'bouclier', 'bouclier']);
  const fed = E12.act(hungry, {type: 'volley'}), plain = E12.act(hand11(cursed(null), ['bouclier', 'bouclier', 'bouclier', 'bouclier', 'bouclier']), {type: 'volley'});
  const gone = fed.events.find(e => e.t === 'curse' && e.id === 'faim');
  const kept = e => e.events.filter(x => x.t === 'hurt' && x.source === 'attack').reduce((a, x) => a + x.absorbed, 0), raised = fed.events.filter(e => e.t === 'shield' || e.t === 'parry').length;
  assert.ok(gone && gone.amount > 0 && raised >= 0 && kept(fed) <= kept(plain), 'elle ronge 30 % du Bouclier juste avant le coup');
  { const c = cursed('faim'); c.player.shield = 100; const out = E12.act(hand11(c, ['or', 'or', 'or', 'or', 'or']), {type: 'volley'}); assert.equal(out.events.find(e => e.t === 'curse' && e.id === 'faim').amount, 30); }
  let moved = 0; for (let seed = 1; seed <= 12; seed++) { const c = E12.startCombat({...run({runes: bar5('echo', 'tempo', 'titan', 'surcharge')}), rng: seed * 977}, 'golem', 1, {flat: true, curse: 'chaos'});
    assert.equal(c.locked, true); assert.deepEqual(c.runes.filter(Boolean).map(r => r.id).sort(), ['echo', 'surcharge', 'tempo', 'titan']); if (c.runes.map(r => r && r.id).join() !== 'echo,tempo,titan,surcharge,') moved++;
    assert.equal(E12.act(c, {type: 'reorder', order: [1, 0, 2, 3, 4]}).error, 'locked'); }
  assert.ok(moved >= 11, 'la barre est mélangée');
});
test('v12.11 Malédictions : Loi du Fer, Carapace Absolue, Taxe de Sang, Écho Sourd, Verre Fragile', () => {
  const one = curse => { const c = cursed(curse); c.player.critChance = 0; c.firstHitDone = true; return E12.act(hand11(c, ['epee', 'or', 'or', 'bouclier', 'bouclier']), {type: 'volley'}); };
  const dmg = out => out.events.find(e => e.t === 'hit').dmg;
  assert.equal(dmg(one('fer')), Math.round(dmg(one(null)) * .75), 'non critique : −25 %');
  { const c = cursed('fer'); c.player.critChance = 1; const n = cursed(null); n.player.critChance = 1;
    assert.equal(dmg(E12.act(hand11(c, ['epee', 'or', 'or', 'bouclier', 'bouclier']), {type: 'volley'})), dmg(E12.act(hand11(n, ['epee', 'or', 'or', 'bouclier', 'bouclier']), {type: 'volley'})), 'un critique n’est pas réduit'); }
  { const c = cursed('carapace', {runes: bar5('titan')}); c.enemy.hp = c.enemy.maxHp = 100; hand11(c, ['epee', 'epee', 'epee', 'epee', 'epee']);
    const out = E12.act(c, {type: 'volley'}); assert.equal(out.state.over, null); assert.equal(out.state.enemy.hp, 60, 'pas plus de 40 % de ses PV max dans le tour');
    const two = E12.act(hand11(out.state, ['epee', 'epee', 'epee', 'epee', 'epee']), {type: 'volley'}); assert.equal(two.state.enemy.hp, 20);
    assert.equal(E12.act(hand11(two.state, ['epee', 'epee', 'epee', 'epee', 'epee']), {type: 'volley'}).state.over, 'win', 'il tombe au 3e tour'); }
  { const out = E12.act(hand11(cursed('taxe'), ['or', 'or', 'epee', 'bouclier', 'bouclier']), {type: 'volley'}), tax = out.events.find(e => e.t === 'curse' && e.id === 'taxe');
    assert.equal(out.events.filter(e => e.t === 'gold').length, 0, 'les faces Or ne rapportent rien'); assert.equal(tax.cost, Math.round(out.state.player.maxHp * .05) * 2);
    const low = cursed('taxe'); low.player.hp = 2; assert.ok(E12.act(hand11(low, ['or', 'or', 'or', 'or', 'or']), {type: 'volley'}).events.find(e => e.t === 'curse').cost <= 1, 'jamais le dernier PV'); }
  { const seals = [0, 1, 2, 3, 4].map(() => ['or', 'or', 'or', 'or', 'or', 'or']), mk = curse => { const c = cursed(curse, {fseals: seals}); c.hand = c.hand.map(h => ({...h, f: 'bouclier'})); return E12.act(c, {type: 'volley'}).events.filter(e => e.t === 'gold' && e.seal).length; };
    assert.equal(mk(null), 5); assert.equal(mk('echo'), 0, 'les Sceaux de face ne font rien'); }
  { const glass = [0, 1, 2, 3, 4].map(() => ['verre', 'verre', 'verre', 'verre', 'verre', 'verre']); let a = 0, b = 0;
    for (let seed = 1; seed <= 60; seed++) for (const [curse, add] of [[null, n => a += n], ['verre', n => b += n]]) { const c = E12.startCombat({...run({fmats: glass}), rng: seed * 131}, 'golem', 1, {flat: true, curse}); c.enemy.hp = c.enemy.maxHp = 1e9; c.hand = c.hand.map(h => ({...h, f: 'epee'})); add(E12.act(c, {type: 'volley'}).events.filter(e => e.t === 'shatter').length); }
    assert.ok(b > a * 1.5 && a > 0, `Verre Fragile : ${b} bris contre ${a}`); }
});
test('v12.11 nouveaux monstres : Stalker, Reine du Givre, Pyromancien, Ignis, Éclat Mnémonique, Léviathan', () => {
  const flat = (enemy, over = {}) => { const c = E12.startCombat(run(over), enemy, 1, {flat: true}); c.weaponReadyTurn = 99; return c; };
  /* Stalker Boréal : gros coup au tour 1, Garde au tour 2 */
  assert.ok(E12.intentView(flat('stalker')).total >= 20 && !E12.intentView(flat('stalker')).guard);
  { const t2 = E12.act(hand11(flat('stalker'), ['or', 'or', 'or', 'or', 'or']), {type: 'volley'}).state; assert.ok(E12.intentView(t2).guard > 0 && !E12.intentView(t2).total); }
  /* Reine du Givre Éternel : 2 dés gelés aux tours pairs */
  { let c = flat('reine_givre'); assert.equal((c.pinned || []).length, 0); c.enemy.hp = c.enemy.maxHp = 1e9; c.player.hp = c.player.maxHp = 1e6;
    c = E12.act(hand11(c, ['or', 'or', 'or', 'or', 'or']), {type: 'volley'}).state; assert.equal(c.turn, 2);
    assert.equal(new Set(c.pinned).size, 2, 'deux dés différents'); const [a] = c.pinned; assert.equal(E12.act(c, {type: 'lock', k: a}).error, 'frozen');
    const before = c.pinned.map(k => c.hand[k].f), re = E12.act(c, {type: 'reroll'}).state; assert.deepEqual(c.pinned.map(k => re.hand[k].f), before, 'ils ne se relancent pas');
    c = E12.act(hand11(re, ['or', 'or', 'or', 'or', 'or']), {type: 'volley'}).state; assert.equal((c.pinned || []).length, 0, 'dégel au tour 3'); }
  /* Pyromancien : chaque Relance coûte 5 % des PV max, jamais le dernier PV */
  { const c = flat('pyromancien'), out = E12.act(c, {type: 'reroll'}); assert.equal(out.events.find(e => e.t === 'scorch').cost, Math.round(c.player.maxHp * .05)); assert.equal(out.state.player.hp, c.player.hp - Math.round(c.player.maxHp * .05));
    const low = flat('pyromancien'); low.player.hp = 1; assert.equal(E12.act(low, {type: 'reroll'}).state.player.hp, 1); assert.equal(E12.act(flat('golem'), {type: 'reroll'}).events.filter(e => e.t === 'scorch').length, 0); }
  /* Ignis : un critique par tour le renforce de 15 %, et la prochaine Surcharge lui fait +20 % */
  { const c = flat('ignis'); c.player.critChance = 1; c.enemy.hp = c.enemy.maxHp = 1e9; c.player.hp = c.player.maxHp = 1e6;
    const out = E12.act(hand11(c, ['epee', 'epee', 'epee', 'or', 'or']), {type: 'volley'}); assert.equal(out.events.filter(e => e.t === 'temper' && e.ignis).length, 1, 'une fois par tour, même avec 3 critiques');
    assert.ok(Math.abs(out.state.enemy.power - 1.15) < 1e-9 && out.state.enemy.molten === true);
    const plain = (() => { const p = flat('ignis'); p.player.critChance = 1; p.enemy.hp = p.enemy.maxHp = 1e9; p.player.hp = p.player.maxHp = 1e6; return E12.act(hand11(p, ['epee', 'surcharge', 'or', 'or', 'or']), {type: 'volley'}).events.find(e => e.t === 'hit').dmg; })();
    const boosted = E12.act(hand11(out.state, ['epee', 'surcharge', 'or', 'or', 'or']), {type: 'volley'}); assert.ok(boosted.events.some(e => e.t === 'molten'));
    assert.ok(Math.abs(boosted.events.find(e => e.t === 'hit').dmg / plain - 1.2) < .02, 'Surcharge +20 %'); assert.equal(boosted.state.enemy.molten, true, 'un nouveau critique rouvre la faille'); }
  /* Éclat Mnémonique : dès le tour 2, 8 % du dernier Lancer, 15 % des PV max au plus */
  { const c = flat('eclat'); c.enemy.hp = c.enemy.maxHp = 1e9; c.player.critChance = 0;
    const t1 = E12.act(hand11(c, ['epee', 'epee', 'or', 'or', 'or']), {type: 'volley'}); assert.equal(t1.events.filter(e => e.t === 'mnemo').length, 0, 'rien au tour 1');
    const t2 = E12.act(hand11(t1.state, ['epee', 'epee', 'or', 'or', 'or']), {type: 'volley'}), launch = t2.events.filter(e => e.t === 'hit').reduce((a, h) => a + h.dmg, 0);
    assert.equal(t2.events.find(e => e.t === 'mnemo').dmg, Math.max(1, Math.min(Math.round(launch * .08), Math.round(c.player.maxHp * .15))));
    const big = flat('eclat', {runes: bar5('titan', 'titan', 'titan')}); big.enemy.hp = big.enemy.maxHp = 1e12; big.player.hp = big.player.maxHp;
    const b1 = E12.act(hand11(big, ['epee', 'epee', 'epee', 'epee', 'epee']), {type: 'volley'}).state, b2 = E12.act(hand11(b1, ['epee', 'epee', 'epee', 'epee', 'epee']), {type: 'volley'});
    assert.ok(b2.events.find(e => e.t === 'mnemo').dmg <= Math.round(big.player.maxHp * .15), 'plafonné'); }
  /* Léviathan : au tour 3, les Épées protègent et les Boucliers frappent ; annoncé au tour 2 */
  { let c = flat('leviathan'); c.enemy.hp = c.enemy.maxHp = 1e9; c.player.hp = c.player.maxHp = 1e6; assert.deepEqual([c.inverted, c.invertSoon], [false, false]);
    c = E12.act(hand11(c, ['or', 'or', 'or', 'or', 'or']), {type: 'volley'}).state; assert.deepEqual([c.turn, c.inverted, c.invertSoon], [2, false, true]);
    c = E12.act(hand11(c, ['or', 'or', 'or', 'or', 'or']), {type: 'volley'}).state; assert.deepEqual([c.turn, c.inverted], [3, true]);
    const sw = E12.act(hand11(JSON.parse(JSON.stringify(c)), ['epee', 'epee', 'epee', 'or', 'or']), {type: 'volley'}), sh = E12.act(hand11(JSON.parse(JSON.stringify(c)), ['bouclier', 'bouclier', 'bouclier', 'or', 'or']), {type: 'volley'});
    assert.equal(sw.events.filter(e => e.t === 'hit' && e.action !== 'riposte').length, 0, 'les Épées ne frappent pas'); assert.equal(sh.events.filter(e => e.t === 'hit' && e.action !== 'riposte').length, 3, 'les Boucliers frappent');
    assert.equal(sh.state.inverted, false, 'un seul tour'); }
  /* Briseur de Sceaux éteint aussi ces pouvoirs */
  assert.equal(E12.act(E12.startCombat(run({runes: bar5('briseur')}), 'ignis', 1, {flat: true}), {type: 'reroll'}).events.filter(e => e.t === 'scorch').length, 0);
});
test('v12.11 Affixes d’Élites : Blindé, Vampirique, Épineux, Hâtif, Pilleur', () => {
  const elite = (affix, over = {}) => E12.startCombat(run(over), 'hydre', 1, {flat: true, affix});
  assert.equal(Object.keys(E12.AFFIXES).length, 5);
  assert.equal(elite('blinde').enemy.guard - elite(null).enemy.guard, Math.round(elite(null).enemy.maxHp * .25));
  /* Vampirique : soigné de 50 % de ce qui passe */
  { const c = elite('vampirique'); c.enemy.hp = Math.round(c.enemy.maxHp / 2); const out = E12.act(hand11(c, ['or', 'or', 'or', 'or', 'or']), {type: 'volley'});
    const lost = out.events.filter(e => e.t === 'hurt' && e.source === 'attack').reduce((a, h) => a + h.loss, 0), healed = out.events.filter(e => e.t === 'drain').reduce((a, h) => a + h.amount, 0);
    assert.ok(lost > 0 && Math.abs(healed - lost * .5) <= 1, `${healed} soignés pour ${lost} subis`); assert.equal(E12.act(hand11(elite(null), ['or', 'or', 'or', 'or', 'or']), {type: 'volley'}).events.filter(e => e.t === 'drain').length, 0); }
  /* Épineux : des dégâts renvoyés au-dessus de 50 % de PV seulement */
  { const c = elite('epineux'); c.enemy.hp = c.enemy.maxHp = 1e6; const out = E12.act(hand11(c, ['epee', 'epee', 'or', 'or', 'or']), {type: 'volley'});
    assert.equal(out.events.filter(e => e.t === 'hurt' && e.source === 'thorns').length, 2);
    const low = elite('epineux'); low.enemy.maxHp = 1e6; low.enemy.hp = 4e5; assert.equal(E12.act(hand11(low, ['epee', 'epee', 'or', 'or', 'or']), {type: 'volley'}).events.filter(e => e.t === 'hurt' && e.source === 'thorns').length, 0); }
  /* Hâtif : la Fureur arrive 1 tour plus tôt */
  { const at = affix => { let c = E12.startCombat(run(), 'hydre', 1, {affix, sabotage: false, duel: false}); c.enemy.hp = c.enemy.maxHp = 1e9; c.player.hp = c.player.maxHp = 1e7; const base = E12.intentView(c).total;
      for (let k = 0; k < 9; k++) { c = E12.act(hand11(c, ['or', 'or', 'or', 'or', 'or']), {type: 'volley'}).state; if (c.turn % 3 === 1 && E12.intentView(c).total > base) return c.turn; } return 99; };
    assert.ok(at('hatif') <= at(null), `Hâtif ${at('hatif')} contre ${at(null)}`); }
  /* Pilleur : 15 Or volés par tour où le coup passe, rendus à sa mort */
  { const c = elite('pilleur', {gold: 40}); c.enemy.hp = c.enemy.maxHp = 1e6; let s = E12.act(hand11(c, ['or', 'or', 'or', 'or', 'or']), {type: 'volley'});
    const g1 = s.events.filter(e => e.t === 'gold').reduce((a, e) => a + e.amount, 0); assert.equal(s.events.find(e => e.t === 'loot').amount, 15); assert.equal(s.state.stolen, 15); assert.equal(s.state.goldEarned, g1 - 15);
    const blocked = elite('pilleur', {gold: 40}); blocked.player.shield = 1e6; assert.equal(E12.act(hand11(blocked, ['or', 'or', 'or', 'or', 'or']), {type: 'volley'}).events.filter(e => e.t === 'loot').length, 0, 'un coup bloqué ne vole rien');
    const kill = s.state; kill.enemy.hp = 1; const end = E12.act(hand11(kill, ['epee', 'epee', 'epee', 'epee', 'epee']), {type: 'volley'});
    assert.equal(end.state.over, 'win'); assert.equal(end.state.stolen, 0); assert.ok(end.events.some(e => e.t === 'gold' && e.back && e.amount === 15), 'l’Or volé revient');
    const poor = elite('pilleur', {gold: 0}); assert.ok(E12.act(hand11(poor, ['epee', 'epee', 'epee', 'epee', 'epee']), {type: 'volley'}).state.goldEarned >= 0, 'jamais d’Or négatif'); }
});

test('v12.11 Paliers 8, 9, 10 : Runes Éternelles, Relance en moins contre le Boss final, double Malédiction', () => {
  const hero = run().player, at = (tier, seed = 5) => ({...E12.newRun({seed, player: hero, tier}), easy: 1});
  /* Palier 8 : environ 1 Rune de Boutique sur 4 est Éternelle, aucune avant */
  let et = 0, all = 0, low = 0;
  for (let k = 1; k <= 400; k++) { for (const it of E12.openShop({...at(8), rng: k * 7919, floor: k % 11}).shop.items) { all++; if (it.et) et++; } low += E12.openShop({...at(7), rng: k * 7919}).shop.items.filter(it => it.et).length; }
  assert.equal(low, 0); assert.ok(et / all > .18 && et / all < .32, `part de Runes Éternelles : ${(et / all).toFixed(3)}`);
  /* une Rune Éternelle achetée ne se vend pas, ne se remplace pas, ne s'épure pas, et garde son sceau après un combat */
  const base = {...at(8), gold: 900, runes: Runes.fit([{id: 'echo'}])}, shop = {items: [{id: 'tempo', price: 10, sold: false, et: true}, {id: 'titan', price: 10, sold: false}], rerolls: 0, spent: 0};
  const got = E12.shopBuy(base, shop, 0); assert.equal(got.run.runes[1].et, true);
  assert.equal(E12.shopSell(got.run, 1).error, 'eternal'); assert.equal(E12.shopBuy(got.run, got.shop, 1, 1).error, 'eternal'); assert.equal(E12.purge(got.run, 1), null);
  assert.ok(!E12.shopSell(got.run, 0).error, 'une Rune normale se vend toujours');
  const after = E12.finishCombat(got.run, {...E12.startCombat(got.run, 'loup', 1), over: 'win'}); assert.equal(after.runes[1].et, true);
  /* Palier 9 : 1 Relance de moins par tour contre le Boss de l'étage 12 seulement */
  const boss = tier => E12.startCombat(at(tier), 'medusa', 12, {curse: null}).rolls;
  assert.equal(boss(8) - boss(9), 1); assert.equal(E12.startCombat(at(9), 'chevalier', 8).rolls, E12.startCombat(at(8), 'chevalier', 8).rolls); assert.equal(E12.startCombat(at(9), 'medusa', 15, {curse: null}).rolls, boss(8), 'pas en Mode Infini');
  /* Palier 10 : 2 Malédictions différentes sur le Boss final, appliquées ensemble */
  for (let seed = 1; seed <= 40; seed++) { const top = at(10, seed).map.floors[11][0]; assert.ok(E12.CURSES[top.curse] && E12.CURSES[top.curse2] && top.curse !== top.curse2); assert.equal(at(9, seed).map.floors[11][0].curse2, undefined); }
  const two = E12.startCombat(run({runes: bar5('echo', 'tempo')}), 'medusa', 1, {flat: true, curse: 'sablier', curse2: 'silence'});
  assert.equal(two.rolls, E12.ROLLS - 1); assert.equal(two.runes[0].off, true); assert.equal(two.curse2, 'silence');
  /* la courbe reste progressive : chaque Palier a un texte, l'Or monte de 8 % par Palier */
  for (let t = 2; t <= 10; t++) assert.ok(E12.TIER_STEPS[t].text[0].length > 12 && Math.abs(E12.tierMods(t).gold - (1 + .07 * (t - 1))) < 1e-9, 'v12.15.2 : +7 % par Palier');
});

/* ---------- v12.12 : Runes délaissées revalorisées ---------- */
test('v12.12 Métronome : dès la Double Paire, +1 Relance et du Bouclier au tour suivant', () => {
  const go = faces => { const c = E12.startCombat(run({runes: bar5('metronome')}), 'golem', 1, {flat: true}); c.weaponReadyTurn = 99; c.enemy.hp = c.enemy.maxHp = 1e9; c.hand = faces.map(f => ({f, lock: false})); return E12.act(c, {type: 'volley'}); };
  const plain = E12.startCombat(run(), 'golem', 1, {flat: true}).rolls;
  const two = go(['epee', 'epee', 'bouclier', 'bouclier', 'or']);
  assert.ok(two.events.some(e => e.t === 'metronome'), 'une Double Paire suffit'); assert.equal(two.state.rolls, plain + 1); assert.ok(two.state.player.shield > 0, 'le Bouclier du tour suivant est là');
  assert.ok(go(['epee', 'epee', 'epee', 'or', 'bouclier']).events.some(e => e.t === 'metronome'), 'un Brelan aussi');
  const pair = go(['epee', 'epee', 'bouclier', 'or', 'surcharge']); assert.ok(!pair.events.some(e => e.t === 'metronome'), 'une simple Paire ne suffit pas'); assert.equal(pair.state.rolls, plain);
  assert.deepEqual([...['metronome', 'cascade', 'lame', 'vampire', 'faucheuse'].map(id => Runes.val({id})), Runes.CITADEL], [12, 2, 14, .1, .3, 36]);
});

/* ---------- v12.13 : 7 classes de départ, débouché d'Or du Mode Infini ---------- */
const mk13 = (deck, over = {}) => ({...E12.newRun({seed: 7, player: run().player, deck}), ...over});
test('v12.13 classes : 7 classes, 3 à débloquer aux Paliers 2, 3 et 4', () => {
  assert.deepEqual(Object.keys(E12.DECKS), ['aventurier', 'chasseur', 'alchimiste', 'marchand', 'forgeron', 'occultiste', 'parieur']);
  assert.deepEqual(['forgeron', 'occultiste', 'parieur'].map(d => E12.DECKS[d].unlock), [2, 3, 4]);
  assert.deepEqual([1, 2, 3, 4].map(best => Object.keys(E12.DECKS).filter(d => E12.deckOpen(d, best)).length), [4, 5, 6, 7]);
  assert.equal(E12.deckOpen('inconnue', 10), false);
  for (const id of Object.keys(E12.DECKS)) { assert.ok(Dice.valid(Dice.forDeck(id)), id + ' : des dés valides'); assert.ok(E12.DECKS[id].desc[0].length > 30 && E12.DECKS[id].desc[1].length > 30); }
});
test('v12.14 Aventurier : 2 Runes au choix dans le butin d’une Élite ou d’un Gardien et 1 choix de plus dans les Boosters, les autres classes n’ont qu’une Rune', () => {
  for (let k = 1; k <= 20; k++) for (const type of ['elite', 'guardian']) {
    const a = E12.rollReward({...mk13('aventurier'), rng: k * 31}, type, Runes.starters()).reward, m = E12.rollReward({...mk13('marchand'), rng: k * 31}, type, Runes.starters()).reward;
    assert.deepEqual([new Set(a.offer).size, a.rune, a.alt], [2, null, 0]);
    assert.ok(m.rune && !m.offer.length);
  }
  const boosters = deck => { for (let k = 1; k <= 40; k++) { const b = E12.openShop({...mk13(deck), rng: k * 97}, Runes.starters(), 'guardian').shop.booster; if (b) return b.faces.length; } return 0; };
  assert.deepEqual([boosters('aventurier'), boosters('chasseur')], [4, 3]);
});
test('v12.13 Chasseur : plus de malus de PV ; au 1er critique du combat, +1 Relance (au tour suivant, ou tout de suite s’il reste un Lancer)', () => {
  const r = mk13('chasseur'); assert.equal(r.player.maxHp, run().player.maxHp); assert.equal(r.runes[0].id, 'oeil');
  const start = (over = {}) => { const c = E12.startCombat({...r, ...over}, 'golem', 1, {flat: true}); c.weaponReadyTurn = 99; c.player.critChance = 1; c.enemy.hp = c.enemy.maxHp = 1e9; c.player.hp = c.player.maxHp = 1e6; c.hand = ['epee', 'epee', 'or', 'bouclier', 'bouclier'].map(f => ({f, lock: false})); return c; };
  const base = E12.startCombat(r, 'golem', 1, {flat: true}).rolls, t1 = E12.act(start(), {type: 'volley'});
  assert.equal(t1.events.filter(e => e.t === 'hunt').length, 1, 'une seule fois, même avec 2 critiques'); assert.equal(t1.events.find(e => e.t === 'hunt').now, false); assert.equal(t1.state.rolls, base + 1, '+1 Relance au tour suivant');
  const t2 = E12.act({...t1.state, hand: ['epee', 'epee', 'or', 'bouclier', 'bouclier'].map(f => ({f, lock: false}))}, {type: 'volley'});
  assert.equal(t2.events.filter(e => e.t === 'hunt').length, 0, 'une fois par combat'); assert.equal(t2.state.huntDone, true);
  const two = start({runes: Runes.fit([{id: 'cambrioleur'}])}), before = two.rolls, mid = E12.act(two, {type: 'volley'});
  assert.equal(mid.events.find(e => e.t === 'hunt').now, true); assert.equal(mid.state.turn, 1); assert.equal(mid.state.rolls, before + 1, 'avec un 2e Lancer ce tour-ci, la Relance arrive tout de suite');
  assert.equal(E12.act((() => { const c = start(); c.deck = 'aventurier'; return c; })(), {type: 'volley'}).events.filter(e => e.t === 'hunt').length, 0);
});
test('v12.13 Alchimiste : +10 % de dégâts par Potion bue pour toute la run, Poison ×2,5, plus de Lame crantée', () => {
  const r = mk13('alchimiste'); assert.deepEqual([r.runes.filter(Boolean).length, r.potions.filter(Boolean), r.brew], [0, ['soin', 'soin'], 0]);
  const hitOf = c => { c.weaponReadyTurn = 99; c.player.critChance = 0; c.firstHitDone = true; c.enemy.hp = c.enemy.maxHp = 1e9; c.hand = ['epee', 'or', 'or', 'bouclier', 'bouclier'].map(f => ({f, lock: false})); return E12.act(c, {type: 'volley'}).events.find(e => e.t === 'hit').dmg; };
  const c0 = E12.startCombat(r, 'golem', 1, {flat: true}), d0 = hitOf(JSON.parse(JSON.stringify(c0)));
  const drunk = E12.act(c0, {type: 'potion', slot: 0}); assert.equal(drunk.state.brew, 1); assert.equal(drunk.events.find(e => e.t === 'potion').brew, 1);
  const two = E12.act(drunk.state, {type: 'potion', slot: 1}).state; assert.equal(two.brew, 2);
  assert.ok(Math.abs(hitOf(JSON.parse(JSON.stringify(two))) / d0 - 1.2) < .03, '2 Potions : +20 %');
  const after = E12.finishCombat(r, {...two, over: 'win'}); assert.equal(after.brew, 2, 'le bonus suit la run');
  assert.equal(E12.startCombat(after, 'loup', 2, {flat: true}).brew, 2);
  const other = E12.startCombat(mk13('aventurier'), 'golem', 1, {flat: true}); assert.equal(E12.act(other, {type: 'potion', slot: 0}).state.brew, 0, 'réservé à l’Alchimiste');
  const poison = deck => { const c = E12.startCombat(mk13(deck), 'golem', 1, {flat: true}); c.enemy.hp = c.enemy.maxHp = 1e9; c.hand = ['poison', 'poison', 'or', 'bouclier', 'bouclier'].map(f => ({f, lock: false})); return E12.act(c, {type: 'volley'}).events.find(e => e.t === 'poisoned').amount; };
  assert.ok(Math.abs(poison('alchimiste') / poison('aventurier') - 2.5) < .12, `Poison ${poison('alchimiste')} contre ${poison('aventurier')}`);
});
test('v12.13 Marchand −10 % de PV ; Forgeron : 1er dé trempé et −30 % sur Trempes et Sceaux de face', () => {
  assert.equal(mk13('marchand').player.maxHp, Math.round(run().player.maxHp * .9)); assert.equal(mk13('marchand').gold, 50);
  const f = mk13('forgeron'); assert.equal(f.player.maxHp, Math.round(run().player.maxHp * .9)); assert.deepEqual(f.fmats[0], ['acier', 'acier', 'verre', 'verre', null, null]); assert.ok(f.fmats.slice(1).every(d => d.every(x => !x)));
  const c = E12.startCombat(f, 'golem', 1, {flat: true}); assert.deepEqual(c.fmats[0].slice(0, 4), ['acier', 'acier', 'verre', 'verre']);
  const prices = deck => { const out = {}; for (let k = 1; k <= 60 && !(out.t && out.s); k++) { const s = E12.openShop({...mk13(deck), rng: k * 53}, Runes.starters(), 'guardian').shop; if (s.temper) out.t = s.temper.price; if (s.fseal) out.s = s.fseal.price; } return out; };
  const a = prices('aventurier'), b = prices('forgeron');
  assert.deepEqual([b.t, b.s], [Math.round(a.t * .7), Math.round(a.s * .7)], 'Trempe et Sceau de face 30 % moins chers');
});
test('v12.13 Occultiste : 1 Arcane au départ, 3 emplacements, 1 Arcane de plus par étal, Négatives 2 fois plus fréquentes', () => {
  const o = mk13('occultiste'); assert.equal(E12.arcSlots(o), 3); assert.equal(E12.arcSlots(mk13('aventurier')), 2);
  assert.equal(E12.arcanaOf(o).filter(Boolean).length, 1); assert.ok(E12.ARCANA[o.arcana[0]] && !E12.ARCANA[o.arcana[0]].rare);
  let r = o; for (const id of ['forge', 'mue']) r = E12.takeArcana(r, id); assert.deepEqual(E12.arcanaOf(r).filter(Boolean).length, 3); assert.equal(E12.takeArcana(r, 'etoile'), null, 'pas de 4e');
  let two = E12.takeArcana(E12.takeArcana(mk13('aventurier'), 'forge'), 'mue'); assert.equal(E12.takeArcana(two, 'etoile'), null, 'les autres classes restent à 2');
  const count = (deck, stall) => E12.openShop({...mk13(deck), rng: 4242}, Runes.starters(), stall).shop.arcana.length;
  assert.deepEqual([count('aventurier', 'combat'), count('occultiste', 'combat'), count('aventurier', 'elite'), count('occultiste', 'elite')], [1, 2, 2, 3]);
  const negs = deck => { let n = 0, all = 0; for (let k = 1; k <= 3000; k++) for (const it of E12.openShop({...mk13(deck), rng: k * 7919}, Runes.starters(), 'elite').shop.items) { all++; if (it.ed === 'neg') n++; } return n / all; };
  const base = negs('aventurier'), more = negs('occultiste'); assert.ok(more > base * 1.5 && more < base * 2.6 && base > 0, `Négatives : ${more.toFixed(4)} contre ${base.toFixed(4)}`);
});
test('v12.13 Parieur : 6 emplacements de Runes dès le départ, 1 Relance de moins par tour', () => {
  const p = mk13('parieur'); assert.equal(p.runes.length, 6); assert.equal(p.gold, 110);
  /* v12.14.1 : Or de départ relevé pour le Parieur (75 avant) et le Chasseur (0 avant) ; les 5 autres classes ne changent pas */
  assert.deepEqual(['aventurier', 'chasseur', 'alchimiste', 'marchand', 'forgeron', 'occultiste', 'parieur'].map(d => mk13(d).gold), [0, 25, 0, 50, 0, 0, 110]);
  let r = p; for (const id of ['echo', 'tempo', 'titan', 'surcharge', 'lame', 'berserk']) { r = E12.addRune(r, id); assert.ok(r, id); } assert.equal(r.runes.filter(Boolean).length, 6); assert.equal(E12.addRune(r, 'oeil'), null);
  const c = E12.startCombat(r, 'golem', 1, {flat: true}); assert.equal(c.runes.length, 6); assert.equal(c.rolls, E12.ROLLS - 1);
  assert.equal(E12.finishCombat(r, {...c, over: 'win'}).runes.filter(Boolean).length, 6, 'la 6e Rune survit au combat');
  assert.equal(E12.shopSell({...r, gold: 0}, 0).run.runes.length, 6);
  assert.equal(E12.startCombat(mk13('aventurier'), 'golem', 1, {flat: true}).rolls, E12.ROLLS); assert.equal(mk13('aventurier').runes.length, 5);
});
test('v12.13 Mode Infini : Trempe, Sceau de face et Arcane toujours à l’étal, rachetables à prix ×1,5', () => {
  const inf = {...mk13('aventurier'), infinite: true, gold: 5000}, face = (d, s) => ({die: d, side: s});
  for (let k = 1; k <= 30; k++) { const s = E12.openShop({...inf, rng: k * 613}, Runes.starters(), 'combat').shop; assert.ok(s.temper && s.fseal && s.arcana.length >= 1, 'un petit étal a les trois en Mode Infini'); }
  let {run: r, shop} = E12.openShop({...inf, rng: 99}, Runes.starters(), 'combat'); const p0 = shop.temper.price, s0 = shop.fseal.price, a0 = shop.arcana[0].price;
  let out = E12.shopBuyTemper(r, shop, 0, [face(0, 0), face(0, 1)]); assert.ok(!out.error); assert.deepEqual([out.shop.temper.sold, out.shop.temper.price, out.shop.temper.again], [false, Math.round(p0 * 1.5), 1]);
  out = E12.shopBuyTemper(out.run, out.shop, 0, [face(1, 0), face(1, 1)]); assert.equal(out.shop.temper.price, Math.round(Math.round(p0 * 1.5) * 1.5)); assert.equal(out.run.gold, 5000 - p0 - Math.round(p0 * 1.5));
  const seal = E12.shopBuyFaceSeal(out.run, out.shop, face(2, 0)); assert.deepEqual([seal.shop.fseal.sold, seal.shop.fseal.price], [false, Math.round(s0 * 1.5)]); assert.notEqual(seal.shop.fseal.id, shop.fseal.id, 'un autre Sceau prend la place');
  const arc = E12.shopBuyArcana(seal.run, seal.shop, 0); assert.ok(arc.kept); assert.deepEqual([arc.shop.arcana[0].sold, arc.shop.arcana[0].price], [false, Math.round(a0 * 1.5)]); assert.ok(E12.ARCANA[arc.shop.arcana[0].id]);
  /* hors Mode Infini : un seul achat, comme avant */
  const norm = E12.openShop({...mk13('aventurier'), gold: 5000, rng: 99}, Runes.starters(), 'guardian'), once = E12.shopBuyTemper(norm.run, norm.shop, 0, [face(0, 0), face(0, 1)]);
  assert.equal(once.shop.temper.sold, true); assert.equal(E12.shopBuyTemper(once.run, once.shop, 0, [face(1, 0)]).error, 'sold');
  assert.equal(E12.shopBuyTemper({...r, gold: 0}, shop, 0, [face(0, 0)]).error, 'gold');
});

test('12.74.0 après les 3 premières runs : 1 Relance par tour, monstres plus solides et qui frappent plus fort', () => {
  const hero = run().player, mk = easy => Engine.startCombat({...Engine.newRun({seed: 7, player: hero}), ...(easy ? {} : {vet: 1})}, 'loup', 1);
  const soft = mk(true), hard = mk(false);
  assert.deepEqual([Engine.TUNE.vet, Engine.TUNE.vetDmg, Engine.TUNE.vetRoll], [{mob: 1.5, elite: 1.2, boss: 1.1}, {mob: 1.5, elite: 1, boss: 1}, 1]);
  assert.equal(soft.rolls - hard.rolls, 1, 'une Relance de moins');
  assert.ok(hard.rolls >= 1, 'jamais moins de 1 Relance à cause de cette règle');
  assert.ok(Math.abs(hard.enemy.maxHp / soft.enemy.maxHp - 1.5) < .01, 'PV du monstre ×1,5');
  assert.ok(Math.abs(Engine.intentView(hard).dmg / Engine.intentView(soft).dmg - 1.5) < .15, 'coups du monstre ×1,5 (aux arrondis près)');
  const el = easy => Engine.startCombat({...Engine.newRun({seed: 7, player: hero}), ...(easy ? {} : {vet: 1})}, 'chevalier', 5);
  assert.ok(Math.abs(el(false).enemy.maxHp / el(true).enemy.maxHp - 1.25) < .02, 'Élite de l’étage 5 : bonus ×1,25 de la courbe, soit PV ×1,25');
  /* 12.75.0 : la part du bonus monte vite aux étages 2 à 4, puis retombe (la courbe late prend le relais) */
  assert.deepEqual(Engine.TUNE.vetCurve, [1, 1.3, 1.8, 2, 1.25, .5]);
  const at = (f, v) => Engine.startCombat({...Engine.newRun({seed: 7, player: hero}), ...(v ? {vet: 1} : {})}, 'golem', f).enemy.maxHp;
  assert.ok(Math.abs(at(3, 1) / at(3, 0) - 1.9) < .02, 'monstre de l’étage 3 : PV ×1,9');
  assert.ok(Math.abs(at(9, 1) / at(9, 0) - 1.25) < .02, 'monstre de l’étage 9 : PV ×1,25');
  /* les combats « flat » (anciens tests, raid) ne changent pas */
  assert.equal(Engine.startCombat({...Engine.newRun({seed: 7, player: hero}), vet: 1}, 'loup', 1, {flat: true}).rolls, soft.rolls);
});


/* ---------- 12.78.0 : sac de dés ---------- */
test('12.78.0 sac de dés : une run neuve a 8 dés, on en pige 5 par tour, les dés joués vont à la défausse et la pioche vide se remélange', () => {
  assert.deepEqual([Dice.DICE, Dice.BAG, Dice.BAG_MIN, Dice.BAG_MAX], [5, 8, 5, 12]);
  const r = {...Engine.newRun({seed: 7, player: player()}), easy: 1};
  assert.deepEqual([r.dice.length, r.mats.length, Dice.valid(r.dice)], [8, 8, true]);
  let c = Engine.startCombat(r, 'golem', 1, {flat: true}); c.enemy.hp = c.enemy.maxHp = 1e6;
  assert.deepEqual([c.bag.length, c.pile.length, c.disc.length, c.slots.length], [8, 3, 0, 5], 'la 1re main est pigée dès le début du combat');
  const seen = [];
  for (let turn = 0; turn < 8; turn++) {
    assert.equal(c.hand.length, 5); assert.equal(c.dice.length, 5); assert.equal(c.slots.length, 5);
    assert.equal(new Set(c.slots).size, 5, 'jamais deux fois le même dé dans une main');
    assert.deepEqual(c.slots, [...c.slots].sort((a, b) => a - b), 'rangés dans l’ordre du sac');
    assert.equal(c.pile.length + c.disc.length + c.slots.length, 8, 'aucun dé perdu ni doublé');
    seen.push(c.slots.join(''));
    const out = Engine.act(c, {type: 'volley'}); assert.ok(out.events.some(e => e.t === 'draw'), 'la pige est annoncée'); c = out.state;
  }
  /* 8 dés, 5 par tour : au 2e tour il en reste 3, la défausse revient */
  const first = seen[0].split('').map(Number), second = seen[1].split('').map(Number), rest = [0, 1, 2, 3, 4, 5, 6, 7].filter(k => !first.includes(k));
  assert.ok(rest.every(k => second.includes(k)), 'les 3 dés pas encore vus sortent au 2e tour');
  assert.ok(new Set(seen).size > 2, 'les mains changent d’un tour à l’autre');
});

test('12.78.0 sac de dés : Matériaux et Sceaux suivent leur dé, et ce qui change en combat revient dans la run', () => {
  let r = {...Engine.newRun({seed: 7, player: player()}), easy: 1};
  r = Engine.setFaceMat(r, 6, 2, 'acier'); r = Engine.setFaceSeal(r, 7, 0, 'or');
  assert.equal(Engine.setFaceMat(r, 8, 0, 'acier'), null, 'pas de 9e dé');
  r = {...r, dice: Dice.setFace(r.dice, 6, 2, 'epee2')};
  let c = Engine.startCombat(r, 'golem', 1, {flat: true}); c.enemy.hp = c.enemy.maxHp = 1e6;
  for (let turn = 0, found = 0; turn < 6 && found < 2; turn++) {
    const k6 = c.slots.indexOf(6), k7 = c.slots.indexOf(7);
    if (k6 >= 0) { assert.equal(c.fmats[k6][2], 'acier'); assert.equal(c.dice[k6][2], 'epee2'); found++; }
    if (k7 >= 0) assert.equal(c.fseals[k7][0], 'or');
    c.slots.forEach((i, k) => { if (i !== 6) assert.ok(!c.fmats[k].some(Boolean), 'les autres dés n’ont rien'); });
    c = Engine.act(c, {type: 'volley'}).state;
  }
  /* un Matériau posé en combat sur un dé en jeu est gardé à la fin, sur le bon dé du sac */
  const k = 0, bagIdx = c.slots[k]; c.fmats[k][4] = 'verre'; c.over = 'win';
  const after = Engine.finishCombat(r, c);
  assert.equal(after.fmats.length, 8); assert.equal(after.fmats[bagIdx][4], 'verre'); assert.equal(after.fmats[6][2], 'acier'); assert.equal(after.fseals[7][0], 'or');
  assert.equal(after.dice.length, 8);
});

test('12.78.0 une run d’avant le sac (5 dés) se joue comme avant : pas de pige, les 5 dés à chaque tour', () => {
  const c0 = Engine.startCombat(run(), 'golem', 1, {flat: true});
  assert.equal(c0.bag, undefined); assert.equal(c0.dice.length, 5);
  const out = Engine.act({...c0, hand: ['epee', 'epee', 'or', 'or', 'bouclier'].map(f => ({f, lock: false}))}, {type: 'volley'});
  assert.ok(!out.events.some(e => e.t === 'draw' || e.t === 'reshuffle'));
  assert.equal(out.state.dice.length, 5);
});

test('12.78.0 dés à thème : 6 types, ajout (12 au plus) et retrait (5 au moins) avec Matériaux et Sceaux, butin d’Élite et Boutique', () => {
  assert.deepEqual(Dice.TYPE_IDS, ['lame', 'rempart', 'eclair', 'fortune', 'venin', 'maudit']);
  for (const id of Dice.TYPE_IDS) { assert.equal(Dice.TYPES[id].faces.length, 6); assert.ok(Dice.TYPES[id].faces.every(f => Dice.FACES[f] && !Dice.FACES[f].curse), id); }
  assert.deepEqual(Dice.TYPES.lame.faces.filter(f => f === 'epee').length, 4);
  let r = {...Engine.newRun({seed: 7, player: player(), gold: 500}), easy: 1};
  assert.deepEqual([Engine.bagRun(r), Engine.kindsOf(r)], [true, [...Array(7).fill('classique'), 'lame']], '12.79.0 : le 8e dé est le dé de la classe (Aventurier : Lame)');
  assert.deepEqual(Object.fromEntries(Object.entries(Engine.DECKS).map(([id, d]) => [id, d.die])), {aventurier: 'lame', chasseur: 'eclair', alchimiste: 'venin', marchand: 'fortune', forgeron: 'rempart', occultiste: 'eclair', parieur: 'maudit'});
  { const m = Engine.newRun({seed: 7, player: player(), deck: 'marchand'}); assert.deepEqual([m.kinds[7], m.dice[7], m.dice[6]], ['fortune', Dice.TYPES.fortune.faces, Dice.DECK_FACES.marchand]); }
  /* ordre du sac */
  { const mv = Engine.moveDie(Engine.setFaceMat(r, 7, 0, 'verre'), 7, 0); assert.deepEqual([mv.kinds[0], mv.kinds[7], mv.fmats[0][0], mv.fmats[7][0], mv.dice.length], ['lame', 'classique', 'verre', null, 8]); assert.equal(Engine.moveDie(r, 0, 0), null); assert.equal(Engine.moveDie(r, 0, 8), null); assert.equal(Engine.moveDie(run(), 0, 1), null, 'pas de sac : rien à ranger'); }
  r = Engine.setFaceMat(r, 2, 1, 'acier'); r = Engine.setFaceSeal(r, 7, 3, 'rouge');
  const more = Engine.addDie(r, 'lame');
  assert.deepEqual([more.dice.length, more.kinds[8], more.dice[8], more.fmats.length, more.fseals.length, more.mats.length], [9, 'lame', Dice.TYPES.lame.faces, 9, 9, 9]);
  assert.equal(Engine.addDie(r, 'classique'), null, 'le dé classique ne s’ajoute pas'); assert.equal(Engine.addDie(r, 'nope'), null);
  let full = more; for (const id of ['rempart', 'venin', 'maudit']) full = Engine.addDie(full, id);
  assert.equal(full.dice.length, 12); assert.equal(Engine.addDie(full, 'lame'), null, '12 dés au plus');
  /* retrait : les grilles suivent */
  const less = Engine.removeDie(more, 2);
  assert.deepEqual([less.dice.length, less.kinds.length, less.kinds[7], less.fmats.flat().filter(Boolean).length, less.fseals[6][3]], [8, 8, 'lame', 0, 'rouge'], 'le Matériau du dé retiré part avec lui, le Sceau du dé 8 glisse en 7');
  let small = r; for (let k = 0; k < 3; k++) small = Engine.removeDie(small, 0);
  assert.equal(small.dice.length, 5); assert.equal(Engine.removeDie(small, 0), null, 'jamais moins de 5 dés');
  assert.equal(Engine.removeDie(r, 9), null); assert.equal(Engine.removeDie(run(), 0), null, 'une run d’avant le sac ne change pas ses dés');
  /* un dé à thème se joue : en main, il montre ses faces et son type */
  const c = Engine.startCombat(Engine.addDie(Engine.addDie(Engine.addDie(Engine.addDie(r, 'lame'), 'lame'), 'lame'), 'lame'), 'golem', 1, {flat: true});
  assert.equal(c.bkinds.filter(k => k === 'lame').length, 5);
  c.slots.forEach((i, k) => assert.deepEqual(c.dice[k], c.bag[i]));
  /* butin d'Élite : 3 types différents ; pas pour un combat normal, ni pour une run d'avant */
  const elite = Engine.rollReward(r, 'elite').reward, guard = Engine.rollReward(r, 'guardian').reward;
  assert.equal(elite.dice.length, 3); assert.equal(new Set(elite.dice).size, 3); assert.ok(elite.dice.every(id => Dice.TYPE_IDS.includes(id))); assert.equal(guard.dice.length, 3);
  assert.equal(Engine.rollReward(r, 'combat').reward.dice, undefined); assert.equal(Engine.rollReward(run(), 'elite').reward.dice, undefined); assert.equal(Engine.rollReward(full, 'elite').reward.dice, undefined, 'sac plein : pas de dé offert');
  /* Boutique : achat d'un dé */
  const shop = {die: {id: 'venin', price: 45, sold: false}, spent: 0};
  const buy = Engine.shopBuyDie(r, shop);
  assert.deepEqual([buy.run.dice.length, buy.run.kinds[8], buy.run.gold, buy.shop.die.sold], [9, 'venin', 455, true]);
  assert.equal(Engine.shopBuyDie(buy.run, buy.shop).error, 'sold'); assert.equal(Engine.shopBuyDie({...r, gold: 10}, shop).error, 'gold'); assert.equal(Engine.shopBuyDie(full, shop).error, 'full');
  assert.deepEqual([Engine.SHOP.die, Engine.SHOP.dieStall], [45, .34]);
});

test('12.78.0 Runes du sac : Ascète, Arsenal, Panoplie, Mosaïque, Légion, Meute, Renouveau', () => {
  const Runes = require('../rogue-runes.js');
  const tot = (runes, ctx) => Runes.evaluate(runes.map(id => ({id})), {kind: 'damage', action: 'basic', base: 100, ...ctx}).total;
  assert.equal(tot(['ascete'], {bag: 8}), 100); assert.equal(Math.round(tot(['ascete'], {bag: 5})), 136); assert.equal(tot(['ascete'], {bag: 0}), 100, 'run sans sac : rien');
  assert.equal(tot(['arsenal'], {bag: 8}), 116); assert.equal(tot(['arsenal'], {bag: 12}), 124);
  assert.equal(tot(['panoplie'], {bag: 9, themed: 3}), 115); assert.equal(tot(['panoplie'], {bag: 9, themed: 0}), 100);
  assert.equal(Math.round(tot(['mosaique'], {bag: 9, types: 3})), 130);
  assert.equal(tot(['legion'], {bag: 9, sameType: 4}), 180); assert.equal(tot(['legion'], {bag: 9, sameType: 3}), 100);
  /* elles ne sortent que dans une run à sac */
  const pool = r => { const seen = new Set(); for (let s = 1; s <= 60; s++) { const sh = Engine.openShop({...r, rng: s * 7919, gold: 999}).shop; sh.items.forEach(it => seen.add(it.id)); } return [...seen].filter(id => Runes.get(id).arch === 'sac'); };
  assert.equal(pool(run()).length, 0, 'run d’avant le sac : aucune Rune du sac en Boutique');
  assert.ok(pool({...Engine.newRun({seed: 7, player: player()}), easy: 1}).length > 0, 'run à sac : elles sortent');
  /* en combat : bagInfo suit la main pigée */
  let r = {...Engine.newRun({seed: 7, player: player()}), easy: 1};
  for (let k = 0; k < 3; k++) r = Engine.removeDie(r, 0);
  for (let k = 0; k < 4; k++) r = Engine.addDie(r, 'lame');
  const c = Engine.startCombat({...r, runes: [{id: 'meute'}, {id: 'renouveau'}, null, null, null]}, 'golem', 1, {flat: true}); c.enemy.hp = c.enemy.maxHp = 1e6;
  assert.deepEqual([c.bagInfo.bag, c.bagInfo.types], [9, 2]);
  assert.equal(c.bagInfo.themed, c.slots.filter(i => c.bkinds[i] === 'lame').length); assert.equal(c.bagInfo.sameType, c.bagInfo.themed);
  /* Meute : +1 Relance le tour où 3 Lames ou plus sont pigées ; Renouveau : +0,5 charge à chaque remélange */
  let cur = c, packs = 0, shuffles = 0, expectPacks = c.bagInfo.sameType >= 3 ? 1 : 0;
  for (let t = 0; t < 6; t++) { const before = cur.charge || 0; const out = Engine.act({...cur, hand: cur.hand.map(h => ({...h, f: 'or'}))}, {type: 'volley'});
    const sh = out.events.filter(e => e.t === 'reshuffle').length; shuffles += sh; packs += out.events.filter(e => e.t === 'pack').length; if (out.state.bagInfo.sameType >= 3) expectPacks++;
    assert.equal(out.events.filter(e => e.t === 'charge' && e.why === 'renouveau').length, sh); cur = out.state; cur.player.hp = cur.player.maxHp; }
  assert.ok(shuffles >= 2); assert.equal(packs + (c.bagInfo.sameType >= 3 ? 1 : 0), expectPacks);
});

/* ---------- 12.80.0 : le familier se bat ---------- */
const famHero = (kind = 'damage', pow = 1.5) => ({...Engine.playerStats({level: 10, endurance: 10, critChance: 0, classKey: 'ms', weapon: 'n', familiar: kind, famPow: pow}), baseDmg: 20, parry: 20});
const famRun = (kind, over = {}) => ({...Engine.newRun({seed: 7, player: famHero(kind), fam: true}), easy: 1, ...over});
test('12.80.0 familier : son dé entre dans le sac, ses PV viennent du héros et de son stade, et suivent la run', () => {
  const F = Engine.FAM;
  assert.deepEqual([F.hp, F.guard, F.back, F.ko, F.bite, F.heal, F.might], [.25, {front: .5, side: .2, back: 0}, 2, .5, .5, .06, {lo: .5, span: .5}]);
  assert.deepEqual(Dice.FAM_DIE, {damage: 'croc', break: 'carapace', heal: 'baume'});
  assert.ok(!Dice.TYPE_IDS.some(id => Dice.TYPES[id].fam), 'le dé du familier ne se gagne ni ne s’achète');
  const r = famRun('damage');
  assert.deepEqual([r.fam, r.kinds], [1, ['classique', 'classique', 'classique', 'classique', 'classique', 'classique', 'croc', 'lame']]);
  assert.deepEqual(r.dice[6], Dice.TYPES.croc.faces);
  assert.equal(famRun('heal').kinds[6], 'baume'); assert.equal(famRun('break').kinds[6], 'carapace');
  /* sans demande (raid, anciennes runs, héros sans familier) : rien */
  const plain = Engine.newRun({seed: 7, player: famHero('damage')}); assert.equal(plain.fam, undefined); assert.equal(plain.kinds[6], 'classique');
  assert.equal(Engine.newRun({seed: 7, player: player(), fam: true}).fam, undefined, 'pas de familier : pas de dé ni de PV');
  assert.equal(Engine.startCombat(plain, 'golem', 1, {flat: true}).famMax, undefined);
  const c = Engine.startCombat(r, 'golem', 1, {flat: true}), max = Math.round(c.player.maxHp * .25 * 1.5);
  assert.deepEqual([c.famMax, c.famHp, c.famPos, Engine.available(c).fam], [max, max, 'side', {hp: max, max, pos: 'side', ko: false, all: false, healTo: null}]);
  /* fin de combat : debout il récupère 15 %, K.-O. il revient à la moitié */
  const won = {...c, over: 'win', famHp: 10}; assert.equal(Engine.finishCombat(r, won).famHp, 10 + Math.round(max * .15));
  const ko = Engine.finishCombat(r, {...c, over: 'win', famHp: 0}); assert.equal(ko.famHp, 0);
  assert.equal(Engine.startCombat(ko, 'golem', 1, {flat: true}).famHp, Math.round(max * .5));
});

test('12.80.0 familier : il prend sa part des coups selon sa posture, tombe K.-O., et n’agit ni devant ni K.-O.', () => {
  const hurt = (pos, hp) => { const c = Engine.startCombat(famRun('damage'), 'loup', 1, {flat: true}); c.enemy.hp = c.enemy.maxHp = 1e6; c.player.shield = 0; if (hp != null) c.famHp = hp;
    const set = pos === 'side' ? c : Engine.act(c, {type: 'famPos', pos}).state; const hp0 = set.player.hp, f0 = set.famHp;
    const out = Engine.act({...set, hand: ['or', 'or', 'or', 'or', 'or'].map(f => ({f, lock: false}))}, {type: 'volley'});
    return {me: hp0 - out.state.player.hp, fam: f0 - out.state.famHp, ev: out.events, s: out.state}; };
  const side = hurt('side'), front = hurt('front'), back = hurt('back'), total = back.me;
  assert.ok(total > 0); assert.equal(back.fam, 0, 'derrière : il n’encaisse rien');
  assert.equal(side.me + side.fam, total); assert.ok(Math.abs(side.fam - total * .2) <= 1, 'à tes côtés : 20 % (arrondi coup par coup)');
  assert.equal(front.me + front.fam, total); assert.ok(Math.abs(front.fam - total * .5) <= 1, 'devant : 50 %');
  assert.ok(side.ev.some(e => e.t === 'famHurt'));
  const down = hurt('front', 1); assert.equal(down.s.famHp, 0); assert.ok(down.ev.some(e => e.t === 'famKo')); assert.equal(down.me, total - 1, 'il ne prend que ce qu’il lui reste de PV');
  assert.equal(Engine.act(down.s, {type: 'famPos', pos: 'back'}).error, 'fam', 'K.-O. : plus de posture');
  assert.equal(Engine.act(side.s, {type: 'famPos', pos: 'nope'}).error, 'fam');
  /* action : derrière il charge 2 fois plus vite, devant et K.-O. jamais */
  const acts = (pos, hp) => { let c = Engine.startCombat(famRun('damage'), 'golem', 1, {flat: true}); c.enemy.hp = c.enemy.maxHp = 1e6; if (hp != null) c.famHp = hp; if (pos !== 'side') c = Engine.act(c, {type: 'famPos', pos}).state; let n = 0;
    for (let t = 0; t < 4; t++) { c.player.hp = c.player.maxHp; const out = Engine.act({...c, hand: ['or', 'or', 'or', 'or', 'or'].map(f => ({f, lock: false}))}, {type: 'volley'}); n += out.events.filter(e => e.t === 'familiar').length; c = out.state; if (c.famMax && pos !== 'ko') c.famHp = c.famMax; } return n; };
  assert.equal(acts('side'), 2); assert.equal(acts('back'), 4); assert.equal(acts('front'), 0); assert.equal(acts('ko', 0), 0);
});

test('12.80.0 faces Soin, Ordre, Morsure et Garde du familier', () => {
  const start = (kind, hand) => { const c = Engine.startCombat(famRun(kind), 'loup', 1, {flat: true}); c.enemy.hp = c.enemy.maxHp = 1e6; c.player.shield = 0; return {...c, hand: hand.map(f => ({f, lock: false}))}; };
  /* Soin : par défaut vers celui qui a perdu la plus grande part de ses PV, sinon vers la cible choisie */
  let c = start('damage', ['soin', 'or', 'or', 'bouclier', 'poison']); c.player.hp = c.player.maxHp - 50; const amount = Math.round(c.player.maxHp * .06);
  let out = Engine.act(c, {type: 'volley'}); assert.deepEqual(out.events.filter(e => e.t === 'heal').map(e => e.amount), [amount], 'le héros est le plus blessé');
  c = start('damage', ['soin', 'or', 'or', 'bouclier', 'poison']); c.famHp = 5;
  out = Engine.act(c, {type: 'volley'}); assert.deepEqual(out.events.filter(e => e.t === 'famHeal').map(e => e.amount), [amount], 'le familier est le plus blessé');
  c = start('damage', ['soin', 'or', 'or', 'bouclier', 'poison']); c.famHp = 5; c.player.hp -= 30; c = Engine.act(c, {type: 'healTo', to: 'me'}).state;
  out = Engine.act(c, {type: 'volley'}); assert.equal(out.events.filter(e => e.t === 'famHeal').length, 0); assert.equal(out.events.filter(e => e.t === 'heal')[0].amount, amount);
  assert.equal(Engine.act(c, {type: 'healTo', to: 'x'}).error, 'fam');
  /* une face Soin sans familier soigne le héros */
  const solo = Engine.startCombat(run(), 'golem', 1, {flat: true}); solo.player.hp -= 40;
  assert.equal(Engine.act({...solo, hand: ['soin', 'or', 'or', 'or', 'or'].map(f => ({f, lock: false}))}, {type: 'volley'}).events.filter(e => e.t === 'heal')[0].amount, Math.round(solo.player.maxHp * .06));
  /* Morsure : plus forte à pleins PV qu'à 1 PV ; Ordre : action immédiate ; Garde : il encaisse tout */
  const bite = hp => { const b = start('damage', ['morsure', 'or', 'or', 'or', 'or']); if (hp) b.famHp = hp; const o = Engine.act(b, {type: 'volley'}); return 1e6 - o.state.enemy.hp; };
  assert.equal(bite(), Math.round(20 * .5 * 1.5 * 1), 'à pleins PV : sa force normale'); assert.ok(bite(1) < bite());
  out = Engine.act(start('damage', ['ordre', 'or', 'or', 'or', 'or']), {type: 'volley'}); assert.ok(out.events.filter(e => e.t === 'familiar').length >= 1);
  const guard = Engine.act(start('break', ['garde', 'or', 'or', 'or', 'or']), {type: 'volley'}), plainHit = Engine.act(start('break', ['or', 'or', 'or', 'or', 'or']), {type: 'volley'});
  assert.ok(guard.events.some(e => e.t === 'famGuard'));
  const lostMe = o => o.events.filter(e => e.t === 'hurt').reduce((a, e) => a + e.loss, 0);
  assert.equal(lostMe(guard), 0, 'il a tout pris'); assert.ok(lostMe(plainHit) > 0); assert.equal(guard.state.famAll, false, 'la Garde ne dure qu’un tour ennemi');
  /* K.-O. : les faces du familier ne font rien */
  c = start('damage', ['morsure', 'ordre', 'or', 'or', 'or']); c.famHp = 0; out = Engine.act(c, {type: 'volley'});
  assert.equal(out.events.filter(e => e.t === 'famIdle').length, 2); assert.equal(1e6 - out.state.enemy.hp, 0);
});

test('12.88.0 sbires : le chef vient avec ses sbires, on choisit sa cible, ils frappent en fin de tour', () => {
  const hero = run().player, mk = (id, f, extra = {}) => Engine.startCombat({...Engine.newRun({seed: 7, player: hero}), vet: 1, ...extra}, id, f);
  assert.deepEqual(Engine.PACK, {from: 2, hp: .15, dmg: .25, cut: .2});
  assert.equal(mk('loup', 1).adds, undefined, 'pas de sbire à l’étage 1');
  assert.equal(mk('golem', 3).adds, undefined, 'seulement les ennemis à meute');
  assert.equal(Engine.startCombat({...Engine.newRun({seed: 7, player: hero})}, 'loup', 3).adds, undefined, 'pas dans les premières runs');
  assert.equal(Engine.startCombat({...Engine.newRun({seed: 7, player: hero}), vet: 1}, 'loup', 3, {flat: true}).adds, undefined, 'pas dans un combat flat (raid)');
  const solo = Engine.startCombat({...Engine.newRun({seed: 7, player: hero}), vet: 1}, 'loup', 3, {guardian: true});
  let c = mk('loup', 3);
  assert.equal(c.adds.length, 2); assert.equal(c.aim, null);
  assert.ok(c.adds.every(a => a.hp === a.maxHp && a.hp > 0 && a.dmg >= 1));
  assert.ok(c.enemy.maxHp < solo.enemy.maxHp, 'le chef a moins de PV');
  /* viser un sbire : le coup s'arrête sur lui */
  assert.equal(Engine.act(c, {type: 'aim', k: 5}).error, 'aim');
  c = Engine.act(c, {type: 'aim', k: 1}).state; assert.equal(c.aim, 1);
  c.hand = c.hand.map(h => ({...h, f: 'epee', lock: true})); c.player.baseDmg = 9999; c.player.shield = 1e6; c.enemy.hp = c.enemy.maxHp = 1e12;
  const hp0 = c.enemy.hp; let out = Engine.act(c, {type: 'volley'});
  assert.ok(out.events.some(e => e.t === 'addHurt' && e.k === 1) && out.events.some(e => e.t === 'addDie' && e.k === 1), 'le sbire visé meurt');
  assert.equal(out.state.adds[1].hp, 0); assert.equal(out.state.aim, null, 'la cible revient au chef');
  assert.equal(out.state.adds[0].hp, out.state.adds[0].maxHp, 'l’autre sbire n’est pas touché');
  assert.equal(out.events.filter(e => e.t === 'addHit').length, 1, 'seul le sbire debout frappe');
  assert.equal(out.events.filter(e => e.t === 'addHit')[0].k, 0);
  /* chef mort : victoire, les sbires fuient */
  c = out.state; c.hand = c.hand.map(h => ({...h, f: 'epee', lock: true})); c.enemy.hp = 1; out = Engine.act(c, {type: 'volley'});
  assert.equal(out.state.over, 'win'); assert.ok(out.events.some(e => e.t === 'addFlee')); assert.ok(out.state.adds.every(a => a.hp === 0));
  assert.ok(hp0 > 0);
});

