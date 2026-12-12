# Runelift : index pour les agents IA

Appli de musculation + jeu de rôle (PWA statique, GitHub Pages). Tout l'écran principal est dans `index.html` ; le raid, la guilde (`guild.js`, chargé avant le script principal : rien ne doit y appeler `index.html` au chargement) et le donjon roguelite ont leurs propres fichiers JS à la racine.
Aucun domaine n'a son dossier : les fiches sont dans `.claude/modules/`.

## Règles de travail automatiques (sans que le propriétaire le demande)
1. **Avant de coder** : lis `STATUS.md`, puis seulement la fiche du domaine touché (pas les autres).
2. **Règle permanente : à chaque modification ou déploiement, mets toujours à jour `STATUS.md` avant de conclure, sans attendre qu'on le demande** (version, ligne du domaine, En cours, Prochaines étapes), et inclus-le dans le même commit. Remplace les vieilles infos : le fichier reste sous 80 lignes.
3. **Si tu ajoutes, changes ou retires un lien entre deux domaines** (pont, donnée partagée, récompense croisée) **ou les fichiers clés d'un module** : mets à jour « Ponts transversaux » ci-dessous et les fiches concernées avant de clore ta réponse.

## Règles du projet (détail : `REPRISE.md`, section 2)
- Réponds au propriétaire **en français**. Lis `REPRISE.md` avant une première intervention.
- Changements ciblés dans `index.html`, jamais de réécriture complète. Jamais de commentaire `//` en milieu de ligne : `/* */`.
- Tout texte affiché passe par `T('français', 'anglais')` (`t()` dans `rogue-ui.js`). Anglais naturel.
- Pas d'émoji ni d'icône dessinée à la main dans l'interface (icônes Lucide : `index.html` « Icônes », jeu `P` de `rogue-ui.js`).
- Jamais de secret, jeton, clé ni courriel privé dans le dépôt (il est public). Contact public : runelift.app@gmail.com.
- Firebase reste sur le plan Spark : pas de lecture en boucle, penser à des milliers d'utilisateurs.
- Version publiable : `runelift-config.js` + entrée `CHANGELOG` (fr et en) dans `index.html` + `version.json` + ligne au Journal de `REPRISE.md`.
- Branche `android` : seulement si c'est demandé.

