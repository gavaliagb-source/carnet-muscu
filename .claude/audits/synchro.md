# Audit : Sauvegarde et synchro

Sauvegarde du téléphone, Firebase, Drive, Gist, fusion entre appareils. Le domaine le plus risqué : il touche aux données de tout le monde.
Comment c'est fait : `.claude/domaines/synchro.md`.

## Fragile (à lire avant de toucher)
- Un champ que l'appli change seule sur chaque appareil doit être dans `CB_AUTO`, sinon faux conflit à chaque synchro.
- Une liste doit avoir une clé dans `CB_LIST_KEYS`, sinon un appareil écrase l'autre.
- Ne jamais envoyer avant d'avoir lu : un appareil neuf effacerait le nuage.
- Après un retour en arrière, l'ancienne appli reçoit des données de la plus récente : ne jamais supposer qu'un champ inconnu est faux.

## Si ça casse
| Signe | Où regarder | Quoi faire |
|---|---|---|
| « Conflit de synchronisation » à répétition | `conflictPaths`, `accountConflicts` : quel champ ? | L'ajouter à `CB_AUTO` ou `CB_LIST_KEYS` ; `tests/sync-conflict.test.js` |
| Données qui reculent | `mergeData`, `reconcileAccount` | ARRÊTER : retour en arrière, puis `tests/data-integrity.js` |
| Rien ne se sauvegarde | `cbPush`, règles Firestore, quota Spark | Console Firebase > Utilisation |

## Trouvé par les audits
- 22 déc. 2026 : analyse automatique du code et ouverture de tous les écrans : rien de cassé.

<!-- mesure -->
## Ce que les tests vérifient (mesuré le 2026-12-22, refaire avec `node scripts/couverture.js`)
71 fonctions sur 113 tournent dans au moins un test d'écran (63 %). Tests à lancer d'abord : `tests/data-integrity.js`, `tests/food-browser.js`, `tests/playstore-browser.js`, `tests/tour-browser.js`, `tests/en-scan.js`.

Jamais lancées par un test d'écran (à vérifier à la main si on y touche, ou écrire le test) :
- `src/js/synchro/import-export.js` : monthIdx, hm12, importHevyCsv, importFile
- `src/js/synchro/gist.js` : cfile, slug, profLabel, backupBody, gh, cloudPush, cloudFetch, hPhDrop, phRestore, cloudRestoreData, cloudConnect, cloudPick, cloudNew, cloudCard
- `src/js/synchro/drive.js` : gdReady, gdTok, gdLoadLib, gdAuthNative, gdAuth, gdWho, gdApi, gdFind, gdPush, gdPushPhotos, gdPullPhotos, gdSync, gdConnect, gdRestore, gdRestoreData, gdCard
- `src/js/synchro/firebase.js` : cbMeta, cbRestore, cbEnable
- `src/js/synchro/photos.js` : cpDeletePhoto, phLight, cpGone, cpRetireDrive, cpFromDrive
<!-- /mesure -->
