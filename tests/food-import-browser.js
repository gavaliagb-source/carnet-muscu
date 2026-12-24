const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {APP_VERSION} = require('../runelift-config');
/* 12.148.0 : import du journal d'une autre appli. Fichier Cronometer (repas + poids), doublons (garder, remplacer, ajouter), réimport sans doublon, annulation, dates ambiguës,
   fichier illisible, gros fichier (3 ans) limité par période, fr et en.
   Usage : node tests/food-import-browser.js http://localhost:8770/ */
const BASE = process.argv[2] || 'http://localhost:8770/', SHOTS = process.env.SHOTS;
(async () => {
  const browser = await chromium.launch();
  for (const lang of ['fr', 'en']) {
    const ctx = await browser.newContext({viewport: {width: 360, height: 780}, hasTouch: true, isMobile: true, locale: 'fr-CA', reducedMotion: 'reduce', serviceWorkers: 'block'}), page = await ctx.newPage(), errors = []; page.setDefaultTimeout(9000); page.on('pageerror', e => errors.push(e.message)); await page.route(/^https:\/\//, r => r.abort());
    await page.addInitScript(([v, lang]) => { if (!localStorage.getItem('carnet-muscu-v1')) localStorage.setItem('carnet-muscu-v1', JSON.stringify({routines: [], history: [], body: [], settings: {onboarded: true, game: true, lang, unit: 'lb', theme: 'noir', seenVer: v, newsDay: '2026-12-15', obAsk: true, tour: {main: 1, wo: 1}}})); }, [APP_VERSION, lang]);
    await page.goto(BASE); await page.waitForFunction(() => typeof fdFiOpen === 'function' && typeof vFood === 'function');
    const days = await page.evaluate(() => [1, 2, 3].map(n => fdShift(fdToday(), -n)));
    await page.evaluate(d => { closeAll(); S.food = {log: {[d]: [{id: 'mien', m: 0, n: 'Gruau', ref: 'x', per: {k: 100, p: 1, c: 1, f: 1}, q: 1, ul: 'g', ug: 100}]}, mine: [{id: 'g:oeuf', n: 'Egg', per: {k: 143, p: 13, c: 1, f: 10}, srv: [], last: 1}]}; save(); go('food', {d: fdToday()}); }, days[0]);
    const pick = async files => { await page.evaluate(() => { closeAll(); fdFiOpen(); }); await page.setInputFiles('[data-fdfile]', files.map(([name, s]) => ({name, mimeType: 'application/octet-stream', buffer: Buffer.from(s)}))); await page.waitForFunction(() => fdFi && !fdFi.busy && (fdFi.R || fdFi.err)); };
    const cro = [['servings.csv', 'Day,Group,Food Name,Amount,Energy (kcal),Carbs (g),Fat (g),Protein (g),Sodium (mg)\n' + days.map(d => `${d},Breakfast,Egg,"2.00 large",143,0.7,9.5,12.6,142\n${d},Dinner,"Chicken Breast, Cooked","150.00 g",247.5,0,5.4,46.5,111\n`).join('')], ['biometrics.csv', `Day,Metric,Unit,Amount\n${days[1]},Weight,kg,80\n`]];
    await page.click('[data-act="fd-dmenu"]'); await page.click('#fddmenu [data-act="fd-imp"]'); await page.waitForSelector('#fdfi'); if (SHOTS) await page.screenshot({path: `${SHOTS}/i1${lang}.png`});
    assert.ok(await page.locator('.fjapp').count() >= 6); assert.equal(await page.locator('[data-act="fd-imp-cap"]').count(), 1);
    await pick(cro); assert.match(await page.textContent('#fdfib'), /Cronometer/); assert.match(await page.textContent('#fdfif'), /2 (journées|days)/, 'une journée déjà notée est gardée');
    if (SHOTS) await page.screenshot({path: `${SHOTS}/i2${lang}.png`});
    assert.ok(await page.evaluate(() => { const m = document.querySelector('#fdfib'); return m.scrollWidth <= m.clientWidth + 1; }), 'rien ne dépasse');
    await page.click('[data-act="fd-fi-ok"]'); await page.waitForSelector('#fdfir'); if (SHOTS) await page.screenshot({path: `${SHOTS}/i3${lang}.png`});
    let r = await page.evaluate(D => ({n: D.map(d => fdDay(d).map(e => [e.m, e.n, e.ref === 'g:oeuf', Math.round(fdTot(e).k)])), kc: D.map(d => (S.body.find(b => b.d === d) || {n: {}}).n?.kcal), w: S.body.find(b => b.d === D[1]).w, mine: FD().mine.map(f => [f.n, f.srv.length, !!f.man]), xp: (S.xpb || []).filter(x => x.k === 'food').length}), days);
    assert.deepEqual(r.n[0].map(x => x[1]), ['Gruau']); assert.deepEqual(r.n[1], [[0, 'Egg', true, 143], [2, 'Chicken Breast, Cooked', false, 248]]); assert.equal(r.kc[1], 391, 'calories du jour dans S.body'); assert.equal(r.w, 176.4, 'kg → lb'); assert.deepEqual(r.mine, [['Egg', 0, false], ['Chicken Breast, Cooked', 0, false]]); assert.equal(r.xp, 0, 'pas de récompense pour un import');
    /* réimporter : rien de nouveau ; l'aliment importé se réutilise */
    await pick(cro); assert.equal(await page.locator('[data-act="fd-fi-ok"]').isDisabled(), false, 'le poids reste proposé');
    assert.match(await page.textContent('#fdfif'), /^(Importer|Import)$/);
    await page.evaluate(() => { closeAll(); fdAdd(fdToday(), 2); fdPortion(FD().mine[1]); }); assert.match(await page.textContent('[data-pk="k"]'), /248/, 'dernière portion (150 g)');
    /* ajouter, puis annuler ; remplacer */
    await pick(cro); await page.click('[data-k="dup"][data-v="add"]'); await page.click('[data-act="fd-fi-ok"]'); await page.waitForSelector('#fdfir'); assert.equal(await page.evaluate(d => fdDay(d).length, days[0]), 3);
    await page.click('[data-act="fd-fi-undo"]'); assert.deepEqual(await page.evaluate(D => [fdDay(D[0]).length, fdDay(D[1]).length, S.body.find(b => b.d === D[1]).w], days), [1, 2, 176.4], 'annulé = comme avant');
    await pick(cro); await page.click('[data-k="dup"][data-v="rep"]'); await page.click('[data-act="fd-fi-ok"]'); assert.deepEqual(await page.evaluate(d => fdDay(d).map(e => e.n), days[0]), ['Egg', 'Chicken Breast, Cooked']);
    /* 12.149.0 : parcourir les journées, journée à vérifier, annulation après fermeture de l'appli sans toucher à ce qui a été noté depuis */
    await page.evaluate(([a, b]) => { closeAll(); S.food = {log: {[a]: [{id: 'mien', m: 0, n: 'Gruau', ref: 'x', per: {k: 100, p: 1, c: 1, f: 1}, q: 1, ul: 'g', ug: 100}]}, mine: [{id: 'g:oeuf', n: 'Egg', per: {k: 143, p: 13, c: 1, f: 10}, srv: [], last: 1}]}; S.body = [{id: 'b1', d: b, w: null, m: {}, n: {kcal: 1800, prot: 90}}]; fdSync(a, true); save(); }, [days[0], days[1]]);
    const before = await page.evaluate(() => JSON.stringify([S.food.log, S.food.mine, S.food.wm || {}, S.body]));
    await pick(cro); assert.match(await page.textContent('.fjfik'), /3 \/ 3/); assert.match(await page.textContent('.fjfiv'), /(tienne est gardée|yours is kept)/);
    await page.click('.fjfiv .fjnav button >> nth=0'); assert.match(await page.textContent('.fjfik'), /2 \/ 3/); assert.equal(await page.locator('.fjfiv .fjls .fjrow').count(), 2);
    await page.click('.fjodd'); assert.match(await page.textContent('.fjfik'), /3 \/ 3/, 'journée suivante à vérifier'); await page.$eval('[data-fdfid]', (e, v) => { e.value = v; e.dispatchEvent(new Event('change', {bubbles: true})); }, days[2]); assert.match(await page.textContent('.fjfik'), /1 \/ 3/);
    if (SHOTS) { await page.locator('.fjfiv').scrollIntoViewIfNeeded(); await page.screenshot({path: `${SHOTS}/i5${lang}.png`}); }
    await page.click('[data-k="dup"][data-v="rep"]'); await page.click('[data-act="fd-fi-ok"]'); await page.waitForFunction(() => localStorage.getItem('rl-fdimp')); await page.waitForTimeout(600);
    await page.evaluate(d => { FD().log[d].push({id: 'apres', m: 3, n: 'Pomme', ref: 'y', per: {k: 52, p: 0, c: 14, f: 0}, q: 1, ul: 'g', ug: 100}); fdSync(d, true); save(); }, days[2]); await page.waitForTimeout(600);
    await page.reload(); await page.waitForFunction(() => typeof vFood === 'function'); await page.evaluate(() => { closeAll(); go('food', {d: fdToday()}); fdDayMenu(fdToday()); });
    assert.match(await page.textContent('#fddmenu [data-act="fd-fi-undo"]'), /3 .*(7 jours|7 days)/); if (SHOTS) { await page.locator('#fddmenu [data-act="fd-fi-undo"]').scrollIntoViewIfNeeded(); await page.screenshot({path: `${SHOTS}/i6${lang}.png`}); }
    await page.click('#fddmenu [data-act="fd-fi-undo"]'); await page.locator('.modal button', {hasText: /^(Annuler l’import|Undo import)$/}).click(); await page.waitForFunction(() => !localStorage.getItem('rl-fdimp'));
    assert.deepEqual(await page.evaluate(d => fdDay(d).map(e => e.n), days[2]), ['Pomme'], 'ce qui a été ajouté depuis reste'); await page.evaluate(d => { FD().log[d] = []; fdSync(d, true); S.body = S.body.filter(b => b.d !== d); }, days[2]);
    assert.equal(await page.evaluate(() => JSON.stringify([S.food.log, S.food.mine, S.food.wm || {}, S.body])), before, 'tout est revenu comme avant, calories notées à la main comprises');
    await page.evaluate(() => { localStorage.setItem('rl-fdimp', JSON.stringify({t: Date.now() - 8 * 864e5, nd: 3})); }); assert.equal(await page.evaluate(() => fdFiUndoBtn()), '', 'après 7 jours : plus proposé');
    /* dates ambiguës */
    const y = new Date().getFullYear() - 1; await pick([['x.csv', `Date,Food,Calories\n05/06/${y},Toast,90\n`]]); await page.click('[data-k="ord"][data-v="mdy"]'); await page.waitForFunction(() => fdFi.ord === 'mdy' && !fdFi.busy); await page.click('[data-act="fd-fi-set"][data-v="all"]').catch(() => {}); await page.click('[data-act="fd-fi-ok"]'); assert.equal(await page.evaluate(d => fdDay(d).length, `${y}-05-06`), 1);
    /* illisible */
    await pick([['sauvegarde.ktp', 'SQLite format 3\0\0\0\0\0\0\0']]); assert.match(await page.textContent('#fdfib [role="alert"]'), /sauvegarde réservée|only its own app/); await page.click('[data-act="fd-imp-cap"]'); await page.waitForSelector('#fdimp');
    /* 3 ans, 14 aliments par jour */
    const big = await page.evaluate(() => { let s = 'Date,Meal,Food,Quantity,Unit,Calories,Protein (g),Carbs (g),Fat (g)\n'; for (let i = 0; i < 1095; i++) { const d = fdShift(fdToday(), -i - 10); for (let k = 0; k < 14; k++) s += `${d},${['Breakfast', 'Lunch', 'Dinner', 'Snack'][k % 4]},Food number ${k * 7 + i % 40},${1 + k % 3},cup,${100 + k * 10},10,12,3\n`; } return s; });
    const t0 = Date.now(); await pick([['gros.csv', big]]); const pers = await page.evaluate(() => [fdFi.per, ...fdFi.pers.map(p => p.ok)]); if (SHOTS) await page.screenshot({path: `${SHOTS}/i4${lang}.png`}); await page.click('[data-act="fd-fi-ok"]'); await page.waitForSelector('#fdfir'); const ms = Date.now() - t0;
    await page.waitForTimeout(700); const z = await page.evaluate(() => [localStorage.getItem('carnet-muscu-v1').length, Object.keys(FD().log).length, FD().mine.length]); assert.ok(z[0] < 4.7e6 && z[1] > 80 && z[2] <= 300, z.join()); assert.ok(ms < 8000, ms + ' ms'); console.log(lang, 'période', pers.join(), '·', z.join(), '·', ms, 'ms');
    await page.click('[data-act="fd-fi-see"]'); assert.equal(await page.evaluate(() => cur().v), 'foodh');
    await page.reload(); await page.waitForFunction(() => typeof vFood === 'function'); assert.ok(await page.evaluate(() => Object.keys(FD().log).length) > 80, 'gardé après la fermeture');
    assert.deepEqual(errors, []); await ctx.close();
  }
  await browser.close(); console.log('Import nutrition OK');
})().catch(e => { console.error(e); process.exit(1); });
