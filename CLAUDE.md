# Runelift : index pour les agents IA

Appli de musculation + jeu de rôle (PWA statique sur GitHub Pages, coquille Android et montre sur la branche `android`). Plusieurs conversations travaillent en même temps sur ce dépôt : suis cette page, elle est faite pour ça.

## Où est le code
- **`index.html` est fabriqué : ne le modifie jamais**, il n'est même pas dans le dépôt. Son code est dans `src/` : `src/js/<domaine>/`, `src/css/<domaine>/`, `src/page/`, collés dans l'ordre de `src/ordre.txt`, sans aucune transformation.
- Les autres fichiers JS sont à la racine ; `src/domaines.json` dit à quel domaine chacun appartient.
- Trouver une fonction, un bouton ou la ligne d'un rapport de bug : `node scripts/build.js --ou nom` ou `--ou 12345`.
- Les vieilles notes disent « `index.html` : `maFonction` » : cherche-la avec `--ou`.

## Les domaines
Pour chacun : `.claude/domaines/<d>.md` (comment c'est fait, état) et `.claude/audits/<d>.md` (ce qui est fragile, quoi faire si ça casse, ce que les tests ne vérifient pas).

| Domaine | Contient |
|---|---|
| `commun` | état `S`, navigation, fenêtres, sons, icônes, vue Jour, boutons (`onClickAct`) |
| `musculation` | séance, séries, repos, routines, supersets |
| `exercices` | bibliothèque, sélecteur, fiches, exercices des joueurs (`exos*.js`) |
| `etirements` | étirements, intervalles, chronomètre, méditation |
| `cardio` | cardio en direct, tracé, plans, récupération du matin (`cardio-track.js`) |
| `nutrition` | journal alimentaire, restos, import, poids (`food.js`, `restos.js`) |
| `progres` | statistiques, records, calendrier, muscles (`stats.js`) |
| `coach` | Coach IA, programmes, import vidéo, technique (`coach.js`, `pose.js`) |
| `profil` | accueil, profil, réglages, thèmes, langue (`i18n-en.js`) |
| `synchro` | sauvegarde, Firebase, Drive, Gist, fusion entre appareils |
| `social` | amis, fil, défis, ligues, partage, récompenses, modération |
| `entraineur` | vrai entraîneur et ses clients (mode test) ; rien à voir avec `coach` |
| `android` | notifications, Health Connect, montre, push |
| `heros` | niveau, classes, talents, équipement, médailles (`gear.js`, `grimoire.js`) |
| `economie` | Or, coffres, marchand, potions |
| `compagnon` | familier et sa voix (`fam-voice.js`) |
| `guilde`, `raid` | `guild.js`, `raid-dice.js` |
| `donjon` | Puits des Runes (`rf-*.js`), sons du jeu (`rogue-*.js`) |
| `village` | carte, bâtiments, règles du jeu (`village.js`, `interiors.js`, `runelift-v2.js`) |
| `jeu-hebdo` | quêtes, boss du mois, bestiaire, histoire |
| `infra` | publication, tests, mises à jour, rapports de bugs |

## Travailler, dans l'ordre
1. `git pull --rebase`, puis `node scripts/build.js`.
2. Lis `STATUS.md` (En cours), la fiche et l'audit de TON domaine, pas les autres. Pour le jeu : aussi `.claude/plan-revue-2026-12-12.md` (décisions du propriétaire, elles passent avant les fiches).
3. Vois si quelqu'un y travaille : `git log origin/main --since=2.days --oneline -- src/js/<domaine>` et `git ls-remote --heads origin 'travail/*'`. Pour un chantier de plus d'une heure, pousse une branche `travail/<domaine>-<sujet>` : c'est elle qui réserve la place. Depuis une conversation, l'effacer est souvent refusé : une branche dont tout est déjà dans `main` (`git log origin/main..origin/travail/…` vide) est une place libre.
4. Cherche les liens avec les autres domaines : `grep -n -i "<sujet>" .claude/ponts.md`.
5. Change le minimum, dans le fichier de la chose concernée. Un nouveau sujet = un nouveau fichier + une ligne dans `src/ordre.txt`.
6. Vérifie : commandes plus bas, puis les tests cités dans l'audit du domaine. Un bug réparé = un test qui l'aurait vu.
7. Mets à jour la fiche du domaine (« État », remplace les vieilles infos), l'audit si tu as appris un piège, `.claude/ponts.md` si un lien change, `STATUS.md` seulement pour ce qui reste en cours (80 lignes au plus).
8. Écris une note dans `a-publier/` (modèle : `a-publier/LISEZ-MOI.txt`), committe, puis `node scripts/publier.js`. **Ne touche jamais toi-même au numéro de version, aux Nouveautés ni au journal** : ce script le fait et se débrouille si une autre conversation publie au même moment.
9. `node scripts/en-ligne.js` attend le résultat. Tant qu'il n'a pas dit « EN LIGNE », rien n'est publié : ne dis pas au propriétaire que c'est fait.

## Un joueur a un problème
1. **Grave** (l'appli ne s'ouvre pas, données perdues, beaucoup de joueurs) : d'abord revenir en arrière. `node scripts/retour.js` (liste), `node scripts/retour.js <numéro>`, `node scripts/publier.js`. Le propriétaire peut le faire seul : GitHub > Actions > « Revenir à une version d'avant ». Environ 10 minutes. Le travail retiré n'est pas perdu.
2. **Retrouver la cause** : rapport de bug (« Copier pour Claude ») → `node scripts/build.js --ou <ligne>` (même version : `git checkout v<numéro>` dans un autre dossier) → audit du domaine, tableau « Si ça casse ».
3. Écris le test qui reproduit, répare, publie en `type: correctif`.

## Règles du projet
- Réponds au propriétaire **en français**, simplement.
- Tout texte affiché passe par `T('français', 'anglais')` (`t()` dans `rogue-ui.js`). Anglais naturel. Mots à employer et à éviter : `.claude/textes.md` (« tu », pas de franglais) ; `node scripts/textes.js verifier` le contrôle, et les tests aussi.
- Commentaires `/* … */`, jamais `//` en milieu de ligne. Pas d'émoji ni d'icône dessinée à la main (icônes Lucide).
- Jamais de secret, jeton, clé ni courriel privé dans le dépôt (il est public). Contact public : runelift.app@gmail.com.
- Firebase reste sur le plan Spark : pas de lecture en boucle, penser à des milliers d'utilisateurs. `firestore.rules` est publié dès qu'il arrive sur `main`, après ses vérifications (`tests/rules-emulator.mjs`, jouées par GitHub) : une règle n'arrive sur `main` qu'avec ses vérifications, et après la version de l'appli qui en a besoin.
- Tout champ de `S` reste petit, survit à `migrate()` et à la fusion entre appareils (audit `synchro`).
- Nouveau fichier JS à la racine : `<script src>` (`src/page/corps.html`), `FILES` de `sw.js`, `scripts/check_syntax.py`, `src/domaines.json`. Il ne doit rien appeler de `src/js` au chargement.
- Dans l'interface : jamais « gratuit » comme promesse, jamais le nom d'un autre jeu vidéo ; personnages et créatures 100 % originaux.
- **Trois plateformes (règle du propriétaire, 25 déc. 2026)** : ce qui se fait pour Android se fait aussi pour l'iPhone (branche `ios`, `isIOSApp()`) et pour le web, partout où c'est faisable. Un module natif ajouté ou changé sur `android` (`native/*.kt`) a son pendant Swift sur `ios` (`ios-native/plugins/`), avec les mêmes noms et les mêmes réponses ; sinon il répond `{ok: false, ios: true}` et le site garde sa solution web. Un texte qui nomme Android, Health Connect ou l'APK a sa version iPhone (`HCN()`, `isIOSApp()`). Tests : `PLATEFORME=ios` et `PLATEFORME=android` pour `tests/tous-ecrans-browser.js` et `scripts/robot.js`, plus `tests/iphone-coquille-browser.js`. Ce qui ne se fait pas sur une plateforme est noté dans le `LISEZMOI.md` de sa branche.
- Branches `android` et `ios` : seulement si c'est demandé, ou pour garder les deux pareilles (règle ci-dessus).

## Commandes
```
node scripts/build.js --verifier                     # fabrique index.html et vérifie chaque fichier
npm i --no-save eslint@9 globals@15 && node scripts/analyse.js   # noms qui n'existent pas, dans toute l'appli
node --test tests/*.test.js                          # tests rapides
python3 -m http.server 8770                          # serveur local, depuis la racine (refaire build.js après chaque changement)
node tests/tous-ecrans-browser.js http://localhost:8770/   # tests d'écran (Playwright 1.48.2 + Chromium)
node scripts/build.js --reprendre                    # index.html modifié à la main par erreur : reporte dans src/
node scripts/robot.js 900 10                         # cherche des bogues au hasard ; aussi « robot.js abime 900 20 » et « robot.js textes 900 200 »
node scripts/publier.js --essai                      # montre la publication sans rien envoyer
```
GitHub joue tous les tests avec Chromium 130 : un test peut y échouer alors qu'il passe ici. Android : l'APK n'est à réinstaller que si la branche `android` a changé.
