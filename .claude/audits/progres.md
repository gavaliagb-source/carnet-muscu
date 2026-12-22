# Audit : Progrès et statistiques

Historique, records, calendrier, muscles, récupération, bilans.
Comment c'est fait : `.claude/domaines/progres.md`.

## Fragile (à lire avant de toucher)
- Calculs refaits sur tout l'historique : avec 1 000 séances, une boucle de trop se voit. Garder les résultats en mémoire (`RC`).
- Une séance passée modifiée doit recalculer les records.

## Si ça casse
| Signe | Où regarder | Quoi faire |
|---|---|---|
| Record faux | `computeRecords`, `exerciseKey`, conversion lb/kg | `tests/history-browser.js` |
| Muscle « fatigué » à tort | `recovery`, `exTired`, `recOf` | `tests/muscle-recovery-browser.js` |
| Page lente | `norm`, `exSessions` | Mesurer avec un gros historique |

## Trouvé par les audits
- 22 déc. 2026 (12.289.0) : Séance passée et prédiction relues ; graphiques et statistiques seulement par le robot et les tests. Corrigé : la distance maximum s'affichait toujours en km.
- 22 déc. 2026 : analyse automatique du code et ouverture de tous les écrans : rien de cassé.

<!-- mesure -->
## Ce que les tests vérifient (mesuré le 2026-12-22, refaire avec `node scripts/couverture.js`)
142 fonctions sur 165 tournent dans au moins un test d'écran (86 %). Tests à lancer d'abord : `tests/tour-browser.js`, `tests/en-scan.js`, `tests/tous-ecrans-browser.js`, `tests/profil-browser.js`, `tests/data-integrity.js`.

Jamais lancées par un test d'écran (à vérifier à la main si on y touche, ou écrire le test) :
- `src/js/progres/historique.js` : workoutText
- `src/js/progres/seance-passee.js` : openNewPast, createPast
- `src/js/progres/stagnation-records.js` : spMake, spDone, spW, spLine, spHtml, openStag, stagPrompt
- `src/js/progres/recuperation-musculaire.js` : lightStart
- `src/js/progres/records-image-seance.js` : cssv, shareImage, F, img, rr
- `src/js/progres/bilan-annee.js` : shareYearImage, F, yearText
- `src/js/progres/calendrier.js` : calLoadMore, calWatch
- `stats.js` : delta, nf
<!-- /mesure -->
