/* v12.15 : Vague 2. 15 Runes orientées « jeu de dés » (position, Relances, Bouclier, Poison, Potions) et 3 faces rares de Booster. */
const test = require('node:test');
const assert = require('node:assert/strict');
const Engine = require('../rogue-engine.js');
const Runes = require('../rogue-runes.js');
const MapGen = require('../rogue-map.js');
const Dice = Engine.Dice;

const hero = () => ({...Engine.playerStats({level: 10, endurance: 10, critChance: 0, classKey: 'ms', weapon: 'n'}), baseDmg: 20, parry: 26});
const bar = (...list) => Runes.fit(list.map(x => x == null ? null : typeof x === 'string' ? {id: x} : x), 0);
const mk = (runes = [], over = {}) => ({...Engine.newRun({seed: 7, player: hero(), gold: 0, deck: 'marchand'}), gold: 0, runes: bar(...runes), ...over});
/* combat de règles : pas de critique, arme jamais prête, ennemi increvable qui ne fait rien */
function duel(run, opts = {}) {
  const c = Engine.startCombat(run, opts.enemy || 'golem', opts.floor || 1, {flat: true, ...opts});
  c.weaponReadyTurn = 99; c.player.critChance = 0; c.enemy.hp = c.enemy.maxHp = 1e9; c.enemy.guard = 0; c.player.hp = c.player.maxHp = 1e6;
  c.enemy.intent = opts.attack ? {dmg: 10} : {}; c.esig = null;
  return c;
}
const deal = (c, faces) => { c.hand = faces.map(f => ({f, s: 0, lock: false})); return c; };
const launch = c => Engine.act(c, {type: 'volley'});
const hits = out => out.events.filter(e => e.t === 'hit' && !e.overkill);
const steps = (out, id) => hits(out).flatMap(h => h.steps).filter(s => s.id === id);
const ctx = (over = {}) => ({kind: 'damage', action: 'basic', base: 100, critChance: 0, scale: {d: 1, s: 1}, ...over});
const total = (runes, over) => Runes.evaluate(bar(...runes), ctx(over)).total;
const WAVE2 = ['etincelle', 'elan', 'contagion', 'embuscade', 'aimant', 'martyr', 'debordement', 'pivot', 'arcenciel', 'reserve', 'alambic', 'venin', 'rempart_vivant', 'extremes', 'cadence'];

test('v12.15 Vague 2 : 15 Runes, raretés et prix cohérents, textes fr et en, aucune verrouillée', () => {
  const rar = Object.fromEntries(WAVE2.map(id => [id, Runes.get(id).rarity]));
  assert.deepEqual(rar, {etincelle: 'common', elan: 'common', contagion: 'rare', embuscade: 'rare', aimant: 'rare', martyr: 'epic', debordement: 'rare', pivot: 'rare',
    arcenciel: 'rare', reserve: 'common', alambic: 'common', venin: 'rare', rempart_vivant: 'rare', extremes: 'epic', cadence: 'common'});
  const range = {common: [40, 60], rare: [80, 100], epic: [120, 150]};
  for (const id of WAVE2) {
    const r = Runes.get(id);
    assert.ok(r.price >= range[r.rarity][0] && r.price <= range[r.rarity][1], `${id} : ${r.price} Or`);
    assert.ok(r.name[0] && r.name[1] && r.desc[0] && r.desc[1] && !r.locked, id);
    assert.ok(Runes.starters().includes(id), `${id} est dans les tirages`);
    assert.ok(/[a-z]/.test(r.desc[1]) && r.desc[0] !== r.desc[1], `${id} : un vrai texte anglais`);
  }
  assert.equal(Runes.get('arcenciel').name[0], 'Rune Prisme', 'identifiant distinct de l’Édition Prismatique');
});

