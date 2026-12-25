# Jeu hebdomadaire et lore (dans index.html)

Code : `src/js/jeu-hebdo/`, `src/css/jeu-hebdo/` et les fichiers JS listés dans `src/domaines.json`. Dans ce texte, « `index.html` : … » veut dire « dans `src/` » (`node scripts/build.js --ou nom`). Audit, dépannage : `.claude/audits/jeu-hebdo.md`.

## État : Stable
Les changements récents, du plus neuf au plus vieux (garder 8 lignes au plus, le reste est dans `.claude/journal.md`) :
- 25 déc. 2026 : **Passe de saison habillé comme les postes du Village** (demande du propriétaire). `psScene` : la salle du Monument cadrée sur le Tableau des quêtes (`posteCadre`, zone `quests` d'`Interiors.ART`, secours `PS_SC`), le boss du mois posé dedans ; anneau du niveau (`--sp` = avancée dans la saison) et barre d'XP du niveau ; piste en médaillons (`spmed`) reliés par un chemin qui se dore (`--pc`), avec les vrais dessins (`goldIc`, `keyIc`, `chestSvg`, `bossArt`) ; cartes en parchemin et titres en Georgia (`passe-saison.css`). Rien ne change dans les règles ni les récompenses.
- 24 déc. (tour de logique des boss) : même fenêtre partout pour les boss de force (`BOSS_RMAX` = 15 : `bossVal` plafonne les reps, `bossPick` compte toutes les séries, `bossSets` propose ≤ 15) ; `bossPick` regroupe par `exerciseKey` (deux noms liés = un seul record, `nmOf` pour les règles) ; la détection en séance (`case 'done'` d'`evenements.js`) compare `exerciseKey` comme la carte et `bossCur`. Simulation de 540 personnes (9 sortes) : aucun boss absurde, aucun déjà battu à sa naissance
- 24 déc. : le boss 2 naît souvent en pleine séance (boss 1 battu) ; cette séance compte maintenant pour lui (`trkB20` : `b2.s` = début de la séance en cours, `bossCur(b, from, live)` compte une séance finie après `from`). Test `tests/boss2-seance-browser.js`
- 24 déc. 2026 : **Passe de saison** (`passe-saison.js`, `src/css/jeu-hebdo/passe-saison.css`) : le Tableau des quêtes (vue `gquests`, `vGQuests` de `guild.js`) n'a plus d'onglets, il appelle `psView()`. XP de saison = `trk().pts` (rien de stocké). 10 niveaux par mois, niveau i = `hp × i / 10`, niveau 10 = boss final (`trkRew(k, 3)`). Niveaux 1 à 9 (`PS_R` : Or, Clés, matériaux, coffres rare et épique) payés seuls par `psSync` (appelé à la fin de `trkSync` et à l'ouverture), double garde : clé d'Or `sp<mois>-<niveau>` + `S.bossX[mois].sp`. Clé de trop (Donjon plein) = 30 Or. Quête de jeu = « Bonus du jeu », hors passe. Test : `tests/passe-saison-browser.js`. `S.settings.qTab` ne sert plus.
- 12.302.0 : médailles frappées des boss (`medailles-boss.js`) dans la fiche de la carte, la victoire et le mur ; bannière `mb<n>` animée (`bbScan`). Le programme de la bannière est tiré de `bcFs` par remplacements de texte (`bbFs`) : changer `bcFs` = relancer `tests/medailles-boss-browser.js`.
- 12.299.0 : défi de la semaine en trois paliers (`defi-semaine.js`, constantes `WKC`) : Départ (1 jour, +20 Or), Ta semaine normale (moyenne des 8 dernières semaines non vides, jamais plus que ce qui a été fait 6 semaines sur 10, 1 à 5 ; coffre mystère + Or), Mieux que d’habitude (records, cardio ou étirements au-dessus de la médiane ; +60 Or et 3 de chaque matériau, clé d’Or `dp<semaine>`). On compte des jours actifs (`wcDays`), pas des séances ; marche = moitié du cardio (`wcMin`, sous 6 km/h). Le boss suit la même règle dès le 1er janvier 2027 (`WC_BOSS`). Portes, `S.dgPick`, `dgMap` et `carte-donjon.js` retirés
- 12.294.0 : 3 boss par mois (`piste-du-mois.js`). Boss 1 = `monthBoss` (exercice principal), boss 2 = `trkB2` (autre exercice, choisi quand le 1er tombe), boss final = barre de vie `trk()` vidée par jours d'entraînement, quêtes, défis de la semaine et boss 1 et 2 (`TRK`). `S.bossX`, victoires `trkSync`, récompense au choix `trkRew` / `trkTake`, onglet Mois `bossRow`, monstres `LTS` (images de `assets/dungeon`). `S.bossLog` (carte, médailles) = seulement le boss final. Quête du jour adaptée au cardio et aux étirements ; défi de la semaine à 2 séances possible
- 12.292.0 : cartes gravées des boss du mois (`cartes-boss.js`) : mur (`bcWall`), carte animée en WebGL (`bcOpen`, `bcPlay`, shader `bcFs`)
- 12.127.0 : quêtes au Tableau des quêtes du Monument (onglets Jour, Semaine, Mois) ; Donjon de la semaine, Boss du mois, bestiaire

## Points d'entrée (ancien index)
- `index.html` : `weekDungeon`, « Boss du mois », `vGQuests`, `vBestiary`

## 12.127.0 : audit du 15 décembre
- Quêtes = Tableau des quêtes du Monument (vue `gquests`, onglets Jour / Semaine / Mois, `S.settings.qTab`, action `q-tab`) : Jour = `questCard('day')` + quête de jeu ; Semaine = `dgLine(true)` + `eventCard()` ; Mois = `bossRow()` + lien vers le Bestiaire. La carte Guilde (`guildStrip`) est dans l'onglet Jour d'Entraînement et ouvre ce tableau. `gQuestSum` retiré.

À ne pas confondre avec le donjon roguelite (`donjon-roguelite.md`) : ici, tout se joue avec les vraies séances.

## Fichiers clés
- `index.html` « Système : quêtes, donjons, titres, armée des ombres » : `weekDungeon()`, `dgLine()`, `potDgCheck()`, `dgChest()`, `DG_ROOMS`.
- `index.html` « Boss du mois : battre ton 1RM estimé sur ton exercice principal » (`BOSSES`), images `boss/`.
- `index.html` « Événements (mode jeu) », « Événements » (`EVENTS`, `EV_START`).
- `index.html` « Armée des ombres », « Médailles ».
- `index.html` « Légendes : le monde, les classes et les boss », « Bestiaire », « Carte du donjon : 5 salles, un coffre au bout », « Boss dessinés ».
- Textes : `MENTOR`, `IT_LORE`, répliques des boss ; secrets (`secretGet()`).

## Points d'entrée
- Vues : `vGQuests` (= `psView`, Passe de saison), `vBestiary`, `vBossLab`, `vShadows`, `vMedals`.

## Dépendances
- Musculation : chaque salle, quête ou boss se valide par une vraie séance.
- Économie : coffres mystère du donjon de la semaine, potions de donjon (`DG_POT`).
- Héros : titres, XP de quête.
- Notifications : résultats du donjon dans `vNotifs`.

## Tests
- `tests/ux.test.js`, `tests/ux-browser.js`, `tests/en-scan.js`.

## Pièges
- Noms de boss et créatures originaux ; aucun nom d'un autre jeu dans l'interface.
- Contenus cachés : jamais dans les notes de version.

## Quête de jeu (12.54.0)
- `gameQuest()` / `gqTick(kind, v)` dans `index.html` (`S.gq`, `GQ_LIST` : run, win, floor, raid) ; appelés par `endRun` (`rogue-ui.js`) et `r11Submit` (`guild.js`) ; 20 Or + 2 de chaque matériau ; affichée par `gQuestSum` et `vGQuests`.
