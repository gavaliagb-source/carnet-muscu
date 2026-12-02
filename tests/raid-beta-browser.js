const assert = require('node:assert/strict');
const {chromium} = require('playwright');

const url = process.argv[2] || 'http://localhost:8770/';
const shared = new Map();
const pages = new Set();

async function setup(browser, uid, lang = 'fr') {
  const page = await browser.newPage({viewport: {width: 390, height: 844}, timezoneId: 'America/Toronto'});
  if (uid) pages.add(page);
  page.on('close', () => pages.delete(page));
  await page.clock.setFixedTime(new Date('2026-12-07T18:00:00Z'));
  await page.route(/^https:\/\//, route => route.abort());
  await page.exposeFunction('readRaidTest', key => shared.get(key) || null);
  await page.exposeFunction('writeRaidTest', (key, revision, data) => {
    if ((shared.get(key)?.state.revision || 0) !== revision) return false;
    shared.set(key, data);
    for (const peer of pages) peer.evaluate(({key, data}) => window.raidListeners?.get(key)?.({
      exists: true, data: () => data
    }), {key, data}).catch(() => {});
    return true;
  });
  await page.goto(url);
  await page.evaluate(({uid, lang}) => {
    obClose(); closeAll();
    Object.assign(S.settings, {name: uid || 'Solo', lang, game: true, sound: false, onboarded: true, obAsk: true, seenVer: APP_VERSION});
    S.raBon = {wk: wkKey(new Date()), n: 300};
    S.history = [];
    if (uid) {
      window.raidListeners = new Map();
      const make = path => ({path, doc: id => make(path + '/' + id), collection: name => make(path + '/' + name),
        get: async () => {
          const data = await readRaidTest(path);
          return {exists: !!data, data: () => data};
        },
        onSnapshot: cb => {
          window.raidListeners.set(path, cb);
          make(path).get().then(cb);
          return () => window.raidListeners.delete(path);
        }});
      const db = {
        collection: name => make(name),
        runTransaction: async callback => {
          for (;;) {
            let key, revision, data;
            const result = await callback({
              get: async ref => { key = ref.path; const d = await ref.get(); revision = d.data()?.state.revision || 0; return d; },
              set: (ref, value) => { data = value; }
            });
            if (!data || await writeRaidTest(key, revision, data)) return result;
          }
        }
      };
      window.firebase = {apps: [{}], auth: () => ({currentUser: {uid}}), firestore: () => db};
      fbSignIn = async () => ({uid});
      S.guild = {id: 'raid-test', name: 'Guilde test', me: uid, mem: [{uid: 'alice', n: 'Alice'}, {uid: 'bob', n: 'Bob'}]};
      gldSync = async () => {};
    }
    raShare = () => {};
    Math.random = () => .99;
    setRoot('guild'); go('graid');
  }, {uid, lang});
  return page;
}

async function main() {
  const browser = await chromium.launch();
  try {
    const solo = await setup(browser, '', 'en');
    assert.equal(await solo.locator('.rdchip').textContent(), 'Tier 1');
    assert.match(await solo.locator('[data-raid-guard]').textContent(), /Guard in 2 hits/);
    const strike = solo.locator('.raidbox [data-k="g2"]');
    await strike.click();
    assert.match(await solo.locator('.askc').textContent(), /Estimated damage 405–810/);
    await solo.locator('[data-askc="0"]').click();
    assert.equal(await solo.evaluate(() => raidState(wkKey(new Date())).state.revision), 0);
    await strike.click();
    await solo.locator('[data-askc="1"]').click();
    await solo.waitForFunction(() => raidState(wkKey(new Date())).state.revision === 1);
    const final = await solo.evaluate(async () => {
      const week = wkKey(new Date());
      const context = raidBetaContext(week);
      for (let i = 0; i < 12; i++) await raidBetaAttack(context, 'g2');
      const before = raidState(week).state;
      saveLocal(true);
      return {tier: before.tier, hits: before.players.local.directDamage, gold: S.xpb.filter(x => x.k === 'rkill').length,
        chests: (S.chests || []).filter(c => c.id.startsWith('raid:')).length, label: APP_DISPLAY_VERSION};
    });
    assert.ok(final.tier >= 2 && final.hits >= 3000);
    assert.deepEqual({gold: final.gold, chests: final.chests, label: final.label}, {gold: 1, chests: 0, label: 'v10.0-beta'});
    await solo.reload();
    await solo.evaluate(() => { obClose(); closeAll(); setRoot('guild'); go('graid'); });
    assert.equal(await solo.evaluate(() => raidState(wkKey(new Date())).state.tier), final.tier);
    await solo.clock.setFixedTime(new Date('2026-12-14T18:00:00Z'));
    const rewards = await solo.evaluate(() => {
      closeAll();
      raidCheck(); raidCheck();
      return {gold: S.xpb.filter(x => x.k === 'raid').map(x => x.g), chests: S.chests.filter(c => c.id.startsWith('raid:')).map(c => [c.rar, c.xp]),
        force: SHOP_P.force, shop: shopHtml(), guard: POT.garde.d[1]};
    });
    assert.deepEqual(rewards.gold, [50]);
    assert.deepEqual(rewards.chests, [[1,0],[2,0],[3,0],[1,0]].slice(0, final.tier - 1));
    assert.equal(rewards.force, 70);
    assert.match(rewards.shop, /\+5 raid energy/);
    assert.match(rewards.guard, /inactivity counterattack/);
    await solo.close();

    const [alice, bob] = await Promise.all([setup(browser, 'alice'), setup(browser, 'bob')]);
    await Promise.all([alice, bob].map(page =>
      page.evaluate(() => raidBetaAttack(raidBetaContext(wkKey(new Date())), 'g1'))));
    const record = shared.get('guilds/raid-test/raidWeeks/2026-12-07').state;
    assert.equal(record.revision, 2);
    assert.equal(record.guardHitCounter, 0);
    assert.equal(record.isGuardActive, true);
    assert.equal(record.players.alice.directDamage + record.players.bob.directDamage, 200);
    assert.equal(record.players.alice.resonanceTriggeredByOthers + record.players.bob.resonanceTriggeredByOthers, 25);
    assert.equal(record.hp, 2775);
    for (const page of [alice, bob]) {
      await page.waitForFunction(() => raidState(wkKey(new Date())).state.revision === 2);
      assert.match(await page.locator('[data-raid-guard]').textContent(), /Garde ACTIVE/);
      assert.match(await page.locator('.rdlist').textContent(), /Résonance déclenchée par les alliés/);
    }
    console.log('Raid bêta · aperçu, confirmation, solo, rechargement, butin hebdomadaire, boutique et synchronisation de deux combattants');
  } finally {
    await browser.close();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
