# Runelift : état du projet

Mis à jour le 2026-12-07. Lisible en 30 secondes ; règles et commandes dans `CLAUDE.md`, détail par domaine dans `.claude/modules/`.

## Version actuelle
- **v12.14-beta (12.14.5)**, en ligne : https://gavaliagb-source.github.io/carnet-muscu/
- PWA statique (GitHub Pages) + coquille Android et Wear OS (branche `android`, APK de test dans Releases).
- Firebase sur le plan Spark. Bêta ouverte, sortie Play Store pas encore faite.

## État par domaine
| Domaine | État | Dernière grosse modif |
|---|---|---|
| Musculation | Stable | 12.14.5 : routine importée d'une vidéo (Gemini), bouton vidéo au bon moment dans la routine et la séance ; 12.14.3 : échauffements, compteurs, convertisseur lb ↔ kg |
| Exercices | Stable | 9.222–9.223 : identité par alias, audit des consignes et des images |
| Étirements, minuteurs | Stable | 12.14.5 : Étirement libre (minuteur sans routine) ; import d'une vidéo YouTube via Gemini, lien au moment exact |
| Cardio et santé | Stable (Health Connect et GPS : Android seulement) | 9.216–9.217 : Forme du jour, écran Récupération |
| Nutrition et corps | Stable | Plan calories et macros, poids tendance |
| Progrès et stats | Stable | 9.219 : silhouettes avant et arrière pour récupération et rangs |
| Assistant IA, programmes | Stable | Texte à coller dans l'IA du joueur, programmes prêts |
| Profil, paramètres, langue | Stable, FR et EN vérifiés en CI | 10.5.8 : numéro de version complet dans Réglages |
| Sauvegarde et synchro | Stable, conflits à tester sur 2 appareils | 12.14.2 : fenêtre de conflit avec les deux dates ; vidéo d'exercice rangée par identité d'exercice |
| Social (amis, défis, ligues) | Stable | Amis par code court Firebase, signalement et blocage |
| Notifications, Android, montre | Fonctionnel, à tester sur vrais appareils | 12.14.4 : centre réservé aux vrais événements (`notice()`), toasts d'action éphémères, anciennes entrées nettoyées |
| Héros et progression | Stable | 9.190 : arbre du héros ; économie v2 (XP par les séances seulement) |
| Économie, coffres, marchand | Stable | v10.3 : coffres reportables, plafonds de potions |
| Compagnon (buddy) | Stable | v10.5 : fiche familier (vitrine, frise, cœurs, pouvoirs de raid) |
| Guilde | Stable | v10.4 : chat de guilde (contraste, réactions, regroupement) |
| Raid de guilde | Bêta, règles v10.2 | 10.5.x : diagnostic des refus Firestore, règles resserrées |
| Donjon roguelite | Bêta, chantier principal | v12.14 : Vague 1 (20 Runes), plus de Rune après un combat normal ; 12.14.1 : Or de départ du Chasseur et du Parieur |
| Jeu hebdo et lore | Stable | Donjon de la semaine, Boss du mois, bestiaire |
| Infra et tests | En place | 330 tests unitaires (tous en CI), 10 suites navigateur (dont `stretch-video-browser`) |

