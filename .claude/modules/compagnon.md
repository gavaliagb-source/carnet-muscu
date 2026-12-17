# Compagnon / familier (buddy)

## 12.127.0 : audit du 15 décembre
- Dossier `comp/` (ancien art) supprimé ; `compPic` sans repli `comp/`, `compSrc` renvoie l'image fixe ; humeur triste = icône goutte.

## Fichiers clés
- `index.html` « Compagnon : un œuf, puis la créature que TU choisis » : espèces `COMP`, état `compSt()`, `compOn()`.
- `index.html` « Lien avec le compagnon (cœurs) » : 10 cœurs par jour au plus, jamais de baisse.
- `index.html` « Marionnette » : animation WebGL d'une image fixe (`PUP_VS`, `PUP_EYES`).
- `index.html` « Easter egg (9.205) : un fantôme perdu… » : `ghostStart()`, `GH_VIEWS` (depuis 12.38.0 : une petite méduse de braise perdue).
- Répliques : `COMP_VOICE`. Images (Phase 6, 12.38.0) : `fam/<p>-<1|2|3>[c|s].webp` (c = yeux fermés, s = endormi) et `fam/<p>-oeuf.webp`, `fam/oeuf.webp` (Œuf mystérieux), via `compPic(sp, stade, suf)` et `compEgg(sp)` ; `p` = préfixe dans `COMP` (les ids restent panda, rhino… pour les sauvegardes). Créatures : panda = Tisonnier, rhino = Rouillard, renard = Follet, axolotl = Mousselin, lion = Gargouille, pegase = Phalène de cendre, sanglier = Mange-Rouille, panthere = Suiron, ours = Racinier, tortue = Reliquaire, fantome = Méduse de braise (secret), parasite = Larve de rouille (secret). Anciennes images `comp/` à retirer.
- `raid-familiars.js` : profils des 12 familiers de raid, humeurs, consommables.

