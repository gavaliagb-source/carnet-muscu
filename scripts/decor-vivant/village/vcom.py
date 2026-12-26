"""Carte du Village : outils communs (lecture des fonds et des calques, assemblage comme dans le jeu)."""
import cv2, numpy as np, json, os
ICI = os.path.dirname(os.path.abspath(__file__)); D = os.environ.get('RL_CALQUES', os.path.join(ICI, '..', '..', '..', 'assets', 'village', 'layers') + os.sep)     # les fonds et les calques que le jeu affiche
W, H = 1080, 1920
ORDRE = ['monument', 'sanctuary', 'runes', 'forge', 'alchemy', 'house', 'refuge']                       # ordre d'empilement du jeu
BOX = {'house': [0, 1270, 530, 532], 'refuge': [582, 1328, 498, 550], 'monument': [290, 62, 610, 702], 'runes': [614, 292, 466, 684], 'forge': [0, 848, 574, 474], 'sanctuary': [0, 350, 540, 606], 'alchemy': [560, 868, 520, 492]}
THEMES = ['day', 'night', 'spring-day', 'spring-night', 'autumn-day', 'autumn-night', 'winter-day', 'winter-night']
RUINE = ['spring-day', 'spring-night', 'autumn-day', 'autumn-night', 'winter-night']                     # fonds où une grande ruine se dresse devant le ciel
def dossier(th): return D + ({'day': '', 'night': 'night/'}[th] if th in ('day', 'night') else th.replace('-', '/') + '/')
def fond(th): return cv2.imread(dossier(th) + 'base_stage0.webp')
def calque(th, b, lv):
    L = cv2.imread(dossier(th) + f'{b}_lvl{lv}.webp', cv2.IMREAD_UNCHANGED); x, y, w, h = BOX[b]
    if L.shape[1] != w or L.shape[0] != h: L = cv2.resize(L, (w, h), interpolation=cv2.INTER_AREA)
    return L
def assemble(th, niveaux):
    im = fond(th).astype(np.float32)
    for b in ORDRE:
        l = niveaux if isinstance(niveaux, int) else niveaux.get(b, 0)
        if not l: continue
        L = calque(th, b, l); x, y, w, h = BOX[b]; a = L[..., 3:4].astype(np.float32) / 255; im[y:y + h, x:x + w] = im[y:y + h, x:x + w] * (1 - a) + L[..., :3].astype(np.float32) * a
    return im.astype(np.uint8)
def sol():
    """Ligne des crêtes (y pour chaque x) : au-dessus, c'est le ciel. Tracée à la main sur le fond d'été puis collée au bord réel des montagnes."""
    return np.load(os.path.join(ICI, 'village-sol.npy'))
def lisse(a, b, v): t = np.clip((v - a) / float(b - a), 0, 1); return t * t * (3 - 2 * t)
