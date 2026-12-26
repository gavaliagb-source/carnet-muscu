const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {APP_VERSION} = require('../runelift-config');
/* Les 40 talents de classe : chacun change vraiment le héros du Puits, le raid ou l'Or de fin ; l'arbre montre 10 talents, 1 à gauche et 1 à droite */
(async () => {
  const b = await chromium.launch();
  try {
    for (const [lang, width] of [['fr', 390], ['en', 320], ['fr', 720]]) {
      const p = await b.newPage({viewport: {width, height: 860}, serviceWorkers: 'block'}); p.setDefaultTimeout(9000); const errs = [], miss = []; p.on('pageerror', e => errs.push(e.message)); p.on('response', r => { if (r.status() >= 400 && /assets\//.test(r.url())) miss.push(r.url()); });
      await p.route(/^https:\/\//, r => r.abort());
      await p.addInitScript(([v, lang]) => localStorage.setItem('carnet-muscu-v1', JSON.stringify({settings: {onboarded: true, game: true, lang, seenVer: v, newsDay: '2099-01-01', obAsk: true, tour: {main: 1, wo: 1, guild: 1}, name: 'Test', sfx: false}, history: []})), [APP_VERSION, lang]);
      await p.goto(process.argv[2] || 'http://localhost:8770/'); await p.waitForFunction(() => window.rlBoot && typeof Grimoire === 'object'); await p.waitForTimeout(800);
      const dead = await p.evaluate(() => { try { noelVu = 1; } catch (e) {} closeAll(); S.comp = {rz: 1, own: {panda: {h: 0}}, act: 'panda'}; S.familiars = {list: {panda: {xp: 0, ev: 0}}}; const bad = [];
        const shot = () => { RC = {}; return JSON.stringify([puitsHero(), heroRaid(), ctB('pay'), ctB('wp')]); };
        for (const k of PCL_ALL) { const A = attrSt(); A.cls = k; A.cx = {[k]: 1e9}; for (let i = 0; i < 5; i++) { const seen = []; for (let j = 0; j < 2; j++) { S.ctal = {}; const a = shot(); ctPick(k)[i] = j; const z = shot(); if (a === z) bad.push(`${k} ${i} ${j} sans effet`); seen.push(z); } if (seen[0] === seen[1]) bad.push(`${k} ${i} identiques`); } }
        S.ctal = {gs: [0]}; attrSt().cls = 'gs'; attrSt().cx = {gs: 1e9}; save(); go('grim'); return bad; });
      assert.deepEqual(dead, []);
      await p.click('.grrib[data-p="1"]'); await p.waitForTimeout(900); const N = p.locator('.grpg[data-p="1"] .grn[data-k^="c:"]'); assert.equal(await N.count(), 10); assert.equal(await p.locator('.grhide').count(), 0);
      const R = await N.evaluateAll(L => { const w = document.querySelector('.grpg[data-p="1"]').getBoundingClientRect(); return L.map(e => { const r = e.querySelector('.grl').getBoundingClientRect(); return [Math.round(r.left - w.left), Math.round(w.right - r.right), r.left + r.width / 2 < w.left + w.width / 2]; }); });
      assert.equal(R.filter(r => r[2]).length, 5); assert.ok(R.every(r => r[0] >= 0 && r[1] >= 0), 'une étiquette sort de la page : ' + JSON.stringify(R));
      if (process.env.VOIR) await p.screenshot({path: `${process.env.VOIR}-${lang}${width}.png`});
      await p.locator('.grpg[data-p="1"] .grn[data-k="c:0:1"]').click(); await p.locator('#grst', {hasText: lang === 'fr' ? 'Tu récupères 2 PV après chaque combat gagné.' : 'You recover 2 HP after each fight won.'}).waitFor();
      if (process.env.VOIR) await p.screenshot({path: `${process.env.VOIR}-t-${lang}${width}.png`});
      await p.click('#grst [data-act="ct-pick"]'); assert.equal(await p.evaluate(() => S.ctal.gs[0]), 1);
      /* une vraie Frappe à l'écran : l'étiquette « Talent », puis les étapes se finissent sans erreur */
      await p.evaluate(() => { closeAll(); S.rf = {...(S.rf || {}), tut: 1, dg: 1, a2: 1}; RFUI.open(); const r = RF.newRun({seed: 5, cls: 'r', hero: {f1: .1, mu: 1, burn: .08, pierce: 1, wh: 3, boss: .06}}); r.free = true; r.fight = null; const f = RF.startFight(r); f.foe.hp = f.foe.max = 1e6; f.sel = f.hand.slice(0, 2); RFUI._set(r, 'fight'); });
      await p.waitForTimeout(500); await p.evaluate(() => { window.vus = []; new MutationObserver(L => L.forEach(m => m.addedNodes.forEach(n => { const x = n.textContent || ''; if (/Talent [×+]/.test(x)) vus.push(x.match(/Talent [×+][\d.,]+/)[0]); }))).observe(document.getElementById('rf'), {childList: true, subtree: true}); });
      await p.click('#rf [data-rf="play"]'); await p.waitForFunction(() => RFUI._state().run.fight.n === 1 && !RFUI._state().busy, null, {timeout: 20000});
      assert.equal(await p.evaluate(() => vus.length >= 2), true, 'étiquettes des talents : ' + await p.evaluate(() => vus.join(' | ')));
      assert.deepEqual(errs, []); assert.deepEqual(miss, []); await p.close();
    }
    console.log('Talents de classe : OK');
  } finally { await b.close(); }
})().catch(e => { console.error(e); process.exit(1); });
