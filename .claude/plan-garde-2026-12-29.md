# Garde du Refuge : plan du 29 déc. 2026 (rien de codé)

**Dit oui par le propriétaire (à voix haute)**
- Départ : les cinq familiers communs (Renuit, Follet, Suiron, Racinier, Infusette) débloqués pour tous dans la Garde. Les autres s'ouvrent en les faisant éclore.
- Un niveau par familier (fin du niveau partagé). Séances et coffres donnent une réserve d'expérience ; le joueur choisit qui monter. Jamais contre de l'argent réel.
- Bannière animée quand le héros lance son pouvoir.
- Armes, armures, héros, pouvoirs et arbres de talents à revoir pour la Garde.
- Deux terrains de duel de la même taille, map refaite avec Gemini.
- Affichage de la puissance choisi : « gros coups » (chiffres au-dessus des monstres, critiques dorés, en K, M, B, allure de runes gravées, police Metamorphous) et « bilan de vague » (chaque familier montre ses dégâts, puis le total).
- Les 40 talents de classe à refaire pour la Garde ; lui montrer la liste avant de coder.
- Bannière du héros (page « Costumes et pouvoirs des héros ») : adorée telle quelle, la reprendre dans l'appli.
- Familles bénies : ranger les familiers en familles (par exemple nuit, eau, feu, nature) ; chaque semaine, deux familles ont un bonus. Idée venue du jeu modèle ; familles et bonus à lui proposer avant de coder.
- Chaîne de départ du Village (son idée) : la première séance donne un coffre avec de quoi bâtir la première bâtisse ; chaque bâtisse bâtie donne ce qu'il faut pour la suivante et montre à quoi elle sert. À la fin, les sept sont au niveau 1. Les deux dernières demandent une deuxième séance. Point de départ dans le code : `S.welcomeGift` (`src/js/musculation/seance-generee.js`), qui donne déjà 150 Or, 25 éclats, 10 bois et 10 herbes après la première séance. Penser aux joueurs déjà installés (rien de repris, rien en double) et à la fusion entre appareils.
- Disposition des maps comme le jeu modèle (vérifiée sur la capture du propriétaire, 29 déc.) : les deux chemins se font face au milieu ; portail et porte du rival en haut, les miens en bas ; mon portail en bas à gauche, ma porte en bas à droite. Les six maps ont été refaites ainsi (bande du milieu de 56 pixels sur 1344). Méthode : recoller les deux moitiés dans le bon ordre, laisser le reste en gris, demander à Gemini de peindre « seulement les zones grises » : les plateaux n'ont pas bougé.
- Une map de base (les Ruines), puis les autres copiées dessus : mêmes cases, mêmes chemins, mêmes portails, un seul jeu de coordonnées.
- Cinq familles de familiers, comme le jeu modèle, et la map de la semaine suit la famille bénie : une map par famille.
- Les cinq familles et leur map (oui du propriétaire) : Nature = Jardin, Feu = Forge, Glace = Sommet gelé, Ciel = Îles du ciel, Ombre = Grotte ; Ruines = map normale. Ranger les 40 familiers dedans et lui montrer la liste.
- (12 images prêtes, montrées, pas encore approuvées) Tous les ennemis et les boss de la Garde à redessiner : ronds et mignons comme les familiers et le petit monstre mauve (`m-n`), le seul qui va bien. Les anciens viennent du Puits (sombres, réalistes) et y restent.
- Émotes (demandées le 29 déc.) : six dessinées avec ses personnages (rire, pleurer, fâché, bien joué, surpris, cœur), bulle de 2,6 s, bouton pour couper celles du rival. À prévoir pour de vrais joueurs : une à la fois, pas de texte libre, et le mode invisible.
- Marche des monstres, relevée image par image sur une vidéo du jeu modèle : file serrée, chacun se dandine, vie écrite en chiffres sous lui (elle rougit et grossit quand il est frappé), sortie du portail en ombre qui grandit, il se penche dans les tournants, éclat à la mort. Fait par le code avec UNE image : les deux jambes sont les moitiés du bas de l'image (`HA` = hauteur des hanches), le corps bascule au-dessus. Code dans la page d'essai, fonctions `monstre` et `vie`.
- Émotes : tout le dessin tient dans la bulle ronde (images composées dans un cercle, buste coupé par le bas de la bulle).
- Sortie sur le Play Store (compte accepté le 29 déc.) : le propriétaire veut d'abord un jeu de base correct ; le peaufinage peut suivre. Ordre dit à voix haute : chaîne de départ, cinq familiers avec leur niveau, 40 talents, familles bénies.

