const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {APP_VERSION} = require('../runelift-config');

/* 12.17.9 : écran Réglages nettoyé. Un seul interrupteur « Sons du jeu » (l'ancien « Couper le son du jeu » devient Sons du jeu coupés),
   disque 1,25 affiché tel quel, Mes thèmes en liste sans nom coupé, Mode test replié, Mes renseignements dans Compte, version en bas,
   marge sous Douleurs et blessures, politique de confidentialité en cartes avec en-tête fixe. 360 et 390 px.
   Usage : node tests/reglages-browser.js http://localhost:8770/ */
const BASE = process.argv[2] || 'http://localhost:8770/';

(async () => {
  const browser = await chromium.launch();
  try {
    for (const [w, h] of [[360, 760], [390, 844]]) {
      const ctx = await browser.newContext({viewport: {width: w, height: h}, hasTouch: true, isMobile: true, locale: 'fr-CA', reducedMotion: 'reduce'});
      const page = await ctx.newPage(); page.setDefaultTimeout(7000);
      const errors = []; page.on('pageerror', e => errors.push(e.message));
      await page.route(/^https:\/\//, route => route.abort());
      await page.addInitScript(v => localStorage.setItem('carnet-muscu-v1', JSON.stringify({routines: [], history: [], settings: {onboarded: true, game: true, lang: 'fr', unit: 'lb', theme: 'oled', audioMute: true, seenVer: v, newsDay: new Date().toISOString().slice(0, 10), obAsk: true, guideOff: 1, tour: {main: 1, wo: 1}}})), APP_VERSION);
      await page.goto(BASE);
      await page.waitForFunction(() => typeof vSettings === 'function');
      assert.deepEqual(await page.evaluate(() => [S.settings.sfx, 'audioMute' in S.settings]), [false, false], 'ancien Muet repris par Sons du jeu');
      await page.evaluate(() => { obClose(); closeAll(); S.settings.lab = true; setRoot('settings'); render(); });
      const main = await page.evaluate(() => ({
        lab: [...document.querySelectorAll('#app details.slab')].map(d => [d.open, d.querySelector('summary').textContent.trim()]),
        infos: [...document.querySelectorAll('#app [data-act="ob-edit"]')].length,
        foot: document.querySelector('#app .sfoot').textContent.includes(APP_VERSION)}));
      assert.deepEqual(main.lab, [[false, 'Mode test (7)']]); assert.equal(main.infos, 1); assert.ok(main.foot);
      await page.evaluate(() => go('setp', {k: 'son'}));
      const son = await page.evaluate(() => [!!document.querySelector('[data-set="audioMute"]'), [...document.querySelectorAll('#app .stx b')].filter(b => /Sons du jeu/.test(b.textContent)).length]);
      assert.deepEqual(son, [false, 1]);
      await page.evaluate(() => { back(); go('setp', {k: 'charges'}); });
      assert.ok(await page.evaluate(() => [...document.querySelectorAll('[data-act="plate-tog"]')].some(b => b.textContent === '1,25')), 'disque 1,25');
      await page.evaluate(() => { S.settings.myThemes = [{id: 'a', n: 'blanc rouge pâle avec accent', theme: 'clair', sbg: '#fff', sacc: '#e33'}, {id: 'b', n: 'turquoise profond', theme: 'oled', sbg: '#033', sacc: '#3ee6b0'}]; back(); go('setp', {k: 'look'}); });
      const th = await page.evaluate(() => [...document.querySelectorAll('.mythn')].map(n => n.scrollWidth <= n.clientWidth + 1 && getComputedStyle(n).textOverflow !== 'ellipsis'));
      assert.deepEqual(th, [true, true], 'noms de thèmes entiers');
      assert.equal(await page.$$eval('.mythr .mythx', x => x.length), 2);
      /* 12.293.0 : Papier, Encre rouge, Bleu de presse. Choisis au doigt, ils remplacent la couleur et le fond perso ; textes lisibles (contraste ≥ 4 sur la carte), y compris dans les écrans du jeu. */
      for (const [k, bg] of [['papier', '#ded5be'], ['encre', '#120e0c'], ['presse', '#101f3f']]) {
        await page.evaluate(() => { S.settings.accent = '#1e88ff'; S.settings.bg = '#0f1114'; applyTheme(); render(); });
        await page.click(`[data-act="theme"][data-t="${k}"]`);
        const r = await page.evaluate(() => {
          const de = getComputedStyle(document.documentElement), v = n => de.getPropertyValue(n).trim();
          const L = h => { h = h.slice(1); if (h.length === 3) h = [...h].map(c => c + c).join(''); const c = [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(x => x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
          const cr = (a, b) => { a = L(a); b = L(b); return (Math.max(a, b) + .05) / (Math.min(a, b) + .05); };
          return {bg: v('--bg'), a: S.settings.accent, b: S.settings.bg, low: ['--text', '--muted', '--accent', '--danger', '--ok', '--ss', '--warm', '--drop'].filter(n => cr(v(n), v('--card')) < 4), ink: cr(v('--accent-ink'), v('--accent')) >= 4, bad: v('--bad') !== ''};
        });
        assert.deepEqual(r, {bg, a: undefined, b: undefined, low: [], ink: true, bad: true}, 'thème ' + k);
      }
      await page.click('[data-act="theme"][data-t="papier"]');
      const gm = await page.evaluate(() => { go('medals'); const c = e => getComputedStyle(e).color; const r = [document.body.classList.contains('gmskin'), c(document.querySelector('.mcatd summary span')), c(document.querySelector('#back'))]; back(); return r; });
      assert.deepEqual(gm, [true, 'rgb(239, 226, 200)', 'rgb(241, 223, 189)'], 'écrans du jeu lisibles avec un thème clair');
      await page.evaluate(() => { back(); go('setp', {k: 'hurt'}); window.scrollTo(0, 1e6); });
      await page.waitForTimeout(200);
      const gap = await page.evaluate(() => { const ps = [...document.querySelectorAll('#app .spg .snote')]; const nav = document.querySelector('.nav, nav'); return nav.getBoundingClientRect().top - ps[ps.length - 1].getBoundingClientRect().bottom; });
      assert.ok(gap >= 16, 'mention légale au-dessus de la barre (' + gap + ')');
      await page.goto(BASE + 'privacy.html');
      const pv = await page.evaluate(() => ({cards: document.querySelectorAll('.dcard').length, table: document.querySelectorAll('table').length, pos: getComputedStyle(document.querySelector('.phd')).position,
        btn: [...document.querySelectorAll('.pbtn')].map(a => a.textContent), wide: document.documentElement.scrollWidth <= innerWidth}));
      assert.deepEqual(pv, {cards: 13, table: 0, pos: 'sticky', btn: ['Retour à l\'appli', 'Back to the app'], wide: true});
      await page.evaluate(() => window.scrollTo(0, 1e6)); await page.waitForTimeout(150);
      assert.equal(await page.textContent('#ptl'), 'Privacy policy');
      assert.deepEqual(errors, []);
      await ctx.close();
    }
    console.log('Réglages : Sons du jeu unique, disque 1,25, Mes thèmes en liste, Mode test replié, Mes renseignements, version, marge du bas, confidentialité en cartes (360 et 390 px).');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
