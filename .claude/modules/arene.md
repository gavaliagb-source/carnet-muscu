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
- Tests : `tests/arena.test.js` (8 tests), bloc « Arène » à la fin de `tests/rogue-browser.js`.

## Règles (étape 1, 12.90.0)
- Combattants : le héros (PV de la fiche) et, s'il en a un, le familier (40 % des PV du héros × `famPow`).
- 5 dés fixes, chacun à un combattant : avec familier `lame, lame, garde, ruse` + `fam_<sorte>` ; sans familier le 5e est `solo`. Chaque dé de départ a 2 faces vides (`solo` : 1). Un combattant K.-O. ne lance plus son dé.
- Faces (`KINDS`) : `atk` Épée (un ennemi), `all` Fauchage (tous), `psn` Poison (dégâts à chaque fin de tour, jusqu'à la fin du combat), `def` Bouclier (un allié, jusqu'à la fin du tour ennemi), `heal` Soin (un allié), `blank` Vide. Valeur = points de la face × unité (`run.unit` : Épée = dégâts de base / 2, Bouclier = Parade / 2, Soin = 5 % des PV max).
- Tour : phase `roll` (action `lock` pour garder, `roll` jusqu'à 3 fois, `done`) puis phase `use` (action `use {k, to}` : `to` = `f0`…, `hero`, `fam` ; `targets(c, k)` dit ce qui est permis), puis `end` : Poison, puis chaque ennemi frappe sa cible annoncée.
- Ennemis (`FOES`, `WAVES`) : PV en « Épées 1 » du héros, dégâts en part de ses PV max, motif `pat` tour après tour (`d` dégâts, `h` coups, `g` Garde, `both` les deux alliés, `wait`). Cible tirée au début du tour (35 % le familier s'il est debout). `incoming(c)` : ce que chaque allié va perdre, Boucliers déduits.
- Essai : 3 combats (`WAVES`), `SCALE` par combat. Entre deux : +30 % de vie, familier K.-O. relevé à 50 %, et une face à choisir parmi 3 (`FORGE`) à poser sur une face d'un dé (`finish`, `forge`).
- Réglage : `TUNE = {hp: .55, dmg: 2.2}`. Joueur simulé (`botRun`, 400 parties) : 52 à 59 % de victoires avec un héros équipé, 46 % avec un héros neuf ; combats de 2,5 / 5 / 7 tours ; presque toutes les défaites au 3e combat.

## Écran
- Ennemis en rangée (image détourée, intention : dégâts × coups → cible, Garde, Poison), alliés en cartes (vie, Bouclier, prévision « −34 », « Protégé », « Tu meurs »), 5 dés, 2 boutons.
- Phase `roll` : toucher un dé le garde. Phase `use` : toucher un dé le choisit, les cibles permises sont encadrées ; une seule cible possible = joué tout de suite. « Annuler » revient d'un dé en arrière (pile `undo`, vidée à la fin du tour). « Fin du tour » demande confirmation s'il reste des dés jouables.

## Suite prévue
1. Retours du propriétaire sur l'étape 1.
2. Nouvelles Runes pensées pour ces règles (une trentaine pour commencer), dé propre à chaque classe, équipement.
3. Run complète (carte, boutique, événements), effets des ennemis (gel, poison sur le joueur, Boss), équilibrage, puis bascule : l'Arène remplace le combat du Donjon, et le raid suit.
