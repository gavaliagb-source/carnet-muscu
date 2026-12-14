/* Arène (mode test) : règles du nouveau combat (arena-engine.js) */
const test = require('node:test'), assert = require('node:assert/strict');
const A = require('../arena-engine.js');
const stats = {maxHp: 330, baseDmg: 24, parry: 40, classKey: 'g', familiar: 'damage', famPow: 1.5};
const fresh = (s = stats, seed = 5, runes = []) => { const run = A.newRun({stats: s, seed}); run.runes = runes.slice(); return {run, c: A.startFight(run)}; };
const setFaces = (c, list) => { c.dice.forEach((d, k) => { d.faces = d.faces.map(() => ({k: list[k][0], v: list[k][1] || 0})); }); return c; };
const calm = c => { c.foes.forEach(f => { f.intent = {dmg: 0, hits: 1, guard: 0, target: 'hero'}; f.guard = 0; f.hp = f.maxHp = 100000; }); return c; };
const use = c => A.act(c, {type: 'done'}).state;

test('Arène : dés fixes, faces vides, dé de classe, le familier a son dé', () => {
  const {run, c} = fresh();
  assert.deepEqual(run.dice.map(d => d.id), ['lame', 'lame', 'garde', 'cls_g', 'fam_damage']); assert.deepEqual(run.dice.map(d => d.owner), ['hero', 'hero', 'hero', 'hero', 'fam']);
  assert.ok(run.dice.every(d => d.faces.length === 6 && d.faces.some(f => f.k === 'blank')), 'chaque dé a au moins une face vide');
  assert.ok(Object.values(A.DICE).every(d => d.faces.length === 6 && d.faces.every(f => A.KINDS[f.k])), 'pas d’Or ni d’Éclair sur les dés');
  assert.deepEqual(run.unit, {atk: 12, def: 20, heal: 17});
  assert.equal(run.allies[1].maxHp, Math.round(330 * .4 * 1.5));
  const solo = A.newRun({stats: {maxHp: 200, baseDmg: 16, parry: 26, classKey: 'rs'}, seed: 1});
  assert.equal(solo.allies.length, 1); assert.deepEqual(solo.dice.map(d => d.id), ['lame', 'lame', 'garde', 'cls_r', 'solo'], 'classe double : le dé de la première lettre ; sans familier, un 5e dé au héros');
  assert.deepEqual([c.phase, c.rolls, c.turn, c.foes.length], ['roll', 3, 1, 3]);
  assert.ok(c.foes.every(f => f.hp === f.maxHp && f.intent && ['hero', 'fam', 'both'].includes(f.intent.target)), 'chaque ennemi annonce sa cible');
});

test('Arène : 3 Relances, les dés gardés ne bougent pas', () => {
  let {c} = fresh();
  c = A.act(c, {type: 'lock', k: 0}).state; const kept = c.dice[0].side;
  for (let n = 0; n < 3; n++) { const o = A.act(c, {type: 'roll'}); assert.equal(o.error, undefined); assert.ok(!o.events[0].which.includes(0)); c = o.state; assert.equal(c.dice[0].side, kept); }
  assert.equal(c.rolls, 0); assert.equal(A.act(c, {type: 'roll'}).error, 'rolls');
  assert.equal(A.act(c, {type: 'use', k: 0, to: 'f0'}).error, 'die', 'on ne joue pas un dé avant d’avoir fini de relancer');
});

