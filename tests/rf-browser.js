const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {APP_VERSION} = require('../runelift-config');

/* Le Puits des Runes (12.212.0, jeu de cartes, mode test) : ouvert depuis le hall de l'Arène, une main jouée avec l'animation,
   défausse, victoire, boutique, paquet, reprise, fin ; l'écran ne laisse jamais passer les touchers au Village (12.211.0). */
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
    await page.goto(process.argv[2] || 'http://localhost:8770/');
    await page.waitForFunction(() => typeof RFUI === 'object' && typeof ArenaUI === 'object' && typeof render === 'function');
    await page.evaluate(() => { try { obClose(); } catch (e) {} closeAll(); S.settings.lab = true; S.attr = S.attr || {}; S.attr.cls = 'r'; S.arena = S.arena || {}; S.arena.seen = 1; setRoot('village'); render(); RogueUI.open(); });
    await page.evaluate(() => { const p = document.querySelector('#arena .ar-popin [data-ar="unpop"]'); if (p) p.click(); });
    await page.click('#arena [data-ar="rf"]');
    await page.waitForSelector('#rf');
    assert.equal(await page.locator('#arena').count(), 0, 'l’Arène se ferme');
    const shot = process.env.SHOT; if (shot) await page.screenshot({path: shot + '-hall.png'});
    await page.click('#rf [data-rf="new"]');
    const f0 = await page.evaluate(() => ({hand: document.querySelectorAll('#rf .rf-hand .rf-card').length, slots: document.querySelectorAll('#rf .rf-runes .rf-rune').length, scr: RFUI._state().screen, play: document.querySelector('#rf [data-rf="play"]').disabled, hp: RFUI._state().run.fight.foe.hp}));
    assert.deepEqual(f0, {hand: 8, slots: 5, scr: 'fight', play: true, hp: 300});
    /* une paire choisie à la main : aperçu de la main et de son niveau */
    await page.evaluate(() => { const r = RFUI._state().run, f = r.fight, [a, b] = f.hand.map(id => RF.cardOf(r, id)); b.r = a.r; RFUI._draw(); });
    const ids = await page.evaluate(() => RFUI._state().run.fight.hand.slice(0, 2));
    for (const id of ids) await page.click(`#rf .rf-hand [data-cid="${id}"]`);
    assert.match(await page.textContent('#rf #rf-hn'), /Paire/);
    if (shot) await page.screenshot({path: shot + '-sel.png'});
    /* défausser une autre carte */
    await page.click(`#rf .rf-hand [data-cid="${ids[0]}"]`); await page.click(`#rf .rf-hand [data-cid="${ids[1]}"]`);
    const other = await page.evaluate(() => RFUI._state().run.fight.hand[7]);
    await page.click(`#rf .rf-hand [data-cid="${other}"]`); await page.click('#rf [data-rf="disc"]');
    await page.waitForFunction(o => !RFUI._state().busy && !RFUI._state().run.fight.hand.includes(o), other);
    assert.equal(await page.evaluate(() => RFUI._state().run.fight.discards), 3);
    /* Runes et un ennemi presque mort : la main est jouée, l'animation tourne, victoire */
    await page.evaluate(() => { const r = RFUI._state().run; r.runes = ['fureur', 'duo', 'echo']; r.fight.foe.hp = 30; RFUI._draw(); });
    for (const id of ids) await page.click(`#rf .rf-hand [data-cid="${id}"]`);
    if (shot) await page.screenshot({path: shot + '-fight.png'});
    await page.click('#rf [data-rf="play"]');
    await page.waitForFunction(() => document.querySelectorAll('#rf .rf-table .rf-card').length === 2);
    await page.waitForTimeout(1600); if (shot) await page.screenshot({path: shot + '-anim.png'});
    await page.waitForFunction(() => RFUI._state().screen === 'win', null, {timeout: 20000});
    /* 12.211.0 : la classe « flash » de l'appli rendait l'écran transparent aux touchers après un gros coup (on tombait dans la Forge du Village) */
    assert.deepEqual(await page.evaluate(() => { const r = document.getElementById('rf'), c = getComputedStyle(r); return [c.pointerEvents, c.zIndex, r.classList.contains('rf-flash')]; }), ['auto', '9500', true]);
    assert.equal(await page.evaluate(() => { const r = document.querySelector('#rf [data-rf="toshop"]').getBoundingClientRect(); return document.elementFromPoint(r.left + 5, r.top + 5).closest('#rf') ? 1 : 0; }), 1);
    if (shot) await page.screenshot({path: shot + '-win.png'});
    await page.click('#rf [data-rf="toshop"]');
    const sh = await page.evaluate(() => ({scr: RFUI._state().screen, items: document.querySelectorAll('#rf [data-rf="sitem"]').length, packs: document.querySelectorAll('#rf [data-rf="spack"]').length, kept: !!localStorage.getItem('runelift-rf')}));
    assert.deepEqual(sh, {scr: 'shop', items: 2, packs: 2, kept: true});
    if (shot) await page.screenshot({path: shot + '-shop.png'});
    /* acheter un Grimoire puis l'utiliser */
    await page.evaluate(() => { const r = RFUI._state().run; r.gold = 60; r.shop.items[0] = {t: 'cons', id: 'g_paire', p: 3}; RFUI._draw(); });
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
    await page.click('#rf .rf-runes [data-rf="rinfo"] >> nth=0'); await page.click('#rf [data-rf="sell"]');
    assert.equal(await page.evaluate(() => RFUI._state().run.runes.length), 2);
    /* quitter puis reprendre */
    await page.click('#rf [data-rf="close"]'); assert.equal(await page.locator('#rf').count(), 0);
    await page.evaluate(() => RFUI.open()); await page.click('#rf [data-rf="resume"]');
    assert.equal(await page.evaluate(() => RFUI._state().screen), 'shop');
    await page.click('#rf [data-rf="go"]');
    assert.equal(await page.evaluate(() => [RFUI._state().screen, RFUI._state().run.kind, RFUI._state().run.fight.hand.length].join()), 'fight,1,8');
    /* dernière Vie, dernière Frappe : fin de la run */
    await page.evaluate(() => { const r = RFUI._state().run; r.lives = 1; r.fight.hands = 1; r.fight.foe.hp = 1e9; RFUI._draw(); });
    await page.click('#rf .rf-hand .rf-card >> nth=0'); await page.click('#rf [data-rf="play"]');
    await page.waitForFunction(() => RFUI._state().screen === 'end', null, {timeout: 20000});
    if (shot) await page.screenshot({path: shot + '-end.png'});
    assert.equal(await page.evaluate(() => localStorage.getItem('runelift-rf')), null, 'la run finie n’est plus gardée');
    await page.click('#rf [data-rf="hall"]'); await page.click('#rf [data-rf="close"]');
    assert.equal(await page.evaluate(() => document.documentElement.classList.contains('dnj-on')), false);
    assert.deepEqual(errors, []); assert.deepEqual(missing, []);
    console.log('Puits des Runes OK');
  } finally { await browser.close(); }
}
main().catch(e => { console.error(e.message.split('\n')[0], e.stack.split('\n').find(l => /rf-browser/.test(l))); process.exit(1); });
