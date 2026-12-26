"""Masques du Bois d'Ambre (pixels de l'image 1344 x 756) : ruisseau qui coule, vent dans les feuillages, brume au fond."""
import numpy as np, cv2
H, W = 756, 1344
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
def P(pts, blur=0.0):
    m = np.zeros((H, W), np.uint8); cv2.fillPoly(m, [np.array(pts, np.int32)], 255, cv2.LINE_AA); m = m.astype(np.float32) / 255
    return cv2.GaussianBlur(m, (0, 0), blur) if blur > 0 else m
R_ = lambda x0, y0, x1, y1, blur=0.0: P([(x0, y0), (x1, y0), (x1, y1), (x0, y1)], blur)
RUISSEAU = [(1196, 470), (1288, 470), (1296, 520), (1344, 545), (1344, 582), (1300, 602), (1272, 630), (1228, 642), (1216, 662), (1218, 692), (1180, 708), (1142, 714), (1118, 738), (1105, 756), (860, 756), (860, 738), (900, 722), (1004, 712), (1004, 690), (1040, 668), (1092, 664), (1140, 640), (1150, 622), (1168, 604), (1188, 596), (1250, 588), (1262, 560), (1240, 530), (1214, 500)]
RIGIDE = [
    [(135, 268), (380, 268), (380, 548), (350, 548), (350, 330), (190, 330), (190, 560), (150, 560), (150, 320), (135, 320)],   # portail
    [(245, 290), (292, 290), (292, 372), (245, 372)],                                                                            # lanterne (elle a sa propre découpe)
    [(15, 440), (150, 440), (150, 552), (15, 552)], [(360, 440), (470, 440), (470, 522), (360, 522)],                            # barrières
    [(588, 440), (772, 440), (772, 548), (588, 548)],                                                                            # bûches et souche
    [(880, 140), (1095, 140), (1105, 400), (1185, 470), (1262, 562), (755, 562), (840, 470), (902, 380)],                        # le grand arbre et ses racines
    [(18, 70), (122, 70), (128, 445), (12, 445)],                                                                                # le tronc de gauche
]
def rigide():
    rig = np.zeros((H, W), np.float32)
    for q in RIGIDE: rig = np.maximum(rig, P(q))
    return cv2.GaussianBlur(cv2.dilate(rig, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9))), (0, 0), 3.0)
def zone(x0, y0, x1, y1, yb, yt):
    h = float(yb - yt); r = np.clip((yb - yy) / h, 0, 1); r = r * r * (3 - 2 * r)
    haut = np.clip((yy - (yt - 0.45 * h)) / (0.45 * h), 0, 1); haut = haut * haut * (3 - 2 * haut)
    cote = np.clip((xx - x0) / 22.0, 0, 1) * np.clip((x1 - xx) / 22.0, 0, 1); cote = cote * cote * (3 - 2 * cote)
    return r * haut * cote
PIERRES = [(1211, 604, 14, 9), (1247, 605, 17, 10), (1032, 715, 23, 12), (1160, 612, 10, 7)]      # pierres posées dans l'eau : (x, y, demi-largeur, demi-hauteur)
def eau_qui_coule(im):
    m = np.zeros((H, W), np.uint8); cv2.fillPoly(m, [np.array(RUISSEAU, np.int32)], 1)
    for (x, y, rx, ry) in PIERRES: cv2.ellipse(m, (x, y), (rx, ry), 0, 0, 360, 0, -1)
    # les traits d'encre épais (bord des pierres, herbes devant l'eau) ne coulent pas
    Lc = cv2.cvtColor(im, cv2.COLOR_BGR2LAB)[..., 0].astype(np.float32); bh = cv2.morphologyEx(Lc, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9))) - Lc
    m[(bh > 45) & (Lc < 70)] = 0
    d = cv2.distanceTransform(m, cv2.DIST_L2, 5); w = np.clip((d - 2.0) / 6.0, 0, 1); return (w * w * (3 - 2 * w)).astype(np.float32)
def m1(im):
    lab = cv2.cvtColor(im, cv2.COLOR_BGR2LAB).astype(np.float32); Lc, ac, bc = lab[..., 0], lab[..., 1], lab[..., 2]; chroma = np.hypot(ac - 128, bc - 128)
    flux = eau_qui_coule(im)
    vert = np.clip((123.0 - ac) / 4.0, 0, 1) * np.clip((bc - 131.0) / 4.0, 0, 1)
    veg = cv2.GaussianBlur(cv2.morphologyEx(vert, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9))), (0, 0), 2.0)
    rig = rigide()
    pierre = np.clip((13.0 - chroma) / 5.0, 0, 1) * (yy > 380)
    pierre = cv2.GaussianBlur(cv2.dilate(cv2.morphologyEx(pierre, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8)), np.ones((7, 7), np.uint8)), (0, 0), 2.5)
    # tout le feuillage frémit : davantage en haut des arbres et au premier plan
    prof = np.interp(yy, [0, 250, 400, 560, 756], [0.30, 0.22, 0.10, 0.20, 0.30]).astype(np.float32)
    vent = veg * prof
    VEDETTES = [(-30, 596, 175, 756, 756, 610, 0.9), (845, 612, 965, 730, 730, 622, 0.75), (1232, 582, 1374, 730, 730, 592, 0.85), (985, 548, 1130, 668, 668, 560, 0.5), (150, 640, 420, 756, 756, 660, 0.45), (1100, 690, 1374, 756, 756, 700, 0.5), (420, 660, 860, 756, 756, 690, 0.35)]
    for (x0, y0, x1, y1, yb, yt, v) in VEDETTES: vent = np.maximum(vent, veg * zone(x0 - 8, y0, x1 + 8, y1, yb, yt) * v)
    # l'arbuste roux près du ruisseau : ses tiges ne sont pas vertes
    roux = np.clip((ac - 134.0) / 4.0, 0, 1) * np.clip((bc - 138.0) / 5.0, 0, 1); roux = cv2.GaussianBlur(cv2.dilate(roux, np.ones((5, 5), np.uint8)), (0, 0), 2.0)
    vent = np.maximum(vent, roux * zone(1224, 582, 1374, 730, 730, 592) * 0.85)
    vent *= (1 - rig) * (1 - 0.85 * pierre) * (1 - np.clip(cv2.dilate(flux, np.ones((5, 5), np.uint8)) * 1.5, 0, 1))
    vent = cv2.GaussianBlur(vent, (0, 0), 1.5) * np.clip(xx / 12.0, 0, 1) * np.clip((W - 1 - xx) / 12.0, 0, 1)
    return np.dstack([flux, vent, np.zeros((H, W), np.float32)])           # B eau qui coule, G vent, R (pas d'eau calme)
def m2(im):
    lab = cv2.cvtColor(im, cv2.COLOR_BGR2LAB).astype(np.float32); Lc, ac, bc = lab[..., 0], lab[..., 1], lab[..., 2]; chroma = np.hypot(ac - 128, bc - 128)
    pale = np.clip((Lc - 165) / 40.0, 0, 1) * np.clip((26.0 - chroma) / 12.0, 0, 1)
    bande = np.clip((yy - 250) / 40.0, 0, 1) * np.clip((375 - yy) / 40.0, 0, 1) * np.clip((xx - 280) / 60.0, 0, 1) * np.clip((880 - xx) / 60.0, 0, 1)
    brume = cv2.GaussianBlur(pale * bande, (0, 0), 6.0) * (1 - rigide() * 0.9)
    return brume, np.zeros((H, W), np.float32)
