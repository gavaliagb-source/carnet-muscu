# Bibliothèque d'exercices

Code : `src/js/exercices/`, `src/css/exercices/` et les fichiers JS listés dans `src/domaines.json`. Dans ce texte, « `index.html` : … » veut dire « dans `src/` » (`node scripts/build.js --ou nom`). Audit, dépannage : `.claude/audits/exercices.md`.

## État : Stable, partage à tester
Les changements récents, du plus neuf au plus vieux (garder 8 lignes au plus, le reste est dans `.claude/journal.md`) :
- 12.181.0 : tout le jeu gratuit de RepDB : 271 exercices et étirements de plus (`EXOS_PLUS`, 48 étirements et postures de yoga), 20 dessins donnés à l'existant (`RD_PLUS`), `TIMED_RE` reconnaît les positions tenues
- 12.170.0 : `exos-plus.js` (73 exercices et 48 étirements illustrés RepDB, `EXOS_PLUS`) et dessins donnés à 97 exercices sans image (`RD_PLUS`)
- 12.150.0 : base commune des exercices et étirements des joueurs (`exos-share.js`, Firestore `exos` et `exoimg`), muscles de 623 fiches corrigés (`scripts/fix_muscles.py`)
- 12.149.1 : avant, côté et arrière d'épaule lus à part partout (`deltHeads`, `musKeys`, `exTired`), noms courants reconnus pour la récupération (`MUS_MATCH`) ; 9.222–9.223 : identité par alias, audit des consignes et des images

## Points d'entrée (ancien index)
- `exos-share.js` (exercices des joueurs), `exos.js`, `exos-plus.js` (ajouts illustrés, 12.170.0), `exos-fr.json`, `exos-en.json`, `rd/`

## Fichiers clés
- `exos.js` : liste `EXOS` (id, nom, muscle principal, secondaires, équipement, média), chargée avant l'appli.
- `exos-fr.json`, `exos-en.json` : consignes de technique par exercice.
- `rd/` : illustrations WebP des exercices (422 fichiers).
- `index.html` « Bibliothèque d'exercices » : index (`LIBMAP`, `LIBBYNAME`), alias et identité (`ALIAS`, `EX_EQUIV`, `EX_IDS`, `EX_LABELS`), recherche (`EX_SEARCH_WORDS`).
- `index.html` « Sélecteur d'exercice (bibliothèque) », « Fiche exercice (animation) », « Exercices ».
- `index.html` « Mes photos et vidéos d'exercices » : médias personnels.

- `exos-plus.js` (12.170.0) : `EXOS_PLUS` (exercices `r_<dessin>`, noms et consignes fr et en, drapeau étirement / un côté) et `RD_PLUS` (dessin donné à un exercice d'`exos.js`, même mouvement vérifié à l'œil). `L.plus` : exclu d'`autoMatch` (option `old` de `searchLib`), donc les noms écrits à la main gardent leur lien. `isStretch(L)` : jamais proposé comme variante (`altExercises`, `coachAltEx`). Images RepDB : mention obligatoire (déjà dans Réglages et la fiche), jamais données à une IA pour les refaire.
- 12.181.0 : tout le jeu gratuit de RepDB (708 dessins, `/tmp` non gardé ; source : dépôt GitHub `sergei-argutin/exercise-dataset`, licence avec mention, pas de redistribution comme base de données ni d'usage comme modèle pour une IA). 271 exercices et étirements de plus dans `EXOS_PLUS` (dont 48 étirements et postures de yoga, drapeau 1 et équipement `stretch`), 20 dessins donnés à des exercices d'`exos.js` sans image (`RD_PLUS`, même mouvement), 12 doublons d'exercices déjà illustrés laissés de côté (Burpees, Farmer's walk aux haltères, Pec deck…). Images : dessin 400 px (qualité 95), miniature 160 px, deux positions dans `rd/pos/` (`RD_POS`). Muscles RepDB → clés de l'appli (fléchisseurs de hanche → `quads`, rhomboïdes → `upper back`, tibial → `calves`). Nouveaux équipements : `rings` (anneaux), `bicycle` (vélo), `stationary bike` dans `EQ_FR`. `TIMED_RE` (`index.html`) est devenu un objet `{test}` : une position tenue (« Hold », « tenu », isométrique, équilibre, L-sit) se compte en secondes ; une planche ou une chaise avec un mouvement (pompes, dips, montées, genou à la poitrine, chaise romaine) en répétitions.

