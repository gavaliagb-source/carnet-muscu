# Raid de guilde

## Fichiers clés
- `raid-engine.js` : moteur pur commun au navigateur et aux tests (paliers, dégâts ; n'altère jamais ses entrées).
- `raid-tactics.js` : réactions élémentaires, boss tactiques, familiers (toujours actifs depuis la 12.19).
- `raid-talents.js` : choix de talents par classe et par niveau.
- `raid-familiars.js` : familiers, humeurs, consommables, butin.
- `raid-beta.js` : lien avec l'état de l'appli et les raids partagés dans Firestore (cache, écoute, transactions).
- `guild.js` (depuis 12.34.0) « Raid de guilde : tes séances donnent de l'énergie… » : `raidCard()`, `raAttack()`, `raShare()`, `raidState()` (toujours le raid partagé).
- `firestore.rules` : bloc Raid (contrôle des écritures, sondes de diagnostic).
- `runelift-config.js` : `CURRENT_RAID_RULES_VERSION` (`v10_2_beta`, seule version jouée : `RaidEngine.supported()`).

## Points d'entrée
- Vue : `vGRaid` ; mini-barre de raid et aide intégrée.

## Dépendances
- Musculation : énergie et butin viennent des séances.
- Village (12.20) : `raLoot` donne aussi 1 Cœur de raid (+ bonus du Monument), nécessaire aux niveaux 4 et 5 des bâtiments.
- Méditation, étirements : l'attaque « Méditation » (+2 énergie) demande une activité du jour (`RuneliftV2.activeToday` : `S.medLog`, `S.stretchLog` ou `S.history`).
- Héros : classe, talents, arme, attributs. Compagnon : pouvoir du familier.
- Guilde : document de raid partagé, chat du raid.
- Notifications : rappel « le raid finit demain » (`push.yml`).

## Tests
- `tests/raid-engine.test.js`, `tests/raid-tactics.test.js`, `tests/raid-familiars.test.js`, `tests/raid-firestore.test.js`, `tests/raid-beta-browser.js`.

## Pièges
- Ne changer la version des règles de raid que si la mécanique change.
- Avant d'écrire : pas de NaN, Infinity ni −0 (refusés par les règles).
- Une règle modifiée dans le dépôt n'est active qu'après publication dans la console Firebase.
- Runelift 2.0 phase 1 (12.19) : l'ancien raid local (`S.raidW`, règles v10.0 et v10.1, raid anticipé) est supprimé ; un document resté sur une autre version n'est jamais modifié (« mise à jour requise »). `firestore.rules` cite encore v10_0/v10_1 : sans effet, à nettoyer à la prochaine publication manuelle.

## Fichier (12.34.0)
- L'écran du raid (`RA_TRAIT`, `RA_ATK`, `raidCard`, `raAttack`, `raShare`, `raidState`…) est dans `guild.js` (plus dans `index.html`). `calendarWeekKey`/`wkKey` restent dans `index.html`.

## Monument de guilde (5.0, 12.35.0)
- `gldMonFx()` (guild.js) : `dmg` ajouté à `attrB.dmg` (+5 % au palier 1), `core` (+1 Cœur au palier 3) et `gem` (Gemme Rare au palier 5) dans `raLoot`. `nrg` (+1 énergie stockable) et `posture` (+15 %) attendent le raid aux dés (5.1, 5.2).
