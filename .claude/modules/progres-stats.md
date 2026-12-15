# Progrès et statistiques

## 12.128.0 : fin de l'audit du 15 décembre
- Les vues et leurs aides propres sont dans `stats.js` (32 déclarations de fonctions : `vStats`, `vHistAll`, `vHistList`, `vBilans`, `vMuscles`, `vRecTop`, `vRadar`, `vBodyMap`, `vTopEx`, `vMonth`, `vRecovery`, `vMuscleRanks`, `vCompare`, `vYear`, `vActHist`, `vCal2`, `vCalDay`, `vCalWeek`, `vCalYear`, `vRecords`, `vVolume`, `sysStatsCard`, `calRing`…). Les constantes et les aides partagées restent dans `index.html`.

## 12.127.0 : audit du 15 décembre
- Muscles en 4 onglets : Carte, Radar, Rangs, Récup. (`musT = 'recov'` → `vRecovery()`). Les vues `recov` et `murank` restent des adresses : elles ouvrent Muscles sur le bon onglet (`cur().v` devient `muscles`). `statsMore` retiré.
- Historique Cardio (vue `ahist`) : état vide au lieu d'un graphique à zéro.

## Fichiers clés
- `index.html` « Historique », « Calendrier façon Hevy » : séances passées.
- `index.html` « Progrès », « Statistiques », « Graphique », « Comparer deux périodes », « Prédiction ».
- `index.html` « v5 : stagnation, records en direct, maximums, récupération… » : « Plan de relance », « Record en direct », « Tableau des maximums », « Récupération musculaire », « Records d'une séance », « Image de séance », « Médailles ».
- `index.html` « Rang par muscle : force… + volume des 8 dernières semaines » (`MR_MUS`, `MR_STD`).
- `index.html` « Bilan de l'année », « Grille d'activité de l'année ».
- Silhouettes : `MUSCLE_MAP_REGIONS`, `MUSCLE_MAP_OUTLINE`, `RECOVERY_COLORS`.

- Refonte 12.17.2 : `vStats` = 4 KPIs (`sysStatsCard`, Médailles → `medals`) + 4 blocs ; `vBilans` (`bilT` : `wkRecapHtml`, `vMonth`, `vYear`), `vMuscles` (`musT` : `vBodyMap`, `vRadar`, `vMuscleRanks` ; période commune `bmP` = `radP`), `vRecTop` (`rtT` : `vRecords`, `vTopEx`) ; sous-onglets `pgSeg` + action `pg-tab`. Anciennes vues (`st-body`, `st-radar`, `murank`, `st-month`, `year`, `st-top`, `st-rec`) gardées pour les liens directs. Historique : `histAllL` (séances, étirements, méditations), `hKind`, filtre `histF` (`localStorage` `rl-hf`), `medHistCard`. Mesures : `bodyTab` (`rl-bt`), `photosTab`. Bilan de l'année fermable (`rl-yb`). `monthStats` ignore le cardio.
- Calendrier 12.17.3 (« Calendrier façon Hevy ») : `actByDay` (minutes par activité et par jour : séances de `S.history` coupées en muscu / cardio selon les séries `u: 'c'`, `S.stretchLog`, `S.medLog`), `calRing` (conic-gradient, couleurs `--c-lift|cardio|st|med`), `calLabel`, `calItems`, `calCell` ; vues `calMode` day / week / month / year (`vCalDay`, `vCalWeek`, `vCal2`, `vCalYear`, décalage `calOff`) ; filtre commun `histF` dans la barre fixe `calBar` (hauteur réelle de l'en-tête dans `--hdh`) ; `vHistAll` = un seul bloc `.hcal` (barre collée aussi sur la liste). Profil : `pfWeek` (action `cal-week`) remplace `pfHist`.

## Points d'entrée
- Vues : `vHistory`, `vHistAll`, `vHistList`, `vCalendar`, `vCal2`, `vCalYear`, `vProgress`, `vExProgress`, `vRecords`, `vVolume`, `vStats`, `vRadar`, `vBodyMap`, `vTopEx`, `vMonth`, `vRecovery`, `vMuscleRanks`, `vMedals`, `vCompare`, `vYear`.
- Records du jour : `hsPR()`.

## Dépendances
- Source unique : `S.history` (`musculation.md`).
- Héros : records et rangs paient XP, titres, coffres (`heros-progression.md`, `economie-boutique.md`).
- Donjon : un record du jour donne un bonus de run (`todayBonuses()`).
- Séance du jour générée : lit la récupération musculaire.

## Tests
- `tests/ux.test.js`, `tests/ux-browser.js`, `tests/data-integrity.js`.
