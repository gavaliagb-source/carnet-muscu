/* 12.290.0 : signaler un bug avec captures : Réglages, secousse (jamais pendant une séance), envoi, boîte du responsable, « réglé » jusqu'au joueur (fausse base ; vraies règles : rules-emulator.mjs)
   Usage : node tests/signaler-bug-browser.js http://localhost:8770/ [dossier de captures] */
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const url = process.argv[2] || 'http://localhost:8770/', shots = process.argv[3];
(async () => {
  const b = await chromium.launch(), errs = [], DB = {};
  async function player(uid, locale = 'fr-CA', width = 390) {
    const c = await b.newContext({viewport: {width, height: 844}, hasTouch: true, isMobile: true, serviceWorkers: 'block', locale}), p = await c.newPage(); p.on('pageerror', e => errs.push(uid + ' ' + e)); await p.route(/^https:/, r => r.abort());
    await p.exposeFunction('dbGet', k => DB[k] || null); await p.exposeFunction('dbDel', k => { delete DB[k]; }); await p.exposeFunction('dbPut', (k, v, only) => { if (only && DB[k]) return false; DB[k] = v; return true; }); await p.exposeFunction('dbAll', c => Object.entries(DB).filter(([k]) => k.startsWith(c + '/') && k.split('/').length === 2));
    await p.addInitScript(l => localStorage.setItem('carnet-muscu-v1', JSON.stringify({settings: {onboarded: true, game: false, lang: l, newsDay: '2099-01-01', obAsk: true, tour: {main: 1, wo: 1}, name: 'Test', sfx: false}, routines: [{id: 'r1', name: 'Jour A', exercises: [{name: 'Squat (Barre)', sets: 2, reps: '5', weight: 100}]}]})), locale.slice(0, 2));
    await p.goto(url); await p.waitForFunction(() => window.rlBoot && typeof brOpen === 'function' && typeof mdrLoad === 'function');
    await p.evaluate(uid => { closeAll(); fbSignIn = async () => ({uid}); fbMe = () => ({uid});
      const J = v => JSON.parse(JSON.stringify(v)), doc = k => ({k, get ref() { return this; }, get: async () => { const v = await dbGet(k); return {id: k.split('/').pop(), exists: !!v, data: () => v, ref: doc(k)}; }, update: async v => dbPut(k, {...await dbGet(k), ...J(v)}), set: async v => dbPut(k, J(v)), delete: async () => dbDel(k), collection: c => q(k + '/' + c)});
      const q = (c, f = []) => ({where: (k, op, v) => q(c, [...f, [k, v]]), orderBy: () => q(c, f), limit: () => q(c, f), doc: i => doc(c + '/' + i), get: async () => ({docs: (await dbAll(c)).filter(([, x]) => f.every(([k, v]) => x[k] === v)).map(([k, v]) => ({id: k.split('/').pop(), data: () => v, ref: doc(k)}))})});
      const DBX = {collection: c => q(c), batch: () => { const W = []; return {set: (r, v) => W.push([r.k, J(v)]), commit: async () => { for (const [k, v] of W) if (!await dbPut(k, v, 1)) throw Object.assign(new Error('non'), {code: 'permission-denied'}); }}; }};
      window.firebase = {apps: [1], firestore: Object.assign(() => DBX, {FieldValue: {serverTimestamp: () => 1}}), auth: () => ({currentUser: {uid}})};
    }, uid); return p;
  }
  const shake = (p, n = 8, g = 28) => p.evaluate(async ([n, g]) => { SHK.end = 0; SHK.L = []; SHK.v = null; for (let i = 0; i < n; i++) { shkMove({acceleration: {x: i % 2 ? g : -g, y: 0, z: 0}}); await new Promise(r => setTimeout(r, 40)); } const o = !!document.querySelector('#shk'); closeAll(); return o; }, [n, g]);
  const A = await player('alice123');

  /* Secouer : seulement une vraie secousse, et jamais pendant une séance, un repos, un chronomètre ou une saisie */
  assert.equal(await shake(A), true); assert.equal(await shake(A, 3), false); assert.equal(await shake(A, 12, 12), false);
  /* course : gros chocs, mais toujours dans le même sens */
  assert.equal(await A.evaluate(() => { SHK.end = 0; SHK.L = []; SHK.v = null; let o = false; for (let i = 0; i < 40; i++) o = shkFeed(0, i % 2 ? 26 : -9, 0, 1000 + i * 170) || o; return o; }), false);
  await A.evaluate(() => startWorkout('r1')); assert.equal(await shake(A), false, 'séance'); await A.evaluate(() => { S.active = null; stopTimer(); chr.start = Date.now(); }); assert.equal(await shake(A), false, 'chronomètre');
  await A.evaluate(() => { chr.start = null; tmGo = null; tmp = {done: false}; }).catch(() => {}); assert.equal(await A.evaluate(() => { tmp = {done: false}; const r = shkFree(); tmp = null; return r; }), false, 'minuteur');
  await A.evaluate(() => { chr.start = null; setRoot('settings'); render(); }); await A.waitForSelector('#setq'); await A.focus('#setq'); assert.equal(await A.evaluate(() => shkFree()), false, 'saisie'); await A.evaluate(() => document.activeElement.blur()); assert.equal(await A.evaluate(() => shkFree()), true);

  /* Se coupe : depuis la fenêtre, puis se rallume dans Réglages > Aide */
  await A.evaluate(() => shkOpen()); if (shots) await A.screenshot({path: shots + '/secousse.png'}); await A.click('[data-act="br-shkoff"]'); assert.equal(await shake(A), false, 'coupé'); assert.equal(await A.evaluate(() => shkL), false);
  await A.click('[data-act="setp"][data-k="aide"]'); await A.waitForSelector('[data-set="shakeOn"]'); assert.equal(await A.isChecked('[data-set="shakeOn"]'), false); await A.click('[data-set="shakeOn"]'); await A.waitForFunction(() => shkUse()); assert.equal(await shake(A), true, 'rallumé');

  /* Rapport : texte obligatoire, 3 captures au plus, réduites, retirables ; le texte survit à une fermeture */
  await A.click('[data-act="bug-new"]'); await A.waitForSelector('#brs'); await A.click('#brgo'); assert.equal(Object.keys(DB).length, 0, 'texte obligatoire');
  await A.fill('#brt', 'Le bouton <b>Terminer</b> ne fait rien'); await A.evaluate(() => { closeAll(); brOpen(); }); assert.equal(await A.inputValue('#brt'), 'Le bouton <b>Terminer</b> ne fait rien');
  const png = await A.screenshot(), f = n => ({name: n + '.png', mimeType: 'image/png', buffer: png}); await A.setInputFiles('#brf', [f(1), f(2)]); await A.waitForFunction(() => brD.im.length === 2); await A.setInputFiles('#brf', [f(3), f(4)]); await A.waitForFunction(() => brD.im.length === 3); assert.equal(await A.locator('#brf').count(), 0, '3 au plus');
  if (shots) await A.screenshot({path: shots + '/rapport.png'}); await A.click('[data-act="br-rm"][data-i="0"]'); assert.equal(await A.evaluate(() => brD.im.length), 2); assert.ok(await A.evaluate(() => brD.im.every(d => d.startsWith('data:image/jpeg;base64,') && d.length <= BUG_LEN)));
  await A.evaluate(() => { BUG.log = [{t: new Date().toISOString(), w: 'workout', l: '1:2', m: 'Boum'}]; }); await A.click('#brgo'); await A.waitForFunction(() => !document.querySelector('#brs'));
  const tid = Object.keys(DB).find(k => k.split('/').length === 2), T = DB[tid]; assert.match(tid, /^tickets\/alice123_\d+_0$/); assert.deepEqual([T.by, T.txt, T.ni, T.st], ['alice123', 'Le bouton <b>Terminer</b> ne fait rien', 2, 'new']); assert.match(T.log, /Boum/); assert.equal(Object.keys(DB).length, 3);
  assert.deepEqual(Object.keys(T).sort(), ['by', 'log', 'ni', 'p', 'st', 'ts', 'txt', 'ua', 'v', 'w']); assert.equal(await A.evaluate(() => localStorage.getItem('rl-brd')), null);
  /* Numéro déjà pris : le suivant ; après 5 : refus, texte gardé */
  await A.evaluate(() => localStorage.removeItem('rl-tkd')); for (let i = 0; i < 5; i++) { await A.evaluate(() => { closeAll(); brOpen(); }); await A.fill('#brt', 'Encore un problème ' + i); await A.click('#brgo'); await A.waitForFunction(() => !document.querySelector('#brs') || (brD && !brD.busy)); }
  assert.equal(Object.keys(DB).filter(k => k.split('/').length === 2).length, 5); assert.equal(await A.inputValue('#brt'), 'Encore un problème 4'); await A.evaluate(() => closeAll());
  /* Un joueur ne voit pas la boîte */
  await A.evaluate(() => brList()); assert.equal(await A.locator('#brb').count(), 0);

  /* Responsable : avisé, texte échappé, captures à la demande, réglé */
  DB['mod/chef1234'] = {adm: true}; const C = await player('chef1234'); await C.evaluate(async () => { await mdrLoad(1); brCt = 0; await brCount(); setRoot('day'); render(); }); assert.match(await C.textContent('#app'), /5 à regarder/);
  await C.click('[data-act="br-list"]'); await C.waitForSelector('[data-act="br-img"]'); assert.match(await C.textContent('#brb'), /<b>Terminer<\/b>/); await C.click('[data-act="br-img"]'); await C.waitForFunction(() => document.querySelectorAll('#brb .brim img').length === 2); if (shots) await C.screenshot({path: shots + '/boite.png'});
  const sh = await C.evaluate(async () => { let F = null, X = ''; shareOut = async f => { F = f; return 'shared'; }; copyTxt = async t => { X = t; return true; }; const x = brL.find(y => y.ni); await brAct('br-share', {dataset: {id: x.id}}); return [F && F.type, F && F.size > 1000, X]; }); assert.deepEqual(sh.slice(0, 2), ['image/jpeg', true]); assert.match(sh[2], /Terminer[\s\S]*Boum/);
  const id = tid.split('/')[1]; await C.click(`[data-act="br-done"][data-id="${id}"]`); await C.waitForFunction(id => brOne(id).st === 'done' && !brOne(id).busy, id); assert.equal(DB[tid].st, 'done'); assert.equal(Object.keys(DB).filter(k => k.startsWith(tid + '/i/')).length, 0, 'captures effacées'); assert.equal(await C.evaluate(() => brGet('rl-tkn', 0)), 4);
  /* fausse image écrite dans la base : jamais affichée */
  assert.equal(await C.evaluate(async () => { await dbPut('tickets/z_1_0/i/0', {d: 'data:image/svg+xml,"><script>1</script>'}); return (await brLoad({id: 'z_1_0', ni: 1})).length; }), 0); delete DB['tickets/z_1_0/i/0'];

  /* Le joueur est averti une seule fois */
  const N = await A.evaluate(async () => { const L = []; notice = m => L.push(m); localStorage.removeItem('rl-tkt'); await brCheck(); localStorage.removeItem('rl-tkt'); await brCheck(); return L; }); assert.equal(N.length, 1); assert.match(N[0], /Réglé/); assert.equal(await A.evaluate(() => brGet('rl-tk', []).length), 4);
  /* Compte supprimé : tout part */
  await A.evaluate(() => brWipe(fbDb(), 'alice123')); assert.deepEqual(Object.keys(DB).filter(k => k.startsWith('tickets')), []);

  /* Anglais, petit écran */
  const E = await player('eve12345', 'en-US', 320); await E.evaluate(() => brOpen()); assert.match(await E.textContent('#brs'), /What happened\?/); assert.match(await E.getAttribute('#brt', 'placeholder'), /stayed blank$/); assert.ok(await E.evaluate(() => document.querySelector('#brs').scrollWidth <= 320)); if (shots) await E.screenshot({path: shots + '/rapport-en.png'});
  assert.deepEqual(errs, []); await b.close(); console.log('Signaler un bug : secousse, captures, boîte du responsable et avis « réglé » : OK');
})().catch(e => { console.error(e); process.exit(1); });