test('Étincelle : une face Or ou Surcharge sortie pendant une Relance donne son effet tout de suite', () => {
  const roll = (runes, face) => { const c = deal(duel(mk(runes)), ['epee', 'epee', 'epee', 'bouclier', 'bouclier']); c.dice[3] = Array(6).fill(face); c.dice[4] = Array(6).fill(face); c.rolls = 2;
    for (const k of [0, 1, 2]) c.hand[k].lock = true; return Engine.act(c, {type: 'reroll'}); };
  const gold = roll(['etincelle'], 'or');
  assert.deepEqual(gold.events.filter(e => e.t === 'gold' && e.spark).map(e => e.amount), [3, 3]);
  assert.equal(gold.state.goldEarned, 6);
  assert.equal(roll([], 'or').state.goldEarned, 0, 'sans la Rune, rien avant le Lancer');
  /* même relancé ensuite, le dé a déjà donné sa Surcharge : elle compte au Lancer de ce tour */
  let over = roll(['etincelle'], 'surcharge').state;
  assert.equal(over.spark, 2);
  over.dice[3] = Array(6).fill('bouclier'); over.dice[4] = Array(6).fill('bouclier');
  over = Engine.act(over, {type: 'reroll'}).state;
  assert.deepEqual(over.hand.map(h => h.f), ['epee', 'epee', 'epee', 'bouclier', 'bouclier']);
  const a = launch(over), b = launch(deal(duel(mk(['etincelle'])), ['epee', 'epee', 'epee', 'bouclier', 'bouclier']));
  assert.ok(a.events.some(e => e.t === 'charge' && e.amount === 2 && e.total === 2));
  assert.equal(hits(a)[0].base, hits(b)[0].base, '12.77.0 : plus de dégâts en plus, les 2 éclairs remplissent la jauge');
  assert.equal(a.state.charge, 2); assert.equal(b.state.charge || 0, 0);
  assert.equal(a.state.spark, 0, 'consommée par le Lancer');
  /* version + : ×1,5 */
  const plus = deal(duel(mk([{id: 'etincelle', plus: true}])), ['epee', 'epee', 'epee', 'bouclier', 'bouclier']); plus.dice[4] = Array(6).fill('or'); plus.rolls = 1; for (const k of [0, 1, 2, 3]) plus.hand[k].lock = true;
  assert.equal(Engine.act(plus, {type: 'reroll'}).state.goldEarned, 5);
});

test('Élan : chaque Épée jouée donne +3 dégâts aux Épées jusqu’à la fin du combat', () => {
  assert.equal(total(['elan'], {swords: 4}), 112);
  assert.equal(total(['elan'], {swords: 4, action: 'skill'}), 100, 'seulement les Épées (Attaque de base ou d’arme)');
  assert.equal(total([{id: 'elan', plus: true}], {swords: 2}), 110, 'version + : +5 par Épée');
  const one = launch(deal(duel(mk(['elan'])), ['epee', 'epee', 'epee', 'or', 'bouclier']));
  assert.deepEqual(steps(one, 'elan').map(s => s.value), [3, 6], 'la 1re Épée ne compte que les précédentes');
  assert.equal(one.state.swordsPlayed, 3);
  const two = launch(deal(one.state, ['epee', 'or', 'or', 'bouclier', 'bouclier']));
  assert.deepEqual(steps(two, 'elan').map(s => s.value), [9], 'cumulé d’un tour à l’autre');
  assert.equal(Engine.startCombat(mk(['elan']), 'golem', 1, {flat: true}).swordsPlayed || 0, 0, 'remis à zéro à chaque combat');
});

test('Contagion : deux dés voisins sur la même face, celui de droite reçoit le Matériau et le Sceau de gauche', () => {
  const start = runes => { const c = deal(duel(mk(runes)), ['epee', 'epee', 'or', 'or', 'bouclier']); c.mats = ['verre', null, null, null, null]; c.fseals[2][0] = 'or'; c.drng = 99; return c; };
  /* Double Paire (×1,5) : une Épée vaut 15, en Verre 30 */
  const base = hits(launch(start([]))).map(h => h.base), conta = launch(start(['contagion']));
  assert.deepEqual(base, [30, 15], 'sans la Rune : seul le dé n° 1 est en Verre');
  assert.deepEqual(hits(conta).map(h => h.base), [30, 30], 'le dé n° 2 devient aussi en Verre');
  assert.equal(conta.events.filter(e => e.t === 'gold' && e.seal).length, 2, 'le Sceau Or passe au dé n° 4');
  assert.equal(launch(start([])).events.filter(e => e.t === 'gold' && e.seal).length, 1);
  /* pas voisins : rien */
  const apart = deal(duel(mk(['contagion'])), ['epee', 'or', 'epee', 'or', 'bouclier']); apart.mats = ['verre', null, null, null, null];
  assert.deepEqual(hits(launch(apart)).map(h => h.base), [30, 15]);
  /* le Verre copié ne se brise pas sur le dé qui l'emprunte */
  const c = start(['contagion']); c.drng = 1; let broke = 0;
  for (let k = 0; k < 40; k++) { c.drng = k * 7919; const out = launch(c); broke += out.events.filter(e => e.t === 'shatter' && e.die === 1).length; }
  assert.equal(broke, 0);
  /* version + : le dé de droite vaut aussi +25 % */
  assert.deepEqual(hits(launch(start([{id: 'contagion', plus: true}]))).map(h => h.base), [30, 37.5].map(Math.round));
});

