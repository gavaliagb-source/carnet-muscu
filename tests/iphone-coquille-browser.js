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
        RLLive: {pending: async () => ({items: []}), launch: async () => ({}), bg: async () => ({ok: true}), widget: async () => ({ok: true}), print: async () => ({ok: true}), saveImage: async () => ({ok: true}), bgNow: async () => ({ok: true}), shareFile: async () => ({ok: true}), shareText: async () => ({ok: true}), live: async () => ({ok: true}), remind: async () => ({ok: true}), remindTest: async () => ({ok: true}), status: async () => ({notif: true}), addListener: async () => ({remove() {}})},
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
  /* Bogues trouvés le 25 déc. : rapport de bogue étiqueté Android, vérification de l'APK, Drive, réglages Android, rappels */
  const fx = await p.evaluate(async () => { let apk = 0; const f0 = window.fetch; window.fetch = async (u, o) => { if (/android-test/.test(String(u))) apk++; return f0(u, o); }; await apkCheck(true); window.fetch = f0;
    let drive = ''; try { await gdAuth(true); } catch (e) { drive = e.message; }
    let plan = null; Capacitor.Plugins.RLLive.remind = async x => { plan = x; return {ok: true}; }; S.settings.remind = true; await remindSync();
    S.settings.notif = true; return {plat: brPlat(), apk, drive, plan: !!plan && typeof plan.hour === 'number', reg: typeof vSettings === 'function' ? '' : ''}; });
  assert.equal(fx.plat, 'iphone-natif'); assert.equal(fx.apk, 0, 'pas de vérification de l’APK sur iPhone'); assert.match(fx.drive, /pas encore offert sur iPhone/); assert.ok(fx.plan, 'rappels envoyés à l’iPhone');
  /* Suppression du compte, compte Apple : on se reconnecte avec Apple (jamais Google), puis l'accès Apple est révoqué */
  const del = await p.evaluate(async () => {
    const seen = {re: null, rev: null, gl: 0}; window.__login = [];
    Capacitor.Plugins.SocialLogin.login = async o => { if (o.provider === 'google') seen.gl++; window.__login.push(o); return {result: {idToken: 'jeton-apple', authorizationCode: 'code-apple'}}; };
    const u = {uid: 'u1', providerData: [{providerId: 'apple.com'}], metadata: {lastSignInTime: new Date(Date.now() - 864e5).toUTCString()}, reauthenticateWithCredential: async c => { seen.re = c.id; }, delete: async () => { seen.gone = 1; }};
    const A = {currentUser: u, signOut: async () => {}, revokeAccessToken: async c => { seen.rev = c; }};
    /* Firestore simulé : toute chaîne d'appels marche, toute lecture est vide */
    const db = new Proxy(function () {}, {get: (t, k) => k === 'get' ? async () => ({docs: [], exists: false, data: () => ({})}) : k === 'delete' || k === 'set' || k === 'update' ? async () => {} : k === 'then' ? undefined : (() => db), apply: () => db});
    window.firebase = {apps: [1], auth: Object.assign(() => A, {OAuthProvider: function (id) { this.credential = o => ({id, ...o}); }, GoogleAuthProvider: {credential: () => ({id: 'google.com'})}}), firestore: Object.assign(() => db, {FieldValue: {delete: () => null, serverTimestamp: () => null}})};
    const inp = document.createElement('input'); inp.id = 'delconf'; inp.value = 'SUPPRIMER'; document.body.appendChild(inp); const btn = document.createElement('button');
    try { await delAccount(btn); } catch (e) { seen.err = e.message; }
    return {seen, apple: fbApple(u)}; });
  assert.equal(del.apple, true); assert.equal(del.seen.re, 'apple.com', 'reconnexion avec Apple'); assert.equal(del.seen.gl, 0, 'jamais Google'); assert.equal(del.seen.rev, 'code-apple', 'accès Apple révoqué'); assert.equal(del.seen.gone, 1, 'compte supprimé');

  /* Android : rien ne change */
  const a = await page('android');
  const and = await a.evaluate(async () => { await hcStatus(); return {ios: isIOSApp(), n: HCN(), lab: signLab('G').includes('<svg'), card: hcBody(), init: natSlCfg()}; });
  assert.equal(and.ios, false); assert.equal(and.n, 'Health Connect'); assert.ok(and.lab); assert.match(and.card, /Health Connect/); assert.deepEqual(Object.keys(and.init), ['google']);
  /* Web : pas de coquille */
  const w = await page(null);
  assert.deepEqual(await w.evaluate(() => [isIOSApp(), HCN()]), [false, 'Health Connect']);

  assert.deepEqual(errors, []); await browser.close(); console.log('Coquille iPhone (site) : OK');
})().catch(e => { console.error(e); process.exit(1); });
