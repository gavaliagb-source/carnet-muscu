const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {APP_VERSION} = require('../runelift-config');

/* 12.102.0 : le Donjon se joue dans l'Arène. Ouverture depuis l'appli, Clé dépensée, premier combat guidé, un tour joué à l'écran,
   récompenses payées une seule fois à la fin de la run, progression gardée dans S.arena, restes de l'ancien Donjon retirés de la sauvegarde. */
async function main() {
  const browser = await chromium.launch({headless: true});
  try {
    const page = await browser.newPage({viewport: {width: 390, height: 844}, timezoneId: 'America/Toronto', locale: 'fr-CA', serviceWorkers: 'block'});
    page.setDefaultTimeout(8000);
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    const missing = []; page.on('response', r => { if (r.status() >= 400 && /assets\//.test(r.url())) missing.push(r.url()); });
    await page.route(/^https:\/\//, route => route.abort());
    await page.addInitScript(version => {
      if (localStorage.getItem('carnet-muscu-v1')) return;
      localStorage.setItem('carnet-muscu-v1', JSON.stringify({settings: {onboarded: true, game: true, lang: 'fr', seenVer: version, obAsk: true, tour: {main: 1, wo: 1, guild: 1}, name: 'Test'}}));
    }, APP_VERSION);
    await page.goto(process.argv[2] || 'http://localhost:8770/');
    await page.waitForFunction(() => typeof RogueUI === 'object' && typeof ArenaUI === 'object' && typeof render === 'function');
    const idle = () => page.waitForFunction(() => !document.querySelector('#arena.busy'));
    /* une sauvegarde de l'ancien Donjon avec une run en cours : la Clé est rendue, les restes sont retirés */
    const first = await page.evaluate(() => { try { obClose(); } catch (e) {} closeAll();
      S.rogue = {keys: 1, seen: [], unlocked: ['lame'], run: {floor: 3, dice: [1]}, combat: {x: 1}, last: {log: {}}, tiers: {catacombes: 3}, best: 4, runs: 3}; delete S.arena; save();
      const st = RogueUI.status(); return {st, keys: S.rogue.keys, left: ['run', 'combat', 'last', 'unlocked', 'tiers'].filter(k => k in S.rogue), old: typeof RogueEngine + typeof RogueRunes + typeof RogueDice, sum: RogueUI.summary(), sheet: RogueUI._sheet()}; });
    assert.deepEqual([first.st, first.keys, first.left, first.old], [{lock: 0, run: 0, keys: 2}, 2, [], 'undefinedundefinedundefined']);
    assert.ok(/2 Clés · le Puits des Runes/.test(first.sum), 'la carte Donjon de l’écran Aventure parle du nouveau jeu');
    assert.ok(first.sheet.maxHp >= 104 && first.sheet.baseDmg >= 20 && first.sheet.classKey, 'fiche du héros');
    /* ouverture par l'appli : fenêtre dans la pile, musique du Village en pause, règles à la première visite */
    await page.evaluate(() => (RogueUI._state(), ArenaUI.open()));
    assert.deepEqual(await page.evaluate(() => [modals.length, document.documentElement.classList.contains('dnj-on'), !!document.querySelector('#arena .ar-pop')]), [1, true, true]);
    await page.click('#arena .ar-popin [data-ar="unpop"]');
    assert.deepEqual(await page.evaluate(() => { const q = x => document.querySelectorAll('#arena ' + x); return [q('.ar-style').length, q('.ar-style:not(.locked)').length, q('.ar-tpic').length, q('.ar-title').length, q('[data-ar="free"]').length, /1 Clé/.test(document.querySelector('#arena [data-ar="start"]').textContent), /Mode test|Test mode/.test(document.getElementById('arena').textContent)]; }), [5, 1, 1, 1, 0, true, false]);
    await page.click('#arena [data-ar="log"]'); assert.equal(await page.locator('#arena .ar-pop h2').count(), 1, 'le journal des runs s’ouvre'); await page.click('#arena .ar-popin [data-ar="unpop"]');
    await page.click('#arena [data-ar="start"]');
    const a0 = await page.evaluate(() => { const s = ArenaUI._state(), q = x => document.querySelectorAll('#arena ' + x); return {keys: S.rogue.keys, runs: S.rogue.runs, st: RogueUI.status(), dice: q('.ar-die').length, foes: q('.ar-foe').length, ints: q('.ar-fcol .ar-ints').length, coach: !!q('.ar-hint.coach').length, pz: !!q('.ar-dice.pz').length, arts: [...q('.ar-die .ar-dart, .ar-rune.trait img, .ar-face img')].every(x => /assets\/(arena|dungeon)\//.test(x.getAttribute('src'))), rolls: s.c.rolls, scr: s.screen}; });
    assert.deepEqual(a0, {keys: 1, runs: 4, st: {lock: 0, run: 0, keys: 1}, dice: 5, foes: a0.foes, ints: a0.foes, coach: true, pz: true, arts: true, rolls: 3, scr: 'combat'}); assert.ok(a0.foes >= 2);
    /* un tour à l'écran : garder un dé, relancer, jouer un dé sur sa cible */
    await page.click('#arena .ar-die >> nth=0'); await page.click('#arena [data-ar="roll"]'); await idle();
    assert.deepEqual(await page.evaluate(() => { const c = ArenaUI._state().c; return [c.rolls, c.dice[0].lock]; }), [2, true]);
    await page.click('#arena [data-ar="done"]'); await idle();
    const used = await page.evaluate(async () => { const A = ArenaEngine, s0 = ArenaUI._state().c, k = s0.dice.findIndex((d, n) => A.targets(s0, n).length); if (k < 0) return 'none';
      if (ArenaUI._state().sel !== k) document.querySelectorAll('#arena .ar-die')[k].click(); await new Promise(r => setTimeout(r, 50)); const t = document.querySelector('#arena .can'); if (t) t.click(); await new Promise(r => setTimeout(r, 400)); return ArenaUI._state().c.dice[k].used; });
    assert.ok(used === true || used === 'none', 'un dé se joue sur sa cible');
    /* fermer garde la run (bouton du Village : Reprendre), rouvrir la reprend */
    await page.evaluate(() => ArenaUI.close());
    assert.deepEqual(await page.evaluate(() => [!!document.getElementById('arena'), modals.length, document.documentElement.classList.contains('dnj-on'), RogueUI.status().run]), [false, 0, false, 0]); /* 12.253.0 : le bouton Donjon suit la run du Puits, plus celle de l'Arène (gardée pour le raid) */
    await page.evaluate(() => (RogueUI._state(), ArenaUI.open())); await page.click('#arena [data-ar="resume"]');
    assert.equal(await page.evaluate(() => ArenaUI._state().screen), 'combat');
    /* fin de run : 4 combats gagnés puis la chute, jouée à l'écran. Récompenses payées une fois. */
    const end = await page.evaluate(async () => { const A = ArenaEngine, wait = ms => new Promise(r => setTimeout(r, ms)); let run = ArenaUI._state().run;
      for (let k = 0; k < 4; k++) { const c = A.startFight(run); c.over = 'win'; run = A.finish(run, c); run = run.pending.type === 'rune' ? A.takeRune(run, 0) : A.forge(run, -1); }
      const c2 = A.startFight(run); c2.allies[0].hp = 1; c2.allies.forEach(a => { a.shield = 0; }); c2.foes.forEach(f => { f.intent = {dmg: 999, hits: 1, target: 'hero', guard: 0}; }); c2.rolls = 0; ArenaUI._set(run, c2);
      S.gq = {k: dkey(new Date()), id: 'raid', n: 0}; /* quête de jeu du jour fixée : sinon « Termine une run » paie aussi, un jour sur trois */
      const gold0 = S.gold || 0, ore0 = (S.mats || {}).ore || 0; document.querySelector('#arena [data-ar="done"]').click(); await wait(200);
      for (let n = 0; n < 3 && ArenaUI._state().screen !== 'end'; n++) { const b = document.querySelector('#arena [data-ar="end"]'); if (b) b.click(); await wait(1500); }
      const z = ArenaUI._state(); return {scr: z.screen, over: z.run.over, stage: z.run.stage, paid: z.run.paid, gold: (S.gold || 0) - gold0, ore: S.mats.ore - ore0, log: S.arena.log.length, runs: S.arena.runs, best: S.arena.best, txt: document.querySelector('#arena .ar-paid').textContent, ls: localStorage.getItem('runelift-arena')}; });
    assert.deepEqual([end.scr, end.over, end.stage, end.paid.gold, end.paid.mats, end.paid.ess, end.gold, end.ore, end.log, end.runs, end.best, end.ls], ['end', 'lose', 4, 20, 2, 0, 20, 2, 1, 1, 5, null]);
    assert.ok(/\+20/.test(end.txt) && /\+2/.test(end.txt), 'l’écran de fin montre les récompenses');
    /* « Rejouer » ramène au hall : plus de Clé, le bouton l'explique ; mode test = run d'essai sans Clé ni récompense */
    await page.click('#arena [data-ar="home"]'); await page.evaluate(() => { S.rogue.keys = 0; S.settings.lab = true; ArenaUI.close(); (RogueUI._state(), ArenaUI.open()); });
    assert.deepEqual(await page.evaluate(() => [document.querySelector('#arena [data-ar="start"]').disabled, document.querySelectorAll('#arena [data-ar="free"]').length]), [true, 1]);
    await page.click('#arena [data-ar="free"]');
    assert.deepEqual(await page.evaluate(() => { const s = ArenaUI._state(); return [s.screen, s.run.free, S.rogue.keys, /Essai/.test(document.querySelector('#arena .ar-top').textContent)]; }), ['combat', 1, 0, true]);
    /* séance de 3 séries : 1 Clé ; le bouton Retour de l'appli ferme le Donjon */
    await page.evaluate(() => { closeAll(); S.settings.lab = false; rogueKey({id: 'wk1', exercises: [{name: 'Squat', sets: [{w: 60, r: 8, done: true}, {w: 60, r: 8, done: true}, {w: 60, r: 8, done: true}]}]}, true); });
    assert.deepEqual(await page.evaluate(() => [S.rogue.keys, !!document.getElementById('arena'), modals.length]), [1, false, 0]);
    /* Défi du jour : gratuit, publié à la guilde, sans récompense */
    const day = await page.evaluate(async () => { const A = ArenaEngine, wait = ms => new Promise(r => setTimeout(r, ms)); (RogueUI._state(), ArenaUI.open()); document.querySelector('#arena [data-ar="daily"]').click(); await wait(100);
      const run = ArenaUI._state().run, c2 = A.startFight(run); c2.allies[0].hp = 1; c2.foes.forEach(f => { f.intent = {dmg: 999, hits: 1, target: 'hero', guard: 0}; }); c2.rolls = 0; ArenaUI._set(run, c2); const gold0 = S.gold || 0;
      document.querySelector('#arena [data-ar="done"]').click(); await wait(200);
      for (let n = 0; n < 3 && ArenaUI._state().screen !== 'end'; n++) { const b = document.querySelector('#arena [data-ar="end"]'); if (b) b.click(); await wait(1500); }
      return {keys: S.rogue.keys, daily: !!run.daily, pub: RogueUI.dailyPub(), paid: ArenaUI._state().run.paid || null, gold: (S.gold || 0) - gold0}; });
    assert.deepEqual([day.keys, day.daily, day.pub && day.pub.f, day.pub && day.pub.w, day.paid, day.gold], [1, true, 1, 0, null, 0]);
    /* 12.157.0 : le Défi du jour n'efface pas la run payée, le meilleur essai reste, une nouvelle run encaisse l'ancienne */
    const keep = await page.evaluate(async () => { const wait = ms => new Promise(r => setTimeout(r, ms)), q = x => document.querySelector('#arena ' + x); ArenaUI.close(); await wait(80);
      S.rogue.keys = 3; S.inv.dsoin = 1; S.inv.gsoin = 0; (RogueUI._state(), ArenaUI.open()); q('[data-ar="start"]').click(); await wait(80); const rid = ArenaUI._state().run.rid; ArenaUI.close(); await wait(80);
      S.rogue.daily = {d: dkey(new Date()), f: 6, h: 9, w: 0}; (RogueUI._state(), ArenaUI.open()); q('[data-ar="daily"]').click(); await wait(80); const d = ArenaUI._state().run, st = ArenaEngine.dailyStats(d.daily), same = d.cls === st.classKey && d.allies[1].kind === st.familiar;
      const c2 = ArenaEngine.startFight(d); c2.allies[0].hp = 1; c2.foes.forEach(f => { f.intent = {dmg: 999, hits: 1, target: 'hero', guard: 0}; }); c2.rolls = 0; ArenaUI._set(d, c2); q('[data-ar="done"]').click(); await wait(200);
      for (let n = 0; n < 3 && ArenaUI._state().screen !== 'end'; n++) { const b = q('[data-ar="end"]'); if (b) b.click(); await wait(1500); }
      q('[data-ar="home"]').click(); await wait(80); const pub = RogueUI.dailyPub().f, kept = JSON.parse(localStorage.getItem('runelift-arena')).run.rid === rid, res = !!q('[data-ar="resume"]');
      q('[data-ar="start"]').click(); const ask = !!q('[data-ar="startnew"]'), k0 = S.rogue.keys, ore0 = S.mats.ore; q('[data-ar="startnew"]').click(); await wait(80); const r2 = ArenaUI._state().run;
      const out = {same, pub, kept, res, ask, keys: k0 - S.rogue.keys, ore: S.mats.ore > ore0, neuf: r2.rid !== rid, pot: r2.potion}; ArenaUI.close(); return out; });
    assert.deepEqual(keep, {same: true, pub: 6, kept: true, res: true, ask: true, keys: 1, ore: true, neuf: true, pot: 1});
    /* Quête de raid seulement si c'est possible ; butin de la semaine passée ; expédition à finir si le boss est mort */
    const raid = await page.evaluate(async () => { const g0 = S.guild; S.guild = {id: 'g1', me: 'u1', mem: []}; const now = wkKey(new Date()), d = new Date(); d.setDate(d.getDate() - 7); const pw = wkKey(d), R = r11S(), dead = wk => ({...RaidDice.empty(wk, raBossIdx(wk), 1), hp: 0, p: {u1: {n: 'T', d: 900, a: 1, t: 1}}});
      S.gq = {k: dkey(new Date()), id: 'raid', n: 0}; const q = gameQuest().id !== 'raid';
      R.sp[pw] = [1]; let reads = 0; window.firebase = {apps: [], firestore: () => ({collection: () => ({doc: () => ({collection: () => ({doc: () => ({get: async () => { reads++; return {exists: true, data: () => dead(pw)}; }})})})})})}; const s0 = (S.mats.soulStone || 0);
      await r11Prev(); await r11Prev(); const loot = [(S.mats.soulStone || 0) - s0, reads]; delete window.firebase;
      r11Cache.set(r11Key(now), {st: dead(now), at: Date.now()}); R.ex = {wk: now, n: 1, t: Date.now()}; const btn = /r11-go/.test(raid11Card()); delete R.ex; S.guild = g0; return {q, loot, btn}; });
    assert.deepEqual(raid, {q: true, loot: [1, 1], btn: true});
    assert.deepEqual(missing, [], 'aucune image manquante'); assert.deepEqual(errors, []);
    console.log('Donjon (Arène) : OK');
  } finally { await browser.close(); }
}
main().catch(e => { console.error(e); process.exit(1); });
