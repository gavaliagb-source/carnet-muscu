# Assistant IA et programmes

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
