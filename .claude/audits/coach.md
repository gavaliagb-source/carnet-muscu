# Audit : Coach IA, programmes, import vidéo

Le Coach IA (Gemini), les programmes, l'import vidéo, l'analyse de technique par la caméra.
Comment c'est fait : `.claude/domaines/coach.md`.

## Fragile (à lire avant de toucher)
- Programmes : les seuils de sécurité sont dans `coach-prog.js` (`check`) ET dans la consigne du coach (`coachSys`, fr et en) : les changer aux deux endroits. Ne jamais laisser `pgApply` passer un `danger`. Le calendrier de Jour et `weekPlan` lisent `S.coachProg` : un programme mal formé ne doit jamais casser Jour (tout est dans des `try`).
- IA 18+ : tout nouvel appel à l'IA doit passer par `gemAsk` (jamais `gemShared`/`gemOwn` directement), sinon il contourne la vérification d'âge. Un test qui appelle l'IA doit mettre `S.settings.aiOk = 1`, sinon il attend la fenêtre d'âge.
- Crise : ne jamais retirer la consigne de crise de `coachSys()` (fr et en) ni la carte `crisisCard`. Ajouter un mot à `CRISIS_RE` : vérifier qu'une phrase du gym (« cette séance m'a tué », « je vais mourir après ces squats ») ne déclenche pas la carte (`tests/crise-browser.js`).
- L'IA partagée a une limite commune à tous les joueurs : elle peut s'épuiser le jour de la sortie. Sans IA, l'appli doit continuer.
- Le coach ne change rien tout seul : chaque bloc `<<<TYPE` devient une carte à confirmer (`coachCard`, `coachDo`).
- La clé personnelle reste dans `localStorage` `rl-gem`, jamais dans `S`.

## Si ça casse
| Signe | Où regarder | Quoi faire |
|---|---|---|
| Le coach ne répond plus | `gemAsk`, `gemShared` (limite, App Check), console Firebase | Dire d'utiliser une clé perso ; tout le reste marche sans |
| Réponse affichée avec du code brut | `coachCard`, lecteurs de blocs dans `coach.js` | `tests/v2-browser.js`, `tests/quoi-manger-browser.js` |
| Import vidéo vide | `vidParse` | `tests/video-import.test.js` |
| Programme mal lu, semaines vides, sécurité qui laisse passer | `ProgRules.parse`/`check` (`coach-prog.js`), `pgRes` | `tests/coach-prog.test.js`, `tests/programme-objectif-browser.js` |
| Mauvaise séance du jour avec un programme | `pgDay`, `pgWeekPlan`, `pgToday` | `tests/programme-objectif-browser.js` |

## Trouvé par les audits
- 22 déc. 2026 (12.289.0) : Appels à l'IA, application des plans du Coach, programmes et import vidéo relus. 12 000 réponses d'IA abîmées au hasard passées dans tous les lecteurs (`node scripts/robot.js textes`) : rien ne plante, rien d'invalide n'entre dans le carnet. L'analyse de technique (`pose.js`) n'a pas été relue.
- 22 déc. 2026 : analyse automatique du code et ouverture de tous les écrans : rien de cassé.

<!-- mesure -->
## Ce que les tests vérifient (mesuré le 2026-12-22, refaire avec `node scripts/couverture.js`)
258 fonctions sur 286 tournent dans au moins un test d'écran (90 %). Tests à lancer d'abord : `tests/food-browser.js`, `tests/playstore-browser.js`, `tests/form-browser.js`, `tests/wobar-browser.js`, `tests/muscu-browser.js`.

Jamais lancées par un test d'écran (à vérifier à la main si on y touche, ou écrire le test) :
- `src/js/coach/format-texte.js` : freshPrompt, blobB64, shareOut, shareText, ownW, applyPaste, openEdit
- `src/js/coach/assistant-guide.js` : transferPrompt, aiGuide, aiGuideOld, aiGuideBody
- `src/js/coach/programmes.js` : openPrograms, addProgram
- `src/js/coach/import-video.js` : vidToRoutine
- `coach.js` : ver, gemWebNote, gemExtPaste, gemDlgGo, gemShow, aiSend, cNm, coachAdTarget, coachVidSum, names, bar
- `pose.js` : PoseRules, PoseDraw, PoseKit
<!-- /mesure -->
