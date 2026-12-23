# Évaluation des facteurs relatifs à la vie privée (EFVP) : envoi de demandes à Google Gemini

Loi 25, art. 17 (communication hors Québec). Version du 2026-12-23. Base de travail rédigée avec l'IA : à faire relire avant la sortie Play Store.
Document public (le dépôt l'est) : rien de secret ici.

## 1. Ce qui part, pourquoi, et qui le reçoit
- **Fonctions** : Coach, repas en photo, étiquettes, import de vidéo ou de programme, étirements, analyse de technique.
- **Données** : le texte de la demande, les photos jointes, des images tirées d'une vidéo, et les données d'entraînement utiles à la réponse (séances récentes, routines, poids et mesures si le joueur les a, douleurs notées, « Ce que le coach sait de toi »).
- **Destinataire** : Google (Gemini Developer API, par Firebase AI Logic ou par la clé personnelle du joueur). Traitement sur les serveurs de Google, possiblement hors du Québec et du Canada (États-Unis).
- **Ce qui reste au Québec** : la base Firestore et la sauvegarde en ligne (région Montréal).

## 2. Sensibilité
- Poids, mesures, douleurs et photos de repas sont des renseignements de santé : **sensibles**.
- Palier sans frais de Google : Google peut utiliser les demandes pour améliorer ses produits, et des humains peuvent les lire (conditions de l'API Gemini, section « Unpaid Services »).

## 3. Régime juridique et protections chez Google
- Conditions de l'API Gemini et de Google Cloud, politique de confidentialité de Google ; pas de vente des données ; mesures de sécurité de Google (chiffrement en transit).
- Limite connue : sur le palier sans frais, pas d'engagement de non-réutilisation ; sur le palier payant (projet relié à la facturation), Google ne s'en sert pas pour entraîner ses modèles.

## 4. Mesures prises par Runelift
- Fenêtre avant la 1re demande : 18 ans et plus (exigé par Google), explication claire (hors Québec, réutilisation possible, lecture humaine possible, « n'y mets rien de privé ») : `src/js/coach/ia-age.js`.
- Moins de 18 ans : rien ne part ; Gemini en externe par copier-coller, choisi et fait par le joueur.
- Rien n'est envoyé sans geste du joueur (une demande à la fois) ; Runelift ne garde pas les vidéos ; seul un compteur de demandes est gardé.
- Politique de confidentialité, section Gemini (`privacy.html#ia`).
- Signalement d'une réponse de l'IA ; consigne de crise et ressources (`crise.js`).

## 5. Conclusion
Envoi acceptable **avec** les mesures ci-dessus, parce que c'est le joueur qui décide de chaque envoi et qu'il est informé avant le premier.
Risque restant : réutilisation par Google sur le palier sans frais. Pour le réduire : passer l'IA partagée au palier payant (plan Blaze), décision du propriétaire (coût).
À revoir si : nouvelle donnée envoyée, autre fournisseur d'IA, changement des conditions de Google.
