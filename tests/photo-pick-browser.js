const assert = require('node:assert/strict');
const {chromium} = require('playwright');
/* 12.157.0 : toute demande de photo ou de vidéo propose « Prendre une photo » et « Choisir dans le téléphone ».
   Usage : node tests/photo-pick-browser.js http://localhost:8770/ */
const BASE = process.argv[2] || 'http://localhost:8770/';
(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({viewport: {width: 390, height: 844}, hasTouch: true, isMobile: true, locale: 'fr-CA', serviceWorkers: 'block'});
  const page = await ctx.newPage(); page.setDefaultTimeout(7000); const errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.route(/^https:\/\//, r => r.abort());
  await page.addInitScript(() => localStorage.setItem('carnet-muscu-v1', JSON.stringify({settings: {onboarded: true, lang: 'fr', unit: 'lb', newsDay: '2099-01-01', obAsk: true, tour: {main: 1, wo: 1}}})));
  await page.goto(BASE); await page.waitForFunction(() => typeof fdAiOpen === 'function');
  await page.evaluate(() => { try { obClose(); } catch (e) {} closeAll(); fdAiOpen('meal'); });
  /* bouton photo du coach (journal) : menu, puis le choix ouvre le même champ */
  await page.evaluate(() => document.querySelector('[data-fdaiimg]').closest('label').click());
  await page.waitForSelector('#pick [data-pk="cam"]');
  assert.match(await page.locator('#pick').textContent(), /Prendre une photo[\s\S]*Choisir dans le téléphone/);
  let fc = page.waitForEvent('filechooser'); await page.locator('#pick [data-pk="cam"]').click(); let ch = await fc;
  assert.equal(await ch.element().evaluate(i => i.getAttribute('capture')), 'environment', 'caméra');
  assert.equal(await page.locator('#pick').count(), 0);
  await page.evaluate(() => document.querySelector('[data-fdaiimg]').closest('label').click()); await page.waitForSelector('#pick');
  fc = page.waitForEvent('filechooser'); await page.locator('#pick [data-pk="lib"]').click(); ch = await fc;
  assert.equal(await ch.element().evaluate(i => i.hasAttribute('capture')), false, 'téléphone');
  await ch.setFiles({name: 'a.png', mimeType: 'image/png', buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64')});
  await page.waitForFunction(() => fdAI && fdAI.img, null, {timeout: 5000}); /* le même écouteur reçoit la photo */
  /* champ créé dans le code (createElement + click) */
  await page.evaluate(() => { const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; window.__ci = i; i.click(); });
  await page.waitForSelector('#pick'); await page.locator('#pick [data-pk="x"]').click(); assert.equal(await page.locator('#pick').count(), 0, 'Annuler');
  /* vidéo : Filmer / choisir une vidéo */
  await page.evaluate(() => { const i = document.createElement('input'); i.type = 'file'; i.accept = 'video/*'; document.body.appendChild(i); i.click(); });
  assert.match(await page.locator('#pick').textContent(), /Filmer[\s\S]*vidéo/); await page.evaluate(() => document.getElementById('pick').remove());
  /* bouton déjà en double (caméra + « Photo déjà prise ») : pas de menu */
  await page.evaluate(() => { const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.dataset.nopick = '1'; document.body.appendChild(i); });
  fc = page.waitForEvent('filechooser'); await page.evaluate(() => document.querySelector('[data-nopick]').click()); await fc; assert.equal(await page.locator('#pick').count(), 0);
  assert.deepEqual(errors, []); await browser.close(); console.log('OK menu Photo');
})().catch(e => { console.error(e); process.exit(1); });
