/* Recettes de l'appli : liste, filtres, recherche, fiche, portions, ajout à la journée (copie dans Mes recettes), épicerie, garder.
   Usage : node tests/recettes-base-browser.js http://localhost:8770/ (SHOT=dossier pour les images) */
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const BASE = process.argv[2] || 'http://localhost:8770/', SHOT = process.env.SHOT;
(async () => {
  const b = await chromium.launch();
  try {
    for (const [w, lang] of [[411, 'fr'], [320, 'en']]) {
      const c = await b.newContext({viewport: {width: w, height: 860}, locale: lang === 'fr' ? 'fr-CA' : 'en-CA', serviceWorkers: 'block', reducedMotion: 'reduce'}), p = await c.newPage(), err = []; p.setDefaultTimeout(9000);
      p.on('pageerror', e => err.push(String(e))); p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text())) err.push(m.text()); });
      await p.route(/^https:/, r => r.abort());
      await p.addInitScript(l => { if (!localStorage.getItem('carnet-muscu-v1')) localStorage.setItem('carnet-muscu-v1', JSON.stringify({history: [], routines: [], settings: {onboarded: true, name: 'A', unit: 'kg', lang: l}})); }, lang);
      await p.goto(BASE); await p.waitForFunction(() => window.rlBoot && typeof vFoodRec === 'function'); await p.waitForTimeout(800);
      const shot = async n => { if (SHOT) await p.screenshot({path: `${SHOT}/${w}-${n}.png`}); };
      await p.evaluate(() => { closeAll(); S.food = {mine: [], meals: [], rec: [], log: {}, shop: []}; setRoot('train'); go('food', {}); });
      /* Tuile Recettes du journal */
      await p.click('[data-act="go"][data-v="foodrec"]'); await p.waitForSelector('[data-act="rq-open"]', {timeout: 15000});
      const all = await p.locator('[data-act="rq-open"]').count(); assert.equal(all, 40, 'premières 40'); assert.match(await p.innerText('#app'), lang === 'fr' ? /300 recettes/ : /300 recipes/); await shot('1-liste');
      await p.click('[data-act="rq-more"]'); assert.equal(await p.locator('[data-act="rq-open"]').count(), 80);
      /* Filtres et recherche */
      await p.click('[data-act="rq-f"][data-f="d"]'); const nd = await p.evaluate(() => rqD.r.filter(x => x[3].includes('d')).length); assert.match(await p.innerText('#app'), new RegExp(String(nd)));
      await p.click('[data-act="rq-f"][data-f=""]'); await p.fill('[data-rqq]', lang === 'fr' ? 'lentilles' : 'lentil'); await p.waitForTimeout(500);
      const names = await p.locator('[data-act="rq-open"] b').allInnerTexts(); assert.ok(names.length >= 5, names.length); assert.equal(await p.evaluate(() => document.activeElement && document.activeElement.dataset.rqq), '1', 'le clavier reste');
      /* Fiche : portions et quantités */
      await p.fill('[data-rqq]', ''); await p.waitForTimeout(400); await p.evaluate(() => rqOpen('muffins-oeufs')); await p.waitForSelector('#rqsheet');
      const q0 = await p.locator('.rqi b').first().innerText(); await p.click('[data-act="rq-srv"][data-d="1"]'); await p.click('[data-act="rq-srv"][data-d="1"]'); await p.click('[data-act="rq-srv"][data-d="1"]'); await p.click('[data-act="rq-srv"][data-d="1"]'); await p.click('[data-act="rq-srv"][data-d="1"]'); await p.click('[data-act="rq-srv"][data-d="1"]');
      const q1 = await p.locator('.rqi b').first().innerText(); assert.notEqual(q0, q1); assert.match(q1, lang === 'fr' ? /16 œufs/ : /16 eggs/, q1); await shot('2-fiche');
      /* Épicerie */
      await p.click('[data-act="rq-shop"]'); const sh = await p.evaluate(() => FD().shop.map(x => x.n + ':' + x.q)); assert.ok(sh.length >= 5 && !sh.some(x => /^(Sel|Salt|Eau|Water|Poivre|Pepper)\b/.test(x)), sh.join('|'));
      /* Ajouter à ma journée : copie dans Mes recettes au bon nombre de portions, puis 1 portion notée */
      await p.click('[data-act="rq-day"]'); await p.waitForSelector('#fdpq', {timeout: 20000}); await p.click('[data-act="fd-ok"]'); await p.waitForTimeout(300);
      const r = await p.evaluate(() => { const r = fdRecs()[0], e = Object.values(FD().log).flat()[0]; return {sid: r.sid, srv: r.srv, it: r.it.length, k: Math.round(fdRecFood(r, 1).per.k), ek: e ? Math.round(fdTot(e).k) : 0, ref: e && e.ref === 'c:' + r.id}; });
      const base = await p.evaluate(() => Math.round(rqD.by.get('muffins-oeufs')[11][0]));
      assert.equal(r.sid, 'b:muffins-oeufs'); assert.equal(r.srv, 12); assert.ok(r.it >= 5); assert.ok(r.ref); assert.ok(Math.abs(r.k - base) <= 2, `${r.k} ${base}`); assert.ok(r.ek > 0);
      /* Garder une deuxième fois = pas de copie en double */
      await p.evaluate(() => { rqOpen('muffins-oeufs'); rqS.srv = 12; }); await p.click('[data-act="rq-keep"]'); await p.waitForTimeout(400); assert.equal(await p.evaluate(() => fdRecs().filter(x => x.sid === 'b:muffins-oeufs').length), 1);
      await p.evaluate(() => closeAll());
      assert.deepEqual(err, []); await c.close(); console.log('OK', w, lang);
    }
    console.log('Recettes de l’appli : liste, filtres, recherche, fiche, portions, épicerie, ajout à la journée : OK');
  } finally { await b.close(); }
})().catch(e => { console.error(e); process.exit(1); });
