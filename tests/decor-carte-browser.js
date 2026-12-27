const assert = require('node:assert/strict');
const chromium = require('playwright')[process.env.NAVIGATEUR || 'chromium']; /* NAVIGATEUR=firefox ou webkit : les moteurs de Firefox et de Safari (l'iPhone) */
const {APP_VERSION} = require('../runelift-config');
/* Décor vivant de la carte du Village (26 déc. 2026, src/js/village/decor-scene.js et decor-carte.js) : un canvas WebGL transparent, posé sur le fond et les calques
   des bâtiments, ne dessine que ce qui change (ciel, eau, arbres, fumée, lueurs, drapeaux). Ce test vérifie le branchement : les textures existent pour chaque thème
   et chaque famille de dessins, comme les planches des animaux de la ferme ; le canvas se pose et bouge ; au départ le ciel est celui de l'image, plus tard les nuages ont avancé, même autour du château, sans
   jamais passer devant lui ; un nouveau rendu garde le même canvas ; le bouton coupe et remet ; chaque thème démarre ; un changement de niveau et un chantier
   refont les caches sans changer de canvas ; l'image fixe reste quand WebGL manque, quand le téléphone demande moins d'animations, quand il peine ou quand la puce
   dessine n'importe quoi. La beauté du mouvement ne se vérifie pas ici (voir l'audit). Sans WebGL dans le navigateur du test, seule la partie « image fixe » est jouée.
   Usage : node tests/decor-carte-browser.js http://localhost:8770/   (NAVIGATEUR=webkit pour le moteur de Safari) */
const URL0 = process.argv[2] || 'http://localhost:8770/';
const ETAT = v => { if (!localStorage.getItem('carnet-muscu-v1')) localStorage.setItem('carnet-muscu-v1', JSON.stringify({routines: [], history: [], gold: 300, ecoSeen: 1, goldVet: 1, eco2: {t: '2026-01-01T00:00:00Z', med: []}, village: {house: 5, forge: 5, alchemy: 5, runes: 5, sanctuary: 5, refuge: 5, monument: 5}, settings: {onboarded: true, game: true, lang: 'fr', unit: 'lb', seenVer: v, newsDay: '2099-01-01'}})); };
/* Le thème de la carte suit la date et l'heure : on règle l'horloge de la page (les minuteries continuent de tourner). La page est à l'heure de Toronto : chaque date
   porte son décalage (14 h et 23 h là-bas), sinon la machine de GitHub, à l'heure universelle, donnerait 19 h pour la « nuit » (26 déc. 2026 : le test y a raté ainsi) */
