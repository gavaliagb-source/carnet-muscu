/* Décor vivant de l'intérieur des bâtiments (26 déc. 2026, demande du propriétaire : « et à l'intérieur des maisons » ; ses choix : flammes et leur lumière, fumée et
   vapeur, eau, cristaux et lueurs, lanternes et herbes). Même moteur que la carte du Village (decor-scene.js) : un canvas transparent posé sur l'image de la pièce, qui
   ne rend que ce qui change. Tout se décrit par des mesures, en pixels de l'image de la pièce (1920 x 1080) ; seul ce qui pend a une petite planche par pièce
   (assets/village/interiors/vif/<pièce>-p.webp, faite par scripts/decor-vivant/pieces/pendules.py) : l'objet découpé se balance seul, devant le mur repeint.
   Une pièce = une image (la Maison en a trois, selon l'escalier et la trappe). Les poussières, braises, fumées et vapeurs qui volent restent celles d'ambStart
   (interiors.js), et les halos .inglow gardent leur rôle (ils disent quelque chose du jeu). */
const DV_PIECES = {
  /* flammes (12 au plus) : [x du milieu, y de la base, demi-largeur, hauteur]. Hauteur négative : un feu enfermé (lanterne, lampe, braises autour d'un creuset, réchaud
     sous une fiole) : seule sa lumière vacille, rien ne se déforme autour. Les premières de la liste éclairent aussi ce qui les entoure (six lueurs au plus par pièce).
     pendules (6 au plus), recopiés tels quels de pendules.py : [x, y de l'attache, longueur, 1 pour une étoffe, la case de l'objet dans l'image (x, y, largeur, hauteur),
     sa place dans la planche (x, y), un point de l'objet (x, y), ampleur si elle n'est pas 1] ; planche : la taille de la planche de la pièce. lueurs : [x, y, rayon,
     couleur, force]. bassins (2 au plus) : [x, y du milieu, demi-largeur, demi-hauteur] de l'eau. fumee (6 au plus) : [x, y du départ, largeur, force] d'un panache qui
     monte (feu de camp, braseros). fixes : deux points où rien ne bouge. */
  forge: {
    flammes: [[935, 590, 75, -130], [632, 400, 20, 74], [1531, 422, 15, 49], [330, 228, 18, -58], [543, 663, 24, -57]],
    pendules: [[1271, 104, 138, 0, 1251, 106, 39, 139, 0, 0, 1270, 223], [1343, 134, 146, 0, 1321, 130, 47, 153, 82, 0, 1344, 261]], planche: [178, 153], lueurs: [], fixes: [[960, 1000], [1700, 950]]
  },
  alchemy: {
    flammes: [[980, 655, 35, -58], [784, 534, 19, 75], [1584, 520, 16, 61], [288, 291, 13, -52], [728, 685, 16, 43]],
    pendules: [[441, 246, 140, 0, 393, 222, 89, 167, 0, 0, 438, 321], [503, 259, 126, 0, 466, 242, 75, 146, 182, 0, 503, 339], [565, 274, 122, 0, 528, 258, 68, 141, 336, 0, 562, 347], [611, 285, 123, 0, 571, 279, 78, 132, 476, 0, 607, 369], [659, 292, 121, 0, 620, 286, 72, 130, 636, 0, 657, 362]], planche: [782, 167],
    lueurs: [[998, 540, 70, [1, .85, .3], .10], [1095, 682, 40, [.5, 1, .4], .12], [1148, 693, 40, [.75, .45, 1], .12]], fixes: [[400, 1000], [1300, 900]]
  },
  house: {
    flammes: [[688, 649, 43, 118], [902, 393, 23, 59], [1497, 393, 20, 81], [88, 384, 30, -80], [761, 639, 15, 38], [790, 632, 12, 36]],
    pendules: [], lueurs: [], fixes: [[300, 1000], [1500, 980]]
  },
  house_stairs: {
    flammes: [[688, 651, 42, 122], [899, 406, 23, 75], [1498, 386, 20, 69], [1244, 627, 23, 69], [71, 383, 18, -77], [760, 640, 16, 44], [790, 632, 12, 36]],
    pendules: [], lueurs: [[1025, 645, 35, [.75, .45, 1], .10]], fixes: [[300, 1000], [1500, 980]]
  },
  sanctuary: {
    flammes: [[1628, 510, 26, 68], [798, 508, 20, 49], [1782, 389, 20, 86], [632, 453, 23, 57], [432, 876, 17, 76], [879, 959, 20, 74], [538, 806, 15, 61], [1087, 821, 15, 62], [725, 773, 10, 58], [554, 877, 21, 49], [976, 540, 9, 45], [1374, 558, 11, 39]],
    pendules: [[748, 44, 148, 1, 711, 41, 71, 154, 0, 0, 743, 116]], planche: [144, 154], lueurs: [[1185, 480, 60, [.75, .9, 1], .12]], bassins: [[1578, 730, 160, 32]], fumee: [[1628, 445, 11, .4], [798, 462, 10, .4]], fixes: [[300, 1000], [1250, 1000]]
  },
  runes: {
    flammes: [[1342, 540, 62, -73], [796, 423, 22, 67], [1802, 394, 24, 86], [1193, 675, 15, 62], [1158, 690, 10, 40], [1218, 692, 10, 40], [560, 399, 12, -61]],
    pendules: [], lueurs: [[1330, 530, 50, [.6, .75, 1], .10], [555, 578, 40, [.5, 1, .9], .08], [645, 570, 40, [.75, .5, 1], .08]], fixes: [[300, 1000], [900, 1000]]
  },
  monument: {
    flammes: [[1555, 920, 50, 146], [758, 695, 27, 67], [1126, 742, 33, 74], [1228, 659, 20, 43], [912, 640, 19, 28], [1064, 555, 16, 27], [1343, 558, 18, 31], [268, 533, 20, 57], [780, 526, 19, 64], [1144, 472, 8, 23], [1326, 469, 8, 25], [1449, 524, 10, 31]],
    pendules: [[330, 463, 116, 1, 299, 456, 62, 126, 0, 0, 330, 521], [408, 434, 162, 1, 359, 430, 98, 169, 128, 0, 408, 522], [476, 467, 98, 1, 450, 461, 52, 107, 328, 0, 476, 512]], planche: [434, 169], lueurs: [], fumee: [[1555, 800, 26, .55]], fixes: [[1000, 1040], [1800, 1000]]
  },
  refuge: {
    flammes: [[480, 500, 40, -90], [1482, 442, 22, -38], [1773, 431, 18, -35], [1518, 570, 11, 46], [1694, 577, 11, 59]],
    pendules: [[1475, 312, 143, 0, 1443, 309, 65, 149, 0, 0, 1475, 414], [1768, 250, 200, 0, 1732, 247, 74, 206, 134, 0, 1769, 405], [578, 340, 106, 0, 541, 324, 74, 125, 286, 0, 579, 394], [638, 340, 177, 0, 594, 348, 90, 172, 438, 0, 640, 452], [1702, 158, 122, 0, 1684, 157, 38, 126, 622, 0, 1702, 267]], planche: [700, 206], lueurs: [[1615, 480, 70, [.7, .9, 1], .08]], fixes: [[900, 1000], [300, 950]]
  },
  attic: {
    flammes: [[467, 1018, 63, -83], [1586, 854, 6, 18], [1642, 822, 6, 18]],
    pendules: [[1486, 305, 159, 0, 1434, 304, 90, 163, 0, 0, 1479, 397], [1543, 345, 147, 0, 1501, 344, 81, 151, 184, 0, 1541, 439]], planche: [348, 163], lueurs: [], fixes: [[900, 700], [1100, 1000]]
  },
  cellar: {
    flammes: [[806, 437, 18, 58], [1474, 415, 22, 86], [696, 335, 13, -55], [1314, 272, 16, -65]],
    pendules: [[685, 166, 185, 0, 642, 170, 90, 184, 0, 0, 686, 298], [1320, 122, 170, 0, 1273, 125, 103, 170, 184, 0, 1323, 255], [1755, 0, 249, 0, 1728, 0, 59, 252, 394, 0, 1758, 185, 0.7]], planche: [514, 252], lueurs: [], fixes: [[900, 950], [300, 1000]]
  },
  barnabe: {
    flammes: [[580, 477, 12, -57], [981, 502, 19, -50], [1593, 717, 17, -70]],
    pendules: [[262, 462, 109, 0, 219, 459, 72, 115, 0, 0, 254, 534, 0.6], [338, 440, 105, 0, 302, 447, 68, 101, 148, 0, 335, 509, 0.6], [378, 420, 90, 0, 338, 424, 80, 89, 288, 0, 377, 471], [866, 455, 94, 0, 838, 456, 57, 96, 452, 0, 866, 499], [1580, 362, 137, 0, 1542, 365, 80, 137, 570, 0, 1581, 436, 0.6]], planche: [732, 137], lueurs: [[1478, 620, 60, [1, .9, .5], .14]], fixes: [[1000, 950], [700, 1000]]
  },
  house_trap: {
    flammes: [[688, 646, 43, 116], [900, 399, 23, 67], [1498, 386, 21, 71], [72, 383, 18, -79], [759, 640, 16, 45], [790, 632, 12, 36]],
    pendules: [], lueurs: [], fixes: [[300, 1000], [1500, 980]]
  }
};
const DVP = dv2Cree('piece', '.inscene'); DVP.garde = 30000; DVP.jeton = 0; DVP.attend = '';
DVP.tard = 0; DVP.pause = () => !!document.querySelector('.modal, #vlst, #vlp');   /* la fiche d'un poste ou une fenêtre est ouverte par-dessus la pièce : le décor attend */
/* La pièce affichée : le nom de son image */
const dvpNom = img => { const m = /interiors\/([a-z_]+)\.webp/.exec(img ? img.getAttribute('src') || '' : ''); return m && DV_PIECES[m[1]] ? m[1] : ''; };
/* Les réglages du moteur pour une pièce : jusqu'à six lueurs (celles de la pièce, puis la lumière des plus grandes flammes) */
function dvpRegles(C, w, h, pend = C.pendules || []) {
  const lu = (C.lueurs || []).map((l, i) => [l[0], l[1], l[2], 1, l[3], l[4], i * 1.9]);
  /* la lumière d'une flamme sur ce qui l'entoure (type 3) : large et douce, sans tache vive posée sur la flamme (26 déc. 2026, le propriétaire : « des points de lumière ») */
  C.flammes.slice(0, Math.max(0, 6 - lu.length)).forEach((f, i) => { const ht = Math.abs(f[3]); lu.push([f[0], f[1] - ht * .5, Math.min(60, Math.max(f[2], ht * .5) * 1.1), 3, [1, .62, .26], f[3] < 0 ? 1 : .75, i * 2.3]); });
  /* témoins : le cœur des flammes nues et un point de ce qui pend, toujours redessinés */
  const tem = C.flammes.filter(f => f[3] > 0).slice(0, 3).map(f => [f[0], f[1] - f[3] * .45]).concat(pend.slice(0, 2).map(q => [q[10], q[11]]));
  return {t: [w, h], nuit: true, flammes: C.flammes, pendules: pend, planche: C.planche, bassins: C.bassins, fumee: C.fumee, lueurs: lu, eau: {s: 1.3}, forces: {eau: 1}, temoins: tem, fixes: C.fixes};
}
async function dvpPrepare(img, C, nom) {
  const E = DVP;
  /* la planche de ce qui pend (une petite image) ; si elle n'arrive pas, ces objets restent fixes et le reste de la pièce s'anime quand même */
  const planche = (C.pendules || []).length ? await dvImage('assets/village/interiors/vif/' + nom + '-p.webp?v=' + DV_VER) : null;
  const ok = await new Promise(fin => { if (img.complete) { fin(!!img.naturalWidth); return; } const f = v => { clearTimeout(tm); fin(v); }, tm = setTimeout(() => f(false), 10000); img.addEventListener('load', () => f(true), {once: true}); img.addEventListener('error', () => f(false), {once: true}); });
  if (!ok || !dv2Moteur(E, ['PENDULES', 'FLAMMES', 'EAU', 'BASSINS', 'LUEURS', 'FUMEE'])) return false;
  if (Math.max(img.naturalWidth, img.naturalHeight) > E.gl.getParameter(E.gl.MAX_TEXTURE_SIZE)) return false;
  dv2Texture(E, 0, img); if (planche) dv2Texture(E, 5, planche);
  dv2Regle(E, dvpRegles(C, img.naturalWidth, img.naturalHeight, planche ? C.pendules : []));
  return true;
}
/* Appelé par Interiors.view après chaque rendu d'une pièce (les lieux autour du Village ont leur propre moteur : decorVif) */
function decorPiece() {
  const pan = document.querySelector('#app .inpan'), img = pan && pan.querySelector(':scope > img'), E = DVP, nom = dvpNom(img);
  if (!pan || !nom || E.mort || DVI.mort || dvCalme() || !dvVoulu()) { if (E.cv && E.cv.parentNode) dv2Arret(E, !dvVoulu()); return; }
  if (E.cle === nom && E.pret && E.cv) { dv2Pose(E, pan, img.nextSibling); return; }
  if (E.attend === nom) return;
  if (E.cv && E.cv.parentNode) dv2Arret(E, false);   /* l'ancienne pièce ne doit pas rester sur la nouvelle image */
  /* Préparer la pièce (son image, le programme de dessin) occupe l'appareil un instant : on attend un tiers de seconde après l'arrivée, et jamais pendant qu'une fiche
     est ouverte (le joueur vient souvent de toucher un poste : c'est elle qui doit répondre vite). Vu le 26 déc. 2026 : sur une machine lente, ce travail retardait la
     phrase du familier au Refuge */
  clearTimeout(E.tard);
  E.tard = setTimeout(() => {
    const p1 = document.querySelector('#app .inpan'), i1 = p1 && p1.querySelector(':scope > img');
    if (!i1 || dvpNom(i1) !== nom || E.attend === nom || (E.cle === nom && E.pret)) return;
    if (E.pause()) { E.tard = setTimeout(decorPiece, 1200); return; }
    E.attend = nom; const jeton = ++E.jeton;
    dvpPrepare(i1, DV_PIECES[nom], nom).then(ok => {
      if (E.jeton !== jeton) return;
      E.attend = '';
      if (!ok) return;
      E.cle = nom; E.pret = true; E.dernDessin = 0; E.n = 0; E.moy = 40; E.vu = false;
      const p2 = document.querySelector('#app .inpan'), i2 = p2 && p2.querySelector(':scope > img');
      if (i2 && dvpNom(i2) === nom) dv2Pose(E, p2, i2.nextSibling);
    }).catch(() => { if (E.jeton === jeton) E.attend = ''; });
  }, 350);
}
