# Audit : Amis, fil, défis, ligues, partage, modération

Amis, fil, commentaires, défis, gages, ligues, classements, partage, récompenses, modération.
Comment c'est fait : `.claude/domaines/social.md`.

## Fragile (à lire avant de toucher)
- Ligues (25 déc. 2026) : le compteur `lg` et la fiche témoin `j` partent dans LA MÊME opération (`lgJoin`). Les règles finiront par refuser un compteur qui monte sans elle (branche de règles en attente) : ne jamais remettre une écriture du compteur seule. Code d'ami : même principe, `codes` et le champ `code` de la fiche partent ensemble (`fbEnsureCode`), et le code ne change plus une fois posé.
- Loi 25 art. 9.1 : aucun partage avec d'autres joueurs ne doit être actif sans geste du joueur (pas de valeur par défaut « oui »). Ne jamais appeler `save()` au chargement d'un fichier : `S` n'est peut-être pas encore chargé et la sauvegarde serait écrasée (passer par `migrate`).
- Mode invisible : tout nouvel endroit qui montre aux amis la séance EN COURS doit tester `invisNow()` (aujourd'hui `frGo`, `liveState`, `frSocial` `o.lw`). `tests/invisible-browser.js` le vérifie.
- Un nouveau champ de message doit être ajouté à la règle `inbox` de `firestore.rules`, sinon le message est refusé en silence. Depuis le 25 déc. 2026, un nouveau TYPE de message qui doit pouvoir venir d'un inconnu doit aussi être ajouté à la liste de la règle et à `INBOX_OPEN` : tous les autres exigent d'être dans la liste d'amis du destinataire (champ `fr` de sa fiche), et une personne bloquée (`blk/{uid}`, `blkSync`) ne peut plus rien envoyer.
- Séance en direct : écrite dans la petite fiche `x/live`, jamais dans la carte d'ami (chaque ami à l'écoute retéléchargeait la carte entière à chaque série). Tout nouvel état « en ce moment » va dans cette fiche, pas dans `users/{uid}`.
- **Règle du propriétaire (26 déc. 2026) : peu importe comment on prend l'entraînement de quelqu'un, tout est pareil sauf les charges.** Une seule façon de faire : `copie-seance.js` (`sessR` / `sessSt` → `sharePack` → `shares/<id>`, numéro `sh` dans `x/live`, `S.history[].sh`, `S.stretchLog[].sh` et la carte) ; chez l'ami `sessGet` → `sessEx` / `shStIn`. Tout nouveau champ d'exercice ou d'étirement doit passer par `shMedia` / `stMedia` (envoi), `cleanEx` / `cleanStretch` (contrôle) et `shImpEx` / `shStIn` (réception), sinon il se perd. Jamais de charge (`sessR`), notes et photos seulement si `S.settings.shPers`. `v` de `x/live` : 10 champs au plus (règle Firestore).
- Tout texte venu d'un autre joueur est échappé (`esc`) et filtré.
- Signaler, bloquer, règles de la communauté : exigés par Google Play.
- Toute écriture nouvelle passe par `ugcGate`.

- Anneaux : en grand (56 px et plus) un canvas posé par-dessus la photo, en petit une image fixe en `border-image` qui dépasse sans rien déplacer. Un parent en `overflow: hidden` les coupe : laisser de la marge. Tous partagent un seul contexte WebGL (`rgGl`) ; sans WebGL ou en mouvement réduit, l'image fixe reste. `S.shopOwn` et `S.chOwn` à 2 = ancien cadre remboursé, ne pas l'effacer.
- Auras : un canvas de toute la largeur posé sur la ligne, retiré après 1,7 s, jamais plus de 3 à la fois, `pointer-events: none`. Le programme est préparé au début de la séance (`auWarm`), sinon la première série saccade. Dans un programme de `AU_FX`, ne jamais nommer une variable comme celles de `auSrc` (o, p, r, a, L, u, t, inr, gA).

