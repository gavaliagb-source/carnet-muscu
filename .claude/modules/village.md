# Village (Runelift 2.0, phase 2)

Onglet « Village » (mode Aventure seulement) : carte verticale où l'on construit 7 bâtiments, niveaux 0 à 5, et leurs intérieurs.

## Fichiers clés
- `runelift-v2.js` : règles pures. `VB` (noms, répartition des matériaux), `TIERS`/`buildCost`/`buildCheck`/`build`, `fx(s)` (effets des niveaux), `BEN` (textes des bénéfices), `GEAR` (armures, anneaux), `upCost`, `recycleValue`, `forgeShop`, `RUNES`/`RUNE_FX`/`runeCost`, `BLESS`/`blessOn`, `actBoost`, `gearFx`, `RECIPES`/`recipeCost`.
- `village.js` : écran et actions (`Village.view`, `Village.act` pour tous les `data-act="vl-…"`, `Village.open`), positions `POS` (en % de la carte), animation de chantier, CSS injecté (`#vlcss`).
- `assets/village/` : 11 cartes 1080×1920 (`village-terrain.webp` crépuscule, `-day`, `-night`, `-<spring|summer|autumn|winter>-<day|night>`), choisies par `ambiance()` (saison par mois, nuit de 20 h à 6 h, repli `onerror`) et `<id>_niv1..5.webp` (480 px, 2,2 Mo en tout ; l'archive d'origine en PNG faisait 43 Mo).
- `index.html` : onglet du bas (`renderChrome`), `ROOT_TABS`, `VIEWS.village`, aiguillage `vl-` dans `onClickAct0`, icônes Lucide (`castle`, `home`, `flask`, `paw`, `pickaxe`, `trees`, `diamond`, `upc`, `ring`…).

## Points d'entrée
- `setRoot('village')` ; un bâtiment : `Village.open(id)` (niveau 0 = fenêtre de construction).

## Dépendances
- Économie : construire coûte de l'Or (`S.gold`) et `S.mats` ; niveaux 4 et 5 : Cœurs de raid et niveau de héros 30 / 45.
- Raid : `raLoot` donne 1 Cœur de raid par raid vaincu, + `fx.coreBonus` (Monument 3 et 5).
- Héros (Forge) : `fgCap()` = plafond d'amélioration des armes (`FORGE_CAP`), coût en éclats ET en Or (`fgUp`) ; migration : la Forge n'est jamais sous le niveau qu'exige l'arme la plus forgée.
- Donjon : `sheet()` passe `gear` (`gearFx` : armure → PV max avec `scaleHp`, anneau → critique ou Or de fin de run `payMul`, Runes de l'arme → critique, Saignement d'ouverture, dégâts, soin après victoire, bénédiction) ; potion `S.inv.dsoin` rangée au départ de la run.
- Activités : `actGrant` passe `actBoost(S)` (Refuge +10 % d'XP de familier par niveau, bénédictions Forge / Sève / Lien).
- Compagnon : le Refuge change `compSt().act` ; la Maison enregistre des builds (`S.inv.presets`).

## Tests
- `tests/village.test.js` (coûts, prérequis, effets, migration de la Forge, équipement et moteur du Donjon, boutique, recyclage, bonus d'activité, images), `tests/village-browser.js` (carte 9:16, niveaux 0 à 5, construction animée, 7 intérieurs et leurs actions, anglais).

## Carte plate en essai (12.20.3)
- `FLAT_TEST = true` (`village.js`) : seule `village-terrain.webp` est affichée, rangée des saisons masquée, la nuit ne vient que du mode test. Les 10 cartes de saison (12.20.2) ont un autre tracé : ne pas les réactiver telles quelles.
- Étiquettes : calque `.vltags` (z-index 100, au-dessus des bâtiments, sous le bandeau `.vltop`).

## Mode test
- Avec `S.settings.lab` (7 touches sur la version) : barre au-dessus de la carte : `Réel | Niv. 0…5` + chantier, `Auto | Jour | Nuit`, `Auto | Printemps | Été | Automne | Hiver`. `preview` (`lv`, `amb`, `season`) (dans `village.js`) ne change que l'affichage, jamais `S.village` ni la sauvegarde ; l'animation de démonstration ne paie rien et n'envoie pas de notification.

## Pièges
- Chaque texte de bénéfice (`BEN`) doit correspondre à un effet réellement appliqué.
- Nouveaux champs : `S.bless` ; `S.inv.rune_<id>`, `S.inv.dsoin` (soldes fusionnés par `CB_BALANCES`), `S.inv.armors|rings` (objets par identifiant), `S.inv.weapons[nom].runes`.
- Les images sont mises en cache à l'usage par `sw.js` (pas dans `FILES`).