## Points d'entrée
- Fiche familier (vitrine, frise d'évolution, cœurs du jour, pouvoirs de raid) depuis l'onglet Guilde.

## Dépendances
- Musculation : les séances donnent les cœurs ; le compagnon peut s'afficher sur le minuteur.
- Runelift 2.0 (12.19) : `S.familiars` (`active`, `list[id].xp`) porte l'XP du familier, niveau 1 à 30 et stade 1 à 3 calculés (`RuneliftV2.famOf`) ; convertie une fois depuis les cœurs (60 = niv. 10, 130 = niv. 20, 250 = niv. 30). Les quatre activités donnent de l'XP (`actGrant`). Depuis la Phase 4 (12.33.0), c'est la seule source de progression (voir plus bas) ; `S.comp` garde espèce, nom, actif, cœurs d'affection : ne pas le retirer.
- Raid : le familier actif donne un pouvoir (`raid.md`).
- Village (12.20) : le Refuge liste les familiers (`famOf`), change le familier actif et donne +10 % d'XP de familier par niveau au-delà du 1er (`actBoost`).
- Donjon roguelite : `sheet()` traduit l'élément du compagnon en familier de combat (soin, brise-garde ou dégâts).
- Économie : objets de Barnabé liés aux compagnons.

## Tests
- `tests/raid-familiars.test.js`, `tests/workout-polish-browser.js` (fiche familier).

## Pièges
- Contenus cachés (fantôme, parasite) : ne pas les révéler dans les notes de version.
- Créatures 100 % originales.

## Familiers v2 (Phase 4, 12.33.0)
- `S.familiars.list[id] = {xp, ev, wn?, eg?}` : `ev` = éveil (0 bébé, 1 jeune, 2 adulte), migré une fois depuis le plus haut des cœurs (60 → 1, 130 → 2) ou du niveau. Plafond `FAM_CAP` 10/20/30 (`famAdd` → `wait`). Forme dorée = adulte niveau 30 (`golden`).
- Rituel d'éveil : Refuge, poste `ritual` (`vl-evo`), coût `EVOLVE_COST` (niv. 10 : 30 herbes + 200 Or ; niv. 20 : 60 herbes + 1 Cœur de raid + 500 Or ; 40 et 80 herbes avant 12.137.0), cérémonie `evoCeremony` (fenêtre `#famevo`).
- Écrans : `compOf().st` et `bondH()` viennent de `famHearts(sp)` (paliers BOND dérivés du niveau et de l'éveil) ; la fiche montre la frise niv. 1/10/20/30 (`data-lv`), le niveau et la compétence. Caresser : 2 XP par cœur (`bondCollect`). Nouvel œuf : à la forme dorée (`actGrant`), plus aux 250 cœurs.
- Donjon : `FAM_SKILL` (12 familiers : `kind` damage/heal/break + passif `fx`), `famSkill(id, f)` (× `FAM_FXM` et `FAM_POW` selon le stade), `famCombat(S)` lu par `sheet()`. Raid : inchangé (Phase 5).
- 12.50.0 : la carte du compagnon (`compCard`) n'est plus dans Aventure : elle est en tête du poste Enclos du Refuge (Village).

## Couvoir (12.54.0)
- Les nouveaux familiers s'achètent au Refuge, poste Enclos (`village.js` : `hatchery`, `eggCost`, `EGG_MYST`, actions `vl-egg`, `vl-eggm`, `vl-dupsell`, `vl-dupfeed`). Doublon en attente : `S.famDup`. Plus d'œuf à la forme dorée.

## 12.76.0
- Le familier actif parle aussi à la fin d'une run du Donjon (`quip` dans `rogue-ui.js`, qui lit `compOn()` et `compOf()`) ; Barnabé le remplace si le joueur n'a pas de familier.
- 12.80.0 : au Donjon, le familier actif se bat : il a des PV (25 % de ceux du héros × stade), prend une part des coups selon sa posture, tombe K.-O. sans jamais mourir, et apporte son dé dans le sac (dégâts, Garde brisée ou soin selon `RuneliftV2.famCombat`). Détail : fiche du Donjon, section 12.80.0. Le raid garde l'ancien familier.

## Remise à zéro et œuf mystère (12.106.0, décision du propriétaire du 2026-12-14)
- `compSt()` fait une seule fois (`S.comp.rz`) : retire de `S.comp.own` et de `S.familiars.list` tous les familiers normaux ; les secrets (`COMP[k].egg` : fantome, parasite) restent avec leur niveau. `S.comp.carry = {xp, ev, h}` garde le meilleur niveau, son éveil et le plus grand nombre de cœurs ; `compPick` les pose sur le prochain familier obtenu (œuf mystère ou œuf acheté au Refuge), puis efface `carry`. Les noms ne sont pas repris. `S.famDup` est vidé.
- Œuf : sans familier, c'est le « premier œuf » (`compReady` vrai dès qu'il y a un `carry`, sinon au niveau `HATCH_LV`) ; avec un familier secret, `S.comp.eggs = 1`.
- Fenêtre `compChoose` (12.190.0, choix du propriétaire) : le joueur touche un familier (`chFav`, un seul) et `comp-hatch` → `compHatch()` le lui donne par `compPick`. Plus de 4 préférés ni de hasard ; l'œuf mystère payant du Refuge reste au hasard.
- Nom (12.190.0) : modifiable quand on veut, `comp-ren` → `famRename(k)` → `comp-renok` (Autel d'éveil, fiche) ; vide = nom d'origine.
- Piège : la fusion entre appareils peut ramener un familier retiré si un autre appareil n'a pas encore la 12.106.0 ; il resterait alors (le drapeau `rz` est déjà posé).
- Test : `tests/familiers-browser.js`.

## Lutin des poussières (12.125.0)
- 3e familier secret (`COMP.lutin`, `egg: 1`, `ok: 0`, images `fam/lutin-*.webp`, sans `pup` : pas de marionnette ni de clignement), trouvé au grenier de la Maison (voir `village.md`). Voix `COMP_VOICE.lutin`, pouvoir au Donjon `FAM_SKILL.lutin` (soin, +3 % de soins). Gardé par la remise à zéro comme les autres secrets.
