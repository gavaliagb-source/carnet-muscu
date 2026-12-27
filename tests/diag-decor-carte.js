const nav = require('playwright')[process.env.NAVIGATEUR || 'chromium'];
const {APP_VERSION} = require('../runelift-config');
/* Diagnostic, sur une branche de travail seulement (jamais sur main, jamais publié). Deuxième passe (27 déc. 2026).
   Première passe : quand tests/decor-carte-browser.js dit, sur le moteur de Safari de GitHub, que « le ciel reste figé dans la case du château », les caches sont
   justes et le moteur dessine bien : c'est la capture d'écran de cette zone qui montre la page sans le canvas. Mais reprendre les captures n'a pas suffi (trois séries
   de suite fausses dans le même navigateur). Cette passe compare donc trois façons de capturer, dans chaque navigateur, trois fois de suite chacune :
     A : une capture par zone, l'une après l'autre (ce que fait le test) ;
     B : une seule capture de toute la carte, découpée ensuite ;
     C : une capture par zone, en attendant deux nouvelles images du moteur avant chacune.
   Pour chaque série : l'écart avec l'image fixe dans les cinq zones où quelque chose bouge (ciel, ciel du château, fumée, cascade, vaches). Une zone à 0 = le canvas
   manque dans la capture. Rien de personnel ni de secret n'est écrit : seulement des nombres.
   Usage : NAVIGATEUR=webkit TOURS=40 node tests/diag-decor-carte.js http://localhost:8770/ */
