const assert = require('node:assert/strict');
const chromium = require('playwright')[process.env.NAVIGATEUR || 'chromium']; /* NAVIGATEUR=firefox ou webkit : les moteurs de Firefox et de Safari (l'iPhone) */
const fs = require('node:fs'), path = require('node:path');
const {APP_VERSION} = require('../runelift-config');
/* Décor vivant de l'intérieur des bâtiments (26 déc. 2026, src/js/village/decor-pieces.js, moteur decor-scene.js) : dans chaque pièce, les flammes dansent, leur lumière
   vacille, ce qui pend se balance. Ce test vérifie le branchement : chaque pièce décrite a son image et des mesures qui tiennent dedans ; le canvas se pose juste
   au-dessus de l'image ; une flamme nue bouge, un point du sol ne change jamais ; changer de pièce garde le même canvas ; le bouton coupe et remet ; l'image fixe reste
   sans WebGL ou avec moins d'animations. La beauté du mouvement ne se vérifie pas ici (voir l'audit).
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
    if (!C.flammes.every(f => dans(f) && f[2] > 0 && f[3] !== 0) || !(C.pendules || []).every(q => dans(q) && q[2] > 0 && q[3] > 0) || !(C.lueurs || []).every(dans) || !(C.fixes || []).length || !C.fixes.every(dans)) out.push(n + ' : mesure hors de l\'image');
    if (!R.temoins.length) out.push(n + ' : ni flamme nue ni pendule pour vérifier que la puce dessine');
  } return out; }), []);
  assert.ok(pieces.includes('forge') && pieces.includes('alchemy') && pieces.includes('house'));
  const gl = await p.evaluate(() => { try { const g = document.createElement('canvas').getContext('webgl'); return !!g && g.getShaderPrecisionFormat(g.FRAGMENT_SHADER, g.HIGH_FLOAT).precision > 0; } catch (e) { return false; } });
  if (gl) {
    /* 2. Le canvas se pose juste après l'image de la pièce, sous les poussières et les repères ; le bouton du vent est dans la barre */
    await ouvre(p, 'forge'); await vif(p, 'forge');
    const e1 = await p.evaluate(() => { const c = document.querySelector('.inpan > canvas.dv2'), i = document.querySelector('.inpan > img'), bt = document.querySelector('.invifb'), fx = document.querySelector('.inpan > .infx');
      return {apres: c.previousElementSibling === i, w: c.width, h: c.height, z: getComputedStyle(c).zIndex, zfx: fx ? getComputedStyle(fx).zIndex : '9', touche: getComputedStyle(c).pointerEvents, bt: bt && bt.getAttribute('aria-pressed'), n: document.querySelectorAll('canvas.dv2').length}; });
    assert.equal(e1.apres, true); assert.ok(e1.w >= 64 && e1.w <= 1920 && Math.abs(e1.w / e1.h - 16 / 9) < .02, JSON.stringify(e1)); assert.ok(+e1.z < +e1.zfx, JSON.stringify(e1)); assert.equal(e1.touche, 'none'); assert.equal(e1.bt, 'true'); assert.equal(e1.n, 1);
    /* 3. Une torche danse ; un point du sol, loin de tout, ne change pas ; au départ l'image est celle de la pièce */
    const zone = z => p.evaluate(z => { const sc = document.querySelector('.inscene'), q0 = document.querySelector('.inpan'); sc.scrollLeft = Math.max(0, (z[0] + z[2] / 2) / 1920 * q0.getBoundingClientRect().width - sc.clientWidth / 2);
      const q = q0.getBoundingClientRect(), k = q.width / 1920; return {x: Math.round(q.left + z[0] * k), y: Math.round(q.top + z[1] * k), width: Math.max(2, Math.round(z[2] * k)), height: Math.max(2, Math.round(z[3] * k))}; }, z);
    const ZONES = [[605, 320, 54, 84], [900, 960, 120, 80], [1235, 150, 100, 130]];   /* la torche de gauche ; le sol ; la corde qui pend */
    const prise = async t => { if (t != null) { const n0 = await p.evaluate(t => { DVP.t = 20 + t; DVP.pose = -9; return DVP.n; }, t); await p.waitForFunction(n => DVP.n >= n + 2, n0); } const o = []; for (const z of ZONES) { await zone(z); await p.waitForTimeout(t == null ? 200 : 80); o.push((await p.screenshot({clip: await zone(z)})).toString('base64')); } return o; };
    const cache = await p.addStyleTag({content: '.infx,.inpin,.inglow,.lifam,#toast{visibility:hidden!important}'});   /* les poussières, les halos et les étiquettes ne font pas partie de ce qu'on mesure */
    const v1 = await prise(0), v2 = await prise(.4), v3 = await prise(1.9);
    await p.evaluate(() => dvBascule()); await p.waitForFunction(() => !document.querySelector('canvas.dv2')); const fixe = await prise(null); await p.evaluate(() => dvBascule()); await vif(p, 'forge'); await cache.evaluate(e => e.remove());
    const mes = await p.evaluate(async ([v1, v2, v3, fixe]) => {
      const lire = async b => { const i = new Image(); i.src = 'data:image/png;base64,' + b; await i.decode(); const c = document.createElement('canvas'); c.width = i.naturalWidth; c.height = i.naturalHeight; const x = c.getContext('2d'); x.drawImage(i, 0, 0); return x.getImageData(0, 0, c.width, c.height).data; };
      const ecart = async (a, b) => { const A = await lire(a), B = await lire(b); let s = 0; for (let i = 0; i < A.length; i += 4) s += Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) + Math.abs(A[i + 2] - B[i + 2]); return +(s / (A.length / 4 * 3)).toFixed(2); };
      /* la corde est un pendule : deux instants peuvent tomber sur le même angle (26 déc. 2026, sur le moteur de Safari de GitHub : 0,05 d'écart entre deux captures).
         On prend donc le plus grand écart entre trois instants et l'image fixe : ils ne peuvent pas tous montrer la corde au même endroit */
      const corde = Math.max(await ecart(v1[2], v3[2]), await ecart(v1[2], v2[2]), await ecart(v2[2], v3[2]), await ecart(v1[2], fixe[2]), await ecart(v2[2], fixe[2]), await ecart(v3[2], fixe[2]));
      return {torche: Math.max(await ecart(v1[0], v2[0]), await ecart(v2[0], v3[0])), sol: Math.max(await ecart(v1[1], fixe[1]), await ecart(v3[1], fixe[1])), corde};
    }, [v1, v2, v3, fixe]);
    assert.ok(mes.torche > 1.5, 'la flamme de la torche doit danser : ' + JSON.stringify(mes));
    assert.ok(mes.sol < 2.5, 'le sol, loin des flammes, ne doit pas changer : ' + JSON.stringify(mes));
    assert.ok(mes.corde > .3, 'la corde qui pend doit se balancer : ' + JSON.stringify(mes));
    /* 4. Un nouveau rendu garde le même canvas ; une autre pièce aussi (même moteur, autre image) */
    await p.evaluate(() => { DVP.cv.dataset.m = 'x'; render(); render(); }); await p.waitForTimeout(300);
    assert.deepEqual(await p.evaluate(() => { const c = document.querySelector('#app .inpan > canvas.dv2'); return [!!c && c.dataset.m === 'x' && c === DVP.cv, document.querySelectorAll('canvas.dv2').length]; }), [true, 1]);
    await ouvre(p, 'alchemy'); await vif(p, 'alchemy');
    assert.deepEqual(await p.evaluate(() => [DVP.cv.dataset.m, DVP.C.pendules.length, DVP.C.lueurs.length, DVP.C.nuit]), ['x', 6, 6, true], 'Alchimiste : six bouquets qui pendent, six lueurs');
    await ouvre(p, 'house'); await vif(p); assert.ok((await p.evaluate(() => DVP.cle)).startsWith('house'));
    /* toutes les autres pièces démarrent aussi ; le Sanctuaire a son bassin */
    for (const id of ['sanctuary', 'runes', 'monument', 'refuge', 'barnabe']) if (pieces.includes(id)) { await ouvre(p, id); await vif(p, id); }
    /* le grenier et la cave s'ouvrent par la Maison : on y va tout droit */
    for (const id of ['attic', 'cellar']) if (pieces.includes(id)) { await p.evaluate(id => { closeAll(); stack = [{v: 'village'}, {v: 'vint', k: id}]; render(); }, id); await vif(p, id); }
    if (pieces.includes('sanctuary')) { await ouvre(p, 'sanctuary'); await vif(p, 'sanctuary'); assert.deepEqual(await p.evaluate(() => [DVP.C.bassins.length, DVP.C.flammes.length]), [1, 12]); }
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
    await p.evaluate(() => { DVP.n = 200; DVP.moy = 300; }); await p.waitForFunction(() => DVP.q < 1); assert.equal(await p.evaluate(() => DVP.mort), false);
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
  await b.close(); console.log(`Décor vivant des pièces : ${pieces.length} images décrites, ${gl ? 'canvas posé, torche qui danse, corde qui se balance, sol immobile, changement de pièce, bouton, repli quand le téléphone peine ou que la puce dessine mal' : 'sans WebGL ici'}, image fixe sans WebGL ou avec moins d'animations : OK`);
})().catch(e => { console.error(e); process.exit(1); });
