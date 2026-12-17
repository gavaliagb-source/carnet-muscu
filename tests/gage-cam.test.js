/* 12.203.0 : compteur de répétitions du gage (gage-cam.js), avec un corps 3D articulé */
const test = require('node:test'), assert = require('node:assert/strict'), {GageCount: C} = require('../gage-cam.js');
const rad = d => d * Math.PI / 180;
/* Corps vu de côté (mètres, y vers le bas). tilt : buste ; el, kn, hip : angles ; hip2, kn2 : jambe de l'autre côté (fente) ; arms : direction des bras */
function body({tilt = 0, el = 170, kn = 170, hip = 175, kn2 = kn, hip2 = hip, vis = 1}) {
  const w = Array.from({length: 33}, () => [0, 0, 0]), p = Array.from({length: 33}, () => [0, 0, vis]), T = .5, dir = (o, a, L) => [o[0] + Math.sin(rad(a)) * L, o[1] - Math.cos(rad(a)) * L, o[2]];
  for (const o of [0, 1]) { const z = o ? .15 : -.15, h = [0, 0, z], s = dir(h, tilt, T), H = o ? hip2 : hip, K = o ? kn2 : kn;
    w[23 + o] = h; w[11 + o] = s; const th = tilt + H, k = dir(h, th, .42); w[25 + o] = k; w[27 + o] = dir(k, th + (180 - K), .42);
    /* bras vers le sol : la main reste sous l'épaule, le coude plie en arrière */
    const up = tilt > 50, L = .28, reach = 2 * L * Math.sin(rad(el / 2)), off = Math.acos(Math.min(1, reach / 2 / L)), a = 180 + (up ? off * 180 / Math.PI : 0), e = dir(s, a, L); w[13 + o] = e; w[15 + o] = up ? [s[0], s[1] + reach, z] : dir(e, a, L); }
  return {p, w};
}
const run = (kind, poses, step = 100) => { const c = C.make(kind), out = []; let t = 1000; for (const q of poses) { const b = q ? body(q) : {p: null, w: null}; out.push(c.push(t, b.p, b.w)); t += step; } return {n: c.n, out, hints: out.map(x => x.hint)}; };
const wave = (n, f, per = 16) => Array.from({length: n * per + 8}, (_, i) => f(.5 - .5 * Math.cos(Math.min(i, n * per) / per * 2 * Math.PI)));
test('pompes : 10 complètes = 10, une demi-pompe ne compte pas', () => {
  assert.equal(run('push', wave(10, k => ({tilt: 80, el: 165 - k * 80}))).n, 10);
  const r = run('push', wave(5, k => ({tilt: 80, el: 165 - k * 35}))); assert.equal(r.n, 0); assert.ok(r.hints.includes('low'));
});
test('pompes : plier les bras debout ne compte pas, sortir de l’image non plus', () => {
  const r = run('push', wave(6, k => ({tilt: 5, el: 165 - k * 100}))); assert.equal(r.n, 0); assert.ok(r.hints.includes('push'));
  assert.ok(run('push', Array(30).fill(null)).hints.includes('body'));
});
test('pompes : image par image lente (4 par seconde) et une image ratée', () => {
  const P = wave(4, k => ({tilt: 80, el: 165 - k * 80}), 10); P[13] = null; assert.equal(run('push', P, 250).n, 4);
});
test('pompes : un repère qui saute une image ne compte pas', () => {
  const P = Array.from({length: 60}, (_, i) => ({tilt: 80, el: i % 10 === 5 ? 80 : 160})); assert.equal(run('push', P).n, 0);
});
test('squats', () => {
  assert.equal(run('squat', wave(8, k => ({tilt: k * 30, kn: 172 - k * 90, hip: 175 - k * 95}))).n, 8);
  assert.equal(run('squat', wave(8, k => ({tilt: k * 10, kn: 172 - k * 40, hip: 175 - k * 40}))).n, 0);
});
test('fentes : un pied devant ; un squat ne compte pas comme une fente', () => {
  assert.equal(run('lunge', wave(6, k => ({kn: 170 - k * 85, kn2: 170 - k * 85, hip: 175 - k * 80, hip2: 175 - k * 10}))).n, 6);
  const r = run('lunge', wave(6, k => ({kn: 170 - k * 85, hip: 175 - k * 80}))); assert.equal(r.n, 0); assert.ok(r.hints.includes('split'));
});
test('burpees : debout, sol, debout ; toucher ses pieds ne compte pas', () => {
  const one = [...Array(6).fill({}), ...Array(4).fill({tilt: 60, hip: 70, kn: 80}), ...Array(6).fill({tilt: 80}), ...Array(4).fill({tilt: 50, hip: 70, kn: 90})];
  assert.equal(run('burpee', [...one, ...one, ...one, ...Array(6).fill({})]).n, 3);
  assert.equal(run('burpee', wave(5, k => ({tilt: k * 100, hip: 175 - k * 105}))).n, 0);
});
test('planche : secondes tenues, couché ou debout ne compte pas', () => {
  assert.equal(run('plank', Array(101).fill({tilt: 80})).n, 10); assert.equal(run('plank', Array(50).fill({tilt: 80, el: 20})).n, 0); assert.equal(run('plank', Array(50).fill({})).n, 0);
  assert.equal(run('plank', [...Array(31).fill({tilt: 80}), ...Array(40).fill({}), ...Array(21).fill({tilt: 80})]).n, 5);
});
test('tous les gages ont un compteur', () => assert.deepEqual(Object.keys(C.KIND).sort(), ['bu10', 'lu20', 'pl60', 'pu10', 'pu20', 'sq30']));

test('pompes de face : bras tendus, le buste mesure 40° ; chaque pompe compte (vidéo du propriétaire)', () => {
  assert.equal(run('push', [...Array(8).fill({tilt: 60, el: 160}), ...wave(6, k => ({tilt: 41 + k * 20, el: 158 - k * 55}))]).n, 6);
});
test('se replacer n’affiche pas « Descends plus bas »', () => {
  const r = run('push', [...wave(2, k => ({tilt: 80, el: 165 - k * 80})), ...Array(20).fill({tilt: 5, el: 130}), ...Array(3).fill({tilt: 80, el: 130}), ...Array(6).fill({tilt: 80, el: 160})]); assert.equal(r.n, 2); assert.equal(r.hints.includes('low'), false);
});
test('gym plein : la personne la plus grande et au centre est suivie', () => {
  const at = (cx, size) => Array.from({length: 33}, (_, i) => [cx + (i % 2 ? .15 : -.15) * size, 320 + (i / 32 - .5) * size, 1]), me = at(240, 500), her = at(415, 225);
  const b = C.better(her, [her, me], 480, 640); assert.ok(b && Math.abs(b.cx - 240) < 5); assert.equal(C.better(me, [her, me], 480, 640), null); assert.ok(C.box(her, 480, 640).ext < .42);
});
