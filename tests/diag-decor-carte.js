const nav = require('playwright')[process.env.NAVIGATEUR || 'chromium'];
const {APP_VERSION} = require('../runelift-config');
/* Diagnostic, sur une branche de travail seulement (jamais sur main, jamais publié). Quatrième passe (27 déc. 2026) : le sol de la Forge, dans l'ordre exact du test.
   tests/decor-pieces-browser.js dit sur le moteur de Safari de GitHub que le sol, loin des flammes, diffère de 2,69 entre le décor animé et la page canvas caché ;
   la troisième passe, qui capturait le sol en premier, trouvait 0. Ici on refait l'ordre du test (la torche, puis le sol) et l'on dit : où sont les points qui
   diffèrent (grille de 8 x 6 cases), la place exacte de chaque capture, et ce que le moteur a vraiment dans son canvas à cet endroit à chaque image qu'il dessine
   de lui-même (pas seulement quand on lui demande un dessin). Rien de personnel ni de secret n'est écrit : seulement des nombres.
   Usage : NAVIGATEUR=webkit TOURS=10 node tests/diag-decor-carte.js http://localhost:8770/ */
const URL0 = process.argv[2] || 'http://localhost:8770/', TOURS = +(process.env.TOURS || 3);
const ETAT = v => { if (!localStorage.getItem('carnet-muscu-v1')) localStorage.setItem('carnet-muscu-v1', JSON.stringify({routines: [], history: [], gold: 300, ecoSeen: 1, goldVet: 1, eco2: {t: '2026-01-01T00:00:00Z', med: []}, village: {house: 5, forge: 5, alchemy: 5, runes: 5, sanctuary: 5, refuge: 5, monument: 5}, settings: {onboarded: true, game: true, lang: 'fr', unit: 'lb', seenVer: v, newsDay: '2099-01-01'}})); };
const TORCHE = [605, 320, 54, 84], SOL = [900, 960, 120, 80];
/* dans la page : après chaque image que le moteur dessine de lui-même, on lit la zone du sol dans son canvas (points touchés, alpha le plus fort, somme des couleurs) */
const SONDE = z => { window.__s = {n: 0, touches: 0, max: 0, dern: null}; const t0 = window.dv2Tour; window.dv2Tour = function (E) { const n0 = E.n, r = t0.apply(this, arguments);
  try { if (E === DVP && E.gl && E.cv && E.n !== n0) { const gl = E.gl, cv = E.cv, W = cv.width, H = cv.height, k = W / 1920, x = Math.floor(z[0] * k), w = Math.max(1, Math.floor(z[2] * k)), h = Math.max(1, Math.floor(z[3] * k)), y = Math.max(0, H - Math.floor(z[1] * k) - h), px = new Uint8Array(w * h * 4);
    gl.readPixels(x, y, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px); let n = 0, mx = 0, c = 0; for (let i = 0; i < px.length; i += 4) { if (px[i + 3] > 0 || px[i] + px[i + 1] + px[i + 2] > 0) n++; mx = Math.max(mx, px[i + 3]); c += px[i] + px[i + 1] + px[i + 2]; }
    const S = window.__s; S.n++; if (n) S.touches++; S.max = Math.max(S.max, mx); S.dern = [n, mx, c, W, H, +E.t.toFixed(2), document.querySelector('.inscene').scrollLeft]; } } catch (e) { window.__s.err = String(e.message); }
  return r; }; };
/* dans la page : où deux captures diffèrent (moyenne, nombre de points, grille de 8 x 6 cases) */
const CARTE = async ([a, b]) => { const lire = async s => { const i = new Image(); i.src = 'data:image/png;base64,' + s; await i.decode(); const c = document.createElement('canvas'); c.width = i.naturalWidth; c.height = i.naturalHeight; const x = c.getContext('2d'); x.drawImage(i, 0, 0); return {d: x.getImageData(0, 0, c.width, c.height).data, w: c.width, h: c.height}; };
  const A = await lire(a), B = await lire(b); if (A.w !== B.w || A.h !== B.h) return {tailles: [A.w, A.h, B.w, B.h]};
  let s = 0, n = 0; const g = Array.from({length: 6}, () => Array(8).fill(0)), gn = Array.from({length: 6}, () => Array(8).fill(0));
  for (let y = 0; y < A.h; y++) for (let x = 0; x < A.w; x++) { const i = (y * A.w + x) * 4, d = Math.abs(A.d[i] - B.d[i]) + Math.abs(A.d[i + 1] - B.d[i + 1]) + Math.abs(A.d[i + 2] - B.d[i + 2]); s += d; if (d) n++; const gy = Math.min(5, Math.floor(y / A.h * 6)), gx = Math.min(7, Math.floor(x / A.w * 8)); g[gy][gx] += d; gn[gy][gx]++; }
  /* le même écart si l'une des deux captures était décalée d'un point vers la droite, la gauche, le bas ou le haut : un décalage se reconnaît à un écart qui tombe à zéro */
  const decale = (dx, dy) => { let t = 0, m = 0; for (let y = 1; y < A.h - 1; y++) for (let x = 1; x < A.w - 1; x++) { const i = (y * A.w + x) * 4, j = ((y + dy) * A.w + x + dx) * 4; t += Math.abs(A.d[i] - B.d[j]) + Math.abs(A.d[i + 1] - B.d[j + 1]) + Math.abs(A.d[i + 2] - B.d[j + 2]); m++; } return +(t / (m * 3)).toFixed(2); };
  return {moyen: +(s / (A.w * A.h * 3)).toFixed(2), points: +(n / (A.w * A.h)).toFixed(3), t: [A.w, A.h], grille: g.map((l, y) => l.map((v, x) => +(v / (gn[y][x] * 3)).toFixed(1))), decales: {droite: decale(1, 0), gauche: decale(-1, 0), bas: decale(0, 1), haut: decale(0, -1)}}; };
