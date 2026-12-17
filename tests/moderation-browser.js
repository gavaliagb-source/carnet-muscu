/* 12.151.0 : signaler avec une raison, décider dans l'écran Modération, avertir, bannir (fausse base ; les vraies règles : rules-emulator.mjs) */
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const url = process.argv[2] || 'http://localhost:8770/', shots = process.argv[3];
(async () => {
  const b = await chromium.launch(), errs = [], DB = {}, col = c => DB[c] = DB[c] || {};
  async function player(uid, locale = 'fr-CA') {
    const c = await b.newContext({viewport: {width: 412, height: 900}, serviceWorkers: 'block', locale}), p = await c.newPage(); p.on('pageerror', e => errs.push(uid + ' ' + e)); await p.route(/^https:/, r => r.abort());
    await p.exposeFunction('dbGet', (c, i) => col(c)[i] || null); await p.exposeFunction('dbDel', (c, i) => { delete col(c)[i]; }); await p.exposeFunction('dbPut', (c, i, v) => { col(c)[i] = v; }); await p.exposeFunction('dbAll', c => Object.entries(col(c)));
    await p.goto(url); await p.waitForFunction(() => typeof mdrOpen === 'function' && typeof openPicker === 'function' && LIB.length > 1000);
    await p.evaluate(uid => {
      document.querySelectorAll('body > *').forEach(x => { if (getComputedStyle(x).position === 'fixed' && x.offsetHeight > 600) x.remove(); });
      fbSignIn = async () => ({uid}); fbMe = () => ({uid}); S.settings.ugcOk = '2026-12-16'; /* 12.171.0 : règles de la communauté déjà acceptées */ askConfirm = async m => { (window.asked = window.asked || []).push(m); return true; };
      const J = v => JSON.parse(JSON.stringify(v)), doc = (c, i) => ({c, i, get: async () => { const v = await dbGet(c, i); return {id: i, exists: !!v, data: () => v}; }, set: async v => dbPut(c, i, J(v)), update: async v => dbPut(c, i, {...await dbGet(c, i), ...J(v)}), delete: async () => dbDel(c, i)});
      const q = (c, f = []) => ({where: (k, op, v) => q(c, [...f, [k, op, v]]), orderBy: () => q(c, f), limit: () => q(c, f), doc: i => doc(c, i), get: async () => ({docs: (await dbAll(c)).filter(([, x]) => f.every(([k, op, v]) => op === '==' ? x[k] === v : (x[k] || []).includes(v))).map(([id, v]) => ({id, data: () => v}))})});
      const DBX = {collection: c => q(c), batch: () => { const W = []; return {set: (r, v) => W.push(() => r.set(v)), update: (r, v) => W.push(() => r.update(v)), delete: r => W.push(() => r.delete()), commit: async () => { for (const f of W) await f(); }}; }};
      window.firebase = {firestore: Object.assign(() => DBX, {FieldValue: {serverTimestamp: () => 1}}), auth: () => ({currentUser: {uid}})};
    }, uid); return p;
  }
  const img = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=';
  const put = (id, n, by) => { col('exos')[id] = {k: 'm', n, e: n, p: ['delts'], s: ['triceps'], eq: 'barbell', df: 'Pousse.', de: 'Press.', l: '', w: '', im: true, t: img, q: ['m:vilain', 'm:bon'], by, rp: []}; col('exoimg')[id] = {d: img, by}; };
  put('m_vilain-un', 'Vilain un', 'mechant1'); put('m_vilain-deux', 'Vilain deux', 'mechant1'); put('m_bon-press', 'Bon press', 'gentil11'); col('lb').mechant1 = {n: 'M'}; col('users').mechant1 = {name: 'M'}; col('mod').chef1234 = {adm: true};
  /* Un joueur signale depuis la recherche : raison obligatoire */
  const A = await player('alice123'); assert.equal(await A.evaluate(() => mdrAdm()), false);
  await A.evaluate(() => openPicker({title: 'x', cb() {}})); await A.fill('#pkq', 'vilain'); await A.waitForSelector('[data-act="xs-flag"]'); await A.click('[data-act="xs-flag"][data-v="m_vilain-un"]'); await A.waitForSelector('#mdrk');
  await A.click('[data-act="mod-send"]'); assert.equal(Object.keys(col('xrep')).length, 0, 'raison obligatoire'); await A.click('[data-k="nude"]'); if (shots) await A.screenshot({path: shots + '/signaler.png'}); await A.click('[data-act="mod-send"]');
  await A.waitForFunction(() => !document.querySelector('#mdrk')); assert.equal(col('exos')['m_vilain-un'].hd, true, 'grave : cachée tout de suite'); assert.equal(col('xrep')['m_vilain-un_alice123'].why, 'nude'); assert.deepEqual(await A.evaluate(async () => (await xsSearch('m', 'vilain', null)).map(f => f.cid)), ['m_vilain-deux']);
  /* Raison légère : reste visible ; bibliothèque : pas de raison grave proposée */
  await A.evaluate(() => { mdrReport('m_bon-press', 'Bon press'); mdrR.k = 'mus'; document.querySelector('#mdrt').value = 'C’est <b>les pecs</b>'; return mdrSend(); }); assert.ok(!col('exos')['m_bon-press'].hd);
  await A.evaluate(() => openExo('Développé Couché (Barre)')); await A.click('[data-act="xs-report"]'); await A.waitForSelector('#mdrk'); assert.equal(await A.locator('[data-k="nude"]').count(), 0); await A.click('[data-k="mus"]'); await A.click('[data-act="mod-send"]'); await A.waitForFunction(() => !document.querySelector('#mdrk')); assert.ok(Object.keys(col('xrep')).some(k => /^lib_0025_/.test(k)));
  col('reports').r1 = {by: 'alice123', who: 'bavard11', why: 'harc', txt: 'grosse insulte', n: 'Bavard', ctx: 'chat'};
  /* Pas modérateur : rien */
  await A.evaluate(async () => { await mdrLoad(1); await mdrOpen(); }); assert.equal(await A.locator('#mdrb').count(), 0);
  /* Modérateur : avisé, photo floutée, pire en premier */
  const C = await player('chef1234'); await C.evaluate(async () => { await mdrLoad(1); await mdrCount(); }); await C.waitForFunction(() => mdrGet().c === 4); await C.evaluate(() => { setRoot('day'); render(); }); assert.match(await C.textContent('#app'), /4 signalements à regarder/);
  await C.click('[data-act="mod-open"]'); await C.waitForSelector('[data-act="mod-ban"]'); let t = await C.textContent('#mdrb'); assert.ok(t.indexOf('Vilain un') < t.indexOf('Bon press')); assert.match(t, /Nudité/); assert.match(t, /<b>les pecs/, 'texte échappé');
  await C.click('[data-act="mod-img"]'); await C.waitForSelector('[data-act="mod-see"]'); assert.match(await C.getAttribute('[data-act="mod-see"] img', 'style'), /blur/); if (shots) await C.screenshot({path: shots + '/moderation.png'});
  /* Bannir : tout ce qu'il montre est effacé, rien d'autre */
  await C.click('[data-act="mod-ban"]'); await C.waitForFunction(() => mdrD.B.length === 1); assert.deepEqual(Object.keys(col('exos')), ['m_bon-press']); assert.deepEqual(Object.keys(col('exoimg')), ['m_bon-press']); assert.ok(!col('lb').mechant1 && !col('users').mechant1); assert.deepEqual({...col('mod').mechant1, ts: 0}, {ban: true, n: 0, why: 'nude', ts: 0});
  /* Rien de mal, puis 3 avertissements = banni */
  await C.evaluate(() => mdrDo('ok', mdrD.E.find(g => g.id === 'm_bon-press'))); assert.equal(col('exos')['m_bon-press'].ok, true); col('mod').bavard11 = {ban: false, n: 2, why: 'spam'}; await C.evaluate(async () => { closeAll(); await mdrOpen(); }); await C.click('[data-act="mod-uwarn"]'); await C.waitForFunction(() => mdrD.R.length === 0); assert.equal(col('mod').bavard11.ban, true); assert.equal(col('mod').bavard11.n, 3); assert.match(await C.evaluate(() => asked[asked.length - 1]), /3e avertissement/);
  await C.evaluate(async () => { put = null; mdrD.W.chef1234 = {adm: true}; await mdrDo('ban', {who: 'chef1234', why: 'harc', id: 'x'}, 1); }).catch(() => {}); assert.deepEqual(col('mod').chef1234, {adm: true});
  /* Le banni : prévenu, en ligne coupé, carnet intact */
  const M = await player('mechant1'); await M.evaluate(() => mdrLoad(1)); assert.match(await M.textContent('.sheet'), /Fonctions en ligne retirées/); if (shots) await M.screenshot({path: shots + '/banni.png'});
  assert.deepEqual(await M.evaluate(async () => { closeAll(); S.settings.fr = {...S.settings.fr, on: true, file: 'x'}; xsPut({name: 'Truc', p: ['quads'], s: [], df: 'x', de: 'x', li: '0025'}); await xsPublish('Truc'); setRoot('friends'); render(); const soc = /Fonctions en ligne retirées/.test(document.querySelector('#app').textContent); setRoot('train'); render(); return [frOn(), !!xsFind('Truc').sh, soc, /Fonctions en ligne/.test(document.querySelector('#app').textContent)]; }), [false, false, true, false]);
  await M.evaluate(() => { fbMe = () => ({uid: 'autre111'}); }); assert.equal(await M.evaluate(() => mdrBan()), false, 'un autre compte sur ce téléphone n’est pas banni');
  /* Débanni */
  await C.evaluate(() => mdrSet('mechant1', false, 0, '')); await M.evaluate(() => { fbMe = () => ({uid: 'mechant1'}); return mdrLoad(1); }); assert.equal(await M.evaluate(() => mdrBan()), false);
  assert.deepEqual(errs, []); console.log('moderation OK'); await b.close();
})().catch(e => { console.error(e); process.exit(1); });