test('Arène : un dé à la fois, sur la cible choisie', () => {
  let {c} = fresh(); setFaces(c, [['atk', 2], ['def', 2], ['heal', 1], ['all', 1], ['blank']]); c = use(c);
  assert.deepEqual(A.targets(c, 0), ['f0', 'f1', 'f2']); assert.deepEqual(A.targets(c, 1), ['hero', 'fam']); assert.deepEqual(A.targets(c, 3), ['*']); assert.deepEqual(A.targets(c, 4), [], 'une face vide ne se joue pas');
  const hp1 = c.foes[1].hp; let o = A.act(c, {type: 'use', k: 0, to: 'f1'});
  assert.equal(o.state.foes[1].hp, Math.max(0, hp1 - 24)); assert.equal(o.state.foes[0].hp, c.foes[0].hp, 'les autres ennemis ne sont pas touchés');
  assert.equal(A.act(o.state, {type: 'use', k: 0, to: 'f1'}).error, 'die', 'un dé ne se joue qu’une fois');
  assert.equal(A.act(c, {type: 'use', k: 0, to: 'hero'}).error, 'target');
  c = o.state; o = A.act(c, {type: 'use', k: 1, to: 'fam'}); assert.equal(o.state.allies[1].shield, 40); assert.equal(o.state.allies[0].shield, 0);
  c = o.state; c.allies[0].hp -= 10; o = A.act(c, {type: 'use', k: 2, to: 'hero'}); assert.equal(o.state.allies[0].hp, c.allies[0].hp + 10, 'le Soin ne dépasse pas les PV max');
  c = o.state; const before = c.foes.map(f => f.hp); o = A.act(c, {type: 'use', k: 3});
  assert.deepEqual(o.state.foes.map(f => f.hp), before.map(h => Math.max(0, h - 12)), 'le Fauchage touche tous les ennemis');
});

test('Arène : les ennemis frappent la cible annoncée, le Bouclier ne dure qu’un tour, la prévision est juste', () => {
  let {c} = fresh(); setFaces(c, [['def', 1], ['blank'], ['blank'], ['blank'], ['blank']]);
  c.foes.forEach((f, n) => { f.intent = {dmg: 30, hits: 1, guard: 0, target: n === 0 ? 'fam' : 'hero'}; });
  c = use(c); c = A.act(c, {type: 'use', k: 0, to: 'hero'}).state;
  const inc = A.incoming(c); assert.deepEqual([inc.hero.raw, inc.hero.loss, inc.fam.raw, inc.fam.loss], [60, 40, 30, 30]);
  const hp = c.allies.map(a => a.hp), o = A.act(c, {type: 'end'});
  assert.deepEqual(o.state.allies.map(a => a.hp), [hp[0] - 40, hp[1] - 30]);
  assert.equal(o.state.turn, 2); assert.equal(o.state.allies[0].shield, 0); assert.equal(o.state.rolls, 3); assert.equal(o.state.phase, 'roll');
});

test('Arène : familier K.-O. = son dé ne roule plus et les coups vont au héros ; héros mort = perdu ; tous morts = gagné', () => {
  let {c} = fresh(); c.allies[1].hp = 1; c.foes.forEach(f => { f.intent = {dmg: 5, hits: 1, guard: 0, target: 'fam'}; });
  const hero = c.allies[0].hp; let o = A.act(c, {type: 'end'});
  assert.ok(o.events.some(e => e.t === 'famKo')); assert.equal(o.state.allies[1].hp, 0); assert.equal(o.state.dice[4].out, true);
  assert.equal(o.state.allies[0].hp, hero - 10, 'les 2 coups restants passent au héros');
  assert.ok(o.state.foes.every(f => f.intent.target !== 'fam'), 'plus personne ne vise un familier K.-O.');
  c = o.state; c.allies[0].hp = 1; c.foes.forEach(f => { f.intent = {dmg: 5, hits: 1, guard: 0, target: 'hero'}; });
  assert.equal(A.act(c, {type: 'end'}).state.over, 'lose');
  ({c} = fresh()); setFaces(c, [['all', 9], ['blank'], ['blank'], ['blank'], ['blank']]); c.foes.forEach(f => { f.hp = 1; }); c = use(c);
  o = A.act(c, {type: 'use', k: 0}); assert.equal(o.state.over, 'win'); assert.equal(A.act(o.state, {type: 'end'}).error, 'over');
});

