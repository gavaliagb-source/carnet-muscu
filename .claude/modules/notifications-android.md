# Notifications, Android, montre

## Fichiers clés
- `sw.js` : service worker (cache `FILES`, hors ligne, notifications de repos, rappels).
- `manifest.json`, `manifest-en.json`, `icon-*.png` : installation PWA.
- `index.html` « Notifications (cell + Galaxy Watch) », « Rappels d'entraînement ».
- `index.html` « Notifications push (Firebase Cloud Messaging, appli Android) ».
- `index.html` « Téléphone Android : écran verrouillé, widget, nouvelles des amis appli fermée ».
- `index.html` « Montre (appli Runelift sur Wear OS) », « iPhone ».
- `scripts/fcm_send.py` + `.github/workflows/push.yml` : envois planifiés (stock du marchand le lundi, fin du raid le samedi).
- Branche `android` : coquille Capacitor et appli Wear OS dans `native/`. APK : Releases → `android-test`.

## Points d'entrée
- Vue : `vNotifs`. Le reste est déclenché par la séance et le service worker.

## Dépendances
- Musculation : minuteur de repos, bouton « Série faite » sur l'écran verrouillé.
- Cardio : pouls, GPS et Health Connect passent par la coquille native.
- Social et raid : contenu des notifications push.

## Tests
- Web : `tests/ux-browser.js`. Natif : sur un vrai téléphone et une vraie montre.

## Pièges
- Un nouveau fichier JS doit être ajouté à `FILES` dans `sw.js`.
- Clé de signature Android et compte de service : jamais dans le dépôt.
- Ne toucher à la branche `android` que sur demande ; l'APK n'est à réinstaller que si elle change.
