const nav = require('playwright')[process.env.NAVIGATEUR || 'chromium'];
const {APP_VERSION} = require('../runelift-config');
/* Diagnostic, sur une branche de travail seulement (jamais sur main, jamais publié). Troisième passe (27 déc. 2026) : les pièces.
   Avec des captures enfin fiables, tests/decor-pieces-browser.js dit sur le moteur de Safari de GitHub que « le sol de la Forge, loin des flammes » change de 2,69
   (pour 2,5 permis) entre le décor animé et l'image fixe, alors que sur Chrome le moteur n'y dessine rien du tout. Cette passe dit, pour le sol et pour un bout de mur
   uni : ce que le moteur dessine vraiment (lu dans son canvas), et l'écart entre des captures prises décor animé, canvas caché (toujours dans la page) et décor éteint
   (canvas retiré). Si l'écart n'apparaît qu'avec le canvas retiré, c'est la page que ce navigateur dessine autrement quand un canvas la recouvre, pas le décor.
   Rien de personnel ni de secret n'est écrit : seulement des nombres.
   Usage : NAVIGATEUR=webkit TOURS=12 node tests/diag-decor-carte.js http://localhost:8770/ */
const URL0 = process.argv[2] || 'http://localhost:8770/', TOURS = +(process.env.TOURS || 4);
const ETAT = v => { if (!localStorage.getItem('carnet-muscu-v1')) localStorage.setItem('carnet-muscu-v1', JSON.stringify({routines: [], history: [], gold: 300, ecoSeen: 1, goldVet: 1, eco2: {t: '2026-01-01T00:00:00Z', med: []}, village: {house: 5, forge: 5, alchemy: 5, runes: 5, sanctuary: 5, refuge: 5, monument: 5}, settings: {onboarded: true, game: true, lang: 'fr', unit: 'lb', seenVer: v, newsDay: '2099-01-01'}})); };
const ZONES = {sol: [900, 960, 120, 80], mur: [1296, 150, 20, 40]};
/* dans la page : ce que le moteur dessine dans une zone à un instant (part des points touchés, alpha moyen, alpha le plus fort) */
const MOTEUR = ([z, t]) => { const E = DVP, gl = E.gl, cv = E.cv; if (!gl || !cv || !E.pret) return null;
  E.t = t; E.pose = -9; if (E.raf) cancelAnimationFrame(E.raf); E.raf = 0; const now = performance.now(); E.dern = now - 40; E.acc = 0; dv2Tour(E, now);
  const W = cv.width, H = cv.height, k = W / 1920, x = Math.floor(z[0] * k), w = Math.max(1, Math.floor(z[2] * k)), h = Math.max(1, Math.floor(z[3] * k)), y = Math.max(0, H - Math.floor(z[1] * k) - h), px = new Uint8Array(w * h * 4);
  gl.readPixels(x, y, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px); let n = 0, a = 0, mx = 0; for (let i = 0; i < px.length; i += 4) { if (px[i + 3] > 0) n++; a += px[i + 3]; mx = Math.max(mx, px[i + 3]); }
  return [+(n / (w * h)).toFixed(3), +(a / (w * h)).toFixed(2), mx, W, H]; };
const ECART = async ([a, b]) => { const lire = async s => { const i = new Image(); i.src = 'data:image/png;base64,' + s; await i.decode(); const c = document.createElement('canvas'); c.width = i.naturalWidth; c.height = i.naturalHeight; const x = c.getContext('2d'); x.drawImage(i, 0, 0); return x.getImageData(0, 0, c.width, c.height).data; };
  const A = await lire(a), B = await lire(b); let s = 0, mx = 0; for (let i = 0; i < A.length; i += 4) { const d = Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) + Math.abs(A[i + 2] - B[i + 2]); s += d; mx = Math.max(mx, d); } return [+(s / (A.length / 4 * 3)).toFixed(2), mx]; };
