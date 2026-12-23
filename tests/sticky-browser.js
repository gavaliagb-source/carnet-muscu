/* 12.187.0 : les barres collées en haut restent entièrement sous l'en-tête, même avec la barre d'état du téléphone (--sat).
   Usage : node tests/sticky-browser.js http://localhost:8770/ */
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {APP_VERSION} = require('../runelift-config');
const BASE = process.argv[2] || 'http://localhost:8770/';
(async () => {
  const b = await chromium.launch();
  try {
    for (const [w, h, sat] of [[320, 640, 0], [360, 760, 45], [740, 820, 45], [360, 760, 0]]) {
      const ctx = await b.newContext({viewport: {width: w, height: h}, hasTouch: true, isMobile: true, locale: 'fr-CA', reducedMotion: 'reduce', serviceWorkers: 'block'}), p = await ctx.newPage(), err = []; p.setDefaultTimeout(7000); p.on('pageerror', e => err.push(e.message));
      await p.route(/^https:\/\//, r => r.abort());
      await p.addInitScript(v => localStorage.setItem('carnet-muscu-v1', JSON.stringify({routines: [], history: [], settings: {onboarded: true, game: false, lang: 'fr', unit: 'lb', theme: 'oled', seenVer: v, newsDay: '2026-12-08', obAsk: true, hlthOk: 1, tour: {main: 1, wo: 1}}})), APP_VERSION);
      await p.goto(BASE); await p.waitForFunction(() => typeof vFood === 'function'); await p.addStyleTag({content: `:root{--sat:${sat}px !important}`});
      await p.evaluate(() => { obClose(); closeAll(); S.food = {mine: [], meals: [], rec: [], log: {[fdToday()]: Array.from({length: 16}, (_, i) => ({id: 'e' + i, m: i >> 2, n: 'Aliment ' + i, ref: 'x' + i, per: {k: 100, p: 5, c: 5, f: 2}, q: 1, ul: '1 portion', ug: 100}))}}; go('food', {}); });
      await p.locator('[data-act="fd-dmenu"]').first().click(); await p.locator('#fddmenu [data-act="fd-sel-on"]').click(); await p.locator('.fjselbar').waitFor();
      const under = async (sel, what) => { await p.evaluate(() => window.scrollTo(0, 600)); await p.waitForTimeout(250);
        const r = await p.evaluate(s => { const e = document.querySelector(s).getBoundingClientRect(), hd = document.querySelector('header').getBoundingClientRect(); return {top: e.top, hb: hd.bottom, y: scrollY}; }, sel);
        assert.ok(r.y > 100, what + ' : page défilée'); assert.ok(r.top >= r.hb - 1 && r.top <= r.hb + 12, `${what} ${w}x${h} sat ${sat} : ${JSON.stringify(r)}`); };
      await under('.fjselbar', 'sélection'); if (process.env.SHOT) await p.screenshot({path: `${process.env.SHOT}/sticky-${w}-${sat}.png`});
      await p.locator('[data-act="fd-sel-all"]').click(); assert.match(await p.locator('.fjselbar').innerText(), /16 aliments choisis\s+1\s600 kcal\s+Aucun/);
      { const r = await p.evaluate(() => { const q = s => document.querySelector(s), b = q('.fjsbr').getBoundingClientRect(), x = q('[data-act="fd-sel-end"]').getBoundingClientRect(), t = document.elementFromPoint(b.width / 8, b.top + 30); return {bas: Math.round(innerHeight - b.bottom), h: x.height, w: x.width, dessus: !!t.closest('.fjsb'), nav: getComputedStyle(q('nav')).visibility, deb: document.documentElement.scrollWidth > innerWidth, date: document.querySelectorAll('.fjnav').length}; }); assert.deepEqual({...r, h: r.h >= 48, w: r.w >= 80}, {bas: 0, h: true, w: true, dessus: true, nav: 'hidden', deb: false, date: 0}, JSON.stringify(r)); } /* actions au bord du bas, à la place du menu ; « Annuler » assez gros */
      await p.locator('[data-act="fd-sel-all"]').click(); assert.match(await p.locator('.fjselbar').innerText(), /Choisis tes aliments/); await p.locator('.fjrow').first().click(); assert.equal(await p.locator('.fjrow.ch.on').count(), 1); await p.locator('[data-act="fd-sel-mv"]').click(); await p.waitForTimeout(400); assert.ok(await p.evaluate(() => { const r = document.querySelector('[data-act="fd-mv-go"]').getBoundingClientRect(), t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!t.closest('[data-act="fd-mv-go"]'); }), 'la fenêtre passe devant les actions'); await p.evaluate(() => closeAll()); await p.waitForTimeout(300);
      await p.locator('[data-act="fd-sel-end"]').click(); assert.equal(await p.locator('.fjselbar').count(), 0); assert.equal(await p.evaluate(() => getComputedStyle(document.querySelector('nav')).visibility), 'visible');
      assert.deepEqual(err, []); await ctx.close();
    }
    console.log('sticky-browser OK');
  } finally { await b.close(); }
})().catch(e => { console.error(e); process.exit(1); });
