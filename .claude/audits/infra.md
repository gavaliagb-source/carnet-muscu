# Audit : Publication, tests, mises à jour, rapports de bugs

Fabrication, tests, mise en ligne, mises à jour sur les téléphones, rapports de bugs.
Comment c'est fait : `.claude/domaines/infra.md`.

## Fragile (à lire avant de toucher)
- `sw.js` : tout nouveau fichier JS doit être dans `FILES`, sinon l'appli casse hors ligne (vérifié par `tests/structure.test.js`).
- Une mise à jour ne s'installe que si le numéro monte : un retour en arrière a donc toujours un nouveau numéro.
- `firestore.rules` est publié dès qu'il arrive sur `main`, avant les tests de l'appli.
- GitHub Pages n'est pas prévu pour un site commercial : à revoir avant de vendre.

## Si ça casse
| Signe | Où regarder | Quoi faire |
|---|---|---|
| La mise à jour n'arrive pas | `checkUpdate`, `rlInstall`, GitHub Actions | `node scripts/en-ligne.js` |
| Vérification rouge | Le nom du test et son message sont dans `en-ligne.js` | Rien n'est publié tant que c'est rouge |
| Rapports de bugs vides | `bugSend`, règle `bugs` | Réglages, mode test allumé (`S.settings.lab`) : Rapports de bugs > Copier pour Claude |

## Trouvé par les audits
- 22 déc. 2026 : analyse automatique du code et ouverture de tous les écrans : rien de cassé.

<!-- mesure -->
## Ce que les tests vérifient (mesuré le 2026-12-22, refaire avec `node scripts/couverture.js`)
12 fonctions sur 22 tournent dans au moins un test d'écran (55 %). Tests à lancer d'abord : `tests/en-scan.js`, `tests/tour-browser.js`, `tests/ux-browser.js`, `tests/village-browser.js`, `tests/food-browser.js`.

Jamais lancées par un test d'écran (à vérifier à la main si on y touche, ou écrire le test) :
- `src/js/infra/bugs.js` : bugCatch, bugList, wearBody, hcStepsFill
- `src/js/infra/mises-a-jour.js` : updApply, updWoPrep, updWoSafe, updWoGo
- `runelift-config.js` : rogueSpeed, rogueMs
<!-- /mesure -->
