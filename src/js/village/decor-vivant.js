/* Décor vivant (26 déc. 2026) : les lieux autour du Village bougent pour de vrai.
   L'image peinte ne change pas : un <canvas> WebGL posé dessus la relit en la déformant (eau, vent) et en l'éclairant (lueurs, brume),
   fait défiler le ciel, et dessine les morceaux découpés (ailes du moulin, lanterne). Tout vient de masques rangés dans
   assets/village/lieux/vif/ (fabriqués hors du dépôt à partir des images d'origine ; voir .claude/domaines/village.md).
   Sans WebGL, avec « réduire les animations », ou si le téléphone peine : l'image fixe reste, comme avant. */

/* À augmenter chaque fois qu'une texture de assets/village/lieux/vif/ est refaite : l'appli garde ses images en cache sans les revérifier,
   seule une nouvelle adresse (?v=) fait venir la nouvelle. */
const DV_VER = 2;
/* Ce qui bouge dans chaque lieu. Les mesures sont en pixels de l'image du lieu (t = sa taille). */
const DV_LIEUX = {
  pres: {
    t: [1600, 900], atlas: [764, 344], vent: 1, brume: .5, sol: 285, pollen: 1,
    moulin: {c: [974, 164.4], r: 100, tour: 22, win: [860, 40, 230, 260], roue: [0, 0, 340, 340], fond: [342, 0, 230, 260]},
    lant: {piv: [313.5, 281], s: [283, 280, 61, 128], f: [274, 278, 79, 139], as: [574, 0, 104, 218], af: [680, 0, 79, 139], feu: [313.5, 368, 13], amp: .04},
    ciel: {h: 256, l: 1400, v: 1.5}, lune: {'winter-night': [580, 82.5, 31]},
    eau: {y: [520, 790], s: .42, hiver: .3, ondes: [[1497, 683, 5.6], [1546, 612, 7.4], [1442, 574, 9.2], [1385, 728, 8.3]]},
    pend: [701, 33, 500],
    lueurs: [[1183, 508, 46, 1, [.22, .95, .48], .17, 0]],
    vol: [1183, 388, 516, 24]
  },
  /* Bois d'Ambre : le ruisseau coule, les feuillages frémissent, l'ambre du vieil arbre respire. Le ciel, caché par les branches, ne défile pas. */
  bois: {
    t: [1344, 756], atlas: [104, 92], vent: 1, brume: .45, sol: 400, pollen: 1,
    lant: {piv: [267.2, 295], s: [249, 294, 40, 76], f: [240, 292, 58, 87], as: [0, 0, 40, 76], af: [42, 0, 58, 87], feu: [267.5, 346, 10], amp: .04},
    flux: {dir: [-.75, .66], v: 1.2, fin: .16, hiver: .35},
    lueurs: [[988, 323, 26, 1, [1, .72, .25], .11, 0], [1052, 329, 24, 1, [1, .72, .25], .11, 2.1]]
  },
  /* Vieille Carrière : la cascade tombe dans le bassin, les cristaux respirent, les nuages passent derrière les montagnes et la grue */
  carriere: {
    t: [1600, 900], atlas: [152, 180], vent: 1, brume: .45, sol: 560, pollen: 1,
    lant: {piv: [280.5, 343], s: [257, 342, 48, 103], f: [248, 340, 66, 114], as: [0, 0, 82, 175], af: [84, 0, 66, 114], feu: [281, 415, 11], amp: .04},
    ciel: {h: 288, l: 1376, v: 1.5, d: 1}, lune: {'winter-night': [197.8, 85.7, 35.5]},
    eau: {y: [690, 795], s: .6, hiver: .3, ondes: [[1405, 703, 2.7], [1425, 706, 3.5], [1300, 742, 7.6], [1385, 700, 4.3]]},
    flux: {dir: [0, 1], v: 3.2, fin: .3, f: 1.25, hiver: .2},
    lueurs: [[1005, 469, 48, 1, [.45, .75, 1], .16, 0], [1262, 264, 44, 1, [.45, .75, 1], .16, 1.7], [1330, 485, 44, 1, [.45, .75, 1], .16, 3.1]]
  },
  /* La mine : une seule image, sous terre. Le bassin frémit, des gouttes y font des ronds, les cristaux respirent, la lanterne bouge à peine. */
  mine: {
    t: [1344, 756], atlas: [144, 176], sombre: true,
    lant: {piv: [316.5, 128], s: [283, 127, 61, 160], f: [274, 125, 79, 171], as: [0, 0, 61, 160], af: [63, 0, 79, 171], feu: [316, 252, 13], amp: .04},
    eau: {y: [540, 685], s: .55, ondes: [[1000, 610, 5.2], [1120, 590, 6.8], [1210, 622, 8.4], [940, 626, 7.3]]},
    lueurs: [[1010, 365, 70, 1, [.4, .72, 1], .075, 0], [1060, 150, 55, 1, [.4, .72, 1], .075, 2.4], [1236, 420, 30, 2, [1, .62, .25], .8, 1.1], [150, 372, 60, 1, [1, .95, .8], .03, 4.2]]
  }
};

