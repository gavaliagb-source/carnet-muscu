# Infra, tests, site vitrine

## 12.252.0 : saisie de l'appli et règles bornées
- `askText(question, valeur, {max, num, ok})` (`index.html`, à côté d'`askConfirm`) : fenêtre de saisie de l'appli, promesse du texte ou `null`. Plus aucun `prompt()` (garde dans `tests/ux.test.js`, parcours dans `tests/saisie-browser.js`). Dans un test, ne jamais attendre dans `page.evaluate` une fonction qui attend `askText` (elle ne finit qu'à la réponse).
- `firestore.rules` : `optStr(champ, n)` = champ facultatif mais borné. `inbox`, `bugs`, `reports`, `handles` ont une liste fermée de champs. Avant de pousser un changement de règles sur `main` (publié tout de suite par `rules.yml`), le pousser sur une branche : `rules-test.yml` joue l'émulateur sur toute branche.

## 12.248.0 : tour complet du 19 décembre
- **Fenêtres selon la date** : une fenêtre qui s'ouvre seule selon le jour (annonce d'événement `evAnnounce`, avertissement santé `hlthNote`) ne doit jamais s'ouvrir pendant un test automatisé (`navigator.webdriver`), sinon toute la vérification GitHub casse le jour où l'événement commence (arrivé le 20 décembre 2026 avec « Le festin du géant »). Pour la tester : drapeau `window.evTest` / `window.hlthTest` et horloge fixée (`page.clock.install`), voir `tests/event-browser.js`.
- **Touchers rapides** (`index.html`, avant `go()`) : `tapKey(cible)` = le bouton sous le doigt, `tapCtx()` = l'écran (pile, vue, fenêtre du dessus par son titre sans chiffres, `#ob`, visite, coffre, écran du Donjon). Un 2e toucher au même endroit (28 px, 350 ms, `e.timeStamp`) est ignoré si l'écran ou le bouton a changé ; même bouton (− / +) et ← / × : jamais bloqués. Coupée sous `navigator.webdriver` sauf `window.rlTapOn` (`tests/taps-browser.js`). Le Puits des Runes garde sa propre garde.
- Un bouton qu'on touche plusieurs fois de suite ne doit pas bouger : pas de hauteur de fenêtre qui change au 1er toucher (grimoire : boutons Annuler / Graver toujours là, grisés).
- `norm()` et `exToken()` gardent leur résultat (`NORM_C`, `TOK_C`, 6 000 textes au plus) : ne jamais les rendre dépendants de l'état.
- `sw.js` : rien d'un autre site demandé par `fetch` n'est gardé, ni une adresse du site avec `?t=`.
- `tests/tour-browser.js` : toute nouvelle vue de `VIEWS` ou panneau de `SETP` y passe d'office ; un nouvel écran ouvert par une fonction s'ajoute à sa liste.
- Tests automatisés : `obClose()` retire l'accueil tout de suite (sinon un test rapide arrive pendant le fondu).

## 12.128.0 : fin de l'audit du 15 décembre
- `stats.js` ajouté (`<script src>`, `FILES`, `check_syntax.py`). Code mort retiré d'`index.html` et `guild.js` (balayage : aucune mention ailleurs, tests compris).
- `sw.js` : images de l'appli en cache d'abord sans revérification ; méditation hors ligne (cache `carnet-med` : voix guidées + dernière ambiance).
- Nouveau test `tests/xp-history.test.js` (CI).

## 12.127.0 : audit du 15 décembre
- Publication automatique des règles : `.github/workflows/rules.yml` + `firebase.json` (secret `FIREBASE_SA`, compte de service : Administrateur Firebase Rules, Consommateur Service Usage, Lecteur Firebase). Sans secret : avertissement, rien de publié.
- Nouveaux fichiers `i18n-en.js`, `food.js`, `coach.js` (dans `<script src>` avant le grand script, `FILES` de `sw.js`, `scripts/check_syntax.py`). Fichiers de l'ancien raid retirés.
- Test statique `tests/firestore-rules.test.js` (pas d'émulateur Firestore ici : `storage.googleapis.com` est bloqué ; la publication GitHub compile les règles).
- `sw.js` : cache `carnet-muscu-v14` (anciennes images effacées une fois), images d'exercice demandées en CORS, réponses opaques retirées de `carnet-img`.

## Fichiers clés
- `runelift-config.js` : `APP_VERSION`, `APP_DISPLAY_VERSION`, vitesses du donjon, version des règles de raid.
- `village.js` + `assets/village/` : écran du Village (`tests/village.test.js`, `tests/village-browser.js`).
- `runelift-v2.js` : modèle de données v2 et récompenses d'activité (pur, testé par `tests/runelift-v2.test.js` et `tests/v2-browser.js`).
- `version.json`, `changelog.json` : version publiée (doit égaler `APP_VERSION`).
- `scripts/check_syntax.py` : `node --check` sur le grand script de `index.html` et sur chaque fichier JS listé.
- `.github/workflows/verif.yml` : syntaxe (annule un push cassé), tests unitaires, tests navigateur.
- `.github/workflows/push.yml` + `scripts/fcm_send.py` : notifications planifiées.
- `tests/*.test.js` (Node) et `tests/*.js` (Playwright, serveur local sur 8770).
- `runelift.html`, `site/`, `privacy.html` : page de présentation et confidentialité.
- `LISEZMOI.md`, `AGENTS.md`, `REPRISE.md` (règles, publication, Journal), `STATUS.md`.
- Images : `assets/dungeon/`, `rd/`, `ban/`, `comp/`, `boss/`, `cls/`, `emb/`, `frm/`, `chest/`, `pot/`, `wp/`, `shop/`.
- `index.html` « Signalement automatique des bugs », « Mesure d'usage anonyme ».

## Points d'entrée
- Publier : voir `REPRISE.md` section 4 et « Commandes exactes » de `CLAUDE.md`.

## Dépendances
- Tous les modules : un fichier JS ajouté doit entrer dans les `<script src>` de `index.html`, `FILES` de `sw.js`, `check_syntax.py` et la liste de tests de `verif.yml`.

## Tests
- `tests/en-scan.js` (anglais), `tests/ux.test.js` (version affichée), `tests/rogue-engine.test.js` (chaque image annoncée existe).

## Pièges
- `check_syntax.py` n'affiche rien en cas d'erreur de certains fichiers : exiger « Syntaxe OK ».
- Dépôt public : aucun secret, aucun courriel privé.
- Poids des images : WebP compressé (limite testée pour `assets/dungeon/`).
- Piège des tests de synchro (`data-integrity.js`) : ne jamais déduire la fin d'un envoi de `!S.cb.conflict && S.cb.hash === S.cb.rh` (état intermédiaire trompeur pendant `cbSyncBackup`). Attendre `!cbBusy` et une révision nouvelle (helper `keep`), puis vérifier le cloud simulé. Pour reproduire une course de la CI : `Emulation.setCPUThrottlingRate` (×4 à ×8) sur les pages et lancer le scénario en boucle.
- Voix de méditation (12.239.0) : plus de workflow ; les fichiers viennent de `scripts/med/build_audio.py` (voix Laomedeia enregistrée dans AI Studio par le propriétaire). Ancien `.github/workflows/generate-meditation-voices.yml` (edge-tts) retiré et les pousse dans `assets/meditation/`.

## 12.166.0 : page en cache plus vieille que les scripts (iPhone)
- Le service worker sert la page depuis le cache et les scripts frais. Avant, la copie de la page n'était pas attendue (iOS coupait avant l'écriture) et rien ne voyait l'écart : nouveaux écrans avec l'ancien style.
- `<meta name="rl-page" content="<APP_VERSION>">` dans `index.html`, à changer à chaque version (vérifié par `tests/ux.test.js`). Script en ligne après `runelift-config.js` : si la page ≠ `APP_VERSION`, page fraîche (`no-store`) remise dans les caches `carnet-muscu-*`, puis un seul rechargement par session (`sessionStorage` `rl-pagefix-<version>`).
- iPhone (`html.ios`) : `maximum-scale=1` ajouté au viewport (pas de zoom en touchant un champ ; le pincement reste permis sur iOS).
- Test : `tests/stale-page-browser.js` (dans `verif.yml`).

## 12.168.0 : mises à jour
- Site : `checkUpdate(manual)` lit `version.json`. Dans les 15 s après l'ouverture, sans séance ni fenêtre : `updApply` (mise à jour du service worker, page fraîche par `window.rlInstall`, rechargement ; une fois par version et par session, `cm-upd-<v>`). Sinon : bandeau `#updbar` (« Mettre à jour » / ×). Vérifie au démarrage, toutes les 20 min et au retour dans l'appli.
- APK : la branche `android` ajoute `RuneliftAPK/<run_number>` à l'agent utilisateur (`capacitor.config.json` `android.appendUserAgent`), met `versionCode` = numéro de build et nomme la Release « Runelift Android (test) · build N ». `apkCheck` lit ce titre (API GitHub, 6 h de cache `rl-apk`) ; APK plus vieux ou sans numéro → bandeau « Télécharger » (lien `runelift-test.apk`, ouvert hors de l'appli).
- Test : `tests/update-browser.js`.


