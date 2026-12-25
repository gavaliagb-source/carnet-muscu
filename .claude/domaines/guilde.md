# Guilde

Code : `src/js/guilde/`, `src/css/guilde/` et les fichiers JS listés dans `src/domaines.json`. Dans ce texte, « `index.html` : … » veut dire « dans `src/` » (`node scripts/build.js --ou nom`). Audit, dépannage : `.claude/audits/guilde.md`.

## État : Bêta, Guilde v2
Les changements récents, du plus neuf au plus vieux (garder 8 lignes au plus, le reste est dans `.claude/journal.md`) :
- Décisions du propriétaire du 25 déc. 2026 (audit) : une nouvelle guilde est créée « sur demande » (`gldCreate` écrit `op: false`) ; un ami invité par le Chef ou un Officier est accepté d'avance (`gldPreAccept`, appelé par le bouton `gld-invf`) ; le Chef d'une guilde ouverte d'avant reçoit une fois la question « Passer sur demande » (`gldOpAsk`, `gldOpAnswer`, réglage `gOpAsk`). Le code d'invitation n'est plus public depuis la 12.328.1 (`pid`).
- 12.127.0 : fiches de membre (et chat) lisibles par les membres seulement, entrée dans une guilde vérifiée après coup ; Classements (Ligue, Saison, Guildes) à la Table de guerre (vue `ranks`)
- 12.51.0 : chat en « Chronique » (`gcchron`, `gchat` dans `GM_SKIN`), records retirés du fil (`gcMsgs`) et plus publiés
- 12.41.0 : dans le Monument du Village (`gldBody(part)`)
- 12.40.0 : plus d'onglet
- 12.35.0 : rôles Chef/Officiers/Membres, demandes, épingle, passation 14 j, Monument de guilde (`GuildRules`)
- 12.34.0 : code dans `guild.js`
- 12.19.0 : blasons et emblèmes en noms (`embKey` lit les anciens émojis), `gldReps` retiré ; v10.4 : chat de guilde

## Points d'entrée (ancien index)
- `guild.js` : `vGuild`, `vGGuild`, `vGChat`, `gldSync`, `gldBody(part)` ; affichée dans le Monument du Village (`interiors.js`, `village.js` `monument()`) ; classements dans la vue `ranks` (Table de guerre)

## 12.127.0 : audit du 15 décembre
- Les fiches de membre (`guilds/{gid}/m/{uid}`, chat `cm`/`cr` compris) ne sont lisibles que par les membres, le Chef et les Officiers. `gldJoin` ne peut plus lire la liste avant d'entrer : la place se vérifie après `gldSync(true)` (guilde pleine = fiche retirée, message).
- Monument : nouveau poste `quests` (Tableau des quêtes, panneau de notes à droite de la scène) ; la Table de guerre ouvre aussi la vue `ranks` (Classements : Ligue, Saison, Guildes ; `S.settings.rkTab`). Zones du feu de camp et du tableau dans `assets/village/interiors/manifest.json`.

## Fichiers clés
- `index.html` « Onglet Guilde (mode jeu) », « Guilde épurée » : cartes résumé, une page par sujet.
- `index.html` « Vraies guildes entre amis (Firebase) » : création, membres, `gldSync()`.
- `index.html` « Chat de guilde » : 15 derniers messages par membre dans sa propre fiche (aucune lecture en boucle), réactions.
- `index.html` « Ravitaillement de guilde », « Classement des guildes (par mois) ».
- `index.html` « Mode développeur : tous les boss et leurs états » (`vBossLab`).

## Points d'entrée
- Vues : `vGuild`, `vGGuild`, `vGChat`, `vGLeague`, `vGQuests`, `vGRaid`, `vGHero`, `vGSeason`, `vGArmory`.
- État : `S.guild` ; fiche de membre dans Firestore.

## Dépendances
- Raid : le raid partagé vit dans la guilde (`raid.md`) ; depuis 12.36.0 (5.1), un document `guilds/{gid}/raid11/{semaine}` (lecture des membres, écriture `raid11Ok`) ; son énergie stockable reçoit +1 du Monument de guilde (palier 2, `gldMonFx().nrg`), son butin +1 Cœur et la Gemme Rare.
- Donjon roguelite : le Défi du jour publie son score dans la fiche de membre (champ `dj`).
- Social : même compte, filtre de mots, signalement (`social.md`).
- Économie : Ravitaillement et classement paient en coffres et en Or.

