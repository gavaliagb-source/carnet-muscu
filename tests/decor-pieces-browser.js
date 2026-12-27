const assert = require('node:assert/strict');
const chromium = require('playwright')[process.env.NAVIGATEUR || 'chromium']; /* NAVIGATEUR=firefox ou webkit : les moteurs de Firefox et de Safari (l'iPhone) */
const fs = require('node:fs'), path = require('node:path');
const {APP_VERSION} = require('../runelift-config');
/* Décor vivant de l'intérieur des bâtiments (26 déc. 2026, src/js/village/decor-pieces.js, moteur decor-scene.js) : dans chaque pièce, les flammes dansent, leur lumière
   vacille, ce qui pend se balance. Ce test vérifie le branchement : chaque pièce décrite a son image, ses mesures et la planche de ce qui y pend ; le canvas se pose
   juste au-dessus de l'image ; une flamme nue bouge, une corde et une bannière se balancent, et le mur à côté d'elles ne bouge pas ; un point du sol ne change jamais ;
   changer de pièce garde le même canvas ; le bouton coupe et remet ; l'image fixe reste sans WebGL ou avec moins d'animations. La beauté du mouvement ne se vérifie
   pas ici (voir l'audit).
   Usage : node tests/decor-pieces-browser.js http://localhost:8770/   (NAVIGATEUR=webkit pour le moteur de Safari) */
