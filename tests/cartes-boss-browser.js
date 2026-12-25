/* 12.292.0 : cartes gravées des boss du mois : mur (gagnées et à gagner), carte animée, mise sur le profil, victoire en séance, sans WebGL
   Usage : node tests/cartes-boss-browser.js http://localhost:8770/ [dossier de captures] */
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {APP_VERSION} = require('../runelift-config');
const url = process.argv[2] || 'http://localhost:8770/', shots = process.argv[3];
(async () => {
  const b = await chromium.launch({args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist']}), errs = [];
  async function open(lang, width, o = {}) {
    const c = await b.newContext({viewport: {width, height: 844}, deviceScaleFactor: 1.5, serviceWorkers: 'block', ...o}), p = await c.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('requestfailed', r => { if (r.url().startsWith(url)) errs.push('image ' + r.url()); }); await p.route(/^https:/, r => r.abort());
    await p.addInitScript(([l, v]) => { const n = new Date(), mk = n.getFullYear() + '-' + String(n.getMonth() + 1).padStart(2, '0'); localStorage.setItem('carnet-muscu-v1', JSON.stringify({settings: {onboarded: true, game: true, lang: l, seenVer: v, unit: 'lb', newsDay: '2099-01-01', obAsk: true, tour: {main: 1, wo: 1}, name: 'Test', sfx: false}, tips: {}, goldVet: 1, ecoSeen: 1, routines: [], bossLog: {'2025-03': {d: '2025-03-10T12:00:00Z', ex: 'Squat (Barre)', t: 200}, [mk]: {d: n.toISOString(), ex: 'Squat (Barre)', t: 260}},
      history: [{id: 'h1', date: n.toISOString(), routineName: 'A', duration: 40, exercises: [{name: 'Squat (Barre)', sets: [{w: '225', r: '5'}]}]}]})); }, [lang, APP_VERSION]);
    await p.goto(url); await p.waitForFunction(() => window.rlBoot && typeof bcWall === 'function'); await p.waitForTimeout(2500); await p.evaluate(() => closeAll()); return p;
  }
  const A = await open('fr', 390), now = new Date().getMonth();
  await A.evaluate(() => { setRoot('village'); go('trophies'); S.settings.twTab = 'tro'; render(); closeAll(); }); await A.waitForSelector('.bcgrid');
  const w = await A.evaluate(() => [document.querySelectorAll('.bcth').length, document.querySelectorAll('.bcth:not(.lk)').length, document.querySelector('.bcwall').textContent.match(/\d+ \/ 12/)[0], document.querySelector('.bcwall').scrollWidth <= innerWidth]); const n = now === 2 ? 1 : 2; assert.deepEqual(w, [12, n, n + ' / 12', true]);
  await A.locator('.bcgrid').scrollIntoViewIfNeeded(); await A.waitForTimeout(700); if (shots) await A.screenshot({path: shots + '/mur.png', fullPage: true});
  /* carte gagnée : animée, le dessin bouge, toucher la fait réagir, puis profil */
  await A.click('[data-act="bc-open"][data-i="2"]'); await A.waitForSelector('.bcbig.on canvas', {timeout: 20000}); assert.match(await A.textContent('#bcs'), /Tournemur[\s\S]*mars 2025[\s\S]*Squat/);
  const pic = () => A.locator('#bcbig').screenshot(), a1 = await pic(); await A.waitForTimeout(900); assert.ok(!a1.equals(await pic()), 'la carte bouge'); await A.waitForTimeout(2200); const t0 = await A.evaluate(() => bcHitT); await A.click('#bcbig'); assert.ok(await A.evaluate(() => bcHitT) > t0, 'réagit'); await A.waitForTimeout(500); if (shots) await A.screenshot({path: shots + '/carte.png'});
  await A.click('[data-act="bc-use"]'); assert.equal(await A.evaluate(() => myCos('banner')), 'mb2'); await A.evaluate(() => heroBig()); await A.waitForTimeout(500); if (shots) await A.screenshot({path: shots + '/profil-grand.png'}); await A.evaluate(() => { closeAll(); go('garmory'); armTab = 'banner'; render(); window.scrollTo(0, 0); }); await A.waitForTimeout(500); await A.evaluate(() => closeAll()); if (shots) await A.screenshot({path: shots + '/profil.png'});
  /* carte pas gagnée : visible, mais on ne peut pas la mettre */
  const no = [0, 1, 3, 4].find(i => i !== now); await A.evaluate(i => bcOpen(i), no); assert.equal(await A.locator('[data-act="bc-use"]').count(), 0); assert.equal(await A.evaluate(i => { bcUse(i); return S.settings.cos.banner; }, no), 'mb2'); await A.evaluate(() => closeAll());
  /* fermée : le dessin s'arrête */
  assert.equal(await A.locator('canvas').evaluateAll(L => L.filter(c => c.closest('.bcbig')).length), 0);
  /* victoire du mois : la barre du boss final est vide, la carte apparaît dès que l'écran est libre */
  await A.evaluate(() => { clearTimeout(noelTm); noelVu = 0; trk(); const x = S.bossX[trkK()]; x.hp = 1; x.s = trkK() + '-01'; RC = {}; S.stretchLog = [{id: 's', date: new Date().toISOString(), sec: 900}, {id: 'n', date: '2026-12-25T17:00:00Z', sec: 300}]; noelVoir(); trkSync(); });
  /* l'œuf secret du même jour passe d'abord : on le ferme, la victoire arrive quand même */
  await A.waitForSelector('.modal [data-act="noel-egg"]'); await A.evaluate(() => closeAll()); await A.waitForSelector('.bosskill .bcbig.on canvas', {timeout: 20000}); assert.match(await A.textContent('.bosskill'), /Sa carte et sa médaille sont à toi/); await A.waitForTimeout(1300); if (shots) await A.screenshot({path: shots + '/victoire.png'});
  /* anglais, 320 px, moins d'animations : image fixe avec le nom */
  const E = await open('en', 320, {reducedMotion: 'reduce'}); await E.evaluate(() => bcOpen(1)); await E.waitForTimeout(500); assert.equal(await E.locator('.bcbig canvas').count(), 0); assert.match(await E.textContent('#bcs'), /Mother Mire[\s\S]*the Swamp Lich[\s\S]*To win in|To win in[\s\S]*Mother Mire/); assert.ok(await E.evaluate(() => document.querySelector('#bcs').scrollWidth <= 320)); if (shots) await E.screenshot({path: shots + '/fixe-en.png'});
  assert.deepEqual(errs, []); await b.close(); console.log('Cartes des boss : mur, carte animée, profil, victoire et image fixe : OK');
})().catch(e => { console.error(e); process.exit(1); });
