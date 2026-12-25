const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {APP_VERSION} = require('../runelift-config');

/* Synchro en direct entre deux appareils du même compte (fausse base Firestore partagée, avec écoute). Une série cochée sur l'un apparaît sur l'autre
   en quelques secondes, dans les deux sens, sans rien perdre ; budget Firebase : rien de plus pour un compte sur un seul appareil, aucune écriture
   quand personne ne touche à rien, écoute coupée quand l'écran est caché.   Usage : node tests/direct-browser.js http://localhost:8770/ */
(async () => {
  const browser = await chromium.launch(), url = process.argv[2] || 'http://localhost:8770/', records = new Map(), subs = [], n = {r: 0, w: 0, sub: 0}, errors = [];
  const tell = path => subs.filter(s => s.path === path && s.on).forEach(s => s.page.evaluate(([i, d]) => window.__snap(i, d), [s.i, records.get(path) || null]).catch(() => {}));
  const appareil = async (multi) => {
    const c = await browser.newContext({viewport: {width: 390, height: 844}, serviceWorkers: 'block'}), page = await c.newPage(); page.on('pageerror', e => errors.push(e.message)); page.on('dialog', d => d.accept());
    await page.route(/^https:\/\//, r => r.abort());
    await page.exposeFunction('__read', path => { if (path.startsWith('private/')) n.r++; /* seulement le carnet : d'autres parties de l'appli lisent une fois à l'ouverture */ return records.get(path) || null; });
    await page.exposeFunction('__commit', (expected, writes) => { if (expected && JSON.stringify(records.get(expected.path) || null) !== expected.data) return false; const ch = new Set();
      for (const {path, value, merge} of writes) { n.w++; const old = records.get(path) || {}, next = merge ? {...old, ...value} : value; /* comme Firestore : une carte (lv) se fusionne clé par clé */ if (merge) for (const k of Object.keys(value)) if (value[k] && typeof value[k] === 'object' && !Array.isArray(value[k]) && old[k] && typeof old[k] === 'object') next[k] = {...old[k], ...value[k]}; records.set(path, next); ch.add(path); } ch.forEach(tell); return true; });
    await page.exposeFunction('__sub', (path, i) => { n.sub++; const s = {path, i, page, on: true}; subs.push(s); if (records.has(path)) { n.r++; setTimeout(() => tell(path), 30); } });
    await page.exposeFunction('__unsub', i => { subs.filter(s => s.page === page && s.i === i).forEach(s => { s.on = false; }); });
    await page.addInitScript(v => { if (!localStorage.getItem('carnet-muscu-v1')) localStorage.setItem('carnet-muscu-v1', JSON.stringify({settings: {onboarded: true, game: false, lang: 'fr', unit: 'kg', seenVer: v, newsDay: '2099-01-01', obAsk: true, tour: {main: 1, wo: 1}, name: 'Test', sfx: false, sound: false, hcons: '2026-12-23'}, history: [],
      routines: [{id: 'r1', name: 'Jour A', exercises: [{name: 'Squat (Barre)', sets: 4, reps: '5', weight: 60}]}], cb: {on: true}})); }, APP_VERSION);
    await page.goto(url); await page.waitForFunction(() => window.rlBoot);
    await page.evaluate(() => { closeAll(); const cbs = {}; let k = 0; window.__snap = (i, d) => { if (cbs[i]) cbs[i]({exists: !!d, data: () => d, metadata: {}}); };
      const doc = path => ({path, collection: name => ({doc: id => doc(path + '/' + name + '/' + id)}), get: async () => { const d = await __read(path); return {exists: !!d, data: () => d}; },
        set: async (value, o) => { await __commit(null, [{path, value, merge: !!(o && o.merge)}]); }, onSnapshot: ok => { const i = ++k; cbs[i] = ok; __sub(path, i); return () => { delete cbs[i]; __unsub(i); }; }});
      const db = {collection: name => ({doc: id => doc(name + '/' + id)}), runTransaction: async run => { for (let t = 0; t < 3; t++) { const writes = []; let expected;
        await run({get: async ref => { const s = await ref.get(); expected = {path: ref.path, data: JSON.stringify(s.exists ? s.data() : null)}; return s; }, set: (ref, value, o) => writes.push({path: ref.path, value, merge: !!(o && o.merge)})}); if (await __commit(expected, writes)) return; } throw Error('backup-changed'); }};
      window.firebase = {firestore: Object.assign(() => db, {FieldValue: {}}), auth: () => ({currentUser: {uid: 'moi'}}), apps: [1]}; fbSignIn = async () => ({uid: 'moi'}); cpSync = cpPull = async () => {}; });
    return page;
  };
  const ecoutes = () => subs.filter(s => s.on).length;
  /* 1. Un seul appareil : la sauvegarde marche, sans écoute ni présence */
  const A = await appareil(); assert.equal(await A.evaluate(() => cbPush(true)), true); await A.waitForTimeout(600);
  assert.equal(n.sub, 0, 'un compte sur un seul appareil n\'écoute rien'); assert.ok(!('lv' in records.get('private/moi')));
  assert.equal(await A.evaluate(() => { save(); return cbT != null && !cbFast(); }), true);
  /* 2. Un deuxième appareil arrive : les deux se mettent à écouter */
  const B = await appareil(); await B.evaluate(() => cbAutoPull()); await B.evaluate(() => { S.settings.name = 'Moi'; return cbPush(true); }); await A.evaluate(() => cbAutoPull());
  await A.waitForFunction(() => cbLiveOff && cbFast(), null, {timeout: 8000}); await B.waitForFunction(() => cbLiveOff && cbFast(), null, {timeout: 8000}); assert.equal(ecoutes(), 2);
  /* 3. Série cochée sur A : cochée à l'écran de B en moins de 4 s */
  await A.evaluate(() => { startWorkout('r1'); save(); }); await B.waitForFunction(() => S.active, null, {timeout: 6000}); await B.evaluate(() => { closeAll(); openWorkout(); render(); });
  const vu = (P, s) => P.waitForFunction(s => { const b = document.querySelector(`.check[data-act="done"][data-e="0"][data-s="${s}"]`); return b && b.closest('.done') && S.active.exercises[0].sets[s].done; }, s, {timeout: 6000});
  let t = Date.now(); await A.evaluate(() => fakeAct('done', {e: 0, s: 0})); await vu(B, 0); const d1 = Date.now() - t; assert.ok(d1 < 4000, 'A vers B : ' + d1 + ' ms');
  /* 4. Dans l'autre sens, puis les deux presque en même temps : rien ne se perd */
  await A.evaluate(() => { closeAll(); openWorkout(); render(); }); t = Date.now(); await B.evaluate(() => fakeAct('done', {e: 0, s: 1})); await vu(A, 1); const d2 = Date.now() - t; assert.ok(d2 < 4000, 'B vers A : ' + d2 + ' ms');
  await A.evaluate(() => fakeAct('done', {e: 0, s: 2})); await B.evaluate(() => fakeAct('done', {e: 0, s: 3}));
  for (const P of [A, B]) await P.waitForFunction(() => S.active.exercises[0].sets.every(s => s.done), null, {timeout: 12000});
  /* 5. Séance terminée sur A : elle se ferme sur B, une seule séance dans l'historique des deux */
  await A.evaluate(() => { closeAll(); sayYes(() => fakeAct('finish', {})); closeAll(); }); await B.waitForFunction(() => !S.active && S.history.length === 1, null, {timeout: 8000}); assert.equal(await A.evaluate(() => S.history.length), 1);
  /* 6. Personne ne touche à rien : aucune écriture, aucune lecture */
  await A.waitForTimeout(2500); const w0 = n.w, r0 = n.r; await A.waitForTimeout(3000); assert.deepEqual([n.w - w0, n.r - r0], [0, 0], 'au repos');
  /* 7. Écran caché : écoute coupée ; de retour : elle revient */
  const cache = (P, h) => P.evaluate(h => { Object.defineProperty(document, 'visibilityState', {configurable: true, get: () => h ? 'hidden' : 'visible'}); Object.defineProperty(document, 'hidden', {configurable: true, get: () => h}); document.dispatchEvent(new Event('visibilitychange')); }, h);
  await cache(B, true); await B.waitForTimeout(300); assert.equal(ecoutes(), 1); await cache(B, false); await B.waitForFunction(() => cbLiveOff, null, {timeout: 5000}); assert.equal(ecoutes(), 2);
  assert.deepEqual(errors, []); await browser.close(); console.log(`Synchro en direct entre deux appareils : ${d1} ms puis ${d2} ms ; un seul appareil : rien de plus ; au repos : aucune lecture`);
})().catch(e => { console.error(e); process.exit(1); });
