type: nouveau
fr: Trois boss chaque mois. Le premier et le deuxième se battent sur tes exercices, et le boss du mois perd de la vie chaque fois que tu t'entraînes, jusqu'à la fin du mois.
en: Three bosses every month. The first and second are fought on your lifts, and the boss of the month loses health every time you train, right up to the end of the month.
fr: Chaque boss battu te laisse choisir ta récompense : de l'Or, un coffre avec de l'équipement ou des matériaux.
en: Each boss you beat lets you pick your reward: Gold, a chest with gear or materials.
fr: Si tu fais seulement du cardio ou des étirements, tu as maintenant tes propres boss et une quête du jour que tu peux réussir.
en: If you only do cardio or stretching, you now get your own bosses and a daily quest you can actually complete.
journal: `src/js/jeu-hebdo/piste-du-mois.js` (`trk`, `trkSync`, `trkB2`, `curBoss`, `trkRew`, `trkTake`, `LTS`), `bossPick` et `bossCur` sortis de `monthBoss0`, `S.bossX` fusionné dans `mergeData`, cible convertie avec l'unité, `S.bossLog` = boss final seulement, carte gagnée au boss final. Test `boss-mois-browser.js` (un mois rejoué jour par jour). Simulation : 9 sortes de joueurs.
