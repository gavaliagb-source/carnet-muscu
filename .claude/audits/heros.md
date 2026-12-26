# Audit : Héros, classes, équipement

Niveau, classes, attributs, arbre, talents, équipement, médailles, trophées.
Comment c'est fait : `.claude/domaines/heros.md`.

## Fragile (à lire avant de toucher)
- Un talent de classe : le texte et l'effet sont sur la même ligne de `raid-talents.js`. Un nouveau levier doit être lu par `puitsHero`, borné dans `RF.newRun` (`HX`), appliqué dans `rf-engine.js` et annoncé par `heroLine` ; sinon il ne fait rien sans le dire (`tests/talents-browser.js` le voit). Ne pas changer l'ordre des choix : `S.ctal` garde leur numéro.
- Médailles de séances (12.303.0) : heures plafonnées à 4 h par séance (`MED_HMAX`), petites marches ignorées à partir de `MED_WALK` avec la règle de `defi-semaine.js` (`wcCardio`). Changer `WKC.cardio` change donc aussi ces médailles. Test : `tests/medailles-regles-browser.js`.
- Le héros agit dans le Puits par `puitsHero` : un bonus trop fort casse l'équilibre mesuré du Donjon.
- Le grimoire et la vue en liste montrent le même arbre : changer les deux.
- `rollItem` et les raretés sont dans `runelift-v2.js`.

## Si ça casse
| Signe | Où regarder | Quoi faire |
|---|---|---|
| Niveau qui change tout seul | `hunter`, `xpRaw`, `xpCompact` | `tests/xp-history.test.js` |
| Équipement perdu | `Gear.take`, place du Coffre | `tests/gear.test.js`, `tests/grenier-browser.js` |
| Points de talent faux | `attrPts`, `attrSpent` | `tests/attributs-browser.js` |

## Trouvé par les audits
- 22 déc. 2026 (12.289.0) : Événements, fantôme, attributs, Forge et Coffre (`gear.js`, actions) relus ; Arbre, talents, cosmétiques et médailles seulement par le robot et les tests. Corrigé : les médailles de distance comptent toujours en km.
- 22 déc. 2026 : analyse automatique du code et ouverture de tous les écrans : rien de cassé.

<!-- mesure -->
## Ce que les tests vérifient (mesuré le 2026-12-22, refaire avec `node scripts/couverture.js`)
269 fonctions sur 295 tournent dans au moins un test d'écran (91 %). Tests à lancer d'abord : `tests/ux-browser.js`, `tests/village-browser.js`, `tests/maison-browser.js`, `tests/tour-browser.js`, `tests/en-scan.js`.

Jamais lancées par un test d'écran (à vérifier à la main si on y touche, ou écrire le test) :
- `src/js/heros/fantome-cache.js` : ghostStart, ghostTap, addExercise
- `src/js/heros/evenements-xp.js` : evWin
- `src/js/heros/niveau-classes.js` : pclIc
- `src/js/heros/attributs.js` : heroFx, clsEvoOpen, plus
- `src/js/heros/arbre.js` : treePower
- `src/js/heros/trophees-rangs.js` : awaken
- `src/js/heros/talents.js` : ctHot, attrHot, armHot
- `src/js/heros/forge-equipement.js` : elOf, eqOpen
- `src/js/heros/histoire-pouvoirs.js` : storyFull, raidNoticeDelta, powOpts, powAgain, powRow, powUse
- `gear.js` : Gear, icon, giveGem, fullTxt
- `grimoire.js` : Grimoire
<!-- /mesure -->
