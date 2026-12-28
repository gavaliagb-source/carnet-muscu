const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {APP_VERSION} = require('../runelift-config');

/* Pas du jour dans le journal alimentaire (fdSteps, fdStepsRead, food.js), lus dans Health Connect par l'appli Android (Apple Santé sur iPhone).
   Rapport du propriétaire (27 déc. 2026, 18 h 11) : 2 661 pas dans Runelift, 3 607 dans Samsung Health.
   Deux défauts du site, que ce test aurait vus :
   1. la lecture s'arrêtait à « maintenant ». Health Connect donne à chaque enregistrement la part de sa durée qui tombe dans la période demandée :
      une appli qui écrit les pas du jour d'un seul bloc de minuit à minuit (Samsung Health le fait) n'en rendait que les trois quarts à 18 h.
      La journée entière est maintenant demandée, jusqu'au minuit suivant (un jour de 25 heures perdait aussi sa dernière heure) ;
   2. le journal resté ouvert gardait les pas de son dernier dessin : au retour dans l'appli ils sont relus tout de suite.
   3. (même soir) une fois Samsung Health relié à Health Connect, 7 928 pas au lieu de 4 790 : Health Connect additionnait presque les pas du téléphone et le bloc de Samsung Health.
      Le journal garde maintenant la plus grande source (« src », module Android ver 8).
   Même cause ailleurs : la distance d'une séance sur tapis « corrigée » avec les pas de Health Connect (hcStepsFill) recevait la part d'un bloc, pas les pas de la séance.
   Health Connect est imité avec sa règle de partage par la durée ; l'heure est fixée à 18 h 11, heure de Montréal.
   Usage : node tests/pas-journal-browser.js http://localhost:8770/ */
const BASE = process.argv[2] || 'http://localhost:8770/';
const TZ = 'America/Toronto', ICI = '2026-12-27T18:11:00-05:00';

