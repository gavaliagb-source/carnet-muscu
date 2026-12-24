# Raid de guilde

Code : `src/js/raid/`, `src/css/raid/` et les fichiers JS listés dans `src/domaines.json`. Dans ce texte, « `index.html` : … » veut dire « dans `src/` » (`node scripts/build.js --ou nom`). Audit, dépannage : `.claude/audits/raid.md`.

## État : Bêta, joué dans le Puits
Les changements récents, du plus neuf au plus vieux (garder 8 lignes au plus, le reste est dans `.claude/journal.md`) :
- 23 déc. (mode test) : **Bastion des Runes**, défense coopérative de guilde façon tour de défense à fusion : règles pures `bastion-core.js` (`Bastion` : deck de 5 classes, invoquer à coût croissant, fusion même classe et même rang → classe au hasard rang+1, niveaux de classe 1-5, vagues +12 % PV, élite toutes les 5, boss toutes les 10, 3 vies), écran `src/js/raid/bastion.js` (canevas, chemin en U, ton plateau en bas, allié joué par l'appli en haut), ouvert par `lab-bastion` dans le mode test. Rien dans `S` ni Firebase (record et deck en localStorage). 24 déc. : **runes** : après chaque vague 5, 10, 15… nettoyée, `step()` se fige (`st.offer`, 3 parmi `Bastion.RUNES`) jusqu'à `pickRune` ; elles valent pour les deux plateaux (dégâts, vitesse, critique, poison, ralentir, écho, énergie, coûts `cm`/`um`, vie, `shield`). Images `assets/arena/rune_<clé>.webp` (celles de l'Arène), textes `BSN_RUNE`, choix `bsnOffer`/`bsnRune`. Fond fixe dessiné une fois (`bsnBg`, refait si la taille change). Tests `bastion-core.test.js`, `bastion-browser.js`.
- 23 déc. : boutique du raid réparée (aperçu d'un boss sans modificateur), le raid n'écrit plus rien dans `S.rf` (record, niveaux, album, victoires, défis), `guard` redessine l'écran après toute erreur. Test `tests/raid-tour-browser.js`
- 12.254.0 : expédition dans le Puits (`RFUI.raidOpen`, `RF.raidDmg`, boss cible), règles réparées (`r11-rules`)
- 12.157.0 : butin de la semaine passée (`r11Prev`), « Finir l'expédition » si le boss est mort
- 12.137.0 : restes de l'ancien raid retirés (`RA_ATK`, fil du chat), « Trouver une guilde »
- 12.131.0 : Monument de guilde +5 % et talents de classe sur les dégâts envoyés au boss (`r11After`, 30 % au plus), énergie stockable des talents et de l'Endurance (`r11Energy`)
- 12.128.0 : code d'écran de l'ancien raid retiré (index.html, guild.js), vieilles données effacées
- 12.127.0 : ancien raid retiré (3 fichiers, 5 tests, règles Firestore)
- 12.122.0 : `firestore.rules` `raid11Ok` corrigé (`math.max` n'existe pas dans les règles Firestore : tout assaut était refusé), publié par le propriétaire le 15
- 12.102.0 : expédition = 4 combats du Donjon puis le boss de raid 5 tours (`ArenaUI.raidOpen`, `RaidDice.total`), deck = Runes débloquées au Donjon, relais Poison et Marque ; énergie, Posture, butin et règles Firestore inchangés

## Points d'entrée (ancien index)
- `raid-dice.js` (règles pures du document partagé : énergie, Posture, relais, `total`) ; client et écran dans `guild.js` (`raid11Card`, `r11Go`, `r11Next`, `r11After`, `r11Submit`, `vGRaid`, règles `r11RulesOpen`) ; expédition jouée dans le Puits par `RFUI.raidOpen` (`run.raid`, `RF.raidDmg`, 12.255.0) ; ancien raid retiré en 12.127.0 (fichiers et règles) et 12.128.0 (code d'écran, `raidContext`, `raidCheck`, interrupteur `raidOld`) ; `raid-familiars.js` et `raid-talents.js` restent

## 12.255.0 : l'expédition se joue dans le Puits des Runes
- `guild.js` appelle `RFUI.raidOpen({wk, n, seed, name, art, el, relays, broken, deck, onDone})` ; à la fin le Puits appelle `onDone({rf, broken, left, weak}, reached)` = `r11After`, puis `RaidDice.total` (entrée `rf` : dégâts déjà à l'échelle du raid) et `r11Submit` (transaction et règles Firestore inchangées).
- Expédition = run courte du Puits (`run.raid`, sauvegarde `runelift-rf-raid`, sans Clé ni récompense de run) : petit ennemi, gros ennemi, boutiques, puis le boss de guilde (`foe.id = 'raid'`, 300 000 PV = cible, élément `r11El(semaine)`). `RF.raidDmg(d)` = 330 × log2(1 + d / 300), plafond 4 000. Relais reçus : `mar` = +1 Frappe, `poi` = le boss brûle déjà ; relais laissés : `mar` (encore debout à la fin), `poi` (le boss brûle encore).
- Deck : `r11Pool()` = Runes de l'album du Puits (`S.rf.al`) sauf légendaires, `RaidDice.DECK_MAX`.
- Les sections plus bas qui parlent de l'Arène ou des dés décrivent l'ancien système.

## 12.128.0 : fin de l'audit du 15 décembre
- Code d'écran de l'ancien raid retiré d'`index.html` (`raidUiCard` et ses aides, `raidRulesOpen`, `raFx`, `raLoot`, `raNotif` vide, écouteurs de défilement) et de `guild.js` (`raidContext`, `raidClientReady`, `raidCheck`, `raidState`, `raAttack`, `raRefresh`, `raDmgOld`, interrupteur `window.raidOld`) ; `raidCard()` = `raid11Card()` en mode jeu. Données retirées des sauvegardes par `migrate` : `raidTacticalClaims`, `raidBetaSessions`, `raidNotice`. `raidLoot` et `raidChestLoot` restent (titres, bannières, éclats).

## 12.127.0 : audit du 15 décembre
- Ancien raid retiré pour de bon : `raid-engine.js`, `raid-tactics.js`, `raid-beta.js` et leurs tests (`raid-engine`, `raid-tactics`, `raid-familiars`, `raid-firestore`, `raid-beta-browser`) supprimés ; `raNoticeObserve` vide ; `raidContext` renvoie toujours null (`raidClientReady` faux). `raid-familiars.js` et `raid-talents.js` restent (profils et talents encore lus par `gear.js`, `guild.js` et les talents de combat).
- `firestore.rules` : blocs `raidWeeks`, `friendRaidWeeks`, `raidTacticalUsers`, `raidProbe` et leurs fonctions retirés ; seul `raid11` reste.
- Le code d'interface de l'ancien raid dans `index.html` (`raidUiCard`, `raidBeta…` appelés derrière `raidContext`) est inatteignable ; à retirer à la prochaine passe.

## 12.102.0 : l'expédition se joue dans l'Arène
- Lire d'abord « Raid dans l'Arène » dans `CLAUDE.md` et « Expédition de raid » dans `donjon.md`. `raid-dice.js` ne garde que le document partagé (énergie, `apply`, `validStep`, Posture, relais, `weakOf`, `total`) ; `start`, `waveStart`, `bossStart`, `damage`, `leftOf`, `TURNS` et `WAVES` sont retirés. Faiblesse `ble` = Poison. Relais posés : `poi` (boss encore empoisonné à la fin) et `mar` (tenu jusqu'au dernier tour) ; `ble` n'est plus posé.
- Les sections plus bas qui parlent de `RogueUI.raidStart`, des vagues `S.r11.ex.run` ou de l'assaut de 3 tours décrivent l'ancien système.

## Fichiers clés
- **Raid aux 5 dés (5.1, 12.36.0, actif)** : `raid-dice.js` (UMD pur `RaidDice` : `energyOf`, `energy`, `seed`, `hpFor`, `empty`, `apply`, `validStep`, `start`, `over`, `damage`, `rows`, `share` ; plafond 4 000 par assaut, 5 000 PV par membre, 5 000 à 60 000). Client dans `guild.js` « Phase 5.1 » (`raid11On`, `r11Energy`, `r11Go`, `r11Submit` = 1 transaction sur `guilds/{gid}/raid11/{semaine}`, `r11Load` lecture avec 60 s de cache, sans écoute ; `r11Resume`, `r11Loot`, `raid11Card` ; seul : `S.r11.solo`). État local `S.r11` (`sp` assauts dépensés par semaine, `pend` assaut à envoyer, `loot`, `last`). Assaut joué dans l'écran du Donjon : `RogueUI.raidStart/raidEnd/raidRecover/raidOn` (`rogue-ui.js`, run du Donjon mise de côté dans `S.rogue.raidStash`). Règles `raid11Ok` dans `firestore.rules`. `raidCard()` renvoie `raid11Card()`, `raidCheck()` ne lit plus rien, `raDmg` lit `raid11` ; ancien raid gardé derrière `window.raidOld` (tests) jusqu'à la 5.2.
- **5.2 (12.37.0)** : Posture partagée (`RaidDice.postureGain`, `broken`, `brokenLeft`, `capFor` ; champs `po`, `bt`), relais (`relays`, `leftOf`, champ `rl`), règles `raid11Relay`. Écran : `.r11po`, `.r11rl`, règles `raid11Rules()` (bouton Règles), résumé `gRaidSum`. Parchemin `r11Bonus` (`S.r11.bon`), remboursement `raidTacRefund` (`S.r11.tac`).
- Ancien raid (v10.2, neutralisé en 5.2 : `raidContext` renvoie null, plus d'écoute Firestore ; fichiers gardés, retrait physique à la passe fiabilité ; `window.raidOld` le rallume pour son test) :
- `raid-engine.js` : moteur pur commun au navigateur et aux tests (paliers, dégâts ; n'altère jamais ses entrées).
- `raid-tactics.js` : réactions élémentaires, boss tactiques, familiers (toujours actifs depuis la 12.19).
- `raid-talents.js` : choix de talents par classe et par niveau.
- `raid-familiars.js` : familiers, humeurs, consommables, butin.
- `raid-beta.js` : lien avec l'état de l'appli et les raids partagés dans Firestore (cache, écoute, transactions).
- `guild.js` (depuis 12.34.0) « Raid de guilde : tes séances donnent de l'énergie… » : `raidCard()`, `raAttack()`, `raShare()`, `raidState()` (toujours le raid partagé).
- `firestore.rules` : bloc Raid (contrôle des écritures, sondes de diagnostic).
- `runelift-config.js` : `CURRENT_RAID_RULES_VERSION` (`v10_2_beta`, seule version jouée : `RaidEngine.supported()`).

## Points d'entrée
- Vue : `vGRaid` ; mini-barre de raid et aide intégrée.

## Dépendances
- Musculation : énergie et butin viennent des séances.
- Village (12.20) : `raLoot` donne aussi 1 Cœur de raid (+ bonus du Monument), nécessaire aux niveaux 4 et 5 des bâtiments.
- Méditation, étirements : l'attaque « Méditation » (+2 énergie) demande une activité du jour (`RuneliftV2.activeToday` : `S.medLog`, `S.stretchLog` ou `S.history`).
- Héros : classe, talents, arme, attributs. Compagnon : pouvoir du familier.
- Guilde : document de raid partagé, chat du raid.
- Notifications : rappel « le raid finit demain » (`push.yml`).

## Tests
- `tests/raid-dice.test.js`, `tests/raid-dice-browser.js` (5.1) ; ancien raid : `tests/raid-engine.test.js`, `tests/raid-tactics.test.js`, `tests/raid-familiars.test.js`, `tests/raid-firestore.test.js`, `tests/raid-beta-browser.js`.

## Pièges
- Ne changer la version des règles de raid que si la mécanique change.
- Avant d'écrire : pas de NaN, Infinity ni −0 (refusés par les règles).
- Une règle modifiée dans le dépôt n'est active qu'après publication dans la console Firebase.
- Runelift 2.0 phase 1 (12.19) : l'ancien raid local (`S.raidW`, règles v10.0 et v10.1, raid anticipé) est supprimé ; un document resté sur une autre version n'est jamais modifié (« mise à jour requise »). `firestore.rules` cite encore v10_0/v10_1 : sans effet, à nettoyer à la prochaine publication manuelle.

## Fichier (12.34.0)
- L'écran du raid est dans `guild.js` (plus dans `index.html`). 12.137.0 : table des attaques de l'ancien raid (`RA_ATK`, `raName`, `raList`, `raSafe`) et son fil dans le chat retirés ; `raPub` publie toujours une fiche `ra` vide (efface les vieilles données, règle `memberDoc` inchangée). `calendarWeekKey`/`wkKey` restent dans `index.html`.

## Monument de guilde (5.0, 12.35.0)
- `gldMonFx()` (guild.js) : `dmg` (+5 % au palier 1) multiplie les dégâts envoyés au boss dans `r11After` (avec les talents `raid`, bonus total 30 % au plus, en plus de l'Élixir de force), `nrg` (+1 énergie stockable) dans `r11Energy`, `posture` (+15 %) dans `r11After` (`postureGain`), `core` (+1 Cœur au palier 3) et `gem` (Gemme Rare au palier 5) dans `r11Loot`. 12.131.0 : `heroRaid()` (index.html) ajoute les talents de classe (`raid`, `nrg`, `posture`) et l'Endurance (+1 énergie stockable à 20 et à 40 points).

## Expédition de raid (12.55.0)
- Règles pures dans `raid-dice.js` : `DECK_MAX`, `WAVES`, `waveFoe`, `weakOf`, `WEAK`, `waveStart`, `bossStart` ; `damage` = 0 pour une vague, faiblesse appliquée au boss.
- Client `guild.js` : `r11Go` → `r11DeckOpen` → `r11Start` → `r11Next` / `r11After` / `r11Reward` / `r11Pick` ; état entre deux vagues `S.r11.ex` (run sans carte) ; deck `S.r11.deck`. Guildes seulement (`raid11Card` sans guilde = message). `RaidDice.start` (ancien assaut de 3 tours) reste pour les tests.

## Retrait de l'ancien raid : étude du 2026-12-13 (pas fait)
- `raid-beta.js`, `raid-engine.js`, `raid-tactics.js` (1 203 lignes) déclarent 46 noms globaux, dont 20 servent encore ailleurs : environ 40 appels dans `index.html` (lignes 15168 à 15866 : `raNotif`, écoute `raidBetaWatch`, `raidUiCard`, aperçus d'attaque) et `guild.js` (`raidContext`, `raidState`, `raAvail`, `raDmgOld`, carte du raid de la semaine).
- Ce n'est pas un retrait mécanique : du code vivant passe par ces fonctions, dont la protection de la série de séances (`raidStrikeProtection`, `index.html` vers 15202) et `raidWorkouts` (`guild.js` 138). Il faut d'abord réécrire ces appels, puis retirer les fichiers, leurs tests (`raid-beta-browser`, `raid-engine.test`, `raid-tactics.test`), les entrées de `sw.js`, `scripts/check_syntax.py`, `.github/workflows/verif.yml` et les règles `firestore.rules` v10.
- À faire dans une version à part, avec les suites navigateur complètes.


## 12.157.0
- `r11Prev()` : lit une fois le document de la semaine passée si le joueur y est parti en expédition et n'a pas reçu de butin (`S.r11.pv` = déjà vérifié). Boss mort avec une expédition en cours : bouton « Finir l'expédition ».
