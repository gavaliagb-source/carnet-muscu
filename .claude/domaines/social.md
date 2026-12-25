# Social : amis, fil, défis, ligues

Code : `src/js/social/`, `src/css/social/` et les fichiers JS listés dans `src/domaines.json`. Dans ce texte, « `index.html` : … » veut dire « dans `src/` » (`node scripts/build.js --ou nom`). Audit, dépannage : `.claude/audits/social.md`.

## État : Stable
- **Choix avant la 1re utilisation (2026-12-23)** : `goShare` indéfini = rien n'est montré (`invisNow`). Au 1er départ de séance avec des amis en ligne, `frGo` ouvre `shChoose` (Oui : `goShare` + En direct ; Non : `invis`). Classement mondial et ligues : seulement par « Rejoindre les ligues » (`lbJ`) ; `lbMigS` (etat.js, dans `migrate`) sort une fois les inscrits automatiques et `lbClean` efface leur fiche `lb/{uid}`. Partage public d'un exercice décoché de base (`xsSh`).
- **Mode invisible** (`src/js/social/invisible.js`, `invisNow()`) : `S.settings.invis` (Réglages > Notifications et rappels > Amis, géré dans `evenements.js` `data-set=invis`) ou `S.active.inv` (bouton œil `wo-invis` de la barre de séance, `vWorkout`, visible si on a des amis). Invisible : `frGo` n'envoie rien, `liveState()` rend `null` (`liveSync(true)` efface « En direct » tout de suite), `frSocial` n'ajoute pas `o.lw`. La séance finie reste visible (fil, défis, classements). Test `tests/invisible-browser.js`.
Les changements récents, du plus neuf au plus vieux (garder 8 lignes au plus, le reste est dans `.claude/journal.md`) :
- Décisions du propriétaire du 25 déc. 2026 (audit) : code d'ami écrit avec la fiche du joueur dans la même opération (`fbEnsureCode`), 5 chiffres quand le préfixe est presque plein (`FBCODE`, `frCodeOf` acceptent 4 ou 5 chiffres) ; `fbPublish` n'écrit plus jamais un code vide. Ligues : `lgJoin` écrit une fiche témoin `lg/{semaine_ligue}/j/{moi}` avec le compteur (un joueur compte une fois, même rang sur un autre appareil), la liste `S.lg.j` sert à effacer les vieilles (plus de 14 jours) et à la suppression du compte. Classements « pour le plaisir » : écrit dans les conditions.
- Audit du 25 déc. 2026, lot 2 : la séance en cours est écrite dans `users/{moi}/x/live` (`liveSync` : début et fin tout de suite, sinon une fois par minute, rien à l'ouverture sans séance grâce à `LIVE_KEY`) ; une seule écoute par ami sur la collection `x` (`fbWatch` : `soc` et `live`, `frLiveX`, `liveIn`) ; `frLive` prend la plus récente des deux sources, l'ancien champ `live` de la carte restant lu pour les amis pas à jour. Liste de blocage aussi en ligne (`blkSync` → `blk/{moi}`, signature `fr.blkS`). `inboxAdd` n'essaie plus d'écrire à un ami qui ne m'a pas ajouté (`INBOX_OPEN`, `f.err`).
- 12.300.1 : anneaux animés aussi dans les listes (dès 26 px) et pendant le défilement ; `rgSlow` revient aux images fixes sur un téléphone lent
- 12.300.0 : course « Premier à… » (`course.js`, `CRS`, défi `k: 'race'`) : pompes, squats, fentes, burpees et planche comptés seulement par la caméra (`gage-cam.js`, `ggC.race`), cardio et km par les vraies séances ; passages dans `S.race`, score unique dans `cp` (arrivé = but + 1 + secondes d’avance), `crEnd` arrête la course au premier arrivé. Gage écrit par le joueur (`c.gx`, `ggX`, `ggOwn`). Défis `v: 4` : marche = moitié (`chPts`), Régularité = jours actifs (`wcAct`) ; les défis déjà en cours gardent l’ancien calcul. Les défis et gages d’avant sont gardés (choix du propriétaire)
- 12.298.0 : 12 emblèmes (`emblemes.js` : `EM_FX`, `emDraw`, `emScan`), un par anneau avec la même condition (`COS.emblem` lit `FRAMES`) ; `emblemOf(id, true)` = animé (profil, fiche), sans `true` = image fixe `emb/<id>.webp`. Les blasons de guilde (`GLD_CREST`, `EMB_IMG`) sont à part ; plus d’emblème au niveau 6 de guilde
- 12.297.0 : 12 victoires (fête plein écran, `victoires.js` : `VI_FX`, `viPlay`, `viDraw`, `viWarm`), une par anneau avec la même condition (`COS.cele` lit `FRAMES`) ; jouées par `confetti(true)` seulement : fin de séance (musculation, étirements, intervalles) et essai dans l’Armurerie. `confetti()` ailleurs = confettis simples ; vignettes `vic/` refaites avec `node scripts/anneaux.js`
- 12.296.0 : 12 auras (effet quand on coche une série, `auras.js` : `AU_FX`, `auPlay`, `auDraw`, `setFx`), une par anneau avec la même condition (`COS.fx` lit `FRAMES`) ; vignettes `aura/` refaites avec `node scripts/anneaux.js`
- 12.295.0 : 12 anneaux de couleur autour de la photo (`anneaux.js` : `RG_FX` un programme WebGL par anneau, `rgScan` les pose dès que la classe `frm-<id>` arrive, `rgTick` les anime) à la place des 36 anciens cadres ; `FRAMES` : 6 par niveau, 6 par boss du mois battus (`r: {b: n}`) ; Or rendu (`rgRefund`) ; images fixes `ring/` refaites avec `node scripts/anneaux.js`
- 12.288.0 : relecture complète : `safeCard` contrôle défis et gages, `fbUnshare`, boîte de réception qui se rouvre, listes de joueurs limitées dans `firestore.rules`
- 12.223.0 : partage par petit lien (routines, programmes, minuteurs, étirements : Firestore `shares`, page `runelift.web.app/p/<id>` dans `hosting/`, import complet)
- 12.225.0 : copie fidèle (notes, séries sans charges, exercices renommés ou créés, photos du joueur dans Firestore `shimg`)
- 12.227.0 : le partage part d'ami à ami dans l'appli (`shDeliver`, boîte de réception type `sh`), plus par lien
- 12.203.0 : gage devant la caméra (`gage-cam.js`, `GageCount`, `PoseKit.live`), essai dans le mode test
- 12.209.0 : suit la bonne personne (`ggCamWho`), « Vérifié par la caméra » (`gv`), pompes de face essayées sur le téléphone du propriétaire (7 sur 7)
- 12.171.0 : règles de la communauté acceptées une fois avant d'écrire en ligne (`ugcGate` : chat, commentaire, pseudo, partage d'exercice, activer les amis ; 16 ans et plus via `S.settings.dob`, `S.settings.ugcOk`), signaler un membre depuis le chat de guilde (`gc-who` → `usr-rep`, `gcLastOf`), signaler une réponse du Coach (`aiReport`, `reports` avec `who: 'ia'`)
- 12.151.0 : bannissement de tout ce qui est en ligne (règle `free()` sur chaque écriture), signalements de joueurs lus dans l'écran Modération
- 12.17.7 : onglet Amis refait (doublons retirés dans `FRS()`, barre d'amis bord à bord, carte Défis `.chcard`, classement `.frrank` sans ligne d'état, Lancer un défi `.chseg`, Commentaires `#cmsheet`, détail `.frx`, confidentialité `.privrow` / `.frstop`)
- 12.15.7 : « En direct » à jour au retour dans l'appli (connexion Firestore rouverte, écoutes recréées après erreur) ; Amis par code court Firebase, signalement et blocage

