# Runelift : fiche de reprise

Ce fichier sert à **continuer le projet avec une autre IA** (ChatGPT, par exemple) quand Claude n'a plus de crédits, puis à **revenir avec Claude** sans rien perdre.
Règle d'or : à la fin de chaque séance de travail, quelle que soit l'IA, on ajoute une ligne dans le **Journal** tout en bas.

---

## 1. Où sont les choses

| Quoi | Où |
|---|---|
| Code de l'appli (web) | dépôt GitHub `gavaliagb-source/carnet-muscu`, branche **main** |
| Appli en ligne | https://gavaliagb-source.github.io/carnet-muscu/ (GitHub Pages, se met à jour tout seul après un push sur main, environ 1 min) |
| Coquille Android (Capacitor) + montre Wear OS | même dépôt, branche **android** (le code natif est dans `native/`) |
| APK de test | GitHub → Releases → `android-test` (`runelift-test.apk` téléphone, `runelift-montre.apk` montre), recompilés à chaque push sur la branche android |
| Règles Firebase | `firestore.rules` (copie publique, à publier à la main dans la console Firebase) |
| Politique de confidentialité | `privacy.html` |
| Test des traductions | `tests/en-scan.js` |

**Fichiers principaux de la branche main**
- `index.html` : **toute l'appli** (HTML, CSS et JavaScript dans un seul fichier, environ 16 000 lignes).
- `exos.js` : la bibliothèque d'exercices. `exos-fr.json` et `exos-en.json` : les consignes.
- `sw.js` : le service worker (hors ligne, cache, notifications de repos).
- `version.json`, `changelog.json` : la version publiée.
- Dossiers d'images : `boss/`, `cls/` (classes), `comp/` (compagnons), `chest/`, `pot/`, `shop/`, `wp/` (armes), `frm/`, `ban/`, `emb/`, `rd/` (images d'exercices).

## 2. Règles du projet (à respecter par toutes les IA)

- Répondre **en français**.
- Penser à **des milliers d'utilisateurs** : Firebase reste sur le plan gratuit **Spark** (50 000 lectures par jour). Ne jamais activer la facturation. Éviter toute lecture en boucle.
- **Aucun émoji ni icône dessinée à la main dans l'interface.** Les émojis sont permis seulement dans les réactions et les provocations du chat.
- Ne jamais écrire « gratuit » comme promesse. Ne jamais écrire le nom d'un autre jeu vidéo dans l'interface.
- Personnages et créatures **100 % originaux**.
- Prompts d'images (Gemini) : fond uni sombre `#0f1114`, style autocollant de jeu mobile, contours nets. Le fond est retiré ensuite pour obtenir une image webp transparente.
- **Jamais de secrets** dans le dépôt ni dans une conversation : jetons GitHub ou Google, clé privée, clé de signature Android (keystore), courriel privé. Le courriel public est runelift.app@gmail.com.
- Tous les textes passent par `T('français', 'anglais')`. Une traduction mot à mot ne suffit pas : l'anglais doit être naturel, avec des contractions.

## 3. Comment le code est organisé (index.html)

- `S` : tout l'état du joueur, sauvegardé dans le stockage du navigateur (`saveLocal()` différé de 400 ms ; `save()` sauvegarde et vide les caches de rendu).
- `render()`, `setRoot(onglet)`, `go(écran)` : la navigation. La liste des écrans est l'objet `VIEWS`.
- Les boutons ont un `data-act="…"`, et tout passe par `onClickAct` (un grand `switch`).
- `modal(html)`, `closeAll()`, `toast(message)`.
- `GAME()` : vrai si le mode « Carnet + Aventure » est actif.
- **Économie** : l'XP vient seulement des séances (séance, séries, records, plus le bonus des coffres de séance). Tout le reste paie en **Or** (`goldAdd`, `giveGold`). Constantes : `GOLD`, `GOLD2`, `GOLD_CH`.
- **Héros** : `hunter()` (niveau, rang), `clsCur()` (classe), `pclMast()` (maîtrise), `attrOpen()` (arbre du héros).
- **Coffres** : `chestFill()`, `chestRoll()` ; le dé et le « quitte ou double » sont dans la fonction qui ouvre un coffre.
- **Donjon** : `weekDungeon()`, `dgLine()`, `potDgCheck()` (trésors cachés des salles), `dgChest()`.
- **Raid** : `raidCard()`, `raAttack()`, `RAID_BOSS`, `RA_SAY` (répliques des boss).
- **Boutique** : `shopWeek()`, `shopHtml()`, `IT_LORE` (légendes des objets).
- **Compagnons** : `COMP` (espèces), `COMP_VOICE` (répliques), `COMP_SL` (images endormies).
- **Lore** : `LORE_WORLD`, `CLS_LORE`, `STORY`, `STORY_TXT`, `BOSS_LORE_L`, `RAID_LORE`, `MENTOR`.

**Piège connu (important)** : beaucoup de lignes contiennent plusieurs instructions. Ne jamais ajouter un commentaire `// …` au milieu d'une ligne : il désactive tout le reste de la ligne. Utiliser `/* … */`.

## 4. Publier une nouvelle version

1. Changer la version affichée et la révision croissante dans `runelift-config.js`. Modifier la version des règles de raid seulement si la mécanique change.
2. Ajouter en haut de la liste `CHANGELOG` une entrée `{v: 'x.y.z', d: 'AAAA-MM-JJ', fr: [...], en: [...]}`.
3. Reporter la révision et la version affichée dans `version.json`.
4. Commit sur main, puis push. Vérifier ensuite `…/carnet-muscu/version.json`.
5. Côté joueur : fermer et rouvrir l'appli deux fois, puis vérifier la version en bas des Réglages.
6. L'APK n'est à réinstaller que si la branche **android** a changé.

Avant chaque push, vérifier la syntaxe : extraire le grand `<script>` et lancer `node --check` dessus. Pour tester en local : `python3 -m http.server 8770` dans le dossier, puis ouvrir http://localhost:8770/.

