# Musculation (séances et routines)

Cœur de l'appli : carnet de séances façon Hevy. Tout est dans `index.html`.

## Fichiers clés
- `index.html` « Séance » : séance en cours (`S.active`), séries, charges, conversion lb/kg, RPE.
- `index.html` « Onglet Entraînement », « Page d'une routine », « Éditeur visuel de routine », « Dossiers » : routines (`S.routines`, `S.folders`).
- `index.html` « Minuteur », « Bip de fin de repos et écran allumé », « Chrono plein écran » : repos entre séries.
- `index.html` « Séance du jour générée selon la récupération », « Séance express », « Semaine de récupération (deload) ».
- `index.html` « Douleurs et blessures » : zones sensibles prises en compte pendant la séance.
- `index.html` « Calculateur de disques », « Superset avec n'importe quel exercice », « Mode focus pendant la séance », « Mode écran déplié ».
- `index.html` « Éditeur de séance passée », « Fin de séance : mettre la routine à jour? », « Séances passées → routines dans un dossier ».

## Points d'entrée
- Vues : `vTrain`, `vRoutines`, `vRoutineDetail`, `vRoutineEditor`, `vWorkout`, `vFocus`.
- Actions : `startWorkout`, `finishWorkout` (clôture, records, récompenses), boutons `data-act` → `onClickAct`.
- État : `S.active` (séance en cours), `S.history` (séances faites), `S.settings` (unité, repos, RPE).

## Dépendances
- Exercices : `exercices.md` (noms, alias, illustrations).
- Progrès : `S.history` nourrit stats, records, récupération (`progres-stats.md`).
- Jeu : `finishWorkout` paie XP, coffre, énergie de raid, Clé de donjon (voir « Ponts transversaux » de `CLAUDE.md`).
- Montre et écran verrouillé : `notifications-android.md`.

## Tests
- `tests/workout-polish.test.js`, `tests/workout-polish-browser.js` (repos, RPE, minuteur, 320 px).
- `tests/ux.test.js`, `tests/ux-browser.js` (parcours), `tests/data-integrity.js` (carnet sur deux appareils).
