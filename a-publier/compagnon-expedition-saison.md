type: correctif
fr: Expédition : le décor suit maintenant la saison et l’heure, et montre ton Village avec tes bâtiments.
en: Expedition: the scenery now follows the season and the time of day, and shows your Village with your buildings.
journal: Remarque du propriétaire du 25 déc. 2026 (« Expédition ne suit pas la saison »). `encVillage` (`src/js/compagnon/expedition.js`) remplace l'image fixe de l'accueil (toujours en automne) par le Village du joueur, fait des images de la carte (`Village.theme`, `THEMES`, `ORDER`, `BOX`, `MAN`, `lv`). Cadrage `envm` dans `src/css/compagnon/enclos.css`. Test : `tests/batiments-browser.js` (saison, calques, couverture, changement de thème).
