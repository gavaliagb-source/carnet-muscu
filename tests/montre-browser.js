const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {APP_VERSION} = require('../runelift-config');

/* 12.289.0 : montre et Health Connect, avec de fausses extensions Android. Séance faite avec la montre seule (séries non cochées) : gardée, à sa date, sans toucher
   à la séance du téléphone ; terminer ou abandonner depuis la montre : aucune question sur le téléphone ; une séance venue de Health Connect n'y repart pas.
   Usage : node tests/montre-browser.js http://localhost:8770/ */
(async () => {
  const browser = await chromium.launch(), page = await browser.newPage({viewport: {width: 390, height: 844}, serviceWorkers: 'block'}), errors = []; page.on('pageerror', e => errors.push(e.message)); page.on('dialog', d => { errors.push('boîte du téléphone : ' + d.message()); d.dismiss(); });
  await page.route(/^https:\/\//, r => r.abort());
  await page.addInitScript(v => { window.HC_SENT = []; window.WEAR = []; window.LIVE = []; const ok = x => Promise.resolve(x || {});
    window.Capacitor = {isNativePlatform: () => true, Plugins: {RLWear: {addListener: (n, f) => { window.wearSend = f; }, status: () => ok({nodes: 1, names: ['Montre']}), setState: o => { WEAR.push(JSON.parse(o.json)); return ok(); }, open: () => ok(), live: o => { LIVE.push(JSON.parse(o.json)); return ok(); }, sendImages: () => ok()},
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
  /* 12.289.1, minuteurs de la montre en retard : chaque changement du repos part tout de suite (sans attendre l'état complet), y compris « -15 s » que la montre ignorait */
  const lv = await page.evaluate(() => { closeAll(); S.active = null; startWorkout('r1'); LIVE.length = 0; const last = () => LIVE.at(-1), out = [];
    startTimer(90); out.push(last().re === timerEnd, Math.abs(last().pn - Date.now()) < 200);
    fakeAct('timer-sub', {}); out.push(last().re === timerEnd); fakeAct('timer-add', {}); out.push(last().re === timerEnd, last().id === S.active.start);
    const n = LIVE.length; wearPush(); wearPush(); out.push(LIVE.length === n); stopTimer(); out.push(last().re === 0); return out; });
  assert.deepEqual(lv, Array(7).fill(true));
  /* même arrondi que la montre et les autres minuteurs : 4,4 s restantes = « 5 », et la fin tombe à la vraie fin, pas une demi-seconde avant */
  assert.deepEqual(await page.evaluate(() => { const o = []; timerEnd = Date.now() + 4400; o.push(restLeft()); timerEnd = Date.now() + 400; o.push(restLeft()); timerEnd = Date.now() - 1; o.push(restLeft()); timerEnd = 0; S.active = null; return o; }), [5, 1, 0]);
  /* minuteur d'intervalles : l'étape suivante part en moins d'une demi-seconde, avec sa vraie heure de fin */
  const st = await page.evaluate(async () => { const t = tmAll().find(x => x.id); wearRbStart({k: 'tm', id: t.id, t: Date.now()}); await new Promise(r => setTimeout(r, 500)); LIVE.length = 0; tmGoto(tmp.i + 1); const end = tmp.end; await new Promise(r => setTimeout(r, 450));
    const l = LIVE.at(-1), ok = !!l && l.on === 0 && !!l.rb && (tmp.seq[tmp.i].reps ? !!l.rb.x : l.rb.e === end); fakeAct('tm-quit', {}); return ok; });
  assert.equal(st, true);
  /* la mesure d'horloge (ping) ne fait rien repartir dans l'appli */
  assert.equal(await page.evaluate(() => { const n = LIVE.length + WEAR.length; wearSend({a: 'ping', t: 1, g: 1}); return LIVE.length + WEAR.length - n; }), 0);
  /* série cochée sur la montre : ouvrir le téléphone ne la décoche pas, un toucher tout de suite après non plus ; un deuxième toucher la décoche ; une série cochée au téléphone se décoche du premier coup */
  await page.evaluate(() => { closeAll(); S.active = null; startWorkout('r1'); setRoot('train'); openWorkout(); render(); wearSend({a: 'done', e: 0, s: 0, w: 100, r: 5}); });
  const chk = page.locator('.check[data-act="done"][data-e="0"][data-s="0"]'), isD = () => page.evaluate(() => [S.active.exercises[0].sets[0].done, wearState().ex[0].s[0].d]);
  await page.evaluate(() => { document.dispatchEvent(new Event('visibilitychange')); dispatchEvent(new Event('pageshow')); }); await page.waitForTimeout(1200); assert.deepEqual(await isD(), [true, 1]); await page.evaluate(() => { closeAll(); render(); });
  await chk.click(); assert.deepEqual(await isD(), [true, 1], 'le premier toucher garde la série cochée par la montre');
  await chk.click(); assert.deepEqual(await isD(), [false, 0]); await chk.click(); await chk.click(); assert.deepEqual(await isD(), [false, 0]);
  /* appli en veille : la série est écrite tout de suite */
  assert.equal(await page.evaluate(() => { Object.defineProperty(document, 'hidden', {configurable: true, get: () => true}); wearSend({a: 'done', e: 0, s: 1, w: 100, r: 5}); delete document.hidden; return JSON.parse(localStorage.getItem('carnet-muscu-v1')).active.exercises[0].sets[1].done; }), true);
  /* la synchro avec une vieille copie du compte ne décoche rien, avec ou sans repère */
  assert.deepEqual(await page.evaluate(() => { const mine = accountSnapshot(), old = clone(mine); old.syncWorkout.exercises[0].sets[1].done = false; old.settings.name = 'Autre'; const base = clone(old); base.settings.name = 'Test'; return [reconcileAccount(base, mine, old), reconcileAccount(null, mine, old)].map(x => x.syncWorkout.exercises[0].sets[1].done); }), [true, true]);
  /* ordres numérotés (12.326) : le repos d'une série reçue en retard part de l'heure du geste ; trop vieux, il ne part pas ; un ordre d'une autre séance ou déjà reçu ne fait rien ;
     une série chronométrée est validée sans lancer le chronomètre du téléphone ; terminée loin du téléphone, la séance finit à l'heure du geste */
  assert.deepEqual(await page.evaluate(() => { closeAll(); S.active = null; stopTimer(); startWorkout('r1'); const A = S.active, o = []; A.start = new Date(Date.now() - 36e5).toISOString(); A.exercises[0].rest = 120; A.exercises.push({name: 'Planche', target: {}, sets: [{w: '', r: '', ph: '30', done: false}]});
    const st = wearState(), c = (n, e, s, t, x) => ({a: 'done', id: st.id, n, t, ek: st.ex[e].k, nm: st.ex[e].n, sk: st.ex[e].s[s].k, ...x}), now = Date.now();
    wearSend({a: 'q', q: [c(5, 0, 0, now - 60000, {w: 80, r: 5})]}); o.push(Math.round((timerEnd - now) / 5000) * 5); stopTimer();
    wearSend({a: 'q', q: [c(5, 0, 1, now), {...c(6, 0, 1, now), id: 'autre'}]}); o.push(A.exercises[0].sets[1].done, A.wq);
    wearSend({a: 'q', q: [c(7, 0, 1, now - 600000, {w: 80, r: 5})]}); o.push(A.exercises[0].sets[1].done, timerEnd);
    wearSend({a: 'q', q: [c(8, 1, 0, now)]}); o.push(A.exercises[1].sets[0].done, A.exercises[1].sets[0].r, sw === null);
    const n = S.history.length; wearSend({a: 'q', q: [{a: 'finish', id: st.id, n: 9, t: now - 1200000}]}); o.push(S.history.length - n, S.history.at(-1).duration, JSON.stringify(S.history.at(-1)).includes('"wk"')); return o; }), [60, false, 5, true, 0, true, '30', true, 1, 40, false]);
  assert.deepEqual(errors, []); await browser.close(); console.log('Montre : séance sans téléphone gardée, terminer et abandonner sans question ; Health Connect : pas de doublon');
})().catch(e => { console.error(e); process.exit(1); });
