# Assistant IA et programmes

## 12.127.0 : audit du 15 décembre
- Gemini (clé perso, IA partagée), import par captures et Coach IA sortis de `index.html` dans `coach.js` (chargé avant le grand script ; `coachS = coachLoad()` s'exécute au chargement, sans rien de `index.html`).

L'appli n'appelle aucune IA : elle prépare un texte à coller dans l'IA du joueur, puis relit la réponse.

## Fichiers clés
- `index.html` « Assistant IA (guide pas à pas) » (`AI_URL`, `AI_KINDS`).
- `index.html` « Format texte (partage IA) » : export du carnet en texte.
- `index.html` « Coller / modifier une routine » : lecture d'une routine écrite par une IA.
- `index.html` « Augmentation par exercice venue de l'IA (INC:5) ».
- `index.html` « Programmes prêts à importer » (`PROGRAMS`, `PROG_LINK`).
- `index.html` « Partager avec un ami (lien d'import) ».

## Points d'entrée
- Depuis l'onglet Entraînement (`vTrain`) et la page d'une routine.

## Dépendances
- Musculation : crée ou modifie `S.routines`.
- Exercices : les noms collés sont rapprochés de la bibliothèque (`exercices.md`).
- Douleurs et blessures : ajoutées au texte envoyé à l'IA.
- Étirements : même principe pour une routine d'étirement (`etirements-minuteurs.md`).

## Tests
- `tests/ux.test.js`, `tests/en-scan.js`.

## Pièges
- Texte collé = donnée d'un tiers : passer par « Sécurité : données écrites par d'autres personnes ».
- 12.105.0 : `aiMediaTxt()` (ajouté à `aiExtra()`) : l'IA met `IMG:` (GIF de préférence) et `VID:` (YouTube) sur les exercices peu connus ; `parseText` les lit, `incsFrom` → `exMediaFrom` les range (`S.exImgUrl`, `exYtSet`) sans écraser une photo ou un lien perso.
- 12.109.0 : `EN:` (nom anglais) → `libFind` → `S.links` ; sinon image wger (`S.exImgUrl`, auteur `S.exImgBy` affiché dans la fiche d'exercice).


## Gemini dans l'appli (12.114.0)
- Clé personnelle : `localStorage` `rl-gem` (`k` clé, `m` modèles, `mt` date) ; jamais dans `S`, la sauvegarde ni le dépôt. `gemHas()`, `gemSetup(après)`, `gemSaveKey`.
- `gemAsk(texte, {imgs: [dataURL], yt: lien, web: bool})` → texte ; erreurs `e.code` : `nokey`, `badkey`, `quota`, `nomodel`, `bad`, `empty`, `net` (texte par `gemMsg`).
- `gemDlg({title, hint, prompt(extra, x), extra, img, yt, web, done(texte), fallback()})` : toute nouvelle fonction IA passe par là ; `fallback` ouvre l'ancien copier-coller. `aiSend(demande)` pour les menus de routines, `gemRoutines` (→ `openPaste` rempli) ou `gemShow`.
- Les réponses passent par les lecteurs du collage : rien d'autre à maintenir. Actions `gem-…` → `gemAct`.
- Tests : `tests/food-browser.js` (Gemini imité par une route), `tests/stretch-video-browser.js` (secours).
- Pas encore fait : quota partagé par Firebase AI Logic (demande App Check dans la console).

## Coach IA (12.115.0)
- Vue `coach` (`vCoach`), actions `coach` et `coach-…` → `coachAct`. État `coachS` en mémoire seulement (pas gardé, pas synchronisé).
- Un message utilisateur a `t` (ce qu'on voit) et `p` (ce qui part : question + données). Toujours montrer la question en clair.
- `coachAsk(q, p)` ouvre une discussion sur une question ; `coachTopic(k)` pour les sujets de `COACH_TOPICS` ; `aiSend(demande, {q})` pour les menus.
- Réponse avec routines : `coachSplit` cache le format brut et montre une carte ; l'application passe par `openPaste` (aperçu, Appliquer).
- `gemAsk` accepte `hist` (`[{role, text}]`) et `sys`.

## Coach IA, la centrale (12.116.0)
- Onglet du bas `coach` (racine, `coachShow()` = `setRoot('coach')`). Les autres entrées IA (journal, routines, étirements, vidéo) restent pour les questions précises.
- Ajouter un pouvoir au coach = 1) décrire le bloc dans `coachSys()` (fr et en), 2) une carte dans `coachCard`, 3) l'application dans `coachDo`, toujours par un chemin existant et après confirmation.
- Blocs : `<<<ROUTINE`, `<<<ETIREMENT`, `<<<REPAS` (ligne `REPAS: repas`), `<<<RECETTE`, `<<<CARDIO` (`- type | time|dist | valeur`, `- xN` puis `-- …`), `<<<HORAIRE` (7 lignes `jour | routine|repos`) ; `VIDEO` = réponse à un lien YouTube.
- Mémoire : `localStorage` `rl-coach` (dernière discussion, 40 messages, sans les photos) ; `m.done[j]` = carte déjà appliquée.
- Sujets à toucher : `COACH_TOPICS` (`ask` = question de précision locale, sans appel).

## IA partagée (12.120.0)
- `gemAsk(prompt, o)` : clé perso (`gemOwn`) si elle existe, sinon `gemShared` (aussi en relais quand la clé perso répond 429). `gemHas()` = clé perso ou demandes partagées restantes ; `gemKeyHas()` = clé perso seulement.
- `gemShared` : Firebase AI Logic par le SDK modulaire (`GEM_SH_V`), App Check Fraud Defense (`GEM_SH_SITE`, clé publique). Chargé seulement à la première demande : ne jamais l'initialiser au démarrage (10 000 vérifications gratuites par mois).
- Limite : `GEM_SH_MAX` par jour et par appareil (`rl-gemsh`). Modèles : `GEM_SH_MODELS` (à mettre à jour quand Google en retire un).
- Tests : remplacer `gemShP` par `Promise.resolve({gen})` ; `tests/food-browser.js` marque l'IA partagée épuisée au départ pour garder les parcours « clé perso ».
- Recherche web (12.121.5) : `web: true` = essayée sur chaque modèle, puis réponse sans recherche ; `needWeb: true` = erreur `noweb` si aucun modèle ne la sert (pour les demandes d'adresses, que le modèle invente sans recherche). `gemLast` / `gemWebNote()` disent ce qui s'est passé.
- Chemin par l'application Gemini (12.122.0) : `gemDlg({ext: true, …})` pour toute demande d'adresses d'images ou de vidéos ; la réponse collée passe par le même `done(t)` que l'IA intégrée.
