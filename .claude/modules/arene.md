# Arène (mode test) : le nouveau combat du Donjon

## Pourquoi
Le 2026-12-13, le propriétaire a dit ne plus comprendre le combat du Donjon (« trop de choses et pas assez en même temps »), a montré Slice & Dice comme modèle, puis a donné page blanche : « sors-moi le meilleur jeu possible, même si ça contredit des choses que j'ai, dans un mode test ». Ses réponses aux questions posées avant de coder :
- un dé joué à la fois sur une cible (plus de combinaisons de poker) ; 3 Relances ; des faces vides ; dés fixes (plus de sac) ;
- plusieurs ennemis par combat, qui annoncent qui ils visent ; le familier devient un vrai 2e combattant ;
- retirer l'Or des dés, l'attaque d'arme, la Compétence ; toutes les Runes seront refaites pour ces règles ;
- tout autre retrait : le lui dire avant.
Le Donjon actuel reste en place et jouable tant que l'Arène n'est pas validée par lui.

## Fichiers
- `arena-engine.js` : règles pures (`ArenaEngine`, aussi `require` en Node). Rien ne lit `S`.
- `arena-ui.js` : écran (`ArenaUI.open()`, `close()`, `_state()` pour les tests). État en mémoire seulement : rien n'est sauvegardé, aucune récompense.
- Entrée : bouton `data-rg="arena"` du hall du Donjon (`rogue-ui.js`, `lobby()`), visible si `S.settings.lab`.
- Tests : `tests/arena.test.js` (20 tests), bloc « Arène » à la fin de `tests/rogue-browser.js`.

