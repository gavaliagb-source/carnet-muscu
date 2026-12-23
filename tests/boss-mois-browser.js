const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {APP_VERSION} = require('../runelift-config');

/* 12.294.0 : les 3 boss du mois. Un mois entier rejoué jour par jour (janvier 2027) pour plusieurs sortes de joueurs : boss 1, boss 2 sur un autre exercice,
   barre du boss final, carte, récompense au choix payée une seule fois, séance supprimée, fusion de deux appareils, joueurs de cardio et d'étirements,
   et la victoire de décembre d'avant la version gardée. Usage : node tests/boss-mois-browser.js http://localhost:8770/ */
const BASE = process.argv[2] || 'http://localhost:8770/';
const ex = (name, w, r, n = 4) => ({name, sets: Array.from({length: n}, () => ({w: String(w), r: String(r)}))});
const at = (d, h = 17) => new Date(2027, 0, d, h).toISOString(); /* jour de janvier 2027, négatif = avant */
const LIFT = i => i % 2 ? [ex('Squat (Barre)', 225, 5), ex('Presse à Cuisses', 300, 10)] : [ex('Développé Couché (Barre)', 185, 6), ex('Rowing (Barre)', 135, 8)];
const RUN = m => [{name: 'Course à pied', sets: [{u: 'c', w: '', r: String(m)}]}];

