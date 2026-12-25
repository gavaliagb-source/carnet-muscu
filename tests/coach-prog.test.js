const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../coach-prog.js');

const MAR = `NOM: Marathon de Montréal
OBJECTIF: course | 2027-05-23 | Marathon 42,2 km
SEANCE: EF45 | run | Footing facile 45 min
- run | time | 2700
SEANCE: FRAC | run | 6 × 1 km
- warm | time | 900
- x6
-- run | dist | 1
-- rest | time | 120
- cool | time | 600
SEANCE: SL | run | Sortie longue
- run | dist | 14
SEANCE: MOB | etirement | Mobilité hanches
NUTRITION: 1-22 | 2600 kcal | 160 g
SEMAINE: 1-3 | Base | lun Push A ; mar EF45 ; jeu FRAC ; sam SL ; dim MOB
SEMAINE: 4 | Légère | lun Push A léger ; mar EF45
SEMAINE: 5-21 | Construction | lun Push A ; mar EF45 ; jeu FRAC ; sam SL`;

test('Programme marathon : durée jusqu’à la date, séances, semaines par plages, légères', () => {
  const p = P.parse(MAR, {today: '2026-12-25'});
  assert.equal(p.a, '2026-12-21', 'commence le lundi de la semaine');
  assert.equal(p.w, 22, 'jusqu’à la semaine de la course (dimanche 23 mai = semaine 22)');
  assert.equal(p.g.km, 42.2);
  assert.deepEqual(Object.keys(p.ses), ['ef45', 'frac', 'sl', 'mob']);
  assert.equal(p.ses.frac.steps[1].x, 6); assert.equal(p.ses.mob.k, 'st');
  assert.equal(p.wk[0].it.length, 5); assert.equal(p.wk[3].it[0].lite, 1); assert.equal(p.wk[3].it[0].ref, 'Push A');
  assert.deepEqual(p.dl, [4]);
  const c = P.check(p, {});
  assert.ok(c.some(x => x.code === 'holes'), 'semaine 22 sans rien = signalée');
  assert.ok(!c.some(x => x.lv === 'danger'), JSON.stringify(c));
});

test('Sécurité : 300 lb → 200 lb en un mois à 500 kcal = bloqué', () => {
  const p = P.parse(`OBJECTIF: poids | 2027-01-25 | 200 lb\nNUTRITION: 1-5 | 500 kcal | 150 g\nSEMAINE: 1-5 | Coupe | lun Full body ; mer EF45`, {today: '2026-12-25'});
  const c = P.check(p, {w0: 300, u: 'lb'}), codes = c.filter(x => x.lv === 'danger').map(x => x.code);
  assert.ok(codes.includes('wfast')); assert.ok(codes.includes('kcal'));
  assert.ok(c.find(x => x.code === 'wfast').ok >= 33, 'propose une durée réaliste');
});

test('Sécurité : objectif raisonnable passe ; kg et lb mélangés ; marathon trop court bloqué', () => {
  const p = P.parse(`OBJECTIF: poids | 2027-03-15 | 150 lb\nNUTRITION: 1-12 | 2100 kcal | 170 g\nSEMAINE: 1-12 | Coupe | lun Push ; mer Pull ; ven Legs`, {today: '2026-12-25'});
  assert.ok(!P.check(p, {w0: 160, u: 'lb'}).some(x => x.lv === 'danger'));
  assert.ok(!P.check(p, {w0: 72.5, u: 'kg'}).some(x => x.lv === 'danger'), '72,5 kg = 160 lb');
  const m = P.parse(`OBJECTIF: course | 2027-02-01 | Marathon\nSEMAINE: 1-6 | Base | mar EF`, {today: '2026-12-25'});
  assert.ok(P.check(m, {}).some(x => x.code === 'racefast' && x.lv === 'danger'));
  const pas = P.parse(`OBJECTIF: force | 2026-01-01 | Squat (Barre) 315 lb\nSEMAINE: 1 | x | lun A`, {today: '2026-12-25'});
  assert.ok(P.check(pas, {}).some(x => x.code === 'past'));
});

test('Un an : 52 semaines au plus ; plus loin = signalé', () => {
  const p = P.parse(`OBJECTIF: course | 2027-12-19 | Marathon\nSEMAINE: 1-52 | Base | mar EF`, {today: '2026-12-25'});
  assert.equal(p.w, 52); assert.ok(!P.check(p, {}).some(x => x.code === 'long'));
  const q = P.parse(`OBJECTIF: course | 2028-06-01 | Marathon\nSEMAINE: 1-52 | Base | mar EF`, {today: '2026-12-25'});
  assert.ok(P.check(q, {}).some(x => x.code === 'long'));
});

test('Jour d’un programme, ligne de poids, saut de volume', () => {
  assert.deepEqual(P.dayOf('2026-12-21', 4, '2026-12-25'), {w: 1, d: 4});
  assert.equal(P.dayOf('2026-12-21', 1, '2026-12-28'), null);
  assert.equal(Math.round(P.lineAt('2027-01-04', 160, 150, '2027-03-15', '2027-02-08') * 10) / 10, 155);
  const j = P.parse(`OBJECTIF: course | 2027-03-01 | 10 km\nSEANCE: A | run | a\n- run | time | 3600\nSEANCE: B | run | b\n- run | time | 7200\nSEMAINE: 1 | x | mar A\nSEMAINE: 2 | x | mar B\nSEMAINE: 3-10 | x | mar B`, {today: '2026-12-25'});
  assert.ok(P.check(j, {}).some(x => x.code === 'jump' && x.w === 2));
});

test('Réponses abîmées : jamais de plantage', () => {
  for (const s of ['', 'SEMAINE:', 'OBJECTIF: poids', 'SEANCE: | run', 'SEMAINE: 99-200 | lun A', '- x3\n-- run', 'NUTRITION: a | b']) {
    const p = P.parse(s, {today: '2026-12-25'}); assert.ok(p.w >= 1 && p.w <= 52); P.check(p, {});
  }
});
