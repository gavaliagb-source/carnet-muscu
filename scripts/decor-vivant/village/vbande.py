"""Carte du Village : les bandes de ciel (une par fond) et les caches du ciel (fond, ruine, silhouettes des calques par niveau)."""
import cv2, numpy as np, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); sys.path.insert(1, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from vcom import *
import vciel, ciel2
def gris(path, m, q=92): cv2.imwrite(path, (np.clip(m, 0, 1) * 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, q])
def caches(out):
    z = vciel.zone(); gris(f'{out}/village-ciel.webp', z, 101); gris(f'{out}/village-ciel-ruine.webp', z * vciel.ruine(), 101); gris(f'{out}/village-ciel-ruine-hiver.webp', z * vciel.ruine(True), 101)
    infos = {}
    for b in ORDRE:
        x, y, w, h = BOX[b]; h2 = min(h, vciel.HS - y)
        if h2 <= 8: continue
        for suf, th in (('', 'day'), ('-hiver', 'winter-day')):
            S = [vciel.silhouette(th, b, lv) for lv in range(1, 6)]
            if suf == '' and max(float(s_.sum()) for s_ in S) < 400: break          # ce bâtiment ne touche pas le ciel
            # les cinq niveaux en deux rangées (3 + 2) : une planche de cinq cases de front dépasserait 2048 pixels de large (limite gardée par précaution ; le moteur de Safari n'y est pour rien, voir l'audit du village)
            # dans un canvas (vu le 26 déc. 2026 : le ciel restait figé autour du château)
            gris(f'{out}/village-silh-{b}{suf}.webp', np.vstack([np.hstack(S[:3]), np.hstack(S[3:] + [np.zeros_like(S[0])])]), 101); infos[b] = [w, h2]
    return infos
def lune_et_halo(A, brut, ok, lune, graine=3):
    """La lune et sa lueur ne voyagent pas avec les nuages : on les sort de la bande. La lueur est ronde : pour chaque distance à la lune, la teinte du ciel dégagé
       (le tiers le plus sombre de l'anneau : les nuages sont plus clairs) moins celle du ciel lointain. Rend la bande corrigée et ce qui a été retiré."""
    hs, Wd = A.shape[:2]; cx, cy, R = lune; yy, xx = np.mgrid[0:hs, 0:Wd].astype(np.float32); d = np.sqrt((xx - cx) ** 2 + (yy - cy) ** 2)
    rmax = 8.0 * R; nb = int(rmax / 2); idx = np.minimum((d / 2).astype(np.int32), nb); Rd = 1.7 * R; k0 = int(Rd / 2) + 5; prof = np.zeros((nb + 1, 3), np.float32)
    lum = A.mean(2)
    for k in range(nb, k0 - 1, -1):
        sel = (idx == k) & ok
        if sel.sum() > 12: v = A[sel]; l = lum[sel]; prof[k] = v[l <= np.percentile(l, 33)].mean(0)
        else: prof[k] = prof[min(k + 1, nb)]
    prof = cv2.GaussianBlur(prof.reshape(-1, 1, 3), (1, 0), 0, sigmaY=3).reshape(-1, 3); h = np.maximum(prof - prof[nb], 0)
    h[k0:] = np.maximum.accumulate(h[k0:][::-1], 0)[::-1]; h[:k0] = h[k0]
    halo = h[idx] * (d < rmax)[..., None]; B = np.clip(A - halo, 0, 255)
    # sous le disque de la lune : le ciel dégagé de cet endroit (le reste part avec la lune dans la couche fixe)
    rng = np.random.default_rng(graine); g = cv2.GaussianBlur(rng.standard_normal((hs, Wd)).astype(np.float32), (0, 0), 0.7) * 1.2
    disque = lisse(Rd + 12, Rd - 4, d)[..., None]; B = B * (1 - disque) + (cv2.GaussianBlur(ciel2.remplit(B, ok & (d > Rd + 12)), (0, 0), 3.0) + g[..., None]) * disque
    an = lisse(Rd + 36, Rd + 14, d)[..., None]; B = B * (1 - an) + (cv2.GaussianBlur(B, (0, 0), 10) + g[..., None]) * an      # le bord du disque ne doit pas laisser d'anneau qui voyagerait
    fixe = np.clip(brut - B, 0, 255) * lisse(rmax, rmax * 0.8, d)[..., None] * cv2.GaussianBlur((ok | (d < Rd + 13)).astype(np.float32), (0, 0), 1.0)[..., None]      # rien de ce qui cache le ciel n'y entre
    return B, fixe
def bande(th, out=None, N=240):
    """La bande de ciel d'un fond : le ciel du fond (tout ce qui le cache est repeint), suivi d'un pont de N pixels qui la referme sur elle-même.
       De nuit, une seconde bande (dessous) porte ce qui reste fixe : étoiles, lune, lueur de la lune."""
    im = fond(th); z = vciel.zone(); nuit = th.endswith('night'); hs = vciel.HS
    trou = z < 0.5
    if th in RUINE: r = vciel.ruine(th.startswith('winter')); trou |= cv2.dilate((r < 0.5).astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (11, 11))) > 0
    trou = cv2.dilate(trou.astype(np.uint8), np.ones((5, 5), np.uint8)) > 0
    top = im[:hs].copy(); brut = top.astype(np.float32); lune = None; tet = np.zeros((hs, W), bool)
    if nuit: t2, lune = ciel2.etoiles(top, (~trou).astype(np.float32), 0.0); tet = t2 > 0
    ok = ~(trou | tet)
    pp = ciel2.remplit(brut, ok); dist = cv2.distanceTransform((~ok).astype(np.uint8), cv2.DIST_L2, 3); tl = lisse(15, 70, dist)[..., None]
    rep = cv2.GaussianBlur(pp, (0, 0), 2.0) * (1 - tl) + cv2.GaussianBlur(pp, (0, 0), 16) * tl
    g = cv2.cvtColor(top, cv2.COLOR_BGR2GRAY).astype(np.float32); hf = g - cv2.GaussianBlur(g, (0, 0), 1.8); v = hf[ok]; sd = min(1.3 * 1.4826 * float(np.median(np.abs(v - np.median(v)))), 4.0)
    rng = np.random.default_rng(5)
    def grain(l): n = cv2.GaussianBlur(rng.standard_normal((hs, l)).astype(np.float32), (0, 0), 0.7); return n * (sd / (n.std() + 1e-6))
    def nappe(l, amp, sig): f = cv2.GaussianBlur(rng.standard_normal((hs, l + 4 * sig)).astype(np.float32), (0, 0), sig)[:, 2 * sig:2 * sig + l]; return f / (np.abs(f).max() + 1e-6) * amp
    A = np.where((~ok)[..., None], np.clip(rep + grain(W)[..., None], 0, 255), brut)
    fixe = np.zeros_like(A)
    if nuit:
        et = cv2.GaussianBlur(tet.astype(np.float32), (0, 0), 1.2)[..., None]; fixe = np.clip(brut - A, 0, 255) * np.clip(et * 1.6, 0, 1)           # les étoiles
        if lune: A, fl = lune_et_halo(A, brut - fixe, ok | tet, lune); fixe = fixe + fl
    # la boucle. La bande est plus large que la carte : d'abord le ciel du fond tel quel (au départ, l'écran montre exactement l'image), puis un pont de N pixels qui
    # ramène au bord gauche. Le pont : le reflet du bord droit s'efface en bouffées pendant que le reflet du bord gauche apparaît. Un reflet exact se reconnaît
    # (deux moitiés pareilles) : chacun est resserré en largeur, glisse vers le haut en s'éloignant de son bord et se déforme doucement
    yy, xx = np.mgrid[0:hs, 0:N].astype(np.float32); rampe = np.clip(xx / float(N), 0, 1)
    def reflet(B):
        Q = np.ascontiguousarray(B[:, ::-1][:, :N + 60])
        return cv2.remap(Q, xx * 0.6 + nappe(N, 22.0, 36) * rampe, yy + xx * 0.17 + nappe(N, 9.0, 36) * rampe, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    Qd = reflet(A); Qg = reflet(np.ascontiguousarray(A[:, ::-1]))[:, ::-1]
    xb = np.arange(N, dtype=np.float32)[None, :]; bord = np.clip(np.minimum(xb, N - 1 - xb) / 45.0, 0, 1)
    w = lisse(0.1 * N, 0.9 * N, xb + (nappe(N, 60.0, 30) + nappe(N, 26.0, 12) + nappe(N, 10.0, 5)) * bord)[..., None]
    S = np.hstack([A, Qd * (1 - w) + Qg * w])
    img = np.clip(np.vstack([S, np.hstack([fixe, np.zeros((hs, N, 3), np.float32)])]) if nuit else S, 0, 255).astype(np.uint8)
    if out: cv2.imwrite(f'{out}/village-{th}-c.webp', img, [cv2.IMWRITE_WEBP_QUALITY, 88])
    return img, lune
