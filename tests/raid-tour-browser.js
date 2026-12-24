const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {APP_VERSION} = require('../runelift-config');

/* Tour complet du raid dans le Puits (23 déc.) : deux combats, boutique, boss, fin, mort, reprise ; la run du Donjon, la progression du Puits (S.rf), l Or et les Clés ne bougent jamais. */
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
    /* 24 déc. : écran de départ clair : 5 étapes, 4 emplacements, chaque Rune avec son image et son effet */
    assert.equal(await page.locator('.modal .xpst li').count(), 5, '5 étapes');
    assert.equal(await page.locator('.modal .xpsl').count(), 4, '4 emplacements');
    assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('.modal .xpc')].map(c => [!!c.querySelector('img'), c.querySelector('small').textContent.length > 3])), [[true, true], [true, true]], 'image et effet');
    await page.click('.modal [data-act="r11-auto"]');
    assert.equal(await page.evaluate(() => S.r11.deck.length), 2, '« Choisir pour moi » prend ce que l’album contient');
    await page.evaluate(() => { S.rf.al.push('mais', 'poing', 'fruitor', 'cime'); r11DeckOpen(); }); await page.click('.modal [data-act="r11-auto"]');
    assert.equal(await page.evaluate(() => S.r11.deck.length), 4);
    await page.locator('.modal .xpc.off').first().click();
    assert.equal(await page.evaluate(() => S.r11.deck.length), 4, 'jamais plus de 4');
    assert.deepEqual(await page.evaluate(() => [XP_TOP.filter(k => !RF.RUNES[k] || RF.RUNES[k].r === 'l'), new Set(XP_TOP).size === XP_TOP.length]), [[], true], 'Runes conseillées : elles existent, pas de légendaire');
    await page.evaluate(() => { S.rf.al = ['fureur', 'braise']; S.r11.deck = []; r11DeckOpen(); });
    await page.locator('.modal [data-act="r11-rune"]').first().click();
    assert.equal(await page.evaluate(() => S.r11.deck.length), 1, '1 Rune dans le deck');
    await page.click('.modal [data-act="r11-start"]');
    await page.waitForSelector('#rf .rf-top');
    assert.equal(await page.evaluate(() => r11Energy().stock), en0 - 1, '1 énergie dépensée');
    const snap = () => page.evaluate(() => ({dj: localStorage.getItem('runelift-rf'), rf: JSON.stringify(S.rf), gold: S.gold, keys: JSON.stringify((S.rogue || {}).keys), inv: JSON.stringify(S.inv)}));
    const before = await snap();
    const popx = () => page.evaluate(() => { const p = document.querySelector('#rf [data-rf="popx"]'); if (p) p.click(); });
    const st = () => page.evaluate(() => { const s = RFUI._state(); return {screen: s.screen, busy: s.busy, kind: s.run && s.run.kind, over: s.run && s.run.over}; });
    /* gagne le combat en cours en vrai (une carte jouée contre un ennemi à 1 PV), puis encaisse */
    async function winFight() {
      await page.waitForFunction(() => RFUI._state().screen === 'fight' && !RFUI._state().busy); await popx(); await page.waitForTimeout(200);
      await page.evaluate(() => { RFUI._state().run.fight.foe.hp = 1; });
      const cid = await page.evaluate(() => { const h = RFUI._state().run.fight.hand[0]; return typeof h === 'object' ? h.id : h; });
      await page.locator(`#rf [data-cid="${cid}"]`).first().click(); await page.waitForTimeout(150);
      await page.locator('#rf [data-rf="play"]').click();
    }
    async function cashOut() {
      await page.waitForFunction(() => RFUI._state().screen === 'win'); await page.waitForFunction(() => { const b = document.querySelector('#rf-cash'); return b && !b.disabled; }, null, {timeout: 6000});
      await page.click('#rf-cash'); await page.waitForFunction(() => RFUI._state().screen === 'shop', null, {timeout: 6000});
    }
    async function leaveShop() { await popx(); await page.locator('#rf [data-rf="go"]').click(); await page.waitForFunction(() => ['select', 'pack'].includes(RFUI._state().screen)); }
    async function fight() { await popx(); await page.locator('#rf [data-rf="fight"]').click(); }

    /* A. Expédition complète : combat 1, boutique, combat 2, boutique, boss de raid */
    await page.waitForFunction(() => ['select', 'pack'].includes(RFUI._state().screen)); await popx();
    const step = () => page.evaluate(() => { const L = [...document.querySelectorAll('#rf .rf-rst span')]; return [L.filter(x => x.className === 'dn').length, L.findIndex(x => x.className === 'on')]; });
    assert.deepEqual(await step(), [0, 0], 'bandeau : combat 1');
    await fight(); await winFight(); await cashOut(); assert.deepEqual(await step(), [1, 1], 'bandeau : 1re boutique'); await leaveShop();
    assert.deepEqual(await step(), [2, 2], 'bandeau : combat 2');
    await fight(); await winFight(); await cashOut(); assert.deepEqual(await step(), [3, 3], 'bandeau : 2e boutique');
    assert.match(await page.locator('#rf').textContent(), new RegExp(await page.evaluate(() => RF.SUITS[RF.weakOf(RFUI._state().run.raid.el)].n[0])), 'la boutique annonce la vraie faiblesse du boss');
    await leaveShop(); assert.deepEqual(await step(), [4, 4], 'bandeau : boss');
    assert.equal((await st()).kind, 2, 'le 3e combat est le boss de raid');
    await fight(); await page.waitForFunction(() => RFUI._state().screen === 'fight' && !RFUI._state().busy); await popx();
    assert.equal(await page.evaluate(() => RFUI._state().run.fight.foe.id), 'raid');
    /* frappe le boss pour de vrai, puis plus de Frappes : l'expédition se termine et les dégâts partent à la guilde */
    await page.evaluate(() => { const f = RFUI._state().run.fight; f.foe.hp = f.foe.max - 4000; RF.retreat(RFUI._state().run, f); RFUI._settle(); });
    await page.waitForFunction(() => RFUI._state().screen === 'end', null, {timeout: 6000});
    assert.match(await page.locator('#rf').textContent(), /Pour ta guilde/); assert.deepEqual(await step(), [5, -1], 'bandeau : fini');
    assert.match(await page.locator('#rf').textContent(), /% de la vie du boss/);
    await page.locator('#rf [data-rf="raidx"]').click();
    await page.waitForFunction(() => !document.querySelector('#rf .rf-top'));
    const g = await page.evaluate(() => window.raidStore['guilds/G1/raid11/' + wkKey(new Date())]);
    assert.ok(g && Object.values(g.dmg || g.d || {}).length !== 0 || JSON.stringify(g).includes('uid1'), 'dégâts envoyés à la guilde : ' + JSON.stringify(g).slice(0, 200));
    assert.equal(await page.evaluate(() => localStorage.getItem('runelift-rf-raid')), null, 'expédition finie : plus rien de gardé');
    let after = await snap();
    assert.equal(after.dj, before.dj, 'run du Donjon intacte');
    assert.equal(after.rf, before.rf, 'progression du Puits (record, album, niveaux, défis) intacte');
    assert.deepEqual([after.keys, after.inv], [before.keys, before.inv], 'Clés et coffre intacts (le raid ne prend pas de Clé)');
    assert.ok(after.gold >= before.gold, 'l Or ne peut que monter (récompense du raid, jamais une run du Donjon payée)');

    /* B. 2e expédition : mort au premier combat */
    await page.evaluate(() => { closeAll(); render(); });
    await page.click('#app [data-act="r11-go"]'); await page.waitForSelector('.modal [data-act="r11-start"]'); await page.click('.modal [data-act="r11-start"]');
    await page.waitForSelector('#rf .rf-top'); await page.waitForFunction(() => ['select', 'pack'].includes(RFUI._state().screen)); await popx();
    await fight(); await page.waitForFunction(() => RFUI._state().screen === 'fight' && !RFUI._state().busy); await popx();
    await page.evaluate(() => { const r = RFUI._state().run; r.hp = 1; const f = r.fight; f.hands = 1; f.foe.hp = f.foe.max * 50; });
    const cid = await page.evaluate(() => { const h = RFUI._state().run.fight.hand[0]; return typeof h === 'object' ? h.id : h; });
    await page.locator(`#rf [data-cid="${cid}"]`).first().click(); await page.waitForTimeout(150); await page.locator('#rf [data-rf="play"]').click();
    await page.waitForFunction(() => ['end', 'fail'].includes(RFUI._state().screen), null, {timeout: 8000});
    const sc = (await st()).screen;
    if (sc === 'fail') { await page.locator('#rf [data-rf="toshop"]').click(); await page.waitForFunction(() => RFUI._state().screen === 'shop'); }
    else { await page.locator('#rf [data-rf="raidx"]').click(); }
    await page.evaluate(() => RFUI.close());
    after = await snap();
    assert.equal(after.dj, before.dj, 'run du Donjon intacte après une mort ou une fuite en raid');
    assert.equal(after.rf, before.rf, 'progression du Puits intacte après une mort ou une fuite en raid');

    /* C. Le Donjon s'ouvre ensuite sur SA run */
    await page.evaluate(() => { localStorage.removeItem('runelift-rf-raid'); RogueUI.open(); });
    await page.waitForSelector('#rf [data-rf="resume"]'); await popx();
    await page.locator('#rf [data-rf="resume"]').click(); await page.waitForTimeout(300);
    assert.equal(await page.evaluate(() => (RFUI._state().run || {}).marker), 'donjon', 'le Donjon reprend sa propre run');
    await page.evaluate(() => RFUI.close());
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('runelift-rf')).marker), 'donjon');

    assert.deepEqual(errors, []);
    console.log('Raid · tour complet dans le Puits (combats, boutique, boss, mort ou fuite, reprise du Donjon) sans toucher au Donjon');
  } finally { await browser.close(); }
}
main().catch(e => { console.error(e); process.exit(1); });
