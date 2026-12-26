/* Runelift 2.0, Phase 2 : le Village (carte, niveaux 0 à 5, construction, 7 intérieurs et leurs actions), sans erreur console. */
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {APP_VERSION} = require('../runelift-config.js');

const url = process.argv[2] || 'http://localhost:8770/';
const sets = (n, w) => Array.from({length: n}, () => ({w, r: 5, done: true}));
const account = (now, village) => ({
  version: 3, routines: [], folders: ['Mes routines'], body: [],
  settings: {onboarded: true, obAsk: true, game: true, lang: 'fr', sound: false, sfx: false, seenVer: APP_VERSION, tour: {main: 1, wo: 1, guild: 1}},
  history: Array.from({length: 30}, (_, i) => ({id: 'h' + i, routineName: 'Jambes', date: new Date(now - (i + 1) * 864e5).toISOString(), duration: 50,
    exercises: [{name: 'Squat (Barre)', sets: sets(8, 220 - i * 3)}, {name: 'Développé couché (Barre)', sets: sets(6, 160 - i * 2)}]})),
  gold: 6000, eco2: {t: '2026-01-01T00:00:00.000Z', med: []}, goldVet: 1, ecoMsg: 0,
  attr: {p: {}, cls: 'g', v2: 1, v3: 1, v4: 1, v5: 1, pm: 'man'},
  comp: {rz: 1, act: 'ours', own: {ours: {h: 140, n: 'Kiwi'}, panda: {h: 20}}},
  mats: {ore: 900, wood: 400, herb: 400, soulStone: 1, raidCore: 2}, village, v2: {t: '2026-12-10T00:00:00.000Z', n: 1, v0: 1, p30: {seen: 1}}
});

async function page0(browser, village, lang = 'fr') {
  const page = await browser.newPage({viewport: {width: 390, height: 844}, locale: lang === 'fr' ? 'fr-CA' : 'en-US', serviceWorkers: 'block'});
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|net::ERR/.test(m.text())) errors.push(m.text()); });
  await page.route(/^https:\/\//, route => route.abort());
  const data = account(Date.now(), village); data.settings.lang = lang;
  await page.addInitScript(d => { if (!localStorage.getItem('carnet-muscu-v1')) localStorage.setItem('carnet-muscu-v1', JSON.stringify(d)); }, data);
  await page.goto(url);
  await page.waitForFunction(() => typeof V2_READY !== 'undefined' && V2_READY);
  await page.evaluate(() => { closeAll(); document.querySelectorAll('.toast').forEach(t => t.remove()); { const t = document.getElementById('toast'); if (t) t.classList.remove('show'); } });
  return {page, errors};
}
/* 3.0b : un bâtiment s'ouvre en vue intérieure ; un poste ouvre son panneau du bas (#vlst) */
const open = async (page, id) => { await page.evaluate(() => { closeAll(); document.querySelectorAll('.toast').forEach(t => t.remove()); /* 12.46.0 : carte fixe, un toast peut couvrir le haut */ if (cur().v !== 'village') { setRoot('village'); render(); } }); await (id === 'barnabe' ? page.locator('#app .vlpin.barn').click() : page.locator(`#app .vlhit[data-id="${id}"]`).click({position: {x: 8, y: 8}, force: true})); await page.locator(`#app .intw[data-b="${id}"]`).waitFor({timeout: 4000}).catch(async () => { await page.evaluate(id => { closeAll(); const t = document.getElementById('toast'); if (t) t.classList.remove('show'); Village.open(id); }, id); await page.locator(`#app .intw[data-b="${id}"]`).waitFor(); }); }; /* 12.58.1 : un message ou une fenêtre peut intercepter le toucher en CI */
const st = async (page, id, k) => { await open(page, id); await page.locator(`#app .intile[data-k="${k}"], #app .inzone[data-k="${k}"]`).first().click(); /* 12.41.1 : scène du Monument = zones */ await page.locator(`#vlst [data-st="${k}"]`).waitFor(); };

