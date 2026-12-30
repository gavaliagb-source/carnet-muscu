/* Familiers en mouvement (28 déc. 2026, demande du propriétaire) : chaque image fixe (fam/<nom>-<âge>.webp) est pliée par le code, sans nouvelle image ni morceau découpé.
   Une seule image se déforme en douceur, donc rien n'est caché derrière et rien ne peut apparaître en double.
   RIG[nom][âge - 1] = {h: la tête (ou le haut du corps), m: ampleur de la tête, l: les parties libres, a: les parties posées sur le corps}, tout en fraction de l'image :
     h = [pivot x, y, centre x, y, longueur de la transition, demi-largeur, rayon au-delà duquel rien ne suit (0 = aucun), hauteur où commencent les pattes, qui ne suivent pas] ;
     c = [x, y, x, y] : une ligne, de gauche à droite ; ce qui est au-dessus ne suit pas la tête (théière de l'Infusette) ;
     l = [attache x, y, bout x, y, ampleur, retard du bout (0 = rigide), tours par cycle] : queue, aile, antenne, tentacule… Le code part du bout et remonte DANS le dessin jusqu'à l'attache :
         une patte voisine n'en fait jamais partie, même collée à côté. La partie est dessinée à part, derrière le corps ;
     a = [racine x, y, bout x, y, demi-largeur, ampleur, retard, tours, bord net] : zone souple, pour ce qui est posé sur le corps (écharpe, lanterne) ou les tentacules en bouquet.
   bake() prépare un petit film (FN poses au repos, FA pour un coup) par familier et par âge, quelques millisecondes à la fois ; draw() le joue. */
