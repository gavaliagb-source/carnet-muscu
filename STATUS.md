# Runelift : état du projet

Mis à jour le 2026-12-08. Lisible en 30 secondes ; règles et commandes dans `CLAUDE.md`, détail par domaine dans `.claude/modules/`.

## Version actuelle
- **v12.16-beta (12.16.3)**, en ligne : https://gavaliagb-source.github.io/carnet-muscu/
- PWA statique (GitHub Pages) + coquille Android et Wear OS (branche `android`, APK de test dans Releases).
- Firebase sur le plan Spark. Bêta ouverte, sortie Play Store pas encore faite.

## État par domaine
| Domaine | État | Dernière grosse modif |
|---|---|---|
| Musculation | Stable | 12.16.3 : convertisseur lb ↔ kg, le curseur ne change plus de case en pleine saisie ; 12.15.9 : glisser à gauche s'arrête sur « Supprimer », toucher pour supprimer ; 12.15.8 : suppression d'une série en glissant à gauche (façon Hevy), un seul bouton « Ajouter une série », échauffement auto dans le menu ⋯ ; 12.14.5 : routine importée d'une vidéo (Gemini), bouton vidéo au bon moment dans la routine et la séance ; 12.14.3 : échauffements, compteurs, convertisseur lb ↔ kg |
| Exercices | Stable | 9.222–9.223 : identité par alias, audit des consignes et des images |
| Étirements, minuteurs | Stable | 12.16.3 : accueil refait (semaine sur une ligne, vedette en haut, Étirement libre repliable, « + Nouvelle » regroupe les 4 créations, badges de durée, carrousel) ; 12.16.2 : Étirement libre dans le même lecteur que les routines (Tour X / Y, Reste MM:SS, ∞) ; 12.16.1 : paysage sans débordement, carte de consignes si pas d'image, Lo-Fi en boucle + choix de piste / Aucune musique, × regroupe les sorties ; 12.16.0 : lecteur plein écran refait (maquettes, portrait et paysage 2 colonnes, sans défilement), boutons ? et •••, Wake Lock, musique Lo-Fi (3 pistes) ; 12.15.10 : « Modifier » une séance d'étirements passée (nom, date, durée) ; 12.14.5 : Étirement libre (minuteur sans routine) ; import d'une vidéo YouTube via Gemini, lien au moment exact |
| Cardio et santé | Stable (Health Connect et GPS : Android seulement) | 9.216–9.217 : Forme du jour, écran Récupération |
| Nutrition et corps | Stable | Plan calories et macros, poids tendance |
| Progrès et stats | Stable | 9.219 : silhouettes avant et arrière pour récupération et rangs |
| Assistant IA, programmes | Stable | Texte à coller dans l'IA du joueur, programmes prêts |
| Profil, paramètres, langue | Stable, FR et EN vérifiés en CI | 10.5.8 : numéro de version complet dans Réglages |
| Sauvegarde et synchro | Stable, conflits à tester sur 2 appareils | 12.15.6 : plus de faux « Synchronisé depuis ton autre appareil » à chaque ouverture (repère d'envoi écrit tout de suite) ; 12.14.2 : fenêtre de conflit avec les deux dates ; vidéo d'exercice rangée par identité d'exercice |
| Social (amis, défis, ligues) | Stable | 12.15.7 : « En direct » à jour au retour dans l'appli (connexion Firestore rouverte, écoutes recréées après erreur) ; Amis par code court Firebase, signalement et blocage |
| Notifications, Android, montre | Fonctionnel, à tester sur vrais appareils | 12.14.4 : centre réservé aux vrais événements (`notice()`), toasts d'action éphémères, anciennes entrées nettoyées |
| Héros et progression | Stable | 9.190 : arbre du héros ; économie v2 (XP par les séances seulement) |
| Économie, coffres, marchand | Stable | v10.3 : coffres reportables, plafonds de potions |
| Compagnon (buddy) | Stable | v10.5 : fiche familier (vitrine, frise, cœurs, pouvoirs de raid) |
| Guilde | Stable | v10.4 : chat de guilde (contraste, réactions, regroupement) |
| Raid de guilde | Bêta, règles v10.2 | 10.5.x : diagnostic des refus Firestore, règles resserrées |
| Donjon roguelite | Bêta, chantier principal | 12.15.5 : les 96 Runes et toutes les faces ont leur illustration ; 12.15.4 : Reliques de la Boutique plus coupées à droite ; 12.15.3 : retours du test mobile (UI, aide en onglets, compteurs, animations, Grimoire) ; 12.15.2 : plus d'Or (combats 67–87, +7 %/Palier) ; 12.15.1 : audit et équilibrage des 96 Runes ; v12.15 : Vague 2 (13 Runes de dés, Élan et Alambic réécrites), faces rares Caméléon, Miroir, Sanglante ; v12.14 : Vague 1 (20 Runes) |
| Jeu hebdo et lore | Stable | Donjon de la semaine, Boss du mois, bestiaire |
| Infra et tests | En place | 358 tests unitaires (tous en CI, dont `rogue-wave2`), 11 suites navigateur (dont `stretch-player-browser`, `stretch-video-browser`) |

## En cours / En pause
- **Lecteur d'étirements (12.16.0, peaufiné en 12.16.1)** : écran unique immersif (en-tête et barre du bas masqués, rien ne défile en 360–390 px ni en paysage 740–844 px). Paysage petit écran (`max-height:500px`) : en-tête 44 px, carte ≤ 58dvh, chrono `clamp(100px,32dvh,140px)`, bouton central 48 px, Lo-Fi au-dessus de la barre système. Sans image : carte de consignes `--card` (`.sthow`, `stHowHtml`) ou rien (`art-none`, chrono agrandi, centré à gauche en paysage). × = Terminer / Abandonner la séance / Continuer ; ••• = Ajouter une série ; ? sans placeholder. Lo-Fi (`Lofi`) : `loop`, menu de piste + « Aucune musique » (`lofi-menu`, `lofi-pick`), choix gardé dans `localStorage` `rl-lofi`, audio libéré à la sortie. À tester sur le téléphone : son, Wake Lock, rotation. **Étirement libre (12.16.2)** : `stFreeGo` → `startStretchObj(stFreeRt(...))` (un item, un tour = une série, `rt.free = {h, r, n}`), préparation 5 s puis transitions de `r` s, `stFreeMore` ajoute un tour en mode ∞, barre « Tour X / Y » + points + « Reste MM:SS » (`stFreeLeft`, `stMmss`) ou « Tour X » en ∞, pilule `stFreeNext`, gabarit `art-none`, journal ≥ 30 s avec les tours faits ; l'ancien minuteur (`stFreeTimer`, `stfLog`) ne sert plus qu'à finir une séance libre commencée avant la mise à jour.
- **Étirement libre et import vidéo (publié en 12.14.5)** : carte « Étirement libre » en haut d'Étirements (maintien, transition, tours ou ∞ ; lecteur des minuteurs). « Importer depuis une vidéo (via Gemini) » sous Mes routines et dans l'Assistant IA : prompt à copier, réponse collée, aperçu modifiable, puis Étirements (`yt` + `ts`) ou Musculation (`vid` + `vt`). À tester sur le téléphone avec une vraie réponse de Gemini.
- **Synchro, conflits et vidéo d'exercice (publié en 12.14.2)** : à tester sur deux vrais appareils.
- **Notifications (publié en 12.14.4)** : `toast()` ne garde plus rien ; `notice()` pour récompenses, records, social, guilde, raid, mise à jour, alertes et conflit de synchro. Nettoyage unique des anciennes entrées à l'ouverture du centre. À vérifier sur le téléphone : le centre doit être propre après une séance.
- **Séance (12.14.3, revu en 12.15.8)** : « Appliquer » la charge suggérée recalcule les échauffements non cochés ; compteurs remplacés en 12.15.8 par « Ajouter une série » + glisser à gauche pour supprimer (Annuler) ; convertisseur lb ↔ kg dans les deux sens, appliqué aux séries non cochées. À tester en vraie séance.
  - Si cet appareil et le cloud ont changé la même donnée : rien n'est fusionné ni envoyé ; fenêtre « Conflit de synchronisation » (date de cet appareil, date du cloud, « plus récent », ce qui diffère), choix Garder cet appareil / Garder le cloud / Décider plus tard. Ce qui n'a changé que d'un côté est toujours gardé.
  - Cause trouvée : l'appareil qui synchronisait gagnait en silence sur toute donnée touchée des deux côtés, même avec une version plus vieille ; et un appareil neuf imposait ses réglages par défaut.
  - Vidéo : le lien était rangé sous le nom affiché, donc introuvable en changeant de langue ou avec un autre nom du même exercice. La persistance locale et cloud, elle, était correcte. Un lien collé sans toucher OK est maintenant gardé aussi.
- **Donjon, retours du test mobile (publié en 12.15.3, Boutique corrigée en 12.15.4)** : Reliques ni rognées en haut ni coupées à droite dans la Boutique (ceinture resserrée par crans à côté de l'Or), halo doré des dés en combinaison bien visible (même Or et Surcharge), carte Biome de hauteur fixe (texte court `BIOMES.short`), textes flottants et PV jamais coupés, spam de « Lancer la barre » neutralisé (ni relance ni accélération), relance de Boutique sans Rune déjà vue (4,7 % → 0 % de répétition d'un étal à l'autre).
  - Aide des dés en 3 onglets (Ton tour, Combos, Règles) derrière une icône livre ; aide des Runes en étiquettes ; 34 descriptions de Runes raccourcies (médiane 89 → 79 caractères) ; compteurs vivants sur les tuiles (×1,6, +12, cumuls de combat d'Élan, Martyr, Rempart Vivant, Alambic, Acharnement, Rempart Ardent, Tempête).
  - Animation quand une face est transformée, trempée ou scellée (hors combat) ; flash du dé sous Alchimie Noire. Grimoire : filtres statut, rareté, famille. Carte : aperçu du Boss puis glissement vers les salles à l'entrée d'une run.
  - À vérifier sur le téléphone : lisibilité des onglets d'aide, durée de l'animation de face (1,5 s, un toucher la ferme), halo sur petit écran.
- **Donjon, Vague 2 (publiée en 12.15.0)** : 13 nouvelles Runes (Étincelle, Contagion, Embuscade, Aimant, Martyr, Débordement, Pivot, Prisme `arcenciel`, Réserve, Venin Pur, Rempart Vivant, Écho des Extrêmes, Cadence) ; Élan (+3 aux Épées par Épée jouée) et Alambic (+15 % par Potion) réécrites, mêmes identifiants. Faces rares (Boosters de la Boutique seulement, 30 % de chances en dernière place) : Caméléon (ancien Joker, renommé), Miroir, Sanglante (×3 au lieu du ×2 demandé, choix du propriétaire).
- **Audit des Runes (publié en 12.15.1)** : nerfs (Client Fidèle +5 et 10 fois au plus, Scalpel, Frénésie, Midas, Vide Fertile, Marteau-Bouclier, Acharnement, Sablier Éternel 25, Cambrioleur −2, Résonance Épées seules à 40 %, Déferlante 3 fois par combat) et hausses (Lame 14, Venin Pur +50 % de Poison, critiques du Poison pour Midas/Scalpel/Chat Noir, Embuscade, Prisme, Cadence, Exécution, Épines, Tempête, Alambic, Rempart Vivant, Avarice, Lingot, Œuf, Épuration, Banquier +5 Or). Débordement ne dépense plus le Bouclier, Écho Runique copie à gauche, Armure Vivante Commune. Boutique : poids 45/43/Épiques 4 à 12 selon les Épiques débloquées (`epicW`), Épiques 78 à 93 Or, Autel limité aux Épiques débloquées.
  - Solo des Runes modifiées : toutes entre 40 et 79 % (Sablier Éternel 74 %, Client 73 %, Résonance 74 %, Déferlante 70 %). Restent au-dessus de 78 % : Cavendish 90 % (mesure irréaliste, donnée au départ), trio Lame + Vampire + Faucheuse 94 %, Martyr + Titan 81 %.
  - **Difficulté recalée en 12.15.2** : Or des combats normaux 67 à 87 (55 à 75 avant) et +7 % d'Or par Palier (5 % avant), PV ennemis inchangés. Simulation (joueur expert) : Palier 1 de 47 à 57 % (Biomes 52 à 66 %), Paliers 1 à 8 entre 50 et 59 %, Palier 9 48 %, Palier 10 40 % (24 % avant). Essais écartés : +15 Or seul (Palier 10 à 26 %), +25 Or (Palier 1 à 64 %), PV −5 % (Palier 1 au-dessus de 60 %), +10 %/Palier (Palier 10 à 52 %).
  - `data-integrity.js` (conflit entre deux appareils) : instabilité réglée pour de bon le 2026-12-08. Vraie cause : après « Garder … », `cbSyncBackup` efface `S.cb.conflict` avant de finir l'envoi, pendant que `hash` et `rh` valent encore l'ancienne révision ; le test croyait l'envoi fini et l'autre appareil relisait le cloud trop tôt. Le test attend maintenant `!cbBusy` + une révision nouvelle, et vérifie que le cloud contient la version retenue (helper `keep`). Avant : 8 échecs sur 12 avec le processeur ralenti ×6 ; après : 79/80 en boucle (×1, ×4, ×6, ×8 ; seul échec = rechargement interrompu par une surcharge volontaire du serveur local, hors CI) et 5/5 sur le fichier complet.
  - Nombreuses Runes « faibles » non mesurables par le joueur simulé (pas de familier, relance toujours, ne vend pas, ne place pas ses dés).
  - CI verte (unitaires et 10 suites navigateur). Illustrations reçues en 12.15.5 (Miroir et Sanglante ont leur propre image).
- **Donjon, illustrations complètes (12.15.5)** : les 96 Runes, les 15 faces, Reliques, Potions, Arcanes, Chartes, ennemis, Événements et décors ont leur image (`assets/dungeon/`, Runes 256 px, faces 224 px). Plafond de poids du test : 4,6 Mo au total, 190 Ko pour les faces.
- **Donjon, équilibrage à valider par de vraies runs** (journal de run format 2, bouton « Exporter le log ») :
  - Palier 1, joueur expert simulé (v12.14) : 59 % de victoire. v12.15 : 53 % (voir Vague 2).
  - Classes (450 runs chacune) : Chasseur 60 % (+25 Or au départ), Parieur 58 % (110 Or au lieu de 75). Les 5 autres, mesurées sur 210 runs seulement : 57 à 65 %.
  - Écarts au cahier des charges, réglés par simulation : Chat Noir +0,02× (demandé +0,25×), Sculpteur +0,08× (+0,2×), Dague +1 par Or (+2), Crépuscule une fois par combat, Or des combats normaux 55 à 75.
  - Runes fortes laissées telles quelles : Vide Fertile (85 % donnée au départ), Midas (84 %), trio Lame + Vampire + Faucheuse (92 %).
- **En pause** : marge haute de la carte du donjon, espace en bas de la Boutique, message « Pas assez d'Or » plus clair sur les Événements.
- **Côté propriétaire** : publier dans la console Firebase la règle du champ `dj` (Défi du jour) et celle des codes ami ; créer la clé de publication Android.

## Prochaines étapes / Idées notées
0. Test réel de la 12.16.3 (accueil des étirements : ⚙ de l'Étirement libre, menu + Nouvelle) et de la 12.16.2 (Étirement libre : 5 tours puis ∞, rotation, musique, écran allumé) et de la 12.16.1 : séance d'étirements en portrait puis en paysage (rotation en cours de séance), musique (lecture, pause, piste suivante, écran éteint), écran qui reste allumé.
1. Test réel de la 12.15.3 (aide en onglets, compteurs, animation de face, Grimoire, spam du bouton) puis des 12.15.x (Or des combats, Boutique, nouvelles valeurs) : Aimant + Écho des Extrêmes, Miroir sur un dé en Verre, Débordement, Booster avec une face rare.
2. Test réel de la 12.14.5 : une vraie vidéo YouTube passée dans Gemini (étirements, puis musculation), boutons vidéo qui s'ouvrent au bon moment dans l'appli YouTube ; Étirement libre avec écran verrouillé.
3. Test réel des 12.14.2 à 12.14.4 (centre de notifications propre après une séance) : même routine modifiée sur deux appareils (fenêtre de conflit) ; en séance, « Appliquer » avec échauffements, compteurs et convertisseur.
4. Recevoir quelques journaux de run v12.15 (une victoire, une mort tôt, une en Mode Infini) et ajuster.
5. Tests sur téléphone de la v12.14.1 par le propriétaire (20 Runes, Combat propre, Booster de face, crédit de la Dette de Sang).
6. Toute nouvelle Rune ou face : prévoir son illustration (`rune_<id>.webp` 256 px, `face_<id>.webp` 224 px, recadrée sur la tablette), l'ajouter à `ART` (`rogue-ui.js`) ; le test d'images vérifie fichiers et poids.
7. Décider du sort du trio de Saignement (94 %, renforcé par la Lame à 14) et de Martyr + Titan.
8. Sortie Play Store : version affichée 1.0.0, fichier `.aab`, tests sur téléphone et montre.

## Rappels permanents
- Répondre en français ; pas d'émoji dans l'interface ; jamais de secret dans le dépôt.
- Après chaque mise en ligne : fermer et rouvrir l'appli deux fois, vérifier la version en bas de Réglages.
- APK à réinstaller seulement si la branche `android` a changé.
