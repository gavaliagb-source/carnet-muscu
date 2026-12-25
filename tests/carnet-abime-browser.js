const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {APP_VERSION} = require('../runelift-config');

/* 12.289.0 : une ligne abîmée dans le carnet (séance vide, liste devenue un nombre…) ne bloque plus l'appli ; un carnet normal n'est jamais touché ;
   une séance terminée est gardée une seule fois même si un calcul de récompense plante. Voir scripts/robot.js pour chercher d'autres cas.
   Usage : node tests/carnet-abime-browser.js http://localhost:8770/ */
const BASE = process.argv[2] || 'http://localhost:8770/';
const EX = [{name: 'Squat (Barre)', sets: [{w: 100, r: 5}]}], ok = () => ({settings: {onboarded: true, game: true, lang: 'fr', unit: 'kg', seenVer: APP_VERSION, newsDay: '2099-01-01', obAsk: true, tour: {main: 1, wo: 1}, name: 'Test', sfx: false, fr: {list: [{c: 'fb:a', n: 'Ana'}]}}, routines: [{id: 'r1', name: 'Jour A', exercises: [{name: 'Squat (Barre)', sets: 1, reps: '5', weight: 100}]}],
  history: [{id: 'h1', date: '2026-12-01T18:00:00.000Z', routineName: 'Jour A', duration: 40, exercises: EX}], body: [{d: '2026-12-01', w: 80}], stretchLog: [{id: 's', date: '2026-12-01T18:00:00.000Z', sec: 300}], timers: [{id: 't1', n: 'Vieux', prep: 5, rounds: 3, steps: [{n: 'Go', sec: 20}]}], food: {log: {'2026-12-01': [{id: 'f', n: 'Pomme', k: 52}]}, mine: []}, gold: 10});
