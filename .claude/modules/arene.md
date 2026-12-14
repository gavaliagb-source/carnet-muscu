# Arène (mode test) : le nouveau combat du Donjon

## Pourquoi
Le 2026-12-13, le propriétaire a dit ne plus comprendre le combat du Donjon (« trop de choses et pas assez en même temps »), a montré Slice & Dice comme modèle, puis a donné page blanche : « sors-moi le meilleur jeu possible, même si ça contredit des choses que j'ai, dans un mode test ». Ses réponses aux questions posées avant de coder :
- un dé joué à la fois sur une cible (plus de combinaisons de poker) ; 3 Relances ; des faces vides ; dés fixes (plus de sac) ;
- plusieurs ennemis par combat, qui annoncent qui ils visent ; le familier devient un vrai 2e combattant ;
- retirer l'Or des dés, l'attaque d'arme, la Compétence ; toutes les Runes seront refaites pour ces règles ;
- tout autre retrait : le lui dire avant.
Le Donjon actuel reste en place et jouable tant que l'Arène n'est pas validée par lui.

## Fichiers
- `arena-engine.js` : règles pures (`ArenaEngine`, aussi `require` en Node). Rien ne lit `S`.
- `arena-ui.js` : écran (`ArenaUI.open()`, `close()`, `_state()` pour les tests). État en mémoire seulement : rien n'est sauvegardé, aucune récompense.
- Entrée : bouton `data-rg="arena"` du hall du Donjon (`rogue-ui.js`, `lobby()`), visible si `S.settings.lab`.
- Tests : `tests/arena.test.js` (12 tests), bloc « Arène » à la fin de `tests/rogue-browser.js`.

