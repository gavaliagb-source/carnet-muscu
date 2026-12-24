const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {APP_VERSION} = require('../runelift-config');

/* 12.299.0 : le défi de la semaine en trois paliers. Jours actifs (jamais des séances), règle de marche, but tiré des vraies semaines, paliers payés une seule fois,
   séance supprimée, dimanche soir et lundi matin, boss du mois, plusieurs sortes de joueurs, carte à 390 et 320 px en fr et en.
   Usage : node tests/defi-semaine-browser.js http://localhost:8770/ [dossier des captures] */
const BASE = process.argv[2] || 'http://localhost:8770/', shots = process.argv[3];
const at = (d, h = 17) => new Date(2027, 0, d, h).toISOString(); /* janvier 2027 : le 4 est un lundi */
const lift = (w = 200, n = 3) => [{name: 'Squat (Barre)', sets: Array.from({length: n}, () => ({w: String(w), r: '5'}))}];
const run = (m, km, name = 'Course', inc) => [{name, sets: [{u: 'c', w: '', r: String(m), ...(km ? {km} : {}), ...(inc ? {inc} : {})}]}];
(async () => {
  const b = await chromium.launch(), errs = [];
  const open = async (S, now, o = {}) => {
    const c = await b.newContext({viewport: {width: o.w || 390, height: 1100}, locale: 'fr-CA', timezoneId: 'America/Toronto', reducedMotion: 'reduce', serviceWorkers: 'block'}), p = await c.newPage(); p.on('pageerror', e => errs.push(e.message)); await p.route(/^https:/, r => r.abort()); await p.clock.setSystemTime(new Date(now));
    await p.addInitScript(([s, v]) => { if (!localStorage.getItem('carnet-muscu-v1')) localStorage.setItem('carnet-muscu-v1', JSON.stringify({routines: [], gold: 500, ecoSeen: 1, goldVet: 1, eco2: {t: '2026-01-01T00:00:00Z', med: []}, ...s, settings: {onboarded: true, game: true, lang: 'fr', unit: 'lb', seenVer: v, newsDay: '2099-01-01', obAsk: true, guideOff: 1, tour: {main: 1, wo: 1, profile: 1, guild: 1}, name: 'T', sfx: false, ...(s.settings || {})}})); }, [S, APP_VERSION]);
    await p.goto(BASE); await p.waitForFunction(() => typeof weekDungeon0 === 'function' && window.rlBoot); await p.evaluate(() => { try { obClose(); } catch (e) {} closeAll(); }); return p;
  };
  /* semaines passées : L[i] = nombre de jours de muscu, la dernière = la semaine d'avant celle du 4 janvier */
  const past = L => L.flatMap((n, i) => Array.from({length: n}, (_, j) => ({id: `p${i}-${j}`, date: at(4 - 7 * (L.length - i) + j), routineName: 'A', duration: 50, exercises: lift()})));
  const add = (p, d, ex, id) => p.evaluate(([date, ex, id]) => { S.history.push({id, date, routineName: 'A', duration: 50, exercises: ex}); RC = {}; DV++; prcMemo = null; const o = syncSystem(); RC = {}; const w = weekDungeon(); return {o: Object.keys(o), n: w.cur, g: w.goal, done: w.done, paid: w.paid, gold: S.gold, ore: (S.mats || {}).ore || 0, ch: (S.chests || []).filter(c => c.dg).length}; }, [at(d), ex, id]);

  let p = await open({history: past([4, 4, 0, 4, 4])}, at(4, 9)), r;
  /* règle de marche : la vitesse décide, pas le nom */
  r = await p.evaluate(() => { const m = (n, r, km, inc) => Math.round(wcMin(n, {u: 'c', r: String(r), km, inc}) * 10) / 10; return [m('Course', 20, 4), m('Tapis roulant (course)', 10, .57), m('Course', 20), m('Marche extérieure', 30, 2), m('Marche extérieure', 30), m('Tapis roulant (marche)', 20, 1.5, 10), m('Vélo stationnaire', 15), m('Marche extérieure', 20, 2.5), m('Course', 9, .01), wcMin('Course', {u: 'c', r: '20', done: false})]; });
  assert.deepEqual(r, [20, 5, 20, 15, 15, 20, 15, 20, 9, 0]);
  /* but : la moyenne sans la semaine vide ; il ne bouge pas pendant la semaine */
  assert.deepEqual(await p.evaluate(() => { const w = weekDungeon0(); return [w.goal, w.cur, w.k]; }), [4, 0, '2027-01-04']);
  /* une petite marche ne compte pas ; deux marches de 15 minutes oui ; muscu + marche le même jour = un seul jour */
  r = await add(p, 4, run(11, .1, 'Marche extérieure'), 'a'); assert.equal(r.n, 0); r = await add(p, 4, run(15, 1, 'Marche extérieure'), 'b'); assert.equal(r.n, 0); r = await add(p, 4, run(15, 1, 'Marche extérieure'), 'c'); assert.equal(r.n, 1, '41 minutes de marche dans la journée'); assert.equal(r.gold, 520, 'palier 1 : +20 Or');
  r = await add(p, 4, lift(), 'd'); assert.equal(r.n, 1, 'des jours, pas des séances');
  /* palier 3 réussi avant le palier 2 : il attend, puis tout est payé une seule fois */
  r = await add(p, 5, run(30, 6), 'e'); assert.equal(r.n, 2); assert.equal(r.paid, false); assert.equal(await p.evaluate(() => weekDungeon().better), true); r = await add(p, 6, lift(), 'f'); assert.equal(r.done, false); const ore = r.ore;
  r = await add(p, 7, lift(), 'g'); assert.ok(r.o.includes('dungeon') && r.o.includes('dgPlus')); assert.deepEqual([r.n, r.g, r.done, r.paid, r.ch], [4, 4, true, true, 1]); assert.ok(r.ore >= ore + 3); const g = r.gold;
  r = await add(p, 8, lift(), 'h'); assert.deepEqual([r.gold, r.ch, r.o.includes('dungeon'), r.o.includes('dgPlus'), r.g], [g, 1, false, false, 4], 'rien payé deux fois, but fixe');
  /* boss du mois : le défi réussi compte une fois, et la petite marche ne vaut plus un jour en janvier (elle vaut encore en décembre) */
  assert.deepEqual(await p.evaluate(() => [trk().w, trkDays('2027-01-04', '2027-01-09').size]), [1, 5]);
  assert.deepEqual(await p.evaluate(() => { const H = S.history; S.history = ['2026-12-10', '2027-01-20'].map((d, i) => ({id: 'x' + i, date: new Date(d + 'T17:00:00').toISOString(), exercises: [{name: 'Marche extérieure', sets: [{u: 'c', w: '', r: '11', km: .1}]}]})); const o = [trkDays('2026-12-01', '2027-01-01').size, trkDays('2027-01-01', '2027-02-01').size]; S.history = H; RC = {}; return o; }), [1, 0]);
  /* séances supprimées : le défi repart, sans jamais repayer ; une vieille semaine gagnée avec l'ancienne règle reste gagnée */
  assert.deepEqual(await p.evaluate(() => { ['g', 'h'].forEach(forgetSession); RC = {}; return [!!S.dungeonLog['2027-01-04'], weekDungeon().done]; }), [false, false]); r = await add(p, 9, lift(), 'i'); assert.equal(r.done, true); assert.equal(r.gold, g, 'pas payé deux fois'); assert.equal(r.ch, 1);
  assert.equal(await p.evaluate(() => { S.dungeonLog['2026-12-14'] = '2026-12-19T12:00:00Z'; S.history.push({id: 'old', date: new Date(2026, 11, 15, 12).toISOString(), exercises: []}); forgetSession('old'); return !!S.dungeonLog['2026-12-14']; }), true);
  /* carte complète et bilan */
  await p.evaluate(() => { closeAll(); S.settings.qTab = 'w'; setRoot('village'); go('gquests'); document.querySelector('.spdet').open = true; }); await p.waitForSelector('.dgline.big .wcs'); assert.equal(await p.locator('.wcs').count(), 3); assert.equal(await p.locator('.wcs.ok').count(), 3); if (shots) await p.screenshot({path: shots + '/fini.png'});
  /* dimanche soir puis lundi matin */
  assert.deepEqual(await p.evaluate(() => [calendarWeekKey(new Date(2027, 0, 10, 23, 59)), weekDungeon0(new Date(2027, 0, 11, 0, 1)).cur]), ['2027-01-04', 0]);

  /* sortes de joueurs : [semaines passées, but attendu] */
  for (const [L, goal] of [[[], 2], [[1, 1, 1], 1], [[6, 7, 6, 7], 5], [[1, 6, 2, 5, 1, 6, 3, 4], 2], [[3, 3, 0, 0, 0, 3], 3]]) { const q = await open({history: past(L)}, at(4, 9)); assert.equal(await q.evaluate(() => weekDungeon0().goal), goal, 'but pour ' + L); await q.context().close(); }
  /* étirements seulement */
  { const q = await open({history: [], stretchLog: Array.from({length: 9}, (_, i) => ({id: 's' + i, date: at(2 - i * 2), name: 'E', sec: 600}))}, at(4, 9)); r = await q.evaluate(() => { S.stretchLog.push({id: 'n', date: new Date().toISOString(), name: 'E', sec: 240}); RC = {}; const a = weekDungeon0().cur; S.stretchLog.push({id: 'n2', date: new Date().toISOString(), name: 'E', sec: 300}); return [a, weekDungeon0().cur, weekDungeon0().plus.find(x => x.id === 'e').cur]; }); assert.deepEqual(r, [0, 1, 9]); await q.context().close(); }
  /* vraie séance, puis la carte en cours de semaine */
  for (const [w, lang] of [[390, 'fr'], [320, 'fr'], [390, 'en'], [320, 'en']]) {
    const q = await open({history: past([3, 3, 3]), settings: {lang}, routines: [{id: 'r1', name: 'A', exercises: [{name: 'Squat (Barre)', sets: 3, reps: '5', rest: 60}]}]}, at(5, 9), {w});
    await q.evaluate(() => { ask = () => true; startWorkout('r1'); closeAll(); S.active.exercises[0].sets.forEach(s => { s.w = '210'; s.r = '5'; s.done = true; }); finishWorkout(); }); await q.waitForSelector('.dgline'); assert.match(await q.textContent('.dgline'), lang === 'fr' ? /1 \/ 3 jours.*Encore 2 jours actifs/ : /1 \/ 3 days.*2 active days to go/); if (shots && w === 390 && lang === 'fr') await q.screenshot({path: shots + '/bilan.png'});
    await q.evaluate(() => { closeAll(); S.settings.qTab = 'w'; setRoot('village'); go('gquests'); document.querySelector('.spdet').open = true; }); await q.waitForSelector('.wcs'); assert.equal(await q.locator('.wcs.ok').count(), 1); assert.ok(await q.evaluate(() => document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('.wcs *')].every(e => e.getBoundingClientRect().right <= innerWidth)), 'rien ne dépasse à ' + w); if (shots) await q.screenshot({path: `${shots}/carte-${w}-${lang}.png`}); await q.context().close();
  }
  /* sans le jeu : rien n'est payé */
  { const q = await open({history: past([2]), settings: {game: false}}, at(4, 9)); assert.equal(await q.evaluate(() => { const g = S.gold; S.history.push({id: 'z', date: new Date().toISOString(), exercises: [{name: 'Squat (Barre)', sets: [1, 2, 3].map(() => ({w: '100', r: '5'}))}]}); RC = {}; potDgCheck(weekDungeon()); return S.gold - g + dgLine().length; }), 0); }
  assert.deepEqual(errs, []); await b.close(); console.log('Défi de la semaine : jours actifs, marche, but, trois paliers payés une fois, suppression, boss, sortes de joueurs, carte fr et en : OK');
})().catch(e => { console.error(e); process.exit(1); });
