/* 12.167.0 : mises à jour. À l'ouverture : en place toute seule ; appli déjà ouverte : bandeau « Mettre à jour » ; APK plus vieux que la dernière Release : bandeau « Télécharger » */
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const url = process.argv[2] || 'http://localhost:8770/';
const UA = b => `Mozilla/5.0 (Linux; Android 14; SM-F946W) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36${b ? ' RuneliftAPK/' + b : ''}`;
(async () => {
  const br = await chromium.launch();
  try {
    const page = async (o = {}) => { const ctx = await br.newContext({viewport: {width: 390, height: 844}, locale: 'fr-CA', serviceWorkers: 'block', userAgent: o.ua}), p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
      await p.addInitScript(() => { if (!localStorage.getItem('carnet-muscu-v1')) localStorage.setItem('carnet-muscu-v1', JSON.stringify({settings: {onboarded: true, lang: 'fr', obAsk: true, name: 'T'}})); });
      p.navs = 0; p.on('framenavigated', f => { if (f === p.mainFrame()) p.navs++; });
      await p.route(/version\.json/, r => r.fulfill({contentType: 'application/json', body: JSON.stringify(o.v ? {v: o.v, display: 'v99.0-beta'} : {v: '0.0.1', display: 'x'})}));
      await p.route(/api\.github\.com/, r => r.fulfill({contentType: 'application/json', body: JSON.stringify({name: 'Runelift Android (test) · build 42'})}));
      await p.route(/^https:\/\/(?!api\.github)/, r => r.abort());
      p.errs = errs; await p.goto(url); await p.waitForFunction(() => typeof render === 'function'); return p; };
    /* nouvelle version en ligne à l'ouverture : rechargement tout seul, une fois, puis le bandeau (la page servie reste la même ici) */
    const p1 = await page({v: '99.0.0'}); await p1.waitForFunction(() => document.querySelector('#updbar [data-act="upd-go"]:not([disabled])'), null, {timeout: 20000});
    assert.equal(p1.navs, 2, 'rechargée une seule fois'); assert.match(await p1.textContent('#updbar'), /Nouvelle version[\s\S]*v99\.0-beta[\s\S]*Mettre à jour/);
    await p1.click('#updbar [data-act="upd-x"]'); assert.equal(await p1.$('#updbar'), null);
    await p1.evaluate(() => checkUpdate()); assert.equal(await p1.$('#updbar'), null, 'fermé = caché jusqu’à la prochaine ouverture');
    await p1.evaluate(() => checkUpdate(true)); await p1.waitForSelector('#updbar');
    await Promise.all([p1.waitForEvent('framenavigated'), p1.click('#updbar [data-act="upd-go"]')]); assert.equal(p1.navs, 3);
    assert.deepEqual(p1.errs, []);
    /* à jour : pas de bandeau ; « Rechercher une mise à jour » dans Réglages le dit */
    const p2 = await page(); await p2.waitForTimeout(3200); assert.equal(await p2.$('#updbar'), null); assert.equal(p2.navs, 1);
    await p2.evaluate(() => checkUpdate(true)); await p2.waitForFunction(() => /dernière version/.test(document.body.innerText));
    assert.ok(await p2.evaluate(() => setAide().includes('data-act="upd-check"')));
    /* appli Android : APK sans numéro (ancien) ou plus vieux = bandeau Télécharger ; APK à jour = rien */
    for (const [b, want] of [[0, true], [41, true], [42, false]]) {
      const p = await page({ua: UA(b)}); await p.evaluate(async () => { window.isNative = () => true; localStorage.removeItem('rl-apk'); await checkUpdate(); });
      assert.equal(!!(await p.$('#updbar [data-act="upd-apk"]')), want, 'build ' + b); assert.deepEqual(p.errs, []); }
    console.log('Mises à jour : OK');
  } finally { await br.close(); }
})().catch(e => { console.error(e); process.exit(1); });
