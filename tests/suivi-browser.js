const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {APP_VERSION} = require('../runelift-config');

/* Suivi d'objectif par le coach (25 déc. 2026) : un vrai suivi, comme avec un coach.
   1. Choisir son objectif : un objectif dangereux ne démarre pas (poids trop bas, personne mineure), la date tient compte du plancher de calories.
   2. Carte de Jour et page du suivi (chemin, graphique, semaine en cours, relances).
   3. Bilan de la semaine : toutes les questions, un seul ajustement proposé, appliqué seulement sur un oui ; jamais de coupe pour quelqu'un d'épuisé.
   4. Réussite (récompense du mode Aventure, maintien proposé) et fin honnête (date passée : le chemin fait, continuer ou changer).
   5. Entraîneur : le bilan part chez lui, l'appli ne propose aucun ajustement ; le poids visé ne lui est montré que si le poids est partagé.
   6. Synchro entre appareils, carnet abîmé, anglais, petit écran.
   Usage : node tests/suivi-browser.js http://localhost:8770/ */
const BASE = process.argv[2] || 'http://localhost:8770/';
/* Graine : homme de 35 ans, 178 cm, 200 lb au départ ; 3 séances par semaine et 4 pesées par semaine depuis 3 semaines avant le départ. Tourne dans la page. */
function seed(o) {
  o = o || {}; const today = o.today || '2026-12-08', start = o.start || '2026-11-02', lb0 = o.w0 || 200, perWk = o.perWk == null ? -1.3 : o.perWk;
  const D = (s, n) => { const d = new Date(s + 'T12:00:00'); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const gap = (a, b) => Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 864e5);
  const ex = (n, w, r) => ({name: n, sets: [{w, r, done: true}, {w, r, done: true}, {w, r: r - 1, done: true}]});
  S.settings = {...S.settings, unit: 'lb', sex: 'm', ht: 178, by: 1991, dob: '1991-05-05', goal: 3, obj: 'fat', exp: 'int', name: 'Test', hlthOk: 1, aiOk: 1, ...(o.set || {})};
  S.routines = [{id: 'a', name: 'Push A', exercises: [ex('Développé couché (Barre)', 185, 8), ex('Dips', 0, 10)]}, {id: 'b', name: 'Pull A', exercises: [ex('Tractions', 0, 8)]}, {id: 'c', name: 'Legs', exercises: [ex('Squat (Barre)', 225, 5)]}];
  S.schedule = ['a', 'rest', 'b', 'rest', 'c', 'rest', 'rest']; S.body = []; S.history = []; S.food = {log: {}, mine: []};
  const from = D(start, -21), n0 = gap(from, today), days = o.days || [1, 3, 5];
  for (let i = 0; i <= n0; i++) { const d = D(from, i), wd = new Date(d + 'T12:00:00').getDay(), since = gap(start, d);
    if ([1, 3, 5, 6].includes(wd) && !(o.noWeigh && d >= o.noWeigh)) { const base = since <= 0 ? lb0 + .2 : lb0 + perWk * since / 7 + (o.bend && d >= o.bend ? (o.bendRate - perWk) * gap(o.bend, d) / 7 : 0); S.body.push({id: 'w' + d, d, w: Math.round((base + [0.4, -0.3, 0.2, -0.5, 0.1][i % 5]) * 10) / 10, m: {}}); }
    if (days.includes(wd) && d < today && !(o.noTrain && d >= o.noTrain)) { const r = S.routines[Math.max(0, [1, 3, 5].indexOf(wd))], up = Math.max(0, Math.floor(since / 14)) * 5; S.history.push({id: 'h' + d, date: d + 'T17:00:00.000Z', routineId: r.id, routineName: r.name, duration: 55, exercises: r.exercises.map(e => ({name: e.name, sets: e.sets.map(s => ({...s, w: s.w ? s.w + up : 0}))}))}); }
    if (o.food && since >= 0 && d < today && wd !== 0) S.food.log[d] = [{id: 'f' + d, m: 0, n: 'Journée', q: 1, ug: 100, per: {k: o.food + [30, -40, 10][i % 3], p: 150, c: 180, f: 60}}]; }
  (o.runs || []).forEach(([d, km, min]) => S.history.push({id: 'r' + d, date: d + 'T12:00:00.000Z', routineName: 'Cardio', duration: min, exercises: [{name: 'Course', sets: [{u: 'c', r: min, km, done: true}]}]}));
  S.history.sort((a, b) => a.date.localeCompare(b.date));
  delete S.suivi; delete S.settings.wGoal; delete S.settings.nck; delete S.settings.kAdj; delete S.settings.fdGoal; delete S.coachProg; delete S.pt; S.chests = []; S.secrets = {};
  if (o.goal === 'poids') { S.settings.wGoal = {v: o.v || 180, u: 'lb', p: 1, from: lb0, d: o.d || '2027-02-08'}; S.suivi = {on: 1, id: 'ojtest', k: 'poids', a: start, d: o.d || '2027-02-08', v0: lb0, v: o.v || 180, u: 'lb', rl: 2, by: 'app', ci: o.ci || [], au: {ms: {}}}; }
  if (o.goal === 'force') S.suivi = {on: 1, id: 'ojtest', k: 'force', a: start, d: '2027-02-01', ex: 'Squat (Barre)', v: 275, r: 5, u: 'lb', v0: 262.5, rl: 2, by: 'app', ci: [], au: {ms: {}}};
  if (o.goal === 'course') S.suivi = {on: 1, id: 'ojtest', k: 'course', a: start, d: '2027-01-11', v: 10, v0: 3, ak: 'run', rl: 2, by: 'app', ci: [], au: {ms: {}}};
  if (o.goal === 'regul') S.suivi = {on: 1, id: 'ojtest', k: 'regul', a: start, d: '', n: 3, w: 8, rl: 2, by: 'app', ci: [], au: {ms: {}}};
  if (o.fam) { S.comp = {rz: 1, own: {lutin: {h: 15, n: 'Gris'}}, act: 'lutin'}; S.familiars = {list: {lutin: {xp: 100, ev: 0}}}; }
  if (typeof prcMemo !== 'undefined') prcMemo = null; ojTickSig = ''; RC = {}; save(); closeAll(); setRoot('day'); render();
}
async function open(browser, {lang = 'fr', width = 390, game = false, today = '2026-12-08'} = {}) {
  const p = await (await browser.newContext({viewport: {width, height: 844}, timezoneId: 'America/Toronto', serviceWorkers: 'block'})).newPage(); p.setDefaultTimeout(9000);
  p.errs = []; p.on('pageerror', e => p.errs.push(e.message)); await p.route(/^https:\/\//, r => r.abort()); await p.clock.setFixedTime(new Date(today + 'T15:00:00Z'));
  await p.addInitScript(([v, lang, game]) => { localStorage.setItem('carnet-muscu-v1', JSON.stringify({settings: {onboarded: true, game, lang, seenVer: v, newsDay: '2099-01-01', obAsk: true, tour: {main: 1, wo: 1}, name: 'Test', hlthOk: 1}, routines: [], history: []})); }, [APP_VERSION, lang, game]);
  await p.goto(BASE); await p.waitForFunction(() => window.rlBoot && typeof ojCard === 'function' && typeof SuiviRules === 'object'); await p.waitForTimeout(500);
  p.seed = o => p.evaluate(`(${seed.toString()})(${JSON.stringify({today, ...(o || {})})})`);
  p.fits = sel => p.evaluate(s => { const e = document.querySelector(s); return !!e && e.scrollWidth <= e.clientWidth + 1; }, sel);
  return p;
}
const answer = (p, q) => p.evaluate(q => { Object.entries(q).forEach(([k, v]) => { const b = document.querySelector(`#ojci [data-act="oj-q"][data-k="${k}"][data-v="${v}"]`); if (!b) throw new Error('question absente : ' + k); b.click(); }); }, q);
const GOOD = {e: 0, s: 0, m: 0, p: 0, r: 0, v: 0, f: 0, a: 0};

async function main() {
  const browser = await chromium.launch();
  try {
    /* ---------- 1. Choisir son objectif ---------- */
    let p = await open(browser); await p.seed({food: 1900});
    assert.equal(await p.locator('.ojinv').count(), 1, 'sans objectif : une invitation dans Jour');
    assert.ok(await p.evaluate(() => { const a = document.querySelector('.dyhero, .dyalso, .dyfood'), b = document.querySelector('.ojinv'); return !!(a && b && a.compareDocumentPosition(b) & 4); /* 26 déc. 2026 : messages du coach en bas */ }), 'l’invitation ne pousse pas la journée vers le bas');
    await p.click('.ojinv [data-act="oj-new"]'); await p.waitForSelector('#ojnew .ojopt');
    assert.equal(await p.locator('#ojnew .ojopt').count(), 5);
    await p.click('#ojnew [data-act="oj-k"][data-v="perte"]'); await p.waitForSelector('#ojnv');
    /* poids trop bas pour la taille : bloqué */
    await p.fill('#ojnv', '120'); await p.click('#ojnew [data-act="oj-n-next"]'); await p.waitForSelector('#ojnew .pgchk');
    assert.match(await p.locator('#ojnew .pgchk').innerText(), /trop bas pour ta taille/); assert.equal(await p.locator('#ojnew [data-act="oj-start"]').count(), 0, 'un objectif dangereux ne démarre pas');
    await p.click('#ojnew [data-act="oj-n-back"]'); await p.waitForSelector('#ojnv');
    /* poids visé plus haut que le poids actuel : refusé avec une explication */
    await p.fill('#ojnv', '210'); await p.click('#ojnew [data-act="oj-n-next"]'); await p.waitForTimeout(150); assert.equal(await p.locator('#ojnv').count(), 1);
    await p.fill('#ojnv', '180'); await p.click('#ojnew [data-act="oj-n-set"][data-k="pace"][data-v="2"]'); await p.click('#ojnew [data-act="oj-n-next"]'); await p.waitForSelector('#ojnew [data-act="oj-start"]');
    const rec = await p.locator('#ojnew').innerText(); assert.match(rec, /Descendre à 180 lb/); assert.match(rec, /Arrivée prévue/); assert.match(rec, /plancher de calories/, 'la date tient compte du plancher de calories'); assert.match(rec, /Rien ne change sans ton accord/);
    assert.ok(await p.fits('#ojnew'));
    await p.click('#ojnew [data-act="oj-n-set"][data-k="rl"][data-v="3"]'); await p.click('#ojnew [data-act="oj-start"]'); await p.waitForSelector('#ojhub');
    let st = await p.evaluate(() => ({s: S.suivi, wg: S.settings.wGoal, obj: S.settings.obj, kc: fdTarget().kcal, fl: ojFloor(), max: ojMaxLoss(), cur: ojCurW()}));
    assert.equal(st.s.k, 'poids'); assert.equal(st.s.rl, 3); assert.equal(st.s.a, '2026-12-08'); assert.equal(st.wg.v, 180); assert.equal(st.wg.p, 2); assert.equal(st.obj, 'fat'); assert.ok(st.kc >= st.fl, 'jamais sous le plancher');
    { const weeks = Math.round((new Date(st.s.d) - new Date(st.s.a)) / 864e5 / 7), need = Math.ceil((st.cur - 180) / st.max); assert.ok(weeks >= need && weeks <= need + 1, `date réaliste : ${weeks} semaines pour ${need} au mieux`); assert.ok((st.cur - 180) / weeks / st.cur <= .01, 'jamais plus de 1 % par semaine'); }
    assert.equal(await p.evaluate(() => ojDue()), false, 'pas de bilan la semaine où l’objectif commence');
    await p.evaluate(() => closeAll());
    /* personne mineure : pas d'objectif de perte de poids */
    await p.evaluate(() => { delete S.suivi; S.settings.by = 2010; S.settings.dob = '2010-05-05'; save(); render(); ojNew(); }); await p.waitForSelector('#ojnew .ojopt');
    assert.equal(await p.locator('#ojnew [data-act="oj-k"][data-v="perte"]').count(), 0); assert.match(await p.locator('#ojnew').innerText(), /professionnel de la santé/);
    await p.evaluate(() => { closeAll(); S.settings.by = 1991; S.settings.dob = '1991-05-05'; });
    /* force, cardio, régularité */
    await p.evaluate(() => { ojNew(); }); await p.click('#ojnew [data-act="oj-k"][data-v="force"]'); await p.evaluate(() => { ojN.ex = 'Squat (Barre)'; ojNewDraw(); }); await p.waitForSelector('#ojnr');
    assert.match(await p.locator('#ojnew').innerText(), /meilleure série \(90 jours\)/); await p.fill('#ojnv', '275'); await p.fill('#ojnr', '5'); await p.click('#ojnew [data-act="oj-n-next"]'); await p.click('#ojnew [data-act="oj-start"]'); await p.waitForSelector('#ojhub');
    st = await p.evaluate(() => ({s: S.suivi, o: ojP()})); assert.equal(st.s.k, 'force'); assert.equal(st.s.ex, 'Squat (Barre)'); assert.ok(st.s.v0 > 250 && st.o.g.tv > st.s.v0, 'départ = le meilleur 1RM estimé des 90 derniers jours'); assert.match(await p.locator('#ojhub').innerText(), /Squat \(Barre\) : 275 lb × 5/);
    await p.evaluate(() => { closeAll(); delete S.suivi; ojNew(); }); await p.click('#ojnew [data-act="oj-k"][data-v="course"]'); await p.fill('#ojnv', '42.2'); await p.click('#ojnew [data-act="oj-n-set"][data-k="wks"][data-v="4"]'); await p.click('#ojnew [data-act="oj-n-next"]');
    assert.match(await p.locator('#ojnew .pgchk').innerText(), /au moins 12 semaines/); assert.equal(await p.locator('#ojnew [data-act="oj-start"]').count(), 0, 'un marathon en 4 semaines est bloqué');
    await p.evaluate(() => { closeAll(); ojNew(); }); await p.click('#ojnew [data-act="oj-k"][data-v="regul"]'); await p.click('#ojnew [data-act="oj-n-set"][data-k="n"][data-v="4"]'); await p.click('#ojnew [data-act="oj-n-next"]'); await p.click('#ojnew [data-act="oj-start"]'); await p.waitForSelector('#ojhub');
    st = await p.evaluate(() => ({s: S.suivi, goal: S.settings.goal})); assert.equal(st.s.k, 'regul'); assert.equal(st.s.n, 4); assert.equal(st.goal, 4, 'l’objectif de la semaine suit');
    assert.deepEqual(p.errs, []); await p.close();

    /* ---------- 2. Carte de Jour et page du suivi ---------- */
    p = await open(browser); await p.seed({goal: 'poids', food: 1900});
    let t = await p.locator('.ojcard').innerText(); assert.match(t, /Descendre à 180 lb/); assert.match(t, /Dans les temps/); assert.match(t, /Semaine 6 sur 15/); assert.match(t, /193,7 lb/); assert.match(t, /Un quart du chemin/, 'une étape franchie est fêtée');
    assert.equal(await p.evaluate(() => coachWkCard()), '', 'le bilan du suivi remplace le bilan habituel du coach');
    assert.match(t, /bilan de la semaine est prêt/); await p.click('.ojcard [data-act="oj-fx-x"]'); await p.waitForTimeout(100); t = await p.locator('.ojcard').innerText(); assert.doesNotMatch(t, /Un quart du chemin/); assert.match(t, /bilan de la semaine est prêt/);
    await p.click('.ojcard .dyn'); await p.waitForSelector('#ojhub .ojchart svg');
    t = await p.locator('#ojhub').innerText(); assert.match(t, /Tu suis la ligne prévue/); assert.match(t, /moyenne de tes 4 pesées/); assert.match(t, /Entraînements : 1 jour sur 3/); assert.match(t, /Pesées : 1 sur 3/); assert.match(t, /Prévu : 180 lb/); assert.match(t, /4 semaines réussies/);
    assert.ok(await p.fits('#ojhub .sbd')); assert.equal(await p.locator('#ojhub .ojchart .ojln').count(), 1); assert.equal(await p.locator('#ojhub .ojchart .ojref').count(), 1);
    /* lecture au toucher : le graphique dit le chiffre du jour touché */
    { const box = await p.locator('#ojhub .ojchart svg').boundingBox(); await p.mouse.move(box.x + box.width * .2, box.y + box.height / 2); await p.mouse.down(); await p.waitForTimeout(80); const r = await p.locator('#ojread').innerText(); await p.mouse.up(); assert.match(r, /nov\./); assert.match(r, /prévu/); }
    await p.click('#ojhub [data-act="oj-rl"][data-v="1"]'); await p.waitForSelector('#ojhub'); assert.equal(await p.evaluate(() => S.suivi.rl), 1);
    /* rappels : doux = le bilan seulement ; serré = pesées et entraînements aussi, sans doublon du bilan habituel */
    assert.deepEqual(await p.evaluate(() => coachNotifs().filter(x => /^oj|^wk/.test(x.id)).map(x => x.id)), ['ojb2026-12-07']);
    assert.ok(await p.evaluate(() => { S.suivi.rl = 3; RC = {}; const L = coachNotifs(); return L.some(x => /^ojw/.test(x.id)) && L.some(x => /^ojs/.test(x.id)) && L.every(x => x.t && x.b && x.d >= '2026-12-08'); }));
    /* pesée rapide depuis la page : on y revient */
    await p.evaluate(() => { closeAll(); ojOpen(); }); await p.click('#ojhub [data-act="oj-bw"]'); await p.fill('#bwq', '193'); await p.click('[data-act="bw-quick-ok"]'); await p.waitForSelector('#ojhub'); assert.match(await p.locator('#ojhub').innerText(), /Pesées : 2 sur 3/);
    assert.deepEqual(p.errs, []);

    /* ---------- 3. Bilan de la semaine ---------- */
    await p.seed({goal: 'poids', food: 1900}); await p.evaluate(() => ojCiOpen()); await p.waitForSelector('#ojci .ojq');
    t = await p.locator('#ojci').innerText(); assert.match(t, /Semaine du 30 novembre au 6 décembre/); assert.match(t, /3 jours sur 3/); assert.match(t, /194,2 lb/); assert.match(t, /prévu −1,4/); assert.match(t, /6 jours notés/);
    assert.equal(await p.locator('#ojci .ojq').count(), 8, 'toutes les questions'); assert.equal(await p.locator('#ojci [data-act="oj-q"].on').count(), 1, 'alimentation proposée d’après le journal');
    await p.click('#ojci [data-act="oj-ci-go"]'); await p.waitForTimeout(200); assert.equal(await p.locator('#ojci .ojq').count(), 8, 'pas de verdict tant qu’il manque des réponses'); assert.equal(await p.evaluate(() => S.suivi.ci.length), 0);
    await answer(p, GOOD); await p.click('#ojci [data-act="oj-ci-go"]'); await p.waitForSelector('#ojci .ojmsg');
    t = await p.locator('#ojci').innerText(); assert.match(t, /Dans les temps/); assert.match(t, /On ne change rien/); assert.match(t, /Ton focus cette semaine/); assert.equal(await p.locator('#ojci .ojadj').count(), 0);
    assert.deepEqual(await p.evaluate(() => ({c: S.suivi.ci[0].c, w: S.suivi.ci[0].w, due: ojDue()})), {c: 'bien', w: '2026-12-07', due: false});
    /* épuisé : semaine de maintien proposée, jamais de coupe ; rien ne change sans un oui */
    await p.click('#ojci [data-act="oj-ci-redo"]'); await p.waitForSelector('#ojci .ojq'); await answer(p, {e: 2, s: 2, f: 2}); await p.click('#ojci [data-act="oj-ci-go"]'); await p.waitForSelector('#ojci .ojadj');
    t = await p.locator('#ojci').innerText(); assert.match(t, /Ton corps demande une pause/); assert.match(t, /Je ne coupe rien/); assert.match(t, /semaine de maintien/);
    const k0 = await p.evaluate(() => ({kc: fdTarget().kcal, td: nutriPlan().tdee, pz: S.suivi.pz || null})); assert.equal(k0.pz, null, 'rien n’a changé avant le oui'); assert.ok(k0.kc < k0.td);
    await p.evaluate(() => closeAll()); await p.locator('.ojcard', {hasText: 'proposé un ajustement'}).waitFor(); await p.click('.ojcard [data-act="oj-ci"]'); await p.waitForSelector('#ojci .ojadj');
    await p.click('#ojci [data-act="oj-adj"][data-v="1"]'); await p.waitForSelector('#ojci .ojadj.done');
    const k1 = await p.evaluate(() => ({kc: fdTarget().kcal, td: nutriPlan().tdee, pz: S.suivi.pz, ok: S.suivi.ci[0].ok, np: nutriPlan().kcal})); assert.deepEqual(k1.pz, {a: '2026-12-08', b: '2026-12-14'}); assert.equal(k1.ok, 1); assert.equal(k1.kc, k1.td, 'calories au maintien pendant la semaine de maintien'); assert.equal(k1.np, k1.td);
    await p.evaluate(() => closeAll()); await p.locator('.ojcard', {hasText: 'Semaine de maintien jusqu’au 14 décembre'}).waitFor();
    /* refaire le bilan la même semaine ne propose pas un deuxième ajustement */
    await p.evaluate(() => { ojCiOpen(); ojCiO.step = 1; ojCiDraw(); }); await answer(p, {e: 2, s: 2}); await p.click('#ojci [data-act="oj-ci-go"]'); await p.waitForSelector('#ojci .ojadj.done'); assert.equal(await p.locator('#ojci [data-act="oj-adj"]').count(), 0);
    /* une semaine plus tard : le déficit reprend tout seul, et on ne juge pas la balance de la semaine de maintien */
    await p.clock.setFixedTime(new Date('2026-12-15T15:00:00Z')); await p.evaluate(() => { closeAll(); RC = {}; delete S.settings.nck; render(); });
    assert.ok(await p.evaluate(() => !ojPause() && fdTarget().kcal < nutriPlan().tdee)); assert.equal(await p.evaluate(() => { const o = ojP(); return SuiviRules.verdict(o.g, o.P, ojWeek(o.g, coachWkKey()), {e: 0}, ojCis(), {}).code; }), 'retour', 'la balance de la semaine de maintien n’est pas jugée');
    assert.deepEqual(p.errs, []); await p.close();

    /* deux semaines lentes, plan bien suivi : −100 kcal proposé, appliqué sur un oui, jamais sous le plancher */
    p = await open(browser); await p.seed({goal: 'poids', food: 2100, set: {goal: 5}, days: [1, 2, 3, 5, 6], bend: '2026-11-16', bendRate: -.2, ci: [{w: '2026-11-30', t: 1, q: {}, c: 'attendre', fo: 'continuer'}]});
    const b0 = await p.evaluate(() => ({kc: fdTarget().kcal, fl: ojFloor()})); await p.evaluate(() => ojCiOpen()); await p.waitForSelector('#ojci .ojq'); await answer(p, GOOD); await p.click('#ojci [data-act="oj-ci-go"]'); await p.waitForSelector('#ojci .ojadj');
    t = await p.locator('#ojci').innerText(); assert.match(t, /Deux semaines lentes/); assert.match(t, /Enlever 100 kcal par jour/); assert.equal(await p.evaluate(() => fdTarget().kcal), b0.kc, 'rien ne change avant le oui');
    await p.click('#ojci [data-act="oj-adj"][data-v="1"]'); await p.waitForSelector('#ojci .ojadj.done'); const b1 = await p.evaluate(() => fdTarget().kcal); assert.equal(b1, b0.kc - 100); assert.ok(b1 >= b0.fl);
    /* le réglage automatique d'avant ne bouge plus dans le dos de la personne */
    assert.equal(await p.evaluate(() => { const v = S.settings.kAdj.v; S.settings.kAdj.t = 1; delete S.settings.nck; RC = {}; nutriPlan(); return S.settings.kAdj.v === v; }), true);
    /* refusé : noté, rien ne change */
    await p.seed({goal: 'poids', food: 2100, set: {goal: 5}, days: [1, 2, 3, 5, 6], bend: '2026-11-16', bendRate: -.2, ci: [{w: '2026-11-30', t: 1, q: {}, c: 'attendre', fo: 'continuer'}]}); await p.evaluate(() => ojCiOpen()); await answer(p, GOOD); await p.click('#ojci [data-act="oj-ci-go"]'); await p.waitForSelector('#ojci .ojadj');
    await p.click('#ojci [data-act="oj-adj"][data-v="0"]'); await p.waitForSelector('#ojci .ojadj.done'); assert.equal(await p.evaluate(() => fdTarget().kcal), b0.kc); assert.equal(await p.evaluate(() => S.suivi.ci[S.suivi.ci.length - 1].ok), 0);
    /* plan pas suivi : on règle la cause, aucune proposition de calories */
    await p.click('#ojci [data-act="oj-ci-redo"]'); await p.waitForSelector('#ojci .ojq'); await answer(p, {a: 2}); await p.click('#ojci [data-act="oj-ci-go"]'); await p.waitForSelector('#ojci .ojmsg'); t = await p.locator('#ojci').innerText(); assert.match(t, /On règle d’abord le quotidien/); assert.equal(await p.locator('#ojci .ojadj').count(), 0);
    /* un mot inquiétant : les ressources d'aide sont montrées, sans attendre l'IA */
    await p.click('#ojci [data-act="oj-ci-redo"]'); await p.waitForSelector('#ojcix'); await p.fill('#ojcix', 'je me fais vomir après les repas'); await answer(p, {a: 0}); await p.click('#ojci [data-act="oj-ci-go"]'); await p.waitForSelector('#ojci .crisis');
    assert.deepEqual(p.errs, []); await p.close();

    /* ---------- 4. Réussite et fin honnête ---------- */
    p = await open(browser, {game: true}); await p.seed({goal: 'force', fam: 1});
    assert.match(await p.locator('.ojcard').innerText(), /Squat \(Barre\) : 275 lb × 5/); assert.equal(await p.locator('.ojcard .ojpath.fam img').count(), 1, 'en mode Aventure, le familier marche sur le chemin');
    await p.evaluate(() => { S.history.push({id: 'win', date: '2026-12-07T17:00:00.000Z', routineId: 'c', routineName: 'Legs', duration: 50, exercises: [{name: 'Squat (Barre)', sets: [{w: 275, r: 5, done: true}, {w: 225, r: 5, done: true}, {w: 225, r: 5, done: true}]}]}); prcMemo = null; save(); render(); });
    await p.click('.ojcard [data-act="oj-win"]'); await p.waitForSelector('#ojwin');
    t = await p.locator('#ojwin').innerText(); assert.match(t, /Objectif atteint/); assert.match(t, /275 lb × 5/); assert.match(t, /5 semaines/); assert.match(t, /Coffre rare/); assert.match(t, /Parole tenue/); assert.ok(await p.fits('#ojwin .sbd'));
    await p.click('#ojwin [data-act="oj-win-ok"]'); await p.waitForSelector('#ojaw');
    st = await p.evaluate(() => ({on: ojOn(), h: S.suivi.h, ch: S.chests.filter(c => /^oj-/.test(c.id)).map(c => c.rar), se: !!(S.secrets || {}).obj, rw: S.suivi.rw}));
    assert.equal(st.on, false); assert.equal(st.h.length, 1); assert.equal(st.h[0].r, 'ok'); assert.equal(st.h[0].p, 100); assert.deepEqual(st.ch, [1]); assert.equal(st.se, true); assert.equal(st.rw, '2026-12-08');
    assert.match(await p.locator('#ojaw').innerText(), /Viser plus haut/);
    /* exercice jamais fait : le premier jour fait devient le départ (il ne compte pas comme du chemin) */
    await p.evaluate(() => { closeAll(); ojStart({k: 'force', ex: 'Tractions', r: 12, bw: 1, v: 0, v0: 0, a: '2026-12-01', d: '2027-03-01'}); S.history.push({id: 'tr1', date: '2026-12-02T12:00:00.000Z', routineName: 'Pull', duration: 20, exercises: [{name: 'Tractions lestées', sets: [{w: 0, r: 6, done: true}]}, {name: 'Tractions', sets: [{w: 0, r: 7, done: true}, {w: 0, r: 6, done: true}, {w: 0, r: 5, done: true}]}]}); save(); render(); });
    assert.deepEqual(await p.evaluate(() => { const o = ojP(); return [S.suivi.v0, o.P.p, S.suivi.tt]; }), [8, 0, 'Tractions : 12 répétitions'], 'le meilleur du premier jour (8 répétitions dans la routine du mercredi)');
    /* le bilan de la semaine fait : 10 Or une fois, donnés en quittant le bilan (jamais pour avoir accepté un ajustement) */
    await p.clock.setFixedTime(new Date('2026-12-15T15:00:00Z')); const g0 = await p.evaluate(() => { RC = {}; render(); ojCiOpen(); return goldN(); }); await p.waitForSelector('#ojci .ojq'); await answer(p, {...GOOD, o: 'imprevu'}); await p.click('#ojci [data-act="oj-ci-go"]'); await p.waitForSelector('#ojci .ojmsg');
    assert.equal(await p.evaluate(() => goldN()), g0); await p.click('#ojci [data-act="oj-ci-done"]'); await p.waitForTimeout(100); assert.equal(await p.evaluate(() => goldN()), g0 + 10);
    await p.evaluate(() => { ojCiOpen(); }); await p.click('#ojci [data-act="oj-ci-done"]'); await p.waitForTimeout(100); assert.equal(await p.evaluate(() => goldN()), g0 + 10, 'une seule fois');
    await p.clock.setFixedTime(new Date('2026-12-08T15:00:00Z'));
    /* un deuxième objectif atteint moins de 4 semaines après : la fête, pas de deuxième coffre */
    await p.evaluate(() => { closeAll(); ojStart({k: 'course', v: 5, v0: 3, ak: 'run', a: '2026-11-02', d: '2027-01-11'}); S.history.push({id: 'run5', date: '2026-12-07T12:00:00.000Z', routineName: 'Cardio', duration: 30, exercises: [{name: 'Course', sets: [{u: 'c', r: 30, km: 5.2, done: true}]}]}); save(); render(); ojWin(); }); await p.waitForSelector('#ojwin');
    assert.doesNotMatch(await p.locator('#ojwin').innerText(), /Coffre/); await p.click('#ojwin [data-act="oj-win-ok"]'); await p.waitForSelector('#ojaw'); assert.equal(await p.evaluate(() => S.chests.filter(c => /^oj-/.test(c.id)).length), 1);
    assert.deepEqual(p.errs, []); await p.close();

    /* poids atteint : la moyenne de la semaine y est → fête, calories au maintien, 4 semaines de maintien proposées */
    p = await open(browser); await p.seed({goal: 'poids', food: 1900, v: 194.5});
    assert.equal(await p.evaluate(() => ojP().P.st), 'atteint'); await p.click('.ojcard [data-act="oj-win"]'); await p.waitForSelector('#ojwin'); t = await p.locator('#ojwin').innerText(); assert.match(t, /200 → 193,7 lb/); assert.match(t, /6,3 lb en moins/); assert.doesNotMatch(t, /Coffre/, 'mode Sport : pas de coffre');
    /* une réussite constatée reste une réussite si la balance remonte un peu avant la fête */
    assert.equal(await p.evaluate(() => { S.body.push({id: 'x1', d: '2026-12-08', w: 197, m: {}}, {id: 'x2', d: '2026-12-07', w: 197.5, m: {}}); RC = {}; return ojP().P.hit; }), true);
    await p.click('#ojwin [data-act="oj-win-ok"]'); await p.waitForSelector('#ojaw'); assert.deepEqual(await p.evaluate(() => [S.settings.obj, !!S.settings.wGoal, ojOn()]), ['fit', false, false], 'le déficit s’arrête avec l’objectif');
    await p.click('#ojaw [data-act="oj-aw-maint"]'); await p.waitForSelector('#ojhub'); st = await p.evaluate(() => ({s: S.suivi, P: ojP().P, kc: fdTarget().kcal, td: nutriPlan().tdee}));
    assert.equal(st.s.k, 'maint'); assert.equal(st.s.w, 4); assert.equal(st.s.d, '2027-01-05'); assert.equal(st.kc, st.td); assert.match(await p.locator('#ojhub').innerText(), /Zone :/);
    assert.deepEqual(p.errs, []); await p.close();

    /* date passée sans y être : jamais un échec, le chemin fait et le choix */
    p = await open(browser); await p.seed({goal: 'poids', food: 1900, d: '2026-12-06'});
    assert.equal(await p.evaluate(() => ojP().P.st), 'fini'); await p.click('.ojcard [data-act="oj-end"]'); await p.waitForSelector('#ojend');
    t = await p.locator('#ojend').innerText(); assert.match(t, /Tu as fait 32 % du chemin/); assert.match(t, /ce chemin-là est fait, et il compte/); assert.match(t, /6,3 lb en moins/); assert.doesNotMatch(t, /échec|raté|échoué/i);
    await p.click('#ojend [data-act="oj-keep"]'); await p.waitForTimeout(250); st = await p.evaluate(() => ({s: S.suivi, P: ojP().P})); assert.ok(st.s.d > '2027-01-01'); assert.equal(st.s.la, '2026-12-08'); assert.equal(st.P.st, 'ok'); assert.ok(st.P.p > .3, 'le chemin déjà fait reste');
    /* arrêter soi-même : confirmation, puis ce qui a été fait */
    await p.evaluate(() => ojOpen()); await p.click('#ojhub [data-act="oj-stop"]'); await p.waitForSelector('.askc'); await p.click('.askc [data-askc="1"]'); await p.waitForSelector('#ojend');
    assert.match(await p.locator('#ojend').innerText(), /Suivi arrêté/); st = await p.evaluate(() => ({on: ojOn(), h: S.suivi.h, wg: !!S.settings.wGoal})); assert.equal(st.on, false); assert.equal(st.h[0].r, 'stop'); assert.equal(st.wg, true, 'le poids visé et le plan nutrition restent');
    await p.click('#ojend [data-act="oj-end-x"]'); await p.waitForTimeout(150); assert.equal(await p.locator('.ojinv').count(), 1);
    /* régularité : deux semaines manquées → on vise plus petit, sur un oui */
    await p.seed({goal: 'regul', noTrain: '2026-11-23'}); assert.match(await p.locator('.ojcard').innerText(), /3 jours d’entraînement par semaine/); await p.evaluate(() => ojCiOpen()); await p.waitForSelector('#ojci .ojq');
    assert.equal(await p.locator('#ojci .ojq').count(), 9, 'une question de plus : ce qui a bloqué'); await answer(p, {...GOOD, o: 'temps'}); await p.click('#ojci [data-act="oj-ci-go"]'); await p.waitForSelector('#ojci .ojadj');
    assert.match(await p.locator('#ojci').innerText(), /On vise plus petit/); await p.click('#ojci [data-act="oj-adj"][data-v="1"]'); await p.waitForSelector('#ojci .ojadj.done'); assert.equal(await p.evaluate(() => S.suivi.n), 2);
    assert.equal(await p.evaluate(() => ojPlanN('2026-11-23')), 3, 'les semaines d’avant restent jugées à 3 jours');
    assert.deepEqual(p.errs, []); await p.close();

    /* ---------- 5. Vrai entraîneur ---------- */
    p = await open(browser); await p.seed({goal: 'poids', food: 1900, perWk: -3});
    await p.evaluate(() => { S.settings.lab = 1; S.pt = {c: {u: 'coach1', n: 'Marie', t: Date.now() - 20 * 864e5, sh: {f: 0, w: 0, h: 0, g: 0}, ci: []}}; S.suivi.by = 'pt'; window.ptSent = 0; ptSync = async () => { window.ptSent++; return true; }; ptPing = async () => {}; RC = {}; save(); render(); });
    assert.deepEqual(await p.evaluate(() => { const g = ptSafe(JSON.stringify(ptSnap())).g; return [g.k, g.t, g.by, g.p > 0]; }), ['poids', 'Objectif de poids', 'pt', true], 'sans partage du poids, le poids visé reste chez le client');
    assert.match(await p.evaluate(() => { S.pt.c.sh.w = 1; return ptSafe(JSON.stringify(ptSnap())).g.t; }), /180 lb/);
    await p.evaluate(() => ojCiOpen()); await p.waitForSelector('#ojci .ojq'); await answer(p, {...GOOD, f: 2, v: 2, p: 1}); await p.fill('#ojcix', 'Semaine chargée au travail'); await p.click('#ojci [data-act="oj-ci-go"]'); await p.waitForSelector('#ojci .ojsend');
    t = await p.locator('#ojci').innerText(); assert.match(t, /Tu perds trop vite/); assert.match(t, /Dis-le à ton entraîneur/); assert.match(t, /C’est Marie qui ajuste ton plan/); assert.equal(await p.locator('#ojci .ojadj').count(), 0, 'avec un entraîneur, l’appli ne propose aucun ajustement');
    assert.match(await p.locator('#ojci .ojsend').innerText(), /Faim : difficile/); assert.doesNotMatch(await p.locator('#ojci .ojsend').innerText(), /[Dd]ouleur/, 'la douleur ne part que si elle est partagée');
    await p.click('#ojci [data-act="oj-ci-pt"]'); await p.waitForTimeout(200); st = await p.evaluate(() => ({ci: S.pt.c.ci, sent: window.ptSent}));
    assert.equal(st.sent, 1); assert.equal(st.ci.length, 1); assert.deepEqual([st.ci[0].e, st.ci[0].s, st.ci[0].f, st.ci[0].m, st.ci[0].wk], [5, 5, 5, 1, '2026-12-07']); assert.match(st.ci[0].x, /Motivation : basse.*Semaine chargée/);
    assert.equal(await p.evaluate(() => ptSafe(JSON.stringify(ptSnap())).ci.length), 1, 'le bilan arrive lisible chez l’entraîneur');
    /* l'entraîneur voit l'objectif suivi */
    assert.match(await p.evaluate(() => ptGoalHtml(ptSafe(JSON.stringify(ptSnap())))), /Objectif suivi[\s\S]*Tu es son suivi/);
    /* le lien est coupé : le suivi revient au coach de l'appli */
    assert.equal(await p.evaluate(() => { delete S.pt; ojTickSig = ''; RC = {}; ojTick(); return S.suivi.by; }), 'app');
    assert.deepEqual(p.errs, []); await p.close();

    /* ---------- 6. Synchro, carnet abîmé, poids visé changé, anglais et petit écran ---------- */
    p = await open(browser, {lang: 'en', width: 320}); await p.seed({goal: 'poids', food: 1900});
    assert.deepEqual(await p.evaluate(() => { const mk = (ci, rl) => ({settings: {unit: 'lb', dist: 'km'}, suivi: {on: 1, k: 'poids', a: '2026-11-02', rl, ci, au: {ms: {}}}}), b = mk([{w: '2026-11-30', c: 'bien'}], 2), h = mk([{w: '2026-11-30', c: 'bien'}, {w: '2026-12-07', c: 'peser'}], 3), t = mk([{w: '2026-11-30', c: 'bien'}, {w: '2026-12-07', c: 'attendre'}, {w: '2026-12-14', c: 'bien'}], 2);
      const m = mergeSnapshotValue(b, h, t); return [m.suivi.ci.map(x => x.w), m.suivi.rl, conflictPaths(b, h, t).length]; }), [['2026-11-30', '2026-12-07', '2026-12-14'], 3, 0], 'deux appareils : les bilans se réunissent, sans fenêtre de conflit');
    assert.deepEqual(await p.evaluate(() => { const s = carnetRepare({suivi: {on: 1, k: 7, a: 'x', ci: [1, {w: '2026-12-07'}, {w: 3}], h: 'oups', au: []}}).suivi; return [s.on, s.ci.length, s.h, s.au]; }), [undefined, 1, undefined, undefined]);
    assert.equal(await p.evaluate(() => { S.suivi = {on: 1, k: 'poids', a: '2026-11-02', ci: 'x', au: 5}; RC = {}; try { return ojCard().length > 0 && vDay().length > 0; } catch (e) { return String(e); } }), true, 'un suivi abîmé ne casse jamais Jour');
    await p.seed({goal: 'poids', food: 1900});
    t = await p.locator('.ojcard').innerText(); assert.match(t, /My goal/); assert.match(t, /Get down to 180 lb/); assert.match(t, /On track/); assert.match(t, /Week 6 of 15/); assert.ok(await p.fits('.ojcard'));
    await p.evaluate(() => ojOpen()); await p.waitForSelector('#ojhub .ojchart'); t = await p.locator('#ojhub').innerText(); assert.match(t, /Your follow-up/); assert.match(t, /Weigh-ins: 1 of 3/); assert.doesNotMatch(t, /semaine|Pesées|Entraînements|prévu|Ton |Tes /); assert.ok(await p.fits('#ojhub .sbd'));
    await p.evaluate(() => { closeAll(); ojCiOpen(); }); await p.waitForSelector('#ojci .ojq'); assert.ok(await p.fits('#ojci .sbd')); assert.ok(await p.evaluate(() => [...document.querySelectorAll('#ojci .ojqr button')].every(b => b.scrollWidth <= b.clientWidth + 1)), 'chaque réponse tient dans son bouton à 320 px');
    await answer(p, {...GOOD, e: 2, s: 2}); await p.click('#ojci [data-act="oj-ci-go"]'); await p.waitForSelector('#ojci .ojadj'); t = await p.locator('#ojci').innerText(); assert.match(t, /Your body is asking for a break/); assert.match(t, /Yes, apply it/); assert.doesNotMatch(t, /semaine|maintien|Oui|Ton /); assert.ok(await p.fits('#ojci .sbd'));
    /* poids visé changé dans le Profil : le suivi repart de maintenant ; poids visé retiré : le suivi s'arrête sans bruit */
    await p.evaluate(() => { closeAll(); S.settings.wGoal.v = 185; ojTickSig = ''; RC = {}; render(); }); st = await p.evaluate(() => S.suivi); assert.equal(st.v, 185); assert.equal(st.a, '2026-12-08'); assert.ok(st.d > '2026-12-20');
    await p.evaluate(() => { delete S.settings.wGoal; ojTickSig = ''; RC = {}; render(); }); assert.equal(await p.evaluate(() => ojOn()), false); assert.deepEqual(await p.evaluate(() => [S.suivi.h[0].r, S.suivi.h[0].t]), ['stop', 'Get down to 185 lb'], 'l’historique garde le titre');
    /* un nom d'exercice écrit par le joueur n'est jamais lu comme du code */
    await p.evaluate(() => { S.history.push({id: 'hx', date: '2026-12-07T12:00:00.000Z', routineName: 'Test', duration: 20, exercises: [{name: 'Mon exo <b id="pirate">x</b>', sets: [{w: 50, r: 5, done: true}]}]}); ojStart({k: 'force', ex: 'Mon exo <b id="pirate">x</b>', v: 80, r: 5, bw: 0, v0: 58, a: '2026-12-01', d: '2027-03-01'}); render(); ojOpen(); }); await p.waitForSelector('#ojhub');
    assert.equal(await p.evaluate(() => { const a = !!document.getElementById('pirate'); closeAll(); ojCiOpen(); const b = !!document.getElementById('pirate'); closeAll(); ojEnd(true); const c = !!document.getElementById('pirate'); closeAll(); return a || b || c || !!document.querySelector('.ojcard #pirate'); }), false);
    await p.evaluate(() => { delete S.suivi.no; ojNew(); }); await p.waitForSelector('#ojnew .ojopt'); t = await p.locator('#ojnew').innerText(); assert.match(t, /Lose weight/); assert.doesNotMatch(t, /poids|objectif/i); assert.ok(await p.fits('#ojnew .sbd'));
    assert.deepEqual(p.errs, []); await p.close();
    console.log('Suivi d’objectif : choix vérifié, carte et page, bilan et ajustements sur un oui, réussite et fin honnête, entraîneur, synchro, anglais à 320 px : OK');
  } finally { await browser.close(); }
}
main().catch(e => { console.error(e); process.exit(1); });