test('Arène : Garde ennemie et Poison', () => {
  let {c} = fresh(); setFaces(c, [['atk', 1], ['psn', 2], ['blank'], ['blank'], ['blank']]); calm(c); c.foes[0].guard = 10; c.foes[0].hp = 500;
  c = use(c);
  c = A.act(c, {type: 'use', k: 0, to: 'f0'}).state; assert.deepEqual([c.foes[0].guard, c.foes[0].hp], [0, 498], 'la Garde absorbe d’abord');
  c = A.act(c, {type: 'use', k: 1, to: 'f1'}).state; assert.equal(c.foes[1].psn, 24);
  c = A.act(c, {type: 'end'}).state; calm(c); c.foes[1].hp = 976; c = A.act(c, {type: 'end'}).state; assert.equal(c.foes[1].hp, 952, 'le Poison reste jusqu’à la fin du combat');
});

test('Arène : pouvoirs des ennemis (poison, vol de vie, soin, renfort, pétrification, glace)', () => {
  const it = x => ({dmg: 0, hits: 1, guard: 0, target: 'hero', psn: 0, steal: false, heal: 0, buff: 0, stone: 0, chill: 0, ...x});
  let {c} = fresh(); c.foes.forEach(f => { f.intent = it({}); f.hp = f.maxHp = 1000; });
  c.foes[0].intent = it({dmg: 10, psn: 7}); c.foes[1].intent = it({dmg: 20, steal: true}); c.foes[1].hp = 900; c.foes[2].intent = it({heal: .1, buff: .5, stone: 1, chill: 1});
  const hp = c.allies[0].hp; let o = A.act(c, {type: 'end'}), n = o.state;
  assert.equal(n.allies[0].hp, hp - 30); assert.deepEqual([n.allies[0].psn, n.allies[0].psnT], [7, 3]);
  assert.equal(n.foes[1].hp, 1000, 'le soigneur rend 10 % au plus blessé, après le vol de vie (900 + 20 + 100, plafonné)');
  assert.equal(n.foes[2].pow, 1.5); assert.equal(n.rolls, 2, 'Glace : 1 Relance de moins au tour suivant'); assert.equal(n.dice.filter(d => d.stone).length, 1, 'un dé pétrifié');
  const k = n.dice.findIndex(d => d.stone); assert.equal(A.act(n, {type: 'lock', k}).error, 'lock'); assert.deepEqual(A.targets({...n, phase: 'use'}, k), []);
  /* le poison passe à travers le Bouclier et s'arrête après 3 tours */
  calm(n); n.allies[0].shield = 999; const h1 = n.allies[0].hp; assert.equal(A.incoming(n).hero.loss, 7);
  n = A.act(n, {type: 'end'}).state; assert.equal(n.allies[0].hp, h1 - 7); calm(n); n = A.act(n, {type: 'end'}).state; calm(n); n = A.act(n, {type: 'end'}).state; calm(n);
  assert.deepEqual([n.allies[0].hp, n.allies[0].psnT, n.allies[0].psn], [h1 - 21, 0, 0]); assert.equal(n.rolls, 3); assert.equal(n.dice.filter(d => d.stone).length, 0);
});

test('Arène : Runes, les bonus de points', () => {
  const f = (k, v) => ({k, v}), ctx = (runes, hp = 330) => ({unit: {atk: 12, def: 20, heal: 17}, runes, allies: [{id: 'hero', hp, maxHp: 330}]});
  assert.equal(A.amount(ctx([]), f('atk', 2)), 24); assert.equal(A.amount(ctx(['tranchant']), f('atk', 2)), 36);
  assert.equal(A.amount(ctx(['rempart']), f('def', 1)), 40); assert.equal(A.amount(ctx(['herboriste']), f('heal', 1)), 34);
  assert.equal(A.amount(ctx(['faux']), f('all', 1)), 24); assert.equal(A.amount(ctx(['fiole']), f('psn', 1)), 24);
  assert.equal(A.amount(ctx(['meute']), f('atk', 1), {owner: 'fam'}), 24); assert.equal(A.amount(ctx(['meute']), f('atk', 1), {owner: 'hero'}), 12);
  assert.equal(A.amount(ctx(['colere'], 100), f('atk', 1)), 24); assert.equal(A.amount(ctx(['colere'], 300), f('atk', 1)), 12);
  assert.equal(A.amount(ctx(['tranchant', 'rempart']), f('blank', 0)), 0);
  assert.equal(Object.keys(A.RUNES).length, 30); assert.ok(Object.values(A.RUNES).every(r => r.name.length === 2 && r.desc.length === 2 && r.icon && r.color));
});

