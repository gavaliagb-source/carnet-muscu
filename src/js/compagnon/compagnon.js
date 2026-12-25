/* ---------- Compagnon : un œuf, puis la créature que TU choisis. Il grandit avec votre lien (cœurs), et chaque « Meilleur ami » donne un nouvel œuf ---------- */
/* f : fichier image · s : espèce · n : noms des 3 stades · c : couleur · k : classe suggérée · ok : images prêtes · pup : réglages de l'animation par l'appli (un par stade) · an : animations vidéo (1 = toutes, ou [bébé, jeune, adulte]) · old : ancienne image (temporaire) */
var COMP = {
  panda: {f: 'panda', p: 'tisonnier', s: ['Tisonnier', 'Stoker'], n: [['Petit Tisonnier', 'Little stoker'], ['Tisonnier', 'Stoker'], ['Grand Tisonnier', 'Great stoker']], c: '#f97316', k: 'm', ok: 1,
    pup: [{eyes: [[0.531, 0.374, 0.044, 0.04], [0.367, 0.372, 0.033, 0.037]], head: [[0.449, 0.373], [0.449, 0.624], 0.279], tail: [[0.5, 0.9], [0.5, 0.95], 0.01], ts: 0}, {eyes: [[0.535, 0.374, 0.04, 0.04], [0.367, 0.372, 0.033, 0.037]], head: [[0.451, 0.373], [0.451, 0.63], 0.286], tail: [[0.5, 0.9], [0.5, 0.95], 0.01], ts: 0}, {eyes: [[0.503, 0.27, 0.018, 0.014], [0.426, 0.275, 0.014, 0.014]], head: [[0.465, 0.273], [0.465, 0.417], 0.16], tail: [[0.5, 0.9], [0.5, 0.95], 0.01], ts: 0}]},
  rhino: {f: 'rhino', p: 'rouillard', s: ['Rouillard', 'Rustling'], n: [['Petit Rouillard', 'Little rustling'], ['Rouillard', 'Rustling'], ['Rouillard cuirassé', 'Armored rustling']], c: '#fb923c', k: 'g', ok: 1,
    pup: [{eyes: [[0.431, 0.575, 0.021, 0.027], [0.314, 0.569, 0.021, 0.027]], head: [[0.372, 0.572], [0.372, 0.742], 0.199], tail: [[0.5, 0.9], [0.5, 0.95], 0.01], ts: 0}, {eyes: [[0.488, 0.485, 0.02, 0.024], [0.342, 0.482, 0.018, 0.024]], head: [[0.415, 0.483], [0.415, 0.706], 0.248], tail: [[0.5, 0.9], [0.5, 0.95], 0.01], ts: 0}, {eyes: [[0.552, 0.51, 0.015, 0.022], [0.678, 0.508, 0.016, 0.022]], head: [[0.615, 0.509], [0.615, 0.702], 0.214], tail: [[0.5, 0.9], [0.5, 0.95], 0.01], ts: 0}]},
  renard: {f: 'renard', p: 'follet', s: ['Follet', 'Wisp'], n: [['Petit follet', 'Little wisp'], ['Follet', 'Wisp'], ['Follet ancien', 'Elder wisp']], c: '#2dd4bf', k: 'r', ok: 1,
    pup: [{eyes: [[0.522, 0.61, 0.043, 0.051], [0.338, 0.598, 0.033, 0.045]], head: [[0.43, 0.604], [0.43, 0.737], 0.3], tail: [[0.5, 0.9], [0.5, 0.95], 0.01], ts: 0}, {eyes: [[0.521, 0.61, 0.044, 0.051], [0.338, 0.596, 0.033, 0.044]], head: [[0.429, 0.603], [0.429, 0.766], 0.3], tail: [[0.5, 0.9], [0.5, 0.95], 0.01], ts: 0}, {eyes: [[0.521, 0.61, 0.044, 0.051], [0.338, 0.596, 0.033, 0.044]], head: [[0.429, 0.603], [0.429, 0.846], 0.3], tail: [[0.5, 0.9], [0.5, 0.95], 0.01], ts: 0}]},
  axolotl: {f: 'axolotl', p: 'mousselin', s: ['Mousselin', 'Mossling'], n: [['Petit Mousselin', 'Little mossling'], ['Mousselin', 'Mossling'], ['Mousselin ancien', 'Elder mossling']], c: '#84cc16', k: 's', ok: 1,
    pup: [{eyes: [[0.468, 0.471, 0.035, 0.035], [0.638, 0.458, 0.026, 0.033]], head: [[0.553, 0.465], [0.553, 0.725], 0.289], tail: [[0.5, 0.9], [0.5, 0.95], 0.01], ts: 0}, {eyes: [[0.468, 0.471, 0.035, 0.035], [0.638, 0.46, 0.026, 0.032]], head: [[0.553, 0.466], [0.553, 0.726], 0.289], tail: [[0.5, 0.9], [0.5, 0.95], 0.01], ts: 0}, {eyes: [[0.468, 0.471, 0.035, 0.035], [0.638, 0.46, 0.026, 0.032]], head: [[0.553, 0.466], [0.553, 0.726], 0.289], tail: [[0.5, 0.9], [0.5, 0.95], 0.01], ts: 0}]},
  lion: {f: 'lion', p: 'gargouille', s: ['Gargouille', 'Gargoyle'], n: [['Petite gargouille', 'Little gargoyle'], ['Gargouille', 'Gargoyle'], ['Gargouille sonneuse', 'Bell gargoyle']], c: '#94a3b8', k: 'gm', ok: 1,
    pup: [{eyes: [[0.479, 0.391, 0.037, 0.039], [0.295, 0.388, 0.029, 0.033]], head: [[0.387, 0.39], [0.387, 0.66], 0.3], tail: [[0.5, 0.9], [0.5, 0.95], 0.01], ts: 0}, {eyes: [[0.479, 0.385, 0.037, 0.033], [0.297, 0.387, 0.026, 0.029]], head: [[0.388, 0.386], [0.388, 0.656], 0.3], tail: [[0.5, 0.9], [0.5, 0.95], 0.01], ts: 0}, {eyes: [[0.421, 0.31, 0.016, 0.026], [0.323, 0.328, 0.011, 0.013]], head: [[0.372, 0.319], [0.372, 0.469], 0.167], tail: [[0.5, 0.9], [0.5, 0.95], 0.01], ts: 0}]},
  pegase: {f: 'pegase', p: 'phalene', s: ['Phalène de cendre', 'Ash moth'], n: [['Petite phalène', 'Little ash moth'], ['Phalène de cendre', 'Ash moth'], ['Grande phalène', 'Great ash moth']], c: '#e7e5e4', k: 'gs', ok: 1,
    pup: [{eyes: [[0.52, 0.507, 0.052, 0.054], [0.329, 0.506, 0.036, 0.048]], head: [[0.424, 0.506], [0.424, 0.771], 0.3], tail: [[0.5, 0.9], [0.5, 0.95], 0.01], ts: 0}, {eyes: [[0.507, 0.471, 0.036, 0.039], [0.374, 0.468, 0.025, 0.035]], head: [[0.441, 0.47], [0.441, 0.673], 0.226], tail: [[0.5, 0.9], [0.5, 0.95], 0.01], ts: 0}, {eyes: [[0.539, 0.377, 0.022, 0.023], [0.464, 0.377, 0.02, 0.023]], head: [[0.502, 0.377], [0.502, 0.521], 0.16], tail: [[0.5, 0.9], [0.5, 0.95], 0.01], ts: 0}]},
  sanglier: {f: 'sanglier', p: 'mangerouille', s: ['Mange-Rouille', 'Rusteater'], n: [['Petit Mange-Rouille', 'Little rusteater'], ['Mange-Rouille', 'Rusteater'], ['Grand Mange-Rouille', 'Great rusteater']], c: '#34d399', k: 'gr', ok: 1,
    pup: [{eyes: [[0.414, 0.508, 0.033, 0.035], [0.232, 0.497, 0.015, 0.026]], head: [[0.323, 0.502], [0.323, 0.708], 0.3], tail: [[0.5, 0.9], [0.5, 0.95], 0.01], ts: 0}, {eyes: [[0.248, 0.535, 0.023, 0.025], [0.122, 0.536, 0.011, 0.013], [0.169, 0.607, 0.013, 0.01], [0.204, 0.605, 0.013, 0.008]], head: [[0.185, 0.536], [0.185, 0.69], 0.214], tail: [[0.5, 0.9], [0.5, 0.95], 0.01], ts: 0}, {eyes: [[0.248, 0.537, 0.023, 0.021], [0.121, 0.539, 0.012, 0.011], [0.158, 0.608, 0.013, 0.008]], head: [[0.184, 0.538], [0.184, 0.703], 0.216], tail: [[0.5, 0.9], [0.5, 0.95], 0.01], ts: 0}]},
  panthere: {f: 'panthere', p: 'suiron', s: ['Suiron', 'Sootling'], n: [['Petit Suiron', 'Little sootling'], ['Suiron', 'Sootling'], ['Grand Suiron', 'Great sootling']], c: '#facc15', k: 'mr', ok: 1,
    pup: [{eyes: [[0.496, 0.479, 0.049, 0.048], [0.69, 0.471, 0.035, 0.044]], head: [[0.593, 0.475], [0.593, 0.745], 0.3], tail: [[0.5, 0.9], [0.5, 0.95], 0.01], ts: 0}, {eyes: [[0.413, 0.382, 0.036, 0.034], [0.266, 0.385, 0.029, 0.031]], head: [[0.34, 0.384], [0.34, 0.609], 0.25], tail: [[0.5, 0.9], [0.5, 0.95], 0.01], ts: 0}, {eyes: [[0.397, 0.297, 0.025, 0.022], [0.292, 0.298, 0.022, 0.021]], head: [[0.345, 0.297], [0.345, 0.458], 0.179], tail: [[0.5, 0.9], [0.5, 0.95], 0.01], ts: 0}]},
  ours: {f: 'ours', p: 'racinier', s: ['Racinier', 'Rootstag'], n: [['Faon de racines', 'Root fawn'], ['Racinier', 'Rootstag'], ['Grand Racinier', 'Great rootstag']], c: '#86efac', k: 'rs', ok: 1,
    pup: [{eyes: [[0.454, 0.325, 0.025, 0.031], [0.316, 0.332, 0.02, 0.021]], head: [[0.385, 0.329], [0.385, 0.54], 0.235], tail: [[0.5, 0.9], [0.5, 0.95], 0.01], ts: 0}, {eyes: [[0.426, 0.323, 0.013, 0.013], [0.343, 0.327, 0.012, 0.01]], head: [[0.385, 0.325], [0.385, 0.469], 0.16], tail: [[0.5, 0.9], [0.5, 0.95], 0.01], ts: 0}, {eyes: [[0.41, 0.338, 0.01, 0.01], [0.339, 0.339, 0.009, 0.009]], head: [[0.374, 0.339], [0.374, 0.483], 0.16], tail: [[0.5, 0.9], [0.5, 0.95], 0.01], ts: 0}]},
  tortue: {f: 'tortue', p: 'reliquaire', s: ['Reliquaire', 'Reliquary'], n: [['Petit reliquaire', 'Little reliquary'], ['Reliquaire', 'Reliquary'], ['Grand reliquaire', 'Great reliquary']], c: '#d6a04a', k: 'ms', ok: 1,
    pup: [{eyes: [[0.482, 0.504, 0.033, 0.036], [0.659, 0.476, 0.029, 0.031]], head: [[0.571, 0.49], [0.571, 0.76], 0.3], tail: [[0.5, 0.9], [0.5, 0.95], 0.01], ts: 0}, {eyes: [[0.485, 0.425, 0.038, 0.038], [0.67, 0.403, 0.038, 0.037]], head: [[0.578, 0.414], [0.578, 0.684], 0.3], tail: [[0.5, 0.9], [0.5, 0.95], 0.01], ts: 0}, {eyes: [[0.485, 0.458, 0.029, 0.033], [0.644, 0.443, 0.034, 0.031]], head: [[0.565, 0.451], [0.565, 0.694], 0.27], tail: [[0.5, 0.9], [0.5, 0.95], 0.01], ts: 0}]},
  fantome: {f: 'fantome', p: 'meduse', s: ['Méduse de braise', 'Ember jellyfish'], n: [['Petite méduse', 'Little jellyfish'], ['Méduse de braise', 'Ember jellyfish'], ['Méduse-lanterne', 'Lantern jellyfish']], c: '#ef4444', k: '', ok: 0, egg: 1,
    pup: [{eyes: [[0.577, 0.413, 0.029, 0.035], [0.411, 0.415, 0.031, 0.036]], head: [[0.494, 0.414], [0.494, 0.668], 0.282], tail: [[0.5, 0.9], [0.5, 0.95], 0.01], ts: 0}, {eyes: [[0.408, 0.338, 0.035, 0.035], [0.588, 0.338, 0.034, 0.035]], head: [[0.498, 0.338], [0.498, 0.608], 0.3], tail: [[0.5, 0.9], [0.5, 0.95], 0.01], ts: 0}, {eyes: [[0.414, 0.338, 0.031, 0.035], [0.582, 0.338, 0.029, 0.035]], head: [[0.498, 0.338], [0.498, 0.595], 0.286], tail: [[0.5, 0.9], [0.5, 0.95], 0.01], ts: 0}]},
  parasite: {f: 'parasite', p: 'larve', s: ['Larve de rouille', 'Rust grub'], n: [['Petite larve', 'Little grub'], ['Larve de rouille', 'Rust grub'], ['Larve ancienne', 'Elder rust grub']], c: '#a3e635', k: '', ok: 0, egg: 1,
    pup: [{eyes: [[0.425, 0.471, 0.049, 0.052], [0.226, 0.471, 0.034, 0.052]], head: [[0.326, 0.471], [0.326, 0.726], 0.3], tail: [[0.5, 0.9], [0.5, 0.95], 0.01], ts: 0}, {eyes: [[0.429, 0.472, 0.052, 0.059], [0.226, 0.469, 0.037, 0.055]], head: [[0.328, 0.47], [0.328, 0.726], 0.3], tail: [[0.5, 0.9], [0.5, 0.95], 0.01], ts: 0}, {eyes: [[0.575, 0.283, 0.026, 0.031], [0.699, 0.287, 0.018, 0.024]], head: [[0.637, 0.285], [0.637, 0.475], 0.211], tail: [[0.5, 0.9], [0.5, 0.95], 0.01], ts: 0}]},
  /* 12.125.0 : familier secret du grenier de la Maison (trouvé en touchant 3 fois la trappe du plafond, interiors.js atticNest) */
  lutin: {f: 'lutin', p: 'lutin', s: ['Lutin des poussières', 'Dust sprite'], n: [['Petit lutin', 'Little sprite'], ['Lutin des poussières', 'Dust sprite'], ['Esprit du grenier', 'Attic spirit']], c: '#d6b36a', k: '', ok: 0, egg: 1},
  /* familier secret de Noël (familier-noel.js) */
  globelin: {f: 'globelin', p: 'globelin', s: ['Globelin', 'Globelin'], n: [['Petit Globelin', 'Little globelin'], ['Globelin', 'Globelin'], ['Grand Globelin', 'Great globelin']], c: '#a5d8f3', k: '', ok: 0, egg: 1,
    pup: [{eyes: [[0.375, 0.533, 0.036, 0.035], [0.227, 0.525, 0.027, 0.033]], head: [[0.301, 0.529], [0.301, 0.7], 0.2], tail: [[0.5, 0.9], [0.5, 0.95], 0.01], ts: 0}, {eyes: [[0.342, 0.369, 0.034, 0.033], [0.213, 0.362, 0.022, 0.031]], head: [[0.278, 0.366], [0.278, 0.55], 0.19], tail: [[0.5, 0.9], [0.5, 0.95], 0.01], ts: 0}, {eyes: [[0.239, 0.343, 0.025, 0.024], [0.152, 0.343, 0.015, 0.021]], head: [[0.196, 0.343], [0.196, 0.52], 0.16], tail: [[0.5, 0.9], [0.5, 0.95], 0.01], ts: 0}]}};
