const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {APP_VERSION} = require('../runelift-config');

/* 12.111.0 : journal alimentaire. Écran du jour (anneau, repas autour, macros, eau), ajout rapide, menus,
   sélection multiple (déplacer, copier vers plusieurs jours, enregistrer comme repas, retirer + annuler),
   repas enregistrés dans la recherche, jour planifié (pas dans S.body), calendrier, toutes les journées.
   Usage : node tests/food-browser.js http://localhost:8770/ */
const BASE = process.argv[2] || 'http://localhost:8770/';

async function open(browser, w, h, lang) {
  const ctx = await browser.newContext({viewport: {width: w, height: h}, hasTouch: true, isMobile: true, locale: 'fr-CA', reducedMotion: 'reduce', serviceWorkers: 'block'});
  const page = await ctx.newPage(); page.setDefaultTimeout(7000);
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.route(/^https:\/\//, route => route.abort());
  await page.addInitScript(([v, lang]) => localStorage.setItem('carnet-muscu-v1', JSON.stringify({
    settings: {onboarded: true, game: false, lang, unit: 'lb', theme: 'oled', seenVer: v, newsDay: '2026-12-08', obAsk: true, tour: {main: 1, wo: 1}, me: {h: 178, age: 30, sex: 'm'}},
    body: [{id: 'b', d: '2026-12-01', w: 180, m: {}}]})), [APP_VERSION, lang]);
  await page.goto(BASE);
  await page.waitForFunction(() => typeof vFood === 'function');
  await page.evaluate(() => { obClose(); closeAll();
    const d = dkey(new Date()), y = fdShift(d, -1), e = (id, m, n, k) => ({id, m, n, ref: 'x' + id, per: {k, p: 10, c: 20, f: 5, fi: 3}, q: 1, ul: '100 g', ug: 100});
    S.food = {log: {[d]: [e('a', 0, 'Gruau', 300), e('b', 1, 'Riz', 200)], [y]: [e('c', 2, 'Poulet', 250)]}, mine: [], meals: []}; fdSync(d, true);
    go('food', {d}); });
  return {ctx, page, errors};
}
const tap = (page, sel) => page.locator(sel).first().click();

async function main() {
  const browser = await chromium.launch({headless: true});
  try {
    for (const [w, h, lang] of [[360, 760, 'fr'], [390, 844, 'en']]) {
      const {ctx, page, errors} = await open(browser, w, h, lang);
      /* 1. Écran du jour : anneau, 4 repas autour, 3 macros, fibres */
      assert.equal(await page.locator('.fjdash .fjring').count(), 1);
      assert.equal(await page.locator('.fjside.r > div').count(), 4);
      assert.equal(await page.locator('.fjmacs .fjmb').count(), 3);
      assert.match(await page.locator('.fjmid b').textContent(), /500/);
      assert.match(await page.locator('.fjmic').textContent(), /6/);
      const over = await page.evaluate(() => { const r = document.querySelector('.fjdash').getBoundingClientRect(); return r.right <= innerWidth + 1 && document.documentElement.scrollWidth <= innerWidth + 1; });
      assert.ok(over, `${w} px : rien ne dépasse`);
      /* 2. Eau */
      await tap(page, '[data-act="fd-w"][data-v="1"]'); await tap(page, '[data-act="fd-w"][data-v="1"]');
      assert.equal(await page.evaluate(() => fdW(fdToday())), 2);
      /* 3. Ajout rapide depuis le menu du souper */
      await tap(page, '[data-act="fd-mmenu"][data-m="2"]'); await tap(page, '#fdmmenu [data-act="fd-quick"]');
      await page.fill('#fdqk', '450'); await page.fill('#fdqp', '30'); await tap(page, '[data-act="fd-q-ok"]');
      assert.deepEqual(await page.evaluate(() => fdDay(fdToday()).filter(e => e.ref === 'q').map(e => [e.m, Math.round(fdTot(e).k), e.per.p])), [[2, 450, 30]]);
      assert.equal(await page.evaluate(() => S.body.find(b => b.d === fdToday()).n.kcal), 950);
      /* 4. Sélection : déplacer, copier vers demain + après-demain */
      await tap(page, '[data-act="fd-dmenu"]'); await tap(page, '#fddmenu [data-act="fd-sel-on"]');
      assert.equal(await page.locator('.fjselbar').count(), 1);
      await page.locator('.fjrow[data-id="a"]').click(); await page.locator('.fjrow[data-id="b"]').click();
      assert.equal(await page.locator('.fjchk.on').count(), 2);
      await tap(page, '[data-act="fd-sel-mv"]'); await tap(page, '[data-act="fd-mv"][data-i="3"]');
      assert.deepEqual(await page.evaluate(() => fdDay(fdToday()).filter(e => ['a', 'b'].includes(e.id)).map(e => e.m)), [3, 3]);
      assert.equal(await page.locator('.fjselbar').count(), 0, 'sélection finie après déplacement');
      await tap(page, '[data-act="fd-mmenu"][data-m="3"]'); await tap(page, '#fdmmenu [data-act="fd-cp-meal"]');
      const t1 = await page.evaluate(() => fdShift(fdToday(), 1)), t2 = await page.evaluate(() => fdShift(fdToday(), 2));
      await tap(page, `[data-act="fd-cp-d"][data-d="${t1}"]`); await tap(page, `[data-act="fd-cp-d"][data-d="${t2}"]`);
      await tap(page, '[data-act="fd-cp-m"][data-i="0"]'); await tap(page, '[data-act="fd-cp-go"]');
      assert.deepEqual(await page.evaluate(([a, b]) => [fdDay(a).map(e => e.m), fdDay(b).length], [t1, t2]), [[0, 0], 2]);
      assert.equal(await page.evaluate(a => S.body.some(b => b.d === a), t1), false, 'jour planifié : rien dans S.body');
      /* 5. Enregistrer le déjeuner d'hier... ici : la journée comme repas, puis l'ajouter depuis la recherche */
      await tap(page, '[data-act="fd-dmenu"]'); await tap(page, '#fddmenu [data-act="fd-sv-day"]');
      await page.fill('#fdmname', 'Ma journée type'); await tap(page, '[data-act="fd-meal-save"]');
      assert.equal(await page.evaluate(() => S.food.meals[0].it.length), 3);
      await page.evaluate(d => { stack[stack.length - 1].d = d; render(); }, t2);
      await tap(page, '[data-act="fd-add"][data-m="1"]');
      assert.equal(await page.locator('#fdlist [data-act="fd-meal"]').count(), 1);
      await tap(page, '#fdlist [data-act="fd-meal"]'); await tap(page, '[data-act="fd-meal-add"]');
      assert.equal(await page.evaluate(d => fdDay(d).length, t2), 5);
      /* 6. Retirer avec la sélection, puis Annuler */
      await tap(page, '[data-act="fd-dmenu"]'); await tap(page, '#fddmenu [data-act="fd-sel-on"]');
      await tap(page, '[data-act="fd-sel-all"]'); await tap(page, '[data-act="fd-sel-del"]'); await tap(page, '[data-askc="1"]');
      await page.waitForFunction(d => !fdDay(d).length, t2);
      await tap(page, '[data-act="fd-undo"]');
      assert.equal(await page.evaluate(d => fdDay(d).length, t2), 5);
      /* 7. Calendrier : choisir hier */
      const y = await page.evaluate(() => fdShift(fdToday(), -1));
      await page.locator('input[data-fdd]').evaluate((el, v) => { el.value = v; el.dispatchEvent(new Event('change', {bubbles: true})); }, y);
      assert.equal(await page.evaluate(() => stack[stack.length - 1].d), y);
      assert.match(await page.locator('.fjdl span').textContent(), /Hier|Yesterday/);
      /* 8. Toutes mes journées : planifiés + passés */
      await page.evaluate(() => go('foodh'));
      assert.ok(await page.locator('.fjmon').count() >= 2);
      assert.equal(await page.locator('[data-act="fd-open"]').count(), 4);
      assert.deepEqual(errors, [], 'aucune erreur JS');
      await ctx.close();
      console.log(`OK ${w} px ${lang}`);
    }
  } finally { await browser.close(); }
}
main().catch(e => { console.error(e); process.exit(1); });
