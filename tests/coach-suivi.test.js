const test = require('node:test');
const assert = require('node:assert/strict');
const R = require('../coach-suivi.js');
const PR = require('../coach-prog.js');

const LB = 2.2046;
/* Perte : 200 → 180 lb en 13 semaines (1,5 lb par semaine, 0,75 % du poids) */
const CUT = {k: 'poids', a: '2026-11-02', d: '2027-02-01', v0: 200, v: 180};
const BULK = {k: 'poids', a: '2026-11-02', d: '2027-03-01', v0: 150, v: 158};
/* Une semaine normale de perte : tout va bien */
const wk = o => ({wk: '2026-12-07', ses: 3, sesP: 3, wn: 3, rate: -1.5, bw: 194, pw: -1.5, age: 35, pzW: 99, kgU: LB, kcSrc: 'f', kcT: 1900, floor: 1600, fdN: 5, kc: 1880, defW: 5, pace: 1, ...o});
const V = (g, W, q, H, ctx, P) => R.verdict(g, P || {}, W, q || {}, H || [], ctx || {});

test('objectif de poids : mêmes seuils de sécurité que les programmes du coach', () => {
  /* 1 % du poids par semaine : refusé des deux côtés ; juste en dessous : accepté des deux côtés */
  const prog = (v, weeks) => PR.check({err: [], g: {k: 'poids', v, u: 'lb'}, w: weeks, nu: [], wk: Array.from({length: weeks}, () => ({it: [{ref: 'a'}]})), ses: {}}, {w0: 200, u: 'lb', today: '2026-12-01'}).filter(x => x.code === 'wfast').length;
  const mine = (v, weeks) => R.checkGoal('poids', {w0: 200, v, kgU: LB, weeks}).filter(x => x.code === 'wfast').length;
  for (const [v, w] of [[170, 10], [180, 9], [180, 10], [180, 11], [190, 4], [190, 6]]) assert.equal(mine(v, w), prog(v, w), `${v} lb en ${w} semaines`);
  assert.equal(R.LIM.pct, 1); assert.equal(R.LIM.kcal, 1200); assert.equal(R.LIM.lowLb, 88);
  assert.equal(R.runWeeks(42.2, 0), 12); assert.equal(R.runWeeks(21.1, 0), 8); assert.equal(R.runWeeks(10, 0), 4); assert.equal(R.runWeeks(5, 0), 2);
});

test('objectif de poids : ce qui est bloqué avant de commencer', () => {
  const c = o => R.checkGoal('poids', {w0: 200, v: 180, kgU: LB, weeks: 13, hm: 1.75, ...o}).map(x => x.lv + ':' + x.code);
  assert.deepEqual(c({}), ['warn:wbrisk']);
  assert.deepEqual(c({weeks: 20}), []);
  assert.ok(c({weeks: 8}).includes('danger:wfast'));
  assert.equal(R.checkGoal('poids', {w0: 200, v: 180, kgU: LB, weeks: 8}).find(x => x.code === 'wfast').ok, 10, 'dit combien de semaines il faut');
  assert.ok(c({fragile: 1}).includes('danger:fragile'), 'mineur ou poids déjà bas : pas de perte');
  assert.ok(c({v: 120, weeks: 60}).includes('danger:bas'), '120 lb pour 1,75 m : indice de masse corporelle sous 18,5');
  assert.equal(R.checkGoal('poids', {w0: 200, v: 120, kgU: LB, weeks: 60, hm: 1.75}).find(x => x.code === 'bas').min, 125);
  assert.ok(c({v: 80, weeks: 200, hm: 0}).includes('danger:wlow'));
  assert.deepEqual(c({v: 200.4}), ['danger:same']);
  assert.deepEqual(c({w0: 0}), ['danger:w0']);
  /* prise : jamais bloquée, avertie si trop rapide */
  assert.deepEqual(R.checkGoal('poids', {w0: 150, v: 158, kgU: LB, weeks: 17}).map(x => x.code), []);
  assert.deepEqual(R.checkGoal('poids', {w0: 150, v: 160, kgU: LB, weeks: 8}).map(x => x.lv + ':' + x.code), ['warn:wgain']);
  /* en kilos */
  assert.ok(R.checkGoal('poids', {w0: 90, v: 80, kgU: 1, weeks: 8}).some(x => x.code === 'wfast'));
  assert.ok(R.checkGoal('poids', {w0: 60, v: 38, kgU: 1, weeks: 80}).some(x => x.code === 'wlow'));
});