test('Arène : Runes, les effets en combat', () => {
  const start = (runes, faces) => { let {c} = fresh(stats, 5, runes); setFaces(c, faces); calm(c); return c; };
  const B = [['blank'], ['blank'], ['blank'], ['blank']];
  /* Premier sang : la 1re Épée du tour ×2 */
  let c = use(start(['premier'], [['atk', 1], ['atk', 1], ...B.slice(0, 3)]));
  c = A.act(c, {type: 'use', k: 0, to: 'f0'}).state; assert.equal(c.foes[0].hp, 100000 - 24); c = A.act(c, {type: 'use', k: 1, to: 'f0'}).state; assert.equal(c.foes[0].hp, 100000 - 36);
  /* Bourreau +50 % sous la moitié ; Toxine +30 % sur un empoisonné ; Tueur de géants +1 point hors ennemis normaux */
  c = use(start(['bourreau'], [['atk', 2], ...B])); c.foes[0].hp = 40000; assert.equal(A.act(c, {type: 'use', k: 0, to: 'f0'}).state.foes[0].hp, 40000 - 36);
  c = use(start(['toxine'], [['atk', 2], ...B])); c.foes[0].psn = 5; assert.equal(A.act(c, {type: 'use', k: 0, to: 'f0'}).state.foes[0].hp, 100000 - 31);
  c = use(start(['chasseur'], [['atk', 2], ...B])); c.foes[0].tier = 'elite'; c.foes[1].tier = 'mob'; assert.equal(A.act(c, {type: 'use', k: 0, to: 'f0'}).state.foes[0].hp, 100000 - 36); assert.equal(A.act(c, {type: 'use', k: 0, to: 'f1'}).state.foes[1].hp, 100000 - 24);
  /* Perce-garde ; Écho (1er dé joué deux fois) ; Médecin de guerre */
  c = use(start(['perce'], [['atk', 1], ...B])); c.foes[0].guard = 50; assert.deepEqual((x => [x.hp, x.guard])(A.act(c, {type: 'use', k: 0, to: 'f0'}).state.foes[0]), [100000 - 12, 50]);
  c = use(start(['echo'], [['atk', 1], ['atk', 1], ...B.slice(0, 3)])); c = A.act(c, {type: 'use', k: 0, to: 'f0'}).state; assert.equal(c.foes[0].hp, 100000 - 24); c = A.act(c, {type: 'use', k: 1, to: 'f0'}).state; assert.equal(c.foes[0].hp, 100000 - 36);
  c = use(start(['medic'], [['heal', 2], ...B])); c.allies[0].hp = 200; c = A.act(c, {type: 'use', k: 0, to: 'hero'}).state; assert.deepEqual([c.allies[0].hp, c.allies[0].shield], [234, 17]);
  /* Vide fertile : chaque face vide = Bouclier 1 point quand on finit de relancer ; Garde haute ; Muraille */
  c = start(['fertile'], [['blank'], ['blank'], ['atk', 1], ['blank'], ['blank']]); assert.equal(use(c).allies[0].shield, 4 * 20);
  c = start(['garde', 'muraille'], [['def', 2], ...B]); assert.equal(c.allies[0].shield, 20); c = use(c); c = A.act(c, {type: 'use', k: 0, to: 'hero'}).state; assert.equal(c.allies[0].shield, 60);
  c = A.act(c, {type: 'end'}).state; assert.equal(c.allies[0].shield, 30 + 20, 'la moitié est gardée, plus la Garde haute');
  /* Sablier, Élan */
  c = start(['sablier', 'elan'], [...B, ['blank']]); assert.equal(c.rolls, 6); assert.equal(A.act(c, {type: 'end'}).state.rolls, 4);
  /* Épines, Vampire, Phénix */
  c = start(['epines'], [...B, ['blank']]); c.foes[0].intent = {dmg: 5, hits: 2, guard: 0, target: 'hero'}; assert.equal(A.act(c, {type: 'end'}).state.foes[0].hp, 100000 - 24);
  c = use(start(['vampire'], [['atk', 1], ...B])); c.foes[0].hp = 1; c.allies[0].hp = 100; assert.equal(A.act(c, {type: 'use', k: 0, to: 'f0'}).state.allies[0].hp, 134);
  c = start(['phenix'], [...B, ['blank']]); c.allies[0].hp = 5; c.foes[0].intent = {dmg: 50, hits: 1, guard: 0, target: 'hero'}; assert.equal(A.incoming(c).hero.dead, false, 'la prévision sait que le Phénix te sauve');
  let o = A.act(c, {type: 'end'}); assert.equal(o.state.over, null); assert.equal(o.state.allies[0].hp, 83); assert.equal(o.state.phenix, true);
  c = o.state; c.allies[0].hp = 5; c.foes[0].intent = {dmg: 50, hits: 1, guard: 0, target: 'hero'}; assert.equal(A.act(c, {type: 'end'}).state.over, 'lose', 'une seule fois par combat');
});

