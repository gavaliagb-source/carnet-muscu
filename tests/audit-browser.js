const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {APP_VERSION} = require('../runelift-config');

/* 12.127.0 : audit du 15 déc. L'Aventure ne garde que le Donjon et les coffres ; le reste est rangé dans les bâtiments
   (Miroir et Mur des trophées à la Maison, Tableau des quêtes et Classements au Monument) ; Muscles en 4 onglets ;
   carte Guilde dans Jour ; fichiers sortis de index.html (i18n-en.js, food.js, coach.js) chargés sans erreur. */
async function main() {
  const browser = await chromium.launch({headless: true});
  try {
    const page = await browser.newPage({viewport: {width: 390, height: 844}, timezoneId: 'America/Toronto', locale: 'fr-CA', serviceWorkers: 'block'});
    page.setDefaultTimeout(8000);
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.route(/^https:\/\//, route => route.abort());
    await page.addInitScript(version => {
      if (localStorage.getItem('carnet-muscu-v1')) return;
      const day = n => new Date(Date.now() - n * 864e5).toISOString();
      const H = [6, 4, 2].map(n => ({id: 'h' + n, routineName: 'Haut A', date: day(n), duration: 50, exercises: [{name: 'Squat (Barre)', sets: [{w: 100, r: 5, done: true}, {w: 100, r: 5, done: true}, {w: 100, r: 5, done: true}]}]}));
      localStorage.setItem('carnet-muscu-v1', JSON.stringify({settings: {onboarded: true, game: true, lang: 'fr', seenVer: version, obAsk: true, tour: {main: 1, wo: 1, guild: 1, stretch: 1, cardio: 1, timers: 1, med: 1}, name: 'Test'}, history: H, routines: [], eco2: {t: day(30), fr: 0, g: 0}, village: {house: 1, monument: 0}}));
    }, APP_VERSION);
    await page.goto(process.argv[2] || 'http://localhost:8770/');
    await page.waitForFunction(() => typeof render === 'function' && typeof Village === 'object' && typeof vFood === 'function' && typeof coachAsk === 'function' && typeof UI_EN === 'object');
    await page.evaluate(() => { try { obClose(); } catch (e) {} closeAll(); });
    /* Aventure : Donjon et coffres seulement */
    const adv = await page.evaluate(() => { setRoot('guild'); render(); const q = s => document.querySelectorAll('#app ' + s).length; return [q('.grogue'), q('.gchests'), q('.ghero'), q('.gquest'), q('.gseg')]; });
    assert.deepEqual(adv, [1, 1, 0, 0, 0], 'Aventure = Donjon + coffres, sans onglets ni statut ni quêtes');
    /* Tableau des quêtes : 3 onglets */
    const tabs = sel => page.$$eval('#app ' + sel + ' button', b => b.map(x => x.textContent.trim()));
    await page.evaluate(() => go('gquests'));
    assert.deepEqual(await tabs('.gseg'), ['Jour', 'Semaine', 'Mois']);
    assert.equal(await page.locator('#app [data-gid="today"] .qrow').count() > 0, true, 'onglet Jour : la quête du jour, ouverte');
    for (const [k, sel] of [['w', '.dgline, .card'], ['m', '[data-gid="boss"]']]) { await page.evaluate(k => { S.settings.qTab = k; render(); }, k); assert.ok(await page.locator('#app ' + sel).count() > 0, k); }
    /* Mur des trophées : 4 onglets, chacun s'affiche */
    await page.evaluate(() => go('trophies'));
    assert.deepEqual(await tabs('.twseg'), ['Trophées', 'Médailles', 'Bestiaire', 'Collection']);
    for (const k of ['tro', 'med', 'best', 'coll']) { await page.evaluate(k => { S.settings.twTab = k; render(); }, k); assert.ok((await page.evaluate(() => document.querySelector('#app').textContent.length)) > 100, k); }
    /* Classements : 3 onglets */
    await page.evaluate(() => go('ranks'));
    assert.deepEqual(await tabs('.gseg'), ['Ligue', 'Saison', 'Guildes']);
    /* Monument : poste Tableau des quêtes ; Maison : Miroir → statut, Mur des trophées */
    await page.evaluate(() => { closeAll(); setRoot('village'); render(); go('vint', {k: 'monument'}); });
    await page.waitForSelector('#app .intw[data-b="monument"]');
    assert.equal(await page.locator('#app [data-act="in-st"][data-k="quests"]').count() > 0, true, 'Tableau des quêtes au Monument');
    await page.evaluate(() => document.querySelector('#app [data-act="in-st"][data-k="quests"]').click());
    await page.waitForFunction(() => cur().v === 'gquests');
    await page.evaluate(() => { closeAll(); setRoot('village'); render(); go('vint', {k: 'house'}); });
    await page.waitForSelector('#app .intw[data-b="house"]');
    await page.evaluate(() => document.querySelector('#app [data-act="in-st"][data-k="mirror"]').click()); await page.waitForSelector('.mirmodal'); await page.evaluate(() => document.querySelector('[data-act="mir-stat"]').click());
    await page.waitForFunction(() => cur().v === 'ghero');
    assert.equal(await page.locator('#app [data-act="hero-look"]').count(), 1, 'Apparence dans le statut');
    /* Muscles : 4 onglets ; recov et murank ouvrent Muscles */
    await page.evaluate(() => { closeAll(); setRoot('profile'); go('muscles'); });
    assert.deepEqual(await tabs('.pgseg:not(.pgsub)'), ['Carte', 'Radar', 'Rangs', 'Récup.']);
    for (const [v, t] of [['recov', 'recov'], ['murank', 'rank']]) assert.deepEqual(await page.evaluate(v => { go(v); return [cur().v, musT]; }, v), ['muscles', t]);
    /* Jour : carte Guilde ; Muscu : plus de carte Guilde */
    assert.deepEqual(await page.evaluate(() => { setRoot('day'); render(); const d = !!document.querySelector('#app .gstrip'); setRoot('train'); render(); return [d, !!document.querySelector('#app .gstrip')]; }), [true, false]);
    assert.deepEqual(errors, []);
    console.log('Audit 12.127.0 : Aventure (Donjon + coffres), Tableau des quêtes, Mur des trophées, Classements, Miroir, Muscles en 4 onglets, carte Guilde dans Jour, fichiers sortis de index.html.');
  } finally { await browser.close(); }
}
main().catch(e => { console.error(e); process.exit(1); });
