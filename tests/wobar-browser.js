/* 12.159.0 : pendant une séance, la barre de séance et le minuteur de repos ne cachent pas la saisie du Coach ; la barre se cache pendant qu'on écrit */
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {APP_VERSION} = require('../runelift-config');
(async () => {
  const b = await chromium.launch();
  try {
    for (const vp of [{width: 360, height: 800}, {width: 360, height: 640}, {width: 884, height: 1000}]) {
      const p = await b.newPage({viewport: vp, locale: 'fr-CA', serviceWorkers: 'block'}), errs = []; p.on('pageerror', e => errs.push(e.message)); await p.route(/^https:\/\//, r => r.abort());
      await p.addInitScript(v => { if (!localStorage.getItem('carnet-muscu-v1')) localStorage.setItem('carnet-muscu-v1', JSON.stringify({settings: {onboarded: true, game: true, lang: 'fr', seenVer: v, obAsk: true, tour: {main: 1, wo: 1, guild: 1}, name: 'T'}})); }, APP_VERSION);
      await p.goto(process.argv[2] || 'http://localhost:8770/'); await p.waitForFunction(() => typeof coachFit === 'function' && typeof wobFree === 'function' && typeof render === 'function');
      await p.evaluate(() => { try { obClose(); } catch (e) {} closeAll(); S.active = {id: 'x', start: new Date().toISOString(), routineName: 'Pull A', exercises: [{name: 'Rowing', sets: [{w: 10, r: 10, done: true}, {w: 10, r: 10}]}]};
        coachS.msgs = Array.from({length: 8}, (_, i) => ({r: i % 2 ? 'a' : 'u', t: 'Un message assez long pour remplir la page du coach. '.repeat(4)})); setRoot('coach'); render(); });
      const look = () => p.evaluate(() => { const r = s => { const e = document.querySelector(s), x = e && e.getBoundingClientRect(); return x && x.height ? {t: x.top, b: x.bottom} : null; }; return {inp: r('.coachin'), bar: r('#wobar'), tm: r('#timer.show'), nav: r('#nav'), sc: r('#coachsc')}; });
      await p.waitForTimeout(700); let m = await look(); assert.ok(m.bar && m.inp.b <= m.bar.t, 'saisie au-dessus de la barre ' + JSON.stringify(m)); assert.ok(m.sc.b - m.sc.t > 120);
      if (process.argv[3]) await p.screenshot({path: `${process.argv[3]}/wob-${vp.width}-${vp.height}.png`});
      await p.evaluate(() => { document.querySelector('#timer').classList.add('show'); }); await p.waitForTimeout(500); m = await look(); if (m.tm) assert.ok(m.inp.b <= m.tm.t, 'saisie au-dessus du minuteur ' + JSON.stringify(m)); if (process.argv[3]) await p.screenshot({path: `${process.argv[3]}/wobt-${vp.width}-${vp.height}.png`});
      await p.evaluate(() => document.querySelector('#timer').classList.remove('show'));
      await p.focus('.coachin textarea'); assert.equal((await look()).bar, null, 'barre cachée pendant la saisie'); await p.evaluate(() => document.activeElement.blur()); await p.waitForTimeout(700); m = await look(); assert.ok(m.bar && m.inp.b <= m.bar.t);
      /* 12.160.0 : boutons fixes en haut, le coach connaît la séance en cours, écran de départ sans défiler (sauf très petit écran avec minuteur) */
      const top = await p.evaluate(() => { const r = document.querySelector('[data-act="coach-new"]').getBoundingClientRect(), s = document.querySelector('#coachsc').getBoundingClientRect(); return [r.bottom <= s.top + 1, r.top > 0, /SÉANCE EN COURS.*Pull A.*1\/2/.test(coachSys())]; }); assert.deepEqual(top, [true, true, true]);
      await p.click('[data-act="coach-new"]'); await p.waitForTimeout(600); const st = () => p.evaluate(() => { const s = document.querySelector('#coachsc'); return [s.scrollHeight - s.clientHeight, document.querySelectorAll('.coachgr button').length]; });
      let z = await st(); if (process.argv[3]) await p.screenshot({path: `${process.argv[3]}/st-${vp.width}-${vp.height}.png`}); assert.ok(z[0] <= 2 && z[1] === 9, 'départ sans défiler ' + z);
      await p.evaluate(() => document.querySelector('#timer').classList.add('show')); await p.waitForTimeout(600); z = await st(); if (process.argv[3]) await p.screenshot({path: `${process.argv[3]}/stt-${vp.width}-${vp.height}.png`}); if (vp.height >= 800) assert.ok(z[0] <= 2, 'départ avec minuteur ' + z);
      assert.deepEqual(errs, []); await p.close();
    }
    console.log('Barre de séance et saisie du Coach : OK');
  } finally { await b.close(); }
})().catch(e => { console.error(e); process.exit(1); });
