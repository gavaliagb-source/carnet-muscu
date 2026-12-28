/* ---------- Compagnon : un œuf, puis la créature que TU choisis. Il grandit avec votre lien (cœurs), et chaque « Meilleur ami » donne un nouvel œuf ---------- */
/* f : fichier image · s : espèce · n : noms des 3 stades · c : couleur · k : classe suggérée · ok : images prêtes · pup : réglages de l'animation par l'appli (un par stade) · an : animations vidéo (1 = toutes, ou [bébé, jeune, adulte]) · old : ancienne image (temporaire) */
var COMP = {
  panda: {f: 'panda', p: 'renuit', s: ['Renuit', 'Duskfox'], n: [['Petit Renuit', 'Little duskfox'], ['Renuit', 'Duskfox'], ['Grand Renuit', 'Great duskfox']], c: '#7c93f5', k: 'm', ok: 1,
    pup: [{eyes: [[0.481, 0.401, 0.067, 0.073], [0.294, 0.396, 0.043, 0.072]], head: [[0.4, 0.36], [0.42, 0.55], 0.25], tail: [[0.73, 0.83], [0.82, 0.73], 0.1], ts: .8}, {eyes: [[0.333, 0.339, 0.052, 0.06], [0.193, 0.334, 0.027, 0.055]], head: [[0.27, 0.3], [0.31, 0.48], 0.2], tail: [[0.72, 0.54], [0.83, 0.36], 0.15], ts: .8}, {eyes: [[0.259, 0.267, 0.031, 0.03], [0.173, 0.267, 0.015, 0.027]], head: [[0.22, 0.25], [0.27, 0.4], 0.15], tail: [[0.79, 0.55], [0.9, 0.7], 0.14], ts: .7}]},
  rhino: {f: 'rhino', p: 'rouillard', s: ['Rouillard', 'Rustling'], n: [['Petit Rouillard', 'Little rustling'], ['Rouillard', 'Rustling'], ['Rouillard cuirassé', 'Armored rustling']], c: '#fb923c', k: 'g', ok: 1,
    pup: [{eyes: [[0.431, 0.575, 0.021, 0.027], [0.314, 0.569, 0.021, 0.027]], head: [[0.372, 0.572], [0.372, 0.742], 0.199], tail: [[0.5, 0.9], [0.5, 0.95], 0.01], ts: 0}, {eyes: [[0.488, 0.485, 0.02, 0.024], [0.342, 0.482, 0.018, 0.024]], head: [[0.415, 0.483], [0.415, 0.706], 0.248], tail: [[0.5, 0.9], [0.5, 0.95], 0.01], ts: 0}, {eyes: [[0.552, 0.51, 0.015, 0.022], [0.678, 0.508, 0.016, 0.022]], head: [[0.615, 0.509], [0.615, 0.702], 0.214], tail: [[0.5, 0.9], [0.5, 0.95], 0.01], ts: 0}]},
  renard: {f: 'renard', p: 'follet', s: ['Follet', 'Wisp'], n: [['Petit follet', 'Little wisp'], ['Follet', 'Wisp'], ['Follet ancien', 'Elder wisp']], c: '#2dd4bf', k: 'r', ok: 1,
    pup: [{eyes: [[0.522, 0.61, 0.043, 0.051], [0.338, 0.598, 0.033, 0.045]], head: [[0.43, 0.604], [0.43, 0.737], 0.3], tail: [[0.5, 0.9], [0.5, 0.95], 0.01], ts: 0}, {eyes: [[0.521, 0.61, 0.044, 0.051], [0.338, 0.596, 0.033, 0.044]], head: [[0.429, 0.603], [0.429, 0.766], 0.3], tail: [[0.5, 0.9], [0.5, 0.95], 0.01], ts: 0}, {eyes: [[0.521, 0.61, 0.044, 0.051], [0.338, 0.596, 0.033, 0.044]], head: [[0.429, 0.603], [0.429, 0.846], 0.3], tail: [[0.5, 0.9], [0.5, 0.95], 0.01], ts: 0}]},
  axolotl: {f: 'axolotl', p: 'mousselin', s: ['Mousselin', 'Mossling'], n: [['Petit Mousselin', 'Little mossling'], ['Mousselin', 'Mossling'], ['Mousselin ancien', 'Elder mossling']], c: '#84cc16', k: 's', ok: 1,
    pup: [{eyes: [[0.468, 0.471, 0.035, 0.035], [0.638, 0.458, 0.026, 0.033]], head: [[0.553, 0.465], [0.553, 0.725], 0.289], tail: [[0.5, 0.9], [0.5, 0.95], 0.01], ts: 0}, {eyes: [[0.468, 0.471, 0.035, 0.035], [0.638, 0.46, 0.026, 0.032]], head: [[0.553, 0.466], [0.553, 0.726], 0.289], tail: [[0.5, 0.9], [0.5, 0.95], 0.01], ts: 0}, {eyes: [[0.468, 0.471, 0.035, 0.035], [0.638, 0.46, 0.026, 0.032]], head: [[0.553, 0.466], [0.553, 0.726], 0.289], tail: [[0.5, 0.9], [0.5, 0.95], 0.01], ts: 0}]},
  lion: {f: 'lion', p: 'epavine', s: ['Épavine', 'Wreckling'], n: [['Petite Épavine', 'Little wreckling'], ['Épavine', 'Wreckling'], ['Grande Épavine', 'Great wreckling']], c: '#c874b2', k: 'gm', ok: 1, fem: 1,
    pup: [{eyes: [[0.529, 0.333, 0.042, 0.044], [0.401, 0.319, 0.026, 0.039]], head: [[0.52, 0.28], [0.5, 0.41], 0.2], tail: [[0.5, 0.9], [0.5, 0.95], 0.01], ts: 0}, {eyes: [[0.493, 0.476, 0.045, 0.063], [0.339, 0.464, 0.025, 0.062]], head: [[0.43, 0.46], [0.45, 0.62], 0.13], tail: [[0.5, 0.9], [0.5, 0.95], 0.01], ts: 0, hs: .5}, {eyes: [[0.468, 0.533, 0.036, 0.038], [0.334, 0.525, 0.016, 0.034]], head: [[0.42, 0.53], [0.42, 0.66], 0.13], tail: [[0.5, 0.9], [0.5, 0.95], 0.01], ts: 0, hs: .5}]},
  pegase: {f: 'pegase', p: 'phalene', s: ['Phalène de cendre', 'Ash moth'], n: [['Petite phalène', 'Little ash moth'], ['Phalène de cendre', 'Ash moth'], ['Grande phalène', 'Great ash moth']], c: '#e7e5e4', k: 'gs', ok: 1, fem: 1,
    pup: [{eyes: [[0.52, 0.507, 0.052, 0.054], [0.329, 0.506, 0.036, 0.048]], head: [[0.424, 0.506], [0.424, 0.771], 0.3], tail: [[0.5, 0.9], [0.5, 0.95], 0.01], ts: 0}, {eyes: [[0.507, 0.471, 0.036, 0.039], [0.374, 0.468, 0.025, 0.035]], head: [[0.441, 0.47], [0.441, 0.673], 0.226], tail: [[0.5, 0.9], [0.5, 0.95], 0.01], ts: 0}, {eyes: [[0.539, 0.377, 0.022, 0.023], [0.464, 0.377, 0.02, 0.023]], head: [[0.502, 0.377], [0.502, 0.521], 0.16], tail: [[0.5, 0.9], [0.5, 0.95], 0.01], ts: 0}]},
  sanglier: {f: 'sanglier', p: 'mangerouille', s: ['Mange-Rouille', 'Rusteater'], n: [['Petit Mange-Rouille', 'Little rusteater'], ['Mange-Rouille', 'Rusteater'], ['Grand Mange-Rouille', 'Great rusteater']], c: '#34d399', k: 'gr', ok: 1,
    pup: [{eyes: [[0.414, 0.508, 0.033, 0.035], [0.232, 0.497, 0.015, 0.026]], head: [[0.323, 0.502], [0.323, 0.708], 0.3], tail: [[0.5, 0.9], [0.5, 0.95], 0.01], ts: 0}, {eyes: [[0.248, 0.535, 0.023, 0.025], [0.122, 0.536, 0.011, 0.013], [0.169, 0.607, 0.013, 0.01], [0.204, 0.605, 0.013, 0.008]], head: [[0.185, 0.536], [0.185, 0.69], 0.214], tail: [[0.5, 0.9], [0.5, 0.95], 0.01], ts: 0}, {eyes: [[0.248, 0.537, 0.023, 0.021], [0.121, 0.539, 0.012, 0.011], [0.158, 0.608, 0.013, 0.008]], head: [[0.184, 0.538], [0.184, 0.703], 0.216], tail: [[0.5, 0.9], [0.5, 0.95], 0.01], ts: 0}]},
  panthere: {f: 'panthere', p: 'suiron', s: ['Suiron', 'Sootling'], n: [['Petit Suiron', 'Little sootling'], ['Suiron', 'Sootling'], ['Grand Suiron', 'Great sootling']], c: '#facc15', k: 'mr', ok: 1,
    pup: [{eyes: [[0.496, 0.479, 0.049, 0.048], [0.69, 0.471, 0.035, 0.044]], head: [[0.593, 0.475], [0.593, 0.745], 0.3], tail: [[0.5, 0.9], [0.5, 0.95], 0.01], ts: 0}, {eyes: [[0.413, 0.382, 0.036, 0.034], [0.266, 0.385, 0.029, 0.031]], head: [[0.34, 0.384], [0.34, 0.609], 0.25], tail: [[0.5, 0.9], [0.5, 0.95], 0.01], ts: 0}, {eyes: [[0.397, 0.297, 0.025, 0.022], [0.292, 0.298, 0.022, 0.021]], head: [[0.345, 0.297], [0.345, 0.458], 0.179], tail: [[0.5, 0.9], [0.5, 0.95], 0.01], ts: 0}]},
  ours: {f: 'ours', p: 'racinier', s: ['Racinier', 'Rootstag'], n: [['Faon de racines', 'Root fawn'], ['Racinier', 'Rootstag'], ['Grand Racinier', 'Great rootstag']], c: '#86efac', k: 'rs', ok: 1,
    pup: [{eyes: [[0.454, 0.325, 0.025, 0.031], [0.316, 0.332, 0.02, 0.021]], head: [[0.385, 0.329], [0.385, 0.54], 0.235], tail: [[0.5, 0.9], [0.5, 0.95], 0.01], ts: 0}, {eyes: [[0.426, 0.323, 0.013, 0.013], [0.343, 0.327, 0.012, 0.01]], head: [[0.385, 0.325], [0.385, 0.469], 0.16], tail: [[0.5, 0.9], [0.5, 0.95], 0.01], ts: 0}, {eyes: [[0.41, 0.338, 0.01, 0.01], [0.339, 0.339, 0.009, 0.009]], head: [[0.374, 0.339], [0.374, 0.483], 0.16], tail: [[0.5, 0.9], [0.5, 0.95], 0.01], ts: 0}]},
  tortue: {f: 'tortue', p: 'reliquaire', s: ['Reliquaire', 'Reliquary'], n: [['Petit reliquaire', 'Little reliquary'], ['Reliquaire', 'Reliquary'], ['Grand reliquaire', 'Great reliquary']], c: '#d6a04a', k: 'ms', ok: 1,
    pup: [{eyes: [[0.482, 0.504, 0.033, 0.036], [0.659, 0.476, 0.029, 0.031]], head: [[0.571, 0.49], [0.571, 0.76], 0.3], tail: [[0.5, 0.9], [0.5, 0.95], 0.01], ts: 0}, {eyes: [[0.485, 0.425, 0.038, 0.038], [0.67, 0.403, 0.038, 0.037]], head: [[0.578, 0.414], [0.578, 0.684], 0.3], tail: [[0.5, 0.9], [0.5, 0.95], 0.01], ts: 0}, {eyes: [[0.485, 0.458, 0.029, 0.033], [0.644, 0.443, 0.034, 0.031]], head: [[0.565, 0.451], [0.565, 0.694], 0.27], tail: [[0.5, 0.9], [0.5, 0.95], 0.01], ts: 0}]},
  fantome: {f: 'fantome', p: 'meduse', s: ['Méduse de braise', 'Ember jellyfish'], n: [['Petite méduse', 'Little jellyfish'], ['Méduse de braise', 'Ember jellyfish'], ['Méduse-lanterne', 'Lantern jellyfish']], c: '#ef4444', k: '', ok: 0, fem: 1, egg: 1,
    pup: [{eyes: [[0.577, 0.413, 0.029, 0.035], [0.411, 0.415, 0.031, 0.036]], head: [[0.494, 0.414], [0.494, 0.668], 0.282], tail: [[0.5, 0.9], [0.5, 0.95], 0.01], ts: 0}, {eyes: [[0.408, 0.338, 0.035, 0.035], [0.588, 0.338, 0.034, 0.035]], head: [[0.498, 0.338], [0.498, 0.608], 0.3], tail: [[0.5, 0.9], [0.5, 0.95], 0.01], ts: 0}, {eyes: [[0.414, 0.338, 0.031, 0.035], [0.582, 0.338, 0.029, 0.035]], head: [[0.498, 0.338], [0.498, 0.595], 0.286], tail: [[0.5, 0.9], [0.5, 0.95], 0.01], ts: 0}]},
  parasite: {f: 'parasite', p: 'larve', s: ['Larve de rouille', 'Rust grub'], n: [['Petite larve', 'Little grub'], ['Larve de rouille', 'Rust grub'], ['Larve ancienne', 'Elder rust grub']], c: '#a3e635', k: '', ok: 0, fem: 1, egg: 1,
    pup: [{eyes: [[0.425, 0.471, 0.049, 0.052], [0.226, 0.471, 0.034, 0.052]], head: [[0.326, 0.471], [0.326, 0.726], 0.3], tail: [[0.5, 0.9], [0.5, 0.95], 0.01], ts: 0}, {eyes: [[0.429, 0.472, 0.052, 0.059], [0.226, 0.469, 0.037, 0.055]], head: [[0.328, 0.47], [0.328, 0.726], 0.3], tail: [[0.5, 0.9], [0.5, 0.95], 0.01], ts: 0}, {eyes: [[0.575, 0.283, 0.026, 0.031], [0.699, 0.287, 0.018, 0.024]], head: [[0.637, 0.285], [0.637, 0.475], 0.211], tail: [[0.5, 0.9], [0.5, 0.95], 0.01], ts: 0}]},
  /* 12.125.0 : familier secret du grenier de la Maison (trouvé en touchant 3 fois la trappe du plafond, interiors.js atticNest) */
  lutin: {f: 'lutin', p: 'lutin', s: ['Lutin des poussières', 'Dust sprite'], n: [['Petit lutin', 'Little sprite'], ['Lutin des poussières', 'Dust sprite'], ['Esprit du grenier', 'Attic spirit']], c: '#d6b36a', k: '', ok: 0, egg: 1},
  /* familier secret de Noël (familier-noel.js) */
  globelin: {f: 'globelin', p: 'globelin', s: ['Globelin', 'Globelin'], n: [['Petit Globelin', 'Little globelin'], ['Globelin', 'Globelin'], ['Grand Globelin', 'Great globelin']], c: '#a5d8f3', k: '', ok: 0, egg: 1, joy: 1,
    pup: [{eyes: [[0.375, 0.533, 0.036, 0.035], [0.227, 0.525, 0.027, 0.033]], head: [[0.301, 0.529], [0.301, 0.7], 0.2], tail: [[0.5, 0.9], [0.5, 0.95], 0.01], ts: 0}, {eyes: [[0.342, 0.369, 0.034, 0.033], [0.213, 0.362, 0.022, 0.031]], head: [[0.278, 0.366], [0.278, 0.55], 0.19], tail: [[0.5, 0.9], [0.5, 0.95], 0.01], ts: 0}, {eyes: [[0.239, 0.343, 0.025, 0.024], [0.152, 0.343, 0.015, 0.021]], head: [[0.196, 0.343], [0.196, 0.52], 0.16], tail: [[0.5, 0.9], [0.5, 0.95], 0.01], ts: 0}]},
  /* 28 déc. 2026 : six familiers arrivés avec la Garde du Refuge (chacun porte un objet : théière, vitraux, dé à coudre, bougies, encrier, montre). Pas de classe suggérée pour l'instant (k vide). */
  herisson: {f: 'herisson', p: 'infusette', s: ['Infusette', 'Teapotling'], n: [['Petite Infusette', 'Little teapotling'], ['Infusette', 'Teapotling'], ['Grande Infusette', 'Great teapotling']], c: '#8fb0e6', k: '', ok: 1, fem: 1,
    pup: [{eyes: [[0.36, 0.529, 0.051, 0.051], [0.195, 0.515, 0.035, 0.045]], head: [[0.277, 0.522], [0.277, 0.76], 0.264], tail: [[0.5, 0.9], [0.5, 0.95], 0.01], ts: 0}, {eyes: [[0.355, 0.527, 0.045, 0.045], [0.199, 0.515, 0.035, 0.041]], head: [[0.277, 0.521], [0.277, 0.746], 0.25], tail: [[0.5, 0.9], [0.5, 0.95], 0.01], ts: 0}, {eyes: [[0.316, 0.524, 0.036, 0.033], [0.201, 0.518, 0.025, 0.029]], head: [[0.258, 0.521], [0.258, 0.687], 0.184], tail: [[0.5, 0.9], [0.5, 0.95], 0.01], ts: 0}]},
  chauve: {f: 'chauve', p: 'vitrelle', s: ['Vitrelle', 'Glasswing'], n: [['Petite Vitrelle', 'Little glasswing'], ['Vitrelle', 'Glasswing'], ['Grande Vitrelle', 'Great glasswing']], c: '#f0a35e', k: '', ok: 1, fem: 1,
    pup: [{eyes: [[0.486, 0.449, 0.057, 0.05], [0.65, 0.437, 0.035, 0.045]], head: [[0.568, 0.443], [0.568, 0.679], 0.262], tail: [[0.5, 0.9], [0.5, 0.95], 0.01], ts: 0}, {eyes: [[0.483, 0.422, 0.048, 0.045], [0.622, 0.415, 0.034, 0.041]], head: [[0.552, 0.418], [0.552, 0.618], 0.222], tail: [[0.5, 0.9], [0.5, 0.95], 0.01], ts: 0}, {eyes: [[0.491, 0.367, 0.038, 0.036], [0.597, 0.363, 0.027, 0.032]], head: [[0.544, 0.365], [0.544, 0.518], 0.17], tail: [[0.5, 0.9], [0.5, 0.95], 0.01], ts: 0}]},
  araignee: {f: 'araignee', p: 'filandre', s: ['Filandre', 'Threadling'], n: [['Petite Filandre', 'Little threadling'], ['Filandre', 'Threadling'], ['Grande Filandre', 'Great threadling']], c: '#f4a3b8', k: '', ok: 1, fem: 1,
    pup: [{eyes: [[0.489, 0.525, 0.064, 0.065], [0.281, 0.519, 0.052, 0.061]], head: [[0.385, 0.522], [0.385, 0.792], 0.3], tail: [[0.5, 0.9], [0.5, 0.95], 0.01], ts: 0}, {eyes: [[0.469, 0.462, 0.051, 0.051], [0.308, 0.455, 0.042, 0.05]], head: [[0.388, 0.458], [0.388, 0.691], 0.258], tail: [[0.5, 0.9], [0.5, 0.95], 0.01], ts: 0}, {eyes: [[0.568, 0.535, 0.051, 0.053], [0.72, 0.527, 0.035, 0.048]], head: [[0.644, 0.531], [0.644, 0.75], 0.243], tail: [[0.5, 0.9], [0.5, 0.95], 0.01], ts: 0}]},
  salamandre: {f: 'salamandre', p: 'cirelle', s: ['Cirelle', 'Waxling'], n: [['Petite Cirelle', 'Little waxling'], ['Cirelle', 'Waxling'], ['Grande Cirelle', 'Great waxling']], c: '#f7c948', k: '', ok: 1, fem: 1,
    pup: [{eyes: [[0.377, 0.504, 0.047, 0.054], [0.197, 0.497, 0.035, 0.045]], head: [[0.287, 0.5], [0.287, 0.76], 0.288], tail: [[0.5, 0.9], [0.5, 0.95], 0.01], ts: 0, glow: [[0.592, 0.252, 0.075]]}, {eyes: [[0.322, 0.471, 0.047, 0.049], [0.155, 0.465, 0.032, 0.045]], head: [[0.238, 0.468], [0.238, 0.708], 0.267], tail: [[0.5, 0.9], [0.5, 0.95], 0.01], ts: 0, glow: [[0.577, 0.271, 0.06], [0.48, 0.374, 0.045], [0.674, 0.376, 0.045]]}, {eyes: [[0.255, 0.426, 0.041, 0.041], [0.1, 0.411, 0.03, 0.038]], head: [[0.178, 0.418], [0.178, 0.642], 0.248], tail: [[0.5, 0.9], [0.5, 0.95], 0.01], ts: 0, glow: [[0.523, 0.262, 0.055], [0.407, 0.336, 0.045], [0.623, 0.311, 0.045]]}]},
  corbeau: {f: 'corbeau', p: 'plumencre', s: ['Plumencre', 'Inkcrow'], n: [['Petit Plumencre', 'Little inkcrow'], ['Plumencre', 'Inkcrow'], ['Grand Plumencre', 'Great inkcrow']], c: '#9a7df0', k: '', ok: 1,
    pup: [{eyes: [[0.465, 0.408, 0.079, 0.081], [0.691, 0.395, 0.052, 0.072]], head: [[0.578, 0.401], [0.578, 0.672], 0.3], tail: [[0.5, 0.9], [0.5, 0.95], 0.01], ts: 0}, {eyes: [[0.525, 0.326, 0.057, 0.062], [0.68, 0.319, 0.031, 0.055]], head: [[0.602, 0.322], [0.602, 0.546], 0.248], tail: [[0.5, 0.9], [0.5, 0.95], 0.01], ts: 0}, {eyes: [[0.562, 0.303, 0.034, 0.035], [0.65, 0.298, 0.015, 0.022]], head: [[0.606, 0.3], [0.606, 0.45], 0.16], tail: [[0.5, 0.9], [0.5, 0.95], 0.01], ts: 0}]},
  souris: {f: 'souris', p: 'tictac', s: ['Tictac', 'Ticktock'], n: [['Petit Tictac', 'Little ticktock'], ['Tictac', 'Ticktock'], ['Tictac horloger', 'Clockmaker ticktock']], c: '#c9b47a', k: '', ok: 1,
    pup: [{eyes: [[0.54, 0.358, 0.055, 0.054], [0.339, 0.348, 0.045, 0.05]], head: [[0.44, 0.353], [0.44, 0.623], 0.3], tail: [[0.5, 0.9], [0.5, 0.95], 0.01], ts: 0}, {eyes: [[0.54, 0.357, 0.056, 0.055], [0.341, 0.348, 0.046, 0.05]], head: [[0.44, 0.352], [0.44, 0.622], 0.3], tail: [[0.5, 0.9], [0.5, 0.95], 0.01], ts: 0}, {eyes: [[0.523, 0.306, 0.044, 0.041], [0.373, 0.298, 0.031, 0.038]], head: [[0.448, 0.302], [0.448, 0.518], 0.24], tail: [[0.5, 0.9], [0.5, 0.95], 0.01], ts: 0}]}};
