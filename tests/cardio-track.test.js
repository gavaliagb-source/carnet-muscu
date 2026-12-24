/* 12.249.0 : tracé d'une séance cardio (règles pures de cardio-track.js) */
const test = require('node:test'), assert = require('node:assert/strict');
const CT = require('../cardio-track.js');
/* course vers le nord : v m/s, un point par seconde, à partir de (lat0, t0) */
function run(tr, lat0, t0, secs, v, o = {}) { const dLat = v / 111320; for (let i = 0; i <= secs; i++) CT.add(tr, lat0 + dLat * i, -73.7 + (o.lon || 0), t0 + i, 5, o.alt ? o.alt(i) : 30, i === 0 && o.brk); return lat0 + dLat * secs; }

test('distance, temps par kilomètre et meilleurs temps', () => {
  const tr = CT.make('run'); run(tr, 45.5, 0, 2000, 3); /* 6 km à 3 m/s : 333 s par km */
  assert.ok(Math.abs(tr.m - 6000) < 30, 'distance ' + tr.m);
  const s = CT.summary(tr, {unit: 1000});
  assert.equal(s.sp.length, 5 + (s.m >= 6000 ? 1 : 0)); s.sp.forEach(x => assert.ok(Math.abs(x - 333) <= 3, 'km en ' + x));
  assert.ok(Math.abs(s.mv - 2000) <= 3); assert.ok(Math.abs(s.be.a - 333) <= 3); assert.ok(Math.abs(s.be.b - 1667) <= 6); assert.equal(s.be.c, undefined);
  assert.ok(tr.p.length < 1600, 'points espacés de 4 m au moins');
});
test('un arrêt ne compte pas dans le temps en mouvement ; une pause ouvre un nouveau morceau', () => {
  const tr = CT.make('run'); let lat = run(tr, 45.5, 0, 300, 3);
  for (let i = 301; i <= 420; i++) CT.add(tr, lat + (i % 2) * 1e-6, -73.7, i, 5, 30); /* 2 min à un feu rouge */
  lat = run(tr, lat, 421, 300, 3);
  const s1 = CT.summary(tr, {}); assert.ok(Math.abs(s1.m - 1800) < 25); assert.ok(s1.mv < 640 && s1.mv > 590, 'mouvement ' + s1.mv);
  CT.cut(tr); const far = lat + 0.01; run(tr, far, 800, 100, 3); /* pause, reprise 1 km plus loin : pas de distance fantôme */
  const s2 = CT.summary(tr, {}); assert.ok(Math.abs(s2.m - 2100) < 30, 'distance ' + s2.m); assert.equal(tr.b.length, 1);
  assert.ok(CT.unpack(s2.rt).includes(null), 'le dessin garde la coupure');
});
test('sauts du GPS, mauvaise précision et points hors du temps écartés', () => {
  const tr = CT.make('walk'); CT.add(tr, 45.5, -73.7, 0, 5, 30); CT.add(tr, 45.5001, -73.7, 10, 5, 30);
  assert.equal(CT.add(tr, 45.6, -73.7, 11, 5, 30), 0, 'saut de 11 km'); assert.equal(CT.add(tr, 45.5002, -73.7, 20, 80, 30), 0, 'précision 80 m');
  assert.equal(CT.add(tr, 45.5003, -73.7, 5, 5, 30), 0, 'temps qui recule'); assert.equal(CT.add(tr, NaN, -73.7, 30, 5, 30), 0);
  assert.ok(CT.add(tr, 45.5002, -73.7, 20, 5, 30) > 10); assert.equal(tr.p.length, 3);
});
test('pouls : moyenne, maximum, temps par zone ; dénivelé ; milles', () => {
  const tr = CT.make('run'); run(tr, 45.5, 0, 1200, 3, {alt: i => 30 + i / 20}); /* monte de 60 m */
  for (let t = 0; t <= 1200; t += 5) CT.hr(tr, t, t < 600 ? 120 : 171); CT.hr(tr, 1201, 400);
  const s = CT.summary(tr, {unit: 1609.344, maxHr: 190});
  assert.equal(s.hr[1], 171); assert.ok(s.hr[0] > 140 && s.hr[0] < 150); assert.ok(s.z[1] > 550 && s.z[4] > 550 && s.z[0] === 0, JSON.stringify(s.z));
  assert.ok(s.up > 50 && s.up < 65, 'dénivelé ' + s.up); assert.equal(s.sp.length, 2, 'deux milles'); assert.ok(s.hc.length <= 72);
});
test('tracé court : aller-retour du texte, dessin dans le cadre, résumé petit', () => {
  const tr = CT.make('bike'); let lat = 45.5; for (let i = 0; i < 3000; i++) CT.add(tr, lat + i * 6e-5, -73.7 + Math.sin(i / 200) * 0.01, i, 5, 30);
  const s = CT.summary(tr, {}), pts = CT.unpack(s.rt); assert.ok(pts.length > 40 && pts.length <= 95, 'points ' + pts.length);
  assert.ok(Math.abs(pts[0][0] - 45.5) < 1e-4 && Math.abs(pts[pts.length - 1][0] - tr.p[tr.p.length - 1][0]) < 1e-4);
  const d = CT.draw(pts, 300, 160, 10); assert.match(d.d, /^M[\d.]+ [\d.]+L/); d.d.match(/[\d.]+ [\d.]+/g).forEach(q => { const [x, y] = q.split(' ').map(Number); assert.ok(x >= 9 && x <= 291 && y >= 9 && y <= 151); });
  assert.ok(JSON.stringify(s).length < 2600, 'résumé de ' + JSON.stringify(s).length + ' caractères');
  assert.equal(CT.draw([[45, -73]], 300, 160), null);
});

test('tapis : pas, cadence, vitesse de la montre, effort', () => {
  const tr = CT.make('run');
  for (let t = 0; t <= 1800; t += 4) CT.hr(tr, t, t < 300 ? 110 : 150);
  let n = 0; for (let t = 0; t <= 1800; t += 10) { n += t % 120 < 60 ? 30 : 25; CT.steps(tr, t, n, t % 120 < 60 ? 4.1 : 2.5); }
  CT.steps(tr, 1805, n + 5, 4); /* moins de 10 s après le dernier : ignoré */
  const s = CT.summary(tr, {maxHr: 190, stride: 1.1, dm: 4200});
  assert.equal(s.st, n); assert.ok(s.cd.length > 10 && s.cd.length <= 72); assert.ok(Math.max(...s.cd) >= 175 && Math.min(...s.cd) <= 155);
  assert.ok(!s.ve, 'vitesse de la montre'); assert.ok(Math.max(...s.vs) >= 140 && Math.min(...s.vs) <= 95, 'sprints et récupérations visibles');
  assert.equal(s.dm, 4200); assert.ok(s.ef > 8 && s.ef < 15, 'effort ' + s.ef); assert.equal(s.mh, 190);
  assert.equal(CT.effort([[0, 60], [10, 60], [20, 60]], 190, 60), 0);
  const big = []; for (let t = 0; t <= 7200; t += 5) big.push([t, 180]); assert.ok(CT.effort(big, 190, 60) > 19 && CT.effort(big, 190, 60) <= 21);
});
test('tapis sans vitesse de la montre : vitesse estimée et marquée', () => {
  const tr = CT.make('walk'); let n = 0; for (let t = 0; t <= 600; t += 10) { n += 20; CT.steps(tr, t, n, null); }
  const s = CT.summary(tr, {stride: .75}); assert.equal(s.ve, 1); assert.equal(s.vs[3], Math.round(120 * .75 * 60 / 1000 * 10));
});
