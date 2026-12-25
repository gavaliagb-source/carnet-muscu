# Audit : Entraîneur et clients

Des données de santé montrées à une autre personne : la panne la plus grave est de montrer plus que ce que le client a accepté.
Comment c'est fait : `.claude/domaines/entraineur.md`.

## Fragile (à lire avant de toucher)
- 25 déc. 2026 : `ptSnap` porte `g` (objectif suivi, `ojPtSum` dans `src/js/coach/suivi-donnees.js`) : titre, % du chemin, état, date ; le titre d'un objectif de poids n'a le poids visé que si `sh.w`. Annoncé dans `vMyCoach`, `ptAsk` et `privacy.html`, contrôlé dans `ptSafe`, montré par `ptGoalHtml`. Le bilan du suivi arrive dans `c.ci` (mêmes champs 1 à 5, `ojPtSend`) : la douleur n'y est écrite que si `sh.h`.
- Tout nouveau champ de `ptSnap` doit : être annoncé dans `ptAsk` et `privacy.html`, dépendre d'un choix s'il est sensible, être contrôlé dans `ptSafe`. Le test cherche les fuites par leur texte.
- La mise à jour utilise un « update », jamais un « set » : une fiche effacée (accès coupé, client retiré) ne doit jamais revenir toute seule.
- Les données des clients restent dans `PTD` (mémoire). Ne jamais les mettre dans la sauvegarde, le stockage du téléphone ni les notifications.
- `ptSnap` est calculé chez le client et lu des jours plus tard : toute date se compare à aujourd'hui (`ptW8` fait glisser les semaines).
- Une fiche ou un mot venu d'un autre téléphone peut être piégé : passer par `ptSafe` ou `ptMsgIn`, puis `esc`.
- Changer le bloc `coachs` de `firestore.rules` : l'essayer d'abord sur une branche `travail/…` (l'émulateur tourne sur GitHub), car `main` publie les règles tout de suite.

- `ptRedraw` et non `render` quand un message arrive : `render` effacerait ce que la personne est en train d'écrire.
- Un avis (boîte de réception, Android, rappel) ne contient jamais le message ni, chez l'entraîneur, une donnée du client.
- `ptProgPut` efface seulement les routines qu'il a lui-même posées (`c.pg[].m`). Jamais pendant une séance pour la mise à jour toute seule.
- Rien de personnel à l'entraîneur ne doit partir chez un client : ses notes (`shMedia` avec `cl`), ses charges (`ptCpGo`) ; et l'éditeur d'un client (`rdraft.cl`) n'écrit jamais dans `S.routines` ni `setExNote`.
- La consigne de l'entraîneur s'ajoute devant la note du client (`ptExIn`), elle ne l'efface pas.
- `#prt` contient des données de santé : toujours retiré après l'impression (`ptPrEnd`).

## Si ça casse
| Signe | Où regarder | Quoi faire |
|---|---|---|
| L'entraîneur ne voit pas les nouvelles séances | `ptSync` (4 min entre deux envois, seulement appli ouverte), `ptUser` | `tests/entraineur-browser.js` |
| « Cette personne a coupé l'accès » à tort | règle des mots, fiche du client absente | `tests/rules-emulator.mjs` |
| L'accès ne se coupe pas | `ptStop` (sans réseau : retenu, refait par `ptBoot`) | `tests/entraineur-browser.js` |
| Pas d'avis appli fermée | `bgSync` (`pt`, `pc`), `RLBgWorker` ; il faut l'APK du 23 déc. 2026 ou après, et jusqu'à 2 h d'attente | Réglages, avis des amis |
| Rien ne s'imprime sur Android | `RLLive.print` absent = vieille appli : la page est partagée en fichier | Réinstaller l'APK |
| Alerte absente ou de trop | `ptAlerts`, `ptWeight` | Section 8 du test |

## Trouvé par les audits
- 23 déc. 2026 : essais dans l'émulateur (intrus, entraîneur qui s'ajoute un client ou change ses données, écriture après la coupure, banni). Pas vérifié : deux vrais téléphones, iPhone, vraie imprimante, avis Android appli fermée.
- Test entraineur-browser : les messages de boîte sont comptés dans `SENT` (tout ce qui a été écrit), pas dans l'état de la base : l'appli de l'entraîneur peut lire et effacer un avis avant la vérification (dépend du moment où elle se connecte).