var COMP_SL = {"globelin":[[768,768,50,36],[768,768,46,22],[768,768,40,14]],"lutin":[[768,768,64,24],[768,768,64,24],[768,768,64,22]],"panda":[[768,768,64,23],[768,768,64,18],[768,768,64,10]],"rhino":[[768,768,65,15],[768,768,66,6],[768,768,62,4]],"renard":[[768,768,63,23],[768,768,63,18],[768,768,64,19]],"axolotl":[[768,768,63,14],[768,768,64,14],[768,768,64,7]],"lion":[[768,768,66,14],[768,768,65,9],[768,768,64,13]],"pegase":[[768,768,62,24],[768,768,64,23],[768,768,64,24]],"sanglier":[[768,768,65,22],[768,768,64,14],[768,768,63,17]],"panthere":[[768,768,64,28],[768,768,64,18],[768,768,65,13]],"ours":[[768,768,62,17],[768,768,62,9],[768,768,63,5]],"tortue":[[768,768,64,13],[768,768,64,9],[768,768,64,4]],"fantome":[[768,768,64,48],[768,768,64,32],[768,768,64,32]],"parasite":[[768,768,65,23],[768,768,63,22],[768,768,66,14]]}; /* images endormies (largeur, hauteur, point au-dessus de la tête en %) pour le Repos */
var HATCH_LV = 5; // le premier œuf éclot au niveau 5 (environ 3 séances)
/* Phase 6 : images des créatures de Sombreval dans fam/ (p = préfixe ; stade 1 à 3, c = yeux fermés, s = endormi) et un œuf par créature */
function compPic(sp, i, suf = '') { const D = COMP[sp]; if (!D) return 'fam/oeuf.webp'; return D.p ? `fam/${D.p}-${Math.min(i, 2) + 1}${suf}.webp` : 'fam/oeuf.webp'; } /* 12.127.0 : anciennes images comp/ retirées */
function compEgg(sp) { const D = sp && COMP[sp]; return D && D.p ? `fam/${D.p}-oeuf.webp` : 'fam/oeuf.webp'; }
var COMP_LIVE = true; // false = compagnons visibles seulement dans le mode test (Réglages, 7 touches sur la version)
const compList = () => Object.keys(COMP).filter(k => COMP[k].ok); // créatures qu'on peut choisir maintenant
const compSugg = () => { let c = ''; try { c = clsCur(); } catch (e) {} return Object.keys(COMP).find(k => COMP[k].k === c && COMP[k].ok) || ''; };
const compStage = h => h >= 250 ? 3 : h >= 130 ? 2 : h >= 60 ? 1 : 0; // bébé, jeune (Grand ami), adulte (Ami fidèle), doré (Meilleur ami)
const STAGE_H = [0, 60, 130, 250];
function compSt() { // état des compagnons (et conversion de l'ancienne version : un seul compagnon)
  const c = S.comp = S.comp || {};
  if (!c.own) { c.own = {}; if (c.sp) { c.keep = {h: +c.h || 0, ...(c.n ? {n: c.n} : {})}; } delete c.sp; delete c.n; delete c.h; }
  // créatures retirées (anciennes images) : le compagnon redevient un œuf à choisir, en gardant ses cœurs et son nom
  Object.keys(c.own).forEach(k => { if (!COMP[k]) { const o = c.own[k]; if (k === c.act || !c.keep) c.keep = {h: Math.max(+o.h || 0, (c.keep || {}).h || 0), ...(o.n ? {n: o.n} : {})}; delete c.own[k]; if (c.act === k) c.act = ''; } });
  /* 12.106.0 : remise à zéro des familiers (décision du propriétaire) : une fois, chaque joueur perd ses familiers normaux et reçoit un œuf mystère.
     Les familiers secrets (COMP[k].egg) restent tels quels. Le prochain familier éclos reprend le niveau, l'éveil et les cœurs du meilleur familier retiré (c.carry). */
  if (!c.rz) { c.rz = 1;
    const gone = Object.keys(c.own).filter(k => !(COMP[k] && COMP[k].egg));
    if (gone.length) { let F = {}; try { RuneliftV2.famOf(S); F = (S.familiars && S.familiars.list) || {}; } catch (e) {}
      const best = {xp: 0, ev: 0, h: 0}; gone.forEach(k => { const f = F[k] || {}; if ((+f.xp || 0) >= best.xp) { best.xp = +f.xp || 0; best.ev = Math.max(0, Math.min(2, +f.ev || 0)); } best.h = Math.max(best.h, +c.own[k].h || 0); });
      gone.forEach(k => { delete c.own[k]; delete F[k]; });
      c.carry = best; if (Object.keys(c.own).length) c.eggs = Math.max(1, +c.eggs || 0); /* sans familier secret, l'œuf est le « premier œuf » : pas besoin d'en compter un */ delete S.famDup; } }
  if (c.act && !c.own[c.act]) c.act = Object.keys(c.own)[0] || '';
  return c;
}
function compReady(L) { // un œuf attend d'éclore
  const c = compSt(); if (L == null) { try { const hu = hunter(); L = hu.p ? 100 : hu.lvl; } catch (e) { L = 0; } }
  return (!c.act && (L >= HATCH_LV || !!c.carry)) || ((c.eggs || 0) > 0 && compList().some(k => !c.own[k]));
}
function compRaidMood(now = Date.now()) {
  let last = 0;
  for (const h of [...S.history, ...(S.stretchLog || [])]) {
    const date = +new Date(h.date);
    if (date <= now) last = Math.max(last, date);
  }
  if (!last) return 'sad';
  if (dkey(last) === dkey(now)) return 'happy';
  const gap = (Date.parse(dkey(now)) - Date.parse(dkey(last))) / 864e5;
  if (gap <= 2) return 'sleep';
  return gap >= 7 ? 'sad' : 'idle';
}
function compOf(hu) {
  hu = hu || hunter(); const L = hu.p ? 100 : hu.lvl, c = compSt(), sp = c.act, me = sp && c.own[sp];
  const last = S.history.length ? S.history[S.history.length - 1].date : null, gap = last ? Math.floor((Date.now() - new Date(last)) / 864e5) : 99;
  if (!me) { const ready = L >= HATCH_LV, nm = T('Œuf mystérieux', 'Mystery egg'); return {sp: '', st: -1, L, h: 0, img: 'fam/oeuf.webp', base: nm, name: nm, col: '#eab308', mood: 'egg', gap, ready, key: '-1:'}; }
  const D = COMP[sp], h = famHearts(sp), st = compStage(h), s2 = Math.min(st, 2); /* Phase 4 : le stade vient de S.familiars (éveil + niveau) */
  const base = T(D.n[s2][0], D.n[s2][1]) + (st === 3 ? T(' doré', ' (golden)') : '');
  const mood = compRaidMood();
  return {sp, st, L, h, img: compPic(sp, s2), base, name: me.n || base, col: D.c, mood, gap, ready: false, key: st + ':' + sp};
}
const compSync = hu => compOf(hu);
/* ---------- Lien avec le compagnon (cœurs) : chaque compagnon a les siens, ils ne baissent jamais, max 10 cœurs par jour ---------- */
const compOn = () => COMP_LIVE || !!S.settings.lab; // mode test : ton vrai compagnon est visible pour toi seulement
var BOND = [[0, ['Nouveau compagnon', 'New companion'], ['Le début de votre aventure.', 'The start of your adventure.']],
  [20, ['Ami', 'Friend'], ['Il t\'accompagne pendant tes repos.', 'Keeps you company during your rests.']],
  [60, ['Grand ami', 'Great friend'], ['Nouvelle forme, et il te rapporte un cadeau après ta première séance du jour (+5 Or). Il trouve aussi parfois une potion (1 par semaine au maximum).', 'New form, and brings you a gift after your first workout of the day (+5 Gold). Sometimes finds a potion too (1 a week max).']],
  [130, ['Ami fidèle', 'Loyal friend'], ['Nouvelle forme et pouvoir de raid amélioré.', 'New form and upgraded raid power.']],
  [250, ['Meilleur ami', 'Best friend'], ['Forme ultime, aura, cadeaux doublés (+10 Or) et un nouvel œuf.', 'Ultimate form, aura, double gifts (+10 Gold) and a new egg.']]];
