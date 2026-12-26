/* Décor vivant, second moteur (26 déc. 2026) : pour les scènes faites de plusieurs images posées l'une sur l'autre (la carte du Village)
   et pour celles où presque rien ne bouge (les intérieurs). Le canvas WebGL ne recouvre pas l'image : il est transparent partout où rien ne change
   et ne rend que la différence (ciel remplacé, feuillage déplacé, lueur ajoutée, fumée). Les images de la page restent donc nettes dessous,
   et leurs propres animations (chantier d'un bâtiment) restent visibles. Les quatre lieux gardent le premier moteur (decor-vivant.js).
   Chaque scène choisit ce dont elle a besoin (« defs ») : le reste du shader n'est pas compilé. */

const dv2Source = defs => defs.map(d => '#define ' + d + '\n').join('') + `
precision highp float;
varying vec2 vP;
uniform sampler2D uFond, uM1, uCielM, uCiel, uBruit, uAt;
uniform vec2 uTaille, uAtT;
uniform float uT, uNuit, uRafale, uVie, uCiel0;
uniform vec4 uForce, uCielP, uEau, uFlux;
/* chaque scène ne déclare que les tableaux dont elle se sert : une vieille puce n'en accepte que quelques dizaines */
#ifdef LUEURS
uniform vec4 uLu[6];
uniform vec4 uLuC[6];
#endif
#ifdef FUMEE
uniform vec4 uFum[6];
#endif
#ifdef DRAPEAUX
uniform vec4 uDrap[4];
#endif
#ifdef FLAMMES
uniform vec4 uFl[12];
#endif
#ifdef PENDULES
uniform vec4 uPend[6];
uniform vec4 uPendR[6];
uniform vec4 uPendA[6];
#endif
#ifdef BASSINS
uniform vec4 uBas[2];
#endif
#ifdef ANIMAUX
uniform vec4 uAnR[10];
uniform vec4 uAnE[10];
uniform vec4 uAnK[10];
uniform vec4 uAnB;
uniform vec2 uAnO;
#endif

float bruit(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return texture2D(uBruit, (i + f + 0.5) / 64.0).r; }
float fbm(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { s += a * bruit(p); p = p * 2.03 + vec2(17.1, 9.2); a *= 0.5; } return s; }
float clarte(vec3 c) { return dot(c, vec3(0.3, 0.59, 0.11)); }
#ifdef FLAMMES
/* ce qui est flamme (très clair et chaud), pas le mur qu'elle éclaire */
float flammeC(vec3 c) { return smoothstep(0.74, 0.92, c.r) * smoothstep(0.2, 0.4, c.r - c.b); }
/* la tache ovale d'une flamme autour d'un point de l'image (0 hors de toute flamme) */
float tache(vec2 a) {
  float f = 0.0;
  for (int i = 0; i < 12; i++) {
    vec4 F = uFl[i];
    if (F.z > 0.0) { vec2 q = vec2((a.x - F.x) / F.z, (F.y - a.y) / abs(F.w)); if (abs(q.x) < 1.7 && q.y > -0.3 && q.y < 1.4) f = max(f, 1.0 - smoothstep(0.5, 1.0, length(vec2(q.x / 1.45, (q.y - 0.45) / 0.78)))); }
  }
  return f;
}
#endif

void main() {
  vec2 p = vP, uv = p / uTaille;
  vec3 base = texture2D(uFond, uv).rgb;
#if defined(VENT) || defined(FLUX) || (defined(EAU) && !defined(BASSINS))
  vec3 m1 = texture2D(uM1, uv).rgb;   /* r eau calme, g vent, b eau qui tombe */
#endif
  float t = uT, couv = 0.0, feu = 0.0;
  vec2 d = vec2(0.0);
#ifdef VENT
  /* le vent dans les arbres : ils penchent avec la rafale et frémissent */
  float vent = m1.g * uForce.y;
  if (vent > 0.004) {
    float g = smoothstep(0.28, 0.78, fbm(vec2(p.x * 0.0032 - t * 0.21, p.y * 0.0055 + t * 0.03)));
    float osc = sin(t * 2.1 + p.x * 0.045 + p.y * 0.021) * 0.55 + sin(t * 3.7 + p.x * 0.11 - p.y * 0.03) * 0.25;
    float frem = (bruit(vec2(p.x * 0.09 + t * 1.3, p.y * 0.09 - t * 0.9)) - 0.5) * 0.5;
    float penche = (0.25 + 0.75 * g) * 0.95 + osc * (0.22 + 0.5 * g) + frem;
    d -= vent * 5.2 * vec2(penche, 0.10 * abs(penche) + 0.4 * frem);
    couv = max(couv, clamp(m1.g * 5.0, 0.0, 1.0));
  }
#endif
#ifdef EAU
  /* l'eau calme : des rides, des éclats de lumière. Elle est donnée par le cache du sol, ou, dans une pièce, par des bassins ovales (x, y du milieu ; demi-largeur, demi-hauteur) */
  float me = 0.0;
#ifdef BASSINS
  for (int i = 0; i < 2; i++) { vec4 Bq = uBas[i]; if (Bq.z > 0.0) me = max(me, 1.0 - smoothstep(0.72, 1.0, length((p - Bq.xy) / Bq.zw))); }
#else
  me = m1.r;
#endif
  float eau = me * uForce.x, reflet = 0.0, pente = 0.0;
  if (eau > 0.003) {
    float s = uEau.z;
    float n = fbm(vec2(p.x * 0.012, p.y * 0.03 / s) + vec2(t * 0.06, -t * 0.09));
    float phe = p.y * (0.42 / s) + n * 7.0;
    float dx = sin(phe - t * 1.35) * 0.7 + sin(phe * 1.9 + p.x * 0.021 + t * 1.9) * 0.22;
    float dy = cos(phe * 0.8 + p.x * 0.017 - t * 1.05) * 0.5;
    d += eau * s * vec2(dx * 2.2, dy * 1.2);
    pente = dx;
    vec2 pe = p - uEau.xy * t;   /* les éclats descendent le courant (0, 0 : eau dormante) */
    float gl = fbm(vec2(pe.x * 0.05 + t * 0.16, pe.y * 0.3 / s - t * 0.2));
    reflet = smoothstep(0.6, 0.76, gl) * (0.6 + 0.4 * sin(t * 2.2 + gl * 30.0)) * eau;
    couv = max(couv, clamp(me * 4.0, 0.0, 1.0));
  }
#endif
#ifdef FLUX
  /* l'eau qui tombe : elle tremble le long du courant */
  float flux = m1.b * uForce.z, le = 0.0, tr = 0.0;
  if (flux > 0.003) {
    le = dot(p, uFlux.xy); tr = dot(p, vec2(-uFlux.y, uFlux.x));
    d += flux * 1.2 * vec2(-uFlux.y, uFlux.x) * sin(le * 0.24 - t * uFlux.z * 5.0 + tr * 0.5);
    couv = max(couv, clamp(m1.b * 4.0, 0.0, 1.0));
  }
#endif
#ifdef DRAPEAUX
  /* les drapeaux : une onde court de la hampe vers la pointe. x, y = l'attache ; z = la longueur (négative : le drapeau part vers la gauche) ; w = la demi-hauteur de la boîte */
  for (int i = 0; i < 4; i++) {
    vec4 D = uDrap[i];
    if (D.z != 0.0) {
      vec2 q = vec2((p.x - D.x) / D.z, (p.y - D.y) / D.w);
      if (q.x > 0.0 && q.x < 1.3 && abs(q.y) < 1.0) {
        float u = min(q.x, 1.0), bord = (1.0 - smoothstep(0.72, 1.0, abs(q.y))) * (1.0 - smoothstep(1.05, 1.3, q.x));
        float onde = sin(q.x * 6.5 - t * 8.5 + D.x) * 0.7 + sin(q.x * 11.0 - t * 13.0 + D.y) * 0.3;
        d.y += D.w * 0.36 * u * onde * bord * (0.55 + 0.45 * uRafale);
        d.x += D.z * 0.06 * u * sin(t * 2.3 + D.x) * bord;
        couv = max(couv, step(0.02, bord * u));
      }
    }
  }
#endif
#ifdef FLAMMES
  /* les flammes : x, y = le milieu de la base ; z = la demi-largeur ; w = la hauteur. Une flamme nue (torche, bougie, feu de cheminée) danse : elle se tord de plus
     en plus vers sa pointe. Hauteur négative : un feu enfermé (lanterne, braises autour d'un creuset) ; il ne se déforme pas, sa lumière seule vacille */
  vec2 df = vec2(0.0); float nue = 0.0;
  for (int i = 0; i < 12; i++) {
    vec4 F = uFl[i];
    if (F.z > 0.0) {
      float hf = abs(F.w); vec2 q = vec2((p.x - F.x) / F.z, (F.y - p.y) / hf);
      if (abs(q.x) < 1.7 && q.y > -0.3 && q.y < 1.4) {
        /* une tache ovale autour de la flamme, qui s'efface vers ses bords (pas de rectangle visible) */
        float w = 1.0 - smoothstep(0.5, 1.0, length(vec2(q.x / 1.45, (q.y - 0.45) / 0.78))), ht = clamp(q.y, 0.0, 1.0), ph = F.x * 0.37 + F.y * 0.11;
        feu = max(feu, w);
        if (F.w > 0.0) {
          df.x += min(F.z, 20.0) * 0.27 * w * ht * (sin(q.y * 5.0 - t * 9.0 + ph) * 0.6 + sin(q.y * 9.0 - t * 14.5 + ph * 1.7) * 0.4);
          df.y += min(hf, 60.0) * 0.08 * w * ht * sin(t * 6.3 + ph + q.x * 2.0);
          nue = max(nue, smoothstep(0.0, 0.12, w));
          /* le cœur de la flamme est toujours redessiné : c'est là que le moteur vérifie que la puce dessine (dv2Tour, « temoins »). Sans cela, une flamme qui ne bouge
             presque pas à cet instant ne laisse rien sur le canvas et le décor se croirait en panne (vu le 26 déc. 2026 au Monument, avant publication) */
          if (length(vec2(q.x, (q.y - 0.45) * 2.0)) < 0.3) couv = 1.0;
        }
      }
    }
  }
#endif
  d *= uVie;   /* rien ne saute à l'arrivée : le mouvement grandit avec le fondu */
  vec2 pd = p + d;
  vec3 col = couv > 0.0 ? texture2D(uFond, pd / uTaille).rgb : base;
#ifdef FLAMMES
  /* une flamme nue danse sans emporter le mur (26 déc. 2026, le propriétaire : « le mur bouge aussi ») : on ne déplace que ce qui est flamme, là d'où vient la couleur ou
     là où elle arrive ; le reste de la tache ovale ne change pas */
  if (nue > 0.0) {
    vec3 cf = texture2D(uFond, (pd + df * uVie) / uTaille).rgb;
    float kf = max(flammeC(cf), flammeC(col)) * nue;
    if (kf > 0.004) { col = mix(col, cf, kf); couv = max(couv, step(0.5, kf)); }
  }
#endif
#ifdef PENDULES
  /* ce qui pend (bannières, lanternes, bouquets, cordes) se balance seul, le mur reste fixe : chaque objet est découpé d'avance (scripts/decor-vivant/pieces/pendules.py).
     La planche uAt porte, pour chacun, le mur repeint derrière lui puis, deux pixels plus à droite, sa forme en gris. uPend : x, y de l'attache, longueur, 1 pour une étoffe
     (une onde descend le long de l'objet) ; uPendR : sa case dans l'image ; uPendA : sa place dans la planche, son ampleur, sa phase. « ou » : d'où vient, sur l'image, ce
     qui est montré ici (la lueur d'une lanterne la suit) */
  vec2 ou = p; float porte = 0.0;
  for (int i = 0; i < 6; i++) {
    vec4 P = uPend[i], R = uPendR[i], Q = uPendA[i];
    if (P.z > 0.0) {
      vec2 w = p - R.xy;
      if (w.x >= 0.0 && w.y >= 0.0 && w.x <= R.z && w.y <= R.w) {
        float k = (p.y - P.y) / P.z, w0 = 6.3 / (1.5 + 0.011 * P.z), ret = P.w * 1.6 * k;
        float ang = Q.z * uVie * (0.040 * sin(t * w0 + Q.w - ret) + 0.014 * sin(t * w0 * 2.3 + Q.w * 1.9 + 1.0 - ret * 2.0));
        vec2 s = vec2(p.x + ang * (p.y - P.y), p.y), ws = s - R.xy, ca = Q.xy + vec2(R.z + 2.0, 0.0), b0 = vec2(0.5), b1 = R.zw - 0.5;
        /* la forme de l'objet là où il est maintenant, et là où il était au repos (prise un peu plus large : le mur repeint efface aussi son trait de contour) */
        float a1 = (ws.x >= 0.0 && ws.x <= R.z) ? texture2D(uAt, (ca + clamp(ws, b0, b1)) / uAtT).g : 0.0;
        float a0 = max(max(texture2D(uAt, (ca + clamp(w + vec2(2.5, 0.0), b0, b1)) / uAtT).g, texture2D(uAt, (ca + clamp(w - vec2(2.5, 0.0), b0, b1)) / uAtT).g),
                       max(texture2D(uAt, (ca + clamp(w + vec2(0.0, 2.5), b0, b1)) / uAtT).g, texture2D(uAt, (ca + clamp(w - vec2(0.0, 2.5), b0, b1)) / uAtT).g));
        if (a0 > 0.03 || a1 > 0.03) {
          vec3 mur = mix(col, texture2D(uAt, (Q.xy + clamp(w, b0, b1)) / uAtT).rgb, clamp(a0 * 6.0, 0.0, 1.0));
          col = mix(mur, texture2D(uFond, s / uTaille).rgb, a1);
          if (a1 > 0.5) { ou = s; porte = 1.0; }
          couv = 1.0;
        }
      }
    }
  }
#ifdef FLAMMES
  if (porte > 0.5) feu = tache(ou);
#endif
#endif
#ifdef ANIMAUX
  /* les animaux de la ferme (demande du propriétaire, 26 déc. 2026) : chacun est découpé d'avance (scripts/decor-vivant/village/vanimaux.py). La planche uAt porte en haut
     sa forme (rouge), sa place au sol au plus juste (vert) et un peu plus large (bleu), et en dessous, uAnO.x pixels plus bas, le sol rebouché à sa place (fait par
     decor-carte.js avec les couleurs du thème affiché). uAnR : sa case sur la carte ; uAnE : son état à cet instant, calculé une fois par image hors du shader
     (dv2Animal : où il est par rapport à sa place, sa tête baissée en pixels, 1 s'il a fait demi-tour) ; uAnK : le sens où il regarde, son genre, sa place dans la
     planche ; uAnB : la boîte qui les contient tous (hors d'elle, rien à faire). D'abord le sol là où chacun n'est plus, puis chacun là où il est */
  if (p.x >= uAnB.x && p.y >= uAnB.y && p.x <= uAnB.z && p.y <= uAnB.w) {
    for (int i = 0; i < 10; i++) {
      vec4 R = uAnR[i]; vec2 l = p - R.xy;
      if (R.z > 0.0 && l.x >= 0.0 && l.y >= 0.0 && l.x <= R.z && l.y <= R.w) {
        vec4 Et = uAnE[i]; float parti = smoothstep(0.5, 3.0, length(Et.xy));
        vec2 c = vec2(uAnK[i].w + clamp(l.x, 0.5, R.z - 0.5), clamp(l.y, 0.5, R.w - 0.5)); vec3 fm = texture2D(uAt, c / uAtT).rgb;
        /* tant qu'il est chez lui et ne bouge pas, on ne touche à rien (son ombre peinte reste) ; dès qu'il baisse la tête, le sol remplace sa forme ; quand il s'éloigne
           ou se retourne, sa place entière, ombre comprise */
        float ailleurs = max(parti, Et.w), a0 = max(fm.g * max(ailleurs, min(1.0, abs(Et.z) * 0.7)), fm.b * ailleurs);
        if (a0 > 0.02) { col = mix(col, texture2D(uAt, (c + vec2(0.0, uAnO.x)) / uAtT).rgb, a0); couv = max(couv, step(0.5, a0)); }
      }
    }
    for (int i = 0; i < 10; i++) {
      vec4 R = uAnR[i], Et = uAnE[i]; vec2 l = p - Et.xy - R.xy;
      if (R.z > 0.0 && l.x >= 0.0 && l.y >= 0.0 && l.x <= R.z && l.y <= R.w && max(length(Et.xy), max(Et.w, abs(Et.z))) > 0.01) {
        vec4 K = uAnK[i];
        if (Et.w > 0.5) l.x = R.z - l.x;   /* il a fait demi-tour : on le montre en miroir */
        /* la tête se baisse : l'avant du corps descend, de plus en plus vers la tête ; les pattes ne bougent pas (sauf pour celui qui broute déjà : il mâche, à peine) */
        float av = K.x >= 0.0 ? l.x / R.z : 1.0 - l.x / R.z;
        l.y = clamp(l.y - Et.z * smoothstep(0.5, 0.95, av) * (K.y > 1.5 ? 1.0 : 1.0 - smoothstep(0.55, 0.85, l.y / R.w)), 0.5, R.w - 0.5);
        float a1 = texture2D(uAt, vec2(K.w + clamp(l.x, 0.5, R.z - 0.5), l.y) / uAtT).r;
        if (a1 > 0.02) { col = mix(col, texture2D(uFond, (R.xy + l) / uTaille).rgb, a1); couv = max(couv, step(0.5, a1)); }
      }
    }
  }
#endif
  /* une eau qui coule : sa peinture avance le long du courant. Deux passes se relaient (l'une s'efface pendant que l'autre repart de l'arrière), sinon l'image sauterait
     en revenant à son départ ; et l'on ne va jamais chercher la couleur hors de l'eau (la berge baverait) */
#if defined(EAU) && !defined(BASSINS)
  if (eau > 0.003 && dot(uEau.xy, uEau.xy) > 0.0) {
    float f1 = fract(t / 2.4), f2 = fract(t / 2.4 + 0.5);
    vec2 o1 = uEau.xy * 2.4 * (f1 - 0.5) * uVie, o2 = uEau.xy * 2.4 * (f2 - 0.5) * uVie;
    o1 *= smoothstep(0.25, 0.7, texture2D(uM1, (p - o1) / uTaille).r); o2 *= smoothstep(0.25, 0.7, texture2D(uM1, (p - o2) / uTaille).r);
    col = mix(col, mix(texture2D(uFond, (pd - o2) / uTaille).rgb, texture2D(uFond, (pd - o1) / uTaille).rgb, 1.0 - abs(2.0 * f1 - 1.0)), clamp(m1.r * 3.0, 0.0, 1.0));
  }
#endif
#ifdef FLUX
  if (flux > 0.003) {
    float g1 = fract(t / 1.3), g2 = fract(t / 1.3 + 0.5); vec2 vf = uFlux.xy * uFlux.z * 17.0;
    vec2 q1 = vf * (g1 - 0.5) * uVie, q2 = vf * (g2 - 0.5) * uVie;
    q1 *= smoothstep(0.25, 0.7, texture2D(uM1, (p - q1) / uTaille).b); q2 *= smoothstep(0.25, 0.7, texture2D(uM1, (p - q2) / uTaille).b);
    col = mix(col, mix(texture2D(uFond, (pd - q2) / uTaille).rgb, texture2D(uFond, (pd - q1) / uTaille).rgb, 1.0 - abs(2.0 * g1 - 1.0)), clamp(m1.b * 3.0, 0.0, 1.0));
  }
#endif

#ifdef CIEL
  /* le ciel : celui du fond remplace celui de chaque calque (ils ne sont pas tout à fait la même peinture) et avance. La bande est exactement de la
     largeur de l'image et se referme sur elle-même. De nuit, sa moitié basse porte ce qui ne bouge pas : étoiles, lune, lueur de la lune. */
  if (min(p.y, pd.y) < uCielP.x) {
    /* le cache est lu là où la couleur a été prise : un drapeau ou une cime qui bouge emporte son contour, et le ciel se referme derrière */
    float m = pd.y < uCielP.x ? texture2D(uCielM, vec2(pd.x / uTaille.x, pd.y / uCielP.x)).r : 0.0;
    if (m > 0.004) {
      float kb = uCielP.w > 0.5 ? 0.5 : 1.0, yb = clamp(p.y, 0.5, uCielP.x - 0.5) / uCielP.x * kb;
      vec3 c0 = texture2D(uCiel, vec2(fract(p.x / uCielP.y), yb)).rgb;
      vec3 ci = texture2D(uCiel, vec2(fract((p.x - (t - uCiel0) * uCielP.z) / uCielP.y), yb)).rgb;
      if (uCielP.w > 0.5) {
        vec3 as = texture2D(uCiel, vec2(fract(p.x / uCielP.y), yb + 0.5)).rgb;
        c0 += as;
        ci += as * (1.0 - 0.8 * smoothstep(0.26, 0.5, clarte(ci)));   /* une étoile ou la lune pâlit derrière un nuage clair */
      }
      /* en plein ciel on remplace ; au bord d'un toit, d'un drapeau ou d'une crête, on ajoute seulement ce qui a changé (le bord reste net) */
      vec3 ref = mix(c0, col, smoothstep(0.9, 1.0, m));
      col += (ci - ref) * m * uVie;
      couv = max(couv, m * uVie);
    }
  }
#endif
#ifdef EAU
  if (eau > 0.003) {
    float clair = smoothstep(0.3, 0.7, clarte(col));
    col *= 1.0 + 0.05 * pente * eau * uVie;
    col += reflet * uVie * (0.3 + 0.7 * clair) * mix(vec3(0.24, 0.25, 0.23), vec3(0.12, 0.16, 0.26), uNuit);
  }
#endif
#ifdef FLUX
  if (flux > 0.003) {
    /* des éclats qui descendent le courant, plus vifs là où l'eau est déjà blanche d'écume */
    float f1 = bruit(vec2(tr * uFlux.w, le * 0.07 - t * uFlux.z));
    float f2 = bruit(vec2(tr * uFlux.w * 2.1 + 7.0, le * 0.15 - t * uFlux.z * 1.6));
    float f = f1 * 0.6 + f2 * 0.4, cl = smoothstep(0.3, 0.8, clarte(col));
    col += flux * uVie * (smoothstep(0.56, 0.9, f) * (0.10 + 0.26 * cl) - (1.0 - smoothstep(0.1, 0.44, f)) * 0.06) * mix(vec3(1.0), vec3(0.6, 0.72, 1.0), uNuit);
  }
#endif
#ifdef FENETRES
  /* la nuit, les fenêtres éclairées, les torches et les feux respirent, chacun à son rythme. Seules les vraies lumières (jaune vif) : un toit de chaume éclairé ne clignote pas */
  if (uNuit > 0.5) {
    float chaud = smoothstep(0.22, 0.42, col.r - col.b) * smoothstep(0.62, 0.86, col.r) * smoothstep(0.45, 0.7, col.g);
    if (chaud > 0.01) col *= 1.0 + (0.17 * (bruit(vec2(p.x * 0.031 + t * 1.1, p.y * 0.031 - t * 0.45)) - 0.5) + 0.03 * sin(t * 8.7 + p.x * 0.21 + p.y * 0.13)) * chaud * uVie;
  }
#endif
#ifdef FLAMMES
  /* la flamme elle-même vacille (plus ou moins vive d'un instant à l'autre) */
  if (feu > 0.0) col *= 1.0 + feu * uVie * smoothstep(0.45, 0.8, col.r) * smoothstep(0.05, 0.25, col.r - col.b) * (0.2 * (bruit(vec2(t * 8.0 + p.x * 0.013, p.y * 0.013)) - 0.5) + 0.05 * sin(t * 19.0 + p.x * 0.05));   /* seulement ce qui brille */
#endif
#ifdef LUEURS
  /* les lueurs : 1 = qui respire (cristaux), 2 = flamme qui vacille, 3 = lumière d'une flamme sur les murs */
  for (int i = 0; i < 6; i++) {
    vec4 L = uLu[i];
    if (L.z > 0.0) {
      vec2 dq = (p - L.xy) / vec2(1.0, L.w < 1.5 ? 0.7 : 1.0);
      /* la force de la lueur à cet instant (uLuC.a) est calculée une fois par image, hors du shader : rien à refaire pour chaque pixel */
      float gq = dot(dq, dq) / (L.z * L.z);
      if (gq < (L.w < 1.5 ? 5.0 : 45.0)) {
        /* 3 : la lumière d'une flamme sur ce qui l'entoure, sans tache vive au milieu (la flamme elle-même vacille déjà) ; elle s'éteint en douceur au loin, sans bord visible */
        float f = L.w < 1.5 ? exp(-gq * 2.0) * (1.0 + 1.2 * uNuit) : (exp(-gq) * (L.w < 2.5 ? 0.55 : 0.0) + exp(-gq / 22.0) * (0.10 + 0.22 * uNuit)) * (1.0 - smoothstep(25.0, 45.0, gq));
        col += uLuC[i].rgb * f * uLuC[i].a * uVie;
      }
    }
  }
#endif
#ifdef FUMEE
  /* la fumée des cheminées : elle monte, s'élargit, penche avec le vent et se défait. L'unité est la largeur de la cheminée */
  for (int i = 0; i < 6; i++) {
    vec4 E = uFum[i];
    if (E.z != 0.0) {
      /* largeur négative : la fumée penche vers la gauche (comme celle qui est peinte sur l'image) */
      vec2 q = (p - E.xy) / abs(E.z); float h = -q.y; q.x *= sign(E.z);
      if (h > -0.4 && h < 9.5 && q.x > -4.0 && q.x < 9.0) {
        float hh = max(h, 0.0);
        float xc = q.x - 0.055 * hh * hh * (0.5 + uRafale) - 0.3 * sin(hh * 0.9 - t * 0.7 + E.x * 0.1) * min(hh * 0.35, 1.0);
        float larg = 0.34 + 0.24 * hh;
        float corps = exp(-xc * xc / (larg * larg));
        float n = fbm(vec2(xc * 1.3 + E.x * 0.37, (hh - t * 0.85) * 0.7 + E.y * 0.11));
        float dens = corps * smoothstep(-0.3, 0.5, h) * (1.0 - smoothstep(4.0, 9.0, hh)) * smoothstep(0.3, 0.72, n);
        col = mix(col, mix(vec3(0.93, 0.93, 0.91), vec3(0.44, 0.48, 0.58), uNuit), clamp(dens * E.w, 0.0, 0.62) * uVie);
      }
    }
  }
#endif
  /* on ne rend que la différence avec l'image de la page : transparent là où rien n'a changé */
  vec3 bas = (base - col) / max(base, vec3(0.004)), haut = (col - base) / max(1.0 - base, vec3(0.004));
  float A = clamp(max(couv, max(max(max(bas.r, bas.g), bas.b), max(max(haut.r, haut.g), haut.b))), 0.0, 1.0);
  gl_FragColor = vec4(clamp(col - base * (1.0 - A), 0.0, A), A);
}`;

