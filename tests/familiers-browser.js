const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {APP_VERSION} = require('../runelift-config');

/* 12.106.0 : remise à zéro des familiers. Les familiers normaux sont retirés une fois, les secrets restent ;
   un œuf attend : le joueur choisit son familier (12.190.0), qui reprend le niveau, l'éveil et les cœurs du meilleur d'avant. */
async function load(browser, comp, familiars) {
  const page = await browser.newPage({viewport: {width: 390, height: 844}, timezoneId: 'America/Toronto', locale: 'fr-CA', serviceWorkers: 'block'});
  page.setDefaultTimeout(8000); const errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.route(/^https:\/\//, route => route.abort());
  await page.addInitScript(([version, comp, familiars]) => {
    if (localStorage.getItem('carnet-muscu-v1')) return;
    localStorage.setItem('carnet-muscu-v1', JSON.stringify({settings: {onboarded: true, game: true, lang: 'fr', seenVer: version, obAsk: true, tour: {main: 1, wo: 1, guild: 1}, name: 'Test'}}));
  }, [APP_VERSION, comp, familiars]);
  await page.goto(process.argv[2] || 'http://localhost:8770/');
  await page.waitForFunction(() => typeof compSt === 'function' && typeof render === 'function' && typeof RuneliftV2 === 'object');
  /* l'état d'avant la remise à zéro est posé après le chargement (sans le drapeau rz), comme une sauvegarde d'une version plus ancienne */
  await page.evaluate(([comp, familiars]) => { try { obClose(); } catch (e) {} closeAll(); if (comp) { S.comp = comp; S.familiars = familiars; } else { S.comp = {}; S.familiars = {list: {}, active: ''}; } }, [comp, familiars]);
  return {page, errors};
}
async function hatch(page) {
  await page.evaluate(() => { closeAll(); compChoose(false); });
  await page.waitForSelector('.modal .cpchm');
  const need = await page.evaluate(() => chNeed()); assert.equal(need, 1);
  assert.equal(await page.locator('.modal [data-act="comp-hatch"]').isDisabled(), true, 'il faut choisir');
  const tiles = page.locator('.modal .cpt:not([disabled])');
  const picked = [];
  for (let k = 0; k < need; k++) { const t = page.locator('.modal .cpt:not([disabled]):not(.on)').first(); picked.push(await t.getAttribute('data-k')); await t.click(); }
  assert.equal(await page.locator('.modal .cpt.on').count(), need);
  { const t = page.locator('.modal .cpt:not([disabled]):not(.on)').last(); picked[0] = await t.getAttribute('data-k'); await t.click(); assert.equal(await page.locator('.modal .cpt.on').count(), 1, 'un autre remplace le premier'); }
  await page.click('.modal [data-act="comp-hatch"]');
  await page.waitForFunction(n => Object.keys(compSt().own).length > n, await page.evaluate(() => Object.keys(compSt().own).length) - 1).catch(() => {});
  return {need, picked, tiles};
}
async function main() {
  const browser = await chromium.launch({headless: true});
  try {
    /* joueur avec deux familiers normaux (le meilleur : jeune, 2 400 XP) */
    { const {page, errors} = await load(browser, {own: {panda: {h: 70, n: 'Bob'}, renard: {h: 140, n: 'Zed'}}, act: 'panda', eggs: 0}, {list: {panda: {xp: 300, ev: 0}, renard: {xp: 2400, ev: 1}}});
      const a = await page.evaluate(() => { const c = compSt(); return {own: Object.keys(c.own), act: c.act, carry: c.carry, eggs: c.eggs || 0, list: Object.keys(S.familiars.list), ready: compReady(1), rz: c.rz}; });
      assert.deepEqual(a, {own: [], act: '', carry: {xp: 2400, ev: 1, h: 140}, eggs: 0, list: [], ready: true, rz: 1});
      const h = await hatch(page); assert.equal(h.need, 1);
      const b = await page.evaluate(() => { const c = compSt(), f = RuneliftV2.famOf(S); return {own: Object.keys(c.own), act: c.act, carry: c.carry || null, xp: f.xp, ev: f.ev, h: c.own[c.act].h, ready: compReady(50), eggs: c.eggs || 0}; });
      assert.equal(b.own.length, 1); assert.equal(b.act, h.picked[0], 'celui que le joueur a choisi');
      assert.deepEqual([b.carry, b.xp, b.ev, b.h, b.ready, b.eggs], [null, 2400, 1, 140, false, 0], 'niveau, éveil et cœurs repris ; un seul œuf');
      /* la remise à zéro ne se refait pas */
      await page.evaluate(() => { saveLocal ? saveLocal() : save(); }); await page.waitForTimeout(600); await page.reload(); await page.waitForFunction(() => typeof compSt === 'function' && typeof render === 'function');
      assert.deepEqual(await page.evaluate(() => [Object.keys(compSt().own).length, RuneliftV2.famOf(S).xp]), [1, 2400]);
      assert.deepEqual(errors, []); await page.close(); }
    /* joueur avec un familier secret et un normal : le secret reste avec son niveau, un œuf mystère en plus */
    { const {page, errors} = await load(browser, {own: {fantome: {h: 90, n: 'Bou'}, rhino: {h: 20}}, act: 'rhino'}, {list: {fantome: {xp: 900, ev: 1}, rhino: {xp: 100, ev: 0}}});
      const a = await page.evaluate(() => { const c = compSt(); return {own: Object.keys(c.own), act: c.act, eggs: c.eggs, sx: RuneliftV2.famOf(S, 'fantome').xp, ready: compReady(1)}; });
      assert.deepEqual(a, {own: ['fantome'], act: 'fantome', eggs: 1, sx: 900, ready: true});
      await hatch(page);
      const b = await page.evaluate(() => { const c = compSt(); return {n: Object.keys(c.own).length, eggs: c.eggs || 0, sx: RuneliftV2.famOf(S, 'fantome').xp, nx: RuneliftV2.famOf(S, c.act).xp, secret: !!COMP[c.act].egg}; });
      assert.deepEqual(b, {n: 2, eggs: 0, sx: 900, nx: 900, secret: false});
      assert.deepEqual(errors, []); await page.close(); }
    /* nouveau joueur : rien à retirer, l'œuf mystère attend le niveau d'éclosion */
    { const {page, errors} = await load(browser, null, null);
      assert.deepEqual(await page.evaluate(() => { const c = compSt(); return [Object.keys(c.own).length, c.carry || null, compReady(1), compReady(HATCH_LV), c.rz]; }), [0, null, false, true, 1]);
      const h = await hatch(page); assert.equal(h.need, 1);
      assert.equal(await page.evaluate(() => Object.keys(compSt().own).length), 1);
      assert.deepEqual(errors, []); await page.close(); }
    /* 28 déc. 2026 : un familier que cette version ne connaît pas encore (2e appareil pas à jour, retour en arrière) n'est plus détruit.
       Il attend de côté avec ses cœurs et son nom, et revient à sa place dès que la version le connaît ; une vieille créature retirée redevient un œuf, comme avant. */
    { const {page, errors} = await load(browser, null, null);
      const r = await page.evaluate(() => { const c = compSt(), k0 = Object.keys(COMP).find(k => !COMP[k].egg);
        c.own = {[k0]: {h: 3, at: '2026-12-01T10:00:00.000Z'}, futur: {h: 12, n: 'Zéphyr', at: '2026-12-29T10:00:00.000Z'}, vieux: {h: 5, n: 'Ancien', at: '2026-03-01T10:00:00.000Z'}}; c.act = 'futur'; delete c.keep;
        const a = compSt(), un = {own: Object.keys(a.own), later: JSON.parse(JSON.stringify(a.later || null)), act: a.act, back: a.back, keep: a.keep || null};
        const pick = c => JSON.stringify([Object.keys(c.own), c.later, c.act, c.back, c.keep]), p1 = pick(a), b = pick(compSt()); /* une 2e lecture ne change plus rien */
        COMP.futur = Object.assign({}, COMP[k0]); const d = compSt(), deux = {own: Object.keys(d.own).sort(), futur: d.own.futur, later: d.later || null, act: d.act, back: d.back || null}; delete COMP.futur;
        return {k0, un, pareil: b === p1, deux}; });
      assert.deepEqual(r.un, {own: [r.k0], later: {futur: {h: 12, n: 'Zéphyr', at: '2026-12-29T10:00:00.000Z'}}, act: r.k0, back: 'futur', keep: {h: 5, n: 'Ancien'}});
      assert.ok(r.pareil); assert.deepEqual(r.deux, {own: [r.k0, 'futur'].sort(), futur: {h: 12, n: 'Zéphyr', at: '2026-12-29T10:00:00.000Z'}, later: null, act: 'futur', back: null});
      assert.deepEqual(errors, []); await page.close(); }
    console.log('Familiers : remise à zéro unique, secrets gardés, familier choisi par le joueur, niveau repris');
  } finally { await browser.close(); }
}
main().catch(e => { console.error(e); process.exit(1); });