test('Arène : la run, 10 combats, Boss au 5e et au 10e, Rune ou face après chaque victoire', () => {
  assert.equal(A.STAGES, 10); assert.equal(A.PLAN.length, 10); assert.deepEqual(A.PLAN.map((p, k) => p.boss ? k : -1).filter(k => k >= 0), [4, 9]);
  let {run, c} = fresh(); c.over = 'win'; c.allies[0].hp = 100; c.allies[1].hp = 0; c.kills = 3;
  run = A.finish(run, c);
  assert.equal(run.stage, 1); assert.equal(run.over, null); assert.deepEqual([run.pending.type, run.pending.offer.length], ['rune', 3]); assert.ok(run.pending.offer.every(id => A.RUNES[id]));
  assert.equal(run.allies[0].hp, 100 + Math.round(330 * A.REST.heal)); assert.equal(run.allies[1].hp, Math.round(run.allies[1].maxHp * A.REST.fam), 'le familier K.-O. revient');
  assert.deepEqual([run.stats.turns, run.stats.kills, run.stats.cleanFights], [1, 3, 1]);
  const id = run.pending.offer[2]; run = A.takeRune(run, 2); assert.deepEqual(run.runes, [id]); assert.equal(run.pending, null);
  assert.ok(!A.runePool(run).includes(id), 'une Rune prise n’est plus proposée');
  assert.ok(!A.runePool(A.newRun({stats: {maxHp: 200, baseDmg: 16, parry: 26}, seed: 1})).includes('meute'), 'pas de Meute sans familier');
  c = A.startFight(run); assert.deepEqual(c.runes, [id]); c.over = 'win'; run = A.finish(run, c);
  assert.deepEqual([run.stage, run.pending.type, run.pending.offer.length], [2, 'face', 3]);
  const f = run.pending.offer[1], side = run.dice[0].faces.findIndex(x => x.k === 'blank'); run = A.forge(run, 1, 0, side);
  assert.deepEqual(run.dice[0].faces[side], {k: f.k, v: f.v}); assert.deepEqual(A.startFight(run).dice[0].faces[side], {k: f.k, v: f.v}, 'la face posée est gardée');
  /* vagues : nombre et rang des ennemis à chaque combat */
  for (let s = 0; s < 10; s++) { const r = {...run, stage: s, pending: null}, cc = A.startFight(r), want = A.PLAN[s].w.split('').map(ch => ch === 'm' ? 'mob' : ch === 'e' ? 'elite' : 'boss'); assert.deepEqual(cc.foes.map(x => x.tier), want, 'combat ' + (s + 1)); assert.equal(cc.boss, !!A.PLAN[s].boss); }
  /* après un Boss : toute la vie revient */
  let r5 = {...run, stage: 4, pending: null}; c = A.startFight(r5); c.over = 'win'; c.allies[0].hp = 10; assert.equal(A.finish(r5, c).allies[0].hp, 330);
  c = A.startFight(run); c.over = 'lose'; assert.equal(A.finish(run, c).over, 'lose');
  let r10 = {...run, stage: 9, pending: null}; c = A.startFight(r10); c.over = 'win'; assert.equal(A.finish(r10, c).over, 'win', 'dernier combat gagné : run gagnée');
});

