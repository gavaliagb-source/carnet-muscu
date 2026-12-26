"""Masques de la Vieille Carrière (unités 1600 x 900) : cascade qui tombe, bassin, fougères au vent, brume."""
import numpy as np, cv2
H, W = 900, 1600
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
def P(pts, blur=0.0):
    m = np.zeros((H, W), np.uint8); cv2.fillPoly(m, [np.array(pts, np.int32)], 255, cv2.LINE_AA); m = m.astype(np.float32) / 255
    return cv2.GaussianBlur(m, (0, 0), blur) if blur > 0 else m
CHUTE = [(1455, 222), (1497, 222), (1488, 300), (1481, 400), (1475, 500), (1476, 570), (1482, 596), (1470, 604), (1445, 612), (1442, 650), (1440, 700), (1425, 712), (1385, 712), (1385, 640), (1398, 600), (1400, 565), (1415, 500), (1424, 400), (1433, 300)]
BASSIN = [(1172, 712), (1185, 703), (1240, 700), (1290, 697), (1330, 691), (1365, 692), (1400, 700), (1450, 694), (1455, 705), (1462, 720), (1500, 735), (1506, 744), (1500, 756), (1480, 770), (1440, 780), (1400, 790), (1345, 798), (1335, 790), (1300, 770), (1235, 775), (1215, 765), (1170, 745)]
def zone(x0, y0, x1, y1, yb, yt):
    h = float(yb - yt); r = np.clip((yb - yy) / h, 0, 1); r = r * r * (3 - 2 * r)
    haut = np.clip((yy - (yt - 0.45 * h)) / (0.45 * h), 0, 1); haut = haut * haut * (3 - 2 * haut)
    cote = np.clip((xx - x0) / 24.0, 0, 1) * np.clip((x1 - xx) / 24.0, 0, 1); cote = cote * cote * (3 - 2 * cote)
    return r * haut * cote
def dedans(mask, marge=2.0, plein=6.0):
    d = cv2.distanceTransform(mask.astype(np.uint8), cv2.DIST_L2, 5); w = np.clip((d - marge) / plein, 0, 1); return (w * w * (3 - 2 * w)).astype(np.float32)
def m1(im):
    lab = cv2.cvtColor(im, cv2.COLOR_BGR2LAB).astype(np.float32); Lc, ac, bc = lab[..., 0], lab[..., 1], lab[..., 2]; chroma = np.hypot(ac - 128, bc - 128)
    bs = cv2.GaussianBlur(bc, (0, 0), 1.0); Ls = cv2.GaussianBlur(Lc, (0, 0), 1.0); cs = cv2.GaussianBlur(chroma, (0, 0), 1.0)
    vertp = (cv2.GaussianBlur(ac, (0, 0), 1.0) < 121) & (bs > 136)                           # fougères, mousse, herbe
    # la cascade : blanche ou bleutée, entre les rochers
    mc = np.zeros((H, W), np.uint8); cv2.fillPoly(mc, [np.array(CHUTE, np.int32)], 1)
    eauc = (mc > 0) & ((bs < 131) | ((Ls > 185) & (cs < 13))) & ~vertp
    eauc = cv2.morphologyEx(cv2.morphologyEx(eauc.astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8)), cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9)))
    n, lbl, st, _ = cv2.connectedComponentsWithStats(eauc, 8); keep = np.zeros((H, W), np.uint8)
    for j in range(1, n):
        if st[j, cv2.CC_STAT_AREA] > 300: keep[lbl == j] = 1
    flux = dedans(keep, 1.5, 5.0)
    # le bassin : tout ce qui n'est pas une plante devant l'eau
    mb = np.zeros((H, W), np.uint8); cv2.fillPoly(mb, [np.array(BASSIN, np.int32)], 1)
    bh = cv2.morphologyEx(Lc, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9))) - Lc
    plante = cv2.dilate((vertp | ((bh > 30) & (Lc < 95) & (yy > 735))).astype(np.uint8), np.ones((3, 3), np.uint8)) > 0
    eau = dedans((mb > 0) & ~plante, 2.0, 6.0)
    # le vent : seulement les plantes (les rochers moussus ne bougent pas)
    veg = cv2.GaussianBlur(cv2.morphologyEx(vertp.astype(np.float32), cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7))), (0, 0), 2.0)
    vent = np.zeros((H, W), np.float32)
    VEDETTES = [(-30, 700, 250, 900, 900, 722, 0.95), (1372, 712, 1640, 900, 900, 730, 0.95), (1478, 380, 1640, 572, 572, 400, 0.6), (1100, 786, 1400, 900, 900, 800, 0.5), (230, 760, 700, 900, 900, 790, 0.4), (1290, 745, 1400, 812, 812, 752, 0.6),
                (1180, 40, 1330, 150, 150, 52, 0.3), (1500, 60, 1640, 200, 200, 75, 0.35), (1060, 80, 1200, 200, 200, 95, 0.25), (540, 240, 720, 300, 300, 246, 0.2), (0, 560, 130, 700, 700, 575, 0.45)]
    for (x0, y0, x1, y1, yb, yt, v) in VEDETTES: vent = np.maximum(vent, veg * zone(x0 - 8, y0, x1 + 8, y1, yb, yt) * v)
    # les sapins : le feuillage frémit à peine
    for (x0, y0, x1, y1, v) in ((0, 118, 100, 345, 0.22), (300, 165, 372, 275, 0.14), (118, 270, 180, 345, 0.14), (878, 15, 1012, 165, 0.16), (812, 50, 870, 150, 0.12), (505, 270, 560, 340, 0.1)):
        vent = np.maximum(vent, veg * P([(x0, y0), (x1, y0), (x1, y1), (x0, y1)], 6.0) * v)
    vent *= (1 - np.clip(cv2.dilate(np.maximum(eau, flux), np.ones((5, 5), np.uint8)) * 1.5, 0, 1))
    vent = cv2.GaussianBlur(vent, (0, 0), 1.5) * np.clip(xx / 12.0, 0, 1) * np.clip((W - 1 - xx) / 12.0, 0, 1)
    return np.dstack([flux, vent, eau])                                   # B cascade, G vent, R bassin
def m2(im):
    lab = cv2.cvtColor(im, cv2.COLOR_BGR2LAB).astype(np.float32); Lc, ac, bc = lab[..., 0], lab[..., 1], lab[..., 2]; chroma = np.hypot(ac - 128, bc - 128)
    pale = np.clip((Lc - 170) / 40.0, 0, 1) * np.clip((22.0 - chroma) / 10.0, 0, 1)
    bande = np.clip((yy - 215) / 40.0, 0, 1) * np.clip((345 - yy) / 40.0, 0, 1) * np.clip((640 - xx) / 60.0, 0, 1)
    return cv2.GaussianBlur(pale * bande, (0, 0), 6.0), np.zeros((H, W), np.float32)
