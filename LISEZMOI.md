# Runelift — coquille iPhone

Cette branche contient seulement l'emballage iPhone (Capacitor) de Runelift, comme la branche `android` pour Android.
L'appli elle-même vit sur la branche `main` et est chargée depuis le site : une mise à jour du site arrive aussi sur iPhone, sans repasser par Apple.

GitHub fabrique l'appli sur un Mac à chaque changement de cette branche (onglet Actions, « Appli iPhone ») :
- **Vérifier** : construit l'appli pour le simulateur, sans signature. Prouve que tout compile. Marche dès maintenant, sans compte Apple.
- **TestFlight** : signe l'appli et l'envoie à Apple. Sauté tant que les secrets du compte Apple n'existent pas.

## Ce qui est déjà prêt
- Identifiant de l'appli : `app.runelift` (le même que sur Android).
- Apple Santé (HealthKit) : même module que Health Connect pour le site (`RLHealth`) : séances, calories, pouls, repas enregistrés ; poids, pouls, pas, sommeil, pouls au repos, VFC et séances des autres applis lus.
- GPS du cardio qui continue écran éteint (`RLGps`).
- Partage de fichiers et de texte, impression, enregistrement d'images dans Photos (`RLLive`).
- Sports d'Apple Forme et des montres (basketball, soccer, hockey, tennis, ski…) : envoyés au site avec les mêmes numéros que Health Connect, il leur donne donc les mêmes noms que sur Android (27 déc. 2026).
- Pas du jour (`RLHealth.readSteps`, 27 déc. 2026) : sur Android la réponse donne aussi `src`, le total de chaque source prise seule, et le site garde la plus grande (Health Connect compte deux fois quand Samsung Health et le téléphone écrivent chacun leurs pas). Sur iPhone `src` reste une liste vide : Apple Santé retire déjà lui-même les doublons entre l'iPhone et l'Apple Watch, le site garde donc `steps`.
- Dictée du journal alimentaire (`RLVoice`, 27 déc. 2026) : sur Android ce module ouvre la fenêtre de dictée du téléphone ; l'iPhone n'en a pas, le module répond donc `{ok: false, ios: true}` et la page utilise la dictée du navigateur (textes d'autorisation du micro et de la reconnaissance vocale ajoutés), sinon le micro du clavier.
- Connexion Google native et connexion avec Apple (exigée par Apple dès qu'une appli offre la connexion Google).
- Textes d'autorisation (caméra, photos, position, Santé, mouvement), icône, numéro de version automatique, envoi sur TestFlight par clé d'API (aucun certificat à fabriquer à la main).

## Le jour du compte Apple (dans l'ordre)
1. **Créer le compte** : https://developer.apple.com/programs/enroll/ (99 $ US par année). Comme particulier (entreprise individuelle) : ton nom apparaîtra comme vendeur. Compter 1 à 2 jours de validation par Apple.
2. **Créer l'appli dans App Store Connect** (https://appstoreconnect.apple.com > Apps > +) : plateforme iOS, nom « Runelift », langue principale Français (Canada), identifiant de l'appli `app.runelift` (si la liste est vide : Certificates, Identifiers & Profiles > Identifiers > + > App ID > `app.runelift`, cocher HealthKit et Sign In with Apple), SKU `runelift`.
3. **Clé d'API pour GitHub** : App Store Connect > Utilisateurs et accès > Intégrations > Clés de l'API App Store Connect > + (accès « Gestionnaire d'applications »). Noter l'**ID de la clé** et l'**ID de l'émetteur**, télécharger le fichier `.p8` (une seule fois possible).
4. **Numéro d'équipe** : developer.apple.com > Membership > Team ID (10 caractères).
5. **Secrets GitHub** (dépôt > Settings > Secrets and variables > Actions) :
   - `ASC_KEY_ID` = ID de la clé
   - `ASC_ISSUER_ID` = ID de l'émetteur
   - `ASC_KEY_P8_B64` = le fichier `.p8` en base64 (sur un téléphone : demander à Claude ; sur un ordi : `base64 -i AuthKey_XXXX.p8`)
   - `APPLE_TEAM_ID` = numéro d'équipe
6. **Relancer** « Appli iPhone » (Actions > Run workflow, branche `ios`) : l'appli part sur TestFlight. L'installer avec l'appli TestFlight sur l'iPhone.

## Facultatif, mais à faire avant la sortie
- **Connexion Google sur iPhone** : Google Cloud > API et services > Identifiants > Créer un ID client OAuth > type iOS, identifiant `app.runelift`. Mettre l'ID (…`.apps.googleusercontent.com`) dans le secret `IOS_GOOGLE_CLIENT` et le donner à Claude (il va aussi dans le site, `FB_IOS_CLIENT`). Peut se faire **avant** le compte Apple.
- **Connexion avec Apple dans Firebase** : console Firebase > Authentication > Sign-in method > Apple > activer (pour une appli iOS, rien d'autre à remplir).
- **Notifications push** : developer.apple.com > Keys > + > Apple Push Notifications service (APNs), télécharger la clé `.p8` et la mettre dans Firebase > Paramètres du projet > Cloud Messaging > Appli Apple. Ajouter une appli iOS `app.runelift` dans Firebase, télécharger `GoogleService-Info.plist` et le mettre en base64 dans le secret `GOOGLE_SERVICE_INFO_B64`.
- **Fiche App Store** : captures d'écran 6,9 po (1320 × 2868) et 13 po iPad si l'iPad reste coché, description, mots-clés, URL de confidentialité (`privacy.html`), « Étiquettes de confidentialité » (mêmes réponses que la Sécurité des données de Google Play), classement d'âge (17+ à cause du coach IA et des échanges entre joueurs, ou 16+ selon le questionnaire), compte de démonstration pour l'examinateur.
- **Examen d'Apple** : souvent refusé la première fois (règle 4.2 « simple site emballé » : insister dans les notes à l'examinateur sur Apple Santé, le GPS, le hors-ligne et le jeu ; règle 5.1.1 : suppression du compte déjà présente). Si l'appli vend un jour un abonnement, Apple exige l'achat intégré d'Apple sur iPhone.

## Pas encore fait (après le compte, quand on pourra essayer sur un vrai iPhone)
- Appli Apple Watch (remplace Wear OS) et widget / minuteur sur l'écran verrouillé (Live Activities).
- Rappels appli fermée (sur iPhone, le site garde ses notifications web).
- Dictée : jamais essayée sur un vrai iPhone. Si la reconnaissance vocale du navigateur ne répond pas dans l'appli, écrire une vraie dictée dans `RLVoicePlugin.swift` (SFSpeechRecognizer) avec les mêmes réponses qu'Android (`{ok, text}`).
