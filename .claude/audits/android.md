# Audit : Android, notifications, Health Connect, montre

Pont avec l'appli Android : notifications, écran verrouillé, Health Connect, montre, push. Le code natif est sur la branche `android`.
Comment c'est fait : `.claude/domaines/android.md`.

## Fragile (à lire avant de toucher)
- La page change tout de suite, l'APK non : toute fonction native doit être testée avant d'être appelée (`isNative`, version de l'extension).
- Heures sur la montre : toute heure du téléphone passe par ptime(), toute heure envoyée par phoneNow() (WS.kt, branche `android`). Ne jamais déduire l'écart d'horloge de l'heure d'arrivée d'un état : le délai Bluetooth y compte comme un retard (c'était le bug du 22 déc.). Tout nouveau changement de `timerEnd` doit appeler `wearPush()`.
- La montre refait certains calculs de son côté (repos, superset).
- L'essai de la montre n'existe que sur Android 13 (émulateur) : rien n'est vérifié sur une vraie montre récente.

## Si ça casse
| Signe | Où regarder | Quoi faire |
|---|---|---|
| Pas de notification | Permission du téléphone, `remindSync`, `sw.js` | Réglages > Notifications |
| Montre muette | `wearPush`, `wearCmd`, `wearState` | Réglages > Montre > Vérifier la connexion |
| Minuteur de la montre en retard | APK du téléphone ET de la montre à jour ? `Clock.kt`, `wearLive` | `bash native/clocktest.sh` (branche `android`), `tests/montre-browser.js` |
| Série cochée à la montre qui se décoche | `wearTickKeep` (`montre.js`), appelé par `case 'done'` | `tests/montre-browser.js` ; si la MONTRE la décoche seule après 30 s, le message ne s'est pas rendu au téléphone (fichier WS.kt de la branche `android`, aucun nouvel envoi) |
| Health Connect vide | `hcStatus`, permissions | `tests/playstore-browser.js` |

## Trouvé par les audits
- 24 déc. 2026 : série cochée à la montre décochée au téléphone. Le bouton du téléphone est une bascule : toucher une série que la montre venait de cocher la décochait. Maintenant le premier toucher (2 min) la garde et le dit, et en veille la série est écrite tout de suite. Ouvrir le téléphone et la synchro du compte ne décochent rien (testé). Reste : la montre envoie `done` une seule fois ; message perdu = série décochée sur la montre après 30 s (demande une nouvelle appli montre).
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
