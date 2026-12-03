const assert = require('node:assert/strict');
const {chromium} = require('playwright');

const url = process.argv[2] || 'http://localhost:8770/';
const shared = new Map();
const pages = new Set();
let conflicts = 0;
let race = null;

async function setup(browser, uid, lang = 'fr', missingScript = '', now = '2026-12-07T18:00:00Z', errors = []) {
  const page = await browser.newPage({viewport: {width: 390, height: 844}, timezoneId: 'America/Toronto', serviceWorkers: 'block'});
  if (uid) pages.add(page);
  page.on('close', () => pages.delete(page));
  await page.clock.setFixedTime(new Date(now));
  await page.route(/^https:\/\//, route => route.abort());
  if (missingScript) {
    page.on('pageerror', error => errors.push(error.message));
    await page.route('**/' + missingScript, route => route.abort());
  }
  await page.exposeFunction('readRaidTest', key => shared.get(key) || null);
  await page.exposeFunction('writeRaidTest', async (reads, writes) => {
    if (race && reads.some(([key, value]) => key === race.key && value?.state?.revision === race.revision)) await new Promise(resolve => {
      race.waiters.push(resolve);
      if (race.waiters.length === 2) {
        const {waiters} = race;
        race = null;
        waiters.forEach(release => release());
      }
    });
    if (reads.some(([key, value]) => JSON.stringify(shared.get(key) || null) !== JSON.stringify(value))) {
      conflicts++;
      return false;
    }
    for (const [key, data] of writes) shared.set(key, data);
    for (const [key, data] of writes) for (const peer of pages) peer.evaluate(({key, data}) => window.raidListeners?.get(key)?.({
      exists: true, data: () => data
    }), {key, data}).catch(() => {});
    return true;
  });
  await page.goto(url);
  await page.evaluate(({uid, lang}) => {
    obClose(); closeAll();
    Object.assign(S.settings, {name: uid || 'Solo', lang, game: true, sound: false, onboarded: true, obAsk: true, seenVer: APP_VERSION});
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
            const reads = [], writes = [];
            const result = await callback({
              get: async ref => {
                if (writes.length) throw Error('Transaction read after write');
                const d = await ref.get();
                reads.push([ref.path, d.data()]);
                return d;
              },
              set: (ref, value) => {
                JSON.stringify(value, (field, data) => {
                  if (data === undefined || (typeof data === 'number' && !Number.isFinite(data))) {
                    throw Object.assign(new Error('Invalid raid field: ' + field), {code: 'invalid-argument'});
                  }
                  return data;
                });
                writes.push([ref.path, value]);
              }
            });
            if (writes.length && window.raidWriteError) {
              throw Object.assign(new Error('Raid test write rejected'), {code: window.raidWriteError});
            }
            if (!writes.length || await writeRaidTest(reads, writes)) return result;
          }
        }
      };
      window.firebase = {apps: [{}], auth: () => ({currentUser: {uid}}), firestore: () => db};
      fbSignIn = async () => ({uid});
      S.guild = {id: 'raid-test', name: 'Guilde test', me: uid, mem: [{uid: 'alice', n: 'Alice'}, {uid: 'bob', n: 'Bob'}]};
      gldSync = async () => {};
    }
    S.raBon = {wk: wkKey(new Date()), n: 300};
    raShare = () => {};
    Math.random = () => .99;
    setRoot('guild'); go('graid');
  }, {uid, lang});
  return page;
}

