"""Carte du Village : fabrique toutes les textures du décor vivant (assets/village/lieux/vif/village-*).
   python3 scripts/decor-vivant/village/fabrique.py            tout refaire
   python3 scripts/decor-vivant/village/fabrique.py verifier   écrire, dans /tmp/decor-vivant/village/, les images qui se regardent à l'œil
   À relancer quand un fond ou un calque du Village change (assets/village/layers/). Les mesures recopiées dans src/js/village/decor-carte.js (cheminées, lueurs,
   drapeaux) ne sortent pas d'ici : elles se relèvent à la main sur les images."""
import cv2, numpy as np, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from vcom import *
import vbande, vsol, vemul, vanimaux
OUT = os.path.join(ICI, '..', '..', '..', 'assets', 'village', 'lieux', 'vif')
def tout():
    print('caches du ciel :', vbande.caches(OUT))
    for th in THEMES:
        img, lune = vbande.bande(th, OUT); print(th, 'bande', img.shape[1], 'x', img.shape[0], 'lune', lune, flush=True)
    vsol.fabrique(OUT)
    vanimaux.fabrique()   # affiche le tableau « animaux » à recopier dans DV_CARTE
def verifier():
    """Le cache du ciel et le cache du sol, composés comme le jeu les compose, posés en couleur sur la carte : rouge = ciel qui défile ; vert = vent, rouge vif = eau calme,
       rose = eau qui tombe. Chaque thème, chaque niveau."""
    tmp = os.environ.get('RL_TMP', '/tmp/decor-vivant/village'); os.makedirs(tmp, exist_ok=True)
    for th in THEMES:
        r = [cv2.resize(vemul.sur_ciel(OUT, th, lv)[40:512, 200:1080], (660, 354), interpolation=cv2.INTER_AREA) for lv in range(1, 6)]
        cv2.imwrite(f'{tmp}/ciel-{th}.jpg', np.vstack([np.hstack(r[:3]), np.hstack(r[3:] + [np.zeros_like(r[0])])]), [cv2.IMWRITE_JPEG_QUALITY, 86])
    for th in ('day', 'winter-day', 'winter-night'):
        r = [cv2.resize(vemul.sur_sol(OUT, th, lv)[600:], None, fx=0.5, fy=0.5, interpolation=cv2.INTER_AREA) for lv in (0, 1, 3, 5)]
        cv2.imwrite(f'{tmp}/sol-{th}.jpg', np.hstack(r), [cv2.IMWRITE_JPEG_QUALITY, 86])
    vanimaux.verifier()
    print('à regarder :', tmp)
if __name__ == '__main__':
    verifier() if 'verifier' in sys.argv[1:] else tout()
