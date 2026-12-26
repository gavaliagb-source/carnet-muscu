"""Lanterne suspendue : la découpe (corps + anneau + chaîne), et le décor repeint derrière elle."""
import numpy as np, cv2
def decoupe(full, cfg, taille_w):
    """full : image d'origine (BGR). cfg : poly, chaine (x0, y0, x1, y1), anneau (cx, cy, r), en unités. Rend (rgba de la lanterne, rect unités), (fond repeint, rect unités)."""
    S = full.shape[1] / float(taille_w)
    pts = np.array(cfg['poly'], np.float32); x0, y0 = pts[:, 0].min(), pts[:, 1].min(); x1, y1 = pts[:, 0].max(), pts[:, 1].max()
    if cfg.get('chaine'): c = cfg['chaine']; x0, y0, x1, y1 = min(x0, c[0]), min(y0, c[1]), max(x1, c[2]), max(y1, c[3])
    if cfg.get('anneau'): a = cfg['anneau']; x0, y0, x1, y1 = min(x0, a[0] - a[2]), min(y0, a[1] - a[2]), max(x1, a[0] + a[2]), max(y1, a[1] + a[2])
    rs = (int(np.floor(x0 - 2)), int(np.floor(y0 - 1)), int(np.ceil(x1 + 2)), int(np.ceil(y1 + 2)))          # rect de la lanterne (unités)
    rf = (rs[0] - 9, rs[1] - 2, rs[2] + 9, rs[3] + 9)                                                         # rect du fond repeint
    X0, Y0, X1, Y1 = [int(round(v * S)) for v in rf]; im = full[Y0:Y1, X0:X1].copy(); H, W = im.shape[:2]
    to = lambda q: np.array([[(x * S - X0) * 8, (y * S - Y0) * 8] for x, y in q], np.int32)
    m = np.zeros((H, W), np.uint8); cv2.fillPoly(m, [to(cfg['poly'])], 255, cv2.LINE_AA, 3)
    if cfg.get('chaine'): c = cfg['chaine']; cv2.fillPoly(m, [to([(c[0], c[1]), (c[2], c[1]), (c[2], c[3]), (c[0], c[3])])], 255, cv2.LINE_AA, 3)
    if cfg.get('anneau'): a = cfg['anneau']; cv2.circle(m, (int((a[0] * S - X0) * 8), int((a[1] * S - Y0) * 8)), int(a[2] * S * 8), 255, -1, cv2.LINE_AA, 3)
    k = max(1, int(round(1.2 * S))); trou = cv2.dilate(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * k + 1, 2 * k + 1)))
    fond = cv2.inpaint(im, trou, max(4, int(4 * S)), cv2.INPAINT_TELEA).astype(np.float32)
    g = cv2.cvtColor(im, cv2.COLOR_BGR2GRAY).astype(np.float32); hf = g - cv2.GaussianBlur(g, (0, 0), 1.8); sd = float(hf[trou == 0].std()); rng = np.random.default_rng(11)
    n = cv2.GaussianBlur(rng.standard_normal((H, W)).astype(np.float32), (0, 0), 0.7); n *= min(sd, 5.0) * 0.8 / (n.std() + 1e-6)
    a_ = cv2.GaussianBlur((trou > 0).astype(np.float32), (0, 0), 1.0)[..., None]; fond = np.clip(im * (1 - a_) + (fond + n[..., None]) * a_, 0, 255).astype(np.uint8)
    # bord de la découpe : on retire ce qui ressemble au décor de derrière (un cheveu de pré le long du contour)
    lab = cv2.cvtColor(im, cv2.COLOR_BGR2LAB).astype(np.float32); lf = cv2.cvtColor(fond, cv2.COLOR_BGR2LAB).astype(np.float32)
    dE = cv2.GaussianBlur(np.sqrt(((lab - lf) ** 2).sum(2)), (0, 0), 0.6); serre = np.clip((dE - 6.0) / 10.0, 0, 1)
    ke = max(1, int(round(1.5 * S))); dedans = cv2.erode(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * ke + 1, 2 * ke + 1))) / 255.0
    alpha = np.minimum(m / 255.0, np.maximum(dedans, serre)).astype(np.float32)
    sx0, sy0 = int(round(rs[0] * S)) - X0, int(round(rs[1] * S)) - Y0; sw, sh = int(round((rs[2] - rs[0]) * S)), int(round((rs[3] - rs[1]) * S))
    spr = np.dstack([im, (alpha * 255).astype(np.uint8)])[sy0:sy0 + sh, sx0:sx0 + sw]
    return (spr, rs), (fond, rf)
