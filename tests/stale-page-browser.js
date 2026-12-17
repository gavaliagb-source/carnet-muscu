/* 12.166.0 : page gardée en cache plus vieille que les scripts (iPhone : style ancien, coach.js nouveau). La page se remet à jour et se recharge une seule fois. */
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const url = process.argv[2] || 'http://localhost:8770/';
(async () => {
  const b = await chromium.launch();
  try {
    const ctx = await b.newContext({viewport: {width: 390, height: 844}, locale: 'fr-CA'}), p = await ctx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.addInitScript(() => { if (!localStorage.getItem('carnet-muscu-v1')) localStorage.setItem('carnet-muscu-v1', JSON.stringify({settings: {onboarded: true, lang: 'fr', obAsk: true, name: 'T'}})); });
    let stale = true, navs = 0;
    await p.route(u => /\/(index\.html)?$/.test(new URL(u).pathname), async r => { navs++; const res = await r.fetch(); let body = await res.text(); if (stale) { stale = false; body = body.replace(/<meta name="rl-page" content="[^"]+">/, '<meta name="rl-page" content="12.0.0">'); } r.fulfill({response: res, body}); });
    await p.goto(url); await p.waitForFunction(() => typeof render === 'function' && document.documentElement.style.visibility !== 'hidden', null, {timeout: 30000});
    const meta = await p.evaluate(() => document.querySelector('meta[name="rl-page"]').content), v = await p.evaluate(() => APP_VERSION);
    assert.equal(meta, v); assert.ok(navs >= 2, 'rechargée');
    /* page à jour : pas de rechargement */
    await p.reload(); await p.waitForFunction(() => typeof render === 'function'); await p.waitForTimeout(800); assert.equal(await p.evaluate(() => document.documentElement.style.visibility + '|' + Object.keys(sessionStorage).filter(k => /^rl-pagefix-/.test(k)).length), '|1');
    /* iPhone : maximum-scale ajouté ; ailleurs non */
    assert.equal(await p.evaluate(() => /maximum-scale/.test(document.querySelector('meta[name="viewport"]').content)), false);
    const ip = await b.newContext({userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1', viewport: {width: 390, height: 844}}), q = await ip.newPage();
    await q.goto(url); await q.waitForFunction(() => typeof render === 'function'); assert.equal(await q.evaluate(() => /maximum-scale=1/.test(document.querySelector('meta[name="viewport"]').content) && document.documentElement.classList.contains('ios')), true);
    assert.deepEqual(errs, []); console.log('Page en cache plus vieille : OK');
  } finally { await b.close(); }
})().catch(e => { console.error(e); process.exit(1); });
