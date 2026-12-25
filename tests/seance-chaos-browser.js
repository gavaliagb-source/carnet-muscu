const assert = require('node:assert/strict');
const {APP_VERSION} = require('../runelift-config');

/* Séance faite au téléphone avec de vrais touchers, au hasard mais rejouable (graine), pendant que tout bouge autour : autre onglet, téléphone plié ou tourné, appli mise en veille,
   appli fermée puis rouverte, synchro du compte avec une vieille copie, repos ajusté, mode plein écran. Après chaque geste : aucune série cochée, charge ou répétition n'a changé
   toute seule, et l'écran montre exactement ce qui est enregistré.   Usage : node tests/seance-chaos-browser.js http://localhost:8770/ [séances] [graine] */
const N = +process.argv[3] || 6, SEED = +process.argv[4] || 1, rng = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
(async () => {
  const browser = await require('playwright')[process.env.NAVIGATEUR || 'chromium'].launch(), bad = []; let gestes = 0;
  for (let g = SEED; g < SEED + N; g++) {
    const page = await browser.newPage({viewport: {width: 390, height: 844}, serviceWorkers: 'block', hasTouch: true}), errors = [], R = rng(g * 104729), pick = a => a[Math.floor(R() * a.length)], trace = [];
    page.setDefaultTimeout(8000); page.on('pageerror', e => { if (!/access control checks/.test(e.message)) errors.push(e.message); }); /* Safari : lecture coupée par un rechargement, sans effet */ page.on('dialog', d => d.accept()); await page.route(/^https:\/\//, r => r.abort());
    await page.addInitScript(([v, game]) => { if (!localStorage.getItem('carnet-muscu-v1')) localStorage.setItem('carnet-muscu-v1', JSON.stringify({settings: {onboarded: true, game, lang: 'fr', unit: 'kg', seenVer: v, newsDay: '2099-01-01', obAsk: true, tour: {main: 1, wo: 1}, name: 'Test', sfx: false, sound: false}, history: [],
      routines: [{id: 'r1', name: 'Jour A', exercises: [{name: 'Squat (Barre)', sets: 3, reps: '5', weight: 60}, {name: 'Développé couché (Barre)', sets: 3, reps: '5', weight: 50, ss: 'A'}, {name: 'Curl biceps (Haltères)', sets: 3, reps: '10', weight: 12, ss: 'A'}, {name: 'Tractions', sets: 2, reps: '8'}]}]})); }, [APP_VERSION, g % 2 === 0]);
    const boot = async () => { await page.goto(process.argv[2] || 'http://localhost:8770/'); await page.waitForFunction(() => window.rlBoot, null, {timeout: 20000}); await page.evaluate(nav => { if (nav !== 'chromium') window.bwWarn = {Tractions: 1}; /* fenêtre d'aide vérifiée sous Chrome ; ailleurs, l'essai plus lent la recevait avant son toucher */ closeAll(); if (S.active) { openWorkout(); render(); } }, process.env.NAVIGATEUR || 'chromium'); };
    await boot(); await page.evaluate(() => { startWorkout('r1'); saveLocalNow(); });
    const lire = () => page.evaluate(() => S.active.exercises.map(e => e.sets.map(s => [!!s.done, String(s.w), String(s.r)])));
    const ecran = () => page.evaluate(() => { const o = []; document.querySelectorAll('.check[data-act="done"]').forEach(b => { const e = +b.dataset.e, s = +b.dataset.s, row = b.closest('.set,.setr,.swp') || b.parentElement, w = document.querySelector(`input[data-in="w"][data-e="${e}"][data-s="${s}"]`), r = document.querySelector(`input[data-in="r"][data-e="${e}"][data-s="${s}"]`), x = S.active.exercises[e].sets[s]; const on = !!b.closest('.done'); if (on !== !!x.done || (r && r.value !== String(x.r)) || (w && (+w.value.replace(',', '.') || 0) !== (+x.w || 0))) o.push([e, s, on, w && w.value, r && r.value, x]); }); return o; });
    let att = await lire();
    try { for (let i = 0; i < 60; i++) {
      const d = R(), e = Math.floor(R() * att.length), s = Math.floor(R() * att[e].length); let nom = '', touche = null; await page.evaluate(() => closeAll());
      const sel = q => page.locator(`${q}[data-e="${e}"][data-s="${s}"]`).first(), la = async q => (await sel(q).count()) && await sel(q).isVisible();
      /* la ligne au milieu de l'écran, sans fenêtre d'aide ouverte ; si le bouton reste caché ou bouge sans arrêt, c'est un vrai problème */
      const tape = async () => { await page.evaluate(() => document.activeElement && document.activeElement.blur()); await page.waitForTimeout(700); await page.evaluate(() => closeAll()); await sel('.check').evaluate(b => b.scrollIntoView({block: 'center'})); await sel('.check').click(); };
      if (d < .3) { if (await la('.check')) { nom = `coche ${e}/${s}`; const f = att[e][s][0]; await tape(); touche = [e, s]; const n = (await lire())[e][s]; assert.equal(n[0], !f, nom); } }
      else if (d < .42) { if (await la('input[data-in="w"]')) { const v = String(20 + Math.floor(R() * 100)); nom = `charge ${e}/${s} = ${v}`; await sel('input[data-in="w"]').fill(v); touche = [e, s]; if (R() < .5) { nom += ' puis coche'; const f = att[e][s][0]; await sel('.check').evaluate(b => b.scrollIntoView({block: 'center'})); await sel('.check').click(); assert.equal((await lire())[e][s][0], !f, nom); } assert.equal((await lire())[e][s][1], v, nom); } }
      else if (d < .52) { if (await la('input[data-in="r"]')) { const v = String(1 + Math.floor(R() * 15)); nom = `reps ${e}/${s} = ${v}`; await sel('input[data-in="r"]').fill(v); touche = [e, s]; assert.equal((await lire())[e][s][2], v, nom); } }
      else if (d < .6) { nom = 'autre onglet et retour'; await page.evaluate(() => { setRoot('profile'); render(); }); await page.waitForTimeout(60); await page.evaluate(() => { openWorkout(); }); }
      else if (d < .68) { const v = pick([[390, 844], [800, 720], [344, 882], [844, 390]]); nom = 'plié ou tourné ' + v; await page.setViewportSize({width: v[0], height: v[1]}); await page.waitForTimeout(120); }
      else if (d < .75) { nom = 'veille et retour'; await page.evaluate(() => { const v = x => { Object.defineProperty(document, 'hidden', {configurable: true, get: () => x}); Object.defineProperty(document, 'visibilityState', {configurable: true, get: () => x ? 'hidden' : 'visible'}); document.dispatchEvent(new Event('visibilitychange')); }; v(true); v(false); }); await page.waitForTimeout(80); }
      else if (d < .81) { nom = 'appli fermée puis rouverte'; await boot(); }
      else if (d < .88) { nom = 'synchro avec une vieille copie'; await page.evaluate(() => { const mine = accountSnapshot(), old = clone(mine); old.syncWorkout.exercises.forEach(x => x.sets.forEach(y => { y.done = false; y.r = ''; })); const base = clone(old); old.settings.name = 'Autre' + Math.random(); applyAccount(reconcileAccount(base, mine, old)); RC = {}; DV++; saveLocal(true); render(); }); }
      else if (d < .94) { nom = 'repos'; await page.evaluate(() => { if (timerEnd) fakeAct(Math.random() < .5 ? 'timer-add' : 'timer-stop', {}); }); }
      else { nom = 'affichage redemandé'; await page.evaluate(() => { for (let k = 0; k < 5; k++) render(); }); }
      if (!nom) continue; gestes++; trace.push(nom); await page.waitForTimeout(25);
      const ap = await lire(); ap.forEach((x, a) => x.forEach((y, b) => { if (touche && touche[0] === a && touche[1] === b) return; const z = att[a][b];
        /* cocher une série peut proposer sa charge aux séries suivantes pas encore faites du même exercice */
        if (touche && touche[0] === a && !z[0] && !y[0] && y[2] === z[2]) return;
        assert.deepEqual(y, z, `${nom} : la série ${a}/${b} a changé toute seule`); }));
      att = ap; const ec = await ecran(); assert.deepEqual(ec, [], `${nom} : écran différent de ce qui est enregistré`); assert.deepEqual(errors, [], nom);
    } } catch (x) { bad.push(`graine ${g} : ${String(x.message).slice(0, 900)}\n    ${trace.slice(-8).join(' | ')}`); }
    await page.close();
  }
  await browser.close(); console.log(`Séance au téléphone, pires conditions : ${N} séances, ${gestes} gestes, ${bad.length} séances ratées`); if (bad.length) { console.log(bad.slice(0, 5).join('\n')); process.exit(1); }
})().catch(e => { console.error(e); process.exit(1); });
