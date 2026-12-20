const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {APP_VERSION} = require('../runelift-config');
/* 12.248.0 : le tour de l'appli. Chaque vue, chaque panneau de Réglages et les grands écrans (séance, fin de séance, marchand, grimoire,
   coffre, donjon, intérieurs) s'ouvrent avec un vrai historique, en français et en anglais, en mode Aventure et en mode Carnet :
   aucune erreur, aucun « undefined » ou « NaN » affiché, rien de plus large que l'écran, aucune image ni fichier manquant.
   Usage : node tests/tour-browser.js http://localhost:8770/ */
const BASE = process.argv[2] || 'http://localhost:8770/';
(async () => {
  const b = await chromium.launch();
  try {
    for (const [lang, game] of [['fr', true], ['en', true], ['fr', false]]) {
      const ctx = await b.newContext({viewport: {width: 360, height: 740}, hasTouch: true, isMobile: true, locale: 'fr-CA', serviceWorkers: 'block', reducedMotion: 'reduce'}), p = await ctx.newPage(), bad = []; p.setDefaultTimeout(20000); let where = 'départ';
      p.on('pageerror', e => bad.push(`${where} : erreur ${e.message.slice(0, 160)}`));
      p.on('response', r => { if (r.url().startsWith(BASE) && r.status() >= 400) bad.push(`${where} : fichier manquant ${r.url().replace(BASE, '').split('?')[0]}`); });
      await p.route(/^https:\/\//, r => r.abort());
      await p.goto(BASE); await p.waitForFunction(() => typeof render === 'function' && typeof Village === 'object' && typeof coachAsk === 'function'); await p.waitForTimeout(500);
      /* Un vrai historique, fait par l'appli elle-même : 12 séances terminées, des pesées, un journal alimentaire */
      await p.evaluate(async ([lang, game, v]) => { try { obClose(); } catch (e) {} closeAll(); const D = 864e5, wait = ms => new Promise(r => setTimeout(r, ms));
        Object.assign(S.settings, {onboarded: true, game, lang, seenVer: v, obAsk: true, hlthOk: 1, ugcOk: 1, name: 'Testeur', tourPending: false, tour: {main: 1, wo: 1, guild: 1, stretch: 1, cardio: 1, timers: 1, profile: 1, body: 1, friends: 1}}); try { applyLang(); } catch (e) {}
        for (let i = 0; i < 12; i++) { const r = S.routines[i % S.routines.length]; startWorkout(r.id); closeAll(); S.active.exercises.forEach((e, k) => e.sets.forEach(s => { s.done = true; s.r = s.r || 8; s.w = s.w || 40 + i * 2 + k * 5; })); finishWorkout(); await wait(20); closeAll(); document.querySelectorAll('#chesto').forEach(x => x.remove()); }
        S.history.forEach((h, i) => { h.date = new Date(Date.now() - (2 + i * 2) * D).toISOString(); });
        for (let i = 0; i < 20; i++) S.body.push({id: 'b' + i, d: dkey(new Date(Date.now() - i * 3 * D)), w: 180 - i * .3, m: i % 5 ? {} : {waist: 34, chest: 42}});
        FD().log[dkey(new Date())] = [{id: 'f1', m: 0, n: 'Oeufs brouillés', q: 2, ug: 50, u: 'oeuf', per: {k: 155, p: 13, c: 1, f: 11}}, {id: 'f2', m: 1, n: 'Riz blanc cuit', q: 1, ug: 200, u: 'g', per: {k: 130, p: 2.7, c: 28, f: .3, fi: .4}}];
        S.gold = (S.gold || 0) + 3000; saveLocalNow(); }, [lang, game, APP_VERSION]);
      try { await p.reload(); } catch (e) { await p.waitForTimeout(500); await p.goto(BASE); } /* 20 déc. : un rechargement coupé (net::ERR_ABORTED) a fait échouer la vérification une fois, sans lien avec l'appli */
      await p.waitForFunction(() => typeof render === 'function' && typeof coachAsk === 'function' && document.querySelector('#app').children.length > 0); await p.waitForTimeout(400);
      const scenes = await p.evaluate(game => { try { obClose(); } catch (e) {} closeAll(); const L = [];
        for (const v of Object.keys(VIEWS)) { if (['workout', 'redit', 'stplay', 'exdetail', 'setp', 'compare', 'clive', 'routine', 'vint', 'foodm', 'bosslab'].includes(v)) continue; if (!game && (GM_SKIN.includes(v) || ['village', 'guild'].includes(v))) continue; L.push(['vue ' + v, `ROOT_TABS.includes('${v}') ? (setRoot('${v}'), render()) : (setRoot('profile'), render(), go('${v}'))`]); }
        for (const k of Object.keys(SETP)) L.push(['réglages ' + k, `setRoot('profile'); render(); go('settings'); go('setp', {k: '${k}'})`]);
        L.push(['routine', `setRoot('train'); render(); go('routine', {id: S.routines[0].id, rid: S.routines[0].id})`], ['exercice', `setRoot('profile'); render(); go('exdetail', {n: S.history[0].exercises[0].name})`],
          ['séance', `setRoot('train'); render(); startWorkout(S.routines[0].id); closeAll()`], ['fin de séance', `S.active.exercises.forEach(e => e.sets.forEach(s => { s.done = true; s.r = s.r || 8; s.w = s.w || 60; })); finishWorkout()`], ['sons', `setRoot('profile'); render(); soundPanel()`], ['nouveautés', `setRoot('train'); render(); openNews(true)`]);
        if (game) { L.push(['marchand', `setRoot('village'); render(); shopOpen()`], ['grimoire', `setRoot('village'); render(); attrOpen()`], ['coffre', `setRoot('village'); render(); Gear.chest()`], ['équipement', `setRoot('village'); render(); Gear.open()`], ['donjon', `setRoot('village'); render(); RogueUI.open()`]);
          for (const k of ['house', 'forge', 'monument', 'refuge', 'alch', 'workshop', 'sanct']) L.push(['intérieur ' + k, `setRoot('village'); render(); Interiors.open('${k}')`]); }
        return L; }, game);
      assert.ok(scenes.length > (game ? 80 : 45), 'scènes : ' + scenes.length);
      for (const [name, code] of scenes) { where = `${lang}${game ? '' : ' carnet'} · ${name}`;
        const out = await p.evaluate(async code => { const o = []; try { closeAll(); document.querySelectorAll('#chesto, #tour').forEach(x => x.remove()); new Function(code)(); } catch (e) { return ['ouverture : ' + e.message]; } await new Promise(r => setTimeout(r, 180));
          const vis = e => e.offsetParent !== null || getComputedStyle(e).position === 'fixed', txt = [...document.querySelectorAll('#app, #title, .modal, #nav, #arena')].filter(vis).map(r => r.innerText).join('\n');
          const m = txt.match(/[^\n]*(\b(undefined|NaN|Infinity)\b|\[object Object\]|\$\{)[^\n]*/g); if (m) o.push('texte cassé : ' + [...new Set(m)].slice(0, 3).join(' ⏎ ').slice(0, 160));
          if (document.documentElement.scrollWidth > innerWidth + 1) o.push('page plus large que l’écran : ' + (document.documentElement.scrollWidth - innerWidth) + ' px');
          for (const sh of document.querySelectorAll('.modal .sheet')) if (sh.scrollWidth > sh.clientWidth + 1) o.push('fenêtre plus large que l’écran : ' + (sh.id || sh.textContent.trim().slice(0, 30)));
          const im = [...document.images].filter(i => vis(i) && i.complete && !i.naturalWidth && i.src.startsWith(location.origin)).map(i => i.getAttribute('src')); if (im.length) o.push('image cassée : ' + [...new Set(im)].slice(0, 3).join(', '));
          return o; }, code);
        out.forEach(x => bad.push(`${where} : ${x}`)); }
      assert.deepEqual(bad, [], bad.join('\n')); await ctx.close();
    }
    console.log('tour-browser OK');
  } finally { await b.close(); }
})().catch(e => { console.error(e.message || e); process.exit(1); });