const DV_VS = 'attribute vec2 aP;varying vec2 vP;uniform vec2 uTaille;void main(){vP=vec2(aP.x*.5+.5,.5-aP.y*.5)*uTaille;gl_Position=vec4(aP,0.,1.);}';
const DV_FS = `
precision highp float;
varying vec2 vP;
uniform sampler2D uFond, uM1, uM2, uVie, uCiel, uBruit;
uniform vec2 uTaille, uAtlas;
uniform float uT, uNuit, uRafale;
uniform vec4 uForce, uMoulin, uMoulinW, uAtRoue, uAtMoulin, uAtLant, uAtLantF, uLant, uLantS, uLantF;
uniform vec4 uLu[6];
uniform vec4 uLuC[6];
uniform vec4 uEau, uFlux, uCielP, uDivers, uPend, uVol;
uniform vec3 uOnde[4];
uniform vec3 uLune;

float bruit(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return texture2D(uBruit, (i + f + 0.5) / 64.0).r; }
float fbm(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { s += a * bruit(p); p = p * 2.03 + vec2(17.1, 9.2); a *= 0.5; } return s; }
vec4 morceau(vec4 r, vec2 w) { vec2 px = clamp(r.xy + w * r.zw, r.xy + 0.5, r.xy + r.zw - 0.5); return texture2D(uVie, px / uAtlas); }
float bords(vec2 w, vec2 taille, float px) { vec2 e = min(w, 1.0 - w) * taille; return clamp(min(e.x, e.y) / px, 0.0, 1.0); }
bool dedans(vec2 w) { return w.x > 0.0 && w.y > 0.0 && w.x < 1.0 && w.y < 1.0; }

/* Une onde ronde sur l'eau, vue en perspective : (déplacement x, déplacement y, reflet) */
vec3 onde(vec2 p, vec3 o, float t) {
  if (o.z <= 0.0) return vec3(0.0);
  float tt = mod(t + o.x * 0.013, o.z);
  vec2 q = (p - o.xy) / vec2(1.0, 0.36);
  float r = length(q) + 0.001, R = 5.0 + tt * 21.0;
  float e1 = (r - R) / 3.2, e2 = (r - R * 0.62) / 2.6;   /* des carrés écrits à la main : pow() d'un nombre négatif n'est pas défini sur tous les téléphones */
  float w = exp(-e1 * e1) * exp(-tt * 0.6) * smoothstep(0.0, 0.5, tt);
  float w2 = exp(-e2 * e2) * exp(-tt * 0.75) * smoothstep(0.6, 1.2, tt) * 0.6;
  return vec3(q / r * vec2(1.0, 0.36) * (w + w2) * 2.6, w + w2);
}

void main() {
  vec2 p = vP, uv = p / uTaille;
  vec3 m1 = texture2D(uM1, uv).rgb;   /* r eau calme, g vent, b herbes suspendues ou eau qui coule */
  vec3 m2 = texture2D(uM2, uv).rgb;   /* r brume, g ce qui reçoit l'ombre des ailes, b ciel */
  float t = uT, vie = uForce.w;
  vec2 d = vec2(0.0);

  /* le vent dans les plantes : elles penchent avec la rafale et frémissent */
  float vent = m1.g * uForce.y;
  if (vent > 0.002) {
    float g = smoothstep(0.28, 0.78, fbm(vec2(p.x * 0.0032 - t * 0.21, p.y * 0.0055 + t * 0.03)));
    float osc = sin(t * 2.1 + p.x * 0.045 + p.y * 0.021) * 0.55 + sin(t * 3.7 + p.x * 0.11 - p.y * 0.03) * 0.25;
    float frem = (bruit(vec2(p.x * 0.09 + t * 1.3, p.y * 0.09 - t * 0.9)) - 0.5) * 0.5;
    float penche = (0.25 + 0.75 * g) * 0.95 + osc * (0.22 + 0.5 * g) + frem;
    d -= vent * 5.2 * vec2(penche, 0.10 * abs(penche) + 0.4 * frem);
  }
  /* les bottes d'herbes suspendues : chacune balance à son rythme */
  float pend = m1.b * uDivers.w * uForce.y;
  if (pend > 0.002) {
    float k = floor((p.x - uPend.x) / uPend.y) + (p.y > uPend.z ? 7.0 : 0.0);
    float ph = fract(sin(k * 12.9898) * 43758.5453) * 6.2832;
    float bal = sin(t * 1.85 + ph) * (0.4 + 0.6 * uRafale) + 0.22 * sin(t * 3.4 + ph * 1.7);
    d -= pend * 3.4 * vec2(bal, -0.10 * abs(bal));
  }
  /* l'eau calme : des rides plus serrées au loin, des ondes rondes, des éclats de lumière */
  float eau = m1.r * uForce.x, reflet = 0.0, pente = 0.0;
  if (eau > 0.003) {
    float s = mix(uEau.z, 1.0, clamp((p.y - uEau.x) / (uEau.y - uEau.x), 0.0, 1.0));
    float n = fbm(vec2(p.x * 0.009, p.y * 0.022 / s) + vec2(t * 0.045, -t * 0.09));
    float phe = p.y * (0.30 / s) + n * 7.0;
    float dx = sin(phe - t * 1.35) * 0.7 + sin(phe * 1.9 + p.x * 0.021 + t * 1.9) * 0.22;
    float dy = cos(phe * 0.8 + p.x * 0.017 - t * 1.05) * 0.5;
    vec3 o = onde(p, uOnde[0], t) + onde(p, uOnde[1], t) + onde(p, uOnde[2], t) + onde(p, uOnde[3], t);
    d += eau * (s * vec2(dx * 2.6, dy * 1.5) + o.xy);
    pente = dx;
    float gl = fbm(vec2(p.x * 0.03 + t * 0.10, p.y * 0.26 / s - t * 0.22));
    float gl2 = fbm(vec2(p.x * 0.011 - t * 0.03, p.y * 0.03 + 7.0));
    reflet = (smoothstep(0.60, 0.74, gl) * smoothstep(0.35, 0.6, gl2) * (0.6 + 0.4 * sin(t * 2.2 + gl * 30.0)) + o.z * 0.8) * eau;
  }
  /* l'eau qui coule (ruisseau, cascade) : elle tremble le long du courant */
  float flux = m1.b * (1.0 - uDivers.w) * uForce.z, le = 0.0, tr = 0.0;
  if (flux > 0.003) {
    le = dot(p, uFlux.xy); tr = dot(p, vec2(-uFlux.y, uFlux.x));
    d += flux * 1.3 * vec2(-uFlux.y, uFlux.x) * sin(le * 0.21 - t * uFlux.z * 5.0 + tr * 0.5);
  }

  vec2 ps = p + d;
  vec3 col = texture2D(uFond, ps / uTaille).rgb;
  /* décor repeint derrière les ailes du moulin, puis derrière la lanterne */
  if (uMoulin.z > 0.0) { vec2 w = (ps - uMoulinW.xy) / uMoulinW.zw; if (dedans(w)) col = mix(col, morceau(uAtMoulin, w).rgb, bords(w, uMoulinW.zw, 6.0)); }
  if (uLant.w > 0.5) { vec2 w = (ps - uLantF.xy) / uLantF.zw; if (dedans(w)) col = mix(col, morceau(uAtLantF, w).rgb, bords(w, uLantF.zw, 4.0)); }

  /* le ciel qui avance derrière les montagnes et les arbres */
  if (uCielP.w > 0.5 && m2.b > 0.003 && p.y < uCielP.x) {
    vec3 ci = texture2D(uCiel, vec2(fract((p.x - t * uCielP.z) / uCielP.y), p.y / uCielP.x)).rgb;
    /* la nuit, les étoiles et la lune ne glissent pas avec les nuages : ce qui brille reste à sa place */
    float fixe = uNuit * smoothstep(0.58, 0.72, dot(col, vec3(0.3, 0.59, 0.11)));
    if (uLune.z > 0.0) fixe = max(fixe, 1.0 - smoothstep(uLune.z * 1.3, uLune.z * 2.8, distance(p, uLune.xy)));
    /* w = 2 : la bande contient le vrai ciel de l'image, à sa place. On ajoute « ciel déplacé - ciel en place » : ce qui passe devant le ciel
       (cordes, branches) garde ses bords au pixel près, au départ l'image est exactement celle qui a été peinte, et tout ce qui a été retiré
       de la bande (étoiles, lune) reste à sa place sans autre règle : un nuage éclairé par la lune, lui, avance en entier */
    if (uCielP.w > 1.5) {
      vec3 c0 = texture2D(uCiel, vec2(fract(p.x / uCielP.y), p.y / uCielP.x)).rgb;
      /* la nuit, une étoile ou la lune pâlit quand un nuage clair passe devant */
      vec3 astre = max(col - c0, 0.0) * uNuit * 0.8 * smoothstep(0.26, 0.5, dot(ci, vec3(0.3, 0.59, 0.11)));
      col += (ci - c0 - astre) * m2.b * vie;
    } else col = mix(col, ci, m2.b * (1.0 - fixe) * vie);
  }

  /* lumière sur l'eau calme, écume qui file sur l'eau qui coule */
  if (eau > 0.003) {
    float clair = smoothstep(0.35, 0.75, dot(col, vec3(0.3, 0.6, 0.1)));
    col *= 1.0 + 0.05 * pente * eau;
    col += reflet * (0.35 + 0.65 * clair) * mix(vec3(0.26, 0.26, 0.23), vec3(0.14, 0.18, 0.28), uNuit);
  }
  if (flux > 0.003) {
    /* des éclats qui descendent le courant, plus vifs là où l'eau est déjà blanche d'écume */
    float f1 = bruit(vec2(tr * uFlux.w, le * 0.07 - t * uFlux.z));
    float f2 = bruit(vec2(tr * uFlux.w * 2.1 + 7.0, le * 0.15 - t * uFlux.z * 1.6));
    float f = f1 * 0.6 + f2 * 0.4, cl = smoothstep(0.3, 0.8, dot(col, vec3(0.3, 0.6, 0.1)));
    col += flux * (smoothstep(0.56, 0.9, f) * (0.10 + 0.24 * cl) - (1.0 - smoothstep(0.1, 0.44, f)) * 0.05) * mix(vec3(1.0), vec3(0.6, 0.72, 1.0), uNuit);
  }

  /* l'ombre des nuages qui passe sur le sol (de jour) */
  if (uDivers.y > 0.0 && p.y > uDivers.y) {
    float nu = fbm(vec2(p.x * 0.0017 - t * 0.013, p.y * 0.0042 + 3.0));
    col *= 1.0 - smoothstep(uDivers.y, uDivers.y + 60.0, p.y) * 0.11 * smoothstep(0.42, 0.68, nu) * vie;
  }

  /* le moulin : l'ombre des ailes sur la tour, puis la roue */
  if (uMoulin.z > 0.0) {
    vec2 q = p - uMoulin.xy; float Rm = uMoulin.z;
    if (abs(q.x) < Rm + 8.0 && abs(q.y) < Rm + 8.0) {
      float c = cos(uMoulin.w), sn = sin(uMoulin.w);
      if (m2.g > 0.01) {
        vec2 qo = q - vec2(2.6, 3.6); float om = 0.0;
        for (int i = 0; i < 4; i++) {
          vec2 e = vec2(mod(float(i), 2.0) - 0.5, floor(float(i) / 2.0) - 0.5) * 1.6;
          vec2 uo = vec2(c * (qo.x + e.x) + sn * (qo.y + e.y), -sn * (qo.x + e.x) + c * (qo.y + e.y)) / (2.0 * Rm) + 0.5;
          if (dedans(uo)) om += morceau(uAtRoue, uo).a * 0.25;
        }
        col *= 1.0 - 0.24 * om * m2.g * (1.0 - 0.5 * uNuit);
      }
      vec2 ur = vec2(c * q.x + sn * q.y, -sn * q.x + c * q.y) / (2.0 * Rm) + 0.5;
      if (dedans(ur)) { vec4 w = morceau(uAtRoue, ur); col = w.rgb + col * (1.0 - w.a); }
    }
  }

  /* la lanterne qui se balance au bout de sa chaîne */
  if (uLant.w > 0.5) {
    vec2 q = p - uLant.xy; float c = cos(uLant.z), sn = sin(uLant.z);
    vec2 w = (vec2(c * q.x + sn * q.y, -sn * q.x + c * q.y) + uLant.xy - uLantS.xy) / uLantS.zw;
    if (dedans(w)) { vec4 l = morceau(uAtLant, w); col = l.rgb + col * (1.0 - l.a); }
  }

  /* la brume qui glisse */
  if (m2.r > 0.003 && uDivers.x > 0.0) {
    float br = fbm(vec2(p.x * 0.0045 - t * 0.019, p.y * 0.016 + t * 0.006));
    col = mix(col, mix(vec3(0.94, 0.96, 0.97), vec3(0.42, 0.52, 0.72), uNuit), smoothstep(0.36, 0.76, br) * m2.r * uDivers.x * (1.0 - 0.3 * uNuit) * vie);
  }

  /* les lueurs : 1 = qui respire (puits, cristaux, ambre), 2 = flamme qui vacille */
  for (int i = 0; i < 6; i++) {
    vec4 L = uLu[i];
    if (L.z > 0.0) {
      vec2 dq = (p - L.xy) / vec2(1.0, L.w < 1.5 ? 0.7 : 1.0);
      float gq = dot(dq, dq) / (L.z * L.z), ph = uLuC[i].a;
      if (gq < 60.0) {
        float f;
        if (L.w < 1.5) f = exp(-gq * 2.0) * (0.2 + 0.28 * sin(t * 1.25 + ph) + 0.12 * sin(t * 2.9 + 1.3 + ph * 1.7) + 0.07 * sin(t * 5.3 + ph)) * (1.0 + 1.2 * uNuit);
        else f = (exp(-gq) * 0.55 + exp(-gq / 22.0) * (0.10 + 0.22 * uNuit)) * (0.24 * (bruit(vec2(t * 7.0 + ph * 9.0, 1.3 + ph)) - 0.5) + 0.05 * sin(t * 17.0 + ph) + 0.04 * sin(t * 11.3 + 2.0 + ph));
        col += uLuC[i].rgb * f * vie;
      }
    }
  }
  /* des volutes qui montent (le puits) */
  if (uVol.w > 0.0) {
    float ex = (p.x - uVol.x) / uVol.w;
    float colonne = exp(-ex * ex) * smoothstep(uVol.y, uVol.y + 82.0, p.y) * (1.0 - smoothstep(uVol.z - 20.0, uVol.z, p.y));
    if (colonne > 0.01) col += vec3(0.2, 0.85, 0.45) * colonne * smoothstep(0.48, 0.8, fbm(vec2(p.x * 0.06 + sin(t * 0.4) * 0.6, p.y * 0.04 + t * 0.55))) * (0.09 + 0.1 * uNuit) * vie;
  }
  /* du pollen dans l'air (jours de printemps et d'été) */
  if (uDivers.z > 0.0) {
    for (int i = 0; i < 12; i++) {
      float fi = float(i), vit = 0.5 + fract(fi * 0.618 + 0.31);
      vec2 b = vec2(fract(fi * 0.731 + 0.17) * uTaille.x, uTaille.y * (0.37 + fract(fi * 0.413 + 0.61) * 0.52));
      vec2 pos = b + vec2(sin(t * 0.21 * vit + fi * 1.7) * 55.0 + t * 7.0 * vit, cos(t * 0.33 * vit + fi) * 24.0 + sin(t * 0.9 + fi * 2.0) * 5.0);
      pos.x = mod(pos.x, uTaille.x);
      vec2 e = p - pos; float dd = dot(e, e);
      if (dd < 40.0) col += vec3(1.0, 0.98, 0.85) * exp(-dd / 2.4) * (0.21 + 0.21 * sin(t * (1.3 + vit) + fi * 3.0)) * uDivers.z * vie;
    }
  }
  gl_FragColor = vec4(col, 1.0);
}`;