## Domaines
| Domaine | Point d'entrée | Fiche |
|---|---|---|
| Musculation (séances, routines) | `index.html` : `vTrain`, `vWorkout`, `startWorkout`, `finishWorkout` | `.claude/modules/musculation.md` |
| Bibliothèque d'exercices | `exos.js`, `exos-fr.json`, `exos-en.json`, `rd/` | `.claude/modules/exercices.md` |
| Étirements, minuteurs, chrono, méditation | `index.html` : `vStretch`, `vStPlay`, `vTimers`, `vMed` | `.claude/modules/etirements-minuteurs.md` |
| Cardio et santé | `index.html` : `vCardio`, `vCLive`, Health Connect | `.claude/modules/cardio-sante.md` |
| Nutrition et corps | `index.html` : `nutriPlan`, `nutriCard`, `vBody` | `.claude/modules/nutrition-corps.md` |
| Progrès et statistiques | `index.html` : `vStats`, `vHistory`, `vRecovery`, `vMuscleRanks` | `.claude/modules/progres-stats.md` |
| Assistant IA et programmes | `index.html` : « Assistant IA », « Format texte », `PROGRAMS` | `.claude/modules/assistant-ia.md` |
| Profil, paramètres, langue, accueil | `index.html` : `vProfile`, `vSettings`, `T`, `applyLang` | `.claude/modules/profil-reglages.md` |
| Sauvegarde et synchro | `index.html` : `save`, `saveLocal`, Firebase, Drive, Gist | `.claude/modules/sauvegarde-sync.md` |
| Social (amis, fil, défis, ligues) | `index.html` : `vFriends`, `vWorld`, `vGLeague` | `.claude/modules/social-amis.md` |
| Notifications, Android, montre | `sw.js`, `scripts/fcm_send.py`, branche `android` | `.claude/modules/notifications-android.md` |
| Héros et progression | `index.html` : `hunter`, `clsCur`, `attrOpen`, `vGHero` ; équipement : `gear.js` (`Gear.open`, `Gear.sheet`), règles dans `runelift-v2.js` | `.claude/modules/heros-progression.md` |
| Économie (Or, coffres, marchand) | `index.html` : `goldAdd`, `giveGold`, `chestFill`, `shopWeek` | `.claude/modules/economie-boutique.md` |
| Compagnon / familier (buddy) | `index.html` : `COMP`, `compOn`, `compSt`, `compPic` ; images `fam/` | `.claude/modules/compagnon.md` |
| Guilde (guildes, chat, classement) | `guild.js` : `vGuild`, `vGGuild`, `vGChat`, `gldSync`, `gldBody(part)` ; affichée dans le Monument du Village (`interiors.js`, `village.js` `monument()`) | `.claude/modules/guilde.md` |
| Raid de guilde | 5.1 : `raid-dice.js` (règles pures) ; client et écran dans `guild.js` (`raid11Card`, `r11Go`, `r11Submit`, `vGRaid`) ; assaut joué par `RogueUI.raidStart` ; ancien raid `raid-engine.js`, `raid-tactics.js`, `raid-beta.js` (neutralisé en 5.2 : `raidContext` nul ; code à retirer à la passe fiabilité) | `.claude/modules/raid.md` |
| Donjon roguelite (Runes, dés) | `rogue-engine.js`, `rogue-ui.js` (`RogueUI.open`) | `.claude/modules/donjon-roguelite.md` |
| Village (Runelift 2.0) | `village.js` (`Village.view`, `vl-…`), intérieurs `interiors.js` (`VIEWS.vint`, `POSTS`, `in-…`, scènes `assets/village/interiors/manifest.json`), règles dans `runelift-v2.js` ; `assets/village/layers/` (calques + `manifest.json`) ; images attendues : `assets/ASSETS.md` | `.claude/modules/village.md` |
| Jeu hebdo et lore | `index.html` : `weekDungeon`, « Boss du mois », `vGQuests`, `vBestiary` | `.claude/modules/jeu-hebdo-lore.md` |
| Infra, tests, site vitrine | `runelift-config.js`, `runelift-v2.js`, `.github/workflows/`, `tests/`, `runelift.html` | `.claude/modules/infra-tests.md` |

