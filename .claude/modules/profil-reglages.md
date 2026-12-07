# Profil, paramètres, langue, accueil

## Fichiers clés
- `index.html` « Réglages » (`SETP`, `SET_GRP`) : toutes les pages de paramètres.
- `index.html` « Profil », « Mode édition façon Samsung Santé » (sections déplaçables, `SECCFG`).
- `index.html` « Langue (français / anglais) » : `T()`, `isEN()`, `applyLang()`, tables `UI_EN`, `RX_EN`.
- `index.html` « Mes thèmes », « Sélecteur de couleur » (`THEMES`, `ACCENTS`).
- `index.html` « Accueil : connexion Google + création du profil », « Connexion obligatoire », « Supprimer mon compte ».
- `index.html` « Guide de départ », « Visite guidée » (`TOURS`), « Niveau d'expérience ».
- `index.html` « Nouveautés » (`CHANGELOG`), « Mise à jour forcée » (`verCmp`).
- `index.html` « Icônes (style Lucide…) », « Icônes au trait partout ».

## Points d'entrée
- Vues : `vProfile`, `vSettings`, `vSetPage`, `vNotifs`.
- État : `S.settings` (unité, langue, thème, sons, mode jeu, `rogueFast`…).

## Dépendances
- Tous les modules lisent `S.settings` et `T()`.
- `GAME()` (mode « Carnet + Aventure ») coupe ou affiche tous les modules de jeu.
- Sauvegarde : certains réglages restent propres à l'appareil (`CB_DEVICE_SETTINGS`).

## Tests
- `tests/en-scan.js` (aucun texte non traduit), `tests/ux.test.js`, `tests/ux-browser.js`, `tests/workout-polish-browser.js`.
