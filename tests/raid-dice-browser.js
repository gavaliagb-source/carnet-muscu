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

    /* Expédition : deck de Runes, puis 4 vagues et le boss */
    await page.click('#app [data-act="r11-go"]');
    await page.waitForSelector('.modal .r11dk');
    await page.locator('.modal [data-act="r11-rune"]').first().click();
    assert.equal(await page.evaluate(() => S.r11.deck.length), 1, '1 Rune dans le deck');
    await page.click('.modal [data-act="r11-start"]');
    await page.waitForSelector('#rogue .dnjtop');
    assert.equal(await page.evaluate(() => r11Energy().stock), en0 - 1, '1 énergie dépensée');
    assert.match(await page.locator('#rogue .dnjtop').innerText(), /Expédition · Vague 1\/4/);
    assert.equal(await page.evaluate(() => S.rogue.raidStash.run.marker), 'donjon', 'la run du Donjon est mise de côté');
    for (let w = 1; w <= 4; w++) {
      /* vague gagnée vite : l'ennemi n'a plus qu'1 PV */
      for (let k = 0; k < 30 && await page.evaluate(w => { const c = S.rogue.combat; return !!(c && c.raid11 && c.raid11.wave === w); }, w); k++) {
        await page.evaluate(() => { const c = S.rogue.combat; if (!c || !c.raid11 || c.over) return; c.enemy.hp = 1; c.enemy.guard = 0; RogueUI._act({type: c.hand && c.hand.length ? 'volley' : 'endTurn'}); });
        await page.waitForTimeout(300);
      }
      await page.waitForSelector('.modal .r11rw', {timeout: 15000});
      await page.click('.modal [data-act="r11-pick"][data-k="heal"]');
      await page.waitForTimeout(500);
    }
    await page.waitForFunction(() => S.rogue.combat && S.rogue.combat.raid11 && S.rogue.combat.raid11.boss, null, {timeout: 10000});
    assert.match(await page.locator('#rogue .dnjtop').innerText(), /Boss de raid · Tour 1\/3/);
    for (let k = 0; k < 40 && await page.evaluate(() => !!(S.rogue.combat && S.rogue.combat.raid11)); k++) {
      await page.evaluate(() => { const c = S.rogue.combat; if (!c || !c.raid11) return; if (c.over || c.turn > 3) return; c.enemy.guard = 0; /* 12.78.0 : la Garde du boss ne doit pas décider du test (mains tirées au hasard) */ RogueUI._act({type: c.hand && c.hand.length ? 'volley' : 'endTurn'}); });
      await page.waitForTimeout(250);
      await page.evaluate(() => { const c = S.rogue.combat; if (c && c.raid11 && !c.over && c.turn <= 3 && !document.querySelector('#rogue.busy')) RogueUI._act({type: 'endTurn'}); });
      await page.waitForTimeout(250);
    }
    await page.waitForFunction(() => !(S.rogue.combat && S.rogue.combat.raid11), null, {timeout: 15000});
    await page.waitForFunction(() => !S.r11.pend, null, {timeout: 10000});
    assert.equal(await page.evaluate(() => S.rogue.run && S.rogue.run.marker), 'donjon', 'la run du Donjon est rendue');
    assert.equal(await page.evaluate(() => !!S.rogue.raidStash), false);
    assert.equal(await page.evaluate(() => !!S.r11.ex), false, 'expédition finie');
    const g1 = await page.evaluate(() => window.raidStore['guilds/G1/raid11/' + wkKey(new Date())]);
    assert.ok(g1 && g1.p.uid1 && g1.p.uid1.a === 1, 'expédition enregistrée');
    assert.ok(g1.p.uid1.d > 0 && g1.hp === g1.mx - g1.p.uid1.d, 'dégâts retirés des PV : ' + g1.p.uid1.d);

    /* Boss vaincu : butin une seule fois */
    const before = await page.evaluate(() => ({core: S.mats.raidCore || 0, soul: S.mats.soulStone || 0, gold: S.gold}));
    await page.evaluate(() => { const wk = wkKey(new Date()), st = r11State(wk); st.hp = 0; r11Loot(wk); r11Loot(wk); });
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

    /* 5.2 : Posture brisée et relais dans la transaction (heure du serveur) */
    const doc2 = await page.evaluate(async () => {
      const wk = wkKey(new Date()), store = {}, path = 'guilds/G1/raid11/' + wk, now = Date.now();
      store[path] = {v: 11, wk, b: 0, hp: 9000, mx: 10000, la: 'uid2', at: now - 60000, po: 90, rl: {poi: {u: 'uid2', t: now - 1000}}, p: {uid2: {n: 'B', d: 1000, a: 1, t: now - 60000}}};
      const ref = p => ({path: p, get: async () => ({exists: !!store[p], data: () => store[p]})});
      const db = {collection: a => ({doc: b => ({collection: c => ({doc: d => ref(a + '/' + b + '/' + c + '/' + d)})})}), runTransaction: async fn => fn({get: r => r.get(), set: (r, v) => { store[r.path] = JSON.parse(JSON.stringify(v)); }})};
      window.firebase = {firestore: Object.assign(() => db, {FieldValue: {serverTimestamp: () => 'TS'}})};
      S.guild = {id: 'G1', me: 'uid1', mem: [{uid: 'uid1'}, {uid: 'uid2'}]};
      const ok = await r11Submit(wk, 900, {gain: 20, left: ['ble']});
      const st = r11State(wk);
      return {ok, d: store[path], broken: RaidDice.broken(st), relays: RaidDice.relays(st)};
    });
    assert.ok(doc2.ok);
    assert.equal(doc2.d.po, 0, 'Posture remise à 0');
    assert.equal(doc2.d.bt, 'TS', 'rupture à l’heure du serveur');
    assert.equal(doc2.d.rl.ble.u, 'uid1');
    assert.equal(doc2.d.rl.ble.t, 'TS');
    assert.equal(doc2.d.rl.poi.u, 'uid2', 'relais d’un autre recopié tel quel');
    assert.ok(doc2.broken, 'boss brisé');
    assert.deepEqual(doc2.relays.sort(), ['ble', 'poi']);
    await page.evaluate(() => { closeAll(); render(); });
    await page.waitForSelector('#app .r11po.brk');
    assert.match(await page.locator('#app .r11po').innerText(), /brisé/);
    assert.equal(await page.locator('#app .r11rl').count(), 2, '2 relais affichés');
    /* l'assaut suivant part brisé, avec les relais */
    const c2 = await page.evaluate(() => { const st = r11State(wkKey(new Date())); const {combat} = RaidDice.start(RogueEngine, RogueUI._sheet(), {week: st.wk, uid: 'uid1', n: 9, boss: st.b, relays: RaidDice.relays(st), broken: RaidDice.broken(st)}); return {brk: combat.raid11.broken, poi: combat.enemy.poison, ble: combat.enemy.bleed}; });
    assert.ok(c2.brk && c2.poi > 0 && c2.ble > 0);

    /* 5.2 : consommables de l'ancien raid remboursés, retirés du sac et du marchand */
    const tac = await page.evaluate(() => { S.inv.oil = 2; S.inv.horn = 1; const g0 = S.gold; S.r11.tac = 0; raidTacRefund(); raidTacRefund();
      return {gold: S.gold - g0, oil: S.inv.oil, shop: shopWeek().items.some(x => RaidFamiliars.hasItem(x.id)), bag: invRows().includes('Cor de')}; });
    assert.equal(tac.gold, 2 * 50 + 60, 'remboursés une fois');
    assert.equal(tac.oil, 0);
    assert.equal(tac.shop, false, 'plus au marchand');
    assert.equal(tac.bag, false, 'plus dans le sac');

    /* 12.37.1 : une séance de cardio de 25 min (1 série) donne 1 énergie */
    const cardio = await page.evaluate(() => { const g0 = r11Gains(wkKey(new Date())).length;
      S.history.push({id: 'cv', routineName: 'Cardio', date: new Date(Date.now() - 3600e3).toISOString(), duration: 25, exercises: [{name: 'Course', cardio: true, sets: [{done: true}]}]}); prcMemo = null;
      const L = r11Gains(wkKey(new Date())); return {n: L.length - g0, e: L.find(x => x.e && Math.abs(x.t - (Date.now() - 3600e3)) < 1000)?.e}; });
    assert.equal(cardio.n, 1);
    assert.equal(cardio.e, 1);
    assert.deepEqual(errors, []);
    console.log('Raid · énergie, expédition (deck, 4 vagues, boss), run du Donjon rendue, dégâts, butin unique, transaction de guilde, Posture brisée, relais, consommables retirés');
  } finally { await browser.close(); }
}
main().catch(e => { console.error(e); process.exit(1); });