## Ponts transversaux
- **État global `S`** (`index.html`, « État ») : un seul objet, stocké dans le navigateur. Clés principales : `settings`, `routines`, `stretchLog`, `medLog`, `folders`, `history`, `active`, `body`, `chests`, `guild`, `cloud`, `rogue`, et le modèle v2 (Runelift 2.0) : `mats`, `village`, `inv`, `familiars`, `act`. Tout module lit et écrit `S`, puis appelle `save()`.
- **Navigation commune** : `VIEWS`, `go()`, `setRoot()`, `render()`, boutons `data-act` → `onClickAct`. Le donjon a sa propre boucle (`data-rg` dans `rogue-ui.js`).
- **Village = centre du jeu (12.40.0)** : plus d'onglet Guilde ; la carte est fixe (12.46.0, pas de défilement) ; `vGuild()` (statut, Donjon, raid, guilde, quêtes, familier, classement, collection) = vue `guild` « Aventure », ouverte par le bouton épées de l'en-tête du Village ; `setRoot('guild')` = pile Village > Aventure ; `onGV()` = vue Guilde ou Village. Héros et familier retirés de la carte en 12.45.2 (`heroTok`, `famTok` gardés, non appelés) ; Maison : Miroir (`heroMirror` : classe, look, teint), Table des talents (`attrOpen`), Journal (`ghero`). **Guilde = Monument (12.41.0)** : postes `altar` (raid aux dés), `war` (membres, rôles, classement), `supply` (Cœurs, paliers du Monument de guilde), `board` (chat, pastille `gcUnread`), `stele` (règles, saison, gestion) ; contenu tiré de `guild.js` (`raid11Card`, `gldBody(part)`, `glbBody`) sans y toucher la logique ; sous la carte, `gMonSum` y mène. Scènes d'intérieur : `assets/village/interiors/manifest.json` (lu par `interiors.js` : `s`, `pos`, et pour une scène large `ar`, `start`, `zone`, `glow` ; Monument en place depuis 12.42.0, les 7 autres intérieurs depuis 12.43.0) ; liste de tous les emplacements d'images : `assets/ASSETS.md`.
- **`GAME()`** : vrai si le mode « Carnet + Aventure » est actif. Sans lui, aucun module de jeu ne doit s'afficher ni payer.
- **Modèle v2** (`runelift-v2.js`, appelé par `migrate()` → `migrateToV2()`) : `S.mats` (`ore` = éclats de forge, `wood`, `herb`, `raidCore`, `soulStone` = Pierres d'âme), `S.village` (7 bâtiments, niveaux 0 à 5), `S.inv` (objets du sac à plat + `weapons`, `armors`, `rings`, `equipped`, `presets`), `S.familiars` (seule source depuis la Phase 4 : `list[id] = {xp, ev}`, éveil par rituel au Refuge ; `S.comp` garde l'espèce, le nom, le familier actif et les cœurs d'affection).
- **Activité → jeu** (`actGrant`, règles dans `RuneliftV2.actReward`) : Muscu (`finishWorkout`), Cardio (`finishWorkout`, `cvSave`, `hcxAdd` du jour), Étirements (`stFinish`, `stfLog`) et Méditation (`medFinish`) donnent matériaux et XP du familier ; spécialités : Muscu `ore`, Cardio `wood`, Étirements et Méditation `herb` (+ 30 XP, 5 Or, 1 Clé ; 2 par jour chacun).
- **Séance → jeu** (`finishWorkout`) : XP du héros, coffre de séance (`chestFill`), énergie et butin du raid, cœurs du compagnon, éclats de Forge, quêtes, et 1 Clé de donjon (`rogueKey(session)`, séance de 3 séries ou plus).
- **Fiche du héros → donjon** : `sheet()` dans `rogue-ui.js` lit niveau (`hunter`), attributs (3.6 : puissance = attribut de l'arme, `RuneliftV2.powerOf`/`WSCALE` ; Agilité → esquive ; 3.7 : talents de combat `S.attr.ct` via `ctFx` et titre `combatTitle()` ajoutés à `gearFx` par `addFx`), arme équipée (type, rareté, effets : `brk`, `firstCrit`, `wpPoison`, Parade), armure, anneau et familier (Phase 4 : `RuneliftV2.famCombat` → action `kind`, puissance `famPow`, passif ajouté par `addFx`) ; `todayBonuses()` lit les séances du jour (record, cardio, séries lourdes).
- **Donjon → appli** : fin de run = Or (`payout` puis `giveGold('rogue', …)`) ; le Défi du jour publie `S.rogue.daily` dans la fiche de guilde (`gldSync`, champ `dj`).
- **Village** (`village.js`, règles `RuneliftV2.fx`, `buildCheck`) : construire paie `S.gold` + `S.mats` (+ Cœurs de raid aux niv. 4-5) ; effets : Forge → plafond et coût Or des armes (`fgCap`, `fgUp`), Donjon ← équipement, Runes, bénédiction, potion (`gearFx` dans `sheet()`, `S.inv.dsoin`, `payMul`), activités ← Refuge et bénédictions (`actBoost`), raid → Cœurs de raid (`raLoot`, bonus du Monument).
- **Équipement (Phase 3)** (`gear.js`, règles `RuneliftV2` : `RAR`, `WTYPE`, `itemFx`, `rollItem`, `LOOT`) : armes dans `S.inv.weapons[id]` (avec `t` ; `starter` = arme de départ), armures et anneaux dans `S.inv.armors|rings[id]` (`r` rareté, `il` niveau d'objet, `lv` +0 à +10). Catalogue (3.1) : modèle `m` (`MODELS`, poids et effet propre), enchantements `en`, emplacements de Gemme `gs` (`gemSlots`), effet légendaire `u` (`LEGEND`) ; malédiction `cu` (`CURSE`, 3.2 : butin du Donjon et du raid, rituel et purification au Sanctuaire, malus négatifs bornés dans `playerStats`) ; leviers du Donjon `roll1`, `cdm`, `shield0` (`playerStats`). Charge (3.3) : `RuneliftV2.loadOf(S, Force, Endurance)` → palier `l|b|h|o`, passé par `sheet()` à `playerStats({load})` (`LOAD` du moteur : esquive, Relances, Parade, Posture). Depuis la 3.0 (12.24.0), les records ne sont plus des armes : ce sont des trophées (`vShadows`, `shadowArmy`), sans effet de combat (`migrateArsenal`, drapeau `S.v2.p30`). Gemmes = anciennes Runes d'arme (clés internes `runes`, `rune_<id>`) ; depuis 3.4 avec rareté (`gemKey` : « crit » ou « crit_3 », `gemParse`), butin `Gear.giveGem` (Donjon, raid), Huile de sertissage `inv.soil` (Alchimiste). Butin : fin de run du Donjon (`Gear.dungeon` dans `endRun`), raid vaincu (`Gear.raid` dans `raLoot`), Forge (fabrication, boutique `S.fshop` : armes et armures), Atelier (Vitrine `S.ashop` : anneaux et Gemmes), Barnabé (Pièce rare `S.bshop`), coffres de séance (1 sur 8 : `chestRoll` marque `gi`, objet tiré à l'ouverture, `c.gear`). `eqCur()` rend aussi une arme de butin (raid : `bon` ; Donjon : `sheet()` lit `gearFx` et `atkOf`). Revente en Or, recyclage en matériaux (Forge niv. 2+).
- **Activité → raid** : l'attaque « Méditation » lit `S.medLog`, `S.stretchLog` et `S.history` du jour (`RuneliftV2.activeToday`).
- **Guilde v2 (5.0)** (`guild.js`, bloc pur `GuildRules`) : rôles depuis le document de guilde (`owner` = Chef, `of` = Officiers, `op` ouverte, `acc` demandes acceptées, `pin`), demandes `guilds/{gid}/req/{uid}` ; Monument de guilde = moyenne du champ `mo` des fiches de membre (niveau du Monument du Village, publié par `gldSync`) → `gldMonFx()` lu par `attrB.dmg` (dégâts au raid) et `raLoot` (Cœur, Gemme Rare) ; `nrg` et `posture` réservés au raid aux dés (5.1, 5.2). Actions `gv-…` → `gldAct`. Règles : `guildShape`, `officerEdit`, `heirEdit`, `memberDoc` dans `firestore.rules`.
- **Raid aux 5 dés (5.1)** (`raid-dice.js`, client `guild.js` « Phase 5.1 ») : énergie = séances de la semaine (`S.history`, `prCounts`, `RaidDice.energyOf` ; cardio seul via `cmin` depuis 12.37.1) moins les assauts `S.r11.sp`, plafond 6 + Monument de guilde (`gldMonFx().nrg`) ; assaut = combat du Donjon de 3 tours (`RaidDice.start` avec `RogueUI._sheet()`, `RogueUI.raidStart` met la run du Donjon de côté dans `S.rogue.raidStash`, `raidEnd` la rend) ; dégâts envoyés en 1 transaction sur `guilds/{gid}/raid11/{semaine}` (règle `raid11Ok`), sinon `S.r11.solo` ; boss vaincu → `r11Loot` (Or, Cœurs + Monument, Pierre d'âme, `Gear.raid`, Gemme du Monument, titres et bannières `S.raidLoot`). 5.2 : Posture partagée (`po`, `bt`, × 1,5 pendant 6 h, Monument `posture` +15 %) et relais (`rl`, posés par `RaidDice.leftOf`, appliqués au départ par `RaidDice.start`) ; Parchemin de raid → `r11Bonus` ; consommables tactiques remboursés (`raidTacRefund`, appelé par `socialCheck`).
- **Héros → raid** (depuis 5.1) : le raid se joue avec la fiche du Donjon (`RogueUI._sheet()`) ; les talents de classe (`raid-talents.js`), pouvoirs de raid des familiers et attaques de classe de l'ancien raid ne s'affichent plus (5.2). `RaidFamiliars.items` sert encore au marchand et aux coffres (consommables filtrés par `raidTacGone`). Règles Firestore à publier à la main dans la console.
- **Une seule monnaie hors donjon** : l'Or (`goldAdd`, `giveGold`). L'XP vient des séances, et des étirements et méditations récompensés (`giveXp('act', …)`). L'Or de run du donjon est séparé. Les matériaux ne s'achètent pas.
- **Sauvegarde** : `S` entier part dans la sauvegarde Firebase (fusion entre appareils, fenêtre de choix si les deux côtés ont changé la même donnée) ; garder les nouveaux champs petits (journal de run plafonné). Préférences par exercice rangées sous `exerciseKey` (identité du domaine Exercices).
- **Version** : `runelift-config.js` (`APP_VERSION`, `APP_DISPLAY_VERSION`) = `version.json` ; `sw.js` met en cache la liste `FILES` (tout nouveau fichier JS doit y être ajouté, ainsi que dans les `<script src>` et `scripts/check_syntax.py`).
- **Import vidéo (Gemini)** (`index.html` « Routine tirée d'une vidéo YouTube ») : un seul parseur (`vidParse`) pour Étirements (`S.stretches`, `yt` + `ts`) et Musculation (`S.routines`, `vid` + `vt`) ; ouvert depuis Étirements, l'Assistant IA et « Coller » ; lien au bon moment = `ytAt`.
- **Toasts et notifications** (tous les domaines) : `toast()` = retour éphémère d'une action, jamais gardé ; `notice()` = vrai événement (récompense, social, guilde, raid, mise à jour, alerte), aussi gardé dans le centre ; social avec clé : `notifAdd()`.
- **Sons** : le moteur WebAudio de `index.html` (« Sons du jeu ») est réutilisé par `rogue-sfx.js` ; réglage commun `S.settings.sfx`.

## Commandes exactes
```
python3 scripts/check_syntax.py                      # doit afficher « Syntaxe OK » (sortie vide = erreur)
node --test tests/*.test.js                          # tests unitaires
python3 -m http.server 8770                          # serveur local, depuis la racine
node tests/rogue-browser.js http://localhost:8770/   # tests navigateur (Playwright 1.48.2 + Chromium)
#   autres : data-integrity, raid-beta-browser, raid-dice-browser, exercise-identity, ux-browser, guild-chat-browser, workout-polish-browser, workout-sets-browser, en-scan
node scripts/rogue-sim.js 300 --smart [--endless] [--json]   # simulation de runs du donjon
git push origin main                                 # déploiement : GitHub Pages, environ 1 min
gh run list -R gavaliagb-source/carnet-muscu --limit 2       # attendre « Vérification Runelift » et « pages build and deployment »
```
- Pas d'étape de build : le site est servi tel quel. Vérifier ensuite `https://gavaliagb-source.github.io/carnet-muscu/version.json`.
- Côté joueur : fermer et rouvrir l'appli deux fois, version en bas de Réglages. APK à réinstaller seulement si la branche `android` a changé.
- Notifications planifiées : `.github/workflows/push.yml` (lundi et samedi), secret côté GitHub uniquement.
