/* Envoyer une recette ou un repas à un ami, puis chez l'ami : garder, ou noter aujourd'hui avec sa propre portion.
   Usage : node tests/partage-repas-browser.js http://localhost:8770/ (SHOT=dossier pour les images) */
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const BASE = process.argv[2] || 'http://localhost:8770/', SHOT = process.env.SHOT;
(async () => {
  const b = await chromium.launch();
  try {
    for (const [w, lang] of [[411, 'fr'], [320, 'en']]) {
      const fr = lang === 'fr', c = await b.newContext({viewport: {width: w, height: 860}, locale: fr ? 'fr-CA' : 'en-CA', serviceWorkers: 'block', reducedMotion: 'reduce'}), p = await c.newPage(), err = []; p.setDefaultTimeout(8000); p.on('pageerror', e => err.push(e.message));
      await p.route(/^https:/, r => r.abort()); await p.addInitScript(l => { if (!localStorage.getItem('carnet-muscu-v1')) localStorage.setItem('carnet-muscu-v1', JSON.stringify({history: [], routines: [], settings: {onboarded: true, name: 'Gavalia', unit: 'lb', lang: l, ugcOk: '2026-12-16'}})); }, lang);
      await p.goto(BASE); await p.waitForFunction(() => window.rlBoot && typeof fdRxOpen === 'function'); await p.waitForTimeout(1000);
      const shot = async n => { if (SHOT) await p.screenshot({path: `${SHOT}/${w}-${n}.png`}); }, day = () => p.evaluate(() => fdDay(fdToday()).map(e => [e.n, e.m, e.q, Math.round(fdTot(e).k)])), noOver = async n => assert.ok(await p.evaluate(() => [...document.querySelectorAll('.modal .sbd, .modal .sft')].every(x => x.scrollWidth <= x.clientWidth + 1)), 'débordement ' + n);
      await p.evaluate(() => { closeAll(); S.settings.ugcOk = '2026-12-16'; window.__st = {}; window.__im = {}; window.__inb = [];
        window.fbSignIn = async () => ({uid: 'alice'}); window.sharePut = async (id, d) => { __st[id] = d; }; window.shareGet = async id => __st[id] || null;
        window.shImgPut = async (h, d) => { __im[h] = d; }; window.shImgGet = async h => __im[h] || ''; window.inboxAdd = async (to, d) => { __inb.push([to, d]); return true; };
        FRS().list = [{c: 'fb:bobuid', n: 'Alissa'}];
        const E = (n, q, ref, x = {}) => ({n, ref, per: {k: 100, p: 8, c: 4, f: 6, na: 50}, q, ul: 'g', ug: 1, ...x});
        S.food = {mine: [], meals: [{id: 'r1', n: 'Déjeuner protéiné', it: [E('Oeufs', 100, 'g:oeuf'), E('Ma sauce', 200, 'c:cabc', {cw: 1}), {n: 'Ajout', ref: 'q', qa: 1, per: {k: 90, p: 0, c: 0, f: 0}, q: 1, ul: '1 portion', ug: 100}]}],
          rec: [{id: 'c1', n: 'Sauce à spaghetti', srv: 10, w: 2500, keep: 1, b: fdToday(), lq: {q: 1, ul: 'g', ug: 1}, it: [E('Boeuf haché', 1000, 'm:abc'), E('Tomates', 1500, 'g:tomate')]}],
          log: {[fdToday()]: [{id: 'e1', m: 2, ...E('Riz', 300, 'g:riz-blanc')}]}}; go('foodmine', {t: 'c'}); });

      /* 1. préparation et photo dans la recette */
      await p.evaluate(() => fdRecOpen('c1')); await p.click('#fdrec [data-act="fd-rec-st"]');
      await p.fill('#fdrst', '1. Couper en petits morceaux <b>\nCuire la viande\n\n- Mijoter 2 h'); await p.click('#fdrec [data-act="fd-rec-st"]');
      assert.deepEqual(await p.locator('#fdrec .fjprep li').allInnerTexts(), ['Couper en petits morceaux <b>', 'Cuire la viande', 'Mijoter 2 h']); assert.ok(await p.evaluate(() => { const [a, b] = [...document.querySelectorAll('#fdrec .fjprep li')].map(x => x.getBoundingClientRect()); return b.top >= a.bottom - 1 && a.width > 200; }), 'étapes une sous l’autre');
      const png = Buffer.from(await p.evaluate(() => { const c = document.createElement('canvas'); c.width = 640; c.height = 400; const x = c.getContext('2d'); x.fillStyle = '#a33'; x.fillRect(0, 0, 640, 400); x.fillStyle = '#fd6'; x.fillRect(200, 100, 240, 200); return c.toDataURL('image/png').split(',')[1]; }), 'base64');
      await p.setInputFiles('#fdrec [data-fdrph]', {name: 'plat.png', mimeType: 'image/png', buffer: png}); await p.waitForFunction(() => { const i = document.querySelector('#fdrec .fjrph img'); return i && i.naturalWidth > 0; });
      assert.ok(await p.evaluate(() => phIds().includes(fdRecs()[0].ph)), 'photo dans la sauvegarde'); await noOver('recette'); await shot('1');
      await p.locator('#fdrec [data-act="fd-rec-sh"]').scrollIntoViewIfNeeded(); await shot('2');

      /* 2. envoi : rien de personnel dans le contenu */
      await p.click('#fdrec [data-act="fd-rec-sh"]'); await p.click('#shto [data-act="sh-to"]'); await p.waitForFunction(() => __inb.length === 1);
      const m1 = await p.evaluate(() => __inb[0][1]); assert.equal(m1.k, 'c'); assert.equal(m1.n, 'Sauce à spaghetti');
      const raw = await p.evaluate(async id => (await unpackShare(__st[id].z)).items[0], m1.id);
      assert.deepEqual(Object.keys(raw).sort(), ['it', 'n', 'ph', 'srv', 'st', 'w']); assert.match(raw.ph, /^[A-Za-z0-9_-]{22}$/); assert.ok(!('ref' in raw.it[0]) && raw.it[1].ref === 'g:tomate');

      /* 3. chez l'ami : fenêtre « Voir », ma portion, noter sans garder */
      await p.evaluate(m => { closeAll(); S.food = {mine: [], meals: [], rec: [], log: {}}; FRS().list = [{c: 'fb:alice', n: 'Gavalia'}]; fbInboxMsg({...m, from: 'alice'}, 'bobuid'); }, m1);
      await p.waitForSelector('#shpop'); assert.match(await p.textContent('#shpop'), fr ? /sa recette « Sauce à spaghetti »/ : /their recipe « Sauce à spaghetti »/);
      await p.click('#shpop [data-act="sh-in"]'); await p.waitForSelector('#fdrx'); await p.waitForFunction(() => { const i = document.querySelector('#fdrxi'); return i && !i.hidden && i.naturalWidth > 0; });
      assert.match(await p.innerText('#fdrxb'), /250/); await noOver('reçu'); await shot('3');
      await p.click('#fdrx [data-act="fd-rx-p"][data-v="1.5"]'); await p.click('#fdrx [data-act="fd-rx-m"][data-i="2"]'); assert.ok(await p.evaluate(() => !document.querySelector('#fdrxi').hidden && document.querySelector('#fdrxi').src.startsWith('data:')), 'la photo reste');
      await p.locator('#fdrx .fjprep').scrollIntoViewIfNeeded(); await shot('4'); await p.click('#fdrx [data-act="fd-rx-log"]'); assert.deepEqual(await day(), [['Sauce à spaghetti', 2, 1.5, 375]]); assert.equal(await p.evaluate(() => fdRecs().length), 0);
      await p.evaluate(() => fdEdOpen(fdToday(), fdDay(fdToday())[0].id)); await p.waitForSelector('#fdpq'); assert.match(await p.innerText('[data-pk="k"]'), /375/); await p.evaluate(() => closeAll());

      /* 4. garder : recette complète avec sa photo ; rouverte, elle n'est pas ajoutée deux fois */
      await p.evaluate(id => shOpen(id), m1.id); await p.waitForSelector('#fdrx'); await p.click('#fdrx [data-act="fd-rx-keep"]'); await p.waitForFunction(() => fdRecs()[0] && fdRecs()[0].ph);
      const r = await p.evaluate(() => fdRecs()[0]); assert.deepEqual([r.srv, r.w, r.it.length, r.b], [10, 2500, 2, undefined]); assert.match(r.st, /Mijoter/); assert.ok(!/[<>]/.test(r.st));
      await p.click('#fdrx [data-act="fd-rx-log"]'); assert.equal(await p.evaluate(() => fdDay(fdToday())[1].ref === 'c:' + fdRecs()[0].id), true);
      await p.evaluate(id => shOpen(id), m1.id); await p.waitForSelector('#fdrx'); assert.ok(await p.isDisabled('#fdrx [data-act="fd-rx-keep"]')); await p.evaluate(() => { closeAll(); fdRecOpen(fdRecs()[0].id); });
      await p.waitForFunction(() => { const i = document.querySelector('#fdrec .fjrph img'); return i && i.naturalWidth > 0; });

      /* 5. repas enregistré : une demi-portion divise chaque aliment ; la portion d'une recette devient un aliment simple */
      await p.evaluate(() => { closeAll(); FRS().list = [{c: 'fb:bobuid', n: 'Alissa'}]; const E = (n, q, ref, x = {}) => ({n, ref, per: {k: 100, p: 8, c: 4, f: 6}, q, ul: 'g', ug: 1, ...x}); S.food.meals = [{id: 'r1', n: 'Déjeuner protéiné', it: [E('Oeufs', 100, 'g:oeuf'), E('Ma sauce', 200, 'c:cabc', {cw: 1}), {n: 'Ajout', ref: 'q', qa: 1, per: {k: 90, p: 0, c: 0, f: 0}, q: 1, ul: '1 portion', ug: 100}]}]; fdCtx = {d: fdToday(), m: 0}; fdMealOpen('r1'); });
      await shot('5'); await p.click('#fdmeal [data-act="fd-meal-sh"]'); await p.click('#shto [data-act="sh-to"]'); await p.waitForFunction(() => __inb.length === 2);
      const m2 = await p.evaluate(() => __inb[1][1]); assert.equal(m2.k, 'm'); await p.evaluate(id => { closeAll(); S.food = {mine: [], meals: [], rec: [], log: {}}; return shOpen(id); }, m2.id); await p.waitForSelector('#fdrx');
      await p.click('#fdrx [data-act="fd-rx-keep"]'); assert.equal(await p.evaluate(() => fdMeals().length), 1); await p.fill('#fdrxq', fr ? '0,5' : '0.5'); assert.equal(await p.innerText('#fdrxb [data-rx="k"]'), '195', 'calories en direct'); assert.ok(await p.locator('#fdrx [data-v="0.5"].on').count()); await shot('6'); await p.click('#fdrx [data-act="fd-rx-log"]');
      assert.deepEqual((await day()).map(x => [x[0], x[2], x[3]]), [['Oeufs', 50, 50], ['Ma sauce', 100, 100], ['Ajout', .5, 45]]); assert.ok(await p.evaluate(() => fdDay(fdToday()).every(e => !/^c:/.test(e.ref) && !e.cw)));

      /* 6. depuis le journal : menu du repas */
      await p.evaluate(() => { FRS().list = [{c: 'fb:bobuid', n: 'Alissa'}]; go('food', {}); fdMealMenu(fdToday(), fdDay(fdToday())[0].m); }); await shot('7'); await p.click('#fdmmenu [data-act="fd-msh"]'); await p.waitForSelector('#shto [data-act="sh-to"]'); await p.evaluate(() => closeAll());

      /* 7. contenu piégé ou abîmé : refusé ou nettoyé */
      const bad = await p.evaluate(() => [cleanShare({k: 'c', items: [{n: 'x', it: []}]}), cleanShare({k: 'm', items: [{n: 'x', it: [{n: 'a', q: -1, ug: 1, per: {}}]}]}), cleanShare({k: 'c', items: [{n: '<img src=x>', srv: 'abc', w: 1e9, ph: 'javascript:1', it: [{n: 'a', q: 1, ug: 1, per: {k: 1e99}, ref: 'c:1', id: 'z'}]}]})]);
      assert.equal(bad[0], null); assert.equal(bad[1], null); const y = bad[2].items[0]; assert.ok(!/[<>]/.test(y.n)); assert.deepEqual([y.srv, y.w, y.ph, y.it[0].per.k, y.it[0].ref, y.it[0].id], [1, undefined, undefined, 20000, undefined, undefined]);

      /* 8. étapes lues par le coach */
      const ai = await p.evaluate(() => fdAiParse(fdAiJson(JSON.stringify({nom: 'Chili', portions: 4, aliments: [{nom: 'Haricots', quantite: '500 g', kcal: 600, proteines: 40, glucides: 100, lipides: 3}], etapes: ['Rincer', 'Mijoter 1 h']}), 'rec').lines, 'rec')); assert.deepEqual([ai.name, ai.srv, ai.rows.length, ai.st], ['Chili', 4, 1, ['Rincer', 'Mijoter 1 h']]);
      assert.deepEqual(err, []); await c.close();
    }
    console.log('Partage de recettes et de repas : OK');
  } finally { await b.close(); }
})().catch(e => { console.error(e); process.exit(1); });
