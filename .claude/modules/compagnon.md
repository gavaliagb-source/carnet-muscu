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
- Raid : le familier actif donne un pouvoir (`raid.md`).
- Donjon roguelite : `sheet()` traduit l'élément du compagnon en familier de combat (soin, brise-garde ou dégâts).
- Économie : objets de Barnabé liés aux compagnons.

## Tests
- `tests/raid-familiars.test.js`, `tests/workout-polish-browser.js` (fiche familier).

## Pièges
- Contenus cachés (fantôme, parasite) : ne pas les révéler dans les notes de version.
- Créatures 100 % originales.
