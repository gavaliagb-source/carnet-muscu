# Cardio et santé

## Fichiers clés
- `index.html` « Onglet Cardio », « Cardio : calories et pas » : séances cardio (`CARDIO_KIND`, `CARDIO_MET`).
- `index.html` « Cardio en direct : chrono, pouls et zone (montre), distance GPS, calories » (`CL_ZONES`, `CL_GPSK`).
- `index.html` « Health Connect (appli Android seulement) » (`HC_APPS`).
- `index.html` « Récupération du matin (comme Whoop) » : sommeil, pouls au repos, VFC.
- `index.html` « Séances de ta montre (… via Health Connect) » : séances importées proposées dans l'onglet Cardio.
- `index.html` « Anneaux de la semaine (séances, volume, cardio) ».

- Onglet (12.16.4) : `vCardio` = `cvWeek` (7 derniers jours) → `cardioLiveCard` (toujours visible, interrupteur GPS `cd-sw`) → Convertisseur & Saisie (`cvInputs`, `cvResult`, `cvSave`). Une seule activité : `cv.k` (= `clK`), action `cv-kind`.

- Historique (12.16.7) : vue commune `ahist` (`vActHist`, `AH_SRC.cardio`), ouverte par la carte « 7 derniers jours » (`ah-open`). Partagée avec Étirements et Méditation.

## Points d'entrée
- Vues : `vCardio`, `vCLive`.

## Dépendances
- Android : Health Connect, GPS et pouls passent par la coquille native (`notifications-android.md`). Sur le Web, ces blocs se masquent.
- Nutrition : les calories dépensées alimentent le bilan (`nutrition-corps.md`).
- Progrès : la charge de la veille entre dans la Forme du jour (`progres-stats.md`).
- Donjon : une série cardio du jour donne un bonus de run (`todayBonuses()` dans `rogue-ui.js`).

## Tests
- `tests/cardio-browser.js` (onglet : ordre, activité partagée, GPS, modes, estimation, ajout, départ en direct ; 360 et 390 px, fr et en), `tests/ux-browser.js` (parcours), `tests/en-scan.js`. Le GPS et Health Connect se testent sur un vrai téléphone.

## 12.92.0
- Mes plans cardio : `S.cplans` = `{id, n, k, min, gps, note}` (`openCpEdit`, `cpDraw`, `cpMine` sous Cardio en direct, `cpGo` → `clStart` puis `S.active.cl.goal`, `pn`, `note`, affichés en haut de `vCLive`). Planning `S.plan.cd` (vue Jour).
- 12.93.0 : minuterie d'intervalles d'un plan : `iv = {w, r, n, u}` (secondes vite, lent, tours, échauffement) ; `ivPhase(iv, t)` → `{k: u|w|r|end, left, i}` ; affichage `#cl-iv` (`.cliv.ph-…`) et bips (`beep`, `haptic`) dans `clTick` (seulement écran Cardio en direct ouvert).
- **12.169.0 : repas → Health Connect** : `RLHealth.saveNutrition({meals, del, v})` (APK ver 7, `WRITE_NUTRITION`), appelé par `hcNutFlush` (index.html) ; option `S.settings.hcNut` dans Santé Android ; accès « nut ».