async function checkEarlyGuildRaid(browser) {
  const earlyWeek = '2026-12-02', legacyWeek = '2026-11-30', regularWeek = '2026-12-07';
  const now = '2026-12-03T00:10:00Z', end = '2026-12-07T05:00:00Z';
  const prefix = 'guilds/raid-test/raidWeeks/';
  const page = await setup(browser, 'alice', 'fr', false, now);
  await page.evaluate(week => {
    Element.prototype.animate = undefined;
    window.raidToasts = [];
    toast = message => window.raidToasts.push(message);
    S.raidW = {[week]: {rulesVersion: 'legacy', log: [{k: 'g1', t: Date.now() - 1000, d: 1400}], b: [], g: {}}};
    S.raBon = null;
    S.history = [{id: 'early-workout', date: new Date(Date.now() - 3600000).toISOString(),
      exercises: [{name: 'Bench Press', sets: Array.from({length: 10}, () => ({w: 100, r: 10}))}]}];
  }, legacyWeek);
  assert.equal(await page.locator('.rdchip').textContent(), 'Palier 1');
  assert.equal(await page.locator('.rdhero [role="progressbar"]').getAttribute('aria-valuenow'), '3000');
  assert.equal(shared.has(prefix + earlyWeek), false);
  await page.locator('.raidbox [data-act="ra-atk"][data-k="g1"]').click();
  await page.locator('[data-raid-commit]').click();
  await page.waitForFunction(() => raidState(wkKey(new Date())).state.revision === 1 && window.raidToasts.length > 0);
  assert.match((await page.evaluate(() => window.raidToasts)).at(-1), /\d+ dégâts directs/);

  const document = shared.get(prefix + earlyWeek);
  assert.equal(shared.has(prefix + legacyWeek), false);
  assert.deepEqual(Object.keys(document).sort(), ['lastActor', 'state']);
  assert.equal(document.lastActor, 'alice');
  const {state} = document;
  assert.equal(state.week, earlyWeek);
  assert.equal(state.rulesVersion, 'v10_2_beta');
  assert.equal(state.revision, 1);
  assert.equal(state.endsAt, Date.parse(end));
  assert.ok(state.endsAt > Date.parse(now) && state.endsAt <= Date.parse(now) + 608400000);
  assert.equal(state.bossId, 5);
  assert.equal(state.tier, 1);
  assert.ok(Number.isInteger(state.hp) && state.hp > 0 && state.hp < 3000);
  assert.equal(state.guardHitCounter, 1);
  assert.equal(state.isGuardActive, false);
  assert.equal(state.guardDisabledUntil, null);
  assert.ok(Array.isArray(state.resonanceQueue));
  assert.deepEqual(state.healedDays, []);
  assert.deepEqual(Object.keys(state.players), ['alice']);
  const player = state.players.alice;
  assert.equal(player.directDamage, 3000 - state.hp);
  assert.deepEqual(state.resonanceQueue, [{playerId: 'alice', amount: Math.round(player.directDamage * .25)}]);
  assert.deepEqual(player.familiar, {id: '', swaps: 0});
  assert.equal(player.familiarRank, 0);
  assert.equal(player.familiarRankDay, earlyWeek);
  for (const field of ['familiarUses', 'familiarDays', 'tacticalUses', 'strikeProtection']) {
    assert.deepEqual(player[field], {});
  }
  assert.ok(Array.isArray(player.activityDays) && player.activityDays.length <= 7);
  assert.deepEqual(player.activityDays, [earlyWeek]);
  assert.equal(player.lastStrikeDay, earlyWeek);
  assert.ok(player.dailyNetEnergy && !Array.isArray(player.dailyNetEnergy) && Object.keys(player.dailyNetEnergy).length <= 7);
  assert.deepEqual(player.bearRestDays, []);
  assert.equal(player.bearEnergy, 0);
  for (const field of ['activeElementalMark', 'nextHitCritChance', 'breachUntil', 'overheatUntil', 'lastFireAt',
    'infestationUntil', 'dispelledCurseDay', 'tacticalDay']) assert.equal(state[field], null);
  assert.equal(state.nextHitGuaranteedCrit, false);
  assert.equal(state.lastAttackPlayerId, 'alice');
  assert.deepEqual(state.nextAllyBoosts, []);
  assert.deepEqual(state.pending, []);
  assert.equal(state.comboLog.length, 1);
  const [combo] = state.comboLog;
  assert.deepEqual(Object.keys(combo).sort(), ['playerId', 'summary', 'tags', 'timestamp']);
  assert.equal(combo.playerId, 'alice');
  assert.equal(combo.timestamp, Date.parse(now));
  assert.equal(combo.summary, 'g1');
  assert.ok(Array.isArray(combo.tags) && combo.tags.length <= 12);

  const errors = await page.evaluate(async () => {
    const context = raidBetaContext(wkKey(new Date()));
    const logs = [];
    console.warn = (message, details) => { if (message.startsWith('[raid]')) logs.push(details); };
    const failures = [];
    for (const code of ['permission-denied', 'firestore/invalid-argument', 'unavailable']) {
      window.raidWriteError = code;
      await raidBetaAttack(context, 'g1');
      failures.push(window.raidToasts.at(-1));
    }
    delete window.raidWriteError;
    return {failures, logs};
  });
  assert.deepEqual(errors, {
    failures: ['Le serveur a refusé cette action de raid.', 'Les données de l’action de raid sont invalides.',
      'Le serveur du raid est temporairement indisponible. Réessaie dans un instant.'],
    logs: ['permission-denied', 'invalid-argument', 'unavailable'].map(code => ({action: 'g1', stage: 'write', code}))
  });
  assert.deepEqual(shared.get(prefix + earlyWeek), document);

  const confirmed = await page.evaluate(async () => {
    const context = raidBetaContext(wkKey(new Date()));
    raFx = () => { throw new Error('Raid effect failed after commit'); };
    await raidBetaAttack(context, 'g1');
    return window.raidToasts.at(-1);
  });
  assert.match(confirmed, /^Action enregistrée/);
  const updated = shared.get(prefix + earlyWeek).state;
  assert.equal(updated.revision, 2);
  assert.ok(updated.hp < state.hp);
  assert.equal(updated.endsAt, state.endsAt);
  assert.equal(updated.rulesVersion, state.rulesVersion);
  assert.equal(updated.bossId, state.bossId);
  assert.ok(updated.updatedAt >= state.updatedAt);
  assert.ok(updated.tier >= state.tier);

  await page.clock.setFixedTime(new Date(end));
  const rollover = await page.evaluate(legacy => {
    const week = wkKey(new Date()), raid = raidState(week);
    return {week, endsAt: raid.state.endsAt, revision: raid.state.revision, oldDamage: raDmg(legacy)};
  }, legacyWeek);
  assert.deepEqual(rollover, {week: regularWeek, endsAt: Date.parse('2026-12-14T05:00:00Z'), revision: 0, oldDamage: 1400});
  assert.equal(shared.has(prefix + regularWeek), false);
  await page.close();
}

