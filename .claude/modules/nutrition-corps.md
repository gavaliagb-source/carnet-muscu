# Nutrition et corps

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
