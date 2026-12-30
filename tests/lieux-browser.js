const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {APP_VERSION} = require('../runelift-config');
/* Lieux autour du Village (25 déc. 2026, src/js/village/lieux.js) : repères sur la carte, visite sans condition, image de la saison et de l'heure, familier parti
   en expédition vu sur place, butin versé une seule fois, retour au Village. Usage : node tests/lieux-browser.js http://localhost:8770/ */
(async () => {
  const b = await chromium.launch(), errors = [], perdues = [];
  const p = await (await b.newContext({viewport: {width: 390, height: 844}, locale: 'fr-CA', timezoneId: 'America/Toronto', reducedMotion: 'reduce', serviceWorkers: 'block'})).newPage(); p.setDefaultTimeout(8000);
  p.on('pageerror', e => errors.push(e.message)); p.on('response', r => { if (r.status() >= 400 && /assets\//.test(r.url())) perdues.push(r.url()); }); await p.route(/^https:/, r => r.abort());
  await p.addInitScript(v => { if (!localStorage.getItem('carnet-muscu-v1')) localStorage.setItem('carnet-muscu-v1', JSON.stringify({routines: [], history: [], gold: 300, ecoSeen: 1, goldVet: 1, eco2: {t: '2026-01-01T00:00:00Z', med: []}, settings: {onboarded: true, game: true, lang: 'fr', unit: 'lb', seenVer: v, newsDay: '2099-01-01', obAsk: true, guideOff: 1, tour: {main: 1, wo: 1, village: 1}, name: 'Test', sfx: false}})); }, APP_VERSION);
  await p.goto(process.argv[2] || 'http://localhost:8770/'); await p.waitForFunction(() => window.rlBoot && typeof LIEUX === 'object');
  await p.evaluate(() => { try { obClose(); } catch (e) {} closeAll(); try { noelVu = 1; } catch (e) {} S.mats = {ore: 0, wood: 0, herb: 0}; S.village = {house: 1, forge: 1, alchemy: 1, runes: 1, sanctuary: 1, refuge: 1, monument: 1}; S.comp = {rz: 1, own: {panda: {h: 0}, lutin: {h: 0}}, act: 'panda'}; S.familiars = {list: {panda: {xp: 0, ev: 0}, lutin: {xp: 0, ev: 0}}}; save(); setRoot('village'); render(); });
  /* 1. Trois repères, lisibles, qui n'en couvrent aucun autre ni le bouton du Donjon, sur trois tailles d'écran, en français et en anglais */
  for (const [w, h] of [[390, 844], [360, 640], [884, 1000]]) for (const lang of ['fr', 'en']) { await p.setViewportSize({width: w, height: h}); await p.evaluate(l => { S.settings.lang = l; render(); }, lang); await p.waitForTimeout(250);
    const r = await p.evaluate(() => { const B = e => e.getBoundingClientRect(), L = [...document.querySelectorAll('.vlpin.lieu')], A = [...document.querySelectorAll('.vlpin, .vlplay')], m = B(document.querySelector('.vlmap')), out = [];
      L.forEach(e => { const a = B(e); if (a.left < m.left || a.right > m.right || a.bottom > m.bottom) out.push('dehors ' + e.textContent); A.forEach(o => { if (o === e || (o.matches('.vlplay') && innerWidth > 600)) return; const c = B(o); if (a.left < c.right && a.right > c.left && a.top < c.bottom && a.bottom > c.top) out.push(e.textContent + ' sur ' + o.textContent); }); }); return {n: L.length, out}; });
    assert.deepEqual(r, {n: 3, out: []}, `${w}×${h} ${lang}`); }
  await p.setViewportSize({width: 390, height: 844}); await p.evaluate(() => { S.settings.lang = 'fr'; render(); });
  /* 2. Les 24 images existent, et le lieu suit le thème de la carte */
  for (const id of ['bois', 'carriere', 'pres']) for (const th of ['day', 'night', 'spring-day', 'spring-night', 'autumn-day', 'autumn-night', 'winter-day', 'winter-night']) {
    const ok = await p.evaluate(async ([id, th]) => { const t0 = Village.theme; Village.theme = () => th; const s = lieuArt(id).s[1]; Village.theme = t0; const m = new Image(); m.src = s; await m.decode(); return m.naturalWidth / m.naturalHeight > 1.7 && s.includes(th.includes('-') ? th : 'summer-' + th); }, [id, th]); assert.equal(ok, true, id + ' ' + th); }
  /* 3. Refuge niveau 1 : on visite quand même ; la fiche dit ce qu'il faut et n'envoie personne */
  await p.click('.vlpin.lieu[data-id="carriere"]'); await p.waitForSelector('.intw[data-b="carriere"] .inpan > img'); assert.equal(await p.locator('.lifam').count(), 0);
  await p.evaluate(() => Interiors.station('carriere', 'trip')); assert.match(await p.textContent('#vlst'), /Refuge niveau 2/); assert.equal(await p.locator('[data-act="in-lg"]').count(), 0);
  /* 4. Refuge niveau 2, séance faite : on choisit qui part, il apparaît sur place et sur la carte ; les autres lieux disent où il est */
  await p.evaluate(() => { closeAll(); S.village.refuge = 2; S.history.push({id: 'a', date: new Date().toISOString(), routineName: 'A', duration: 40, exercises: [{name: 'Squat (Barre)', sets: [{w: '100', r: '5'}]}]}); save(); render(); Interiors.station('carriere', 'trip'); });
  await p.click('#vlst [data-act="in-lw"][data-k="lutin"]'); await p.click('#vlst [data-act="in-lg"]'); await p.waitForSelector('.lifam img'); assert.deepEqual(await p.evaluate(() => [S.expe.to, S.expe.sp, modals.length]), ['ore', 'lutin', 0]);
  await p.click('.lifam'); assert.match(await p.textContent('#vlst'), /De retour dans/); await p.evaluate(() => { closeAll(); setRoot('village'); render(); }); assert.equal(await p.locator('.vlpin.lieu[data-id="carriere"] img').count(), 1);
  await p.evaluate(() => { Village.open('bois'); Interiors.station('bois', 'trip'); }); assert.match(await p.textContent('#vlst'), /Vieille Carrière/); await p.click('#vlst [data-act="in-lv"]'); await p.waitForSelector('.intw[data-b="carriere"] .lifam');
  /* 5. Retour : point rouge sur la carte, l'avis mène au lieu, le butin est versé une seule fois */
  await p.evaluate(() => { S.expe.at -= 5 * 36e5; closeAll(); setRoot('village'); render(); }); assert.equal(await p.locator('.vlpin.lieu[data-id="carriere"] .vldot').count(), 1);
  await p.evaluate(() => { const d = notifByText('Lutin est de retour d’expédition au Refuge'); notifShow(d); }); await p.waitForSelector('.lifam.back'); await p.click('.lifam'); await p.click('#vlst [data-act="in-lt"]');
  await p.waitForFunction(() => !document.querySelector('.lifam')); assert.deepEqual(await p.evaluate(() => { lieuAct('in-lt', {dataset: {}}); return [S.mats.ore, S.mats.wood]; }), [14, 0]);
  /* 6. La mine : on y entre par la Carrière, les cristaux répondent, Sortir ramène à la Carrière */
  await p.evaluate(() => { closeAll(); Interiors.station('carriere', 'mine'); }); await p.waitForFunction(() => { const m = document.querySelector('.intw[data-b="mine"] .inpan > img'); return m && m.naturalWidth > 0; });
  await p.evaluate(() => Interiors.station('mine', 'cristal')); assert.equal(await p.evaluate(() => modals.length), 0); await p.evaluate(() => Interiors.station('mine', 'door')); await p.waitForSelector('.intw[data-b="carriere"]');
  /* 7. Souvenirs : rien avant 3 touches, trouvé une fois, relu ensuite d'une seule touche, exposé au Mur des trophées, gardé quand deux appareils se rejoignent */
  const or0 = await p.evaluate(() => S.gold);
  for (const id of ['bois', 'mine', 'pres']) { await p.evaluate(id => { closeAll(); setRoot('village'); render(); Village.open(id); }, id); const tap = () => p.evaluate(() => document.querySelector('#app [data-act="in-ls"]').click());
    await tap(); await tap(); assert.equal(await p.evaluate(id => souvHas(id) || modals.length > 0, id), false, id); await tap(); await p.waitForSelector('.souv'); await p.waitForFunction(() => document.querySelector('.souv img').naturalWidth > 0);
    await p.evaluate(() => closeAll()); await tap(); assert.equal(await p.locator('.souv').count(), 1, id + ' : relu'); }
  assert.equal(await p.evaluate(() => S.gold), or0, 'aucun gain'); await p.evaluate(() => { closeAll(); go('trophies', {k: 'tro'}); }); assert.match(await p.textContent('.souvw'), /3 \/ 3/);
  assert.deepEqual(await p.evaluate(() => { const C = o => JSON.parse(JSON.stringify(o)), base = C(S), ici = C(S), la = C(S); base.secrets = {}; ici.secrets = {'l-bois': 'x'}; la.secrets = {'l-mine': 'y'}; const r = reconcileAccount(base, ici, la); return Object.keys((r.data || r.value || r).secrets).sort(); }), ['l-bois', 'l-mine']);
  await p.evaluate(() => { closeAll(); setRoot('village'); render(); Village.open('carriere'); });
  /* 7 b. Œufs cachés : la Méduse dans l'eau des Prés, la Larve dans la grue ; trois touches, une seule fois, à toute heure */
  for (const [id, sp] of [['pres', 'fantome'], ['carriere', 'parasite']]) { await p.evaluate(([id, sp]) => { closeAll(); delete S.comp.own[sp]; setRoot('village'); render(); Village.open(id); }, [id, sp]); const tap = () => p.evaluate(() => document.querySelector('#app [data-act="in-lo"]').click());
    await tap(); await tap(); assert.equal(await p.evaluate(() => modals.length), 0, id); await tap(); await p.waitForSelector('[data-act="in-lp"]'); assert.equal(await p.evaluate(async sp => (await fetch(compEgg(sp))).ok, sp), true); await p.click('[data-act="in-lp"]');
    assert.deepEqual(await p.evaluate(sp => [!!S.comp.own[sp], S.comp.act], sp), [true, sp]); await p.evaluate(id => { closeAll(); document.querySelectorAll('.evo, .compevo').forEach(x => x.remove()); setRoot('village'); render(); Village.open(id); }, id); assert.equal(await p.locator('[data-act="in-lo"]').count(), 0, id + ' : une seule fois'); }
  assert.equal(await p.evaluate(() => typeof ghostNight), 'undefined', 'plus d’heure de la nuit'); await p.evaluate(() => { closeAll(); setRoot('village'); render(); Village.open('carriere'); });
  /* 8. L'arche ramène au Village */
  await p.evaluate(() => { closeAll(); Interiors.station('carriere', 'door'); }); assert.equal(await p.evaluate(() => cur().v), 'village');
  assert.deepEqual(perdues, []); assert.deepEqual(errors, []); await b.close(); console.log('Lieux : 3 repères, 24 images, visite libre, familier sur place, butin versé une fois, avis et retour, mine, 3 souvenirs : OK');
})().catch(e => { console.error(e); process.exit(1); });
