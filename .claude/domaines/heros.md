# Héros et progression

Code : `src/js/heros/`, `src/css/heros/` et les fichiers JS listés dans `src/domaines.json`. Dans ce texte, « `index.html` : … » veut dire « dans `src/` » (`node scripts/build.js --ou nom`). Audit, dépannage : `.claude/audits/heros.md`.

## État : Bêta, branché sur le Puits
Les changements récents, du plus neuf au plus vieux (garder 8 lignes au plus, le reste est dans `.claude/journal.md`) :
- 12.277.0 : arme ou armure lourde = +1 de puissance dans le Puits (`heavyOf`)
- 12.276.0 : enchantements, effets légendaires et objets de l'ancien raid retirés (`oldMigrate`)
- 12.259.0 : l'anneau porté donne plus d'un matériau (`ringMat`, `matGain`) et ne compte plus dans le Puits
- 26 déc. 2026 : **les 40 talents de classe refaits pour le Puits** (choix du propriétaire). `raid-talents.js` dit exactement ce que le jeu applique ; `CT_PUITS`, `CT_COL` et `heroFx` retirés. Leviers → `puitsHero()` → `RF.newRun` (`HX`, bornes) → `heroXm`, `startFight`, `play`, `win`, `heal` ; `wp` par `armPick` (`rf-ui.js`), `raid` = `boss` au Puits et `heroRaid` au raid (jamais les deux). Avant, les 4 talents « familier » ne faisaient rien et le niveau 50 valait le niveau 10. Arbre : `page_class2.webp` (10 anneaux), un choix à gauche, un à droite. Mesuré avec le robot du Puits (60 descentes par classe) : +0,1 à +0,4 Profondeur contre aucun talent, comme avant. Tests : `tests/talents.test.js`, `tests/talents-browser.js`.
- 12.256.0 : attributs, talents et équipement décrits et appliqués dans le Puits (`puitsHero`, `Gear.puits`, `Gear.fxLines`)
- 12.250.0 : tuiles de la page Personnage retirées (`clsTiles`)
- 12.192.0 : fenêtre d’un attribut du grimoire avec effets avant → après (`fxVals`, `fxLines`), points restants justes, test `attributs-browser`
- 12.191.0 : « Coffre plein » montre les effets (`ofFx`, `ofSelHtml`, `stkFx`), toucher = choisir, `gr-ofsell` = vendre
- 12.157.0 : Endurance → vie max (`attrB.hp`, 10 % au plus), bouton « Placement auto » et textes périmés retirés
- 12.137.0 : anneaux vides cachés sur la page de classe du grimoire (`.grhide`)
- 12.134.0 : Coffre à cases (10 × niveau de la Maison, piles de 8, `Gear.space`/`fits`/`take`, fenêtre « Coffre plein »), plus de maximum par potion ni par Gemme
- 12.131.0 : tout effet affiché agit au Donjon ou au raid : 40 talents de classe réécrits (`raid-talents.js`, combat seulement), Agilité → Esquive (`gx.dr`), Esprit → familier (`mul.fam`), Endurance → énergie de raid, Charge (`Gear.LOAD_NUM`), effets d'objets par famille (`fxText`), Hâte → face d'arme +1 (`heroFx`, `heroRaid`)
- 12.127.0 : statut et classe au Miroir de la Maison (vue `ghero`), « 0 point(s) » corrigé
- 12.108.0 : images des 36 armes, 9 armures, 8 anneaux et 4 Gemmes (`assets/gear/`, `Gear.art`, `Gear.gemArt`)
- 12.53.0 : 10 classes libres et changeables, niveau/points/talents/équipement par classe (`A.cx`, `A.B`, `A.tx`), maîtrise par les combats (`A.mw`), plus de Prestige ni de Pouvoir de la semaine
- 12.48.1 : grimoire
- 12.39.0 : héros Dark Fantasy

## Points d'entrée (ancien index)
- `index.html` : `hunter`, `clsCur`, `attrOpen`, `vGHero` ; grimoire de l'arbre : `grimoire.js` (`Grimoire.open`, vue `grim`, images `assets/grimoire/`) ; équipement : `gear.js` (`Gear.open`, `Gear.sheet`), règles dans `runelift-v2.js`

