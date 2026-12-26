"""Prépare les textures d'un lieu pour le décor vivant.   usage : prepare.py <module de config> <module de masques> [saison heure]
   Écrit dans assets/village/lieux/vif/ : <lieu>-m1.webp, <lieu>-<saison>-m2.webp, <lieu>-<saison>-<heure>-a.webp (atlas), ...-c.webp (ciel)."""
import sys, os, json, subprocess, importlib, numpy as np, cv2
sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__))); import ciel as cielmod, ciel2, lanterne as lantmod
cfg = importlib.import_module(sys.argv[1]); msk = importlib.import_module(sys.argv[2])
seul = tuple(sys.argv[3:5]) if len(sys.argv) > 4 else None
ICI = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(ICI, '..', '..', 'assets', 'village', 'lieux', 'vif'); os.makedirs(OUT, exist_ok=True); TMP = os.environ.get('RL_TMP', '/tmp/decor-vivant'); os.makedirs(TMP, exist_ok=True)
TW, TH = cfg.TAILLE; ID = cfg.ID
def webp(path, im, q): cv2.imwrite(path, im, [cv2.IMWRITE_WEBP_QUALITY, q])
def jeu(se, h): return cv2.imread(os.path.join(OUT, '..', f'{ID}-{se}-{h}.webp'))        # l'image que le jeu affiche
def base_de(key):
    """Image d'origine, et l'image à la taille du jeu (sans les ailes du moulin s'il y en a un)."""
    full = cv2.imread(cfg.SOURCES[key]); S = full.shape[1] / float(TW); extra = {}
    if getattr(cfg, 'MOULIN', False):
        import geo
        pre = f'{TMP}/{ID}-{key[0]}-{key[1]}'
        r = subprocess.run([sys.executable, '-I', os.path.join(ICI, 'moulin.py'), cfg.SOURCES[key], pre, os.path.join(ICI, 'moulin-cache.png')], capture_output=True, text=True, env=dict(os.environ, MOULIN_NEIGE='1' if key[0] == 'winter' else '0'))
        if r.returncode: raise SystemExit(r.stderr[-800:])
        pl = cv2.imread(pre + '-fond.png'); X0, Y0 = int(round(geo.WIN[0] * S)), int(round(geo.WIN[1] * S)); sans = full.copy(); sans[Y0:Y0 + pl.shape[0], X0:X0 + pl.shape[1]] = pl
        extra['roue'] = cv2.imread(pre + '-roue.png', cv2.IMREAD_UNCHANGED); extra['win'] = geo.WIN; extra['ctl'] = pre + '-controle.jpg'
    else: sans = full
    base = cv2.resize(sans, (TW, TH), interpolation=cv2.INTER_AREA) if S != 1 else sans.copy()
    return full, base, extra
def atlas(items):
    """items : [(nom, image BGRA)] ; rangés de gauche à droite, 2 px entre eux."""
    H = max(im.shape[0] for _, im in items) + 2; W = sum(im.shape[1] + 2 for _, im in items); H += (-H) % 4; W += (-W) % 4
    A = np.zeros((H, W, 4), np.uint8); x = 0; rects = {}
    for nom, im in items:
        h, w = im.shape[:2]; A[0:h, x:x + w] = im
        if im[..., 3].min() == 255:                       # morceau plein : on prolonge son bord d'un pixel, pour que le voisin ne bave pas dessus
            A[0:h, x + w] = im[:, -1]; A[h, x:x + w] = im[-1]; A[h, x + w] = im[-1, -1]
        rects[nom] = [x, 0, w, h]; x += w + 2
    return A, rects, (W, H)
