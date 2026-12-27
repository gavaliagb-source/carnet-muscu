# Cardio et santé

Code : `src/js/cardio/`, `src/css/cardio/` et les fichiers JS listés dans `src/domaines.json`. Dans ce texte, « `index.html` : … » veut dire « dans `src/` » (`node scripts/build.js --ou nom`). Audit, dépannage : `.claude/audits/cardio.md`.

## État : Stable (Health Connect et GPS : Android seulement)
Les changements récents, du plus neuf au plus vieux (garder 8 lignes au plus, le reste est dans `.claude/journal.md`) :
- (cette version) : **sports** (`src/js/cardio/sports.js`, `tests/sports-browser.js`) : tuile « Sport » en 4e place de la rangée (`cardioLiveCard`, `cv.k` = « sport », `cv.sp` = le sport, `cv.eff` = l'effort 1 à 3), liste de 28 sports et « Autre sport » (`sportSheet`, `sportAct`, actions « sport-… »), saisie après coup (`cvInputs`, `cvSave`) et en direct (`clStart`, puis l'effort demandé à la fin : `sportFin`, ou tiré du pouls de la montre : `sportEffPouls`). Un sport est une séance « Cardio » dont l'exercice s'appelle « Cardio · <nom français> » (`SPORT_PRE`), le nom des séances venues d'une montre (`HCX_T`, étendu aux mêmes sports) : rien de neuf dans `S`, les sports déjà faits se relisent dans l'historique (`sportsFaits`). Dépense : `SPORTS` (MET léger, modéré, intense du Compendium 2024), `CARDIO_KIND` rend la clé du sport, `cardioCompute` lit `sportMet`. L'effort est gardé dans la série (`eff` : 1 ou 3). Nom affiché : `cdNom` (lu par `exerciseLabel`, `AH_SRC`, `jcDay`, `histCard`)
- (cette version) : tapis et marche avec la montre : cadence et vitesse du moment en direct (`clCad`, `clWv`, message montre `sp` dans `montre.js`) ; échantillons de pas `tr.s` (`CardioTrack.steps`) ; bilan façon montre de sport (`bilan-partage.js` : effort 0-21 `CardioTrack.effort`, courbes pouls coloré par zone, vitesse, cadence, `cdChartsHtml`) ; image 1080 × 1350 à partager (`cdShareCanvas`, `cdShare`, action `cd-share`) ; pas réels gardés à la fin (`seance-generee.js` copie `steps`, `ka`, `k`), affichés dans l'historique, le calendrier (`fmtSet`) et bouton Bilan dans `histCard`
- 12.249.0 : tracé de la séance (`cardio-track.js`), bilan de fin (parcours, temps par km, pouls, zones), records, GPS écran éteint sur Android (`RLGps`, branche `android`)
- 12.93.0 : minuterie d'intervalles dans les plans cardio (`iv`, `ivPhase`, `#cl-iv`)
- 12.92.0 : Mes plans cardio (`S.cplans`, `openCpEdit`, `cpGo`, objectif affiché en direct) et planning (`S.plan.cd`)
- 12.16.7 : Historique Cardio (période, barres, calendrier, détail), carrousel qui dépasse
- 12.16.4 : onglet refait (7 derniers jours en haut, Cardio en direct toujours visible avec une seule rangée d'activités partagée et interrupteur GPS, Convertisseur & Saisie compact) ; 9.216–9.217 : Forme du jour, écran Récupération

## Points d'entrée (ancien index)
- `index.html` : `vCardio`, `vCLive`, Health Connect ; tracé d'une séance : `cardio-track.js` (`CardioTrack`, 12.249.0)

## Fichiers clés
- `index.html` « Onglet Cardio », « Cardio : calories et pas » : séances cardio (`CARDIO_KIND`, `CARDIO_MET`).
- `index.html` « Cardio en direct : chrono, pouls et zone (montre), distance GPS, calories » (`CL_ZONES`, `CL_GPSK`).
- `index.html` « Health Connect (appli Android seulement) » (`HC_APPS`).
- `index.html` « Récupération du matin (comme Whoop) » : sommeil, pouls au repos, VFC.
- `index.html` « Séances de ta montre (… via Health Connect) » : séances importées proposées dans l'onglet Cardio.
- `index.html` « Anneaux de la semaine (séances, volume, cardio) ».

- Onglet (12.16.4) : `vCardio` = `cvWeek` (7 derniers jours) → `cardioLiveCard` (toujours visible, interrupteur GPS `cd-sw`) → Convertisseur & Saisie (`cvInputs`, `cvResult`, `cvSave`). Une seule activité : `cv.k` (= `clK`), action `cv-kind`.

- Historique (12.16.7) : vue commune `ahist` (`vActHist`, `AH_SRC.cardio`), ouverte par la carte « 7 derniers jours » (`ah-open`). Partagée avec Étirements et Méditation.

## Cardio avec tracé (12.249.0, choix du propriétaire : version principale = Play Store, le web sert l'iPhone)
- `cardio-track.js` (`CardioTrack`, pur, testé par `tests/cardio-track.test.js`) : `make(k)`, `add(tr, lat, lon, t, précision, altitude)` (un point tous les 4 m au moins, sauts et mauvaise précision écartés), `cut(tr)` (pause ou rechargement : nouveau morceau, sans distance fantôme), `hr(tr, t, bpm)`, `summary(tr, {unit, maxHr})`, `pack` / `unpack` / `draw` (dessin du parcours sans fond de carte).
- Pendant la séance : `clTr` (copie `localStorage` `rl-cltr`, effacée à la fin), `clPoint`, `clRec` (2 s), `clPull` / `clFlush` (positions du service Android), pauses dans `c.pz`. Le chrono ne s'arrête pas seul : l'allure et les temps par kilomètre sont calculés sur le **temps en mouvement** (`legs` : un arrêt de plus de 8 s ne compte pas).
- Résumé `set.tk` : `m` mètres, `mv` secondes en mouvement, `sp` temps par km ou mille (`u`), `lp` reste, `up` dénivelé, `be` meilleurs 1 / 5 / 10 km (`a`, `b`, `c`), `hr` [moyen, max], `z` secondes par zone, `hc` courbe du pouls, `rt` parcours, `k` activité.
- Écrans : `cdTkHtml(tk, k)`, `cdSumOpen(id)` (ligne de l'historique Cardio, action `cd-sum`), `cdTkLast()` dans la fenêtre de fin, `cdRecCard()` dans `vCardio`.
- Android (branche `android`) : `native/RLGpsService.kt` (service de premier plan `location`, notification « Cardio en cours », `LocationManager` GPS 1 s, verrou d'éveil) et `native/RLGpsPlugin.kt` (`RLGps.start({keep})`, `pull({from})`, `stop()`, `status()`) ; manifeste dans `patch_android.py` ; essai `phonetest.py` (positions de l'émulateur, écran éteint). **Play Console : un service de premier plan « location » demande une déclaration (avec vidéo) avant publication.**
- Pas encore fait (prévu) : annonces vocales par kilomètre, kilomètre en cours à l'écran, programme « 5 km débutant », parcours envoyé à Health Connect, course sans téléphone (montre seule).

## Points d'entrée
- Vues : `vCardio`, `vCLive`.

## Dépendances
- Android : Health Connect, GPS et pouls passent par la coquille native (`android.md`). Sur le Web, ces blocs se masquent.
- Nutrition : les calories dépensées alimentent le bilan (`nutrition.md`).
- Progrès : la charge de la veille entre dans la Forme du jour (`progres.md`).
- Donjon : une série cardio du jour donne un bonus de run (`todayBonuses()` dans `rogue-ui.js`).

## Tests
- `tests/cardio-browser.js` (onglet : ordre, activité partagée, GPS, modes, estimation, ajout, départ en direct ; 360 et 390 px, fr et en), `tests/ux-browser.js` (parcours), `tests/en-scan.js`. Le GPS et Health Connect se testent sur un vrai téléphone.

## 12.92.0
- Mes plans cardio : `S.cplans` = `{id, n, k, min, gps, note}` (`openCpEdit`, `cpDraw`, `cpMine` sous Cardio en direct, `cpGo` → `clStart` puis `S.active.cl.goal`, `pn`, `note`, affichés en haut de `vCLive`). Planning `S.plan.cd` (vue Jour).
- 12.93.0 : minuterie d'intervalles d'un plan : `iv = {w, r, n, u}` (secondes vite, lent, tours, échauffement) ; `ivPhase(iv, t)` → `{k: u|w|r|end, left, i}` ; affichage `#cl-iv` (`.cliv.ph-…`) et bips (`beep`, `haptic`) dans `clTick` (seulement écran Cardio en direct ouvert).
- **12.169.0 : repas → Health Connect** : `RLHealth.saveNutrition({meals, del, v})` (APK ver 7, `WRITE_NUTRITION`), appelé par `hcNutFlush` (index.html) ; option `S.settings.hcNut` dans Santé Android ; accès « nut ».