## 12.127.0 : audit du 15 décembre
- L'Aventure (`vGuild`) ne garde que la Lune de chance, le Donjon (`rogueSum`) et les coffres à ouvrir (`gChestSum`). Le statut (ancien `gHeroSum`) est au Miroir de la Maison (vue `ghero`) ; Armurerie, Trophées, Médailles et Bestiaire sont au Mur des trophées (vue `trophies`). `gLinks`, `gHeroSum`, `doNow`, `unlNext` retirés.
- « place tes 0 point(s) » : phrase accordée, cachée à 0 point.

## Fichiers clés
- `index.html` « Système de chasseur (niveau, rang, XP) » : `hunter()`, `HRANKS`.
- `index.html` « Classes (v9.93) », « Classe du joueur » : `clsCur()`, `pclMast()` ; portraits (Phase 6, 12.39.0) : `pclImg(k, sz, look, maîtrise, full)` lit `hero/b/<classe>-<m|f>[-v].webp` (buste 512²) ou, avec `full`, `hero/<…>.webp` (en pied 768 × 1152) ; `pclArt(k, look, teint)`, `PCL_ART` = numéro de l'image sans suffixe, teint `S.settings.skin` (0 = d'origine, 1 clair, 2 moyen, 3 foncé ; choix « Teint » dans `attrOpen`, action `at-skin`). Anciens portraits `cls/` plus utilisés, à retirer.
- `index.html` « Arbre du héros (9.190) » : attributs, talents, pouvoir ultime (`attrOpen()`, `ATTR`).
- `index.html` « Arbre de talents de classe », « Pouvoirs de classe », « Histoire de classe ».
- `index.html` « Équipement (Phase 3.0) » (`eqCur`, `eqOpen` → écran Équipement) ; images `wp/` (trophées). Depuis la 12.19 : éclats = `S.mats.ore` (`fgLeft()`, `matAdd`), niveau d'arme = `S.inv.weapons[nom].lv` (`fgLv`), arme équipée = `S.inv.equipped.weapon`, Pierres d'âme (ex-Pierres d'oubli) = `S.mats.soulStone`. 12.20 : la Forge du Village plafonne l'amélioration (`fgCap`) et chaque niveau coûte aussi de l'Or (`fgGold`) ; le niveau d'une arme garde ses Runes (`S.inv.weapons[nom] = {lv, runes}`).
- `runelift-v2.js` : modèle v2 (`migrateToV2`, `S.mats`, `S.village`, `S.inv`, `S.familiars`) et récompenses d'activité (`actReward`) ; côté appli : `migrateToV2(s)`, `actGrant()`, `actWorkout()`.
- `index.html` « Saison : XP gagnée pendant le mois seulement », « Écran « Rang supérieur » ».
- `index.html` « Récompenses de la Guilde : titres, thèmes et cadres », « L'Armurerie », « Guilde+ » (ensembles, carte de héros) ; images `frm/`, `ban/`, `emb/`.
- `index.html` « Économie v2 (9.188) » : l'XP ne vient que des séances et des records.

## Équipement (Phase 3, 12.23.0)
- Règles pures dans `runelift-v2.js` : `RAR` (Commun, Peu commun, Rare, Épique, Légendaire ; couleur, multiplicateur), `WTYPE` (Arme lourde [Marteau, Épée lourde, Hache], Dagues, Lance, Arc, Bâton, Épée et bouclier : nom, icône, compétence `atk`, élément `el`, matériau, effets `fx(P)`), puissance `itemPow` = (0,6 + 0,02 × niveau d'objet) × rareté × (1 + 0,08 × amélioration), effets `itemFx` (`wb` dégâts d'arme, `dmg`, `brk`, `crit`, `first`, `bleed`, `poison`, `hp`, `parry`, `pay`).
- Phase 3.0 (12.24.0) : les records ne sont plus des armes. `migrateArsenal` (une fois, `S.v2.p30`) rembourse la forge des armes de record (éclats + Or), rend leurs Gemmes, donne l'arme de départ `starter` (type selon `EL_TYPE` de l'arme portée). Les records = Trophées (`vShadows`, vue `shadows`, lien « Trophées de tes records » dans l'écran Équipement). Plus de `fgOpen`, `fg-up`, `eq-set`, `recItem` ; `armHot` vaut toujours faux. Attributs et talents de classe inchangés jusqu'aux étapes 3.6 et 3.7.
- `gear.js` : écran Équipement (`Gear.open(slot)`, onglets `data-gt`, jamais `data-tab` qui change d'onglet de l'appli), fiche (`Gear.sheet(id)` : équiper, améliorer, vendre, recycler, comparaison), butin `Gear.dungeon(run)` et `Gear.raid()`, `Gear.give(item)` (sac de 60 : au-delà, vendu tout de suite). Actions `gr-…` (dispatch dans `onClickAct`).
- `eqCur()` ne rend qu'une arme de butin `{name, key, loot, item, el, rk, fl, bon}` (ou null) ; `wpInfo`, `wpType` (au raid, Bâton et Épée et bouclier frappent comme l'Épée) et `wpArt` la reconnaissent ; `wpArt`/`wpInfo` servent encore à dessiner les trophées.
- Migration : `migrateItems` (appelée par `migrateToV2`) donne aux anciennes armures et anneaux une rareté et un niveau d'objet qui gardent au moins leur ancien bonus.