const FamMove = (() => {
  const RIG = {
    renuit: [{h: [0.42, 0.58, 0.42, 0.35, 0.2, 0.4], l: [[0.72, 0.8, 0.85, 0.63, 0.035, 1.5, 1]]},
      {h: [0.3, 0.55, 0.3, 0.28, 0.17, 0.24], l: [[0.7, 0.52, 0.84, 0.26, 0.042, 1.6, 1]]},
      {h: [0.3, 0.43, 0.24, 0.2, 0.12, 0.26], l: [[0.68, 0.52, 0.92, 0.68, 0.036, 1.8, 1]]}],
    follet: [{h: [0.5, 0.85, 0.5, 0.4, 0.55, 0.7]},
      {h: [0.5, 0.85, 0.5, 0.4, 0.55, 0.7], l: [[0.5, 0.4, 0.7, 0.12, 0.045, 2, 2]]},
      {h: [0.5, 0.85, 0.5, 0.4, 0.55, 0.7], m: 0.8, l: [[0.5, 0.42, 0.62, 0.12, 0.04, 2, 2]], a: [[0.55, 0.72, 0.57, 0.9, 0.08, 0.025, 0, 1]]}],
    mousselin: [{h: [0.5, 0.85, 0.5, 0.4, 0.55, 0.7], l: [[0.42, 0.3, 0.4, 0.18, 0.02, 0.5, 1]]},
      {h: [0.5, 0.85, 0.5, 0.4, 0.55, 0.7], l: [[0.42, 0.31, 0.41, 0.18, 0.02, 0.5, 1]]},
      {h: [0.5, 0.85, 0.5, 0.4, 0.55, 0.7], m: 0.8, l: [[0.46, 0.34, 0.47, 0.12, 0.022, 0.5, 1]]}],
    epavine: [{h: [0.5, 0.42, 0.5, 0.22, 0.05, 0.18], m: 0.35, l: [[0.35, 0.8, 0.22, 0.79, 0.022, 1, 1], [0.66, 0.8, 0.78, 0.79, -0.022, 1, 1]]},
      {h: [0.5, 0.85, 0.5, 0.4, 0.55, 0.7], m: 0, l: [[0.26, 0.68, 0.08, 0.58, 0.026, 1.5, 1], [0.28, 0.76, 0.12, 0.88, 0.024, 1.5, 1], [0.79, 0.7, 0.9, 0.6, -0.024, 1.2, 1], [0.7, 0.78, 0.88, 0.84, -0.024, 1.5, 1], [0.52, 0.8, 0.64, 0.94, 0.022, 1.5, 1]]},
      {h: [0.5, 0.85, 0.5, 0.4, 0.55, 0.7], m: 0, l: [[0.22, 0.62, 0.13, 0.48, 0.024, 1.5, 1], [0.28, 0.77, 0.14, 0.87, 0.024, 1.5, 1], [0.8, 0.72, 0.88, 0.78, -0.024, 1.5, 1], [0.54, 0.78, 0.68, 0.87, 0.02, 1.5, 1], [0.29, 0.355, 0.29, 0.465, 0.011, 0, 2]]}],
    reliquaire: [{h: [0.5, 0.47, 0.5, 0.25, 0.08, 0.5], m: 0.6, l: [[0.5, 0.21, 0.5, 0.12, 0.012, 1, 3]]},
      {h: [0.5, 0.41, 0.5, 0.2, 0.06, 0.5], m: 0.6, l: [[0.45, 0.16, 0.45, 0.11, 0.012, 1, 3], [0.57, 0.2, 0.57, 0.11, 0.012, 1, 3]]},
      {h: [0.5, 0.445, 0.5, 0.2, 0.06, 0.5], m: 0.45, l: [[0.25, 0.53, 0.17, 0.6, 0.02, 1.8, 1], [0.76, 0.52, 0.82, 0.64, 0.02, 1.8, 1]]}],
    suiron: [{h: [0.5, 0.85, 0.5, 0.4, 0.55, 0.7], l: [[0.5, 0.25, 0.47, 0.13, 0.018, 2, 2]]},
      {h: [0.36, 0.53, 0.36, 0.3, 0.1, 0.22], m: 0.8, l: [[0.72, 0.6, 0.82, 0.25, 0.036, 1.4, 1], [0.55, 0.48, 0.68, 0.43, 0.02, 1.8, 2]]},
      {h: [0.35, 0.46, 0.35, 0.22, 0.09, 0.18], m: 0.8, l: [[0.74, 0.62, 0.82, 0.24, 0.034, 1.3, 1]]}],
    phalene: [{h: [0.5, 0.85, 0.5, 0.4, 0.55, 0.7], m: 0.45, l: [[0.35, 0.37, 0.26, 0.18, 0.012, 0.6, 1], [0.53, 0.37, 0.63, 0.18, -0.012, 0.6, 1], [0.65, 0.47, 0.8, 0.34, -0.022, 0, 2]]},
      {h: [0.48, 0.85, 0.48, 0.4, 0.4, 0.1], m: 0.5, l: [[0.35, 0.5, 0.09, 0.28, 0.055, 0.5, 2], [0.59, 0.5, 0.91, 0.28, -0.055, 0.5, 2]]},
      {h: [0.5, 0.75, 0.5, 0.36, 0.35, 0.05], m: 0.5, l: [[0.43, 0.46, 0.06, 0.25, 0.06, 0.5, 2], [0.57, 0.46, 0.94, 0.25, -0.06, 0.5, 2]]}],
    rouillard: [{h: [0.5, 0.85, 0.5, 0.4, 0.55, 0.7], m: 0},
      {h: [0.5, 0.74, 0.5, 0.4, 0.06, 0.34], m: 0.35, l: [[0.3, 0.68, 0.15, 0.8, 0.016, 0.5, 2], [0.73, 0.64, 0.86, 0.8, -0.016, 0.5, 2]]},
      {h: [0.5, 0.85, 0.5, 0.4, 0.55, 0.7], m: 0, l: [[0.34, 0.23, 0.17, 0.34, 0.02, 1.5, 1], [0.22, 0.68, 0.12, 0.88, 0.012, 0.5, 2], [0.8, 0.7, 0.88, 0.86, -0.012, 0.5, 2]]}],
    mangerouille: [{h: [0.6, 0.54, 0.33, 0.53, 0.1, 0.2, 0.2, 0.65], m: 0.45},
      {h: [0.45, 0.54, 0.22, 0.53, 0.08, 0.16, 0.17, 0.62], m: 0.6, l: [[0.7, 0.56, 0.94, 0.6, 0.036, 1.4, 1]]},
      {h: [0.45, 0.55, 0.22, 0.54, 0.08, 0.17, 0.18, 0.64], m: 0.6, l: [[0.72, 0.56, 0.95, 0.62, 0.036, 1.4, 1]]}],
    racinier: [{h: [0.4, 0.46, 0.38, 0.25, 0.12, 0.3], l: [[0.68, 0.5, 0.72, 0.39, 0.022, 0.8, 2]]},
      {h: [0.38, 0.46, 0.38, 0.25, 0.13, 0.27], l: [[0.67, 0.48, 0.71, 0.39, 0.02, 0.8, 2]]},
      {h: [0.37, 0.44, 0.37, 0.25, 0.13, 0.36], l: [[0.7, 0.5, 0.73, 0.42, 0.018, 0.8, 2]]}],
    meduse: [{h: [0.5, 0.85, 0.5, 0.4, 0.55, 0.7], m: 0.7, a: [[0.5, 0.5, 0.5, 0.8, 0.22, 0.038, 2.6, 1]]},
      {h: [0.5, 0.85, 0.5, 0.4, 0.55, 0.7], m: 0.7, a: [[0.5, 0.46, 0.5, 0.9, 0.26, 0.042, 3, 1]]},
      {h: [0.5, 0.85, 0.5, 0.4, 0.55, 0.7], m: 0.7, a: [[0.5, 0.48, 0.5, 0.9, 0.3, 0.042, 3, 1]]}],
    larve: [{h: [0.64, 0.52, 0.25, 0.52, 0.14, 0.4, 0, 0.64], m: 0.42},
      {h: [0.64, 0.55, 0.25, 0.55, 0.14, 0.4, 0, 0.66], m: 0.42, l: [[0.27, 0.37, 0.18, 0.26, 0.012, 0.5, 1], [0.415, 0.315, 0.46, 0.24, -0.012, 0.5, 1]]},
      {h: [0.55, 0.7, 0.6, 0.3, 0.4, 0.4], l: [[0.3, 0.76, 0.06, 0.82, 0.022, 1.2, 1], [0.585, 0.155, 0.6, 0.09, 0.018, 0.8, 2], [0.69, 0.22, 0.77, 0.13, -0.018, 0.8, 2]]}],
    lutin: [{h: [0.5, 0.85, 0.5, 0.4, 0.55, 0.7]},
      {h: [0.5, 0.85, 0.5, 0.4, 0.55, 0.7], l: [[0.8, 0.56, 0.91, 0.49, 0.022, 0, 2]]},
      {h: [0.42, 0.42, 0.42, 0.22, 0.12, 0.2], m: 0.8, l: [[0.55, 0.72, 0.9, 0.78, 0.034, 2, 1], [0.48, 0.78, 0.7, 0.95, 0.026, 2, 1], [0.18, 0.585, 0.18, 0.76, 0.018, 0, 1]]}],
    globelin: [{h: [0.5, 0.85, 0.5, 0.4, 0.55, 0.7], m: 0, l: [[0.22, 0.44, 0.14, 0.36, 0.014, 0.5, 1]], a: [[0.37, 0.44, 0.5, 0.38, 0.035, -0.012, 0.5, 1, 0.02]]},
      {h: [0.5, 0.85, 0.5, 0.4, 0.55, 0.7], m: 0, l: [[0.25, 0.27, 0.16, 0.16, 0.022, 0.8, 2], [0.34, 0.27, 0.35, 0.14, -0.022, 0.8, 2]], a: [[0.375, 0.64, 0.38, 0.78, 0.05, 0.016, 0.8, 1]]},
      {h: [0.5, 0.85, 0.5, 0.4, 0.55, 0.7], m: 0, l: [[0.19, 0.28, 0.15, 0.1, 0.018, 0.8, 1], [0.25, 0.28, 0.35, 0.1, -0.018, 0.8, 1]], a: [[0.285, 0.67, 0.29, 0.84, 0.05, 0.016, 0.8, 1]]}],
    infusette: [{h: [0.56, 0.6, 0.28, 0.5, 0.1, 0.26, 0.23, 0.72], c: [0.36, 0.23, 0.77, 0.6], m: 0.45},
      {h: [0.56, 0.6, 0.28, 0.5, 0.1, 0.26, 0.23, 0.72], c: [0.36, 0.23, 0.77, 0.6], m: 0.45, l: [[0.84, 0.29, 0.86, 0.14, 0.028, 3, 2]]},
      {h: [0.52, 0.6, 0.25, 0.53, 0.1, 0.18, 0.21], c: [0.22, 0.27, 0.72, 0.59], m: 0.5, l: [[0.86, 0.23, 0.86, 0.06, 0.028, 3, 2]]}],
    vitrelle: [{h: [0.5, 0.65, 0.5, 0.35, 0.17, 0.24], m: 0.8, l: [[0.32, 0.56, 0.07, 0.48, 0.05, 0.4, 3], [0.71, 0.56, 0.93, 0.48, -0.05, 0.4, 3]]},
      {h: [0.5, 0.57, 0.5, 0.3, 0.11, 0.2], m: 0.8, l: [[0.37, 0.53, 0.05, 0.5, 0.055, 0.4, 2], [0.65, 0.53, 0.95, 0.5, -0.055, 0.4, 2]]},
      {h: [0.52, 0.49, 0.52, 0.25, 0.08, 0.17], m: 0.8, l: [[0.41, 0.5, 0.04, 0.48, 0.055, 0.4, 2], [0.63, 0.5, 0.95, 0.48, -0.055, 0.4, 2]]}],
    filandre: [{h: [0.68, 0.62, 0.38, 0.42, 0.12, 0.3, 0.27, 0.68], m: 0.45},
      {h: [0.62, 0.56, 0.38, 0.42, 0.1, 0.2, 0.2, 0.6], m: 0.6, l: [[0.3, 0.6, 0.14, 0.72, 0.016, 0.5, 2], [0.75, 0.6, 0.86, 0.72, -0.016, 0.5, 2]]},
      {h: [0.4, 0.62, 0.67, 0.41, 0.11, 0.24, 0.21, 0.68], m: 0.6, l: [[0.28, 0.66, 0.14, 0.78, 0.014, 0.5, 2], [0.78, 0.66, 0.89, 0.77, -0.014, 0.5, 2]]}],
    cirelle: [{h: [0.58, 0.54, 0.3, 0.44, 0.1, 0.2, 0.21, 0.7], m: 0.55, l: [[0.72, 0.7, 0.9, 0.65, 0.042, 1.5, 1], [0.59, 0.28, 0.59, 0.19, 0.012, 1, 3]]},
      {h: [0.45, 0.54, 0.25, 0.48, 0.09, 0.16, 0.17], m: 0.55, l: [[0.72, 0.62, 0.87, 0.4, 0.045, 1.6, 1], [0.58, 0.31, 0.58, 0.22, 0.012, 1, 3]]},
      {h: [0.4, 0.51, 0.2, 0.45, 0.09, 0.13, 0.15], m: 0.6, l: [[0.87, 0.6, 0.72, 0.86, 0.018, 1, 1], [0.52, 0.29, 0.52, 0.2, 0.012, 1, 3]]}],
    plumencre: [{h: [0.5, 0.85, 0.5, 0.4, 0.55, 0.7], l: [[0.3, 0.6, 0.14, 0.62, 0.025, 0.4, 2]]},
      {h: [0.52, 0.48, 0.52, 0.27, 0.1, 0.17], l: [[0.38, 0.5, 0.08, 0.3, 0.055, 0.5, 2], [0.68, 0.5, 0.92, 0.34, -0.055, 0.5, 2], [0.36, 0.72, 0.16, 0.77, 0.02, 0.8, 1]]},
      {h: [0.55, 0.45, 0.55, 0.27, 0.08, 0.11], l: [[0.44, 0.5, 0.1, 0.12, 0.036, 0.5, 2], [0.71, 0.43, 0.9, 0.14, -0.036, 0.5, 2], [0.42, 0.76, 0.1, 0.84, 0.026, 1.4, 1]]}],
    tictac: [{h: [0.5, 0.53, 0.5, 0.3, 0.14, 0.4], l: [[0.78, 0.84, 0.88, 0.88, 0.026, 1.2, 1]]},
      {h: [0.5, 0.53, 0.5, 0.3, 0.14, 0.4], l: [[0.76, 0.84, 0.88, 0.88, 0.026, 1.2, 1]]},
      {h: [0.46, 0.435, 0.46, 0.22, 0.06, 0.32], m: 0.6, l: [[0.76, 0.8, 0.85, 0.37, 0.028, 1.2, 1]]}],
    /* 30 déc. 2026 : les vingt autres. Le corps respire ; les queues bien détachées bougent à part */
    lanterelle: [{h: [0.5, 0.85, 0.5, 0.4, 0.55, 0.7], m: 0.8},
      {h: [0.5, 0.85, 0.5, 0.4, 0.55, 0.7], m: 0.8},
      {h: [0.5, 0.85, 0.5, 0.4, 0.55, 0.7], m: 0.8}],
    tambourin: [{h: [0.5, 0.85, 0.5, 0.4, 0.55, 0.7], m: 0.8},
      {h: [0.5, 0.85, 0.5, 0.4, 0.55, 0.7], m: 0.8},
      {h: [0.5, 0.85, 0.5, 0.4, 0.55, 0.7], m: 0.8}],
    sablette: [{h: [0.5, 0.85, 0.5, 0.4, 0.55, 0.7], m: 0.8, l: [[0.78, 0.72, 0.9, 0.55, 0.026, 1.4, 1]]},
      {h: [0.5, 0.85, 0.5, 0.4, 0.55, 0.7], m: 0.8, l: [[0.64, 0.8, 0.82, 0.93, 0.028, 1.4, 1]]},
      {h: [0.5, 0.85, 0.5, 0.4, 0.55, 0.7], m: 0.5, l: [[0.65, 0.8, 0.83, 0.93, 0.028, 1.4, 1]]}],
    souffletine: [{h: [0.5, 0.85, 0.5, 0.4, 0.55, 0.7], m: 0.8},
      {h: [0.5, 0.85, 0.5, 0.4, 0.55, 0.7], m: 0.8},
      {h: [0.5, 0.85, 0.5, 0.4, 0.55, 0.7], m: 0.8}],
    crochelet: [{h: [0.5, 0.85, 0.5, 0.4, 0.55, 0.7], m: 0.8, l: [[0.72, 0.82, 0.88, 0.79, 0.026, 1.4, 1]]},
      {h: [0.5, 0.85, 0.5, 0.4, 0.55, 0.7], m: 0.8, l: [[0.7, 0.74, 0.9, 0.46, 0.034, 1.4, 1]]},
      {h: [0.5, 0.85, 0.5, 0.4, 0.55, 0.7], m: 0.5, l: [[0.65, 0.78, 0.92, 0.85, 0.028, 1.4, 1]]}],
    arrosin: [{h: [0.5, 0.85, 0.5, 0.4, 0.55, 0.7], m: 0.8, l: [[0.66, 0.62, 0.86, 0.48, 0.03, 1.4, 1]]},
      {h: [0.5, 0.85, 0.5, 0.4, 0.55, 0.7], m: 0.8, l: [[0.74, 0.6, 0.93, 0.38, 0.03, 1.4, 1]]},
      {h: [0.5, 0.85, 0.5, 0.4, 0.55, 0.7], m: 0.8, l: [[0.67, 0.42, 0.9, 0.36, 0.026, 1.4, 1]]}],
    fournelot: [{h: [0.5, 0.85, 0.5, 0.4, 0.55, 0.7], m: 0.8},
      {h: [0.5, 0.85, 0.5, 0.4, 0.55, 0.7], m: 0.8},
      {h: [0.5, 0.85, 0.5, 0.4, 0.55, 0.7], m: 0.8}],
    givrelin: [{h: [0.5, 0.85, 0.5, 0.4, 0.55, 0.7], m: 0.8},
      {h: [0.5, 0.85, 0.5, 0.4, 0.55, 0.7], m: 0.8},
      {h: [0.5, 0.85, 0.5, 0.4, 0.55, 0.7], m: 0.8}],
    ventelin: [{h: [0.5, 0.85, 0.5, 0.4, 0.55, 0.7], m: 0.8, l: [[0.74, 0.68, 0.9, 0.56, 0.034, 1.4, 1]]},
      {h: [0.5, 0.85, 0.5, 0.4, 0.55, 0.7], m: 0.8, l: [[0.7, 0.72, 0.93, 0.78, 0.034, 1.4, 1]]},
      {h: [0.5, 0.85, 0.5, 0.4, 0.55, 0.7], m: 0.8, l: [[0.58, 0.82, 0.9, 0.72, 0.034, 1.4, 1]]}],
    parchelin: [{h: [0.5, 0.85, 0.5, 0.4, 0.55, 0.7], m: 0.8},
      {h: [0.5, 0.85, 0.5, 0.4, 0.55, 0.7], m: 0.8},
      {h: [0.5, 0.85, 0.5, 0.4, 0.55, 0.7], m: 0.8}],
    bourdelle: [{h: [0.5, 0.85, 0.5, 0.4, 0.55, 0.7], m: 0.8},
      {h: [0.5, 0.85, 0.5, 0.4, 0.55, 0.7], m: 0.8},
      {h: [0.5, 0.85, 0.5, 0.4, 0.55, 0.7], m: 0.8}],
    enclumot: [{h: [0.5, 0.85, 0.5, 0.4, 0.55, 0.7], m: 0.8},
      {h: [0.5, 0.85, 0.5, 0.4, 0.55, 0.7], m: 0.8},
      {h: [0.5, 0.85, 0.5, 0.4, 0.55, 0.7], m: 0.5}],
    harpelune: [{h: [0.5, 0.85, 0.5, 0.4, 0.55, 0.7], m: 0.8},
      {h: [0.5, 0.85, 0.5, 0.4, 0.55, 0.7], m: 0.8},
      {h: [0.5, 0.85, 0.5, 0.4, 0.55, 0.7], m: 0.5, l: [[0.7, 0.5, 0.9, 0.3, 0.028, 1.4, 1]]}],
    pliselle: [{h: [0.5, 0.85, 0.5, 0.4, 0.55, 0.7], m: 0.8},
      {h: [0.5, 0.85, 0.5, 0.4, 0.55, 0.7], m: 0.8},
      {h: [0.5, 0.85, 0.5, 0.4, 0.55, 0.7], m: 0.8}],
    taupelune: [{h: [0.5, 0.85, 0.5, 0.4, 0.55, 0.7], m: 0.8},
      {h: [0.5, 0.85, 0.5, 0.4, 0.55, 0.7], m: 0.8},
      {h: [0.5, 0.85, 0.5, 0.4, 0.55, 0.7], m: 0.8}],
    alambiquet: [{h: [0.5, 0.85, 0.5, 0.4, 0.55, 0.7], m: 0.8, l: [[0.7, 0.75, 0.84, 0.67, 0.03, 1.4, 1]]},
      {h: [0.5, 0.85, 0.5, 0.4, 0.55, 0.7], m: 0.8, l: [[0.72, 0.76, 0.87, 0.5, 0.036, 1.4, 1]]},
      {h: [0.5, 0.85, 0.5, 0.4, 0.55, 0.7], m: 0.8, l: [[0.72, 0.78, 0.88, 0.53, 0.036, 1.4, 1]]}],
    nacrelle: [{h: [0.5, 0.85, 0.5, 0.4, 0.55, 0.7], m: 0.8, l: [[0.71, 0.42, 0.85, 0.32, 0.03, 1.4, 1]]},
      {h: [0.5, 0.85, 0.5, 0.4, 0.55, 0.7], m: 0.8, l: [[0.76, 0.42, 0.93, 0.4, 0.034, 1.4, 1]]},
      {h: [0.5, 0.85, 0.5, 0.4, 0.55, 0.7], m: 0.8}],
    cardinelle: [{h: [0.5, 0.85, 0.5, 0.4, 0.55, 0.7], m: 0.8},
      {h: [0.5, 0.85, 0.5, 0.4, 0.55, 0.7], m: 0.8},
      {h: [0.5, 0.85, 0.5, 0.4, 0.55, 0.7], m: 0.8}],
    miroitin: [{h: [0.5, 0.85, 0.5, 0.4, 0.55, 0.7], m: 0.8},
      {h: [0.5, 0.85, 0.5, 0.4, 0.55, 0.7], m: 0.8},
      {h: [0.5, 0.85, 0.5, 0.4, 0.55, 0.7], m: 0.8}],
    pigmente: [{h: [0.5, 0.85, 0.5, 0.4, 0.55, 0.7], m: 0.8, l: [[0.66, 0.8, 0.84, 0.62, 0.024, 1.4, 1]]},
      {h: [0.5, 0.85, 0.5, 0.4, 0.55, 0.7], m: 0.8, l: [[0.72, 0.62, 0.9, 0.42, 0.026, 1.4, 1]]},
      {h: [0.5, 0.85, 0.5, 0.4, 0.55, 0.7], m: 0.5, l: [[0.65, 0.85, 0.9, 0.5, 0.028, 1.4, 1]]}]
  };
  /* Côté où regarde chaque image (bébé, jeune, adulte) : -1 gauche, 1 droite, 0 de face. Un coup part toujours de ce côté-là ; dans la Garde, le familier se retourne vers sa cible (jamais s'il est de face). */
  const DIR = {renuit: [-1, -1, -1], follet: [0, 0, 0], mousselin: [0, 0, 0], epavine: [0, -1, -1], reliquaire: [0, 0, 0], suiron: [0, -1, -1], phalene: [-1, 0, 0], rouillard: [-1, -1, 0], mangerouille: [-1, -1, -1], racinier: [-1, -1, -1], meduse: [0, 0, 0], larve: [-1, -1, 1], lutin: [0, 1, 0], globelin: [-1, -1, -1], infusette: [-1, -1, -1], vitrelle: [0, 0, 0], filandre: [-1, -1, 1], cirelle: [-1, -1, -1], plumencre: [1, 1, 1], tictac: [-1, -1, -1],
    lanterelle: [-1, -1, -1], tambourin: [-1, -1, -1], sablette: [-1, -1, -1], souffletine: [-1, -1, -1], crochelet: [-1, -1, -1], arrosin: [-1, -1, -1], fournelot: [-1, -1, 1], givrelin: [-1, -1, -1], ventelin: [-1, -1, -1], parchelin: [-1, -1, -1], bourdelle: [-1, -1, -1], enclumot: [-1, -1, -1], harpelune: [-1, -1, -1], pliselle: [-1, 0, 0], taupelune: [-1, -1, -1], alambiquet: [-1, -1, -1], nacrelle: [-1, -1, -1], cardinelle: [-1, -1, -1], miroitin: [-1, -1, -1], pigmente: [-1, -1, -1]};
  const dir = (n, s) => (DIR[n] || [])[s - 1] || 0;
  const FN = 32, FA = 10, T = 2800, TA = 460, MAX = 32, still = (() => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } })();
  const ss = (x, k) => { x = Math.max(0, Math.min(1, x / k)); return x * x * (3 - 2 * x); };
  /* Champs de déplacement d'une image, calculés une fois : chaque pose est ensuite une simple somme pondérée. */
  function fields(R, N) { const out = []; for (let q = 0; q <= (R.a || []).length; q++) field(R, N, q, out); return out; }
  function field(R, N, part, out) {   /* part 0 = la tête, puis une partie souple à la fois : la préparation se fait par petites bouchées */
    const n = N * N, put = (vx, vy, c) => out.push({vx, vy, c}), H = R.h;
    if (!part) { const [px, py, cx, cy, f, r, lim, sol] = H, Z = R.c, zl = Z ? Math.hypot(Z[2] - Z[0], Z[3] - Z[1]) : 1, zx = Z ? (Z[2] - Z[0]) / zl : 0, zy = Z ? (Z[3] - Z[1]) / zl : 0, L = Math.hypot(cx - px, cy - py), ux = (cx - px) / L, uy = (cy - py) / L, rx = new Float32Array(n), ry = new Float32Array(n), w = new Float32Array(n);
      for (let j = 0, i = 0; j < N; j++) for (let k = 0; k < N; k++, i++) { const x = (k + 0.5) / N - px, y = (j + 0.5) / N - py, d = x * ux + y * uy; if (d <= 0) continue; const q = ss(d, f) * (1 - ss(Math.abs(y * ux - x * uy) - r, 0.12)) * (lim ? 1 - ss(Math.hypot(x + px - cx, y + py - cy) - lim, 0.1) : 1) * (sol ? 1 - ss(y + py - sol + 0.05, 0.11) : 1) * (Z ? ss(((x + px - Z[0]) * zy - (y + py - Z[1]) * zx) * -1, 0.07) : 1); w[i] = q; rx[i] = -y * q; ry[i] = x * q; }
      const z = new Float32Array(n); put(rx, ry, p => p.hr); put(w, z, p => p.hx); put(z, w, p => p.hy); }
    else { const [px, py, tx, ty, r, am, lag, tr, net] = R.a[part - 1], L = Math.hypot(tx - px, ty - py), ux = (tx - px) / L, uy = (ty - py) / L, ax = new Float32Array(n), ay = new Float32Array(n), bx = new Float32Array(n), by = new Float32Array(n);
      for (let j = 0, i = 0; j < N; j++) for (let k = 0; k < N; k++, i++) { const x = (k + 0.5) / N - px, y = (j + 0.5) / N - py, d = (x * ux + y * uy) / L; if (d <= 0) continue; const q = Math.min(1.25, d), w = Math.pow(q, 1.5) * (1 - ss(Math.abs(y * ux - x * uy) - r, net || 0.05 + r * 0.25)) * (1 - (net ? ss(d - 1, net / L) : ss(d - 1.15, 0.35))) * am; if (!w) continue; const c = w * Math.cos(lag * q), s = -w * Math.sin(lag * q); ax[i] = -uy * c; ay[i] = ux * c; bx[i] = -uy * s; by[i] = ux * s; }
      put(ax, ay, p => Math.sin(p.ph * tr) + p.wh); put(bx, by, p => Math.cos(p.ph * tr)); }
  }
  /* Le découpage se fait toujours sur un grand dessin (G x G) : en petit, l'espace entre une patte et la queue disparaît et l'une emporte l'autre. */
  const G = 256;
  /* Partie libre : distance parcourue dans le dessin depuis le bout ; ce qui est plus près du bout que l'attache en fait partie (q = 0 à l'attache, 1 au bout). */
  function* limb(src, N, [px, py, tx, ty, am, lag, tr]) {
    const n = N * N, S = N * 2, op = new Uint8Array(n), D = new Int32Array(n).fill(1e9), B = [];
    for (let j = 0, i = 0; j < N; j++) for (let k = 0; k < N; k++, i++) { const o = (j * 2 * S + k * 2) * 4; op[i] = (src[o + 3] + src[o + 7] + src[o + S * 4 + 3] + src[o + S * 4 + 7]) > 260 ? 1 : 0; }
    const near = (x, y) => { let b = -1, bd = 1e9; for (let i = 0; i < n; i++) if (op[i]) { const d = Math.hypot((i % N + 0.5) / N - x, ((i / N | 0) + 0.5) / N - y); if (d < bd) { bd = d; b = i; } } return b; };
    const run = (seed, ok, max, on) => { B.length = 0; seed.forEach(i => (B[D[i]] = B[D[i]] || []).push(i)); for (let d = 0; d < B.length && d <= max; d++) for (const i of B[d] || []) { if (D[i] !== d) continue; const x = i % N, y = i / N | 0; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { if (!a && !b || x + a < 0 || x + a >= N || y + b < 0 || y + b >= N) continue; const e = i + a + b * N, w = d + (a && b ? 7 : 5); if (w < D[e] && ok(e)) { D[e] = w; if (on) on(e, i); (B[w] = B[w] || []).push(e); } } } };
    const t = near(tx, ty), r = near(px, py); D[t] = 0; yield; run([t], e => op[e], 1e9); let g = D[r]; if (g >= 1e9) { g = 0; for (let i = 0; i < n; i++) if (D[i] < 1e9 && D[i] > g) g = D[i]; g++; }   /* flamme détachée de sa mèche : on la prend au complet */
    if (g < 10) return null; yield;
    const M = new Uint8Array(n), q = new Float32Array(n); for (let i = 0; i < n; i++) if (op[i] && D[i] < g) { M[i] = 1; q[i] = 1 - D[i] / g; }
    /* autour (bord adouci, lueur, étincelles détachées) : comme le point du dessin le plus proche, partie ou corps */
    const own = new Int8Array(n); for (let i = 0; i < n; i++) { own[i] = op[i] ? (M[i] ? 1 : 2) : 0; D[i] = op[i] ? 0 : 1e9; } const all = []; for (let i = 0; i < n; i++) if (op[i]) all.push(i); run(all, e => !op[e], 1e9, (e, i) => { own[e] = own[i]; if (own[i] === 1) q[e] = q[i]; }); for (let i = 0; i < n; i++) if (own[i] === 1) M[i] = 1; yield;
    /* même valeur prolongée un peu plus loin, pour que la partie glisse sans que son bord soit coupé */
    const v = new Float32Array(q); for (let i = 0; i < n; i++) D[i] = M[i] ? 0 : 1e9; const inn = []; for (let i = 0; i < n; i++) if (M[i]) inn.push(i); run(inn, e => !M[e], Math.round(N * 0.16) * 5, (e, i) => { v[e] = v[i]; }); yield;
    for (let p = 0; p < 3; p++) { const c = v.slice(); for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) { const i = y * N + x; v[i] = (c[i] * 4 + (c[i - 1] + c[i + 1] + c[i - N] + c[i + N]) * 2 + c[i - N - 1] + c[i - N + 1] + c[i + N - 1] + c[i + N + 1]) / 16; } }
    return {M, q, v}; }
  /* Ramène la partie trouvée à la taille N, et prépare son image (2N x 2N) */
  function part(c, src, N, [px, py, tx, ty, am, lag, tr]) {
    const S = N * 2, L = Math.hypot(tx - px, ty - py), nx = -(ty - py) / L, ny = (tx - px) / L, v = new Float32Array(N * N), M = new Uint8Array(N * N), im = new Uint8ClampedArray(src), at = k => Math.min(G - 1, k * G | 0); let x0 = N, y0 = N, x1 = 0, y1 = 0;
    for (let j = 0, i = 0; j < N; j++) for (let k = 0; k < N; k++, i++) { const x = Math.max(0, Math.min(G - 1.01, (k + 0.5) / N * G - 0.5)), y = Math.max(0, Math.min(G - 1.01, (j + 0.5) / N * G - 0.5)), a = x | 0, b = y | 0, u = x - a, w = y - b, o = b * G + a; v[i] = (c.v[o] * (1 - u) + c.v[o + 1] * u) * (1 - w) + (c.v[o + G] * (1 - u) + c.v[o + G + 1] * u) * w; if (c.M[at((j + 0.5) / N) * G + at((k + 0.5) / N)]) { M[i] = 1; if (k < x0) x0 = k; if (k > x1) x1 = k; if (j < y0) y0 = j; if (j > y1) y1 = j; } }
    for (let j = 0; j < S; j++) for (let k = 0; k < S; k++) if (!c.M[at((j + 0.5) / S) * G + at((k + 0.5) / S)]) im[(j * S + k) * 4 + 3] = 0;
    const m = Math.ceil(Math.abs(am) * N * 1.9 + N * 0.05) + 2; return {M, v, src: im, nx, ny, am, lag, tr, x0: Math.max(0, x0 - m), y0: Math.max(0, y0 - m), x1: Math.min(N - 1, x1 + m), y1: Math.min(N - 1, y1 + m)};
  }
  /* Sépare l'image : chaque partie libre a la sienne, et le corps garde le reste (plus un petit bout sous l'attache, pour qu'aucune fente ne s'ouvre). */
  function* splitter(im, N, R) {
    const S = N * 2, src = pixels(im, S), body = new Uint8ClampedArray(src), parts = [], big = (R.l || []).length ? pixels(im, G * 2) : null; yield;
    for (const l of R.l || []) { const c = yield* limb(big, G, l); if (!c) continue; yield; for (let j = 0; j < S; j++) for (let k = 0; k < S; k++) { const i = Math.min(G - 1, (j + 0.5) / S * G | 0) * G + Math.min(G - 1, (k + 0.5) / S * G | 0); if (c.M[i] && c.q[i] > 0.12) body[(j * S + k) * 4 + 3] = 0; } parts.push(part(c, src, N, l)); yield; }
    return {body, parts}; }
  function split(im, N, R) { const it = splitter(im, N, R); let e = it.next(); while (!e.done) e = it.next(); return e.value; }
  /* Pose : f = moment du cycle de repos (0 à 1) ; k = moment d'un coup (0 à 1), ou -1 */
  function pose(R, f, k, D = 0) { const a = f * Math.PI * 2, m = R.m == null ? 1 : R.m, d = k >= 0 ? Math.exp(-k * 4.2) * Math.cos(k * 9) : 0;
    return {ph: a, wh: -0.8 * d, hr: m * (0.045 * Math.sin(a) + D * 0.13 * d), hx: D * 0.024 * m * d, hy: m * (0.009 * Math.sin(2 * a + 1) + (D ? 0.016 : Math.min(0.045, R.h[4] * 0.2)) * d)}; }
  /* Plie l'image séparée K = {body, parts} vers une case N x N de g. Pour chaque point : d'où vient-il ? On cherche l'endroit q tel que q + déplacement(q) = ici (quatre approches) ;
     prendre le déplacement mesuré ici même coupait le contour des mentons. Le corps passe devant les parties libres. */
  let sumX = null, sumY = null, addX = null, addY = null, acc = null;
  function layer(src, X, Y, N, x0, y0, x1, y1) {
    const S = N * 2, C = acc;
    for (let j = y0; j <= y1; j++) for (let k = x0; k <= x1; k++) { const i = j * N + k, z = i * 4, left = 1 - C[z + 3]; if (left < 0.004) continue;
      let dx = X[i], dy = Y[i]; for (let q = 0; q < 4; q++) { const x = Math.max(0, Math.min(N - 1.01, k - dx)), y = Math.max(0, Math.min(N - 1.01, j - dy)), a = x | 0, b = y | 0, u = x - a, v = y - b, o = b * N + a, w = (1 - u) * (1 - v), w1 = u * (1 - v), w2 = (1 - u) * v, w3 = u * v; dx = X[o] * w + X[o + 1] * w1 + X[o + N] * w2 + X[o + N + 1] * w3; dy = Y[o] * w + Y[o + 1] * w1 + Y[o + N] * w2 + Y[o + N + 1] * w3; }
      const x = Math.max(0, Math.min(S - 1.01, (k + 0.5 - dx) * 2 - 0.5)), y = Math.max(0, Math.min(S - 1.01, (j + 0.5 - dy) * 2 - 0.5)), xi = x | 0, yi = y | 0, fx = x - xi, fy = y - yi, o = (yi * S + xi) * 4, p = o + S * 4;
      const f = left / 255, w0 = (1 - fx) * (1 - fy) * src[o + 3] * f, w1 = fx * (1 - fy) * src[o + 7] * f, w2 = (1 - fx) * fy * src[p + 3] * f, w3 = fx * fy * src[p + 7] * f, A = w0 + w1 + w2 + w3; if (A < 0.002) continue;
      C[z] += src[o] * w0 + src[o + 4] * w1 + src[p] * w2 + src[p + 4] * w3; C[z + 1] += src[o + 1] * w0 + src[o + 5] * w1 + src[p + 1] * w2 + src[p + 5] * w3; C[z + 2] += src[o + 2] * w0 + src[o + 6] * w1 + src[p + 2] * w2 + src[p + 6] * w3; C[z + 3] += A; }
  }
  function warp(F, p, K, N, g, x0, y0, buf) {
    const c = F.map(e => e.c(p)), D = buf.data, n = N * N; if (!sumX || sumX.length !== n) { sumX = new Float32Array(n); sumY = new Float32Array(n); addX = new Float32Array(n); addY = new Float32Array(n); acc = new Float32Array(n * 4); } const X = sumX, Y = sumY; X.fill(0); Y.fill(0); acc.fill(0);
    F.forEach((e, q) => { const a = c[q] * N; if (a) for (let i = 0; i < n; i++) { X[i] += e.vx[i] * a; Y[i] += e.vy[i] * a; } });
    layer(K.body, X, Y, N, 0, 0, N - 1, N - 1);
    for (const e of K.parts) { addX.set(X); addY.set(Y); const k = e.am * N, a = p.ph * e.tr; for (let j = e.y0; j <= e.y1; j++) for (let i = j * N + e.x0, z = j * N + e.x1; i <= z; i++) { const q = e.v[i]; if (!q) continue; const d = k * q * Math.sqrt(q) * (Math.sin(a - e.lag * q) + p.wh * Math.cos(e.lag * q * 0.5)); addX[i] += e.nx * d; addY[i] += e.ny * d; } layer(e.src, addX, addY, N, e.x0, e.y0, e.x1, e.y1); }
    for (let i = 0, z = 0; i < n; i++, z += 4) { const A = acc[z + 3]; if (A < 0.004) { D[z + 3] = 0; continue; } D[z] = acc[z] / A; D[z + 1] = acc[z + 1] / A; D[z + 2] = acc[z + 2] / A; D[z + 3] = A * 255; }
    g.putImageData(buf, x0, y0);
  }
  function pixels(im, S) { const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d', {willReadFrequently: true}); g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, S, S); return g.getImageData(0, 0, S, S).data; }
  const films = new Map(); let dead = false;
  const rig = (n, s) => RIG[n] && RIG[n][s - 1];
  /* Film prêt à jouer, ou null tant qu'il se prépare (on dessine alors l'image fixe) */
  function film(n, s, im, size) {
    if (dead || still || !im) return null; const key = n + s; let f = films.get(key);
    if (f) { f.used = performance.now(); return f.i >= FN + FA ? f : null; }
    const R = rig(n, s); if (!R) return null; const N = size;
    const t = performance.now(); if (films.size >= MAX) { let o = null; films.forEach((e, k) => { if (!o || e.used < films.get(o).used) o = k; }); if (t - films.get(o).used < 3000) return null; films.delete(o); }   /* un film encore à l'écran n'est jamais jeté : le familier de trop garde son image fixe */
    films.set(key, {n, s, R, N, i: 0, fi: 0, F: [], im, used: t}); return null;
  }
  /* À appeler une fois par image du jeu : avance la préparation pendant ms millisecondes au plus */
  function bake(ms = 4) {
    if (dead) return; const t0 = performance.now();
    try { for (const f of films.values()) while (f.i < FN + FA) {
      if (!f.src) { if (!f.cut) f.cut = splitter(f.im, f.N, f.R); const e = f.cut.next(); if (e.done) { f.src = e.value; f.cut = null; } }
      else if (f.fi <= (f.R.a || []).length) field(f.R, f.N, f.fi++, f.F);
      else if (!f.cv) { f.cv = document.createElement('canvas'); f.cv.width = f.N * 8; f.cv.height = f.N * Math.ceil((FN + FA) / 8); f.g = f.cv.getContext('2d'); f.buf = f.g.createImageData(f.N, f.N); }
      else { warp(f.F, f.i < FN ? pose(f.R, f.i / FN, -1) : pose(f.R, 0, (f.i - FN) / FA, dir(f.n, f.s)), f.src, f.N, f.g, (f.i % 8) * f.N, (f.i >> 3) * f.N, f.buf); f.i++; if (f.i >= FN + FA) f.src = f.g = f.im = null; }
      if (performance.now() - t0 > ms) return; } } catch (e) { dead = true; films.clear(); }
  }
  const clear = () => films.clear();   /* à la fin d'une partie : la mémoire est rendue */
  /* Dessine la pose du moment dans g, comme drawImage. t = temps en ms, at = début du dernier coup (ms), ph = décalage propre à ce familier (0 à 6) */
  function draw(g, f, t, at, ph, x, y, w, h) { const k = (t - at) / TA, i = k >= 0 && k < 1 ? FN + Math.min(FA - 1, (k * FA) | 0) : (((t / T + ph) % 1 + 1) % 1 * FN) | 0; g.drawImage(f.cv, (i % 8) * f.N, (i >> 3) * f.N, f.N, f.N, x, y, w, h); }
  /* Clignement : la même pose pliée depuis l'image aux yeux fermés, calculée sur demande (une par battement) */
  function blink(f, imc, t, ph) { if (!f.blk) { const c = document.createElement('canvas'); c.width = c.height = f.N; f.blk = {cv: c, g: c.getContext('2d'), src: split(imc, f.N, f.R), i: -1}; } const b = f.blk, i = (((t / T + ph) % 1 + 1) % 1 * FN) | 0; if (b.i !== i) { warp(f.F, pose(f.R, i / FN, -1), b.src, f.N, b.g, 0, 0, f.buf); b.i = i; } return b.cv; }
  /* Grand format (fiche d'un familier) : une seule image, pliée en direct dans un canevas ; toucher = un coup. Rend une fonction d'arrêt. */
  function live(cv, n, s, im, imc, ready) {
    const R = rig(n, s); if (!R) return () => {}; const N = cv.width, g = cv.getContext('2d'); let F, src, sc, buf, on = true, at = -9e9, bl = performance.now() + 1800, last = 0;
    const hit = () => { at = performance.now(); const D = dir(n, s); try { if (!still) cv.animate([{transform: 'none'}, {transform: D ? `translateX(${D * 9}%) rotate(${D * 7}deg)` : 'translateY(-6%) scale(1.06)', offset: 0.25}, {transform: 'none'}], {duration: 420, easing: 'ease-out'}); } catch (e) {} }; cv.addEventListener('pointerdown', hit);
    const step = t => { if (!on) return; if (!cv.isConnected && last) { on = false; return; }
      if (t - last > 30 && im.complete && im.naturalWidth) { try { if (!F) { F = fields(R, N); src = split(im, N, R); buf = g.createImageData(N, N); if (ready) ready(); } last = t; if (t > bl + 140) bl = t + 2200 + Math.random() * 3500; const shut = t > bl && imc && imc.complete && imc.naturalWidth; if (shut && !sc) sc = split(imc, N, R);
        const k = (t - at) / TA; if (!still || k < 1) warp(F, pose(R, still ? 0 : (t / T) % 1, k >= 0 && k < 1 ? k : -1, dir(n, s)), shut ? sc : src, N, g, 0, 0, buf); else if (!step.d) { step.d = 1; warp(F, pose(R, 0, -1), src, N, g, 0, 0, buf); } } catch (e) { on = false; return; } }
      requestAnimationFrame(step); };
    requestAnimationFrame(step); return () => { on = false; };
  }
  return {RIG, DIR, dir, film, bake, draw, blink, live, clear, warp, pixels, split, _fields: fields, _pose: pose, _films: films};
})();
