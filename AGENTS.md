# Instructions pour les agents IA (Codex, ChatGPT, Claude…)

1. Lis **REPRISE.md** au complet avant de toucher au code. Ses règles (section 2) sont obligatoires.
2. Réponds au propriétaire **en français**.
3. L'appli entière est dans `index.html`. Fais des changements ciblés et ne réécris jamais tout le fichier. N'ajoute jamais de commentaire `//` au milieu d'une ligne : utilise `/* */`.
4. Tout texte affiché passe par `T('français', 'anglais')`.
5. Avant de proposer ton travail, lance `python3 scripts/check_syntax.py` : il doit afficher « Syntaxe OK ».
6. Pour une version publiable : change `APP_VERSION`, ajoute l'entrée `CHANGELOG` (fr et en) et mets à jour `version.json` (voir REPRISE.md, section 4).
7. Ajoute une ligne au **Journal** en bas de REPRISE.md : date, version, qui, ce qui a changé.
8. Ne mets jamais de secret, de jeton, de clé ni de courriel privé dans le dépôt.
9. Le code Android (branche `android`) ne se change que si c'est demandé.
