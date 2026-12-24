/* 12.249.0 : séance cardio avec tracé. Positions (navigateur, puis service Android simulé), pause, bilan de fin (parcours, temps par km, pouls, zones),
   historique cliquable, records. */
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const base = process.argv[2] || 'http://localhost:8770/';
(async () => {
  const b = await chromium.launch();
  const page = await b.newPage({viewport: {width: 390, height: 844}, locale: 'fr-CA'});
  const errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('dialog', d => d.accept());
  await page.route(/^https:\/\//, r => r.abort());
  await page.addInitScript(() => { if (!localStorage.getItem('carnet-muscu-v1')) localStorage.setItem('carnet-muscu-v1', JSON.stringify({settings: {onboarded: true, lang: 'fr', seenVer: '99', obAsk: true, hlthOk: 1, tour: {main: 1, wo: 1}}})); });
  await page.goto(base, {waitUntil: 'load'}); await page.waitForFunction(() => typeof clStart === 'function' && typeof CardioTrack === 'object');
  await page.evaluate(() => { try { obClose(); } catch (e) {} closeAll(); S.settings.onboarded = true; S.settings.hlthOk = 1; window.ask = () => true; window.__w = []; navigator.geolocation.watchPosition = (ok) => { window.__w.push(ok); return 7; }; navigator.geolocation.clearWatch = () => {}; });

  /* 1. Course de 30 min, 5,4 km, GPS du navigateur ; 2 min de pause au milieu, pendant laquelle on se déplace (ne compte pas) */
  await page.evaluate(() => { clStart('run', true); const c = S.active.cl; c.t0 = Date.now() - 1800000;
    const fix = window.__w[0], pt = (lat, t) => fix({coords: {latitude: lat, longitude: -73.7, accuracy: 6, altitude: 30}, timestamp: c.t0 + t * 1000});
    let lat = 45.5; for (let t = 0; t <= 800; t++) { lat += 3 / 111320; pt(lat, t); wearBpm = 150; }
    c.pz = [[c.t0 + 801000, c.t0 + 920000]]; CardioTrack.cut(clTrGet()); c.pms = 119000;
    for (let t = 801; t <= 920; t++) pt(lat + 0.01, t); /* pendant la pause */
    for (let t = 921; t <= 1800; t++) { lat += 3.2 / 111320; pt(lat, t); }
    for (let t = 0; t <= 1800; t += 5) CardioTrack.hr(clTrGet(), t, t < 900 ? 130 : 168); });
  assert.equal(await page.evaluate(() => window.__w.length), 1, 'GPS du navigateur');
  const km = await page.evaluate(() => clKm()); assert.ok(km > 5.1 && km < 5.35, 'distance ' + km);
  await page.evaluate(() => clSave(28, Math.round(clKm() * 100) / 100, 0));
  await page.waitForSelector('.modal .cdk');
  const fin = await page.textContent('.modal .cdk');
  assert.match(fin, /Distance[\s\S]*En mouvement[\s\S]*Allure moyenne[\s\S]*Pouls moyen[\s\S]*Pouls max/); assert.match(fin, /Temps par kilomètre/); assert.match(fin, /Temps par zone/); assert.match(fin, /1 km[\s\S]*5 km/);
  assert.equal(await page.locator('.modal .cdk-map path').count(), 1); assert.equal(await page.locator('.modal .cdk-sp').count(), 6, '5 km pleins + le reste');
  await page.screenshot({path: '/tmp/cd-bilan.png', fullPage: false});
  const tk = await page.evaluate(() => { const h = S.history[S.history.length - 1]; return h.exercises[0].sets[0].tk; });
  assert.ok(tk && tk.sp.length === 5 && tk.rt && tk.hr[1] === 168 && tk.be.a > 300 && tk.be.a < 320 && tk.be.b, JSON.stringify(tk).slice(0, 200));
  assert.ok(tk.mv > 1660 && tk.mv < 1690, 'temps en mouvement sans la pause : ' + tk.mv); assert.ok(JSON.stringify(tk).length < 2500);
  assert.equal(await page.evaluate(() => localStorage.getItem('rl-cltr')), null, 'tracé complet effacé après la séance');

  /* 2. Historique : la ligne ouvre le bilan ; onglet Cardio : carte des records */
  await page.evaluate(() => { closeAll(); setRoot('cardio'); render(); });
  await page.waitForSelector('.cdk-rec'); assert.match(await page.textContent('.cdk-rec'), /Mes records[\s\S]*1 km[\s\S]*5 km[\s\S]*Plus longue sortie/);
  await page.evaluate(() => cdSumOpen(AH_SRC.cardio()[0].id)); await page.waitForSelector('#cdsum .cdk-map');
  assert.equal(await page.locator('#cdsum .cdk-be .rec').count(), 2, 'records marqués');
  await page.screenshot({path: '/tmp/cd-sum.png'}); await page.evaluate(() => closeAll());

  /* 3. Appli Android : le service garde les positions, la page vient les chercher (aussi après un écran éteint), jamais le GPS du navigateur */
  const n = await page.evaluate(async () => { window.__w = []; window.__nat = {start: 0, stop: 0, from: []};
    const c0 = Date.now() - 600000, P = []; let lat = 45.6; for (let t = 0; t < 600; t++) { lat += 2.8 / 111320; P.push([lat, -73.6, c0 + t * 1000, 5, null]); }
    window.GPSN = () => ({start: async o => { window.__nat.start++; window.__nat.keep = o.keep; return {ok: true}; }, stop: async () => { window.__nat.stop++; }, pull: async o => { window.__nat.from.push(o.from); const upTo = window.__nat.upTo || 0; return {pts: P.slice(o.from, upTo), n: Math.max(o.from, upTo), on: true}; }});
    clStart('walk', true); S.active.cl.t0 = c0; await new Promise(r => setTimeout(r, 50));
    window.__nat.upTo = 200; await clPull(); const a = clKm(); window.__nat.upTo = 600; await clFlush(); return [a, clKm(), window.__w.length, window.__nat.start, S.active.cl.gi]; });
  assert.ok(n[0] > .5 && n[0] < .6, 'après 200 positions ' + n[0]); assert.ok(n[1] > 1.6 && n[1] < 1.72, 'après 600 ' + n[1]); assert.equal(n[2], 0, 'pas de GPS du navigateur'); assert.equal(n[3], 1); assert.equal(n[4], 600);
  await page.evaluate(() => { S.active = null; clStop(); clTrDrop(); save(); });
  assert.equal(await page.evaluate(() => window.__nat.stop), 1, 'service arrêté');
  /* vieil APK sans le service : retour au GPS du navigateur */
  const w = await page.evaluate(async () => { window.GPSN = () => ({start: async () => { throw new Error('"RLGps" plugin is not implemented on android'); }, stop: async () => {}, pull: async () => ({})}); clNoNat = false; clStart('run', true); await new Promise(r => setTimeout(r, 80)); const k = window.__w.length; S.active = null; clStop(); clTrDrop(); save(); return k; });
  assert.equal(w, 1, 'repli sur le navigateur');
  await page.evaluate(() => { S.active = null; clStop(); clTrDrop(); save(); closeAll(); });

  /* 4. Tapis en fractionné avec la montre : pas, cadence et vitesse en direct ; bilan (effort, courbes) ; pas gardés dans l'historique et le calendrier ; image à partager */
  await page.evaluate(() => { clStart('run', false); const c = S.active.cl; c.t0 = Date.now() - 1200000; go('clive'); });
  await page.waitForSelector('#cl-cad');
  const live = await page.evaluate(() => { const c = S.active.cl; const t00 = Date.now();
    wearCmd({a: 'st', n: 100, t0: c.t0}); c.cq = [[t00 - 20000, 40]]; wearCmd({a: 'sp', v: 4.2, d: 300, t0: c.t0}); clTick();
    return [document.getElementById('cl-st').textContent, document.getElementById('cl-cad').textContent, document.getElementById('cl-p').textContent, document.getElementById('cl-pu').textContent, Math.round(clKm() * 1000)]; });
  assert.equal(live[0], '100'); assert.equal(live[1], '180', 'cadence sur 20 s'); assert.equal(live[2].replace(',', '.'), '15.1', 'vitesse de la montre'); assert.match(live[3], /montre/); assert.equal(live[4], 300, 'distance de la montre');
  await page.evaluate(() => { const c = S.active.cl, tr = clTrGet(); let n = 0;
    for (let t = 0; t <= 1200; t += 5) CardioTrack.hr(tr, t, t % 120 < 60 ? 168 : 135);
    for (let t = 0; t <= 1200; t += 10) { n += t % 120 < 60 ? 30 : 24; CardioTrack.steps(tr, t, n, t % 120 < 60 ? 4.2 : 2.4); }
    c.steps = n; c.stRaw = n; c.wd = 3600; c.m = 3600; clFinish(true); });
  await page.waitForSelector('.modal .cdk-ring');
  const fin2 = await page.textContent('.modal .cdk');
  assert.match(fin2, /Effort[\s\S]*Durée/); assert.match(fin2, /Distance[\s\S]*km · montre[\s\S]*Pas[\s\S]*Cadence moy\.[\s\S]*Vitesse max/); assert.match(fin2, /Pouls pendant la séance[\s\S]*Vitesse[\s\S]*Cadence/);
  assert.equal(await page.locator('.modal .cdk-ch').count(), 3); assert.equal(await page.locator('.modal [data-act="cd-share"]').count(), 1);
  await page.waitForTimeout(1500); await page.locator('.modal .cdk').screenshot({path: '/tmp/cd-tapis.png'});
  const saved = await page.evaluate(() => { const s = S.history[S.history.length - 1].exercises[0].sets[0]; return {steps: s.steps, st: s.st, ka: s.ka, u: s.u, ef: s.tk && s.tk.ef, dm: s.tk && s.tk.dm, len: JSON.stringify(s.tk).length}; });
  assert.ok(saved.steps > 3000 && saved.st === saved.steps && saved.ka === 1 && saved.u === 'c', 'pas gardés : ' + JSON.stringify(saved)); assert.ok(saved.ef > 5 && saved.dm === 3600 && saved.len < 2500, JSON.stringify(saved));
  const img = await page.evaluate(async () => { const x = AH_SRC.cardio().slice(-1)[0], cv = cdShareCanvas(x); window.__sh = null; window.shareOut = async f => { window.__sh = [f.name, f.type, f.size]; return 'shared'; }; await cdShare(x.id); return [cv.width, cv.height, window.__sh]; });
  assert.equal(img[0], 1080); assert.equal(img[1], 1350); assert.ok(img[2] && /\.png$/.test(img[2][0]) && img[2][2] > 20000, 'image partagée ' + JSON.stringify(img[2]));
  await page.evaluate(() => { const cv = cdShareCanvas(AH_SRC.cardio().slice(-1)[0]); window.__png = cv.toDataURL('image/png'); });
  require('fs').writeFileSync('/tmp/cd-partage.png', Buffer.from((await page.evaluate(() => window.__png)).split(',')[1], 'base64'));
  await page.evaluate(() => { closeAll(); go('ahist', {k: 'cardio'}); });
  await page.waitForSelector('.ah-row'); assert.match((await page.locator('.ah-row').allTextContents()).join('|'), /km · [\d\s\u202f]+ pas · \d+ kcal · effort/);
  const cal = await page.evaluate(() => histCard(S.history[S.history.length - 1], true)); assert.match(cal, /\d pas/); assert.match(cal, /data-act="cd-sum"/);
  assert.deepEqual(errs, []);
  await b.close(); console.log('Cardio avec tracé : OK');
})().catch(e => { console.error(e); process.exit(1); });
