# Audit de l'économie (2026-12-12, version 12.56.1)

Fait par Claude pendant la nuit, à partir des valeurs du code. Aucun prix n'a été changé sans le propriétaire : ce fichier sert à décider.

## Joueur type utilisé
Une semaine : 4 séances de muscu (15 séries), 1 cardio de 30 min, 2 étirements et 1 méditation de 10 min, 3 runs du Donjon (étage 10 environ, Boss battu 1 fois), 4 expéditions de raid, quête de séance et quête de jeu réussies 6 jours sur 7, boss de raid vaincu par la guilde.

## Ce qui rentre par semaine (estimation)
| Source | Or | Éclats | Bois | Herbes |
|---|---|---|---|---|
| Séances (calcul exact avec `actReward`) | 4 × 15 + étirements 20 = 80 | 68 | 19 | 22 |
| Coffres de séance (moyenne) | ≈ 150 | – | – | – |
| Quêtes de séance (20 Or) | 120 | – | – | – |
| Quêtes de jeu (20 Or + 2 de chaque) | 120 | 12 | 12 | 12 |
| Donjon (3 runs : ≈ 55 Or et 3 de chaque matériau par run) | ≈ 165 | 9 | 9 | 9 |
| Raid (4 expéditions : 1 de chaque ; boss vaincu : 100 + 4 × part en %) | ≈ 200 | 4 | 4 | 4 |
| **Total** | **≈ 835 Or** | **≈ 93** | **≈ 44** | **≈ 47** |

## Ce qui coûte (valeurs du code)
- Village complet (7 bâtiments au niveau 5) : 59 850 Or, 8 575 matériaux, 13 Cœurs de raid (Monument seulement).
- 11 œufs choisis (4 × 400, 4 × 700, 3 × 1 000) : 7 400 Or et 550 herbes.
- Éveil d'un familier : 200 Or + 40 herbes, puis 500 Or + 80 herbes + 1 Cœur ; pour 12 familiers : 8 400 Or et 1 440 herbes.
- Forge (niveau d'objet 20) : 160 Or + 54 matériaux ; Légendaire garanti : 800 Or + 108 matériaux + 3 Essences de boss.

## Ce que ça donne
1. **Le Village complet prend environ 70 semaines d'Or (un peu plus d'un an) et environ 45 semaines de matériaux.** Les premiers niveaux vont vite (niveau 1 de tout : 700 Or, 105 matériaux, la première semaine), le niveau 5 est le vrai but de long terme. C'est cohérent avec un jeu qu'on garde longtemps.
2. **L'Or est la ressource qui bloque**, surtout au niveau 5 (5 000 Or par bâtiment). Les matériaux suivent.
3. **Les herbes vont manquer pour les familiers** : éveiller les 12 familiers et acheter les œufs demande ≈ 2 000 herbes, soit environ 40 semaines d'herbes à elles seules, en plus du Village. C'est le point le plus serré.
4. **Le bois est rare** pour qui ne fait pas de cardio (19 par semaine avec les séances), mais les quêtes de jeu, le Donjon et le raid en donnent maintenant environ 25 de plus.
5. **Le Légendaire garanti** demande 3 Boss battus au Donjon : environ 3 semaines pour un joueur régulier. Raisonnable pour une voie « sûre ».

## Recommandations (à valider par le propriétaire)
- A. Baisser le coût en herbes des éveils de familiers de 25 % (30 et 60 au lieu de 40 et 80), ou ajouter des herbes au Couvoir pour les doublons vendus.
- B. Si le Village paraît trop long : baisser l'Or du niveau 5 de 5 000 à 4 000 (le total passe de ≈ 70 à ≈ 62 semaines).
- C. Garder le reste tel quel jusqu'aux premiers vrais tests avec des joueurs, puis mesurer.

## Mise à jour du 15 déc. (12.137.0)
Nouvelle mesure avec le code de la 12.136.0 (Arène, coffres à matériaux, raid aux dés). Joueur à 4 séances de 15 séries par semaine, 4 runs du Donjon (1 sur 2 gagnée), quête de séance 3 fois sur 4, défi de la semaine et boss du mois faits, raid en guilde (boss vaincu 3 semaines sur 4, part 25 %), 70 % du butin vendu.
- Or par semaine ≈ 1 200 (défi de la semaine 230, Donjon 210 + butin vendu 107, coffres de séance 194, raid 196, séances 80, quêtes 120, boss du mois 35, familier 25).
- Matériaux par semaine : éclats ≈ 98, bois ≈ 40, herbes ≈ 40.
- Village complet (59 850 Or ; 2 872 éclats, 2 606 bois, 3 097 herbes) : Or ≈ 50 semaines, éclats ≈ 29, bois ≈ 66, herbes ≈ 78 ; les familiers veulent ≈ 2 000 herbes de plus.

Choix du propriétaire (« Plus de bois et d'herbes ») : séance de muscu = 2 + séries / 5 de bois et d'herbes (5 pour 15 séries au lieu de 2), niveaux 4 et 5 du Village à 290 et 630 matériaux (320 et 700), éveils à 30 et 60 herbes (40 et 80). Résultat : bois ≈ 52 et herbes ≈ 52 par semaine ; Village ≈ 50 semaines d'Or, ≈ 46 de bois, ≈ 55 d'herbes.
