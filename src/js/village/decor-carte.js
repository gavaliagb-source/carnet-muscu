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
  /* points du ciel jamais cachés par un bâtiment : si rien n'y est dessiné, la puce ne sait pas faire, on rend l'image fixe */
  temoins: [[100, 60], [980, 40], [200, 150]],
  /* points où rien ne bouge jamais, à aucun niveau ni en aucune saison (le chemin pavé, une colline au loin) : si quelque chose y est dessiné, pareil */
  fixes: [[524, 1527], [338, 1880], [1032, 658]]
};
const DVC = dv2Cree('carte', '.vlscr'); DVC.garde = 180000; DVC.jeton = 0; DVC.attend = ''; DVC.travail = null; DVC.essai = '';
DVC.pause = () => !!document.querySelector('.modal, #vlst, #vlp');   /* une fenêtre est ouverte par-dessus la carte : le décor attend */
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

/* Refait les trois canvas et les envoie au moteur. Les images de la page servent telles quelles : rien n'est téléchargé deux fois */
async function dvcPrepare(map, th, niv, calq) {
  const E = DVC, C0 = DV_CARTE, B = Village.BOX, W = C0.t[0], H = C0.t[1], hiver = th.startsWith('winter'), nuit = th.endsWith('night');
  const q = '.webp?v=' + DV_VER, base = 'assets/village/lieux/vif/village', fondI = map.querySelector(':scope > img.vlbg');
  const fSol = th === 'winter-day' ? '-hj' : th === 'winter-night' ? '-hn' : '', fCiel = th === 'winter-day' ? '-hiver' : '';   /* les familles de dessins (voir en tête) */
  const ids = Village.ORDER.filter(id => niv[id] >= 1 && calq[id]).sort((a, b) => Village.MAN[a].z - Village.MAN[b].z), cielIds = ids.filter(id => C0.ciel.includes(id));
  if (!fondI) return false;
  /* une image de la page : on attend qu'elle soit chargée (au plus 10 s) */
  const pret = im => new Promise(ok => { if (im.complete) { ok(im.naturalWidth ? im : null); return; } const fin = v => { clearTimeout(tm); ok(v); }, tm = setTimeout(() => fin(null), 10000); im.addEventListener('load', () => fin(im), {once: true}); im.addEventListener('error', () => fin(null), {once: true}); });
  const tout = await Promise.all([dvcImage(base + '-' + th + '-c' + q), dvcImage(base + '-ciel' + (C0.ruine.includes(th) ? '-ruine' + (hiver ? '-hiver' : '') : '') + q), dvcImage(base + '-m1' + fSol + q),
    ...cielIds.map(id => dvcImage(base + '-silh-' + id + fCiel + q)), ...ids.map(id => dvcImage(base + '-m1-' + id + fSol + q)), pret(fondI), ...ids.map(id => pret(calq[id]))]);
  if (tout.some(x => !x)) return false;
  const bande = tout[0], cielF = tout[1], m1F = tout[2], ciels = tout.slice(3, 3 + cielIds.length), m1s = tout.slice(3 + cielIds.length, 3 + cielIds.length + ids.length);
  if (!dv2Moteur(E, ['VENT', 'DRAPEAUX', 'EAU', 'FLUX', 'CIEL', 'FENETRES', 'LUEURS', 'FUMEE'])) return false;
  if (bande.width > E.gl.getParameter(E.gl.MAX_TEXTURE_SIZE)) return false;
  const cz = {fond: dvcCanvas(W, H), m1: dvcCanvas(W / 2, H / 2), ciel: dvcCanvas(W, C0.hs), tmp: dvcCanvas(1, 1)};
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
  dv2Texture(E, 0, cz.fond); dv2Texture(E, 1, cz.m1); dv2Texture(E, 2, cz.ciel); dv2Texture(E, 3, bande);
  Object.values(cz).forEach(x => { x.width = x.height = 0; });   /* les canvas de travail rendent leur mémoire tout de suite (un téléphone en a peu) */
  const fum = [], lu = [], dr = [];
  Village.ORDER.forEach(id => { const L = niv[id] || 0; dvcPoints('fumee', th, id, L).forEach(e => fum.push([e[0], e[1], e[2], e[3] * (hiver ? 1.25 : 1)])); dvcPoints('lueurs', th, id, L).forEach(l => lu.push(l)); dvcPoints('drapeaux', th, id, L).forEach(x => dr.push(x)); });
  dv2Regle(E, {t: C0.t, nuit, ciel: {h: C0.hs, l: bande.width, v: C0.v, nuit}, eau: {s: .8, v: C0.courant}, flux: {dir: [0, 1], v: 3, fin: .32}, lueurs: lu, fumee: fum, drapeaux: dr,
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
