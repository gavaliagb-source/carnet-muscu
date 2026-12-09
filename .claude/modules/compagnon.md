# Compagnon / familier (buddy)

## Fichiers clés
- `index.html` « Compagnon : un œuf, puis la créature que TU choisis » : espèces `COMP`, état `compSt()`, `compOn()`.
- `index.html` « Lien avec le compagnon (cœurs) » : 10 cœurs par jour au plus, jamais de baisse.
- `index.html` « Marionnette » : animation WebGL d'une image fixe (`PUP_VS`, `PUP_EYES`).
- `index.html` « Easter egg (9.205) : un fantôme perdu… » : `ghostStart()`, `GH_VIEWS`.
- Répliques : `COMP_VOICE`. Images : `comp/` (stades, poses endormies).
- `raid-familiars.js` : profils des 12 familiers de raid, humeurs, consommables.

## Points d'entrée
- Fiche familier (vitrine, frise d'évolution, cœurs du jour, pouvoirs de raid) depuis l'onglet Guilde.

## Dépendances
- Musculation : les séances donnent les cœurs ; le compagnon peut s'afficher sur le minuteur.
- Runelift 2.0 (12.19) : `S.familiars` (`active`, `list[id].xp`) porte l'XP du familier, niveau 1 à 30 et stade 1 à 3 calculés (`RuneliftV2.famOf`) ; convertie une fois depuis les cœurs (60 = niv. 10, 130 = niv. 20, 250 = niv. 30). Les quatre activités donnent de l'XP (`actGrant`). Les écrans lisent encore les cœurs (`S.comp`) jusqu'à la phase suivante : ne pas retirer `S.comp`.
- Raid : le familier actif donne un pouvoir (`raid.md`).
- Village (12.20) : le Refuge liste les familiers (`famOf`), change le familier actif et donne +10 % d'XP de familier par niveau au-delà du 1er (`actBoost`).
- Donjon roguelite : `sheet()` traduit l'élément du compagnon en familier de combat (soin, brise-garde ou dégâts).
- Économie : objets de Barnabé liés aux compagnons.

## Tests
- `tests/raid-familiars.test.js`, `tests/workout-polish-browser.js` (fiche familier).

## Pièges
- Contenus cachés (fantôme, parasite) : ne pas les révéler dans les notes de version.
- Créatures 100 % originales.
