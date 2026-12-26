"""Intérieur des bâtiments : découpe de ce qui pend (bannières, lanternes, bouquets, cordes, sacs) et mur repeint derrière, pour que l'objet se balance seul.
   Demande du propriétaire, 26 déc. 2026 : « un drapeau dans la guilde, le mur bouge aussi » (le moteur faisait glisser un rectangle entier de l'image).
   Chaque objet est donné par un contour tracé à la main (pendules_cfg.py). Le script l'affine (GrabCut : dans une bande de quelques pixels de part et d'autre du
   contour, ce sont les couleurs de l'objet et celles du mur qui décident), repeint le mur derrière l'objet, et range tout dans une planche par pièce :
   assets/village/interiors/vif/<pièce>-p.webp. Pour chaque objet, deux cases côte à côte : le mur repeint, puis la forme de l'objet en gris.
   Il affiche les lignes « pendules » et « planche » à recopier dans DV_PIECES (src/js/village/decor-pieces.js) et écrit des images de contrôle
   (contours, puis l'objet poussé à gauche et à droite) dans $RL_TMP, ou /tmp/decor-vivant/pieces.
   python3 scripts/decor-vivant/pieces/pendules.py [pièce ...]        (une planche refaite garde son nom : augmenter DV_VER dans src/js/village/decor-vivant.js)"""
import cv2, numpy as np, sys, os, json, math
ICI = os.path.dirname(os.path.abspath(__file__)); RAC = os.path.join(ICI, '..', '..', '..')
D = os.path.join(RAC, 'assets', 'village', 'interiors') + os.sep; TMP = os.environ.get('RL_TMP', '/tmp/decor-vivant/pieces')
sys.path.insert(0, ICI)
from pendules_cfg import PIECES
ANGLE = 0.054   # l'angle le plus grand que le moteur donne à un objet d'ampleur 1 (0.040 * 1.35, voir dv2Source)
LARGEUR = 1024  # largeur maximale d'une planche (aucune texture du décor vivant ne dépasse 2048 pixels de côté)

def ell(r): return cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1, 2 * r + 1))

def forme(im, o):
    """Le masque de l'objet (0 ou 255, taille de l'image) : contour tracé à la main, affiné par GrabCut dans une bande autour du contour."""
    H, W = im.shape[:2]; coque = np.zeros((H, W), np.uint8)
    for pg in o.get('poly', []): cv2.fillPoly(coque, [np.array(pg, np.int32)], 255)
    for (cx, cy, r) in o.get('ronds', []): cv2.circle(coque, (int(cx), int(cy)), int(r), 255, -1)
    fin = np.zeros((H, W), np.uint8)   # les parties fines (chaîne, cordon) : GrabCut les perd à côté d'un gros objet clair ; seule la ressemblance avec le mur décide
    for pg in o.get('fins', []): cv2.fillPoly(fin, [np.array(pg, np.int32)], 255)
    if o.get('gonfle'): coque = cv2.dilate(coque, ell(int(o['gonfle'])))   # un contour tracé au plus juste rogne le bout des feuilles : on l'élargit, la bande fera le tri
    corps = coque.copy(); coque = cv2.bitwise_or(coque, fin)
    if o.get('coupe') == 'poly': return coque, coque
    b = int(o.get('bande', 4)); ys, xs = np.where(coque > 0); m = 30
    x0, y0, x1, y1 = max(0, xs.min() - m), max(0, ys.min() - m), min(W, xs.max() + m + 1), min(H, ys.max() + m + 1)
    c = im[y0:y1, x0:x1]; q = coque[y0:y1, x0:x1]; qc = corps[y0:y1, x0:x1]; qf = fin[y0:y1, x0:x1]
    sur = cv2.erode(qc, ell(b)); large = cv2.dilate(q, ell(b))
    # le mur deviné derrière l'objet (rebouché depuis ses bords) et ce qui s'en écarte : sert plus bas à nettoyer la bande
    devine = cv2.inpaint(c, cv2.dilate(q, ell(2)), 5, cv2.INPAINT_TELEA)
    dE = np.sqrt(((cv2.cvtColor(c, cv2.COLOR_BGR2LAB).astype(np.float32) - cv2.cvtColor(devine, cv2.COLOR_BGR2LAB).astype(np.float32)) ** 2).sum(2)); dE = cv2.GaussianBlur(dE, (0, 0), 0.6)
    g = np.full(q.shape, cv2.GC_BGD, np.uint8); g[large > 0] = cv2.GC_PR_BGD; g[q > 0] = cv2.GC_PR_FGD; g[sur > 0] = cv2.GC_FGD
    for pg in o.get('coeur', []): cv2.fillPoly(g, [np.array([(x - x0, y - y0) for x, y in pg], np.int32)], int(cv2.GC_FGD))
    for pg in o.get('pas', []): cv2.fillPoly(g, [np.array([(x - x0, y - y0) for x, y in pg], np.int32)], int(cv2.GC_BGD))
    bg = np.zeros((1, 65), np.float64); fg = np.zeros((1, 65), np.float64)
    cv2.grabCut(c, g, None, bg, fg, 6, cv2.GC_INIT_WITH_MASK)
    a = (((g == cv2.GC_FGD) | (g == cv2.GC_PR_FGD)) * 255).astype(np.uint8); a[qf > 0] = 255
    # dans la bande, on retire ce qui ressemble au mur deviné (GrabCut garde volontiers un liseré de mur éclairé le long d'une lanterne)
    a[(sur == 0) & (dE < float(o.get('seuil', 9)))] = 0
    a = cv2.morphologyEx(a, cv2.MORPH_OPEN, ell(1))   # les barbes d'un ou deux pixels s'en vont
    # on garde les morceaux qui touchent le cœur de l'objet (ou les plus gros), on rebouche les trous d'épingle
    n, lab, st, _ = cv2.connectedComponentsWithStats(a, 8); garde = np.zeros_like(a)
    gros = max([st[i, cv2.CC_STAT_AREA] for i in range(1, n)] or [0])
    for i in range(1, n):
        if st[i, cv2.CC_STAT_AREA] >= max(12, gros * .03): garde[lab == i] = 255
    inv = cv2.bitwise_not(garde); n2, lab2, st2, _ = cv2.connectedComponentsWithStats(inv, 4)
    for i in range(1, n2):
        if st2[i, cv2.CC_STAT_AREA] < 10: garde[lab2 == i] = 255
    out = np.zeros((H, W), np.uint8); out[y0:y1, x0:x1] = garde
    return out, coque

