# Bibliothèque d'exercices

## Fichiers clés
- `exos.js` : liste `EXOS` (id, nom, muscle principal, secondaires, équipement, média), chargée avant l'appli.
- `exos-fr.json`, `exos-en.json` : consignes de technique par exercice.
- `rd/` : illustrations WebP des exercices (422 fichiers).
- `index.html` « Bibliothèque d'exercices » : index (`LIBMAP`, `LIBBYNAME`), alias et identité (`ALIAS`, `EX_EQUIV`, `EX_IDS`, `EX_LABELS`), recherche (`EX_SEARCH_WORDS`).
- `index.html` « Sélecteur d'exercice (bibliothèque) », « Fiche exercice (animation) », « Exercices ».
- `index.html` « Mes photos et vidéos d'exercices » : médias personnels.

## Points d'entrée
- Vues : `vExList`, `vExDetail`, `vExProgress`.
- Traductions des noms : tables `MUS_FR`, `EQ_FR` et `T()`.

## Quel muscle travaille (12.149.1)
- Ne jamais comparer `recovery().f.delts` à un exercice : passer par `exTired(nom, L, recovery())` ou `musKeys` + `recOf` (clés `delts:front|side|rear`, libellé `musTN`). `f.delts` = la partie la plus fatiguée, seulement pour l'affichage du groupe.
- `deltHeads(nom, L)` classe d'après le nom affiché et celui de la bibliothèque ; `[]` = l'épaule ne fait que tenir.
- `MUS_MATCH` (dans `libId`) : nom inconnu → exercice aux mêmes muscles ; ne change jamais `exerciseKey`.
- Variantes (`coachAltEx`, `altExercises`) : même partie d'épaule. Étiquettes des fiches : `musChips`.
- Test : `tests/muscle-recovery-browser.js`.

## Dépendances
- Musculation : chaque série référence un exercice par son nom ; les alias regroupent historique, charges et records sans réécrire les séances.
- Sauvegarde : les médias personnels suivent la sauvegarde photo (`sauvegarde-sync.md`). Photo (`S.exerciseMedia`) et lien vidéo (`S.exYt`, `exYtSet`) sont rangés sous `exerciseKey`.
- Service worker : `exos.js` est dans la liste de cache de `sw.js`.

## Tests
- `tests/exercise-identity.js` (alias, Leg Curl), `tests/en-scan.js` (anglais), contrôle du catalogue et des WebP en CI.

## Pièges
- Ne pas renommer un exercice existant : passer par un alias.
- Images : WebP seulement, licence vérifiée (les images du jeu de données d'origine ont été retirées).
