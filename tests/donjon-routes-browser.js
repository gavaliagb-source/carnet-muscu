/* 12.194.0 : Donjon plus riche. Portes avant les combats 2, 4, 7 et 9 (Combat, Élite, Feu de camp), Runes rares et légendaires,
   « Combo avec : … » sous les Runes, faces spéciales avec leur pastille, calcul des gros coups affiché.
   Usage : node tests/donjon-routes-browser.js http://localhost:8770/ [dossier de captures] */
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {APP_VERSION} = require('../runelift-config');
const BASE = process.argv[2] || 'http://localhost:8770/', SHOTS = process.argv[3] || '';

(async () => {
  const b = await chromium.launch();
  try {
    const page = await b.newPage({viewport: {width: 390, height: 844}, locale: 'fr-CA', serviceWorkers: 'block'}); page.setDefaultTimeout(8000);
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.route(/^https:\/\//, r => r.abort());
    await page.addInitScript(v => { if (!localStorage.getItem('carnet-muscu-v1')) localStorage.setItem('carnet-muscu-v1', JSON.stringify({settings: {onboarded: true, game: true, lang: 'fr', seenVer: v, obAsk: true, tour: {main: 1, wo: 1, guild: 1}, name: 'T'}, arena: {runs: 3, wins: 0, best: 4, tier: 0, done: {}, tot: {kills: 30, psnKills: 0}, daily: {}, log: []}})); }, APP_VERSION);
    await page.goto(BASE); await page.waitForFunction(() => typeof ArenaUI === 'object' && typeof ArenaEngine === 'object' && typeof render === 'function');
    const shot = async n => { if (SHOTS) await page.screenshot({path: `${SHOTS}/${n}.png`}); };
    const scr = () => page.evaluate(() => ArenaUI._state().screen);
    /* 12.197.0 : « toucher puis confirmer » : la zone touchée de l'image s'allume et montre son détail, le bouton du bas confirme */
    const see = k => page.locator(`#arena .ar-scene .ar-dz[data-k="${k}"]`).click();
    const ok = () => page.locator('#arena .ar-btns .ar-btn.primary').click();
    const det = () => page.locator('#arena .ar-det').innerText();
    await page.evaluate(() => { try { obClose(); } catch (e) {} closeAll(); S.settings.lab = true; (RogueUI._state(), ArenaUI.open()); const p = document.querySelector('#arena .ar-popin [data-ar="unpop"]'); if (p) p.click(); });
    /* 1. après le combat 1 et sa Rune : trois portes */
    await page.evaluate(() => { const A = ArenaEngine; let run = A.newRun({stats: A.playerStats({level: 20, familiar: 'damage'}), seed: 11, unlocked: A.BASE_RUNES}); run.free = 1;
      const c = A.startFight(run); c.over = 'win'; run = A.finish(run, c); ArenaUI._set(run); });
    assert.equal(await scr(), 'rune');
    assert.ok(await page.evaluate(() => ArenaUI._state().run.pending.offer.some(id => ArenaEngine.RUNES[id].t !== 'c')), 'au moins une Combo dans le choix');
    assert.equal(await page.locator('#arena .ar-rcard').count(), 1, 'plus de cartes en double sous l’image : un seul détail');
    const offer = await page.evaluate(() => ArenaUI._state().run.pending.offer.map(id => ArenaEngine.RUNES[id].name[0]));
    assert.match(await det(), new RegExp(offer[0]), 'la première Rune est montrée d’office');
    await see(1); assert.match(await det(), new RegExp(offer[1]), 'toucher une Rune montre son effet');
    assert.equal(await page.evaluate(() => ArenaUI._state().screen), 'rune', 'toucher ne prend pas la Rune');
    await ok();
    assert.equal(await page.evaluate(() => ArenaUI._state().run.runes.length), 1);
    assert.equal(await scr(), 'door');
    assert.deepEqual(await page.locator('#arena .ar-scene .ar-dz b').allInnerTexts(), ['Combat', 'Élite', 'Feu de camp'], '12.195.0 : image des trois portes');
    assert.ok(await page.locator('#arena .ar-scene img').evaluate(n => n.complete && n.naturalWidth > 0), 'image chargée');
    await shot('door');
    /* 2. Élite (porte du milieu de l'image) : un ennemi normal devient une Élite */
    await see(1); assert.match(await det(), /Élite[\s\S]*Rune rare/); assert.equal(await scr(), 'door');
    assert.match(await page.locator('#arena .ar-btns .ar-btn.primary').innerText(), /Affronter l’Élite/); await ok();
    assert.equal(await scr(), 'combat');
    assert.equal(await page.locator('#arena .ar-loop.elite').count(), 1, 'Route Élite affichée');
    assert.equal(await page.locator('#arena .ar-psn.pow').count(), 0, 'la force de l’Élite ne met plus « ↑10 % » sur chaque ennemi');
    assert.deepEqual(await page.evaluate(() => [ArenaUI._state().run.route, ArenaUI._state().c.foes.map(f => f.tier).join()]), ['elite', 'elite,mob,mob']);
    /* 3. Victoire sur l'Élite : Rune rare ; après un Boss : une Légendaire avec sa pastille */
    await page.evaluate(() => { const A = ArenaEngine, s = ArenaUI._state(), c = s.c; c.over = 'win'; ArenaUI._set(A.finish(s.run, c)); });
    assert.match(await page.locator('#arena .ar-body h2').innerText(), /Rune rare/);
    await page.evaluate(() => { const A = ArenaEngine; let run = A.newRun({stats: A.playerStats({level: 20, familiar: 'damage'}), seed: 12}); run.free = 1; run.stage = 4; run.dice[0].faces[0] = {k: 'psn', v: 2};
      const c = A.startFight(run); c.over = 'win'; ArenaUI._set(A.finish(run, c)); });
    const lk = await page.evaluate(() => ArenaUI._state().run.pending.offer.findIndex(id => ArenaEngine.RUNES[id].t === 'l'));
    assert.ok(lk >= 0, 'une Légendaire après le Boss'); await see(lk);
    assert.equal(await page.locator('#arena .ar-det.leg .ar-rtag.leg').count(), 1); assert.match(await det(), /légendaire/i);
    assert.ok(await page.locator('#arena .ar-det.leg img').evaluate(n => n.complete && n.naturalWidth > 0), '12.196.0 : image de la Légendaire');
    /* Autel des Runes : une Rune par socle, chaque image chargée, la Légendaire en or */
    assert.equal(await page.locator('#arena .ar-scene .ar-dz.alt').count(), 3); assert.equal(await page.locator('#arena .ar-scene .ar-dz.alt.leg').count(), 1);
    assert.ok((await page.locator('#arena .ar-scene .ar-arune img').evaluateAll(g => g.map(n => n.complete && n.naturalWidth > 0))).every(Boolean), 'Runes posées sur les socles');
    await shot('legendary');
    /* 4. Feu de camp : repos, puis affûter une face */
    await page.evaluate(() => { const A = ArenaEngine; let run = A.newRun({stats: A.playerStats({level: 20}), seed: 13}); run.free = 1; run.stage = 3; run.allies[0].hp = 40; run.pending = {type: 'door', offer: ['fight', 'elite', 'camp']}; ArenaUI._set(run); });
    await see(2); await ok();
    assert.equal(await scr(), 'camp'); await shot('camp');
    assert.ok(await page.locator('#arena .ar-scene img').evaluate(n => n.complete && n.naturalWidth > 0), 'image du Feu de camp');
    assert.match(await det(), /Repos[\s\S]*40 → \d+/); await ok();
    assert.deepEqual(await page.evaluate(() => { const r = ArenaUI._state().run; return [r.stage, r.allies[0].hp - Math.round(r.allies[0].maxHp * .4), ArenaUI._state().screen]; }), [4, 40, 'combat'], 'repos : +40 % de vie, le combat suivant commence');
    await page.evaluate(() => { const A = ArenaEngine; let run = A.newRun({stats: A.playerStats({level: 20}), seed: 13}); run.free = 1; run.stage = 3; run.pending = {type: 'door', offer: ['fight', 'elite', 'camp']}; ArenaUI._set(run); });
    await see(2); await ok(); await see(1); assert.match(await det(), /Affûter/); await page.locator('#arena .ar-btns [data-ar="sharpen"]').click();
    assert.equal(await page.locator('#arena [data-ar="sharp"]:disabled').count() > 0, true, 'les faces vides ne s’affûtent pas');
    const v0 = await page.evaluate(() => ArenaUI._state().run.dice[0].faces[0].v);
    await page.locator('#arena [data-ar="sharp"][data-k="0"][data-s="0"]').click();
    assert.equal(await page.evaluate(() => ArenaUI._state().run.dice[0].faces[0].v), v0 + 1);
    assert.equal(await page.evaluate(() => ArenaUI._state().run.path[3]), 'c');
    /* 5. faces spéciales offertes avec leur pastille et leur effet expliqué */
    await page.evaluate(() => { const A = ArenaEngine; let run = A.newRun({stats: A.playerStats({level: 20}), seed: 14}); run.free = 1; run.stage = 1; const c = A.startFight(run); c.over = 'win'; ArenaUI._set(A.finish(run, c)); });
    assert.equal(await scr(), 'forge');
    assert.equal(await page.locator('#arena .ar-pick .ar-fbadge').count(), 1, 'une face spéciale sur trois');
    const spk = await page.evaluate(() => ArenaUI._state().run.pending.offer.findIndex(f => ArenaEngine.KINDS[f.k].base));
    await page.locator(`#arena .ar-pick[data-k="${spk}"]`).click(); assert.equal(await page.locator('#arena .ar-fdet.sp').count(), 1, 'l’effet de la face spéciale est expliqué');
    await shot('forge');
    /* 12.197.0 : la première face est choisie d'office, ses dés sont déjà là : toucher une face de dé la remplace */
    await page.evaluate(() => { const A = ArenaEngine; let run = A.newRun({stats: A.playerStats({level: 20}), seed: 14}); run.free = 1; run.stage = 1; const c = A.startFight(run); c.over = 'win'; ArenaUI._set(A.finish(run, c)); });
    const f0 = await page.evaluate(() => ArenaUI._state().run.pending.offer[0]);
    await page.locator('#arena [data-ar="put"][data-k="0"][data-s="5"]').click();
    assert.deepEqual(await page.evaluate(() => { const f = ArenaUI._state().run.dice[0].faces[5]; return [f.k, f.v]; }), [f0.k, f0.v]);
    /* 12.197.0 : sur un écran court, l'image garde sa forme (elle était écrasée quand le reste débordait) */
    await page.setViewportSize({width: 360, height: 600});
    await page.evaluate(() => { const A = ArenaEngine; let run = A.newRun({stats: A.playerStats({level: 20, familiar: 'damage'}), seed: 12}); run.free = 1; run.stage = 4; const c = A.startFight(run); c.over = 'win'; ArenaUI._set(A.finish(run, c)); });
    const r = await page.locator('#arena .ar-scene').evaluate(n => { const b = n.getBoundingClientRect(); return b.width / b.height; });
    assert.ok(Math.abs(r - 1.5) < .03, 'Autel en 3/2 : ' + r.toFixed(2));
    await page.setViewportSize({width: 390, height: 844});
    /* 6. calcul d'un gros coup (Premier sang + Bourreau) affiché au-dessus des ennemis */
    await page.evaluate(() => { const A = ArenaEngine; let run = A.newRun({stats: A.playerStats({level: 20}), seed: 15}); run.free = 1; run.runes = ['premier', 'bourreau']; const c = A.startFight(run);
      c.dice.forEach(d => { d.faces = d.faces.map(() => ({k: 'atk', v: 2})); }); c.foes.forEach(f => { f.hp = Math.round(f.maxHp / 3); f.guard = 0; }); ArenaUI._set(run, c); });
    await page.locator('#arena [data-ar="done"]').click(); await page.waitForFunction(() => !document.querySelector('#arena.busy'));
    if (await page.evaluate(() => ArenaUI._state().sel) < 0) await page.locator('#arena .ar-die').first().click(); await page.waitForTimeout(80);
    const target = page.locator('#arena .ar-foe.can').first(); if (await target.count()) await target.click();
    await page.waitForSelector('#arena .ar-float.combo', {timeout: 3000});
    assert.match(await page.locator('#arena .ar-float.combo').first().innerText(), /× 2 Premier sang × 1,5 Bourreau = \d+/);
    await shot('calc');
    /* 12.196.0 : défaite = fond de l'épée plantée */
    await page.evaluate(() => { const A = ArenaEngine; const run = A.newRun({stats: A.playerStats({level: 20}), seed: 16}); run.free = 1; run.over = 'lose'; ArenaUI._set(run); });
    assert.match(await page.evaluate(() => document.getElementById('arena').dataset.bg), /bg_lose/); await shot('lose');
    assert.deepEqual(errors, []);
    console.log('Donjon, portes et Runes légendaires : OK');
  } finally { await b.close(); }
})().catch(e => { console.error(e); process.exit(1); });