def repeint(im, masque):
    """Le mur derrière l'objet : on rebouche sa place (un peu élargie) à partir de ce qui l'entoure, avec un grain léger pour ne pas laisser une plage lisse."""
    trou = cv2.dilate(masque, ell(3)); ys, xs = np.where(trou > 0); m = 24; H, W = im.shape[:2]
    x0, y0, x1, y1 = max(0, xs.min() - m), max(0, ys.min() - m), min(W, xs.max() + m + 1), min(H, ys.max() + m + 1)
    c = im[y0:y1, x0:x1]; t = trou[y0:y1, x0:x1]
    f = cv2.inpaint(c, t, 5, cv2.INPAINT_TELEA).astype(np.float32)
    g = cv2.cvtColor(c, cv2.COLOR_BGR2GRAY).astype(np.float32); hf = g - cv2.GaussianBlur(g, (0, 0), 1.8); sd = float(hf[t == 0].std()); rng = np.random.default_rng(11)
    n = cv2.GaussianBlur(rng.standard_normal(t.shape).astype(np.float32), (0, 0), 0.7); n *= min(sd, 4.0) * 0.4 / (n.std() + 1e-6)
    a = cv2.GaussianBlur((t > 0).astype(np.float32), (0, 0), 1.0)[..., None]
    out = im.copy(); out[y0:y1, x0:x1] = np.clip(c * (1 - a) + (f + n[..., None]) * a, 0, 255).astype(np.uint8)
    return out

def piece(nom, ecrire=True):
    im = cv2.imread(D + nom + '.webp'); objs = PIECES[nom]; cases = []
    for o in objs:
        masque, coque = forme(im, o); fond = repeint(im, masque)
        alpha = np.clip((cv2.GaussianBlur(masque.astype(np.float32) / 255, (0, 0), 0.8) - 0.2) / 0.6, 0, 1)   # bord doux, un rien resserré
        ys, xs = np.where(masque > 0); px, py = o['piv']; amp = o.get('amp', 1.0); L = int(ys.max() - py + 1)
        mx = int(math.ceil(ANGLE * amp * max(ys.max() - py, py - ys.min()))) + 5
        x0, y0, x1, y1 = [int(v) for v in (max(0, xs.min() - mx), max(0, ys.min() - 3), min(im.shape[1], xs.max() + mx + 1), min(im.shape[0], ys.max() + 4))]
        # témoin : un point bien à l'intérieur de l'objet, vers le bas (là où il bouge le plus)
        dist = cv2.distanceTransform(masque, cv2.DIST_L2, 3); bas = dist * (np.arange(im.shape[0])[:, None] > py + L * .45); ty, tx = np.unravel_index(int(np.argmax(bas)), bas.shape)
        cases.append(dict(o=o, masque=masque, coque=coque, fond=fond, alpha=alpha, r=(x0, y0, x1 - x0, y1 - y0), L=L, amp=amp, tem=(int(tx), int(ty))))
    # la planche : pour chaque objet, le mur repeint puis la forme en gris, rangés par étagères
    x = y = hmax = 0; Wp = 0
    for c in cases:
        w, h = c['r'][2], c['r'][3]; lw = 2 * w + 2
        if x and x + lw > LARGEUR: x = 0; y += hmax + 2; hmax = 0
        c['a'] = (x, y); x += lw + 2; hmax = max(hmax, h); Wp = max(Wp, x - 2)
    Hp = y + hmax; pl = np.zeros((Hp, Wp, 3), np.uint8)
    for c in cases:
        (x0, y0, w, h), (ax, ay) = c['r'], c['a']
        pl[ay:ay + h, ax:ax + w] = c['fond'][y0:y0 + h, x0:x0 + w]
        pl[ay:ay + h, ax + w + 2:ax + 2 * w + 2] = (c['alpha'][y0:y0 + h, x0:x0 + w] * 255).astype(np.uint8)[..., None]
    if ecrire:
        os.makedirs(D + 'vif', exist_ok=True); cv2.imwrite(D + 'vif/' + nom + '-p.webp', pl, [cv2.IMWRITE_WEBP_QUALITY, 92])
    lignes = [[o['piv'][0], o['piv'][1], c['L'], int(o.get('tissu', 0)), *c['r'], *c['a'], *c['tem']] + ([c['amp']] if c['amp'] != 1 else []) for c, o in ((c, c['o']) for c in cases)]
    print(f"  {nom}: pendules: {json.dumps(lignes)}, planche: [{Wp}, {Hp}]")
    return im, cases, pl

