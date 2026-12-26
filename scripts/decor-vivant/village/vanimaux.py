"""Carte du Village : les animaux de la ferme (calque du Refuge), découpés pour qu'ils se promènent (demande du propriétaire, 26 déc. 2026 : « les animaux aussi dans la ferme »).
   Les quinze dessins du Refuge (cinq niveaux, trois familles : été, hiver de jour, hiver de nuit) placent les mêmes animaux presque au même endroit ; on donne donc un
   gabarit (une case par animal, à quelques pixels près), et le script trouve la forme exacte de chacun sur chaque dessin (même tri que pour ce qui pend dans les pièces :
   pieces/pendules.py) et range les formes dans une planche par famille : assets/village/lieux/vif/village-ani[-hj|-hn].webp (une rangée par niveau, les animaux
   côte à côte, du plus haut sur l'image au plus bas ; rouge : la forme de l'animal ; vert et bleu : sa place au sol, au plus juste puis un peu plus large, que le jeu
   rebouche lui-même avec les couleurs du thème affiché quand l'animal bouge ou s'éloigne).
   Il affiche le tableau « animaux » à recopier dans DV_CARTE (src/js/village/decor-carte.js) et, avec « verifier », écrit des images de contrôle dans $RL_TMP.
   python3 scripts/decor-vivant/village/vanimaux.py [verifier]        (une planche refaite garde son nom : augmenter DV_VER)"""
import cv2, numpy as np, sys, os, json, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'pieces'))
from vcom import *
import pendules as PD
OUT = os.path.join(ICI, '..', '..', '..', 'assets', 'village', 'lieux', 'vif')
BX, BY = BOX['refuge'][0], BOX['refuge'][1]
FAM = {'': 'day', '-hj': 'winter-day', '-hn': 'winter-night'}     # la famille de dessins et le thème où l'on relève les formes
# Gabarit : case (x0, y0, x1, y1) dans la case du Refuge ; pas (dx, dy) = le petit trajet, dans le sens où l'animal regarde ; durée du tour en secondes ; départ (0 à 1) ;
# genre : 0 = grand, tête haute (elle se baisse de temps en temps) ; 2 = grand qui broute déjà ; 1 = petit (poule, chevreau : il sautille et picore)
CHEVRE = {'chevre': ((164, 248, 220, 298), (-10, 1), 23, .10, 0), 'chevreau1': ((220, 234, 254, 262), (8, 3), 9, .35, 1), 'chevreau2': ((120, 264, 152, 294), (7, 2), 11, .70, 1), 'chevreau3': ((138, 292, 172, 324), (10, -2), 8, .05, 1)}
VACHES = {'vacheA': ((276, 342, 346, 404), (9, 2), 26, .0, 2), 'vacheB': ((352, 332, 424, 392), (-7, 1), 31, .5, 0), 'poule': ((432, 362, 466, 392), (-8, 3), 9, .2, 1)}
DEHORS = {'poule1': ((132, 464, 166, 502), (8, 0), 8, .6, 1), 'poule2': ((178, 476, 202, 502), (7, -1), 10, .15, 1), 'poule3': ((194, 470, 224, 502), (7, -1), 10, .15, 1)}
def gabarit(fam, lv):
    d = dict(VACHES)
    if lv == 1 or (fam == '-hj' and lv == 2): d.update(CHEVRE)       # la chèvre et ses petits : au niveau 1 (et au niveau 2 de l'hiver de jour)
    if fam != '-hj': d.update(DEHORS)                                 # les trois poules hors de l'enclos : pas dans l'hiver de jour
    return d

def forme(im, r):
    """La forme d'un animal : un ovale dans sa case, dont seul le cœur est sûr ; les couleurs (GrabCut) et la ressemblance avec le sol deviné font le reste."""
    x0, y0, x1, y1 = r; cx, cy = (x0 + x1) / 2 + BX, (y0 + y1) / 2 + BY; ax, ay = (x1 - x0) / 2, (y1 - y0) / 2
    poly = [(int(round(cx + ax * math.cos(a))), int(round(cy + ay * math.sin(a)))) for a in np.linspace(0, 2 * math.pi, 40, endpoint=False)]
    return PD.forme(im, dict(poly=[poly], bande=max(5, int(min(ax, ay) * .62)), seuil=13))[0]

def niveau(fam, lv):
    """Les animaux d'un dessin (nom, forme, case sur la carte, réglages du gabarit), du plus haut au plus bas sur l'image."""
    im = assemble(FAM[fam], {'refuge': lv}); G = gabarit(fam, lv); lst = []
    for nom, (r, pas, duree, depart, genre) in G.items():
        m = forme(im, r)
        if cv2.countNonZero(m) < 40: continue
        lst.append([nom, m, pas, duree, depart, genre])
    # deux animaux qui se touchent ne font qu'un (deux poules côte à côte marchent ensemble)
    seul = []
    for a in lst:
        for b in seul:
            if (cv2.dilate(a[1], PD.ell(2)) & b[1]).any(): b[1] |= a[1]; b[0] += '+' + a[0]; break
        else: seul.append(a)
    out = []
    for nom, m, pas, duree, depart, genre in seul:
        ys, xs = np.where(m > 0); mg = 8; case = (int(xs.min()) - mg, int(ys.min()) - mg, int(xs.max() - xs.min()) + 1 + 2 * mg, int(ys.max() - ys.min()) + 1 + 2 * mg)
        out.append(dict(nom=nom, m=m, case=case, pas=pas, duree=duree, depart=depart, genre=genre))
    out.sort(key=lambda a: a['case'][1] + a['case'][3])
    return im, out

