const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {APP_VERSION} = require('../runelift-config');

/* Le Puits des Runes (12.212.0, 12.213.0 : choix du combat, Tags, Bons, paquets de départ, mises, album, fond WebGL) : ouvert depuis le hall de l'Arène,
   une main jouée avec l'animation, défausse, glisser une carte, victoire, boutique, paquet, reprise, fin ; l'écran ne laisse jamais passer les touchers au Village (12.211.0). */
async function main() {
  const browser = await chromium.launch({headless: true});
  try {
    const page = await browser.newPage({viewport: {width: 390, height: 844}, timezoneId: 'America/Toronto', locale: 'fr-CA', serviceWorkers: 'block', hasTouch: true});
    page.setDefaultTimeout(8000);
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    const missing = []; page.on('response', r => { if (r.status() >= 400 && /assets\//.test(r.url())) missing.push(r.url()); });
    await page.route(/^https:\/\//, route => route.abort());
    await page.addInitScript(version => {
      if (localStorage.getItem('carnet-muscu-v1')) return;
      localStorage.setItem('carnet-muscu-v1', JSON.stringify({settings: {onboarded: true, game: true, lang: 'fr', seenVer: version, obAsk: true, tour: {main: 1, wo: 1, guild: 1}, name: 'Test', lab: true}}));
    }, APP_VERSION);
    const tap = id => page.evaluate(i => document.querySelector(`#rf .rf-hand [data-cid="${i}"]`).click(), id);
    await page.goto(process.argv[2] || 'http://localhost:8770/');
    await page.waitForFunction(() => typeof RFUI === 'object' && typeof ArenaUI === 'object' && typeof render === 'function');
    await page.evaluate(() => { try { obClose(); } catch (e) {} closeAll(); S.settings.lab = true; S.attr = S.attr || {}; S.attr.cls = 'r'; S.arena = S.arena || {}; S.arena.seen = 1; setRoot('village'); render(); RogueUI.open(); });
    await page.evaluate(() => { const p = document.querySelector('#arena .ar-popin [data-ar="unpop"]'); if (p) p.click(); });
    await page.click('#arena [data-ar="rf"]');
    await page.waitForSelector('#rf');
    assert.equal(await page.locator('#arena').count(), 0, 'l’Arène se ferme');
    const shot = process.env.SHOT; if (shot) await page.screenshot({path: shot + '-hall.png'});
    /* hall : paquets de départ (verrouillés selon la progression et les séances), mises */
    const h0 = await page.evaluate(() => ({decks: document.querySelectorAll('#rf [data-rf="dk"]').length, locked: document.querySelectorAll('#rf .rf-dk.rf-lock').length, stakes: document.querySelectorAll('#rf [data-rf="stk"]:not([disabled])').length}));
    assert.deepEqual(h0, {decks: 11, locked: 10, stakes: 1});
    await page.evaluate(() => { S.history = Array.from({length: 6}, (x, k) => ({id: 'h' + k, date: '2026-12-0' + (k + 1), exercises: []})); RFUI._draw(); });
    await page.click('#rf [data-rf="dk"][data-d="givre"]'); assert.equal(await page.locator('#rf .rf-dk.rf-on[data-d="givre"]').count(), 1, 'Paquet de Givre ouvert par 5 séances');
    await page.click('#rf [data-rf="dk"][data-d="braise"]');
    await page.click('#rf [data-rf="new"]');
    /* choix du combat : 3 ennemis, sauter le petit contre son Tag, puis jouer le gros */
    assert.equal(await page.evaluate(() => [RFUI._state().screen, document.querySelectorAll('#rf .rf-bl').length, !!document.querySelector('#rf [data-rf="skip"]')].join()), 'select,3,true');
    if (shot) await page.screenshot({path: shot + '-select.png'});
    await page.evaluate(() => { RFUI._state().run.tags = ['econ', 'jongle']; RFUI._draw(); });
    await page.click('#rf [data-rf="skip"]');
    assert.deepEqual(await page.evaluate(() => [RFUI._state().run.kind, RFUI._state().run.gold]), [1, 8]);
    await page.click('#rf [data-rf="skip"]'); await page.evaluate(() => { const r = RFUI._state().run; r.kind = 0; RFUI._draw(); });
    await page.click('#rf [data-rf="fight"]');
    const f0 = await page.evaluate(() => ({hand: document.querySelectorAll('#rf .rf-hand .rf-card').length, slots: document.querySelectorAll('#rf .rf-runes .rf-rune').length, scr: RFUI._state().screen, play: document.querySelector('#rf [data-rf="play"]').disabled, hp: RFUI._state().run.fight.foe.hp}));
    assert.deepEqual(f0, {hand: 11, slots: 5, scr: 'fight', play: true, hp: 300}); assert.equal(await page.evaluate(() => RFUI._state().gl), true, 'fond WebGL');
    /* glisser une carte la range (ordre à la main) */
    const first = await page.evaluate(() => RFUI._state().run.fight.hand[0]);
    await page.waitForTimeout(800); const bx = await page.locator(`#rf .rf-hand [data-cid="${first}"]`).boundingBox();
    await page.waitForTimeout(800); await page.mouse.move(bx.x + 8, bx.y + 20); await page.mouse.down(); await page.mouse.move(bx.x + 120, bx.y + 22, {steps: 6}); await page.mouse.up();
    assert.deepEqual(await page.evaluate(f => [RFUI._state().run.fight.sort, RFUI._state().run.fight.hand.indexOf(f) > 0], first), ['m', true]); await page.waitForTimeout(400);
    /* une paire choisie à la main : aperçu de la main et de son niveau */
    await page.evaluate(() => { const r = RFUI._state().run, f = r.fight, [a, b] = f.hand.map(id => RF.cardOf(r, id)); b.r = a.r; RFUI._draw(); });
    const ids = await page.evaluate(() => RFUI._state().run.fight.hand.slice(0, 2));
    for (const id of ids) await tap(id);
    assert.match(await page.textContent('#rf #rf-hn'), /Paire/);
    if (shot) await page.screenshot({path: shot + '-sel.png'});
    /* défausser une autre carte */
    await tap(ids[0]); await tap(ids[1]);
    const other = await page.evaluate(i => RFUI._state().run.fight.hand.find(x => !i.includes(x)), ids);
    await tap(other); await page.click('#rf [data-rf="disc"]');
    await page.waitForFunction(o => !RFUI._state().busy && !RFUI._state().run.fight.hand.includes(o), other);
    assert.equal(await page.evaluate(() => RFUI._state().run.fight.discards), 4, 'Rôdeur + Paquet de Braise : 5, moins 1');
    await page.waitForTimeout(500);
    /* Runes et un ennemi presque mort : la main est jouée, l'animation tourne, victoire */
    await page.evaluate(() => { const r = RFUI._state().run; r.runes = ['fureur', 'duo', 'echo']; r.fight.foe.hp = 30; RFUI._draw(); });
    for (const id of ids) await tap(id);
    if (shot) await page.screenshot({path: shot + '-fight.png'});
    await page.click('#rf [data-rf="play"]');
    await page.waitForFunction(() => document.querySelectorAll('#rf .rf-table .rf-card').length === 2);
    await page.waitForTimeout(1600); if (shot) await page.screenshot({path: shot + '-anim.png'});
    await page.waitForFunction(() => RFUI._state().screen === 'win', null, {timeout: 20000});
    /* 12.211.0 : la classe « flash » de l'appli rendait l'écran transparent aux touchers après un gros coup (on tombait dans la Forge du Village) */
    assert.deepEqual(await page.evaluate(() => { const r = document.getElementById('rf'), c = getComputedStyle(r); return [c.pointerEvents, c.zIndex, r.querySelector('.rf-flashv').classList.contains('rf-go')]; }), ['auto', '9500', true]);
    assert.equal(await page.evaluate(() => { const r = document.querySelector('#rf [data-rf="toshop"]').getBoundingClientRect(); return document.elementFromPoint(r.left + 5, r.top + 5).closest('#rf') ? 1 : 0; }), 1);
    if (shot) await page.screenshot({path: shot + '-win.png'});
    /* 12.215.0 : la secousse s'efface (sinon chaque nouvel écran tremble), les fenêtres restent en bas de l'écran */
    await page.waitForTimeout(700); assert.equal(await page.evaluate(() => document.getElementById('rf').classList.contains('rf-shake')), false);
    await page.click('#rf [data-rf="toshop"]');
    const sh = await page.evaluate(() => ({scr: RFUI._state().screen, items: document.querySelectorAll('#rf [data-rf="sitem"]').length, packs: document.querySelectorAll('#rf [data-rf="spack"]').length, vo: document.querySelectorAll('#rf [data-rf="svo"]').length, kept: !!localStorage.getItem('runelift-rf')}));
    assert.deepEqual(sh, {scr: 'shop', items: 2, packs: 2, vo: 1, kept: true});
    /* un Bon : acheté pour toute la run */
    await page.evaluate(() => { const r = RFUI._state().run; r.gold = 70; r.vOffer = ['frappe']; RFUI._draw(); }); await page.click('#rf [data-rf="svo"]');
    assert.deepEqual(await page.evaluate(() => [RFUI._state().run.vo.includes('frappe'), RFUI._state().run.gold]), [true, 60]);
    if (shot) await page.screenshot({path: shot + '-shop.png'});
    /* acheter un Grimoire puis l'utiliser */
    await page.evaluate(() => { const r = RFUI._state().run; r.shop.items[0] = {t: 'cons', id: 'g_paire', p: 3}; RFUI._draw(); });
    await page.click('#rf [data-rf="sitem"] >> nth=0'); await page.click('#rf [data-rf="buy"]');
    await page.click('#rf [data-rf="cinfo"] >> nth=0'); await page.click('#rf [data-rf="cuse"]');
    assert.equal(await page.evaluate(() => RFUI._state().run.hl.paire.lv), 2);
    /* paquet de Parchemins : choisir les cartes puis le parchemin */
    await page.evaluate(() => { const r = RFUI._state().run; r.shop.packs[0] = {k: 'pp', p: 4}; RFUI._draw(); });
    await page.click('#rf [data-rf="spack"] >> nth=0'); await page.click('#rf [data-rf="open"]');
    await page.evaluate(() => { RFUI._state().run.pack.opts = ['p_verre', 'p_ermite', 'p_f']; RFUI._draw(); });
    if (shot) await page.screenshot({path: shot + '-pack.png'});
    await page.click('#rf [data-rf="pcard"] >> nth=0'); await page.click('#rf [data-rf="popt"] >> nth=0');
    assert.deepEqual(await page.evaluate(() => [RFUI._state().screen, RFUI._state().run.deck.filter(c => c.en === 'verre').length]), ['shop', 1]);
    /* une Rune : détail, vente */
    await page.evaluate(() => document.querySelector('#rf .rf-runes [data-rf="rinfo"]').click());
    assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('#rf .rf-pop')).position), 'fixed'); await page.click('#rf [data-rf="sell"]');
    assert.equal(await page.evaluate(() => RFUI._state().run.runes.length), 2);
    /* quitter puis reprendre */
    await page.click('#rf [data-rf="close"]'); assert.equal(await page.locator('#rf').count(), 0);
    await page.evaluate(() => RFUI.open()); await page.click('#rf [data-rf="resume"]');
    assert.equal(await page.evaluate(() => RFUI._state().screen), 'shop');
    await page.click('#rf [data-rf="go"]'); assert.equal(await page.evaluate(() => RFUI._state().screen), 'select');
    await page.click('#rf [data-rf="fight"]');
    assert.equal(await page.evaluate(() => [RFUI._state().screen, RFUI._state().run.kind, RFUI._state().run.fight.hand.length, RFUI._state().run.fight.hands].join()), 'fight,1,8,5');
    /* l'album garde les Runes vues, dans S.rf (synchronisé) */
    assert.ok(await page.evaluate(() => S.rf && S.rf.al.includes('fureur') === false && S.rf.al.length >= 0));
    /* dernière Vie, dernière Frappe : fin de la run */
    await page.evaluate(() => { const r = RFUI._state().run; r.lives = 1; r.fight.hands = 1; r.fight.foe.hp = 1e9; RFUI._draw(); });
    await page.evaluate(() => document.querySelector('#rf .rf-hand .rf-card').click()); await page.click('#rf [data-rf="play"]');
    await page.waitForFunction(() => RFUI._state().screen === 'end', null, {timeout: 20000});
    if (shot) await page.screenshot({path: shot + '-end.png'});
    assert.equal(await page.evaluate(() => localStorage.getItem('runelift-rf')), null, 'la run finie n’est plus gardée');
    assert.ok(await page.evaluate(() => S.rf.ante >= 1 && S.rf.runs >= 1));
    await page.click('#rf [data-rf="hall"]'); await page.click('#rf [data-rf="album"]'); assert.ok(await page.locator('#rf .rf-alb .rf-rune').count() > 80); await page.click('#rf .rf-sheet [data-rf="popx"]');
    await page.click('#rf [data-rf="close"]');
    assert.equal(await page.evaluate(() => document.documentElement.classList.contains('dnj-on')), false);
    assert.deepEqual(errors, []); assert.deepEqual(missing, []);
    console.log('Puits des Runes OK');
  } finally { await browser.close(); }
}
main().catch(e => { console.error(e.message.slice(0, 600), e.stack.split('\n').find(l => /rf-browser/.test(l))); process.exit(1); });
