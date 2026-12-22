const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {APP_VERSION} = require('../runelift-config');

/* 12.289.0 : chaque onglet et chaque puce de choix de chaque écran répond : touché, il s'allume ou l'écran change (les onglets Saison et Guildes des Classements ne faisaient rien).
   Usage : node tests/onglets-browser.js http://localhost:8770/ */
(async () => {
  const browser = await chromium.launch(), page = await browser.newPage({viewport: {width: 390, height: 844}, serviceWorkers: 'block', reducedMotion: 'reduce'}), errors = []; page.on('pageerror', e => errors.push(e.message)); await page.route(/^https:\/\//, r => r.abort());
  await page.addInitScript(v => { const day = n => new Date(Date.now() - n * 864e5).toISOString(), ex = [{name: 'Squat (Barre)', sets: [{w: 100, r: 5}, {w: 100, r: 5}]}, {name: 'Développé couché (Barre)', sets: [{w: 60, r: 8}]}];
    localStorage.setItem('carnet-muscu-v1', JSON.stringify({settings: {onboarded: true, game: true, lang: 'fr', unit: 'kg', seenVer: v, newsDay: '2099-01-01', obAsk: true, tour: {main: 1, wo: 1, stretch: 1, cardio: 1, timers: 1, profile: 1, body: 1, friends: 1, guild: 1}, name: 'Test', sfx: false, amb: false, sex: 'm', dob: '1990-05-05', ht: 178}, attr: {v2: 1, cls: 'g'},
      routines: [{id: 'r1', name: 'Jour A', exercises: [{name: 'Squat (Barre)', sets: 2, reps: '5', weight: 100}]}], history: [40, 20, 9, 5, 2].map((n, i) => ({id: 'h' + i, date: day(n), routineName: 'Jour A', routineId: 'r1', duration: 45, exercises: ex})), body: [{d: day(9).slice(0, 10), w: 82}, {d: day(2).slice(0, 10), w: 81}]})); }, APP_VERSION);
  await page.goto(process.argv[2] || 'http://localhost:8770/'); await page.waitForFunction(() => window.rlBoot, null, {timeout: 15000}); await page.waitForTimeout(1500);
  const out = await page.evaluate(async () => {
    const bad = []; let n = 0; const wait = ms => new Promise(r => setTimeout(r, ms)), key = b => [b.dataset.act, b.dataset.k, b.dataset.v, b.dataset.m, b.dataset.t, b.dataset.p, b.dataset.d, b.dataset.i, b.dataset.f, b.textContent.trim()].join('|');
    const views = Object.keys(VIEWS).filter(v => !['redit', 'clive', 'workout', 'stplay', 'vint', 'coach'].includes(v));
    const open = v => { closeAll(); setRoot('train'); go(v, {id: 'r1', rid: 'r1', n: 'Squat (Barre)', k: v === 'ahist' ? 'cardio' : undefined, d: dkey(new Date())}); };
    for (const v of views) { open(v); await wait(30); const L = [...document.querySelectorAll('#app .seg button, #app .chips .chip, #app .trsub .chip, #app .bmrow button, #app [role=tab]')].filter(b => b.dataset.act && !b.disabled && b.offsetWidth && !b.classList.contains('on') && !/^(cd-sub|go|setp|med-br|hurt)/.test(b.dataset.act)).map(key);
      for (const k of [...new Set(L)].slice(0, 14)) { open(v); await wait(20); const find = () => [...document.querySelectorAll('#app button')].find(b => key(b) === k), b = find(); if (!b) continue; n++; const before = document.getElementById('app').innerHTML.replace(/\s+/g, ' '), st = stack.length + modals.length; try { b.click(); } catch (e) { bad.push(v + ' ' + k + ' : ' + e.message); continue; } await wait(40);
        const a = find(); if (!(a && (a.classList.contains('on') || a.getAttribute('aria-selected') === 'true')) && document.getElementById('app').innerHTML.replace(/\s+/g, ' ') === before && stack.length + modals.length === st) bad.push(v + ' : « ' + k + ' » ne fait rien'); } }
    return {bad, n}; });
  assert.deepEqual(out.bad, []); assert.ok(out.n > 40, 'onglets essayés : ' + out.n); assert.deepEqual(errors, []); await browser.close(); console.log(`${out.n} onglets et choix touchés : tous répondent`);
})().catch(e => { console.error(e); process.exit(1); });
