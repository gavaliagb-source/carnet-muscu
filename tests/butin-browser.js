const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {APP_VERSION} = require('../runelift-config');
/* 12.191.0 : fin de run lisible du haut en bas (blason entier, butin avec ses effets) ; « Coffre plein » : voir ce que fait un objet avant de le vendre.
   Usage : node tests/butin-browser.js http://localhost:8770/ */
const BASE = process.argv[2] || 'http://localhost:8770/';
(async () => {
  const b = await chromium.launch();
  try {
    for (const [w, h, lang] of [[360, 740, 'fr'], [740, 820, 'fr'], [360, 740, 'en']]) {
      const ctx = await b.newContext({viewport: {width: w, height: h}, hasTouch: true, isMobile: true, locale: 'fr-CA', reducedMotion: 'reduce', serviceWorkers: 'block'}), p = await ctx.newPage(), err = []; p.setDefaultTimeout(9000); p.on('pageerror', e => err.push(e.message));
      await p.route(/^https:\/\//, r => r.abort());
      await p.addInitScript(([v, lang]) => localStorage.setItem('carnet-muscu-v1', JSON.stringify({routines: [], history: [], settings: {onboarded: true, game: true, lang, unit: 'lb', seenVer: v, newsDay: '2026-12-08', obAsk: true, hlthOk: 1, tour: {main: 1, wo: 1, guild: 1}}})), [APP_VERSION, lang]);
      await p.goto(BASE); await p.waitForFunction(() => typeof ArenaUI === 'object' && typeof Gear === 'object' && typeof Village === 'object'); await p.waitForTimeout(900);
      const shot = async n => { if (process.env.SHOT) { await p.waitForTimeout(500); await p.screenshot({path: `${process.env.SHOT}/bu-${w}-${lang}-${n}.png`}); } };
      /* Coffre presque plein, une arme portée */
      await p.evaluate(() => { obClose(); closeAll(); const I = S.inv; S.village = {...(S.village || {}), house: 1}; I.weapons.lame = {t: 'daggers', s: 0, r: 2, il: 46, lv: 1}; I.equipped.weapon = 'lame';
        I.armors = {}; for (let k = 0; k < 1; k++) I.armors['a' + k] = {...RuneliftV2.rollItem(Math.random, {slot: 'armor', il: 20, weights: [1, 0, 0, 0, 0]}), lv: 0}; S.pots = {...(S.pots || {}), luck: 2, garde: 4}; S.rogue = S.rogue || {}; S.rogue.keys = 3; save(); setRoot('village'); render(); });
      assert.ok(await p.evaluate(() => Object.values(S.inv.armors).every(x => RuneliftV2.slotOf(x) === 'armor')), 'armures de test');
      /* Une run gagnée : le 10e combat est fini par le Poison */
      await p.evaluate(() => (RogueUI._state(), ArenaUI.open())); if (await p.locator('#arena .ar-popin [data-ar="unpop"]').count()) await p.locator('#arena .ar-popin [data-ar="unpop"]').click(); await p.locator('#arena [data-ar="start"]').click(); await p.waitForFunction(() => ArenaUI._state().run); if (await p.locator('#arena .ar-popin [data-ar="unpop"]').count()) await p.locator('#arena .ar-popin [data-ar="unpop"]').click();
      await p.evaluate(async () => { const A = ArenaEngine, wait = ms => new Promise(r => setTimeout(r, ms)); let run = ArenaUI._state().run; for (let k = 0; k < A.STAGES - 1; k++) { const c = A.startFight(run); c.over = 'win'; run = A.finish(run, c); run = run.pending.type === 'rune' ? A.takeRune(run, 0) : A.forge(run, -1); }
        for (let n = 0; n < 12 && ArenaUI._state().screen !== 'end'; n++) { const st = ArenaUI._state(), c = n ? st.c : A.startFight(run); if (c && !c.over) { c.allies.forEach(a => { a.hp = a.maxHp; }); c.foes.forEach(f => { f.hp = Math.min(f.hp, 1); f.guard = 0; f.psn = 50; f.intent = {dmg: 0, hits: 1, target: 'hero', guard: 0}; }); ArenaUI._set(st.run && n ? st.run : run, c); } const d = document.querySelector('#arena [data-ar="done"], #arena [data-ar="end"]'); if (d) d.click(); await wait(1500); } });
      await p.waitForSelector('#arena .ar-end .ar-paid'); assert.equal(await p.evaluate(() => ArenaUI._state().run.over), 'win');
      const top = await p.evaluate(() => { const e = document.querySelector('#arena .ar-end'); e.scrollTop = 0; const r = e.getBoundingClientRect(), k = e.querySelector('.ar-endpic').getBoundingClientRect(); return {k: k.top, r: r.top, long: e.scrollHeight > e.clientHeight, w: e.scrollWidth <= e.clientWidth}; });
      assert.ok(top.k >= top.r + 8, 'blason entier : ' + JSON.stringify(top)); assert.ok(top.w); await shot('fin');
      const last = await p.evaluate(() => { const e = document.querySelector('#arena .ar-end'); e.scrollTop = 9999; return e.lastElementChild.getBoundingClientRect().bottom <= e.getBoundingClientRect().bottom - 8; }); assert.equal(last, true, 'bas lisible'); await shot('fin2');
      const loot = await p.evaluate(() => ArenaUI._state().run.paid.loot.map(x => Gear.fxLines(x.it)[0])); for (const l of loot) assert.ok((await p.locator('#arena .ar-paid').innerText()).includes(l), l);
      await p.evaluate(() => { ArenaUI.close(); closeAll(); });
      /* Coffre plein : le butin en attente dit ce qu'il fait ; toucher un objet ne le vend pas */
      await p.evaluate(() => { const I = S.inv; for (let k = 0; k < 20 && Gear.space().free > 0; k++) I.armors['b' + k] = {...I.armors.a0}; save(); Gear.give({t: 'daggers', s: 0, r: 3, il: 40, lv: 0}, ['', '']); });
      await p.waitForSelector('#cfofr', {timeout: 15000});
      const txt = await p.locator('#cfofr .cfnew').first().innerText(); assert.match(txt, lang === 'fr' ? /Dégâts d’arme \+[\s\S]*Tu portes[\s\S]*Dégâts d’arme \+/ : /Weapon damage \+[\s\S]*You wear[\s\S]*Weapon damage \+/); await shot('plein');
      const n0 = await p.evaluate(() => [RuneliftV2.itemsOf(S).length, S.gold || 0]);
      await p.locator('#cfofr [data-act="gr-ofpick"][data-k^="g:"]').first().click(); assert.match(await p.locator('#cfofs').innerText(), lang === 'fr' ? /PV max \+/ : /Max HP \+/); assert.deepEqual(await p.evaluate(() => [RuneliftV2.itemsOf(S).length, S.gold || 0]), n0, 'rien de vendu'); await shot('choisi');
      await p.locator('#cfofr [data-act="gr-ofpick"][data-k="p:luck"]').click(); assert.match(await p.locator('#cfofs').innerText(), lang === 'fr' ? /\+1 au dé/ : /\+1 to the dice/); assert.equal(await p.locator('#cfofr .cfi.on').count(), 1);
      assert.equal(await p.evaluate(() => { const e = document.querySelector('#cfofr'); return e.scrollWidth <= e.clientWidth; }), true);
      const s = p.locator('#cfofr [data-act="gr-ofsell"]'); assert.equal(await s.count(), 1); await s.click(); await p.waitForFunction(() => !document.querySelector('#cfofr'));
      assert.deepEqual(await p.evaluate(() => [RuneliftV2.itemsOf(S).length, (S.gold || 0) > 0, S.pots.luck || 0]), [n0[0] + 1, true, 0], 'vendu, et le butin est rangé');
      assert.deepEqual(err, []); await ctx.close();
    }
    console.log('butin-browser OK');
  } finally { await b.close(); }
})().catch(e => { console.error(e); process.exit(1); });
