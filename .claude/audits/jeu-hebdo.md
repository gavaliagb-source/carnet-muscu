# Audit : Quêtes, boss du mois, bestiaire, histoire

Quêtes, boss du mois, bestiaire, titres, histoire.
Comment c'est fait : `.claude/domaines/jeu-hebdo.md`.

## Fragile (à lire avant de toucher)
- L'écran du Passe de saison emprunte l'habillage des postes du Village : classes `ensc`, `poste`, `pobg`, `pohero`, `poboss`, `ponm`, `pod` (`src/css/village/decor.css`, `src/css/compagnon/enclos.css`) et la fonction `posteCadre`. Un changement de ces classes change aussi cet écran : `tests/passe-saison-browser.js` vérifie que la scène, le boss et chaque dessin de la piste sont bien là.
- Passe de saison : changer `TRK` ou la vie du boss change aussi la taille des niveaux du passe (`hp / 10`). Changer `PS_R` = toucher à l'économie (environ 130 Or, 4 Clés, 39 matériaux, un coffre rare et un épique de plus par mois pour qui finit la piste) : à revoir à l'audit de l'économie.
- Tout dépend de la date : `wkKey` (lundi) et `dkey`. Tester un dimanche soir et un lundi matin.
- Les quêtes du jour doivent rester identiques si on rouvre l'appli.

- Cartes gravées : un seul contexte WebGL à la fois, fermé dès que la carte quitte l'écran ; trop lent, perdu ou refusé = l'image fixe reste. Changer un dessin `boss/bc<n>.webp` = refaire aussi `assets/cartes/c<n>.webp` et `ban/bn-mb<n>.webp`.

- Boss du mois : `S.bossX[mois]` garde le départ `s` et la vie `hp`, calculés une seule fois. Changer `TRK` ne touche que le mois suivant. Refaire une simulation de plusieurs sortes de joueurs avant de changer un nombre : un joueur régulier doit gagner vers le 25, 7 à 9 fois sur 10. Le boss 2 ne compte que les séances d'après son arrivée. La carte et les médailles regardent `S.bossLog`, jamais `S.bossX`.

- Défi de la semaine : tout est recalculé à partir de l’historique, seul le paiement est gardé (`S.dungeonLog`, clés d’Or `d…` et `dp…`). Avant de changer un nombre de `WKC`, simuler plusieurs sortes de joueurs : le coffre doit tomber entre 75 et 95 % des semaines actives (fait le 23 déc. 2026 avec 14 sortes de joueurs et l’historique du propriétaire : 86 %).

## Si ça casse
| Signe | Où regarder | Quoi faire |
|---|---|---|
| Quête non comptée | `gqTick` | `tests/audit-browser.js` |
| Carte de boss immobile ou vide | `bcPlay` | `tests/cartes-boss-browser.js` |
| Défi : jour non compté, mauvais but, palier non payé | `wcDays`, `wcMin`, `weekDungeon0`, `wcPay` | `tests/defi-semaine-browser.js` |
| Boss 1 ou 2 non battu malgré le record | `monthBoss`, `trkB2`, `bossCur`, `bossKill` ; nom d'exercice différent mais lié : tout doit comparer `exerciseKey` (carte `bossLine`, détection dans `case 'done'`, `bossCur`, `bossPick`) | `tests/boss-mois-browser.js`, `tests/boss2-seance-browser.js` |
| Boss battu d'avance ou trop facile | `bossPick` et `bossVal` doivent garder la même fenêtre de reps (`BOSS_RMAX`) | `tests/boss2-seance-browser.js` (types de personnes) |
| Barre du boss final qui n'avance pas | `trk0`, `trkDays` (`wcDays` dès janvier 2027) | `tests/boss-mois-browser.js` |
| Récompense pas proposée ou payée deux fois | `trkPend`, `trkTake` | `tests/boss-mois-browser.js` |
| Niveau du passe pas payé, ou payé deux fois | `psLv`, `psSync`, `psPay` (clé `sp<mois>-<n>`, `S.bossX[mois].sp`) | `tests/passe-saison-browser.js` |

## Trouvé par les audits
- 22 déc. 2026 (12.289.0) : Quêtes, défi de la semaine, suppression d'une séance relus. Corrigé dans `forgetSession` (voir l'audit `economie`).
- 22 déc. 2026 : analyse automatique du code et ouverture de tous les écrans : rien de cassé.

<!-- mesure -->
## Ce que les tests vérifient (mesuré le 2026-12-22, refaire avec `node scripts/couverture.js`)
60 fonctions sur 68 tournent dans au moins un test d'écran (88 %). Tests à lancer d'abord : `tests/en-scan.js`, `tests/tour-browser.js`, `tests/tous-ecrans-browser.js`, `tests/audit-browser.js`, `tests/guild-chat-browser.js`.

Jamais lancées par un test d'écran (à vérifier à la main si on y touche, ou écrire le test) :
- `src/js/jeu-hebdo/quetes-titres.js` : hsCardio, cmin, qfXP, qfMsg, qUnfair, dgGold, dgChest, prExplain
<!-- /mesure -->
