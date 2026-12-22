# Audit : Amis, fil, défis, ligues, partage, modération

Amis, fil, commentaires, défis, gages, ligues, classements, partage, récompenses, modération.
Comment c'est fait : `.claude/domaines/social.md`.

## Fragile (à lire avant de toucher)
- Un nouveau champ de message doit être ajouté à la règle `inbox` de `firestore.rules`, sinon le message est refusé en silence.
- Tout texte venu d'un autre joueur est échappé (`esc`) et filtré.
- Signaler, bloquer, règles de la communauté : exigés par Google Play.
- Toute écriture nouvelle passe par `ugcGate`.

## Si ça casse
| Signe | Où regarder | Quoi faire |
|---|---|---|
| Demande d'ami jamais reçue | `inboxAdd`, `fbInboxMsg`, règle `inbox` | `tests/firestore-rules.test.js` |
| Un ami en double ou absent | `FRS` | `tests/amis-browser.js` |
| Défi payé deux fois ou pas du tout | `giveGold` (clé unique), `ggCheck` | `tests/xp-history.test.js` |
| Contenu choquant signalé | Écran Modération (`mdrAct`) | Bannir le compte, le contenu disparaît |

## Trouvé par les audits
- 22 déc. 2026 : analyse automatique du code et ouverture de tous les écrans : rien de cassé.

<!-- mesure -->
## Ce que les tests vérifient (mesuré le 2026-12-22, refaire avec `node scripts/couverture.js`)
280 fonctions sur 394 tournent dans au moins un test d'écran (71 %). Tests à lancer d'abord : `tests/ux-browser.js`, `tests/gage-cam-browser.js`, `tests/share-link-browser.js`, `tests/en-scan.js`, `tests/tour-browser.js`.

Jamais lancées par un test d'écran (à vérifier à la main si on y touche, ou écrire le test) :
- `src/js/social/securite-filtre.js` : sImg, safeCard, cardIn, safeLive, lbImplausible, safeLb, safeHandle, cleanTimer
- `src/js/social/partage.js` : sharePut, shareGet, shHostOk, shImgPut, shImgGet
- `src/js/social/amis-code.js` : frTokOk, frData, frMyCode, frMsg, frAvatar, frPhShared, frSmall, frSmall0, frPhotos, frSessWithPh, frCardBody, frApi, frSig
- `src/js/social/amis-firebase.js` : natGoogleId, natSilent, fbEnsureCode
- `src/js/social/signaler-regles.js` : usrBlock, usrUnblock, usrMenu, usrReport, repSend, ugcRulesShow
- `src/js/social/fiche-sociale.js` : fbSocOut, frSocIn, frSocMerge, phHash, fbPhOut, frpGet, fbResolve, fbNotifyAdd, fbRerender, fbStart
- `src/js/social/en-direct.js` : liveState, frLw, frCheer, frThank, cheerShow
- `src/js/social/classements-ligues.js` : lbCache, lbLoad, lgName, lgUp, lgResult
- `src/js/social/amis.js` : frStart, frStop, frShowCode, frCodeOf, frAdd, frAddReq, friKey, frImg
- `src/js/social/fil.js` : frLikers, frReactRow, frPhotoPost
- `src/js/social/defis.js` : betEsc, chTaunt, chStretch, chPts, chHist, nmOf
- `src/js/social/commentaires-carte.js` : cmAv, frLikersOpen, frSocial
- `src/js/social/armurerie.js` : titleDef, cosPreview, armRefresh, armoryCount
- `src/js/social/ensembles-cartes.js` : eqItem, setsBody, setEquip, hcTilt, heroBig, rewardReason
- `src/js/social/pseudo-demandes.js` : hNorm, actorsOf, moonNotice, fbAllowSync, hFree, hClaim, hAuto, hPub, hByUid, hCheck, openHandlePick
- `src/js/social/parrainage.js` : refNew, refCount, refWin, refWelcome, refLine, frReqSend, frReqAccept, frReqDecline, giShow, giAnswer, reqShow
- `src/js/social/notifications-centre.js` : mySessOpen, reqRow, frSearch, frSearchRender, openFrAdd
- `gage-cam.js` : GageCount, better
<!-- /mesure -->