/* L'état d'un animal de la ferme à l'instant t (a : sa ligne de DV_CARTE.animaux ; vie : le fondu d'arrivée, de 0 à 1). Son tour : il attend, fait quelques pas dans le
   sens où il regarde, attend, fait demi-tour, revient, se retourne. Rend [x, y] où il est par rapport à sa place sur l'image (il sautille en marchant), sa tête baissée
   en pixels (un grand broute de temps en temps, un petit picore par à-coups, celui qui broutait déjà mâche ; rien pendant qu'il marche) et 1 s'il a fait demi-tour */
function dv2Animal(a, t, vie) {
  const lisse = (e0, e1, x) => { const k = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return k * k * (3 - 2 * k); };
  const u = ((t / a[6] + a[7]) % 1 + 1) % 1, petit = a[8] === 1, va = lisse(.30, .45, u), vr = lisse(.75, .90, u), marche = Math.min(1, (va * (1 - va) + vr * (1 - vr)) * 4);
  const pic = Math.max(0, Math.sin(t * 7.3 + a[7] * 17)), h = a[3];
  const bais = (a[8] < .5 ? .11 * h * lisse(.5, .92, Math.sin(t * .83 + a[7] * 31)) : a[8] < 1.5 ? .14 * h * pic * pic * (Math.sin(t * .9 + a[7] * 9) > .2 ? 1 : 0) : .03 * h * Math.sin(t * 3.1 + a[7] * 5)) * (1 - marche);
  return [a[4] * (va - vr) * vie, (a[5] * (va - vr) - marche * Math.abs(Math.sin(t * (petit ? 11 : 5.5) + a[7] * 40)) * (petit ? 2.2 : 1.1)) * vie, bais * vie, u >= .62 && u < .985 && vie > .5 ? 1 : 0];
}
/* Un bruit doux à une dimension (entre 0 et 1), pour le vacillement des flammes */
const dv2Bruit1 = x => { const i = Math.floor(x), f = x - i, h = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }, u = f * f * (3 - 2 * f); return h(i) * (1 - u) + h(i + 1) * u; };
function dv2Cree(nom, cadre) { return {nom, cadre, cv: null, gl: null, pr: null, loc: {}, T: [], C: null, cle: '', defs: '', pret: false, charge: 0, mort: false, raf: 0, dern: 0, acc: 0, t: 0, t0: 0, q: 1, n: 0, moy: 40, repos: 0, vu: false, pose: 0}; }
const DV2 = [];   /* toutes les scènes de ce moteur (pour tout arrêter d'un coup) */