test('Embuscade : un tour fini sans face Épée arme le Lancer suivant (×2,8)', () => {
  let c = duel(mk(['embuscade']));
  const quiet = launch(deal(c, ['or', 'or', 'bouclier', 'bouclier', 'poison']));
  assert.equal(quiet.state.ambush, true); assert.ok(quiet.events.some(e => e.t === 'ambush'));
  const strike = launch(deal(quiet.state, ['epee', 'epee', 'or', 'bouclier', 'bouclier']));
  assert.deepEqual(steps(strike, 'embuscade').map(s => s.value), [2.8, 2.8], 'tout le Lancer (×2,8 depuis la v12.15.1)');
  assert.equal(strike.state.ambush, false, 'des Épées jouées : pas d’Embuscade au tour suivant');
  const after = launch(deal(strike.state, ['epee', 'or', 'or', 'bouclier', 'bouclier']));
  assert.equal(steps(after, 'embuscade').length, 0, 'une seule fois');
  assert.equal(launch(deal(duel(mk([])), ['or', 'or', 'bouclier', 'bouclier', 'poison'])).state.ambush, false, 'sans la Rune');
  assert.equal(Math.round(Runes.val({id: 'embuscade', plus: true}) * 100) / 100, 3.7);
});

test('Aimant : au début de chaque tour, le dé n° 5 prend la face du dé n° 1 (version + : les dés n° 5 et n° 4)', () => {
  let moved = 0;
  for (let seed = 1; seed <= 40; seed++) {
    const c = Engine.startCombat({...mk(['aimant']), rng: seed}, 'golem', 1, {flat: true});
    assert.equal(c.hand[4].f, c.hand[0].f);
    const plain = Engine.startCombat({...mk([]), rng: seed}, 'golem', 1, {flat: true});
    assert.deepEqual(c.hand.slice(0, 4).map(h => h.f), plain.hand.slice(0, 4).map(h => h.f), 'les autres dés ne bougent pas');
    if (plain.hand[4].f !== plain.hand[0].f) moved++;
    const plus = Engine.startCombat({...mk([{id: 'aimant', plus: true}]), rng: seed}, 'golem', 1, {flat: true});
    assert.deepEqual([plus.hand[3].f, plus.hand[4].f], [plus.hand[0].f, plus.hand[0].f]);
  }
  assert.ok(moved > 10);
  /* à chaque tour, avant les Relances (le dé reste relançable) */
  const next = launch(deal(duel(mk(['aimant'])), ['or', 'or', 'or', 'bouclier', 'bouclier'])).state;
  assert.equal(next.hand[4].f, next.hand[0].f); assert.ok(next.rolls >= 2);
});

test('Martyr : +0,15× dégâts pour le combat à chaque perte de PV (ennemi, Titan, Malédiction, face Sanglante)', () => {
  assert.equal(Math.round(total(['martyr'], {wounds: 4}) * 1000) / 1000, 160);
  let c = duel(mk(['martyr']), {attack: true}); c.player.shield = 0;
  c = Engine.act(c, {type: 'endTurn'}).state;
  assert.ok(c.wounds >= 1, 'coup de l’ennemi');
  const n = c.wounds, blood = launch(deal(c, ['sanglante', 'or', 'or', 'bouclier', 'bouclier']));
  assert.ok(blood.events.some(e => e.t === 'martyr'));
  const first = hits(blood)[0].steps.filter(s => s.id === 'martyr').map(s => Math.round(s.value * 1000) / 1000);
  assert.deepEqual(first, [Math.round((1 + .15 * n) * 1000) / 1000], 'la Sanglante paie après son coup');
  assert.equal(blood.state.wounds, n + 1);
  /* Titan et Malédiction (Taxe) comptent aussi */
  const titan = launch(deal(duel(mk(['titan', 'martyr'])), ['epee', 'or', 'or', 'bouclier', 'bouclier']));
  assert.ok(titan.events.some(e => e.t === 'titan')); assert.equal(steps(titan, 'martyr').length, 1, 'le Titan se paie avant le 1er coup');
  const taxed = duel(mk(['martyr']), {curse: 'taxe'}); taxed.curse = 'taxe';
  assert.ok(launch(deal(taxed, ['or', 'or', 'bouclier', 'bouclier', 'poison'])).state.wounds >= 1);
  assert.equal(Engine.startCombat(mk(['martyr']), 'golem', 1, {flat: true}).wounds || 0, 0, 'remis à zéro à chaque combat');
});

