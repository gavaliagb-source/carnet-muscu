# Guilde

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
- Raid : le raid partagé vit dans la guilde (`raid.md`).
- Donjon roguelite : le Défi du jour publie son score dans la fiche de membre (champ `dj`).
- Social : même compte, filtre de mots, signalement (`social-amis.md`).
- Économie : Ravitaillement et classement paient en coffres et en Or.

## Tests
- `tests/guild-chat.test.js`, `tests/guild-chat-browser.js`, `tests/data-integrity.js`.

## Pièges
- Mise à jour ciblée de la fiche de guilde pour ne pas écraser le chat.
- Blasons et emblèmes (12.19) : identifiants en noms (`swords`, `tower`, `aven`…, liste `GLD_CREST`) ; les anciens émojis enregistrés sont lus par `embKey()`. Toujours passer par `embKey()` avant d'afficher un `emb` venu de Firestore.
- Toute nouvelle donnée de fiche demande une règle dans `firestore.rules`, publiée à la main.

## Fichier (12.34.0)
- Tout le code de la guilde (vraies guildes, chat, Ravitaillement, classement, mode développeur des boss, onglet Guilde épuré) est dans `guild.js`, chargé avant le script principal d'`index.html`. Règle : au chargement, `guild.js` n'exécute que des déclarations et des écouteurs ; aucun appel à une fonction d'`index.html`.
