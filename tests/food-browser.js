const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {APP_VERSION} = require('../runelift-config');

/* 12.111.0 : journal alimentaire. Écran du jour (anneau, repas autour, macros, eau), ajout rapide, menus,
   sélection multiple (déplacer, copier vers plusieurs jours, enregistrer comme repas, retirer + annuler),
   repas enregistrés dans la recherche, jour planifié (pas dans S.body), calendrier, toutes les journées.
   Usage : node tests/food-browser.js http://localhost:8770/ */
const BASE = process.argv[2] || 'http://localhost:8770/';

async function open(browser, w, h, lang) {
  const ctx = await browser.newContext({viewport: {width: w, height: h}, hasTouch: true, isMobile: true, locale: 'fr-CA', reducedMotion: 'reduce', serviceWorkers: 'block'});
  const page = await ctx.newPage(); page.setDefaultTimeout(7000);
  const errors = []; page.on('pageerror', e => { errors.push(e.message); if (process.env.DBG) console.log('PAGEERR', e.stack); });
  await page.route(/^https:\/\//, route => route.abort());
  /* Gemini imité : liste de modèles, puis la réponse rangée dans gem.reply (gem.calls garde les demandes) */
  const gem = {reply: '', calls: [], status: 200, queue: []};
  await page.route(/generativelanguage\.googleapis\.com/, route => { const u = route.request().url();
    if (/\/models\?/.test(u)) return route.fulfill({json: {models: [{name: 'models/gemini-3.5-flash', supportedGenerationMethods: ['generateContent']}, {name: 'models/gemini-3.1-flash-lite', supportedGenerationMethods: ['generateContent']}, {name: 'models/gemini-embed', supportedGenerationMethods: ['embedContent']}]}});
    gem.calls.push({u, body: JSON.parse(route.request().postData() || '{}'), key: route.request().headers()['x-goog-api-key']});
    if (gem.hang && gem.hang.test(u)) return; /* 12.268.0 : modèle qui ne répond jamais */
    if (gem.status !== 200) return route.fulfill({status: gem.status, json: {error: {}}});
    /* 12.135 : gem.queue = réponses à donner d'abord (appels d'outils) ; en flux (alt=sse) le texte arrive en deux morceaux */
    const parts = gem.queue.length ? gem.queue.shift() : [{text: gem.reply}];
    if (!/alt=sse/.test(u)) return route.fulfill({json: {candidates: [{content: {role: 'model', parts}, ...(gem.ground ? {groundingMetadata: {groundingChunks: [{web: {uri: 'https://x', title: 'mcdonalds.com'}}], webSearchQueries: ['q']}} : {})}]}});
    const ch = []; parts.forEach(p => { if (typeof p.text === 'string' && p.text.length > 4) { const h = Math.floor(p.text.length / 2); ch.push([{text: p.text.slice(0, h)}], [{text: p.text.slice(h)}]); } else ch.push([p]); });
    return route.fulfill({status: 200, headers: {'content-type': 'text/event-stream'}, body: ch.map(c => 'data: ' + JSON.stringify({candidates: [{content: {role: 'model', parts: c}}]}) + '\r\n\r\n').join('')}); });
  /* IA partagée : comptée comme épuisée pour la journée, pour garder les parcours « clé perso » jusqu'à la section 24 */
  await page.addInitScript(() => { if (!sessionStorage.getItem('sh0')) { sessionStorage.setItem('sh0', '1'); const d = new Date(), p = n => String(n).padStart(2, '0'); localStorage.setItem('rl-gemsh', JSON.stringify({d: d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()), n: 15})); } });
  await page.addInitScript(([v, lang]) => localStorage.setItem('carnet-muscu-v1', JSON.stringify({
    settings: {onboarded: true, aiOk: 1, game: false, lang, unit: 'lb', theme: 'oled', seenVer: v, newsDay: '2026-12-08', obAsk: true, tour: {main: 1, wo: 1}, me: {h: 178, age: 30, sex: 'm'}},
    body: [{id: 'b', d: '2026-12-01', w: 180, m: {}}]})), [APP_VERSION, lang]);
  await page.goto(BASE);
  await page.waitForFunction(() => typeof vFood === 'function'); await page.evaluate(() => { S.settings.aiOk = 1; }); /* IA 18+ déjà confirmée */
  await page.evaluate(() => { obClose(); closeAll();
    const d = dkey(new Date()), y = fdShift(d, -1), e = (id, m, n, k) => ({id, m, n, ref: 'x' + id, per: {k, p: 10, c: 20, f: 5, fi: 3}, q: 1, ul: '100 g', ug: 100});
    S.food = {log: {[d]: [e('a', 0, 'Gruau', 300), e('b', 1, 'Riz', 200)], [y]: [e('c', 2, 'Poulet', 250)]}, mine: [], meals: []}; fdSync(d, true);
    go('food', {d}); });
  return {ctx, page, errors, gem};
}
const tap = (page, sel) => page.locator(sel).first().click();

