# Compagnon / familier (buddy)

Code : `src/js/compagnon/`, `src/css/compagnon/` et les fichiers JS listés dans `src/domaines.json`. Dans ce texte, « `index.html` : … » veut dire « dans `src/` » (`node scripts/build.js --ou nom`). Audit, dépannage : `.claude/audits/compagnon.md`.

## État : Bêta, Phase 4 faite
Les changements récents, du plus neuf au plus vieux (garder 8 lignes au plus, le reste est dans `.claude/journal.md`) :
- 27 déc. 2026 : **la Garde du Refuge** (mode test, bouton « Jouer à la Garde du Refuge » de `labOpen`). Demande du propriétaire : un nouveau jeu parce que ses amis se perdent dans le poker du Puits ; modèle = défense par fusion (grille 5 × 3, chemin en U, invoquer au hasard, fusionner deux pareils, renforcer une espèce), unités = les familiers, talents = des Runes par paliers (niveau 10, 20, 30 du familier). Raison de l'abandon du Bastion du 24 déc. : « vraiment laid et sans âme » : ici tout part de ses images (familiers `fam/`, monstres `assets/dungeon/`, pré de nuit du Village). Règles : `garde-engine.js` (`Garde`, pur, graine) ; écran : `garde-ui.js` (`GardeUI.open()`), style `src/css/compagnon/garde.css`. Essai (2e passe, même jour, « fais le meilleur que tu puisses ») : 8 familiers, le joueur en choisit 5 (`st.deck`, `Garde.okDeck`, gardé dans `localStorage` `.deck`) : Renuit, Follet, Mousselin, Épavine, Reliquaire + Suiron (poison), Phalène (ses voisins frappent plus fort), Rouillard (étourdit) ; palier 1 ouvert à tous (16 Runes) ; à l'écran : élan vers la cible, halo par sorte de monstre, barre de vie du boss en haut, compte des monstres restants, ralenti à la mort du boss, vibrations (`haptic`). Simulation du robot (24 graines) : médiane vague 10 sans Rune, 12 avec ; halo, cendre et enclume pèsent peu, à régler après l'essai du propriétaire. 3e passe : ses 7 images (`assets/garde/` : dalles du plateau, terre du chemin, portail, porte, monstre rond, rapide, cuirassé) remplacent le décor dessiné par le code et les monstres ordinaires ; les boss gardent leurs images du Puits. 4e passe (28 déc., après l'analyse complète `.claude/rush-royale-analyse.md`, demandée par le propriétaire) : chaque familier a une RÈGLE (`Garde.rule`) : Renuit +1 cible par Renuit voisin, Follet plus vite sans Follet voisin, Mousselin se greffe (fusion avec n'importe qui du même rang, l'autre garde son espèce), Épavine + dégâts selon le total des rangs, Reliquaire rend des Éclats à la fusion, Suiron poison doublé à 1, 3 ou 5, Rouillard change de place (`Garde.swap`, seul moyen de choisir une position) ; boss contrés par un geste : endormi = un toucher (`Garde.wake`), Seigneur de braise (vague 15) vise une case 3,5 s (`st.met`), Léviathan (vague 20) marque 3 familiers 3 s avant de les changer (`u.mark`). Musique : `RogueMusic`. 6e passe (28 déc.) : **20 familiers**. Les six nouveaux (images du propriétaire, 10 chacune dans `fam/` : `infusette`, `vitrelle`, `filandre`, `cirelle`, `plumencre`, `tictac` ; `c` = image ouverte avec la zone des yeux prise dans la version fermée) ne sont PAS encore dans `COMP` : ils vivent dans `NEWF` de `garde-ui.js` (ids `herisson`, `chauve`, `araignee`, `salamandre`, `corbeau`, `souris`). Décidé par le propriétaire : ce seront de vrais familiers partout (reste à faire AVEC lui : comment on les obtient, classe liée, `COMP_SL`, `pup`, voix `fam/voix`, profils de raid). Règles : Infusette flaques sur le chemin (`st.pools`), Vitrelle pair / impair, Filandre renvoie au départ, Cirelle monte sur la même cible, Plumencre tache (+25 % pour tous, `inkT`), Tictac arrête le temps (`st.stopAt`). Son goût confirmé pour les images : joindre une planche de ses familiers comme référence, un familier par prompt avec ses 10 images, stades sobres (un détail de plus par stade, ni armure ni cape). Il veut 20 autres familiers ensuite. 5e passe (28 déc.) : 14 familiers (tous ceux déjà dessinés) : Mange-Rouille mange un familier de rang égal ou plus petit (`Garde.eat`), Racinier pousse tant qu'on ne le déplace pas, Méduse achève sous 18 %, Larve grossit à chaque fusion de la partie (`st.merges`), Lutin devient la copie d'un familier de son rang, Globelin frappe tout le monde dès 6 monstres ; Lutin et Globelin (secrets) ne s'affichent qu'à qui les possède (`SECRET` dans `garde-ui.js`). Décision du propriétaire : viser 20 familiers, les 6 nouveaux seront de VRAIS familiers de toute l'appli (œuf, fiche), 10 images chacun ; prompt donné : `.claude/garde-familiers-prompt.txt` (Carillon, Plumencre, Infusette, Vitrelle, Filandre, Cirelle) ; à faire à la réception : `COMP`, `COMP_SL`, `pup` (yeux), œufs, règles. Suite voulue par le propriétaire : d'autres familiers à règle ; puis héros à pouvoir, Runes qui changent la règle, fantôme d'un ami, paliers 2 et 3 montrés fermés ; rien dans `S`, record et Runes dans `localStorage` « runelift-garde ». À décider avec lui après l'essai : collection (3 prêtés, 11 à trouver), paliers liés au vrai niveau, duel contre le fantôme d'un ami (partie enregistrée rejouée en haut), image de plateau à lui.
- 26 déc. 2026 : Tisonnier → **Renuit** (id `panda`, renard de nuit, `fam/renuit-*`) et Gargouille → **Épavine** (id `lion`, pieuvre qui change de maison à chaque âge, `fam/epavine-*`), choix du propriétaire (les anciens « faisaient trop IA »). Mêmes ids, mêmes rôles, mêmes caractères, voix réécrites. Goût du propriétaire pour la suite : une petite bête bizarre qui porte sa maison (Globelin, Rouillard), pas de golem, démon, objet posé sur la tête ni animal noble. Image `c` = l'image ouverte, avec seulement la zone des yeux prise dans la version fermée. La queue du Renuit bouge (`tail`, `ts`).
- 25 déc. 2026 : le décor de l'Expédition suit la saison (remarque du propriétaire). `encVillage` (`src/js/compagnon/expedition.js`) compose le Village du joueur avec les images de la carte : fond du thème (`Village.theme`, `Village.THEMES`), puis un calque par bâtiment construit, à son niveau (`Village.ORDER`, `Village.lv`, `Village.BOX`, `Village.MAN`). Cadrage en CSS (`envm`, `--ex`, `--ey`, `enclos.css`) : le Refuge au départ, la Forge quand le familier est parti. L'ancienne image fixe de l'accueil ne sert plus que de secours.
- 12.256.0 : au combat le familier est la Parade, qui rend des PV selon son éveil (`famPuits`)
- 12.208.0 : voix des familiers (`fam-voice.js`, phrases dans `fam/voix/`, source `scripts/voix/*.txt` + `node scripts/build_voix.js`) : 13 caractères, ~196 phrases chacun par moment et stade, anti-répétition (`rl-fv`), voix tapée propre à chacun, légende sur la fiche et au choix ; Donjon, raid et Refuge = version 2 à faire
- 12.106.0 : remise à zéro des familiers normaux pour tous (une fois, `S.comp.rz` ; secrets gardés ; le suivant reprend niveau, éveil et cœurs du meilleur, `S.comp.carry`), œuf mystère = 4 préférés puis un au hasard (`compChoose`, `compHatch`), aussi pour les nouveaux joueurs
- 12.38.0 : créatures de Sombreval (images `fam/`, noms, yeux, œuf par créature)
- 12.33.0 : `S.familiars` seule source (éveil, plafonds 10/20/30, rituel au Refuge, compétences propres, forme dorée = œuf)

