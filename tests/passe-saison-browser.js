const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {APP_VERSION} = require('../runelift-config');

/* 24 déc. 2026 : Passe de saison (passe-saison.js). Un mois de janvier 2027 rejoué jour par jour : les niveaux montent avec l'XP du boss final,
   chaque niveau est payé une seule fois (rechargement, écran rouvert, clé d'Or effacée), Clés au-delà du maximum changées en Or, coffres créés,
   et l'écran s'ouvre sans erreur (téléphone et écran déplié). Usage : node tests/passe-saison-browser.js http://localhost:8770/ */
const BASE = process.argv[2] || 'http://localhost:8770/';
const ex = (name, w, r, n = 4) => ({name, sets: Array.from({length: n}, () => ({w: String(w), r: String(r)}))});
const at = (d, h = 17) => new Date(2027, 0, d, h).toISOString();
const LIFT = i => i % 2 ? [ex('Squat (Barre)', 225, 5), ex('Presse à Cuisses', 300, 10)] : [ex('Développé Couché (Barre)', 185, 6), ex('Rowing (Barre)', 135, 8)];

(async () => {
  const browser = await chromium.launch(), errors = [];
  const past = per => { const H = []; for (let d = -44, i = 0; d <= 0; d++) if ((d + 98) % 7 < per) H.push({id: 'p' + d, date: at(d), routineName: 'A', duration: 50, exercises: LIFT(i++)}); return H; };
  const ctx = await browser.newContext({viewport: {width: 390, height: 844}, locale: 'fr-CA', timezoneId: 'America/Toronto', reducedMotion: 'reduce', serviceWorkers: 'block'}), p = await ctx.newPage();
  p.on('pageerror', e => errors.push(e.message)); p.setDefaultTimeout(8000); await p.route(/^https:/, r => r.abort()); await p.clock.setSystemTime(new Date(at(1, 9)));
  await p.addInitScript(([s, v]) => { if (!localStorage.getItem('carnet-muscu-v1')) localStorage.setItem('carnet-muscu-v1', JSON.stringify({routines: [], gold: 500, ecoSeen: 1, goldVet: 1, eco2: {t: '2026-01-01T00:00:00Z', med: []}, ...s, settings: {onboarded: true, game: true, lang: 'fr', unit: 'lb', seenVer: v, newsDay: '2099-01-01', obAsk: true, guideOff: 1, tour: {main: 1, wo: 1}, name: 'Test', sfx: false}})); }, [{history: past(4)}, APP_VERSION]);
  await p.goto(BASE); await p.waitForFunction(() => typeof psView === 'function' && window.rlBoot); await p.evaluate(() => { try { obClose(); } catch (e) {} closeAll(); });
  const day = async (d, exs) => { await p.clock.setSystemTime(new Date(at(d, 18))); return p.evaluate(([d, exs, date]) => { if (exs) S.history.push({id: 'j' + d + S.history.length, date, routineName: 'A', duration: 50, exercises: exs}); RC = {}; DV++; trkSync(); const t = trk(); return {lv: psLv(t), sp: S.bossX[t.k].sp || 0, pts: t.pts, hp: t.hp, gold: S.gold, keys: RogueUI._state().keys, ch: (S.chests || []).filter(c => /^sp/.test(c.id)).length, mats: {...S.mats}}; }, [d, exs, at(d)]); };

  /* 1. Les niveaux suivent l'XP et sont payés au fur et à mesure */
  let r = await day(1), last = r, i = 0, seen = new Set();
  assert.equal(r.lv, 0); assert.equal(r.sp, 0);
  for (let d = 1; d <= 20; d++) {
    r = (d - 1) % 7 < 4 ? await day(d, LIFT(i++)) : await day(d);
    assert.equal(r.lv, Math.min(9, Math.floor(r.pts / (r.hp / 10))), 'niveau = XP / pas, jour ' + d);
    assert.equal(r.sp, r.lv, 'tout niveau atteint est payé, jour ' + d); assert.ok(r.lv >= last.lv, 'le niveau ne recule pas');
    seen.add(r.lv); last = r;
  }
  assert.ok(r.lv >= 4, 'au 20, un joueur régulier a passé au moins 4 niveaux : ' + r.lv);
  assert.ok(r.ch >= 1, 'coffre du niveau 4 créé');

  /* 2. Jamais payé deux fois : rechargement, écran rouvert, clé d'Or effacée (vieille clé retirée par le ménage de S.gk) */
  const before = await p.evaluate(() => ({g: S.gold, k: RogueUI._state().keys, c: S.chests.length, gk: {...S.gk}}));
  await p.evaluate(() => saveLocalNow()); /* sous l'horloge simulée, setTimeout rend parfois 0 : l'écriture différée ne serait pas rattrapée au départ de la page (jamais dans un vrai navigateur) */
  await p.reload(); await p.waitForFunction(() => typeof psView === 'function' && window.rlBoot); await p.evaluate(() => { try { obClose(); } catch (e) {} closeAll(); });
  await p.evaluate(() => { setRoot('guild'); go('gquests'); }); await p.waitForSelector('.sptrack .spn');
  await p.evaluate(() => { Object.keys(S.gk).filter(k => /^sp/.test(k)).forEach(k => delete S.gk[k]); RC = {}; psSync(); render(); });
  const after = await p.evaluate(() => ({g: S.gold, k: RogueUI._state().keys, c: S.chests.length, gk: {...S.gk}}));
  const neu = Object.keys(after.gk).filter(k => !(k in before.gk)), sp = neu.filter(k => /^sp/.test(k));
  assert.deepEqual(sp, [], 'aucun niveau repayé'); assert.equal(after.k, before.k); assert.equal(after.c, before.c);
  assert.equal(after.g - before.g, neu.reduce((a, k) => a + (+after.gk[k] || 0), 0), 'seul l’Or d’autres sources (' + neu.join(', ') + ') a été ajouté');

  /* 3. Clés au-delà du maximum : changées en Or */
  const kk = await p.evaluate(() => { const G = RogueUI._state(); G.keys = RogueUI.KEY_MAX; const t = trk(), x = S.bossX[t.k], k = t.k; x.sp = 5; delete S.gk['sp' + k + '-6']; const g = S.gold; psPay(k, 6); return {keys: G.keys, gain: S.gold - g}; });
  assert.equal(kk.keys, 5, 'pas plus que le maximum'); assert.equal(kk.gain, 30, 'la clé de trop devient 30 Or');

  /* 4. L'écran : niveau, piste de 10, façons de gagner de l'XP ; téléphone et écran déplié */
  await p.evaluate(() => { RC = {}; render(); });
  const v = await p.evaluate(() => ({n: document.querySelectorAll('.sptrack .spn').length, cur: document.querySelectorAll('.spn.cur').length, ways: document.querySelectorAll('.spw').length, lv: document.querySelector('.splv b').textContent, title: document.querySelector('header h1, .ttl, #title')?.textContent || document.title, over: document.documentElement.scrollWidth > innerWidth + 1}));
  assert.equal(v.n, 10); assert.equal(v.cur, 1, 'un seul niveau en cours'); assert.equal(v.ways, 4); assert.equal(v.over, false, 'rien ne dépasse sur le côté');
  /* 25 déc. 2026 (demande du propriétaire) : même habillage que les postes du Village. La scène du Monument est là avec le boss du mois dedans,
     chaque dessin de la piste est chargé (pièce, clé, coffres, boss), et la piste se lit sur un petit téléphone sans rien faire dépasser */
  await p.waitForFunction(() => [...document.querySelectorAll('.sppass img')].every(m => m.complete));
  const deco = await p.evaluate(() => { const sc = document.querySelector('.sphero .spsc'), bg = sc && sc.querySelector('.pobg'), boss = sc && sc.querySelector('.poboss');
    return {scene: !!sc && sc.getBoundingClientRect().height > 150, fond: !!bg && /monument\.webp/.test(bg.style.backgroundImage), cadre: !!sc && /--z:\d+%/.test(sc.getAttribute('style') || ''), boss: !!boss && boss.naturalWidth > 0, nom: (sc.querySelector('.ponm') || {}).textContent || '',
      casses: [...document.querySelectorAll('.sppass img')].filter(m => !m.naturalWidth).map(m => m.getAttribute('src')), med: document.querySelectorAll('.sptrack .spmed').length, clef: !!document.querySelector('.spmed img[src="shop/cle.webp"]'), coffre: !!document.querySelector('.spmed .chimg'), verrous: document.querySelectorAll('.spn.lk .spck.lk').length + document.querySelectorAll('.spn.got .spck').length}; });
  assert.equal(deco.scene && deco.fond && deco.cadre && deco.boss, true, JSON.stringify(deco)); assert.ok(deco.nom.length > 3, 'nom du boss dans la scène'); assert.deepEqual(deco.casses, []); assert.equal(deco.med, 10); assert.equal(deco.clef && deco.coffre, true); assert.equal(deco.verrous, 9 - 0 - (v.cur ? 1 : 0), 'chaque niveau fait ou verrouillé a sa pastille');
  await p.setViewportSize({width: 320, height: 700}); await p.evaluate(() => render()); await p.waitForTimeout(200);
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1 || [...document.querySelectorAll('.sphero, .sphero *')].some(e => e.getBoundingClientRect().right > innerWidth + 1)), false, 'petit téléphone : rien ne dépasse');
  await p.setViewportSize({width: 390, height: 844}); await p.evaluate(() => render()); await p.waitForTimeout(200);
  await p.screenshot({path: '/tmp/passe-390.png', fullPage: true});
  await p.setViewportSize({width: 884, height: 1000}); await p.evaluate(() => render()); await p.waitForTimeout(200);
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1), false, 'écran déplié');
  await p.screenshot({path: '/tmp/passe-884.png'});

  /* 5. Fin du mois : boss final vaincu = niveau 10, récompense au choix toujours offerte */
  r = await day(31, [...LIFT(1), ...LIFT(2)]);
  await p.evaluate(() => { const t = trk(); if (!t.done) { S.bossX[t.k].d3 = {d: new Date().toISOString()}; RC = {}; } render(); });
  const end = await p.evaluate(() => ({lv: psLv(trk()), sp: S.bossX[trk().k].sp, btn: !!document.querySelector('.spn.fin [data-act="trk-rew"]')}));
  assert.equal(end.lv, 10); assert.equal(end.sp, 9, 'niveaux 1 à 9 payés'); assert.ok(end.btn, 'récompense du boss à récupérer depuis la piste');

  /* 6. Anglais */
  await p.evaluate(() => { S.settings.lang = 'en'; applyLang && applyLang(); RC = {}; render(); });
  const en = await p.evaluate(() => document.querySelector('#app').innerText);
  assert.match(en, /Rewards/i); assert.match(en, /Earn XP/i); assert.match(en, /Level 5/i); assert.doesNotMatch(en, /Passe de saison|Gagner de|Récompenses|Niveau/i); /* 25 déc. 2026 : le titre « Season pass » est dans la barre du haut, plus dans la carte */

  assert.deepEqual(errors, []); await browser.close(); console.log('Passe de saison : OK');
})().catch(e => { console.error(e); process.exit(1); });
