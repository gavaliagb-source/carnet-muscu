const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {APP_VERSION} = require('../runelift-config');

/* Le site dans la coquille iPhone (branche ios, 25 déc. 2026), simulée : Capacitor.getPlatform() = 'ios', module RLHealth présent.
   Apple Santé à la place de Health Connect dans les textes, bouton « Continuer avec Apple », connexion Apple → Firebase avec le bon nonce.
   Et sur Android / le web : rien ne change. Usage : node tests/iphone-coquille-browser.js http://localhost:8770/ */
const BASE = process.argv[2] || 'http://localhost:8770/';
const seed = v => localStorage.setItem('carnet-muscu-v1', JSON.stringify({settings: {onboarded: true, lang: 'fr', seenVer: v, newsDay: '2099-01-01', obAsk: true, hlthOk: 1, guideOff: 1, tour: {main: 1, wo: 1}, name: 'Test', sfx: false, hc: true}}));
(async () => {
  const browser = await chromium.launch(), errors = [];
  const page = async plat => {
    const ctx = await browser.newContext({viewport: {width: 390, height: 844}, locale: 'fr-CA', serviceWorkers: 'block'}), p = await ctx.newPage();
    p.on('pageerror', e => errors.push(plat + ' : ' + e.message)); p.setDefaultTimeout(8000); await p.route(/^https:/, r => r.abort());
    await p.addInitScript(([v, plat]) => {
      if (!localStorage.getItem('carnet-muscu-v1')) localStorage.setItem('carnet-muscu-v1', JSON.stringify({settings: {onboarded: true, lang: 'fr', seenVer: v, newsDay: '2099-01-01', obAsk: true, hlthOk: 1, guideOff: 1, tour: {main: 1, wo: 1}, name: 'Test', sfx: false, hc: true}}));
      if (!plat) return;
      window.__login = []; window.__cred = null;
      window.Capacitor = {isNativePlatform: () => true, getPlatform: () => plat, Plugins: {
        RLHealth: {status: async () => ({available: true, ver: 7, reason: 'ok', granted: ['workout', 'calories', 'weight'], apple: plat === 'ios'}), request: async () => ({granted: ['workout']})},
        SocialLogin: {initialize: async c => { window.__init = c; }, login: async o => { window.__login.push(o); return {result: {idToken: 'jeton-apple', profile: {email: 'a@b.c'}}}; }}}};
    }, [APP_VERSION, plat]);
    await p.goto(BASE); await p.waitForFunction(() => typeof isIOSApp === 'function' && window.rlBoot); await p.evaluate(() => { try { obClose(); } catch (e) {} closeAll(); });
    return p;
  };

  /* iPhone */
  const p = await page('ios');
  const ios = await p.evaluate(async () => { await hcStatus(); return {ios: isIOSApp(), n: HCN(), lab: signLab('G'), card: hcBody ? hcBody() : ''}; });
  assert.equal(ios.ios, true); assert.equal(ios.n, 'Apple Santé'); assert.equal(ios.lab, 'Continuer avec Apple');
  assert.match(ios.card, /Apple Santé/); assert.doesNotMatch(ios.card, /Health Connect|Samsung|Play Store/);
  /* Connexion Apple : Apple reçoit l'empreinte SHA-256 du nonce, Firebase le nonce lui-même */
  const sign = await p.evaluate(async () => {
    let cred = null; window.firebase = {auth: Object.assign(() => ({currentUser: null, signInWithCredential: async c => { cred = c; }}), {OAuthProvider: function (id) { this.credential = o => ({id, ...o}); }})};
    await natAppleSignIn(); const o = window.__login[0], h = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(cred.rawNonce))), x => x.toString(16).padStart(2, '0')).join('');
    return {prov: o.provider, ok: o.options.nonce === h && cred.rawNonce.length === 64, id: cred.id, tok: cred.idToken, init: !!window.__init.apple, g: window.__init.google === undefined};
  });
  assert.deepEqual(sign, {prov: 'apple', ok: true, id: 'apple.com', tok: 'jeton-apple', init: true, g: true});
  assert.equal(await p.evaluate(() => natIosPick()), 'apple', 'sans client Google iOS : Apple directement');

  /* Android : rien ne change */
  const a = await page('android');
  const and = await a.evaluate(async () => { await hcStatus(); return {ios: isIOSApp(), n: HCN(), lab: signLab('G').includes('<svg'), card: hcBody(), init: natSlCfg()}; });
  assert.equal(and.ios, false); assert.equal(and.n, 'Health Connect'); assert.ok(and.lab); assert.match(and.card, /Health Connect/); assert.deepEqual(Object.keys(and.init), ['google']);
  /* Web : pas de coquille */
  const w = await page(null);
  assert.deepEqual(await w.evaluate(() => [isIOSApp(), HCN()]), [false, 'Health Connect']);

  assert.deepEqual(errors, []); await browser.close(); console.log('Coquille iPhone (site) : OK');
})().catch(e => { console.error(e); process.exit(1); });
