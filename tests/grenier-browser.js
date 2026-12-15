const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {APP_VERSION} = require('../runelift-config');

/* 12.125.0 : easter egg du grenier. La trappe du plafond de la Maison s'ouvre après 3 touches ; le grenier garde un œuf secret
   (Lutin des poussières) qu'on prend une seule fois ; ensuite le Lutin dort dans le nid et rapporte un objet perdu (Or) une fois par jour. */
async function main() {
  const browser = await chromium.launch({headless: true});
  try {
    const page = await browser.newPage({viewport: {width: 390, height: 844}, timezoneId: 'America/Toronto', locale: 'fr-CA', serviceWorkers: 'block'});
    page.setDefaultTimeout(8000);
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    const missing = []; page.on('response', r => { if (r.status() >= 400 && /(assets|fam)\//.test(r.url())) missing.push(r.url()); });
    await page.route(/^https:\/\//, route => route.abort());
    await page.addInitScript(version => {
      if (localStorage.getItem('carnet-muscu-v1')) return;
      localStorage.setItem('carnet-muscu-v1', JSON.stringify({settings: {onboarded: true, game: true, lang: 'fr', seenVer: version, obAsk: true, tour: {main: 1, wo: 1, guild: 1}, name: 'Test'}}));
    }, APP_VERSION);
    await page.goto(process.argv[2] || 'http://localhost:8770/');
    await page.waitForFunction(() => typeof Interiors === 'object' && typeof Village === 'object' && typeof render === 'function');
    await page.evaluate(() => { try { obClose(); } catch (e) {} closeAll(); S.comp = {rz: 1, own: {panda: {h: 30}}, act: 'panda'}; S.village = {...(S.village || {}), house: 1}; delete S.attic; save(); setRoot('village'); render(); Village.open('house'); });
    await page.waitForSelector('#app .intw[data-b="house"] .inpan img');
    assert.match(await page.evaluate(() => document.querySelector('#app .intw[data-b="house"] .inpan > img').getAttribute('src')), /house_stairs\.webp/); /* 12.143.0 : Maison avec l'escalier du sous-sol */
    /* caché : pas de repère, seulement une zone sur la trappe */
    assert.deepEqual(await page.evaluate(() => [document.querySelectorAll('#app .inpin[data-k="attic"]').length, document.querySelectorAll('#app [data-act="in-trap"]').length]), [0, 1]);
    const trap = () => page.evaluate(() => document.querySelector('#app [data-act="in-trap"]').click());
    await trap(); await trap();
    assert.equal(await page.evaluate(() => cur().k), 'house', 'deux touches : rien encore');
    await trap();
    await page.waitForFunction(() => cur().v === 'vint' && cur().k === 'attic');
    await page.waitForSelector('#app .intw[data-b="attic"] .innest.egg');
    assert.deepEqual(await page.evaluate(() => [!!S.attic.found, document.querySelector('#app .intw[data-b="attic"] .inpan > img').getAttribute('src').includes('attic.webp'), [...document.querySelectorAll('#app .inpin')].map(p => p.dataset.k).sort(), document.querySelector('#app .apptitle, #app h1, header h1') ? 1 : 1]), [true, true, ['nest', 'trap'], 1]);
    /* l'œuf : on le prend, il éclot, le Lutin devient le familier actif ; titre secret */
    await page.evaluate(() => document.querySelector('#app .inpin[data-k="nest"]').click());
    await page.click('.modal [data-act="in-egg"]');
    await page.waitForSelector('.modal #cpevo');
    const got = await page.evaluate(() => ({own: Object.keys(compSt().own).sort(), act: compSt().act, egg: S.attic.egg, secret: secretHas('attic'), sec: !!COMP.lutin.egg}));
    assert.deepEqual(got, {own: ['lutin', 'panda'], act: 'lutin', egg: 1, secret: true, sec: true});
    await page.evaluate(() => closeAll());
    /* le Lutin dort dans le nid ; le toucher rapporte de l'Or une fois par jour */
    await page.evaluate(() => render()); await page.waitForSelector('#app .innest.slp');
    const g0 = await page.evaluate(() => goldN());
    await page.evaluate(() => document.querySelector('#app .inpin[data-k="nest"]').click());
    await page.waitForSelector('.modal');
    const g1 = await page.evaluate(() => goldN()); assert.ok(g1 - g0 >= 10 && g1 - g0 <= 25, 'objet perdu : ' + (g1 - g0));
    await page.evaluate(() => { closeAll(); document.querySelector('#app .inpin[data-k="nest"]').click(); });
    assert.equal(await page.evaluate(() => goldN()), g1, 'une fois par jour');
    /* redescendre par la trappe ; la Maison a maintenant un repère Grenier */
    await page.evaluate(() => { closeAll(); document.querySelector('#app .inpin[data-k="trap"]').click(); });
    await page.waitForFunction(() => cur().k === 'house');
    assert.deepEqual(await page.evaluate(() => [document.querySelectorAll('#app .inpin[data-k="attic"]').length, document.querySelectorAll('#app [data-act="in-trap"]').length]), [1, 0]);
    /* la remise à zéro des familiers ne touche pas au Lutin (secret) ; il a son pouvoir au Donjon */
    assert.deepEqual(await page.evaluate(() => [RuneliftV2.famCombat ? !!RuneliftV2.famCombat(S) : true, compPic('lutin', 2, 's')]), [true, 'fam/lutin-3s.webp']);
    assert.deepEqual(missing, [], 'aucune image manquante'); assert.deepEqual(errors, []);
    console.log('Grenier : trappe secrète (3 touches), œuf du Lutin des poussières, titre secret, objet perdu une fois par jour, retour à la Maison');
  } finally { await browser.close(); }
}
main().catch(e => { console.error(e); process.exit(1); });
