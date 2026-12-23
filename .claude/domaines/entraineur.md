# Entraîneur et clients

Code : `src/js/entraineur/`, `src/css/entraineur/`. Base : `firestore.rules`, bloc `coachs`. Audit, dépannage : `.claude/audits/entraineur.md`. Rien à voir avec le Coach IA (`coach.md`).

## État : construit, caché dans le mode test (`ptOn`)
- 12.304.0 : première version, demandée par le propriétaire (23 déc. 2026). Modèle choisi après recherche : comme Hevy Coach, le client reste dans la même appli et c'est l'entraîneur qui paiera un jour. Pas encore : paiement, photos et vidéos envoyées (un lien YouTube suffit : pas de place ni de modération pour des fichiers).
- 23 déc. 2026, 2e version (demande du propriétaire) : clavardage dans les deux sens, programmes suivis (jours, durée, plusieurs clients, mises à jour), rendez-vous, impression, écran d'ordinateur, avis appli Android fermée.
- Avant de l'ouvrir à tous : essai du propriétaire avec un ami, puis un vrai entraîneur ; déclarer le partage avec un entraîneur dans la Play Console (Sécurité des données, applis de santé).

## Comment c'est fait
- `S.pt.c` = mon entraîneur `{u, me, n, t, sh, goal, ack, ci, stop}` ; `S.pt.p` = je suis entraîneur `{on, n, code, notes, seen}`. Les deux suivent la sauvegarde du compte.
- `coachs/{entraîneur}` `{n, ts}` ; `c/{client}` écrit par le client seul (`j` = `ptSnap`, `sh` = ses choix, `cv` = version du consentement) ; `m/{client}` écrit par l'entraîneur seul (20 derniers mots) ; `b/{client}` = refusés.
- Le code d'entraîneur est le code d'ami (`fbEnsureCode`), mais il ne mène à rien tant que `coachs/{uid}` n'existe pas.
- `donnees.js` : résumé `ptSnap` (35 jours), contrôle à l'arrivée `ptSafe` et `ptMsgIn`, attention `ptAlerts`, poids `ptWeight`. `lien.js` : base. `ecran-client.js` : vue `mycoach`, consentement `ptAsk`, bilan. `ecran-coach.js` : vues `clients` et `client` (le client voit la même fiche, `u: 'me'`). `actions.js` : boutons `pt-…`, envois, exemple `ptDemo`.
- `clavardage.js` : fil `ptThrC` / `ptThrP`. Les réponses du client sont dans SA fiche (`rp` de `ptSnap`, 20 au plus) : aucune règle Firestore ajoutée. L'entraîneur écoute une seule fiche, celle qu'il regarde (`ptLive`).
- Prévenir : `ptPing` dépose un message de boîte `pt` sans contenu (`k` : m, p vers le client ; r, b, n vers l'entraîneur). Reçu : `ptInbox` lit la fiche avant de croire. Appli fermée : `RLBgWorker` (branche `android`), environ toutes les 2 h, comme les amis. Navigateur et iPhone : seulement à l'ouverture.
- `programmes.js` : `pg` dans un message `r` ; même id et `v` + 1 = mise à jour qui remplace l'ancien message. Entraîneur `S.pt.p.pg` (ce qui a été envoyé, un par client), client `S.pt.c.pg` (`m` : routine de l'entraîneur → la mienne, `nt` : consignes posées, `auto`). Rendez-vous : message `d`, `S.pt.c.rv`, `S.pt.p.rv`, rappel du jour par `ptRemind` (liste `co` des rappels).
- `programme-client.js` (vue `ptprog`) : le programme de CHAQUE client, à part des routines de l'entraîneur (demande du propriétaire, 23 déc. 2026). Rangé dans `private/{entraîneur}/ptr/{client}` (jamais dans `S` ni dans la sauvegarde), `_m` = mes modèles ; copie en attente `rl-ptr:…` sans réseau. Éditeur de l'appli avec `rdraft.cl`. Charges converties dans l'unité du client (`ptCv`, `ptExIn`).
- `imprimer.js` : `ptReport` (suivi), `ptSheet` (feuille à remplir), `ptPrint` : `RLLive.print` dans l'appli Android, sinon `window.print`.
- Ordinateur (1000 px et plus) : `ptWide`, liste à gauche, fiche sur deux colonnes.
- Étirements : par client aussi (`PTR[u].st`, `sd`), même message que les routines (`pg.si`, `sd`, `ss`), éditeur de l'appli avec `stDraft.cl`, posés par `ptStPut` dans `S.stretches` et `S.plan.st`.
- Une routine envoyée passe par `sharePack` (`shares/<id>`) et s'ouvre avec `shOpen` comme un partage d'ami.
- Jours actifs : même règle que le défi de la semaine (`wcDays`, `WKC`).

## Décisions
- Rien de sensible n'est coché d'avance ; l'alimentation a trois choix (non, totaux, chaque aliment). 18 ans et plus.
- L'entraîneur propose, le client accepte : rien ne change tout seul. 1200 kcal au minimum (`PT_KMIN`), macros cohérentes (`ptGoalOk`).
- Le jeu (niveau, boss, défis) n'est ni partagé ni montré à l'entraîneur : retiré à la demande du propriétaire (23 déc. 2026).
