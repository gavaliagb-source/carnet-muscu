# Progrès et statistiques

## Fichiers clés
- `index.html` « Historique », « Calendrier façon Hevy » : séances passées.
- `index.html` « Progrès », « Statistiques », « Graphique », « Comparer deux périodes », « Prédiction ».
- `index.html` « v5 : stagnation, records en direct, maximums, récupération… » : « Plan de relance », « Record en direct », « Tableau des maximums », « Récupération musculaire », « Records d'une séance », « Image de séance », « Médailles ».
- `index.html` « Rang par muscle : force… + volume des 8 dernières semaines » (`MR_MUS`, `MR_STD`).
- `index.html` « Bilan de l'année », « Grille d'activité de l'année ».
- Silhouettes : `MUSCLE_MAP_REGIONS`, `MUSCLE_MAP_OUTLINE`, `RECOVERY_COLORS`.

## Points d'entrée
- Vues : `vHistory`, `vHistAll`, `vHistList`, `vCalendar`, `vCal2`, `vCalYear`, `vProgress`, `vExProgress`, `vRecords`, `vVolume`, `vStats`, `vRadar`, `vBodyMap`, `vTopEx`, `vMonth`, `vRecovery`, `vMuscleRanks`, `vMedals`, `vCompare`, `vYear`.
- Records du jour : `hsPR()`.

## Dépendances
- Source unique : `S.history` (`musculation.md`).
- Héros : records et rangs paient XP, titres, coffres (`heros-progression.md`, `economie-boutique.md`).
- Donjon : un record du jour donne un bonus de run (`todayBonuses()`).
- Séance du jour générée : lit la récupération musculaire.

## Tests
- `tests/ux.test.js`, `tests/ux-browser.js`, `tests/data-integrity.js`.
