const assert = require('node:assert/strict');
const {chromium} = require('playwright');

/* Audit des 9 lois d'interface (27 déc. 2026), parcours d'un nouveau joueur :
   visites de 3 étapes au plus, « Bien démarrer » qui ne part pas de zéro, l'œuf mystère à la fin de l'accueil,
   un seul « Démarrer » vif dans Muscu, « Terminer » discret au début de la séance, récompense avant la sauvegarde. */
async function main() {
  const browser = await chromium.launch({headless: true});
  try {
    const page = await browser.newPage({viewport: {width: 390, height: 844}, timezoneId: 'America/Toronto', locale: 'fr-CA', serviceWorkers: 'block'});
    page.setDefaultTimeout(6000);
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.route(/^https:\/\//, route => route.abort());
    await page.goto(process.argv[2] || 'http://localhost:8770/');
    await page.waitForSelector('[data-act="ob-try"]');
    const tours = await page.evaluate(() => Object.fromEntries(Object.entries(TOURS).map(([k, L]) => [k, L.filter(s => !s.when).length])));
    for (const [k, n] of Object.entries(tours)) assert.ok(n <= 3, `visite « ${k} » : ${n} étapes, 3 au plus`);
    await page.click('[data-act="ob-try"]');
    for (let i = 0; i < 4; i++) { await page.click('[data-act="ob-next"]'); await page.waitForTimeout(300); }
    assert.equal(await page.locator('.ob-egg').count(), 1, 'œuf mystère montré à la fin de l’accueil');
    assert.match(await page.locator('.ob-egg').innerText(), /œuf mystère/);
    const eggY = await page.locator('.ob-egg').evaluate(e => e.getBoundingClientRect().bottom), btnY = await page.locator('[data-act="ob-end"]').first().evaluate(e => e.getBoundingClientRect().top);
    assert.ok(eggY < btnY, 'l’œuf se voit sans défiler');
    await page.locator('[data-act="ob-end"]').nth(2).click(); await page.waitForTimeout(800);
    assert.equal(await page.locator('#toast.show').count(), 0, 'plus de bulle « Bienvenue » par-dessus les onglets');
    await page.evaluate(() => { tourStart = () => {}; S.settings.tour = Object.fromEntries(Object.keys(TOURS).map(k => [k, 1])); go('train'); });
    await page.waitForSelector('.card.guide');
    const g = await page.locator('.card.guide .small.muted').first().innerText();
    assert.match(g, /^[1-9]\d*\/7$/, 'Bien démarrer ne part pas de zéro : ' + g);
    const vifs = await page.locator('.rc2-go.primary').count(), tous = await page.locator('.rc2-go').count();
    assert.ok(tous >= 2 && vifs === 1, `un seul « Démarrer » vif (${vifs} sur ${tous})`);
    assert.equal(await page.locator('.rt-new.primary').count(), 0, '« Nouvelle » n’est plus un bouton vif');
    await page.locator('.rc2-go.primary').click(); await page.waitForSelector('#hdr [data-act="finish"]');
    assert.equal(await page.locator('#hdr [data-act="finish"].primary').count(), 0, '« Terminer » discret au début');
    await page.evaluate(() => { S.active.exercises.forEach(e => e.sets.forEach(s => { s.w = 100; s.r = 8; s.done = true; })); render(); });
    assert.equal(await page.locator('#hdr [data-act="finish"].primary').count(), 1, '« Terminer » vif une fois la séance avancée');
    await page.click('#hdr [data-act="finish"]'); await page.waitForSelector('.finxp');
    if (await page.locator('.svcard').count()) {
      const pos = await page.evaluate(() => document.querySelector('.finxp').compareDocumentPosition(document.querySelector('.svcard')) & Node.DOCUMENT_POSITION_FOLLOWING);
      assert.ok(pos, 'la barre d’XP vient avant la carte de sauvegarde');
    }
    assert.deepEqual(errors, []);
    console.log('Neuf lois : visites courtes, guide entamé, œuf, un seul bouton vif, Terminer, fin de séance.');
  } finally { await browser.close(); }
}
main().catch(e => { console.error(e); process.exit(1); });
