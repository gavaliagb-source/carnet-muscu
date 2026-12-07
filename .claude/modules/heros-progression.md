# Héros et progression

## Fichiers clés
- `index.html` « Système de chasseur (niveau, rang, XP) » : `hunter()`, `HRANKS`.
- `index.html` « Classes (v9.93) », « Classe du joueur » : `clsCur()`, `pclMast()`, portraits `cls/`.
- `index.html` « Arbre du héros (9.190) » : attributs, talents, pouvoir ultime (`attrOpen()`, `ATTR`).
- `index.html` « Arbre de talents de classe », « Pouvoirs de classe », « Histoire de classe ».
- `index.html` « Forge » (éclats, armes +1 à +10), « Équipement » ; images `wp/`.
- `index.html` « Saison : XP gagnée pendant le mois seulement », « Écran « Rang supérieur » ».
- `index.html` « Récompenses de la Guilde : titres, thèmes et cadres », « L'Armurerie », « Guilde+ » (ensembles, carte de héros) ; images `frm/`, `ban/`, `emb/`.
- `index.html` « Économie v2 (9.188) » : l'XP ne vient que des séances et des records.

## Points d'entrée
- Vues : `vGHero`, `vGSeason`, `vGArmory`, `vShadows`.

## Dépendances
- Musculation : XP et éclats viennent de `finishWorkout`.
- Raid : classe, talents (`raid-talents.js`), arme et attributs fixent les dégâts.
- Donjon roguelite : `sheet()` lit niveau, attributs, arme, classe.
- Économie : achats et coffres donnent armes et cosmétiques.

## Tests
- `tests/ux.test.js`, `tests/ux-browser.js`, `tests/raid-tactics.test.js` (talents), `tests/en-scan.js`.
