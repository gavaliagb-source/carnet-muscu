# Plan en cas d'incident de confidentialité (Loi 25, Québec)

À lire si des données de joueurs ont pu être vues, copiées, perdues ou modifiées par quelqu'un qui n'aurait pas dû
(clé ou jeton qui fuit, règle Firestore trop ouverte, compte admin piraté, bogue qui montre les données d'un autre joueur).
Ce document est public (le dépôt l'est) : **le registre lui-même se tient en privé** (Google Doc ou feuille du propriétaire), jamais ici.
Ceci n'est pas un avis juridique : en cas de doute, guide de la Commission d'accès à l'information (CAI) ou quelqu'un du métier.

Responsable de la protection des renseignements personnels : le propriétaire de Runelift (affiché dans `privacy.html`, section 8).

## 1. Arrêter la fuite (tout de suite)
- Clé ou jeton qui fuit : le supprimer dans la console (Google Cloud > Comptes de service > Clés, ou Firebase), en créer un autre, mettre à jour le secret GitHub.
- Règle Firestore trop ouverte : corriger `firestore.rules` et pousser sur `main` (publiée toute seule) ; au pire, mettre la collection en `allow read, write: if false`.
- Bogue dans l'appli : revenir à une version d'avant (`node scripts/retour.js`, ou GitHub > Actions > « Revenir à une version d'avant »).
- Compte admin touché : changer le mot de passe Google, activer la validation en deux étapes, retirer `adm` du document `mod/<uid>` si besoin.

## 2. Noter dans le registre (toujours, même pour un petit incident)
Pour chaque incident, garder au moins **5 ans** :
- date où c'est arrivé (ou estimée) et date où on l'a appris ;
- ce qui s'est passé, en quelques phrases ;
- quelles données (séances, poids, photos de progrès, pseudo, courriel…) et combien de joueurs ;
- risque de préjudice sérieux : oui ou non, et pourquoi (sensibilité des données, risque qu'elles servent à nuire, probabilité) ;
- ce qu'on a fait pour limiter et pour que ça ne revienne pas ;
- avis envoyés (CAI, joueurs) et leurs dates, ou pourquoi on n'en a pas envoyé.

## 3. Aviser si le risque est sérieux
- **CAI** : avis écrit avec diligence (formulaire « Avis d'incident de confidentialité » sur le site de la CAI).
- **Joueurs touchés** : avis rapide et simple (courriel, message dans l'appli) : ce qui s'est passé, quelles données, ce qu'on a fait, ce qu'ils peuvent faire, et le contact runelift.app@gmail.com.
- Données de santé (poids, mesures, photos de progrès) : les traiter comme sensibles, donc plus souvent « sérieux ».

## 3 bis. Joueurs hors du Québec
Voir `.claude/conformite-pays.md`. En résumé : États-Unis : avis aux joueurs et à la FTC (Health Breach Notification Rule), aux médias si plus de 500 personnes d'un même État, 60 jours au plus ; Inde : joueurs sans délai et Data Protection Board en 72 h ; Corée du Sud : 72 h si données sensibles ; Brésil : ANPD ; Australie : OAIC ; Europe et Royaume-Uni s'ils sont ouverts : 72 h à l'autorité.

## 4. Après
- Un test qui aurait vu le problème (règle : `tests/firestore-rules.test.js` / `tests/rules-emulator.mjs`).
- Ligne dans l'audit du domaine concerné.

## 5. Contenu sexuel impliquant une personne mineure (audit du 25 déc. 2026, à valider avec un juriste)
Runelift héberge du contenu de joueurs (photos partagées, chat de guilde, exercices publics) : la loi fédérale sur la déclaration obligatoire de la pornographie juvénile sur Internet (L.C. 2011, ch. 4) s'applique aux services qui hébergent du contenu.
1. Ne pas copier, transférer ni montrer le contenu à qui que ce soit. Le cacher tout de suite (écran Modération : cacher la fiche ou retirer le partage) et bannir le compte.
2. Ne rien effacer pour de bon : garder les données du compte et du contenu pendant 21 jours (la loi le demande), puis les détruire sauf ordre d'un tribunal.
3. Signaler à Cyberaide.ca (Centre canadien de protection de l'enfance) et aviser la police.
4. Ne pas prévenir la personne visée ni l'auteur du signalement de ces démarches.
5. Noter au registre (date, identifiant technique du compte, ce qui a été fait), sans décrire le contenu.
Dans l'appli : le motif « Mise en danger d'une personne mineure » existe dans les signalements, et les règles de la communauté l'interdisent en toutes lettres. Les signalements sont à regarder au moins tous les 2 jours (les conditions disent « en général dans les 48 heures »).