## Règles (12.91.0)
- Combattants : le héros (PV de la fiche) et, s'il en a un, le familier (40 % des PV du héros × `famPow`).
- 5 dés fixes, chacun à un combattant : `lame, lame, garde`, le dé de classe `cls_<g|r|m|s>` (première lettre de `classKey`), puis `fam_<sorte>` ou, sans familier, `solo`. Chaque dé a des faces vides. Un combattant K.-O. ne lance plus son dé.
- Faces (`KINDS`) : `atk` Épée (un ennemi), `all` Fauchage (tous), `psn` Poison (dégâts à chaque fin de tour, jusqu'à la fin du combat), `def` Bouclier (un allié, jusqu'à la fin du tour ennemi), `heal` Soin (un allié), `blank` Vide. Valeur = points × unité (`run.unit` : Épée = dégâts de base / 2, Bouclier = Parade / 2, Soin = 5 % des PV max) ; `points(c, f, d)` ajoute les bonus des Runes, `amount` rend la valeur.
- Tour : phase `roll` (`lock`, `roll` jusqu'à `c.rollsMax`, `done`) puis phase `use` (`use {k, to}` ; `targets(c, k)` dit ce qui est permis), puis `end` : Poison des ennemis, poison des alliés, puis chaque ennemi agit sur sa cible annoncée.
- Ennemis (`FOES`, 27 depuis 12.98.0) : PV en « Épées 1 » du héros, dégâts en part de ses PV max, motif `pat` (`d`, `h` coups, `g` Garde, `both`, `wait`) et pouvoirs : `psn` (poison sur sa cible, 3 tours, passe le Bouclier), `steal` (se soigne de ce qu'il inflige), `heal` (soigne le plus blessé), `buff` (frappe plus fort jusqu'à la fin), `stone` (pétrifie n dés au tour suivant : ni relancés ni joués), `chill` (−n Relance au tour suivant). `incoming(c)` : ce que chaque allié va perdre.
- Run : `STAGES` = 10 combats (`PLAN`) : 3 normaux, 3 normaux, Élite + 1, meute de 4, **Boss** + 2, 3 normaux, Élite + 2, 2 Élites, meute de 4, **Boss final** + Élite + 1. Ennemis tirés dans `POOL` avec la graine de la run. Montée par combat : `scaleAt` (`TUNE.upHp`, `TUNE.upDmg`).
- Après une victoire (`finish`) : +25 % de vie (toute la vie après un Boss), familier relevé ; combats 1, 3, 5, 7, 9 : une Rune parmi 3 (`takeRune`) ; combats 2, 4, 6, 8 : une face parmi 3 à poser sur un dé (`forge` ; `FORGE_LATE` s'ajoute à partir du 6e).
- Runes (`RUNES`, 22, sans limite de nombre) : bonus de points (Tranchant, Rempart, Herboriste, Grande faux, Fiole noire, Meute, Colère), Relances (Sablier, Élan), Bouclier (Garde haute, Muraille, Vide fertile, Médecin de guerre), dégâts (Premier sang, Bourreau, Toxine, Tueur de géants, Perce-garde, Écho, Épines), survie (Vampire, Cendre du phénix).
- Réglage : `TUNE = {hp: .55, dmg: 2.4, small: .75, famAim: .35, psnTurns: 3, upHp: .09, upDmg: .025}`. Joueur simulé (`botRun`, 250 runs, Runes prises au hasard) : 22 à 32 % de runs gagnées ; il ne meurt presque jamais avant le 4e combat, 8 à 20 % tombent au premier Boss, 40 à 55 % au Boss final ; combats de 2 à 6 tours.

## Mode infini (12.94.0)
- Demande du propriétaire : pas de carte, de boutique ni d'événements (« c'est mieux sans »), mais le jeu ne doit pas s'arrêter une fois tout battu.
- Le 10e combat gagné, `finish` rend `over: 'win'` ; l'écran de fin propose « Mode infini » : `goEndless(run)` remet `over` à `null`, pose `run.endless`, rend toute la vie et donne la récompense du Boss final.
- Ensuite le plan des 10 combats recommence en boucle (`PLAN[stage % 10]`), sans fin : `scaleAt` multiplie les PV par `1 + TUNE.loopHp` (0,3) et les dégâts par `1 + TUNE.loopDmg` (0,15) à chaque boucle (`loopOf(stage)`), en plus de la montée par combat. Récompenses : pareil ; quand toutes les Runes sont prises, des faces ; à partir du 11e combat seulement les grosses faces (`FORGE_LATE`).
- Le record (`runelift-arena-best`) est le numéro du dernier combat atteint, sans plafond. Une run gagnée reste gardée (`keepable`) tant que le joueur n'a pas choisi.
- Joueur simulé lancé directement en infini (60 runs) : médiane combat 9, maximum combat 28.

## Rejouabilité (12.96.0)
Mandat du propriétaire (2026-12-14) : « le jeu parfait, rejouabilité infinie, comme un jeu du Play Store ou de Steam, sans restriction ; les images dont tu as besoin, note-les et on les fera à la fin ».
- **Paliers** (`TIERS`, 0 à 10, `tierMods(tier)` cumule les règles ; depuis 12.137.0 chaque Palier ajoute aussi +4 % de vie aux ennemis, `TUNE.tierHp`, montré dans le hall avec l'Or en plus) : +12 % PV ; +10 % dégâts ; repos 15 % ; Boss +30 % PV ; familier visé 1 fois sur 2 ; 2 Relances au 1er tour ; 2 choix de récompense ; +15 % PV et +10 % dégâts ; Élites et Boss +15 % de force par tour ; Boss final avec deux Élites. Gagner une run à un Palier ouvre le suivant (`meta.tier`). Joueur simulé, toutes Runes : 27 % de victoires au Palier 0, 12 % au 1, 7 % au 2, 5 % au 3, puis 0 à 3 %.
- **Styles** (`STYLES`) : les 3 premiers dés du héros. Équilibré (lame, lame, garde), Gardien (lame, garde, pavois), Berserker (lame, lame, hache), Empoisonneur (lame, venin, garde), Parieur (pari, pari, garde). Joueur simulé au Palier 0 : 23 à 36 % selon le Style.
- **30 Runes** : 12 de base (`BASE_RUNES`) ; les 18 autres se débloquent par les Exploits. 8 nouvelles : Jumeaux, Dé de secours, Berserk, Ange gardien, Maître d'armes, Contre, Usure, Festin. Une run ne propose que `run.unlocked`.
- **21 Exploits** (`EXPLOITS` : `test(meta, run, combat)`) : chacun donne une Rune ou un Style. Le combat compte ce qu'il faut dans `c.st` (vie perdue, Soins, tués au Poison, coups bloqués, plus gros coup, tués dans le même tour, 5 dés joués, Élites) ; `finish` les additionne dans `run.stats`.
- **Progression** (`metaAfter(meta, run, combat)` après chaque combat fini) : compteurs cumulés (`tot`), Exploits gagnés, Palier ouvert, record, runs et victoires. L'écran la garde dans `localStorage` (`runelift-arena-meta`), hors de `S`.
- **Défi du jour** : `dailySeed(date)` donne la même run à tout le monde ce jour-là (Style Équilibré, Palier 0, toutes les Runes) ; il ne compte ni pour le Palier ni pour le record, son meilleur combat du jour est gardé dans `meta.daily`.
- **Mode infini** : les faces proposées gagnent 1 point par boucle (`FORGE_LATE` + `loopOf`), pour que les dés suivent les ennemis.
- Hall : record, runs gagnées, Exploits ; choix du Palier et du Style ; Défi du jour ; liste des Exploits. Les règles s'ouvrent toutes seules à la première visite.

## Classes et équipement (12.97.0)
Décidé avec le propriétaire le 2026-12-14 : « la Gemme devrait être juste une Rune, l'armure de l'armure » ; les 10 classes sont des classes à part entière (plus de classes doubles : Templier, Paladin, Lame du Col, Ombre, Druide et Sage ont chacune leur identité) ; puis carte blanche.
- **10 classes** (`TRAITS`, `run.cls`, dé `cls_<clé>`) : chacune a son dé (4e dé du héros) et un trait toujours actif. Guerrier : 1re Épée du tour +1 point. Rôdeur : la moitié du Bouclier restant est gardée. Moine : +1 Relance. Soigneur : dé du familier +1 point (sans familier : Soins +1). Templier : un coup bloqué en entier renvoie une Épée de 2 points. Paladin : un Bouclier posé protège aussi l'autre allié à moitié (sans familier : Bouclier de 1 point à chaque tour). Lame du Col : une face de 1 point vaut 2. Ombre : le Poison posé agit une fois tout de suite. Druide : le familier se relève une fois par combat (sans familier : Soins +1). Sage : une fois par tour il choisit la face d'un dé (action `set`, bouton `.ar-sage`).
- Trois Runes dont l'effet est devenu un trait ont été remplacées : Muraille, Meute, Contre → **Sang-froid**, **Duel**, **Moisson** (toujours 30 Runes ; une run gardée d'avant perd ses Runes disparues à la reprise).
- **2 nouvelles faces** : `prc` Estoc (ignore la Garde), `dbl` Double frappe (deux coups). Avec `atk`, ce sont les « Épées » (`KINDS[k].sword`) pour toutes les Runes d'Épée.
- **Équipement** (`gearFx(gear, maîtrise)`, lu par `gearOf()` et `mastOf()` de `arena-ui.js` dans `S.inv` et `pclMast`, jamais écrit) :
  - Arme : une face (`WFACE` : lourde Fauchage 1, dagues Double frappe 1, lance Estoc 2, arc Épée 2, bâton Poison 2, épée et bouclier Bouclier 2 ; +1 point si Légendaire) à la place d'une face vide du 1er dé.
  - Gemmes serties (dans la limite des emplacements, donc de l'Atelier) : chacune est une Rune de départ (`GEM_RUNE` : critique → Premier sang, saignement → Fiole noire, brûlure → Tranchant, vampirisme → Vampire). Elle prend la place d'une Rune à gagner : les premières récompenses de Rune deviennent des faces.
  - Armure : moyenne Bouclier de 1 point, lourde 2 points, au premier tour de chaque combat ; légère +1 Relance au premier tour ; +1 si Légendaire.
  - Anneau : +1 à +5 % de vie max selon la rareté (les ennemis restent réglés sur la vie de base, `run.baseHp`).
  - Maîtrise de la classe : rangs Aguerri (2) et Maître (4) = +1 point chacun à la face la plus faible du dé de classe.
  - Le Défi du jour se joue sans équipement ni maîtrise.
- Équilibrage (joueur simulé, Palier 0, héros nu) : 21 à 35 % de runs gagnées selon la classe (`TUNE.dmg` 2,6). Équipement : arme ±2 points, anneau +1 à 3, armure +5 à 14, maîtrise +8 à 11, une Gemme Tranchant ou Premier sang +15 à 20 ; équipement moyen 48 à 67 %, équipement maximal 83 à 93 % au Palier 0, 52 % au Palier 5, 17 % au Palier 8, 1 % au Palier 10. Un héros bien équipé est donc fait pour les Paliers hauts ; c'est voulu, mais à surveiller avec les retours du propriétaire.
- À la bascule : faire des Gemmes de vraies Runes (une Gemme par Rune, fabriquée à l'Atelier), ce qui touche `runelift-v2.js` (`RUNES`, `RUNE_FX`) et l'économie ; pas fait en mode test.

## Biomes et musique (12.98.0)
- Les combats vont par actes de 5 (`ACT`). Acte 1 : les Catacombes. Chaque acte suivant change de biome (`run.biomes` = Givre, Forge, Néant dans un ordre tiré avec la graine ; `biomeAt(run, stage)` ; en Mode infini la suite continue : Catacombes, b1, b2, b3, Catacombes…).
- `BIOMES[b] = {mob, elite, boss}` : 27 ennemis en tout (`FOES`), dont 10 Boss (4 aux Catacombes, 2 par autre biome) et 6 Élites. Hors des Catacombes, 2 ennemis normaux sur 3 sont du biome et l'Élite du biome vient d'abord ; le Boss d'un acte est toujours celui de son biome.
- Écran : le décor suit le biome (`arena_dungeon_bg2`, `biome_<b>_arena2`), son nom est affiché sous le titre ; la musique du Donjon joue selon l'écran (`RogueMusic.play` : fight, elite, boss, camp aux récompenses, victory, calm).
- Joueur simulé, Palier 0, héros nu : 27 à 39 % de runs gagnées selon la classe.

## Images (12.100.0, faites par le propriétaire avec Gemini)
- Dossier `assets/arena/` : `rune_<id>.webp` (30, 192 px), `face_soin|fauchage|estoc|double.webp` (centre de l'image posé dans le cadre de `face_epee`), `die_<id>.webp` (18, détourés : 7 dés de base, 10 `cls_<classe>`, `fam`), `style_<k>.webp` (5), `tier_<0..10>.webp`, `feat.webp`, `bg_title.webp`, `bg_win.webp`.
- Branchées par `pic(f, cls)` et `dieArt(d)` dans `arena-ui.js` ; les faces passent par `KI` (chemin `../arena/…` depuis `DIR`). Une image remplacée doit changer de nom (cache du service worker).
- Restent en code, sans image : les effets de coup (chiffres qui s'envolent, secousse). Pas encore faits : dés en 3D, un décor par boucle du Mode infini.

## Écran
- En haut : échelle des 10 combats (losanges = Boss) et les Runes de la run (toucher = détail). Ennemis en rangée : annonce au-dessus (dégâts × coups → cible, Garde, pouvoirs ; la toucher ouvre le détail en phrases), image détourée, vie, Poison. Alliés en cartes (vie, Bouclier, poison, prévision « −34 », « Protégé », « Tu meurs »), 5 dés, 2 boutons.
- Phase `roll` : toucher un dé le garde. Phase `use` : toucher un dé le choisit, les cibles permises sont encadrées ; une seule cible possible = joué tout de suite. « Annuler » revient d'un dé en arrière. « Fin du tour » demande confirmation s'il reste des dés jouables.
- La run en cours est gardée dans `localStorage` (clé `runelift-arena`, record dans `runelift-arena-best`), hors de `S` : pas de synchro, pas de récompense. Le hall propose « Reprendre ».
- Tests : `ArenaUI._set(run, c)` pose un état ; `_state()` le lit.

## Suite prévue
1. Retours du propriétaire sur les Paliers, les Styles et les Exploits.
2. Les images de la liste ci-dessus, les dés en 3D et les coups animés.
3. Plus d'ennemis et de Boss, équipement du héros dans la run, Défi du jour partagé avec la guilde ; puis bascule : l'Arène remplace le combat du Donjon (Clés, Or, matériaux, progression rangée dans `S` pour la synchro), et le raid suit.

## Guide et journal (12.99.0)
- Guide du premier combat : tant que `meta.runs === 0`, au combat 1 et aux tours 1 et 2 (hors Défi du jour), `combatHtml` remplace l'indication par une bulle (`.ar-hint.coach`) et fait briller les dés (`.ar-dice.pz`) ou le bon bouton (`.ar-btns.pz-roll|done|end`).
- Journal : `meta.log` garde les 10 dernières runs finies (`s` = `run.rid`, `c` classe, `t` Palier, `y` Style, `n` combat atteint, `w` gagnée, `e` Mode infini, `d` Défi du jour) ; une run qui continue en Mode infini met à jour sa ligne. Ouvert en touchant les records du hall (action `log`).

## L'Arène est le Donjon (12.102.0)
- Entrée : `RogueUI.open()` (bouton du Village, carte Donjon d'Aventure) → `ArenaUI.open()`. La fenêtre est dans la pile `modals` (bouton Retour) et pose `html.dnj-on` (musique du Village en pause).
- Clés : `S.rogue.keys` (5 au plus, 1 par séance de 3 séries, 1 par activité récompensée). `begin()` en prend 1, sauf Défi du jour et run d'essai (`S.settings.lab`, `run.free`).
- Récompenses : `payRun()` quand `run.over` est posé, une seule fois (`run.paid`), puis la part du Mode infini à la chute (`run.paid.inf`). Barème `PAY` repris de l'ancien Donjon : 5 Or par combat gagné (30 au plus), +50 si la run est gagnée, +10 par combat du Mode infini, 150 au plus, +10 % par Palier (`PAY.tier`, 12.137.0), × `1 + gx.pay`. Matériaux 1 à 5, Essence de boss si gagnée, `Gear.dungeon`, `gqTick`, `pclWin`.
- Progression dans `S.arena` (reprise une fois de `localStorage` `runelift-arena-meta`). Run en cours : `localStorage` `runelift-arena` (pas synchronisée : une run commencée sur un appareil ne se reprend pas sur un autre).
- Bonus chiffrés : `gearOf().fx` (équipement, talents de combat, titre, passif du familier, et depuis 12.131.0 `heroFx()` : attributs, Charge, talents de classe) → `gearFx` → `run.gx.mul` (`atk`, `def`, `heal`, `psn`, `fam` pour les dés du familier), `gx.hp`, `gx.rolls1`, `gx.pay`, `gx.dr` (Esquive : `hitOn` réduit les coups ennemis sur le héros, 15 % au plus, dans l'intention, la prévision `incoming` et `enemyTurn`), `cdm` → face d'arme +1 ; appliqués dans `amount()`. PV du familier × `mul.fam`. Les ennemis ne les suivent pas. Joueur simulé (niveau 20, 200 runs) : sans bonus 44 %, Esquive 8 % 58 %, familier +25 % 56 %, les deux + talents 73 %.
- Noms et images des ennemis : `FOE_INFO`, noms des biomes : `BIOME_NAMES` ; fiche : `playerStats`.

## Expédition de raid (12.102.0)
- `newRun({raid: {boss, relays, broken, weak}, deck})` : `run.raid`, Palier 0, 5 combats (`RAID.stages`). Combats 1 à 4 = les 4 premiers du plan, avec récompense. Combat 5 : le boss de raid seul (`f.raid`, 1e7 PV), `c.raid = {turns, hit, psn, …}` ; `hurtFoe` compte coups et Poison à part ; fin au bout de `RAID.turns` tours (`c.over = 'time'`) ou à la chute du héros.
- `finish` : `run.over = 'raid'` + `run.raidOut = {hit, psn, weak, broken, left}` ; chute avant le boss : `over = 'lose'`, `raidOut` à zéro.
- Écran : `ArenaUI.raidOpen(o)`, `raidOn`, `raidKept`, `raidDrop` ; le boss affiche « Dégâts : N » au lieu de sa vie ; fin = `raidDone()` appelle `o.onDone(out, reached)` (guild.js `r11After`) une seule fois (`run.raidSent`). Ni Exploits, ni journal, ni récompense de run.
- Mesure (bot, 400 expéditions) : niveau 1 sans deck ≈ 340 dégâts, niveau 20 avec deck ≈ 1 060, niveau 50 avec relais ≈ 1 950 (plafond 4 000).

## À surveiller
- Équilibrage avec l'équipement (12.137.0, bot, 200 runs, % de runs gagnées par Palier 0/2/4/6/8) : niveau 20 sans rien 31/3/0/1/0 ; moyen (arme peu commune + 1 Gemme, armure, petits bonus) 78/41/18/4/0 ; bien équipé (arme rare + 2 Gemmes, armure et anneau rares, Esquive 8 %, familier +25 %, talents) 98/80/53/42/8. Choix du propriétaire : le Palier 0 reste accessible, l'équipé trouve ~55 % vers le Palier 4. Les Gemmes (Rune dès le 1er combat) pèsent le plus : +25 points chacune. Scripts : `/tmp/bal/dj*.js` (non gardés), refaire avec `A.botRun(A.playerStats(...), seed, {gear, mastery, tier})`.
- Tests : `tests/arena.test.js`, `tests/donjon-browser.js`, `tests/raid-dice.test.js`, `tests/raid-dice-browser.js`.

## 12.108.0 : 43 ennemis
- 16 ennemis ajoutés à la demande du propriétaire (images faites par lui) : Catacombes `rat`, `garde_os`, `nuee`, Élite `fossoyeur` (Poison, vol de vie) ; Givre `harpie`, `esprit_glace`, `yeti`, Élite `sorciere` (glace, dés pétrifiés) ; Forge `diablotin`, `molosse`, `automate`, Élite `chaines` (gros coups préparés, Garde) ; Néant `oeil`, `ombre`, `creux`, Élite `oracle` (frappe les deux alliés, se soigne). Même vie et mêmes dégâts que les ennemis de leur rang. Un nouvel ennemi = une entrée dans `FOES`, `FOE_INFO` (nom, image `<art>.webp` détourée, 512 px, dans `assets/dungeon/`) et `BIOMES`.

## Potion de soin rendue (12.134.0)
- `payRun` : une Potion de soin (`run.potion` 1 ou 2) prise au départ et jamais bue revient dans le Coffre (`Gear.take`, `run.paid.back`, ligne dans les récompenses). Le hall dit « rendue si elle ne sert pas » et compte les Clés de toutes les activités.

## 12.157.0 : vérification du jeu
- Défi du jour : place à part (`DKEY`), reprise le jour même, `dailyStats(jour)` (niveau 20, classe et familier tirés avec la date ; images `DAYF`), `dailyDone` garde le meilleur essai. Avant, il effaçait la run payée.
- « Nouvelle run » avec une run gardée : fenêtre `newrun`, puis `cashKept()` (la run s'arrête et paie ses combats gagnés).
- Les ennemis suivent `maxHp` et `baseDmg` de la fiche : l'Endurance et l'attribut de l'arme n'y changeaient rien. `attrB.hp` et `weaponMul` donnent un vrai bonus borné à 10 % chacun. Joueur simulé, Palier 0 (400 runs) : sans rien 32 %, les deux au maximum 51 % ; équipement moyen 65 % → 72 % ; Palier 4 inchangé (4 %).
- **12.191.0 : écran de fin** : `.ar-end` ne doit jamais être centré avec `justify-content: center` (le haut devient inaccessible) ; marges automatiques sur le premier et le dernier enfant. `lootLine` = rareté et effets (`Gear.fxLines`).

## 12.194.0 : runs moins plates (retours de Jo, choix du propriétaire)
Plainte d'un testeur : plus de choix de route, plus de pouvoirs uniques ni de gros combos, « juste +1 point et une face ». Décisions du propriétaire :
- **Gemmes** : elles s'ajoutent (plus de `owed` dans `reward`) ; toutes les récompenses de Rune restent.
- **Rareté des Runes** (`RUNES[id].t`) : `c` commune, `k` combo, `l` légendaire. `BASE_RUNES` ouvre aussi Écho, Jumeaux, Berserk, Toxine, Bourreau, Maître d'armes et 5 légendaires ; les 6 Exploits qui les donnaient ouvrent les 6 autres légendaires (Pacte, Forge vivante, Contagion, Vide hurlant, Lien d'âme, Sablier éternel ; rétroactif par `unlockedRunes`).
- **11 légendaires** : Tempête (Fauchages +1, deux coups), Hydre (Épée qui tue : dé rendu, 1 fois par tour, `c.first.hydre`), Égide tranchante (fin du tour : moitié du Bouclier sur le plus faible), Contagion (Poisons +1, Poison d'un mort passé à tous), Vide hurlant (`toUse` : chaque Vide = Épée 2 sur tous), Pacte de sang (Soin = Fauchage), Lien d'âme (dé du familier joué deux fois), Forge vivante (`finish` : +1 à la plus faible face de chaque dé), Sablier éternel (+1 Relance, gardées : `c.saved`), Frénésie (×1,5 par Épée du tour, `TUNE.frenzy` = ×3 au plus, `c.first.fz`), Soif de sang (25 % des dégâts des Épées).
- **Offres** (`runeOffer(s, pool, n, rare)`) : toujours une combo ; `rare` 2 = Boss (une légendaire sûre), 1 = Élite d'une porte (légendaire `TUNE.legElite` = 1 fois sur 3) ; jamais de légendaire ailleurs. Rune aussi après un Boss ou une Élite, même aux combats pairs. Le deck du raid exclut les légendaires (`r11Pool` de `guild.js`).
- **Combo avec** : `LIKES` + `combosOf(run, id)` (sortes de faces, Vides, dés en double, familier, Runes, classe) → ligne sous la carte.
- **Portes** (`DOORS` = combats 2, 4, 7, 9 de chaque boucle, jamais au raid) : `doorCheck` après `takeRune`/`forge` → `pending {type: 'door'}` → `door(run, k)` : Combat ; Élite (`run.route`, un `m` devient `e`, `TUNE.eliteHp` 1,2 et `eliteDmg` 1,1, Rune rare) ; Feu de camp (`pending camp` → `camp(run, 'rest' | 'sharpen', dé, face)` : +40 % de vie ou +1 point, le combat est sauté). `run.path` marque l'échelle (rouge Élite, or Feu de camp).
- **Faces spéciales** (`KINDS` avec `base` et `sp`, `B(k)` = sorte de base pour les Runes et bonus) : Lame venimeuse `vpn`, Lame vampire `vmp`, Soin-bouclier `hsh`, Fauchage toxique `fpn` ; une sur trois dans chaque choix de face (`FORGE_SP`).
- **Calcul des gros coups** : événement `calc` (`base`, `calc` = [signe, valeur, Rune ou classe], `total`) dès qu'un multiplicateur joue → texte doré au-dessus des ennemis.
- Écran : `doorHtml`, `campHtml` (`campSharp`), `pendScreen`, `runePic` (icône tant que l'image manque), pastille `.ar-fbadge`, cartes `.ar-rcard.leg`, `.ar-rtag`, `.ar-cb`.
- Réglage (`TUNE.hp` 0,62, `dmg` 2,8, `tierHp` 0,12), joueur simulé, 200 runs, % de runs gagnées aux Paliers 0/2/4/6. Nouveau joueur (Runes de base), avant → après : sans rien 29/3/0/0 → 31/1/0/0 ; moyen 76/24/5/2 → 92/47/5/3 ; bien équipé 99/93/67/49 → 100/96/72/43. Toutes les Runes, bien équipé : 99/92/53/30/1 (P8). Le robot prend toujours une légendaire offerte, l'Élite au-dessus de 75 % de vie, le Feu de camp sous 45 %. Expédition de raid inchangée (≈ 630 dégâts au niveau 20 avec deck). Scripts : `/tmp/bal/` (non gardés), `bal.js`, `tune.js`, `leg.js`.
- Tests : `tests/arena.test.js` (4 tests 12.194.0), `tests/donjon-routes-browser.js`.
- 12.195.0 : image des trois portes (`assets/arena/doors.webp`, faite par le propriétaire avec Gemini) en haut de `doorHtml` ; chaque tiers est un bouton `.ar-dz` (gauche Combat, milieu Élite, droite Feu de camp), les cartes restent dessous.
- 12.196.0 : images du propriétaire : 11 Runes légendaires (`runePic` = toujours l'image), Autel des Runes `altar.webp` en haut de `runeHtml` (une Rune par socle, `.ar-arune` ; 2 choix = socles de gauche et de droite), Feu de camp `camp.webp` en haut de `campHtml` (moitiés `.ar-dz.half`), fond de défaite `bg_lose.webp` (`draw`, pas au raid). Classe commune des scènes : `.ar-scene`. `ArenaUI._set` ouvre l'écran de fin si `run.over`.
- 12.197.0 : écrans de choix « toucher puis confirmer » : portes (`doorHtml`), Autel (`runeHtml`) et Feu de camp (`campHtml`) n'ont plus de cartes sous l'image. Toucher une zone (`zone()`, action `see`) change `choice` (remis à 0 à chaque écran par `chosen(n)`) ; le détail `.ar-det` (`detail()`) montre l'effet ; le bouton du bas confirme (`rune`, `door`, `rest`/`sharpen`). Runes posées au centre des socles (`AX`, `--ax`), zone choisie éclairée (`--gx`, `--gy`), les autres assombries. Forge : 1re face choisie d'office (`put` sans `pick` prend la face 0), effet de la face dans `.ar-fdet`, cases de dés plafonnées à 52 px. `.ar-scene` et les blocs du corps en `flex:none` (l'image était écrasée quand l'écran débordait). Les nouvelles (`newsHtml`) restent jusqu'au changement d'écran. Porte Élite : multiplicateur à part `f.ed` dans `intentFor` (`pow` reste à 1 : plus de badge « ↑10 % »), chip « Route Élite » (`.ar-loop.elite`). Ennemis : nom sur 2 lignes, Poison et force en haut de l'image, colonnes limitées selon la largeur à 3 et 4 ennemis (`container-type:size`, `cqw`).


## Puits des Runes (12.212.0, mode test, jeu de cartes ; 12.217.0 : un duel, voir la fin de la section)
Demandé par le propriétaire : « un vrai jeu digne de Balatro », puis « on doit oublier les dés ». À part de l'Arène tant qu'il n'est pas validé.
- **Règles** `rf-engine.js` (`RF`, pur, testé en Node, run `v: 2`) : paquet de 52 cartes `{id, r: 2-14, s: f|g|e|o, en?, ed?, sc?}` (Feu, Givre, Foudre, Ombre). Combat : 8 cartes en main (`size`), 4 Frappes (`hands`), 3 Défausses ; `toggle`, `play`, `discard`, `canPlay` (règles de Boss). `evalHand` trouve la main (10 sortes `HANDS`, cartes qui comptent `scoring`, `has` pour « contient une Paire »), `score(run, f, ids, commit)` rend les étapes `ev` (`hand`, `card`, `held`, `rune`, `dead`) puis dégâts = points × multi.
- **Progression** : niveaux de main `run.hl` (Grimoires `GRIM`), cartes changées par les Parchemins `PARCH` (améliorations `ENH`, éditions `EDI`, sceaux `SEAL`), Runes `RUNES` (40, 5 places `slots`, crochets `card/held/end/re/play/disc/win/boss`, compteurs `run.rv`, `flag` four/gap/smear ; le Miroir copie sa voisine), Paquets `PACKS` (`openPack`, `packPick` ; Parchemins sur 8 cartes du paquet).
- **Run** : 8 Profondeurs × 3 combats (petit, gros, Boss), vie des ennemis `TUNE.hp` (mises de Balatro) × `kindMul`, Boss tiré d'avance (`rollBoss`, `run.boss`) avec une règle `MODS` (13) ; ennemi qui survit = −1 Vie (`fail`, 3 Vies), Or `win` (base + Frappes restantes + intérêts), `next`, `newShop` (2 offres + 2 Paquets), `goEndless`. Classe `CLASSES` = classe du héros.
- **Équilibrage** : `botRun(seed)` ; `tests/rf.test.js` vérifie qu'un bot simple passe la Profondeur 3 sans gagner souvent.
- **Écran** `rf-ui.js` (`RFUI`) : main en éventail (`handHtml`), aperçu de la main choisie, calcul animé (`turn`, toucher = ×3), boutique, paquets, fenêtres (Rune, consommable, mains, paquet), fin. Classes d'état toutes en `rf-…`, sans doublon entre elles (12.211.0 : `flash` de l'appli ; 12.212.0 : `rf-pop` = fenêtre, rebond = `rf-boing`). Test `tests/rf-browser.js`.
- **Images** : Runes reprises d'`assets/arena/rune_*` (`RPIC`), les autres dessinées en code (`RICO`) en attendant les images du propriétaire.

### 12.213.0 : look, toucher, envie de rejouer
- **Déroulé** : `run.phase` = `select` (choix du combat : `blinds`, `skip` → Tag) → `fight` → `win`/`fail` → `shop` (`next`) → `select` (`leaveShop`). Paquets offerts par un Tag : `run.packQ`, ouverts par `nextFreePack`. Dernier Boss raté : `run.retry`, il se recommence.
- **Tags** `TAGS` (16, `applyTag`, `run.qt` pour la prochaine boutique, `run.dbl` Tag double), **Bons** `VOUCH` (21, un par Profondeur `run.vOffer`, `buyVouch`, effets lus par `stats()` et `price()`), **paquets de départ** `DECKS` (11, `unlocked(k, meta)`), **mises** `STAKES` (6, `hpOf(ante, kind, stake)`).
- **Runes** : 97 ; crochets en plus `fstart(run, f)`, `size`/`disc`/`hand` (nombres lus par `stats`), `grim`, `parch`, `win(run, f, out)` (`out.gone` = Rune usée), `x.post` (changer une carte après le calcul).
- **Écran** : fond WebGL (`bgInit`/`bgFrame`, rendu au quart puis agrandi, couleurs `BGC` par écran, arrêté en arrière-plan), police `assets/rf/pixelify-sans-*.woff2` (OFL), carte = bouton `.rf-card` (position) + `.rf-cf` (visuel, 3D, flottement), glisser (`onDown`/`onMove`/`onUp` → `RF.moveCard`), effets `float`, `embers`, `shake`, `flash`, vibration. Progression `S.rf` via `meta()`/`metaRun()`.
- **Images (12.214.0)** : figures `assets/rf/face_<élément>_<11|12|13>.webp` (pixelisées depuis les portraits Gemini du propriétaire, 64×85, 24 couleurs), dos `assets/rf/back.webp`. Une image remplacée doit changer de nom (cache du service worker).

### 12.217.0 : le duel (run `v: 4`) et l'écran refait
Demandé par le propriétaire : « rends-le parfait, chaque détail compte », puis « assez différent de Balatro ». Ce qui fait le jeu à part : l'ennemi agit, le héros a des PV, les éléments comptent, le familier pare, l'entraînement de la semaine donne des PV.
- **PV du héros** : `run.hp`/`run.hpMax` (100, + 25 Soigneur, − 25 mise Rubis, + `forme` = 3 par séance des 7 derniers jours, 15 au plus, donnée par l'écran à `newRun`). Plus de Vies. À 0 PV : `run.over = 'lose'` (`res.dead`). Soins : Boss vaincu (`TUNE.bossHeal`), Feu de camp de la boutique (`shop.rest`, `rest(run)`, une fois par boutique), Drain, Runes Sangsue et Second souffle, Bon Cœur de fer, Tag de soin.
- **L'ennemi agit** : `foe = {hp, max, el, atk, armor, burn, plan, pi}` ; `PLANS[kind]` tourne en boucle (`atk`, `charge` puis `big` × 2,5, `guard` = Carapace de 12 % de sa vie qui s'enlève à la prochaine Frappe, `rage` + 30 %). `intent(run, f)` = ce qu'il fera après la prochaine Frappe (annoncé à l'écran) ; `foeTurn(run, f, flee)` rend `{steps}` pour l'écran. À bout de Frappes : `flee` = attaque × 3, puis `fail` (pas d'Or). Défausser ne le fait pas agir. Attaque par Profondeur : `TUNE.atk` × `kindAtk`.
- **Résonance** : `resoOf(run, f, ids)` = l'élément présent 3 fois ou plus dans les cartes **jouées** (qu'elles comptent dans la main ou non ; 2 avec le Prisme), palier 3/4/5 cartes. `RESO` : Feu = Brûlure (15/30/50 % des dégâts en plus juste avant son action, peut le tuer avant qu'il frappe), Givre = Rempart (bloque 30/60/100 % de sa prochaine attaque, `f.shield`), Foudre = Surcharge (+1/2/3 Défausses, traverse la Carapace), Ombre = Drain (+3/6/12 PV).
- **Faiblesse** : chaque lieu a son élément (`BIOMES[].el` : Catacombes Ombre, Givre, Forge Feu, Néant Foudre). L'ennemi ignore la Résonance de son élément (`immune`) ; celle de l'élément qui le bat (`BEATS`, `weakOf`) multiplie la Frappe (`WEAKX` 1,3/1,6/2 ; étape `{t: 'weak'}` de `score`).
- **Parade** : `parade(run, f)`, une fois par combat, bloque en entier la prochaine attaque (on peut la reprendre tant qu'elle n'a pas servi).
- **Sans issue** : `stuck(run, f)` (aucune main jouable) → bouton « Fuir », `retreat(run, f)`.
- **Runes** (106) : Sangsue, Second souffle, Rancune, Égide (`hurt`), Épines (`struck`), Brasier, Catalyseur, Prisme, Berserker ; l'Os du héros sauve d'un coup mortel. Bons : Cœur de fer, Cuirasse. Tag de soin. Paquet de Parchemins : main triée, `packMove`, le Reflet suit l'ordre de la main.
- **Écran** : `rf-fx.js` (`RFFX`, sans règle) = fond « puits » (WebGL, demi-résolution, phases bouclées : fluide même en précision moyenne ; `mood`, `kick`, `dive`), sprites (`add`, `to`, `drop`, `juice`, `flip`), particules, flammes (`fire`), projectile (`shoot`), étiquettes (`label`), `shake`, `flash`, `tween`, `rect`. `rf-icons.js` = tracés Lucide (icônes de l'écran, tuiles des Runes sans image `RICO`, teintées selon l'effet). `rf-ui.js` : `draw()` reconstruit la page seulement quand l'étape change ; en combat `fightSync()` retouche les valeurs ; `syncHand`/`syncRunes`/`syncPack` posent les sprites (`fanSync`) ; glisser = `onDown`/`onMove`/`onUp` (ordre changé pendant qu'on tient la carte) ; une Frappe = `turn` (état d'avant gardé dans `view`, rattrapé coup par coup), `resoFx`, `foeStep`, `aftermath`, `slay`, `die` ; butin `enterWin`/`tally`/`cash` ; `morphFx` (carte retournée et changée), `lvlFx` ; feuilles `sheet()` (contenu qui défile, boutons fixes). Vitesse du calcul `S.rf.spd`, explication unique `S.rf.tut`.
- **Police** : RfPix n'était jamais appliquée (`font-family:RfPix,inherit` est invalide). Réparée, et limitée aux lettres (`unicode-range`) : les chiffres restent dans la police de l'appli, plus lisibles.
- **Tests** : `tests/rf.test.js` (25, dont le duel), `tests/rf-browser.js` (glisser en direct, vie montrée jusqu'à l'impact, riposte, butin, Parchemins, album qui défile, mort).

