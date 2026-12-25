type: correctif
fr: Rapports d’erreur et statistiques d’usage : ils partent maintenant seulement si tu dis oui. La question t’est posée une fois, et tu peux changer d’avis dans Réglages, section Confidentialité.
en: Error reports and usage statistics are now sent only if you say yes. You are asked once, and you can change your mind in Settings, under Privacy.
fr: Guildes : une nouvelle guilde accepte ses membres sur demande, et les amis invités par le Chef ou un Officier entrent directement.
en: Guilds: a new guild takes members by request, and friends invited by the Leader or an Officer join right away.
fr: Ligues : ton groupe de la semaine est le même sur tous tes appareils.
en: Leagues: your weekly group is the same on all your devices.
fr: Codes d’ami : un code peut maintenant avoir 5 chiffres.
en: Friend codes: a code can now have 5 digits.
fr: Conditions et confidentialité mises à jour : un compte resté 24 mois sans connexion est effacé après un courriel envoyé un mois avant, et les classements sont là pour le plaisir.
en: Terms and privacy updated: an account with no sign-in for 24 months is erased after an email sent one month before, and rankings are for fun.
journal: Décisions du propriétaire sur l'audit du 25 déc. 2026. `src/js/infra/accord-diagnostic.js` (`diagSet`, `bugAuto`, `useAgreed`, `diagAnswer`, `diagAsk`), case `ob_diag` à l'accueil, `bugSend` et `useOn` derrière l'accord. Guildes : `op: false` à la création, `gldPreAccept`, `gldOpAsk`. Codes d'ami : `fbEnsureCode` en une transaction, 4 ou 5 chiffres (`FBCODE`, `frCodeOf`, code de l'entraîneur). Ligues : fiche témoin `lg/{id}/j/{uid}` dans `lgJoin`, `S.lg.j`. Règles : fiche témoin permise (étape 1, 320 contrôles). Outil du propriétaire `scripts/effacer-compte.js` et flux `effacer-compte.yml` (secret `FIREBASE_ADMIN_SA`). Textes légaux : accord, comptes inactifs (24 mois), classements pour le plaisir, marque d'arrivée en ligue. Tests : `tests/audit-browser.js` étapes 10 à 13, `tests/effacer-compte-emulator.mjs`.
