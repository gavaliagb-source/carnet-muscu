const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {APP_VERSION} = require('../runelift-config');

async function main() {
  const browser = await chromium.launch({headless: true});
  try {
    const page = await browser.newPage({viewport: {width: 320, height: 700}, timezoneId: 'America/Toronto',
      locale: 'fr-CA', reducedMotion: 'reduce'});
    page.setDefaultTimeout(7000);
    await page.clock.setFixedTime(new Date('2026-12-02T18:00:00Z'));
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.route(/^https:\/\//, route => route.abort());
    await page.addInitScript(version => {
      if (!localStorage.getItem('carnet-muscu-v1')) localStorage.setItem('carnet-muscu-v1', JSON.stringify({
        settings: {onboarded: true, game: true, lang: 'fr', theme: 'oled', seenVer: version,
          newsDay: '2026-12-02', obAsk: true, tour: {main: 1, wo: 1}, name: 'Test'}
      }));
    }, APP_VERSION);
    await page.goto(process.argv[2] || 'http://localhost:8770/');
    await page.evaluate(() => {
      obClose(); closeAll();
      S.history = [{id: 'last', date: new Date().toISOString(), routineName: 'Jambes', duration: 30, exercises: []}];
      S.comp = {act: 'ours', own: {ours: {n: 'kiwi', h: 75, pd: 3}},
        hd: {d: dkey(new Date()), n: 3, g: {wo: 1}}};
      fakeAct('comp-info');
    });
    const sheet = page.locator('#cpinfo');
    const content = sheet.locator('.cpfscroll');
    const footer = sheet.locator('.cpfactions');
    assert.equal(await sheet.locator('h2').textContent(), 'kiwi');
    assert.match(await sheet.locator('.cpfkind').textContent(), /Ours/);
    assert.match(await sheet.locator('.cpfmood').textContent(), /Content/);
    /* Phase 4 : formes aux niveaux 1, 10, 20, 30 (75 cœurs d'avant = jeune, niveau 10 à 20) */
    assert.deepEqual(await sheet.locator('.cpfstages li').evaluateAll(items => items.map(i => i.dataset.lv)),
      ['1', '10', '20', '30']);
    assert.equal(await sheet.locator('.cpfstages [aria-current="step"]').getAttribute('data-lv'), '10');
    assert.equal(await sheet.locator('.cpsrc2').evaluate(el => getComputedStyle(el).gridTemplateColumns.split(' ').length), 2);
    assert.equal(await sheet.locator('.cpsrc2 [data-heart-source]').count(), 5);
    assert.match(await sheet.locator('[data-heart-source="wo"]').textContent(), /Validé/);
    const ranks = sheet.locator('.cprank');
    assert.equal(await ranks.count(), 3);
    assert.deepEqual(await ranks.evaluateAll(items => items.map(r => r.dataset.state)), ['active', 'locked', 'locked']);
    const footerBefore = await footer.boundingBox();
    await content.evaluate(el => { el.scrollTop = el.scrollHeight; });
    assert.ok(await content.evaluate(el => el.scrollTop > 0));
    assert.deepEqual(await footer.boundingBox(), footerBefore);
    assert.equal(await content.evaluate(el => el.scrollWidth === el.clientWidth), true);
    await footer.getByRole('button', {name: /Caresser/}).click();
    await page.waitForFunction(() => S.comp.own.ours.h === 78 && S.comp.own.ours.pd === 0);
    assert.equal(await sheet.count(), 1);
    for (const theme of ['oled', 'clair']) {
      await page.evaluate(theme => { S.settings.theme = theme; applyTheme(); }, theme);
      const bounds = await sheet.locator('.cpfstages .cpfstagepoints').evaluateAll(el =>
        el.map(b => ({left: b.getBoundingClientRect().left, right: b.getBoundingClientRect().right})));
      assert.ok(bounds.slice(1).every((b, i) => b.left >= bounds[i].right));
    }
    await sheet.getByRole('button', {name: 'Fermer', exact: true}).click();
    await page.evaluate(() => { setRoot('profile'); go('setp', {k: 'profil'}); });
    await page.locator('[data-act="ob-edit"]').click();
    const onboarding = page.locator('#ob');
    await onboarding.getByRole('heading', {name: 'Parle-nous de toi'}).waitFor();
    await onboarding.locator('#ob_w').fill('160');
    await onboarding.getByRole('button', {name: 'Annuler'}).click();
    await onboarding.waitFor({state: 'detached'});
    assert.equal(await page.evaluate(() => S.body.length), 0);
    assert.equal(await page.evaluate(() => cur().v), 'setp');
    await page.evaluate(() => {
      openOnboard();
      obSt.steps = ['home', 'prof', 'toi', 'obj', 'style', 'prog', 'ready'];
      obSt.i = 2;
      obRender();
    });
    await onboarding.getByRole('button', {name: 'Annuler'}).click();
    assert.equal(await page.evaluate(() => obSt.steps[obSt.i]), 'prof');
    await page.evaluate(() => obClose());
    await onboarding.waitFor({state: 'detached'});

    await page.evaluate(() => go('setp', {k: 'seance'}));
    const rests = page.locator('.rest-setting');
    assert.deepEqual(await rests.locator('.shd').allTextContents(), ['Repos entre les séries', 'Repos en superset']);
    await rests.locator('select[data-set="restWarm"]').selectOption('60');
    await rests.locator('select[data-set="restDrop"]').selectOption('90');
    await rests.locator('select[data-set="ssSmart"]').selectOption('off');
    await rests.locator('select[data-set="restSS"]').selectOption('20');
    assert.deepEqual(await page.evaluate(() => ['restWarm', 'restDrop', 'ssSmart', 'restSS'].map(k => String(S.settings[k]))),
      ['60', '90', 'off', '20']);

    await page.evaluate(() => {
      S.settings.rpeCol = true;
      S.routines = [{id: 'test', name: 'Jambes', exercises: [{name: 'Squat (Barre)', sets: 2, reps: '8', weight: 80}]}];
      startWorkout('test'); closeAll();
    });
    const rating = page.locator('#app [data-act="rpe-open"][data-e="0"][data-s="0"]');
    const picker = page.locator('#rpe-sheet');
    await rating.click();
    assert.equal(await rating.textContent(), '—');
    assert.equal(await picker.locator('.rpe-options button').count(), 8);
    await picker.getByRole('button', {name: '10', exact: true}).click();
    assert.equal(await rating.textContent(), '10');
    await rating.click();
    assert.equal(await picker.getByRole('button', {name: '10', exact: true}).getAttribute('aria-pressed'), 'true');
    await picker.getByRole('button', {name: '7,5', exact: true}).click();
    assert.equal(await rating.textContent(), '7,5');
    await rating.click();
    await picker.getByRole('button', {name: 'Annuler'}).click();
    assert.equal(await rating.textContent(), '7,5');
    await rating.click();
    await picker.getByRole('button', {name: 'Effacer la note'}).click();
    assert.equal(await rating.textContent(), '—');
    await rating.click();
    await picker.getByRole('button', {name: '8,5', exact: true}).click();
    await page.evaluate(() => saveLocal(true));
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem(KEY)).active.exercises[0].sets[0].rpe), 8.5);

    await page.evaluate(() => { startTimer(60); bigTimerOpen(); });
    const timer = page.locator('#fstimer');
    assert.equal(await timer.locator('button').count(), 3);
    assert.equal(await timer.locator('.bt-toggle').count(), 0);
    assert.equal(await timer.locator('.btcomp img').getAttribute('alt'), 'kiwi');
    await page.evaluate(() => { bigTimerClose(); stopTimer(); });
    assert.deepEqual(errors, []);
    console.log('Fiche familier, annulation, réglages de repos, RPE et minuteur vérifiés sur 320 px.');
  } finally {
    await browser.close();
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
