# Village (Runelift 2.0, phase 2)

Code : `src/js/village/`, `src/css/village/` et les fichiers JS listés dans `src/domaines.json`. Dans ce texte, « `index.html` : … » veut dire « dans `src/` » (`node scripts/build.js --ou nom`). Audit, dépannage : `.claude/audits/village.md`.

## État : Bêta, centre du jeu
Les changements récents, du plus neuf au plus vieux (garder 8 lignes au plus, le reste est dans `.claude/journal.md`) :
- 29 déc. 2026 : **chantier** (demande du propriétaire : « une meilleure animation »). `src/js/village/chantier.js`, appelé par `animate` (`village.js`) pour toute construction et amélioration : la carte se rapproche (`vlcam`), les matériaux volent (du coffre de départ s'il paie), l'échafaudage monte, trois coups de marteau font sortir l'image du sol (`clip-path`), puis éclat et poussière ; 3,3 s, un toucher accélère. Mouvement réduit ou familier calme (`compStill`) : fenêtre « Construit » tout de suite.
- 29 déc. 2026 : **chaîne de départ** (idée et ordre du propriétaire). `src/js/village/chaine-depart.js` : à la fin de la 1re séance, `chSeance()` donne un coffre (`S.chn = 1`) qui paie Refuge, Forge, Maison, Alchimiste, Sanctuaire, un à la fois ; à la 2e (`S.chn = 2`), Atelier des Gemmes et Monument. Règles pures : `RuneliftV2.CHAIN`, `chainNext`, `chainBuild`. Le coffre paie au moment de bâtir, sans passer par la bourse. La fenêtre « Construit » dit à quoi sert le bâtiment (`CH_DIT`), donne de quoi l'essayer (`chEssai`, clé d'Or `ch-…`) et propose le suivant. Reprise : barre du haut du Village, repère `vlbut`, ligne dans « Bien démarrer ». Un tout nouveau (`chNeuf`) n'a plus sa Maison d'office. Test : `tests/chaine-depart-browser.js` (`RL_CAPTURES=dossier` garde les écrans).
- 26 déc. 2026 : **décor vivant des lieux** (demande du propriétaire : « animer pour de vrai », « le plus beau possible », « pour tous les lieux »). `src/js/village/decor-vivant.js` pose un canvas WebGL (`.invif`) sur l'image du lieu : `decorVif(id)` est appelée par `Interiors.view` après chaque rendu d'un lieu, `DV_LIEUX` dit ce qui bouge dans chaque lieu (mesures en pixels de l'image), `DVI` garde le canvas d'un rendu à l'autre. Un seul shader (`DV_FS`) : vent dans les plantes, eau calme (rides, ondes, éclats) ou eau qui coule, ciel qui défile derrière les montagnes (la lune et les étoiles restent fixes), ailes du moulin et lanterne découpées qui tournent ou se balancent au-dessus du décor repeint, lueurs, brume, ombre des nuages, pollen. Textures dans `assets/village/lieux/vif/` : `<lieu>-m1.webp` (eau, vent, herbes suspendues ou eau qui coule), `<lieu>-<saison>-m2.webp` (brume, ombre des ailes, ciel), `…-<heure>-a.webp` (morceaux découpés et décor repeint derrière eux), `…-<heure>-c.webp` (bande de ciel raccordée). Vieille Carrière (correctif du 26 déc. 2026, retour du propriétaire : « le nuage est pas bon ») : cache du ciel au pixel près et à la taille de l'image, bande faite du vrai ciel de l'image du jeu puis d'une éclaircie, moteur en « image + ciel déplacé - ciel en place » (d: 1 dans `DV_LIEUX`) : les nuages passent derrière la grue, entre ses cordes et derrière les sapins, la nuit les étoiles et la lune restent fixes et pâlissent quand un nuage clair passe devant. `DV_VER` est à augmenter quand une texture est refaite. Elles sont fabriquées par `scripts/decor-vivant/` à partir des images d'origine du propriétaire (voir son `LISEZ-MOI.md`) : une image de lieu refaite demande de les refaire. Bouton de la barre du lieu (`dvBouton`, `dvBascule`) : coupe ou remet, choix gardé sur l'appareil (`localStorage` `rl-decor`). Image fixe gardée sans WebGL, avec « réduire les animations », ou si le téléphone peine (`dvTour` dessine plus petit puis arrête pour la visite). 30 images par seconde, seulement la partie visible, rien quand l'écran est caché. Même code pour le web, Android et l'iPhone (aucun module natif). Fait : les quatre lieux. Prés de Brume (moulin, étang, puits, herbes du séchoir, ciel) ; Bois d'Ambre (ruisseau qui coule, ambre du vieil arbre ; le ciel, caché par les branches, ne défile pas) ; Vieille Carrière (cascade, bassin, cristaux, ciel) ; mine (bassin, gouttes, cristaux, une seule image, `sombre`). Chaque lieu a sa lanterne découpée. En hiver l'eau est presque figée (`hiver` dans `DV_LIEUX`).
- 26 déc. 2026 : **décor vivant de la carte du Village** (demande du propriétaire : « il manque juste le village principal » ; ses choix : nuages qui avancent, cascades et rivière, arbres et drapeaux, fumée, feux et lumières ; publié avant les intérieurs, qui viennent ensuite). Second moteur, `src/js/village/decor-scene.js` : le canvas WebGL `.dv2` est transparent et ne rend que la différence avec l'image de la page (`dv2Source`, sortie en couleur prémultipliée toujours valable) ; les images de la carte restent donc nettes dessous et l'éclat doré d'un chantier reste visible. Ce que la scène demande est compilé à la demande (VENT, DRAPEAUX, EAU, FLUX, CIEL, FENETRES, LUEURS, FUMEE). `src/js/village/decor-carte.js` : `decorCarte` est appelée par `Village.view` (dès que la page est en place) et par le chantier d'un bâtiment (qui attend sa promesse, 0,6 s au plus, pour que le décor connaisse la nouvelle silhouette avant que le bâtiment n'apparaisse) ; `dvcPrepare` refait dans des canvas l'image entière (fond + calques à leur niveau), le cache du ciel (crêtes du fond, ruine, silhouette de chaque calque qui touche le ciel) et le cache du sol (vent, eau calme, eau qui tombe), puis les donne au moteur ; `DV_CARTE` porte les mesures en pixels de la carte (cheminées, foyer de la Forge, cristaux des Runes, drapeaux, courant de la rivière) ; `DVC` garde la scène 3 minutes quand on quitte le Village (le ciel reprend où il en était). Ciel : la bande (1320 de large) est le ciel du fond puis un pont de 240 pixels qui la referme ; au départ l'écran montre exactement l'image ; le ciel du fond remplace celui de chaque calque (ils ne sont pas la même peinture en automne et la nuit ; la seconde lune d'un calque d'automne disparaît) ; la nuit, étoiles, lune et lueur de la lune restent fixes (moitié basse de la bande). Eau : la peinture de l'eau avance le long du courant (deux passes qui se relaient), sans jamais aller chercher la couleur hors de l'eau. Fumée : un panache par cheminée, qui penche du même côté que la fumée déjà peinte. **Animaux de la ferme** (demande du propriétaire, 26 déc. 2026 : « les animaux aussi dans la ferme ») : les vaches, la chèvre, ses petits et les poules du calque du Refuge se promènent ; chacun attend, fait quelques pas dans le sens où il regarde, attend, fait demi-tour (on le montre en miroir), revient ; un grand baisse la tête pour brouter, un petit picore par à-coups et sautille. Chaque animal est découpé d'avance (`scripts/decor-vivant/village/vanimaux.py` : un gabarit donne sa case à quelques pixels près, le script trouve sa forme sur chacun des quinze dessins du Refuge) ; `DV_CARTE.animaux` donne, par famille et par niveau, la rangée de la planche et la liste des animaux ; `dvcPrepare` pose dans une petite texture la rangée du niveau et, dessous, le sol rebouché à la place de chacun (`dvcBouche` : les couleurs du thème affiché, sans texture à fabriquer par thème) ; `dv2Animal` calcule l'état de chaque animal une fois par image, hors du shader (bloc ANIMAUX de `dv2Source`, qui ne fait rien hors de la boîte de la ferme). Tant qu'un animal est à sa place sans bouger, rien n'est dessiné : son ombre peinte reste. **Trois familles de dessins** (mesuré : les calques de printemps, d'été et d'automne, de jour et de nuit, sont le même dessin recoloré ; ceux de l'hiver sont d'autres dessins) : « été » (six thèmes), « hiver de nuit » (les bâtiments de l'été sous la neige : mêmes silhouettes, son eau à lui) et « hiver de jour » (autres bâtiments à plusieurs niveaux : ses silhouettes, son eau, une cheminée de la Forge ailleurs au niveau 2 et une seule aux niveaux 3 et 4, pas de drapeau au niveau 4 du Monument, pas de cristal au sommet de la tour au niveau 3 : `hiverJour` dans `DV_CARTE`, `dvcPoints`). L'hiver : pas de vent, eau plus lente. Textures : `assets/village/lieux/vif/village-*` (44 fichiers, 620 ko ; un joueur ne charge que celles du thème affiché), fabriquées par `scripts/decor-vivant/village/fabrique.py`. Bouton du vent en haut à droite de la carte (`dvCarteBouton`, action `vl-vif` → `dvBascule` : le même réglage que dans les lieux, gardé sur l'appareil). Les anciens reflets d'eau de la carte (`fxWater` dans `village.js`) se taisent quand le décor vivant tourne ; la neige et les feuilles restent. Replis : pas de WebGL, « réduire les animations », téléphone qui peine (dessin plus petit, puis carte fixe), puce qui dessine mal (points de contrôle `temoins` et `fixes`). Test : `tests/decor-carte-browser.js`.
- 26 déc. 2026 : **décor vivant de l'intérieur des bâtiments**, les douze images : Forge, Alchimiste, Maison (ses trois images), puis Sanctuaire, Runes, Monument, Refuge, grenier, cave et tente de Barnabé (demande du propriétaire : « et à l'intérieur des maisons » ; ses choix : flammes et leur lumière, fumée et vapeur, eau, cristaux et lueurs, lanternes et herbes). `src/js/village/decor-pieces.js` : `decorPiece` est appelée par `Interiors.view` après chaque rendu d'une pièce qui n'est pas un lieu ; `DV_PIECES` décrit chaque image de pièce par des mesures en pixels (1920 x 1080) : `flammes` (une flamme nue danse et se tord vers sa pointe, sans emporter le mur : seul ce qui est flamme se déplace ; hauteur négative pour un feu enfermé, lanterne, lampe, braises, réchaud : sa lumière seule vacille), `pendules` (ce qui pend se balance seul, le mur reste fixe : bannières de la Guilde, lanternes et leur chaîne, bouquets d'herbes, cordes, sacs ; chaque objet est découpé d'avance par `scripts/decor-vivant/pieces/pendules.py`, qui range dans une planche par pièce, `assets/village/interiors/vif/`, le mur repeint derrière lui et sa forme ; correctif du 26 déc. 2026, retour du propriétaire : « un drapeau dans la guilde, le mur bouge aussi » : le moteur faisait glisser un rectangle entier de l'image), `lueurs` (fioles, cristaux, pierre runique), `bassins` (l'eau du bassin du Sanctuaire : une tache ovale d'eau calme) ; les plus grandes flammes éclairent aussi les murs, d'une lumière large et douce, sans tache vive posée sur la flamme (`dvpRegles`, six lueurs au plus ; la force de chaque lueur est calculée une fois par image dans `dv2Tour`, pas pour chaque pixel). Au plus 12 flammes, 6 pendules, 2 bassins par pièce. Même moteur que la carte (`src/js/village/decor-scene.js`, blocs FLAMMES et PENDULES), même canvas `.dv2` posé juste après l'image (`DVP`, gardé 30 s quand on sort) ; les poussières, braises et vapeurs de `ambStart` et les halos `.inglow` restent. Bouton du vent dans la barre de la pièce (`dvBouton`). Une image de pièce sans mesures resterait fixe et sans bouton : le test refuse qu'il y en ait une. `scripts/decor-vivant/pieces/flammes.py` aide à relever les flammes d'une image. Test : `tests/decor-pieces-browser.js`.
- 25 déc. 2026 : **lieux autour du Village** (Bois d'Ambre, Vieille Carrière, Prés de Brume ; demande du propriétaire). `LIEUX` (`src/js/village/lieux.js`) : repère sur la carte (`lieuPins`), image selon la saison et l'heure (`lieuArt`, 24 fichiers dans `assets/village/lieux/`), familier parti en expédition vu sur place (`lieuScene`), fiche pour l'envoyer ou prendre le butin (`lieuFiche`). Visite libre, aucune ressource en plus de l'Expédition. Décidé : pas de combat pour l'instant. 26 déc. : la mine de la Carrière se visite (`LIEUX.mine`, une seule image) ; un souvenir caché par endroit (`SOUVENIRS`, `secTap` : 3 touches, gardé dans `S.secrets`, clés `l-bois`, `l-mine`, `l-pres`), exposé au Mur des trophées (`souvenirsCard`), sans aucun gain.
- 25 déc. 2026 : **scène du poste en tête des écrans du jeu ouverts en plein écran** (demande du propriétaire : « tout aussi beau »). `vueDecor` (`src/js/village/decor.js`, appelée par `render` dans `src/js/commun/ecran-deplie.js` et par l'aperçu du retour dans `glisser.js`) : la liste `VUE_SCENE` dit quel poste habille quel écran (Mur des trophées, Médailles, Trophées, Bestiaire, Armurerie → `house.trophies` ; Mon personnage → `house.mirror`, avec le héros et son prénom ; Classements, Ligues, Saison, Classement de la semaine → `monument.war`). Le contenu est rangé dans `vparch` (cartes en parchemin, titres en Georgia, `decor.css`). Chat, raid et Aventure : rien, ce sont des écrans où on joue ; le Grimoire non plus (livre plein écran). Le Passe de saison a sa propre scène (`psScene`).
- 12.190.0 : Miroir = classe et apparence (`heroMirror`, niveau par `mir-stat`), un seul poste pour le grimoire, Pierre d'âme depuis toute classe (`txOpen`, `txDo`), appui long sur la carte = `buildSheet`, nom du familier modifiable (`famRename`), familier choisi à l'éclosion, Enclume avec avant → après (`Gear.fxUp`), test `maison-browser`
- 12.138.0 : sous-sol de la Maison (pièce `cellar`, 4 coffres achetés, `S.cellar`)
- 12.134.0 : textes des niveaux (Maison = Coffre, Forge, Monument), Gemmes = Rune de départ à l'Atelier, recette directe du Grand élixir retirée, noms en double renommés
- 12.131.0 : inspection de toutes les pièces (aucune erreur JS) ; textes des ressources et des Caisses, Autel des âmes expliqué, grimoire lisible (portrait de classe), Gemmes du Coffre, coûts de l'Établi, familier de l'Autel d'éveil
- 12.127.0 : Aventure = Donjon + coffres ; Tableau des quêtes au Monument (`quests`), Mur des trophées (vue `trophies`) et Miroir (`ghero`) à la Maison ; calques rognés (`BOX`, ~85 % de pixels décodés en moins) ; `_niv` retirés
- 12.126.0 : Alambic illustré (`alembic`, `alBrew`, `V2.MIXES`), herbes + bois au lieu de l'Or, 4 fusions
- 12.125.0 : easter egg du grenier (trappe de la Maison touchée 3 fois → grenier, œuf du Lutin des poussières, objet perdu chaque jour ; secret, pas dans le journal des versions)
- 12.123.0 : Coffre de la Maison = tout l'inventaire en grille (`Gear.chest`), vente et destruction en lot, cadenas `it.lk`
- 12.122.0 : écran large (pliant ouvert) : carte pleine largeur qui défile (`.vlscr`, `scrStart`)
- 12.121.0 : fenêtres et intérieurs montrent le bâtiment de la carte (`Village.pic`, `CROP`), coût = « 7 · tu as 664 » (`costRows`, `goalBar`), bouton désactivé grisé dans les fenêtres du jeu
- 12.104.0 : bâtiment au niveau 0 = fenêtre Construire au lieu de l'intérieur en ruines (`open`, le mode test garde l'entrée libre)
- 12.52.0 : Miroir illustré (`assets/village/mirror.webp`, zones `.mz` en %, bouton Talents retiré)
- 12.51.0 : mode test (`S.settings.lab`) ouvre les postes verrouillés et tous les déblocages `unl()`
- 12.50.0 : Aventure allégée (Barnabé, Monument, compagnon dans leurs lieux), images des pièces versionnées
- 12.49.0 : écrans du jeu en peau « registre d'expédition » (`GM_SKIN`)
- 12.48.0 : portes « Sortir » dans 6 pièces (nouvelles images)
- 12.46.0 : carte fixe, Aventure (ancien contenu Guilde) par le bouton épées
- 12.45.1 : intérieurs vivants (poussières, fumée, braises, lucioles ; sans étincelles, halo ni lueur d'autel)
- 12.44.0 : intérieurs plein espace, contrôles en superposition
- 12.43.0 : les 8 intérieurs peints (scènes panoramiques, zones calées)
- 12.42.0 : scène du Monument (panoramique 16:9, 5 zones, lueur de l'autel, tiroir parchemin, « Zones » en mode test)
- 12.41.0 : Guilde dans le Monument (5 postes, scènes via `assets/village/interiors/manifest.json`, emplacements `assets/ASSETS.md`)
- 12.40.0 : onglet Guilde fusionné sous la carte (héros et familier retirés de la carte en 12.45.2), Maison = Miroir + Talents + Journal
- 12.30.0 : Vitrine de l'Atelier (anneaux, Gemmes), Pièce rare de Barnabé, Forge = armes + armures
- 12.29.0 : Gemmes en 4 raretés (taille, Creuset de fusion, retrait au dé, Huile de sertissage)
- 12.25.0 : intérieurs des bâtiments (postes, `interiors.js`), étal de Barnabé
- 12.22.2 : ciel des ruines sans nuage coupé
- 12.22.1 : eau limitée aux vraies zones d'eau, plus douce
- 12.22.0 : eau, neige et feuilles animées (canvas)
- 12.21.1 : vraies ruines de niveau 0 par saison
- 12.21.0 : 4 saisons × jour/nuit (auto selon le mois)
- 12.20.7 : calques de nuit identiques au jour
- 12.20.6 : Jour/Nuit en calques (nuit 20 h-6 h, fondu), tout le monde part du niveau 0
- 12.20.5 : ruines du niveau 0
- 12.20.4 : carte en calques

## Points d'entrée (ancien index)
- `village.js` (`Village.view`, `vl-…`), intérieurs `interiors.js` (`VIEWS.vint`, `POSTS`, `in-…`, scènes `assets/village/interiors/manifest.json`), règles dans `runelift-v2.js` ; `assets/village/layers/` (calques + `manifest.json`) ; images attendues : `assets/ASSETS.md`

## 12.127.0 : audit du 15 décembre
- Calques rognés à la zone de leur bâtiment (même nom de fichier, `?v=2` ajouté par `layer()`) ; `BOX` (px de la carte 1080 × 1920) et `boxCss(id)` placent chaque `.vlly` ; `pic()` recadre dans la zone. Le téléphone décode environ 85 % de pixels en moins.
- Illustrations `assets/village/*_niv*.webp` retirées (`img` et le repli de `pic` aussi) ; `heroTok`/`famTok` retirés.
- Maison : Miroir → `heroMirror` (classe, apparence ; plaque du bas `mir-stat` → vue `ghero`, 12.190.0) ; Mur des trophées → vue `trophies` (onglets Trophées, Médailles, Bestiaire, Collection ; `S.settings.twTab`, action `tw-tab`). Monument : poste `quests` (badge si la quête du jour reste à faire), Table de guerre → `gox` vers `ranks`. Action `gox` = fermer le panneau puis `go(v, {k})`.

Onglet « Village » (mode Aventure seulement) : carte verticale où l'on construit 7 bâtiments, niveaux 0 à 5, et leurs intérieurs.

## Fichiers clés
- `runelift-v2.js` : règles pures. `VB` (noms, répartition des matériaux), `TIERS`/`buildCost`/`buildCheck`/`build` (matériaux 15, 50, 140, 290, 630 depuis 12.137.0), `fx(s)` (effets des niveaux), `BEN` (textes des bénéfices), `GEAR` (armures, anneaux), `upCost`, `recycleValue` (`forgeShop` retiré en 12.137.0 : la boutique de la Forge passe par `S.fshop`), `RUNES`/`RUNE_FX`/`runeCost`, `BLESS`/`blessOn`, `actBoost`, `gearFx`, `RECIPES`/`recipeCost`, `CELLAR`/`cellarCheck`/`cellarUp` (sous-sol de la Maison, 12.138.0, voir heros-progression.md).
- `village.js` : écran et actions (`Village.view`, `Village.act` pour tous les `data-act="vl-…"`, `Village.open`), positions `POS` (en % de la carte), animation de chantier, CSS injecté (`#vlcss`).
- `assets/village/layers/` : carte en calques (voir plus bas) ; `assets/village/{id}_niv{N}.webp` : illustrations des fiches et `<id>_niv1..5.webp` (480 px, 2,2 Mo en tout ; l'archive d'origine en PNG faisait 43 Mo).
- `index.html` : onglet du bas (`renderChrome`), `ROOT_TABS`, `VIEWS.village`, aiguillage `vl-` dans `onClickAct0`, icônes Lucide (`castle`, `home`, `flask`, `paw`, `pickaxe`, `trees`, `diamond`, `upc`, `ring`…).

## Points d'entrée
- `setRoot('village')` ; un bâtiment : `Village.open(id)` (niveau 0 = fenêtre de construction).

## Dépendances
- Économie : construire coûte de l'Or (`S.gold`) et `S.mats` ; niveaux 4 et 5 : Cœurs de raid et niveau de héros 30 / 45.
- Raid : `raLoot` donne 1 Cœur de raid par raid vaincu, + `fx.coreBonus` (Monument 3 et 5).
- Héros (Forge) : `fgCap()` = plafond d'amélioration des armes (`FORGE_CAP`), coût en éclats ET en Or (`fgUp`) ; migration : la Forge n'est jamais sous le niveau qu'exige l'arme la plus forgée.
- Donjon : `sheet()` passe `gear` (`gearFx` : armure → PV max avec `scaleHp`, anneau → critique ou Or de fin de run `payMul`, Runes de l'arme → critique, Saignement d'ouverture, dégâts, soin après victoire, bénédiction) ; potion `S.inv.dsoin` rangée au départ de la run.
- Activités : `actGrant` passe `actBoost(S)` (Refuge +10 % d'XP de familier par niveau, bénédictions Forge / Sève / Lien).
- Compagnon : le Refuge change `compSt().act` ; la Maison enregistre des builds (`S.inv.presets`).

## Tests
- `tests/village.test.js` (coûts, prérequis, effets, migration de la Forge, équipement et moteur du Donjon, boutique, recyclage, bonus d'activité, images), `tests/village-browser.js` (carte 9:16, niveaux 0 à 5, construction animée, 7 intérieurs et leurs actions, anglais).

## Carte en calques Jour / Nuit (12.20.6) et saisons (12.21.0)
- Saisons : `seasonOf()` = printemps mars-mai, été juin-août, automne sept.-nov., hiver déc.-févr. ; thème = `day`/`night` en été, sinon `<saison>-<day|night>` (`assets/village/layers/<saison>/<day|night>/`, mêmes noms de fichiers). Manifeste v4 : 8 thèmes + `seasons`. Mode test : 3e ligne `Auto | Printemps | Été | Automne | Hiver` (`preview.season`). Découpe : scène complète du niveau N × alpha de `{id}_lvl{N}.webp` (jour). Fonds (12.22.2) : stage_0 de la saison en entier (le mélanger au stage_1 coupait les nuages), lune du stage 5 recollée la nuit ; hiver jour = stage_0 du 1er envoi (celui du 2e envoi n'est pas aligné). Nuit : le carré de ciel x 190-520, y 40-300 (la lune) vient du stage 5 dans le fond et les calques du Monument, sinon la lune changeait de place et se coupait au bord du calque.
- Jour : `assets/village/layers/`, Nuit : `assets/village/layers/night/` (mêmes noms). Depuis 12.20.7, chaque calque de nuit = village de nuit complet du même niveau découpé avec l'alpha du calque de jour : pour refaire la nuit, repartir des villages de jour composés (fond + 7 calques du niveau), puis découper de la même façon. Manifeste v3 : `themes.day|night` (`base`, `layerPattern`), copiés dans `THEMES` (`village.js`) ; `theme()` = nuit de 20 h à 5 h 59 (heure de l'appareil) ou thème forcé en mode test ; `swapTheme()` fait un fondu (`.vlfade`, ancienne image par-dessus qui s'efface) ; vérification chaque minute tant que le Village est affiché (`watch`).
- `assets/village/layers/` : `base_stage0.webp` (les 7 emplacements en ruines) et `{id}_lvl{1..5}.webp`, chacun plein cadre 1080×1920, posé par-dessus (`.vlly`, z-index du manifeste) dès le niveau 1. Au niveau 0 rien n'est posé : on voit les ruines du fond. Aucune position à calculer.
- `manifest.json` : `base`, `levels`, `zIndex` et repère `pin` en % ; `BASE`, `LEVELS` et `MAN` dans `village.js` en sont la copie (le test navigateur vérifie qu'elles sont égales : changer les deux).
- `HIT` : zone cliquable en % autour de chaque bâtiment (mesurée sur les calques).
- Repères `.vlpin` (z 20) : nom court (`SHORT`) + niveau ou « Construire », point doré `.vlup` si l'amélioration est possible.
- Les illustrations seules `{id}_niv{N}.webp` servent aux fiches (construction, intérieur, récapitulatif).

## Écran large (12.122.0)
- `.vlbox > .vlscr > .vlmap` : carte verrouillée en bas sur un téléphone haut ; dès `min-aspect-ratio: 27/50`, `.vlscr` défile (`scrStart` : départ en bas, position gardée entre les rendus et au pliage). `.vlplay` reste hors de `.vlscr` (toujours visible).

## Ambiance animée (12.22.0)
- `<canvas class="vlfx">` dans `.vlmap` (z 10 : au-dessus des calques 1-4, sous les zones 11-14 et repères 20, `pointer-events: none`), absent si `fxOn()` est faux (mode test `Anim: OFF`, ou « réduire les animations » du système). `fxStart()` après chaque rendu : `ResizeObserver` (dpr ≤ 2), `fxSeed()` au changement de thème, boucle `fxTick` qui s'arrête seule si le canvas disparaît, hors Village ou écran caché.
- Positions en fraction de la carte : `FALLS` (cascade centrale, chute sous le pont, petite chute à gauche ; filets vers le bas), `POOLS` (bassins et rivière : reflets qui suivent le courant). L'eau est dessinée dans un canvas à part puis découpée (`destination-in`) par `assets/village/layers/water_mask_r{N}.webp`, N = niveau affiché du Refuge (son toit couvre la rivière). Masque = pixels d'eau (teinte 85-115 HSV ou écume claire) présents sur les scènes de jour été/printemps/automne de tous les niveaux, nettoyé puis flouté (bords fondus). Si les scènes changent de cadrage, refaire les masques et remesurer.
- `Village._fx()` (tests) : `run`, `th`, `n`, `amb` (flocons + feuilles), `water` (masque chargé), `mask`, `frames`.

## Maison et Forge (Phase 3, 12.23.0)
- Maison : équipement actif par emplacement (`Gear.worn`), bouton « Tout l’équipement », builds qui gardent aussi les objets de butin (`Gear.exists`, `Gear.nameOfId`).
- Forge : amélioration des objets portés (`vl-iup`, `upCost`), fabrication (`vl-csel`, `vl-craft` : `craftCost`, `craftWeights` selon le niveau de Forge, `data-core` = 1 Cœur de raid pour Épique ou mieux), boutique de la semaine en objets (`forgeItems`, un achat par objet et par semaine dans `S.fshop`), recyclage (`gr-recy`, `recycleMats`). `Village.refresh()` remet à jour le bâtiment ouvert.

## Noms (3.0, 12.24.0)
- Le bâtiment `runes` s'affiche « Atelier des Gemmes » ; les Runes d'arme s'affichent « Gemmes » (clés `runes`, `RUNES`, `rune_<id>` inchangées). `soulStone` s'affiche « Pierre d'âme ».

## Intérieurs (3.0b, 12.25.0)
- `interiors.js` : toucher un bâtiment ouvre `go('vint', {k})` (titre `Interiors.title`). Vue : illustration `ART[id].s[état]` avec repères `ART[id].pos[poste] = [x %, y %]`, sinon bandeau (image du bâtiment `Village.img`, grisée au niveau 0) ; bouton Construire ou Améliorer (`vl-up`) ; tuiles des postes (`.intile`, `data-act="in-st"`). État `stateOf` : 0 (niveau 0), 1 (1-2), 2 (3-4), 3 (5).
- `POSTS[id]` = [clé, icône, nom, rôle, niveau requis, action]. Sans action : panneau du bas `#vlst` rempli par `Village.station(id, clé)` (sections de `BUILD_FN`, ex. Forge : `upgrade`, `craft`, `shop`, `recycle`). Avec action : écran (Trophées) ou boutique (Barnabé). Poste verrouillé : message, pas de panneau.
- `rePanel(id)` remet à jour `#vlst` (sinon l'ancien `#vlp`) et redessine la vue intérieure. Ajouter un poste = une ligne dans `POSTS` + une clé dans la fonction du bâtiment.
- Barnabé : repère `.vlpin.barn` (`data-id="barnabe"`, 50 %, 84 %), sans bâtiment ni zone cliquable ; intérieur à 1 poste (`shopOpen`).
- Images à venir (Gemini) : 4 par bâtiment (états 0 à 3), format portrait 3:4 ; remplir `ART` sans toucher au reste.

## Mode test
- Avec `S.settings.lab` (7 touches sur la version) : barre dans le bandeau collant `.vltop` : `Réel | Niv. 0…5 | Mix` (4 mélanges `MIXES`, le 1er = Forge 5 et le reste en ruines) + chantier, et en 2e ligne `Auto | Jour | Nuit | Anim: ON/OFF`, 3e ligne saisons. `preview` (`lv`, `mix`) ne change que l'affichage, jamais `S.village` ni la sauvegarde ; l'animation de démonstration ne paie rien et n'envoie pas de notification.
- Mode test (12.51.0) : avec `S.settings.lab`, `Interiors.station` ouvre aussi les postes verrouillés par le niveau du bâtiment et `unl()` (index.html) rend tout débloqué (classe, Forge, raid, talents).

## Pièges
- Niveau 0 pour tous (12.20.6) : `migrateToV2` ne donne plus aucun niveau d'office ; une seule fois (`S.v2.v0`), les niveaux offerts par 12.19 à 12.20.5 repassent à 0 (un niveau payé au-dessus reste). Forge au niveau 0 : `fgCap()` = 0, aucune amélioration d'arme avant de la construire.
- Chaque texte de bénéfice (`BEN`) doit correspondre à un effet réellement appliqué.
- Nouveaux champs : `S.bless` ; `S.inv.rune_<id>`, `S.inv.dsoin` (soldes fusionnés par `CB_BALANCES`), `S.inv.armors|rings` (objets par identifiant), `S.inv.weapons[nom].runes`.
- Les images sont mises en cache à l'usage par `sw.js` (pas dans `FILES`).

## Atelier des Gemmes (12.26.0)
- Emplacements = `V2.gemSlots(S, arme)` : min(niveau de l'Atelier, emplacements `gs` de l'arme).

## Sanctuaire : Cercle rituel (12.27.0)
- Poste `ritual` : purifier (niv. 1, `purifyCost`), rituel (niv. 2, `CURSE_COST` = 1 Pierre d'âme + 15 herbes, malédiction au hasard `rollCurse`, ouvre la fiche de l'objet). Actions `vl-purify`, `vl-curse` (confirmation `ask`).

## Atelier des Gemmes (3.4, 12.29.0)
- Postes : `sockets` (emplacements de l'arme + stock « Tes Gemmes », Sertir `vl-rset`), `cut` (Commune ; Rare dès niv. 3, ×3 le prix ; `vl-rcut` avec la clé de Gemme), `fuse` (Creuset, niv. 4 : 3 identiques → rareté suivante, `vl-fuse`).
- Retrait : `vl-runset` ouvre `gemOff(i)` (fenêtre `#vlgem`) ; `vl-gemoff` data-m `oil` (Huile, sans dé) ou `dice` (Or payé, résultat tiré puis animé avec `dice3d`/`roll3d` d'`index.html`, relance d'un échec dès l'Atelier 3) ; casse = `gemShards` rendus.
- Huile de sertissage : recette `soil` (Alchimiste niv. 2), objet `INV.soil` dans `index.html`.

## Boutiques (3.5, 12.30.0)
- Forge : `forgeItems` = armes et armures seulement. Atelier : poste `shop` (Vitrine), `atelierShop` (anneaux selon `ATELIER_RINGS`, Gemmes `GEM_PRICE`), achat `vl-abuy`, suivi `S.ashop = {w, b}`. Barnabé : poste `rare` (`BUILD_FN.barnabe`, `barnabeItem`, `vl-bbuy`, `S.bshop = {w, b}`). Alchimiste : recettes (potions, Huile de sertissage).

## Refuge (Phase 4, 12.33.0)
- Poste `ritual` (Autel d'éveil) : `vl-evo` → `famEvolve` + `evoCeremony`. Enclos : niveau/plafond, stade, compétence au Donjon.

## Monument → guilde (5.0, 12.35.0)
- Le niveau du Monument est publié dans la fiche de membre (`mo`) ; la moyenne des membres donne les bonus de guilde (`GuildRules.MON_TIERS`, voir guilde.md).

## Centre du jeu (12.40.0)
- L'onglet Guilde est fusionné : `Village.view` ajoute `vGuild()` sous la carte (`.vlhub`) ; `setRoot('guild')` → `village` (défile jusqu'au hub) ; en-tête : info + chat de guilde + cloche.
- Sur la carte (z 16, chemin central) : `heroTok` (héros en pied, `pclArt`, ouvre la Maison) et `famTok` (familier actif ou œuf, ouvre sa fiche ou le choix à l'éclosion).
- Maison (`interiors.js`) : postes `mirror` (`heroMirror` dans `index.html`), `skills` (`attrOpen`), `journal` (`ghero`), niveau requis 0 (utilisables avant de construire).

## Guilde dans le Monument (12.41.0)
- `POSTS.monument` (`interiors.js`) : `altar`, `war`, `supply`, `board` (action directe → `gchat`), `stele` ; niveau requis 0 ; contenu des tiroirs dans `village.js` `monument()` (blocs de `guild.js`). Pastilles : `BADGE` (chat non lu).
- Scènes : `assets/village/interiors/manifest.json` → `ART` (`s` = 4 images d'état, `pos` = repères en %), chargé au démarrage ; sans manifeste, bandeau + tuiles. Positions prévues et liste des images : `assets/ASSETS.md`.
- 12.42.0 : scène du Monument en place (16:9, panoramique `.inscene` qui défile, `zone` cliquables, repères `pos`, lueur `GLOW`). Quand une scène existe, les tuiles sont masquées. Tiroir `.parch`. Mode test : bouton « Zones » (`in-dbg`) pour voir les contours.
- 12.43.0 : les 8 intérieurs ont leur scène (`assets/village/interiors/<id>.webp`, zones dans `manifest.json`). Une lueur sans règle `GLOW` reste allumée (ambiance).
- 12.44.0 : scène plein espace (hauteur entre l'en-tête et la barre du bas : `--hdh`, `--navh`), contrôles en superposition `.inbar`. Ne pas mettre la scène en `position: fixed` : `#app` a `will-change: transform`.
- 12.45.0 : ambiance vivante (`ambStart`, canvas `.infx`, `fx` du manifeste : poussières, rayons, fumée, vapeur, braises, étincelles, lucioles), lueurs irrégulières et état `rdy` (`GLOW`), halo au toucher (`halo`). Coupé si `prefers-reduced-motion`.
- 12.45.1 : retirés à la demande du propriétaire : étincelles (enclume, meule), halo au toucher, lueur de l'autel du Monument. Ne pas les remettre sans qu'il le demande.
- 12.45.2 : héros et familier retirés de la carte (demande du propriétaire) ; `heroTok`/`famTok` restent dans `village.js` sans être appelés.
- 12.46.0 : carte verrouillée (`.vlw` hauteur écran, `.vlbox`, carte calée en bas), plus de hub sous la carte ; vue `guild` « Aventure » ouverte par le bouton épées de `Village.header()`.
- 12.48.0 : les 6 pièces (Maison, Forge, Alchimiste, Gemmes, Sanctuaire, Refuge) ont une porte : poste `door` (`EXIT`, ajouté à `POSTS`), zone dans le manifeste, retour au Village.
- 12.48.2 : Maison, `skills` et `journal` → `Grimoire.open('attr')`.
- 12.50.0 : Refuge, poste Enclos = `compCard()` (fiche du compagnon) + liste des familiers. Images des pièces en `?v=2` (cache `carnet-img` du service worker).

## Première visite (12.56.0)
- `firstTip(k)` (`index.html`, textes `TIPS`) : une fenêtre courte la première fois qu'on entre au Village ou dans un lieu (`S.tips`). Appelée par `Village.view` et `Interiors.view`.
- Forge : Légendaire garanti (`RuneliftV2.legendCost`, 3 `bossEss`), bouton `vl-craft` avec `data-leg`.

## Ambiances sonores (12.60.0)
- `Amb` dans `index.html` (liste de lecture depuis 12.60.3) : une seule musique pour la carte, tous les intérieurs et les écrans de `GM_SKIN` (grimoire, Aventure…), les 9 pistes de `assets/amb/` (`LIST`, noms des morceaux) en ordre mélangé, fondu croisé de 4 s (`XF`), suivante créée 30 s avant la fin (`PRE`), une seule piste chargée à la fois. Pause en fondu hors du jeu, en arrière-plan et au Donjon, reprise au même endroit. Volume `S.settings.musicVol` (partagé avec le Donjon) par un gain Web Audio (iPhone). Bouton `amb-tog` = panneau Son (`Amb.panel`, 12.60.4). Tests : `Amb._state()` (`live`, `track`, `vol`, `gain`, `skip()`).
- Maison (12.190.0) : un seul poste pour le livre, Grimoire du héros → `Grimoire.open('attr')` ; Classe et Combat par les signets (poste `skills` retiré).

## Bourse et postes fermés (12.61.0)
- `Village.resBar()` (Or et matériaux, `data-vlres`) s'affiche aussi en haut de chaque intérieur (`.inwal`) et, collée en haut, dans chaque panneau de poste (`.instk`). `Village.resSync()` met tous les compteurs à jour (rebond vert ou rouge) ; appelé par `rePanel`.
- `Interiors.station` : un poste fermé (bâtiment non construit ou niveau trop bas) ouvre une fiche `lockBody` (rôle, raison, coût `Village.costRows`, bouton `vl-up`) ; jamais de panneau vide, même en mode test. Repères fermés : icône cadenas.
- Barnabé : la scène s'ouvre sur l'étal (`start` 0,2 dans le manifeste).

## Prix, pastilles et bourse touchable (12.62.0)
- `costTxt` (tous les boutons de prix) : la part impayable est en rouge (`.vlno`, `data-k`, `data-m`). Toucher un bouton grisé (`missTap`) : message « Il te manque… » et la bourse tremble.
- Toucher une ressource de la bourse (`vl-res`, `resInfo`, `RES_HOW`) : ce que c'est et d'où elle vient.
- Pastilles : `BADGE` dans `interiors.js` (nouveau stock de la semaine tant que l'étal n'est pas ouvert : `S.seenWk['forge.shop'|'runes.shop'|'barnabe.rare']`, étal de Barnabé `S.shopSeen`, rituel d'éveil prêt, chat de guilde) ; `Interiors.todo(id)` → point rouge `.vldot` sur le repère de la carte.

## Bouton Donjon, sorties, fenêtres (12.63.0)
- Carte : bouton `.vlplay` (`playBtn`, action `rogue`) en bas à gauche, lit `RogueUI.status()` (`lock`, `run`, `keys`) ; doré et animé quand on peut jouer.
- Sorties (12.63.1) : Barnabé et le Monument ont aussi le poste `door` dans l'image (ouverture de la tente ; arche à la fenêtre, à droite du Feu de camp), zones et repères dans le manifeste. Pas de bouton Sortir dans la barre du bas (refusé par le propriétaire).
- Toutes les fenêtres ouvertes depuis un écran du jeu prennent la peau bois et braise (`body.gmskin .modal .sheet`, étal de Barnabé `#shopm` compris).

## 12.104.0
- Un bâtiment au niveau 0 ne se visite plus : `Village.open(id)` ouvre `buildSheet(id)` (demande du propriétaire). Le mode test (`S.settings.lab`) entre quand même. L'état `s = 0` des intérieurs (ruines) ne s'affiche donc plus qu'en mode test.

## 12.121.0
- Image d'un bâtiment dans les fenêtres (Construire, fiche, « Construit ! », bannière d'intérieur) : `Village.pic(id, niveau, classe)` = le calque de la carte du thème du moment (`layer`), recadré par CSS sur `CROP[id]` (x, y, largeur, hauteur en % de 1080 × 1920, mesurés sur les calques, pareils pour tous les thèmes). Les anciennes illustrations `assets/village/<id>_niv<n>.webp` ne servent plus que de secours (`img`). Un nouveau bâtiment ou un calque déplacé = mettre `CROP` à jour.
- Coût : `costRows` affiche le coût entier, puis « tu as N » en vert ou rouge ; `goalBar` : « coût · ce que tu as ».

## Grenier secret (12.125.0, easter egg voulu par le propriétaire : ne pas le dévoiler dans le journal des versions)
- Image de la Maison : `assets/village/interiors/house_stairs.webp` depuis 12.143.0 (trappe au plafond, arche du sous-sol au fond ; avant : `house_trap.webp`) ; grenier : `attic.webp` (manifeste `attic` : zones `trap`, `nest`).
- Dans la Maison, tant que `S.attic.found` est faux : pas de repère, seulement une zone invisible sur la trappe (`in-trap` → `trapTap` : 3 touches à moins de 4 s d'écart, grincement, lueur, puis fondu et `go('vint', {k: 'attic'})`). Ensuite le poste `attic` de la Maison s'affiche (filtré dans `posts()`).
- Grenier = lieu « fixe » comme l'étal de Barnabé (`fixed(id)` : pas de niveau ni de bouton Construire). Postes : `nest` (`atticNest`) et `trap` (retour). Œuf dans le nid : `eggTake` → `S.comp.own.lutin`, devient le familier actif, éclosion `compEvolve`, titre secret `se_att` (`secretGet('attic')`). Ensuite le Lutin dort dans le nid (image `s`) et rapporte un objet perdu une fois par jour (`giveGold('lutin', jour, 10 à 25)`, `S.attic.gift`).
- Test : `tests/grenier-browser.js`.

## Inspection des pièces (12.131.0)
- Parcours de toutes les pièces et de tous les postes (niveaux 0, 1 et 5, français et anglais, 390 et 360 px, 192 boutons d'action, construction 0 → 5) : aucune erreur JS. Corrigé : textes des ressources (`RES_HOW` : Pierre d'âme, Cœur de raid), Caisses et chariots (Cœurs = Monument niv. 4-5, fabrication Épique, éveil adulte), raison du bouton grisé de l'Autel des âmes, « 24 h » insécable aux bénédictions, coût des boutons Épique/Légendaire de l'Établi sur sa ligne (`.vlcost`), familier en grand à l'Autel d'éveil (`.vlfam`), Coffre : nom court des Gemmes sous « Gemmes » (`cfTile` `lab`), icône bouclier pour l'Équipement de la Maison, potions sans image propre (`INV_NOIMG` : `dsoin`, `soil`) affichées teintées sans demande au réseau.
- Les effets (talents de classe, attributs, Charge, objets) disent ce que le Donjon applique vraiment : voir `heros.md`, « Effets réels ».

## Inspection du jeu (12.134.0)
- Alchimiste : la recette directe du Grand élixir (plus chère que la fusion de 2 Fioles) est retirée ; le niveau 3 ouvre la fusion Élixir du gardien. Textes des niveaux (`BEN`) : Maison = taille du Coffre, Forge (boutique de 3 objets au niv. 2), Monument (Cœurs de raid aux niv. 2 et 4, comme `CORE_BONUS` ; plus de promesses sans effet).
- Atelier des Gemmes : chaque Gemme dit sa Rune de départ (`ArenaEngine.GEM_RUNE`) et son bonus réel (`Gear.fxText(RUNE_FX)`) ; l'Établi de sertissage explique qu'elle prend la place d'une Rune à gagner et qu'il n'y a qu'une Rune par sorte.
- Noms en double retirés : effets Légendaires Fougue (ex-Élan), Égide (ex-Rempart), Coup de grâce (ex-Exécution) ; branche de talents de combat Forteresse (ex-Rempart).
- **12.190.0 : Enclume** : `Gear.fxUp(it)` = effets qui changent au niveau suivant (avant → après), aussi dans la fiche d'un objet.
- **12.190.0 : appui long** sur un bâtiment de la carte (`.vlhit`, `.vlpin`, 450 ms, annulé si le doigt bouge de 10 px) → `buildSheet(id)` ; le clic du relâchement est avalé.

## 12.256.0 : les bâtiments servent le Puits
- Forge : arme et armure = cartes du Puits (Établi et Enclume le disent, `Gear.fxUp` : la puissance monte tous les 5 niveaux). Atelier des Gemmes : une Gemme sertie = +1 de puissance à la carte d'arme (+2 Rare ou mieux, 3 au plus), toutes sortes confondues. Sanctuaire : Pierres d'âme et bénédictions (Garde et Fortune comptent dans le Puits) ; le Cercle rituel est retiré de `POSTS`. Refuge : chaque éveil renforce la Parade. Monument : raid dans le Puits. Alchimiste : Potion de soin du Donjon bue dans le Puits.

## Avancement de Runelift 2.0 (ancien en-tête de STATUS)
Mis à jour le 2026-12-21. **Runelift 2.0 — Phase 5 en cours** (plan de match validé le 2026-12-10 : Phases 3, 4 et 5 terminées ; Phase 6 en cours : héros redessinés un par un (`hero/<classe>-<m|f>.webp`, 768 × 1152 transparents, pas encore branchés ; 20/20 avec 3 apparences, **branchés en 12.39.0** : bustes `hero/b/`, en pied `hero/`, sélecteur « Teint » `S.settings.skin` ; anciens `cls/` à retirer) familiers redessinés en créatures de Sombreval (`fam/<espèce>-<1|2|3>[c|s].webp`, 768², 12/12 faits : Tisonnier (panda), Follet (renard), Suiron (panthere), Rouillard (rhino), Reliquaire (tortue), Gargouille (lion), Mange-Rouille (sanglier), Mousselin (axolotl), Racinier (ours, en faon de racines), Phalène (pegase), Méduse de braise (fantome), Larve (parasite) ; et 13 œufs, **branchés en 12.38.0** (`COMP.p`, `compPic`, `compEgg` ; ids inchangés) ; anciennes images `comp/` à retirer) et habitants du Village (`npc/`) ; direction Dark Fantasy, bodies, grimoire, intérieurs, équipement, familiers, lore ; emplacements d'images listés dans le doc « Runelift Phase 6 : emplacements des assets visuels », en attente des choix et images du propriétaire). Lisible en 30 secondes ; règles et commandes dans `CLAUDE.md`, détail par domaine dans `.claude/domaines/`.

## Effets et scènes des bâtiments (25 déc. 2026, tableau validé par le propriétaire)
- **Règles** : `RuneliftV2.fx` (chiffres), `BEN` (textes par niveau). Refuge : expédition (`expeState`, `expeGo`, `expeTake`, `S.expe`, niv. 2, butin meilleur niv. 4), soutien (`S.comp.sup`, `famSup`, niv. 3, 50 % de la Parade), 1er coup de la descente bloqué (`hero.first`, niv. 5). Sanctuaire : `blessAll`, `blessHas`, `blessSet` (48 h au niv. 3, deux au niv. 5 : `S.bless.id2`). Maison et Monument : `src/js/village/effets.js` (+5 Or de départ `maisonOr`, trophée `S.trf`, Clé `maisonCle`, objectif et coffre de raid `S.monw`), +10 % de dégâts de raid dans `r11After` (plafond commun de 30 %).
- **Équilibre mesuré** au robot (`RF.botRun`, 80 descentes) : héros fort avec tous ces bonus, Profondeur 6 atteinte 30 % contre 32,5 % avant : pas de changement réel.
- **Scènes** : `src/js/village/decor.js`. `Village.station` passe par `posteDecor` : onglets des postes du même bâtiment (`po-tab`, sans refermer), illustration de la pièce cadrée sur la zone du poste (`zone` du manifeste), objet posé dessus (`POSTE_HERO`). Refuge à part (`enclos.js`), Alambic et Coffre sans scène (`POSTE_NU`). Un nouveau poste avec une zone dans le manifeste a sa scène tout seul.
- Test : `tests/batiments-browser.js` (effets, chaque poste à 320 et 720 px).
