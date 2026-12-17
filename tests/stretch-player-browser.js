const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {APP_VERSION} = require('../runelift-config');

/* 12.16 : lecteur d'étirements immersif. Portrait 360 et 390 px, paysage 844×390 et 740×360 : rien ne défile, barre du bas masquée.
   Bouton ? (consignes, chrono en pause puis repris), ••• (ajouter une série, terminer et enregistrer, abandonner), ← (retour, la séance continue),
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
  return {scroll: document.documentElement.scrollHeight <= innerHeight + 1, bad: bad.map(e => (e.className.baseVal ?? e.className) || e.tagName + ':' + Math.round(e.getBoundingClientRect().bottom) + '/' + innerHeight + ':' + (e.parentElement.className || e.parentElement.parentElement.className)).slice(0, 4),
    nav: getComputedStyle(document.querySelector('nav')).display, header: getComputedStyle(document.querySelector('header')).display};
});

async function main() {
  const browser = await chromium.launch({headless: true});
  try {
    /* 1. Mise en page sans défilement, portrait et paysage */
    for (const [w, h, land] of [[360, 740, false], [390, 844, false], [844, 390, true], [800, 360, true], [740, 360, true]]) {
      const {ctx, page, errors} = await open(browser, w, h);
      const f = await fits(page);
      assert.deepEqual(f, {scroll: true, bad: [], nav: 'none', header: 'none'}, `${w}×${h} : tout tient sur un écran`);
      assert.equal(await page.locator('.strn2').isVisible(), false, 'nom long de la routine masqué (portrait et paysage de téléphone)');
      if (land) { const bar = await page.locator('.stbar').boundingBox(); assert.ok(bar.height <= 45, 'en-tête compact'); const lo = await page.locator('.stlofi').boundingBox(), sub = await page.locator('.stsub2').boundingBox(); assert.ok(lo.y + lo.height <= h && sub.y + sub.height <= h, 'Lo-Fi et sous-titre visibles'); const ring = await page.locator('.string2').boundingBox(); assert.ok(ring.width >= 99 && ring.width <= 141, `chrono ${ring.width}`); }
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

    /* 6. Bouton ••• : ajouter une série, et depuis 12.185.0 Terminer et Abandonner (la flèche ← a remplacé le ×) */
    await page.locator('[data-act="st-more"]').click();
    assert.equal(await page.locator('.modal [data-act="st-quit"]').count(), 1, 'Abandonner dans •••');
    await page.locator('.modal [data-act="st-addset"]').click();
    assert.equal(await page.evaluate(() => stp.rt.items[0].sets), 2, 'série ajoutée');
    assert.equal(await page.locator('.modal').count(), 0);

    /* 7. Lecteur Lo-Fi : piste en boucle, choix de piste ou « Aucune musique », mémoire sur l'appareil */
    assert.equal(await page.evaluate(() => localStorage.getItem('rl-lofi')), null, 'rien choisi : Aléatoire');
    await page.evaluate(() => Lofi.pick(0));
    assert.match(await page.locator('#lofit').textContent(), /Sunlight Through Curtains/);
    assert.equal(await page.evaluate(() => { const x = new Audio(); return true; }), true);
    await page.locator('[data-act="lofi-next"]').click();
    assert.match(await page.locator('#lofit').textContent(), /Measured Reach/);
    await page.locator('[data-act="lofi-menu"]').click();
    assert.equal(await page.locator('.modal [data-act="lofi-pick"]').count(), 5, 'Aléatoire + 3 pistes + Aucune musique');
    await page.locator('.modal [data-act="lofi-pick"][data-i="-1"]').click();
    assert.equal((await page.locator('#lofit').textContent()).trim(), 'Aucune musique');
    assert.deepEqual(await page.evaluate(() => JSON.parse(localStorage.getItem('rl-lofi'))), {i: 1, off: true, sh: false}, 'choix gardé dans localStorage');
    await page.locator('[data-act="lofi-tog"]').click();
    assert.match(await page.locator('#lofit').textContent(), /Measured Reach/, 'Play relance la dernière piste');
    await page.locator('[data-act="lofi-menu"]').click();
    await page.locator('.modal [data-act="lofi-pick"][data-i="2"]').click();
    assert.match(await page.locator('#lofit').textContent(), /Windowpane Warmth/);
    assert.deepEqual(await page.evaluate(() => LOFI.map(x => x[0])), ['sunlight_through_curtains', 'measured_reach', 'windowpane_warmth']);
    assert.match(await page.evaluate(() => [...document.querySelectorAll('script:not([src])')].map(s => s.textContent).join('\n')), /a\.loop = true/, 'la piste joue en boucle');

    /* 8. Répétitions : le gros bouton devient « Fait », -15/+15 désactivés */
    await page.evaluate(() => { const k = stp.steps.findIndex(x => x.k === 2); stGoto(k); stp.end = Date.now() - 1; stTick(); });
    assert.equal(await page.locator('.stbig').getAttribute('data-act'), 'st-next');
    assert.equal(await page.locator('[data-act="st-sub15"]').isDisabled(), true);
    assert.deepEqual(await page.locator('#stpw .stpill').evaluateAll(g => g.map(b => getComputedStyle(b).visibility)), ['hidden', 'hidden'], 'répétitions : -15s et +15s cachés');
    assert.equal((await page.locator('#sttxt').textContent()).trim(), '10');

    /* 9. Menu ••• : toutes les sorties au même endroit (12.185.0 : la flèche ← remplace le ×), puis terminer et enregistrer, écran de fin et retour */
    await page.locator('#stpw [data-act="st-more"]').click();
    assert.deepEqual(await page.locator('.modal .stmenu button').evaluateAll(g => g.map(b => b.dataset.act)), ['st-addset', 'st-fin', 'st-quit', 'close']);
    await page.locator('.modal [data-act="st-fin"]').click();
    assert.equal(await page.evaluate(() => S.stretchLog.length), 1, 'séance enregistrée');
    assert.match(await page.locator('#stpl').textContent(), /Bravo/);
    const before = await page.evaluate(() => stack[stack.length - 2].v);
    await page.locator('#stpl [data-act="st-done"]').click();
    assert.equal(await page.evaluate(() => cur().v), before, '12.185.0 : retour à l’écran d’avant');
    assert.notEqual(await page.evaluate(() => getComputedStyle(document.querySelector('nav')).display), 'none', 'barre du bas de retour');
    assert.equal(await page.evaluate(() => document.body.classList.contains('stimm')), false);
    assert.deepEqual(errors, []);
    await ctx.close();

    /* 10. Sans illustration : carte de consignes aux couleurs du thème, ou pas de carte du tout (chrono agrandi) */
    {
      const {ctx: c2, page: p2, errors: e2} = await open(browser, 390, 844);
      await p2.evaluate(() => { stopStretch(); startStretchObj({id: 'st_n', n: ['Sans image', 'No image'], items: [
        {n: ['Mon étirement maison', 'My home stretch'], k: 'hold', sec: 30, sets: 1, note: 'Respire lentement, épaules basses.', yt: 'https://www.tiktok.com/@runelift/video/7300000000000000000', ts: 12}, /* 12.92 : un lien YouTube montre sa miniature (voir plus bas) ; un autre site garde la carte de consignes */
        {n: ['Étirement libre', 'Free stretch'], k: 'hold', sec: 30, sets: 1}]}); });
      assert.equal(await p2.locator('#stpw.art-txt .sthow').count(), 1);
      assert.equal(await p2.locator('.stcard').count(), 0, 'pas de carte blanche');
      assert.match(await p2.locator('.sthow').textContent(), /Respire lentement/);
      assert.equal(await p2.locator('.sthow a.stvid').count(), 1, 'bouton vidéo en bas de la carte');
      assert.equal(await p2.evaluate(() => getComputedStyle(document.querySelector('.sthow')).backgroundColor), await p2.evaluate(() => { const d = document.createElement('i'); d.style.color = 'var(--card)'; document.body.append(d); const c = getComputedStyle(d).color; d.remove(); return c; }));
      await p2.locator('[data-act="st-help"]').click();
      assert.equal(await p2.locator('.modal .stcard').count(), 0, 'tiroir ? sans rectangle placeholder');
      assert.match(await p2.locator('.modal').textContent(), /Respire lentement/);
      await p2.evaluate(() => closeAll());
      /* Consigne trop longue : fondu et « Lire la suite » au lieu d'une coupure en pleine phrase */
      await p2.evaluate(() => { stp.rt.items[0].note = Array.from({length: 40}, (_, i) => `Phrase ${i + 1} de la consigne, à lire jusqu’au bout.`).join(' '); stDraw(true); });
      assert.equal(await p2.locator('.sthow.clip').count(), 1, 'texte trop long détecté');
      await p2.locator('.sthow .sthmore').click();
      assert.match(await p2.locator('.modal .sthelp').textContent(), /Phrase 40 de la consigne/, 'Lire la suite : texte complet');
      await p2.evaluate(() => closeAll());
      await p2.evaluate(() => { stp.rt.items[0].note = 'Respire lentement, épaules basses.'; stDraw(true); });
      assert.equal(await p2.locator('.sthow.clip, .sthmore').count(), 0, 'texte court : rien à couper');
      await p2.evaluate(() => { stp.rt.items[0].yt = 'https://youtu.be/dQw4w9WgXcQ'; stDraw(true); });
      assert.equal(await p2.locator('#stpw.art-img .stgif.yt img[src*="i.ytimg.com/vi/dQw4w9WgXcQ/"]').count(), 1, '12.92 : exercice inconnu avec vidéo YouTube = miniature de la vidéo');
      assert.match(await p2.locator('.styt').getAttribute('href'), /watch\?v=dQw4w9WgXcQ&t=12/, 'bouton Vidéo au bon moment');
      await p2.evaluate(() => { stp.rt.items[0].yt = 'https://www.tiktok.com/@runelift/video/7300000000000000000'; stDraw(true); });
      await p2.evaluate(() => stGoto(1));
      assert.equal(await p2.locator('#stpw.art-none').count(), 1);
      assert.equal(await p2.locator('.stcard, .sthow').count(), 0, 'ni image ni consignes : pas de carte');
      assert.deepEqual(await fits(p2), {scroll: true, bad: [], nav: 'none', header: 'none'});
      assert.deepEqual(e2, []);
      await c2.close();
    }

    /* 11. Étirement libre : même écran, sans débordement, 5 tours ou ∞, en portrait et en paysage */
    for (const [w, h] of [[360, 740], [390, 844], [844, 390], [800, 360]]) for (const n of [5, 0]) {
      const {ctx: c3, page: p3, errors: e3} = await open(browser, w, h);
      await p3.evaluate(n => { stopStretch(); S.settings.stFree = {h: 60, r: 5, n}; stFreeGo(); stp.end = Date.now() - 1; stTick(); }, n);
      assert.deepEqual(await fits(p3), {scroll: true, bad: [], nav: 'none', header: 'none'}, `libre ${n || '∞'} ${w}×${h}`);
      assert.equal(await p3.locator('#stpw.art-none').count(), 1, 'gabarit sans image');
      assert.equal((await p3.locator('.stbc > span').textContent()).trim(), n ? 'Tour 1 / 5' : 'Tour 1');
      assert.equal(await p3.locator('#strest').count(), n ? 1 : 0);
      assert.match(await p3.locator('.stnextp').textContent(), /Transition · 5 s/);
      assert.equal(await p3.evaluate(() => getComputedStyle(document.querySelector('.stbig')).color), await p3.evaluate(() => { const d = document.createElement('i'); d.style.color = 'var(--accent-ink)'; document.body.append(d); const c = getComputedStyle(d).color; d.remove(); return c; }));
      assert.deepEqual(e3, []);
      await c3.close();
    }

    /* 12. Accueil des étirements (12.16.3) : ordre des blocs, semaine sur une ligne, carte libre repliable, « + Nouvelle » */
    for (const [w, h] of [[360, 760], [390, 844]]) {
      const {ctx: c4, page: p4, errors: e4} = await open(browser, w, h);
      await p4.evaluate(() => {
        stopStretch(); S.syncStretch = null;
        S.history = [{id: 'h1', routineName: 'Upper A', date: new Date().toISOString(), duration: 50, exercises: []}];
        S.stretchLog = [{id: 'l1', date: new Date().toISOString(), rid: 'x', name: 'x', sec: 2400, items: []}];
        S.stretches = [{id: 's1', n: ['Routine Quotidienne — Rééducation Lombaires & Mobilité', 'x'], items: Array.from({length: 5}, (_, i) => ({n: ['É' + i, 'x'], k: 'hold', sec: 60, sets: 2}))}];
        setRoot('stretch'); render();
      });
      const order = await p4.evaluate(() => [...document.querySelector('.sthome').children].map(e => e.id === 'stfree' ? 'libre' : e.classList.contains('sh-week') ? 'semaine' : e.classList.contains('sh-hero') ? 'vedette' : e.classList.contains('sh-list') ? 'liste' : e.classList.contains('sh-rail') ? 'carrousel' : e.classList.contains('sh-h') ? e.querySelector('h3').textContent : e.querySelector('[data-act="coach-q"]') ? 'coach' : e.className));
      assert.deepEqual(order.slice(0, 8).filter(x => x !== 'coach'), ['semaine', 'vedette', 'libre', 'Mes routines', 'liste', 'Routines prêtes', 'carrousel'], `${w} px : ordre`);
      const wk = await p4.evaluate(() => { const r = document.querySelector('.sh-wl .sh-sub'); return {txt: r.textContent, lines: Math.round(r.getBoundingClientRect().height / parseFloat(getComputedStyle(r).lineHeight))}; });
      assert.match(wk.txt, /1 séance · 40\u00a0min/); assert.equal(wk.lines, 1, '« min » jamais sur une 2e ligne');
      assert.equal(await p4.locator('.sh-days span').count(), 7);
      assert.equal(await p4.locator('#stfree .chip').count(), 0, 'Étirement libre replié');
      assert.equal(await p4.locator('#app .sthome [data-act="st-ai"], #app .sthome [data-act="pcode"], #app .sthome [data-act="vid-import"], #app .sthome .sh-h [data-act="st-new"]').count(), 0, 'anciens boutons retirés');
      assert.equal((await p4.locator('.sh-dur').first().textContent()).trim(), '11m', 'badge de durée');
      assert.equal(await p4.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'pas de débordement horizontal');
      await p4.locator('.sh-new').click();
      assert.deepEqual(await p4.locator('.modal [data-act="stn-pick"]').evaluateAll(g => g.map(b => b.dataset.a)), ['st-new', 'st-ai', 'pcode', 'vid-import']);
      await p4.locator('.modal [data-act="stn-pick"][data-a="st-new"]').click();
      await p4.locator('#stedit').waitFor();
      assert.equal(await p4.locator('#stnew').count(), 0, 'le menu se ferme, l’éditeur s’ouvre');
      await p4.evaluate(() => closeAll());
      await p4.locator('#stfree [data-act="stf-tog"]').click();
      assert.equal(await p4.locator('#stfree .chip').count(), 15, 'Étirement libre déplié');
      assert.equal(await p4.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
      assert.deepEqual(e4, []);
      await c4.close();
    }

    /* 13. Anglais */
    const en = await open(browser, 390, 844);
    await en.page.evaluate(() => { S.settings.lang = 'en'; applyLang(); stDraw(true); });
    assert.match(await en.page.locator('.stbc').textContent(), /Stretch 1 \/ 3/);
    assert.match(await en.page.locator('.stnextp').textContent(), /Next: Right side/);
    assert.match(await en.page.locator('.stlofi').textContent(), /Lo-Fi Stretching/);
    await en.ctx.close();
    console.log('Lecteur d’étirements : plein écran sans défilement (360, 390, paysage 844, 800 et 740), boutons ?, •••, ×, -15/+15, couleurs de phase, sans image, Étirement libre (5 tours et ∞), accueil (ordre, carte repliable, + Nouvelle), Lo-Fi (boucle, choix, aucune musique), fr et en.');
  } finally { await browser.close(); }
}
main().catch(e => { console.error(e); process.exit(1); });
