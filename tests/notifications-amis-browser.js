const assert = require('node:assert/strict'), http = require('node:http'), fs = require('node:fs'), path = require('node:path');
const {chromium} = require('playwright');
const {APP_VERSION} = require('../runelift-config');
/* Notifications entre amis, appli fermée : offre, activation, abonnement renouvelé, envoi par le serveur et secours direct, arrêt, iPhone dans Safari.
   Propre petit serveur : l'appli avec PUSH_URL rempli, et un faux serveur de notifications sur /__p. */
const ROOT = path.join(__dirname, '..'), MIME = {html: 'text/html', js: 'text/javascript', json: 'application/json', webp: 'image/webp', png: 'image/png'};
(async () => {
  const calls = []; let mst = 200;
  const srv = http.createServer((q, r) => { const u = new URL(q.url, 'http://x'), p = decodeURIComponent(u.pathname);
    if (p.startsWith('/__p')) { let b = ''; q.on('data', c => b += c); q.on('end', () => { calls.push([p.slice(4), b ? JSON.parse(b) : null, q.headers.authorization || '']); r.writeHead(p === '/__p/m' ? mst : 200, {'Content-Type': 'application/json'}); r.end('{"k":"BAAA","g":1}'); }); return; }
    const f = path.join(ROOT, p === '/' ? 'index.html' : p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
    let d = fs.readFileSync(f); if (p === '/runelift-config.js') d = String(d).replace(/const PUSH_URL = '[^']*'/, `const PUSH_URL = 'http://localhost:${srv.address().port}/__p'`); r.writeHead(200, {'Content-Type': MIME[f.split('.').pop()] || 'application/octet-stream'}); r.end(d); });
  await new Promise(r => srv.listen(0, r)); const BASE = `http://localhost:${srv.address().port}/`, browser = await chromium.launch(), errors = [];
  const open = async (o = {}, lang = 'fr') => { const cx = await browser.newContext({viewport: {width: 360, height: 800}, reducedMotion: 'reduce', ...o}), page = await cx.newPage(); page.setDefaultTimeout(12000); page.on('pageerror', e => errors.push(e.message)); await page.route(/^https:\/\//, r => r.abort());
    await page.addInitScript(([v, lang]) => { let pm = 'default'; Object.defineProperty(Notification, 'permission', {get: () => pm}); Notification.requestPermission = async () => (pm = 'granted'); /* Chromium sans écran refuse tout */ if (!localStorage.getItem('carnet-muscu-v1')) localStorage.setItem('carnet-muscu-v1', JSON.stringify({settings: {onboarded: true, game: false, lang, seenVer: v, newsDay: '2099-01-01', obAsk: true, ugcOk: '2026-01-01', tour: {main: 1, wo: 1, fr: 1}, name: 'Moi', sfx: false, fr: {on: true, fb: true, file: 'fb:moi', list: [{c: 'fb:ami1', n: 'Ana'}]}}, history: []})); }, [APP_VERSION, lang]);
    const boot = async () => { await page.goto(BASE); await page.waitForFunction(() => window.rlBoot && typeof wpOn === 'function'); await page.evaluate(() => { window.DB = []; const doc = p => ({collection: n => col(p + '/' + n), set: async v => { DB.push([p, v]); }, get: async () => ({exists: false, data: () => ({})}), delete: async () => {}, onSnapshot: () => () => {}}), col = p => ({doc: i => doc(p + '/' + i), where: () => col(p), limit: () => col(p), get: async () => ({docs: []}), onSnapshot: () => () => {}});
      window.firebase = {apps: [1], auth: () => ({currentUser: {uid: window.UID || 'moi', getIdToken: async () => 'JETON'}}), firestore: () => ({collection: col})}; fbSignIn = async () => firebase.auth().currentUser; authGate = () => {};
      let sub = null; window.EP = 'https://push/1'; PushManager.prototype.getSubscription = async () => sub; PushManager.prototype.subscribe = async () => (sub = {endpoint: EP, toJSON: () => ({endpoint: EP, keys: {p256dh: 'x', auth: 'y'}}), unsubscribe: async () => { sub = null; }}); }); };
    await boot(); return {page, cx, boot}; };
  try {
    const {page, cx, boot} = await open(); await page.evaluate(() => { closeAll(); setRoot('friends'); render(); });
    assert.equal(await page.locator('.wpc').count(), 1); assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); await page.click('.wpc [data-act="wp-on"]'); await page.waitForFunction(() => wpState() === 'on' && wpGet().ep);
    const s = calls.find(c => c[0] === '/s'); assert.deepEqual([s[1].s.endpoint, s[1].no, s[2]], ['https://push/1', [], 'Bearer JETON']); await page.waitForFunction(() => !document.querySelector('.wpc'));
    /* déjà à jour : aucun envoi de plus ; réglage changé ou autre compte : renouvelé, l'ancien compte est libéré */
    calls.length = 0; assert.equal(await page.evaluate(() => wpSync(false)), true); assert.equal(calls.length, 0);
    await page.evaluate(() => { S.settings.wpGo = false; return wpSync(false); }); assert.deepEqual(calls.map(c => c[0]), ['/s']); assert.deepEqual(calls[0][1].no, ['go']);
    calls.length = 0; await page.evaluate(() => { window.UID = 'autre'; return wpSync(false); }); assert.deepEqual(calls.map(c => c[0]), ['/u', '/s']); assert.deepEqual(calls[0][1], {u: 'moi', e: 'https://push/1'}); await page.evaluate(() => { window.UID = 'moi'; return wpSync(false); });
    /* Envoi : par le serveur ; en panne, écriture directe ; refusé par les règles, rien d'autre */
    const send = () => page.evaluate(async () => { DB.length = 0; localStorage.removeItem('rl-inb'); try { await inboxAdd('ami1', inboxPayload('moi', 'Moi', {type: 'sh', id: 'abcd1234', k: 'r', n: 'Jambes'})); return ['ok', DB.length]; } catch (e) { return [e.message, DB.length]; } });
    calls.length = 0; assert.deepEqual(await send(), ['ok', 0]); assert.deepEqual([calls[0][0], calls[0][1].to, calls[0][1].d.type, /^moi_\d+_0$/.test(calls[0][1].id)], ['/m', 'ami1', 'sh', true]);
    mst = 502; assert.deepEqual(await send(), ['ok', 1]); mst = 403; assert.deepEqual(await send(), ['inbox-not-friend', 0]); mst = 200;
    /* Réglages */
    await page.evaluate(() => { closeAll(); }); assert.match(await page.evaluate(() => wpSet()), /data-set="wpush" checked[\s\S]*data-set="wpGo"/);
    await page.goto(BASE + '?go=friends'); await page.waitForFunction(() => window.rlBoot && cur().v === 'friends'); await boot();
    /* Arrêt : le serveur oublie cet appareil */
    calls.length = 0; await page.evaluate(() => wpOff()); assert.equal(calls[0][0], '/u'); assert.equal(await page.evaluate(() => wpState()), 'off'); await cx.close();
    /* Appli Android : un vieil APK ne s'abonne pas ; un récent une seule fois ; réglage coupé = oublié ; déconnexion aussi */
    const an = await open(); calls.length = 0; const A = await an.page.evaluate(async () => { let ami = 0; const w = () => new Promise(r => setTimeout(r, 200)); window.Capacitor = {isNativePlatform: () => true, getPlatform: () => 'android', Plugins: {RLLive: {bg: async () => {}, status: async () => ({ami}), addListener: () => {}, widget: async () => {}, live: async () => {}, pending: async () => ({items: []}), launch: async () => ({})}, FirebaseMessaging: {checkPermissions: async () => ({receive: 'granted'}), getToken: async () => ({token: 'JETONGOOGLE'}), addListener: () => {}}}}; fbReady = async () => {};
      await bgSync(); await w(); const old = wpGet().ep || ''; ami = 1; await bgSync(); await w(); await bgSync(); await w(); const st = [wpCard(), wpGet().g]; S.settings.bgNotif = false; await bgSync(); await w(); return [old, ...st, wpGet().ep || '']; });
    assert.deepEqual(A, ['', '', 1, '']); assert.deepEqual(calls.map(c => [c[0], c[1].g || c[1].e]), [['/s', 'JETONGOOGLE'], ['/u', 'JETONGOOGLE']]); await an.cx.close();
    /* iPhone dans Safari : on explique l'écran d'accueil au lieu d'échouer ; « Non merci » est respecté */
    const ip = await open({userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1'}, 'en'); await ip.page.evaluate(() => { closeAll(); S.settings.iosHintOff = true; setRoot('friends'); render(); });
    await ip.page.click('.wpc [data-act="wp-on"]'); await ip.page.waitForFunction(() => /Add to Home Screen/.test(document.querySelector('.modal').textContent)); await ip.page.evaluate(() => closeAll()); await ip.page.click('.wpc [data-act="wp-no"]'); assert.equal(await ip.page.locator('.wpc').count(), 0);
    assert.deepEqual(errors, []); console.log('Notifications entre amis (web) : OK');
  } finally { await browser.close(); srv.close(); }
})().catch(e => { console.error(e); process.exit(1); });
