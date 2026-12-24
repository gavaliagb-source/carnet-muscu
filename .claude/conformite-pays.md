# Conformité par pays (revue du 2026-12-23)

Revue faite avec l'IA à partir de recherches (lois et guides de cabinets), **pas un avis juridique**. À faire relire avant la sortie mondiale.
Runelift : entreprise individuelle au Québec ; appli 16+ ; données de santé (poids, mesures, photos, FC, sommeil, alimentation, douleurs, tracé GPS) ;
sauvegarde Firebase (Montréal) avec consentement ; IA Gemini (palier sans frais, 18+, coupée en EEE/RU/CH).

## Déjà en place pour tous les pays
Politique de confidentialité (droits, bases légales, transferts), page `sante.html`, consentement explicite avant la sauvegarde en ligne des données de santé,
suppression du compte (appli + courriel), aucune vente ni publicité, réglages privés de base, IA 18+ avec avis, numéros d'aide par région, plan d'incident.

## Pays : ce qui bloque ou coûte
| Pays / région | Règle qui touche Runelift | Décision proposée |
|---|---|---|
| EEE (UE + Islande, Liechtenstein, Norvège) | RGPD art. 27 : représentant obligatoire (données de santé, pas d'exception) | Pas à la sortie ; ouvrir avec un représentant (~500 €/an) |
| Royaume-Uni | Même règle (UK GDPR) | Idem, représentant séparé |
| Suisse | nLPD : représentant si traitement régulier de données de personnes en Suisse | Idem |
| Turquie | KVKK : enregistrement VERBIS + représentant en Turquie pour tout responsable étranger, sans seuil ; amendes par année | Exclure à la sortie |
| Kenya | Enregistrement obligatoire auprès de l'ODPC pour le domaine santé, même petite entreprise | Exclure à la sortie |
| Inde | DPDP : consentement parental vérifiable pour les moins de 18 ans (en vigueur mai 2027) | Appli 18+ en Inde (ou partout) avant mai 2027 |
| Chine, Russie | Google Play absent ou paiements coupés ; localisation des données | Exclure |
| Pays sous sanctions (Iran, Corée du Nord, Cuba, Syrie…) | Play non offert | Rien à faire |
| Thaïlande, Nigeria, Afrique du Sud, Arabie saoudite | Possibles obligations de représentant ou d'enregistrement pour un responsable étranger : **non vérifié en détail** | Exclure à la sortie tant que pas vérifié |

## Pays où c'est correct avec ce qui est en place
| Pays | Points | Notes |
|---|---|---|
| Canada (Québec, autres provinces) | Loi 25, LPRPDE | Responsable, EFVP Gemini, incidents : fait |
| États-Unis | FTC Health Breach Notification Rule (les applis de forme sont visées depuis juillet 2024 : avis aux joueurs, à la FTC, aux médias si plus de 500 personnes d'un État) ; Washington My Health My Data, Nevada, Connecticut (consentement santé, page dédiée, pas de vente) ; COPPA sans objet (16+) | Plan d'incident complété |
| Brésil (LGPD) | Données de santé = sensibles → consentement ; petits agents dispensés de DPO ; droits ; incidents à l'ANPD | Couvert |
| Corée du Sud (PIPA) | Consentement séparé pour les données sensibles ; représentant seulement au-delà de gros seuils ; incident en 72 h si données sensibles | Couvert |
| Japon (APPI), Singapour, Nouvelle-Zélande, Mexique, Argentine, Colombie, Pérou, Chili | Consentement, droits, sécurité, incidents | Couvert par la politique et le consentement |
| Australie | Privacy Act : une appli qui suit et garde des données de santé est un « health service », donc visée même sous 3 M$ de chiffre d'affaires ; régime des incidents à déclarer (OAIC) | Couvert ; incident → OAIC |
| Vietnam (loi 91/2025, en vigueur 1er janv. 2026) | Consentement explicite pour la santé ; dossiers d'évaluation : délai de 5 ans pour les petites entreprises | Couvert pour l'instant |

## Délais d'avis en cas de fuite (voir `.claude/plan-incident.md`)
Québec : CAI « avec diligence » ; États-Unis : FTC + joueurs sans délai déraisonnable, 60 jours au plus ; Inde : joueurs sans délai et autorité en 72 h ;
Corée du Sud : 72 h ; Brésil : ANPD (quelques jours ouvrables) ; Australie : OAIC dès qu'un risque sérieux est établi ; Europe/RU (si ouverts) : 72 h.

## Mise à jour du 2026-12-23 (soir) : vérification élargie, décision « toutes les précautions »
Le propriétaire veut ne prendre aucun risque. Méthode retenue : **sortir seulement dans les pays vérifiés** ; tout le reste est décoché jusqu'à vérification.

**Pays vérifiés, à cocher** : Canada, États-Unis, Mexique, Brésil, Chili, Japon, Corée du Sud, Taïwan, Hong Kong, Singapour, Australie, Nouvelle-Zélande, Inde (règle parentale de mai 2027 à revoir), Vietnam (délai de 5 ans pour les dossiers des petites entreprises).

**À décocher, avec la raison trouvée** :
- Représentant obligatoire sur place : EEE, Royaume-Uni, Suisse, Turquie (aussi VERBIS), Thaïlande (art. 37(5) PDPA), Serbie, Macédoine du Nord, Monténégro (copies de l'art. 27 du RGPD), Arabie saoudite (inscription par un représentant ; stockage local proposé en 2026).
- Inscription ou permis auprès de l'autorité : Kenya (santé), Argentine (toute base de données), Uruguay, Pérou (bases et transferts), Indonésie (opérateur de système électronique, local ou étranger), Malaisie (secteurs listés, dont la santé), Philippines (certaines entités), Ghana, Ouganda (appliqué même à Google sans présence locale), Rwanda, Égypte, Maroc, Tunisie, Sénégal, Bénin, Togo, Congo, Guinée, Qatar ; et par prudence le reste de l'Afrique (la plupart des lois africaines demandent une inscription avant de traiter des données).
- Données à stocker dans le pays : Kazakhstan, Russie, Chine ; Ouzbékistan assoupli en 2026 (biométrie, génétique, télécoms seulement) mais laissé de côté par prudence.
- Inscription seulement au-delà de seuils, ou règles floues : Nigeria (grande importance), Afrique du Sud (responsable de l'information, autorisation pour envoyer des données de santé à l'étranger), Colombie (registre selon la taille), Émirats, Bahreïn, Oman, Israël, Pakistan, Bangladesh, Sri Lanka, autres pays non vérifiés : décochés jusqu'à vérification.
