# Étirements, minuteurs d'intervalles, chronomètre

Code : `src/js/etirements/`, `src/css/etirements/` et les fichiers JS listés dans `src/domaines.json`. Dans ce texte, « `index.html` : … » veut dire « dans `src/` » (`node scripts/build.js --ou nom`). Audit, dépannage : `.claude/audits/etirements.md`.

## État : Stable
Les changements récents, du plus neuf au plus vieux (garder 8 lignes au plus, le reste est dans `.claude/journal.md`) :
- 12.272.0 : import vidéo, image des exercices inconnus (`nom_en` → `vidImgs` : `exMediaFrom` muscu, `stWgFill` étirements)
- 12.262.0 : méditations guidées, rythme refait à la demande du propriétaire (pause de 3,5 à 4,5 s seulement aux « … » du texte, rythme de la voix ailleurs, vraies durées `s: [fr, en]` dans `MED_GUIDED`, `scripts/med/repace.py`) ; **à faire : remettre les souffles de la voix (inspire, expire), il faut les WAV d’origine du propriétaire**
- 12.239.0 : 8 méditations guidées (voix Laomedeia, `MED_GUIDED`, `MedGuide`, fichiers `assets/meditation/<fr|en>/g_<id>.mp3`) et petites phrases refaites avec la même voix
- 12.185.0 : flèche ← dans les lecteurs d'étirements, d'intervalles, de méditation et du chronomètre (la séance continue), barres en bas au-dessus de celle de la muscu (`#runbars`, `runBars`, `rbAct` : temps, pause, × Terminer/Abandonner), fin en arrière-plan = lecteur rouvert
- 12.170.0 : liste illustrée ouverte d'office dans « De la bibliothèque », routines prêtes `p_hips` et `p_night`, dessins des routines prêtes
- 12.142.0 : matériel des étirements réglé une fois (`S.settings.stEq`, `stEqTxt` dans `stAiPrompt` et le contexte du coach, choix `stEqChips` dans la demande) et « Adapter à mon matériel » sur une routine (`stEqOpen`, `stEqGo` en format strict, `stEqOk` sur confirmation)
- 12.141.0 : musique Aléatoire (Lo-Fi et ambiances)
- 12.140.0 : vidéos jouées dans l'appli
- 12.109.0 : images trouvées par l'appli (bibliothèque via le nom anglais `libFind`, sinon wger.de `wgFind`/`stWgFill`, auteur affiché)
- 12.107.0 : images de l'IA filtrées (`imgOk`), demandes avec adresses en texte brut (`AI_LINK_FR`)
- 12.105.0 : « Compléter avec l'IA » (images et vidéos d'une routine existante, `stFillOpen`), GIF en priorité
- 12.103.0 : image par exercice (`it.img`, « Image : » de l'IA, champ de l'éditeur), vidéos mortes remplacées à l'ouverture (`rt.vchk`)
- 12.92.0 : planning (`S.plan.st|med`, `openPlan`), Mes méditations (`S.meds`, `openMedEdit`, `medMy`), même pause entre côtés et exercices (`stPrep`), plan IA multi-séances = une routine par séance (`stParseAIAll`), liens morts → recherche YouTube (`vidFix`), miniature de la vidéo si pas d'image (`ytThumb`), éditeur lisible (`.stedc`), musique en Web Audio (`MixAudio`) + panneau `soundPanel`
- 12.19.0 : étirements et méditation récompensés (`actGrant` : 30 XP, 5 Or, herbes, Clé ; 2 par jour)
- 12.18.2 : 10 s de préparation avant le départ (`MED_PREP`, `medp.prep`, `medBegin`, cercle `med-now`)
- 12.18.1 : phrases courtes en respiration (≤ 5 s), workflow manuel « Générer les voix de méditation »
- 12.18.0 : son de la Méditation (3 ambiances `assets/meditation/ambiances/`, `MedAmb` à 2 lecteurs avec fondus et boucle enchaînée, voix guidée `MedVoice` fr / en + repli voix du téléphone, `medCues`, panneau `#medaud`, `rl-med` + voice / vv / av), test `meditation-audio-browser`
- 12.17.0 : onglet Méditation (méditation libre 5–30 min ou ∞, cloche Web Audio, ambiance Lo-Fi, respiration guidée cohérence / carrée / 4-7-8, historique), barre à 5 sous-onglets qui défile
- 12.16.7 : Historique Étirements (carte Cette semaine cliquable)
- 12.16.6 : finitions (en-tête du minuteur sans série, cercle plus grand, consignes longues en fondu + « Lire la suite », -15/+15 cachés en réps)
- 12.16.5 : Intervalles refait (accueil, minuteur plein écran à la couleur d'étape, chronomètre à cadran, éditeur plein écran)
- 12.16.3 : accueil refait (semaine sur une ligne, vedette en haut, Étirement libre repliable, « + Nouvelle » regroupe les 4 créations, badges de durée, carrousel)
- 12.16.2 : Étirement libre dans le même lecteur que les routines (Tour X / Y, Reste MM:SS, ∞)
- 12.16.1 : paysage sans débordement, carte de consignes si pas d'image, Lo-Fi en boucle + choix de piste / Aucune musique, × regroupe les sorties
- 12.16.0 : lecteur plein écran refait (maquettes, portrait et paysage 2 colonnes, sans défilement), boutons ? et •••, Wake Lock, musique Lo-Fi (3 pistes)
- 12.15.10 : « Modifier » une séance d'étirements passée (nom, date, durée)
- 12.14.5 : Étirement libre (minuteur sans routine) ; import d'une vidéo YouTube via Gemini, lien au moment exact

## Points d'entrée (ancien index)
- `index.html` : `vStretch`, `vStPlay`, `vTimers`, `vMed`

## 12.185.0 : barres des séances en cours
- Flèche ← dans les 4 lecteurs (Étirements `st-back`, Intervalles, Méditation, Chronomètre : `close`) : retour à l'écran d'avant, la séance continue. Le geste retour du téléphone fait pareil. Terminer / Abandonner : menu ••• du lecteur (`openStMore`, `tm-x` → `tmExitAsk`, `med-x` → `medExitAsk`) ou × de la barre.
- Barres `#runbars` (`runBars`, `updRunbars` toutes les 500 ms et à chaque `render`/`modal`/`closeModal`, `rbAct`, actions `rb-go`/`rb-pause`/`rb-x`) au-dessus de `#wobar` (`--wobh`, `--rbh` posés par `rbFit`) ; cachées dans le lecteur d'étirements (`stimm`) et pendant la saisie du Coach ; `wobFree` les compte.
- Lecteurs en fenêtre : `tmModal`/`tmShow`, `medModal`/`medShow` ; fermer n'arrête plus (onclose : seulement si fini) ; `tm-quit` → `stopTimerRun`, `med-quit` → `medStop`. Fini pendant que le lecteur est fermé (`tmFinish`, `medFinish`) : il se rouvre sur le résumé. Lancer un 2e minuteur ou une 2e méditation demande d'arrêter le premier.
- Pause et « Fait » partagés : `stPauseTog`, `stNextStep`, `tmPauseTog`, `tmDoneStep`, `medPauseTog`, `chrTog` ; chrono remis à zéro par `chr-zero`. `st-done` (fin) et `st-quit` depuis la barre gardent l'écran d'avant.
- Test : `tests/runbar-browser.js`.

## 12.128.0 : fin de l'audit du 15 décembre
- Méditation hors ligne : `sw.js` garde les voix guidées et la dernière ambiance écoutée (`carnet-med`), servies sans réseau.

## 12.127.0 : audit du 15 décembre
- `actGain` ne renvoie plus rien : les récompenses de jeu des étirements et méditations ne s'affichent que dans le bilan (choix du propriétaire).

## Fichiers clés
- `index.html` « Étirements et mobilité (minuteur guidé) » : routines d'étirement, éditeur, lecteur guidé.
- `index.html` « Routine écrite par une IA (Markdown ou texte libre…) » : import d'une routine d'étirement collée.
- `index.html` « Minuteurs d'intervalles (style « Interval Timer ») » : éditeur et lecteur plein écran (`TM_PRESETS`, `TM_COL`).
- `index.html` « Chronomètre », « Sélection multiple : minuteurs et étirements ».
- `index.html` « Étirement libre » : `STF_H`/`STF_R`/`STF_N`, `stfCard` (carte en haut de l'écran Étirements). Depuis 12.16.2 : `stFreeGo` lance le lecteur des étirements avec `stFreeRt` (`rt.free = {h, r, n}`, n = 0 : illimité via `stFreeMore`), affichage `stFreeLeft`/`stMmss`/`stFreeNext` ; journal par `stFinish` (≥ 30 s, `rid: 'st_free'`). `stFreeTimer` et `stfLog` (lecteur des minuteurs) restent seulement pour finir une séance libre commencée avant 12.16.2.
- `index.html` « Routine tirée d'une vidéo YouTube (réponse de Gemini) » : `vidPrompt`, `vidParse` (JSON entouré de texte ou de ```, virgules en trop, guillemets typographiques, clés fr/en, sinon lignes « 01:15 Nom · 30 s »), aperçu modifiable `openVidImport`/`vidDraw`/`vidIn`/`vidSave`, `vidToStretch`, `vidToRoutine`, lien `ytAt` (YouTube → `watch?v=…&t=secondes`, autre site → `t=`), bouton `vidBtn`.
- Étirement : `yt` (lien) + `ts` (début en secondes), modifiables dans l'éditeur (`data-styt`, `data-stts`) ; la fiche, le lecteur guidé et l'éditeur ouvrent la vidéo au bon moment.
- Préréglages : `ST_PRESETS`.
- Lecteur guidé (12.16, `vStPlay` / `stHtml` / `stDraw`) : plein écran immersif (`body.stimm` masque en-tête et barre du bas ; `#app` sans `will-change` sinon le `position:fixed` est piégé), paysage en 2 colonnes (`@media (orientation: landscape)`). Couleur de phase `--ph` / `--ph-ink` (`--warm` + `--warm-ink` pour Prépare-toi, accent sinon). Tiroirs `openStHelp` (pause auto, reprise à la fermeture), `openStMore` (ajouter une série), `openStExit` (× : terminer, abandonner, continuer). Sans image : `stHowHtml` (carte `.sthow`, fondu + « Lire la suite » via `stHowFit` si trop long) ou `art-none`. Wake Lock `stWakeOn` (repris au retour au premier plan).
- Musique Lo-Fi : `LOFI` + `Lofi` (`assets/lofi/*.mp3`, 80 kb/s, hors du préchargement du service worker), piste en boucle, choix gardé dans `localStorage` `rl-lofi` ({i, off} ; off = « Aucune musique »).

- Accueil (12.16.3) : `vStretch0` (`.sthome`, classes `sh-*`) ; carte libre repliable `stfCard` (`stfOpen`, `stf-tog`, `stfSum`) ; menu de création `openStNewMenu` (`st-newmenu`, `stn-pick`).

- Intervalles (12.16.5) : accueil `vTimers` (`chrCard`, `tmCard`, `openTmNewMenu`) ; minuteur `startTimerRun`/`tmDraw` dans `#tmplayer` plein écran (classes du lecteur d'étirements + `tmrun`, couleur d'étape `--ph`) ; chronomètre `chrOpen`/`chrDraw`/`chrDial` dans `#chrplayer` (classes `sw-*`, pas `ch*` : déjà pris par les défis) ; éditeur `openTmEdit`/`renderTmEdit`/`tmStepCard` dans `#tmedit` (classes `tme-*`). Wake Lock commun `tmWakeOn`/`tmWakeOff`.

- **Rythme des méditations guidées (12.262.0, demande du propriétaire)** : plus de durée ronde. `scripts/med/repace.py` a refait les 16 fichiers : silence d'origine de la voix après une virgule ou une phrase (1,2 s au plus), pause de respiration de 3,5 s à chaque « … » du texte (4,5 s en fin de paragraphe), rien d'autre. Ne jamais ré-étirer tous les silences pour atteindre une durée (c'était le défaut de la 12.239.0 : 2 s de vide après chaque bout de phrase). `MED_GUIDED[i].s = [fr, en]` = vraies secondes (`medGSec`), carte en minutes arrondies, `medp.dur` repris du fichier par `MedGuide` (`onloadedmetadata`). Transcriptions des morceaux dans `scripts/med/asr/` (Whisper small, sherpa-onnx). **À refaire avec les WAV d'origine** : garder les souffles de la voix (inspire, expire) que `build_audio.py` coupe (seuil de silence à 2 % du maximum) ; le propriétaire les veut.
- **Méditations guidées (12.239.0, choix du propriétaire)** : `MED_GUIDED` (8 : souffle, scan, apres, avant, stress, sommeil, reveil, gratitude ; durée : voir la ligne au-dessus), cartes `med-g` en haut de `vMed`, `medStart('g_<id>')` (`medp.g`, `pid` = `g_<id>`). Un fichier par méditation et par langue, `assets/meditation/<fr|en>/g_<id>.mp3`, voix **Laomedeia** (Gemini TTS, AI Studio), silences refaits en 12.262.0. `MedGuide` prend le fichier en entier (fetch → blob, donc gardé hors ligne par `sw.js`), le joue par un `<audio>` relié au volume Voix (`vv`) ; `medEl()` = temps du fichier, la fin vient de `onended` ; pas d'`intro`, de `fin` ni de cloche aux 5 min ; l'ambiance joue baissée (`MedAmb.duck(.6)`). Textes : `scripts/med/texts.py` (consignes de voix `STYLE_FR` / `STYLE_EN`) ; audio : `scripts/med/build_audio.py` à partir des WAV du propriétaire (non gardés dans le dépôt), qui refait aussi les 15 petites phrases `MED_VO` (un WAV par langue, coupé aux 14 plus longs silences). Pas encore dans le Planning. Test `tests/meditation-guided-browser.js`.
- Méditation (12.17.0, section « 12.17 : Méditation ») : vue `med` = `vMed` (`medWeek`, durées `MED_DURS`, cloche `MED_BELLS` + `medBell()` synthétisée en Web Audio, ambiances `MED_TRACKS` = Silence + a1 / a2 / a3 dans `assets/meditation/ambiances/ambiance-1..3.mp3`, lecteur `MedAmb`), respiration `BREATH` (coh, box, 478 ; ordre `BR_ORDER` ; textes `BR_TXT`). Séance `medStart(kind)` dans `#medplayer` plein écran (classes du lecteur + `medrun`, cercle `.md-breath`/`#mdorb` mis à l'échelle par `medTick` dans une boucle rAF), `medFinish` enregistre `S.medLog` {id, date, kind, name, sec} si ≥ 30 s. Réglages `localStorage` `rl-med` {dur, bell, snd, vib, voice, vv, av} (ancienne piste Lo-Fi → a1). 12.18.0 : `MedAmb` = 2 lecteurs par piste (Web Audio `GainNode`, sinon `volume`), fondu 1,5 s (`MED_FADE`) au départ, en pause, à la fin, boucle en fondu enchaîné de 3 s (`MED_XLOOP`), baisse pendant la voix (`duck`) ; `MedVoice` = mp3 de `assets/meditation/<fr|en>/<clé>.mp3` décodés au départ (`preload`, `unlock` au clic Démarrer), repli `speechSynthesis` si la langue existe, sinon silence ; textes `MED_VO`. Méditation libre : `medCues(dur)` (intro, `recup_apres` / `focus_avant` selon la journée, détente du corps, `pensee` espacée, `fin` 11 s avant la fin ou à « Terminer ») ; respiration : inspire / retiens / expire au changement de phase dans `medTick`. Bouton « Ambiance » (`med-aud`) → panneau `#medaud` (`medAudHtml`, `data-medtg`, `data-medvol`, `med-trk`) ; Wake Lock relâché en pause. Les Étirements gardent `LOFI`. Voix : depuis 12.239.0 `scripts/med/build_audio.py` (voix Laomedeia ; l'ancien générateur edge-tts est retiré). 12.18.2 : préparation de 10 s (`MED_PREP`, `medp.prep`, `medPrepLeft`, `medBegin`, action `med-now` sur le cercle, `.md-hint`) ; `intro` dite pendant la préparation. 12.18.1 : `brVoKey(k, sec)` = phrase `*_court` si la phase dure 5 s ou moins. Actions `med-*`. Historique : `ahist` k=med.
- Historique Étirements (12.16.7) : vue `ahist` k=stretch (`vActHist`, `AH_SRC.stretch`), ouverte par la carte « Cette semaine ».

## Points d'entrée
- Vues : `vStretch`, `vStretch0`, `vStretchSel`, `vStPlay`, `vTimers`.
- Depuis l'historique : détail d'une séance d'étirements avec copie des exercices ; « Modifier » (`openStHistEdit`, `sthist-save`) corrige nom, date et durée.

## Dépendances
- Sons et écran allumé : partagés avec le minuteur de repos (`musculation.md`).
- Sauvegarde : étirements et minuteurs en cours sont synchronisés entre appareils (`synchro.md`).
- Compagnon : il peut s'afficher sur le minuteur (réglage « Minuteur et son »).
- Jeu (12.19) : `stFinish`, `stfLog` et `medFinish` appellent `actGrant('st' | 'med', {id, sec})` : 30 XP, 5 Or, herbes, XP du familier, 1 Clé à la première du jour ; 2 séances récompensées par jour et par type, 2 min au moins (`RuneliftV2.ACT`). `S.medLog` compte aussi pour l'attaque « Méditation » du raid.
- Récupération : la carte des muscles propose des étirements ciblés (`progres.md`).
- Musculation : l'import vidéo crée aussi des routines (`S.routines`, champs `vid` + `vt`, `musculation.md`) ; ouvert aussi depuis l'Assistant IA et reconnu par « Coller » (`applyPaste`).

## Tests
- `tests/meditation-audio-browser.js` (12.18.0 : ambiances, fondus, boucle, voix, panneau Son).
- `tests/meditation-browser.js` (barre à 5 onglets, accueil, réglages, séance libre, respiration, sortie, paysage, anglais).
- `tests/intervals-browser.js` (accueil, minuteur, chronomètre, éditeur ; 360/390 px et paysage), `tests/stretch-player-browser.js` (lecteur plein écran : 360/390 px, paysage 844 et 740, boutons, Lo-Fi), `tests/workout-polish-browser.js` (minuteur), `tests/data-integrity.js` (reprise sur un autre appareil), `tests/en-scan.js`.
- `tests/video-import.test.js` (moments, liens `&t=`, parsing du bloc Gemini, conversions, synchro, minuteur libre), `tests/stretch-video-browser.js` (étirement libre, import étirements et musculation, 320 px, fr et en ; `RUNELIFT_LOCAL_FILES=1` pour le lancer sans serveur).

## 12.92.0
- Planning : `S.plan.st` / `S.plan.med` (`openPlan`, `plDraw`, `plAct`, `plToday`, `plDone`), affiché par la vue Jour (`vDay`). Bouton calendrier à côté de « Nouvelle » (Étirements) et de « Créer » (Méditation).
- Mes méditations : `S.meds` (`openMedEdit`, `mdDraw`, `medMine`, `medMy`) ; `medStart(kind, {dur, n, pid})` ; `medOv` (réglages de la méditation perso pendant la séance, effacé par `medStop` et un départ normal ; `medPref0` = réglages gardés).
- Pause entre les côtés = `stPrep()` (avant : 3 s fixes).
- IA : `stParseAIAll` (une routine par séance), `vidFix`/`ytCheck`/`ytSearch` après l'ajout ; `ytThumb` = image d'un exercice inconnu (`stItImg`, `stImg` → `.stgif.yt` + bouton `.styt`).
- Éditeur : cartes `.reo.stedc` (ne plus utiliser `.stcard`, réservé à la grande image du lecteur).
- Musique Lo-Fi et ambiances : `mkAudio` (Web Audio, ne coupe plus la musique du téléphone), volume `S.settings.lofiVol`, panneau `soundPanel`.
- 12.103.0 : `it.img` (image ou GIF d'un exercice) : lu par `stParseAI` (champ « Image : » ou 1re adresse .jpg/.png/.gif), modifiable dans l'éditeur (`data-stimg`), prioritaire dans `stItImg`, `stItBig`, `stImg`. L'invite IA demande une vraie image et une vraie vidéo explicative. `openStDetail` vérifie les vidéos une fois par routine (`rt.vchk`, `vidFix`).
- 12.105.0 : « Compléter avec l'IA » (menu d'une routine perso, action `st-aifill`) : `stFillPrompt` (liste numérotée), `stFillApply` (réponse lue par `stParseAI`, associée par numéro sinon par nom ; ne change que `img` et `yt`). L'invite demande un GIF animé en priorité.
- 12.107.0 : `imgOk` filtre toute image (`it.img`, champ de l'éditeur) ; `AI_LINK_FR`/`AI_LINK_EN` (adresses en texte brut, fichier image, sinon « aucune ») dans `stAiPrompt` et `stFillPrompt` ; la vidéo vient de la ligne « Vidéo » (`vidF`).
- 12.109.0 : « Nom anglais : » (`it.en`) → `libFind` → `it.lib` ; sinon `stWgFill` (wger.de, `it.wg`, auteur `wgBy` sur l'image du lecteur et de la fiche).

- Fiche d'un exercice (12.123.0) : `stExOpen(id, i)` depuis la liste de `openStDetail` ; `stExGo` (commencer ici), `stExEdit`, `stExPhoto` (`exmPut`), `stExUrl` (`it.img`, vérifiée par `imgCheck`).

## 12.140.0 : vidéos dans l'appli
- Écouteur de clic en capture (après `vidBtn`) : tout `<a>` vers une vidéo → `vidOpen` (fenêtre `#vidp`) ; `data-ext` = sortir vraiment de l'appli. `vidEmb(url)` : YouTube, TikTok (`/video/ID`), Instagram, Vimeo, mp4 ; les liens courts `vm.tiktok.com` ouvrent encore leur site.
- `vidPause` : minuteur et Lo-Fi en pause ; la musique repart avec le minuteur (`vidLofi`, `vidLofiBack`).
- Recherche YouTube (`ytQ`) : `vidFindOpen` → `vidKeep` → `vidSwap` remplace dans `S.stretches`, la séance en cours, `S.routines`, `S.active`, `S.exYt`.

## 12.141.0 : musique Aléatoire
- `mixOrder(liste, dernière)` : ordre mélangé, jamais deux fois la même de suite. Lo-Fi : `sh` dans `rl-lofi` (vrai si rien n'a jamais été choisi), événement `ended` → piste suivante, décodée 15 s avant la fin.
- Méditation : `snd: 'mix'` (aussi dans « Mes méditations ») ; `MedAmb` garde un seul lecteur, charge la suivante 25 s avant la fin, fondu `MED_XLOOP` ; suivante introuvable = la piste en cours reprend. Par défaut : inchangé.

## 12.142.0 : matériel des étirements
- `S.settings.stEq` : `mat` (tapis seulement), `home` (tapis + mur, chaise, serviette), `band` (tapis + élastique), vide = tout. `stEqTxt()` est ajouté à `stAiPrompt` (création par l'IA) et au contexte du coach.
- Menu d'une routine perso : « Adapter à mon matériel » (`stEqOpen`) : Gemini liste seulement les exercices à changer (`ST_EQ_SCH`), aperçu à cocher, `stEqOk` garde séries et durées, efface image et vidéo de l'exercice changé puis les cherche de nouveau.

## Import vidéo en plusieurs séances (12.271.0)
`vidParse` rend `groups` (noms des séances) et `x.g` (séance de chaque exercice) quand le JSON a `seances`/`sessions`/`jours` ou un champ `jour` par exercice ; `vidSave` crée une routine par séance (dossier au nom du programme ; étirements : une routine d’étirement par séance) et, si `#vidcyc` est coché, met ces routines en cycle (`S.cycle`). Sans plusieurs séances, rien ne change.