(async () => {
  for (let r = 0; r < TOURS; r++) {
    const b = await nav.launch(), ligne = {tour: r};
    try {
      const p = await (await b.newContext({viewport: {width: 390, height: 844}, locale: 'fr-CA', timezoneId: 'America/Toronto', serviceWorkers: 'block'})).newPage(); p.setDefaultTimeout(30000);
      await p.route(/^https:/, x => x.abort()); await p.addInitScript(ETAT, APP_VERSION);
      await p.goto(URL0); await p.waitForFunction(() => window.rlBoot && typeof Village === 'object' && typeof decorPiece === 'function');
      await p.evaluate(() => { try { obClose(); } catch (e) {} closeAll(); try { noelVu = 1; } catch (e) {} DVP.tenace = true; setRoot('village'); render(); });
      await p.waitForTimeout(1500);   /* comme dans le vrai test, la pièce ne s'ouvre pas à l'instant même du démarrage (une fenêtre du démarrage mettrait le décor en pause) */
      await p.evaluate(() => { closeAll(); setRoot('village'); render(); Village.open('forge'); });
      const vif = () => p.waitForFunction(() => !!document.querySelector('canvas.dv2') && DVP.pret && DVP.cv.isConnected && DVP.n > 1, null, {timeout: 30000});
      await vif(); await p.addStyleTag({content: '.infx,.inpin,.inglow,.lifam,#toast{visibility:hidden!important}'});
      const zone = z => p.evaluate(z => { const sc = document.querySelector('.inscene'), q0 = document.querySelector('.inpan'); sc.scrollLeft = Math.max(0, (z[0] + z[2] / 2) / 1920 * q0.getBoundingClientRect().width - sc.clientWidth / 2);
        const q = q0.getBoundingClientRect(), k = q.width / 1920; return {x: Math.round(q.left + z[0] * k), y: Math.round(q.top + z[1] * k), width: Math.max(2, Math.round(z[2] * k)), height: Math.max(2, Math.round(z[3] * k)), defile: sc.scrollLeft, larg: +q.width.toFixed(2), gauche: +q.left.toFixed(2)}; }, z);
      const frais = async () => { const n = await p.evaluate(() => DVP.cv && DVP.cv.isConnected && DVP.pret ? DVP.n : -1); if (n >= 0) await p.waitForFunction(n => DVP.n >= n + 2, n); else await p.waitForTimeout(200); };
      const photo = async z => { const c = await zone(z); await frais(); return (await p.screenshot({clip: {x: c.x, y: c.y, width: c.width, height: c.height}})).toString('base64'); };
      const e = (a, b) => p.evaluate(ECART, [a, b]);
      for (const nom of Object.keys(ZONES)) { const z = ZONES[nom], o = {};
        o.geo = await zone(z);
        await p.evaluate(() => { DVP.t = 20; DVP.pose = -9; }); const on1 = await photo(z); o.moteur1 = await p.evaluate(MOTEUR, [z, 20]);
        await p.evaluate(() => { DVP.t = 21.9; DVP.pose = -9; }); const on2 = await photo(z); o.moteur2 = await p.evaluate(MOTEUR, [z, 21.9]);
        const voile = await p.addStyleTag({content: 'canvas.dv2{visibility:hidden!important}'}); const ve1 = await photo(z); await p.waitForTimeout(300); const ve2 = await photo(z); await voile.evaluate(x => x.remove());
        await p.evaluate(() => dvBascule()); await p.waitForFunction(() => !document.querySelector('canvas.dv2')); const of1 = await photo(z); await p.waitForTimeout(300); const of2 = await photo(z);
        await p.evaluate(() => dvBascule()); await vif(); await p.evaluate(() => { DVP.t = 20; DVP.pose = -9; }); const on3 = await photo(z);
        o.ecarts = {'animé 1 / animé 2': await e(on1, on2), 'animé 1 / caché': await e(on1, ve1), 'animé 2 / caché': await e(on2, ve1), 'caché / caché': await e(ve1, ve2), 'caché / éteint': await e(ve1, of1), 'éteint / éteint': await e(of1, of2), 'animé 1 / éteint': await e(on1, of1), 'animé 3 / éteint': await e(on3, of1), 'animé 3 / caché': await e(on3, ve1)};
        ligne[nom] = o; }
    } catch (err) { ligne.panne = String(err && err.stack || err).split('\n').filter(l => !/node_modules/.test(l)).slice(0, 4).join(' | ').slice(0, 500); }
    await b.close();
    console.log('DIAG ' + JSON.stringify(ligne));
  }
  console.log('DIAG fin : ' + TOURS + ' tours');
})();
