/* Décor vivant de la carte du Village (26 déc. 2026, demande du propriétaire : « il manque juste le village principal »).
   La carte n'est pas une image mais un fond et sept calques de bâtiments, un par niveau ; chaque calque est un morceau de la scène (son ciel, ses arbres,
   son eau), pas une découpe du bâtiment. À chaque changement de thème ou de niveau, on refait donc ici, dans des canvas : l'image entière (comme la page
   la montre), le cache du ciel (les crêtes du fond, puis la silhouette de chaque calque qui touche le ciel) et le cache du sol (vent, eau calme, eau qui tombe).
   Le moteur (decor-scene.js) ne rend ensuite que ce qui change. Textures : assets/village/lieux/vif/village-*, fabriquées par scripts/decor-vivant/ (v*.py).
   Trois familles de dessins : les six thèmes du printemps, de l'été et de l'automne sont le même dessin recoloré ; l'hiver de nuit reprend ces bâtiments sous la neige
   (mêmes silhouettes, mais son eau à lui) ; l'hiver de jour a d'autres bâtiments à plusieurs niveaux (ses silhouettes, son eau, quelques cheminées en moins).
   Mesures en pixels de la carte (1080 x 1920). */
const DV_CARTE = {
  /* la bande de ciel : celui du fond (1080) puis un pont de 240 pixels qui la referme sur elle-même ; au départ, l'écran montre donc exactement l'image */
  t: [1080, 1920], hs: 512, bande: 1320, v: 2.4, vent: .8,
  /* la rivière coule vers la droite, en descendant un peu (pixels par seconde, pour les éclats) */
  courant: [14, 3],
  /* fonds où une grande ruine se dresse devant le ciel (les autres n'ont que des pierres basses) */
  ruine: ['spring-day', 'spring-night', 'autumn-day', 'autumn-night', 'winter-night'],
  /* calques dont l'image monte jusqu'au ciel */
  ciel: ['monument', 'sanctuary', 'runes'],
  /* cheminées, par bâtiment et par niveau : [x, y du haut de la cheminée, sa largeur, force]. La fumée peinte sur l'image est déjà là : la nôtre monte du même côté
     (largeur négative : vers la gauche, comme celle de la grande cheminée de la Forge à partir du niveau 3) */
  fumee: {
    forge: {1: [[206, 955, 14, 1]], 2: [[206, 918, 16, 1]], 3: [[204, 922, -16, 1], [393, 972, 12, .8]], 4: [[206, 922, -16, 1], [395, 972, 12, .8]], 5: [[205, 922, -16, 1], [392, 972, 12, .8]]},
    alchemy: {1: [[926, 1006, 13, .9]], 2: [[926, 1006, 13, .9]], 3: [[921, 954, 13, .9]], 4: [[921, 954, 13, .9]], 5: [[921, 954, 13, .9]]},
    house: {1: [[155, 1417, 14, .9]], 2: [[155, 1417, 14, .9]], 3: [[147, 1360, 14, .9]], 4: [[147, 1360, 14, .9]], 5: [[147, 1360, 14, .9]]}
  },
  /* lueurs : [x, y, rayon, type (1 respire, 2 flamme), couleur, force, phase]. Le foyer de la Forge ; les cristaux de la tour des Runes à partir du niveau 3 */
  lueurs: {
    forge: {1: [[227, 1123, 24, 2, [1, .6, .25], .9, 0]], 2: [[227, 1123, 24, 2, [1, .6, .25], .9, 0]], 3: [[228, 1123, 24, 2, [1, .6, .25], .9, 0]], 4: [[231, 1123, 24, 2, [1, .6, .25], .9, 0]], 5: [[227, 1123, 24, 2, [1, .6, .25], .9, 0]]},
    runes: {3: [[922, 560, 40, 1, [.45, .8, 1], .14, 0], [958, 780, 22, 1, [.45, .8, 1], .12, 1.9]], 4: [[945, 545, 44, 1, [.45, .8, 1], .14, 0], [944, 782, 20, 1, [.45, .8, 1], .12, 1.9]], 5: [[928, 522, 46, 1, [.45, .8, 1], .14, 0], [776, 722, 50, 1, [.45, .8, 1], .12, 1.9]]}
  },
  /* drapeaux qui flottent devant le ciel : [x, y de l'attache à la hampe, longueur, demi-hauteur de la boîte]. Ceux qui sont posés devant un toit restent fixes */
  drapeaux: {monument: {4: [[528, 297, 24, 11]], 5: [[658, 136, 36, 16], [452, 320, 31, 13]]}, runes: {5: [[806, 382, 30, 13]]}},
  /* l'hiver de jour, ce qui n'est pas au même endroit : la Forge a une autre cheminée au niveau 2 et une seule aux niveaux 3 et 4 ; la tour des Runes porte un toit
     au niveau 3 ; le Monument n'a pas de drapeau au niveau 4 */
  hiverJour: {fumee: {forge: {2: [[206, 958, 14, 1]], 3: [[204, 922, -16, 1]], 4: [[206, 922, -16, 1]]}}, lueurs: {runes: {3: [[958, 780, 22, 1, [.45, .8, 1], .12, 1.9]]}}, drapeaux: {monument: {4: []}}},
  /* les animaux de la ferme (calque du Refuge), par famille de dessins puis par niveau : [y de la rangée dans la planche, sa hauteur, les animaux]. Un animal :
     [x, y, largeur, hauteur de sa case sur la carte ; son petit trajet x, y ; la durée de son tour (s) ; son départ (0 à 1) ; son genre (0 grand, 1 petit, 2 grand qui
     broute) ; son x dans la planche]. « t » : la taille de la planche. Recopié tel quel de scripts/decor-vivant/village/vanimaux.py (le gabarit et les trajets sont là) */
  animaux: {'': {1: [0, 63, [[801, 1561, 36, 31, 8, 3, 9, 0.35, 1, 0], [746, 1579, 56, 43, -10, 1, 23, 0.1, 0, 38], [702, 1592, 33, 30, 7, 2, 11, 0.7, 1, 96], [720, 1621, 34, 33, 10, -2, 8, 0.05, 1, 131], [932, 1662, 70, 60, -7, 1, 31, 0.5, 0, 167], [1014, 1691, 34, 33, -8, 3, 9, 0.2, 1, 239], [855, 1672, 67, 63, 9, 2, 26, 0.0, 2, 275], [759, 1798, 47, 36, 7, -1, 10, 0.15, 1, 344], [716, 1794, 32, 41, 8, 0, 8, 0.6, 1, 393]]], 2: [65, 63, [[932, 1662, 70, 60, -7, 1, 31, 0.5, 0, 0], [1015, 1691, 34, 33, -8, 3, 9, 0.2, 1, 72], [860, 1672, 62, 63, 9, 2, 26, 0.0, 2, 108], [716, 1794, 32, 37, 8, 0, 8, 0.6, 1, 172], [759, 1799, 47, 35, 7, -1, 10, 0.15, 1, 206]]], 3: [130, 63, [[932, 1662, 70, 60, -7, 1, 31, 0.5, 0, 0], [1015, 1691, 34, 33, -8, 3, 9, 0.2, 1, 72], [860, 1672, 62, 63, 9, 2, 26, 0.0, 2, 108], [759, 1799, 47, 35, 7, -1, 10, 0.15, 1, 172], [716, 1794, 32, 41, 8, 0, 8, 0.6, 1, 221]]], 4: [195, 63, [[932, 1663, 70, 59, -7, 1, 31, 0.5, 0, 0], [1014, 1691, 35, 33, -8, 3, 9, 0.2, 1, 72], [856, 1672, 71, 63, 9, 2, 26, 0.0, 2, 109], [759, 1799, 48, 35, 7, -1, 10, 0.15, 1, 182], [716, 1794, 32, 42, 8, 0, 8, 0.6, 1, 232]]], 5: [260, 65, [[932, 1662, 70, 59, -7, 1, 31, 0.5, 0, 0], [1015, 1691, 33, 30, -8, 3, 9, 0.2, 1, 72], [856, 1671, 66, 65, 9, 2, 26, 0.0, 2, 107], [716, 1794, 32, 41, 8, 0, 8, 0.6, 1, 175], [759, 1799, 48, 37, 7, -1, 10, 0.15, 1, 209]]], t: [427, 327]},
    '-hj': {1: [0, 64, [[800, 1561, 39, 34, 8, 3, 9, 0.35, 1, 0], [701, 1593, 35, 33, 7, 2, 11, 0.7, 1, 41], [744, 1577, 59, 50, -10, 1, 23, 0.1, 0, 78], [718, 1621, 36, 35, 10, -2, 8, 0.05, 1, 139], [932, 1662, 70, 59, -7, 1, 31, 0.5, 0, 177], [1014, 1691, 36, 32, -8, 3, 9, 0.2, 1, 249], [855, 1671, 72, 64, 9, 2, 26, 0.0, 2, 287]]], 2: [66, 66, [[801, 1560, 38, 35, 8, 3, 9, 0.35, 1, 0], [744, 1577, 59, 46, -10, 1, 23, 0.1, 0, 40], [701, 1592, 34, 34, 7, 2, 11, 0.7, 1, 101], [719, 1621, 35, 35, 10, -2, 8, 0.05, 1, 137], [932, 1662, 70, 59, -7, 1, 31, 0.5, 0, 174], [1013, 1691, 36, 32, -8, 3, 9, 0.2, 1, 246], [855, 1671, 70, 66, 9, 2, 26, 0.0, 2, 284]]], 3: [134, 66, [[931, 1663, 71, 58, -7, 1, 31, 0.5, 0, 0], [1015, 1691, 33, 32, -8, 3, 9, 0.2, 1, 73], [855, 1671, 71, 66, 9, 2, 26, 0.0, 2, 108]]], 4: [202, 64, [[931, 1663, 74, 59, -7, 1, 31, 0.5, 0, 0], [1015, 1691, 33, 32, -8, 3, 9, 0.2, 1, 76], [855, 1671, 67, 64, 9, 2, 26, 0.0, 2, 111]]], 5: [268, 66, [[931, 1663, 71, 58, -7, 1, 31, 0.5, 0, 0], [1015, 1691, 33, 30, -8, 3, 9, 0.2, 1, 73], [855, 1671, 72, 66, 9, 2, 26, 0.0, 2, 108]]], t: [361, 336]},
    '-hn': {1: [0, 64, [[800, 1561, 39, 34, 8, 3, 9, 0.35, 1, 0], [701, 1593, 34, 31, 7, 2, 11, 0.7, 1, 41], [744, 1577, 59, 54, -10, 1, 23, 0.1, 0, 77], [718, 1621, 36, 35, 10, -2, 8, 0.05, 1, 138], [932, 1662, 72, 59, -7, 1, 31, 0.5, 0, 176], [1015, 1691, 35, 33, -8, 3, 9, 0.2, 1, 250], [855, 1670, 72, 64, 9, 2, 26, 0.0, 2, 287], [716, 1794, 35, 35, 8, 0, 8, 0.6, 1, 361], [757, 1799, 50, 38, 7, -1, 10, 0.15, 1, 398]]], 2: [66, 66, [[932, 1661, 72, 60, -7, 1, 31, 0.5, 0, 0], [1014, 1691, 36, 33, -8, 3, 9, 0.2, 1, 74], [855, 1670, 72, 66, 9, 2, 26, 0.0, 2, 112], [716, 1794, 35, 40, 8, 0, 8, 0.6, 1, 186], [759, 1799, 49, 37, 7, -1, 10, 0.15, 1, 223]]], 3: [134, 66, [[932, 1663, 72, 59, -7, 1, 31, 0.5, 0, 0], [1014, 1691, 36, 33, -8, 3, 9, 0.2, 1, 74], [856, 1670, 71, 66, 9, 2, 26, 0.0, 2, 112], [716, 1793, 35, 37, 8, 0, 8, 0.6, 1, 185], [759, 1799, 49, 38, 7, -1, 10, 0.15, 1, 222]]], 4: [202, 65, [[1014, 1691, 35, 30, -8, 3, 9, 0.2, 1, 0], [931, 1662, 73, 60, -7, 1, 31, 0.5, 0, 37], [855, 1671, 72, 65, 9, 2, 26, 0.0, 2, 112], [716, 1794, 34, 35, 8, 0, 8, 0.6, 1, 186], [758, 1797, 50, 39, 7, -1, 10, 0.15, 1, 222]]], 5: [269, 65, [[932, 1662, 72, 59, -7, 1, 31, 0.5, 0, 0], [1013, 1690, 37, 34, -8, 3, 9, 0.2, 1, 74], [855, 1671, 71, 65, 9, 2, 26, 0.0, 2, 113], [716, 1794, 34, 35, 8, 0, 8, 0.6, 1, 186], [759, 1799, 49, 37, 7, -1, 10, 0.15, 1, 222]]], t: [450, 336]}},
  /* points du ciel jamais cachés par un bâtiment : si rien n'y est dessiné, la puce ne sait pas faire, on rend l'image fixe */
  temoins: [[100, 60], [980, 40], [200, 150]],
  /* points où rien ne bouge jamais, à aucun niveau ni en aucune saison (le chemin pavé, une colline au loin) : si quelque chose y est dessiné, pareil */
  fixes: [[524, 1527], [338, 1880], [1032, 658]]
};
const DVC = dv2Cree('carte', '.vlscr'); DVC.garde = 180000; DVC.jeton = 0; DVC.attend = ''; DVC.travail = null; DVC.essai = '';
DVC.pause = () => !!document.querySelector('.modal, #vlst, #vlp, .vlcht');   /* une fenêtre est ouverte par-dessus la carte, ou un chantier est en cours (chantier.js) : le décor attend */
const dvcImgs = new Map();
const dvcImage = url => { if (!dvcImgs.has(url)) dvcImgs.set(url, dvImage(url)); return dvcImgs.get(url); };
const dvcCanvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const dvCarteActive = () => !!(DVC.pret && DVC.cv && DVC.cv.isConnected);
/* Les cheminées, lueurs ou drapeaux d'un bâtiment à son niveau, dans le thème affiché */
function dvcPoints(type, th, id, L) { const h = th === 'winter-day' ? DV_CARTE.hiverJour[type] : null; return (h && h[id] && h[id][L]) || (DV_CARTE[type][id] || {})[L] || []; }
/* Le bouton de la carte : couper ou remettre les animations (le même réglage que dans les lieux) */
function dvCarteBouton() {
  if (dvCalme() || DVC.mort || DVI.mort) return '';
  const on = dvVoulu();
  return `<button class="vlvifb dv2b" data-act="vl-vif" aria-pressed="${on}" aria-label="${T('Décor animé', 'Living scenery')}" title="${T('Décor animé', 'Living scenery')}">${ic('wind', 16)}</button>`;
}