async function open(browser, {w = 360, h = 760, lang = 'fr', plat = 'android', heure = ICI} = {}) {
  const ctx = await browser.newContext({viewport: {width: w, height: h}, hasTouch: true, isMobile: true, locale: 'fr-CA', timezoneId: TZ, reducedMotion: 'reduce', serviceWorkers: 'block'});
  const page = await ctx.newPage(); page.setDefaultTimeout(7000);
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.route(/^https:\/\//, r => r.abort());
  await page.clock.setFixedTime(new Date(heure));
  await page.addInitScript(([v, lang, plat]) => {
    /* Health Connect imité : des enregistrements {s, e, n} ; une lecture rend, pour chacun, n × (durée commune avec la période) / (sa durée) */
    const hc = window.__hc = {recs: [], calls: [], refuseAvenir: false, panne: false, prio: [], v8: false, vide: false};
    const ok = async () => ({ok: true});
    const H = {status: async () => ({available: true, ver: 7, reason: 'ok', granted: ['workout', 'calories', 'weight', 'steps'], apple: plat === 'ios'}), request: async () => ({granted: ['steps']}), saveWorkout: ok, saveNutrition: ok,
      readWeight: async () => ({items: []}), readHeartRate: async () => ({items: []}), readRecovery: async () => ({sleep: [], rhr: [], hrv: []}), readExercise: async () => ({items: []}), openSettings: ok,
      readSteps: o => { const a = +new Date(o.start), b = +new Date(o.end); hc.calls.push([o.start, o.end]);
        if (hc.panne) return Promise.reject(new Error('no_permission'));
        if (!(a < b)) return Promise.reject(new Error('end time needs be after start time'));
        if (hc.refuseAvenir && b > Date.now() + 60000) return Promise.reject(new Error('fin dans l’avenir refusée'));
        /* Comme le vrai : pour chaque tranche de temps, UN seul enregistrement compte (la source la plus haute dans hc.prio, puis le dernier écrit), pour la part de sa durée
           qui tombe dans la tranche. Avec hc.v8 (module Android ver 8), la réponse donne aussi le total de chaque source prise seule. */
        const T = x => +new Date(x), rang = r => { const k = hc.prio.indexOf(r.o || ''); return k < 0 ? 99 : k; };
        const total = recs => { const R = recs.filter(r => Math.min(b, T(r.e)) > Math.max(a, T(r.s)));
          const pts = [...new Set([a, b, ...R.flatMap(r => [T(r.s), T(r.e)])].filter(t => t >= a && t <= b))].sort((x, y) => x - y); let n = 0;
          for (let i = 0; i + 1 < pts.length; i++) { const C = R.filter(r => T(r.s) <= pts[i] && T(r.e) >= pts[i + 1]); if (!C.length) continue;
            const g = C.reduce((m, r) => rang(r) < rang(m) || (rang(r) === rang(m) && hc.recs.indexOf(r) > hc.recs.indexOf(m)) ? r : m); n += g.n * (pts[i + 1] - pts[i]) / (T(g.e) - T(g.s)); }
          return Math.round(n); };
        const rep = {steps: total(hc.recs)};
        if (hc.v8) rep.src = hc.vide ? [] : [...new Set(hc.recs.map(r => r.o || ''))].map(o => ({p: o, n: total(hc.recs.filter(r => (r.o || '') === o))})).filter(x => x.n > 0);
        return Promise.resolve(rep); }};
    const L = {shareFile: ok, shareText: ok, print: ok, saveImage: ok, live: ok, pending: async () => ({items: []}), launch: async () => ({}), widget: ok, bg: ok, remind: ok, remindTest: ok, bgNow: ok, status: async () => ({notif: true})};
    const P = {RLHealth: H, RLLive: L, RLGps: {start: ok, stop: ok, pull: async () => ({pts: [], n: 0, on: false}), status: async () => ({on: false, perm: true, ver: 1})}, SocialLogin: {initialize: ok, login: async () => { throw new Error('test'); }, logout: ok}};
    Object.values(P).forEach(x => { x.addListener = async () => ({remove: async () => {}}); });
    window.Capacitor = {isNativePlatform: () => true, getPlatform: () => plat, Plugins: P};
    try { localStorage.setItem('rl-fdx', 'vu'); } catch (e) {}
    if (!localStorage.getItem('carnet-muscu-v1')) localStorage.setItem('carnet-muscu-v1', JSON.stringify({
      settings: {onboarded: true, game: false, lang, unit: 'kg', theme: 'oled', seenVer: v, newsDay: '2099-01-01', obAsk: true, tour: {main: 1, wo: 1, food: 1}, hc: true, fdOpt: {share: 0}}}));
  }, [APP_VERSION, lang, plat]);
  await page.goto(BASE);
  await page.waitForFunction(() => window.rlBoot && typeof fdSteps === 'function' && typeof fdStepsRead === 'function');
  await page.evaluate(async () => { try { obClose(); } catch (e) {} closeAll(); S.settings.hc = true; await hcStatus(); S.food = {mine: [], meals: [], rec: [], log: {}};
    S.settings.fdGoal = {on: 1, mode: 'g', kcal: 2770, p: 180, c: 300, f: 70}; /* objectif entré à la main : la rangée Mangées / Objectif / Pas s'affiche */ });
  return {ctx, page, errors};
}
/* minuit du jour (heure de Montréal) et minuit suivant, en temps universel */
const JOUR = {'2026-12-27': ['2026-12-27T05:00:00.000Z', '2026-12-28T05:00:00.000Z'], '2026-12-26': ['2026-12-26T05:00:00.000Z', '2026-12-27T05:00:00.000Z']};
const bloc = (d, n) => ({s: JOUR[d][0], e: new Date(+new Date(JOUR[d][1]) - 1).toISOString(), n}); /* les pas du jour d'un seul bloc, de 0 h 00 à 23 h 59 */
const poser = (page, recs) => page.evaluate(recs => { window.__hc.recs = recs; window.__hc.calls.length = 0; Object.keys(fdStepC).forEach(k => delete fdStepC[k]); }, recs);
const ouvrir = (page, d) => page.evaluate(d => { closeAll(); setRoot('train'); go('food', d ? {d} : {}); }, d);
/* ce que la rangée du journal affiche sous « Pas » (null : pas de case) */
const affiche = (page, lab = 'Pas') => page.evaluate(lab => { const x = [...document.querySelectorAll('.fjst > *')].find(e => e.querySelector('span') && e.querySelector('span').textContent === lab); return x ? x.querySelector('b').textContent.replace(/\s/g, '') : null; }, lab);
const attendre = (page, v, lab) => page.waitForFunction(([v, lab]) => { const x = [...document.querySelectorAll('.fjst > *')].find(e => e.querySelector('span') && e.querySelector('span').textContent === lab); return (x ? x.querySelector('b').textContent.replace(/\s/g, '') : null) === v; }, [v, lab || 'Pas']);
const appels = page => page.evaluate(() => window.__hc.calls.map(c => c.join(' → ')));
const calme = async page => { await page.evaluate(() => new Promise(r => setTimeout(r, 60))); };
const retour = (page, etat = 'visible') => page.evaluate(etat => { Object.defineProperty(document, 'visibilityState', {configurable: true, get: () => etat}); document.dispatchEvent(new Event('visibilitychange')); }, etat);

async function main() {
  const browser = await chromium.launch({headless: true});
  try {
    const {ctx, page, errors} = await open(browser);
    assert.equal(await page.evaluate(() => [isNative(), hcOn(), hcSteps(), fdToday(), new Date().getHours()].join()), 'true,true,true,2026-12-27,18');

    /* 1. Le cas du propriétaire : 3 607 pas écrits d'un seul bloc pour la journée, il est 18 h 11. Le journal montre 3 607, pas les trois quarts (2 733). */
    await poser(page, [bloc('2026-12-27', 3607)]); await ouvrir(page); await attendre(page, '3607');
    assert.deepEqual(await appels(page), [JOUR['2026-12-27'].join(' → ')], 'une seule lecture, de minuit au minuit suivant');
    assert.equal(await page.evaluate(() => window.__hc.recs.reduce((t, r) => t + Math.round(r.n * (Date.now() - new Date(r.s)) / (new Date(r.e) - new Date(r.s))), 0)), 2733, 'le faux Health Connect partage bien par la durée : arrêtée à maintenant, la lecture rendrait 2 733');
    /* 2. Des pas écrits par petits bouts (montre, téléphone) : même total qu'avant, rien en trop */
    await poser(page, [['T13:00', 'T13:30', 300], ['T19:00', 'T19:30', 1816], ['T22:30', 'T23:00', 90]].map(([s, e, n]) => ({s: '2026-12-27' + s + ':00.000Z', e: '2026-12-27' + e + ':00.000Z', n})));
    await ouvrir(page); await attendre(page, '2206');
    /* 3. Hier : la journée entière aussi */
    await poser(page, [bloc('2026-12-26', 8000), bloc('2026-12-27', 3607)]); await ouvrir(page, '2026-12-26'); await attendre(page, '8000');
    assert.ok((await appels(page)).includes(JOUR['2026-12-26'].join(' → ')));
    /* 4. Jours de 25 et de 23 heures (changement d'heure) : du minuit au minuit suivant, pas 24 heures tout rond */
    assert.deepEqual(await page.evaluate(async () => { window.__hc.calls.length = 0; await fdStepsRead('2026-11-01'); await fdStepsRead('2026-03-08'); return window.__hc.calls.map(c => c.join(' → ')); }),
      ['2026-11-01T04:00:00.000Z → 2026-11-02T05:00:00.000Z', '2026-03-08T05:00:00.000Z → 2026-03-09T04:00:00.000Z']);
    /* 5. Un jour à venir : pas de case « Pas », rien de lu */
    await poser(page, [bloc('2026-12-27', 3607)]); await ouvrir(page, '2026-12-28'); await calme(page);
    assert.equal(await affiche(page), null); assert.deepEqual((await appels(page)).filter(c => c.startsWith('2026-12-28')), []); assert.equal(await page.evaluate(() => fdSteps('2026-12-28')), null);
    /* 6. Un téléphone qui refuserait une fin dans l'avenir : on retombe sur « jusqu'à maintenant » (l'ancien nombre), jamais sur rien */
    await poser(page, [bloc('2026-12-27', 3607)]); await page.evaluate(() => { window.__hc.refuseAvenir = true; }); await ouvrir(page); await attendre(page, '2733');
    assert.deepEqual(await appels(page), [JOUR['2026-12-27'].join(' → '), '2026-12-27T05:00:00.000Z → 2026-12-27T23:11:00.000Z']);
    await page.evaluate(() => { window.__hc.refuseAvenir = false; });

    /* 7. Les pas montent pendant que l'appli est en arrière-plan : au retour, le journal les relit tout de suite, sans qu'on touche à rien */
    await poser(page, [bloc('2026-12-27', 3607)]); await ouvrir(page); await attendre(page, '3607');
    await page.evaluate(() => { window.__hc.recs[0].n = 3700; render(); }); await calme(page);
    assert.equal(await affiche(page), '3607', 'moins de 2 minutes : pas de nouvelle lecture en redessinant'); assert.equal((await appels(page)).length, 1);
    await retour(page, 'hidden'); await calme(page); assert.equal((await appels(page)).length, 1, 'en quittant l’appli : rien');
    await retour(page); await attendre(page, '3700'); assert.equal((await appels(page)).length, 2);
    /* … mais seulement si le journal est à l'écran */
    await page.evaluate(() => { window.__hc.recs[0].n = 3800; go('day', {}); }); await retour(page); await calme(page); assert.equal((await appels(page)).length, 2, 'un autre écran : aucune lecture');
    await page.evaluate(() => back());
    /* 8. Aujourd'hui, relu au plus toutes les 2 minutes ; un autre jour, toutes les 10 */
    await poser(page, [bloc('2026-12-27', 3607), bloc('2026-12-26', 8000)]); await ouvrir(page); await attendre(page, '3607');
    await page.evaluate(() => { window.__hc.recs[0].n = 3650; });
    await page.clock.setFixedTime(new Date('2026-12-27T18:12:30-05:00')); await page.evaluate(() => render()); await calme(page); assert.equal(await affiche(page), '3607');
    await page.clock.setFixedTime(new Date('2026-12-27T18:13:10-05:00')); await page.evaluate(() => render()); await attendre(page, '3650');
    await ouvrir(page, '2026-12-26'); await attendre(page, '8000'); const n0 = (await appels(page)).length;
    await page.evaluate(() => { window.__hc.recs[1].n = 8100; });
    await page.clock.setFixedTime(new Date('2026-12-27T18:22:00-05:00')); await page.evaluate(() => render()); await calme(page); assert.equal(await affiche(page), '8000'); assert.equal((await appels(page)).length, n0);
    await page.clock.setFixedTime(new Date('2026-12-27T18:24:00-05:00')); await page.evaluate(() => render()); await attendre(page, '8100');
    await page.evaluate(() => back());
    /* 9. Health Connect en panne : le dernier nombre reste, aucune erreur */
    await page.clock.setFixedTime(new Date('2026-12-27T18:40:00-05:00')); await page.evaluate(() => { window.__hc.panne = true; closeAll(); setRoot('train'); go('food', {}); }); await calme(page);
    assert.equal(await affiche(page), '3650'); await page.evaluate(() => { window.__hc.panne = false; });
    /* 10. Le score du jour (« Bouger ») reçoit le même nombre */
    await poser(page, [bloc('2026-12-27', 3607)]); await ouvrir(page); await attendre(page, '3607'); assert.equal(await page.evaluate(() => fdSteps(fdToday())), 3607);

    /* ---- Pas d'une séance sur tapis relus après coup (hcStepsFill, src/js/infra/bugs.js) ---- */
    const seance = (h0, pas) => page.evaluate(([h0, pas]) => { Object.keys(stTried).forEach(k => delete stTried[k]);
      S.history = [{id: 'tapis', date: new Date('2026-12-27T' + h0 + ':00-05:00').toISOString(), duration: 30, routineName: 'Cardio', exercises: [{name: 'Tapis roulant', sets: [{w: '', r: 30, done: true, ka: 1, k: 'walk', steps: pas}]}]}]; }, [h0, pas]);
    const etat = () => page.evaluate(() => { const x = S.history[0].exercises[0].sets[0]; return [x.steps, x.km == null ? null : x.km]; });
    /* 12. La montre a décroché pendant une marche de 30 minutes (0 pas). Les pas du jour sont écrits d'un seul bloc : la part du bloc qui tombe dans la demi-heure
           (8 000 × 30 / 1 440 = 167) n'est pas les pas de la séance. Avant, la séance recevait 167 pas et 0,12 km. Maintenant rien n'est corrigé. */
    await poser(page, [bloc('2026-12-27', 8000)]); await seance('14:00', 0);
    assert.equal(await page.evaluate(() => hcStepsFill()), 0); assert.deepEqual(await etat(), [0, null]);
    assert.deepEqual(await appels(page), ['2026-12-27T19:00:00.000Z → 2026-12-27T19:30:00.000Z', '2026-12-27T07:00:00.000Z → 2026-12-27T07:30:00.000Z'], 'la séance, puis la même durée 12 heures plus tôt');
    /* une séance du matin se compare à une heure à venir (20 h), qu'un bloc couvre aussi */
    await poser(page, [bloc('2026-12-27', 8000)]); await seance('08:00', 0); assert.equal(await page.evaluate(() => hcStepsFill()), 0); assert.deepEqual(await etat(), [0, null]);
    assert.equal((await appels(page))[1], '2026-12-28T01:00:00.000Z → 2026-12-28T01:30:00.000Z');
    /* 13. Des pas écrits par petits bouts pendant la séance (une montre qui écrit à la minute) : la distance est toujours corrigée */
    await poser(page, [0, 10, 20].map(m => ({s: `2026-12-27T19:${String(m).padStart(2, '0')}:00.000Z`, e: `2026-12-27T19:${m + 10}:00.000Z`, n: 800}))); await seance('14:00', 0);
    assert.equal(await page.evaluate(() => hcStepsFill()), 1); assert.deepEqual(await etat(), [2400, await page.evaluate(() => Math.round(2400 * strideW() / 1000 * 100) / 100)]);
    /* 14. La montre avait compté plus que la part du bloc : rien ne change, et pas de lecture de comparaison */
    await poser(page, [bloc('2026-12-27', 8000)]); await seance('14:00', 1900); assert.equal(await page.evaluate(() => hcStepsFill()), 0); assert.deepEqual(await etat(), [1900, null]); assert.equal((await appels(page)).length, 1);
    /* 15. La lecture de comparaison échoue : dans le doute, aucune correction */
    await poser(page, [0, 10, 20].map(m => ({s: `2026-12-27T19:${String(m).padStart(2, '0')}:00.000Z`, e: `2026-12-27T19:${m + 10}:00.000Z`, n: 800}))); await seance('14:00', 0);
    await page.evaluate(() => { const H = Capacitor.Plugins.RLHealth, lire = window.__lire = H.readSteps; let n = 0; H.readSteps = o => ++n === 2 ? Promise.reject(new Error('panne')) : lire(o); });
    assert.equal(await page.evaluate(() => hcStepsFill()), 0); assert.deepEqual(await etat(), [0, null]);
    await page.evaluate(() => { Capacitor.Plugins.RLHealth.readSteps = window.__lire; S.history = []; });

    /* ---- Une seule source de pas à la fois (fdStepsBest) : le cas du propriétaire après avoir relié Samsung Health à Health Connect ---- */
    /* 16. Le téléphone compte 3 290 pas par petits bouts (46 minutes en tout) et Samsung Health écrit 4 790 pas d'un seul bloc pour la journée. Le téléphone passe avant
           dans la priorité : Health Connect additionne presque les deux (7 927 ; lui en voyait 7 928). Avec le module Android ver 8, le journal garde la plus grande source : 4 790. */
    const TEL = 'tel', SH = 'com.sec.android.app.shealth';
    const bouts = [...Array(46)].map((_, i) => ({o: TEL, s: new Date(Date.parse('2026-12-27T13:00:00.000Z') + i * 600000).toISOString(), e: new Date(Date.parse('2026-12-27T13:01:00.000Z') + i * 600000).toISOString(), n: i < 24 ? 72 : 71}));
    assert.equal(bouts.reduce((t, r) => t + r.n, 0), 3290);
    const double = [...bouts, {...bloc('2026-12-27', 4790), o: SH}];
    const regler = (prio, v8, vide = false) => page.evaluate(([prio, v8, vide]) => { Object.assign(window.__hc, {prio, v8, vide}); }, [prio, v8, vide]);
    await page.clock.setFixedTime(new Date('2026-12-27T19:55:00-05:00'));
    await regler([TEL, SH], false); await poser(page, double); await ouvrir(page); await attendre(page, '7927'); /* vieille appli Android : le total de Health Connect, compté en double */
    await regler([TEL, SH], true); await poser(page, double); await ouvrir(page); await attendre(page, '4790');
    /* 17. Samsung Health en premier dans la priorité : Health Connect donne déjà 4 790, le journal aussi, vieille appli ou pas */
    await regler([SH, TEL], false); await poser(page, double); await ouvrir(page); await attendre(page, '4790');
    await regler([SH, TEL], true); await poser(page, double); await ouvrir(page); await attendre(page, '4790');
    /* 18. Deux sources qui comptent les mêmes minutes par petits bouts, la plus petite en premier : Health Connect ne garde que la première (3 290) ; le journal montre celle de la montre (5 060) */
    const montre = bouts.map(r => ({...r, o: 'montre', n: 110}));
    await regler([TEL, 'montre'], false); await poser(page, [...bouts, ...montre]); await ouvrir(page); await attendre(page, '3290');
    await regler([TEL, 'montre'], true); await poser(page, [...bouts, ...montre]); await ouvrir(page); await attendre(page, '5060');
    /* 19. Liste « src » vide (iPhone : Apple Santé retire déjà les doublons) : le total reçu est gardé tel quel */
    await regler([SH, TEL], true, true); await poser(page, double); await ouvrir(page); await attendre(page, '4790');
    assert.deepEqual(await page.evaluate(() => [fdStepsBest({steps: 12, src: []}), fdStepsBest({steps: 12}), fdStepsBest({steps: 12, src: [{p: 'a', n: 0}]}), fdStepsBest({steps: 9000, src: [{p: 'a', n: 4000.4}, {p: 'b', n: 3000}]}), fdStepsBest(null)]), [12, 12, 12, 4000, 0]);
    await regler([], false);
    assert.deepEqual(errors, []); await ctx.close();

    /* 11. Coquille iPhone (Apple Santé) : même lecture ; anglais, 320 px : la case s'appelle « Steps » et la rangée tient dans l'écran */
    const ip = await open(browser, {plat: 'ios', lang: 'en', w: 320, h: 640});
    await ip.page.evaluate(() => { S.settings.lang = 'en'; applyLang(); });
    await poser(ip.page, [bloc('2026-12-27', 12345)]); await ouvrir(ip.page); await attendre(ip.page, '12.3k', 'Steps');
    assert.deepEqual(await appels(ip.page), [JOUR['2026-12-27'].join(' → ')]);
    assert.equal(await ip.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('.fjst > *')].every(e => e.getBoundingClientRect().right <= innerWidth)), true);
    assert.deepEqual(ip.errors, []); await ip.ctx.close();
    console.log('Pas du journal : journée entière demandée à Health Connect (un bloc de minuit à minuit n’est plus coupé à « maintenant »), jours de 23 et 25 heures, jour à venir sans pas, repli si la fin dans l’avenir est refusée, relecture au retour dans l’appli, délais de 2 et 10 minutes, panne sans erreur, coquille iPhone et anglais. Tapis : un bloc d’une journée ne « corrige » plus la distance, des pas à la minute oui. Une seule source à la fois : plus de pas comptés deux fois quand le téléphone et Samsung Health écrivent chacun les leurs.');
  } finally { await browser.close(); }
}
main().catch(e => { console.error(e); process.exit(1); });