async function main() {
  const browser = await chromium.launch({headless: true});
  try {
    for (const [w, h, lang] of [[360, 760, 'fr'], [390, 844, 'en']]) {
      const {ctx, page, errors, gem} = await open(browser, w, h, lang);
      /* 1. Écran du jour : anneau, 4 repas autour, 3 macros, fibres */
      assert.equal(await page.locator('.fjdash .fjring').count(), 1);
      assert.equal(await page.locator('.fjmeal .fjti').count() >= 6, true, 'icônes des repas et des aliments');
      assert.equal(await page.locator('.fjmacs .fjmb').count(), 3);
      assert.match((await page.locator('.fjmid b').textContent()) + (await page.locator('.fjdash').textContent()), /500/);
      assert.match(await page.locator('.fjmic').textContent(), /6/);
      const over = await page.evaluate(() => { const r = document.querySelector('.fjdash').getBoundingClientRect(); return r.right <= innerWidth + 1 && document.documentElement.scrollWidth <= innerWidth + 1; });
      assert.ok(over, `${w} px : rien ne dépasse`);
      /* 2. Eau */
      await tap(page, '[data-act="fd-w"][data-v="1"]'); await tap(page, '[data-act="fd-w"][data-v="1"]');
      assert.equal(await page.evaluate(() => fdWml(fdToday())), 500);
      /* 3. Ajout rapide depuis le menu du souper */
      await tap(page, '[data-act="fd-mmenu"][data-m="2"]'); await tap(page, '#fdmmenu [data-act="fd-quick"]');
      await page.fill('#fdqk', '450'); await page.fill('#fdqp', '30'); await tap(page, '[data-act="fd-q-ok"]');
      assert.deepEqual(await page.evaluate(() => fdDay(fdToday()).filter(e => e.ref === 'q').map(e => [e.m, Math.round(fdTot(e).k), e.per.p])), [[2, 450, 30]]);
      assert.equal(await page.evaluate(() => S.body.find(b => b.d === fdToday()).n.kcal), 950);
      /* 4. Sélection : déplacer, copier vers demain + après-demain */
      await tap(page, '[data-act="fd-dmenu"]'); await tap(page, '#fddmenu [data-act="fd-sel-on"]');
      assert.equal(await page.locator('.fjselbar').count(), 1);
      await page.locator('.fjrow[data-id="a"]').click(); await page.locator('.fjrow[data-id="b"]').click();
      assert.equal(await page.locator('.fjchk.on').count(), 2);
      await tap(page, '[data-act="fd-sel-mv"]'); await tap(page, '[data-act="fd-mv-go"]'); assert.equal(await page.locator('#fdmv').count(), 1, 'même repas et même jour : rien à déplacer');
      await tap(page, '[data-act="fd-mv-m"][data-i="3"]'); await tap(page, '[data-act="fd-mv-go"]');
      assert.deepEqual(await page.evaluate(() => fdDay(fdToday()).filter(e => ['a', 'b'].includes(e.id)).map(e => e.m)), [3, 3]);
      assert.equal(await page.locator('.fjselbar').count(), 0, 'sélection finie après déplacement');
      /* 12.130 : appui long = sélection avec l'aliment coché ; glisser sur un autre repas = déplacé (avec Annuler) */
      const touch = (sel, type, dx = 0, dy = 0, to) => page.evaluate(([sel, type, dx, dy, to]) => { const el = document.querySelector(sel), r = (to ? document.querySelector(to) : el).getBoundingClientRect(), x = r.left + 30 + dx, y = r.top + 15 + dy;
        const t = new Touch({identifier: 1, target: el || document.body, clientX: x, clientY: y}); (type === 'touchend' ? document.elementFromPoint(x, y) || document.body : el).dispatchEvent(new TouchEvent(type, {bubbles: true, cancelable: true, touches: type === 'touchend' ? [] : [t], changedTouches: [t]})); }, [sel, type, dx, dy, to]);
      await touch('.fjrow[data-id="a"]', 'touchstart'); await page.waitForTimeout(600);
      assert.deepEqual(await page.evaluate(() => cur().sel), ['a'], 'appui long : sélection ouverte, aliment coché');
      await page.locator('.fjrow[data-id="b"]').click(); assert.equal(await page.locator('.fjchk.on').count(), 2);
      await touch('.fjrow[data-id="b"]', 'touchend');
      await page.evaluate(() => { delete cur().sel; render(); document.querySelector('.fjmeal[data-m="1"]').scrollIntoView({block: 'center'}); });
      await touch('.fjrow[data-id="a"]', 'touchstart'); await page.waitForTimeout(600);
      await touch('.fjrow[data-id="a"]', 'touchmove', 0, 10, '.fjmeal[data-m="1"]'); await touch('.fjrow[data-id="a"]', 'touchmove', 5, 15, '.fjmeal[data-m="1"]');
      await page.evaluate(() => { const r = document.querySelector('.fjmeal[data-m="1"]').getBoundingClientRect(), x = r.left + 35, y = r.top + 30, t = new Touch({identifier: 1, target: document.body, clientX: x, clientY: y}); document.body.dispatchEvent(new TouchEvent('touchend', {bubbles: true, cancelable: true, touches: [], changedTouches: [t]})); });
      assert.deepEqual(await page.evaluate(() => [fdDay(fdToday()).find(e => e.id === 'a').m, !!cur().sel, !!document.querySelector('.fjghost')]), [1, false, false], 'glissé sur le dîner');
      await tap(page, '[data-act="fd-undo"]'); assert.equal(await page.evaluate(() => fdDay(fdToday()).find(e => e.id === 'a').m), 3, 'Annuler remet');
      /* écran d'un repas : appui long aussi, Tout = ce repas seulement, déplacer vers un autre jour */
      await page.evaluate(() => { go('foodm', {d: fdToday(), m: 3}); });
      await touch('.fjrow[data-id="b"]', 'touchstart'); await page.waitForTimeout(600); await touch('.fjrow[data-id="b"]', 'touchend');
      assert.equal(await page.locator('.fjselbar').count(), 1); await tap(page, '[data-act="fd-sel-all"]');
      assert.deepEqual((await page.evaluate(() => cur().sel)).sort(), ['a', 'b']);
      const tom = await page.evaluate(() => fdShift(fdToday(), 1)); await tap(page, '[data-act="fd-sel-mv"]'); await tap(page, `[data-act="fd-mv-d"][data-d="${tom}"]`); await tap(page, '[data-act="fd-mv-go"]');
      assert.deepEqual(await page.evaluate(t => [fdDay(fdToday()).filter(e => ['a', 'b'].includes(e.id)).length, fdPlan(t).filter(e => ['a', 'b'].includes(e.id)).map(e => e.m)], tom), [0, [3, 3]], 'déplacé vers demain = prévu (12.198.0)');
      await page.evaluate(() => fdUndoGo()); assert.deepEqual(await page.evaluate(t => [fdDay(fdToday()).filter(e => ['a', 'b'].includes(e.id)).length, fdPlan(t).filter(e => ['a', 'b'].includes(e.id)).length], tom), [2, 0], 'Annuler, les deux jours');
      await page.evaluate(() => { closeAll(); stack.length = 1; setRoot('food'); render(); });
      await tap(page, '[data-act="fd-mmenu"][data-m="3"]'); await tap(page, '#fdmmenu [data-act="fd-cp-meal"]');
      const t1 = await page.evaluate(() => fdShift(fdToday(), 1)), t2 = await page.evaluate(() => fdShift(fdToday(), 2));
      assert.equal(await page.locator(`[data-act="fd-cp-d"][data-d="${await page.evaluate(() => fdToday())}"].on`).count(), 1, 'Aujourd’hui coché d’avance (12.266.0)'); assert.match(await page.textContent('#fdcpgo'), /1 jour/);
      await tap(page, `[data-act="fd-cp-d"][data-d="${await page.evaluate(() => fdToday())}"]`);
      await tap(page, `[data-act="fd-cp-d"][data-d="${t1}"]`); await tap(page, `[data-act="fd-cp-d"][data-d="${t2}"]`);
      await tap(page, '[data-act="fd-cp-m"][data-i="0"]'); await tap(page, '[data-act="fd-cp-go"]');
      assert.deepEqual(await page.evaluate(([a, b]) => [fdPlan(a).map(e => e.m), fdPlan(b).length, fdDay(a).length], [t1, t2]), [[0, 0], 2, 0], 'copié vers un jour à venir = prévu (12.193.0)');
      await page.evaluate(b => fdPlanSet(b, []), t2);
      assert.equal(await page.evaluate(a => S.body.some(b => b.d === a), t1), false, 'jour planifié : rien dans S.body');
      /* 5. Enregistrer le déjeuner d'hier... ici : la journée comme repas, puis l'ajouter depuis la recherche */
      await tap(page, '[data-act="fd-dmenu"]'); await tap(page, '#fddmenu [data-act="fd-sv-day"]');
      await page.fill('#fdmname', 'Ma journée type'); await tap(page, '[data-act="fd-meal-save"]');
      assert.equal(await page.evaluate(() => S.food.meals[0].it.length), 3);
      await page.evaluate(d => { stack[stack.length - 1].d = d; render(); }, t2);
      await tap(page, '[data-act="fd-add"][data-m="1"]');
      await tap(page, '[data-act="fd-tab"][data-t="m"]');
      assert.equal(await page.locator('#fdlist [data-act="fd-meal"]').count(), 1);
      await tap(page, '#fdlist [data-act="fd-meal"]');
      await tap(page, '[data-act="fd-meal-add"]');
      assert.equal(await page.evaluate(d => fdPlan(d).length, t2), 3, 'repas enregistré ajouté à un jour à venir = prévu');
      const t3 = await page.evaluate(() => fdShift(fdToday(), -3)); /* la sélection se teste sur un jour passé : un jour à venir n'a que des prévus */
      await page.evaluate(([d, p]) => { FD().log[p] = fdPlan(d).map(e => ({...e})); fdPlanSet(d, []); fdSync(p); save(); stack[stack.length - 1].d = p; render(); }, [t2, t3]);
      assert.equal(await page.evaluate(d => fdDay(d).length, t3), 3);
      /* 6. Retirer avec la sélection, puis Annuler */
      await tap(page, '[data-act="fd-dmenu"]'); await tap(page, '#fddmenu [data-act="fd-sel-on"]');
      await tap(page, '[data-act="fd-sel-all"]'); await tap(page, '[data-act="fd-sel-del"]'); await tap(page, '[data-askc="1"]');
      await page.waitForFunction(d => !fdDay(d).length, t3);
      await tap(page, '[data-act="fd-undo"]');
      assert.equal(await page.evaluate(d => fdDay(d).length, t3), 3);
      /* 7. Calendrier : choisir hier */
      const y = await page.evaluate(() => fdShift(fdToday(), -1));
      await page.locator('input[data-fdd]').evaluate((el, v) => { el.value = v; el.dispatchEvent(new Event('change', {bubbles: true})); }, y);
      assert.equal(await page.evaluate(() => stack[stack.length - 1].d), y);
      assert.match(await page.locator('.fjdl span').textContent(), /Hier|Yesterday/);
      /* 8. Toutes mes journées : planifiés + passés */
      await page.evaluate(() => go('foodh'));
      assert.ok(await page.locator('.fjmon').count() >= 2);
      assert.equal(await page.locator('[data-act="fd-open"]').count(), 4);
      /* 9. 12.112 : écran d'un repas, Revenir à aujourd'hui, boutons du bas */
      await page.evaluate(() => { closeAll(); stack.length = 1; go('food', {d: fdShift(fdToday(), -1)}); });
      /* 12.151 : notre calendrier (Aujourd'hui dedans, point sous les jours notés, un jour touché = choisi) */
      await page.evaluate(() => { FD().log[fdShift(fdToday(), -3)] = [{id: 'dpt', n: 'Riz', m: 1, q: 1, ug: 100, per: {k: 130, p: 3, c: 28, f: 0}}]; render(); });
      await page.evaluate(() => document.querySelector('label.fjdl input').click()); await page.waitForSelector('#dpk .dpkd');
      assert.ok(await page.locator('#dpk .dpkd i').count() >= 1, 'point sous un jour noté');
      await page.evaluate(() => document.querySelector('#dpk .dpkf [data-dp="day"]').click());
      assert.equal(await page.locator('#dpk').count(), 0, 'calendrier fermé');
      assert.equal(await page.evaluate(() => stack[stack.length - 1].d === fdToday()), true, 'Aujourd’hui dans le calendrier');
      await page.evaluate(() => document.querySelector('label.fjdl input').click()); await page.evaluate(() => document.querySelector(`#dpk [data-v="${fdShift(fdToday(), -3)}"]`).click());
      assert.equal(await page.evaluate(() => stack[stack.length - 1].d === fdShift(fdToday(), -3)), true, 'jour choisi');
      await page.evaluate(() => { delete FD().log[fdShift(fdToday(), -3)]; stack[stack.length - 1].d = fdToday(); render(); });
      /* 12.151 : la barre Annuler part seule après 5 s, ou glissée */
      await page.evaluate(() => { fdUndo = {d: fdToday(), old: fdDay(fdToday()).slice()}; render(); });
      assert.equal(await page.locator('.fjundo').count(), 1);
      await page.waitForFunction(() => !document.querySelector('.fjundo') && !fdUndo, null, {timeout: 7000});
      await page.evaluate(() => { fdUndo = {d: fdToday(), old: fdDay(fdToday()).slice()}; render(); });
      { const bx = await page.locator('.fjundo span').boundingBox(); await page.mouse.move(bx.x + 10, bx.y + 5); await page.mouse.down(); await page.mouse.move(bx.x + 80, bx.y + 5, {steps: 4}); await page.mouse.move(bx.x + 160, bx.y + 5, {steps: 4}); await page.mouse.up(); }
      await page.waitForFunction(() => !document.querySelector('.fjundo') && !fdUndo, null, {timeout: 2000});
      assert.equal(await page.locator('.fjfab .fjfb').count(), 2, 'boutons + et scan en bas');
      await tap(page, '[data-act="fd-dmenu"]');
      assert.equal(await page.locator('#fdfab').isVisible(), false, 'boutons cachés sous un menu');
      await page.evaluate(() => closeAll());
      assert.equal(await page.locator('#fdfab').isVisible(), true, 'boutons revenus après le menu');
      assert.equal(await page.locator('.fjpie svg path, .fjpie svg circle').count() >= 1, true, 'tarte des macros');
      await tap(page, '[data-act="fd-mopen"][data-m="2"]');
      assert.equal(await page.evaluate(() => cur().v), 'foodm');
      assert.match(await page.locator('#app').textContent(), /Total/);
      assert.equal(await page.locator('.fjtabs .chip.on').count(), 1);
      await tap(page, '[data-act="fd-mtab"][data-m="3"]');
      assert.equal(await page.evaluate(() => cur().m), 3);
      await tap(page, '[data-act="fd-open"]');
      assert.equal(await page.evaluate(() => cur().v), 'food');
      /* 10. Favori, dernière portion, habitudes, plusieurs d'un coup */
      await page.evaluate(() => { const g = FD_GEN.find(x => x[0] === 'banane'), f = fdGen(g); fdRemember(f, 0, {q: 2, ul: f.srv[0].l, ug: f.srv[0].g}); fdRemember(f, 0, {q: 2, ul: f.srv[0].l, ug: f.srv[0].g}); const p = fdGen(FD_GEN.find(x => x[0] === 'pomme')); fdRemember(p, 1); save(); });
      await tap(page, '.fjfab .fjfb:not(.s)');
      await page.evaluate(() => { fdCtx.m = 0; fdDraw(); });
      assert.match(await page.locator('#fdlist .fjsec').first().textContent(), /Souvent|Often/);
      assert.match(await page.locator('#fdlist .fjrow').first().textContent(), /2 (bananes moyennes|medium bananas)/, 'dernière portion gardée');
      await page.locator('#fdlist [data-act="fd-bk"]').nth(0).click(); await page.locator('#fdlist [data-act="fd-bk"]').nth(1).click();
      assert.equal(await page.locator('#fdbkbar:not([hidden]) [data-act="fd-bk-go"]').count(), 1);
      const before = await page.evaluate(() => fdDay(fdToday()).length);
      await tap(page, '[data-act="fd-bk-go"]');
      assert.equal(await page.evaluate(() => fdDay(fdToday()).length), before + 2);
      await page.evaluate(() => { const f = fdMine('g:banane'); fdCtx = {d: fdToday(), m: 0}; fdPortion(f); });
      await tap(page, '[data-act="fd-fav"]');
      assert.equal(await page.evaluate(() => !!fdMine('g:banane').fav), true);
      await page.evaluate(() => { closeAll(); fdAdd(fdToday(), 0); fdTab = 'f'; fdDraw(); });
      assert.equal(await page.locator('#fdlist .fjstar').count(), 1);
      /* 11. Recette : 2 ingrédients, 2 portions, puis au journal */
      await page.evaluate(() => { closeAll(); fdRecNew([], 'Chili'); });
      await tap(page, '[data-act="fd-rec-add"]');
      await page.evaluate(() => { fdTab = 'r'; fdDraw(); });
      await page.locator('#fdlist [data-act="fd-bk"]').nth(0).click(); await page.locator('#fdlist [data-act="fd-bk"]').nth(1).click(); await tap(page, '[data-act="fd-bk-go"]');
      assert.equal(await page.evaluate(() => fdRecs()[0].it.length), 2);
      await page.locator('[data-fdrs]').fill('2'); await page.locator('[data-fdrs]').dispatchEvent('change');
      const half = await page.evaluate(() => [Math.round(fdSum(fdRecs()[0].it).k / 2), fdRecFood(fdRecs()[0]).per.k]);
      assert.ok(Math.abs(half[0] - half[1]) <= 1, 'une portion = la moitié');
      await tap(page, '[data-act="fd-rec-use"]'); await tap(page, '[data-act="fd-ok"]');
      assert.equal(await page.evaluate(() => fdDay(fdToday()).some(e => e.ref && e.ref.startsWith('c:'))), true);
      /* 12. Type de repas à soi, objectifs à la main, eau */
      await page.evaluate(() => { closeAll(); go('foodmine', {t: 't'}); });
      await tap(page, '[data-act="fd-mt-add"]'); await page.fill('#fdaskv', 'Pré-entraînement'); await tap(page, '[data-act="fd-ask-ok"]');
      assert.equal(await page.evaluate(() => FDM().length), 5);
      await page.evaluate(() => { stack.length = 1; go('food', {d: fdToday()}); });
      assert.equal(await page.locator('.fjmeal').count(), 5);
      await tap(page, '[data-act="fd-goal"]'); await tap(page, '[data-act="fd-g-on"][data-v="1"]');
      await page.locator('[data-fdg="kcal"]').fill('2500'); await page.locator('[data-fdg="kcal"]').dispatchEvent('input');
      await tap(page, '[data-act="fd-g-mode"][data-v="%"]');
      await page.locator('[data-fdg="p"]').fill('30'); await page.locator('[data-fdg="p"]').dispatchEvent('input');
      await page.locator('[data-fdg="c"]').fill('40'); await page.locator('[data-fdg="c"]').dispatchEvent('input');
      await page.locator('[data-fdg="f"]').fill('30'); await page.locator('[data-fdg="f"]').dispatchEvent('input');
      await tap(page, '[data-act="fd-g-ok"]');
      assert.deepEqual(await page.evaluate(() => { const n = fdTarget(); return [n.kcal, n.prot, n.carb, n.fat]; }), [2500, 188, 250, 83]);
      await tap(page, '[data-act="fd-wset"]'); await tap(page, '[data-act="fd-wml"][data-v="500"]'); await page.fill('#fdwg', '3'); await tap(page, '[data-act="fd-w-ok"]');
      await tap(page, '[data-act="fd-w"][data-v="1"]');
      assert.deepEqual(await page.evaluate(() => [fdWml(fdToday()), fdWGoalMl(fdTarget())]), [1000, 3000]);
      /* 13. Note du jour, résumé de la semaine, glisser pour changer de jour */
      await page.locator('[data-fdnote]').fill('Resto'); await page.locator('[data-fdnote]').dispatchEvent('change');
      assert.equal(await page.evaluate(() => S.food.note[fdToday()]), 'Resto');
      assert.equal(await page.locator('.fjwk .fjwb').count(), 7);
      await page.evaluate(() => { const el = document.querySelector('.fjdash'), r = el.getBoundingClientRect(), mk = (type, x) => { const t = new Touch({identifier: 1, target: el, clientX: x, clientY: r.top + 20}); el.dispatchEvent(new TouchEvent(type, {touches: type === 'touchend' ? [] : [t], changedTouches: [t], bubbles: true})); }; mk('touchstart', 300); mk('touchend', 120); });
      assert.equal(await page.evaluate(() => cur().d), await page.evaluate(() => fdShift(fdToday(), 1)), 'glisser à gauche = lendemain');
      /* 14. Scan : photo d'un code-barres lue par ZXing (iPhone, navigateurs sans détecteur) */
      await page.evaluate(() => { FD().mine.push({id: 'o:5901234123457', code: '5901234123457', n: 'Barre test', per: {k: 400, p: 10, c: 60, f: 12}, srv: [{l: '1 barre', g: 40}], last: 1}); });
      await page.evaluate(async () => { closeAll(); fdCtx = {d: fdToday(), m: 3}; await fdZx();
        const L = ['0001101','0011001','0010011','0111101','0100011','0110001','0101111','0111011','0110111','0001011'], R = L.map(x => [...x].map(b => b === '1' ? '0' : '1').join('')), G = R.map(x => [...x].reverse().join(''));
        const P = ['LLLLLL','LLGLGG','LLGGLG','LLGGGL','LGLLGG','LGGLLG','LGGGLL','LGLGLG','LGLGGL','LGGLGL'], c = '5901234123457', pat = P[+c[0]];
        let bits = '101'; for (let i = 1; i < 7; i++) bits += (pat[i - 1] === 'L' ? L : G)[+c[i]]; bits += '01010'; for (let i = 7; i < 13; i++) bits += R[+c[i]]; bits += '101';
        const cv = document.createElement('canvas'), m = 4; cv.width = bits.length * m + 80; cv.height = 200; const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); g.fillStyle = '#000';
        [...bits].forEach((b, i) => { if (b === '1') g.fillRect(40 + i * m, 20, m, 160); });
        const blob = await new Promise(r => cv.toBlob(r, 'image/png')); window.BarcodeDetector = undefined; delete window.BarcodeDetector; fdScan(); await fdCodePhoto(new File([blob], 'code.png', {type: 'image/png'})); });
      await page.waitForSelector('#fdport');
      assert.match(await page.locator('#fdport').textContent(), /Barre test/);
      /* 15. Export CSV */
      await page.evaluate(() => { closeAll(); window.__csv = null; window.shareOut = async f => { window.__csv = await f.text(); return 'dl'; }; });
      await page.evaluate(() => fdCsv());
      assert.match(await page.evaluate(() => window.__csv), /Resto/);
      /* 16. 12.113 : noter avec l'IA (repas, étiquette, recette) */
      await page.evaluate(() => { closeAll(); stack.length = 1; go('food', {d: fdToday()}); });
      const n0 = await page.evaluate(() => fdDay(fdToday()).length);
      await page.evaluate(() => fdAiOpen('meal', fdToday(), 1));
      assert.equal(await page.locator('[data-act="fd-ai-on"]').count(), 1, 'sans clé : bouton Activer');
      await page.evaluate(() => { document.querySelector('#fdaialt').open = true; });
      await page.fill('#fdaitx', '2 oeufs et une rôtie');
      assert.match(await page.evaluate(() => fdAiPrompt()), /2 oeufs et une rôtie/);
      await page.fill('#fdaian', '| Nom | quantité | calories |\n|---|---|---|\n| Oeufs brouillés | 2 gros | 180 | 12 | 2 | 14 | 0 | 1 | 140 |\n- **Rôtie** | 1 tranche | 80,5 | 3 | 15 | 1 | 2 | ? | 150');
      assert.match(await page.locator('#fdaipv').textContent(), /2 /);
      await tap(page, '[data-act="fd-ai-ok"]');
      assert.deepEqual(await page.evaluate(n => fdDay(fdToday()).slice(n).map(e => [e.n, e.m, Math.round(fdTot(e).k), e.per.na, e.per.su ?? null]), n0), [['Oeufs brouillés', 1, 180, 140, 1], ['Rôtie', 1, 81, 150, null]]);
      await page.evaluate(() => { fdAiOpen('label', fdToday(), 3); document.querySelector('#fdaialt').open = true; });
      await page.fill('#fdaian', 'Biscuits avoine | 2 biscuits | 30 | 140 | 2 | 20 | 6 | 1 | 9 | 95 | 2,5');
      await tap(page, '[data-act="fd-ai-ok"]'); await page.waitForSelector('#fdport');
      assert.deepEqual(await page.evaluate(() => [Math.round(fdP.f.per.k), fdP.f.per.sat, fdP.f.srv[0].g]), [467, 8.3, 30]);
      await page.evaluate(() => { closeAll(); fdAiOpen('rec', fdToday(), 2); document.querySelector('#fdaialt').open = true; });
      await page.fill('#fdaian', 'RECETTE: Chili maison | 4\nBoeuf haché | 450 g | 1100 | 90 | 0 | 80 | 0 | 0 | 300\nHaricots rouges | 1 boîte | 400 | 25 | 70 | 2 | 20 | 2 | 600');
      await tap(page, '[data-act="fd-ai-ok"]'); await page.waitForSelector('#fdrec');
      assert.deepEqual(await page.evaluate(() => { const r = fdRecs()[0]; return [r.n, r.srv, r.it.length, fdRecFood(r).per.k]; }), ['Chili maison', 4, 2, 375]);
      /* 17. Options au choix : cycle entraînement, budget de la semaine, objectifs par repas */
      await page.evaluate(() => { closeAll(); S.settings.fdGoal = {on: 1, mode: 'g', kcal: 2000, p: 150, c: 200, f: 67}; S.settings.fdOpt = {cyc: 0, wk: 0}; save(); });
      assert.equal(await page.evaluate(() => fdGoalFor(fdToday()).kcal), 2000);
      const wk = await page.evaluate(() => { const w0 = dkey(weekStart(new Date())), d2 = fdShift(w0, 2), e = k => ({id: 'z' + uid(), m: 0, n: 'x', ref: 'q', per: {k, p: 0, c: 0, f: 0}, q: 1, ul: 'p', ug: 100}); const keep = FD().log; FD().log = {[fdShift(w0, 0)]: [e(1500)], [fdShift(w0, 1)]: [e(2100)]}; S.settings.fdOpt = {wk: 1, cyc: 0}; const g = fdGoalFor(d2); FD().log = keep; S.settings.fdOpt = {wk: 0}; return [g.kcal, g.fx.wk]; });
      assert.deepEqual(wk, [2080, 80], 'report : (500 - 100) / 5 jours restants');
      /* 12.124 : report au lendemain, les deux sens, borné à 25 %, jour vide = rien, exclusif avec le budget de la semaine */
      const nd = await page.evaluate(() => { const t = fdToday(), y = fdShift(t, -1), e = k => ({id: 'z' + uid(), m: 0, n: 'x', ref: 'q', per: {k, p: 0, c: 0, f: 0}, q: 1, ul: 'p', ug: 100}), keep = FD().log, r = [];
        S.settings.fdOpt = {nd: 1, cyc: 0};
        FD().log = {[y]: [e(1700)]}; r.push(fdGoalFor(t).kcal, fdGoalFor(t).fx.nd);
        FD().log = {[y]: [e(2300)]}; r.push(fdGoalFor(t).kcal);
        FD().log = {[y]: [e(3800)]}; r.push(fdGoalFor(t).kcal);
        FD().log = {}; r.push(fdGoalFor(t).kcal);
        const y2 = fdShift(t, -2); FD().log = {[y2]: [e(1700)], [y]: [e(2300)]}; r.push(fdGoalFor(t).kcal);
        FD().log = keep; S.settings.fdOpt = {}; return r; });
      assert.deepEqual(nd, [2300, 300, 1700, 1500, 2000, 2000], '1700 puis 2300 (objectif reporté atteint) : retour à 2000');
      await page.evaluate(() => { S.settings.fdOpt = {wk: 1}; fdOptOpen(); }); await tap(page, '[data-act="fd-opt"][data-k="nd"]');
      assert.deepEqual(await page.evaluate(() => [fdO('nd'), fdO('wk')]), [true, false], 'un seul report à la fois');
      /* 12.125.3 : Repartir à zéro, avec confirmation, la chaîne repart de ce jour, Annuler */
      const rz = await page.evaluate(() => { const t = fdToday(), y = fdShift(t, -1), e = k => ({id: 'z' + uid(), m: 0, n: 'x', ref: 'q', per: {k, p: 0, c: 0, f: 0}, q: 1, ul: 'p', ug: 100}), keep = FD().log, r = [];
        S.settings.fdOpt = {nd: 1, cyc: 0}; FD().log = {[fdShift(t, -2)]: [e(1700)], [y]: [e(1800)]}; r.push(fdGoalFor(t).kcal); FD().rz = {[y]: 1}; r.push(fdGoalFor(y).kcal, fdGoalFor(t).kcal); delete FD().rz; FD().log = keep; S.settings.fdOpt = {}; return r; });
      assert.deepEqual(rz, [2500, 2000, 2200], 'hier remis à zéro : aujourd’hui compare à 2000');
      await page.evaluate(() => { const y = fdShift(fdToday(), -1); S.settings.fdOpt = {nd: 1, cyc: 0}; FD().log[y] = [{id: 'zz1', m: 0, n: 'x', ref: 'q', per: {k: 1700, p: 0, c: 0, f: 0}, q: 1, ul: 'p', ug: 100}]; closeAll(); setRoot('food'); render(); });
      await tap(page, '[data-act="fd-rz"]'); await page.waitForSelector('[data-askc="0"]'); await tap(page, '[data-askc="0"]');
      assert.equal(await page.evaluate(() => !!(FD().rz || {})[fdToday()]), false, 'Annuler dans la confirmation : rien ne change');
      await tap(page, '[data-act="fd-rz"]'); await tap(page, '[data-askc="1"]');
      await page.waitForSelector('[data-act="fd-rz-off"]'); assert.equal(await page.evaluate(() => fdGoalFor(fdToday()).kcal), 2000);
      await tap(page, '[data-act="fd-rz-off"]'); await page.waitForSelector('[data-act="fd-rz"]');
      await page.evaluate(() => { delete FD().log[fdShift(fdToday(), -1)]; delete FD().rz; });
      await page.evaluate(() => { S.settings.fdOpt = {}; closeAll(); });
      await page.evaluate(() => fdOptOpen()); await tap(page, '[data-act="fd-opt"][data-k="mgoal"]');
      assert.equal(await page.evaluate(() => fdO('mgoal')), true);
      await tap(page, '[data-act="fd-mg"]'); await page.locator('[data-fdmg="0"]').fill('40'); await tap(page, '[data-act="fd-mg-ok"]');
      assert.equal(await page.locator('#fdmg').count(), 1, 'total différent de 100 refusé');
      await page.locator('[data-fdmg="3"]').fill('0'); await tap(page, '[data-act="fd-mg-ok"]');
      assert.equal(await page.evaluate(() => fdMealGoal(0, fdGoalFor(fdToday()))), 800);
      /* 18. Nutriments, suggestions, épicerie, jeûne, série, rappels par repas */
      await page.evaluate(() => { closeAll(); const o = offMap({code: '123456', product_name: 'Céréales', nutriscore_grade: 'c', nova_group: 4, nutriments: {'energy-kcal_100g': 380, proteins_100g: 8, carbohydrates_100g: 80, fat_100g: 3, 'saturated-fat_100g': 1.2, calcium_100g: 0.12, 'vitamin-d_100g': 0.000005, iron_100g: 0.008}}); window.__o = o; fdCtx = {d: fdToday(), m: 0}; fdPush([fdEntry(o, 50, {l: 'g', g: 1}, 0)]); save(); render(); });
      assert.deepEqual(await page.evaluate(() => [__o.per.sat, __o.per.calc, __o.per.vitd, __o.per.iron, __o.ns, __o.nova]), [1.2, 120, 5, 8, 'c', 4]);
      assert.equal(await page.locator('.fjmeal .fjns.ns-c').count(), 1, 'Nutri-Score dans la liste');
      await tap(page, '[data-act="fd-nut"]');
      assert.match(await page.locator('#fdnut').textContent(), /Calcium/);
      assert.match(await page.locator('#fdnut').textContent(), /NOVA 4/);
      await page.evaluate(() => { closeAll(); fdSugOpen(fdToday()); });
      assert.equal(await page.locator('#fdsug').count(), 1);
      await page.evaluate(() => { closeAll(); const t1 = fdShift(fdToday(), 1); FD().log[t1] = [{id: 'p1', m: 0, n: 'Lait', ref: 'x', per: {k: 50, p: 3, c: 5, f: 2}, q: 250, ul: 'ml', ug: 1}, {id: 'p2', m: 1, n: 'Lait', ref: 'x', per: {k: 50, p: 3, c: 5, f: 2}, q: 250, ul: 'ml', ug: 1}]; go('foodshop'); });
      await page.evaluate(() => document.querySelector('[data-act="fd-shop-gen"]').click());
      assert.equal(await page.evaluate(() => fdShop().find(x => x.n === 'Lait').q), '500 ml');
      await page.fill('#fdshn', 'Sacs poubelle'); await page.evaluate(() => document.querySelector('[data-act="fd-shop-add"]').click());
      await page.locator('[data-act="fd-shop-tog"]').first().click();
      assert.equal(await page.evaluate(() => fdShop().filter(x => x.done).length), 1);
      /* 12.169 : onces / livres, tendances, Health Connect (repas) */
      assert.deepEqual(await page.evaluate(() => fdUnits({per: {k: 1, p: 0, c: 0, f: 0}, srv: []}).map(u => u.l)), ['g', 'oz', 'lb']);
      assert.ok(await page.evaluate(() => fdUnits({u: 'ml', per: {k: 1, p: 0, c: 0, f: 0}, srv: []}).some(u => /oz liq|fl oz/.test(u.l))));
      assert.match(await page.evaluate(() => fdTrend(30)), /Tendances|Trends/);
      assert.deepEqual(await page.evaluate(async () => { const calls = []; window.HC = () => ({saveNutrition: o => { calls.push(o); return Promise.resolve({ok: true}); }, status: () => Promise.resolve({available: true, ver: 7, granted: ['nut']})});
        S.settings.hc = 1; S.settings.hcNut = 1; hcSt = {available: true, ver: 7, granted: ['nut']}; const d = fdToday();
        FD().log[d] = [{id: 'h1', m: 0, n: 'Gruau', ref: 'x', per: {k: 380, p: 13, c: 60, f: 7}, q: 50, ul: 'g', ug: 1}]; hcNutQ.add(d); await hcNutFlush();
        FD().log[d] = [{id: 'h2', m: 2, n: 'Poulet', ref: 'x', per: {k: 165, p: 31, c: 0, f: 3.6}, q: 200, ul: 'g', ug: 1}]; hcNutQ.add(d); await hcNutFlush();
        S.settings.hc = 0; S.settings.hcNut = 0; return [calls.length, calls[0].meals[0].mt, calls[0].meals[0].kcal, calls[1].meals[0].mt, calls[1].del[0] === d + '-0']; }), [2, 1, 190, 3, true]);
      /* 12.166 : rayons, modifier, supprimer (glisser + Annuler), additionner, menu */
      assert.match(await page.locator('#app').textContent(), /Produits laitiers et œufs|Dairy and eggs/);
      await page.evaluate(() => fdShop().forEach(x => delete x.done)); await page.evaluate(() => render());
      await page.evaluate(() => fdShEd(fdShop().find(x => x.n === 'Sacs poubelle').id)); await page.fill('#fdsheq', '1 boîte'); await page.evaluate(() => document.querySelector('[data-act="fd-shop-r"][data-k="ep"]').click()); await tap(page, '[data-act="fd-shop-ok"]');
      assert.deepEqual(await page.evaluate(() => { const x = fdShop().find(y => y.n === 'Sacs poubelle'); return [x.q, x.r]; }), ['1 boîte', 'ep']);
      { await page.evaluate(() => { const e = [...document.querySelectorAll('.fjshr')].find(x => /Sacs poubelle/.test(x.textContent)); window.scrollTo(0, e.getBoundingClientRect().top + scrollY - 300); }); const r = await page.locator('.fjshr', {hasText: 'Sacs poubelle'}).boundingBox(); await page.mouse.move(r.x + r.width - 30, r.y + r.height / 2); await page.mouse.down(); await page.mouse.move(r.x + r.width - 90, r.y + r.height / 2, {steps: 4}); await page.mouse.move(r.x + 20, r.y + r.height / 2, {steps: 4}); await page.mouse.up(); }
      await page.waitForFunction(() => !fdShop().some(x => x.n === 'Sacs poubelle')); await page.waitForSelector('.fjundo[data-sh]');
      await page.evaluate(() => document.querySelector('[data-act="fd-shop-undo"]').click()); assert.ok(await page.evaluate(() => fdShop().some(x => x.n === 'Sacs poubelle')), 'Annuler');
      await page.fill('#fdshn', 'Lait'); await page.evaluate(() => document.querySelector('[data-act="fd-shop-add"]').click()); await page.evaluate(() => { FD().shop = FD().shop.filter(x => !(x.g && x.n === 'Lait')); }); await page.evaluate(() => document.querySelector('[data-act="fd-shop-gen"]').click());
      assert.deepEqual(await page.evaluate(() => fdShop().filter(x => x.n === 'Lait').map(x => x.q)), ['500 ml'], 'additionné à ma ligne');
      assert.match(await page.evaluate(() => fdShTxt()), /Liste d’épicerie[\s\S]*Lait \(500 ml\)/);
      await page.evaluate(() => document.querySelector('[data-act="fd-shop-menu"]').click()); await tap(page, '[data-act="fd-shop-all"]'); assert.equal(await page.evaluate(() => fdShop().length), 0);
      await page.evaluate(() => document.querySelector('[data-act="fd-shop-undo"]').click()); assert.ok(await page.evaluate(() => fdShop().length > 0));
      await page.locator('[data-act="fd-shop-tog"]').first().click();
      await page.evaluate(() => { S.settings.fdOpt = {...S.settings.fdOpt, fast: 1}; stack.length = 1; go('food', {d: fdToday()}); });
      await tap(page, '[data-act="fd-fast-p"][data-v="18"]'); await tap(page, '[data-act="fd-fast-go"]');
      assert.match(await page.locator('#fdfastt').textContent(), /0 h 00 \/ 18 h/);
      await tap(page, '[data-act="fd-fast-end"]');
      assert.equal(await page.evaluate(() => FD().fast.log.length), 1);
      assert.equal(await page.evaluate(() => { const t = fdToday(); FD().log[fdShift(t, -1)] = FD().log[fdShift(t, -1)] || [{id: 's1', m: 0, n: 'a', ref: 'q', per: {k: 1, p: 0, c: 0, f: 0}, q: 1, ul: 'p', ug: 100}]; FD().log[fdShift(t, -2)] = [{id: 's2', m: 0, n: 'a', ref: 'q', per: {k: 1, p: 0, c: 0, f: 0}, q: 1, ul: 'p', ug: 100}]; return fdStreak() >= 3; }), true);
      assert.deepEqual(await page.evaluate(() => { S.settings.fdRem = {on: 0, h: 20, mh: {1: 12}}; const p = fdRemPlan(true); return [p.on, p.h, p.ms.length, p.ms[0].m, p.ms[0].h]; }), [true, 99, 1, 1, 12]);
      /* 19. 12.114 : Gemini dans l'appli (clé personnelle) : activation, repas, routine, quota, secours */
      await page.evaluate(() => { closeAll(); stack.length = 1; go('food', {d: fdToday()}); fdAiOpen('meal', fdToday(), 2); });
      await tap(page, '[data-act="fd-ai-on"]'); await page.fill('#gemk', 'AIzaTEST-cle-de-test-1234567890'); await tap(page, '[data-act="gem-save"]');
      await page.waitForSelector('[data-act="fd-ai-go"]');
      assert.deepEqual(await page.evaluate(() => { const c = gemCfg(); return [c.k, c.m[0], !('gem' in S), !JSON.stringify(S).includes('AIzaTEST')]; }), ['AIzaTEST-cle-de-test-1234567890', 'gemini-3.1-flash-lite', true, true], 'clé hors de S, Flash-Lite en premier');
      const n1 = await page.evaluate(() => fdDay(fdToday()).length);
      gem.reply = 'Saumon grillé | 150 g | 310 | 34 | 0 | 19 | 0 | 0 | 90\nRiz | 1 tasse | 205 | 4 | 45 | 0 | 1 | 0 | 2'; gem.calls.length = 0;
      await page.fill('#fdaitx', 'saumon et riz'); await tap(page, '[data-act="fd-ai-go"]');
      await page.waitForFunction(n => fdDay(fdToday()).length === n + 2, n1);
      assert.equal(gem.calls[0].key, 'AIzaTEST-cle-de-test-1234567890');
      assert.match(gem.calls[0].u, /gemini-3\.1-flash-lite:generateContent/);
      assert.match(gem.calls[0].body.contents[0].parts.slice(-1)[0].text, /saumon et riz/);
      assert.deepEqual(await page.evaluate(n => fdDay(fdToday()).slice(n).map(e => [e.n, e.m, Math.round(fdTot(e).k)]), n1), [['Saumon grillé', 2, 310], ['Riz', 2, 205]]);
      /* 12.132 : aliment estimé par l'IA marqué, et le même repas noté de nouveau ne crée pas de copie */
      assert.deepEqual(await page.evaluate(() => { const n0 = fdDay(fdToday()).length; fdAI = {k: 'meal', d: fdToday(), m: 2}; fdAiOk('Riz | 1 tasse | 210 | 4 | 46 | 0'); const L = FD().mine.filter(x => x.n === 'Riz'); return [L.length, !!L[0].est, L[0].per.k, fdDay(fdToday()).length - n0]; }), [1, true, 210, 1]);
      /* 12.132 : recette par lien : la page doit vraiment être lue, sinon on le dit au lieu d'inventer */
      await page.evaluate(() => { closeAll(); fdAiOpen('rec', fdToday(), 2); }); await page.waitForSelector('#fdaitx');
      gem.calls.length = 0; gem.reply = 'RECETTE: Lasagne | 6\nPâtes | 500 g | 1800 | 60 | 360 | 8';
      await page.fill('#fdaitx', 'https://exemple.com/lasagne'); await tap(page, '[data-act="fd-ai-go"]');
      await page.waitForFunction(() => /ouvrir ce lien|open this link/.test((document.querySelector('#fdaist') || {}).textContent || ''));
      assert.deepEqual(gem.calls.map(c => Object.keys((c.body.tools || [{}])[0])[0]).slice(0, 3), ['url_context', 'url_context', 'google_search'], 'page du lien, puis recherche');
      assert.equal(await page.evaluate(() => fdRecs().some(r => r.n === 'Lasagne')), false, 'rien d’inventé');
      assert.equal(await page.evaluate(() => document.querySelector('#fdaialt').open), true, 'chemin par l’application Gemini proposé');
      await page.evaluate(() => closeAll());
      /* 12.155 : article connu (menu de départ) : valeurs officielles sans IA, quantité lue, source verte */
      await page.evaluate(() => { closeAll(); fdAiOpen('meal', fdToday(), 2); }); await page.waitForSelector('#fdaitx');
      gem.calls.length = 0;
      await page.fill('#fdaitx', 'Grande poutine Buffalo du mc do et 2 Big Mac'); await tap(page, '[data-act="fd-ai-go"]');
      await page.waitForSelector('[data-act="fd-ai-chk"]'); assert.equal(gem.calls.length, 0, 'aucune demande à l’IA');
      assert.match(await page.locator('.fjvf.ok').textContent(), /officielles|Official/);
      assert.deepEqual(await page.evaluate(() => fdAI.chk.rows.map(r => [r.n, r.k, r.q])), [['Poutine au poulet Buffalo épicé (Grand)', 2020, 1], ['Big Mac', 570, 2]]);
      await tap(page, '[data-act="fd-ai-chk"]');
      await page.waitForFunction(() => fdDay(fdToday()).some(e => /Buffalo/.test(e.n)));
      assert.deepEqual(await page.evaluate(() => { const f = FD().mine.find(x => /Buffalo/.test(x.n)); const e = fdDay(fdToday()).find(x => x.n === 'Big Mac'); return [Math.round(f.per.k), f.site, !!f.est, f.b, e.q]; }), [2020, 'mcdonalds.com', false, "McDonald's", 2]);
      await page.evaluate(() => fdPortion(FD().mine.find(x => /Buffalo/.test(x.n)))); assert.match(await page.locator('body').textContent(), /selon mcdonalds\.com|from mcdonalds\.com/);
      await page.evaluate(() => closeAll());
      /* 12.153 / 12.154 : article inconnu : recherche web, une ligne par article, vérification ; la source n'est gardée que si une page a été lue */
      await page.evaluate(() => { fdAiOpen('meal', fdToday(), 2); }); await page.waitForSelector('#fdaitx');
      gem.calls.length = 0; gem.ground = 1; gem.reply = 'McFlurry Oreo (Régulier) | 1 portion | 570 | 12 | 87 | 19\nSOURCE: https://www.mcdonalds.com/ca/fr-ca/product/mcflurry.html';
      await page.fill('#fdaitx', 'un mcflurry oreo régulier du mcdo'); await tap(page, '[data-act="fd-ai-go"]');
      await page.waitForSelector('[data-act="fd-ai-chk"]'); assert.match(await page.locator('.fjvf.ok').textContent(), /mcdonalds\.com/, '12.154 : écran de vérification avec la source');
      assert.match(gem.calls[0].body.contents[0].parts.slice(-1)[0].text, /jamais découpé en ingrédients|never split into ingredients/, '12.154 : un article = une ligne');
      assert.equal(Object.keys((gem.calls[0].body.tools || [{}])[0])[0], 'google_search', 'recherche web d’abord');
      await tap(page, '[data-act="fd-ai-chk"]'); await page.waitForFunction(() => FD().mine.some(x => /McFlurry/.test(x.n)));
      assert.deepEqual(await page.evaluate(() => { const f = FD().mine.find(x => /McFlurry/.test(x.n)); return [f.site, !!f.est]; }), ['mcdonalds.com', false]);
      await page.evaluate(() => closeAll());
      /* 12.155 : capture de la fiche officielle lue par le coach */
      await page.evaluate(() => { fdAiOpen('meal', fdToday(), 2); fdAI.txt = 'poutine classique mcdo'; });
      gem.ground = 0; gem.reply = 'Poutine (Classique) | 1 portion | 870 | 25 | 95 | 43\nSOURCE: mcdonalds.com';
      await page.evaluate(() => fdAiCap('data:image/jpeg;base64,AAAA')); await page.waitForSelector('[data-act="fd-ai-chk"]');
      assert.deepEqual(await page.evaluate(() => fdAI.chk.rows.map(r => [r.n, r.k, r.site, r.ch])), [['Poutine (Classique)', 870, 'mcdonalds.com (capture)', 'mcd']]);
      await page.evaluate(() => closeAll());
      /* 12.156 : capture avec plusieurs articles : quantité 1 par ligne ; carte REPAS du Coach : article connu = valeurs officielles */
      await page.evaluate(() => { fdAiOpen('meal', fdToday(), 2); fdAI.txt = '2 big mac et une frite'; });
      gem.reply = 'Big Mac | 1 | 570 | 24 | 46 | 32\nFrites (Moyen) | 1 | 350 | 4 | 44 | 17\nSOURCE: mcdonalds.com';
      await page.evaluate(() => fdAiCap('data:image/jpeg;base64,AAAA')); await page.waitForSelector('[data-act="fd-ai-chk"]');
      assert.deepEqual(await page.evaluate(() => fdAI.chk.rows.map(r => r.q)), [1, 1]);
      await page.evaluate(() => { closeAll(); fdAI = {k: 'meal', d: fdToday(), m: 2, txt: '', img: ''}; fdAiOk("Poutine au poulet Buffalo épicé (Grand) (McDonald's) | 1 | 1500 | 40 | 150 | 70 | | | | E"); });
      assert.deepEqual(await page.evaluate(() => { const e = fdDay(fdToday()).slice(-1)[0], f = FD().mine.find(x => x.id === e.ref); return [Math.round(f.per.k), f.site, !!f.est]; }), [2020, 'mcdonalds.com', false], 'carte du Coach corrigée par le menu officiel');
      /* 12.155 : la recherche d'aliments montre les restos */
      await page.evaluate(() => { fdAdd(fdToday(), 2); fdQ = 'big mac'; fdDraw(); });
      assert.match(await page.evaluate(() => document.querySelector('#fdlist') ? document.querySelector('#fdlist').textContent : ''), /Restaurants[\s\S]*Big Mac/);
      await page.evaluate(() => closeAll());
      await page.evaluate(() => { fdAiOpen('meal', fdToday(), 2); }); await page.waitForSelector('#fdaitx');
      gem.calls.length = 0; gem.ground = 0; gem.reply = 'Café glacé | 1 moyen | 180 | 3 | 30 | 6\nSOURCE: aucune';
      await page.fill('#fdaitx', 'café glacé moyen de chez Tim Hortons'); await tap(page, '[data-act="fd-ai-go"]');
      await page.waitForSelector('.fjvf.est [data-act="fd-ai-lnk"]'); await tap(page, '[data-act="fd-ai-chk"]');
      await page.waitForFunction(() => FD().mine.some(x => /Café glacé/.test(x.n)));
      assert.deepEqual(await page.evaluate(() => { const f = FD().mine.find(x => /Café glacé/.test(x.n)); return [f.site || '', !!f.est]; }), ['', true], 'sans source : estimation');
      /* 12.154 : chiffres corrigés à la main dans la vérification : ni source ni estimation */
      await page.evaluate(() => { closeAll(); fdAiOpen('meal', fdToday(), 2); }); await page.waitForSelector('#fdaitx');
      gem.ground = 1; gem.reply = 'Big Mac | 1 | 540 | 25 | 45 | 28\nSOURCE: mcdonalds.com';
      await page.fill('#fdaitx', 'un Big Mac du McDo'); await tap(page, '[data-act="fd-ai-go"]'); await page.waitForSelector('[data-act="fd-ai-chk"]');
      await page.fill('.fjchkr [data-f="k"]', '590'); await tap(page, '[data-act="fd-ai-chk"]');
      await page.waitForFunction(() => FD().mine.some(x => x.n === 'Big Mac'));
      assert.deepEqual(await page.evaluate(() => { const f = FD().mine.find(x => x.n === 'Big Mac'); return [Math.round(f.per.k), f.site || '', !!f.est]; }), [590, '', false]); gem.ground = 0;
      await page.evaluate(() => closeAll());
      /* 20. 12.115 : Coach IA (question en clair, discussion, routines en carte, suite proposée, secours) */
      gem.reply = 'Voici un programme simple sur 3 jours.\n\nDOSSIER: Test\nROUTINE: Haut du corps\n- Développé couché | 3 x 8-10 | 135 lb\n\nVeux-tu que j’ajoute du cardio ?'; gem.calls.length = 0;
      await page.evaluate(() => { closeAll(); localStorage.removeItem('rl-coach'); coachS = coachNew(); });
      await tap(page, 'nav [data-tab="coach"]');
      assert.equal(await page.evaluate(() => stack.length === 1 && stack[0].v), 'coach', 'onglet Coach en bas');
      assert.equal(await page.locator('[data-act="coach-topic"]').count(), 9, 'questions proposées en clair');
      await tap(page, '[data-act="coach-topic"][data-k="fresh"]');
      assert.match(await page.locator('.cbu').first().textContent(), /programme|program/i);
      assert.equal(gem.calls.length, 0, 'la question de précision est posée sans appel');
      await page.fill('#coachtx', '3 jours par semaine'); await tap(page, '[data-act="coach-send"]');
      await page.waitForSelector('.cbr');
      assert.match(gem.calls[0].body.contents.slice(-1)[0].parts[0].text, /3 jours par semaine/);
      assert.ok(gem.calls[0].body.systemInstruction, 'consigne du coach envoyée');
      assert.equal(gem.calls[0].body.contents.length, 3, 'la discussion est envoyée');
      assert.doesNotMatch(await page.locator('.cba .cbt').last().textContent(), /ROUTINE:/, 'le format brut est caché');
      assert.match(await page.locator('.cbr').textContent(), /Haut du corps/);
      await tap(page, '[data-act="coach-do"]'); await page.waitForSelector('#pasteTa');
      assert.match(await page.locator('#pasteTa').inputValue(), /ROUTINE: Haut du corps/);
      await page.evaluate(() => closeAll());
      gem.reply = 'Bien sûr : fais 20 minutes de marche après chaque séance. Veux-tu un plan ?';
      await tap(page, '[data-act="coach-chip"][data-k="nx0"]');
      await page.waitForFunction(() => coachS.msgs.length === 6 && !coachS.busy);
      assert.equal(await page.locator('.cbu').count(), 3);
      gem.status = 429; await page.fill('#coachtx', 'et les jambes ?'); await tap(page, '[data-act="coach-send"]');
      await page.waitForSelector('[data-act="coach-retry"]');
      await tap(page, '[data-act="coach-alt"]');
      /* 12.132.0 : le secours passe par l'application Gemini et la réponse revient dans la discussion */
      assert.equal(await page.locator('#gemdlg [data-act="gem-ext"]').count(), 1, 'secours : application Gemini');
      assert.equal(await page.locator('#gemdlg [data-act="gem-go"]').count(), 0, 'pas de 2e appel à l’IA intégrée');
      const nA = await page.evaluate(() => coachS.msgs.length);
      await page.evaluate(() => { document.querySelector('#gemextd').open = true; document.querySelector('#gemextta').value = 'Pour les jambes, garde 2 séances par semaine. Veux-tu une routine ?'; });
      await tap(page, '[data-act="gem-ext-ok"]');
      await page.waitForFunction(n => coachS.msgs.length === n + 1 && coachS.msgs[n].r === 'a' && !coachS.err, nA);
      assert.equal(await page.locator('#gemdlg').count(), 0);
      /* 21. 12.116 : la centrale. Blocs <<<TYPE … >>> en cartes à confirmer, discussion gardée */
      gem.status = 200; await page.evaluate(() => { closeAll(); coachS = coachNew(); render(); });
      const f0 = await page.evaluate(() => fdDay(fdToday()).length);
      gem.reply = 'Je note ton dîner.\n<<<REPAS\nREPAS: dîner\nPoulet grillé | 150 g | 250 | 40 | 0 | 9 | 0 | 0 | 110\nSalade | 1 bol | 60 | 2 | 8 | 2 | 3 | 4 | 40\n>>>\nVeux-tu ajouter une boisson ?'; gem.calls.length = 0;
      await page.fill('#coachtx', 'j’ai mangé du poulet et une salade ce midi'); await tap(page, '[data-act="coach-send"]');
      await page.waitForSelector('.cbr [data-act="coach-do"]');
      assert.match(gem.calls[0].body.systemInstruction.parts[0].text, /<<<REPAS/);
      assert.doesNotMatch(await page.locator('.cba .cbt').last().textContent(), /<<<|>>>|\|/, 'le bloc brut est caché');
      assert.match(await page.locator('.cbr').textContent(), /Poulet grillé/);
      await tap(page, '[data-act="coach-do"]');
      await page.waitForFunction(n => fdDay(fdToday()).length === n + 2, f0);
      assert.deepEqual(await page.evaluate(n => fdDay(fdToday()).slice(n).map(e => [e.n, e.m]), f0), [['Poulet grillé', 1], ['Salade', 1]]);
      assert.equal(await page.locator('.cbr [data-act="coach-do"]').count(), 0, 'carte marquée faite');
      /* 12.132 : repas d'un autre jour noté à la bonne date */
      const yd = await page.evaluate(() => fdShift(fdToday(), -1)), y0 = await page.evaluate(d => fdDay(d).length, yd);
      gem.reply = `Noté pour hier soir.\n<<<REPAS\nREPAS: souper | ${yd}\nPâtes bolognaise | 1 assiette | 650 | 30 | 80 | 20\n>>>`;
      await page.fill('#coachtx', 'hier soir j’ai mangé des pâtes'); await tap(page, '[data-act="coach-send"]');
      await page.waitForSelector('.cbr [data-act="coach-do"]'); assert.match(await page.locator('.cbr').last().textContent(), /hier|yesterday/i);
      await page.locator('.cbr [data-act="coach-do"]').last().click();
      await page.waitForFunction(([d, n]) => fdDay(d).length === n + 1, [yd, y0]);
      assert.deepEqual(await page.evaluate(d => { const e = fdDay(d).slice(-1)[0]; return [e.n, e.m]; }, yd), ['Pâtes bolognaise', 2]);
      await page.evaluate(() => { closeAll(); setRoot('coach'); render(); });
      gem.reply = 'Voici ton fractionné.\n<<<CARDIO\nCARDIO: Fractionné 6 x 400 | run\n- warm | time | 600\n- x6\n-- run | dist | 0.4\n-- rest | time | 90\n- cool | time | 300\n>>>';
      await page.fill('#coachtx', 'fais-moi un fractionné'); await tap(page, '[data-act="coach-send"]');
      await page.waitForSelector('.cbr [data-act="coach-do"]'); await tap(page, '[data-act="coach-do"]');
      assert.deepEqual(await page.evaluate(() => { const p = S.cplans[S.cplans.length - 1]; return [p.n, p.k, p.steps.length, p.steps[1].x, p.steps[1].s.length, p.steps[1].s[0].v]; }), ['Fractionné 6 x 400', 'run', 3, 6, 2, 0.4]);
      await page.evaluate(() => { S.routines = [{id: 'rA', name: 'Upper A', exercises: []}, {id: 'rB', name: 'Lower', exercises: []}]; S.schedule = Array(7).fill(''); if (S.cycle) S.cycle.on = false; });
      gem.reply = 'Voici ta semaine.\n<<<HORAIRE\nlundi | Upper A\nmardi | repos\nmercredi | Lower\njeudi | repos\nvendredi | Upper A\nsamedi | Lower\ndimanche | repos\n>>>';
      await page.fill('#coachtx', 'place mes séances'); await tap(page, '[data-act="coach-send"]');
      await page.waitForSelector('.cbr [data-act="coach-do"]'); await tap(page, '[data-act="coach-do"]');
      assert.deepEqual(await page.evaluate(() => S.schedule), ['rA', 'rest', 'rB', 'rest', 'rA', 'rB', 'rest']);
      gem.reply = 'Voici ta séance.\n<<<ETIREMENT\n# Bas du dos\n### 1. Posture de l’enfant\n* **Volume :** 2 séries de 30 sec\n* **Consignes :** Assieds-toi sur tes talons et allonge les bras.\n* **Nom anglais :** Child Pose\n>>>';
      await page.fill('#coachtx', 'étirement du bas du dos'); await tap(page, '[data-act="coach-send"]');
      await page.waitForSelector('.cbr [data-act="coach-do"]');
      assert.deepEqual(gem.calls.slice(-1)[0].body.tools.map(t => Object.keys(t)[0]), ['functionDeclarations'], '12.132 : pas de recherche web inutile ; 12.135 : outils de l’appli');
      assert.match(gem.calls.slice(-1)[0].u, /streamGenerateContent\?alt=sse/, '12.135 : réponse en flux');
      assert.equal(gem.calls.slice(-1)[0].body.tools[0].functionDeclarations[1].parameters.type, 'OBJECT', 'schéma en majuscules pour l’API REST');
      assert.match(gem.calls.slice(-1)[0].body.systemInstruction.parts[0].text, /ne peux pas chercher sur le web/, 'le coach sait qu’il n’a pas le web');
      await tap(page, '[data-act="coach-do"]');
      assert.ok(await page.evaluate(() => (S.stretches || []).some(r => r.n[0] === 'Bas du dos')), '12.144 : routine d’étirement ajoutée depuis le Coach');
      assert.equal(await page.evaluate(() => cur().v), 'coach', '12.144 : on reste dans le Coach');
      await page.evaluate(() => closeAll());
      gem.reply = 'Je lis ton étiquette.\n<<<ALIMENT\nBarre tendre | Val Nature | 1 barre | 35 | g | 140 | 3 | 22 | 5 | 2 | 8 | 95 | 1 | 0 | 80 | 20 | 1\n>>>';
      await page.waitForTimeout(600); await page.evaluate(() => { coachS.draft = 'crée cet aliment'; render(); document.querySelector('[data-act="coach-send"]').click(); }); /* un rendu en arrière-plan (images de la routine ajoutée) peut remplacer le bouton pendant un tap */
      await page.waitForFunction(() => /Aliment à créer|Food to create/.test((document.querySelector('.cbox') || {}).textContent || ''), null, {timeout: 15000}).catch(async e => { console.log('DIAG', await page.evaluate(() => JSON.stringify({busy: coachS.busy, err: coachS.err, n: coachS.msgs.length, last: (coachS.msgs.slice(-1)[0] || {}).t, cbox: [...document.querySelectorAll('.cbox')].map(x => x.textContent.slice(0, 40)), v: cur().v, mods: modals.length, mtop: (document.querySelector('.sheet:last-of-type h2, .modal h2') || {}).textContent, draft: coachS.draft, tx: (document.getElementById('coachtx') || {}).value}))); throw e; });
      await page.locator('.cbr [data-act="coach-do"]').last().click(); await page.waitForSelector('#fdscan [data-act="fd-scan-skip"]'); await tap(page, '[data-act="fd-scan-skip"]'); await page.waitForSelector('#fdman');
      assert.deepEqual(await page.evaluate(() => ['fdmn', 'fdmb', 'fdmw', 'fdmk'].map(i => document.getElementById(i).value)), ['Barre tendre', 'Val Nature', '35', '140']);
      await page.evaluate(() => closeAll());
      assert.equal(await page.evaluate(() => coachLoad().msgs.length), 12, 'dernière discussion gardée sur l’appareil');
      assert.equal(await page.evaluate(() => JSON.stringify(S).includes('fractionné')), false, 'discussion hors de S');
      /* 12.132 : « Oui, modifie mes séances » seulement après une question d'entraînement ; photo perdue redemandée ; étirements et poids dans le contexte */
      const modChip = async t => page.evaluate(t => { coachS = {...coachNew(), msgs: [{r: 'u', t}, {r: 'a', t: 'Voilà.'}]}; render(); return document.querySelectorAll('[data-act="coach-chip"][data-k="mod"]').length; }, t);
      assert.deepEqual([await modChip('Analyse mon alimentation de la semaine'), await modChip('Fais le bilan de mes séances')], [0, 1]);
      gem.calls.length = 0;
      assert.deepEqual(await page.evaluate(async () => { coachS = {...coachNew(), msgs: [{r: 'u', t: 'combien de calories ?', im: 1}]}; await coachRun(); return [coachS.err, coachS.msgs.length, coachS.draft]; }), ['reimg', 0, 'combien de calories ?']);
      assert.equal(gem.calls.length, 0, 'rien envoyé sans la photo');
      assert.match(await page.evaluate(() => { S.stretchLog = [...(S.stretchLog || []), {id: 'stc', date: new Date().toISOString(), name: 'Hanches', sec: 600}]; S.body = [...(S.body || []), {id: 'bc', d: fdToday(), w: 180, m: {}}]; return coachSys(); }), /Hanches \(10 min\)[\s\S]*180/);
      await page.evaluate(() => { S.stretchLog = S.stretchLog.filter(x => x.id !== 'stc'); S.body = S.body.filter(x => x.id !== 'bc'); coachS = coachNew(); render(); });
      /* 12.135 : le coach appelle un outil de l'appli (vrai produit), la signature de Gemini repart telle quelle, la carte dit « valeurs du produit » */
      await page.evaluate(() => { window.__offQ = []; offSearch = async q => { __offQ.push(q); return /nutella/i.test(q) ? [{id: 'o:3017620422003', code: '3017620422003', n: 'Nutella', b: 'Ferrero', per: {k: 539, p: 6.3, c: 57.5, f: 30.9}, srv: [{l: '1 c. à soupe', g: 15}]}] : []; }; });
      gem.calls.length = 0; gem.queue = [[{functionCall: {name: 'chercher_aliment', args: {nom: 'Nutella', marque: 'Ferrero'}}, thoughtSignature: 'sig1'}]];
      gem.reply = 'Noté.\n<<<REPAS\nREPAS: collation\nNutella | 15 g | 81 | 0.9 | 8.6 | 4.6 | ? | ? | ? | P\n>>>\nCHOIX: Merci | Autre chose';
      const f1 = await page.evaluate(() => fdDay(fdToday()).length);
      await page.fill('#coachtx', 'j’ai mangé 15 g de Nutella'); await tap(page, '[data-act="coach-send"]');
      await page.waitForSelector('.cbr [data-act="coach-do"]');
      assert.equal(gem.calls.length, 2, 'appel d’outil puis réponse');
      const c2 = gem.calls[1].body.contents, fr = c2.slice(-1)[0].parts[0].functionResponse;
      assert.deepEqual([c2.slice(-2)[0].role, c2.slice(-2)[0].parts[0].thoughtSignature, fr.name, fr.response.result.resultats[0].source, fr.response.result.resultats[0].pour_100g.kcal], ['model', 'sig1', 'chercher_aliment', 'Open Food Facts', 539]);
      assert.match(await page.locator('.cbr').last().textContent(), /valeurs du produit/);
      assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('[data-act="coach-chip"]')].map(b => b.textContent.trim())), ['Merci', 'Autre chose'], 'CHOIX en boutons');
      assert.doesNotMatch(await page.locator('.cba .cbt').last().textContent(), /CHOIX/);
      await page.locator('.cbr [data-act="coach-do"]').last().click();
      await page.waitForFunction(n => fdDay(fdToday()).length === n + 1, f1);
      assert.equal(await page.evaluate(() => { const e = fdDay(fdToday()).slice(-1)[0]; return !!(fdMine(e.ref) || {}).est; }), false, 'vrai produit : pas marqué estimé');
      await page.evaluate(() => { closeAll(); setRoot('coach'); render(); });
      gem.reply = 'D’accord.'; await tap(page, '[data-act="coach-chip"][data-k="pick1"]');
      await page.waitForFunction(() => !coachS.busy && coachS.msgs.slice(-2)[0].t === 'Autre chose');
      /* historique sur une longue période */
      assert.match(await page.evaluate(() => { S.body.push({id: 'bh', d: fdShift(fdToday(), -200), w: 182.5, m: {}}); const r = JSON.stringify(cTool.historique({type: 'poids', jours: 365})); S.body = S.body.filter(x => x.id !== 'bh'); return r; }), /182\.5/);
      /* mémoire : proposée par le coach, confirmée, lue ensuite ; retirée = plus lue, et le retrait gagne à la synchro */
      gem.reply = 'C’est noté.\n<<<MEMOIRE\n- Genou droit fragile, pas de sauts\n>>>';
      await page.fill('#coachtx', 'j’ai mal au genou droit quand je saute'); await tap(page, '[data-act="coach-send"]');
      await page.waitForSelector('.cbr [data-act="coach-do"]'); assert.match(await page.locator('.cbr').last().textContent(), /Garder en mémoire/);
      await page.locator('.cbr [data-act="coach-do"]').last().click();
      assert.deepEqual(await page.evaluate(() => [coachMem().map(m => m.t), /Genou droit fragile/.test(coachSys())]), [['Genou droit fragile, pas de sauts'], true]);
      await page.evaluate(() => closeAll()); await tap(page, '[data-act="coach-mem"]'); await page.waitForSelector('#cmem');
      await page.fill('#cmemt', 'Entraîne-toi à la maison'); await tap(page, '[data-act="coach-mem-add"]'); await page.waitForSelector('#cmem [data-act="coach-mem-rm"]');
      assert.equal(await page.locator('#cmem [data-act="coach-mem-rm"]').count(), 2);
      const memOld = await page.evaluate(() => JSON.parse(JSON.stringify(S.coachMem)));
      await page.locator('#cmem [data-act="coach-mem-rm"]').first().click(); await page.waitForFunction(() => coachMem().length === 1);
      assert.deepEqual(await page.evaluate(m => { const B = {coachMem: JSON.parse(JSON.stringify(S.coachMem))}; mergeData(B, {coachMem: m}); return [B.coachMem.filter(x => !x.x).length, /Genou/.test(coachSys())]; }, memOld), [1, false]);
      await page.evaluate(() => { closeAll(); coachS = coachNew(); render(); });
      /* 12.135 : « Noter avec l'IA » en format strict ; question de portion sur une photo */
      await page.evaluate(() => { closeAll(); fdAiOpen('meal', fdToday(), 2); fdAI.img = 'data:image/png;base64,AAAA'; fdAiDraw(); });
      gem.calls.length = 0; gem.reply = JSON.stringify({aliments: [{nom: 'Riz blanc', quantite: '1 tasse', kcal: 205, proteines: 4, glucides: 45, lipides: 0.4}, {nom: 'Poulet', quantite: '120 g', kcal: 200, proteines: 37, glucides: 0, lipides: 5}], question: {texte: 'Le riz : 1 tasse ou 2 ?', aliment: 0, choix: [{libelle: '1 tasse', facteur: 1}, {libelle: '2 tasses', facteur: 2}]}});
      const f2 = await page.evaluate(() => fdDay(fdToday()).length);
      await tap(page, '[data-act="fd-ai-go"]'); await page.waitForSelector('[data-act="fd-ai-q"]');
      assert.equal(gem.calls[0].body.generationConfig.responseMimeType, 'application/json'); assert.equal(gem.calls[0].body.generationConfig.responseSchema.type, 'OBJECT');
      assert.match(await page.locator('#fdaib').textContent(), /1 tasse ou 2/);
      await page.locator('[data-act="fd-ai-q"][data-i="1"]').click();
      await page.waitForFunction(n => fdDay(fdToday()).length === n + 2, f2);
      assert.deepEqual(await page.evaluate(n => fdDay(fdToday()).slice(n).map(e => [e.n, Math.round(fdTot(e).k)]), f2), [['Riz blanc', 410], ['Poulet', 200]]);
      assert.equal(await page.evaluate(() => fdImpParse(fdImpJson(JSON.stringify({aliments: [{repas: 3, nom: 'Soupe', marque: '', quantite: 250, unite: 'ml', kcal: 90, proteines: 4, glucides: 12, lipides: 2, source: 'V'}]}))).map(r => [r.m, r.n, r.k, r.est]).join()), '2,Soupe,90,false');
      /* 12.135 : bilan de la semaine dans l'écran Jour, l'IA ne travaille qu'au toucher */
      await page.evaluate(() => { closeAll(); delete S.settings.wkBil; const d = new Date(weekStart(new Date()).getTime() - 3 * 864e5); S.history.push({id: 'wkb', routineName: 'Haut', date: d.toISOString(), duration: 50, exercises: [{name: 'Développé', sets: [{w: 100, r: 8}]}]}); setRoot('train'); go('day'); render(); });
      gem.calls.length = 0; await page.waitForSelector('[data-act="coach-wk"]'); assert.equal(gem.calls.length, 0);
      gem.reply = 'Belle semaine.'; await tap(page, '[data-act="coach-wk"]');
      await page.waitForFunction(() => cur().v === 'coach' && !coachS.busy && coachS.msgs.length === 2);
      assert.match(gem.calls[0].body.contents.slice(-1)[0].parts.slice(-1)[0].text, /1 séance de muscu/);
      assert.equal(await page.evaluate(() => { S.history = S.history.filter(h => h.id !== 'wkb'); return coachWkCard(); }), '', 'carte fermée pour la semaine');

      /* 12.136 : un vrai coach qui relie tout. Douleur à l'épaule → carte Plan (douleur, remplacement temporaire, suivi, mobilité) → séance, écran Jour, guérison */
      await page.evaluate(() => { S.routines = [{id: 'rP', name: 'Push', exercises: [{name: 'Développé couché', sets: 3, reps: '8-10', weight: 185}, {name: 'Élévations latérales', sets: 3, reps: '12-15', weight: 20}]}]; S.settings.hurt = {}; delete S.settings.hurtD; S.coachSw = []; S.coachFu = []; S.stretches = S.stretches || []; delete S.active; });
      gem.calls.length = 0; gem.reply = 'Je comprends. Je noterais ton épaule, remplacerais le développé couché par une variante neutre et te redemanderais dans 4 jours. Veux-tu que je l’applique ?\nCHOIX: Oui, applique | Non merci';
      await page.fill('#coachtx', 'j’ai mal à l’épaule depuis 3 jours'); await tap(page, '[data-act="coach-send"]');
      await page.waitForSelector('[data-act="coach-chip"][data-k="pick0"]');
      assert.match(gem.calls[0].body.systemInstruction.parts[0].text, /vrai coach[\s\S]*<<<PLAN[\s\S]*Matériel : Gym/, 'consigne : demander d’abord, PLAN, état de l’appli');
      gem.reply = 'Voici mon plan.\n<<<PLAN\nTITRE: Épaule douloureuse\n- douleur | épaule | 2 | mal au développé | ' + await page.evaluate(() => fdShift(fdToday(), -3)) + '\n- remplacer | Développé couché | Développé haltères prise neutre | épaule\n- suivi | 4 | Ton épaule, ça va mieux ? | épaule\n- n_importe_quoi | x\n>>>\n<<<ETIREMENT\n# Mobilité épaule\n### 1. Rotation externe à l’élastique\n* **Volume :** 2 séries de 12\n* **Consignes :** Coude au corps, tourne l’avant-bras vers l’extérieur.\n>>>';
      await tap(page, '[data-act="coach-chip"][data-k="pick0"]');
      await page.waitForSelector('[data-act="coach-plan"]');
      assert.equal(await page.locator('.cbr input[data-cpi]').count(), 4, 'une case par action lisible + la routine de mobilité');
      assert.match(await page.locator('.cbr').last().textContent(), /Épaule douloureuse[\s\S]*Développé haltères prise neutre[\s\S]*Mobilité épaule/);
      const nSt = await page.evaluate(() => S.stretches.length);
      await page.locator('.cbr input[data-cpi]').nth(2).uncheck(); await tap(page, '[data-act="coach-plan"]');
      assert.deepEqual(await page.evaluate(n => [S.settings.hurt.shoulder, S.settings.hurtD.shoulder === fdShift(fdToday(), -3), /mal au développé/.test(S.settings.hurtNote), coachSwOn().map(w => [w.f, w.t, w.z]), cList('coachFu').length, S.stretches.length - n], nSt),
        [2, true, true, [['Développé couché', 'Développé haltères prise neutre', 'shoulder']], 0, 1], 'suivi décoché : pas créé');
      assert.match(await page.locator('.cbr').last().textContent(), /Appliqué/);
      /* séance : l'exercice est remplacé, la routine ne change pas */
      await page.evaluate(() => { closeAll(); startWorkout('rP'); });
      assert.deepEqual(await page.evaluate(() => [S.active.exercises[0].name, /Remplace « Développé couché »/.test(S.active.exercises[0].note), S.routines[0].exercises[0].name, S.active.exercises[1].name]), ['Développé haltères prise neutre', true, 'Développé couché', 'Élévations latérales']);
      /* « Ça fait mal » pendant la séance : douleur notée + suivi dans 3 jours, sans IA */
      gem.calls.length = 0; await page.evaluate(() => { closeAll(); coachHurtOpen(1); });
      await page.waitForSelector('#chsheet'); await tap(page, '[data-act="coach-hz"][data-z="elbow"]'); await tap(page, '[data-act="coach-hlv"][data-v="1"]'); await tap(page, '[data-act="coach-hok"]');
      await page.waitForFunction(() => !document.getElementById('chsheet'));
      assert.deepEqual(await page.evaluate(() => [S.settings.hurt.elbow, cList('coachFu').map(f => [f.z, f.d === fdShift(fdToday(), 3)])]), [1, [['elbow', true]]]); assert.equal(gem.calls.length, 0);
      await page.evaluate(() => closeAll());
      /* « Pourquoi ? » : le coach explique sans quitter la séance */
      gem.reply = 'Tu as fait 10, 10 et 9 reps la dernière fois : tu montes de 5 lb.';
      await page.evaluate(() => { const e = S.active.exercises[1]; e.sets.forEach(x => { x.w = 20; x.r = '15'; }); coachWhy(1); });
      await page.waitForFunction(() => /monte|montes/.test((document.getElementById('cwhy') || {}).textContent || ''));
      assert.equal(await page.evaluate(() => cur().v), 'workout', 'toujours dans la séance');
      await page.evaluate(() => { stack = [{v: 'coach'}]; closeAll(); delete S.active; render(); });
      /* écran Jour : le suivi arrive, « Guéri » remet tout comme avant */
      await page.evaluate(() => { S.coachFu.push({id: 'fuS', d: fdToday(), q: 'Ton épaule, ça va mieux ?', z: 'shoulder'}); setRoot('train'); go('day'); render(); });
      await page.waitForSelector('[data-act="coach-fu"][data-id="fuS"]');
      assert.match(await page.locator('#app').textContent(), /Ton épaule, ça va mieux/);
      await page.locator('[data-act="coach-fu"][data-id="fuS"][data-v="ok"]').click();
      assert.deepEqual(await page.evaluate(() => [S.settings.hurt.shoulder, coachSwOn().length, cList('coachFu').some(f => f.z === 'shoulder')]), [undefined, 0, false]);
      assert.equal(await page.evaluate(() => { startWorkout('rP'); const n = S.active.exercises[0].name; delete S.active; stack = [{v: 'train'}, {v: 'day'}]; render(); return n; }), 'Développé couché', 'l’exercice d’origine revient');
      /* séance allégée, horaire temporaire, profil, mémoire temporaire, événement, objectif */
      const yA = await page.evaluate(() => fdToday()), yB = await page.evaluate(() => fdShift(fdToday(), 6)), ev = await page.evaluate(() => fdShift(fdToday(), 10));
      gem.reply = `Plan voyage.\n<<<PLAN\nTITRE: Semaine à l’hôtel\n- seance_legere\n- pause | ${yA} | ${yB}\n- profil | voyage\n- memoire | En voyage à Québec | ${yB}\n- evenement | ${ev} | Course 10 km\n- objectif_poids | 175 | 1 | fat\n- calories | 2200 | 170\n>>>\n<<<HORAIRE\nlundi | Push\nmardi | repos\nmercredi | repos\njeudi | Push\nvendredi | repos\nsamedi | repos\ndimanche | repos\n>>>`;
      await page.evaluate(() => { closeAll(); coachS = coachNew(); setRoot('coach'); render(); });
      await page.fill('#coachtx', 'oui applique'); await tap(page, '[data-act="coach-send"]'); await page.waitForSelector('[data-act="coach-plan"]');
      assert.equal(await page.locator('.cbr input[data-cpi]').count(), 7, 'l’horaire fait partie de la pause');
      await tap(page, '[data-act="coach-plan"]');
      assert.deepEqual(await page.evaluate(() => [coachDayOn().k, weekPlan().map(p => p.rest ? 'R' : p.r ? p.r.name : '-').join(','), eqp().cur, coachMem().some(m => m.u && /Québec/.test(m.t)), cList('coachFu').some(f => f.ev), S.settings.wGoal.v, S.settings.obj, S.settings.fdGoal.kcal]),
        ['lite', 'Push,R,R,Push,R,R,R', 'trip', true, true, 175, 'fat', 2200]);
      assert.equal(await page.evaluate(() => { startWorkout('rP'); const n = S.active.exercises[0].sets.filter(x => x.t !== 'W').length; delete S.active; stack = [{v: 'coach'}]; render(); return n; }), 2, 'une série de moins');
      assert.equal(await page.evaluate(() => { const o = S.coachTmp; S.coachTmp = {...o, b: fdShift(fdToday(), -1)}; const r = weekPlan().some(p => p.tmp); S.coachTmp = o; return r; }), false, 'après la date : horaire habituel');
      assert.equal(await page.evaluate(() => { const m = coachMem().find(x => /Québec/.test(x.t)); m.u = fdShift(fdToday(), -1); return [coachMem().some(x => /Québec/.test(x.t)), coachMemPast().length > 0].join(); }), 'false,true', 'mémoire temporaire passée');
      /* synchro : un remplacement fini ne revient pas d'un autre appareil */
      assert.equal(await page.evaluate(() => { const B = {coachSw: [{id: 'w1', f: 'a', t: 'b', x: 1}]}; mergeData(B, {coachSw: [{id: 'w1', f: 'a', t: 'b'}]}); return B.coachSw[0].x; }), 1);
      await page.evaluate(() => { delete S.coachDay; delete S.coachTmp; S.coachFu = []; S.coachMem = []; S.settings.hurt = {}; delete S.settings.eqp; delete S.settings.wGoal; delete S.settings.fdGoal; S.settings.obj = 'muscle'; });
      /* 12.266.0 : corriger une séance passée (chrono oublié, mauvaise série, mauvaise heure, séance par erreur), toujours par la carte */
      const dJ = await page.evaluate(() => { const d0 = new Date(Date.now() - 2 * 864e5); d0.setHours(18, 5, 0, 0); S.history.push({id: 'hJ', date: d0.toISOString(), routineName: 'Jambes', duration: 185, exercises: [{name: 'Squat', sets: [{w: 185, r: 8, done: true}, {w: 185, r: 7, done: true}]}]}, {id: 'hE', date: new Date(d0.getTime() + 3600e3).toISOString(), routineName: 'Bras', duration: 20, exercises: [{name: 'Curl', sets: [{w: 30, r: 10, done: true}]}]}); S.history.sort((a, b) => a.date.localeCompare(b.date)); return dkey(d0); });
      gem.calls.length = 0; gem.reply = `Pas de souci, je corrige.\n<<<PLAN\nTITRE: Séance Jambes corrigée\n- seance_duree | ${dJ} | Jambes | 1h10\n- seance_heure | ${dJ} | Jambes | 17:30\n- seance_serie | ${dJ} | Jambes | Squat | 2 | 195 | 8\n- seance_suppr | ${dJ} | Bras\n- seance_duree | ${dJ} | Inconnue | 60\n- seance_serie | ${dJ} | Jambes | Squat | 9 | 195 | 8\n>>>`;
      await page.evaluate(() => { closeAll(); coachS = coachNew(); setRoot('coach'); render(); });
      await page.fill('#coachtx', 'la séance jambe j’avais oublié de la fermer, elle a duré 1h10'); await tap(page, '[data-act="coach-send"]'); await page.waitForSelector('[data-act="coach-plan"]');
      assert.match(gem.calls[0].body.systemInstruction.parts[0].text, /seance_duree[\s\S]*seance_suppr[\s\S]*Ne dis jamais que tu l'as corrigé/, 'consigne : corriger une séance passée par la carte');
      assert.equal(await page.locator('.cbr input[data-cpi]').count(), 4, 'une case par correction lisible (séance ou série introuvable : pas de case)');
      assert.match(await page.locator('.cbr').last().textContent(), /durée 3 h 05 → 1 h 10[\s\S]*début 18 h 05 → 17 h 30[\s\S]*série 2 : 185×7 → 195×8[\s\S]*Supprimer la séance « Bras »/);
      assert.equal(await page.evaluate(() => S.history.find(h => h.id === 'hJ').duration), 185, 'rien ne change avant d’appliquer');
      await tap(page, '[data-act="coach-plan"]');
      assert.deepEqual(await page.evaluate(() => { const h = S.history.find(x => x.id === 'hJ'), t = new Date(h.date); return [h.duration, t.getHours() + ':' + t.getMinutes(), h.exercises[0].sets[1].w, h.exercises[0].sets[1].r, h.exercises[0].sets[0].w, !!h.editedAt, S.history.some(x => x.id === 'hE')]; }), [70, '17:30', 195, 8, 185, true, false]);
      await page.evaluate(() => { S.history = S.history.filter(x => x.id !== 'hJ'); });
      /* 12.267.0 : tout faire dans l'appli (journal, eau, pesée, mesure, étirements, méditation, réglages, lancer) */
      const dT = await page.evaluate(() => { const d = fdToday(), t = new Date().toISOString(); FD().log[d] = [{id: 'zA', m: 0, n: 'Avoine', q: 1, ug: 40, u: 'g', per: {k: 389, p: 17, c: 66, f: 7}}, {id: 'zB', m: 1, n: 'Pomme', q: 1, ug: 180, u: 'g', per: {k: 52, p: 0.3, c: 14, f: 0.2}}];
        S.stretchLog = [...(S.stretchLog || []), {id: 'sz', date: t, name: 'Hanches', sec: 300, items: []}]; S.medLog = [...(S.medLog || []), {id: 'mz', date: t, name: 'Respiration', sec: 180, kind: 'free'}];
        S.body = (S.body || []).filter(b => b.d !== d); S.body.push({id: 'bz', d, w: 182, m: {}}); S.settings.rest = 150; S.settings.theme = 'noir'; return d; });
      gem.calls.length = 0; gem.reply = `C'est fait si tu appliques.\n<<<PLAN\n- aliment_suppr | ${dT} | Pomme\n- aliment_qte | ${dT} | Avoine | 2\n- eau | ${dT} | 1500\n- pesee | ${dT} | 180,4\n- mesure | ${dT} | taille | 33\n- etirement_suppr | ${dT} | Hanches\n- meditation_suppr | ${dT} | Respiration\n- reglage | repos | 120\n- reglage | theme | violet\n- reglage | unite | lb\n- lancer | muscu | Push\n- lancer | muscu | Inconnue\n>>>`;
      await page.evaluate(() => { closeAll(); coachS = coachNew(); setRoot('coach'); render(); });
      await page.fill('#coachtx', 'corrige tout ça et lance ma séance push'); await tap(page, '[data-act="coach-send"]'); await page.waitForSelector('[data-act="coach-plan"]');
      assert.match(gem.calls[0].body.systemInstruction.parts[0].text, /lancer \| muscu[\s\S]*reglage \|[\s\S]*Tu peux tout faire dans l'appli/, 'consigne : tout faire par le PLAN');
      assert.equal(await page.locator('.cbr input[data-cpi]').count(), 10, 'unité déjà en lb et séance inconnue : pas de case');
      assert.match(await page.locator('.cbr').last().textContent(), /Retirer « Pomme »[\s\S]*Avoine[\s\S]*1 → 2[\s\S]*1,5 L[\s\S]*182 → 180,4[\s\S]*Tour de taille[\s\S]*Hanches[\s\S]*Respiration[\s\S]*120 s[\s\S]*Violet[\s\S]*Lancer la séance « Push »/);
      await tap(page, '[data-act="coach-plan"]');
      await page.waitForFunction(() => S.active && S.active.routineName === 'Push');
      assert.deepEqual(await page.evaluate(d => [fdDay(d).map(e => e.n + e.q), FD().wm[d], S.body.find(b => b.d === d).w, S.body.find(b => b.d === d).m.waist, S.stretchLog.some(x => x.id === 'sz'), S.medLog.some(x => x.id === 'mz'), S.settings.rest, S.settings.theme], dT),
        [['Avoine2'], 1500, 180.4, 33, false, false, 120, 'violet']);
      /* 12.268.0 : un modèle muet ne bloque plus le coach : délai dépassé, le suivant répond, temps écoulé affiché, durée gardée */
      await page.evaluate(() => { delete S.active; closeAll(); GEM_IDLE = 1500; coachS = coachNew(); setRoot('coach'); render(); localStorage.removeItem('rl-coachms'); });
      gem.hang = /gemini-3\.1-flash-lite/; gem.calls.length = 0; gem.reply = 'Bonne idée, repose-toi bien ce soir.';
      await page.fill('#coachtx', 'je suis fatigué'); await tap(page, '[data-act="coach-send"]');
      await page.waitForFunction(() => document.getElementById('cbsec') && /^\d+ s$/.test(document.getElementById('cbsec').textContent), null, {timeout: 6000});
      await page.waitForFunction(() => !coachS.busy, null, {timeout: 15000});
      assert.match(await page.locator('.cbox').textContent(), /repose-toi bien/);
      assert.deepEqual(await page.evaluate(() => { const L = JSON.parse(localStorage.getItem('rl-coachms')); return [L.length, L[0].ms > 1400, L[0].m]; }), [1, true, 'gemini-3.5-flash'], 'le modèle muet est passé, le suivant a répondu');
      gem.hang = /gemini-/; await page.fill('#coachtx', 'encore'); await tap(page, '[data-act="coach-send"]');
      await page.waitForFunction(() => !coachS.busy, null, {timeout: 15000});
      assert.match(await page.locator('#app').textContent(), /trop lente/, 'tous muets : message clair, pas d’attente sans fin');
      gem.hang = null; await page.evaluate(() => { GEM_IDLE = 20000; });
      await page.evaluate(() => { delete S.active; closeAll(); S.settings.theme = 'noir'; applyTheme(); FD().log[fdToday()] = []; delete FD().wm[fdToday()]; stack = [{v: 'coach'}]; render(); });
      /* 12.139 : séance du jour adaptée (sur confirmation), forme basse, programme et semaine légère, notifications, analyse de technique, récompense */
      await page.evaluate(() => { delete S.coachDay; delete S.coachTmp; S.coachFu = []; S.coachSw = []; S.settings.hurt = {shoulder: 2}; S.settings.eqp = {cur: 'home', list: {gym: {n: 'Gym', it: ['bar', 'db', 'mach', 'cab', 'bench', 'pull']}, home: {n: 'Maison', it: ['db', 'bw']}}};
        S.routines = [{id: 'rA', name: 'Push A', exercises: [{name: 'Barbell Bench Press', sets: 3, reps: '8-10', weight: 185}, {name: 'Dumbbell Lateral Raise', sets: 3, reps: '12-15', weight: 20}, {name: 'Push-Up', sets: 3, reps: '10-15', weight: ''}]}];
        S.schedule = Array(7).fill('rA'); if (S.cycle) S.cycle.on = false; delete S.coachAdX; S.history = S.history.filter(h => !(dkey(h.date) === fdToday() && h.routineId === 'rA')); delete S.active; });
      const adp = await page.evaluate(() => coachAdapt(S.routines[0]).map(c => [c.n, c.k, !!c.to]));
      assert.deepEqual(adp.map(x => x[0]), ['Barbell Bench Press', 'Dumbbell Lateral Raise', 'Push-Up'], 'barre absente + épaule : chaque exercice concerné');
      assert.equal(adp[0][1], 'swap', 'une variante avec haltères ou au poids du corps');
      await page.evaluate(() => { setRoot('train'); go('day'); render(); });
      await page.waitForSelector('[data-act="coach-ad"][data-v="1"]'); assert.match(await page.locator('#app').textContent(), /Le coach suggère 3 changements/, '12.144 : dans la carte Musculation');
      assert.equal(await page.locator('.dyhero [data-act="coach-ad"]').count(), 2, '12.144 : Démarrer adaptée + Normale dans la carte Séance du jour (26 déc. 2026)');
      const altName = await page.evaluate(() => coachAdapt(S.routines[0])[0].to);
      assert.match(altName, /press|push.?up/i, '12.144 : une poussée remplace une poussée (' + altName + ')');
      await page.evaluate(() => document.querySelector('[data-act="coach-ad"][data-v="1"]').click());
      assert.deepEqual(await page.evaluate(() => [S.active.exercises[0].name !== 'Barbell Bench Press', /Remplace « Barbell Bench Press »/.test(S.active.exercises[0].note), S.routines[0].exercises[0].name]), [true, true, 'Barbell Bench Press'], 'routine intacte');
      assert.equal(await page.evaluate(() => S.active.exercises[0].name), altName);
      await page.evaluate(() => { delete S.active; S.settings.hurt = {}; delete S.settings.eqp; stack = [{v: 'train'}, {v: 'day'}]; render(); });
      /* programme : semaine légère proposée, jamais appliquée sans confirmation */
      await page.evaluate(() => { S.coachProg = {id: 'pg1', n: 'Force 8 sem.', a: fdShift(dkey(weekStart(new Date())), -21), w: 8, dl: [4]}; delete S.coachDl; delete S.coachDlNo; delete S.settings.deload; render(); });
      assert.deepEqual(await page.evaluate(() => [progWeek(), !!S.settings.deload]), [4, false]);
      await page.waitForSelector('[data-act="coach-dl"][data-v="1"]'); await page.evaluate(() => document.querySelector('[data-act="coach-dl"][data-v="1"]').click());
      assert.deepEqual(await page.evaluate(() => [S.settings.deload.pct, deloadOn(), S.coachDl === coachWkKey()]), [10, true, true]);
      assert.match(await page.evaluate(() => coachSys()), /Force 8 sem\.[^\n]*semaine 4\/8/);
      await page.evaluate(() => { S.coachProg.a = fdShift(dkey(weekStart(new Date())), -56); render(); });
      await page.waitForSelector('[data-act="coach-pg"][data-v="x"]'); await page.evaluate(() => document.querySelector('[data-act="coach-pg"][data-v="x"]').click());
      assert.equal(await page.evaluate(() => S.coachProg.end), 1);
      /* PLAN « programme » */
      assert.equal(await page.evaluate(() => { const P = coachPlanItems([{type: 'PLAN', body: 'TITRE: Bloc\n- programme | Hypertrophie | 6 | 3, 6'}]); return P.it.length + '|' + /6 semaines[\s\S]*3, 6/.test(P.it[0].lab); }), '1|true');
      /* notifications : liste datée envoyée au service worker et à l'APK */
      assert.deepEqual(await page.evaluate(() => { S.coachFu = [{id: 'fN', d: fdShift(fdToday(), 2), q: 'Ton genou ?', z: 'knee'}]; S.settings.wkBil = coachWkKey(); delete S.coachProg; const L = coachNotifs(); S.settings.coNotif = false; const off = coachNotifs().length; delete S.settings.coNotif; return [L.map(x => [x.id, x.b]), off]; }), [[['fN', 'Ton genou ?']], 0]);
      /* analyse de technique : vidéo courte envoyée entière, réponse en format strict, note gardée (pas la vidéo) */
      gem.calls.length = 0; gem.reply = JSON.stringify({lisible: true, repetitions: 3, verifications: [{point: 'dos', etat: 'bien', constat: 'Dos droit'}], corrections: [{titre: 'Descends plus bas', constat: 'Hanches au-dessus des genoux', conseil: 'Descends les hanches', seconde: 4, genre: 'corriger'}], securite: 'aucun'});
      await page.evaluate(() => { closeAll(); coachFormOpen('Squat'); });
      await page.waitForSelector('#cform input[data-cform]', {state: 'attached'});
      await page.setInputFiles('#cform input[data-cform]', {name: 's.mp4', mimeType: 'video/mp4', buffer: Buffer.from('AAAAIGZ0eXBpc29tAAACAGlzb21pc28y', 'base64')});
      await page.waitForFunction(() => cForm && cForm.res && !cForm.busy);
      const fc = gem.calls[0].body; assert.equal(fc.generationConfig.responseMimeType, 'application/json');
      assert.equal(fc.contents.slice(-1)[0].parts.find(p => p.inline_data).inline_data.mime_type, 'video/mp4', 'vidéo envoyée');
      assert.match(await page.locator('#cfb').textContent(), /À peaufiner[\s\S]*Descends plus bas[\s\S]*Dos droit|Could be sharper[\s\S]*Descends plus bas/);
      assert.deepEqual(await page.evaluate(() => { const L = S.formLog[formKey('Squat')]; return [L.length, L[0].l, L[0].c[0], JSON.stringify(S.formLog).length < 300]; }), [1, 1, 'Descends plus bas', true]);
      gem.reply = JSON.stringify({lisible: false, raison: 'Trop sombre'}); await page.evaluate(() => { cForm.res = null; coachFormDraw(); });
      await page.setInputFiles('#cform input[data-cform]', {name: 's.mp4', mimeType: 'video/mp4', buffer: Buffer.from('AAAAIGZ0eXBpc29t', 'base64')});
      await page.waitForFunction(() => cForm && cForm.res && !cForm.busy); assert.match(await page.locator('#cfb').textContent(), /Trop sombre/); assert.equal(await page.evaluate(() => S.formLog[formKey('Squat')].length), 1, 'vidéo illisible : rien gardé');
      /* récompense : mode Aventure seulement, une fois par jour */
      assert.deepEqual(await page.evaluate(() => { const g0 = S.settings.game; S.settings.game = true; S.xpb = (S.xpb || []).filter(x => x.k !== 'coach'); const o = goldN(); coachRew(); coachRew(); const a = goldN() - o; S.settings.game = g0; return a; }), 10);
      await page.evaluate(() => { closeAll(); S.coachFu = []; delete S.settings.deload; delete S.coachDl; });
      await page.evaluate(() => { closeAll(); coachS = coachNew(); setRoot('coach'); render(); });
      /* 22. 12.117 : scan introuvable → photo de l'étiquette lue par l'IA → fiche pour 100 g, partagée par code-barres ; base commune lue au scan, signalement */
      await page.evaluate(() => { window.__fs = {docs: {}, gets: 0}; const FV = {serverTimestamp: () => 'TS', arrayUnion: u => ({__au: u})};
        const doc = id => ({get: async () => { __fs.gets++; return {exists: id in __fs.docs, data: () => __fs.docs[id]}; }, set: async v => { __fs.docs[id] = v; }, update: async v => { const d = __fs.docs[id]; if (!d || d.rp.includes(v.rp.__au)) throw new Error('refus'); d.rp.push(v.rp.__au); }});
        window.firebase = {firestore: Object.assign(() => ({collection: () => ({doc})}), {FieldValue: FV})}; fbSignIn = async () => ({uid: 'u1'}); closeAll(); setRoot('food'); render(); });
      await page.evaluate(() => { fdCtx = {d: fdToday(), m: 1}; fdByCode('0055577000113'); });
      await page.waitForSelector('#fdman');
      assert.equal(await page.inputValue('#fdmcode'), '0055577000113'); assert.equal(await page.evaluate(() => __fs.gets), 1, 'une seule lecture de la base commune');
      assert.match(await page.locator('#fdman').textContent(), /Produit introuvable|Product not found/);
      gem.reply = 'Voici :\nCraquelins au blé | Bon Grain | 6 craquelins | 20 | g | 90 | 2 | 14 | 3 | 1 | 0 | 150 | 0,5 | 0 | 40 | ? | 0,7'; gem.calls.length = 0;
      await page.setInputFiles('[data-fdlab]', {name: 'etiquette.png', mimeType: 'image/png', buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64')});
      await page.waitForFunction(() => document.getElementById('fdmk') && document.getElementById('fdmk').value === '90');
      assert.ok(gem.calls[0].body.contents.slice(-1)[0].parts.some(p => p.inline_data || p.inlineData), 'la photo part avec la demande');
      assert.deepEqual(await page.evaluate(() => ['fdmn', 'fdmb', 'fdmg', 'fdmw', 'fdmu', 'fdmna'].map(i => document.getElementById(i).value)), ['Craquelins au blé', 'Bon Grain', '6 craquelins', '20', 'g', '150']);
      assert.equal(await page.isChecked('#fdmsh'), true);
      await tap(page, '[data-act="fd-man-ok"]'); await page.waitForSelector('#fdport');
      await page.waitForFunction(() => __fs.docs['0055577000113']);
      assert.deepEqual(await page.evaluate(() => { const x = __fs.docs['0055577000113']; return [x.n, x.g, x.u, x.per.k, x.per.na, x.per.sat, x.by, x.rp.length, 'calc' in x.per]; }), ['Craquelins au blé', 20, 'g', 450, 750, 2.5, 'u1', 0, false]);
      assert.match(await page.locator('#fdpu option').first().textContent(), /6 craquelins \(20 g\)/);
      await tap(page, '[data-act="fd-ok"]');
      assert.equal(await page.evaluate(() => { const e = fdDay(fdToday()).slice(-1)[0]; return Math.round(fdTot(e).k); }), 90, 'une portion = les calories de l’étiquette');
      /* un autre joueur scanne le même code : la fiche commune arrive, il peut la signaler ; 2 signalements = plus proposée */
      await page.evaluate(() => { closeAll(); FD().mine = FD().mine.filter(x => x.code !== '0055577000113'); Object.keys(fdShC).forEach(k => delete fdShC[k]); fbSignIn = async () => ({uid: 'u2'}); fdByCode('0055577000113'); });
      await page.waitForSelector('#fdport [data-act="fd-sh-rep"]');
      assert.match(await page.locator('#fdport').textContent(), /Craquelins au blé/);
      await tap(page, '[data-act="fd-sh-rep"]'); await tap(page, '[data-askc="1"]');
      await page.waitForFunction(() => __fs.docs['0055577000113'].rp.length === 1);
      /* audit du 2026-12-25 (S7) : un seul signalement ne cache plus la fiche aux autres (un compte seul pouvait cacher toute la base), mais celui qui a signalé ne la voit plus ;
         à 2 signalements de joueurs différents, elle n'est plus proposée à personne */
      assert.deepEqual(await page.evaluate(() => { const x = __fs.docs['0055577000113'], me0 = window.fbMe; const vu = u => { window.fbMe = () => u && {uid: u}; const r = !!fdShMap('0055577000113', x); return r; };
        const r = [vu('u3'), vu('u2'), vu(null), !!fdShMap('0055577000113', {...x, rp: ['u2', 'u9']})]; window.fbMe = me0; return r; }), [true, false, true, false]);
      await page.evaluate(() => { closeAll(); __fs.docs['0055577000113'].rp = ['a', 'b']; Object.keys(fdShC).forEach(k => delete fdShC[k]); fdByCode('0055577000113'); });
      await page.waitForSelector('#fdman'); await page.evaluate(() => closeAll());
      /* partage coupé dans les options : ni lecture ni envoi */
      await page.evaluate(() => { S.settings.fdOpt = {...(S.settings.fdOpt || {}), share: false}; __fs.gets = 0; __fs.docs = {}; fdByCode('0055577000999'); });
      await page.waitForSelector('#fdman');
      assert.equal(await page.evaluate(() => __fs.gets), 0); assert.equal(await page.locator('#fdmsh').count(), 0);
      await page.evaluate(() => { delete S.settings.fdOpt.share; closeAll(); });
      /* 22b. 12.119 : créer un aliment commence par le code-barres ; existe déjà → ouvert ; sinon fiche avec le code ; partage = code + poids obligatoires */
      await page.evaluate(() => { fbSignIn = async () => ({uid: 'u3'}); __fs.docs = {'0066600011122': {n: 'Yogourt grec', b: 'Laiterie', l: '1 pot', g: 100, u: 'g', per: {k: 60, p: 10, c: 4, f: 0}, by: 'u9', rp: []}}; Object.keys(fdShC).forEach(k => delete fdShC[k]); FD().mine = FD().mine.filter(x => x.code !== '0066600011122'); closeAll(); setRoot('food'); go('foodmine'); });
      await page.evaluate(() => (go('foodmine', {t: 'a'}), document.querySelector('#app [data-act="fd-make"]').click())); await page.waitForSelector('#fdscan [data-act="fd-scan-skip"]');
      await page.fill('#fdcode', '0066600011122'); await tap(page, '[data-act="fd-code"]');
      await page.waitForSelector('#fdport'); assert.match(await page.locator('#fdport').textContent(), /Yogourt grec/);
      assert.equal(await page.evaluate(() => !!FD().mine.find(x => x.code === '0066600011122') && fdScanMk === null), true, 'produit existant gardé, rien à créer');
      await page.evaluate(() => closeAll()); await page.evaluate(() => (go('foodmine', {t: 'a'}), document.querySelector('#app [data-act="fd-make"]').click())); await page.waitForSelector('#fdscan');
      await page.fill('#fdcode', '0066600099999'); await tap(page, '[data-act="fd-code"]'); await page.waitForSelector('#fdman');
      assert.equal(await page.inputValue('#fdmcode'), '0066600099999'); assert.equal(await page.isChecked('#fdmsh'), true);
      await page.fill('#fdmn', 'Barre maison'); await page.fill('#fdmk', '120'); await tap(page, '[data-act="fd-man-ok"]');
      assert.equal(await page.locator('#fdman').count(), 1, 'partage coché sans poids : la fiche reste ouverte');
      await page.fill('#fdmw', '40'); await tap(page, '[data-act="fd-man-ok"]');
      await page.waitForFunction(() => __fs.docs['0066600099999'] && !document.getElementById('fdman'));
      assert.equal(await page.evaluate(() => __fs.docs['0066600099999'].per.k), 300);
      await page.evaluate(() => (go('foodmine', {t: 'a'}), document.querySelector('#app [data-act="fd-make"]').click())); /* bouton parfois sous l'en-tête fixe selon le défilement */ await page.waitForSelector('#fdscan'); await tap(page, '[data-act="fd-scan-skip"]'); await page.waitForSelector('#fdman');
      assert.equal(await page.isChecked('#fdmsh'), false, 'sans code-barres : pas partagé');
      await page.fill('#fdmn', 'Soupe de maman'); await page.fill('#fdmk', '200'); await tap(page, '[data-act="fd-man-ok"]');
      await page.waitForFunction(() => !document.getElementById('fdman') && FD().mine.some(x => x.n === 'Soupe de maman'));
      assert.equal(await page.evaluate(() => Object.keys(__fs.docs).length), 2);
      await page.evaluate(() => { closeAll(); setRoot('food'); render(); });
      /* 22c. 12.120 : aliment à 0 calorie accepté ; étiquette par l'appareil photo ou une photo déjà prise */
      await page.evaluate(() => { closeAll(); fdManual(true, ''); });
      await page.waitForSelector('#fdman'); assert.equal(await page.locator('#fdman [data-fdlab]').count(), 2);
      assert.equal(await page.locator('#fdman [data-fdlab][capture]').count(), 1);
      await page.fill('#fdmn', 'Acide citrique'); await tap(page, '[data-act="fd-man-ok"]'); assert.equal(await page.locator('#fdman').count(), 1, 'calories vides : refusé');
      await page.fill('#fdmk', '0'); await tap(page, '[data-act="fd-man-ok"]');
      await page.waitForFunction(() => !document.getElementById('fdman') && FD().mine.some(x => x.n === 'Acide citrique' && x.per.k === 0));
      /* 23. 12.118 : import par captures d'une autre appli. Calories gardées, macros : Mes aliments → Open Food Facts → estimation marquée */
      await page.evaluate(() => { offSearch = async q => /nutella/i.test(q) ? [{id: 'o:3017620422003', code: '3017620422003', n: 'Nutella', b: 'Ferrero', per: {k: 539, p: 6.3, c: 57.5, f: 30.9}, srv: []}] : [];
        FD().mine = FD().mine.filter(x => !/Oranges raw|Nutella|Organic quick oats|Large gros eggs/.test(x.n)); FD().mine.unshift({id: 'm:or1', n: 'Oranges raw', b: '', code: '', per: {k: 47, p: 0.9, c: 11.8, f: 0.1}, srv: [], last: 1});
        const d = fdShift(fdToday(), -3); delete FD().log[d]; delete FD().log[fdShift(d, -1)]; closeAll(); fdImpOpen(d); });
      await page.waitForSelector('#fdimp [data-act="fd-imp-go"]');
      assert.equal(await page.isDisabled('[data-act="fd-imp-go"]'), true);
      const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
      await page.setInputFiles('[data-fdimp]', [{name: 'a.png', mimeType: 'image/png', buffer: png}, {name: 'b.png', mimeType: 'image/png', buffer: png}]);
      await page.waitForFunction(() => fdIm.imgs.length === 2 && !document.querySelector('[data-act="fd-imp-go"]').disabled);
      gem.reply = 'repas | nom | marque | quantité | unité | calories | protéines g | glucides g | lipides g | V ou E\n1 | Large gros eggs | Compliments | 3 | eggs | 240 | 21 | 1,5 | 16,5 | E\n1 | Organic quick oats | Compliments | 55 | g | 193 | 7 | 33 | 3,5 | E\n1 | Nutella | Ferrero | 15 | g | 81 | 0,9 | 8,6 | 4,6 | E\n1 | Oranges raw | | 189 | g | 89 | 1 | 22 | 0 | E\n3 | Chicken broth | | 500 | ml | 30 | 5 | 1 | 0,5 | V\n4 | Organic quick oats | Compliments | 40 | g | 140 | 5 | 24 | 2,5 | E\nTotal | 773'; gem.calls.length = 0;
      await tap(page, '[data-act="fd-imp-go"]'); await page.waitForSelector('#fdimp [data-act="fd-imp-ok"]');
      assert.equal(gem.calls[0].body.contents.slice(-1)[0].parts.filter(p => p.inline_data || p.inlineData).length, 2, 'les 2 captures partent');
      assert.deepEqual(await page.evaluate(() => fdIm.rows.map(r => [r.n, r.m, r.src, !!r.est, Math.round(r.k)])), [['Large gros eggs', 0, 'ai', true, 240], ['Organic quick oats', 0, 'ai', true, 193], ['Nutella', 0, 'off', false, 81], ['Oranges raw', 0, 'mine', false, 89], ['Chicken broth', 2, 'ai', false, 30], ['Organic quick oats', 3, 'ai', true, 140]]);
      assert.equal(await page.evaluate(() => fdIm.rows[1].food === fdIm.rows[5].food), true, 'le même aliment n’est créé qu’une fois');
      assert.equal(await page.evaluate(() => r1(fdIm.rows[2].p)), 0.9, 'macros du produit trouvé');
      assert.match(await page.locator('#fdimb').textContent(), /773 kcal/);
      await page.locator('#fdimb [data-act="fd-imp-tog"]').nth(8).click();
      assert.match(await page.locator('#fdimb').textContent(), /743 kcal/, 'un aliment retiré de l’import');
      await tap(page, '[data-act="fd-imp-ok"][data-log]');
      await page.waitForFunction(() => fdIm && !fdIm.rows && fdIm.note);
      assert.deepEqual(await page.evaluate(() => { const d = fdShift(fdToday(), -3), L = fdDay(d); return [L.length, Math.round(fdSum(L).k), L.map(e => e.m).join(''), fdIm.d === fdShift(d, -1), L[0].ul, L[1].ul]; }), [5, 743, '00003', true, '1 eggs', 'g']);
      assert.deepEqual(await page.evaluate(() => ['Organic quick oats', 'Nutella', 'Large gros eggs'].map(n => { const f = FD().mine.find(x => x.n === n); return [!!f.est, !!f.man, f.code || '']; })), [[true, false, ''], [false, false, '3017620422003'], [true, true, '']]);
      /* 12.129 : corriger les valeurs d'un aliment depuis sa fiche : la correction vaut partout (Mes aliments + journal), l'estimation disparaît */
      await page.evaluate(() => { const d = fdShift(fdToday(), -3), e = fdDay(d).find(x => x.n === 'Large gros eggs'); closeAll(); setRoot('food'); fdCtx = {d, m: 0}; fdPortion(fdMine(e.ref), e); });
      await page.waitForSelector('#fdport [data-act="fd-fix-scan"]'); await tap(page, '[data-act="fd-fix"]'); await page.waitForSelector('#fdman');
      assert.deepEqual(await page.evaluate(() => ['fdmn', 'fdmg', 'fdmw', 'fdmk'].map(i => document.getElementById(i).value)), ['Large gros eggs', '1 eggs', '', '80']);
      await page.fill('#fdmw', '50'); await page.fill('#fdmk', '72'); await page.fill('#fdmp', '6.3'); await page.fill('#fdmc', '0.4'); await page.fill('#fdmf', '4.8');
      await tap(page, '[data-act="fd-man-ok"]'); await page.waitForSelector('#fdport');
      assert.deepEqual(await page.evaluate(() => { const d = fdShift(fdToday(), -3), e = fdDay(d).find(x => x.n === 'Large gros eggs'), f = fdMine(e.ref), t = fdTot(e); return [!!f.est, !!f.man, f.per.k, e.ug, e.q, Math.round(t.k), r1(t.p)]; }), [false, false, 144, 50, 3, 216, 18.9]);
      assert.equal(await page.locator('#fdport [data-act="fd-fix-scan"]').count(), 0, 'plus estimé');
      /* aliment pour 100 g : la fiche s'ouvre sur sa portion, le poids est obligatoire */
      await page.evaluate(() => { closeAll(); const d = fdShift(fdToday(), -3), e = fdDay(d).find(x => x.n === 'Organic quick oats'); fdFixOpen(fdMine(e.ref)); });
      await page.waitForSelector('#fdman'); assert.equal(await page.inputValue('#fdmw'), '100');
      await page.fill('#fdmw', ''); await tap(page, '[data-act="fd-man-ok"]'); assert.equal(await page.locator('#fdman').count(), 1, 'poids obligatoire');
      await page.evaluate(() => closeAll());
      /* 12.132 : un aliment estimé déjà importé est repris (pas de copie) ; les repas ajoutés par le joueur sont proposés à l'IA */
      assert.deepEqual(await page.evaluate(async () => { FD().mt = ['Brunch']; const id = FD().mine.find(x => x.n === 'Organic quick oats').id, n0 = FD().mine.length;
        const R = fdImpParse('1 | Organic quick oats | Compliments | 40 | g | 140 | 5 | 24 | 2,5 | E\n5 | Gaufre maison | | 1 | serving | 400 | 8 | 50 | 18 | E'); await fdImpMatch(R);
        const out = [R[0].food.id === id, R[1].m, /5 = Brunch/.test(fdImpPrompt())]; delete FD().mt; return out; }), [true, 4, true]);
      await page.evaluate(() => closeAll());
      /* 24. 12.120 : IA partagée de Runelift. Sans clé perso elle répond toute seule, 15 demandes par jour, puis propose la clé perso ; clé perso d'abord quand elle existe */
      const myKey = await page.evaluate(() => localStorage.getItem('rl-gem'));
      await page.evaluate(() => { localStorage.removeItem('rl-gem'); localStorage.removeItem('rl-gemsh'); localStorage.removeItem('rl-gemshm'); delete S.aiq; window.__sh = {calls: [], fail: '', dead: []};
        gemShP = Promise.resolve({gen: async (model, cfg, contents, onText) => { __sh.calls.push({model, cfg, contents}); if (__sh.dead.includes(model)) throw new Error('404 NOT_FOUND models/' + model); if (__sh.fail) throw new Error(__sh.fail);
          const parts = (__sh.queue || []).length ? __sh.queue.shift() : [{text: 'Réponse partagée'}], text = gemTxt(parts); if (onText && text) onText(text); return {parts, cand: {}, text}; }}); });
      assert.deepEqual(await page.evaluate(() => [gemKeyHas(), gemHas(), gemShLeft()]), [false, true, 5]);
      assert.equal(await page.evaluate(() => gemAsk('Bonjour', {sys: 'S', hist: [{role: 'user', text: 'a'}, {role: 'model', text: 'b'}], imgs: ['data:image/png;base64,AAAA'], web: true})), 'Réponse partagée');
      assert.deepEqual(await page.evaluate(() => { const c = __sh.calls[0]; return [c.model, c.contents.length, c.contents[2].parts[0].inlineData.mimeType, c.contents[2].parts[1].text, c.cfg.systemInstruction.parts[0].text, !!c.cfg.tools, gemShLeft()]; }), ['gemini-3.5-flash-lite', 3, 'image/png', 'Bonjour', 'S', true, 4]);
      gem.calls.length = 0; await page.evaluate(() => { coachS = coachNew(); setRoot('coach'); render(); });
      assert.match(await page.locator('#coachpg [data-act="gem-key"]').textContent(), /4 demandes/, '12.174 : 5 par jour, compteur toujours montré');
      await page.evaluate(() => { const o = JSON.parse(localStorage.getItem('rl-gemsh') || '{}'); o.n = GEM_SH_MAX - 3; localStorage.setItem('rl-gemsh', JSON.stringify(o)); render(); });
      assert.match(await page.locator('#coachpg [data-act="gem-key"]').textContent(), /3 demandes/, '12.144 : compteur montré à 5 ou moins');
      await page.evaluate(() => { const o = JSON.parse(localStorage.getItem('rl-gemsh') || '{}'); o.n = 1; localStorage.setItem('rl-gemsh', JSON.stringify(o)); render(); });
      await page.fill('#coachtx', 'Salut'); await tap(page, '[data-act="coach-send"]');
      await page.waitForFunction(() => coachS.msgs.length === 2 && coachS.msgs[1].t === 'Réponse partagée');
      assert.equal(gem.calls.length, 0, 'aucun appel avec une clé perso');
      await page.evaluate(() => { const st = gemShSt(); gemShPut({...st, n: GEM_SH_MAX}); });
      assert.equal(await page.evaluate(() => gemHas()), false);
      await page.fill('#coachtx', 'Encore'); await tap(page, '[data-act="coach-send"]');
      await page.waitForSelector('[data-act="coach-on"]'); assert.match(await page.locator('#coachsc').textContent(), /5 demandes gratuites|5 free requests/);
      assert.equal(await page.evaluate(() => gemAsk('x').catch(e => e.code)), 'shq');
      assert.equal(await page.evaluate(() => { localStorage.removeItem('rl-gemsh'); return gemShLeft(); }), 0, '12.132 : compteur gardé dans la sauvegarde (S.aiq)');
      await page.evaluate(() => { localStorage.removeItem('rl-gemsh'); delete S.aiq; __sh.fail = '429 RESOURCE_EXHAUSTED'; });
      assert.equal(await page.evaluate(() => gemAsk('x').catch(e => e.code)), 'shbusy', '12.132 : 429 par minute = attendre, pas la journée');
      assert.deepEqual(await page.evaluate(() => [gemShLeft(), gemShSt().bz > Date.now(), gemShSt().full]), [5, true, undefined]);
      await page.evaluate(() => { localStorage.removeItem('rl-gemsh'); __sh.fail = '429 RESOURCE_EXHAUSTED: Quota exceeded for metric generate_requests_per_model_per_day, limit: GenerateRequestsPerDayPerProjectPerModel'; });
      assert.equal(await page.evaluate(() => gemAsk('x').catch(e => e.code)), 'shfull'); assert.equal(await page.evaluate(() => gemShLeft()), 0, 'quota du jour vide : noté pour la journée');
      /* 12.132 : modèle introuvable mis de côté, le suivant répond et passe en premier */
      await page.evaluate(() => { localStorage.removeItem('rl-gemsh'); localStorage.removeItem('rl-gemshm'); __sh.fail = ''; __sh.dead = ['gemini-3.5-flash-lite', 'gemini-3.8-flash']; __sh.calls.length = 0; });
      assert.equal(await page.evaluate(() => gemAsk('x')), 'Réponse partagée');
      assert.deepEqual(await page.evaluate(() => [__sh.calls.map(c => c.model), gemShList()[0], Object.keys(gemShM().dead)]), [['gemini-3.5-flash-lite', 'gemini-3.8-flash', 'gemini-flash-lite-latest'], 'gemini-flash-lite-latest', ['gemini-3.5-flash-lite', 'gemini-3.8-flash']]);
      await page.evaluate(() => { __sh.dead = []; localStorage.removeItem('rl-gemshm'); });
      await page.evaluate(k => { localStorage.removeItem('rl-gemsh'); delete S.aiq; __sh.fail = ''; __sh.calls.length = 0; localStorage.setItem('rl-gem', k); }, myKey);
      gem.reply = 'Réponse perso'; gem.status = 200; assert.equal(await page.evaluate(() => gemAsk('y')), 'Réponse perso'); assert.equal(await page.evaluate(() => __sh.calls.length), 0, 'clé perso d’abord');
      gem.status = 429; assert.equal(await page.evaluate(() => gemAsk('z')), 'Réponse partagée', 'clé perso à sa limite : relais par l’IA partagée'); gem.status = 200;
      /* 25. 12.122 : chemin par l'application Gemini pour les images et vidéos d'étirements (copier, puis coller la réponse) */
      await page.evaluate(() => { S.stretches = [{id: 'sx1', n: ['Séance test', 'Séance test'], items: [{n: ['Chat vache', 'Cat cow'], d: 30}, {n: ['Enfant', 'Child'], d: 30}]}]; window.open = u => { window.__opened = u; return null; }; closeAll(); stFillOpen('sx1'); });
      await page.waitForSelector('#gemdlg [data-act="gem-ext"]');
      assert.equal(await page.locator('#gemdlg [data-act="gem-alt"]').count(), 0);
      await tap(page, '[data-act="gem-ext"]');
      assert.match(await page.evaluate(() => window.__opened), /gemini\.google\.com/);
      await page.evaluate(() => { document.getElementById('gemextd').open = true; });
      await tap(page, '[data-act="gem-ext-ok"]'); assert.equal(await page.locator('#gemdlg').count(), 1, 'rien à coller : la fenêtre reste');
      await page.evaluate(() => { const d = document.getElementById('gemextd'); if (d) d.open = true; });
      await page.fill('#gemextta', '### 1. Chat vache\n* **Nom anglais :** Cat Cow\n* **Image :** aucune\n* **Vidéo :** https://www.youtube.com/watch?v=abcdefghijk\n### 2. Enfant\n* **Nom anglais :** Child Pose\n* **Image :** aucune\n* **Vidéo :** https://www.youtube.com/watch?v=lmnopqrstuv');
      await tap(page, '[data-act="gem-ext-ok"]');
      await page.waitForFunction(() => !document.getElementById('gemdlg') && S.stretches[0].items[0].en === 'Cat Cow');
      assert.deepEqual(await page.evaluate(() => S.stretches[0].items.map(it => it.en)), ['Cat Cow', 'Child Pose']);
      await page.evaluate(() => { closeAll(); coachS = coachNew(); setRoot('coach'); render(); });
      await tap(page, '[data-act="coach-topic"][data-k="stretch"]'); await page.waitForFunction(() => coachS.msgs.length >= 1);
      assert.equal(await page.locator('#gemdlg').count(), 0, '12.144 : le sujet Étirements est répondu dans le Coach');
      /* 12.144 : une seule porte, raccourcis, coach = familier, guéri efface la note, options techniques cachées */
      await page.evaluate(() => { closeAll(); setRoot('train'); render(); const b = document.createElement('button'); b.dataset.act = 'ai-menu'; document.getElementById('app').appendChild(b); b.click(); });
      assert.equal(await page.evaluate(() => cur().v), 'coach', 'Assistant IA → Coach');
      await page.evaluate(() => { closeAll(); coachS = coachNew(); S.stretches = S.stretches.length ? S.stretches : [{id: 'sq', n: ['Dos', 'Back'], items: [{n: ['Chat', 'Cat']}]}]; setRoot('stretch'); render(); });
      await tap(page, '[data-act="coach-q"][data-k="st"]'); await page.waitForFunction(() => coachS.msgs.length >= 1 && cur().v === 'coach');
      assert.match(await page.evaluate(() => coachS.msgs[0].t), /étirements sont-ils bons/, 'raccourci : la question arrive dans le Coach');
      assert.equal(await page.evaluate(() => { S.settings.hurt = {shoulder: 2}; S.settings.hurtNote = 'Épaules : mal au développé ; Genoux : craque'; coachHeal('shoulder'); return S.settings.hurtNote; }), 'Genoux : craque', 'guéri : la note de la zone part');
      assert.deepEqual(await page.evaluate(() => { const m = S.settings.mode; const g = GAME(); return [coachTitle(), /Tu es /.test(coachPerTxt()) === !!coachPer(), g || !coachPer()]; }).then(x => [typeof x[0], x[1], x[2]]), ['string', true, true]);
      await page.evaluate(() => { closeAll(); gemDlg({title: 'Test', prompt: 'x', onAnswer: () => {}}); });
      assert.equal(await page.locator('#gemdlg [data-act="gem-alt"]').count(), 0, 'autre IA cachée tant que le coach marche');
      /* 12.145 : le familier écrit lettre par lettre avec sa voix ; coach neutre comme avant */
      await page.evaluate(() => { closeAll(); window.__snd = []; window.__ps = RogueSfx.play; RogueSfx.play = (n, p) => window.__snd.push([n, p]); window.__cp = coachPer; coachPer = () => ({name: 'Braise', sp: 'lutin', img: 'fam/x.webp', base: 'x'});
        coachS = coachNew(); coachS.msgs = [{r: 'u', t: 'Salut'}, {r: 'a', t: 'Bonjour mon ami, prêt pour une belle séance aujourd’hui ?\n<<<HORAIRE\nlundi | repos\n>>>'}]; setRoot('coach'); render(); coachTwStart(1); render(); });
      await page.waitForSelector('#cbtw'); assert.equal(await page.locator('.cbr [data-act="coach-do"]').count(), 0, 'les cartes attendent la fin de l’écriture');
      await page.waitForFunction(() => !document.getElementById('cbtw'), null, {timeout: 6000});
      assert.ok(await page.evaluate(() => __snd.length >= 5 && __snd.every(x => x[0] === 'talk')), 'syllabes de la voix');
      assert.equal(await page.locator('[data-act="coach-do"]').count(), 1, 'carte montrée après l’écriture');
      await page.evaluate(() => { coachS.msgs.push({r: 'a', t: 'Encore une longue phrase pour tester le saut.'}); __snd.length = 0; S.settings.coachVoice = false; coachTwStart(2); render(); });
      await page.waitForSelector('#cbtw'); await page.evaluate(() => document.getElementById('cbtw').click());
      assert.equal(await page.locator('#cbtw').count(), 0, 'toucher la bulle affiche tout'); assert.equal(await page.evaluate(() => __snd.length), 0, 'voix coupée');
      assert.equal(await page.locator('[data-act="coach-voice"]').count(), 1, 'bouton voix avec le familier');
      await page.evaluate(() => { RogueSfx.play = __ps; coachPer = __cp; delete S.settings.coachVoice; coachS = coachNew(); render(); });
      assert.equal(await page.locator('[data-act="coach-voice"]').count(), 0, 'coach neutre : pas de voix');
      await page.evaluate(() => { closeAll(); setRoot('food'); render(); });
      gem.status = 200; await page.evaluate(() => closeAll());
      /* 12.142 : matériel pour les étirements (tapis seulement) : choisi dans la demande, respecté partout ; « Adapter à mon matériel » sur confirmation */
      await page.evaluate(() => { closeAll(); delete S.settings.stEq; openStAi(); });
      await page.waitForSelector('#gemdlg [data-act="st-eq-k"][data-k="mat"]'); await tap(page, '#gemdlg [data-act="st-eq-k"][data-k="mat"]');
      assert.equal(await page.evaluate(() => S.settings.stEq), 'mat');
      assert.match(await page.evaluate(() => gemExtPrompt()), /TOUT sur un tapis, sans aucun équipement/);
      assert.match(await page.evaluate(() => coachSys()), /Étirements :.*tapis/);
      await page.evaluate(() => { closeAll(); S.stretches = (S.stretches || []).filter(r => r.id !== 'sEQ'); S.stretches.push({id: 'sEQ', n: ['Hanches', 'Hanches'], items: [{n: ['Fente basse', 'Fente basse'], sec: 30, sets: 2, sides: 1}, {n: ['Étirement ischios sur banc', 'Étirement ischios sur banc'], sec: 30, sets: 2, yt: 'https://youtu.be/x', img: 'https://a/b.gif'}]});
        window.__ga = gemAsk; gemAsk = async (p, o) => { window.__eqP = [p, !!o.schema]; return JSON.stringify({changements: [{numero: 2, nouveau_nom: 'Étirement ischios allongé au sol', consignes: 'Sur le dos, jambe tendue vers le plafond.', nom_anglais: 'Supine Hamstring Stretch'}]}); }; stEqOpen('sEQ'); });
      await page.waitForSelector('[data-act="st-eq-go"]'); await tap(page, '[data-act="st-eq-go"]'); await page.waitForSelector('[data-act="st-eq-ok"]');
      assert.match(await page.evaluate(() => __eqP[0]), /2\. Étirement ischios sur banc[\s\S]*TOUT sur un tapis/); assert.equal(await page.evaluate(() => __eqP[1]), true);
      assert.equal(await page.evaluate(() => S.stretches.find(r => r.id === 'sEQ').items[1].n[0]), 'Étirement ischios sur banc', 'rien sans confirmation');
      await tap(page, '[data-act="st-eq-ok"]');
      assert.deepEqual(await page.evaluate(() => { gemAsk = __ga; const it = S.stretches.find(r => r.id === 'sEQ').items; return [it[0].n[0], it[1].n[0], it[1].sec, it[1].sets, it[1].img === 'https://a/b.gif', it[1].en]; }), ['Fente basse', 'Étirement ischios allongé au sol', 30, 2, false, 'Supine Hamstring Stretch']);
      await page.evaluate(() => { S.stretches = S.stretches.filter(r => r.id !== 'sEQ'); delete S.settings.stEq; closeAll(); });
      assert.deepEqual(errors, [], 'aucune erreur JS');
      await ctx.close();
      console.log(`OK ${w} px ${lang}`);
    }
  } finally { await browser.close(); }
}
main().catch(e => { console.error(e); process.exit(1); });
