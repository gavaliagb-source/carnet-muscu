const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {APP_VERSION} = require('../runelift-config');

/* 12.208.0 : voix des familiers (fam-voice.js). Le familier actif parle avec ses propres phrases (fam/voix/<préfixe>.json),
   selon le moment et son stade, sans redire une phrase avant d'avoir tout dit ; il écrit lettre par lettre ; rien pendant une méditation. */
async function main() {
  const browser = await chromium.launch({headless: true});
  const page = await browser.newPage({viewport: {width: 390, height: 844}, timezoneId: 'America/Toronto', locale: 'fr-CA', serviceWorkers: 'block'});
  page.setDefaultTimeout(9000); const errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.route(/^https:\/\//, route => route.abort());
  await page.addInitScript(v => { if (!localStorage.getItem('carnet-muscu-v1')) localStorage.setItem('carnet-muscu-v1', JSON.stringify({settings: {onboarded: true, game: true, lang: 'fr', seenVer: v, obAsk: true, tour: {main: 1, wo: 1, guild: 1}, name: 'Test', sfx: false}})); }, APP_VERSION);
  await page.goto(process.argv[2] || 'http://localhost:8770/');
  await page.waitForFunction(() => typeof compSt === 'function' && typeof FamVoice === 'object' && typeof render === 'function');
  await page.evaluate(() => {
    try { obClose(); } catch (e) {} closeAll();
    const d = k => new Date(Date.now() - k * 864e5).toISOString();
    S.history = [9, 7, 5, 3].map(k => ({id: 'h' + k, date: d(k), routineName: 'A', duration: 40, exercises: [{name: 'Squat', sets: [{w: 100, r: 5, done: true}, {w: 100, r: 5, done: true}]}]}));
    S.comp = {own: {panda: {h: 20, at: d(60)}}, act: 'panda', rz: 1}; S.familiars = {list: {panda: {xp: 300, ev: 0}}, active: 'panda'}; save();
    FamVoice.warm();
  });
  await page.waitForFunction(() => !!FamVoice._data.panda, null, {timeout: 5000});
  const pool = (m, st = 0) => page.evaluate(([m, st]) => FamVoice.pool(FamVoice._data.panda, m, st, {seances: 9, jours: 60, ex: 'Squat'}).map(x => x.fr), [m, st]);
  const typed = async sel => { await page.waitForFunction(s => { const e = document.querySelector(s); return e && e.textContent.length > 2 && !e.classList.contains('fvtyping'); }, sel, {timeout: 9000}); return page.locator(sel).first().textContent(); };

  /* stades : un bébé ne dit que ses phrases (et celles de tous les stades), jamais celles de l'adulte */
  const babyRest = await pool('rest', 0), adultRest = await pool('rest', 2);
  assert.ok(babyRest.length >= 24 && adultRest.length >= 30, `assez de phrases de repos (${babyRest.length}, ${adultRest.length})`);
  assert.ok(!babyRest.some(x => /\{|de plus sur Sombreval/.test(x)), 'pas de phrase d’adulte pour un bébé');

  /* anti-répétition : sur un tour complet, toutes les phrases sortent une fois */
  const many = await page.evaluate(() => { const n = FamVoice.pool(FamVoice._data.panda, 'set', 0).length, got = []; for (let i = 0; i < n; i++) got.push(FamVoice.line('set')[0]); return {n, uniq: new Set(got).size}; });
  assert.equal(many.uniq, many.n, 'jamais deux fois la même avant d’avoir tout dit');
  const after = await page.evaluate(() => JSON.parse(localStorage.getItem('rl-fv')).panda.set.length);
  assert.ok(after >= 1, 'mémoire des phrases dites gardée sur l’appareil');

  /* séance : 1re série = début, les autres une sur trois, la dernière = fin des séries */
  await page.evaluate(() => { S.active = {routineId: null, routineName: 'Test', start: new Date().toISOString(), exercises: [{name: 'Squat', target: {sets: 4, reps: '5'}, rest: 90, sets: [1, 2, 3, 4].map(() => ({w: 100, r: 5, done: false}))}]}; save(); openWorkout(); });
  await page.click('[data-act="done"][data-e="0"][data-s="0"]');
  const first = await typed('.cprx q');
  const firstOk = [...await pool('start'), ...await pool('night'), ...await pool('morn'), ...await pool('back')];
  assert.ok(firstOk.includes(first), '1re série : phrase de début : ' + first);
  await page.evaluate(() => { cpRxT = 0; });
  for (const s of [1, 2]) { await page.evaluate(() => { cpRxT = 0; }); await page.click(`[data-act="done"][data-e="0"][data-s="${s}"]`); }
  await page.evaluate(() => { cpRxT = 0; document.querySelectorAll('.cprx').forEach(x => x.remove()); });
  await page.click('[data-act="done"][data-e="0"][data-s="3"]');
  const last = await typed('.cprx q');
  assert.ok((await pool('last')).includes(last), 'dernière série : ' + last);

  /* repos : la phrase s'écrit sous le grand minuteur */
  await page.evaluate(() => { compLineT = null; bigTimerOpen(); });
  const rest = await typed('#btcq');
  assert.ok(babyRest.includes(rest), 'phrase de repos du bébé : ' + rest);
  await page.evaluate(() => bigTimerClose());

  /* fin de séance : la phrase de fin dans le bilan */
  await page.evaluate(() => finishWorkout());
  const end = await typed('.modal .fvq');
  assert.ok([...await pool('end'), ...await pool('big')].includes(end), 'fin de séance : ' + end);
  await page.evaluate(() => closeAll());

  /* légende : sur la fiche et au choix de l'œuf */
  await page.evaluate(() => compInfo());
  assert.match(await page.locator('.modal .cpftrait').textContent(), /renard de nuit/);
  await page.click('.modal [data-act="lore-f"]');
  assert.match(await page.locator('.modal .lore p').last().textContent(), /Sombreval/);
  await page.evaluate(() => closeAll());

  /* méditation : un mot pendant la préparation, sans bulle ; rien pendant ; un mot écrit sans son à la fin */
  await page.evaluate(() => medStart('mf', {dur: 1}));
  await page.waitForSelector('#medbox .fvst');
  assert.ok((await pool('med_pre')).includes(await page.locator('#medbox .fvst q').textContent()));
  assert.equal(await page.evaluate(() => FamVoice.say('set')), false, 'aucune bulle par-dessus une méditation');
  await page.evaluate(() => { medBegin(); medp.run -= 40000; medFinish(true); });
  const med = await typed('#medbox .fvq');
  assert.ok((await pool('med_end')).includes(med), 'fin de méditation : ' + med);
  await page.evaluate(() => { medStop(); closeAll(); });

  /* coach : il reçoit le caractère du familier et parle avec sa voix */
  const per = await page.evaluate(() => coachPerTxt());
  assert.match(per, /renard de nuit surexcité/); assert.match(per, /encore bébé/);
  assert.deepEqual(await page.evaluate(() => [coachPitch(), coachTimbre()]), [1, 4]);

  /* sans le mode Aventure, aucun familier ne parle */
  await page.evaluate(() => { S.settings.game = false; });
  assert.equal(await page.evaluate(() => FamVoice.say('set')), false);
  assert.deepEqual(errors, []);
  await browser.close();
  console.log('Voix des familiers : OK');
}
main().catch(e => { console.error(e); process.exit(1); });