async function checkRaidPresentation(browser) {
  const page = await setup(browser, 'sage');
  page.setDefaultTimeout(6500);
  const model = await page.evaluate(() => {
    S.guild.id = 'raid-ui';
    S.guild.mem = [{uid: 'sage', n: 'Camille'}, {uid: 'bob', n: 'Bob'}, {uid: 'sam', n: 'Sam'}];
    attrSt().cls = 'ms';
    const name = 'Rowing Assis (Machine)';
    S.history = [80, 100].map((w, i) => ({id: 'row-' + i, date: new Date(Date.now() - (2 - i) * 60000).toISOString(),
      exercises: [{name, sets: [{w, r: 10}]}]}));
    S.eq = norm(name);
    S.comp = {act: 'ours', own: {ours: {h: 170, n: 'kiwi'}}};
    PC = {};
    const context = raidBetaContext(wkKey(new Date()));
    const state = RaidEngine.createRaid(context.week, 5, raidBetaEmpty(context).endsAt);
    raidBetaAccept(context, state);
    raNoticeObserve();
    return {key: raidBetaDoc(context).path, state};
  });
  shared.set(model.key, {state: model.state, lastActor: 'sage'});
  await page.setViewportSize({width: 320, height: 740});

  const boss = page.locator('.raid-presentation .rdhero');
  assert.match(await boss.locator('.rdname').textContent(), /Tordorage/);
  assert.equal(await boss.locator('.rdart img').getAttribute('src'), 'boss/r5.webp');
  assert.equal(await boss.locator('.rdchip').textContent(), 'Palier 1');
  const health = boss.getByRole('progressbar', {name: 'Vie du boss'});
  assert.equal(await health.getAttribute('aria-valuenow'), '3000');
  const sticky = page.locator('.raid-sticky');
  assert.equal(await sticky.isVisible(), false);
  assert.match(await boss.locator('.raid-deadline').textContent(), /Jusqu’au dimanche soir/);
  assert.match(await page.locator('.rdtiles').textContent(), /Point faible\s*Terre.*\+50 % d’énergie.*Particularité\s*Tempête/s);
  assert.match(await page.locator('.raid-status').textContent(), /Garde dans 4 coups.*Résonance déclenchable.*Œuf parasite/s);
  assert.match(await page.locator('.raid-loadout').textContent(), /Énergie.*kiwi · Prêt/s);

  const rules = page.getByRole('dialog', {name: 'Règles et lexique du raid'});
  const headerRules = page.locator('#hdr').getByRole('button', {name: 'Règles du raid'});
  await headerRules.click();
  assert.deepEqual(await rules.locator('section > h3').allTextContents(), ['Comment ça marche', 'Lexique', 'Récompenses et Œuf parasite']);
  assert.equal(await rules.locator('ol li').count(), 4);
  assert.equal(await rules.locator('dl dt').count(), 7);
  assert.match(await rules.locator('[data-raid-rule-section="lexicon"]').textContent(), /25 %.*15 %.*750 dégâts directs/s);
  assert.match(await rules.locator('[data-raid-rule-section="rewards"]').textContent(), /750 dégâts directs.*coffre rare.*30 % de l’XP et 25 % de l’Or.*4 séances en 28 jours.*Briseur de coquille/s);
  const scroll = rules.locator('.raid-rules-body');
  assert.ok(await scroll.evaluate(el => { el.scrollTop = el.scrollHeight; return el.scrollTop > 0 && el.scrollWidth === el.clientWidth; }));
  await rules.locator('.raid-rules-lore summary').click();
  assert.equal(await rules.locator('.raid-rules-lore p').isVisible(), true);
  await rules.getByRole('button', {name: 'Fermer'}).click();
  assert.equal(await rules.count(), 0);
  assert.equal(await headerRules.evaluate(el => document.activeElement === el), true);
  await boss.getByRole('button', {name: 'Règles du raid'}).click();
  await rules.waitFor();
  await page.keyboard.press('Escape');
  await boss.getByRole('button', {name: 'Règles', exact: true}).click();
  await rules.waitFor();
  await rules.getByRole('button', {name: 'Fermer'}).click();
  assert.equal(shared.get(model.key).state.revision, 0);

  const attacks = page.locator('.raid-presentation .rdatks');
  const attack = key => attacks.locator(`[data-k="${key}"]`);
  assert.match(await attack('wpt').textContent(), /Entaille.*saignement sous 24 h/s);
  assert.equal(await attack('wpt').getAttribute('data-raid-kind'), 'weapon');
  assert.match(await attack('ms1').textContent(), /Orbe de lumière.*Dégâts directs.*dégâts estimés.*Résonance générée/s);
  assert.match(await attack('ms').textContent(), /Éveil.*−11.*4 énergie rendue/s);
  assert.equal(await attack('ms').locator('.raid-spend').getAttribute('aria-label'), 'Coût de 11 énergie');
  assert.match(await attack('ms3').textContent(), /Méditation profonde.*Gain d’énergie \+2/s);
  assert.equal(await attack('ms3').locator('.raid-gain').getAttribute('aria-label'), 'Gain de 2 énergie');
  assert.equal(await attacks.evaluate(el => el.scrollWidth <= el.clientWidth), true);

  const team = page.locator('[data-raid-team]');
  assert.equal(await team.locator('.raid-team-row').count(), 1);
  assert.match(await team.locator('.raid-team-row.me').textContent(), /Moi/);
  assert.equal((await team.locator('[data-raid-loot]').textContent()).trim(), '0 / 750 pour le butin');
  assert.match(await team.locator('summary').textContent(), /2 membres en attente/);
  await team.locator('summary').click();
  assert.deepEqual(await team.locator('li').allTextContents(), ['Bob', 'Sam']);

  await attack('ms1').click();
  await sticky.waitFor();
  assert.match(await sticky.textContent(), /Tordorage.*Résonance 0/s);
  assert.ok(await sticky.evaluate(el => Math.abs(el.getBoundingClientRect().top - document.querySelector('header').getBoundingClientRect().bottom) < 2));
  assert.equal(await attack('ms1').getAttribute('aria-current'), 'true');
  assert.equal(await page.locator('#raid-confirm .raid-effect-badge').textContent(), 'Dégâts directs');
  await page.locator('#raid-confirm [data-act="close"]').click();
  assert.equal(await attack('ms1').getAttribute('aria-current'), null);
  assert.equal(shared.get(model.key).state.revision, 0);
  await attack('ms3').click();
  await page.locator('[data-raid-commit]').click();
  await page.waitForFunction(() => document.querySelector('[data-raid-impact]')?.textContent.includes('+2 énergie'));
  assert.equal(await health.getAttribute('aria-valuenow'), '3000');
  await page.evaluate(() => { Math.random = () => 0; });
  await attack('ms1').click();
  await page.locator('[data-raid-commit]').click();
  await page.waitForFunction(() => /−\d+ PV · Critique ! · \+\d+ Résonance/.test(document.querySelector('.raid-sticky [data-raid-impact]')?.textContent));
  assert.ok(Number(await health.getAttribute('aria-valuenow')) < 3000);
  assert.equal(await sticky.getByRole('progressbar').getAttribute('aria-valuenow'), await health.getAttribute('aria-valuenow'));
  assert.match(await team.locator('.raid-team-row.me').textContent(), /dégâts directs/);
  assert.equal(await team.locator('details').evaluate(el => el.open), true);
  const setupLoot = shared.get(model.key).state;
  setupLoot.players.sage.directDamage = 749;
  setupLoot.players.sage.resonanceTriggeredByOthers = 200;
  setupLoot.resonanceQueue.push({playerId: 'bob', amount: 50});
  await page.evaluate(state => raidBetaAccept(raidBetaContext(wkKey(new Date())), state), setupLoot);
  assert.match(await team.locator('[data-raid-loot]').textContent(), /749 \/ 750/);
  assert.equal(await team.locator('.raid-loot.eligible').count(), 0);
  await page.evaluate(() => { Array.prototype.findLast = undefined; });
  await attack('wpt').click();
  await page.locator('[data-raid-commit]').click();
  await page.waitForFunction(() => document.querySelector('[data-raid-impact]')?.textContent.includes('Saignement prévu'));
  assert.equal(await attack('wpt').isDisabled(), true);
  assert.equal(await team.locator('.raid-loot.eligible').count(), 1);
  const feed = page.locator('[data-raid-feed] li');
  assert.equal(await feed.count(), 3);
  assert.match(await feed.first().textContent(), /Moi.*Entaille.*−\d+ PV.*Résonance/s);
  const latest = shared.get(model.key).state.players.sage.hits.at(-1);
  assert.equal(latest.rt, 50);
  assert.match(await sticky.locator('[data-raid-impact]').textContent(), new RegExp(`−${latest.d + latest.rt} PV`));
  await page.evaluate(() => { S.settings.theme = 'clair'; applyTheme(); });
  assert.equal(await attacks.evaluate(el => el.scrollWidth <= el.clientWidth), true);
  await page.waitForFunction(() => !document.querySelector('.raid-sticky [data-raid-impact]')?.textContent);
  await page.close();
}

