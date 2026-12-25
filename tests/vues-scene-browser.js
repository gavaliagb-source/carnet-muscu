const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {APP_VERSION} = require('../runelift-config');
/* 25 déc. 2026 (demande du propriétaire : « tout aussi beau ») : les écrans du jeu ouverts depuis un poste du Village (Mur des trophées, Miroir, Grimoire,
   Classements) portent en tête la scène de ce poste et ses cartes en parchemin (vueDecor, src/js/village/decor.js). Les écrans où on joue (chat, raid), le Grimoire (un livre plein écran) et
   ceux du carnet n'en ont pas. Rien ne dépasse sur un petit téléphone ni sur un écran déplié. Usage : node tests/vues-scene-browser.js http://localhost:8770/ */
const BASE = process.argv[2] || 'http://localhost:8770/';
const ex = (name, w, r) => ({name, sets: Array.from({length: 4}, () => ({w: String(w), r: String(r)}))});
(async () => {
  const browser = await chromium.launch(), errors = [], now = new Date(2026, 11, 20, 13);
  const H = []; for (let d = 40; d >= 1; d -= 2) { const t = new Date(now - d * 864e5); H.push({id: 'p' + d, date: t.toISOString(), routineName: 'A', duration: 50, exercises: [ex('Squat (Barre)', 225, 5), ex('Rowing (Barre)', 135, 8)]}); }
  const ctx = await browser.newContext({viewport: {width: 390, height: 844}, locale: 'fr-CA', reducedMotion: 'reduce', serviceWorkers: 'block'}), p = await ctx.newPage();
  p.on('pageerror', e => errors.push(e.message)); p.setDefaultTimeout(8000); await p.route(/^https:/, r => r.abort());
  await p.addInitScript(([h, v]) => { if (!localStorage.getItem('carnet-muscu-v1')) localStorage.setItem('carnet-muscu-v1', JSON.stringify({routines: [], history: h, gold: 300, ecoSeen: 1, goldVet: 1, eco2: {t: '2026-01-01T00:00:00Z', med: []}, settings: {onboarded: true, game: true, lang: 'fr', unit: 'lb', seenVer: v, newsDay: '2099-01-01', obAsk: true, guideOff: 1, tour: {main: 1, wo: 1}, name: 'Alex Test', sfx: false, lbOn: true}})); }, [H, APP_VERSION]);
  await p.goto(BASE); await p.waitForFunction(() => window.rlBoot && typeof vueDecor === 'function'); await p.evaluate(() => { try { obClose(); } catch (e) {} closeAll(); try { pclSwitch('g'); } catch (e) {} /* une classe : Mon personnage et l'Armurerie montrent tout leur contenu */ });
  await p.waitForFunction(() => Interiors.ART.house && Interiors.ART.monument); /* la liste des intérieurs est arrivée */
  const voir = v => p.evaluate(v => { closeAll(); setRoot('village'); go(v); const a = document.getElementById('app'), sc = a.querySelector('.vparch>.vsc .ensc.poste'), bg = sc && sc.querySelector('.pobg');
    return {v, scene: !!sc, haut: sc ? Math.round(sc.getBoundingClientRect().height) : 0, fond: bg ? bg.style.backgroundImage : '', cadre: sc ? /--z:\d+%/.test(sc.getAttribute('style') || '') : false, texte: sc ? (sc.querySelector('.pod') || {}).textContent || '' : '',
      premier: a.firstElementChild ? a.firstElementChild.className : '', large: document.documentElement.scrollWidth > innerWidth + 1, skin: document.body.classList.contains('gmskin')}; }, v);
  /* 1. Chaque écran venu d'un poste a sa scène : la bonne pièce, cadrée, avec sa légende, en tête de l'écran */
  for (const [v, img] of [['trophies', 'house'], ['medals', 'house'], ['shadows', 'house'], ['bestiary', 'house'], ['garmory', 'house'], ['ghero', 'house'], ['ranks', 'monument'], ['gleague', 'monument'], ['gseason', 'monument'], ['world', 'monument']]) {
    const r = await voir(v); assert.ok(r.scene && r.haut > 150 && r.cadre && r.skin, JSON.stringify(r)); assert.match(r.fond, new RegExp('interiors/' + img), v); assert.ok(r.texte.length > 8, v + ' : légende'); assert.equal(r.premier, 'vparch', v); assert.equal(r.large, false, v + ' : rien ne dépasse');
    /* tout reste atteignable : une fois en bas de la page, aucun bouton ne reste caché sous la barre du bas (le Grimoire, un livre plein écran, y perdait son pied : il n'a donc pas de scène) */
    await p.evaluate(() => window.scrollTo({top: 1e6, behavior: 'instant'})); await p.waitForTimeout(120);
    const bas = await p.evaluate(() => { const n = document.getElementById('nav').getBoundingClientRect().top, L = [...document.querySelectorAll('#app button, #app a, #app input, #app select')].map(e => e.getBoundingClientRect()).filter(b => b.width > 0 && b.height > 0 && b.bottom + scrollY <= document.documentElement.scrollHeight + 1); /* plus bas que la page = replié dans une liste fermée, pas un bouton perdu */ return {n: Math.round(n), pire: Math.round(Math.max(0, ...L.map(b => b.bottom))), pad: getComputedStyle(document.getElementById('app')).paddingBottom, y: Math.round(scrollY), h: document.documentElement.scrollHeight}; });
    assert.ok(bas.pire <= bas.n + 1, v + ' : un bouton reste sous la barre du bas ' + JSON.stringify(bas)); await p.evaluate(() => window.scrollTo({top: 0, behavior: 'instant'}));
  }
  /* 2. Le Miroir montre le héros et son prénom dans la scène ; l'image est chargée */
  await p.evaluate(() => { closeAll(); setRoot('village'); go('ghero'); }); await p.waitForFunction(() => { const m = document.querySelector('.vsc .pomoi'); return m && m.complete; });
  assert.deepEqual(await p.evaluate(() => { const m = document.querySelector('.vsc .pomoi'); return [m.naturalWidth > 0, document.querySelector('.vsc .ponm').textContent]; }), [true, 'Alex']);
  /* 3. Les écrans où on joue, le Passe de saison (il a sa propre scène) et le carnet restent comme ils étaient */
  for (const v of ['gchat', 'graid', 'gquests', 'guild', 'grim']) { const r = await voir(v); assert.equal(r.scene, false, v); }
  assert.equal(await p.evaluate(() => { closeAll(); setRoot('profile'); render(); return !!document.querySelector('.vparch') || vueDecor('profile', 'x') !== 'x' || vueDecor('stats', 'x') !== 'x'; }), false, 'carnet sans scène');
  /* 4. Sans le jeu : aucune scène, même si on ouvre l'écran */
  assert.equal(await p.evaluate(() => { S.settings.game = false; const r = vueDecor('trophies', '<p>x</p>'); S.settings.game = true; return r; }), '<p>x</p>');
  /* 5. Petit téléphone et écran déplié : rien ne dépasse */
  for (const w of [320, 884]) { await p.setViewportSize({width: w, height: 800}); for (const v of ['trophies', 'ghero', 'ranks']) { const r = await voir(v); assert.ok(r.scene, v + ' ' + w); assert.equal(r.large, false, v + ' à ' + w + ' px');
      assert.equal(await p.evaluate(() => [...document.querySelectorAll('.vsc, .vsc .ensc')].some(e => { const b = e.getBoundingClientRect(); return b.left < -1 || b.right > innerWidth + 1; })), false, v + ' : scène dans l’écran à ' + w + ' px'); } }
  assert.deepEqual(errors, []); await browser.close(); console.log('Écrans du jeu : scène du poste en tête de 10 écrans, tout reste atteignable, héros au Miroir, chat, raid, Grimoire et carnet inchangés, 320 et 884 px : OK');
})().catch(e => { console.error(e); process.exit(1); });
