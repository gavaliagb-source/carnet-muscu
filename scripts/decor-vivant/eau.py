"""Cache de l'eau de l'étang (unités 1600)."""
import numpy as np, cv2
RIVE = [(1349, 520), (1400, 523), (1432, 521), (1437, 534), (1470, 538), (1506, 539), (1514, 546), (1600, 546), (1600, 792), (1560, 794), (1510, 780), (1445, 771), (1436, 766), (1400, 757), (1364, 746), (1355, 722), (1361, 716), (1400, 713), (1424, 703), (1432, 701), (1470, 697), (1484, 685), (1479, 668), (1456, 655), (1425, 658), (1411, 668), (1400, 646), (1372, 632), (1350, 600), (1347, 560)]
def eau(im):
    lab = cv2.cvtColor(im, cv2.COLOR_BGR2LAB).astype(np.float32); bc = lab[..., 2]
    m = np.zeros(im.shape[:2], np.uint8); cv2.fillPoly(m, [np.array(RIVE, np.int32)], 255)
    yy, xx = np.mgrid[0:im.shape[0], 0:im.shape[1]]
    plante = (cv2.GaussianBlur(bc, (0, 0), 0.8) > 139.5) & ((yy > 588) | (xx < 1400))          # herbes, quenouilles, fleurs devant l'eau
    Lc = lab[..., 0]; bh = cv2.morphologyEx(Lc, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9))) - Lc
    pres = ((xx > 1455) & (yy > 585)) | ((xx < 1470) & (yy > 585) & (yy < 662)) | (xx < 1400)                     # là où des plantes passent devant l'eau
    plante = plante | ((bh > 28) & (Lc < 120) & pres)                                                                # tiges fines et contours sombres des feuilles
    plante = cv2.dilate(plante.astype(np.uint8), np.ones((3, 3), np.uint8)) > 0
    pur = ((m > 0) & ~plante).astype(np.uint8)
    pur = cv2.morphologyEx(pur, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    # rien ne bouge à moins de 2 px d'une rive, d'une pierre ou d'une plante ; plein effet à 8 px
    d = cv2.distanceTransform(pur, cv2.DIST_L2, 5); w = np.clip((d - 2.0) / 6.0, 0, 1); w = w * w * (3 - 2 * w)
    nenu = np.clip((cv2.GaussianBlur(bc, (0, 0), 1.5) - 145.0) / 4.0, 0, 1) * (yy <= 588) * (xx >= 1400)     # nénuphars : bougent moins
    w *= (1 - 0.55 * cv2.GaussianBlur(nenu.astype(np.float32), (0, 0), 1.5))
    return np.clip(w, 0, 1).astype(np.float32)
if __name__ == '__main__':
    import sys
    im = cv2.resize(cv2.imread(sys.argv[1]), (1600, 900), interpolation=cv2.INTER_AREA); w = eau(im)
    x0, y0, x1, y1 = 1300, 480, 1600, 820; ov = im.astype(np.float32); ov[..., 2] = ov[..., 2] * (1 - 0.55 * w) + 255 * 0.55 * w; ov[..., 0] *= (1 - 0.3 * w)
    cv2.imwrite(sys.argv[2], cv2.resize(np.hstack([im[y0:y1, x0:x1], ov[y0:y1, x0:x1].astype(np.uint8)]), None, fx=1.6, fy=1.6, interpolation=cv2.INTER_CUBIC), [cv2.IMWRITE_JPEG_QUALITY, 88])
