"""Masques des Prés de Brume (unités 1600 x 900) : eau, vent (plantes debout), herbes suspendues, brume, ombre des ailes.
   usage : masques.py image.png dossier_sortie"""
import sys, numpy as np, cv2
sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__))); import geo, eau as eaumod
H, W = 900, 1600
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
def P(pts, blur=0.0):
    m = np.zeros((H, W), np.uint8); cv2.fillPoly(m, [np.array(pts, np.int32)], 255, cv2.LINE_AA); m = m.astype(np.float32) / 255
    return cv2.GaussianBlur(m, (0, 0), blur) if blur > 0 else m
R_ = lambda x0, y0, x1, y1, blur=0.0: P([(x0, y0), (x1, y0), (x1, y1), (x0, y1)], blur)
ramp = lambda y_base, y_tip: np.clip((y_base - yy) / float(y_base - y_tip), 0, 1)
RIGIDE = [
    [(105, 238), (485, 238), (485, 338), (455, 338), (458, 650), (398, 650), (398, 338), (212, 338), (208, 668), (142, 668), (148, 338), (105, 338)],   # arche
    [(1015, 222), (1408, 222), (1408, 372), (1338, 372), (1346, 692), (1062, 692), (1068, 478), (1092, 478), (1092, 372), (1015, 372)],                # puits
    [(672, 372), (908, 372), (908, 645), (672, 645)],                                                                                                    # séchoir
    [(812, 505), (952, 505), (952, 645), (812, 645)],                                                                                                    # panier
    [(925, 95), (1075, 95), (1075, 298), (925, 298)],                                                                                                    # moulin
    [(279, 276), (348, 276), (348, 410), (279, 410)],                                                                                                    # lanterne (elle a sa propre découpe)
]
def rigide():
    rig = np.zeros((H, W), np.float32)
    for q in RIGIDE: rig = np.maximum(rig, P(q))
    return cv2.GaussianBlur(cv2.dilate(rig, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9))), (0, 0), 3.0)
