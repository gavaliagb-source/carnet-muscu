"""Le ciel qui défile : (1) masque du ciel visible (au-dessus de la première chose dessinée dans chaque colonne),
   (2) bande de ciel complète et raccordée bord à bord, où tout ce qui n'est pas du ciel est repeint."""
import numpy as np, cv2
def horizon(im, ymax, seuil_trait=22, lum_trait=178, cfg=None):
    """Pour chaque colonne : le y de la première chose qui n'est pas du ciel (trait d'encre, couleur chaude ou verte, sombre)."""
    cfg = cfg or {}
    H, W = im.shape[:2]; lab = cv2.cvtColor(im, cv2.COLOR_BGR2LAB).astype(np.float32); L, a, b = lab[..., 0], lab[..., 1], lab[..., 2]
    Ls = cv2.GaussianBlur(L, (0, 0), 0.7)
    bh = cv2.morphologyEx(Ls, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9))) - Ls
    trait = (bh > seuil_trait) & (Ls < lum_trait)
    chaud = (b > cfg.get('chaud', 137)) | ((a < 119) & (b > 132)) | (a > 136)          # bois, crépi, feuillage, automne
    sombre = Ls < cfg.get('sombre', 105)
    barre = (trait | chaud | sombre).astype(np.uint8)
    barre = cv2.morphologyEx(barre, cv2.MORPH_OPEN, np.ones((2, 2), np.uint8))          # un pixel isolé n'arrête pas le ciel
    barre = cv2.erode(barre, np.ones((4, 1), np.uint8), anchor=(0, 0))                   # il faut 4 pixels de suite vers le bas : un trait de nuage ne compte pas
    barre[ymax:, :] = 1
    y = np.argmax(barre > 0, axis=0).astype(np.float32)                                  # première barrière
    return y, barre
def masque(im, ymax, marge=3, doux=9, fen=7, cfg=None, cretes=()):
    H, W = im.shape[:2]; y, barre = horizon(im, ymax, cfg=cfg)
    y = cv2.medianBlur(y.reshape(1, -1).astype(np.float32), 5).ravel()                    # une colonne isolée ne compte pas
    for pts in cretes:                                                                   # crêtes des montagnes tracées à la main (la neige ressemble trop aux nuages)
        xs = np.arange(int(pts[0][0]), int(pts[-1][0]) + 1); y[xs] = np.minimum(y[xs], np.interp(xs, [q[0] for q in pts], [q[1] for q in pts]) - 3)
    k = fen * 2 + 1; ys = cv2.erode(y.reshape(1, -1), np.ones((1, k), np.uint8)).ravel()   # enveloppe haute : pas d'entailles étroites entre deux branches
    ys = cv2.GaussianBlur(ys.reshape(1, -1), (0, 0), 1.5).ravel()
    yy = np.mgrid[0:H, 0:W][0].astype(np.float32)
    m = np.clip((ys[None, :] - marge - yy) / float(doux), 0, 1); m = m * m * (3 - 2 * m)
    return m.astype(np.float32), ys
def astres(top, m):
    """La nuit : étoiles et lune restent fixes dans l'image ; on les retire de la bande qui défile. Rend (trou à repeindre, lune [x, y, rayon] ou None)."""
    g = cv2.cvtColor(top, cv2.COLOR_BGR2GRAY).astype(np.float32) / 255.0; ciel = m[:top.shape[0]] > 0.3
    pic = cv2.morphologyEx(g, cv2.MORPH_TOPHAT, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9)))
    vif = ((pic > 0.09) | (g > 0.64)) & ciel; trou = cv2.dilate(vif.astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7))); lune = None
    n, lbl, st, cen = cv2.connectedComponentsWithStats((g > 0.7).astype(np.uint8) & ciel.astype(np.uint8), 8)
    for j in range(1, n):
        if st[j, cv2.CC_STAT_AREA] > 250:
            r = max(st[j, cv2.CC_STAT_WIDTH], st[j, cv2.CC_STAT_HEIGHT]) / 2.0; lune = [round(float(cen[j][0]), 1), round(float(cen[j][1]), 1), round(float(r), 1)]
            cv2.circle(trou, (int(cen[j][0]), int(cen[j][1])), int(r * 5.0), 1, -1)        # la lune et tout son halo
    return (trou * 255).astype(np.uint8), lune
