const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {APP_VERSION} = require('../runelift-config');

/* Journal alimentaire : dictée et roue de raccourcis (src/js/nutrition/raccourcis.js).
   Bande du bas : « Ajouter un aliment » en grand (un toucher ouvre la liste comme avant) ; appui long : quatre raccourcis en rangée
   au-dessus du bouton, on glisse et on relâche ; relâcher sans en viser un referme tout (demande du propriétaire). Micro dans « Noter avec le coach » : dictée du
   navigateur (fausse reconnaissance vocale ici), module de l'appli Android (faux module), sinon le clavier. Astuce montrée
   quatre fois au plus. 320, 360 et 390 px, fr et en.
   Usage : node tests/raccourcis-journal-browser.js http://localhost:8770/ */
const BASE = process.argv[2] || 'http://localhost:8770/';

async function open(browser, w, h, lang = 'fr', voix = true) {
  const ctx = await browser.newContext({viewport: {width: w, height: h}, hasTouch: true, isMobile: true, locale: 'fr-CA', reducedMotion: 'reduce'});
  const page = await ctx.newPage();
  page.setDefaultTimeout(7000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route(/^https:\/\//, route => route.abort());
  await page.addInitScript(([v, lang, voix]) => {
    /* fausse reconnaissance vocale : le test dit lui-même les mots (window.__rec) */
    if (voix) window.SpeechRecognition = class { start() { window.__rec = this; window.__recN = (window.__recN || 0) + 1; } stop() { window.__stop = (window.__stop || 0) + 1; if (this.onend) this.onend(); } abort() {} };
    else { try { delete window.SpeechRecognition; delete window.webkitSpeechRecognition; } catch (e) {} Object.defineProperty(window, 'SpeechRecognition', {value: undefined, configurable: true}); Object.defineProperty(window, 'webkitSpeechRecognition', {value: undefined, configurable: true}); }
    if (!localStorage.getItem('carnet-muscu-v1')) localStorage.setItem('carnet-muscu-v1', JSON.stringify({
      settings: {onboarded: true, game: false, lang, unit: 'kg', theme: 'oled', seenVer: v, newsDay: '2026-12-08', obAsk: true, tour: {main: 1, wo: 1, food: 1}, me: {h: 178, age: 30, sex: 'm'}}, body: [{id: 'b', d: '2026-12-01', w: 80, m: {}}]}));
  }, [APP_VERSION, lang, voix]);
  await page.goto(BASE);
  await page.waitForFunction(() => window.rlBoot && typeof fdxAct === 'function' && typeof fdAdd === 'function');
  await page.evaluate(() => { obClose(); closeAll();
    S.food = {mine: [], meals: [], rec: [], log: {[fdToday()]: [['Gruau', 60, 0], ['Poulet grillé', 150, 1]].map(([n, q, m], i) => ({id: 'e' + i, m, n, ref: 'x' + i, per: {k: 120, p: 8, c: 14, f: 3}, q, ul: 'g', ug: 1}))}};
    /* le coach, le scan et l'appareil photo ne partent pas vraiment : on compte seulement les appels */
    window.__n = {go: 0, scan: 0, photo: 0, coach: gemHas()}; fdAiGo = () => { window.__n.go++; }; fdScan = () => { window.__n.scan++; };
    const c0 = HTMLInputElement.prototype.click; HTMLInputElement.prototype.click = function () { if (this.type === 'file' && this.dataset.fdaiimg) window.__n.photo++; else c0.call(this); };
    setRoot('train'); go('food', {}); });
  return {ctx, page, errors};
}
const centre = async (page, sel) => { const b = await page.locator(sel).first().boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
/* appui long sur « Ajouter », puis glisser vers un raccourci (ou rester sur place) ; le doigt reste posé */
async function appuiLong(page, vers) {
  const [x, y] = await centre(page, '.fjfb.add'); await page.mouse.move(x, y); await page.mouse.down(); await page.waitForSelector('#fdxroue');
  if (vers) { const [ix, iy] = await centre(page, `.fdx-it[data-k="${vers}"]`); await page.mouse.move((x + ix) / 2, (y + iy) / 2, {steps: 4}); await page.mouse.move(ix, iy, {steps: 4}); }
  return [x, y];
}
const dire = (page, mots, fini) => page.evaluate(([mots, fini]) => { const r = window.__rec; r.onresult({results: [Object.assign([{transcript: mots}], {isFinal: !!fini})]}); if (fini) r.onend(); }, [mots, fini]);

async function main() {
  const browser = await chromium.launch({headless: true});
  try {
    for (const [w, h] of [[320, 640], [360, 760], [390, 844]]) {
      const {ctx, page, errors} = await open(browser, w, h);
      /* 1. Bande du bas : scan à gauche, « Ajouter un aliment » en grand sur tout le reste de la largeur (choix du propriétaire, 27 déc. 2026) */
      assert.equal(await page.locator('.fjfab .fjfb').count(), 2);
      const band = await page.evaluate(() => { const a = document.querySelector('.fjfb.add').getBoundingClientRect(), s = document.querySelector('.fjfb.s').getBoundingClientRect(); return {txt: document.querySelector('.fjfb.add').textContent.trim(), aw: Math.round(a.width), ar: Math.round(innerWidth - a.right), sl: Math.round(s.left), h: Math.round(a.height), entre: Math.round(a.left - s.right)}; });
      assert.equal(band.txt, 'Ajouter un aliment'); assert.ok(band.aw >= w * .6, `${w} px : bouton en grand (${band.aw})`); assert.ok(band.ar >= 12 && band.ar <= 20, 'jusqu’au bord droit'); assert.ok(band.sl >= 12 && band.sl <= 20, 'scan à gauche'); assert.ok(band.h >= 44 && band.entre >= 6 && band.entre <= 16, 'collé au scan');
      assert.equal(await page.evaluate(() => { const b = document.querySelector('.fjfb.add'); return b.scrollWidth <= b.clientWidth + 1; }), true, `${w} px : le texte du bouton tient`);
      /* 2. Astuce au premier passage, sans gêner les touchers */
      assert.equal(await page.locator('.fdx-tip').count(), 1); assert.match(await page.locator('.fdx-tip').textContent(), /Garde le doigt sur « Ajouter un aliment »/);
      assert.equal(await page.locator('.fdx-tip').evaluate(t => getComputedStyle(t).pointerEvents + '|' + (t.getBoundingClientRect().right <= innerWidth) + '|' + (t.getBoundingClientRect().left >= 0)), 'none|true|true');
      /* 3. Un toucher : la liste des aliments, comme avant */
      await page.locator('.fjfb.add').click(); await page.waitForSelector('#fdq'); assert.equal(await page.locator('#fdxroue').count(), 0);
      await page.evaluate(() => closeAll());
      /* 4. Glisser tout de suite (avant l'appui long) : pas de roue */
      { const [x, y] = await centre(page, '.fjfb.add'); await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x - 40, y - 30, {steps: 3}); await page.waitForTimeout(500); assert.equal(await page.locator('#fdxroue').count(), 0); await page.mouse.up(); await page.evaluate(() => closeAll()); }
      /* 5. Appui long : quatre ronds en rangée au-dessus du bouton, sur toute la largeur, tous à l'écran, sans se chevaucher */
      await appuiLong(page);
      assert.deepEqual(await page.locator('.fdx-it').evaluateAll(g => g.map(b => b.dataset.k + ':' + b.textContent.trim())), ['voix:Dicter', 'photo:Photo', 'scan:Scanner', 'kcal:Calories']);
      const geo = await page.evaluate(() => { const R = [...document.querySelectorAll('.fdx-it')].map(e => e.getBoundingClientRect()), touche = (a, b) => Math.hypot(a.left + a.width / 2 - b.left - b.width / 2, a.top + a.height / 2 - b.top - b.height / 2) < (a.width + b.width) / 2 + 2; /* des ronds : distance entre les centres */
        const bt = document.querySelector('.fjfb.add').getBoundingClientRect(), cx = R.map(r => r.left + r.width / 2), pas = cx.slice(1).map((x, i) => x - cx[i]);
        return {dedans: R.every(r => r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight), libres: R.every((a, i) => R.every((b, j) => i >= j || !touche(a, b))), taille: R.every(r => r.width >= 56 && r.height >= 56), texte: [...document.querySelectorAll('.fdx-it span')].every(s => s.scrollWidth <= s.parentNode.clientWidth), dessus: document.elementFromPoint(R[0].left + 30, R[0].top + 30).closest('.fdx-it') != null,
          rangee: R.every(r => Math.abs(r.top - R[0].top) < 1), auDessus: R.every(r => r.bottom <= bt.top - 8 && r.bottom >= bt.top - 60), reguliers: pas.every(p => p > 0 && Math.abs(p - pas[0]) <= 1), large: cx[0] < innerWidth * .25 && cx[3] > innerWidth * .75}; });
      assert.deepEqual(geo, {dedans: true, libres: true, taille: true, texte: true, dessus: true, rangee: true, auDessus: true, reguliers: true, large: true}, `${w} px : rangée de raccourcis`);
      assert.equal(await page.locator('.fdx-tip').count(), 0, 'l’astuce s’efface dès que les raccourcis s’ouvrent');
      /* relâché sans rien viser : tout se referme (demande du propriétaire), et la liste des aliments ne s'ouvre pas */
      await page.mouse.up(); await page.waitForTimeout(150);
      assert.equal(await page.locator('#fdxroue').count(), 0, 'relâché sans choisir : les raccourcis se ferment'); assert.equal(await page.locator('#fdq').count(), 0, 'pas de liste après un appui long'); assert.equal(await page.evaluate(() => modals.length), 0);
      await page.waitForTimeout(500);
      /* 6. Glisser vers « Calories » et relâcher : ajout rapide */
      await appuiLong(page, 'kcal'); assert.equal(await page.locator('.fdx-it.on').getAttribute('data-k'), 'kcal'); await page.mouse.up(); await page.waitForSelector('#fdqk'); assert.equal(await page.locator('#fdxroue').count(), 0);
      await page.evaluate(() => closeAll()); await page.waitForTimeout(500);
      /* 7. Glisser vers « Scanner » et relâcher */
      await appuiLong(page, 'scan'); assert.equal(await page.locator('.fdx-it.on').getAttribute('data-k'), 'scan'); await page.mouse.up();
      assert.equal(await page.evaluate(() => window.__n.scan), 1); assert.equal(await page.locator('#fdxroue').count(), 0);
      /* revenir sur le bouton éteint le raccourci : relâcher ne lance rien et referme tout */
      { const [x, y] = await appuiLong(page, 'kcal'); await page.mouse.move(x, y, {steps: 4}); assert.equal(await page.locator('.fdx-it.on').count(), 0); await page.mouse.up(); await page.waitForTimeout(150);
        assert.equal(await page.locator('#fdqk').count(), 0); assert.equal(await page.locator('#fdxroue').count(), 0); assert.equal(await page.evaluate(() => modals.length), 0); await page.waitForTimeout(500); }
      /* ouverts, la touche Échap ferme aussi */
      await appuiLong(page); await page.keyboard.press('Escape'); assert.equal(await page.locator('#fdxroue').count(), 0); await page.mouse.up(); await page.waitForTimeout(600); assert.equal(await page.evaluate(() => modals.length), 0);
      /* 7 bis. Le bouton est large : où que le doigt se pose, glisser droit vers le haut allume le rond de sa colonne ; plus haut que les ronds, plus rien */
      { const bb = await page.locator('.fjfb.add').boundingBox(), y = bb.y + bb.height / 2, cy = (await centre(page, '.fjfb.add'))[1];
        for (const [fx, fixe] of [[bb.x + 14, ''], [bb.x + bb.width / 2, ''], [bb.x + bb.width - 14, 'kcal']]) {
          await page.mouse.move(fx, y); await page.mouse.down(); await page.waitForSelector('#fdxroue'); const iy = (await centre(page, '.fdx-it[data-k="voix"]'))[1];
          /* le rond attendu : celui dont le centre est le plus près du doigt, à l'horizontale (à droite du bouton : toujours « Calories ») */
          const k = await page.evaluate(fx => [...document.querySelectorAll('.fdx-it')].map(e => { const r = e.getBoundingClientRect(); return [Math.abs(r.left + r.width / 2 - fx), e.dataset.k]; }).sort((a, b) => a[0] - b[0])[0][1], fx); if (fixe) assert.equal(k, fixe);
          await page.mouse.move(fx, cy - 10, {steps: 2}); assert.equal(await page.locator('.fdx-it.on').count(), 0, 'encore sur le bouton : rien d’allumé');
          await page.mouse.move(fx, iy + 20, {steps: 4}); assert.equal(await page.locator('.fdx-it.on').getAttribute('data-k'), k, `doigt à x = ${Math.round(fx)} : ${k}`);
          await page.mouse.move(fx, iy - 140, {steps: 4}); assert.equal(await page.locator('.fdx-it.on').count(), 0, 'bien plus haut que les ronds : rien');
          await page.mouse.up(); await page.waitForTimeout(150); assert.equal(await page.locator('#fdxroue').count(), 0, 'relâché au-dessus des ronds, rien de visé : fermé'); assert.equal(await page.evaluate(() => modals.length), 0); await page.waitForTimeout(500); } }
      /* 8. Glisser vers « Photo » : « Noter avec le coach » s'ouvre et l'appareil photo est demandé */
      await appuiLong(page, 'photo'); await page.mouse.up(); await page.waitForSelector('#fdai');
      assert.equal(await page.evaluate(() => window.__n.photo), 1); assert.equal(await page.evaluate(() => !!fdxV), false, 'pas d’écoute pour la photo');
      await page.evaluate(() => closeAll());
      /* 9. Glisser vers « Dicter » : la fenêtre s'ouvre, le micro écoute, les mots s'écrivent, puis le coach est appelé une fois */
      await appuiLong(page, 'voix'); assert.equal(await page.locator('.fdx-it.on').getAttribute('data-k'), 'voix'); await page.mouse.up(); await page.waitForSelector('#fdai .fdx-mic.on');
      assert.equal(await page.locator('.fdx-mic').getAttribute('aria-pressed'), 'true'); assert.match(await page.locator('#fdaist').textContent(), /J’écoute/);
      assert.equal(await page.evaluate(() => window.__rec.lang + '|' + fdAI.d + '|' + (fdAI.d === fdToday())), 'fr-CA|' + await page.evaluate(() => fdToday()) + '|true');
      await dire(page, 'deux œufs', false); assert.equal(await page.locator('#fdaitx').inputValue(), 'deux œufs', 'les mots s’écrivent à mesure');
      assert.equal(await page.evaluate(() => window.__n.go), 0, 'rien n’est envoyé pendant la dictée');
      await dire(page, 'deux œufs et deux rôties au beurre', true);
      assert.equal(await page.locator('#fdaitx').inputValue(), 'deux œufs et deux rôties au beurre'); assert.equal(await page.evaluate(() => fdAI.txt), 'deux œufs et deux rôties au beurre');
      assert.equal(await page.evaluate(() => window.__n.go), 1, 'dictée lancée par la roue : le coach répond tout de suite');
      assert.equal(await page.locator('.fdx-mic.on').count(), 0); assert.equal((await page.locator('#fdaist').textContent()).trim(), '');
      /* 10. Micro dans la fenêtre : la dictée s'ajoute au texte déjà écrit, sans rien envoyer ; un 2e toucher arrête */
      await page.locator('.fdx-mic').click(); await page.waitForSelector('.fdx-mic.on');
      await dire(page, 'un café au lait', true);
      assert.equal(await page.locator('#fdaitx').inputValue(), 'deux œufs et deux rôties au beurre, un café au lait'); assert.equal(await page.evaluate(() => window.__n.go), 1, 'micro de la fenêtre : pas d’envoi');
      await page.locator('.fdx-mic').click(); await page.waitForSelector('.fdx-mic.on'); await page.locator('.fdx-mic').click();
      assert.equal(await page.evaluate(() => window.__stop), 1, 'un 2e toucher arrête l’écoute'); assert.equal(await page.locator('.fdx-mic.on').count(), 0);
      assert.match(await page.locator('#fdaist').textContent(), /Je n’ai rien entendu/);
      /* la fenêtre redessinée pendant l'écoute (une photo choisie) ne perd pas les mots */
      await page.locator('.fdx-mic').click(); await dire(page, 'une pomme', false); await page.evaluate(() => fdAiDraw()); assert.equal(await page.locator('.fdx-mic.on').count(), 1, 'le micro reste allumé');
      await dire(page, 'une pomme verte', true); assert.equal(await page.locator('#fdaitx').inputValue(), 'deux œufs et deux rôties au beurre, un café au lait, une pomme verte');
      /* champ retouché à la main pendant la dictée : ce qui est écrit est gardé tel quel */
      await page.locator('.fdx-mic').click(); await dire(page, 'du riz', false); await page.locator('#fdaitx').fill('du riz brun'); await dire(page, 'du riz', true);
      assert.equal(await page.evaluate(() => fdAI.txt), 'du riz brun');
      /* micro bloqué par le navigateur : on le dit, le clavier s'ouvre */
      await page.locator('.fdx-mic').click(); await page.evaluate(() => { const r = window.__rec; r.onerror({error: 'not-allowed'}); r.onend(); });
      assert.match(await page.locator('#fdaist').textContent(), /micro est bloqué[\s\S]*micro de ton clavier/); assert.equal(await page.evaluate(() => document.activeElement.id), 'fdaitx');
      /* onglets : micro pour Repas et Recette, pas pour Étiquette (pas de texte) */
      await page.locator('[data-act="fd-ai-k"][data-k="rec"]').click(); assert.equal(await page.locator('.fdx-mic').count(), 1);
      await page.locator('[data-act="fd-ai-k"][data-k="label"]').click(); assert.equal(await page.locator('.fdx-mic').count(), 0);
      await page.locator('[data-act="fd-ai-k"][data-k="meal"]').click();
      assert.equal(await page.evaluate(() => { const m = document.querySelector('.fdx-mic').getBoundingClientRect(), t = document.querySelector('#fdaitx').getBoundingClientRect(); return m.width >= 44 && m.height >= 44 && m.left >= t.left && m.right <= t.right && m.top >= t.top && parseFloat(getComputedStyle(document.querySelector('#fdaitx')).paddingRight) >= m.width + 8; }), true, `${w} px : micro dans le champ, le texte ne passe pas dessous`);
      /* fermer pendant l'écoute : rien n'est écrit ni envoyé ensuite */
      await page.locator('.fdx-mic').click(); await page.evaluate(() => closeAll()); await page.evaluate(() => { const r = window.__rec; r.onresult({results: [Object.assign([{transcript: 'trop tard'}], {isFinal: true})]}); if (r.onend) r.onend(); });
      assert.equal(await page.evaluate(() => window.__n.go + '|' + !!fdxV + '|' + /trop tard/.test(fdAI.txt)), '1|false|false');
      /* rouvrir la fenêtre alors qu'une vieille écoute traîne : le micro est éteint, un toucher en lance une neuve */
      await page.evaluate(() => fdAiOpen('meal', fdToday(), 0)); await page.locator('.fdx-mic').click(); await page.waitForSelector('.fdx-mic.on');
      { const n1 = await page.evaluate(() => { closeAll(); fdAiOpen('meal', fdToday(), 0); return window.__recN; }); assert.equal(await page.locator('.fdx-mic.on').count(), 0, 'vieille écoute : micro éteint');
        await page.locator('.fdx-mic').click(); await page.waitForSelector('.fdx-mic.on'); assert.equal(await page.evaluate(() => window.__recN), n1 + 1); await dire(page, 'du thé', true); assert.equal(await page.locator('#fdaitx').inputValue(), 'du thé'); await page.evaluate(() => closeAll()); }
      /* 11. Appli Android : le module RLVoice répond ; sans dictée native, on retombe sur celle du navigateur */
      await page.evaluate(() => { window.__cap = window.Capacitor; window.Capacitor = {isNativePlatform: () => true, Plugins: {RLVoice: {listen: o => { window.__nat = o; return Promise.resolve(window.__natR); }}}}; });
      await page.evaluate(() => { window.__natR = {ok: true, text: 'une poutine'}; fdAiOpen('meal', fdToday(), 1); }); await page.locator('.fdx-mic').click();
      await page.waitForFunction(() => document.querySelector('#fdaitx').value === 'une poutine'); assert.deepEqual(await page.evaluate(() => [window.__nat.lang, !!window.__nat.prompt, !!fdxV]), ['fr-CA', true, false]);
      await page.evaluate(() => { window.__natR = {ok: false, err: 'cancel'}; }); await page.locator('.fdx-mic').click(); await page.waitForFunction(() => !fdxV);
      assert.equal(await page.locator('#fdaitx').inputValue(), 'une poutine'); assert.equal((await page.locator('#fdaist').textContent()).trim(), '', 'dictée annulée : aucun message');
      const n0 = await page.evaluate(() => window.__recN);
      await page.evaluate(() => { window.__natR = {ok: false, ios: true}; }); await page.locator('.fdx-mic').click(); await page.waitForFunction(n => window.__recN === n + 1, n0);
      await dire(page, 'et un cola', true); assert.equal(await page.locator('#fdaitx').inputValue(), 'une poutine, et un cola', 'iPhone : dictée du navigateur');
      /* la fenêtre de dictée du téléphone ne répond jamais : un 2e toucher remet le micro au repos */
      await page.evaluate(() => { window.Capacitor.Plugins.RLVoice.listen = () => new Promise(() => {}); }); await page.locator('.fdx-mic').click(); await page.waitForSelector('.fdx-mic.on'); await page.locator('.fdx-mic').click();
      assert.equal(await page.evaluate(() => !!fdxV + '|' + document.querySelectorAll('.fdx-mic.on').length), 'false|0');
      await page.evaluate(() => { window.Capacitor = window.__cap; closeAll(); });
      /* 11 bis. Avec un vrai doigt (toucher envoyé au navigateur) : l'appui long ouvre les raccourcis, relâcher sur place les referme sans
         ouvrir la liste des aliments, glisser allume un raccourci et relâcher le lance ; un toucher bref ouvre toujours la liste */
      { const cdp = await ctx.newCDPSession(page), [x, y] = await centre(page, '.fjfb.add'), doigt = (type, px, py) => cdp.send('Input.dispatchTouchEvent', {type, touchPoints: type === 'touchEnd' || type === 'touchCancel' ? [] : [{x: Math.round(px), y: Math.round(py)}]});
        await doigt('touchStart', x, y); await page.waitForSelector('#fdxroue'); await doigt('touchEnd'); await page.waitForTimeout(450);
        assert.equal(await page.locator('#fdxroue').count(), 0, 'doigt : relâché sans choisir, les raccourcis se ferment'); assert.equal(await page.locator('#fdq').count(), 0, 'doigt : pas de liste après un appui long'); assert.equal(await page.evaluate(() => modals.length), 0);
        await page.waitForTimeout(400);
        /* le téléphone reprend le geste (toucher annulé, le doigt ne peut plus glisser) : les ronds restent, on en touche un ; ou à côté pour fermer */
        await doigt('touchStart', x, y); await page.waitForSelector('#fdxroue'); await doigt('touchCancel'); await page.waitForTimeout(600);
        assert.equal(await page.locator('#fdxroue').count(), 1, 'toucher annulé : les ronds restent'); await page.mouse.click(20, 80); assert.equal(await page.locator('#fdxroue').count(), 0, 'toucher à côté ferme');
        await doigt('touchStart', x, y); await page.waitForSelector('#fdxroue'); await doigt('touchCancel'); await page.waitForTimeout(600);
        await page.locator('.fdx-it[data-k="kcal"]').click(); await page.waitForSelector('#fdqk'); assert.equal(await page.locator('#fdxroue').count(), 0); await page.evaluate(() => closeAll()); await page.waitForTimeout(600);
        await doigt('touchStart', x, y); await page.waitForSelector('#fdxroue'); const [ix, iy] = await centre(page, '.fdx-it[data-k="kcal"]');
        for (let i = 1; i <= 5; i++) await doigt('touchMove', x + (ix - x) * i / 5, y + (iy - y) * i / 5);
        assert.equal(await page.locator('.fdx-it.on').getAttribute('data-k'), 'kcal', 'doigt : le raccourci visé s’allume'); await doigt('touchEnd'); await page.waitForSelector('#fdqk');
        assert.equal(await page.locator('#fdxroue').count(), 0); await page.evaluate(() => closeAll()); await page.waitForTimeout(750);
        await doigt('touchStart', x, y); await page.waitForTimeout(60); await doigt('touchEnd'); await page.waitForSelector('#fdq'); assert.equal(await page.locator('#fdxroue').count(), 0, 'doigt : un toucher bref ouvre la liste');
        await page.evaluate(() => closeAll()); await page.waitForTimeout(750);
        /* le clic fantôme qui suit le relâchement ne touche rien dans la fenêtre que le raccourci vient d'ouvrir (ici : pas d'appareil photo) */
        let choix = 0; const surChoix = () => { choix++; }; page.on('filechooser', surChoix);
        await doigt('touchStart', x, y); await page.waitForSelector('#fdxroue'); const [vx, vy] = await centre(page, '.fdx-it[data-k="voix"]');
        for (let i = 1; i <= 5; i++) await doigt('touchMove', x + (vx - x) * i / 5, y + (vy - y) * i / 5);
        await doigt('touchEnd'); await page.waitForSelector('#fdai .fdx-mic.on'); await page.waitForTimeout(500);
        assert.equal(choix, 0, 'doigt : pas de clic fantôme dans la fenêtre ouverte'); assert.equal(await page.locator('#fdai .fdx-mic.on').count(), 1); assert.equal(await page.evaluate(() => fdAI.k + '|' + !!fdAI.img + '|' + modals.length), 'meal|false|1', 'rien n’a pris le clic');
        page.off('filechooser', surChoix); await page.evaluate(() => { closeAll(); }); await cdp.detach(); }
      /* 12. Un jour à venir : ce qui est dicté par la roue se planifie */
      await page.evaluate(() => { const d = new Date(); d.setDate(d.getDate() + 1); go('food', {d: dkey(d)}); });
      await appuiLong(page, 'voix'); await page.mouse.up(); await page.waitForSelector('#fdai .fdx-mic.on');
      assert.deepEqual(await page.evaluate(() => [fdAI.d > fdToday(), fdAI.pl || 0]), [true, 1]);
      await page.evaluate(() => { closeAll(); back(); });
      /* 13. Quitter le journal avec les raccourcis ouverts (doigt encore posé) : ils se ferment ; plus de bande hors du journal */
      await appuiLong(page); await page.evaluate(() => { setRoot('train'); render(); }); assert.equal(await page.locator('#fdxroue').count(), 0); assert.equal(await page.locator('#fdfab').count(), 0); await page.mouse.up();
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
      assert.deepEqual(errors, []);
      await ctx.close();
    }
    /* 14. Sans dictée du tout (Firefox, vieil APK) : le clavier, avec le mot pour le dire ; l'astuce s'arrête après quatre fois ou dès la roue ouverte */
    const s = await open(browser, 360, 760, 'fr', false);
    await s.page.evaluate(() => fdAiOpen('meal', fdToday(), 0)); await s.page.locator('.fdx-mic').click();
    assert.match(await s.page.locator('#fdaist').textContent(), /dictée n’est pas offerte ici[\s\S]*micro de ton clavier/); assert.equal(await s.page.evaluate(() => document.activeElement.id + '|' + !!fdxV), 'fdaitx|false');
    /* appli Android d'avant le module de dictée : on dit de la mettre à jour ; appli iPhone : le clavier, sans parler d'Android */
    await s.page.evaluate(() => { window.__cap = window.Capacitor; window.Capacitor = {isNativePlatform: () => true, getPlatform: () => 'android', Plugins: {}}; }); await s.page.locator('.fdx-mic').click();
    assert.match(await s.page.locator('#fdaist').textContent(), /Mets à jour l’appli Android pour dicter[\s\S]*micro de ton clavier/);
    await s.page.evaluate(() => { window.Capacitor.getPlatform = () => 'ios'; }); await s.page.locator('.fdx-mic').click();
    assert.match(await s.page.locator('#fdaist').textContent(), /dictée n’est pas offerte ici/); assert.equal(await s.page.locator('#fdaist').evaluate(e => /Android/.test(e.textContent)), false);
    await s.page.evaluate(() => { window.Capacitor = window.__cap; closeAll(); });
    for (let i = 2; i <= 5; i++) { await s.page.reload(); await s.page.waitForFunction(() => window.rlBoot && typeof fdxAct === 'function'); await s.page.evaluate(() => { obClose(); closeAll(); setRoot('train'); go('food', {}); render(); });
      assert.equal(await s.page.locator('.fdx-tip').count(), i <= 4 ? 1 : 0, `astuce au passage ${i}`); }
    assert.deepEqual(s.errors, []); await s.ctx.close();
    const u = await open(browser, 360, 760);
    await appuiLong(u.page); await u.page.mouse.up(); assert.equal(await u.page.evaluate(() => localStorage.getItem('rl-fdx')), 'vu');
    await u.page.reload(); await u.page.waitForFunction(() => window.rlBoot && typeof fdxAct === 'function'); await u.page.evaluate(() => { obClose(); closeAll(); setRoot('train'); go('food', {}); });
    assert.equal(await u.page.locator('.fdx-tip').count(), 0, 'roue déjà ouverte une fois : plus d’astuce'); await u.ctx.close();
    /* 15. Anglais, 320 px */
    const en = await open(browser, 320, 640, 'en');
    await en.page.evaluate(() => { S.settings.lang = 'en'; applyLang(); render(); });
    assert.equal((await en.page.locator('.fjfb.add').textContent()).trim(), 'Add a food'); assert.match(await en.page.locator('.fjfb.add').getAttribute('aria-label'), /Press and hold: shortcuts/);
    await appuiLong(en.page, 'voix');
    assert.deepEqual(await en.page.locator('.fdx-it').evaluateAll(g => g.map(b => b.textContent.trim())), ['Dictate', 'Photo', 'Scan', 'Calories']);
    assert.equal(await en.page.evaluate(() => [...document.querySelectorAll('.fdx-it')].every(e => { const r = e.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && e.querySelector('span').scrollWidth <= e.clientWidth; })), true);
    await en.page.mouse.up(); await en.page.waitForSelector('#fdai .fdx-mic.on');
    assert.equal(await en.page.evaluate(() => window.__rec.lang), 'en-US'); assert.match(await en.page.locator('#fdaist').textContent(), /Listening/); assert.equal(await en.page.locator('.fdx-mic').getAttribute('aria-label'), 'Stop dictating');
    assert.match(await en.page.locator('#fdaib').textContent(), /dictate it with the mic/);
    await dire(en.page, 'two eggs and toast', true); assert.equal(await en.page.locator('#fdaitx').inputValue(), 'two eggs and toast');
    assert.deepEqual(en.errors, []); await en.ctx.close();
    console.log('Raccourcis du journal : « Ajouter un aliment » en grand, quatre raccourcis en rangée à l’appui long (glisser et relâcher ; relâcher sans choisir referme), dictée du navigateur, de l’appli Android et repli sur le clavier, jour à venir, astuce, anglais (320, 360 et 390 px).');
  } finally { await browser.close(); }
}
main().catch(e => { console.error(e); process.exit(1); });
