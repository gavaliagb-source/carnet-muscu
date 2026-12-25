# Audit : Sauvegarde et synchro

Sauvegarde du téléphone, Firebase, Drive, Gist, fusion entre appareils. Le domaine le plus risqué : il touche aux données de tout le monde.
Comment c'est fait : `.claude/domaines/synchro.md`.

## Fragile (à lire avant de toucher)
- Deux onglets sous Safari : une lecture en cours coupée par le rechargement de l'onglet (« due to access control checks ») faisait rater l'essai une fois sur deux ; ce message est maintenant ignoré, ce n'est pas une erreur de l'appli.
- Deux onglets sous Firefox : `tests/onglets-browser.js` a raté une fois sur GitHub (25 déc. 2026, graine 5 : série cochée puis onglet rechargé tout de suite, série perdue), sans se reproduire ensuite. L'écriture est différée de 400 ms (`saveLocal`) et rattrapée au `pagehide` : c'est le premier endroit à regarder. Tant que ce n'est pas compris, ne pas allonger ce délai.
- `tests/sauvegarde-morceaux-browser.js` compare la sauvegarde relue au carnet de l'appareil, au caractère près. Tout réglage du compte que l'appli change seule pendant un envoi (visite guidée notée « vue », rangement des premières secondes) fausse cette comparaison sans que ce soit une panne : l'appli renvoie le changement à l'envoi suivant (`cbQueue`). L'essai neutralise donc les visites guidées et attend que le carnet soit au repos ; en cas d'écart, il montre l'endroit. Une nouvelle fonction qui écrit dans les réglages du compte sur une minuterie peut le refaire échouer de temps en temps sur GitHub.
- Sauvegarde par morceaux (25 déc. 2026) : seuls les morceaux changés partent. `c.ps` = empreintes (`cbSum`) des morceaux du serveur, valables seulement pour la révision `c.ps.r` (notre dernier envoi ou notre dernière lecture, `cbReadData`). Ne jamais écrire un morceau hors de la transaction de `cbSyncBackup`. L'ordre du texte (`CB_FIRST`, `CB_LAST` dans `accountBody`) décide de ce qui est renvoyé ; `cbClean` accepte aussi l'ancien ordre tant qu'aucun envoi n'a eu lieu. Pendant une séance : un envoi par 5 minutes (`cbSlow`), sauf si un autre appareil est ouvert (`cbFast`).
- Consentement santé : tout nouveau chemin qui envoie la sauvegarde ou des photos en ligne doit vérifier `hconsOk()` (RGPD art. 9, Washington). Un test qui synchronise doit mettre `S.settings.hcons`.
- Un champ que l'appli change seule sur chaque appareil doit être dans `CB_AUTO`, sinon faux conflit à chaque synchro.
- Une liste doit avoir une clé dans `CB_LIST_KEYS`, sinon un appareil écrase l'autre.
- Ne jamais envoyer avant d'avoir lu : un appareil neuf effacerait le nuage.
- Stockage : `KEY_LITE` présent = localStorage n'a que la version allégée ; le carnet complet est dans IndexedDB (`runelift-carnet`). Ne jamais écrire le carnet avant la fin de `carBoot` (`carReady`), sinon l'allégé écraserait le complet. Ne jamais changer l'adresse de l'appli (APK qui charge une copie locale, autre domaine) sans migrer les carnets : chaque joueur repartirait vide.
- Un repère de synchro ne vaut que pour le carnet qui l'a écrit (`S.cb.br`) : ne jamais s'en servir sans le vérifier.
- Après un retour en arrière, l'ancienne appli reçoit des données de la plus récente : ne jamais supposer qu'un champ inconnu est faux.

