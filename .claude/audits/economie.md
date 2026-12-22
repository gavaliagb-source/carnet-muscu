# Audit : Or, coffres, marchand

L'Or, les coffres, le marchand Barnabé, les potions.
Comment c'est fait : `.claude/domaines/economie.md`.

## Fragile (à lire avant de toucher)
- Tout gain passe par `giveGold` avec une clé unique : c'est ce qui empêche d'être payé deux fois.
- Un gain de matériaux passe par `matGain` ; `matAdd` sert à payer et rembourser, sinon le bonus de l'anneau se fabrique tout seul.

## Si ça casse
| Signe | Où regarder | Quoi faire |
|---|---|---|
| Or en double | Clé de `giveGold`, fusion entre appareils | `tests/xp-history.test.js`, `tests/sync-conflict.test.js` |
| Achat payé mais objet absent | `shopBuy`, `Gear.fits` | `tests/butin-browser.js` |
| Coffre qui ne s'ouvre pas | `chestRoll`, `chestFill` | `tests/butin-browser.js` |

## Trouvé par les audits
- 22 déc. 2026 (12.289.0) : Tous les endroits qui donnent ou prennent de l'Or, des matériaux ou de l'XP ont été listés et relus (village, Forge, Atelier, Coffre, Puits, raid, coffres) : prix vérifié avant de payer, clé unique partout. Supprimer une séance reprend maintenant aussi l'XP de classe, de retour et d'activité, et son Or d'activité (`forgetSession`), même pour plusieurs séances supprimées d'un coup.
- 22 déc. 2026 (12.288.0) : `economie-v2.js`, `coffres.js` et `or-marchand.js` relus. La mise d'un défi est payée avec une clé (`goldAdd('bet|…')`), donc une seule fois sur deux appareils. Rien d'autre.

<!-- mesure -->
## Ce que les tests vérifient (mesuré le 2026-12-22, refaire avec `node scripts/couverture.js`)
86 fonctions sur 94 tournent dans au moins un test d'écran (91 %). Tests à lancer d'abord : `tests/ux-browser.js`, `tests/en-scan.js`, `tests/tour-browser.js`, `tests/village-browser.js`, `tests/data-integrity.js`.

Jamais lancées par un test d'écran (à vérifier à la main si on y touche, ou écrire le test) :
- `src/js/economie/or-marchand.js` : shopHot, shopRe, shopItem, shopAsk, shopBuy, forceLeft
- `src/js/economie/economie-v2.js` : monName, seasonCard
<!-- /mesure -->