(async () => {
  for (let r = 0; r < TOURS; r++) {
    const b = await nav.launch(), ligne = {tour: r};
    try {
      const p = await (await b.newContext({viewport: {width: 390, height: 844}, locale: 'fr-CA', timezoneId: 'America/Toronto', serviceWorkers: 'block'})).newPage(); p.setDefaultTimeout(30000);
      await p.route(/^https:/, x => x.abort()); await p.addInitScript(ETAT, APP_VERSION);
      await p.goto(URL0); await p.waitForFunction(() => window.rlBoot && typeof Village === 'object' && typeof decorPiece === 'function');
      await p.evaluate(() => { try { obClose(); } catch (e) {} closeAll(); try { noelVu = 1; } catch (e) {} DVP.tenace = true; setRoot('village'); render(); });
      await p.waitForTimeout(1500);
      await p.evaluate(() => { closeAll(); setRoot('village'); render(); Village.open('forge'); });
      const vif = () => p.waitForFunction(() => !!document.querySelector('canvas.dv2') && DVP.pret && DVP.cv.isConnected && DVP.n > 1, null, {timeout: 30000});
      await vif(); await p.addStyleTag({content: '.infx,.inpin,.inglow,.lifam,#toast{visibility:hidden!important}'}); await p.evaluate(SONDE, SOL);
      const zone = z => p.evaluate(z => { const sc = document.querySelector('.inscene'), q0 = document.querySelector('.inpan'); sc.scrollLeft = Math.max(0, (z[0] + z[2] / 2) / 1920 * q0.getBoundingClientRect().width - sc.clientWidth / 2);
        const q = q0.getBoundingClientRect(), k = q.width / 1920; return {x: Math.round(q.left + z[0] * k), y: Math.round(q.top + z[1] * k), width: Math.max(2, Math.round(z[2] * k)), height: Math.max(2, Math.round(z[3] * k)), defile: sc.scrollLeft, gauche: +q.left.toFixed(3), haut: +q.top.toFixed(3), larg: +q.width.toFixed(3), dpr: devicePixelRatio}; }, z);
      const frais = async () => { const n = await p.evaluate(() => DVP.n); await p.waitForFunction(n => DVP.n >= n + 2, n); };
      const geo = [];
      /* comme « prise » dans le test : la torche, puis le sol ; deux nouvelles images du moteur (ou 200 ms, canvas caché) avant chaque capture */
      const prise = async (t, attente) => { if (t != null) { const n0 = await p.evaluate(t => { DVP.t = 20 + t; DVP.pose = -9; return DVP.n; }, t); await p.waitForFunction(n => DVP.n >= n + 2, n0); } const o = [];
        for (const z of [TORCHE, SOL]) { await zone(z); if (attente) await p.waitForTimeout(attente); else await frais(); const c = await zone(z); geo.push([c.x, c.y, c.width, c.height, c.defile, c.gauche, c.haut, c.larg]); o.push((await p.screenshot({clip: {x: c.x, y: c.y, width: c.width, height: c.height}})).toString('base64')); } return o; };
      const v1 = await prise(0), s1 = await p.evaluate(() => JSON.parse(JSON.stringify(window.__s))), v3 = await prise(1.9);
      const voile = await p.addStyleTag({content: 'canvas.dv2{visibility:hidden!important}'}); const fixe = await prise(null, 200), fixe2 = await prise(null, 200); await voile.evaluate(x => x.remove());
      const v4 = await prise(0);
      /* le sol seul, sans passer par la torche */
      const seul = async () => { await zone(SOL); await frais(); const c = await zone(SOL); return (await p.screenshot({clip: {x: c.x, y: c.y, width: c.width, height: c.height}})).toString('base64'); };
      await p.evaluate(() => { DVP.t = 20; DVP.pose = -9; }); const v5 = await seul();
      ligne.geo = geo; ligne.sonde = [s1, await p.evaluate(() => window.__s)]; ligne.dpr = (await zone(SOL)).dpr;
      ligne.sol = {'animé 1 / caché': await p.evaluate(CARTE, [v1[1], fixe[1]]), 'animé 3 / caché': (await p.evaluate(CARTE, [v3[1], fixe[1]])).moyen, 'caché / caché': (await p.evaluate(CARTE, [fixe[1], fixe2[1]])).moyen,
        'animé 1 / animé 3': (await p.evaluate(CARTE, [v1[1], v3[1]])).moyen, 'animé 4 / caché': (await p.evaluate(CARTE, [v4[1], fixe[1]])).moyen, 'sol seul / caché': (await p.evaluate(CARTE, [v5, fixe[1]])).moyen, 'sol seul / animé 1': (await p.evaluate(CARTE, [v5, v1[1]])).moyen};
      ligne.torche = {'caché / caché': (await p.evaluate(CARTE, [fixe[0], fixe2[0]])).moyen, 'animé 1 / caché': (await p.evaluate(CARTE, [v1[0], fixe[0]])).moyen};
    } catch (err) { ligne.panne = String(err && err.stack || err).split('\n').filter(l => !/node_modules/.test(l)).slice(0, 4).join(' | ').slice(0, 500); }
    await b.close();
    console.log('DIAG ' + JSON.stringify(ligne));
  }
  console.log('DIAG fin : ' + TOURS + ' tours');
})();
