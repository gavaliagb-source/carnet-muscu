/* 12.239.0 : méditations guidées. Section en haut de la page, départ, fichier de la bonne langue pris en entier, temps de la séance = temps du fichier,
   pause et reprise, fin enregistrée ; les petites phrases de la méditation libre existent toujours dans les deux langues. */
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const base = process.argv[2] || 'http://localhost:8770/';
(async () => {
  const root = path.join(__dirname, '..', 'assets', 'meditation');
  for (const l of ['fr', 'en']) { for (const k of ['intro', 'inspire', 'retiens', 'expire', 'inspire_court', 'retiens_court', 'expire_court', 'scan_tete', 'scan_epaules', 'scan_dos', 'scan_jambes', 'focus_avant', 'recup_apres', 'pensee', 'fin'])
    assert.ok(fs.statSync(path.join(root, l, k + '.mp3')).size > 1500, l + '/' + k);
    for (const g of ['souffle', 'scan', 'apres', 'avant', 'stress', 'sommeil', 'reveil', 'gratitude']) assert.ok(fs.statSync(path.join(root, l, 'g_' + g + '.mp3')).size > 300000, l + '/g_' + g); }
  const b = await chromium.launch({args: ['--autoplay-policy=no-user-gesture-required']});
  const page = await b.newPage({viewport: {width: 390, height: 844}, locale: 'fr-CA'});
  const errs = [], got = []; page.on('pageerror', e => errs.push(e.message)); page.on('request', r => { if (/\/g_[a-z]+\.mp3/.test(r.url())) got.push(r.url()); });
  await page.route(/^https:\/\//, r => r.abort());
  await page.addInitScript(() => { if (!localStorage.getItem('carnet-muscu-v1')) localStorage.setItem('carnet-muscu-v1', JSON.stringify({settings: {onboarded: true, lang: 'fr', seenVer: '99', obAsk: true, tour: {main: 1, wo: 1}}})); });
  await page.goto(base, {waitUntil: 'load'}); await page.waitForFunction(() => typeof medStart === 'function' && typeof MED_GUIDED === 'object');
  await page.evaluate(() => { try { obClose(); } catch (e) {} closeAll(); S.settings.onboarded = true; setRoot('med'); render(); });
  await page.waitForSelector('[data-act="med-g"]');
  assert.equal(await page.locator('[data-act="med-g"]').count(), 8);
  const txt = await page.textContent('.medhome');
  assert.ok(txt.indexOf('Méditations guidées') < txt.indexOf('Méditation libre'), 'les guidées sont en haut');
  assert.match(txt, /Scan du corps[\s\S]*S’endormir/);
  await page.click('[data-act="med-g"][data-k="avant"]');
  await page.waitForSelector('#medbox .stp');
  assert.deepEqual(await page.evaluate(() => [medp.g, medp.dur, medp.name, medp.pid]), ['avant', 180000, 'Concentration avant la séance', 'g_avant']);
  await page.waitForFunction(() => medp && medp.gok === 1);
  assert.ok(got.some(u => /\/fr\/g_avant\.mp3$/.test(u)), 'fichier français demandé');
  await page.click('[data-act="med-now"]'); /* passe la préparation */
  await page.waitForFunction(() => medp && !medp.prep && MedGuide.ms() > 1600, null, {timeout: 15000});
  assert.match(await page.textContent('#mdrem'), /Reste 0?2:5\d/);
  await page.click('[data-act="med-pause"]'); const t1 = await page.evaluate(() => MedGuide.ms()); await page.waitForTimeout(600);
  assert.ok(Math.abs(await page.evaluate(() => MedGuide.ms()) - t1) < 120, 'la pause arrête la voix');
  await page.click('[data-act="med-pause"]'); await page.waitForFunction(t => MedGuide.ms() > t + 200, t1);
  /* la fin du fichier termine la séance et l'enregistre */
  await page.evaluate(() => { const a = document.createElement('i'); medp.acc = 0; MedGuide.pause(); window.__ms = MedGuide.ms; MedGuide.ms = () => 180000; medFinish(true); });
  await page.waitForFunction(() => /Séance terminée|Session complete/.test((document.getElementById('medbox') || {}).textContent || ''));
  const log = await page.evaluate(() => S.medLog[S.medLog.length - 1]);
  assert.equal(log.kind, 'g_avant'); assert.equal(log.sec, 180); assert.equal(log.name, 'Concentration avant la séance');
  /* anglais : l'autre fichier */
  await page.evaluate(() => { closeAll(); medStop(); S.settings.lang = 'en'; applyLang(); render(); medStart('g_sommeil'); });
  await page.waitForFunction(() => medp && medp.gok === 1);
  assert.ok(got.some(u => /\/en\/g_sommeil\.mp3$/.test(u))); assert.equal(await page.evaluate(() => medp.name), 'Falling asleep');
  await page.evaluate(() => { medStop(); closeAll(); });
  assert.deepEqual(errs, []);
  await b.close(); console.log('Méditations guidées : OK');
})().catch(e => { console.error(e); process.exit(1); });
