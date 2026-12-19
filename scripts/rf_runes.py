#!/usr/bin/env python3
"""Images du Puits des Runes : les Runes (12.220.0, éclaircissement en 12.221.0) et, depuis 12.228.0, les Parchemins,
les Grimoires, les Bons, les Tags, les Paquets et le Feu de camp.

Usage :
  python3 scripts/rf_runes.py <dossier>      une image carrée par Rune, nommée <id>.png|jpg|jpeg|webp
                                             (ids de RF.RUNES ; sujet de chaque Rune dans .claude/rf-runes-art.md)
Options : --size 192 (côté du fichier écrit), --q 90 (qualité WebP)
          --out assets/rf/cons (dossier d'arrivée, depuis la racine du dépôt ; assets/rf/runes sans l'option)
          --fill 0.82 (part du côté que le sujet occupe au plus), --keep 0.74 (part de l'image gardée au moins)
Les autres familles (ids de RF.CONS, RF.VOUCH, RF.TAGS, RF.PACKS, et « feu ») n'ont pas d'anneau de rareté sur leur tuile
et sont des sujets clairs, bien mesurés : --fill 0.9 --keep 0.55 (Tags, ronds : --fill 0.97). Dossiers et commandes
exactes dans .claude/rf-runes-art.md.

Les images du propriétaire (Gemini) sont déjà du pixel art sur un fond de pierre sombre : on ne les repasse dans
aucun filtre. Réduire leur palette ternit les couleurs vives, et une grille plus grosse efface les détails.
On fait seulement :
  1. un recadrage sur le sujet, pour qu'il ait à peu près la même taille dans toutes les tuiles. Il occupe 82 % du
     côté au plus : l'anneau de rareté couvre le bord de la tuile. Un sujet sombre sur fond sombre se mesure mal :
     on ne garde jamais moins de 74 % de l'image.
  2. un éclaircissement des images trop sombres (chauve-souris, corbeaux, trône…) : à 40 px un sujet sombre sur fond
     sombre ne se lit plus. Seulement si les tons clairs de l'image restent sous LIFT, et de 45 % au plus.
  3. une mise à 192 x 192 (une tuile fait 40 à 72 px à l'écran, soit 216 px au plus sur un téléphone), en WebP.

Écrit assets/rf/runes/<id>.webp et affiche les ids faits : les ajouter à RNEW dans rf-ui.js.
Une image remplacée garde son nom : monter RV dans rf-ui.js, sinon le service worker sert l'ancienne.
"""
import os
import sys
from PIL import Image, ImageEnhance

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'assets', 'rf', 'runes')
FILL = .82   # part du côté que le sujet occupe au plus
KEEP = .74   # part de l'image qu'on garde au moins
LIFT = 112   # niveau (0 à 255) que les tons clairs d'une tuile doivent atteindre
LIFT_MAX = 1.45


def opt(name, default):
    if name in sys.argv:
        return type(default)(sys.argv[sys.argv.index(name) + 1])
    return default


def subject(im, thr=40):
    """Boîte du sujet (0 à 1) : tout ce qui s'écarte du fond, lu sur le pourtour de l'image."""
    n = 128
    px = im.resize((n, n), Image.BILINEAR).load()
    ring = sorted((px[x, y] for x in range(n) for y in range(n) if x < 4 or y < 4 or x >= n - 4 or y >= n - 4), key=sum)
    bg = ring[len(ring) // 2]
    xs, ys = [], []
    for y in range(n):
        for x in range(n):
            p = px[x, y]
            if max(abs(p[0] - bg[0]), abs(p[1] - bg[1]), abs(p[2] - bg[2])) > thr:
                xs.append(x)
                ys.append(y)
    if len(xs) < 60:
        return None
    return min(xs) / n, (max(xs) + 1) / n, min(ys) / n, (max(ys) + 1) / n


def lift(im):
    """Gain à donner à une image trop sombre : on regarde le niveau sous lequel se trouvent 97 % des points du centre."""
    g = im.convert('L').resize((64, 64), Image.BILINEAR).crop((8, 8, 56, 56))
    hist, seen, p97 = g.histogram(), 0, 255
    for level, n in enumerate(hist):
        seen += n
        if seen >= .97 * 48 * 48:
            p97 = level
            break
    return min(LIFT_MAX, max(1.0, LIFT / max(1, p97)))


def make(src, dst, size, q, fill=FILL, keep=KEEP):
    im = Image.open(src).convert('RGB')
    w, h = im.size
    s = min(w, h)
    im = im.crop(((w - s) // 2, (h - s) // 2, (w - s) // 2 + s, (h - s) // 2 + s))
    box = subject(im)
    if box:
        side = min(1.0, max(keep, max(box[1] - box[0], box[3] - box[2]) / fill)) * s
        cx, cy = (box[0] + box[1]) / 2 * s, (box[2] + box[3]) / 2 * s
        x0 = min(max(0, cx - side / 2), s - side)
        y0 = min(max(0, cy - side / 2), s - side)
        im = im.crop((int(round(x0)), int(round(y0)), int(round(x0 + side)), int(round(y0 + side))))
    gain = lift(im)
    if gain > 1.02:
        im = ImageEnhance.Brightness(im).enhance(gain)
    im.resize((size, size), Image.LANCZOS).save(dst, 'WEBP', quality=q, method=6)
    return gain


def main():
    size, q, fill, keep = opt('--size', 192), opt('--q', 90), opt('--fill', FILL), opt('--keep', KEEP)
    out = os.path.join(ROOT, *opt('--out', 'assets/rf/runes').split('/'))
    skip = [sys.argv[i + 1] for i, a in enumerate(sys.argv[:-1]) if a.startswith('--')]
    folders = [a for a in sys.argv[1:] if os.path.isdir(a) and a not in skip]
    if not folders:
        print(__doc__)
        sys.exit(1)
    os.makedirs(out, exist_ok=True)
    done, lifted = [], []
    for name in sorted(os.listdir(folders[0])):
        rid, ext = os.path.splitext(name)
        if ext.lower() not in ('.png', '.jpg', '.jpeg', '.webp'):
            continue
        gain = make(os.path.join(folders[0], name), os.path.join(out, rid + '.webp'), size, q, fill, keep)
        done.append(rid)
        if gain > 1.02:
            lifted.append('%s x%.2f' % (rid, gain))
    total = sum(os.path.getsize(os.path.join(out, r + '.webp')) for r in done)
    print('%d images, %d Ko' % (len(done), total // 1024))
    print(' '.join(done))
    if lifted:
        print('éclaircies :', ', '.join(lifted))


if __name__ == '__main__':
    main()
