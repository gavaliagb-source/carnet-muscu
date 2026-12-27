/* Préparer une journée (demande du propriétaire, 27 déc. 2026) : les aliments prévus se choisissent comme les autres, par un appui long ou par le menu,
   puis se déplacent, se copient ou se retirent ; « Annuler » remet le plan d'avant. Aussi : la tuile « Créer un aliment » (avant : « À la main »).
   Avant ce jour-là, une ligne prévue ne réagissait pas à l'appui long, le menu d'un jour à venir n'offrait pas « Choisir des aliments », et le prévu
   disparaissait de l'écran pendant qu'on choisissait.
   Usage : node tests/journee-preparee-browser.js http://localhost:8770/ (SHOT=dossier pour les images) */
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const BASE = process.argv[2] || 'http://localhost:8770/', SHOT = process.env.SHOT;
(async () => {
  const b = await chromium.launch();
  try {
    for (const [w, lang] of [[411, 'fr'], [320, 'en']]) {
      const c = await b.newContext({viewport: {width: w, height: 860}, hasTouch: true, isMobile: true, locale: lang === 'fr' ? 'fr-CA' : 'en-CA', serviceWorkers: 'block', reducedMotion: 'reduce'}), p = await c.newPage(), err = []; p.setDefaultTimeout(7000); p.on('pageerror', e => err.push(e.message));
      await p.route(/^https:/, r => r.abort()); await p.addInitScript(l => { if (!localStorage.getItem('carnet-muscu-v1')) localStorage.setItem('carnet-muscu-v1', JSON.stringify({history: [], routines: [], settings: {onboarded: true, name: 'A', unit: 'lb', lang: l}})); }, lang);
      await p.goto(BASE); await p.waitForFunction(() => window.rlBoot && typeof fdPlanSet === 'function'); await p.waitForTimeout(1000);
      const shot = async n => { if (SHOT) await p.screenshot({path: `${SHOT}/${w}-${n}.png`}); }, over = () => p.evaluate(() => [...document.querySelectorAll('.sheet .sbd, #app')].some(e => e.scrollWidth > e.clientWidth + 1));
      const ali = (id, n, m, q) => ({id, m, n, ref: 'x' + id, per: {k: 100, p: 8, c: 4, f: 6}, q, ul: 'g', ug: 1});
      /* demain : trois aliments prévus ; aujourd'hui : un noté et un prévu ; hier : rien */
      const J = await p.evaluate(() => { const t = fdToday(); return {hier: fdShift(t, -1), auj: t, dem: fdShift(t, 1), apres: fdShift(t, 2)}; });
      const pose = () => p.evaluate(([J, P, L, Q]) => { closeAll(); fdUndo = null; S.food = {mine: [], meals: [], rec: [], log: {[J.auj]: L}, plan: {[J.dem]: P, [J.auj]: Q}}; setRoot('train'); go('food', {d: J.dem}); }, [J, [ali('p0', 'Gruau', 0, 60), ali('p1', 'Banane', 0, 120), ali('p2', 'Poulet', 1, 150)], [ali('a0', 'Oeufs', 0, 100)], [ali('q0', 'Riz', 2, 200)]]);
      const plan = d => p.evaluate(d => fdPlan(d).map(e => [e.n, e.m]), d), noté = d => p.evaluate(d => fdDay(d).map(e => [e.n, e.m]), d), tap = s => p.locator(s).first().click();
      const touch = (sel, type) => p.evaluate(([sel, type]) => { const el = document.querySelector(sel), r = el.getBoundingClientRect(), x = r.left + 30, y = r.top + 15, t = new Touch({identifier: 1, target: el, clientX: x, clientY: y}); el.dispatchEvent(new TouchEvent(type, {bubbles: true, cancelable: true, touches: type === 'touchend' ? [] : [t], changedTouches: [t]})); }, [sel, type]);
      await pose();

      /* 1. le menu d'un jour à venir offre « Choisir des aliments » ; les aliments prévus restent à l'écran et se cochent */
      await tap('[data-act="fd-dmenu"]'); await tap('#fddmenu [data-act="fd-sel-on"]');
      assert.equal(await p.locator('.fjrow.ch[data-act="fd-sel"]').count(), 3, 'les trois aliments prévus se cochent');
      assert.match(await p.locator('.fjrow.ch').first().innerText(), lang === 'fr' ? /Prévu · 60 g/ : /Planned · 60 g/);
      assert.equal(await p.locator('[data-act="fd-plchk"], [data-act="fd-plall"]').count(), 0, 'pendant qu\'on choisit, pas de case « mangé » ni de « Tout cocher »');
      await tap('.fjrow[data-id="p0"]'); await tap('.fjrow[data-id="p2"]');
      assert.match(await p.innerText('.fjseln'), lang === 'fr' ? /2 aliments choisis/ : /2 foods selected/); assert.match(await p.innerText('.fjseln'), /210 kcal/);
      assert.deepEqual(await p.evaluate(() => [...document.querySelectorAll('#fdact .fjsb')].map(x => [x.dataset.act, x.disabled])), [['fd-sel-mv', false], ['fd-sel-cp', false], ['fd-sel-save', false], ['fd-sel-rec', true], ['fd-sel-del', false]], 'pas de « Recette » avec un aliment seulement prévu');
      assert.equal(await over(), false); await shot('1-choisir');
      await tap('[data-act="fd-sel-all"]'); assert.equal(await p.locator('.fjchk.on').count(), 3, '« Tout » prend aussi le prévu'); await tap('[data-act="fd-sel-all"]'); assert.equal(await p.locator('.fjchk.on').count(), 0);

      /* 2. retirer deux aliments prévus, puis « Annuler » : le plan revient tel quel */
      await tap('.fjrow[data-id="p0"]'); await tap('.fjrow[data-id="p2"]'); await tap('[data-act="fd-sel-del"]'); await tap('[data-askc="1"]');
      assert.deepEqual(await plan(J.dem), [['Banane', 0]]); assert.equal(await p.locator('.fjselbar').count(), 0, 'sélection finie');
      await tap('[data-act="fd-undo"]'); assert.deepEqual(await plan(J.dem), [['Gruau', 0], ['Banane', 0], ['Poulet', 1]], '« Annuler » remet le plan');

      /* 3. appui long sur une ligne prévue : la sélection s'ouvre avec elle cochée ; un appui court ouvre toujours sa fiche */
      await touch('.fjrow[data-id="p1"]', 'touchstart'); await p.waitForTimeout(600); await touch('.fjrow[data-id="p1"]', 'touchend');
      assert.deepEqual(await p.evaluate(() => cur().sel), ['p1'], 'appui long sur un aliment prévu'); await shot('2-appui-long');
      await tap('[data-act="fd-sel-end"]'); await p.waitForTimeout(750); await tap('.fjrow[data-id="p1"]'); await p.waitForSelector('#fdpq'); assert.equal(await p.inputValue('#fdpq'), '120', 'un toucher ouvre la fiche de l\'aliment prévu'); await p.evaluate(() => closeAll());

      /* 4. déplacer : vers un autre repas du même jour ; vers aujourd'hui (reste prévu) ; vers hier (devient noté) */
      const deplace = async (id, repas, jour) => { await p.evaluate(id => { cur().sel = [id]; render(); }, id); await tap('[data-act="fd-sel-mv"]'); if (repas != null) await tap(`[data-act="fd-mv-m"][data-i="${repas}"]`); if (jour) { await p.fill('[data-fdmvd]', jour); await p.locator('[data-fdmvd]').dispatchEvent('change'); } await tap('[data-act="fd-mv-go"]'); await p.waitForTimeout(150); };
      await deplace('p0', 3); assert.deepEqual(await plan(J.dem), [['Gruau', 3], ['Banane', 0], ['Poulet', 1]], 'même jour : le repas change, toujours prévu');
      await tap('[data-act="fd-undo"]'); assert.deepEqual(await plan(J.dem), [['Gruau', 0], ['Banane', 0], ['Poulet', 1]], '« Annuler » remet le repas d\'avant');
      await deplace('p0', null, J.auj); assert.deepEqual(await plan(J.dem), [['Banane', 0], ['Poulet', 1]]); assert.deepEqual(await plan(J.auj), [['Riz', 2], ['Gruau', 0]], 'vers aujourd\'hui : toujours prévu'); assert.deepEqual(await noté(J.auj), [['Oeufs', 0]], 'pas compté comme mangé');
      await deplace('p1', null, J.hier); assert.deepEqual(await plan(J.dem), [['Poulet', 1]]); assert.deepEqual(await noté(J.hier), [['Banane', 0]], 'vers hier : noté (on ne prévoit pas le passé)'); assert.deepEqual(await plan(J.hier), []);

      /* 5. copier un aliment prévu : vers aujourd'hui il reste prévu, vers après-demain aussi */
      await pose(); await p.evaluate(() => { cur().sel = ['p2']; render(); }); await tap('[data-act="fd-sel-cp"]'); await p.waitForSelector('#fdcpb');
      await p.fill('[data-fdcd]', J.apres); await p.locator('[data-fdcd]').dispatchEvent('change'); await tap('[data-act="fd-cp-go"]'); await p.waitForTimeout(150);
      assert.deepEqual(await plan(J.auj), [['Riz', 2], ['Poulet', 1]], 'copié vers aujourd\'hui : prévu'); assert.deepEqual(await noté(J.auj), [['Oeufs', 0]]); assert.deepEqual(await plan(J.apres), [['Poulet', 1]]); assert.equal((await plan(J.dem)).length, 3, 'l\'original reste');

      /* 6. aujourd'hui : le noté et le prévu se choisissent ensemble ; retirer puis annuler remet les deux */
      await pose(); await p.evaluate(d => { go('food', {d}); }, J.auj); await tap('[data-act="fd-dmenu"]'); await tap('#fddmenu [data-act="fd-sel-on"]');
      assert.deepEqual(await p.evaluate(() => [...document.querySelectorAll('.fjrow.ch')].map(x => x.dataset.id)), ['a0', 'q0']); await tap('[data-act="fd-sel-all"]');
      assert.deepEqual(await p.evaluate(() => [...document.querySelectorAll('#fdact .fjsb')].map(x => x.disabled)), [false, false, false, true, false]); await shot('3-melange');
      await tap('[data-act="fd-sel-del"]'); await tap('[data-askc="1"]'); assert.deepEqual([await noté(J.auj), await plan(J.auj)], [[], []]);
      await tap('[data-act="fd-undo"]'); assert.deepEqual([await noté(J.auj), await plan(J.auj)], [[['Oeufs', 0]], [['Riz', 2]]]);
      /* un aliment noté seul : « Recette » reste offert */
      await p.evaluate(() => { cur().sel = ['a0']; render(); }); assert.equal(await p.locator('#fdact [data-act="fd-sel-rec"]').isDisabled(), false); await tap('[data-act="fd-sel-end"]');

      /* 7. l'écran d'un repas : le prévu s'y coche aussi */
      await p.evaluate(d => { go('foodm', {d, m: 2}); cur().sel = []; render(); }, J.auj); assert.deepEqual(await p.evaluate(() => [...document.querySelectorAll('.fjrow.ch')].map(x => x.dataset.id)), ['q0']); await p.evaluate(() => { delete cur().sel; back(); });

      /* 8. plan de repas éteint dans les options : retirer un aliment noté puis annuler n'efface pas le plan gardé de côté */
      await p.evaluate(d => { S.settings.fdOpt = Object.assign({}, S.settings.fdOpt, {plan: false}); go('food', {d}); cur().sel = ['a0']; render(); }, J.auj); await tap('[data-act="fd-sel-del"]'); await tap('[data-askc="1"]'); await tap('[data-act="fd-undo"]');
      assert.deepEqual(await p.evaluate(J => [fdDay(J.auj).length, ((FD().plan || {})[J.auj] || []).length, ((FD().plan || {})[J.dem] || []).length], J), [1, 1, 3]);
      await p.evaluate(() => { S.settings.fdOpt = Object.assign({}, S.settings.fdOpt, {plan: true}); });

      /* 9. la tuile s'appelle « Créer un aliment » et tient dans sa case */
      await p.evaluate(() => { closeAll(); fdAdd(fdToday(), 0); }); await p.waitForSelector('.fjways');
      assert.deepEqual(await p.evaluate(() => [...document.querySelectorAll('.fjways button')].map(x => [x.dataset.act, x.innerText.trim(), x.scrollWidth <= x.clientWidth + 1])), lang === 'fr' ? [['fd-ai', 'Photo ou texte', true], ['fd-man', 'Créer un aliment', true], ['fd-quick', 'Calories', true]] : [['fd-ai', 'Photo or text', true], ['fd-man', 'Create a food', true], ['fd-quick', 'Calories', true]]);
      assert.equal(await over(), false); await shot('4-tuiles'); await p.evaluate(() => closeAll());
      assert.deepEqual(err, []); await c.close(); console.log('OK', w, lang);
    }
  } finally { await b.close(); }
})().catch(e => { console.error(e); process.exit(1); });
