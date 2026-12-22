const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {APP_VERSION} = require('../runelift-config');

/* 12.289.0 : passer de km à milles convertit les distances notées (aller et retour) sans enlever de médaille ; une étape de plan cardio en distance reste juste en milles ;
   étirements, minuteur et méditation enregistrent le temps vraiment fait (pas les pauses, ni les heures où l'appli était fermée) ; un poids impossible est refusé.
   Usage : node tests/durees-unites-browser.js http://localhost:8770/ */
(async () => {
  const browser = await chromium.launch(), page = await browser.newPage({viewport: {width: 390, height: 844}, serviceWorkers: 'block'}), errors = []; page.on('pageerror', e => errors.push(e.message)); await page.route(/^https:\/\//, r => r.abort());
  await page.addInitScript(v => localStorage.setItem('carnet-muscu-v1', JSON.stringify({settings: {onboarded: true, game: true, lang: 'fr', unit: 'kg', seenVer: v, newsDay: '2099-01-01', obAsk: true, tour: {main: 1, wo: 1, stretch: 1, timers: 1, cardio: 1}, name: 'Test', sfx: false, sound: false}, routines: [],
    history: [{id: 'c1', date: '2026-12-01T18:00:00.000Z', routineName: 'Cardio', duration: 60, exercises: [{name: 'Course', sets: [{w: '', r: 60, u: 'c', km: 10, kc: 600}]}]}], stretches: [{id: 's1', n: ['Dos', 'Back'], items: [{n: ['Chat', 'Cat'], sec: 20}]}]})), APP_VERSION);
  await page.goto(process.argv[2] || 'http://localhost:8770/'); await page.waitForFunction(() => window.rlBoot, null, {timeout: 15000}); await page.evaluate(() => closeAll());

  /* km ↔ milles, et deux appareils dans deux unités */
  const u = await page.evaluate(() => { const km = () => S.history[0].exercises[0].sets[0].km, med = () => Object.keys(medalsEarned0().got).sort().join(), a = med(); go('setp', {k: 'seance'}); const i = document.querySelector('[data-set="dist"][value="mi"]'); i.checked = true; ['input', 'change'].forEach(n => i.dispatchEvent(new Event(n, {bubbles: true})));
    const mi = km(), b = med(), other = clone(S); other.settings.dist = 'km'; other.history[0].exercises[0].sets[0].km = 10; const same = accountConflicts(clone(S), clone(S), other).filter(c => /km/.test(c.path)).length; convertDist('km'); return [Math.round(mi * 100) / 100, S.settings.dist, km(), a === b, same]; });
  assert.deepEqual(u, [6.21, 'km', 10, true, 0]);

  /* plan en distance : 1 km, affichage en milles */
  assert.deepEqual(await page.evaluate(() => { S.settings.dist = 'mi'; const c = {gps: 1, m: 990, ws: {f: [cdpStep('run', 'dist', 1), cdpStep('rest', 'time', 60)], i: 0, at: 0, km: 0}}, i0 = (cdpTick(c, 1000, .6), c.ws.i); c.m = 1005; cdpTick(c, 2000, .62); S.settings.dist = 'km'; return [i0, c.ws.i]; }), [0, 1]);

  /* étirement : 40 s faites, 1 h de pause, puis fermé 5 h */
  const st = await page.evaluate(async () => { const real = Date.now; let sh = 0; Date.now = () => real() + sh; const wait = ms => new Promise(r => setTimeout(r, ms)); startStretch('s1'); await wait(300); sh += 40000; stp.end += 40000; await wait(300); stPauseTog(); await wait(300); sh += 3600e3; await wait(300);
    const snap = clone(S.syncStretch); snap.off = stp.off; snap.updatedAt = Date.now(); clearInterval(stp.int); stp = null; sh += 5 * 3600e3; stRestore(snap); await wait(300); stFinish(); const a = S.stretchLog.at(-1).sec; closeAll();
    /* méditation de 5 min, téléphone endormi toute la nuit */
    medStart('free', {dur: 5}); medBegin(); await wait(200); sh += 8 * 3600e3; await wait(300); if (medp && !medp.done) medFinish(true); const b = S.medLog.at(-1).sec; closeAll(); medStop();
    /* minuteur : 30 s de travail, endormi 2 h au milieu */
    startTimerRun('t_plank'); await wait(400); sh += 7200e3; tmp.end = Date.now() + 5000; await wait(400); const c = tmSec(); stopTimerRun(); closeAll(); Date.now = real; return [a >= 38 && a <= 60, b, c < 30]; });
  assert.deepEqual(st, [true, 300, true]);

  /* poids impossible refusé */
  assert.deepEqual(await page.evaluate(() => [okKg('80'), okKg('0'), okKg('-5'), okKg('9999'), okKg('abc'), (S.settings.unit = 'lb', okKg('180')), okKg('30')]), [true, false, false, false, false, true, false]);
  assert.deepEqual(errors, []); await browser.close(); console.log('Durées réelles, km et milles, plans en distance et poids impossibles : corrects');
})().catch(e => { console.error(e); process.exit(1); });
