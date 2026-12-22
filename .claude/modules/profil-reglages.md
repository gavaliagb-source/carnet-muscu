# Profil, paramètres, langue, accueil

## 12.127.0 : audit du 15 décembre
- Table de traduction `UI_EN` (avec `RX_EN`, `trCache`, `strip0`, `UI_EN0`) sortie dans `i18n-en.js` (chargé avant le grand script ; `T` et `tr` restent dans `index.html`).
- Bannière de sauvegarde (`cloudNag`) sur une ligne, un seul jour par semaine (`S.settings.nagDay`), × = `nag-later` (7 jours).
- Barre du bas : même police partout ; onglet actif à la couleur choisie (forme) ou or (jeu). Tablette en portrait (641-999 px, rapport ≤ 3/4) : écrans de forme à 640 px ; le pliant ouvert garde 920 px.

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

## Réglages 12.17.9
- Page d'accueil `vSettings` : groupe Compte = `ob-edit` (Mes infos, questionnaire `obSt` en mode `edit` : toi, obj, lvl) + `data` ; Mode test dans `<details class="slab">` replié ; pied `.sfoot` avec la version.
- Son : seul `sfx` coupe musique et effets du donjon (`audioMute` retiré de l'interface, migré dans `migrate`). Disques : `plN` (valeur exacte). Mes thèmes : `.mythl` / `.mythr` / `.mythx`. Pages : `.spg` garde 80 px + zone sûre en bas.
- `privacy.html` : cartes `.dcard` (titre, Pourquoi, Qui la voit), en-tête fixe `.phd` (titre suit la section FR / EN), `.pbtn`. Ouvert avec `#en` en anglais.

## Tests
- `tests/reglages-browser.js` (12.17.9).
- `tests/en-scan.js` (aucun texte non traduit), `tests/ux.test.js`, `tests/ux-browser.js`, `tests/workout-polish-browser.js`.
- 12.49.0 : peau Dark Fantasy des écrans du jeu (`GM_SKIN`, `body.gmskin`, CSS en fin de `<style>`), indépendante du thème choisi.

## 12.146.0 : accueil
- `obSlides` : 4 affiches (`adv`, `boss`, `log`, `coach`), fond `obbg`, scène `.obx`, texte `.obtx` posé au-dessus des boutons (`--obb`, mesuré par `obCarInit`). Images : `assets/onboard/`, refaites par `scripts/onboard_art.py` (changer le nom ou ajouter `?v=`).
- Étapes d'un nouveau : `home`, `toi` (12.147.0), `obj`, `lvl`, `style`, `ready`. `ready` sans étape `prog` = programme conseillé (`obProgs`) ; boutons `ob-end` → `obFinish('wo' | 'village' | undefined)`. La visite guidée part seulement avec « Plus tard ».
- « Continuer avec Google » (`obGoogle`) : compte connu → étape `back`, sinon les mêmes étapes.
- **Calendrier de l'appli (12.152.0)** : tout `<input type="date">` ouvre `dpOpen(input)` (index.html) au lieu du calendrier du téléphone ; rien à coder de plus pour un nouveau champ date. `data-dots="food"` = points du journal alimentaire.
- **Menu Photo (12.158.0)** : `picOpen(input)` / `picNeed` dans index.html ; `capture="environment"` posé seulement pour « Prendre une photo » (`data-pkcap`), retiré sinon ; `data-nopick` pour un champ qui ne doit pas ouvrir le menu.
- **12.286.0** : `T()` accorde tout seul « (s) » d'après le dernier nombre écrit avant dans le même texte (`plurS`) : mettre le nombre DANS le texte de `T`, jamais à côté. Champ de charge : afficher par `wIn` (virgule en français). Calories : `fdKc` (`food.js`).