/* Le vent d'ensemble (0 à 1), l'angle de la roue (elle va plus vite quand la rafale passe) et celui de la lanterne */
const dvRafale = t => .5 + .35 * Math.sin(.37 * t) + .15 * Math.sin(.83 * t + 1);
const dvRoue = (t, tour) => -2 * Math.PI / (tour || 22) * (.7 * t + .6 * (.5 * t - .35 / .37 * Math.cos(.37 * t) - .15 / .83 * Math.cos(.83 * t + 1)));
const dvBalance = (t, amp) => amp * (.55 * Math.sin(1.7 * t) + .25 * Math.sin(2.9 * t + 1) + .7 * (dvRafale(t) - .5));

const DVI = {cv: null, gl: null, U: null, C: null, cle: '', src: '', pret: false, charge: false, mort: false, raf: 0, dern: 0, acc: 0, t: 0, q: 1, n: 0, moy: 40, repos: 0, nuit: 0, F: null};
const dvVoulu = () => { try { return localStorage.getItem('rl-decor') !== '0'; } catch (e) { return true; } };
const dvCalme = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
/* Le bouton de la barre du lieu : couper ou remettre les animations (réglage gardé sur l'appareil) */
function dvBouton(id) {
  if ((!DV_LIEUX[id] && !(typeof DV_PIECES === 'object' && DV_PIECES[id])) || dvCalme() || DVI.mort || (!DV_LIEUX[id] && DVP.mort)) return '';   /* les lieux, et les pièces qui ont un décor vivant (decor-pieces.js) */
  const on = dvVoulu();
  return `<button class="btn sm invifb${DV_LIEUX[id] ? '' : ' dv2b'}${on ? ' primary' : ''}" data-act="in-vif" aria-pressed="${on}" aria-label="${T('Décor animé', 'Living scenery')}" title="${T('Décor animé', 'Living scenery')}">${ic('wind', 15)}</button>`;
}
function dvBascule() {
  const on = !dvVoulu();
  try { localStorage.setItem('rl-decor', on ? '1' : '0'); } catch (e) {}
  if (!on) { dvArret(true); if (typeof dv2Tout === 'function') dv2Tout(); }
  toast(on ? T('Décor animé', 'Living scenery') : T('Décor fixe', 'Still scenery'));
  render();
}

