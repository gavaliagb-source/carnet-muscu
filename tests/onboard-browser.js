const assert = require('node:assert/strict');
const {chromium} = require('playwright');
/* Accueil d'un nouveau joueur : 4 affiches sans rien de coupé (petit téléphone, Fold, paysage, fr et en), puis les 3 questions, « Tout est prêt » et ses 3 sorties.
   Usage : node tests/onboard-browser.js http://localhost:8770/ */
const BASE = process.argv[2] || 'http://localhost:8770/';
(async () => {
  const browser = await chromium.launch();
  const open = async (w, h, locale) => { const ctx = await browser.newContext({viewport: {width: w, height: h}, hasTouch: true, isMobile: true, locale, serviceWorkers: 'block'}), page = await ctx.newPage(), errors = [];
    page.setDefaultTimeout(8000); page.on('pageerror', e => errors.push(e.message)); page.on('response', r => { if (/assets\/onboard/.test(r.url()) && r.status() >= 400) errors.push(r.url()); });
    await page.route(/^https:\/\//, r => r.abort()); await page.goto(BASE); await page.waitForSelector('#obcar'); return {ctx, page, errors}; };
  for (const [w, h, l] of [[360, 600, 'fr-CA'], [320, 568, 'fr-CA'], [384, 832, 'en-US'], [768, 860, 'fr-CA'], [800, 360, 'en-US']]) {
    const {ctx, page, errors} = await open(w, h, l);
    for (let i = 0; i < 4; i++) {
      await page.evaluate(i => { clearInterval(obCarT); const c = document.querySelector('#obcar'); c.scrollTo({left: i * c.clientWidth, behavior: 'instant'}); }, i); await page.waitForTimeout(250);
      const bad = await page.evaluate(i => { const s = document.querySelectorAll('.ob-sl')[i], tx = s.querySelector('.obtx').getBoundingClientRect(), bot = document.querySelector('.ob-bot').getBoundingClientRect(), top = document.querySelector('.ob-top').getBoundingClientRect(), out = [];
        const land = bot.left > tx.right - 60; if (!land && tx.bottom > bot.top + 1) out.push('texte sous les boutons'); if (tx.bottom > innerHeight) out.push('texte hors écran'); if (bot.bottom > innerHeight + 1 || bot.top < 0) out.push('boutons hors écran');
        s.querySelectorAll('.obpan').forEach(p => { const b = p.getBoundingClientRect(); if (b.top < top.bottom - 6 || b.bottom > tx.top + 4 || b.left < 0 || b.right > innerWidth) out.push(p.className + ' ' + [b.top, b.bottom, top.bottom, tx.top].map(Math.round)); });
        s.querySelectorAll('img').forEach(m => { if (!m.complete || !m.naturalWidth) out.push('image ' + m.src); }); return out; }, i);
      assert.deepEqual(bad, [], `${w}x${h} ${l} affiche ${i + 1}`);
    }
    assert.deepEqual(errors, []); await ctx.close();
  }
  for (const go of ['wo', 'village', '']) {
    const {ctx, page, errors} = await open(384, 832, 'fr-CA');
    await page.click('[data-act="ob-try"]'); await page.waitForSelector('.obs-toi');
    assert.match(await page.textContent('.obs-toi .ob-sub'), /modifier plus tard/);
    if (go) { /* 12.147.0 : infos du corps, en lb puis en kg : le poids suit */
      await page.click('[data-k="sex"][data-v="m"]'); await page.evaluate(() => { obSt.d.dob = '1996-05-05'; obRender(); }); await page.fill('#ob_w', '180'); await page.click('[data-k="unit"][data-v="kg"]'); assert.equal(await page.inputValue('#ob_w'), '81.6'); await page.fill('#ob_cm', '178'); await page.click('[data-act="ob-next"]'); }
    else await page.click('[data-act="ob-skip"]');
    await page.click('[data-act="ob-next"]'); await page.click('[data-act="ob-seg"][data-k="days"][data-v="3"]'); await page.click('[data-act="ob-next"]');
    if (!go) await page.click('.ob-mode >> nth=1'); await page.click('[data-act="ob-next"]'); await page.waitForSelector('.obs-ready');
    assert.equal(await page.locator('.ob-wk .on').count(), 3); assert.equal(await page.locator('[data-go="village"]').count(), go ? 1 : 0, 'carnet seul : pas de Village');
    const kc = go ? await page.textContent('.ob-kc b') : ''; assert.equal(await page.locator('.ob-kc').count(), go ? 1 : 0, 'objectif montré seulement avec les infos'); assert.equal(await page.evaluate(() => S.body.length + '|' + (S.settings.sex || '')), '0|', 'rien d’enregistré avant la fin');
    if (process.env.SHOTS && go === 'wo') await page.screenshot({path: process.env.SHOTS + '/ob_ready.png'});
    /* revenir changer le nombre de séances refait le programme */
    /* audit du 25 déc. 2026 : rapports d'erreur et statistiques seulement avec l'accord du joueur ; la case n'est pas cochée d'avance et reste comme il l'a laissée */
    assert.equal(await page.isChecked('#ob_diag'), false, 'case « Aider à améliorer Runelift » non cochée d’avance'); assert.equal(await page.evaluate(() => diagSet() + '|' + bugAuto() + '|' + useAgreed()), 'false|false|false', 'rien ne part avant la réponse');
    if (go === 'wo') await page.check('#ob_diag');
    await page.click('[data-act="ob-back"]'); await page.click('[data-act="ob-back"]'); await page.click('[data-act="ob-seg"][data-k="days"][data-v="4"]'); await page.click('[data-act="ob-next"]'); await page.click('[data-act="ob-next"]');
    assert.equal(await page.locator('.ob-wk .on').count(), 4);
    assert.equal(await page.isChecked('#ob_diag'), go === 'wo', 'la case garde son état quand on revient en arrière');
    await page.click(go ? `[data-act="ob-end"][data-go="${go}"]` : '[data-act="ob-end"]:not([data-go])'); await page.waitForFunction(() => !document.getElementById('ob'));
    const r = await page.evaluate(() => ({on: S.settings.onboarded, act: !!S.active, v: cur().v, n: S.routines.length, game: GAME(), goal: S.settings.goal, sch: S.schedule.filter(x => x && x !== 'rest').length}));
    assert.ok(r.on && r.n >= 2 && r.goal === 4 && r.sch === 4, JSON.stringify(r)); assert.equal(await page.evaluate(() => [S.settings.diag && S.settings.diag.a, bugAuto(), useAgreed(), !!(S.settings.diag && S.settings.diag.t)].join()), go === 'wo' ? '1,true,true,true' : '0,false,false,true', 'réponse de l’accueil gardée avec sa date'); assert.equal(r.act, go === 'wo'); if (go === 'village') assert.equal(r.v, 'village'); assert.equal(r.game, !!go);
    if (go) { const g = await page.evaluate(() => { const n = fdTarget(); return [n.kcal.toLocaleString(LOC()) + ' kcal', U(), S.settings.sex, S.body[0].w]; }); assert.ok(g[0].length > 6 && g[1] === 'kg' && g[2] === 'm' && g[3] === 81.6, g.join()); assert.match(kc, /kcal · \d+ g/); }
    assert.deepEqual(errors, []); await ctx.close();
  }
  await browser.close(); console.log('Accueil OK');
})().catch(e => { console.error(e); process.exit(1); });
