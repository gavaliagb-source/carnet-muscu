type: correctif
fr: Montre : le repos, les étirements, les minuteurs et le cardio affichent maintenant le même temps que le téléphone (installe la nouvelle version Android sur le téléphone et la montre).
fr: Repos : le bouton « -15 s » est suivi par la montre, et le chrono arrive à zéro exactement avec le son.
en: Watch: rest, stretching, timers and cardio now show the same time as your phone (install the new Android version on both phone and watch).
en: Rest: the "-15 s" button now carries over to the watch, and the timer hits zero exactly with the sound.
journal: Minuteurs de la montre en retard : `wearLive` (montre.js, message léger `RLWear.live`), `restLeft` (minuteur.js, arrondi vers le haut), `timer-sub` prévient la montre et l'écran verrouillé, `wearRbTick` toutes les 200 ms, `ping` ignoré par `wearCmd`. Branche `android` : `Clock.kt`, `WS.sync/pong/live/reclock`, `beat`, `PhoneWearListener` (ping), `native/clocktest.sh`. Test : `montre-browser`.