## Points d'entrée (ancien index)
- `moderation.js` ; `index.html` : `vFriends`, `vWorld`, `vGLeague`

## 12.127.0 : audit du 15 décembre
- Boîte de réception : `inboxAdd(to, data)` remplace tous les `.add()` ; identifiant imposé `<expéditeur>_<minuit UTC en ms>_<0-9>` (10 messages par jour d'un joueur à un autre ; numéro pris = essai suivant ; `localStorage` `rl-inb`).
- Fiche `users/{uid}` lisible par les amis seulement (liste `fr`), champs permis `userKeys()` ; photos partagées à emplacements fixes `s0-s7` et `p0-p7` (`fbPhOut`, `fr.phSlot`), la fiche garde `pi = "s3-<empreinte>"` et `frpGet` lit le document `s3`.

## Fichiers clés
- `index.html` « Amis », « Amis via Firebase (… code court permanent) », « Passage obligatoire au nouveau système d'amis ».
- `index.html` « @pseudo, demandes d'ami et notifications », « Parrainage ».
- `index.html` « Carte de séance du fil (inspirée de Hevy et Strava) », « Commentaires », « Ce que ma carte publie en plus ».
- `index.html` « Défis entre amis », « Gage ».
- `index.html` « En direct : qui s'entraîne en ce moment », « Classement mondial (optionnel) », « Ligues de la semaine ».
- `index.html` « Signaler et bloquer », « Filtre de mots » (`W_SLUR`, `W_SWEAR`), « Sécurité : données écrites par d'autres personnes ».
- `index.html` « Fiche sociale à part : users/{uid}/x/soc », « Photos des amis hors de la fiche ».

## Points d'entrée
- Vues : `vFriends`, `vWorld`, `vGLeague`, `vNotifs`.
- Firebase : `fbDb()`, `fbMe()` ; fiche publique dans `users/{uid}`.

## Dépendances
- Musculation : une séance terminée publie la carte du fil.
- Guilde : même compte Firebase, fiches séparées (`guilde.md`).
- Économie : défis et parrainage paient en Or.
- Toucher une notification : `notifDestination` (selon la sorte, sinon le texte avec `NTF_LINKS`) puis `notifShow`, dans `notifications-liens.js`. Pas de sujet = marquée lue, pas de flèche.
- Notifications push : `android.md`.

## Tests
- `tests/guild-chat.test.js`, `tests/guild-chat-browser.js`, `tests/data-integrity.js`.

## Pièges
- Tout texte venu d'un autre joueur est échappé et filtré.
- Signalement et blocage sont exigés par Google Play : ne pas les retirer.

## Refonte 12.17.7
- `FRS()` retire les doublons de `fr.list` (même code `c`) à chaque lecture : défis, barre d'amis, classement et fil n'affichent un ami qu'une fois.
- `vFriends` : barre `.frlist` bord à bord ; `chCard` = `.chcard` (titre, bouton `.chgo`, historique, règles) ; `frRanking` = `.frrank` (plus de ligne « Pas encore de niveau ») ; confidentialité en `.mgrp` de `.privrow` (`fr-hide`) et `.frstop`.
- Feuilles : `chNew` et `frCmOpen` avec `shHead` (`#chnew`, `#cmsheet`, envoi = icône `send`), détail d'un ami (`fr-who`) avec `.frx`. Le × `.btn.sm[data-act="close"]` des en-têtes `.row.between` a partout le style rond de `.fsx`.
- Test : `tests/amis-browser.js`.

## Modération (12.151.0, `moderation.js`, actions `mod-…` → `mdrAct`)
- `xrep/{fiche}_{uid}` (fiche = `exos` ou `lib_{id}`), `reports/{id}` (joueurs, `repSend`) ; `mod/{uid}` = `{ban, n, why, ts}`. Droits : `mod/{uid}.adm = true`, créé seulement à la main dans la console, jamais par l'appli.
- `mdrLoad` (8 s après l'ouverture, une lecture par 12 h, `localStorage` `rl-mod`) → `mdrBan()` lu par `frOn`, `lbPush`, `gldCreate`, `gldJoin`, `xsPublish`, et les vues `MDR_SOC` (remplacées par `mdrCard`). Le vrai blocage est dans les règles : `free()` (une lecture de plus par écriture en ligne). Toute nouvelle écriture en ligne doit passer par `free()`.
- Écran : `mdrOpen` / `mdrDraw` / `mdrDo` (ok, del, warn, ban) ; `mdrPurge` efface `exos`, `exoimg`, `lb`, `users`, jamais `private`. 3 avertissements = banni. Photo chargée et montrée seulement au toucher.
- Limite connue : un banni peut revenir avec un autre compte Google.

## 12.159.0
- `mdrFresh()` : avertissements et droits relus à l'ouverture de « Confidentialité et compte » (une lecture par minute au plus), en plus des 12 h.

## Partage d'ami à ami (12.227.0)
- Message de boîte de réception type `sh` (`inboxPayload` : `id` = document `shares/<id>`, `k` = r, f, t ou s, `n` = titre) ; envoi `shDeliver` / `shSendTo`, réception `fbInboxMsg` → notification `sh`, fenêtre `shInShow` ; détail dans `coach.md`.

## Exigences Google Play (12.171.0)
- `ugcGate()` (index.html) : règles de la communauté (`UGC_RULES`) acceptées une fois (`S.settings.ugcOk`) avant `gcSend` (guild.js), `fr-cm-send`, `h-save`, `xsPublish` (exos-share.js, la publication silencieuse attend l'acceptation), `fbStart` ; refus sans fenêtre si `S.settings.dob` donne moins de 16 ans. Revoir : Réglages → Confidentialité → Règles de la communauté (`ugc-rules`).
- Chat de guilde : `gc-who` propose « Signaler ses messages » (`usr-rep`, `data-x="chat"`, `gcLastOf(uid)` = 3 derniers messages) et « Masquer ses messages ».
- Réponse de l'IA signalée : `reports` avec `who: 'ia'`, `why` = `ia_dang|ia_faux|ia_choc|ia_autre` (`AI_REP_WHY`, lu par `mdrWhy`) ; l'écran Modération n'offre que « Réglé ».

## Gage devant la caméra (12.203.0, `gage-cam.js`)
- `ggc-open` → `ggCamOpen(id)` → `ggCamGo` (caméra, `PoseKit.live`) → `ggCamLoop` ; `GageCount.make(genre).push(ms, p, w)` (pur, `tests/gage-cam.test.js`) compte avec les repères 3D. Genres : `GageCount.KIND`, un par gage de `GG` (tout nouveau gage doit y être).
- Répétition = haut, bas, haut. De côté, seul le bras le mieux vu compte. Téléphone lent (moins de 6 images par seconde) : `slow`, une seule image suffit.
- 12.209.0 : `ggCamWho` garde le joueur (le plus grand, au centre : `GageCount.better`) ; jamais de vérification pendant une série. Moins de 42 % de l'image depuis 4 s = quelqu'un au fond, pas compté. `S.gageCam[id]` = fait devant la caméra → champ `gv` de la fiche sociale → `ggTheirs().cam`.
- Compte gardé à la fermeture (`ggCamKeep` → `S.gageAdd`). Aucune image gardée ni envoyée. Mode test : `ggc-lab` → `ggCamOpen('', g)`, rien d'enregistré (`free`).
