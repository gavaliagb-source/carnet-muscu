# Le Ricochet : essai jouable (nuit du 31 déc. 2026 au 1er janv. 2027)

État : **essai hors de l'appli**, dans `.claude/essais/ricochet/` (page autonome). Rien n'est dans Runelift. Le propriétaire a dit « j'aime bien » à la première version et a demandé de continuer toute la nuit, avec un jugement de Gemini à chaque tour.

## Le jeu
On tire un familier rond comme un élastique. Il rebondit ; chaque ami touché lance son pouvoir et glisse. Le monstre annonce où il va frapper (zone rouge) et dans combien de tirs. S'il frappe dans le vide, il est sonné (+50 %). Toucher l'écran freine la bille.
- 5 régions × 6 niveaux × 3 salles, puis la même carte de nuit (rang + 30). Boss à 2 ou 3 vies aux niveaux 3 et 6.
- 15 familiers, niveaux 1 à 10, un talent à 5 et un à 10. Rebondissant ou perforant.
- Classe = super tir ; arme = effet des chocs ; armure = cœurs ; village (7 bâtiments × 5) = bonus.
- Série cochée = un super tir + chrono de repos ; à zéro, « Va faire ta série! », la partie est gardée.
- Objectifs du jour, défi du jour (même graine pour tous), raid de guilde à paliers.

## Fichiers
`moteur.js` : règles et physique, sans image, l'état `g` se copie en JSON (sauvegarde, simulations). `donnees.js` : textes FR/EN. `dessin.js` : toile. `effets.js` : effets peints. `sons.js` : bruitages synthétisés + boucles. `jeu.js` : écrans et mise en scène.
Simulations (`node`) : `simule.js` (réussite par niveau), `simprog.js` (aventure complète avec l'économie), `simfrein.js` (les zones servent-elles ?), `simnuit.js` (nuit + chaque familier).

## Pour le mettre dans Runelift (après un oui clair du propriétaire)
1. Mode test d'abord. Nouveau domaine ou domaine `donjon`, fichier à la racine + `src/domaines.json`, `sw.js`, `scripts/check_syntax.py`, `src/page/corps.html`.
2. Vraies séries cochées → super tirs (réserve max 5) ; vrai chrono de repos de l'appli ; jamais de punition pour une séance manquée.
3. Vrai village, vraie classe, vraie arme et vraie armure ; vraies matières ; dégâts → vrai raid.
4. `S.rico` petit : étoiles, niveaux et éclats des familiers, partie en cours. Migration et fusion entre appareils (audit `synchro`).
5. Textes par `T()`, tests, trois plateformes, images et musiques en cache à la demande (8 Mo).
Musiques et images : faites avec Gemini cette nuit pour ce jeu.
