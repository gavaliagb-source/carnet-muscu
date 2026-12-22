const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {APP_VERSION} = require('../runelift-config');

/* 12.289.0 : montre et Health Connect, avec de fausses extensions Android. Séance faite avec la montre seule (séries non cochées) : gardée, à sa date, sans toucher
   à la séance du téléphone ; terminer ou abandonner depuis la montre : aucune question sur le téléphone ; une séance venue de Health Connect n'y repart pas.
   Usage : node tests/montre-browser.js http://localhost:8770/ */
(async () => {
  const browser = await chromium.launch(), page = await browser.newPage({viewport: {width: 390, height: 844}, serviceWorkers: 'block'}), errors = []; page.on('pageerror', e => errors.push(e.message)); page.on('dialog', d => { errors.push('boîte du téléphone : ' + d.message()); d.dismiss(); });
  await page.route(/^https:\/\//, r => r.abort());
  await page.addInitScript(v => { window.HC_SENT = []; window.WEAR = []; const ok = x => Promise.resolve(x || {});
    window.Capacitor = {isNativePlatform: () => true, Plugins: {RLWear: {addListener: (n, f) => { window.wearSend = f; }, status: () => ok({nodes: 1, names: ['Montre']}), setState: o => { WEAR.push(JSON.parse(o.json)); return ok(); }, open: () => ok(), sendImages: () => ok()},
      RLHealth: {status: () => ok({available: true, ver: 7, granted: ['workout', 'exr', 'weight']}), saveWorkout: o => { HC_SENT.push(o); return ok(); }, readWeight: () => ok({items: []}), readExercise: () => ok({items: [{id: 'hcx1', ty: 56, s: new Date(Date.now() - 5e7).toISOString(), e: new Date(Date.now() - 4.8e7).toISOString(), m: 6000, kc: 410, src: 'com.samsung.shealth'}]})}}};
    localStorage.setItem('carnet-muscu-v1', JSON.stringify({settings: {onboarded: true, game: true, lang: 'fr', unit: 'kg', seenVer: v, newsDay: '2099-01-01', obAsk: true, tour: {main: 1, wo: 1}, name: 'Test', sfx: false, hc: true, hcType: 3, hcxAuto: true},
      routines: [{id: 'r1', name: 'Jour A', exercises: [{name: 'Squat (Barre)', sets: 2, reps: '5', weight: 100}]}], history: [{id: 'h1', date: new Date(Date.now() - 3600e3).toISOString(), routineName: 'Hier', duration: 40, hcOk: 1, exercises: [{name: 'Pompes', sets: [{w: '', r: 10}]}]}]})); }, APP_VERSION);
  await page.goto(process.argv[2] || 'http://localhost:8770/'); await page.waitForFunction(() => window.rlBoot && window.wearSend, null, {timeout: 15000}); await page.evaluate(() => closeAll());

  /* montre seule, une série pas faite, pendant qu'une autre séance est ouverte sur le téléphone */
  const imp = await page.evaluate(() => { startWorkout('r1'); const st = S.active.start; const S0 = {id: 'w1', rid: 'r1', n: 'Jour A', st: new Date(Date.now() - 864e5).toISOString(), end: Date.now() - 864e5 + 18e5, ex: [{n: 'Squat (Barre)', s: [{w: 100, r: 5, d: 1}, {w: 100, r: 5, d: 0}]}]};
    wearSend({a: 'import', s: S0}); wearSend({a: 'import', s: S0}); return {h: S.history.map(h => h.wid || h.id), sets: S.history[0].exercises[0].sets, dur: S.history[0].duration, kept: S.active && S.active.start === st, q: modals.some(m => m.querySelector('[data-askc]'))}; });
  assert.deepEqual(imp, {h: ['w1', 'h1'], sets: [{w: 100, r: 5}], dur: 30, kept: true, q: false});

  /* terminer depuis la montre : enregistrée tout de suite, sans question sur le téléphone */
  const fin = await page.evaluate(() => { closeAll(); wearSend({a: 'done', e: 0, s: 0, w: 102.5, r: 6}); wearSend({a: 'finish'}); return [S.active, S.history.at(-1).exercises[0].sets, modals.some(m => m.querySelector('[data-askc]'))]; });
  assert.deepEqual(fin, [null, [{w: 102.5, r: 6}], false]);
  /* abandonner depuis la montre */
  assert.deepEqual(await page.evaluate(() => { closeAll(); const n = S.history.length; startWorkout('r1'); wearSend({a: 'cancel'}); return [S.active, S.history.length - n, modals.length]; }), [null, 0, 0]);
  /* une question normale sur le téléphone se pose toujours */
  assert.equal(await page.evaluate(() => { startWorkout('r1'); fakeAct('cancel-workout', {}); return !!S.active; }), true); await page.waitForFunction(() => modals.some(m => m.querySelector('[data-askc]'))); await page.evaluate(() => { closeAll(); S.active = null; save(); });

  /* Health Connect : la course de la montre entre, et n'est pas renvoyée ; la séance de muscu part une fois */
  const hc = await page.evaluate(async () => { await hcStatus(); S.hcx = {seen: [], pend: [], t: 0}; await hcxFetch(true); const run = S.history.find(h => h.src === 'hc'); HC_SENT.length = 0; await hcCatchUp(); hcPush(run); await hcSyncAll(); return [run && run.exercises[0].sets[0].km, HC_SENT.some(x => x.id === run.id), HC_SENT.length > 0, WEAR.length > 0]; });
  assert.deepEqual(hc, [6, false, true, true]);
  assert.deepEqual(errors, []); await browser.close(); console.log('Montre : séance sans téléphone gardée, terminer et abandonner sans question ; Health Connect : pas de doublon');
})().catch(e => { console.error(e); process.exit(1); });
