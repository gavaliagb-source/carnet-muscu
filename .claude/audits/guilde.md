# Audit : Guilde

Guildes, rôles, chat, Monument de guilde.
Comment c'est fait : `.claude/domaines/guilde.md`.

## Fragile (à lire avant de toucher)
- Guilde « sur demande » par défaut (25 déc. 2026) : toute nouvelle façon d'inviter quelqu'un doit passer par `gldPreAccept`, sinon l'invité dépose une demande et attend. Les fenêtres posées toutes seules (`gldOpAsk`) attendent la fin d'une séance, l'avis santé et la question sur les rapports d'erreur : jamais deux à la fois.
- Le code d'invitation (= identifiant de la fiche `guilds/<code>`) ne doit jamais sortir de la guilde. Le classement publie `pid` (`gldPid`, `glbFields`), créé par le Chef. Ne jamais remettre `g.id` dans `lb`.
- La fiche de membre n'est réécrite que si elle change ou toutes les 6 heures (`gldSync`, `sigSent`) : la passation du Chef (`heirEdit`, firestore.rules) se fie à sa date.
- Les règles Firestore décident des droits : l'écran seul ne protège rien.
- Le chat écoute les fiches en direct (`gldSub`) : une écoute oubliée coûte des lectures (plan Spark).
- `src/js` ne contient presque rien ici : tout est dans `guild.js`.

## Si ça casse
| Signe | Où regarder | Quoi faire |
|---|---|---|
| Chat vide ou refusé | `gldSync`, règles `guilds` | `tests/guild-chat-browser.js` |
| Impossible d'entrer | `gldAct`, demandes `req` | `tests/guild-rules.test.js` |
| Guilde absente du classement des guildes | pas de `pid` : le Chef doit ouvrir l'appli (`gldSync` le crée) | `tests/audit-browser.js` |

## Trouvé par les audits
- 25 déc. 2026 (audit externe) : le code d'invitation était publié dans le classement mondial (`gid`) et la liste des guildes était lisible ; une personne bloquée parlait encore dans le chat (`gcMsgs`, `gcRxOf`) ; `gldMemOf` laissait entrer dans la sauvegarde des champs sans limite venus d'un autre membre. Reste : limite de 12 membres tenue par les règles (compteur), chat dans ses propres fiches, guilde « sur demande » par défaut (décision du propriétaire).
- 22 déc. 2026 (12.289.0) : Raid de guilde relu (énergie, envoi, butin, reprise) ; chat, coffre de guilde et rôles seulement par les tests.
- 22 déc. 2026 : la mise à jour en direct d'un raid affiché appelait `raRefresh`, une fonction retirée. Corrigé en 12.287.0.

<!-- mesure -->
## Ce que les tests vérifient (mesuré le 2026-12-22, refaire avec `node scripts/couverture.js`)
104 fonctions sur 147 tournent dans au moins un test d'écran (71 %). Tests à lancer d'abord : `tests/raid-dice-browser.js`, `tests/data-integrity.js`, `tests/en-scan.js`, `tests/tour-browser.js`, `tests/tous-ecrans-browser.js`.

Jamais lancées par un test d'écran (à vérifier à la main si on y touche, ou écrire le test) :
- `guild.js` : GuildRules, canKick, canPromote, canDemote, pinOf, wpType, wpTypeName, raBrief, raRm, r11Bonus, r11RulesOpen, gldCode, gldRole, gldCreate, gldJoin, gldLeave, gldKick, gcBestRecords, gcPostRecords, gcSend, gsClaim, glbLoad, glbBody, gvMonCard, gvStaffCard, gvMember, gldAct, ref, gldBnOk, gldEdit, gldAsk, gldInvite, gldInviteShare, blSet, blHit, blKill, gSecOrder, gCustom, gBar, gRaidSum, gldLinkAsk, frLinkAsk, frLanding
<!-- /mesure -->
