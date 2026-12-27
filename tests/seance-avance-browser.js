const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {APP_VERSION} = require('../runelift-config');

/* Séance faite un jour de repos (choix du propriétaire, 25 déc. 2026) : elle couvre la prochaine séance prévue de la même semaine.
   Horaire fixe lun Push, mar Pull, mer Legs, reste repos. Semaine du 21 déc. : Push lundi, Pull mardi, Legs vendredi (au lieu de mercredi, en retard)
   puis semaine du 28 : Push lundi, Pull mardi, Legs DIMANCHE 27… → cas d'avance : semaine du 4 janv., Legs fait le samedi 2 ne compte pas (autre semaine).
   Usage : node tests/seance-avance-browser.js http://localhost:8770/ */
const BASE = process.argv[2] || 'http://localhost:8770/';
const ex = n => [{name: n, sets: [{w: '100', r: '8', done: true}, {w: '100', r: '8', done: true}, {w: '100', r: '8', done: true}]}];
const h = (id, d, r) => ({id, date: new Date(d + 'T17:00:00-05:00').toISOString(), routineId: r, routineName: {rp: 'Push', rl: 'Pull', rg: 'Legs'}[r], duration: 50, exercises: ex('Squat (Barre)')});
(async () => {
  const browser = await chromium.launch(), errors = [];
  const ctx = await browser.newContext({viewport: {width: 390, height: 844}, locale: 'fr-CA', timezoneId: 'America/Toronto', serviceWorkers: 'block'}), p = await ctx.newPage();
  p.on('pageerror', e => errors.push(e.message)); p.setDefaultTimeout(8000); await p.route(/^https:/, r => r.abort());
  await p.clock.setSystemTime(new Date('2026-12-25T10:00:00-05:00')); /* vendredi */
  await p.addInitScript(v => { if (!localStorage.getItem('carnet-muscu-v1')) localStorage.setItem('carnet-muscu-v1', JSON.stringify({routines: ['rp', 'rl', 'rg'].map((id, i) => ({id, name: ['Push', 'Pull', 'Legs'][i], exercises: [{name: 'Squat (Barre)', sl: [{w: 100, r: '8'}]}]})),
    schedule: ['rp', 'rl', 'rest', 'rest', 'rest', 'rest', 'rg'], settings: {onboarded: true, lang: 'fr', unit: 'lb', seenVer: v, newsDay: '2099-01-01', obAsk: true, hlthOk: 1, guideOff: 1, tour: {main: 1, wo: 1}, name: 'Test', sfx: false}})); }, APP_VERSION);
  await p.goto(BASE); await p.waitForFunction(() => typeof jcCover === 'function' && window.rlBoot); await p.evaluate(() => { try { obClose(); } catch (e) {} closeAll(); });

  /* Lundi Push, mardi Pull faits ; vendredi (jour de repos) : Legs fait d'avance → dimanche (Legs prévu) couvert */
  const r = await p.evaluate(([a, b, c]) => { S.history = [a, b, c]; save(); RC = {}; return {sun: jcCovOf('2026-12-27', 'mu'), mon: jcCovOf('2026-12-21', 'mu')}; }, [h('a', '2026-12-21', 'rp'), h('b', '2026-12-22', 'rl'), h('c', '2026-12-25', 'rg')]);
  assert.deepEqual(r, {sun: '2026-12-25', mon: ''}, 'le Legs de vendredi couvre dimanche');
  await p.evaluate(() => { setRoot('train'); stack[0] = {v: 'day'}; render(); }); await p.waitForSelector('.jcstrip');
  assert.match(await p.locator('.dyhero').first().innerText(), /séance d’avance|Séance d’avance/, 'Jour vendredi : séance d’avance');
  assert.equal(await p.evaluate(() => document.querySelector('.jcstrip [data-d="2026-12-27"] .jcd.cov') !== null), true, 'pastille « faite un autre jour » dimanche');
  await p.click('.jcstrip [data-act="jc-day"][data-d="2026-12-27"]'); await p.waitForSelector('#jcdsheet');
  const sh = await p.locator('#jcdsheet').innerText(); assert.match(sh, /Couvert/); assert.match(sh, /faite d’avance vendredi/); assert.doesNotMatch(sh, /Prévu/); await p.evaluate(() => closeAll());

  /* Dimanche : la carte Musculation dit « faite d'avance », pas de bouton Démarrer ; lundi suivant : rien de manqué la semaine passée */
  await p.clock.setSystemTime(new Date('2026-12-27T10:00:00-05:00'));
  await p.evaluate(() => { RC = {}; render(); });
  const sun = await p.evaluate(() => ({t: document.querySelector('.dyhero').innerText, go: !!document.querySelector('.dyhero [data-act="start"]')}) /* 26 déc. 2026 : carte Séance du jour */);
  assert.match(sun.t, /faite d’avance vendredi/); assert.equal(sun.go, false);
  await p.clock.setSystemTime(new Date('2026-12-28T10:00:00-05:00'));
  await p.evaluate(() => { RC = {}; jcOff = -1; render(); });
  assert.equal(await p.evaluate(() => document.querySelectorAll('.jcstrip .jcd.miss').length), 0, 'semaine passée : rien de manqué');

  /* Rattrapage : Pull manqué mardi 29, fait jeudi 31 (repos) → mardi couvert, rien après à couvrir */
  await p.clock.setSystemTime(new Date('2026-12-31T10:00:00-05:00'));
  const c = await p.evaluate(([a, b]) => { S.history.push(a, b); RC = {}; return {tue: jcCovOf('2026-12-29', 'mu'), sun: jcCovOf('2027-01-03', 'mu')}; }, [h('d', '2026-12-28', 'rp'), h('e', '2026-12-31', 'rl')]);
  assert.deepEqual(c, {tue: '', sun: '2026-12-31'}, 'la prochaine séance prévue est couverte en premier (dimanche), même routine sinon');

  /* Une séance de trop : une seule séance couverte par séance faite */
  const d = await p.evaluate(x => { S.history.push(x); RC = {}; return {tue: jcCovOf('2026-12-29', 'mu'), sun: jcCovOf('2027-01-03', 'mu')}; }, h('f', '2027-01-01', 'rp'));
  assert.deepEqual(d, {tue: '2027-01-01', sun: '2026-12-31'});

  /* Rotation : rien n'est couvert (l'ordre se décale déjà) */
  const cyc = await p.evaluate(() => { S.cycle = {on: true, order: ['rp', 'rl', 'rg'], days: [1, 1, 0, 0, 0, 0, 1], i: 0}; RC = {}; jcCovC = {t: 0, m: '', v: null}; return Object.keys(jcCover('2026-12-31')).length; });
  assert.equal(cyc, 0);

  /* Rotation, un dimanche : il ne reste aucun jour à venir dans la semaine, et la séance du jour ne doit pas pour autant passer pour « faite d'avance » ; le bouton
     Démarrer reste. Avant le 27 déc. 2026, on reconnaissait une rotation à ses jours à venir : le dimanche, la séance du jour s'affichait « Fait » sans avoir été faite
     (c'est tests/muscu-browser.js qui l'a vu, ce dimanche-là seulement) */
  await p.clock.setSystemTime(new Date('2027-01-03T10:00:00-05:00'));
  const dim = await p.evaluate(() => { S.cycle = {on: true, order: ['rp', 'rl', 'rg'], days: [1, 1, 1, 1, 1, 1, 1], i: 0}; save(); RC = {}; jcCovC = {t: 0, m: '', v: null}; setRoot('train'); stack[0] = {v: 'day'}; render();
    const hr = document.querySelector('.dyhero'); return {couvert: Object.keys(jcCover('2027-01-03')), texte: hr ? hr.innerText : '', go: !!document.querySelector('.dyhero [data-act="start"]')}; });
  assert.deepEqual(dim.couvert, [], 'rotation, un dimanche : rien de couvert'); assert.equal(dim.go, true, 'rotation, un dimanche : le bouton Démarrer est là (' + dim.texte + ')'); assert.doesNotMatch(dim.texte, /d’avance/);

  /* Étirements, cardio, méditation : leur horaire n'est listé qu'à partir d'aujourd'hui. Ceux d'hier, faits comme prévu, ne couvrent pas ceux d'aujourd'hui (avant le
     27 déc. 2026 : si, tous les jours de la semaine) ; faits un jour où rien n'était prévu, ils couvrent bien les prochains ; en rotation, rien n'est couvert */
  const et = await p.evaluate(() => { S.cycle = {on: false, order: [], days: [1, 1, 1, 1, 1, 1, 1], i: 0}; const it = plItems('st')[0], hier = {date: new Date(Date.now() - 864e5).toISOString(), name: it.n};
    const voir = (week, cyc) => { S.plan = {st: {cyc: !!cyc, week, order: cyc ? [it.id] : [], days: [true, true, true, true, true, true, true], i: 0}}; S.stretchLog = [hier]; RC = {}; jcCovC = {t: 0, m: '', v: null}; return jcCovOf('2027-01-03', 'st'); };
    const o = {tousLesJours: voir([it.id, it.id, it.id, it.id, it.id, it.id, it.id]), rotation: voir(['', '', '', '', '', '', ''], true), pasHier: voir([it.id, it.id, it.id, it.id, it.id, '', it.id])};
    /* et dans Jour : la ligne des étirements garde son bouton, sans « Fait » ni « faite d'avance » */
    S.plan.st.week[5] = it.id; RC = {}; jcCovC = {t: 0, m: '', v: null}; save(); render(); const li = document.querySelector('#app .dyline[data-k="st"]');
    o.ligne = li ? [/d’avance/.test(li.innerText), !!li.querySelector('.dydone'), !!li.querySelector('.dyplay')] : null; return o; });
  assert.deepEqual(et, {tousLesJours: '', rotation: '', pasHier: '2027-01-02', ligne: [false, false, true]}, 'étirements : faits la veille comme prévu, ceux du jour restent à faire ; faits un jour sans rien de prévu, ils couvrent les prochains');
  assert.deepEqual(errors, []); await browser.close(); console.log('Séance faite un jour de repos : OK');
})().catch(e => { console.error(e); process.exit(1); });
