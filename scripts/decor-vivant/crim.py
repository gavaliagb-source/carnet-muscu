"""Remplissage par morceaux semblables (méthode de Criminisi) : garde les traits et le grain du papier."""
import numpy as np, cv2
def criminisi(img, hole, src_ok=None, patch=9, search=70, verbose=False, ignore=None):
    """img BGR uint8 ; hole uint8 (>0 = à remplir) ; src_ok uint8 (>0 = peut servir de modèle)."""
    h = patch // 2; H, W = hole.shape
    lab = cv2.cvtColor(img, cv2.COLOR_BGR2LAB).astype(np.float32); out = img.copy()
    M = (hole > 0).astype(np.uint8); C = (1 - M).astype(np.float32)
    IG = np.zeros_like(M) if ignore is None else (ignore > 0).astype(np.uint8); C[IG > 0] = 0
    ok = (1 - M) if src_ok is None else ((src_ok > 0) & (M == 0)).astype(np.uint8)
    srcc = cv2.erode(ok, np.ones((patch, patch), np.uint8), borderType=cv2.BORDER_CONSTANT, borderValue=0)   # centres de morceaux entièrement connus
    it = 0
    while M.any():
        it += 1
        front = (M > 0) & (cv2.erode(M, np.ones((3, 3), np.uint8)) == 0)
        ys, xs = np.nonzero(front)
        gray = cv2.cvtColor(out, cv2.COLOR_BGR2GRAY).astype(np.float32); gray[M > 0] = np.nan
        Mf = M.astype(np.float32); nx = cv2.Sobel(Mf, cv2.CV_32F, 1, 0, ksize=3); ny = cv2.Sobel(Mf, cv2.CV_32F, 0, 1, ksize=3)
        gray[IG > 0] = np.nan
        g0 = np.where(np.isnan(gray), 0, gray); known = ((M == 0) & (IG == 0)).astype(np.float32)
        # gradient calculé seulement entre pixels connus
        gx = (np.roll(g0, -1, 1) - np.roll(g0, 1, 1)) * np.roll(known, -1, 1) * np.roll(known, 1, 1) * known / 2
        gy = (np.roll(g0, -1, 0) - np.roll(g0, 1, 0)) * np.roll(known, -1, 0) * np.roll(known, 1, 0) * known / 2
        best, bp = -1, None
        Cs = cv2.boxFilter(C, -1, (patch, patch), normalize=True, borderType=cv2.BORDER_CONSTANT)
        mag = gx * gx + gy * gy
        for y, x in zip(ys, xs):
            if y < h or x < h or y >= H - h or x >= W - h: continue
            win = mag[y - h:y + h + 1, x - h:x + h + 1]; k = int(np.argmax(win)); wy, wx = divmod(k, patch)
            ix, iy = -gy[y - h + wy, x - h + wx], gx[y - h + wy, x - h + wx]          # isophote = gradient tourné
            n = np.hypot(nx[y, x], ny[y, x]) + 1e-6
            D = abs(ix * nx[y, x] / n + iy * ny[y, x] / n) / 255.0 + 0.001
            P = Cs[y, x] * D
            if P > best: best, bp = P, (y, x)
        if bp is None:   # bord d'image : remplissage simple
            out = cv2.inpaint(out, M * 255, 3, cv2.INPAINT_TELEA); break
        y, x = bp
        tm = (M[y - h:y + h + 1, x - h:x + h + 1] == 0) & (IG[y - h:y + h + 1, x - h:x + h + 1] == 0)
        if not tm.any(): tm = (M[y - h:y + h + 1, x - h:x + h + 1] == 0)
        tpl = cv2.cvtColor(out[y - h:y + h + 1, x - h:x + h + 1], cv2.COLOR_BGR2LAB).astype(np.float32)
        y0, y1, x0, x1 = max(h, y - search), min(H - h, y + search + 1), max(h, x - search), min(W - h, x + search + 1)
        reg = lab[y0 - h:y1 + h, x0 - h:x1 + h]
        mk = np.repeat(tm[..., None], 3, 2).astype(np.float32)
        res = cv2.matchTemplate(reg, tpl * mk, cv2.TM_SQDIFF, mask=mk)
        valid = srcc[y0:y1, x0:x1] > 0
        if not valid.any(): valid = srcc[h:H - h, h:W - h] > 0; reg = lab; res = cv2.matchTemplate(reg, tpl * mk, cv2.TM_SQDIFF, mask=mk); y0, x0 = h, h
        res = np.where(valid, res, np.inf)
        # légère préférence pour les morceaux proches
        qy, qx = np.unravel_index(int(np.argmin(res)), res.shape); sy, sx = y0 + qy, x0 + qx
        fill = M[y - h:y + h + 1, x - h:x + h + 1] > 0
        out[y - h:y + h + 1, x - h:x + h + 1][fill] = img[sy - h:sy + h + 1, sx - h:sx + h + 1][fill]
        lab[y - h:y + h + 1, x - h:x + h + 1][fill] = lab[sy - h:sy + h + 1, sx - h:sx + h + 1][fill]
        C[y - h:y + h + 1, x - h:x + h + 1][fill] = Cs[y, x]
        M[y - h:y + h + 1, x - h:x + h + 1] = 0
        if verbose and it % 200 == 0: print(it, int(M.sum()))
    return out
