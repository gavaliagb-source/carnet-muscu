const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {APP_VERSION} = require('../runelift-config');

/* 12.17.2 : onglet Profil refait. Accueil (✎, carte Poids à un bouton, bilan de l'année fermable, filtres de l'historique),
   Statistiques (4 KPIs dont Médailles cliquable, 4 blocs), Bilans (Semaine | Mois | Année), Muscles (Carte | Radar | Rangs + période),
   Records & Top, Mesures et progrès (Objectif | Mesures | Photos), Rapport mensuel sans cardio, questionnaire avec × à chaque étape.
   360 et 390 px. Usage : node tests/profil-browser.js http://localhost:8770/ */
const BASE = process.argv[2] || 'http://localhost:8770/';

async function open(browser, w, h, lang = 'fr') {
  const ctx = await browser.newContext({viewport: {width: w, height: h}, hasTouch: true, isMobile: true, locale: 'fr-CA', reducedMotion: 'reduce', timezoneId: 'America/Toronto'});
  const page = await ctx.newPage();
  page.setDefaultTimeout(7000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.clock.setFixedTime(new Date('2026-12-08T20:00:00-05:00'));
  await page.route(/^https:\/\//, route => route.abort());
  await page.addInitScript(([v, lang]) => { localStorage.setItem('carnet-muscu-v1', JSON.stringify({settings: {onboarded: true, game: true, lang, unit: 'lb', theme: 'oled', seenVer: v, newsDay: '2026-12-08', obAsk: true, guideOff: 1, cbHide: 1, tour: {main: 1, wo: 1}, name: 'Gavalia', sex: 'm', ht: 178, goal: 4, obj: 'muscle'}})); }, [APP_VERSION, lang]);
  await page.goto(BASE);
  await page.waitForFunction(() => typeof vBilans === 'function');
  await page.evaluate(() => {
    obClose(); closeAll();
    const day = (m, d) => new Date(2026, m, d, 18).toISOString();
    const lift = (m, d, i) => ({id: 'h' + m + '-' + d, routineName: ['Push A', 'Pull A', 'Jambes A'][i % 3], date: day(m, d), duration: 55,
      exercises: [{name: 'Développé couché (Barre)', sets: [{w: 185, r: 8, done: true}, {w: 185, r: 8, done: true}]}, {name: 'Marche extérieure', sets: [{w: '', r: 30, u: 'c', done: true}]}]});
    S.history = [[10, 20], [10, 27], [11, 1], [11, 3], [11, 5]].map(([m, d], i) => lift(m, d, i));
    S.history.push({id: 'c1', routineName: 'Cardio', date: day(11, 7), duration: 30, exercises: [{name: 'Course', sets: [{w: '', r: 30, u: 'c', kc: 300, done: true}]}]});
    S.stretchLog = [{id: 's1', date: day(11, 6), name: 'Après Upper', sec: 420, items: []}];
    S.medLog = [{id: 'm1', date: day(11, 8), kind: 'coh', name: 'Cohérence cardiaque', sec: 300}];
    S.body = [[11, 1, 186], [11, 4, 185], [11, 7, 184]].map(([m, d, w], i) => ({id: 'b' + i, d: `2026-${m + 1}-0${d}`.replace(/-(\d)-/, '-0$1-'), w}));
    S.body.push({id: 'n1', d: '2026-12-08', n: {kcal: 2500, prot: 150}});
    try { localStorage.removeItem('rl-yb'); localStorage.removeItem('rl-hf'); localStorage.removeItem('rl-bt'); } catch (e) {}
    histF = 'all'; bodyTab = 'obj';
    setRoot('profile'); render();
  });
  return {ctx, page, errors};
}

async function main() {
  const browser = await chromium.launch({headless: true});
  try {
    for (const [w, h] of [[360, 760], [390, 844]]) {
      const {ctx, page, errors} = await open(browser, w, h);
      /* Accueil Profil */
      const pf = await page.evaluate(() => ({cust: !!document.querySelector('#app .pfhead .pfcust[data-act="pfcust"]'), oldLink: [...document.querySelectorAll('#app .linkbtn')].some(b => /Personnaliser le profil/.test(b.textContent)),
        wBtns: [...document.querySelectorAll('#app .wcard .btn')].map(b => b.dataset.act + ':' + b.textContent.trim()), meEdit: !!document.querySelector('#app .wcard [data-act="me-edit"]'),
        yban: !!document.querySelector('#app .yban [data-act="yb-x"]'), chips: [...document.querySelectorAll('#app .hfilt .chip')].map(c => c.textContent), sw: document.documentElement.scrollWidth <= innerWidth}));
      assert.ok(pf.cust && !pf.oldLink, 'bouton ✎ à la place du lien du bas');
      assert.ok(!pf.meEdit); assert.equal(pf.wBtns.length, 2); assert.match(pf.wBtns[1], /^go:Mesures, nutrition & photos/);
      assert.ok(pf.yban); assert.deepEqual(pf.chips, ['Tout', 'Muscu', 'Cardio', 'Étirements', 'Méditation']); assert.ok(pf.sw);
      await page.click('#app .yban [data-act="yb-x"]');
      assert.equal(await page.$('#app .yban'), null, 'bilan fermé');
      assert.equal(await page.evaluate(() => localStorage.getItem('rl-yb')), '2026');
      await page.evaluate(() => render()); assert.equal(await page.$('#app .yban'), null, 'reste fermé');
      /* Filtres de l'historique */
      const kinds = async k => { await page.click(`#app .hfilt [data-k="${k}"]`); return page.$$eval('#app .card.hist h3', x => x.map(e => e.textContent)); };
      assert.deepEqual(await kinds('cardio'), ['Cardio']);
      assert.deepEqual(await kinds('med'), ['Cohérence cardiaque']);
      assert.deepEqual(await kinds('st'), ['Après Upper']);
      assert.ok((await kinds('lift')).every(n => /A$/.test(n)));
      await page.evaluate(() => go('history'));
      assert.equal(await page.$eval('#app .hfilt .chip.on', e => e.dataset.k), 'lift', 'filtre gardé dans Séances');
      assert.ok((await page.$$eval('#app .card.hist h3', x => x.map(e => e.textContent))).every(n => /A$/.test(n)));
      await page.click('#app .hfilt [data-k="all"]');
      assert.equal(await page.$$eval('#app .card.hist', x => x.length), 8);
      /* Statistiques */
      await page.evaluate(() => { setRoot('profile'); render(); go('stats'); });
      const st = await page.evaluate(() => { const sp = [...document.querySelectorAll('#app .sysstats span')]; return {cut: sp.filter(s => s.scrollWidth > s.clientWidth + 1).length, med: sp[3].textContent, blocks: [...document.querySelectorAll('#app .st4')].map(b => b.dataset.v)}; });
      assert.equal(st.cut, 0, 'MÉDAILLES en entier'); assert.equal(st.med, 'MÉDAILLES'); assert.deepEqual(st.blocks, ['bilans', 'muscles', 'compare', 'rectop']);
      await page.click('#app .sysstats [data-v="medals"]');
      assert.equal(await page.evaluate(() => cur().v), 'medals');
      /* Bilans */
      await page.evaluate(() => { go('bilans'); });
      assert.deepEqual(await page.$$eval('#app .pgseg button', b => b.map(x => x.textContent)), ['Semaine', 'Mois', 'Année']);
      assert.match(await page.textContent('#app'), /Ta dernière semaine/);
      await page.click('#app .pgseg [data-v="mo"]');
      const mo = await page.evaluate(() => [...document.querySelectorAll('#app .mtop')].map(r => ({t: r.textContent, one: r.lastElementChild.getBoundingClientRect().height < 24})));
      assert.ok(mo.length > 0 && mo.every(r => r.one), 'compteur de séries sur une ligne');
      assert.ok(mo.every(r => !/Marche|Course/.test(r.t)), 'pas de cardio dans les séries');
      await page.click('#app .pgseg [data-v="yr"]');
      await page.evaluate(() => window.scrollTo(0, 99999)); await page.waitForTimeout(200);
      const yr = await page.evaluate(() => { const b = document.querySelector('#app [data-act="yr-text"]').getBoundingClientRect(), nav = document.querySelector('nav').getBoundingClientRect(); return b.bottom <= nav.top; });
      assert.ok(yr, 'Copier en texte au-dessus de la barre du bas');
      /* Muscles */
      await page.evaluate(() => { window.scrollTo(0, 0); go('muscles'); });
      assert.deepEqual(await page.$$eval('#app .pgseg:not(.pgsub) button', b => b.map(x => x.textContent)), ['Carte', 'Radar', 'Rangs']);
      assert.deepEqual(await page.$$eval('#app .pgsub button', b => b.map(x => x.textContent)), ['7 jours', '30 jours', '3 mois']);
      assert.ok(await page.$('#app canvas[data-muscle-map]'));
      await page.click('#app .pgsub [data-v="30"]');
      assert.deepEqual(await page.evaluate(() => [bmP, radP]), [30, 30]);
      await page.click('#app .pgseg [data-v="radar"]');
      assert.ok(await page.$('#app svg polygon')); assert.equal(await page.$$eval('#app .seg', x => x.length), 2, 'un seul sélecteur de période');
      await page.click('#app .pgseg [data-v="rank"]');
      assert.equal(await page.$('#app .pgsub'), null); assert.match(await page.textContent('#app'), /Rang global du corps/);
      /* Records & Top */
      await page.evaluate(() => go('rectop'));
      await page.click('#app .pgseg [data-v="top"]');
      assert.match(await page.textContent('#app'), /Développé couché/);
      /* Mesures et progrès */
      await page.evaluate(() => go('measures'));
      assert.deepEqual(await page.$$eval('#app .bttabs button', b => b.map(x => x.textContent)), ['Objectif', 'Mesures', 'Photos']);
      assert.ok(await page.$('#app [data-act="ob-edit"]'), 'carte Toi'); assert.equal(await page.$('#app #chart'), null);
      await page.click('#app .bttabs [data-v="mes"]');
      assert.ok(await page.$('#app #chart')); assert.ok(await page.$('#app #bodyNew'));
      const hist = await page.$$eval('#app .exlist li', x => x.map(e => e.textContent));
      assert.equal(hist.length, 3, 'pesées seulement'); assert.ok(hist.every(t => !/kcal/.test(t)));
      assert.equal(await page.evaluate(() => localStorage.getItem('rl-bt')), 'mes');
      await page.click('#app .bttabs [data-v="pho"]');
      assert.ok(await page.$('#app .phadd [data-act="ph-add"]'));
      /* Questionnaire : × à chaque étape */
      await page.evaluate(() => { closeAll(); openOnboard('edit'); });
      for (let k = 0; k < 3; k++) {
        assert.ok(await page.evaluate(() => [...document.querySelectorAll('.ob-hd .ob-back')].some(b => b.querySelector('.ico') && /Fermer|Annuler/.test(b.getAttribute('aria-label') || ''))), `× à l’étape ${k + 1}`);
        if (k < 2) await page.evaluate(() => fakeAct('ob-next', {}));
      }
      assert.deepEqual(errors, []);
      await ctx.close();
    }
    /* Anglais */
    { const {ctx, page, errors} = await open(browser, 360, 760, 'en');
      await page.evaluate(() => { S.settings.lang = 'en'; applyLang(); go('stats'); });
      const t = await page.textContent('#app');
      for (const x of ['Reviews', 'Muscles', 'Compare two periods', 'Records & top exercises']) assert.ok(t.includes(x), x);
      await page.evaluate(() => { bodyTab = 'obj'; go('measures'); });
      assert.deepEqual(await page.$$eval('#app .bttabs button', b => b.map(x => x.textContent)), ['Goal', 'Measures', 'Photos']);
      assert.deepEqual(errors, []); await ctx.close(); }
    console.log('Profil : accueil, filtres, Statistiques, Bilans, Muscles, Records, Mesures (3 onglets), questionnaire vérifiés (360 et 390 px, fr et en).');
  } finally { await browser.close(); }
}
main().catch(e => { console.error(e); process.exit(1); });
