# Audit : Guilde

Guildes, rôles, chat, Monument de guilde.
Comment c'est fait : `.claude/domaines/guilde.md`.

## Fragile (à lire avant de toucher)
- Les règles Firestore décident des droits : l'écran seul ne protège rien.
- Le chat écoute les fiches en direct (`gldSub`) : une écoute oubliée coûte des lectures (plan Spark).
- `src/js` ne contient presque rien ici : tout est dans `guild.js`.

## Si ça casse
| Signe | Où regarder | Quoi faire |
|---|---|---|
| Chat vide ou refusé | `gldSync`, règles `guilds` | `tests/guild-chat-browser.js` |
| Impossible d'entrer | `gldAct`, demandes `req` | `tests/guild-rules.test.js` |

## Trouvé par les audits
- 22 déc. 2026 (12.289.0) : Raid de guilde relu (énergie, envoi, butin, reprise) ; chat, coffre de guilde et rôles seulement par les tests.
- 22 déc. 2026 : la mise à jour en direct d'un raid affiché appelait `raRefresh`, une fonction retirée. Corrigé en 12.287.0.

<!-- mesure -->
## Ce que les tests vérifient (mesuré le 2026-12-22, refaire avec `node scripts/couverture.js`)
104 fonctions sur 147 tournent dans au moins un test d'écran (71 %). Tests à lancer d'abord : `tests/raid-dice-browser.js`, `tests/data-integrity.js`, `tests/en-scan.js`, `tests/tour-browser.js`, `tests/tous-ecrans-browser.js`.

Jamais lancées par un test d'écran (à vérifier à la main si on y touche, ou écrire le test) :
- `guild.js` : GuildRules, canKick, canPromote, canDemote, pinOf, wpType, wpTypeName, raBrief, raRm, r11Bonus, r11RulesOpen, gldCode, gldRole, gldCreate, gldJoin, gldLeave, gldKick, gcBestRecords, gcPostRecords, gcSend, gsClaim, glbLoad, glbBody, gvMonCard, gvStaffCard, gvMember, gldAct, ref, gldBnOk, gldEdit, gldAsk, gldInvite, gldInviteShare, blSet, blHit, blKill, gSecOrder, gCustom, gBar, gRaidSum, gldLinkAsk, frLinkAsk, frLanding
<!-- /mesure -->