test('Arène : même graine, même partie ; le joueur simulé gagne parfois, pas souvent', () => {
  assert.deepEqual(A.botRun(stats, 42), A.botRun(stats, 42));
  assert.deepEqual(A.TUNE, {hp: .55, dmg: 2.4, small: .75, famAim: .35, psnTurns: 3, upHp: .09, upDmg: .025, loopHp: .3, loopDmg: .15});
  let win = 0; const N = 150; for (let s = 1; s <= N; s++) if (A.botRun(stats, s * 97).win) win++;
  assert.ok(win / N > .1 && win / N < .55, `victoires du joueur simulé : ${Math.round(100 * win / N)} %`);
});

test('Arène : Mode infini, la run gagnée continue en boucle, de plus en plus dure', () => {
  let {run} = fresh(); run = {...run, stage: 9}; let c = A.startFight(run); c.over = 'win'; c.allies[0].hp = 10; run = A.finish(run, c);
  assert.deepEqual([run.over, run.stage], ['win', 10]);
  assert.equal(A.goEndless({...run, over: 'lose'}).over, 'lose', 'seulement après une run gagnée');
  run = A.goEndless(run);
  assert.deepEqual([run.over, run.endless, run.stage, run.allies[0].hp], [null, true, 10, 330], 'toute la vie revient');
  assert.ok(run.pending && ['rune', 'face'].includes(run.pending.type), 'la récompense du Boss final est donnée');
  run = run.pending.type === 'rune' ? A.takeRune(run, 0) : A.forge(run, -1);
  c = A.startFight(run); assert.equal(c.stage, 10); assert.deepEqual(c.foes.map(f => f.tier), ['mob', 'mob', 'mob'], 'le 11e combat reprend le plan du 1er');
  assert.deepEqual([A.loopOf(9), A.loopOf(10), A.loopOf(25)], [0, 1, 2]);
  assert.ok(A.scaleAt(10).hp > A.scaleAt(9).hp * 1.2 && A.scaleAt(10).dmg > A.scaleAt(9).dmg * 1.1, 'chaque boucle est un cran plus dure');
  c.over = 'win'; run = A.finish(run, c); assert.deepEqual([run.over, run.stage], [null, 11], 'plus de fin : on continue tant qu’on gagne');
  let far = {...run, stage: 19, pending: null}; c = A.startFight(far); assert.equal(c.boss, true); c.over = 'win'; assert.equal(A.finish(far, c).over, null, 'le Boss de la 2e boucle ne termine pas la run');
  c = A.startFight(run); c.over = 'lose'; assert.equal(A.finish(run, c).over, 'lose');
});

test('Arène : Paliers, chaque Palier garde les règles des précédents', () => {
  assert.equal(A.TIERS.length, 11); assert.ok(A.TIERS.every(T => T.name.length === 2 && T.rule.length === 2));
  assert.deepEqual(A.tierMods(0), {hp: 1, dmg: 1, rest: null, bossHp: 1, famAim: null, firstRolls: 0, offer: 3, rage: 0, finalPack: 0});
  const m10 = A.tierMods(10); assert.ok(Math.abs(m10.hp - 1.12 * 1.15) < 1e-9 && Math.abs(m10.dmg - 1.21) < 1e-9);
  assert.deepEqual([m10.rest, m10.bossHp, m10.famAim, m10.firstRolls, m10.offer, m10.rage, m10.finalPack], [.15, 1.3, .5, -1, 2, .15, 1]);
  const mk = (tier, stage = 0) => { const r = A.newRun({stats, seed: 5, tier}); r.stage = stage; return {r, c: A.startFight(r)}; };
  assert.ok(mk(1).c.foes[0].maxHp > mk(0).c.foes[0].maxHp, 'Palier 1 : plus de vie');
  assert.equal(mk(6).c.rolls, 2, 'Palier 6 : 2 Relances au premier tour'); assert.equal(A.act(mk(6).c, {type: 'end'}).state.rolls, 3);
  assert.deepEqual(mk(10, 9).c.foes.map(f => f.tier), ['boss', 'elite', 'elite'], 'Palier 10 : le Boss final vient avec deux Élites');
  let {r, c} = mk(7); c.over = 'win'; assert.equal(A.finish(r, c).pending.offer.length, 2, 'Palier 7 : 2 choix');
  ({r, c} = mk(3)); c.over = 'win'; c.allies[0].hp = 100; assert.equal(A.finish(r, c).allies[0].hp, 100 + Math.round(330 * .15), 'Palier 3 : moins de repos');
  assert.equal(A.newRun({stats, seed: 1, tier: 99}).tier, 10);
});

