const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {APP_VERSION} = require('../runelift-config');

/* 12.301.0 : séance oubliée ouverte : au retour, la fenêtre propose la fin 5 min après la dernière série cochée. Usage : node tests/seance-oubliee-browser.js http://localhost:8770/ */
const BASE = process.argv[2] || 'http://localhost:8770/', M = 60e3;
(async () => {
  const b = await chromium.launch(), errs = [];
  /* sets : minutes depuis la fin de chaque série cochée ; null = vide ; 'w' = répétitions écrites, pas cochée */
  const run = async (startMin, sets, o = {}) => {
    const p = await (await b.newContext({viewport: {width: o.w || 390, height: 844}, locale: 'fr-CA', serviceWorkers: 'block', reducedMotion: 'reduce'})).newPage(); p.on('pageerror', e => errs.push(e.message)); await p.route(/^https:/, r => r.abort());
    await p.addInitScript(([v, st, sets, o]) => { if (localStorage.getItem('carnet-muscu-v1')) return; const n = Date.now(); localStorage.setItem('carnet-muscu-v1', JSON.stringify({history: [], routines: [{id: 'r1', name: 'Push A', exercises: [{name: 'Squat (Barre)', sets: 3, reps: '5'}]}], active: {start: new Date(n - st * 6e4).toISOString(), routineId: 'r1', routineName: 'Push A', ...(o.act || {}), exercises: [{name: 'Squat (Barre)', target: '5', sets: sets.map(m => m === null ? {w: '', r: '', ph: '5'} : m === 'w' ? {w: '100', r: '5'} : {w: '100', r: '5', done: true, ta: n - m * 6e4})}]}, settings: {onboarded: true, game: o.game !== 0, lang: o.lang || 'fr', unit: 'lb', seenVer: v, newsDay: '2099-01-01', obAsk: true, ugcOk: '2026-01-01', guideOff: 1, lab: true, tour: {main: 1, wo: 1, fr: 1, profile: 1, prof: 1, pf: 1, guild: 1}, name: 'G', sfx: false}})); }, [APP_VERSION, startMin, sets, o]);
    await p.goto(BASE); await p.waitForFunction(() => window.rlBoot); return p;
  };
  const shown = async p => { await p.waitForTimeout(2600); for (let i = 0; i < 4 && await p.evaluate(() => modals.length && !document.querySelector('#wofg')); i++) { await p.evaluate(() => closeModal()); await p.waitForTimeout(3200); } return p.locator('#wofg').count(); };
  /* 1. Oubliée hier : 60 min de séance, dernière série il y a 20 h, une série vide */
  let p = await run(21 * 60, [20 * 60 + 30, 20 * 60, null]); assert.equal(await shown(p), 1);
  let txt = await p.innerText('#wofg'); assert.match(txt, /oublié de fermer/); assert.match(txt, /Push A/); assert.match(txt, /1 h 05/); assert.match(txt, /Une série vide/); if (process.env.SHOT) await p.screenshot({path: process.env.SHOT});
  await p.click('[data-act="wofg-end"]'); await p.waitForTimeout(400);
  assert.deepEqual(await p.evaluate(() => [S.active, S.history.length, S.history[0].duration, S.history[0].exercises[0].sets.length]), [null, 1, 65, 2], 'finie à la bonne heure');
  await p.reload(); await p.waitForFunction(() => window.rlBoot); assert.equal(await shown(p), 0, 'une seule fois'); await p.close();
  /* 2. « Je m'entraîne encore » : la séance reste, pas de nouvelle question tout de suite ; si on oublie encore, elle revient */
  p = await run(200, [150, 120, null]); assert.equal(await shown(p), 1); await p.click('[data-act="wofg-go"]'); assert.equal(await p.evaluate(() => cur().v), 'workout'); assert.equal(await p.evaluate(() => { woForgotAsk(); return document.querySelectorAll('#wofg').length; }), 0);
  assert.equal(await p.evaluate(() => { S.active.fgOk = Date.now() - 95 * 6e4; woForgotAsk(); return document.querySelectorAll('#wofg').length; }), 1); await p.close();
  /* 3. Vide : on propose de l'effacer */
  p = await run(300, [null, null], {lang: 'en', w: 320}); assert.equal(await shown(p), 1); assert.match(await p.innerText('#wofg'), /No set checked/); await p.click('[data-act="wofg-drop"]'); assert.deepEqual(await p.evaluate(() => [S.active, S.history.length]), [null, 0]); await p.close();
  /* 4. Pas de fenêtre pour rien : séance normale, longue pause (80 min), cardio en direct, repos en cours */
  p = await run(100, [80, null]); assert.equal(await shown(p), 0, 'longue pause'); 
  assert.deepEqual(await p.evaluate(() => { const go = (m, sets, x) => { S.active = {start: new Date(Date.now() - m * 6e4).toISOString(), routineName: 'x', exercises: [{name: 'Squat (Barre)', sets}], ...x}; return [woForgot(), Math.round((woEnd(S.active) - new Date(S.active.start)) / 6e4)]; }, ck = m => ({done: true, r: '5', ta: Date.now() - m * 6e4});
    return [go(60, [ck(10), ck(5)]), go(60, [ck(40), ck(35)]), go(60, [ck(40), {r: ''}]), go(600, [ck(500)], {cl: {t0: 1}})[0], go(1400, [{r: '5'}, {r: '6'}, {r: ''}]), (() => { timerEnd = Date.now() + 6e4; const r = go(300, [ck(200), {r: ''}])[0]; timerEnd = 0; return r; })()]; }),
    [[false, 60], [true, 30], [false, 60], false, [true, 8], false]); await p.close();
  assert.deepEqual(errs, []); await b.close(); console.log('Séance oubliée : fenêtre au retour, bonne heure de fin, encore, vide, jamais pour rien : OK');
})().catch(e => { console.error(e); process.exit(1); });
