/* 12.149.1 : Push A hier (élévations latérales) ne doit pas faire alléger l'oiseau d'aujourd'hui */
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const url = process.argv[2] || 'http://localhost:8770/', shot = process.argv[3];
(async () => {
  const b = await chromium.launch(), c = await b.newContext({viewport: {width: 412, height: 900}, serviceWorkers: 'block', locale: 'fr-CA'}), p = await c.newPage(), errs = [];
  p.on('pageerror', e => errs.push(String(e))); await p.route(/^https:/, r => r.abort());
  await p.goto(url); await p.waitForFunction(() => typeof coachAdapt === 'function' && typeof recovery === 'function');
  const r = await p.evaluate(() => {
    const sets = n => Array.from({length: n}, () => ({w: 40, r: 10, t: ''})), hier = new Date(Date.now() - 20 * 36e5).toISOString();
    const day = names => { S.history = [{id: 'h1', date: hier, duration: 70, routineName: 'Push A', exercises: names.map(n => ({name: n, sets: sets(4)}))}]; };
    const pull = {id: 'pa', name: 'Pull A', exercises: ['Tirage Vertical (Poulie)', 'Rowing Assis (Machine)', 'Oiseau (Machine)', 'Curl Marteau (Haltère)'].map(n => ex(n, 3, '10'))};
    const ad = () => ({c: coachAdapt(pull).map(x => x.k + ' ' + x.n + ' ' + x.why), t: rtTired(pull)});
    day(['Développé Incliné (Barre)', 'Butterfly (Pec Deck)', 'Élévation Latérale (Haltère)', 'Extension Triceps au-dessus de la Tête (Poulie)', 'Extension Triceps Corde', 'Crunch']);
    const push = ad(), hd = recovery().heads;
    const lat = {id: 'l', name: 'L', exercises: [ex('Élévation Latérale (Poulie)', 3, '10')]}, side = coachAdapt(lat).map(x => x.why);
    S.history[0].exercises.push({name: 'Pec Deck Inversé', sets: sets(6)}); const rear = ad();
    const alt = coachAltEx(libEntry('Oiseau (Machine)')), alts = altExercises('Oiseau (Machine)').map(x => deltHeads(x.name, x).join());
    const gen = (genSt.seed = 0, genBuild(), genSt.list.map(x => x.n || x.name || (x.e && x.e.name)));
    return {push, hd, side, rear, alt: alt && deltHeads(alt.name, alt).join(), alts, gen, sheet: musChips('Oiseau (Machine)', libEntry('Oiseau (Machine)')), inc: musChips('Développé Incliné (Barre)', libEntry('Développé Incliné (Barre)'))};
  });
  console.log(JSON.stringify(r, null, 1));
  assert.deepEqual(r.push, {c: [], t: []}, 'aucun changement pour Pull A');
  assert.ok(r.hd.side > .3 && !r.hd.rear); assert.equal(r.rear.c.length, 1); assert.match(r.rear.c[0], /Oiseau.*arrière d.épaule/);
  assert.equal(r.alt, 'rear'); assert.ok(r.alts.length && r.alts.every(x => x === 'rear')); assert.match(r.sheet, /Arrière d.épaule/); assert.match(r.inc, /Avant d.épaule/);
  if (shot) { await p.evaluate(() => { S.settings.onb = 1; document.querySelectorAll('body > *').forEach(x => { if (getComputedStyle(x).position === 'fixed' && x.offsetHeight > 600) x.remove(); }); S.history[0].exercises.pop(); go('recov'); }); await p.waitForTimeout(900); await p.evaluate(() => scrollTo(0, 130)); await p.waitForTimeout(300); await p.screenshot({path: shot}); }
  assert.deepEqual(errs, []); console.log('muscle-recovery OK'); await b.close();
})().catch(e => { console.error(e); process.exit(1); });
