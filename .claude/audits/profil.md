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
- 22 déc. 2026 : analyse automatique du code et ouverture de tous les écrans : rien de cassé.

<!-- mesure -->
## Ce que les tests vérifient (mesuré le 2026-12-22, refaire avec `node scripts/couverture.js`)
163 fonctions sur 217 tournent dans au moins un test d'écran (75 %). Tests à lancer d'abord : `tests/en-scan.js`, `tests/tour-browser.js`, `tests/data-integrity.js`, `tests/taps-browser.js`, `tests/food-browser.js`.

Jamais lancées par un test d'écran (à vérifier à la main si on y touche, ou écrire le test) :
- `src/js/profil/themes.js` : thmApply
- `src/js/profil/reglages.js` : sWarn, setPhone, setWatch, setIdx, setSearch
- `src/js/profil/profil.js` : pfMetric, niceMax, barsSVG, allWeeks
- `src/js/profil/disposition.js` : secName, secSave
- `src/js/profil/guide-depart.js` : pfCustom, openStHistEdit, histF
- `src/js/profil/visite-guidee.js` : tourEnd, tourPlace, tourReplay
- `src/js/profil/selecteur-couleur.js` : hex2rgb, rgb2hex, rgb2hsv, hsv2rgb, openColorPicker, drag, cpHex, cpDraw, cpRestore, cpApply
- `src/js/profil/photos.js` : avCrop, crApply, crZoom, crSetup, crDone, pickImage, phView, addSessionPhoto, addProgressPhoto, phAll, photoView, photoCompare, bwQuick
- `src/js/profil/accueil-compte.js` : defReps, openReset, openDelAccount, delAccount
- `src/js/profil/niveau-experience.js` : expNext, defSets
- `src/js/profil/accueil-nouveaux.js` : obGoogle, firstSave, obCloudOn
- `src/js/profil/connexion-obligatoire.js` : agLogin, needsKcal, maybeTourMain
- `i18n-en.js` : UI_EN0
<!-- /mesure -->
