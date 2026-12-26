# Fabriquer les textures du décor vivant

Ces scripts Python fabriquent ce que lit `src/js/village/decor-vivant.js` dans `assets/village/lieux/vif/`. Ils ne tournent pas dans l'appli ni sur GitHub : on les lance à la main quand une image de lieu change.

## Ce qu'il faut
- Python 3 avec `numpy` et `opencv-python` (avec `xphoto` : `opencv-contrib-python`).
- Les images d'origine du lieu, telles que le propriétaire les a fournies (plus grandes que celles du jeu). Leur dossier se donne par `RL_SOURCES`. Sans elles, on peut partir des `.webp` du jeu, mais les découpes seront moins nettes.

## Lancer
```
RL_SOURCES=/chemin/des/images python3 scripts/decor-vivant/prepare.py pres_cfg masques            # tout le lieu
RL_SOURCES=/chemin/des/images python3 scripts/decor-vivant/prepare.py pres_cfg masques winter day # une seule image
RL_SOURCES=… python3 scripts/decor-vivant/prepare.py bois_cfg bois_masques           # Bois d'Ambre
RL_SOURCES=… python3 scripts/decor-vivant/prepare.py carriere_cfg carriere_masques   # Vieille Carrière
RL_SOURCES=… python3 scripts/decor-vivant/prepare.py mine_cfg mine_masques           # la mine (une seule image, nommée mine.jpg)
```
Le script affiche à la fin les rectangles de l'atlas et la position de la lune : ils se recopient dans `DV_LIEUX` (`src/js/village/decor-vivant.js`).

## Qui fait quoi
- `prepare.py` : enchaîne tout pour un lieu et écrit les fichiers `-m1`, `-m2`, `-a` (atlas) et `-c` (ciel).
- `<lieu>_cfg.py` : les images du lieu, la lanterne (contour, point d'attache), le ciel (crêtes des montagnes tracées à la main).
- `masques.py` (Prés de Brume), `bois_masques.py`, `carriere_masques.py`, `mine_masques.py` : où est l'eau (calme ou qui coule), ce que le vent fait bouger, ce qui reste rigide. Les contours sont tracés à la main sur l'image d'été de jour.
- `moulin.py`, `geo.py`, `crim.py`, `moulin-cache.png`, `moulin-large.png` : le moulin des Prés de Brume. Le cache des ailes a été fait une fois sur l'image d'été de jour (les huit images ont le même dessin) ; le décor est repeint derrière les ailes, zone par zone.
- `lanterne.py` : découpe la lanterne suspendue et repeint derrière elle.
- `ciel.py` : trouve le ciel visible, fabrique la bande de ciel qui défile (étoiles et lune retirées la nuit), raccordée bord à bord.
- `eau.py` : le masque de l'étang des Prés de Brume.

Toutes les mesures sont en pixels de l'image du lieu à la taille du jeu. Chaque lieu se vérifie à l'œil après fabrication : aucun test ne juge la beauté.
