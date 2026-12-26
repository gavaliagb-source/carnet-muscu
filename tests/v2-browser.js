/* Runelift 2.0, phase 1 : un ancien compte s'ouvre en v2 sans perte, et les quatre activités paient. */
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {APP_VERSION} = require('../runelift-config.js');

const url = process.argv[2] || 'http://localhost:8770/';
const sets = (n, w = 100) => Array.from({length: n}, () => ({w, r: 5, done: true}));
const old = now => ({
  version: 3, routines: [], folders: ['Mes routines'], body: [],
  settings: {onboarded: true, obAsk: true, game: true, lang: 'fr', sound: false, sfx: false, seenVer: APP_VERSION, tour: {main: 1, wo: 1}, cos: {emblem: '\u{1F525}'}},
  history: Array.from({length: 12}, (_, i) => ({id: 'h' + i, routineName: 'Jambes', date: new Date(now - (i + 2) * 864e5).toISOString(), duration: 50,
    exercises: [{name: 'Squat (Barre)', sets: sets(5, 200 - i * 5)}, {name: 'Développé couché (Barre)', sets: sets(5, 150 - i * 5)}]})),
  gold: 900, eco2: {t: '2026-01-01T00:00:00.000Z'}, goldVet: 1,
  attr: {p: {}, cls: 'g', stones: 2, v2: 1, v3: 1, v4: 1, v5: 1, pm: 'man'},
  forge: {sp: 20, lv: {'squat (barre)': 1}, t0: new Date(now - 30 * 864e5).toISOString(), bonus: 3},
  eq: 'squat (barre)', inv: {scroll: 1},
  comp: {act: 'ours', own: {ours: {h: 70, n: 'kiwi'}}},
  raidW: {'2026-11-30': {log: []}}, tal: {x: 1}
});

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({viewport: {width: 390, height: 844}, locale: 'fr-CA', serviceWorkers: 'block'});
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text())) errors.push(m.text()); });
  try {
    await page.route(/^https:\/\//, route => route.abort());
    await page.addInitScript(data => { if (!localStorage.getItem('carnet-muscu-v1')) localStorage.setItem('carnet-muscu-v1', JSON.stringify(data)); }, old(Date.now()));
    await page.goto(url);
    await page.waitForFunction(() => typeof V2_READY !== 'undefined' && V2_READY && S.v2);
    const first = await page.evaluate(() => ({
      gold: goldN(), lvl: hunter().lvl, sessions: S.history.length, mats: {...S.mats}, village: {...S.village}, fam: RuneliftV2.famOf(S),
      weapon: invSt().equipped.weapon, forged: fgLv('Squat (Barre)'), bag: invN('scroll'), emblem: S.settings.cos.emblem,
      dead: ['raidW', 'tal', 'eq', 'forge'].filter(k => k in S), stones: 'stones' in S.attr, comp: S.comp.own.ours
    }));
    /* 12 séances × 10 séries = 120 éclats + 3 d'encens − 20 dépensés, + 20 rendus (Phase 3.0 : l'arme de record +1 est remboursée) */
    assert.deepEqual(first.mats, {ore: 123, wood: 0, herb: 0, raidCore: 0, soulStone: 2, bossEss: 0});
    assert.ok(first.gold >= 900, 'aucun Or perdu (les médailles déjà gagnées peuvent en ajouter au premier lancement)'); assert.equal(first.sessions, 12);
    assert.ok(first.village.house <= 1, 'Maison : 0, ou 1 si le Village s’est déjà affiché (village.js donne la Maison à l’ouverture, 12.57.0)'); first.village.house = 0; /* 20 déc. : la vérification GitHub voyait parfois la Maison déjà donnée */
    assert.deepEqual(first.village, {house: 0, forge: 0, alchemy: 0, runes: 0, sanctuary: 0, refuge: 0, monument: 0}, 'tout le monde commence en ruines');
    assert.deepEqual([first.weapon, first.forged, first.bag, first.emblem], ['starter', 0, 1, 'phoenix'], 'arme de départ à la place de l’arme de record');
    assert.deepEqual(await page.evaluate(() => [Object.keys(S.inv.weapons), S.inv.weapons.starter.t, S.v2.p30.ore, eqCur() && eqCur().loot]), [['starter'], 'heavy', 20, 1], 'Squat = jambes : Arme lourde');
    assert.deepEqual([first.dead, first.stones], [[], false]);
    assert.deepEqual(first.comp, {h: 70, n: 'kiwi'});
    assert.equal(first.fam.id, 'ours'); assert.ok(first.fam.lv >= 10 && first.fam.lv < 20 && first.fam.stage === 2);

    /* Rechargement : la migration ne rejoue pas */
    await page.evaluate(() => { S.comp.rz = 1; saveLocal(true); }); /* la remise à zéro des familiers (12.106.0) a son propre test ; ici elle tombait parfois avant la lecture */
    await page.reload();
    await page.waitForFunction(() => typeof V2_READY !== 'undefined' && V2_READY && S.v2); await page.waitForTimeout(1500);
    assert.deepEqual(await page.evaluate(() => [{...S.mats}, goldN(), hunter().lvl, RuneliftV2.famOf(S).xp]), [first.mats, first.gold, first.lvl, first.fam.xp]);

    /* Méditation et étirements : XP du héros, Or, Clé, herbes, XP du familier, plafond de 2 par jour */
    const act = await page.evaluate(() => {
      RogueUI._state(); const gold0 = goldN(), xp0 = hunter().xp, keys0 = S.rogue?.keys || 0, fam0 = RuneliftV2.famOf(S).xp;
      const a = actGrant('med', {id: 'med-1', sec: 300}, -1), again = actGrant('med', {id: 'med-1', sec: 300}, -1);
      const b = actGrant('med', {id: 'med-2', sec: 300}, -1), c = actGrant('med', {id: 'med-3', sec: 300}, -1);
      const st = actGrant('st', {id: 'stretch-1', sec: 400}, -1), short = actGrant('st', {id: 'stretch-2', sec: 40}, -1);
      return {xp: hunter().xp - xp0, gold: goldN() - gold0, keys: (S.rogue?.keys || 0) - keys0, fam: RuneliftV2.famOf(S).xp - fam0, herb: S.mats.herb,
        txt: a.txt, again, c, short, bKey: b.key, stKey: st.key};
    });
    assert.deepEqual(act, {xp: 90, gold: 15, keys: 2, fam: 24, herb: 9, txt: '+30 XP · +5 Or · +1 éclat de forge · +1 bois · +3 herbes · +1 Clé de Donjon',
      again: null, c: null, short: null, bKey: false, stKey: true});

    /* Une vraie séance terminée : minerai selon les séries, petit lot de bois et d'herbes */
    const lift = await page.evaluate(() => {
      const ore0 = S.mats.ore, wood0 = S.mats.wood, herb0 = S.mats.herb;
      S.active = {start: new Date(Date.now() - 40 * 60000).toISOString(), routineName: 'Test', exercises: [{name: 'Squat (Barre)', sets: Array.from({length: 6}, () => ({w: 100, r: 5, done: true}))}]};
      /* Le Passe de saison et le défi de la semaine peuvent payer des matériaux selon la date (vu le samedi en heure UTC) : mis de côté, on ne compte que la séance */
      const ps = window.psSync, wc = window.wcPay; window.psSync = () => []; window.wcPay = () => false; finishWorkout(); closeAll(); window.psSync = ps; window.wcPay = wc;
      return [S.mats.ore - ore0, S.mats.wood - wood0, S.mats.herb - herb0, S.history.length];
    });
    assert.deepEqual(lift, [6, 3, 3, 13]); /* 12.137.0 : 2 + séries / 5 de bois et d'herbes */

    /* Cardio ajouté à la main : bois, et jamais deux fois */
    const cardio = await page.evaluate(() => {
      const wood0 = S.mats.wood;
      S.history.push({id: 'cardio-1', routineName: 'Cardio', date: new Date().toISOString(), duration: 30, exercises: [{name: 'Vélo stationnaire', sets: [{w: '', r: 30, u: 'c'}]}]});
      const r = actWorkout(S.history.at(-1), -1), twice = actWorkout(S.history.at(-1), -1);
      return [r.kind, S.mats.wood - wood0, twice];
    });
    assert.deepEqual(cardio, ['cardio', 5, null]);

    /* Forge et Pierre d'âme lisent les nouveaux champs */
    const forge = await page.evaluate(() => {
      const it = S.inv.weapons.starter, l0 = +it.lv || 0;
      fakeAct('gr-up', {id: 'starter'}); closeAll(); const still = (+it.lv || 0) === l0;
      S.village.forge = 1; /* sans Forge construite, pas d'amélioration */
      const c = RuneliftV2.upCost(l0, 0), ore0 = S.mats.ore; fakeAct('gr-up', {id: 'starter'}); closeAll();
      return [still, ore0 - S.mats.ore === c.ore, it.lv - l0, treeResetTxt(attrSt())];
    });
    assert.deepEqual(forge.slice(0, 3), [true, true, 1]);
    assert.match(forge[3], /Pierre d'âme · 2/);

    /* L'attaque « Méditation » du raid : possible un jour où l'on a seulement médité */
    const med = await page.evaluate(() => {
      const day = dkey(new Date()), keep = S.history, logs = [S.medLog, S.stretchLog];
      S.history = keep.filter(h => dkey(h.date) !== day); S.medLog = []; S.stretchLog = [];
      const none = RuneliftV2.activeToday(S, day, dkey);
      S.medLog = [{id: 'med-9', date: new Date().toISOString(), sec: 300}];
      const yes = RuneliftV2.activeToday(S, day, dkey);
      S.history = keep; [S.medLog, S.stretchLog] = logs;
      return [none, yes];
    });
    assert.deepEqual(med, [false, true]);

    /* Les écrans du jeu s'ouvrent toujours, sans émoji dans les quêtes ni les blasons */
    for (const [root, view] of [['guild', 'ghero'], ['guild', 'gquests'], ['guild', 'graid'], ['profile', null], ['train', null]]) {
      await page.evaluate(([root, view]) => { closeAll(); setRoot(root); if (view) go(view); }, [root, view]);
      await page.waitForTimeout(250);
    }
    await page.evaluate(() => { closeAll(); setRoot('guild'); go('gquests'); });
    const emoji = await page.evaluate(() => [...document.querySelectorAll('#app .qic')].map(e => e.textContent.trim()).filter(Boolean));
    assert.deepEqual(emoji, [], 'icônes de quête en SVG');
    await page.evaluate(() => { closeAll(); fakeAct('pot-bag', {}); });
    assert.match(await page.locator('#potm').textContent(), /Matériaux.*éclats de forge.*bois.*herbes.*2 Pierres d'âme/);
    assert.deepEqual(errors, []);
    console.log('Runelift 2.0 phase 1 : migration sans perte, rechargement, récompenses des 4 activités, plafonds, Forge, Pierre d’âme, Méditation du raid');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exit(1); });
