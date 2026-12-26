"""Carte du Village : où est le ciel. Le fond a ses crêtes ; chaque calque de bâtiment (un morceau de la scène, pas une découpe) a sa propre silhouette devant le ciel."""
import cv2, numpy as np, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from vcom import *
HS = 512                                                    # hauteur de la bande de ciel (les crêtes descendent jusqu'à 493)
def zone(marge=3.0, doux=4.0):
    g = sol(); yy = np.mgrid[0:HS, 0:W][0].astype(np.float32); return np.clip((g[None, :] - marge - yy) / doux, 0, 1)
def gros(m, aire):
    n, lbl, st, _ = cv2.connectedComponentsWithStats(m.astype(np.uint8), 8); ok = np.zeros(n, bool); ok[1:] = st[1:, cv2.CC_STAT_AREA] >= aire; return ok[lbl]
def silhouette(th, b, lv):
    """Ciel visible dans le calque (1 = ciel), sur la boîte du calque coupée à HS. On compare le calque au fond du même thème, là où leurs ciels sont la même peinture
       (été et hiver de jour) : ce qui diffère est le bâtiment, ses drapeaux, sa fumée."""
    x, y, w, h = BOX[b]; h2 = min(h, HS - y)
    if h2 <= 0: return None
    L = calque(th, b, lv)[:h2]; F = fond(th)[y:y + h2, x:x + w]
    d = np.abs(cv2.GaussianBlur(L[..., :3], (0, 0), 0.8).astype(np.float32) - cv2.GaussianBlur(F, (0, 0), 0.8).astype(np.float32)).max(2)
    z = zone()[y:y + h2, x:x + w]; obj = (d > 15) & (z > 0)
    obj = gros(obj, 70)                                      # un grain isolé (le ciel du calque n'est pas tout à fait celui du fond) n'est pas un objet ; un drapeau, si
    # un nuage du calque qui n'est pas celui du fond ressemble à un objet, mais il est flou et n'a que des couleurs de ciel (bleu, blanc, gris clair). Un objet a des traits
    # nets (une tour grise en a) ou de la pierre, du bois, de l'ardoise, un drapeau : on ne garde que ce qui en est tout près, puis on rebouche ce qu'ils entourent
    # (un toit couvert de neige est blanc et lisse comme un nuage, mais il est fermé par son contour). Une fumée peinte, seule dans le ciel, part avec les nuages
    lab = cv2.cvtColor(L[..., :3], cv2.COLOR_BGR2LAB).astype(np.float32); dur = (lab[..., 2] > 134) | (lab[..., 1] > 134) | (lab[..., 0] < 70)
    g = cv2.cvtColor(L[..., :3], cv2.COLOR_BGR2GRAY).astype(np.float32); net = np.hypot(cv2.Sobel(g, cv2.CV_32F, 1, 0), cv2.Sobel(g, cv2.CV_32F, 0, 1)) > 120
    noyau = gros((dur | net) & obj, 12)
    obj = obj & (cv2.dilate(noyau.astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (15, 15))) > 0)
    vide = (~obj & (z > 0)).astype(np.uint8); n, lbl = cv2.connectedComponents(vide, connectivity=4)
    bord = np.unique(np.concatenate([lbl[0], lbl[:, 0], lbl[:, -1]])); obj = obj | ((vide > 0) & ~np.isin(lbl, bord))
    obj = gros(obj, 70)
    ciel = ~cv2.dilate(obj.astype(np.uint8), np.ones((2, 2), np.uint8)).astype(bool) & (z > 0)
    # le ciel pris dans un mur (une fenêtre, un créneau) reste fixe : seul compte le ciel relié au grand ciel
    n, lbl, st, _ = cv2.connectedComponentsWithStats(ciel.astype(np.uint8), 4); ok = np.zeros(n, bool); ok[1:] = st[1:, cv2.CC_STAT_AREA] >= 260
    doux = 1 - cv2.GaussianBlur((~ok[lbl]).astype(np.float32), (0, 0), 0.9) * 1.2
    return np.clip(doux, 0, 1) * z
RUINE_POLY = [(431, 512), (432.5, 404), (440, 399.5), (445, 403.5), (453, 407), (463, 405.5), (469, 407), (473, 410), (473, 425), (486, 421), (500, 413), (514, 405), (522.5, 403), (522.5, 390), (527, 386),
    (530, 378), (528, 370), (523, 362), (523, 297), (524, 294.5), (540, 292), (542.5, 297), (548, 301.5), (553, 309), (564, 313), (567, 318), (569, 311), (574, 305), (580, 302.5), (588, 302.5), (596, 306),
    (604, 309), (610, 306), (615, 301.5), (628, 298.5), (633.5, 297), (633.5, 285), (640, 279), (646, 275), (653, 268), (662, 267), (669, 270), (673, 275), (679, 277), (680, 294), (676, 306), (678, 318),
    (680, 322), (680, 338), (685, 346), (686.5, 350), (686.5, 363.5), (692, 367), (697, 372), (699, 377), (704, 377), (706, 369), (713, 367), (714, 362), (721, 360.5), (730.5, 366), (731, 398), (740, 407),
    (748, 416), (752, 419.5), (753, 418), (761, 419), (763.5, 424), (764.5, 434), (764, 470), (778, 471), (788, 477), (790, 469), (800, 465), (812, 461), (822, 465), (824, 512)]
def ruine(neige=False):
    """La grande ruine des fonds de printemps, d'automne et d'hiver de nuit (0 = ruine) : son contour, tracé à la main sur le fond de printemps (les cinq fonds se superposent).
       L'hiver, la neige la coiffe : on prend plus large."""
    m = np.zeros((HS * 4, W * 4), np.uint8); cv2.fillPoly(m, [(np.array(RUINE_POLY, np.float32) * 4).round().astype(np.int32)], 255)
    m = cv2.resize(m, (W, HS), interpolation=cv2.INTER_AREA).astype(np.float32) / 255; r = 4 if neige else 1
    m = cv2.dilate(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1, 2 * r + 1)))
    return np.clip(1 - cv2.GaussianBlur(m, (0, 0), 0.8) * 1.15, 0, 1)
