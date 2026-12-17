/* Arène (mode test) : règles du nouveau combat (arena-engine.js) */
const test = require('node:test'), assert = require('node:assert/strict');
const A = require('../arena-engine.js');
const stats = {maxHp: 330, baseDmg: 24, parry: 40, classKey: 'g', familiar: 'damage', famPow: 1.5};
/* Par défaut le combat est joué sans trait de classe (cls « - ») : les traits ont leur propre test */
const fresh = (s = stats, seed = 5, runes = [], cls = '-') => { const run = A.newRun({stats: s, seed}); run.runes = runes.slice(); run.cls = cls; return {run, c: A.startFight(run)}; };
const setFaces = (c, list) => { c.dice.forEach((d, k) => { d.faces = d.faces.map(() => ({k: list[k][0], v: list[k][1] || 0})); }); return c; };
const calm = c => { c.foes.forEach(f => { f.intent = {dmg: 0, hits: 1, guard: 0, target: 'hero'}; f.guard = 0; f.hp = f.maxHp = 100000; }); return c; };
const use = c => A.act(c, {type: 'done'}).state;

test('Arène : dés fixes, faces vides, dé de classe, le familier a son dé', () => {
  const {run, c} = fresh();
  assert.deepEqual(run.dice.map(d => d.id), ['lame', 'lame', 'garde', 'cls_g', 'fam_damage']); assert.deepEqual(run.dice.map(d => d.owner), ['hero', 'hero', 'hero', 'hero', 'fam']);
  assert.ok(run.dice.every(d => d.faces.length === 6 && d.faces.some(f => f.k === 'blank')), 'chaque dé du guerrier a au moins une face vide');
  assert.ok(Object.values(A.DICE).every(d => d.faces.length === 6 && d.faces.every(f => A.KINDS[f.k])), 'pas d’Or ni d’Éclair sur les dés');
  assert.deepEqual(run.unit, {atk: 12, def: 20, heal: 17});
  assert.equal(run.allies[1].maxHp, Math.round(330 * .4 * 1.5));
  const solo = A.newRun({stats: {maxHp: 200, baseDmg: 16, parry: 26, classKey: 'rs'}, seed: 1});
  assert.equal(solo.allies.length, 1); assert.deepEqual(solo.dice.map(d => d.id), ['lame', 'lame', 'garde', 'cls_rs', 'solo'], 'le Druide a son propre dé ; sans familier, un 5e dé au héros');
  assert.equal(A.newRun({stats: {maxHp: 200, baseDmg: 16, parry: 26, classKey: 'zz'}, seed: 1}).cls, 'g', 'classe inconnue : Guerrier');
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
  let {c} = fresh(); setFaces(c, [['atk', 2], ['def', 2], ['heal', 1], ['all', 1], ['blank']]); c.foes.forEach(f => { f.guard = 0; f.hp = f.maxHp = 60; }); c = use(c);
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
  assert.equal(A.amount({...ctx(['duel']), foes: [{hp: 5}, {hp: 0}]}, f('atk', 1)), 24, 'Duel : un seul ennemi debout'); assert.equal(A.amount({...ctx(['duel']), foes: [{hp: 5}, {hp: 3}]}, f('atk', 1)), 12);
  assert.equal(A.amount(ctx(['tranchant']), f('prc', 1)), 24, 'Estoc et Double frappe comptent comme des Épées'); assert.equal(A.amount(ctx(['tranchant']), f('dbl', 1)), 24);
  assert.equal(A.amount(ctx(['colere'], 100), f('atk', 1)), 24); assert.equal(A.amount(ctx(['colere'], 300), f('atk', 1)), 12);
  assert.equal(A.amount(ctx(['tranchant', 'rempart']), f('blank', 0)), 0);
  assert.equal(Object.keys(A.RUNES).length, 41); assert.ok(Object.values(A.RUNES).every(r => r.name.length === 2 && r.desc.length === 2 && r.icon && r.color && ['c', 'k', 'l'].includes(r.t)));
  assert.deepEqual(Object.keys(A.RUNES).filter(id => A.RUNES[id].t === 'l').length, 11, '11 Runes légendaires (12.194.0)');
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
  c = start(['garde'], [['def', 2], ...B]); assert.equal(c.allies[0].shield, 20); c = use(c); c = A.act(c, {type: 'use', k: 0, to: 'hero'}).state; assert.equal(c.allies[0].shield, 60);
  c = A.act(c, {type: 'end'}).state; assert.equal(c.allies[0].shield, 20, 'le Bouclier ne dure qu’un tour, la Garde haute revient');
  /* Sang-froid : chaque Relance restante = Bouclier 1 point ; Moisson : 1 Relance de plus par ennemi tué */
  c = start(['sangfroid'], [...B, ['blank']]); assert.equal(use(c).allies[0].shield, 3 * 20);
  c = use(start(['moisson'], [['all', 1], ...B])); c.foes[0].hp = 1; c.foes[1].hp = 1; c = A.act(c, {type: 'use', k: 0}).state; assert.equal(A.act(c, {type: 'end'}).state.rolls, 5);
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
  const id = run.pending.offer[2]; run = A.takeRune(run, 2); assert.deepEqual(run.runes, [id]); assert.equal(run.pending.type, 'door', '12.194.0 : une porte avant le combat 2');
  run = A.door(run, 0); assert.equal(run.pending, null);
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
  assert.deepEqual(A.TUNE, {legElite: .34, frenzy: 3, eliteHp: 1.2, eliteDmg: 1.1, tierHp: .12, hp: .62, dmg: 2.8, small: .75, famAim: .35, psnTurns: 3, upHp: .09, upDmg: .025, loopHp: .3, loopDmg: .15});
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
  const m10 = A.tierMods(10); assert.ok(Math.abs(m10.hp - 1.12 * 1.15 * (1 + A.TUNE.tierHp) ** 10) < 1e-9 && Math.abs(m10.dmg - 1.21) < 1e-9);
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

test('Arène : nouvelles Runes (Berserk, Jumeaux, Dé de secours, Maître d’armes, Usure, Festin, Ange gardien)', () => {
  const start = (runes, faces) => { let {c} = fresh(stats, 5, runes); setFaces(c, faces); calm(c); return c; };
  const ctx = runes => ({unit: {atk: 12, def: 20, heal: 17}, runes, allies: [{id: 'hero', hp: 330, maxHp: 330}]});
  assert.equal(A.amount(ctx(['berserk']), {k: 'atk', v: 1}), 36); assert.equal(A.amount(ctx(['berserk']), {k: 'def', v: 1}), 0);
  let c = start(['jumeaux'], [['atk', 2], ['atk', 2], ['def', 1], ['blank'], ['blank']]);
  assert.equal(A.amount(c, A.face(c.dice[0]), c.dice[0]), 36, 'deux Épées 2 identiques : +1 point chacune'); assert.equal(A.amount(c, A.face(c.dice[2]), c.dice[2]), 20);
  c = use(start(['secours'], [['blank'], ['blank'], ['blank'], ['blank'], ['blank']])); assert.deepEqual(A.targets(c, 0), ['hero', 'fam']); assert.equal(A.act(c, {type: 'use', k: 0, to: 'fam'}).state.allies[1].shield, 20);
  c = use(start(['maitre'], [['atk', 1], ['atk', 1], ['atk', 1], ['blank'], ['blank']]));
  for (const k of [0, 1]) c = A.act(c, {type: 'use', k, to: 'f0'}).state; assert.deepEqual(c.foes.map(f => 100000 - f.hp), [24, 0, 0]);
  c = A.act(c, {type: 'use', k: 2, to: 'f0'}).state; assert.deepEqual(c.foes.map(f => 100000 - f.hp), [36, 12, 12], 'la 3e Épée touche tout le monde');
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
  let run = A.newRun({stats, seed: 5, unlocked: A.unlockedRunes(meta)}); assert.ok(A.runePool(run).every(id => A.BASE_RUNES.includes(id))); assert.equal(A.runePool(run).length, 23);
  assert.ok(['echo', 'jumeaux', 'berserk', 'toxine', 'bourreau', 'maitre'].every(id => A.BASE_RUNES.includes(id)), '12.194.0 : 6 combos ouvertes dès le départ');
  /* combat propre gagné, avec un ennemi tué au Poison */
  let c = A.startFight(run); c.over = 'win'; c.kills = 3; c.st.psnKills = 1; run = A.finish(run, c);
  let out = A.metaAfter(meta, run, c); assert.deepEqual(out.earned.sort(), ['poison', 'propre']); meta = out.meta;
  assert.deepEqual([meta.tot.kills, meta.tot.psnKills, meta.best, meta.runs], [3, 1, 1, 0]);
  assert.ok(A.unlockedRunes(meta).includes('contagion') && A.unlockedRunes(meta).includes('fertile'), 'Mort lente ouvre maintenant la Contagion (légendaire)');
  assert.deepEqual(A.metaAfter(meta, run, c).earned, [], 'un Exploit ne se gagne qu’une fois');
  /* run gagnée au Palier 0 : Champion, Palier 1 ouvert */
  let r10 = {...run, stage: 9, pending: null}; c = A.startFight(r10); c.over = 'win'; r10 = A.finish(r10, c); out = A.metaAfter(meta, r10, c);
  assert.ok(['combat4', 'boss1', 'combat8', 'run', 'ange'].every(id => out.earned.includes(id))); assert.deepEqual([out.meta.wins, out.meta.runs, out.meta.tier, out.meta.best], [1, 1, 1, 10]);
  assert.deepEqual([out.meta.log.length, out.meta.log[0].w, out.meta.log[0].n, out.meta.log[0].e], [1, 1, 10, 0], 'la run gagnée est au journal');
  { let re = A.goEndless(r10); re = {...re, stage: 12, pending: null}; const ce = A.startFight(re); ce.over = 'lose'; re = A.finish(re, ce); const o2 = A.metaAfter(out.meta, re, ce); assert.deepEqual([o2.meta.log.length, o2.meta.log[0].e, o2.meta.log[0].n, o2.meta.runs], [1, 1, 13, 1], 'le Mode infini met à jour la même ligne'); }
  assert.ok(A.unlockedStyles(out.meta).includes('gardien'));
  /* run perdue : comptée, record = combat atteint */
  let lost = {...run, stage: 2, pending: null}; c = A.startFight(lost); c.over = 'lose'; lost = A.finish(lost, c); assert.deepEqual((x => [x.runs, x.wins])(A.metaAfter(A.newMeta(), lost, c).meta), [1, 0]);
  /* Défi du jour : graine fixe, ne compte ni pour le Palier ni pour le record */
  assert.equal(A.dailySeed('2026-12-14'), A.dailySeed('2026-12-14')); assert.notEqual(A.dailySeed('2026-12-14'), A.dailySeed('2026-12-15'));
  let d = {...r10, daily: '2026-12-14'}; out = A.metaAfter(A.newMeta(), d, c); assert.deepEqual([out.meta.tier, out.meta.best, out.meta.daily], [0, 0, {day: '2026-12-14', best: 10}]);
  assert.deepEqual(A.cleanMeta(null), A.newMeta()); assert.deepEqual(A.cleanMeta({runs: 3}).tot, {kills: 0, psnKills: 0});
});

test('Arène : 10 classes, chacune son dé et son trait', () => {
  assert.deepEqual(Object.keys(A.TRAITS), ['g', 'r', 'm', 's', 'gm', 'gs', 'gr', 'mr', 'rs', 'ms']);
  assert.ok(Object.keys(A.TRAITS).every(k => A.DICE['cls_' + k] && A.DICE['cls_' + k].faces.length === 6 && A.TRAITS[k].name.length === 2 && A.TRAITS[k].desc.length === 2));
  for (const k of Object.keys(A.TRAITS)) assert.equal(A.newRun({stats: {...stats, classKey: k}, seed: 1}).dice[3].id, 'cls_' + k);
  const start = (cls, faces, st = stats) => { let {c} = fresh(st, 5, [], cls); if (faces) setFaces(c, faces); calm(c); return c; };
  const B = [['blank'], ['blank'], ['blank'], ['blank']], solo = {maxHp: 330, baseDmg: 24, parry: 40};
  /* Guerrier : 1re Épée du tour +1 point */
  let c = use(start('g', [['atk', 1], ['atk', 1], ...B.slice(0, 3)])); c = A.act(c, {type: 'use', k: 0, to: 'f0'}).state; assert.equal(c.foes[0].hp, 100000 - 24); c = A.act(c, {type: 'use', k: 1, to: 'f0'}).state; assert.equal(c.foes[0].hp, 100000 - 36);
  /* Rôdeur : la moitié du Bouclier restant est gardée */
  c = use(start('r', [['def', 2], ...B])); c = A.act(c, {type: 'use', k: 0, to: 'hero'}).state; assert.equal(A.act(c, {type: 'end'}).state.allies[0].shield, 20);
  /* Moine : 1 Relance de plus */
  assert.equal(start('m').rolls, 4); assert.equal(A.act(start('m'), {type: 'end'}).state.rolls, 4);
  /* Soigneur : dé du familier +1 point ; sans familier, Soins +1 point */
  c = start('s', [...B, ['atk', 1]]); assert.equal(A.amount(c, A.face(c.dice[4]), c.dice[4]), 24); assert.equal(A.amount(c, {k: 'atk', v: 1}, c.dice[0]), 12);
  c = start('s', null, solo); assert.equal(A.amount(c, {k: 'heal', v: 1}, c.dice[0]), 34);
  /* Templier : un coup bloqué en entier renvoie une Épée de 2 points */
  c = start('gm', [...B, ['blank']]); c.allies[0].shield = 999; c.foes[0].intent = {dmg: 5, hits: 1, guard: 0, target: 'hero'}; assert.equal(A.act(c, {type: 'end'}).state.foes[0].hp, 100000 - 24);
  /* Paladin : le Bouclier posé protège aussi l'autre allié, à moitié ; sans familier, Bouclier de 1 point à chaque tour */
  c = use(start('gs', [['def', 2], ...B])); c = A.act(c, {type: 'use', k: 0, to: 'fam'}).state; assert.deepEqual(c.allies.map(a => a.shield), [20, 40]);
  assert.equal(start('gs', null, solo).allies[0].shield, 20);
  /* Lame du Col : une face de 1 point vaut 2 (pas sur le dé du familier) */
  c = start('gr', [['atk', 1], ['def', 1], ['atk', 2], ['blank'], ['atk', 1]]); assert.deepEqual([0, 1, 2, 4].map(k => A.amount(c, A.face(c.dice[k]), c.dice[k])), [24, 40, 24, 12]);
  /* Ombre : le Poison agit une fois tout de suite */
  c = use(start('mr', [['psn', 2], ...B])); c = A.act(c, {type: 'use', k: 0, to: 'f0'}).state; assert.deepEqual([c.foes[0].psn, c.foes[0].hp], [24, 100000 - 24]);
  /* Druide : le familier se relève une fois par combat */
  c = start('rs', [...B, ['blank']]); c.allies[1].hp = 3; c.foes[0].intent = {dmg: 50, hits: 1, guard: 0, target: 'fam'}; let o = A.act(c, {type: 'end'});
  assert.equal(o.state.allies[1].hp, Math.round(c.allies[1].maxHp / 2)); assert.ok(o.events.some(e => e.t === 'revive')); assert.equal(o.state.dice[4].out, false);
  c = o.state; c.allies[1].hp = 3; c.foes[0].intent = {dmg: 500, hits: 1, guard: 0, target: 'fam'}; assert.equal(A.act(c, {type: 'end'}).state.allies[1].hp, 0, 'une seule fois');
  /* Sage : une fois par tour, il choisit la face d'un dé */
  c = start('ms', [['atk', 1], ...B]); c.dice[0].faces[4] = {k: 'atk', v: 3}; o = A.act(c, {type: 'set', k: 0, side: 4});
  assert.deepEqual([o.state.dice[0].side, o.state.dice[0].lock, o.state.first.set], [4, true, true]); assert.equal(A.act(o.state, {type: 'set', k: 1, side: 0}).error, 'set');
  assert.equal(A.act(start('g'), {type: 'set', k: 0, side: 4}).error, 'set', 'réservé au Sage'); assert.equal(A.act(A.act(o.state, {type: 'end'}).state, {type: 'set', k: 1, side: 0}).error, undefined, 'de nouveau au tour suivant');
});

test('Arène : nouvelles faces, Estoc (ignore la Garde) et Double frappe', () => {
  let {c} = fresh(); setFaces(c, [['prc', 2], ['dbl', 1], ['blank'], ['blank'], ['blank']]); calm(c); c.foes[0].guard = 500; c.foes[1].guard = 15; c = use(c);
  c = A.act(c, {type: 'use', k: 0, to: 'f0'}).state; assert.deepEqual([c.foes[0].hp, c.foes[0].guard], [100000 - 24, 500]);
  c = A.act(c, {type: 'use', k: 1, to: 'f1'}).state; assert.deepEqual([c.foes[1].hp, c.foes[1].guard], [100000 - 9, 0], 'deux coups de 12 : la Garde de 15 en absorbe un et un quart');
});

test('Arène : équipement, arme, Gemmes, armure, anneau, maîtrise', () => {
  assert.deepEqual(A.gearFx(null, 0), {face: null, runes: [], shield: 0, rolls1: 0, hp: 0, mast: 0});
  assert.deepEqual(Object.keys(A.WFACE), ['heavy', 'daggers', 'spear', 'bow', 'staff', 'shield']); assert.ok(Object.values(A.GEM_RUNE).every(id => A.RUNES[id]));
  const gear = {weapon: {t: 'spear', r: 4, gems: [{k: 'burn', r: 0}, {k: 'crit', r: 3}, {k: 'burn', r: 2}, {k: 'nope'}]}, armor: {wt: 'h', r: 4}, ring: {r: 4}};
  const gx = A.gearFx(gear, 9); assert.deepEqual(gx, {face: {k: 'prc', v: 3}, runes: ['tranchant', 'premier'], shield: 3, rolls1: 0, hp: .05, mast: 5});
  assert.deepEqual(A.gearFx({armor: {wt: 'l', r: 0}}, 0).rolls1, 1); assert.equal(A.gearFx({armor: {wt: 'm', r: 0}}, 0).shield, 1); assert.equal(A.gearFx({ring: {r: 0}}, 0).hp, .01);
  const run = A.newRun({stats, seed: 5, gear, mastery: 4});
  assert.deepEqual(run.dice[0].faces.filter(f => f.w).map(f => [f.k, f.v]), [['prc', 3]], 'la face de l’arme prend une face vide du premier dé'); assert.equal(run.dice[0].faces.filter(f => f.k === 'blank').length, 1);
  assert.deepEqual(run.runes, ['tranchant', 'premier']); assert.equal(run.allies[0].maxHp, Math.round(330 * 1.05)); assert.equal(run.baseHp, 330);
  assert.deepEqual(run.dice[3].faces.map(f => f.v), [3, 2, 2, 2, 2, 0], 'maîtrise 4 : deux fois +1 point à la face la plus faible du dé de classe');
  const c = A.startFight(run); assert.equal(c.allies[0].shield, 3 * 20, 'armure lourde : Bouclier au premier tour'); assert.equal(c.heroMax, 330, 'les ennemis se règlent sur la vie de base, pas sur l’anneau');
  assert.equal(A.act(c, {type: 'end'}).state.allies[0].shield, 0, 'seulement au premier tour du combat');
  assert.equal(A.startFight(A.newRun({stats, seed: 5, gear: {armor: {wt: 'l', r: 4}}})).rolls, 5, 'armure légère : Relances au premier tour');
  /* 12.194.0 : les Gemmes s'ajoutent, la 1re récompense reste une Rune */
  let r = run, k = A.startFight(r); k.over = 'win'; r = A.finish(r, k); assert.equal(r.pending.type, 'rune', '1re récompense : une Rune, même avec 2 Gemmes');
  /* Défi du jour : sans équipement ni maîtrise */
  const d = A.newRun({stats, seed: 5, gear, mastery: 4, daily: '2026-12-14'}); assert.deepEqual([d.runes, d.allies[0].maxHp, d.dice[0].faces.some(f => f.w)], [[], 330, false]);
});

test('Arène : biomes, un acte de 5 combats par biome, chacun ses ennemis et son Boss', () => {
  assert.deepEqual(Object.keys(A.BIOMES), ['catacombes', 'givre', 'forge', 'neant']); assert.equal(A.ACT, 5);
  assert.ok(Object.values(A.BIOMES).every(b => [...b.mob, ...b.elite, ...b.boss].every(id => A.FOES[id]) && b.boss.every(id => A.FOES[id].tier === 'boss') && b.elite.every(id => A.FOES[id].tier === 'elite')));
  const all = new Set(Object.values(A.BIOMES).flatMap(b => [...b.mob, ...b.elite, ...b.boss])); assert.deepEqual([...all].sort(), Object.keys(A.FOES).sort(), 'chaque ennemi appartient à un biome'); assert.equal(all.size, 43); assert.ok(Object.keys(A.FOES).every(id => A.FOE_INFO[id] && A.FOE_INFO[id].art), 'chaque ennemi a un nom et une image');
  const run = A.newRun({stats, seed: 11}); assert.deepEqual(run.biomes.slice().sort(), ['forge', 'givre', 'neant']);
  assert.deepEqual([0, 4, 5, 9, 10, 15, 20].map(s => A.biomeAt(run, s)), ['catacombes', 'catacombes', run.biomes[0], run.biomes[0], run.biomes[1], run.biomes[2], 'catacombes']);
  for (const s of [4, 9, 14, 19]) { const c = A.startFight({...run, stage: s}), b = A.biomeAt(run, s); assert.equal(c.biome, b); assert.ok(A.BIOMES[b].boss.includes(c.foes[0].id), `le Boss du combat ${s + 1} est celui du biome`); }
  const c7 = A.startFight({...run, stage: 6}); assert.ok(A.BIOMES[c7.biome].elite.includes(c7.foes[0].id), 'hors des Catacombes, l’Élite du biome vient d’abord');
  assert.notDeepEqual(A.newRun({stats, seed: 11}).biomes.join() + A.newRun({stats, seed: 12}).biomes.join() + A.newRun({stats, seed: 13}).biomes.join() + A.newRun({stats, seed: 14}).biomes.join(), run.biomes.join().repeat(4), 'l’ordre des biomes change d’une run à l’autre');
});


test('12.157.0 : Défi du jour, même classe et même familier pour tous ; bonus d’arme borné au Donjon', () => {
  const s = A.dailyStats('2026-12-16'); assert.deepEqual(s, A.dailyStats('2026-12-16')); assert.ok(A.TRAITS[s.classKey] && s.familiar);
  const seen = new Set(), fam = new Set(); for (let d = 1; d <= 60; d++) { const x = A.dailyStats('2027-01-' + d); seen.add(x.classKey); fam.add(x.familiar); } assert.equal(seen.size, 10); assert.equal(fam.size, 3);
  assert.equal(A.weaponMul(A.playerStats({})), 0); assert.equal(A.weaponMul(A.playerStats({weaponBonus: 5, power: 99})), .1); assert.equal(A.weaponMul(null), 0);
});

test('12.194.0 : choix de Rune, toujours une combo ; légendaires seulement après un Boss ou une Élite choisie', () => {
  const pool = Object.keys(A.RUNES), S = {seed: 9};
  for (let k = 0; k < 60; k++) { const o = A.runeOffer(S, pool, 3, 0); assert.equal(o.length, 3); assert.ok(o.some(id => A.RUNES[id].t === 'k'), 'une combo'); assert.ok(!o.some(id => A.RUNES[id].t === 'l'), 'pas de légendaire'); }
  for (let k = 0; k < 60; k++) { const o = A.runeOffer(S, pool, 3, 2); assert.equal(o.filter(id => A.RUNES[id].t === 'l').length, 1, 'Boss : une légendaire sûre'); assert.ok(o.every(id => A.RUNES[id].t !== 'c')); }
  let leg = 0; for (let k = 0; k < 300; k++) if (A.runeOffer(S, pool, 3, 1).some(id => A.RUNES[id].t === 'l')) leg++;
  assert.ok(leg > 60 && leg < 150, `Élite : une légendaire environ une fois sur trois (${leg}/300)`);
  /* après le Boss du combat 5 : Rune légendaire, même au Palier 7 (2 choix) */
  const run = A.newRun({stats, seed: 3}); run.stage = 4; const c = A.startFight(run); c.over = 'win'; const r = A.finish(run, c);
  assert.deepEqual([r.pending.type, r.pending.rare], ['rune', 1]); assert.ok(r.pending.offer.some(id => A.RUNES[id].t === 'l'));
});

test('12.194.0 : portes avant les combats 2, 4, 7 et 9 (Combat, Élite, Feu de camp), jamais au raid', () => {
  assert.deepEqual(A.DOORS, [1, 3, 6, 8]);
  let run = A.newRun({stats, seed: 4}), c = A.startFight(run); c.over = 'win'; run = A.finish(run, c); run = A.takeRune(run, 0);
  assert.deepEqual(run.pending, {type: 'door', offer: ['fight', 'elite', 'camp']});
  /* Élite : un ennemi normal devient une Élite, la vague est plus solide, la récompense est une Rune rare */
  const normal = A.startFight(A.door(run, 0)), el = A.door(run, 1), ce = A.startFight(el);
  assert.equal(el.route, 'elite'); assert.deepEqual(ce.foes.map(f => f.tier), ['elite', 'mob', 'mob']); assert.deepEqual(normal.foes.map(f => f.tier), ['mob', 'mob', 'mob']);
  assert.ok(ce.foes[1].maxHp > normal.foes[1].maxHp * 1.15, 'Élite : +20 % de vie'); assert.deepEqual([ce.foes[1].pow, ce.foes[1].ed], [1, A.TUNE.eliteDmg], 'force à part, sans badge');
  ce.over = 'win'; const after = A.finish(el, ce); assert.deepEqual([after.pending.type, after.pending.rare, after.route, after.path[1]], ['rune', 1, undefined, 'e'], 'au combat 2, une Rune au lieu d’une face');
  /* Feu de camp : il tient la place du combat */
  let cp = A.door(run, 2); assert.equal(cp.pending.type, 'camp'); cp.allies[0].hp = 100;
  const rest = A.camp(cp, 'rest'); assert.deepEqual([rest.stage, rest.pending, rest.allies[0].hp], [2, null, 100 + Math.round(330 * A.CAMP.heal)]);
  const sh = A.camp(cp, 'sharpen', 0, 0), v0 = cp.dice[0].faces[0].v; assert.deepEqual([sh.stage, sh.dice[0].faces[0].v], [2, v0 + 1]);
  assert.equal(A.camp(cp, 'sharpen', 0, cp.dice[0].faces.findIndex(f => f.k === 'blank')), cp, 'pas sur une face vide');
  /* raid : pas de porte */
  let rr = A.newRun({stats, seed: 4, raid: {boss: 'colosse'}}); c = A.startFight(rr); c.over = 'win'; rr = A.finish(rr, c); rr = A.takeRune(rr, 0); assert.equal(rr.pending, null);
  /* le joueur simulé passe les portes */
  assert.ok(A.botRun(A.playerStats({level: 20}), 7).turns.length > 0);
});

test('12.194.0 : faces spéciales (Lame venimeuse, Lame vampire, Soin-bouclier, Fauchage toxique)', () => {
  const start = (runes, faces) => { let {c} = fresh(stats, 5, runes); setFaces(c, faces); calm(c); return use(c); };
  assert.ok(A.FORGE_SP.every(f => A.KINDS[f.k] && A.KINDS[f.k].base));
  let c = start([], [['vpn', 2], ['vmp', 2], ['hsh', 2], ['fpn', 1], ['blank']]); c.allies[0].hp = 100;
  c = A.act(c, {type: 'use', k: 0, to: 'f0'}).state; assert.deepEqual([100000 - c.foes[0].hp, c.foes[0].psn], [24, 12], 'Épée 2 + Poison de la moitié');
  c = A.act(c, {type: 'use', k: 1, to: 'f1'}).state; assert.equal(c.allies[0].hp, 112, 'le héros récupère la moitié des dégâts');
  c = A.act(c, {type: 'use', k: 2, to: 'hero'}).state; assert.deepEqual([c.allies[0].hp, c.allies[0].shield], [146, 20], 'Soin 2 + Bouclier de la moitié');
  c = A.act(c, {type: 'use', k: 3}).state; assert.deepEqual(c.foes.map(f => f.psn), [24, 12, 12], 'Fauchage + Poison sur tous');
  const ctx = runes => ({unit: {atk: 12, def: 20, heal: 17}, runes, allies: [{id: 'hero', hp: 330, maxHp: 330}]});
  assert.equal(A.amount(ctx(['tranchant']), {k: 'vpn', v: 2}), 36, 'une Lame suit les Runes d’Épée'); assert.equal(A.amount(ctx(['herboriste']), {k: 'hsh', v: 1}), 34); assert.equal(A.amount(ctx(['faux']), {k: 'fpn', v: 1}), 24);
});

test('12.194.0 : Runes légendaires', () => {
  const start = (runes, faces) => { let {c} = fresh(stats, 5, runes); setFaces(c, faces); calm(c); return c; };
  const lost = c => c.foes.map(f => 100000 - f.hp);
  let c = use(start(['tempete'], [['all', 1], ['blank'], ['blank'], ['blank'], ['blank']])); c = A.act(c, {type: 'use', k: 0}).state; assert.deepEqual(lost(c), [48, 48, 48], 'Tempête : +1 point, deux coups');
  c = use(start(['hydre'], [['atk', 2], ['blank'], ['blank'], ['blank'], ['blank']])); c.foes[0].hp = 10; let o = A.act(c, {type: 'use', k: 0, to: 'f0'}); assert.ok(o.events.some(e => e.t === 'hydre')); assert.equal(o.state.dice[0].used, false, 'Hydre : le dé se rejoue');
  o = A.act(o.state, {type: 'use', k: 0, to: 'f1'}); assert.equal(o.state.dice[0].used, true); assert.ok(!o.events.some(e => e.t === 'hydre'), 'une fois par tour');
  c = start(['egide'], [['blank'], ['blank'], ['blank'], ['blank'], ['blank']]); c.allies[0].shield = 40; c.foes[2].hp = 500; assert.equal(A.act(c, {type: 'end'}).state.foes[2].hp, 480, 'Égide : la moitié du Bouclier sur le plus faible');
  c = use(start(['contagion'], [['blank'], ['blank'], ['blank'], ['blank'], ['blank']])); c.foes[0].psn = 30; c.foes[0].hp = 5; c = A.act(c, {type: 'end'}).state; assert.deepEqual(c.foes.map(f => f.psn), [30, 30, 30], 'Contagion : le Poison passe sur les autres');
  c = start(['vide'], [['blank'], ['blank'], ['atk', 1], ['atk', 1], ['atk', 1]]); c = A.act(c, {type: 'done'}).state; assert.deepEqual(lost(c), [48, 48, 48], 'Vide hurlant : 2 faces Vides, chacune une Épée 2 sur tous');
  c = use(start(['pacte'], [['heal', 2], ['blank'], ['blank'], ['blank'], ['blank']])); c = A.act(c, {type: 'use', k: 0, to: 'hero'}).state; assert.deepEqual(lost(c), [24, 24, 24], 'Pacte : le Soin frappe tout le monde');
  c = use(start(['lien'], [['blank'], ['blank'], ['blank'], ['blank'], ['atk', 1]])); c = A.act(c, {type: 'use', k: 4, to: 'f0'}).state; assert.equal(lost(c)[0], 24, 'Lien d’âme : le dé du familier joue deux fois');
  c = start(['eternel'], [['atk', 1], ['atk', 1], ['atk', 1], ['atk', 1], ['atk', 1]]); assert.equal(c.rolls, 4, '+1 Relance'); c = A.act(c, {type: 'end'}).state; assert.equal(c.rolls, 4 + 4, 'les 4 Relances gardées');
  c = use(start(['frenesie'], [['atk', 1], ['atk', 1], ['atk', 1], ['atk', 1], ['blank']]));
  for (const k of [0, 1, 2, 3]) { o = A.act(c, {type: 'use', k, to: 'f0'}); c = o.state; } assert.equal(lost(c)[0], 12 + 18 + 27 + 36, 'Frénésie : ×1,5 à chaque Épée, ×3 au plus');
  assert.deepEqual(o.events.find(e => e.t === 'calc').calc, [['×', 3, 'frenesie']], 'le calcul du coup est envoyé à l’écran');
  c = use(start(['soif'], [['atk', 2], ['blank'], ['blank'], ['blank'], ['blank']])); c.allies[0].hp = 100; c = A.act(c, {type: 'use', k: 0, to: 'f0'}).state; assert.equal(c.allies[0].hp, 106, 'Soif de sang : 25 % des dégâts');
  let run = A.newRun({stats, seed: 5}); run.runes = ['forgevive']; const sum = R => R.dice.map(d => d.faces.reduce((t, f) => t + f.v, 0));
  const k = A.startFight(run); k.over = 'win'; const r = A.finish(run, k); assert.deepEqual(sum(r), sum(run).map(v => v + 1), 'Forge vivante : +1 point sur chaque dé (sa face la plus faible)');
  /* Combo avec : ce qui va avec dans la run */
  assert.deepEqual(A.combosOf(A.newRun({stats, seed: 5}), 'lien'), [['ton familier', 'your familiar']]);
});