test('Débordement : le Bouclier qui reste après le tour ennemi devient des dégâts directs', () => {
  const c = duel(mk(['debordement'])); c.player.shield = 50;
  const hp = c.enemy.hp, out = Engine.act(c, {type: 'endTurn'});
  assert.deepEqual(out.events.filter(e => e.t === 'overflow').map(e => [e.shield, e.dmg]), [[50, 30]], 'v12.15.1 : 60 %');
  assert.equal(out.state.enemy.hp, hp - 30);
  /* v12.15.1 : le Bouclier n'est plus dépensé ; avec Bastion, il reste pour le tour suivant */
  const kept = duel(mk(['debordement', 'bastion'])); kept.player.shield = 50;
  assert.equal(Engine.act(kept, {type: 'endTurn'}).state.player.shield, 50);
  const plus = duel(mk([{id: 'debordement', plus: true}])); plus.player.shield = 40;
  assert.equal(Engine.act(plus, {type: 'endTurn'}).events.find(e => e.t === 'overflow').dmg, 36);
  const none = duel(mk([])); none.player.shield = 50;
  assert.ok(!Engine.act(none, {type: 'endTurn'}).events.some(e => e.t === 'overflow'));
  /* peut achever l'ennemi */
  const kill = duel(mk(['debordement'])); kill.player.shield = 80; kill.enemy.hp = 40;
  assert.equal(Engine.act(kill, {type: 'endTurn'}).state.over, 'win');
});

test('Pivot : le dé n° 3 se déclenche une fois de plus', () => {
  const sword = r => hits(launch(deal(duel(mk(r)), ['or', 'or', 'epee', 'bouclier', 'poison']))).length;
  assert.deepEqual([sword([]), sword(['pivot']), sword([{id: 'pivot', plus: true}])], [1, 2, 3]);
  const shield = r => launch(deal(duel(mk(r)), ['or', 'epee', 'bouclier', 'poison', 'or'])).events.filter(e => e.t === 'shield').length;
  assert.deepEqual([shield([]), shield(['pivot'])], [1, 2]);
  assert.equal(hits(launch(deal(duel(mk(['pivot'])), ['epee', 'or', 'or', 'bouclier', 'poison']))).length, 1, 'seulement le dé du milieu');
});

test('Prisme : ×2,2 si le Lancer contient au moins 3 types de faces', () => {
  assert.equal(Math.round(total(['arcenciel'], {variety: 3})), 220);
  assert.equal(total(['arcenciel'], {variety: 2}), 100);
  assert.equal(steps(launch(deal(duel(mk(['arcenciel'])), ['epee', 'epee', 'bouclier', 'or', 'or'])), 'arcenciel').length, 2);
  assert.equal(steps(launch(deal(duel(mk(['arcenciel'])), ['epee', 'epee', 'epee', 'or', 'or'])), 'arcenciel').length, 0, '2 types seulement');
  const cursed = deal(duel(mk(['arcenciel'])), ['epee', 'epee', 'or', 'or', 'vide']);
  assert.equal(steps(launch(cursed), 'arcenciel').length, 0, 'une Face Vide ne compte pas');
});