## Règles (12.91.0)
- Combattants : le héros (PV de la fiche) et, s'il en a un, le familier (40 % des PV du héros × `famPow`).
- 5 dés fixes, chacun à un combattant : `lame, lame, garde`, le dé de classe `cls_<g|r|m|s>` (première lettre de `classKey`), puis `fam_<sorte>` ou, sans familier, `solo`. Chaque dé a des faces vides. Un combattant K.-O. ne lance plus son dé.
- Faces (`KINDS`) : `atk` Épée (un ennemi), `all` Fauchage (tous), `psn` Poison (dégâts à chaque fin de tour, jusqu'à la fin du combat), `def` Bouclier (un allié, jusqu'à la fin du tour ennemi), `heal` Soin (un allié), `blank` Vide. Valeur = points × unité (`run.unit` : Épée = dégâts de base / 2, Bouclier = Parade / 2, Soin = 5 % des PV max) ; `points(c, f, d)` ajoute les bonus des Runes, `amount` rend la valeur.
- Tour : phase `roll` (`lock`, `roll` jusqu'à `c.rollsMax`, `done`) puis phase `use` (`use {k, to}` ; `targets(c, k)` dit ce qui est permis), puis `end` : Poison des ennemis, poison des alliés, puis chaque ennemi agit sur sa cible annoncée.
- Ennemis (`FOES`, 20) : PV en « Épées 1 » du héros, dégâts en part de ses PV max, motif `pat` (`d`, `h` coups, `g` Garde, `both`, `wait`) et pouvoirs : `psn` (poison sur sa cible, 3 tours, passe le Bouclier), `steal` (se soigne de ce qu'il inflige), `heal` (soigne le plus blessé), `buff` (frappe plus fort jusqu'à la fin), `stone` (pétrifie n dés au tour suivant : ni relancés ni joués), `chill` (−n Relance au tour suivant). `incoming(c)` : ce que chaque allié va perdre.
- Run : `STAGES` = 10 combats (`PLAN`) : 3 normaux, 3 normaux, Élite + 1, meute de 4, **Boss** + 2, 3 normaux, Élite + 2, 2 Élites, meute de 4, **Boss final** + Élite + 1. Ennemis tirés dans `POOL` avec la graine de la run. Montée par combat : `scaleAt` (`TUNE.upHp`, `TUNE.upDmg`).
- Après une victoire (`finish`) : +25 % de vie (toute la vie après un Boss), familier relevé ; combats 1, 3, 5, 7, 9 : une Rune parmi 3 (`takeRune`) ; combats 2, 4, 6, 8 : une face parmi 3 à poser sur un dé (`forge` ; `FORGE_LATE` s'ajoute à partir du 6e).
- Runes (`RUNES`, 22, sans limite de nombre) : bonus de points (Tranchant, Rempart, Herboriste, Grande faux, Fiole noire, Meute, Colère), Relances (Sablier, Élan), Bouclier (Garde haute, Muraille, Vide fertile, Médecin de guerre), dégâts (Premier sang, Bourreau, Toxine, Tueur de géants, Perce-garde, Écho, Épines), survie (Vampire, Cendre du phénix).
- Réglage : `TUNE = {hp: .55, dmg: 2.4, small: .75, famAim: .35, psnTurns: 3, upHp: .09, upDmg: .025}`. Joueur simulé (`botRun`, 250 runs, Runes prises au hasard) : 22 à 32 % de runs gagnées ; il ne meurt presque jamais avant le 4e combat, 8 à 20 % tombent au premier Boss, 40 à 55 % au Boss final ; combats de 2 à 6 tours.

## Mode infini (12.94.0)
- Demande du propriétaire : pas de carte, de boutique ni d'événements (« c'est mieux sans »), mais le jeu ne doit pas s'arrêter une fois tout battu.
- Le 10e combat gagné, `finish` rend `over: 'win'` ; l'écran de fin propose « Mode infini » : `goEndless(run)` remet `over` à `null`, pose `run.endless`, rend toute la vie et donne la récompense du Boss final.
- Ensuite le plan des 10 combats recommence en boucle (`PLAN[stage % 10]`), sans fin : `scaleAt` multiplie les PV par `1 + TUNE.loopHp` (0,3) et les dégâts par `1 + TUNE.loopDmg` (0,15) à chaque boucle (`loopOf(stage)`), en plus de la montée par combat. Récompenses : pareil ; quand toutes les Runes sont prises, des faces ; à partir du 11e combat seulement les grosses faces (`FORGE_LATE`).
- Le record (`runelift-arena-best`) est le numéro du dernier combat atteint, sans plafond. Une run gagnée reste gardée (`keepable`) tant que le joueur n'a pas choisi.
- Joueur simulé lancé directement en infini (60 runs) : médiane combat 9, maximum combat 28.

## Écran
- En haut : échelle des 10 combats (losanges = Boss) et les Runes de la run (toucher = détail). Ennemis en rangée : annonce au-dessus (dégâts × coups → cible, Garde, pouvoirs ; la toucher ouvre le détail en phrases), image détourée, vie, Poison. Alliés en cartes (vie, Bouclier, poison, prévision « −34 », « Protégé », « Tu meurs »), 5 dés, 2 boutons.
- Phase `roll` : toucher un dé le garde. Phase `use` : toucher un dé le choisit, les cibles permises sont encadrées ; une seule cible possible = joué tout de suite. « Annuler » revient d'un dé en arrière. « Fin du tour » demande confirmation s'il reste des dés jouables.
- La run en cours est gardée dans `localStorage` (clé `runelift-arena`, record dans `runelift-arena-best`), hors de `S` : pas de synchro, pas de récompense. Le hall propose « Reprendre ».
- Tests : `ArenaUI._set(run, c)` pose un état ; `_state()` le lit.

## Suite prévue
1. Retours du propriétaire sur la run de 10 combats.
2. Images des Runes et des faces Soin et Fauchage, dés en 3D, animations de coups.
3. Équipement dans la run, plus de Boss et d'ennemis, Runes plus rares et plus fortes pour le Mode infini (pas de carte, de boutique ni d'événements : le propriétaire n'en veut pas) ; puis bascule : l'Arène remplace le combat du Donjon (récompenses, Clés), et le raid suit.
