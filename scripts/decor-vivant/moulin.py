"""Moulin des Prés de Brume : (1) cache précis des ailes, (2) décor repeint derrière, (3) roue à faire tourner.
   usage : moulin.py image.png sortie [cache.npy]   (sans cache.npy : le cache est calculé sur cette image)"""
import sys, os, math, time, numpy as np, cv2
sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__))); import geo, crim
src, out = sys.argv[1], sys.argv[2]; reuse = sys.argv[3] if len(sys.argv) > 3 else None
full = cv2.imread(src, cv2.IMREAD_COLOR); S = full.shape[1] / 1600.0
X0, Y0, X1, Y1 = geo.WIN; x0, y0, x1, y1 = [int(round(v * S)) for v in (X0, Y0, X1, Y1)]
im = full[y0:y1, x0:x1].copy(); H, W = im.shape[:2]
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); ux, uy = (xx + x0) / S - geo.HUB[0], (yy + y0) / S - geo.HUB[1]; rr = np.hypot(ux, uy)
def local(i):
    t = math.radians(geo.ANG[i]); return ux * math.cos(t) + uy * math.sin(t), -ux * math.sin(t) + uy * math.cos(t)
def fill(pts, grow=0.0):
    m = np.zeros((H, W), np.uint8); cv2.fillPoly(m, [np.array([[(x - X0) * S * 8, (y - Y0) * S * 8] for x, y in pts], np.int32)], 255, cv2.LINE_AA, 3)
    if grow > 0: k = int(round(grow * S)) * 2 + 1; m = cv2.dilate(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (k, k)))
    if grow < 0: k = int(round(-grow * S)) * 2 + 1; m = cv2.erode(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (k, k)))
    return m
poly = lambda i, pts, grow=0.0: fill(geo.loc2img(i, pts), grow)
lab = cv2.cvtColor(im, cv2.COLOR_BGR2LAB).astype(np.float32); L = lab[..., 0]

