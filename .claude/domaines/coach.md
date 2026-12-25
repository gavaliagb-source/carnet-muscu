# Assistant IA et programmes

Code : `src/js/coach/`, `src/css/coach/` et les fichiers JS listés dans `src/domaines.json`. Dans ce texte, « `index.html` : … » veut dire « dans `src/` » (`node scripts/build.js --ou nom`). Audit, dépannage : `.claude/audits/coach.md`.

## État : À tester sur téléphone
- **Suivi d'objectif par le coach (25 déc. 2026, choix du propriétaire : « comme un vrai coach »)** : un objectif mesurable, un bilan chaque semaine, au plus UN ajustement proposé (jamais appliqué sans un oui), des étapes fêtées, une vraie réussite, une fin honnête. Préfixe `oj`, état `S.suivi` (forme : en-tête de `src/js/coach/suivi-donnees.js`).
  - Règles pures : `coach-suivi.js` (`SuiviRules` : `checkGoal`, `prog`, `verdict`, `miles`, `notifs`, `endSum`), aucun texte dedans, seulement des codes. Types : `poids` (le poids visé reste dans `S.settings.wGoal`), `maint` (4 semaines après un poids atteint), `force` (charge × répétitions, ou répétitions au poids du corps), `course` (distance d'un coup, vrais km), `regul` (jours par semaine pendant n semaines), `plan` (finir le programme du coach).
  - Écrans : `suivi-ecrans.js` (carte de Jour `ojCard`, page `ojOpen`, chemin `ojPath`, graphique `ojChart` avec lecture au toucher), `suivi-creation.js` (`ojNew`, `ojStart`), `suivi-bilan.js` (`ojCiOpen`, `ojVdTxt`, `ojApply`), `suivi-fetes.js` (`ojWin`, `ojEnd`, `ojShare`). Actions `oj-…` → `ojAct`.
  - Le poids du suivi = la moyenne des pesées des 7 derniers jours (`ojAvg`), pas la tendance lissée du reste de l'appli (elle retarde d'environ 9 jours et faisait croire à un retard). Le rythme = écart entre deux moyennes de 7 jours.
  - Le bilan pose toutes les questions (énergie, sommeil, stress, douleurs, récupération, motivation, faim, alimentation, et ce qui a bloqué si des entraînements manquent). Ordre des règles en perte de poids : personne fragile → trop vite (après 3 semaines) → épuisé (semaine de maintien) → 12 semaines de suite → pas assez de pesées → plan pas suivi (jamais de coupe) → lent deux semaines (−100 ou −150 kcal, jamais sous le plancher) → sinon rien.
  - Calories : objectif entré à la main ou par un programme → `S.settings.fdGoal` ; plan calculé par formule → `S.settings.kAdj.v` ; plan qui se corrige déjà avec la vraie dépense (`tdSrc` = `r`) → aucune proposition de calories. Semaine de maintien : `S.suivi.pz`, lue par `nutriPlan` et `fdTarget`.
  - Avec un vrai entraîneur (`S.suivi.by` = `pt`) : aucun ajustement proposé par l'appli, le bilan part dans son bilan habituel (`ojPtSend`), l'objectif est dans son résumé (`ojPtSum`).
  - Récompenses (mode Aventure) : 10 Or en quittant le bilan (`ojRew`, même clé que `coachRew`) ; à la réussite, un coffre et le titre secret `se_obj`, seulement pour un objectif d'au moins 4 semaines et au plus une fois par 4 semaines (`ojReward`).
  - Pas fait : publication de la réussite dans le fil d'amis (aucun champ en ligne ajouté pendant l'audit des règles) : le partage est une image (`ojShare`).
