const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {APP_VERSION} = require('../runelift-config');
/* 12.141.0 : musique Aléatoire. Vrais fichiers, lecture avancée près de la fin : la piste suivante démarre seule (Lo-Fi, puis ambiances de méditation).
   Usage : node tests/music-shuffle-browser.js http://localhost:8770/ */
const BASE = process.argv[2] || 'http://localhost:8770/', SHOTS = process.env.SHOTS;
(async () => {
  const browser = await chromium.launch({args: ['--autoplay-policy=no-user-gesture-required']});
  for (const mix of [true, false]) {
    const ctx = await browser.newContext({viewport: {width: 360, height: 780}, hasTouch: true, isMobile: true, locale: 'fr-CA', reducedMotion: 'reduce', serviceWorkers: 'block'});
    const page = await ctx.newPage(), errors = []; page.setDefaultTimeout(15000); page.on('pageerror', e => errors.push(e.message)); await page.route(/^https:\/\//, r => r.abort());
    /* http.server ne sait pas répondre par morceaux : sans ça, <audio> ne peut pas avancer dans la piste */
    if (!mix) await page.route(/\.mp3$/, r => { const b = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', new URL(r.request().url()).pathname)), m = /bytes=(\d+)-(\d*)/.exec(r.request().headers().range || 'bytes=0-'), s = +m[1], e = m[2] ? +m[2] : b.length - 1;
      return r.fulfill({status: 206, headers: {'content-type': 'audio/mpeg', 'accept-ranges': 'bytes', 'content-range': `bytes ${s}-${e}/${b.length}`}, body: b.subarray(s, e + 1)}); });
    await page.addInitScript(([v, mix]) => { localStorage.setItem('carnet-muscu-v1', JSON.stringify({settings: {mixAudio: mix, onboarded: true, game: false, lang: 'fr', unit: 'lb', theme: 'oled', seenVer: v, newsDay: '2026-12-08', obAsk: true, tour: {main: 1, wo: 1}, name: 'Test'}})); }, [APP_VERSION, mix]);
    await page.goto(BASE); await page.waitForFunction(() => typeof MedAmb === 'object' && typeof startStretchObj === 'function');
    const ord = await page.evaluate(() => { let last = -1, ok = true; const seen = new Set(); for (let n = 0; n < 300; n++) { const o = mixOrder([0, 1, 2], last); if (o[0] === last || [...o].sort().join() !== '0,1,2') ok = false; last = o[2]; seen.add(o.join()); } return [ok, seen.size > 3]; });
    assert.deepEqual(ord, [true, true], 'jamais deux fois la même, ordre varié');
    /* espionne les lecteurs créés */
    if (mix) await page.evaluate(() => { window.AU = []; const p = MixAudio.prototype.play; MixAudio.prototype.play = function () { if (!AU.includes(this)) AU.push(this); return p.call(this); }; });
    else await page.evaluate(() => { S.settings.mixAudio = false; window.AU = []; const p = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function () { if (!AU.includes(this)) AU.push(this); return p.call(this); }; });
    await page.evaluate(() => { obClose(); closeAll(); startStretchObj({id: 'x', n: ['Test', 'Test'], items: [{n: ['A', 'A'], k: 'hold', sec: 300, sets: 1}]}); });
    const lofi = () => page.locator('#lofit').textContent(), seen = [await lofi()];
    for (let n = 0; n < 5; n++) { await page.waitForFunction(() => AU[0] && !AU[0].paused && AU[0].duration > 100); await page.evaluate(() => { AU[0].currentTime = AU[0].duration - .4; }); await page.waitForFunction(t => document.querySelector('#lofit').textContent !== t, seen.at(-1)); seen.push(await lofi()); }
    assert.equal(new Set(seen.slice(0, 3)).size, 3, 'les 3 pistes passent : ' + seen.join(' > ')); assert.equal(await page.evaluate(() => Lofi.playing()), true);
    await page.locator('[data-act="lofi-menu"]').click(); assert.equal(await page.locator('.stlopt.on').getAttribute('data-i'), '-2'); if (SHOTS && mix) await page.screenshot({path: SHOTS + '/m1.png'});
    const now = await lofi(); await page.locator('[data-act="lofi-pick"][data-i="-2"]').click(); assert.equal(await lofi(), now, 'déjà Aléatoire : la piste continue');
    if (SHOTS && mix) await page.screenshot({path: SHOTS + '/m2.png'});
    await page.evaluate(() => Lofi.pick(1)); assert.equal(await page.evaluate(() => AU[0].loop), true, 'piste choisie = boucle');
    await page.evaluate(() => Lofi.pick(-2)); assert.equal(await lofi(), 'Measured Reach'); assert.equal(await page.evaluate(() => AU[0].loop), false);
    await page.locator('[data-act="lofi-next"]').click(); assert.notEqual(await lofi(), 'Measured Reach');
    /* Méditation : défaut inchangé (silence), puis Aléatoire */
    await page.evaluate(() => { stopStretch(); setRoot('med'); render(); }); assert.equal(await page.evaluate(() => medPref().snd), 'none');
    await page.click('[data-act="med-snd"]'); await page.click('[data-act="med-sndpick"][data-v="mix"]'); if (SHOTS && mix) await page.screenshot({path: SHOTS + '/m3.png'});
    await page.evaluate(() => { AU.length = 0; medStart('free'); medBegin(); });
    const med = [];
    for (let n = 0; n < 4; n++) {
      await page.waitForFunction(n => AU.length === n + 1 && AU[n].duration > 100 && !AU[n].paused, n); med.push(await page.evaluate(() => MedAmb._state().src));
      await page.evaluate(n => { AU[n].currentTime = AU[n].duration - 4.5; }, n);
    }
    assert.equal(new Set(med.slice(0, 3)).size, 3, 'les 3 ambiances passent : ' + med.join(' > ')); assert.notEqual(med[3], med[2]);
    await page.waitForFunction(() => AU.length === 5 && AU.filter(a => !a.paused).length === 1, null, {timeout: 15000});
    await page.evaluate(() => medStop()); await page.waitForFunction(() => AU.every(a => a.paused));
    assert.deepEqual(errors, []); await ctx.close(); console.log(mix ? 'Web Audio' : 'lecteur <audio>', 'OK');
  }
  await browser.close(); console.log('Musique aléatoire OK');
})().catch(e => { console.error(e); process.exit(1); });