def cache():
    def spar_alpha(i):
        a, p = local(i); pts = geo.SPAR[i]; n = len(pts) // 2; top = pts[:n]; bot = pts[n:][::-1]; Lmax = max(q[0] for q in pts)
        A = np.arange(0, Lmax + 0.01, 0.5); et = np.interp(A, [q[0] for q in top], [q[1] for q in top]); eb = np.interp(A, [q[0] for q in bot], [q[1] for q in bot])
        P = np.arange(-13, 8, 0.25); t = math.radians(geo.ANG[i]); d = (math.cos(t), math.sin(t)); nn = (-math.sin(t), math.cos(t))
        aa, pp = np.meshgrid(A, P); mx = ((geo.HUB[0] + aa * d[0] + pp * nn[0] - X0) * S).astype(np.float32); my = ((geo.HUB[1] + aa * d[1] + pp * nn[1] - Y0) * S).astype(np.float32)
        st = cv2.GaussianBlur(cv2.remap(L, mx, my, cv2.INTER_LINEAR), (0, 0), 1.0); rt, rb = et.copy(), eb.copy()
        for k in range(len(A)):
            col = st[:, k]
            for arr, e in ((rt, et[k]), (rb, eb[k])):
                sel = (P >= e - 1.0) & (P <= e + 1.0)
                if sel.sum() > 2: arr[k] = P[sel][int(np.argmin(col[sel]))]
        f0, f1 = geo.FIT[i]; sel = (A >= f0) & (A <= f1); res = []
        for v in (rt, rb):                                   # droite robuste : les poutres sont droites
            c = np.polyfit(A[sel], v[sel], 1)
            for _ in range(3):
                r = v[sel] - np.polyval(c, A[sel]); w = np.abs(r) < max(0.35, 1.5 * np.median(np.abs(r))); c = np.polyfit(A[sel][w], v[sel][w], 1)
            res.append(c)
        top_ = np.polyval(res[0], a); bot_ = np.polyval(res[1], a)
        al = np.clip((p - (top_ - 0.75)) / 0.5, 0, 1) * np.clip(((bot_ + 0.75) - p) / 0.5, 0, 1) * np.clip((a + 0.5) / 0.5, 0, 1) * np.clip((Lmax + 0.4 - a) / 0.6, 0, 1)
        print('  longeron', i + 1, 'haut %.2f %+.4f.a' % (res[0][1], res[0][0]), 'bas %.2f %+.4f.a' % (res[1][1], res[1][0]))
        return al, a, p
    spars = [spar_alpha(i) for i in range(4)]
    band = np.zeros((H, W), np.uint8)
    for i in range(4): band = np.maximum(band, np.maximum(poly(i, geo.SPAR[i], 1.5), poly(i, geo.LAT[i], 1.5)))
    zone = np.zeros((H, W), np.float32)
    for i in (0, 1, 3):
        sp, a, p = spars[i]; zone = np.maximum(zone, poly(i, geo.LAT[i]) / 255.0)
    hole = band.copy(); alpha_sky = None
    for it in range(5):
        bg = cv2.inpaint(im, hole, 5, cv2.INPAINT_TELEA); bl = cv2.cvtColor(bg, cv2.COLOR_BGR2LAB).astype(np.float32)
        dark = (bl[..., 0] - lab[..., 0] - 14.0) / 26.0                                         # trait d'encre : nettement plus sombre (l'ombre d'un nuage ne compte pas)
        warm = np.minimum((lab[..., 2] - bl[..., 2]) / 5.5, (lab[..., 2] - 133.5) / 3.0)      # plus jaune que le ciel, et vraiment jaune (toile, bois)
        red = np.minimum((lab[..., 1] - bl[..., 1]) / 6.0, (lab[..., 1] - 130.5) / 2.5)
        al = np.clip((np.maximum(np.maximum(dark, warm), red) - 0.45) / 0.6, 0, 1)
        sup = ((al > 0.12) & (band > 0)).astype(np.uint8); hole = cv2.dilate(sup, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))) * 255
        for i in range(4): hole = np.maximum(hole, ((spars[i][0] > 0.02) * 255).astype(np.uint8))
        hole = np.maximum(hole, poly(2, geo.LAT[2], 1.0)); alpha_sky = al
    alpha = np.zeros((H, W), np.float32)
    for i in range(4):
        sp, a, p = spars[i]
        alpha = np.maximum(alpha, sp if i == 2 else np.where(a >= geo.SKY_FROM[i], np.minimum(sp, alpha_sky), sp))
    alpha = np.maximum(alpha, alpha_sky * zone * (band > 0))
    for i, qs in geo.TOILE.items():
        for q in qs: alpha = np.maximum(alpha, poly(i, q) / 255.0)
    k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (int(3.2 * S) | 1, int(3.2 * S) | 1)); bh = cv2.morphologyEx(L, cv2.MORPH_CLOSE, k) - L
    alpha = np.maximum(alpha, np.clip((bh - 9.0) / 12.0, 0, 1) * (poly(2, geo.CADRE3) / 255.0))
    bars = np.zeros((H, W), np.uint8)
    for p0, p1, w in geo.BARRES3: cv2.line(bars, (int((p0[0] - X0) * S * 8), int((p0[1] - Y0) * S * 8)), (int((p1[0] - X0) * S * 8), int((p1[1] - Y0) * S * 8)), 255, int(round(w * S)), cv2.LINE_AA, 3)
    alpha = np.maximum(alpha, bars / 255.0)
    n_, lbl, st, _ = cv2.connectedComponentsWithStats((alpha > 0.3).astype(np.uint8), 8); keep = np.zeros((H, W), bool)
    for j in range(1, n_):
        if st[j, cv2.CC_STAT_AREA] >= 60: keep |= lbl == j
    alpha *= cv2.dilate(keep.astype(np.uint8), np.ones((3, 3), np.uint8)) > 0
    # cache large, pour le décor seulement : la toile pâle et les traits légers qui touchent une aile
    large = np.clip((np.maximum(np.maximum((bl[..., 0] - lab[..., 0] - 8.0) / 20.0, np.minimum((lab[..., 2] - bl[..., 2]) / 4.0, (lab[..., 2] - 131.0) / 2.5)), red) - 0.2) / 0.4, 0, 1) * (band > 0) * (zone > 0)
    n2, lb2, st2, _ = cv2.connectedComponentsWithStats((large > 0.3).astype(np.uint8), 8); near = cv2.dilate((alpha > 0.3).astype(np.uint8), np.ones((5, 5), np.uint8)); extra = np.zeros((H, W), np.uint8)
    for j in range(1, n2):
        m = lb2 == j
        if near[m].any(): extra[m] = 1
    np.save(out + '-large.npy', extra)
    return np.clip(alpha, 0, 1) * np.clip((rr - 5.25) / 0.7, 0, 1)

