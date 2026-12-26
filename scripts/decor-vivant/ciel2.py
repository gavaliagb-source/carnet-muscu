"""Ciel d'un lieu où une grue et des arbres passent devant : cache du ciel pixel par pixel (au lieu de « tout ce qui est au-dessus du premier objet »),
   et bande de ciel faite du vrai ciel de l'image puis de son reflet."""
import numpy as np, cv2
def interp(pts, W, hors=-50.0):
    xs = np.arange(W, dtype=np.float32); g = np.interp(xs, [p[0] for p in pts], [p[1] for p in pts]).astype(np.float32)
    g[: int(np.ceil(pts[0][0]))] = np.nan; g[int(pts[-1][0]) + 1:] = hors; return g
def couleurs(im):
    lab = cv2.cvtColor(im, cv2.COLOR_BGR2LAB).astype(np.float32); L = cv2.GaussianBlur(lab[..., 0], (0, 0), 0.6)
    a = cv2.GaussianBlur(lab[..., 1], (0, 0), 1.0); b = cv2.GaussianBlur(lab[..., 2], (0, 0), 1.0)
    bh = cv2.morphologyEx(L, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9))) - L
    return L, a, b, bh
def gros(m, aire):
    n, lbl, st, _ = cv2.connectedComponentsWithStats(m.astype(np.uint8), 8); ok = np.zeros(n, bool); ok[1:] = st[1:, cv2.CC_STAT_AREA] >= aire; return ok[lbl]
def objets(im, C):
    """Ce qui passe devant le ciel, cherché seulement dans les boîtes données (ailleurs, rien ne gêne le ciel)."""
    H, W = im.shape[:2]; L, a, b, bh = couleurs(im); o = np.zeros((H, W), bool)
    for (x0, y0, x1, y1) in C.get('bois', ()):                                   # bois, cordes, traits d'encre devant un ciel clair
        s = np.s_[y0:y1, x0:x1]; o[s] |= (L[s] < C.get('bois_L', 172)) | ((b[s] > 133) & (L[s] < 218)) | (bh[s] > C.get('bois_bh', 9))
    for (x0, y0, x1, y1) in C.get('arbres', ()):                                 # sapins, nets ou noyés dans la brume
        s = np.s_[y0:y1, x0:x1]; t = ((a[s] < 122.5) & (b[s] > 122.5) & (L[s] < 206)) | (L[s] < 150) | ((b[s] > 133) & (L[s] < 215)) | (bh[s] > 14)
        o[s] |= cv2.morphologyEx(t.astype(np.uint8), cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))) > 0
    return gros(o, C.get('aire', 30))
def cache(im, C, plus=None):
    """Cache du ciel (1 = ciel) : au-dessus de la ligne du sol tracée à la main, moins les objets (grue, sapins). Rend aussi ce qu'il faut repeindre dans la bande."""
    H, W = im.shape[:2]; g = interp(C['sol'], W); yy = np.mgrid[0:H, 0:W][0].astype(np.float32)
    z = np.nan_to_num(np.clip((g[None, :] - C.get('marge', 0.5) - yy) / float(C.get('doux', 3.0)), 0, 1))
    o = objets(im, C)
    if plus is not None: o |= plus
    al = cv2.GaussianBlur(o.astype(np.float32), (0, 0), C.get('flou', 0.8)); m = (z * (1 - np.clip(al * 1.25, 0, 1))).astype(np.float32)
    r = int(C.get('retrait', 6)); trou = cv2.dilate(o.astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1, 2 * r + 1))) > 0
    trou |= np.nan_to_num(yy > g[None, :] - C.get('retrait_sol', 4.0), nan=1.0).astype(bool) | np.isnan(g)[None, :]
    return m, trou
def polygones(forme, polys):
    m = np.zeros(forme, np.uint8)
    for p in polys: cv2.fillPoly(m, [np.array(p, np.float32).round().astype(np.int32)], 1)
    return m > 0
