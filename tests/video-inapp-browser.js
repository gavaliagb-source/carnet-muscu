const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {APP_VERSION} = require('../runelift-config');
/* 12.140.0 : les vidéos jouent dans l'appli. Séance d'étirement (pause, relance à la main), recherche YouTube → lien collé, musculation, sites reconnus, 360 px et paysage.
   Usage : node tests/video-inapp-browser.js http://localhost:8770/ */
const BASE = process.argv[2] || 'http://localhost:8770/', SHOTS = process.env.SHOTS;
(async () => {
  const browser = await chromium.launch(), ctx = await browser.newContext({viewport: {width: 360, height: 780}, hasTouch: true, isMobile: true, locale: 'fr-CA', reducedMotion: 'reduce', serviceWorkers: 'block'});
  const page = await ctx.newPage(), errors = []; page.setDefaultTimeout(7000); page.on('pageerror', e => errors.push(e.message));
  await page.route(/^https:\/\//, r => r.abort()); await page.route(/youtube-nocookie|tiktok\.com\/player/, r => r.fulfill({contentType: 'text/html', body: '<body style="background:#246">video'}));
  await page.route(/i\.ytimg\.com/, r => r.fulfill({contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="180"><rect width="320" height="180" fill="#357"/></svg>'}));
  await page.addInitScript(v => { if (!localStorage.getItem('carnet-muscu-v1')) localStorage.setItem('carnet-muscu-v1', JSON.stringify({settings: {onboarded: true, game: false, lang: 'fr', unit: 'lb', theme: 'oled', seenVer: v, newsDay: '2026-12-08', obAsk: true, tour: {main: 1, wo: 1}, name: 'Test'}})); }, APP_VERSION);
  await page.goto(BASE); await page.waitForFunction(() => typeof startStretchObj === 'function' && typeof vidOpen === 'function');
  const emb = await page.evaluate(() => ['https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=1m15s', 'https://youtube.com/shorts/dQw4w9WgXcQ', 'https://www.tiktok.com/@a/video/7123456789012345678', 'https://www.instagram.com/reel/Cabc_123/', 'https://vimeo.com/123456789', 'https://www.youtube.com/results?search_query=a', 'https://vm.tiktok.com/ZMabc/', 'https://repdb.co', 'javascript:alert(1)'].map(u => { const e = vidEmb(u); return e ? e.src.replace(/^https:\/\/(www\.|player\.)?/, '').split('?')[0] + (e.v ? ' v' : '') : null; }));
  assert.deepEqual(emb, ['youtube-nocookie.com/embed/dQw4w9WgXcQ', 'youtube-nocookie.com/embed/dQw4w9WgXcQ v', 'tiktok.com/player/v1/7123456789012345678 v', 'instagram.com/p/Cabc_123/embed/ v', 'vimeo.com/video/123456789', null, null, null, null]);
  await page.evaluate(() => {
    obClose(); closeAll(); const q = ytSearch('ouverture thoracique');
    S.stretches = [{id: 'st_v', n: ['Poignets', 'Wrists'], items: [{n: ['Dos rond', 'Cat cow'], k: 'hold', sec: 30, sets: 1, yt: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', ts: 17}, {n: ['Ouverture', 'Opener'], k: 'hold', sec: 30, sets: 1, yt: q}]}];
    S.exYt = {'x': q}; save(); startStretchObj(S.stretches[0]);
  });
  await page.waitForSelector('#stpw .styt');
  await page.evaluate(() => { let on = true; Lofi.playing = () => on; Lofi.toggle = () => { on = !on; }; Lofi.start = () => { on = true; }; });
  await page.locator('#stpw .styt').click();
  assert.match(await page.locator('#vidp iframe').getAttribute('src'), /embed\/dQw4w9WgXcQ\?.*autoplay=1&start=17/);
  assert.equal((await page.locator('#vidp h2').textContent()).trim(), 'Dos rond'); assert.equal(ctx.pages().length, 1, 'rien ne s’ouvre ailleurs');
  assert.deepEqual(await page.evaluate(() => [stp.paused > 0, Lofi.playing()]), [true, false], 'minuteur et musique en pause');
  if (SHOTS) await page.screenshot({path: SHOTS + '/v1.png'});
  await page.setViewportSize({width: 780, height: 360}); const bx = await page.locator('.vpw').boundingBox(); assert.ok(bx.height <= 260 && bx.width <= 780, 'paysage'); if (SHOTS) await page.screenshot({path: SHOTS + '/v2.png'}); await page.setViewportSize({width: 360, height: 780});
  await page.locator('#vidp [data-act="close"]').click();
  assert.deepEqual(await page.evaluate(() => [stp.paused > 0, modals.length]), [true, 0], 'toujours en pause après la fermeture');
  await page.locator('#stpb').click(); assert.deepEqual(await page.evaluate(() => [stp.paused, Lofi.playing()]), [null, true], 'relance = minuteur et musique');
  await page.evaluate(() => stGoto(1));
  await page.evaluate(() => openStHelp()); await page.locator('.modal a.stvid').click(); await page.locator('#vidf').waitFor();
  if (SHOTS) await page.screenshot({path: SHOTS + '/v3.png'});
  await page.locator('#vidfu').fill('https://exemple.com/page'); await page.locator('[data-act="vid-keep"]').click(); assert.match(await page.locator('#vidfe').textContent(), /ne peut pas être lu/);
  await page.locator('#vidfu').fill('Regarde https://youtu.be/abcdefghijk?si=zzz'); await page.locator('[data-act="vid-keep"]').click();
  assert.match(await page.locator('#vidp iframe').getAttribute('src'), /embed\/abcdefghijk/);
  assert.deepEqual(await page.evaluate(() => [S.stretches[0].items[1].yt, stp.steps[1].it.yt, S.exYt.x]), Array(3).fill('https://youtu.be/abcdefghijk'), 'lien gardé partout');
  await page.evaluate(() => { closeAll(); stopStretch(); S.routines = [{id: 'r1', name: 'Push', exercises: [{name: 'Bench Press', sets: 3, reps: '8', rest: 90, vid: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', vt: 42}]}]; save(); setRoot('train'); go('routine', {rid: 'r1'}); });
  await page.locator('#app a.vidts').first().click(); assert.match(await page.locator('#vidp iframe').getAttribute('src'), /start=42/, 'page de la routine');
  await page.evaluate(() => { closeAll(); startWorkout('r1'); }); await page.locator('#app .wvid a.vidts').first().click(); assert.match(await page.locator('#vidp iframe').getAttribute('src'), /start=42/, 'pendant la séance de musculation');
  assert.deepEqual(errors, []); await browser.close(); console.log('Vidéos dans l’appli OK');
})().catch(e => { console.error(e); process.exit(1); });
