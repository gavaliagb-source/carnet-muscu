/* Captures d'écran pour la fiche Play Store (12.171.0).
   Usage : python3 -m http.server 8770 (racine), puis node scripts/store-shots.js http://localhost:8770/ <dossier> [fr|en]
   Donne <dossier>/raw-<lang>-<nom>.png (1080 × 1920 environ, écran de 412 × 732 à 2,625×). */
const {chromium} = require('playwright');
const BASE = process.argv[2] || 'http://localhost:8770/', OUT = process.argv[3] || '/tmp/shots', LANG = process.argv[4] || 'fr';
const fs = require('fs'); fs.mkdirSync(OUT, {recursive: true});
(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({viewport: {width: 412, height: 732}, deviceScaleFactor: 2.625, hasTouch: true, isMobile: true, locale: LANG === 'en' ? 'en-US' : 'fr-CA', serviceWorkers: 'block'});
  const page = await ctx.newPage(); page.setDefaultTimeout(15000); page.on('pageerror', e => console.log('JS', e.message));
  await page.clock.setFixedTime(new Date('2026-12-10T17:30:00-05:00'));
  await page.route(/^https:\/\//, r => r.abort());
  await page.addInitScript(lang => { localStorage.setItem('carnet-muscu-v1', JSON.stringify({settings: {onboarded: true, game: true, lang, unit: 'lb', theme: 'oled', seenVer: '99.0.0', newsDay: '2099-01-01', obAsk: true, guideOff: 1, cbHide: 1, hlthOk: 1, ugcOk: '2026-12-01', tour: {main: 1, wo: 1}, tips: {}, name: 'Alex', sex: 'm', ht: 178, goal: 4, obj: 'muscle', dob: '1995-04-12', me: {h: 178, age: 31, sex: 'm'}}})); }, LANG);
  await page.goto(BASE); await page.waitForFunction(() => typeof vFood === 'function' && typeof Village === 'object');
  await page.evaluate(() => { window.tipTest = 0; try { obClose(); } catch (e) {} closeAll(); });
  const shot = async (name, fn, wait = 900) => { await page.evaluate(fn); await page.waitForTimeout(wait); await page.evaluate(() => { document.querySelectorAll('.toast,#toast,.tst').forEach(x => x.remove()); window.scrollTo(0, 0); }); await page.screenshot({path: `${OUT}/raw-${LANG}-${name}.png`}); console.log('ok', name); };

  /* Données d'exemple : 8 semaines de séances, poids, journal alimentaire */
  await page.evaluate(() => {
    const en = isEN(), day = n => { const d = new Date(); d.setDate(d.getDate() - n); d.setHours(18, 0, 0, 0); return d.toISOString(); };
    const R = [[T('Haut A', 'Upper A'), [['Développé couché (Barre)', 175, 8], ['Rowing barre', 155, 10], ['Développé militaire (Haltères)', 50, 10], ['Tirage vertical (Câble)', 130, 12]]],
      [T('Bas A', 'Lower A'), [['Squat (Barre)', 245, 6], ['Soulevé de terre roumain (Barre)', 200, 8], ['Presse à cuisses', 400, 12], ['Mollets debout (Machine)', 180, 15]]],
      [T('Haut B', 'Upper B'), [['Développé incliné (Haltères)', 65, 10], ['Tractions', 0, 8], ['Élévations latérales (Haltères)', 20, 15], ['Curl haltères', 30, 12]]]];
    S.routines = R.map(([n, ex], i) => ({id: 'r' + i, name: n, exercises: ex.map(([name, w, r]) => ({name, sets: 3, reps: String(r), weight: w}))}));
    S.history = []; let k = 0;
    for (let n = 56; n >= 1; n--) { if (![1, 3, 5].includes(new Date(day(n)).getDay())) continue; const [rn, ex] = R[k % 3], g = 1 + (56 - n) * 0.0025; k++;
      S.history.push({id: 'h' + n, routineName: rn, date: day(n), duration: 52 + (n % 9), exercises: ex.map(([name, w, r]) => ({name, sets: [0, 1, 2].map(j => ({w: Math.round(w * g * 2) / 2, r: r - (j === 2 ? 1 : 0), done: true}))}))}); }
    S.body = []; for (let n = 60; n >= 0; n -= 3) { const d = new Date(); d.setDate(d.getDate() - n); S.body.push({id: 'b' + n, d: dkey(d), w: +(182 - (60 - n) * 0.08 + (n % 7 ? 0.4 : -0.4)).toFixed(1), m: {}}); }
    S.stretchLog = [2, 5, 9].map(n => ({id: 's' + n, date: day(n), name: T('Mobilité des hanches', 'Hip mobility'), sec: 600, items: []}));
    S.medLog = [4, 8].map(n => ({id: 'm' + n, date: day(n), kind: 'coh', name: T('Cohérence cardiaque', 'Coherent breathing'), sec: 300}));
    const d = dkey(new Date()), e = (id, m, n, q, k, p, c, f) => ({id, m, n, ref: 'x' + id, per: {k, p, c, f, fi: 3}, q, ul: '100 g', ug: 100});
    S.food = {log: {[d]: [e('a', 0, T('Gruau aux bleuets', 'Blueberry oatmeal'), 2.5, 150, 5, 26, 3), e('b', 0, T('Yogourt grec', 'Greek yogurt'), 1.75, 97, 10, 4, 5), e('c', 1, T('Poulet grillé', 'Grilled chicken'), 1.8, 165, 31, 0, 3.6), e('d', 1, T('Riz basmati', 'Basmati rice'), 1.5, 130, 2.7, 28, 0.3), e('g', 1, T('Brocoli', 'Broccoli'), 1.2, 34, 2.8, 7, 0.4), e('h', 3, T('Amandes', 'Almonds'), 0.3, 579, 21, 22, 50)]}, mine: [], meals: [], wm: {[d]: 1500}};
    try { fdSync(d, true); } catch (x) {}
    S.mats = {ore: 140, wood: 120, herb: 95}; S.village = {...(S.village || {}), house: 3, refuge: 2, forge: 3, alchemy: 2, sanctuary: 1, runes: 2, monument: 2};
    save();
  });

  await shot('jour', () => { setRoot('train'); go('day'); render(); });
  await shot('seance', () => { startWorkout('r0'); const a = S.active; a.exercises[0].sets.forEach(s => s.done = true); a.exercises[1].sets[0].done = true; a.start = Date.now() - 23 * 60e3; render(); }, 1200);
  await page.evaluate(() => { S.active = null; save(); closeAll(); });
  await shot('journal', () => { setRoot('food'); render(); });
  await shot('coach', () => { coachS.msgs = [{r: 'u', t: T('Mon épaule droite tire un peu au développé couché. Je fais quoi aujourd’hui ?', 'My right shoulder feels a bit tight on bench press. What should I do today?')}, {r: 'a', t: T('Bonne idée de m’en parler avant la séance. Aujourd’hui, garde le haut du corps mais sans douleur :\n\n• Remplace le développé couché à la barre par le développé aux haltères, prise neutre, 3 × 10 à 50 lb.\n• Garde le rowing et le tirage : ils renforcent l’arrière de l’épaule.\n• Ajoute 2 × 15 rotations externes à l’élastique en échauffement.\n\nSi la douleur monte au-dessus de 3 sur 10, arrête l’exercice. Veux-tu que j’adapte ta séance Haut A ?', 'Good call telling me before your workout. Today, keep the upper body but pain-free:\n\n• Swap barbell bench press for neutral-grip dumbbell press, 3 × 10 at 50 lb.\n• Keep rows and pulldowns: they strengthen the back of the shoulder.\n• Add 2 × 15 band external rotations in your warm-up.\n\nIf the pain goes above 3 out of 10, stop the exercise. Want me to adapt your Upper A workout?')}]; setRoot('coach'); render(); setTimeout(() => { const c = document.getElementById('coachsc'); if (c) c.scrollTop = 0; }, 600); }, 1500);
  await shot('muscles', () => { setRoot('profile'); go('muscles'); render(); }, 1500);
  await shot('stats', () => { setRoot('profile'); go('bilans'); render(); }, 1500);
  await shot('profil', () => { setRoot('profile'); render(); }, 1500);
  await shot('village', () => { setRoot('village'); render(); }, 3500);
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
