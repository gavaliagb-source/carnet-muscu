const test = require('node:test');
const assert = require('node:assert/strict');
const RF = require('../rf-engine.js');

/* Le Puits des Runes (12.212.0, 12.213.0 ; 12.217.0 : le duel, PV du héros, riposte de l'ennemi, Résonances, Parade) : règles pures */
const C = (r, s, x = {}) => ({id: 1000 + r * 10 + 'fgeo'.indexOf(s), r, s, ...x});
const ev = (cards, o) => RF.evalHand(cards, o).type;
/* Combat contrôlé : la main est exactement ces cartes */
function rig(cards, o = {}) {
  const run = RF.newRun({seed: 5, cls: o.cls || 'r'}); run.runes = o.runes || []; run.deck = cards.slice(); const f = RF.startFight(run);
  f.hand = cards.map(c => c.id); f.pile = []; f.sel = (o.sel || cards).map(c => c.id); if (o.mod) f.mod = o.mod; return {run, f};
}

test('une run : 52 cartes, 8 en main, 4 Frappes, 3 Défausses, 100 PV', () => {
  const run = RF.newRun({seed: 7, cls: 'r'}), f = RF.startFight(run);
  assert.equal(run.deck.length, 52); assert.equal(f.hand.length, 8); assert.equal(f.pile.length, 44);
  assert.equal(f.hands, 4); assert.equal(f.discards, 5, 'Rôdeur et Paquet de Braise : +1 Défausse chacun'); assert.equal(run.hp, 100); assert.equal(run.hpMax, 100); assert.equal(f.foe.hp, 300); assert.equal(f.foe.el, 'o', 'Catacombes : ennemis d’Ombre'); assert.equal(f.foe.atk, 4);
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
test('l’ennemi survit aux 4 Frappes : il riposte, coup dans le dos, on fuit ; à 0 PV la run finit', () => {
  const run = RF.newRun({seed: 13, cls: 'r'}), f = RF.startFight(run); f.foe.hp = f.foe.max = 1e9; f.foe.plan = ['atk', 'guard', 'atk'];
  f.sel = f.hand.slice(0, 1); assert.deepEqual(RF.intent(run, f), {t: 'atk', raw: 4, v: 4}); const r1 = RF.play(run, f);
  assert.deepEqual(r1.foe.steps, [{t: 'atk', raw: 4, v: 4}]); assert.equal(run.hp, 96);
  f.sel = f.hand.slice(0, 1); RF.play(run, f); assert.equal(f.foe.armor, Math.round(1e9 * RF.TUNE.armor), 'Carapace'); assert.equal(run.hp, 96);
  f.sel = f.hand.slice(0, 1); const r3 = RF.play(run, f); assert.equal(r3.hit, 0, 'la Carapace absorbe la Frappe'); assert.ok(r3.armor > 0); assert.equal(f.foe.armor, 0); assert.equal(run.hp, 92);
  assert.equal(RF.intent(run, f).t, 'flee', 'dernière Frappe : coup dans le dos annoncé'); assert.equal(RF.intent(run, f).v, 50, '50 % de la vie max');
  f.sel = f.hand.slice(0, 1); const r4 = RF.play(run, f); assert.equal(r4.foe.steps[0].t, 'flee'); assert.equal(run.hp, 42);
  assert.equal(f.over, 'fail'); assert.ok(r4.fail); assert.equal(run.over, null); assert.equal(f.hits, 3);
  run.hp = 3; RF.next(run); RF.leaveShop(run); const f2 = RF.startFight(run); f2.foe.hp = 1e9; f2.foe.plan = ['atk']; f2.sel = f2.hand.slice(0, 1); const d = RF.play(run, f2);
  assert.ok(d.dead); assert.equal(run.hp, 0); assert.equal(run.over, 'lose');
});
test('Résonance : 3 cartes jouées du même élément, qu’elles comptent ou non', () => {
  const a = C(5, 'f'), b = C(5, 'g'), k1 = C(9, 'f'), k2 = C(12, 'f'), {run, f} = rig([a, b, k1, k2]);
  f.foe.hp = f.foe.max = 1e6; f.foe.plan = ['guard'];
  const rs = RF.resoOf(run, f); assert.equal(rs.el, 'f'); assert.equal(rs.n, 3); assert.equal(rs.tier, 0); assert.equal(rs.weak, false); assert.equal(rs.immune, false);
  assert.equal(RF.score(run, f).type, 'paire', 'les cartes en plus ne changent pas la main');
  const res = RF.play(run, f); assert.equal(res.fx.el, 'f'); assert.equal(res.fx.v, Math.round(res.dmg * .15), 'Brûlure : 15 % des dégâts');
  assert.deepEqual(res.foe.steps[0], {t: 'burn', v: res.fx.v}, 'elle brûle avant son action'); assert.equal(f.foe.hp, 1e6 - res.dmg - res.fx.v); assert.equal(f.foe.burn, 0);
  assert.equal(RF.resoOf(run, f, [a.id]), null);
});
test('Faiblesse et résistance : la Foudre perce l’Ombre, l’Ombre ne draine pas l’Ombre', () => {
  const cs = [C(5, 'e'), C(5, 'g'), C(9, 'e'), C(12, 'e')], {run, f} = rig(cs); f.foe.hp = f.foe.max = 1e6; f.foe.plan = ['guard']; f.foe.armor = 50;
  const r = RF.score(run, f); assert.equal(r.reso.weak, true); assert.equal(r.mu, 2 * 1.2); assert.equal(r.ev[r.ev.length - 1].t, 'weak');
  const d0 = f.discards, res = RF.play(run, f); assert.equal(f.discards, d0 + 1, 'Surcharge : +1 Défausse'); assert.equal(res.pierce, 1); assert.equal(res.hit, res.dmg, 'la Foudre traverse la Carapace');
  const os = [C(3, 'o'), C(4, 'o'), C(8, 'o'), C(2, 'f')], g = rig(os); g.run.hp = 50; g.f.foe.hp = g.f.foe.max = 1e6; g.f.foe.plan = ['guard'];
  assert.equal(RF.resoOf(g.run, g.f).immune, true); const r2 = RF.play(g.run, g.f); assert.equal(r2.fx, undefined); assert.equal(g.run.hp, 50);
  g.f.foe.el = 'f'; g.f.hand = os.map(c => c.id); g.f.sel = g.f.hand.slice(); const r3 = RF.play(g.run, g.f); assert.equal(r3.fx.v, 3); assert.equal(g.run.hp, 53, 'Drain : +3 PV');
  assert.equal(RF.weakOf('o'), 'e'); assert.equal(RF.weakOf('g'), 'f'); assert.equal(RF.weakOf('f'), 'o'); assert.equal(RF.weakOf('e'), 'g');
});
test('Rempart et Parade : une attaque bloquée en partie ou en entier', () => {
  const cs = [C(5, 'g'), C(6, 'g'), C(9, 'g'), C(12, 'g'), C(2, 'f')], {run, f} = rig(cs, {sel: cs.slice(0, 4)}); f.foe.hp = f.foe.max = 1e6; f.foe.plan = ['atk']; f.foe.atk = 10; f.foe.el = 'f';
  const r = RF.play(run, f); assert.equal(r.fx.el, 'g'); assert.equal(r.fx.v, 60, '4 cartes de Givre : bloque 60 %'); assert.deepEqual(r.foe.steps[0], {t: 'atk', raw: 10, block: 6, v: 4}); assert.equal(run.hp, 96); assert.equal(f.shield, 0);
  assert.equal(RF.parade(run, f), true); assert.equal(RF.intent(run, f).v, 0); assert.equal(RF.parade(run, f), true, 'on peut la reprendre'); assert.equal(f.pUsed, 0); RF.parade(run, f);
  f.sel = [cs[4].id]; const r2 = RF.play(run, f); assert.equal(r2.foe.steps[0].parade, 1); assert.equal(run.hp, 96); assert.equal(RF.parade(run, f), false, 'une seule Parade par combat');
});
test('Runes du duel : Os du héros, Égide, Épines, Rancune, Berserker, Prisme', () => {
  const mk = runes => { const cs = [C(5, 'f'), C(7, 'g'), C(9, 'e')], o = rig(cs, {runes, sel: [cs[0]]}); o.f.foe.hp = o.f.foe.max = 1000; o.f.foe.plan = ['atk']; o.f.foe.atk = 20; return o; };
  let o = mk(['os']); o.run.hp = 5; RF.play(o.run, o.f); assert.equal(o.run.hp, 10); assert.equal(o.run.over, null); assert.deepEqual(o.run.runes, []);
  o = mk(['egide']); RF.play(o.run, o.f); assert.equal(o.run.hp, 85);
  o = mk(['epines']); const r = RF.play(o.run, o.f); assert.equal(r.foe.steps[0].thorns, 80); assert.equal(o.f.foe.hp, 1000 - r.dmg - 80);
  o = mk(['rancune']); RF.play(o.run, o.f); o.f.sel = [o.f.hand[0]]; assert.equal(RF.score(o.run, o.f).mu, 1 + 8);
  o = mk(['berserker']); o.run.hp = 50; assert.equal(RF.score(o.run, o.f).mu, 2);
  const cs = [C(5, 'f'), C(7, 'f'), C(9, 'e')], p = rig(cs, {runes: ['prisme'], sel: cs.slice(0, 2)}); assert.equal(RF.resoOf(p.run, p.f).n, 3);
  const q = rig(cs, {runes: ['catalyseur', 'prisme'], sel: cs.slice(0, 2)}); assert.equal(RF.score(q.run, q.f).mu, 1.5);
});
test('aucune main jouable : on peut fuir', () => {
  const a = C(5, 'f'), b = C(5, 'g'), {run, f} = rig([a, b], {mod: 'psyche'}); f.discards = 0;
  assert.equal(RF.stuck(run, f), true); const r = RF.retreat(run, f); assert.equal(r.foe.steps[0].t, 'flee'); assert.equal(f.over, 'fail'); assert.equal(run.hp, 100 - 50);
  const g = rig([a, b]); assert.equal(RF.stuck(g.run, g.f), false);
});
test('se soigner : Feu de camp, Cœur de fer, Tag de soin, Boss vaincu', () => {
  const run = RF.newRun({seed: 71, cls: 'g'}); run.hp = 40; run.gold = 30; RF.next(run);
  assert.equal(run.shop.rest.p, 3); assert.equal(RF.rest(run), 'ok'); assert.equal(run.hp, 40 + RF.TUNE.rest); assert.equal(run.gold, 27); assert.equal(RF.rest(run), 'no', 'une fois par boutique');
  run.vOffer = ['coeur']; assert.equal(RF.buyVouch(run, 0), 'ok'); assert.equal(run.hpMax, 125); assert.equal(run.hp, 40 + RF.TUNE.rest + 25);
  RF.leaveShop(run); run.tags = ['soin', 'econ']; run.kind = 0; const h0 = run.hp; RF.skip(run); assert.ok(run.hp > h0 && run.hp <= 125, 'Tag de soin');
  run.hp = 50; run.kind = 2; const f = RF.startFight(run); f.foe.hp = 1; f.sel = f.hand.slice(0, 1); const r = RF.play(run, f); assert.equal(r.win.heal, 25); assert.equal(run.hp, 75);
  assert.equal(RF.newRun({seed: 1, cls: 's'}).hpMax, 125); assert.equal(RF.newRun({seed: 1, forme: 9}).hpMax, 109); assert.equal(RF.newRun({seed: 1, forme: 99}).hpMax, 115);
});
test('Paquet de Parchemins : la main se range, le Reflet suit l’ordre de la main', () => {
  const run = RF.newRun({seed: 81}); run.gold = 50; RF.next(run); run.shop.packs[0] = {k: 'pp', p: 4}; RF.openPack(run, 0); const P = run.pack; P.opts = ['p_mort'];
  const [x, y] = P.hand, cx = RF.cardOf(run, x), cy = RF.cardOf(run, y), ry = cy.r, sy = cy.s; P.sel = [y, x];
  RF.packMove(run, x, 1); assert.deepEqual(P.hand.slice(0, 2), [y, x]); assert.equal(RF.packPick(run, 0), 'ok');
  assert.equal(cy.r, cx.r); assert.equal(cy.s, cx.s, 'la carte de gauche (y) est devenue une copie de celle de droite (x)'); assert.ok(ry !== undefined && sy);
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
  assert.equal(RF.newRun({seed: 1, stake: 4}).hpMax, 75);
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
test('Bons : jamais la même famille deux Profondeurs de suite (12.219.0)', () => {
  for (let seed = 1; seed <= 40; seed++) {
    const run = RF.newRun({seed, cls: 'r'}); let prev = null;
    for (let a = 1; a <= 8; a++) {
      run.ante = a; RF.newShop(run); const k = run.vOffer[0]; assert.ok(k, 'un Bon par Profondeur');
      const fam = k.replace(/2$/, ''); assert.notEqual(fam, prev, `graine ${seed}, Profondeur ${a} : ${k} après ${prev}`);
      prev = fam; run.gold = 99; run.shop = {items: [], packs: []}; if (seed % 2) RF.buyVouch(run, 0);
    }
  }
  /* l'Autel acheté : le Grand autel n'arrive pas à la Profondeur d'après */
  const run = RF.newRun({seed: 3, cls: 'r'}); run.vo.push('slot'); run.vAnte = 1; run.vNow = ['slot']; run.ante = 2; RF.newShop(run);
  assert.notEqual(run.vOffer[0], 'slot2');
});
test('boutique : jamais deux fois la même Rune, ni une Rune qu’on a déjà (12.219.0)', () => {
  for (let seed = 1; seed <= 60; seed++) {
    const run = RF.newRun({seed, cls: 'r'}); run.vo.push('vitrine', 'vitrine2'); run.runes = ['fureur', 'glace']; run.qt = ['rare', 'peu'];
    const s = run.shop = RF.newShop(run), ids = s.items.map(o => o.id);
    assert.equal(new Set(ids).size, ids.length, 'offres toutes différentes : ' + ids.join()); assert.ok(!ids.some(i => run.runes.includes(i)));
    s.packs[0] = {k: 'pr', p: 0}; RF.openPack(run, 0);
    assert.ok(!run.pack.opts.some(i => ids.includes(i) || run.runes.includes(i)), 'le Paquet de Runes n’offre pas ce que la vitrine vend déjà');
  }
  const run = RF.newRun({seed: 2, cls: 'r'}); run.runes = ['fureur']; run.gold = 50; run.shop = {items: [{t: 'rune', id: 'fureur', p: 1}], packs: []};
  assert.equal(RF.buy(run, 0), 'no', 'une vieille boutique ne peut pas donner un double'); assert.deepEqual(run.runes, ['fureur']);
});
test('Runes sans effet : le Voleur, une règle de Boss, un Miroir sans voisine (12.219.0)', () => {
  const cards = [C(13, 'g'), C(12, 'g'), C(9, 'g'), C(6, 'f'), C(3, 'o')];
  let {run, f} = rig(cards, {runes: ['fureur', 'glace', 'agate'], mod: 'voleur'});
  assert.deepEqual(RF.runeOff(run, f), {agate: 'voleur'});
  RF.moveRune(run, 0, 2); assert.deepEqual(RF.runeOff(run, f), {fureur: 'voleur'}, 'on choisit celle qu’il bloque en la mettant à droite');
  ({run, f} = rig(cards, {runes: ['fureur', 'glace', 'agate', 'couronne', 'miroir'], mod: 'mg'}));
  assert.deepEqual(RF.runeOff(run, f), {glace: 'deb', agate: 'deb', miroir: 'copy'}, 'le Dégel : les Runes de Givre ; le Miroir n’a rien à sa droite');
  ({run, f} = rig(cards, {runes: ['cerveau', 'miroir', 'couronne', 'baron'], mod: 'masque'}));
  assert.deepEqual(RF.runeOff(run, f), {cerveau: 'copy', miroir: 'deb', couronne: 'deb', baron: 'deb'}, 'le Sans-Visage : les Runes de figures, et le Miroir qui en copie une');
  assert.deepEqual(RF.runeOff(run, null), {cerveau: 'copy'}, 'hors combat : seulement ce qui ne copie rien');
  ({run, f} = rig(cards, {runes: ['alliage', 'braise'], mod: 'me'}));
  assert.deepEqual(RF.runeOff(run, f), {braise: 'deb'}, 'Alliage : Feu et Foudre ne font qu’un, la Terre éteint aussi la Braise');
  /* la Rune que le Voleur bloque ne fait plus rien du tout : ni dans le calcul, ni ses soins */
  ({run, f} = rig([C(5, 'f'), C(9, 'g'), C(2, 'o'), C(3, 'e'), C(7, 'f')], {runes: ['fureur', 'sangsue'], sel: [C(5, 'f')], mod: 'voleur'})); f.foe.hp = f.foe.max = 1e9; run.hp = 50;
  assert.equal(RF.play(run, f).heal, 0); RF.moveRune(run, 1, 0); f.sel = [C(9, 'g').id]; assert.equal(RF.play(run, f).heal, 2, 'mise à gauche, la Sangsue soigne de nouveau');
});
test('une carte recomptée dit qui la fait recompter ; valeur du moment des Runes ; le Glaçon fond (12.219.0)', () => {
  const cards = [C(13, 'g'), C(13, 'f', {sc: 'rouge'}), C(4, 'o')];
  let {run, f} = rig(cards, {runes: ['fureur', 'couronne', 'ouroboros'], sel: cards.slice(0, 2)});
  const by = RF.score(run, f).ev.filter(e => e.t === 'card' && e.re).map(e => e.id + ':' + e.by);
  assert.deepEqual(by, [cards[0].id + ':1', cards[0].id + ':2', cards[1].id + ':-1', cards[1].id + ':1', cards[1].id + ':2'], 'place de la Rune, -1 pour le Sceau rouge');
  run.rv = {diligence: 4, glacon: 3, sang: 2}; run.runes = ['diligence', 'glacon', 'sang', 'fureur'];
  assert.deepEqual(run.runes.map(id => RF.RUNES[id].tag ? RF.RUNES[id].tag(run).join('') : ''), ['+4', '+85', '×2', '']);
  ({run, f} = rig([C(5, 'f'), C(9, 'g'), C(2, 'o'), C(3, 'e')], {runes: ['glacon'], sel: [C(5, 'f')]})); f.foe.hp = f.foe.max = 1e9; f.hands = 3; run.rv = {glacon: 19};
  const res = RF.play(run, f); assert.deepEqual(res.gone, ['glacon']); assert.deepEqual(run.runes, [], 'fondu : il part au lieu de rester à +0');
});
test('glisser pour acheter : canBuy annonce le vrai résultat, sans rien changer (12.224.0)', () => {
  const mk = (gold, o = {}) => { const run = RF.newRun({seed: 31}); RF.next(run); run.gold = gold; run.runes = o.runes || []; run.cons = o.cons || []; run.shop.items = [{t: 'rune', id: 'devin', p: 6}, {t: 'cons', id: 'p_verre', p: 3}]; run.shop.packs = [{k: 'pr', p: 5}]; run.vOffer = ['disc']; return run; };
  const snap = run => JSON.stringify([run.gold, run.runes, run.cons, run.vo, run.shop.items, run.shop.packs, run.vOffer]);
  /* tout est possible avec de l'Or et de la place : canBuy ne touche à rien, puis chaque achat rend « ok » */
  let run = mk(40); const before = snap(run);
  assert.deepEqual([RF.canBuy(run, 'item', 0), RF.canBuy(run, 'item', 1), RF.canBuy(run, 'pack', 0), RF.canBuy(run, 'vouch', 0)], ['ok', 'ok', 'ok', 'ok']); assert.equal(snap(run), before);
  assert.equal(RF.buy(run, 0), 'ok'); assert.equal(RF.canBuy(run, 'item', 0), 'no', 'déjà vendu'); assert.equal(RF.buy(run, 1), 'ok'); assert.equal(RF.buyVouch(run, 0), 'ok'); assert.equal(RF.openPack(run, 0), 'ok');
  assert.deepEqual([run.runes, run.cons, run.vo, run.gold], [['devin'], ['p_verre'], ['disc'], 40 - 6 - 3 - RF.price(run, RF.TUNE.vouch) - 5]);
  /* pas assez d'Or : le même refus des deux côtés, et rien n'est pris */
  run = mk(2);
  for (const [kind, i, fn] of [['item', 0, RF.buy], ['item', 1, RF.buy], ['pack', 0, RF.openPack], ['vouch', 0, RF.buyVouch]]) { assert.equal(RF.canBuy(run, kind, i), 'gold'); assert.equal(fn(run, i), 'gold'); }
  assert.deepEqual([run.gold, run.runes.length, run.cons.length, run.vo.length], [2, 0, 0, 0]);
  /* places pleines, Rune déjà possédée, indice inconnu */
  run = mk(40, {runes: Object.keys(RF.RUNES).filter(id => id !== 'devin').slice(0, RF.slots(mk(40)))}); assert.equal(RF.canBuy(run, 'item', 0), 'full'); assert.equal(RF.buy(run, 0), 'full');
  run = mk(40); run.cons = Array.from({length: RF.consSlots(run)}, () => 'p_or'); assert.equal(RF.canBuy(run, 'item', 1), 'cfull'); assert.equal(RF.buy(run, 1), 'cfull');
  run = mk(40, {runes: ['devin']}); assert.equal(RF.canBuy(run, 'item', 0), 'no'); assert.equal(RF.canBuy(run, 'item', 9), 'no'); assert.equal(RF.canBuy(run, 'pack', 9), 'no'); assert.equal(RF.canBuy(run, 'vouch', 9), 'no');
  delete run.shop; assert.equal(RF.canBuy(run, 'item', 0), 'no');
});

test('images des Runes : chaque Rune a son fichier, aucun fichier en trop (12.221.0)', () => {
  const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..');
  const ui = fs.readFileSync(path.join(root, 'rf-ui.js'), 'utf8'), m = ui.match(/RNOART = new Set\(([^)]*)\)/);
  assert.ok(m, 'liste RNOART trouvée dans rf-ui.js');
  /* RNOART = les Runes ajoutées avant leur image (vide, ou un tableau d'ids) */
  const none = m[1].trim() ? JSON.parse(m[1].replace(/'/g, '"')) : [];
  const files = fs.readdirSync(path.join(root, 'assets', 'rf', 'runes')).filter(f => f.endsWith('.webp')).map(f => f.slice(0, -5)).sort();
  assert.deepEqual(none.filter(id => !RF.RUNES[id]), [], 'RNOART ne nomme que des Runes qui existent');
  assert.deepEqual(Object.keys(RF.RUNES).filter(id => !none.includes(id)).sort(), files, 'une image par Rune, pas une de plus');
  files.forEach(id => assert.ok(fs.statSync(path.join(root, 'assets', 'rf', 'runes', id + '.webp')).size > 1500, id + ' : fichier vide ou abîmé'));
});
test('images des Parchemins, Grimoires, Bons, Tags, Paquets et du Feu de camp : une par id, aucune en trop (12.228.0)', () => {
  const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..');
  const ui = fs.readFileSync(path.join(root, 'rf-ui.js'), 'utf8'), m = ui.match(/ANOART = new Set\(([^)]*)\)/);
  assert.ok(m, 'liste ANOART trouvée dans rf-ui.js');
  /* ANOART = les ids ajoutés avant leur image (vide, ou un tableau de « famille/id ») */
  const none = m[1].trim() ? JSON.parse(m[1].replace(/'/g, '"')) : [], FAM = {cons: RF.CONS, bons: RF.VOUCH, tags: RF.TAGS, packs: RF.PACKS};
  assert.deepEqual(none.filter(k => k !== 'feu' && !(FAM[k.split('/')[0]] || {})[k.split('/')[1]]), [], 'ANOART ne nomme que des ids qui existent');
  Object.keys(FAM).forEach(fam => {
    const dir = path.join(root, 'assets', 'rf', fam), files = fs.readdirSync(dir).filter(f => f.endsWith('.webp')).map(f => f.slice(0, -5)).sort();
    assert.deepEqual(Object.keys(FAM[fam]).filter(id => !none.includes(fam + '/' + id)).sort(), files, fam + ' : une image par id, pas une de plus');
    files.forEach(id => assert.ok(fs.statSync(path.join(dir, id + '.webp')).size > 1500, fam + '/' + id + ' : fichier vide ou abîmé'));
  });
  if (!none.includes('feu')) assert.ok(fs.statSync(path.join(root, 'assets', 'rf', 'feu.webp')).size > 1500, 'feu.webp');
  /* le service worker garde les images : l'adresse porte la version AV */
  assert.match(ui, /picUrl = k => `assets\/rf\/\$\{k\}\.webp\?v=\$\{AV\}`/);
});
test('équilibrage comme Balatro : vie des ennemis de Balatro, un bot simple tombe vers la Profondeur 5 et gagne rarement', () => {
  assert.deepEqual(RF.TUNE.hp, [0, 300, 800, 2000, 5000, 11000, 20000, 35000, 50000]); assert.deepEqual(RF.TUNE.kindMul, [1, 1.5, 2]);
  assert.deepEqual([RF.TUNE.hands, RF.TUNE.discards, RF.TUNE.handSize], [4, 3, 8]);
  let win = 0, deep = 0, end = 0; const N = 24;
  for (let s = 1; s <= N; s++) { const r = RF.botRun(s * 131); if (r.win) win++; if (r.ante >= 4) deep++; if (r.ante >= 8) end++; }
  assert.ok(win / N <= .15, 'trop facile : ' + win); assert.ok(end / N <= .3, 'trop facile, Profondeur 8 : ' + end); assert.ok(deep / N > .5, 'trop dur : ' + deep);
});
test('combat perdu : le coup dans le dos prend une part de la vie max (50, 60, 80 %)', () => {
  [0, 1, 2].forEach(kind => {
    const run = RF.newRun({seed: 9, cls: 'r'}); run.ante = 2; run.kind = kind; const f = RF.startFight(run); f.foe.hp = f.foe.max = 1e9; f.hands = 1;
    const it = RF.intent(run, f); assert.equal(it.t, 'flee'); assert.ok(it.raw >= Math.round(run.hpMax * RF.TUNE.fleeHp[kind]), kind + ' : ' + it.raw);
    const hp = run.hp; f.sel = f.hand.slice(0, 1); RF.play(run, f); assert.ok(hp - run.hp >= Math.round(run.hpMax * RF.TUNE.fleeHp[kind]) - 1 || run.hp === 0, 'dégâts ' + (hp - run.hp));
  });
});

test('défis : chaque défi vise une Rune Rare ou Légendaire, et une Rune bloquée ne sort ni en Boutique ni dans un Paquet', () => {
  const ids = Object.keys(RF.CHAL); assert.equal(ids.length, 15);
  ids.forEach(id => { assert.ok(RF.RUNES[id] && /^[rl]$/.test(RF.RUNES[id].r), id); assert.equal(RF.CHAL[id].d.length, 2); });
  assert.deepEqual(Object.keys(RF.RUNES).filter(id => RF.RUNES[id].r === 'l').filter(id => !RF.CHAL[id]), [], 'toute Légendaire a son défi');
  assert.ok(Object.keys(RF.RUNES).filter(id => RF.RUNES[id].r === 'r' && !RF.CHAL[id]).length >= 3, 'des Rares libres dès le départ');
  const seen = new Set();
  for (let sd = 1; sd <= 60; sd++) { const r = RF.newRun({seed: sd, cls: 'r', deck: 'braise'}); r.lk = ids.slice(); r.gold = 99; r.vo = ['rare'];
    RF.startFight(r); r.fight.over = 'win'; RF.next(r); r.shop.items.forEach(o => { if (o.t === 'rune') seen.add(o.id); });
    for (let k = 0; k < 6; k++) { r.pack = null; r.shop.packs = [{k: 'pr', p: 0}]; RF.openPack(r, 0); r.pack.opts.forEach(o => seen.add(o)); } }
  assert.ok(seen.size > 30); assert.deepEqual([...seen].filter(id => ids.includes(id)), []);
  /* un défi réussi : la Rune est rendue par chalNew, une seule fois */
  const r = RF.newRun({seed: 3, cls: 'r', deck: 'braise'}); assert.deepEqual(RF.chalNew(r, {}), []);
  r.gold = 40; r.hl.carre.n = 1; assert.deepEqual(RF.chalNew(r, {}).sort(), ['famille', 'fruitor']); assert.deepEqual(RF.chalNew(r, {}, ['famille']), ['fruitor']);
  assert.deepEqual(RF.chalNew(r, {wins: 1, dw: 2, dmg: 30000}, ['famille', 'fruitor']).sort(), ['eclipse', 'ouroboros', 'titan']);
});

/* Cartes d'arme (essai, 12.234.0) : l'arme portée devient une carte du paquet, rangée à part dans run.arms */
function armRig(w, n, cards, o = {}) {
  const run = RF.newRun({seed: 5, cls: 'r', arm: {w, p: o.p || 0}}); for (let k = 1; k < n; k++) RF.armNew(run, w, o.p || 0);
  run.runes = []; run.deck = cards.slice(); const f = RF.startFight(run), ws = run.arms.map(a => a.id);
  f.hand = ws.concat(cards.slice(0, 8 - n).map(c => c.id)); f.pile = cards.slice(8 - n).map(c => c.id); f.foe.max = f.foe.hp = 100000; f.foe.plan = ['atk']; f.foe.pi = 0;
  return {run, f, ws};
}
const DK = () => [C(14, 'f'), C(14, 'g'), C(9, 'e'), C(8, 'o'), C(7, 'f'), C(6, 'g'), C(5, 'e'), C(4, 'o'), C(3, 'f'), C(2, 'g'), C(13, 'e'), C(12, 'o')];
test('carte d’arme : dans le paquet sans être une carte normale, jamais jouable seule, posée pour de bon', () => {
  const r0 = RF.newRun({seed: 7, cls: 'r'}); assert.deepEqual(r0.arms, []); assert.equal(RF.startFight(r0).pile.length + 8, 52);
  const r1 = RF.newRun({seed: 7, cls: 'r', arm: {w: 'spear', p: 9}}), f1 = RF.startFight(r1);
  assert.equal(r1.deck.length, 52); assert.equal(r1.arms.length, 1); assert.equal(r1.arms[0].p, 9); assert.equal(f1.pile.length + f1.hand.length, 53);
  assert.deepEqual(RF.newRun({seed: 7, arm: {w: 'rien', p: 1}}).arms, []);
  const {run, f, ws} = armRig('spear', 2, DK()), A = 1140, B = 1141;
  assert.equal(RF.canPlay(run, f, [ws[0]]).ok, false); assert.equal(RF.canPlay(run, f, [ws[0], A]).why, 'arm');
  assert.equal(RF.armPlace(run, f, ws[0], ws[1]), null, 'pas sur une autre arme'); assert.equal(RF.armPlace(run, f, A, B), null, 'une carte normale ne se pose pas');
  const r = RF.armPlace(run, f, ws[0], A); assert.equal(r.drew.length, 1); assert.equal(f.hand.length, 8); assert.ok(!f.hand.includes(ws[0])); assert.equal(RF.armsOn(f, A).length, 1);
  assert.equal(RF.armPlace(run, f, ws[0], B), null, 'déjà posée');
  RF.armPlace(run, f, ws[1], A); assert.equal(RF.armsOn(f, A).length, 2, 'plusieurs armes sur la même carte');
  /* 2 Lances (p 0) : chacune +2 +2 = +4 multi, avant les cartes ; Paire d'As 10 + 11 + 11 = 32 points × (2 + 8) */
  f.sel = [A, B]; const pv = RF.score(run, f); assert.equal(pv.mu, 10); assert.equal(pv.ch, 32); assert.equal(pv.ev.filter(e => e.t === 'arm').length, 2);
  const res = RF.play(run, f); assert.equal(res.dmg, 320); assert.deepEqual(f.arm, {}); assert.equal(f.hands, 3);
  assert.ok(!f.hand.concat(f.pile).some(i => ws.includes(i)), 'sorties jusqu’à la fin du combat');
  const f2 = RF.startFight(run); assert.equal(f2.hand.concat(f2.pile).filter(i => ws.includes(i)).length, 2, 'de retour au combat suivant');
});
test('carte d’arme : défausse, main qui ne contient que des armes, sauvegarde', () => {
  const {run, f, ws} = armRig('heavy', 2, DK());
  RF.armPlace(run, f, ws[0], 1140); f.sel = [1140]; assert.equal(RF.discard(run, f), true); assert.deepEqual(f.arm, {}, 'l’arme part avec la carte');
  f.sel = [ws[1]]; assert.equal(RF.discard(run, f), true); assert.ok(!f.hand.includes(ws[1]));
  const s = armRig('bow', 3, []); s.f.hand = s.ws.slice(); s.f.pile = []; assert.equal(RF.stuck(s.run, s.f), true, 'que des armes : aucune main jouable');
  const res = RF.retreat(s.run, s.f); assert.ok(res.retreat);
  const t = armRig('spear', 1, DK()); RF.armPlace(t.run, t.f, t.ws[0], 1140); const back = JSON.parse(JSON.stringify(t.run)); back.fight.sel = [1140, 1141]; assert.equal(RF.score(back, back.fight).mu, 2 + 3);
  const old = RF.newRun({seed: 3}); delete old.arms; const fo = RF.startFight(old); delete fo.arm; delete fo.rip; fo.sel = fo.hand.slice(0, 2); assert.ok(RF.play(old, fo), 'une run d’avant les armes se joue encore');
});
test('les six armes : Lance, Arme lourde, Dagues, Arc, Bâton, Épée et bouclier', () => {
  /* Arme lourde : +25 points par arme lourde, chacune ; la Carapace brisée devient des dégâts */
  let s = armRig('heavy', 2, DK()); s.ws.forEach(w => RF.armPlace(s.run, s.f, w, 1140)); s.f.foe.armor = 500; s.f.sel = [1140, 1141];
  let res = RF.play(s.run, s.f); assert.equal(res.ch, 32 + 2 * 50); assert.equal(res.smash, 1000); assert.equal(res.hit, res.dmg + 1000); assert.equal(res.pierce, 1); assert.equal(s.f.foe.armor, 0);
  /* Dagues : 2 cartes piochées, +3 multi, la Frappe est gratuite, la 2e rend 1 Défausse ; la main ne dépasse pas 11 cartes */
  s = armRig('daggers', 2, DK()); const d0 = s.f.discards; let r = RF.armPlace(s.run, s.f, s.ws[0], 1140); assert.equal(r.drew.length, 2); assert.equal(s.f.hand.length, 9);
  RF.armPlace(s.run, s.f, s.ws[1], 1140); assert.equal(s.f.hand.length, 10); s.f.sel = [1140, 1141]; res = RF.play(s.run, s.f);
  assert.equal(res.mu, 2 + 6); assert.equal(res.free, 1); assert.equal(s.f.hands, 4); assert.equal(s.f.discards, d0 + 1);
  s = armRig('daggers', 6, DK().concat(DK().map(c => ({...c, id: c.id + 500})))); s.ws.forEach(w => RF.armPlace(s.run, s.f, w, s.f.hand.find(i => !RF.armOf(s.run, i)))); assert.equal(s.f.hand.length, 11);
  /* Arc : 3 % de la vie max par Arc, chacun ; 50 % au plus ; jamais sur un ennemi déjà mort */
  s = armRig('bow', 2, DK()); s.ws.forEach(w => RF.armPlace(s.run, s.f, w, 1140)); s.f.sel = [1140, 1141]; res = RF.play(s.run, s.f); assert.equal(res.arrow, 12000); assert.equal(s.f.foe.hp, 100000 - res.hit - 12000);
  s = armRig('bow', 7, DK().concat(DK().map(c => ({...c, id: c.id + 500}))), {p: 6}); s.ws.forEach(w => RF.armPlace(s.run, s.f, w, 1140)); s.f.sel = [1140, 1141]; assert.equal(RF.play(s.run, s.f).arrow, 50000);
  s = armRig('bow', 1, DK()); RF.armPlace(s.run, s.f, s.ws[0], 1140); s.f.foe.hp = 5; s.f.sel = [1140, 1141]; res = RF.play(s.run, s.f); assert.equal(res.arrow, undefined); assert.ok(res.win);
  /* Bâton : une carte de plus pour la Résonance (2 cartes de Feu + 1 Bâton = Résonance de 3), effet +15 % */
  s = armRig('staff', 1, DK()); s.f.sel = [1140, 1070]; assert.equal(RF.resoOf(s.run, s.f), null); RF.armPlace(s.run, s.f, s.ws[0], 1140); s.f.sel = [1140, 1070];
  let rs = RF.resoOf(s.run, s.f); assert.equal(rs.el, 'f'); assert.equal(rs.n, 3); assert.equal(rs.staff, 1); assert.equal(rs.v, Math.round(RF.RESO.f.v[0] * 1.15));
  s = armRig('staff', 3, [C(14, 'g'), C(13, 'g'), C(9, 'g'), C(8, 'g'), C(7, 'g'), C(6, 'e'), C(5, 'e'), C(4, 'o'), C(3, 'f')], {p: 6}); s.ws.forEach(w => RF.armPlace(s.run, s.f, w, 1141));
  s.f.sel = [1141, 1131, 1091, 1081, 1071]; rs = RF.resoOf(s.run, s.f); assert.equal(rs.n, 5); assert.equal(rs.v, 100, 'le Rempart ne dépasse jamais 100 %');
  /* Épée et bouclier : son prochain coup est bloqué et lui revient (part de sa vie = part de la tienne × 0,4) */
  s = armRig('shield', 1, DK()); RF.armPlace(s.run, s.f, s.ws[0], 1140); s.f.sel = [1140, 1141]; const hp0 = s.run.hp, raw = RF.intent(s.run, s.f).raw;
  assert.equal(RF.intent(s.run, s.f).v > 0, true); res = RF.play(s.run, s.f); const st = res.foe.steps.find(x => x.rip);
  assert.ok(st); assert.equal(s.run.hp, hp0); assert.equal(st.v, 0); assert.equal(st.rip, Math.max(1, Math.round(100000 * raw / s.run.hpMax * .4))); assert.equal(s.f.rip, null);
  s = armRig('shield', 1, DK()); RF.armPlace(s.run, s.f, s.ws[0], 1140); s.f.foe.plan = ['guard', 'atk']; s.f.sel = [1140, 1141]; RF.play(s.run, s.f);
  assert.ok(s.f.rip, 'pas d’attaque ce tour-ci : la Riposte attend'); assert.equal(RF.intent(s.run, s.f).v, 0); assert.ok(RF.intent(s.run, s.f).rip > 0);
});
test('carte d’arme et Parchemin Reflet : la carte de gauche devient celle de droite, comme pour les autres cartes', () => {
  for (const right of [0, 1]) {
    const {run, f, ws} = armRig('spear', 1, DK(), {p: 4}); run.cons = ['p_mort', 'p_force']; f.sort = 'm';
    if (right) f.hand = f.hand.filter(i => i !== ws[0]).concat(ws);
    f.sel = [ws[0], 1140]; assert.equal(RF.consUse(run, 1), 'sel', 'un autre Parchemin ne touche pas une arme'); assert.equal(run.arms.length, 1);
    assert.equal(RF.consUse(run, 0), 'ok'); assert.deepEqual(run.cons, ['p_force']); assert.deepEqual(f.sel, []);
    if (right) { assert.equal(run.arms.length, 2, 'arme à droite : une arme de plus'); assert.equal(run.arms[1].p, 4); assert.equal(run.deck.length, 11); assert.ok(!f.hand.includes(1140)); assert.equal(f.hand.filter(i => RF.armOf(run, i)).length, 2); }
    else { assert.equal(run.arms.length, 0, 'arme à gauche : elle devient la carte'); assert.equal(run.deck.length, 13); assert.equal(run.deck.filter(c => c.r === 14 && c.s === 'f').length, 2); assert.equal(f.hand.length, 8); assert.ok(f.hand.every(i => RF.cardOf(run, i))); }
  }
  /* la main range les cartes d'arme à droite : par défaut c'est l'autre carte qui devient une arme */
  const h = armRig('bow', 1, DK()); h.f.sort = 'r'; RF.sortHand(h.run, h.f); assert.equal(h.f.hand[h.f.hand.length - 1], h.ws[0]);
  let run = RF.newRun({seed: 9, cls: 'r', arm: {w: 'bow', p: 1}}); run.pack = {k: 'pp', opts: ['p_force', 'p_mort'], hand: [run.deck[0].id, run.deck[1].id, run.arms[0].id], sel: [run.deck[0].id, run.arms[0].id]};
  assert.equal(RF.packPick(run, 0), 'sel'); assert.equal(RF.packPick(run, 1), 'ok'); assert.equal(run.arms.length, 2); assert.equal(run.deck.length, 51); assert.equal(run.pack, null);
  run = RF.newRun({seed: 9, cls: 'r', arm: {w: 'bow', p: 1}}); run.pack = {k: 'pp', opts: ['p_mort'], hand: [run.arms[0].id, run.deck[0].id], sel: [run.arms[0].id, run.deck[0].id]};
  assert.equal(RF.packPick(run, 0), 'ok'); assert.equal(run.arms.length, 0); assert.equal(run.deck.length, 53);
});
test('carte d’armure : protège tant que sa carte reste dans la main, perdue si la carte est jouée ou défaussée', () => {
  const r0 = RF.newRun({seed: 7, cls: 'r', arm: {w: 'spear', p: 1}, armor: {p: 2}}); assert.deepEqual(r0.arms.map(a => a.w), ['spear', 'armor']); assert.equal(RF.startFight(r0).pile.length + 8, 54, 'le paquet de 54 cartes');
  let s = armRig('armor', 2, DK()); const raw = RF.intent(s.run, s.f).raw, full = RF.intent(s.run, s.f).v; assert.equal(RF.armorPct(s.f), 0);
  RF.armPlace(s.run, s.f, s.ws[0], 1140); assert.equal(RF.armorPct(s.f), 15); assert.equal(RF.intent(s.run, s.f).v, Math.round(full * .85));
  RF.armPlace(s.run, s.f, s.ws[1], 1141); assert.equal(RF.armorPct(s.f), 30); assert.equal(s.f.hand.length, 8);
  /* une autre carte est jouée : les deux armures restent en main et amortissent le coup */
  const hp0 = s.run.hp; s.f.sel = [1092]; let res = RF.play(s.run, s.f), st = res.foe.steps.find(x => x.t === 'atk');
  assert.equal(st.arm, 30); assert.equal(st.v, Math.round(raw * .7)); assert.equal(s.run.hp, hp0 - st.v); assert.equal(RF.armorPct(s.f), 30, 'toujours là au tour suivant');
  /* défausser une carte armurée, puis jouer l'autre : plus de protection, et le coup qui suit n'est pas amorti */
  s.f.sel = [1140]; RF.discard(s.run, s.f); assert.equal(RF.armorPct(s.f), 15);
  s.f.sel = [1141]; res = RF.play(s.run, s.f); st = res.foe.steps.find(x => x.t === 'atk'); assert.equal(st.arm, undefined); assert.equal(st.v, raw); assert.equal(RF.armorPct(s.f), 0);
  /* plafond de 60 %, même avec beaucoup de copies ; une arme et une armure peuvent partager une carte */
  s = armRig('armor', 5, DK(), {p: 6}); s.ws.forEach(w => RF.armPlace(s.run, s.f, w, s.f.hand.find(i => !RF.armOf(s.run, i)))); assert.equal(RF.armorPct(s.f), RF.ARMORCAP); assert.equal(RF.ARMORCAP, 60);
  s = armRig('spear', 1, DK()); const ar = RF.armNew(s.run, 'armor', 0).id; s.f.hand.push(ar); RF.armPlace(s.run, s.f, s.ws[0], 1140); RF.armPlace(s.run, s.f, ar, 1140);
  assert.deepEqual(RF.armsOn(s.f, 1140).map(a => a.w), ['spear', 'armor']); s.f.sel = [1140, 1141]; assert.equal(RF.score(s.run, s.f).mu, 2 + 3, 'la Lance compte seule : une Lance');
  assert.equal(RF.canPlay(s.run, s.f, [ar]).ok, false);
});

/* 12.255.0 : Expédition de raid dans le Puits */
test('raid : échelle des dégâts, boss cible, fin de l’expédition, relais', () => {
  assert.equal(RF.raidDmg(0), 0); assert.equal(RF.raidDmg(-10), 0); assert.equal(RF.raidDmg(RF.RAID.base), RF.RAID.step, 'la base vaut un palier');
  assert.ok(RF.raidDmg(2000) < RF.raidDmg(4000) && RF.raidDmg(4000) - RF.raidDmg(2000) < RF.RAID.step + 2, 'doubler ajoute au plus un palier');
  assert.ok(RF.raidDmg(RF.RAID.hp) <= RF.RAID.cap && RF.raidDmg(1e12) === RF.RAID.cap);
  const mk = (rl = []) => { const r = RF.newRun({seed: 11, cls: 'g'}); r.raid = {el: 'o', relays: rl}; r.boss = {ante: 1, mod: null, foe: 'raid'}; return r; };
  /* les deux premiers combats sont ceux du Puits, sans rien du raid */
  const a = mk(), f0 = RF.startFight(a); assert.equal(RF.raidOn(a), false); assert.ok(f0.foe.max < 1000 && f0.foe.id !== 'raid'); assert.equal(RF.raidOut(a).reached, false);
  assert.equal(RF.blinds(a)[2].hp, RF.RAID.hp); assert.equal(RF.blinds(a)[2].weak, RF.weakOf('o'));
  /* le boss : barre cible, élément de la semaine, pas de règle de Boss */
  a.kind = 2; const f = RF.startFight(a); assert.deepEqual([RF.raidOn(a), f.foe.id, f.foe.max, f.foe.el, f.mod, f.foe.burn], [true, 'raid', RF.RAID.hp, 'o', null, 0]);
  f.foe.hp -= 9000; RF.retreat(a, f);
  assert.equal(a.over, 'raid'); const o = RF.raidOut(a); assert.deepEqual([o.reached, o.raw, o.rf, o.kill], [true, 9000, RF.raidDmg(9000), false]); assert.ok(a.hp > 0 ? o.left.includes('mar') : !o.left.includes('mar'));
  /* relais reçus : une Frappe de plus, le boss brûle déjà ; un relais inconnu est ignoré */
  const b = mk(['mar', 'poi', 'ble']); b.kind = 2; const g = RF.startFight(b); assert.equal(g.hands, f.hands0 == null ? g.hands : g.hands); assert.equal(g.foe.burn, RF.RAID.burn);
  const c = mk(); c.kind = 2; assert.equal(g.hands, RF.startFight(c).hands + 1);
  /* barre vidée : le maximum, l'expédition est finie */
  const d = mk(); d.kind = 2; const h = RF.startFight(d); h.foe.hp = 0; assert.equal(RF.raidOut(d).kill, true); assert.equal(RF.raidOut(d).rf, RF.raidDmg(RF.RAID.hp));
  /* tombé avant le boss : rien */
  const e = mk(); RF.startFight(e); e.hp = 0; e.over = 'lose'; assert.deepEqual([RF.raidOut(e).reached, RF.raidOut(e).rf], [false, 0]);
  /* une run normale n'est jamais une expédition */
  const n = RF.newRun({seed: 2}); n.kind = 2; RF.startFight(n); assert.equal(RF.raidOn(n), false); assert.ok(n.fight.foe.max < RF.RAID.hp);
});

/* 12.256.0 : le héros de l'appli dans le Puits (attributs, bénédiction, familier) et la puissance des cartes jusqu'à 8 */
test('héros : PV max, points par carte, Esquive, Parade qui soigne, bornes', () => {
  const a = RF.newRun({seed: 4, cls: 'g'}), b = RF.newRun({seed: 4, cls: 'g', hero: {hp: .2, ch: 3, dodge: 0, ph: 6}});
  assert.deepEqual(a.hero, {hp: 0, ch: 0, dodge: 0, ph: 0, def: 0, gold: 0}); assert.equal(b.hpMax, Math.round(a.hpMax * 1.2));
  assert.deepEqual(RF.newRun({seed: 1, hero: {hp: 9, ch: 99, dodge: 9, ph: 999, def: 9, gold: 99}}).hero, {hp: .4, ch: 14, dodge: .15, ph: 40, def: .2, gold: 4}, 'bornes');
  assert.deepEqual(RF.newRun({seed: 1, hero: {hp: -1, ch: 'x', dodge: NaN}}).hero, {hp: 0, ch: 0, dodge: 0, ph: 0, def: 0, gold: 0});
  /* même main : +3 points par carte comptée */
  const fa = RF.startFight(a), fb = RF.startFight(b); fb.hand = fa.hand.slice(); fb.pile = fa.pile.slice(); const sel = fa.hand.slice(0, 1);
  const sa = RF.score(a, fa, sel), sb = RF.score(b, fb, sel); assert.equal(sb.ch - sa.ch, 3 * sb.scoring.length);
  /* la Parade rend des PV */
  b.hp = 50; RF.parade(b, fb); fb.foe.plan = ['atk']; fb.foe.pi = 0; const r = RF.retreat(b, fb); const st = r.foe.steps.find(x => x.parade); assert.ok(st && st.heal === 6 && b.hp === 56, JSON.stringify(r.foe.steps));
  /* Esquive : toujours ou jamais selon la chance, sans toucher aux PV */
  const c = RF.newRun({seed: 9, hero: {dodge: .1}}); let dodged = 0, hit = 0; for (let k = 0; k < 300; k++) { const f = RF.startFight(c); c.hp = c.hpMax; f.foe.plan = ['atk']; f.foe.pi = 0; const h0 = c.hp, x = RF.retreat(c, f).foe.steps.find(y => y.raw > 0); if (x && x.dodge) { dodged++; assert.equal(c.hp, h0); } else hit++; c.over = null; }
  assert.ok(dodged > 8 && dodged < 70, 'environ 10 % : ' + dodged + '/300');
  /* cartes d'équipement : puissance jusqu'à 11 (8, plus 3 par les talents de classe) */
  const d = RF.newRun({seed: 2, arm: {w: 'spear', p: 99}, armor: {p: 8}}); assert.deepEqual(d.arms.map(x => x.p), [11, 8]);
});
test('Guerrier : +1 Frappe et 10 % de dégâts reçus en moins ; Paquet du Solstice : Résonance à moitié', () => {
  const a = RF.newRun({seed: 4, cls: 'g'}), b = RF.newRun({seed: 4, cls: 'r'}), fa = RF.startFight(a), fb = RF.startFight(b);
  fa.foe.hp = fb.foe.hp = fa.foe.max = fb.foe.max = 1e9; fa.hands = fb.hands = 1;
  assert.equal(RF.intent(a, fa).v, Math.round(RF.intent(b, fb).v * .9));
  const d = RF.newRun({seed: 4, deck: 'damier', cls: 'r'}), fd = RF.startFight(d), n = RF.newRun({seed: 4, cls: 'r'}), fn = RF.startFight(n);
  const fire = run => run.deck.filter(c => c.s === 'f').slice(0, 3).map(c => c.id);
  [fd, fn].forEach((f, i) => { const run = i ? n : d; f.hand = fire(run); });
  const rd = RF.resoOf(d, fd, fd.hand), rn = RF.resoOf(n, fn, fn.hand);
  assert.equal(rd.el, 'f'); assert.equal(rd.v, Math.round(rn.v / 2));
});
test('Faiblesse : une Couleur de l’élément qui bat l’ennemi multiplie la Frappe par 1,5 au plus (pas ×2 comme avant 12.279.0)', () => {
  const run = RF.newRun({seed: 4, cls: 'r'}), f = RF.startFight(run), T = Object.keys(RF.BEATS).find(k => RF.BEATS[k] === f.foe.el);
  f.hand = run.deck.filter(c => c.s === T).slice(0, 5).map(c => c.id);
  const rs = RF.resoOf(run, f, f.hand); assert.equal(rs.weak, true); assert.equal(rs.n, 5); assert.equal(rs.xw, 1.5);
});
test('Parade : une seule fois par Profondeur, comptée seulement quand elle bloque (12.283.0)', () => {
  const run = RF.newRun({seed: 12, cls: 'r'}); let f = RF.startFight(run); f.foe.hp = f.foe.max = 1e9;
  assert.equal(RF.parade(run, f), true); assert.equal(RF.parade(run, f), true, 'reprise'); assert.equal(run.pAnte, undefined, 'pas encore utilisée');
  RF.parade(run, f); f.sel = f.hand.slice(0, 1); RF.play(run, f); assert.equal(run.pAnte, run.ante, 'elle a bloqué');
  run.kind = 1; f = RF.startFight(run); assert.equal(f.pUsed, 1); assert.equal(RF.parade(run, f), false, 'pas deux fois dans la Profondeur');
  run.ante++; run.kind = 0; f = RF.startFight(run); assert.equal(f.pUsed, 0); assert.equal(RF.parade(run, f), true, 'de retour à la Profondeur suivante');
});

test('bâtiments : premier coup de la descente bloqué une fois, PV du trophée, Or de départ, bornes', () => {
  const a = RF.newRun({seed: 5}), b = RF.newRun({seed: 5, hero: {first: 1, pv: 99, or0: 99}});
  assert.deepEqual([b.hpMax - a.hpMax, b.gold - a.gold, b.hero.first], [6, 5, 1]);
  const hit = () => { const f = RF.startFight(b); f.foe.plan = ['atk']; f.foe.pi = 0; const v = RF.intent(b, f).v, st = RF.retreat(b, f).foe.steps.find(x => x.raw > 0); b.over = null; b.phase = 'select'; return [v, !!st.first, st.v]; };
  const x = hit(); assert.deepEqual(x, [0, true, 0], 'annoncé à 0 et bloqué'); assert.equal(b.hp, b.hpMax); const y = hit(); assert.ok(!y[1] && y[2] > 0 && y[0] > 0, 'le deuxième fait mal');
});
