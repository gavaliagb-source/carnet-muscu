const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {APP_VERSION} = require('../runelift-config');

/* Stockage solide (24 déc. 2026) : le carnet complet va aussi dans IndexedDB ; mémoire du navigateur pleine = version
   allégée dans localStorage + carnet complet relu dans IndexedDB à l'ouverture. Aucune séance ni repas perdu. */
async function main() {
  const browser = await chromium.launch({headless: true});
  try {
    const ctx = await browser.newContext({viewport: {width: 380, height: 800}, locale: 'fr-CA', serviceWorkers: 'block'});
    const page = await ctx.newPage(); const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.route(/^https:\/\//, r => r.abort());
    await ctx.addInitScript(v => {
      if (!localStorage.getItem('carnet-muscu-v1') && !localStorage.getItem('st-test-init')) { localStorage.setItem('st-test-init', '1'); localStorage.setItem('carnet-muscu-v1', JSON.stringify({settings: {onboarded: true, game: false, lang: 'fr', seenVer: v, newsDay: '2026-12-07', obAsk: true, tour: {main: 1, wo: 1}}})); }
      /* mémoire pleine simulée : le carnet ne tient plus au-delà de 150 000 caractères */
      const set = Storage.prototype.setItem; window.__persist = 0;
      Storage.prototype.setItem = function (k, val) { if (localStorage.getItem('st-plein') && k === 'carnet-muscu-v1' && String(val).length > 150000) { const e = new Error('QuotaExceededError'); e.name = 'QuotaExceededError'; throw e; } return set.call(this, k, val); };
      try { const p = navigator.storage.persist.bind(navigator.storage); navigator.storage.persist = () => { window.__persist++; return p(); }; navigator.storage.persisted = () => Promise.resolve(false); } catch (e) {}
    }, APP_VERSION);
    const url = process.argv[2] || 'http://localhost:8770/';
    await page.goto(url); await page.waitForFunction(() => typeof carSave === 'function' && carReady);
    /* 1. Carnet normal : localStorage complet, copie IndexedDB */
    assert.ok(await page.evaluate(() => window.__persist) >= 1, 'stockage permanent demandé au téléphone');
    await page.evaluate(() => { obClose(); closeAll();
      const H = []; for (let i = 0; i < 700; i++) H.push({id: 'h' + i, routineName: 'Push A', date: new Date(Date.now() - (700 - i) * 864e5).toISOString(), duration: 60, exercises: [{name: 'Bench Press (Barbell)', sets: [1, 2, 3, 4].map(() => ({w: '135', r: '8', done: true}))}]});
      S.history = H; S.food = S.food || {}; S.food.log = {}; for (let d = 0; d < 400; d++) S.food.log[dkey(new Date(Date.now() - d * 864e5))] = [{id: 'f' + d, m: 1, n: 'Gruau', per: {k: 380, p: 13, c: 67, f: 7}, q: 1, ul: '40 g', ug: 40}];
      saveLocal(true); });
    await page.waitForTimeout(5600);
    let st = await page.evaluate(() => carGet().then(r => ({ls: JSON.parse(localStorage.getItem(KEY)).history.length, lite: localStorage.getItem(KEY_LITE), idb: r ? JSON.parse(r.j).history.length : 0})));
    assert.deepEqual(st, {ls: 700, lite: null, idb: 700}, 'carnet normal : complet partout ' + JSON.stringify(st));
    /* 2. Mémoire pleine : IndexedDB complet, localStorage allégé */
    await page.evaluate(() => { localStorage.setItem('st-plein', '1'); S.history.push({id: 'neuve', routineName: 'Push A', date: new Date().toISOString(), duration: 50, exercises: [{name: 'Bench Press (Barbell)', sets: [{w: '140', r: '8', done: true}]}]}); saveLocal(true); });
    await page.waitForFunction(() => !!localStorage.getItem(KEY_LITE), null, {timeout: 5000});
    st = await page.evaluate(() => carGet().then(r => ({ls: JSON.parse(localStorage.getItem(KEY)).history.length, idb: JSON.parse(r.j).history.length, food: Object.keys(JSON.parse(localStorage.getItem(KEY)).food.log).length})));
    assert.equal(st.idb, 701, 'IndexedDB garde les 701 séances');
    assert.ok(st.ls < 200 && st.ls > 100, 'localStorage : les 120 derniers jours seulement (' + st.ls + ')');
    assert.ok(st.food <= 61, 'localStorage : 60 jours de repas (' + st.food + ')');
    /* 3. Réouverture : l'appli relit le carnet complet, sans jamais l'écraser par l'allégé */
    await page.reload(); await page.waitForFunction(() => typeof carReady !== 'undefined' && carReady);
    await page.waitForTimeout(300);
    st = await page.evaluate(() => carGet().then(r => ({mem: S.history.length, last: S.history[S.history.length - 1].id, food: Object.keys(S.food.log).length, idb: JSON.parse(r.j).history.length})));
    assert.deepEqual(st, {mem: 701, last: 'neuve', food: 400, idb: 701}, 'carnet complet revenu à l ouverture ' + JSON.stringify(st));
    /* 4. Une séance de plus après la réouverture reste partout */
    await page.evaluate(() => { S.history.push({id: 'apres', routineName: 'Push A', date: new Date().toISOString(), duration: 40, exercises: []}); saveLocal(true); });
    await page.waitForTimeout(400);
    st = await page.evaluate(() => carGet().then(r => JSON.parse(r.j).history.length));
    assert.equal(st, 702, 'nouvelle séance gardée dans IndexedDB');
    /* 5. La mémoire se libère : retour au carnet complet dans localStorage */
    await page.evaluate(() => { localStorage.removeItem('st-plein'); saveLocal(true); });
    st = await page.evaluate(() => ({ls: JSON.parse(localStorage.getItem(KEY)).history.length, lite: localStorage.getItem(KEY_LITE)}));
    assert.deepEqual(st, {ls: 702, lite: null}, 'retour au carnet complet dans localStorage');
    /* 6. Tout effacer : la copie IndexedDB part aussi */
    st = await page.evaluate(() => carClear().then(() => carGet()).then(r => r));
    assert.equal(st, null, 'copie IndexedDB effacée');
    assert.deepEqual(errors, []);
    console.log('OK stockage solide : copie IndexedDB, mémoire pleine, réouverture, rien de perdu');
  } finally { await browser.close(); }
}
main().catch(e => { console.error(e); process.exit(1); });
