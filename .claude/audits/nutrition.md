# Audit : Nutrition et corps

Journal alimentaire, recherche d'aliments, scan, restos, import, plan nutrition, poids.
Comment c'est fait : `.claude/domaines/nutrition.md`.

## Fragile (à lire avant de toucher)
- Base commune (`foods`, `resto`, audit du 25 déc. 2026) : tout ce qui vient d'un autre joueur passe par `fdShMap` ou `restoShFor`, qui ramènent chaque valeur à son type et cachent les fiches signalées (`shHidden`). Ne jamais afficher une fiche lue sans passer par là. Les règles refusent une valeur qui n'est pas un nombre entre 0 et 100 000 et un mot de recherche de plus de 40 caractères : `fdShPut` et `restoShPut` coupent avant d'envoyer. La mémoire de 24 h (`shqGet`) garde des fiches déjà filtrées : la vider (`shqClear`) après tout envoi ou signalement.
- Open Food Facts refuse souvent la recherche par nom (503) : l'appli doit rester utilisable avec Santé Canada, les restos et Mes aliments.
- `foods-ca.json` et `restos.js` : valeurs officielles, jamais arrondies ni modifiées à la main.
- Une étiquette ou un repas lu par l'IA est une estimation : l'écran doit toujours laisser corriger.
- Raccourcis de l'appui long sur « Ajouter un aliment » (`raccourcis.js`, quatre ronds en rangée) : juste après un appui long, le téléphone envoie un clic à ce qui se trouve alors sous le doigt (le voile des raccourcis, ou un bouton de la fenêtre qu'un raccourci vient d'ouvrir). Ce clic-là est ignoré (`fdxSk`, 450 ms, clics « de confiance » seulement) : sans lui les raccourcis se referment tout seuls et un bouton peut partir par accident. La souris ne montre pas ce défaut : le test envoie de vrais touchers.
- La bande du bas est redessinée à chaque rendu : les raccourcis n'écoutent donc pas le bouton mais le document (`pointerdown`, `pointermove`, `pointerup`), et le bouton a « touch-action: none » pour que le doigt puisse glisser.
- Relâcher sans rond visé referme les raccourcis (demande du propriétaire) ; le clic fantôme qui suit tombe alors sur « Ajouter un aliment » et doit rester ignoré, sinon la liste des aliments s'ouvre. Seul un geste annulé par le téléphone (`pointercancel`, le doigt ne peut plus glisser) laisse les ronds ouverts, pour qu'on puisse en toucher un ou toucher à côté.
- Le bouton est large : les ronds ne dépendent pas de l'endroit où le doigt se pose (ils prennent la largeur de la bande, 384 px au plus autour du doigt sur un grand écran), et le rond allumé est celui de la colonne du doigt. Le premier rond est au-dessus du bouton de scan : on y va en biais.
- Pas du journal (`fdSteps`) : toujours demander la journée entière (`fdStepsRead`), jamais « de minuit à maintenant ». Health Connect partage chaque enregistrement selon la durée qui tombe dans la période demandée : couper la période coupe aussi les pas d'un bloc écrit pour toute la journée. Une seule source à la fois (`fdStepsBest`) : avec le module Android version 8, le nombre affiché est celui de la plus grande source prise seule, pas le total de Health Connect. Ne pas revenir au total : il compte presque deux fois quand une source écrit les pas du jour d'un seul bloc (Samsung Health, 0 h 00 à 23 h 59) et qu'une autre, placée avant elle dans la priorité du joueur, écrit par petits bouts (le téléphone) : 7 928 au lieu de 4 790 chez le propriétaire. Ne pas additionner les sources non plus. Avec un APK plus vieux (pas de « src »), le nombre reste le total de Health Connect et seul l'ordre des sources réglé par le joueur le corrige. Samsung Health écrit ses pas avec du retard : un petit écart avec l'appli de la montre est normal. Un écart qui reste se cherche dans les entrées « Pas » et dans « Priorité et sources de données » de Health Connect, sur le téléphone du joueur, avant de chercher dans le code.
- « Noter avec le coach », rangée « Repas » (`fdAiMeal`) : le repas est lu dans `fdAI.m` au moment d'ajouter (`fdAiOk`), pas au moment de toucher « Demander au coach ». C'est ce qui permet de le changer pendant que le coach regarde, seul moment possible quand la dictée de l'appli Android envoie tout de suite après la fenêtre du téléphone. L'action `fd-ai-m` ne doit rien redessiner : `fdAiDraw` effacerait le message en cours (« J'écoute… », « Le coach cherche… ») et la réponse collée d'une autre IA. Les raccourcis, eux, partent toujours du repas de l'heure (`fdMealNow`).
- Règle générale des champs (`src/css/commun/base.css`) : tout `input` prend 100 % de la largeur. Dans une rangée, le petit champ doit avoir sa largeur à lui, sinon il écrase son voisin : la quantité de la vérification d'un resto a caché le nom de l'article de 12.155.0 au 27 déc. 2026 (22 px), sans qu'un test le voie : les tests lisaient les valeurs, pas la place. Corrigé dans `src/css/nutrition/noter-coach.css` ; le test mesure maintenant les deux champs.
- Dictée : jamais vérifiée avec une vraie voix (ni dans un navigateur, ni dans l'appli Android). Le test joue une fausse reconnaissance vocale et un faux module RLVoice. Une écoute appartient à la fenêtre ouverte (`fdxOn`) : fermer la fenêtre ne doit rien écrire ni rien envoyer ensuite.

- 25 déc. 2026, suivi d'objectif par le coach (`src/js/coach/suivi-*.js`) : `nutriPlan` met le déficit en pause pendant une semaine de maintien (`ojPause`), `nAdjust` ne bouge plus seul pendant un suivi de poids, `fdTarget` remonte un objectif entré à la main pendant cette semaine-là, et `wGoalCard` laisse le conseil au bilan. Ces crochets sont dans des `try` : sans le suivi, rien ne change. Ne pas les retirer sans lire `.claude/audits/coach.md`.

- 26 déc. 2026, score du jour (`score-repas.js`) : `fdScore` est appelé par le Passe de saison (`trk0` → `fdGoodDays`, jusqu'à 31 jours) : il doit rester rapide (cache de 3 s par jour) et ne jamais lancer de lecture réseau pour un vieux jour (les pas ne sont lus que pour les 3 derniers jours). Changer les poids du score change les points du Passe déjà gagnés ce mois-ci. Les constantes `FS_*` sont en `var` : `trk0` peut tourner avant que le fichier soit lu.

- 26 déc. 2026, recettes de l'appli : `recettes.json` est fabriqué ; une recette se change dans `scripts/recettes/*.txt` puis `node scripts/build_recettes.js` (le test `recettes-base.test.js` refuse un fichier pas à jour). Changer un code de `ingredients.txt` change toutes les recettes qui l'utilisent. Une copie gardée dans Mes recettes ne suit plus la recette de base (c'est voulu : le joueur peut la modifier).

## Si ça casse
| Signe | Où regarder | Quoi faire |
|---|---|---|
| La recherche ne trouve rien | `offSearch` (réseau), `caSearch`, `fdShSearch` | `tests/cnf-browser.js`, `tests/food-browser.js` |
| Les raccourcis ne s'ouvrent pas, se referment tout seuls, ou « Ajouter un aliment » ouvre la liste après un appui long | `raccourcis.js` : écouteurs du document, `fdxSk` ; classe `add` du bouton dans `fdFab` | `tests/raccourcis-journal-browser.js` partie 11 bis (vrais touchers) |
| Le micro ne fait rien ou reste allumé | `fdxVoix` (module RLVoice : `fdxNat`), `fdxVoixWeb`, `fdxOn` ; appli Android : module absent d'un vieil APK → message « Mets à jour l'appli Android » | `tests/raccourcis-journal-browser.js` parties 9 à 11 et 14 |
| Les pas du journal ne sont pas ceux de la montre (plus bas, ou presque le double) | `fdStepsBest` (quelle source est gardée), `fdStepsRead` (période demandée), `fdSteps` (délai de 2 ou 10 minutes, relecture au retour dans l'appli), module RLHealth de la branche `android` (sa version : 8 pour le total par source) | `tests/pas-journal-browser.js` ; sur un vrai téléphone, comparer avec les entrées « Pas » et avec « Priorité et sources de données » de Health Connect : presque le double = deux sources additionnées, mettre l'appli de la montre en numéro 1 |
| Un aliment noté avec le coach tombe dans le mauvais repas, ou toucher un repas ne change rien | `fdAiMeal`, action `fd-ai-m` (`fdAct`, dans `coach.js`), `fdAiOk` (`fdAI.m`), repas de départ `fdMealNow` | `tests/noter-coach-repas-browser.js` |
| Le scan ne s'ouvre pas | `assets/lib/zxing.min.js`, permission caméra | Essayer sur un vrai téléphone |
| Totaux du jour faux | `fdSync`, `S.food.log` | `tests/food-browser.js` |

## Trouvé par les audits
- 25 déc. 2026 (audit externe) : le plan pouvait donner un déficit à une personne mineure ou à un poids déjà bas. `nFragile` (`src/js/nutrition/plan-nutrition.js`) garde le maintien, l'objectif « Perdre du gras » n'est plus offert (`wGoalOpen`), `needsKcal` suit la même règle. Test : `tests/audit-browser.js`.
- 22 déc. 2026 (12.289.0) : Plan nutrition, mesures et le cœur de `food.js` (journal, plan, portions, fiche, corrections) relus ; le reste de `food.js` et `food-import.js` seulement par le robot de textes. Corrigé : un poids impossible (0, négatif, 9999) était accepté et faussait calories et niveaux (`okKg`, 20 à 500 kg).
- 22 déc. 2026 : analyse automatique du code et ouverture de tous les écrans : rien de cassé.

<!-- mesure -->
## Ce que les tests vérifient (mesuré le 2026-12-22, refaire avec `node scripts/couverture.js`)
282 fonctions sur 345 tournent dans au moins un test d'écran (82 %). Tests à lancer d'abord : `tests/food-browser.js`, `tests/cnf-browser.js`, `tests/playstore-browser.js`, `tests/quoi-manger-browser.js`, `tests/tour-browser.js`.

Jamais lancées par un test d'écran (à vérifier à la main si on y touche, ou écrire le test) :
- `src/js/nutrition/corps.js` : bodyTab, goalPcts, fmtPace, goalDir, goalFit, recompCard, fmtR, WG_OPTS, wGoalOpen
- `src/js/nutrition/plan-nutrition.js` : nToday, bar, nLog
- `food.js` : setQ, fdPLive, fdFixScan, fdShFlag, fdManGet, restoShReport, fdFoodEdit, fdFoodEditOk, fdPhotoAdd, fdPhotoView, fdPhotoDel, fdClear, fdMtDel, fdRemOpen, fdRemOk, FD_FI_APPS, fdFiOpen, fdFiErr, fdFiAdd, fdFiRead, fdFiFrom, fdFiDraw, fdFiSet, fdFiOk, idOf, fdFiUndo, fdWp
- `food-import.js` : FoodImport, nrm, monOf, loc, date, orderOf, fixD, text, inflate, unzip, xml, xlsx, csv, mealer, byHour, toG, mg, table, addWater, outline, isO, flat, json, entry
<!-- /mesure -->