var COMP_SL = {"globelin":[[768,768,50,36],[768,768,46,22],[768,768,40,14]],"lutin":[[768,768,64,24],[768,768,64,24],[768,768,64,22]],"panda":[[768,768,58,24],[768,768,60,22],[768,768,44,26]],"rhino":[[768,768,65,15],[768,768,66,6],[768,768,62,4]],"renard":[[768,768,63,23],[768,768,63,18],[768,768,64,19]],"axolotl":[[768,768,63,14],[768,768,64,14],[768,768,64,7]],"lion":[[768,768,48,24],[768,768,74,12],[768,768,12,40]],"pegase":[[768,768,62,24],[768,768,64,23],[768,768,64,24]],"sanglier":[[768,768,65,22],[768,768,64,14],[768,768,63,17]],"panthere":[[768,768,64,28],[768,768,64,18],[768,768,65,13]],"ours":[[768,768,62,17],[768,768,62,9],[768,768,63,5]],"tortue":[[768,768,64,13],[768,768,64,9],[768,768,64,4]],"fantome":[[768,768,64,48],[768,768,64,32],[768,768,64,32]],"parasite":[[768,768,65,23],[768,768,63,22],[768,768,66,14]],"herisson":[[768,768,39,32],[768,768,39,32],[768,768,37,30]],"chauve":[[768,768,63,24],[768,768,63,21],[768,768,62,16]],"araignee":[[768,768,49,32],[768,768,49,25],[768,768,72,33]],"salamandre":[[768,768,40,30],[768,768,37,27],[768,768,31,21]],"corbeau":[[768,768,65,21],[768,768,67,13],[768,768,67,10]],"souris":[[768,768,56,15],[768,768,56,15],[768,768,56,10]]}; /* images endormies (largeur, hauteur, point au-dessus de la tête en %) pour le Repos */
var HATCH_LV = 5; // le premier œuf éclot au niveau 5 (environ 3 séances)
/* Phase 6 : images des créatures de Sombreval dans fam/ (p = préfixe ; stade 1 à 3, c = yeux fermés, s = endormi) et un œuf par créature */
function compPic(sp, i, suf = '') { const D = COMP[sp]; if (!D) return 'fam/oeuf.webp'; return D.p ? `fam/${D.p}-${Math.min(i, 2) + 1}${suf}.webp` : 'fam/oeuf.webp'; } /* 12.127.0 : anciennes images comp/ retirées */
/* « doré » s'accorde avec le nom du familier (fem: 1 = nom féminin : Épavine, phalène, méduse, larve, Infusette, Vitrelle, Filandre, Cirelle) */
function compGold(D) { return T(D && D.fem ? ' dorée' : ' doré', ' (golden)'); }
function compEgg(sp) { const D = sp && COMP[sp]; return D && D.p ? `fam/${D.p}-oeuf.webp` : 'fam/oeuf.webp'; }
var COMP_LIVE = true; // false = compagnons visibles seulement dans le mode test (Réglages, 7 touches sur la version)
const compList = () => Object.keys(COMP).filter(k => COMP[k].ok); // créatures qu'on peut choisir maintenant
const compSugg = () => { let c = ''; try { c = clsCur(); } catch (e) {} return c ? Object.keys(COMP).find(k => COMP[k].k === c && COMP[k].ok) || '' : ''; }; /* sans classe, aucun familier n'est suggéré (six familiers n'ont pas de classe : k vide) */
const compStage = h => h >= 250 ? 3 : h >= 130 ? 2 : h >= 60 ? 1 : 0; // bébé, jeune (Grand ami), adulte (Ami fidèle), doré (Meilleur ami)
function compSt() { // état des compagnons (et conversion de l'ancienne version : un seul compagnon)
  const c = S.comp = S.comp || {};
  if (!c.own) { c.own = {}; if (c.sp) { c.keep = {h: +c.h || 0, ...(c.n ? {n: c.n} : {})}; } delete c.sp; delete c.n; delete c.h; }
  // créatures retirées (anciennes images) : le compagnon redevient un œuf à choisir, en gardant ses cœurs et son nom
  /* 28 déc. 2026 : une espèce inconnue éclose depuis cette date n'est pas une créature retirée, c'est un familier ajouté par une version PLUS RÉCENTE que celle de cet appareil
     (2e téléphone pas encore à jour, retour en arrière). On ne le détruit plus : il attend dans c.later, avec ses cœurs et son nom, et revient dès que la version le connaît. */
  Object.keys(c.own).forEach(k => { if (!COMP[k]) { const o = c.own[k] || {};
    if (String(o.at || '') >= '2026-12-28') { (c.later = c.later || {})[k] = o; if (c.act === k) c.back = k; }
    else if (k === c.act || !c.keep) c.keep = {h: Math.max(+o.h || 0, (c.keep || {}).h || 0), ...(o.n ? {n: o.n} : {})};
    delete c.own[k]; if (c.act === k) c.act = ''; } });
  if (c.later) { Object.keys(c.later).forEach(k => { if (COMP[k]) { if (!c.own[k]) c.own[k] = c.later[k]; delete c.later[k]; if (c.back === k) { c.act = k; delete c.back; } } }); if (!Object.keys(c.later).length) { delete c.later; delete c.back; } }
  if (!c.act && c.back) c.act = Object.keys(c.own)[0] || '';   /* en attendant son retour, un autre familier prend la place */
  /* 12.106.0 : remise à zéro des familiers (décision du propriétaire) : une fois, chaque joueur perd ses familiers normaux et reçoit un œuf mystère.
     Les familiers secrets (COMP[k].egg) restent tels quels. Le prochain familier éclos reprend le niveau, l'éveil et les cœurs du meilleur familier retiré (c.carry). */
  if (!c.rz) { c.rz = 1;
    const gone = Object.keys(c.own).filter(k => !(COMP[k] && COMP[k].egg));
    if (gone.length) { let F = {}; try { RuneliftV2.famOf(S); F = (S.familiars && S.familiars.list) || {}; } catch (e) {}
      const best = {xp: 0, ev: 0, h: 0}; gone.forEach(k => { const f = F[k] || {}; if ((+f.xp || 0) >= best.xp) { best.xp = +f.xp || 0; best.ev = Math.max(0, Math.min(2, +f.ev || 0)); } best.h = Math.max(best.h, +c.own[k].h || 0); });
      gone.forEach(k => { delete c.own[k]; delete F[k]; });
      c.carry = best; if (Object.keys(c.own).length) c.eggs = Math.max(1, +c.eggs || 0); /* sans familier secret, l'œuf est le « premier œuf » : pas besoin d'en compter un */ delete S.famDup; } }
  if (c.act && !c.own[c.act]) c.act = Object.keys(c.own)[0] || '';
  /* cœurs qui attendaient une caresse (ancienne règle) : donnés tout de suite, 1 cœur = 2 XP */
  for (const k of Object.keys(c.own)) { const me = c.own[k]; if (me && me.pd != null) { const n = Math.max(0, +me.pd || 0); delete me.pd; if (n) { me.h = (+me.h || 0) + n; try { RuneliftV2.famSync(S); S.familiars.list[k].xp += 2 * n; RuneliftV2.famSync(S); } catch (e) {} } } }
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
  const D = COMP[sp], h = amiH(sp), st = famForm(sp), s2 = Math.min(st, 2); /* h = cœurs d'amitié de CE familier ; st = forme (éveil partagé, puis dorée par l'amitié) */
  const base = T(D.n[s2][0], D.n[s2][1]) + (st === 3 ? compGold(D) : '');
  const mood = compRaidMood();
  return {sp, st, L, h, img: compPic(sp, s2), base, name: me.n || base, col: D.c, mood, gap, ready: false, key: st + ':' + sp};
}
const compSync = hu => compOf(hu);
/* ---------- Lien avec le compagnon (cœurs) : chaque compagnon a les siens, ils ne baissent jamais, max 10 cœurs par jour ---------- */
const compOn = () => COMP_LIVE || !!S.settings.lab; // mode test : ton vrai compagnon est visible pour toi seulement
var BOND = [[0, ['Nouveau compagnon', 'New companion'], ['Le début de votre aventure.', 'The start of your adventure.']],
  [20, ['Ami', 'Friend'], ['Il te confie de nouvelles phrases quand tu le caresses.', 'It shares new lines when you pet it.']],
  [60, ['Grand ami', 'Great friend'], ['Une lueur l’entoure.', 'A glow surrounds it.']],
  [130, ['Ami fidèle', 'Loyal friend'], ['Il fait une pirouette de joie après une caresse.', 'It does a happy flip after being petted.']],
  [250, ['Meilleur ami', 'Best friend'], ['Sa forme dorée, dès qu’il est adulte.', 'Its golden form, once it is an adult.']]];
