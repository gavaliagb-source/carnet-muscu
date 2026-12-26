"""Intérieur des bâtiments : aide à relever les mesures de DV_PIECES (src/js/village/decor-pieces.js). Rien n'est fabriqué ici : les pièces n'ont pas de textures.
   Pour chaque point donné à l'œil, trouve la flamme la plus proche (la plus grande tache claire et chaude) et rend sa boîte : [x du milieu, y du bas, demi-largeur, hauteur].
   Écrit aussi l'image de la pièce avec les boîtes dessinées (flammes en vert, pendules en bleu clair, lueurs en rose) et une règle tous les 100 pixels, pour vérifier à l'œil.
   python3 scripts/decor-vivant/pieces/flammes.py '{"nom": "forge", "points": [[922, 525], [625, 378]], "pend": [[1282, 90, 190, 55]], "lue": [[998, 540, 70]]}'
   Une lanterne, une lampe ou des braises se notent ensuite avec une hauteur négative (leur lumière vacille, rien ne se déforme) : à décider en regardant l'image."""
import cv2, numpy as np, sys, json, os
ICI = os.path.dirname(os.path.abspath(__file__)); D = os.path.join(ICI, '..', '..', '..', 'assets', 'village', 'interiors') + os.sep; TMP = os.environ.get('RL_TMP', '/tmp/decor-vivant/pieces')
def flammes(nom, points, rayon=70):
    im = cv2.imread(D + nom + '.webp'); b, g, r = [im[..., i].astype(np.int32) for i in range(3)]
    chaud = ((r > 215) & (r - b > 70) & (g > 120)).astype(np.uint8)
    chaud = cv2.morphologyEx(chaud, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5)))
    n, lbl, st, cen = cv2.connectedComponentsWithStats(chaud, 8); out = []
    for (x, y) in points:
        best = None
        for i in range(1, n):
            if st[i, cv2.CC_STAT_AREA] < 12: continue
            x0, y0, w, h = st[i, 0], st[i, 1], st[i, 2], st[i, 3]; cx, cy = x0 + w / 2, y0 + h / 2; d = np.hypot(cx - x, cy - y)
            if d < rayon and (best is None or st[i, cv2.CC_STAT_AREA] > best[1]): best = (i, st[i, cv2.CC_STAT_AREA], x0, y0, w, h)
        if best is None: out.append(None); continue
        _, a, x0, y0, w, h = best; out.append([int(round(x0 + w / 2)), int(y0 + h), int(round(w / 2 * 1.15 + 2)), int(round(h * 1.2 + 3))])
    return im, out
def dessine(im, fl, pend, lue, sortie, f=0.75):
    o = im.copy()
    for q in fl:
        if q: x, y, hw, h = q; cv2.rectangle(o, (x - hw, y - h), (x + hw, y), (0, 255, 0), 2)
    for (x0, y0, L, W) in pend: cv2.rectangle(o, (x0 - W, y0), (x0 + W, y0 + L), (255, 255, 0), 2); cv2.circle(o, (x0, y0), 4, (0, 0, 255), -1)
    for l in lue: cv2.circle(o, (l[0], l[1]), l[2], (255, 0, 255), 2)
    for x in range(0, 1920, 100): cv2.line(o, (x, 0), (x, 14), (255, 255, 255), 2); cv2.putText(o, str(x), (x + 3, 30), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (255, 255, 255), 1, cv2.LINE_AA)
    for y in range(0, 1080, 100): cv2.line(o, (0, y), (14, y), (255, 255, 255), 2); cv2.putText(o, str(y), (16, y + 5), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (255, 255, 255), 1, cv2.LINE_AA)
    cv2.imwrite(sortie, cv2.resize(o, None, fx=f, fy=f, interpolation=cv2.INTER_AREA), [cv2.IMWRITE_JPEG_QUALITY, 88])
if __name__ == '__main__':
    cfg = json.loads(sys.argv[1]); im, fl = flammes(cfg['nom'], cfg['points'], cfg.get('rayon', 70)); print(cfg['nom'], json.dumps(fl))
    os.makedirs(TMP, exist_ok=True); dessine(im, fl, cfg.get('pend', []), cfg.get('lue', []), f"{TMP}/{cfg['nom']}.jpg"); print('à regarder :', f"{TMP}/{cfg['nom']}.jpg")