## Tests
- `tests/guild-chat.test.js`, `tests/guild-chat-browser.js`, `tests/data-integrity.js`.

## Pièges
- Mise à jour ciblée de la fiche de guilde pour ne pas écraser le chat.
- Blasons et emblèmes (12.19) : identifiants en noms (`swords`, `tower`, `aven`…, liste `GLD_CREST`) ; les anciens émojis enregistrés sont lus par `embKey()`. Toujours passer par `embKey()` avant d'afficher un `emb` venu de Firestore.
- Toute nouvelle donnée de fiche demande une règle dans `firestore.rules`, publiée à la main.

## Fichier (12.34.0)
- Tout le code de la guilde (vraies guildes, chat, Ravitaillement, classement, mode développeur des boss, onglet Guilde épuré) est dans `guild.js`, chargé avant le script principal d'`index.html`. Règle : au chargement, `guild.js` n'exécute que des déclarations et des écouteurs ; aucun appel à une fonction d'`index.html`.

## Chat « Chronique » (12.51.0)
- `vGChat` : bandeau `gcchron` (nom, niveau, XP de guilde via `gldAt`) + Ravitaillement ; vue `gchat` dans `GM_SKIN`, style parchemin/braise dans le bloc CSS 12.51.0 d'`index.html`. Les records ne sont plus publiés (`finishWorkout` n'appelle plus `gcPostRecords`) et les anciens sont filtrés par `gcMsgs` (`gcRecordBody`).

## Guilde v2 (Phase 5.0, 12.35.0)
- Rôles (`GuildRules.roleOf`) : Chef = `owner`, Officiers = `of` (2 au plus), Membres. Chef : nommer/retirer un Officier (`gv-role`), ouvrir ou passer sur demande (`gv-open`, champ `op`, vrai par défaut), tout ce que fait un Officier. Officier : accepter/refuser une demande (`gv-acc`, `gv-dec`, champ `acc`), retirer un Membre (`gld-kick` → `gldKick`, contrôlé par `canKick`), épingler un message (`gv-pin`/`gv-pinok`, champ `pin {x, t, by}`, 140 caractères).
- Demandes : `guilds/{gid}/req/{uid} = {n, t}` (écrite par le joueur, lue/effacée par le Chef et les Officiers à la synchro). `gldJoin` d'une guilde sur demande crée la demande et garde `S.gReq` (bouton « Réessayer » dans l'onglet Guilde).
- Passation : `GuildRules.heirOf` (Chef sans fiche écrite depuis 14 jours → Officier le plus actif, sinon membre le plus actif), faite par n'importe quel membre dans `gldSync`, vérifiée par `heirEdit` (champ `ts` de la fiche du Chef). Un Chef qui quitte laisse sa place à un Officier d'abord.
- Monument de guilde : `mo` dans la fiche de membre (0 à 5, écrit à part avec `mergeFields`), `monAvg`/`monTier` (moyenne arrondie vers le bas), `MON_TIERS` (depuis 12.131.0 les 5 paliers agissent sur le raid aux dés, plus de drapeau `live`). `gvMonCard` dans l'onglet Guilde.
- Si les règles ne sont pas publiées : `mo` n'est pas envoyé (`window.gldNoMo`), les actions `gv-…` affichent « Action refusée… », la passation et les demandes sont ignorées (`gldNoHeir`, `gldNoReq`).

## 12.40.0
- Plus d'onglet Guilde : `vGuild()` s'affiche sous la carte du Village ; `setRoot('guild')` redirige vers `village` ; tests de vue via `onGV()`.
- 12.41.0 : la Guilde s'ouvre dans le Monument du Village (5 postes). `gldBody(part)` : `war` (en-tête, XP, membres), `supply` (`gvMonCard`), `stele` (saison, gestion, boutons) ; sans `part`, tout comme avant (vue `gguild`). `gMonSum` (sous la carte) remplace `gRaidSum` + `gGuildSum` dans `vGuild`. `r11Load` rafraîchit le tiroir `altar` ouvert.