(async () => {
  const browser = await chromium.launch();
  const run = async data => { const page = await browser.newPage({viewport: {width: 390, height: 844}, serviceWorkers: 'block'}), errors = []; page.on('pageerror', e => errors.push(e.message)); await page.route(/^https:\/\//, r => r.abort()); await page.addInitScript(d => localStorage.setItem('carnet-muscu-v1', d), JSON.stringify(data)); await page.goto(BASE); await page.waitForFunction(() => window.rlBoot, null, {timeout: 10000});
    const bad = await page.evaluate(() => { const out = []; for (const v of Object.keys(VIEWS)) try { closeAll(); setRoot('train'); go(v, {id: 'r1', name: 'Squat (Barre)', ex: 'Squat (Barre)'}); } catch (e) { out.push(v + ' : ' + e.message); } return out; }); assert.deepEqual([bad, errors], [[], []]); return page; };
  let page = await run(ok()); assert.deepEqual(await page.evaluate(() => [rpN, localStorage.getItem(KEY_AVANT)]), [0, null], 'un carnet normal n’est pas touché'); assert.deepEqual(await page.evaluate(() => [S.timers.length, S.food.log['2026-12-01'].length, S.history.length]), [1, 1, 1]);

  /* fin de séance avec un calcul qui plante : gardée une fois, séance fermée */
  assert.deepEqual(await page.evaluate(() => { ask = () => true; closeAll(); startWorkout('r1'); const s = S.active.exercises[0].sets[0]; s.done = true; s.r = '5'; syncSystem = () => { throw new Error('panne'); }; finishWorkout(); const kept = JSON.parse(localStorage.getItem(KEY)); return [S.history.length, S.active, kept.history.length, kept.active, /Séance enregistrée/.test(modals.at(-1).textContent)]; }), [2, null, 2, null, true]);
  await page.close();

  /* finir puis supprimer une séance : l'XP et l'Or qu'elle a donnés repartent */
  page = await run({...ok(), attr: {v2: 1, cls: 'g'}, gold: 100, welcomeGift: 1}); assert.deepEqual(await page.evaluate(() => { ask = () => true; closeAll(); startWorkout('r1'); const s = S.active.exercises[0].sets[0]; s.done = true; s.r = '5'; finishWorkout(); const id = S.history.at(-1).id, tied = () => S.xpb.filter(x => String(x.id).includes(id)).length, before = tied(); forgetSession(id); return [before > 0, tied(), Object.keys(S.gk || {}).filter(k => k.includes(id)).length, S.history.length]; }), [true, 0, 0, 1]);
  /* « Terminer » oublié : 2 séries cochées, touché 10 h plus tard → environ 45 min, pas 10 h */
  assert.deepEqual(await page.evaluate(() => { closeAll(); const S0 = {start: new Date(Date.now() - 11 * 3600e3).toISOString(), exercises: [{sets: [{done: true, ta: Date.now() - 10.5 * 3600e3}, {done: true, ta: Date.now() - 10.33 * 3600e3}]}]}, m = a => Math.round((woEnd(a) - new Date(a.start)) / 60000), now = {start: new Date(Date.now() - 50 * 60e3).toISOString(), exercises: [{sets: [{done: true, ta: Date.now() - 60e3}]}]}; return [m(S0), m(now)]; }), [45, 50]);

  /* « Annuler » après une sauvegarde : la séance revient et la version connue du cloud ne recule pas */
  assert.deepEqual(await page.evaluate(() => { closeAll(); S.cb = {on: true, br: 'avant'}; S.settings.hcons = '2026-12-23'; fakeAct('del-hist', {hid: 'h1'}); const gone = S.history.length; S.cb.br = 'apres'; fakeAct('undo', {}); return [gone, S.history.length, S.cb.br, (S.hDel || []).includes('h1')]; }), [0, 1, 'apres', false]);
  await page.close();

  const o = ok(); o.history.push(null, 5, {id: 'x'}, {date: 'pas une date', exercises: [null, {name: 'Pompes', sets: [null, {w: '', r: 10}]}]}); o.routines.push(null, {id: 'r2'}); o.body.push(-1, {w: 3}); o.medLog = 'x'; o.stretches = 5; o.attr = 'x'; o.timers.push(null, {id: 't2', n: 'Vide', blocks: [null]}); o.settings.fr.list.push(null, {}); o.food.log['2026-12-02'] = 'x'; o.food.log['2026-12-03'] = [null, {n: 'Sans numéro', k: 5}]; o.history[0].id = 7; o.gold = -4; o.active = {exercises: 'x'};
  page = await run(o); assert.deepEqual(await page.evaluate(() => [S.history.length, S.history.flatMap(h => h.exercises).filter(e => e.name === 'Pompes')[0].sets.length, S.routines.map(r => r.name), S.body.length, S.timers.length, FRS().list.length, S.active, S.gold >= 0, rpN > 10, S.food.log['2026-12-03'].length, S.history.some(h => h.id === '7'), JSON.parse(localStorage.getItem(KEY_AVANT)).history.length]), [3, 1, ['Jour A', 'Routine 2'], 1, 1, 1, null, true, true, 1, true, 5]);
  /* poids devenu un objet (robot, graine 919) : retiré, plus de « NaN kcal » en séance ; suivi d'objectif illisible : éteint, Jour s'affiche */
  { const o3 = ok(); o3.body.push({d: '2026-12-02', w: {}}, {d: '2026-12-03', w: '81.5'}); o3.suivi = {on: 1, k: [], a: 5, ci: {x: 1}, au: 'x'};
    const p3 = await run(o3); assert.deepEqual(await p3.evaluate(() => { closeAll(); startWorkout('r1'); const t = document.getElementById('app').textContent; return [S.body.map(b => b.w), /NaN/.test(t), S.suivi.on, typeof vDay()]; }), [[80, undefined, '81.5'], false, undefined, 'string']); await p3.close(); }
  /* routine dont les séries sont une liste : nombre de séries et liste sl, plus jamais « [object Object] » */
  { const o2 = ok(); o2.routines = [{id: 'rl', name: 'Liste', exercises: [{name: 'Squat (Barre)', sets: [{w: 100, r: 5}, {w: 100, r: 5}, {w: 60, r: 8, t: 'W'}]}]}];
    const p2 = await run(o2); assert.deepEqual(await p2.evaluate(() => { const e = S.routines.find(r => r.id === 'rl').exercises[0]; return [e.sets, e.sl.length, e.reps]; }), [2, 3, '5']); await p2.close(); }
  await browser.close(); console.log('Carnet abîmé : l’appli s’ouvre, tous les écrans marchent ; carnet normal intact ; séance terminée gardée une seule fois');
})().catch(e => { console.error(e); process.exit(1); });