const URL0 = process.argv[2] || 'http://localhost:8770/';
const ETAT = v => { if (!localStorage.getItem('carnet-muscu-v1')) localStorage.setItem('carnet-muscu-v1', JSON.stringify({routines: [], history: [], gold: 300, ecoSeen: 1, goldVet: 1, eco2: {t: '2026-01-01T00:00:00Z', med: []}, village: {house: 5, forge: 5, alchemy: 5, runes: 5, sanctuary: 5, refuge: 5, monument: 5}, settings: {onboarded: true, game: true, lang: 'fr', unit: 'lb', seenVer: v, newsDay: '2099-01-01'}})); };
async function page(b, opt, avant) {
  const errors = [], perdues = [];
  const p = await (await b.newContext({viewport: {width: 390, height: 844}, locale: 'fr-CA', timezoneId: 'America/Toronto', serviceWorkers: 'block', ...opt})).newPage(); p.setDefaultTimeout(10000);
  p.on('pageerror', e => errors.push(e.message)); p.on('response', r => { if (r.status() >= 400 && /assets\//.test(r.url())) perdues.push(r.url()); }); await p.route(/^https:/, r => r.abort());
  await p.addInitScript(ETAT, APP_VERSION); if (avant) await p.addInitScript(avant);
  await p.goto(URL0); await p.waitForFunction(() => window.rlBoot && typeof Village === 'object' && typeof decorPiece === 'function');
  await p.evaluate(() => { try { obClose(); } catch (e) {} closeAll(); try { noelVu = 1; } catch (e) {} setRoot('village'); render(); });
  return {p, errors, perdues};
}
const ouvre = (p, id) => p.evaluate(id => { closeAll(); setRoot('village'); render(); Village.open(id); }, id);
const etat = p => p.evaluate(() => JSON.stringify({cle: DVP.cle, attend: DVP.attend, pret: DVP.pret, mort: DVP.mort, lieux: DVI.mort, n: DVP.n, q: DVP.q, moy: Math.round(DVP.moy), canvas: !!document.querySelector('#app .inpan > canvas.dv2'), image: (document.querySelector('#app .inpan > img') || {getAttribute() { return ''; }}).getAttribute('src')})).catch(() => '?');
const vif = (p, nom) => p.waitForFunction(nom => !!document.querySelector('#app .inpan > canvas.dv2') && DVP.pret && DVP.cv.isConnected && DVP.n > 1 && (!nom || DVP.cle === nom), nom || '', {timeout: 20000})
  .catch(async e => { throw new Error('le décor vivant de la pièce ne démarre pas (' + (nom || '?') + ') : ' + await etat(p) + ' ; ' + e.message.split('\n')[0]); });
(async () => {
  const b = await chromium.launch();
  /* 1. Chaque pièce décrite a son image, et ses mesures tiennent dans l'image et dans ce que le moteur sait dessiner */
  const A = await page(b), p = A.p;
  const pieces = await p.evaluate(() => Object.keys(DV_PIECES));
  for (const n of pieces) assert.ok(fs.existsSync(path.join(__dirname, '..', 'assets', 'village', 'interiors', n + '.webp')), 'image de la pièce ' + n);
  /* toutes les images de pièce du jeu sont décrites (une image ajoutée sans mesures resterait fixe sans que personne le sache) */
  for (const f of fs.readdirSync(path.join(__dirname, '..', 'assets', 'village', 'interiors'))) if (f.endsWith('.webp')) assert.ok(pieces.includes(f.replace('.webp', '')), 'pièce sans décor vivant : ' + f);
  assert.deepEqual(await p.evaluate(() => { const out = []; for (const [n, C] of Object.entries(DV_PIECES)) {
    const dans = q => q[0] >= 0 && q[0] <= 1920 && q[1] >= 0 && q[1] <= 1080, R = dvpRegles(C, 1920, 1080);
    if (C.flammes.length > 12 || (C.pendules || []).length > 6 || R.lueurs.length > 6 || (C.bassins || []).length > 2 || (C.fumee || []).length > 6) out.push(n + ' : trop de flammes, de pendules, de lueurs ou de bassins');
    if (!C.flammes.every(f => dans(f) && f[2] > 0 && f[3] !== 0) || !(C.lueurs || []).every(dans) || !(C.fixes || []).length || !C.fixes.every(dans)) out.push(n + ' : mesure hors de l\'image');
    /* ce qui pend : l'attache et la case dans l'image, la case dans la planche (le mur repeint, puis la forme deux pixels plus à droite), un point de l'objet dans sa case */
    const P = C.planche || [0, 0];
    for (const q of C.pendules || []) if (!(q.length >= 12 && dans(q) && q[2] > 0 && (q[3] === 0 || q[3] === 1) && q[4] >= 0 && q[5] >= 0 && q[6] > 8 && q[7] > 8 && q[4] + q[6] <= 1920 && q[5] + q[7] <= 1080
      && q[8] >= 0 && q[9] >= 0 && q[8] + 2 * q[6] + 2 <= P[0] && q[9] + q[7] <= P[1] && q[10] > q[4] && q[10] < q[4] + q[6] && q[11] > q[5] && q[11] < q[5] + q[7] && (q[12] == null || (q[12] > 0 && q[12] <= 1.5)))) out.push(n + ' : pendule mal décrit ' + JSON.stringify(q));
    if ((C.pendules || []).length && !(P[0] > 0 && P[0] <= 2048 && P[1] > 0 && P[1] <= 2048)) out.push(n + ' : planche absente ou trop grande pour le moteur de Safari');
    if (!R.temoins.length) out.push(n + ' : ni flamme nue ni pendule pour vérifier que la puce dessine');
  } return out; }), []);
  /* la planche de chaque pièce où quelque chose pend existe, à la taille annoncée */
  assert.deepEqual(await p.evaluate(async () => { const out = []; for (const [n, C] of Object.entries(DV_PIECES)) if ((C.pendules || []).length) { const i = new Image(); i.src = 'assets/village/interiors/vif/' + n + '-p.webp';
    try { await i.decode(); if (i.naturalWidth !== C.planche[0] || i.naturalHeight !== C.planche[1]) out.push(n + ' : planche de ' + i.naturalWidth + ' x ' + i.naturalHeight + ' au lieu de ' + C.planche.join(' x ')); } catch (e) { out.push(n + ' : planche absente'); } } return out; }), []);
  assert.ok(pieces.includes('forge') && pieces.includes('alchemy') && pieces.includes('house'));
  const gl = await p.evaluate(() => { try { const g = document.createElement('canvas').getContext('webgl'); return !!g && g.getShaderPrecisionFormat(g.FRAGMENT_SHADER, g.HIGH_FLOAT).precision > 0; } catch (e) { return false; } });
  if (gl) {
    /* 2. Le canvas se pose juste après l'image de la pièce, sous les poussières et les repères ; le bouton du vent est dans la barre */
    await p.evaluate(() => { DVP.tenace = true; });   /* pas de repli pendant les mesures (machine sans carte graphique) ; l'étape 7 retire cette consigne */
    await ouvre(p, 'forge'); await vif(p, 'forge');
    const e1 = await p.evaluate(() => { const c = document.querySelector('.inpan > canvas.dv2'), i = document.querySelector('.inpan > img'), bt = document.querySelector('.invifb'), fx = document.querySelector('.inpan > .infx');
      return {apres: c.previousElementSibling === i, w: c.width, h: c.height, z: getComputedStyle(c).zIndex, zfx: fx ? getComputedStyle(fx).zIndex : '9', touche: getComputedStyle(c).pointerEvents, bt: bt && bt.getAttribute('aria-pressed'), n: document.querySelectorAll('canvas.dv2').length}; });
    assert.equal(e1.apres, true); assert.ok(e1.w >= 64 && e1.w <= 1920 && Math.abs(e1.w / e1.h - 16 / 9) < .02, JSON.stringify(e1)); assert.ok(+e1.z < +e1.zfx, JSON.stringify(e1)); assert.equal(e1.touche, 'none'); assert.equal(e1.bt, 'true'); assert.equal(e1.n, 1);
    /* 3. Une torche danse ; un point du sol, loin de tout, ne change pas ; au départ l'image est celle de la pièce */
    const zone = z => p.evaluate(z => { const sc = document.querySelector('.inscene'), q0 = document.querySelector('.inpan'); sc.scrollLeft = Math.max(0, (z[0] + z[2] / 2) / 1920 * q0.getBoundingClientRect().width - sc.clientWidth / 2);
      const q = q0.getBoundingClientRect(), k = q.width / 1920; return {x: Math.round(q.left + z[0] * k), y: Math.round(q.top + z[1] * k), width: Math.max(2, Math.round(z[2] * k)), height: Math.max(2, Math.round(z[3] * k))}; }, z);
    const ZONES = [[605, 320, 54, 84], [900, 960, 120, 80], [1235, 150, 100, 130], [662, 330, 8, 50], [1296, 150, 20, 40]];   /* la torche de gauche ; le sol ; la corde qui pend ; le mur tout contre la flamme ; le mur entre les deux cordes */
    /* avant chaque capture, deux nouvelles images du moteur : la vue vient de glisser vers la zone, et sur le moteur de Safari une capture prise juste après une autre
       montre souvent la page sans le canvas du décor (mesuré le 27 déc. 2026 sur la carte du Village : voir « prise » dans tests/decor-carte-browser.js) */
    const frais = async () => { const n = await p.evaluate(() => DVP.cv && DVP.cv.isConnected && DVP.pret ? DVP.n : -1); if (n >= 0) await p.waitForFunction(n => DVP.n >= n + 2, n); };
    const prise = async t => { if (t != null) { const n0 = await p.evaluate(t => { DVP.t = 20 + t; DVP.pose = -9; return DVP.n; }, t); await p.waitForFunction(n => DVP.n >= n + 2, n0); } const o = []; for (const z of ZONES) { await zone(z); if (t == null) await p.waitForTimeout(200); else await frais(); o.push((await p.screenshot({clip: await zone(z)})).toString('base64')); } return o; };
    /* les poussières, les halos et les étiquettes ne font pas partie de ce qu'on mesure ; la barre du bas non plus : son indice (.inhint) s'efface en fondu au bout de
       trois ou quatre secondes, et il recouvre le bas de la zone du sol à cette taille d'écran. Tant que les captures tenaient dans ces trois secondes, rien ne se voyait ;
       sur le moteur de Safari de GitHub, plus lent, « le sol » changeait de 2,69 sans que le moteur y dessine quoi que ce soit (27 déc. 2026 : 0 partout, barre cachée) */
    const cache = await p.addStyleTag({content: '.infx,.inpin,.inglow,.inbar,.inhint,.inzone,.lifam,#toast{visibility:hidden!important}'});
    const v1 = await prise(0), v2 = await prise(.4), v3 = await prise(1.9);
    /* l'image fixe : la page sous le canvas, caché le temps des captures sans éteindre le décor. La page garde ainsi exactement la même mise en place pour les deux
       mesures, et le décor n'est pas refait entre elles */
    const voile = await p.addStyleTag({content: 'canvas.dv2{visibility:hidden!important}'}); const fixe = await prise(null); await voile.evaluate(e => e.remove()); await cache.evaluate(e => e.remove());
    const mes = await p.evaluate(async ([v1, v2, v3, fixe]) => {
      const lire = async b => { const i = new Image(); i.src = 'data:image/png;base64,' + b; await i.decode(); const c = document.createElement('canvas'); c.width = i.naturalWidth; c.height = i.naturalHeight; const x = c.getContext('2d'); x.drawImage(i, 0, 0); return x.getImageData(0, 0, c.width, c.height).data; };
      const ecart = async (a, b) => { const A = await lire(a), B = await lire(b); let s = 0; for (let i = 0; i < A.length; i += 4) s += Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) + Math.abs(A[i + 2] - B[i + 2]); return +(s / (A.length / 4 * 3)).toFixed(2); };
      /* la corde est un pendule : deux instants peuvent tomber sur le même angle (26 déc. 2026, sur le moteur de Safari de GitHub : 0,05 d'écart entre deux captures).
         On prend donc le plus grand écart entre trois instants et l'image fixe : ils ne peuvent pas tous montrer la corde au même endroit */
      const corde = Math.max(await ecart(v1[2], v3[2]), await ecart(v1[2], v2[2]), await ecart(v2[2], v3[2]), await ecart(v1[2], fixe[2]), await ecart(v2[2], fixe[2]), await ecart(v3[2], fixe[2]));
      /* près d'une flamme, sa lumière vacille sur le mur (c'est voulu) : on retire donc l'écart moyen de couleur et l'on ne mesure que ce qui a changé de forme */
      const forme = async (a, b) => { const A = await lire(a), B = await lire(b), n = A.length / 4, m = [0, 0, 0]; for (let i = 0; i < A.length; i += 4) for (let k = 0; k < 3; k++) m[k] += (A[i + k] - B[i + k]) / n; let s = 0; for (let i = 0; i < A.length; i += 4) for (let k = 0; k < 3; k++) s += Math.abs(A[i + k] - B[i + k] - m[k]); return +(s / (n * 3)).toFixed(2); };
      let murFlamme = 0, murCordes = 0; for (const v of [v1, v2, v3]) { murFlamme = Math.max(murFlamme, await forme(v[3], fixe[3])); murCordes = Math.max(murCordes, await ecart(v[4], fixe[4])); }
      return {torche: Math.max(await ecart(v1[0], v2[0]), await ecart(v2[0], v3[0])), sol: Math.max(await ecart(v1[1], fixe[1]), await ecart(v3[1], fixe[1])), corde, murFlamme, murCordes};
    }, [v1, v2, v3, fixe]);
    assert.ok(mes.torche > 1.5, 'la flamme de la torche doit danser : ' + JSON.stringify(mes));
    assert.ok(mes.sol < 2.5, 'le sol, loin des flammes, ne doit pas changer : ' + JSON.stringify(mes));
    assert.ok(mes.corde > .3, 'la corde qui pend doit se balancer : ' + JSON.stringify(mes));
    /* ce qui bouge n'emporte pas le décor (26 déc. 2026, le propriétaire : « un drapeau dans la guilde, le mur bouge aussi ») : le mur tout contre la flamme et le mur entre
       les deux cordes restent ceux de l'image fixe, à chaque instant */
    assert.ok(mes.murFlamme < 1.5 && mes.murCordes < 1.5, 'le mur, à côté d\'une flamme ou d\'une corde qui bouge, ne doit pas bouger : ' + JSON.stringify(mes));
    if (process.env.RL_MESURES) console.log('  Forge :', JSON.stringify(mes));
    /* 4. Un nouveau rendu garde le même canvas ; une autre pièce aussi (même moteur, autre image) */
    await p.evaluate(() => { DVP.cv.dataset.m = 'x'; render(); render(); }); await p.waitForTimeout(300);
    assert.deepEqual(await p.evaluate(() => { const c = document.querySelector('#app .inpan > canvas.dv2'); return [!!c && c.dataset.m === 'x' && c === DVP.cv, document.querySelectorAll('canvas.dv2').length]; }), [true, 1]);
    await ouvre(p, 'alchemy'); await vif(p, 'alchemy');
    assert.deepEqual(await p.evaluate(() => [DVP.cv.dataset.m, DVP.C.pendules.length, DVP.C.lueurs.length, DVP.C.nuit]), ['x', 5, 6, true], 'Alchimiste : cinq bouquets qui pendent (le paquet de racines reste fixe), six lueurs');
    await ouvre(p, 'house'); await vif(p); assert.ok((await p.evaluate(() => DVP.cle)).startsWith('house'));
    /* 4 bis. Au Monument de Guilde, les bannières se balancent et le mur entre elles ne bouge pas d'un pixel (le temps du décor arrêté à trois instants, même taille de dessin) */
    await ouvre(p, 'monument'); await vif(p, 'monument');
    const cacheG = await p.addStyleTag({content: '.infx,.inpin,.inglow,.inbar,.inhint,.inzone,.lifam,#toast{visibility:hidden!important}'});
    const ZG = [[384, 470, 44, 100], [353, 470, 13, 80], [445, 470, 12, 60]];   /* la grande bannière ; le mur à sa gauche ; le mur à sa droite */
    const guilde = async t => { await p.evaluate(t => { DVP.fige = t; DVP.pose = -9; DVP.q = 1; DVP.n = 0; DVP.moy = 40; }, t); await p.waitForFunction(() => DVP.n >= 2 && DVP.q === 1); const o = []; for (const z of ZG) { await zone(z); await frais(); o.push((await p.screenshot({clip: await zone(z)})).toString('base64')); } return o; };
    const g1 = await guilde(30), g2 = await guilde(30.8), g3 = await guilde(31.7);
    /* l'image fixe : canvas caché, décor toujours en place (voir l'étape 3) */
    const voileG = await p.addStyleTag({content: 'canvas.dv2{visibility:hidden!important}'}); const gf = []; for (const z of ZG) { await zone(z); await p.waitForTimeout(150); gf.push((await p.screenshot({clip: await zone(z)})).toString('base64')); }
    await voileG.evaluate(e => e.remove()); await p.evaluate(() => { DVP.fige = null; }); await cacheG.evaluate(e => e.remove());
    const mg = await p.evaluate(async ([g1, g2, g3, gf]) => {
      const lire = async b => { const i = new Image(); i.src = 'data:image/png;base64,' + b; await i.decode(); const c = document.createElement('canvas'); c.width = i.naturalWidth; c.height = i.naturalHeight; const x = c.getContext('2d'); x.drawImage(i, 0, 0); return x.getImageData(0, 0, c.width, c.height).data; };
      const ecart = async (a, b) => { const A = await lire(a), B = await lire(b); let s = 0; for (let i = 0; i < A.length; i += 4) s += Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) + Math.abs(A[i + 2] - B[i + 2]); return +(s / (A.length / 4 * 3)).toFixed(2); };
      let mur = 0; for (const g of [g1, g2, g3]) mur = Math.max(mur, await ecart(g[1], gf[1]), await ecart(g[2], gf[2]));
      return {banniere: Math.max(await ecart(g1[0], g2[0]), await ecart(g2[0], g3[0]), await ecart(g1[0], g3[0])), mur};
    }, [g1, g2, g3, gf]);
    assert.ok(mg.banniere > 1, 'la grande bannière de la Guilde doit se balancer : ' + JSON.stringify(mg));
    assert.ok(mg.mur < 1.5, 'le mur de la Guilde ne doit pas bouger avec les bannières : ' + JSON.stringify(mg));
    assert.deepEqual(await p.evaluate(() => [DVP.C.pendules.length, DVP.C.pendules.every(q => q[3] === 1), DVP.C.lueurs.every(l => l[3] === 3 || l[3] === 1)]), [3, true, true], 'trois bannières d\'étoffe ; la lumière des flammes est douce, sans tache vive');
    if (process.env.RL_MESURES) console.log('  Guilde :', JSON.stringify(mg));
    /* toutes les autres pièces démarrent aussi ; le Sanctuaire a son bassin */
    for (const id of ['sanctuary', 'runes', 'monument', 'refuge', 'barnabe']) if (pieces.includes(id)) { await ouvre(p, id); await vif(p, id); }
    /* le grenier et la cave s'ouvrent par la Maison : on y va tout droit */
    for (const id of ['attic', 'cellar']) if (pieces.includes(id)) { await p.evaluate(id => { closeAll(); stack = [{v: 'village'}, {v: 'vint', k: id}]; render(); }, id); await vif(p, id); }
    if (pieces.includes('sanctuary')) { await ouvre(p, 'sanctuary'); await vif(p, 'sanctuary'); assert.deepEqual(await p.evaluate(() => [DVP.C.bassins.length, DVP.C.flammes.length]), [1, 12]); }
    /* 4 ter. Le contrôle de la puce ne se trompe jamais sur une puce qui dessine bien : chaque point témoin de chaque pièce, amené au milieu de l'écran et pris seul, doit
       porter quelque chose à six instants. (Avant publication, le 26 déc. 2026 : les flammes ne laissaient plus toujours une trace à leur cœur, et le Monument se croyait
       en panne une fois sur quelques-unes, quand ses bannières étaient hors de l'écran) */
    const sain = async id => { const tem = await p.evaluate(() => DVP.C.temoins.map(q => q.slice())); assert.ok(tem.length > 0, id + ' : aucun témoin');
      for (const q of tem) for (const t of [40, 40.37, 41.1, 42.9, 44.2, 47.7]) {
        await p.evaluate(([q, t]) => { const sc = document.querySelector('.inscene'), pan = document.querySelector('.inpan'); sc.scrollLeft = Math.max(0, q[0] / 1920 * pan.getBoundingClientRect().width - sc.clientWidth / 2); DVP.C.temoins = [q]; DVP.fige = t; DVP.pose = t - 3; DVP.vu = false; }, [q, t]);
        await p.waitForFunction(() => DVP.vu || DVP.mort || !DVP.cv, null, {timeout: 8000}).catch(() => {});
        const e = await p.evaluate(() => ({mort: DVP.mort, vu: DVP.vu, cv: !!DVP.cv})); assert.deepEqual(e, {mort: false, vu: true, cv: true}, 'contrôle de la puce dans ' + id + ', témoin ' + JSON.stringify(q) + ' à t = ' + t + ' : ' + JSON.stringify(e)); }
      await p.evaluate(tem => { DVP.C.temoins = tem; DVP.fige = null; }, tem); };
    for (const id of ['forge', 'alchemy', 'house', 'sanctuary', 'runes', 'monument', 'refuge', 'barnabe']) if (pieces.some(n => n.startsWith(id))) { await ouvre(p, id); await vif(p); await sain(id); }
    for (const id of ['attic', 'cellar']) if (pieces.includes(id)) { await p.evaluate(id => { closeAll(); stack = [{v: 'village'}, {v: 'vint', k: id}]; render(); }, id); await vif(p, id); await sain(id); }
    /* 5. Une pièce qui n'a pas (encore) de décor vivant : rien n'est posé, pas de bouton */
    await p.evaluate(() => { DV_PIECES.zz_runes = DV_PIECES.runes; delete DV_PIECES.runes; }); await ouvre(p, 'runes'); await p.waitForSelector('.inpan > img'); await p.waitForTimeout(500);
    assert.deepEqual(await p.evaluate(() => [!!document.querySelector('.inpan > canvas.dv2'), !!document.querySelector('.invifb')]), [false, false], 'une pièce sans mesures reste fixe');
    await p.evaluate(() => { DV_PIECES.runes = DV_PIECES.zz_runes; delete DV_PIECES.zz_runes; });
    /* 6. Le bouton coupe (image fixe, choix gardé sur l'appareil) puis remet ; quitter la pièce arrête le dessin */
    await ouvre(p, 'forge'); await vif(p, 'forge'); await p.click('.invifb'); await p.waitForFunction(() => !document.querySelector('canvas.dv2'));
    assert.deepEqual(await p.evaluate(() => [localStorage.getItem('rl-decor'), document.querySelector('.invifb').getAttribute('aria-pressed'), document.querySelector('.inpan > img').naturalWidth > 0]), ['0', 'false', true]);
    await p.click('.invifb'); await vif(p, 'forge'); assert.equal(await p.evaluate(() => localStorage.getItem('rl-decor')), '1');
    await p.evaluate(() => { closeAll(); setRoot('train'); render(); }); await p.waitForFunction(() => DVP.raf === 0 && !document.querySelector('canvas.dv2'));
    /* 7. Le téléphone peine : dessin plus petit, puis image fixe et plus de bouton */
    await ouvre(p, 'forge'); await vif(p, 'forge');
    await p.evaluate(() => { DVP.tenace = false; DVP.n = 200; DVP.moy = 300; }); await p.waitForFunction(() => DVP.q < 1); assert.equal(await p.evaluate(() => DVP.mort), false);
    await p.evaluate(() => { DVP.q = .5; DVP.n = 200; DVP.moy = 300; }); await p.waitForFunction(() => DVP.mort && !document.querySelector('canvas.dv2') && !document.querySelector('.invifb'));
    assert.equal(await p.evaluate(() => document.querySelector('.inpan > img').naturalWidth > 0), true);
    /* 7 bis. Une puce qui peint tout en noir : l'image fixe revient dès la fin du fondu */
    const N = await page(b, {}, () => { WebGLRenderingContext.prototype.drawArrays = function () { this.clearColor(0, 0, 0, 1); this.clear(this.COLOR_BUFFER_BIT); }; });
    await ouvre(N.p, 'forge'); await N.p.waitForFunction(() => DVP.mort === true && !document.querySelector('canvas.dv2'), null, {timeout: 20000}).catch(async e => { throw new Error('puce qui peint en noir : ' + await etat(N.p)); }); assert.deepEqual(N.errors, []);
  } else console.log('  (ce navigateur n\'a pas WebGL : seule l\'image fixe est vérifiée)');
  assert.deepEqual(A.perdues, []); assert.deepEqual(A.errors, []);
  /* 8. « Réduire les animations » : ni canvas ni bouton */
  const B = await page(b, {reducedMotion: 'reduce'}); await ouvre(B.p, 'forge'); await B.p.waitForSelector('.inpan > img'); await B.p.waitForTimeout(700);
  assert.deepEqual(await B.p.evaluate(() => [!!document.querySelector('canvas.dv2'), !!document.querySelector('.invifb')]), [false, false]); assert.deepEqual(B.errors, []);
  /* 9. Pas de WebGL : l'image fixe, aucune erreur, et le bouton se retire au rendu suivant */
  const C = await page(b, {}, () => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return /webgl/.test(t) ? null : g.call(this, t, ...a); }; });
  await ouvre(C.p, 'forge'); await C.p.waitForFunction(() => DVP.mort === true); await C.p.evaluate(() => render()); await C.p.waitForTimeout(300);
  assert.deepEqual(await C.p.evaluate(() => [!!document.querySelector('canvas.dv2'), !!document.querySelector('.invifb'), document.querySelector('.inpan > img').naturalWidth > 0]), [false, false, true]); assert.deepEqual(C.errors, []);
  await b.close(); console.log(`Décor vivant des pièces : ${pieces.length} images décrites, ${gl ? 'canvas posé, torche qui danse, corde et bannières qui se balancent sans emporter le mur, sol immobile, changement de pièce, bouton, repli quand le téléphone peine ou que la puce dessine mal' : 'sans WebGL ici'}, image fixe sans WebGL ou avec moins d'animations : OK`);
})().catch(e => { console.error(e); process.exit(1); });
