const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {APP_VERSION} = require('../runelift-config');

/* 12.16.7 : historiques Cardio et Étirements (et Méditation dès qu'elle existe). Carte de la semaine cliquable (chevron),
   période Semaine | Mois | Année, totaux et barres, filtre de mesure, calendrier (pastilles + nom court), détail du jour ou du mois.
   Carrousel Cardio : la 5e activité dépasse à droite. 360 et 390 px, fr et en.
   Usage : node tests/history-browser.js http://localhost:8770/ */
const BASE = process.argv[2] || 'http://localhost:8770/';

async function open(browser, w, h) {
  const ctx = await browser.newContext({viewport: {width: w, height: h}, hasTouch: true, isMobile: true, locale: 'fr-CA', reducedMotion: 'reduce', timezoneId: 'America/Toronto'});
  const page = await ctx.newPage();
  page.setDefaultTimeout(7000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.clock.setFixedTime(new Date('2026-12-08T20:00:00-05:00'));
  await page.route(/^https:\/\//, route => route.abort());
  await page.addInitScript(v => localStorage.setItem('carnet-muscu-v1', JSON.stringify({settings: {onboarded: true, game: false, lang: 'fr', unit: 'lb', theme: 'oled', seenVer: v, newsDay: '2026-12-08', obAsk: true, tour: {main: 1, wo: 1}}})), APP_VERSION);
  await page.goto(BASE);
  await page.waitForFunction(() => typeof vActHist === 'function');
  await page.evaluate(() => {
    obClose(); closeAll();
    const day = (m, d) => new Date(2026, m, d, 18).toISOString();
    S.history = [[11, 1, 'Course', 30, 290], [11, 4, 'Vélo extérieur', 45, 380], [11, 6, 'Tapis roulant (marche)', 40, 200], [11, 8, 'Course', 32, 290], [9, 12, 'Rameur', 20, 180]]
      .map(([m, d, n, mn, kc], i) => ({id: 'c' + i, routineName: 'Cardio', date: day(m, d), duration: mn, exercises: [{name: n, sets: [{w: '', r: mn, u: 'c', kc, st: mn * 100}]}]}));
    S.history.push({id: 'w1', routineName: 'Upper A', date: day(11, 7), duration: 50, exercises: [{name: 'Développé couché (Barre)', sets: [{w: 100, r: 8}]}]});
    S.stretchLog = [[1, 'Après Upper', 420, 'p'], [3, 'Étirement libre', 300, 'st_free'], [8, 'Après Lower', 480, 'p']].map(([d, n, sec, rid], i) => ({id: 's' + i, date: day(11, d), name: n, sec, rid, items: []}));
    setRoot('cardio'); render();
  });
  return {ctx, page, errors};
}

async function main() {
  const browser = await chromium.launch({headless: true});
  try {
    for (const [w, h] of [[360, 760], [390, 844]]) {
      const {ctx, page, errors} = await open(browser, w, h);
      /* Carrousel : la 5e activité dépasse */
      const peek = await page.evaluate(() => { const box = document.querySelector('.cd-kinds').getBoundingClientRect(), e = document.querySelectorAll('.cd-k')[4].getBoundingClientRect(); return e.left < box.right - 8 && e.right > box.right; });
      assert.equal(peek, true, `${w} px : la 5e activité dépasse à droite`);
      /* Historique de cardio */
      assert.equal(await page.locator('.cd-week .ah-chev').count(), 1, 'chevron');
      await page.locator('.cd-week').click();
      assert.equal((await page.locator('#title').textContent()).trim(), 'Historique de cardio');
      assert.deepEqual(await page.locator('.ah-per button').evaluateAll(g => g.map(b => b.textContent.trim())), ['Semaine', 'Mois', 'Année']);
      assert.deepEqual(await page.locator('.ah-sum .cd-stats b').evaluateAll(g => g.map(b => b.textContent.replace(/\s/g, ''))), ['147', '1160', '4'], 'mois de décembre');
      assert.deepEqual(await page.locator('.ah-col small').evaluateAll(g => g.map(x => x.textContent)), ['S1', 'S2', 'S3', 'S4', 'S5']);
      assert.deepEqual(await page.locator('.ah-met button').evaluateAll(g => g.map(b => b.textContent.trim())), ['Min', 'Kcal', 'Pas']);
      assert.deepEqual(await page.locator('.ah-d.has small').evaluateAll(g => g.map(x => x.textContent)), ['Course', 'Vélo', 'Tapis', 'Course'], 'nom court sous chaque jour actif');
      assert.equal(await page.locator('.ah-list .ah-row').count(), 4, 'détail du mois');
      await page.locator('.ah-d[data-d="2026-12-04"]').click();
      assert.equal(await page.locator('.ah-d.sel').count(), 1, 'anneau de sélection');
      assert.equal(await page.locator('.ah-list .ah-row').count(), 1);
      assert.match(await page.locator('.ah-list').textContent(), /Vélo extérieur.*45 min · 380 kcal/s);
      await page.locator('.ah-met button', {hasText: 'Kcal'}).click();
      assert.equal(await page.locator('.ah-met button.on').textContent(), 'Kcal');
      await page.locator('.ah-per button', {hasText: 'Semaine'}).click();
      assert.equal(await page.locator('.ah-col').count(), 7, 'semaine : une barre par jour');
      assert.deepEqual(await page.locator('.ah-sum .cd-stats b').evaluateAll(g => g.map(b => b.textContent.replace(/\s/g, ''))), ['32', '290', '1'], 'semaine du lundi 7 au dimanche 13');
      await page.locator('.ah-per button', {hasText: 'Année'}).click();
      assert.equal(await page.locator('.ah-col').count(), 12, 'année : une barre par mois');
      assert.equal(await page.locator('.ah-sum .cd-stats b').first().textContent(), '167');
      await page.locator('.ah-per button', {hasText: 'Mois'}).click();
      await page.locator('.ah-nav[data-d="-1"]').click();
      await page.locator('.ah-nav[data-d="-1"]').click();
      assert.match(await page.locator('.ah-ch b').textContent(), /octobre 2026/i);
      assert.deepEqual(await page.locator('.ah-d.has small').evaluateAll(g => g.map(x => x.textContent)), ['Rameur']);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'pas de débordement');
      /* Historique des étirements */
      await page.evaluate(() => { setRoot('stretch'); render(); });
      assert.equal(await page.locator('.sh-week .ah-chev').count(), 1);
      await page.locator('.sh-week').click();
      assert.equal((await page.locator('#title').textContent()).trim(), 'Historique des étirements');
      assert.deepEqual(await page.locator('.ah-met button').evaluateAll(g => g.map(b => b.textContent.trim())), ['Min', 'Séances']);
      assert.deepEqual(await page.locator('.ah-sum .cd-stats b').evaluateAll(g => g.map(b => b.textContent)), ['20', '3']);
      assert.deepEqual(await page.locator('.ah-d.has small').evaluateAll(g => g.map(x => x.textContent)), ['Upper', 'Libre', 'Lower']);
      await page.locator('.ah-met button', {hasText: 'Séances'}).click();
      assert.equal(await page.locator('.ah-col em').evaluateAll(g => g.filter(e => parseFloat(e.style.height) > 0).length), 2, 'deux semaines avec des séances');
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
      assert.deepEqual(errors, []);
      await ctx.close();
    }
    const {ctx, page} = await open(browser, 390, 844);
    await page.evaluate(() => { S.settings.lang = 'en'; applyLang(); go('ahist', {k: 'cardio'}); });
    assert.match(await page.locator('#title').textContent(), /Cardio history/);
    assert.match(await page.locator('.ahist').textContent(), /Week.*Month.*Year.*Summary and chart/s);
    await ctx.close();
    console.log('Historiques Cardio et Étirements : carte cliquable, Semaine / Mois / Année, totaux et barres, filtre, calendrier, détail ; carrousel Cardio qui dépasse (360 et 390 px, fr et en).');
  } finally { await browser.close(); }
}
main().catch(e => { console.error(e); process.exit(1); });
