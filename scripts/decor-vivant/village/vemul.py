"""Refait hors du jeu ce que decor-carte.js compose : le cache du ciel et le cache du sol d'un thème et de niveaux donnés (pour vérifier d'un coup d'œil)."""
import cv2, numpy as np, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from vcom import *
HS = 512; CIEL = ['monument', 'sanctuary', 'runes']
def lit(p, gris=False): return cv2.imread(p, cv2.IMREAD_GRAYSCALE if gris else cv2.IMREAD_COLOR)
def niveaux(n): return {b: n for b in ORDRE} if isinstance(n, int) else n
def ciel(out, th, niv, suffixe=None):
    niv = niveaux(niv); hiver = th.startswith('winter'); suf = ('-hiver' if th == 'winter-day' else '') if suffixe is None else suffixe
    m = lit(f'{out}/village-ciel' + ('-ruine' + ('-hiver' if hiver else '') if th in RUINE else '') + '.webp', True).astype(np.float32) / 255
    for b in ORDRE:
        if b not in CIEL or not niv.get(b): continue
        x, y, w, h = BOX[b]; hh = min(h, HS - y); pl = lit(f'{out}/village-silh-{b}{suf}.webp', True).astype(np.float32) / 255
        c, r = (niv[b] - 1) % 3, (niv[b] - 1) // 3; t = pl[r * hh:(r + 1) * hh, c * w:(c + 1) * w]; a = calque(th, b, niv[b])[:hh, :, 3].astype(np.float32) / 255
        m[y:y + hh, x:x + w] = m[y:y + hh, x:x + w] * (1 - a) + t * a
    return m
def sol(out, th, niv):
    fam = {'winter-day': '-hj', 'winter-night': '-hn'}.get(th, '')
    niv = niveaux(niv); m = cv2.resize(lit(f'{out}/village-m1{fam}.webp'), (W, H), interpolation=cv2.INTER_LINEAR).astype(np.float32) / 255
    for b in ORDRE:
        if not niv.get(b): continue
        x, y, w, h = BOX[b]; pl = lit(f'{out}/village-m1-{b}{fam}.webp'); w2 = w // 2; t = cv2.resize(pl[:, (niv[b] - 1) * w2:niv[b] * w2], (w, h), interpolation=cv2.INTER_LINEAR).astype(np.float32) / 255
        a = calque(th, b, niv[b])[..., 3:4].astype(np.float32) / 255; m[y:y + h, x:x + w] = m[y:y + h, x:x + w] * (1 - a) + t * a
    return m
def sur_ciel(out, th, niv, suffixe=None):
    im = assemble(th, niv)[:HS].astype(np.float32); k = ciel(out, th, niv, suffixe)[..., None] * 0.6; return (im * (1 - k) + np.array((0, 0, 255), np.float32) * k).astype(np.uint8)
def sur_sol(out, th, niv):
    im = assemble(th, niv).astype(np.float32); m = sol(out, th, niv); o = im * 0.5 + m[..., 1:2] * np.array((0, 255, 0), np.float32) * 0.5 + m[..., 2:3] * np.array((0, 0, 255), np.float32) * 0.8 + m[..., 0:1] * np.array((255, 0, 255), np.float32) * 0.8
    return np.clip(o, 0, 255).astype(np.uint8)