## Si ça casse
| Signe | Où regarder | Quoi faire |
|---|---|---|
| « Conflit de synchronisation » à répétition | `conflictPaths`, `accountConflicts` : quel champ ? | L'ajouter à `CB_AUTO` ou `CB_LIST_KEYS` ; `tests/sync-conflict.test.js` |
| Un joueur dit avoir tout perdu | Clé `carnet-muscu-v1-secours` du téléphone, sauvegarde en ligne | Ne rien effacer : une version qui sait lire le carnet le remet toute seule |
| Données qui reculent | `mergeData`, `reconcileAccount` | ARRÊTER : retour en arrière, puis `tests/data-integrity.js` |
| Données effacées ou différentes entre deux onglets | `tabReady`, `tabMerge`, `tabWrote` (`src/js/synchro/onglets.js`) | `tests/onglets-browser.js` |
| L'autre appareil ne se met pas à jour en quelques secondes | `cbLiveWatch`, `cbFast`, `cbLivePull` (`src/js/synchro/direct.js`) ; `S.cb.multi` noté ? écran affiché ? | `tests/direct-browser.js` |
| Rien ne se sauvegarde | `cbPush`, règles Firestore, quota Spark | Console Firebase > Utilisation |
| Vieilles séances disparues à l'ouverture | `carBoot`, `KEY_LITE`, base IndexedDB `runelift-carnet` | `tests/stockage-browser.js` |
| Sauvegarde illisible sur un autre appareil (« backup-changed » sans fin) | `cbSum`, `c.ps`, `cbReadData` : un morceau du serveur ne correspond plus à la fiche de tête. Forcer un envoi complet : effacer `S.cb.ps` puis « Sauvegarder maintenant » | `tests/sauvegarde-morceaux-browser.js` |
| Carnet de plus de 9 Mo qui ne part plus | `CB_TX_MAX` (10 Mio par transaction) ; à faire avant qu'un joueur y arrive : une fiche par mois d'historique | `tests/sauvegarde-morceaux-browser.js` |

## Trouvé par les audits
- 25 déc. 2026 (audit externe) : la sauvegarde renvoyait tout le carnet à chaque série cochée ; les erreurs de la base étaient avalées (`fbErr`, `src/js/synchro/erreurs-en-ligne.js`) ; la suppression de compte laissait les partages par lien et supprimait le compte même après une panne de réseau. Reste : plus de 13 morceaux changés d'un coup = envoi refusé avec un message (pas de découpage en plusieurs transactions : risque de sauvegarde incohérente).
- 25 déc. 2026 : synchro en direct entre appareils. Budget Spark à garder : aucune écoute pour un compte sur un seul appareil, envoi rapide seulement si l'autre appareil est là, présence écrite au plus toutes les 4 minutes, rien au repos (le test le vérifie). Essayé avec une fausse base seulement : pas avec deux vrais appareils.
- 24 déc. 2026 : dans un navigateur, deux onglets ouverts gardaient chacun leur propre carnet ; le premier enregistrement de l'onglet resté derrière effaçait la séance faite dans l'autre. Toute écriture du carnet passe maintenant par `saveLocalNow`, qui réunit d'abord ce que l'autre onglet a écrit. Ne jamais écrire KEY dans localStorage par un autre chemin sans `tabWrote`.
- 22 déc. 2026 (12.288.0) : les cinq fichiers de `src/js/synchro/` relus en entier. Corrigé :
  - vieil onglet ou appli fermée au mauvais moment : le repère commun (IndexedDB) était plus récent que le carnet, et les séances de l'autre étaient effacées du téléphone ET du cloud. Le carnet retient maintenant son repère (`S.cb.br`). Test : `staleTab` de `tests/data-integrity.js`.
  - carnet local illisible : remplacé par un carnet vide au premier enregistrement. Il est maintenant mis de côté (`carnet-muscu-v1-secours`) et revient tout seul (`load`).
  - même gain daté sur deux appareils (défi, podium, mise) : faux conflit et Or compté deux fois (`xpb` dans `CB_AUTO`, `reconcileAccount`).
  - restauration d'un fichier vide ou d'une réponse d'erreur : effaçait tout ; `restoreAll` la refuse.
  - imports : charges de Hevy arrondies au demi (11,25 devenait 11,5), minuteurs de repos de Strong comptés comme des séries.
- Accepté : Drive et Gist ne servent plus qu'aux très anciens comptes, leurs textes sont en français seulement. Deux onglets ouverts en même temps écrivent dans le même carnet local ; le cloud réunit les deux.

<!-- mesure -->
## Ce que les tests vérifient (mesuré le 2026-12-22, refaire avec `node scripts/couverture.js`)
92 fonctions sur 113 tournent dans au moins un test d'écran (81 %). Tests à lancer d'abord : `tests/data-integrity.js`, `tests/sauvegarde-browser.js`, `tests/food-browser.js`, `tests/playstore-browser.js`, `tests/tour-browser.js`.

Jamais lancées par un test d'écran (à vérifier à la main si on y touche, ou écrire le test) :
- `src/js/synchro/gist.js` : slug, profLabel, hPhDrop, cloudConnect, cloudPick, cloudNew, cloudCard
- `src/js/synchro/drive.js` : gdReady, gdLoadLib, gdAuthNative, gdAuth, gdConnect, gdCard
- `src/js/synchro/firebase.js` : cbMeta, cbRestore, cbEnable
- `src/js/synchro/photos.js` : cpDeletePhoto, phLight, cpGone, cpRetireDrive, cpFromDrive
<!-- /mesure -->
