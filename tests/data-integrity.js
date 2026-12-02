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

async function syncBetweenDevices(browser) {
  const records = new Map();
  const metaPath = 'private/test-account';
  const url = process.argv[2] || 'http://localhost:8770/';
  const pc = await browser.newPage({serviceWorkers: 'block'});
  const phone = await browser.newPage({serviceWorkers: 'block', viewport: {width: 390, height: 844}});
  const name = 'Hack Squat (Machine)';
  let race;
  try {
    for (const page of [pc, phone]) {
      await page.route(/^https:\/\//, route => route.abort());
      page.on('dialog', dialog => dialog.accept());
      await page.exposeFunction('backupRead', path => records.get(path) || null);
      await page.exposeFunction('backupCommit', (expected, writes) => {
        if (race) { race(); race = null; }
        if (JSON.stringify(records.get(metaPath) || null) !== expected) return false;
        for (const {path, value, merge} of writes) {
          records.set(path, merge ? {...records.get(path), ...value} : value);
        }
        return true;
      });
      await page.goto(url);
      await page.evaluate(() => {
        obClose(); closeAll();
        Object.assign(S.settings, {onboarded: true, game: true, seenVer: APP_VERSION, obAsk: true, tour: {main: 1, wo: 1}});
        S.history = []; S.routines = []; S.active = null;
        const doc = path => ({
          path, collection: name => ({doc: id => doc(path + '/' + name + '/' + id)}),
          get: async () => {
            const data = await backupRead(path);
            return {exists: !!data, data: () => data};
          }
        });
        const db = {
          collection: name => ({doc: id => doc(name + '/' + id)}),
          runTransaction: async run => {
            for (let i = 0; i < 2; i++) {
              const writes = [];
              let expected;
              await run({
                get: async ref => { const snap = await ref.get(); expected = JSON.stringify(snap.data()); return snap; },
                set: (ref, value, options) => writes.push({path: ref.path, value, merge: !!options?.merge})
              });
              if (await backupCommit(expected, writes)) return;
            }
            throw Error('Transaction contention');
          }
        };
        window.firebase = {firestore: () => db, auth: () => ({currentUser: null}), apps: []};
        fbSignIn = async () => ({uid: 'test-account'});
        S.cb = {on: true};
      });
    }
    assert.equal(await pc.evaluate(() => cbPush(true)), true);
    assert.equal(await phone.evaluate(() => cbAutoPull()), true);

    await pc.evaluate(() => fakeAct('at-cls', {k: 'g'}));
    await pc.locator('[data-askc="1"]').click();
    const selected = await pc.evaluate(name => {
      shopOpen(); closeAll();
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
    await phone.evaluate(() => cbAutoPull());
    assert.equal(await phone.evaluate(name => sideOf(name), name), null);

    const last = records.get(metaPath);
    race = () => records.set(metaPath, {...last, h: 'concurrent-revision'});
    assert.equal(await pc.evaluate(() => cbPush(true)), false);
    assert.equal(records.get(metaPath).h, 'concurrent-revision');
    console.log('Deux appareils : classe, marchand, charges par côté, changement d’unité et sauvegarde concurrente');
  } finally {
    await Promise.all([pc.close(), phone.close()]);
  }
}

(async () => {
  const browser = await chromium.launch();
  try {
    for (const lang of ['fr', 'en']) await audit(browser, lang);
    await syncBetweenDevices(browser);
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
