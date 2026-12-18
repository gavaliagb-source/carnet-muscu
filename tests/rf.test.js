const test = require('node:test');
const assert = require('node:assert/strict');
const RF = require('../rf-engine.js');

/* Le Puits des Runes (12.212.0, 12.213.0) : jeu de cartes, règles pures */
const C = (r, s, x = {}) => ({id: 1000 + r * 10 + 'fgeo'.indexOf(s), r, s, ...x});
const ev = (cards, o) => RF.evalHand(cards, o).type;
/* Combat contrôlé : la main est exactement ces cartes */
function rig(cards, o = {}) {
  const run = RF.newRun({seed: 5, cls: o.cls || 'r'}); run.runes = o.runes || []; run.deck = cards.slice(); const f = RF.startFight(run);
  f.hand = cards.map(c => c.id); f.pile = []; f.sel = (o.sel || cards).map(c => c.id); if (o.mod) f.mod = o.mod; return {run, f};
}

test('une run : 52 cartes, 8 en main, 4 Frappes, 3 Défausses, 3 Vies', () => {
  const run = RF.newRun({seed: 7, cls: 'r'}), f = RF.startFight(run);
  assert.equal(run.deck.length, 52); assert.equal(f.hand.length, 8); assert.equal(f.pile.length, 44);
  assert.equal(f.hands, 4); assert.equal(f.discards, 5, 'Rôdeur et Paquet de Braise : +1 Défausse chacun'); assert.equal(run.lives, 3); assert.equal(f.foe.hp, 300);
  assert.equal(new Set(run.deck.map(c => c.s + c.r)).size, 52);
});
test('les mains de poker sont reconnues', () => {
  assert.equal(ev([C(5, 'f'), C(9, 'g')]), 'haute');
  assert.equal(ev([C(5, 'f'), C(5, 'g'), C(9, 'e')]), 'paire');
  assert.equal(ev([C(5, 'f'), C(5, 'g'), C(9, 'e'), C(9, 'o')]), 'double');
  assert.equal(ev([C(5, 'f'), C(5, 'g'), C(5, 'e')]), 'brelan');
  assert.equal(ev([C(5, 'f'), C(6, 'g'), C(7, 'e'), C(8, 'o'), C(9, 'f')]), 'suite');
  assert.equal(ev([C(14, 'f'), C(2, 'g'), C(3, 'e'), C(4, 'o'), C(5, 'f')]), 'suite', 'As bas');
  assert.equal(ev([C(10, 'f'), C(11, 'g'), C(12, 'e'), C(13, 'o'), C(14, 'f')]), 'suite', 'As haut');
  assert.equal(ev([C(2, 'f'), C(6, 'f'), C(9, 'f'), C(11, 'f'), C(13, 'f')]), 'couleur');
  assert.equal(ev([C(5, 'f'), C(5, 'g'), C(5, 'e'), C(9, 'o'), C(9, 'f')]), 'full');
  assert.equal(ev([C(5, 'f'), C(5, 'g'), C(5, 'e'), C(5, 'o')]), 'carre');
  assert.equal(ev([C(5, 'f'), C(6, 'f'), C(7, 'f'), C(8, 'f'), C(9, 'f')]), 'qflush');
  assert.equal(ev([C(5, 'f'), C(6, 'g'), C(7, 'e'), C(8, 'o')], {four: true}), 'suite', 'Quatre doigts');
  assert.equal(ev([C(3, 'f'), C(5, 'g'), C(6, 'e'), C(8, 'o'), C(9, 'f')], {gap: true}), 'suite', 'Raccourci');
  assert.equal(ev([C(2, 'f'), C(6, 'e'), C(9, 'f'), C(11, 'e'), C(13, 'f')], {smear: true}), 'couleur', 'Alliage');
});
test('seules les cartes de la main comptent ; dégâts = points × multi', () => {
  const a = C(5, 'f'), b = C(5, 'g'), c = C(13, 'e'), {run, f} = rig([a, b, c]);
  const r = RF.score(run, f); assert.equal(r.type, 'paire'); assert.deepEqual(r.scoring, [a.id, b.id]);
  assert.equal(r.ch, 10 + 5 + 5); assert.equal(r.mu, 2); assert.equal(r.dmg, 40);
});
test('niveaux de main : un Grimoire monte la Paire', () => {
  const {run, f} = rig([C(14, 'f'), C(14, 'g')]); RF.useCons(run, 'g_paire', []);
  const r = RF.score(run, f); assert.equal(r.lv, 2); assert.equal(r.ch, 25 + 22); assert.equal(r.mu, 3);
});
test('Runes : + multi puis × multi, de gauche à droite', () => {
  const a = C(14, 'f'), b = C(14, 'g'), {run, f} = rig([a, b], {runes: ['duo', 'fureur']});
  assert.equal(RF.score(run, f).mu, 2 * 2 + 4, '× avant + : moins fort');
  run.runes = ['fureur', 'duo']; assert.equal(RF.score(run, f).mu, (2 + 4) * 2, '+ avant × : plus fort');
  run.runes = ['miroir', 'duo']; assert.equal(RF.score(run, f).mu, 2 * 2 * 2, 'le Miroir copie sa voisine');
});
test('améliorations : Verre ×2, Acier gardé ×1,5, Pierre +50, sceau rouge compte deux fois', () => {
  const a = C(9, 'f', {en: 'verre'}), b = C(9, 'g', {sc: 'rouge'}), s = C(13, 'o', {en: 'acier'}), p = C(2, 'e', {en: 'pierre'});
  const {run, f} = rig([a, b, s, p], {sel: [a, b, p]});
  const r = RF.score(run, f); assert.equal(r.type, 'paire');
  assert.equal(r.ch, 10 + 9 + 9 + 9 + 50); assert.equal(r.mu, 2 * 2 * 1.5);
});
test('jouer : l’ennemi perd des PV, nouvelles cartes piochées ; victoire = Or', () => {
  const run = RF.newRun({seed: 11, cls: 'r'}), f = RF.startFight(run); f.sel = f.hand.slice(0, 1);
  const hp = f.foe.hp, res = RF.play(run, f); assert.ok(res.dmg > 0); assert.equal(f.foe.hp, hp - res.dmg); assert.equal(f.hand.length, 8); assert.equal(f.hands, 3);
  f.foe.hp = 1; f.sel = f.hand.slice(0, 1); const g = run.gold, r2 = RF.play(run, f); assert.ok(r2.win); assert.equal(run.gold, g + 3 + 2 + 0);
});
test('défausser : remplace les cartes, une Défausse de moins', () => {
  const run = RF.newRun({seed: 12}), f = RF.startFight(run), out = f.hand.slice(0, 3); f.sel = out.slice();
  assert.ok(RF.discard(run, f)); assert.equal(f.discards, 3); assert.equal(f.hand.length, 8); assert.ok(out.every(id => !f.hand.includes(id)));
});
test('l’ennemi survit aux 4 Frappes : une Vie perdue ; plus de Vies = fin', () => {
  const run = RF.newRun({seed: 13, cls: 'r'}), f = RF.startFight(run); f.foe.hp = f.foe.max = 1e9;
  for (let k = 0; k < 4; k++) { f.sel = f.hand.slice(0, 1); RF.play(run, f); }
  assert.equal(f.over, 'fail'); assert.equal(run.lives, 2); assert.equal(run.over, null);
  run.lives = 1; RF.next(run); RF.leaveShop(run); const f2 = RF.startFight(run); f2.foe.hp = 1e9; for (let k = 0; k < 4; k++) { f2.sel = f2.hand.slice(0, 1); RF.play(run, f2); }
  assert.equal(run.over, 'lose');
});
test('règles de Boss : la Psyché, l’Œil, un élément neutralisé', () => {
  const a = C(5, 'f'), b = C(5, 'g'), {run, f} = rig([a, b], {mod: 'psyche'}); assert.equal(RF.canPlay(run, f).ok, false);
  f.mod = 'oeil'; f.used = ['paire']; assert.equal(RF.canPlay(run, f).why, 'oeil');
  f.mod = 'mf'; f.used = []; const r = RF.score(run, f); assert.equal(r.ch, 10 + 5); assert.ok(r.ev.some(e => e.t === 'dead'));
});
test('le Boss est connu d’avance et change à chaque Profondeur', () => {
  const run = RF.newRun({seed: 21}), b1 = run.boss; run.kind = 2; const f = RF.startFight(run); assert.equal(f.mod, b1.mod); assert.equal(f.foe.id, b1.foe);
  RF.next(run); assert.equal(run.ante, 2); assert.equal(run.boss.ante, 2);
});
test('boutique : acheter, vendre, paquets, consommables', () => {
  const run = RF.newRun({seed: 31}); run.gold = 99; RF.next(run); const s = run.shop;
  assert.equal(s.items.length, 2); assert.equal(s.packs.length, 2);
  s.items[0] = {t: 'rune', id: 'fureur', p: 2}; assert.equal(RF.buy(run, 0), 'ok'); assert.deepEqual(run.runes, ['fureur']);
  s.items[1] = {t: 'cons', id: 'p_ermite', p: 3}; assert.equal(RF.buy(run, 1), 'ok'); const g = run.gold; assert.equal(RF.consUse(run, 0), 'ok'); assert.equal(run.gold, g + 20);
  s.packs[0] = {k: 'pc', p: 4}; assert.equal(RF.openPack(run, 0), 'ok'); assert.equal(run.pack.opts.length, 3); assert.equal(RF.packPick(run, 0), 'ok'); assert.equal(run.deck.length, 53);
  s.packs[1] = {k: 'pp', p: 4}; RF.openPack(run, 1); run.pack.opts = ['p_verre']; run.pack.sel = [run.pack.hand[0]]; assert.equal(RF.packPick(run, 0), 'ok'); assert.equal(RF.cardOf(run, run.deck.find(c => c.en === 'verre').id).en, 'verre');
  assert.equal(RF.sell(run, 0), 1); assert.equal(run.runes.length, 0);
});
test('sauter un combat donne son Tag ; le Boss ne se saute pas', () => {
  const run = RF.newRun({seed: 41}); assert.equal(run.phase, 'select'); run.tags = ['econ', 'jongle']; run.gold = 10;
  assert.equal(RF.skip(run), 'econ'); assert.equal(run.gold, 20); assert.equal(run.kind, 1);
  assert.equal(RF.skip(run), 'jongle'); assert.equal(run.kind, 2); assert.equal(RF.skip(run), null, 'pas de saut pour le Boss');
  const f = RF.startFight(run); assert.equal(f.size, RF.TUNE.handSize + 3, 'Tag de jonglerie : +3 cartes');
  const r2 = RF.newRun({seed: 42}); r2.tags = ['double', 'rare']; RF.skip(r2); RF.skip(r2); RF.next(r2); assert.equal(r2.shop.items.filter(o => o.free).length, 2, 'Tag double : deux Runes rares gratuites');
  const r3 = RF.newRun({seed: 43}); r3.tags = ['runes', 'econ']; RF.skip(r3); assert.ok(RF.nextFreePack(r3)); assert.equal(r3.pack.k, 'pr');
});
test('bons : achetés une fois, effet permanent', () => {
  const run = RF.newRun({seed: 51, cls: 'r'}); run.gold = 50; RF.next(run); assert.equal(run.vOffer.length, 1);
  run.vOffer = ['frappe']; assert.equal(RF.buyVouch(run, 0), 'ok'); assert.equal(run.gold, 40);
  RF.leaveShop(run); assert.equal(RF.startFight(run).hands, 5);
  const r2 = RF.newRun({seed: 52}); r2.vo = ['rabais']; assert.equal(RF.price(r2, 8), 6);
});
test('paquets de départ et mises', () => {
  assert.equal(RF.newRun({seed: 1, deck: 'damier'}).deck.filter(c => c.s === 'f').length, 26);
  assert.equal(RF.newRun({seed: 1, deck: 'depouille'}).deck.length, 40);
  assert.equal(RF.newRun({seed: 1, deck: 'or'}).gold, 14);
  assert.equal(RF.newRun({seed: 1, deck: 'colosse'}).hl.carre.lv, 3);
  assert.equal(RF.newRun({seed: 1, stake: 4}).lives, 2);
  assert.ok(RF.hpOf(3, 0, 5) > RF.hpOf(3, 0, 0));
  assert.equal(RF.unlocked('braise', {}), true); assert.equal(RF.unlocked('givre', {gym: 4}), false); assert.equal(RF.unlocked('givre', {gym: 5}), true);
});
test('le dernier Boss raté se recommence', () => {
  const run = RF.newRun({seed: 61, cls: 'r'}); run.ante = RF.TUNE.antes; run.kind = 2; const f = RF.startFight(run); f.foe.hp = 1e9; f.hands = 1; f.sel = f.hand.slice(0, 1); RF.play(run, f);
  assert.equal(run.over, null); assert.equal(run.retry, 1); RF.next(run); assert.equal(run.kind, 2); assert.equal(run.ante, RF.TUNE.antes);
});
test('toutes les Runes se calculent sans erreur, textes en deux langues', () => {
  for (const id of Object.keys(RF.RUNES)) {
    const run = RF.newRun({seed: 2}), f = RF.startFight(run); run.runes = [id, 'fureur']; f.sel = f.hand.slice(0, 5);
    const d = RF.RUNES[id].d(run); assert.equal(d.length, 2); assert.ok(d[0] && d[1], id);
    assert.ok(Number.isFinite(RF.score(run, f).dmg), id); RF.play(run, f);
  }
  for (const id of Object.keys(RF.CONS)) { const d = RF.CONS[id].d({runes: []}); assert.ok(d[0] && d[1], id); }
});
test('équilibrage : un bot simple passe la Profondeur 3 mais gagne rarement', () => {
  let win = 0, deep = 0; const N = 24;
  for (let s = 1; s <= N; s++) { const r = RF.botRun(s * 131); if (r.win) win++; if (r.ante >= 4) deep++; }
  assert.ok(win / N < .3, 'trop facile : ' + win); assert.ok(deep / N > .5, 'trop dur : ' + deep);
});
