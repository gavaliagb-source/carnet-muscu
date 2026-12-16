/* 12.163.0 : mesure du corps (pose.js) : côté visible, répétitions, angles, constats par famille d'exercice */
const test = require('node:test'), assert = require('node:assert/strict');
const {PoseRules: R} = require('../pose.js');
/* Personne vue de côté, tournée vers la droite, côté droit visible. f(k) → angle du coude et recul du coude pour l'image k */
function clip(n, f, o = {}) {
  return Array.from({length: n}, (_, k) => { const p = Array.from({length: 33}, () => [0, 0, .05]), m = f(k), S = [300 + (m.lean || 0), 300], H = [300, 460], set = (i, x, y, v = .97) => { p[i] = [x, y, v]; };
    const a = m.arm * Math.PI / 180, E = [S[0] + Math.sin(a) * 100, S[1] + Math.cos(a) * 100], b = a + (180 - m.el) * Math.PI / 180, W = [E[0] + Math.sin(b) * 90, E[1] + Math.cos(b) * 90];
    set(0, S[0] + 40, 240); set(12, ...S); set(11, S[0] + (o.wide || 20), S[1], .3); set(14, ...E); set(16, ...W); set(24, ...H); set(23, H[0] + 15, H[1], .3);
    const K = [H[0] + (m.kx == null ? 150 : m.kx), H[1] + (m.ky == null ? 10 : m.ky)]; set(26, ...K); set(28, K[0] + 20, K[1] + 150); set(30, K[0] + 10, K[1] + 170); set(32, K[0] + 60, K[1] + 175);
    return {t: k / 6, p}; });
}
const wave = (k, lo, hi) => lo + (hi - lo) * (.5 + .5 * Math.cos(k / 18 * 2 * Math.PI));
test('famille d’exercice d’après le nom', () => {
  assert.deepEqual(['Lever Seated Row', 'Rowing Assis (Machine)', 'Barbell Squat', 'Soulevé de terre', 'Développé couché', 'Dumbbell Shoulder Press', 'Lat Pulldown', 'Triceps Pushdown', 'Barbell Curl', 'Leg Curl', 'Upright Row', 'Plank'].map(n => R.kindOf(n)), ['row', 'row', 'squat', 'hinge', 'push', 'ohp', 'pull', 'tri', 'curl', '', '', '']);
});
test('rowing : 3 répétitions, côté droit, coude qui reste devant le dos = constat mesuré avec flèche vers l’arrière', () => {
  const A = R.analyze(clip(54, k => ({el: wave(k, 85, 172), arm: wave(k, 20, 80)})), 'row');
  assert.deepEqual([A.side, A.dir, A.view, A.reps, A.drv], ['d', 1, 'side', 3, 'el']); assert.ok(A.rng.el[0] < 95 && A.rng.el[1] > 165);
  assert.deepEqual(A.cands.map(c => [c.joint, c.dir, c.end]), [['coude', 'arriere', 'B']]); assert.ok(A.flexT.length === 3 && A.cands[0].t === A.flexT[1]);
  assert.ok(A.facts.some(x => /3 répétitions comptées/.test(x)) && A.facts.some(x => /Coude : de/.test(x)));
  /* coude qui passe derrière le dos : plus de constat */
  assert.deepEqual(R.analyze(clip(54, k => ({el: wave(k, 85, 172), arm: wave(k, -25, 80)})), 'row').cands, []);
  /* buste qui balance beaucoup */
  assert.ok(R.analyze(clip(54, k => ({el: wave(k, 85, 172), arm: wave(k, -25, 80), lean: wave(k, -50, 40)})), 'row').cands.some(c => c.joint === 'epaule'));
});
test('curl : coude qui se promène ; vue de face : aucun constat ; trop peu d’images ou personne : rien', () => {
  assert.deepEqual(R.analyze(clip(54, k => ({el: wave(k, 50, 165), arm: wave(k, 0, 45)})), 'curl').cands.map(c => c.joint), ['coude']);
  assert.deepEqual(R.analyze(clip(54, k => ({el: wave(k, 50, 165), arm: 5})), 'curl').cands, []);
  const front = R.analyze(clip(54, k => ({el: wave(k, 85, 172), arm: wave(k, 20, 80)}), {wide: 150}), 'row'); assert.equal(front.view, 'front'); assert.deepEqual(front.cands, []);
  assert.equal(R.analyze(clip(5, () => ({el: 90, arm: 10})), 'row'), null); assert.equal(R.analyze(Array.from({length: 30}, (_, k) => ({t: k})), 'row'), null);
  /* mouvement immobile : pas de répétition inventée */
  assert.equal(R.analyze(clip(40, () => ({el: 120, arm: 30})), 'row').reps, 0);
});
test('squat : hanche qui reste au-dessus du genou', () => {
  /* genou et cheville fixes, la hanche descend jusqu'à h pixels au-dessus du genou */
  const sq = h => Array.from({length: 54}, (_, k) => { const z = .5 - .5 * Math.cos(k / 18 * 2 * Math.PI), p = Array.from({length: 33}, () => [0, 0, .05]), set = (i, x, y, v = .97) => { p[i] = [x, y, v]; };
    const H = [440 - 140 * z, 460 + (160 - h) * z], S = [H[0] + 60 * z, H[1] - 160]; set(0, S[0] + 30, S[1] - 50); set(12, ...S); set(11, S[0] + 20, S[1], .3); set(14, S[0] + 10, S[1] + 90); set(16, S[0] + 20, S[1] + 170); set(24, ...H); set(23, H[0] + 15, H[1], .3);
    set(26, 450, 620); set(28, 430, 770); set(30, 420, 790); set(32, 480, 795); return {t: k / 6, p}; });
  assert.deepEqual(R.analyze(sq(60), 'squat').cands.map(c => [c.joint, c.dir]), [['hanche', 'bas']]);
  assert.deepEqual(R.analyze(sq(0), "squat").cands, []);
});
test('12.164.0 : tirage assis puis se relève à la fin : zone des répétitions, bassin stable, « décolle du siège » contredit', () => {
  /* 54 images de tirage (genou au-dessus de la hanche, fixe), puis 14 images où la personne se relève (le genou passe sous la hanche) */
  const F = clip(68, k => k < 54 ? {el: wave(k, 60, 160), arm: wave(k, 15, 140), kx: 140, ky: -90} : {el: 160, arm: 150, kx: 140 - (k - 53) * 6, ky: -90 + (k - 53) * 14});
  const A = R.analyze(F, 'pull');
  assert.equal(A.reps, 3); assert.equal(A.cut, 1); assert.ok(A.zone[1] < 54 / 6 + .7 && A.zone[1] > 8, A.zone); assert.ok(A.seatOk);
  assert.ok(A.facts.some(x => /n'est pas jugé/.test(x)) && A.facts.some(x => /ne décolle pas/.test(x)));
  assert.equal(R.contra(A, 'Rester assis sur le banc. Le bassin décolle entièrement du siège.'), 'seat');
  assert.equal(R.contra(A, 'Hips lift off the seat'), 'seat');
  assert.equal(R.contra(A, 'Trop d’élan avec le buste'), A.swing < 15 ? 'swing' : '');
  assert.equal(R.contra(A, 'Tends plus les bras en haut'), 'ext');
  assert.equal(R.contra(A, 'Tire la barre jusqu’au haut de la poitrine'), '');
  /* squat : la hanche bouge, rien n'est contredit sur le siège */
  assert.equal(R.contra({...A, kind: 'squat', seatOk: false}, 'Tes fesses décollent'), '');
  /* vidéo sans installation ni relevé : pas de coupe */
  assert.ok(!R.analyze(clip(54, k => ({el: wave(k, 60, 160), arm: wave(k, 15, 140), kx: 140, ky: -90})), 'pull').cut);
});
