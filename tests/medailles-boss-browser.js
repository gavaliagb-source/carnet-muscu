const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const {chromium} = require('playwright');
const {APP_VERSION} = require('../runelift-config');

/* 12.302.0 : la médaille de chaque boss se dessine, tourne au toucher et au doigt ; la bannière de boss équipée bouge ; mouvement réduit = images fixes. Usage : node tests/medailles-boss-browser.js http://localhost:8770/ */
const BASE = process.argv[2] || 'http://localhost:8770/';
(async () => {
  for (let i = 0; i < 12; i++) assert.ok(fs.statSync(path.join(__dirname, '../med/m' + i + '.webp')).size > 5000);
  const b = await chromium.launch({args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']}), errs = [], logs = [];
  const run = async (o = {}) => {
    const p = await (await b.newContext({viewport: {width: o.w || 390, height: 844}, locale: 'fr-CA', serviceWorkers: 'block', reducedMotion: o.calm ? 'reduce' : 'no-preference'})).newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (/médaille|bannière/.test(m.text())) logs.push(m.text()); }); await p.route(/^https:/, r => r.abort());
    await p.addInitScript(v => localStorage.setItem('carnet-muscu-v1', JSON.stringify({history: [{id: 'a', date: new Date().toISOString(), routineName: 'A', duration: 50, exercises: [{name: 'Squat (Barre)', sets: [{w: '225', r: '5'}]}]}], routines: [], gold: 100, goldVet: 1, ecoSeen: 1, bossLog: {'2026-11': {d: '2026-11-20', f: 1}}, eco2: {t: '2026-01-01T00:00:00Z', med: []}, settings: {cos: {banner: 'mb10'}, onboarded: true, game: true, lang: 'fr', unit: 'lb', seenVer: v, newsDay: '2099-01-01', obAsk: true, guideOff: 1, tour: {main: 1, wo: 1, fr: 1, profile: 1, prof: 1, pf: 1, guild: 1}, name: 'G', sfx: false}})), APP_VERSION);
    await p.goto(BASE); await p.waitForFunction(() => window.rlBoot); await p.waitForTimeout(2600); await p.evaluate(() => { closeAll(); rgSlow = false; rgN = -1e9; setRoot('profile'); render(); }); return p;
  };
  const ink = (p, sel) => p.evaluate(sel => { const c = document.querySelector(sel), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let h = 0, n = 0; for (let i = 0; i < d.length; i += 4) { if (d[i + 3] > 200) n++; h = (h * 31 + d[i] + d[i + 1] * 3 + d[i + 2] * 7) | 0; } return {h, k: n / (d.length / 4)}; }, sel);
  let p = await run();
  /* bannière du profil : pleine, et elle bouge */
  await p.waitForSelector('.pfhead.bblive>.bbcv'); const a = await ink(p, '.pfhead>.bbcv'); assert.ok(a.k > .99, 'bannière pleine ' + a.k); await p.waitForTimeout(900); assert.notEqual((await ink(p, '.pfhead>.bbcv')).h, a.h, 'la bannière bouge');
  assert.ok(await p.evaluate(() => { const r = document.querySelector('.pfcust').getBoundingClientRect(); return !!document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2).closest('.pfcust'); }), 'le crayon reste touchable');
  /* médaille : la date gagnée, deux tours au toucher, puis au doigt */
  await p.evaluate(() => bcOpen(10)); await p.waitForSelector('.bmed.on canvas'); const m = await ink(p, '.bmed canvas'); assert.ok(m.k > .02, 'médaille dessinée');
  await p.waitForFunction(() => !document.querySelector('.bmed').bm.spin, null, {timeout: 20000}); assert.ok((await ink(p, '.bmed canvas')).k > .55, 'médaille de face');
  await p.click('.bmed'); assert.equal(await p.evaluate(() => document.querySelector('.bmed').bm.spin), 1, 'toucher = elle tourne'); await p.waitForFunction(() => !document.querySelector('.bmed').bm.spin, null, {timeout: 20000});
  const r = await p.locator('.bmed').boundingBox(); await p.mouse.move(r.x + 60, r.y + r.height / 2); await p.mouse.down(); await p.mouse.move(r.x + 160, r.y + r.height / 2, {steps: 5}); assert.ok(await p.evaluate(() => Math.abs(document.querySelector('.bmed').bm.a) > 1), 'suit le doigt'); await p.mouse.up(); await p.waitForTimeout(100); assert.equal(await p.evaluate(() => document.querySelector('.bmed').bm.spin), 0, 'glisser ne relance pas les deux tours');
  /* les 12 se dessinent, mémoire bornée */
  assert.deepEqual(await p.evaluate(async () => { const o = []; for (let i = 0; i < 12; i++) { const c = document.createElement('canvas'); c.width = c.height = 120; const im = await bmImg(i); if (!bmDraw(i, bmRelief(im, i, bmTop(i), bcMonth(i, 2027)), 'mt' + i, c, 0, 0, 0)) o.push(i); const d = c.getContext('2d').getImageData(60, 100, 1, 1).data; if (d[3] < 250) o.push('vide ' + i); const v = document.createElement('canvas'); v.width = 360; v.height = 150; if (!bbDraw(i, im, v, 3, {w: 360, x: 0, y: -30, dk: 1})) o.push('ban ' + i); } return [o, bmT.size <= 4, rgGl().getError()]; }), [[], true, 0]);
  /* mur : petite médaille seulement si gagnée */
  assert.deepEqual(await p.evaluate(() => { const d = document.createElement('div'); d.innerHTML = bcWall(); return [d.querySelectorAll('.bmmini').length, d.querySelectorAll('.bcth').length]; }), [1, 12]); await p.close();
  /* mouvement réduit : images fixes, petit écran sans débordement */
  p = await run({calm: 1, w: 320}); await p.evaluate(() => bcOpen(3)); await p.waitForTimeout(800); assert.deepEqual(await p.evaluate(() => [document.querySelectorAll('.bblive,.bmed.on').length, document.querySelector('.bmed img').naturalWidth, document.querySelector('.bcv').scrollWidth <= document.querySelector('.bcv').clientWidth + 1]), [0, 320, true]); await p.close();
  assert.deepEqual(errs, []); assert.deepEqual(logs, []); await b.close(); console.log('Médailles de boss : 12 dessinées, tournent au toucher et au doigt, bannière animée, images fixes en mouvement réduit : OK');
})().catch(e => { console.error(e); process.exit(1); });
