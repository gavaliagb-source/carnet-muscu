const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {APP_VERSION} = require('../runelift-config');

/* Programmes du coach avec un objectif daté + calendrier de Jour (25 déc. 2026).
   1. Bloc PROGRAMME dans la discussion → carte « Voir le programme » → page d'aperçu (semaines, séances) → Appliquer : plans cardio créés, séance du jour, calendrier.
   2. Programme dangereux (300 → 200 lb en un mois, 500 kcal) : Appliquer bloqué, raisons affichées.
   3. Suivi du lundi : pesées au-dessus de la ligne → proposition de baisser les calories, appliquée seulement sur confirmation.
   Usage : node tests/programme-objectif-browser.js http://localhost:8770/ */
const BASE = process.argv[2] || 'http://localhost:8770/';
const MAR = `<<<PROGRAMME
NOM: Marathon test
OBJECTIF: course | 2027-05-23 | Marathon 42,2 km
SEANCE: EF45 | run | Footing facile 45 min
- run | time | 2700
SEANCE: FRAC | run | 6 × 1 km
- warm | time | 900
- x6
-- run | dist | 1
-- rest | time | 120
- cool | time | 600
SEANCE: SL | run | Sortie longue
- run | dist | 12
NUTRITION: 1-22 | 2600 kcal | 160 g
SEMAINE: 1-3 | Base | lun Push A ; mar EF45 ; jeu FRAC ; sam SL
SEMAINE: 4 | Légère | lun Push A léger ; mar EF45
SEMAINE: 5-22 | Construction | lun Push A ; mar EF45 ; jeu FRAC ; sam SL
>>>`;
const BAD = `<<<PROGRAMME
NOM: Coupe éclair
OBJECTIF: poids | 2027-01-25 | 200 lb
NUTRITION: 1-5 | 500 kcal | 150 g
SEMAINE: 1-5 | Coupe | lun Push A ; mer Push A
>>>`;
const CUT = `<<<PROGRAMME
NOM: Pesée de mars
OBJECTIF: poids | 2027-03-14 | 150 lb
NUTRITION: 1-12 | 2100 kcal | 170 g
SEMAINE: 1-12 | Coupe | lun Push A ; jeu Push A
>>>`;

