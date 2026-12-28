# Audit : Android, notifications, Health Connect, montre

Pont avec l'appli Android : notifications, écran verrouillé, Health Connect, montre, push. Le code natif est sur la branche `android`.
Comment c'est fait : `.claude/domaines/android.md`.

## Fragile (à lire avant de toucher)
- La page change tout de suite, l'APK non : toute fonction native doit être testée avant d'être appelée (`isNative`, version de l'extension).
- Heures sur la montre : toute heure du téléphone passe par ptime(), toute heure envoyée par phoneNow() (WS.kt, branche `android`). Ne jamais déduire l'écart d'horloge de l'heure d'arrivée d'un état : le délai Bluetooth y compte comme un retard (c'était le bug du 22 déc.). Tout nouveau changement de `timerEnd` doit appeler `wearPush()`.
- Pendant une séance, la montre envoie des ordres numérotés (`wearQueue`, `src/js/android/montre-file.js`) et les renvoie jusqu'à `wq` dans `wearState`. Tout nouvel ordre passe par là : jamais une position (e, s), toujours l'identifiant `wk` (`wearIds`), et « reçu » seulement après l'écriture. Le calcul existe en double : Cmds.kt (branche `android`) et `tests/fausse-montre.js`, à changer ensemble.
- La montre refait certains calculs de son côté (repos, superset).
- L'essai de la montre n'existe que sur Android 13 (émulateur) : rien n'est vérifié sur une vraie montre récente.
- Vibrer à l'heure sur la montre (branche `android`, WS.kt) : jamais la permission USE_EXACT_ALARM (réservée par Google Play aux réveils et agendas) ni setFullScreenIntent. À partir de Wear OS 5, le réveil exact est refusé tant que le joueur ne l'a pas permis : la vibration repose alors sur le rappel de l'appli (restRun, rbRun) et sur la montre gardée éveillée (HrService, ou le verrou court Wake). Toute nouvelle échéance suit ces trois voies et garde une seule vibration (buzzed, rbdone).
- Notifications d'arrière-plan (RLBgWorker.kt, branche `android`) : aucun texte choisi par quelqu'un d'autre qu'un ami ne s'affiche (fonctions clean et txt). Un nouveau type de message doit dire d'où vient le nom affiché ; la liste des amis et des bloqués vient de `bgSync`.
- Pas plus bas que dans l'appli de la montre : regarder d'abord les sources de Health Connect sur le téléphone du joueur (« Priorité et sources de données → Activité », et « Pas → Entrées »). Health Connect compte lui-même les pas du téléphone dès qu'une appli a le droit de les lire ; si l'appli de la montre (Samsung Health) n'a pas reçu le droit d'écrire, ou n'est pas en tête de la priorité, Runelift ne reçoit que les pas du téléphone (cas du propriétaire le 27 déc. 2026 : 3 279 contre 4 771). Ce n'est pas un défaut de lecture : la consigne est d'autoriser l'appli de la montre dans Health Connect, de l'ouvrir une fois, et de la mettre en premier.
- Health Connect partage chaque enregistrement selon la durée : une lecture sur une période plus courte que l'enregistrement n'en rend qu'une part (pas, distance, calories). Les pas du jour se lisent donc sur la journée entière (`fdStepsRead`, `food.js`, 27 déc. 2026). `hcStepsFill` (pas d'une séance sur tapis) ne peut lire que la durée de la séance : si l'appli de la montre écrit un bloc par jour (Samsung Health), le nombre rendu est une part du total, pas les pas de la séance, et la distance « corrigée » était fausse (0,12 km pour 30 minutes). Depuis le 27 déc. 2026, `hcStepsBloc` lit la même durée 12 heures plus loin dans la même journée : même nombre = un bloc, rien n'est corrigé ; lecture impossible = rien n'est corrigé non plus. Avec Samsung Health, cette correction ne sert donc jamais : seuls les pas comptés par l'appli Runelift de la montre valent pour une séance. L'essai sur émulateur (phonetest.py, branche `android`) note que Health Connect accepte une lecture dont la fin est dans l'avenir ; l'émulateur n'a pas de pas, le partage par la durée n'y est donc pas vérifié.
- Les fichiers d'un passage GitHub Actions (Artifacts) d'un dépôt public se téléchargent avec n'importe quel compte GitHub : ce n'est pas un endroit privé. Rien de secret n'y va.

