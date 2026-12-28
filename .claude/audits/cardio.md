# Audit : Cardio et récupération du matin

Cardio en direct (GPS, pouls), bilan avec tracé, plans cardio, récupération du matin.
Comment c'est fait : `.claude/domaines/cardio.md`.

## Fragile (à lire avant de toucher)
- Tests et heure du jour : une séance entrée après coup (`cvSave`) commence « durée » minutes avant maintenant. Dans l'heure qui suit minuit, elle tombe donc la veille : un test ne doit jamais la chercher dans « aujourd'hui », mais dans le jour de la séance. `tests/sports-browser.js` le faisait et a bloqué une publication (vérification du 28 déc. 2026 à 0 h 22, temps universel, heure des machines de GitHub). Un test se rejoue à une autre heure avec l'horloge de Playwright (`page.clock.install`).
- Sur le web et l'iPhone, le GPS s'arrête quand l'écran s'éteint : normal, l'appli Android seule continue.
- Le résumé `set.tk` part dans la sauvegarde de chaque séance : il doit rester petit.
- Le GPS écran éteint n'a été vérifié que sur l'émulateur, jamais par une vraie marche.
- Sports (`sports.js`) : le nom « Cardio · <nom français> » est une clé de données, partagée avec les séances venues d'une montre (`HCX_T`). Ne jamais renommer un sport de `SPORTS` (ajouter l'ancien nom dans `SPORT_ALIAS`), ni changer une clé (`CARDIO_KIND` la rend, l'historique s'en sert). Un nom libre rend toujours « other » : jamais marche ni course, sinon son effort serait lu comme une pente.
- L'effort d'un sport est le champ `eff` de la série (1 léger, 3 intense, rien = modéré), pas `inc` : `inc` reste la pente ou le niveau d'une machine, affiché en « % ».
- La tuile « Sport » doit rester visible sans faire glisser la rangée (4e place) : une tuile ajoutée avant elle la cache sur un téléphone de 360 px.
- Les sports se lancent du téléphone ; la montre suit (chrono, pouls, calories) mais son propre menu de départ ne les propose pas (branche `android`, pas faite).

## Si ça casse
| Signe | Où regarder | Quoi faire |
|---|---|---|
| Pas de la montre absents de l'historique | `seance-generee.js` (fin de séance : chaque champ de la série est recopié à la main) | Tout nouveau champ de série cardio doit y être recopié, sinon il disparaît ; `tests/cardio-track-browser.js` partie 4 |
| Vitesse ou distance du tapis fausses | message montre `sp` (`montre.js`), fonction spHs de HrService.kt (branche `android`) ; sans lui, pas × longueur de pas (`strideR`) | Vieille montre : vitesse marquée « ≈ » ; voir la ligne « Montre : suivi actif … » en direct |
| Un sport compte trop ou trop peu de calories | `SPORTS` (trois MET par sport), `sportMet`, `cardioCompute` ; l'effort : `eff` recopié par `seance-generee.js` | `tests/sports-browser.js` partie 11 (un MET par effort) ; les numéros en commentaire sont les lignes du Compendium 2024 |
| Un sport n'est plus compté comme un cardio, ou s'affiche « Cardio · … » | `sportReste` (le séparateur est « · », U+00B7, entre deux espaces), `CARDIO_RE` (mot « cardio »), `cdNom` | `tests/sports-browser.js` parties 3, 4 et 11 |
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
