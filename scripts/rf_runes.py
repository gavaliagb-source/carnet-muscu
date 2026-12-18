#!/usr/bin/env python3
"""Images des Runes du Puits des Runes (12.219.0).

Usage :
  python3 scripts/rf_runes.py <dossier>            une image par Rune, nommée <id>.png|jpg|jpeg|webp (ids de RF.RUNES, liste dans .claude/rf-runes-art.md)
  python3 scripts/rf_runes.py --arena              en attendant : repart des anciennes images de l'Arène (table ARENA ci-dessous), recadrées au centre
Options : --crop 0.72 (part du centre gardée), --grid 64 (pixels de côté), --cols 32 (couleurs), --fit (recadre sur le sujet, pour un fond uni)

Écrit assets/rf/runes/<id>.webp : la grille de pixels doublée (128 x 128), palette réduite, sans perte : le même grain que les figures des cartes.
Affiche ensuite la liste à mettre dans RNEW (rf-ui.js). Une image remplacée : monter RV dans rf-ui.js (le service worker garde les images).
"""
import os
import sys
from PIL import Image

# Runes qui avaient une image de l'Arène (assets/arena/rune_<nom>.webp)
ARENA = {'fureur': 'colere', 'orage': 'tempete', 'jumeaux': 'jumeaux', 'duelliste': 'duel', 'echo': 'echo', 'hydre': 'hydre', 'phenix': 'phenix', 'sang': 'soif', 'miroir': 'lien', 'glacon': 'sangfroid', 'forgeron': 'forgevive', 'lance': 'perce', 'acrobate': 'elan', 'sournois': 'chasseur', 'couronne': 'maitre', 'trinite': 'faux', 'banniere': 'egide', 'mystere': 'pacte', 'vampire': 'vampire', 'elixir': 'fiole', 'os': 'secours', 'cambrioleur': 'bourreau', 'randonneur': 'premier', 'bottes': 'rempart', 'fruit': 'festin', 'patience': 'sablier', 'eclaboussure': 'contagion', 'supernova': 'eternel'}
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'assets', 'rf', 'runes')


def opt(name, default):
    if name in sys.argv:
        return type(default)(sys.argv[sys.argv.index(name) + 1])
    return default


def fit_box(im, pad=.1):
    """Le sujet d'une image à fond uni : tout ce qui s'écarte de la couleur des coins."""
    w, h = im.size
    px = im.load()
    corners = [px[2, 2], px[w - 3, 2], px[2, h - 3], px[w - 3, h - 3]]
    bg = tuple(sum(c[i] for c in corners) // 4 for i in range(3))
    small = im.resize((96, 96), Image.BILINEAR)
    sp = small.load()
    xs, ys = [], []
    for y in range(96):
        for x in range(96):
            p = sp[x, y]
            if abs(p[0] - bg[0]) + abs(p[1] - bg[1]) + abs(p[2] - bg[2]) > 90:
                xs.append(x)
                ys.append(y)
    if len(xs) < 40:
        return None
    k = w / 96
    x0, x1, y0, y1 = min(xs) * k, (max(xs) + 1) * k, min(ys) * k, (max(ys) + 1) * k
    side = max(x1 - x0, y1 - y0) * (1 + 2 * pad)
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    side = min(side, w, h)
    x0 = min(max(0, cx - side / 2), w - side)
    y0 = min(max(0, cy - side / 2), h - side)
    return tuple(int(round(v)) for v in (x0, y0, x0 + side, y0 + side))


def make(src, dst, crop, grid, cols, fit):
    im = Image.open(src).convert('RGB')
    w, h = im.size
    s = min(w, h)
    im = im.crop(((w - s) // 2, (h - s) // 2, (w - s) // 2 + s, (h - s) // 2 + s))
    box = fit_box(im) if fit else None
    if box:
        im = im.crop(box)
    elif crop < 1:
        c = int(s * crop)
        o = (s - c) // 2
        im = im.crop((o, o, o + c, o + c))
    small = im.resize((grid, grid), Image.LANCZOS).quantize(cols, method=Image.MEDIANCUT, dither=Image.NONE).convert('RGB')
    small.resize((grid * 2, grid * 2), Image.NEAREST).save(dst, 'WEBP', lossless=True, quality=100, method=6)


def main():
    crop, grid, cols, fit = opt('--crop', .72), opt('--grid', 64), opt('--cols', 32), '--fit' in sys.argv
    os.makedirs(OUT, exist_ok=True)
    jobs = []
    if '--arena' in sys.argv:
        for rid, pic in ARENA.items():
            jobs.append((rid, os.path.join(ROOT, 'assets', 'arena', 'rune_%s.webp' % pic)))
    else:
        folders = [a for a in sys.argv[1:] if os.path.isdir(a)]
        if not folders:
            print(__doc__)
            sys.exit(1)
        for name in sorted(os.listdir(folders[0])):
            rid, ext = os.path.splitext(name)
            if ext.lower() in ('.png', '.jpg', '.jpeg', '.webp'):
                jobs.append((rid, os.path.join(folders[0], name)))
    done = []
    for rid, src in jobs:
        if not os.path.exists(src):
            print('absent :', src)
            continue
        make(src, os.path.join(OUT, rid + '.webp'), crop if '--arena' in sys.argv or '--crop' in sys.argv else 1, grid, cols, fit)
        done.append(rid)
    size = sum(os.path.getsize(os.path.join(OUT, r + '.webp')) for r in done)
    print('%d images, %d Ko' % (len(done), size // 1024))
    print("RNEW : '%s'" % ' '.join(done))


if __name__ == '__main__':
    main()
