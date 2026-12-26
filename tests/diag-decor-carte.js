const nav = require('playwright')[process.env.NAVIGATEUR || 'chromium'];
const {APP_VERSION} = require('../runelift-config');
/* Diagnostic, sur une branche de travail seulement (jamais sur main, jamais publié). Le 26 déc. 2026, tests/decor-carte-browser.js a raté deux fois sur le moteur de
   Safari de GitHub avec la même mesure : le ciel reste figé dans la case du château (« plusTardChateau » : 0) alors que tout le reste bouge. Ce script rejoue l'étape
   en question un grand nombre de fois, chaque fois dans un navigateur neuf, et dit pour chaque tour : ce que montre la capture d'écran, ce que le moteur dessine
   vraiment (lu dans son canvas juste après un dessin), ce que contenaient les caches au moment de partir vers la puce (un tour sur deux : cette lecture pourrait à elle
   seule cacher la panne), et si la page a été redessinée pendant la mesure. Rien de personnel ni de secret n'est écrit : seulement des nombres.
   Usage : NAVIGATEUR=webkit TOURS=40 node tests/diag-decor-carte.js http://localhost:8770/ */
const URL0 = process.argv[2] || 'http://localhost:8770/', TOURS = +(process.env.TOURS || 8);
const ETAT = v => { if (!localStorage.getItem('carnet-muscu-v1')) localStorage.setItem('carnet-muscu-v1', JSON.stringify({routines: [], history: [], gold: 300, ecoSeen: 1, goldVet: 1, eco2: {t: '2026-01-01T00:00:00Z', med: []}, village: {house: 5, forge: 5, alchemy: 5, runes: 5, sanctuary: 5, refuge: 5, monument: 5}, settings: {onboarded: true, game: true, lang: 'fr', unit: 'lb', seenVer: v, newsDay: '2099-01-01'}})); };
const ZONES = [[40, 40, 160, 120], [700, 60, 120, 60], [662, 230, 20, 50], [150, 780, 110, 140], [545, 745, 50, 90], [840, 1650, 220, 90], [600, 1560, 60, 40]];
/* dans la page : journal des rendus, des poses du canvas et, si « sonde », du contenu des caches au moment où ils partent vers la puce */
const JOURNAL = sonde => {
  const J = window.__j = [], t0 = performance.now(), note = (q, x) => J.push([Math.round(performance.now() - t0), q, x || '']);
  window.__note = note;
  const r0 = window.render; window.render = function () { note('render'); return r0.apply(this, arguments); };
  const p0 = window.dv2Pose; window.dv2Pose = function (E, parent) { const ici = !!(E.cv && E.cv.parentNode === parent), d = Math.round(performance.now() - (E.dernDessin || 0)); const r = p0.apply(this, arguments); if (E === DVC) note('pose', (ici ? 'ici' : 'ailleurs') + ' ' + d + ' ms, pose ' + (+E.pose).toFixed(2) + ', t ' + (+E.t).toFixed(2)); return r; };
  const m0 = window.dv2Moteur; window.dv2Moteur = function (E) { const a = performance.now(), r = m0.apply(this, arguments); if (E === DVC) note('moteur', Math.round(performance.now() - a) + ' ms'); return r; };
  if (!sonde) return;
  const x0 = window.dv2Texture; window.dv2Texture = function (E, n, src) {
    try { if (E === DVC && src && src.getContext && src.width > 8) {
      const c = src.getContext('2d'), W = src.width, H = src.height;
      /* part des points dont le canal dépasse le seuil, et part des points opaques */
      const part = (x, y, w, h, canal, seuil) => { x = Math.max(0, Math.min(W - 1, Math.round(x))); y = Math.max(0, Math.min(H - 1, Math.round(y))); w = Math.max(1, Math.min(W - x, Math.round(w))); h = Math.max(1, Math.min(H - y, Math.round(h))); const d = c.getImageData(x, y, w, h).data; let k = 0, a = 0; for (let i = 0; i < d.length; i += 4) { if (d[i + canal] > seuil) k++; if (d[i + 3] > 128) a++; } return [+(k / (w * h)).toFixed(3), +(a / (w * h)).toFixed(3)]; };
      if (n === 2) note('ciel', JSON.stringify({t: [W, H], zone0: part(40, 40, 160, 120, 0, 128), zone1: part(700, 60, 120, 60, 0, 128), dessus: part(290, 56, 610, 6, 0, 128), boite: part(290, 62, 610, 450, 0, 128), sanct: part(0, 350, 540, 162, 0, 128), runes: part(614, 292, 466, 220, 0, 128)}));
      if (n === 1) note('sol', JSON.stringify({t: [W, H], r: part(0, 0, W, H, 0, 40), g: part(0, 0, W, H, 1, 40), b: part(0, 0, W, H, 2, 40)}));
      if (n === 0) note('fond', JSON.stringify({t: [W, H], chateau: part(560, 200, 120, 120, 0, 40), ciel1: part(700, 60, 120, 60, 2, 60)}));
    } } catch (e) { note('texture ' + n, 'erreur ' + e.message); }
    return x0.apply(this, arguments);
  };
};
/* dans la page : ce que le moteur dessine lui-même dans chaque zone (part des points couverts), lu juste après un dessin forcé, sans passer par la capture d'écran */
const MOTEUR = zones => {
  const E = DVC, gl = E.gl, cv = E.cv; if (!gl || !cv || !E.pret) return {rien: true, mort: !!E.mort, pret: !!E.pret};
  if (E.raf) cancelAnimationFrame(E.raf); E.raf = 0; const now = performance.now(); E.dern = now - 40; E.acc = 0; dv2Tour(E, now);
  const W = cv.width, H = cv.height, k = W / 1080, out = [];
  for (const z of zones) { const x = Math.floor(z[0] * k), w = Math.max(1, Math.floor(z[2] * k)), h = Math.max(1, Math.floor(z[3] * k)), y = Math.max(0, H - Math.floor(z[1] * k) - h), px = new Uint8Array(w * h * 4);
    gl.readPixels(x, y, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px); let n = 0; for (let i = 3; i < px.length; i += 4) if (px[i] > 8) n++; out.push(+(n / (w * h)).toFixed(2)); }
  return {couv: out, W, H, t: +(+E.t).toFixed(2), pose: +(+E.pose).toFixed(2), n: E.n, q: E.q, lie: cv.isConnected, perdu: gl.isContextLost(), err: gl.getError()};
};
/* dans la page : toutes les textures du décor, décodées d'avance comme le fait l'étape 1 du vrai test (sans le « ?v= » : ce sont d'autres adresses que celles du moteur) */
const AVANT = async () => {
  const C = DV_CARTE, B = Village.BOX, base = 'assets/village/lieux/vif/village', L = [];
  for (const th of Object.keys(Village.THEMES)) L.push(base + '-' + th + '-c');
  for (const n of ['', '-ruine', '-ruine-hiver']) L.push(base + '-ciel' + n);
  for (const id of C.ciel) for (const f of ['', '-hiver']) L.push(base + '-silh-' + id + f);
  for (const f of ['', '-hj', '-hn']) { L.push(base + '-m1' + f); for (const id of Village.ORDER) L.push(base + '-m1-' + id + f); L.push(base + '-ani' + f); }
  let bad = 0; for (const u of L) { const i = new Image(); i.src = u + '.webp'; try { await i.decode(); } catch (e) { bad++; } }
  return [L.length, bad];
};
/* dans la page : la planche des silhouettes et le calque du château se dessinent-ils encore, maintenant, dans un canvas ? */
const DESSINS = async () => {
  const out = {}, im = await dvcImage('assets/village/lieux/vif/village-silh-monument.webp?v=' + DV_VER), c = document.createElement('canvas');
  const blanc = (x, w, h, canal) => { const d = x.getImageData(0, 0, w, h).data; let k = 0; for (let i = canal; i < d.length; i += 4) if (d[i] > 128) k++; return +(k / (w * h)).toFixed(3); };
  if (im) { c.width = 183; c.height = 90; const x = c.getContext('2d'); x.drawImage(im, 0, 0, 183, 90); out.planche = [im.naturalWidth, im.naturalHeight, im.complete, blanc(x, 183, 90, 0)];
    c.width = 610; c.height = 450; const y = c.getContext('2d'); y.drawImage(im, 610, 450, 610, 450, 0, 0, 610, 450); out.case5 = blanc(y, 610, 450, 0); }
  const ly = document.querySelector('#app .vlmap > img.vlly[data-ly="monument"]');
  if (ly) { out.calque = [ly.complete, ly.naturalWidth, ly.naturalHeight]; c.width = 122; c.height = 140; const y = c.getContext('2d'); y.drawImage(ly, 0, 0, 122, 140); out.calqueOpaque = blanc(y, 122, 140, 3);
    /* la même découpe que le moteur : la case du niveau 5, découpée par la transparence du calque */
    if (im) { const hh = 450; c.width = 610; c.height = hh; const z = c.getContext('2d'); z.drawImage(im, 610, 450, 610, hh, 0, 0, 610, hh); z.globalCompositeOperation = 'destination-in'; z.drawImage(ly, 0, 0, ly.naturalWidth, ly.naturalHeight * hh / 702, 0, 0, 610, hh); out.decoupe = [blanc(z, 610, hh, 0), blanc(z, 610, hh, 3)]; } }
  return out;
};
(async () => {
  let rates = 0;
  for (let r = 0; r < TOURS; r++) {
    const sonde = r % 2 === 1, avant = r % 4 < 2, b = await nav.launch(), ligne = {tour: r, sonde, avant};
    try {
      const p = await (await b.newContext({viewport: {width: 390, height: 844}, locale: 'fr-CA', timezoneId: 'America/Toronto', serviceWorkers: 'block'})).newPage(); p.setDefaultTimeout(30000);
      const erreurs = []; p.on('pageerror', e => erreurs.push(e.message.slice(0, 120))); await p.route(/^https:/, x => x.abort());
      await p.clock.setFixedTime(new Date('2026-07-15T14:00:00-04:00')); await p.addInitScript(ETAT, APP_VERSION);
      await p.goto(URL0); await p.waitForFunction(() => window.rlBoot && typeof Village === 'object' && typeof decorCarte === 'function');
      await p.evaluate(() => { try { obClose(); } catch (e) {} closeAll(); try { noelVu = 1; } catch (e) {} });
      if (avant) ligne.decodees = await p.evaluate(AVANT);
      await p.evaluate(JOURNAL, sonde); await p.evaluate(() => { DVC.tenace = true; });
      const d0 = Date.now();
      await p.evaluate(() => { closeAll(); for (const k of Village.ORDER) S.village[k] = 5; save(); setRoot('village'); render(); });
      await p.waitForFunction(() => !!document.querySelector('#app .vlmap > canvas.dv2') && DVC.pret && DVC.cv.isConnected && DVC.n > 1 && DVC.cle.startsWith('day|'), null, {timeout: 30000});
      ligne.pretEn = Date.now() - d0;
      const geo = z => p.evaluate(z => { const q = document.querySelector('.vlmap').getBoundingClientRect(), k = q.width / 1080; return {x: Math.round(q.left + z[0] * k), y: Math.round(q.top + z[1] * k), width: Math.max(2, Math.round(z[2] * k)), height: Math.max(2, Math.round(z[3] * k))}; }, z);
      const photos = async () => { const o = []; for (const z of ZONES) o.push((await p.screenshot({clip: await geo(z)})).toString('base64')); return o; };
      const prise = async t => { const n0 = await p.evaluate(t => { window.__note('prise', String(t)); DVC.t = DVC.t0 + t; DVC.pose = -9; return DVC.n; }, t); await p.waitForFunction(n => DVC.n >= n + 2, n0); await p.waitForTimeout(120); return photos(); };
      const ecart = (a, b) => p.evaluate(async ([a, b]) => { const lire = async s => { const i = new Image(); i.src = 'data:image/png;base64,' + s; await i.decode(); const c = document.createElement('canvas'); c.width = i.naturalWidth; c.height = i.naturalHeight; const x = c.getContext('2d'); x.drawImage(i, 0, 0); return x.getImageData(0, 0, c.width, c.height).data; };
        const A = await lire(a), B = await lire(b); let s = 0; for (let i = 0; i < A.length; i += 4) s += Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) + Math.abs(A[i + 2] - B[i + 2]); return +(s / (A.length / 4 * 3)).toFixed(2); }, [a, b]);
      await p.addStyleTag({content: '.vlfx,.vlpin,.vlhit,.vlvifb,.lifam,#toast{visibility:hidden!important}'});
      /* l'image fixe : la page sous le canvas (le canvas ne dessine que des différences) */
      const voile = await p.addStyleTag({content: 'canvas.dv2{visibility:hidden!important}'}); await p.waitForTimeout(250); const fixe = await photos(); await voile.evaluate(e => e.remove()); await p.waitForTimeout(120);
      ligne.geo1 = await geo(ZONES[1]); ligne.carte = await p.evaluate(() => { const q = document.querySelector('.vlmap').getBoundingClientRect(); return [q.left, q.top, q.width, q.height].map(v => +v.toFixed(2)); });
      const v0 = await prise(0), v1 = await prise(150), m1 = await p.evaluate(MOTEUR, ZONES);
      const e = {depart: await ecart(v0[0], fixe[0]), plusTard: await ecart(v1[0], fixe[0]), plusTardChateau: await ecart(v1[1], fixe[1]), tour: await ecart(v1[2], fixe[2])};
      ligne.mes = e; ligne.moteur = m1;
      const rate = !(e.plusTard > 6 && e.plusTardChateau > 6 && e.tour < 3);
      if (rate) {
        rates++; ligne.RATE = true;
        /* 1. la capture d'écran se remet-elle toute seule ? */
        ligne.reprises = []; for (let i = 0; i < 4; i++) { await p.waitForTimeout(200); const s0 = (await p.screenshot({clip: await geo(ZONES[0])})).toString('base64'), s1 = (await p.screenshot({clip: await geo(ZONES[1])})).toString('base64'); ligne.reprises.push([await ecart(s0, fixe[0]), await ecart(s1, fixe[1])]); }
        /* 2. où le moteur dessine-t-il le ciel ? une ligne de cases en travers de la carte, à la hauteur de la zone, puis une colonne dans la zone */
        const cols = [], rangs = []; for (let x = 0; x < 1080; x += 30) cols.push([x, 60, 30, 60]); for (let y = 0; y < 512; y += 16) rangs.push([700, y, 120, 16]);
        ligne.enTravers = (await p.evaluate(MOTEUR, cols)).couv; ligne.enHauteur = (await p.evaluate(MOTEUR, rangs)).couv;
        /* 3. les dessins dans un canvas marchent-ils maintenant ? */
        ligne.dessins = await p.evaluate(DESSINS);
        /* 4. refaire les caches répare-t-il ? */
        await p.evaluate(() => { window.__note('refait'); DVC.cle = ''; DVC.pret = false; decorCarte(); });
        await p.waitForFunction(() => DVC.pret && DVC.cle.startsWith('day|') && DVC.n > 1, null, {timeout: 30000});
        const v3 = await prise(150); ligne.apresRefait = {plusTard: await ecart(v3[0], fixe[0]), plusTardChateau: await ecart(v3[1], fixe[1]), moteur: (await p.evaluate(MOTEUR, ZONES)).couv};
      }
      ligne.journal = await p.evaluate(() => window.__j); if (erreurs.length) ligne.erreurs = erreurs;
    } catch (err) { ligne.panne = String(err && err.message || err).slice(0, 300); }
    await b.close();
    console.log('DIAG ' + JSON.stringify(ligne));
  }
  console.log('DIAG fin : ' + TOURS + ' tours, ' + rates + ' raté(s)');
})();