(async () => {
  const browser = await chromium.launch();
  try {
    /* 1. Onglet Village : fond en ruines (niveau 0) + un calque plein cadre par bâtiment de niveau 1 à 5, repères du manifeste */
    const levels = {house: 1, forge: 2, alchemy: 3, refuge: 4, sanctuary: 5, runes: 0, monument: 0};
    const {page, errors} = await page0(browser, levels);
    await page.locator('nav [data-tab="village"]').click();
    await page.waitForSelector('#app .vlmap');
    const scene = () => page.evaluate(() => ({
      bg: document.querySelector('#app .vlbg').getAttribute('src'),
      layers: Object.fromEntries([...document.querySelectorAll('#app .vlly')].map(i => [i.dataset.ly, [i.getAttribute('src'), +getComputedStyle(i).zIndex, i.getBoundingClientRect().width, i.getBoundingClientRect().height]])),
      hits: Object.fromEntries([...document.querySelectorAll('#app .vlhit')].map(b => [b.dataset.id, [+b.dataset.lv, getComputedStyle(b).backdropFilter]])),
      pins: Object.fromEntries([...document.querySelectorAll('#app .vlpin:not(.barn):not(.lieu)')].map(b => [b.dataset.id, [b.textContent.trim(), b.style.left, b.style.top, +getComputedStyle(b).zIndex, b.classList.contains('up')]]))
    }));
    const man = require('../assets/village/layers/manifest.json');
    let sc = await scene();
    /* thème du moment (jour de 6 h à 19 h 59) : les chemins suivent le manifeste */
    const th = await page.evaluate(() => [Village.theme(), new Date().getHours(), new Date().getMonth()]);
    const se0 = ['winter', 'winter', 'spring', 'spring', 'spring', 'summer', 'summer', 'summer', 'autumn', 'autumn', 'autumn', 'winter'][th[2]], t0 = th[1] >= 6 && th[1] < 20 ? 'day' : 'night';
    assert.equal(th[0], se0 === 'summer' ? t0 : `${se0}-${t0}`);
    assert.deepEqual(await page.evaluate(() => [0, 2, 5, 8, 11].map(m => Village.seasonOf(new Date(2026, m, 15)))), ['winter', 'spring', 'summer', 'autumn', 'winter']);
    const TH = man.themes[th[0]], L = (id, l) => TH.layerPattern.replace('{id}', id).replace('{lvl}', l) + '?v=2'; /* 12.127.0 : calques rognés */
    assert.equal(sc.bg, TH.base);
    assert.deepEqual(await page.evaluate(() => Village.THEMES), man.themes, 'copie fidèle des thèmes du manifeste');
    assert.deepEqual(Object.keys(sc.layers).sort(), ['alchemy', 'forge', 'house', 'refuge', 'sanctuary'], 'calque dès le niveau 1, rien au niveau 0 (les ruines du fond)');
    for (const [id, [src, z, w, h]] of Object.entries(sc.layers)) {
      assert.equal(src, L(id, levels[id]));
      assert.equal(z, man.buildings[id].zIndex, id);
      { const B = await page.evaluate(i => Village.BOX && Village.BOX[i], id); if (B) assert.deepEqual([Math.round(w), Math.round(h)], [Math.round(B[2] / 1080 * 390), Math.round(B[3] / 1920 * 693)], 'calque à la taille de sa zone (12.127.0)'); }
    }
    for (const id of Object.keys(levels)) {
      assert.deepEqual(sc.hits[id], [levels[id], 'none'], id + ' : plus de voile gris');
      const [txt, x, y, z] = sc.pins[id];
      assert.equal(x, man.buildings[id].pin.x + '%'); assert.equal(y, man.buildings[id].pin.y + '%'); assert.ok(z >= 20);
      assert.match(txt, levels[id] ? new RegExp(`Niv\\. ${levels[id]}$`) : /Construire$/);
    }
    assert.deepEqual(await page.evaluate(() => Village.MAN), Object.fromEntries(Object.entries(man.buildings).map(([k, v]) => [k, {z: v.zIndex, pin: v.pin}])), 'copie fidèle du manifeste');
    assert.deepEqual(await page.evaluate(() => [Village.BASE, Village.LEVELS]), [man.base, man.buildings.forge.levels]);
    const res = await page.evaluate(() => [...document.querySelectorAll('#app [data-vlres]')].map(e => e.dataset.vlres));
    assert.deepEqual(res, ['gold', 'ore', 'wood', 'herb', 'soulStone', 'raidCore']);
    assert.equal(await page.locator('#app .vlres svg').count(), 6, 'les 6 ressources en icônes SVG du même style');
    assert.equal(await page.locator('#app .vldev').count(), 0, 'pas de barre d’aperçu hors mode test');
    await page.waitForFunction(() => [...document.querySelectorAll('#app .vlbg, #app .vlly')].every(i => i.complete && (i.classList.contains('vlly') ? i.naturalWidth === Village.BOX[i.dataset.ly][2] : i.naturalWidth === 1080))); /* 12.127.0 : calques rognés */
    const box = await page.evaluate(() => { const m = document.querySelector('#app .vlmap').getBoundingClientRect(); return [Math.round(m.width), Math.round(m.height)]; });
    assert.equal(box[0], 390); assert.ok(Math.abs(box[1] - 693) <= 2, 'carte en portrait 9:16');
    /* zone cliquable confortable autour de chaque bâtiment (au moins 120 × 120 px sur 390 px) */
    const zones = await page.evaluate(() => [...document.querySelectorAll('#app .vlhit')].map(b => { const r = b.getBoundingClientRect(); return Math.min(r.width, r.height); }));
    assert.ok(zones.every(v => v >= 120), JSON.stringify(zones));

    /* Mode test : niveaux 1 à 5 et mélanges, sans toucher au compte */
    const snap = () => page.evaluate(() => { saveLocal(true); return [JSON.stringify(S.village), JSON.stringify(JSON.parse(localStorage.getItem('carnet-muscu-v1')).village)]; });
    const saved0 = await snap();
    await page.evaluate(() => { S.settings.lab = true; render(); });
    assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('#app .vldev button')].map(b => b.textContent.trim())), ['Réel', 'Niv. 0', 'Niv. 1', 'Niv. 2', 'Niv. 3', 'Niv. 4', 'Niv. 5', 'Mix', '', 'Auto', 'Jour', 'Nuit', 'Anim: ON', 'Auto', 'Printemps', 'Été', 'Automne', 'Hiver']);
    await page.locator('#app .vldev [data-season="summer"]').click();
    await page.waitForFunction(() => !document.querySelector('#app .vlfade'));
    /* Jour / Nuit forcés : fond et calques du thème, fondu sans écran vide */
    for (const amb of ['night', 'day', 'night']) {
      await page.locator(`#app .vldev [data-amb="${amb}"]`).click();
      assert.equal(await page.locator('#app .vlmap .vlfade').count(), 1, 'l’ancienne image s’efface en fondu');
      const t = man.themes[amb], got = await page.evaluate(() => [document.querySelector('#app .vlmap').dataset.theme, document.querySelector('#app .vlbg').getAttribute('src'), [...document.querySelectorAll('#app .vlmap > .vlly')].map(i => [i.dataset.ly, i.getAttribute('src')])]);
      assert.equal(got[0], amb); assert.equal(got[1], t.base);
      for (const [id, src] of got[2]) assert.equal(src, t.layerPattern.replace('{id}', id).replace('{lvl}', levels[id]) + '?v=2');
      await page.waitForFunction(() => !document.querySelector('#app .vlfade') && [...document.querySelectorAll('#app .vlbg, #app .vlly')].every(i => i.complete && i.naturalWidth === (i.classList.contains('vlly') ? Village.BOX[i.dataset.ly][2] : 1080)));
    }
    /* Saisons forcées : chaque thème saisonnier, jour et nuit */
    for (const se of ['spring', 'autumn', 'winter']) for (const amb of ['day', 'night']) {
      await page.locator(`#app .vldev [data-amb="${amb}"]`).click();
      await page.locator(`#app .vldev [data-season="${se}"]`).click();
      const k = `${se}-${amb}`, t = man.themes[k], got = await page.evaluate(() => [document.querySelector('#app .vlmap').dataset.theme, document.querySelector('#app .vlbg').getAttribute('src'), [...document.querySelectorAll('#app .vlmap > .vlly')].map(i => [i.dataset.ly, i.getAttribute('src')])]);
      assert.equal(got[0], k); assert.equal(got[1], t.base);
      for (const [id, src] of got[2]) assert.equal(src, t.layerPattern.replace('{id}', id).replace('{lvl}', levels[id]) + '?v=2');
      await page.waitForFunction(() => !document.querySelector('#app .vlfade') && [...document.querySelectorAll('#app .vlbg, #app .vlly')].every(i => i.complete && i.naturalWidth === (i.classList.contains('vlly') ? Village.BOX[i.dataset.ly][2] : 1080)));
    }
    await page.locator('#app .vldev [data-amb="auto"]').click();
    /* Ambiance animée : canvas entre les calques et les repères, à la taille de l'écran, boucle qui tourne, coupée par « Anim: OFF » et hors du Village.
       Le décor vivant de la carte (26 déc. 2026) fait couler l'eau lui-même et fait taire les reflets de cette ambiance : on le coupe ici, comme sur un téléphone où il
       est éteint ou ne marche pas ; tests/decor-carte-browser.js vérifie l'autre cas */
    await page.evaluate(() => { try { localStorage.setItem('rl-decor', '0'); } catch (e) {} if (typeof dv2Tout === 'function') dv2Tout(); });
    const fxst = () => page.evaluate(() => { const c = document.querySelector('#app .vlmap .vlfx'); if (!c) return null; const r = c.getBoundingClientRect(), cs = getComputedStyle(c), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 20) n++; return {z: +cs.zIndex, pe: cs.pointerEvents, size: c.width === Math.round(r.width * Math.min(2, devicePixelRatio)) && Math.abs(r.height - document.querySelector('#app .vlmap').getBoundingClientRect().height) < 1, px: n, fx: Village._fx()}; });
    for (const se of ['winter', 'autumn', 'summer']) {
      await page.locator(`#app .vldev [data-season="${se}"]`).click();
      await page.waitForFunction(n => Village._fx().frames > n + 10, (await page.evaluate(() => Village._fx().frames)));
      const st = await fxst();
      assert.deepEqual([st.z, st.pe, st.size, st.fx.run, st.fx.th.split('-')[0]], [10, 'none', true, true, se === 'summer' ? st.fx.th : se], 'canvas ' + se);
      assert.equal(st.fx.th, await page.evaluate(() => document.querySelector('#app .vlmap').dataset.theme));
      if (se === 'summer') await page.waitForFunction(() => { const c = document.querySelector('#app .vlmap .vlfx'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; for (let i = 3; i < d.length; i += 4) if (d[i] > 0) return true; return false; }, null, {timeout: 8000});
      else assert.ok(st.px > 20, 'particules dessinées ' + se);
      await page.waitForFunction(() => Village._fx().water, null, {timeout: 8000}); st.fx = await page.evaluate(() => Village._fx());
      assert.deepEqual([st.fx.water, st.fx.mask], [true, `assets/village/layers/water_mask_r${levels.refuge || 0}.webp`], 'masque d’eau du niveau du Refuge');
      assert.equal(st.fx.amb, {winter: 118, autumn: 22, summer: 0}[se], 'neige en hiver, feuilles en automne, eau seule en été');
    }
    assert.ok(await page.evaluate(() => { const z = [...document.querySelectorAll('#app .vlpin')].map(b => +getComputedStyle(b).zIndex); return z.every(v => v > 10); }), 'repères au-dessus du canvas');
    await page.locator('#app .vldev [data-anim]').click();
    assert.equal(await page.locator('#app .vlmap .vlfx').count(), 0);
    assert.equal(await page.locator('#app .vldev [data-anim]').textContent(), 'Anim: OFF');
    await page.waitForFunction(() => !Village._fx().run);
    await page.locator('#app .vldev [data-anim]').click();
    await page.waitForFunction(() => Village._fx().run && document.querySelector('#app .vlmap .vlfx'));
    await page.locator('nav [data-tab]:not([data-tab="village"])').first().click();
    await page.waitForFunction(() => !Village._fx().run);
    await page.locator('nav [data-tab="village"]').click();
    await page.waitForFunction(() => Village._fx().run);
    await page.locator('#app .vldev [data-season="auto"]').click();
    assert.equal(await page.evaluate(() => document.querySelector('#app .vlmap').dataset.theme), th[0]);
    const bar = await page.evaluate(() => [...document.querySelectorAll('#app .vldev > div')].map(d => { const r = d.getBoundingClientRect(), t = document.querySelector('#app .vltop').getBoundingClientRect(); return [r.left >= 0, r.right <= 390, r.top >= t.top, d.scrollWidth <= d.clientWidth + 1]; }));
    assert.deepEqual(bar, [[true, true, true, true], [true, true, true, true], [true, true, true, true]], 'les trois lignes du mode test entières');
    for (const l of [0, 1, 3, 5]) {
      await page.locator(`#app .vldev [data-l="${l}"]`).click();
      sc = await scene();
      assert.equal(Object.keys(sc.layers).length, l >= 1 ? 7 : 0, `niveau ${l}`);
      for (const [src] of Object.values(sc.layers)) assert.match(src, new RegExp(`_lvl${l}\\.webp(\\?v=2)?$`));
      assert.ok(Object.values(sc.pins).every(p => p[0].endsWith(l ? `Niv. ${l}` : 'Construire') && !p[4]));
    }
    const mixes = await page.evaluate(() => Village.MIXES);
    for (let m = 0; m < mixes.length; m++) {
      await page.locator('#app .vldev [data-l="mix"]').click();
      sc = await scene();
      for (const id of Object.keys(levels)) {
        const want = mixes[m][id] ?? 1;
        assert.equal(sc.pins[id][0].endsWith(want ? `Niv. ${want}` : 'Construire'), true, `mix ${m + 1} ${id}`);
        assert.equal(sc.layers[id] ? sc.layers[id][0] : null, want >= 1 ? L(id, want) : null);
      }
    }
    assert.deepEqual(Object.keys((await scene()).layers).length, 7);
    await page.locator('#app .vldev [data-l="0"]').click();
    await page.locator('#app .vldev [data-act="vl-devanim"]').click();
    await page.waitForSelector('#app .vlhit[data-id="forge"].vlwork .vlscaf');
    await page.waitForSelector('.vldone', {timeout: 6000});
    assert.match(await page.locator('.vldone').textContent(), /Aperçu du mode test/);
    assert.equal(await page.evaluate(() => document.querySelector('#app .vlly[data-ly="forge"]').getAttribute('src')), L('forge', 1), 'construction progressive : ruines → niveau 1');
    await page.evaluate(() => closeAll());
    await page.locator('#app .vldev [data-l="r"]').click();
    sc = await scene();
    assert.deepEqual(Object.fromEntries(Object.entries(sc.hits).map(([k, v]) => [k, v[0]])), levels);
    assert.deepEqual(await snap(), saved0, 'rien d’enregistré');
    await page.evaluate(() => { S.settings.lab = false; render(); });

    /* 2. Bâtiment au niveau 0 : la fenêtre de construction ; repère d'amélioration possible */
    assert.equal(await page.locator('#app .vlpin[data-id="runes"].up .vlup').count(), 1);
    assert.equal(await page.locator('#app .vlpin[data-id="sanctuary"].up').count(), 0, 'niveau 5 : rien à améliorer');
    /* 12.121.0 : la fenêtre Construire montre le coût entier et ce qu'on a (pas « 7 / 7 »), l'image du bâtiment vient de la carte, le bouton désactivé est grisé */
    const cs = await page.evaluate(() => { closeAll(); const keep = JSON.stringify([S.gold, S.mats, S.village]); S.gold = 2622; S.mats = {...S.mats, ore: 664, wood: 2, herb: 34}; S.village.monument = 0; save(); Village.open('monument');
      const rows = [...document.querySelectorAll('.modal .vlci b')].map(b => b.textContent), im = document.querySelector('.modal .vlnext .vlbimg'), bt = document.querySelector('.modal [data-act="vl-build"]');
      const out = {rows, bg: im && im.style.backgroundImage, dis: bt.disabled, op: getComputedStyle(bt).opacity}; closeAll(); [S.gold, S.mats, S.village] = JSON.parse(keep); save(); render(); return out; });
    assert.ok(cs.rows.some(r => /^7tu as 664$/.test(r)) && cs.rows.some(r => /^4tu as 2$/.test(r)), JSON.stringify(cs.rows));
    assert.ok(/layers\/(.*\/)?monument_lvl1\.webp/.test(cs.bg), cs.bg); assert.deepEqual([cs.dis, cs.op], [true, '0.45']);
    await page.evaluate(() => closeAll());
    await page.locator('#app .vlpin[data-id="runes"]').click();
    /* 12.104.0 : un bâtiment au niveau 0 ne se visite plus, la fenêtre de construction s'ouvre tout de suite */
    assert.equal(await page.locator('#app .intw').count(), 0, 'pas d’intérieur avant la construction');
    const sheet = page.locator('#vlb');
    await sheet.waitFor();
    assert.match(await sheet.textContent(), /Construire : Atelier des Gemmes.*Niveau 1.*100tu as /s);
    const paid = await page.evaluate(() => { const b = [goldN(), S.mats.ore, S.mats.herb]; document.querySelector('#vlb [data-act="vl-build"]').click(); return [b, [goldN(), S.mats.ore, S.mats.herb]]; });
    await page.waitForSelector('#app .vlhit[data-id="runes"].vlwork .vlscaf');
    await page.waitForSelector('.vldone', {timeout: 6000});
    assert.match(await page.locator('.vldone').textContent(), /CONSTRUIT.*Atelier des Gemmes · niveau 1/s);
    const after = await page.evaluate(() => [S.village.runes, document.querySelector('#app .vlhit[data-id="runes"]').classList.contains('ruin'), document.querySelector('#app .vlpin[data-id="runes"]').textContent.trim(), !!document.querySelector('#app .vlly[data-ly="runes"]')]);
    const cost = await page.evaluate(() => RuneliftV2.buildCost('runes', 1)), [b0, a0] = paid;
    assert.deepEqual(a0, [b0[0] - 100, b0[1] - cost.mats.ore, b0[2] - cost.mats.herb]);
    assert.deepEqual(after, [1, false, 'GemmesNiv. 1', true]);
    /* Amélioration 1 → 2 : le calque de la Maison apparaît en fondu, sans toucher aux autres */
    await page.evaluate(() => closeAll());
    const others = await page.evaluate(() => [...document.querySelectorAll('#app .vlly')].map(i => i.getAttribute('src')).sort());
    await page.evaluate(() => { document.querySelector('#app .vlpin[data-id="house"]').click(); });
    await page.locator('#app .intw[data-b="house"] [data-act="vl-up"]').click();
    await page.locator('#vlb [data-act="vl-build"]').click();
    await page.waitForSelector('.vldone', {timeout: 6000});
    const house = await page.evaluate(() => [S.village.house, [...document.querySelectorAll('#app .vlly')].map(i => i.getAttribute('src')).sort(), getComputedStyle(document.querySelector('#app .vlly[data-ly="house"]')).opacity, getComputedStyle(document.querySelector('#app .vlly')).transitionDuration]);
    assert.deepEqual(house, [2, [...others.filter(x => !x.includes('house_')), L('house', 2)].sort(), '1', '0.35s']);
    await page.evaluate(() => closeAll());
    await open(page, 'runes');
    assert.deepEqual(await page.evaluate(() => [document.querySelector('#app .intw').dataset.s, document.querySelectorAll('#app :is(.intile,.inzone).off').length, document.querySelector('#app .intw img').getAttribute('src')]), ['1', 1, 'assets/village/interiors/runes.webp?v=2'], 'niveau 1 : seul le Creuset (niv. 4) reste verrouillé');
    /* 12.48.0 : la porte de la pièce ramène au Village */
    await page.locator('#app .inzone[data-k="door"]').click();
    await page.waitForFunction(() => cur().v === 'village' && stack.length === 1);
    /* L'étal de Barnabé : un repère sans bâtiment, un intérieur, sa boutique */
    await page.evaluate(() => { closeAll(); setRoot('village'); render(); });
    await page.locator('#app .vlpin[data-id="barnabe"]').click();
    await page.locator('#app .intw[data-b="barnabe"]').waitFor();
    await page.locator('#app :is(.intile,.inzone)[data-k="stall"]').click();
    await page.waitForFunction(() => document.querySelectorAll('.modal').length === 1 && !document.getElementById('vlst'));
    await page.evaluate(() => closeAll());

    /* 3. Prérequis non remplis : bouton désactivé et ce qui manque */
    await page.evaluate(() => { S.village.forge = 3; S.mats.raidCore = 0; window.gold0 = S.gold; S.gold = 0; closeAll(); render(); }); /* 12.56.1 : plus de niveau ni de Cœurs pour la Forge */
    await open(page, 'forge');
    assert.equal(await page.locator('#app :is(.intile,.inzone).off[data-k="recycle"]').count(), 0);
    await page.locator('#app .intw [data-act="vl-up"]').click();
    assert.equal(await page.locator('#vlb [data-act="vl-build"]').isDisabled(), true);
    assert.match(await page.locator('#vlb').textContent(), /Il te manque : 2\D?200 Or\./);
    await page.evaluate(() => { S.gold = window.gold0; });

    /* 4. Les 7 intérieurs */
    await page.evaluate(() => { Object.assign(S.village, {house: 2, forge: 4, alchemy: 3, runes: 3, sanctuary: 3, refuge: 3, monument: 3}); closeAll(); render(); });
    const want = {house: /Équipement actif.*Équipements enregistrés.*Matériaux et objets spéciaux/s, forge: /Améliorer.*Boutique de la semaine.*Recyclage/s, alchemy: /Recettes.*Potion de soin/s,
      runes: /Gemmes.*Gemme de critique.*Gemme de saignement.*Gemme de brûlure.*Gemme de vampirisme/s, sanctuary: /Pierres d’âme.*Bénédictions.*Bénédiction de la Forge/s,
      refuge: /Kiwi.*Niveau de tous tes familiers.*Ta bande.*Renuit.*Bébé.*Jeune.*Adulte/s, monument: /Raid de la semaine.*(Partir en expédition|se joue en guilde)/s}; /* 12.55.0 : expédition, guildes seulement */
    for (const [id, re] of Object.entries(want)) {
      let txt = '';
      for (const p of await page.evaluate(b => Interiors.posts(b).filter(x => !x.fn && Interiors.open(b, x.k)).map(x => x.k), id)) { await st(page, id, p); txt += await page.locator('#vlst').textContent(); }
      assert.match(txt, re, id);
    }
    /* Un poste au-dessus du niveau : verrouillé (Fonderie : Forge niveau 2) */
    await page.evaluate(() => { S.village.forge = 1; });
    await open(page, 'forge');
    assert.equal(await page.locator('#app :is(.intile,.inzone).off[data-k="recycle"]').count(), 1);
    await page.locator('#app :is(.intile,.inzone)[data-k="recycle"]').click();
    /* 12.61.0 : une fiche « fermé » (raison, coût, bouton) avec la bourse, jamais le contenu du poste ni un panneau vide */
    assert.equal(await page.locator('#vlst .inlock').count(), 1, 'fiche du poste verrouillé');
    assert.equal(await page.locator('#vlst [data-vlin]').count(), 0, 'pas de contenu pour un poste verrouillé');
    assert.equal(await page.locator('#vlst [data-vlres="gold"]').count(), 1, 'bourse dans le panneau');
    assert.equal(await page.locator('#vlst [data-act="vl-up"]').count(), 1, 'bouton pour améliorer');
    await page.evaluate(() => { let n = 9; while (modals.length && n--) closeModal(); });
    await page.evaluate(() => { S.village.forge = 4; });

    /* Forge (Phase 3) : boutique de la semaine, amélioration, fabrication (normale et avec un Cœur de raid), recyclage ; écran Équipement */
    await st(page, 'forge', 'shop');
    const shop = await page.evaluate(() => RuneliftV2.forgeItems(S, wkKey(new Date()), hunter().lvl).map(x => x.i));
    assert.deepEqual(shop, [0, 1, 2, 3]);
    for (const i of shop) await page.locator(`#vlst [data-act="vl-buy"][data-i="${i}"]`).click();
    const inv = await page.evaluate(() => ({n: RuneliftV2.itemsOf(S).length, eq: {...S.inv.equipped}, b: S.fshop.b.slice().sort()}));
    assert.equal(inv.n, 4); assert.deepEqual(inv.b, [0, 1, 2, 3]);
    assert.ok(inv.eq.armor && inv.eq.weapon && !inv.eq.ring, 'un objet acheté s’équipe s’il n’y a rien dans l’emplacement ; la Forge ne vend plus d’anneau');
    assert.equal(await page.locator('#vlst [data-act="vl-buy"]').count(), 0, 'chaque objet s’achète une fois');
    /* 3.5 : vitrine de l'Atelier (anneau + Gemmes) et pièce rare de Barnabé */
    await page.evaluate(() => { S.gold = 50000; S.mats.herb = 500; save(); });
    await st(page, 'runes', 'shop');
    const ash = await page.evaluate(() => RuneliftV2.atelierShop(S, wkKey(new Date()), hunter().lvl).map(o => [o.i, o.kind]));
    assert.deepEqual(ash.map(x => x[1]), ['ring', 'ring', 'gem', 'gem'], 'Atelier niv. 3 : 2 anneaux, Gemme Commune et Rare');
    for (const [i] of ash) await page.locator(`#vlst [data-act="vl-abuy"][data-i="${i}"]`).click();
    assert.equal(await page.locator('#vlst [data-act="vl-abuy"]').count(), 0);
    assert.ok(await page.evaluate(() => !!S.inv.equipped.ring && S.ashop.b.length === 4));
    await page.evaluate(() => closeAll());
    await page.evaluate(() => { closeAll(); setRoot('village'); render(); });
    await page.locator('#app .vlpin.barn').click();
    await page.locator('#app :is(.intile,.inzone)[data-k="rare"]').click();
    const n1 = await page.evaluate(() => RuneliftV2.itemsOf(S).length);
    await page.locator('#vlst [data-act="vl-bbuy"]').click();
    assert.equal(await page.evaluate(() => RuneliftV2.itemsOf(S).length), n1 + 1);
    assert.equal(await page.locator('#vlst [data-act="vl-bbuy"]').count(), 0, 'un seul exemplaire par semaine');
    await page.evaluate(() => { closeAll(); for (const k of Object.keys(S.inv)) if (k.startsWith('rune_')) delete S.inv[k]; save(); });
    await st(page, 'forge', 'upgrade');
    const up = page.locator('#vlst [data-act="vl-iup"]').first(), upId = await up.getAttribute('data-id');
    await up.click();
    assert.equal(await page.evaluate(id => RuneliftV2.itemsOf(S).find(x => x.id === id).it.lv, upId), 1);
    await st(page, 'forge', 'craft');
    await page.locator('#vlst [data-act="vl-csel"][data-k="bow"]').click();
    
    await page.locator('#vlst [data-act="vl-craft"]:not([data-core]):not([data-leg])').click();
    await page.locator('#gearit').waitFor();
    const made = await page.evaluate(() => RuneliftV2.itemsOf(S).sort((a, b) => b.it.at - a.it.at)[0].it);
    assert.equal(made.t, 'bow'); assert.equal(made.il, await page.evaluate(() => hunter().lvl));
    await page.locator('#gearit [data-act="close"]').click();
    await page.evaluate(() => { S.gold = 9000; Object.assign(S.mats, {ore: 900, wood: 400, herb: 400, raidCore: 2}); Village.refresh(); });
    await page.locator('#vlst [data-act="vl-craft"][data-core="1"]').click();
    await page.locator('#gearit').waitFor();
    const epic = await page.evaluate(() => [RuneliftV2.itemsOf(S).sort((a, b) => b.it.at - a.it.at)[0].it.r, S.mats.raidCore]);
    assert.ok(epic[0] >= 3, 'Épique ou Légendaire'); assert.equal(epic[1], 1);
    await page.locator('#gearit [data-act="close"]').click();
    const n0 = await page.evaluate(() => RuneliftV2.itemsOf(S).length), wood0 = await page.evaluate(() => S.mats.wood + S.mats.ore + S.mats.herb);
    await st(page, 'forge', 'recycle');
    await page.locator('#vlst [data-act="gr-recy"]').first().click();
    await page.locator('[data-askc="1"]').click();
    await page.waitForFunction(n => RuneliftV2.itemsOf(S).length === n - 1, n0);
    assert.ok(await page.evaluate(() => S.mats.wood + S.mats.ore + S.mats.herb) > wood0, 'des matériaux reviennent');
    /* Écran Équipement : onglets, fiche, équiper, vendre */
    await page.evaluate(() => closeAll());
    await page.evaluate(() => Gear.open());
    await page.locator('#gear [data-act="gr-tab"][data-gt="weapon"]').click();
    assert.ok(await page.evaluate(() => [...document.querySelectorAll('#gear .grrow b')].length >= 2));
    const spareId = await page.evaluate(() => RuneliftV2.itemsOf(S).find(x => !Object.values(S.inv.equipped).includes(x.id)).id);
    await page.evaluate(id => Gear.sheet(id), spareId);
    const gold0 = await page.evaluate(() => goldN());
    await page.locator('#gearit [data-act="gr-sell"]').click();
    await page.locator('[data-askc="1"]').click();
    await page.waitForFunction(g => goldN() > g, gold0);
    assert.equal(await page.evaluate(id => RuneliftV2.itemsOf(S).some(x => x.id === id), spareId), false);
    const other = await page.evaluate(() => RuneliftV2.itemsOf(S).find(x => x.slot === 'weapon' && !Object.values(S.inv.equipped).includes(x.id)).id);
    await page.evaluate(id => Gear.sheet(id), other);
    await page.locator('#gearit [data-act="gr-on"]').click();
    assert.equal(await page.evaluate(() => S.inv.equipped.weapon), other);
    assert.equal(await page.locator('#gearit').count(), 0, 'la fiche se ferme, l’écran Équipement reste');
    assert.match(await page.locator('#gear').textContent(), /Porté.*Coffre \(\d+\/\d+ cases\)/s);
    /* 12.263.0 : la Charge est de retour, c'est un malus de run du Puits (Lourd, Surchargé) */
    assert.equal(await page.locator('#gear .grload').count(), 1);
    assert.match(await page.locator('#gear .grload').textContent(), /Charge : (Léger|Équilibré|Lourd|Surchargé)/);
    assert.doesNotMatch(await page.locator('#gear .grload').textContent(), /Relance|Bouclier|Épée/);
    /* 12.256.0 : l'arme portée est une carte du Puits (sa fiche le dit) ; butin de fin de run */
    const dj = await page.evaluate(() => { const id = Object.keys(S.inv.weapons).find(k => S.inv.weapons[k].t); S.inv.weapons[id] = {...S.inv.weapons[id], t: 'staff', s: 0, r: 3, il: 20, lv: 0}; S.inv.equipped.weapon = id; return Gear.fxLines(S.inv.weapons[id]); });
    assert.match(dj.join(' '), /Carte du Puits · puissance 3.*Résonance/);
    const loot = await page.evaluate(() => { const n0 = RuneliftV2.itemsOf(S).length; const a = Gear.dungeon({bossDown: true, tier: 3, stats: {wins: 9}}); const t = Gear.dungeon({bossDown: true, test: true, stats: {wins: 9}}); return [a.length >= 1, t.length, RuneliftV2.itemsOf(S).length - n0 === a.filter(x => x.id).length]; });
    assert.deepEqual(loot, [true, 0, true]);
    await page.evaluate(() => closeAll());
    /* Maison : arme de butin équipée, build enregistré puis rééquipé */
    await page.evaluate(() => { invSt().equipped.weapon = RuneliftV2.itemsOf(S).find(x => x.slot === 'weapon').id; closeAll(); render(); });
    await st(page, 'house', 'builds');
    await page.locator('#vlst [data-act="vl-psave"][data-i="1"]').click();
    await page.evaluate(() => { S.inv.equipped.armor = ''; S.inv.equipped.ring = ''; compSt().act = 'panda'; });
    await page.locator('#vlst [data-act="vl-pload"][data-i="1"]').click();
    const loaded = await page.evaluate(() => [S.inv.presets.p1, {...S.inv.equipped}, compSt().act]);
    assert.equal(loaded[2], 'ours'); assert.equal(loaded[1].armor, loaded[0].a); assert.equal(loaded[1].weapon, loaded[0].w);
    assert.equal(await page.locator('#vlst [data-act="vl-psave"]').count(), 2, 'Maison niveau 2 : 2 builds');
    /* Atelier : tailler, sertir, retirer ; effet au Donjon (stock vidé : le butin du Donjon plus haut peut donner une Gemme au hasard) */
    await page.evaluate(() => { for (const k of Object.keys(S.inv)) if (k.startsWith('rune_')) delete S.inv[k]; save(); });
    await st(page, 'runes', 'cut');
    await page.locator('#vlst [data-act="vl-rcut"][data-k="crit"]').click();
    await st(page, 'runes', 'sockets');
    await page.locator('#vlst [data-act="vl-rset"][data-k="crit"]').click();
    const runes = await page.evaluate(() => [S.inv.weapons[S.inv.equipped.weapon].runes, S.inv.rune_crit, RuneliftV2.gearFx(S).crit > 0]);
    assert.deepEqual(runes.slice(0, 2), [['crit'], 0]); assert.equal(runes[2], true);
    /* 3.4 : retrait avec l'Huile de sertissage (sans dé), puis au dé (intacte ou brisée, jamais les deux) */
    await page.evaluate(() => { S.inv.soil = 1; save(); });
    await st(page, 'runes', 'sockets');
    await page.locator('#vlst [data-act="vl-runset"][data-i="0"]').click();
    await page.locator('#vlgem [data-act="vl-gemoff"][data-m="oil"]').click();
    assert.deepEqual(await page.evaluate(() => [S.inv.weapons[S.inv.equipped.weapon].runes, S.inv.rune_crit, S.inv.soil]), [[], 1, 0]);
    await st(page, 'runes', 'sockets');
    await page.locator('#vlst [data-act="vl-rset"][data-k="crit"]').click();
    const ore0 = await page.evaluate(() => S.mats.ore);
    await page.locator('#vlst [data-act="vl-runset"][data-i="0"]').click();
    await page.locator('#vlgem [data-act="vl-gemoff"][data-m="dice"]').click();
    await page.locator('#vlgem .vlgemres').waitFor({timeout: 9000});
    const gOff = await page.evaluate(o => [S.inv.weapons[S.inv.equipped.weapon].runes.length, +S.inv.rune_crit || 0, S.mats.ore > o], ore0);
    assert.equal(gOff[0], 0);
    assert.ok((gOff[1] === 1) !== gOff[2], 'intacte (de retour au stock) ou brisée (matériaux rendus)');
    await page.evaluate(() => closeAll());
    /* Alchimiste : brasser une potion de soin et un Élixir de force */
    await st(page, 'alchemy', 'recipes');
    const al0 = await page.evaluate(() => { Object.assign(S.mats, {herb: 200, wood: 200}); S.pots = {luck: 1, garde: 1}; S.inv.dsoin = 0; S.inv.gsoin = 0; save(); Village.refresh(); return goldN(); });
    const brew = async (id, get, want) => { await page.locator(`#vlst [data-act="vl-alsel"][data-id="${id}"]`).click(); await page.locator(`#vlst [data-act="vl-brew"][data-id="${id}"]`).click(); await page.waitForFunction(([g, k, w]) => (g === 'inv' ? invN(k) : potN(k)) === w && !document.querySelector('.albox.go'), [get, id, want]); };
    await brew('dsoin', 'inv', 1); await brew('dsoin', 'inv', 2); await brew('luck', 'pot', 2);
    assert.deepEqual(await page.evaluate(() => [S.mats.herb, S.mats.wood]), [184, 190], 'herbes et bois payés');
    /* 12.265.0 : six potions du Puits, plus de fusion ni d'Élixir de force */
    assert.equal(await page.locator('#vlst [data-act="vl-alsel"][data-id="force"]').count(), 0);
    assert.equal(await page.locator('#vlst [data-act="vl-almode"]').count(), 0, 'plus d’onglet Fusion');
    await page.locator('#vlst [data-act="vl-alsel"][data-id="gardien"]').click(); assert.equal(await page.locator('#vlst [data-act="vl-brew"]').isDisabled(), true, 'Potion de pureté : niveau 5');
    assert.match(await page.locator('#vlst .alinf').textContent(), /Élixir du gardien.*dé des coffres/s, '12.275.0 : retourné au dé des coffres');
    await brew('garde', 'pot', 2); await brew('fortune', 'inv', 1);
    assert.deepEqual(await page.evaluate(() => [invN('dsoin'), potN('luck'), potN('garde'), invN('fortune'), goldN()]), [2, 2, 2, 1, al0], 'potions brassées, Or intact');
    assert.deepEqual(await page.evaluate(() => puitsPots().map(x => x.z).sort()), ['fortune', 'main', 'soin', 'souffle'], 'elles sont proposées avant une run du Puits');
    assert.deepEqual(await page.evaluate(() => { const was = JSON.stringify(S.pots); S.pots = {big: 1, gardien: 1}; const z = puitsPots().map(x => x.z); S.pots = JSON.parse(was); return [z.includes('fureur'), z.includes('pure'), POT.big.b, POT.gardien.g]; }), [false, false, 3, 1], '12.275.0 : Fureur et Pureté retirées du Puits, retour au dé des coffres');
    assert.deepEqual(await page.evaluate(() => { const was = JSON.stringify([S.inv, S.pots, S.forceN, S.gold, S.v2]); S.v2.pot264 = 0; Object.assign(S.inv, {gsoin: 1, rincense: 2, echo: 1, incense: 0}); S.forceN = 2; const g = S.gold, d = invN('dsoin'); potMigrate(); const out = [invN('dsoin') - d, invN('incense'), invN('gsoin'), invN('rincense'), invN('echo'), S.forceN, S.gold - g]; [S.inv, S.pots, S.forceN, S.gold, S.v2] = JSON.parse(was); save(); return out; }), [2, 4, 0, 0, 0, 0, 55], 'potions retirées : rendues une seule fois');
    /* Barnabé ne vend rien sans prix */
    assert.ok(await page.evaluate(() => shopWeek().items.every(x => x.p > 0)));
    /* Sanctuaire : bénédiction de 24 h, Pierre d'âme */
    await st(page, 'sanctuary', 'blessings');
    await page.locator('#vlst [data-act="vl-bless"][data-id="forge"]').click();
    assert.equal(await page.evaluate(() => RuneliftV2.blessOn(S)), 'forge');
    assert.match(await page.locator('#vlst').textContent(), /Active · (4[78]|2[34]) h/);
    /* 12.261.0 : le Cercle rituel est rouvert (les malédictions ont un malus dans le Puits, la purification les retire) */
    assert.ok(await page.evaluate(() => { closeAll(); Village.open('sanctuary'); return document.querySelectorAll('#app [data-k="ritual"]').length; }) >= 1);
    assert.equal(await page.evaluate(() => { const id = 'tcu' + Date.now(), A = RuneliftV2.ARMORS || Object.keys(RuneliftV2.GEAR || {}).filter(k => RuneliftV2.GEAR[k].slot === 'armor'); S.inv.armors = S.inv.armors || {}; S.inv.armors[id] = {k: A[0], r: 2, il: 3, lv: 0, cu: ['chaines', 1]}; S.gold = goldN() + 500; matAdd('herb', 50); save(); return Gear.fxLines(S.inv.armors[id]).some(l => /Maudit|Cursed/.test(l)) ? 1 : 0; }), 1);
    await st(page, 'sanctuary', 'ritual');
    await page.locator('#vlst [data-act="vl-purify"]').first().click();
    await page.locator('[data-askc="1"]').click(); await page.waitForTimeout(300);
    assert.equal(await page.evaluate(() => Object.values(S.inv.armors).filter(x => x && x.cu).length), 0, 'la purification retire la malédiction');
    /* Refuge : changer de familier */
    await st(page, 'refuge', 'familiars');
    await page.locator('#vlst [data-act="vl-fam"][data-k="panda"]').click();
    assert.equal(await page.evaluate(() => compSt().act), 'panda');
    /* Phase 4 : Autel d'éveil (niveau 10 → jeune), cérémonie, plafond levé */
    await page.evaluate(() => { const L = RuneliftV2.famSync(S).list; Object.values(L).forEach(f => { f.xp = RuneliftV2.famXpAt(10); f.ev = 0; }); S.mats.herb = 500; S.gold = 5000; save(); });
    await st(page, 'refuge', 'ritual');
    await page.locator('#vlst [data-act="vl-evo"][data-k="panda"]').click();
    await page.locator('#famevo .fevo1').waitFor();
    assert.deepEqual(await page.evaluate(() => [RuneliftV2.famOf(S, 'panda').ev, RuneliftV2.famOf(S, 'panda').cap, compOf().st]), [1, 20, 1]);
    await page.evaluate(() => closeAll());
    /* 12.41.0 : la Guilde vit dans le Monument (5 postes) ; sans guilde, la Table de guerre propose de créer ou rejoindre */
    await st(page, 'monument', 'war');
    await page.locator('#vlst [data-act="gld-new"]').waitFor();
    await page.evaluate(() => closeAll());
    await st(page, 'monument', 'altar');
    await page.locator('#vlst [data-act="r11-rules"]').first().waitFor();
    await page.evaluate(() => closeAll());
    await st(page, 'monument', 'stele');
    await page.locator('#vlst [data-act="r11-rules"]').waitFor();
    await page.evaluate(() => closeAll());

    /* 5. Effets ailleurs : plafond de la Forge, Donjon, raid */
    const fx = await page.evaluate(() => {
      S.village.forge = 1; S.gold = 9000; S.mats.ore = 900; const cap1 = fgCap();
      const x = RuneliftV2.itemsOf(S).find(y => y.slot === 'weapon'); x.it.lv = 4;
      fakeAct('gr-up', {id: x.id}); closeAll();
      return {cap1, blocked: x.it.lv === 4};
    });
    assert.deepEqual(fx, {cap1: 4, blocked: true}, 'Forge niveau 1 : pas au-delà de +4');

    /* 6. Mode sans aventure : pas d'onglet Village */
    await page.evaluate(() => { S.settings.game = false; renderChrome(); });
    assert.equal(await page.locator('nav [data-tab="village"]').count(), 0);
    await page.evaluate(() => { S.settings.game = true; renderChrome(); });
    assert.deepEqual(errors, []);
    await page.close();

    /* 7. Anglais : tout passe par T() */
    const en = await page0(browser, {house: 1, forge: 0, alchemy: 2, refuge: 1, sanctuary: 1, runes: 1, monument: 1}, 'en');
    await en.page.evaluate(() => { S.village.forge = 0; setRoot('village'); render(); });
    assert.match(await en.page.locator('#app .vlmap').textContent(), /MonumentLv\. 1.*Forge.*Build.*HouseLv\. 1/s);
    await en.page.evaluate(() => { S.village.forge = 1; render(); });
    for (const id of ['house', 'forge', 'alchemy', 'runes', 'sanctuary', 'refuge', 'monument', 'barnabe']) {
      if (id === 'barnabe') { await en.page.evaluate(() => { closeAll(); setRoot('village'); render(); }); await en.page.locator('#app .vlpin[data-id="barnabe"]').click(); await en.page.locator('#app .intw').waitFor(); }
      else await open(en.page, id);
      let txt = await en.page.locator('#app').textContent() + await en.page.locator('header').textContent();
      for (const k of await en.page.evaluate(b => Interiors.posts(b).filter(x => !x.fn && Interiors.open(b, x.k)).map(x => x.k), id)) { await st(en.page, id, k); txt += await en.page.locator('#vlst').textContent(); }
      assert.doesNotMatch(txt, /\b(Niveau|Améliorer|Construire|Recettes|Bénédiction|Tes familiers|Équipement|Étal|Enclume|Coffre|Établi)\b/, id);
    }
    assert.deepEqual(en.errors, []);
    console.log('Village : carte 9:16, niveaux 0 à 5, construction animée, prérequis, 7 intérieurs (achat, amélioration, recyclage, builds, Runes, potions, bénédiction, familier, guilde), plafond de la Forge, anglais');
    /* 12.123.0 : Coffre de la Maison : tout l'inventaire, cadenas, vente en lot, destruction en lot, potions et Gemmes vendues */
    for (const size of [{width: 390, height: 844}, {width: 752, height: 835}]) {
      const c = await page0(browser, {house: 1, forge: 2}); const P = c.page; await P.setViewportSize(size);
      await P.evaluate(() => { S.history.length = 3; const w = {}, a = {}, r = {}; ['heavy', 'daggers', 'spear', 'bow', 'staff', 'shield'].forEach((t, i) => { w['w' + i] = RuneliftV2.rollItem(Math.random, {slot: 'weapon', type: t, il: 10 + i, weights: [i < 2 ? 1 : 0, 0, i > 1 && i < 5 ? 1 : 0, 0, i === 5 ? 1 : 0]}); });
        ['cuir'].forEach((k, i) => { a['a' + i] = {k, r: i, il: 8, lv: 0}; a.a9 = {k, r: 1, il: 12, lv: 2}; }); r.r0 = RuneliftV2.rollItem(Math.random, {slot: 'ring', il: 9, weights: [1, 0, 0, 0, 0]}); r.r1 = RuneliftV2.rollItem(Math.random, {slot: 'ring', il: 9, weights: [0, 0, 1, 0, 0]});
        const I = invSt(); I.weapons = w; I.armors = a; I.rings = r; I.equipped = {weapon: 'w0', armor: '', ring: ''}; I.presets = {p1: {w: '', a: 'a9', r: ''}}; I.rune_crit = 3; I.rune_burn_3 = 1; I.incense = 2; I.dsoin = 1; S.pots = {luck: 4, big: 1}; S.forceN = 1; medGold(); /* médailles payées tout de suite, pas pendant le test */ save(); });
      await st(P, 'house', 'storage');
      const tiles = () => P.evaluate(() => [...document.querySelectorAll('#cfbox .cfi')].map(x => x.dataset.k));
      let L = await tiles();
      for (const k of ['g:w0', 'g:w5', 'g:a0', 'g:r1', 'p:luck', 'p:force', 'p:incense', 'p:dsoin', 'r:crit', 'r:burn_3', 'm:ore', 'm:herb']) assert.ok(L.includes(k), k);
      assert.ok(await P.evaluate(() => { const s = document.querySelector('#vlst'); return s.scrollWidth <= s.clientWidth; }), 'rien ne dépasse');
      if (process.env.SHOT2) await P.screenshot({path: `${process.env.SHOT2}${size.width}-a.png`});
      /* 12.123.2 : même hauteur dans tous les onglets, en mode Choisir aussi */
      const hs = []; const hgt = () => P.evaluate(() => Math.round(document.querySelector('#vlst').getBoundingClientRect().height));
      for (const k of ['gear', 'pot', 'gem', 'mat', 'all']) { await P.locator(`[data-act="gr-cftab"][data-k="${k}"]`).click(); hs.push(await hgt()); }
      await P.locator('[data-act="gr-cfpick"]').click(); await P.locator('[data-act="gr-cftab"][data-k="gem"]').click(); hs.push(await hgt());
      assert.ok(await P.evaluate(() => Math.abs(document.querySelector('.cfft').getBoundingClientRect().bottom - document.querySelector('#vlst').getBoundingClientRect().bottom) <= 2), 'barre collée en bas');
      if (process.env.SHOT2) await P.screenshot({path: `${process.env.SHOT2}${size.width}-d.png`});
      await P.locator('[data-act="gr-cftab"][data-k="all"]').click(); await P.locator('[data-act="gr-cfpick"]').click(); assert.equal(new Set(hs).size, 1, 'hauteurs ' + hs);
      /* cadenas depuis la fiche */
      await P.locator('#cfbox [data-k="g:w1"]').click(); await P.locator('#gearit [data-act="gr-lock"]').click();
      assert.deepEqual(await P.evaluate(() => [S.inv.weapons.w1.lk, document.querySelectorAll('#gearit [data-act="gr-sell"], #gearit [data-act="gr-recy"]').length]), [1, 0]);
      if (process.env.SHOT2) await P.screenshot({path: `${process.env.SHOT2}${size.width}-b.png`});
      await P.locator('#gearit [data-act="close"]').click();
      /* choisir : porté, verrouillé et build refusés */
      await P.locator('[data-act="gr-cfpick"]').click();
      for (const k of ['g:w0', 'g:w1', 'g:a9']) await P.locator(`#cfbox [data-k="${k}"]`).click();
      assert.equal(await P.locator('#cfbox .cfi.on').count(), 0);
      await P.locator('[data-act="gr-cfcom"]').click(); assert.deepEqual(await P.evaluate(() => [...document.querySelectorAll('#cfbox .cfi.on')].map(x => x.dataset.k).sort()), ['g:a0', 'g:r0']);
      await P.locator('#cfbox .cfi[data-k="p:luck"]').click(); await P.locator('#cfbox .cfi[data-k="r:crit"]').click();
      await P.locator('.cfqs [data-k="p:luck"][data-d="1"]').click(); await P.locator('.cfqs [data-k="p:luck"][data-d="1"]').click(); await P.locator('.cfqs [data-k="p:luck"][data-d="-1"]').click(); await P.locator('.cfqs [data-k="r:crit"][data-d="0"]').click();
      if (process.env.SHOT2) { await P.waitForTimeout(300); await P.screenshot({path: `${process.env.SHOT2}${size.width}-c.png`}); }
      const want = await P.evaluate(() => goldN() + RuneliftV2.sellValue(S.inv.armors.a0) + RuneliftV2.sellValue(S.inv.rings.r0) + 2 * RuneliftV2.POT_SELL.luck + 3 * RuneliftV2.GEM_SELL[0]);
      await P.locator('[data-act="gr-cfsell"]').click(); await P.locator('[data-askc="1"]').click(); await P.waitForFunction(g => goldN() === g, want);
      assert.deepEqual(await P.evaluate(() => [S.inv.armors.a0, S.inv.rings.r0, potN('luck'), S.inv.rune_crit, !!S.inv.armors.a9, !!S.inv.weapons.w1, document.querySelectorAll('.cfft').length]), [undefined, undefined, 2, 0, true, true, 0]);
      /* fiche : choisir combien en vendre */
      await P.locator('#cfbox [data-k="p:luck"]').click(); await P.locator('#gearcf [data-act="gr-cfsq"][data-d="1"]').click(); assert.match(await P.locator('#gearcf [data-act="gr-cfs1"]').textContent(), /Vendre 2/); await P.locator('#gearcf [data-d="-1"]').click();
      if (process.env.SHOT2) await P.screenshot({path: `${process.env.SHOT2}${size.width}-e.png`});
      await P.locator('#gearcf [data-act="gr-cfs1"]').click(); await P.locator('[data-askc="1"]').click(); await P.waitForFunction(() => potN('luck') === 1); await P.locator('#gearcf [data-act="close"]').click();
      /* détruire en lot contre des matériaux */
      const m0 = await P.evaluate(() => S.mats.ore + S.mats.wood + S.mats.herb);
      await P.locator('[data-act="gr-cfpick"]').click(); await P.locator('#cfbox [data-k="g:w2"]').click(); await P.locator('#cfbox [data-k="g:r1"]').click();
      await P.locator('[data-act="gr-cfrecy"]').click(); await P.locator('[data-askc="1"]').click(); await P.waitForFunction(() => !S.inv.weapons.w2 && !S.inv.rings.r1);
      assert.ok(await P.evaluate(() => S.mats.ore + S.mats.wood + S.mats.herb) > m0);
      /* potion : utiliser, vendre ; la fiche se ferme quand il n'y en a plus */
      await P.locator('#cfbox [data-k="p:incense"]').click(); await P.locator('#gearcf [data-act="inv-use"]').click(); assert.equal(await P.evaluate(() => invN('incense')), 1);
      await P.locator('#gearcf [data-act="gr-cfs1"]').click(); await P.locator('[data-askc="1"]').click(); await P.waitForFunction(() => invN('incense') === 0 && !document.getElementById('gearcf'));
      assert.ok(!(await tiles()).includes('p:incense'));
      await P.locator('#cfbox [data-k="m:ore"]').click(); await P.waitForFunction(() => document.querySelectorAll('.modal').length === 2);
      assert.deepEqual(c.errors, []); await P.close();
    }
    /* 12.122.0 : téléphone pliant ouvert : carte sur toute la largeur, départ en bas, défilement jusqu'au Monument, position gardée après un rendu ; replié : carte fixe */
    {
      const f = await page0(browser, {house: 1, forge: 1}); const P = f.page;
      const m = () => P.evaluate(() => { const z = document.querySelector('#app .vlscr'); return {w: z.clientWidth, bas: Math.round(z.scrollHeight - z.clientHeight - z.scrollTop), haut: Math.round(z.scrollTop), mon: document.querySelector('#app .vlpin[data-id="monument"]').getBoundingClientRect().top - z.getBoundingClientRect().top}; });
      await P.evaluate(() => { setRoot('village'); render(); }); await P.waitForTimeout(300);
      assert.equal((await m()).haut, 0);
      await P.setViewportSize({width: 752, height: 835}); await P.waitForTimeout(400);
      let z = await m(); assert.equal(z.w, 752, 'toute la largeur'); assert.ok(z.bas <= 1 && z.haut > 300 && z.mon < 0, 'départ en bas');
      await P.evaluate(() => { const t = document.getElementById('tour'); if (t) t.remove(); closeAll(); }); await P.mouse.move(370, 500); await P.mouse.wheel(0, -3000); await P.waitForTimeout(400);
      z = await m(); assert.equal(z.haut, 0); assert.ok(z.mon > 0, 'le Monument est accessible');
      await P.evaluate(() => render()); await P.waitForTimeout(300); assert.ok((await m()).haut <= 1, 'position gardée après un rendu');
      await P.screenshot({path: process.env.SHOT || undefined});
      await P.locator('#app .vlhit[data-id="sanctuary"]').click(); await P.waitForSelector('.modal');
      await P.evaluate(() => closeAll()); await P.setViewportSize({width: 390, height: 844}); await P.waitForTimeout(400); assert.equal((await m()).haut, 0, 'replié : carte fixe');
      assert.deepEqual(f.errors, []); await P.close();
    }
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exit(1); });