test('autres objectifs : vérifications', () => {
  assert.deepEqual(R.checkGoal('force', {cur: 250, tv: 300, weeks: 16}).map(x => x.code), []);
  assert.deepEqual(R.checkGoal('force', {cur: 250, tv: 300, weeks: 4}).map(x => x.lv + ':' + x.code), ['warn:ffast']);
  assert.deepEqual(R.checkGoal('force', {cur: 250, tv: 240, weeks: 8}).map(x => x.lv + ':' + x.code), ['danger:deja']);
  assert.deepEqual(R.checkGoal('force', {cur: 0, tv: 100, weeks: 8}).map(x => x.code), ['fnew']);
  assert.deepEqual(R.checkGoal('course', {cur: 3, v: 10, weeks: 8}).map(x => x.code), []);
  assert.deepEqual(R.checkGoal('course', {cur: 3, v: 10, weeks: 2}).map(x => x.lv + ':' + x.code), ['warn:racefast']);
  assert.deepEqual(R.checkGoal('course', {cur: 5, v: 42.2, weeks: 6}).map(x => x.lv + ':' + x.code), ['danger:racefast']);
  assert.deepEqual(R.checkGoal('course', {cur: 9, v: 10, weeks: 2}).map(x => x.code), [], 'déjà presque à la distance');
  assert.deepEqual(R.checkGoal('course', {cur: 12, v: 10, weeks: 4}).map(x => x.code), ['deja']);
  assert.deepEqual(R.checkGoal('regul', {n: 3, cur: 2}).map(x => x.code), []);
  assert.deepEqual(R.checkGoal('regul', {n: 5, cur: 1}).map(x => x.code), ['rsaut']);
  assert.deepEqual(R.checkGoal('regul', {n: 7, cur: 6}).map(x => x.code), ['rrepos']);
  assert.deepEqual(R.checkGoal('regul', {n: 0}).map(x => x.code), ['rnone']);
});

