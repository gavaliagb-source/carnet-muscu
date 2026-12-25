# Audit : Profil, réglages, langue, accueil

Accueil des nouveaux, profil, réglages, thèmes, langue, suppression du compte.
Comment c'est fait : `.claude/domaines/profil.md`.

## Fragile (à lire avant de toucher)
- Un nouveau joueur ne voit que l'accueil : une panne ici fait perdre tous les nouveaux, et les joueurs actuels ne la voient pas.
- Tout texte passe par `T` ; la table `UI_EN` rattrape seulement les vieux textes écrits sans `T`.
- La suppression du compte est exigée par Google Play.

## Si ça casse
| Signe | Où regarder | Quoi faire |
|---|---|---|
| L'accueil bloque | `openOnboard`, `obRender`, `obGoogle` | `tests/onboard-browser.js` |
| Texte français en anglais | `T`, `UI_EN` | `tests/en-scan.js` |
| Connexion demandée sans arrêt | `authGate` | Audit synchro |

## Trouvé par les audits
- 25 déc. 2026 (audit externe) : `delAccount` efface aussi les partages par lien, la demande d'entrée dans une guilde et le jeton Android ; une panne de réseau garde le compte (« Réessayer la suppression »). Reste : un outil du propriétaire pour effacer un compte sur demande par courriel.
- 22 déc. 2026 (12.289.0) : Accueil, compte, photos, disposition, niveau et réglages relus ; visite guidée et guide de départ seulement par les tests.
- 22 déc. 2026 (12.288.0) : suppression du compte relue et testée : Google refusait souvent d'effacer la connexion (compte connecté depuis plus de 5 minutes), sans le dire ; la clé Gemini, la discussion du coach et les photos pouvaient rester sur le téléphone. La reconnexion est demandée AVANT d'effacer (`delAccount`). « Tout effacer » efface aussi les photos.
- Pas encore relus ligne par ligne : accueil, réglages, visite.

<!-- mesure -->
## Ce que les tests vérifient (mesuré le 2026-12-22, refaire avec `node scripts/couverture.js`)
166 fonctions sur 217 tournent dans au moins un test d'écran (76 %). Tests à lancer d'abord : `tests/en-scan.js`, `tests/tour-browser.js`, `tests/data-integrity.js`, `tests/tous-ecrans-browser.js`, `tests/taps-browser.js`.

Jamais lancées par un test d'écran (à vérifier à la main si on y touche, ou écrire le test) :
- `src/js/profil/themes.js` : thmApply
- `src/js/profil/reglages.js` : sWarn, setPhone, setWatch, setIdx, setSearch
- `src/js/profil/profil.js` : pfMetric, niceMax, barsSVG, allWeeks
- `src/js/profil/disposition.js` : secName, secSave
- `src/js/profil/guide-depart.js` : pfCustom, openStHistEdit, histF
- `src/js/profil/visite-guidee.js` : tourEnd, tourReplay
- `src/js/profil/selecteur-couleur.js` : hex2rgb, rgb2hex, rgb2hsv, hsv2rgb, openColorPicker, drag, cpHex, cpDraw, cpRestore, cpApply
- `src/js/profil/photos.js` : avCrop, crApply, crZoom, crSetup, crDone, pickImage, phView, addSessionPhoto, addProgressPhoto, phAll, photoView, photoCompare, bwQuick
- `src/js/profil/accueil-compte.js` : defReps, openReset
- `src/js/profil/niveau-experience.js` : expNext, defSets
- `src/js/profil/accueil-nouveaux.js` : obGoogle, firstSave, obCloudOn
- `src/js/profil/connexion-obligatoire.js` : agLogin, needsKcal, maybeTourMain
- `i18n-en.js` : UI_EN0
<!-- /mesure -->