var BOND_SRC = {wo: [3, 1, ['Séance', 'Workout']], pr: [1, 2, ['Record', 'Record']], q: [2, 1, ['Quête du jour', 'Daily quest']], cd: [2, 1, ['Cardio', 'Cardio']], st: [2, 1, ['Étirements', 'Stretching']], }; // 9.191 : les cœurs viennent seulement des séances terminées (caresser donne les cœurs gagnés, sans en ajouter)
var BOND_DAY = 10;
const bondH = () => { const c = compSt(), me = c.own[c.act]; return me ? famHearts(c.act) : 0; };
/* Phase 4 : S.familiars est la seule source. Les paliers d'amitié (BOND) et les formes suivent l'éveil et le niveau du familier :
   bébé niv. 1-10 → 0 à 59, jeune niv. 10-20 → 60 à 129, adulte niv. 20-29 → 130 à 249, doré (niv. 30) → 250. */
function famHearts(sp) {
  try { const f = RuneliftV2.famOf(S, sp); if (!f) return 0;
    if (f.golden) return 250;
    if (f.ev === 2) return 130 + Math.floor((Math.max(20, f.lv) - 20) / 10 * 119);
    if (f.ev === 1) return 60 + Math.floor((Math.min(20, Math.max(10, f.lv)) - 10) / 10 * 69);
    return Math.floor((Math.min(10, f.lv) - 1) / 9 * 59); } catch (e) { const me = (compSt().own || {})[sp]; return me ? +me.h || 0 : 0; }
}
function bondLv(h) { let i = 0; BOND.forEach((b, j) => { if (h >= b[0]) i = j; }); return i; }
function bondDay() { const c = S.comp = S.comp || {}, d = dkey(new Date()); if (!c.hd || c.hd.d !== d) c.hd = {d, n: 0, g: {}}; return c.hd; }
function bondAdd(src, times = 1) { // cœurs vraiment ajoutés au compagnon actif (limites par source et par jour)
  const R = BOND_SRC[src], c = compSt(), me = c.own[c.act]; if (!R || !me) return 0; const D = bondDay(); let add = 0;
  for (let i = 0; i < times; i++) { if ((D.g[src] || 0) >= R[1]) break; const k = Math.min(R[0], BOND_DAY - D.n); if (k <= 0) break; D.g[src] = (D.g[src] || 0) + 1; D.n += k; add += k; }
  if (add) { if (src === 'pet') bondApply(me, add); else me.pd = (+me.pd || 0) + add; } // les cœurs gagnés attendent : on les donne en caressant le compagnon
  return add;
}
function bondApply(me, n) { me.h = (+me.h || 0) + n; } /* Phase 4 : les cœurs restent un geste d'affection ; le nouvel œuf vient de la forme dorée (actGrant) */
const bondPend = () => { const c = compSt(), me = c.own[c.act]; return me ? +me.pd || 0 : 0; };
function bondCollect() { const c = compSt(), me = c.own[c.act]; if (!me || !(+me.pd > 0)) return 0; const n = +me.pd; me.pd = 0; bondApply(me, n); try { RuneliftV2.famAdd(S, 2 * n); } catch (e) {} return n; } /* Phase 4 : 1 cœur = 2 XP de familier */
function bondRest() { // la récupération compte aussi : un jour sans séance juste après une séance donne des cœurs
  try { const c = compSt(); if (!c.act || !S.history.length) return 0; const td = dkey(new Date()), yd = dkey(new Date(Date.now() - 864e5)), dd = h => dkey(new Date(h.date));
    if (S.history.some(h => dd(h) === td) || !S.history.some(h => dd(h) === yd)) return 0; const a = bondAdd('rest'); if (a) save(); return a; } catch (e) { return 0; }
}
function compBondWorkout(h, nPr, quest) { // fin de séance : cœurs, palier, cadeau et nouvel œuf (avant le calcul de l'XP gagnée)
  const k = compOf(); if (k.st < 0) return null;
  const e0 = compSt().eggs || 0, lvB = bondLv(bondH()); let add = bondAdd('wo');
  if (nPr) add += bondAdd('pr', nPr); if (quest) add += bondAdd('q');
  if ((h.exercises || []).some(e => (e.sets || []).some(x => x.u === 'c'))) add += bondAdd('cd');
  const lvA = bondLv(bondH()); let gift = 0;
  if (lvA >= 2) { const g = GOLD2.comp[lvA >= 4 ? 1 : 0]; if (giveGold('comp', dkey(new Date()), g, '')) gift = g; } // cadeau en Or (économie v2)
  save(); return {add, lvB, lvA, gift, egg: (compSt().eggs || 0) > e0, k};
}
function compRest() { try { if (!compOn() || !GAME() || !S.history.length) return null; const k = compOf(); return k.st >= 0 && bondLv(bondH()) >= 1 ? k : null; } catch (e) { return null; } }
const restCompanionOn = () => S.settings.restCompanion !== false;
let compLineT = null; const compLineNow = () => compLineT || (compLineT = (() => { try { return FamVoice.line('rest'); } catch (e) { return null; } })() || compVoice('gen')); /* 12.208.0 : tirée seulement quand elle s'affiche */
function compRestPaint() {
  const t = $('#timer'); if (!t) return; let el = $('#tcomp'); const k = restCompanionOn() && compRest();
  if (!k) { if (el) el.remove(); return; }
  if (!el) { el = document.createElement('span'); el.id = 'tcomp'; el.setAttribute('data-act', 'timer-go'); t.insertBefore(el, t.firstChild); }
  el.innerHTML = `<img src="${k.img}" alt="${esc(k.name)}">`; compLineT = null;
}
function bondHtml(h, today, k) {
  /* Phase 4 : la progression affichée est celle du familier (S.familiars) : niveau, éveil ; le palier du lien en découle */
  const lv = bondLv(h), current = BOND[lv], next = BOND[lv + 1], f = RuneliftV2.famOf(S, k.sp) || {lv: 1, cap: 10, cur: 0, need: 14};
  const progress = f.need ? Math.max(0, Math.round(f.cur / f.need * 100)) : 100;
  const earned = bondDay().g || {}, pending = bondPend();
  const hearts = T(`niveau ${f.lv}/${f.cap}`, `level ${f.lv}/${f.cap}`);
  const destination = f.ready ? T('Prêt pour son rituel d’éveil au Refuge', 'Ready for its awakening ritual at the Refuge') : f.golden ? T('Forme dorée : éveil complet', 'Golden form: fully awakened') : f.lv >= 30 ? T('Niveau maximal', 'Max level') : T(`Niveau ${f.lv + 1} : encore ${f.need - f.cur} XP`, `Level ${f.lv + 1}: ${f.need - f.cur} XP to go`);
  const how = T('Les cœurs gagnés en t’entraînant attendent. Caresse ton compagnon pour les lui donner : chaque cœur lui donne 2 XP. Tu peux gagner jusqu’à 10 cœurs par jour, et votre lien ne baisse jamais.', 'Hearts earned in training wait for you to give them to your companion by petting them: each heart gives it 2 XP. You can earn up to 10 hearts per day, and your bond never goes down.');
  return `<section class="cpbond" style="--cc:${k.col}"><div class="cpfhead"><h3>${T('Lien', 'Bond')}${ib(T('Les paliers du lien', 'Bond stages'), BOND.slice(1).map(([hearts, label, description]) => `<p><b>${esc(T(...label))}</b> · ${hearts} ${T('cœurs', 'hearts')}<br>${esc(T(...description))}</p>`).join(''))}</h3><b class="small">${esc(T(...current[1]))}</b></div>
    <div class="cpfprogress" role="progressbar" aria-label="${esc(T('Progression du familier', 'Familiar progress'))}" aria-valuenow="${progress}" aria-valuetext="${esc(`${hearts} · ${destination}`)}"><b style="width:${progress}%"></b></div>
    <div class="cpftop"><p class="cpfnext">${esc(destination)}</p><span class="small">${hearts}</span></div>
    <div class="cpfdaily"><div class="cpfhead"><h3>${T('Cœurs du jour', 'Daily hearts')}${ib(T('Gagner des cœurs', 'Earning hearts'), how)}</h3><span class="cpfbadge">${today} / ${BOND_DAY} ${ic('heart', 12)}</span></div>
      ${pending ? `<p class="cpfnext" style="margin-top:4px">${T(`${pending} à lui donner`, `${pending} to give`)}</p>` : ''}
      <div class="cpsrc2">${Object.entries(BOND_SRC).map(([key, [amount, limit, [fr, en]]]) => {
        const got = earned[key] || 0, done = got >= limit;
        const status = done ? T('Validé', 'Complete') : today >= BOND_DAY ? T('Limite du jour', 'Daily limit') : T('Disponible', 'Available');
        return `<div class="cpheart-src${done ? ' on' : ''}" data-heart-source="${key}">${ic(done ? 'ccheck' : 'heart', 14)}
          <div class="cpheart-text">${T(fr, en)}<small>${status}${limit > 1 ? ` · ${got}/${limit}` : ''}</small></div><b>+${amount}</b></div>`;
      }).join('')}</div>
    </div></section>`;
}
