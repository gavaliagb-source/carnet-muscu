# Jeu hebdomadaire et lore (dans index.html)

Code : `src/js/jeu-hebdo/`, `src/css/jeu-hebdo/` et les fichiers JS listés dans `src/domaines.json`. Dans ce texte, « `index.html` : … » veut dire « dans `src/` » (`node scripts/build.js --ou nom`). Audit, dépannage : `.claude/audits/jeu-hebdo.md`.

## État : Stable
Les changements récents, du plus neuf au plus vieux (garder 8 lignes au plus, le reste est dans `.claude/journal.md`) :
- 12.292.0 : cartes gravées des boss du mois (`cartes-boss.js`) : mur (`bcWall`, onglet Trophées), carte animée en WebGL (`bcOpen`, `bcPlay`, shader `bcFs`), gagnée à la victoire (`bossKill`) ; les 12 bannières `mb0` à `mb11` ont la même gravure. Suite prévue avec le propriétaire : piste du mois à points avec 3 boss et médaille au bout, défi de la semaine selon l'horaire, quête du jour adaptée, tri des anciens cosmétiques (attend son accord)
- 12.127.0 : quêtes au Tableau des quêtes du Monument (onglets Jour, Semaine, Mois) ; Donjon de la semaine, Boss du mois, bestiaire

## Points d'entrée (ancien index)
- `index.html` : `weekDungeon`, « Boss du mois », `vGQuests`, `vBestiary`

## 12.127.0 : audit du 15 décembre
- Quêtes = Tableau des quêtes du Monument (vue `gquests`, onglets Jour / Semaine / Mois, `S.settings.qTab`, action `q-tab`) : Jour = `questCard('day')` + quête de jeu ; Semaine = `dgLine(true)` + `eventCard()` ; Mois = `bossRow()` + lien vers le Bestiaire. La carte Guilde (`guildStrip`) est dans l'onglet Jour d'Entraînement et ouvre ce tableau. `gQuestSum` retiré.

À ne pas confondre avec le donjon roguelite (`donjon-roguelite.md`) : ici, tout se joue avec les vraies séances.

## Fichiers clés
- `index.html` « Système : quêtes, donjons, titres, armée des ombres » : `weekDungeon()`, `dgLine()`, `potDgCheck()`, `dgChest()`, `DG_ROOMS`.
- `index.html` « Boss du mois : battre ton 1RM estimé sur ton exercice principal » (`BOSSES`), images `boss/`.
- `index.html` « Événements (mode jeu) », « Événements » (`EVENTS`, `EV_START`).
- `index.html` « Armée des ombres », « Médailles ».
- `index.html` « Légendes : le monde, les classes et les boss », « Bestiaire », « Carte du donjon : 5 salles, un coffre au bout », « Boss dessinés ».
- Textes : `MENTOR`, `IT_LORE`, répliques des boss ; secrets (`secretGet()`).

## Points d'entrée
- Vues : `vGQuests`, `vBestiary`, `vBossLab`, `vShadows`, `vMedals`.

## Dépendances
- Musculation : chaque salle, quête ou boss se valide par une vraie séance.
- Économie : coffres mystère du donjon de la semaine, potions de donjon (`DG_POT`).
- Héros : titres, XP de quête.
- Notifications : résultats du donjon dans `vNotifs`.

## Tests
- `tests/ux.test.js`, `tests/ux-browser.js`, `tests/en-scan.js`.

## Pièges
- Noms de boss et créatures originaux ; aucun nom d'un autre jeu dans l'interface.
- Contenus cachés : jamais dans les notes de version.

## Quête de jeu (12.54.0)
- `gameQuest()` / `gqTick(kind, v)` dans `index.html` (`S.gq`, `GQ_LIST` : run, win, floor, raid) ; appelés par `endRun` (`rogue-ui.js`) et `r11Submit` (`guild.js`) ; 20 Or + 2 de chaque matériau ; affichée par `gQuestSum` et `vGQuests`.
