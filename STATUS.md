# Runelift : état du projet

Mis à jour le 2026-12-07. Lisible en 30 secondes ; règles et commandes dans `CLAUDE.md`, détail par domaine dans `.claude/modules/`.

## Version actuelle
- **v12.14-beta (12.14.0)**, en ligne : https://gavaliagb-source.github.io/carnet-muscu/
- PWA statique (GitHub Pages) + coquille Android et Wear OS (branche `android`, APK de test dans Releases).
- Firebase sur le plan Spark. Bêta ouverte, sortie Play Store pas encore faite.

## État par domaine
| Domaine | État | Dernière grosse modif |
|---|---|---|
| Musculation | Stable | v10.5 : RPE direct, réglages de repos séparés par usage |
| Exercices | Stable | 9.222–9.223 : identité par alias, audit des consignes et des images |
| Étirements, minuteurs | Stable | 9.232 : détail des étirements depuis l'historique |
| Cardio et santé | Stable (Health Connect et GPS : Android seulement) | 9.216–9.217 : Forme du jour, écran Récupération |
| Nutrition et corps | Stable | Plan calories et macros, poids tendance |
| Progrès et stats | Stable | 9.219 : silhouettes avant et arrière pour récupération et rangs |
| Assistant IA, programmes | Stable | Texte à coller dans l'IA du joueur, programmes prêts |
| Profil, paramètres, langue | Stable, FR et EN vérifiés en CI | 10.5.8 : numéro de version complet dans Réglages |
| Sauvegarde et synchro | Stable | 9.224–9.225 : fusion entre appareils (carnet, réglages, photos) |
| Social (amis, défis, ligues) | Stable | Amis par code court Firebase, signalement et blocage |
| Notifications, Android, montre | Fonctionnel, à tester sur vrais appareils | Envois planifiés du lundi et du samedi |
| Héros et progression | Stable | 9.190 : arbre du héros ; économie v2 (XP par les séances seulement) |
| Économie, coffres, marchand | Stable | v10.3 : coffres reportables, plafonds de potions |
| Compagnon (buddy) | Stable | v10.5 : fiche familier (vitrine, frise, cœurs, pouvoirs de raid) |
| Guilde | Stable | v10.4 : chat de guilde (contraste, réactions, regroupement) |
| Raid de guilde | Bêta, règles v10.2 | 10.5.x : diagnostic des refus Firestore, règles resserrées |
| Donjon roguelite | Bêta, chantier principal | v12.14 : Vague 1 (20 Runes), plus de Rune après un combat normal |
| Jeu hebdo et lore | Stable | Donjon de la semaine, Boss du mois, bestiaire |
| Infra et tests | En place | 304 tests unitaires, 8 suites navigateur, CI sur chaque push |

## En cours / En pause
- **Donjon, Vague 1 (en cours)** : 20 Runes livrées en v12.14. Il manque leurs 21 illustrations (`rune_<id>.webp`, icône de famille en attendant).
- **Donjon, équilibrage à valider par de vraies runs** (journal de run format 2, bouton « Exporter le log ») :
  - Palier 1, joueur expert simulé : 59 % de victoire (Biomes 53 à 66 %). Paliers 1 à 10 : de 60 % à 34 %.
  - Classes : Chasseur et Parieur à 43 % (cible 55 à 68 %), les 5 autres entre 57 et 65 %.
  - Écarts au cahier des charges, réglés par simulation : Chat Noir +0,02× (demandé +0,25×), Sculpteur +0,08× (+0,2×), Dague +1 par Or (+2), Crépuscule une fois par combat, Or des combats normaux 55 à 75.
  - Runes fortes laissées telles quelles : Vide Fertile (85 % donnée au départ), Midas (84 %), trio Lame + Vampire + Faucheuse (92 %).
- **En pause** : marge haute de la carte du donjon, espace en bas de la Boutique, message « Pas assez d'Or » plus clair sur les Événements.
- **CI** : `tests/rogue-wave1.test.js` n'est pas encore dans la liste de `.github/workflows/verif.yml` (il passe en local).
- **Côté propriétaire** : publier dans la console Firebase la règle du champ `dj` (Défi du jour) et celle des codes ami ; créer la clé de publication Android.

## Prochaines étapes / Idées notées
1. Recevoir quelques journaux de run v12.14 (une victoire, une mort tôt, une en Mode Infini) et ajuster.
2. Remonter le Chasseur et le Parieur (ils perdent le plus depuis la fin des Runes gratuites).
3. Illustrations des 21 nouvelles Runes, puis les ajouter à `ART` (`rogue-ui.js`) et au test d'images.
4. Vague 2 de Runes, selon les retours sur la Vague 1.
5. Décider du sort de Midas, du trio de Saignement et de Vide Fertile.
6. Faire pointer `AGENTS.md` vers `STATUS.md` et `CLAUDE.md` pour que les autres IA suivent les mêmes règles.
7. Sortie Play Store : version affichée 1.0.0, fichier `.aab`, tests sur téléphone et montre.

## Rappels permanents
- Répondre en français ; pas d'émoji dans l'interface ; jamais de secret dans le dépôt.
- Après chaque mise en ligne : fermer et rouvrir l'appli deux fois, vérifier la version en bas de Réglages.
- APK à réinstaller seulement si la branche `android` a changé.