NEIGE = os.environ.get('MOULIN_NEIGE') == '1'      # hiver : la neige posée sur les ailes déborde du tracé d'été
if reuse: alpha = cv2.imread(reuse, cv2.IMREAD_GRAYSCALE).astype(np.float32) / 255.0 if reuse.endswith('.png') else np.load(reuse)
else:
    alpha = cache(); np.save(out + '-cache.npy', alpha)
# ---------- décor repeint ----------
t0 = time.time()
ell = lambda px: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (int(px) * 2 + 1,) * 2)
dil = lambda m, u: cv2.dilate(m, ell(round(u * S))); ero = lambda m, u: cv2.erode(m, ell(round(u * S)))
extra = (cv2.imread(reuse.replace('-cache.png', '-large.png'), cv2.IMREAD_GRAYSCALE) > 0).astype(np.uint8) if reuse and reuse.endswith('.png') else np.load((reuse or (out + '-cache.npy')).replace('-cache.npy', '-large.npy'))
sup = np.maximum((alpha > 0.03).astype(np.uint8), extra)
a3_, p3_ = local(2); fin = (poly(2, geo.CADRE3, 1.0) > 0) & (p3_ > 3.2)                 # cadres vides de l'aile 3 : traits fins, on ne touche qu'eux
hole = np.where(fin, cv2.dilate(sup, ell(1)), cv2.dilate(sup, ell(6 if NEIGE else 3))).astype(np.uint8) * 255; hole[rr < 5.0] = 0
blade = cv2.dilate((alpha > 0.02).astype(np.uint8), np.ones((7, 7), np.uint8))
corps, coiffe = fill(geo.CORPS), fill(geo.COIFFE)
autres = np.zeros((H, W), np.uint8)
for q in geo.AUTRES: autres = np.maximum(autres, fill(q))
pas = np.zeros((H, W), np.uint8)
for q in geo.PAS_MODELE: pas = np.maximum(pas, fill(q))
plate = cv2.inpaint(im, hole, 4, cv2.INPAINT_TELEA)                      # base : suffit pour les traits fins
def lisse(region_src, cible):
    """Remplit la cible avec seulement les couleurs de sa propre zone (pas de bavure d'une zone sur l'autre)."""
    m = np.maximum(hole, ((region_src == 0) * 255).astype(np.uint8))
    return cv2.inpaint(im, m, 5, cv2.INPAINT_TELEA)