## En cours / En pause
- **Étirement libre et import vidéo (publié en 12.14.5)** : carte « Étirement libre » en haut d'Étirements (maintien, transition, tours ou ∞ ; lecteur des minuteurs). « Importer depuis une vidéo (via Gemini) » sous Mes routines et dans l'Assistant IA : prompt à copier, réponse collée, aperçu modifiable, puis Étirements (`yt` + `ts`) ou Musculation (`vid` + `vt`). À tester sur le téléphone avec une vraie réponse de Gemini.
- **Synchro, conflits et vidéo d'exercice (publié en 12.14.2)** : à tester sur deux vrais appareils.
- **Notifications (publié en 12.14.4)** : `toast()` ne garde plus rien ; `notice()` pour récompenses, records, social, guilde, raid, mise à jour, alertes et conflit de synchro. Nettoyage unique des anciennes entrées à l'ouverture du centre. À vérifier sur le téléphone : le centre doit être propre après une séance.
- **Séance (publié en 12.14.3)** : « Appliquer » la charge suggérée recalcule les échauffements non cochés ; compteurs « Séries − n + » et « Échauf. − n + » (retrait de la dernière non cochée, confirmation si cochée, Annuler) ; convertisseur lb ↔ kg dans les deux sens, appliqué aux séries non cochées. À tester en vraie séance.
  - Si cet appareil et le cloud ont changé la même donnée : rien n'est fusionné ni envoyé ; fenêtre « Conflit de synchronisation » (date de cet appareil, date du cloud, « plus récent », ce qui diffère), choix Garder cet appareil / Garder le cloud / Décider plus tard. Ce qui n'a changé que d'un côté est toujours gardé.
  - Cause trouvée : l'appareil qui synchronisait gagnait en silence sur toute donnée touchée des deux côtés, même avec une version plus vieille ; et un appareil neuf imposait ses réglages par défaut.
  - Vidéo : le lien était rangé sous le nom affiché, donc introuvable en changeant de langue ou avec un autre nom du même exercice. La persistance locale et cloud, elle, était correcte. Un lien collé sans toucher OK est maintenant gardé aussi.
- **Donjon, Vague 1 (en cours)** : 20 Runes livrées en v12.14. Il manque leurs 21 illustrations (`rune_<id>.webp`, icône de famille en attendant).
- **Donjon, équilibrage à valider par de vraies runs** (journal de run format 2, bouton « Exporter le log ») :
  - Palier 1, joueur expert simulé : 59 % de victoire (Biomes 53 à 66 %). Paliers 1 à 10 : de 60 % à 34 %.
  - Classes (450 runs chacune) : Chasseur 60 % (+25 Or au départ), Parieur 58 % (110 Or au lieu de 75). Les 5 autres, mesurées sur 210 runs seulement : 57 à 65 %.
  - Écarts au cahier des charges, réglés par simulation : Chat Noir +0,02× (demandé +0,25×), Sculpteur +0,08× (+0,2×), Dague +1 par Or (+2), Crépuscule une fois par combat, Or des combats normaux 55 à 75.
  - Runes fortes laissées telles quelles : Vide Fertile (85 % donnée au départ), Midas (84 %), trio Lame + Vampire + Faucheuse (92 %).
- **En pause** : marge haute de la carte du donjon, espace en bas de la Boutique, message « Pas assez d'Or » plus clair sur les Événements.
- **Côté propriétaire** : publier dans la console Firebase la règle du champ `dj` (Défi du jour) et celle des codes ami ; créer la clé de publication Android.

## Prochaines étapes / Idées notées
1. Test réel de la 12.14.5 : une vraie vidéo YouTube passée dans Gemini (étirements, puis musculation), boutons vidéo qui s'ouvrent au bon moment dans l'appli YouTube ; Étirement libre avec écran verrouillé.
2. Test réel des 12.14.2 à 12.14.4 (centre de notifications propre après une séance) : même routine modifiée sur deux appareils (fenêtre de conflit) ; en séance, « Appliquer » avec échauffements, compteurs et convertisseur.
3. Recevoir quelques journaux de run v12.14 (une victoire, une mort tôt, une en Mode Infini) et ajuster.
4. Tests sur téléphone de la v12.14.1 par le propriétaire (20 Runes, Combat propre, Booster de face, crédit de la Dette de Sang).
5. Illustrations des 21 nouvelles Runes, puis les ajouter à `ART` (`rogue-ui.js`) et au test d'images.
6. Vague 2 de Runes, selon les retours sur la Vague 1.
7. Décider du sort de Midas, du trio de Saignement et de Vide Fertile.
8. Sortie Play Store : version affichée 1.0.0, fichier `.aab`, tests sur téléphone et montre.

## Rappels permanents
- Répondre en français ; pas d'émoji dans l'interface ; jamais de secret dans le dépôt.
- Après chaque mise en ligne : fermer et rouvrir l'appli deux fois, vérifier la version en bas de Réglages.
- APK à réinstaller seulement si la branche `android` a changé.
