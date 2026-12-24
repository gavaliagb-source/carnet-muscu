# Audit : Musculation (séances, routines)

La séance en cours, les séries, le repos, les routines, les supersets, la séance générée. C'est le cœur : une séance perdue est la pire panne possible.
Comment c'est fait : `.claude/domaines/musculation.md`.

## Fragile (à lire avant de toucher)
- La séance en cours est `S.active` : jamais effacée ailleurs que dans `finishWorkout` ou l'abandon confirmé.
- L'écran est redessiné sur place (`morphTo`) : une classe posée par script disparaît au dessin suivant.
- Le grand écran (Fold ouvert) a son propre panneau (`foldSide`, `foldAct`) : tout changement de la ligne d'une série doit y être refait. Il plantait avec un exercice « un côté à la fois » jusqu'à la 12.287.0.
- Fin d'une séance oubliée : `seance-oubliee.js` lit `s.ta` (heure de la série cochée). Une nouvelle façon de cocher une série doit aussi écrire `s.ta`. Un cardio en direct (`a.cl`) oublié n'est pas couvert. Test : `tests/seance-oubliee-browser.js`.
- Le calcul du repos existe aussi sur la montre : changer l'un sans l'autre les désaccorde.

## Si ça casse
| Signe | Où regarder | Quoi faire |
|---|---|---|
| Séance disparue après fermeture | `S.active`, `saveLocal` | `tests/data-integrity.js` |
| Le repos ne sonne pas | `startTimer`, `timerDone`, notifications (audit Android) | `tests/seance-browser.js` |
| Mauvais « Précédent » | `WC`, `wcGet`, `exerciseKey` | Vider hors séance ; `tests/exercise-identity.js` |
| Écran de séance figé ou mélangé | `morphTo` | `tests/seance-morph-browser.js` |

## Trouvé par les audits
- 22 déc. 2026 (12.289.0) : `seance.js`, `series.js`, fin de séance, routines, dossiers, horaire, supersets, express, focus relus. Corrigé : un calcul de récompense qui plante à la fin ne fait plus perdre ni doubler la séance (`finishWorkout` protège `finishWorkout0`) ; « Terminer » oublié : la séance finit 5 min après la dernière série cochée (`woEnd`) ; `addExercise`, `replaceExercise` et le menu d'une série ne plantent plus si la séance est finie entre-temps. Test : `carnet-abime-browser`.
- 22 déc. 2026 : séance sur grand écran (Fold ouvert) avec un exercice « un côté à la fois » : plantage (variable qui n'existait pas). Corrigé en 12.287.0, test `tests/tous-ecrans-browser.js`.

<!-- mesure -->
## Ce que les tests vérifient (mesuré le 2026-12-22, refaire avec `node scripts/couverture.js`)
159 fonctions sur 215 tournent dans au moins un test d'écran (74 %). Tests à lancer d'abord : `tests/workout-sets-browser.js`, `tests/tour-browser.js`, `tests/data-integrity.js`, `tests/seance-browser.js`, `tests/en-scan.js`.

Jamais lancées par un test d'écran (à vérifier à la main si on y touche, ou écrire le test) :
- `src/js/musculation/series.js` : bestFull, mkSets, newSSTag, incsFrom
- `src/js/musculation/seance.js` : flCalc, openFirstLoad, flDraw, setToRemove, star, compVoice
- `src/js/musculation/seance-generee.js` : openGen, genStart, frSessOf, frTrainAsk, frTrainSave, frTrainFrom, fvM
- `src/js/musculation/ecrans-principaux.js` : exKind, autoFailN, smartPlan
- `src/js/musculation/dossiers.js` : openFolderReo, inFolder, dropFolder, deleteFolder, selDelete
- `src/js/musculation/recuperation-disques-horaire.js` : openDeload
- `src/js/musculation/reorganiser-supersets.js` : openReorder, shiftOthers, shift, ssColor, openSSPicker, ssJoin
- `src/js/musculation/page-routine.js` : openRdExMenu, draftRoutine, openDraftText, applyDraftText, saveRoutineDraft
- `src/js/musculation/seance-express.js` : expressTo, est, capRest, capSets, pair, startExpressT, openExpress, startExpress
- `src/js/musculation/mode-focus.js` : focusOn
- `src/js/musculation/fin-seance-routines.js` : selHStart, selHEnd, selHBar, h2rLatest, h2rModal, h2rMake, h2rNames, h2rAuto, h2rApply, applyRoutineUpdate
<!-- /mesure -->
- Pliable fermé en pleine séance et affichage resté en deux colonnes : `foldSync()` dans `src/js/commun/ecran-deplie.js` (l'événement `resize` peut se perdre ; `VW` est une largeur gardée en mémoire). Test : `seance-browser.js`.
