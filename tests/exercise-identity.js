const assert = require('node:assert/strict');
const {chromium} = require('playwright');

const url = process.argv[2] || 'http://localhost:8770/';
const french = 'Leg Curl Allongé (Machine)';
const english = 'Lever Lying Leg Curl';
const seated = 'Lever Seated Leg Curl';

async function verifyCatalog(page) {
  const result = await page.evaluate(async () => {
    const [fr, en] = await Promise.all([loadTxt('fr'), loadTxt('en')]);
    return {
      size: LIB.length,
      guides: [EXOS.length, fr?.length, en?.length],
      unavailable: LIB.filter(L => !L.fr.length && !L.en.length).map(L => L.id),
      guideErrors: LIB.filter(L => L.fr.length !== L.en.length || [L.fr, L.en].some(steps =>
        steps.some(step => typeof step !== 'string' || !step.trim()) || new Set(steps).size !== steps.length
      )).map(L => L.id),
      catalogErrors: LIB.filter(L => exerciseId(L.name) !== canonicalExId(L.id)).map(L => L.name),
      pairs: Object.entries({...EXN_EN, ...PROG_EN}).filter(([a, b]) => !exerciseId(a) || exerciseId(a) !== exerciseId(b)),
      programErrors: PROGRAMS.flatMap(program => parseText(program[4]).flatMap(r => r.exercises.filter(e => !exerciseId(e.name)).map(e => e.name))),
      variants: [
        ['Skull Crusher (EZ Bar)', 'Barbell Lying Triceps Extension Skull Crusher'],
        ['Barbell Standing Wide Military Press', 'Barbell Seated Overhead Press'],
        ['Rameur', 'Barbell Bent Over Row'],
        ['Cable Pushdown', 'Cable Pushdown (With Rope Attachment)'],
        ['Leg Curl Allongé (Machine)', 'Lever Seated Leg Curl']
      ].map(([a, b]) => [exerciseId(a), exerciseId(b)])
    };
  });
  assert.ok(result.size >= 1300);
  assert.deepEqual(result.guides, [result.guides[0], result.guides[0], result.guides[0]]);
  assert.deepEqual(result.guideErrors, []);
  assert.deepEqual(result.unavailable, ['1689']);
  assert.deepEqual(result.catalogErrors, []);
  assert.deepEqual(result.pairs, []);
  assert.deepEqual(result.programErrors, []);
  for (const [a, b] of result.variants) {
    assert.ok(a && b);
    assert.notEqual(a, b);
  }
  const assets = await page.evaluate(() => Object.entries(RD).map(([id, key]) => ({
    id, exercise: LIBMAP[id]?.name, key
  })));
  assert.ok(assets.every(entry => entry.exercise));
  const byId = Object.fromEntries(assets.map(({id, key}) => [id, key]));
  assert.equal(byId['0410'], 'bulgarian-split-squat');
  assert.equal(byId['0861'], 'seated-cable-row');
  assert.equal(byId['0599'], 'seated-leg-curl');
  for (const id of ['0588', '1350', '0200', '0655', '0656']) assert.equal(byId[id], undefined);
  const keys = [...new Set(assets.map(({key}) => key))];
  const badAssets = await page.evaluate(async keys => {
    const files = keys.flatMap(key => [`rd/${key}.webp`, `rd/${key}-t.webp`]);
    const failed = [];
    for (let i = 0; i < files.length; i += 12) {
      await Promise.all(files.slice(i, i + 12).map(async path => {
        try {
          const res = await fetch(path);
          if (!res.ok) throw new Error(res.status);
          const decoded = await createImageBitmap(await res.blob());
          decoded.close();
        } catch {
          failed.push(path);
        }
      }));
    }
    return failed;
  }, keys);
  assert.deepEqual(badAssets, []);
  console.log(`${result.size} identités, ${result.size - result.unavailable.length} guides bilingues, ${assets.length} associations d’images et ${keys.length * 2} WebP vérifiés`);
}

async function verifyGuides(page, lang) {
  const text = page.locator('[data-exercise-instructions]');
  const guideFile = `**/exos-${lang}.json`;
  let release;
  const pending = new Promise(resolve => { release = resolve; });
  const delay = async route => { await pending; await route.continue(); };
  await page.route(guideFile, delay);
  try {
    await page.evaluate(({lang, french, seated}) => {
      delete txtP[lang]; TXT[lang] = null;
      openExo(french);
      openExo(seated);
    }, {lang, french, seated});
    assert.match(await text.first().innerText(), lang === 'fr' ? /Chargement/ : /Loading/);
    release();
    await text.last().locator('li').first().waitFor();
    assert.match(await text.first().innerText(), lang === 'fr' ? /allonge-toi/i : /lie face down/i);
    assert.match(await text.last().innerText(), lang === 'fr' ? /talons vers le bas/i : /heels down/i);
  } finally {
    release();
    await page.unroute(guideFile, delay);
    await page.evaluate(() => closeAll());
  }
  const unknown = 'Dumbbell Bench';
  const guessed = await page.evaluate(name => {
    const result = {matched: !!libEntry(name), guide: !!exerciseGuideEntry(name)};
    openExo(name);
    return result;
  }, unknown);
  assert.deepEqual(guessed, {matched: true, guide: false});
  assert.equal(await text.count(), 0);
  assert.equal(await page.locator('[data-exercise-animation]').count(), 0);
  await page.evaluate(name => {
    closeAll(); S.links[norm(name)] = '0289'; openExo(name);
  }, unknown);
  await text.locator('li').first().waitFor();
  assert.match(await text.innerText(), lang === 'fr' ? /à plat sur un banc/i : /lie flat on a bench/i);
  await page.evaluate(() => {
    closeAll(); openPicker({libOnly: true, cb: () => {}});
  });
  await page.locator('#pkq').fill('Lever Narrow Grip Seated Row');
  assert.equal(await page.locator('#pkres .pkrow').filter({hasText: 'Lever Narrow Grip Seated Row'}).count(), 1);
  await page.evaluate(() => closeAll());
}

