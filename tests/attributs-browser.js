const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {APP_VERSION} = require('../runelift-config');
/* 12.192.0 : fenêtre d'un attribut du grimoire : une ligne par effet, avant → après, et le bon nombre de points restants.
   Usage : node tests/attributs-browser.js http://localhost:8770/ */
const BASE = process.argv[2] || 'http://localhost:8770/';
(async () => {
  const b = await chromium.launch();
  try {
    for (const [w, h, lang] of [[360, 740, 'fr'], [740, 820, 'fr'], [360, 740, 'en']]) {
      const ctx = await b.newContext({viewport: {width: w, height: h}, hasTouch: true, isMobile: true, locale: 'fr-CA', reducedMotion: 'reduce', serviceWorkers: 'block'}), p = await ctx.newPage(), err = []; p.setDefaultTimeout(9000); p.on('pageerror', e => err.push(e.message));
      await p.route(/^https:\/\//, r => r.abort());
      await p.addInitScript(([v, lang]) => localStorage.setItem('carnet-muscu-v1', JSON.stringify({routines: [], history: [], settings: {onboarded: true, game: true, lang, unit: 'lb', seenVer: v, newsDay: '2026-12-08', obAsk: true, hlthOk: 1, tour: {main: 1, wo: 1, guild: 1}}})), [APP_VERSION, lang]);
      await p.goto(BASE); await p.waitForFunction(() => typeof Grimoire === 'object' && typeof Gear === 'object' && typeof RogueUI === 'object'); await p.waitForTimeout(900);
      await p.evaluate(() => { obClose(); closeAll(); const A = attrSt(); pclSwitch('m'); attrSt().pm = 'man'; attrSt().p = {}; attrSt().cx[clsCur()] = 400000; S.inv.weapons.lance = {t: 'spear', s: 0, r: 2, il: 10, lv: 0}; S.inv.equipped.weapon = 'lance'; save(); Grimoire.open('attr'); });
      const tot = await p.evaluate(() => attrPts()); assert.ok(tot >= 6, 'points : ' + tot);
      const open = k => p.evaluate(k => Grimoire.act ? document.querySelector(`[data-act="grm-node"][data-k="a:${k}"]`).click() : 0, k), sh = p.locator('.grsheet').last(), up = sh.locator('[data-act="at-u"]');
      const shot = async n => { if (process.env.SHOT) { await p.waitForTimeout(400); await p.screenshot({path: `${process.env.SHOT}/at-${w}-${lang}-${n}.png`}); } };
      await open('d'); await sh.locator('.grfx').waitFor(); assert.equal(await sh.locator('.grfx .up').count(), 0);
      const v0 = await p.evaluate(() => attrV('d'));
      for (let i = 1; i <= 3; i++) { await up.click(); assert.ok((await sh.innerText()).includes((lang === 'fr' ? 'Points à placer : ' : 'Points to place: ') + (tot - i)), 'un point de moins à chaque +'); }
      assert.equal((await sh.locator('.grctl b').innerText()).replace(/\s+/g, ' '), `${v0} → ${v0 + 3}`);
      assert.match(await sh.locator('.grfx .up').first().innerText(), lang === 'fr' ? /Chance d’esquiver une attaque[\s\S]*[\d,]+ % → [\d,]+ %/ : /Chance to dodge an attack[\s\S]*[\d.]+% → [\d.]+%/); await shot('agilite');
      /* Le chiffre affiché est celui que le Puits utilise (12.256.0 : Esquive) */
      await sh.locator('[data-act="at-ok"]').click(); const d = await p.evaluate(() => attrB.dodge() * 100); assert.ok((await sh.locator('.grfx').innerText()).includes(String(lang === 'fr' ? String(Math.round(d * 10) / 10).replace('.', ',') : Math.round(d * 10) / 10)));
      /* Tous les points peuvent être mis d'un coup (avant, le + s'arrêtait à la moitié) */
      let n = 0; while (n < 200 && await up.isEnabled()) { await up.click(); n++; } assert.equal(n, tot - 3); await sh.locator('[data-act="grm-cancel"]').click();
      for (const k of ['e', 'f', 's']) { await p.evaluate(() => closeAll()); await open(k); await up.click(); await sh.locator('.grfx').waitFor(); assert.equal(await p.evaluate(() => { const e = [...document.querySelectorAll('.grsheet')].pop(); return e.scrollWidth <= e.clientWidth && [...e.querySelectorAll('.grfx>div')].every(x => x.scrollWidth <= x.clientWidth); }), true); await shot(k); await sh.locator('[data-act="grm-cancel"]').click(); }
      assert.deepEqual(err, []); await ctx.close();
    }
    console.log('attributs-browser OK');
  } finally { await b.close(); }
})().catch(e => { console.error(e); process.exit(1); });