const dvImage = url => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = url; });
function dvTexture(gl, n, src, opt) {
  const tx = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, tx);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, opt && opt.pre ? 1 : 0);
  if (src && src.data) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, src.w, src.h, 0, gl.RGBA, gl.UNSIGNED_BYTE, src.data);
  else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
  const rep = opt && opt.rep ? gl.REPEAT : gl.CLAMP_TO_EDGE;
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, rep); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, rep);
  return tx;
}
/* Bruit de base : 64 x 64 valeurs tirées d'une graine fixe (le même décor pour tout le monde) */
function dvBruit() { const d = new Uint8Array(64 * 64 * 4); let s = 20261226; for (let i = 0; i < d.length; i++) { s = (s * 1664525 + 1013904223) >>> 0; d[i] = s >>> 24; } return {data: d, w: 64, h: 64}; }

/* Forces selon la saison et l'heure : l'étang gèle l'hiver, le pollen ne vole qu'aux beaux jours */
function dvForces(C, se, h) {
  const hiver = se === 'winter', nuit = h === 'night';
  return {eau: C.eau ? (hiver && C.eau.hiver != null ? C.eau.hiver : 1) : 0, vent: (C.vent || 0) * (hiver ? .55 : 1), flux: C.flux ? (C.flux.f || 1) * (hiver && C.flux.hiver != null ? C.flux.hiver : 1) : 0,
    pollen: C.pollen && !nuit && (se === 'summer' || se === 'spring') ? 1 : 0, sol: nuit ? 0 : (C.sol || 0), nuit: nuit || C.sombre ? 1 : 0};
}

