const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {APP_VERSION} = require('../runelift-config');

/* 12.269.0 : l'écran de séance est mis à jour sur place (morphTo) au lieu d'être recréé à chaque série cochée.
   Vérifie qu'après plusieurs actions l'écran est le même qu'un écran recréé de zéro, que les miniatures déjà chargées
   restent visibles (classe ok), qu'un champ en cours de saisie garde sa valeur et son focus, et que les mêmes nœuds sont gardés.
   Usage : node tests/seance-morph-browser.js http://localhost:8770/ */
const BASE = process.argv[2] || 'http://localhost:8770/';

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({viewport: {width: 390, height: 844}, locale: 'fr-CA', reducedMotion: 'reduce'});
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route(/^https:\/\//, route => route.abort());
  await page.addInitScript(version => {
    if (localStorage.getItem('carnet-muscu-v1')) return;
    localStorage.setItem('carnet-muscu-v1', JSON.stringify({
      settings: {onboarded: true, game: true, lang: 'fr', seenVer: version, obAsk: true, tour: {main: 1, wo: 1}, name: 'Test', sfx: false},
      routines: [{id: 'r0', name: 'Jour A', exercises: [{name: 'Squat (Barre)', sets: [{w: 100, r: 5}]}, {name: 'Développé couché (Barre)', sets: [{w: 60, r: 8}]}, {name: 'Curl biceps (Haltères)', sets: [{w: 12, r: 10}]}]}],
      history: [{id: 'h1', date: new Date(Date.now() - 2 * 864e5).toISOString(), routineName: 'Jour A', exercises: [{name: 'Squat (Barre)', sets: [{w: 95, r: 5, done: true}]}]}]
    }));
  }, APP_VERSION);
  await page.goto(BASE);
  await page.waitForFunction(() => typeof render === 'function' && typeof morphTo === 'function');
  const res = await page.evaluate(async () => {
    try { obClose(); } catch (e) {}
    closeAll(); startWorkout('r0');
    const wait = ms => new Promise(r => setTimeout(r, ms)), q = s => document.querySelector(s), out = {diffs: [], imgs: [], kept: null, focus: null};
    await wait(600); closeAll();
    const clean = h => h.replace(/ data-ic="1"/g, '').replace(/ aria-label="[^"]*"/g, '').replace(/ class="check pop"/g, ' class="check "').replace(/class="bart hit /g, 'class="bart ') /* coup sur le boss : classe posée un instant après l'affichage */.replace(/<span class="bdmg[^"]*">[^<]*<\/span>/g, '') /* dégâts du boss : bulle ajoutée un instant puis retirée */.replace(/\s+/g, ' ');
    const imgs = app => [...app.querySelectorAll('img.thi')].filter(i => i.complete && i.naturalWidth).every(i => i.classList.contains('ok'));
    const compare = async label => {
      await wait(200); closeAll(); justChk = null; render(); await wait(200);
      const app = document.getElementById('app'), morphed = clean(app.innerHTML), okMorph = imgs(app);
      app.dataset.mv = 'x'; render(); await wait(300);
      const fresh = clean(document.getElementById('app').innerHTML);
      if (morphed !== fresh) { let k = 0; while (morphed[k] === fresh[k]) k++; out.diffs.push(label + ' : ' + morphed.slice(Math.max(0, k - 60), k + 60) + ' ≠ ' + fresh.slice(Math.max(0, k - 60), k + 60)); }
      if (!okMorph) out.imgs.push(label);
    };
    const card = q('#wex0');
    q('[data-act="done"][data-e="0"][data-s="0"]').click();
    await wait(200);
    out.kept = q('#wex0') === card;
    await compare('série cochée');
    q('[data-act="add-set"][data-e="1"]').click(); await compare('série ajoutée');
    q('[data-act="done"][data-e="1"][data-s="1"]').click(); await compare('2e série cochée');
    q('[data-act="done"][data-e="0"][data-s="0"]').click(); await compare('série décochée');
    const inp = q('input[data-in="w"][data-e="2"][data-s="0"]'); inp.focus(); inp.value = '14';
    render(); await wait(100);
    out.focus = document.activeElement === inp && inp.value === '14';
    return out;
  });
  assert.equal(res.kept, true, 'la carte d’exercice doit être gardée, pas recréée');
  assert.deepEqual(res.diffs, [], 'écran mis à jour sur place différent d’un écran neuf');
  assert.deepEqual(res.imgs, [], 'miniatures déjà chargées cachées après la mise à jour');
  assert.equal(res.focus, true, 'le champ en cours de saisie doit garder sa valeur et son focus');
  assert.deepEqual(errors, []);
  console.log('Séance mise à jour sur place : identique à un écran neuf, cartes gardées, miniatures visibles, saisie en cours gardée.');
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
