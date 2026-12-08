# Étirements, minuteurs d'intervalles, chronomètre

## Fichiers clés
- `index.html` « Étirements et mobilité (minuteur guidé) » : routines d'étirement, éditeur, lecteur guidé.
- `index.html` « Routine écrite par une IA (Markdown ou texte libre…) » : import d'une routine d'étirement collée.
- `index.html` « Minuteurs d'intervalles (style « Interval Timer ») » : éditeur et lecteur plein écran (`TM_PRESETS`, `TM_COL`).
- `index.html` « Chronomètre », « Sélection multiple : minuteurs et étirements ».
- `index.html` « Étirement libre » : `STF_H`/`STF_R`/`STF_N`, `stfCard` (carte en haut de l'écran Étirements), `stFreeTimer` (minuteur `id: 'st_free'`, `inf` = tours illimités), `stFreeGo`, `stfLog` (séance de 30 s et plus → `S.stretchLog`, `rid: 'st_free'`). Lu par le lecteur des minuteurs (`startTimerRun`, `tmDraw`, `tmRemTxt`).
- `index.html` « Routine tirée d'une vidéo YouTube (réponse de Gemini) » : `vidPrompt`, `vidParse` (JSON entouré de texte ou de ```, virgules en trop, guillemets typographiques, clés fr/en, sinon lignes « 01:15 Nom · 30 s »), aperçu modifiable `openVidImport`/`vidDraw`/`vidIn`/`vidSave`, `vidToStretch`, `vidToRoutine`, lien `ytAt` (YouTube → `watch?v=…&t=secondes`, autre site → `t=`), bouton `vidBtn`.
- Étirement : `yt` (lien) + `ts` (début en secondes), modifiables dans l'éditeur (`data-styt`, `data-stts`) ; la fiche, le lecteur guidé et l'éditeur ouvrent la vidéo au bon moment.
- Préréglages : `ST_PRESETS`.

## Points d'entrée
- Vues : `vStretch`, `vStretch0`, `vStretchSel`, `vStPlay`, `vTimers`.
- Depuis l'historique : détail d'une séance d'étirements avec copie des exercices ; « Modifier » (`openStHistEdit`, `sthist-save`) corrige nom, date et durée.

## Dépendances
- Sons et écran allumé : partagés avec le minuteur de repos (`musculation.md`).
- Sauvegarde : étirements et minuteurs en cours sont synchronisés entre appareils (`sauvegarde-sync.md`).
- Compagnon : il peut s'afficher sur le minuteur (réglage « Minuteur et son »).
- Récupération : la carte des muscles propose des étirements ciblés (`progres-stats.md`).
- Musculation : l'import vidéo crée aussi des routines (`S.routines`, champs `vid` + `vt`, `musculation.md`) ; ouvert aussi depuis l'Assistant IA et reconnu par « Coller » (`applyPaste`).

## Tests
- `tests/workout-polish-browser.js` (minuteur), `tests/data-integrity.js` (reprise sur un autre appareil), `tests/en-scan.js`.
- `tests/video-import.test.js` (moments, liens `&t=`, parsing du bloc Gemini, conversions, synchro, minuteur libre), `tests/stretch-video-browser.js` (étirement libre, import étirements et musculation, 320 px, fr et en ; `RUNELIFT_LOCAL_FILES=1` pour le lancer sans serveur).
