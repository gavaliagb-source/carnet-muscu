/* Score du jour, note des repas, familier du journal, récompenses, Passe de saison et progrès nutrition (score-repas.js, food-score.js).
   Usage : node tests/score-jour-browser.js http://localhost:8770/ (SHOT=dossier pour les images) */
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const BASE = process.argv[2] || 'http://localhost:8770/', SHOT = process.env.SHOT;
(async () => {
  const b = await chromium.launch();
  try {
    for (const [w, lang] of [[411, 'fr'], [320, 'en']]) {
      const c = await b.newContext({viewport: {width: w, height: 860}, locale: lang === 'fr' ? 'fr-CA' : 'en-CA', serviceWorkers: 'block', reducedMotion: 'reduce'}), p = await c.newPage(), err = []; p.setDefaultTimeout(7000);
      p.on('pageerror', e => err.push(String(e))); p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text())) err.push(m.text()); });
      await p.route(/^https:/, r => r.abort());
      await p.addInitScript(l => { if (!localStorage.getItem('carnet-muscu-v1')) localStorage.setItem('carnet-muscu-v1', JSON.stringify({history: [], routines: [], settings: {onboarded: true, name: 'A', unit: 'kg', lang: l}})); }, lang);
      await p.goto(BASE); await p.waitForFunction(() => window.rlBoot && typeof fdScore === 'function'); await p.waitForTimeout(1000);
      const shot = async n => { if (SHOT) await p.screenshot({path: `${SHOT}/${w}-${n}.png`}); };
      /* Une journée : déjeuner protéiné bien coté, souper trop gros et sucré ; objectif 2000 kcal, 150 g */
      await p.evaluate(() => { closeAll(); S.gold = 0; S.xpb = []; S.settings.fdGoal = {on: 1, mode: 'g', kcal: 2000, p: 150, c: 200, f: 65};
        const it = (id, m, n, q, per, ns) => ({id, m, n, ref: id, per, q, ul: 'g', ug: 1, ...(ns ? {ns} : {})});
        S.food = {mine: [], meals: [], rec: [], log: {[fdToday()]: [it('a', 0, 'Yogourt grec', 300, {k: 60, p: 10, c: 4, f: 0, su: 4}, 'a'), it('b', 0, 'Petits fruits', 150, {k: 50, p: 1, c: 12, f: 0, su: 8, fi: 3}, 'a'),
          it('c', 2, 'Gâteau', 400, {k: 400, p: 4, c: 55, f: 18, su: 40}, 'e')]}};
        setRoot('train'); go('food', {}); });
      await p.waitForSelector('.fsday');
      const s = await p.evaluate(() => { const x = fdScore(fdToday()); return {tot: x.tot, parts: x.parts}; });
      assert.ok(s.tot > 0 && s.tot <= 100, JSON.stringify(s)); assert.equal(s.parts.move, 0, 'rien bougé');
      const ch = await p.locator('.fschip').allInnerTexts(); assert.equal(ch.length, 2, 'une note par repas noté');
      const [m0, m2] = await p.evaluate(() => [fdMealScore(fdToday(), 0).tot, fdMealScore(fdToday(), 2).tot]); assert.ok(m0 >= 70 && m2 <= 30, `${m0} ${m2}`);
      await shot('1-journal');
      /* Une séance fait monter Bouger, le score suit */
      await p.evaluate(() => { S.history.push({id: 'h1', date: new Date().toISOString(), routineName: 'Push', duration: 45, exercises: [{name: 'Squat (Barre)', sets: [{w: 100, r: 5, done: true}]}]}); fsC = {}; render(); });
      const s2 = await p.evaluate(() => fdScore(fdToday())); assert.ok(s2.parts.move >= 25 && s2.tot > s.tot, JSON.stringify(s2.parts));
      /* Fiche du score et fiche d'un repas */
      await p.click('.fsday'); await p.waitForSelector('#fsday'); assert.match(await p.innerText('#fsday'), lang === 'fr' ? /Pourquoi[\s\S]*Tes repas/i : /Why[\s\S]*Your meals/i); await shot('2-score');
      await p.locator('#fsday [data-act="fs-meal"]').last().click(); await p.waitForSelector('#fsmeal'); assert.match(await p.innerText('#fsmeal'), lang === 'fr' ? /sucres/i : /sugar/i); await p.evaluate(() => closeAll());
      /* Récompenses : repas (une fois par repas), pesée, palier de poids */
      const g0 = await p.evaluate(() => { fdSync(fdToday()); return goldN(); }); assert.equal(g0, 6, 'deux repas notés = 6 Or');
      assert.equal(await p.evaluate(() => { fdSync(fdToday()); return goldN(); }), 6, 'jamais payé deux fois');
      const kg = await p.evaluate(() => { S.settings.wGoal = {v: 80, from: 90, u: 'kg'}; S.body = [{id: 'b1', d: fdShift(fdToday(), -20), w: 90, m: {}}, {id: 'b2', d: fdShift(fdToday(), -10), w: 88, m: {}}, {id: 'b3', d: fdToday(), w: 87, m: {}}];
        const st = fdKgSteps(); fdPayWeigh(); const g1 = goldN(); fdPayWeigh(); return {n: st.n, g1, g2: goldN()}; });
      assert.equal(kg.g1, 6 + 5 + 40 * kg.n, JSON.stringify(kg)); assert.equal(kg.g2, kg.g1); assert.ok(kg.n >= 1);
      /* Journée d'hier à 80 ou plus : XP une seule fois ; Passe de saison : points « Bien manger » */
      const xp = await p.evaluate(() => { const y = fdShift(fdToday(), -1); FD().log[y] = [{id: 'y1', m: 1, n: 'Poulet riz', ref: 'y1', per: {k: 100, p: 9, c: 9, f: 2, fi: 1}, q: 2000, ul: 'g', ug: 1, ns: 'a'}];
        S.history.push({id: 'h0', date: new Date(y + 'T10:00:00').toISOString(), routineName: 'Legs', duration: 50, exercises: [{name: 'Squat (Barre)', sets: [{w: 100, r: 5, done: true}]}]}); fsC = {};
        const sc = fdScore(y).tot, n0 = (S.xpb || []).filter(x => x.k === 'fdsc').length; fdPayScore(); fdPayScore(); return {sc, n: (S.xpb || []).filter(x => x.k === 'fdsc').length - n0}; });
      assert.ok(xp.sc >= 80, 'score hier ' + xp.sc); assert.equal(xp.n, 1);
      assert.ok(await p.evaluate(() => fdGoodDays(fdShift(fdToday(), -5), fdShift(fdToday(), 1))) >= 1);
      /* Option coupée : plus de score ni de notes */
      await p.evaluate(() => { S.settings.fdOpt = {day: 0}; render(); }); assert.equal(await p.locator('.fsday, .fschip').count(), 0);
      await p.evaluate(() => { S.settings.fdOpt = {}; render(); });
      /* Progrès nutrition */
      await p.click('[data-act="fs-prog"]'); await p.waitForSelector('#fsprog'); const pg = await p.innerText('#fsprog');
      assert.match(pg, lang === 'fr' ? /Chemin de poids[\s\S]*Régularité[\s\S]*Variété[\s\S]*les plus notés/ : /Weight path[\s\S]*Consistency[\s\S]*variety[\s\S]*most-logged/i);
      assert.equal(await p.locator('#fsprog .fspath i').count(), 10); await shot('3-progres'); await p.evaluate(() => closeAll());
      /* Le familier sur la barre de calories (quand un familier est éclos) */
      const fam = await p.evaluate(() => { try { S.comp = {act: 'k', own: {}}; const sp = Object.keys(COMP).find(k => COMP[k].ok); S.comp = {rz: 1, act: sp, own: {[sp]: {h: 30}}}; render(); return !!document.querySelector('.fsfam img'); } catch (e) { return 'err ' + e.message; } });
      assert.equal(fam, true); await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(600); await shot('4-familier');
      assert.deepEqual(err, []); await c.close(); console.log('OK', w, lang);
    }
    console.log('Score du jour, notes des repas, récompenses, Passe et progrès : OK');
  } finally { await b.close(); }
})().catch(e => { console.error(e); process.exit(1); });
