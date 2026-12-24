const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {APP_VERSION} = require('../runelift-config');

/* 12.17.6 : séance active refaite. Carte d'exercice (nom + cible + •••, note et total par côté, suggestion compacte),
   bas de liste (Terminer / Abandonner), chrono plein écran, mode Focus (nom complet, total, miniatures), menu d'exercice
   (Actions / Réglages), calculateur de disques et échauffement avec ×, filtres compacts, paysage en 2 colonnes.
   Usage : node tests/seance-browser.js http://localhost:8770/ */
const BASE = process.argv[2] || 'http://localhost:8770/';

async function open(browser, w, h, init) {
  const ctx = await browser.newContext({viewport: {width: w, height: h}, hasTouch: true, isMobile: true, locale: 'fr-CA', reducedMotion: 'reduce'});
  const page = await ctx.newPage();
  page.setDefaultTimeout(7000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route(/^https:\/\//, route => route.abort());
  await page.addInitScript(v => localStorage.setItem('carnet-muscu-v1', JSON.stringify({settings: {onboarded: true, game: false, lang: 'fr', unit: 'lb', theme: 'oled', seenVer: v, newsDay: new Date().toISOString().slice(0, 10), obAsk: true, guideOff: 1, tour: {main: 1, wo: 1}}})), APP_VERSION);
  if (init) await page.addInitScript(init);
  await page.goto(BASE);
  await page.waitForFunction(() => typeof foldAct === 'function');
  await page.evaluate(() => {
    obClose(); closeAll();
    const ex = (n, sets, reps, w, rest) => ({name: n, sets, reps, weight: w, rest});
    S.routines = [{id: 'rj', name: 'Jambes A', exercises: [ex('Hack squat (Machine)', 3, '8-10', 220, 180), ex('Split squat bulgare (Haltères)', 3, '8-12', 40, 120), ex('Leg extension (Machine)', 3, '10-12', 150, 90)]}];
    S.history = [{id: 'h1', routineId: 'rj', routineName: 'Jambes A', date: new Date(Date.now() - 4 * 864e5).toISOString(), duration: 60, exercises: S.routines[0].exercises.map(e => ({name: e.name, sets: [1, 2, 3].map(() => ({w: e.weight, r: 10, done: true}))}))}];
    S.exNotes = S.exNotes || {}; S.side = {}; S.side[exerciseKey('Hack squat (Machine)')] = {on: true, bar: 0};
    startWorkout('rj'); render();
    try { setExNote && setExNote('Hack squat (Machine)', 'Amplitude max, 1–2 RIR'); } catch (e) {}
    render();
  });
  return {ctx, page, errors};
}
const offscreen = (page, sel) => page.evaluate(sel => [...document.querySelectorAll(sel)].filter(e => { const r = e.getBoundingClientRect(); return r.height && (r.right > innerWidth + 1 || r.left < -1 || r.bottom > innerHeight + 1); }).map(e => e.className || e.tagName), sel);

async function main() {
  const browser = await chromium.launch({headless: true});
  try {
    for (const [w, h] of [[360, 760], [390, 844]]) {
      const {ctx, page, errors} = await open(browser, w, h);
      /* Carte d'exercice */
      const c = await page.evaluate(() => { const k = document.querySelector('#wex0'), h3 = k.querySelector('.wxh h3'), lh = parseFloat(getComputedStyle(h3).lineHeight);
        return {lines: Math.round(h3.getBoundingClientRect().height / lh), sub: k.querySelector('.wxs').textContent.trim(), menu: !!k.querySelector('.wxh [data-act="ex-menu"]'), side: (k.querySelector('.wxside') || {}).textContent || '',
          sug: !!k.querySelector('.sug2 .sugr [data-act="apply-sug"]') && !!k.querySelector('.sug2 .sugr [data-act="inc-menu"]'), oldSide: !!k.querySelector('.sidenote'), cols: [...k.querySelectorAll('.colhead span')].map(x => x.textContent)}; });
      assert.equal(c.lines, 1, 'nom sur une ligne'); assert.match(c.sub.replace(/\s+/g, ' '), /^3×8-10 · 3 min$/); assert.ok(c.menu);
      assert.match(c.side, /Charge par côté/); assert.doesNotMatch(c.side, /total/, '12.101.0 : pas de total pendant la séance'); assert.ok(c.sug && !c.oldSide); assert.deepEqual(c.cols.slice(0, 4), ['#', 'Précédent', 'lb/côté', 'Rép.']);
      assert.deepEqual(await offscreen(page, '#wex0 .wxh *'), []);
      /* Bas de liste */
      const foot = await page.$$eval('#app .wofoot .btn', b => b.map(x => x.dataset.act));
      assert.deepEqual(foot, ['finish', 'cancel-workout']);
      assert.equal(await page.$$eval('#app .btn.primary[data-act="finish"]', x => x.length), 0, 'un seul gros Terminer (en haut)');
      /* Repos : bandeau puis plein écran */
      await page.evaluate(() => fakeAct('done', {e: '0', s: '0'}));
      await page.waitForSelector('#timer.show');
      const ban = await page.evaluate(() => { const t = document.querySelector('#timer').getBoundingClientRect(), n = document.querySelector('nav').getBoundingClientRect(); return t.bottom <= n.top + 1; });
      assert.ok(ban, 'bandeau Repos au-dessus de la barre du bas');
      await page.evaluate(() => bigTimerOpen());
      const ft = await page.evaluate(() => ({lab: document.querySelector('#fstimer .btlab').textContent, btns: [...document.querySelectorAll('#fstimer .btbtns button')].map(b => b.textContent), prog: document.querySelector('#fstimer .btprog').getBoundingClientRect().height, font: getComputedStyle(document.getElementById('btv')).fontFamily}));
      assert.equal(ft.lab, 'REPOS'); assert.deepEqual(ft.btns, ['−15 s', '+30 s', 'Passer']); assert.ok(ft.prog <= 4.5, 'barre fine'); assert.doesNotMatch(ft.font, /Georgia|Palatino|Iowan|Times/i);
      assert.deepEqual(await offscreen(page, '#fstimer *'), []);
      await page.evaluate(() => { bigTimerClose(); fakeAct('timer-stop', {}); });
      /* Mode Focus */
      await page.evaluate(() => { fakeAct('focus-tog', {}); });
      const f = await page.evaluate(() => { const n = document.querySelector('#app .focus .fname'); return {cut: n.scrollWidth > n.clientWidth + 1, name: n.textContent, tot: (document.querySelector('#app .focus .ftot') || {}).textContent, set: document.querySelector('#app .fset').textContent, last: document.querySelector('#app .focus .small.muted[style*="center"]').textContent, strip: document.querySelectorAll('#app .fstrip button').length, exit: !!document.querySelector('#app .focus .fexit')}; });
      assert.ok(!f.cut); assert.equal(f.name, 'Hack squat (Machine)'); assert.match(f.tot || '', /= 220 lb au total/); assert.equal(f.set, 'Série 2 / 3');
      assert.match(f.last, /Dernière fois : 110×10/); assert.equal(f.strip, 3); assert.ok(f.exit);
      await page.click('#app .fstrip [data-e="2"]');
      assert.match(await page.textContent('#app .focus .fname'), /Extension|Leg/);
      await page.evaluate(() => { fakeAct('focus-tog', {}); });
      /* Menu d'un exercice */
      await page.evaluate(() => openExMenu(0));
      const m = await page.evaluate(() => ({sec: [...document.querySelectorAll('#exmenu .msect')].map(x => x.textContent), tiles: [...document.querySelectorAll('#exmenu .xmt')].map(x => x.dataset.act), x: !!document.querySelector('#exmenu .fsx'), foot: [...document.querySelectorAll('#exmenu .xmfoot .btn')].map(x => x.dataset.act), side: !!document.querySelector('#exmenu .xmset [data-act^="side"], #exmenu .xmset .seg')}));
      assert.deepEqual(m.sec, ['Actions', 'Réglages']); assert.deepEqual(m.tiles, ['exo', 'ex-replace', 'ex-hurt', 'coach-form', 'wo-reorder', 'wo-ss-pick', 'warm-auto-m', 'plates', 'conv']);
      assert.ok(m.x && m.side); assert.deepEqual(m.foot, ['ex-del', 'close']);
      assert.deepEqual(await offscreen(page, '#exmenu .xmt'), []);
      const rows = await page.evaluate(() => [...document.querySelectorAll('#exmenu .xmrow > summary')].map(x => [x.querySelector('.xml').textContent.trim(), x.querySelector('.xmv').textContent.trim()]));
      assert.deepEqual(rows.map(r => r[0]), ['Comment tu écris la charge :', 'Augmentation suggérée :', 'Quand augmenter :', 'Un côté à la fois :', 'Repos après chaque série :', 'Note :']);
      assert.equal(rows[0][1], 'Un seul côté'); assert.equal(rows[1][1], '+5 lb'); assert.equal(rows[2][1], 'Toutes les séries'); assert.equal(rows[3][1], 'Non'); assert.equal(rows[4][1], '180 s');
      await page.click('#exmenu .xmrow[data-xm="rest"] > summary');
      await page.selectOption('#exmenu select[data-exrest]', '90');
      assert.equal(await page.textContent('#exmenu .xmrow[data-xm="rest"] .xmv'), '90 s', 'valeur du résumé mise à jour');
      assert.deepEqual(await offscreen(page, '#exmenu .xmfoot .btn'), []);
      await page.evaluate(() => closeAll());
      /* Disques et échauffement : × en haut */
      await page.evaluate(() => openPlates('220', 'Hack squat (Machine)'));
      const pl = await page.evaluate(() => ({x: !!document.querySelector('#plates .fsx'), opts: [...document.querySelectorAll('#pltb option')].map(o => o.textContent), ok: !!document.querySelector('#plates [data-act="close"].primary')}));
      assert.ok(pl.x && pl.ok); assert.ok(pl.opts.includes('Aucune (machine)'));
      await page.evaluate(() => { document.getElementById('pltb').value = '0'; fakeAct('plt-sides', {n: '1'}); });
      await page.evaluate(() => { const b = document.querySelector('#pltsd [data-n="1"]'); b.click(); });
      assert.match(await page.textContent('#plates .pltsum'), /À mettre : 45 × 4 \+ 35 \+ 5 lb/);
      assert.equal(await page.$$eval('#plates .pl2', x => x.length), 6);
      assert.ok(await page.evaluate(() => { const s = document.getElementById('pltb'); return s.scrollWidth <= s.clientWidth + 1; }), 'barre lisible');
      await page.evaluate(() => { closeAll(); openWarmAuto(0); });
      const wm = await page.evaluate(() => ({x: !!document.querySelector('#warmsheet .fsx'), cancel: [...document.querySelectorAll('#warmsheet button')].some(b => b.textContent.trim() === 'Annuler')}));
      assert.ok(wm.x && !wm.cancel);
      /* Ajouter un exercice : filtres compacts */
      await page.evaluate(() => { closeAll(); fakeAct('add-exo', {}); });
      await page.waitForTimeout(700);
      assert.ok(await page.evaluate(() => new Set([...document.querySelectorAll('#pkchips .chip')].map(c => Math.round(c.getBoundingClientRect().top))).size <= 3 && document.querySelector('#pkres .pkrow').getBoundingClientRect().top < innerHeight * .7), 'filtres compacts, liste visible dès l’ouverture');
      await page.evaluate(() => closeAll());
      assert.deepEqual(errors, []);
      await ctx.close();
    }
    /* Paysage : 2 colonnes, panneau d'action, chrono centré */
    for (const [w, h] of [[844, 390], [800, 360]]) {
      const {ctx, page, errors} = await open(browser, w, h);
      await page.waitForSelector('#foldside .fdact');
      const p = await page.evaluate(() => ({head: document.querySelector('#foldside .fdah b').textContent, tot: (document.querySelector('#foldside .ftot') || {}).textContent, add: [...document.querySelectorAll('#foldside .fdadd .btn')].map(b => b.dataset.act), tabs: document.querySelectorAll('#foldside .fdtabs button').length}));
      assert.match(p.head, /Prochaine série — Série 1 \/ 3/); assert.match(p.tot || '', /220 lb/); assert.deepEqual(p.add, ['add-exo', 'cardio-add']); assert.equal(p.tabs, 3);
      const vis = await page.evaluate(() => { const g = document.querySelector('#foldside .fdgo').getBoundingClientRect(), n = document.querySelector('nav').getBoundingClientRect(), t = document.querySelector('header [data-act="finish"]').getBoundingClientRect(); return g.bottom <= n.top && g.top >= 0 && t.right <= innerWidth && t.top >= 0; });
      assert.ok(vis, 'Valider et Terminer visibles');
      await page.click('#foldside .fdgo');
      assert.equal(await page.evaluate(() => S.active.exercises[0].sets[0].done), true, 'la série est validée depuis le panneau');
      await page.evaluate(() => bigTimerOpen());
      assert.deepEqual(await offscreen(page, '#fstimer *'), [], `chrono en paysage ${w}×${h}`);
      assert.deepEqual(errors, []);
      await ctx.close();
    }
    /* Téléphone pliable fermé en pleine séance alors que l'événement « resize » se perd (bug du 24 déc. 2026) : une seule colonne, puis deux en le rouvrant */
    {
      const {ctx, page, errors} = await open(browser, 850, 900, () => addEventListener('resize', e => { if (window.__mute) e.stopImmediatePropagation(); }, true));
      await page.waitForSelector('#foldside');
      await page.evaluate(() => { window.__mute = 1; });
      await page.setViewportSize({width: 360, height: 840}); await page.waitForTimeout(1300);
      const st = () => page.evaluate(() => ({side: !!document.getElementById('foldside'), cls: document.body.classList.contains('fold'), over: document.documentElement.scrollWidth > innerWidth + 1, card: document.querySelector('[id^="wex"]').getBoundingClientRect().width}));
      const a = await st(); assert.ok(!a.side && !a.cls && !a.over && a.card > 300, 'fermé : une colonne ' + JSON.stringify(a));
      await page.setViewportSize({width: 850, height: 900}); await page.waitForTimeout(1300);
      const b = await st(); assert.ok(b.side && b.cls, 'rouvert : deux colonnes');
      /* Courbe d'un exercice sans charge : des répétitions, pas « 0 → 0 lb » */
      const g = await page.evaluate(() => { const mk = (i, w, r) => ({id: 'z' + i, routineName: 'P', date: new Date(Date.now() - (9 - i) * 864e5).toISOString(), duration: 60, exercises: [{name: 'Tractions (Lesté)', sets: [{w, r, done: true}]}]}); S.history = [mk(1, '', 8), mk(2, 25, 10), mk(3, '', 12)]; RC = {}; return foldSpark('Tractions (Lesté)').replace(/<[^>]*>/g, ''); });
      assert.match(g, /Répétitions max.*8 → 12\s*$/s);
      assert.deepEqual(errors, []);
      await ctx.close();
    }
    console.log('Séance active : carte, suggestion, bas de liste, repos, plein écran, Focus, menu d’exercice, disques, échauffement, ajout, paysage (360, 390, 844 et 800 px).');
  } finally { await browser.close(); }
}
main().catch(e => { console.error(e); process.exit(1); });
