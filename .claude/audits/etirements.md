# Audit : Étirements, minuteurs, chrono, méditation

Étirements guidés, étirement libre, intervalles, chronomètre, méditation. Tous continuent quand leur écran est fermé.
Comment c'est fait : `.claude/domaines/etirements.md`.

## Fragile (à lire avant de toucher)
- Quatre lecteurs indépendants : un nouveau doit être ajouté à `runBars` et `rbAct`, sinon il devient invisible quand on ferme l'écran.
- Les voix guidées et les ambiances sont de gros fichiers gardés hors ligne à part (`carnet-med`).
- `mkAudio` : ne jamais utiliser `<audio>` directement, sinon la musique du téléphone se coupe.

## Si ça casse
| Signe | Où regarder | Quoi faire |
|---|---|---|
| Pas de son en méditation | `Lofi`, `MedAmb`, volumes de `soundPanel` | `tests/meditation-audio-browser.js` |
| Minuteur en retard au retour dans l'appli | Le temps doit venir de l'heure, pas d'un compteur | `tests/intervals-browser.js` |
| Séance d'étirement non comptée | `stFinish`, `medFinish`, `actGrant` | `tests/stretch-player-browser.js` |

## Trouvé par les audits
- 22 déc. 2026 (12.289.0) : Lecteur guidé, intervalles, chronomètre, étirement libre et méditation relus. Corrigé : la durée comptait les pauses et les heures où l'appli était fermée ou endormie (`stSec`, `tmSec`, champ `off`) ; une méditation finie téléphone endormi durait toute la nuit (jamais plus que la durée choisie). Test : `durees-unites-browser`.
- 22 déc. 2026 : analyse automatique du code et ouverture de tous les écrans : rien de cassé.

<!-- mesure -->
## Ce que les tests vérifient (mesuré le 2026-12-22, refaire avec `node scripts/couverture.js`)
241 fonctions sur 272 tournent dans au moins un test d'écran (89 %). Tests à lancer d'abord : `tests/runbar-browser.js`, `tests/data-integrity.js`, `tests/stretch-video-browser.js`, `tests/music-shuffle-browser.js`, `tests/stretch-player-browser.js`.

Jamais lancées par un test d'écran (à vérifier à la main si on y touche, ou écrire le test) :
- `src/js/etirements/bip-ecran-allume.js` : beep
- `src/js/etirements/etirements.js` : wgBy, imgCheck, stExRefresh, stExPhoto, stExUrl, stExGo, stExEdit, vStretchSel
- `src/js/etirements/routine-ia.js` : openStAiOld, stAiPv
- `src/js/etirements/etirement-libre.js` : stFreeTimer
- `src/js/etirements/lecteur-guide.js` : Lofi
- `src/js/etirements/intervalles.js` : tmText
- `src/js/etirements/lecture-selection.js` : selXView, selHint, selCard, selXStart, selXEnd, selXBar, selXAll, selXDelete, selXSortables
- `src/js/etirements/meditation.js` : MedAmb, MedVoice, MedGuide
- `src/js/etirements/mes-meditations.js` : mdAuto, openMedEdit, mdDraw, medMy
- `src/js/etirements/meditation-seance.js` : medShow
<!-- /mesure -->
