# Socle commun

Code : `src/js/commun/`, `src/css/commun/`. Audit, dépannage : `.claude/audits/commun.md`.

## Fichiers
- `demarrage.js` : première ligne du grand script (`'use strict'`), petites aides (`uid`, `$`, `esc`, `norm`, `dkey`).
- `etat.js` : `S`, `seed()`, `migrate()`, `save()`, `saveLocal()`.
- `navigation.js` : `VIEWS` se remplit dans `rendu.js` ; ici la pile d'écrans, `go()`, `setRoot()`, `back`.
- `messages-fenetres.js` : `toast()`, `notice()`, `modal()`, `closeAll()`, `askText()`, `askConfirm()`.
- `evenements.js` : `onClickAct`, un `case` par bouton `data-act`. Mettre l'aiguillage ici, le travail dans le fichier du domaine.
- `rendu.js`, `ecran-deplie.js` : `render()`, grand écran (Fold), `morphTo`.
- `sons.js`, `icones.js`, `videos.js`, `glisser.js`, `iphone.js`, `planning.js`, `vue-jour.js`, `semaine.js`.
- Séance faite un jour de repos (25 déc. 2026, choix du propriétaire) : `jcCover(jour)` (calendrier-jour.js) couvre la prochaine séance prévue de la même semaine (même routine d'abord), sinon la dernière manquée avant ; horaire fixe et programme du coach seulement (en rotation, l'ordre se décale déjà : depuis le 27 déc. 2026 `jcCover` le demande à l'horaire lui-même, `cycleOn` pour la musculation et le mode rotation du planning pour le reste, et non plus aux jours à venir de la semaine). Pour les étirements, le cardio et la méditation, `jcPlan` ne liste l'horaire qu'à partir d'aujourd'hui : `jcCover` relit donc l'horaire fixe des jours passés de la semaine pour savoir si ce qui a été fait était prévu ce jour-là. Lu par `jcDots` (pastille `cov`), `jcDay` (« Couvert ») et `vDay` (carte « faite d'avance », plus de Démarrer). Test : `tests/seance-avance-browser.js`.
- `calendrier-jour.js` (25 déc. 2026) : bande de la semaine en haut de Jour et mois complet (`jcStrip`, `jcMonth`, `jcDay`, actions `jc-…`) : prévu, fait, manqué, pesées, objectif ; lit le programme du coach (`pgDay`).
- Vue Jour « séance en vedette » (26 déc. 2026, choix du propriétaire) : `vDay` (vue-jour.js, styles `src/css/commun/vue-jour.css`) = avis d'administration (`mdrDay`, `brDay`), grande carte Séance du jour (`.dyhero` : routine, exercices, `estMin`, seul gros bouton lime `start` ou `coachAdBtns` ; repos ou séance d'avance = carte sans Démarrer, `cd-sub` vers Muscu), bande de la semaine (`jcStrip`, petite légende `.jcmini`/`.jcdl` au lieu de « Cette semaine »), « Aussi aujourd'hui » (`.dyalso`, lignes `.dyline` : seulement ce qui est prévu ou fait, bouton en contour `.dyplay`), alimentation sur une ligne (`.dyfood`, score du jour `fdScore` si présent), puis `.dylow` : coach (`coachFuCards`, `coachWkCard`, `ojCard`) et Guilde sans crochets (boutons lime pleins passés en contour). Les boutons de planning et Afficher/Masquer sont dans « Modifier » (`dayEdit`, cartes `.dyrow`). La notification du coach « day » ouvre Jour à la racine (plus de flèche de retour).
- `nouveautes-liste.js` : écrit par `scripts/publier.js`, jamais à la main.

Règles communes (saisie, touchers rapides, calendrier, photos, barres de séance…) : `.claude/ponts.md`.
- **Calendrier de Jour, rotations (25 déc. 2026)** : `jcCycMu` (muscu, `cycSeq`) et `jcCycPl` (étirements, cardio, méditation) donnent la vraie séance de chaque jour à venir, un an au plus ; `jcInfo` montre son contenu et la ligne ouvre l'aperçu `dayPv`. Test : `tests/calendrier-jour-browser.js`.
