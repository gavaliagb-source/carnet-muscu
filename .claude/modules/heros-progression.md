# Héros et progression

## Fichiers clés
- `index.html` « Système de chasseur (niveau, rang, XP) » : `hunter()`, `HRANKS`.
- `index.html` « Classes (v9.93) », « Classe du joueur » : `clsCur()`, `pclMast()`, portraits `cls/`.
- `index.html` « Arbre du héros (9.190) » : attributs, talents, pouvoir ultime (`attrOpen()`, `ATTR`).
- `index.html` « Arbre de talents de classe », « Pouvoirs de classe », « Histoire de classe ».
- `index.html` « Forge » (armes +1 à +10), « Équipement » ; images `wp/`. Depuis la 12.19 : éclats = `S.mats.ore` (`fgLeft()`, `matAdd`), niveau d'arme = `S.inv.weapons[nom].lv` (`fgLv`), arme équipée = `S.inv.equipped.weapon`, Pierres d'oubli = `S.mats.soulStone`. 12.20 : la Forge du Village plafonne l'amélioration (`fgCap`) et chaque niveau coûte aussi de l'Or (`fgGold`) ; le niveau d'une arme garde ses Runes (`S.inv.weapons[nom] = {lv, runes}`).
- `runelift-v2.js` : modèle v2 (`migrateToV2`, `S.mats`, `S.village`, `S.inv`, `S.familiars`) et récompenses d'activité (`actReward`) ; côté appli : `migrateToV2(s)`, `actGrant()`, `actWorkout()`.
- `index.html` « Saison : XP gagnée pendant le mois seulement », « Écran « Rang supérieur » ».
- `index.html` « Récompenses de la Guilde : titres, thèmes et cadres », « L'Armurerie », « Guilde+ » (ensembles, carte de héros) ; images `frm/`, `ban/`, `emb/`.
- `index.html` « Économie v2 (9.188) » : l'XP ne vient que des séances et des records.

## Points d'entrée
- Vues : `vGHero`, `vGSeason`, `vGArmory`, `vShadows`.

## Dépendances
- Musculation, Cardio, Étirements, Méditation : `actGrant()` donne matériaux et XP du familier ; Étirements et Méditation donnent aussi 30 XP et 5 Or (2 par jour chacun, 2 min au moins).
- Raid : classe, talents (`raid-talents.js`), arme et attributs fixent les dégâts.
- Donjon roguelite : `sheet()` lit niveau, attributs, arme, classe.
- Économie : achats et coffres donnent armes et cosmétiques.

## Tests
- `tests/runelift-v2.test.js`, `tests/v2-browser.js`, `tests/ux.test.js`, `tests/ux-browser.js`, `tests/raid-tactics.test.js` (talents), `tests/en-scan.js`.