saisons = sorted({k[0] for k in cfg.SOURCES}); infos = {}
jour_ete = base_de(('summer', 'day'))[1] if ('summer', 'day') in cfg.SOURCES else base_de(next(iter(cfg.SOURCES)))[1]
M1 = msk.m1(jour_ete); cv2.imwrite(f'{OUT}/{ID}-m1.webp', cv2.resize((np.clip(M1, 0, 1) * 255).astype(np.uint8), (TW // 2, TH // 2), interpolation=cv2.INTER_AREA), [cv2.IMWRITE_WEBP_QUALITY, 101])
for se in saisons:
    cles = [k for k in cfg.SOURCES if k[0] == se]; jour = next((k for k in cles if k[1] == 'day'), cles[0])
    if seul and seul[0] != se: continue
    fullj, basej, _ = base_de(jour)
    C = getattr(cfg, 'CIEL', None); C2 = getattr(cfg, 'CIEL2', None); mciel = np.zeros((TH, TW), np.float32)
    if C: mciel, ys = cielmod.masque(basej, C['ymax'], cretes=C.get('cretes', ()), cfg=C.get('couleurs')); mciel *= msk.ciel_ok(basej) if hasattr(msk, 'ciel_ok') else 1
    if C2:                                                # ciel au pixel près : tracé une fois sur l'image d'été du jeu, plus la neige posée l'hiver
        plus = ciel2.polygones((TH, TW), C2['neige']) if se == 'winter' and C2.get('neige') else None
        mciel, trou_ciel = ciel2.cache(jeu('summer', 'day'), C2, plus=plus)
    brume, autre = msk.m2(basej)
    m2 = np.dstack([mciel, autre, brume])                 # B ciel, G libre (moulin), R brume
    suf = '' if se == '-' else f'-{se}'
    m2o = (np.clip(m2, 0, 1) * 255).astype(np.uint8)        # avec un ciel au pixel près, le cache garde la taille de l'image (une corde fait 2 pixels)
    cv2.imwrite(f'{OUT}/{ID}{suf}-m2.webp', m2o if C2 else cv2.resize(m2o, (TW // 2, TH // 2), interpolation=cv2.INTER_AREA), [cv2.IMWRITE_WEBP_QUALITY, 101])
    for key in cles:
        if seul and seul != key: continue
        full, base, extra = (fullj, basej, _) if key == jour else base_de(key)
        if key == jour: full, base, extra = base_de(key)
        S = full.shape[1] / float(TW); items = []; nom = f'{ID}{suf}' + ('' if key[1] == '-' else f'-{key[1]}')
        if 'roue' in extra:
            items.append(('roue', extra['roue'])); X0, Y0, X1, Y1 = extra['win']; pm = base[Y0:Y1, X0:X1]; items.append(('moulin', np.dstack([pm, np.full(pm.shape[:2], 255, np.uint8)])))
        L = getattr(cfg, 'LANTERNE', None)
        if L:
            (spr, rs), (fd, rf) = lantmod.decoupe(full, L, TW)
            fd1 = cv2.resize(fd, (rf[2] - rf[0], rf[3] - rf[1]), interpolation=cv2.INTER_AREA) if S != 1 else fd
            items.append(('lant', spr)); items.append(('lantf', np.dstack([fd1, np.full(fd1.shape[:2], 255, np.uint8)]))); infos['lant'] = dict(rs=rs, rf=rf)
        for nm2, fn in getattr(msk, 'DECOUPES', {}).items():          # autres découpes propres au lieu
            for it in fn(full, base, TW): items.append(it)
        if items:
            A, rects, dim = atlas(items); webp(f'{OUT}/{nom}-a.webp', A, 92); infos['atlas'] = dict(dim=dim, rects=rects)
        if C2:                                            # bande faite à partir de l'image du jeu elle-même (le moteur en retranche le ciel en place)
            b, lune, _ = ciel2.bande2(jeu(*key), mciel, trou_ciel, C2['hs'], C2['larg'], astres=ciel2.etoiles if key[1] == 'night' else None)
            if lune: infos.setdefault('lune', {})[f'{key[0]}-{key[1]}'] = lune
            webp(f'{OUT}/{nom}-c.webp', b, 90); infos['ciel'] = dict(h=C2['hs'], l=int(b.shape[1]))
        elif C:
            if key[1] == 'night':
                b, lune = cielmod.bande(base, mciel, C['hs'], C.get('larg', 1400), nuit=True)
                if lune: infos.setdefault('lune', {})[f'{key[0]}-{key[1]}'] = lune
            else: b = cielmod.bande(base, mciel, C['hs'], C.get('larg', 1400))
            webp(f'{OUT}/{nom}-c.webp', b, 86)
        print(nom, 'ok', flush=True)
json.dump(infos, open(f'{TMP}/{ID}-infos.json', 'w')); print(json.dumps(infos))
