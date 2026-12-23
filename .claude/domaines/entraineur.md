# Entraîneur et clients

Code : `src/js/entraineur/`, `src/css/entraineur/`. Base : `firestore.rules`, bloc `coachs`. Audit, dépannage : `.claude/audits/entraineur.md`. Rien à voir avec le Coach IA (`coach.md`).

## État : construit, caché dans le mode test (`ptOn`)
- 12.304.0 : première version, demandée par le propriétaire (23 déc. 2026). Modèle choisi après recherche : comme Hevy Coach, le client reste dans la même appli et c'est l'entraîneur qui paiera un jour. Pas encore : paiement, clavardage, photos, version ordinateur, avis quand l'appli Android est fermée.
- Avant de l'ouvrir à tous : essai du propriétaire avec un ami, puis un vrai entraîneur ; déclarer le partage avec un entraîneur dans la Play Console (Sécurité des données, applis de santé).

## Comment c'est fait
- `S.pt.c` = mon entraîneur `{u, me, n, t, sh, goal, ack, ci, stop}` ; `S.pt.p` = je suis entraîneur `{on, n, code, notes, seen}`. Les deux suivent la sauvegarde du compte.
- `coachs/{entraîneur}` `{n, ts}` ; `c/{client}` écrit par le client seul (`j` = `ptSnap`, `sh` = ses choix, `cv` = version du consentement) ; `m/{client}` écrit par l'entraîneur seul (20 derniers mots) ; `b/{client}` = refusés.
- Le code d'entraîneur est le code d'ami (`fbEnsureCode`), mais il ne mène à rien tant que `coachs/{uid}` n'existe pas.
- `donnees.js` : résumé `ptSnap` (35 jours), contrôle à l'arrivée `ptSafe` et `ptMsgIn`, attention `ptAlerts`, poids `ptWeight`. `lien.js` : base. `ecran-client.js` : vue `mycoach`, consentement `ptAsk`, bilan. `ecran-coach.js` : vues `clients` et `client` (le client voit la même fiche, `u: 'me'`). `actions.js` : boutons `pt-…`, envois, exemple `ptDemo`.
- Une routine envoyée passe par `sharePack` (`shares/<id>`) et s'ouvre avec `shOpen` comme un partage d'ami.
- Jours actifs : même règle que le défi de la semaine (`wcDays`, `WKC`).

## Décisions
- Rien de sensible n'est coché d'avance ; l'alimentation a trois choix (non, totaux, chaque aliment). 18 ans et plus.
- L'entraîneur propose, le client accepte : rien ne change tout seul. 1200 kcal au minimum (`PT_KMIN`), macros cohérentes (`ptGoalOk`).
