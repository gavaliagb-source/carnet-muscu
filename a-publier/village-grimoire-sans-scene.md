type: correctif
fr: Le Grimoire garde son écran d’avant : avec la salle en haut, ses boutons du bas passaient sous la barre.
en: The Grimoire keeps its previous screen: with the room on top, its bottom buttons slid under the bar.
journal: Le Grimoire (`grim`) sort de `VUE_SCENE` (`src/js/village/decor.js`) : c'est un livre plein écran dont le pied passait sous la barre du bas une fois poussé par la scène (vu par `tests/maison-browser.js` sur GitHub : la 12.334.0 n'a jamais été mise en ligne). `tests/vues-scene-browser.js` vérifie maintenant, pour chaque écran habillé, qu'aucun bouton ne reste sous la barre du bas.