def bande(im, m, hs, larg=1400, graine=5, nuit=False):
    """Bande de ciel de hauteur hs : hors du ciel, on repeint (lisse + grain) ; puis raccord gauche-droite."""
    H, W = im.shape[:2]; top = im[:hs].copy(); trou = ((m[:hs] < 0.98) * 255).astype(np.uint8)
    trou = cv2.dilate(trou, np.ones((5, 5), np.uint8)); lune = None
    if nuit: t2, lune = astres(top, m); trou = np.maximum(trou, t2)
    petit = cv2.resize(top, (W // 2, hs // 2), interpolation=cv2.INTER_AREA); tp = cv2.resize(trou, (W // 2, hs // 2), interpolation=cv2.INTER_NEAREST)
    rep = cv2.inpaint(petit, tp, 6, cv2.INPAINT_TELEA); rep = cv2.resize(cv2.GaussianBlur(rep, (0, 0), 3), (W, hs), interpolation=cv2.INTER_CUBIC).astype(np.float32)
    # loin des bords d'un grand trou (derrière une montagne) : la couleur moyenne du ciel à cette hauteur, pour ne pas étirer les nuages en rideaux
    ok0 = trou == 0; ligne = np.zeros((hs, 3), np.float32); prec = None
    for y in range(hs):
        v = top[y][ok0[y]]
        if len(v) > 60: prec = np.median(v, 0)
        ligne[y] = prec if prec is not None else 0
    if prec is None: ligne[:] = top.reshape(-1, 3).mean(0)
    first = next((y for y in range(hs) if ok0[y].sum() > 60), 0); ligne[:first] = ligne[first]
    ligne = cv2.GaussianBlur(ligne.reshape(hs, 1, 3), (1, 0), 0, sigmaY=8).reshape(hs, 3) if hs > 8 else ligne
    dist = cv2.distanceTransform((trou > 0).astype(np.uint8), cv2.DIST_L2, 3); k = np.clip((dist - 6) / 26.0, 0, 1)[..., None]
    rng0 = np.random.default_rng(graine + 1); ond = cv2.GaussianBlur(rng0.standard_normal((hs, W)).astype(np.float32), (0, 0), 38); ond = (ond / (np.abs(ond).max() + 1e-6))[..., None] * 5.0
    rep = rep * (1 - k) + (ligne[:, None, :] + ond) * k
    g = cv2.cvtColor(top, cv2.COLOR_BGR2GRAY).astype(np.float32); hf = g - cv2.GaussianBlur(g, (0, 0), 1.8); ok = trou == 0
    sd = float(hf[ok].std()) if ok.any() else 2.0; rng = np.random.default_rng(graine)
    n = cv2.GaussianBlur(rng.standard_normal((hs, W)).astype(np.float32), (0, 0), 0.7); n *= min(sd, 6.0) / (n.std() + 1e-6)
    a = cv2.GaussianBlur((trou > 0).astype(np.float32), (0, 0), 2.5)[..., None]
    out = top.astype(np.float32) * (1 - a) + (rep + n[..., None]) * a
    O = W - larg; t = (np.arange(O) / float(O))[None, :, None]; t = t * t * (3 - 2 * t)
    tu = out[:, :larg].copy(); tu[:, :O] = out[:, larg:larg + O] * (1 - t) + out[:, :O] * t                  # le bord droit se fond dans le bord gauche
    return (np.clip(tu, 0, 255).astype(np.uint8), lune) if nuit else np.clip(tu, 0, 255).astype(np.uint8)
if __name__ == '__main__':
    import sys
    im = cv2.imread(sys.argv[1]); im = cv2.resize(im, (int(sys.argv[3]), int(sys.argv[4])), interpolation=cv2.INTER_AREA) if len(sys.argv) > 4 else im
    ymax = int(sys.argv[5]) if len(sys.argv) > 5 else 300
    m, ys = masque(im, ymax); o = im.astype(np.float32); k = m[..., None] * 0.6; o = o * (1 - k) + np.array((0, 0, 255), np.float32) * k
    cv2.imwrite(sys.argv[2], cv2.resize(o[:ymax + 40].astype(np.uint8), None, fx=0.62, fy=0.62, interpolation=cv2.INTER_AREA), [cv2.IMWRITE_JPEG_QUALITY, 85]); print('ciel', round(float(m.mean()), 3), 'hs', int(ys.max()))