## Points d'entrée (ancien index)
- `index.html` : `COMP`, `compOn`, `compSt`, `compPic` ; images `fam/` ; voix et caractère : `fam-voice.js` (`FamVoice`), phrases `fam/voix/*.json` faites par `node scripts/build_voix.js` depuis `scripts/voix/*.txt` (12.208.0)

## 12.127.0 : audit du 15 décembre
- Dossier `comp/` (ancien art) supprimé ; `compPic` sans repli `comp/`, `compSrc` renvoie l'image fixe ; humeur triste = icône goutte.

## Fichiers clés
- `index.html` « Compagnon : un œuf, puis la créature que TU choisis » : espèces `COMP`, état `compSt()`, `compOn()`.
- `index.html` « Lien avec le compagnon (cœurs) » : 10 cœurs par jour au plus, jamais de baisse.
- `index.html` « Marionnette » : animation WebGL d'une image fixe (`PUP_VS`, `PUP_EYES`).
- `index.html` « Easter egg (9.205) : un fantôme perdu… » : `ghostStart()`, `GH_VIEWS` (depuis 12.38.0 : une petite méduse de braise perdue).
- Répliques : `fam-voice.js` + `fam/voix/` depuis 12.208.0 (voir « Voix des familiers ») ; `COMP_VOICE` reste en secours et pour la fin de run du Donjon. Images (Phase 6, 12.38.0) : `fam/<p>-<1|2|3>[c|s].webp` (c = yeux fermés, s = endormi) et `fam/<p>-oeuf.webp`, `fam/oeuf.webp` (Œuf mystérieux), via `compPic(sp, stade, suf)` et `compEgg(sp)` ; `p` = préfixe dans `COMP` (les ids restent panda, rhino… pour les sauvegardes). Créatures : panda = Renuit, rhino = Rouillard, renard = Follet, axolotl = Mousselin, lion = Épavine, pegase = Phalène de cendre, sanglier = Mange-Rouille, panthere = Suiron, ours = Racinier, tortue = Reliquaire, fantome = Méduse de braise (secret), parasite = Larve de rouille (secret). Anciennes images `comp/` à retirer.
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

