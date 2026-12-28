# Nutrition et corps

Code : `src/js/nutrition/`, `src/css/nutrition/` et les fichiers JS listés dans `src/domaines.json`. Dans ce texte, « `index.html` : … » veut dire « dans `src/` » (`node scripts/build.js --ou nom`). Audit, dépannage : `.claude/audits/nutrition.md`.

## État : À tester sur téléphone
Les changements récents, du plus neuf au plus vieux (garder 8 lignes au plus, le reste est dans `.claude/journal.md`) :
- 27 déc. 2026, 19 h 42 : **l'écart des pas est resté chez le propriétaire** après la mise à jour (journal 3 260, Samsung Health 4 771, appli en 12.358.3). Health Connect n'a que les pas de son téléphone ; la cause est dans les réglages de Samsung Health ou de Health Connect, pas dans la lecture ci-dessous (voir `STATUS.md`).
- 27 déc. 2026 (soir) : pas du journal (`fdSteps`, `fdStepsRead`, `food.js`). Le propriétaire voyait 2 661 pas à 18 h 11 quand Samsung Health en montrait 3 607. Deux défauts corrigés. (1) La lecture s'arrêtait à « maintenant » : Health Connect donne à chaque enregistrement la part de sa durée qui tombe dans la période demandée, donc des pas écrits d'un seul bloc pour toute la journée (Samsung Health peut le faire) ne revenaient qu'à 76 % à 18 h 11 (76 % de 3 512 = 2 661). La journée entière est maintenant demandée, jusqu'au minuit suivant (jours de 23 et 25 heures compris), avec repli sur « jusqu'à maintenant » si la lecture est refusée ; un jour à venir n'est plus lu. (2) Le journal resté ouvert gardait les pas de son dernier dessin : relecture au retour dans l'appli, et au plus toutes les 2 minutes pour aujourd'hui (10 pour un autre jour). Vérifié sur l'émulateur Android 14 : Health Connect accepte une fin dans l'avenir. La cause est connue ailleurs : chez Home Assistant (appli Android, problème 5286), un utilisateur a constaté que Samsung Health range les pas du jour dans une seule entrée de 0 h 00 à 23 h 59 qu'il met à jour, et que l'appli n'en affichait qu'une part selon l'heure. PAS vérifié sur le téléphone du propriétaire. Ce qui reste et qu'aucune appli ne corrige : Samsung Health n'écrit dans Health Connect qu'après s'être synchronisé avec la montre (surtout quand on l'ouvre) ; un petit écart passager est normal, il disparaît au retour dans Runelift. Même cause dans `hcStepsFill` (distance du tapis) : voir l'audit `android`. Test `tests/pas-journal-browser.js`.
- 27 déc. 2026 : « Noter avec le coach » montre le repas et le laisse choisir (question du propriétaire : un raccourci, ou « Photo ou texte », prenait le repas de l'heure, `fdMealNow`, sans le montrer). Rangée « Repas » `fdAiMeal` (`food.js`, `#fdaim`) juste au-dessus du bouton : sur le formulaire (sorte « Repas » seulement : l'étiquette choisit son repas à la portion, une recette n'en a pas), sur la vérification d'un resto et sur la question de portion. Action `fd-ai-m` (`fdAct`, `coach.js`) : change `fdAI.m` sans rien redessiner. `fdAiOk` lit `fdAI.m` au moment d'ajouter : le repas se change donc encore pendant la dictée et pendant que le coach regarde. Le message d'ajout dit le repas (« 2 aliments ajoutés · Souper »). `src/css/nutrition/noter-coach.css` : zone de texte d'un repas à 132 px au lieu de 200 (le bouton « Demander au coach » reste à la même hauteur), et, corrigé au passage, le nom d'un article de resto sur l'écran de vérification (la quantité prenait toute la largeur depuis 12.155.0, le nom n'avait que 22 px). Test `tests/noter-coach-repas-browser.js`.
- 27 déc. 2026 : dictée et raccourcis de l'appui long (demandes du propriétaire), `src/js/nutrition/raccourcis.js`, `src/css/nutrition/raccourcis.css`, test `tests/raccourcis-journal-browser.js`. Bande du bas (`fdFab`, `food.js`) : « Ajouter un aliment » en grand ; un toucher = `fd-add` comme avant, un appui long (380 ms) fait apparaître quatre ronds en rangée au-dessus du bouton (`fdxOuvre`, `FDX_IT` de gauche à droite : Dicter, Photo, Scanner, Calories) ; on glisse et on relâche (`fdxVise` : le rond de la colonne du doigt dès qu'il sort du bouton par le haut) ; relâcher sans rond visé referme tout (demande du propriétaire) ; `fdxGo` lance le raccourci. D'abord sorti (12.355.0) avec un bouton plus petit à droite et un éventail : le propriétaire a préféré le bouton en grand et les ronds en rangée le même jour (son dessin). Micro dans « Noter avec le coach » (`fdxMic`, posé par `fdAiDraw`) : `fdxVoix` essaie le module natif RLVoice de l'appli Android, puis la reconnaissance vocale du navigateur (`fdxVoixWeb`), puis le clavier (`fdxClavier`) ; les mots s'ajoutent au texte (`fdxJoin`) ; lancée par un raccourci, la dictée envoie au coach dès la fin (`fdAiGo`). Astuce montrée quatre fois au plus (`fdxTip`, clé `rl-fdx` de l'appareil). Boutons `fdx-…` → `fdxAct`. Rien de neuf dans `S`
- 27 déc. 2026 : préparer une journée (demande du propriétaire) : les aliments prévus se choisissent comme les notés. `fdSelAll(d)` = noté + prévu, `fdSelPl(d, ids)` = ceux qui sont seulement prévus ; `fdPlRow(e, sel)` et `fdPlBlock(d, m, sel)` les dessinent à cocher (`fdEntRow(e, sel, 1)` écrit « Prévu · ») ; appui long sur une ligne `fd-pled` ; menu d'un jour qui n'a que du prévu : « Choisir des aliments ». Déplacer (`fdMvGo`, glisser `fdDragEnd`) : le prévu reste prévu, sauf vers un jour passé où il devient noté ; copier (`fdCopyTo(src, from, pls)`, `fdCpGo`) : un prévu copié vers aujourd'hui reste prévu ; retirer : `fd-sel-del` ; « Annuler » remet aussi le plan (`fdUndo.pl`, seulement si le plan de repas est activé). « Recette » est grisé dès qu'un aliment seulement prévu est choisi. La tuile « À la main » s'appelle « Créer un aliment » (même chemin : code-barres d'abord). Test `tests/journee-preparee-browser.js`.
- 26 déc. 2026 : 300 recettes de l'appli (demande du propriétaire : protéinées, d'avance, rapides, collations et desserts ; fiche complète). Sources `scripts/recettes/ingredients.txt` (alias → code Santé Canada `k:`, aliment de base `g:` ou `0` pour épices) et `scripts/recettes/recettes-*.txt` ; `node scripts/build_recettes.js` fabrique `recettes.json` (refuse un ingrédient inconnu, des kcal hors 60-1100 par portion, des macros incohérentes, une recette d'avance de moins de 4 portions ; « protéinée » et « rapide » calculés). Écran `src/js/nutrition/recettes-base.js` : vue `foodrec` (tuile Recettes du journal), filtres, recherche, fiche `#rqsheet` (portions, ingrédients mis à l'échelle, étapes), `rq-day` et `rq-keep` copient dans Mes recettes (`sid: 'b:<id>'`, une copie par nombre de portions), `rq-shop` ajoute à l'épicerie. Actions `rq-*` (le préfixe `rb-` est pris par l'écran déplié). Tests `tests/recettes-base.test.js`, `tests/recettes-base-browser.js`.
- 26 déc. 2026 : idées prises dans FormaFlow (demande du propriétaire, tout choisi). Règles pures `food-score.js` (`FoodScore.day/meal/steps/frac`, test `tests/food-score.test.js`) ; écran `src/js/nutrition/score-repas.js` : score du jour sur 100 (`fdScore`, carte `fdScoreCard`, fiche `fdScoreOpen` : manger 30, protéines 25, qualité 20, bouger 25 ; aujourd'hui ramené à l'heure), note de chaque repas (`fdMealScore`, `fdMealChip`, `fsMealOpen`), familier sur l'anneau (`fdFamLine`, si un familier est éclos), récompenses (`fdPayMeals` 3 Or par repas, `fdPayWeigh` 5 Or par pesée et 40 Or par palier de 1 kg ou 2 lb sur le poids tendance, `fdPayScore` 20 XP pour une journée d'hier à 80+), Passe de saison (`fdGoodDays` : 15 points par journée à 70+, depuis le 26 déc.), Progrès (`fdProgOpen` : 14 jours, chemin de poids, régularité, variété, aliments les plus notés). Option `day` de `FD_OPT`. Actions `fs-*`. Test `tests/score-jour-browser.js`.
- Audit du 25 déc. 2026 (S7, P7) : base commune d'aliments et de restos. Une fiche est cachée pour tous à 2 signalements de joueurs différents (`SH_RP_HIDE`, `shHidden`), et tout de suite pour celui qui signale ; l'auteur qui réenregistre sa fiche sans changer les valeurs garde les signalements (`fdShPut`, `restoShPut`) ; la source d'un resto écrite par un autre joueur n'est montrée que si c'est un nom de site (`shSite`) ; un mot déjà cherché n'est pas relu pendant 24 h (`shqGet`, `shqSet`, `shqClear`, mémoire `rl-fdq` et `rl-rsq` sur l'appareil). Règles : valeurs et mots bornés, la modération peut retirer une fiche ou la remettre en service (pour l'instant depuis la console Firebase : pas d'écran dans l'appli).
- 24 déc. 2026 : envoyer une recette ou un repas à un ami (demande du propriétaire), `src/js/nutrition/partage-repas.js` : sortes de partage `c` et `m`, envoi `fdShRec`/`fdShMeal`, réception `fdRxOpen` (garder, ou noter aujourd'hui avec sa portion), préparation `r.st` et photo `r.ph` d'une recette, étapes lues par l'IA (ligne `ETAPE:`). Test `tests/partage-repas-browser.js`.
- 24 déc. 2026 : cuisiner d'avance (demande du propriétaire), `src/js/nutrition/recettes.js` : aliments cochés → « Recette » (`fdRecFromSel`), la portion remplace les ingrédients (`fdRecSwap`, avec « Annuler »), poids cuit `r.w` → recette au poids (`fdRecFood`, entrées `cw`), reste de la batch `fdRecLeft` recalculé du journal depuis `r.b`. Test `tests/recette-batch-browser.js`.
- 23 déc. 2026 : choisir plusieurs aliments refait (demande du propriétaire) : `fdSelBar` en haut à la place de la date (« Annuler » écrit), `fdSelAct` = `#fdact` en bas à la place du menu, hors de `#app` et sous les fenêtres. `src/css/nutrition/selection.css`, `tests/sticky-browser.js`.
- 12.274.0 : « Remplacer par un autre produit » dans la fiche d’un aliment noté (`fd-rep` → `fdCtx.rep`, même repas, jour et grammes) ; « Ce produit n’a pas de code-barres » (`#fdmnb`, identifiant `nb…`) ; base commune cherchée par le nom (`fdShSearch`, champ `q`, section « Partagés par les joueurs »)
- 12.266.0 : « Copier vers… » coche Aujourd’hui d’avance (`fdCopyTo`)
- 12.199.0 : plan de repas = option `plan` de `FD_OPT` (activée), `fdPlOn()`
- 12.198.0 : jour à venir = prévu par tous les chemins (`fdPush`, `fdCopy`, `fdMvGo`, `fdImpOk`) et anciens aliments notés d'avance passés en prévus (`fdCatch`)
- 12.193.0 : plan de repas (`S.food.plan[jour]`, `fdPlan`, `fdPlanSet`, `fdPlEat`, `fdPlBlock`, `fdPlLine` ; jour à venir = prévu, copie comprise ; coach `PREVU`, `COACH_Q.fdpl`)
- 12.187.0 : barre de sélection collée sous l'en-tête réel (`--hdh`), test `sticky-browser`
- 12.175.0 : « Quoi manger » refait en repas complets (`FD_IDEA`, `fdIdeas`, filtres, `S.settings.fdEx`, gâteries à part)
- 12.173.0 : produits Open Food Facts cherchés sur demande seulement (`fd-off`, `fdOffHtml`), 3 essais, message clair
- 12.172.0 : 5 893 aliments de Santé Canada hors ligne (`foods-ca.json`, `caLoad`, `caSearch`, ids `k:<code>`), aussi lus par le Coach
- 12.170.0 : mesures perso (`S.settings.meas`, `measAll`, `measOpen`)
- 12.169.0 : tendances `fdTrend` (7/30/90 j), unités oz/lb/oz liq./tasse (`fdUnits`), boutons flottants réduits au défilement, repas → Health Connect (`hcNutQueue`/`hcNutFlush`, `S.settings.hcNut`, APK ver 7 `saveNutrition`), mentions Play Store (ODbL, avis médical, confidentialité)
- 12.167.0 : liste d'épicerie (rayons `FD_AISLE`/`fdAisle`, fiche `fdShEd`, glisser = supprimer, Annuler `fdShUndo`, menu `fdShMenu` : envoyer, copier, vider ; quantités additionnées)
- 12.156.0 : tour de l'IA : outil `chercher_aliment` et cartes REPAS du Coach sur les menus officiels, `RESTO_MOD` (mot qui change l'article = pas reconnu), quantité par ligne des captures, attente 3 s, noms « le coach »
- 12.155.0 : menus des restos `restos.js` (`RESTO_IT` vérifiés, `restoFind` sans IA), base partagée Firestore `resto` (`restoShFor`, `restoShPut`, signalement), capture de fiche officielle (`fdAiCap`), section Restaurants de la recherche
- 12.154.0 : un article de menu = une ligne au format exact (règle `BR`), écran de vérification `fdAI.chk` (`fdAiChkOk`, source verte ou estimation orange, `fd-ai-lnk`), lien d'un repas lu, `U` = corrigé à la main
- 12.153.0 : resto ou marque nommé → recherche web d'abord (`FD_BRAND`, ligne `SOURCE:`, `gemLast.used`), champ `site` (vert) ou `est` (orange)
- 12.152.0 : barre Annuler 5 s ou glissée (`fdUndoArm`, `fdUndoOut`), « Aujourd'hui » dans le calendrier, points des jours notés (`data-dots="food"`)
- 12.130.0 : appui long = sélection, glisser vers un autre repas, déplacer vers un autre jour, sélection dans l'écran d'un repas (`fdLpFire`, `fdDragMove`, `fdDragEnd`, `fdMoveAsk`/`fdMvGo`)
- 12.129.0 : corriger les valeurs d'un aliment partout (`fdFixOpen`, `fdFixApply`, `fdManual(…, ed)`, `fdFixScan`)
- 12.127.0 : code du journal dans `food.js` ; aliments partagés par consensus (proposition `alt`, remplacée quand un autre joueur entre les mêmes valeurs ; signalée = cachée)
- 12.124.0 : option `nd` « Report au lendemain » dans `fdGoalFor` (écart d'hier ±25 %, exclusive avec `wk`)
- 12.119.0 : créer un aliment = code-barres d'abord (`fdMakeStart`, `fdScanMk`), partage seulement avec code + poids
- 12.118.0 : import par captures d'une autre appli (`fdImpOpen`, `fdImpParse`, `fdImpMatch`, drapeau `est` = macros estimées)
- 12.117.0 : étiquette en photo lue par l'IA (`fdLabRead`, `fdLabParse`, `fdManual(make, code, pre)`), base commune `foods/{code}` (`fdShGet` après Open Food Facts, `fdShPut`, `fdShReport`, option `share`)
- 12.113.0 : options au choix `S.settings.fdOpt` (`fdO`, `fdOptOpen`), noter avec son IA (`fdAiOpen`, `fdAiParse` : repas, étiquette, recette), objectif du jour `fdGoalFor` (cycle entraînement `cyc`, budget de la semaine `wk`), objectifs par repas `S.settings.fdMg`, série `fdStreak`, constats `fdInsights`, suggestions `fdSugOpen`, 13 nutriments `FD_NUT` + Nutri-Score/NOVA, épicerie `S.food.shop` (vue `foodshop`), jeûne `S.food.fast`, rappels par repas (`fdRemPlan`)
- 12.112.1 : boutons fixes `#fdfab` cachés quand une fenêtre est ouverte (`modal`/`closeModal`)
- 12.112.0 : scan ZXing (iPhone) + photo du code + permission caméra de l'APK, écran d'un repas `vFoodMeal` (vue `foodm`), Mes aliments `vFoodMine`, favoris, recettes `S.food.rec`, types de repas `S.food.mt` (`FDM`), onglets et multi-ajout, habitudes `mc`, dernière portion `lq`, objectifs à la main `S.settings.fdGoal`, eau en ml `S.food.wm`/`wc`, note `S.food.note`, photos `S.food.ph`, rappel `S.settings.fdRem`, CSV, glisser = jour
- 12.111.0 : journal façon MyNetDiary (anneau Reste `fdDash`, eau `S.food.w`, fibres/sucres/sodium), copier vers plusieurs jours (`fdCopyTo`, planifier), sélection multiple, repas enregistrés `S.food.meals`, ajout rapide, fusion aliment par aliment (`cbListKey`)
- 12.110.0 : journal alimentaire (`S.food`, `vFood`, `foodDayCard`, Open Food Facts, scan, `fdSync` → `S.body`) ; Plan calories et macros, poids tendance

## Points d'entrée (ancien index)
- `food.js` (journal alimentaire, depuis 12.127.0), `restos.js` (menus des restos, 12.155.0), `foods-ca.json` (Santé Canada, 12.172.0) ; `index.html` : `nutriPlan`, `nutriCard`, `vBody`

## 12.170.0 : mesures perso
- `S.settings.meas` = `[{k, n, u}]` (12 au plus ; `u` vide = cm ou po), valeurs dans `S.body[].m[k]` ; lire avec `measAll()` (jamais `MEAS` seul). Retirer une mesure garde ses valeurs. Actions `meas-open|add|del`.

## 12.127.0 : audit du 15 décembre
- Code du journal alimentaire sorti de `index.html` dans `food.js` (chargé avant le grand script, `'use strict'` ; à son chargement il ne touche à rien de `index.html`).
- Base commune `foods/{code}` par consensus : l'auteur seul réécrit ; un autre joueur propose `alt` ; la proposition remplace la fiche quand un 3e joueur entre les mêmes valeurs (k, p, c, f à 3 % près côté appli ; `g`, `u`, `per` identiques côté règles : l'appli recopie `alt`). Un signalement cache la fiche (`fdShMap`).

