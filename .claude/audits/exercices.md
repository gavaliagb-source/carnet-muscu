# Audit : Bibliothèque d'exercices

La bibliothèque, le sélecteur, les fiches, les photos perso et les exercices créés par les joueurs.
Comment c'est fait : `.claude/domaines/exercices.md`.

## Fragile (à lire avant de toucher)
- Les consignes (`exos-fr.json`, `exos-en.json`) sont lues par position : même nombre et même ordre que `EXOS`, sinon toutes les consignes se décalent.
- Un exercice se reconnaît par `exerciseKey`, jamais par son nom affiché. `EX_IDS` donne le même numéro à tous les noms d'un exercice de la bibliothèque (français, anglais, alias) ; un nom inconnu garde son nom comme identité. Restent volontairement par nom : les règles qui lisent le texte (pompes, squat, groupes musculaires), les notes `S.exNotes`, les trophées de records (les médailles et le niveau en dépendent : fusionner ferait perdre des médailles).
- Exercice créé par le joueur (26 déc. 2026) : `cusOf(nom)` le trouve par son nom ou un ancien nom ; `c.k` = son identifiant (premier nom, ne change jamais), `c.al` = anciens noms. Renommer = `xsRenamed` (fiche de l'exercice, crayon) : ne jamais comparer `norm(c.name)` soi-même, passer par `cusOf`, `exerciseKey`, `exercisePreference`, `exerciseLabel`. Les séances finies gardent l'ancien nom écrit, l'affichage passe par `exerciseLabel`. Un étirement cherche sa photo sous tous ses noms (`stNames`, `stOwn`). Test : `tests/copie-seance-browser.js`.
- Une image remplacée garde l'ancienne en cache : changer le nom ou ajouter `?v=`.

## Si ça casse
| Signe | Où regarder | Quoi faire |
|---|---|---|
| Mauvaise consigne sous un exercice | Longueur des deux JSON contre `EXOS` | `loadTxt` refuse une longueur différente |
| Pas d'image | `exMediaImg`, `libEntry`, `imgOk` | `tests/exos-plus-browser.js` |
| Exercice partagé invisible | `exos-share.js`, règle `exos` de `firestore.rules` | `tests/exos-share-browser.js` |

## Trouvé par les audits
- 24 déc. 2026 : inventaire des comparaisons par nom. Passés à `exerciseKey` : quête « Bats ton record » (`quetes-titres.js`), plan de stagnation (`spGet`, `spCheck`), remplacements du Coach (`coachWoAdj`, `coachAdapt`, `coachSessEx`), détection du boss en séance, choix du boss. Test `tests/boss2-seance-browser.js` (noms liés).
- 22 déc. 2026 (12.289.0) : Non relu ligne par ligne (surtout des listes) ; robot et tests seulement. Corrigé : un exercice dont le nom contient un mot réservé (« constructor ») faisait planter la recherche.
- 22 déc. 2026 : analyse automatique du code et ouverture de tous les écrans : rien de cassé.

<!-- mesure -->
## Ce que les tests vérifient (mesuré le 2026-12-22, refaire avec `node scripts/couverture.js`)
84 fonctions sur 90 tournent dans au moins un test d'écran (93 %). Tests à lancer d'abord : `tests/exos-share-browser.js`, `tests/moderation-browser.js`, `tests/exercise-identity.js`, `tests/exos-plus-browser.js`, `tests/tous-ecrans-browser.js`.

Jamais lancées par un test d'écran (à vérifier à la main si on y touche, ou écrire le test) :
- `src/js/exercices/selecteur.js` : rdAddEx, rdPk, rdCatHtml
- `src/js/exercices/liste-exercices.js` : wgb
- `src/js/exercices/photos-videos.js` : exmPick
- `exos-share.js` : xsPhoto
<!-- /mesure -->