test('Réserve : +25 % de dégâts par Relance inutilisée au moment du Lancer', () => {
  const at = rolls => { const c = deal(duel(mk(['reserve'])), ['epee', 'or', 'or', 'bouclier', 'bouclier']); c.rolls = rolls; return steps(launch(c), 'reserve').map(s => s.value); };
  assert.deepEqual([at(0), at(2), at(3)], [[], [1.5], [1.75]]);
  assert.equal(total([{id: 'reserve', plus: true}], {rollsLeft: 2}), 175);
});

test('Alambic (réécrite) : une Potion rend +1 Relance ce tour et +25 % de dégâts pour le combat', () => {
  const c = deal(duel(mk(['alambic'])), ['epee', 'or', 'or', 'bouclier', 'bouclier']); c.potions = ['soin', null]; const rolls = c.rolls;
  const drunk = Engine.act(c, {type: 'potion', slot: 0}).state;
  assert.equal(drunk.rolls, rolls + 1);
  assert.deepEqual(steps(launch(drunk), 'alambic').map(s => s.value), [1.25]);
});

test('Venin Pur : +50 % de Poison posé, un Brelan ou mieux ajoute +6 Poison, et le Poison peut faire un critique', () => {
  const brelan = launch(deal(duel(mk(['venin'])), ['or', 'or', 'or', 'bouclier', 'epee']));
  assert.deepEqual(brelan.events.filter(e => e.t === 'poisoned' && e.venom).map(e => e.amount), [6]);
  const face = v => launch(deal(duel(mk(v)), ['poison', 'or', 'bouclier', 'epee', 'surcharge'])).events.find(e => e.t === 'poisoned').amount;
  assert.equal(face(['venin']), Math.round(face([]) * 1.5), 'les faces Poison posent 50 % de plus');
  assert.equal(launch(deal(duel(mk(['venin'])), ['or', 'or', 'bouclier', 'bouclier', 'epee'])).events.filter(e => e.venom).length, 0, 'une Double Paire ne suffit pas');
  assert.equal(launch(deal(duel(mk([{id: 'venin', plus: true}])), ['or', 'or', 'or', 'or', 'epee'])).events.find(e => e.venom).amount, 9);
  /* critique : chance de critique du héros */
  const sure = duel(mk(['venin'])); sure.player.critChance = 1; sure.enemy.poison = 10;
  const tick = Engine.act(sure, {type: 'endTurn'}).events.find(e => e.t === 'poisonTick');
  assert.deepEqual([tick.dmg, tick.crit], [20, true]);
  const honed = duel(mk(['venin', 'critique'])); honed.player.critChance = 1; honed.enemy.poison = 10;
  assert.equal(Engine.act(honed, {type: 'endTurn'}).events.find(e => e.t === 'poisonTick').dmg, 22, 'Critique affûté : ×2,2');
  const plain = duel(mk([])); plain.player.critChance = 1; plain.enemy.poison = 10;
  assert.deepEqual(Engine.act(plain, {type: 'endTurn'}).events.find(e => e.t === 'poisonTick').dmg, 10, 'sans la Rune, jamais de critique');
});

test('Rempart Vivant : un tour ennemi entièrement bloqué donne +25 % de dégâts pour le combat', () => {
  let c = duel(mk(['rempart_vivant']), {attack: true}); c.player.shield = 1e6;
  const out = Engine.act(c, {type: 'endTurn'});
  assert.equal(out.state.walls, 1); assert.ok(out.events.some(e => e.t === 'rampart'));
  out.state.player.shield = 1e6;
  const twice = Engine.act(out.state, {type: 'endTurn'}).state;
  assert.deepEqual(steps(launch(deal(twice, ['epee', 'or', 'or', 'bouclier', 'bouclier'])), 'rempart_vivant').map(s => Math.round(s.value * 100) / 100), [1.5]);
  let hurt = duel(mk(['rempart_vivant']), {attack: true}); hurt.player.shield = 0;
  assert.equal(Engine.act(hurt, {type: 'endTurn'}).state.walls || 0, 0, 'un coup qui passe : rien');
});

