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

## 9. Unité par unité (28 déc., 2e recherche demandée par le propriétaire : « regarde tout »)
Sources : fiches par unité d'un guide francophone, wiki du jeu (lu par la recherche), notes de mise à jour du studio. Chiffres exacts à ne pas recopier : ce sont les IDÉES qui servent.

### Règles de base confirmées
- Deux unités pareilles de même rang fusionnées = UNE unité AU HASARD du paquet, un rang plus haut. C'est vrai même pour deux « monte-rang » fusionnées entre elles.
- Le rang ne change que la vitesse d'attaque (× rang) pour une unité de dégâts ; pour un soutien, il grossit l'effet du soutien.
- Paquet = 5 unités + 1 héros. Quatre raretés : commune, rare, épique, légendaire. Les communes ont une action simple, les légendaires une règle qui organise tout le paquet.
- Chaque unité a aussi un effet propre quand on la RENFORCE au mana pendant la partie (pas seulement +dégâts).

### Outils de fusion
- Joker (épique) : fusionne avec n'importe qui du même rang, comme s'il en était une copie ; le résultat reste au hasard.
- Monte-rang (légendaire) : fusionnée avec une autre unité du même rang, celle-ci gagne un rang et garde son type. Conseil : préparer, puis monter après le boss.
- Copieur (légendaire) : fusionné avec une unité du même rang, en fait une COPIE, mais la copie frappe moins fort tant qu'elle n'est pas refusionnée ou « nettoyée ». Ne pas copier son tireur principal sans moyen de nettoyer.
- Copieur du pauvre (épique) : environ 60 % de réussir la copie ; raté = perd un rang, étourdi, donne du mana.
- Échangeur (épique) : change de place avec une unité du MÊME rang, la nettoie de ses malus, puis dort un instant (ne bouge, ne fusionne, n'attaque plus).
- Invocateur (légendaire) : en fusionnant, pose en plus une unité de rang 1 au hasard sur une case libre (parfois plus haut).
- Dévoreur (légendaire) : absorbe une unité ; chaque fusion ou absorption donne du mana et une charge ; toutes les 4 charges, une unité au hasard gagne un rang.
- Chaman : en fusionnant, baisse d'un rang une unité adverse (duel) ou monte d'un rang une unité alliée (coop, solo).

### Règles de position
- Chaîne : plus forte pour chaque pareille collée ; conseil : remplir le milieu du plateau.
- Croix : une cible de plus par pareille collée ; entourée des 4 côtés, change de forme ; on sacrifie les coins pour du mana.
- Solitaire : très rapide sans pareille collée ; dégâts en plus pour chaque pareille sur le plateau (8 au mieux) : on les pose en diagonale.
- Lignes : ligne horizontale = dégâts, ligne verticale = vitesse, croisement = bonus en plus.
- Ligne de 3 : la 3e d'une ligne les active toutes et donne un bonus qui reste pour la partie.
- Pierre : une partie des exemplaires apparaît en « pierre » qui n'attaque pas et renforce ses voisines pareilles (zone) : la pierre au centre.
- Bord : celles posées au bord du plateau gagnent une ressource grâce aux monstres qui passent.

### Règles de nombre et de croissance
- Activées quand il y en a exactement 1, 4, 7 ou 10 : vitesse et dégâts de zone.
- Dégâts selon le total des rangs de l'espèce : paliers à 20 et à 40 (forme supérieure). Conseil : beaucoup d'exemplaires au rang 3 ou 4, ne pas monter trop tôt.
- Ne fait RIEN tant qu'on ne l'a pas fusionnée une fois ; compteur de fusions partagé : paliers 1 (attaque), 5 (zone), 10 (vitesse), 15 (dégâts), 20 (critique).
- Dégâts qui montent à chaque coup sur la même cible (× 3 après 30 coups, × 5 après 90).
- Enragée : avec 5 monstres ou plus sur le chemin, chance de s'enrager (vitesse, dégâts, zone) ; toujours enragée contre un boss ; épuisée 3 s après.
- En fusionnant, fait tomber une météorite (dégâts doublés sur les boss).
- Deux modes au choix du joueur : attaquer, ou « chanter » en dépensant du mana pour accumuler une ressource qui décuple ses dégâts ensuite.
- Renfort au mana à 11 niveaux qui ne dure qu'un temps.

### Soutiens
- Vitesse d'attaque des voisins ; deux statues ou plus = bonus plus fort et critique ; si plusieurs touchent la même unité, seule la plus haute compte.
- Sorcière : en fusionnant, maudit une unité adverse (duel) ou charme une alliée (coop).
- Épées : bleue = renforce des alliés au hasard en fusionnant ; rouge = affaiblit des adverses ; 8 fusions = épée antique.

### Héros (un par partie)
- Pouvoir actif chargé avec le temps ; le niveau des unités du paquet raccourcit la recharge. Passifs aux niveaux 5, 10, 15, 20.
- Vus : mannequin qui bloque le chemin puis explose ; pluie de flèches (critique possible) + 2 cases qui accélèrent l'unité posée dessus ; gel de tous les monstres + dégâts ; foudre qui tue un monstre + chance de monter d'un rang une unité invoquée ou fusionnée ; vol de mana ; mécanismes posés sur des cases ; flacons ; chemin maudit + liche ; pièce de la chance sur une espèce choisie ; bulles qui protègent des malus ; charges d'éléments à chaque fusion.
- Équipement du héros : arme, armure, amulette (2 à 4 emplacements selon son niveau).

### Écrans du jeu
- Onglets : combat, cartes (collection + 5 paquets enregistrés, numérotés), héros (et équipement), boutique, clan.
- Fiche d'une unité : rareté, faction, rôle, cible, dégâts, intervalle, effet du renfort au mana, talents par palier (2 au choix), niveau et doubles nécessaires.
- Un mode où l'on compose son paquet juste avant le combat : 3 unités proposées par emplacement, 30 secondes, puis choix du héros.

## 10. Écarts de la Garde du Refuge au 28 déc. (12.364), à corriger avec le propriétaire
1. Rang : chez nous dégâts ET vitesse montent ; modèle = vitesse seulement.
2. Échange (Rouillard) : libre chez nous ; modèle = même rang, puis une courte sieste.
3. Copie (Lutin) : parfaite chez nous ; modèle = copie affaiblie.
4. Dévoreur (Mange-Rouille) : grossit lui-même chez nous ; modèle = charges qui montent d'un rang une unité au hasard.
5. Nombre exact : 1, 3, 5 chez nous (Suiron) ; modèle = 1, 4, 7, 10 avec activation.
6. Aucune rareté, aucun héros, aucun effet propre du renfort au mana.
7. Écrans : une simple liste ; modèle = collection par rareté, paquets enregistrés, fiche d'unité, choix du héros, écran de fin avec récompenses.

## 11. Le duel (28 déc., nuit) : comparé au jeu modèle
Relu avant de l'écrire (page Wikipédia du jeu, guides Level Winner, Pocket Gamer, BlueStacks) :
- Là-bas : deux grilles 3 × 5, 100 de mana au départ, chaque monstre tué reparaît tout de suite chez l'adversaire, à la fin de chaque manche les monstres restants disparaissent et un boss arrive (environ 2 minutes après le début), mini-boss et boss coûtent 2 vies, héros chargé par le moral. Écran : plateau adverse en haut, le sien en bas, vies de chacun près de son plateau, mana + bouton d'invocation + 5 cartes à renforcer en bas. Un écran de statistiques après le combat et un bouton « rejouer » sont annoncés par l'éditeur.
- Chez nous (28 déc.) : pareil pour la grille, l'envoi des monstres battus (1 par monstre, 2 par costaud, teintés de rouge), les 3 vies, le plateau du rival en haut, les vies de chacun, la feuille de chiffres à la fin et « Revanche ».
- Différent le matin du 28 déc., refait l'après-midi (voir § 13) : nos vagues étaient numérotées et communes aux deux camps (boss aux vagues 5, 10, 15, 20) au lieu d'une minuterie. Reste différent : le rival est un robot à 11 niveaux (un vrai joueur viendra plus tard : il faudra un serveur ou Firebase, donc une décision du propriétaire sur les coûts du plan Spark).
- Pas encore : classement et trophées, coffres de fin de combat, familiers qui agissent sur le plateau adverse (là-bas : baisser le rang d'une unité adverse, lui envoyer un gros monstre), mode à deux en équipe, groupes miroir.

## 12. Où on en est après la nuit du 28 déc. (liste du point 10 relue)
- Réglé : rang = vitesse seulement ; échange au même rang puis sieste ; copie affaiblie ; nombre exact 1, 4, 7, 10 ; raretés ; héros et son pouvoir ; collection par rareté, groupes enregistrés, fiche d'unité avec arbre ; duel ; **effet propre du renfort** (là-bas le mana améliore la statistique propre de l'unité : chez nous, depuis cette nuit, l'aura, les Éclats, l'arrêt, le fil, la tache, l'étourdissement, le ralentissement et le seuil montent avec le niveau) ; premiers pas guidés (là-bas : un tutoriel avec une main qui montre où toucher ; chez nous : un conseil à la fois, effacé dès que le geste est fait).
- Gardé différent, voulu : Mange-Rouille grossit lui-même en mangeant (là-bas : des charges qui montent une autre unité) ; chaque boss se pare par un geste. (Les vagues numérotées du duel ont été remplacées par la boucle du modèle : § 13.)
- Pas fait : paliers de Runes 20 et 30 (affichés « À venir ») ; récompenses de fin de partie (coffres, trophées, classement) ; vrai joueur en face ; mode à deux en équipe ; familiers qui gênent le plateau adverse ; objets d'équipement des unités ; événements.

## 13. Recherches apportées par le propriétaire le 28 déc. après-midi, et ce qu'on en a fait
Trois sources, à ne jamais mélanger sans dire de quand elles datent :
- **Extraction du wiki** (86 pages par l'API, 73 unités, 13 boss, 3 héros) : 65 pages sur 86 n'ont pas bougé depuis 2022. Bonne pour les mécaniques, presque vide pour les chiffres. Elle décrit le duel « classique » : premier boss à 120 s, puis 20 s de moins jusqu'à 60 s ; à zéro les monstres restants disparaissent et leur vie s'ajoute à celle de TON boss (n × 50 000 + leur vie) ; égalité = le moins de vie de monstres sur son chemin. Quatre unités y ont perdu leur nom (colonnes décalées) : Thrower, Zealot, Wind Archer, Shaman.
- **Notes officielles de l'éditeur, 2025-2026** (lues sur son site) : depuis le printemps 2025 le duel par défaut au-dessus de 4 000 trophées est le mode « Phantom » : avant les boss de chaque vague, un fantôme apparaît de chaque côté, et les dégâts qu'on lui fait deviennent de la vie pour les boss de l'ADVERSAIRE (part qui monte à chaque vague, chiffres non publiés) ; les boss y sont affaiblis et leurs pouvoirs plus espacés ; le premier qui bat ses boss gagne un bonus de mana (2 % depuis le printemps 2026) ; l'éditeur vise environ 10 vagues par combat. Le classique reste dans les arènes des débutants.
- **Analyse de trois vidéos** (faite par une autre IA à la demande du propriétaire) : invocation à 10 puis +10 ; renforts à 100, 200, 400, 700 ; mana de départ 100 ; minuteries 60, 55, 55, 55, 45, 45, 35, 35, puis 25 s ; flot continu ; 1 boss, puis 2, puis 3 par fin de vague dès la 5 ; barre du milieu (vague, minuterie, prochain boss, puis boss des deux camps face à face) ; chemin du joueur en U renversé (portail en bas à gauche, passage au-dessus de la grille, porte en bas à droite), celui de l'adversaire en miroir ; étoile dorée au rang 7 ; nombres de dégâts avec critiques ; tableau des dégâts par carte à la fin. Ce sont des chiffres lus à l'écran par une IA : bons points de départ, pas des vérités.

Ce qui était déjà pareil chez nous, au chiffre près : invocation 10 puis +10, renforts 100 / 200 / 400 / 700, départ à 100, grille 3 × 5, 3 vies (1 par monstre, 2 par Élite ou boss), rang 7 au plus, cadence = base ÷ rang, monstres battus envoyés au rival, copie / échange / montée directe, bas d'écran (Éclats, Invoquer, 5 cartes, héros à jauge ronde), moteur séparé de l'écran avec hasard rejouable.

Décidé par le propriétaire (carte du 28 déc.) : refaire toute la boucle du duel, garder les minuteries des vidéos (duel de 8 à 10 minutes), et « comme dans Rush » pour le reste. Fait le jour même (version publiée le 28 déc. en fin d'après-midi) : minuterie par vague, Reflet (notre nom pour le fantôme : la silhouette bleu pâle du boss qui vient), boss à chaque vague (1, 2, 3), bonus de 2 % au premier, barre du milieu, chemin retourné, quatre boss de plus (rang −1 à la moitié des familiers, rangée poussée, mal qui passe aux voisins, dédoublement), coup critique de base, étoile au rang 7, dégâts par familier à la fin, robot plus malin. Détail : fiche `domaines/compagnon.md` (12e passe).

Ce qui reste à nous, voulu : tous les chiffres de vie et de butin (introuvables là-bas : les nôtres sont réglés par simulation, audit `compagnon`) ; 18 monstres par vague, plus costauds et plus vifs, dont la vie monte avec le temps ; des monstres plus costauds face aux meilleurs rivaux ; chaque boss se pare par un geste (toucher, fusionner, vider une case) ; les boss retenus trop longtemps s'emballent.

Pas fait (idées du même lot, dans l'ordre conseillé au propriétaire) : familiers qui agissent sur le plateau d'en face (baisser un rang, envoyer un gros monstre, ralentir) et bouclier contre un pouvoir de boss, avec les 20 prochains familiers ; boss géant à score avec trois cartes risque / récompense entre ses phases (va bien avec le boss du mois, ne demande pas de second joueur) ; mode à deux ; modificateurs de vague et monstres cuirassés ; cases spéciales ; tournoi où tout le monde joue des groupes déjà faits.
À ne pas suivre tel quel : l'architecture proposée par cette recherche (serveur de jeu qui fait autorité, base de données) sort du plan Spark. Piste notée pour « plus tard, d'autres joueurs » : affronter le groupe d'un vrai joueur qui a accepté d'être montré (nom, familiers, Runes), joué par le robot : une lecture par duel, pas de serveur. Le temps réel à deux demanderait un serveur payant.

## 14. Relevés lus à l'écran sur trois vidéos (28 déc. 2026, soir), et ce qu'on en a fait
Méthode : navigateur du PC du propriétaire, vidéo en pause, image 1080p recopiée dans un canevas par-dessus la page (recadrage sur la colonne du portail, la minuterie, le mana). Un match par rang : à refaire sur d'autres matchs avant de s'y fier au chiffre près.
Mis dans le duel (12e passe + cette passe, `DU` de `garde-engine.js`) : vie par paliers de 10 s avec saut à chaque vague (`hpPal`), un Élite vers la 17e et la 37e seconde (`DU.el`, il vaut 5 monstres du moment : chez eux 4,3), part du Reflet 100 % dès la vague 1 (`sh0: 1, sh1: 0`), Élites et boss payés montant fixe × vague (`DU.rgb`).
PAS copié, exprès : leurs chiffres bruts (115 à 7,9 M en 10 vagues : ils suivent la force des comptes, chez nous tout le monde part égal), la base du boss à 80 monstres (9 K ; trop pour un joueur de départ chez nous), un monstre par seconde (nous : 18 par vague).
Pas relevé : mana par monstre normal, vie de chaque boss séparément, nombre exact de monstres par vague.

# Relevé vidéo youtube e6IHSje2VGk (GodLikeMike, Momie niv. 9), match 1 = t 81 à 820 s. Lu sur images 1080p.
Outil : overlay canvas (__grid(t0,dt) tuiles : vague, minuterie, mana, coût invocation, colonne du portail).
## Vie des monstres normaux à la sortie du portail (vague, minuterie -> vie)
V1 (début t≈92) : 0:59 115 | 0:47 230 | 0:35 345 | 0:26 460 | 0:14 575  (pas de +115 environ toutes les 11 s)
V2 (début t≈164) : 0:57 3K | 0:47 5K | 0:41 7K | 0:35 9K | 0:23 11K | 0:17 13K | 0:11 15K
V3 (début t≈236) : 0:54 25K | 0:36 48K | 0:24 60K | 0:13 72K
V4 (début t≈315) : 0:55 121K-131K | 0:50 134K
Mini-boss V1 (violet) vers 0:23 : 8K à 19K (à relire)
## Mana / invocation
Coût d'invocation : +10 à chaque fois (50, 60, 90, 110 ... 620 à t=326). Mana x1.3 affiché. « +300 » de mana vu à t=212 et t=236 (boss ?).
Mana vu : 0 (t92) 83 (t98) 181 (t116) 234 (t128) ; V2 jusqu'à 1126 ; V3 jusqu'à 2462 ; V4 3509.
## Fantôme (total affiché en haut) : fin V1 1.8M ; fin V2 23.7M ; fin V3 62.5M puis 173.5M puis 19.4M (à relire en plein cadre)
V4 suite : 0:43 152K-163K | 0:37 173K | 0:31 195K | 0:20 216K-226K | 0:07 258K | 0:02 269K
V5 (début t≈396) : 0:5x 320K-359K | 0:43 408K | 0:31 508K | 0:25 558K | 0:19 608K | 0:13 658K | 0:07 707K | 0:01 757K (+50K par 6 s)
V6 (début t≈470, 45 s) : 0:44 1M | 0:38 1.1M | 0:32 1.2M | 0:20 1.3M | 0:14 1.4M | 0:02 1.5M
V7 (début t≈542, 35 s) : 0:31 2.1M | 0:19 2.3M | 0:13 2.4M
Bulles de mana : +300 (V2, V3), +600 (V4), +900 (V6), +1050 (V7). Mana en banque : V4 3-9K, V5 7-12K, V6 10-15K.
Coût d'invocation : 630 (t332) 730 (t374) 900 (t452) 1000 (t506) 1140 (t560) : toujours +10.
Chiffres du haut à la fin des vagues (Fantôme, à relire) : V4 60.6M / 541.3M / 189.2M ; V5 325.1M / 2.8B / 773.2M ; V6 186.5M / 4.6B / 1.5B
V7 fin : 0:07 2.5M. V8 (début t≈602, 35 s) : 0:31 3.4M | 0:25 3.5M | 0:13 3.8M. V9 (début t≈660, 26 s) : 0:20 5.5M | 0:14 5.7M | 0:08 5.8M. V10 (début t≈732, 25 s) : 0:24 7.9M | 0:18 8.1M | 0:06 7.9M. Fin du match t≈787 (pendant les boss de la V10).
Bulles de mana : +150 (boss V1), +300 V2, +600 V4, +900 V6, +1050 V7, +1350 V9 => 150 x vague pour mini-boss/boss ; +2025 vu à la V9 (= 1350 x 1,5).
## Fantôme et boss (plein cadre, t=153/158/162 et 448/453/458/465)
- Les deux Fantômes partent à « 9K » à la V1 (base), durent environ 6 s.
- Barre « Your Bosses X | Opponent's Bosses Y » : X = dégâts du rival sur son Fantôme (288K lu sur son Fantôme, 285K dans la barre), Y = mes dégâts (1.8M). Part = environ 100 % dès la V1. V5 : 34.8M -> 34.3M ; 646.7M -> 637.3M, puis 2.8B à la fin.
- La barre descend quand on tape les boss ; couronne au premier à 0. Bonus de mana affiché à côté de la potion : +8 % à la V5, +10 % après (donc +2 % par manche gagnée, cumulé).
- Dégâts flottants du joueur à la V1 : 62 926 pour des monstres à 115 de vie : le flot ne résiste pas, tout se joue sur le Fantôme et les boss.
- Écart fin de vague -> vague suivante : 12 s à la V1 (t152 -> 164), environ 23 s à la V5 (t447 -> 470).
- Vie au début de chaque vague : 115, 3K, 25K, 121K, 320K, 1M, 2M, 3.4M, 5M, 7.9M (x26, x8, x5, x2.6, x3, x2, x1.7, x1.5, x1.6).

# Vidéo youtube 6egfB_wZVdI (compte tout neuf, unités niv. 1 à 3, vidéo portrait 576x1280, il y a 2 semaines). Mode classique (minuterie de la V1 = 2:00, pas de Fantôme).
Matchs : t≈240-310, t≈360-420, t≈490-..., t≈790-... ; tous finis pendant la vague 1 (environ 60 à 75 s).
Vie des monstres V1 : 2:00 115 | 1:46 230 | 1:34 345 | 1:22 460 | 1:19 575 | 1:07 690 | 0:58 805  => +115 toutes les 12 s environ : LES MÊMES CHIFFRES que le joueur de haut niveau (115, 230, 345, 460, 575). La vie des monstres ne dépend donc pas du rang.
Mini-boss (violet, épée) : « 1K » vers 17 s et 38 s de vague.
Dégâts par coup du débutant : 12, 18, 22, 31, 36, 38, 47, 52, 58 (blanc) ; 95, 97, 116, 118 (jaune/orange = critique ou unité plus forte).
Mana : départ 100, invocation 10 puis +10 (40, 50, 60, 80, 90, 100 lus). Renforts 100 (400 pour une carte L3, 200 pour L2).
Outil : __g2(t0,dt) (12 tuiles : colonne du portail 0,635,92,384 ; vague ; minuterie ; mana ; coût).

# Vidéo youtube z_JLmkyspMU (Arène 7, il y a 9 mois, 1178x2560). Mode classique : V1 = 2:00, V2 ≈ 1:40. Match 1 = t 110 à 340.
V1 : 1:53 115 | 1:43 230 | 1:33 345 | 1:23 460 | 1:13 575 | 1:03 690 | 0:53 805 | 0:43 920 | 0:33 1K | 0:13 ~1.1K  => +115 toutes les 10 s, pile.
Mini-boss V1 : 1K (1:43), 2K (1:23), 3K (1:03), 4K (0:43), 5K (0:23), 6K (0:03) => un toutes les 20 s, +1K chaque fois.
Boss fin V1 : 9K (même chiffre que la base du Fantôme chez le joueur de haut niveau).
V2 : 1:31 3K-4K | 1:21 5K-6K | 1:11 7K-8K | 1:01 9K | 0:51 11K-13K | 0:41 13K-14K | 0:31 16K | 0:21 17K | 0:11 19K-21K => +2K toutes les 10 s ; mini-boss 39K (0:51), 98K (0:11).
Dégâts par coup du joueur : 2510, 3006, 3949 (jaune), 283. File de 10 à 12 monstres visibles sur la colonne du portail (environ 1 monstre par seconde).
CONCLUSION des 3 vidéos : la vie des monstres est la même à tous les rangs (115 par palier en V1, 3K + 2K par palier en V2) ; seule la force du joueur change (12-58 par coup débutant, 2,5-4K Arène 7, 63K haut niveau).
Outil : __g3(t0,dt).

## 15. Comment jouent les bons joueurs (29 déc. 2026, soir) : à lire avant de toucher au robot rival

Sources : six vidéos de parties de haut niveau résumées par Gemini, dont trois revues image par image (mana et plateau relevés), une septième d'un autre joueur vue seulement en images (Relacks, b_7fVSOV8rQ), et des guides écrits (alucare, levelsxp, kashkick, vocal.media). **Limite : six des sept vidéos viennent d'un seul joueur, GodLikeMike.** Deux autres analyses de Gemini n'ont jamais abouti (le Cultiste lZ2f3TQYAQE et b_7fVSOV8rQ).

**Ouverture** : 6 à 10 unités posées avant la première fusion (9 en tournoi, chaque fois). Premier renfort au mana entre la vague 1 et la vague 4 ; l'autre joueur renforce dès les premières secondes.
**Plateau en milieu de partie** : 13 à 15 cases sur 15 chez l'un, qui se plaint quand il n'a plus de place ; 9 à 12 chez l'autre (Danseuse, qui veut de l'air). Le plein est voulu juste avant un boss qui vise au hasard : le malus a moins de chances de tomber sur l'unité clé.
**Fusions refusées** : l'attaquant principal en place ; deux rangs 4 en un rang 5 trop tôt (deux rangs 4 frappent plus, et un haut rang perdu fait perdre la partie). **Fusions voulues** : soutiens et petits rangs, pour la place ou pour un bonus par fusion ; l'unité visée par un boss, tout de suite.
**Mana** : les gros surplus vus (3 000 à 100 000) viennent d'un plateau plein, pas d'une épargne ; l'autre joueur dépense tout. Seule vraie épargne : de quoi refaire deux ou trois poses après un boss qui abîme le plateau.
**Héros** : dès qu'il est prêt en début de partie ; gardé pour le boss en fin de partie. Héros de protection : à l'arrivée du boss.
**Erreurs des forts** : mauvais clic, unité retirée trop tôt, pouvoir oublié ou lancé trop tard, une copie de trop, lenteur avec beaucoup de mana en banque, jeu moins propre en parlant.

**Formes relevées**
| Groupe | Forme | Prête | Nos familiers proches |
|---|---|---|---|
| Danseuse de lame + Statue + Ferrailleur + échangeur | 7 isolées en damier (2, 3, 2), 2 Statues entre elles | vague 1 à 2 | Follet (seul), Phalène, Rouillard |
| Cultiste + Arlequin + échangeur | 11 collés en croix, les 3 du centre au plus haut rang, les 4 coins pour les fusions | vague 2 | Renuit (collés), Lutin, Rouillard |
| Inquisiteur | 1, puis 4, puis 7 (ou 9) copies ; on monte les rangs, on n'ajoute pas de copies | en continu | Suiron (1, 4, 7, 10) |
| Chasseuse de démons + fusionneurs | plateau plein qui tourne, un bonus par fusion | vague 2 | Larve, Mange-Rouille |
| Barde / soutien d'argent | récolte, puis 15 sur 15 avant le boss | chaque vague | Reliquaire |

**Essai chez nous** (`essais/robot/sim.js`, hors du dépôt ; même force et même butin, robot actuel iq 1 contre robot modifié, 80 à 120 duels par ligne, donc environ 10 points d'incertitude) :
| Groupe | Actuel contre lui-même | + placement (échanges) | + placement et choix des fusions |
|---|---|---|---|
| Renuit, Follet, Rouillard, Phalène, Suiron | 51 et 59 % | 70 % | **83 %** |
| Racinier, Vitrelle, Rouillard, Cirelle, Phalène | 39 et 45 % | 56 % | 53 % |
| Départ (sans échangeur) | 47 et 44 % | 47 % | 53 % |
| Secrets (Lutin, Globelin, Larve, Méduse, Mousselin) | 48 et 50 % | 48 % | 39 % |
À retenir : le placement est ce qui paye le plus, mais seulement quand le groupe contient de quoi déplacer. Garder le héros pour le boss : aucun gain net mesuré. Un groupe sans échangeur ne gagne presque rien à être « rusé » : la ruse du robot passe donc d'abord par le CHOIX de son groupe. Le groupe des secrets semble perdre avec ce choix de fusions : à régler à part.