- **Programmes avec un objectif daté (25 déc. 2026, choix du propriétaire)** : bloc `PROGRAMME` (consigne dans `coachSys`, fr et en) lu par `coach-prog.js` (`ProgRules.parse` : NOM, OBJECTIF course/poids/force/libre + date, SEANCE cardio ou étirement, NUTRITION par semaines, SEMAINE par plages, jusqu'à 52 semaines ; `check` : sécurité, un `danger` bloque Appliquer : perte > 1 %/semaine, < 1 200 kcal, marathon < 12 semaines, demi < 8, date passée ou absente ; `warn` : saut de cardio > 35 %, semaines vides, routine introuvable). `src/js/coach/programme-objectif.js` : carte `pgCard` (« Voir le programme »), page plein écran `pgOpen` (`#pgsheet`, semaines dépliables, courbe de poids `pgChart`, alimentation), `pgApply` → `S.coachProg = {v: 2, t, n, a, w, dl, g, w0, nu, wk, fw, nk}` + plans cardio `pg`, suivi du lundi `pgFollow` (poids vs ligne prévue → `pg-adj` ±150 kcal sur confirmation ; séances manquées → `pg-ask` au coach), arrêt `pg-stop`. Le PLAN `programme` (ancienne étiquette) va maintenant jusqu'à 52 semaines. Tests : `tests/coach-prog.test.js`, `tests/programme-objectif-browser.js`.
- **Europe (2026-12-23)** : `rgEU()` (`src/js/commun/region.js`, fuseau horaire du téléphone) coupe l'IA intégrée en EEE, Royaume-Uni et Suisse (palier sans frais de Gemini interdit là-bas) : `aiBlocked()`, `aiWhy()` = `eu`, même chemin externe que les moins de 18 ans. Numéros d'aide : `rgNA()` (9-8-8, 911, Québec si `rgCA()`), sinon findahelpline.com et 112. Le jour où l'IA passe au palier payant : retirer `aiEU()` de `aiBlocked`.
- **IA 18 ans et plus (2026-12-23)** : `src/js/coach/ia-age.js` (`aiGate`, `aiMinor`, `aiGateAct`). `gemAsk` attend `aiGate()` avant tout envoi (IA partagée et clé perso) ; fenêtre unique (âge + ce que Google fait des demandes) ; `S.settings.aiOk` / `aiU18` ; la date de naissance (`ageOf`) passe avant. Moins de 18 ans : `gemDlg` ouvre le chemin externe (copier-coller), `coachRun` met `C.err = 'age'` (carte « Demander à Gemini »), `gemSetup` refusé. Les tests qui appellent l'IA mettent `aiOk: 1`. Évaluation : `.claude/efvp-gemini.md`. Test `tests/ia-age-browser.js`.
- **Ressources de crise (2026-12-23)** : `src/js/coach/crise.js` (`crisisHit`, `crisisCard`). Un message du joueur qui parle de suicide, de se faire du mal ou de troubles alimentaires affiche sous la bulle la carte 9-8-8 (appel, texto), 1 866 APPELLE (Québec, en français seulement), 911 : faite par l'appli, sans l'IA (`bub` de `vCoach`). `coachSys()` contient la même consigne (arrêter le coaching, pas de chiffres, ressources). Test `tests/crise-browser.js`.
Les changements récents, du plus neuf au plus vieux (garder 8 lignes au plus, le reste est dans `.claude/journal.md`) :
- 12.271.0 : import vidéo en plusieurs séances (`vidParse` → `groups`, `x.g` ; `seances` demandé dans `vidPrompt` ; `vidSave` : dossier + une routine par séance, case `#vidcyc` → `S.cycle`) ; le coach garde la vidéo dans la discussion (`coachVidSum`)
- 12.267.0 : le coach « peut tout faire » (PLAN : `lancer`, `aliment_suppr`, `aliment_qte`, `eau`, `pesee`, `pesee_suppr`, `mesure`, `etirement_suppr`, `meditation_suppr`, `reglage` ; `coachLaunch`, `coachSet`, `coachPick`)
- 12.268.0 : délai `GEM_IDLE` (20 s sans rien recevoir = modèle suivant, clé perso et IA partagée), 2 tours d’outils au plus, temps écoulé `#cbsec`, durées gardées dans `localStorage` `rl-coachms` ; **à confirmer sur téléphone que la lenteur est réglée**
- 12.266.0 : le coach corrige une séance passée par le PLAN (`seance_duree`, `seance_heure`, `seance_serie`, `seance_suppr` ; `coachSess`, `coachHistSave`, suppression par `forgetSession`), jamais sans la carte
- 12.189.0 : avant / après d'une routine (`rtDiff`, `rtDiffHtml` dans l'aperçu `previewPaste`, `rtDiffShort` sur la carte), attente selon le sujet (`coachWaitTxt`)
- 12.188.0 : cycle compté sur un tour complet ramené à la semaine (`coachPlanP`, `cycRs`, `cycSeq(14)`), fréquence par muscle, épaule avant/côté/arrière (`coachMus`, `cmN`), plus de « muscles à prioriser » (`aiMe`), cartes de routine avec nom et changements (`coachRtDiff`)
- 12.186.0 : programme planifié dans le contexte (`coachPlanP` : jours, exercices, séries par muscle, durée `estMin`), Améliorer analyse le plan, Bilan = plan et réalité, réponse coupée détectée (`gemLast.fin`, `coachCutOf`, `m.cut`)
- 12.184.0 : réflexion de Gemini réglée (`gemThink` : MINIMAL par défaut, LOW pour `think: 'low'` = Coach `big`, technique, fiches d'exercice ; réessai sans si 400), questions toutes faites structurées, suites par sujet `COACH_NEXT` (`m.k`), étirements sans recherche web
- 12.183.0 : bloc sans « >>> » = `cut` → « Refaire la réponse » (`coach-redo`, en Flash) ; suite d'une discussion `big` en Flash (`big` gardé dans `rl-coach`)
- 12.182.0 : trois points animés pendant l'attente (`.cdots`)
- 12.180.0 : Coach trop lent (1 min) : questions courantes et `coachWhy` en Flash-Lite, Bilan complet et Améliorer (`big`) en Flash (`best`), plus de Pro, message d'attente
- 12.179.0 : « Bilan complet (30 jours) » (sujet `analyse`, `big`, 3 sections chiffrées, 700 mots, ROUTINE à confirmer) ; modèle Pro pour ce bilan avec une clé perso (`gemModels` garde 1 Pro, `gemBest` `pro`, liste relue si `pv` manque)
- 12.176.0 : coach plus juste (routines et séances non coupées : 18 000 et 16 000 caractères ; `coachVolP` = séries par muscle de l'appli ; `aiMe` dit « muscles les moins développés, pas une douleur » ; Coach en `best: 1` = Flash avant Lite ; règles d'exactitude et de vrai avis, 250 mots pour un bilan ; ton du familier en quelques mots)
- 12.174.0 : IA partagée à 5 demandes par jour (`GEM_SH_MAX`), clé perso simplifiée (`gemPaste`, `gemClip`, enregistrement tout seul dès qu'une clé `AIza…` est collée, clé trouvée au retour d'AI Studio `gemWait`, rappel `gemRemCard` à 3 demandes, fermé par jour `rl-gemrm`)
- 12.165.0 : analyse de technique sur 16 familles (fentes, presse, hip thrust, élévations, dips, mollets, leg curl et extension), comptage par la bonne articulation, profondeur mesurée
- 12.164.1 : étiquette « Bêta » sur l'analyse de technique
- 12.164.0 : analyse de technique : seule la zone des répétitions est jugée (`zone`), corrections sûres et vues 2 fois (`certain`, `vu_sur`), corrections contredites par les mesures retirées (`PoseRules.contra`)
- 12.163.0 : mesure du corps sur le téléphone (`pose.js` : `PoseKit`, `PoseRules`, `PoseDraw` ; flèches, ralenti, mesures), à essayer sur un vrai téléphone
- 12.162.0 : analyse avec agrandissements (`formEnds`), modèle Flash d'abord (`gemBest`), pieds comparés (`formFeet`)
- 12.161.0 : analyse de technique refaite (`formTimes`, `formPrompt`, `formRes`, `formModel`, dessins `rd/pos/`), à juger avec la vraie IA
- 12.160.0 : boutons fixes (`.coachtop`), départ en 2 colonnes (`.coachgr`), séance en cours dans le contexte (`coachNowP`)
- 12.159.0 : saisie au-dessus de la barre de séance et du minuteur (`wobFree`, aussi chat de guilde), test `wobar-browser`
- 12.145.0 : le familier-coach écrit lettre par lettre avec sa voix (`CTW`, `coachTwStart`, `coachTwStep`, son `RogueSfx` `talk`, hauteur `coachPitch`, réglage `S.settings.coachVoice`, bouton `coach-voice`, toucher = `coach-tw`)
- 12.144.0 : une seule porte (Coach) : `ai-menu` ouvre le Coach, raccourcis `coach-q` (`COACH_Q`, `coachQBtn` : étirements, cardio, routine, journée alimentaire, stats), coach = familier en mode Aventure (`coachPer`, `coachNm`, `coachAv`, `coachPerTxt` avec `COMP_VOICE`), séance adaptée dans la carte Musculation (`coachAdBtns`), étirement du Coach ajouté direct (`stAiAdd(txt, stay)`), options techniques cachées sauf échec (`o.fail`), `coachAltEx` par type de mouvement, `coachHeal` nettoie `hurtNote`
- 12.139.0 : séance du jour adaptée sur confirmation (`coachAdapt`, `coachAltEx`, `eqOk`, `coachAdGo`), forme basse proposée (`formeData`), programme `S.coachProg` (`progWeek`, semaine légère = `S.settings.deload` sur confirmation, fin), notifications `coachNotifs` → `remindSync` (`co`) → `sw.js` `coachRemind` et APK `coachCheck`, analyse de technique (`coachFormOpen`, vidéo ≤ 12 Mo ou `vidFrames`, `FORM_SCH`, `S.formLog`), récompense `coachRew` (10 Or + 2 herbes par jour)
- 12.136.0 : coach qui relie l'appli : bloc PLAN = une carte à cocher (`coachPlanParse`, `coachPlanItems`, `coachPlanDo`) → douleur (`S.settings.hurt`, `hurtD`), remplacements temporaires `S.coachSw` (`coachWoAdj` dans `startWorkout`), suivis `S.coachFu` (`coachFuCards` dans `vDay`, `coachHeal`), séance allégée ou repos `S.coachDay`, horaire temporaire `S.coachTmp` (lu par `weekPlan`), profils de matériel `S.settings.eqp`, mémoire à date de fin, objectifs de poids et de calories ; « Ça fait mal » (`ex-hurt`, `coachHurtOpen`) et « Pourquoi ? » (`coachWhy`) en séance
- 12.135.0 : moteur Gemini commun avec réponses en flux (`onText`, `gemSse`), outils appelés par Gemini (`gemLoop`, `COACH_TOOLS`/`cTool` : `chercher_aliment`, `historique`), format strict (`schema`, `gemSch` ; `fdAiSchema`, `FD_IMP_SCH`) avec repli sans ; Coach : mémoire `S.coachMem` (bloc MEMOIRE, `coachMemOpen`), boutons `CHOIX:`, REPAS `|P/E`, bilan de la semaine dans Jour (`coachWkCard`, `S.settings.wkBil`) ; question de portion sur photo (`fdAiPick`)
- 12.132.0 : audit de l'IA corrigé : IA partagée (429 par minute = `shbusy` 1 min, par jour = `shfull` ; modèles de secours `GEM_SH_MODELS` + `rl-gemshm` ; compteur aussi dans `S.aiq`), `needWeb` refuse une réponse sans source (`gemUsed`), recette par lien via `url_context` (`nolink`), doublons d'aliments estimés (import et repas IA), repas perso dans l'import (`fdImpMx`), Coach : secours par l'application Gemini (`coachAlt`), REPAS daté (`coachDayOf`), plus d'appel web automatique, photo perdue (`reimg`), puce « modifie » filtrée, contexte étirements/méditation/poids (`coachActP`)
- 12.127.0 : Gemini, IA partagée, import par captures et Coach dans `coach.js`
- 12.120.0 : IA partagée sans clé (`gemShared`, Firebase AI Logic + App Check Fraud Defense, SDK modulaire 13.5.1 chargé à la demande, 15 par jour `rl-gemsh`, clé perso d'abord) : jamais essayée contre le vrai Firebase
- 12.118.0 : écran du Coach fixe (`coachFit`, `.coachpg`/`.coachsc`, `html.coach-on`)
- 12.116.0 : Coach IA = centrale, 5e onglet du bas (`coach` dans `ROOT_TABS`), blocs `<<<TYPE … >>>` en cartes à confirmer (`coachParse`, `coachCard`, `coachDo` : ROUTINE, ETIREMENT, REPAS, RECETTE, CARDIO, HORAIRE, VIDEO), contexte `coachSys`, photos, dernière discussion gardée (`rl-coach`)
- 12.115.0 : Coach IA en discussion (vue `coach`, `vCoach`, `coachAsk(q, p)`, `COACH_TOPICS`, routines en carte `coach-apply`)
- 12.114.0 : Gemini dans l'appli avec la clé personnelle (`gemAsk`, `gemSetup`, fenêtre commune `gemDlg`, `aiSend`), copier-coller en secours ; reste à faire : quota partagé par Firebase AI Logic (le propriétaire doit activer AI Logic et App Check) ; Texte à coller dans l'IA du joueur, programmes prêts

## Points d'entrée (ancien index)
- `coach.js` (Gemini, IA partagée, import par captures, Coach IA, depuis 12.127.0) ; `index.html` : « Assistant IA », « Format texte », `PROGRAMS`

## 12.156.0 : tour de l'IA
- `chercher_aliment` : menus officiels des restos d'abord (`restoFind` + `restoShFor`, 3 s), source « menu officiel X (site) » ; consigne : un article de resto = une ligne au format exact avec la chaîne entre parenthèses.
- Noms : « le coach » pour l'IA de Runelift partout (garder « autre IA » / « Gemini » seulement pour l'application Gemini, la clé et le copier-coller).

## 12.145.0 : voix du familier-coach
- Seulement si `coachPer()` (et pas de « moins de mouvement ») : `CTW = {i: 'live' | index, n, c, p}` ; `coachTwStep` (requestAnimationFrame, ~75 lettres/s, plus vite s'il a du retard) écrit dans `#cblive` puis `#cbtw` ; syllabe `RogueSfx.play('talk', p)` toutes les 3 lettres (≥ 55 ms d'écart) si `S.settings.coachVoice !== false` (bouton `coach-voice`) ; toucher = `coach-tw` (tout afficher). Cartes et suites proposées après l'écriture ; `coachNew` remet `CTW` à zéro.

## 12.144.0 : une seule porte, le Coach
- `ai-menu` → `setRoot('coach')` ; « Nouvelle » : `ai-sub` imp + `coach-topic` fresh ; sujet `import` → `aiGuide('transfer')`.
- Raccourcis `coach-q` (`COACH_Q[k](id)` → `[question, demande]`, bouton `coachQBtn(k, id)`) : `st` (vStretch0), `cd` (vCardio), `rt` (vRoutineDetail), `fd` (menu du jour alimentaire), `stats` (vStats).
- Persona : `coachPer()` = familier éclos si `GAME() && compOn()` ; `coachNm`, `coachAv` (image dans les bulles), `coachTitle` (titre de la vue), `coachPerTxt()` ajouté devant `coachSys`. Sans jeu : « Coach » neutre.
- Séance adaptée : `coachAdBtns(r)` dans la ligne Musculation de `vDay` (plus de carte séparée).
- ETIREMENT : `stAiAdd(body, 1)` (reste dans le Coach). Options techniques de `gemDlg` et du journal : seulement si `!has` ou `o.fail`/`A.fail`.
- `coachAltEx` : même type de mouvement (`PAT`), puis secondaires, puis image. `coachHeal` retire la note de la zone (`hurtNote`).

## 12.139.0 : séance adaptée, programme, notifications, technique
- Toujours une confirmation (règle du propriétaire). Écran Jour (`coachMoreCards` dans `coachFuCards`) : séance du jour adaptée (`coachAdTarget`, `coachAdapt` : `swap` vers `coachAltEx`, `skip`, `light` −10 %, `drop` une série ; `coachAdGo`), forme basse (`formeData().sc < 50` avec données de forme), semaine légère du programme (`coach-dl` → `S.settings.deload`), fin du programme (`coach-pg`).
- PLAN `programme | nom | semaines | semaines légères` → `S.coachProg {n, a (lundi), w, dl}` ; `progWeek()` ; contexte et bilan du lundi le citent.
- Notifications : `coachNotifs()` (suivis, bilan, semaine légère, fin) → `remindSync` (`co`) → `sw.js` `coachRemind` (tag `carnet-coach-…`, ouvre `?go=day`) et APK `RLBgWorker.coachCheck` ; réglage `S.settings.coNotif`.
- Technique : `coachFormOpen(nom)` (menu d'exercice `coach-form`, sujet `form` du Coach) ; vidéo ≤ 12 Mo envoyée entière, sinon 12 images (`vidFrames`) ; `FORM_SCH`, `lisible: false` = refilmer ; `S.formLog[exerciseKey] = [{d, n, s, c}]` (8 au plus).
- `coachRew()` : mode Aventure, 10 Or + 2 herbes, une fois par jour (`giveGold('coach', jour)`).

## 12.136.0 : coach qui relie l'appli
- Le coach demande d'abord (`CHOIX: Oui, applique | Non merci`), puis écrit `<<<PLAN` : `TITRE:` + une action par ligne (`douleur`, `gueri`, `remplacer`, `suivi`, `memoire`, `objectif_poids`, `calories`, `seance_legere`, `repos`, `pause`, `profil`, `evenement`). Les autres blocs du message (ETIREMENT, ROUTINE, HORAIRE, CARDIO, MEMOIRE, REPAS) deviennent des cases de la même carte (`coachPlanItems`) ; HORAIRE avec `pause` = horaire temporaire. Ligne illisible = ignorée.
- `coachPlanDo` écrit dans : `S.settings.hurt`/`hurtD`/`hurtNote`, `S.coachSw`, `S.coachFu`, `S.coachMem` (`u` = date de fin), `S.settings.wGoal`/`obj`, `S.settings.fdGoal`, `S.coachDay`, `S.coachTmp`, `S.settings.eqp`, `S.stretches`, `S.cplans`, `S.schedule` ; ROUTINE ouvre l'aperçu à la fin.
- Effets : `coachWoAdj` (dans `startWorkout`) remplace les exercices tant que la zone a mal et retire une série si séance allégée ; `weekPlan` lit `coachTmpOn()` en premier ; `coachFuCards` dans `vDay` (Guéri → `coachHeal` : douleur retirée, remplacements et suivis finis, mémoire liée passée).
- En séance : tuile « Ça fait mal » (`ex-hurt` → `coachHurtOpen`, actions `coach-hz/hlv/hok/hask`) et bouton « Pourquoi ? » dans `.sug2` (`coachWhy`, réponse en flux dans une fenêtre).
- Toutes les actions du coach commencent par `coach-` (aiguillage d'`onClickAct`).

## 12.135.0 : IA poussée plus loin
- Moteur commun (`coach.js`) : une réponse = `{parts, cand, text}` (`gemTxt`) ; `o.onText` = flux (REST `streamGenerateContent?alt=sse` lu par `gemSse`, SDK `generateContentStream`) ; `o.tools` + `o.fns` = appels d'outils (`gemLoop`, 4 tours, parties du modèle renvoyées telles quelles pour les signatures de Gemini 3, réponses en `functionResponse` rôle `user`) ; `o.schema` = format strict (`gemSch` : majuscules pour REST, minuscules pour le SDK). Si un modèle refuse (400), nouvel essai sans schéma ni outils.
- Coach : outils `COACH_TOOLS` / `cTool` (lecture seule) ; REPAS termine chaque ligne par `| P` (vrai produit) ou `| E` (`fdAiParse` → `r.src`, `est` seulement si E) ; bloc `MEMOIRE` → carte → `S.coachMem` (synchro : `CB_LIST_KEYS`, `CB_AUTO`, `mergeData`) ; ligne `CHOIX: a | b` → boutons (`coachParse().ch`, puces `pick0…`) ; texte en direct dans `#cblive`.
- Noter avec l'IA : `fdAiSchema(k)` → `fdAiJson` remet en lignes ; question de portion (`question`, `fdAiPick`, action `fd-ai-q`). Import : `FD_IMP_SCH` + `fdImpJson`. Le copier-coller garde le format en lignes.
- Bilan : `coachWkCard()` dans `vDay`, `coachWkGo()` envoie un résumé calculé (`coachWkSum`), `S.settings.wkBil` = semaine vue.

## 12.132.0 : audit de l'IA
- IA partagée : un 429 « par jour » (`per day`, `PerDay`) = `shfull` jusqu'à minuit ; tout autre 429 = `shbusy` (pause d'une minute, `bz` dans `rl-gemsh`, rien de décompté). Modèles : `GEM_SH_MODELS` (alias `-latest` en secours), modèle introuvable mis de côté 7 jours et modèle qui marche en premier (`rl-gemshm`, `gemShList`). Compteur aussi dans `S.aiq` {d, n} (fusion : le plus haut, `CB_AUTO`). Vrai plafond par compte impossible sans serveur (Spark).
- `needWeb` : une réponse sans source vraiment lue (`gemUsed` : `groundingMetadata` ou `urlContextMetadata`) est refusée → `noweb`. Option `url` : `url_context` essayé avant `google_search` (2 premiers modèles seulement). Recette par lien (`fdAiGo`) : `needWeb` + `url`, sinon message `nolink` et chemin par l'application Gemini.
- Coach : plus de recherche web devinée au texte (seulement `m.web`) ; la consigne interdit les liens de mémoire ; `REPAS: souper | AAAA-MM-JJ` (`coachDayOf`, 30 jours) ; types de repas perso (`coachMealList`) ; photo perdue au rechargement = `reimg` (message retiré, texte remis dans la saisie) ; puce « modifie mes séances » seulement après une question d'entraînement ; contexte `coachActP` (étirements, méditation, poids) ; « Utiliser une autre IA » = `coachAlt` (`gemDlg({ext, noInt})`, réponse ajoutée à la discussion).
- Doublons : import (`fdImpMatch`) et repas IA (`fdAiOk`, maintenant `est`) reprennent la fiche estimée existante (même nom, marque et portion). Import : repas 5+ = types perso (`fdImpMx`).

## 12.127.0 : audit du 15 décembre
- Gemini (clé perso, IA partagée), import par captures et Coach IA sortis de `index.html` dans `coach.js` (chargé avant le grand script ; `coachS = coachLoad()` s'exécute au chargement, sans rien de `index.html`).

L'appli n'appelle aucune IA : elle prépare un texte à coller dans l'IA du joueur, puis relit la réponse.

## Fichiers clés
- `index.html` « Assistant IA (guide pas à pas) » (`AI_URL`, `AI_KINDS`).
- `index.html` « Format texte (partage IA) » : export du carnet en texte.
- `index.html` « Coller / modifier une routine » : lecture d'une routine écrite par une IA.
- `index.html` « Augmentation par exercice venue de l'IA (INC:5) ».
- `index.html` « Programmes prêts à importer » (`PROGRAMS`, `PROG_LINK`).
- `index.html` « Partager avec un ami (lien d'import) » : depuis 12.223.0 (choix du propriétaire) **partage par petit lien** pour routines, programmes, minuteurs et étirements. `shareItem` (connexion demandée, `ugcGate`, `mdrBan`) range le contenu `packShare` dans Firestore `shares/<id>` (`sharePut`, 8 caractères `shId`, règle `shareOk` de `firestore.rules` : lecture sans compte, jamais de liste ni de modification, l'auteur peut effacer ; même contenu = même lien, `localStorage` `rl-shid`) et envoie « titre + lien ». Lien `https://runelift.web.app/p/<id>` : page `hosting/index.html` (Firebase Hosting, site `runelift`, `firebase.json`, publiée par `.github/workflows/hosting.yml`) qui ouvre l'appli avec `#p=<id>` ; `shHostOk` lit `ok.json` de cette page (gardé 1 j si absent, 7 j si présent) et, tant qu'elle ne répond pas, le lien est `APP_URL#p=<id>`. Ouverture : `checkImport` (`#p=`) ou lien collé dans « Coller » (`SH_RE`) → `shOpen` → `shareGet` (sans compte) → `showImport`. Import complet : `cleanStretch` garde type, séries, répétitions, tenue, consignes, vidéo (`shVid`) et son moment, image (`imgOk`), nom anglais (puis `stWgFill`) ; `cleanEx` garde `vid`/`vt` et la vidéo et l'image de l'exercice (`shMedia` à l'envoi, `exMediaFrom` à l'import, sans écraser celles de l'ami). Anciens messages `CARNET:` et `#imp=` toujours lus. **D'ami à ami (12.227.0)** : `shareItem` ne finit plus par `shareText` mais par `shDeliver` (liste `FRS().list`, action `sh-to` → `shSendTo` → `inboxAdd` type `sh`, 10 par jour et par ami) ; réception dans `fbInboxMsg` (amis seulement, identifiant de 8 caractères contrôlé) → `notifAdd` type `sh`, fenêtre `#shpop` (`shInShow`, actions `sh-in`, `sh-later`), `notifOpen` ; sans ami : `sh-add`. Les liens et « Coller » restent lus. **Copie fidèle (12.225.0)** : `shMedia` envoie aussi la note (`exNote` : la note d'exercice vit dans `S.exNotes`, pas dans la routine), le lien vers la bibliothèque d'un exercice renommé (`lk`) et la fiche d'un exercice créé par le joueur (`cx`, `shCx` : muscles `MUS_LIST`, matériel `XS_EQ`, consignes) ; « Sans mes charges » (`share-go`) garde les séries `sl` (échauffement, drop set, échec, reps) avec les poids vidés ; photos prises par le joueur : `shPhotos` (JPEG 900 px, empreinte SHA-256, Firestore `shimg/<empreinte>`, règle dans `firestore.rules`, déjà envoyées : `localStorage` `rl-shimg`) ; import : `shImpEx` (`S.links`, `S.custom` par `xsPut`, `S.exNotes`) puis `shImpPh` (`exmPut`), sans rien écraser de l'ami (sa note, son lien, sa fiche, sa photo). Test : `tests/share-link-browser.js` ; règles : `tests/rules-emulator.mjs`.

## Points d'entrée
- Depuis l'onglet Entraînement (`vTrain`) et la page d'une routine.

## Dépendances
- Musculation : crée ou modifie `S.routines`.
- Exercices : les noms collés sont rapprochés de la bibliothèque (`exercices.md`).
- Douleurs et blessures : ajoutées au texte envoyé à l'IA.
- Étirements : même principe pour une routine d'étirement (`etirements.md`).

## Tests
- `tests/ux.test.js`, `tests/en-scan.js`.
- Suivi d'objectif : `tests/coach-suivi.test.js` (une règle = un cas), `tests/suivi-browser.js` (tout le parcours).

## Pièges
- Texte collé = donnée d'un tiers : passer par « Sécurité : données écrites par d'autres personnes ».
- 12.105.0 : `aiMediaTxt()` (ajouté à `aiExtra()`) : l'IA met `IMG:` (GIF de préférence) et `VID:` (YouTube) sur les exercices peu connus ; `parseText` les lit, `incsFrom` → `exMediaFrom` les range (`S.exImgUrl`, `exYtSet`) sans écraser une photo ou un lien perso.
- 12.109.0 : `EN:` (nom anglais) → `libFind` → `S.links` ; sinon image wger (`S.exImgUrl`, auteur `S.exImgBy` affiché dans la fiche d'exercice).


## Gemini dans l'appli (12.114.0)
- Clé personnelle : `localStorage` `rl-gem` (`k` clé, `m` modèles, `mt` date) ; jamais dans `S`, la sauvegarde ni le dépôt. `gemHas()`, `gemSetup(après)`, `gemSaveKey`.
- `gemAsk(texte, {imgs: [dataURL], yt: lien, web: bool})` → texte ; erreurs `e.code` : `nokey`, `badkey`, `quota`, `nomodel`, `bad`, `empty`, `net` (texte par `gemMsg`).
- `gemDlg({title, hint, prompt(extra, x), extra, img, yt, web, done(texte), fallback()})` : toute nouvelle fonction IA passe par là ; `fallback` ouvre l'ancien copier-coller. `aiSend(demande)` pour les menus de routines, `gemRoutines` (→ `openPaste` rempli) ou `gemShow`.
- Les réponses passent par les lecteurs du collage : rien d'autre à maintenir. Actions `gem-…` → `gemAct`.
- Tests : `tests/food-browser.js` (Gemini imité par une route), `tests/stretch-video-browser.js` (secours).
- Pas encore fait : quota partagé par Firebase AI Logic (demande App Check dans la console).

## Coach IA (12.115.0)
- Vue `coach` (`vCoach`), actions `coach` et `coach-…` → `coachAct`. État `coachS` en mémoire seulement (pas gardé, pas synchronisé).
- Un message utilisateur a `t` (ce qu'on voit) et `p` (ce qui part : question + données). Toujours montrer la question en clair.
- `coachAsk(q, p)` ouvre une discussion sur une question ; `coachTopic(k)` pour les sujets de `COACH_TOPICS` ; `aiSend(demande, {q})` pour les menus.
- Réponse avec routines : `coachSplit` cache le format brut et montre une carte ; l'application passe par `openPaste` (aperçu, Appliquer).
- `gemAsk` accepte `hist` (`[{role, text}]`) et `sys`.

## Coach IA, la centrale (12.116.0)
- Onglet du bas `coach` (racine, `coachShow()` = `setRoot('coach')`). Les autres entrées IA (journal, routines, étirements, vidéo) restent pour les questions précises.
- Ajouter un pouvoir au coach = 1) décrire le bloc dans `coachSys()` (fr et en), 2) une carte dans `coachCard`, 3) l'application dans `coachDo`, toujours par un chemin existant et après confirmation.
- Blocs : `<<<ROUTINE`, `<<<ETIREMENT`, `<<<REPAS` (ligne `REPAS: repas`), `<<<RECETTE`, `<<<CARDIO` (`- type | time|dist | valeur`, `- xN` puis `-- …`), `<<<HORAIRE` (7 lignes `jour | routine|repos`) ; `VIDEO` = réponse à un lien YouTube.
- Mémoire : `localStorage` `rl-coach` (dernière discussion, 40 messages, sans les photos) ; `m.done[j]` = carte déjà appliquée.
- Sujets à toucher : `COACH_TOPICS` (`ask` = question de précision locale, sans appel).

## IA partagée (12.120.0)
- `gemAsk(prompt, o)` : clé perso (`gemOwn`) si elle existe, sinon `gemShared` (aussi en relais quand la clé perso répond 429). `gemHas()` = clé perso ou demandes partagées restantes ; `gemKeyHas()` = clé perso seulement.
- `gemShared` : Firebase AI Logic par le SDK modulaire (`GEM_SH_V`), App Check Fraud Defense (`GEM_SH_SITE`, clé publique). Chargé seulement à la première demande : ne jamais l'initialiser au démarrage (10 000 vérifications gratuites par mois).
- Limite : `GEM_SH_MAX` par jour et par appareil (`rl-gemsh`). Modèles : `GEM_SH_MODELS` (à mettre à jour quand Google en retire un).
- Tests : remplacer `gemShP` par `Promise.resolve({gen})` ; `tests/food-browser.js` marque l'IA partagée épuisée au départ pour garder les parcours « clé perso ».
- Recherche web (12.121.5) : `web: true` = essayée sur chaque modèle, puis réponse sans recherche ; `needWeb: true` = erreur `noweb` si aucun modèle ne la sert (pour les demandes d'adresses, que le modèle invente sans recherche). `gemLast` / `gemWebNote()` disent ce qui s'est passé.
- Chemin par l'application Gemini (12.122.0) : `gemDlg({ext: true, …})` pour toute demande d'adresses d'images ou de vidéos ; la réponse collée passe par le même `done(t)` que l'IA intégrée.

## 12.159.0
- `coachFit(c, keep)` s'arrête au-dessus de `#wobar` et `#timer` (`wobFree`) ; `coachWatch` suit le minuteur ; les deux se cachent pendant la saisie. Test : `tests/wobar-browser.js`.

## 12.160.0
- `.coachtop` (voix, mémoire, compteur, Nouvelle) est hors de `#coachsc`, donc toujours visible. Départ : `COACH_TOPICS().s` (nom court) en grille `.coachgr` ; `coachFit` met `.tight` si ça déborde.
- `coachNowP()` : `S.active` (nom, minutes, séries faites) ajouté à `coachSys` ; avant, le coach parlait de la séance prévue à l'horaire.

## 12.161.0 : analyse de technique refaite
- Pourquoi : une vidéo de 41 Mo du propriétaire donnait 12 photos, « 3 corrections les plus importantes » forçait l'IA à en inventer, et elle avait raté un pied au sol.
- `vidFrames` : jusqu'à 40 images (4 par seconde, `formTimes`), heure écrite dans une bande ; la vidéo entière ne part que si le téléphone ne sait pas la lire (12 Mo au plus), car Gemini ne lit qu'environ 1 image par seconde.
- `formPrompt` : 6 points un par un, 0 à 3 corrections visibles, interdits (conseils génériques, contradictions, bras tendus) ; température 0,1 (`o.temp` de `gemAsk`). `formRes` nettoie ; `formLv` calcule le niveau.
- `formModel` : dessin de l'exercice, sinon même mouvement avec un autre matériel (`near`, dit à l'écran). Les 2 dessins sont envoyés à l'IA, qui choisit A, B ou aucun. Nouveau dessin animé dans `rd/` = extraire ses deux positions dans `rd/pos/` et ajouter son nom à `RD_POS`.
- Test : `tests/form-browser.js` (3e et 4e arguments : dossier de captures, vraie vidéo webm).

## 12.162.0 : analyse trop gentille corrigée
- Vraie IA, vidéo du propriétaire : « Propre, pieds bien calés » alors qu'un pied était au sol. Causes : images de 720 px, modèle Flash-Lite, constats vagues acceptés.
- `formEnds` trouve les deux bouts du mouvement (écart 1,8 s au plus, décalage de caméra retiré) ; 4 agrandissements ZOOM de 1 024 px. `observations` (faits) demandées avant les jugements ; `formFeet` signale lui-même deux pieds différents.
- `gemAsk(…, {best: 1})` : Flash complet avant Flash-Lite, sans changer le modèle retenu pour le reste. L'analyse précédente n'est envoyée que si elle avait une correction.

## 12.163.0 : mesure du corps (pose.js)
- Carte blanche du propriétaire après comparaison avec FormLens, 4Form AI, SportsReflector (ils mesurent sur l'appareil, puis l'IA explique).
- `PoseKit.load()` : MediaPipe Pose Landmarker (GPU, sinon CPU) ; rend null si ça ne charge pas en 45 s, et l'analyse 12.162 continue seule. `window.POSE_MODEL` remplace l'adresse du modèle (essais).
- `vidFrames(f, onN, pose, kind)` : `poseTimes` (6 images par seconde, 72 au plus, moins si le téléphone est lent), repères dans `frame.p`, 36 images au plus pour l'IA. `PoseRules.analyze` → côté, vue (`side`, `q`, `front`), répétitions, angles, `facts` (texte donné à l'IA et montré), `cands` (constats mesurés par famille : `row`, `squat`, `hinge`, `push`, `ohp`, `pull`, `curl`, `tri`).
- L'IA donne `repere` et `direction` par correction ; `formPose` ajoute les constats mesurés manquants (« mesuré ») ; `formShots` dessine la flèche depuis le vrai repère ; `formPlay` rejoue les images avec le squelette.
- Essayé ici dans Chromium avec la vraie vidéo du propriétaire (3 répétitions, coude 84° à 168°). Pas essayé : vrai téléphone, téléchargement du modèle depuis Google (bloqué dans cet environnement), vraie IA avec les mesures.
- Tests : `tests/pose.test.js`, `tests/form-browser.js` (faux outil de mesure).

## 12.163.2
- `PoseKit` en mode IMAGE : le mode VIDEO lissait d'une image à l'autre et le squelette traînait derrière un mouvement rapide (images espacées par `vidFrames`). Le lissage des angles reste dans `PoseRules.analyze`.

## 12.164.0 : fiabilité de l'analyse de technique
- Vraie IA, vidéo du père du propriétaire (tirage poitrine, corps fort qui cache le siège, se relève à la fin) : « Rester assis sur le banc, le bassin décolle du siège », faux.
- `PoseRules.analyze` : hauteur de la hanche par rapport à la cheville (genou si la cheville est mal vue), médiane sur 5 images. Zone des répétitions = de la 1re à la dernière flexion, élargie tant que cette hauteur reste dans la plage des répétitions (± 0,1 buste, 0,6 s au plus après le dernier bout). Coupe de plus de 0,7 s : l'analyse est refaite sur la zone (`cut`, `zone`, `full`) et un fait le dit. `seatOk` (row, pull, push, ohp, curl, tri) = hanche stable (`hkS` < 0,22).
- `vidFrames` : l'IA ne reçoit que les images de la zone (6 au moins, sinon tout).
- `FORM_SCH` : `certain` et `vu_sur` obligatoires par correction. `formPose` retire les corrections pas sûres, vues sur moins de 2 répétitions, ou contredites (`PoseRules.contra(A, texte)` : `seat`, `swing` si le buste bouge de moins de 15°, `ext` si le coude va à 155° ou plus) ; liste dans `R.out` ; le point vérifié contredit redevient « bien » avec la mesure ; une alerte de sécurité contredite est retirée.
- Prompt : un appui caché n'est pas absent ; s'installer ou se relever n'est pas une répétition.
- Essais : repères de MediaPipe 0.10.18 (Python, même famille de modèle) injectés dans Chromium sur la vidéo du père (zone 0,1 à 5,9 s, 3 répétitions, siège retiré, Propre) et du propriétaire (constat du coude gardé) ; 5 vidéos publiques de `idvorkin-ai-tools/form-analyzer-samples` (fente bulgare 8 répétitions = la fiche de la vidéo, swings, pistols). Pas essayé : vraie IA (pas de clé ici).

## 12.165.0 : 16 familles mesurées
- `kindOf` : `row`, `squat`, `hinge`, `push`, `ohp`, `pull`, `curl`, `tri` + `lunge` (fente, split squat, step-up), `legpress`, `thrust` (hip thrust, pont fessier), `lat` (élévations latérales debout ; pas oiseau, couché, incliné), `fraise` (frontales, pas au-dessus de la tête), `dip`, `calf` (pas inversé), `legcurl` (pas inversé/nordique), `legext` ; « press » seul : couché/incliné/marteau → `push`, assis/debout/push press → `ohp`. 742 exercices de la bibliothèque ont une famille.
- `PREF` : articulation qui compte les répétitions selon la famille (genou, hanche, cheville `an`, épaule `sh`, coude). Répétitions = `min(flex, ext)`.
- Constats : fente genou > 115° ou buste > 45° ; presse genou > 110° ; hip thrust hanche < 160° en haut ; élévations bras < 65° ou > 115° (latérales seulement de face) ; mollets amplitude < 25° ; leg curl genou > 95° / < 145° ; leg extension genou < 160° ; dips comme les développés.
- `out.deep` (squat : hanche au niveau du genou ou genou ≤ 85° ; fente, presse : genou ≤ 100° ; push, dip : coude ≤ 95°) → `contra` 'depth'. Leg extension : jambe à 165° ou plus → 'ext'.
- Conseil de tournage de face pour `lat` (`formKind`).


## Signaler une réponse (12.171.0, exigé par Google Play)
- Bouton `.cbrep` sous chaque réponse non locale du Coach (action `coach-rep` dans `coachAct`) → `aiReport('coach', question + réponse, done)` (index.html) → `reports` (`who: 'ia'`) si connecté, sinon courriel prérempli à runelift.app@gmail.com ; `m.rep = 1` gardé par `coachKeep`.
- Avertissement santé unique `hlthNote` (mentionne que le coach peut se tromper).

## Clé personnelle simplifiée (12.174.0)
- IA partagée : `GEM_SH_MAX = 5` par jour et par appareil (la limite Google du projet est commune à tous les joueurs ; une clé perso a son propre quota).
- `gemSetup` : consignes AI Studio, bouton `gem-paste` (`gemPaste` lit `navigator.clipboard` via `gemClip`, motif `GEM_KEY_RE`), saisie de `#gemk` enregistrée toute seule (`gemSaveKey(k)`, verrou `gemBusy`) ; lien `gem-aistudio` pose `gemWait`, et au retour (`visibilitychange`, 15 min) une clé copiée est proposée.
- Rappel `gemRemCard()` sous la dernière réponse du Coach quand il reste 1 à 3 demandes partagées et pas de clé ; « Plus tard » = `localStorage` `rl-gemrm` (jour).

## Coach plus juste (12.176.0)
- `coachSys` : routines (`aiPrompt`) coupées à 18 000 caractères, séances (`historyPrompt`) à 16 000 ; bloc `coachVolP()` (séries par muscle calculées par `volumeBy` : moyenne sur 4 semaines complètes + semaine en cours). Règles d'exactitude en tête des consignes ; 250 mots pour un bilan.
- `aiMe` (index.html) : « muscles les moins développés (à prioriser, pas une douleur) » au lieu de « points faibles » (le coach en déduisait des lombaires fragiles).
- Coach et `coachWhy` appellent `gemAsk` avec `best: 1` (`gemBest` : modèles sans « lite » d'abord).

## Bilan complet (12.179.0)
- Sujet `analyse` de `COACH_TOPICS` (`big: 1`) : demande en 3 sections chiffrées, jusqu'à 700 mots ; `coachAsk(q, p, {big})` → `m.big` → `gemAsk(..., {best: 1, pro: 1})`.
- `gemModels` (clé perso) : 2 Flash-Lite, 1 Flash, 1 Pro (`pv: 1`) ; `gemBest(L, {pro})` met Pro d'abord. L'IA partagée n'a pas de Pro (`GEM_SH_MODELS`).

## Vitesse du Coach (12.180.0)
- Questions courantes et `coachWhy` : ordre normal (Flash-Lite d'abord, rapide). Messages `big` (Bilan complet, Améliorer mon programme) : `best: 1` = Flash. Pro n'est plus demandé (plus d'une minute) ; il reste en dernier secours dans la liste de la clé perso.

## Vitesse et compétence (12.184.0)
- `gemThink(model, o)` : `thinkingConfig` sur toute demande Gemini (sinon Flash réfléchit jusqu'à une minute). Par défaut le minimum ; `o.think = 'low'` pour les analyses (Coach `big`, technique, fiches d'exercice). Refusé (400) → relancé sans.
- Sujets du Coach en demandes structurées (titres, chiffres, blocs) ; sujet gardé dans `m.k` ; suites par sujet `COACH_NEXT()`.

## Programme planifié (12.186.0)
- `coachPlanP()` (dans `coachSys`) : le programme que le joueur compte faire, jour par jour (horaire `S.schedule` ou cycle `weekPlan`), avec séries de travail, durée `estMin`, séries planifiées par muscle, muscles deux jours de suite. « Améliore mon programme » analyse ce bloc ; l'historique sert aux charges et aux progrès.
- 12.188.0 : en mode cycle, `coachPlanP` liste toutes les routines de `cycRs()` et compte un tour complet ramené à la semaine (× jours d'entraînement / nombre de routines), fréquence par muscle, enchaînements lus sur `cycSeq(14)` (lien avec l'horaire de Musculation). Muscles par `coachMus(nom)` (`libEntry`, épaule → `delts_f|s|r`, noms `cmN`), aussi dans `coachVolP`. `aiMe` (index.html) ne présente plus de muscles « à prioriser » (lombaires, adducteurs, avant-bras, abdos exclus). Carte ROUTINE : `coachRtDiff(body)` = nom, ajouts, retraits, séries changées.
- 12.189.0 : avant / après d'une routine remplacée : `rtDiff`, `rtDiffHtml`, `rtDiffShort` (index.html, près de `previewPaste`), mêmes règles que `applyPaste` ; carte du coach = `rtDiffShort`. Attente : `coachWaitTxt(k)`.
- Réponse coupée : `gemLast.fin` (finishReason) → `coachCutOf(t)` → `m.cut` → avertissement et `coach-redo`.

## 12.204.0 : toute la vidéo, plus rapide
- `poseTimes(d)` : toute la vidéo, 6 images par seconde, 90 au plus (avant : 12 s au milieu, d'où « 4 répétitions » sur une série de 45 s).
- Répétitions : `zig(th)` dans `PoseRules.analyze` (sommets et creux de l'articulation de l'exercice, écart ≥ 35 % de l'amplitude, puis 2e passage à 55 % de l'aller-retour médian). Les anciens seuils fixes (30 %/70 % de l'amplitude) rataient les répétitions quand l'installation élargissait l'amplitude.
- Images au coach : 45 candidates, 20 gardées (bouts des répétitions d'abord, puis réparties), plus les zooms.
- Attente : `formProg` (étape 1 mesure i/n, étape 2 coach avec temps estimé = moyenne des dernières analyses, `localStorage` `rl-formt`), bouton « Analyse en cours » avec `.cdots`.
- `FORM_NOTORSO` (calf, legcurl, legext) : consigne au coach + `formPose(R, A, hasM, kind)` retire les corrections et vérifications sur le buste, le dos, la nuque ou la tête (sauf constat mesuré ou « mauvais »).

## Corriger une séance passée (12.266.0, demande du propriétaire)
Actions du bloc PLAN : `seance_duree | date | nom | durée`, `seance_heure | date | nom | HH:MM`, `seance_serie | date | nom | exercice | n° | charge | reps`, `seance_suppr | date | nom`. `coachSess` retrouve la séance (date AAAA-MM-JJ + nom ; une seule qui correspond, sinon la seule du jour, sinon rien : pas de case). Appliquées par `coachPlanDo` (`coachHistSave` : `editedAt`, tri, caches `RC`, `PC`, `prcMemo`) ; suppression par `forgetSession` (retire aussi quêtes, coffre, boss). Toujours sur confirmation du joueur.

## Le coach peut tout faire (12.267.0, demande du propriétaire)
Actions PLAN en plus : `lancer | type | nom` (`coachLaunch` : routines, `stAll`, `tmAll`, `MED_GUIDED` ou libre, `S.cplans` ; lancée après l'application de la carte), `aliment_suppr`/`aliment_qte` (`cFood`, `fdSync`), `eau` (`F.wm`), `etirement_suppr`/`meditation_suppr` (`cLogIn`), `pesee`/`pesee_suppr`/`mesure` (`S.body`, `C_MEAS`), `reglage` (`coachSet`, liste fermée : unite, repos, sons, mode_jeu, theme, voix_coach). Retrouver par nom : `coachPick` (exact, sinon un seul qui contient le nom). Toute nouvelle chose que le joueur peut faire devrait avoir son action ici.

## Délai maximal (12.268.0)
`GEM_IDLE` (`coach.js`, 20 s) : sans rien recevoir pendant ce temps, la demande à ce modèle est coupée (erreur `slow`) et le modèle suivant essaie ; tous lents = message `gemMsg.slow`. Le flux remet le compteur à zéro à chaque morceau. `gemLoop` : 2 tours d’outils au plus. Durées des réponses du coach : `localStorage` `rl-coachms`.
