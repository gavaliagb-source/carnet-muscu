const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {APP_VERSION} = require('../runelift-config');

/* Puits, écran de victoire d'une expédition de raid (23 déc.) : si l'écran est redessiné pendant ou après le décompte du butin
   (image qui manque, reprise), le bouton Encaisser restait désactivé pour toujours et la run était bloquée. */
async function main() {
  const browser = await chromium.launch({headless: true});
  try {
    const page = await browser.newPage({viewport: {width: 390, height: 844}, timezoneId: 'America/Toronto', locale: 'fr-CA', serviceWorkers: 'block'});
    page.setDefaultTimeout(8000);
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.route(/^https:\/\//, route => route.abort());
    await page.clock.setFixedTime(new Date('2026-12-09T18:00:00Z'));
    await page.addInitScript(version => {
      if (localStorage.getItem('carnet-muscu-v1')) return;
      localStorage.setItem('carnet-muscu-v1', JSON.stringify({settings: {onboarded: true, game: true, lang: 'fr', seenVer: version, obAsk: true, tour: {main: 1, wo: 1, guild: 1}, name: 'Test'}}));
    }, APP_VERSION);
    await page.goto(process.argv[2] || 'http://localhost:8770/');
    await page.waitForFunction(() => typeof RogueUI === 'object' && typeof RFUI === 'object' && typeof raid11Card === 'function');
    await page.evaluate(() => {
      try { obClose(); } catch (e) {} closeAll();
      const day = 864e5, sets = n => Array.from({length: n}, () => ({w: 60, r: 8, done: true}));
      /* semaine passée : ne compte pas ; cette semaine : 1 séance de 4 séries (1) et 1 de 14 séries (2) */
      S.history.push({id: 'old', routineName: 'A', date: new Date(Date.now() - 9 * day).toISOString(), duration: 60, exercises: [{name: 'Squat', sets: sets(20)}]});
      S.history.push({id: 'a', routineName: 'A', date: new Date(Date.now() - 2 * day).toISOString(), duration: 20, exercises: [{name: 'Squat', sets: sets(4)}]});
      S.history.push({id: 'b', routineName: 'B', date: new Date(Date.now() - 1 * day).toISOString(), duration: 20, exercises: [{name: 'Squat', sets: sets(4)}, {name: 'Leg Press', sets: sets(10)}]});
      prcMemo = null;
      /* une run du Donjon en cours sur cet appareil : l'expédition ne doit pas y toucher */
      localStorage.setItem('runelift-rf', JSON.stringify({...RF.newRun({seed: 5}), marker: 'donjon'}));
      S.rf = {tut: 1, dg: 1, a2: 1, arm: 0, al: ['fureur', 'braise']};
      /* 12.55.0 : le raid se joue en guilde ; Firestore simulé */
      const store = window.raidStore = {};
      const ref = p => ({path: p, collection: n => ({doc: d => ref(p + '/' + n + '/' + d)}), get: async () => ({exists: !!store[p], data: () => store[p]}), onSnapshot: () => () => {}});
      const db = {collection: n => ({doc: d => ref(n + '/' + d)}), runTransaction: async fn => fn({get: r => r.get(), set: (r, v) => { store[r.path] = JSON.parse(JSON.stringify(v)); }})};
      window.firebase = {firestore: Object.assign(() => db, {FieldValue: {serverTimestamp: () => Date.now()}})};
      window.gldSync = () => {}; window.r11Load = () => {};
      S.guild = {id: 'G1', me: 'uid1', mem: [{uid: 'uid1'}, {uid: 'uid2'}]};
      save(); S.settings.gTab = 'raid'; setRoot('guild'); render(); go('graid');
    });
    await page.waitForTimeout(800);
    await page.evaluate(() => closeAll());
    await page.waitForSelector('#app .r11');
    const en0 = await page.evaluate(() => r11Energy().stock);
    assert.ok(en0 >= 3 && en0 <= 6, 'énergie de la semaine : ' + en0);
    assert.equal(await page.locator('#app .r11dots i.on').count(), en0);
    assert.match(await page.locator('#app .r11hp').innerText(), /10\s?000/, 'guilde de 2 : 10 000 PV');

    /* Expédition : deck de Runes, puis 4 combats et le boss */
    await page.click('#app [data-act="r11-go"]');
    await page.waitForSelector('.modal .r11dk');
    await page.locator('.modal [data-act="r11-rune"]').first().click();
    assert.equal(await page.evaluate(() => S.r11.deck.length), 1, '1 Rune dans le deck');
    await page.click('.modal [data-act="r11-start"]');
    await page.waitForSelector('#rf .rf-top');
    assert.equal(await page.evaluate(() => r11Energy().stock), en0 - 1, '1 énergie dépensée');
    await page.evaluate(() => { const r = RFUI._state().run; r.kind = 0; RF.startFight(r); r.fight.foe.hp = 1; RFUI._set(r, 'fight'); });
    await page.waitForSelector('#rf #rf-foe'); await page.waitForTimeout(500); await page.evaluate(() => { const p = document.querySelector('#rf [data-rf="popx"]'); if (p) p.click(); }); await page.waitForTimeout(400);
    const cid = await page.evaluate(() => { const h = RFUI._state().run.fight.hand[0]; return typeof h === "object" ? h.id : h; });
    await page.locator(`#rf [data-cid="${cid}"]`).first().click(); await page.waitForTimeout(300);
    await page.locator('#rf [data-rf="play"]').click();
    /* écran redessiné pendant le décompte (comme une image qui manque), puis après : Encaisser doit finir actif, les lignes visibles */
    await page.waitForFunction(() => RFUI._state().screen === 'win');
    await page.waitForTimeout(450); await page.evaluate(() => RFUI._draw());
    await page.waitForTimeout(1800);
    const st1 = await page.evaluate(() => [document.querySelector('#rf-cash').disabled, [...document.querySelectorAll('#rf-tally .rf-tr')].every(r => r.classList.contains('rf-in'))]);
    assert.deepEqual(st1, [false, true], 'redessiné pendant le décompte : ' + JSON.stringify(st1));
    await page.evaluate(() => RFUI._draw()); await page.waitForTimeout(100);
    const st2 = await page.evaluate(() => [document.querySelector('#rf-cash').disabled, [...document.querySelectorAll('#rf-tally .rf-tr')].every(r => r.classList.contains('rf-in'))]);
    assert.deepEqual(st2, [false, true], 'redessiné après le décompte : ' + JSON.stringify(st2));
    await page.click('#rf-cash');
    await page.waitForFunction(() => RFUI._state().screen === 'shop', null, {timeout: 5000});
    assert.deepEqual(errors, []);
    console.log('OK Puits : Encaisser jamais bloqué après une victoire (raid)');

  } finally { await browser.close(); }
}
main().catch(e => { console.error(e); process.exit(1); });