(async () => {
  const browser = await chromium.launch(), errors = [];
  const ctx = await browser.newContext({viewport: {width: 390, height: 844}, locale: 'fr-CA', timezoneId: 'America/Toronto', serviceWorkers: 'block'}), p = await ctx.newPage();
  p.on('pageerror', e => errors.push(e.message)); p.setDefaultTimeout(8000); await p.route(/^https:/, r => r.abort());
  await p.clock.setSystemTime(new Date('2026-12-24T10:00:00-05:00')); /* jeudi */
  await p.addInitScript(v => { if (!localStorage.getItem('carnet-muscu-v1')) localStorage.setItem('carnet-muscu-v1', JSON.stringify({routines: [{id: 'ra', name: 'Push A', exercises: [{name: 'Développé Couché (Barre)', sl: [{w: 185, r: '6'}, {w: 185, r: '6'}, {w: 185, r: '6'}]}]}], schedule: ['ra', 'rest', 'rest', 'rest', 'rest', 'rest', 'rest'],
    body: [{id: 'b1', d: '2026-12-20', w: 160, m: {}}], settings: {onboarded: true, lang: 'fr', unit: 'lb', seenVer: v, newsDay: '2099-01-01', obAsk: true, hlthOk: 1, aiOk: 1, guideOff: 1, tour: {main: 1, wo: 1}, name: 'Test', sfx: false}})); }, APP_VERSION);
  await p.goto(BASE); await p.waitForFunction(() => typeof pgOpen === 'function' && window.rlBoot); await p.evaluate(() => { try { obClose(); } catch (e) {} closeAll(); });

  /* 1. Carte → aperçu → Appliquer */
  await p.evaluate(t => { setRoot('coach'); coachS.msgs = [{r: 'u', t: 'Fais-moi un programme marathon'}, {r: 'a', t: 'Voici ton plan.\n' + t}]; render(); }, MAR);
  await p.waitForSelector('[data-act="pg-view"]'); await p.click('[data-act="pg-view"]'); await p.waitForSelector('#pgsheet .pgwk');
  const pv = await p.evaluate(() => ({wk: document.querySelectorAll('#pgsheet .pgwk').length, cur: !!document.querySelector('#pgsheet .pgchk .pg-danger'), apply: !!document.querySelector('#pgsheet [data-act="pg-apply"]'), txt: document.querySelector('#pgsheet').textContent}));
  assert.equal(pv.wk, 22, '22 semaines jusqu’à la course'); assert.equal(pv.cur, false); assert.ok(pv.apply);
  assert.match(pv.txt, /Footing facile 45 min/); assert.match(pv.txt, /Sortie longue/); assert.match(pv.txt, /légère/i);
  await p.evaluate(() => { document.querySelectorAll('#pgsheet details')[1].open = true; }); await p.screenshot({path: '/tmp/pg-apercu.png'});
  await p.click('[data-act="pg-apply"]');
  const ap = await p.evaluate(() => ({v: S.coachProg.v, w: S.coachProg.w, cp: S.cplans.filter(c => c.pg === S.coachProg.id).length, kc: S.settings.fdGoal.kcal, done: !!coachS.msgs[1].done}));
  assert.deepEqual(ap, {v: 2, w: 22, cp: 3, kc: 2600, done: true});

  /* Jour : jeudi de la semaine 1 = FRAC ; lundi suivant = Push A ; calendrier */
  await p.evaluate(() => { setRoot('train'); stack[0] = {v: 'day'}; render(); }); await p.waitForSelector('.jcstrip');
  const day = await p.evaluate(() => ({cd: plName('cd', plToday('cd')), strip: document.querySelectorAll('.jcstrip .jcc').length, dots: document.querySelectorAll('.jcstrip .jcd').length, lab: document.querySelector('.jcfoot').innerText}));
  assert.equal(day.cd, '6 × 1 km'); assert.equal(day.strip, 7); assert.equal(await p.evaluate(() => document.querySelectorAll('.jcstrip .jcd.miss').length), 0, 'rien de manqué avant le jour où le programme a été appliqué'); assert.ok(day.dots >= 2, 'pastilles de jeudi et samedi'); assert.match(day.lab, /Marathon test/);
  await p.screenshot({path: '/tmp/pg-jour.png'});
  await p.click('[data-act="jc-month"]'); await p.waitForSelector('#jcmsheet .jcc'); await p.screenshot({path: '/tmp/pg-mois.png'});
  await p.click('#jcmsheet [data-act="jc-m"][data-o="1"]'); assert.match(await p.locator('#jcmbox').innerText(), /janvier 2027/);
  await p.evaluate(() => closeAll()); await p.click('.jcstrip [data-act="jc-day"][data-d="2026-12-26"]'); await p.waitForSelector('#jcdsheet');
  assert.match(await p.locator('#jcdsheet').innerText(), /Sortie longue/); await p.evaluate(() => closeAll());
  /* Semaine 4 : lundi 11 janv. = Push A allégée */
  await p.clock.setSystemTime(new Date('2027-01-11T10:00:00-05:00'));
  const lite = await p.evaluate(() => { RC = {}; const w = weekPlan()[0]; return {n: w.r && w.r.name, lite: w.lite, adj: pgLite({routineId: 'ra'})}; });
  assert.deepEqual(lite, {n: 'Push A', lite: 1, adj: true});

  /* 2. Programme dangereux : bloqué */
  await p.clock.setSystemTime(new Date('2026-12-24T10:00:00-05:00'));
  await p.evaluate(t => { S.body = [{id: 'b2', d: '2026-12-20', w: 300, m: {}}]; setRoot('coach'); coachS.msgs = [{r: 'u', t: 'je veux perdre 100 lb en un mois'}, {r: 'a', t: t}]; render(); }, BAD);
  assert.match(await p.locator('.cbr').last().innerText(), /Pas sécuritaire/);
  await p.click('[data-act="pg-view"]'); await p.waitForSelector('#pgsheet');
  const bad = await p.evaluate(() => ({apply: !!document.querySelector('#pgsheet [data-act="pg-apply"]'), ask: !!document.querySelector('#pgsheet [data-act="pg-ask"]'), n: document.querySelectorAll('#pgsheet .pg-danger').length, txt: document.querySelector('#pgsheet .pgchk').innerText}));
  assert.equal(bad.apply, false, 'Appliquer bloqué'); assert.ok(bad.ask); assert.ok(bad.n >= 2); assert.match(bad.txt, /1 200 kcal/); assert.match(bad.txt, /1 %/);
  await p.screenshot({path: '/tmp/pg-danger.png'}); await p.evaluate(() => closeAll());

  /* 3. Suivi du lundi : au-dessus de la ligne → proposition, rien sans confirmation */
  await p.evaluate(t => { S.body = [{id: 'b3', d: '2026-12-20', w: 160, m: {}}]; setRoot('coach'); coachS.msgs = [{r: 'a', t: t}]; render(); }, CUT);
  await p.click('[data-act="pg-view"]'); await p.waitForSelector('#pgsheet .pgchart'); await p.click('[data-act="pg-apply"]');
  assert.equal(await p.evaluate(() => S.cplans.filter(c => c.pg).length), 0, 'l’ancien programme a rendu ses plans cardio');
  await p.clock.setSystemTime(new Date('2027-01-18T09:00:00-05:00'));
  await p.evaluate(() => { S.body.push({id: 'b4', d: '2027-01-17', w: 160, m: {}}); RC = {}; setRoot('train'); stack[0] = {v: 'day'}; render(); });
  await p.waitForSelector('[data-act="pg-adj"]');
  assert.equal(await p.evaluate(() => S.settings.fdGoal.kcal), 2100, 'rien ne change avant la confirmation');
  await p.click('[data-act="pg-adj"]');
  assert.deepEqual(await p.evaluate(() => [S.settings.fdGoal.kcal, S.coachProg.nu[0].kcal, !!document.querySelector('[data-act="pg-adj"]')]), [1950, 1950, false]);

  /* 4. Arrêter */
  await p.evaluate(() => { pgOpen(pgLiveP()); }); await p.waitForSelector('#pgsheet [data-act="pg-stop"]'); p.once('dialog', d => d.accept()); await p.click('#pgsheet [data-act="pg-stop"]');
  assert.equal(await p.evaluate(() => progOn()), null);

  assert.deepEqual(errors, []); await browser.close(); console.log('Programmes du coach et calendrier : OK');
})().catch(e => { console.error(e); process.exit(1); });
