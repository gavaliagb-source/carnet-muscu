const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {APP_VERSION} = require('../runelift-config');

/* 12.172.0 : aliments de Santé Canada (foods-ca.json), 12.173.0 : produits de marque sur demande : classement, sans internet, portions, ajout, reprise d'une entrée, coach, mention de la source.
   Usage : node tests/cnf-browser.js http://localhost:8770/ */
const BASE = process.argv[2] || 'http://localhost:8770/';
(async () => {
  const b = await chromium.launch({headless: true});
  try {
    for (const lang of ['fr', 'en']) {
      const ctx = await b.newContext({viewport: {width: 360, height: 760}, hasTouch: true, isMobile: true, locale: 'fr-CA', reducedMotion: 'reduce', serviceWorkers: 'block'}), p = await ctx.newPage(), err = [];
      p.setDefaultTimeout(7000); p.on('pageerror', e => err.push(e.message)); await p.route(/^https:\/\//, r => r.abort());
      let hits = 0, mode = 503; await p.route(/openfoodfacts\.org\/cgi\/search/, r => { hits++; if (mode === 503 || mode === 1) { if (mode === 1) mode = 2; return r.fulfill({status: 503, body: 'x'}); }
        return r.fulfill({headers: {'access-control-allow-origin': '*'}, json: {products: [{code: '123', product_name: 'Produit Test', product_name_fr: 'Produit Test', product_name_en: 'Produit Test', brands: 'Marque', nutriments: {'energy-kcal_100g': 100, proteins_100g: 10, carbohydrates_100g: 10, fat_100g: 2}}]}}); });
      await p.addInitScript(([v, lang]) => localStorage.setItem('carnet-muscu-v1', JSON.stringify({routines: [], history: [], settings: {onboarded: true, game: false, lang, unit: 'lb', theme: 'oled', seenVer: v, newsDay: '2026-12-08', obAsk: true, tour: {main: 1, wo: 1}, me: {h: 178, age: 30, sex: 'm'}}, body: [{id: 'b', d: '2026-12-01', w: 180, m: {}}]})), [APP_VERSION, lang]);
      await p.goto(BASE); await p.waitForFunction(() => typeof vFood === 'function');
      await p.evaluate(() => { obClose(); closeAll(); go('food', {}); });
      assert.equal(await p.evaluate(async () => (await caLoad()).it.length > 5500), true, 'liste chargée');
      const first = q => p.evaluate(q => { const r = caSearch(q); return r.length ? r[0].n : ''; }, q);
      const want = lang === 'fr' ? [['poitrine de poulet', /^Poulet, poitrine, viande, rôti/], ['riz blanc', /^Riz blanc.*cuit/], ['bananes', /^Banane, crue/], ['blanc d’œuf', /blanc/], ['oeufs', /^Œuf, poule, entier/], ['lait 2%', /2% M\.G\./], ['boeuf haché', /^Bœuf, haché/], ['patate', /^(Patate douce|Pomme de terre)/], ['poutine', /^Poutine/]]
        : [['chicken breast', /^Chicken, breast, meat, roasted/], ['eggs', /^Egg, chicken, whole/], ['ground beef', /^Beef, ground/], ['white rice', /^Rice, white.*cooked/], ['apple', /^Apple, raw, with skin/]];
      for (const [q, rx] of want) assert.match(await first(q), rx, q);
      assert.equal(await p.evaluate(() => caSearch('zzqx').length + caSearch('de').length + caSearch('').length), 0);
      /* Valeurs officielles, jamais modifiées : poitrine rôtie = 165 kcal, 31 g de protéines */
      const pl = await p.evaluate(() => caById('k:842')); assert.equal(pl.per.k, 165); assert.equal(Math.round(pl.per.p), 31); assert.ok(pl.srv.every(s => s.g > 0 && s.l));
      /* Écran : section avant Open Food Facts, source citée, « Voir plus », ajout */
      await p.evaluate(() => fdAdd(fdToday(), 1)); await p.fill('#fdq', lang === 'fr' ? 'poitrine de poulet' : 'chicken breast');
      const sec = p.locator('#fdlist .fjsec', {hasText: lang === 'fr' ? 'Santé Canada' : 'Health Canada'}); await sec.waitFor();
      const tx = await p.locator('#fdlist').innerText(); const i = tx.search(lang === 'fr' ? /Aliments \(Santé Canada\)/i : /Foods \(Health Canada\)/i), j = tx.search(/(Produits de marque|Brand products) \(Open Food Facts\)/i);
      assert.ok(i >= 0 && j > i); assert.match(tx, lang === 'fr' ? /Fichier canadien sur les éléments nutritifs, 2026/ : /Canadian Nutrient File, 2026/);
      /* 12.173.0 : produits de marque seulement sur demande ; 3 essais ; message et Réessayer ; résultat gardé */
      await p.waitForTimeout(900); assert.equal(hits, 0, 'aucune demande pendant la frappe');
      await p.evaluate(() => { offWait = [50, 50]; }); mode = 503; await p.locator('[data-act="fd-off"]').click();
      await p.locator('#fdlist', {hasText: lang === 'fr' ? 'surchargé' : 'overloaded'}).waitFor(); assert.equal(hits, 3);
      if (process.env.SHOT) { await p.locator('[data-act="fd-off"]').scrollIntoViewIfNeeded(); await p.screenshot({path: `${process.env.SHOT}/off-${lang}.png`}); }
      mode = 1; await p.locator('[data-act="fd-off"]').click(); await p.locator('#fdlist', {hasText: 'Produit Test'}).waitFor(); assert.equal(hits, 5, 'un refus puis une réponse');
      await p.fill('#fdq', 'zzz'); if (process.env.SHOT) await p.screenshot({path: `${process.env.SHOT}/btn-${lang}.png`}); await p.press('#fdq', 'Enter'); await p.waitForFunction(() => fdOffSt === ''); assert.equal(hits, 6, 'touche Entrée');
      await p.fill('#fdq', lang === 'fr' ? 'poitrine de poulet' : 'chicken breast'); await p.locator('#fdlist', {hasText: 'Produit Test'}).waitFor(); assert.equal(hits, 6, 'résultat gardé');
      const n0 = await p.evaluate(() => fdRes.filter(f => f.id.startsWith('k:')).length); await p.locator('[data-act="fd-ca-more"]').click();
      assert.ok(await p.evaluate(() => fdRes.filter(f => f.id.startsWith('k:')).length) > n0, 'voir plus');
      if (process.env.SHOT) await p.screenshot({path: `${process.env.SHOT}/cnf-${lang}.png`});
      assert.equal(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'rien ne déborde');
      await p.evaluate(() => fdPortion(caById('k:842'))); if (process.env.SHOT) await p.screenshot({path: `${process.env.SHOT}/cnf-p-${lang}.png`});
      await p.locator('[data-act="fd-ok"]').click();
      const e = await p.evaluate(() => { const e = fdDay(fdToday())[0]; return {...e, k: Math.round(fdTot(e).k)}; });
      assert.equal(e.ref, 'k:842'); assert.equal(e.ug, 172); assert.equal(e.k, 284);
      /* Entrée rouverte même si l'aliment n'est plus dans « Mes aliments » : les portions reviennent */
      assert.equal(await p.evaluate(id => { FD().mine = []; fdEdOpen(fdToday(), id); const n = fdP.f.srv.length; closeAll(); return n > 1; }, e.id), true);
      const c = await p.evaluate(q => cTool.chercher_aliment({nom: q}), lang === 'fr' ? 'orignal rôti' : 'moose roasted'); assert.match(c.resultats[0].source, /Canada/);
      await p.evaluate(() => { const s = document.createElement('div'); s.id = 'stt'; s.innerHTML = vSettings(); document.body.append(s); });
      assert.match(await p.evaluate(() => document.querySelector('#stt .sfoot').innerHTML), /Licence du gouvernement ouvert|Open Government Licence/);
      assert.deepEqual(err, []); await ctx.close();
    }
    console.log('cnf-browser OK');
  } finally { await b.close(); }
})().catch(e => { console.error(e); process.exit(1); });
