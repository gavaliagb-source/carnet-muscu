# Musculation (séances et routines)

Code : `src/js/musculation/`, `src/css/musculation/` et les fichiers JS listés dans `src/domaines.json`. Dans ce texte, « `index.html` : … » veut dire « dans `src/` » (`node scripts/build.js --ou nom`). Audit, dépannage : `.claude/audits/musculation.md`.

## État : Stable
Les changements récents, du plus neuf au plus vieux (garder 8 lignes au plus, le reste est dans `.claude/journal.md`) :
- « Trouver ma charge » refait (22 déc., choix du propriétaire) : série test jusqu'au bout sauf à la barre (`flHeavy` : reps restantes 0 à 4+), charge visée au BAS de la plage avec 2 en réserve, cran `flStep`, série test gardée comme échauffement coché (`flKeep`, `ft: 1`) + repos 2 min ; trop léger (> max(15, haut + 5) reps) → `fl-again` ; ajustement des séries suivantes pendant les 2 premières séances de l'exercice (`flAdjust`, appelé par `case 'done'`). Test `tests/charge-browser.js`
- 12.270.0 : glisser à droite pour cocher remet la ligne en place avant le clic (effet au bon endroit)
- 12.269.0 : séance redessinée sur place (`morphTo`), « série faite » environ deux fois plus rapide sur un téléphone d'entrée de gamme
- 12.207.0 : boutons Série et Échauffement pleine largeur
- 12.205.0 : un côté à la fois (`uniOn`, `UNI_RE`, `S.uni[exerciseKey]` = `{on, r}`, série `s.h` = premier côté, `startTimer(sec, side)`)
- 12.201.0 : échauffement arrondi vers le bas, poids du corps (`isBWEx` : moins de reps, lesté = sans lest puis la moitié)
- 12.200.0 : boutons « + Série » et « + Échauffement » (`warm-auto` → `openWarmAuto`), palier d'échauffement `wuInc()` 5 lb / 2,5 kg (aussi `warmRescale`)
- 12.170.0 : règle de progression par exercice (`S.prog`, `S.settings.prog`, `progReady`, menu « Quand augmenter ») et baisse d'environ 10 % après 2 séances sous la plage (`suggestDown`)
- 12.133.0 : tableau des séries de la routine réparé (règle de la barre des étirements limitée à `div.stbl`), aperçu de la séance en touchant une carte de Jour (`dayPv`, action `day-pv`, aussi Étirements, Cardio, Méditation)
- 12.105.0 : l'IA ajoute `IMG:` et `VID:` aux exercices peu connus (`aiMediaTxt`, `exMediaFrom`, `S.exImgUrl`)
- 12.103.0 : historique et résumés aussi par côté (`fmtSet(s, short, n)`)
- 12.101.0 : 4 onglets (Jour, Muscu, Cardio avec Intervalles, Récup avec Étirements et Méditation : `trSeg`, `.trsub`), charge par côté affichée par côté partout dans la séance (total réservé aux stats)
- 12.93.0 : grosse carte Cycle retirée de l'onglet Muscu (calendrier dans l'en-tête Routines), activités masquables dans Jour (`S.settings.dayHide`)
- 12.92.0 : vue Jour (`vDay`, 1er sous-onglet, ouverture de l'appli et de l'onglet Entraînement), ordre Jour/Muscu/Étirements/Cardio/Intervalles/Méditation, « Trouver ma charge » au premier essai (`openFirstLoad`)
- 12.29.1 : « Terminer » ne pose qu'une question (plus d'alternance), `ask()` garde les réponses d'une chaîne
- 12.17.8 : menu d'exercice en lignes « réglage : valeur » (`.xmrow`, une seule ouverte, `xmOpen`), disques `.pltseg` + `.pltcard` (résumé groupé, barre horizontale `.pl2`), Ajouter un exercice (`.pksearch`, filtres sur 2-3 rangées, vignettes 52 px)
- 12.17.6 : séance active refaite (carte `.wxh`, note + total par côté, suggestion `.sug2`, `.wofoot`, Focus avec miniatures `f-go`, menu `#exmenu` Actions / Réglages, disques et échauffement avec ×, paysage `foldAct`)
- 12.17.5 : même en-tête « Entraînement » + cloche sur les 5 sous-onglets (titre via `TR_SUB`, aussi au glissement)
- 12.17.4 : feuilles plein écran (`modal({fs})`) sous la barre d'état (`--sat`)
- 12.17.1 : onglet Muscu refait (Forme du jour sur 1 ligne après la séance, carte Cycle ⚙ Horaire / Démarrer / 7 jours, Séance IA + Séance vide, « + Nouvelle » et •••, cartes de routine, Mon horaire et Assistant IA plein écran, menus en sections, Coller avec focus, séance générée sans cardio, titres sans serif)
- 12.16.3 : convertisseur lb ↔ kg, le curseur ne change plus de case en pleine saisie
- 12.15.9 : glisser à gauche s'arrête sur « Supprimer », toucher pour supprimer
- 12.15.8 : suppression d'une série en glissant à gauche (façon Hevy), un seul bouton « Ajouter une série », échauffement auto dans le menu ⋯
- 12.14.5 : routine importée d'une vidéo (Gemini), bouton vidéo au bon moment dans la routine et la séance
- 12.14.3 : échauffements, compteurs, convertisseur lb ↔ kg

