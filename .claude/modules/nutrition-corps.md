# Nutrition et corps

## Fichiers clés
- `index.html` « Mon plan nutrition : calories et macros selon ton profil et ton objectif » (`NUTRI`, `GOAL_PACE`, `GAIN_PACE`).
- `index.html` « Comme MacroFactor : poids tendance, dépense réelle, bilan de la semaine ».
- `index.html` « Corps », « Infos du corps (Profil) » : poids et mensurations (`S.body`, `MEAS`).
- `index.html` « Photos (profil et progrès) ».

## Points d'entrée
- `nutriPlan()` (calcul), `nutriCard(full)` (carte), vue `vBody`.
- La carte nutrition s'affiche dans le Profil (`vProfile`).

## Dépendances
- Profil : âge, taille, sexe, objectif (`profil-reglages.md`).
- Cardio : calories dépensées (`cardio-sante.md`).
- Sauvegarde : `S.body` et les photos de progrès (`sauvegarde-sync.md`).
- Héros : le poids de corps sert aux rangs par muscle (`progres-stats.md`).

## Tests
- `tests/ux-browser.js`, `tests/data-integrity.js`, `tests/en-scan.js`.

## Pièges
- Unités lb/kg : toujours passer par les conversions de « Séance ».
- Ce n'est pas un conseil médical : garder les textes prudents.