# grain du papier : même spectre que le vrai, phases tirées au hasard
def grain():
    g = cv2.cvtColor(im, cv2.COLOR_BGR2GRAY).astype(np.float32); hf = g - cv2.GaussianBlur(g, (0, 0), 1.8)
    ok = ((hole == 0) & (dil(corps, 4) == 0) & (dil(coiffe, 4) == 0) & (dil(autres, 3) == 0)).astype(np.uint8); cands = []
    for yy_ in range(0, H - 64, 8):
        for xx_ in range(0, W - 64, 8):
            if ok[yy_:yy_ + 64, xx_:xx_ + 64].all(): cands.append((float(hf[yy_:yy_ + 64, xx_:xx_ + 64].std()), (yy_, xx_)))
    cands.sort(); best = cands[int(len(cands) * 0.3)][1]                    # un coin de ciel ordinaire : ni le plus lisse, ni un bord de nuage
    tile = hf[best[0]:best[0] + 64, best[1]:best[1] + 64]; F = np.abs(np.fft.fft2(tile)); rng = np.random.default_rng(7)
    ph = np.exp(2j * np.pi * rng.random((64, 64))); n = np.real(np.fft.ifft2(F * ph)); n *= tile.std() / (n.std() + 1e-6)
    return np.tile(n, (H // 64 + 2, W // 64 + 2))[:H, :W].astype(np.float32), float(tile.std())
G, gs = grain(); print('  grain du papier : écart', round(gs, 2))
ciel_src = ((dil(corps, 2.5) == 0) & (dil(coiffe, 2.5) == 0) & (dil(autres, 2) == 0)).astype(np.uint8)
ciel_zone = (hole > 0) & (corps == 0) & (coiffe == 0) & (dil(autres, 0.5) == 0)
corps_zone = (hole > 0) & (corps > 0) & (coiffe == 0)
thick = cv2.dilate(cv2.morphologyEx(hole, cv2.MORPH_OPEN, ell(3)), ell(2)) > 0
for zone, srcm in ((ciel_zone, ciel_src), (corps_zone, ((ero(corps, 1.2) > 0) & (pas == 0) & (dil(coiffe, 1.0) == 0)).astype(np.uint8))):
    z = zone & thick; f = lisse(srcm, z).astype(np.float32); f += G[..., None]
    plate[z] = np.clip(f, 0, 255).astype(np.uint8)[z]
# la coiffe : morceaux pris dans la coiffe seulement
orig_ok = ((hole == 0) & (blade == 0)).astype(np.uint8)
c = ((hole > 0) & (coiffe > 127)).astype(np.uint8) * 255
res = crim.criminisi(plate, c, ((ero(coiffe, 1.0) > 0) & (orig_ok > 0)).astype(np.uint8) * 255, patch=7, search=70); plate[c > 0] = res[c > 0]
# les traits d'encre : prolongés avec de vrais morceaux du même trait, ou retracés
struct = np.maximum(dil(corps, 0.8), dil(coiffe, 0.8))
for nom, pts, w, mode in geo.TRAITS:
    q = np.array([[(x - X0) * S * 8, (y - Y0) * S * 8] for x, y in pts], np.int32)
    if mode == 'copie':
        bt = np.zeros((H, W), np.uint8); bs = np.zeros((H, W), np.uint8)
        cv2.polylines(bt, [q], False, 255, int(round(2 * w * S)), cv2.LINE_AA, 3); cv2.polylines(bs, [q], False, 255, int(round(2 * (w + 2.4) * S)), cv2.LINE_AA, 3)
        c = ((hole > 0) & (bt > 127) & thick & (struct > 0)).astype(np.uint8) * 255
        if not c.any(): continue
        res = crim.criminisi(plate, c, ((bs > 127) & (orig_ok > 0)).astype(np.uint8) * 255, patch=7, search=90); plate[c > 0] = res[c > 0]; print('  trait', nom, int((c > 0).sum()), 'px')
    else:
        # encre : couleur prise sur les traits sombres visibles de la coiffe
        vis = (orig_ok > 0) & (ero(coiffe, 0.2) > 0); Lv = L[vis]; ink = im[vis][Lv <= np.percentile(Lv, 6)].mean(0)
        st = np.zeros((H, W), np.uint8); cv2.polylines(st, [q], False, 255, max(2, int(round(2 * w * S))), cv2.LINE_AA, 3)
        rng = np.random.default_rng(3); wob = cv2.GaussianBlur(rng.random((H, W)).astype(np.float32), (0, 0), 2.0); wob = (wob - wob.min()) / (wob.max() - wob.min())
        k = cv2.GaussianBlur(st.astype(np.float32) / 255.0, (0, 0), 0.75) * (0.72 + 0.28 * wob) * (hole > 0)
        k = np.clip(k * 1.25, 0, 0.94)[..., None]; plate = (plate * (1 - k) + ink * k).astype(np.uint8); print('  trait', nom, 'à l\'encre', ink.round())
# raccord doux au bord des zones repeintes
soft = cv2.GaussianBlur((hole > 0).astype(np.float32), (0, 0), 0.8)[..., None]; plate = np.where(hole[..., None] > 0, plate, np.clip(im * (1 - soft * 0) , 0, 255)).astype(np.uint8)
print('  repeint en', round(time.time() - t0, 1), 's')
cv2.imwrite(out + '-fond.png', plate)
# ---------- roue ----------
# resserre le cache sur CETTE image : devant le ciel, un pixel qui ressemble au ciel repeint derrière lui n'est pas de l'aile
pl_lab = cv2.cvtColor(plate, cv2.COLOR_BGR2LAB).astype(np.float32)
dE = np.sqrt(((lab[..., 0] - pl_lab[..., 0]) * 0.9) ** 2 + (lab[..., 1] - pl_lab[..., 1]) ** 2 + (lab[..., 2] - pl_lab[..., 2]) ** 2)
dE = cv2.GaussianBlur(dE, (0, 0), 0.6); lo = 2.4 * gs; hi = lo + 2.6 * gs
serre = np.clip((dE - lo) / (hi - lo), 0, 1); devant_ciel = cv2.erode(ciel_zone.astype(np.uint8), np.ones((3, 3), np.uint8)) > 0
if NEIGE:
    large_ = cv2.dilate(alpha, ell(4)) * np.clip((rr - 5.25) / 0.7, 0, 1); alpha = np.where(devant_ciel, np.maximum(alpha, large_), alpha)
alpha = np.where(devant_ciel, np.minimum(alpha, serre), alpha).astype(np.float32)
n_, lbl, st_, _ = cv2.connectedComponentsWithStats((alpha > 0.3).astype(np.uint8), 8); keep = np.zeros((H, W), bool)
for j in range(1, n_):
    if st_[j, cv2.CC_STAT_AREA] >= 60: keep |= lbl == j
alpha *= cv2.dilate(keep.astype(np.uint8), np.ones((3, 3), np.uint8)) > 0
A3 = alpha[..., None]; fg = (im.astype(np.float32) - (1 - A3) * plate.astype(np.float32)) / np.maximum(A3, 0.12); fg = np.where(A3 > 0.12, np.clip(fg, 0, 255), im)
R = int(math.ceil(100 * S)); cx, cy = (geo.HUB[0] - X0) * S, (geo.HUB[1] - Y0) * S
M = np.float32([[1, 0, R - cx], [0, 1, R - cy]]); roue = cv2.warpAffine(np.dstack([fg * A3, alpha * 255]).astype(np.float32), M, (2 * R, 2 * R), flags=cv2.INTER_LINEAR, borderValue=0)
a = np.clip(roue[..., 3:4] / 255.0, 0, 1); rgb = np.where(a > 0.004, roue[..., :3] / np.maximum(a, 0.004), 0)
cv2.imwrite(out + '-roue.png', np.dstack([np.clip(rgb, 0, 255), a * 255]).astype(np.uint8))
# ---------- contrôles ----------
def over(ang):
    Mr = cv2.getRotationMatrix2D((R, R), ang, 1.0); w = cv2.warpAffine(roue, Mr, (2 * R, 2 * R), flags=cv2.INTER_CUBIC, borderValue=0)
    o = plate.astype(np.float32).copy(); X, Y = int(round(cx)) - R, int(round(cy)) - R; xs, ys = max(0, X), max(0, Y); xe, ye = min(W, X + 2 * R), min(H, Y + 2 * R)
    ws = w[ys - Y:ye - Y, xs - X:xe - X]; aw = np.clip(ws[..., 3:4] / 255.0, 0, 1); o[ys:ye, xs:xe] = ws[..., :3] + o[ys:ye, xs:xe] * (1 - aw); return np.clip(o, 0, 255).astype(np.uint8)
cut = lambda m: m[int(18 * S):int(222 * S), int(36 * S):int(212 * S)]
cv2.imwrite(out + '-controle.jpg', np.hstack([cut(im), cut(plate), cut(over(0)), cut(over(30)), cut(over(60))]), [cv2.IMWRITE_JPEG_QUALITY, 92])
cv2.imwrite(out + '-fond-zoom.jpg', cv2.resize(plate[int(70 * S):int(215 * S), int(60 * S):int(200 * S)], None, fx=3.4, fy=3.4, interpolation=cv2.INTER_CUBIC), [cv2.IMWRITE_JPEG_QUALITY, 90])
g = (im * A3 + np.array((60, 160, 60), np.float32) * (1 - A3)).astype(np.uint8)
cv2.imwrite(out + '-vert.jpg', cv2.resize(g[int(20 * S):int(215 * S), int(40 * S):int(215 * S)], None, fx=3, fy=3, interpolation=cv2.INTER_CUBIC), [cv2.IMWRITE_JPEG_QUALITY, 90])
print('ok')
