const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {APP_VERSION} = require('../runelift-config');

/* 12.16 : lecteur d'étirements immersif. Portrait 360 et 390 px, paysage 844×390 et 740×360 : rien ne défile, barre du bas masquée.
   Bouton ? (consignes, chrono en pause puis repris), ••• (ajouter une série, abandonner), × (terminer et enregistrer),
   -15 s / +15 s, couleur de phase (Prépare-toi / Tiens la position), lecteur Lo-Fi (3 pistes, pause, suivante).
   Usage : node tests/stretch-player-browser.js http://localhost:8770/ */
const BASE = process.argv[2] || 'http://localhost:8770/';

async function open(browser, w, h) {
  const ctx = await browser.newContext({viewport: {width: w, height: h}, hasTouch: true, isMobile: true, locale: 'fr-CA', reducedMotion: 'reduce'});
  const page = await ctx.newPage();
  page.setDefaultTimeout(7000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route(/^https:\/\//, route => route.abort());
  await page.route(/\.mp3$/, route => route.fulfill({status: 404, body: ''}));
  await page.addInitScript(v => {
    if (!localStorage.getItem('carnet-muscu-v1')) localStorage.setItem('carnet-muscu-v1', JSON.stringify({settings: {onboarded: true, game: false, lang: 'fr', unit: 'lb', theme: 'oled', seenVer: v, newsDay: '2026-12-08', obAsk: true, tour: {main: 1, wo: 1}, name: 'Test'}}));
  }, APP_VERSION);
  await page.goto(BASE);
  await page.waitForFunction(() => typeof startStretchObj === 'function' && typeof Lofi === 'object');
  await page.evaluate(() => {
    obClose(); closeAll();
    startStretchObj({id: 'st_t', n: ['Après Lower', 'After Lower'], items: [
      {n: ['Quadriceps couché sur le côté', 'Side-lying quad'], k: 'hold', sec: 30, sets: 1, sides: true, note: 'Genou vers l’arrière, bassin stable.'},
      {n: ['Ischios debout', 'Standing hamstrings'], k: 'hold', sec: 30, sets: 2},
      {n: ['Chat-vache', 'Cat-cow'], k: 'reps', reps: 10, sets: 1}]});
  });
  await page.waitForSelector('#stpw');
  return {ctx, page, errors};
}
const fits = page => page.evaluate(() => {
  const bad = [...document.querySelectorAll('#stpw *')].filter(e => { if (e.classList.contains('stbgi')) return false; const r = e.getBoundingClientRect(); return r.height && (r.bottom > innerHeight + 1 || r.right > innerWidth + 1 || r.left < -1); });
  return {scroll: document.documentElement.scrollHeight <= innerHeight + 1, bad: bad.map(e => e.className.baseVal ?? e.className).slice(0, 4),
    nav: getComputedStyle(document.querySelector('nav')).display, header: getComputedStyle(document.querySelector('header')).display};
});

async function main() {
  const browser = await chromium.launch({headless: true});
  try {
    /* 1. Mise en page sans défilement, portrait et paysage */
    for (const [w, h, land] of [[360, 740, false], [390, 844, false], [844, 390, true], [740, 360, true]]) {
      const {ctx, page, errors} = await open(browser, w, h);
      const f = await fits(page);
      assert.deepEqual(f, {scroll: true, bad: [], nav: 'none', header: 'none'}, `${w}×${h} : tout tient sur un écran`);
      assert.equal(await page.locator('.strn2').isVisible(), land, 'nom de la routine visible seulement en paysage');
      if (land) {
        const [l, r] = await Promise.all(['.stleft', '.stright'].map(sel => page.locator(sel).boundingBox()));
        assert.ok(l.x + l.width <= r.x + 1 && Math.abs(l.y - r.y) < h / 2, 'paysage : deux colonnes');
      }
      assert.deepEqual(errors, []);
      await ctx.close();
    }

    const {ctx, page, errors} = await open(browser, 390, 844);
    /* 2. Barre du haut, points de progression, sous-titre, « Ensuite » */
    assert.match(await page.locator('.stbc').textContent(), /Étirement 1 \/ 3/);
    assert.equal(await page.locator('.stdots i').count(), 3);
    assert.equal(await page.locator('.stdots i.on').count(), 1);
    assert.equal((await page.locator('.sttitle').textContent()).trim(), 'Quadriceps couché sur le côté', 'titre complet');
    assert.equal((await page.locator('.stsub2').textContent()).trim(), 'Côté gauche · 30 s');
    assert.match(await page.locator('.stnextp').textContent(), /Ensuite : Côté droit \(30 s\)/);

    /* 3. Couleur de phase : ambre pour Prépare-toi, accent du thème pour Tiens la position */
    const phase = () => page.evaluate(() => { const w = document.getElementById('stpw'), c = getComputedStyle(w); return [w.classList.contains('prep'), c.getPropertyValue('--ph').trim(), document.getElementById('stph').textContent]; });
    let [prep, ph, txt] = await phase();
    assert.equal(prep, true); assert.equal(txt, 'Prépare-toi');
    const vars = await page.evaluate(() => { const c = getComputedStyle(document.documentElement); return [c.getPropertyValue('--warm').trim(), c.getPropertyValue('--accent').trim()]; });
    assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('.stbig')).backgroundColor), await page.evaluate(w => { const d = document.createElement('i'); d.style.color = w; document.body.append(d); const c = getComputedStyle(d).color; d.remove(); return c; }, vars[0]), 'bouton Pause ambre pendant Prépare-toi');
    await page.evaluate(() => { stp.end = Date.now() - 1; stTick(); });
    [prep, ph, txt] = await phase();
    assert.equal(prep, false); assert.equal(txt, 'Tiens la position');
    assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('.stbig')).color), await page.evaluate(() => { const d = document.createElement('i'); d.style.color = 'var(--accent-ink)'; document.body.append(d); const c = getComputedStyle(d).color; d.remove(); return c; }), 'icône Pause lisible (encre du thème)');

    /* 4. -15 s et +15 s */
    const left = () => page.evaluate(() => Math.round((stp.end - Date.now()) / 1000));
    const l0 = await left();
    await page.locator('[data-act="st-add15"]').click();
    assert.ok(Math.abs(await left() - (l0 + 15)) <= 1);
    await page.locator('[data-act="st-sub15"]').click();
    await page.locator('[data-act="st-sub15"]').click();
    assert.ok(Math.abs(await left() - (l0 - 15)) <= 1, '-15 s');
    await page.locator('[data-act="st-sub15"]').click();
    assert.ok(await left() >= 0, 'jamais sous zéro');

    /* 5. Bouton ? : consignes, chrono en pause pendant la lecture, reprise à la fermeture */
    await page.evaluate(() => { stp.end = Date.now() + 20000; stDraw(false); });
    await page.locator('[data-act="st-help"]').click();
    assert.match(await page.locator('.modal .sthelp').textContent(), /Genou vers l’arrière/);
    assert.ok(await page.evaluate(() => stp.paused > 0), 'chrono en pause');
    await page.locator('.modal .sthelp .btn.primary').click();
    assert.equal(await page.evaluate(() => stp.paused), null, 'chrono reparti');

    /* 6. Bouton ••• : ajouter une série, abandonner (avec confirmation) */
    await page.locator('[data-act="st-more"]').click();
    await page.locator('.modal [data-act="st-addset"]').click();
    assert.equal(await page.evaluate(() => stp.rt.items[0].sets), 2, 'série ajoutée');
    assert.equal(await page.locator('.modal').count(), 0);
    await page.locator('[data-act="st-more"]').click();
    assert.equal(await page.locator('.modal [data-act="st-quit"]').count(), 1);
    await page.evaluate(() => closeAll());

    /* 7. Lecteur Lo-Fi : pistes, pause, suivante (réglage gardé) */
    assert.match(await page.locator('#lofit').textContent(), /Sunlight Through Curtains/);
    await page.locator('[data-act="lofi-next"]').click();
    assert.match(await page.locator('#lofit').textContent(), /Measured Reach/);
    await page.locator('[data-act="lofi-tog"]').click();
    const on = await page.evaluate(() => S.settings.stLofi);
    await page.locator('[data-act="lofi-tog"]').click();
    assert.notEqual(await page.evaluate(() => S.settings.stLofi), on, 'le choix musique on/off est gardé');
    assert.deepEqual(await page.evaluate(() => LOFI.map(x => x[0])), ['sunlight_through_curtains', 'measured_reach', 'windowpane_warmth']);

    /* 8. Répétitions : le gros bouton devient « Fait », -15/+15 désactivés */
    await page.evaluate(() => { const k = stp.steps.findIndex(x => x.k === 2); stGoto(k); stp.end = Date.now() - 1; stTick(); });
    assert.equal(await page.locator('.stbig').getAttribute('data-act'), 'st-next');
    assert.equal(await page.locator('[data-act="st-sub15"]').isDisabled(), true);
    assert.equal((await page.locator('#sttxt').textContent()).trim(), '10');

    /* 9. Bouton × : terminer et enregistrer, puis écran de fin et retour */
    await page.locator('[data-act="st-x"]').click();
    await page.locator('.modal [data-act="st-fin"]').click();
    assert.equal(await page.evaluate(() => S.stretchLog.length), 1, 'séance enregistrée');
    assert.match(await page.locator('#stpl').textContent(), /Bravo/);
    await page.locator('#stpl [data-act="st-done"]').click();
    assert.equal(await page.evaluate(() => cur().v), 'stretch');
    assert.notEqual(await page.evaluate(() => getComputedStyle(document.querySelector('nav')).display), 'none', 'barre du bas de retour');
    assert.equal(await page.evaluate(() => document.body.classList.contains('stimm')), false);
    assert.deepEqual(errors, []);
    await ctx.close();

    /* 10. Anglais */
    const en = await open(browser, 390, 844);
    await en.page.evaluate(() => { S.settings.lang = 'en'; applyLang(); stDraw(true); });
    assert.match(await en.page.locator('.stbc').textContent(), /Stretch 1 \/ 3/);
    assert.match(await en.page.locator('.stnextp').textContent(), /Next: Right side/);
    assert.match(await en.page.locator('.stlofi').textContent(), /Lo-Fi Stretching/);
    await en.ctx.close();
    console.log('Lecteur d’étirements : plein écran sans défilement (360, 390, paysage 844 et 740), boutons ?, •••, ×, -15/+15, couleurs de phase, Lo-Fi, fr et en.');
  } finally { await browser.close(); }
}
main().catch(e => { console.error(e); process.exit(1); });
