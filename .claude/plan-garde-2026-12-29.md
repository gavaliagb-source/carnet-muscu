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
- Tous les ennemis et les boss de la Garde à redessiner : ronds et mignons comme les familiers et le petit monstre mauve (`m-n`), le seul qui va bien. Les anciens viennent du Puits (sombres, réalistes) et y restent.

**Proposé, en attente de sa réponse**
- Ordre de la chaîne : Refuge, Forge, Maison, Alchimiste, Sanctuaire, puis après la deuxième séance Atelier des Gemmes et Monument de Guilde.
- Choix parmi six maps (jardin, ruines, forge, sommet, ciel, grotte), montrées avec un vrai combat sur la page « Combats sur six maps » ; images 756 × 1344 à reprendre en grand dans Gemini (discussions « Cartes de Duel »).
- La Garde jouable avant d'avoir bâti le Refuge.
- Rôle des armes, des armures et des talents dans la Garde.

**Costumes : méthode essayée et bonne** (Guerrier à l'épée, Rôdeur à l'arc, Moine). Envoyer à Gemini `hero/<classe>-m.webp` en PNG 1024 × 1536, demander deux tenues, fond transparent, « change seulement la tenue, tout le reste au pixel près ». Les images reviennent superposables sans aucun décalage, arme et mains comprises. Une image par costume et par héros.

**Village au niveau 1** (calcul) : 700 Or, 30 bois, 38 éclats, 37 herbes pour les sept bâtiments. À 4 séances par semaine : les matériaux rentrent en moins d'une semaine, c'est l'Or qui fixe le temps : environ 4 jours avec le Puits et le raid (1 200 par semaine), 12 jours avec seulement séances, coffres et quêtes (394 par semaine).
