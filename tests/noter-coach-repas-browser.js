const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {APP_VERSION} = require('../runelift-config');

/* « Noter avec le coach » : le repas où vont les aliments se voit et se choisit (fdAiMeal, food.js ; action fd-ai-m, coach.js).
   Question du propriétaire (27 déc. 2026) : « Quand tu fais le raccourci, voix ou scan, c'est dans quel repas que ça s'ajoute ? »
   Avant : le repas de l'heure, sans le montrer ni pouvoir le changer. Maintenant une rangée « Repas » au-dessus du bouton, sur le
   formulaire, la vérification d'un resto et la question de portion ; elle se change pendant la dictée et pendant que le coach
   regarde, sans rien redessiner ; le message d'ajout dit le repas. Aussi : sur la vérification d'un resto, le nom de l'article se lit
   (la quantité prenait toute la largeur depuis 12.155.0). Le coach est imité (gemAsk), la dictée aussi. 320, 360 et 390 px, fr et en.
   Usage : node tests/noter-coach-repas-browser.js http://localhost:8770/ */
const BASE = process.argv[2] || 'http://localhost:8770/';
const POMME = 'Pomme | 1 moyenne | 95 | 0 | 25 | 0\nYogourt | 175 g | 150 | 9 | 17 | 4';

async function open(browser, w, h, lang = 'fr') {
  const ctx = await browser.newContext({viewport: {width: w, height: h}, hasTouch: true, isMobile: true, locale: 'fr-CA', reducedMotion: 'reduce', serviceWorkers: 'block'});
  const page = await ctx.newPage();
  page.setDefaultTimeout(7000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route(/^https:\/\//, route => route.abort());
  await page.addInitScript(([v, lang]) => {
    /* fausse reconnaissance vocale : le test dit lui-même les mots (window.__rec) */
    window.SpeechRecognition = class { start() { window.__rec = this; } stop() { window.__stop = (window.__stop || 0) + 1; if (this.onend) this.onend(); } abort() {} };
    try { localStorage.setItem('rl-fdx', 'vu'); localStorage.setItem('rl-gem', JSON.stringify({k: 'AIzaTEST-cle-de-test-1234567890'})); } catch (e) {}
    if (!localStorage.getItem('carnet-muscu-v1')) localStorage.setItem('carnet-muscu-v1', JSON.stringify({
      settings: {onboarded: true, game: false, lang, unit: 'kg', theme: 'oled', seenVer: v, newsDay: '2026-12-08', obAsk: true, tour: {main: 1, wo: 1, food: 1}, fdOpt: {share: 0}, me: {h: 178, age: 30, sex: 'm'}}, body: [{id: 'b', d: '2026-12-01', w: 80, m: {}}]}));
  }, [APP_VERSION, lang]);
  await page.goto(BASE);
  await page.waitForFunction(() => window.rlBoot && typeof fdxAct === 'function' && typeof fdAiOpen === 'function');
  await page.evaluate(lang => { obClose(); closeAll(); if (lang === 'en') { S.settings.lang = 'en'; applyLang(); }
    S.food = {mine: [], meals: [], rec: [], log: {}};
    /* le coach imité répond __gem.rep ; avec __gem.attend il ne répond que lorsque le test appelle __gem.lache() (aucune attente chronométrée : une machine lente ne change rien) ;
       les messages affichés sont gardés dans __dit */
    window.__gem = {n: 0, rep: '', attend: false, lache: null}; gemAsk = async () => { const g = window.__gem; g.n++; if (g.attend) await new Promise(r => { g.lache = r; }); return g.rep; };
    window.__dit = []; const t0 = toast; toast = (m, ...a) => { window.__dit.push(String(m)); return t0(m, ...a); };
    setRoot('train'); go('food', {}); render(); }, lang);
  return {ctx, page, errors};
}
const centre = async (page, sel) => { const b = await page.locator(sel).first().boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
/* appui long sur « Ajouter un aliment », glisser vers un raccourci, relâcher */
async function raccourci(page, k) {
  const [x, y] = await centre(page, '.fjfb.add'); await page.mouse.move(x, y); await page.mouse.down(); await page.waitForSelector('#fdxroue');
  const [ix, iy] = await centre(page, `.fdx-it[data-k="${k}"]`); await page.mouse.move((x + ix) / 2, (y + iy) / 2, {steps: 4}); await page.mouse.move(ix, iy, {steps: 4}); await page.mouse.up();
}
const dire = (page, mots, fini) => page.evaluate(([mots, fini]) => { const r = window.__rec; r.onresult({results: [Object.assign([{transcript: mots}], {isFinal: !!fini})]}); if (fini) r.onend(); }, [mots, fini]);
/* la rangée « Repas » telle qu'on la voit */
const rangee = page => page.evaluate(() => { const r = document.querySelector('#fdaim'); if (!r) return null; const c = [...r.children], lab = r.previousElementSibling, a = r.getBoundingClientRect();
  const bt = document.querySelector('#fdaib [data-act="fd-ai-go"], #fdaib [data-act="fd-ai-chk"]'), b = bt ? bt.getBoundingClientRect() : null;
  return {noms: c.map(x => x.textContent), on: c.map((x, i) => x.classList.contains('on') ? i : -1).filter(i => i >= 0), aria: c.map(x => x.getAttribute('aria-pressed')).join(','), titre: lab ? lab.textContent : '', m: fdAI.m,
    tient: r.scrollWidth <= r.clientWidth + 1 && c.every(x => { const q = x.getBoundingClientRect(); return q.left >= 0 && q.right <= innerWidth && q.height >= 24; }),
    auDessus: b ? Math.round(b.top - a.bottom) : null, basBouton: b ? Math.round(b.bottom) : null}; });
const choisir = (page, i) => page.locator(`#fdaim .chip[data-i="${i}"]`).click();
const journal = page => page.evaluate(() => fdDay(fdToday()).map(e => [e.n, e.m, Math.round(fdTot(e).k)]));
/* les messages d'ajout affichés (les récompenses du journal, « Repas noté : +3 Or », passent avant et ne comptent pas ici) */
const dits = page => page.evaluate(() => window.__dit.filter(t => /ajouté|added|Ajouté au plan/.test(t)));
const vider = page => page.evaluate(() => { FD().log = {}; FD().plan = {}; window.__dit.length = 0; closeAll(); render(); });

async function main() {
  const browser = await chromium.launch({headless: true});
  try {
    for (const [w, h] of [[320, 640], [360, 760], [390, 844]]) {
      const {ctx, page, errors} = await open(browser, w, h);
      const NOMS = ['Déjeuner', 'Dîner', 'Souper', 'Collations'];
      /* 1. Raccourci « Dicter » : la fenêtre montre le repas de l'heure, juste au-dessus du bouton, et tout tient dans l'écran */
      await raccourci(page, 'voix'); await page.waitForSelector('#fdai .fdx-mic.on');
      const m0 = await page.evaluate(() => fdMealNow()); let r = await rangee(page);
      assert.ok(r, `${w} px : la rangée « Repas » est là`); assert.deepEqual(r.noms, NOMS); assert.equal(r.titre, 'Repas'); assert.deepEqual(r.on, [m0], 'le repas de l’heure est celui qui est allumé'); assert.equal(r.m, m0);
      assert.equal(r.aria, NOMS.map((_, i) => String(i === m0)).join(','));
      assert.equal(r.tient, true, `${w} px : les repas tiennent dans la largeur`); assert.ok(r.auDessus >= 8 && r.auDessus <= 30, `${w} px : juste au-dessus de « Demander au coach » (${r.auDessus})`);
      assert.ok(r.basBouton <= h, `${w} px : le bouton reste dans l’écran (${r.basBouton})`);
      /* la zone de texte a laissé sa place à la rangée : à 360 px le bouton finissait à 487 px avant la rangée, il n'est pas descendu */
      if (w === 360) assert.ok(r.basBouton <= 490, `le bouton « Demander au coach » n’est pas descendu (${r.basBouton})`);
      assert.equal(await page.evaluate(() => document.querySelector('#fdaim').getBoundingClientRect().top > document.querySelector('#fdaib input[data-fdaiimg]').closest('label').getBoundingClientRect().bottom), true, 'sous le bouton de la photo');
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
      /* 2. Changer de repas pendant la dictée : l'écoute continue, les mots et le message restent, rien n'est envoyé */
      const a = m0 === 3 ? 0 : 3, b = a === 0 ? 2 : 0;
      await dire(page, 'une pomme', false); await choisir(page, a); r = await rangee(page);
      assert.deepEqual([r.on, r.m], [[a], a]); assert.equal(r.aria, NOMS.map((_, i) => String(i === a)).join(','));
      assert.equal(await page.locator('.fdx-mic.on').count(), 1, 'le micro écoute encore'); assert.equal(await page.evaluate(() => window.__stop || 0), 0);
      assert.equal(await page.locator('#fdaitx').inputValue(), 'une pomme'); assert.match(await page.locator('#fdaist').textContent(), /J’écoute/); assert.equal(await page.evaluate(() => window.__gem.n), 0);
      if (w === 360) {
        /* 3. La dictée finie, le coach est appelé : pendant qu'il regarde, le repas se change encore ; les aliments vont dans le dernier choisi et le message le dit */
        await page.evaluate(rep => { window.__gem.attend = true; window.__gem.rep = rep; }, POMME);
        await dire(page, 'une pomme et un yogourt', true); await page.waitForFunction(() => fdAI && fdAI.busy && window.__gem.lache);
        assert.equal(await page.locator('#fdaib [data-act="fd-ai-go"]').isDisabled(), true); assert.deepEqual((await rangee(page)).on, [a], 'le choix fait pendant la dictée est gardé');
        assert.equal(await page.locator('#fdaim .chip:disabled').count(), 0, 'les repas restent utilisables pendant que le coach regarde');
        await choisir(page, b); assert.deepEqual((await rangee(page)).on, [b]); assert.equal(await page.evaluate(() => fdAI.busy), true, 'changer de repas ne relance rien');
        assert.equal(await page.evaluate(() => fdDay(fdToday()).length), 0, 'rien n’est ajouté avant la réponse du coach');
        await page.evaluate(() => { window.__gem.attend = false; window.__gem.lache(); }); await page.waitForFunction(() => fdDay(fdToday()).length === 2);
        assert.deepEqual(await journal(page), [['Pomme', b, 95], ['Yogourt', b, 150]]); assert.equal(await page.evaluate(() => window.__gem.n), 1);
        assert.deepEqual(await dits(page), [`2 aliments ajoutés · ${NOMS[b]}`]); assert.equal(await page.locator('#fdai').count(), 0);
        /* 4. Ouverte depuis un repas : c'est lui qui est allumé, quelle que soit l'heure ; un seul aliment : message au singulier */
        await vider(page); await page.evaluate(() => { window.__gem.rep = 'Œuf | 1 gros | 70 | 6 | 0 | 5'; });
        for (const i of [0, 3]) { await page.evaluate(i => fdAiOpen('meal', fdToday(), i), i); assert.deepEqual((await rangee(page)).on, [i]); await page.evaluate(() => closeAll()); }
        await page.evaluate(() => fdAiOpen('meal', fdToday(), 0)); await page.fill('#fdaitx', 'un œuf'); await page.locator('#fdaib [data-act="fd-ai-go"]').click();
        await page.waitForFunction(() => fdDay(fdToday()).length === 1);
        assert.deepEqual(await journal(page), [['Œuf', 0, 70]]); assert.deepEqual(await dits(page), ['1 aliment ajouté · Déjeuner']);
        /* 5. Étiquette et Recette n'ont pas de rangée (l'étiquette choisit son repas à la portion, une recette n'en a pas) ; de retour sur Repas, le choix est gardé */
        await vider(page); await page.evaluate(() => fdAiOpen('meal', fdToday(), 1)); await choisir(page, 2);
        assert.equal(await page.locator('.fdx-tx.repas').count(), 1);
        await page.locator('[data-act="fd-ai-k"][data-k="label"]').click(); assert.equal(await page.locator('#fdaim').count(), 0);
        await page.locator('[data-act="fd-ai-k"][data-k="rec"]').click(); assert.equal(await page.locator('#fdaim').count(), 0); assert.equal(await page.locator('.fdx-tx.repas').count(), 0, 'la recette garde sa grande zone de texte');
        await page.locator('[data-act="fd-ai-k"][data-k="meal"]').click(); assert.deepEqual((await rangee(page)).on, [2]);
        /* 6. Copier-coller d'une autre IA : même repas choisi */
        await page.evaluate(() => { fdAI.fail = 1; fdAiDraw(); document.querySelector('#fdaialt').open = true; }); await page.fill('#fdaian', POMME); await choisir(page, 3);
        assert.equal(await page.locator('#fdaian').inputValue(), POMME, 'choisir un repas ne vide pas la réponse collée'); await page.locator('[data-act="fd-ai-ok"]').click();
        assert.deepEqual(await journal(page), [['Pomme', 3, 95], ['Yogourt', 3, 150]]); assert.deepEqual(await dits(page), ['2 aliments ajoutés · Collations']);
        /* 7. Question de portion : la rangée est là aussi, et la réponse met tout dans le repas choisi */
        await vider(page); await page.evaluate(() => { window.__gem.rep = JSON.stringify({aliments: [{nom: 'Riz blanc', quantite: '1 tasse', kcal: 205, proteines: 4, glucides: 45, lipides: 0.4}, {nom: 'Poulet', quantite: '120 g', kcal: 200, proteines: 37, glucides: 0, lipides: 5}], question: {texte: 'Le riz : 1 tasse ou 2 ?', aliment: 0, choix: [{libelle: '1 tasse', facteur: 1}, {libelle: '2 tasses', facteur: 2}]}}); fdAiOpen('meal', fdToday(), 1); });
        await page.fill('#fdaitx', 'riz et poulet'); await page.locator('#fdaib [data-act="fd-ai-go"]').click(); await page.waitForSelector('[data-act="fd-ai-q"]');
        r = await rangee(page); assert.deepEqual([r.noms, r.on, r.tient], [NOMS, [1], true]); await choisir(page, 2); await page.locator('[data-act="fd-ai-q"][data-i="1"]').click();
        await page.waitForFunction(() => fdDay(fdToday()).length === 2);
        assert.deepEqual(await journal(page), [['Riz blanc', 2, 410], ['Poulet', 2, 200]]); assert.deepEqual(await dits(page), ['2 aliments ajoutés · Souper']);
        /* 8. Repas ajoutés par le joueur : ils sont dans la rangée, écrits tels quels (jamais lus comme du code), et se choisissent */
        await vider(page); await page.evaluate(() => { FD().mt = ['Avant l’entraînement', '<b>Soir</b>']; window.__gem.rep = 'Banane | 1 | 105 | 1 | 27 | 0'; fdAiOpen('meal', fdToday(), 0); });
        r = await rangee(page); assert.deepEqual(r.noms, [...NOMS, 'Avant l’entraînement', '<b>Soir</b>']); assert.equal(r.tient, true); assert.equal(await page.locator('#fdaim b').count(), 0);
        await choisir(page, 5); await page.fill('#fdaitx', 'une banane'); await page.locator('#fdaib [data-act="fd-ai-go"]').click(); await page.waitForFunction(() => fdDay(fdToday()).length === 1);
        assert.deepEqual(await journal(page), [['Banane', 5, 105]]); assert.deepEqual(await dits(page), ['1 aliment ajouté · <b>Soir</b>']);
        assert.equal(await page.locator('#toast b').count(), 0);
        /* 9. Un jour à venir : le repas choisi vaut aussi pour ce qui est prévu */
        await vider(page); const dm = await page.evaluate(() => { FD().mt = []; const d = new Date(); d.setDate(d.getDate() + 1); const k = dkey(d); go('food', {d: k}); return k; });
        await raccourci(page, 'voix'); await page.waitForSelector('#fdai .fdx-mic.on'); await choisir(page, a); await dire(page, 'une banane', true);
        await page.waitForFunction(d => fdPlan(d).length === 1, dm);
        assert.deepEqual(await page.evaluate(d => [fdPlan(d).map(e => [e.n, e.m]), fdDay(d).length], dm), [[['Banane', a]], 0]); assert.match((await dits(page))[0], /Ajouté au plan/);
        await page.evaluate(() => { closeAll(); back(); });
        /* 10. Sans fenêtre ouverte, l'action ne fait rien (toucher fantôme) */
        await page.evaluate(() => { closeAll(); fdAI = null; fakeAct('fd-ai-m', {i: 2}); });
      } else await page.evaluate(() => closeAll());
      /* 11. Vérification d'un article de resto : le nom se lit (petite case pour la quantité), la rangée est au-dessus de « Ajouter » */
      await vider(page); await page.evaluate(() => fdAiOpen('meal', fdToday(), 1)); await page.fill('#fdaitx', '2 Big Mac du McDo'); await page.locator('#fdaib [data-act="fd-ai-go"]').click();
      await page.waitForSelector('[data-act="fd-ai-chk"]');
      const ch = await page.evaluate(() => { const q = document.querySelector('.fjchkq'), n = document.querySelector('.fjchkn'), x = document.querySelector('.fjchkr [data-act="fd-ai-rm"]').getBoundingClientRect(); return {q: Math.round(q.getBoundingClientRect().width), n: Math.round(n.getBoundingClientRect().width), nom: n.value, lu: n.scrollWidth <= n.clientWidth, qv: q.value, dedans: x.right <= innerWidth}; });
      assert.deepEqual([ch.nom, ch.qv, ch.lu, ch.dedans], ['Big Mac', '2', true, true]); assert.ok(ch.q >= 44 && ch.q <= 70, `${w} px : petite case pour la quantité (${ch.q})`); assert.ok(ch.n >= 120, `${w} px : le nom a sa place (${ch.n})`);
      r = await rangee(page); assert.deepEqual([r.noms, r.on, r.tient, r.titre], [NOMS, [1], true, 'Repas']); assert.ok(r.auDessus >= 4 && r.auDessus <= 30, `au-dessus de « Ajouter » (${r.auDessus})`);
      await choisir(page, 3); await page.locator('[data-act="fd-ai-chk"]').click(); await page.waitForFunction(() => fdDay(fdToday()).length === 1);
      assert.deepEqual(await journal(page), [['Big Mac', 3, 1140]]); assert.deepEqual(await dits(page), ['1 aliment ajouté · Collations']);
      assert.equal(await page.evaluate(() => window.__gem.n), w === 360 ? 5 : 0, 'un article connu du menu ne demande rien au coach');
      assert.deepEqual(errors, []); await ctx.close();
    }
    /* 12. Anglais, 320 px */
    const en = await open(browser, 320, 640, 'en');
    await en.page.evaluate(rep => { window.__gem.rep = rep; fdAiOpen('meal', fdToday(), 3); }, POMME);
    const e = await rangee(en.page); assert.deepEqual([e.noms, e.titre, e.on, e.tient], [['Breakfast', 'Lunch', 'Dinner', 'Snacks'], 'Meal', [3], true]); assert.ok(e.basBouton <= 640);
    await en.page.fill('#fdaitx', 'an apple and a yogurt'); await en.page.locator('#fdaib [data-act="fd-ai-go"]').click(); await en.page.waitForFunction(() => fdDay(fdToday()).length === 2);
    assert.deepEqual(await dits(en.page), ['2 foods added · Snacks']);
    await en.page.evaluate(() => { window.__dit.length = 0; window.__gem.rep = 'Egg | 1 large | 70 | 6 | 0 | 5'; fdAiOpen('meal', fdToday(), 0); }); await en.page.fill('#fdaitx', 'an egg'); await en.page.locator('#fdaib [data-act="fd-ai-go"]').click();
    await en.page.waitForFunction(() => fdDay(fdToday()).length === 3); assert.deepEqual(await dits(en.page), ['1 food added · Breakfast']);
    assert.deepEqual(en.errors, []); await en.ctx.close();
    console.log('Noter avec le coach : le repas se voit et se choisit (formulaire, dictée, pendant que le coach regarde, copier-coller, question de portion, vérification d’un resto, repas du joueur, jour à venir), le message dit le repas, le nom d’un article de resto se lit (320, 360 et 390 px, fr et en).');
  } finally { await browser.close(); }
}
main().catch(e => { console.error(e); process.exit(1); });
