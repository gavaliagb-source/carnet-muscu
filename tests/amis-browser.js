const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {APP_VERSION} = require('../runelift-config');

/* 12.17.7 : onglet Amis refait. Un ami en double n'apparaît qu'une fois, barre d'amis bord à bord, carte Défis (gros bouton, règles),
   classement sans ligne d'état superflue, Lancer un défi (Rapide | Personnaliser), Commentaires (×, police, envoi), détail d'un ami (×),
   Ce que tes amis voient (lignes visible / privée, Arrêter le partage). 360 et 390 px.
   Usage : node tests/amis-browser.js http://localhost:8770/ */
const BASE = process.argv[2] || 'http://localhost:8770/';

async function open(browser, w, h) {
  const ctx = await browser.newContext({viewport: {width: w, height: h}, hasTouch: true, isMobile: true, locale: 'fr-CA', reducedMotion: 'reduce'});
  const page = await ctx.newPage();
  page.setDefaultTimeout(7000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route(/^https:\/\//, route => route.abort());
  await page.addInitScript(v => localStorage.setItem('carnet-muscu-v1', JSON.stringify({settings: {onboarded: true, game: true, lang: 'fr', unit: 'lb', theme: 'oled', name: 'Gavalia', seenVer: v, newsDay: new Date().toISOString().slice(0, 10), obAsk: true, guideOff: 1, tour: {main: 1, wo: 1, fr: 1}}})), APP_VERSION);
  await page.goto(BASE);
  await page.waitForFunction(() => typeof chNew === 'function');
  await page.evaluate(() => {
    obClose(); closeAll(); window.frLoad = () => {};
    const d = n => new Date(Date.now() - n * 864e5).toISOString();
    S.history = [3, 2, 1, 0.3].map((n, i) => ({id: 'h' + i, routineName: ['Push A', 'Pull A', 'Cardio', 'Upper A'][i], date: d(n), duration: 50, exercises: [{name: 'Développé couché (Barre)', sets: [{w: 185, r: 8, done: true}]}]}));
    S.settings.fr = {on: true, file: 'me1', fb: true, code: 'K7Q2', list: [{c: 'fa', n: 'Alissa'}, {c: 'ft', n: 'Tania'}, {c: 'fj', n: 'Jimili'}, {c: 'fa', n: 'Alissa'}, {c: 'fr', n: 'Roland Grondin'}, {c: 'fc', n: 'Christopher'}], re: [], hide: []};
    const base = frMe0().d;
    [['fa', 'Alissa', 2600], ['ft', 'Tania', 900], ['fj', 'Jimili', 1800], ['fr', 'Roland Grondin', 400], ['fc', 'Christopher', 3300]].forEach(([c, n, xp]) => {
      const dd = JSON.parse(JSON.stringify(base)); dd.name = n; dd.av = ''; if (dd.hu) { dd.hu.xp = xp; dd.hu.l = 1 + Math.floor(Math.sqrt(xp / 60)); }
      dd.s = (dd.s || []).map((s, j) => ({...s, id: 'x' + (j + 1)})); frData[c] = {d: dd}; });
    setRoot('friends'); render();
  });
  return {ctx, page, errors};
}

async function main() {
  const browser = await chromium.launch({headless: true});
  try {
    for (const [w, h] of [[360, 760], [390, 844]]) {
      const {ctx, page, errors} = await open(browser, w, h);
      const home = await page.evaluate(() => { const fl = document.querySelector('#app .frlist').getBoundingClientRect();
        return {n: FRS().list.length, chips: [...document.querySelectorAll('#app .frlist .frchip')].map(c => c.textContent.trim().split(/\s/)[0]), edge: [Math.round(fl.left), Math.round(fl.right)],
          go: !!document.querySelector('#app .chcard .chgo.primary[data-act="ch-new"]'), rules: /\+20 Or/.test(document.querySelector('#app .chcard').textContent),
          rk: document.querySelector('#app .frrank').textContent, sw: document.documentElement.scrollWidth <= innerWidth}; });
      assert.equal(home.n, 5, 'Alissa gardée une seule fois');
      assert.equal(await page.$$eval('#app .frlist [data-c="fa"]', x => x.length), 1);
      assert.deepEqual(home.edge, [0, w], 'barre d’amis bord à bord');
      assert.ok(home.go && home.rules); assert.doesNotMatch(home.rk, /Pas encore de niveau/); assert.ok(home.sw);
      /* Lancer un défi */
      await page.click('#app .chgo');
      const ch = await page.evaluate(() => ({who: [...document.querySelectorAll('#chnew [data-act="ch-f"]')].map(b => b.textContent), seg: [...document.querySelectorAll('#chnew .chseg .chip')].map(b => b.textContent), x: !!document.querySelector('#chnew .fsx'), modes: document.querySelectorAll('#chnew .chpre button').length, go: !!document.querySelector('#chnew [data-act="ch-go"], #chnew .btn.primary')}));
      assert.deepEqual(ch.who, ['Alissa', 'Tania', 'Jimili', 'Roland Grondin', 'Christopher']);
      assert.deepEqual(ch.seg, ['Rapide', 'Personnaliser']); assert.ok(ch.x && ch.go); assert.equal(ch.modes, 3);
      await page.click('#chnew .fsx');
      /* Commentaires */
      await page.evaluate(() => frCmOpen('fa', 'x1'));
      await page.waitForFunction(() => document.activeElement && document.activeElement.id === 'cmin');
      const cm = await page.evaluate(() => ({x: !!document.querySelector('#cmsheet .fsx'), font: getComputedStyle(document.getElementById('cmin')).fontFamily, send: !!document.querySelector('#cmsheet [data-act="fr-cm-send"] svg'), focus: document.activeElement && document.activeElement.id}));
      assert.ok(cm.x && cm.send); assert.doesNotMatch(cm.font, /mono/i); assert.equal(cm.focus, 'cmin');
      await page.evaluate(() => closeAll());
      /* Détail d'un ami */
      await page.evaluate(() => fakeAct('fr-who', {c: 'fa'}));
      const who = await page.evaluate(() => { const x = document.querySelector('.sheet .frx').getBoundingClientRect(), sh = document.querySelector('.sheet').getBoundingClientRect(); return x.right <= sh.right && x.top >= sh.top && x.right > sh.right - 60; });
      assert.ok(who, '× en haut à droite du détail');
      await page.evaluate(() => closeAll());
      /* Ce que tes amis voient */
      await page.evaluate(() => { document.querySelector('.frpriv').open = true; });
      const pv = await page.evaluate(() => ({rows: [...document.querySelectorAll('.frpriv .privrow')].map(r => r.querySelector('.privst').textContent.trim()), stop: getComputedStyle(document.querySelector('.frpriv .frstop')).color}));
      assert.equal(pv.rows.length, 4); assert.ok(pv.rows.every(r => r === 'visible'));
      await page.click('.frpriv .privrow');
      assert.equal(await page.evaluate(() => { document.querySelector('.frpriv').open = true; return document.querySelector('.frpriv .privrow .privst').textContent.trim(); }), 'privée');
      assert.deepEqual(errors, []);
      await ctx.close();
    }
    console.log('Amis : doublons retirés, barre d’amis, Défis, classement, Lancer un défi, Commentaires, détail d’un ami et confidentialité vérifiés (360 et 390 px).');
  } finally { await browser.close(); }
}
main().catch(e => { console.error(e); process.exit(1); });