test('Écho des Extrêmes : dés n° 1 et n° 5 sur la même face, ils se déclenchent tous les deux une 2e fois', () => {
  const n = (r, hand) => hits(launch(deal(duel(mk(r)), hand))).length;
  assert.equal(n([], ['epee', 'or', 'or', 'bouclier', 'epee']), 2);
  assert.equal(n(['extremes'], ['epee', 'or', 'or', 'bouclier', 'epee']), 4);
  assert.equal(n([{id: 'extremes', plus: true}], ['epee', 'or', 'or', 'bouclier', 'epee']), 6);
  assert.equal(n(['extremes'], ['epee', 'or', 'or', 'bouclier', 'poison']), 1, 'faces différentes : rien');
  const gold = launch(deal(duel(mk(['extremes'])), ['or', 'epee', 'bouclier', 'poison', 'or'])).events.filter(e => e.t === 'gold').map(e => e.amount);
  assert.deepEqual(gold, [15], 'deux faces Or en Paire (×1,25) qui comptent double : 4 × 3 × 1,25 Or');
  /* avec l'Aimant, les extrêmes sont toujours assortis */
  for (let seed = 1; seed <= 10; seed++) { const c = Engine.startCombat({...mk(['aimant', 'extremes']), rng: seed}, 'golem', 1, {flat: true}); assert.equal(c.hand[0].f, c.hand[4].f); }
});

test('Cadence : +2 Relances au premier tour de chaque combat seulement', () => {
  const r0 = Engine.startCombat(mk([]), 'golem', 1, {flat: true}).rolls, c = Engine.startCombat(mk(['cadence']), 'golem', 1, {flat: true});
  assert.equal(c.rolls, r0 + 2);
  assert.equal(Engine.startCombat(mk([{id: 'cadence', plus: true}]), 'golem', 1, {flat: true}).rolls, r0 + 3);
  c.enemy.intent = {}; c.esig = null;
  assert.equal(Engine.act(c, {type: 'endTurn'}).state.rolls, r0, 'tour 2 : normal');
});

test('Faces rares : Caméléon (l’ancien Joker), Miroir et Sanglante, seulement dans les Boosters de la Boutique', () => {
  assert.deepEqual(Dice.RARE.slice().sort(), ['joker', 'miroir', 'sanglante']);
  assert.ok(Dice.RARE.every(f => Dice.FACES[f].special && Dice.FACES[f].rare && !Dice.COMMON.includes(f)));
  assert.deepEqual(Dice.FACES.joker.name, ['Caméléon', 'Chameleon']);
  /* jamais en butin de combat */
  for (let seed = 1; seed <= 300; seed++) { const w = Engine.rollReward({...mk(), rng: seed}, 'combat', Runes.starters()).reward; if (w.face) assert.ok(Dice.COMMON.includes(w.face)); }
  /* en Boutique : de temps en temps, à la dernière place du Booster */
  let rare = 0, boosters = 0;
  for (let seed = 1; seed <= 300; seed++) {
    for (const kind of [null, 'elite']) {
      const shop = Engine.openShop({...mk(), rng: seed, floor: 4}, Runes.starters(), kind).shop; if (!shop.booster) continue; boosters++;
      const faces = shop.booster.faces, found = faces.filter(f => Dice.RARE.includes(f));
      assert.ok(found.length <= 1 && faces.slice(0, -1).every(f => Dice.COMMON.includes(f)));
      rare += found.length;
    }
  }
  assert.ok(rare > boosters * .2 && rare < boosters * .4, `${rare} faces rares sur ${boosters} Boosters`);
  /* l'Arcane de la Mue ne donne pas de face rare */
  for (let seed = 1; seed <= 60; seed++) { const out = Engine.applyArcana({...mk(), rng: seed}, 'mue', {die: 0, side: 5}); if (out && out.what) assert.ok(Dice.COMMON.includes(out.what.face)); }
});

test('Caméléon : compte comme la meilleure face pour la combinaison', () => {
  assert.equal(Dice.combo(['joker', 'epee', 'epee', 'bouclier', 'bouclier']).id, 'full');
  assert.equal(Dice.combo(['joker', 'epee', 'epee', 'epee', 'bouclier']).id, 'carre');
  assert.equal(Dice.combo(['joker', 'epee', 'or', 'bouclier', 'poison']).id, 'paire');
  assert.equal(Dice.combo(['joker', 'joker', 'or', 'or', 'or']).id, 'carre');
});