test('progression d’un objectif de poids', () => {
  const p = (cur, day, o) => R.prog(CUT, {cur, n7: 3, nAll: 12, kgU: LB, ...o}, day);
  assert.equal(p(199, '2026-11-06').st, 'debut', 'moins de 10 jours : trop tôt');
  assert.equal(p(194, '2026-12-01', {nAll: 2}).st, 'debut', 'pas assez de pesées');
  const a = p(194, '2026-12-01'); assert.equal(a.st, 'ok'); assert.equal(a.p, 0.3); assert.equal(a.left, 14); assert.equal(a.wkN, 5); assert.equal(a.wks, 14);
  assert.equal(p(197, '2026-12-01').st, 'retard');
  assert.equal(p(190, '2026-12-01').st, 'avance');
  assert.equal(p(180.4, '2027-01-25').hit, false);
  assert.equal(p(179.8, '2027-01-25').st, 'atteint', 'la moyenne de la semaine y est');
  assert.equal(p(179.8, '2027-01-25', {n7: 1}).hit, false, 'une seule pesée ne suffit pas');
  /* la moyenne de 7 jours a en moyenne 3 jours de retard : on la compare à la ligne d'il y a 3 jours, pas à celle d'aujourd'hui */
  assert.equal(p(195.3, '2026-12-01').st, 'retard'); assert.equal(p(195.3, '2026-12-01', {lag: 6}).st, 'ok');
  const f = p(184, '2027-02-05'); assert.equal(f.st, 'fini'); assert.equal(f.p, 0.8);
  assert.deepEqual(R.endSum(CUT, f), {r: 'part', pct: 80});
  assert.equal(R.endSum(CUT, p(181.5, '2027-02-05')).r, 'presque');
  assert.equal(R.endSum(CUT, p(199.5, '2027-02-05')).r, 'debut');
  assert.deepEqual(R.endSum(CUT, p(179, '2027-02-05')), {r: 'ok', pct: 100});
  /* prise de poids */
  const b = R.prog(BULK, {cur: 154, n7: 3, nAll: 10, kgU: LB}, '2027-01-01'); assert.equal(b.p, 0.5); assert.equal(b.st, 'ok');
  assert.equal(R.prog(BULK, {cur: 158.2, n7: 2, nAll: 10, kgU: LB}, '2027-02-01').st, 'atteint');
  assert.equal(R.prog(BULK, {cur: 0}, '2027-02-01').st, 'debut', 'sans pesée, rien ne plante');
  /* après un ajustement (rythme plus doux), la ligne repart d'où la personne est : le chemin fait reste, le retard disparaît */
  assert.equal(p(197, '2026-12-28').st, 'retard');
  const re = R.prog({...CUT, d: '2027-04-05', la: '2026-12-21', lv: 197.2}, {cur: 197, nAll: 12, kgU: LB}, '2026-12-28');
  assert.equal(re.st, 'ok'); assert.equal(re.p, 0.15); assert.ok(re.exp > .14 && re.exp < .2, String(re.exp));
});

test('progression : maintien, force, course, régularité, programme', () => {
  const M = {k: 'maint', a: '2027-02-01', v: 180, w: 4};
  assert.equal(R.prog(M, {cur: 181, kgU: LB}, '2027-02-10').st, 'ok');
  assert.equal(R.prog(M, {cur: 184, kgU: LB}, '2027-02-10').st, 'retard');
  assert.equal(R.prog(M, {cur: 181, kgU: LB}, '2027-03-01').st, 'atteint');
  assert.equal(R.prog(M, {cur: 185, kgU: LB}, '2027-03-01').st, 'fini');
  assert.ok(Math.abs(R.band(180, LB) - 2.7) < .01); assert.equal(R.band(60, 1), 1);
  const F = {k: 'force', a: '2026-11-02', d: '2027-02-01', v0: 250, tv: R.e1(275, 5)};
  assert.ok(Math.abs(F.tv - 320.83) < .01);
  assert.equal(R.prog(F, {cur: 262}, '2026-11-10').st, 'debut');
  assert.equal(R.prog(F, {cur: 280}, '2026-12-14').st, 'ok');
  assert.equal(R.prog(F, {cur: 255}, '2026-12-28').st, 'retard');
  assert.equal(R.prog(F, {cur: 240}, '2026-12-28').p, 0, 'un recul ne donne jamais un progrès négatif');
  assert.equal(R.prog(F, {cur: 322, hit: false}, '2027-01-10').hit, false, 'il faut la vraie série, pas seulement l’estimation');
  assert.equal(R.prog(F, {cur: 322, hit: true}, '2027-01-10').st, 'atteint');
  assert.equal(R.prog(F, {cur: 300}, '2027-02-10').st, 'fini');
  const C = {k: 'course', a: '2026-11-02', d: '2027-01-11', v0: 3, v: 10};
  assert.equal(R.prog(C, {cur: 6.5}, '2026-12-07').st, 'ok');
  assert.equal(R.prog(C, {cur: 10.02}, '2026-12-20').st, 'atteint');
  assert.equal(R.prog(C, {cur: 4}, '2026-12-28').st, 'retard');
  const G = {k: 'regul', a: '2026-11-02', n: 3, w: 8};
  const wks = L => L.map(n => ({n, t: 3}));
  assert.equal(R.prog(G, {wk: []}, '2026-11-04').st, 'debut');
  let p = R.prog(G, {wk: wks([3, 4, 2, 3])}, '2026-12-01'); assert.equal(p.okW, 3); assert.equal(p.st, 'ok'); assert.equal(p.left, 5); assert.equal(p.over, false);
  p = R.prog(G, {wk: wks([3, 3, 1, 0])}, '2026-12-01'); assert.equal(p.st, 'retard'); assert.equal(p.miss2, true);
  assert.equal(R.prog(G, {wk: wks([3, 3, 3, 3, 3, 2, 3, 3, 3])}, '2027-01-05').st, 'atteint');
  const PL = {k: 'plan', a: '2026-11-02', w: 8};
  assert.equal(R.prog(PL, {done: 9, plan: 10}, '2026-12-01').st, 'ok');
  assert.equal(R.prog(PL, {done: 4, plan: 10}, '2026-12-01').st, 'retard');
  assert.equal(R.prog(PL, {done: 20, plan: 24}, '2026-12-28').st, 'atteint');
  const e = R.prog(PL, {done: 12, plan: 24}, '2026-12-28'); assert.equal(e.st, 'fini'); assert.deepEqual(R.endSum(PL, e), {r: 'part', pct: 50});
  assert.equal(R.prog({k: 'inconnu', a: '2026-11-02'}, {}, '2026-12-01').st, 'debut');
});

