const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {APP_VERSION} = require('../runelift-config');
/* Deux téléphones, une fausse base commune : peu importe comment un ami prend ma séance, il reçoit tout pareil sauf les charges (copie-seance.js).
   Aussi : renommer un exercice créé garde historique, note, photo et vidéo ; photo d'étirement gardée quand on change de langue. */
const PX = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAIAAAACUFjqAAAAEklEQVR4nGP8z4APMOGVHbHSAEEsAROxCnMTAAAAAElFTkSuQmCC';
(async () => {
  const b = await chromium.launch(), url = process.argv[2] || 'http://localhost:8770/', DB = new Map(), errs = []; let writes = 0;
  const phone = async (name, lang, data) => {
    const p = await (await b.newContext({viewport: {width: 390, height: 844}, serviceWorkers: 'block'})).newPage(); p.setDefaultTimeout(9000); p.on('pageerror', e => errs.push(name + ' ' + e.message)); p.on('dialog', d => d.accept());
    await p.route(/^https:\/\//, r => r.abort());
    await p.exposeFunction('__get', k => DB.get(k) || null); await p.exposeFunction('__set', (k, v) => { writes++; DB.set(k, v); });
    await p.addInitScript(([v, name, lang, data]) => { if (!localStorage.getItem('carnet-muscu-v1')) localStorage.setItem('carnet-muscu-v1', JSON.stringify({settings: {onboarded: true, game: false, lang, unit: 'lb', seenVer: v, newsDay: '2099-01-01', obAsk: true, tour: {main: 1, wo: 1}, name, sfx: false, sound: false, stPrep: 3, ugcOk: '2026-12-01', goShare: true, fr: {fb: true, on: true, list: [{c: 'fb:ami', n: 'Ami'}]}}, history: [], routines: [], ...data})); }, [APP_VERSION, name, lang, data]);
    await p.goto(url); await p.waitForFunction(() => window.rlBoot && typeof sessTick === 'function');
    await p.evaluate(name => { closeAll(); const doc = k => ({path: k, collection: n => ({doc: i => doc(k + '/' + n + '/' + i)}), get: async () => { const d = await __get(k); return {exists: !!d, data: () => d}; }, set: async v => { await __set(k, JSON.parse(JSON.stringify(v))); }, onSnapshot: () => () => {}});
      const db = {collection: n => ({doc: i => doc(n + '/' + i)})}; window.firebase = {apps: [1], auth: () => ({currentUser: {uid: name}}), firestore: Object.assign(() => db, {FieldValue: {serverTimestamp: () => 1}})}; fbSignIn = async () => ({uid: name}); fbLoad = async () => {}; frQueue = () => {}; fbPublish = async () => {}; }, name);
    return p;
  };
  try {
    const st = {id: 'sx', n: ['Mobilité du soir', 'Evening mobility'], items: [
      {n: ['Ouverture maison', 'Home opener'], k: 'hold', sec: 45, sides: true, sets: 2, note: 'Respire lentement', yt: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', ts: 62},
      {n: ['Image du web', 'Web picture'], k: 'reps', reps: '8', hold: 3, img: 'https://upload.wikimedia.org/a/b.gif'},
      {n: ['Genou vers la poitrine', 'Knee to chest'], lib: 'Knee-to-Chest Stretch', k: 'hold', sec: 30, sides: true},
      {n: ['Mon étirement wger', 'My wger stretch'], k: 'hold', sec: 20, wg: 'mon etirement wger'}]};
    const A = await phone('Moi', 'fr', {stretches: [st], wgImg: {'mon etirement wger': {u: 'https://wger.de/media/x.png', a: 'Zoé'}},
      custom: [{name: 'Presse du garage', p: ['quads'], s: ['glutes'], eq: 'leverage machine', en: 'Garage press', df: 'Pousse.', de: 'Push.', wg: 'https://wger.de/media/p.png', wa: 'Max'}], links: {'presse du garage': 'c_presse-du-garage'},
      exNotes: {'presse du garage': 'Siège au cran 4'}, exNotesV: 1, exYt: {'presse du garage': 'https://youtu.be/abcdefghijk'}, uni: {'presse du garage': {on: 1, r: 45}},
      history: [{id: 'h0', date: '2026-12-01T12:00:00Z', routineName: 'Jambes', duration: 40, exercises: [{name: 'Presse du garage', sets: [{w: 200, r: 8, done: true}]}]}],
      routines: [{id: 'r1', name: 'Jambes', folder: 'Mes routines', exercises: [{name: 'Presse du garage', sets: 2, reps: '8-10', weight: 225, rest: 200, ss: 'A', sl: [{w: 95, r: '12', t: 'W'}, {w: 225, r: '8-10'}, {w: 225, r: '6-8', t: 'D'}]}, {name: 'Squat (Barre)', sets: 2, reps: '5', weight: 315, rest: 150, ss: 'A'}]}]});
    const B = await phone('Ami', 'en', {history: [{id: 'b0', date: '2026-12-02T12:00:00Z', routineName: 'Legs', duration: 40, exercises: [{name: 'Squat (Barre)', sets: [{w: 135, r: 5, done: true}]}]}]});
    await A.evaluate(px => exmPut('Ouverture maison', px), PX); await A.evaluate(px => exmPut('Presse du garage', px), PX);

    /* 1. Étirements en direct : la question sur mes notes et photos, puis la copie complète */
    await A.evaluate(() => { startStretchObj(S.stretches[0]); }); await A.evaluate(() => sessTick()); await A.waitForSelector('#shpers'); assert.match(await A.locator('#shpers').innerText(), /sans tes charges/);
    await A.click('#shpers [data-v="1"]'); await A.waitForFunction(() => sessSh() && sessL.k.endsWith('true]')); assert.equal(await A.evaluate(() => S.settings.shPers), true);
    const live = await A.evaluate(() => JSON.parse(JSON.stringify(liveState()))); assert.match(live.sh, /^[A-Za-z0-9]{8}$/); assert.ok(Object.keys(live).length <= 10, 'règle Firestore : 10 champs au plus');
    const n0 = writes; await A.evaluate(() => { sessL.at = 0; return sessTick(); }); assert.equal(writes, n0, 'rien n’est réécrit sans changement');
    const setLive = v => B.evaluate(v => { frLiveX['fb:ami'] = liveIn({v, up: new Date().toISOString()}); frData['fb:ami'] = {d: safeCard({name: 'Moi', s: []})}; }, v);
    await setLive(live); await B.evaluate(() => frStJoin('fb:ami')); await B.waitForFunction(() => stp && !stp.done && exMediaImg('Ouverture maison'));
    const got = await B.evaluate(() => stp.rt.items.map(it => ({n: it.n, k: it.k, sec: it.sec, sets: it.sets, sides: it.sides, reps: it.reps, hold: it.hold, note: it.note, yt: it.yt, ts: it.ts, img: stItBig(it).slice(0, 40), v: stItBig(it) !== ''})));
    const src = await A.evaluate(() => stp.rt.items.map(it => ({n: it.n, k: it.k, sec: it.sec, sets: it.sets, sides: it.sides, reps: it.reps, hold: it.hold, note: it.note, yt: it.yt, ts: it.ts, img: stItBig(it).slice(0, 40), v: stItBig(it) !== ''})));
    got.forEach((g, i) => { for (const k of ['n', 'k', 'sets', 'reps', 'hold', 'note', 'yt', 'ts', 'v']) assert.deepEqual(g[k], src[i][k], `étirement ${i + 1}, ${k}`); assert.equal(!!g.sides, !!src[i].sides); if (g.k === 'hold') assert.equal(g.sec, src[i].sec); if (i) assert.equal(g.img, src[i].img, `image ${i + 1}`); else assert.match(g.img, /^data:image/); });
    await B.waitForFunction(() => document.querySelector('.stgif img'));
    /* sans la copie complète (vieux partage, réseau lent) : images et vidéos quand même */
    const L2 = {...live, it: await A.evaluate(() => { const id = sessL.id; sessL.id = ''; const v = JSON.parse(JSON.stringify(liveState().it)); sessL.id = id; return v; })}; delete L2.sh; await B.evaluate(() => { stp = null; S.syncStretch = null; closeAll(); });
    await setLive(L2); await B.evaluate(() => frStJoin('fb:ami')); assert.deepEqual(await B.evaluate(() => [stp.rt.items[0].yt, stp.rt.items[0].ts, stp.rt.items[1].img, stp.rt.items[2].lib]), [st.items[0].yt, 62, st.items[1].img, st.items[2].lib]);
    /* fin : la séance finie garde la copie, l'ami peut la refaire ou l'enregistrer */
    await A.evaluate(() => stFinish()); await A.waitForFunction(() => S.stretchLog.length && S.stretchLog[0].sh); assert.equal(await A.evaluate(() => S.stretchLog[0].sh), live.sh, 'même contenu, même copie');
    const card = async () => JSON.parse(await A.evaluate(() => frCardBody()));
    await B.evaluate(c => { stp = null; S.syncStretch = null; closeAll(); frData['fb:ami'] = {d: safeCard(c)}; }, await card());
    const sid = await B.evaluate(() => frData['fb:ami'].d.s.find(s => s.st).id); assert.match(await B.evaluate(sid => frActs({c: 'fb:ami'}, frSessOf('fb:ami', sid).s), sid), /Do this stretching/);
    await B.evaluate(sid => frTrainAsk('fb:ami', sid), sid); await B.click('[data-act="fr-train-save"]'); await B.waitForFunction(() => (S.stretches || []).length === 1);
    assert.deepEqual(await B.evaluate(() => { const i = S.stretches[0].items; return [i.length, i[0].note, i[0].yt, i[1].img, wgOf(i[3].wg).a]; }), [4, 'Respire lentement', st.items[0].yt, st.items[1].img, 'Zoé']);

    /* « En routine » depuis mon historique : images et vidéos aussi, chez moi comme chez l'ami */
    assert.deepEqual(await A.evaluate(() => { const i = stHistItems(S.stretchLog[0]); return [i[0].yt, i[1].img, i[0].note]; }), [st.items[0].yt, st.items[1].img, 'Respire lentement']);

    /* 2. Musculation en direct : tout pareil, jamais une charge */
    await A.evaluate(() => { closeAll(); stp = null; S.syncStretch = null; }).catch(() => {});
    await A.evaluate(() => { const r = S.routines[0]; S.active = {routineId: r.id, routineName: r.name, start: new Date().toISOString(), exercises: r.exercises.map(e => { const sets = mkSetsFromRoutine(e, lastFor(e.name)); return {name: e.name, orig: e.name, n0: sets.length, n0w: 2, ss: e.ss, rest: e.rest, note: '', target: {...e}, sets}; })}; save(); sessL.at = 0; return sessTick(); });
    await A.waitForFunction(() => sessSh()); const lm = await A.evaluate(() => JSON.parse(JSON.stringify(liveState()))), lw = await A.evaluate(() => frSocial().lw);
    const raw = await B.evaluate(async id => JSON.stringify(await unpackShare((await shareGet(id)).z)), lm.sh); assert.doesNotMatch(raw, /225|315|"w":\s*\d|200,"r"/, 'aucune charge dans la copie : ' + raw.slice(0, 400));
    await B.evaluate(([v, lw]) => { frLiveX['fb:ami'] = liveIn({v, up: new Date().toISOString()}); frData['fb:ami'] = {d: {name: 'Moi', lw, s: []}}; }, [lm, lw]); await B.evaluate(() => frJoin('fb:ami')); await B.waitForFunction(() => S.active && exMediaImg('Presse du garage').startsWith('data:'));
    const m = await B.evaluate(() => { const e = S.active.exercises, c = cusOf('Presse du garage'); return {n: e.map(x => x.name), ss: e.map(x => x.ss), rest: e.map(x => x.rest), t: e[0].sets.map(s => s.t || ''), w: e.map(x => x.sets.map(s => s.w)), r: e[0].target.sl.map(s => s.r), note: exNote(e[0].name), yt: exYt(e[0].name), un: uniPref(e[0].name), c: [c.p, c.df, c.wg]}; });
    assert.deepEqual(m, {n: ['Presse du garage', 'Squat (Barre)'], ss: ['A', 'A'], rest: [200, 150], t: ['W', '', 'D'], w: [['', '', ''], [135, 135]], r: ['12', '8-10', '6-8'], note: 'Siège au cran 4', yt: 'https://youtu.be/abcdefghijk', un: {on: 1, r: 45}, c: [['quads'], 'Pousse.', 'https://wger.de/media/p.png']});
    /* 3. Séance finie, refaite et enregistrée depuis le fil */
    await A.evaluate(() => { S.active.exercises.forEach(e => e.sets.forEach(s => { s.r = '8'; s.done = true; })); finishWorkout(); }); await A.waitForFunction(() => S.history.some(h => h.sh)); const c2 = await card();
    await B.evaluate(c => { S.active = null; closeAll(); frData['fb:ami'] = {d: safeCard(c)}; }, c2); const s2 = c2.s.find(s => s.sh && !s.st).id;
    await B.evaluate(s => frTrainAsk('fb:ami', s), s2); await B.click('[data-act="fr-train-save"]'); await B.waitForFunction(() => S.routines.length === 1);
    assert.deepEqual(await B.evaluate(() => S.routines[0].exercises.map(e => [e.name, e.ss, e.rest, (e.sl || []).map(s => [s.w, s.t || ''])])), [['Presse du garage', 'A', 200, [['', 'W'], ['', ''], ['', 'D']]], ['Squat (Barre)', 'A', 150, [['', ''], ['', '']]]]);
    /* 4. Sans accord : ni note ni photo à moi */
    await A.evaluate(() => { closeAll(); S.settings.shPers = false; }); const priv = await A.evaluate(async () => { const id = await sharePack('r', [sessR({routineName: 'X', exercises: [{name: 'Presse du garage', target: {note: 'secret'}, sets: [{w: 300, r: '5'}]}]})], null, {uid: 'Moi'}, false); return JSON.stringify(await unpackShare((await shareGet(id)).z)); }); assert.doesNotMatch(priv, /cran 4|secret|"ph"|300/);
    /* mode invisible : aucune copie en direct */
    assert.equal(await A.evaluate(() => { S.settings.invis = true; startStretchObj(S.stretches[0]); const r = sessNow(); S.settings.invis = false; stp = null; S.syncStretch = null; closeAll(); return r; }), null);

    /* 5. Renommer un exercice créé : tout suit ; un nom déjà pris est refusé */
    const ren = async (from, to) => { await A.evaluate(n => { closeAll(); xsOpen({name: n, edit: 1}); }, from); await A.waitForSelector('#xsn'); await A.fill('#xsn', to); await A.click('[data-act="xs-save"]'); await A.waitForTimeout(250); };
    await ren('Presse du garage', 'Bench Press (Barbell)'); assert.equal(await A.evaluate(() => S.custom[0].name), 'Presse du garage'); await A.evaluate(() => closeAll());
    await ren('Presse du garage', 'Presse de l’oncle'); await ren('Presse de l’oncle', 'Presse géante');
    const idn = await A.evaluate(() => { const o = 'Presse du garage', n = 'Presse géante'; return {n: S.custom.length, k: S.custom[0].k, same: exerciseKey(o) === exerciseKey(n), mid: exerciseKey('Presse de l’oncle') === exerciseKey(n), note: exNote(n), yt: exYt(n), ph: exMediaImg(n).slice(0, 10), last: !!lastFor(n), rt: S.routines[0].exercises[0].name, lab: exerciseLabel(o), hist: S.history[0].exercises[0].name, uni: uniPref(n).on, guide: exerciseGuideEntry(o).name}; });
    assert.deepEqual(idn, {n: 1, k: 'presse du garage', same: true, mid: true, note: 'Siège au cran 4', yt: 'https://youtu.be/abcdefghijk', ph: 'data:image', last: true, rt: 'Presse géante', lab: 'Presse géante', hist: 'Presse du garage', uni: 1, guide: 'Presse géante'});
    /* 6. Photo d'étirement gardée en anglais ; tout survit à un rechargement */
    assert.match(await A.evaluate(() => { S.settings.lang = 'en'; const u = stItImg(S.stretches[0].items[0]); S.settings.lang = 'fr'; return u; }), /^data:image/);
    await A.evaluate(() => { save(); saveLocalNow(); }); await A.reload(); await A.waitForFunction(() => window.rlBoot); assert.equal(await A.evaluate(() => exNote('Presse géante') + exerciseLabel('Presse du garage')), 'Siège au cran 4Presse géante');
    assert.deepEqual(errs, []); console.log('Copie d’une séance et identité des exercices : OK');
  } finally { await b.close(); }
})().catch(e => { console.error(e); process.exit(1); });