## Si ça casse
| Signe | Où regarder | Quoi faire |
|---|---|---|
| « En direct » absent chez un ami, ou resté affiché | `liveSync`, `liveIn`, `frLive`, `frLiveX` (`en-direct.js`), écoute de `x` dans `fbWatch` ; l'ami a-t-il une version d'avant le 25 déc. 2026 (ancien champ) ? | `tests/audit-browser.js` (étape 7), `tests/invisible-browser.js` |
| Un ami rejoint ou refait ma séance et il manque des images, vidéos ou séries | `sessSh()` vide chez l'auteur (pas d'ami en ligne, règles pas acceptées, vieille version) ? `sessTick`, `sessGet` ; message « Copie simple » = la copie complète n'a pas été lue | `tests/copie-seance-browser.js` |
| Message jamais reçu (défi, encouragement, partage) | Le destinataire a-t-il l'expéditeur dans ses amis (`fr` de sa fiche) ? L'a-t-il bloqué (`blk`) ? `inboxAdd`, `INBOX_OPEN` | `tests/rules-emulator.mjs` (boîte de réception) |
| Course : compte perdu, mauvais gagnant, jamais finie | `crMine`, `crScore`, `crEnd`, `crKeep`, `raceMerge`, `chFinal` (`src/js/social/course.js`, `defis.js`) | `tests/course-browser.js` |
| Emblème absent ou figé | `emScan`, `rgScan`, `emblemOf`, `src/css/social/emblemes.css` | `tests/emblemes-browser.js` |
| Victoire absente, saccadée ou qui reste affichée | `viPlay` (baisse la définition si le téléphone est lent), `confetti` (`seance.js`), `src/css/social/victoires.css` | `tests/victoires-browser.js` |
| Aura absente, décalée ou qui reste affichée | `auPlay`, `setFx`, `src/css/social/auras.css` | `tests/auras-browser.js` |
| Anneau absent, coupé ou figé | `rgScan`, `rgTick`, `src/css/social/anneaux.css` | `tests/anneaux-browser.js` |
| Demande d'ami jamais reçue | `inboxAdd`, `fbInboxMsg`, règle `inbox` | `tests/firestore-rules.test.js` |
| Un ami en double ou absent | `FRS` | `tests/amis-browser.js` |
| Défi payé deux fois ou pas du tout | `giveGold` (clé unique), `ggCheck` | `tests/xp-history.test.js` |
| Contenu choquant signalé | Écran Modération (`mdrAct`) | Bannir le compte, le contenu disparaît |