test('bilan, perte de poids : tout va bien, on ne touche à rien', () => {
  const v = V(CUT, wk());
  assert.deepEqual(v, {tone: 'bravo', code: 'bien', adj: null, focus: 'continuer', flags: []});
  assert.equal(V(CUT, wk(), {f: 2}).focus, 'faim');
  assert.equal(V(CUT, wk({wn: 2})).focus, 'peser3');
  assert.equal(V(CUT, wk({ses: 2})).focus, 'seances');
});

test('bilan, perte de poids : pas assez de pesées = aucun changement', () => {
  for (const W of [wk({rate: null}), wk({wn: 1}), wk({wn: 0, rate: null})]) { const v = V(CUT, W); assert.equal(v.code, 'peser'); assert.equal(v.adj, null); assert.equal(v.focus, 'peser3'); }
});

test('bilan, perte de poids : une semaine lente, on attend ; deux, on ajuste', () => {
  const slow = wk({rate: -.4});
  const a = V(CUT, slow); assert.equal(a.code, 'attendre'); assert.equal(a.adj, null);
  assert.equal(V(CUT, wk({rate: -.4, age: 16}), {}, [{w: '2026-11-30', c: 'attendre', q: {}}]).code, 'attendre', 'jamais d’ajustement avant 3 semaines');
  const b = V(CUT, slow, {}, [{w: '2026-11-30', c: 'attendre', q: {}}]); assert.equal(b.code, 'lent'); assert.deepEqual(b.adj, {k: 'kcal', d: -100}); assert.equal(b.tone, 'attention');
  assert.deepEqual(V(CUT, wk({rate: .3}), {}, [{w: '2026-11-30', c: 'attendre', q: {}}]).adj, {k: 'kcal', d: -150}, 'le poids remonte : un pas plus grand');
  /* un vieux bilan ne compte pas comme « la semaine d'avant » */
  assert.equal(V(CUT, slow, {}, [{w: '2026-11-09', c: 'attendre', q: {}}]).code, 'attendre');
  /* jamais sous le plancher */
  const c = V(CUT, wk({rate: -.4, kcT: 1650, kc: 1640}), {}, [{w: '2026-11-30', c: 'attendre', q: {}}]); assert.equal(c.code, 'plancher'); assert.equal(c.adj, null); assert.equal(c.focus, 'bouger');
  assert.equal(V(CUT, wk({rate: -.4, kcT: 1250, kc: 1240, floor: 0}), {}, [{w: '2026-11-30', c: 'lent', q: {}}]).code, 'plancher', 'jamais sous 1 200 kcal, même sans plancher connu');
  /* le plan se corrige déjà seul avec la vraie dépense : pas de proposition de calories */
  const d = V(CUT, wk({rate: -.4, kcSrc: 'r'}), {}, [{w: '2026-11-30', c: 'attendre', q: {}}]); assert.equal(d.code, 'lentauto'); assert.equal(d.adj, null);
});

