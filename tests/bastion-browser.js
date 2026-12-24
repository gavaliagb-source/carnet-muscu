const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {APP_VERSION} = require('../runelift-config');

/* Bastion des Runes (mode test) : ouvert depuis le mode test, deck, invoquer, fusionner, pause, fin de partie.
   Usage : node tests/bastion-browser.js http://localhost:8770/ */
const BASE = process.argv[2] || 'http://localhost:8770/';

async function main() {
  const browser = await chromium.launch({headless: true});
  try {
    const page = await browser.newPage({viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true, locale: 'fr-CA'}); page.setDefaultTimeout(8000);
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.route(/^https:\/\//, r => r.abort());
    await page.addInitScript(v => localStorage.setItem('carnet-muscu-v1', JSON.stringify({settings: {onboarded: true, lang: 'fr', seenVer: v, obAsk: true, hlthOk: 1, lab: true, tour: {main: 1, wo: 1}}, routines: [], history: []})), APP_VERSION);
    await page.goto(BASE);
    await page.waitForFunction(() => typeof bastionOpen === 'function' && typeof Bastion === 'object');
    await page.evaluate(() => { obClose(); closeAll(); labOpen(); });
    await page.click('[data-act="lab-bastion"]');
    await page.locator('#bastion .bsn-cls').waitFor();
    assert.equal(await page.locator('.bsn-c.on').count(), 5, 'deck de départ : 5 classes');
    /* changer une classe du deck */
    await page.click('.bsn-c.on >> nth=0'); assert.equal(await page.locator('.bsn-c.on').count(), 4);
    assert.equal(await page.locator('[data-act="bsn-go"]').isDisabled(), true);
    await page.click('.bsn-c:not(.on) >> nth=0'); assert.equal(await page.locator('.bsn-c.on').count(), 5);
    await page.click('[data-act="bsn-go"]');
    await page.locator('#bsn-c').waitFor();
    /* invoquer plusieurs fois vite (la garde des doubles touchers ne doit pas bloquer le jeu) */
    for (let i = 0; i < 4; i++) await page.click('#bsn-sum');
    assert.equal(await page.evaluate(() => BSN.st.sides[0].grid.filter(Boolean).length), 4);
    /* fusion par deux touchers sur le canevas */
    const ok = await page.evaluate(() => { const s = BSN.st.sides[0]; s.grid.fill(null); s.grid[0] = {k: s.deck[0], rk: 1, cd: 1}; s.grid[1] = {k: s.deck[0], rk: 1, cd: 1}; const L = BSN.L; return {x0: L.gx + L.cell / 2, x1: L.gx + L.cell * 1.5, y: L.gy[0] + L.cell / 2}; });
    const box = await page.locator('#bsn-c').boundingBox();
    await page.mouse.click(box.x + ok.x0, box.y + ok.y); await page.mouse.click(box.x + ok.x1, box.y + ok.y);
    assert.deepEqual(await page.evaluate(() => [BSN.st.sides[0].grid[0], BSN.st.sides[0].grid[1] && BSN.st.sides[0].grid[1].rk]), [null, 2]);
    /* le jeu avance, l'allié joue tout seul */
    await page.waitForFunction(() => BSN.st.wave >= 1 && BSN.st.sides[1].grid.some(Boolean), null, {timeout: 9000});
    await page.screenshot({path: '/tmp/bastion.png'});
    /* pause puis reprise */
    await page.click('[data-act="bsn-pause"]'); await page.locator('#bsnp').waitFor();
    const t0 = await page.evaluate(() => BSN.st.t); await page.waitForTimeout(400);
    assert.equal(await page.evaluate(() => BSN.st.t), t0, 'le temps s’arrête en pause');
    await page.click('[data-act="bsn-resume"]');
    /* runes : choix après la vague 5 nettoyée, jeu figé, effet appliqué */
    await page.evaluate(() => { BSN.st.wave = 5; BSN.st.spawnLeft = 0; BSN.st.foes = []; });
    await page.locator('#bsnr .bsn-r').first().waitFor();
    assert.equal(await page.locator('#bsnr .bsn-r').count(), 3);
    assert.ok(await page.evaluate(() => BSN.paused), 'figé pendant le choix');
    await page.locator('#bsnr .bsn-r').first().click();
    assert.equal(await page.locator('#bsnr').count(), 0);
    assert.equal(await page.evaluate(() => Object.keys(BSN.st.runes).length), 1);
    assert.equal(await page.locator('.bsn-hr img').count(), 1, 'rune affichée en haut');
    /* fin de partie : écran de résultat et record gardé */
    await page.evaluate(() => { BSN.st.lives = 0; BSN.st.foes.push({id: 1, hp: 1, max: 1, p: 1, spd: 0, boss: true, slowT: 0, slow: 0, stunT: 0, poison: 0, img: 0}); });
    await page.locator('.bsn-end').waitFor();
    assert.match(await page.textContent('.bsn-end'), /Mode test/);
    assert.ok(await page.evaluate(() => JSON.parse(localStorage.getItem('runelift-bastion-best')).w >= 1));
    await page.click('.bsn-end [data-act="bsn-quit"]');
    assert.equal(await page.locator('#bastion').count(), 0);
    assert.deepEqual(errors, []);
    console.log('OK : Bastion des Runes (mode test)');
  } finally { await browser.close(); }
}
main().catch(e => { console.error(e); process.exit(1); });