test('Arène : Styles, dés de départ différents', () => {
  assert.deepEqual(Object.keys(A.STYLES), ['equilibre', 'gardien', 'berserker', 'venin', 'parieur']);
  assert.deepEqual(A.newRun({stats, seed: 1, style: 'berserker'}).dice.map(d => d.id), ['lame', 'lame', 'hache', 'cls_g', 'fam_damage']);
  assert.deepEqual(A.newRun({stats, seed: 1, style: 'parieur'}).dice.map(d => d.id), ['pari', 'pari', 'garde', 'cls_g', 'fam_damage']);
  assert.equal(A.newRun({stats, seed: 1, style: 'inconnu'}).style, 'equilibre');
  assert.ok(Object.values(A.STYLES).every(st => st.dice.length === 3 && st.dice.every(id => A.DICE[id]) && st.name.length === 2 && st.desc.length === 2));
});

test('Arène : nouvelles Runes (Berserk, Jumeaux, Dé de secours, Maître d’armes, Contre, Usure, Festin, Ange gardien)', () => {
  const start = (runes, faces) => { let {c} = fresh(stats, 5, runes); setFaces(c, faces); calm(c); return c; };
  const ctx = runes => ({unit: {atk: 12, def: 20, heal: 17}, runes, allies: [{id: 'hero', hp: 330, maxHp: 330}]});
  assert.equal(A.amount(ctx(['berserk']), {k: 'atk', v: 1}), 36); assert.equal(A.amount(ctx(['berserk']), {k: 'def', v: 1}), 0);
  let c = start(['jumeaux'], [['atk', 2], ['atk', 2], ['def', 1], ['blank'], ['blank']]);
  assert.equal(A.amount(c, A.face(c.dice[0]), c.dice[0]), 36, 'deux Épées 2 identiques : +1 point chacune'); assert.equal(A.amount(c, A.face(c.dice[2]), c.dice[2]), 20);
  c = use(start(['secours'], [['blank'], ['blank'], ['blank'], ['blank'], ['blank']])); assert.deepEqual(A.targets(c, 0), ['hero', 'fam']); assert.equal(A.act(c, {type: 'use', k: 0, to: 'fam'}).state.allies[1].shield, 20);
  c = use(start(['maitre'], [['atk', 1], ['atk', 1], ['atk', 1], ['blank'], ['blank']]));
  for (const k of [0, 1]) c = A.act(c, {type: 'use', k, to: 'f0'}).state; assert.deepEqual(c.foes.map(f => 100000 - f.hp), [24, 0, 0]);
  c = A.act(c, {type: 'use', k: 2, to: 'f0'}).state; assert.deepEqual(c.foes.map(f => 100000 - f.hp), [36, 12, 12], 'la 3e Épée touche tout le monde');
  c = start(['contre'], [['blank'], ['blank'], ['blank'], ['blank'], ['blank']]); c.allies[0].shield = 999; c.foes[0].intent = {dmg: 5, hits: 1, guard: 0, target: 'hero'}; assert.equal(A.act(c, {type: 'end'}).state.foes[0].hp, 100000 - 24);
  c = start(['usure'], [['blank'], ['blank'], ['blank'], ['blank'], ['blank']]); assert.equal(A.act(c, {type: 'end'}).state.foes[0].hp, 100000 - 4000);
  c = use(start(['festin'], [['def', 1], ['def', 1], ['def', 1], ['def', 1], ['def', 1]])); c.allies[0].hp = 100;
  for (const k of [0, 1, 2, 3, 4]) c = A.act(c, {type: 'use', k, to: 'hero'}).state; assert.equal(c.allies[0].hp, 117); assert.equal(c.st.allDice, 1);
  c = start(['ange'], [['blank'], ['blank'], ['blank'], ['blank'], ['blank']]); c.allies[1].hp = 3; c.foes[0].intent = {dmg: 50, hits: 1, guard: 0, target: 'fam'};
  let o = A.act(c, {type: 'end'}); assert.equal(o.state.allies[1].hp, 1); assert.equal(o.state.st.famKo, 0);
});

