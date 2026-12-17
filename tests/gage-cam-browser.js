const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {APP_VERSION} = require('../runelift-config');
/* 12.203.0 : faire son gage devant la caméra : compte en direct, gage validé, reprise, caméra coupée à la fermeture.
   Usage : node tests/gage-cam-browser.js http://localhost:8770/ ; VID=film.mjpeg TASK=pose.task : essai avec le vrai modèle. */
const BASE = process.argv[2] || 'http://localhost:8770/', VID = process.env.VID, TASK = process.env.TASK;
(async () => {
  const b = await chromium.launch({args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', ...(VID ? ['--use-file-for-fake-video-capture=' + VID] : [])]});
  try {
    for (const [w, h, lang] of VID ? [[360, 740, 'fr']] : [[360, 740, 'fr'], [740, 820, 'fr'], [740, 360, 'fr'], [360, 740, 'en']]) {
      const ctx = await b.newContext({viewport: {width: w, height: h}, hasTouch: true, isMobile: true, locale: 'fr-CA', reducedMotion: 'reduce', serviceWorkers: 'block', permissions: ['camera']}), p = await ctx.newPage(), err = []; p.setDefaultTimeout(VID ? 90000 : 12000); p.on('pageerror', e => err.push(e.message));
      await p.route(/^https:\/\//, r => r.abort()); if (TASK) await p.route('**/__pose.task', r => r.fulfill({path: TASK, contentType: 'application/octet-stream'}));
      await p.addInitScript(([v, lang]) => localStorage.setItem('carnet-muscu-v1', JSON.stringify({routines: [], history: [], settings: {onboarded: true, game: true, lang, unit: 'lb', seenVer: v, newsDay: '2026-12-08', obAsk: true, hlthOk: 1, tour: {main: 1, wo: 1, guild: 1}}})), [APP_VERSION, lang]);
      await p.goto(BASE); await p.waitForFunction(() => typeof ggCamOpen === 'function' && typeof ggRows === 'function'); await p.waitForTimeout(900);
      await p.evaluate(real => { obClose(); closeAll(); const D = 864e5, at = x => new Date(Date.now() - x * D).toISOString(), id = 'perdu', fr = FRS(); fr.file = fr.file || 'fb:moi'; fr.list = [{c: 'fb:ami', n: 'Alex'}];
        fr.ch = [{id, k: 'reps', g: 'pu10', d: 7, to: 'fb:ami', from: at(9), until: at(2)}]; frData['fb:ami'] = {d: {name: 'Alex', up: at(0), cp: {[id]: 50}, cpf: [id]}}; window.sent = []; window.chSend = (to, m) => { sent.push([to, m.type, m.id]); return Promise.resolve(true); };
        if (real) window.POSE_MODEL = location.origin + '/__pose.task';
        else { /* corps simulé : window.K = 0 bras tendus, 1 en bas ; null = personne */
          window.K = null; window.shut = 0; PoseKit.live = async () => ({detect(cv) { if (K == null) return null; const el = 165 - K * 80, reach = .56 * Math.sin(el / 2 * Math.PI / 180), w = Array.from({length: 33}, () => [0, 0, 0]);
            for (const o of [0, 1]) { const z = o ? .15 : -.15, s = [.49, -.09, z]; w[11 + o] = s; w[23 + o] = [0, 0, z]; w[25 + o] = [-.42, .07, z]; w[27 + o] = [-.84, .14, z]; w[15 + o] = [s[0], s[1] + reach, z]; w[13 + o] = [s[0] - Math.sqrt(Math.max(0, .0784 - reach * reach / 4)), s[1] + reach / 2, z]; }
            return {p: w.map(q => [cv.width * (.5 + q[0] * .45), cv.height * (.55 + q[1] * .45), 1]), w}; }, close() { shut++; }}); }
      }, !!TASK);
      assert.equal(await p.evaluate(() => ggPending().length), 1, 'gage en attente');
      await p.evaluate(() => { setRoot('friends'); render(); }); const btn = p.locator('[data-act="ggc-open"]').first(); await btn.scrollIntoViewIfNeeded();
      const shot = async n => { if (process.env.SHOT) { await p.waitForTimeout(300); await p.screenshot({path: `${process.env.SHOT}/gc-${w}-${h}-${lang}${VID ? '-vrai' : ''}-${n}.png`}); } };
      assert.equal(await p.locator('[data-act="gg-add"]').first().isVisible(), false, 'saisie à la main rangée'); await shot('carte'); await btn.click();
      const fit = () => p.evaluate(() => { const H = innerHeight, L = [...document.querySelectorAll('#ggcb>*, .ggct>*')].map(e => e.getBoundingClientRect()); return L.every(r => r.left >= 0 && r.right <= innerWidth + 1 && r.top >= 0 && r.bottom <= H + 1); });
      assert.ok(await fit(), 'aide dans l’écran'); await shot('aide'); await p.locator('[data-act="ggc-go"]').click(); await p.waitForSelector('#ggcnum');
      const num = () => p.locator('#ggcnum').innerText(), hint = () => p.locator('#ggch').innerText();
      if (TASK) { const t0 = Date.now(); let last = ''; while (Date.now() - t0 < 80000) { const n = await p.evaluate(() => ggC && ggC.st === 'on' ? document.querySelector('#ggcnum').textContent + ' ' + (ggC.hint || '') : 'fini'); if (n !== last) console.log(((Date.now() - t0) / 1000).toFixed(1) + ' s', last = n); if (n === 'fini') break; if (n.startsWith('3') && !window0.s) { window0.s = 1; await shot('compte'); } await p.waitForTimeout(100); } await shot('fin'); assert.equal(await p.evaluate(() => S.gage.perdu), 1); assert.deepEqual(err, []); continue; }
      assert.equal(await num(), '0'); await p.waitForFunction(() => /corps|body/.test(document.querySelector('#ggch').textContent)); assert.ok(await fit());
      const rep = async k => { for (const v of [0, k / 2, k, k, k / 2, 0]) { await p.evaluate(v => { K = v; }, v); await p.waitForTimeout(170); } };
      for (let i = 1; i <= 3; i++) { await rep(1); await p.waitForFunction(i => document.querySelector('#ggcnum').textContent === String(i), i); } await shot('compte');
      await rep(.4); assert.equal(await num(), '3', 'demi-pompe'); assert.match(await hint(), lang === 'fr' ? /plus bas/ : /lower/);
      /* Arrêter avant la fin garde le compte et coupe la caméra */
      await p.evaluate(() => { window.trk = ggC.cam.getTracks()[0]; }); await p.locator('#ggcam [data-act="close"]').first().click(); assert.deepEqual(await p.evaluate(() => [trk.readyState, shut, S.gageAdd.perdu, (S.gage || {}).perdu || 0, ggC]), ['ended', 1, 3, 0, null]);
      await p.locator('[data-act="ggc-open"]').first().click(); await p.locator('[data-act="ggc-go"]').click(); await p.waitForSelector('#ggcnum'); assert.equal(await num(), '3');
      for (let i = 4; i <= 10; i++) { await rep(1); if (i < 10) await p.waitForFunction(i => document.querySelector('#ggcnum').textContent === String(i), i); }
      await p.waitForSelector('.ggcok'); await shot('fin'); assert.ok(await fit());
      assert.deepEqual(await p.evaluate(() => [S.gageCam.perdu, S.gage.perdu, sent.filter(x => x[1] === 'gage').length, ggC.cam]), [10, 1, 1, null]);
      await p.locator('#ggcb [data-act="close"]').click(); assert.equal(await p.evaluate(() => ggPending().length), 0);
      /* L'ami voit que c'est filmé ; l'inverse aussi */
      await p.evaluate(() => { const c = FRS().ch[0], d = frData['fb:ami'].d; c.id = 'gagne'; d.cp = {gagne: -5}; d.cpf = ['gagne']; d.gg = {gagne: 1}; d.gv = ['gagne']; render(); }); assert.match(await p.locator('.ggrow').innerText(), lang === 'fr' ? /Vérifié par la caméra/ : /Verified by camera/);
      await p.evaluate(() => { frData['fb:ami'].d.gv = []; render(); }); assert.match(await p.locator('.ggrow').innerText(), lang === 'fr' ? /sans caméra/ : /without camera/);
      /* Mode test : essayer sans gage ; rien n'est gardé ni envoyé */
      await p.evaluate(() => { S.settings.lab = true; closeAll(); window.snt = sent.length; window.add = JSON.stringify(S.gageAdd); ggCamLab(); }); assert.equal(await p.locator('[data-act="ggc-try"]').count(), 6); await shot('essai'); await p.locator('[data-act="ggc-try"][data-g="pu10"]').click(); await p.locator('[data-act="ggc-go"]').click(); await p.waitForSelector('#ggcnum');
      for (let i = 1; i <= 10; i++) { await rep(1); if (i < 10) await p.waitForFunction(i => document.querySelector('#ggcnum').textContent === String(i), i); } await p.waitForSelector('.ggcok'); await p.locator('#ggcb [data-act="close"]').click(); assert.deepEqual(await p.evaluate(() => [sent.length === snt, JSON.stringify(S.gageAdd) === add]), [true, true]); assert.deepEqual(err, []); await ctx.close();
    }
    console.log('gage-cam-browser OK');
  } finally { await b.close(); }
})().catch(e => { console.error(e); process.exit(1); });
const window0 = {};