## Voix des familiers (12.208.0, choix du propriétaire, doc « Familiers de Runelift : personnalités et répliques »)
- `fam-voice.js` (`FamVoice`, chargé avant `index.html`) : `FICHES` (trait, légende, consignes du Coach, fait par le script), `VO` (voix : hauteur, timbre du son `talk` de `rogue-sfx.js` 0 à 6, vitesse d'écriture), `pool`/`pickFrom` (purs, testés), `line(moment)`, `say(moment)` (bulle `.cprx` en bas au-dessus de `wobFree`, `top` pour les lecteurs plein écran, rien si `#medbox`), `fin(moment)` (phrase écrite dans un écran de fin, `bare` = seulement le `<q class="fvq">`), `stillHtml` (déjà écrite, sans son), `typeIn` (lettre par lettre, voix une lettre sur trois, `S.settings.coachVoice`), `persona` (pour `coachPerTxt`), `warm` (au démarrage).
- Phrases : `fam/voix/<préfixe>.json`, faites par `node scripts/build_voix.js` depuis `scripts/voix/<préfixe>.txt` (format en tête du script ; `[moment 1|2|3]` = stade bébé/jeune/adulte ; trous `{seances}` `{jours}` `{ex}`) ; ne jamais modifier les JSON à la main. Chargées à la demande pour le familier actif ; repli sur `COMP_VOICE` tant que le fichier n'est pas arrivé.
- Anti-répétition : `localStorage` `rl-fv` (empreinte des phrases dites par familier et moment) ; une phrase revient seulement après toutes les autres du moment ; jamais deux fois de suite.
- Moments branchés : muscu `compReact(pr, ex, warm)` (`start`/`back`/`night`/`morn` à la 1re série, `set` une sur trois et 20 s au plus, `last`, `pr`), repos `compLineNow` (tirée seulement quand le grand minuteur s'ouvre, écrite dans `#btcq`), bilan de `finishWorkout` (`end`, `big` = volume 30 % au-dessus des 5 dernières, `cd_end` si tout est cardio), cardio `clStart` (`cd_start`), `clTick` (`cd_mid` à 10 min, `c.fvm`), `cdpNext` (`cd_step` une étape sur deux), `cvSave` et fin des intervalles (`cd_end`), étirements `stStart` (`st_start`, bulle en haut sans son) et `stFinish` (`st_end`), méditation `medStart` (`medp.fvp` = `med_pre` déjà écrit pendant la préparation) et `medFinish` (`med_end` sans son, après la cloche) : rien pendant la méditation.
- Légende : `compInfo` (trait `.cpftrait` + `loreBtn('lore-f')`), `compChoose` (détail `.cpchd` du familier touché), action `lore-f` → `loreModal`.
- Version 2 à faire : moments `dj_*`, `rd_*`, `pet`, `evo_pre`, `evo_post`, `hatch`, `rename`, `pen` (déjà acceptés par le script).
- Tests : `tests/fam-voice.test.js` (sources à jour, 14 fiches, assez de phrases par stade, trous, anti-répétition), `tests/fam-voice-browser.js`.

## Lutin des poussières (12.125.0)
- 3e familier secret (`COMP.lutin`, `egg: 1`, `ok: 0`, images `fam/lutin-*.webp`, sans `pup` : pas de marionnette ni de clignement), trouvé au grenier de la Maison (voir `village.md`). Voix `COMP_VOICE.lutin`, pouvoir au Donjon `FAM_SKILL.lutin` (soin, +3 % de soins). Gardé par la remise à zéro comme les autres secrets.
- **12.256.0** : au combat (Puits des Runes) le familier actif est la Parade ; elle rend (2 + 2 × stade) PV, plus l'Esprit du héros (`famPuits(sp)`, `puitsHero().ph`). Les compétences de dés (`RuneliftV2.famSkill`, `famCombat`) ne sont plus montrées ni lues.

## Globelin (secret de Noël, 25 déc. 2026)
- `COMP.globelin` (`egg: 1`, `ok: 0`, images `fam/globelin-*.webp`, voix `scripts/voix/globelin.txt`). Règle dans `src/js/compagnon/familier-noel.js` : toute activité datée d'un 25 décembre (dès 2026, `NOEL_AN`) dans `S.history`, `S.stretchLog` ou `S.medLog`, en mode Aventure. Vérifié à l'ouverture et après `actGrant`. Aucun champ gardé à part `S.comp.own.globelin`. Secret : jamais dans les Nouveautés.
- Ses yeux fermés sont l'image éveillée avec seulement les paupières collées (pas de tremblement au clignement). L'œuf vient de sa boule à neige.
- Test : `tests/noel-browser.js`. L’œuf ne s’ouvre pas tout seul dans un navigateur de test (`noelAuto`) : le test appelle `noelVoir()`.

## Niveau partagé, amitié et Refuge en scènes (25 déc. 2026) : remplace les anciennes règles de cœurs et de niveau plus haut
- **Niveau et éveil partagés** par tous les familiers possédés : `famSync` (runelift-v2.js) donne à chacun la meilleure XP et le meilleur éveil. Un nouveau arrive au même niveau. Le rituel éveille tout le monde. En attendant le rituel, le niveau s'arrête mais l'XP s'accumule (`famOf().bank`).
- **Amitié** propre à chacun : `S.comp.own[k].h` (`amiH`, `amiLv`, `BOND` 20/60/130/250), que du décor : phrases `pet_ami`, lueur, pirouette (ou image `fam/<p>-joie.webp` si `COMP[k].joy`), forme dorée. Les cœurs des séances rentrent tout seuls (+2 XP chacun, `bondAdd`) ; plus de `pd`. Première caresse du jour par familier : +2 cœurs, sans XP (`compCaress`, `own[k].pt`).
- **Force ≠ apparence** : `famForce(sp)` (0 à 3, niveau 30 = 3) sert à la Parade ; `famForm(sp)` (forme affichée). Au niveau maximal, le joueur choisit la forme (`own[k].f`, `famFormSet`). Les cadeaux et potions suivent le niveau (`famHearts`).
- **Écrans** : `src/js/compagnon/enclos.js` et `src/css/compagnon/enclos.css` : `encView('familiars' | 'hatch' | 'ritual')`, fiche `compInfo`, caresse au doigt (`[data-pet]`, `petStart/Move/End`, `petAuto` pour bouton, clavier et simple toucher). Prix et achats restent dans village.js (`refuge`, `refugeTab`).
- Test : `tests/refuge-browser.js`.
- Expédition et soutien : `src/js/compagnon/expedition.js` (onglet « Expédition » du Refuge), règles dans la fiche `village`.
