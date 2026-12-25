# Audit : Publication, tests, mises à jour, rapports de bugs

Fabrication, tests, mise en ligne, mises à jour sur les téléphones, rapports de bugs.
Comment c'est fait : `.claude/domaines/infra.md`.

## Fragile (à lire avant de toucher)
- Tests avec l'horloge simulée de Playwright (heure fixée par le test) : `setTimeout` y rend parfois 0. L'écriture différée du carnet (`saveLocal`, 400 ms) n'est alors pas rattrapée quand la page se recharge, et le test perd tout ce qu'il a fait (jamais dans un vrai navigateur, où le numéro est toujours plus grand que 0). Un test qui recharge la page appelle d'abord `saveLocalNow()`.
- Le journal d'un flux GitHub est public (dépôt public), ses fichiers joints aussi pour tout compte GitHub. `scripts/effacer-compte.js` n'y écrit que des nombres : ne jamais y ajouter un identifiant, un courriel ou un nom, même pour déboguer. Toute nouvelle collection qui porte l'identifiant d'un joueur doit être ajoutée à cet outil ET à `delAccount`, avec une ligne dans `tests/effacer-compte-emulator.mjs`.
- Rapports d'erreur automatiques : ils ne partent que si `bugAuto()` (accord du joueur). Ne pas compter dessus pour savoir si une version casse chez tout le monde ; un test qui en a besoin appelle `diagAnswer(true)`.
- Règles Firestore : `rules.yml` joue `tests/rules-emulator.mjs` sur toute branche et ne publie (depuis `main`) que si tout passe. Une règle plus stricte n'arrive sur `main` qu'APRÈS la version de l'appli qui écrit ce qu'elle exige.
- `sw.js` : tout nouveau fichier JS doit être dans `FILES`, sinon l'appli casse hors ligne (vérifié par `tests/structure.test.js`).
- Une mise à jour ne s'installe que si le numéro monte : un retour en arrière a donc toujours un nouveau numéro.
- `firestore.rules` est publié dès qu'il arrive sur `main`, avant les tests de l'appli.
- GitHub Pages n'est pas prévu pour un site commercial : à revoir avant de vendre.

## Si ça casse
| Signe | Où regarder | Quoi faire |
|---|---|---|
| « No artifacts named github-pages » à la mise en ligne | GitHub ne voit pas encore le paquet juste envoyé (workflow de vérification) | attente de 15 s et 2e essai automatiques depuis le 24 déc. ; si ça échoue encore, pousser un commit vide sur `main` |
| La mise à jour n'arrive pas | `checkUpdate`, `rlInstall`, GitHub Actions | `node scripts/en-ligne.js` |
| Vérification rouge | Le nom du test et son message sont dans `en-ligne.js` | Rien n'est publié tant que c'est rouge |
| Un joueur ne peut pas envoyer son bug | `brSend`, règle `tickets` (5 par jour, 300 ko par capture) | `tests/signaler-bug-browser.js`, `tests/rules-emulator.mjs` |
| Secousse qui ne marche pas | `shkUse`, `shkFree`, `shkFeed` | Réglages > Aide ; `DeviceMotionEvent.requestPermission` existe aussi dans Chrome : ne jamais s'en servir pour reconnaître un iPhone |
| Rapports de bugs vides | `bugSend`, règle `bugs` | Réglages, mode test allumé (`S.settings.lab`) : Rapports de bugs > Copier pour Claude |

## Trouvé par les audits
- 25 déc. 2026 (audit externe) : une règle fautive partait en production même si ses vérifications échouaient (deux flux séparés) ; `private` acceptait n'importe quelle fiche ; champs sans limite dans `lb`, `guilds` et les fiches de membres. Reste côté propriétaire : remplacer la clé FIREBASE_SA, mot de passe de la clé Android hors du dépôt.
- 22 déc. 2026 (12.289.0) : `scripts/robot.js` ajouté : boutons au hasard, carnets abîmés, textes abîmés. `scripts/analyse.js` ne laisse plus passer une action écrite deux fois (la liste d'exceptions du 22 déc. cachait un vrai bogue : ne plus en faire).
- 22 déc. 2026 (12.288.0) : `sw.js`, `rlInstall`, mises à jour et `moderation.js` relus : rien à corriger.

<!-- mesure -->
## Ce que les tests vérifient (mesuré le 2026-12-22, refaire avec `node scripts/couverture.js`)
13 fonctions sur 22 tournent dans au moins un test d'écran (59 %). Tests à lancer d'abord : `tests/en-scan.js`, `tests/tour-browser.js`, `tests/tous-ecrans-browser.js`, `tests/ux-browser.js`, `tests/village-browser.js`.

Jamais lancées par un test d'écran (à vérifier à la main si on y touche, ou écrire le test) :
- `src/js/infra/bugs.js` : bugList, wearBody, hcStepsFill
- `src/js/infra/mises-a-jour.js` : updApply, updWoPrep, updWoSafe, updWoGo
- `runelift-config.js` : rogueSpeed, rogueMs
<!-- /mesure -->
- Sécurité (2026-12-23) : un futur abonnement Play doit être vérifié côté serveur (règles ou fonction), jamais par un champ de `S` ou un bouton caché ; un futur Storage doit limiter taille et type dans ses règles. Clé `github-regles` à remplacer par le propriétaire (voir STATUS).
