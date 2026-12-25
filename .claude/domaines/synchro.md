# Sauvegarde et synchronisation

Code : `src/js/synchro/`, `src/css/synchro/` et les fichiers JS listés dans `src/domaines.json`. Dans ce texte, « `index.html` : … » veut dire « dans `src/` » (`node scripts/build.js --ou nom`). Audit, dépannage : `.claude/audits/synchro.md`.

## État : Stable, conflits à tester sur 2 appareils
- **Consentement aux données de santé (2026-12-23)** : `src/js/synchro/consentement-sante.js` (`hconsOk`, `hconsAsk`, `hconsPick`, `hconsOff`). `S.settings.hcons` (date) obligatoire avant tout envoi : `cbSyncBackup` (sauf `pullOnly`) et `cpSync` ne poussent rien sans lui ; `cbEnable` demande l'accord avant `CB().on`. Refus ou retrait = `S.cb.on = false`. Fenêtre automatique au plus une fois par heure, jamais en séance ni par-dessus une autre fenêtre. Page `sante.html`. Test `tests/consentement-sante-browser.js` ; les tests qui synchronisent mettent `hcons`.
- 24 déc. : stockage solide (`src/js/synchro/stockage.js`) : `saveLocalNow` → `carSave` (localStorage tout de suite, copie IndexedDB `runelift-carnet`/`etat` au plus toutes les 5 s ; localStorage plein : IndexedDB d'abord, puis version allégée `carLite` + `KEY_LITE`) ; `carBoot` à l'ouverture (storage.persist, relit le carnet complet si `KEY_LITE`, n'écrit rien avant : `carReady`, `carWait`) ; `carClear` pour Tout effacer et la suppression du compte. Test `tests/stockage-browser.js`. Décidé : pas de copie de l'appli dans l'APK (l'adresse changerait et chaque carnet local repartirait vide)
Les changements récents, du plus neuf au plus vieux (garder 8 lignes au plus, le reste est dans `.claude/journal.md`) :
- 12.288.0 : relecture complète : repère de synchro vérifié (`S.cb.br`), carnet illisible gardé (`KEY_SOS`), gains datés payés une fois, restauration d'un fichier abîmé refusée, imports Hevy et Strong exacts
- 12.285.0 : plus de faux conflit quand deux appareils créent la même notification ou paient la même médaille
- 12.128.0 : `xpbOld` fusionné, sauvegarde sans routines acceptée
- 12.15.6 : plus de faux « Synchronisé depuis ton autre appareil » à chaque ouverture (repère d'envoi écrit tout de suite)
- 12.14.2 : fenêtre de conflit avec les deux dates ; vidéo d'exercice rangée par identité d'exercice

## Points d'entrée (ancien index)
- `index.html` : `save`, `saveLocal`, Firebase, Drive, Gist

## 12.128.0 : fin de l'audit du 15 décembre
- `mergeData` fusionne aussi `S.xpbOld` (le mois avec le plus de clés gagne) puis regroupe ; la fusion à 3 voies règle `xpbOld` toute seule (`CB_AUTO`).
- Chargement : une sauvegarde sans `routines` (mais avec `history`) n'est plus ignorée ; `migrate` ne plante plus sans `routines`.

## Fichiers clés
- `index.html` « État » : `seed()`, `migrate()`, objet `S`.
- `index.html` : `saveLocal()` (stockage du navigateur, différé), `save()` (sauvegarde + caches de rendu).
- `index.html` « Sauvegarde automatique Firebase (sans fenêtre Google) » : fusion entre appareils (`CB_CHUNK`, `CB_LIST_KEYS`, `CB_BALANCES`, `CB_DEVICE_FIELDS`).
- Même bloc : conflits (`CB_AUTO`, `conflictPaths`, `accountConflicts`), fenêtre `cbConflictAsk` (dates `S.cb.lt` et `meta.t`), choix `cbConflictPick` → `S.cb.pick`, actions `cb-keep`, `cb-later`, `cb-conflict`.
- `index.html` « Photos dans la sauvegarde Runelift ».
- `index.html` « Sauvegarde automatique Google Drive », « Sauvegarde automatique dans un Gist GitHub privé ».
- `index.html` « Import / export » : fichiers et CSV.
- `firestore.rules` : copie publique des règles (à publier à la main dans la console Firebase).

## Points d'entrée
- Tout module : modifier `S`, puis `save()`.
- Réglages → Sauvegarde ; état nuage dans `S.cloud`.
- Conflit : `cbSyncBackup` s'arrête AVANT toute fusion ou envoi si les deux côtés ont changé la même donnée (`S.cb.conflict`), puis fusionne selon le choix (le reste des deux côtés est gardé).

## Dépendances
- Tous les domaines (c'est le pont principal). Le donjon range sa run dans `S.rogue`.
- Firebase : `fbDb()`, `fbMe()` partagés avec le social, la guilde et le raid.

## Tests
- `tests/data-integrity.js` (deux appareils : carnet, progression, photos, chat ; `conflictBetweenDevices` : conflit, choix, vidéo d'exercice ; harnais `connectDevices`), `tests/sync-conflict.test.js`, `tests/raid-firestore.test.js`.

## Pièges
- Jetons GitHub et Google : jamais dans une sauvegarde ni dans le dépôt.
- En direct entre appareils (12.328) : direct.js écoute `private/<uid>` quand `S.cb.multi` est récent ; champs `lv_<appareil>` = présence ; `cbQueue` envoie en 1,2 s si `cbFast()`.
- Plan Spark : lecture avant écriture, écritures groupées, pas de boucle de lecture.
- Tout nouveau champ de `S` doit rester petit et survivre à `migrate()` et à la fusion.
- Modèle v2 (12.19) : `migrate()` appelle `migrateToV2()` (sans effet la deuxième fois ; ce qu'un appareil pas à jour renvoie, `attr.stones`, `forge.lv`, `eq`, est repris puis retiré). Fusion : `mats.*` et `familiars.list.*.xp` s'additionnent (`CB_BALANCES`), `village.*` et `inv.weapons.*.lv` gardent le plus haut (`CB_HIGHEST`), `act` et `v2` sont dans `CB_AUTO`.
- 12.285.0 : `notifs` et `notifSeen` sont dans `CB_AUTO` ; `medG` (médailles payées) est une liste à clé (`CB_LIST_KEYS`) et `reconcileAccount` ne compte l'Or d'une même médaille qu'une fois. Avant, une même récompense obtenue sur deux appareils bloquait la synchro (échecs au hasard de `data-integrity.js`). Une fenêtre ouverte met la synchro en attente (`cbDeferred`) : dans les tests à deux appareils, l'heure est fixée à midi (`MIDI`), car une séance après 21 h ouvre une récompense.
- Un champ que l'appli change toute seule sur chaque appareil doit aller dans `CB_AUTO`, sinon il déclenche un faux conflit à chaque synchro.
- Préférences par exercice (`exYt`, `exerciseMedia`, `side`…) : clé `exerciseKey(nom)` et lecture par `exercisePreference`, jamais le nom affiché (il change avec la langue).
