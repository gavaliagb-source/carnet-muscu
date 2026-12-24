const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {APP_VERSION} = require('../runelift-config');

/* « Trouver ma charge » (12.291) : série test jusqu'au bout à la machine, charge visée au BAS de la plage avec 2 reps
   en réserve, arrondie au cran, série test gardée comme échauffement ; série test trop légère ; question des reps
   restantes à la barre ; ajustement des séries suivantes pendant les 2 premières séances (fatigue de la dernière série ignorée). */
async function main() {
  const browser = await chromium.launch({headless: true});
  try {
    const page = await browser.newPage({viewport: {width: 360, height: 760}, timezoneId: 'America/Toronto', locale: 'fr-CA', reducedMotion: 'reduce'});
    page.setDefaultTimeout(7000);
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.route(/^https:\/\//, route => route.abort());
    await page.addInitScript(version => {
      if (!localStorage.getItem('carnet-muscu-v1')) localStorage.setItem('carnet-muscu-v1', JSON.stringify({
        settings: {onboarded: true, game: false, lang: 'fr', unit: 'lb', theme: 'oled', seenVer: version,
          newsDay: '2026-12-07', obAsk: true, tour: {main: 1, wo: 1}, name: 'Test'}
      }));
    }, APP_VERSION);
    await page.goto(process.argv[2] || 'http://localhost:8770/');
    const add = 'Adducteur Assis (Machine)';
    await page.evaluate(add => {
      obClose(); closeAll();
      S.incs = {}; S.history = [];
      S.routines = [{id: 'j', name: 'Jambes', exercises: [{name: add, sets: 3, reps: '12-15'}, {name: 'Squat (Barre)', sets: 3, reps: '8-10'}]}];
      startWorkout('j'); closeAll();
      S.active.exercises.forEach(e => { e.sets = e.sets.filter(s => s.t !== 'W'); e.sets.forEach(s => { s.w = ''; s.r = ''; s.done = false; }); });
      exercisePreference && (S.incs[exerciseKey(add)] = 5); save(); render();
    }, add);
    const sets = i => page.evaluate(i => S.active.exercises[i].sets.map(s => [s.t || 'N', +s.w || 0, s.r === '' ? '' : +s.r, !!s.done]), i);

    /* 1. Machine : 145 lb × 16 jusqu'au bout → 150 lb pour 12 reps (bas de la plage), série test gardée comme échauffement. */
    await page.evaluate(() => openFirstLoad(0));
    let box = await page.locator('#flbox').textContent();
    assert.match(box, /Objectif : 12 à 15 répétitions/); assert.match(box, /Répétitions faites \(maximum\)/);
    assert.equal(await page.locator('#flbox [data-act="fl-rir"]').count(), 0, 'pas de question des reps restantes à la machine');
    await page.fill('#flw', '145'); await page.locator('#flw').dispatchEvent('change'); await page.fill('#flr', '16'); await page.locator('#flr').dispatchEvent('change');
    box = await page.locator('#flbox').textContent();
    assert.match(box, /150 lb/); assert.match(box, /pour 12 répétitions, puis monte jusqu’à 15/);
    await page.locator('#flbox [data-act="fl-apply"]').click();
    assert.deepEqual(await sets(0), [['W', 145, 16, true], ['N', 150, '', false], ['N', 150, '', false], ['N', 150, '', false]]);
    assert.equal(await page.evaluate(() => S.active.exercises[0].sets[1].ph), '12');
    assert.ok(await page.evaluate(() => typeof timerEnd !== 'undefined' && timerEnd > Date.now()), 'repos lancé');

    /* 2. Pendant la séance : 18 reps (3 de trop) → +2 crans ; dans la plage → rien ; dernière série à 9 → rien. */
    const check = (si, r) => page.evaluate(([si, r]) => { const s = S.active.exercises[0].sets[si]; s.r = String(r); fakeAct('done', {e: '0', s: String(si)}); }, [si, r]);
    await check(1, 18);
    assert.deepEqual((await sets(0)).map(x => x[1]), [145, 150, 160, 160]);
    await page.waitForFunction(() => /18 répétitions, au-dessus de 15 : séries suivantes à 160 lb/.test(document.querySelector('#toast').textContent), null, {timeout: 6000});
    await check(2, 13);
    assert.deepEqual((await sets(0)).map(x => x[1]), [145, 150, 160, 160]);
    await check(3, 9);
    assert.deepEqual((await sets(0)).map(x => x[1]), [145, 150, 160, 160], 'la dernière série ne change rien');

    /* 3. Une série changée à la main n'est pas touchée ; il faut 2 reps de moins que la plage pour baisser. */
    await page.evaluate(add => {
      const e = S.active.exercises[0]; e.sets = [{w: '100', r: '', done: false}, {w: '100', r: '', done: false}, {w: '120', r: '', done: false}, {w: '100', r: '', done: false}]; save(); render();
    }, add);
    await check(0, 11);
    assert.deepEqual((await sets(0)).map(x => x[1]), [100, 100, 120, 100], '11 reps pour 12-15 : fatigue tolérée');
    await check(1, 10);
    assert.deepEqual((await sets(0)).map(x => x[1]), [100, 100, 120, 95], '10 reps : un cran plus bas, sauf la série changée à la main');

    /* 4. Série test trop légère (plus de 20 reps pour 12-15) : on propose de refaire un test, la première est gardée. */
    await page.evaluate(() => { S.active.exercises[0].sets = [{w: '', r: '', done: false}, {w: '', r: '', done: false}]; save(); render(); openFirstLoad(0); });
    await page.fill('#flw', '60'); await page.locator('#flw').dispatchEvent('change'); await page.fill('#flr', '25'); await page.locator('#flr').dispatchEvent('change');
    assert.match(await page.locator('#flbox').textContent(), /trop léger pour être précis/);
    await page.locator('#flbox [data-act="fl-again"]').click();
    assert.deepEqual((await sets(0))[0], ['W', 60, 25, true]);
    assert.ok(+(await page.inputValue('#flw')) > 60, 'charge plus lourde proposée pour le 2e test');
    await page.evaluate(() => closeAll());

    /* 5. Barre : question 0 à 4+ ; 3e séance de l'exercice : plus d'ajustement pendant la séance. */
    await page.evaluate(() => openFirstLoad(1));
    assert.equal(await page.locator('#flbox [data-act="fl-rir"]').count(), 5);
    await page.evaluate(() => closeAll());
    await page.evaluate(add => {
      S.history = [1, 2].map(i => ({id: 'h' + i, routineName: 'Jambes', date: `2026-12-0${i}T18:00:00Z`, duration: 30, exercises: [{name: add, sets: [{w: 100, r: 12}]}]}));
      RC.exIdx = null; try { WC && (WC.k = null); } catch (e) {}
      S.active.exercises[0].sets = [{w: '100', r: '', done: false}, {w: '100', r: '', done: false}]; save(); render();
    }, add);
    await check(0, 20);
    assert.deepEqual((await sets(0)).map(x => x[1]), [100, 100], 'après 2 séances, la progression habituelle prend le relais');

    assert.deepEqual(errors, []);
    console.log('OK charge');
  } finally { await browser.close(); }
}
main().catch(e => { console.error(e); process.exit(1); });