test('Face Miroir : copie la face, le Matériau et le Sceau du dé de gauche (en position 1 : le dé n° 2)', () => {
  assert.deepEqual(Dice.resolve(['epee', 'miroir', 'or', 'bouclier', 'poison']), ['epee', 'epee', 'or', 'bouclier', 'poison']);
  assert.deepEqual(Dice.resolve(['miroir', 'or', 'epee', 'bouclier', 'epee']), ['or', 'or', 'epee', 'bouclier', 'epee'], 'en position 1 : le dé n° 2 (pas le n° 5 comme la Face Écho)');
  assert.deepEqual(Dice.resolve(['epee2', 'miroir', 'miroir', 'or', 'or']).slice(0, 3), ['epee2', 'epee2', 'epee2'], 'en chaîne');
  assert.deepEqual(Dice.resolve(['miroir', 'miroir', 'or', 'or', 'or']).slice(0, 2), ['vide', 'vide'], 'deux Miroirs qui se regardent : rien');
  assert.equal(Dice.combo(['epee', 'miroir', 'or', 'or', 'bouclier']).id, 'double', 'compte dans les combinaisons');
  /* Matériau et Sceau */
  const c = deal(duel(mk([])), ['epee', 'miroir', 'or', 'bouclier', 'poison']); c.mats = ['verre', null, null, null, null]; c.fseals[0][0] = 'or';
  const out = launch(c);
  assert.deepEqual(hits(out).map(h => h.base), [25, 25], 'Paire (×1,25), et le Miroir est aussi en Verre');
  assert.equal(out.events.filter(e => e.t === 'gold' && e.seal).length, 2, 'et porte le Sceau Or');
  /* la Face Écho, elle, ne copie que la face */
  const echo = deal(duel(mk([])), ['epee', 'echo', 'or', 'bouclier', 'poison']); echo.mats = ['verre', null, null, null, null];
  assert.deepEqual(hits(launch(echo)).map(h => h.base), [25, 13]);
});

test('Face Sanglante : une Épée ×3 qui coûte 5 % des PV max, et nourrit Martyr et Acrobate', () => {
  assert.deepEqual([Dice.FACES.sanglante.kind, Dice.FACES.sanglante.x, Dice.FACES.sanglante.recoil], ['E', 3, .05]);
  assert.ok(Dice.FACES.sanglante.x > Dice.FACES.berserk.x, 'rare : plus forte que la Face Berserk');
  const c = deal(duel(mk([])), ['sanglante', 'or', 'or', 'bouclier', 'poison']), cost = Math.round(c.player.maxHp * .05);
  const out = launch(c);
  assert.equal(hits(out)[0].base, 30);
  assert.deepEqual(out.events.find(e => e.t === 'recoil'), {t: 'recoil', die: 0, cost, face: 'sanglante'});
  /* jamais sous 1 PV */
  const low = deal(duel(mk([])), ['sanglante', 'or', 'or', 'bouclier', 'poison']); low.player.hp = 1;
  assert.equal(launch(low).state.player.hp, 1);
  /* Acrobate : sous 40 % de PV, le coup suivant en profite */
  const acro = deal(duel(mk(['acrobate'])), ['sanglante', 'sanglante', 'or', 'bouclier', 'poison']); acro.player.hp = Math.round(acro.player.maxHp * .42);
  assert.deepEqual(hits(launch(acro)).map(h => h.steps.some(s => s.id === 'acrobate')), [false, true]);
});

test('v12.15 : la Rune Prisme et l’Édition Prismatique restent distinctes ; les vieilles runs gardent leurs Runes', () => {
  assert.ok(Runes.EDITIONS.prisme && !Runes.get('prisme'));
  /* une vieille run qui avait l'Élan et l'Alambic garde les mêmes identifiants */
  const old = mk(['elan', 'alambic']);
  assert.deepEqual(Engine.startCombat(old, MapGen.MOBS[0], 1, {flat: true}).runes.filter(Boolean).map(r => r.id), ['elan', 'alambic']);
});

