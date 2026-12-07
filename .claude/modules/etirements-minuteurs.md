# Étirements, minuteurs d'intervalles, chronomètre

## Fichiers clés
- `index.html` « Étirements et mobilité (minuteur guidé) » : routines d'étirement, éditeur, lecteur guidé.
- `index.html` « Routine écrite par une IA (Markdown ou texte libre…) » : import d'une routine d'étirement collée.
- `index.html` « Minuteurs d'intervalles (style « Interval Timer ») » : éditeur et lecteur plein écran (`TM_PRESETS`, `TM_COL`).
- `index.html` « Chronomètre », « Sélection multiple : minuteurs et étirements ».
- Préréglages : `ST_PRESETS`.

## Points d'entrée
- Vues : `vStretch`, `vStretch0`, `vStretchSel`, `vStPlay`, `vTimers`.
- Depuis l'historique : détail d'une séance d'étirements avec copie des exercices.

## Dépendances
- Sons et écran allumé : partagés avec le minuteur de repos (`musculation.md`).
- Sauvegarde : étirements et minuteurs en cours sont synchronisés entre appareils (`sauvegarde-sync.md`).
- Compagnon : il peut s'afficher sur le minuteur (réglage « Minuteur et son »).
- Récupération : la carte des muscles propose des étirements ciblés (`progres-stats.md`).

## Tests
- `tests/workout-polish-browser.js` (minuteur), `tests/data-integrity.js` (reprise sur un autre appareil), `tests/en-scan.js`.
