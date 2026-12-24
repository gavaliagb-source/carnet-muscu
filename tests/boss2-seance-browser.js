const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {APP_VERSION} = require('../runelift-config');

/* Boss 2 du mois (24 déc.) : il naît quand le boss 1 tombe, souvent en pleine séance, et sa carte s'affiche tout de suite.
   Une série qui le bat plus loin dans cette même séance doit compter (avant, seules les séances commencées après comptaient). */
async function main() {
  const browser = await chromium.launch({headless: true});
  try {
    const page = await browser.newPage({viewport: {width: 380, height: 800}, locale: 'en-CA'});
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.route(/^https:\/\//, route => route.abort());
    await page.addInitScript(v => localStorage.setItem('carnet-muscu-v1', JSON.stringify({settings: {onboarded: true, game: true, lang: 'en', unit: 'lb', seenVer: v, newsDay: '2026-12-07', obAsk: true, tour: {main: 1, wo: 1}}})), APP_VERSION);
    await page.goto(process.argv[2] || 'http://localhost:8770/');
    const r = await page.evaluate(() => {
      obClose(); closeAll();
      const k = trkK(), now = Date.now(), start = new Date(now - 3 * 3600e3), born = new Date(now - 2.5 * 3600e3);
      const sess = (d, sets, dur) => ({id: 'h' + (+d), routineName: 'Push A', date: d.toISOString(), duration: dur, exercises: [{name: 'Lat Pulldown (Cable)', sets}]});
      const old = new Date(now - 6 * 864e5);
      S.history = [sess(old, [{w: 100, r: 10, done: true}], 50), sess(start, [{w: 100, r: 14, done: true}], 59)];
      S.bossX = {[k]: {s: k + '-01', n: 3, hp: 1000, d1: {d: born.toISOString(), ex: 'Incline Bench Press (Barbell)', t: 130},
        b2: {ex: 'Lat Pulldown (Cable)', target: 145, from: 140, s: born.toISOString()}}};
      RC = {}; const a = trkB2();
      /* une séance finie avant la naissance du boss 2 ne compte pas */
      S.history = [sess(old, [{w: 100, r: 14, done: true}], 50)]; RC = {}; const b = trkB2();
      return {a: [a.done, a.cur >= 145], b: [b.done]};
    });
    assert.deepEqual(r.a, [true, true], 'la série 100 × 14 de la séance où le boss 2 est né le bat');
    assert.deepEqual(r.b, [false], 'une séance finie avant sa naissance ne compte pas');
    /* un boss 2 qui naît pendant une séance prend le début de la séance */
    const s2 = await page.evaluate(() => { const k = trkK(); S.history = [{id: 'x', routineName: 'P', date: new Date(Date.now() - 8 * 864e5).toISOString(), duration: 40, exercises: [{name: 'Bench Press (Barbell)', sets: [{w: 100, r: 8, done: true}, {w: 100, r: 8}, {w: 100, r: 8}]}, {name: 'Lat Pulldown (Cable)', sets: [{w: 100, r: 10, done: true}]}]}];
      S.history.push({...S.history[0], id: 'y', date: new Date(Date.now() - 4 * 864e5).toISOString()}, {...S.history[0], id: 'z', date: new Date(Date.now() - 2 * 864e5).toISOString()});
      S.active = {start: new Date(Date.now() - 1800e3).toISOString(), exercises: []}; delete S.bossX[k].b2; RC = {}; const b = trkB2(); const out = b && b.s === S.active.start; S.active = null; return out; });
    assert.equal(s2, true, 'le boss 2 né en pleine séance part du début de la séance');
    /* Types de personnes (24 déc.) */
    const t = await page.evaluate(() => {
      const ago = d => new Date(Date.now() - d * 864e5).toISOString(), k = trkK();
      const ses = (d, name, sets) => ({id: 'p' + d + name, routineName: 'Libre', date: ago(d), duration: 45, exercises: [{name, sets: sets.map(([w, r]) => ({w, r, done: true}))}]});
      const out = {};
      /* s'entraîne entre 12 et 15 reps : l'objectif dépasse ses vraies séries (avant : seules celles de 12 reps ou moins comptaient) */
      S.history = [40, 30, 20].map(d => ses(d, 'Lat Pulldown (Cable)', [[100, 14], [100, 13]])); S.schedule = null;
      const p = bossPick(new Date(), new Date()); out.hiRep = [p && p.target, p && p.target > e1rm(100, 14)];
      /* une série très légère de 30 reps compte comme 15 */
      out.light = [bossVal({}, {w: 60, r: 30}) === e1rm(60, 15), bossVal({}, {w: 60, r: 30}) < 120];
      /* ne planifie rien, s'entraîne au hasard 2 fois par semaine : boss final à sa mesure */
      S.history = [3, 6, 10, 13, 17, 20, 24, 27].map(d => ses(d, 'Bench Press (Barbell)', [[100, 8], [100, 8], [100, 8]]));
      delete S.bossX; delete S.boss; RC = {}; const tr = trk(); out.free = [tr && tr.n, tr && tr.hp];
      /* boss d'un mois : jamais déjà battu à sa naissance */
      RC = {}; const mb = monthBoss(); out.fresh = [mb && mb.done, mb && mb.target > e1rm(100, 8)];
      return out;
    });
    assert.deepEqual(t.hiRep[1], true, '12-15 reps : objectif au-dessus de 100 × 14 (' + t.hiRep[0] + ')');
    assert.deepEqual(t.light, [true, true], 'série très légère plafonnée à 15 reps');
    assert.ok(t.free[0] >= 1.5 && t.free[0] <= 3, 'sans horaire : rythme tiré de ce qu il fait vraiment (' + t.free[0] + ' jours/sem.)');
    assert.ok(t.free[1] >= 300, 'vie du boss final raisonnable');
    assert.deepEqual(t.fresh, [false, true], 'le boss 1 n est pas battu d avance');
    /* Un exercice sous deux noms liés (24 déc.) : la stagnation et le Coach le reconnaissent */
    const al = await page.evaluate(() => {
      RC = {};
      const same = exerciseKey('Cable Bar Lateral Pulldown') === exerciseKey('Lat Pulldown (Cable)');
      S.stagPlan = {[norm('Lat Pulldown (Cable)')]: {s: Date.now(), w: 100, r: 10, steps: []}};
      const sp = !!spGet('Cable Bar Lateral Pulldown');
      const h = {exercises: [{name: 'Cable Bar Lateral Pulldown', sets: []}]}, ce = coachSessEx(h, 'Lat Pulldown (Cable)');
      return [same, sp, !!ce];
    });
    assert.deepEqual(al, [true, true, true], 'nom lié reconnu (identité, stagnation, coach) : ' + JSON.stringify(al));
    assert.deepEqual(errors, []);
    console.log('OK noms liés ·', 'boss 2 et types de personnes (12-15 reps, série légère, sans horaire, jamais battu d avance)');
  } finally { await browser.close(); }
}
main().catch(e => { console.error(e); process.exit(1); });
