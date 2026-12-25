const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {APP_VERSION} = require('../runelift-config');

/* Mode invisible (demande du propriétaire, « comme Messenger ») : réglage permanent (Réglages > Amis) et bouton œil de la séance.
   Invisible = pas de notification de départ aux amis, pas de « En direct », pas de séance en cours sur la fiche ; la séance finie reste visible.
   Usage : node tests/invisible-browser.js http://localhost:8770/ */
const BASE = process.argv[2] || 'http://localhost:8770/';

async function main() {
  const browser = await chromium.launch({headless: true});
  try {
    const ctx = await browser.newContext({viewport: {width: 390, height: 844}, hasTouch: true, isMobile: true, locale: 'fr-CA', reducedMotion: 'reduce'});
    const page = await ctx.newPage(); page.setDefaultTimeout(7000); const errors = [];
    page.on('pageerror', e => errors.push(e.message)); page.on('dialog', d => d.dismiss());
    await page.route(/^https:\/\//, route => route.abort());
    await page.addInitScript(v => localStorage.setItem('carnet-muscu-v1', JSON.stringify({settings: {onboarded: true, game: false, lang: 'fr', unit: 'lb', name: 'Gavalia', seenVer: v, newsDay: new Date().toISOString().slice(0, 10), obAsk: true, hlthOk: 1, tour: {main: 1, wo: 1}},
      routines: [{id: 'r1', name: 'Push A', folder: 'Mes routines', exercises: [{name: 'Développé couché (Barre)', sets: 3, reps: '8'}]}]})), APP_VERSION);
    await page.goto(BASE);
    await page.waitForFunction(() => typeof invisNow === 'function' && typeof frGo === 'function');
    /* amis Firebase imités : on compte ce qui partirait vers leurs boîtes et vers « En direct » */
    await page.evaluate(() => { obClose(); closeAll(); window.frLoad = () => {};
      S.settings.goShare = true; S.settings.fr = {on: true, file: 'me1', fb: true, code: 'K7Q2', list: [{c: 'fb:alissa', n: 'Alissa'}]};
      window.__sent = []; window.__live = [];
      window.firebase = {apps: [1], auth: () => ({currentUser: {uid: 'me1'}}), firestore: () => ({collection: () => ({doc: () => ({set: async () => {}, collection: () => ({doc: () => ({set: async o => { __live.push(o.v); }})})})})})}; /* séance en direct : petite fiche users/{moi}/x/live (audit du 2026-12-25) */
      inboxAdd = async (to, o) => { __sent.push([to, o.type]); };
    });
    const run = async () => page.evaluate(async () => { __sent.length = 0; __live.length = 0; frGo.k = 0; await frGo(); liveLast = ''; await liveSync(true);
      return {sent: __sent.map(x => x[1]), live: __live.map(x => x ? x.r : null), lw: !!frSocial().lw}; });

    /* 0. Premier départ avec des amis : le joueur choisit avant que quoi que ce soit parte */
    await page.evaluate(() => { delete S.settings.goShare; delete S.settings.invis; startWorkout('r1'); });
    await page.waitForFunction(() => S.active);
    assert.equal(await page.evaluate(() => invisNow()), true, 'rien de montré avant le choix');
    await page.evaluate(() => { __sent.length = 0; frGo.k = 0; frGo(); });
    await page.locator('#shch').waitFor();
    assert.deepEqual(await page.evaluate(() => __sent), [], 'aucune notification avant le choix');
    await page.click('[data-act="sh-no"]');
    assert.deepEqual(await page.evaluate(() => [S.settings.goShare, S.settings.invis].join()), 'false,true');
    await page.evaluate(() => { delete S.settings.goShare; delete S.settings.invis; frGo.k = 0; frGo(); });
    await page.locator('#shch').waitFor();
    await page.click('[data-act="sh-yes"]');
    await page.waitForFunction(() => __sent.length === 1);
    assert.deepEqual(await page.evaluate(() => [S.settings.goShare, !!S.settings.invis, __sent[0][1]].join()), 'true,false,go');
    await page.evaluate(() => { closeAll(); S.active = null; save(); });
    /* 1. Visible : notification, En direct, séance sur la fiche */
    await page.evaluate(() => { startWorkout('r1'); });
    await page.waitForFunction(() => S.active);
    assert.deepEqual(await run(), {sent: ['go'], live: ['Push A'], lw: true});
    /* 2. Bouton œil de la séance : cette séance seulement */
    await page.evaluate(() => { closeAll(); render(); });
    const eye = page.locator('[data-act="wo-invis"]'); await eye.waitFor();
    assert.equal(await eye.getAttribute('aria-pressed'), 'false');
    await eye.click();
    assert.equal(await page.evaluate(() => S.active.inv), true);
    assert.equal(await page.locator('[data-act="wo-invis"]').getAttribute('aria-pressed'), 'true');
    assert.match(await page.textContent('#toast'), /invisible/);
    assert.deepEqual(await run(), {sent: [], live: [null], lw: false}, 'rien ne part, « En direct » retiré chez les amis');
    assert.equal(await page.evaluate(() => !!S.settings.invis), false, 'le réglage permanent ne bouge pas');
    /* la séance finie redevient visible (fil, défis) : la séance suivante n'est pas invisible */
    await page.evaluate(() => { S.active = null; save(); startWorkout('r1'); });
    await page.waitForFunction(() => S.active);
    assert.equal(await page.evaluate(() => invisNow()), false, 'une seule séance');
    /* 3. Réglage permanent dans Réglages > Amis */
    await page.evaluate(() => { closeAll(); S.active = null; save(); setRoot('profile'); render(); go('settings'); go('setp', {k: 'notifs'}); });
    const tg = page.locator('input[data-set="invis"]');
    await tg.waitFor({state: 'attached'});
    assert.match(await page.locator('label.srow', {has: tg}).textContent(), /Mode invisible/);
    await page.locator('label.srow', {has: tg}).click();
    assert.equal(await page.evaluate(() => S.settings.invis), true);
    await page.evaluate(() => { startWorkout('r1'); });
    await page.waitForFunction(() => S.active);
    assert.deepEqual(await run(), {sent: [], live: [null], lw: false}, 'invisible pour toutes les séances');
    await page.evaluate(() => { closeAll(); setRoot('train'); stack = [{v: 'train'}, {v: 'workout'}]; render(); });
    await page.locator('[data-act="wo-invis"]').click();
    assert.equal(await page.evaluate(() => [S.settings.invis, !!S.active.inv].join()), 'true,false');
    await page.waitForFunction(() => /Réglages > Amis/.test(document.getElementById('toast').textContent), null, {timeout: 9000}); /* le bouton de séance explique pourquoi il reste invisible */
    assert.deepEqual(errors, []);
    await ctx.close();
    console.log('OK : mode invisible (bouton de séance, réglage permanent, rien ne part aux amis)');
  } finally { await browser.close(); }
}
main().catch(e => { console.error(e); process.exit(1); });
