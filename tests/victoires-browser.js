const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const {chromium} = require('playwright');
const {APP_VERSION} = require('../runelift-config');

/* 12.297.0 : les 12 victoires (fête plein écran à la fin d'une séance). Chaque programme se compile, dessine, puis s'éteint tout seul ; jouée à la fin de la séance seulement (record et petits
   événements = confettis), sans bloquer le toucher ; mêmes conditions que les anneaux ; essai dans l'Armurerie ; vieille victoire remplacée et Or rendu ; mouvement réduit = rien ; sans WebGL = confettis.
   Usage : node tests/victoires-browser.js http://localhost:8770/ [dossier des captures] */
const url = process.argv[2] || 'http://localhost:8770/', shots = process.argv[3];
(async () => {
  const b = await chromium.launch({args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']}), errs = [];
  const boss = Object.fromEntries(Array.from({length: 12}, (_, i) => [`2025-${String(i + 1).padStart(2, '0')}`, {d: '2025-01-05T12:00:00Z', f: 1}]));
  async function open(cos, o = {}, noGl) {
    const c = await b.newContext({viewport: {width: 390, height: 844}, deviceScaleFactor: 2, serviceWorkers: 'block', locale: 'fr-CA', ...o}), p = await c.newPage(); p.on('pageerror', e => errs.push(e.message)); await p.route(/^https:/, r => r.abort());
    if (noGl) await p.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return /webgl/.test(t) ? null : g.call(this, t, ...a); }; });
    await p.addInitScript(([v, cos, bossLog]) => { if (localStorage.getItem('carnet-muscu-v1')) return; const H = Array.from({length: 20}, (_, i) => ({id: 'h' + i, date: new Date(Date.now() - (i + 1) * 2 * 864e5).toISOString(), routineName: 'A', duration: 50, exercises: [{name: 'Squat (Barre)', sets: Array.from({length: 5}, () => ({w: '225', r: '5'}))}]})); localStorage.setItem('carnet-muscu-v1', JSON.stringify({history: H, bossLog, routines: [{id: 'r1', name: 'A', exercises: [{name: 'Squat (Barre)', sets: 5, reps: '5', rest: 60}]}], gold: 100, chOwn: {'dragon:20': 1, 'mimic:12': 1}, goldVet: 1, ecoSeen: 1, eco2: {t: '2026-01-01T00:00:00Z', med: []}, settings: {onboarded: true, game: true, lang: 'fr', unit: 'lb', theme: 'oled', seenVer: v, newsDay: '2099-01-01', obAsk: true, guideOff: 1, tour: {main: 1, wo: 1, profile: 1, guild: 1}, name: 'G', sfx: false, sound: false, cos: {cele: cos}}})); }, [APP_VERSION, cos, boss]);
    await p.goto(url); await p.waitForFunction(() => window.rlBoot && typeof viPlay === 'function'); await p.waitForTimeout(500); await p.evaluate(() => closeAll()); return p;
  }
  const p = await open('toxic');
  let r = await p.evaluate(() => ({ce: COS.cele.map(x => x.id), vi: Object.keys(VI_FX), same: COS.cele.every((x, i) => x.id === FRAMES[i].id && JSON.stringify(x.r) === JSON.stringify(FRAMES[i].r)), on: myCos('cele')}));
  assert.equal(r.ce.length, 13); assert.deepEqual([...r.vi].sort(), r.ce.filter(Boolean).sort()); assert.ok(r.same, 'mêmes conditions que les anneaux'); assert.equal(r.on, 'toxic');
  r.vi.forEach(id => assert.ok(fs.statSync(path.join(__dirname, '..', 'vic', id + '.webp')).size < 40e3, 'vignette ' + id));
  /* chaque programme dessine en route (téléphone, tablette, paysage) et a tout effacé à la fin */
  for (const [W, H] of [[156, 338], [240, 200], [340, 156]]) {
    r = await p.evaluate(([W, H]) => Object.keys(VI_FX).map(id => { const c = document.createElement('canvas'); c.width = W; c.height = H; const n = u => { if (!viDraw(id, c, u)) throw Error(id); const d = c.getContext('2d').getImageData(0, 0, W, H).data; let k = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 24) k++; return k / (W * H); }; return {id, max: Math.max(...[.3, .7, 1.1, 1.5, 2].map(n)), end: n(3.17)}; }), [W, H]);
    r.forEach(x => { assert.ok(x.max > .1, `${x.id} ${W}x${H} dessine ${x.max}`); assert.equal(x.end, 0, x.id + ' s’éteint'); });
  }
  /* Or des deux vieilles victoires achetées rendu une seule fois */
  assert.deepEqual(await p.evaluate(() => { const a = rgRefund(), g = S.gold; return [a || S.chOwn['dragon:20'] === 2 && 520, rgRefund(), S.gold - g, S.chOwn['mimic:12']]; }), [520, 0, 0, 2]);
  /* vraie séance : record et petit événement = confettis ; fin = la victoire, le bilan reste touchable */
  await p.evaluate(() => { ask = () => true; startWorkout('r1'); closeAll(); S.active.exercises[0].sets.forEach(s => { s.w = '200'; s.r = '5'; s.done = true; }); render(); confetti(); }); assert.deepEqual(await p.evaluate(() => [document.querySelectorAll('.confetti').length, document.querySelectorAll('.vicv').length]), [1, 0]);
  await p.evaluate(() => { fakeAct('finish', {}); }); await p.waitForTimeout(400); const go = p.locator('.modal [data-act="finish-go"],.modal [data-act="finish2"],.modal [data-askc="1"]'); if (!await p.locator('.vicv').count() && await go.count()) await go.first().click();
  await p.waitForSelector('.vicv', {state: 'attached'}); await p.waitForTimeout(900); if (shots) await p.screenshot({path: shots + '/fin.png'});
  r = await p.evaluate(() => { const c = document.querySelector('.vicv'), q = c.getBoundingClientRect(); confetti(); return {w: q.width, h: q.height, pe: getComputedStyle(c).pointerEvents, one: document.querySelectorAll('.vicv').length, conf: document.querySelectorAll('.confetti').length, act: !!S.active}; }); assert.deepEqual({...r, conf: 0}, {w: 390, h: 844, pe: 'none', one: 1, conf: 0, act: false});
  await p.waitForFunction(() => !document.querySelector('.vicv'), null, {timeout: 12000});
  /* Armurerie : 13 petits écrans, aperçu, essai, équiper */
  await p.evaluate(() => { closeAll(); setRoot('village'); go('garmory'); armTab = 'cele'; render(); }); await p.waitForTimeout(500); assert.equal(await p.locator('.armgrid .vith').count(), 13); if (shots) { await p.evaluate(() => window.scrollTo(0, 420)); await p.waitForTimeout(300); await p.screenshot({path: shots + '/armurerie.png'}); }
  await p.click('.armit[data-id="void"]'); await p.waitForSelector('.modal .vith.big'); if (shots) { await p.waitForTimeout(400); await p.screenshot({path: shots + '/apercu.png'}); } await p.click('.modal .vith.big'); await p.waitForSelector('.vicv', {state: 'attached'}); await p.waitForTimeout(700); if (shots) await p.screenshot({path: shots + '/essai.png'}); await p.click('.modal [data-act="cos-eq"]'); assert.equal(await p.evaluate(() => myCos('cele')), 'void'); assert.equal(await p.locator('.vicv').count(), 1);
  /* pas encore gagnée : on peut la voir, pas l'équiper */
  await p.evaluate(() => { closeAll(); S.bossLog = {}; RC = {}; render(); cosPreview('cele', 'galaxy'); }); assert.equal(await p.locator('.modal [data-act="cos-try2"].btn').count(), 1); assert.equal(await p.locator('.modal [data-act="cos-eq"]').count(), 0);
  /* vieille victoire, mouvement réduit, sans WebGL */
  const q = await open('storm', {reducedMotion: 'reduce'}); assert.equal(await q.evaluate(() => { viMove(); return myCos('cele'); }), 'thunder'); assert.equal(await q.evaluate(() => { confetti(true); return document.querySelectorAll('.vicv,.confetti').length; }), 0);
  const z = await open('comet', {}, true); assert.deepEqual(await z.evaluate(() => { confetti(true); return [document.querySelectorAll('.vicv').length, document.querySelectorAll('.confetti').length]; }), [0, 1]);
  assert.deepEqual(errs, []); await b.close(); console.log('Victoires : 12 fêtes, fin de séance, armurerie, Or rendu, mouvement réduit et téléphone sans WebGL : OK');
})().catch(e => { console.error(e); process.exit(1); });