const URL0 = process.argv[2] || 'http://localhost:8770/', TOURS = +(process.env.TOURS || 6);
const ETAT = v => { if (!localStorage.getItem('carnet-muscu-v1')) localStorage.setItem('carnet-muscu-v1', JSON.stringify({routines: [], history: [], gold: 300, ecoSeen: 1, goldVet: 1, eco2: {t: '2026-01-01T00:00:00Z', med: []}, village: {house: 5, forge: 5, alchemy: 5, runes: 5, sanctuary: 5, refuge: 5, monument: 5}, settings: {onboarded: true, game: true, lang: 'fr', unit: 'lb', seenVer: v, newsDay: '2099-01-01'}})); };
const ZONES = [[40, 40, 160, 120], [700, 60, 120, 60], [662, 230, 20, 50], [150, 780, 110, 140], [545, 745, 50, 90], [840, 1650, 220, 90], [600, 1560, 60, 40]], VIVES = [0, 1, 3, 4, 5];
/* dans la page : ce que le moteur dessine lui-même dans chaque zone (part des points couverts), lu juste après un dessin demandé */
const MOTEUR = zones => {
  const E = DVC, gl = E.gl, cv = E.cv; if (!gl || !cv || !E.pret) return null;
  if (E.raf) cancelAnimationFrame(E.raf); E.raf = 0; const now = performance.now(); E.dern = now - 40; E.acc = 0; dv2Tour(E, now);
  const W = cv.width, H = cv.height, k = W / 1080, out = [];
  for (const z of zones) { const x = Math.floor(z[0] * k), w = Math.max(1, Math.floor(z[2] * k)), h = Math.max(1, Math.floor(z[3] * k)), y = Math.max(0, H - Math.floor(z[1] * k) - h), px = new Uint8Array(w * h * 4);
    gl.readPixels(x, y, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px); let n = 0; for (let i = 3; i < px.length; i += 4) if (px[i] > 8) n++; out.push(+(n / (w * h)).toFixed(2)); }
  return out;
};
/* dans la page : écart moyen entre deux captures (zone par zone si « zones » est donné : les captures sont alors celles de toute la carte) */
const ECART = async ([a, b, zones, k]) => {
  const lire = async s => { const i = new Image(); i.src = 'data:image/png;base64,' + s; await i.decode(); const c = document.createElement('canvas'); c.width = i.naturalWidth; c.height = i.naturalHeight; const x = c.getContext('2d'); x.drawImage(i, 0, 0); return {d: x.getImageData(0, 0, c.width, c.height).data, w: c.width, h: c.height}; };
  const A = await lire(a), B = await lire(b);
  const un = (x0, y0, w, h) => { let s = 0; for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) { const i = (y * A.w + x) * 4; s += Math.abs(A.d[i] - B.d[i]) + Math.abs(A.d[i + 1] - B.d[i + 1]) + Math.abs(A.d[i + 2] - B.d[i + 2]); } return +(s / (w * h * 3)).toFixed(2); };
  if (!zones) return un(0, 0, Math.min(A.w, B.w), Math.min(A.h, B.h));
  return zones.map(z => { const w = Math.max(2, Math.round(z[2] * k)), h = Math.max(2, Math.round(z[3] * k)); return un(Math.min(A.w - w, Math.round(z[0] * k)), Math.min(A.h - h, Math.round(z[1] * k)), w, h); });
};
(async () => {
  const bilan = {A: 0, B: 0, C: 0};
  for (let r = 0; r < TOURS; r++) {
    const b = await nav.launch(), ligne = {tour: r};
    try {
      const p = await (await b.newContext({viewport: {width: 390, height: 844}, locale: 'fr-CA', timezoneId: 'America/Toronto', serviceWorkers: 'block'})).newPage(); p.setDefaultTimeout(30000);
      await p.route(/^https:/, x => x.abort()); await p.clock.setFixedTime(new Date('2026-07-15T14:00:00-04:00')); await p.addInitScript(ETAT, APP_VERSION);
      await p.goto(URL0); await p.waitForFunction(() => window.rlBoot && typeof Village === 'object' && typeof decorCarte === 'function');
      await p.evaluate(() => { try { obClose(); } catch (e) {} closeAll(); try { noelVu = 1; } catch (e) {} DVC.tenace = true; });
      await p.evaluate(() => { closeAll(); for (const k of Village.ORDER) S.village[k] = 5; save(); setRoot('village'); render(); });
      await p.waitForFunction(() => !!document.querySelector('#app .vlmap > canvas.dv2') && DVC.pret && DVC.cv.isConnected && DVC.n > 1 && DVC.cle.startsWith('day|'), null, {timeout: 30000});
      await p.addStyleTag({content: '.vlfx,.vlpin,.vlhit,.vlvifb,.lifam,#toast{visibility:hidden!important}'});
      const rect = await p.evaluate(() => { const q = document.querySelector('.vlmap').getBoundingClientRect(); return {x: Math.round(q.left), y: Math.round(q.top), width: Math.round(q.width), height: Math.floor(q.height), k: q.width / 1080, haut: +q.top.toFixed(2)}; });
      const clip = z => ({x: Math.round(rect.x + z[0] * rect.k), y: Math.round(rect.haut + z[1] * rect.k), width: Math.max(2, Math.round(z[2] * rect.k)), height: Math.max(2, Math.round(z[3] * rect.k))});
      const photo = async c => (await p.screenshot({clip: c})).toString('base64'), images = () => p.evaluate(() => DVC.n);
      const zones = async attendre => { const o = [], im = []; for (const z of ZONES) { if (attendre) await p.waitForFunction(n => DVC.n >= n + 2, await images()); const a = await images(); o.push(await photo(clip(z))); im.push((await images()) - a); } return {o, im}; };
      const carte = () => photo({x: rect.x, y: rect.y, width: rect.width, height: rect.height});
      const saut = async t => { const n0 = await p.evaluate(t => { DVC.t = DVC.t0 + t; DVC.pose = -9; return DVC.n; }, t); await p.waitForFunction(n => DVC.n >= n + 2, n0); await p.waitForTimeout(120); };
      /* l'image fixe : la page sous le canvas */
      const voile = await p.addStyleTag({content: 'canvas.dv2{visibility:hidden!important}'}); await p.waitForTimeout(250); const fixeZ = (await zones(false)).o, fixeC = await carte(); await voile.evaluate(e => e.remove()); await p.waitForTimeout(120);
      const A = async t => { await saut(t); const s = await zones(false), e = []; for (const j of VIVES) e.push(await p.evaluate(ECART, [s.o[j], fixeZ[j]])); return {e, im: s.im}; };
      const B = async t => { await saut(t); const c = await carte(), e = await p.evaluate(ECART, [c, fixeC, ZONES, rect.k]); return {e: VIVES.map(j => e[j])}; };
      const C = async t => { await saut(t); const s = await zones(true), e = []; for (const j of VIVES) e.push(await p.evaluate(ECART, [s.o[j], fixeZ[j]])); return {e}; };
      const F = {A, B, C}, ordre = [['A', 'B', 'C'], ['B', 'C', 'A'], ['C', 'A', 'B']][r % 3];
      let t = 150;
      for (const nom of ordre) { ligne[nom] = []; for (let i = 0; i < 3; i++) { const s = await F[nom](t); t += 3; ligne[nom].push(s); if (s.e.some(v => v < 1)) { bilan[nom]++; ligne.RATE = (ligne.RATE || '') + nom; } } }
      ligne.ordre = ordre.join(''); ligne.moteur = await p.evaluate(MOTEUR, ZONES); ligne.rect = rect;
    } catch (err) { ligne.panne = String(err && err.message || err).slice(0, 300); }
    await b.close();
    console.log('DIAG ' + JSON.stringify(ligne));
  }
  console.log('DIAG fin : ' + TOURS + ' tours ; séries où le canvas manque dans une capture : ' + JSON.stringify(bilan));
})();
