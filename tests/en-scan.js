/* Test de traduction : ouvre tous les écrans de Runelift en anglais et signale les textes restés en français.
   Lancer : node tests/en-scan.js [adresse]   (par défaut http://localhost:8770/, servir le dossier avec python3 -m http.server 8770)
   Sortie : la liste des textes suspects par écran ; code de sortie 1 s'il en reste. */
const {chromium} = require('playwright');
const URL = process.argv[2] || 'http://localhost:8770/';
const ENGLISH_SHOP_QUOTE = '« Looking or buying? Starting tomorrow, I charge for looking. »';
const FR = /[àâçéèêëîïôûùüÿœ]|\b(le|la|les|des|du|une|un|et|ou|avec|pour|dans|sur|tes|ton|ta|mes|mon|ma|vos|votre|aucun|aucune|séance|séances|série|séries|semaine|jours?|aujourd|hier|demain|ajouter|démarrer|reprendre|terminer|modifier|supprimer|enregistrer|annuler|fermer|choisis|touche|encore|déjà|plus|moins|fois|poids|mesures?|récup|exercices?|minutes?|secondes?|heures?|mois|année|niveau|repos|charge|répétitions|objectif|historique|réglages|statistiques)\b/i;
const OK = /^(OK|Mon|EVERY MINUTE|Every minute|Français|Upper|Lower|Push|Pull|Legs|PPL|RPE|RIR|XP|kg|lb|km|min|s|Runelift|Barnabé|Cardio|Total|Volume|Records?|Note|Notes|Superset|Focus|Guide|Plan|Stop|Pause|Go|Max|Score|Sets?|Reps?|Top|Bonus|Combo|Raid|Boss|Rang|Arsenal|Bestiaire|Dragon|Liche|Kraken|Mimic)$/;
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({viewport: {width: 390, height: 844}}); const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.goto(URL); await p.waitForTimeout(1200);
  await p.evaluate(() => { S.settings.onboarded = true; S.settings.game = true; S.settings.lang = 'en'; S.settings.tour = {main: 1, wo: 1}; const D = 864e5;
    for (let i = 0; i < 12; i++) S.history.push({id: 'h' + i, routineName: 'Push', date: new Date(Date.now() - (24 - i * 2) * D).toISOString(), duration: 50, exercises: [{name: 'Bench Press', sets: [{w: 60 + i, r: 8}, {w: 60, r: 8}]}, {name: 'Squat', sets: [{w: 100, r: 5}]}]});
    S.routines = [{id: 'r1', name: 'Push', exercises: [{name: 'Bench Press', sets: 3, reps: '8'}]}]; for (let i = 0; i < 10; i++) S.body.push({d: new Date(Date.now() - i * D).toISOString().slice(0, 10), w: 180 + i * .2}); saveLocal(); });
  await p.reload(); await p.waitForTimeout(1500);
  const views = await p.evaluate(() => Object.keys(VIEWS).filter(v => !['workout', 'redit', 'stplay', 'exdetail', 'setp', 'compare', 'clive'].includes(v)));
  const setp = await p.evaluate(() => Object.keys(SETP));
  const grab = () => p.evaluate(() => { const t = []; ['#app', '#title', '.modal', '#nav'].forEach(sel => document.querySelectorAll(sel).forEach(el => t.push(...el.innerText.split('\n')))); return t.map(x => x.trim()).filter(Boolean); });
  const out = {};
  const check = async (name, fn) => { try { await p.evaluate(fn[0], fn[1]); } catch (e) { out[name] = ['ERREUR ' + e.message]; return; } await p.waitForTimeout(350);
    const L = (await grab()).filter(x => FR.test(x) && !OK.test(x) && x !== ENGLISH_SHOP_QUOTE && !/Bench Press|Squat|Push|@/.test(x)); if (L.length) out[name] = [...new Set(L)].slice(0, 12); };
  const ROOT = ['train', 'cardio', 'stretch', 'timers', 'guild', 'friends', 'profile'];
  for (const v of views) await check(v, [v => { closeAll(); if (['train', 'cardio', 'stretch', 'timers', 'guild', 'friends', 'profile'].includes(v)) { setRoot(v); render(); } else { setRoot('profile'); render(); go(v); } }, v]);
  for (const k of setp) await check('Réglages:' + k, [k => { closeAll(); setRoot('settings'); render(); go('setp', {k}); }, k]);
  for (const [nm, f] of [['marchand', () => shopOpen()], ['arbre du héros', () => attrOpen()], ['sac de potions', () => { fakeAct('pot-bag'); }], ['comment gagner XP', () => fakeAct('xp-info')], ['nouvelle mesure', () => { bodyTab = 'mes'; setRoot('profile'); render(); go('measures'); const d = document.getElementById('bodyNew'); if (d) d.open = true; }], ['défi', () => { chDraft = {f: 'x', k: 'vol', g: 'pu10', b: 0, d: 7}; modal('<div id="chbox"></div>'); chPaint(); }], ['record', () => prWin({name: 'Bench Press'}, {w: 100, r: 5}, true)], ['forme du jour', () => { closeAll(); setRoot('train'); render(); }]])
    await check(nm, [new Function('f', 'closeAll(); (' + f.toString() + ')();'), null]);
  await check('exdetail', [() => { closeAll(); setRoot('profile'); render(); go('exdetail', {n: 'Bench Press'}); }, null]);
  await check('workout', [() => { closeAll(); S.routines.unshift({id: 'rt', name: 'Test', exercises: [{name: 'Bench Press', sets: 3, reps: '8'}]}); startWorkout('rt'); closeAll(); }, null]);
  await check('fin de séance', [() => { S.active.exercises.forEach(e => e.sets.forEach(s => { s.done = true; s.r = s.r || 8; s.w = s.w || 60; })); finishWorkout(); }, null]);
  const n = Object.values(out).reduce((t, x) => t + x.length, 0);
  for (const [k, L] of Object.entries(out)) console.log(`\n[${k}]\n  ` + L.join('\n  '));
  console.log(`\n${n} texte(s) suspect(s) sur ${Object.keys(out).length} écran(s). Erreurs JS : ${errs.length}`); errs.slice(0, 5).forEach(e => console.log('  ' + e));
  await b.close(); process.exit(n || errs.length ? 1 : 0);
})();
