# Audit : Raid de guilde

Le raid de guilde, joué dans le Puits avec un boss partagé.
Comment c'est fait : `.claude/domaines/raid.md`.

## Fragile (à lire avant de toucher)
- Le document du raid est partagé : l'envoi se fait dans une transaction (`r11Submit`), jamais autrement.
- Les règles de `raid-dice.js` et de `firestore.rules` doivent dire la même chose, sinon l'envoi est refusé.

- Équilibre à trancher par le propriétaire : la Rune Épines retire 8 % de la vie **maximale** à chaque attaque ; sur la cible de 300 000 PV du boss, elle donne à elle seule environ 2 600 dégâts de raid (1 060 sans Rune).
- Runes changées ou ajoutées : refaire `XP_TOP` avec `node scripts/raid-runes.js` (environ 15 minutes).

## Si ça casse
| Signe | Où regarder | Quoi faire |
|---|---|---|
| Dégâts perdus | `r11After`, `r11Submit`, `r11Resume` | `tests/raid-dice-browser.js` |
| Erreur « reading 'n' » dans la boutique d'une expédition | Boss de raid sans modificateur (`run.boss.mod = null`, `raidOpen` de `rf-ui.js`) : tout `RF.MODS[…]` doit être gardé | `tests/rf-browser.js` (boutique de raid) |
| Énergie à zéro | `r11Energy`, séances de la semaine | `tests/raid-dice.test.js` |
| Écran figé après Encaisser en raid | aperçu du boss de `shopHtml` (`rf-ui.js`) : le boss de raid n'a pas de `mod` | `tests/raid-tour-browser.js` |
| Le raid change le Donjon | `metaRun` et `chalCheck` sortent tout de suite si `run.raid` ; la run du raid vit dans `runelift-rf-raid` | `tests/raid-tour-browser.js` |

## Trouvé par les audits
- 22 déc. 2026 : analyse automatique du code et ouverture de tous les écrans : rien de cassé.
- 23 déc. 2026 : tour complet joué (2 combats, boutique, boss, mort, fuite, reprise du Donjon). Trouvé et réparé : la boutique plantait en raid (boss sans modificateur), Encaisser pouvait rester grisé, et le raid écrivait dans la progression du Donjon (record, niveaux de mains, album, Runes de défi).

<!-- mesure -->
## Ce que les tests vérifient (mesuré le 2026-12-22, refaire avec `node scripts/couverture.js`)
23 fonctions sur 43 tournent dans au moins un test d'écran (53 %). Tests à lancer d'abord : `tests/raid-dice-browser.js`, `tests/en-scan.js`, `tests/tour-browser.js`, `tests/v2-browser.js`, `tests/data-integrity.js`.

Jamais lancées par un test d'écran (à vérifier à la main si on y touche, ou écrire le test) :
- `src/js/raid/oeuf-parasite.js` : eggEnd, eggImg, eggResources, eggGoldTotal, eggRates, EGG_RULES, eggReturn, eggInfo
- `raid-dice.js` : validStep
- `raid-familiars.js` : RaidFamiliars, hasSpecies, element, validMark, profile, actionError, prepare, strikeProtection, strikeLoss, craft
- `raid-talents.js` : RaidTalents
<!-- /mesure -->
