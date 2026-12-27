const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {APP_VERSION} = require('../runelift-config');

/* 12.16.4 : onglet Cardio. Ordre des blocs (7 derniers jours, Cardio en direct, Convertisseur et saisie), une seule rangée
   d'activités partagée, interrupteur GPS, « Par pas » / « Temps et vitesse », estimation en direct, ajout à l'historique,
   démarrage du cardio en direct avec la même activité. 360 et 390 px, fr et en.
   Usage : node tests/cardio-browser.js http://localhost:8770/ */
const BASE = process.argv[2] || 'http://localhost:8770/';

async function open(browser, w, h, lang = 'fr') {
  const ctx = await browser.newContext({viewport: {width: w, height: h}, hasTouch: true, isMobile: true, locale: 'fr-CA', reducedMotion: 'reduce'});
  const page = await ctx.newPage();
  page.setDefaultTimeout(7000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route(/^https:\/\//, route => route.abort());
  await page.addInitScript(([v, lang]) => localStorage.setItem('carnet-muscu-v1', JSON.stringify({
    settings: {onboarded: true, game: false, lang, unit: 'lb', theme: 'oled', seenVer: v, newsDay: '2026-12-08', obAsk: true, tour: {main: 1, wo: 1}, me: {h: 178, age: 30, sex: 'm'}},
    body: [{id: 'b', d: '2026-12-01', w: 180, m: {}}]})), [APP_VERSION, lang]);
  await page.goto(BASE);
  await page.waitForFunction(() => typeof vCardio === 'function');
  await page.evaluate(() => {
    obClose(); closeAll();
    const day = k => new Date(Date.now() - k * 864e5).toISOString();
    S.history = [[6, 40, 300, 3000], [4, 30, 250, 2500], [0, 20, 150, 1800]].map(([k, mn, kc, st], i) => ({id: 'c' + i, routineName: 'Cardio', date: day(k), duration: mn, exercises: [{name: 'Course', sets: [{w: '', r: mn, u: 'c', kc, st}]}]}));
    setRoot('cardio'); render();
  });
  return {ctx, page, errors};
}

async function main() {
  const browser = await chromium.launch({headless: true});
  try {
    for (const [w, h] of [[360, 760], [390, 844]]) {
      const {ctx, page, errors} = await open(browser, w, h);
      /* 1. Ordre et carte des 7 derniers jours */
      const order = await page.evaluate(() => [...document.querySelector('.cdhome').children].filter(e => ['cd-week', 'cd-live', 'cd-conv'].some(c => e.classList.contains(c))).slice(0, 3).map(e => ['cd-week', 'cd-live', 'cd-conv'].find(c => e.classList.contains(c))));
      assert.deepEqual(order, ['cd-week', 'cd-live', 'cd-conv'], `${w} px : ordre des blocs`);
      assert.deepEqual(await page.locator('.cd-stats b').evaluateAll(g => g.map(b => b.textContent.replace(/\s/g, ''))), ['90', '700', '7300']);
      assert.equal(await page.locator('.cd-bars span').count(), 7);
      assert.equal(await page.locator('.cd-bars span.on').count(), 3, 'jours actifs mis en valeur');
      assert.equal(await page.locator('.cd-bars span.td.on').count(), 1, 'aujourd’hui, dernier jour');
      /* 2. Une seule rangée d'activités, partagée */
      assert.equal(await page.locator('.cd-k').count(), 8, 'sept machines et la tuile Sport (tests/sports-browser.js)');
      assert.equal(await page.locator('[data-act="cl-kind"]').count(), 0, 'plus de sélecteur en double');
      assert.equal(await page.locator('.cd-conv .cd-k').count(), 0);
      await page.locator('.cd-k[data-k="walk"]').click();
      assert.equal(await page.locator('.cd-k.on').getAttribute('data-k'), 'walk');
      assert.equal((await page.locator('.cd-kn').textContent()).trim(), 'Tapis / marche', 'le convertisseur suit l’activité choisie');
      /* 3. Interrupteur GPS */
      const sw = page.locator('.cd-sw');
      assert.equal(await sw.getAttribute('role'), 'switch');
      const on0 = await sw.getAttribute('aria-checked');
      await sw.click();
      assert.notEqual(await page.locator('.cd-sw').getAttribute('aria-checked'), on0);
      assert.match(await page.locator('.cd-gt').textContent(), on0 === 'true' ? /Désactivé/ : /Activé/);
      await page.locator('.cd-sw').click();
      await page.locator('.cd-k[data-k="ell"]').click();
      assert.equal(await page.locator('.cd-sw').count(), 0, 'pas de GPS pour l’elliptique');
      assert.deepEqual(await page.locator('#cvin input').evaluateAll(g => g.map(i => i.dataset.cv)), ['min', 'level']);
      /* 4. Par pas / Temps et vitesse, estimation en direct */
      await page.locator('.cd-k[data-k="walk"]').click();
      await page.locator('[data-act="cv-mode"][data-m="steps"]').click();
      assert.deepEqual(await page.locator('#cvin input').evaluateAll(g => g.map(i => i.dataset.cv)), ['steps', 'inc', 'kmh']);
      await page.locator('[data-cv="steps"]').fill('1000');
      await page.locator('[data-cv="inc"]').fill('15');
      assert.match(await page.locator('.cd-est').textContent(), /Valeurs estimées : ~\d+ kcal · [\d,]+ km · [\d\s ]+ pas éq\./);
      assert.match(await page.locator('.cd-eq').textContent(), /1[\s ]000 pas à 15 % ≈/);
      await page.locator('[data-act="cv-mode"][data-m="time"]').click();
      assert.deepEqual(await page.locator('#cvin input').evaluateAll(g => g.map(i => i.dataset.cv)), ['min', 'kmh', 'inc']);
      await page.locator('[data-cv="min"]').fill('20');
      await page.locator('[data-cv="kmh"]').fill('5');
      await page.locator('[data-cv="inc"]').fill('0');
      assert.match(await page.locator('.cd-est').textContent(), /~\d+ kcal/);
      const grid = await page.locator('.cd-grid').evaluate(g => getComputedStyle(g).gridTemplateColumns.split(' ').length);
      assert.equal(grid, 3, 'trois champs sur une ligne');
      /* 5. Bouton secondaire « Ajouter à mon historique » */
      const save = page.locator('.cd-save');
      assert.equal(await save.evaluate(b => b.classList.contains('primary')), false, 'bouton secondaire');
      await save.click();
      assert.equal(await page.evaluate(() => S.history.length), 4);
      assert.deepEqual(await page.evaluate(() => S.history.filter(h => h.exercises[0].name === 'Tapis roulant (marche)').map(h => [h.duration, h.exercises[0].sets[0].u])), [[20, 'c']], 'séance de tapis de 20 min ajoutée');
      /* 6. Rien ne déborde, et Démarrer lance le cardio en direct avec la même activité */
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'pas de débordement horizontal');
      await page.locator('.cd-k[data-k="bike"]').click();
      await page.locator('.cd-go[data-act="cl-start"]').click();
      assert.equal(await page.evaluate(() => [cur().v, S.active.cl.k].join()), 'clive,bike');
      await page.evaluate(() => { S.active = null; save(); setRoot('cardio'); render(); });
      assert.deepEqual(errors, []);
      await ctx.close();
    }
    /* 7. Anglais */
    const en = await open(browser, 390, 844, 'en');
    await en.page.evaluate(() => { S.settings.lang = 'en'; applyLang(); setRoot('cardio'); render(); });
    assert.match(await en.page.locator('.cd-week').textContent(), /Last 7 days/i);
    assert.match(await en.page.locator('.cd-live').textContent(), /Live cardio.*Start the session/s);
    assert.match(await en.page.locator('.cd-conv').textContent(), /Converter and log.*Time and speed.*Add to my history/s);
    await en.ctx.close();
    console.log('Cardio : 7 derniers jours, une seule rangée d’activités partagée, interrupteur GPS, Par pas / Temps et vitesse, estimation, ajout et départ en direct (360 et 390 px, fr et en).');
  } finally { await browser.close(); }
}
main().catch(e => { console.error(e); process.exit(1); });
