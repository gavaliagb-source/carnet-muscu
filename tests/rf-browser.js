const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {APP_VERSION} = require('../runelift-config');

/* Le Puits des Runes (12.210.0, mode test) : ouvert depuis le hall de l'Arène, un tour joué avec l'animation, victoire, boutique, reprise. */
async function main() {
  const browser = await chromium.launch({headless: true});
  try {
    const page = await browser.newPage({viewport: {width: 390, height: 844}, timezoneId: 'America/Toronto', locale: 'fr-CA', serviceWorkers: 'block'});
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
    await page.evaluate(() => { try { obClose(); } catch (e) {} closeAll(); S.settings.lab = true; S.arena = S.arena || {}; S.arena.seen = 1; RogueUI.open(); });
    await page.evaluate(() => { const p = document.querySelector('#arena .ar-popin [data-ar="unpop"]'); if (p) p.click(); });
    await page.click('#arena [data-ar="rf"]');
    await page.waitForSelector('#rf');
    assert.equal(await page.locator('#arena').count(), 0, 'l’Arène se ferme');
    const shot = process.env.SHOT; if (shot) await page.screenshot({path: shot + '-hall.png'});
    await page.click('#rf [data-rf="new"]');
    const f0 = await page.evaluate(() => ({dice: document.querySelectorAll('#rf .rf-die').length, slots: document.querySelectorAll('#rf .rf-rune').length, scr: RFUI._state().screen, play: document.querySelector('#rf [data-rf="play"]').disabled}));
    assert.deepEqual(f0, {dice: 5, slots: 5, scr: 'fight', play: true});
    /* choisir 2 dés : ordre affiché, aperçu du calcul */
    await page.click('#rf .rf-die >> nth=0'); await page.click('#rf .rf-die >> nth=1');
    assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('#rf .rf-ord')].map(x => x.textContent)), ['1', '2']);
    assert.ok(/dégâts/.test(await page.textContent('#rf #rf-tot')));
    await page.click('#rf [data-rf="reroll"]');
    assert.equal(await page.evaluate(() => RFUI._state().run.fight.rolls), 1);
    /* une Rune pour voir l'animation, et un ennemi presque mort */
    await page.evaluate(() => { const r = RFUI._state().run; r.runes = ['fureur', 'phenix']; r.fight.foe.hp = 1; r.dice[0][r.fight.face[0]] = {k: 'atk', v: 6}; RFUI._draw(); });
    if (shot) await page.screenshot({path: shot + '-fight.png'});
    await page.click('#rf [data-rf="play"]');
    await page.waitForFunction(() => RFUI._state().screen === 'pay', null, {timeout: 15000});
    if (shot) await page.screenshot({path: shot + '-pay.png'});
    /* 12.211.0 : la classe « flash » de l'appli rendait l'écran transparent aux touchers après un gros coup (on tombait dans la Forge du Village) */
    assert.deepEqual(await page.evaluate(() => { const r = document.getElementById('rf'), c = getComputedStyle(r); return [c.pointerEvents, c.zIndex, r.classList.contains('rf-flash')]; }), ['auto', '9500', true]);
    assert.equal(await page.evaluate(() => { const r = document.querySelector('#rf [data-rf="toshop"]').getBoundingClientRect(); return document.elementFromPoint(r.left + 5, r.top + 5).closest('#rf') ? 1 : 0; }), 1);
    await page.click('#rf [data-rf="toshop"]');
    const sh = await page.evaluate(() => ({scr: RFUI._state().screen, runes: document.querySelectorAll('#rf [data-rf="buyr"]').length, items: document.querySelectorAll('#rf [data-rf="buyi"]').length, kept: !!localStorage.getItem('runelift-rf')}));
    assert.deepEqual(sh, {scr: 'shop', runes: 2, items: 3, kept: true});
    if (shot) await page.screenshot({path: shot + '-shop.png', fullPage: true});
    /* une gravure : choisir la face */
    await page.evaluate(() => { const r = RFUI._state().run; r.gold = 50; r.shop.items[0] = {k: 'grm'}; RFUI._draw(); });
    await page.click('#rf [data-rf="buyi"] >> nth=0'); await page.click('#rf .rf-face >> nth=5');
    assert.deepEqual(await page.evaluate(() => { const r = RFUI._state().run; return [r.dice[0][5].k, r.dice[0][5].v, r.gold]; }), ['mul', 3, 46]);
    /* une Rune : détail, vente */
    await page.click('#rf .rf-runes [data-rf="rinfo"] >> nth=0'); await page.click('#rf [data-rf="sell"]');
    assert.equal(await page.evaluate(() => RFUI._state().run.runes.length), 1);
    /* quitter puis reprendre */
    await page.click('#rf [data-rf="close"]'); assert.equal(await page.locator('#rf').count(), 0);
    await page.evaluate(() => RFUI.open()); await page.click('#rf [data-rf="resume"]');
    assert.equal(await page.evaluate(() => RFUI._state().screen), 'shop');
    await page.click('#rf [data-rf="go"]');
    assert.equal(await page.evaluate(() => [RFUI._state().screen, RFUI._state().run.kind].join()), 'fight,1');
    /* perdre : fin de run */
    await page.evaluate(() => { const r = RFUI._state().run; r.hp = 1; r.fight.foe.cd = 1; r.fight.foe.atk = 50; r.fight.foe.hp = 1e9; RFUI._draw(); });
    await page.click('#rf .rf-die >> nth=0'); await page.click('#rf [data-rf="play"]');
    await page.waitForFunction(() => RFUI._state().screen === 'end', null, {timeout: 15000});
    if (shot) await page.screenshot({path: shot + '-end.png'});
    assert.equal(await page.evaluate(() => localStorage.getItem('runelift-rf')), null, 'la run finie n’est plus gardée');
    await page.click('#rf [data-rf="hall"]'); await page.click('#rf [data-rf="close"]');
    assert.equal(await page.evaluate(() => document.documentElement.classList.contains('dnj-on')), false);
    assert.deepEqual(errors, []); assert.deepEqual(missing, []);
    console.log('Puits des Runes OK');
  } finally { await browser.close(); }
}
main().catch(e => { console.error(e.message.split('\n')[0], e.stack.split('\n').find(l => /rf-browser/.test(l))); process.exit(1); });