(async () => {
  const browser = await chromium.launch(), errors = [];
  const open = async (S, day, o = {}) => {
    const ctx = await browser.newContext({viewport: {width: o.w || 390, height: 844}, locale: 'fr-CA', timezoneId: 'America/Toronto', reducedMotion: 'reduce', serviceWorkers: 'block'}), p = await ctx.newPage();
    p.on('pageerror', e => errors.push(e.message)); p.setDefaultTimeout(8000); await p.route(/^https:/, r => r.abort()); await p.clock.setSystemTime(new Date(day));
    await p.addInitScript(([s, v]) => { if (!localStorage.getItem('carnet-muscu-v1')) localStorage.setItem('carnet-muscu-v1', JSON.stringify({routines: [], gold: 500, ecoSeen: 1, goldVet: 1, eco2: {t: '2026-01-01T00:00:00Z', med: []}, ...s, settings: {onboarded: true, game: true, lang: 'fr', unit: 'lb', seenVer: v, newsDay: '2099-01-01', obAsk: true, guideOff: 1, tour: {main: 1, wo: 1}, name: 'Test', sfx: false, ...(s.settings || {})}})); }, [S, APP_VERSION]);
    await p.goto(BASE); await p.waitForFunction(() => typeof trk === 'function' && window.rlBoot); await p.evaluate(() => { try { obClose(); } catch (e) {} closeAll(); }); return {ctx, p};
  };
  const past = (per, mk) => { const H = []; for (let d = -44, i = 0; d <= 0; d++) if ((d + 98) % 7 < per) H.push({id: 'p' + d, date: at(d), routineName: 'A', duration: 50, exercises: mk(i++)}); return H; };
  /* Un jour qui passe : l'heure avance, la séance est notée, l'appli vérifie */
  const day = async (p, d, exs, st) => { await p.clock.setSystemTime(new Date(at(d, 18))); return p.evaluate(([d, exs, st, date]) => { if (exs) S.history.push({id: 'j' + d + S.history.length, date, routineName: 'A', duration: 50, exercises: exs}); if (st) (S.stretchLog = S.stretchLog || []).push({id: 'st' + d, date, name: 'E', sec: st * 60}); RC = {}; DV++; prcMemo = null; const o = trkSync(); return {o: o.map(b => b.no), t: trk()}; }, [d, exs, st, at(d)]); };

  /* 1. Musculation, 4 jours par semaine */
  const {ctx, p} = await open({history: past(4, LIFT)}, at(1, 9));
  let r = await p.evaluate(() => ({t: trk(), b: monthBoss(), b2: trkB2(), img: LTS.flat().map(x => x[2])}));
  assert.equal(r.t.s, '2027-01-01'); assert.ok(r.t.n >= 3.5 && r.t.n <= 4.5, 'rythme mesuré ' + r.t.n); assert.equal(r.b2, null, 'le 2e boss attend'); assert.equal(r.b.no, 1); assert.match(r.b.name, /Rouille|Tic-Tac/); assert.equal(new Set(r.img).size, 24, '24 monstres différents');
  for (const f of r.img) assert.equal((await p.request.get(BASE + 'assets/dungeon/' + f + '.webp')).status(), 200, f);
  const target = r.b.target, bex = r.b.ex; let fell = 0, i = 0, two = 0;
  for (let d = 1; d <= 31 && !fell; d++) {
    if ((d - 1) % 7 >= 4) { r = await day(p, d); continue; }
    const E = LIFT(i++); if (d === 8) E.push(ex(bex, target, 1, 1));
    r = await day(p, d, E);
    if (d === 8) { assert.deepEqual(r.o, [1]); const b2 = await p.evaluate(() => trkB2()); assert.notEqual(b2.ex, bex, 'autre exercice'); assert.equal(b2.done, false, 'les séances d\'avant ne comptent pas'); two = b2; }
    if (r.o.includes(3)) fell = d;
  }
  assert.ok(fell === 0 || fell >= 22, 'pas battu trop tôt sans quête : ' + fell);
  if (!fell) { r = await day(p, 31, [ex(two.ex, two.target, 1, 3)]); assert.ok(r.o.includes(2), 'le 2e boss tombe'); assert.ok(r.t.left < r.t.hp * .25, 'presque vaincu par les séances seules ' + r.t.left + '/' + r.t.hp); await p.evaluate(() => { for (let q = 1; q < 25; q++) S.questLog = {...S.questLog, ['2027-01-' + String(q).padStart(2, '0')]: new Date().toISOString()}; }); r = await day(p, 31); }
  assert.ok(await p.evaluate(() => mbWon(0) && bcWin(0).f === 1), 'carte de janvier gagnée');
  /* victoire montrée quand l'écran est libre, puis récompense au choix, payée une seule fois */
  /* une autre fenêtre est ouverte : la victoire attend qu'elle soit fermée */
  await p.evaluate(() => { closeAll(); modal('<p id="autre">x</p>'); }); await p.waitForTimeout(2500); assert.equal(await p.locator('.bosskill').count(), 0); await p.evaluate(() => closeAll());
  await p.waitForSelector('.bosskill #bcbig'); await p.click('.bosskill [data-act="trk-rew"]'); await p.waitForSelector('.trkr'); assert.equal(await p.$$eval('.trkr', x => x.length), 3);
  const g0 = await p.evaluate(() => goldN()); await p.click('.trkr[data-r="g"]'); assert.equal(await p.evaluate(() => goldN()), g0 + 400);
  await p.evaluate(() => trkTake('2027-01', 3, 'g')); assert.equal(await p.evaluate(() => goldN()), g0 + 400, 'payée une seule fois');
  await p.evaluate(() => trkTake('2027-01', 1, 'c')); assert.ok(await p.evaluate(() => S.chests.some(c => c.id === 'bx2027-011' && c.rar === 2 && c.gi === 1)));
  /* le mois suivant : tout repart, la récompense oubliée reste */
  await p.clock.setSystemTime(new Date(2027, 1, 1, 10)); r = await p.evaluate(() => { RC = {}; trkSync(); S.settings.qTab = 'm'; setRoot('village'); go('gquests'); return {t: trk(), txt: document.querySelector('#app').textContent}; });
  assert.equal(r.t.k, '2027-02'); assert.equal(r.t.pts, 0); assert.match(r.txt, /Mère Vase/); assert.match(r.txt, /Grignote/);
  await ctx.close();

  /* 2. Séance supprimée : la victoire repart avec elle ; fusion : récompenses et victoires réunies */
  { const {ctx, p} = await open({history: past(4, LIFT)}, at(2, 9)); const b = await p.evaluate(() => monthBoss()); await day(p, 2, [ex(b.ex, b.target, 1, 3)]);
    r = await p.evaluate(() => { const had = !!S.bossX['2027-01'].d1; forgetSession(S.history[S.history.length - 1].id); return [had, !!S.bossX['2027-01'].d1]; }); assert.deepEqual(r, [true, false]);
    r = await p.evaluate(() => { const c = x => ({...JSON.parse(JSON.stringify(S)), bossX: {'2027-01': x}}); return mergeData(c({s: '2027-01-05', hp: 900, n: 3, r1: 'g', d1: {d: 1}}), c({s: '2027-01-01', hp: 1500, n: 4, d3: {d: 2}})).bossX['2027-01']; });
    assert.deepEqual(r, {s: '2027-01-01', hp: 1500, n: 4, r1: 'g', d1: {d: 1}, d3: {d: 2}}, 'fusion de deux appareils');
    r = await p.evaluate(() => { convertWeightUnit('kg'); RC = {}; return monthBoss().target; }); assert.ok(r < b.target / 2, 'cible convertie en kg');
    await ctx.close(); }

  /* 3. Cardio seulement, étirements seulement : ils ont leurs boss et une quête possible */
  { const {ctx, p} = await open({history: past(3, () => RUN(30))}, at(1, 9)); r = await p.evaluate(() => ({b: monthBoss(), t: trk(), q: dailyQuest()})); assert.equal(r.b.ty, 'c'); assert.equal(r.b.target, 33); assert.ok(['cmin', 'stretch'].includes(r.q.id), r.q.id);
    r = await day(p, 1, RUN(33)); assert.deepEqual(r.o, [1]); assert.equal(r.t.days, 1); r = await p.evaluate(() => trkB2()); assert.equal(r.ty, 'c'); assert.equal(r.target, 36); await ctx.close(); }
  { const st = []; for (let d = -30; d <= 0; d += 2) st.push({id: 's' + d, date: at(d), name: 'E', sec: 900}); const {ctx, p} = await open({history: [], stretchLog: st}, at(1, 9)); r = await p.evaluate(() => ({b: monthBoss(), t: trk()})); assert.equal(r.b.ty, 's'); assert.equal(r.b.target, 17); r = await day(p, 1, null, 17); assert.deepEqual(r.o, [1]); assert.equal(r.t.days, 1); await p.evaluate(() => { S.settings.qTab = 'm'; setRoot('village'); go('gquests'); }); assert.match(await p.textContent('#app'), /minutes/); await ctx.close(); }
  { const {ctx, p} = await open({history: []}, at(1, 9)); assert.equal(await p.evaluate(() => trk()), null, 'compte neuf : rien n\'est créé'); await ctx.close(); }

  /* 4. Mois déjà commencé et boss battu avant la mise à jour : carte gardée, 1er boss compté, barre réglée sur les jours qui restent */
  { const dec = new Date(2026, 11, 3, 18).toISOString(), {ctx, p} = await open({history: past(5, LIFT).filter(h => new Date(h.date) < new Date(2026, 11, 22)), bossLog: {'2026-12': {d: dec, ex: 'Squat (Barre)', t: 260}}, boss: {k: '2026-12', v: 2, ex: 'Squat (Barre)', target: 260, from: 250, nm: ['Vorgath, le dragon d\'obsidienne', 'Vorgath, the Obsidian Dragon']}}, new Date(2026, 11, 22, 20).toISOString());
    r = await p.evaluate(() => { trkSync(); return {t: trk(), b2: trkB2(), won: mbWon(11), pend: trkPend('2026-12')}; });
    assert.equal(r.won, true); assert.equal(r.t.s, '2026-12-22'); assert.ok(r.t.hp >= 400 && r.t.hp <= 900, 'vie réglée sur 10 jours : ' + r.t.hp); assert.equal(r.t.done, false); assert.ok(r.b2 && r.b2.ex !== 'Squat (Barre)'); assert.deepEqual(r.pend, []);
    await p.evaluate(() => { S.settings.qTab = 'm'; setRoot('village'); go('gquests'); }); await p.waitForSelector('.trkbig'); for (const w of [390, 320]) { await p.setViewportSize({width: w, height: 844}); assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'rien ne dépasse à ' + w); }
    if (process.env.SHOT) { await p.setViewportSize({width: 390, height: 1500}); await p.waitForTimeout(800); await p.screenshot({path: process.env.SHOT}); }
    await ctx.close(); }
  /* 5. Vraie séance : cocher la bonne série fait tomber le boss, et le bilan offre la récompense */
  { const {ctx, p} = await open({history: past(4, LIFT), routines: [{id: 'r1', name: 'A', exercises: [{name: 'Développé Couché (Barre)', sets: 3, reps: '5-8', rest: 60}, {name: 'Squat (Barre)', sets: 3, reps: '5-8', rest: 60}]}]}, at(5, 9)); const b = await p.evaluate(() => monthBoss());
    await p.evaluate(() => { startWorkout('r1'); closeAll(); }); await p.waitForSelector('.bossline'); assert.match(await p.textContent('.bossline'), /Boss 1/);
    const ei = await p.evaluate(([n, t]) => { const i = S.active.exercises.findIndex(e => exerciseKey(e.name) === exerciseKey(n)); S.active.exercises[i].sets.forEach(s => { s.w = String(t); s.r = '1'; }); render(); return i; }, [b.ex, b.target]);
    for (let s = 0; s < 3; s++) { await p.evaluate(([e, s]) => document.querySelector(`.check[data-e="${e}"][data-s="${s}"]`).click(), [ei, s]); await p.waitForTimeout(500); }
    await p.waitForSelector('.bosskill .trkko img'); assert.match(await p.textContent('.bosskill'), /Tic-Tac/); if (process.env.SHOT) await p.screenshot({path: process.env.SHOT.replace('.png', '-ko.png')});
    await p.evaluate(() => { ask = () => true; closeAll(); finishWorkout(); });
    await p.waitForSelector('[data-act="trk-rew"][data-n="1"]'); await p.evaluate(() => document.querySelector('[data-act="trk-rew"][data-n="1"]').click()); await p.waitForSelector('.trkr'); await p.waitForTimeout(400); if (process.env.SHOT) await p.screenshot({path: process.env.SHOT.replace('.png', '-rec.png')});
    const o0 = await p.evaluate(() => S.mats.ore); await p.click('.trkr[data-r="m"]'); assert.equal(await p.evaluate(() => S.mats.ore), o0 + 10); assert.equal(await p.locator('.trkr').count(), 0); assert.ok(await p.evaluate(() => trkB2().ex)); await ctx.close(); }
  assert.deepEqual(errors, []); await browser.close();
  console.log('Boss du mois : un mois complet, deux boss, barre finale, carte, récompense unique, suppression, kg, cardio, étirements, compte neuf et décembre déjà commencé.');
})().catch(e => { console.error(e); process.exit(1); });
