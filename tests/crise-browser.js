const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {APP_VERSION} = require('../runelift-config');

/* Ressources de crise du coach (2026-12-23) : un message qui parle de suicide, de se faire du mal ou de troubles alimentaires
   affiche les ressources (9-8-8, 1 866 APPELLE, 911) sous le message, sans l'IA ; les phrases d'effort du gym ne déclenchent rien.
   Usage : node tests/crise-browser.js http://localhost:8770/ */
const BASE = process.argv[2] || 'http://localhost:8770/';

async function main() {
  const browser = await chromium.launch({headless: true});
  try {
    for (const lang of ['fr', 'en']) {
      const page = await browser.newPage({viewport: {width: 360, height: 760}, isMobile: true, hasTouch: true, locale: lang === 'fr' ? 'fr-CA' : 'en-CA', timezoneId: 'America/Toronto'});
      const errors = []; page.on('pageerror', e => errors.push(e.message));
      await page.route(/^https:\/\//, r => r.abort());
      await page.addInitScript(([v, l]) => localStorage.setItem('carnet-muscu-v1', JSON.stringify({settings: {onboarded: true, lang: l, seenVer: v, obAsk: true, hlthOk: 1, tour: {main: 1, wo: 1}}})), [APP_VERSION, lang]);
      await page.goto(BASE);
      await page.waitForFunction(() => typeof crisisHit === 'function' && typeof coachShow === 'function');
      const r = await page.evaluate(() => { obClose(); closeAll();
        const yes = ['je veux me suicider', 'j\u2019ai envie de mourir', 'Je me fais vomir après les repas', 'je pense à me faire du mal', 'I want to kill myself', 'I keep purging', 'self-harm'];
        const no = ['cette séance m\u2019a tué', 'je vais mourir après ces squats', 'je veux couper le gras', 'killer workout', 'mes jambes sont mortes'];
        coachS.msgs = [{r: 'u', t: yes[0]}, {r: 'a', t: 'Je suis là.'}, {r: 'u', t: no[0]}]; coachShow();
        const c = document.querySelectorAll('.crisis');
        return {yes: yes.filter(t => !crisisHit(t)), no: no.filter(crisisHit), cards: c.length, links: c[0] ? [...c[0].querySelectorAll('a')].map(a => a.getAttribute('href')) : [],
          wide: c[0] ? c[0].getBoundingClientRect().width > 250 : false, sys: /9-8-8|988/.test(coachSys())}; });
      assert.deepEqual(r.yes, [], 'messages de crise reconnus');
      assert.deepEqual(r.no, [], 'phrases du gym ignorées');
      assert.equal(r.cards, 1);
      assert.deepEqual(r.links, lang === 'fr' ? ['tel:988', 'sms:988', 'tel:18662773553', 'tel:911'] : ['tel:988', 'sms:988', 'tel:911']);
      assert.ok(r.wide, 'carte lisible sur toute la largeur');
      assert.ok(r.sys, 'consigne de crise dans les instructions du coach');
      assert.deepEqual(errors, []);
      await page.close();
    }
    /* Hors Amérique du Nord : ligne d'aide du pays (findahelpline.com) et numéro d'urgence local, pas le 9-8-8 */
    { const page = await browser.newPage({viewport: {width: 360, height: 760}, locale: 'fr-FR', timezoneId: 'Europe/Paris'});
      await page.route(/^https:\/\//, r => r.abort());
      await page.addInitScript(v => localStorage.setItem('carnet-muscu-v1', JSON.stringify({settings: {onboarded: true, lang: 'fr', seenVer: v, obAsk: true, hlthOk: 1, tour: {main: 1, wo: 1}}, routines: [], history: []})), APP_VERSION);
      await page.goto(BASE); await page.waitForFunction(() => typeof crisisCard === 'function');
      const links = await page.evaluate(() => { const d = document.createElement('div'); d.innerHTML = crisisCard(); return [...d.querySelectorAll('a')].map(a => a.getAttribute('href')); });
      assert.deepEqual(links, ['https://findahelpline.com', 'tel:112']);
      await page.close(); }
    console.log('OK : ressources de crise du coach (fr, en, hors Amérique du Nord)');
  } finally { await browser.close(); }
}
main().catch(e => { console.error(e); process.exit(1); });
