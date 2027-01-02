# Ce que le jeu modèle a et que le Ricochet n'a pas (2 janv. 2027, guides japonais + vidéos vues par Gemini)
1. Jauge de précision au moment de lâcher (x1,2 et un bonus si parfait).
2. Objets à ramasser sur le terrain (cœur, épée, bottes, sablier, bouclier), plus forts si on attend un tour.
3. Chaque personnage annule un piège précis ; la version « super » en fait un avantage.
4. Éléments (feu > bois > eau > feu, lumière et ombre).
5. Super tir par personnage, chargé tir après tir, à deux paliers.
6. Dizaines de pièges et salles casse-tête : murs qui soignent ou freinent, crânes qui déclenchent quelque chose, ennemis à 1 dégât par coup, point faible scellé, canon, murs qui se transfèrent.
7. Coffre bonus si on finit sous un nombre de tirs (nous : salle éclair seulement).
8. Battre un boss plusieurs fois pour le jouer, chance à 99, fruits de bonus à équiper.
9. Tour de 40 étages chaque mois, boss très durs à dates fixes, évènements.
10. Bête gardienne : un joker par partie, déclenché par une condition.
11. Jusqu'à 4 joueurs.
Nous l'avons et pas lui : freiner la bille, zone rouge annoncée avec le coût par familier, boss à règle, lien avec les séries, village.

## Ajouté en v95 (2 janv. 2027)
- Objets (`OBJETS`, `seme`, `prend`) : trois tailles, puis disparaissent. Jauge du lâcher (`JAUGE` dans `donnees.js`, `V.jt`) : +20 %, jamais de punition. Piège aimé par chaque familier (`AIME`, `aise`), montré sur la fiche et dans le panneau du niveau.
- Les familiers restent où ils se sont arrêtés d'une salle à l'autre (`run.pos`, `retiens`). Butin à ramasser au doigt après la dernière salle (`recolte`).
- Vu dans ses vidéos, pas encore chez nous : ennemis à 1 dégât par coup, crânes qui déclenchent un effet, murs qui soignent, dégâts qui débordent sur la vie suivante du boss, coffres ouverts en cascade, super tir à deux paliers, tour mensuelle, joker par partie, éléments.
- Gemini (film v96) contre le jeu modèle : lisibilité 7,5/5, monstres 6,5/9, chocs 5/9, pouvoirs 5,5/9, super tir 5/9, sons 5,5/9, musique 6/8, rejouer 6,5/8,5. Demande : super tir présenté en 0,6 s, chocs plus lourds, une onde propre à chaque ami. Objets agrandis, anneau et halo plus nets après son avis.
- Difficulté : au hasard 1-1 13 %, 1-2 15 %, 1-6 0 %, 2-3 13 %, 2-6 0 %.

## v96 (2 janv. 2027) : retour du propriétaire (« pas de stratégie », « on voit trop où on va frapper, eux c'est juste une flèche », « leur map est plus grande et elle se déplace »)
- Visée : une seule flèche (plus de trajet, de bille fantôme ni de flèche sur l'ami). La lance fait aller la flèche jusqu'au mur.
- Terrain 450 de large, hauteur selon l'écran (`terrain`, `format`), murs minces, personnages plus petits. `ici()` étire les anciennes places.
- Entre deux salles (`avance`, `V.voyage`, `fondSol`) : murs qui s'écartent, sol qui défile en miroir, familiers qui courent, murs qui se referment.
- Choisir qui tire (`choisit`, `g.joue`) : chacun une fois, puis tout le monde peut rejouer. Salles casse-tête : carapace (`dur`), monstre piégé (`mine`), mur vert (`vie`). Super géant (deux d'un coup). Débordement sur la vie suivante (`trop`).
- `strat.js` mesure si réfléchir paie : même adresse, le joueur qui pense au tir d'après passe de 35 à 90 % au 1-6, de 0 à 50 % au 2-6, de 15 à 100 % au 3-6. À revérifier après chaque règle.
- Difficulté : `DUR.vie` [3.7, .1, .005] ; au hasard, au plus 8 %.

## Versions 97 à 101 (2 janv. 2027)
- 97 : 10 boss à recruter (les battre 3 à 10 fois), tour du mois de 40 étages (une règle par étage), chocs plus lourds (version C jugée par Gemini).
- 98 : marais aux lanternes, désert des cadrans, abysses de corail (48 niveaux, 16 boss, 31 personnages), carte deux fois plus haute.
- 99 : murets au milieu des salles (`murets`, `ecarte` dans moteur.js), jauge de puissance (`JAUGE`, `puiss`), plus d'anneau d'armure (teinte acier et petit bouclier), un thème de boss par région (`b-*.mp3`, faits par `boucle.py`).
- 100 : une attaque signature par boss (`SIGNE`, `signe`, `penche` dans jeu.js ; images `a-*.webp`).
- 101 : bruits propres à chaque famille d'attaque (timbres.js : atombe, avague, aflamme, asurgit, alame), boss qui se cabre, contrats de boss (`CONTRAT`).
- Notes de Gemini sur les attaques, avant puis v100, et le jeu modèle : préparation 5 / 5,5 / 9 ; mouvement 3 / 3,5 / 8,5 ; visuel 4 / 6 / 9,5 ; impact 4 / 5 / 9 ; son 4 / 3,5 / 8,5 ; personnalité 3 / 5,5 / 9. La v101 n'est pas encore rejugée.

### Contenu du jeu modèle que nous n'avons pas
Plusieurs tours et donjons de difficulté croissante, un boss « de passage » qui n'est là que quelques heures, des événements mensuels, une course à 8 joueurs, des évolutions de personnage, des milliers de personnages et un tirage payant (que nous ne voulons pas).
À faire ensuite, dans l'ordre : boss de passage (deux par jour), évolution des personnages au niveau 10, événement du mois, deuxième tour plus dure.

## v102 à v104 (2 janv. 2027)
- v102 : boss de passage (midi, minuit), éveil au niveau 10 (jusqu'à 15), fête du mois, tour noire (étages 41 à 60).
- v103 : contour d'encre autour des monstres, sol assombri derrière eux, effets redessinés à la plume (poison, glace, feu, nuit, coup, poussière, miroir, soin, foudre), couleur par famille de pouvoir, boss qui se tassent avant de frapper, cadre qui se resserre sur la zone, une musique par région (marais, désert, abysses).
- v104 : projectiles et rayons à la plume, éclair qui tombe du haut, armes des boss sous la barre du haut, moins d'anneaux et de fumée.
- Juge : les notes absolues changent trop d'une conversation à l'autre (même film : 3,5 à 6). À l'aveugle, côte à côte et au ralenti, v103 gagne contre v102 sur 4 points sur 5. Garder cette méthode.
- v105 : neuf projectiles propres aux petits monstres (chapeau, motte, cactus, amphore, plumes, poisson, oursin, lanterne, nuage), derniers effets à la plume, zone rouge rayée qui laisse voir les amis, flèches au lieu des cercles pour les monstres aimants, thème de boss de la forge. À l'aveugle, v104 préférée à v103 (impacts : beaucoup mieux ; lisibilité : un peu moins bien, d'où les rayures).
- v106 : impact et son propres à chaque projectile, silence juste avant le coup d'un boss puis choc plus lourd, zones rouges plus franches (à l'aveugle, v105 perdait contre v104 sur ce point), rebondisseurs, portail et boue à la plume ; cadeau de visite (7 cases, un jour manqué n'enlève rien) ; réserve du jour (une ressource par jour de la semaine).