async function dvPrepare(C, img, lieu, se, h) {
  const cv = document.createElement('canvas'); cv.className = 'invif'; cv.setAttribute('aria-hidden', 'true');
  let gl = null;
  try { gl = cv.getContext('webgl', {alpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'low-power'}); } catch (e) {}
  if (!gl) { DVI.mort = true; return false; }
  const hp = gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT);
  const tmax = gl.getParameter(gl.MAX_TEXTURE_SIZE);
  if (!hp || !hp.precision || tmax < 2048) { DVI.mort = true; return false; }
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null; };
  const vs = sh(gl.VERTEX_SHADER, DV_VS), fs = sh(gl.FRAGMENT_SHADER, DV_FS), pr = gl.createProgram();
  if (!vs || !fs) { DVI.mort = true; return false; }
  gl.attachShader(pr, vs); gl.attachShader(pr, fs); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { DVI.mort = true; return false; }
  gl.useProgram(pr);
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const aP = gl.getAttribLocation(pr, 'aP'); gl.enableVertexAttribArray(aP); gl.vertexAttribPointer(aP, 2, gl.FLOAT, false, 0, 0);
  const base = 'assets/village/lieux/vif/' + lieu, nom = base + (se ? '-' + se : ''), nomH = nom + (h ? '-' + h : '');
  try { if (!img.complete || !img.naturalWidth) await img.decode(); } catch (e) { return false; }
  const q = '.webp?v=' + DV_VER;
  const [i1, i2, ia, ic2] = await Promise.all([dvImage(base + '-m1' + q), dvImage(nom + '-m2' + q), C.atlas ? dvImage(nomH + '-a' + q) : null, C.ciel ? dvImage(nomH + '-c' + q) : null]);
  if (!i1 || !i2 || (C.atlas && !ia) || (C.ciel && !ic2)) return false;
  const vide = {data: new Uint8Array(4), w: 1, h: 1}, U = n => gl.getUniformLocation(pr, n);
  const ciel = C.ciel && ic2 && ic2.width <= tmax ? C.ciel : null;   /* une bande plus large que ce que la puce accepte : le ciel reste celui de l'image */
  try {
    dvTexture(gl, 0, img); dvTexture(gl, 1, i1); dvTexture(gl, 2, i2); dvTexture(gl, 3, ia || vide, {pre: 1}); dvTexture(gl, 4, ciel ? ic2 : vide); dvTexture(gl, 5, dvBruit(), {rep: 1});
  } catch (e) { return false; }
  ['uFond', 'uM1', 'uM2', 'uVie', 'uCiel', 'uBruit'].forEach((n, i) => gl.uniform1i(U(n), i));
  const F = dvForces(C, se, h), M = C.moulin, L = C.lant, A = C.atlas || [1, 1], v4 = (n, a) => gl.uniform4f(U(n), a[0], a[1], a[2], a[3]);
  gl.uniform2f(U('uTaille'), C.t[0], C.t[1]); gl.uniform2f(U('uAtlas'), A[0], A[1]); gl.uniform1f(U('uNuit'), F.nuit);
  v4('uForce', [F.eau, F.vent, F.flux, 1]);
  v4('uMoulin', M ? [M.c[0], M.c[1], M.r, 0] : [0, 0, 0, 0]); v4('uMoulinW', M ? M.win : [0, 0, 1, 1]); v4('uAtRoue', M ? M.roue : [0, 0, 1, 1]); v4('uAtMoulin', M ? M.fond : [0, 0, 1, 1]);
  v4('uLant', L ? [L.piv[0], L.piv[1], 0, 1] : [0, 0, 0, 0]); v4('uLantS', L ? L.s : [0, 0, 1, 1]); v4('uLantF', L ? L.f : [0, 0, 1, 1]); v4('uAtLant', L ? L.as : [0, 0, 1, 1]); v4('uAtLantF', L ? L.af : [0, 0, 1, 1]);
  const E = C.eau; v4('uEau', E ? [E.y[0], E.y[1], E.s, 0] : [0, 1, 1, 0]);
  const on = new Float32Array(12); ((E && E.ondes) || []).slice(0, 4).forEach((o, i) => on.set(o, i * 3)); gl.uniform3fv(U('uOnde[0]'), on);
  const X = C.flux; v4('uFlux', X ? [X.dir[0], X.dir[1], X.v, X.fin] : [0, 1, 0, 1]);
  const K = ciel; v4('uCielP', K ? [K.h, K.l, K.v, K.d ? 2 : 1] : [1, 1, 0, 0]);
  const lune = (C.lune || {})[se + '-' + h] || [0, 0, 0]; gl.uniform3f(U('uLune'), lune[0], lune[1], lune[2]);
  v4('uDivers', [C.brume || 0, F.sol, F.pollen, C.pend ? 1 : 0]); v4('uPend', C.pend ? [C.pend[0], C.pend[1], C.pend[2], 0] : [0, 1, 0, 0]); v4('uVol', C.vol || [0, 0, 0, 0]);
  /* lueurs : [x, y, rayon, type, couleur, force, phase] ; la flamme de la lanterne vient en dernier et suit son balancement */
  const lu = (C.lueurs || []).slice(0, L && L.feu ? 5 : 6).map(l => l.slice());
  if (L && L.feu) lu.push([L.feu[0], L.feu[1], L.feu[2], 2, [1, .7, .3], 1, 0]);
  const a = new Float32Array(24), b = new Float32Array(24);
  lu.forEach((l, i) => { a.set([l[0], l[1], l[2], l[3]], i * 4); b.set([l[4][0] * l[5], l[4][1] * l[5], l[4][2] * l[5], l[6] || 0], i * 4); });
  gl.uniform4fv(U('uLuC[0]'), b);
  gl.enable(gl.SCISSOR_TEST);
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); if (DVI.cv === cv) dvArret(true); });
  Object.assign(DVI, {cv, gl, C, F, U: {t: U('uT'), raf: U('uRafale'), moulin: U('uMoulin'), lant: U('uLant'), lu: U('uLu[0]')}, lu: a, iLant: L && L.feu ? lu.length - 1 : -1, q: DVI.lent ? .75 : 1, n: 0, moy: 40});
  return true;
}

