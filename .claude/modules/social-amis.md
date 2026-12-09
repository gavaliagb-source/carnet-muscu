# Social : amis, fil, défis, ligues

## Fichiers clés
- `index.html` « Amis », « Amis via Firebase (… code court permanent) », « Passage obligatoire au nouveau système d'amis ».
- `index.html` « @pseudo, demandes d'ami et notifications », « Parrainage ».
- `index.html` « Carte de séance du fil (inspirée de Hevy et Strava) », « Commentaires », « Ce que ma carte publie en plus ».
- `index.html` « Défis entre amis », « Gage ».
- `index.html` « En direct : qui s'entraîne en ce moment », « Classement mondial (optionnel) », « Ligues de la semaine ».
- `index.html` « Signaler et bloquer », « Filtre de mots » (`W_SLUR`, `W_SWEAR`), « Sécurité : données écrites par d'autres personnes ».
- `index.html` « Fiche sociale à part : users/{uid}/x/soc », « Photos des amis hors de la fiche ».

## Points d'entrée
- Vues : `vFriends`, `vWorld`, `vGLeague`, `vNotifs`.
- Firebase : `fbDb()`, `fbMe()` ; fiche publique dans `users/{uid}`.

## Dépendances
- Musculation : une séance terminée publie la carte du fil.
- Guilde : même compte Firebase, fiches séparées (`guilde.md`).
- Économie : défis et parrainage paient en Or.
- Notifications push : `notifications-android.md`.

## Tests
- `tests/guild-chat.test.js`, `tests/guild-chat-browser.js`, `tests/data-integrity.js`.

## Pièges
- Tout texte venu d'un autre joueur est échappé et filtré.
- Signalement et blocage sont exigés par Google Play : ne pas les retirer.

## Refonte 12.17.7
- `FRS()` retire les doublons de `fr.list` (même code `c`) à chaque lecture : défis, barre d'amis, classement et fil n'affichent un ami qu'une fois.
- `vFriends` : barre `.frlist` bord à bord ; `chCard` = `.chcard` (titre, bouton `.chgo`, historique, règles) ; `frRanking` = `.frrank` (plus de ligne « Pas encore de niveau ») ; confidentialité en `.mgrp` de `.privrow` (`fr-hide`) et `.frstop`.
- Feuilles : `chNew` et `frCmOpen` avec `shHead` (`#chnew`, `#cmsheet`, envoi = icône `send`), détail d'un ami (`fr-who`) avec `.frx`. Le × `.btn.sm[data-act="close"]` des en-têtes `.row.between` a partout le style rond de `.fsx`.
- Test : `tests/amis-browser.js`.
