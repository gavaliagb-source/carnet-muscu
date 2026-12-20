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
  const src = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8'); const durs = {};
  for (const m of src.matchAll(/\{id: '([a-z]+)', s: \[(\d+), (\d+)\], ic:/g)) durs[m[1]] = [+m[2], +m[3]];
  assert.equal(Object.keys(durs).length, 8, 'huit durées');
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
  assert.deepEqual(await page.evaluate(() => [medp.g, medp.name, medp.pid]), ['avant', 'Concentration avant la séance', 'g_avant']);
  assert.ok(Math.abs(await page.evaluate(() => medp.dur) - 166000) < 1500, 'durée de départ = vraie durée');
  await page.waitForFunction(() => medp && medp.gok === 1);
  assert.ok(got.some(u => /\/fr\/g_avant\.mp3$/.test(u)), 'fichier français demandé');
  /* 12.262.0 : la durée annoncée est celle du fichier (plus de silences étirés jusqu'à une durée ronde) */
  await page.waitForFunction(() => MedGuide.len() > 30);
  assert.ok(Math.abs(await page.evaluate(() => MedGuide.len()) - 166) < 1.5, 'durée du fichier français');
  assert.ok(Math.abs(await page.evaluate(() => medp.dur) - 166000) < 1500);
  assert.match(await page.textContent('[data-act="med-g"][data-k="avant"] .md-min'), /^3 min$/);
  await page.click('[data-act="med-now"]'); /* passe la préparation */
  await page.waitForFunction(() => medp && !medp.prep && MedGuide.ms() > 1600, null, {timeout: 15000});
  assert.match(await page.textContent('#mdrem'), /Reste 0?2:4\d/);
  await page.click('[data-act="med-pause"]'); const t1 = await page.evaluate(() => MedGuide.ms()); await page.waitForTimeout(600);
  assert.ok(Math.abs(await page.evaluate(() => MedGuide.ms()) - t1) < 120, 'la pause arrête la voix');
  await page.click('[data-act="med-pause"]'); await page.waitForFunction(t => MedGuide.ms() > t + 200, t1);
  /* la fin du fichier termine la séance et l'enregistre */
  await page.evaluate(() => { const a = document.createElement('i'); medp.acc = 0; MedGuide.pause(); window.__ms = MedGuide.ms; MedGuide.ms = () => 166000; medFinish(true); });
  await page.waitForFunction(() => /Séance terminée|Session complete/.test((document.getElementById('medbox') || {}).textContent || ''));
  const log = await page.evaluate(() => S.medLog[S.medLog.length - 1]);
  assert.equal(log.kind, 'g_avant'); assert.equal(log.sec, 166); assert.equal(log.name, 'Concentration avant la séance');
  /* anglais : l'autre fichier */
  await page.evaluate(() => { closeAll(); medStop(); S.settings.lang = 'en'; applyLang(); render(); medStart('g_sommeil'); });
  await page.waitForFunction(() => medp && medp.gok === 1);
  assert.ok(got.some(u => /\/en\/g_sommeil\.mp3$/.test(u))); assert.equal(await page.evaluate(() => medp.name), 'Falling asleep');
  await page.waitForFunction(() => MedGuide.len() > 30);
  assert.ok(Math.abs(await page.evaluate(() => MedGuide.len()) - 437) < 1.5, 'durée du fichier anglais'); assert.ok(Math.abs(await page.evaluate(() => medp.dur) - 437000) < 1500);
  await page.evaluate(() => { medStop(); closeAll(); });
  /* les 16 fichiers : la durée écrite dans MED_GUIDED est la vraie */
  const real = await page.evaluate(async ids => { const out = {}; for (const l of ['fr', 'en']) for (const id of ids) out[l + '/' + id] = await new Promise(ok => { const a = new Audio(); a.preload = 'metadata'; a.onloadedmetadata = () => ok(a.duration); a.onerror = () => ok(0); a.src = 'assets/meditation/' + l + '/g_' + id + '.mp3'; }); return out; }, Object.keys(durs));
  for (const id of Object.keys(durs)) for (const [i, l] of [[0, 'fr'], [1, 'en']]) assert.ok(Math.abs(real[l + '/' + id] - durs[id][i]) < 1.5, l + '/' + id + ' : ' + real[l + '/' + id] + ' s, annoncé ' + durs[id][i]);
  /* le rythme (demande du propriétaire) : petits silences entre les phrases (moins de 1,3 s), pauses de respiration de 3 à 5 s, plus rien entre les deux */
  for (const f of ['fr/g_avant', 'en/g_avant', 'fr/g_souffle']) {
    const g = await page.evaluate(async f => { const buf = await (await fetch('assets/meditation/' + f + '.mp3')).arrayBuffer(), C = window.OfflineAudioContext || window.webkitOfflineAudioContext, d = await new C(1, 1, 24000).decodeAudioData(buf), x = d.getChannelData(0), sr = d.sampleRate, n = Math.round(sr * .02), gaps = []; let z = 0;
      for (let i = 0; i + n <= x.length; i += n) { let e = 0; for (let j = i; j < i + n; j++) e += x[j] * x[j]; if (Math.sqrt(e / n) < 2e-4) z++; else { if (z * .02 >= .3) gaps.push(z * .02); z = 0; } }
      return {dur: x.length / sr, gaps: gaps.slice(1)}; }, f);
    const mid = g.gaps.filter(v => v >= 1.3 && v < 3), long = g.gaps.filter(v => v >= 3), tooLong = g.gaps.filter(v => v > 5);
    assert.equal(mid.length, 0, f + ' : aucun vide de 1,3 à 3 s entre deux bouts de phrase (' + mid.map(v => v.toFixed(1)).join(' ') + ')');
    assert.equal(tooLong.length, 0, f + ' : aucune pause de plus de 5 s'); assert.ok(long.length >= 15, f + ' : des pauses de respiration (' + long.length + ')');
  }
  assert.deepEqual(errs, []);
  await b.close(); console.log('Méditations guidées : OK');
})().catch(e => { console.error(e); process.exit(1); });
