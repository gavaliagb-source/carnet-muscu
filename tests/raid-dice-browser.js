const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {APP_VERSION} = require('../runelift-config');

/* Phase 5.1 : raid aux 5 dés. Énergie tirée des séances, assaut de 3 tours dans l'écran du Donjon,
   run du Donjon rendue intacte, dégâts envoyés (seul : sur le téléphone ; guilde : transaction Firestore simulée). */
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
    await page.waitForFunction(() => typeof RogueUI === 'object' && typeof raid11Card === 'function');
    await page.evaluate(() => {
      try { obClose(); } catch (e) {} closeAll();
      const day = 864e5, sets = n => Array.from({length: n}, () => ({w: 60, r: 8, done: true}));
      /* semaine passée : ne compte pas ; cette semaine : 1 séance de 4 séries (1) et 1 de 14 séries (2) */
      S.history.push({id: 'old', routineName: 'A', date: new Date(Date.now() - 9 * day).toISOString(), duration: 60, exercises: [{name: 'Squat', sets: sets(20)}]});
      S.history.push({id: 'a', routineName: 'A', date: new Date(Date.now() - 2 * day).toISOString(), duration: 20, exercises: [{name: 'Squat', sets: sets(4)}]});
      S.history.push({id: 'b', routineName: 'B', date: new Date(Date.now() - 1 * day).toISOString(), duration: 20, exercises: [{name: 'Squat', sets: sets(4)}, {name: 'Leg Press', sets: sets(10)}]});
      prcMemo = null;
      S.rogue = S.rogue || {}; S.rogue.run = {...RogueEngine.newRun({seed: 5, player: RogueUI._sheet()}), marker: 'donjon'}; S.rogue.combat = null;
      save(); S.settings.gTab = 'raid'; setRoot('guild'); render(); go('graid');
    });
    await page.waitForTimeout(800);
    await page.evaluate(() => closeAll());
    await page.waitForSelector('#app .r11');
    const en0 = await page.evaluate(() => r11Energy().stock);
    assert.ok(en0 >= 3 && en0 <= 6, 'énergie de la semaine : ' + en0);
    assert.equal(await page.locator('#app .r11dots i.on').count(), en0);
    assert.match(await page.locator('#app .r11hp').innerText(), /5\s?000/, 'raid seul : 5 000 PV');

    /* Lancer un assaut : 1 énergie, écran de combat du Donjon en mode raid */
    await page.click('#app [data-act="r11-go"]');
    await page.waitForSelector('#rogue .dnjraidhit');
    assert.equal(await page.evaluate(() => r11Energy().stock), en0 - 1, '1 énergie dépensée');
    assert.match(await page.locator('#rogue .dnjtop').innerText(), /Assaut de raid · Tour 1\/3/);
    assert.equal(await page.evaluate(() => S.rogue.raidStash.run.marker), 'donjon', 'la run du Donjon est mise de côté');

    /* 3 tours : on lance la barre puis on finit le tour, jusqu'à la fin de l'assaut */
    for (let k = 0; k < 40 && await page.evaluate(() => !!(S.rogue.combat && S.rogue.combat.raid11)); k++) {
      await page.evaluate(() => { const c = S.rogue.combat; if (!c || !c.raid11) return; if (c.over || c.turn > 3) return; RogueUI._act({type: c.hand && c.hand.length ? 'volley' : 'endTurn'}); });
      await page.waitForTimeout(250);
      await page.evaluate(() => { const c = S.rogue.combat; if (c && c.raid11 && !c.over && c.turn <= 3 && !document.querySelector('#rogue.busy')) RogueUI._act({type: 'endTurn'}); });
      await page.waitForTimeout(250);
    }
    await page.waitForFunction(() => !(S.rogue.combat && S.rogue.combat.raid11), null, {timeout: 15000});
    await page.waitForTimeout(400);
    assert.equal(await page.evaluate(() => S.rogue.run && S.rogue.run.marker), 'donjon', 'la run du Donjon est rendue');
    assert.equal(await page.evaluate(() => !!S.rogue.raidStash), false);
    const solo = await page.evaluate(() => S.r11.solo[wkKey(new Date())]);
    assert.ok(solo && solo.p.me && solo.p.me.a === 1, 'assaut enregistré');
    assert.ok(solo.p.me.d > 0 && solo.hp === solo.mx - solo.p.me.d, 'dégâts retirés des PV : ' + solo.p.me.d);
    assert.equal(await page.evaluate(() => !!S.r11.pend), false, 'rien en attente');
    assert.equal(await page.evaluate(() => raDmg(wkKey(new Date()))), solo.p.me.d, 'raDmg lit le nouveau raid');

    /* Boss vaincu : butin une seule fois */
    const before = await page.evaluate(() => ({core: S.mats.raidCore || 0, soul: S.mats.soulStone || 0, gold: S.gold}));
    await page.evaluate(() => { const wk = wkKey(new Date()), st = S.r11.solo[wk]; st.hp = 0; r11Loot(wk); r11Loot(wk); });
    const after = await page.evaluate(() => ({core: S.mats.raidCore || 0, soul: S.mats.soulStone || 0, gold: S.gold}));
    assert.equal(after.soul, before.soul + 1, '1 Pierre d’âme');
    assert.ok(after.core >= before.core + 1, 'Cœur de raid');
    assert.ok(after.gold > before.gold, 'Or');

    /* Guilde : transaction simulée, un document raid11, mon entrée seulement */
    const doc = await page.evaluate(async () => {
      const store = {};
      const db = (() => {
        const ref = p => ({path: p, collection: n => ({doc: d => ref(p + '/' + n + '/' + d)}), get: async () => ({exists: !!store[p], data: () => store[p]})});
        return {collection: n => ({doc: d => ref(n + '/' + d)}), runTransaction: async fn => fn({get: r => r.get(), set: (r, v) => { store[r.path] = JSON.parse(JSON.stringify(v)); }})};
      })();
      window.firebase = {firestore: Object.assign(() => db, {FieldValue: {serverTimestamp: () => 'TS'}})};
      S.guild = {id: 'G1', me: 'uid1', mem: [{uid: 'uid1'}, {uid: 'uid2'}]};
      window.gldSync = () => {};
      const wk = wkKey(new Date()), ok = await r11Submit(wk, 1234);
      return {ok, d: store['guilds/G1/raid11/' + wk]};
    });
    assert.ok(doc.ok, 'transaction réussie');
    assert.equal(doc.d.v, 11);
    assert.equal(doc.d.mx, 10000, '2 membres = 10 000 PV');
    assert.equal(doc.d.hp, 10000 - 1234);
    assert.deepEqual(Object.keys(doc.d.p), ['uid1']);
    assert.equal(doc.d.p.uid1.a, 1);
    assert.equal(doc.d.p.uid1.t, 'TS', 'heure du serveur');
    assert.equal(doc.d.at, 'TS');
    assert.equal(doc.d.la, 'uid1');

    assert.deepEqual(errors, []);
    console.log('Raid aux 5 dés · énergie, assaut de 3 tours, run du Donjon rendue, dégâts, butin unique, transaction de guilde');
  } finally { await browser.close(); }
}
main().catch(e => { console.error(e); process.exit(1); });
