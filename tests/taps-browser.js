const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {APP_VERSION} = require('../runelift-config');
/* 12.248.0 : touchers rapides. Deux touchers au même endroit en moins de 350 ms : le 2e ne traverse plus vers la page ou la fenêtre
   qui vient de s'ouvrir, n'ouvre rien en double, n'empile pas deux confirmations. Le même bouton resté en place (− / +) et ← se touchent vite.
   La garde est coupée pour les tests automatisés : ce test la rallume (window.rlTapOn).
   Usage : node tests/taps-browser.js http://localhost:8770/ */
const BASE = process.argv[2] || 'http://localhost:8770/';
(async () => {
  const b = await chromium.launch();
  try {
    for (const lang of ['fr', 'en']) {
      const ctx = await b.newContext({viewport: {width: 360, height: 740}, hasTouch: true, isMobile: true, locale: 'fr-CA', serviceWorkers: 'block'}), p = await ctx.newPage(), err = []; p.setDefaultTimeout(9000); p.on('pageerror', e => err.push(e.message));
      await p.route(/^https:\/\//, r => r.abort());
      await p.addInitScript(([v, lang]) => { const D = n => new Date(Date.now() - n * 864e5).toISOString();
        localStorage.setItem('carnet-muscu-v1', JSON.stringify({routines: [{id: 'r1', name: 'Push', exercises: [{name: 'Développé couché (Barre)', sets: 3, reps: '8'}, {name: 'Squat (Barre)', sets: 2, reps: '5'}]}, {id: 'r2', name: 'Pull', exercises: [{name: 'Rowing barre', sets: 3, reps: '8'}]}],
          history: [1, 3, 5].map(n => ({id: 'h' + n, routineName: 'Push', date: D(n), duration: 50, exercises: [{name: 'Squat (Barre)', sets: [{w: 100, r: 5, done: true}]}]})), settings: {onboarded: true, game: true, lang, unit: 'lb', seenVer: v, newsDay: new Date().toISOString().slice(0, 10), obAsk: true, hlthOk: 1, tour: {main: 1, wo: 1, guild: 1, profile: 1, stretch: 1, cardio: 1, timers: 1, body: 1, friends: 1}}})); }, [APP_VERSION, lang]);
      await p.goto(BASE); await p.waitForFunction(() => typeof render === 'function' && typeof Grimoire === 'object' && typeof coachAsk === 'function'); await p.waitForTimeout(500);
      await p.evaluate(() => { try { obClose(); } catch (e) {} closeAll(); window.rlTapOn = 1; window.acts = []; document.addEventListener('click', e => { const t = e.target.closest && e.target.closest('[data-act],[data-askc]'); if (t) acts.push(t.dataset.act || 'askc' + t.dataset.askc); }); });
      const at = async sel => p.evaluate(sel => { const e = typeof sel === 'string' ? document.querySelector(sel) : null; e.scrollIntoView({block: 'center'}); const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, sel);
      const taps = async (sel, n, gap = 80) => { const [x, y] = await at(sel); await p.evaluate(() => { acts.length = 0; }); for (let i = 0; i < n; i++) { await p.mouse.click(x, y); if (i < n - 1) await p.waitForTimeout(gap); } await p.waitForTimeout(450); return p.evaluate(() => ({acts: acts.slice(), mod: modals.length, stk: stack.map(x => x.v), rts: S.routines.length, act: !!S.active})); };
      const open = async v => { await p.evaluate(v => { closeAll(); if (ROOT_TABS.includes(v)) { setRoot(v); render(); } else { setRoot('profile'); render(); go(v); } scrollTo(0, 0); }, v); await p.waitForTimeout(500); await p.evaluate(() => closeAll()); /* une fenêtre d'information peut s'ouvrir toute seule à la première visite */ };
      await p.waitForTimeout(450);

      /* 1. Menu d'une routine : 3 touchers ouvrent une seule fenêtre, et ne touchent aucun de ses boutons (avant : « Modifier » partait tout seul) */
      await open('train'); let r = await taps('[data-act="routine-menu"]', 3);
      assert.deepEqual([r.acts, r.mod, r.stk], [['routine-menu'], 1, ['train']], 'menu de routine : ' + JSON.stringify(r));
      /* 2. Démarrer une séance vide : le 2e toucher n'abandonne pas la séance et ne choisit pas un exercice */
      await open('train'); r = await taps('[data-act="start-empty"]', 3); assert.equal(r.acts.length, 1, JSON.stringify(r)); assert.equal(r.act, true, 'la séance vide est ouverte');
      await p.evaluate(() => { closeAll(); S.active = null; save(); setRoot('train'); render(); });
      /* 3. Une ligne qui ouvre une page : une seule page, rien de touché dedans */
      await open('profile'); const n0 = await p.evaluate(() => stack.length); r = await taps('#app [data-act="go"]', 3); assert.equal(r.stk.length, n0 + 1, 'une seule page ouverte : ' + JSON.stringify(r)); assert.equal(r.acts.length, 1);
      /* 4. Un toucher normal une demi-seconde plus tard passe */
      await open('train'); await taps('[data-act="routine-menu"]', 1); const [x, y] = await at('.modal [data-act]'); await p.waitForTimeout(150); await p.mouse.click(x, y); await p.waitForTimeout(300);
      assert.ok((await p.evaluate(() => acts.length)) >= 2, 'le bouton de la fenêtre répond');
      /* 5. Supprimer avec confirmation : 3 touchers = une seule confirmation, donc une seule suppression */
      await p.evaluate(() => { closeAll(); setRoot('train'); render(); startWorkout('r1'); closeAll(); }); await p.waitForTimeout(450);
      r = await taps('[data-act="cancel-workout"]', 3); assert.equal(await p.locator('.modal .askc').count(), 1, 'une seule confirmation : ' + JSON.stringify(r)); assert.equal(r.act, true, 'rien d’abandonné sans confirmer');
      await p.waitForTimeout(400); await p.locator('.modal [data-askc="1"]').click(); await p.waitForTimeout(300); assert.deepEqual(await p.evaluate(() => [!!S.active, modals.length]), [false, 0]);
      /* 6. Le même bouton resté en place se touche vite : 3 points d'attribut en 3 touchers */
      await p.evaluate(() => { closeAll(); pclSwitch('m'); attrSt().pm = 'man'; attrSt().p = {}; attrSt().cx[clsCur()] = 400000; save(); Grimoire.open('attr'); }); await p.waitForTimeout(450);
      await p.evaluate(() => document.querySelector('[data-act="grm-node"][data-k="a:d"]').click()); await p.waitForTimeout(450);
      r = await taps('.grsheet [data-act="at-u"]', 3); assert.deepEqual(r.acts, ['at-u', 'at-u', 'at-u'], 'le + répond aux touchers rapides');
      /* 7. ← deux fois vite : deux pages en arrière */
      await p.evaluate(() => { closeAll(); setRoot('profile'); render(); go('stats'); go('bilans'); }); await p.waitForTimeout(450);
      r = await taps('header [data-act="back"]', 2); assert.deepEqual(r.stk, ['profile'], '← ← : ' + JSON.stringify(r));
      /* 9. Toucher le texte d'un réglage coche bien sa case (le navigateur envoie alors deux clics : un sur l'étiquette, un sur la case) */
      await p.evaluate(() => { closeAll(); setRoot('profile'); render(); go('settings'); go('setp', {k: 'son'}); }); await p.waitForTimeout(450);
      const lab = await p.evaluate(() => { const l = [...document.querySelectorAll('#app label')].find(x => x.querySelector('input[type=checkbox][data-set]')), i = l.querySelector('input'), r = l.querySelector('b').getBoundingClientRect(); return {x: r.left + 6, y: r.top + r.height / 2, set: i.dataset.set, on: i.checked}; });
      await p.mouse.click(lab.x, lab.y); await p.waitForTimeout(300); assert.equal(await p.evaluate(s => document.querySelector(`input[data-set="${s}"]`).checked, lab.set), !lab.on, 'la case change');
      await p.waitForTimeout(400); await p.mouse.click(lab.x, lab.y); await p.waitForTimeout(300); assert.equal(await p.evaluate(s => document.querySelector(`input[data-set="${s}"]`).checked, lab.set), lab.on, 'et revient');
      /* 8. Un clic lancé par le code passe toujours (les autres tests et les raccourcis en dépendent) */
      await open('train'); await p.evaluate(() => { acts.length = 0; const m = document.querySelector('[data-act="routine-menu"]'); m.click(); document.querySelector('.modal [data-act]').click(); }); assert.equal(await p.evaluate(() => acts.length), 2);
      assert.deepEqual(err, []); await ctx.close();
    }
    console.log('taps-browser OK');
  } finally { await b.close(); }
})().catch(e => { console.error(e); process.exit(1); });
