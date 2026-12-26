"""Carte du Village : ce qui bouge au sol. Le vent dans les arbres et les buissons, l'eau calme et l'eau qui tombe, pour le fond et pour chaque calque de bâtiment
   (chaque calque est un morceau de la scène : ses arbres et son eau sont les siens).
   Trois familles de dessins : « été » (les six thèmes de printemps, d'été et d'automne, de jour et de nuit : le même dessin recoloré, tout est cherché sur l'été de jour),
   « hiver de jour » (d'autres bâtiments) et « hiver de nuit » (les bâtiments de l'été sous la neige, mais sa glace à lui). L'hiver, pas de vent : les arbres sont nus ou chargés de neige."""
import cv2, numpy as np, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from vcom import *
import veau
FAMILLES = {'': 'day', '-hj': 'winter-day', '-hn': 'winter-night'}        # suffixe des fichiers -> thème où l'on cherche l'eau
def gros(m, aire):
    n, lbl, st, _ = cv2.connectedComponentsWithStats(m.astype(np.uint8), 8); ok = np.zeros(n, bool); ok[1:] = st[1:, cv2.CC_STAT_AREA] >= aire; return ok[lbl]
def feuillage(im):
    """Arbres et buissons (pas l'herbe rase, pas les toits) : vert assez sombre et touffu. Rend un poids de 0 à 1, nul au bord de chaque touffe."""
    lab = cv2.cvtColor(im, cv2.COLOR_BGR2LAB).astype(np.float32); L = cv2.GaussianBlur(lab[..., 0], (0, 0), 1.5); a = cv2.GaussianBlur(lab[..., 1], (0, 0), 1.5); b = cv2.GaussianBlur(lab[..., 2], (0, 0), 1.5)
    vert = (a < 119) & (b > 133) & (L < 150) & (L > 28)
    vert = gros(cv2.morphologyEx(vert.astype(np.uint8), cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))) > 0, 500)
    # une touffe a du relief (des paquets de feuilles) ; une pelouse est plate : elle bouge moins
    g = lab[..., 0]; rel = np.sqrt(np.maximum(cv2.GaussianBlur(g * g, (0, 0), 5) - cv2.GaussianBlur(g, (0, 0), 5) ** 2, 0)); touffu = 0.35 + 0.65 * lisse(5, 11, rel)
    d = cv2.distanceTransform(vert.astype(np.uint8), cv2.DIST_L2, 3); w = np.clip(d / 9.0, 0, 1) * vert * touffu
    w[1090:1290, 900:1060] = 0                                 # la serre de l'Alchimiste est verte, mais c'est du verre
    return w
def libre(th, b, lv, marge=0, seuil=22):
    """Vrai là où le calque montre le même terrain que le fond (le bâtiment ne l'a pas recouvert). Un toit enneigé peut avoir, par endroits, la couleur de l'eau gelée du fond :
       on exige que tout le voisinage soit pareil."""
    d = np.abs(cv2.GaussianBlur(assemble(th, {b: lv}), (0, 0), 1.0).astype(np.float32) - cv2.GaussianBlur(fond(th), (0, 0), 1.0).astype(np.float32)).max(2)
    k = 9 + 2 * marge; s = cv2.erode((d < seuil).astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (k, k)))
    return cv2.dilate(s, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))) > 0
def masques(fam, b=None, lv=0):
    """Carte entière, canaux dans l'ordre d'OpenCV : B eau qui tombe, V vent, R eau calme. Sans bâtiment : le fond."""
    th = FAMILLES[fam]; hiver = fam != ''
    e = veau.eau(fond(th), hiver)
    if b:
        # l'hiver de nuit reprend les bâtiments de l'été (plus larges de quelques pixels sous la neige) ; l'hiver de jour a les siens
        # (et ce que son propre dessin ajoute devant l'eau, un lampadaire par exemple, se voit à un écart net avec son fond)
        lib = libre('day', b, lv, 4) & libre(th, b, lv, 0, 48) if fam == '-hn' else libre(th, b, lv)
        e = cv2.GaussianBlur((gros((e > 0.5) & lib, 120)).astype(np.float32), (0, 0), 1.2)
    ch = veau.chutes()
    v = np.zeros_like(e) if hiver else feuillage(assemble('day', {b: lv}) if b else fond('day')) * (e < 0.2)
    return np.dstack([e * ch, v, e * (1 - ch)])
def demi(m): return cv2.resize((np.clip(m, 0, 1) * 255).astype(np.uint8), None, fx=0.5, fy=0.5, interpolation=cv2.INTER_AREA)
def fabrique(out, q=88):
    """Par famille : le fond (carte entière) et, pour chaque bâtiment, ses cinq niveaux côte à côte (la boîte du calque), à demi-taille."""
    for fam in FAMILLES:
        cv2.imwrite(f'{out}/village-m1{fam}.webp', demi(masques(fam)), [cv2.IMWRITE_WEBP_QUALITY, q])
        for b in ORDRE:
            x, y, w, h = BOX[b]; t = np.hstack([demi(masques(fam, b, lv)[y:y + h, x:x + w]) for lv in range(1, 6)])
            cv2.imwrite(f'{out}/village-m1-{b}{fam}.webp', t, [cv2.IMWRITE_WEBP_QUALITY, q])
