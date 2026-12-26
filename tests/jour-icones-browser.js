const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {APP_VERSION} = require('../runelift-config');

/* Vue Jour (23 déc.) : les icônes des cartes sont en contour. Le rond venait des Étirements, dont le style remplit l'icône
   (bon pour le triangle Démarrer) : le crochet « Fait » rempli devenait une forme cassée. */
async function main() {
  const browser = await chromium.launch({headless: true});
  try {
    const page = await browser.newPage({viewport: {width: 380, height: 800}, locale: 'fr-CA', reducedMotion: 'reduce'});
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.route(/^https:\/\//, route => route.abort());
    await page.addInitScript(v => localStorage.setItem('carnet-muscu-v1', JSON.stringify({settings: {onboarded: true, game: false, lang: 'fr', seenVer: v, newsDay: '2026-12-07', obAsk: true, tour: {main: 1, wo: 1}}})), APP_VERSION);
    await page.goto(process.argv[2] || 'http://localhost:8770/');
    await page.evaluate(() => { obClose(); closeAll(); const d = new Date(); d.setHours(12);
      S.routines = [{id: 'p', name: 'Push A', exercises: [{name: 'Bench Press (Barbell)', sets: 3, reps: '8-10'}]}];
      S.schedule = [0, 1, 2, 3, 4, 5, 6].map(() => 'p'); S.history = [{id: 'h1', routineId: 'p', routineName: 'Push A', date: d.toISOString(), duration: 40, exercises: [{name: 'Bench Press (Barbell)', sets: [{w: 100, r: 8, done: true}]}]}];
      save(); setRoot('day'); dayEdit = true; render(); }); /* 26 déc. 2026 : les cartes à icône ronde sont dans « Modifier » ; les lignes courtes ont .dyli */
    await page.waitForSelector('.dyrow .sh-round.dyic');
    const fills = await page.$$eval('.dyrow .sh-round.dyic .ico', l => l.map(i => getComputedStyle(i).fill));
    assert.ok(fills.length >= 5, 'des icônes dans la vue Jour, Alimentation comprise : ' + fills.length);
    assert.ok(fills.every(f => f === 'none'), 'icônes en contour : ' + fills.join(', '));
    assert.equal(await page.$$eval('.dyrow .sh-round.dyic .ico', l => l.filter(i => i.innerHTML.includes('M20 6 9 17l-5-5')).length), 0, 'en « Modifier », pas de crochet'); assert.equal(await page.evaluate(() => { dayEdit = false; render(); return document.querySelectorAll('.dyhero .dydone').length; }), 1, 'séance faite : « Fait » dans la carte Séance du jour');
    const st = await page.$$eval('.sh-round:not(.dyic) .ico', l => l.map(i => getComputedStyle(i).fill));
    assert.ok(st.every(f => f !== 'none'), 'les autres ronds (triangle Démarrer des Étirements) restent pleins');
    await page.screenshot({path: '/tmp/jour-icones.png'});
    assert.deepEqual(errors, []);
    console.log('OK vue Jour : icônes en contour, crochet propre');
  } finally { await browser.close(); }
}
main().catch(e => { console.error(e); process.exit(1); });
