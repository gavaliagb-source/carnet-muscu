# L'Expédition : essai jouable, à approuver (1er janv. 2027)
Le propriétaire a demandé un exemple, puis une version « comme si ça serait prêt à déployer » pour dire si c'est bon ou pas. **Rien n'est dans l'appli, rien n'est publié.** Code de l'essai : `.claude/essais/expedition/` (les images viennent de `assets/garde/` et de `.claude/essais/style1/`).
- Trois familiers parmi cinq, dans l'ordre voulu. Le monstre annonce son coup. Règles seules dans `moteur.js` ; `simule.js` les essaie sur des milliers de parties.
- Trois régions, dix monstres (dont deux élites et trois boss qui se fâchent à la moitié), six étapes avec deux chemins au plus, 14 reliques, 5 forces, camp, marchand, coffre, étoiles, apport au raid affiché.
- Une série cochée = une 4e place pour un tour. Ne pas s'entraîner n'enlève rien.
- Équilibre mesuré : bon joueur 100 / 96 / 71 % de réussite, joueur moyen 100 / 49 / 31 %, toujours le même ordre : 13 / 0 / 1 %. La même suite revient environ une fois sur cinq. Tictac ne peut pas annuler deux tours de suite : sans cette règle, tout était gagné.
- Gemini, quatre tours : beauté 5 → 7, envie de rejouer 4 → 7, coups 5 → 6 ; à égalité ou devant le jeu modèle, sauf « compris sans lire » (5 contre 6), corrigé ensuite avec des images sous les places (pas rejugé).
- Reste à faire s'il dit oui : lier les vraies séries cochées et le vrai raid, sauvegarde dans `S` (petite, `migrate()`, fusion), textes anglais, 35 autres familiers du style 1, tests, les trois plateformes, place dans le village, ce que devient la Garde.
- Piège trouvé : toucher deux fois le coffre ou un point de la carte lançait l'action deux fois (`passe`).
