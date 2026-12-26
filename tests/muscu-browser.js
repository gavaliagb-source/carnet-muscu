const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {APP_VERSION} = require('../runelift-config');

/* 12.17.1 : onglet Muscu refait. Accueil (forme du jour compacte après la séance, carte Cycle, Guilde, Séance IA + Séance vide,
   en-tête Routines), cartes de routine, Mon horaire (plein écran, 7 jours sur une ligne, OK fixe), Assistant IA (3 cartes, bouton fixe),
   menus de routine et de dossier en sections, éditeur vide, Coller (focus, sans faux bouton), séance générée sans cardio, titres sans empattements.
   360 et 390 px. Usage : node tests/muscu-browser.js http://localhost:8770/ */
const BASE = process.argv[2] || 'http://localhost:8770/';
const SERIF = /Iowan|Palatino|Georgia|Times/i;

async function open(browser, w, h, doneToday = true) {
  const ctx = await browser.newContext({viewport: {width: w, height: h}, hasTouch: true, isMobile: true, locale: 'fr-CA', reducedMotion: 'reduce'});
  const page = await ctx.newPage();
  page.setDefaultTimeout(7000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route(/^https:\/\//, route => route.abort());
  await page.addInitScript(v => localStorage.setItem('carnet-muscu-v1', JSON.stringify({settings: {onboarded: true, game: true, lang: 'fr', unit: 'lb', theme: 'oled', seenVer: v, newsDay: new Date().toISOString().slice(0, 10), obAsk: true, guideOff: 1, tour: {main: 1, wo: 1}}})), APP_VERSION);
  await page.goto(BASE);
  await page.waitForFunction(() => typeof openTrNew === 'function');
  await page.evaluate(doneToday => {
    obClose(); closeAll();
    const ex = n => ({name: n, sets: 3, reps: '8-10', weight: 100});
    const R = (id, name, xs) => ({id, name, folder: 'push pull leg', exercises: xs.map(ex)});
    S.routines = [R('ra', 'Push A', ['Développé couché incliné (Barre)', 'Butterfly', 'Élévation latérale (Haltères)', 'Dips', 'Extension triceps poulie', 'Développé militaire (Haltères)']),
      R('rb', 'Pull A', ['Tractions', 'Rowing assis', 'Oiseau', 'Curl incliné', 'Face pull']), R('rc', 'Jambes A', ['Hack squat (Machine)', 'Split squat bulgare', 'Leg extension', 'Leg curl', 'Mollets debout', 'Crunch poulie'])];
    S.folders = ['push pull leg'];
    /* tous les jours actifs : le test ne dépend pas du jour de la semaine (avant, il échouait le vendredi en UTC, jour de repos) */
    S.cycle = {on: true, order: ['ra', 'rb', 'rc'], days: [true, true, true, true, true, true, true]};
    const d = n => new Date(Date.now() - n * 864e5).toISOString(), done = (n, r) => ({id: 'h' + n, routineId: r, routineName: S.routines.find(x => x.id === r).name, date: d(n), duration: 50,
      exercises: [{name: 'Développé couché (Barre)', sets: [{w: 100, r: 8, done: true}, {w: 100, r: 8, done: true}]}, {name: 'Marche extérieure', sets: [{w: '', r: 30, u: 'c', done: true}]}]});
    S.history = (doneToday ? [3, 2, 1, 0] : [4, 3, 2]).map((n, i) => done(n, ['ra', 'rb', 'rc'][i % 3]));
    S.settings.folded = {'push pull leg': false};
    setRoot('train'); render();
  }, doneToday);
  return {ctx, page, errors};
}
const noHScroll = page => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);

async function main() {
  const browser = await chromium.launch({headless: true});
  try {
    for (const [w, h] of [[360, 760], [390, 844]]) {
      const {ctx, page, errors} = await open(browser, w, h);
      /* 12.17.5 : même en-tête (titre + cloche) sur les 5 sous-onglets, la barre ne bouge pas */
      const hd = await page.evaluate(() => ['train', 'cardio', 'timers', 'stretch', 'med'].map(v => { setRoot(v); render(); return [document.getElementById('title').textContent, !!document.querySelector('header [data-v="notifs"], header .bellb'), Math.round(document.querySelector('#app .trseg').getBoundingClientRect().top)]; }));
      assert.ok(hd.every(x => x[0] === 'Entraînement' && x[1] && x[2] === hd[0][2]), JSON.stringify(hd));
      await page.evaluate(() => { setRoot('train'); render(); });
      /* Accueil */
      const home = await page.evaluate(() => {
        const q = s => document.querySelector('#app ' + s), cells = [...document.querySelectorAll('#app .tdc .wday')];
        const qa = [...document.querySelectorAll('#app .qact .btn')].map(b => b.getBoundingClientRect());
        return {fline: !!q('.fline[data-act="go"][data-v="recov"]') && /Forme du jour.*Récupération en cours/.test(q('.fline').textContent), oneLine: q('.fline').getBoundingClientRect().height < 60,
          noCycle: !q('.tdc'), sched: !!q('.rt-h [data-act="sched-edit"]'),
          cells: cells.length, cut: cells.filter(c => c.querySelector('span').scrollWidth > c.querySelector('span').clientWidth + 1).length, labels: cells.map(c => c.querySelector('span').textContent),
          rowTop: new Set(cells.map(c => Math.round(c.getBoundingClientRect().top))).size,
          qa: qa.length === 2 && Math.abs(qa[0].top - qa[1].top) < 2, newBtn: !!q('.rt-h [data-act="tr-new"]'), more: !!q('.rt-h [data-act="train-more"]'),
          oldBtns: ['new-folder', 'ai-sub', 'coach-topic', 'new-routine'].filter(a => document.querySelector(`#app .rt-h ~ * [data-act="${a}"], #app > [data-act="${a}"], #app .trow`)).length + document.querySelectorAll('#app .trow').length,
          guild: !!q('.gstrip .qchips'),
          rc: [...document.querySelectorAll('#app .rc2')].map(c => ({n: c.querySelector('.rc2-n').textContent, h: c.querySelector('.rc2-x').getBoundingClientRect().height, lh: parseFloat(getComputedStyle(c.querySelector('.rc2-x')).lineHeight), go: !!c.querySelector('.rc2-go'), m: !!c.querySelector('[data-act="routine-menu"]')})),
          h1: getComputedStyle(document.querySelector('header h1')).fontFamily};
      });
      assert.ok(home.fline && home.oneLine, 'forme du jour sur une ligne');
      assert.ok(home.noCycle && home.sched, '12.93.0 : plus de grosse carte Cycle, petit calendrier dans l’en-tête Routines');
      { const dy = await page.evaluate(() => { setRoot('day'); render(); const r = document.querySelector('#app .dyhero'); /* 26 déc. 2026 : la séance du jour en grande carte */ const t = r ? r.textContent : ''; setRoot('train'); render(); return t; });
        assert.match(dy, /Séance du jour\s*(Push|Pull|Jambes) A[\s\S]*Fait/, 'la séance du jour est dans Jour'); }
      assert.ok(home.qa, 'Séance IA et Séance vide côte à côte'); assert.ok(home.newBtn && home.more); assert.equal(home.oldBtns, 0);
      assert.ok(!home.guild, '12.127.0 : la carte Guilde est dans l’onglet Jour, plus dans Muscu');
      assert.ok(await page.evaluate(() => { setRoot('day'); render(); const ok = !!document.querySelector('#app .gstrip .qchips'); setRoot('train'); render(); return ok; }), 'carte Guilde dans Jour');
      assert.deepEqual(home.rc.map(r => r.n), ['6 exercices', '5 exercices', '6 exercices']);
      for (const r of home.rc) { assert.ok(r.h <= r.lh * 2 + 2, 'aperçu sur 2 lignes au plus'); assert.ok(r.go && r.m); }
      assert.doesNotMatch(home.h1, SERIF);
      assert.ok(await noHScroll(page));
      /* + Nouvelle et ••• */
      await page.click('#app [data-act="tr-new"]');
      assert.deepEqual(await page.$$eval('#trnew .mitem', b => b.map(x => x.dataset.act)), ['new-routine', 'new-folder', 'ai-sub', 'coach-topic'], '12.144 : Importer + Créer avec le coach');
      await page.click('#trnew .fsx');
      await page.click('#app [data-act="train-more"]');
      assert.deepEqual(await page.$$eval('#trmore .mitem', b => b.map(x => x.dataset.act)), ['programs', 'deload-menu']);
      await page.evaluate(() => closeAll());
      /* Mon horaire */
      await page.click('#app [data-act="sched-edit"]');
      await page.waitForSelector('#schedsheet');
      const sc = await page.evaluate(() => { const m = document.querySelector('#schedsheet').closest('.modal'), sh = document.querySelector('#schedsheet'), days = [...sh.querySelectorAll('.cycdays .chip')];
        const sel = [...sh.querySelectorAll('[data-cycfold] option, [data-cycadd] option')].filter(o => !o.value).map(o => o.textContent.trim());
        sh.querySelector('.sbd').scrollTop = 9999;
        return {bg: getComputedStyle(m).backgroundColor, h: Math.round(sh.getBoundingClientRect().height), days: days.length, top: new Set(days.map(d => Math.round(d.getBoundingClientRect().top))).size,
          ok: sh.querySelector('.sft [data-act="close"]').getBoundingClientRect().bottom <= innerHeight, head: sh.querySelector('.fsh').getBoundingClientRect().top, sel, h2: getComputedStyle(sh.querySelector('h2')).fontFamily}; });
      assert.doesNotMatch(sc.bg, /rgba\(0, 0, 0, 0\.\d/, 'fond masqué'); assert.equal(sc.h, h);
      assert.equal(sc.days, 7); assert.equal(sc.top, 1, '7 jours sur une ligne'); assert.ok(sc.ok); assert.ok(sc.head >= 0 && sc.head < 4, 'en-tête fixe');
      assert.deepEqual(sc.sel, ['＋ Dossier', '＋ Routine']); assert.doesNotMatch(sc.h2, SERIF);
      await page.click('#schedsheet .sft [data-act="close"]');
      /* Assistant IA */
      await page.evaluate(() => openAiMenu());
      const ai = await page.evaluate(() => ({cards: [...document.querySelectorAll('#aimenu .aic')].map(b => b.dataset.k || b.dataset.act), foot: !!document.querySelector('#aimenu .sft [data-act="paste"]'), steps: document.querySelector('#aimenu .fssub').textContent, old: document.querySelectorAll('#aimenu .aisteps').length}));
      assert.deepEqual(ai.cards, ['coach', 'imp', 'prog', 'analyse']); assert.ok(ai.foot); assert.match(ai.steps, /L’IA répond directement dans Runelift/); assert.equal(ai.old, 0);
      await page.click('#aimenu [data-act="ai-sub"][data-k="prog"]');
      assert.deepEqual(await page.$$eval('#aisub .mitem', b => b.map(x => x.dataset.k)), ['fresh', 'improve']);
      await page.evaluate(() => closeAll());
      /* Menu d'une routine */
      await page.click('#app .rc2 [data-act="routine-menu"]');
      const rm = await page.evaluate(() => ({sec: [...document.querySelectorAll('#rmenu .msect')].map(x => x.textContent), acts: [...document.querySelectorAll('#rmenu .mitem')].map(x => x.dataset.act), sel: !!document.querySelector('#rmenu select[data-move]')}));
      assert.deepEqual(rm.sec, ['Édition', 'Partage et IA', 'Organisation']);
      assert.deepEqual(rm.acts, ['edit-routine', 'edit', 'dup-routine', 'r-ai', 'share-r', 'del-routine']); assert.ok(rm.sel);
      await page.click('#rmenu [data-act="r-ai"]');
      assert.deepEqual(await page.$$eval('.sheet .mitem', b => b.map(x => x.dataset.act)), ['ai-copy', 'paste', 'ai-share']);
      await page.evaluate(() => closeAll());
      /* Menu d'un dossier */
      await page.click('#app .fhead [data-act="folder-menu"]');
      const fm = await page.evaluate(() => ({sec: [...document.querySelectorAll('#fmenu .msect')].map(x => x.textContent), x: !!document.querySelector('#fmenu .fsx'), cancel: [...document.querySelectorAll('#fmenu button')].some(b => /Annuler/.test(b.textContent))}));
      assert.deepEqual(fm.sec, ['IA', 'Partage et modification', 'Organisation']); assert.ok(fm.x && !fm.cancel);
      await page.evaluate(() => closeAll());
      /* Coller la version de l'IA */
      await page.evaluate(() => openPaste('ra'));
      const pa = await page.evaluate(() => ({focus: document.activeElement && document.activeElement.id, fake: !!document.querySelector('#pastesheet [data-act="paste-clip"]'), clr: document.querySelector('#pastesheet .pclr').classList.contains('hid'), btns: [...document.querySelectorAll('#pastesheet .pbtns .btn')].map(b => b.textContent.trim())}));
      assert.equal(pa.focus, 'pasteTa'); assert.ok(!pa.fake && pa.clr); assert.deepEqual(pa.btns, ['Annuler', 'Appliquer']);
      await page.fill('#pasteTa', 'ROUTINE: Push A\n- Dips | 3 x 8');
      assert.equal(await page.evaluate(() => document.querySelector('#pastesheet .pclr').classList.contains('hid')), false, 'Effacer visible avec du texte');
      await page.click('#pastesheet .pclr');
      assert.equal(await page.inputValue('#pasteTa'), '');
      await page.evaluate(() => closeAll());
      /* Séance générée : pas de cardio */
      const gen = await page.evaluate(() => { const out = []; for (let s = 0; s < 6; s++) { genSt.seed = s; genBuild(); out.push(...genSt.list.map(x => x.e.name)); } return {names: [...new Set(out)], cardio: out.filter(n => isCardio({name: n}))}; });
      assert.ok(gen.names.length > 0); assert.deepEqual(gen.cardio, []);
      /* Éditeur vide */
      await page.evaluate(() => fakeAct('new-routine', {}));
      await page.waitForSelector('#app .empty');
      const ed = await page.evaluate(() => { const e = document.querySelector('#app .empty'), cs = getComputedStyle(e), b = getComputedStyle(e, '::before'), a = getComputedStyle(e, '::after');
        return {smart: !!document.querySelector('#app [data-act="rd-smart"]'), reo: !!document.querySelector('#app [data-act="rd-reorder"]'), text: !!document.querySelector('#app [data-act="rd-text"]'), tips: !!document.querySelector('#app [data-act="rd-tips"]'),
          center: parseFloat(cs.paddingTop) + parseFloat(b.height) / 2, ic: parseFloat(a.top) + parseFloat(a.height) / 2}; });
      assert.ok(!ed.smart && !ed.reo && ed.text && ed.tips); assert.ok(Math.abs(ed.center - ed.ic) <= 1, `icône centrée (${ed.center} / ${ed.ic})`);
      await page.click('#app [data-act="rd-tips"]');
      assert.match(await page.textContent('.sheet'), /échauffement/);
      assert.deepEqual(errors, []);
      await ctx.close();
    }
    /* Avant la séance : carte de récupération complète et bouton Démarrer */
    { const {ctx, page, errors} = await open(browser, 360, 760, false);
      const pre = await page.evaluate(() => ({full: !!document.querySelector('#app .recc .recring'), fline: !!document.querySelector('#app .fline'), go: (() => { setRoot('day'); render(); const g = !!document.querySelector('#app .dyhero [data-act="start"]'); setRoot('train'); render(); return g; })()})); /* 12.93.0 : Démarrer est dans Jour */
      assert.ok(pre.full && !pre.fline, 'carte complète avant la séance'); assert.ok(pre.go);
      assert.deepEqual(errors, []); await ctx.close(); }
    console.log('Muscu : accueil, cartes, Mon horaire, Assistant IA, menus, Coller, séance générée et éditeur vérifiés (360 et 390 px).');
  } finally { await browser.close(); }
}
main().catch(e => { console.error(e); process.exit(1); });