test('bilan, perte de poids : plan pas suivi = on règle la cause, jamais de coupe', () => {
  const H = [{w: '2026-11-30', c: 'attendre', q: {}}];
  for (const [W, q, focus] of [[wk({rate: -.2}), {a: 2}, 'simplifier'], [wk({rate: -.2, kc: 2300}), {}, 'simplifier'], [wk({rate: -.2, ses: 1}), {}, 'seances'], [wk({rate: -.2, fdN: 2}), {a: 2}, 'noter'], [wk({rate: -.2}), {a: 2, s: 2}, 'sommeil']]) {
    const v = V(CUT, W, q, H); assert.equal(v.code, 'suivre', JSON.stringify(q)); assert.equal(v.adj, null); assert.equal(v.focus, focus);
  }
  /* démotivé deux semaines de suite : on propose un rythme plus doux, pas plus dur */
  const v = V(CUT, wk({rate: -.2}), {a: 2, v: 2}, [{w: '2026-11-30', c: 'suivre', q: {}}]); assert.equal(v.code, 'ralentir'); assert.deepEqual(v.adj, {k: 'pace'});
  assert.equal(V(CUT, wk({rate: -.2, pace: 0}), {a: 2, v: 2}, [{w: '2026-11-30', c: 'suivre', q: {}}]).code, 'suivre', 'déjà au rythme le plus doux');
  /* plan pas suivi mais le poids descend comme prévu : rien à corriger */
  assert.equal(V(CUT, wk(), {a: 2}).code, 'bien');
});

test('bilan, perte de poids : trop vite = on remonte les calories', () => {
  const v = V(CUT, wk({rate: -2.4})); assert.equal(v.code, 'vite'); assert.deepEqual(v.adj, {k: 'kcal', d: 150}); assert.deepEqual(v.flags, ['vite']);
  assert.deepEqual(V(CUT, wk({rate: -3.2})).adj, {k: 'kcal', d: 200});
  assert.equal(V(CUT, wk({rate: -2.4, kcSrc: 'r'})).adj, null);
  /* les trois premières semaines : c'est surtout de l'eau, on ne change rien */
  const e = V(CUT, wk({rate: -2.4, age: 12})); assert.equal(e.code, 'eau'); assert.equal(e.adj, null); assert.deepEqual(e.flags, []);
  /* plus vite que prévu sans être dangereux : +100 seulement si la personne le sent */
  assert.equal(V(CUT, wk({rate: -1.9, pw: -1.2})).code, 'rapide'); assert.equal(V(CUT, wk({rate: -1.9, pw: -1.2})).adj, null);
  assert.deepEqual(V(CUT, wk({rate: -1.9, pw: -1.2}), {e: 1}).adj, {k: 'kcal', d: 100});
});

