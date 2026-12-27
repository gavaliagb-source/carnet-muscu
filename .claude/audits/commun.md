# Audit : Socle commun (état, navigation, fenêtres, sons, icônes, vue Jour, boutons)

Ce dont tout le monde dépend : l'état `S`, la navigation, les fenêtres, les messages, les sons, les icônes, la vue Jour et le grand aiguillage des boutons (`onClickAct`).
Comment c'est fait : `.claude/domaines/commun.md`.

## Fragile (à lire avant de toucher)
- `jcCover` garde son résultat 2 s, avec une empreinte (historique, horaire, planning, programme) : une nouvelle source de séances faites ou prévues doit entrer dans cette empreinte, sinon Jour montre un état d'avant.
- `jcCover` et les jours passés (27 déc. 2026) : une séance « faite un jour où rien n'était prévu » suppose de savoir ce qui était prévu les jours passés de la semaine. Deux pannes en sont venues, restées deux jours en ligne (12.336.0) : en rotation, la séance du dernier jour d'entraînement de la semaine s'affichait « faite d'avance », sans Démarrer (on reconnaissait la rotation à ses jours à venir, et ce jour-là il n'y en a plus) ; et des étirements, un cardio ou une méditation prévus deux jours de suite : ceux de la veille, faits comme prévu, couvraient ceux du jour (`jcPlan` ne liste pas leur horaire passé). Toute règle qui compare « prévu » et « fait » se teste donc un dimanche, un dernier jour d'entraînement et le lendemain d'un jour prévu, l'horloge du test fixée (`tests/seance-avance-browser.js`). Un test qui dépend du jour où il est joué finit par rater un jour précis : `tests/muscu-browser.js` a bloqué toutes les publications le dimanche 27 déc. 2026 (heure universelle), et c'est lui qui a montré la première panne.
- `src/js/commun/evenements.js` : un bouton = un `case`. Deux `case` du même nom : le deuxième ne marche jamais (`scripts/analyse.js` le refuse).
- Vue Jour (26 déc. 2026) : les tests visent `.dyhero` (séance du jour), `.dyline`/`.dyalso`, `.dyfood`, et `.dyrow` seulement en « Modifier ». La légende de la bande utilise `.jcdl`, jamais `.jcd` : des tests comptent les `.jcd` (pastilles) dans `.jcstrip`. Une carte ajoutée à Jour par un autre domaine va dans `top`, `also` ou `low` de `vDay`, pas devant la séance du jour.
- `migrate()` tourne à chaque ouverture sur les données de tous les joueurs : une erreur ici empêche l'appli de s'ouvrir. Toujours tester avec une vieille sauvegarde.
- L'ordre de `src/ordre.txt` : un `const` lu au chargement avant sa ligne arrête tout le script (écran vide).

## Si ça casse
| Signe | Où regarder | Quoi faire |
|---|---|---|
| Écran vide à l'ouverture | Rapport de bug, puis `--ou` avec la ligne ; `migrate`, `render` | Retour en arrière tout de suite, réparer ensuite |
| Un bouton ne fait rien | `node scripts/build.js --ou nom-du-bouton` doit trouver un `case` ; sinon `tapKey` (2e toucher ignoré) | Ajouter le `case` |
| Une fenêtre reste bloquée | `modal`, `closeAll`, pile `modals` | `tests/tour-browser.js` ouvre toutes les fenêtres |
| Écran de jeu visible sans le mode Aventure | `GAME()` oublié | Entourer de `GAME()` |

## Trouvé par les audits
- 22 déc. 2026 (12.289.0) : `evenements.js` relu en entier (tous les boutons), plus navigation, fenêtres, rendu. Corrigé : trois actions écrites deux fois (la première gagne : les onglets Saison et Guildes des Classements ne répondaient pas) ; « Annuler » après une sauvegarde perdait de nouveau la séance rendue ; un carnet avec une seule ligne abîmée empêchait l'appli de s'ouvrir (`carnetRepare`, `reparation.js`, appelé par `migrate`) ; une erreur dans un bouton redessine l'écran. Tests : `carnet-abime-browser`, `onglets-browser`, `scripts/robot.js`.
- 22 déc. 2026 : analyse automatique du code et ouverture de tous les écrans : rien de cassé.

<!-- mesure -->
## Ce que les tests vérifient (mesuré le 2026-12-22, refaire avec `node scripts/couverture.js`)
138 fonctions sur 149 tournent dans au moins un test d'écran (93 %). Tests à lancer d'abord : `tests/data-integrity.js`, `tests/rf-browser.js`, `tests/stretch-video-browser.js`, `tests/fam-voice-browser.js`, `tests/food-browser.js`.

Jamais lancées par un test d'écran (à vérifier à la main si on y touche, ou écrire le test) :
- `src/js/commun/navigation.js` : onGV
- `src/js/commun/sons.js` : vib
- `src/js/commun/videos.js` : txtF
- `src/js/commun/iphone.js` : iosHint
- `src/js/commun/planning.js` : plItems, plOf, plName, openPlan, plDraw, plAct
- `src/js/commun/vue-jour.js` : dayPv
<!-- /mesure -->
