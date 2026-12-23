const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const {chromium} = require('playwright');
const {APP_VERSION} = require('../runelift-config');

/* 12.298.0 : les 12 emblèmes à côté du nom. Chaque programme se compile, dessine sans toucher le bord et bouge ; animé sur le profil et dans l'aperçu, image fixe dans les listes ;
   mêmes conditions que les anneaux ; vieil emblème remplacé et Or rendu ; blasons de guilde intacts ; mouvement réduit et sans WebGL = image fixe.
   Usage : node tests/emblemes-browser.js http://localhost:8770/ [dossier des captures] */
const url = process.argv[2] || 'http://localhost:8770/', shots = process.argv[3];
(async () => {
  const b = await chromium.launch({args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']}), errs = [];
  const boss = Object.fromEntries(Array.from({length: 12}, (_, i) => [`2025-${String(i + 1).padStart(2, '0')}`, {d: '2025-01-05T12:00:00Z', f: 1}]));
  async function open(cos, o = {}, noGl) {
    const c = await b.newContext({viewport: {width: 390, height: 844}, deviceScaleFactor: 2, serviceWorkers: 'block', locale: 'fr-CA', ...o}), p = await c.newPage(); p.on('pageerror', e => errs.push(e.message)); await p.route(/^https:/, r => r.abort());
    if (noGl) await p.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return /webgl/.test(t) ? null : g.call(this, t, ...a); }; });
    await p.addInitScript(([v, cos, bossLog]) => { if (localStorage.getItem('carnet-muscu-v1')) return; const H = Array.from({length: 20}, (_, i) => ({id: 'h' + i, date: new Date(Date.now() - (i + 1) * 2 * 864e5).toISOString(), routineName: 'A', duration: 50, exercises: [{name: 'Squat (Barre)', sets: Array.from({length: 5}, () => ({w: '225', r: '5'}))}]})); localStorage.setItem('carnet-muscu-v1', JSON.stringify({history: H, bossLog, routines: [{id: 'r1', name: 'A', exercises: [{name: 'Squat (Barre)', sets: 5, reps: '5', rest: 60}]}], gold: 100, chOwn: {'liche:5': 1, 'mimic:18': 1}, goldVet: 1, ecoSeen: 1, eco2: {t: '2026-01-01T00:00:00Z', med: []}, settings: {onboarded: true, game: true, lang: 'fr', unit: 'lb', theme: 'oled', seenVer: v, newsDay: '2099-01-01', obAsk: true, guideOff: 1, tour: {main: 1, wo: 1, profile: 1, guild: 1}, name: 'G', sfx: false, sound: false, cos: {emblem: cos}}})); }, [APP_VERSION, cos, boss]);
    await p.goto(url); await p.waitForFunction(() => window.rlBoot && typeof emDraw === 'function'); await p.waitForTimeout(500); await p.evaluate(() => closeAll()); return p;
  }
  const p = await open('toxic');
  let r = await p.evaluate(() => ({em: COS.emblem.map(x => x.id), fx: Object.keys(EM_FX), same: COS.emblem.every((x, i) => x.id === FRAMES[i].id && JSON.stringify(x.r) === JSON.stringify(FRAMES[i].r)), on: myCos('emblem'), crest: GLD_CREST.map(e => (embSvg(e).match(/emb\/\w+\.webp/) || [])[0]), set: SETS.every(s => setPieces(s).length === s.p.length)}));
  assert.equal(r.em.length, 13); assert.deepEqual([...r.fx].sort(), r.em.filter(Boolean).sort()); assert.ok(r.same, 'mêmes conditions que les anneaux'); assert.equal(r.on, 'toxic'); assert.ok(r.set, 'ensembles complets');
  [...r.fx.map(id => `emb/${id}.webp`), ...r.crest].forEach(f => assert.ok(f && fs.statSync(path.join(__dirname, '..', f)).size < 40e3, 'image ' + f)); assert.equal(r.crest.length, 11);
  r = await p.evaluate(() => Object.keys(EM_FX).map(id => { const c = document.createElement('canvas'); c.width = c.height = 160; const px = t => { if (!emDraw(id, c, t)) throw Error(id); return c.getContext('2d').getImageData(0, 0, 160, 160).data; }; const A = px(4), B = px(4.6); let on = 0, edge = 0, mv = 0; for (let i = 3; i < A.length; i += 4) { const k = i >> 2, x = k % 160, y = k / 160 | 0; if (A[i] > 60) on++; if (A[i] > 24 && (x < 2 || y < 2 || x > 157 || y > 157)) edge++; if (Math.abs(A[i - 1] - B[i - 1]) + Math.abs(A[i - 2] - B[i - 2]) + Math.abs(A[i - 3] - B[i - 3]) > 30) mv++; } return {id, on, edge, mv}; }));
  r.forEach(x => { assert.ok(x.on > 2200, x.id + ' dessine ' + x.on); assert.equal(x.edge, 0, x.id + ' coupé au bord'); assert.ok(x.mv > 60, x.id + ' bouge ' + x.mv); });
  assert.deepEqual(await p.evaluate(() => { rgRefund(); const g = S.gold; return [Object.entries(S.gk).filter(([k]) => k.startsWith('rg-')).reduce((a, [, v]) => a + v, 0), rgRefund(), S.gold - g, S.chOwn['liche:5']]; }), [430, 0, 0, 2]);
  /* profil : animé, centré sur l'image, rien ne dépasse ; liste : image fixe */
  await p.evaluate(() => { setRoot('profile'); closeAll(); render(); }); await p.waitForSelector('.pfhead .eml.rglive .emcv'); const pic = () => p.locator('.pfhead .eml').screenshot(), a = await pic(); await p.waitForTimeout(700); assert.ok(!a.equals(await pic()), 'le profil bouge');
  assert.ok(await p.evaluate(() => { const c = document.querySelector('.eml .emcv').getBoundingClientRect(), i = document.querySelector('.eml img').getBoundingClientRect(); return Math.abs(c.x - i.x) + Math.abs(c.width - i.width) + Math.abs(c.y - i.y) < 2 && Math.abs(c.width - c.height) < 1 && document.documentElement.scrollWidth <= innerWidth; }), 'canvas posé sur l’image');
  if (shots) for (const id of ['toxic', 'dark', 'void']) { await p.evaluate(id => { S.settings.cos.emblem = id; S.settings.frame = id; RC = {}; render(); }, id); await p.waitForTimeout(900); await p.screenshot({path: `${shots}/profil-${id}.png`, clip: {x: 0, y: 40, width: 390, height: 230}}); }
  assert.deepEqual(await p.evaluate(() => [/ eml/.test(emblemOf('ice')), emblemOf('crown'), emblemOf('"><b>')]), [false, '', '']);
  /* Armurerie : 13 cases fixes, aperçu animé, équiper */
  await p.evaluate(() => { setRoot('village'); go('garmory'); armTab = 'emblem'; render(); }); await p.waitForTimeout(600); assert.equal(await p.locator('.armgrid .cosem').count(), 13); assert.equal(await p.locator('.armgrid .emcv').count(), 0); if (shots) { await p.screenshot({path: shots + '/carte.png'}); await p.evaluate(() => window.scrollTo(0, 420)); await p.waitForTimeout(300); await p.screenshot({path: shots + '/armurerie.png'}); }
  await p.evaluate(() => cosPreview('emblem', 'thunder')); await p.waitForSelector('.modal .pvem.rglive .emcv'); await p.waitForTimeout(400); if (shots) await p.screenshot({path: shots + '/apercu.png'}); await p.click('.modal [data-act="cos-eq"]'); assert.equal(await p.evaluate(() => myCos('emblem')), 'thunder');
  await p.evaluate(() => { closeAll(); setRoot('train'); render(); }); await p.waitForTimeout(500); assert.equal(await p.evaluate(() => rgOn.size + rgT), 0, 'rien ne tourne ailleurs');
  /* vieil emblème, mouvement réduit, sans WebGL */
  const q = await open('skull', {reducedMotion: 'reduce'}); assert.equal(await q.evaluate(() => { emMove(); return myCos('emblem'); }), 'toxic'); await q.evaluate(() => { setRoot('profile'); closeAll(); render(); }); await q.waitForTimeout(400); assert.deepEqual([await q.locator('.pfhead .eml img').isVisible(), await q.locator('.emcv').count()], [true, 0]);
  const z = await open('comet', {}, true); await z.evaluate(() => { setRoot('profile'); closeAll(); render(); }); await z.waitForTimeout(400); assert.deepEqual([await z.locator('.pfhead .eml img').isVisible(), await z.locator('.emcv').count()], [true, 0]);
  assert.deepEqual(errs, []); await b.close(); console.log('Emblèmes : 12 symboles, profil animé, listes fixes, armurerie, vieux emblèmes, Or rendu, blasons de guilde, mouvement réduit et sans WebGL : OK');
})().catch(e => { console.error(e); process.exit(1); });
