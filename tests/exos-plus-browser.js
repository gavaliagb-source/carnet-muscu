const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {APP_VERSION} = require('../runelift-config');

/* 12.170.0 : exercices et étirements illustrés ajoutés (exos-plus.js), règle de progression par exercice, baisse de charge, mesures perso. SHOTS=dossier pour garder les captures. */
async function main() {
  const browser = await chromium.launch({headless: true});
  try {
    for (const lang of ['fr', 'en']) {
      const page = await browser.newPage({viewport: {width: 360, height: 760}, timezoneId: 'America/Toronto', locale: 'fr-CA', reducedMotion: 'reduce'});
      page.setDefaultTimeout(7000);
      const shot = async n => { if (process.env.SHOTS && lang === 'fr') { await page.waitForTimeout(400); await page.screenshot({path: `${process.env.SHOTS}/${n}.png`}); } };
      const errors = []; page.on('pageerror', e => errors.push(e.message));
      await page.route(/^https:\/\//, r => r.abort());
      await page.addInitScript(([v, lang]) => { if (!localStorage.getItem('carnet-muscu-v1')) localStorage.setItem('carnet-muscu-v1', JSON.stringify({settings: {onboarded: true, game: false, lang, unit: 'lb', theme: 'oled', seenVer: v, obAsk: true, tour: {main: 1, wo: 1, stretch: 1}, name: 'Test'}})); }, [APP_VERSION, lang]);
      await page.goto(process.argv[2] || 'http://localhost:8770/');
      await page.evaluate(() => { obClose(); closeAll(); });

      /* 1. Catalogue : tout est là, deux langues, dessin présent, muscles connus, aucun nom en double. */
      const cat = await page.evaluate(() => ({n: EXOS_PLUS.length, bad: EXOS_PLUS.filter(r => { const L = LIBMAP[r[0]]; return !L || rdOf(L) !== r[6] || L.fr.length !== 3 || L.en.length !== 3 || !MUS_FR[r[3]] || r[4].split(',').filter(Boolean).some(m => !MUS_FR[m]) || exerciseId(r[1]) !== r[0] || exerciseId(r[2]) !== r[0]; }).map(r => r[0]),
        map: Object.entries(RD_PLUS).filter(([id, k]) => !LIBMAP[id] || RD[id] !== k).map(x => x[0])}));
      assert.ok(cat.n > 100); assert.deepEqual(cat.bad, []); assert.deepEqual(cat.map, []);
      /* 12.181.0 : tout le jeu gratuit de RepDB ; une position tenue se compte en secondes, une planche avec un mouvement en répétitions. */
      assert.ok(cat.n > 380, String(cat.n));
      assert.deepEqual(await page.evaluate(() => ['Glute Bridge Hold', 'Dips tenus au banc', 'Balance Dome Stand', 'Plank', 'Wall Sit', 'Plank Knee Tuck', 'Reverse Plank Dips', 'Pompes pseudo-planche', 'Relevé de genoux à la chaise romaine', 'Close-Stance Leg Press'].map(n => TIMED_RE.test(n) ? 1 : 0)), [1, 1, 1, 1, 1, 0, 0, 0, 0, 0]);
      assert.deepEqual(await page.evaluate(() => ['0292', '1383', '3303'].map(id => rdOf(LIBMAP[id]))), ['single-arm-db-row', 'hack-squat-calf-raise', 'human-flag']);
      /* Un nom écrit à la main garde le même lien qu'avant ; jamais un étirement comme variante. */
      assert.deepEqual(await page.evaluate(() => ['Presse jambes', 'Squat gobelet', 'Rowing machine dos', 'Fentes', 'Gainage'].map(n => (LIBMAP[autoMatch(n)] || {}).plus || 0)), [0, 0, 0, 0, 0]);
      assert.equal(await page.evaluate(() => LIB.filter(L => !L.custom && L.plus && !L.st).some(L => altExercises(L.name).some(isStretch))), false);
      assert.deepEqual(await page.evaluate(() => ['Pigeon Pose', 'Cat Cow Stretch', 'Couch Stretch', '90/90 Hip Stretch'].map(n => (libFind(n) || {}).id)), ['r_pigeon-stretch', 'r_cat-cow', 'r_bench-couch-stretch', 'r_90-90-hold']);
      assert.deepEqual(await page.evaluate(() => ['band-pull-apart', 'pike-push-ups', 'trx-y-fly', 'trx-face-pull', 'push-press', 'landmine-press'].map(k => { const L = LIBMAP['r_' + k]; return deltHeads(L.name, L).join(); })), ['rear', 'front,side', 'side,rear', 'rear', 'front,side', 'front,side']);

      /* 2. Routines prêtes : presque tout a un dessin ; une vieille routine de l'IA sans image en trouve une. */
      const pre = await page.evaluate(() => ST_PRESETS.map(r => [r.id, r.items.filter(it => !LIBBYNAME[norm(it.lib)]).length, r.items.filter(it => !stItImg(it)).length]));
      assert.ok(pre.some(x => x[0] === 'p_hips') && pre.some(x => x[0] === 'p_night'));
      assert.ok(pre.every(([, miss]) => miss === 0), JSON.stringify(pre)); assert.ok(pre.reduce((a, x) => a + x[2], 0) <= 2, JSON.stringify(pre));
      assert.equal(await page.evaluate(() => stItImg({n: ['Mon pigeon', ''], en: 'Pigeon Pose', lib: 'Mon pigeon'})), 'rd/pigeon-stretch-t.webp');

      /* 3. Ajouter un étirement : la liste illustrée s'ouvre sans rien taper ; nom dans les deux langues, « chaque côté » déjà coché. */
      await page.evaluate(() => { setRoot('stretch'); openStEdit(null); }); await shot('1-etirements');
      await page.locator('[data-act="st-add"]').click();
      { const n = await page.locator('#pkres .pkrow').count(); assert.ok(n > 50, n + ' étirements : ' + (await page.locator('#pkres').innerText().catch(() => 'absent')).slice(0, 200)); } await shot('2-liste');
      await page.locator('#pkq').fill('pigeon'); await page.locator('#pkres .pkrow').first().click();
      assert.deepEqual(await page.evaluate(() => { const it = stDraft.items[0]; return [it.n, it.lib, it.sides]; }), [['Pigeon', 'Pigeon Stretch'], 'Pigeon Stretch', true]);
      await page.evaluate(() => closeAll());
      /* Muscu : un muscle choisi ne montre pas les étirements ajoutés. */
      await page.evaluate(() => { openPicker({title: 'x', cb() {}}); pk.chip = CHIPS.findIndex(c => (c[1] || []).includes('glutes')); renderPicker(); });
      assert.equal(await page.evaluate(() => pkResults.some(x => x.id && LIBMAP[x.id].st)), false); await shot('3-muscu'); await page.evaluate(() => closeAll());

      /* 4. Règle de progression et baisse de charge. */
      const name = lang === 'fr' ? 'Développé couché (Barre)' : 'Bench Press (Barbell)';
      const sug = (rule, ...days) => page.evaluate(([name, rule, days]) => {
        S.prog = {}; S.active = null; S.routines = [{id: 'p', name: 'Push', exercises: [{name, sets: 2, reps: '8-10', weight: 100}]}];
        S.history = days.map((sets, i) => ({id: 'h' + i, routineName: 'Push', date: new Date(Date.now() - (days.length - i) * 3 * 864e5).toISOString(), duration: 40, exercises: [{name, sets}]})); save();
        startWorkout('p'); closeAll(); S.prog[exerciseKey(name)] = rule; save(); render(); const g = suggestFor(S.active.exercises[0]); return g && [g.down ? 'down' : 'up', g.top];
      }, [name, rule, days]);
      const d = (...r) => r.map(x => Array.isArray(x) ? {w: 100, r: x[0], rpe: x[1]} : {w: 100, r: x});
      assert.equal(await sug('all', d(10, 8)), null); assert.deepEqual(await sug('all', d(10, 10)), ['up', 105]);
      assert.deepEqual(await sug('first', d(10, 8)), ['up', 105]); assert.equal(await sug('first', d(9, 8)), null);
      assert.equal(await sug('rir', d(10, 10)), null); assert.equal(await sug('rir', d([10, 8], [10, 9.5])), null); assert.deepEqual(await sug('rir', d([10, 7], [10, 8])), ['up', 105]);
      assert.equal(await sug('off', d(10, 10)), null);
      assert.equal(await sug('all', d(7, 6)), null); assert.equal(await sug('all', d(5, 5), d(7, 6)), null, 'en progrès : pas de baisse');
      assert.deepEqual(await sug('all', d(7, 6), d(6, 6)), ['down', 90]); await shot('4-baisse');
      await page.locator('#app .sug [data-act="apply-sug"]').click();
      assert.deepEqual(await page.evaluate(() => S.active.exercises[0].sets.filter(s => s.t !== 'W').map(s => +s.w)), [90, 90]);
      assert.equal(await page.evaluate(() => suggestFor(S.active.exercises[0])), null);
      await page.evaluate(() => openExMenu(0)); await page.locator('[data-xm="prog"] summary').click(); await page.locator('[data-act="prog-set"][data-v="first"]').click(); await shot('5-regle');
      await page.locator('[data-act="prog-all"]').click(); assert.deepEqual(await page.evaluate(() => [S.settings.prog, Object.keys(S.prog).length, progOf('Squat')]), ['first', 0, 'first']);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      await page.evaluate(() => { closeAll(); S.active = null; save(); });

      /* 5. Mesures perso. */
      await page.evaluate(() => { bodyTab = 'mes'; go('measures'); }); await page.evaluate(() => { document.querySelector('#bodyNew').open = true; document.querySelector('[data-act="meas-open"]').click(); });
      await page.locator('[data-act="meas-add"][data-u="mmHg"]').first().click(); await page.locator('#msn').fill('<b>Test</b>'); await page.locator('#msu').fill('x'); await page.locator('.btn.primary[data-act="meas-add"]').click(); await shot('6-mesures');
      const ks = await page.evaluate(() => measMine().map(x => x.k)); assert.equal(ks.length, 2);
      await page.evaluate(() => { closeAll(); document.querySelector('#bodyNew').open = true; }); await page.locator('#bm_' + ks[0]).fill('122'); await page.locator('[data-act="body-save"]').click();
      assert.equal(await page.evaluate(k => bodySeries(k)[0].v, ks[0]), 122); assert.match(await page.locator('#app').innerText(), /122 mmHg/);
      await page.locator(`[data-act="bm-pick"][data-k="${ks[0]}"]`).click(); await shot('7-corps');
      assert.equal(await page.locator('#app b:text-is("Test")').count(), 0);
      await page.evaluate(() => measOpen()); await page.locator('[data-act="meas-del"]').first().click(); assert.equal(await page.evaluate(() => measMine().length), 1);
      assert.deepEqual(errors, []); await page.close();
    }
    console.log('OK exos-plus-browser');
  } finally { await browser.close(); }
}
main().catch(e => { console.error(e); process.exit(1); });