test('bilan, perte de poids : épuisé = semaine de maintien, jamais de coupe', () => {
  const H = [{w: '2026-11-30', c: 'attendre', q: {e: 2}}];
  for (const q of [{e: 2, s: 2}, {e: 2, f: 2}, {e: 2, r: 2}]) { const v = V(CUT, wk({rate: -.9}), q, H); assert.equal(v.code, 'epuise'); assert.deepEqual(v.adj, {k: 'maint', days: 7}); assert.equal(v.tone, 'pause'); }
  assert.equal(V(CUT, wk({rate: -.9}), {e: 2}, H).code, 'epuise', 'à plat deux semaines de suite');
  assert.equal(V(CUT, wk({rate: -.9}), {f: 2}, [{w: '2026-11-30', c: 'bien', q: {f: 2}}]).code, 'epuise', 'faim difficile deux semaines de suite');
  assert.notEqual(V(CUT, wk({rate: -.9}), {e: 2}).code, 'epuise', 'une seule mauvaise semaine, sans autre signe');
  /* même lent depuis deux semaines : épuisé passe avant « lent » */
  assert.equal(V(CUT, wk({rate: -.5}), {e: 2, s: 2}, H).code, 'epuise');
  /* le poids ne baisse pas du tout : ce n'est pas le déficit, pas de semaine de maintien */
  const v = V(CUT, wk({rate: .1}), {e: 2, s: 2}, H); assert.equal(v.code, 'fatigue'); assert.equal(v.adj, null);
  /* encore épuisé juste après une semaine de maintien : rythme plus doux */
  assert.deepEqual(V(CUT, wk({rate: -.9, pzW: 1}), {e: 2, s: 2}, H).adj, {k: 'pace'});
  assert.equal(V(CUT, wk({rate: -.9, pzW: 1, pace: 0}), {e: 2, s: 2}, H).adj, null);
  /* 12 semaines de déficit de suite : pause */
  const l = V(CUT, wk({defW: 12})); assert.equal(l.code, 'longue'); assert.deepEqual(l.adj, {k: 'maint', days: 7});
});

test('bilan, perte de poids : personne fragile et entraîneur', () => {
  const v = V(CUT, wk(), {}, [], {fragile: 1}); assert.equal(v.code, 'bas'); assert.deepEqual(v.adj, {k: 'stop'});
  /* avec un vrai entraîneur : l'appli constate, c'est lui qui ajuste */
  const p = V(CUT, wk({rate: -2.4}), {}, [], {by: 'pt'}); assert.equal(p.code, 'vite'); assert.equal(p.adj, null); assert.equal(p.pt, 1); assert.deepEqual(p.flags, ['vite']);
  assert.equal(V(CUT, wk(), {}, [], {by: 'pt'}).pt, undefined);
  /* après une semaine de maintien : on ne juge pas la balance de cette semaine-là */
  const r = V(CUT, wk({rate: .6, pzIn: 1}), {}, [{w: '2026-11-30', c: 'epuise', q: {}}]); assert.equal(r.code, 'retour'); assert.equal(r.adj, null);
  /* douleur : toujours signalée */
  assert.deepEqual(V(CUT, wk(), {p: 2}).flags, ['douleur']);
});

test('bilan, prise de poids', () => {
  const w = o => wk({rate: .5, bw: 152, pw: .47, kcT: 2900, kc: 2850, ...o});
  assert.equal(V(BULK, w()).code, 'bien');
  assert.equal(V(BULK, w({rate: null})).code, 'peser');
  const g = V(BULK, w({rate: .9})); assert.equal(g.code, 'gras'); assert.deepEqual(g.adj, {k: 'kcal', d: -100});
  assert.equal(V(BULK, w({rate: .1})).code, 'attendre');
  const m = V(BULK, w({rate: .1}), {}, [{w: '2026-11-30', c: 'attendre', q: {}}]); assert.equal(m.code, 'manger'); assert.deepEqual(m.adj, {k: 'kcal', d: 150});
  assert.equal(V(BULK, w({rate: .1}), {f: 2}, [{w: '2026-11-30', c: 'attendre', q: {}}]).focus, 'liquide');
  const s = V(BULK, w({rate: .1, kc: 2400})); assert.equal(s.code, 'suivre'); assert.equal(s.adj, null);
  assert.equal(V(BULK, w({rate: .1}), {e: 2, s: 2}).code, 'fatigue');
});

