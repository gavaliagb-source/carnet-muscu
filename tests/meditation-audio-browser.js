const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {APP_VERSION} = require('../runelift-config');

/* 12.18.0 : son de la Méditation. 3 ambiances (fichiers réels), fondu au départ / en pause / à la fin, boucle en fondu enchaîné,
   voix guidée (fr / en, bonnes phrases au bon moment, rien si coupée), panneau Son en séance (voix, ambiance, cloche, vibreur),
   fichier manquant sans erreur, choix lisible dans « Ambiance », « Respire calmement » jamais coupé. 360 et 390 px, fr et en.
   Usage : node tests/meditation-audio-browser.js http://localhost:8770/ */
const BASE = process.argv[2] || 'http://localhost:8770/';

async function open(browser, w, h, lang) {
  const ctx = await browser.newContext({viewport: {width: w, height: h}, hasTouch: true, isMobile: true, locale: 'fr-CA', reducedMotion: 'reduce'});
  const page = await ctx.newPage(); page.setDefaultTimeout(8000);
  const errors = [], voice = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('request', r => { const m = /assets\/meditation\/(fr|en)\/(\w+)\.mp3/.exec(r.url()); if (m) voice.push(m[1] + '/' + m[2]); });
  await page.route(/^https:\/\//, route => route.abort());
  await page.route(/ambiance-2\.mp3$/, route => route.fulfill({status: 404, body: ''}));
  await page.addInitScript(([v, lang]) => { localStorage.setItem('carnet-muscu-v1', JSON.stringify({settings: {onboarded: true, game: false, lang, unit: 'lb', theme: 'oled', seenVer: v, newsDay: '2026-12-08', obAsk: true, tour: {main: 1, wo: 1}}}));
    localStorage.setItem('rl-med', JSON.stringify({snd: 'measured_reach'})); }, [APP_VERSION, lang]);
  await page.goto(BASE);
  await page.waitForFunction(() => typeof medStart === 'function');
  await page.evaluate(lang => { obClose(); closeAll(); if (lang === 'en') { S.settings.lang = 'en'; applyLang(); } setRoot('med'); render();
    window._said = []; const say = MedVoice.say; MedVoice.say = k => { window._said.push(k); return say(k); }; }, lang);
  return {ctx, page, errors, voice};
}
const st = page => page.evaluate(() => { const s = MedAmb._state(); return {playing: s.playing, n: s.n, k: s.k, levels: s.levels.map(v => Math.round(v * 100) / 100), src: s.src}; });

(async () => {
  const browser = await chromium.launch({headless: true, args: ['--autoplay-policy=no-user-gesture-required']});
  try {
    for (const [w, h, lang] of [[360, 760, 'fr'], [390, 844, 'en']]) {
      const {ctx, page, errors, voice} = await open(browser, w, h, lang);
      const fr = lang === 'fr';
      /* Ancienne piste Lo-Fi choisie → 1re ambiance ; les 3 nouvelles, traduites */
      assert.equal(await page.evaluate(() => medPref().snd), 'a1');
      await page.click('[data-act="med-snd"]');
      const menu = await page.evaluate(() => ({names: [...document.querySelectorAll('.mdtr span')].map(x => x.textContent), on: (() => { const b = document.querySelector('.mdtr.on'), c = getComputedStyle(b); return [c.color, c.backgroundColor, getComputedStyle(document.documentElement).getPropertyValue('--accent-ink').trim()]; })()}));
      assert.deepEqual(menu.names, fr ? ['Aléatoire : les ambiances s’enchaînent', 'Silence', 'Détente profonde', 'Sanctuaire zen', 'Lumière douce'] : ['Shuffle: plays one after another', 'Silence', 'Deep Relaxation', 'Zen Sanctuary', 'Soft Light']);
      assert.notEqual(menu.on[0], menu.on[1], 'texte du choix lisible sur la couleur d’accent');
      await page.click('#medaud, .sheet [data-act="close"]').catch(() => page.evaluate(() => closeModal()));
      /* Méditation libre : ambiance 1 en fondu, voix : accueil puis détente du corps */
      await page.evaluate(() => { closeAll(); medStart('free'); });
      await page.waitForTimeout(900);
      /* Préparation : ambiance qui monte, accueil dit tout de suite, chrono pas encore parti ; pause gèle le compte à rebours */
      assert.deepEqual(await page.evaluate(() => [!!medp.prep, medEl(), _said.join()]), [true, 0, 'intro']);
      await page.click('[data-act="med-pause"]');
      const frozen = await page.evaluate(() => medPrepLeft()); await page.waitForTimeout(400);
      assert.equal(await page.evaluate(() => medPrepLeft()), frozen); assert.equal((await st(page)).playing, false);
      await page.click('[data-act="med-pause"]');
      await page.evaluate(() => { medp.prep.left = 50; }); await page.waitForTimeout(250);
      assert.deepEqual(await page.evaluate(() => [medp.prep, !!medp.run]), [null, true], 'départ automatique à la fin du compte à rebours');
      let s = await st(page);
      assert.ok(s.playing && s.n === 2 && s.src.endsWith('ambiance-1.mp3'), 'ambiance 1 en boucle sur 2 lecteurs');
      assert.equal(s.levels[0], .4, 'volume 50 % (fondu vers 0,4)');
      assert.ok(await page.evaluate(() => medp.cues.map(x => x[1]).join() .startsWith('scan_tete,scan_epaules,scan_dos,scan_jambes,pensee')));
      assert.equal(await page.evaluate(() => medp.cues.at(-1).join()), '889,fin', 'phrase de fin 11 s avant la fin (15 min)');
      await page.evaluate(() => { medp.acc = 20500; medp.run = Date.now(); }); await page.waitForTimeout(250);
      assert.deepEqual(await page.evaluate(() => _said), ['intro', 'scan_tete']);
      assert.ok(voice.includes(lang + '/intro'), 'voix dans la langue de l’appli');
      const ring = await page.evaluate(() => { const e = document.querySelector('.md-num em'), c = getComputedStyle(e); return [e.textContent, e.scrollWidth <= e.clientWidth + 1, c.textOverflow, c.fontSize]; });
      assert.deepEqual(ring.slice(0, 3), [fr ? 'Respire calmement' : 'Breathe gently', true, 'clip']);
      assert.equal(await page.textContent('[data-act="med-aud"] span'), fr ? 'Ambiance' : 'Ambience');
      /* Pause : fondu vers 0 ; reprise : fondu vers le volume */
      await page.click('[data-act="med-pause"]');
      s = await st(page); assert.ok(!s.playing && s.levels.every(v => v === 0));
      await page.click('[data-act="med-pause"]');
      s = await st(page); assert.ok(s.playing && s.levels[s.k] === .4);
      /* Boucle : à 3 s de la fin, l'autre lecteur prend le relais en fondu */
      await page.evaluate(() => { const x = MedAmb._state(); x.end(); x.loop(); });
      s = await st(page); assert.equal(s.k, 1); assert.deepEqual(s.levels, [0, .4]);
      /* Panneau Son : volume, autre ambiance (fichier manquant : rien ne casse), voix coupée */
      await page.click('[data-act="med-aud"]');
      assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('#medaud .tgl')].map(t => t.dataset.medtg)), ['voice', 'bell']);
      await page.$eval('#medaud [data-medvol="av"]', e => { e.value = 100; e.dispatchEvent(new Event('input', {bubbles: true})); });
      s = await st(page); assert.equal(s.levels[s.k], .8); assert.equal(await page.textContent('#medaud [data-medvl="av"]'), '100 %');
      await page.click('#medaud [data-act="med-trk"][data-v="a2"]');
      s = await st(page); assert.ok(s.playing && s.src.endsWith('ambiance-2.mp3'));
      await page.click('#medaud [data-act="med-trk"][data-v="a3"]');
      s = await st(page); assert.ok(s.src.endsWith('ambiance-3.mp3'));
      assert.equal(await page.evaluate(() => document.querySelector('#medaud .mdtr.on').dataset.v), 'a3');
      await page.click('#medaud [data-medtg="voice"]');
      await page.evaluate(() => { _said.length = 0; medp.acc = 50500; medp.run = Date.now(); }); await page.waitForTimeout(250);
      assert.deepEqual(await page.evaluate(() => [medPref().voice, document.querySelector('#medaud .mdvol').classList.contains('off')]), [false, true]);
      await page.click('#medaud [data-medtg="voice"]');
      await page.click('#medaud [data-act="close"]');
      /* Fin : fondu de sortie, phrase de fin */
      await page.click('[data-act="med-end"]');
      await page.waitForTimeout(1700);
      s = await st(page); assert.ok(!s.playing && s.n === 0);
      assert.ok(await page.evaluate(() => _said.includes('fin')));
      await page.click('#medplayer [data-act="close"]');
      /* Respiration guidée : ambiance aussi, inspire / retiens / expire au début de chaque phase */
      await page.evaluate(() => { _said.length = 0; medStart('box'); medBegin(); });
      await page.waitForTimeout(250);
      for (const ms of [4200, 8200, 12200]) { await page.evaluate(ms => { medp.acc = ms; medp.run = Date.now(); }, ms); await page.waitForTimeout(200); }
      assert.deepEqual(await page.evaluate(() => _said), ['inspire_court', 'retiens_court', 'expire_court', 'retiens_court'], 'phrases courtes sur les phases de 4 s');
      assert.deepEqual(await page.evaluate(() => BREATH['478'].ph.map(([k, sec]) => brVoKey(k, sec))), ['inspire_court', 'retiens', 'expire'], '4-7-8 : courte à 4 s, longues à 7 et 8 s');
      s = await st(page); assert.ok(s.playing, 'ambiance pendant la respiration');
      await page.click('[data-act="med-aud"]');
      assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('#medaud .tgl')].map(t => t.dataset.medtg)), ['voice', 'bell', 'vib']);
      const panel = await page.evaluate(() => [...document.querySelectorAll('#medaud *')].filter(e => { const r = e.getBoundingClientRect(); return r.width && r.right > innerWidth + 1; }).length);
      assert.equal(panel, 0, 'panneau sans débordement');
      /* 12.185.0 : fermer le lecteur (←) laisse la séance et son ambiance tourner ; Abandonner (× de la barre) coupe tout */
      await page.evaluate(() => closeAll());
      await page.waitForTimeout(400);
      assert.ok((await st(page)).playing && await page.evaluate(() => !!medp && !!document.querySelector('#runbars .rb-md')), 'lecteur fermé : ambiance et barre');
      await page.click('#runbars .rb-md [data-act="rb-x"]'); await page.click('.modal [data-act="med-quit"]');
      await page.waitForTimeout(1700);
      assert.equal((await st(page)).n, 0, 'ambiance coupée en abandonnant');
      assert.deepEqual(errors, []);
      await ctx.close();
    }
    console.log('Méditation (son) : 3 ambiances, fondus, boucle, voix fr / en au bon moment, panneau Son, fichier manquant, textes lisibles (360 et 390 px).');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
