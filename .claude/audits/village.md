# Audit : Village et bâtiments

La carte du Village, les bâtiments, les intérieurs, l'Alchimiste, le modèle de données du jeu.
Comment c'est fait : `.claude/domaines/village.md`.

## Fragile (à lire avant de toucher)
- Décor vivant (`decorVif`, `src/js/village/decor-vivant.js`) : le shader `DV_FS` tourne sur des puces de téléphone très différentes. Pas de `pow()` sur un nombre qui peut être négatif, pas de `smoothstep` aux bornes inversées, pas de boucle à borne variable : ce qui marche ici peut donner du noir ailleurs. Les mesures de `DV_LIEUX` sont en pixels de l'image du lieu : une image refaite avec un autre cadrage casse le moulin, la lanterne et le ciel, et les textures de `assets/village/lieux/vif/` sont à refaire (`scripts/decor-vivant/`). Le canvas laisse voir l'image dessous là où il n'a pas encore dessiné : il ne faut jamais retirer l'image. Test : `tests/decor-vivant-browser.js`.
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
| Lieu noir, taches noires sur l'eau, décor figé sur un téléphone | `DV_FS`, `dvPrepare` (`src/js/village/decor-vivant.js`) | Bouton du vent dans la barre du lieu pour couper ; en urgence, vider `DV_LIEUX` (l'image fixe revient pour tous) |
| Moulin ou lanterne décalés, ciel qui mord sur une montagne | `DV_LIEUX`, textures `assets/village/lieux/vif/` | Refaire les textures du lieu (`scripts/decor-vivant/`) |

## Ce que les tests ne voient pas (décor vivant)
- Le test vérifie le branchement (textures présentes, canvas posé, mouvement, bouton, repli), pas la beauté : un mouvement trop fort, une couture, une tache se jugent à l'œil, sur une capture ou un vrai téléphone.
- Rien n'a tourné sur un vrai téléphone avant la mise en ligne du 26 déc. 2026 : fluidité et batterie à juger par le propriétaire. Le navigateur des tests dessine sans carte graphique.
- Moteurs de Firefox et de Safari : `tests/decor-vivant-browser.js` y est joué par `.github/workflows/navigateurs.yml` (sans bloquer la publication). S'ils n'ont pas WebGL sur la machine de GitHub, seule l'image fixe y est vérifiée : lire la dernière ligne du test.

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
