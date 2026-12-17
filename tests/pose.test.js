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
  assert.deepEqual(['Lever Seated Row', 'Rowing Assis (Machine)', 'Barbell Squat', 'Soulevé de terre', 'Développé couché', 'Dumbbell Shoulder Press', 'Lat Pulldown', 'Triceps Pushdown', 'Barbell Curl', 'Leg Curl', 'Upright Row', 'Plank'].map(n => R.kindOf(n)), ['row', 'row', 'squat', 'hinge', 'push', 'ohp', 'pull', 'tri', 'curl', 'legcurl', '', '']);
  assert.deepEqual(['Bulgarian Split Squat', 'Fentes', 'Leg Press', 'Presse à cuisses', 'Barbell Hip Thrust', 'Pont fessier', 'Dumbbell Lateral Raise', 'Élévations latérales', 'Front Raise', 'Dips', 'Bench Dip', 'Standing Calf Raise', 'Mollets assis', 'Leg Extension', 'Hack Squat'].map(n => R.kindOf(n)), ['lunge', 'lunge', 'legpress', 'legpress', 'thrust', 'thrust', 'lat', 'lat', 'fraise', 'dip', 'dip', 'calf', 'calf', 'legext', 'squat']);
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
/* 12.165.0 : jambes. Vue de côté vers la droite ; f(k) → {kn: angle du genou, hp: angle hanche (épaule-hanche-genou), th: angle de la cuisse depuis la verticale, an: angle de la cheville, el: coude} */
function legClip(n, f) {
  const rot = (P, L, a) => [P[0] + Math.sin(a * Math.PI / 180) * L, P[1] + Math.cos(a * Math.PI / 180) * L];
  return Array.from({length: n}, (_, k) => { const m = f(k), p = Array.from({length: 33}, () => [0, 0, .05]), set = (i, P, v = .97) => { p[i] = [P[0], P[1], v]; };
    const H = [300, 400], th = m.th == null ? 90 : m.th, K = rot(H, 150, th), A = rot(K, 150, th - (180 - m.kn)), S = rot(H, 160, th + (m.hp == null ? 180 : m.hp)), E = rot(S, 100, 180 + 20), W = rot(E, 90, 180 + 20 + (180 - (m.el == null ? 170 : m.el)));
    const Tt = rot(A, 60, th - (180 - m.kn) + (m.an == null ? 90 : m.an) + 180);
    set(0, [S[0] + 30, S[1] - 40]); set(12, S); set(11, [S[0] + 15, S[1]], .3); set(14, E); set(16, W); set(24, H); set(23, [H[0] + 15, H[1]], .3); set(26, K); set(28, A); set(30, [A[0] - 15, A[1] + 10]); set(32, Tt);
    return {t: k / 6, p}; });
}
test('12.165.0 : fente, presse, hip thrust, leg curl, leg extension, mollets : constat quand c’est mal fait, rien quand c’est bien fait', () => {
  const cands = (k, f) => { const A = R.analyze(legClip(54, f), k); return [A.reps, A.cands.map(c => c.joint + ':' + c.titre.split(' ')[0])]; };
  /* fente : cuisse qui part de la verticale, genou de 175° à x */
  assert.deepEqual(cands('lunge', k => ({th: wave(k, 5, 60), kn: wave(k, 130, 175), hp: wave(k, 170, 175)})), [3, ['hanche:Descends']]);
  assert.deepEqual(cands('lunge', k => ({th: wave(k, 5, 80), kn: wave(k, 85, 175), hp: wave(k, 170, 175)}))[1], []);
  assert.equal(R.analyze(legClip(54, k => ({th: wave(k, 5, 80), kn: wave(k, 85, 175)})), 'lunge').deep, true);
  /* presse : genou de 170° à x */
  assert.deepEqual(cands('legpress', k => ({th: 90, kn: wave(k, 125, 170), hp: 100})), [3, ['genou:Descends']]);
  assert.deepEqual(cands('legpress', k => ({th: 90, kn: wave(k, 85, 170), hp: 100}))[1], []);
  /* hip thrust : hanche de 90° à x en haut */
  assert.deepEqual(cands('thrust', k => ({th: 90, kn: 90, hp: wave(k, 140, 90)})), [3, ['hanche:Monte']]);
  assert.deepEqual(cands('thrust', k => ({th: 90, kn: 90, hp: wave(k, 178, 90)}))[1], []);
  /* leg curl et leg extension (assis) */
  assert.deepEqual(cands('legcurl', k => ({th: 90, kn: wave(k, 170, 110), hp: 100})), [3, ['cheville:Plie']]);
  assert.deepEqual(cands('legcurl', k => ({th: 90, kn: wave(k, 170, 60), hp: 100}))[1], []);
  assert.deepEqual(cands('legext', k => ({th: 90, kn: wave(k, 150, 90), hp: 100})), [3, ['cheville:Tends']]);
  assert.deepEqual(cands('legext', k => ({th: 90, kn: wave(k, 176, 90), hp: 100}))[1], []);
  /* mollets : debout, la cheville bouge de 18° ou de 40° */
  assert.deepEqual(cands('calf', k => ({th: 0, kn: 178, an: wave(k, 108, 90)})), [3, ['cheville:Fais']]);
  assert.deepEqual(cands('calf', k => ({th: 0, kn: 178, an: wave(k, 130, 90)})), [3, []]);
});
test('12.165.0 : dips, élévations latérales (de face), profondeur qui contredit « descends plus bas »', () => {
  assert.deepEqual(R.analyze(clip(54, k => ({el: wave(k, 170, 112), arm: wave(k, 10, 40)})), 'dip').cands.map(c => c.titre), ['Descends plus bas']);
  const D = R.analyze(clip(54, k => ({el: wave(k, 170, 80), arm: wave(k, 10, 50)})), 'dip'); assert.deepEqual([D.cands, D.deep], [[], true]);
  assert.equal(R.contra(D, 'Descends un peu plus bas pour plus d’amplitude'), 'depth'); assert.equal(R.contra(D, 'Descends plus lentement'), '');
  /* élévations latérales filmées de face : bras qui monte à 50° ou à 88° du corps */
  const L1 = R.analyze(clip(54, k => ({el: 165, arm: wave(k, 10, 50)}), {wide: 150}), 'lat'), L2 = R.analyze(clip(54, k => ({el: 165, arm: wave(k, 10, 88)}), {wide: 150}), 'lat');
  assert.deepEqual([L1.view, L1.reps, L1.cands.map(c => c.titre), L2.cands], ['front', 3, ['Monte un peu plus haut'], []]); assert.ok(L1.facts[0].includes('bonne vue'));
  /* vue de face pour un autre exercice : toujours aucun constat */
  assert.deepEqual(R.analyze(clip(54, k => ({el: wave(k, 170, 112), arm: 10}), {wide: 150}), 'dip').cands, []);
});
