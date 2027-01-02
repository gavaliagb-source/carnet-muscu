# Le Ricochet : essai jouable (nuit du 31 déc. 2026 au 1er janv. 2027)

État : **essai hors de l'appli**, dans `.claude/essais/ricochet/` (page autonome). Rien n'est dans Runelift. Le propriétaire a dit « j'aime bien » à la première version et a demandé de continuer toute la nuit, avec un jugement de Gemini à chaque tour.

## Le jeu
On tire un familier rond comme un élastique. Il rebondit ; chaque ami touché lance son pouvoir et glisse. Le monstre annonce où il va frapper (zone rouge) et dans combien de tirs. S'il frappe dans le vide, il est sonné (+50 %). Toucher l'écran freine la bille.
- 5 régions × 6 niveaux × 3 salles, puis la même carte de nuit (rang + 30). Boss à 2 ou 3 vies aux niveaux 3 et 6.
- 15 familiers, niveaux 1 à 10, un talent à 5 et un à 10. Rebondissant ou perforant.
- Classe = super tir ; arme = effet des chocs ; armure = cœurs ; village (7 bâtiments × 5) = bonus.
- Série cochée = un super tir + chrono de repos ; à zéro, « Va faire ta série! », la partie est gardée.
- Objectifs du jour, défi du jour (même graine pour tous), raid de guilde à paliers.

## Ajouté au petit matin (versions 9 à 33)
- Repos entre deux séries dans la partie, aide, infos au toucher, carnet des 20 monstres, règle du jour dans le défi.
- Chaque région a son terrain : la glace glisse, les murs de la forge chauffent la bille, les cristaux grossissent le point faible, les nuages relancent.
- 7 cadeaux qui changent la façon de jouer (`un: 1` dans `CADEAUX`, `run.don`). 4 cœurs de plus après chaque défaite de suite (16 au plus).
- Zone rouge : chaque familier affiche ce qu'il va coûter (`menace`, `parts`), verte si vide ; elle reste allumée pendant le coup.
- Bouton « Freiner » pendant que la bille roule. Super tir : onde de choc sur tous les monstres.
- Sons : vrais enregistrements CC0 (`son/bruits.mp3`, table `bruits.js`, fabriqués par `vraisons.py`), plus notes calculées (`timbres.js`).
- Jugements de Gemini (nouvelle conversation à chaque fois, film avec le son) : moyenne 4,5 puis 5,4 puis entre 5,5 et 6,2 ; toujours « oui pour un petit groupe de testeurs, pas encore pour tous ». Ses notes bougent d'un demi-point d'une fois à l'autre : la suite se décide avec de vrais joueurs.

## Fichiers
`moteur.js` : règles et physique, sans image, l'état `g` se copie en JSON. `donnees.js` : textes FR/EN. `dessin.js` : toile. `effets.js` : effets peints. `sons.js`, `timbres.js`, `bruits.js` : sons. `jeu.js` : écrans et mise en scène.
Vérifications (`node`) : `simtest.js` (règles), `simule.js` (réussite par niveau), `simprog.js` (aventure complète), `simnuit.js`, `simdons.js` (force des cadeaux).

## Pour le mettre dans Runelift (après un oui clair du propriétaire)
1. Mode test d'abord. Nouveau domaine ou domaine `donjon`, fichier à la racine + `src/domaines.json`, `sw.js`, `scripts/check_syntax.py`, `src/page/corps.html`.
2. Vraies séries cochées → super tirs (réserve max 5) ; vrai chrono de repos de l'appli ; jamais de punition pour une séance manquée.
3. Vrai village, vraie classe, vraie arme et vraie armure ; vraies matières ; dégâts → vrai raid.
4. `S.rico` petit : étoiles, niveaux et éclats des familiers, partie en cours. Migration et fusion entre appareils (audit `synchro`).
5. Textes par `T()`, tests, trois plateformes, images et musiques en cache à la demande (8 Mo).
Musiques et images : faites avec Gemini cette nuit pour ce jeu.
- 1er janvier, version 42 : le plateau ne disparaît plus une image quand le bouton change de taille (`taille` redessine aussitôt), les effets ne peuvent plus figer (temps négatif), frein net, perte par coup plafonnée à 40 %, flèche exacte de l'ami poussé (`pousse` joue le tir sur une copie), super tir en feu, musiques forêt et glace plus nerveuses. Contrôle d'un film : chercher une image isolée différente de ses deux voisines.
- 1er janvier, 15 h 30, version 53. Le propriétaire a joué : « c'est le fun », mais trop facile (dernier boss battu sans améliorations). Courbe refaite et calibrée avec `expert.js` (joueur très fort) et `simprog.js 3 12` (joueur moyen) : régler `DUR` dans `moteur.js`. Boucliers (`bou`), petit qui garde le gros (`garde`), jumeaux qui se relèvent (`jum`), descente sans fin (`etage`), familiers conseillés (`conseil`), nouveaux portraits de héros.
- Leçons du jeu modèle (étudié sur vidéos) : 20 à 250 coups par tir, pouvoirs d'amis = la moitié des dégâts, point faible x3, niveaux durs = casse-têtes, parties à plusieurs côte à côte, rejouer un boss pour l'obtenir, parties de 1 à 7 minutes. Reste à faire : jouer à deux, point faible plus payant, pouvoirs d'amis plus gros, montée des notes.