## Points d'entrée
- Vues : `vExList`, `vExDetail`, `vExProgress`.
- Traductions des noms : tables `MUS_FR`, `EQ_FR` et `T()`.

## Quel muscle travaille (12.149.1)
- Ne jamais comparer `recovery().f.delts` à un exercice : passer par `exTired(nom, L, recovery())` ou `musKeys` + `recOf` (clés `delts:front|side|rear`, libellé `musTN`). `f.delts` = la partie la plus fatiguée, seulement pour l'affichage du groupe.
- `deltHeads(nom, L)` classe d'après le nom affiché et celui de la bibliothèque ; `[]` = l'épaule ne fait que tenir.
- `MUS_MATCH` (dans `libId`) : nom inconnu → exercice aux mêmes muscles ; ne change jamais `exerciseKey`.
- Variantes (`coachAltEx`, `altExercises`) : même partie d'épaule. Étiquettes des fiches : `musChips`.
- Test : `tests/muscle-recovery-browser.js`.

## Exercices et étirements des joueurs (12.150.0, `exos-share.js`)
- Fiche perso = `S.custom[]` `{name, p, s, eq, st, en, df, de, li | wg + wa, im, cid, sh, no, pend}` (`sh` : 1 partagé par moi, 2 pris dans la base, 3 existait déjà ; `pend` = nouvel essai, un par jour, `xsRetry`). Toujours écrire par `xsPut` (refait l'entrée de `LIBMAP`).
- Création : `xsOpen({name, st, cb, edit})` → `xsFill` (IA) → `xsPics` (`libFind`, `wgFind`) → `xsSave` → `xsPublish` → `xsCheck` (IA, photo comprise). Tout doute ou panne = pas publié.
- Base : `exos/{m|s}_{nom-anglais}` (miniature `t`, mots `q` préfixés `m:` / `s:` et `#muscle`), photo dans `exoimg/{même id}` lue seulement au choix, gardée en IndexedDB `xs_{id}` (jamais dans la sauvegarde). Recherche `xsSearch` : 12 fiches au plus, gardées en mémoire.
- Signalement et modération : `moderation.js` (voir `social.md`) ; `hd: true` = cachée par `xsMap`, `ok: true` = approuvée (retiré à la prochaine modification de l'auteur). Suppression du compte : `xsWipe`.
- Muscles d'`exos.js` : modifier les règles de `scripts/fix_muscles.py`, puis `--ecrire`.
- Tests : `tests/exos-share-browser.js` ; règles : `tests/rules-emulator.mjs` (`rules-test.yml`).

## Dépendances
- Musculation : chaque série référence un exercice par son nom ; les alias regroupent historique, charges et records sans réécrire les séances.
- Sauvegarde : les médias personnels suivent la sauvegarde photo (`synchro.md`). Photo (`S.exerciseMedia`) et lien vidéo (`S.exYt`, `exYtSet`) sont rangés sous `exerciseKey`.
- Service worker : `exos.js` est dans la liste de cache de `sw.js`.

## Tests
- `tests/exercise-identity.js` (alias, Leg Curl), `tests/en-scan.js` (anglais), contrôle du catalogue et des WebP en CI.

## Pièges
- Ne pas renommer un exercice existant : passer par un alias.
- Images : WebP seulement, licence vérifiée (les images du jeu de données d'origine ont été retirées).
