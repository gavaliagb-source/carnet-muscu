/* Annonce d'un événement : une seule fois, seulement pendant l'événement, jamais par surprise dans les autres tests.
   L'horloge est fixée : le résultat ne dépend pas du jour où le test tourne. */
const assert = require('assert');
const {chromium} = require('playwright');
const BASE = process.argv[2] || 'http://localhost:8770/';

async function open(browser, iso, on) {
  const ctx = await browser.newContext({viewport: {width: 360, height: 740}, locale: 'fr-CA', timezoneId: 'America/Toronto'});
  const page = await ctx.newPage(); const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  await page.clock.install({time: new Date(iso)});
  if (on) await page.addInitScript(() => { window.evTest = 1; });
  await page.goto(BASE);
  await page.waitForFunction(() => typeof evAnnounce === 'function' && typeof obClose === 'function');
  await page.evaluate(() => { S.settings.onboarded = true; S.settings.game = true; obClose(); closeAll(); setRoot('train'); render(); });
  await page.clock.runFor(1500);
  return {ctx, page, errors};
}
const win = page => page.evaluate(() => ({n: modals.length, t: modals.length ? modals[modals.length - 1].innerText : '', game: GAME(), ev: (evNow() || {}).id || ''}));

async function main() {
  const browser = await chromium.launch({headless: true});
  try {
    /* 1. Pendant l'événement des Fêtes : la fenêtre s'ouvre une fois */
    let {ctx, page, errors} = await open(browser, '2026-12-21T15:00:00-05:00', 1);
    let w = await win(page);
    assert.ok(w.game, 'mode Aventure actif'); assert.equal(w.ev, 'xm2026');
    assert.equal(w.n, 1, 'une seule fenêtre'); assert.match(w.t, /NOUVEL ÉVÉNEMENT/); assert.match(w.t, /Le festin du géant/); assert.match(w.t, /31 décembre/);
    assert.doesNotMatch(w.t, /undefined|NaN/);
    await page.click('.modal [data-act="close"]');
    await page.evaluate(() => { setRoot('profile'); render(); setRoot('train'); render(); }); await page.clock.runFor(1500);
    assert.equal((await win(page)).n, 0, 'déjà vue : elle ne revient pas');
    assert.deepEqual(errors, []); await ctx.close();
    /* 2. Même date, sans le drapeau de test : aucune fenêtre surprise (les autres tests ne cassent plus pendant un événement) */
    ({ctx, page, errors} = await open(browser, '2026-12-21T15:00:00-05:00', 0));
    w = await win(page); assert.equal(w.ev, 'xm2026'); assert.equal(w.n, 0, 'pas de fenêtre pendant un test automatisé');
    assert.deepEqual(errors, []); await ctx.close();
    /* 3. Hors événement : rien */
    ({ctx, page, errors} = await open(browser, '2026-12-09T15:00:00-05:00', 1));
    w = await win(page); assert.equal(w.ev, ''); assert.equal(w.n, 0, 'aucun événement, aucune fenêtre');
    assert.deepEqual(errors, []); await ctx.close();
    console.log('OK : annonce d’événement (une fois, pendant l’événement seulement, jamais par surprise dans les tests)');
  } finally { await browser.close(); }
}
main().catch(e => { console.error(e); process.exit(1); });