def controle(nom, im, cases):
    """Deux images à regarder : les contours (rouge : tracé à la main ; vert : forme gardée), puis chaque objet poussé à gauche, au repos et à droite."""
    os.makedirs(TMP, exist_ok=True); k = 3; vues = []; essais = []
    for c in cases:
        x0, y0, w, h = c['r']; m = 14; X0, Y0, X1, Y1 = max(0, x0 - m), max(0, y0 - m), min(im.shape[1], x0 + w + m), min(im.shape[0], y0 + h + m)
        z = lambda a, inter=cv2.INTER_CUBIC: cv2.resize(a[Y0:Y1, X0:X1], None, fx=k, fy=k, interpolation=inter)
        v = z(im).copy()
        for src, col in ((c['coque'], (0, 0, 255)), (c['masque'], (0, 255, 0))):
            cnt, _ = cv2.findContours(z(src, cv2.INTER_NEAREST), cv2.RETR_LIST, cv2.CHAIN_APPROX_NONE); cv2.drawContours(v, cnt, -1, col, 1)
        seul = z(im).copy(); seul[z(c['masque'], cv2.INTER_NEAREST) == 0] = (200, 60, 200)
        cv2.circle(v, ((c['o']['piv'][0] - X0) * k, (c['o']['piv'][1] - Y0) * k), 4, (255, 255, 0), -1); cv2.circle(v, ((c['tem'][0] - X0) * k, (c['tem'][1] - Y0) * k), 3, (255, 0, 255), -1)
        vues.append(np.hstack([v, seul, z(c['fond'])]))
        # le balancement, comme le moteur le dessine : le mur repeint là où l'objet était, puis l'objet pris un peu plus loin sur l'image
        px, py = c['o']['piv']; yy, xx = np.mgrid[0:im.shape[0], 0:im.shape[1]].astype(np.float32); ligne = []
        for s in (-1, 0, 1):
            ang = s * ANGLE * c['amp']; sx = xx + ang * (yy - py)
            a1 = cv2.remap(c['alpha'], sx, yy, cv2.INTER_LINEAR)[..., None]; obj = cv2.remap(im, sx, yy, cv2.INTER_LINEAR).astype(np.float32)
            a0 = np.clip(cv2.dilate(c['alpha'], ell(2)) * 6, 0, 1)[..., None]; mur = im * (1 - a0) + c['fond'] * a0   # le moteur montre le mur repeint un peu plus large que l'objet
            ligne.append(z(np.clip(mur * (1 - a1) + obj * a1, 0, 255).astype(np.uint8)))
        essais.append(np.hstack(ligne))
    for nomf, lst in (('contours', vues), ('balance', essais)):
        Wm = max(v.shape[1] for v in lst); cv2.imwrite(f'{TMP}/{nom}-{nomf}.jpg', np.vstack([cv2.copyMakeBorder(v, 0, 6, 0, Wm - v.shape[1], cv2.BORDER_CONSTANT, value=(30, 30, 30)) for v in lst]), [cv2.IMWRITE_JPEG_QUALITY, 88])
    print('  à regarder :', f'{TMP}/{nom}-contours.jpg', f'{TMP}/{nom}-balance.jpg')

if __name__ == '__main__':
    for nom in (sys.argv[1:] or list(PIECES)):
        im, cases, pl = piece(nom); controle(nom, im, cases)