- `tests/playstore-browser.js` (12.171.0) : Signaler du Coach (courriel sans compte), règles de la communauté (refus, acceptation, moins de 16 ans), signalement depuis le chat de guilde, avertissement santé une fois (`window.hlthTest`).
- Fiche Play Store : `scripts/store-shots.js <url> <dossier> fr|en` (données d'exemple, captures 1080 × 1920) puis `scripts/store-compose.js <captures> <sortie>` (titres, image de présentation 1024 × 500).
- **12.178.0 : vieux fichiers de GitHub Pages** : jusqu'à 10 minutes après un déploiement, une adresse sans « ? » peut rendre l'ancien fichier alors que `version.json?t=` annonce le nouveau. `rlInstall(v)` (tête d'`index.html`) prend tout avec `?u=`, vérifie le numéro de la page et de `runelift-config.js`, écrit les caches `carnet-muscu-*` et `__pin.json` ; `sw.js` (`pinned`) sert ces copies 15 minutes ; toute demande avec `?u=` passe sans cache. Les scripts doivent rester écrits `<script src="nom.js"` (lus par une expression régulière). Test : `update-stale-browser` (son propre serveur).

## Publier seulement si les tests passent (2026-12-21, choix du propriétaire)
- `verif.yml` : `code` (syntaxe, **tous** les `tests/*.test.js`), `ecrans` (tous les `tests/*-browser.js` + `data-integrity`, `exercise-identity`, `en-scan`, en 4 parts parallèles), puis `publier` (envoie le site à GitHub Pages) seulement si les deux passent. Un nouveau fichier de test est pris tout seul, rien à ajouter.
- Un test d'écran raté est réessayé une fois ; s'il passe alors, avertissement « instable » (à corriger), mais la mise en ligne continue.
- Un nouveau push remplace la vérification en cours : la version publiée est toujours la plus récente qui a tout passé.
- Marche seulement si GitHub → Settings → Pages → Source = « GitHub Actions » (réglage du propriétaire, fait le 21 déc. 2026, première publication réussie). Tant que c'est « Deploy from a branch », Pages publie sans attendre et `publier` se contente d'un avertissement.
- Le site publié n'a pas `tests/`, `scripts/`, `hosting/`, les `.md` ni les fichiers cachés. Les règles Firestore (`rules.yml`) et `hosting/` gardent leur propre publication, sans attendre ces tests.
