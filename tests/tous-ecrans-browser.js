const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {APP_VERSION} = require('../runelift-config');

/* 12.287.0 : ouvre TOUS les écrans connus (VIEWS) avec des données réalistes, téléphone et Fold ouvert, avec et sans jeu,
   en français et en anglais : aucun écran ne doit planter, même un écran que les autres tests n'ouvrent jamais.
   Vérifie aussi la séance sur grand écran avec chaque sorte d'exercice (un côté à la fois : plantait avant 12.287.0).
   Usage : node tests/tous-ecrans-browser.js http://localhost:8770/ */
const BASE = process.argv[2] || 'http://localhost:8770/';
const day = n => new Date(Date.now() - n * 864e5).toISOString();
const EX = [{name: 'Squat (Barre)', sets: [{w: 100, r: 5}, {w: 100, r: 5}]}, {name: 'Rowing (Haltère)', sets: [{w: 25, r: 10}]}, {name: 'Planche', sets: [{w: '', r: 40}]}, {name: 'Fente bulgare (Haltères)', sets: [{w: 20, r: 8}]}, {name: 'Tractions', sets: [{w: '', r: 8}]}, {name: 'Course à pied', sets: [{w: '', r: 20}]}];
const done = ex => ex.map(e => ({name: e.name, sets: e.sets.map(s => ({...s, done: true}))}));

(async () => {
  const browser = await chromium.launch(), errors = []; let views = 0;
  for (const [w, h, game, lang] of [[390, 844, true, 'fr'], [900, 800, true, 'fr'], [390, 844, false, 'en'], [900, 800, false, 'en']]) {
    const ctx = await browser.newContext({viewport: {width: w, height: h}, hasTouch: true, locale: 'fr-CA', reducedMotion: 'reduce'}), page = await ctx.newPage(); let where = 'départ';
    page.on('pageerror', e => errors.push(`${w}px ${game ? 'jeu' : 'carnet'} ${lang} · ${where} : ${e.message}`));
    await page.route(/^https:\/\//, r => r.abort());
    /* PLATEFORME=ios ou android : le site ouvert dans la coquille de l'appli (modules natifs simulés) ; sans elle : le web */
    if (process.env.PLATEFORME) await page.addInitScript(plat => { const ok = async () => ({ok: true}), H = {status: async () => ({available: true, ver: 7, reason: 'ok', granted: ['workout', 'calories', 'weight', 'heart', 'sleep', 'steps'], apple: plat === 'ios'}), request: async () => ({granted: ['workout']}), saveWorkout: ok, saveNutrition: ok, readWeight: async () => ({items: []}), readHeartRate: async () => ({items: []}), readSteps: async () => ({steps: 4321}), readRecovery: async () => ({sleep: [], rhr: [], hrv: []}), readExercise: async () => ({items: []}), openSettings: ok};
      const L = {shareFile: ok, shareText: ok, print: ok, saveImage: ok, live: ok, pending: async () => ({items: []}), launch: async () => ({}), widget: ok, bg: ok, remind: ok, remindTest: ok, bgNow: ok, status: async () => ({notif: true})};
      const P = {RLHealth: H, RLLive: L, RLGps: {start: ok, stop: ok, pull: async () => ({pts: [], n: 0, on: false}), status: async () => ({on: false, perm: true, ver: 1})}, SocialLogin: {initialize: ok, login: async () => { throw new Error('test'); }, logout: ok}};
      Object.values(P).forEach(x => { x.addListener = async () => ({remove: async () => {}}); }); /* comme les vrais modules Capacitor */
      window.Capacitor = {isNativePlatform: () => true, getPlatform: () => plat, Plugins: P}; }, process.env.PLATEFORME);
    await page.addInitScript(([v, game, lang, EX, hist]) => { if (localStorage.getItem('carnet-muscu-v1')) return; localStorage.setItem('carnet-muscu-v1', JSON.stringify({
      settings: {onboarded: true, game, lang, unit: 'lb', seenVer: v, newsDay: '2099-01-01', obAsk: true, tour: {main: 1, wo: 1}, name: 'Test', sfx: false},
      routines: [{id: 'r0', name: 'Jour A', exercises: EX.map(e => ({name: e.name, sets: e.sets.length, reps: String(e.sets[0].r), rest: 90}))}], history: hist, body: [{d: '2026-12-01', w: 180}], gold: 500})); },
    [APP_VERSION, game, lang, EX, [1, 3, 6, 9, 40, 200].map((n, i) => ({id: 'h' + i, date: day(n), routineName: 'Jour A', duration: 50, exercises: done(EX)}))]);
    await page.goto(BASE); await page.waitForFunction(() => typeof render === 'function' && typeof VIEWS === 'object');
    await page.evaluate(() => { try { obClose(); } catch (e) {} closeAll(); });
    const names = await page.evaluate(() => Object.keys(VIEWS));
    for (const v of names) {
      where = 'écran ' + v;
      const r = await page.evaluate(v => { try { closeAll(); setRoot('train'); go(v, {id: 'r0', name: 'Squat (Barre)', ex: 'Squat (Barre)', i: 0}); return cur().v === v ? $('#app').textContent.trim().length : -1; } catch (e) { return String(e && e.stack || e).slice(0, 300); } }, v);
      if (typeof r === 'string') errors.push(`${w}px ${game ? 'jeu' : 'carnet'} ${lang} · ${where} : ${r}`); views++;
    }
    where = 'séance';
    const n = await page.evaluate(async () => {
      closeAll(); setRoot('train'); startWorkout('r0'); closeAll(); let n = 0;
      const btn = () => document.querySelector('.fdgo') || document.querySelector('#app [data-act="done"]');
      for (let i = 0; i < 9; i++) { stopTimer(); S.active.exercises.forEach((e, ei) => { foldEx = ei; render(); foldPaint(); n++; }); foldEx = null; render(); const b = btn(); if (b) b.click(); await new Promise(r => setTimeout(r, 420)); closeAll(); }
      return n;
    });
    assert.ok(n >= 20, 'la séance a été affichée'); if (process.env.SHOT) await page.screenshot({path: `${process.env.SHOT}-${w}-${game}.png`});
    await ctx.close();
  }
  assert.deepEqual(errors, []);
  console.log(`Tous les écrans : ${views} ouvertures sans une seule erreur (téléphone et grand écran, avec et sans jeu, fr et en)`);
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
