const assert = require('node:assert/strict');
const {chromium} = require('playwright');
/* Chaîne de départ (29 déc. 2026) : un nouveau joueur, de sa première séance à son village complet. RL_CAPTURES=dossier : garde les écrans. */
async function main() {
  const browser = await chromium.launch({headless: true}), dir = process.env.RL_CAPTURES;
  try {
    const page = await browser.newPage({viewport: {width: 390, height: 844}, timezoneId: 'America/Toronto', locale: 'fr-CA', serviceWorkers: 'block'});
    page.setDefaultTimeout(8000);
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.route(/^https:\/\//, r => r.abort());
    let nc = 0; const cap = async n => { if (dir) { await page.waitForTimeout(500); await page.screenshot({path: `${dir}/${String(++nc).padStart(2, '0')}-${n}.png`}); } };
    await page.goto(process.argv[2] || 'http://localhost:8770/');
    await page.click('[data-act="ob-try"]');
    for (let i = 0; i < 4; i++) { await page.click('[data-act="ob-next"]'); await page.waitForTimeout(300); }
    await page.locator('[data-act="ob-end"]').nth(2).click(); await page.waitForTimeout(600);
    await page.evaluate(() => { tourStart = () => {}; S.settings.tour = Object.fromEntries(Object.keys(TOURS).map(k => [k, 1])); window.ask = ask = () => true; closeAll(); setRoot('village'); render(); });
    /* Avant la première séance : rien d'offert, on dit que le coffre arrive */
    assert.match(await page.locator('#app .vlgoal').innerText(), /coffre t’attend à la fin de ta première séance/);
    assert.equal(await page.evaluate(() => S.village.house || 0), 0, 'la Maison se bâtit dans la chaîne');
    await cap('avant');
    await page.locator('#app .vlpin[data-id="refuge"]').click(); assert.match(await page.locator('#vlb').innerText(), /Termine une séance/); assert.ok(await page.locator('#vlb [data-act="vl-build"]').isDisabled());
    await page.evaluate(() => closeAll());
    await page.locator('#app .vlgoal').click(); await page.waitForFunction(() => cur().v === 'train');
    const seance = () => page.evaluate(() => { closeAll(); startWorkout(S.routines[0].id); S.active.start = new Date(Date.now() - 40 * 60000).toISOString(); S.active.exercises.forEach(e => e.sets.forEach(s => { s.w = 60; s.r = 8; s.done = true; })); finishWorkout(); });
    await seance(); await page.waitForSelector('.chfin'); await page.locator('.chfin').scrollIntoViewIfNeeded(); await cap('fin');
    assert.match(await page.locator('.chfin').innerText(), /Bâtir le Refuge/);
    const bourse = () => page.evaluate(() => [goldN(), S.mats.ore, S.mats.wood, S.mats.herb]);
    await page.waitForTimeout(2200);
    await page.locator('.chfin [data-act="vl-open"]').click(); await page.waitForSelector('#vlb'); await cap('fiche');
    assert.match(await page.locator('#vlb').innerText(), /Payé par ton coffre de départ/);
    const b0 = await bourse(); await page.locator('#vlb [data-act="vl-build"]').click();
    /* Chantier : la caméra s'approche, puis tout est rendu comme avant */
    await page.waitForSelector('#app .vlmap.vlcam .vlcht'); await page.waitForTimeout(900); assert.match(await page.evaluate(() => document.querySelector('#app .vlmap').style.transform), /scale\(1\.[1-5]/); await cap('chantier');
    await page.waitForSelector('.vldone'); assert.deepEqual(await page.evaluate(() => { const m = document.querySelector('#app .vlmap'), l = m.querySelector('.vlly[data-ly="refuge"]'); return [m.style.transform, m.className, m.querySelectorAll('.vlcht').length, l.style.clipPath, l.style.transform, getComputedStyle(l).opacity, m.querySelectorAll('.vlly[data-ly="refuge"]').length]; }), ['', 'vlmap', 0, '', '', '1', 1]); await cap('refuge');
    assert.deepEqual(await bourse(), b0, 'le coffre paie, pas la bourse');
    await page.locator('.vldone [data-act="vl-essai"]').click(); await page.waitForSelector('#vlst'); await cap('essai-refuge');
    /* On s'arrête ici, l'appli se ferme : la chaîne reprend au même point */
    await page.waitForTimeout(500); await page.reload(); await page.waitForFunction(() => typeof S !== 'undefined' && S.village && S.village.refuge === 1);
    await page.evaluate(() => { tourStart = () => {}; closeAll(); go('train'); }); 
    assert.match(await page.locator('.card.guide').innerText(), /Bâtis ton village\s*1 sur 5 : le coffre de départ paie la Forge/);
    await page.evaluate(() => { closeAll(); setRoot('village'); render(); }); await cap('reprise');
    assert.match(await page.locator('#app .vlgoal').innerText(), /Coffre de départ : bâtis la Forge\s*1 sur 5/);
    assert.equal(await page.locator('#app .vlpin.vlbut').getAttribute('data-id'), 'forge');
    assert.ok(await page.locator('#app .vlpin.vlbut').evaluate(e => e.offsetHeight) >= 18, 'le repère mis en avant n’est pas écrasé'); /* « .goal » est aussi une barre de progrès de 10 px */
    await page.locator('#app .vlgoal').click();
    for (const id of ['forge', 'house', 'alchemy', 'sanctuary']) {
      await page.locator(`#vlb [data-act="vl-build"][data-id="${id}"]`).click(); await page.waitForSelector(`.vldone [data-act="vl-essai"][data-id="${id}"]`); await cap(id);
      const post = await page.evaluate(id => { const p = CH_DIT[id].k; return !!Interiors.posts(id).find(x => x.k === p && x.need <= 1); }, id); assert.ok(post, 'poste à essayer ouvert : ' + id);
      await page.locator('.vldone [data-act="vl-essai"]').click(); await page.waitForSelector('#vlst'); await cap('essai-' + id);
      if (id === 'forge') { assert.ok(await page.locator('#vlst [data-act="vl-craft"]').first().isEnabled(), 'de quoi fabriquer une arme'); }
      if (id === 'alchemy') assert.ok(await page.locator('#vlst [data-act="vl-brew"]:not([disabled])').count() >= 1, 'de quoi brasser');
      if (id === 'sanctuary') assert.ok(await page.locator('#vlst [data-act="vl-bless"]:not([disabled])').count() >= 1, 'de quoi se bénir');
      await page.evaluate(() => { closeAll(); setRoot('village'); render(); });
      if (id !== 'sanctuary') await page.locator('#app .vlgoal').click();
    }
    assert.match(await page.locator('#app .vlgoal').innerText(), /Prochaine séance : un deuxième coffre/); await cap('cinq');
    await seance(); await page.waitForSelector('.chfin'); assert.match(await page.locator('.chfin').innerText(), /DEUXIÈME COFFRE[\s\S]*Atelier des Gemmes/);
    await page.waitForTimeout(2200); await page.locator('.chfin [data-act="vl-open"]').click();
    await page.locator('#vlb [data-act="vl-build"][data-id="runes"]').click(); await page.waitForSelector('.vldone [data-id="monument"]'); await cap('runes');
    await page.locator('.vldone [data-id="monument"]').click(); await page.locator('#vlb [data-act="vl-build"]').click(); await page.waitForSelector('.vldone [data-act="vl-essai"][data-id="monument"]'); await cap('monument');
    assert.match(await page.locator('.vldone').innerText(), /Tout ton village est debout/);
    assert.deepEqual(await page.evaluate(() => [Object.values(S.village).filter(x => x === 1).length, S.chn]), [7, 2]);
    await page.evaluate(() => { closeAll(); render(); }); assert.equal(await page.locator('#app .vlgoal').count(), 0);
    /* Deux appareils : le plus avancé gagne */
    assert.deepEqual(await page.evaluate(() => [mergeSnapshotValue({chn: 1}, {chn: 1, a: 1}, {chn: 2}).chn, mergeSnapshotValue(undefined, 1, 2, 'chn')]), [2, 2]);
    /* Un joueur d'avant : sa Maison comme toujours, pas de chaîne, pas de coffre */
    await page.evaluate(() => { delete S.chn; S.welcomeGift = 1; Object.keys(S.village).forEach(k => { S.village[k] = 0; }); setRoot('village'); render(); });
    assert.match(await page.locator('#app .vlgoal').innerText(), /Forge/); assert.equal(await page.evaluate(() => S.village.house), 1);
    await seance(); assert.equal(await page.locator('.chfin').count(), 0); assert.equal(await page.evaluate(() => S.chn), undefined);
    /* Quelqu'un qui arrive de Hevy avec ses anciennes séances : son niveau suit, mais il bâtit son village comme tout le monde */
    await page.evaluate(() => { delete S.chn; delete S.welcomeGift; S.gold = 0; S.gk = {}; Object.keys(S.village).forEach(k => { S.village[k] = 0; }); const h = S.history[0]; S.history = Array.from({length: 40}, (_, i) => ({...h, id: 'i' + i, date: new Date(Date.now() - (i + 2) * 864e5).toISOString()})); closeAll(); setRoot('village'); render(); });
    assert.match(await page.locator('#app .vlgoal').innerText(), /coffre t’attend à la fin de ta prochaine séance/); assert.equal(await page.evaluate(() => S.village.house), 0);
    await seance(); await page.waitForSelector('.chfin'); assert.deepEqual(await page.evaluate(() => [S.chn, RuneliftV2.chainNext(S)]), [1, 'refuge'], 'coffre de départ après un import');
    assert.deepEqual(errors, []);
    console.log('Chaîne de départ : première séance, coffre, cinq bâtiments expliqués et essayés, reprise, deuxième coffre, joueurs d’avant inchangés.');
  } finally { await browser.close(); }
}
main().catch(e => { console.error(e); process.exit(1); });
