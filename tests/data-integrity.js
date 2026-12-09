const assert = require('node:assert/strict');
const {chromium} = require('playwright');

async function audit(browser, lang) {
  const page = await browser.newPage({viewport: {width: 390, height: 844}, timezoneId: 'America/Toronto'});
  page.setDefaultTimeout(7000);
  await page.clock.setFixedTime(new Date('2026-12-01T18:00:00Z'));
  try {
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('dialog', dialog => dialog.accept());
    await page.route(/^https:\/\//, route => route.abort());
    await page.goto(process.argv[2] || 'http://localhost:8770/');
    await page.evaluate(lang => {
      obClose(); closeAll();
      Object.assign(S.settings, {onboarded: true, game: false, lang, unit: 'lb', seenVer: APP_VERSION, obAsk: true, tour: {main: 1, wo: 1}});
      const name = 'Développé couché (Barre)';
      S.routines = [{id: 'audit-routine', name: 'Audit', exercises: [{name, sets: 1, reps: '8-10', weight: 100, sl: [{w: 100, r: '8-10'}]}]}];
      S.history = [{id: 'audit-old', routineName: 'Audit', date: '2026-11-18T15:41:32.000Z', duration: 20, exercises: [{name, sets: [{w: 100, r: 8}]}]}];
      S.body = [{id: 'audit-body', d: '2026-11-18', w: 180, m: {waist: 32}}];
      startWorkout('audit-routine');
    }, lang);
    const weight = page.locator('#app [data-in="w"][data-e="0"][data-s="0"]');
    const reps = page.locator('#app [data-in="r"][data-e="0"][data-s="0"]');
    await weight.fill('45');
    await page.locator('#app button[data-act="ex-menu"][data-e="0"]').click();
    await page.locator('#exmenu .xmrow[data-xm="side"] > summary').click();
    await page.locator('[data-act="side-set"][data-v="1"]').click();
    await page.locator('[data-act="side-enable"]:not([data-total])').click();
    await page.evaluate(() => { closeAll(); go('setp', {k: 'seance'}); });
    await page.locator('[data-set="unit"][value="kg"] + span').click();
    const converted = await page.evaluate(() => ({
      unit: U(), previous: S.history[0].exercises[0].sets[0].w,
      current: +S.active.exercises[0].sets[0].w, bar: sideOf(S.active.exercises[0].name).bar,
      body: S.body[0].w, waist: S.body[0].m.waist, programmed: S.routines[0].exercises[0].weight, plannedSet: S.routines[0].exercises[0].sl[0].w
    }));
    Object.keys(converted).filter(key => key !== 'unit').forEach(key => { converted[key] = Math.round(converted[key] * 100) / 100; });
    assert.deepEqual(converted, {unit: 'kg', previous: 45.36, current: 61.24, bar: 20.41, body: 81.65, waist: 81.28, programmed: 45.36, plannedSet: 45.36});
    await page.evaluate(() => saveLocalNow());
    await page.waitForFunction(() => navigator.serviceWorker.controller);
    await page.context().setOffline(true);
    await page.reload();
    assert.equal(await weight.inputValue(), '20.41');
    await page.context().setOffline(false);
    await reps.fill('8');
    await page.evaluate(() => { go('setp', {k: 'seance'}); });
    await page.locator('[data-set="unit"][value="lb"] + span').click();
    await page.evaluate(() => back());
    assert.equal(await weight.inputValue(), '45');
    assert.equal(await page.evaluate(() => +S.active.exercises[0].sets[0].w), 135);
    await weight.fill('abc');
    await page.locator('#app [data-act="finish"]').or(page.locator('#hdr [data-act="finish"]')).first().click();
    assert.equal(await page.evaluate(() => S.history.length), 1);
    await weight.fill('45');
    await page.locator('#app [data-act="finish"]').or(page.locator('#hdr [data-act="finish"]')).first().click();

    await page.locator('[data-askc="1"]').click();

    const fromHistory = await page.evaluate(() => {
      closeAll();
      const h = S.history.at(-1), e = h.exercises[0];
      const persisted = JSON.parse(localStorage.getItem(KEY));
      return {w: e.sets[0].w, annual: yearStats(new Date(h.date).getFullYear()).vol, pr: prCounts().get(h.id),
        active: persisted.active, saved: persisted.history.some(x => x.id === h.id)};
    });
    assert.deepEqual(fromHistory, {w: 135, annual: 1880, pr: 1, active: null, saved: true});

    await page.evaluate(() => {
      const h = S.history.at(-1);
      h.exercises.push({name: 'Tapis de course', note: 'Cardio; "test", ligne\n2', sets: [{w: '', r: 24, u: 'c', km: 3.5, inc: 2, kc: 250, st: 4200}]});
      h.exercises.push({name: 'Planche', sets: [{w: '', r: 47, u: 's'}]});
      h.exercises[0].sets[0].rpe = 8;
      h.exercises[0].sets[0].rir = 2;
      h.exercises[0].sets[0].n = 'Test; "série", ligne\n2';
      h.exercises[0].sets[0].t = 'F';
      openEditor(h.id);
    });
    await page.locator('#editorSheet [data-edw="w"][data-e="0"][data-s="0"]').fill('22.5');
    await page.locator('#editorSheet [data-act="ed-save"]').click();
    const afterEdit = await page.evaluate(() => {
      const h = S.history.at(-1);
      return {pr: prCounts().get(h.id) || 0, strength: h.exercises[0].sets[0], cardio: h.exercises[1].sets[0], edited: h.editedAt > 0};
    });
    assert.deepEqual(afterEdit, {
      pr: 0, edited: true, strength: {w: 90, r: 8, t: 'F', rpe: 8, rir: 2, n: 'Test; "série", ligne\n2'},
      cardio: {w: '', r: 24, u: 'c', km: 3.5, inc: 2, kc: 250, st: 4200}
    });

    const exchanges = await page.evaluate(async () => {
      let csv, json;
      const originalShare = shareOut;
      shareOut = async file => { if (file.name.endsWith('.csv')) csv = await file.text(); else json = await file.text(); return 'dl'; };
      try { await exportCsv(); await exportData(); } finally { shareOut = originalShare; }
      const original = clone(S);
      S.history = [];
      const imported = importOtherCsv(csv), duplicate = importOtherCsv(csv);
      const copied = S.history.map(h => ({date: h.date, duration: h.duration, exercises: h.exercises}));
      const legacyHeader = 'Date;Heure;Routine;Durée (min);Exercice;Série;Type;Charge;Unité;Réps;Secondes;RIR;Note série;Note exercice';
      const legacyRow = '2026-09-01;13:45;Ancien export;30;Développé couché (Barre);1;Normale;60,25;kg;8;;;;';
      importOtherCsv(legacyHeader + '\n' + legacyRow);
      const legacy = S.history[0];
      restoreAll(JSON.parse(json));
      return {imported, duplicate, copied, original: original.history, restored: S.history, restoredSide: S.side,
        sourceSide: original.side, legacy: {date: legacy.date, w: legacy.exercises[0].sets[0].w}};
    });
    assert.equal(exchanges.imported, 2);
    assert.equal(exchanges.duplicate, 0);
    assert.deepEqual(exchanges.restored, exchanges.original);
    assert.deepEqual(exchanges.restoredSide, exchanges.sourceSide);
    assert.equal(exchanges.legacy.date, '2026-09-01T17:45:00.000Z');
    assert.ok(Math.abs(exchanges.legacy.w - 60.25 * 2.20462) < 0.000001);
    assert.deepEqual(exchanges.copied, exchanges.original.map(({date, duration, exercises}) => ({date, duration, exercises})));

    const fusion = await page.evaluate(() => {
      const edited = S.history.at(-1), previous = clone(edited), remote = clone(edited);
      previous.editedAt -= 1000; previous.exercises[0].sets[0].w = 135;
      remote.editedAt += 1000; remote.exercises[0].sets[0].w = 40;
      const base = {settings: {unit: 'lb'}, history: [previous]}, incoming = {settings: {unit: 'kg'}, history: [remote]};
      const merged = mergeData(base, incoming).history[0].exercises[0].sets[0].w;
      const stale = mergeData(base, {history: [previous]}).history[0].exercises[0].sets[0].w;
      return {merged, stale, source: remote.exercises[0].sets[0].w, removed: mergeData(base, {hDel: [remote.id]}).history.length};
    });
    assert.deepEqual(fusion, {merged: 88.1848, stale: 88.1848, source: 40, removed: 0});
    assert.deepEqual(errors, []);
    console.log(`${lang}: séance, changement d’unité, reprise hors ligne, bilan, édition, export et fusion`);
  } finally {
    await page.close();
  }
}

/* Fausse base Firestore partagée entre plusieurs pages (appareils) du même compte. hooks.race simule une écriture concurrente. */
async function connectDevices(pages, records, url, hooks = {}) {
  for (const page of pages) {
    await page.route(/^https:\/\//, route => route.abort());
    page.on('dialog', dialog => dialog.accept());
    await page.exposeFunction('backupRead', path => records.get(path) || null);
    await page.exposeFunction('guildMembers', path => [...records]
      .filter(([key]) => key.startsWith(path + '/'))
      .map(([key, data]) => [key.slice(path.length + 1), data]));
    await page.exposeFunction('backupCommit', (expected, writes) => {
      if (hooks.race) { hooks.race(); hooks.race = null; }
      if (expected && JSON.stringify(records.get(expected.path) || null) !== expected.data) return false;
      for (const {path, value, merge} of writes) {
        if (value === null) { records.delete(path); continue; }
        const before = records.get(path) || {}, after = merge ? {...before, ...value} : value;
        if (value.phs?.union) after.phs = [...new Set([...(before.phs || []), value.phs.union])];
        if (value.phs?.remove) after.phs = (before.phs || []).filter(id => id !== value.phs.remove);
        records.set(path, after);
      }
      return true;
    });
    await page.goto(url);
    await page.evaluate(() => {
      obClose(); closeAll();
      Object.assign(S.settings, {onboarded: true, game: true, seenVer: APP_VERSION, obAsk: true, tour: {main: 1, wo: 1}});
      S.history = []; S.routines = []; S.active = null;
      const collection = path => ({
        doc: id => doc(path + '/' + id),
        limit: count => ({get: async () => ({
          docs: (await guildMembers(path)).slice(0, count).map(([id, data]) => ({id, data: () => data}))
        })})
      });
      const doc = path => ({
        path, collection: name => collection(path + '/' + name),
        get: async () => {
          const data = await backupRead(path);
          return {exists: !!data, data: () => data};
        },
        set: async (value, options) => {
          if (window.rejectGuildTimestamp && path.startsWith('guilds/') && 'ts' in value) throw Error('Timestamp unsupported');
          const fields = options?.mergeFields;
          const data = fields ? Object.fromEntries(fields.map(key => [key, value[key]])) : value;
          await backupCommit(null, [{path, value: data, merge: !!(fields || options?.merge)}]);
        }
      });
      const db = {
        collection,
        batch: () => {
          const writes = [];
          return {
            set: (ref, value, options) => writes.push({path: ref.path, value, merge: !!options?.merge}),
            delete: ref => writes.push({path: ref.path, value: null}),
            commit: () => backupCommit(null, writes)
          };
        },
        runTransaction: async run => {
          for (let i = 0; i < 2; i++) {
            const writes = [];
            let expected;
            await run({
              get: async ref => { const snap = await ref.get(); expected = {path: ref.path, data: JSON.stringify(snap.data())}; return snap; },
              set: (ref, value, options) => writes.push({path: ref.path, value, merge: !!options?.merge})
            });
            if (await backupCommit(expected, writes)) return;
          }
          throw Error('Transaction contention');
        }
      };
      const firestore = Object.assign(() => db, {FieldValue: {
        arrayUnion: id => ({union: id}), arrayRemove: id => ({remove: id}), serverTimestamp: () => new Date().toISOString()
      }});
      window.firebase = {firestore, auth: () => ({currentUser: null}), apps: []};
      fbSignIn = async () => ({uid: 'test-account'});
      const syncBackup = cbSyncBackup;
      window.pullForTest = () => syncBackup(false, true);
      cbSyncBackup = (force, pullOnly) => force ? syncBackup(force, pullOnly) : Promise.resolve(false);
      S.cb = {on: true};
    });
  }
}

async function syncBetweenDevices(browser) {
  const records = new Map();
  const metaPath = 'private/test-account';
  const url = process.argv[2] || 'http://localhost:8770/';
  const pc = await browser.newPage({serviceWorkers: 'block'});
  const phone = await browser.newPage({serviceWorkers: 'block', viewport: {width: 390, height: 844}});
  const name = 'Hack Squat (Machine)';
  const hooks = {};
  try {
    await connectDevices([pc, phone], records, url, hooks);
    assert.equal(await pc.evaluate(() => cbPush(true)), true);
    assert.equal(await phone.evaluate(() => pullForTest()), true);

    await pc.evaluate(() => fakeAct('at-cls', {k: 'g'}));
    await pc.locator('[data-askc="1"]').click();
    await pc.locator('.modal .atcls').waitFor();
    const selected = await pc.evaluate(name => {
      closeAll(); shopOpen(); closeAll();
      fakeAct('side-set', {n: name, v: 1});
      fakeAct('side-bar', {n: name, v: 45});
      const state = {class: clsCur(), intro: S.shopIntro, side: !!sideOf(name), queued: cbT != null};
      clearTimeout(cbT);
      return state;
    }, name);
    assert.deepEqual(selected, {class: 'g', intro: 1, side: true, queued: true});
    assert.equal(await pc.evaluate(() => cbPush(true)), true);

    await phone.evaluate(() => {
      S.settings.unit = 'kg';
      S.history.push({id: 'phone-workout', routineName: 'Séance', date: '2026-12-01T18:00:00Z', duration: 5, exercises: []});
      delete S.cb.hash;
    });
    assert.equal(await phone.evaluate(() => cbPush(true)), true);
    const recovered = await phone.evaluate(name => ({
      cls: clsCur(), intro: !!S.shopIntro, reappears: !!shopIntro(), perSide: !!sideOf(name),
      bar: Math.round(sideOf(name).bar * 100) / 100, workouts: S.history.map(h => h.id)
    }), name);
    assert.deepEqual(recovered, {cls: 'g', intro: true, reappears: false, perSide: true, bar: 20.41, workouts: ['phone-workout']});

    await pc.evaluate(name => {
      fakeAct('side-set', {n: name, v: ''}); clearTimeout(cbT);
    }, name);
    assert.equal(await pc.evaluate(() => cbPush(true)), true);
    await phone.evaluate(() => pullForTest());
    assert.equal(await phone.evaluate(name => sideOf(name), name), null);

    await pc.evaluate(name => {
      S.routines = [{id: 'pc-plan', name: 'Jambes B', exercises: [{name, sets: 2, weight: 80, reps: '8'}]}];
      S.body = [{id: 'measure', d: '2026-12-01', w: 175}];
      S.settings.theme = 'noir';
      S.exNotes = {[norm(name)]: 'Réglage 2'};
      S.comp = {own: {panda: {h: 12}}, act: 'panda'};
      save();
    }, name);
    await phone.evaluate(() => {
      S.routines.push({id: 'phone-plan', name: 'Bras', exercises: []});
      S.settings.notif = true;
      S.settings.fontScale = 1.1;
      save();
    });
    assert.equal(await pc.evaluate(() => cbPush(true)), true);
    assert.equal(await phone.evaluate(() => pullForTest()), true);
    const merged = await phone.evaluate(name => ({
      plans: S.routines.map(r => r.id).sort(), note: S.exNotes[norm(name)], size: S.settings.fontScale,
      measure: S.body.find(b => b.id === 'measure').w, hearts: S.comp.own.panda.h, notificationPermission: S.settings.notif
    }), name);
    assert.deepEqual(merged, {plans: ['pc-plan', 'phone-plan'], note: 'Réglage 2', size: 1.1, measure: 175, hearts: 12, notificationPermission: true});
    await pc.evaluate(() => { closeAll(); document.activeElement?.blur(); });
    await pc.evaluate(() => pullForTest());
    assert.equal(await pc.evaluate(() => S.settings.notif), undefined);
    await pc.evaluate(() => {
      S.routines = S.routines.filter(r => r.id !== 'phone-plan');
      startWorkout('pc-plan');
      closeAll();
      S.active.exercises[0].sets[0].r = '8';
      S.active.exercises[0].sets[0].done = true;
      startTimer(60);
    });
    const activeId = await pc.evaluate(() => S.active.syncId);
    assert.equal(await pc.evaluate(() => cbPush(true)), true);
    assert.equal(await phone.evaluate(() => pullForTest()), true);
    const continued = await phone.evaluate(() => ({
      id: S.active.syncId, done: !!S.active.exercises[0].sets[0].done,
      rest: S.active.restState.t, deleted: !S.routines.some(r => r.id === 'phone-plan')
    }));
    assert.deepEqual(continued, {id: activeId, done: true, rest: 60, deleted: true});
    await phone.evaluate(() => { S.active.exercises[0].sets.splice(1); finishWorkout(); closeAll(); });
    assert.equal(await phone.evaluate(() => cbPush(true)), true);
    await pc.evaluate(() => { closeAll(); document.activeElement?.blur(); });
    assert.equal(await pc.evaluate(() => pullForTest()), true);
    assert.deepEqual(await pc.evaluate(id => ({active: S.active, copies: S.history.filter(w => w.id === id).length}), activeId), {active: null, copies: 1});

    const gif = 'data:image/gif;base64,' + 'A'.repeat(660000);
    await pc.evaluate(async ({name, gif}) => {
      await exmPut(norm(name), gif);
      await cpWritePhoto(await cpBase(), S.exerciseMedia[exerciseKey(name)], gif);
      clearTimeout(cpT);
    }, {name, gif});
    assert.equal(await pc.evaluate(() => cbPush(true)), true);
    assert.equal(await phone.evaluate(() => pullForTest()), true);
    await phone.waitForFunction(({name, length}) => exMediaImg(name).length === length, {name, length: gif.length});
    assert.equal(await phone.evaluate(name => strHash(exMediaImg(name)), name), await pc.evaluate(name => strHash(exMediaImg(name)), name));
    assert.equal(await pc.evaluate(async name => {
      const id = S.exerciseMedia[exerciseKey(name)];
      return (await phBackupData())[id] === exMediaImg(name);
    }, name), true);

    await pc.evaluate(() => {
      startStretch('p_full'); stGoto(1); stp.paused = 15000; stSave();
      saveSessionState('syncInterval', {t: tmAll()[0], i: 0, t0: Date.now(), end: Date.now() + 19000, paused: 19000});
    });
    assert.equal(await pc.evaluate(() => cbPush(true)), true);
    assert.equal(await phone.evaluate(() => pullForTest()), true);
    assert.deepEqual(await phone.evaluate(() => {
      stRestore(S.syncStretch);
      return {step: stp.i, stretchPaused: stp.paused, intervalPaused: S.syncInterval.paused};
    }), {step: 1, stretchPaused: 15000, intervalPaused: 19000});
    await phone.evaluate(() => {
      stopStretch(); startTimerRun('', S.syncInterval);
      if (tmp.paused !== 19000) throw Error('Interval did not resume');
      closeAll();
    });
    assert.equal(await phone.evaluate(() => cbPush(true)), true);
    await pc.evaluate(() => { closeAll(); document.activeElement?.blur(); });
    await pc.evaluate(() => pullForTest());
    assert.deepEqual(await pc.evaluate(() => [S.syncStretch, S.syncInterval]), [null, null]);

    const wallets = await pc.evaluate(() => {
      const base = {settings: {unit: 'lb'}, gold: 100};
      const one = {...base, gold: 130, gk: {reward: 30}};
      const two = {...base, gold: 140, gk: {reward: 30, second: 10}};
      return [reconcileAccount(base, one, two).gold,
        reconcileAccount(base, {...one, gk: {first: 30}}, two).gold];
    });
    assert.deepEqual(wallets, [140, 170]);

    const guild = 'TEST01', memberPath = `guilds/${guild}/m/test-account`;
    records.set(`guilds/${guild}`, {name: 'Guilde test', owner: 'test-account'});
    records.set(memberPath, {n: 'Test'});
    const readGuild = page => page.evaluate(async guild => {
      const ref = fbDb().collection('guilds').doc(guild).collection('m').doc('test-account');
      const snap = await ref.get();
      S.guild = {id: guild, me: 'test-account', mem: gldMemOf([{id: 'test-account', data: snap.data}], [], '')};
      firebase.auth = () => ({currentUser: {uid: 'test-account'}});
      firebase.apps = [{}];
      gldWatch = () => {};
      return gcMsgs().filter(m => m.me && !m.sys).map(m => ({text: m.x, key: m.k}));
    }, guild);
    await Promise.all([pc, phone].map((page, i) => page.evaluate(([guild, text]) => gcPost(guild, 'test-account', text), [guild, ['Depuis le Web', 'Depuis le cell'][i]])));
    const [onPc, onPhone] = await Promise.all([readGuild(pc), readGuild(phone)]);
    assert.deepEqual(onPc, onPhone);
    assert.deepEqual(onPhone.map(m => m.text).sort(), ['Depuis le Web', 'Depuis le cell']);
    await Promise.all([pc, phone].map(page => page.evaluate(key => gcReact(key, 1), onPc[0].key)));
    await pc.evaluate(() => gldSync(true));
    assert.equal(records.get(memberPath).cr?.[0]?.e, 1);
    assert.equal(records.get(memberPath).cm?.length, 2);
    await phone.evaluate(async () => {
      window.rejectGuildTimestamp = true;
      await gldSync(true);
      window.rejectGuildTimestamp = false;
    });
    assert.equal(await phone.evaluate(() => window.fsNoTs), 1);
    assert.equal(records.get(memberPath).cr?.[0]?.e, 1);
    assert.equal(records.get(memberPath).cm?.length, 2);
    await readGuild(phone);
    assert.equal(await phone.evaluate(key => gcRxOf()[key].me, onPc[0].key), 1);
    await phone.evaluate(key => gcReact(key, 1), onPc[0].key);
    assert.equal(records.get(memberPath).cr?.[0]?.e, 1);
    await Promise.all([pc, phone].map(page => page.evaluate(key => gcReact(key, 1, true), onPc[0].key)));
    await phone.evaluate(() => gldSync(true));
    await readGuild(pc);
    assert.equal(await pc.evaluate(key => gcRxOf()[key]?.me, onPc[0].key), undefined);
    assert.equal(await pc.evaluate(() => 'cm' in accountSnapshot().guild.mem[0]), false);
    await Promise.all([pc, phone].map(page => page.evaluate(() => { S.guild = null; firebase.apps = []; })));

    const last = records.get(metaPath);
    hooks.race = () => records.set(metaPath, {...last, h: 'concurrent-revision'});
    assert.equal(await pc.evaluate(() => cbPush(true)), false);
    assert.equal(records.get(metaPath).h, 'concurrent-revision');
    console.log('Deux appareils : carnet, progression, séances, photos, messages du raid et ajout/retrait de réactions');
  } finally {
    await Promise.all([pc.close(), phone.close()]);
  }
}

async function auditRaidBalance(browser) {
  const page = await browser.newPage({viewport: {width: 390, height: 844}, timezoneId: 'America/Toronto'});
  await page.clock.setFixedTime(new Date('2026-12-07T18:00:00Z'));
  try {
    await page.route(/^https:\/\//, route => route.abort());
    await page.goto(process.argv[2] || 'http://localhost:8770/');
    const first = await page.evaluate(() => {
      obClose(); closeAll();
      Object.assign(S.settings, {game: true, sound: false, lang: 'fr', onboarded: true, obAsk: true, seenVer: APP_VERSION});
      const wk = wkKey(new Date());
      S.guild = {id: 'raid-test', name: 'Guilde test', me: 'leader', mem: [
        {uid: 'leader', rk: wk, rp: 2273}, {uid: 'ally', n: 'Allié', rk: wk, rp: 0}, {uid: 'third', n: 'Troisième', rk: wk, rp: 0}
      ]};
      S.raidW = {[wk]: {rulesVersion: 'v9_233', log: [{k: 'g1', d: 2273, t: Date.now() - 1000}], b: [], g: {}}};
      S.raBon = {wk, n: 100};
      Math.random = () => .99;
      setRoot('guild'); go('graid');
      const st = raidState(wk);
      const old = raidProgress('2026-11-30', [{r: 2273}, {r: 0}]);
      return {credited: st.tot, goal: st.goal, done: st.done, old: old.tot, oldGoal: old.goal, crit: raCritMult(5, wk), oldCrit: raCritMult(5, '2026-11-30')};
    });
    assert.deepEqual(first, {credited: 1800, goal: 3000, done: false, old: 2273, oldGoal: 3000, crit: 1.5, oldCrit: 2});
    assert.match(await page.locator('.rdcap').textContent(), /473 dégâts en réserve/);
    await page.locator('[data-act="ra-atk"][data-k="g1"]').click();
    await page.locator('[data-act="ra-atk"][data-k="rf"]').click();
    const after = await page.evaluate(() => {
      const wk = wkKey(new Date()), alone = raidState(wk);
      const pts = [0, 1, 100, 410, 1000].map(damage => {
        const st = raidProgress(wk, [{r: 2400}, {r: 410}, {r: damage}]);
        return st.goal - st.tot;
      });
      S.guild.mem[1].rp = 400;
      const duo = raidState(wk);
      return {alone: alone.tot, reserve: alone.rows[0].r - alone.rows[0].e, rally: alone.team, duo: duo.tot, pts};
    });
    assert.equal(after.alone, 1800);
    assert.ok(after.reserve > 473);
    assert.equal(after.rally, .05);
    assert.equal(after.duo, 2600);
    assert.ok(after.pts.every((hp, i) => i === 0 || hp <= after.pts[i - 1]));
    const win = await page.evaluate(() => {
      const wk = wkKey(new Date()), current = S.raidW[wk];
      S.guild.mem[0].rp = 2600;
      S.guild.me = 'ally';
      current.log = [{k: 'g1', d: 599, t: Date.now() - 1000}];
      const before = raidState(wk);
      raAttack('g1');
      const after = raidState(wk);
      return {before: before.goal - before.tot, won: after.done, finisher: after.killer?.id};
    });
    assert.deepEqual(win, {before: 2, won: true, finisher: 'ally'});
    console.log('Raid : continuité de la semaine en cours, réserve, renfort, arrivée d’un joueur et coup de grâce');
  } finally {
    await page.close();
  }
}

/* Conflit de synchro : l'appareil resté en retard ne doit plus écraser en silence ce qui a changé ailleurs.
   Vidéo d'exercice : le lien survit à la synchro, au rechargement et au changement de langue. */
async function conflictBetweenDevices(browser) {
  const records = new Map(), metaPath = 'private/test-account';
  const url = process.argv[2] || 'http://localhost:8770/';
  const pc = await browser.newPage({serviceWorkers: 'block'});
  const phone = await browser.newPage({serviceWorkers: 'block', viewport: {width: 390, height: 844}});
  const bench = 'Développé couché (Barre)', video = 'https://youtu.be/runelift-bench';
  const errors = [];
  for (const page of [pc, phone]) page.on('pageerror', error => errors.push(error.message));
  /* Attendre qu'aucun envoi automatique ne tourne : sinon cbSyncBackup rend false tout de suite (cause du test instable). */
  const pull = async page => { await page.waitForFunction(() => !cbBusy); return page.evaluate(() => { closeAll(); document.activeElement?.blur(); return pullForTest(); }); };
  /* « Garder … » lance un envoi asynchrone en plusieurs étapes (lecture, fusion, phPut, transaction). Pendant qu'il tourne,
     S.cb.conflict est déjà effacé alors que hash et rh valent encore l'ancienne révision (égales entre elles) : attendre
     seulement « pas de conflit et hash === rh » laissait l'autre appareil relire le cloud avant l'envoi (vraie cause de
     l'instabilité en CI, reproduite à 8 échecs sur 12 avec le processeur ralenti ×6). On attend donc la fin réelle :
     plus d'envoi en cours et une révision nouvelle, puis on vérifie que le cloud contient exactement cette version. */
  const keep = async (page, side) => {
    const rh0 = await page.evaluate(() => S.cb.rh);
    await page.locator(`.modal [data-act="cb-keep"][data-v="${side}"]`).click();
    await page.waitForFunction(rh0 => !cbBusy && !S.cb.conflict && S.cb.hash && S.cb.hash === S.cb.rh && S.cb.rh !== rh0, rh0);
    assert.equal(records.get(metaPath)?.h, await page.evaluate(() => S.cb.hash), `« Garder ${side === 'here' ? 'cet appareil' : 'le cloud'} » : le cloud contient la version retenue`);
  };
  try {
    await connectDevices([pc, phone], records, url);
    await pc.evaluate(bench => {
      S.settings.lang = 'fr';
      S.routines = [{id: 'r1', name: 'Jambes', exercises: [{name: bench, sets: 1, reps: '8', weight: 100}]}];
      save(); clearTimeout(cbT);
    }, bench);
    assert.equal(await pc.evaluate(() => cbPush(true)), true);
    assert.equal(await pull(phone), true);
    assert.equal(await phone.evaluate(() => S.routines[0].name), 'Jambes');

    /* Vidéo ajoutée par l'écran de l'exercice, en français, sur l'ordinateur. */
    await pc.evaluate(bench => { closeAll(); openExo(bench); }, bench);
    await pc.locator('#exmyt').fill(video);
    await pc.locator('[data-act="exm-yt"]').click();
    assert.deepEqual(await pc.evaluate(() => ({...S.exYt})), {'lib:0025': video});
    await pc.evaluate(() => { closeAll(); clearTimeout(cbT); });

    /* Le téléphone (en retard) change le nom de la routine et ajoute une note, sans synchroniser. */
    await phone.evaluate(() => { S.routines[0].name = 'Jambes (vieux brouillon)'; S.exNotes = {squat: 'Note du téléphone'}; save(); clearTimeout(cbT); });
    await phone.waitForTimeout(30);
    /* Puis l'ordinateur change le même nom, plus tard, et envoie. */
    await pc.evaluate(() => { S.routines[0].name = 'Jambes B (récent)'; save(); clearTimeout(cbT); });
    assert.equal(await pc.evaluate(() => cbPush(true)), true);
    const cloudBefore = JSON.stringify(records.get(metaPath));

    /* Au retour sur le téléphone : rien n'est écrasé, la fenêtre montre les deux dates. */
    assert.equal(await pull(phone), false);
    assert.equal(await phone.evaluate(() => cbPush(true)), false, 'aucun envoi tant que le conflit n’est pas réglé');
    assert.equal(JSON.stringify(records.get(metaPath)), cloudBefore, 'cloud intact');
    assert.equal(await phone.evaluate(() => S.routines[0].name), 'Jambes (vieux brouillon)', 'cet appareil intact');
    await phone.locator('.modal [data-act="cb-keep"][data-v="there"]').waitFor();
    const shown = await phone.evaluate(() => {
      const k = S.cb.conflict, box = side => document.querySelector(`.modal .cbcf[data-side="${side}"]`).textContent;
      return {here: box('here'), there: box('there'), local: cbWhen(k.local), cloud: cbWhen(k.cloud),
        list: document.querySelector('.modal ul').textContent, localFirst: k.local < Date.parse(k.cloud)};
    });
    assert.ok(shown.localFirst);
    assert.ok(shown.here.includes(shown.local) && !/plus récent/.test(shown.here), shown.here);
    assert.ok(shown.there.includes(shown.cloud) && /plus récent/.test(shown.there), shown.there);
    assert.match(shown.list, /Routines : Jambes/);
    assert.doesNotMatch(shown.list, /Vidéos|Notes/, 'ce qui n’a changé que d’un côté ne compte pas');

    /* « Décider plus tard » : la fenêtre ne revient pas pour la même version, la carte de Réglages propose le choix. */
    await phone.locator('.modal [data-act="cb-later"]').click();
    assert.equal(await pull(phone), false);
    await phone.waitForTimeout(50);
    assert.equal(await phone.evaluate(() => modals.length), 0);
    assert.match(await phone.evaluate(() => cbCard()), /data-act="cb-conflict"/);
    await phone.evaluate(() => fakeAct('cb-conflict'));

    /* « Garder le cloud » : le nom récent revient, la note du téléphone et la vidéo de l'ordinateur sont gardées. */
    await keep(phone, 'there');
    assert.deepEqual(await phone.evaluate(bench => {
      S.settings.lang = 'en';
      return {name: S.routines[0].name, note: S.exNotes.squat, fr: exYt(bench), en: exYt(exerciseLabel(bench)), label: exerciseLabel(bench)};
    }, bench), {name: 'Jambes B (récent)', note: 'Note du téléphone', fr: video, en: video, label: 'Bench Press (Barbell)'});
    assert.equal(await pull(pc), true);
    assert.deepEqual(await pc.evaluate(() => [S.routines[0].name, S.exNotes.squat]), ['Jambes B (récent)', 'Note du téléphone']);

    /* « Garder cet appareil » : c'est la version du téléphone qui part dans le cloud. */
    await pc.evaluate(() => { S.settings.theme = 'rouge'; save(); clearTimeout(cbT); });
    assert.equal(await pc.evaluate(() => cbPush(true)), true);
    await phone.evaluate(() => { S.settings.theme = 'menthe'; save(); clearTimeout(cbT); });
    assert.equal(await pull(phone), false);
    await keep(phone, 'here');
    assert.equal(await pull(pc), true);
    assert.deepEqual(await Promise.all([pc, phone].map(page => page.evaluate(() => S.settings.theme))), ['menthe', 'menthe']);

    /* Vidéo : écrite dans le stockage local, puis retirée partout quand on l'efface. */
    assert.equal(await phone.evaluate(() => { saveLocalNow(); return JSON.parse(localStorage.getItem(KEY)).exYt['lib:0025']; }), video);
    await pc.evaluate(bench => { closeAll(); openExo(bench); }, bench);
    await pc.locator('#exmyt').fill('');
    await pc.locator('[data-act="exm-yt"]').click();
    await pc.evaluate(() => { closeAll(); clearTimeout(cbT); });
    assert.equal(await pc.evaluate(() => cbPush(true)), true);
    assert.equal(await pull(phone), true);
    assert.equal(await phone.evaluate(bench => exYt(bench), bench), '');

    /* Lien collé puis fiche fermée sans toucher OK : il est quand même gardé. */
    await pc.evaluate(bench => { closeAll(); openExo(bench); }, bench);
    await pc.locator('#exmyt').fill(video);
    await pc.locator('#exmyt').dispatchEvent('change');
    await pc.evaluate(() => closeAll());
    assert.equal(await pc.evaluate(bench => exYt(bench), bench), video);
    /* Et toujours là après avoir fermé et rouvert l'appli. */
    await pc.evaluate(() => saveLocalNow());
    await pc.reload();
    assert.equal(await pc.evaluate(bench => { obClose(); closeAll(); return exYt(bench); }, bench), video);
    assert.deepEqual(errors, []);
    console.log('Conflit de synchro : deux dates, choix de la version, rien d’écrasé avant ; vidéo d’exercice gardée (synchro, rechargement, langue)');
  } finally {
    await Promise.all([pc.close(), phone.close()]);
  }
}

(async () => {
  const browser = await chromium.launch();
  try {
    await auditRaidBalance(browser);
    for (const lang of ['fr', 'en']) await audit(browser, lang);
    await syncBetweenDevices(browser);
    await conflictBetweenDevices(browser);
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