test('bilan, maintien après un objectif', () => {
  const M = {k: 'maint', a: '2027-02-01', v: 180, w: 4}, w = o => wk({wk: '2027-02-15', w1: 180.5, ...o});
  assert.equal(V(M, w()).code, 'stable'); assert.equal(V(M, w()).tone, 'bravo');
  assert.equal(V(M, w({wn: 1})).code, 'peser');
  const d = V(M, w({w1: 176.5})); assert.equal(d.code, 'descend'); assert.deepEqual(d.adj, {k: 'kcal', d: 150});
  assert.equal(V(M, w({w1: 184})).code, 'attendre');
  const r = V(M, w({w1: 184}), {}, [{w: '2027-02-08', c: 'attendre', q: {}}]); assert.equal(r.code, 'remonte'); assert.deepEqual(r.adj, {k: 'kcal', d: -100});
});

test('bilan, force et course', () => {
  const F = {k: 'force', a: '2026-11-02', d: '2027-02-01', v0: 250, tv: 320};
  const w = o => ({wk: '2026-12-07', ses: 3, sesP: 3, exD: 3, stall: 0, dlW: 99, ...o});
  assert.equal(V(F, w()).code, 'bien');
  assert.equal(V(F, w({exD: 14})).code, 'pratique'); assert.equal(V(F, w({exD: null})).focus, 'pratique');
  const p = V(F, w({stall: 3})); assert.equal(p.code, 'plateau'); assert.deepEqual(p.adj, {k: 'deload'}); assert.equal(p.focus, 'varier');
  assert.equal(V(F, w({stall: 3, dlW: 2})).adj, null, 'décharge récente : on ne la repropose pas');
  const t = V(F, w(), {e: 2, s: 2}); assert.equal(t.code, 'fatigue'); assert.deepEqual(t.adj, {k: 'deload'});
  const d = V(F, w({stall: 4}), {p: 2}); assert.equal(d.code, 'douleur'); assert.equal(d.adj, null); assert.deepEqual(d.flags, ['douleur']);
  assert.equal(V(F, w(), {}, [], {}, {st: 'retard'}).code, 'patience');
  const C = {k: 'course', a: '2026-11-02', d: '2027-01-11', v0: 3, v: 10}, c = o => ({wk: '2026-12-07', ses: 2, sesP: 2, cdN: 2, ...o});
  assert.equal(V(C, c()).code, 'bien'); assert.equal(V(C, c()).focus, 'longue');
  assert.equal(V(C, c({cdN: 0})).code, 'pratique');
  assert.deepEqual(V(C, c({jump: 1})).flags, ['saut']);
  assert.equal(V(C, c(), {p: 2}).code, 'douleur');
  assert.equal(V(C, c(), {e: 2, r: 2}).code, 'fatigue');
  assert.equal(V(C, c(), {}, [], {}, {st: 'retard'}).focus, 'longue');
});

test('bilan, régularité et programme', () => {
  const G = {k: 'regul', a: '2026-11-02', n: 3, w: 8}, w = o => ({wk: '2026-12-07', ses: 3, sesP: 3, ...o});
  assert.equal(V(G, w()).code, 'bien'); assert.equal(V(G, w()).tone, 'bravo');
  assert.equal(V(G, w({ses: 0, sesP: 0})).code, 'bien', 'rien de prévu : rien de manqué');
  const m = V(G, w({ses: 1}), {o: 'temps'}); assert.equal(m.code, 'manque'); assert.equal(m.adj, null); assert.equal(m.focus, 'court');
  assert.equal(V(G, w({ses: 1}), {o: 'fatigue'}).focus, 'sommeil'); assert.equal(V(G, w({ses: 1}), {o: 'envie'}).focus, 'petit'); assert.equal(V(G, w({ses: 1}), {o: 'imprevu'}).focus, 'seances');
  /* deux semaines manquées : mieux vaut 2 séances tenues que 3 manquées */
  const b = V(G, w({ses: 1}), {}, [{w: '2026-11-30', c: 'manque', q: {}}]); assert.equal(b.code, 'baisser'); assert.deepEqual(b.adj, {k: 'ses', n: 2});
  assert.deepEqual(V(G, w({ses: 1}), {}, [], {}, {miss2: true}).adj, {k: 'ses', n: 2});
  assert.equal(V({...G, n: 1}, w({ses: 0, sesP: 1}), {}, [{w: '2026-11-30', c: 'manque', q: {}}]).code, 'manque', 'jamais sous une séance');
  assert.equal(V({k: 'plan', a: '2026-11-02', w: 8}, w({ses: 1}), {}, [{w: '2026-11-30', c: 'manque', q: {}}]).code, 'adapter');
  assert.equal(V(G, w({ses: 1}), {p: 2}).code, 'douleur');
});

