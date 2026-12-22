# Économie : Or, coffres, marchand

Code : `src/js/economie/`, `src/css/economie/` et les fichiers JS listés dans `src/domaines.json`. Dans ce texte, « `index.html` : … » veut dire « dans `src/` » (`node scripts/build.js --ou nom`). Audit, dépannage : `.claude/audits/economie.md`.

## État : Stable
Les changements récents, du plus neuf au plus vieux (garder 8 lignes au plus, le reste est dans `.claude/journal.md`) :
- 12.137.0 : économie remesurée (≈ 1 200 Or/sem.) ; séance = 2 + séries/5 de bois et d'herbes, Village niv. 4-5 à 290/630 matériaux, éveils 30/60 herbes → Village ≈ 1 an
- 12.134.0 : Barnabé et potions des coffres suivent la place du Coffre, Parchemin de raid réservé aux guildes, Potion de soin pas bue rendue
- 12.128.0 : gains de plus d'un an regroupés par mois (`S.xpbOld`)
- 12.64.0 : les coffres gagnés donnent 1 à 5 de chaque matériau (`CHEST_MATS`), Barnabé redessiné (`shop/barnabe.webp`)
- 12.19.0 : matériaux dans le Sac (`matsRow`), restes de fragments retirés (`CHSET` remplace `FRAG_T`) ; v10.3 : coffres reportables, plafonds de potions

## Points d'entrée (ancien index)
- `index.html` : `goldAdd`, `giveGold`, `chestFill`, `shopWeek`

## 12.128.0 : fin de l'audit du 15 décembre
- `S.xpb` : entrées de plus d'un an regroupées par mois dans `S.xpbOld` (`xpCompact`, `xpHas`, `xpRaw`, `xpOldMerge`) ; `giveGold` et `giveXp` passent par `xpHas`. Test : `tests/xp-history.test.js`.

## Fichiers clés
- `index.html` « L'Or et le marchand ambulant » : `goldAdd()`, `giveGold()`, Barnabé, `shopWeek()`, `shopHtml()`, `IT_LORE`.
- `index.html` « Coffres de fin de séance » : `chestFill()`, `chestRoll()`, dé et « quitte ou double » ; images `chest/`.
- `index.html` « Économie v2 (9.188) » : constantes `GOLD` ; tout sauf la séance paie en Or.
- Potions et objets : `POT_K`, `POT_FUSE` ; images `pot/`, `shop/`.
- `index.html` « Ravitaillement de guilde » : paliers communs payés en coffres.

## Points d'entrée
- État : `S.chests`, solde d'Or, inventaire et potions dans `S`.
- Vues : boutique depuis l'onglet Guilde (`vGuild`), Armurerie (`vGArmory`).

## Dépendances
- Musculation : coffre de séance et butin.
- Donjon roguelite : Or de fin de run (`giveGold('rogue', …)`).
- Raid : butin et boutique de raid.
- Notifications : nouveau stock du marchand le lundi (`push.yml`).

## Tests
- `tests/ux.test.js`, `tests/ux-browser.js`, `tests/data-integrity.js` (soldes fusionnés : `CB_BALANCES`, dont `mats.*`).

## Pièges
- Village (12.20) : grosse dépense d'Or (constructions, Forge, potions, Runes, bénédictions) ; voir `village.md`.
- Une seule monnaie : ne pas réintroduire de fragments ni une seconde devise. Les matériaux (`S.mats` : `ore`, `wood`, `herb`, `raidCore`, `soulStone`) ne s'achètent pas : ils viennent des activités (12.19), et se voient dans le Sac (`matsRow()`).
- Ne jamais écrire « gratuit » comme promesse.
- Phase 3 (12.23.0) : revendre un objet d'équipement rend de l'Or (`sellValue`, `goldAdd(null, n)`) ; le recyclage rend des matériaux, jamais de l'Or. Les matériaux ne s'achètent toujours pas.

## Objets dans les coffres de séance (3.5, 12.30.0)
- `chestRoll` : en mode Aventure, 1 coffre sur 8 reçoit `gi: 1`. À l'ouverture (`chestOpen`, pas pour un coffre vide après un dé raté), un objet est tiré avec `RuneliftV2.CHEST_GEAR[rareté finale]` et donné par `Gear.give` ; gardé dans `c.gear` (affiché dans le contenu).

## Essence de boss (12.56.0)
- `S.mats.bossEss` : +1 quand le Boss d'une run du Donjon tombe (`endRun`) ; 3 forgent un Légendaire garanti.

## 12.64.0
- Matériaux d'une séance de muscu (`actReward`, 12.137.0) : éclats = séries (30 au plus), bois et herbes = 2 + séries / 5 dès 3 séries (5 pour 15 séries ; 1 + séries / 8 avant). Mesure d'un joueur à 4 séances par semaine (modèle : `.claude/audit-economie-2026-12-12.md`, section 12.137.0) : Village complet ≈ 50 semaines d'Or, ≈ 46 de bois, ≈ 55 d'herbes.
- Coffres gagnés (séance, record, donjon de la semaine, fête) : à l'ouverture, `CHEST_MATS` = 1, 2, 3 ou 5 de chaque matériau (éclats, bois, herbes) selon la rareté finale ; marqué `c.mats` sur le coffre. Rien pour un coffre acheté (`c.shop`) ni un coffre vidé par le dé (`c.broke`).
- Barnabé : nouvelle image `shop/barnabe.webp` (portrait, style des héros) ; `shop/marchand.webp` retiré.


## Potions et Coffre (12.134.0)
- Plus de maximum par potion : la place du Coffre décide (piles de 8, `Gear.fits`, voir `heros.md`). Barnabé : achat bloqué si le Coffre est plein (`shopPotionFull` → « Coffre plein »). Parchemin de raid : demande une guilde (achat et utilisation).
- Potion de coffre ou de salle quand le Coffre est plein : elle attend dans la fenêtre « Coffre plein » (`chest.potionWait`), plus d'Or à la place.
- Aide du sac de potions : sources à jour (Alambic, Barnabé, salles du défi, coffres, familier).

## Potions refaites (12.265.0, décision du propriétaire du 20 déc.)
- Six potions du Puits, une par run : Soin (`S.inv.dsoin`), Second souffle (`S.pots.luck`), Main large (`S.pots.garde`), Fureur (`S.pots.big`), Pureté (`S.pots.gardien`), Fortune (`S.inv.fortune`). Les clés de `S.pots` sont celles des anciennes potions de chance et de garde : elles sont devenues les nouvelles, une pour une (au lieu du remboursement en Or annoncé : personne ne perd rien et rien n'est à migrer).
- Sources inchangées : coffres épiques et légendaires (`potFor`), salles du défi de la semaine, familier (`compPot`), Barnabé (`shopWeek`, sans Élixir de force), Alchimiste (`RECIPES`).
- Le dé des coffres ne propose plus de potion (`av = []` dans la fenêtre du coffre) ; le code du bonus au dé reste mais n'est plus atteint.
- `potMigrate()` une seule fois : `gsoin` → 2 `dsoin`, `rincense` → 2 `incense`, `forceN` → 15 Or chacun, `echo` → 25 Or chacun.
- Pas mesuré : l'équilibre des six potions ni leurs prix à l'Alambic.
- **12.275.0 (21 déc.)** : Fureur et Pureté, jugées trop fortes par le propriétaire, ne sont plus dans le Puits. Leurs clés `big` et `gardien` redeviennent le Grand élixir de chance (+3 au dé) et l'Élixir du gardien (+2, rien de perdu) du dé des coffres. Le Puits garde Soin, Second souffle, Main large, Fortune.