## v55 à v58 (1er janv. 2027, 16 h 30)
- Menus en bois peint (cadre, tente, icônes), sentier sur la carte, écran de défaite au feu de camp.
- Zones rouges hachurées, sol adouci, murs qui s'allument, anneaux de jetons par rôle, bille visible à travers les effets.
- Règles : chaîne complète (tous les amis en un tir, dernier pouvoir x2), salle éclair (3 tirs ou moins, butin +25 %), poison + baril x2, cadeaux « Par la bande », « Éclat », « Échappée ».
- Musique de combat du Bois refaite, musique de danger sous le tiers des cœurs.
- Gemini v57 : chocs 5,5, lisibilité 5, beauté 7, sons 4,5, musique 6, rejouer 6,5 ; menus 8,5 (v55). Corrigé en v58 : « x3 » collé aux dégâts, compteur qui disparaissait, bandeau sur « Salle 2 », rebonds trop secs.
- Reste : sons des chocs, mise en scène du super tir, variété des règles par salle.

## v59 à v66 (1er janv. 2027, 17 h 35)
- Sons : Gemini a choisi la version C sur trois (punch + note « elec »), `fort` selon le poids du coup, musique qui monte avec les chocs (`fievre`).
- Salles surprises (`g.tour`) : murs élastiques, monstres aimants, pilleur d'or, coffre grognon.
- Super tir : familier seul plein écran, explosion finale (`boum`), ne se perd plus entre deux murs.
- Arènes repeintes (glace, grotte, temple), musiques m-n2, m-o2, m-c2, m-danger.
- Au premier tir, un seul monstre frappe. Attaques : coulée du monstre vers la zone.
- Notes v65 : chocs 6, lisibilité 4,5, beauté 6, super tir 3,5, sons 5, musique 6,5, rejouer 6,5 (elles bougent d'environ un point d'un juge à l'autre). v66 répond à la lisibilité.

## v67 à v74 (1er janvier 2027)
- Difficulté calquée sur le jeu modèle : courbe relevée (`DUR`), boss 2-6 plus dur, mode Extrême après un boss battu (tirs comptés, puis souffle mortel, butin x2, flamme sur la carte). Mesures : `simprog.js` (joueur moyen), `expert.js` avec `EXT=1` (joueur presque parfait : environ 3 victoires sur 4).
- Coups des monstres : projectiles peints (`p-*.webp`) qui voyagent jusqu'à la zone, fissures au sol dessinées sous les personnages (`V.traces`), chiffres décalés.
- Mode nuit : fenêtre qui l'explique avant d'y entrer.
- Un film ralenti 4 fois donne de bien meilleurs conseils de Gemini.
- v75 à v78 : un effet peint par familier avancé (`v-*.webp`), zones rouges réunies (`union`), arrivée du boss en plein écran (`arrivee`), rage à la dernière vie, le boss éclate en morceaux de son image (`Fx.eclate`). Règle : le boss tombé, ses serviteurs s'enfuient et la salle est gagnée (`fini`).
- v79 (après comparaison avec le jeu modèle) : chaque boss a sa règle (`REGLE`, `regle`, `compte`, `clos` dans `moteur.js`, textes `REGLES`) ; armure peinte `k-*.webp` tant que la règle n'est pas remplie (dégâts x0,2, puis x1,3) ; un super tir ouvre tout et lance aussi le pouvoir du tireur x2.
- v80 : bille plus rapide et qui freine plus (VMAX 1900), arrêts sur image plus courts, un choc sur une armure ralentit la bille ; un ami à moins de 92 px d'un monstre fait +50 % (`colle`) ; l'armure brisée le reste jusqu'au prochain coup du boss (`bris`), et après la 3e région le compte se garde d'un tir à l'autre (`cum`) ; un boss à règle n'a plus en plus de petit protecteur.
  Essais moyens simulés : 1-6 3,0 ; 2-6 5,8 ; 3-3 8,8 ; 3-6 7,0 ; 4-3 5,0 ; 4-6 10,0 ; 5-3 7,0 ; 5-6 14,2. Extrême, joueur presque parfait : 38 à 75 %.
- v81-v82 : corde du lance-pierre visible et qui chante, musique 2 fois plus forte et chocs de mur plus doux, nouveau thème de boss (`m-boss2.mp3`, 160 à la minute), armure qui éclate avec flash et fracas, super tir plus court et plus lourd.
- v83 (retour du propriétaire : « juste envoyer les trucs n'importe où et je gagne ») : nouveau test `hasard.js` (joueur qui tire au hasard) ; il battait le 1-3 70 à 95 % du temps. Colère du boss (`colere`, compteur de flamme en haut, -50 % des cœurs à 0), armure fermée x0,1, chocs hors du point faible x0,12 sur le 1-3. **Toujours vérifier hasard.js après un changement de règle : moins de 15 % contre un boss à niveau égal.**
- Aussi : alerte avant le boss, thème qui éclate à l'atterrissage, sons de choc plus graves, première salle moins dure.
- v84 (2e retour : « toujours tirer vers le haut à droite et je gagne » au 1-1) : choc hors du point faible x0,42 (`DUR.cote`), colère aussi pour le gros des niveaux sans boss, familiers ramenés à 1 niveau au-dessus du conseil sur la carte, aide après un échec limitée à +12 cœurs. `DIR=1 node hasard.js` tire toujours en haut à droite : 1-1 de 99 % à 18 %.

### v85 à v87 (1er janv. 2027, soir)
- Défi du jour, nuit adoucis (`DUR.defi`, `DUR.nuit`) : qui vise réussit le défi une fois sur deux et 1-1 de nuit deux fois sur trois ; au hasard, presque jamais. La Descente sans fin finit toujours par une défaite (environ 6 salles).
- Alerte « Dernier tir! » quand la flamme est à 1, avec les cœurs menacés hachurés dans la barre (`rage()`). Petit chiffre gris quand le coup évite le point faible.
- Sons : un cri par familier (`cri-*`), tonnerre, fouet, laser ; la moitié de l'énergie était sous 150 Hz (inaudible sur un téléphone) : graves baissés, présence montée, musique qui s'écarte à chaque choc (`creuse`), super tir (`etouffe`), armure fermée au coup mat (`sourd`).
- Fin de course accélérée à l'écran seulement (`traine`, même trajet), zones rouges pâles pendant le tir, super tir présenté en 0,9 s.
- Gemini contre le jeu modèle : boss 7,5 à 8,5 contre 8, lisibilité 6,5 à 8 contre 7 à 7,5 ; encore derrière : chocs 5,5 à 6,5 contre 9,5, sons 4 à 5,5 contre 9, super tir 4,5 à 7,5 contre 9. Ses notes varient de plus d'un point d'une conversation à l'autre.

### v88 (1er janv. 2027, 22 h 55)
- Mes films envoyés à Gemini avaient le son 0,3 s en retard : corrigé dans `/tmp/filme.sh` (décalage vérifié avec trois éclairs et trois claquements).
- Pour les sons, comparer plusieurs versions côte à côte (A, B, C, D dans une même vidéo, réglages `Son.P`) : ses notes y sont bien plus utiles que celles d'un seul film. Les chocs sont passés de 3,5 à 7,5 (jeu modèle : 9) avec plus de métal, moins de bois, des notes plus fortes et un vrai gros coup (`gros`).
- Super tir : aspiration puis explosion au ralenti (`implose`), cri du familier pendant sa présentation, grand coup de tonnerre qui arrive vraiment au bon moment. Armure brisée au ralenti. Coup final quand le total dépasse 15 chocs. Caméra poussée dans le sens du choc (`V.kx`).
- Nouvelle musique de boss `m-boss3.mp3` (160 BPM, mineur, tambours et cordes graves).

### v89 (1er janv. 2027, 23 h 20)
- Super tir (réglages `SUP`) : au premier super d'un niveau, gros plan sur les yeux du familier ; présentation en 0,7 s ; à la fin, le familier apparaît derrière son total qui grimpe (`apotheose`, un toucher passe). Gemini : 4,5 sans cette fin, 7,5 avec (jeu modèle : 9). Les yeux à chaque fois lassent, donc une seule fois par niveau.
- Chocs (réglages `HIT`) : éclair clair sur le monstre, recul après un court arrêt, éclat plus gros, arrêt plus court quand la série s'allonge. Gemini : 4 à 7 (jeu modèle : 8,5). L'éclair répété fatiguait les yeux : adouci et espacé ensuite, pas encore rejugé.
- Films comparés côte à côte : `/tmp/sup4.js` (super), `/tmp/hit.sh` (choc normal), hasard figé pour que le même tir se rejoue.

### v90 (1er janv. 2027, 23 h 35)
- Musique : `m-boss4.mp3` (même thème que `m-boss3`, gros tambours ajoutés, départ au passage le plus fort) et `m-boss5.mp3` (percussions doublées) pour la dernière vie du boss. Faites avec `/home/claude/gem/tambours.py`. Gemini : 8 contre 7 sans les tambours et 5 pour l'ancienne (jeu modèle : 9).
- Pouvoirs (`POU`) : le buste du familier surgit, et l'effet grossit du premier au troisième ami. Gemini : 5 à 7,5 (jeu modèle : 8,5).
- Tir : la corde claque et vibre (`V.lache`), la bille s'étire, poussière au départ, son `detente`. Le cri du familier part seul au début du super tir. Les chiffres s'effacent sous les bannières.
- Un combat complet jugé avant ces ajouts restait dur : chocs 6, super tir 5,5, sons 4,5, musique 4 ; lisibilité 8,5 contre 6,5.

### v91 (1er janv. 2027, 23 h 55)
- Frappe du boss (`FRA`) : il se charge, saute de tout son corps dans la zone (`ruee`, `m.rx/ry/rz`), arrêt à l'impact. Gemini : environ 5 à 7 (jeu modèle : 8,3).
- Chocs, deuxième tour (`Son.P`) : 7,5 à 8 côte à côte (jeu modèle : 9). Musique de boss un peu moins forte pour leur laisser la place. Monstres moins aplatis.
- Combat complet rejugé : lisibilité 9, boss 8, stratégie 8, beauté 7,5, tir 7,5, pouvoirs 7, rejouer 7, super tir 6, musique 5,5, chocs 5,5, sons 4,5. Les notes de sons d'un combat complet restent basses même quand le côté à côté monte ; il affirme que la note ne monte pas alors qu'elle monte (mesuré).
- Ses conseils appliqués : fanfare « casual » remplacée par des cuivres et un gros coup, écran du total raccourci (0,78 s).

### v92 (2 janv. 2027, 0 h 25)
- Trouvé en comptant les sons : la bille restait coincée entre un mur et un champignon et rebondissait des centaines de fois (bruit de mitraillette). Après quatre coups collés, elle passe au travers une demi-seconde (`b.coin`, `b.passe`).
- Sons : les petits s'effacent quand il y en a déjà trop (`VOIX`), jusqu'à 48 en même temps avant.
- Le propriétaire trouve que les boss « ressemblent beaucoup trop à juste des images AI ». Quatre styles montrés (`styles-boss.png`), en attente de son choix : ne pas remplacer les boss avant. `aplat.py` transforme une image en grands aplats avec un contour épais ; les images d'origine demandées avec trois familiers comme modèle.
- 2 janv., 0 h 14 : il a refusé les quatre styles (« Aucun »). Six autres montrés (`styles-boss-suite.png`, numéros 5 à 10), en attente.

## v93 (2 janv. 2027) : monstres à l'encre
- Le propriétaire a refusé les styles 1 à 4, choisi le style 8 (encre noire, corps crème, un accent mat) pour les boss ET les ennemis : 22 monstres, repos + attaque, dans `img/k/` (`COUL()` dans `donnees.js`). Découpe : `outils-ricochet/decoupe8.py`.
- Version teintée par monstre essayée et rejetée (le modèle crème se lit mieux sur les cinq sols). Liseré crème autour des deux monstres noirs, sols un peu moins contrastés (`fond()`).
- Musique `presse` quand le boss perd une vie sans être à la dernière, `rage` à la dernière.
