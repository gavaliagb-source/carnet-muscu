# Nutrition et corps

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
- Profil : âge, taille, sexe, objectif (`profil-reglages.md`).
- Cardio : calories dépensées (`cardio-sante.md`).
- Sauvegarde : `S.body` et les photos de progrès (`sauvegarde-sync.md`).
- Héros : le poids de corps sert aux rangs par muscle (`progres-stats.md`).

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