## Points d'entrée
- Vues : `vGHero`, `vGSeason`, `vGArmory`, `vShadows`.

## Dépendances
- Musculation, Cardio, Étirements, Méditation : `actGrant()` donne matériaux et XP du familier ; Étirements et Méditation donnent aussi 30 XP et 5 Or (2 par jour chacun, 2 min au moins).
- Raid : l'expédition se joue dans l'Arène avec le même `gearOf()` que le Donjon ; en plus, `heroRaid()` (talents `raid`, `nrg`, `posture` et Endurance) est lu par `r11After` et `r11Energy` (`guild.js`).
- Donjon roguelite : `sheet()` lit niveau, attributs, arme, classe.
- Coffre de la Maison (12.123.0) : `Gear.chest` (grille `#cfbox`, actions `gr-cf…`), cadenas `it.lk`, revente `RuneliftV2.sellValue`, `POT_SELL`, `GEM_SELL` ; `Gear.stackRe` appelé par `potRe`.
- Économie : achats et coffres donnent armes et cosmétiques.

## Tests
- `tests/gear.test.js` (objets, butin, sac, migration, moteur), `tests/village-browser.js` (Forge, écran Équipement, fiche du Donjon), `tests/runelift-v2.test.js`, `tests/v2-browser.js`, `tests/ux.test.js`, `tests/ux-browser.js`, `tests/raid-tactics.test.js` (talents), `tests/en-scan.js`.

## Catalogue (3.1, 12.26.0)
- `runelift-v2.js` : `MODELS` (36 armes, 6 par type, `MODELS_OF`, `OLD_MODEL` pour la migration), `GEAR` (armures `wt` l/m/h, anneaux), `ENCH`/`ENCH_N` (0-3 enchantements selon la rareté), `GEM_N` (1-3 emplacements), `LEGEND` (effet unique). `itemParts` (base, modèle, enchantements, légendaire) → `itemFx`. `rollItem` tire modèle + extras ; `migrateCatalog` complète les vieux objets (graine `cat|id`).
- Un modèle doit avoir le même type que l'arme (`modelOf` sinon retombe sur le modèle par défaut du type).
- Effets seulement sur de vrais leviers : pas de « +1 action » (le moteur change les actions en trop en Relances).