/* Le sol sous un animal, pour quand il s'éloigne : dans sa case, les points de sa place prennent peu à peu la couleur de leurs voisins (une centaine de passes), ce qui
   prolonge l'herbe ou la neige d'alentour, avec les couleurs du thème affiché, sans trait ni tache. px : les couleurs de la carte sur la case (changées sur place) ;
   pl : sa place (plus de 8 = à reboucher) ; l, h : la taille de la case */
function dvcBouche(px, pl, l, h) {
  const n = l * h, m = new Uint8Array(n), f = new Float32Array(n * 3); let k = 0, c = 0, r = 0, g = 0, b = 0;
  for (let i = 0; i < n; i++) if (pl[i] > 8) { m[i] = 1; k++; } else { r += px[i * 4]; g += px[i * 4 + 1]; b += px[i * 4 + 2]; c++; }
  if (!k || !c) return;
  for (let i = 0; i < n; i++) { const j = i * 3, q = i * 4; if (m[i]) { f[j] = r / c; f[j + 1] = g / c; f[j + 2] = b / c; } else { f[j] = px[q]; f[j + 1] = px[q + 1]; f[j + 2] = px[q + 2]; } }
  /* chaque point tend vers la moyenne de ses quatre voisins ; on dépasse un peu à chaque pas (1,6 fois) : l'ensemble se pose en bien moins de passes */
  for (let p = 0; p < 110; p++) for (let y = 1; y < h - 1; y++) for (let x = 1; x < l - 1; x++) { const i = y * l + x; if (!m[i]) continue; const j = i * 3;
    for (let d = 0; d < 3; d++) f[j + d] += 1.6 * ((f[j - 3 + d] + f[j + 3 + d] + f[j - l * 3 + d] + f[j + l * 3 + d]) / 4 - f[j + d]); }
  for (let i = 0; i < n; i++) if (m[i]) { const j = i * 3, q = i * 4; px[q] = f[j]; px[q + 1] = f[j + 1]; px[q + 2] = f[j + 2]; }
}

