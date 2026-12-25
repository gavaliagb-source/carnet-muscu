const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {APP_VERSION} = require('../runelift-config');
/* 12.190.0 : Pierre d'âme (d'une classe à une autre, points placés compris), Miroir direct, un seul bouton pour le grimoire, nom du familier.
   Usage : node tests/maison-browser.js http://localhost:8770/ */
const BASE = process.argv[2] || 'http://localhost:8770/';
(async () => {
  const b = await chromium.launch();
  try {
    for (const [w, h, lang] of [[360, 760, 'fr'], [740, 820, 'en']]) {
      const ctx = await b.newContext({viewport: {width: w, height: h}, hasTouch: true, isMobile: true, locale: 'fr-CA', reducedMotion: 'reduce', serviceWorkers: 'block'}), p = await ctx.newPage(), err = []; p.setDefaultTimeout(8000); p.on('pageerror', e => err.push(e.message));
      await p.route(/^https:\/\//, r => r.abort());
      await p.addInitScript(([v, lang]) => { if (!localStorage.getItem('carnet-muscu-v1')) localStorage.setItem('carnet-muscu-v1', JSON.stringify({routines: [], history: [], settings: {onboarded: true, game: true, lang, unit: 'lb', seenVer: v, newsDay: '2026-12-08', obAsk: true, hlthOk: 1, tour: {main: 1, wo: 1, guild: 1}}})); }, [APP_VERSION, lang]);
      await p.goto(BASE); await p.waitForFunction(() => typeof txDo === 'function' && typeof Village === 'object'); await p.waitForTimeout(900);
      const shot = async n => { if (process.env.SHOT) { await p.waitForTimeout(700); await p.screenshot({path: `${process.env.SHOT}/ma-${w}-${n}.png`}); } };
      /* classe jouée g : niveau bas ; classe m : niveau 40, 35 points placés et 4 libres ; 1 Pierre */
      await p.evaluate(() => { obClose(); closeAll(); const A = attrSt(); pclSwitch('m'); A.cx = {m: 39 * 39 * 60, g: 4 * 4 * 60}; A.p = {f: 5, e: 10, d: 12, s: 8}; pclSwitch('g'); A.p = {f: 2}; S.mats.soulStone = 1; S.village = {...(S.village || {}), house: 1, refuge: 1, sanctuary: 1}; save(); });
      assert.deepEqual(await p.evaluate(() => [clsCur(), pclLvl('m'), pclPts('m'), pclPts('g'), attrSpent(), txCan()]), ['g', 40, 39, 4, 2, true]);
      /* Maison : un seul poste pour le livre ; Miroir = classe et apparence */
      await p.evaluate(() => Village.open('house')); await p.waitForSelector('[data-act="in-st"][data-k="journal"]'); await shot('maison');
      assert.equal(await p.locator('[data-k="skills"]').count(), 0); assert.equal(await p.locator('[data-act="in-st"][data-k="journal"]:visible').count() > 0, true);
      await p.locator('[data-act="in-st"][data-k="mirror"]').first().click(); await p.waitForSelector('.mirmodal .mirst'); await shot('miroir');
      const x = await p.locator('.mzx').boundingBox(); assert.ok(x.width >= 43 && x.x >= 0 && x.x + x.width <= w && x.y >= 0, JSON.stringify(x));
      await p.locator('.mirmodal [data-act="at-look"][data-v="f"]').click(); await p.waitForSelector('.mirmodal'); assert.equal(await p.evaluate(() => pclLook()), 'f');
      await p.locator('[data-act="at-classes"]').click(); await p.locator('[data-act="pcl-info"][data-k="m"]').click(); await p.locator('[data-act="at-cls"][data-k="m"]').click(); await p.waitForSelector('.mirmodal'); assert.equal(await p.evaluate(() => clsCur()), 'm', 'classe changée au Miroir');
      await p.evaluate(() => { pclSwitch('g'); }); await p.locator('[data-act="mir-stat"]').click(); assert.equal(await p.evaluate(() => cur().v + modals.length), 'ghero0');
      /* Pierre depuis la classe g : prend à m, même les points placés */
      await p.evaluate(() => Grimoire.open('attr')); await p.locator('[data-act="at-tx"]').click(); await p.waitForSelector('#attx');
      assert.deepEqual(await p.evaluate(() => [$('#attxf').value, $('#attxt').value]), ['m', 'g']);
      await p.locator('#attxr').fill('10'); await shot('pierre'); assert.match(await p.locator('#attxp').innerText(), lang === 'fr' ? /39 → 29[\s\S]*4 → 14[\s\S]*Agilité −\d/ : /39 → 29[\s\S]*4 → 14/);
      assert.equal(await p.evaluate(() => { const e = $('#attxb'); return e.scrollWidth <= e.clientWidth; }), true);
      await p.locator('#attxgo').click();
      const r = await p.evaluate(() => ({m: pclPts('m'), g: attrPts(), left: attrPts() - attrSpent(), p: S.attr.B.m.p, st: matN('soulStone'), again: txDo('m', 'g', 1), can: txCan()}));
      assert.deepEqual([r.m, r.g, r.left, r.st, r.again, r.can], [29, 14, 12, 0, false, false]); assert.equal(Object.values(r.p).reduce((a, v) => a + v, 0), 29, 'placés = points restants'); assert.deepEqual(r.p, {f: 5, e: 8, d: 8, s: 8});
      /* règles : jamais plus que les points de la classe, jamais vers elle-même, la classe jouée aussi peut donner */
      assert.deepEqual(await p.evaluate(() => { S.mats.soulStone = 2; const a = [txDo('m', 'm', 1), txDo('m', 'g', 30), txDo('m', 'zz', 1), txDo('m', 'g', 0), matN('soulStone')]; a.push(txDo('g', 'm', 14), attrPts(), attrSpent(), pclPts('m'), matN('soulStone')); return a; }), [false, false, false, false, 2, true, 0, 0, 43, 1]);
      /* Refuge : changer le nom du familier à l'Autel, autant de fois qu'on veut, vide = nom d'origine */
      const base = await p.evaluate(() => { const c = compSt(); c.own.panda = {h: 0, n: 'Bob'}; c.act = 'panda'; save(); closeAll(); Village.open('refuge'); const k = compOf(); return k.base; });
      await p.locator('[data-act="in-st"][data-k="ritual"]').first().click(); await shot('autel'); await p.locator('#vlst [data-act="enc-tab"][data-k="familiars"]').click(); await p.locator('#vlst [data-act="comp-info"]').click();
      for (const [v, want] of [['  Nouveau   Nom ', 'Nouveau Nom'], ['Encore', 'Encore'], ['', base]]) { await p.locator('#cpinfo [data-act="comp-ren"]').first().click(); await p.fill('#famnm', v); if (v === 'Encore') await shot('nom'); await p.locator('[data-act="comp-renok"]').click(); assert.equal(await p.evaluate(() => compOf().name), want); assert.match(await p.locator('#vlst').innerText(), new RegExp(want)); }
      /* Enclume : ce que l'amélioration change, avec les vrais chiffres */
      await p.evaluate(() => { closeAll(); S.village.forge = 2; S.mats.ore = 600; S.gold = 2000; S.inv.weapons.zz = {t: 'daggers', s: 0, r: 2, il: 46, lv: 1, en: [['hp', 1]]}; S.inv.equipped.weapon = 'zz'; save(); Village.open('forge'); });
      await p.locator('[data-act="in-st"][data-k="upgrade"]').first().click(); await shot('enclume'); const g = await p.locator('#vlst .vlgain').first().innerText();
      assert.match(g, lang === 'fr' ? /niveau \+2[\s\S]*Puissance de la carte 2 : elle monte au niveau \+5/ : /level \+2[\s\S]*Card power 2: it goes up at level \+5/);   /* 12.256.0 : l'objet est une carte du Puits */
      const same = await p.evaluate(() => { const it = S.inv.weapons.zz; return [Gear.fxLines(it)[0], Gear.fxUp({...it, lv: 4})[0], Gear.fxLines({...it, lv: 5})[0]].map(x => (x.match(/\d+/g) || []).join('>')); }); assert.deepEqual(same, ['2', '2>3', '3'], 'la puissance monte au niveau +5');
      await p.locator('#vlst [data-act="vl-iup"]').first().click(); assert.equal(await p.evaluate(() => S.inv.weapons.zz.lv), 2); assert.match(await p.locator('#vlst .vlgain').first().innerText(), /\+3/); await p.evaluate(() => { closeAll(); compInfo(); }); await p.locator('#cpinfo [data-act="comp-ren"]').click(); await p.fill('#famnm', 'Fiche'); await p.press('#famnm', 'Enter'); await p.waitForFunction(() => compOf().name === 'Fiche' && !!document.querySelector('#cpinfo'));
      await p.evaluate(() => { closeAll(); compSt().eggs = 1; compChoose(false); }); await shot('oeuf');
      /* Village : appui long = fiche d'amélioration (et le relâchement ne la ferme pas), toucher court = entrer, glisser = rien */
      await p.evaluate(() => { closeAll(); setRoot('village'); render(); }); await p.waitForSelector('.vlpin[data-id="forge"]'); await p.waitForTimeout(900);
      const bb = await p.locator('.vlpin[data-id="forge"]').boundingBox(), cx = bb.x + bb.width / 2, cy = bb.y + bb.height / 2, cdp = await ctx.newCDPSession(p), tch = (type, x = cx, y = cy) => cdp.send('Input.dispatchTouchEvent', {type, touchPoints: type === 'touchEnd' ? [] : [{x, y}]});
      await tch('touchStart'); await p.waitForTimeout(600); await tch('touchEnd'); await p.waitForTimeout(500); assert.deepEqual(await p.evaluate(() => [cur().v, modals.length]), ['village', 1], 'appui long'); assert.equal(await p.locator('.modal [data-act="vl-build"][data-id="forge"]').count(), 1); await shot('appui');
      await p.evaluate(() => closeAll()); await p.waitForTimeout(500); await tch('touchStart'); await p.waitForTimeout(80); await tch('touchMove', cx + 40, cy); await p.waitForTimeout(600); await tch('touchEnd'); await p.waitForTimeout(300); assert.equal(await p.evaluate(() => modals.length), 0, 'glisser');
      await p.evaluate(() => { closeAll(); setRoot('village'); render(); }); await p.waitForTimeout(700); await p.touchscreen.tap(cx, cy); await p.waitForFunction(() => cur().v === 'vint' && cur().k === 'forge');
      assert.deepEqual(err, []); await ctx.close();
    }
    console.log('maison-browser OK');
  } finally { await b.close(); }
})().catch(e => { console.error(e); process.exit(1); });