## Si ça casse
| Signe | Où regarder | Quoi faire |
|---|---|---|
| Pas de notification | Permission du téléphone, `remindSync`, `sw.js` | Réglages > Notifications |
| Montre muette | `wearPush`, `wearCmd`, `wearState` | Réglages > Montre > Vérifier la connexion |
| Vibration de fin de repos ou d'étape en retard, écran éteint | Wear OS 5 et plus : Options de la montre > « Vibrer à la seconde : autoriser » ; journal de la montre, étiquette RLREST (écart en ms) ; le service de la séance tourne-t-il (capteurs permis) ? | native/weartest.py, branche `android` (fin du repos sans réveil exact) |
| Cardio dehors : parcours perdu après un arrêt de l'appli | RLGpsService.kt (branche `android`) : fonction load, fichier rl_gps.txt ; côté page : `clGps`, `clPull` | Rouvrir l'appli pendant le cardio : le départ avec keep relit le fichier |
| Minuteur de la montre en retard | APK du téléphone ET de la montre à jour ? `Clock.kt`, `wearLive` | `bash native/clocktest.sh` (branche `android`), `tests/montre-browser.js` |
| Série cochée à la montre qui se décoche ou se perd | `wearTickKeep` (`montre.js`), `wearQueue`, `wearDone` (`montre-file.js`) ; appli montre à jour ? (l'ancienne envoie chaque série une seule fois) | `tests/montre-chaos-browser.js`, `tests/montre-browser.js` |
| Série, charge ou répétition qui change seule au téléphone | `case 'done'`, `applyAccount` | `tests/seance-chaos-browser.js` |
| Health Connect vide | `hcStatus`, permissions | `tests/playstore-browser.js` |

## Trouvé par les audits
- 24 déc. 2026, essais en pires conditions (messages perdus, en double, dans le désordre, applis fermées, exercices déplacés) : avec l'ancienne façon, 18 séances sur 20 perdaient au moins une série. Corrigé par les ordres numérotés. Aussi : « Annuler » au téléphone effaçait une série cochée entre-temps à la montre ; une série chronométrée validée à la montre lançait le chronomètre du téléphone au lieu d'être cochée ; un envoi demandé par la montre pouvait être annulé par un affichage ; une fenêtre d'aide (poids du corps) avalait le toucher sur « coché ». Pas vérifié sur une vraie montre.
- 24 déc. 2026 : série cochée à la montre décochée au téléphone. Le bouton du téléphone est une bascule : toucher une série que la montre venait de cocher la décochait. Maintenant le premier toucher (2 min) la garde et le dit, et en veille la série est écrite tout de suite. Ouvrir le téléphone et la synchro du compte ne décochent rien (testé).
- 22 déc. 2026 : minuteurs de la montre en retard. Causes : délai Bluetooth (ou âge d'un état relu à l'ouverture, jusqu'à 60 s) compté comme écart d'horloge ; étapes et repos envoyés avec toute la séance, lourde ; durée de séance et cardio sans correction ; repos du téléphone arrondi au plus proche (½ s d'avance) ; « -15 s » jamais envoyé à la montre. Non vérifié : une vraie paire téléphone + montre (l'émulateur n'a pas de téléphone).
- 22 déc. 2026 (12.289.0) : Tout le code du téléphone, de la montre, des rappels et de Health Connect relu. Corrigé : une séance faite avec la montre SEULE était perdue s'il restait une série non cochée (la question restait sur le téléphone, `sayYes` y répond maintenant) ; pareil pour « Terminer » et « Abandonner » touchés sur la montre ; une séance venue de Health Connect y était renvoyée (doublon dans Samsung Health). Test : `montre-browser` (fausses extensions Android). La branche `android` n'a pas changé. Reste connu, rare : un assaut de raid envoyé juste avant une coupure peut compter deux fois.
- 22 déc. 2026 : analyse automatique du code et ouverture de tous les écrans : rien de cassé.

<!-- mesure -->
## Ce que les tests vérifient (mesuré le 2026-12-22, refaire avec `node scripts/couverture.js`)
61 fonctions sur 109 tournent dans au moins un test d'écran (56 %). Tests à lancer d'abord : `tests/en-scan.js`, `tests/tous-ecrans-browser.js`, `tests/data-integrity.js`, `tests/workout-sets-browser.js`, `tests/fam-voice-browser.js`.

Jamais lancées par un test d'écran (à vérifier à la main si on y touche, ou écrire le test) :
- `src/js/android/notifications-telephone.js` : nextSetInfo, notify, askNotif, timerDone
- `src/js/android/rappels.js` : remindTest
- `src/js/android/health-connect.js` : hcStatus, hcKcal, hcSave, hcSyncAll, hcWeights
- `src/js/android/montre.js` : wearNo, wearImg, wearAlt, wearMine, wearAcc, wearPrev, wearExtra, wearRb, wearLists, wearRbStart, wearDay, wearDayCmd, wearRbCmd, wearState, hrLive, wearCmd, yes, wearImport
- `src/js/android/telephone.js` : accRgb, accInt, onAccInt, liveCur, lockSync0, widgetSync, widgetSync0, bgSync, liveAct, liveDone, launchAct, chk, phoneBody
- `src/js/android/seances-montre.js` : HCX_APP, hcxAdd, hm2, recMore, hcHrFill, X, hcBody
<!-- /mesure -->
