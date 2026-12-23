const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const {chromium} = require('playwright');
const {APP_VERSION} = require('../runelift-config');

/* 12.296.0 : les 12 auras (effet quand on coche une série). Chaque programme se compile, dessine, puis s'éteint tout seul ; joué sur la vraie ligne sans bloquer le toucher ;
   mêmes conditions que les anneaux ; ligne d'essai dans l'Armurerie ; vieille aura remplacée ; mouvement réduit = rien ; sans WebGL = éclat simple.
   Usage : node tests/auras-browser.js http://localhost:8770/ [dossier des captures] */
const url = process.argv[2] || 'http://localhost:8770/', shots = process.argv[3];
(async () => {
  const b = await chromium.launch({args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']}), errs = [];
  const boss = Object.fromEntries(Array.from({length: 12}, (_, i) => [`2025-${String(i + 1).padStart(2, '0')}`, {d: '2025-01-05T12:00:00Z', f: 1}]));
  async function open(cos, o = {}, noGl) {
    const c = await b.newContext({viewport: {width: 390, height: 844}, deviceScaleFactor: 2, serviceWorkers: 'block', locale: 'fr-CA', ...o}), p = await c.newPage(); p.on('pageerror', e => errs.push(e.message)); await p.route(/^https:/, r => r.abort());
    if (noGl) await p.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return /webgl/.test(t) ? null : g.call(this, t, ...a); }; });
    await p.addInitScript(([v, cos, bossLog]) => { if (localStorage.getItem('carnet-muscu-v1')) return; const H = Array.from({length: 20}, (_, i) => ({id: 'h' + i, date: new Date(Date.now() - (i + 1) * 2 * 864e5).toISOString(), routineName: 'A', duration: 50, exercises: [{name: 'Squat (Barre)', sets: Array.from({length: 5}, () => ({w: '225', r: '5'}))}]})); localStorage.setItem('carnet-muscu-v1', JSON.stringify({history: H, bossLog, routines: [{id: 'r1', name: 'A', exercises: [{name: 'Squat (Barre)', sets: 5, reps: '5', rest: 60}]}], gold: 100, goldVet: 1, ecoSeen: 1, eco2: {t: '2026-01-01T00:00:00Z', med: []}, settings: {onboarded: true, game: true, lang: 'fr', unit: 'lb', theme: 'oled', seenVer: v, newsDay: '2099-01-01', obAsk: true, guideOff: 1, tour: {main: 1, wo: 1, profile: 1, guild: 1}, name: 'G', sfx: false, sound: false, cos: {fx: cos}}})); }, [APP_VERSION, cos, boss]);
    await p.goto(url); await p.waitForFunction(() => window.rlBoot && typeof auPlay === 'function'); await p.waitForTimeout(500); await p.evaluate(() => closeAll()); return p;
  }
  const p = await open('toxic');
  let r = await p.evaluate(() => ({fx: COS.fx.map(x => x.id), au: Object.keys(AU_FX), same: COS.fx.every((x, i) => x.id === FRAMES[i].id && JSON.stringify(x.r) === JSON.stringify(FRAMES[i].r)), on: myCos('fx')}));
  assert.equal(r.fx.length, 13); assert.deepEqual([...r.au].sort(), r.fx.filter(Boolean).sort()); assert.ok(r.same, 'mêmes conditions que les anneaux'); assert.equal(r.on, 'toxic');
  r.au.forEach(id => assert.ok(fs.statSync(path.join(__dirname, '..', 'aura', id + '.webp')).size < 40e3, 'vignette ' + id));
  /* chaque programme dessine en route et a tout effacé à la fin ; rien ne touche les bords du canvas en haut et en bas */
  r = await p.evaluate(() => Object.keys(AU_FX).map(id => { const c = document.createElement('canvas'); c.width = 390; c.height = 202; const n = u => { if (!auDraw(id, c, u, {x: 350, y: 101, h: 24, l: 13.8, r: 1.2})) throw Error(id); const d = c.getContext('2d').getImageData(0, 0, 390, 202).data; let k = 0, e = 0; for (let i = 3; i < d.length; i += 4) { if (d[i] > 24) { k++; const y = (i >> 2) / 390 | 0; if (y < 2 || y > 199) e++; } } return [k, e]; }; const M = [.15, .3, .5, .7, .9, 1.1].map(n); return {id, max: Math.max(...M.map(x => x[0])), edge: Math.max(...M.map(x => x[1])), end: n(1.68)[0]}; }));
  r.forEach(x => { assert.ok(x.max > 1500, x.id + ' dessine ' + x.max); assert.equal(x.edge, 0, x.id + ' coupé au bord'); assert.ok(x.end < 260, x.id + ' s’éteint ' + x.end); });
  /* 12.298.1 : le feu part du bord droit, va dans un seul sens et reste dans la ligne (de 19 à 379 px ici) */
  r = await p.evaluate(() => { const c = document.createElement('canvas'); c.width = 390; c.height = 202; const n = u => { auDraw('flame', c, u, {x: 350, y: 101, h: 24, l: 13.8, r: 1.2}); const d = c.getContext('2d').getImageData(0, 0, 390, 202).data; let a = 390, b = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 150) { const x = (i >> 2) % 390; a = Math.min(a, x); b = Math.max(b, x); } return [a, b]; }; return [n(.12), n(.3), n(.65)]; });
  assert.ok(r.every(x => x[0] >= 17 && x[1] <= 381), 'feu dans la ligne ' + r); assert.ok(r[0][0] > r[1][0] && r[1][0] > r[2][0] && r[0][1] > 365, 'feu dans un seul sens ' + r);
  /* vraie séance */
  await p.evaluate(() => { ask = () => true; startWorkout('r1'); closeAll(); S.active.exercises[0].sets.forEach(s => { s.w = '200'; s.r = '5'; }); render(); }); await p.waitForSelector('.check[data-e="0"][data-s="0"]'); await p.waitForTimeout(900);
  await p.click('.check[data-e="0"][data-s="0"]'); await p.waitForSelector('.aucv'); await p.waitForTimeout(650); if (shots) await p.screenshot({path: shots + '/seance.png'});
  r = await p.evaluate(() => { const c = document.querySelector('.aucv'), R = document.querySelector('.check[data-e="0"][data-s="0"]').closest('.setrow').getBoundingClientRect(), q = c && c.getBoundingClientRect(); return {ok: !!c, dy: q && Math.abs(q.y + q.height / 2 - R.y - R.height / 2), pe: getComputedStyle(c).pointerEvents, over: document.documentElement.scrollWidth <= innerWidth}; }); assert.ok(r.ok && r.dy < 3, 'sur la ligne ' + r.dy); assert.equal(r.pe, 'none'); assert.ok(r.over);
  await p.click('.check[data-e="0"][data-s="1"]'); assert.equal(await p.evaluate(() => S.active.exercises[0].sets[1].done), true, 'on peut cocher pendant l’effet'); await p.waitForFunction(() => !document.querySelector('.aucv'), null, {timeout: 9000});
  if (shots) for (const id of ['dark', 'galaxy', 'aurora']) { await p.evaluate(id => setFx(document.querySelector('.check[data-e="0"][data-s="1"]'), false, id), id); await p.waitForTimeout(700); await p.screenshot({path: `${shots}/seance-${id}.png`}); await p.waitForTimeout(1300); }
  /* Armurerie : 13 vignettes sur une page, aperçu qui se joue tout seul et au toucher */
  await p.evaluate(() => { S.active = null; setRoot('village'); go('garmory'); armTab = 'fx'; render(); }); await p.waitForTimeout(500); assert.equal(await p.locator('.armgrid .auth').count(), 13); if (shots) { await p.evaluate(() => window.scrollTo(0, 420)); await p.waitForTimeout(300); await p.screenshot({path: shots + '/armurerie.png'}); }
  await p.click('.armit[data-id="void"]'); await p.waitForSelector('.modal .audemo'); await p.waitForSelector('.aucv'); await p.waitForTimeout(500); if (shots) await p.screenshot({path: shots + '/apercu.png'}); await p.waitForFunction(() => !document.querySelector('.aucv'), null, {timeout: 9000}); await p.click('.audemo'); await p.waitForSelector('.aucv'); await p.click('.modal [data-act="cos-eq"]'); assert.equal(await p.evaluate(() => myCos('fx')), 'void');
  /* vieille aura, mouvement réduit, sans WebGL */
  const q = await open('bolt', {reducedMotion: 'reduce'}); assert.equal(await q.evaluate(() => { auMove(); return myCos('fx'); }), 'thunder'); await q.evaluate(() => { startWorkout('r1'); closeAll(); S.active.exercises[0].sets.forEach(s => { s.w = '200'; s.r = '5'; }); render(); }); await q.click('.check[data-e="0"][data-s="0"]'); await q.waitForTimeout(300); assert.equal(await q.locator('.aucv').count(), 0);
  const z = await open('comet', {}, true); assert.deepEqual(await z.evaluate(() => { const d = document.createElement('button'); d.textContent = 'x'; document.body.appendChild(d); setFx(d, false); return [document.querySelectorAll('.aucv').length, document.querySelectorAll('.fxp').length]; }), [0, 22]);
  assert.deepEqual(errs, []); await b.close(); console.log('Auras : 12 effets, séance, armurerie, vieilles auras, mouvement réduit et téléphone sans WebGL : OK');
})().catch(e => { console.error(e); process.exit(1); });