test('jalons', () => {
  assert.deepEqual(R.miles(CUT, {p: .55, st: 'ok'}, {okW: 4, ci: 1}, {}), ['p25', 'p50', 's4', 'b1']);
  assert.deepEqual(R.miles(CUT, {p: .55, st: 'ok'}, {okW: 4, ci: 1}, {p25: 'x', s4: 'x', b1: 'x'}), ['p50']);
  assert.deepEqual(R.miles(CUT, {p: .9, st: 'debut'}, {}, {}), [], 'trop tôt pour fêter un chiffre');
  assert.deepEqual(R.miles({k: 'regul'}, {p: .5, st: 'ok'}, {okW: 8, laps: 2, half: 1, ci: 4}, {}), ['s4', 's8', 'tour1', 'tour2', 'mi', 'b1', 'b4']);
  assert.equal(R.topMile(['p25', 'p50', 's4', 'b1']), 'p50');
  assert.equal(R.topMile(['s4', 'tour2', 'b1']), 's4');
  assert.equal(R.topMile(['b1']), 'b1'); assert.equal(R.topMile([]), '');
});

test('rappels selon le niveau choisi', () => {
  const o = v => R.notifs({lv: 2, today: '2026-12-08', wk: '2026-12-07', due: 0, k: 'poids', wn: 0, ses: 0, sesP: 3, d: '2027-02-01', ...v}).map(x => x.code + '@' + x.d);
  assert.deepEqual(o({lv: 0}), []);
  assert.deepEqual(o({lv: 1}), ['bilan@2026-12-14']);
  assert.deepEqual(o({lv: 1, due: 1}), ['bilan@2026-12-08']);
  assert.deepEqual(o({}), ['peser@2026-12-10', 'seances@2026-12-10', 'bilan@2026-12-14', 'bientot@2027-01-25']);
  assert.deepEqual(o({wn: 2, ses: 2}), ['bilan@2026-12-14', 'bientot@2027-01-25'], 'tout est fait : pas de relance');
  assert.deepEqual(o({today: '2026-12-11'}), ['bilan@2026-12-14', 'bientot@2027-01-25'], 'le milieu de semaine est passé');
  assert.deepEqual(o({lv: 3}), ['peser1@2026-12-08', 'peser@2026-12-10', 'seances@2026-12-10', 'seances2@2026-12-12', 'peser@2026-12-12', 'bilan@2026-12-14', 'bientot@2027-01-25']);
  assert.deepEqual(o({lv: 3, k: 'regul', d: ''}), ['seances@2026-12-10', 'seances2@2026-12-12', 'bilan@2026-12-14']);
  assert.deepEqual(o({lv: 3, hit: 1}), [], 'objectif atteint : plus de relance');
  assert.deepEqual(o({lv: 3, over: 1, d: '2026-12-06'}), ['fin@2026-12-08'], 'date passée : un seul mot pour faire le point');
  const L = R.notifs({lv: 3, today: '2026-12-08', wk: '2026-12-07', due: 1, k: 'poids', wn: 0, ses: 0, sesP: 3, d: '2027-02-01'});
  assert.equal(new Set(L.map(x => x.id)).size, L.length, 'chaque rappel a son identifiant');
  assert.ok(L.every(x => /^oj/.test(x.id)));
});
