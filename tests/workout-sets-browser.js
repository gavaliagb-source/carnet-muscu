const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {APP_VERSION} = require('../runelift-config');

/* Séance en cours : échauffement qui suit la nouvelle charge, ajout/retrait des séries et échauffements, convertisseur lb ↔ kg. */
async function main() {
  const browser = await chromium.launch({headless: true});
  try {
    const page = await browser.newPage({viewport: {width: 320, height: 700}, timezoneId: 'America/Toronto', locale: 'fr-CA', reducedMotion: 'reduce'});
    page.setDefaultTimeout(7000);
    await page.clock.setFixedTime(new Date('2026-12-07T18:00:00Z'));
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
    const bench = 'Développé couché (Barre)';
    await page.evaluate(bench => {
      obClose(); closeAll();
      S.routines = [{id: 'push', name: 'Push', exercises: [{name: bench, sets: 2, reps: '8-10', weight: 85}]}];
      S.history = [{id: 'last', routineName: 'Push', date: '2026-12-04T18:00:00Z', duration: 40,
        exercises: [{name: bench, sets: [{w: 85, r: 10}, {w: 85, r: 10}]}]}];
      startWorkout('push'); closeAll();
      const e = S.active.exercises[0];
      e.sets = [{w: 30, r: '10', done: true, t: 'W'}, {w: 48, r: '', ph: '8', done: false, t: 'W'}, {w: 68, r: '', ph: '4', done: false, t: 'W'},
        {w: 85, r: '', done: false}, {w: 85, r: '', done: false}];
      save(); render();
    }, bench);
    const weights = () => page.evaluate(() => S.active.exercises[0].sets.map(s => [s.t || 'N', +s.w, !!s.done]));

    /* 1. « Appliquer » la suggestion : 85 → 90 lb, échauffements non cochés recalculés, celui qui est coché ne bouge pas. */
    await page.locator('#app .sug [data-act="apply-sug"]').click();
    assert.deepEqual(await weights(), [['W', 30, true], ['W', 50, false], ['W', 70, false], ['N', 90, false], ['N', 90, false]]);
    assert.match(await page.locator('#toast').textContent(), /échauffement recalculé/);

    /* 2. Façon Hevy : un seul bouton « Ajouter une série », suppression par le bouton rouge (glisser à gauche), avec Annuler. */
    assert.equal(await page.locator('#app .setctl .setstep').count(), 0, 'plus de compteurs Séries / Échauf.');
    assert.equal(await page.locator('#app .swrap').count(), 5, 'chaque série a son bouton Supprimer caché');
    await page.locator('#app [data-act="sw-del"][data-e="0"][data-s="2"]').evaluate(el => el.click());
    assert.deepEqual(await weights(), [['W', 30, true], ['W', 50, false], ['N', 90, false], ['N', 90, false]]);
    assert.match(await page.locator('#toast').textContent(), /Échauffement supprimé/);
    await page.locator('#toast [data-act="undo"]').click();
    assert.equal((await weights()).length, 5, 'Annuler rétablit l’échauffement');
    await page.locator('#app .setctl [data-act="add-set"]').click();
    assert.equal((await weights()).length, 6);
    await page.locator('#app [data-act="ex-menu"][data-e="0"]').click();
    assert.equal(await page.locator('.modal [data-act="warm-auto-m"]').count(), 1, 'échauffement auto dans le menu ⋯');
    await page.evaluate(() => closeAll());
    /* 12.200.0 : « + Échauffement » à côté de « + Série », charges arrondies au 5 lb */
    await page.evaluate(() => { S.active.exercises[0].sets = [{w: 55, r: '', done: false}]; save(); render(); });
    await page.locator('#app .setctl [data-act="warm-auto"]').click();
    assert.match(await page.locator('#warmsheet').textContent(), /25 lb × 8.*35 lb × 5.*45 lb × 2/s, 'échauffement complet vers le bas : 25, 35, 45 lb (12.201.0)');
    await page.evaluate(() => closeAll());
    /* 12.201.0 : poids du corps : moins de reps ; lesté : sans lest, puis la moitié du lest */
    const bwt = await page.evaluate(() => { const A = S.active, keep = A.exercises.slice(); A.exercises = [{name: 'Tractions', target: {sets: 1, reps: '8'}, sets: [{w: '', r: '', ph: '8', done: false}]}, {name: 'Dips', target: {sets: 1, reps: '10'}, sets: [{w: 15, r: '', ph: '10', done: false}]}]; save(); render();
      openWarmAuto(0); const a = document.querySelector('#warmsheet').textContent; document.querySelector('#warmsheet [data-act="warm-apply"][data-k="1"]').click(); const s0 = A.exercises[0].sets.map(x => [x.t || 'N', x.w, x.ph]);
      openWarmAuto(1); const b = document.querySelector('#warmsheet').textContent; closeAll(); A.exercises = keep; save(); render(); return {a: /PDC × 4.*PDC × 2/s.test(a), s0, b: /PDC × 5.*\+5 lb × 3/s.test(b)}; });
    assert.deepEqual(bwt, {a: true, s0: [['W', '', '4'], ['W', '', '2'], ['N', '', '8']], b: true}, 'échauffement au poids du corps');
    /* 12.205.0 : un côté à la fois : G puis D, court repos entre les côtés, repos normal ensuite */
    const uni = await page.evaluate(async () => { const A = S.active, keep = A.exercises.slice(); A.exercises = [{name: 'Split Squat Bulgare (Haltère)', target: {sets: 2, reps: '8-12'}, rest: 120, sets: [{w: 40, r: '', ph: '10', done: false}, {w: 40, r: '', ph: '10', done: false}]}, {name: 'Hack Squat (Machine)', target: {sets: 1, reps: '8'}, sets: [{w: 90, r: '', ph: '8', done: false}]}]; save(); render();
      const r = {on: [uniOn(A.exercises[0]), uniOn(A.exercises[1])], lab0: document.querySelector('[data-act="done"][data-e="0"][data-s="0"]').textContent.trim()};
      document.querySelector('[data-act="done"][data-e="0"][data-s="0"]').click(); await new Promise(z => setTimeout(z, 100));
      const s0 = A.exercises[0].sets[0]; r.half = [!!s0.h, !!s0.done, document.querySelector('#tlab').textContent, Math.round(timerTot), document.querySelector('[data-act="done"][data-e="0"][data-s="0"]').textContent.trim()];
      document.querySelector('[data-act="done"][data-e="0"][data-s="0"]').click(); await new Promise(z => setTimeout(z, 100));
      r.full = [!!s0.h, !!s0.done, document.querySelector('#tlab').textContent, Math.round(timerTot)];
      uniSet(A.exercises[0].name, 'on', 0); render(); document.querySelector('[data-act="done"][data-e="0"][data-s="1"]').click(); await new Promise(z => setTimeout(z, 100)); r.off = !!A.exercises[0].sets[1].done;
      delete S.uni; fakeAct('timer-stop'); A.exercises = keep; save(); render(); return r; });
    assert.deepEqual(uni, {on: [true, false], lab0: 'G', half: [true, false, 'Change de côté', 30, 'D'], full: [false, true, 'Repos', 120], off: true}, 'un côté à la fois');
    await page.evaluate(() => { S.active.exercises[0].sets = [{w: 90, r: '', done: false}]; save(); render(); });
    await page.locator('#app [data-act="sw-del"][data-e="0"][data-s="0"]').evaluate(el => el.click());
    assert.equal((await weights()).length, 1, 'au moins une série');
    await page.evaluate(() => { const e = S.active.exercises[0]; e.sets = [{w: 30, r: '', done: false, t: 'W'}, {w: 90, r: '', done: false}]; save(); render(); });
    await page.locator('#app [data-act="set-menu"][data-e="0"][data-s="0"]').click();
    assert.match(await page.locator('.modal [data-act="st-del"]').textContent(), /Supprimer cet échauffement/);
    await page.evaluate(() => closeAll());
    assert.equal(await page.locator('#app .setctl').evaluate(el => el.scrollWidth <= el.clientWidth), true, 'tient sur 320 px');

    /* 3. Convertisseur lb ↔ kg : dans les deux sens, puis appliqué aux séries non cochées. */
    await page.evaluate(() => { const e = S.active.exercises[0]; e.sets = [{w: 45, r: '', done: false, t: 'W'}, {w: 90, r: '', done: false}, {w: 90, r: '10', done: true}]; save(); render(); });
    await page.locator('#app [data-act="ex-menu"][data-e="0"]').click();
    await page.locator('.modal [data-act="conv"]').click();
    assert.match(await page.locator('.modal h2').textContent(), /lb ↔ kg/);
    /* Le curseur va dans la case de l'autre unité 50 ms après l'ouverture : on l'attend avant de taper (sinon le texte pouvait changer de case en pleine saisie). */
    await page.waitForFunction(() => document.activeElement?.id === 'conv-kg');
    assert.equal(await page.locator('#conv-lb').inputValue(), '90', 'part de la charge de travail');
    assert.equal(await page.locator('#conv-kg').inputValue(), '40.8');
    await page.locator('#conv-lb').fill('100');
    assert.equal(await page.locator('#conv-kg').inputValue(), '45.4', 'lb → kg');
    await page.locator('#conv-kg').fill('40');
    assert.equal(await page.locator('#conv-lb').inputValue(), '88.2', 'kg → lb');
    assert.match(await page.locator('#conv-go').textContent(), /Appliquer 88,2 lb aux séries non cochées/);
    await page.locator('#conv-lb').fill('100');
    await page.locator('#conv-go').click();
    assert.deepEqual(await weights(), [['W', 50, false], ['N', 100, false], ['N', 90, true]]);
    assert.deepEqual(await page.evaluate(() => S.active.exercises[0].mach), {u: 'kg', v: 45.4});
    await page.locator('#app .last[data-act="conv"]').click();
    assert.equal(await page.locator('#conv-kg').inputValue(), '45.4', 'la charge de la machine est retenue');
    await page.evaluate(() => closeAll());

    /* Même écran en kg et en anglais. */
    await page.evaluate(() => { S.settings.lang = 'en'; convertWeightUnit('kg'); closeAll(); render(); });
    assert.equal((await page.locator('#app .setctl .addset').first().textContent()).trim(), 'Set');
    assert.equal((await page.locator('#app .setctl .addwu').textContent()).trim(), 'Warm-up');
    assert.ok(await page.evaluate(() => { const c = document.querySelector('#app .setctl'), b = [...c.querySelectorAll('.addset')].map(x => x.getBoundingClientRect()), r = c.getBoundingClientRect(); return Math.abs(b[0].left - r.left) < 2 && Math.abs(b[1].right - r.right) < 2; }), 'Série et Échauffement remplissent la ligne (12.207.0)');
    assert.equal(await page.locator('#app .swdel').first().textContent(), 'Delete');
    await page.locator('#app [data-act="ex-menu"][data-e="0"]').click();
    await page.locator('.modal [data-act="conv"]').click();
    assert.match(await page.locator('.modal').textContent(), /Your unit · kg/);
    await page.locator('#conv-lb').fill('100');
    assert.equal(await page.locator('#conv-kg').inputValue(), '45.4');
    assert.match(await page.locator('#conv-go').textContent(), /Apply 45.4 kg to unchecked sets/);
    await page.evaluate(() => closeAll());

    /* 4. Notifications : les toasts de séance restent éphémères, les vrais événements vont dans le centre. */
    const center = () => page.evaluate(() => notifEntries().map(n => n.txt || n.type));
    assert.deepEqual(await center(), [], 'ajout, retrait, Annuler, charge appliquée, conversion : rien dans le centre');
    await page.evaluate(() => {
      S.settings.lang = 'fr';
      S.ntfV = 0;
      S.appMessages = [
        {id: 'a', type: 'toast', txt: 'Échauffement ajouté', t: '2026-12-06T18:00:00Z'},
        {id: 'b', type: 'toast', txt: 'Série supprimée', t: '2026-12-06T18:01:00Z'},
        {id: 'c', type: 'toast', txt: '💪 Nouvelle charge appliquée', t: '2026-12-06T18:02:00Z'},
        {id: 'd', type: 'toast', txt: '📋 Code copié : envoie-le à ton ami', t: '2026-12-06T18:03:00Z'},
        {id: 'e', type: 'toast', txt: 'Séance terminée · +40 Or', t: '2026-12-06T18:04:00Z'},
        {id: 'f', type: 'toast', txt: '✅ Léa ajouté à tes amis', t: '2026-12-06T18:05:00Z'}
      ];
    });
    assert.deepEqual(await center(), ['✅ Léa ajouté à tes amis', 'Séance terminée · +40 Or'], 'anciennes entrées parasites retirées');
    assert.deepEqual(await page.evaluate(() => S.appMessages.map(n => n.id)), ['e', 'f'], 'et effacées du stockage local');
    await page.evaluate(() => { S.appMessages = []; S.settings.game = true; S.active.exercises[0].sets.push({w: 40, r: '', done: false}); S.active.exercises[0].sets.forEach(s => { s.r = '8'; s.done = true; }); save(); render(); });
    await page.locator('#app [data-act="finish"]').or(page.locator('#hdr [data-act="finish"]')).first().click();
    const ok = page.locator('[data-askc="1"]');
    if (await ok.count()) await ok.first().click();
    await page.waitForFunction(() => notifEntries().some(n => /Séance terminée · \+\d+ Or/.test(n.txt || '')), null, {timeout: 9000});
    await page.evaluate(() => { closeAll(); go('notifs'); });
    assert.match(await page.locator('#app').textContent(), /Séance terminée · \+\d+ Or/);
    assert.ok(await page.evaluate(() => S.appMessages.every(n => n.imp)), 'seuls les événements marqués sont gardés');
    assert.doesNotMatch(await page.locator('#app').textContent(), /Série retirée|Échauffement retiré|Nouvelle charge|Annuler/);
    /* Terminer sans rien de rempli (répétitions seulement suggérées, rien de coché) : UNE seule question, stable, et l'abandon marche */
    await page.evaluate(bench => { closeAll(); startWorkout('push'); closeAll(); S.active.exercises[0].sets.forEach(s => { s.w = ''; s.r = ''; s.ph = '10'; s.done = false; }); save(); go('workout'); }, bench);
    const fin = () => page.locator('#app [data-act="finish"]').or(page.locator('#hdr [data-act="finish"]')).first().click();
    await fin();
    const dlg = page.locator('.askc p');
    await dlg.waitFor();
    const m1 = await dlg.textContent();
    assert.match(m1, /Aucune série remplie/);
    await page.waitForTimeout(600);
    assert.equal(await page.locator('.askc').count(), 1); assert.equal(await dlg.textContent(), m1, 'la question ne change pas');
    await page.locator('[data-askc="0"]').click();
    assert.ok(await page.evaluate(() => !!S.active), 'Annuler garde la séance');
    await fin(); await dlg.waitFor();
    await page.locator('[data-askc="1"]').click();
    await page.waitForFunction(() => !S.active);
    await page.waitForTimeout(400);
    assert.equal(await page.locator('.askc').count(), 0, 'aucune 2e question après l’abandon');
    /* Une série remplie mais pas cochée, les autres vides : une seule question, puis la séance est enregistrée */
    const n0 = await page.evaluate(() => S.history.length);
    await page.evaluate(() => { startWorkout('push'); closeAll(); S.active.exercises[0].sets.forEach((s, i) => { s.r = i ? '' : '8'; s.w = i ? '' : 80; s.done = false; }); save(); go('workout'); });
    await fin(); await dlg.waitFor();
    assert.match(await dlg.textContent(), /1 remplie \(gardée\), \d+ vides? \(ignorées?\)/);
    await page.locator('[data-askc="1"]').click();
    await page.waitForFunction(n => !S.active && S.history.length === n + 1, n0);
    assert.deepEqual(await page.evaluate(() => S.history[S.history.length - 1].exercises[0].sets.map(s => [s.w, s.r])), [[80, 8]]);
    assert.deepEqual(errors, []);
    console.log('Séance : échauffement recalculé avec la nouvelle charge, ajout/retrait des séries et échauffements, convertisseur lb ↔ kg (320 px, fr et en) ; toasts de séance hors du centre de notifications, vraie notification gardée.');
  } finally {
    await browser.close();
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