## Points d'entrée (ancien index)
- `index.html` : `vTrain`, `vWorkout`, `startWorkout`, `finishWorkout`

## 12.170.0 : règle de progression
- `suggestFor` : `progReady(nom, séries, haut)` selon `progOf(nom)` (`all`, `first`, `rir`, `off` ; `S.prog[exerciseKey]`, sinon `S.settings.prog`) ; sinon `suggestDown` (1re série sous le bas de la plage 2 séances de suite, même charge, sans progrès → environ −10 %, `sg.down`). Actions `prog-set`, `prog-all`. Test : `tests/exos-plus-browser.js`.

## 12.127.0 : audit du 15 décembre
- Onglet Muscu allégé : plus de carte Guilde (elle est dans Jour) ni de Lune de chance (dans l'Aventure). Jour : une seule carte « Planifie ta semaine » (`.dyplan`) tant que rien n'est planifié.

Cœur de l'appli : carnet de séances façon Hevy. Tout est dans `index.html`.

## Fichiers clés
- `index.html` « Séance » : séance en cours (`S.active`), séries, charges, RPE ; ajout `setCtl` (un seul bouton « Ajouter une série »), suppression en glissant à gauche (`.swrap` / `.swdel`, action `sw-del`, geste dans « Événements ») ; convertisseur lb ↔ kg `openConv`, `convTo` (`e.mach` = charge de la machine dans l'autre unité ; curseur placé dans l'autre case après 50 ms seulement si aucune case n'est déjà active).
- `index.html` « Échauffement automatique » : `openWarmAuto`, et `warmRef` / `warmRescale` (échauffements qui suivent la charge de travail, appelés par `apply-sug` et `conv-apply`).
- `index.html` « Onglet Entraînement », « Page d'une routine », « Éditeur visuel de routine », « Dossiers » : routines (`S.routines`, `S.folders`).
- `index.html` « Minuteur », « Bip de fin de repos et écran allumé », « Chrono plein écran » : repos entre séries.
- `index.html` « Séance du jour générée selon la récupération », « Séance express », « Semaine de récupération (deload) ».
- `index.html` « Douleurs et blessures » : zones sensibles prises en compte pendant la séance.
- `index.html` « Calculateur de disques », « Superset avec n'importe quel exercice », « Mode focus pendant la séance », « Mode écran déplié ».
- Exercice de routine importé d'une vidéo : `vid` (lien) + `vt` (début en secondes), copiés dans `S.active` via `target` ; bouton `vidBtn` sur la page de la routine et dans la séance (`.wvid`). Gardés quand un texte collé met la routine à jour. Création : `vidToRoutine` (`etirements.md`).
- `index.html` « Éditeur de séance passée », « Fin de séance : mettre la routine à jour? », « Séances passées → routines dans un dossier ».

- Accueil et feuilles (12.17.1) : `todayCard` (carte Cycle / Ma semaine, `wsh` = nom court du bandeau), `formeCard` (ligne `.fline` une fois la séance faite, carte complète sinon), `.qact` (Séance IA, Séance vide), `.rt-h` (`tr-new` → `openTrNew`, `train-more`), `routineCard` (`.rc2`). Gabarit des feuilles : `modal(html, {fs: true})` = plein écran opaque (`.fsh` en-tête, `.sbd` corps qui défile, `.sft` pied fixe) ; `shHead`, `mSec`, `mItem` pour les menus en sections (`openRoutineMenu`, `openRoutineAi`, `openFolderMenu`, `openAiMenu` + `openAiSub`). `openPaste` : focus du champ, `paste-clr`. `genBuild` écarte le cardio.
- Séance active 12.17.6 (`vWorkout`) : en-tête de carte `.wxh` (miniature, nom sur 2 lignes max, cible et repos `.wxs`, •••), ligne `.wxn` (note + « Par côté (= total) »), suggestion `.sug2` (Appliquer et incrément sur une ligne), bas `.wofoot` + `.wospace` (place du bandeau Repos). `vFocus` : nom complet, `.ftot`, miniatures `.fstrip` (action `f-go`). `openExMenu` (`#exmenu`, `.xmgrid` / `.xmset` / `.xmfoot` ; 12.17.8 : Réglages en `<details class="xmrow" data-xm>` « réglage : valeur », une seule ouverte gardée dans `xmOpen`, résumé `.xmv` mis à jour par `inc-set`, `data-exrest`, `data-exnote`), `openPlates` (`#plates` ; `.pltseg`, `renderPlates` → `.pltcard` = `.pltsum` groupé + `.pltviz2` barre horizontale), `openWarmAuto` (`#warmsheet`), `openPicker` (`.pksearch` avec loupe, `.pkchips` qui passent à la ligne, `.pkrow` vignettes 52 px). Paysage (`foldSide`) : `foldAct` = panneau Prochaine série (−/+ charge et reps, Valider), puis miniatures et `.fdadd` ; hauteur réelle de l'en-tête et de la barre du bas (`--hdh`, `--navh`). Chrono plein écran `bigTimerOpen` : barre de 4 px, taille réduite en paysage.

## Points d'entrée
- Vues : `vTrain`, `vRoutines`, `vRoutineDetail`, `vRoutineEditor`, `vWorkout`, `vFocus`.
- Actions : `startWorkout`, `finishWorkout` (clôture, records, récompenses), boutons `data-act` → `onClickAct`.
- État : `S.active` (séance en cours), `S.history` (séances faites), `S.settings` (unité, repos, RPE).

## Dépendances
- Exercices : `exercices.md` (noms, alias, illustrations).
- Progrès : `S.history` nourrit stats, records, récupération (`progres.md`).
- Jeu : `finishWorkout` paie XP, coffre, énergie de raid, Clé de donjon (voir « Ponts transversaux » de `CLAUDE.md`).
- Montre et écran verrouillé : `android.md`.

## Tests
- `tests/seance-morph-browser.js` (12.269.0 : séance mise à jour sur place identique à un écran neuf, miniatures, saisie en cours).
- `tests/seance-browser.js` (séance active en portrait 360/390 et en paysage 844/800).
- `tests/muscu-browser.js` (accueil, cartes, Mon horaire, Assistant IA, menus, Coller, séance générée, éditeur vide ; 360 et 390 px).
- `tests/workout-polish.test.js`, `tests/workout-polish-browser.js` (repos, RPE, minuteur, 320 px).
- `tests/workout-sets.test.js`, `tests/workout-sets-browser.js` (échauffement recalculé, ajout/retrait, convertisseur, 320 px, fr et en).
- `tests/video-import.test.js`, `tests/stretch-video-browser.js` (routine importée d'une vidéo, lien au bon moment pendant la séance).
- `tests/ux.test.js`, `tests/ux-browser.js` (parcours), `tests/data-integrity.js` (carnet sur deux appareils).

## Pièges
- Écran de séance (12.269.0) : redessiné sur place par `morphTo` ; tout ce qu'on ajoute au DOM de la séance après `render()` (classe, bulle, attribut) est retiré au redessin suivant ; un état à garder vit dans `S.active` ou une variable, jamais seulement dans le DOM. Vérifier avec `tests/seance-morph-browser.js`.
- Retirer une série : toujours `snap()` + `undoToast` (jamais `pop()` à l'aveugle) ; garder au moins une série. Glisser à droite = valider, à gauche = supprimer : ne pas casser l'un en touchant l'autre.
- Un échauffement (`t: 'W'`) ne compte pas comme série de travail : les suggestions et le convertisseur ne changent que les séries non cochées hors `W`, puis `warmRescale` ajuste les `W`.

## Terminer la séance (12.29.1)
- Série « remplie » = cochée ou répétitions saisies (`s.r` > 0) ; `s.ph` (nombre grisé) n'est qu'une suggestion. Une seule question : aucune série remplie → abandonner ; sinon, s'il reste des séries non cochées → terminer (remplies gardées, vides ignorées).
- `ask()` (confirmation maison) relance l'action après « Confirmer » ; plusieurs `ask()` dans une même action sont possibles (réponses gardées dans `askPass.msgs`).

## 12.92.0
- Vue Jour `vDay` (vue `day`, 1er sous-onglet de `TR_SUB`) : l'appli et l'onglet Entraînement s'ouvrent dessus (plus de retour au dernier sous-onglet). Muscu lue dans `weekPlan()`.
- « Trouver ma charge » (ligne « Première fois », hors poids du corps) : `openFirstLoad`, `flDraw`, `flCalc` (Epley avec les reps faites + reps restantes, vise le bas de la plage avec 2 en réserve, arrondi `flStep` = haltère ou `incFor`), `flKeep` (série test = échauffement coché), actions `fl-open`, `fl-rir` (barre seulement), `fl-again`, `fl-apply`. Charge en réglage : `flAdjust` (1re et 2e séance de l'exercice : `exSessions(name).length < 2` ; +1 cran au-dessus de la plage, +2 si 3 reps de trop, −1 s'il manque 2 reps ; jamais une série changée à la main, jamais après la dernière série).
- 12.93.0 : `todayCard()` n'est plus affiché dans `vTrain` ; calendrier (`sched-edit`) dans l'en-tête Routines. Jour : `dayEdit`, `S.settings.dayHide`.
- 12.101.0 : charge par côté (`sideOf`) : dans la séance, note « Charge par côté » sans total ; `suggestFor` applique le saut (`incFor`, `dbStep`) à chaque côté et écrit `from` par côté ; bannière : « Essaie X lb par côté ». Le total stocké (`s.w`) reste pour le volume, les records et les stats.
- 12.103.0 : `fmtSet(s, short, n)` écrit la charge par côté (« /côté ») quand `sideOf(n)` ; passé par l'historique, la fiche d'exercice, le Focus et les exports texte.
- **Un côté à la fois (12.205.0)** : `uniOn(e)` (`S.uni[exerciseKey]` = `{on, r}`, sinon `UNI_RE`), `uniRest`, `uniSet` ; série `s.h` = premier côté fait (2e appui = `done`) ; `startTimer(sec, side)` → `timerSide` (libellé « Change de côté »). Réglage dans `openExMenu` (ligne `uni`, action `uni-set`).
