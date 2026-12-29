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
