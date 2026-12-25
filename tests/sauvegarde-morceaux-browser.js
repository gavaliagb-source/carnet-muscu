const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {APP_VERSION} = require('../runelift-config');

/* Sauvegarde en ligne (audit du 2026-12-25) : seuls les morceaux qui ont changé partent, sur un gros carnet découpé en plusieurs morceaux.
   Après chaque envoi, la sauvegarde relue en entier est exacte (même empreinte, mêmes données). Un deuxième appareil qui vient de lire ne renvoie pas tout.
   Pendant une séance, sans autre appareil ouvert : un envoi au plus toutes les 5 minutes, puis un à la fin. Un carnet envoyé par une version d'avant
   (ancien ordre du texte) n'est pas vu comme modifié.   Usage : node tests/sauvegarde-morceaux-browser.js http://localhost:8770/ */
(async () => {
  const browser = await chromium.launch(), url = process.argv[2] || 'http://localhost:8770/', records = new Map(), errors = []; let log = [];
  const hist = Array.from({length: 260}, (_, i) => ({id: 'h' + i, routineName: 'Jour A', date: new Date(Date.UTC(2025, 0, 1 + i, 17)).toISOString(), duration: 50, exercises: [{name: 'Squat (Barre)', sets: [{w: String(60 + i % 40), r: '5', done: true}, {w: String(62 + i % 40), r: '5', done: true}, {w: String(64 + i % 40), r: '4', done: true}]}, {name: 'Développé couché (Barre)', sets: [{w: '50', r: '8', done: true}, {w: '50', r: '7', done: true}]}]}));
  const appareil = async (vide) => {
    const c = await browser.newContext({viewport: {width: 390, height: 844}, serviceWorkers: 'block'}), page = await c.newPage(); page.on('pageerror', e => errors.push(e.message)); page.on('dialog', d => d.accept());
    await page.route(/^https:\/\//, r => r.abort());
    await page.exposeFunction('__read', path => records.get(path) || null);
    await page.exposeFunction('__commit', (expected, writes) => { if (expected && JSON.stringify(records.get(expected.path) || null) !== expected.data) return false;
      for (const {path, value, merge} of writes) { log.push(path); const old = records.get(path) || {}, next = merge ? {...old, ...value} : value; if (merge) for (const k of Object.keys(value)) if (value[k] && typeof value[k] === 'object' && !Array.isArray(value[k]) && old[k] && typeof old[k] === 'object') next[k] = {...old[k], ...value[k]}; records.set(path, next); } return true; });
    await page.addInitScript(([v, h]) => { if (!localStorage.getItem('carnet-muscu-v1')) localStorage.setItem('carnet-muscu-v1', JSON.stringify({settings: {onboarded: true, game: false, lang: 'fr', unit: 'kg', seenVer: v, newsDay: '2099-01-01', obAsk: true, tour: {main: 1, wo: 1}, name: 'Test', sfx: false, sound: false, hcons: '2026-12-23'}, history: h,
      routines: [{id: 'r1', name: 'Jour A', exercises: [{name: 'Squat (Barre)', sets: 4, reps: '5', weight: 60}]}], cb: {on: true}})); }, [APP_VERSION, vide ? [] : hist]);
    await page.goto(url); await page.waitForFunction(() => window.rlBoot);
    await page.evaluate(() => { closeAll(); CB_CHUNK = 20000;
      /* les visites guidées déjà vues : sinon l'une d'elles démarre toute seule après la séance, note « vue » dans les réglages du compte au milieu d'un envoi,
         et la sauvegarde relue n'est plus la même que l'appareil (échec une fois sur six le 25 déc. 2026) */
      tourStart = () => {}; S.settings.tour = {...(S.settings.tour || {}), ...Object.fromEntries(Object.keys(TOURS).map(k => [k, 1]))};
      const doc = path => ({path, collection: name => ({doc: id => doc(path + '/' + name + '/' + id)}), get: async () => { const d = await __read(path); return {exists: !!d, data: () => d}; },
        set: async (value, o) => { await __commit(null, [{path, value, merge: !!(o && o.merge)}]); }});
      const db = {collection: name => ({doc: id => doc(name + '/' + id)}), runTransaction: async run => { for (let t = 0; t < 3; t++) { const writes = []; let expected;
        await run({get: async ref => { const s = await ref.get(); expected = {path: ref.path, data: JSON.stringify(s.exists ? s.data() : null)}; return s; }, set: (ref, value, o) => writes.push({path: ref.path, value, merge: !!(o && o.merge)})}); if (await __commit(expected, writes)) return; } throw Error('backup-changed'); }};
      window.firebase = {firestore: Object.assign(() => db, {FieldValue: {}}), auth: () => ({currentUser: {uid: 'moi'}}), apps: [1]}; fbSignIn = async () => ({uid: 'moi'}); cpSync = cpPull = async () => {}; gldSync = async () => {}; });
    /* Le carnet doit être au repos avant le premier envoi : dans les premières secondes, l'appli range encore des choses toute seule (réglages par défaut,
       reprises). Un changement pendant un envoi n'est pas une panne (l'appli le renvoie à l'envoi suivant), mais il fausse la comparaison de cet essai :
       échec intermittent sur GitHub le 25 déc. 2026, jamais ici. On attend 1,5 s sans aucun changement. */
    await page.waitForFunction(() => { const b = accountBody(); if (b === window.__b0) return (window.__bn = (window.__bn || 0) + 1) >= 3; window.__b0 = b; window.__bn = 0; return false; }, null, {polling: 500, timeout: 30000});
    return page;
  };
  const envoi = async (P, f) => { log = []; const ok = await P.evaluate(f || (() => cbPush(true))); return {ok, morceaux: log.filter(p => /\/b\/\d+$/.test(p)).length, tete: log.filter(p => p === 'private/moi').length}; };
  /* La sauvegarde relue en entier : même empreinte que la fiche de tête, mêmes données que l'appareil */
  const exacte = async P => { const m = records.get('private/moi'), body = Array.from({length: m.n}, (_, i) => records.get('private/moi/b/' + i).d).join('');
    /* en cas d'écart : on montre l'endroit, pour savoir quel réglage a changé pendant l'envoi */
    const r = await P.evaluate(([b, h]) => { const a = accountBody(); let i = 0; while (i < a.length && a[i] === b[i]) i++; return [strHash(b) === h, b === a, b === a ? '' : `serveur …${b.slice(Math.max(0, i - 120), i + 80)}… appareil …${a.slice(Math.max(0, i - 120), i + 80)}…`]; }, [body, m.h]);
    assert.deepEqual(r.slice(0, 2), [true, true], 'sauvegarde relue : ' + r[2]); return m.n; };
  /* 1. Premier envoi : tout part */
  const A = await appareil(), e1 = await envoi(A); const n = await exacte(A); assert.ok(e1.ok && n >= 6 && e1.morceaux === n, `premier envoi complet (${e1.morceaux}/${n})`);
  /* 2. Rien n'a changé : rien ne part. Une série cochée : seulement la fin du texte */
  assert.equal((await envoi(A, () => cbPush(false))).morceaux, 0);
  const e2 = await envoi(A, () => { startWorkout('r1'); fakeAct('done', {e: 0, s: 0}); return cbPush(true); }); await exacte(A); assert.ok(e2.ok && e2.morceaux >= 1 && e2.morceaux <= 2, 'série cochée : ' + e2.morceaux + ' morceaux sur ' + n);
  /* 3. Pendant la séance, sans autre appareil : pas d'autre envoi avant 5 minutes, même à la mise en veille ; passé 5 minutes, ça repart */
  log = []; assert.equal(await A.evaluate(() => { fakeAct('done', {e: 0, s: 1}); return cbSlow(); }), true);
  await A.evaluate(() => { Object.defineProperty(document, 'visibilityState', {configurable: true, get: () => 'hidden'}); document.dispatchEvent(new Event('visibilitychange')); Object.defineProperty(document, 'visibilityState', {configurable: true, get: () => 'visible'}); });
  await A.waitForTimeout(700); assert.equal(log.length, 0, 'aucun envoi pendant la séance');
  assert.equal(await A.evaluate(() => { cbSentAt = Date.now() - 301000; return cbSlow(); }), false);
  /* 4. Séance terminée : l'envoi part tout seul en quelques secondes, et l'historique plus long ne renvoie pas le début du carnet */
  log = []; await A.evaluate(() => { closeAll(); sayYes(() => fakeAct('finish', {})); closeAll(); });
  await A.waitForFunction(() => cbClean(CB()), null, {timeout: 15000}); const e4 = log.filter(p => /\/b\/\d+$/.test(p)).length; await exacte(A); assert.ok(e4 >= 1 && e4 < n, 'fin de séance : ' + e4 + ' morceaux sur ' + n);
  /* 5. Un deuxième appareil lit tout, change un réglage : il ne renvoie pas le carnet au complet */
  const B = await appareil(true); log = []; await B.evaluate(() => cbAutoPull()); assert.equal(await B.evaluate(() => S.history.length), 261);
  await B.evaluate(() => cbPush(true)); const n5 = await exacte(B);
  const e5 = await envoi(B, () => { S.settings.rest = 95; save(); return cbPush(true); }); await exacte(B); assert.ok(e5.ok && e5.morceaux >= 1 && e5.morceaux <= 3, 'réglage sur le 2e appareil : ' + e5.morceaux + ' morceaux sur ' + n5);
  /* 6. Le premier appareil relit, puis envoie un autre changement : toujours peu de morceaux, sauvegarde exacte */
  await A.evaluate(() => cbAutoPull()); assert.equal(await A.evaluate(() => S.settings.rest), 95);
  const e6 = await envoi(A, () => { S.settings.rest = 100; save(); return cbPush(true); }); await exacte(A); assert.ok(e6.ok && e6.morceaux <= 3, 'retour sur le 1er appareil : ' + e6.morceaux);
  /* 7. Carnet envoyé par une version d'avant (ancien ordre du texte) : pas vu comme modifié, donc ni envoi inutile ni faux conflit */
  assert.deepEqual(await A.evaluate(() => { const c = CB(), keep = {...c}; c.hash = strHash(JSON.stringify(accountSnapshot())); delete c.ps; const a = cbClean(c); S.settings.rest = 101; const b = cbClean(c); S.settings.rest = 100; Object.assign(c, keep); return [a, b]; }), [true, false]);
  /* 8. Gros carnet et empreintes inconnues : l'appli regarde d'abord ce que le serveur a déjà ; vraiment trop de changements : message clair, rien d'abîmé */
  const e8 = await envoi(A, () => { CB_TX_MAX = 3; delete CB().ps; S.settings.rest = 102; save(); return cbPush(true); }); await exacte(A); assert.ok(e8.ok && e8.morceaux <= 3, 'empreintes apprises du serveur : ' + e8.morceaux);
  const e9 = await envoi(A, () => { CB_TX_MAX = 0; S.settings.rest = 103; save(); return cbPush(true).then(ok => [ok, CB().err]); }); assert.equal(e9.ok[0], false); assert.match(e9.ok[1], /trop grosse/); assert.equal(e9.morceaux + e9.tete, 0);
  await A.evaluate(() => { CB_TX_MAX = 13; return cbPush(true); }); await exacte(A);
  assert.deepEqual(errors, []); await browser.close(); console.log(`Sauvegarde par morceaux : ${n} morceaux au premier envoi, ${e2.morceaux} pour une série, ${e4} à la fin de la séance, ${e5.morceaux} depuis un 2e appareil ; relue exacte à chaque fois`);
})().catch(e => { console.error(e); process.exit(1); });