/* ---------- v12.15.1 : audit des 96 Runes ---------- */
test('v12.15.1 textes : un seul « # » par description, plus de « face(s) » ni de « reçoi(ven)t »', () => {
  for (const r of Runes.CATALOG) { for (const d of r.desc) assert.ok((d.match(/#/g) || []).length <= 1, `${r.id} : ${d}`); assert.ok(!/face\(s\)|\(ven\)/.test(r.desc[0]), r.id); }
  assert.match(Runes.get('sangfroid').desc[0], /en perd autant/);
  assert.match(Runes.get('alchimie').desc[0], /\(# fois\)/);
});

test('v12.15.1 Client Fidèle : +5 par achat ou relance, 10 fois au plus', () => {
  let r = mk(['client'], {gold: 900}), shop = Engine.openShop({...r, rng: 5}).shop;
  for (let k = 0; k < 14; k++) { const out = Engine.shopReroll(r, shop); r = out.run; shop = out.shop; }
  assert.equal(r.runes[0].n, Runes.CLIENT_CAP);
  assert.equal(total([{id: 'client', n: 10}]), 150);
});

test('v12.15.1 Poison : un critique du Poison nourrit Midas, Scalpel et Chat Noir', () => {
  const c = duel(mk(['venin', 'midas', 'scalpel', 'chatnoir'])); c.player.critChance = 1; c.enemy.poison = 10;
  const out = Engine.act(c, {type: 'endTurn'});
  assert.ok(out.events.find(e => e.t === 'poisonTick').crit);
  assert.equal(out.state.goldEarned, 7);
  assert.deepEqual(out.state.runes.slice(2, 4).map(r => r.n), [1, 1]);
});

test('v12.15.1 Boutique : poids des Épiques selon celles débloquées, prix des Épiques de 78 à 93 Or', () => {
  assert.deepEqual([Engine.epicW(6), Engine.epicW(15), Engine.epicW(24)], [4, 8, 12]);
  assert.deepEqual(Engine.shopWeights(Runes.starters()), [['common', 45], ['rare', 43], ['epic', 4]]);
  assert.deepEqual(Engine.shopWeights(Runes.CATALOG.map(r => r.id)).map(w => w[1]), [45, 43, 12]);
  const epics = Runes.CATALOG.filter(r => r.rarity === 'epic').map(r => Engine.runeCost({id: r.id}));
  assert.deepEqual([Math.min(...epics), Math.max(...epics)], [78, 93]);
  assert.equal(Runes.get('armure').rarity, 'common', 'Armure Vivante passe Commune');
  /* en début de jeu (6 Épiques), une Épique donnée sort moins souvent qu'une Rare donnée */
  let rare = 0, epic = 0;
  for (let seed = 1; seed <= 600; seed++) for (const it of Engine.openShop({...mk(), rng: seed}).shop.items) { if (it.id === 'torrent') rare++; if (it.id === 'vide') epic++; }
  assert.ok(epic < rare * 1.2, `Vide Fertile ${epic}, Torrent ${rare}`);
});

test('v12.15.1 Autel de sang : seulement les Épiques débloquées', () => {
  const unlocked = Runes.starters(), open = Runes.CATALOG.filter(r => r.rarity === 'epic' && unlocked.includes(r.id)).map(r => r.id);
  for (let seed = 1; seed <= 60; seed++) {
    let run = {...mk(), rng: seed, hp: 500}, ev = null;
    for (let k = 0; k < 40 && !(ev && ev.id === 'altar'); k++) { const out = Engine.rollEvent({...run, rng: seed * 31 + k}, unlocked); ev = out.event; run = {...run, rng: out.run.rng}; }
    if (!ev || ev.id !== 'altar') continue;
    assert.deepEqual(ev.epics.slice().sort(), open.slice().sort());
    const out = Engine.eventChoose(run, ev, 'sacrifice');
    if (out.result && !out.result.legend) assert.ok(open.includes(out.result.rune), out.result.rune);
  }
});

test('v12.15.1 Banquier : +5 Or par combat gagné ; Déferlante : 3 Lancers bonus par combat au plus', () => {
  const run = mk(['banquier']), c = duel(run);
  const after = Engine.finishCombat(run, {...c, over: 'win'});
  assert.equal(after.bank, 5);
  assert.equal(Engine.TUNE.surgeMax, 3);
  let f = duel(mk(['deferlante'])), surges = 0;
  for (let k = 0; k < 6; k++) { const out = launch(deal(f, ['epee', 'epee', 'epee', 'epee', 'or'])); surges += out.events.filter(e => e.t === 'surge').length; f = out.state; while (!f.over && f.thrown) { const more = launch(deal(f, ['or', 'bouclier', 'poison', 'surcharge', 'epee'])); f = more.state; } }
  assert.equal(surges, 3);
});
