# Instructions pour les agents IA (Codex, ChatGPT, Claude…)

1. Lis **REPRISE.md** au complet avant de toucher au code. Ses règles (section 2) sont obligatoires.
   Lis ensuite **STATUS.md** (état du projet) et **CLAUDE.md** (index des domaines, ponts transversaux, commandes exactes).
   Règles automatiques, sans que le propriétaire le demande :
   - Avant de coder : lis `STATUS.md`, puis seulement la fiche du domaine touché dans `.claude/modules/`.
   - À la fin de chaque tâche terminée : mets à jour `STATUS.md` en remplaçant les vieilles infos (le fichier reste sous 80 lignes).
   - Si tu ajoutes, changes ou retires un lien entre deux domaines, ou les fichiers clés d'un module : mets à jour « Ponts transversaux » de `CLAUDE.md` et les fiches concernées avant de clore ta réponse.
2. Réponds au propriétaire **en français**.
3. L'appli entière est dans `index.html`. Fais des changements ciblés et ne réécris jamais tout le fichier. N'ajoute jamais de commentaire `//` au milieu d'une ligne : utilise `/* */`.
4. Tout texte affiché passe par `T('français', 'anglais')`.
5. Avant de proposer ton travail, lance `python3 scripts/check_syntax.py` : il doit afficher « Syntaxe OK ».
6. Pour une version publiable : change `APP_VERSION`, ajoute l'entrée `CHANGELOG` (fr et en) et mets à jour `version.json` (voir REPRISE.md, section 4).
7. Ajoute une ligne au **Journal** en bas de REPRISE.md : date, version, qui, ce qui a changé.
8. Ne mets jamais de secret, de jeton, de clé ni de courriel privé dans le dépôt.
9. Le code Android (branche `android`) ne se change que si c'est demandé.