À la sortie Play Store, mettre `APP_DISPLAY_VERSION` et `version.json.display` à `1.0.0`. La détection des mises à jour compare seulement `APP_VERSION` et `version.json.v` avec `verCmp`. Ces deux valeurs doivent rester égales et croissantes (par exemple `10.2.1` après `10.2.0`). Côté Android, continuer également à incrémenter le `versionCode` du Play Store. La version stockée des règles d’un raid en cours reste celle du lancement.

## 5. Où on en est (au 2 décembre 2026, version v10.2-beta)

**Fait récemment**
- Économie v2 (une seule monnaie, l'Or).
- Arbre du héros, navigation en 4 onglets.
- Refonte narrative FR/EN : noms des boss, mentors, voix des compagnons, Barnabé.
- Donjon mystère, quitte ou double au dé, légendes de la boutique, aura de maîtrise.
- Familier parasite secret, avec ses images et ses poses endormies.
- Audit final de lancement.
- Visuels définitifs des quatre objets de Barnabé et activation du Fantôme perdu avec ses six poses.

**Reste à faire par le propriétaire**
- Publier la règle Firestore des codes ami : console Firebase → Firestore → Règles → bloc `match /codes/{code}`. Le bloc à copier est dans `firestore.rules`.
- Créer une **clé de publication Android** (upload key) et la mettre dans les secrets GitHub. Ensuite seulement : compiler un fichier `.aab` de publication pour le Play Store.
- Tester sur un vrai téléphone : le bouton « Série faite » sur l'écran verrouillé, la montre Wear OS.

## 6. Méthode automatique (recommandée) : Codex de ChatGPT

Codex est l'agent de programmation de ChatGPT. Il travaille directement dans le dépôt GitHub : rien à copier ni à coller.
1. Dans ChatGPT, ouvre **Codex** et connecte ton compte GitHub au dépôt `gavaliagb-source/carnet-muscu`.
2. Écris ta demande en français, comme tu le ferais avec Claude. Codex lit tout seul `AGENTS.md`, qui l'envoie vers cette fiche.
3. Codex propose ses changements sous forme de **demande de fusion** (pull request).
4. GitHub lance tout seul la **Vérification Runelift** (syntaxe et anglais). Un crochet vert veut dire que tu peux fusionner. Une croix rouge : demande à Codex de corriger.
5. Tu fusionnes (bouton « Merge »), même depuis ton téléphone. L'appli se met à jour en ligne environ 1 minute plus tard.

Garde-fou : si un changement est poussé directement sur main et casse la syntaxe, GitHub l'annule automatiquement.

## 6 b. Méthode manuelle : message à coller dans ChatGPT

> Tu reprends le développement de Runelift, une appli de musculation avec un jeu de rôle (PWA en un seul fichier `index.html`, plus une coquille Android). Lis d'abord cette fiche de reprise au complet et respecte ses règles (section 2). Je vais te coller les parties du code dont on a besoin. Pour chaque changement, donne-moi **le texte exact à chercher** dans `index.html` et **le texte exact qui le remplace**, en entier, sans « … », pour que je puisse le coller dans l'éditeur GitHub. Ne réécris jamais tout le fichier. À la fin, donne-moi la ligne à ajouter au Journal de REPRISE.md et la nouvelle version (sections 4 et 7).

Astuce : `index.html` est trop gros pour être collé en entier. Sur GitHub, ouvre le fichier, fais Ctrl+F pour trouver la fonction voulue, et colle seulement cette partie à ChatGPT.

## 7. Journal (ajouter une ligne à chaque séance de travail)

| Date | Version | Qui | Ce qui a changé |
|---|---|---|---|
| 2026-11-30 | 9.203.0 | Claude | Poses endormies du familier parasite, fiche de reprise créée |
| 2026-11-30 | 9.203.0 | Claude | AGENTS.md et CLAUDE.md (lus automatiquement par les agents), vérification automatique sur GitHub |
| 2026-11-30 | 9.204.0 | Claude | Riposte du boss de raid, 4 nouveaux objets (INV), secrets : Insomniaque, Barnabé tapoté 7 fois, record d'anniversaire, trois 1 au dé, séance oubliée volée, titres secrets (SECRET_T) |
| 2026-11-30 | 9.205.0 | Claude | Easter egg du fantôme perdu (ghostStart, ghostPaint, ghostTap, COMP.fantome) prêt mais en veille : GHOST_ART = false tant que les images comp/fantome0-2.webp et 0s-2s.webp ne sont pas en ligne |
| 2026-11-30 | 9.206.0 | Codex | Détourage et intégration des quatre visuels de Barnabé et des six poses du Fantôme perdu. Activation de la découverte et des poses endormies. |
| 2026-11-30 | 9.207.0 | Codex | Rencontre du Fantôme perdu rejouable dans le mode test. Aperçu des formes et des poses endormies du Fantôme et du Familier parasite. |
| 2026-11-30 | 9.208.0 | Codex | Animations de la tête, des yeux et de la queue pour les trois formes du Fantôme et du Familier parasite, avec le moteur des autres compagnons. |
| 2026-11-30 | 9.209.0 | Codex | Parasite ancien : clignement décalé des cinq yeux et larme repositionnée sous un œil principal. |
| 2026-11-30 | 9.210.0 | Codex | Clignement des deux yeux du Sanglier de bronze aux trois stades. Les quatre objets spéciaux de Barnabé sont proposés chaque semaine. |
| 2026-11-30 | 9.211.0 | Codex | Affichage des quatre objets spéciaux dans le sac de potions, même à zéro. |
| 2026-11-30 | 9.212.0 | Codex | Recentrage et ajustement des deux zones de clignement du Renardeau. |
| 2026-11-30 | 9.213.0 | Codex | Test du Fantôme dans les vrais menus avec déplacement après chaque rencontre, indice facultatif et progression séparée de la quête. |
| 2026-12-01 | 9.214.0 | Codex | Retrait des révélations sur les contenus cachés dans les notes publiques FR/EN et leur historique. |
| 2026-12-01 | 9.215.0 | Codex | Chargement des réglages d’expérience avant le premier calcul de la Forme du jour sur le Web. |
| 2026-12-01 | 9.216.0 | Codex | La carte distingue la récupération musculaire estimée de la forme générale et cible les options d’allègement. |
| 2026-12-01 | 9.217.0 | Codex | Refonte de l’écran Récupération avec carte musculaire interactive et détail par muscle. |
| 2026-12-01 | 9.218.0 | Codex | Résultats du donjon dans les notifications, motif de déblocage des récompenses, origine des coffres et carte partagée dans Rangs par muscle. |
| 2026-12-01 | 9.219.0 | Codex | Silhouettes anatomiques avant et arrière plus détaillées pour Récupération et Rangs par muscle. |
| 2026-12-01 | 9.220.0 | Codex | Correction des charges par côté dans les séances et au préremplissage. Unités explicites dans l’historique et retrait de la conversion en bloc des anciennes charges. |
| 2026-12-01 | 9.221.0 | Codex | Audit des écrans et de l’intégrité du carnet. Conversion lb/kg, conservation des données à l’édition, recalcul du bilan, import/export CSV et fusion des corrections entre appareils. Tests FR/EN en CI. |
| 2026-12-01 | Wear OS | Codex | Écran de séance adapté à la montre ronde, boutons de réglage, navigation tactile et compteur de repos. Les ajustements de reps préservent la charge prévue. |
| 2026-12-01 | 9.222.0 | Codex | Audit du catalogue FR/EN et des programmes. Identité partagée par les alias vérifiés pour l’historique, les charges, les records et la recherche, sans réécrire les séances. Test de régression du Leg Curl en CI. |
| 2026-12-01 | 9.223.0 | Codex | Audit des consignes FR/EN et des illustrations. Corrections de technique, consignes cardio, visuels liés à un mouvement identifié et chargement indépendant de chaque fiche. Contrôle du catalogue et des WebP en CI. |
| 2026-12-01 | 9.224.0 | Codex | Synchronisation entre appareils de la classe, de la présentation de Barnabé et des préférences de charge par côté. Lecture avant sauvegarde, écriture atomique et test de deux appareils en CI. |
| 2026-12-01 | 9.225.0 | Codex | Synchronisation du carnet, des réglages, de la progression, des séances, étirements et minuteurs en cours et des images personnelles. Fusion à partir de la dernière sauvegarde commune, avec tests sur deux profils. |
| 2026-12-01 | 9.226.0 | Codex | Chat du raid et réactions lus depuis la fiche de guilde, envois et changements de réaction transactionnels. Test de deux appareils sur le même compte. |
| 2026-12-02 | 9.227.0 | Codex | Mise à jour ciblée de la fiche de guilde pour préserver le chat. Ajout et retrait explicites des réactions, test d’actualisation du raid et de reprise sur un autre appareil. |
| 2026-12-02 | 9.228.0 | Codex | Nouveau détourage de la Fiole du dormeur depuis l’illustration originale et adoucissement du bord inférieur des douze portraits de classes hybrides. |
| 2026-12-02 | 9.229.0 | Codex | Retouche du buste du Sage masculin, cadrage de la carte Statut et suppression de l’ombre lourde sur la carte et la fiche de classe. Vérification en thème clair et sombre. |
| 2026-12-02 | 9.230.0 | Codex | Vérification des 20 portraits de classe. Retouche des flammes du Moine et des particules du Soigneur sur les deux apparences de chaque classe. |
| 2026-12-02 | 9.231.0 | Codex | Retrait de l’ombre portée commune aux portraits de classe. Vérification de Mon personnage et de la liste des classes en thème clair et sombre, avec l’aura de maîtrise. |
| 2026-12-02 | 9.232.0 | Codex | Détail des étirements depuis l’historique avec copie des exercices, silhouette interactive dans Carte des muscles et conservation locale des messages temporaires dans Notifications. |
| 2026-12-02 | 9.233.0 | Codex | Équilibrage du raid à partir du 7 décembre : réserve de dégâts libérée par les coéquipiers, soutien et attaques toujours accessibles, progression avec renforts et bonus critique de Tordorage réduit. |
| 2026-12-02 | v10.0-beta | Codex | Moteur de raid à paliers, Résonance, Garde visible, butin et boutique. La bascule hebdomadaire est prévue le 7 décembre. Les règles Firestore de la bêta doivent être déployées avant la mise en service des raids partagés. |
| 2026-12-02 | v10.1-beta | Codex | Réactions élémentaires, six boss tactiques, talents et Forge +5/+10. Les nouvelles règles sont sélectionnées pour les nouveaux raids bêta à partir du 7 décembre. Les règles Firestore sont préparées dans le dépôt pour la publication groupée après la v10.2-beta. |
| 2026-12-02 | v10.2-beta | Codex | Douze familiers de raid, humeurs, consommables tactiques, Alchimie et butin de séance. La transaction enregistre le reçu quotidien et le combat ensemble. Règles Firebase préparées dans le dépôt, vérifiées statiquement et à publier séparément. |
| 2026-12-02 | v10.2-beta | Codex | Validation Firestore alignée sur les clés de combo de 3 caractères. Tests des écritures de rang, de date locale et de Surcharge avec Lien profond et Tortue des runes. |
| 2026-12-02 | v10.3-beta | Codex | Polissage de la récupération, du minuteur, de l’historique et de Barnabé. Coffres reportables avant ouverture, plafonds de potions avec conversion en Or, cloche cliquable et défis remaniés. Révision client 10.3.0 et règles du raid v10_2_beta. |
| 2026-12-02 | v10.4-beta | Codex | Chat de guilde : contraste, réactions au-dessus des bulles, regroupement par auteur et par jour. Les annonces de record sont traduites à la lecture et publiées une fois par exercice à la fin de la séance. |
| 2026-12-02 | v10.5-beta | Codex | Fiche familier avec vitrine, frise d’évolution, cœurs du jour et pouvoirs de raid. Le choix du RPE devient direct, les réglages de repos sont séparés par usage et « Parle-nous de toi » peut être annulé. Le compagnon du minuteur se règle dans Minuteur et son. |
| 2026-12-03 | 10.5.1 | Codex | Raid bêta de guilde anticipé jusqu’au dimanche 6 décembre au soir, document distinct et retour automatique au cycle du lundi 7 décembre. |
| 2026-12-03 | 10.5.2 | Codex | Interface du raid de guilde, effets et aperçu des attaques, retour d’impact et équipe compacte. |
| 2026-12-03 | 10.5.3 | Codex | Mini-barre de raid, impact du coup confirmé, fil de combat et seuil du butin. L’Œuf parasite absorbe aussi 25 % de l’Or de séance. |
| 2026-12-03 | 10.5.4 | Codex | Aide intégrée au raid de guilde avec les étapes, le lexique, les récompenses et la légende du boss. |
| 2026-12-03 | 10.5.5 | Codex | Le raid affiche les coups confirmés sans dépendre des animations et distingue les refus Firestore des erreurs d’affichage. |
| 2026-12-03 | 10.5.5 | Codex | Tests du contenu de la transaction de raid pour la création et la mise à jour après Méditation profonde, sans accès à Firebase. |
| 2026-12-03 | 10.5.6 | Codex | Démarrage protégé si le module de raid manque et mise en conformité des sessions de guilde reprises après une fusion de sauvegardes. |
| 2026-12-03 | 10.5.6 | Codex | Corrigé dans les règles Firestore le dépassement du plafond de 1 000 expressions lors d’une attaque sur un raid existant. Reproduction et validation sur l’émulateur local. Le bloc Raid doit être publié dans Firebase. |
| 2026-12-03 | 10.5.7 | Claude | Diagnostic copiable quand Firebase refuse une action de raid (état lu, état envoyé, chemin), pour trouver la règle qui bloque. |
| 2026-12-03 | 10.5.8 | Claude | Réglages affiche le numéro complet (ex. 10.5.8). Le service worker (cache v13) revalide les scripts de l’appli à chaque chargement pour que les correctifs arrivent tout de suite. |
| 2026-12-03 | 10.5.9 | Claude | Avant d’écrire le raid, le client remplace NaN, Infinity et -0 (refusés par les règles). Le diagnostic de refus marque ces valeurs. Émulateur Firestore (branche diag-rules) : la vraie écriture refusée passe avec les règles du dépôt. |
| 2026-12-03 | 10.5.10 | Claude | Règles Firestore : contrôle du joueur limité aux champs changés, raidCore séparé, sondes de diagnostic raidProbe/{uid}/p/{k}. Sur un refus, le client rejoue chaque partie du contrôle et l’ajoute au diagnostic. Les règles sont à republier dans la console. |
| 2026-12-05 | 12.4.0 | Claude | Donjon, « Rythme & Économie » : `TUNE.hp` {mob 2.3, elite 2.0, boss 4.2} (v12.3 : 3.4 / 4.8 / 6) et `TUNE.dmg` {mob 2.3, elite 2.9, boss 1.8}, Fureur dès le tour 5 à +15 %/tour, Bouclier traversé 2 tours plus tard (`furyPierceDelay` 2), Néant et Sablier des Âges : tour 4. Prix de Boutique (`PRICES`, `runeCost`, `potionCost`, `relicCost`, `scrollCost`) : base 25-45 Or, avancé 55-80 Or, `SHOP.markup` 1, `STALL.combat.dice` 1, revente = moitié du prix de Boutique, Dette d'Or à 110 Or. Dés ennemis : même face = même valeur, faces différentes = valeurs différentes (`foeNow`, `c.eplain` pour les combats sans lancer) ; style cramoisi texturé. Coup fatal : Épées restantes jouées à blanc (`overkill`, coups `overkill: true`, `win` déplacé à la fin), total et surplus affichés. Préchargement d'images (`preload`, `preloadRun` : new Image() + decode()). Boutique centrée (`.n1`/`.n2`, `.solo`), Runes Négatives en cadre violet irisé. Nouveau `scripts/rogue-sim.js` (runs entières, joueurs « casual » et « expert ») : `node scripts/rogue-sim.js 500`. Illustrations attendues : `assets/dungeon/rune_repeteur.webp` (Écho Runique) et `rune_ampli.webp` (Amplificateur), à ajouter ensuite dans `ART`. |
| 2026-12-05 | 12.3.0 | Claude | Donjon, « Boutique Post-Combat & Correctifs » : la Boutique s'ouvre après chaque combat gagné (`reward.stall` puis `afterNode` → `openShop(run, pool, kind)` avec `STALL` combat / elite / guardian ; pas après une Esquive, ni après le Boss de la run), plus de salle Boutique sur la carte (`WEIGHTS`, `allowed` ; une vieille sauvegarde qui en contient encore marche toujours). Calibrage par simulation (1 500 runs par profil) : prix des étals +20 % (`SHOP.markup`), pas de Relique à l'étal d'Élite, article de dés 1 fois sur 2 après un combat normal, Dette d'Or ×1,5 et déblocage à 150 Or, Couronne d'Or +0,1×. Potions d'Événement : `potionsLost` et même choix que pour une récompense. Correctifs : pastilles des dés ennemis (`<em>` au lieu de `<span>`), animation de relance relancée à chaque fois, titre de Victoire hors de la zone qui défile (`.dnjfixed`), salle courante à la couleur de son type, noms de Runes sur 2 lignes (`runeLabel`, `SHY`). |
| 2026-12-05 | 12.2.0 | Claude | Donjon, « Confort & Duel 5v5 » : 5 vrais dés ennemis (`FOE` : faces A1/A2/A3 et G1/G2, dés par rang, `foeCombo`, `foeExpect` qui cale la valeur de base sur la moyenne de tous les lancers pour que l'intention reste la moyenne du tour ; `c.duel` faux en combat `flat` : faces simples et intention exacte), résumé chiffré (`intentView` : `combo`, `total`, `strikes`), Entrave qui recalcule tout. Tour sans attaque ni Garde : petite Garde (`FOE.idleGuard`). Ceinture à 3 potions (`POTION_SLOTS`, `swapPotion`, `cashPotion` +10 Or, `shopBuyPotion(…, slot)`). Vitesse ×1/×2 (`rogueSpeed`, `rogueMs` dans runelift-config.js, réglage `rogueFast`, `hurry()` accélère les animations CSS). Simulation de runs entières : même difficulté qu'en v12.1. |
| 2026-12-05 | 12.1.1 | Claude | Donjon : illustrations `face_echo`, `face_croissance`, `face_berserk` (224 px) et `shop_trempe` (256 px), recadrées, ajoutées à `ART`. |
| 2026-12-05 | 12.1.0 | Claude | Donjon, « la Forge des Dés » : Matériaux de dés (`Dice.MATS`, `run.mats`, `c.mats`, `c.broken`, `setMat`) : Verre ×2 et 25 % de bris par volée, Acier +15 Bouclier si verrouillé ou gelé, Lourd +50 % et jamais relancé. Article « Trempe de Dé » (`SHOP.temper` 40 Or, `shopBuyTemper`, sans tirage). Faces Écho (`Dice.resolve`, `combo().faces`), Croissance (`c.grow` par dé) et Berserk (×2,5 et non ×2 : la Double Épée faisait déjà ×2 sans contrepartie). Cadre du Matériau en `::before` sur le dé pour rester lisible avec verrou et sabotage. Illustrations manquantes (icône à la place) : `face_echo`, `face_croissance`, `face_berserk`, `shop_trempe`. |
| 2026-12-05 | 12.0.1 | Claude | Donjon : illustrations `potion_miroir`, `potion_entrave` et `face_vide` (WebP 256 et 224 px, recadrées), ajoutées à `ART`. |
| 2026-12-05 | 12.0.0 | Claude | Donjon, « le Duel de Dés » : dés de l'ennemi (`EDICE`, `rollEnemyDice`, `enemyDice`, `c.edice` + `c.esig` ; `intentView` rend `strikes` et tient compte des dés brisés), sabotages Gel / Brûlure / Malédiction pour Élites, Gardiens et Boss (`SABOTAGE`, suite de hasard à part `c.erng`, jamais en combat `flat`, attaque −15 % ce tour-là pour garder la difficulté : simulation de runs entières identique à la v11.5), face `vide` (hors combinaison), relance forcée (`FORCE`, action `force`), potions Huile de Miroir et Sceau d'Entrave (cibles `from`/`to` et `die`, rien n'est bu sans cible valable), Potion d'énergie renommée Fiole de Relance. Interface : `foeDiceHtml`, `foeText`, mode de visée `aim`. Illustrations manquantes (icône à la place) : `potion_miroir`, `potion_entrave`, `face_vide`. |
| 2026-12-05 | 11.5.0 | Claude | Donjon, animations et ambiance (aucun changement de règles) : mort de chaque ennemi selon son rang (`slainSeq` + `DEATH_MS` : normal 400 ms, Élite 750 ms, Gardien/Boss 1,2 s), Feu de camp vivant (`campAmb` : flamme qui vacille, braises), effet de 500 ms sur Se reposer / Forger / Épurer (`campFx` : l'état est appliqué et sauvegardé avant l'effet, rien ne dépend du délai), 6e ambiance musicale `camp` (`assets/audio/music_feu.mp3`, mono 64 kb/s), fondu entre ambiances à 600 ms. |
| 2026-12-05 | 11.4.0 | Claude | Donjon, confort et finitions : valeur des dés verrouillés (.dnjdval), règle de carte sans 2 Boutiques ni 2 Feux de camp reliés d'affilée (rogue-map.js : REPEATLESS, aussi dans extend et validate), Reliques en médaillons ronds (.dnjrel), badges .dnjkind, Sceaux de Combinaison différenciés (COMBO_UI, comboTile), mort des Boss et Gardiens (slainSeq, classes fatal, dissolve, .dnjslain, son doom), barre du haut qui se resserre sans rien couper (fitTop), correction d'un raccourci font invalide dans les CSS récents. |
| 2026-12-04 | 11.3.0 | Claude | Donjon, menus : hall en 3 onglets (variable hall : play, daily, prog ; data-rg=htab), grille de 5 Biomes, Palier avec règles en fenêtre (tip tier), bandeau du Défi du jour, pied sur une ligne. Titres .dnjtitle avec filet doré à la place des icônes (.dnjhero ne sert plus qu'à l'avant-combat). Fin de run : grille .dnjsum.four, log en .dnjmbar, blocs Runes et Reliques masqués si vides. Fond d'ambiance aussi sur le hall et la fin de run. La note « Version 11 » passe dans Progression et s'efface une fois vue. |
| 2026-12-04 | 11.2.1 | Claude | Donjon ouvert à tous les niveaux pendant la bêta (BETA_OPEN dans rogue-ui.js ; UNLOCK_LV revient à 5 quand on le repasse à false). |
| 2026-12-04 | 11.2.0 | Claude | Donjon, habillage dark fantasy (bloc CSS « v11.2 » en fin de css()) : plus de vert fluo (#c6f135 remplacé par l'or #e8b54a), boutons or forgé et rouge sang, barres de PV (.dnjbar.ehp, .php), panneaux biseautés. Boutique : shop_booster, shop_combo, shop_scroll, shop_prisme (.webp), cartes .dnjdcard jumelles. Fond d'ambiance (.dnj.ambient) sur event, note, ante, reward, bossWin. Carte : barre .dnjmbar sur une ligne. Correctifs : l'animation d'entrée ne joue qu'avec .opening (elle repartait après chaque tremblement et montrait le hall), badges ramenés dans l'écran, dégâts centrés sur le portrait, notes au-dessus du bloc du héros. |
| 2026-12-04 | 11.1.1 | Claude | Donjon : illustration de la face Poison+ (face_poison2.webp), le badge ×2 de remplacement est retiré. |
| 2026-12-04 | 11.1.0 | Claude | Donjon : illustrations des faces de dé (assets/dungeon/face_*.webp, 224 px, 110 Ko au total ; Poison+ reprend face_poison avec un badge ×2). faceHtml affiche l'image, relief des dés en CSS (.dnjdie, .dnjdiein), cadre doré sur .lock et .hot, roulement dé par dé (dnjRoll) avec la nouvelle face qui apparaît en cours d'animation. |
| 2026-12-04 | 11.0.0 | Claude | Donjon v11 : 5 Dés Runiques à la place des 4 boutons (rogue-dice.js : FACES, DECK_FACES, COMBOS, combo, levelUp, setFace). Moteur : c.dice, c.hand, c.rolls, c.combos, actions lock, reroll, volley (playVolley), suite de hasard à part (c.drng), Poison (enemy.poison), TUNE.dice, PV et dégâts ennemis relevés par simulation. Les anciennes actions basic, parry, skill, weapon restent des gestes internes, joués par la volée et par les tests (RogueUI._act). PA devenus Relances (Cœur de Titan : −1 Relance). Boutique : shop.booster, shop.combo, shopBuyBooster, shopBuyCombo ; Élites : reward.combos. Migration : une run sans run.dice est refermée et la Clé rendue. Journal : combinaisons, niveauxCombinaisons, des. |
| 2026-12-04 | 10.5.48 | Claude | Donjon : Défi du jour (dailyOf, run.daily, S.rogue.daily, champ dj de la fiche de guilde, règle ajoutée dans firestore.rules, à recopier dans la console), Présages (Engine.OMENS, omenFor, dodge, phase ante), Sceaux de Deck (S.rogue.seals), écran de fin (killer, record, goal). |
| 2026-12-04 | 10.5.47 | Claude | Donjon, réglages validés par simulation de runs complètes : HEAL_AFTER_WIN .15 (Bandages .3), SHOP.reroll 5 et rerollStep 2, GUARDIAN_HP 1.1, TUNE.hp.elite 3.0, TUNE.furyPierceDelay 4. |
| 2026-12-04 | 10.5.46 | Claude | Donjon, équilibrage d'après deux journaux de run : plafonds Runes.GOLD_CAP (Avarice ×3, Lingot 25 tranches), TUNE.bastionCap (Bouclier gardé ≤ 100 % PV max), Fureur qui traverse le Bouclier (intentView.through, TUNE.furyPierce), MapGen.scaleDmg (+20 %/étage en Infini, PV toujours +35 %), Gardien différent des Élites de la carte. Journal : chemin, acquisitions, orAvant, bouclierMax, Or des ventes et événements. |
| 2026-12-04 | 10.5.45 | Claude | Donjon : journal de run exportable (rogue-log.js, run.log). Boutons « Exporter le log » et « Copier le log » sur l'écran de fin, la carte et la fenêtre du Biome. Fichier .json via shareOut, texte lisible au presse-papiers. Tests : tests/rogue-log.test.js et bloc dans rogue-browser.js. |
| 2026-12-04 | 10.5.44 | Claude | Donjon : Decks de départ (RogueEngine.DECKS, run.deck, S.rogue.deck). Mode Seed : run.code (RL-xxxx), graine = hash du code, et chaque salle tire son hasard de nodeRng(run, étiquette) dans rogue-ui.js, donc boutiques et butin ne dépendent plus du chemin ni des combats ; une run lancée avec un code tapé (run.shared) tire ses Runes dans tout le Grimoire. Archonte : combat.locked bloque le réordonnancement pendant un tour. Juice : cascade (.dnjslot.lit), tremblement (.quake), fissures sur la Rune pétrifiée, sons buy et reroll. |
| 2026-12-04 | 10.5.43 | Claude | Donjon : musiques de combat et de Boss échangées à la demande du propriétaire. music_combat = beyond_the_final_gate (178 s), music_boss = last_life_standing (173 s). Les trois autres attributions sont confirmées. |
| 2026-12-04 | 10.5.42 | Claude | Donjon : 10 ennemis de plus (21), portraits boss_medusa, boss_givre_blizzard, boss_forge_titan, boss_neant_archonte et 6 enemy_* (455 Ko), champ art dans ENEMIES. BIOME_FOES : monstre, Élite (Gardien) et Boss par Biome, la moitié des combats et Élites du Biome sont remplacés (tirage séparé de la carte). Méduse dans RogueMap.BOSSES (Catacombes), ALL_BOSSES pour le Mode Infini. Nouvelles intentions : chill, temper, drain, sap, pierce, distort, petrify, ramp, et intentions au hasard (def.random). |
| 2026-12-04 | 10.5.41 | Claude | Donjon : 5 musiques dans assets/audio (music_exploration, music_combat, music_gardien, music_boss, music_victoire ; MP3 mono 64 kb/s, silences coupés, volume égalisé, 5,7 Mo en tout, chargées à la demande et jamais préchargées). rogue-music.js : TRACKS par ambiance (calm, fight, guardian, boss, victory), deux lecteurs par piste pour le fondu de boucle, fondu entre ambiances, reprise de position, secours en synthèse si un fichier manque. sw.js laisse passer les .mp3 sans les mettre en cache. |
| 2026-12-04 | 10.5.40 | Claude | Donjon : relance 8 Or +4 (SHOP.reroll), Scellés d'Édition (shop.seal, shopBuySeal), vente de Relique (shopSellRelic), Épurer au Feu de camp (purge, +6 % PV max), événement colporteur et offrande à la Stèle. Runes de position repeteur (Écho Runique) et ampli (Amplificateur) : 50 Runes, évaluateur réécrit avec fire() et une puissance pw. Nouveau fichier rogue-music.js : 3 ambiances synthétisées, fichiers assets/audio/dungeon_*.mp3 à lister dans TRACKS, réglages musicVol, sfxVol, audioMute. Écran de fin de run (summaryView, S.rogue.last enrichi, run.goldTotal). |
| 2026-12-04 | 10.5.39 | Claude | Donjon : 6 images de Reliques de Boss (relic_calice, relic_sceau, relic_maudite, relic_coeurtitan, relic_ages, relic_roi, 60 Ko). Trois fichiers du ZIP étaient mal nommés (lame, sablier et sceau échangés) : rangés d'après le dessin. S.rogue.last garde relics, biome et tier, affichés dans la carte « Dernière run ». |
| 2026-12-04 | 10.5.38 | Claude | Donjon : carte à 12 étages (RogueMap.FLOORS 12, MID 6, case guardian, +9 % par étage, Infini +35 %), run.top garde la hauteur de la carte de départ (anciennes runs à 6 étages). Paliers 1 à 10 par Biome (TIER_STEPS, tierMods, run.tier, S.rogue.tiers et tierSel, Or réel +5 % par Palier). 6 Reliques de Boss (RELICS avec boss: true, BOSS_RELICS, jamais en boutique). 6 événements Mystère de plus (fontaine, stele, ombres, coffre, tome, braises), gravure de Rune (rune.b), malédiction shopDebt et shopToll. |
| 2026-12-04 | 10.5.37 | Claude | Donjon : 4 Biomes (RogueEngine.BIOMES, run.biome, combat.biome). 6 images biome_*_arena et biome_*_map (340 Ko). Règles : Givre (Bouclier de départ, −10 % jusqu'à la 1re Parade), Forge (+15 % pour tous, Forger soigne 20 %, 3 Parchemins en boutique), Néant (Éditions ×2, Fureur au tour 6). Familles favorisées : 1 tirage sur 5 (favoured). Choix dans le hall (S.rogue.biome), badge .dnjbio et pop-up, décors par data-biome. |
| 2026-12-04 | 10.5.36 | Claude | Donjon : Pack 2, 24 Runes de plus (48), images rune_* ajoutées (380 Ko). Familles crit, alch, sang en plus de echo, fort, bleed, gold. Compteurs de run dans rune.n (rune.on pour le Phénix), gardés par finishCombat ; RogueRunes.status donne la valeur actuelle. Nouveaux contextes d'évaluation (enemyHpPct, relics, scrolls, potions, missing, pacte, proc, rolls). RogueEngine.leaveShop pour la Couronne d'Or. 6 épiques verrouillées de plus (unlocksFrom). |
| 2026-12-04 | 10.5.35 | Claude | Donjon : 14 images ajoutées dans assets/dungeon (campfire_bg, shop_bg, 4 potion_*, 8 relic_*, environ 310 Ko). Feu de camp refait (décor, lueur .dnjfire, 2 cartes .dnjchoice). Boutique en étalage (.dnjshelf, .dnjware, prix .dnjtag) ; achat et vente passent par les pop-ups (tip b, c, q, x et n). |
| 2026-12-04 | 10.5.34 | Claude | Donjon : bulles d'info en pop-up (popHtml), aide derrière un bouton i, plus de chevauchement (portrait qui rétrécit). Parchemins de Maîtrise (run.mastery, MASTERY), Éditions de Runes (rune.ed : or, prisme, neg ; RogueRunes.fit et capacity, 4 à 6 emplacements), intérêts sur l'Or (INTEREST), passifs d'ennemis (ENEMIES[id].passive ; gel de Givre-Fer, Garde brisée du Colosse, Venin de l'Araignée, Spectre à 100 %). Givre-Fer 300 PV, Spectre 82 PV. |
| 2026-12-04 | 10.5.33 | Claude | Donjon : écran noir corrigé pour les runs sauvegardées avant la 10.5.31 (pas de potions ni de Reliques dans l'état). upgrade() dans rogue-ui.js complète l'ancien état ; draw() a un écran de secours qui rend la Clé si une sauvegarde est illisible. Règle : tout nouveau champ de S.rogue.run ou S.rogue.combat doit être ajouté dans upgrade(). |
| 2026-12-04 | 10.5.32 | Claude | Donjon : bouton temporaire « +5 Clés (Test bêta) » (constante BETA_KEYS dans rogue-ui.js, à passer à false à la sortie de bêta). Les runs lancées avec une Clé de test (run.test) ne versent pas d'Or réel. |
| 2026-12-04 | 10.5.31 | Claude | Donjon : équilibrage (Parade 13 % des PV max, monstres plus forts et moins de PV), boutons d'action chiffrés via RogueEngine.preview, +1 PA visible, familier expliqué, carte refaite (médaillons, chemins courbes en pointillés, plaque du Boss), potions (2 emplacements) et 8 Reliques de run, nouveau fichier rogue-sfx.js (sons WebAudio). |
| 2026-12-04 | 10.5.30 | Claude | Donjon, étape 3 + équilibrage. Moteur : ennemis à l'échelle du héros (TUNE dans rogue-engine.js : PV et Garde selon les dégâts de base, coups selon les PV max), Fureur des Élites/Boss après le tour 8, Parade = 22 × PV max / 104, bonus fixes des Runes à l'échelle (Runes.amount, FLAT), Saignement qui baisse de max(1, échelle). Boutique (openShop, shopBuy, shopReroll, shopSell, Dette d'Or à 250 Or dépensés), événements (rollEvent, eventOptions, eventChoose : altar, mirror, smith, ambush). UI : glisser-déposer en temps réel (plus de flèches), badges de combo, écrans shop/event/grimoire. Les tests de règles utilisent startCombat(…, {flat: true}) ; les tests d'équilibrage simulent 3 héros. Réglage par simulation : voir le bot dans tests/rogue-engine.test.js. |
| 2026-12-04 | 10.5.29 | Claude | Donjon : 36 images du propriétaire converties en WebP dans assets/dungeon/ (10 Mo → 0,9 Mo), listées dans ART (rogue-ui.js). Fond d'arène en combat (.dnj.arena). Marge blanche retirée sur rune_lingot et rune_plaie. Les images ne sont pas préchargées par sw.js : elles se chargent à l'affichage. Test : liste ART = fichiers présents. |
| 2026-12-03 | 10.5.28 | Claude | Donjon roguelite, étape 2 : rogue-ui.js (fenêtre plein écran #rogue, classes CSS préfixées dnj, état dans S.rogue : keys, run, combat, unlocked, last). Carte, combat animé, récompenses, Feu de camp (repos ou forge), Mode Infini. Boutique et Mystère : provisoires jusqu'à l'étape 3. Or de run séparé ; Or réel plafonné en fin de run via giveGold('rogue', id). Clés : rogueKey(session) dans finishWorkout. Images : dossier dungeon/ + liste ART dans rogue-ui.js (vide = dessins de remplacement, aucune requête). Ancien donjon renommé « Défi de la semaine » (textes seulement, code weekDungeon inchangé). Test : tests/rogue-browser.js. |
| 2026-12-03 | — | Claude | Donjon roguelite, étape 1 (moteur seul, pas encore branché à l'appli) : rogue-runes.js (24 Runes, évaluateur gauche→droite, Miroir), rogue-map.js (carte procédurale à graine, Mode Infini), rogue-engine.js (combat tour par tour pur, état JSON). 41 tests dans tests/rogue-engine.test.js. Aucun changement visible : pas de nouvelle version. |
| 2026-12-03 | 10.5.27 | Claude | Notes du propriétaire : repos superset = rOf(e)/taille du groupe ; fatigue par faisceau d'épaule (recovery().heads, deltHeads, musTN) ; stocks boutique revus et toujours affichés (.shpr margin-top:auto) ; chrono plein écran identique sans familier (.minimal ne cache que .btcomp) ; mentorSay nomme le mentor et n'entre plus dans les notifications ; Lune sans consigne. |
| 2026-12-03 | 10.5.26 | Claude | Ménage : 5 captures inutilisées à la racine et 24 WebP d'exercices orphelins (associations retirées en 9.223.0) supprimés. sw.js ne précharge plus changelog.json ni exos-fr/en.json : loadTxt() charge la langue active 5 s après l'ouverture et le SW la garde hors ligne. |
| 2026-12-03 | 10.5.25 | Claude | Lexique Résonance corrigé : bonus en plus du coup (rien n'est retiré), libération plafonnée aux dégâts du coup de l'allié, exemple chiffré 337. |
| 2026-12-03 | 10.5.24 | Claude | Lexique : définition de la Résonance réécrite avec un exemple chiffré (200 frappés → 50 en réserve → déclenchés par le coup suivant d'un coéquipier), et mention explicite qu'elle ne sert à rien en solo. La tuile de Résonance dit maintenant qu'il faut un coéquipier quand la guilde n'a qu'un membre. |
| 2026-12-03 | 10.5.23 | Claude | Raid : coins vides à gauche de la jauge de vie (le remplissage gardait un rayon de 11 px dans une piste de 7 px). Bouton « Règles » de la bannière retiré, il doublait celui de l'en-tête. Tuiles d'attaque compactées (icône 42 px, hauteur 58 px) pour tenir à l'écran. Une attaque trop chère reste touchable et répond par un son, une secousse et un message au lieu de ne rien faire. |
| 2026-12-03 | 10.5.22 | Claude | Décors de boss remplacés par des versions stylisées, assorties au trait des créatures (les premières étaient photoréalistes et juraient). 243 Ko au total au lieu de 298. Le filtre d'assombrissement est allégé puisque les nouveaux décors reculent d'eux-mêmes. |
| 2026-12-03 | 10.5.21 | Claude | Raid : l'animation de coup était redevenue invisible — .rdart occupait toute la bannière, donc l'effet (inset -14 %) s'étalait au lieu de se concentrer sur la créature. L'art reprend un carré centré, avec sa propre secousse recentrée. Le décor est légèrement désaturé et assombri pour que la créature ressorte. |
| 2026-12-03 | 10.5.20 | Claude | Décors de boss fournis par le propriétaire : boss/bg0..bg5.webp (1152x648, 27 à 68 Ko, 298 Ko au total). BOSS_BG passe à true. Un seul décor se télécharge par semaine puisqu'un seul boss est actif. |
| 2026-12-03 | 10.5.19 | Claude | Raid : le flou derrière le boss est retiré (rendu laid). À la place, une couche de décor boss/bg{id}.webp derrière l'illustration, une ombre portée sous la créature et une ombre au sol. Drapeau BOSS_BG dans index.html — à passer à true quand les six décors seront là. |
| 2026-12-03 | 10.5.18 | Claude | Raid : l'énergie devient une jauge qui se vide (remplissage = restant / (restant + dépensé)). La bannière n'est plus recadrée — l'image carrée reste entière et une copie floutée de la même image remplit les côtés, donc aucune nouvelle illustration n'est nécessaire. |
| 2026-12-03 | 10.5.17 | Claude | Raid : les noms d'attaque se cassaient en syllabes sur téléphone (le badge de coût flottant rognait la colonne de texte). Coût et dégâts passent sur une ligne sous le nom. Le nom du boss descend sous la bannière. Attaques indisponibles en transparence au lieu du gris. |
| 2026-12-03 | 10.5.16 | Claude | Raid refait en écran de combat (d'après une maquette du propriétaire) : bannière 16:9, titre doré, jauge de vie encadrée de losanges, pastilles Garde/Résonance/Point faible, ligne énergie + familier, grille d'attaques 2x2 colorées par type avec badge de coût et dégâts estimés. Tout tient dans un écran ; équipe, journal et détails passent dessous. |
| 2026-12-03 | 10.5.15 | Claude | Raid : l'art du boss tressaille et s'illumine quand il encaisse (classe .rdhit, lisible aussi sur la miniature passée à 54 px). La bulle « X dégâts directs » ne s'affiche plus quand la ligne d'impact est déjà sous la barre de vie : elle recouvrait le boss au moment du coup. |
| 2026-12-03 | 10.5.14 | Claude | Raid : le saut de vue de la 10.5.13 est retiré (brutal). À la place, les attaques remontent juste sous l'état du combat, et la barre collante porte l'art du boss en petit — le coup s'y joue quand le grand boss est hors écran. |
| 2026-12-03 | 10.5.13 | Claude | Raid : plus de confirmation quand il n'y a pas de consommable à choisir (le modal ne faisait que répéter la carte). « Dernières actions » et « Journal de combo » fusionnés en une seule liste (dégâts + heure + effets). Après une attaque, la vue saute sur le boss pour que l'animation soit visible. |
| 2026-12-03 | 10.5.12 | Claude | bugNote() : les pannes rattrapées par le code (tout ce qui passait par console.warn, dont les refus Firestore du raid) remontent dans la collection bugs. Avant, seules les erreurs non attrapées étaient signalées. Même plafond de 15 par session et même filtre anti-bruit. |
| 2026-12-03 | 10.5.11 | Claude | Le fantôme se cache dès le début de la séance entre 2 h et 5 h (avant : à la fin). S'il reste introuvable, un rappel « À l'aide!! » arrive à la fin de la séance, au plus une fois par jour. Il peut désormais apparaître pendant une séance en cours. |
| 2026-12-03 | — | Claude | Raid réparé et confirmé en jeu. Cause : les règles dépassaient le plafond de 1 000 expressions par écriture du vrai Firestore (l’émulateur, lui, les acceptait). Les sondes raidProbe restent en place pour diagnostiquer un futur refus. |
