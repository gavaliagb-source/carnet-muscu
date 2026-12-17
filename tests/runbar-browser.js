/* 12.185.0 : barres des séances en cours. Étirements, Intervalles, Méditation et Chronomètre : la flèche ← du lecteur ramène à l'écran d'avant,
   la séance continue et une barre apparaît en bas, au-dessus de celle de la muscu (sans la cacher).
   Barre : toucher = rouvrir le lecteur, bouton rond = pause / reprise, × = Terminer / Abandonner (ou remise à zéro du chronomètre).
   Fini pendant que le lecteur est fermé : il se rouvre sur le résumé.
   Usage : node tests/runbar-browser.js http://localhost:8770/ */
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {APP_VERSION} = require('../runelift-config');
const BASE = process.argv[2] || 'http://localhost:8770/';

(async () => {
  const b = await chromium.launch();
  try {
    for (const [w, h] of [[390, 844], [884, 1000]]) {
      const ctx = await b.newContext({viewport: {width: w, height: h}, hasTouch: true, isMobile: true, locale: 'fr-CA', reducedMotion: 'reduce'});
      const page = await ctx.newPage(); page.setDefaultTimeout(7000);
      const errors = []; page.on('pageerror', e => errors.push(e.message));
      await page.route(/^https:\/\//, r => r.abort()); await page.route(/\.mp3$/, r => r.fulfill({status: 404, body: ''}));
      await page.addInitScript(v => { if (!localStorage.getItem('carnet-muscu-v1')) localStorage.setItem('carnet-muscu-v1', JSON.stringify({settings: {onboarded: true, game: false, lang: 'fr', unit: 'lb', theme: 'oled', seenVer: v, newsDay: '2026-12-08', obAsk: true, tour: {main: 1, wo: 1}, name: 'T'}})); }, APP_VERSION);
      await page.goto(BASE); await page.waitForFunction(() => typeof startStretchObj === 'function' && typeof updRunbars === 'function');
      const box = sel => page.evaluate(s => { const e = document.querySelector(s), r = e && e.getBoundingClientRect(); return r && r.height ? {t: r.top, b: r.bottom} : null; }, sel);
      const acts = () => page.locator('.modal .stmenu button').evaluateAll(g => g.map(x => x.dataset.act));

      /* 1. Étirements pendant une séance de muscu */
      await page.evaluate(() => { obClose(); closeAll(); startWorkout(S.routines[0].id); setRoot('train'); render();
        startStretchObj({id: 'st_t', n: ['Mobilité chevilles', 'Ankles'], items: [{n: ['Flexion de cheville à genoux', 'Knee to wall'], k: 'hold', sec: 60, sets: 1, sides: true}, {n: ['Chat-vache', 'Cat-cow'], k: 'reps', reps: 10, sets: 1}]}); });
      await page.waitForSelector('#stpw');
      assert.equal(await page.locator('#stpw [data-act="st-x"]').count(), 0, 'plus de × dans le lecteur');
      assert.equal(await page.locator('#runbars .rbar').count(), 0, 'pas de barre dans le lecteur');
      await page.locator('#stpw [data-act="st-back"]').click();
      assert.equal(await page.evaluate(() => cur().v), 'train', '← : écran d’avant');
      assert.equal(await page.evaluate(() => !!stp && !stp.done), true, 'la séance continue');
      await page.waitForSelector('#runbars .rb-st');
      assert.match(await page.locator('.rb-st').innerText(), /Flexion de cheville à genoux[\s\S]*1\/2/);
      const st = await box('.rb-st'), wb = await box('#wobar');
      assert.ok(st && wb && st.b <= wb.t, `barre des étirements au-dessus de celle de la muscu ${JSON.stringify([st, wb])}`);
      const t0 = await page.locator('.rb-st [data-rbt]').innerText();
      await page.waitForFunction(t => document.querySelector('.rb-st [data-rbt]').textContent !== t, t0, {timeout: 3000}); /* le temps descend */
      await page.locator('.rb-st [data-act="rb-pause"]').click();
      assert.equal(await page.evaluate(() => !!stp.paused), true, 'pause depuis la barre');
      assert.equal(await page.locator('.rb-st [data-act="rb-pause"]').getAttribute('aria-label'), 'Reprendre');
      await page.locator('.rb-st [data-act="rb-pause"]').click();
      assert.equal(await page.evaluate(() => stp.paused), null, 'reprise');
      /* Étape en répétitions : le bouton rond devient « Fait » */
      await page.evaluate(() => { stGoto(2); stp.end = Date.now() - 1; stTick(); updRunbars(); });
      assert.equal(await page.locator('.rb-st [data-act="rb-pause"]').getAttribute('aria-label'), 'Fait');
      assert.match(await page.locator('.rb-st').innerText(), /10 rép\./);
      await page.evaluate(() => stGoto(0));
      /* Toucher la barre : retour au lecteur ; ••• garde Terminer et Abandonner */
      await page.locator('.rb-st .wn').click();
      assert.equal(await page.evaluate(() => cur().v), 'stplay');
      await page.locator('#stpw [data-act="st-more"]').click();
      assert.deepEqual(await acts(), ['st-addset', 'st-fin', 'st-quit', 'close']);
      await page.locator('.modal [data-act="close"]').click();
      await page.locator('#stpw [data-act="st-back"]').click();
      /* × de la barre : Terminer / Abandonner / Continuer ; abandonner garde l'écran ouvert */
      await page.locator('.rb-st [data-act="rb-x"]').click();
      assert.deepEqual(await acts(), ['st-fin', 'st-quit', 'close']);
      await page.locator('.modal [data-act="st-quit"]').click();
      assert.equal(await page.evaluate(() => [stp, cur().v, document.querySelectorAll('#runbars .rbar').length].join()), ',train,0');
      assert.equal(await page.evaluate(() => (S.stretchLog || []).length), 0, 'abandon : rien d’enregistré');
      /* Coach : la saisie reste au-dessus des barres */
      await page.evaluate(() => { chr = {acc: 0, start: Date.now(), laps: []}; chrSave(); setRoot('coach'); render(); });
      await page.waitForTimeout(700);
      const inp = await box('.coachin'), rb = await box('#runbars');
      assert.ok(inp && rb && inp.b <= rb.t + 1, `saisie du Coach au-dessus des barres ${JSON.stringify([inp, rb])}`);
      await page.evaluate(() => { chr = {acc: 0, start: null, laps: []}; chrSave(); setRoot('train'); render(); });

      /* 2. Intervalles : ← et geste retour laissent tourner, × arrête, fin = lecteur rouvert */
      await page.evaluate(() => { S.timers = [{id: 'tt', n: 'Tabata', blocks: [{reps: 8, steps: [{n: 'Travail', mode: 'time', sec: 20, c: '#c0392b'}, {n: 'Repos', mode: 'time', sec: 10, c: '#1e7ad3'}]}]}]; startTimerRun('tt'); });
      await page.locator('#tmpl [data-act="close"]').click();
      assert.equal(await page.evaluate(() => [!!tmp, !!document.getElementById('tmplayer')].join()), 'true,false', '← : minuteur caché, toujours en marche');
      await page.waitForSelector('#runbars .rb-tm');
      assert.match(await page.locator('.rb-tm').innerText(), /Travail · Tabata[\s\S]*1\/8/);
      assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('.rb-tm')).getPropertyValue('--rbc').trim()), '#c0392b', 'couleur de l’étape');
      await page.locator('.rb-tm .wn').click();
      await page.waitForSelector('#tmplayer #tmpw');
      assert.equal(await page.locator('#runbars .rb-tm').count(), 0, 'pas de barre quand le lecteur est ouvert');
      await page.waitForTimeout(400); /* sentinelle du geste retour armée (hSync toutes les 250 ms) */
      await page.evaluate(() => history.back()); await page.waitForTimeout(300);
      assert.equal(await page.evaluate(() => [!!tmp, !!document.getElementById('tmplayer')].join()), 'true,false', 'geste retour : minuteur caché, toujours en marche');
      await page.locator('.rb-tm [data-act="rb-pause"]').click();
      assert.equal(await page.evaluate(() => tmp.paused != null), true, 'pause depuis la barre');
      await page.locator('.rb-tm [data-act="rb-x"]').click();
      await page.locator('.modal [data-act="tm-quit"]').click();
      assert.equal(await page.evaluate(() => [tmp, document.querySelectorAll('#runbars .rbar').length].join()), ',0', '× : minuteur arrêté');
      await page.evaluate(() => { startTimerRun('tt'); closeAll(); tmp.i = tmp.seq.length - 1; tmp.end = Date.now() - 1; });
      await page.waitForSelector('#tmplayer .stfinw');
      await page.locator('#tmplayer [data-act="close"]').last().click();
      assert.equal(await page.evaluate(() => tmp), null, 'fin vue puis fermée');

      /* 3. Méditation */
      await page.evaluate(() => medStart('free', {dur: 5}));
      await page.locator('#medbox [data-act="close"]').click();
      assert.equal(await page.evaluate(() => !!medp && !medp.done && !document.getElementById('medplayer')), true, '← : méditation cachée, toujours en marche');
      await page.waitForSelector('#runbars .rb-md');
      assert.match(await page.locator('.rb-md').innerText(), /Méditation libre[\s\S]*Prépare-toi/);
      await page.locator('.rb-md [data-act="rb-pause"]').click();
      assert.equal(await page.evaluate(() => medp.prep.t), null, 'pause pendant la préparation');
      await page.locator('.rb-md [data-act="rb-x"]').click();
      assert.deepEqual(await acts(), ['med-xfin', 'med-quit', 'close']);
      await page.locator('.modal [data-act="close"]').click();
      await page.evaluate(() => { medp.prep = null; medp.acc = medp.dur - 400; medp.run = Date.now(); });
      await page.waitForSelector('#medplayer .stfinw');
      assert.equal(await page.evaluate(() => (S.medLog || []).length), 1, 'finie en arrière-plan : enregistrée');
      await page.locator('#medplayer [data-act="close"]').click();
      assert.equal(await page.evaluate(() => medp), null);

      /* 4. Chronomètre */
      await page.evaluate(() => { chr = {acc: 0, start: null, laps: []}; chrOpen(true); });
      await page.locator('#chrbox [data-act="close"]').click();
      await page.waitForSelector('#runbars .rb-ch');
      await page.locator('.rb-ch [data-act="rb-pause"]').click();
      assert.equal(await page.evaluate(() => chr.start), null, 'chrono en pause');
      await page.locator('.rb-ch [data-act="rb-x"]').click();
      await page.locator('.modal [data-act="chr-zero"]').click();
      assert.equal(await page.evaluate(() => [chr.acc, document.querySelectorAll('#runbars .rbar').length].join()), '0,0', 'chrono remis à zéro');
      assert.equal(await page.evaluate(() => document.body.classList.contains('rb')), false);
      assert.deepEqual(errors, []);
      await ctx.close();
    }
    console.log('Barres des séances en cours : OK');
  } finally { await b.close(); }
})().catch(e => { console.error(e); process.exit(1); });