def m1(im):
    """Masque du lieu, fait sur l'image d'été de jour : (herbes suspendues, vent, eau) dans l'ordre B, G, R."""
    lab = cv2.cvtColor(im, cv2.COLOR_BGR2LAB).astype(np.float32); Lc, ac, bc = lab[..., 0], lab[..., 1], lab[..., 2]
    # ---------------- eau ----------------
    eau = eaumod.eau(im)
    # ---------------- végétation (par la couleur) ----------------
    chroma = np.hypot(ac - 128, bc - 128)
    vert = np.clip((122.0 - ac) / 4.0, 0, 1) * np.clip((bc - 131.0) / 4.0, 0, 1)                 # verts
    mauve = np.clip((ac - 131.0) / 3.0, 0, 1) * np.clip((125.0 - bc) / 4.0, 0, 1)                # lavande
    rose = np.clip((ac - 143.0) / 4.0, 0, 1) * np.clip((150 - bc) / 6.0, 0, 1)
    jaune = np.clip((bc - 158.0) / 6.0, 0, 1) * np.clip((Lc - 150) / 20.0, 0, 1)
    veg = np.clip(vert + mauve + rose + jaune, 0, 1)
    veg = cv2.GaussianBlur(cv2.morphologyEx(veg, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9))), (0, 0), 2.0)
    rig = rigide()
    pierre = np.clip((14.0 - chroma) / 5.0, 0, 1) * (yy > 380)                                    # pierres grises du chemin, du muret, de la rive
    pierre = cv2.GaussianBlur(cv2.dilate(cv2.morphologyEx(pierre, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8)), np.ones((7, 7), np.uint8)), (0, 0), 2.5)
    # ambiance : toute l'herbe bouge un peu, davantage au premier plan
    prof = np.interp(yy, [230, 420, 640, 900], [0.08, 0.13, 0.20, 0.28]).astype(np.float32)
    vent = veg * prof
    # arbres : le feuillage frémit
    for (x0, y0, x1, y1, v) in ((0, 92, 178, 338, 0.32), (498, 220, 614, 338, 0.26), (1352, 78, 1548, 322, 0.32), (1540, 128, 1600, 335, 0.22), (836, 228, 906, 292, 0.14), (1036, 222, 1086, 284, 0.14)):
        vent = np.maximum(vent, veg * R_(x0, y0, x1, y1, 6.0) * v)
    # plantes vedettes : pied fixe, tête qui plie   (x0, y0, x1, y1, y du pied, y de la tête, force)
    VEDETTES = [
        (-30, 655, 228, 852, 850, 672, 1.00),      # lavandes du premier plan
        (222, 786, 312, 892, 890, 796, 0.80),     # fleurs roses
        (-30, 778, 232, 900, 900, 792, 0.50),       # grandes feuilles du coin
        (120, 682, 222, 768, 768, 690, 0.55),     # petites fleurs jaunes et blanches
        (1468, 582, 1630, 842, 842, 592, 1.00),   # quenouilles du premier plan
        (1402, 368, 1630, 548, 548, 382, 0.70),   # roseaux du fond de l'étang
        (1100, 772, 1630, 900, 900, 792, 0.85),   # marguerites et coquelicots
        (1333, 532, 1402, 646, 646, 546, 0.60),   # fleurs au pied du puits
        (1392, 596, 1464, 657, 657, 600, 0.70),   # touffe d'herbe de la rive
        (896, 428, 1014, 524, 524, 440, 0.42),    # lavande derrière le séchoir
        (1098, 432, 1218, 522, 522, 442, 0.36),
        (196, 402, 348, 482, 482, 410, 0.38),     # lavande sous l'arche
        (-30, 382, 152, 472, 472, 390, 0.38),
        (462, 542, 645, 612, 612, 548, 0.45),     # fleurs du muret
        (348, 498, 402, 592, 592, 502, 0.45),
        (330, 880, 1100, 900, 900, 860, 0.30),
    ]
    def zone(x0, y0, x1, y1, yb, yt):
        # pied fixe, tête qui plie, et retour doux à zéro au-dessus de la plante et sur les côtés
        h = float(yb - yt); r = np.clip((yb - yy) / h, 0, 1); r = r * r * (3 - 2 * r)
        haut = np.clip((yy - (yt - 0.45 * h)) / (0.45 * h), 0, 1); haut = haut * haut * (3 - 2 * haut)
        cote = np.clip((xx - x0) / 26.0, 0, 1) * np.clip((x1 - xx) / 26.0, 0, 1); cote = cote * cote * (3 - 2 * cote)
        return r * haut * cote
    for (x0, y0, x1, y1, yb, yt, v) in VEDETTES:
        vent = np.maximum(vent, veg * zone(x0 - 10, y0, x1 + 10, y1, yb, yt) * v)
    # têtes brunes des quenouilles : elles suivent leurs tiges
    brun = np.clip((ac - 136.0) / 4.0, 0, 1) * np.clip((bc - 138.0) / 5.0, 0, 1) * np.clip((150 - Lc) / 30.0, 0, 1)
    brun = cv2.GaussianBlur(cv2.dilate(brun, np.ones((5, 5), np.uint8)), (0, 0), 2.0)
    vent = np.maximum(vent, brun * zone(1458, 582, 1640, 842, 842, 592)); vent = np.maximum(vent, brun * zone(1392, 368, 1640, 548, 548, 382) * 0.7)
    vent *= (1 - rig) * (1 - 0.85 * pierre) * (1 - 0.9 * eau)
    vent = cv2.GaussianBlur(vent, (0, 0), 1.5) * np.clip(xx / 12.0, 0, 1) * np.clip((1599 - xx) / 12.0, 0, 1)      # rien ne s'étire au bord de l'image
    # ---------------- herbes suspendues du séchoir : attache fixe, bas qui balance ----------------
    BOTTES = [(700, 404, 736, 496), (738, 404, 773, 494), (768, 400, 806, 486), (804, 396, 836, 476), (832, 394, 860, 478), (866, 410, 902, 484),
              (698, 508, 742, 592), (738, 510, 777, 598), (774, 506, 806, 582), (804, 500, 832, 548), (830, 496, 860, 538)]
    pend = np.zeros((H, W), np.float32)
    for (x0, y0, x1, y1) in BOTTES:
        r = np.clip((yy - (y0 + 8)) / float(y1 - y0 - 8), 0, 1) ** 1.3
        pend = np.maximum(pend, R_(x0 + 3, y0, x1 - 3, y1 + 4, 2.5) * r)
    # les barres et les poteaux du séchoir restent fixes
    bois = np.maximum.reduce([R_(672, 396, 905, 416), R_(672, 494, 905, 520), P([(686, 372), (712, 372), (706, 645), (678, 645)]), P([(856, 372), (880, 372), (848, 520), (836, 520)]), P([(872, 372), (896, 372), (906, 600), (884, 600)])])
    pend *= 1 - cv2.GaussianBlur(cv2.dilate(bois, np.ones((5, 5), np.uint8)), (0, 0), 1.5)
    panier = P([(818, 532), (950, 532), (950, 645), (818, 645)]); pend *= 1 - cv2.GaussianBlur(panier, (0, 0), 2.0)
    return np.dstack([pend, vent, eau])
def m2(im):
    """Masque de la saison, fait sur l'image de jour : (ciel à part), moulin, brume."""
    lab = cv2.cvtColor(im, cv2.COLOR_BGR2LAB).astype(np.float32); Lc, ac, bc = lab[..., 0], lab[..., 1], lab[..., 2]; chroma = np.hypot(ac - 128, bc - 128); rig = rigide()
    pale = np.clip((Lc - 168) / 40.0, 0, 1) * np.clip((24.0 - chroma) / 12.0, 0, 1)
    bande = np.clip((yy - 150) / 60.0, 0, 1) * np.clip((345 - yy) / 50.0, 0, 1)
    brume = cv2.GaussianBlur(pale * bande, (0, 0), 6.0)
    loin = np.clip((yy - 250) / 40.0, 0, 1) * np.clip((420 - yy) / 90.0, 0, 1) * np.clip((Lc - 150) / 40.0, 0, 1)
    brume = np.maximum(brume, cv2.GaussianBlur(loin, (0, 0), 8.0) * 0.45) * (1 - rig * 0.9)
    tour = cv2.GaussianBlur(np.maximum(P(geo.CORPS), P(geo.COIFFE)), (0, 0), 1.2)
    return brume, tour
