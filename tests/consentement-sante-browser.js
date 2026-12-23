const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {APP_VERSION} = require('../runelift-config');

/* Consentement aux données de santé avant la sauvegarde en ligne (RGPD art. 9, My Health My Data Act, Loi 25), 2026-12-23.
   Sans accord : rien n'est envoyé (cbSyncBackup, cpSync) ; refuser coupe la sauvegarde ; accepter la relance ; retirer l'accord l'arrête.
   Usage : node tests/consentement-sante-browser.js http://localhost:8770/ */
const BASE = process.argv[2] || 'http://localhost:8770/';

async function main() {
  const browser = await chromium.launch({headless: true});
  try {
    const page = await browser.newPage({viewport: {width: 390, height: 844}, locale: 'fr-CA', timezoneId: 'America/Toronto'}); page.setDefaultTimeout(8000);
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.route(/^https:\/\//, r => r.abort());
    await page.addInitScript(v => localStorage.setItem('carnet-muscu-v1', JSON.stringify({settings: {onboarded: true, lang: 'fr', seenVer: v, obAsk: true, hlthOk: 1, tour: {main: 1, wo: 1}}, routines: [], history: []})), APP_VERSION);
    await page.goto(BASE); await page.waitForFunction(() => typeof hconsAsk === 'function' && typeof cbSyncBackup === 'function');
    /* compte Google imité : on compte ce qui serait écrit */
    await page.evaluate(() => { obClose(); closeAll(); window.__w = 0;
      const doc = () => ({get: async () => ({exists: false, data: () => ({})}), set: async () => { __w++; }, collection: () => ({doc, get: async () => ({docs: []})})});
      window.firebase = {apps: [1], auth: () => ({currentUser: {uid: 'u1'}}), firestore: Object.assign(() => ({collection: () => ({doc})}), {FieldValue: {serverTimestamp: () => 1}})};
      fbSignIn = async () => ({uid: 'u1'}); S.cb = {on: true}; });
    /* 1. sauvegarde demandée sans accord : fenêtre, rien d'écrit */
    await page.evaluate(() => { window.__r = cbSyncBackup(true); });
    await page.locator('#hcons').waitFor();
    assert.match(await page.textContent('#hcons'), /données de santé/);
    assert.equal(await page.evaluate(() => __r), false);
    assert.equal(await page.evaluate(() => __w), 0, 'rien ne part avant l’accord');
    /* 2. refuser : sauvegarde coupée */
    await page.click('[data-act="hcons-no"]');
    assert.deepEqual(await page.evaluate(() => [!!S.settings.hcons, S.cb.on, __w]), [false, false, 0]);
    /* 3. activer la sauvegarde : l'accord est demandé avant ; accepter la met en marche */
    await page.evaluate(() => { window.__e = cbEnable(); });
    await page.locator('#hcons').waitFor();
    await page.click('[data-act="hcons-ok"]');
    await page.waitForFunction(() => S.cb && S.cb.on === true);
    assert.match(await page.evaluate(() => S.settings.hcons), /^\d{4}-\d\d-\d\d$/);
    /* 4. sauvegarde automatique sans accord pendant une séance : ne dérange pas */
    await page.evaluate(() => { delete S.settings.hcons; S.active = {start: Date.now(), exercises: []}; closeAll(); });
    assert.equal(await page.evaluate(() => cbSyncBackup(false)), false);
    assert.equal(await page.locator('#hcons').count(), 0, 'pas de fenêtre en pleine séance');
    /* 5. retirer son accord */
    await page.evaluate(() => { S.active = null; S.settings.hcons = '2026-12-23'; S.cb.on = true; askConfirm = async () => true; });
    await page.evaluate(() => hconsOff());
    assert.deepEqual(await page.evaluate(() => [!!S.settings.hcons, S.cb.on]), [false, false]);
    assert.deepEqual(errors, []);
    console.log('OK : consentement aux données de santé avant la sauvegarde en ligne');
  } finally { await browser.close(); }
}
main().catch(e => { console.error(e); process.exit(1); });
