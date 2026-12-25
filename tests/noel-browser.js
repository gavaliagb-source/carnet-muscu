const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {APP_VERSION} = require('../runelift-config');
/* Globelin, familier secret : toute activité terminée un 25 décembre (dès 2026) donne l'œuf ; rien les autres jours, ni pendant une activité */
async function main() {
  const browser = await chromium.launch({headless: true});
  try {
    const page = await browser.newPage({viewport: {width: 390, height: 844}, timezoneId: 'America/Toronto', locale: 'fr-CA', serviceWorkers: 'block'});
    page.setDefaultTimeout(8000);
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    const missing = []; page.on('response', r => { if (r.status() >= 400 && /fam\//.test(r.url())) missing.push(r.url()); });
    await page.route(/^https:\/\//, route => route.abort());
    await page.addInitScript(version => { if (!localStorage.getItem('carnet-muscu-v1')) localStorage.setItem('carnet-muscu-v1', JSON.stringify({settings: {onboarded: true, game: true, lang: 'fr', seenVer: version, obAsk: true, tour: {main: 1, wo: 1, guild: 1}, name: 'Test'}})); }, APP_VERSION);
    await page.goto(process.argv[2] || 'http://localhost:8770/');
    await page.waitForFunction(() => typeof noelVoir === 'function' && typeof render === 'function');
    const essai = (champ, date, jeu = true) => page.evaluate(([champ, date, jeu]) => {
      try { obClose(); } catch (e) {} closeAll(); noelVu = 0; S.settings.game = jeu; S.comp = {rz: 1, own: {panda: {h: 30}}, act: 'panda'}; S.history = []; S.stretchLog = []; S.medLog = []; S.active = null;
      if (champ) S[champ] = [{id: 'x', date: new Date(date).toISOString(), name: 'A', duration: 20, sec: 300, exercises: []}];
      noelVoir(); const r = !!document.querySelector('.modal [data-act="noel-egg"]'); closeAll(); clearTimeout(noelTm); return r;
    }, [champ, date, jeu]);
    assert.equal(await essai('history', '2026-12-24T23:59:00-05:00'), false, 'la veille : rien');
    assert.equal(await essai('history', '2026-12-26T00:01:00-05:00'), false, 'le lendemain : rien');
    assert.equal(await essai('history', '2025-12-25T12:00:00-05:00'), false, 'un vieux Noël importé : rien');
    assert.equal(await essai('history', '2026-12-25T12:00:00-05:00', false), false, 'Suivi simple : rien');
    for (const c of ['history', 'stretchLog', 'medLog']) assert.equal(await essai(c, '2026-12-25T00:05:00-05:00'), true, c + ' à Noël');
    assert.equal(await essai('history', '2028-12-25T22:00:00-05:00'), true, 'les Noëls suivants aussi');
    /* pas pendant une autre fenêtre */
    assert.equal(await page.evaluate(() => { noelVu = 0; modal('<p>x</p>'); noelVoir(); const r = !!document.querySelector('[data-act="noel-egg"]'); clearTimeout(noelTm); closeAll(); return r; }), false);
    /* fermer sans prendre : l'œuf revient ; le prendre : il éclot et devient actif, une seule fois */
    await page.evaluate(() => { noelVu = 0; noelVoir(); });
    if (process.env.SHOT) { await page.waitForTimeout(900); await page.screenshot({path: process.env.SHOT + '/oeuf.png'}); }
    await page.click('.modal [data-act="noel-egg"]'); await page.waitForSelector('.modal #cpevo');
    assert.deepEqual(await page.evaluate(() => ({own: Object.keys(compSt().own).sort(), act: compSt().act})), {own: ['globelin', 'panda'], act: 'globelin'});
    await page.waitForTimeout(3500); if (process.env.SHOT) await page.screenshot({path: process.env.SHOT + '/eclos.png'});
    assert.equal(await page.evaluate(() => { closeAll(); noelVu = 0; noelVoir(); return !!document.querySelector('[data-act="noel-egg"]'); }), false, 'déjà à toi');
    /* sauvegarde relue, compétence, phrases, aucune image manquante ; pas dans le choix normal */
    assert.deepEqual(await page.evaluate(() => { save(); migrate(S); return [!!S.comp.own.globelin, !!RuneliftV2.famCombat(S), compList().includes('globelin'), !!FamVoice.fiche('globelin')]; }), [true, true, false, true]);
    const im = await page.evaluate(async () => { const L = ['fam/globelin-oeuf.webp']; [0, 1, 2].forEach(i => ['', 'c', 's'].forEach(s => L.push(compPic('globelin', i, s)))); return Promise.all(L.map(u => new Promise(r => { const m = new Image(); m.onload = () => r(m.naturalWidth); m.onerror = () => r(0); m.src = u; }))); });
    assert.deepEqual(im, Array(10).fill(768));
    if (process.env.SHOT) for (const st of [1, 2]) { await page.evaluate(st => { closeAll(); S.familiars.list.globelin = {xp: RuneliftV2.famXpAt(st * 10 + 1), ev: st}; compInfo(); }, st); await page.waitForTimeout(1500); await page.screenshot({path: process.env.SHOT + '/fiche' + st + '.png'}); }
    assert.deepEqual(missing, []); assert.deepEqual(errors, []);
    console.log('Noël : œuf de neige pour toute activité du 25 décembre, rien les autres jours, éclosion une seule fois');
  } finally { await browser.close(); }
}
main().catch(e => { console.error(e); process.exit(1); });
