# Audit : Entraîneur et clients

Des données de santé montrées à une autre personne : la panne la plus grave est de montrer plus que ce que le client a accepté.
Comment c'est fait : `.claude/domaines/entraineur.md`.

## Fragile (à lire avant de toucher)
- Tout nouveau champ de `ptSnap` doit : être annoncé dans `ptAsk` et `privacy.html`, dépendre d'un choix s'il est sensible, être contrôlé dans `ptSafe`. Le test cherche les fuites par leur texte.
- La mise à jour utilise un « update », jamais un « set » : une fiche effacée (accès coupé, client retiré) ne doit jamais revenir toute seule.
- Les données des clients restent dans `PTD` (mémoire). Ne jamais les mettre dans la sauvegarde, le stockage du téléphone ni les notifications.
- `ptSnap` est calculé chez le client et lu des jours plus tard : toute date se compare à aujourd'hui (`ptW8` fait glisser les semaines).
- Une fiche ou un mot venu d'un autre téléphone peut être piégé : passer par `ptSafe` ou `ptMsgIn`, puis `esc`.
- Changer le bloc `coachs` de `firestore.rules` : l'essayer d'abord sur une branche `travail/…` (l'émulateur tourne sur GitHub), car `main` publie les règles tout de suite.

## Si ça casse
| Signe | Où regarder | Quoi faire |
|---|---|---|
| L'entraîneur ne voit pas les nouvelles séances | `ptSync` (4 min entre deux envois, seulement appli ouverte), `ptUser` | `tests/entraineur-browser.js` |
| « Cette personne a coupé l'accès » à tort | règle des mots, fiche du client absente | `tests/rules-emulator.mjs` |
| L'accès ne se coupe pas | `ptStop` (sans réseau : retenu, refait par `ptBoot`) | `tests/entraineur-browser.js` |
| Alerte absente ou de trop | `ptAlerts`, `ptWeight` | Section 8 du test |

## Trouvé par les audits
- 23 déc. 2026 : essais dans l'émulateur (intrus, entraîneur qui s'ajoute un client ou change ses données, écriture après la coupure, banni). Pas vérifié : deux vrais téléphones, iPhone.
