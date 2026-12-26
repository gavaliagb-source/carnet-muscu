"""Masque de la mine (pixels de l'image 1344 x 756) : le bassin sous les cristaux."""
import numpy as np, cv2
H, W = 756, 1344
BASSIN = [(866, 612), (900, 584), (935, 566), (965, 552), (1010, 545), (1045, 548), (1100, 545), (1150, 540), (1200, 543), (1240, 540), (1285, 556), (1330, 580), (1344, 592), (1344, 628), (1300, 642), (1255, 656), (1222, 676), (1185, 682), (1150, 668), (1105, 664), (1050, 678), (1000, 680), (950, 664), (905, 642)]
def m1(im):
    lab = cv2.cvtColor(im, cv2.COLOR_BGR2LAB).astype(np.float32); Lc, bc = lab[..., 0], lab[..., 2]
    m = np.zeros((H, W), np.uint8); cv2.fillPoly(m, [np.array(BASSIN, np.int32)], 1)
    bh = cv2.morphologyEx(Lc, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9))) - Lc
    m[(bh > 40) & (Lc < 60)] = 0                                                                        # traits d'encre épais du bord des pierres
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
    d = cv2.distanceTransform(m, cv2.DIST_L2, 5); w = np.clip((d - 2.0) / 7.0, 0, 1); eau = (w * w * (3 - 2 * w)).astype(np.float32)
    z = np.zeros((H, W), np.float32); return np.dstack([z, z, eau])
def m2(im): z = np.zeros((H, W), np.float32); return z, z