async function checkEggWorkout(browser) {
  const page = await setup(browser, '');
  const receipt = await page.evaluate(() => {
    closeAll();
    S.egg = {wk: '2026-11-30', bi: 0, t0: Date.now(), n: 0, x: 0};
    S.gold = 100;
    S.goldVet = 1;
    S.routines = [{id: 'egg-routine', name: 'Test', exercises: [{name: 'Bench Press', sets: 3, reps: '10'}]}];
    startWorkout('egg-routine');
    S.active.syncId = 'egg-workout';
    S.active.exercises = [{name: 'Bench Press', sets: Array.from({length: 3}, () => ({w: '100', r: '10', done: true}))}];
    finishWorkout();
    return {paid: S.gk['wegg-workout'], held: eggGoldTotal(S.egg), count: S.egg.n};
  });
  assert.deepEqual(receipt, {paid: 11, held: 4, count: 1});
  assert.match(await page.locator('[data-egg-workout]').textContent(), /35 XP et 4 Or absorbés/);
  await page.evaluate(() => { closeAll(); eggInfo(); });
  assert.match(await page.getByRole('dialog').textContent(), /30 % de l’XP et 25 % de l’Or/);
  await page.close();
}

async function main() {
  const browser = await chromium.launch();
  try {
    await checkEarlyGuildRaid(browser);
    await checkRaidPresentation(browser);
    await checkEggWorkout(browser);
    const pendingUpdate = await setup(browser, '', 'en', 'raid-tactics.js');
    assert.match(await pendingUpdate.locator('.rden').textContent(), /Reload the app to access this raid/);
    assert.equal(await pendingUpdate.locator('.raidbox [data-k="g2"]').isDisabled(), true);
    await pendingUpdate.close();
    const errors = [];
    const missingClient = await setup(browser, 'alice', 'fr', 'raid-beta.js', undefined, errors);
    assert.match(await missingClient.locator('.raidbox [role="status"]').textContent(), /Le module de raid n’a pas chargé/);
    assert.equal(await missingClient.locator('.raidbox [data-act="ra-atk"]').count(), 0);
    assert.equal(await missingClient.evaluate(() => {
      setRoot('train'); render();
      raNotif();
      raidCheck();
      return !raidContext(wkKey(new Date()));
    }), true);
    assert.deepEqual(errors, []);
    await missingClient.close();

    const solo = await setup(browser, '', 'en');
    assert.equal(await solo.locator('.rdchip').textContent(), 'Tier 1');
    await solo.locator('#hdr').getByRole('button', {name: 'Raid rules'}).click();
    const help = solo.getByRole('dialog', {name: 'Raid rules and glossary'});
    assert.deepEqual(await help.locator('section > h3').allTextContents(), ['How it works', 'Glossary', 'Rewards and Parasite egg']);
    await help.getByRole('button', {name: 'Close'}).click();
    assert.match(await solo.locator('[data-raid-guard]').textContent(), /Guard in 2 hits/);
    const strike = solo.locator('.raidbox [data-k="g2"]');
    await strike.click();
    assert.match(await solo.locator('[data-raid-estimate]').textContent(), /Estimated damage 405–810/);
    await solo.locator('#raid-confirm [data-act="close"]').click();
    assert.equal(await solo.evaluate(() => raidState(wkKey(new Date())).state.revision), 0);
    await strike.click();
    await solo.locator('[data-raid-commit]').click();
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
    assert.deepEqual({gold: final.gold, chests: final.chests, label: final.label}, {gold: 1, chests: 0, label: require('../runelift-config').APP_DISPLAY_VERSION});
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
    await solo.evaluate(() => {
      closeAll();
      S.pots = {luck: 4};
      S.inv = {};
      S.raBon = {wk: wkKey(new Date()), n: 300};
      saveLocal(true);
      modal(potBag(true), {id: 'potm'});
    });
    await solo.locator('[data-act="pot-fuse"][data-id="oil"]').click();
    await solo.locator('[data-act="pot-fuse"][data-id="breach"]').click();
    assert.deepEqual(await solo.evaluate(() => [potN('luck'), invN('oil'), invN('breach')]), [0, 1, 1]);
    const chestLoot = await solo.evaluate(() => {
      const wk = wkKey(new Date()), before = fgEarned();
      const c = chestFill({id: 'test-workout-chest', workoutLoot: true}, 3);
      grantRaidChestLoot(c); grantRaidChestLoot(c);
      return {gained: fgEarned() - before, energy: raidChestEnergy(wk), gold: c.gold, stock: shopWeek().items.filter(x => RaidFamiliars.hasItem(x.id)).map(x => [x.id, x.st, x.p0])};
    });
    assert.deepEqual(chestLoot.stock, [['oil', 2, 50], ['breach', 2, 50], ['horn', 2, 60]]);
    assert.equal(chestLoot.gained, 16);
    assert.equal(chestLoot.energy, 2);
    assert.ok(chestLoot.gold >= 290 && chestLoot.gold <= 385);
    await solo.evaluate(() => { closeAll(); labSel = {sp: 'panda', bl: 4, mood: 'sleep'}; labOpen(); });
    const activePower = solo.locator('[data-comp-raid] .cprank[data-state="active"]');
    assert.equal(await activePower.count(), 1);
    assert.equal(await activePower.getAttribute('data-rank'), '1');
    await solo.close();

    const [alice, bob] = await Promise.all([setup(browser, 'alice'), setup(browser, 'bob')]);
    await Promise.all([alice, bob].map(page =>
      page.evaluate(() => raidBetaAttack(raidBetaContext(wkKey(new Date())), 'g1'))));
    const key = 'guilds/raid-test/raidWeeks/2026-12-07';
    const record = shared.get(key).state;
    assert.equal(record.rulesVersion, 'v10_2_beta');
    assert.equal(record.revision, 2);
    assert.equal(record.guardHitCounter, 0);
    assert.equal(record.isGuardActive, true);
    assert.equal(record.players.alice.directDamage + record.players.bob.directDamage, 200);
    assert.equal(record.players.alice.resonanceTriggeredByOthers + record.players.bob.resonanceTriggeredByOthers, 25);
    assert.equal(record.hp, 2775);
    for (const p of [record.players.alice, record.players.bob]) {
      assert.equal(p.familiar.id, '');
      assert.equal(p.familiarRank, 0);
      assert.equal(p.familiarRankDay, '2026-12-07');
    }
    for (const page of [alice, bob]) {
      await page.waitForFunction(() => raidState(wkKey(new Date())).state.revision === 2);
      assert.match(await page.locator('[data-raid-guard]').textContent(), /Garde ACTIVE/);
      assert.match(await page.locator('.rdlist:not([data-raid-combo])').textContent(), /Résonance déclenchée par les alliés/);
    }

    const setupArcher = page => page.evaluate(() => {
      const name = 'Treadmill';
      S.history = [1, 2].map((i) => ({id: 'cardio-' + i, date: new Date(Date.now() - (3 - i) * 864e5).toISOString(),
        duration: 30, exercises: [{name, cardio: true, sets: [{u: 'c', w: i + 5, r: 20}]}]}));
      S.eq = norm(name);
      PC = {};
      return wpAtkK();
    });
    assert.deepEqual(await Promise.all([alice, bob].map(setupArcher)), ['wpv', 'wpv']);
    const seeded = {...record, revision: 3, isGuardActive: false, guardHitCounter: 1,
      activeElementalMark: {element: 'feu', appliedByPlayerId: 'donor', expiresAt: record.updatedAt + 864e5},
      resonanceQueue: [{playerId: 'donor', amount: 30}], players: {...record.players}};
    shared.set(key, {state: seeded, lastActor: 'alice'});
    for (const page of [alice, bob]) await page.evaluate(({key, seeded}) => window.raidListeners.get(key)({
      exists: true, data: () => ({state: seeded})
    }), {key, seeded});
    assert.match(await alice.locator('[data-raid-mark]').textContent(), /Marque de Feu.*Embrasement/s);
    race = {key, revision: 3, waiters: []};
    await Promise.all([alice, bob].map(page =>
      page.evaluate(() => raidBetaAttack(raidBetaContext(wkKey(new Date())), 'wpv'))));
    assert.ok(conflicts > 0);
    const after = shared.get(key).state;
    assert.equal(after.revision, 5);
    assert.equal(after.isGuardActive, false);
    assert.equal(after.guardHitCounter, 0);
    assert.equal(after.players.donor.resonanceTriggeredByOthers, 30);
    assert.equal(after.resonanceQueue.some(b => b.playerId === 'donor'), false);
    assert.equal(after.activeElementalMark.element, 'vent');
    assert.equal(after.comboLog.filter(entry => entry.tags.includes('ignition:200')).length, 1);
    await alice.waitForFunction(() => raidState(wkKey(new Date())).state.revision === 5);
    assert.match(await alice.locator('[data-raid-combo]').textContent(), /Embrasement \+200 dégâts/);

    await Promise.all([alice, bob].map(page => page.evaluate(() => {
      S.comp = {act: 'parasite', own: {parasite: {h: 250}}};
      S.inv = {horn: 2};
      S.history.push({id: 'today', date: new Date().toISOString(), exercises: [{name: 'Treadmill', sets: [{u: 'c', r: 20}]}]});
      PC = {};
      raRefresh();
    })));
    assert.match(await alice.locator('[data-raid-familiar]').textContent(), /Prêt/);
    const fresh = {...after, revision: 6, guardDisabledUntil: after.updatedAt + 864e5, isGuardActive: false,
      activeElementalMark: null, resonanceQueue: [{playerId: 'external', amount: 30}],
      players: Object.fromEntries(Object.entries(after.players).map(([id, p]) =>
        [id, {...p, weaponDay: '', familiar: {id: '', swaps: 0}}]))};
    shared.set(key, {state: fresh, lastActor: 'alice'});
    for (const page of [alice, bob]) await page.evaluate(({key, fresh}) => window.raidListeners.get(key)({
      exists: true, data: () => ({state: fresh})
    }), {key, fresh});
    await alice.locator('.raidbox [data-k="wpv"]').click();
    const beforeItem = await alice.locator('[data-raid-estimate]').textContent();
    await alice.locator('#raid-tactical-select').selectOption('horn');
    assert.notEqual(await alice.locator('[data-raid-estimate]').textContent(), beforeItem);
    race = {key, revision: 6, waiters: []};
    await Promise.all([
      alice.locator('[data-raid-commit]').click(),
      bob.evaluate(() => raidBetaAttack(raidBetaContext(wkKey(new Date())), 'wpv', 'horn'))
    ]);
    await alice.waitForFunction(() => raidState(wkKey(new Date())).state.revision === 8);
    const infected = shared.get(key).state;
    assert.ok(infected.infestationUntil > infected.updatedAt);
    assert.equal(infected.players.external.resonanceTriggeredByOthers, 30);
    assert.equal(infected.players.alice.tacticalUses['2026-12-07'], 'horn');
    assert.equal(infected.players.bob.tacticalUses['2026-12-07'], 'horn');
    assert.equal(shared.get('raidTacticalUsers/alice/days/2026-12-07').item, 'horn');
    assert.match(await alice.locator('[data-raid-state]').filter({hasText: 'Infestation'}).textContent(), /Infestation/);
    assert.equal(await alice.evaluate(() => invN('horn')), 1);
    await alice.evaluate(() => raidBetaAttack(raidBetaContext(wkKey(new Date())), 'g1', 'horn'));
    assert.equal(shared.get(key).state.revision, 8);
    assert.equal(await alice.evaluate(() => invN('horn')), 1);
    const alternate = 'guilds/alternate/raidWeeks/2026-12-07';
    await alice.evaluate(async () => {
      const saved = S.raidTacticalClaims;
      delete S.raidTacticalClaims;
      await raidBetaAttack({...raidBetaContext(wkKey(new Date())), guildId: 'alternate'}, 'g1', 'horn');
      S.raidTacticalClaims = saved;
    });
    assert.equal(shared.has(alternate), false);
    const old = await alice.evaluate(() => {
      const context = raidBetaContext(wkKey(new Date()));
      return {...RaidEngine.createRaid(context.week, 0, Date.now() + 5 * 864e5, 'v10_0_beta'), revision: 8};
    });
    shared.set(key, {state: old, lastActor: 'alice'});
    await alice.evaluate(() => raidBetaAttack(raidBetaContext(wkKey(new Date())), 'g1'));
    assert.equal(shared.get(key).state.rulesVersion, 'v10_0_beta');
    assert.equal(shared.get(key).state.revision, 9);
    assert.equal(shared.get(key).state.comboLog, undefined);
    const v11 = await bob.evaluate(() => {
      const context = raidBetaContext(wkKey(new Date()));
      return {...RaidEngine.createRaid(context.week, 0, Date.now() + 5 * 864e5, 'v10_1_beta'), revision: 9};
    });
    shared.set(key, {state: v11, lastActor: 'bob'});
    await bob.evaluate(() => raidBetaAttack(raidBetaContext(wkKey(new Date())), 'g1'));
    assert.equal(shared.get(key).state.rulesVersion, 'v10_1_beta');
    assert.equal(shared.get(key).state.revision, 10);
    assert.equal(shared.get(key).state.comboLog.length, 1);
    assert.equal(shared.get(key).state.players.bob.familiar, undefined);

    // À 02 h UTC le mardi, la date de l'action est encore le lundi à Toronto.
    await bob.clock.setFixedTime(new Date('2026-12-08T02:00:00Z'));
    const cases = [
      {id: 'plain', hearts: 20, chance: .75, guaranteed: false, rank: 1, familiar: 'axolotl'},
      {id: 'turtle-one', hearts: 20, chance: .9375, guaranteed: false, rank: 1, familiar: 'tortue'},
      {id: 'turtle-two', hearts: 130, chance: null, guaranteed: true, rank: 2, familiar: 'tortue'},
      {id: 'turtle-best', hearts: 250, chance: null, guaranteed: true, rank: 2, familiar: 'tortue'}
    ];
    for (const {id, hearts, chance, guaranteed, rank, familiar} of cases) {
      const context = {week: '2026-12-07', id: '2026-12-07', guildId: id, playerId: 'bob'};
      const before = await bob.evaluate(({context, hearts, familiar}) => {
        attrSt().cls = 's';
        S.xpb = [{id: 'test-level', k: 'chest', xp: xpAt(40)}];
        S.ctalV = 2;
        S.ctal = {s: [null, null, null, 1]};
        S.history = [{id: 'today', date: new Date().toISOString(), exercises: []}];
        S.comp = {act: familiar, own: {[familiar]: {h: hearts}}};
        DV++;
        const state = raidBetaEmpty(context);
        state.activeElementalMark = {element: 'foudre', appliedByPlayerId: 'ally', expiresAt: Date.now() + 3600000};
        const action = raidBetaAction(raidBetaSnapshot(context, state), 's1', Date.now());
        return {state, talents: action.talents, ultimate: action.familiar.ultimate,
          maxSummaryLength: Math.max(...Object.keys(RA_ATK).map(key => key.length))};
      }, {context, hearts, familiar});
      assert.ok(before.talents.includes('deepBond'));
      assert.equal(before.ultimate, hearts === 250);
      assert.equal(before.maxSummaryLength, 3);
      const path = `guilds/${id}/raidWeeks/${context.week}`;
      shared.set(path, {state: before.state, lastActor: 'ally'});
      await bob.evaluate(c => raidBetaAttack(c, 's1'), context);
      const written = shared.get(path).state;
      assert.equal(written.revision, 1);
      assert.equal(written.comboLog.at(-1).summary, 's1');
      assert.equal(written.players.bob.familiarRank, rank);
      assert.equal(written.players.bob.familiarRankDay, '2026-12-07');
      assert.equal(written.nextHitCritChance, chance);
      assert.equal(written.nextHitGuaranteedCrit, guaranteed);
    }
    console.log('Raid bêta · butin, Alchimie, mode test, Résonance et Infestation simultanées, reçu quotidien unique et raids v10.0/v10.1 conservés');
  } finally {
    await browser.close();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
