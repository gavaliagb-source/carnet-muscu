const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {APP_VERSION} = require('../runelift-config');

/* Les sports dans l'onglet Cardio (basketball, hockey, natation… et « Autre sport ») : tuile « Sport » visible sans glisser,
   choix du sport, saisie après coup (durée et effort), séance en direct (chrono, puis l'effort à la fin), calories d'après
   le sport et l'effort, comptés comme un cardio (semaine, calendrier, historique), nom libre retrouvé ensuite, anglais.
   Usage : node tests/sports-browser.js http://localhost:8770/ */
const BASE = process.argv[2] || 'http://localhost:8770/';

async function open(browser, w, h, lang = 'fr') {
  const ctx = await browser.newContext({viewport: {width: w, height: h}, hasTouch: true, isMobile: true, locale: 'fr-CA', reducedMotion: 'reduce'});
  const page = await ctx.newPage();
  page.setDefaultTimeout(7000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route(/^https:\/\//, route => route.abort());
  await page.addInitScript(([v, lang]) => { if (!localStorage.getItem('carnet-muscu-v1')) localStorage.setItem('carnet-muscu-v1', JSON.stringify({
    settings: {onboarded: true, game: false, lang, unit: 'kg', theme: 'oled', seenVer: v, newsDay: '2026-12-08', obAsk: true, tour: {main: 1, wo: 1}, me: {h: 178, age: 30, sex: 'm'}},
    body: [{id: 'b', d: '2026-12-01', w: 80, m: {}}]})); }, [APP_VERSION, lang]);
  await page.goto(BASE);
  await page.waitForFunction(() => typeof vCardio === 'function' && window.rlBoot);
  await page.evaluate(() => { obClose(); closeAll(); setRoot('cardio'); render(); });
  return {ctx, page, errors};
}
/* kcal attendues pour un MET donné : la formule de l'appli (kcalOf), le test vérifie le MET choisi */
const kcal = (page, met, min) => page.evaluate(([met, min]) => Math.round(kcalOf(met * 3.5, min, bodyKg())), [met, min]);
const estime = async page => +(await page.locator('.cd-est b').first().textContent()).replace(/[^\d]/g, '');

async function main() {
  const browser = await chromium.launch({headless: true});
  try {
    for (const [w, h] of [[320, 640], [360, 760], [390, 844]]) {
      const {ctx, page, errors} = await open(browser, w, h);
      /* 1. La tuile « Sport » : 4e de la rangée, entièrement visible sans glisser */
      assert.equal(await page.locator('.cd-k').count(), 8, 'huit activités');
      assert.deepEqual(await page.locator('.cd-k').evaluateAll(g => g.map(b => b.dataset.k)), ['walk', 'run', 'bike', 'sport', 'ell', 'stair', 'row', 'rope']);
      if (w >= 360) assert.equal(await page.evaluate(() => { const box = document.querySelector('.cd-kinds').getBoundingClientRect(), e = document.querySelector('.cd-k[data-k="sport"]').getBoundingClientRect(); return e.left >= box.left && e.right <= box.right; }), true, `${w} px : « Sport » visible sans glisser`);
      assert.equal((await page.locator('.cd-k[data-k="sport"]').textContent()).trim(), 'Sport');
      assert.equal(await page.locator('.cd-k[data-k="sport"] svg').count(), 1, 'une icône, pas un émoji');
      /* 2. Premier toucher : aucun sport choisi, la liste s'ouvre */
      await page.locator('.cd-k[data-k="sport"]').click();
      await page.waitForSelector('#sportsheet');
      const noms = await page.locator('#sportsheet [data-act="sport-set"]').evaluateAll(g => g.map(b => b.textContent.trim()));
      assert.ok(noms.length >= 25, 'liste des sports : ' + noms.length);
      for (const n of ['Basketball', 'Hockey', 'Soccer', 'Natation', 'Tennis', 'Ski alpin', 'Ski de fond', 'Randonnée', 'Volleyball', 'Pickleball']) assert.ok(noms.includes(n), n + ' dans la liste');
      assert.deepEqual(noms, noms.slice().sort((a, b) => a.localeCompare(b, 'fr')), 'ordre alphabétique');
      assert.equal(await page.locator('#sportsheet [data-act="sport-autre"]').count(), 1, 'bouton « Autre sport »');
      assert.equal(await page.locator('#sportsheet .cdsp-mine').count(), 0, 'pas de « Tes sports » avant la première séance');
      assert.equal(await page.evaluate(() => { const s = document.querySelector('#sportsheet'); return s.scrollWidth <= s.clientWidth + 1 && [...s.querySelectorAll('[data-act="sport-set"]')].every(b => b.scrollWidth <= b.clientWidth + 1 && b.getBoundingClientRect().height >= 44); }), true, `${w} px : rien ne déborde dans la liste, boutons assez grands`);
      await page.locator('#sportsheet [data-act="sport-set"]', {hasText: /^Basketball$/}).click();
      assert.equal(await page.locator('#sportsheet').count(), 0, 'la liste se ferme');
      assert.equal(await page.locator('.cd-k.on').getAttribute('data-k'), 'sport');
      assert.match(await page.locator('.cdsp-row').textContent(), /Basketball/);
      assert.equal(await page.locator('.cd-sw').count(), 0, 'pas de GPS pour un sport');
      assert.equal((await page.locator('.cd-kn').textContent()).trim(), 'Basketball', 'le convertisseur suit le sport choisi');
      /* 3. Saisie après coup : durée et effort */
      assert.deepEqual(await page.locator('#cvin input').evaluateAll(g => g.map(i => i.dataset.cv)), ['min']);
      assert.deepEqual(await page.locator('#cvin [data-act="sport-eff"]').evaluateAll(g => g.map(b => b.textContent.trim() + (b.classList.contains('on') ? '*' : ''))), ['Léger', 'Modéré*', 'Intense']);
      await page.locator('[data-cv="min"]').fill('60');
      assert.equal(await estime(page), await kcal(page, 7.5, 60), 'basketball modéré : 7,5 MET');
      await page.locator('#cvin [data-act="sport-eff"][data-v="3"]').click();
      assert.equal(await page.locator('[data-cv="min"]').inputValue(), '60', 'la durée reste après le choix de l’effort');
      assert.equal(await estime(page), await kcal(page, 9.3, 60), 'basketball intense : 9,3 MET');
      await page.locator('#cvin [data-act="sport-eff"][data-v="1"]').click();
      assert.equal(await estime(page), await kcal(page, 6, 60), 'basketball léger : 6 MET');
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, `${w} px : pas de débordement horizontal`);
      await page.locator('.cd-save').click();
      /* « jour » : le jour de la séance elle-même, pas aujourd'hui. Une séance entrée après coup commence « durée » minutes avant maintenant (cvSave) :
         dans l'heure qui suit minuit elle tombe la veille, et ce test échouait alors (vérification du 28 déc. 2026 à 0 h 22, temps universel). */
      const h1 = await page.evaluate(() => { const x = S.history.at(-1), e = x.exercises[0], s = e.sets[0]; return {rn: x.routineName, d: x.duration, n: e.name, u: s.u, r: s.r, kc: s.kc, eff: s.eff, inc: s.inc, st: s.st > 0, car: isCardio(e), k: CARDIO_KIND(e.name), jour: jcDone(dkey(x.date)).map(y => y.k).join()}; });
      assert.deepEqual(h1, {rn: 'Cardio', d: 60, n: 'Cardio · Basketball', u: 'c', r: 60, kc: await kcal(page, 6, 60), eff: 1, inc: undefined, st: true, car: true, k: 'basket', jour: 'cd'});
      assert.deepEqual(await page.locator('.cd-stats b').evaluateAll(g => g.map(b => b.textContent.replace(/\s/g, '')).slice(0, 2)), ['60', String(h1.kc)], 'compté dans les 7 derniers jours');
      /* 4. Historique de cardio : le nom du sport, son icône */
      const ah = await page.evaluate(() => { const x = AH_SRC.cardio().at(-1); return [x.name, x.short, x.ic, x.k].join('|'); });
      assert.equal(ah, 'Basketball|Basketb.|csport|basket');
      /* 5. « Autre sport » : un nom libre ; un nom de la liste tapé à la main retombe sur le sport de la liste */
      await page.locator('.cdsp-row').click(); await page.waitForSelector('#sportsheet');
      assert.deepEqual(await page.locator('#sportsheet .cdsp-mine [data-act="sport-set"]').evaluateAll(g => g.map(b => b.textContent.trim())), ['Basketball'], '« Tes sports » : le dernier fait');
      await page.locator('#sportsheet [data-act="sport-autre"]').click();
      await page.locator('#asktin').fill('  escalade de glace  '); await page.locator('[data-askc="1"]').click();
      await page.waitForFunction(() => !document.querySelector('#sportsheet') && !document.querySelector('#asktin'));
      assert.match(await page.locator('.cdsp-row').textContent(), /Escalade de glace/);
      await page.locator('[data-cv="min"]').fill('30');
      assert.equal(await estime(page), await kcal(page, 6, 30), 'sport au nom libre, effort modéré : 6 MET');
      await page.locator('#cvin [data-act="sport-eff"][data-v="3"]').click();
      const libre = await estime(page); assert.ok(libre > await kcal(page, 7, 30) && libre < await kcal(page, 8, 30), 'nom libre, intense : environ 6 × 1,25 MET (' + libre + ')');
      await page.locator('.cd-save').click();
      assert.deepEqual(await page.evaluate(() => { const e = S.history.at(-1).exercises[0]; return [e.name, e.sets[0].eff, e.sets[0].inc == null, isCardio(e), CARDIO_KIND(e.name), cdNom(e.name)]; }), ['Cardio · Escalade de glace', 3, true, true, 'other', 'Escalade de glace']);
      await page.locator('.cdsp-row').click(); await page.waitForSelector('#sportsheet');
      assert.deepEqual(await page.locator('#sportsheet .cdsp-mine [data-act="sport-set"]').evaluateAll(g => g.map(b => b.textContent.trim())), ['Escalade de glace', 'Basketball'], 'le nom libre est gardé dans « Tes sports »');
      await page.locator('#sportsheet [data-act="sport-autre"]').click();
      await page.locator('#asktin').fill('HOCKEY'); await page.locator('[data-askc="1"]').click();
      await page.waitForFunction(() => !document.querySelector('#sportsheet') && !document.querySelector('#asktin'));
      assert.equal(await page.evaluate(() => cv.sp), 'Hockey', 'un sport de la liste tapé à la main : le sport de la liste');
      /* un nom vide : rien ne change */
      await page.locator('.cdsp-row').click(); await page.waitForSelector('#sportsheet');
      await page.locator('#sportsheet [data-act="sport-autre"]').click(); await page.locator('#asktin').fill('   '); await page.locator('[data-askc="1"]').click();
      await page.waitForFunction(() => !document.querySelector('#asktin')); await page.evaluate(() => closeAll());
      assert.equal(await page.evaluate(() => cv.sp), 'Hockey');
      /* 6. En direct : chrono, nom du sport, calories ; à la fin, l'effort, puis la séance est enregistrée */
      await page.locator('.cd-go[data-act="cl-start"]').click();
      assert.deepEqual(await page.evaluate(() => [cur().v, S.active.cl.k, S.active.cl.gps, S.active.routineName, S.active.exercises[0].name]), ['clive', 'sport', 0, 'Cardio', 'Cardio · Hockey']);
      assert.match(await page.locator('.clcard').textContent(), /^\s*Hockey/);
      assert.equal(await page.locator('.clcard').evaluate(c => /Cardio ·/.test(c.textContent)), false, 'le préfixe n’est pas affiché');
      await page.evaluate(() => { const c = S.active.cl; c.t0 = Date.now() - 45 * 60000; clTick(); });
      assert.equal(+(await page.locator('#cl-c').textContent()), await kcal(page, 8, 45), 'calories en direct : hockey modéré, 8 MET');
      const n0 = await page.evaluate(() => S.history.length);
      await page.locator('[data-act="cl-finish"]').click(); await page.locator('[data-askc="1"]').click();
      await page.waitForSelector('#sportfin');
      assert.match(await page.locator('#sportfin').textContent(), /Hockey[\s\S]*45 min/);
      assert.deepEqual(await page.locator('#sportfin [data-act="sport-fin-eff"]').evaluateAll(g => g.map(b => b.textContent.trim() + (b.classList.contains('on') ? '*' : ''))), ['Léger', 'Modéré*', 'Intense']);
      assert.equal(+(await page.locator('#sportkc b').textContent()).replace(/[^\d]/g, ''), await kcal(page, 8, 45));
      await page.locator('#sportfin [data-act="sport-fin-eff"][data-v="3"]').click();
      assert.equal(+(await page.locator('#sportkc b').textContent()).replace(/[^\d]/g, ''), await kcal(page, 10, 45), 'hockey intense : 10 MET');
      assert.equal(await page.evaluate(() => S.history.length), n0, 'rien n’est enregistré avant « Enregistrer »');
      assert.equal(await page.evaluate(() => { const s = document.querySelector('#sportfin'); return s.scrollWidth <= s.clientWidth + 1; }), true, `${w} px : la fenêtre de fin ne déborde pas`);
      await page.locator('#sportfin [data-act="sport-fin-ok"]').click();
      await page.waitForFunction(n => S.history.length === n + 1 && !S.active, n0);
      assert.deepEqual(await page.evaluate(() => { const x = S.history.at(-1), e = x.exercises[0], s = e.sets[0]; return [x.routineName, e.name, s.u, s.r, s.eff, s.inc == null, s.kc, fmtSet(s, false, e.name)]; }), ['Cardio', 'Cardio · Hockey', 'c', 45, 3, true, await kcal(page, 10, 45), `45 min · effort intense · ≈${await kcal(page, 10, 45)} kcal`]);
      await page.evaluate(() => { closeAll(); setRoot('cardio'); render(); });
      /* 7. Fin demandée par la montre : pas de question, effort d'après le pouls (ici 170 bpm sur 190 : intense), sinon modéré */
      await page.locator('.cd-go[data-act="cl-start"]').click();
      await page.evaluate(() => { const c = S.active.cl; c.t0 = Date.now() - 20 * 60000; for (let t = 0; t <= 1200; t += 5) CardioTrack.hr(clTrGet(), t, 170); clFinish(true); });
      await page.waitForFunction(n => S.history.length === n + 2 && !S.active, n0);
      assert.deepEqual(await page.evaluate(() => { const s = S.history.at(-1).exercises[0].sets[0]; return [s.r, s.eff, !!(s.tk && s.tk.hr)]; }), [20, 3, true], 'montre : effort tiré du pouls');
      await page.evaluate(() => { closeAll(); setRoot('cardio'); render(); });
      await page.locator('.cd-go[data-act="cl-start"]').click();
      await page.evaluate(() => { S.active.cl.t0 = Date.now() - 10 * 60000; clFinish(true); });
      await page.waitForFunction(n => S.history.length === n + 3 && !S.active, n0);
      assert.deepEqual(await page.evaluate(() => { const s = S.history.at(-1).exercises[0].sets[0]; return [s.r, s.eff == null && s.inc == null, s.kc]; }), [10, true, await kcal(page, 8, 10)], 'montre sans pouls : effort modéré');
      await page.evaluate(() => { closeAll(); setRoot('cardio'); render(); });
      /* 8. Le pouls de la montre propose l'effort dans la fenêtre de fin */
      await page.locator('.cd-go[data-act="cl-start"]').click();
      await page.evaluate(() => { const c = S.active.cl; c.t0 = Date.now() - 30 * 60000; for (let t = 0; t <= 1800; t += 5) CardioTrack.hr(clTrGet(), t, 105); });
      await page.locator('[data-act="cl-finish"]').click(); await page.locator('[data-askc="1"]').click(); await page.waitForSelector('#sportfin');
      assert.equal(await page.locator('#sportfin [data-act="sport-fin-eff"].on').getAttribute('data-v'), '1', 'pouls moyen bas : « Léger » proposé');
      assert.match(await page.locator('#sportfin').textContent(), /105 bpm/);
      await page.evaluate(() => closeModal()); /* fermer sans toucher « Enregistrer » : la séance est gardée quand même */
      await page.waitForFunction(n => S.history.length === n + 4 && !S.active, n0);
      assert.equal(await page.evaluate(() => S.history.at(-1).exercises[0].sets[0].eff), 1);
      await page.evaluate(() => { closeAll(); setRoot('cardio'); render(); });
      /* 9. Après un rechargement : la tuile reprend le dernier sport, sans rouvrir la liste */
      await page.evaluate(() => save()); await page.reload(); await page.waitForFunction(() => typeof vCardio === 'function' && window.rlBoot);
      await page.evaluate(() => { obClose(); closeAll(); setRoot('cardio'); render(); });
      await page.locator('.cd-k[data-k="sport"]').click();
      assert.equal(await page.locator('#sportsheet').count(), 0);
      assert.match(await page.locator('.cdsp-row').textContent(), /Hockey/);
      /* 10. Les autres activités n'ont pas bougé */
      await page.locator('.cd-k[data-k="ell"]').click();
      assert.equal(await page.locator('.cdsp-row').count(), 0);
      assert.deepEqual(await page.locator('#cvin input').evaluateAll(g => g.map(i => i.dataset.cv)), ['min', 'level']);
      assert.equal((await page.locator('.cd-kn').textContent()).trim(), 'Elliptique');
      assert.deepEqual(errors, []);
      await ctx.close();
    }
    /* 11. Règles : noms reconnus, dépense par sport, rien de la bibliothèque pris pour un sport, vieux noms inchangés */
    const r = await open(browser, 390, 844);
    const regles = await r.page.evaluate(() => {
      const kg = bodyKg(), kc = (n, min, inc) => cardioCalc(CARDIO_KIND(n), min, '', inc || '', kg).kcal, at = (met, min) => Math.round(kcalOf(met * 3.5, min, kg));
      return {
        kinds: ['Tapis roulant (marche)', 'Course', 'Vélo stationnaire', 'Elliptique', 'Escaliers (StairMaster)', 'Rameur', 'Corde à sauter', 'Cardio · Aviron', 'Cardio · HIIT', 'Cardio · Ski', 'Cardio · Natation', 'Cardio · Karaté', 'Cardio · Balle-molle', 'Cardio · Course à obstacles', 'Cardio'].map(CARDIO_KIND).join(),
        met: [kc('Cardio · Natation', 30) === at(6, 30), kc('Cardio · Natation', 30, SPORT_NIV[1]) === at(4.8, 30), kc('Cardio · Natation', 30, SPORT_NIV[3]) === at(9.8, 30), kc('Cardio · Ski de fond', 60) === at(8.5, 60), kc('Cardio · Volleyball', 60, SPORT_NIV[3]) === at(6, 60), kc('Cardio · Aviron', 30) === at(6, 30), kc('Rameur', 30) === at(7, 30)],
        unique: new Set(SPORTS.map(s => s[0])).size === SPORTS.length && SPORTS.every(s => !['walk', 'run', 'bike', 'ell', 'stair', 'row', 'rope', 'other', 'sport'].includes(s[0])),
        croissant: SPORTS.every(s => s[3].length === 3 && s[3][0] > 1 && s[3][0] <= s[3][1] && s[3][1] <= s[3][2] && s[3][2] < 15),
        lib: LIB.filter(L => sportDe(L.name) || /^cardio ·/i.test(L.name)).map(L => L.name),
        noms: [cdNom('Cardio · Natation'), cdNom('Cardio · Karaté'), cdNom('Tapis roulant (marche)'), cdNom('Cardio'), exerciseLabel('Cardio · Ski de fond'), exerciseLabel('Développé couché (Barre)')],
        montre: (() => { const n = HCX_T[5][0]; return [n, CARDIO_KIND(n), cdNom(n)]; })(),
        /* toute séance de montre nommée « Cardio · … » est un sport de la liste (sauf aviron et HIIT), le 46 reste libre (corde à sauter de l'iPhone) */
        hcx: Object.values(HCX_T).filter(n => /^Cardio ·/.test(n[0]) && !/Aviron|HIIT/.test(n[0]) && !sportDe(n[0])).map(n => n[0]).concat(HCX_T[46] ? ['46'] : []),
        hockey: [HCX_T[38][0], CARDIO_KIND(HCX_T[38][0]), CARDIO_KIND(HCX_T[65][0]), CARDIO_KIND(HCX_T[61][0])].join()
      };
    });
    assert.equal(regles.kinds, 'walk,run,bike,ell,stair,row,rope,other,other,ski,natation,martial,baseball,other,other');
    assert.deepEqual(regles.met, [true, true, true, true, true, true, true]);
    assert.equal(regles.unique, true, 'clés de sport uniques, distinctes des activités');
    assert.equal(regles.croissant, true, 'trois dépenses par sport, de la plus légère à la plus forte');
    assert.deepEqual(regles.lib, [], 'aucun exercice de la bibliothèque n’est pris pour un sport');
    assert.deepEqual(regles.noms.slice(0, 5), ['Natation', 'Karaté', 'Tapis roulant (marche)', 'Cardio', 'Ski de fond']);
    assert.deepEqual(regles.montre, ['Cardio · Basketball', 'basket', 'Basketball'], 'même nom que les séances venues de la montre');
    assert.deepEqual(regles.hcx, [], 'séances de montre : des sports de la liste');
    assert.equal(regles.hockey, 'Cardio · Hockey,hockey,baseball,ski');
    /* un sport dans le calendrier de Jour et dans l'historique : le nom sans préfixe */
    await r.page.evaluate(() => { S.history.push({id: 'sp1', routineName: 'Cardio', date: new Date().toISOString(), duration: 50, exercises: [{name: 'Cardio · Natation', sets: [{w: '', r: 50, u: 'c', kc: 400, st: 5000}]}]}); save(); jcDay(dkey(new Date())); });
    await r.page.waitForSelector('#jcdsheet');
    assert.match(await r.page.locator('#jcdsheet').textContent(), /Fait\s*Natation/); assert.equal(await r.page.locator('#jcdsheet').evaluate(s => /Cardio ·/.test(s.textContent)), false);
    /* la carte de l'historique des séances porte le nom du sport ; un autre cardio garde « Cardio » */
    assert.deepEqual(await r.page.evaluate(() => { const t = h => /<h3>([^<]*)<\/h3>/.exec(histCard(h))[1]; return [t(S.history.find(h => h.id === 'sp1')), t({id: 'x', routineName: 'Cardio', date: new Date().toISOString(), duration: 20, exercises: [{name: 'Course', sets: [{w: '', r: 20, u: 'c'}]}]})]; }), ['Natation', 'Cardio']);
    await r.page.evaluate(() => { closeAll(); go('ahist', {k: 'cardio'}); });
    assert.match(await r.page.locator('.ah-list').textContent(), /Natation.*50 min · 400 kcal/s); assert.equal(await r.page.locator('.ah-list').evaluate(s => /Cardio ·/.test(s.textContent)), false);
    assert.deepEqual(r.errors, []);
    await r.ctx.close();
    /* 12. Anglais */
    const en = await open(browser, 360, 760, 'en');
    await en.page.evaluate(() => { S.settings.lang = 'en'; applyLang(); setRoot('cardio'); render(); });
    assert.equal((await en.page.locator('.cd-k[data-k="sport"]').textContent()).trim(), 'Sport');
    await en.page.locator('.cd-k[data-k="sport"]').click(); await en.page.waitForSelector('#sportsheet');
    const nomsEn = await en.page.locator('#sportsheet [data-act="sport-set"]').evaluateAll(g => g.map(b => b.textContent.trim()));
    for (const n of ['Swimming', 'Hockey', 'Cross-country skiing', 'Hiking', 'Table tennis']) assert.ok(nomsEn.includes(n), n);
    assert.deepEqual(nomsEn, nomsEn.slice().sort((a, b) => a.localeCompare(b, 'en')), 'alphabetical in English too');
    assert.match(await en.page.locator('#sportsheet').textContent(), /Choose a sport[\s\S]*Another sport/);
    assert.equal(await en.page.evaluate(() => { const s = document.querySelector('#sportsheet'); return [...s.querySelectorAll('[data-act="sport-set"]')].every(b => b.scrollWidth <= b.clientWidth + 1); }), true);
    await en.page.locator('#sportsheet [data-act="sport-set"]', {hasText: /^Swimming$/}).click();
    assert.match(await en.page.locator('.cdsp-row').textContent(), /Swimming/);
    assert.deepEqual(await en.page.locator('#cvin [data-act="sport-eff"]').evaluateAll(g => g.map(b => b.textContent.trim())), ['Light', 'Moderate', 'Hard']);
    await en.page.locator('[data-cv="min"]').fill('40'); await en.page.locator('.cd-save').click();
    assert.deepEqual(await en.page.evaluate(() => { const e = S.history.at(-1).exercises[0]; return [e.name, AH_SRC.cardio().at(-1).name, exerciseLabel(e.name)]; }), ['Cardio · Natation', 'Swimming', 'Swimming'], 'saved under the French name, shown in English');
    assert.equal(await en.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    await en.page.locator('.cd-go[data-act="cl-start"]').click();
    assert.equal((await en.page.locator('#title').textContent()).trim(), 'Live cardio', 'live screen title in English');
    assert.match(await en.page.locator('.clcard').textContent(), /^\s*Swimming/);
    await en.page.locator('[data-act="cl-finish"]').click(); await en.page.locator('[data-askc="1"]').click(); await en.page.waitForSelector('#sportfin');
    assert.match(await en.page.locator('#sportfin').textContent(), /Swimming[\s\S]*Pick the effort[\s\S]*Light\s*Moderate\s*Hard[\s\S]*Save/);
    await en.page.locator('#sportfin [data-act="sport-fin-eff"][data-v="1"]').click(); await en.page.locator('#sportfin [data-act="sport-fin-ok"]').click();
    await en.page.waitForFunction(() => !S.active && S.history.length === 2);
    assert.equal(await en.page.evaluate(() => { const e = S.history.at(-1).exercises[0]; return fmtSet(e.sets[0], true, e.name); }), '1 min · light effort');
    assert.deepEqual(en.errors, []);
    await en.ctx.close();
    console.log('Sports : tuile visible, liste et « Autre sport », saisie après coup et en direct avec l’effort, calories par sport, comptés comme un cardio, montre, anglais (320, 360 et 390 px).');
  } finally { await browser.close(); }
}
main().catch(e => { console.error(e); process.exit(1); });
