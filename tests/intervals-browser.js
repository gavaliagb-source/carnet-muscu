const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {APP_VERSION} = require('../runelift-config');

/* 12.16.5 : suite Intervalles. Accueil (Chronomètre sur une ligne, + Nouveau, cartes à pilules, •••), minuteur en cours plein écran
   (anneau à la couleur de l'étape, -15/+15, Ensuite, réps « Fait », ×), chronomètre (cadran, Tour / Démarrer / Réinitialiser, tours),
   éditeur plein écran (étapes à barre de couleur, barre du bas). Portrait 360 et 390 px, paysage 844×390 et 800×360, fr et en.
   Usage : node tests/intervals-browser.js http://localhost:8770/ */
const BASE = process.argv[2] || 'http://localhost:8770/';

async function open(browser, w, h) {
  const ctx = await browser.newContext({viewport: {width: w, height: h}, hasTouch: true, isMobile: true, locale: 'fr-CA', reducedMotion: 'reduce'});
  const page = await ctx.newPage();
  page.setDefaultTimeout(7000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('dialog', d => { errors.push('boîte du téléphone : ' + d.message()); d.dismiss(); });
  await page.route(/^https:\/\//, route => route.abort());
  await page.addInitScript(v => localStorage.setItem('carnet-muscu-v1', JSON.stringify({settings: {onboarded: true, game: false, lang: 'fr', unit: 'lb', theme: 'oled', seenVer: v, newsDay: '2026-12-08', obAsk: true, tour: {main: 1, wo: 1}}})), APP_VERSION);
  await page.goto(BASE);
  await page.waitForFunction(() => typeof vTimers === 'function');
  await page.evaluate(() => { obClose(); closeAll(); chr = {acc: 0, start: null, laps: []}; setRoot('timers'); render(); });
  return {ctx, page, errors};
}
/* Un écran plein : rien ne dépasse et rien ne défile ; la barre du bas de l'appli est cachée dessous */
const fits = (page, root) => page.evaluate(root => {
  const el = document.querySelector(root), r = el.getBoundingClientRect();
  const bad = [...el.querySelectorAll('*')].filter(e => { const b = e.getBoundingClientRect(); return b.height && !e.closest('.tme-body, .chlaps2') && (b.bottom > innerHeight + 1 || b.right > innerWidth + 1 || b.left < -1); });
  return {full: Math.round(r.top) === 0 && Math.round(r.height) === innerHeight && Math.round(r.width) === innerWidth, bad: bad.map(e => (e.className.baseVal ?? e.className) || e.tagName).slice(0, 4)};
}, root);

async function main() {
  const browser = await chromium.launch({headless: true});
  try {
    /* 1. Accueil */
    {
      const {ctx, page, errors} = await open(browser, 390, 844);
      assert.equal(await page.locator('.tm-chcard [data-act="chr-open"]').count(), 1, 'Chronomètre sur une ligne avec ▶');
      assert.equal(await page.locator('#app [data-act="tm-new"], #app .sthome > .sh-h [data-act="pcode"]').count(), 0, 'plus de Coller / + Créer côte à côte');
      await page.locator('.sh-new[data-act="tm-newmenu"]').click();
      assert.deepEqual(await page.locator('.modal [data-act="tmn-pick"]').evaluateAll(g => g.map(b => b.dataset.a)), ['tm-new', 'pcode']);
      await page.evaluate(() => closeAll());
      const card = page.locator('.tm-card[data-id="t_tabata"]');
      assert.equal((await card.locator('.tm-tot').textContent()).trim(), '04:00');
      assert.deepEqual(await card.locator('.tm-pill').evaluateAll(g => g.map(p => p.innerText.replace(/\s+/g, ' ').trim())), ['Préparer 00:10', 'Travail 00:20', 'Repos 00:10']);
      assert.equal((await card.locator('.tm-x').textContent()).trim(), '8×');
      assert.equal(await card.locator('.tm-pill i').first().evaluate(i => getComputedStyle(i).backgroundColor), 'rgb(200, 80, 0)', 'point de la couleur de l’étape');
      assert.notEqual(await card.locator('.tm-pill').first().evaluate(p => getComputedStyle(p).backgroundColor), 'rgb(200, 80, 0)', 'plus de gros bloc plein');
      await card.locator('[data-act="tm-menu"]').click();
      assert.deepEqual(await page.locator('.modal .sh-opt').evaluateAll(g => g.map(b => b.dataset.act)), ['tm-share', 'tm-copy', 'tm-del']);
      await page.evaluate(() => closeAll());
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
      assert.deepEqual(errors, []);
      await ctx.close();
    }
    /* 2. Minuteur en cours, 3. Chronomètre, 4. Éditeur : quatre tailles d'écran */
    for (const [w, h] of [[360, 760], [390, 844], [844, 390], [800, 360]]) {
      const {ctx, page, errors} = await open(browser, w, h);
      await page.locator('.tm-card[data-id="t_tabata"] [data-act="tm-go"]').click();
      assert.deepEqual(await fits(page, '#tmplayer'), {full: true, bad: []}, `minuteur ${w}×${h}`);
      assert.equal(await page.evaluate(() => getComputedStyle(document.getElementById('tmpw')).getPropertyValue('--ph').trim()), '#c85000', 'anneau à la couleur de Préparer');
      assert.equal((await page.locator('.tmnum em').textContent()).trim(), 'Préparer');
      assert.match(await page.locator('#tmbig').textContent(), /^00:(10|09)$/);
      assert.match(await page.locator('#tmrem').textContent(), /^Reste \d\d:\d\d$/);
      assert.match(await page.locator('#tmpl .stnextp').textContent(), /Ensuite : Travail · 00:20/);
      assert.equal(await page.locator('#tmpl .stnextp .tm-dot').evaluate(i => getComputedStyle(i).backgroundColor), 'rgb(192, 57, 43)', 'point de la prochaine étape');
      assert.equal(await page.locator('#tmpl .stlofi').count(), 0, 'pas de lecteur musical');
      const left = () => page.evaluate(() => Math.round((tmp.end - Date.now()) / 1000));
      const l0 = await left();
      await page.locator('[data-act="tm-add15"]').click();
      assert.ok(Math.abs(await left() - (l0 + 15)) <= 1, '+15 s');
      await page.locator('[data-act="tm-sub15"]').click();
      assert.ok(Math.abs(await left() - l0) <= 1, '-15 s');
      await page.locator('#tmpl .stmb[data-act="tm-next"]').click();
      assert.equal((await page.locator('.tm-bt').textContent()).trim(), 'Tabata 20 s / 10 s × 8', 'en-tête : le nom seulement');
      assert.equal((await page.locator('.tmnum small').textContent()).trim(), 'Série 1 / 8', 'la série est dans le cercle');
      if (h > w) { const [ring, bar] = await Promise.all(['#tmpl .string2', '#tmpl .stbar'].map(sel => page.locator(sel).boundingBox())); assert.ok(ring.width >= Math.min(w * .58, h * .38, 290), `cercle agrandi : ${ring.width}`); assert.ok(ring.y - (bar.y + bar.height) < h * .3, 'moins de vide au-dessus du cercle'); }
      assert.equal(await page.evaluate(() => getComputedStyle(document.getElementById('tmpw')).getPropertyValue('--ph').trim()), '#c0392b', 'anneau à la couleur de Travail');
      await page.locator('#tmpl [data-act="tm-pause"]').click();
      assert.equal(await page.evaluate(() => tmp.paused != null), true, 'Pause');
      await page.locator('#tmpl [data-act="tm-x"]').click();
      await page.locator('.modal [data-act="tm-quit"]').click();
      assert.equal(await page.evaluate(() => [tmp, document.getElementById('tmplayer')].every(x => !x)), true, '× : minuteur arrêté');
      /* Étape en réps : « Fait » */
      await page.evaluate(() => { S.timers = [{id: 'tr', n: 'Pompes', blocks: [{reps: 2, steps: [{n: 'Pompes', mode: 'reps', reps: 12, sec: 0, c: '#c0392b'}, {n: 'Repos', mode: 'time', sec: 30, c: '#1e7ad3'}]}]}]; startTimerRun('tr'); });
      assert.equal((await page.locator('#tmbig').textContent()).trim(), '12');
      assert.equal(await page.locator('[data-act="tm-sub15"]').isDisabled(), true);
      await page.locator('#tmpl .tm-done').click();
      assert.equal((await page.locator('.tmnum em').textContent()).trim(), 'Repos');
      await page.evaluate(() => closeAll());
      /* Chronomètre */
      await page.evaluate(() => { chr = {acc: 0, start: null, laps: []}; render(); });
      await page.locator('.tm-chcard [data-act="chr-open"]').click();
      assert.deepEqual(await fits(page, '#chrplayer'), {full: true, bad: []}, `chronomètre ${w}×${h}`);
      assert.equal(await page.evaluate(() => !!chr.start), true, '▶ démarre');
      assert.equal(await page.locator('.sw-big').evaluate(b => getComputedStyle(b).fontVariantNumeric), 'tabular-nums');
      assert.equal(await page.locator('#chrplayer .chcb').count(), 2, 'Tour et Réinitialiser visibles');
      await page.waitForTimeout(150);
      await page.locator('[data-act="chr-lap"]').click();
      await page.waitForTimeout(150);
      await page.locator('[data-act="chr-lap"]').click();
      assert.equal(await page.locator('.sw-lap').count(), 2);
      assert.match(await page.locator('.sw-lap').first().textContent(), /Tour 2.*[+−]00:00/);
      await page.locator('[data-act="chr-toggle"]').click();
      assert.equal(await page.evaluate(() => chr.start), null, 'Pause');
      assert.equal(await page.locator('[data-act="chr-lap"]').isDisabled(), true, 'Tour seulement en marche');
      await page.locator('[data-act="chr-reset"]').click();
      assert.deepEqual(await page.evaluate(() => [chr.acc, chr.laps.length]), [0, 0]);
      await page.evaluate(() => closeAll());
      /* Éditeur */
      await page.evaluate(() => openTmEdit(TM_PRESETS[1]));
      assert.deepEqual(await fits(page, '#tmedit'), {full: true, bad: []}, `éditeur ${w}×${h}`);
      assert.equal(await page.locator('.tme-step').count(), 3);
      assert.equal(await page.locator('.tme-step').first().evaluate(e => getComputedStyle(e.querySelector('.tme-bar2')).backgroundColor), 'rgb(200, 80, 0)', 'barre de la couleur de l’étape');
      assert.equal((await page.locator('#tmtot').textContent()).trim(), '04:00');
      const foot = await page.locator('.tme-foot').boundingBox();
      assert.ok(foot.y + foot.height <= h + 1, 'barre du bas visible');
      await page.locator('.tme-step').nth(1).locator('[data-act="tm-step"][data-d="1"]').click();
      assert.equal((await page.locator('.tme-step').nth(1).locator('.tme-v').textContent()).trim(), '00:21');
      await page.locator('.tme-step').nth(1).locator('.tme-v').click();
      await page.fill('#asktin', '1:30'); await page.click('.askt [data-askc="1"]'); /* 12.252.0 : fenêtre de l'appli, plus la boîte du téléphone */
      assert.equal((await page.locator('.tme-step').nth(1).locator('.tme-v').textContent()).trim(), '01:30', 'saisie directe au toucher');
      await page.locator('.tme-step').nth(1).locator('[data-act="tm-mode"][data-v="reps"]').click();
      assert.match(await page.locator('.tme-step').nth(1).locator('.tme-v').textContent(), /rép\./);
      await page.locator('.tme-step').nth(1).locator('.tme-bar2').click();
      assert.ok(await page.locator('.modal [data-act="tm-col"]').count() > 4, 'barre de couleur → sélecteur');
      await page.locator('.modal [data-act="tm-col"]').first().click();
      await page.locator('.tme-add').click();
      assert.equal(await page.locator('.tme-block').count(), 3);
      await page.locator('.tme-save').click();
      assert.equal(await page.evaluate(() => S.timers.some(t => t.blocks && t.blocks.length === 3)), true, 'minuteur enregistré');
      assert.deepEqual(errors, []);
      await ctx.close();
    }
    /* 5. Anglais */
    {
      const {ctx, page} = await open(browser, 390, 844);
      await page.evaluate(() => { S.settings.lang = 'en'; applyLang(); render(); });
      assert.match(await page.locator('.tm-chcard').textContent(), /Stopwatch/);
      assert.match(await page.locator('.sthome').textContent(), /My timers.*New/s);
      await page.locator('.tm-card[data-id="t_tabata"] [data-act="tm-go"]').click();
      assert.match(await page.locator('#tmpl').textContent(), /Get ready.*Next: Work/s);
      await ctx.close();
    }
    console.log('Intervalles : accueil, minuteur plein écran (couleur d’étape, -15/+15, réps, ×), chronomètre (tours, écarts), éditeur (barre de couleur, barre du bas), 360/390 px et paysage, fr et en.');
  } finally { await browser.close(); }
}
main().catch(e => { console.error(e); process.exit(1); });
