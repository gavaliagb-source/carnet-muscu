const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const {chromium} = require('playwright');
const {APP_VERSION} = require('../runelift-config');

/* 12.303.0 : une séance compte 4 h au plus dans les heures ; une petite marche seule ne compte plus dans les médailles de séances (à partir du 24 déc. 2026, rien n'est retiré avant) ; Armurerie sans onglet Coffres ni
   bannières de familiers, leurs récompenses achetables dans leurs onglets. Usage : node tests/medailles-regles-browser.js http://localhost:8770/ */
const BASE = process.argv[2] || 'http://localhost:8770/';
(async () => {
  assert.equal(fs.readdirSync(path.join(__dirname, '../ban')).filter(f => /^bn-cp/.test(f)).length, 0);
  const b = await chromium.launch(), errs = [], p = await (await b.newContext({viewport: {width: 390, height: 844}, locale: 'fr-CA', serviceWorkers: 'block', reducedMotion: 'reduce'})).newPage(); p.on('pageerror', e => errs.push(e.message)); await p.route(/^https:/, r => r.abort());
  await p.addInitScript(v => localStorage.setItem('carnet-muscu-v1', JSON.stringify({history: [], routines: [], gold: 2000, goldVet: 1, ecoSeen: 1, eco2: {t: '2026-01-01T00:00:00Z', med: []}, settings: {cos: {banner: 'cpours'}, onboarded: true, game: true, lang: 'fr', unit: 'lb', seenVer: v, newsDay: '2099-01-01', obAsk: true, guideOff: 1, tour: {main: 1, wo: 1, fr: 1, profile: 1, prof: 1, pf: 1, guild: 1}, name: 'G', sfx: false}})), APP_VERSION);
  await p.goto(BASE); await p.waitForFunction(() => window.rlBoot); await p.waitForTimeout(3000); assert.equal(await p.evaluate(() => S.settings.cos.banner), '', 'bannière de familier équipée enlevée');
  const r = await p.evaluate(() => {
    const at = (m, d, h = 12) => new Date(2027, m, d, h).toISOString(), walk = (date, r = 10, km = .8) => ({id: date, date, routineName: 'M', duration: r, exercises: [{name: 'Marche', sets: [{u: 'c', w: '', r: String(r), km}]}]}), lift = (date, duration = 60) => ({id: date, date, routineName: 'A', duration, exercises: [{name: 'Squat (Barre)', sets: [{w: '100', r: '5'}]}]}), st = H => medalsEarned0(H).st, pick = s => [s.n, s.mon, s.yr, s.day, s.dbl, s.csess];
    const week = f => [1, 2, 3, 4, 5].map(d => f(at(1, d)));
    return {h: st([lift(at(1, 1), 2848), lift(at(1, 3), 90), lift(at(1, 5), 240)]).hr, w: pick(st(week(walk))), w30: pick(st(week(d => walk(d, 30, 2.5)))), l: pick(st(week(lift))), both: pick(st([lift(at(1, 1)), walk(at(1, 1, 18))])),
      old: pick(st([1, 2, 3].map(d => walk(new Date(2026, 10, d, 12).toISOString())))), first: Object.keys(medalsEarned0([walk(at(1, 1))]).got)};
  });
  assert.equal(r.h, 9.5, '4 h + 1 h 30 + 4 h'); assert.deepEqual(r.w, [5, 0, 0, 0, 0, 0], 'petites marches'); assert.deepEqual(r.w30, [5, 5, 5, 5, 0, 5], 'marches de 30 min'); assert.deepEqual(r.l, [5, 5, 5, 5, 0, 0]); assert.deepEqual(r.both, [2, 1, 1, 1, 0, 0], 'muscu et petite marche le même jour = une séance');
  assert.deepEqual(r.old, [3, 3, 3, 3, 0, 3], 'avant la règle : rien ne change'); assert.ok(r.first.includes('n1'));
  /* Armurerie */
  await p.evaluate(() => { closeAll(); setRoot('village'); go('trophies', {k: 'coll'}); }); assert.equal(await p.locator('.armtabs button').count(), 7); assert.equal(await p.locator('.armtabs [data-t="chest"]').count(), 0);
  for (const [k, id] of [['theme', 'jade'], ['theme', 'abyssal'], ['banner', 'tresor'], ['banner', 'mimic']]) {
    const x = await p.evaluate(([k, id]) => { armTab = k; armRefresh(); const x = rwList(k).find(y => y.id === id); let el = null; for (let n = 0; n < 9 && !el; n++) { el = document.querySelector(`.armit[data-id="${id}"]`); if (!el) { const nx = document.querySelector('.armcontent [data-act="pg"][data-d="1"], .armcontent [data-act^="pg"]:last-child'); if (!nx) break; nx.click(); } } const g = goldN(), pr = chPrice(x.r); cosPreview(k, id); const buy = document.querySelector('.modal [data-act="ch-buy"]'); if (buy) buy.click(); return {seen: rwList(k).some(y => y.id === id), buy: !!buy, paid: g - goldN() === pr, ok: cosReq(x.r).ok}; }, [k, id]);
    assert.deepEqual(x, {seen: true, buy: true, paid: true, ok: true}, k + ' ' + id); await p.evaluate(() => closeAll());
  }
  assert.equal(await p.evaluate(() => COS.banner.some(x => /^cp/.test(x.id))), false); assert.deepEqual(errs, []); await b.close(); console.log('Médailles et Armurerie : heures plafonnées, petites marches, rien retiré avant, bannières et Coffres rangés : OK');
})().catch(e => { console.error(e); process.exit(1); });
