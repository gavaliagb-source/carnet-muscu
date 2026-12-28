# Analyse du jeu modèle de la Garde du Refuge (défense par fusion), 28 déc. 2026

Demandée par le propriétaire (« analyse-le au plus complet »). Sert de référence pour la Garde du Refuge (`garde-engine.js`). Ne jamais nommer ce jeu dans l'interface ; rien n'est copié (noms, images, personnages) : seules les idées de règles servent.

## 1. La boucle d'une partie
- Grille 3 × 5, 100 de mana au départ. Invoquer coûte du mana et pose une unité AU HASARD (type et case). Le coût monte à chaque invocation.
- Fusionner deux unités pareilles de même rang donne UNE unité d'un rang au-dessus, de type au hasard parmi le paquet de 5. Rang maximum 7.
- Fusionner fait souvent PERDRE de la puissance totale (deux rang 2 valent plus qu'un rang 3) : on fusionne pour libérer une case ou viser un effet, pas par réflexe.
- Le mana vient des monstres tués. Il sert aussi à renforcer une espèce pour toute la partie (jusqu'à 4 fois, de plus en plus cher).
- Règle d'or des guides : plusieurs petites unités battent souvent une grosse ; poser avant de renforcer ; garder du mana pour après un boss.

## 2. Les monstres et les boss
- Trois sortes : normal, rapide, mini-boss (gros, lent, coûte 2 vies).
- Duel : chaque monstre tué part chez l'adversaire. Manche d'environ 2 minutes, puis les monstres restants disparaissent et un boss arrive, sa vie dépend de ce qui a été tué.
- Coop : une seule vie, boss toutes les 10 vagues dans un ordre fixe (10, 20, 30, 40, 50, 60), puis toutes les 2 vagues.
- Chaque boss ATTAQUE LE PLATEAU, pas les vies :
  - en fait venir d'autres monstres derrière lui (le plus facile) ;
  - change 2 unités en pierre (parade : plateau plein, petites unités comme boucliers) ;
  - change toutes les unités en unités au hasard (casse les placements) ;
  - détruit une unité marquée, se soigne et retire ses malus (parade : fusionner l'unité marquée) ;
  - baisse d'un rang la moitié des unités, insensible au ralenti et à l'étourdissement ;
  - déplace les unités d'une case et retire un niveau de renfort ;
  - d'autres : force une fusion, baisse un rang à chaque coup, pose des sceaux (l'unité scellée soigne le monstre), se divise en deux en mourant, infecte de proche en proche, ouvre un portail qui appelle d'autres boss.
- Leçon : un bon boss se CONTRE par un geste du joueur (fusionner, déplacer, garder du mana), pas seulement par plus de dégâts.

## 3. Les unités : d'où vient la profondeur
Quatre raretés, cinq rôles (dégâts, soutien, malus, spécial, invocation). Les communes font une chose simple ; les légendaires ont une RÈGLE qui change la façon de jouer.

**Simples (communes, rares)** : tir rapide ; dégâts de zone ; éclair qui saute sur 2 cibles ; ralenti ; poison qui se cumule ; gros coup sur cible au hasard ; premier coup plus fort ; chance d'étourdir ; bonus contre les boss (vise le plus de vie) ; dégâts qui montent tant qu'on ne la touche pas ; dégâts selon le mana gardé en réserve ; cible qui subit plus de dégâts de tous ; flaques de poison sur le chemin.

**Bâtiments de soutien (n'attaquent pas)** : vitesse d'attaque des 4 voisins ; chance de critique des voisins ; chance de mort instantanée des voisins ; mana toutes les quelques secondes ; mana quand elle est fusionnée ou détruite. Conseil des guides : jamais dans un coin (2 voisins seulement), un seul bâtiment de soutien par paquet.

**Règles de POSITION** :
- plus forte par voisine pareille (jusqu'à 6) ;
- une cible de plus par voisine pareille ; entourée des 4 côtés, elle change de forme (zone, plus de dégâts, critique aux voisines) : on construit une croix, puis on sacrifie les coins pour du mana et un bonus ;
- l'inverse : ne doit toucher PERSONNE pareille, attaque très vite ;
- bonus quand des lignes et des colonnes de la même unité se croisent ;
- ligne de 3 pareilles = charge qui renforce toutes les unités de cette espèce.

**Règles de NOMBRE** : effet spécial quand il y en a exactement 1, 4 ou 9 sur le plateau ; soutien qui grossit à 3, 5 ou 7 exemplaires.

**Règles de FUSION** :
- se fusionne avec n'importe quelle unité de même rang (joker) ;
- fait monter d'un rang l'unité avec laquelle on la fusionne EN GARDANT son type (la plus recherchée) ;
- copie l'unité avec laquelle on la fusionne (copie plus faible) ;
- en fusionnant, pose une unité de plus sans payer ;
- mange les unités dont on ne veut pas pour faire grossir la principale ;
- change de place avec une unité de même rang (seule façon de CHOISIR une position) ;
- en fusionnant, envoie un gros monstre chez l'adversaire, ou baisse le rang d'une de ses unités (en coop : aide l'équipier) ;
- change de forme selon le nombre de fusions faites dans la partie.

**Règles de CROISSANCE** : pouvoir différent selon son rang (1 à 2 vitesse, 3 à 6 plusieurs cibles, 7 mort instantanée) ; dégâts selon le total des rangs du plateau ; dégâts qui montent tant qu'elle garde la même cible ; mange des unités pour grossir sans limite ; dégâts selon le mana dépensé.

**Composition conseillée** : 1 ou 2 unités de dégâts, le reste pour les servir (un soutien, une source de mana au plus, un ou deux outils de fusion). Ne jamais mettre deux unités qui demandent chacune beaucoup d'exemplaires.

## 4. Le héros
- Un seul par partie. Un pouvoir ACTIF qui se charge avec le « moral » ; chaque unité du paquet produit du moral par seconde. Des passifs s'ouvrent aux niveaux 5, 10, 15.
- Exemples de pouvoirs actifs : mannequin qui bloque le chemin quelques secondes (puis explose) ; pluie de flèches sur une zone ; gel de tous les monstres + dégâts de zone ; foudre qui détruit un monstre ; vol de mana ; mécanismes posés sur des cases qui renforcent l'unité dessus ; pièce lancée qui renforce l'espèce « choisie » ; chemin maudit (chance de mort instantanée) ; charges d'éléments gagnées à chaque fusion.
- Conseil des guides : garder le pouvoir prêt pour le mini-boss et le boss. Le bon héros dépend du paquet, pas d'un classement.

## 5. Les talents
- Aux niveaux 9, 11, 13 de l'unité : DEUX talents au choix à chaque palier, changeables à tout moment ; au niveau 15, un talent final unique.
- Un talent ne donne pas « +10 % » : il change la règle de l'unité (nouvelle forme, nouvel effet à la fusion, nouveau geste).

## 6. Le reste (progression, hors partie)
- Niveau des cartes : doubles + or. Chaque niveau monte aussi le « critique » de TOUT le compte, donc même les cartes qu'on ne joue pas servent.
- Cinq factions ; chaque semaine deux factions reçoivent un bonus (ex. : toutes les quelques secondes une unité de la faction monte d'un rang) et un classement.
- Équipement du héros (arme, armure, amulette) ; l'amulette pose une case spéciale au centre du plateau.
- Modes : duel classé ; duel « fantôme » (les dégâts faits aux fantômes des monstres deviennent la vie du boss adverse) ; coop ; paquets miroir (mêmes cartes pour les deux) ; paquet tiré parmi 3 choix ; guerres de clans avec règles du jour ; événements.

## 7. Ce que la Garde du Refuge a, et ce qui lui manque (au 28 déc. 2026)
A : grille, invocation au hasard, fusion au hasard, renfort par espèce, 3 sortes de monstres + boss qui touchent le plateau (dodo, meute, chaos), 8 familiers, 16 Runes (2 au choix, palier 1), groupe de 5 parmi 8.
Manque, du plus important au moins important :
1. Des familiers à RÈGLE (position, nombre, fusion, croissance) : aujourd'hui seule Phalène regarde ses voisins.
2. Des outils de fusion dans le groupe (joker, monte-rang, copie, échange de place) : sans eux, la position reste du hasard pur.
3. Un héros avec pouvoir actif chargé par les familiers.
4. Des boss qui se contrent par un geste (marque à fusionner, rang baissé, pierre).
5. Fusion qui fait réfléchir (ne pas toujours gagner à fusionner).
6. Runes qui changent la règle au lieu d'ajouter un chiffre ; paliers 2 et 3 ; talent final.
7. Rivalité : fantôme d'un ami (chaque monstre tué part chez l'autre).
8. Progression hors partie (collection, niveaux, bonus de la semaine).

Fait le 28 déc. (12.362) : points 1, 2 (greffe, échange de place, remboursement) et 4. Le point 5 existait déjà (un rang 2 vaut moins que deux rang 1). Restent 3, 6, 7, 8, et d'autres familiers à règle (copie, joker, nombre exact, croissance par fusions).

## 8. Compléments lus sur le wiki du jeu (28 déc., lien donné par le propriétaire)
Le wiki ne s'ouvre pas directement d'ici (erreur du site) : son contenu a été lu par la recherche.
- Le RANG d'une unité de dégâts ne change que sa VITESSE d'attaque : vitesse × rang (un rang 3 frappe trois fois plus vite qu'un rang 1). Les dégâts par coup viennent du niveau de la carte et des renforts de la partie.
- Chaque carte a sa valeur de moral (de 0,5 à 12 selon la carte et son niveau) : les cartes de soutien en donnent plus que les cartes de dégâts.
- Échange de place : seulement avec une unité du MÊME rang. Joker de fusion : avec n'importe quelle unité du même rang.
- Solitaire : sans pareille à côté, grosse vitesse ; et s'il y en a plusieurs non collées, chacune ajoute des dégâts aux autres.
- Pair / impair : nombre impair = plus lent, cible au hasard, dégâts de zone ; nombre pair = moins de dégâts, vise le premier.
- Achève un monstre sous 17,5 à 28 % de vie (moitié moins efficace sur les boss).
- Enragé quand 7 monstres ou plus sont sur le chemin.
- Pose des pièges explosifs sur le chemin ; parfois une bombe qui retire un pourcentage de la vie actuelle.
- Chance de renvoyer un monstre au début du chemin (chance qui baisse à chaque fois).
- Catapulte : étourdit toute une zone. Séisme périodique qui ralentit et blesse une zone.
- Idées de prochains familiers pour la Garde : achever sous 20 %, enragé à 7 monstres, pair / impair, pièges sur le chemin, renvoi au départ, copie, croissance par nombre de fusions.
