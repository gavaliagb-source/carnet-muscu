/* Cocher des ingrédients → « Recette » → ma portion à la place ; poids cuit en grammes ; ce qui reste de la batch.
   Usage : node tests/recette-batch-browser.js http://localhost:8770/ (SHOT=dossier pour les images) */
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const BASE = process.argv[2] || 'http://localhost:8770/', SHOT = process.env.SHOT;
(async () => {
  const b = await chromium.launch();
  try {
    for (const [w, lang] of [[411, 'fr'], [320, 'en']]) {
      const c = await b.newContext({viewport: {width: w, height: 860}, locale: lang === 'fr' ? 'fr-CA' : 'en-CA', serviceWorkers: 'block', reducedMotion: 'reduce'}), p = await c.newPage(), err = []; p.setDefaultTimeout(7000); p.on('pageerror', e => err.push(e.message));
      await p.route(/^https:/, r => r.abort()); await p.addInitScript(l => { if (!localStorage.getItem('carnet-muscu-v1')) localStorage.setItem('carnet-muscu-v1', JSON.stringify({history: [], routines: [], settings: {onboarded: true, name: 'A', unit: 'lb', lang: l}})); }, lang);
      await p.goto(BASE); await p.waitForFunction(() => window.rlBoot && typeof fdRecNew === 'function'); await p.waitForTimeout(1000);
      const shot = async n => { if (SHOT) await p.screenshot({path: `${SHOT}/${w}-${n}.png`}); }, set = async (s, v) => { await p.fill(s, v); await p.locator(s).dispatchEvent('change'); }, day = () => p.evaluate(() => fdDay(fdToday()).map(e => [e.n, e.q, e.ul, Math.round(fdTot(e).k)])), over = () => p.evaluate(() => [...document.querySelectorAll('.sheet .sbd, #app')].some(e => e.scrollWidth > e.clientWidth + 1));
      await p.evaluate(() => { closeAll(); S.food = {mine: [], meals: [], rec: [], log: {[fdToday()]: [['Boeuf haché', 1000], ['Tomates', 1600], ['Oignon', 200], ['Verre de lait', 250]].map(([n, q], i) => ({id: 'e' + i, m: 2, n, ref: 'x' + i, per: {k: 100, p: 8, c: 4, f: 6}, q, ul: 'g', ug: 1}))}}; setRoot('train'); go('food', {}); });
      /* 1. cocher trois ingrédients sur quatre */
      await p.locator('[data-act="fd-dmenu"]').first().click(); await p.locator('#fddmenu [data-act="fd-sel-on"]').click(); for (let i = 0; i < 3; i++) await p.locator('.fjrow.ch').nth(i).click();
      assert.deepEqual((await p.locator('.fjsb').allInnerTexts()).map(x => x.trim()), lang === 'fr' ? ['Déplacer', 'Copier', 'Repas', 'Recette', 'Supprimer'] : ['Move', 'Copy', 'Meal', 'Recipe', 'Delete']); assert.ok(await p.evaluate(() => [...document.querySelectorAll('.fjsb')].every(x => x.scrollWidth <= x.clientWidth + 1)), 'mots entiers'); await shot('1');
      await p.click('[data-act="fd-sel-rec"]'); await p.waitForSelector('#fdrec'); await set('#fdrn', 'Sauce à spaghetti'); await set('#fdrs', '10'); await set('#fdrw', lang === 'fr' ? '2 500' : '2,500'); await p.locator('#fdrw').dispatchEvent('change'); /* relu tel qu'affiché */ await shot('2'); assert.ok(await p.evaluate(() => document.querySelector('.fjrx').getBoundingClientRect().bottom < innerHeight - 80), 'la case se voit sans descendre'); assert.equal(await over(), false);
      assert.deepEqual(await p.evaluate(() => { const r = fdRecs()[0]; return [r.n, r.srv, r.w, r.it.length, r.b === fdToday()]; }), ['Sauce à spaghetti', 10, 2500, 3, true]);
      /* 2. ma portion en grammes prend la place des ingrédients, le lait reste */
      await p.click('[data-act="fd-rec-use"]'); await p.waitForSelector('#fdpq'); await p.selectOption('#fdpu', {label: 'g'}); await p.fill('#fdpq', '300'); await shot('3'); await p.click('[data-act="fd-ok"]'); await p.waitForTimeout(300);
      assert.deepEqual(await day(), [['Verre de lait', 250, 'g', 250], ['Sauce à spaghetti', 300, 'g', 336]]); assert.match(await p.innerText('.fjundo'), /3 ingr/); await shot('4');
      assert.equal(await p.evaluate(() => Math.round(fdRecLeft(fdRecs()[0]) * 2500)), 2200);
      /* 3. annuler remet les ingrédients, et le reste revient au complet */
      await p.click('[data-act="fd-undo"]'); assert.equal((await day()).length, 4); assert.equal(await p.evaluate(() => fdRecLeft(fdRecs()[0])), 1);
      /* 4. dans la liste : dernière quantité proposée et reste ; modifier ou effacer la portion corrige le reste */
      await p.evaluate(() => { FD().log[fdToday()] = []; fdAdd(fdToday(), 2); fdTab = 'c'; fdDraw(); }); assert.match(await p.innerText('#fdlist'), lang === 'fr' ? /300 g · reste 2\s500 g/ : /300 g · 2,500 g left/); await shot('5');
      await p.locator('#fdlist [data-act="fd-pick"]').first().click(); await p.click('[data-act="fd-ok"]'); await p.waitForTimeout(200); await p.locator('.fjrow[data-act="fd-ed"]').first().click(); await p.fill('#fdpq', '500'); await p.click('[data-act="fd-ok"]'); await p.waitForTimeout(200); assert.equal(await p.evaluate(() => Math.round(fdRecLeft(fdRecs()[0]) * 2500)), 2000);
      /* 5. nouvelle batch le même jour : repart au complet sans toucher au journal ; épicerie au bon poids */
      assert.deepEqual(await p.evaluate(() => { const r = fdRecs()[0]; const n = fdDay(fdToday()).length; fdRecCook(r); return [fdRecLeft(r), fdDay(fdToday()).length === n]; }), [1, true]);
      assert.equal(await p.evaluate(() => { S.food.shop = []; fdShopGen(); const x = (S.food.shop || []).find(y => /Boeuf/.test(y.n || y.t || '')); return /200/.test(JSON.stringify(x)); }), true, 'un cinquième de la batch = 200 g de viande');
      /* 6. poids enlevé après coup : une portion déjà notée en grammes garde ses calories quand on la modifie */
      const k0 = (await day())[0][3]; await p.evaluate(() => { const r = fdRecs()[0]; delete r.w; fdEdOpen(fdToday(), fdDay(fdToday())[0].id); }); await p.waitForSelector('#fdpq'); await p.click('[data-act="fd-ok"]'); assert.equal((await day())[0][3], k0);
      /* 7. juste garder la recette ; décocher = les ingrédients restent ; fermer sans rien toucher = pas de recette de trop */
      const sel = async () => { await p.evaluate(() => { closeAll(); S.food.rec = []; FD().log[fdToday()] = [1, 2].map(i => ({id: 'z' + i, m: 1, n: 'Ing ' + i, ref: 'z' + i, per: {k: 100, p: 1, c: 1, f: 1}, q: 100, ul: 'g', ug: 1})); cur().sel = ['z1', 'z2']; render(); }); await p.click('[data-act="fd-sel-rec"]'); await p.waitForSelector('#fdrec'); };
      await sel(); await p.click('[data-act="fd-rec-later"]'); await p.waitForTimeout(200); assert.deepEqual([await day(), await p.evaluate(() => fdRecs().length)], [[], 1]);
      await sel(); await p.uncheck('[data-fdrx]'); await p.click('[data-act="fd-rec-later"]'); await p.waitForTimeout(200); assert.equal((await day()).length, 2);
      await sel(); await p.evaluate(() => closeAll()); await p.waitForTimeout(200); assert.deepEqual([(await day()).length, await p.evaluate(() => fdRecs().length)], [2, 0]);
      /* 8. sans poids : en portions, comme avant */
      await sel(); await set('#fdrs', '4'); await p.click('[data-act="fd-rec-cook"]'); await p.click('[data-act="fd-rec-use"]'); await p.click('[data-act="fd-ok"]'); await p.waitForTimeout(200); assert.equal((await day())[0][3], 50); assert.match(await p.evaluate(() => fdRecRest('c:' + fdRecs()[0].id)), /3 (portions|servings)/);
      /* 9. livres */
      await p.evaluate(() => fdRecOpen(fdRecs()[0].id)); await p.selectOption('[data-fdrwu]', 'lb'); await set('#fdrw', '5,5'); assert.equal(await p.evaluate(() => Math.round(fdRecs()[0].w)), 2495);
      assert.deepEqual(err, []); await c.close(); console.log('OK', w, lang);
    }
  } finally { await b.close(); }
})().catch(e => { console.error(e); process.exit(1); });