/* Refait les trois canvas et les envoie au moteur. Les images de la page servent telles quelles : rien n'est téléchargé deux fois */
async function dvcPrepare(map, th, niv, calq) {
  const E = DVC, C0 = DV_CARTE, B = Village.BOX, W = C0.t[0], H = C0.t[1], hiver = th.startsWith('winter'), nuit = th.endsWith('night');
  const q = '.webp?v=' + DV_VER, base = 'assets/village/lieux/vif/village', fondI = map.querySelector(':scope > img.vlbg');
  const fSol = th === 'winter-day' ? '-hj' : th === 'winter-night' ? '-hn' : '', fCiel = th === 'winter-day' ? '-hiver' : '';   /* les familles de dessins (voir en tête) */
  const ids = Village.ORDER.filter(id => niv[id] >= 1 && calq[id]).sort((a, b) => Village.MAN[a].z - Village.MAN[b].z), cielIds = ids.filter(id => C0.ciel.includes(id));
  if (!fondI) return false;
  /* une image de la page : on attend qu'elle soit chargée (au plus 10 s) */
  const pret = im => new Promise(ok => { if (im.complete) { ok(im.naturalWidth ? im : null); return; } const fin = v => { clearTimeout(tm); ok(v); }, tm = setTimeout(() => fin(null), 10000); im.addEventListener('load', () => fin(im), {once: true}); im.addEventListener('error', () => fin(null), {once: true}); });
  /* les animaux de la ferme : la rangée du niveau du Refuge dans la planche de la famille (rien si le Refuge n'est pas construit) */
  const rang = (calq.refuge && (C0.animaux[fSol] || {})[niv.refuge]) || null, aniT = rang ? C0.animaux[fSol].t : null;
  const tout = await Promise.all([dvcImage(base + '-' + th + '-c' + q), dvcImage(base + '-ciel' + (C0.ruine.includes(th) ? '-ruine' + (hiver ? '-hiver' : '') : '') + q), dvcImage(base + '-m1' + fSol + q),
    ...cielIds.map(id => dvcImage(base + '-silh-' + id + fCiel + q)), ...ids.map(id => dvcImage(base + '-m1-' + id + fSol + q)), pret(fondI), ...ids.map(id => pret(calq[id]))]);
  if (tout.some(x => !x)) return false;
  const aniI = rang ? await dvcImage(base + '-ani' + fSol + q) : null;   /* si elle n'arrive pas, les animaux restent ceux de l'image, immobiles */
  const bande = tout[0], cielF = tout[1], m1F = tout[2], ciels = tout.slice(3, 3 + cielIds.length), m1s = tout.slice(3 + cielIds.length, 3 + cielIds.length + ids.length);
  if (!dv2Moteur(E, ['VENT', 'DRAPEAUX', 'EAU', 'FLUX', 'CIEL', 'FENETRES', 'LUEURS', 'FUMEE', 'ANIMAUX'])) return false;
  if (bande.width > E.gl.getParameter(E.gl.MAX_TEXTURE_SIZE)) return false;
  const cz = {fond: dvcCanvas(W, H), m1: dvcCanvas(W / 2, H / 2), ciel: dvcCanvas(W, C0.hs), tmp: dvcCanvas(1, 1), ani: null};
  /* 1. l'image entière, comme la page l'empile */
  const f = cz.fond.getContext('2d'); f.clearRect(0, 0, W, H); f.drawImage(fondI, 0, 0, W, H);
  ids.forEach(id => { const b = B[id]; f.drawImage(calq[id], b[0], b[1], b[2], b[3]); });
  /* un morceau d'une planche de caches (une case par niveau), découpé par la transparence du calque, puis posé à sa place. Aucune planche ne dépasse 2048 pixels
     de côté : au-delà, le moteur de Safari la dessine en noir */
  const colle = (ctx, planche, sx, sy, sw, sh, im, ih, dx, dy, dw, dh) => {
    const t = cz.tmp; t.width = dw; t.height = dh; const x = t.getContext('2d');
    x.drawImage(planche, sx, sy, sw, sh, 0, 0, dw, dh); x.globalCompositeOperation = 'destination-in'; x.drawImage(im, 0, 0, im.naturalWidth, ih, 0, 0, dw, dh);
    ctx.drawImage(t, dx, dy);
  };
  /* 2. le sol : vent, eau calme, eau qui tombe (à demi-taille) */
  const m = cz.m1.getContext('2d'); m.clearRect(0, 0, W / 2, H / 2); m.drawImage(m1F, 0, 0, W / 2, H / 2);
  ids.forEach((id, i) => { const b = B[id], w2 = b[2] / 2, h2 = b[3] / 2; colle(m, m1s[i], (niv[id] - 1) * w2, 0, w2, h2, calq[id], calq[id].naturalHeight, b[0] / 2, b[1] / 2, w2, h2); });
  /* 3. le ciel : les crêtes du fond (et sa ruine), puis la silhouette de chaque calque à son niveau (planche de deux rangées : niveaux 1 à 3, puis 4 et 5) */
  const c = cz.ciel.getContext('2d'); c.clearRect(0, 0, W, C0.hs); c.drawImage(cielF, 0, 0, W, C0.hs);
  cielIds.forEach((id, i) => { const b = B[id], hh = Math.min(b[3], C0.hs - b[1]); colle(c, ciels[i], (niv[id] - 1) % 3 * b[2], Math.floor((niv[id] - 1) / 3) * hh, b[2], hh, calq[id], calq[id].naturalHeight * hh / b[3], b[0], b[1], b[2], hh); });
  /* 4. les animaux : en haut, la rangée de leurs formes ; en dessous, le sol rebouché à la place de chacun, pris sur l'image entière qui vient d'être refaite */
  let animaux = [], solAnimaux = 0;
  if (aniI && aniI.naturalWidth === aniT[0]) {
    const [y0, hr, liste] = rang, la = aniT[0]; cz.ani = dvcCanvas(la, hr * 2);
    const x = cz.ani.getContext('2d'); x.drawImage(aniI, 0, y0, la, hr, 0, 0, la, hr);
    const formes = x.getImageData(0, 0, la, hr).data;
    for (const a of liste) { const [ax, ay, al, ah] = a, px = f.getImageData(ax, ay, al, ah), pl = new Uint8Array(al * ah);
      for (let yy = 0; yy < ah; yy++) for (let xx = 0; xx < al; xx++) pl[yy * al + xx] = formes[(yy * la + a[9] + xx) * 4 + 2];   /* le bleu : sa place au sol, prise large */
      dvcBouche(px.data, pl, al, ah); x.putImageData(px, a[9], hr); }
    dv2Texture(E, 5, cz.ani); animaux = liste; solAnimaux = hr;
  }
  dv2Texture(E, 0, cz.fond); dv2Texture(E, 1, cz.m1); dv2Texture(E, 2, cz.ciel); dv2Texture(E, 3, bande);
  Object.values(cz).forEach(x => { if (x) x.width = x.height = 0; });   /* les canvas de travail rendent leur mémoire tout de suite (un téléphone en a peu) */
  const fum = [], lu = [], dr = [];
  Village.ORDER.forEach(id => { const L = niv[id] || 0; dvcPoints('fumee', th, id, L).forEach(e => fum.push([e[0], e[1], e[2], e[3] * (hiver ? 1.25 : 1)])); dvcPoints('lueurs', th, id, L).forEach(l => lu.push(l)); dvcPoints('drapeaux', th, id, L).forEach(x => dr.push(x)); });
  dv2Regle(E, {t: C0.t, nuit, ciel: {h: C0.hs, l: bande.width, v: C0.v, nuit}, eau: {s: .8, v: C0.courant}, flux: {dir: [0, 1], v: 3, fin: .32}, lueurs: lu, fumee: fum, drapeaux: dr,
    animaux, solAnimaux, planche: animaux.length ? [aniT[0], solAnimaux * 2] : null,
    forces: {eau: hiver ? .7 : 1, vent: hiver ? 0 : C0.vent, flux: hiver ? .7 : 1}, temoins: C0.temoins, fixes: C0.fixes});   /* l'hiver : pas de vent (arbres nus ou chargés de neige), une eau plus lente */
  return true;
}