async function verifyWorkout(browser, lang) {
  const page = await browser.newPage({viewport: {width: 390, height: 844}, serviceWorkers: 'block'});
  page.setDefaultTimeout(7000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  try {
    await page.route(/^https:\/\//, route => route.abort());
    await page.goto(url);
    await page.evaluate(({lang}) => {
      obClose(); closeAll();
      Object.assign(S.settings, {onboarded: true, lang, game: false, seenVer: APP_VERSION, obAsk: true, tour: {main: 1, wo: 1}});
    }, {lang});
    await verifyGuides(page, lang);
    if (lang === 'fr') await verifyCatalog(page);
    await page.evaluate(({french, english, seated}) => {
      const h = (id, date, exercises) => ({id, date, exercises, routineName: 'Jambes A', duration: 45});
      S.history = [
        h('old', '2026-11-21T12:00:00.000Z', [{name: english, sets: [{w: 90, r: 10}]}]),
        h('recent', '2026-11-24T12:00:00.000Z', [
          {name: french, sets: [{w: 95, r: 12}]},
          {name: english, sets: [{w: 95, r: 11}, {w: 95, r: 8}]},
          {name: seated, sets: [{w: 180, r: 12}]}
        ])
      ];
      S.links = {[norm('Mon curl perso')]: '0586'};
      S.custom = [{name: 'Mon curl perso'}];
      S.exNotes = {[norm(french)]: 'Réglage 3'}; S.exNotesV = 1;
      S.incs = {[norm(french)]: 2.5};
      S.side = {[norm(french)]: {on: true, bar: 0}};
      S.routines = [{id: 'leg', name: 'Jambes A', exercises: [{name: english, sets: 3, reps: '10-12'}]}];
      save(); startWorkout('leg');
    }, {french, english, seated});
    const card = page.locator('#wex0');
    const title = card.locator('h3');
    const expected = lang === 'fr' ? french : 'Lying Leg Curl (Machine)';
    assert.equal(await title.innerText(), expected);
    assert.equal(await card.locator('[data-in="w"]').first().inputValue(), lang === 'fr' ? '47,5' : '47.5');
    assert.match(await card.innerText(), /47[,.]5×12/);
    assert.match(await card.innerText(), /Réglage 3/);

    const status = await page.evaluate(({french, english, seated}) => ({
      distinct: exerciseId(french) !== exerciseId(seated),
      personal: exerciseKey('Mon curl perso') !== exerciseKey(english),
      best: computeRecords().find(r => exerciseKey(r.name) === exerciseKey(english)).heavy.w,
      sessions: allExNames().find(x => exerciseKey(x.name) === exerciseKey(french)).n,
      pr: prCounts().get('recent'),
      sets: lastFor(english).sets.length,
      inc: incFor(english),
      search: searchLib(french, {limit: 1})[0].id
    }), {french, english, seated});
    assert.deepEqual(status, {distinct: true, personal: true, best: 95, sessions: 2, pr: 1, sets: 3, inc: 2.5, search: '0586'});

    await card.locator('[data-in="w"]').first().fill('50');
    await card.locator('button[data-act="ex-menu"]').click();
    await page.locator('.modal [data-act="ex-replace"]').click();
    await page.locator('#pkq').fill(french);
    const same = page.locator('#pkres .pkrow').filter({hasText: expected});
    assert.equal(await same.count(), 1);
    await same.click();
    assert.equal(await card.locator('[data-in="w"]').first().inputValue(), '50');
    assert.equal(await title.innerText(), expected);
    assert.equal(await page.evaluate(() => S.history[1].exercises.length), 3);

    await card.locator('button[data-act="ex-menu"]').click();
    await page.locator('.modal [data-act="ex-replace"]').click();
    await page.locator('#pkq').fill('Seated Leg Curl (Machine)');
    await page.locator('#pkres .pkrow').filter({hasText: lang === 'fr' ? 'Leg Curl Assis (Machine)' : 'Seated Leg Curl (Machine)'}).first().click();
    assert.equal(await card.locator('[data-in="w"]').first().inputValue(), '180');
    assert.deepEqual(errors, []);
    console.log(`${lang}: précédent, remplacement, variante distincte, historique, réglages et records`);
  } finally { await page.close(); }
}

(async () => {
  const browser = await chromium.launch();
  try {
    for (const lang of ['fr', 'en']) await verifyWorkout(browser, lang);
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
