# Sauvegarde et synchronisation

## Fichiers clés
- `index.html` « État » : `seed()`, `migrate()`, objet `S`.
- `index.html` : `saveLocal()` (stockage du navigateur, différé), `save()` (sauvegarde + caches de rendu).
- `index.html` « Sauvegarde automatique Firebase (sans fenêtre Google) » : fusion entre appareils (`CB_CHUNK`, `CB_LIST_KEYS`, `CB_BALANCES`, `CB_DEVICE_FIELDS`).
- `index.html` « Photos dans la sauvegarde Runelift ».
- `index.html` « Sauvegarde automatique Google Drive », « Sauvegarde automatique dans un Gist GitHub privé ».
- `index.html` « Import / export » : fichiers et CSV.
- `firestore.rules` : copie publique des règles (à publier à la main dans la console Firebase).

## Points d'entrée
- Tout module : modifier `S`, puis `save()`.
- Réglages → Sauvegarde ; état nuage dans `S.cloud`.

## Dépendances
- Tous les domaines (c'est le pont principal). Le donjon range sa run dans `S.rogue`.
- Firebase : `fbDb()`, `fbMe()` partagés avec le social, la guilde et le raid.

## Tests
- `tests/data-integrity.js` (deux appareils : carnet, progression, photos, chat), `tests/raid-firestore.test.js`.

## Pièges
- Jetons GitHub et Google : jamais dans une sauvegarde ni dans le dépôt.
- Plan Spark : lecture avant écriture, écritures groupées, pas de boucle de lecture.
- Tout nouveau champ de `S` doit rester petit et survivre à `migrate()` et à la fusion.
