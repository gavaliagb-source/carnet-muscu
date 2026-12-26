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
Le script affiche à la fin les rectangles de l'atlas, la position de la lune et la taille de la bande de ciel : ils se recopient dans `DV_LIEUX` (`src/js/village/decor-vivant.js`). Une texture refaite garde son nom : augmenter `DV_VER` dans ce même fichier, sinon les téléphones gardent l'ancienne.

## Qui fait quoi
- `prepare.py` : enchaîne tout pour un lieu et écrit les fichiers `-m1`, `-m2`, `-a` (atlas) et `-c` (ciel).
- `<lieu>_cfg.py` : les images du lieu, la lanterne (contour, point d'attache), le ciel (crêtes des montagnes tracées à la main).
- `masques.py` (Prés de Brume), `bois_masques.py`, `carriere_masques.py`, `mine_masques.py` : où est l'eau (calme ou qui coule), ce que le vent fait bouger, ce qui reste rigide. Les contours sont tracés à la main sur l'image d'été de jour.
- `moulin.py`, `geo.py`, `crim.py`, `moulin-cache.png`, `moulin-large.png` : le moulin des Prés de Brume. Le cache des ailes a été fait une fois sur l'image d'été de jour (les huit images ont le même dessin) ; le décor est repeint derrière les ailes, zone par zone.
- `lanterne.py` : découpe la lanterne suspendue et repeint derrière elle.
- `ciel.py` : trouve le ciel visible, fabrique la bande de ciel qui défile (étoiles et lune retirées la nuit), raccordée bord à bord.
- `ciel2.py` (Vieille Carrière, réglages `CIEL2` de `carriere_cfg.py`) : pour un lieu où des objets fins passent devant le ciel (grue, cordes, sapins). Le cache du ciel est fait pixel par pixel sur l'image d'été du jeu : tout ce qui est au-dessus de la ligne du sol tracée à la main, moins le bois et les arbres trouvés par leur couleur dans les boîtes données, plus la neige posée l'hiver (tracée à la main). La bande : le ciel de l'image du jeu à sa place (ce qui est caché est repeint par le ciel voisin, les étoiles et la lune sont retirées la nuit), puis une éclaircie qui ferme la boucle. Elle se lit avec « d: 1 » dans `DV_LIEUX` et sa largeur se recopie dans `ciel.l`. Les images du jeu (`assets/village/lieux/<lieu>-<saison>-<heure>.webp`) doivent exister avant de lancer le script.
- `eau.py` : le masque de l'étang des Prés de Brume.

Toutes les mesures sont en pixels de l'image du lieu à la taille du jeu. Chaque lieu se vérifie à l'œil après fabrication : aucun test ne juge la beauté.

## La carte du Village
`scripts/decor-vivant/village/` fabrique ce que lit `src/js/village/decor-carte.js` (`assets/village/lieux/vif/village-*`). Rien d'autre à fournir que les fonds et les calques du jeu (`assets/village/layers/`).
```
python3 scripts/decor-vivant/village/fabrique.py            # tout refaire (une dizaine de minutes)
python3 scripts/decor-vivant/village/fabrique.py verifier   # écrit dans /tmp/decor-vivant/village/ les caches posés en couleur sur la carte, pour chaque thème et chaque niveau
```
- `vcom.py` : lit les fonds et les calques, assemble la carte comme le jeu. `village-sol.npy` : la ligne des crêtes (au-dessus, c'est le ciel), tracée à la main sur le fond d'été.
- `vciel.py` : le cache du ciel. Le fond (crêtes, grande ruine de cinq fonds tracée à la main) et, pour chaque calque qui touche le ciel et chaque niveau, sa silhouette : ce qui diffère du fond de jour, près de traits nets ou de couleurs de pierre. Deux jeux : l'été (sert aussi au printemps, à l'automne et à l'hiver de nuit) et l'hiver de jour.
- `vbande.py` : la bande de ciel de chaque fond (le ciel du fond, où ce qui le cache est repeint, puis un pont de 240 pixels qui la referme) ; la nuit, une seconde bande dessous pour ce qui reste fixe (étoiles, lune, lueur de la lune). Se sert de `ciel2.py`.
- `veau.py` : les contours de l'eau, tracés à la main (bassins, trois chutes, rivière), et le tri par la couleur à l'intérieur.
- `vsol.py` : le cache du sol (rouge : eau calme ; vert : vent ; bleu : eau qui tombe) pour le fond et pour chaque calque à chaque niveau, en trois familles : l'été (six thèmes), l'hiver de jour, l'hiver de nuit. L'hiver, pas de vent.
- `vemul.py` : refait hors du jeu ce que le jeu compose, pour la commande « verifier ».
- `vanimaux.py` : les animaux de la ferme (calque du Refuge). Un gabarit donne la case de chaque animal, son petit trajet, la durée de son tour et son genre ; le script trouve la forme exacte de chacun sur les quinze dessins du Refuge et écrit une planche par famille (`village-ani`, `village-ani-hj`, `village-ani-hn` : une rangée par niveau ; rouge : la forme ; vert et bleu : sa place au sol, au plus juste puis plus large). Il affiche le tableau `animaux` à recopier dans `DV_CARTE`. `python3 scripts/decor-vivant/village/vanimaux.py verifier` écrit, pour chaque dessin, les formes trouvées et le sol sans les animaux. Le sol sous chaque animal n'est pas fabriqué ici : le jeu le rebouche lui-même avec les couleurs du thème affiché.

Les points des cheminées, du foyer, des cristaux et des drapeaux (`DV_CARTE`) se relèvent à la main sur les images, et se vérifient sur les huit thèmes : les calques d'hiver ne sont pas les dessins de l'été. Une texture refaite garde son nom : augmenter `DV_VER`.

## L'intérieur des bâtiments
`src/js/village/decor-pieces.js` décrit chaque image de pièce par des mesures (flammes, lueurs, bassins). `scripts/decor-vivant/pieces/flammes.py` aide à les relever : on lui donne des points à l'œil, il rend la boîte de chaque flamme et une image de contrôle.

Ce qui pend (bannières, lanternes, bouquets, cordes, sacs) se balance seul, devant le mur repeint : `scripts/decor-vivant/pieces/pendules.py` découpe chaque objet et écrit une planche par pièce, `assets/village/interiors/vif/<pièce>-p.webp` (pour chaque objet, le mur repeint puis sa forme en gris).
- `pieces/pendules_cfg.py` : pour chaque objet, le point d'attache et un contour tracé à la main, quelques pixels autour de lui (les réglages sont expliqués en tête du fichier). Pour relever un contour : agrandir la zone avec une grille tous les 10 pixels.
- `python3 scripts/decor-vivant/pieces/pendules.py [pièce ...]` : affine chaque contour (les couleurs de l'objet et celles du mur décident dans une bande autour du tracé ; ce qui ressemble au mur deviné derrière est retiré), repeint le mur, écrit la planche et affiche la ligne `pendules` et la taille `planche` à recopier dans `DV_PIECES`. Il écrit aussi deux images à regarder dans `$RL_TMP` (ou `/tmp/decor-vivant/pieces`) : les contours (rouge : le tracé ; vert : la forme gardée ; à côté, l'objet seul et le mur repeint), puis chaque objet poussé à gauche, au repos et à droite comme le jeu le dessinera.
- Un objet à jour, où le mur se voit au travers (racines, rouleau de corde), ne se découpe pas proprement : le laisser fixe.
- Une planche refaite garde son nom : augmenter `DV_VER`.