## Trouvé par les audits
- 25 déc. 2026 (audit externe) : signalements sans limite par jour (maintenant `fsDaily`, 10 par jour) ; avertissement santé accepté en fermant la fenêtre (maintenant bouton obligatoire, `hlthOk`, version et date dans `S.settings.hlth` et `S.settings.cgu`) ; règle écrite contre tout contenu sexuel impliquant une personne mineure et motif de signalement `mineur`. Reste : boîte de réception réservée aux amis et liste de blocage côté serveur, compteurs de ligue, codes d'ami en une transaction.
- 26 déc. 2026 : un partage renvoyé (même contenu = même `shares/<id>`) était jeté par `notifAdd` (clé sans l'heure) ; un ami qui ne m'a pas dans sa liste donnait « vérifie ta connexion » et fermait les envois de la journée. Toute clé de `notifAdd` pour un geste répétable doit contenir l'heure du message.
- 22 déc. 2026 (12.288.0) : relus en entier : amis, demandes, partage, filtre, défis, gages, fiche sociale, en direct, ligues, notifications, signalements, et `firestore.rules`. Corrigé (test `tests/amis-securite-browser.js`) :
  - une fiche d'ami abîmée ou piégée pouvait bloquer l'écran Amis (`safeCard` vérifie maintenant défis, réponses et gages) ;
  - « Arrêter de partager » laissait la séance en direct, la fiche sociale et les photos lisibles (`fbUnshare`) ;
  - boîte de réception coupée par une erreur : plus aucune demande avant de relancer l'appli (`fbWatch` la rouvre) ;
  - demande d'ami refusée par le serveur, montrée comme envoyée (`frReqSend`) ; ami retiré ou bloqué, encore écouté ;
  - n'importe quel joueur connecté pouvait lire d'un coup la liste de tous les pseudos, du classement et des guildes : 10, 100 et 20 au plus.
- Pas relus ligne par ligne : cosmétiques, armurerie, récompenses, ensembles (affichage seulement).

<!-- mesure -->
## Ce que les tests vérifient (mesuré le 2026-12-22, refaire avec `node scripts/couverture.js`)
295 fonctions sur 396 tournent dans au moins un test d'écran (74 %). Tests à lancer d'abord : `tests/ux-browser.js`, `tests/amis-securite-browser.js`, `tests/gage-cam-browser.js`, `tests/share-link-browser.js`, `tests/en-scan.js`.

Jamais lancées par un test d'écran (à vérifier à la main si on y touche, ou écrire le test) :
- `src/js/social/securite-filtre.js` : safeLive, lbImplausible, safeLb, safeHandle, cleanTimer
- `src/js/social/partage.js` : sharePut, shareGet, shHostOk, shImgPut, shImgGet
- `src/js/social/amis-code.js` : frTokOk, frData, frMyCode, frMsg, frAvatar, frPhShared, frSmall, frSmall0, frPhotos, frSessWithPh, frCardBody, frApi, frSig
- `src/js/social/amis-firebase.js` : natGoogleId, natSilent, fbEnsureCode
- `src/js/social/signaler-regles.js` : usrUnblock, usrMenu, usrReport, repSend, ugcRulesShow
- `src/js/social/fiche-sociale.js` : fbSocOut, frSocIn, frSocMerge, phHash, fbPhOut, frpGet, fbResolve, fbNotifyAdd, fbRerender, fbStart
- `src/js/social/en-direct.js` : liveState, frLw, frCheer, frThank, cheerShow
- `src/js/social/classements-ligues.js` : lbCache, lbLoad, lgName, lgUp, lgResult
- `src/js/social/amis.js` : frStart, frShowCode, frCodeOf, frAdd, frAddReq, friKey, frImg
- `src/js/social/fil.js` : frLikers, frReactRow, frPhotoPost
- `src/js/social/defis.js` : chTaunt, chStretch, chPts, chHist, nmOf
- `src/js/social/commentaires-carte.js` : cmAv, frLikersOpen, frSocial
- `src/js/social/armurerie.js` : titleDef, cosPreview, armRefresh, armoryCount
- `src/js/social/ensembles-cartes.js` : eqItem, setsBody, setEquip, hcTilt, heroBig, rewardReason
- `src/js/social/pseudo-demandes.js` : hNorm, actorsOf, moonNotice, hFree, hClaim, hAuto, hPub, hByUid, hCheck, openHandlePick
- `src/js/social/parrainage.js` : refCount, refWin, refLine, frReqDecline, giShow, giAnswer
- `src/js/social/notifications-centre.js` : mySessOpen, reqRow, frSearch, openFrAdd
- `gage-cam.js` : GageCount, better
<!-- /mesure -->

## Notifications entre amis (web, iPhone)
- Rien n'arrive : réglage « Notifications de tes amis » de l'appareil qui REÇOIT (`wpState()`), iPhone = icône à l'écran d'accueil obligatoire (iOS 16.4), puis `PUSH_URL/k` doit répondre une clé de 87 caractères. Panne du serveur : le message part quand même (écriture directe), sans notification.
- `VAPID_JWK` ne se régénère jamais : une nouvelle clé coupe tous les abonnements.
- Jamais `await navigator.serviceWorker.ready` sans limite (`wpReg`) : sans service worker, il ne répond jamais.
- `sw.js` doit toujours afficher quelque chose sur un `push` (Apple retire la permission sinon).
- Tests : `tests/serveur-notifications.test.js`, `tests/sw-amis.test.js`, `tests/notifications-amis-browser.js`. Pas vérifié par les tests : un vrai iPhone et le vrai Cloudflare.