const DATES = {day: '2026-07-15T14:00:00-04:00', night: '2026-07-15T23:00:00-04:00', 'spring-day': '2026-04-15T14:00:00-04:00', 'spring-night': '2026-04-15T23:00:00-04:00', 'autumn-day': '2026-10-15T14:00:00-04:00', 'autumn-night': '2026-10-15T23:00:00-04:00', 'winter-day': '2026-01-15T14:00:00-05:00', 'winter-night': '2026-01-15T23:00:00-05:00'};
async function page(b, opt, avant) {
  const errors = [], perdues = [];
  const p = await (await b.newContext({viewport: {width: 390, height: 844}, locale: 'fr-CA', timezoneId: 'America/Toronto', serviceWorkers: 'block', ...opt})).newPage(); p.setDefaultTimeout(10000);
  p.on('pageerror', e => errors.push(e.message)); p.on('response', r => { if (r.status() >= 400 && /assets\//.test(r.url())) perdues.push(r.url()); }); await p.route(/^https:/, r => r.abort());
  await p.clock.setFixedTime(new Date(DATES.day)); await p.addInitScript(ETAT, APP_VERSION); if (avant) await p.addInitScript(avant);
  await p.goto(URL0); await p.waitForFunction(() => window.rlBoot && typeof Village === 'object' && typeof decorCarte === 'function');
  await p.evaluate(() => { try { obClose(); } catch (e) {} closeAll(); try { noelVu = 1; } catch (e) {} });
  return {p, errors, perdues};
}
/* Ce que le moteur dessine lui-même, lu dans son canvas juste après un dessin qu'on lui demande, sans passer par la capture d'écran du navigateur. Pour chaque zone
   (en points de la carte) : la part des points où il dessine quelque chose et, si une lecture d'avant a été gardée (« garde »), l'écart avec elle.
   Pourquoi : le 26 déc. 2026, ce test a raté trois fois sur le moteur de Safari de GitHub avec « le ciel reste figé dans la case du château ». Rejoué 40 fois sur une
   branche de travail (tests/diag-decor-carte.js, branche travail/village-decor-vivant), le tour raté montrait des caches justes et un moteur qui dessinait bien tout
   le ciel : c'est la capture d'écran qui montrait la page sans le canvas (voir « prise », plus bas). Une capture ne suffit donc pas à dire que le moteur ne dessine
   pas : on le lui demande ici directement */
const LIRE = ([zones, garde]) => {
  const E = DVC, gl = E.gl, cv = E.cv; if (!gl || !cv || !E.pret) return null;
  if (E.raf) cancelAnimationFrame(E.raf); E.raf = 0; const now = performance.now(); E.dern = now - 40; E.acc = 0; dv2Tour(E, now);
  const W = cv.width, H = cv.height, k = W / DVC.C.t[0], couv = [], ecart = [];
  zones.forEach((z, i) => { const x = Math.floor(z[0] * k), w = Math.max(1, Math.floor(z[2] * k)), h = Math.max(1, Math.floor(z[3] * k)), y = Math.max(0, H - Math.floor(z[1] * k) - h), px = new Uint8Array(w * h * 4);
    gl.readPixels(x, y, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px); let n = 0; for (let j = 3; j < px.length; j += 4) if (px[j] > 8) n++; couv.push(+(n / (w * h)).toFixed(2));
    const av = (window.__lu || [])[i];
    if (av && av.length === px.length) { let d0 = 0, fort = 0; for (let j = 0; j < px.length; j += 4) { const d = Math.abs(px[j] - av[j]) + Math.abs(px[j + 1] - av[j + 1]) + Math.abs(px[j + 2] - av[j + 2]); d0 += d; if (d > 90) fort++; } ecart.push({moyen: +(d0 / (px.length / 4 * 3)).toFixed(2), forts: +(fort / (px.length / 4) * 100).toFixed(2)}); } else ecart.push(null);
    if (garde) (window.__lu = window.__lu || [])[i] = px; });
  return {couv, ecart, W, H};
};
const carte = async (p, th, niv) => { if (th) await p.clock.setFixedTime(new Date(DATES[th])); await p.evaluate(niv => { closeAll(); if (niv) { for (const k of Village.ORDER) S.village[k] = niv; save(); } setRoot('village'); render(); }, niv || 0); };
/* posé, et au moins deux images dessinées ; sinon l'erreur dit où en est le moteur (c'est tout ce qu'on a quand le test rate sur la machine de GitHub) */
const vif = (p, th) => p.waitForFunction(th => !!document.querySelector('#app .vlmap > canvas.dv2') && DVC.pret && DVC.cv.isConnected && DVC.n > 1 && (!th || DVC.cle.startsWith(th + '|')), th || '', {timeout: 20000})
  .catch(async e => { const etat = await p.evaluate(() => JSON.stringify({cle: DVC.cle, attend: DVC.attend, pret: DVC.pret, mort: DVC.mort, lieux: DVI.mort, n: DVC.n, q: DVC.q, moy: Math.round(DVC.moy), canvas: !!document.querySelector('#app .vlmap > canvas.dv2'), theme: (document.querySelector('#app .vlmap') || {dataset: {}}).dataset.theme || '', heure: new Date().toString()})).catch(() => '?'); throw new Error('le décor vivant de la carte ne démarre pas (' + (th || 'sans thème') + ') : ' + etat + ' ; ' + e.message.split('\n')[0]); });
(async () => {
  const b = await chromium.launch(); let capturesReprises = 0;   /* dit à la fin, pour suivre la fréquence des captures qui montrent l'image fixe */
  /* 1. Les textures existent, à la bonne taille, pour chaque thème et chaque famille de dessins ; les réglages tiennent dans ce que le moteur sait dessiner */
  const A = await page(b), p = A.p;
  const manque = await p.evaluate(async () => {
    const out = [], C = DV_CARTE, B = Village.BOX, base = 'assets/village/lieux/vif/village';
    const taille = async (u, l, h) => { const i = new Image(); i.src = u + '.webp'; try { await i.decode(); } catch (e) { out.push(u + ' : absente'); return; } if (i.naturalWidth !== l || i.naturalHeight !== h) out.push(u + ' : ' + i.naturalWidth + ' x ' + i.naturalHeight + ' au lieu de ' + l + ' x ' + h); };
    for (const th of Object.keys(Village.THEMES)) await taille(base + '-' + th + '-c', C.bande, C.hs * (th.endsWith('night') ? 2 : 1));
    if (!(C.bande > C.t[0] && C.bande <= 2048)) out.push('bande de ciel : plus large que la carte (le pont), et pas trop pour les vieilles puces');
    for (const n of ['', '-ruine', '-ruine-hiver']) await taille(base + '-ciel' + n, C.t[0], C.hs);
    for (const id of C.ciel) for (const f of ['', '-hiver']) { const l = B[id][2] * 3, h = Math.min(B[id][3], C.hs - B[id][1]) * 2; await taille(base + '-silh-' + id + f, l, h); if (l > 2048 || h > 2048) out.push(id + ' : planche de silhouettes de plus de 2048 pixels (limite gardée par précaution, voir l\'audit)'); }
    for (const f of ['', '-hj', '-hn']) { await taille(base + '-m1' + f, C.t[0] / 2, C.t[1] / 2); for (const id of Village.ORDER) { await taille(base + '-m1-' + id + f, B[id][2] / 2 * 5, B[id][3] / 2); if (B[id][2] / 2 * 5 > 2048) out.push(id + ' : planche du sol de plus de 2048 pixels (limite gardée par précaution, voir l\'audit)'); } }
    for (const r of C.ruine) if (!Village.THEMES[r]) out.push('ruine : thème inconnu ' + r);
    /* les animaux de la ferme : une planche par famille, à la taille annoncée ; à chaque niveau, dix animaux au plus, chacun dans la case du Refuge et dans sa rangée de la
       planche, avec un petit trajet (moins de 16 pixels), un tour de 5 à 60 secondes et un genre connu */
    for (const f of ['', '-hj', '-hn']) { const A = C.animaux[f]; if (!A) { out.push('animaux : famille ' + f + ' absente'); continue; } await taille(base + '-ani' + f, A.t[0], A.t[1]);
      if (A.t[0] > 2048 || A.t[1] > 2048) out.push('animaux' + f + ' : planche de plus de 2048 pixels (limite gardée par précaution, voir l\'audit)');
      for (let L = 1; L <= 5; L++) { const [y0, hr, liste] = A[L] || [0, 0, null]; if (!liste || !liste.length || liste.length > 10) { out.push('animaux' + f + ' niveau ' + L + ' : liste absente ou trop longue'); continue; }
        if (!(y0 >= 0 && y0 + hr <= A.t[1])) out.push('animaux' + f + ' niveau ' + L + ' : rangée hors de la planche');
        for (const a of liste) if (!(a.length === 10 && a[0] >= B.refuge[0] && a[1] >= B.refuge[1] && a[0] + a[2] <= B.refuge[0] + B.refuge[2] && a[1] + a[3] <= B.refuge[1] + B.refuge[3] && a[2] > 8 && a[3] > 8 && a[3] <= hr
          && Math.abs(a[4]) > 0 && Math.abs(a[4]) < 16 && Math.abs(a[5]) < 16 && a[6] >= 5 && a[6] <= 60 && a[7] >= 0 && a[7] < 1 && [0, 1, 2].includes(a[8]) && a[9] >= 0 && a[9] + a[2] <= A.t[0])) out.push('animaux' + f + ' niveau ' + L + ' : animal mal décrit ' + JSON.stringify(a)); } }
    /* le tour d'un animal (dv2Animal) : au départ il est à sa place, comme sur l'image ; il ne s'éloigne jamais plus que son trajet (plus le sautillement) ; il ne se montre en
       miroir qu'après son demi-tour ; sa tête ne se baisse pas pendant qu'il marche, et jamais de plus du cinquième de sa hauteur */
    for (const a of C.animaux[''][1][2]) { const z = dv2Animal(a, -a[7] * a[6], 1); if (Math.abs(z[0]) > .01 || Math.abs(z[1]) > .01 || z[3]) out.push('animal pas à sa place au départ : ' + JSON.stringify(z));
      let loin = 0, miroirTot = false, tete = 0; for (let k = 0; k < 400; k++) { const u = k / 400, e = dv2Animal(a, (u - a[7]) * a[6], 1); loin = Math.max(loin, Math.abs(e[0]) - Math.abs(a[4]), Math.abs(e[1]) - Math.abs(a[5]) - 2.3); tete = Math.max(tete, Math.abs(e[2]) / a[3]); if (e[3] && (u < .615 || u > .99)) miroirTot = true; }
      if (loin > .01 || miroirTot || tete > .2) out.push('tour d\'un animal : ' + JSON.stringify({a, loin, miroirTot, tete}));
      if (dv2Animal(a, 3, 0).some(v => v !== 0)) out.push('un animal ne bouge pas tant que le décor n\'est pas arrivé'); }
    /* au plus 6 cheminées, 6 lueurs et 4 drapeaux à la fois, quels que soient les niveaux ; et tout dans la carte */
    for (const th of ['day', 'winter-day']) for (const [type, max] of [['fumee', 6], ['lueurs', 6], ['drapeaux', 4]]) {
      let n = 0;
      for (const id of Village.ORDER) { let m = 0; for (let L = 1; L <= 5; L++) { const l = dvcPoints(type, th, id, L); m = Math.max(m, l.length); for (const q of l) if (!(q[0] >= 0 && q[0] <= C.t[0] && q[1] >= 0 && q[1] <= C.t[1])) out.push(type + ' ' + id + ' ' + L + ' : hors de la carte'); } n += m; }
      if (n > max) out.push(th + ' : trop de ' + type + ' (' + n + ')');
    }
    return out;
  });
  assert.deepEqual(manque, []);
  const gl = await p.evaluate(() => { try { const g = document.createElement('canvas').getContext('webgl'); return !!g && g.getShaderPrecisionFormat(g.FRAGMENT_SHADER, g.HIGH_FLOAT).precision > 0; } catch (e) { return false; } });
  if (gl) {
    /* 2. Le canvas se pose dans la carte, sous les effets et les étiquettes, au format de la carte ; le bouton est là */
    /* tant qu'on compare des images, le moteur ne se replie pas : sur une machine sans carte graphique, il pourrait rendre l'image fixe au milieu d'une mesure (26 déc. 2026,
       sur le moteur de Safari de GitHub : « la cascade ne bouge pas », parce que le décor s'était arrêté entre deux captures). L'étape 10 retire cette consigne */
    await p.evaluate(() => { DVC.tenace = true; });
    await carte(p, 'day', 5); await vif(p, 'day');
    const e1 = await p.evaluate(() => { const c = document.querySelector('.vlmap > canvas.dv2'), bt = document.querySelector('.vlvifb'), fx = document.querySelector('.vlmap > .vlfx');
      return {avant: !fx || !!(c.compareDocumentPosition(fx) & 4), w: c.width, h: c.height, z: +getComputedStyle(c).zIndex, zfx: fx ? +getComputedStyle(fx).zIndex : 99, touche: getComputedStyle(c).pointerEvents, bt: bt && bt.getAttribute('aria-pressed'), nom: bt && bt.getAttribute('aria-label'), cle: DVC.cle, n: document.querySelectorAll('canvas.dv2').length}; });
    assert.equal(e1.avant, true); assert.ok(e1.w >= 64 && e1.w <= 1080 && Math.abs(e1.w / e1.h - 9 / 16) < .01, JSON.stringify(e1)); assert.ok(e1.z > 4 && e1.z < e1.zfx, JSON.stringify(e1));
    assert.equal(e1.touche, 'none'); assert.equal(e1.bt, 'true'); assert.equal(e1.nom, 'Décor animé'); assert.equal(e1.cle, 'day|5555555'); assert.equal(e1.n, 1);
    /* 3. Au départ, le ciel est celui de l'image. Plus tard les nuages ont avancé, dans le ciel du fond comme dans celui du calque du château, et la tour du château n'a
       pas changé (le ciel ne passe jamais devant). La fumée et l'eau bougent d'un instant à l'autre */
    /* une seule capture de toute la carte par instant, découpée ensuite zone par zone (voir « prise », plus bas) */
    const cadre = await p.evaluate(() => { const q = document.querySelector('.vlmap').getBoundingClientRect(); return {x: Math.round(q.left), y: Math.round(q.top), width: Math.round(q.width), height: Math.floor(q.height), k: q.width / 1080}; });
    const ZONES = [[40, 40, 160, 120], [700, 60, 120, 60], [662, 230, 20, 50], [150, 780, 110, 140], [545, 745, 50, 90], [840, 1650, 220, 90], [600, 1560, 60, 40]];   /* ciel du fond ; ciel du calque du château ; grande tour ; fumée de la Forge ; grande cascade ; les vaches de la ferme ; l'herbe à gauche de l'enclos */
    /* on attend que le moteur ait vraiment dessiné deux images après le saut de temps (une machine lente peut mettre plus d'un tiers de seconde), puis on prend UNE
       capture de toute la carte. Sur le moteur de Safari, une capture prise juste après une autre montre souvent la page sans le canvas du décor : mesuré le
       27 déc. 2026 sur la machine de GitHub (tests/diag-decor-carte.js, branche travail/village-decor-vivant), 40 navigateurs, 120 séries par façon de faire. Une capture
       par zone, à la file : le canvas manquait dans 77 séries (jamais dans la première zone, dans 7 % des deuxièmes, dans un quart à un tiers des suivantes). Une
       seule capture de la carte : jamais. Une capture par zone après deux nouvelles images du moteur : jamais non plus. Les ratés « le ciel reste figé autour du
       château », « la fumée ne bouge pas », « la cascade ne bouge pas » du 26 déc. venaient tous de là, pas du décor */
    const prise = async t => { if (t != null) { const n0 = await p.evaluate(t => { DVC.t = DVC.t0 + t; DVC.pose = -9; return DVC.n; }, t); await p.waitForFunction(n => DVC.n >= n + 2, n0); } await p.waitForTimeout(t == null ? 350 : 120); return (await p.screenshot({clip: {x: cadre.x, y: cadre.y, width: cadre.width, height: cadre.height}})).toString('base64'); };
    const cache = await p.addStyleTag({content: '.vlfx,.vlpin,.vlhit,.vlvifb,.lifam,#toast{visibility:hidden!important}'});   /* la neige, les étiquettes et le message « Décor fixe » ne font pas partie du décor */
    /* l'image fixe : la page sous le canvas, qui ne dessine que des différences. Le canvas est caché le temps de la capture, sans arrêter le décor : les mêmes caches
       servent ainsi à toutes les mesures, et des captures douteuses se reprennent telles quelles */
    const voile = await p.addStyleTag({content: 'canvas.dv2{visibility:hidden!important}'}); const fixe = await prise(null); await voile.evaluate(e => e.remove());
    const comparer = (v0, v1, v2) => p.evaluate(async ([v0, v1, v2, fixe, zones, k]) => {
      const lire = async b => { const i = new Image(); i.src = 'data:image/png;base64,' + b; await i.decode(); const c = document.createElement('canvas'); c.width = i.naturalWidth; c.height = i.naturalHeight; const x = c.getContext('2d'); x.drawImage(i, 0, 0); return {d: x.getImageData(0, 0, c.width, c.height).data, w: c.width, h: c.height}; };
      const I = {v0: await lire(v0), v1: await lire(v1), v2: await lire(v2), fixe: await lire(fixe)};
      const ecart = (a, b, n) => { const A = I[a], B = I[b], z = zones[n], w = Math.max(2, Math.round(z[2] * k)), h = Math.max(2, Math.round(z[3] * k)), x0 = Math.min(A.w - w, Math.round(z[0] * k)), y0 = Math.min(A.h - h, Math.round(z[1] * k)); let s = 0;
        for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) { const i = (y * A.w + x) * 4; s += Math.abs(A.d[i] - B.d[i]) + Math.abs(A.d[i + 1] - B.d[i + 1]) + Math.abs(A.d[i + 2] - B.d[i + 2]); } return +(s / (w * h * 3)).toFixed(2); };
      return {depart: ecart('v0', 'fixe', 0), plusTard: ecart('v1', 'fixe', 0), plusTardChateau: ecart('v1', 'fixe', 1), tour: ecart('v1', 'fixe', 2), fumee: ecart('v1', 'v2', 3), cascade: ecart('v1', 'v2', 4),
        vaches: Math.max(ecart('v1', 'fixe', 5), ecart('v2', 'fixe', 5), ecart('v1', 'v2', 5)), herbe: Math.max(ecart('v1', 'fixe', 6), ecart('v2', 'fixe', 6))};
    }, [v0, v1, v2, fixe, ZONES, cadre.k]);
    /* par précaution, si quelque chose semble ne pas bouger, on reprend les captures, deux fois au plus, sur les mêmes caches. Un cache vraiment faux raterait les trois
       fois, et la lecture du moteur, plus bas, le dirait aussi */
    const bouge = m => m.plusTard > 6 && m.plusTardChateau > 6 && m.fumee > .4 && m.cascade > 1 && m.vaches > .8;
    let mes = null, reprises = -1;
    do { reprises++; const v0 = await prise(0), v1 = await prise(150), v2 = await prise(152); mes = await comparer(v0, v1, v2); } while (!bouge(mes) && reprises < 2);
    mes.reprises = capturesReprises = reprises; await cache.evaluate(e => e.remove());
    /* le moteur lui-même : il dessine tout le ciel (case du château comprise) et presque toute la cascade ; rien sur la grande tour ni sur l'herbe à côté de
       l'enclos. La fumée et les animaux, dont la part change d'un instant à l'autre, sont jugés par les captures */
    const mot = await p.evaluate(LIRE, [ZONES]); mes.moteur = mot && mot.couv;
    assert.ok(mot && mot.couv[0] > .95 && mot.couv[1] > .95 && mot.couv[4] > .8, 'le moteur doit dessiner le ciel, case du château comprise, et la cascade : ' + JSON.stringify(mes));
    assert.ok(mot.couv[2] < .02 && mot.couv[6] < .02, 'le moteur ne doit rien dessiner sur la tour du château ni sur l\'herbe à côté de l\'enclos : ' + JSON.stringify(mes));
    assert.ok(mes.depart < 4, 'au départ, le ciel doit être celui de l\'image : ' + JSON.stringify(mes));
    assert.ok(mes.plusTard > 6 && mes.plusTardChateau > 6, 'les nuages doivent avancer, y compris dans le ciel du calque du château : ' + JSON.stringify(mes));
    assert.ok(mes.tour < 3, 'le ciel ne doit jamais passer devant le château : ' + JSON.stringify(mes));
    assert.ok(mes.fumee > .4 && mes.cascade > 1, 'la fumée et la cascade doivent bouger : ' + JSON.stringify(mes));
    /* les animaux de la ferme bougent ; l'herbe juste à côté de l'enclos, elle, reste celle de l'image */
    assert.ok(mes.vaches > .8, 'les vaches de la ferme doivent bouger : ' + JSON.stringify(mes)); assert.ok(mes.herbe < 1, 'l\'herbe à côté de l\'enclos ne doit pas bouger : ' + JSON.stringify(mes));
    assert.deepEqual(await p.evaluate(() => [DVC.C.animaux.length, DVC.C.solAnimaux > 0, !!DVC.an]), [5, true, true], 'été, niveau 5 : deux vaches, une poule dans l\'enclos, trois dehors (deux se touchent)');
    /* 4. Un nouveau rendu garde le même canvas (pas de nouveau contexte WebGL à chaque fois), sans nouveau fondu */
    const pose0 = await p.evaluate(() => { DVC.cv.dataset.m = 'x'; const q = DVC.pose; render(); render(); return q; }); await p.waitForTimeout(300);
    assert.deepEqual(await p.evaluate(q => { const c = document.querySelector('#app .vlmap > canvas.dv2'); return [!!c && c.dataset.m === 'x' && c === DVC.cv, document.querySelectorAll('canvas.dv2').length, DVC.pose === q]; }, pose0), [true, 1, true]);
    /* 5. Le bouton coupe (image fixe, choix gardé sur l'appareil, les anciens reflets d'eau reprennent) puis remet (en été, l'ancienne ambiance ne dessine alors plus rien) */
    const reflets = () => { const c = document.querySelector('#app .vlmap .vlfx'); if (!c || !c.width) return false; const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; for (let i = 3; i < d.length; i += 4) if (d[i] > 0) return true; return false; };
    await p.waitForFunction(() => Village._fx().run && Village._fx().water); const im0 = await p.evaluate(() => Village._fx().frames); await p.waitForFunction(n => Village._fx().frames > n + 5, im0);
    assert.equal(await p.evaluate(reflets), false, 'le décor vivant fait couler l\'eau : les anciens reflets se taisent');
    await p.click('.vlvifb'); await p.waitForFunction(() => !document.querySelector('canvas.dv2')); await p.waitForFunction(reflets, null, {timeout: 8000});
    assert.deepEqual(await p.evaluate(() => ({ls: localStorage.getItem('rl-decor'), bt: document.querySelector('.vlvifb').getAttribute('aria-pressed'), gl: !!DVC.gl, actif: dvCarteActive(), img: document.querySelector('.vlmap > img.vlbg').naturalWidth > 0})), {ls: '0', bt: 'false', gl: false, actif: false, img: true});
    await p.click('.vlvifb'); await vif(p, 'day'); assert.equal(await p.evaluate(() => localStorage.getItem('rl-decor')), '1'); assert.equal(await p.evaluate(() => dvCarteActive()), true);
    /* 6. Chaque thème démarre, avec sa famille de dessins : l'hiver n'a pas de vent, l'hiver de jour a ses propres silhouettes et une cheminée de moins à la Forge */
    for (const th of ['night', 'spring-day', 'spring-night', 'autumn-day', 'autumn-night', 'winter-day', 'winter-night']) { await carte(p, th, 5); await vif(p, th); assert.equal(await p.evaluate(() => DVC.C.nuit), th.endsWith('night'), th); }
    assert.deepEqual(await p.evaluate(() => [DVC.C.forces.vent, DVC.C.forces.eau, DVC.C.ciel.nuit, DVC.C.fumee.length, DVC.C.drapeaux.length]), [0, .7, true, 4, 3], 'hiver de nuit : pas de vent, les quatre cheminées et les trois drapeaux de l\'été');
    /* un Refuge pas encore construit : aucun animal, et rien ne casse */
    await p.evaluate(() => { S.village.refuge = 0; save(); render(); }); await p.waitForFunction(() => DVC.pret && !DVC.attend && DVC.cle.endsWith('0') && DVC.C && DVC.C.animaux.length === 0, null, {timeout: 15000});
    assert.equal(await p.evaluate(() => !!DVC.an), false);
    /* 6 bis. Le thème change sous les yeux du joueur (à 20 h, à 6 h, ou par les boutons du mode test) : l'ancienne carte s'efface en fondu par-dessus la nouvelle. Le décor
       se refait avec les calques de la nouvelle carte, pas avec ceux de l'ancienne, encore à l'écran pendant le fondu (26 déc. 2026, sur le téléphone du propriétaire :
       des morceaux de la grange d'automne flottaient sur la rivière d'hiver). On compare la rivière à ce que donne un rendu direct du même thème, le temps du décor arrêté */
    await carte(p, 'autumn-day', 2); await p.evaluate(() => { S.settings.lab = true; render(); }); await vif(p, 'autumn-day');
    /* la rivière telle que le moteur la dessine, le temps du décor arrêté et à la même taille de dessin, lue dans son canvas (voir LIRE) : ni capture d'écran, ni image
       en retard d'un temps (le 26 déc. 2026, comparée par captures sur le moteur de Safari de GitHub : 1,53 d'écart pour 1,5 permis, sans rien de faux dans le décor) */
    const RIV = [[600, 1420, 440, 160]];
    const riviere = async garde => { await p.evaluate(() => { DVC.fige = 500; DVC.t0 = 493; DVC.pose = -9; DVC.q = 1; DVC.n = 0; DVC.moy = 40; }); const r = await p.evaluate(LIRE, [RIV, garde]); await p.evaluate(() => { DVC.fige = null; }); return r; };
    /* le clic et le compte se font dans le même geste : le fondu ne dure que 0,7 s, et une machine lente arrivait après la fin (raté une fois sur six sur un processeur
       ralenti six fois, le 26 déc. 2026) */
    const fondu = await p.evaluate(() => { document.querySelector('#app .vldev [data-season="winter"]').click(); const m = document.querySelector('#app .vlmap'); return [m.dataset.theme, m.querySelectorAll('.vlfade img.vlly').length]; });
    assert.deepEqual(fondu, ['winter-day', 7], 'pendant le fondu, les calques de l\'ancienne carte sont encore dans la page');
    await vif(p, 'winter-day'); await p.waitForFunction(() => !document.querySelector('#app .vlfade') && !DVC.attend && DVC.cle === 'winter-day|2222222');
    const apresFondu = await riviere(true);
    await p.evaluate(() => { dv2Tout(); render(); }); await vif(p, 'winter-day'); const direct = await riviere(false), ecartRiv = direct && direct.ecart[0];
    assert.ok(apresFondu && direct && apresFondu.couv[0] > .1 && direct.couv[0] > .1, 'le moteur doit dessiner la rivière : ' + JSON.stringify([apresFondu, direct]));
    assert.ok(ecartRiv && ecartRiv.moyen < .5 && ecartRiv.forts < .2, 'après un changement de thème, le décor doit être fait avec les calques de la nouvelle carte : ' + JSON.stringify([ecartRiv, apresFondu.couv, direct.couv]));
    await p.click('#app .vldev [data-season="auto"]'); await p.waitForFunction(() => document.querySelector('#app .vlmap').dataset.theme === 'autumn-day'); await p.evaluate(() => { S.settings.lab = false; render(); });
    await carte(p, 'winter-day', 3); await vif(p, 'winter-day'); await p.waitForFunction(() => DVC.cle === 'winter-day|3333333');
    assert.equal(await p.evaluate(() => DVC.C.animaux.length), 3, 'hiver de jour, niveau 3 : les deux vaches et la poule');
    assert.deepEqual(await p.evaluate(() => [DVC.C.fumee.length, DVC.C.lueurs.length, DVC.C.drapeaux.length]), [3, 2, 0], 'hiver de jour, niveau 3 : une seule cheminée à la Forge, pas de cristal au sommet de la tour');
    await carte(p, 'day', 3); await vif(p, 'day'); await p.waitForFunction(() => DVC.cle === 'day|3333333');
    assert.deepEqual(await p.evaluate(() => [DVC.C.fumee.length, DVC.C.lueurs.length, DVC.C.forces.vent > 0]), [4, 3, true]);
    /* 7. Un bâtiment change de niveau : les caches sont refaits, le canvas reste le même et le ciel ne repart pas de zéro */
    const t0 = await p.evaluate(() => { DVC.cv.dataset.m = 'y'; return DVC.t0; });
    await p.evaluate(() => { S.village.monument = 5; save(); render(); }); await p.waitForFunction(() => DVC.cle.startsWith('day|') && DVC.cle !== 'day|3333333' && DVC.pret);
    assert.deepEqual(await p.evaluate(t0 => [DVC.cv.dataset.m, DVC.t0 === t0, DVC.C.drapeaux.length, document.querySelectorAll('canvas.dv2').length], t0), ['y', true, 2, 1]);
    /* 8. Un chantier (mode test) : le décor apprend la nouvelle silhouette, puis le bâtiment apparaît ; même canvas, la clé suit ce que la page montre */
    await p.evaluate(() => { S.settings.lab = true; render(); }); await p.click('#app .vldev [data-l="2"]'); await p.waitForFunction(() => DVC.cle === 'day|2222222');
    await p.click('#app .vldev [data-act="vl-devanim"]'); await p.waitForSelector('#app .vlhit[data-id="forge"].vlwork .vlscaf');
    await p.waitForFunction(() => { const i = Village.ORDER.indexOf('forge'); return DVC.cle.split('|')[1][i] === '3'; }, null, {timeout: 8000});
    assert.deepEqual(await p.evaluate(() => [DVC.cv.dataset.m, DVC.C.fumee.length, document.querySelectorAll('canvas.dv2').length]), ['y', 4, 1], 'la Forge au niveau 3 a deux cheminées');
    await p.waitForSelector('.vldone', {timeout: 6000}); await p.evaluate(() => { closeAll(); S.settings.lab = false; render(); });
    await p.waitForFunction(() => { const n = {}; document.querySelectorAll('#app img.vlly').forEach(i => { n[i.dataset.ly] = i.dataset.lv; }); return !DVC.attend && DVC.cle === 'day|' + Village.ORDER.map(id => n[id] || 0).join(''); });
    /* 9. Quitter le Village arrête le dessin (la scène est gardée un moment : on y revient souvent) ; y revenir reprend le même canvas */
    await p.evaluate(() => { closeAll(); setRoot('train'); render(); }); await p.waitForFunction(() => DVC.raf === 0 && !document.querySelector('canvas.dv2'));
    assert.equal(await p.evaluate(() => !!DVC.gl), true);
    await carte(p, 'day'); await vif(p, 'day'); assert.equal(await p.evaluate(() => DVC.cv.dataset.m), 'y');
    /* 10. Le téléphone peine : on dessine plus petit, puis l'image fixe revient et le bouton disparaît */
    await p.evaluate(() => { DVC.tenace = false; DVC.n = 200; DVC.moy = 300; }); await p.waitForFunction(() => DVC.q < 1); assert.equal(await p.evaluate(() => DVC.mort), false);
    await p.evaluate(() => { DVC.q = .5; DVC.n = 200; DVC.moy = 300; }); await p.waitForFunction(() => DVC.mort && !document.querySelector('canvas.dv2') && !document.querySelector('.vlvifb'));
    assert.equal(await p.evaluate(() => document.querySelector('.vlmap > img.vlbg').naturalWidth > 0 && !dvCarteActive()), true);
    /* 10 bis. Une puce qui peint tout en noir, ou qui ne dessine rien : l'image fixe revient dès la fin du fondu */
    const N = await page(b, {}, () => { WebGLRenderingContext.prototype.drawArrays = function () { this.clearColor(0, 0, 0, 1); this.clear(this.COLOR_BUFFER_BIT); }; });
    await carte(N.p, 'day'); await N.p.waitForFunction(() => DVC.mort === true && !document.querySelector('canvas.dv2'), null, {timeout: 20000}); assert.equal(await N.p.evaluate(() => document.querySelector('.vlmap > img.vlbg').naturalWidth > 0), true); assert.deepEqual(N.errors, []);
    const V = await page(b, {}, () => { WebGLRenderingContext.prototype.drawArrays = function () {}; });
    await carte(V.p, 'day'); await V.p.waitForFunction(() => DVC.mort === true && !document.querySelector('canvas.dv2'), null, {timeout: 20000}); assert.deepEqual(V.errors, []);
  } else console.log('  (ce navigateur n\'a pas WebGL : seule l\'image fixe est vérifiée)');
  assert.deepEqual(A.perdues, []); assert.deepEqual(A.errors, []);
  /* 11. « Réduire les animations » : ni canvas ni bouton, la carte reste */
  const B = await page(b, {reducedMotion: 'reduce'}); await carte(B.p, 'day'); await B.p.waitForSelector('.vlmap > img.vlbg'); await B.p.waitForTimeout(700);
  assert.deepEqual(await B.p.evaluate(() => [!!document.querySelector('canvas.dv2'), !!document.querySelector('.vlvifb'), document.querySelectorAll('.vlmap > img.vlly').length]), [false, false, 7]); assert.deepEqual(B.errors, []);
  /* 12. Pas de WebGL : la carte fixe, aucune erreur, et le bouton se retire au rendu suivant */
  const C = await page(b, {}, () => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return /webgl/.test(t) ? null : g.call(this, t, ...a); }; });
  await carte(C.p, 'day'); await C.p.waitForFunction(() => DVC.mort === true); await C.p.evaluate(() => render()); await C.p.waitForTimeout(300);
  assert.deepEqual(await C.p.evaluate(() => [!!document.querySelector('canvas.dv2'), !!document.querySelector('.vlvifb'), document.querySelector('.vlmap > img.vlbg').naturalWidth > 0]), [false, false, true]); assert.deepEqual(C.errors, []);
  await b.close(); console.log(`Décor vivant de la carte : textures des 8 thèmes et des 3 familles, ${gl ? 'canvas posé, ciel qui avance sans passer devant le château, fumée et cascade, animaux de la ferme, bouton, thèmes, niveaux, chantier, repli quand le téléphone peine ou que la puce dessine mal' : 'sans WebGL ici'}, carte fixe sans WebGL ou avec moins d'animations : OK${capturesReprises ? ' (captures reprises ' + capturesReprises + ' fois : une capture d\'écran avait montré l\'image fixe)' : ''}`);
})().catch(e => { console.error(e); process.exit(1); });