/* Le canvas et le programme d'une scène ; refaits seulement si ce qu'elle demande au shader change */
function dv2Moteur(E, defs) {
  const cle = defs.join(',');
  if (E.gl && E.defs === cle) return true;
  dv2Arret(E, true);
  const cv = document.createElement('canvas'); cv.className = 'dv2'; cv.setAttribute('aria-hidden', 'true');
  let gl = null;
  try { gl = cv.getContext('webgl', {alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'low-power'}); } catch (e) {}
  if (!gl) { E.mort = true; return false; }
  const hp = gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT);
  if (!hp || !hp.precision || gl.getParameter(gl.MAX_TEXTURE_SIZE) < 2048) { E.mort = true; return false; }
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null; };
  const vs = sh(gl.VERTEX_SHADER, DV_VS), fs = sh(gl.FRAGMENT_SHADER, dv2Source(defs)), pr = gl.createProgram();
  if (!vs || !fs) { E.mort = true; return false; }
  gl.attachShader(pr, vs); gl.attachShader(pr, fs); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { E.mort = true; return false; }
  gl.useProgram(pr);
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const aP = gl.getAttribLocation(pr, 'aP'); gl.enableVertexAttribArray(aP); gl.vertexAttribPointer(aP, 2, gl.FLOAT, false, 0, 0);
  gl.enable(gl.SCISSOR_TEST); gl.clearColor(0, 0, 0, 0);
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); if (E.cv === cv) dv2Arret(E, true); });
  Object.assign(E, {cv, gl, pr, defs: cle, loc: {}, T: [], pret: false, q: E.lent ? .75 : 1, n: 0, moy: 40, vu: false});
  ['uFond', 'uM1', 'uCielM', 'uCiel', 'uBruit', 'uAt'].forEach((n, i) => { if (dv2U(E, n)) gl.uniform1i(dv2U(E, n), i); });
  dv2Texture(E, 4, dvBruit(), true);
  if (dv2U(E, 'uAt')) dv2Texture(E, 5, {w: 1, h: 1, data: new Uint8Array(4)});   /* la planche des objets découpés : vide tant qu'une scène n'en donne pas */
  if (!DV2.includes(E)) DV2.push(E);
  return true;
}
const dv2U = (E, n) => E.loc[n] !== undefined ? E.loc[n] : (E.loc[n] = E.gl.getUniformLocation(E.pr, n));
/* Pose une image, un canvas ou des octets dans une texture ; la texture est créée la première fois, puis seulement remplie de nouveau */
function dv2Texture(E, n, src, rep) {
  const gl = E.gl; gl.activeTexture(gl.TEXTURE0 + n);
  if (!E.T[n]) {
    E.T[n] = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, E.T[n]);
    const r = rep ? gl.REPEAT : gl.CLAMP_TO_EDGE;
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, r); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, r);
  } else gl.bindTexture(gl.TEXTURE_2D, E.T[n]);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, 0);
  if (src && src.data) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, src.w, src.h, 0, gl.RGBA, gl.UNSIGNED_BYTE, src.data);
  else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
}
/* Les réglages d'une scène : C = {t, ciel: {h, l, v, nuit}, eau: {s, v}, flux: {dir, v, fin}, lueurs, fumee, drapeaux, flammes, pendules, planche, animaux, solAnimaux, bassins, forces: {eau, vent, flux}, nuit, temoins, fixes} */
function dv2Regle(E, C) {
  const gl = E.gl, v4 = (n, a) => gl.uniform4f(dv2U(E, n), a[0], a[1], a[2], a[3]), F = C.forces || {};
  E.C = C;
  gl.uniform2f(dv2U(E, 'uTaille'), C.t[0], C.t[1]); gl.uniform1f(dv2U(E, 'uNuit'), C.nuit ? 1 : 0);
  v4('uForce', [F.eau || 0, F.vent || 0, F.flux || 0, 0]);
  const K = C.ciel; v4('uCielP', K ? [K.h, K.l, K.v, K.nuit ? 1 : 0] : [1, 1, 0, 0]);
  const eau = C.eau || {}; v4('uEau', [(eau.v || [0, 0])[0], (eau.v || [0, 0])[1], eau.s || 1, 0]);
  const X = C.flux; v4('uFlux', X ? [X.dir[0], X.dir[1], X.v, X.fin] : [0, 1, 0, 1]);
  const a = new Float32Array(24), b = new Float32Array(24), f = new Float32Array(24), dr = new Float32Array(16);
  (C.drapeaux || []).slice(0, 4).forEach((x, i) => dr.set(x, i * 4));
  (C.lueurs || []).slice(0, 6).forEach((l, i) => { a.set([l[0], l[1], l[2], l[3]], i * 4); b.set([l[4][0] * l[5], l[4][1] * l[5], l[4][2] * l[5], l[6] || 0], i * 4); });
  (C.fumee || []).slice(0, 6).forEach((e, i) => f.set([e[0], e[1], e[2], e[3] == null ? 1 : e[3]], i * 4));
  E.lu = {b, n: Math.min(6, (C.lueurs || []).length), type: (C.lueurs || []).map(l => l[3]), ph: (C.lueurs || []).map(l => l[6] || 0)};   /* la force de chaque lueur est remise à jour à chaque image (dv2Tour) */
  gl.uniform4fv(dv2U(E, 'uLu[0]'), a); gl.uniform4fv(dv2U(E, 'uLuC[0]'), b); gl.uniform4fv(dv2U(E, 'uFum[0]'), f);
  if (dv2U(E, 'uDrap[0]')) gl.uniform4fv(dv2U(E, 'uDrap[0]'), dr);
  const fl = new Float32Array(48), pe = new Float32Array(24), ba = new Float32Array(8);
  /* un pendule : [x, y de l'attache, longueur, étoffe (0 ou 1), sa case dans l'image (x, y, l, h), sa place dans la planche (x, y), x, y d'un point de l'objet, ampleur] */
  const pc = new Float32Array(24), pq = new Float32Array(24);
  (C.flammes || []).slice(0, 12).forEach((x, i) => fl.set(x, i * 4)); (C.bassins || []).slice(0, 2).forEach((x, i) => ba.set(x, i * 4));
  (C.pendules || []).slice(0, 6).forEach((x, i) => { pe.set([x[0], x[1], x[2], x[3] || 0], i * 4); pc.set([x[4], x[5], x[6], x[7]], i * 4); pq.set([x[8], x[9], x[12] == null ? 1 : x[12], x[0] * .7 % 6.2832], i * 4); });
  if (dv2U(E, 'uPendR[0]')) gl.uniform4fv(dv2U(E, 'uPendR[0]'), pc);
  if (dv2U(E, 'uPendA[0]')) gl.uniform4fv(dv2U(E, 'uPendA[0]'), pq);
  if (dv2U(E, 'uAtT')) gl.uniform2f(dv2U(E, 'uAtT'), (C.planche || [1, 1])[0], (C.planche || [1, 1])[1]);
  /* un animal : [x, y, largeur, hauteur de sa case ; son trajet x, y ; la durée de son tour ; son départ ; son genre ; sa place dans la planche] */
  E.an = null;
  if (dv2U(E, 'uAnR[0]')) { const L = (C.animaux || []).slice(0, 10), ar = new Float32Array(40), ak = new Float32Array(40), bo = [1e9, 1e9, -1e9, -1e9];
    L.forEach((x, i) => { ar.set([x[0], x[1], x[2], x[3]], i * 4); ak.set([x[4] >= 0 ? 1 : -1, x[8], 0, x[9]], i * 4); const m = Math.abs(x[4]) + 4, n = Math.abs(x[5]) + 4;
      bo[0] = Math.min(bo[0], x[0] - m); bo[1] = Math.min(bo[1], x[1] - n); bo[2] = Math.max(bo[2], x[0] + x[2] + m); bo[3] = Math.max(bo[3], x[1] + x[3] + n); });
    gl.uniform4fv(dv2U(E, 'uAnR[0]'), ar); gl.uniform4fv(dv2U(E, 'uAnK[0]'), ak); gl.uniform4fv(dv2U(E, 'uAnE[0]'), new Float32Array(40)); gl.uniform2f(dv2U(E, 'uAnO'), C.solAnimaux || 0, 0);
    gl.uniform4f(dv2U(E, 'uAnB'), L.length ? bo[0] : 0, L.length ? bo[1] : 0, L.length ? bo[2] : -1, L.length ? bo[3] : -1);
    if (L.length) E.an = {L, e: new Float32Array(40)}; }
  if (dv2U(E, 'uBas[0]')) gl.uniform4fv(dv2U(E, 'uBas[0]'), ba);
  if (dv2U(E, 'uFl[0]')) gl.uniform4fv(dv2U(E, 'uFl[0]'), fl);
  if (dv2U(E, 'uPend[0]')) gl.uniform4fv(dv2U(E, 'uPend[0]'), pe);
}
/* Met le canvas dans la page (juste avant « avant », ou à la fin de « parent ») et lance la boucle */
function dv2Pose(E, parent, avant) {
  if (!E.cv || !E.pret) return;
  const ici = E.cv.parentNode === parent, now = performance.now();
  if (!ici) {
    parent.insertBefore(E.cv, avant || null);
    /* la page vient d'être redessinée (le canvas a seulement changé de place) : pas de fondu ; première pose, ou retour après un moment : fondu */
    if (!E.dernDessin || now - E.dernDessin > 1500) E.pose = E.t;
    if (!E.dejaVu) { E.t0 = E.t; E.dejaVu = true; }
  }
  clearTimeout(E.repos); E.repos = 0;
  if (ici && E.raf) return;
  /* une image tout de suite, avant que la page ne s'affiche : sinon l'image fixe clignoterait à chaque rendu */
  if (E.raf) cancelAnimationFrame(E.raf); E.raf = 0; E.dern = now; E.acc = 34; dv2Tour(E, now);
}
/* La vue est partie : on garde la scène un moment (on y revient souvent, et le ciel reprend où il en était), puis on rend la mémoire */
function dv2Repos(E, delai) { if (E.raf) cancelAnimationFrame(E.raf); E.raf = 0; clearTimeout(E.repos); E.repos = setTimeout(() => { if (!E.cv || !E.cv.isConnected) dv2Arret(E, true); }, delai || 20000); }
function dv2Arret(E, libere) {
  if (E.raf) cancelAnimationFrame(E.raf); E.raf = 0;
  if (E.cv && E.cv.parentNode) E.cv.remove();
  if (!libere) return;
  clearTimeout(E.repos); E.repos = 0; E.charge++;
  if (E.gl) { try { const x = E.gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); } catch (e) {} }
  Object.assign(E, {cv: null, gl: null, pr: null, loc: {}, T: [], C: null, cle: '', defs: '', pret: false, dejaVu: false, attend: '', an: null});
}
function dv2Tout() { DV2.forEach(E => dv2Arret(E, true)); }
function dv2Tour(E, now) {
  E.raf = 0;
  const cv = E.cv, gl = E.gl, C = E.C;
  if (!cv || !gl || !E.pret || !C) return;
  if (!cv.isConnected) { dv2Repos(E, E.garde); return; }
  E.raf = requestAnimationFrame(n => dv2Tour(E, n));
  /* onglet caché, ou une fenêtre ouverte par-dessus la scène (fiche d'un poste, panneau, fenêtre) : on ne dessine pas. La dernière image reste à l'écran, et la page
     garde toute sa vitesse pour ce que le joueur est en train de faire */
  if (document.hidden || (E.pause && E.pause())) { E.dern = now; return; }
  E.acc += now - E.dern; E.dern = now;
  if (E.acc < 33) return;
  const pas = Math.min(120, E.acc); E.acc = 0; E.t = E.fige != null ? E.fige : E.t + pas / 1000;   /* le temps du décor n'avance que lorsqu'on le regarde (« fige » : un test arrête le temps pour comparer deux images) */
  /* l'appareil peine : on dessine plus petit (tout de suite deux fois plus petit s'il peine beaucoup), puis on rend l'image fixe */
  E.n++; E.moy = E.moy * .96 + pas * .04;
  /* « tenace » : un test qui compare des images demande au moteur de ne pas se replier pendant qu'il mesure (la machine de GitHub dessine sans carte graphique) */
  if (!E.tenace && E.n > 40 && E.moy > 62) {
    if (E.q > .55) { E.q = E.moy > 95 ? .5 : E.q - .25; E.n = 0; E.moy = 40; E.lent = true; }
    else { E.mort = true; dv2Arret(E, true); document.querySelectorAll('#app .dv2b').forEach(b => b.remove()); return; }
  }
  const pr = cv.getBoundingClientRect(), z = E.cadre ? cv.closest(E.cadre) : null, sc = z ? z.getBoundingClientRect() : {left: 0, top: 0, right: innerWidth, bottom: innerHeight};
  if (pr.width < 2 || pr.height < 2) return;
  const W = Math.max(64, Math.min(C.t[0], Math.round(pr.width * Math.min(window.devicePixelRatio || 1, 3) * E.q))), H = Math.round(W * C.t[1] / C.t[0]);
  if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  /* on ne dessine que la partie visible, plus une marge pour le glissement */
  let a = (sc.left - pr.left) / pr.width, b = (sc.right - pr.left) / pr.width, c = (sc.top - pr.top) / pr.height, e = (sc.bottom - pr.top) / pr.height;
  const mx = (b - a) * .2, my = (e - c) * .2; a = Math.max(0, a - mx); b = Math.min(1, b + mx); c = Math.max(0, c - my); e = Math.min(1, e + my);
  if (b <= a || e <= c) return;
  gl.viewport(0, 0, W, H); gl.scissor(Math.floor(a * W), Math.floor((1 - e) * H), Math.ceil((b - a) * W) + 1, Math.ceil((e - c) * H) + 1);
  gl.clear(gl.COLOR_BUFFER_BIT);
  gl.uniform1f(dv2U(E, 'uT'), E.t); gl.uniform1f(dv2U(E, 'uRafale'), dvRafale(E.t)); gl.uniform1f(dv2U(E, 'uCiel0'), E.t0);
  /* les lueurs : un cristal respire (1), une flamme vacille (2) */
  if (E.lu && E.lu.n) { const U = E.lu, t = E.t;
    for (let i = 0; i < U.n; i++) { const ph = U.ph[i]; U.b[i * 4 + 3] = U.type[i] < 1.5 ? .2 + .28 * Math.sin(t * 1.25 + ph) + .12 * Math.sin(t * 2.9 + 1.3 + ph * 1.7) + .07 * Math.sin(t * 5.3 + ph) : .24 * (dv2Bruit1(t * 7 + ph * 9) - .5) + .05 * Math.sin(t * 17 + ph) + .04 * Math.sin(t * 11.3 + 2 + ph); }
    gl.uniform4fv(dv2U(E, 'uLuC[0]'), U.b); }
  const vie = Math.min(1, Math.max(0, (E.t - E.pose) / 1.2));
  gl.uniform1f(dv2U(E, 'uVie'), vie);   /* le décor vivant arrive en fondu */
  if (E.an) { E.an.L.forEach((a, i) => E.an.e.set(dv2Animal(a, E.t, vie), i * 4)); gl.uniform4fv(dv2U(E, 'uAnE[0]'), E.an.e); }   /* où en est chaque animal de la ferme */
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); E.dernDessin = now;
  /* une fois le fondu fini, on vérifie que la puce sait faire : quelque chose doit être dessiné là où ça bouge toujours (« temoins »), et rien là où rien ne bouge
     jamais (« fixes » : une puce qui peindrait tout en noir cacherait l'image). Sinon on rend tout de suite l'image fixe */
  if (!E.vu && E.t - E.pose > 1.5) {
    const px = new Uint8Array(4); let vus = 0, vivants = 0, fixes = 0, faux = 0;
    const lis = ([x, y]) => { const fx = x / C.t[0], fy = y / C.t[1]; if (fx < a || fx > b || fy < c || fy > e) return -1; gl.readPixels(Math.min(W - 1, Math.floor(fx * W)), Math.min(H - 1, Math.floor((1 - fy) * H)), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return px[3]; };
    (C.temoins || []).forEach(q => { const v = lis(q); if (v >= 0) { vus++; if (v > 8) vivants++; } });
    (C.fixes || []).forEach(q => { const v = lis(q); if (v >= 0) { fixes++; if (v > 128) faux++; } });   /* la lumière d'une flamme voisine peut y laisser un voile très léger : seul un point presque opaque trahit une puce qui peint n'importe quoi */
    /* on ne lit la puce qu'une fois : dès qu'un de ces points est à l'écran (sur un écran large, la carte défile et le ciel peut être hors de vue) */
    if (vus + fixes) { E.vu = true; if ((vus && !vivants) || faux) { E.mort = true; dv2Arret(E, true); document.querySelectorAll('#app .dv2b').forEach(bt => bt.remove()); } }
  }
}
