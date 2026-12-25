const assert = require('node:assert/strict');
const pw = require('playwright');
const {APP_VERSION} = require('../runelift-config');

/* Appli ouverte dans deux onglets (navigateur), utilisée tantôt dans l'un, tantôt dans l'autre, au hasard mais rejouable. Rien de ce qui est fait dans un onglet ne disparaît :
   séries cochées, séances terminées, aliments, or. Puis : sans internet, l'appli s'ouvre et garde la séance ; un carnet effacé dans un onglet n'est pas réécrit par l'autre.
   Usage : node tests/onglets-browser.js http://localhost:8770/ [parties] [graine]   NAVIGATEUR=firefox|webkit pour les autres navigateurs */
const N = +process.argv[3] || 6, SEED = +process.argv[4] || 1, U = process.argv[2] || 'http://localhost:8770/', NAV = process.env.NAVIGATEUR || 'chromium';
const rng = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
(async () => {
  const browser = await pw[NAV].launch(), bad = [];
  const neuf = async () => { const c = await browser.newContext({viewport: {width: 390, height: 844}}), errors = []; await c.route(/^https:\/\//, r => r.abort());
    await c.addInitScript(v => { if (!localStorage.getItem('carnet-muscu-v1') && !localStorage.getItem('t-vide')) localStorage.setItem('carnet-muscu-v1', JSON.stringify({settings: {onboarded: true, game: true, lang: 'fr', unit: 'kg', seenVer: v, newsDay: '2099-01-01', obAsk: true, tour: {main: 1, wo: 1}, name: 'Test', sfx: false, sound: false}, history: [],
      routines: [{id: 'r1', name: 'Jour A', exercises: [{name: 'Squat (Barre)', sets: 4, reps: '5', weight: 60}, {name: 'Curl biceps (Haltères)', sets: 4, reps: '10', weight: 12}]}]})); }, APP_VERSION);
    const ouvre = async () => { const p = await c.newPage(); p.on('pageerror', e => { if (!/due to access control checks/.test(e.message)) errors.push(e.message); }); /* Safari : une lecture en cours (version.json) coupée par le rechargement de l'onglet n'est pas une erreur de l'appli */ p.on('console', m => { if (m.type() === 'warning' && /^onglets/.test(m.text())) errors.push(m.text()); }); await p.goto(U); await p.waitForFunction(() => window.rlBoot, null, {timeout: 30000}); await p.evaluate(() => closeAll()); return p; };
    return {c, errors, ouvre}; };
  for (let g = SEED; g < SEED + N; g++) {
    const R = rng(g * 15485863), {c, errors, ouvre} = await neuf(), T = [await ouvre(), await ouvre()], fait = {sets: [], hist: 0, food: [], gold: 0}, trace = []; let num = 0, avant = -1;
    const g0 = await T[0].evaluate(() => { startWorkout('r1'); saveLocalNow(); return S.gold || 0; });
    for (let i = 0; i < 40; i++) {
      const k = Math.floor(R() * 2), p = T[k], d = R(); if (avant >= 0 && avant !== k) { await T[avant].evaluate(() => window.dispatchEvent(new Event('blur'))); await p.waitForTimeout(40); } avant = k; /* changer de fenêtre */
      if (R() < .5) await p.evaluate(() => window.dispatchEvent(new Event('focus'))); /* parfois le retour sur l'onglet est vu, parfois non */
      if (d < .5) { const w = 100 + ++num / 2, r = await p.evaluate(w => { tabPull(); const A = S.active; if (!A) return 0; for (const e of A.exercises) { const s = e.sets.find(x => !x.done); if (s) { s.w = String(w); s.r = '5'; s.done = true; save(); return 1; } } return 0; }, w); if (r) { fait.sets.push(w); trace.push(`${k} coche ${w}`); } }
      else if (d < .65) { const id = 'f' + i; await p.evaluate(id => { S.food = S.food || {}; const m = S.food.mine = S.food.mine || []; m.push({id, n: 'Aliment ' + id, k: 100}); save(); }, id); fait.food.push(id); trace.push(`${k} aliment ${id}`); }
      else if (d < .78) { await p.evaluate(() => { S.gold = (S.gold || 0) + 7; save(); }); fait.gold += 7; trace.push(`${k} or`); }
      else if (d < .84 && fait.sets.length) { const r = await p.evaluate(() => { tabPull(); if (!S.active || !S.active.exercises.some(e => e.sets.some(s => s.done))) return 0; const g = S.gold; closeAll(); sayYes(() => fakeAct('finish', {})); closeAll(); const d = S.gold - g; if (S.active) return 0; startWorkout('r1'); return [d]; }); if (r) { fait.hist++; fait.gold += r[0]; trace.push(`${k} termine`); } }
      else if (d < .9) { trace.push(`${k} rechargé`); await p.reload(); await p.waitForFunction(() => window.rlBoot, null, {timeout: 30000}); await p.evaluate(() => closeAll()); }
      if (R() < .6) await p.waitForTimeout(450);
    }
    await T[0].waitForTimeout(600); for (const p of [...T, ...T]) await p.evaluate(() => { tabPull(); save(); saveLocalNow(); });
    const fin = await T[0].evaluate(() => { const s = JSON.parse(localStorage.getItem('carnet-muscu-v1')); return {w: [...s.history.flatMap(h => h.exercises), ...(s.active ? s.active.exercises : [])].flatMap(e => e.sets).filter(x => x.done !== false).map(x => +x.w), h: s.history.length, f: (s.food.mine || []).map(x => x.id)}; }), rate = [];
    fait.sets.forEach(w => { const n = fin.w.filter(x => Math.abs(x - w) < .01).length; if (n !== 1) rate.push(`série ${w} : ${n} fois`); }); fait.food.forEach(f => { if (fin.f.filter(x => x === f).length !== 1) rate.push('aliment ' + f); }); if (fin.h !== fait.hist) rate.push(`séances ${fin.h} au lieu de ${fait.hist}`);
    const gold = await T[0].evaluate(() => S.gold || 0); if (gold < g0 + fait.gold - .01) rate.push(`or ${gold} au lieu de ${g0 + fait.gold}`); rate.push(...errors);
    if (rate.length) bad.push(`graine ${g} : ${rate.join(' ; ')}\n    ${trace.join(' | ')}`); await c.close();
  }
  /* en direct : les deux onglets visibles, une série cochée dans l'un apparaît cochée à l'écran de l'autre, sans y toucher */
  { const {c, ouvre} = await neuf(), A = await ouvre(); await A.evaluate(() => { startWorkout('r1'); saveLocalNow(); }); const B = await ouvre(); await B.evaluate(() => { openWorkout(); render(); }); const t0 = Date.now(); await A.evaluate(() => fakeAct('done', {e: 0, s: 0}));
    await B.waitForFunction(() => { const b = document.querySelector('.check[data-act="done"][data-e="0"][data-s="0"]'); return b && b.closest('.done'); }, null, {timeout: 5000}); console.log(`En direct : ${Date.now() - t0} ms`); await c.close(); }
  /* carnet effacé dans un onglet : l'autre ne le réécrit pas */
  { const {c, ouvre} = await neuf(), A = await ouvre(), B = await ouvre(); await A.evaluate(() => { save(); saveLocalNow(); }); await B.evaluate(() => tabPull()); await A.evaluate(() => { localStorage.setItem('t-vide', '1'); localStorage.removeItem(KEY); localStorage.removeItem(KEY_TAB); }); await B.waitForTimeout(NAV === 'webkit' ? 400 : 20); /* Safari de l'essai : un onglet fermé 20 ms après avoir effacé n'a pas toujours eu le temps de le dire à l'autre (échec une fois sur trois le 25 déc. 2026) */ await A.close(); await B.waitForTimeout(1500); await B.waitForFunction(() => window.rlBoot, null, {timeout: 30000}); assert.notEqual(await B.evaluate(() => { save(); saveLocalNow(); return JSON.parse(localStorage.getItem(KEY)).settings.name; }), 'Test'); await c.close(); }
  /* sans internet */
  { const {c, ouvre} = await neuf(), p = await ouvre(); if (NAV === 'chromium') { await p.waitForFunction(() => navigator.serviceWorker.controller, null, {timeout: 30000}).catch(() => {}); await p.reload(); await p.waitForTimeout(2500); await c.setOffline(true); await p.reload(); await p.waitForFunction(() => window.rlBoot, null, {timeout: 20000}); }
    await p.evaluate(() => { closeAll(); startWorkout('r1'); fakeAct('done', {e: 0, s: 0}); }); await p.waitForTimeout(600); await p.reload(); await p.waitForFunction(() => window.rlBoot, null, {timeout: 20000}); assert.equal(await p.evaluate(() => S.active.exercises[0].sets[0].done), true); await c.close(); }
  await browser.close(); console.log(`Deux onglets (${NAV}) : ${N} parties, ${bad.length} ratées`); if (bad.length) { console.log(bad.slice(0, 4).join('\n')); process.exit(1); }
})().catch(e => { console.error(e); process.exit(1); });
