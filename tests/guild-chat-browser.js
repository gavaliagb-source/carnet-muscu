const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {APP_VERSION} = require('../runelift-config');

async function main() {
  const browser = await chromium.launch({headless: true});
  try {
    const page = await browser.newPage({
      viewport: {width: 320, height: 690}, timezoneId: 'America/Toronto', locale: 'fr-CA', serviceWorkers: 'block'
    });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.setDefaultTimeout(6500);
    await page.clock.setFixedTime(new Date('2026-12-02T18:00:00Z'));
    await page.route(/^https:\/\//, route => route.abort());
    await page.addInitScript(version => {
      localStorage.setItem('carnet-muscu-v1', JSON.stringify({
        settings: {onboarded: true, game: true, lang: 'fr', seenVer: version,
          newsDay: '2026-12-02', obAsk: true, tour: {main: 1, wo: 1}}
      }));
    }, APP_VERSION);
    await page.goto(process.argv[2] || 'http://localhost:8770/');
    await page.evaluate(() => {
      obClose(); closeAll();
      const date = n => new Date(Date.now() + n).toISOString();
      window.chatChanges = [];
      S.guild = {id: 'GUILD0', me: 'me', name: 'Test', mem: [
        {uid: 'them', n: 'Sam', cm: [
          {t: date(-2 * 864e5), x: 'Ancien message'}, {t: date(-864e5), x: 'Hier premier'},
          {t: date(-864e5 + 60000), x: 'New record: Bench Press 135 lb × 10'}
        ]},
        {uid: 'me', n: 'Alex', cm: [
          {t: date(-120000), x: 'Mon premier message'}, {t: date(-60000), x: 'Mon deuxième message'}
        ]}
      ]};
      const document = field => S.guild.mem.find(m => m.uid === 'me')[field] || [];
      const emptyRaid = {exists: false};
      window.firebase = {
        apps: [{}],
        auth: () => ({currentUser: {uid: 'me'}}),
        firestore: () => ({
          collection: () => ({doc: () => ({collection: name => ({doc: () => name === 'raidWeeks' ? {
            get: async () => emptyRaid,
            onSnapshot: next => { next(emptyRaid); return () => {}; }
          } : {}})})}),
          runTransaction: async fn => fn({
            get: async () => ({exists: true, data: () => ({cm: document('cm'), cr: document('cr')})}),
            set: (ref, fields) => window.chatChanges.push(fields)
          })
        })
      };
      gldWatch = () => {};
      gldSync = async () => { window.chatLayoutReady = true; };
      setRoot('guild'); go('gchat');
    });
    await page.waitForFunction(() => window.chatLayoutReady);

    const chat = page.locator('#gclist');
    const compose = page.locator('.gcin');
    assert.equal(await page.locator('#hdr [data-act="ibx"]').count(), 1);
    assert.equal(await compose.locator('[data-act="ibx"]').count(), 0);
    assert.equal(await compose.locator('input').getAttribute('placeholder'), 'Écris à ta guilde…');
    assert.deepEqual(await chat.locator('.gcday').allTextContents(), ['30 nov.', 'Hier', 'Aujourd’hui']);
    assert.equal(await chat.locator('.gcwho').count(), 2);
    assert.equal(await chat.locator('.gcm.joined').count(), 2);
    assert.match(await chat.locator('.gc-record').textContent(), /Nouveau record/);
    assert.equal(await chat.locator('.gc-record button').count(), 0);

    const mine = chat.locator('.gcm.me .gcb').last();
    const colors = () => mine.evaluate(el => ({
      bg: getComputedStyle(el).backgroundColor, text: getComputedStyle(el).color,
      time: getComputedStyle(el.querySelector('time')).color
    }));
    await page.evaluate(() => { S.settings.accent = '#182e64'; S.settings.bg = '#ffffff'; applyTheme(); });
    assert.deepEqual(await colors(), {bg: 'rgb(24, 46, 100)', text: 'rgb(255, 255, 255)', time: 'rgb(255, 255, 255)'});
    await page.evaluate(() => { S.settings.accent = '#fbef40'; S.settings.bg = '#121212'; applyTheme(); });
    assert.deepEqual(await colors(), {bg: 'rgb(251, 239, 64)', text: 'rgb(0, 0, 0)', time: 'rgb(0, 0, 0)'});

    async function checkPicker(bubble, align) {
      const box = await bubble.boundingBox();
      const x = box.x + box.width / 2, y = box.y + box.height / 2;
      assert.ok(await bubble.evaluate((el, {x, y}) => el.contains(document.elementFromPoint(x, y)), {x, y}));
      await page.mouse.move(x, y);
      await page.mouse.down();
      const picker = bubble.locator('..').locator('.gcpick');
      await picker.waitFor();
      await page.mouse.up();
      const b = await bubble.boundingBox(), p = await picker.boundingBox();
      assert.ok(p.x >= 0 && p.x + p.width <= 320);
      assert.ok(p.y + p.height <= b.y);
      const edge = box => align === 'left' ? box.x : box.x + box.width;
      assert.ok(Math.abs(edge(p) - edge(b)) <= 2);
      assert.equal(await picker.getByRole('button', {name: 'Force'}).textContent(), '💪');
      assert.doesNotMatch(await picker.textContent(), /😢/u);
      return picker;
    }
    await mine.scrollIntoViewIfNeeded();
    const ownPicker = await checkPicker(mine, 'right');
    await ownPicker.getByRole('button', {name: 'Force'}).click();
    await page.waitForFunction(() => window.chatChanges.some(change => change.cr?.some(r => r.e === 4)));
    assert.equal(await chat.locator('.gcm.me .gcrx').last().textContent(), '💪');

    const record = chat.locator('.gc-record').first();
    const recordKey = await record.evaluate(el => el.closest('.gcm').dataset.k);
    assert.match(recordKey, /^them\|/);
    await record.scrollIntoViewIfNeeded();
    const recordPicker = await checkPicker(record, 'left');
    await recordPicker.getByRole('button', {name: 'Cœur'}).click();
    try {
      await page.waitForFunction(key => window.chatChanges.some(change => change.cr?.some(r => r.e === 1 && r.k === key)), recordKey);
    } catch (error) {
      const details = await page.evaluate(() => ({changes: window.chatChanges, toast: $('#toast').textContent}));
      throw new Error(`Réaction attendue sur ${recordKey} · ${JSON.stringify({details, errors})}`, {cause: error});
    }
    await page.evaluate(() => {
      S.settings.lang = 'en'; render();
    });
    assert.match(await chat.locator('.gc-record').textContent(), /New record/);
    assert.deepEqual(await chat.locator('.gcday').allTextContents(), ['Nov 30', 'Yesterday', 'Today']);

    await page.evaluate(() => {
      const name = 'Bench Press';
      S.settings.unit = 'lb';
      S.settings.sound = false;
      S.settings.haptic = false;
      S.history = [{id: 'prior', date: new Date(Date.now() - 3 * 864e5).toISOString(),
        routineName: 'Push', duration: 30, exercises: [{name, sets: [{w: 85, r: 8}]}]}];
      S.routines = [{id: 'push', name: 'Push', exercises: [{name, sets: 2, reps: '8', weight: 85}]}];
      startWorkout('push');
      closeAll();
      for (const [i, weight] of [95, 110].entries()) {
        const set = S.active.exercises[0].sets[i];
        set.w = String(weight); set.r = '8';
        fakeAct('done', {e: 0, s: i});
      }
      window.recordsBeforeFinish = window.chatChanges.filter(change => change.cm).length;
      finishWorkout();
    });
    assert.equal(await page.evaluate(() => window.recordsBeforeFinish), 0);
    await page.waitForFunction(() => window.chatChanges.some(change => change.cm));
    const sent = await page.evaluate(() => window.chatChanges.find(change => change.cm).cm.filter(row => row.x.startsWith('New record')));
    assert.deepEqual(sent.map(row => row.x), ['New record: Bench Press 110 lb × 8']);
    assert.deepEqual(Object.keys(sent[0]).sort(), ['t', 'x']);
    assert.deepEqual(errors, []);
    console.log('Chat de guilde vérifié dans Chromium sur un écran de 320 px.');
  } finally {
    await browser.close();
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
