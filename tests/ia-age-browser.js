const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {APP_VERSION} = require('../runelift-config');

/* IA intégrée réservée aux 18 ans et plus (conditions de l'API Gemini) et confidentialité par défaut (Loi 25 art. 9.1), 2026-12-23.
   - âge inconnu : fenêtre (18 ans ou plus / moins de 18 ans) avant la 1re demande ; rien ne part avant la réponse ;
   - moins de 18 ans (réponse ou date de naissance) : aucune demande à l'IA intégrée, Gemini en externe (copier-coller) ;
   - classement mondial et notification aux amis désactivés de base ; inscription automatique d'avant retirée une fois.
   Usage : node tests/ia-age-browser.js http://localhost:8770/ */
const BASE = process.argv[2] || 'http://localhost:8770/';

async function open(browser, settings) {
  const page = await browser.newPage({viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true, locale: 'fr-CA'});
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  page.setDefaultTimeout(8000); await page.route(/^https:\/\//, r => r.abort());
  await page.addInitScript(([v, s]) => localStorage.setItem('carnet-muscu-v1', JSON.stringify({settings: {onboarded: true, lang: 'fr', seenVer: v, obAsk: true, hlthOk: 1, tour: {main: 1, wo: 1}, ...s}, routines: [], history: []})), [APP_VERSION, settings]);
  await page.goto(BASE);
  await page.waitForFunction(() => typeof aiGate === 'function' && typeof gemAsk === 'function');
  await page.evaluate(() => { obClose(); closeAll(); window.__calls = 0; gemShared = async () => { __calls++; return 'ok IA'; }; gemOwn = gemShared; });
  return {page, errors};
}

async function main() {
  const browser = await chromium.launch({headless: true});
  try {
    /* 1. Âge inconnu : la fenêtre passe avant tout envoi ; « 18 ans ou plus » laisse partir la demande */
    { const {page, errors} = await open(browser, {});
      await page.evaluate(() => { window.__p = gemAsk('bonjour').then(t => t, e => 'ERR ' + e.code); });
      await page.locator('#aiage').waitFor();
      assert.match(await page.textContent('#aiage'), /18 ans et plus/);
      assert.match(await page.textContent('#aiage'), /des personnes chez Google peuvent le lire/);
      assert.equal(await page.evaluate(() => __calls), 0, 'rien ne part avant la réponse');
      await page.click('[data-act="ai-age-ok"]');
      assert.equal(await page.evaluate(() => __p), 'ok IA');
      assert.equal(await page.evaluate(() => [S.settings.aiOk, __calls].join()), '1,1');
      await page.evaluate(() => gemAsk('encore'));
      assert.equal(await page.locator('#aiage').count(), 0, 'une seule fois');
      assert.deepEqual(errors, []); await page.close(); }
    /* 2. « Moins de 18 ans » : erreur age, puis Gemini en externe partout */
    { const {page, errors} = await open(browser, {});
      await page.evaluate(() => { window.__p = gemAsk('bonjour').then(t => t, e => 'ERR ' + e.code); });
      await page.click('[data-act="ai-age-no"]');
      assert.equal(await page.evaluate(() => __p), 'ERR age');
      assert.equal(await page.evaluate(() => [!!S.settings.aiU18, __calls, aiMinor()].join()), 'true,0,true');
      /* fenêtre commune « Demander à Gemini » : directement le chemin externe, sans bouton vers l'IA intégrée */
      await page.evaluate(() => gemDlg({title: 'Test', prompt: () => 'ma demande', done: () => {}}));
      await page.locator('[data-act="gem-ext"]').waitFor();
      assert.equal(await page.locator('[data-act="gem-go"], [data-act="gem-on"]').count(), 0);
      assert.match(await page.textContent('#gemdlg'), /18 ans et plus/);
      /* Coach : message envoyé, aucune demande, carte « Demander à Gemini (copier-coller) » */
      await page.evaluate(() => { closeAll(); coachShow(); coachPush('Fais-moi une routine'); });
      await page.locator('[data-act="coach-alt"]').waitFor();
      assert.equal(await page.evaluate(() => [coachS.err, __calls].join()), 'age,0');
      await page.click('[data-act="coach-alt"]');
      await page.locator('#gemdlg [data-act="gem-ext"]').waitFor();
      /* clé perso : refusée aussi */
      await page.evaluate(() => { closeAll(); gemSetup(); });
      assert.equal(await page.locator('#gemset').count(), 0);
      assert.deepEqual(errors, []); await page.close(); }
    /* 3. La date de naissance du profil passe avant la réponse donnée */
    { const {page, errors} = await open(browser, {aiOk: 1, dob: (new Date().getFullYear() - 16) + '-01-15'});
      assert.equal(await page.evaluate(() => gemAsk('x').then(() => 'ok', e => e.code)), 'age');
      assert.equal(await page.evaluate(() => __calls), 0);
      await page.evaluate(() => { S.settings.dob = '1990-05-05'; });
      assert.equal(await page.evaluate(() => gemAsk('x')), 'ok IA');
      assert.deepEqual(errors, []); await page.close(); }
    /* 4. Confidentialité par défaut */
    { const {page, errors} = await open(browser, {lbOn: true});
      const r = await page.evaluate(() => ({lb: S.settings.lbOn, del: S.settings.lbDel, mig: S.settings.lbMig, go: S.settings.goShare === true}));
      assert.deepEqual(r, {lb: null, del: 1, mig: 1, go: false}, 'inscription automatique retirée, notification aux amis éteinte');
      await page.evaluate(() => { setRoot('profile'); render(); go('settings'); go('setp', {k: 'notifs'}); });
      assert.equal(await page.locator('input[data-set="goShare"]').isChecked(), false);
      assert.deepEqual(errors, []); await page.close(); }
    { const {page, errors} = await open(browser, {lbOn: true, lbJ: 1});
      assert.equal(await page.evaluate(() => S.settings.lbOn), true, 'un joueur qui a choisi de rejoindre reste inscrit');
      assert.deepEqual(errors, []); await page.close(); }
    /* 5. Europe : IA intégrée coupée (palier sans frais interdit), Gemini en externe, sans fenêtre d'âge */
    { const page = await browser.newPage({viewport: {width: 390, height: 844}, locale: 'fr-FR', timezoneId: 'Europe/Berlin'}); page.setDefaultTimeout(8000);
      await page.route(/^https:\/\//, r => r.abort());
      await page.addInitScript(v => localStorage.setItem('carnet-muscu-v1', JSON.stringify({settings: {onboarded: true, lang: 'fr', seenVer: v, obAsk: true, hlthOk: 1, aiOk: 1, tour: {main: 1, wo: 1}}, routines: [], history: []})), APP_VERSION);
      await page.goto(BASE); await page.waitForFunction(() => typeof aiGate === 'function');
      await page.evaluate(() => { obClose(); closeAll(); window.__calls = 0; gemShared = async () => { __calls++; return 'x'; }; gemOwn = gemShared; });
      assert.equal(await page.evaluate(() => gemAsk('x').then(() => 'ok', e => e.code)), 'eu');
      assert.equal(await page.evaluate(() => [__calls, rgEU(), rgNA()].join()), '0,true,false');
      await page.evaluate(() => gemDlg({title: 'T', prompt: () => 'p', done: () => {}}));
      await page.locator('[data-act="gem-ext"]').waitFor();
      assert.match(await page.textContent('#gemdlg'), /Europe, Royaume-Uni, Suisse/);
      await page.close(); }
    console.log('OK : IA 18 ans et plus (fenêtre, Gemini en externe, date de naissance) et confidentialité par défaut');
  } finally { await browser.close(); }
}
main().catch(e => { console.error(e); process.exit(1); });
