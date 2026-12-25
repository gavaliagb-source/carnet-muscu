const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {APP_VERSION} = require('../runelift-config');
/* Calendrier de Jour avec une rotation : chaque jour à venir dit quelle séance, ce qu'il y a dedans, et s'ouvre */
async function main() {
  const browser = await chromium.launch();
  try {
    for (const [lang, width] of [['fr', 390], ['en', 320]]) {
      const p = await (await browser.newContext({viewport: {width, height: 844}, timezoneId: 'America/Toronto', serviceWorkers: 'block'})).newPage(); p.setDefaultTimeout(9000);
      const errors = []; p.on('pageerror', e => errors.push(e.message)); await p.route(/^https:\/\//, r => r.abort()); await p.clock.setFixedTime(new Date('2026-12-26T18:00:00Z'));
      await p.addInitScript(([v, lang]) => { const ex = L => L.map(n => ({name: n, sets: [{r: '8', w: ''}, {r: '8', w: ''}, {r: '8', w: ''}]}));
        localStorage.setItem('carnet-muscu-v1', JSON.stringify({settings: {onboarded: true, game: false, lang, seenVer: v, newsDay: '2099-01-01', obAsk: true, tour: {main: 1, wo: 1}, name: 'Test'},
          routines: [{id: 'a', name: 'Push A', exercises: ex(['Développé couché (Barre)', 'Dips'])}, {id: 'b', name: 'Pull A', exercises: ex(['Tractions'])}, {id: 'c', name: 'Legs', exercises: ex(['Squat (Barre)'])}],
          cycle: {on: true, order: ['a', 'b', 'c'], days: [true, true, true, true, false, false, true]}, history: [{id: 'h', date: '2026-12-24T18:00:00.000Z', routineId: 'a', routineName: 'Push A', duration: 40, exercises: ex(['Dips'])}]})); }, [APP_VERSION, lang]);
      await p.goto(process.argv[2] || 'http://localhost:8770/'); await p.waitForFunction(() => window.rlBoot && typeof jcPlan === 'function'); await p.waitForTimeout(700);
      await p.evaluate(() => { closeAll(); const L = stAll(); S.plan = {st: {cyc: true, week: ['', '', '', '', '', '', ''], order: [L[0].id, L[1].id], days: [true, true, true, true, false, false, true], i: 0}}; save(); });
      const mu = await p.evaluate(() => ['2026-12-26', '2026-12-27', '2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-03'].map(d => (jcPlan(d).find(x => x.k === 'mu') || {}).n || ''));
      assert.deepEqual(mu, ['', 'Pull A', 'Legs', 'Push A', 'Pull A', 'Legs', '', 'Push A'], 'la rotation continue après la semaine en cours');
      assert.deepEqual(await p.evaluate(() => { const L = stAll(), f = d => { const x = jcPlan(d).find(y => y.k === 'st'); return x ? [L[0].id, L[1].id].indexOf(x.id) : -1; }; return ['2026-12-26', '2026-12-27', '2026-12-28', '2026-12-29', '2027-01-03'].map(f); }), [-1, 0, 1, 0, 1]);
      /* fait aujourd'hui : le jour montre ce qui est fait, la suite repart du bon rang */
      assert.deepEqual(await p.evaluate(() => { const L = stAll(), k = S.plan.st; k.days[5] = true; k.dd = dkey(new Date()); k.did = L[0].id; k.i = 1; const r = ['2026-12-26', '2026-12-27'].map(d => jcPlan(d).find(y => y.k === 'st').id === plToday('st')); k.days[5] = false; delete k.dd; k.i = 0; return r; }), [true, false]);
      await p.evaluate(() => jcMonth()); await p.click('#jcmsheet [data-act="jc-day"][data-d="2026-12-28"]'); await p.waitForSelector('#jcdsheet .jcpv');
      const t = await p.locator('#jcdsheet').innerText(); assert.match(t, /Legs/); assert.match(t, /1 (exercice|exercise)/); assert.match(t, /Squat/); assert.match(t, /rotation/); if (lang === 'en') assert.doesNotMatch(t, /exercice\b|environ|Selon/);
      assert.ok(await p.evaluate(() => { const s = document.querySelector('#jcdsheet'); return s.scrollWidth <= s.clientWidth; })); if (process.env.SHOT && lang === 'fr') { await p.waitForTimeout(500); await p.screenshot({path: process.env.SHOT}); }
      await p.click('#jcdsheet .jcpv[data-k="mu"]'); await p.waitForSelector('#daypv'); assert.match(await p.locator('#daypv').innerText(), /Legs[\s\S]*Squat/);
      assert.deepEqual(errors, []); await p.close();
    }
    console.log('Calendrier de Jour : rotation après la semaine en cours, contenu de la séance, aperçu : OK');
  } finally { await browser.close(); }
}
main().catch(e => { console.error(e); process.exit(1); });
