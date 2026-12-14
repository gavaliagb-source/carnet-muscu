const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {APP_VERSION} = require('../runelift-config');

/* Raid de guilde. Énergie tirée des séances ; depuis 12.102.0 l'expédition se joue dans l'Arène (4 combats du Donjon puis le boss de raid),
   sans toucher à la run du Donjon en cours ; dégâts envoyés par une transaction Firestore simulée. */
const RD_BOSS = (() => { const RD = require('../raid-dice.js'); return RD.ENEMY; })();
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
    await page.waitForFunction(() => typeof RogueUI === 'object' && typeof ArenaUI === 'object' && typeof raid11Card === 'function');
    await page.evaluate(() => {
      try { obClose(); } catch (e) {} closeAll();
      const day = 864e5, sets = n => Array.from({length: n}, () => ({w: 60, r: 8, done: true}));
      /* semaine passée : ne compte pas ; cette semaine : 1 séance de 4 séries (1) et 1 de 14 séries (2) */
      S.history.push({id: 'old', routineName: 'A', date: new Date(Date.now() - 9 * day).toISOString(), duration: 60, exercises: [{name: 'Squat', sets: sets(20)}]});
      S.history.push({id: 'a', routineName: 'A', date: new Date(Date.now() - 2 * day).toISOString(), duration: 20, exercises: [{name: 'Squat', sets: sets(4)}]});
      S.history.push({id: 'b', routineName: 'B', date: new Date(Date.now() - 1 * day).toISOString(), duration: 20, exercises: [{name: 'Squat', sets: sets(4)}, {name: 'Leg Press', sets: sets(10)}]});
      prcMemo = null;
      /* une run du Donjon en cours sur cet appareil : l'expédition ne doit pas y toucher */
      localStorage.setItem('runelift-arena', JSON.stringify({run: {...ArenaEngine.newRun({stats: RogueUI._sheet(), seed: 5}), marker: 'donjon'}, c: null, screen: 'combat'}));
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
    await page.waitForSelector('#arena .ar-top');
    const bossId = RD_BOSS[await page.evaluate(() => raBossIdx(wkKey(new Date()))) % RD_BOSS.length];
    assert.equal(await page.evaluate(() => r11Energy().stock), en0 - 1, '1 énergie dépensée');
    assert.match(await page.locator('#arena .ar-top').innerText(), /Vague 1\/4/);
    assert.deepEqual(await page.evaluate(() => { const s = ArenaUI._state(); return [ArenaUI.raidOn(), RogueUI.raidOn(), s.run.runes.length, s.run.raid.boss, document.querySelectorAll('#arena .ar-lad i').length, ArenaUI.raidKept() === S.r11.ex.wk + '|' + S.r11.ex.n]; }), [true, true, 1, bossId, 5, true]);
    /* fermée en route : l'expédition attend, la carte du raid propose de la reprendre */
    await page.evaluate(() => { ArenaUI.close(); RC = {}; render(); });
    assert.deepEqual(await page.evaluate(() => [!!S.r11.ex, !!(S.r11.pend && S.r11.pend.live), /Reprendre l’expédition/.test(document.querySelector('#app [data-act="r11-go"]').textContent)]), [true, true, true]);
    await page.click('#app [data-act="r11-go"]'); await page.waitForSelector('#arena .ar-top');
    /* les 4 combats gagnés (par les règles), puis le boss joué à l'écran */
    await page.evaluate(() => { const A = ArenaEngine; let run = ArenaUI._state().run; for (let k = 0; k < 4; k++) { const c = A.startFight(run); c.over = 'win'; run = A.finish(run, c); run = run.pending.type === 'rune' ? A.takeRune(run, 0) : A.forge(run, -1); } ArenaUI._set(run); });
    assert.match(await page.locator('#arena .ar-top').innerText(), /Boss de raid · Tour 1\/5/);
    assert.deepEqual(await page.evaluate(() => { const f = document.querySelector('#arena .ar-foe'); return [document.querySelectorAll('#arena .ar-foe').length, /boss\/rc\d\.webp/.test(f.querySelector('img').getAttribute('src')), /Dégâts : 0/.test(f.textContent)]; }), [1, true, true]);
    for (let k = 0; k < 40 && await page.evaluate(() => ArenaUI._state().screen === 'combat'); k++) {
      await page.evaluate(async () => { const A = ArenaEngine, wait = ms => new Promise(r => setTimeout(r, ms)); if (document.querySelector('#arena.busy')) return; const s = ArenaUI._state(), c = s.c; if (!c || c.over) return;
        if (c.phase === 'roll') { document.querySelector('#arena [data-ar="done"]').click(); return; }
        const k = c.dice.findIndex((d, n) => A.targets(c, n).length); if (k < 0) { const b = document.querySelector('#arena [data-ar="end"]'); b.click(); await wait(60); const b2 = document.querySelector('#arena [data-ar="end"]'); if (b2 && /Confirm/.test(b2.textContent)) b2.click(); return; }
        if (ArenaUI._state().sel !== k) document.querySelectorAll('#arena .ar-die')[k].click(); await wait(40); const t = document.querySelector('#arena .can'); if (t) t.click(); });
      await page.waitForTimeout(350);
    }
    await page.waitForFunction(() => ArenaUI._state().screen === 'end', null, {timeout: 15000});
    await page.waitForFunction(() => !S.r11.pend, null, {timeout: 10000});
    const fin = await page.evaluate(() => { const r = ArenaUI._state().run; return {over: r.over, dmg: r.raidDmg, sent: r.raidSent, txt: document.querySelector('#arena .ar-end').textContent, kept: ArenaUI.raidKept(), don: JSON.parse(localStorage.getItem('runelift-arena')).run.marker, meta: (S.arena && S.arena.runs) || 0}; });
    assert.deepEqual([fin.over, fin.sent, fin.kept, fin.don, fin.meta], ['raid', 1, '', 'donjon', 0], 'expédition finie, run du Donjon intacte, pas comptée comme une run');
    assert.ok(fin.dmg > 0 && fin.txt.includes(String(fin.dmg)), 'dégâts affichés : ' + fin.dmg);
    await page.click('#arena [data-ar="close"]');
    assert.equal(await page.evaluate(() => !!S.r11.ex), false, 'expédition finie');
    const g1 = await page.evaluate(() => window.raidStore['guilds/G1/raid11/' + wkKey(new Date())]);
    assert.ok(g1 && g1.p.uid1 && g1.p.uid1.a === 1, 'expédition enregistrée');
    assert.ok(g1.p.uid1.d === fin.dmg && g1.hp === g1.mx - g1.p.uid1.d, 'dégâts retirés des PV : ' + g1.p.uid1.d);
    /* une expédition perdue sur un autre appareil : close sans dégâts à la prochaine ouverture du raid */
    const lost = await page.evaluate(async () => { const wk = wkKey(new Date()); S.r11.ex = {wk, n: 7, t: Date.now() - 60000}; S.r11.pend = {wk, dmg: 0, t: Date.now(), live: 1}; r11Resume(); await new Promise(r => setTimeout(r, 200)); return [!!S.r11.ex, !!S.r11.pend, window.raidStore['guilds/G1/raid11/' + wk].p.uid1.a]; });
    assert.deepEqual(lost, [false, false, 2]);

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
    /* l'expédition suivante part brisée, avec les relais connus de l'Arène (Poison, Marque ; l'ancien Saignement est ignoré) */
    const c2 = await page.evaluate(() => { let got = null; const orig = ArenaUI.raidOpen; ArenaUI.raidOpen = o => { got = o; }; S.r11.ex = {wk: wkKey(new Date()), n: 9, t: Date.now()}; r11Next(); ArenaUI.raidOpen = orig; delete S.r11.ex;
      const run = ArenaEngine.newRun({stats: RogueUI._sheet(), seed: got.seed, raid: got, deck: got.deck}); return {brk: got.broken, rl: got.relays.slice().sort(), run: run.raid}; });
    assert.deepEqual([c2.brk, c2.rl, c2.run.broken, c2.run.relays], [true, ['ble', 'poi'], true, ['poi']]);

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
    console.log('Raid · énergie, expédition dans l’Arène (deck, 4 combats, boss), run du Donjon intacte, dégâts, butin unique, transaction de guilde, Posture brisée, relais, consommables retirés');
  } finally { await browser.close(); }
}
main().catch(e => { console.error(e); process.exit(1); });