/* Appelé par village.js après chaque rendu de la carte et quand un bâtiment vient de changer de niveau. Quand il doit refaire ses images, il rend une promesse :
   le chantier d'un bâtiment l'attend, pour que le décor connaisse la nouvelle silhouette avant que le bâtiment n'apparaisse */
function decorCarte() {
  const map = document.querySelector('#app .vlmap'), E = DVC;
  if (!map || typeof Village !== 'object') return;
  if (E.mort || DVI.mort || dvCalme() || !dvVoulu()) { if (E.cv) dv2Arret(E, true); return; }
  const th = map.dataset.theme, niv = {}, calq = {};
  /* seulement les calques de la carte elle-même : pendant un changement de thème (20 h, 6 h, boutons du mode test), l'ancienne carte s'efface en fondu dans un bloc posé
     par-dessus (.vlfade), et ses calques ne doivent pas servir à refaire le décor de la nouvelle. Vu le 26 déc. 2026 sur le téléphone du propriétaire : des morceaux de la
     grange d'automne flottaient sur la rivière d'hiver. Pendant un chantier, le nouveau calque vient après l'ancien */
  map.querySelectorAll(':scope > img.vlly').forEach(im => { niv[im.dataset.ly] = +im.dataset.lv || 0; calq[im.dataset.ly] = im; });
  const cle = th + '|' + Village.ORDER.map(id => niv[id] || 0).join(''), avant = () => { const m2 = document.querySelector('#app .vlmap'); return m2 ? m2.querySelector(':scope > .vlfx, :scope > .vlhit, :scope > .vlpin') : null; };
  if (E.cle === cle && E.pret && E.cv) { dv2Pose(E, map, avant()); return; }
  if (E.attend === cle) return E.travail;
  const autreTheme = !E.cle || E.cle.split('|')[0] !== th;
  /* même thème : l'ancien décor reste à l'écran jusqu'à ce que le nouveau soit prêt (le ciel ne saute pas) ; autre thème : on repart de l'image peinte */
  if (!autreTheme && E.pret && E.cv) dv2Pose(E, map, avant());
  E.attend = cle; const jeton = ++E.jeton;
  return E.travail = dvcPrepare(map, th, niv, calq).then(ok => {
    if (E.jeton !== jeton) return;
    E.attend = '';
    /* une image n'est pas arrivée (réseau lent) : la carte reste fixe, et l'on réessaie une fois un peu plus tard si elle est toujours à l'écran */
    if (!ok) { if (!E.mort && !DVI.mort && E.essai !== cle) { E.essai = cle; setTimeout(() => { if (document.querySelector('#app .vlmap')) decorCarte(); }, 4000); } return; }
    if (autreTheme) { E.dernDessin = 0; E.dejaVu = false; }
    E.cle = cle; E.pret = true; E.essai = ''; E.n = 0; E.moy = 40;   /* refaire les caches bloque la page un instant : on ne le compte pas comme un téléphone qui peine */
    const m2 = document.querySelector('#app .vlmap');
    if (m2 && m2.dataset.theme === th) dv2Pose(E, m2, avant());
  }).catch(() => { if (E.jeton === jeton) E.attend = ''; });
}
