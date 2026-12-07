# Jeu hebdomadaire et lore (dans index.html)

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