test('Arène : Exploits, déblocages et Paliers d’une run à l’autre', () => {
  assert.equal(A.EXPLOITS.length, 21); assert.equal(new Set(A.EXPLOITS.map(x => x.id)).size, 21);
  const runes = A.EXPLOITS.filter(x => x.rune).map(x => x.rune);
  assert.deepEqual([...A.BASE_RUNES, ...runes].sort(), Object.keys(A.RUNES).sort(), 'chaque Rune est soit de base, soit débloquée par un seul Exploit');
  assert.deepEqual(A.EXPLOITS.filter(x => x.style).map(x => x.style).sort(), ['berserker', 'gardien', 'parieur', 'venin']);
  let meta = A.newMeta(); assert.deepEqual(A.unlockedRunes(meta), A.BASE_RUNES); assert.deepEqual(A.unlockedStyles(meta), ['equilibre']);
  /* une run neuve ne propose que les Runes débloquées */
  let run = A.newRun({stats, seed: 5, unlocked: A.unlockedRunes(meta)}); assert.ok(A.runePool(run).every(id => A.BASE_RUNES.includes(id))); assert.equal(A.runePool(run).length, 12);
  /* combat propre gagné, avec un ennemi tué au Poison */
  let c = A.startFight(run); c.over = 'win'; c.kills = 3; c.st.psnKills = 1; run = A.finish(run, c);
  let out = A.metaAfter(meta, run, c); assert.deepEqual(out.earned.sort(), ['poison', 'propre']); meta = out.meta;
  assert.deepEqual([meta.tot.kills, meta.tot.psnKills, meta.best, meta.runs], [3, 1, 1, 0]);
  assert.ok(A.unlockedRunes(meta).includes('toxine') && A.unlockedRunes(meta).includes('fertile'));
  assert.deepEqual(A.metaAfter(meta, run, c).earned, [], 'un Exploit ne se gagne qu’une fois');
  /* run gagnée au Palier 0 : Champion, Palier 1 ouvert */
  let r10 = {...run, stage: 9, pending: null}; c = A.startFight(r10); c.over = 'win'; r10 = A.finish(r10, c); out = A.metaAfter(meta, r10, c);
  assert.ok(['combat4', 'boss1', 'combat8', 'run', 'ange'].every(id => out.earned.includes(id))); assert.deepEqual([out.meta.wins, out.meta.runs, out.meta.tier, out.meta.best], [1, 1, 1, 10]);
  assert.ok(A.unlockedStyles(out.meta).includes('gardien'));
  /* run perdue : comptée, record = combat atteint */
  let lost = {...run, stage: 2, pending: null}; c = A.startFight(lost); c.over = 'lose'; lost = A.finish(lost, c); assert.deepEqual((x => [x.runs, x.wins])(A.metaAfter(A.newMeta(), lost, c).meta), [1, 0]);
  /* Défi du jour : graine fixe, ne compte ni pour le Palier ni pour le record */
  assert.equal(A.dailySeed('2026-12-14'), A.dailySeed('2026-12-14')); assert.notEqual(A.dailySeed('2026-12-14'), A.dailySeed('2026-12-15'));
  let d = {...r10, daily: '2026-12-14'}; out = A.metaAfter(A.newMeta(), d, c); assert.deepEqual([out.meta.tier, out.meta.best, out.meta.daily], [0, 0, {day: '2026-12-14', best: 10}]);
  assert.deepEqual(A.cleanMeta(null), A.newMeta()); assert.deepEqual(A.cleanMeta({runs: 3}).tot, {kills: 0, psnKills: 0});
});