## Enchantements Maudits (3.2, 12.27.0)
- `CURSE` (7) : `up` (× tirage × niveau d'objet) et `down` (fixe, négatif). Objet : `cu = [clé, tirage]`, un au plus (`curseOf`). Butin seulement (`rollItem({curse: 1})`, chance `CURSE_P` par rareté), jamais Forge ni boutiques.
- `itemParts().cu` → `itemFx` ; `gearFx` borne `roll1` à −1. Raid : non concerné (lit seulement `wb`).

## Charge (3.3, 12.28.0)
- `capOf(F, E)` = 14 + 0,6 × (attributs avec paliers, 6 au moins chacun) ; `wornWeight` (arme, armure, anneau ; `swap` pour simuler un remplacement) ; `loadOf` → `{w, cap, pct, tier, t}` ; `LOAD_T` (Léger ≤ 40 %, Équilibré ≤ 70 %, Lourd ≤ 100 %, Surchargé).
- `gear.js` : `loadBox()` dans l'écran Équipement, ligne « Charge avec cet objet » sur la fiche. Attributs lus avec `attrV('f')`, `attrV('e')` (valeurs brutes).

## Gemmes (3.4, 12.29.0)
- `gearFx` lit `w.runes` avec `gemParse` : effet `RUNE_FX[k](runePow × GEM_M[r])`. Vendre ou recycler une arme perd ses Gemmes serties (prévenu dans la confirmation). Fiche d'objet : Gemmes serties listées sous les emplacements.

## Attributs de combat (3.6, 12.31.0)
- Clés gardées : `f` Force, `e` Endurance, `d` Agilité (ex-Discipline), `s` Esprit. Plus aucun bonus d'XP (`attrXp` = talents seulement) ni de coffre (Esprit retiré de `chestRoll`).
- Donjon : puissance = `RuneliftV2.powerOf(type d'arme, attributs avec paliers)` (`WSCALE`), PV/Parade = Endurance, capacité de charge = Force + Endurance. Depuis 12.131.0 (`attrB`, `heroFx`) : Agilité → Esquive (0,2 % par point avec paliers, 8 % au plus), Esprit → familier (1 % par point, 25 % au plus), Endurance → +1 énergie de raid stockable à 20 et à 40 points (valeur brute).
- `attrSt` v6 : `A.free = 1` (replacement offert) pour ceux qui avaient placé des points, avis unique `attrNotice()` (`A.v6n`).

## Talents et titre de combat (3.7, 12.32.0)
- Arbre de talents de combat : `RuneliftV2.CTREE` (Fureur, Rempart, Ombre, Arcanes ; 5 talents chacun), `ctPoints(niveau)` = niveau / 5, prérequis = talent du dessus (`ctCanAdd`, `ctCanDel`, `ctValid`), stockage `S.attr.ct = {id: 1}`. Écran : `ctTree()` (section 2 de l'Arbre du héros), action `ct2` (prendre / rendre gratuitement).
- Titre de combat : `combatTitle()` → `RuneliftV2.titleOf(attributs, type d'arme)` (24 `TITLES`, passif `TITLE_A` + `TITLE_W`). Affiché dans l'Arbre du héros et l'écran Équipement.
- Donjon et raid : `gearOf()` (`arena-ui.js`) fait `addFx(gearFx, ctFx, titre.fx, passif du familier, heroFx())`.

## Effets réels (12.131.0, inspection du Village)
- Règle : tout effet affiché agit au Donjon (arène) ou au raid. `arena-engine.js` `gearFx` ramène les clés d'effet à des multiplicateurs bornés : `dmg` + `crit`×½ + `brk`×⅒ + `first` (3 %) → Épées et Fauchages ; `parry` + `shield0` → Boucliers ; `heal` → Soins ; `poison` + `bleed` → Poison (en %) ; `hp`, `roll1`, `pay` ; `dodge` → Esquive (`run.gx.dr`, 15 % au plus : un coup ennemi sur le héros perd cette part, au moins 1 dégât, `ArenaEngine.hitOn`, intention et prévision comprises) ; `fam` → dés et PV du familier (`mul.fam`, 50 % au plus) ; `cdm` → la face de l'arme gagne 1 point.
- `gear.js` `fxText` affiche ce résultat, une ligne par famille (« Épées et Fauchages +4,8 % »). `WTYPE.d` (Établi) dit la face de chaque type d'arme.
- Charge : `Gear.LOAD_NUM` (Léger +1 Relance au 1er tour et Boucliers −10 % ; Équilibré Épées +3 % ; Lourd Boucliers +12 % ; Surchargé −1 Relance et Boucliers −10 %), ajoutée par `heroFx()`.
- Talents de classe (`raid-talents.js`, 40 choix réécrits) : leviers `dmg`, `parry`, `heal`, `poison`, `hp`, `roll1`, `pay`, `fam` (Donjon et raid, par `heroFx`), `wp` (`eqCur`), `raid`, `nrg`, `posture` (raid, par `heroRaid`). Plus aucun bonus d'XP ni de matériaux (`ctXp`, `ctB('mat')` rendent 0). Colonnes du grimoire : `CT_COL`. Test : `tests/talents-effects.test.js`.
- Grimoire : noms des nœuds sur une étiquette de parchemin (`.grl`), portrait de la classe dans le médaillon du haut de la page Classe (`.grport`, le Pouvoir n'existe plus).

## Grimoire (12.47.0)
- `grimoire.js` : vue `grim` (3 pages : `attr`, `class`, `combat`), positions des nœuds `Grimoire.M` (en % des images `assets/grimoire/page_*.webp`), jetons `node_locked|open|on`, signets. Aucune règle : le tiroir `#grst` appelle `at-u`, `at-d`, `at-ok`, `at-man`, `at-pm`, `tree-reset`, `ct-pick`, `ct2` ; `attrRe()` → `Grimoire.refresh()` quand le grimoire est affiché.
- `attrOpen()` → grimoire si `GAME()` et classe choisie ; `attrOpen(false, true)` = ancienne vue en liste (bouton livre de l'en-tête, tests `ux-browser`).
- Feuilletage (12.48.1) : pli diagonal façon liseuse (`rig`, `paint`, `run` : coin tenu, médiatrice = pli, `clip-path` + rabat réfléchi par `matrix`, ombre `.grshade`) ; seuil 10 px, 28 % ou geste rapide ; `.grw[data-noswipe]` bloque le glissement « retour » de l'appli ; `prefers-reduced-motion` : changement direct.

## Classes v3 (12.53.0, plan revu le 2026-12-12)
- 10 classes au choix dès le début (`UNL.cls` 1, `clsCanEvo` faux), changement libre : `pclSwitch(k)` range le build quitté dans `S.attr.B[k]` (`p`, `ct`, `pm`, `free`, `from`, `eq` = équipement porté) et reprend celui de la nouvelle classe.
- Niveau par classe : `pclXpSync` (appelé par `render`) ajoute à `S.attr.cx[classe active]` l'XP gagnée depuis `cxL` ; `pclLvl(k)`, `attrLvl()` (= niveau de la classe active, sert aux points et aux talents). `attrPts()` = niveau − 1 + `A.tx[k]` (transfert de points libres avec 1 Pierre d'âme : `at-tx`, `at-txgo`). Le niveau du joueur (`hunter`) reste celui affiché aux autres.
- Maîtrise : `A.mw[k]` via `pclWin(n)` (Donjon : victoires × 2 + 20 au Boss ; raid : 5 par assaut). Points d'avant gardés une fois.
- Plus de Prestige (`hunter0` : `p` = paliers 100, 150, 200… pour les cosmétiques), plus de Pouvoir de la semaine (`powOk` faux), plus de placement automatique (`A.v7`), plus aucun lien classe ↔ séances (`clsBonus` 0, quêtes sans préférence, `ctXp` sans condition).

## Images d'équipement (12.108.0)
- `assets/gear/` (192 px, détourées) : `w_<modèle>.webp` (36 armes, clé de `RuneliftV2.MODELS`), `g_<clé>.webp` (9 armures et 8 anneaux, clé de `GEAR`), `gem_<crit|bleed|burn|vamp>.webp`. `Gear.art(it, sz)` met l'image dans la case de rareté (icône Lucide si le modèle est inconnu) ; `Gear.gemArt(k, sz, r)` pour les Gemmes (Atelier, emplacements d'arme dans `village.js`).

## Coffre à cases (12.134.0, choix du propriétaire)
- `gear.js` : `STACK` = 8, `Gear.space()` → `{used, cap, free}` ; une case = un objet d'équipement non porté, ou une pile de 8 au plus (une sorte de potion ou d'élixir `p:<sorte>`, une Gemme d'une sorte et d'une rareté `r:<gemme>`). Matériaux, Clés et Or : hors Coffre. Place = 10 × niveau de la Maison + coffres du sous-sol (`V2.cellarSlots`, 12.138.0) (`BEN.house`). Plus de maximum par potion (`potionMax` = Infinity) ni par Gemme (`GEM_MAX` n'est plus lu) ; `V2.addItem` ne vend plus rien.
- `Gear.fits(clé, n, sorties)` : vrai si l'ajout ne demande pas de nouvelle case, ou s'il reste la place (les unités retirées en même temps, fusion ou Alambic, libèrent leurs cases). Un Coffre déjà trop plein garde tout, mais rien n'y entre (sauf dans une pile commencée).
- Achats, fabrication, Alambic, Meule, Creuset, Vitrine, Pièce rare, retirer une Gemme sertie ou un objet porté : vérifient `fits` avant de payer, sinon `Gear.fullTxt()`.
- Butin (`Gear.give`, `Gear.giveGem`, potions des coffres `grantChestPotion`, salles du défi `potDgCheck`, familier `compPot`, Potion de soin rendue en fin de run) : `Gear.take(o)` range tout de suite, sinon l'objet attend (`OFR`, en mémoire) et la fenêtre « Coffre plein » (`#cfofr`, actions `gr-ofsell`, `gr-ofno`) s'ouvre dès qu'aucune autre fenêtre ni le Donjon n'est ouvert : vendre un objet (une pile : sa dernière case) le fait entrer, « Le laisser ici » le perd. `give` rend `{it, wait: 1}` dans ce cas (écran de fin du Donjon, coffre : « Coffre plein »).

- **Sous-sol de la Maison (12.138.0, choix du propriétaire)** : `S.cellar = {c: [niveau ×4]}` (0 = pas acheté). Règles pures dans `runelift-v2.js` : `CELLAR` (`open` 2 = niveau de Maison requis, `cost[1]` achat 300 Or + 20 bois, niv. 2 à 5 : 250 + 15, 500 + 30, 1 000 + 50, 1 800 + 80), `cellarOf`, `cellarCase(lv)` (10 puis +5 par niveau), `cellarSlots`, `cellarCheck(s, i, {gold})` (`why` : `house`, `cap` = un coffre ne dépasse pas le niveau de la Maison, `max`), `cellarUp`. Écran : pièce fixe `cellar` d'`interiors.js` (postes `c1`…`c4` → `celSheet(i)`, action `in-cel` → `celUp`, `trap` pour remonter), entrée par le poste `cellar` de la Maison (niv. 2, l'arche du mur du fond). Scène `cellar.webp` (12.143.0) ; les repères montrent l'état (`celLab` : « Coffre 2 · niv. 3 » ou « à acheter »). Au plus 50 + 120 = 170 cases.

## 12.157.0
- `attrB.hp` : Endurance → vie max au Donjon et au raid (0,3 % par point, paliers 20/40, 10 % au plus). Plus de bouton « Placement auto », de « classe évolue » ni de Prestige dans les textes.

- **12.190.0 : Pierre d'âme** : `at-tx` → `txOpen` (grimoire, liste, Sanctuaire ; visible si `txCan()`), `txDo(from, to, n)` fait tout (vérifie, retire, paie), `pclPts(k)` = points d'une classe jouée ou non, `pclPlaced(k)` = points placés (`A.p` ou `A.B[k].p`).
- **12.191.0 : « Coffre plein »** (`#cfofr`) : `gr-ofpick` choisit un objet (`OFS`) sans le vendre, `ofSelHtml` montre ses effets (`ofFx` pour l'équipement, avec « Tu portes » ; `stkFx(clé)` pour potions et Gemmes), `gr-ofsell` vend. `take({key: 'g', it})` doit passer l'objet pour montrer ses effets.
- **12.192.0 : tiroir d'un attribut** (`grimoire.js`) : `fxVals(a)` lit les vrais calculs, `fxLines(a)` compare avec et sans les points en attente de cet attribut. Dans `withPreview`, ne jamais retirer `atDT()` de `attrPts() - attrSpent()` (déjà compté).
- **12.250.0** : la page Personnage (`statusCard`, vue `ghero`) ne montre plus que le niveau, l'XP, la classe et sa maîtrise, et le bouton Apparence ; les tuiles `clsTiles` (Arbre, Arme, Potions, Marchand) sont retirées.
- **12.256.0 : le héros dans le Puits des Runes.** `puitsHero()` rassemble attributs (`attrB.str` Force, `hp` Endurance, `dodge` Agilité, `fam` Esprit), bénédiction de la Garde, talents de classe (`CT_PUITS` : les leviers de dés deviennent `ch`, `def`, `ph`, `gold`), talents de combat et titre (`Gear.puits`). Textes : `ATTR`, Arbre du héros (`eff`), Grimoire (`fxVals`, `fxLines`). Équipement : voir « Le héros de l'appli dans le Puits » dans `CLAUDE.md`. La Charge, les modèles, enchantements et malédictions ne sont plus montrés ni appliqués ; leurs champs restent dans les objets.
- **12.259.0 : anneaux = matériaux (choix du propriétaire).** L'anneau porté ne monte plus les cartes du Puits. Il donne plus d'un matériau : bois (cuivre, rubis, grenat), herbes (jade, émeraude), éclats de forge (argent, onyx, saphir), +10 / 20 / 30 / 40 / 50 % selon la rareté (`RuneliftV2.ringMat`, `matGain` d'`index.html`). Pas de collier : le propriétaire a préféré l'anneau.
- **12.276.0 : ménage (choix du propriétaire).** Plus d'enchantement (`en`) ni d'effet légendaire (`u`) : ni tirés (`rollExtras` → `{gs}`), ni gardés (`oldMigrate` les retire une fois). Les objets de l'ancien raid (`oil`, `breach`, `horn` de `raid-familiars.js`) sont rendus en Or et ne tombent plus. Gardés : Fiole du dormeur (série de semaines) et Parchemin de raid (+2 énergie). Fait en 12.277.0 : arme lourde (poids ≥ 10) ou armure lourde = +1 de puissance (`heavyOf`).
