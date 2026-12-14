# Donjon roguelite (Runes et dés)

Jeu à part dans l'appli : carte de 12 étages, combats aux 5 dés, barre de Runes lue de gauche à droite, Boutique après chaque victoire, Mode Infini.

## Fichiers clés
- `rogue-runes.js` : catalogue des 96 Runes (Vague 2 en v12.15), `evaluate()` (une action, étapes `steps`), Éditions, `status()`.
- `rogue-dice.js` : faces (`COMMON` et `RARE` : Caméléon, Miroir, Sanglante, Boosters de la Boutique seulement), Matériaux, Sceaux, `resolve()`/`origin()` (Échos et Miroirs), `combo()` (option `ease` pour la Boussole), niveaux de combinaison.
- `rogue-map.js` : hasard à graine, carte, cycles du Mode Infini.
- `rogue-engine.js` : règles pures. `newRun`, `startCombat`, `act` (relit chaque action : prime Combat propre), `finishCombat`, `rollReward`, `openShop` et achats, Arcanes, Événements, Paliers (`TIER_STEPS`), Malédictions, Affixes, classes (`DECKS`), réglages `TUNE`.
- `rogue-ui.js` : écrans et CSS (`RogueUI.open`, actions `data-rg`), `sheet()`, `todayBonuses()`, `payout()`, liste d'images `ART`.
- Village (12.20) : `playerStats({…, gear})` (PV max avec `scaleHp` pour ne pas renforcer les ennemis, `runeDmg`, `runeBleed`, `runeHeal`, critique) ; `sheet()` lit `RuneliftV2.gearFx(S)` ; au départ d'une run : `payMul` (Or de fin de run) et potion `S.inv.dsoin`.
- Phase 3 (12.23.0) : `playerStats` lit aussi `gear.brk` (part de Garde ignorée sur les coups directs, `hurtEnemy`), `gear.first` (`firstCrit`), `gear.poison` (`wpPoison`, ajouté par la compétence d'arme), `gear.parry` (Parade × (1 + parry)) ; nouvelles compétences `WEAPONS.a` (Trait arcanique, Poison 6) et `WEAPONS.b` (Coup de bouclier, Bouclier = 60 % de la Parade). Sans équipement, la fiche est identique. `endRun` remplit `G.last.loot` (`Gear.dungeon`) ; carte « Butin d’équipement » dans `summaryView`. `RogueUI._sheet()` pour les tests.
- `rogue-log.js` : journal de run exportable (format 2, pour l'équilibrage).
- `rogue-sfx.js`, `rogue-music.js` : sons synthétisés et musique.
- `scripts/rogue-sim.js` : simulation de runs entières (`--smart`, `--endless`, `--json`).
- `assets/dungeon/` : illustrations WebP (chaque nom doit être dans `ART`).

## Points d'entrée
- `RogueUI.open()` depuis l'appli ; état dans `S.rogue` (`run`, `combat`, `keys`, `tiers`, `daily`).
- `rogueKey(session)` (1 Clé par séance), `rogueSum()` (carte résumé).

## Dépendances
- Héros, compagnon, séances du jour : lus par `sheet()` et `todayBonuses()`.
- Économie : Or de fin de run. Guilde : Défi du jour (champ `dj`, règle Firestore).

## Tests
- `tests/rogue-engine.test.js`, `tests/rogue-dice.test.js`, `tests/rogue-wave1.test.js`, `tests/rogue-wave2.test.js`, `tests/rogue-log.test.js`, `tests/rogue-browser.js` (environ 4 min).

## Pièges
- Tout changement d'équilibrage : simuler et donner les chiffres avant/après ; signaler tout écart au cahier des charges.
- Pas d'indice de combo : le joueur trouve les synergies seul. Placement libre des Runes (cases vides permises).
- Textes : helper `t('fr', 'en')`. Dés : icônes seulement, ni points ni chiffres.
- Les tirages suivent la graine : tirer les nouveautés en dernier pour ne pas décaler les anciennes Seeds (ex. `rareFace` en fin d'étal).
- Matériau et Sceau d'un dé pendant un Lancer : passer par `bodies()` (Miroir, Contagion), pas `matOf`/`sealOf` directement. Pertes de PV en combat : `wound()` (Frénésie et Martyr).
- Boutique : poids des raretés par `shopWeights(unlocked)` (Épiques selon le nombre débloqué, `epicW`) ; l'Autel garde la liste `event.epics` (Épiques débloquées) au tirage de l'événement.
- Bornes de prix : `PRICES.rune` (Épiques 78 à 93, `runeMax` 100). Réglages v12.15.1 dans `TUNE` : `reso` (Résonance), `surgeMax` (Déferlante).
- Le joueur simulé estime les Runes de la Vague 2 avec des valeurs moyennes (`power()` de `rogue-sim.js` : Épées jouées, pertes de PV, etc.).
- v12.15.3 : `shopReroll` tire d'abord des Runes jamais vues dans cette Boutique (`shop.seen`, 40 au plus) ; l'étal d'ouverture ne change pas (Seeds intactes).
- v12.15.3 : `onClick` enveloppe `onAction` et compare les dés de la run avant/après (`diceSnap`/`diceDiff`) pour lancer `reveal()` (face transformée, trempée, scellée). Hors combat seulement.
- v12.15.3 : pendant la lecture d'un combat, toucher un bouton d'action (`GESTURE`) ne fait rien ; seul un toucher ailleurs accélère (`fast`). Après un tel spam, les gestes attendent la fin du lancer du nouveau tour (`settle`).
- v12.15.3 : compteur des tuiles = `countText()` (×1,6 pour un multiplicateur, +12 pour un bonus, cumuls de combat via `liveCount()`). Aide des dés : onglets `dtab` (tour, combos, regles). Grimoire : filtres `grim` (st, rar, arch). Biome du hall : `BIOMES[id].short`.

## Leviers d'équipement (12.26.0)
- `playerStats` lit `roll1` (≤ 2, Relances au tour 1), `cdm` (compétence d'arme 1 tour plus tôt, dans `cooldown`), `shield0` (≤ 30 % des PV max en Bouclier au départ, dans `startCombat`).

## Malus d'équipement (12.27.0)
- `playerStats` accepte des valeurs négatives bornées : `hp` ≥ −50 %, `dmg` ≥ −50 %, `crit` (chance ≥ 0), `parry` ≥ −50 %, `heal` ≥ −`HEAL_AFTER_WIN`, `roll1` ≥ −1.

## Charge (12.28.0)
- `LOAD` : l {r1 +1, dodge .1, quick, parry .85, big 1.1}, b {dodge .04}, h {parry 1.12, hold}, o {r1 −1, parry .9}. Esquive tirée avec `rand(c)` seulement si `p.dodge` (les runs sans charge gardent le même hasard). Gros coup = `BIG_HIT` (15 % des PV max). `hold` : Faiblesse −1 tour, Saignement reçu ÷ 2.

## Agilité (12.31.0)
- `playerStats({agility})` : esquive du palier de charge + min(8 %, Agilité × 0,2 %), seulement si `LOAD[load].dodge`.

## Familiers (12.33.0)
- `FAMILIARS` = {damage 1,8, heal 0,028, break 1, breakDmg 0,9} ; `player.famPow` (stade du familier, jusqu'à ×1,7) multiplie dégâts, soin et dégâts du brise-garde.

## Difficulté et équipement (12.65.0)
- `TUNE.gearK` = 0,8 : les ennemis suivent 80 % des bonus de dégâts (`runeDmg`) et de PV (`gearHp`, équipement seulement) du héros équipé ; les Reliques et Decks de la run ne comptent pas, et `kd` (bonus fixes des Runes) reste sur le héros nu. Parade, critique, Bouclier de départ et soin de l'équipement restent un avantage entier.
- Mesure (300 runs, `--smart`, profils avec équipement de +12 % à +45 %) : avant 76 à 97 % de victoires pour un bon joueur, après 62 à 72 % ; joueur distrait 39 à 48 %. Sans équipement : inchangé (environ 56 % et 29 %).
- `scripts/rogue-sim.js` ne modélise pas l'équipement : pour le mesurer, ajouter `gear: {…}` aux profils.

## Cran de difficulté (12.66.0)
- `TUNE.hp` Élite 2,0 → 2,2, Boss 5,8 → 6,4 ; `TUNE.dmg` Élite 1,95 → 2,2, Boss 1,15 → 1,3. Monstres normaux inchangés (garde-fou : un débutant sans Rune bat chaque monstre en parant). Limite haute trouvée par les tests : à 2,3 / 6,6 / 2,3 / 1,36 un joueur moyen avec un vrai combo ne bat plus chaque Boss.
- Mesure avec les vraies fiches d'équipement (`RuneliftV2.gearFx` : Commun +2 à Légendaire +10), 300 runs : bon joueur 57-72 % → 42-66 % ; joueur distrait 28-56 % → 24-41 %.
- Si le propriétaire trouve encore trop facile : demander son Palier et sa sauvegarde avant de remonter (la simulation ne voit pas son héros).

## Paliers (12.67.0)
- Constat : le propriétaire jouait au Palier 1 avec les Paliers 2 à 4 ouverts et le Grimoire complet (95/96). Le lobby choisissait toujours le Palier 1 par défaut, et les Paliers 2 à 4 ne changeaient presque rien (simulation : 44 % → 42 %).
- `tierPick` : sans choix du joueur (`tierSel`), le Palier le plus haut ouvert.
- `TIER_STEPS` : Palier 2 PV +20 % (avant +12 %), Palier 3 dégâts +15 % (avant +10 %), Palier 4 Malédiction du Gardien et encore +10 % PV, +5 % dégâts.
- Mesure (200 runs, bon joueur, toutes les Runes) : Palier 1 ≈ 44 %, 2 ≈ 37 %, 3 ≈ 28 %, 4 ≈ 23 %, 10 ≈ 20 % ou moins.
- Le mode test ne change pas la difficulté des combats (seulement les Clés de test et les gains).

## Chaque combat peut se perdre (12.68.0, demande « comme Balatro »)
- Principe repris de Balatro : chaque manche a une cible qui monte vite et un nombre de mains limité. Ici : `TUNE.lateDmg` (à partir de l'étage 4, coups des monstres normaux +12 % par étage, Élites +6 %, en plus de la courbe) et Fureur aussi pour les monstres normaux, 3 tours plus tard (`TUNE.furyMob`, dès le tour 8 ; `furyAt`).
- Étages 1 à 3 inchangés : un débutant sans Rune bat encore chaque monstre en parant (garde-fou des tests). Les 3 premières runs (`run.easy`) n'ont pas `lateDmg`.
- Essai rejeté : monter la base des monstres normaux (×4,1 PV, ×2,25 dégâts) rendait le premier combat ingagnable sans Rune.
- Mesure Palier 1 (300 runs, toutes les Runes) : bon joueur ≈ 32 % (avant 44 %), joueur distrait ≈ 10 % (avant 24 %). Palier 2 ≈ 22 %, Palier 4 ≈ 13 %. Runes de départ seulement : ≈ 13 % et 6 %.

## Équipement et familiers revalorisés (12.69.0)
- `TUNE.gearK` 0,8 → 0,5 : la difficulté vient maintenant de la courbe des étages et des Paliers (12.66 à 12.68), l'équipement redevient une vraie récompense.
- `FAMILIARS` : dégâts 1,8 → 2,5, soin 0,028 → 0,04, brise-Garde 0,9 → 1,25.
- Mesure Palier 1, bon joueur, 300 runs : voir REPRISE (sans équipement ≈ 28 %, Légendaire +10 avec familier adulte ≈ 57 % ou plus ; familier seul : +5 à +8 points).

## Focus (12.70.0, inspiré de No Rest for the Wicked)
- Une Parade parfaite (tour ennemi entièrement bloqué après une Parade, `perfectParries`) recharge l'Attaque d'arme pour le tour suivant (`weaponReadyTurn = turn + 1`, évènement `perfectParry` avec `focus`). S'ajoute à la Riposte et à la Relance en plus. La recharge par tours (`cooldown`, `cdm`, charge `quick`, Parchemin d'Arme, Sablier noir) reste telle quelle.
- Simulation Palier 1 : taux de victoire inchangé (≈ 30 % bon joueur, ≈ 11 % joueur distrait) : c'est un levier d'adresse, pas un bonus gratuit.
- Comparaison aux trois jeux de référence du propriétaire (Balatro, Slay the Spire, No Rest for the Wicked) : pression sur chaque combat (12.68), Paliers (12.67), intentions, carte et feux de camp (déjà là), charge, objets maudits et Légendaires (déjà là), Focus (12.70). Reste : images d'objets (propriétaire).

## Ennemis plus longs à tuer (12.71.0)
- Retour du propriétaire : « les ennemis sont trop faciles à tuer ». `TUNE.hp` monstre 3,0 → 3,9, Élite 2,2 → 2,75, Boss 6,4 → 7,6 (≈ +25 à +30 % de PV) ; en échange `TUNE.dmg` 1,9 → 1,65, 2,2 → 1,9, 1,3 → 1,15 pour ne pas rendre les runs ingagnables.
- Essai rejeté : monter les PV seuls faisait tomber un bon joueur à 12-15 % de victoires et cassait les garde-fous (monstre battable sans Rune en parant, Boss battable avec un vrai combo).
- Pour aller plus loin, il faut le journal de run du propriétaire (bouton « Exporter le log » en fin de run) : la simulation ne dit pas quels ennemis il tue trop vite, ni avec quel build.

## Journal de run du propriétaire (12.72.0)
- Run réelle (12.71.0, Palier 1, Aventurier, héros 330 PV, 24 dégâts, Parade 40) : 9 combats gagnés, 59 dégâts subis en tout, 2,7 tours par combat, 9 Parades parfaites. Dégâts : Citadelle 36 %, Marteau-Bouclier 32 % (14 cumuls).
- Leçon : un joueur attentif lit l'intention, garde 2 Boucliers et bloque tout ; les joueurs simulés (`expert`, et le nouveau `pro` de `scripts/rogue-sim.js` qui garde juste assez de Boucliers) sont bien plus faibles que lui (≈ 25 % de victoires). Les taux de victoire simulés ne valent que pour un joueur moyen : pour le propriétaire, se fier à ses journaux.
- Corrigé : Citadelle seuil 20 → 36 (3 Parades au lieu de 2 dés), Marteau-Bouclier +6 → +3 par blocage ; `tierSel` oublié une fois (`G.tsr`) pour que le Palier le plus haut ouvert soit proposé.
- Essai rejeté : monter PV et dégâts de tous les ennemis au Palier 1 (×1,25 à ×1,35) cassait les garde-fous des joueurs moyens (premier monstre sans Rune, Boss avec un vrai combo). La difficulté pour un bon joueur doit venir des Paliers.
- Piste suivante si le Palier 4 reste trop facile pour lui : rendre le blocage complet plus cher aux Paliers hauts (coups qui demandent 3 Boucliers), pas au Palier 1.
- Second journal (sans Rune utile) et mesure directe : au tour 1, une volée de 5 Épées sans Rune faisait 100 % des PV d'un monstre de l'étage 1, 4 Épées 80 à 86 %, 3 Épées 35 %. Cause : les PV des ennemis (`TUNE.hp`) et les garde-fous des tests sont calibrés sur des joueurs simulés qui frappent 2 à 3 fois moins fort qu'un humain (anciennes actions de base, ou une seule sorte de dé gardée).
- `TUNE.vet` = {mob 1,5 ; elite 1,35 ; boss 1,2} : PV en plus hors des 3 premières runs (`run.easy`) et hors combats `flat`. Après : 5 Épées ≈ 70 %, 4 Épées ≈ 55 %, 3 Épées ≈ 25 % d'un monstre de l'étage 1. Les garde-fous des tests tournent maintenant en `easy: 1` (ils protègent les débutants). Joueur simulé `expert` au Palier 1 : ≈ 7 à 10 % (il n'est pas la référence).
- Bouton de réglage si c'est trop ou pas assez pour le propriétaire : `TUNE.vet`.

## Troisième journal (12.73.0)
- Run 12.72.0 sans aucune Rune, Palier 1 : monstres des étages 1 et 2 morts en 2 tours, Carré 8 tours sur 12, 196 dégâts subis en 4 combats (dont 149 contre l'Élite, en 5 tours : l'Élite est au bon niveau).
- `TUNE.vet.mob` 1,5 → 2,2 (Élite 1,35 et Boss 1,2 inchangés). Mesure sans Rune : volée de 5 / 4 / 3 Épées = 46-49 % / 37-39 % / 16-18 % d'un monstre de l'étage 1, 32 % / 25 % / 11 % à l'étage 4.
- Cause de fond non traitée : 2 Relances par tour (`Dice.ROLLS`) donnent 4 Épées ou plus environ 1 tour sur 2 (avec les Relances en plus : 2 sur 3 dans ses journaux). Passer à 1 Relance (≈ 1 tour sur 4) est le levier le plus proche de Balatro (défausses limitées), mais il casse 14 tests et oblige à revoir tout ce qui retire une Relance (Cambrioleur, Sablier Fêlé, Cœur de Titan, Palier 9, Deck Parieur). À faire seulement avec l'accord du propriétaire.

## Règles complètes « comme Balatro » (12.74.0) : référence actuelle
- Demande du propriétaire : « je veux qu'on puisse mourir sur le premier niveau comme dans Balatro », puis « fais tous les tests ».
- `run.vet` (posé par `rogue-ui.js` dès que la run n'est pas `easy` : après les 3 premières runs, Défi du jour, seed tapée) active, hors combats `flat` et hors raid : `TUNE.vetRoll` = 1 Relance de moins par tour (base 1 ; jamais moins de 1 à cause de cette règle), `TUNE.vet` PV {mob 1,5 ; elite 1,2 ; boss 1,1}, `TUNE.vetDmg` {mob 1,5}. `TUNE.lateDmg` redescendu à {mob 0,06 ; elite 0,03} (vetDmg fait le travail). Les 3 premières runs (`easy`) gardent 2 Relances et les ennemis de base.
- Les tests de garde-fous tournent sans `vet` (règles d'apprentissage). `scripts/rogue-sim.js` joue en `vet` par défaut (`SIM_EASY=1` pour l'apprentissage).
- Banc d’essai sans Rune (`node scripts/rogue-gauntlet.js 300` : héros du propriétaire 330 PV / 24 dégâts / Parade 40, étages 1 à 5 à la suite, 300 graines). Étalonnage : en 12.73.0 les joueurs simulés `expert` et `pro` meurent à 85 % contre l'Élite de l'étage 5, exactement comme le propriétaire dans son journal : sans Rune, ils le représentent bien.
- `TUNE.vetLate` = 0,5 : aux étages 4 et plus, seule la moitié des bonus `vet` et `vetDmg` s'applique (la courbe `late` prend le relais). Sans ça, même avec 2 ou 3 Runes offertes dès le départ, les joueurs simulés ne gagnaient que 3 à 10 % des runs.
- Résultat 12.74.0 sans Rune (`node scripts/rogue-gauntlet.js 300`) : voir les chiffres dans REPRISE ; ordre de grandeur : `expert` meurt à l'étage 1 dans 4 à 5 % des cas, joueur distrait 9 à 11 % ; presque personne ne passe l'Élite de l'étage 5 sans Rune.
- Runs complètes avec boutique (joueurs simulés, Palier 1, toutes les Runes) : 8 à 12 % de victoires ; 10 à 23 % avec un build offert dès le départ. Ils achètent mal : un bon joueur fera mieux, mais ce chiffre n'est pas étalonné sur le propriétaire. À vérifier avec ses prochains journaux (gagne-t-il encore avec un bon build ?).
- Effets de bord connus : avec 1 Relance de base, Sablier Fêlé (Malédiction) et la Relance en moins du Palier 9 n'enlèvent plus rien (plancher à 1) ; Cambrioleur garde 1 Relance.
- Boutons de réglage : `TUNE.vetRoll`, `TUNE.vet`, `TUNE.vetDmg`.

## Sans Rune, on ne passe plus l'étage 4 (12.75.0)
- Journal du propriétaire en 12.74.0 (Forge, Palier 1, aucune Rune, chemin sans Élite) : 5 combats gagnés, 696 dégâts subis, fin à 18 PV. Son retour : « dans Balatro tu meurs vite sans Joker ». Le banc d'essai sur le même chemin (`node scripts/rogue-gauntlet.js 300 mobs`) donnait bien 64 % de joueurs encore en vie après l'étage 4.
- Cause : `vetLate` coupait le bonus de moitié dès l'étage 4, ce qui créait un palier facile aux étages 4 et 5. Remplacé par `TUNE.vetCurve` = [1 ; 1,3 ; 1,8 ; 2 ; 1,25 ; 0,5] (part du bonus `vet` et `vetDmg` par étage, la dernière valeur vaut pour les étages 6 et plus). Monstre normal : PV et coups ×1,5 à l'étage 1, ×1,65 au 2, ×1,9 au 3, ×2 au 4, ×1,6 au 5, ×1,25 ensuite.
- Banc d'essai sans Rune après : bon joueur mort à l'étage 1 : 4 %, 2 : 20 %, 3 : 43 %, 4 : 29 %, 5 : 3 % (96 % morts avant l'étage 5). Runs complètes simulées au Palier 1 : 2 à 7 % ; avec un build offert dès le départ : 5 à 18 %.
- Les Paliers sont comptés par biome (`G.tiers[biome]`) : le propriétaire a 4 Paliers ouverts aux Catacombes mais 1 seul à la Forge et au Néant, d'où « Palier 1 » dans ses journaux. Lui proposer de les rendre communs à tous les biomes s'il préfère.

## Le mot de fin (12.76.0)
- Écran de fin de run (`summaryView`) : `quip(L, won, lost)` affiche le familier actif (image, nom, couleur lus par `compOf()` si `compOn()`), sinon Barnabé (`shop/barnabe.webp`), avec une phrase selon la situation : `first` (mort à l'étage 1), `bare` (aucune Rune), `close` (ennemi à 15 % de PV ou moins), `big` (Élite, Gardien ou Boss), `lost`, `won`, `quit`. Textes dans `QUIP` (fr et en). La phrase est choisie d'après la seed, l'étage et les combats gagnés : elle ne change pas au redessin.
- Idée du propriétaire (la carte qui parle à la fin d'une partie de Balatro) ; textes et personnages propres à Runelift.
- 12.76.1 : la phrase s'écrit lettre par lettre (`quipTalk`, 34 ms par lettre, une fois par fin de run) avec une syllabe sonore toutes les 3 lettres (`RogueSfx.play('talk', hauteur)`), sans baisser la musique. Chaque personnage a sa hauteur de voix (`data-pitch`, tirée de son nom). Rien d'animé si le téléphone demande moins de mouvement ; muet si « Sons du jeu » est coupé.
- 12.76.2 : la face Surcharge (éclair) est enfin expliquée : ligne dans l'aide « Tour », étiquette « Dégâts +N % » dans le plan du Lancer (un rappel « encore 1 : Compétence » a été essayé puis retiré : il ajoutait une ligne et écrasait le portrait de l'ennemi sur 390 × 844), et icône d'épée sous le dé. Aucun chiffre changé (`TUNE.dice.over` .25, `overCrit` .1, `skillAt` 2).

## 12.77.0 : la face Surcharge devient la face Éclair (jauge de Compétence)
Demande du propriétaire (« on sait pas c'est quoi, et c'est vraiment utile ? », puis « regarde les jeux de dés roguelike »). Modèle : le mana de Slice & Dice (se garde), le Limit Break de Dicey Dungeons (se charge en encaissant, lancé au bon moment).
- Clés internes inchangées (`surcharge`, `surcharge2`, kind `S`) ; nom affiché : Éclair / Bolt (« Charge » est déjà pris par la charge d'équipement).
- Un Éclair joué ne donne plus +25 % de dégâts ni +10 % de critique : il ajoute `x × combinaison` à `c.charge` (`charge()` dans `rogue-engine.js`, événement `charge`). La Rune Étincelle garde ses Éclairs sortis en Relance (`c.spark`) pour la jauge. La faille d'Ignis (`molten`) reste : `vol.dmg` ne porte plus qu'elle.
- La jauge vit dans le combat (pas d'une salle à l'autre), plafond `TUNE.dice.chargeMax` 6. Perdre `hurtAt` 10 % de ses PV max ou plus en un tour ennemi donne `hurtCharge` 1.
- La Compétence ne part plus toute seule : action `cast` (`available().cast`, `charge`, `chargeNeed`), jauge à `skillAt` 3, avant le Lancer, sans coûter ni dé ni Relance. Interface : bouton étoile `.dnjskill` entre Relancer et Lancer la barre (`skillSync` pendant l'animation).
- Mesures (bots, qui lancent la Compétence dès qu'elle est prête) : banc sans Rune, expert, mort à l'étage 1/2/3/4 : 8/26/42/22 % (avant : 4/20/43/29). Garde-fou « Élites et Boss battables » : 568/630 combats gagnés à 3 (579 avant ; 581 à 2). Le Dévoreur de Runes, qui éteint les Runes, perdait trop : 400 → 380 PV. Runs complètes simulées : 0 à 3,5 % (2 à 7 % avant).
- Écarté : garder un bonus de dégâts immédiat (le propriétaire a choisi la version sans rien de caché) ; jauge à 2 (aussi facile qu'avant pour un bot, donc plus facile pour un humain qui choisit son moment).
- Le raid (3 tours) utilise la même règle : une Compétence y demande 3 Éclairs ou des coups encaissés.

## 12.78.0 : sac de dés (le deck du Donjon)
Demande du propriétaire (« un sac de dés, genre c'est ton deck », puis « on fait tout ça maintenant »). Modèles : Astrea (pige d'une main de dés, dés classés par risque), Die in the Dungeon (sac, un dé après chaque combat), Dice A Million.
- **Sac** (`rogue-dice.js` : `BAG` 8, `BAG_MIN` 5, `BAG_MAX` 12, `bagFor`) : une run neuve a 8 dés (`run.dice`, `run.kinds` = type de chaque dé ; `run.kinds` marque une run à sac, `bagRun`). Une run d'avant (5 dés, sans `kinds`) se joue comme avant, sans pige.
- **Pige** (`rogue-engine.js` : `bagDraw`, `bagSave`) : en combat `c.bag` garde tous les dés (`bmats`, `bfmats`, `bfseals`, `bbroken`, `bgrow`, `bkinds`), `c.pile` la pioche, `c.disc` la défausse, `c.slots` les 5 numéros en jeu. `c.dice`, `c.mats`, `c.fmats`, `c.fseals`, `c.broken`, `c.grow` ne portent que les 5 dés pigés : tout le reste du moteur (qui parle du « dé n° k ») est inchangé. À chaque main (début de tour et Lancer bonus) : les 5 dés vont à la défausse, on en pige 5 (événement `draw`) ; pioche vide : la défausse est remélangée (`reshuffle`). Dés rangés dans l'ordre du sac. `finishCombat` ramène Matériaux et Sceaux au bon dé.
  - À 8 dés, les 3 dés non pigés sortent toujours au tour suivant, avec 2 des 5 qui viennent d'être joués.
- **Types de dés** (`Dice.TYPES`, `TYPE_IDS`) : classique (les 6 faces du Deck), Lame (4 Épées), Rempart (4 Boucliers), Éclair (3 Éclairs), Fortune (3 Or), Venin (3 Poisons), Maudit (3 Berserk, 1 Sanglante, 2 Épées).
- **Ajouter / retirer** (`addDie`, `removeDie`, `shopBuyDie`, `kindsOf`) : butin d'Élite et de Gardien = 1 dé parmi 3 (`reward.dice`, action `takedie`, tirage à part) ; Boutique = 1 dé à 45 Or (`SHOP.die`, toujours dans une Boutique, 1 étal sur 3 : `SHOP.dieStall`) ; Feu de camp = 4e choix « Alléger le sac » (`totrim`, `trim`). Grilles `fmats`/`fseals` : `Dice.grid(g, table, n)` prend le nombre de dés.
- **Runes du sac** (famille `sac`, `rogue-runes.js`, 103 Runes au total) : Ascète, Arsenal, Panoplie, Mosaïque, Légion (lisent `c.bagInfo` = `{bag, themed, sameType, types}` passé à `Runes.evaluate`), Meute (+ Relances si 3 dés à thème du même type pigés, événement `pack`), Renouveau (+ charge de Compétence à chaque remélange). Elles ne sortent que dans une run à sac (`tokenOk`) et ne comptent pas dans le poids des Épiques (`shopWeights`). Illustrations à fournir (liste `WAVE1` du test d'images).
- **Interface** (`rogue-ui.js`) : `bagView()` ; onglet « Sac » de l'aide des dés (8 lignes : en jeu, pioche, défausse, type) ; pastille `.dnjbag` sous les dés (cachée sous 680 px de haut) ; point de couleur `.dnjtype` sur un dé à thème ; cartes `dieCard`.
- **Tests** : les anciens tests jouent sur 5 dés fixes (`five()` dans les tests unitaires ; `window.ROGUE_BAG = 5` dans `tests/rogue-browser.js`, lu par `Dice.bagFor`) ; le sac a ses propres tests (unitaires 12.78.0, bloc de fin du test navigateur).
- **Mesures** (bots) : sac de 8 dés classiques = même difficulté qu'avant (banc sans Rune, expert : 7/24/43/25 %). Sans Rune, 2 dés Lame ou Maudit en plus aident un peu (mort à l'étage 4 : 33 à 35 % au lieu de 23 %), jamais assez pour passer l'étage 5. Runs complètes : 0 à 6 %.
- **Reste à faire** : Runes et Reliques qui citent une position de dé (Pivot, Écho des Extrêmes, Aimant) parlent du dé en jeu, pas du sac : à relire avec de vraies runs ; illustrations des 7 Runes et des types de dés.

## 12.79.0 : suites du sac de dés
- **Dé de classe** : dans un sac, le 8e dé est celui du Deck (`DECKS[..].die`) : Aventurier Lame, Chasseur Éclair, Alchimiste Venin, Marchand Fortune, Forgeron Rempart, Occultiste Éclair, Parieur Maudit. Le hall l'annonce sous la description du Deck.
- **Ordre du sac** : `moveDie(run, from, to)` ; flèches dans l'onglet Sac, hors combat seulement (`diemove`). Les dés pigés sont rangés dans l'ordre du sac : le dé n° 1 du sac est toujours le plus à gauche quand il sort. C'est la réponse aux Runes de position (Aimant, Écho des Extrêmes ; Pivot vise toujours le dé du milieu de la main, qui varie).
- **Sablier Fêlé et Palier 9** : −1 Relance peut maintenant tomber à 0 (il reste la Relance forcée, `FORCE`). L'ancien plancher de 1 annulait l'effet depuis la règle « 1 Relance par tour » (12.74.0).
- Mesure : banc sans Rune, expert, avec le dé Lame de l’Aventurier : mort à l’étage 1/2/3/4 : 5/17/45/30 % (7/24/43/25 avant) ; pas de retouche des ennemis.
- Ancien raid : pas retiré dans cette version (voir la fiche raid).

## 12.80.0 : le familier se bat (PV, postures, soin au choix, dé du familier)
Demande du propriétaire (« que ton familier ait des points de vie, un peu comme dans Slay the Spire », « tu choisis qui tu veux heal », « des dés », « pense au mieux »). Modèle : Osty, le compagnon de la Nécromancienne de Slay the Spire 2 (il encaisse à sa place, et frappe selon ses PV).
- **Activation** : `E.newRun({fam: true})` (posé par `rogue-ui.js` pour toute nouvelle run) → `run.fam = 1` si le héros a un familier. Le raid (`RaidDice` appelle `newRun` sans `fam`) et les anciennes runs gardent le familier d'avant, sans PV.
- **PV** (`FAM` dans `rogue-engine.js`) : `c.famMax` = PV max du héros × `FAM.hp` 0,25 × stade (`famPow`) ; `run.famHp` les garde entre les combats ; debout après une victoire : +15 % ; K.-O. : il revient à `FAM.ko` 50 % ; « Se reposer » au Feu de camp le remet à plein.
- **Garde** (`hurtPlayer`, coups ennemis seulement) : il prend une part de ce qui passe le Bouclier selon `c.famPos` : `side` 20 %, `front` 50 %, `back` 0 %. Devant, il n'agit pas ; derrière, son action charge 2 fois plus vite (`FAM.back`). Action `famPos` (bouton `.dnjfpos`, 3 postures qui tournent). K.-O. : plus de garde, d'action ni de posture.
- **Force** (`famMight`) : son action et sa Morsure valent de 50 % (1 PV) à 100 % (pleins PV) de sa force de stade.
- **Faces** (`rogue-dice.js`) : Soin (famille `H`, face spéciale donc aussi dans les Boosters : 6 % des PV max du héros, cible `c.healTo` par l'action `healTo`, sinon le plus blessé des deux) ; faces du familier (famille `F`) : Ordre (`famAct` tout de suite), Morsure (`FAM.bite` 0,5 × dégâts de base × force), Garde (`c.famAll` : il prend tout au prochain tour ennemi). Familier K.-O. : une face `F` ne fait rien (`famIdle`).
- **Dé du familier** (`Dice.FAM_DIE` : `croc` pour un familier de dégâts, `carapace` de Garde brisée, `baume` de soin) : il remplace l'avant-dernier dé du sac au départ ; jamais en butin ni en Boutique.
- **Mesures** (banc sans Rune, expert, familier éveillé ; nouveau / ancien familier) : dégâts 1/4/25/46/20/3 % contre 1/9/33/43/12/2 % ; soin 0/12/40/38/11 contre 3/15/42/35/5 ; Garde brisée 2/9/33/46/10 contre 3/11/39/37/11. Sans familier : 5/17/45/30/3. Premiers réglages écartés : PV 0,3, garde 30/60 %, Morsure 1,4 et force jusqu'à 130 % (38 % des runs passaient l'étage 4 au lieu de 14 %).
- **Pas encore fait** : Runes du familier (Vengeance, Second souffle, Lien de sang…), dé qui grandit avec le stade, friandise de Boutique, potions de soin au choix, phrase de fin selon K.-O., et les faces Amplificateur, Perce-garde, Drain, Bombe, Éclaireur. Images des 4 nouvelles faces à fournir (`PENDING_FACES`).

## 12.81.0 : la scène de combat (héros et familier visibles)
Demande du propriétaire (« repenser l'interface de combat, je veux qu'on voie le familier », avec plus tard des combats à plusieurs ennemis). Maquette validée (« Parfait ») : deux camps face à face.
- `rogue-ui.js` : dans la colonne de l'ennemi, le portrait est enveloppé dans `.dnjduel` (qui reprend sa place et sa hauteur) : à gauche `.dnjallies` (héros en pied `.dnjahero`, image `hero/<pclArt(classe)>.webp` ; familier `.dnjafam`, image `compOf().img`, mini barre de PV `.dnjafhp`), à droite `.dnjport` inchangé. Classes `p-side`, `p-front`, `p-back` sur `.dnjallies` : le familier passe devant, à côté ou derrière le héros ; `.ko` le couche. Toucher le familier = changer de posture (`fampos`).
- Rien d'autre ne bouge : barres de PV, ligne du familier (points, PV, bouton de posture), dés, boutons, tous les `float()` (`.dnjenemy`, `.dnjme`). Pas de scène dans le raid (`c.raid11`).
- Ennemis : encore des images carrées dans un cadre. Le propriétaire les refait détourées (fond transparent, en pied, tournées vers la gauche) ; à leur arrivée, retirer le cadre de `.dnjport` pour ces ennemis.
- Suite prévue (ordre validé) : 1) cette scène ; 2) run en 2 actes de 6 étages (Catacombes puis un biome au choix, Paliers communs) ; 3) combats à plusieurs ennemis (`.dnjduel` accueillera plusieurs `.dnjport`).

## 12.82.0 : nouveaux décors (images du propriétaire, faites avec Gemini)
- 4 arènes et 4 cartes en 720 × 1280 dans `assets/dungeon/` : `arena_dungeon_bg2` (Catacombes), `biome_<givre|forge|neant>_arena2`, `biome_<givre|forge|neant>_map2`, et `biome_catacombes_map` (les Catacombes n'avaient pas de carte). Noms changés exprès : le service worker garde les images en cache pour toujours. Anciennes images retirées.
- `rogue-ui.js` : `--arena` et `--mapbg` par biome ; toute carte a maintenant un fond (`.dnj .dnjmap`), assombri à 45 % pour que les salles se lisent ; en combat, sur un écran en hauteur, l'arène est agrandie (128 %) et remontée pour que le sol arrive sous les pieds des combattants.
- Budget d'images du Donjon : 4,7 Mo (4 495 Ko utilisés). Les 27 ennemis détourés à venir le dépasseront : à revoir à ce moment-là.

## 12.83.0 : ennemis détourés (11 monstres et 6 Élites, images du propriétaire)
- Images en 512 × 512 avec transparence, pieds en bas, tournées vers la gauche : `assets/dungeon/<nom>_c.webp` (« c » = détouré ; nouveau nom à cause du cache du service worker). Les anciennes images carrées de ces 17 ennemis sont retirées. Le moteur ne change pas (`ENEMIES[..].art` garde le nom de base).
- `rogue-ui.js` : `portrait(id)` rend `<nom>_c` quand l'image existe (`ART`), `isCut(id)` le dit ; en combat `.dnjport.cut` retire cadre, fond et coins ronds, l'image est posée en bas (`object-position:center bottom`) avec une ombre portée (lueur mauve pour une Élite).
- Les 10 Boss gardent leur image carrée dans un cadre doré en attendant la leur : même traitement à leur arrivée (ajouter `_c` à `ART`, retirer l'ancienne, mettre à jour le test d'images qui attend `_c` pour tout ennemi qui n'est pas un Boss).
- Budget d'images : 4,9 Mo (4 631 Ko). Prévoir environ 500 Ko pour les Boss.

## 12.84.0 : Boss détourés, scène dans le raid
- Les 10 Boss ont leur `boss_<nom>_c.webp` (512 px) ; tous les ennemis sont donc en `_c` (le test d'images l'exige). Dossier : 4 708 Ko.
- En combat : `.dnjport.cut.boss img` = 114 % et lueur dorée. Une image de raid (`raidMeta.art`) est aussi posée en `cut`, avec `boss` hors vagues.
- La scène (`allies` : héros et familier) s'affiche aussi dans le raid (le familier n'y a toujours ni PV ni posture).
- Boss de raid : `boss/rc0..5.webp` (512 px, détourés) ; boss du mois : `boss/bc0..11.webp` (384 px, 01 = janvier). Les anciens `r*.webp` et `b*.webp` sont retirés.

## 12.85.0 : écran de combat refait (demande du propriétaire : unités trop petites, sac illisible)
- Scène : `.dnjduel` prend la hauteur libre (plafond 224 px ou 57 % de la largeur : en portrait c'est la largeur qui limite). Sous la scène, `.dnjunder` : à gauche `.dnjume` (Bouclier, barre de vie du joueur), à droite `.dnjufoe` (`.dnjnamerow` = nom seul, barre de l'ennemi). Dans le DOM `.dnjufoe` vient en premier (`row-reverse`) pour que `.dnjenemy .dnjbar` reste la barre de l'ennemi. Passif, affixe et états de l'ennemi : `.dnjfoechips`. `.dnjme` ne garde que la rangée du familier et les états du joueur.
- Dés de l'ennemi : repliés par défaut. `foeDiceHtml` ne rend que `.dnjesum.shut` (combinaison, attaque, garde, effets) ; le toucher (action `foetog`, état `foeShow`) déplie les dés ; la potion d'Entrave les déplie d'office. Les tests navigateur posent `window.ROGUE_FOEDICE = 1` pour garder les dés dépliés.
- Runes : aucune Rune en combat = `.dnjrunes.bare` (cases de 18 px).
- Sac : `.dnjpiles` encadre le bandeau de combinaison : `.dnjbag` (Pioche, `data-rg-pile`) à gauche, `.dnjdisc` (Défausse, `data-rg-disc`) à droite ; les deux ouvrent l'onglet Sac ; elles rebondissent quand leur nombre change (`pileSeen` dans `draw()`). Chaque dé non classique en main porte son nom (`.dnjtype`, `typeShort`).
- Onglet Sac en combat : `.dnjdlist.grp`, trois groupes `.dnjdgrp` (En main, Pioche, Défausse), chaque rangée commence par le nom du dé (`.dnjdkind`). Hors combat : liste simple avec les flèches.
- Pas encore fait : dés qui volent de la pioche vers la main et vers la défausse ; écrans de 640 px de haut encore serrés.

## 12.86.0 : sac en cubes
- Onglet Sac d'une run à sac : `.dnjdlist.cubes`, un `.dnjdcube` par dé (face du moment s'il est en main, sinon sa face la plus fréquente ; bord à la couleur du type). Le toucher (action `bagdie`, état `bagSel`) ouvre `.dnjddet` : ses 6 faces (`dieRow`), et hors combat les flèches d'ordre. Les runs sans sac gardent la liste en rangées.
- Défausse : avec 8 ou 9 dés elle est toujours vide après la pioche (les 5 dés joués sont remélangés pour compléter la main). Le bouton `.dnjdisc` et le groupe Défausse ne s'affichent donc qu'avec 10 dés ou plus, ou si la défausse n'est pas vide.
- Le propriétaire dit ne plus comprendre le jeu en combat. Proposé, pas encore fait : bilan du tour toujours visible (dégâts infligés, dégâts subis après blocage), chiffre sur chaque dé, étapes guidées, arrivée progressive des systèmes dans les premières runs.

## 12.87.0 : bilan du tour
- `combatView` joue la volée à blanc (`E.act(c, {type: 'volley'})`, le moteur ne modifie pas l'état) et affiche `.dnjfore` au-dessus des boutons : dégâts à l'ennemi (au raid : dégâts au boss en plus), puis ce que le joueur perd après la riposte, « Tu meurs », « L'ennemi meurt » ou « puis tu rejoues » (Lancer bonus). Le résultat est exact, coups critiques compris : le tirage est fixé par l'état.
- `.dnjghost` : part de vie qui va partir, sur la barre de l'ennemi et celle du joueur. `.dnjwline` (arme) n'apparaît que quand l'arme est prête.
- Direction retenue avec le propriétaire (« trop de choses et pas assez en même temps ») : garder dés + combinaisons + Runes au centre, rendre le tour lisible, puis ajouter des choix (plusieurs ennemis avec cible, actes). Pas encore fait : chiffre sur chaque dé non gardé, arrivée progressive des systèmes.

## 12.88.0 : combats à plusieurs ennemis, V1 « sbires »
- Pourquoi : le propriétaire trouvait le combat « trop de choses et pas assez en même temps ». Le choix de la cible est le premier vrai choix ajouté ; les règles existantes ne changent pas.
- Moteur (`rogue-engine.js`) : `ENEMIES[..].pack` (loup 2, araignee 2, revenant 1, pyromancien 1, acolyte 2). `startCombat` appelle `packFor` si `run.vet`, pas `flat`, pas Gardien, ennemi normal, étage ≥ `PACK.from` (2). `PACK = {from: 2, hp: .15, dmg: .25, cut: .2}` : un sbire a 15 % des PV du chef et frappe 25 % de son coup moyen ; le chef perd 20 % de PV par sbire.
- État : `c.adds = [{hp, maxHp, dmg}]`, `c.aim` (indice du sbire visé, `null` = le chef). Action `{type: 'aim', k}` (`k < 0` = chef). `hurtEnemy` : un coup direct va au sbire visé et s'arrête sur lui (pas de débordement ; les coups suivants de la même volée repartent sur le chef) ; poison et saignement restent sur le chef. `addsTurn` après `enemyTurn` : chaque sbire debout frappe (`hurtPlayer`, source `attack` : Bouclier et familier comptent). Chef mort = victoire, événement `addFlee`. Événements : `aim`, `addHurt`, `addDie`, `addHit`, `addFlee`.
- Interface (`rogue-ui.js`) : `.dnjfoes` enveloppe le portrait et `.dnjadds` (un `.dnjadd` par sbire : même image que le chef en petit, attaque, barre et PV). Toucher un sbire ou le chef (`.dnjport.pick`) = action `aim` ; la cible porte des coins dorés (`.aimed`) ; puce `.dnjaimtip`. Le bilan du tour dit « au sbire » ou « Le sbire meurt ».
- Équilibrage (banc sans Rune, 300 graines, expert, morts par étage 1 à 5) : avant 5/19/46/26/3 %, après 5/24/45/23/2 %. Viser toujours les sbires ou jamais donne à peu près le même résultat : aucun des deux choix ne domine. Runs complètes simulées : 0 à 4 % de victoires (comme avant).
- Pas encore fait : sbires pour les Élites et les Boss, images propres aux sbires, attaques de zone, sbires avec leur propre effet.

## 12.89.0 : relance forcée retirée
- `FORCE.max = 0` : `available(c).force` est toujours faux, l'action `force` est refusée, le bouton « Forcer » et la ligne d'aide ne s'affichent plus. Le code reste (aucune sauvegarde à migrer). Le Pyromancien garde sa Brûlure (chaque Relance coûte 5 % des PV max) : c'est le passif d'un ennemi, pas la règle générale.
- Comparaison avec Slice & Dice demandée par le propriétaire (plus de relances, faces vides). Mesure au banc sans Rune, expert, morts aux étages 1 à 5 : 1 Relance (actuel, `TUNE.vetRoll` 1) 5/24/45/23/2 % ; 2 Relances 1/8/41/43/6 % ; 3 Relances 0/5/40/43/9 %. Le nombre de Relances n'a pas été changé : décision du propriétaire attendue.

