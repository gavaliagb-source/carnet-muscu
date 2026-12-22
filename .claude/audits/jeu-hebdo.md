# Audit : Quêtes, boss du mois, bestiaire, histoire

Quêtes, boss du mois, bestiaire, titres, histoire.
Comment c'est fait : `.claude/domaines/jeu-hebdo.md`.

## Fragile (à lire avant de toucher)
- Tout dépend de la date : `wkKey` (lundi) et `dkey`. Tester un dimanche soir et un lundi matin.
- Les quêtes du jour doivent rester identiques si on rouvre l'appli.

- Cartes gravées : un seul contexte WebGL à la fois, fermé dès que la carte quitte l'écran ; trop lent, perdu ou refusé = l'image fixe reste. Changer un dessin `boss/bc<n>.webp` = refaire aussi `assets/cartes/c<n>.webp` et `ban/bn-mb<n>.webp`.

## Si ça casse
| Signe | Où regarder | Quoi faire |
|---|---|---|
| Quête non comptée | `gqTick` | `tests/audit-browser.js` |
| Carte de boss immobile ou vide | `bcPlay` | `tests/cartes-boss-browser.js` |
| Boss du mois non battu malgré le record | `monthBoss`, `bossKill` | `tests/event-browser.js` |

## Trouvé par les audits
- 22 déc. 2026 (12.289.0) : Quêtes, défi de la semaine, suppression d'une séance relus. Corrigé dans `forgetSession` (voir l'audit `economie`).
- 22 déc. 2026 : analyse automatique du code et ouverture de tous les écrans : rien de cassé.

<!-- mesure -->
## Ce que les tests vérifient (mesuré le 2026-12-22, refaire avec `node scripts/couverture.js`)
60 fonctions sur 68 tournent dans au moins un test d'écran (88 %). Tests à lancer d'abord : `tests/en-scan.js`, `tests/tour-browser.js`, `tests/tous-ecrans-browser.js`, `tests/audit-browser.js`, `tests/guild-chat-browser.js`.

Jamais lancées par un test d'écran (à vérifier à la main si on y touche, ou écrire le test) :
- `src/js/jeu-hebdo/quetes-titres.js` : hsCardio, cmin, qfXP, qfMsg, qUnfair, dgGold, dgChest, prExplain
<!-- /mesure -->