def fabrique():
    table = {}
    for fam in FAM:
        rangs = [niveau(fam, lv)[1] for lv in range(1, 6)]; Hs = [max([a['case'][3] for a in r] or [1]) for r in rangs]; Wp = max(sum(a['case'][2] + 2 for a in r) for r in rangs)
        pl = np.zeros((sum(h + 2 for h in Hs), Wp, 3), np.uint8); y = 0; table[fam] = {}   # rouge : la forme de l'animal ; vert : sa place au sol, au plus juste ; bleu : sa place, plus large
        for lv, (r, h) in enumerate(zip(rangs, Hs), 1):
            x = 0; ligne = []
            for a in r:
                cx, cy, cw, ch = a['case']; alpha = np.clip((cv2.GaussianBlur(a['m'].astype(np.float32) / 255, (0, 0), 0.7) - 0.2) / 0.6, 0, 1)
                # sa place au sol : au plus juste (vert : sa forme et son trait de contour), puis plus large (bleu : avec son ombre et le bout de ses pattes)
                juste = cv2.GaussianBlur(cv2.dilate(a['m'], PD.ell(2)).astype(np.float32) / 255, (0, 0), 0.8); large = cv2.GaussianBlur(cv2.dilate(a['m'], PD.ell(5)).astype(np.float32) / 255, (0, 0), 1.2)
                for canal, src in ((2, alpha), (1, juste), (0, large)): pl[y:y + ch, x:x + cw, canal] = (src[cy:cy + ch, cx:cx + cw] * 255).astype(np.uint8)   # OpenCV range bleu, vert, rouge
                ligne.append([cx, cy, cw, ch, a['pas'][0], a['pas'][1], a['duree'], a['depart'], a['genre'], x]); x += cw + 2
            table[fam][lv] = [y, h, ligne]; y += h + 2   # la rangée du niveau : son y dans la planche, sa hauteur, puis [x, y, largeur, hauteur sur la carte ; pas x, y ; durée du tour ; départ ; genre ; x dans la planche]
        cv2.imwrite(os.path.join(OUT, f'village-ani{fam}.webp'), pl, [cv2.IMWRITE_WEBP_QUALITY, 101]); table[fam]['t'] = [int(pl.shape[1]), int(pl.shape[0])]
        print(f"village-ani{fam}.webp", pl.shape[1], 'x', pl.shape[0], [len(r) for r in rangs], flush=True)
    print('  animaux: ' + json.dumps(table).replace('"', ''))
    return table

def verifier():
    """Pour chaque dessin : les formes trouvées (trait rouge), les animaux seuls, et le sol bouché à leur place (ce que l'on voit quand ils s'éloignent)."""
    tmp = os.environ.get('RL_TMP', '/tmp/decor-vivant/village'); os.makedirs(tmp, exist_ok=True)
    for fam in FAM:
        for lv in range(1, 6):
            im, lst = niveau(fam, lv); x0, y0, x1, y1 = BX + 90, BY + 220, BX + 480, BY + 515; k = 2
            tout = np.zeros(im.shape[:2], np.uint8); place = np.zeros(im.shape[:2], np.uint8)
            for a in lst: tout |= a['m']; place |= cv2.dilate(a['m'], PD.ell(5))
            al = cv2.GaussianBlur(place.astype(np.float32) / 255, (0, 0), 1.2)[..., None]; vide = (im * (1 - al) + cv2.inpaint(im, cv2.dilate(place, PD.ell(2)), 4, cv2.INPAINT_TELEA) * al).astype(np.uint8)   # à peu près ce que le jeu rebouche
            z = lambda q, inter=cv2.INTER_CUBIC: cv2.resize(q[y0:y1, x0:x1], None, fx=k, fy=k, interpolation=inter)
            v = z(im).copy(); cnt, _ = cv2.findContours(z(tout, cv2.INTER_NEAREST), cv2.RETR_LIST, cv2.CHAIN_APPROX_NONE); cv2.drawContours(v, cnt, -1, (0, 0, 255), 1)
            cv2.putText(v, f'{FAM[fam]} niveau {lv}', (8, 20), cv2.FONT_HERSHEY_SIMPLEX, 0.6, (255, 255, 255), 2, cv2.LINE_AA)
            cv2.imwrite(f'{tmp}/animaux{fam}-{lv}.jpg', np.hstack([v, z(vide)]), [cv2.IMWRITE_JPEG_QUALITY, 86])
    print('à regarder :', tmp)

if __name__ == '__main__':
    verifier() if 'verifier' in sys.argv[1:] else fabrique()