var BOND_SRC = {wo: [3, 1, ['Séance', 'Workout']], pr: [1, 2, ['Record', 'Record']], q: [2, 1, ['Quête du jour', 'Daily quest']], cd: [2, 1, ['Cardio', 'Cardio']], st: [2, 1, ['Étirements', 'Stretching']], }; // 9.191 : les cœurs viennent seulement des séances terminées (caresser donne les cœurs gagnés, sans en ajouter)
var BOND_DAY = 10;
const bondH = () => { const c = compSt(), me = c.own[c.act]; return me ? famHearts(c.act) : 0; };
/* Amitié : propre à chaque familier (S.comp.own[k].h), que du décor (BOND). Niveau et éveil : partagés (S.familiars), eux seuls comptent au combat et pour les cadeaux. */
const amiH = sp => { const me = (compSt().own || {})[sp]; return me ? Math.max(0, +me.h || 0) : 0; };
const amiLv = sp => bondLv(amiH(sp));
function famFormMax(sp) { try { const f = RuneliftV2.famOf(S, sp); if (!f) return 0; return f.ev >= 2 && amiH(sp) >= 250 ? 3 : Math.min(2, f.ev); } catch (e) { return 0; } } /* 0 bébé, 1 jeune, 2 adulte, 3 doré */
/* Au niveau maximal, le joueur choisit la forme de chaque familier (own[k].f, absent = la plus grande) : que l'apparence, la force vient de famForce */
const famFormLibre = sp => famForce(sp) >= 3;
function famForm(sp) { const mx = famFormMax(sp), me = (compSt().own || {})[sp]; return me && Number.isInteger(me.f) && me.f >= 0 && me.f <= mx && famFormLibre(sp) ? me.f : mx; }
function famFormSet(sp, i) { const me = compSt().own[sp], mx = famFormMax(sp); if (!me || !famFormLibre(sp) || !(i >= 0 && i <= mx)) return false; if (i === mx) delete me.f; else me.f = i; save(); return true; }
function famForce(sp) { try { const f = RuneliftV2.famOf(S, sp); return f ? RuneliftV2.famStageOf(f) : 0; } catch (e) { return 0; } } /* force de la Parade : 0 à 3 (3 = niveau 30) */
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
  if (add) { bondApply(me, add); try { RuneliftV2.famAdd(S, 2 * add); } catch (e) {} } /* l'amitié et l'XP (2 par cœur) rentrent toutes seules */
  return add;
}
function bondApply(me, n) { me.h = (+me.h || 0) + n; }
/* Première caresse du jour pour chaque familier : 2 cœurs d'amitié, sans XP. Ensuite on caresse autant qu'on veut, pour le plaisir. Rend {add, up} */
function compCaress(sp) {
  const me = compSt().own[sp], day = dkey(new Date()); if (!me || me.pt === day) return {add: 0, up: 0};
  const lv0 = amiLv(sp); me.pt = day; bondApply(me, 2); save(); const lv1 = amiLv(sp); return {add: 2, up: lv1 > lv0 ? lv1 : 0};
}
function bondRest() { // la récupération compte aussi : un jour sans séance juste après une séance donne des cœurs
  try { const c = compSt(); if (!c.act || !S.history.length) return 0; const td = dkey(new Date()), yd = dkey(new Date(Date.now() - 864e5)), dd = h => dkey(new Date(h.date));
    if (S.history.some(h => dd(h) === td) || !S.history.some(h => dd(h) === yd)) return 0; const a = bondAdd('rest'); if (a) save(); return a; } catch (e) { return 0; }
}
function compBondWorkout(h, nPr, quest) { // fin de séance : cœurs, palier, cadeau et nouvel œuf (avant le calcul de l'XP gagnée)
  const k = compOf(); if (k.st < 0) return null;
  const e0 = compSt().eggs || 0, lvB = amiLv(k.sp); let add = bondAdd('wo');
  if (nPr) add += bondAdd('pr', nPr); if (quest) add += bondAdd('q');
  if ((h.exercises || []).some(e => (e.sets || []).some(x => x.u === 'c'))) add += bondAdd('cd');
  const lvA = amiLv(k.sp), lvG = bondLv(bondH()); let gift = 0; /* le cadeau suit le niveau partagé, pas l'amitié */
  if (lvG >= 2) { const g = GOLD2.comp[lvG >= 4 ? 1 : 0]; if (giveGold('comp', dkey(new Date()), g, '')) gift = g; } // cadeau en Or (économie v2)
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
