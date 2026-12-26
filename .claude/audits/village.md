# Audit : Village et bâtiments

La carte du Village, les bâtiments, les intérieurs, l'Alchimiste, le modèle de données du jeu.
Comment c'est fait : `.claude/domaines/village.md`.

## Fragile (à lire avant de toucher)
- Lieux (`LIEUX`) : ils passent par la vue des intérieurs (`Interiors`), qui remplace leur image à chaque rendu. Leurs zones sont en % d'une image 16:9 dont les 8 versions ont le même cadrage : une image refaite doit le garder. Test : `tests/lieux-browser.js`.
- `vueDecor` enveloppe le contenu de 10 écrans du jeu (liste `VUE_SCENE`) : leur premier élément n'est plus leur carte mais `vparch`, et la scène prend environ 240 px en haut. Un écran où l'on joue ou où l'on écrit (chat, raid) ne doit pas entrer dans la liste, ni un écran qui remplit tout l'écran avec un pied fixe : le Grimoire y perdait ses boutons sous la barre du bas (vu par `tests/maison-browser.js` avant la mise en ligne). La scène dépend de la liste des intérieurs (`Interiors.ART`) : tant qu'elle n'est pas arrivée, l'écran s'affiche sans scène, puis se redessine. Test : `tests/vues-scene-browser.js`.
- `runelift-v2.js` contient les règles de presque tout le jeu et la migration des vieilles sauvegardes : le modifier touche plusieurs domaines.
- Les images du Village sont gardées en cache sans revérification : changer le nom ou `?v=`.

## Si ça casse
| Signe | Où regarder | Quoi faire |
|---|---|---|
| Bâtiment payé mais pas construit | `buildCheck`, `S.village` | `tests/village.test.js` |
| Image noire ou manquante | `assets/village/layers/manifest.json` | `tests/village-browser.js` |
| Zone qui ne répond pas | `village.js`, taille d'écran | Fold ouvert et fermé |

## Trouvé par les audits
- 22 déc. 2026 (12.289.0) : Constructions, achats, Forge, Atelier, Sanctuaire, Refuge (toutes les actions de `village.js`) relus : rien à corriger.
- 22 déc. 2026 : analyse automatique du code et ouverture de tous les écrans : rien de cassé.

<!-- mesure -->
## Ce que les tests vérifient (mesuré le 2026-12-22, refaire avec `node scripts/couverture.js`)
231 fonctions sur 261 tournent dans au moins un test d'écran (89 %). Tests à lancer d'abord : `tests/village-browser.js`, `tests/maison-browser.js`, `tests/rf-browser.js`, `tests/tour-browser.js`, `tests/grenier-browser.js`.

Jamais lancées par un test d'écran (à vérifier à la main si on y touche, ou écrire le test) :
- `src/js/village/ambiances.js` : Amb, panel
- `village.js` : Village, hub, panel, fullTxt, runeFxTextOld, feedFam
- `interiors.js` : Interiors, halo, iconOf, celName, celLab, celDesc, celSub, celSheet, celUp
- `runelift-v2.js` : famStage, actLeft, meditatedToday, cellarCheck, cellarUp, forgeFor, gearMul, recycleValue, nextGem, fuseCost, rollGem, powerOf, rollCurse
<!-- /mesure -->