/* Appelé après chaque rendu d'un lieu : pose (ou repose) le canvas sur l'image, ou l'enlève si le décor doit rester fixe */
function decorVif(id) {
  const pan = document.querySelector('#app .inpan'), img = pan && pan.querySelector(':scope > img'), C = DV_LIEUX[id], src = img ? img.getAttribute('src') || '' : '';
  const m = /lieux\/([a-z]+)(?:-([a-z]+)-(day|night))?\.webp$/.exec(src);
  if (!pan || !C || !m || DVI.mort || dvCalme() || !dvVoulu()) { dvArret(false); if (DVI.cv) dvRepos(); return; }
  if (DVI.src === src && DVI.pret && DVI.cv) { if (DVI.cv.parentNode !== pan) img.after(DVI.cv); pan.classList.add('vif'); dvMarche(); return; }
  if (DVI.src === src && DVI.charge) return;
  dvArret(true); DVI.src = src; DVI.charge = true;
  dvPrepare(C, img, m[1], m[2], m[3]).then(ok => {
    if (DVI.src !== src) return;
    DVI.charge = false;
    if (!ok) { DVI.src = ''; return; }
    DVI.pret = true;
    const p2 = document.querySelector('#app .inpan'), i2 = p2 && p2.querySelector(':scope > img');
    if (!i2 || (i2.getAttribute('src') || '') !== src) { dvRepos(); return; }
    i2.after(DVI.cv); p2.classList.add('vif'); dvMarche();
  }).catch(() => { if (DVI.src === src) { DVI.charge = false; DVI.src = ''; } });
}
function dvMarche() { clearTimeout(DVI.repos); DVI.repos = 0; if (DVI.raf) return; DVI.dern = performance.now(); DVI.acc = 34; DVI.raf = requestAnimationFrame(dvTour); }
/* La vue est partie : on attend un peu (elle revient souvent), puis on rend la mémoire */
function dvRepos() { if (DVI.raf) cancelAnimationFrame(DVI.raf); DVI.raf = 0; clearTimeout(DVI.repos); DVI.repos = setTimeout(() => { if (!DVI.cv || !DVI.cv.isConnected) dvArret(true); }, 20000); }
function dvArret(libere) {
  if (DVI.raf) cancelAnimationFrame(DVI.raf); DVI.raf = 0;
  document.querySelectorAll('#app .inpan.vif').forEach(p => p.classList.remove('vif'));
  if (DVI.cv && DVI.cv.parentNode) DVI.cv.remove();
  if (!libere) return;
  clearTimeout(DVI.repos); DVI.repos = 0;
  if (DVI.gl) { try { const x = DVI.gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); } catch (e) {} }
  Object.assign(DVI, {cv: null, gl: null, U: null, C: null, F: null, src: '', pret: false, charge: false});
}
function dvTour(now) {
  DVI.raf = 0;
  const cv = DVI.cv, gl = DVI.gl, C = DVI.C;
  if (!cv || !gl || !DVI.pret) return;
  if (!cv.isConnected) { dvRepos(); return; }
  DVI.raf = requestAnimationFrame(dvTour);
  if (document.hidden) { DVI.dern = now; return; }
  DVI.acc += now - DVI.dern; DVI.dern = now;
  if (DVI.acc < 33) return;
  const pas = Math.min(120, DVI.acc); DVI.acc = 0; DVI.t += pas / 1000;   /* le temps du décor n'avance que lorsqu'on le regarde */
  /* le téléphone peine : on dessine plus petit, puis on rend l'image fixe pour cette visite */
  DVI.n++; DVI.moy = DVI.moy * .96 + pas * .04;
  if (DVI.n > 75 && DVI.moy > 62) {
    if (DVI.q > .55) { DVI.q -= .25; DVI.n = 0; DVI.moy = 40; DVI.lent = true; }
    else { DVI.mort = true; dvArret(true); const b = document.querySelector('#app .invifb'); if (b) b.remove(); return; }
  }
  const pr = cv.getBoundingClientRect(), sc = cv.parentNode.parentNode.getBoundingClientRect();
  if (pr.width < 2) return;
  const W = Math.max(64, Math.min(C.t[0], Math.round(pr.width * Math.min(window.devicePixelRatio || 1, 2) * DVI.q))), H = Math.round(W * C.t[1] / C.t[0]);
  if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  /* on ne dessine que la partie de la scène visible à l'écran, plus une marge pour le glissement */
  let a = (sc.left - pr.left) / pr.width, b = (sc.right - pr.left) / pr.width; const mg = (b - a) * .2; a = Math.max(0, a - mg); b = Math.min(1, b + mg);
  if (b <= a) return;
  gl.viewport(0, 0, W, H); gl.scissor(Math.floor(a * W), 0, Math.ceil((b - a) * W) + 1, H);
  const t = DVI.t, M = C.moulin, L = C.lant;
  gl.uniform1f(DVI.U.t, t); gl.uniform1f(DVI.U.raf, dvRafale(t));
  if (M) gl.uniform4f(DVI.U.moulin, M.c[0], M.c[1], M.r, dvRoue(t, M.tour));
  if (L) {
    const an = dvBalance(t, L.amp * (DVI.F.vent > 0 ? 1 : .35)); gl.uniform4f(DVI.U.lant, L.piv[0], L.piv[1], an, 1);
    if (DVI.iLant >= 0) { const dx = L.feu[0] - L.piv[0], dy = L.feu[1] - L.piv[1], c = Math.cos(an), s = Math.sin(an); DVI.lu[DVI.iLant * 4] = L.piv[0] + c * dx - s * dy; DVI.lu[DVI.iLant * 4 + 1] = L.piv[1] + s * dx + c * dy; }
  }
  gl.uniform4fv(DVI.U.lu, DVI.lu);
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  /* première image : si la puce n'a dessiné que du noir, on rend tout de suite l'image fixe */
  if (DVI.n === 1) {
    const px = new Uint8Array(4); let clair = 0;
    for (let i = 1; i <= 9; i++) { gl.readPixels(Math.floor((a + (b - a) * i / 10) * W), Math.floor(H * (.25 + .05 * i)), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); clair += px[0] + px[1] + px[2] > 8 ? 1 : 0; }
    if (!clair) { DVI.mort = true; dvArret(true); const bt = document.querySelector('#app .invifb'); if (bt) bt.remove(); }
  }
}
