/* Décor vivant de l'intérieur des bâtiments (26 déc. 2026, demande du propriétaire : « et à l'intérieur des maisons » ; ses choix : flammes et leur lumière, fumée et
   vapeur, eau, cristaux et lueurs, lanternes et herbes). Même moteur que la carte du Village (decor-scene.js) : un canvas transparent posé sur l'image de la pièce, qui
   ne rend que ce qui change. Ici rien n'est fabriqué d'avance : tout se décrit par des mesures, en pixels de l'image de la pièce (1920 x 1080).
   Une pièce = une image (la Maison en a trois, selon l'escalier et la trappe). Les poussières, braises, fumées et vapeurs qui volent restent celles d'ambStart
   (interiors.js), et les halos .inglow gardent leur rôle (ils disent quelque chose du jeu). */
const DV_PIECES = {
  /* flammes : [x du milieu, y de la base, demi-largeur, hauteur]. Hauteur négative : un feu enfermé (lanterne, lampe, braises autour d'un creuset, réchaud sous une
     fiole) : seule sa lumière vacille, rien ne se déforme autour. Les premières de la liste éclairent aussi ce qui les entoure (six lueurs au plus par pièce).
     pendules : [x, y de l'attache, longueur, demi-largeur]. lueurs : [x, y, rayon, couleur, force]. fixes : deux points où rien ne bouge. */
  forge: {
    flammes: [[935, 590, 75, -130], [632, 400, 20, 74], [1531, 422, 15, 49], [330, 228, 18, -58], [543, 663, 24, -57]],
    pendules: [[1282, 90, 190, 55]], lueurs: [], fixes: [[960, 1000], [1700, 950]]
  },
  alchemy: {
    flammes: [[980, 655, 35, -58], [784, 534, 19, 75], [1584, 520, 16, 61], [288, 291, 13, -52], [728, 685, 16, 43]],
    pendules: [[435, 232, 150, 30], [500, 262, 120, 26], [562, 278, 115, 24], [607, 300, 105, 20], [655, 300, 112, 22], [1692, 342, 200, 45]],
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
  house_trap: {
    flammes: [[688, 646, 43, 116], [900, 399, 23, 67], [1498, 386, 21, 71], [72, 383, 18, -79], [759, 640, 16, 45], [790, 632, 12, 36]],
    pendules: [], lueurs: [], fixes: [[300, 1000], [1500, 980]]
  }
};
const DVP = dv2Cree('piece', '.inscene'); DVP.garde = 30000; DVP.jeton = 0; DVP.attend = '';
/* La pièce affichée : le nom de son image */
const dvpNom = img => { const m = /interiors\/([a-z_]+)\.webp/.exec(img ? img.getAttribute('src') || '' : ''); return m && DV_PIECES[m[1]] ? m[1] : ''; };
/* Les réglages du moteur pour une pièce : jusqu'à six lueurs (celles de la pièce, puis la lumière des plus grandes flammes) */
function dvpRegles(C, w, h) {
  const lu = (C.lueurs || []).map((l, i) => [l[0], l[1], l[2], 1, l[3], l[4], i * 1.9]);
  C.flammes.slice(0, Math.max(0, 6 - lu.length)).forEach((f, i) => { const ht = Math.abs(f[3]); lu.push([f[0], f[1] - ht * .5, Math.min(60, Math.max(f[2], ht * .5) * 1.1), 2, [1, .62, .26], f[3] < 0 ? 1 : .75, i * 2.3]); });
  return {t: [w, h], nuit: true, flammes: C.flammes, pendules: C.pendules, lueurs: lu, temoins: C.flammes.filter(f => f[3] > 0).slice(0, 3).map(f => [f[0], f[1] - f[3] * .45]), fixes: C.fixes};   /* témoins : le cœur des flammes nues, toujours redessiné */
}
async function dvpPrepare(img, C) {
  const E = DVP;
  const ok = await new Promise(fin => { if (img.complete) { fin(!!img.naturalWidth); return; } const f = v => { clearTimeout(tm); fin(v); }, tm = setTimeout(() => f(false), 10000); img.addEventListener('load', () => f(true), {once: true}); img.addEventListener('error', () => f(false), {once: true}); });
  if (!ok || !dv2Moteur(E, ['PENDULES', 'FLAMMES', 'LUEURS'])) return false;
  if (Math.max(img.naturalWidth, img.naturalHeight) > E.gl.getParameter(E.gl.MAX_TEXTURE_SIZE)) return false;
  dv2Texture(E, 0, img); dv2Regle(E, dvpRegles(C, img.naturalWidth, img.naturalHeight));
  return true;
}
/* Appelé par Interiors.view après chaque rendu d'une pièce (les lieux autour du Village ont leur propre moteur : decorVif) */
function decorPiece() {
  const pan = document.querySelector('#app .inpan'), img = pan && pan.querySelector(':scope > img'), E = DVP, nom = dvpNom(img);
  if (!pan || !nom || E.mort || DVI.mort || dvCalme() || !dvVoulu()) { if (E.cv && E.cv.parentNode) dv2Arret(E, !dvVoulu()); return; }
  if (E.cle === nom && E.pret && E.cv) { dv2Pose(E, pan, img.nextSibling); return; }
  if (E.attend === nom) return;
  if (E.cv && E.cv.parentNode) dv2Arret(E, false);   /* l'ancienne pièce ne doit pas rester sur la nouvelle image */
  E.attend = nom; const jeton = ++E.jeton;
  dvpPrepare(img, DV_PIECES[nom]).then(ok => {
    if (E.jeton !== jeton) return;
    E.attend = '';
    if (!ok) return;
    E.cle = nom; E.pret = true; E.dernDessin = 0; E.n = 0; E.moy = 40; E.vu = false;
    const p2 = document.querySelector('#app .inpan'), i2 = p2 && p2.querySelector(':scope > img');
    if (i2 && dvpNom(i2) === nom) dv2Pose(E, p2, i2.nextSibling);
  }).catch(() => { if (E.jeton === jeton) E.attend = ''; });
}
