# Notifications, Android, montre

Code : `src/js/android/`, `src/css/android/` et les fichiers JS listés dans `src/domaines.json`. Dans ce texte, « `index.html` : … » veut dire « dans `src/` » (`node scripts/build.js --ou nom`). Audit, dépannage : `.claude/audits/android.md`.

## État : Fonctionnel, à tester sur vrais appareils
Les changements récents, du plus neuf au plus vieux (garder 8 lignes au plus, le reste est dans `.claude/journal.md`) :
- 27 déc. : **module de dictée RLVoice** (branches `android` et `ios`, pour le micro du journal alimentaire, `src/js/nutrition/raccourcis.js`). Android : `native/RLVoicePlugin.kt` ouvre la fenêtre de dictée du téléphone (`listen({lang, prompt})` → `{ok, text}` ou `{ok: false, err}` ; `available()`) ; aucune permission de micro, une seule ligne `queries` dans le manifeste (`patch_android.py`) ; l'essai sur émulateur l'interroge (`phonetest.py`). iPhone : `ios-native/plugins/RLVoicePlugin.swift` répond `{ok: false, ios: true}`, la page garde la dictée du navigateur (textes d'autorisation dans `patch_plist.py`). Séances de sport des montres : `HCX_T` (`seances-montre.js`) reconnaît 15 types de plus, et l'iPhone envoie les mêmes numéros (`hcType`, `RLHealthPlugin.swift`). APK à réinstaller pour dicter d'un toucher ; avant, le micro de la page ouvre le clavier
- 25 déc. : **coquille iPhone préparée** (branche `ios`, `LISEZMOI.md` = étapes du jour du compte Apple) : Capacitor iOS, modules Swift `RLHealth` (Apple Santé, mêmes réponses que Health Connect), `RLGps`, `RLLive` (partage, impression, Photos ; le reste répond « pas sur iPhone »), connexion Apple (`natAppleSignIn`, `natIosPick`, `signLab` dans `amis-firebase.js`) et Google iOS (`FB_IOS_CLIENT` dans `drive.js`, vide tant que le client OAuth iOS n'existe pas) ; fabrication et TestFlight par `.github/workflows/ios.yml` (sur la branche `ios`). Site : `isIOSApp()` et `HCN()` (`health-connect.js`). Test : `tests/iphone-coquille-browser.js`.
- 25 déc. (chasse aux bogues iPhone) : suppression du compte Apple = reconnexion Apple + révocation (`natAppleCred`, `fbApple`, `accueil-compte.js`, exigé par Apple) ; rapports de bogue `iphone-natif` ; pas de vérification d'APK ni de Drive sur iPhone ; réglages et Confidentialité/Santé parlent d'Apple Santé ; sur la branche `ios` : rappels et fin du repos en notifications locales (`RLLive.remind/live`), `PrivacyInfo.xcprivacy`, vidéos intégrées dans `WKAppBoundDomains` (10 domaines au plus : toute nouvelle source de vidéo intégrée s'ajoute dans `patch_plist.py`). Règle des trois plateformes : voir CLAUDE.md. Tests : `PLATEFORME=ios|android` pour `tous-ecrans` et `robot.js`.
- 22 déc. : minuteurs de la montre à l'heure du téléphone. Écart d'horloge mesuré par aller-retour (`Clock.kt`, messages `ping` → `/rl/pong`, réponse native de `PhoneWearListener`), heures envoyées tout de suite dans un petit message (`wearLive` → `RLWear.live` → `/rl/live` → `WS.live`), l'état complet suit ; repos arrondi vers le haut partout (`restLeft`) ; écran de la montre redessiné au changement de chiffre (`beat`)
- 21 déc. (branche `android`) : montre sur Android 35 et numéro de version à elle (exigences Play Store)
- 12.274.0 : montre refaite (pages Aujourd’hui, Entraînement, Récup, Nutrition ; cartes empilées ; ajout rapide avec macros `c2` ; aliments fréquents `fd.top`, commande `food`)
- 12.273.0 : page et tuile « Aujourd'hui » sur la montre, ordre des pages, arrêter une séance suivie, horloges alignées
- 12.264.0 : pages Étirements et Minuteurs sur la montre (`wearLists`, `rbstart`), vibration d'étape appli fermée
- 12.260.0 : la montre suit étirements, minuteur, méditation et chronomètre du téléphone (`wearRb`, champ `rb`), s'ouvre seule au démarrage (`RLWear.open`), grand chrono ouvert en touchant les chiffres du repos (option dans Options) ; 12.171.0 (branche `android`) : version Play Store `runelift-play.aab` + `runelift-montre-play.aab` (`bundleRelease` signé, pas de débogage) publiées avec l'APK de test dans la Release `android-test`

## Points d'entrée (ancien index)
- `sw.js`, `scripts/fcm_send.py`, branche `android`

## Fichiers clés
- `sw.js` : service worker (cache `FILES`, hors ligne, notifications de repos, rappels).
- `manifest.json`, `manifest-en.json`, `icon-*.png` : installation PWA.
- `index.html` « Notifications (cell + Galaxy Watch) », « Rappels d'entraînement ».
- `index.html` « Toast & modales » : `toast()` (éphémère, jamais gardé), `notice()` (toast + centre), `undoToast`.
- `index.html` « @pseudo, demandes d'ami et notifications » : centre (`notifAdd`, `S.notifs` ; `rememberToast` → `S.appMessages`, entrées `imp: 1`), filtre `ntfShown`, nettoyage unique `ntfClean` (`NTF_KEEP`, `NTF_NOISE`, `S.ntfV`).
- `index.html` « Notifications push (Firebase Cloud Messaging, appli Android) ».
- `index.html` « Téléphone Android : écran verrouillé, widget, nouvelles des amis appli fermée ».
- `index.html` « Montre (appli Runelift sur Wear OS) », « iPhone ».
- `scripts/fcm_send.py` + `.github/workflows/push.yml` : envois planifiés (stock du marchand le lundi, fin du raid le samedi).
- Branche `android` : coquille Capacitor et appli Wear OS dans `native/`. APK : Releases → `android-test`.

## Points d'entrée
- Vue : `vNotifs`. Le reste est déclenché par la séance et le service worker.
- Règle : retour d'une action du joueur = `toast()`. Événement qui arrive au joueur (récompense, social, guilde, raid, mise à jour, alerte, conflit de synchro) = `notice()` ou `notifAdd()` (social, avec clé anti-doublon).

## Dépendances
- Musculation : minuteur de repos, bouton « Série faite » sur l'écran verrouillé.
- Cardio : pouls, GPS et Health Connect passent par la coquille native.
- Social et raid : contenu des notifications push.

## Tests
- Web : `tests/notifications.test.js` (toast / notice, nettoyage, garde-fou sur le code), `tests/workout-sets-browser.js` (séance sans entrée parasite, vraie notification gardée), `tests/ux-browser.js`, `tests/ux.test.js`. Natif : sur un vrai téléphone et une vraie montre.

## Pièges
- Un nouveau fichier JS doit être ajouté à `FILES` dans `sw.js`.
- Ne jamais repasser `keep = true` par défaut dans `toast()` : le centre se remplirait de bruit. Un nouvel événement important appelle `notice()`.
- Clé de signature Android et compte de service : jamais dans le dépôt.
- Ne toucher à la branche `android` que sur demande ; l'APK n'est à réinstaller que si elle change.

## Version Play Store (12.171.0)
- `.github/workflows/android.yml` (branche `android`) : si `ANDROID_KEYSTORE_B64` est là, ajoute `signingConfigs.release` + `buildTypes.release` (pas de débogage, lint non bloquant) et lance `:app:bundleRelease :wear:bundleRelease` → `runelift-play.aab`, `runelift-montre-play.aab`. Depuis le 25 déc. 2026 ils ne sont plus dans la Release `android-test` : GitHub > Actions > « APK Android » > le dernier passage > Artifacts > `runelift-play` (compte GitHub requis, gardés 90 jours). `versionCode` = numéro du build. Dans la Play Console, la clé actuelle sert de clé d'importation (Play App Signing).

## Audit du 25 déc. 2026 : ce qui a changé sur la branche `android` (commits 23d2c98, 25357a6)
- **Nouvelles en arrière-plan** (`RLBgWorker.kt`) : une notification ne vient que d'un ami ou d'une demande d'ami, jamais d'une personne bloquée (`bl` dans l'objet de `bgSync`, `src/js/android/telephone.js`). Le nom affiché vient de MA liste d'amis (`fr`), sinon un texte neutre (« Un joueur », « Ton entraîneur », « Un client ») : jamais le champ `name` du message. Textes libres d'un ami (nom de routine) : une ligne, 40 caractères. Plus de lecture après 7 jours sans ouvrir l'appli, toutes les 6 h après 2 jours (`bgOpen`, écrit par `RLLivePlugin` à chaque retour au premier plan).
- **Jeton de connexion** : `bg({on: false})` efface `bg` et `bgRt` ; la page l'appelle aussi dès la déconnexion (`onAuthStateChanged` dans `phoneInit`) et à la suppression du compte. `android:allowBackup="false"` et `rl_data_rules.xml` (aucun transfert d'appareil) : le carnet revient du compte à la connexion. `android.yml` vérifie l'APK fabriqué.
- **GPS du cardio** (`RLGpsService.kt`) : positions écrites dans `files/rl_gps.txt` toutes les 10, relues si l'appli a été arrêtée (`load`), effacées à `stop()` et à un nouveau départ. Après une relecture, `pull` redonne tout : la page écarte seule ce qu'elle a déjà (`CardioTrack.add`). 30 min sans bouger de 30 m : verrou d'éveil relâché et GPS aux 20 s ; 3 h : le service s'arrête.
- **Health Connect** : `PluginCall.instant()` refuse une date mal formée au lieu de fermer l'appli.
- **Montre** : plus de `USE_EXACT_ALARM` ni de `USE_FULL_SCREEN_INTENT`, notification « Séance lancée » en catégorie séance. Fin du repos et fin d'étape : rappel posé dans l'appli (`restRun`, `rbRun`), montre gardée éveillée par `HrService` ou par un verrou court (`Wake`), et réveil du système exact seulement si la montre le permet (`exactOk` ; Wear OS 5 et plus : ligne « Vibrer à la seconde : autoriser » dans les Options, `exactAsk`). `native/weartest.py` refuse le réveil exact et vérifie la vibration écran éteint.
- **Fabrication** (`android.yml`) : mot de passe du fichier de clés dans le secret `ANDROID_KEYSTORE_PASSWORD` (repli sur l'ancien, avec un avertissement, tant que le propriétaire ne l'a pas changé) ; `npm ci` ; actions épinglées par empreinte ; APK distribués non débogables (`buildTypes.debug.debuggable false`) ; plus de longueur ni d'empreinte du secret dans le journal.

## Montre : interface refaite (décembre 2026, demande du propriétaire)
- L'appli montre est en **vues Android classiques** (`native/wear/…/WatchActivity.kt`, état `WS.kt`), pas en Compose ni avec un `ViewModel` : le propriétaire a choisi de garder cette base.
- Accueil hors séance : 3 pages balayées (`home` : Muscu = routine du jour + « Mes routines » `#rts`, Cardio, Méditation = respiration 4 s / 6 s guidée par vibration, montre seule, **non enregistrée dans l'appli**). Retour : page Muscu, puis sortie. Le bord ne ferme pas l'appli (`windowSwipeToDismiss` = false).
- `Halo.kt` : calque sans toucher par-dessus l'écran : anneau (séries faites, repos, souffle), points de page, éclair « Record ».
- Série : « Précédent » touché = `WS.copyPrev` ; Valider vibre ; repos `+15 s` (`rest.add` en secondes, lu par `wearCmd`) ; pendant le repos, « Ensuite › » ouvre la série suivante (`peek`), le temps restant en haut ramène au repos.
- Ordres numérotés (montre-file.js, Cmds.kt) : `{a:'q', q:[{id, n, t, a, ek, nm, sk…}]}` ; état : `wq`, `k` par exercice et par série ; une vieille montre garde `done` avec e et s.
- Record : `wearDone` appelle `livePR` et met `wearPr` ; `wearState` l'envoie (`pr`, 20 s) ; la montre le montre une fois (`WS.prFlash`). Pas de record en séance « montre seule ».
- Écran de série sans boutons − et + (choix du propriétaire) : on glisse le doigt sur le chiffre ou on tourne la lunette ; les listes s'effacent en fondu au bord rond ; les boutons ne prennent plus le focus.
- Un côté à la fois et supersets : la page envoie `ss`, `un`, `ur` par exercice (`wearExtra`), `h` par série à moitié faite, `ssm` / `rss` ; la montre valide en deux (`WS.done` : `halfP` en attendant le téléphone, `h` en séance montre seule), affiche « Côté 1 / Côté 2 » sur le bouton, et en superset passe à l'exercice suivant du groupe avec le même calcul de repos que `case 'done'` d'`index.html` (à garder pareils).
- Options : « Écran allumé » (`WS.awake`, gardé sur la montre) ; les actions qui effacent n'ont pas de rouge : contour, croix, confirmation (`danger`).
- Essai : `native/weartest.py` (`[test-montre]` dans le message de commit), captures sur la branche `captures-montre`. La lunette n'est pas testable sur l'émulateur (`input rotaryencoder` inconnu).

## Montre : accueil refait (12.274.0, demande du propriétaire, inspiré de MyFitnessPal)
- Quatre pages (`WS.PAGES` = `t`, `e`, `r`, `n`) : Aujourd'hui (cartes empilées, une par activité non faite, « Journée terminée » sinon), Entraînement (routines, celle du jour en premier, puis cardio), Récup (étirements, respiration, chronomètre, minuteurs), Nutrition (cartes : anneau des calories restantes + P/G/L, eau, « Souvent » = `fd.top` par 3, ajout rapide).
- Cartes empilées : `cardPage()`, `cards(k, list)`, `vc` (carte par page), `vcMove` (balayage vertical ou lunette, `rotAcc`), points à droite `Halo.vpages`. Anneau : `Ring.kt`.
- Ajout rapide : `detail = "#kcal"`, `qaStep` 0 à 3 (calories, puis protéines, glucides, lipides facultatifs, « Passer »), lunette = ±10 kcal ou ±1 g, `WS.dayKcal` ; aliment fréquent : `WS.dayFood` (affiche « Ajouté » 5 s).

## Montre : séances hors musculation et ouverture automatique (12.260.0)
- Web : `wearRb()` → champ `rb` de l'état (voir CLAUDE.md, « Montre, séances hors musculation ») ; commandes `rb` → `wearRbCmd`. Le chronomètre en pause n'est montré que 2 minutes (sinon la montre resterait bloquée dessus).
- Montre (branche `android`) : `WS.rb()` (ignoré pendant une séance de muscu), écran `rbView` de `WatchActivity.kt` (temps compté sur la montre à partir de `e` / `t0`, vibration quand `k|n|s` change), `WS.rbCmd`. Démo d'émulateur : option `rl_rb` (`st`, `pz`, `tm`, `ch`).
- Ouverture : `RLWearPlugin.open` (téléphone) lance `runelift://montre/ouvrir` par `RemoteActivityHelper` (dépendance `wear-remote-interactions` dans `patch_android.py`) et envoie `/rl/open` ; `WatchListener.openNow` tente l'ouverture directe ; la notification plein écran reste le secours. Jamais vérifié sur une vraie montre : selon le modèle, Wear OS peut refuser l'ouverture et ne montrer que la notification.
- Écran de repos : plus de bouton « Chrono sur le téléphone » (il sortait de l'écran rond). Toucher les chiffres du repos ouvre le grand chrono du téléphone (`WS.bigTimer`) si l'option « Chrono sur le téléphone : oui / non » d'Options est allumée (`WS.bigTap`, allumée au départ ; choix du propriétaire, build 116).
- 12.264.0 (build 117) : pages d'accueil 4 et 5 de la montre (`homeStretch`, `homeTimers`), listes `sts` / `tms`, commande `rbstart`. Vibration d'étape : plus dans `rbView` mais dans `WS.rbChanged` (appelé par `WS.update`, donc aussi appli fermée), avec l'usage « alarme » (`WS.buzz(…, true)`), sinon Android ignore une vibration venue de l'arrière-plan ; plus un réveil exact `RbAlarm` posé à l'heure de fin `e` (permissions `USE_EXACT_ALARM`, `SCHEDULE_EXACT_ALARM` jusqu'à Android 12) ; `rbdone` évite la double vibration. À dire à Google Play si la fiche le demande : l'appli montre est un minuteur.
- 12.273.0 (build 120 et plus) : page « Aujourd'hui » (`homeToday`, ajout rapide `kcalView`) et tuile `RLTile` (bouton « + Eau » en `LoadAction`, identifiant neuf à chaque dessin, compté une fois par `rl_tile`/`done`) ; ordre et pages cachées de l'accueil (`WS.pageOrder`, `pageHidden`, `pagesShown`, réglages `pgs`/`pgh`, écran `orderView`) ; couleur par page = nuance de l'accent (`pcol`) ; arrêter une séance suivie (`rbStop`, `WS.rbCmd(end|quit)`) ; écart d'horloge téléphone/montre (`WS.offSample`, `ptime`).

## Montre et Play Store (2026-12-21)
- `native/wear/build.gradle` vise Android 35 (exigé pour une nouvelle appli de montre depuis le 31 août 2026) ; l'appli téléphone vise 36 (modèle Capacitor 8.6).
- `versionCode` de la montre = 1000000 + numéro de build (`android.yml`) : avant, toujours 1, ce que le Play Store aurait refusé au 2e envoi (même identifiant `app.runelift` que le téléphone).
- L'émulateur du test est en Android 33 : les images de montre 35 et 36 sont introuvables. Le comportement sur Android 35 et plus est donc à vérifier sur une vraie montre.