## Fichiers clés
- `index.html` « Mon plan nutrition : calories et macros selon ton profil et ton objectif » (`NUTRI`, `GOAL_PACE`, `GAIN_PACE`).
- `index.html` « Comme MacroFactor : poids tendance, dépense réelle, bilan de la semaine ».
- `index.html` « Corps », « Infos du corps (Profil) » : poids et mensurations (`S.body`, `MEAS`).
- `index.html` « Photos (profil et progrès) ».

## Points d'entrée
- `nutriPlan()` (calcul), `nutriCard(full)` (carte), vue `vBody`.
- La carte nutrition s'affiche dans le Profil (`vProfile`).

## Dépendances
- Profil : âge, taille, sexe, objectif (`profil.md`).
- Cardio : calories dépensées (`cardio.md`).
- Sauvegarde : `S.body` et les photos de progrès (`synchro.md`).
- Héros : le poids de corps sert aux rangs par muscle (`progres.md`).

## Tests
- `tests/ux-browser.js`, `tests/data-integrity.js`, `tests/en-scan.js`.

## Pièges
- Unités lb/kg : toujours passer par les conversions de « Séance ».
- Ce n'est pas un conseil médical : garder les textes prudents.

## Journal alimentaire (12.110.0)
- Données : `S.food.log['AAAA-MM-JJ']` = entrées `{id, m (0 déjeuner, 1 dîner, 2 souper, 3 collations), n, b, ref, per {k,p,c,f} pour 100 g, q, ul, ug}` ; `S.food.mine` = Mes aliments (récents, 200 max, `man: 1` = entré à la main, en portions seulement).
- Sources : `FD_GEN` (≈100 aliments de base, valeurs moyennes pour 100 g), Open Food Facts (`offSearch` : cgi/search.pl, `offCode` : api/v2/product, sans clé), à la main (`fdManual`).
- Écrans : carte `foodDayCard` dans `vDay` ; vue `food` (`vFood`, `stack` porte `d`) ; vue `foodh` (`vFoodHist`) ; section de Profil `food` (`foodProfileCard`). Ajout `fdAdd` → `fdPortion` → `fdSave` ; scan `fdScan` (BarcodeDetector, sinon code tapé ; l'APK Android doit avoir la permission caméra).
- `fdSync(jour)` : total → `S.body` (`e.n.kcal`, `e.n.prot`, `e.n.j = 1` ; retiré si la journée est vidée) ; jeu `giveXp`/`giveGold` ('food', jour) à 3 aliments, aujourd'hui seulement.
- Classes CSS du journal : préfixe `fj…` (`fd…` est pris par le panneau Focus).

## Journal alimentaire 2 (12.111.0)
- Écran du jour : `fdDash` (anneau « Reste », repas autour, barres macros reste/dépassé, `fjmic` fibres/sucres/sodium si connus) ; calendrier `input[data-fdd]` (écouteur `change` global) ; menus `fdDayMenu`, `fdMealMenu`.
- `per` peut avoir `fi`, `su` (g) et `na` (mg) pour 100 g (`offMic`, champs facultatifs de `fdManual`). `fdSum` compte aussi combien d'aliments les donnent (`fin`, `sun`, `nan`).
- Eau : `S.food.w[jour]` = verres de 250 ml ; objectif `fdWGoal` (eau du plan × 4).
- Copier : `fdCopyTo(entrées, de)` → repas cible + plusieurs jours (passés ou futurs). Sélection : `c.sel` dans la pile de la vue `food`, barre `fdSelBar`. Retirer garde `fdUndo` (bouton Annuler de la vue).
- Repas enregistrés : `S.food.meals = [{id, n, it, last}]` (100 max), section « Mes repas » de `fdDraw`, `fdMealOpen`.
- Ajout rapide : entrée `ref: 'q'`, `qa: 1`, `q: 1`, `ug: 100`.
- Jour futur : `fdSync` n'écrit pas `S.body` ; `fdCatch` (dans `vFood` et `foodDayCard`) le fait le jour venu, sans XP ni Or.
- Synchro : `cbListKey` fusionne `food.log.<jour>`, `food.mine`, `food.meals` par `id` ; `food.w.*` dans `CB_HIGHEST`.
- Test : `tests/food-browser.js`.

## Journal alimentaire 3 (12.112.0)
- Scan : `BarcodeDetector` si offert, sinon ZXing chargé à la demande (`assets/lib/zxing.min.js`, `fdZx`, `fdZxRead`) ; photo du code `fdCodePhoto` ; l'APK a la permission `CAMERA` (branche `android`, `patch_android.py`).
- Vues : `foodm` (`vFoodMeal`, `c.d` + `c.m`), `foodmine` (`vFoodMine`, onglets `c.t` a/m/c/t). Boutons fixes : `fdFab(c)` (ajoutés à `body` par `afterRender`).
- Données : `S.food.rec` (recettes `{id, n, srv, it, keep}`), `S.food.mt` (noms des types de repas après les 4 de base ; supprimer décale les `m`), `S.food.note`, `S.food.ph[jour][m]` (ids de photos, IndexedDB + sauvegarde des photos), `S.food.wm` (eau en ml ; l'ancien `w` = verres de 250 ml est encore lu), `S.food.wc` (`ml`, `goal`). Mes aliments : `fav`, `mc` (compte par repas), `lq` (dernière portion).
- Réglages : `S.settings.fdGoal` (`on`, `kcal`, `mode` g ou %, `p`, `c`, `f`) lu par `fdTarget` (seulement le journal) ; `S.settings.fdRem` (`on`, `h`) → `remindSync` (`plan.fd`), `sw.js` `foodRemind`, `RLBgWorker.foodCheck`.
- Test : `tests/food-browser.js` (écran d'un repas, favoris, multi-ajout, recette, types, objectifs, eau, note, glisser, scan d'une photo par ZXing, CSV).

## Journal alimentaire 4 (12.113.0) : options au choix
- `S.settings.fdOpt` (`FD_OPT` = défauts : `streak`, `ins`, `micro`, `score`, `src`, `sug` activés ; `wk`, `cyc`, `mgoal`, `fast` éteints) ; lire avec `fdO(k)` ; fenêtre `fdOptOpen`. Toute nouvelle fonction facultative passe par là.
- Objectif : les écrans du jour lisent `fdGoalFor(d)` (cycle `fdCyc` puis budget de la semaine, détail dans `n.fx`) ; la semaine et l'historique gardent `fdTarget()`.
- IA du joueur : `fdAiOpen(kind, d, m)`, `fdAiPrompt`, `fdAiParse(txt, kind)` (étiquette : 11 colonnes avec le poids de la portion), `fdAiOk`. Aucun appel réseau : copier, coller.
- Nutriments : `FD_NUT` (clé, fr, en, unité, référence) ; `FD_LIM` = plafonds. Produit : `ns` (Nutri-Score), `nova` ; entrée : `ns`, `nv`.
- `S.food.shop` (`{id, n, q, done, g}` ; `g` = généré), `S.food.fast` (`{p, t0, log}`), `S.settings.fdMg` (% par repas), `S.settings.fdRem.mh` (heure par repas 0 à 2).
- Rappels : `fdRemPlan(can)` construit `plan.fd` (`h: 99` si le rappel général est éteint, `ms`, `day`, `mb`).

## Étiquette en photo et base commune d'aliments (12.117.0)
- 12.274.0 : produits sans code-barres (case `#fdmnb` de `fdManual`) partagés sous un identifiant `nb<lettres>` ; chaque fiche partagée porte `q` (mots du nom et de la marque, `restoWords`, 10 au plus) ; `fdShSearch` (appelé par `fdResto` après 600 ms) fait une seule requête `array-contains` sur le mot le plus long, `limit(10)`, gardée par mot dans `fdShQC` ; règle `foods` : `list` limitée à 10, identifiant `^nb[a-z0-9]{8,24}$` permis. Remplacer un aliment noté : bouton `fd-rep` de `fdPortion` (journal ou plan) → `fdAdd` avec `fdCtx.rep = {d, id, m, pl, gr}` ; `fdPush` met le produit choisi à la place (même id, même repas) ; `gr` = grammes de l'ancienne ligne, repris si le nouveau produit se compte en grammes.
- `fdManual(make, code, pre)` : bouton photo (`data-fdlab` → `fdLabRead` → Gemini → `fdLabParse` → `fdManFill`). Avec un poids de portion, l'aliment est gardé pour 100 g (pas `man`) ; sans poids, ancien modèle `man` (valeurs par portion).
- Base commune : Firestore `foods/{code}` ; ordre au scan : Mes aliments → Open Food Facts → `fdShGet` (1 lecture, jamais de liste) → fiche à la main. Aliment venu de la base : `id` `s:<code>`, drapeau `sh` (bouton Signaler dans `fdPortion`).
- Partage seulement si code-barres + poids + case cochée + option `share`. Jamais de recherche par nom dans Firestore (plan Spark).
- Coach : bloc `<<<ALIMENT` (même ligne que `fdLabPrompt`) → `fdManual(true, '', o)`.

## Import par captures d'une autre appli (12.118.0)
- `fdImpOpen(d)` → captures (`fdIm.imgs`, 6 max) → `fdImpGo` (Gemini) → `fdImpParse` → `fdImpMatch` → aperçu (`fdImpDraw`) → `fdImpOk(log)`.
- Les calories de la capture ne sont jamais recalculées. Ordre des macros : Mes aliments (même nom + marque, pas `est`) → Open Food Facts (marque + g/ml, 8 recherches au plus : la recherche OFF est limitée en débit) → estimation de l'IA (`est: 1`).
- Quantité en g/ml : aliment pour 100 g ; sinon aliment `man` à la portion (« 1 egg »).
- 12.119.0 : toute création passe par `fdMakeStart(make, pre)` : scanner d'abord si l'option `share` est active (`fdScanMk`), produit existant ouvert au lieu d'être recréé ; partage refusé par `fdManOk` sans code-barres ou sans poids.
- Correction d'un aliment (12.129.0) : `fdFixOpen(f)` / `fdFixScan(f)` → `fdManual(…, ed)` → `fdFixApply(id, nf, lab, shr)` (Mes aliments, journal, `fdMeals`, `fdRecs`).

- Sélection (12.130.0) : appui long `fdLpFire`, glisser `fdDragMove`/`fdDragEnd`, déplacer `fdMoveAsk`/`fdMvGo` (repas + jour), aussi dans `foodm`.

## 12.147.0 : écrans refaits (remplace les descriptions d'écran plus haut)
- Page du jour, dans l'ordre : `fdDash` (anneau « kcal restantes », 3 macros, ligne Mangées/Objectif/Exercice/Pas ; sans objectif : bouton « Calculer mon objectif »), repas (`.fjmeal`, ligne commune `fdEntRow`), idée (`fd-sug`), `fdWater`, « Ton bilan » (`fdWeek`, `fdNutCard`, constats), note, « Plus » (6 outils `.fjtls`). « Créer » est dans Mes aliments.
- Icônes : `FD_IC` (expressions fr et en, l'ordre compte : la première qui correspond gagne) → `fdIcoOf(nom, per)`, `fdIco`, tuile `fdTl(icône, couleur)`. Ajouter un mot = l'ajouter dans la bonne ligne.
- Unités : `fdQl(q, l)` accorde seulement les unités de `FD_GEN` (`FD_UL`), sinon « 2 × … ». Nombres par `DN`, pluriels par `fdNb`.
- Menus : `fdGrp(titre, [fdMenuBtn(...)])`.
- Inscription : étape `toi` pour les nouveaux (unités comprises) ; `obKcal()` calcule l'objectif sur une copie de `S`, rien n'est enregistré avant `obApply`.

## 12.148.0 : importer le fichier d'une autre appli
- `food-import.js` (`FoodImport.read(fichiers, {order})`, `entry`) : règles pures, testées sous Node. CSV, TSV, JSON, XLSX, ZIP, GZIP, base64 reconnus au contenu. `COL` = noms de colonnes (fr, en, de, es ; l'ordre compte). Jour par jour, le niveau le plus précis gagne (aliments, sinon repas, sinon journée). SQLite et binaires : refusés avec un message.
- Écran : `fd-imp` → `fdFiOpen` → `fdFiAdd` → aperçu `fdFiDraw` (doublons `dup` keep/rep/add, période `per`, ordre des dates `ord` si ambigu) → `fdFiOk` ; `fdFiUndo` retire seulement ce que l'import a ajouté (par `id`) et remet les journées remplacées ; 12.149.0 : détail du dernier import gardé 7 jours sur l'appareil (IndexedDB `fdimp`, repère `localStorage` `rl-fdimp`), bouton `fdFiUndoBtn` dans le menu du journal. Aperçu : `I.vd` = journée affichée, `odd` = moins de 500 ou plus de 6 000 kcal. Captures : `fd-imp-cap` → `fdImpOpen` (inchangé).
- Place : `FD_FI_MAX` (la sauvegarde tient dans le stockage du navigateur, environ 5 millions de caractères) ; une période trop grosse est refusée, 12 mois proposés si « Tout » est lourd.
- Aucune récompense de jeu (`fdSync(d, true)`). Aliment importé : `ref` `i:…`, ou l'aliment déjà connu de même nom et marque.
- **12.152.0** : la date du journal ouvre notre calendrier (`dpOpen`, Aujourd'hui dedans, points des jours notés par `data-dots="food"` sur les champs date du journal) ; `.fjtoday` retiré. Barre `fdUndo` : part après 5 s (`fdUndoArm` lancé au rendu, `fdUndoOut`) ou glissée à gauche/droite (écouteurs pointer sur `.fjundo`).
- **12.153.0** : restaurant ou marque nommé dans « Noter avec le coach » (`FD_BRAND`) → recherche web d'abord (`gemAsk` avec `web: true`, ligne `SOURCE:` retirée avant `fdAiParse`) ; `fdAiOk(txt, site)` met `site` (« selon … » en vert dans `fdPortion`) au lieu de `est` ; sans source réellement lue (`gemLast.used`), la demande normale (estimation) suit.
- **12.154.0** : resto, marque ou lien (`FD_BRAND`, `mlnk`) → règle `BR` (un article = une ligne, format exact), recherche web puis estimation ; écran `fdAI.chk` dans `fdAiDraw` (source `.fjvf.ok` / estimation `.fjvf.est`, champs modifiables, `fdAiChkOk` ; chiffres changés = colonne `U` : ni `site` ni `est`).
- **12.155.0 : menus des restos** : `restos.js` (chargé avant `food.js`, dans `FILES` et `check_syntax.py`) : `RESTO_CH`, `RESTO_IT` `[chaîne, fr, en, kcal, p, c, f]`, `restoFind(texte, liste)` (chaîne et format doivent concorder). `food.js` : `restoRow`, `restoFood` (id `r:<chaîne-nom>`, champ `site`, marque `b`), section « Restaurants » de `fdDraw`, `restoShFor` (Firestore `resto`, `array-contains` sur `q`, 12 au plus, gardé en mémoire), `restoShPut` (seulement une source officielle lue, option `share`), `restoShReport` (`fd-rs-rep`), `fdAiCap` (capture, input `data-fdaicap`). `fdAiOk(txt, site, sites, qs, rid)` : source, quantité et fiche par ligne.
- **12.156.0** : `RESTO_MOD` dans `restos.js` (un mot qui change l'article l'exclut) ; `fdAiOk` applique les valeurs officielles aux lignes qui nomment un article connu d'une chaîne (cartes REPAS du Coach) ; `chercher_aliment` (`coach.js`) lit les menus en premier.
- **12.167.0 : liste d'épicerie** : `S.food.shop` `{id, n, q?, g?, done?, r?}` ; `FD_AISLE`, `fdAisle`, `fdShEd`/`fdShEdOk`, `fdShDel`/`fdShUndoGo`, `fdShMenu`, `fdShTxt` (texte à envoyer), glisser sur `.fjshr`.
- **12.169.0** : `fdTrend(np)` (Mes journées), `fdUnits` avec oz/lb/oz liq./tasse, `#fdfab.mini`, repas → Health Connect (`hcNutQueue` depuis `fdSync`, code dans index.html près de `hcPush`), mention ODbL sous les produits, avertissement médical dans `fdGoalDraw`.
- **12.172.0 : aliments de Santé Canada** : `foods-ca.json` (Fichier canadien sur les éléments nutritifs, 2026), refait par `python3 scripts/build_cnf.py <dossier du ZIP>`. Chargé à la demande (`caLoad`, appelé par `vFood`, `fdAdd` et le Coach), gardé hors ligne par `sw.js` (hors `FILES`). `caSearch(q, max)` (accents, pluriels, mots dans n'importe quel ordre ; ressemblance + rang de base `x[4]`), `caFood`, `caById('k:<code>')`. Licence : usage commercial permis, **ne jamais modifier les valeurs**, citer « Santé Canada, Fichier canadien sur les éléments nutritifs, 2026 » (sous les résultats et `.sfoot` des Réglages), pas de logo. Classement : `TOP` et `RARE` du script.
- **12.173.0 : Open Food Facts sur demande** : jamais de recherche pendant la frappe (règle du site, 10 par minute). `fd-off` ou Entrée → `fdOnline` → `offSearch(q, 3)` (pauses `offWait`) ; états `fdOffSt` : `load`, `none`, `err` (surchargé), `off` (pas de réseau), dessinés par `fdOffHtml`.
- **12.175.0 : « Quoi manger »** : `fdSugOpen` → `fdSugDraw` (état `fdSg`), actions `fd-sg-…` → `fdSugAct`. Ajouter une idée = une ligne de `FD_IDEA` (clés de `FD_GEN`, repas `0123`, étiquettes `q`/`s`, `*` = portion ajustable) ; un nouvel aliment de `FD_GEN` utilisé là doit aussi être rangé dans `FD_EXC`. `FD_TREAT` = mots des gâteries. Exclusions : `S.settings.fdEx`.
- **Plan de repas (12.193.0)** : `S.food.plan[jour]` = aliments prévus (forme d'une entrée du journal), jamais comptés tant qu'ils ne sont pas cochés (`fdPlEat` les passe dans `S.food.log`). `fdCtx.pl` : `fdAdd(d, m, rec, pl)`, jour à venir = prévu (repas enregistrés, ajout rapide, IA, copie). Affichage `fdPlBlock` (repas), `fdPlLine` (« Avec ton plan »), Mes journées. Actions `fd-plchk`, `fd-plall`, `fd-plclr`, `fd-pled`, `fd-pl-eat` (coach.js `fdAct`). Coach : bloc `PREVU`, raccourci `COACH_Q.fdpl`. Option du journal (12.199.0) : `FD_OPT.plan`, `fdPlOn()` ; coupée, `fdPlan` rend vide et tout reprend l'ancien comportement (aliment noté d'avance compté quand le jour arrive).