def remplit(img, ok):
    """Remplit les trous d'une image par la couleur des pixels connus les plus proches, moyennée de plus en plus large avec la distance."""
    c = img * ok[..., None].astype(np.float32); w = ok.astype(np.float32); pyr = [(c, w)]
    while min(c.shape[:2]) > 2:
        t = (max(1, c.shape[1] // 2), max(1, c.shape[0] // 2)); c = cv2.resize(c, t, interpolation=cv2.INTER_AREA); w = cv2.resize(w, t, interpolation=cv2.INTER_AREA); pyr.append((c, w))
    c, w = pyr[-1]; moy = c.reshape(-1, 3).sum(0) / max(float(w.sum()), 1e-6); haut = np.where((w > 1e-3)[..., None], c / np.maximum(w, 1e-6)[..., None], moy[None, None, :])
    for c, w in reversed(pyr[:-1]):
        h2 = cv2.resize(haut, (c.shape[1], c.shape[0]), interpolation=cv2.INTER_CUBIC); a = np.clip(w * 1.5, 0, 1)[..., None]; haut = np.where((w > 1e-3)[..., None], c / np.maximum(w, 1e-6)[..., None], h2) * a + h2 * (1 - a)
    return haut
def bande2(im, m, trou0, hs, W, astres=None, graine=5, suite=320):
    """Bande de ciel de largeur W + suite. Les W premières colonnes : le ciel de l'image du jeu, à sa place, où tout ce qui n'est pas du ciel est repeint
       (le moteur montre « image + ciel déplacé - ciel en place » : cette partie doit donc être le vrai ciel, au pixel près).
       La suite : une éclaircie, qui referme la boucle sans nuage coupé ; le banc de nuages du bord gauche s'y prolonge un peu, en reflet."""
    top = im[:hs, :W].copy(); mm = m[:hs, :W]; trou = (trou0[:hs, :W] | (mm < 0.05)).astype(np.uint8) * 255; lune = None
    if astres is not None: t2, lune = astres(top, mm); trou = np.maximum(trou, t2)
    top[:, :8] = top[:, 15:7:-1]               # le bord gauche de l'image est plus pâle sur quelques pixels : il reste au bord, il ne voyage pas avec les nuages
    ok0 = trou == 0; labb = cv2.cvtColor(top, cv2.COLOR_BGR2LAB)[..., 2].astype(np.float32)
    ligne = np.zeros((hs, 3), np.float32); clair = np.zeros((hs, 3), np.float32); pl = pc = None
    for y in range(hs):                                                                          # par hauteur : la teinte moyenne du ciel, et celle du ciel sans nuage (le quart le plus bleu)
        v = top[y][ok0[y]]
        if len(v) > 60: bb = labb[y][ok0[y]]; pl = np.median(v, 0); pc = v[bb <= np.percentile(bb, 25)].mean(0)
        ligne[y] = pl if pl is not None else 0; clair[y] = pc if pc is not None else 0
    first = next((y for y in range(hs) if ok0[y].sum() > 60), 0); ligne[:first] = ligne[first]; clair[:first] = clair[first]
    ligne = cv2.GaussianBlur(ligne.reshape(hs, 1, 3), (1, 0), 0, sigmaY=8).reshape(hs, 3); clair = cv2.GaussianBlur(clair.reshape(hs, 1, 3), (1, 0), 0, sigmaY=14).reshape(hs, 3)
    def lisse(a, b, v): t = np.clip((v - a) / float(b - a), 0, 1); return t * t * (3 - 2 * t)
    dist = cv2.distanceTransform((trou > 0).astype(np.uint8), cv2.DIST_L2, 3)
    # ce qui est caché est repeint par la teinte du vrai ciel le plus proche, de plus en plus fondue à mesure qu'on s'éloigne (pyramide) :
    # rien n'y dessine la forme de la grue, de la falaise ou des montagnes
    pp = remplit(top.astype(np.float32), ok0); tl = lisse(15, 70, dist)[..., None]
    rep = cv2.GaussianBlur(pp, (0, 0), 2.0) * (1 - tl) + cv2.GaussianBlur(pp, (0, 0), 16) * tl          # loin de tout : encore plus fondu (pas de colonnes)
    # derrière la falaise : de vrais nuages, pris une demi-largeur plus à gauche
    dx = W // 2; src = np.roll(top, dx, axis=1).astype(np.float32); vu = np.roll(ok0, dx, axis=1).astype(np.uint8); vu[:, :dx] = 0
    wv = cv2.GaussianBlur(cv2.erode(vu, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (17, 17))).astype(np.float32), (0, 0), 7)
    xs = np.arange(W, dtype=np.float32); wv = (wv * (1 - np.clip((xs - (W - 130)) / 100.0, 0, 1))[None, :])[..., None]      # pas de nuage emprunté contre le raccord
    k = lisse(12, 52, dist)[..., None]; rep = rep * (1 - wv * k) + src * (wv * k)
    g = cv2.cvtColor(top, cv2.COLOR_BGR2GRAY).astype(np.float32); hf = g - cv2.GaussianBlur(g, (0, 0), 1.8); v = hf[ok0] if ok0.any() else hf.ravel(); sd = min(1.3 * 1.4826 * float(np.median(np.abs(v - np.median(v)))), 5.0)      # grain du papier, sans compter les étoiles ni les bords de nuage
    rng = np.random.default_rng(graine)
    def grain(l): n = cv2.GaussianBlur(rng.standard_normal((hs, l)).astype(np.float32), (0, 0), 0.7); return n * (sd / (n.std() + 1e-6))
    def nappe(l, amp, sig): f = cv2.GaussianBlur(rng.standard_normal((hs, l + 4 * sig)).astype(np.float32), (0, 0), sig)[:, 2 * sig:2 * sig + l]; return f / (np.abs(f).max() + 1e-6) * amp
    A = top.astype(np.float32); t3 = (trou > 0)[..., None]; A = np.where(t3, np.clip(rep + grain(W)[..., None] * (1 - wv * k), 0, 255), A)   # le vrai ciel n'est pas touché, même d'un pixel
    # la suite : éclaircie (ciel sans nuage de chaque hauteur, grain du papier), qui part de la dernière colonne et rejoint la première par un court reflet
    L = int(suite); xb = np.arange(L, dtype=np.float32)[None, :]
    # vers la fin de l'éclaircie, le ciel prend la teinte du bord gauche de l'image là où ce bord est du ciel dégagé (pas là où c'est un nuage)
    bord = cv2.GaussianBlur(A[:, 8:14].mean(1).reshape(hs, 1, 3), (1, 0), 0, sigmaY=6).reshape(hs, 3); u = lisse(20, 45, np.linalg.norm(bord - clair, axis=1))[:, None]
    arrivee = bord * (1 - u) + clair * u; e = lisse(L - 200, L - 50, xb)[..., None]
    calme = clair[:, None, :] * (1 - e) + arrivee[:, None, :] * e + nappe(L, 2.5, 45)[..., None] + grain(L)[..., None]
    w1 = (1 - lisse(8, 150, xb + (nappe(L, 40.0, 26) + nappe(L, 12.0, 9)) * np.clip(xb / 50.0, 0, 1)))[..., None]            # au départ : la teinte de la dernière colonne, qui s'efface
    fin_a = cv2.GaussianBlur(A[:, W - 6:].mean(1).reshape(hs, 1, 3), (1, 0), 0, sigmaY=3)
    B = calme * (1 - w1) + (fin_a + grain(L)[..., None]) * w1
    # à l'arrivée : le banc de nuages du bord gauche se prolonge en traîne (son reflet, étiré en longueur : pas de papillon), puis s'efface en festons
    d2 = (L - 1 - xb); r = min(L // 2, 150); mir = np.ascontiguousarray(A[:, :r][:, ::-1])
    doux = cv2.GaussianBlur(cv2.copyMakeBorder(mir, 0, 0, 80, 80, cv2.BORDER_REFLECT), (0, 0), sigmaX=24, sigmaY=3)[:, 80:80 + r] + grain(r)[..., None] * 0.7
    kd = lisse(2, 18, d2[:, L - r:])[..., None]; tr = np.zeros((hs, L, 3), np.float32); tr[:, L - r:] = mir * (1 - kd) + doux * kd
    w2 = (1 - lisse(12, 88, d2 + (nappe(L, 22.0, 20) + nappe(L, 8.0, 8)) * np.clip(d2 / 40.0, 0, 1)))[..., None]
    B = B * (1 - w2) + tr * w2
    return np.clip(np.hstack([A, B]), 0, 255).astype(np.uint8), lune, trou
SEUIL_FOND = 0.36
def etoiles(top, m, lune_r=5.0):
    """La nuit : ce qui doit rester fixe (étoiles, lune et son halo) est retiré de la bande ; le moteur le laisse alors à sa place.
       Une étoile : un petit point clair, rond, sur un fond sombre. Un reflet de lune sur un nuage n'en est pas une (il doit partir avec le nuage)."""
    g = cv2.cvtColor(top, cv2.COLOR_BGR2GRAY).astype(np.float32) / 255.0; ciel = m[:top.shape[0]] > 0.3
    fondl = cv2.GaussianBlur(cv2.medianBlur((g * 255).astype(np.uint8), 15).astype(np.float32) / 255.0, (0, 0), 3)      # le ciel sans ses points
    pic = g - fondl; cand = ((pic > 0.035) & ciel).astype(np.uint8)
    n, lbl, st, cen = cv2.connectedComponentsWithStats(cand, 8); trou = np.zeros(g.shape, np.uint8); lune = None
    for j in range(1, n):
        x, y, w, h, a = st[j]; 
        sel = lbl[y:y + h, x:x + w] == j; p = float(pic[y:y + h, x:x + w][sel].max())
        if (a > 110 or max(w, h) > 17) and not (p >= 0.3 and a <= 420 and max(w, h) <= 32): continue   # trop grand : un bord de nuage (sauf une grande étoile très claire)
        f = float(fondl[y:y + h, x:x + w][sel].mean())
        if p < (0.045 if a <= 20 and f < 0.26 else 0.07): continue                 # trop pâle pour être une étoile
        if f > SEUIL_FOND and p < 0.3: continue                                  # posé sur un nuage clair : un reflet, pas une étoile
        if a > 14 and a < 0.33 * w * h and p < 0.2: continue                      # filiforme et pâle : un trait de nuage (une étoile à branches est très claire)
        trou[y:y + h, x:x + w][sel] = 1
    trou = cv2.dilate(trou, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5)))
    n, lbl, st, cen = cv2.connectedComponentsWithStats(((g > 0.7) & ciel).astype(np.uint8), 8)
    for j in range(1, n):
        if st[j, cv2.CC_STAT_AREA] > 250:
            r = max(st[j, cv2.CC_STAT_WIDTH], st[j, cv2.CC_STAT_HEIGHT]) / 2.0; lune = [round(float(cen[j][0]), 1), round(float(cen[j][1]), 1), round(float(r), 1)]
            cv2.circle(trou, (int(cen[j][0]), int(cen[j][1])), int(r * lune_r), 1, -1)
    return (trou * 255).astype(np.uint8), lune
