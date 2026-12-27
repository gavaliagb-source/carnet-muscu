const assert = require('node:assert/strict');
const chromium = require('playwright')[process.env.NAVIGATEUR || 'chromium']; /* NAVIGATEUR=firefox ou webkit : les moteurs de Firefox et de Safari (l'iPhone) */
const {APP_VERSION} = require('../runelift-config');
/* Décor vivant (26 déc. 2026, src/js/village/decor-vivant.js) : un canvas WebGL anime l'image d'un lieu. Ce test vérifie le branchement :
   les textures existent pour chaque lieu, chaque saison et chaque heure ; le canvas se pose sur l'image et bouge ; le bouton coupe et remet ;
   un nouveau rendu garde le même canvas ; l'image fixe reste quand WebGL manque, quand le téléphone demande moins d'animations ou quand il peine.
   La beauté du mouvement ne se vérifie pas ici (voir l'audit). Si le navigateur du test n'a pas WebGL, seule la partie « image fixe » est jouée.
   Usage : node tests/decor-vivant-browser.js http://localhost:8770/   (NAVIGATEUR=webkit pour le moteur de Safari) */
const URL0 = process.argv[2] || 'http://localhost:8770/';
const ETAT = v => { if (!localStorage.getItem('carnet-muscu-v1')) localStorage.setItem('carnet-muscu-v1', JSON.stringify({routines: [], history: [], gold: 300, ecoSeen: 1, goldVet: 1, eco2: {t: '2026-01-01T00:00:00Z', med: []}, settings: {onboarded: true, game: true, lang: 'fr', unit: 'lb', seenVer: v, newsDay: '2099-01-01', obAsk: true, guideOff: 1, tour: {main: 1, wo: 1, village: 1}, name: 'Test', sfx: false}})); };
async function page(b, opt, avant) {
  const errors = [], perdues = [];
  const p = await (await b.newContext({viewport: {width: 390, height: 844}, locale: 'fr-CA', timezoneId: 'America/Toronto', serviceWorkers: 'block', ...opt})).newPage(); p.setDefaultTimeout(10000);
  p.on('pageerror', e => errors.push(e.message)); p.on('response', r => { if (r.status() >= 400 && /assets\//.test(r.url())) perdues.push(r.url()); }); await p.route(/^https:/, r => r.abort());
  await p.addInitScript(ETAT, APP_VERSION); if (avant) await p.addInitScript(avant);
  await p.goto(URL0); await p.waitForFunction(() => window.rlBoot && typeof LIEUX === 'object' && typeof decorVif === 'function');
  await p.evaluate(() => { try { obClose(); } catch (e) {} closeAll(); try { noelVu = 1; } catch (e) {} S.village = {house: 1, forge: 1, alchemy: 1, runes: 1, sanctuary: 1, refuge: 1, monument: 1}; save(); setRoot('village'); render(); });
  return {p, errors, perdues};
}
const ouvre = (p, lieu, th) => p.evaluate(([lieu, th]) => { closeAll(); Village.theme = () => th; setRoot('village'); render(); Village.open(lieu); }, [lieu, th]);
const vif = p => p.waitForFunction(() => !!document.querySelector('#app .inpan.vif > canvas.invif') && DVI.pret && DVI.n > 1, null, {timeout: 20000}); /* posé, et au moins deux images dessinées */
(async () => {
  const b = await chromium.launch();
  /* 1. Les textures de chaque lieu existent, pour chaque saison et chaque heure, et les mesures tiennent dans l'image */
  const A = await page(b), p = A.p;
  const manque = await p.evaluate(async () => {
    const out = [], vu = async u => { const r = await fetch(u); if (!r.ok) out.push(u); };
    const taille = async u => { const i = new Image(); i.src = u; try { await i.decode(); } catch (e) { return [0, 0]; } return [i.naturalWidth, i.naturalHeight]; };
    for (const [id, C] of Object.entries(DV_LIEUX)) {
      const base = 'assets/village/lieux/vif/' + id, seul = !!LIEUX[id].img;
      await vu(base + '-m1.webp');
      for (const se of seul ? [''] : ['summer', 'autumn', 'winter', 'spring']) {
        await vu(base + (se ? '-' + se : '') + '-m2.webp');
        for (const h of seul ? [''] : ['day', 'night']) { const n = base + (se ? '-' + se : '') + (h ? '-' + h : ''); if (C.atlas) await vu(n + '-a.webp'); if (C.ciel) { await vu(n + '-c.webp'); const t = await taille(n + '-c.webp'); if (t[0] !== C.ciel.l || t[1] !== C.ciel.h) out.push(n + '-c.webp : ' + t.join(' x ') + ' au lieu de ' + C.ciel.l + ' x ' + C.ciel.h); } }
      }
      const [W, H] = C.t, dans = (r, w, h) => r[0] >= 0 && r[1] >= 0 && r[0] + r[2] <= w && r[1] + r[3] <= h;
      if (C.moulin && !(dans(C.moulin.win, W, H) && dans(C.moulin.roue, ...C.atlas) && dans(C.moulin.fond, ...C.atlas))) out.push(id + ' : moulin hors cadre');
      if (C.lant && !(dans(C.lant.s, W, H) && dans(C.lant.f, W, H) && dans(C.lant.as, ...C.atlas) && dans(C.lant.af, ...C.atlas))) out.push(id + ' : lanterne hors cadre');
      if ((C.lueurs || []).length + (C.lant && C.lant.feu ? 1 : 0) > 6) out.push(id + ' : trop de lueurs');
      if (!LIEUX[id]) out.push(id + ' : lieu inconnu');
      if (C.ciel && C.ciel.d && C.ciel.l > 2048) out.push(id + ' : bande de ciel trop large pour les vieilles puces');
    }
    return out;
  });
  assert.deepEqual(manque, []);
  const lieux = await p.evaluate(() => Object.keys(DV_LIEUX)); assert.ok(lieux.includes('pres'));
  const gl = await p.evaluate(() => { try { const g = document.createElement('canvas').getContext('webgl'); return !!g && g.getShaderPrecisionFormat(g.FRAGMENT_SHADER, g.HIGH_FLOAT).precision > 0; } catch (e) { return false; } });
  if (gl) {
    /* 2. Le canvas se pose sur l'image, au bon format, et le halo fixe de la lanterne se retire */
    await ouvre(p, 'pres', 'day'); await vif(p);
    const e1 = await p.evaluate(() => { const c = document.querySelector('.invif'), i = document.querySelector('.inpan > img'), g = document.querySelector('.inpan .inglow'), bt = document.querySelector('.invifb');
      return {apres: c.previousElementSibling === i, w: c.width, h: c.height, glow: g ? getComputedStyle(g).display : 'none', bt: bt && bt.getAttribute('aria-pressed'), touche: getComputedStyle(c).pointerEvents, nom: bt && bt.getAttribute('aria-label')}; });
    assert.equal(e1.apres, true); assert.ok(e1.w <= 1600 && e1.w >= 64 && Math.abs(e1.w / e1.h - 16 / 9) < .02, JSON.stringify(e1)); assert.equal(e1.glow, 'none'); assert.equal(e1.bt, 'true'); assert.equal(e1.touche, 'none'); assert.equal(e1.nom, 'Décor animé');
    /* 3. Ça bouge : le moulin n'a pas la même image une seconde plus tard */
    const boite = await p.evaluate(() => { const s = document.querySelector('.inscene'), q = document.querySelector('.inpan'), C = DV_LIEUX.pres, r0 = q.getBoundingClientRect(); s.scrollLeft = C.moulin.c[0] / C.t[0] * r0.width - s.clientWidth / 2;
      const r = q.getBoundingClientRect(), k = r.width / C.t[0]; return {x: Math.round(r.left + (C.moulin.c[0] - 60) * k), y: Math.round(r.top + (C.moulin.c[1] - 60) * k), width: Math.round(120 * k), height: Math.round(120 * k)}; });
    await p.waitForTimeout(500); const s1 = await p.screenshot({clip: boite}); await p.waitForTimeout(1300); const s2 = await p.screenshot({clip: boite});
    assert.ok(!s1.equals(s2), 'le moulin ne tourne pas');
    /* 4. Un nouveau rendu garde le même canvas (pas de nouveau contexte WebGL à chaque fois) */
    await p.evaluate(() => { DVI.cv.dataset.m = 'x'; render(); render(); }); await p.waitForTimeout(300);
    assert.equal(await p.evaluate(() => { const c = document.querySelector('#app .inpan.vif > canvas.invif'); return !!c && c.dataset.m === 'x' && c === DVI.cv && document.querySelectorAll('canvas.invif').length === 1; }), true);
    /* 5. Le bouton coupe (image fixe, halo revenu, choix gardé sur l'appareil) puis remet */
    await p.click('.invifb'); await p.waitForFunction(() => !document.querySelector('.invif'));
    const e2 = await p.evaluate(() => ({vif: !!document.querySelector('.inpan.vif'), img: document.querySelector('.inpan > img').naturalWidth > 0, glow: getComputedStyle(document.querySelector('.inpan .inglow')).display, ls: localStorage.getItem('rl-decor'), bt: document.querySelector('.invifb').getAttribute('aria-pressed'), gl: !!DVI.gl}));
    assert.deepEqual(e2, {vif: false, img: true, glow: 'block', ls: '0', bt: 'false', gl: false});
    await p.click('.invifb'); await vif(p); assert.equal(await p.evaluate(() => localStorage.getItem('rl-decor')), '1');
    /* 6. Chaque saison et chaque heure démarre (la nuit et l'hiver ont leurs propres textures) */
    for (const th of ['night', 'spring-day', 'spring-night', 'autumn-day', 'autumn-night', 'winter-day', 'winter-night']) { await ouvre(p, 'pres', th); await vif(p); assert.equal(await p.evaluate(th => DVI.src.includes(th.includes('-') ? th : 'summer-' + th), th), true, th); }
    assert.deepEqual(await p.evaluate(() => [DVI.F.eau, DVI.F.pollen, DVI.F.nuit, DVI.F.sol]), [.3, 0, 1, 0], 'hiver, nuit : étang presque figé, pas de pollen ni d\'ombre de nuage');
    /* 6 bis. Les autres lieux démarrent aussi, chacun avec ce qui lui est propre */
    await ouvre(p, 'bois', 'day'); await vif(p); assert.deepEqual(await p.evaluate(() => [DVI.F.flux > 0, DVI.F.eau, !!DVI.C.ciel, DVI.F.pollen]), [true, 0, false, 1], 'bois : un ruisseau qui coule, pas de ciel qui défile');
    await ouvre(p, 'carriere', 'winter-night'); await vif(p); assert.deepEqual(await p.evaluate(() => [DVI.F.flux > 0 && DVI.F.flux < .5, DVI.F.eau, !!DVI.C.ciel, DVI.F.nuit]), [true, .3, true, 1], 'carrière en hiver : cascade et bassin presque figés');
    /* 6 ter. Vieille Carrière : au départ le ciel est exactement celui de l'image ; plus tard les nuages ont avancé, jusque contre la grue et entre ses cordes,
       et les cordes sont toujours là (26 déc. 2026 : un morceau de nuage restait figé autour de la grue, coupé net) */
    await ouvre(p, 'carriere', 'day'); await vif(p); assert.equal(await p.evaluate(() => DVI.C.ciel.d), 1);
    const zone = (x, y, l, h) => p.evaluate(([x, y, l, h]) => { const s = document.querySelector('.inscene'), q = document.querySelector('.inpan'), W = DV_LIEUX.carriere.t[0]; s.scrollLeft = 660 / W * q.getBoundingClientRect().width - s.clientWidth / 2;
      const r = q.getBoundingClientRect(), k = r.width / W; return {x: Math.round(r.left + x * k), y: Math.round(r.top + y * k), width: Math.round(l * k), height: Math.round(h * k)}; }, [x, y, l, h]);
    const ZONES = [[560, 30, 90, 90], [712, 170, 22, 26], [652, 160, 22, 60]];   /* du ciel libre ; le ciel sous les haubans ; les deux cordes du crochet */
    /* avant chaque capture, deux nouvelles images du moteur : sur le moteur de Safari, une capture prise juste après une autre montre souvent la page sans le canvas du
       décor (mesuré le 27 déc. 2026 sur la carte du Village : voir « prise » dans tests/decor-carte-browser.js) */
    const frais = async () => { const n = await p.evaluate(() => document.querySelector('#app .inpan.vif > canvas.invif') && DVI.pret ? DVI.n : -1); if (n >= 0) await p.waitForFunction(n => DVI.n >= n + 2, n); };
    /* pendant la mesure, le moteur garde sa pleine taille : sur une machine très lente il dessinerait plus petit au bout de 75 images, et les cordes de la grue, fines de
       deux points, pâliraient jusqu'à ne plus compter (vu le 27 déc. 2026 sur un processeur ralenti six fois : « cordes : 96 puis 0 ») */
    const prise = async t => { await p.evaluate(t => { if (t != null) DVI.t = t; DVI.q = 1; DVI.n = 0; DVI.moy = 40; }, t); await zone(...ZONES[0]); await p.waitForTimeout(350); const o = []; for (const z of ZONES) { const c = await zone(...z); await frais(); o.push((await p.screenshot({clip: c})).toString('base64')); } return o; };   /* un nouveau rendu remet le défilement à zéro : on replace la vue à chaque prise */
    const cache = await p.addStyleTag({content: '.infx,.inpin,.lifam,#toast{visibility:hidden!important}'});   /* les poussières qui volent, les étiquettes et le message « Décor fixe » ne font pas partie du ciel */
    const v0 = await prise(0), v1 = await prise(150);
    await p.click('.invifb'); await p.waitForFunction(() => !document.querySelector('.invif')); const fixe = await prise(null); await p.click('.invifb'); await vif(p); await cache.evaluate(e => e.remove());
    const mes = await p.evaluate(async ([v0, v1, fixe]) => {
      const lire = async b => { const i = new Image(); i.src = 'data:image/png;base64,' + b; await i.decode(); const c = document.createElement('canvas'); c.width = i.naturalWidth; c.height = i.naturalHeight; const x = c.getContext('2d'); x.drawImage(i, 0, 0); return x.getImageData(0, 0, c.width, c.height).data; };
      const ecart = async (a, b) => { const A = await lire(a), B = await lire(b); let s = 0; for (let i = 0; i < A.length; i += 4) s += Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) + Math.abs(A[i + 2] - B[i + 2]); return s / (A.length / 4 * 3); };
      const sombres = async a => { const A = await lire(a); let n = 0; for (let i = 0; i < A.length; i += 4) if (A[i] * .3 + A[i + 1] * .59 + A[i + 2] * .11 < 120) n++; return n; };
      return {depart: await ecart(v0[0], fixe[0]), departGrue: await ecart(v0[1], fixe[1]), plusTard: await ecart(v1[0], fixe[0]), plusTardGrue: await ecart(v1[1], fixe[1]), cordes: [await sombres(fixe[2]), await sombres(v1[2])]};
    }, [v0, v1, fixe]);
    assert.ok(mes.depart < 4 && mes.departGrue < 4, 'au départ, le ciel doit être celui de l\'image : ' + JSON.stringify(mes));
    assert.ok(mes.plusTard > 6 && mes.plusTardGrue > 6, 'les nuages doivent avancer, y compris sous les haubans de la grue : ' + JSON.stringify(mes));
    assert.ok(mes.cordes[0] > 20 && mes.cordes[1] > mes.cordes[0] * .7, 'les cordes de la grue doivent rester quand le ciel passe derrière : ' + JSON.stringify(mes));
    await p.evaluate(() => { closeAll(); Village.theme = () => 'day'; setRoot('village'); render(); Village.open('mine'); }); await vif(p);
    assert.deepEqual(await p.evaluate(() => [DVI.F.vent, DVI.F.eau, DVI.F.nuit, DVI.F.pollen, DVI.src]), [0, 1, 1, 0, 'assets/village/lieux/mine.webp'], 'mine : sous terre, pas de vent');
    /* 7. Quitter le lieu arrête le dessin */
    await p.evaluate(() => { closeAll(); setRoot('village'); render(); }); await p.waitForTimeout(400); assert.equal(await p.evaluate(() => DVI.raf), 0);
    /* 8. Le téléphone peine : on dessine plus petit, puis l'image fixe revient et le bouton disparaît */
    await ouvre(p, 'pres', 'day'); await vif(p);
    await p.evaluate(() => { DVI.n = 200; DVI.moy = 300; }); await p.waitForFunction(() => DVI.q < 1); assert.equal(await p.evaluate(() => DVI.mort), false);
    await p.evaluate(() => { DVI.q = .5; DVI.n = 200; DVI.moy = 300; }); await p.waitForFunction(() => DVI.mort && !document.querySelector('.invif') && !document.querySelector('.invifb'));
    assert.equal(await p.evaluate(() => document.querySelector('.inpan > img').naturalWidth > 0 && !document.querySelector('.inpan.vif')), true);
    /* 8 bis. Une puce qui ne dessine que du noir : l'image fixe revient dès la première image */
    const N = await page(b, {}, () => { const d = WebGLRenderingContext.prototype.drawArrays; WebGLRenderingContext.prototype.drawArrays = function () { this.clearColor(0, 0, 0, 1); this.clear(this.COLOR_BUFFER_BIT); }; });
    await ouvre(N.p, 'pres', 'day'); await N.p.waitForFunction(() => DVI.mort === true && !document.querySelector('.invif')); assert.equal(await N.p.evaluate(() => document.querySelector('.inpan > img').naturalWidth > 0), true); assert.deepEqual(N.errors, []);
  } else console.log('  (ce navigateur n\'a pas WebGL : seule l\'image fixe est vérifiée)');
  assert.deepEqual(A.perdues, []); assert.deepEqual(A.errors, []);
  /* 9. « Réduire les animations » : ni canvas ni bouton, l'image et son halo restent */
  const B = await page(b, {reducedMotion: 'reduce'}); await ouvre(B.p, 'pres', 'day'); await B.p.waitForSelector('.inpan > img'); await B.p.waitForTimeout(700);
  assert.deepEqual(await B.p.evaluate(() => [!!document.querySelector('.invif'), !!document.querySelector('.invifb'), !!document.querySelector('.inpan .inglow')]), [false, false, true]); assert.deepEqual(B.errors, []);
  /* 10. Pas de WebGL : l'image fixe, aucune erreur, et le bouton se retire au rendu suivant */
  const C = await page(b, {}, () => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return /webgl/.test(t) ? null : g.call(this, t, ...a); }; });
  await ouvre(C.p, 'pres', 'day'); await C.p.waitForFunction(() => DVI.mort === true); await C.p.evaluate(() => render()); await C.p.waitForTimeout(300);
  assert.deepEqual(await C.p.evaluate(() => [!!document.querySelector('.invif'), !!document.querySelector('.invifb'), document.querySelector('.inpan > img').naturalWidth > 0]), [false, false, true]); assert.deepEqual(C.errors, []);
  await b.close(); console.log(`Décor vivant : textures de ${lieux.length} lieu(x), ${gl ? 'canvas posé, mouvement, bouton, saisons, ciel de la carrière, repli quand le téléphone peine' : 'sans WebGL ici'}, image fixe sans WebGL ou avec moins d'animations : OK`);
})().catch(e => { console.error(e); process.exit(1); });
