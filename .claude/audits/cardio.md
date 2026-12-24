# Audit : Cardio et récupération du matin

Cardio en direct (GPS, pouls), bilan avec tracé, plans cardio, récupération du matin.
Comment c'est fait : `.claude/domaines/cardio.md`.

## Fragile (à lire avant de toucher)
- Sur le web et l'iPhone, le GPS s'arrête quand l'écran s'éteint : normal, l'appli Android seule continue.
- Le résumé `set.tk` part dans la sauvegarde de chaque séance : il doit rester petit.
- Le GPS écran éteint n'a été vérifié que sur l'émulateur, jamais par une vraie marche.

## Si ça casse
| Signe | Où regarder | Quoi faire |
|---|---|---|
| Pas de la montre absents de l'historique | `seance-generee.js` (fin de séance : chaque champ de la série est recopié à la main) | Tout nouveau champ de série cardio doit y être recopié, sinon il disparaît ; `tests/cardio-track-browser.js` partie 4 |
| Vitesse ou distance du tapis fausses | message montre `sp` (`montre.js`), fonction spHs de HrService.kt (branche `android`) ; sans lui, pas × longueur de pas (`strideR`) | Vieille montre : vitesse marquée « ≈ » ; voir la ligne « Montre : suivi actif … » en direct |
| Distance folle ou à zéro | `CardioTrack.add` (points écartés), `clPoint` | `tests/cardio-track.test.js` avec les vraies positions |
| Tracé perdu après rechargement | `localStorage` `rl-cltr`, `clTr` | `tests/cardio-track-browser.js` |
| Score du matin absent | `recScore`, `formeData`, accès Health Connect | Vérifier les permissions sur le téléphone |

## Trouvé par les audits
- 22 déc. 2026 (12.289.0) : Tout le domaine relu, `cardio-track.js` compris. Corrigé : passer de km à milles ne convertissait pas les distances déjà notées (5 km devenait 5 mi ; `convertDist`, et `scaleState` à la synchro) ; en milles, une étape de plan de 1 km durait 1 mille. Test : `durees-unites-browser`.
- 22 déc. 2026 : analyse automatique du code et ouverture de tous les écrans : rien de cassé.

<!-- mesure -->
## Ce que les tests vérifient (mesuré le 2026-12-22, refaire avec `node scripts/couverture.js`)
79 fonctions sur 103 tournent dans au moins un test d'écran (77 %). Tests à lancer d'abord : `tests/cardio-track-browser.js`, `tests/cardio-browser.js`, `tests/tous-ecrans-browser.js`, `tests/tour-browser.js`, `tests/en-scan.js`.

Jamais lancées par un test d'écran (à vérifier à la main si on y touche, ou écrire le test) :
- `src/js/cardio/calories-pas.js` : openCardioAdd, addCardio
- `src/js/cardio/onglet-cardio.js` : saveMe
- `src/js/cardio/plans-cardio.js` : cdpSteps, cdpVal, cdpSum, cdpTot, cdpTotTxt, cdpAuto, openCdpEdit, cdpRow, cdpDraw, cdpAt, cdpAct, cdpGo, cdpTick, cdpNext, cdpHtml
- `src/js/cardio/cardio-direct.js` : clZone, clHav, clRec
- `src/js/cardio/bilan-cardio.js` : clFinish
- `src/js/cardio/recuperation-matin.js` : recOk, dayLoad
<!-- /mesure -->
