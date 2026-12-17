const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {APP_VERSION} = require('../runelift-config');

/* 12.175.0 : « Quoi manger » : idées de repas complets selon ce qui reste, l'heure, les filtres et les exclusions ; gâteries à part ; ajout en un toucher.
   Usage : node tests/quoi-manger-browser.js http://localhost:8770/ */
const BASE = process.argv[2] || 'http://localhost:8770/';
(async () => {
  const b = await chromium.launch({headless: true});
  try {
    for (const [lang, hour] of [['fr', 22], ['en', 18]]) {
      const ctx = await b.newContext({viewport: {width: 360, height: 760}, hasTouch: true, isMobile: true, locale: 'fr-CA', reducedMotion: 'reduce', serviceWorkers: 'block'}), p = await ctx.newPage(), err = [];
      p.setDefaultTimeout(7000); p.on('pageerror', e => err.push(e.message)); await p.route(/^https:\/\//, r => r.abort());
      await p.addInitScript(h => { Date.prototype.getHours = () => h; }, hour);
      await p.addInitScript(([v, lang]) => localStorage.setItem('carnet-muscu-v1', JSON.stringify({routines: [], history: [], settings: {onboarded: true, game: false, lang, unit: 'lb', theme: 'oled', seenVer: v, newsDay: '2026-12-08', obAsk: true, hlthOk: 1, tour: {main: 1, wo: 1}, fdGoal: {kcal: 2400, prot: 160}, me: {h: 178, age: 30, sex: 'm'}}, body: [{id: 'b', d: '2026-12-01', w: 180, m: {}}]})), [APP_VERSION, lang]);
      await p.goto(BASE); await p.waitForFunction(() => typeof vFood === 'function');
      const set = (k, pr) => p.evaluate(([k, pr]) => { obClose(); closeAll(); const n = fdGoalFor(fdToday()), mn = (id, nn, K, P, x = {}) => ({id, n: nn, per: {k: K, p: P, c: 10, f: 5}, srv: [{l: '1 portion', g: 100}], man: 1, last: 1, ...x});
        S.food = {meals: [], rec: [], log: {[fdToday()]: [{id: 'a', m: 1, n: 'X', ref: 'x', per: {k: n.kcal - k, p: Math.max(0, n.prot - pr), c: 0, f: 0}, q: 1, ul: 'u', ug: 100}]}, mine: [mn('m1', 'Poutine Buffalo (Grandeur moyenne) du restaurant', 740, 26), mn('m2', 'Chips au ketchup', 300, 4), {...mn('m3', 'Quick calories', 1, 0), per: {k: 100, p: 0, c: 0, f: 0}, lq: {q: 200, ul: 'portion', ug: 1}}, mn('m4', 'Chicken breast boneless skinless', 324, 69), mn('m5', 'Bière', 150, 1)]};
        go('food', {}); fdSugOpen(fdToday()); }, [k, pr]);
      const ideas = () => p.evaluate(() => fdSg.sh.map(i => ({n: i.n, k: i.k, p: i.p, tg: i.tg, it: i.it.map(y => y.g[0])})));
      const shot = async n => { if (process.env.SHOT) await p.screenshot({path: `${process.env.SHOT}/qm-${lang}-${n}.png`}); };
      /* Protéines faites, 776 kcal : 4 idées, jamais plus que ce qui reste, gâteries en bas, ni calories seules ni alcool */
      await set(776, 0); assert.equal(await p.locator('.fjidea').count(), 4); await shot('1');
      assert.match(await p.locator('.fjsgl').innerText(), lang === 'fr' ? /Tes protéines sont faites.*776/ : /protein is done.*776/i);
      let I = await ideas(); assert.ok(I.every(i => i.k <= 776 * 1.02)); if (hour === 22) assert.ok(I.every(i => i.k <= 330), 'collation légère le soir : ' + JSON.stringify(I));
      const tx = await p.locator('#fdsgb').innerText(); assert.doesNotMatch(tx, /Quick calories|Bière/); assert.match(tx, /Chicken breast boneless skinless/);
      assert.ok(tx.search(/Pour te gâter|Treat yourself/i) > tx.search(/Dans tes aliments|From your foods/i)); assert.ok(tx.indexOf('Poutine Buffalo') > tx.search(/Pour te gâter|Treat yourself/i));
      await p.evaluate(() => { const b = document.querySelector('#fdsgb'); b.scrollTop = b.scrollHeight; }); await shot('2');
      assert.equal(await p.evaluate(() => { const e = document.querySelector('#fdsgb'); return e.scrollWidth <= e.clientWidth; }), true, 'rien ne déborde');
      /* D'autres idées : une autre page */
      const a0 = I.map(i => i.n).join(); await p.locator('[data-act="fd-sg-more"]').click(); assert.notEqual((await ideas()).map(i => i.n).join(), a0);
      /* Souper, protéines manquantes : les idées protéinées passent en premier */
      await set(900, 60); await p.locator('[data-act="fd-sg-m"][data-i="2"]').click(); I = await ideas(); assert.ok(I[0].p >= 30, JSON.stringify(I)); await shot('3');
      for (const f of ['q', 'p', 'l', 's', 'v']) { await p.locator(`[data-act="fd-sg-f"][data-k="${f}"]`).click(); I = await ideas();
        if (f === 'q') assert.ok(I.length && I.every(i => i.tg.includes('q'))); if (f === 'p') assert.ok(I.length && I.every(i => i.p * 4 / i.k >= .28)); if (f === 'l') assert.ok(I.every(i => i.k <= 400));
        if (f === 'v') assert.ok(I.length && I.every(i => !i.it.some(k => /poulet|dinde|boeuf|steak|porc|jambon|saumon|thon|tilapia|crevettes/.test(k)))); }
      await p.locator('[data-act="fd-sg-f"][data-k="v"]').click();
      /* Exclure, gardé d'une fois à l'autre */
      await p.locator('[data-act="fd-sg-xo"]').click(); await p.locator('[data-act="fd-sg-x"][data-k="poisson"]').click(); await p.locator('[data-act="fd-sg-x"][data-k="lait"]').click(); await shot('4');
      assert.deepEqual(await p.evaluate(() => S.settings.fdEx), ['poisson', 'lait']);
      for (let i = 0; i < 6; i++) { assert.ok((await ideas()).every(x => !x.it.some(k => /saumon|thon|tilapia|crevettes|cheddar|mozzarella|cottage|yogourt|^lait(2|-)|beurre$/.test(k)))); await p.locator('[data-act="fd-sg-more"]').click(); }
      /* Ajouter : toutes les entrées, le bon repas, le bon total */
      I = await ideas(); await p.locator('[data-act="fd-sg-add"]').first().click();
      const r = await p.evaluate(() => { const L = fdDay(fdToday()).slice(1); return {m: L.map(e => e.m), k: fdSum(L).k, n: L.length}; });
      assert.equal(r.n, I[0].it.length); assert.ok(r.m.every(m => m === 2)); assert.ok(Math.abs(r.k - I[0].k) < 8, r.k + ' / ' + I[0].k);
      /* Objectif atteint : pas d'idée poussée */
      await set(10, 0); assert.equal(await p.locator('.fjidea').count(), 0); assert.match(await p.locator('.fjsgl').innerText(), /atteint|reached/);
      assert.deepEqual(await p.evaluate(() => [['hummus', 1.5], ['riz-blanc', .5], ['poulet', 2], ['yogourt-grec', 1.5], ['dinde', 2]].map(([k, q]) => fdSugPor({g: FD_GEN.find(g => g[0] === k), q}))), lang === 'fr' ? ['3 c. à soupe', '1/2 tasse', '2 portions (240 g)', '263 g', '200 g'] : ['3 tbsp', '1/2 cup', '2 servings (240 g)', '263 g', '200 g']);
      /* Chaque idée : aliments connus, au moins un repas possible */
      assert.deepEqual(await p.evaluate(() => FD_IDEA.filter(i => i.length !== 5 || !/^[0-3]+$/.test(i[2]) || i[4].split(',').some(s => { const [k, q] = s.split(':'); return !FD_GEN.some(g => g[0] === k) || !(parseFloat(q) > 0); })).map(i => i[0])), []);
      assert.deepEqual(err, []); await ctx.close();
    }
    console.log('quoi-manger-browser OK');
  } finally { await b.close(); }
})().catch(e => { console.error(e); process.exit(1); });
