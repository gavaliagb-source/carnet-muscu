# Progrès et statistiques

Code : `src/js/progres/`, `src/css/progres/` et les fichiers JS listés dans `src/domaines.json`. Dans ce texte, « `index.html` : … » veut dire « dans `src/` » (`node scripts/build.js --ou nom`). Audit, dépannage : `.claude/audits/progres.md`.

## État : Stable
Les changements récents, du plus neuf au plus vieux (garder 8 lignes au plus, le reste est dans `.claude/journal.md`) :
- 12.128.0 : vues dans `stats.js`
- 12.127.0 : Muscles en 4 onglets (Carte, Radar, Rangs, Récup.), `recov` et `murank` ouvrent Muscles ; historique Cardio vide = message
- 12.17.5 : filtres du calendrier sur une ligne
- 12.17.4 : « Cette semaine » ouvre le Mois, aujourd'hui entouré dans la vue Année
- 12.17.3 : calendrier aux 4 activités (anneau par jour au prorata du temps, filtres, vues Aujourd'hui / Semaine / Mois / Année, haut fixe), « Cette semaine » remplace l'historique du Profil
- 12.17.2 : Profil refait (✎ sur la bannière, carte Poids à un bouton, bilan fermable, filtres Tout/Muscu/Cardio/Étirements/Méditation), Statistiques en 4 blocs (`bilans`, `muscles`, `compare`, `rectop`), Mesures et progrès en 3 onglets, rapport mensuel sans cardio ; 9.219 : silhouettes avant et arrière pour récupération et rangs

## Points d'entrée (ancien index)
- `stats.js` (vues `vStats`, `vHistAll`, `vBilans`, `vYear`, `vMuscles`, `vRecovery`, `vMuscleRanks`, calendrier, depuis 12.128.0) ; aides partagées dans `index.html`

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
- Héros : records et rangs paient XP, titres, coffres (`heros.md`, `economie.md`).
- Donjon : un record du jour donne un bonus de run (`todayBonuses()`).
- Séance du jour générée : lit la récupération musculaire.

## Tests
- `tests/ux.test.js`, `tests/ux-browser.js`, `tests/data-integrity.js`.