**Proposé, en attente de sa réponse**
- Costumes : un ou deux par saison dans le passe, quelques-uns en boutique, un ou deux qui se gagnent seulement en s'entraînant.
- Refaire deux boss (Seigneur du blizzard trop proche de la Reine du givre, Titan de l'enclume trop proche du monstre mauve).
- Nombre d'ennemis du jeu modèle : 3 sortes ordinaires (normal, rapide, mini-boss) et 12 boss ; chez nous 4 et 8.
- Ordre de la chaîne : Refuge, Forge, Maison, Alchimiste, Sanctuaire, puis après la deuxième séance Atelier des Gemmes et Monument de Guilde.
- Choix parmi six maps (jardin, ruines, forge, sommet, ciel, grotte), montrées avec un vrai combat sur la page « Combats sur six maps » ; images 756 × 1344 à reprendre en grand dans Gemini (discussions « Cartes de Duel »).
- La Garde jouable avant d'avoir bâti le Refuge.
- Rôle des armes, des armures et des talents dans la Garde.

**Costumes : méthode essayée et bonne** (Guerrier à l'épée, Rôdeur à l'arc, Moine). Envoyer à Gemini `hero/<classe>-m.webp` en PNG 1024 × 1536, demander deux tenues, fond transparent, « change seulement la tenue, tout le reste au pixel près ». Les images reviennent superposables sans aucun décalage, arme et mains comprises. Une image par costume et par héros.

**Village au niveau 1** (calcul) : 700 Or, 30 bois, 38 éclats, 37 herbes pour les sept bâtiments. À 4 séances par semaine : les matériaux rentrent en moins d'une semaine, c'est l'Or qui fixe le temps : environ 4 jours avec le Puits et le raid (1 200 par semaine), 12 jours avec seulement séances, coffres et quêtes (394 par semaine).

## Fin de journée (29 déc., 16 h)
- Décidé : ordre de la chaîne de départ (Refuge, Forge, Maison, Alchimiste, Sanctuaire, puis Atelier et Monument à la 2e séance). Codé et publié (domaine `village`).
- Décidé et fait : Seigneur du blizzard = nuage gris orage sans couronne ; Titan de l'enclume = blaireau brun.
- Il veut que Gemini serve aussi à regarder des vidéos quand un détail du jeu modèle n'est pas sûr.
- Marche des ennemis, vue image par image dans une vidéo du jeu modèle : un seul dessin par monstre, de trois quarts et penché vers l'avant, jamais de dos ni retourné, même en montant. Les petits sont des boules sans jambes qui sortent du portail en gelée (minces, puis larges, puis normales) et glissent presque sans bouger. Le boss avance penché, les bras devant.
- Le propriétaire trouve que les nôtres montent « comme en reculons » (de face, avec des jambes qui marchent). Essai mis dans la page « Combats sur six maps » : penchés vers l'avant, sautillement en montant, sortie du portail en gelée. En attente de sa réponse : redessiner les 12 ennemis de trois quarts.

## Décidé à voix haute, fin de journée du 29 déc.
- **Nourriture (idée du propriétaire)** : chaque famille a sa nourriture ; on nourrit un familier pour le monter de niveau. Elle remplace la réserve d'expérience et les copies du jeu modèle, pas de monnaie en plus. Gagnée par les séances et les coffres, famille au hasard ; la famille bénie donne plus de la sienne.
- Nouveaux familiers par les œufs (coffres, Couvoir) ; un doublon devient de la nourriture de sa famille.
- Même rareté que le jeu modèle, « que ça soit pas trop automatiquement » : ça se mérite. Relevé (Alucare, table de coûts) : du niveau 1 au maximum, une commune demande 13 576 cartes, une rare 4 376, une épique 584 (part du niveau 5), une légendaire 72 (part du niveau 7) ; environ 156 000 à 327 000 pièces.
- **Dix héros, un personnage chacun** (fin des versions homme et femme), cinq hommes et cinq femmes, d'origines différentes. Changer le visage des héros déjà choisis n'est pas grave (seulement ses amis dans l'appli). Lui montrer les dix avant de toucher à l'appli.
- Import de Hevy : à surveiller. Mesuré : 30 séances = niveau 11, 150 = niveau 25, 300 = niveau 35, 1 060 Or et 53 médailles ; aucun matériau, coffre ni bâtiment. Réparé le soir même (12.377.1) : l'import empêchait le coffre de départ.

**À lui faire approuver**
- Import : l'ancien historique donne le niveau du héros, les médailles et l'Or qui va avec, mais jamais de nourriture, d'œuf ni de coffre (la règle à écrire dans la Garde : seulement les séances finies dans l'appli).
- Chiffres de la nourriture (simulation /tmp/sim.py, à refaire en test) : 20 portions par séance, coffre de 30 toutes les trois séances, échange 3 contre 1 ; niveaux 1 à 15 : 2, 4, 10, 20, 40, 60, 90, 130, 180, 240, 310, 390, 480, 580 portions. Équipe de cinq : à 3,5 séances par semaine, niveau 5 après 1 mois, 8 après 6 mois, 10 après 1 an, 12 après 2 ans.
- Costumes par héros : trois à la sortie (gagné en s'entraînant, passe, boutique), soit 30 images, puis deux nouveaux par saison en tout.
- Dix héros essayés : Guerrier noir, Rôdeuse autochtone, Moine asiatique (femme), Soigneur latino, Templière blanche, Paladin polynésien, Lame du Col (femme), Ombre du Moyen-Orient (homme), Druide blanc, Sage à la peau foncée (femme).

**Ajouts de la soirée (29 déc., à voix haute)**
- Oui : redessiner les douze ennemis de trois quarts, comme le jeu modèle.
- Oui : ensembles d'équipement par famille. Arme, armure et anneau d'une même famille renforcent les familiers de cette famille.
- Oui : dix héros, un personnage chacun, origines variées ; à lui montrer. Il trouve les héros actuels trop loin du style des familiers : quatre styles à lui montrer, il en choisit un, puis on refait les dix.
- À vérifier : cohérence de tout le jeu ; chaque bâtiment ET chaque amélioration doivent servir ; combats de guilde en équipe dans le style du jeu modèle.
- Demandé : lui montrer la chaîne de départ du Village (démo).
- Fait (page d'essai seulement, rien dans l'appli) : les douze ennemis redessinés de trois quarts, lancés vers la droite. Marche refaite dans `monstre()` : les jambes s'ouvrent et se referment par tranches horizontales sous la hanche (`HA`), le corps rebondit ; le Léviathan rampe. Images : `essais/monstres/*.png` (anciennes, de face : `avant/`). À faire juger par le propriétaire.
- Quatre styles de héros montrés (familier, costaud, mini, conte) ; conseillé : le costaud avec la peinture douce et le contour brun des familiers. Choix du propriétaire attendu.

## 29 déc., 17 h 30
- **Style des héros choisi : le Costaud** (peinture douce et contour brun des familiers). Les dix sont dessinés (`essais/heros/neuf-*.png`, planche « Les dix heros.jpg »), à faire approuver : Guerrier (homme noir), Rôdeuse (autochtone), Soigneur (latino), Moine (femme asiatique), Paladin (polynésien), Templière (blanche), Ombre (Moyen-Orient), Lame du Col (femme sud-asiatique), Druide (blanc, âgé), Sage (femme noire, âgée). Rien dans l'appli.
- **Marche des ennemis, 3e essai** (il trouvait la 2e « à désirer ») : chaque ennemi est une marionnette, corps, deux bras, deux jambes, découpée par `essais/monstres/membres.py` (polygones et pivots par monstre), planche `p-<nom>.webp`, table `MB`. La foulée suit le chemin parcouru (pas de pieds qui glissent). Le Léviathan rampe. Demander à Gemini les corps sans membres ne marche pas : la tête et la taille changent.
- **Chantier du Village** : publié en 12.378.0.
- **Vérification des bâtiments (lecture du code)** : les 35 niveaux ont tous un effet appliqué aujourd'hui. Mais presque tout sert au Puits et au raid. Dans la Garde comptent seulement : niveau des familiers, équipement porté (rareté et améliorations, 30 % au plus), niveau du héros. Sans effet dans la Garde : potions de l'Alchimiste, Gemmes, bénédiction de la Garde et de Fortune, soutien (Refuge 3) et parade (Refuge 5), PV du trophée et Clé (Maison 4 et 5), raid (Monument).
- **Proposé, en attente** : Refuge = place pour nourrir et plafond de niveau des familiers ; Forge = équipement par famille ; Maison = place d'équipement et paquets de familiers enregistrés ; Alchimiste = une potion à emporter par combat ; Sanctuaire = choisir la famille bénie pour un jour ; Atelier = Gemmes liées à une famille ; Monument = combats de guilde.
- **Proposé, en attente : guerre de guildes** d'après le jeu modèle (tournoi d'une semaine, plusieurs clans, quelques combats par membre et par jour, points vers une ligne d'arrivée, coffre selon le rang). Chez nous : une semaine, guilde contre guilde, des combats gagnés par les séances, sans être en ligne en même temps ; à penser pour de petites guildes d'amis et pour le plan Spark.

## 29 déc., soirée (à voix haute)
- **Approuvés** : les ennemis qui marchent (marionnettes) et les dix héros.
- **Guerre de guildes** : les points se gagnent seulement par de vrais combats (pas des quêtes). Chaque semaine, ma guilde contre une autre ; duels de la Garde contre le groupe de leurs membres, joué par le robot (sans être en ligne en même temps) ; les parties à deux comptent aussi.
- **Peu de joueurs au début** : guildes de robots à la force de la guilde ; on compte les victoires par membre, pas le total.
- **Robot** : de vraies stratégies, mais « faut pas que ça soit non plus impossible à battre ». Il suit la force du joueur (vise environ une victoire sur deux, un peu plus au début) et fait des erreurs humaines.
- Les huit boss de la Garde servent aux guildes ; pas besoin de redessiner ceux du raid. Retirer le raid actuel : il n'est pas sûr, lui demander avant.
- **Étude des bons joueurs faite** : `.claude/rush-royale-analyse.md`, point 15.

**Rivaux robots : oui du propriétaire, codés le 30 déc.** (« ils doivent utiliser aussi des classes différentes »). Pas fait : remplir exprès le plateau avant un boss qui vise au hasard.
1. Cinq ou six rivaux, chacun avec un groupe et une façon de jouer reconnaissable : le Damier (Follet), le Bloc (Renuit), le Compteur (Suiron 1, 4, 7), l'Ogre (Mange-Rouille, Larve), l'Économe (Reliquaire).
2. Il place, choisit ses fusions, protège son attaquant principal, remplit son plateau avant un boss qui vise au hasard, fusionne tout de suite l'unité visée.
3. Erreurs voulues, plus rares chez les forts : échange oublié, copie de trop, fusion trop tôt en haut rang, héros en retard, lenteur.
4. La force monte et descend selon les résultats du joueur. Réglage : 40 duels par rival et par profil (audit `compagnon`).
- **Oui : import de Hevy** : l'historique donne le niveau du héros, les médailles et l'Or ; nourriture, œufs et coffres viennent seulement des séances faites dans Runelift.

## 30 déc. 2026 : « vas-y, faut qu'on fasse tout au complet », « checke vraiment que tout soit cohérent »
- Fait : cinq rivaux (12.379), familiers de départ, niveaux et nourriture.
- Ordre de la suite : (1) équipement par famille et 40 talents de la Garde (liste à lui montrer avant), (2) familles bénies de la semaine et leur map, (3) mettre dans l'appli les dix héros, les monstres qui marchent, les émotes, les gros coups et les maps, (4) guerre de guildes avec fantômes, (5) sortie.
- **Deux chemins (oui, 30 déc., à voix haute)** : « le familier s'entraîne », « nous, on améliore notre héros parce qu'on s'entraîne au gym ». Jouer donne Or, nourriture et coffres, sans limite (« quelqu'un qui passe 40 heures à jouer doit être récompensé »). S'entraîner donne ce que le jeu ne donne jamais : expérience du héros, matériaux de la Forge, œufs rares, certains costumes. Refusé : Clés, coffre fermé jusqu'à la séance, bonus de séance qui double (« il va faire une méditation de 10 minutes »). Remplace « la nourriture vient des séances ». Fait pour la nourriture ; restent les œufs rares et les costumes.
- **Passe de saison à deux pistes (oui)** : une se remplit en jouant, l'autre en s'entraînant. À coder (`src/js/jeu-hebdo/passe-saison.js`).
- **Boutique du jour (demandé : regarder le jeu modèle ; il pense que notre Couvoir, où l'on achète tous les œufs qu'on veut, devra changer)**. Vu : cadeau à prendre plusieurs fois par jour, quelques cartes contre de l'or, choisies au hasard et renouvelées, légendaire rare et très chère. Proposé, en attente de son oui : trois ou quatre œufs par jour au Couvoir, les mêmes toute la journée, prix selon la rareté, plus une nourriture et un petit cadeau du jour ; le « choisir n'importe quel œuf » disparaît ; l'œuf mystère reste. Jamais contre de l'argent réel.
- Les 40 talents de la Garde sont écrits, à approuver : document « Garde du Refuge : talents et familles à approuver ».
- **Menu refait (demandé le 30 déc.)** : fait, 23e passe de la fiche `compagnon`. Ensuite, demandé au même moment : regarder une partie en équipe et une partie en duel du jeu modèle, et lister tout ce qui manque à notre écran de combat.

## 30 déc. 2026, 2 h : ce que le jeu modèle a en combat et que nous n'avons pas encore
- Fait (24e passe) : affiche du début, groupe et niveaux du rival, pause, émotes, MAX, nom du boss, coffre plein écran, fin avec les deux camps.
- Reste : **le mode en équipe** (deux plateaux, un seul chemin partagé, vies communes, 25 vagues, un boss toutes les cinq vagues, à la vague qui suit chaque boss un bonus et un malus tirés au hasard pour tout le monde, nom du partenaire, émotes) ; bonus de cases ; le nombre de charges sur un familier qui en a ; les six maps et les monstres qui marchent.
- **Pub récompensée (demandé, capture à l'appui : « à la fin d'une partie », « ça double ta récompense », « nous on se fait de l'argent »)** : le bouton ira dans `chestShow` et la feuille de fin, à côté de Continuer. Proposé : double la nourriture et l'Or de cette partie, au choix du joueur, limite par jour, jamais d'XP ni de niveau de héros, jamais d'œuf rare. Il faut un module natif (Android, iPhone), son compte AdMob, l'avis de consentement, la politique de confidentialité et les déclarations des magasins à jour ; rien sur le web. Attend son oui et son compte.
- 25e passe faite : maps, monstres qui marchent, émotes, gros chiffres, forme par rang. **Règle du propriétaire : en duel, ni pause ni vitesse.** Restent : le mode en équipe, les talents (à approuver), la boutique du jour (à approuver), les pubs récompensées (à approuver).

## 30 déc. 2026, 3 h : décidé à la voix
- **Pubs (oui)** : à la fin d'une partie, regarder une pub double la récompense ; à la boutique du jour, une pub la renouvelle (5 par jour au plus). **L'abonnement Premium donne ces bonus sans regarder de pub**, comme le jeu modèle. « C'est pas un pay to win » : jamais de force vendue. Attend le compte AdMob du propriétaire.
- **Boutique du jour (oui)** : remplace le Couvoir où l'on choisit n'importe quel œuf.
- Garder l'audit et le plan à jour à chaque passe, « pour pas qu'on soit perdu dans nos démarches ».
- Ordre proposé : boutique du jour, mode en équipe, talents (à approuver), passe à deux pistes, pubs quand le compte existe.

## 26e passe (nuit du 30 déc. 2026, demandes vocales du propriétaire)
- Fait : X sous la barre de l'heure, fluidité, Égide affaiblie, images des boss partout, Reflet avec son dessin (`assets/garde/boss/reflet*.webp`), maps vivantes, onglets qui glissent dans le bon sens.
- Décidé, à faire ensuite, dans l'ordre : les 20 autres familiers (10 par rareté), boutique du jour (3 ou 4 œufs, même offre toute la journée, l'œuf mystère reste), pubs qui doublent la récompense de fin ou renouvellent la boutique (5 par jour) et **sans pub à regarder avec Premium** ; jamais d'XP ni de niveau contre de l'argent réel.
- Pubs : il faut le compte AdMob du propriétaire, un module natif Android et iPhone, le consentement et la politique de confidentialité. Tant que le module n'existe pas, aucun bouton n'est montré.

## 27e passe (nuit du 30 déc. 2026) : les vingt autres familiers
- Fait : 40 familiers dans la Garde (10 par rareté), chacun sa règle, deux Runes, son mouvement ; quatre rivaux de plus (Jardinier, Sapeur, Alchimiste, Marée) qui les jouent.
- À surveiller : le Plumencre (rare) reste le plus fort à groupe égal (il augmente les dégâts de tout le monde) ; candidat au premier rééquilibrage, à décider avec de vraies parties.

## 28e passe (nuit du 30 déc. 2026) : boutique du jour
- Fait : `src/js/compagnon/boutique.js`, onglet Boutique de la Garde et Couvoir du Refuge ; quatre œufs par jour, prix par rareté (300, 500, 800, 1 200 Or), cadeau, lot de nourriture. L'œuf mystère reste au Couvoir.
- Prêt mais invisible : renouveler contre une pub (`bqRefresh`, cinq fois par jour), dès que l'appli aura `window.RLPub`. Même chose à faire pour doubler la récompense de fin. Avec Premium : les mêmes bonus sans pub.
- L'œuf de la fête de Noël revient rarement dans la boutique à partir du 1er avril 2027 (`BQ_SNOW`) ; ceux qui l'ont eu à Noël ont leur date dans `S.comp.own.globelin.at`. Reste à faire : leur apparence spéciale.
- Reste, dans l'ordre : mode en équipe, talents (à approuver), équipement par famille, familles bénies de la semaine, guerre de guilde, passe à deux pistes, Runes des paliers 10 et 15 (fait, 30e passe).
- Tour complet de l'appli (nuit du 30 déc. 2026) : 121 tests d'écran verts, 264 écrans ouverts en version web, iPhone et Android sans erreur, robot sur 16 carnets : un seul défaut (guilde, NaN), réparé.

## Nouvelle allure (30 déc. 2026, choix du propriétaire, par la voix ; codé à la 29e passe)
- Oui : maps redessinées au complet (cases pâles, chemin d'une autre couleur, décor discret), à lui montrer avant ; héros dans le style des familiers (grosse tête), **tous à la même grandeur**.
- Familiers sur les cases : ceux d'avant sont « laids » (images de fiche rapetissées). Façon A (dessin exprès pour le plateau, trois quarts, grosse tête, contour épais, air doux) montrée puis approuvée (« c'est parfait ») : fait pour les 40.
- Fiche d'un familier : mélange de la 1 (onglets, cases, flèches) et de la 2 (familier en grand). Approuvée, faite.
- Menu Combat avec ligue et missions : refusé (« pas beau, l'autre avant était plus beau »). Quatre versions montrées ; **choix du 30 déc. 2026 : garder le menu déjà dans l'appli** (capture envoyée : « j'aimais bien celui-là »). Ne pas le refaire.

## Arbre de Runes (30 déc. 2026, le propriétaire a envoyé huit captures de l'arbre de talents du jeu modèle ; il a dit oui)
- Constat du propriétaire : la fiche n'a que deux Runes et « rien d'écrit après ».
- Proposé, maquette montrée sur le Globelin : niveaux 1, 5 et 10 = deux Runes au choix ; niveau 15 = une Rune finale unique. Toucher une Rune, même fermée, montre son effet avec ses chiffres. Soit cinq Runes de plus par familier, 200 en tout. **Fait à la 30e passe** pour les 40, avec l'avis de Gemini sur chaque arbre et toutes les images refaites (demandé).
- Passe de saison absent de la Garde (remarqué le même jour) : bouton à droite du héros dans le menu Combat, deux pistes. **Fait à la 31e passe** ; reste le costume du mois, dessin à lui montrer.

## Attaques de chaque familier (30 déc. 2026, 21 h 20, demandé en jouant)
- Bogue vu par le propriétaire : « on dirait que nos personnages n'attaquent pas », surtout au début d'une manche, les monstres disparaissent. Cause : le monstre battu était effacé dès le départ du tir.
- Il veut une attaque différente pour chaque familier (dans le jeu modèle, un personnage lance des marteaux qu'on voit voler). Entendu : les cinq premiers montrés (Renuit, Follet, Globelin, Méduse, Rouillard), puis les 40.
- « L'animation de venin est vraiment pas belle » : refaite.
- **Règle générale (sa phrase)** : « Toutes les choses qu'on fait, il faut que ça soit dans l'optique d'être le plus beau possible pour un jeu vidéo. »

## Rendu 3D (30 déc. 2026, 23 h 30) : essai montré, réponse du propriétaire attendue
- Il trouve que le combat ressemble à « des formes collées les unes sur les autres » et veut le niveau des meilleurs jeux mobiles. Vraie cause : le combat est dessiné en 2D (canvas), chaque image garde sa propre lumière, sans ombre commune ni volume.
- Essai : `.claude/essai-3d/scene.js` (Three.js, WebGL). Nos images peintes (`fam/*-2.webp`) sont gonflées en volumes (distance au bord), pliées par la carte graphique, éclairées par la même lumière, avec ombres, dalles en pierre, socles en métal et halo lumineux. La map peinte sert de sol, avec relief.
- Rien n'est branché dans l'appli. S'il dit oui : remplacer seulement le DESSIN du combat, garder le moteur (`garde-engine.js`) et les menus ; garder le dessin 2D pour les téléphones sans WebGL ; mesurer sur son téléphone d'abord (page d'essai avec les images par seconde).
- **Réponse (31 déc., 0 h 05) : non à la 3D, on garde les graphiques d'avant** ; seules les attaques étaient à refaire. Unity écarté aussi. Attaques par la carte graphique approuvées à 0 h 20 (« c'est bcp mieux »).

## Une vedette et quatre aides (31 déc. 2026, « Ok » du propriétaire à 1 h 19 pour UN premier groupe)
- Le propriétaire essaie le Follet d'abord ; ne pas toucher aux autres familiers avant son avis.
- Ses règles : l'unité principale a son pouvoir, les autres l'améliorent ou aident à placer le plateau ; monstres battus envoyés chez l'autre ; monstres non battus ajoutés au boss ; tuer le boss annule son attaque ; chaque unité doit se distinguer au premier regard.
- Si ça lui plaît : même recette pour les autres vedettes, chacune avec SA façon de monter (jamais dix fois la même jauge), puis les pouvoirs des boss plus dangereux.
- À faire encore : silhouettes et couleurs trop proches entre certains familiers (sa remarque de 1 h 06).

## Défi du propriétaire (31 déc. 2026, 1 h 49) : « Je te donne le défi de rendre le jeu parfait »
Méthode à chaque passe : comparer avec le jeu modèle, mesurer par simulation, regarder à l'écran, publier, noter ici. Ordre :
1. Choix qui comptent : vedette Follet (12.397.0, à l'essai), boss dangereux (40e passe). 2. Avis du propriétaire sur l'essai, PUIS d'autres vedettes, chacune sa façon de monter. 3. Comparaison vidéo par Gemini (combat et menus). 4. Silhouettes et couleurs trop proches. 5. Vitesse sur un vrai téléphone. 6. Images de Runes 28 à 41.
5 bis. Menus revus écran par écran avec Gemini (44e passe) : fait. Reste : refilmer un duel complet et recommencer, sons, téléphone réel.
