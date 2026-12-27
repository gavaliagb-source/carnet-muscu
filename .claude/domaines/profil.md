# Profil, paramètres, langue, accueil

Code : `src/js/profil/`, `src/css/profil/` et les fichiers JS listés dans `src/domaines.json`. Dans ce texte, « `index.html` : … » veut dire « dans `src/` » (`node scripts/build.js --ou nom`). Audit, dépannage : `.claude/audits/profil.md`.

## État : Stable, FR et EN vérifiés en CI
Les changements récents, du plus neuf au plus vieux (garder 8 lignes au plus, le reste est dans `.claude/journal.md`) :
- Audit des 9 lois d'interface (27 déc. 2026), **sur la branche `travail/profil-neuf-lois`, pas encore publié : le propriétaire doit dire oui** : visites de 3 étapes au plus (`TOURS`), « Bien démarrer » à 1/7 (`startGuide`), œuf mystère à la fin de l'accueil (`.ob-egg`, `HATCH_LV` inchangé), plus de bulle « Bienvenue » ; ailleurs : `rtNextId` (Muscu), `woMostDone` (Terminer), `svCard` après l'XP, `.vlpin.goal`. Test `neuf-lois-browser`.
- Décision du propriétaire du 25 déc. 2026 (audit) : dernier écran de l'accueil, case « Aider à améliorer Runelift » (`ob_diag`), jamais cochée d'avance, gardée par `obCollect`, lue par `obFinish` (`diagAnswer`). Réglages, section Confidentialité : les deux interrupteurs montrent `bugAuto()` et `useAgreed()` ; y toucher avant d'avoir répondu vaut réponse (le code est dans `src/js/infra/accord-diagnostic.js`, fiche `infra`).
- 12.293.0 : thèmes Papier, Encre rouge, Bleu de presse (`THEME_SETS`, `themePick` : les choisir enlève couleur et fond perso) ; `--bad` enfin défini ; textes vifs foncés sur fond clair, jeu sombre même avec un thème clair (`base.css`, `peau-du-jeu.css`)
- 12.288.0 : suppression du compte : reconnexion Google demandée avant d'effacer, plus rien ne reste sur le téléphone
- 12.286.0 : finitions (accord automatique des « (s) » par `T`, virgule dans les champs de charge, titre aligné sans flèche, bande « Ajouter un aliment », calories « 1 251 »)
- 12.158.0 : menu Photo pour tout champ photo ou vidéo (`picOpen`, `picNeed`, `HTMLInputElement.click` relayé, `data-nopick`, test `photo-pick-browser`)
- 12.152.0 : notre calendrier pour tous les `<input type="date">` (`dpOpen`, `dpDraw`, `#dpk`, écouteur `click` en capture, retour du téléphone le ferme)
- 12.127.0 : `UI_EN` dans `i18n-en.js` ; bannière de sauvegarde sur une ligne, un jour par semaine ; barre du bas même police partout ; tablette en portrait à 640 px

## Points d'entrée (ancien index)
- `index.html` : `vProfile`, `vSettings`, `T`, `applyLang` ; table `UI_EN` dans `i18n-en.js`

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
