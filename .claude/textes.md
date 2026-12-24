# Comment on écrit dans Runelift (demande du propriétaire, 24 déc. 2026)
Textes professionnels, en français du Québec et en anglais naturel. Modèles regardés : Hevy, JEFIT, RepCount, StrongLifts, fatsecret (tutoie aussi), MyFitnessPal, Vitrine linguistique de l'OQLF, règles d'écriture de Material, Apple et Microsoft.

## Français
- On dit « tu », partout. Phrases courtes, un fait par phrase, la chose utile en premier.
- Pas de franglais ni de langage familier. Pas d'émoji. Pas de « gratuit » comme promesse.
- Bouton = un verbe à l'infinitif (« Enregistrer », « Ajouter un ingrédient »). Titre et bouton : majuscule au premier mot seulement, pas de point final. Phrase complète : point final.
- Message d'erreur = ce qui se passe, puis quoi faire. Jamais « Oups ».
- Ponctuation du Québec : pas d'espace avant ? et ! ; une espace avant « : » et dans « guillemets ». Apostrophe ’ dans les nouveaux textes.

| On écrit | Pas |
|---|---|
| répétitions (« rép. » si la place manque) | reps |
| série, dernière série, meilleure série | set, top série |
| série dégressive | drop set |
| semaine de décharge | deload |
| séance, entraînement | workout, training |
| charge, poids | load |
| minuteur (repos, intervalles), chronomètre | timer |
| application, appli | app |
| recette, toute la recette, ce qu'il en reste | batch |
| courriel | mail, e-mail |
| pompes (exercice) | push up |
| lien, téléverser, réinitialiser, problème | link, uploader, reset, bug (sauf « Signaler un bug ») |

| une descente (Donjon) | run |
| insigne (Puits) ; équipement enregistré | tag ; build |
| automatiquement | tout seul |
| renseignements, statistiques, exercices | infos, stats, exos |

On garde : superset, cardio, coach, Push / Pull / Legs, RIR, RPE, 1RM, scanner.

## Anglais
- Anglais américain, « you », contractions normales (don't, you're). Sentence case partout.
- Pas de traduction mot à mot : « Log your plates in grams », pas « Note your plates ».
- workout (séance), set, rep, rest timer, deload week, drop set, diary (journal alimentaire), servings (portions).

## Outils
`node scripts/textes.js sortir <dossier>` pour tout relire, `corriger <fichier.tsv>` pour appliquer, `verifier` pour les mots interdits (test `tests/textes.test.js`).

## Consignes des exercices (`exos-fr.json`, `exos-en.json`, `EXOS_PLUS`)
Tends les bras (pas « étends les bras droit » : on lit « le bras droit »), pousse sur les talons (pas « à travers »), monte la barre (pas « enroule » ni « fléchis »), serre les omoplates, sur le ventre (pas « face vers le bas »), machine à poulies, machine guidée, barre hexagonale, support, boîte, marche. Une kettlebell, une sangle (féminin). Même nombre d'étapes en fr et en en.

## Pièges
- Les émojis placés dans un texte (✅ ⚠️ 🗑…) sont remplacés à l'écran par des icônes (`iconizeAll`) : ce sont des repères, pas des émojis à enlever. Ils se voient vraiment dans une notification ou un texte partagé.
- `src/js/social/notifications-liens.js` choisit l'écran à ouvrir d'après les MOTS du message : si un message change, garder l'ancien mot et ajouter le nouveau (test `notifications-liens-browser`).
- Un texte écrit sans `T()` passe par la table `i18n-en.js`, où le français est la clé : changer les deux.
- Les noms d'exercices sont des clés de données : ne jamais les reformuler.
- Vérifier la place à 320 px dans les deux langues (« Suggestion » et non « Séance suggérée » sur le bouton double).
