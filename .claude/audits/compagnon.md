# Audit : Familier

Le familier : œuf, éveil, affection, voix, animation.
Comment c'est fait : `.claude/domaines/compagnon.md`.

## Fragile (à lire avant de toucher)
- Le décor de l'Expédition (`encVillage`) redessine la carte du Village en petit : il dépend de ce que `village.js` expose (`theme`, `THEMES`, `ORDER`, `BOX`, `MAN`, `lv`). Si la carte change de forme (calques, cadres), ce décor change avec elle : `tests/batiments-browser.js` vérifie la saison, un calque par bâtiment et que la carte couvre toute la scène.
- `S.familiars` garde l'XP et l'éveil (les mêmes pour tous, `famSync`), `S.comp` garde l'espèce, le nom, l'amitié et la forme choisie : ne pas mélanger.
- La force au combat se lit avec `famForce`, jamais avec `compOf().st` (c'est l'apparence, que le joueur peut choisir).
- Zones `[data-pet]` : `touch-action: none`, sinon le doigt fait défiler la page au lieu de caresser.
- Phrases écrites dans `scripts/voix/*.txt`, jamais dans les JSON (refaits par `scripts/build_voix.js`).
- Aucune voix pendant une méditation ni un étirement tenu.

## Si ça casse
| Signe | Où regarder | Quoi faire |
|---|---|---|
| Familier disparu | `compOf`, `compSt`, `S.familiars` | `tests/familiers-browser.js` |
| Il ne parle plus | `FamVoice`, réglage des sons | `tests/fam-voice-browser.js` |

## Trouvé par les audits
- 22 déc. 2026 (12.289.0) : Cœurs, cadeaux et œufs relus : rien à corriger. Voix : tests seulement.
- 22 déc. 2026 : analyse automatique du code et ouverture de tous les écrans : rien de cassé.

<!-- mesure -->
## Ce que les tests vérifient (mesuré le 2026-12-22, refaire avec `node scripts/couverture.js`)
65 fonctions sur 75 tournent dans au moins un test d'écran (87 %). Tests à lancer d'abord : `tests/fam-voice-browser.js`, `tests/workout-polish-browser.js`, `tests/maison-browser.js`, `tests/village-browser.js`, `tests/data-integrity.js`.

Jamais lancées par un test d'écran (à vérifier à la main si on y touche, ou écrire le test) :
- `src/js/compagnon/marionnette.js` : labSecretCompanions, compPreviewReady, compFake, labOpen, speciesChip, labGhost, labCls, labFrames, labChests
- `fam-voice.js` : FamVoice
<!-- /mesure -->

## La Garde du Refuge (mode test)
- Tests : `tests/garde.test.js` (règles), `tests/garde-browser.js` (écran, doigt, anglais, écran large). Pas vérifié par les tests : le plaisir du jeu, les sons, un vrai téléphone.
- Réglage du jeu seul : `Garde.botRun` (joueur simulé). Depuis le 28 déc. il joue bien mieux (il remplit son plateau avant de fusionner) : sans Rune il tombe vers la vague 17, avec 5 Runes vers la 21 (20 graines) ; avant, c'était 10 et 16 avec les MÊMES règles : ne pas comparer d'anciens chiffres aux nouveaux. Un changement de chiffres se juge sur 30 graines, pas sur une partie.
- **Retour en arrière après l'ajout d'un familier** (corrigé le 28 déc. 2026) : `compSt()` ne détruit plus une espèce inconnue éclose depuis le 28 déc. 2026 (`o.at`) : elle attend dans `S.comp.later` (cœurs, nom, date), `S.comp.back` note qu'elle était le familier actif, et elle revient dès que la version la connaît. Une espèce inconnue plus vieille reste « une créature retirée » (œuf rendu, `c.keep`). Reste vrai : un appareil resté sur une version d'AVANT cette correction détruit encore un familier qu'il ne connaît pas ; l'expérience (`S.familiars.list`) n'est jamais effacée. Test : `tests/familiers-browser.js`. Tout nouveau familier doit donc sortir APRÈS que cette version a eu le temps d'arriver partout.
- Premiers pas (`tut`) : un conseil ne s'efface que par le geste fait à l'écran (`tutDone`), pas par les règles : un test qui appelle `Garde.spawn` ou `Garde.merge` sans passer par l'écran ne le valide pas. Le conseil se dessine sur le canevas : dans le ciel au-dessus du chemin quand on joue seul, juste au-dessus de la barre du milieu en duel ; il se tait pendant les boss.
- Ajouter un familier : `COMP` (avec `pup` : sans lui, pas de clignement), `COMP_SL`, `FAM_SKILL`, `VO`, `scripts/voix/<p>.txt` + `node scripts/build_voix.js`, 10 images `fam/<p>-*`, `Garde.FAM`/`RAR`/`RUNES` et les tables de `garde-ui.js`, puis les nombres des tests (`fam-voice.test.js` : 40 familiers ; `refuge-browser.js` : 35 œufs au Couvoir, 36 dans `compList()`, et la liste des familiers vérifiés). Pièges : le nom d'adulte ne doit pas contenir « doré » (la forme dorée l'ajoute) ; un familier sans classe a `k: ''` et `compSugg()` doit rester vide pour un joueur sans classe ; dans une voix, une phrase ne peut pas se répéter dans le même moment, même entre deux stades (`[set 1]` et `[set]`).
- Duel (boucle du 28 déc. après-midi : minuterie → Reflet → boss) : `Garde.duelRun({level, seed, meEvery})` simule un duel entier ; pour un joueur débutant, bâtir le duel à la main et mettre `d.a.iq = 0`. Tout chiffre de `DU` se juge sur 40 duels par rival, pour les DEUX profils (habitué `iq` 1, débutant `iq` 0) : sur 12 ou 16, le hasard déplace le résultat de 15 points. Ce qu'il faut savoir avant d'y toucher : (1) le Reflet grossit le moindre écart (les dégâts du plus fort deviennent la vie des boss de l'autre) : 0,04 de butin (`DU.lv`) déplace le taux de victoire d'environ 15 points, d'où l'échelle serrée ; tout gain d'Éclats du rival passe par `st.eco`. (2) Chemin vivant ou chemin sûr, il faut choisir : tant que les familiers abattent plus vite que les monstres n'arrivent, tout meurt au portail et le chemin reste vide ; dès que ce n'est plus vrai, la file grossit et des vies tombent. `hpFlow` est donc doux pendant les deux premières vagues (personne ne doit tomber pendant qu'on remplit son plateau : le test « personne ne tombe avant la vague 3 » le garde) puis raide ; mesuré : habitué 220, 370, 700, 1 000, 1 170, 1 500 dégâts par seconde aux vagues 1 à 6, débutant 215, 295, 425, 575, 800, 800. Avec une vie par vague (essai du matin) on voyait en moyenne 0,1 monstre sur le chemin. (3) Les rivaux 0 à 4 jouent en débutants, les 5 à 10 en habitués : c'est pourquoi le butin du rival 5 repart plus bas que celui du 4. (4) `duelStep` ne fait plus rien une fois le duel fini : une boucle de test « tant que `d.ph === 'boss'` » sans limite tourne sans fin si un camp tombe (arrivé : utiliser `past(d, ph)` de `tests/garde.test.js`). (5) La cadence est exacte (`u.cd = Math.max(u.cd, -dt) + intervalle`) : avec l'ancienne remise à zéro, un Renuit de rang 7 frappait 30 % moins vite à 30 calculs par seconde qu'à 60, donc les simulations mentaient sur les familiers rapides. (6) Des boss qu'on retient sans les battre bloqueraient le duel (les deux camps doivent en finir) : `DU.rage`. (7) Captures et essais : avancer la partie par `Garde.duelStep` depuis la page en vidant `st.ev` saute les bandeaux (ils naissent des événements) ; s'arrêter 0,1 s avant la phase voulue et laisser l'écran faire le reste. (8) Le bandeau d'arrivée des boss passe sur la barre du milieu : `drawBar` ne se dessine pas dessous. À 320 px en anglais, les textes de la barre sont au plus juste (« Escaped », pas « Got through »). (9) Les huit boss et le Reflet prennent leurs images dans `assets/dungeon/` (domaine `donjon`) : `tests/garde-browser.js` vérifie qu'elles existent. Pièges : `drawRival` échange `st` et `geo` (toute fonction de dessin qui garde `geo` dans une variable avant l'échange dessine au mauvais endroit) ; `.gd button { font: inherit }` pèse plus qu'une classe seule (un nouveau bouton qui règle sa police s'écrit `.gd .gd-x`) ; pas de `ctx.filter` (absent sur de vieux iPhone) : une teinte se peint une fois dans un canevas à part ; un texte dessiné sur le canevas se coupe avec `wrapTx`, sinon il sort à 360 px.
- Le canevas suit sa taille par `ResizeObserver` : la barre du bas grandit quand ses images arrivent, et un plateau calculé trop tôt dépassait en bas.
- Jamais le nom d'un autre jeu dans les textes ; les images viennent toutes du dépôt.
- Pouvoirs qui se croisent (Rouillard, Lutin, Mousselin, Mange-Rouille) : au lâcher, c'est `Garde.drop` qui choisit, selon le familier TENU. Tout nouveau pouvoir « au lâcher » doit y entrer, avec ses croisements dans le test « pouvoirs qui se croisent ».
- **Réglage du duel après les relevés vidéo (28 déc. 2026, soir)** : la part du Reflet est fixe (100 %), ce n'est donc plus elle qui finit les duels : c'est la pente `DU.h3` (20 par seconde après 250 s de flot) et `DU.hx` (vie × 1,25 par vague passé la 8). Baisser l'une ou l'autre rallonge les duels entre forts (16 min mesurées avec h3 = 1). Élites et boss paient × la vague (`DU.rgb`) : toucher `DU.rew.e` ou `.b` déplace tout l'équilibre de fin de duel. Mesures de référence (40 duels) : habitué 100 % contre les rivaux 0 à 5, 98, 78, 53, 38, 20 % contre 6 à 10 ; débutant 90, 87, 87, 87, 70, 53, 30, 13, 0, 0, 0 % ; durée médiane 5,7 à 9,5 min, 11,1 au plus. Outils : `/tmp` ne survit pas, refaire `sim3` (deux profils × 11 rivaux) à partir de `G.duel`, `G.duelStep`, `G.botAct`.
- **Runes (30 déc. 2026)** : force mesurée, une Rune contre aucune, même groupe, 60 duels : de 50 à 72 % de victoires pour les huit familiers refaits (12 points d'incertitude). Premiers essais trop forts : Ressac sur deux monstres à pleins dégâts 97 %, Ailes de cendre à +12 % de vitesse 90 %. Toute nouvelle Rune se mesure ainsi avant d'être publiée et ne dépasse pas 70 % environ. Les douze autres familiers n'ont pas été mesurés ainsi.
- **Nourriture (30 déc. 2026)** : `S.gfam` ne garde que des nombres, le niveau se calcule (`gfInfo`) ; `CB_BALANCES` les additionne entre appareils, donc toute nouvelle espèce doit être dans `GF_OF` (sa clé existe dès le départ à 0, sinon un appareil perd ce que l'autre a donné). Le gain est donné une fois, à la feuille de fin (`end` de `garde-ui.js`) ; un duel quitté ne donne rien. L'Or passe par `S.gold` sans registre `S.gk` (une clé par partie grossirait sans fin). Rythme calculé : 10 victoires par semaine = environ 130 portions, cinq familiers au niveau 8 en 6 mois ; 170 victoires par semaine (40 h de jeu) = environ 2 200, les cinq au maximum en 6 semaines, les 40 en un an. Groupe de départ mesuré contre les rivaux (30 duels) : débutant 83 à 97 % au niveau 2 à l'écran, 50 à 70 % au niveau 5 ; habitué 27 à 57 % au niveau 9. Tests : `tests/nourriture.test.js`, `tests/garde-browser.js`, `tests/sync-conflict.test.js`.
- **Les cinq rivaux (30 déc. 2026)** : `Garde.STYLES` (groupe, classe, vedette, Runes, `eco`), `rivalOf`, `styleAct` (placement, choix de fusion, repas de l'Ogre, erreurs humaines), `boardVal` (ce que vaut un plateau). Remplacent les groupes au hasard ; `DU.lv` ne change pas, chaque style le corrige par `eco` [niveaux 0 à 4, 5 à 8, 10]. Mesuré, 40 duels chacun, victoires du joueur simulé : débutant contre le niveau 5 à l'écran (`level` 4) 45 à 78 %, habitué contre le niveau 9 (`level` 8) 40 à 58 %, contre le niveau 11 (`level` 10) 18 à 33 %. Avec 40 duels l'incertitude est d'environ 15 points. Ajouter un familier à un style, ou changer un chiffre de `FAM`, demande de refaire `eco`. Le jeu suit la force du joueur par l'escalier (un niveau de plus par victoire, un de moins par défaite). Sans `st.sty`, `botAct` joue comme avant (tests et mesures d'avant toujours valables). Remboursement du Reliquaire et Savoir ancien passent maintenant aussi par `st.eco` (oubli : un rival gardait ce gain en entier).
- **Force venue de Runelift dans la Garde (28 déc. 2026)** : mesuré à force × 1, 1,5, 2,2 et 3,2 (20 duels contre les rivaux 0, 5, 8, 10) : mêmes taux de victoire à peu près, duels 1 à 2 min plus longs chez les forts, 11,5 min au plus, personne ne tombe avant la vague 3. Si on change `famMul`, `PW_MAX` ou `DU.pk0/pk1`, refaire cette mesure. En jeu seul la vie des monstres ne suit PAS la force : un joueur fort va plus loin, son record aussi (voulu). Le jour des vrais duels : la force vient de `S`, donc du téléphone du joueur ; le serveur doit la recalculer ou la borner, sinon c'est la première triche.
- **Familiers en mouvement (`FamMove`)** : une nouvelle image de familier ou une image redessinée demande son réglage dans `RIG` (sinon image fixe, sans erreur) : voir « Animer un familier » en bas de cette page ; `tests/mouvement-browser.js` refuse une pose coupée au bord ou qui perd de la surface. Mémoire : environ 2 Mo par film, 32 films au plus, rendus par `clear()` à la fermeture ; un film encore à l'écran n'est jamais jeté (sinon, avec 30 familiers différents, aucun ne finissait). Mesuré à processeur ralenti 4 fois, 30 familiers : 21 images par seconde avec ou sans mouvement. Pas essayé sur un vrai téléphone.

## Animer un familier (méthode approuvée par le propriétaire le 29 déc. 2026)

Le principe : une seule image fixe par âge (`fam/<nom>-<âge>.webp`), pliée par le code (`src/js/compagnon/mouvement.js`). Aucune image de plus à dessiner. Le format des réglages est expliqué en haut de ce fichier.

**Dans l'ordre, pour une nouvelle image ou une image redessinée**
1. Regarder l'image en grand et noter, en fraction de l'image (0 à 1) : les deux yeux, le menton, le haut des pattes, et pour chaque queue, aile, antenne ou tentacule, son attache et son vrai bout.
2. `DIR` : de quel côté elle regarde (−1 gauche, 1 droite, 0 de face). Oublié = elle attaque comme une image de face.
3. `h`, la tête : le pivot va DERRIÈRE les deux yeux, à plus d'une longueur de transition, sinon la moitié du visage bouge et l'autre non. La transition finit sous le menton. La 8e valeur garde les pattes au sol. Un objet posé derrière (théière) se protège avec `c`.
4. `l`, les parties libres : c'est le bon choix pour tout ce qui dépasse du corps. Le code part du bout et remonte dans le dessin jusqu'à l'attache, donc une patte voisine ne suit pas. Le bout doit tomber sur la partie, pas sur une étincelle détachée. L'attache se met juste à la base : trop loin dans le corps, elle emporte un morceau de tête, de gorge ou de patte.
5. `a`, la zone souple (un rond qui emporte tout ce qu'il touche) : seulement pour ce qui est posé SUR le corps (écharpe, lanterne) ou des tentacules en bouquet, loin de tout objet rigide.
6. Verre, métal, bois, coquille : ne se plient jamais (`m: 0`, ou `m` petit). Seules leurs parties souples bougent.
7. `node scripts/mouvement-voir.js /tmp/voir nom-1 nom-2 nom-3` (serveur local ouvert), puis REGARDER les images : ce qui est en couleur bouge, ce qui est gris reste en place. Vérifier à la petite taille (celle du jeu) autant qu'en grand.
8. `node tests/mouvement-browser.js http://localhost:8770/`, puis `tests/garde-browser.js`. Le test voit une pose coupée ou une partie introuvable ; il ne voit PAS une patte qui suit la queue (sauf Cirelle) ni un objet tordu : l'étape 7 est obligatoire.

**Si ça cloche**

| Ce qu'on voit | Cause | Quoi faire |
|---|---|---|
| Une patte bouge avec la queue | zone `a`, ou attache trop loin dans le corps | passer en `l`, rapprocher l'attache du bout |
| La moitié du visage bouge | pivot de `h` entre les yeux | reculer le pivot derrière le deuxième œil |
| Yeux ou menton écrasés | transition qui finit dans le visage | la finir sous le menton, baisser `m` |
| Contour coupé pendant le coup | transition plus courte que le déplacement | allonger la transition ; ne pas enlever les quatre approches de `layer` |
| Pattes écrasées | 8e valeur de `h` absente ou trop basse | la mettre au haut des pattes, baisser `m` |
| Verre ou métal tordu | la tête ou une zone `a` le touche | `m: 0`, ligne `c`, ou passer en `l` |
| Attaque à l'envers | `DIR` | corriger le côté |
| Correct en grand, faux dans le jeu | découpage fait en petit : les espaces minces disparaissent | garder le découpage sur 256 × 256 (`G`) |
| Partie introuvable | bout posé sur une étincelle | déplacer le bout |

**Ce qui a été essayé et n'a pas marché** : découper l'image en morceaux superposés (on voyait un double cou) ; des zones rondes autour des queues (les pattes suivaient) ; laisser partir les films les moins récents (avec 30 familiers différents, aucun ne finissait).

**Avec le propriétaire** : il juge sur la page « Essai : les 20 familiers en mouvement » (un drapeau et une case par familier, une liste à coller), qui contient une copie de `mouvement.js` à remplacer à chaque changement. Quand il signale un familier sans dire pourquoi, lui demander ce qu'il voit avant de corriger : la première fois, treize ont été « réparés » pour la mauvaise raison.

**Pas vérifié** : la fluidité sur un vrai téléphone (l'image peut figer un peu au début d'une partie, pendant la préparation). **Restes connus** : un petit pli dans l'anse de l'Infusette adulte pendant le coup. L'enclos n'a pas le mouvement.

## Dessiner de nouveaux familiers avec Gemini (les 20 dessinés au complet, 29 déc. 2026)

- **Règle du propriétaire** : l'animal est un vrai animal entier qui HABITE son objet (carpe dans sa tasse, crabe dans son casque, coffre) ou qui le porte. Son corps n'est jamais l'objet (refusés : ourson au ventre en four, chèvre-accordéon, scarabée-coffret, abeille au ventre en pot).
- **Ne pas tout mettre dans des boîtes** (reproché le 29 déc.) : quatre contenants au plus sur vingt (tasse, tambour, pot de miel, four). Pour les autres, varier : porté sur la tête, au cou, sur le dos, tenu dans les pattes, enroulé autour, glissé dessus.
- L'animal doit rester la vedette à la taille du jeu : gros animal, petit objet (la grenouille au fond d'une lanterne et l'ourson au fond d'un four étaient perdus). Grosse tête, très grands yeux doux, joues roses, tourné vers la gauche.
- **L'ancien reste aussi rond et mignon que le bébé** (reproché le 29 déc. pour l'ours, la chèvre et le cygne : « pu bubbly ») : même grosse tête, mêmes très grands yeux, joues roses, corps potelé, pattes courtes. L'âge se voit à la taille, aux cornes, à la couronne, au costume, jamais à un corps mince et réaliste. L'ours n'est plus dans un four : c'est un boulanger (pain, panier, toque).
- Donner à Gemini quatre familiers actuels comme modèles de style ; fond transparent, carré, corps entier, membres et queue bien séparés du corps (le mouvement en a besoin).
- Gemini perd souvent la demande suivante dans la même page : recharger la page avant chaque demande, deux images à la fois. Regarder chaque image en grand et en petit avant de la montrer.
- Les 20 (dans l'appli depuis le 29 déc. 2026, pas encore dans la Garde) : Cardinelle (tortue, boussole), Lanterelle (grenouille, lanterne), Tambourin (lapin, tambour), Enclumot (blaireau, enclume), Sablette (loutre, sablier), Nacrelle (carpe, tasse), Arrosin (écureuil, arrosoir), Parchelin (serpent autour d'un parchemin), Taupelune (taupe, lampe), Pigmente (caméléon, palette), Harpelune (hippocampe, harpe), Crochelet (raton laveur, clés), Bourdelle (abeille, pot de miel), Miroitin (paon, miroirs), Fournelot (ourson, four à pain), Souffletine (chèvre, accordéon au cou), Pliselle (cygne, origami), Alambiquet (dragonnet, chaudron sur la tête), Givrelin (phoque, luge), Ventelin (panda roux, cerf-volant). Gemmard (scarabée) refusé. Reste : les mettre dans la Garde (un pouvoir chacun, à décider avec le propriétaire, puis `RIG` et `DIR` pour le mouvement).
- Un familier au complet = 10 images (`1`, `2`, `3`, `1c`…, `1s`…, `oeuf`). Demandes à Gemini, page rechargée entre chacune : (1) bébé et ancien à partir du jeune (même visage, mêmes couleurs, même accessoire ; pour l'ancien, exiger une AUTRE pose, corps plus long et tête plus petite, sinon c'est le jeune avec un plus bel objet) ; (2) les 3 yeux fermés, « seul changement : les paupières » ; (3) les 3 endormis, tête posée, objet à la même place ; (4) l'œuf, sans visage, avec la matière et l'accessoire du familier. Essayé avec Givrelin : tout bon sauf l'ancien, refait une fois. Images à prendre par le bouton Télécharger de Gemini (sa page bloque un téléchargement par script).
- En série (9 familiers faits ainsi le 29 déc.) : une discussion Gemini par familier, avec l'image de l'âge jeune collée dedans (bouton « Copier » de Gemini, puis Ctrl+V) ; dans une longue discussion, Gemini finit par redessiner de mémoire les vieilles images et les yeux fermés ne se superposent plus (arrivé avec Harpelune). Trois demandes par familier : 2 âges, 3 yeux fermés, 3 sommeils et l'œuf. Quatre discussions à la fois. Limite du forfait : environ 100 images, puis attendre l'heure affichée.
- **Sortir les images de Gemini** (idée du propriétaire) : demander à chaque discussion un zip de toutes ses images, en PNG, puis « joins le fichier ». Une discussion trop longue ne garde que ses 47 dernières images : les plus vieilles se prennent une par une. Chrome n'accepte qu'un téléchargement par page chargée, et seulement après une vraie touche : recharger la page, mettre le focus sur « Télécharger », appuyer sur Entrée, attendre 9 secondes. Gemini affiche « Image téléchargée » même quand Chrome a bloqué : toujours vérifier le dossier Téléchargements. Un bloqueur de publicité ou le réglage « Demander où enregistrer » arrête tout.
- **Préparer les images** : 768 × 768, webp qualité 86, effacer le voile presque transparent (alpha sous 14) et les poussières détachées. L'image « c » se fabrique avec l'image ouverte et seulement la zone des yeux de l'image fermée (sinon tout le corps tremble au clignement) ; ne pas copier une zone où l'image fermée est transparente (bouts de cornes noirs sur Alambiquet). Les yeux de `pup` se mesurent par la différence entre les deux images ; tête : rayon = 1,6 × l'écart des yeux, entre 0,16 et 0,3, pivot 0,9 rayon plus bas.

## Menu de la Garde (23e passe, 30 déc. 2026)
- **Un secret pas trouvé est une ombre noire** : `.gm .gd-fam.lock:not(.seen) img.sil` (`brightness(0)`). Un filtre général sur `.gd-fb img` l'avait remplacé et montrait les secrets en couleur pendant l'essai ; `tests/garde-browser.js` le vérifie maintenant.
- Les icônes de flèches s'appellent `chevl` et `chevr` : une majuscule et le bouton est vide, sans erreur.
- `fits` (débordements) ne compte pas une image dont le parent cache ce qui dépasse (portrait du rival, recadré exprès).
- Pas vérifié : la vitesse d'ouverture sur un vieux téléphone (les décors et le héros se chargent à l'ouverture, environ 150 Ko pour l'onglet Combat).

## Écran de combat de la Garde (24e passe, 30 déc. 2026)
- La boucle s'arrête si `pop` (fiche, pause) ou `vsT` (affiche du début) : une nouvelle fenêtre pendant la partie doit poser `pop` et se fermer par `popClose`, sinon la partie continue dessous.
- Un test qui lance un duel doit d'abord toucher `.gx-vs` (ou attendre 2,4 s), et quitter par `pause` puis `quit`.
- `heroPic('')` n'existe pas : passer par `face(k)`.
- Pas vérifié : la fluidité des rayons du coffre sur un vieux téléphone (`mask` et rotation).

## Maps et monstres dans le vrai jeu (25e passe, 30 déc. 2026)
- Toutes les maps partagent UNE mise en page (`TOP`, `BOT`, `MID` de `garde-map.js`). Une nouvelle map dont les cases ne tombent pas aux mêmes pixels aura ses familiers à côté des dalles.
- `fit()` mesure `.gw-top` et `.gw-bar` : si l'un change de hauteur après coup, seul un redimensionnement replace la map.
- Les marionnettes (`MB`) sont des morceaux mesurés à la main dans chaque image de `marche/` : ne pas recompresser ni redimensionner ces images. Le Léviathan n'a pas de marionnette, il rampe.
- Les chiffres montrés ne sont pas ceux du moteur : un test qui lit un nombre à l'écran doit passer par `pui`. L'équilibrage se fait toujours sur les nombres du moteur.
- Pas de `cx.filter` (iPhone) : le blanchiment d'un coup se fait en redessinant en `lighter`.
- Fluidité : voir la 26e passe.

## Secrets et équilibrage (30 déc. 2026)
- Avant de toucher aux forces de la Garde : regarder si le plus fort est un familier difficile à avoir (`COMP[k].egg`). Si oui, le corriger en premier (décision du propriétaire).
- Les secrets ne s'écrivent ni dans les Nouveautés, ni dans une note de publication, ni dans un indice de l'appli. Une chasse à la méduse déjà commencée (`S.ghost`) marche encore : ne pas retirer `ghostPaint` ni `ghostTap`.
- Sur le plateau de la Garde, la Rune n'est plus dessinée à côté du familier (demande du propriétaire) : elle se lit sur sa fiche.

## Fluidité, barre de l'heure, maps vivantes (26e passe, 30 déc. 2026)
- **Jamais de `shadowBlur` ni de `filter` dans la boucle de dessin** : à lui seul il prenait 65 % du temps. Halos = `GardeMap.glow` (image gardée), chiffres = `GardeMap.text` (image gardée par texte), monstres = `GardeMap.sheet` (réduits une fois à la taille de l'écran). Le décor est sur sa propre toile `.gw-back`, peinte une fois par `paintBack`. Mesure sans carte graphique : 40 ms par image avant, 18 ms après.
- `lagWatch` baisse la finesse (`QUAL` 2, 1.5, 1.15) si les images traînent ; à la plus basse, `.gw-vie.lent` retire les particules.
- **Barre de l'heure** : tout élément posé en absolu dans `.gd` ignore son `padding`, donc il lui faut `var(--sat)`. Jamais `env(safe-area-inset-top)` directement : `--sat` se simule dans les tests (40 px, fin de `garde-browser.js`).
- **Vie des maps** : `VIE` et `life(m)` dans `garde-map.js`, styles `.mv-*`. Seulement `transform` et `opacity`. Une nouvelle map a besoin de sa ligne dans `VIE`. Avec « moins d'animations », tout s'arrête et les ombres disparaissent.
- **Reflet** : `name(f)` rend `reflet` pour le type `p`, sans marionnette (il flotte) ; touché, il passe à `reflet-2`. Images de boss : `GardeMap.boss(k)`, plus rien ne vient de `assets/dungeon`.
- **Égide** : sauve une seule vie. Un boss en coûte deux, donc il en reste une à payer (test dans `garde.test.js`).
- **Onglets** : `tabGo(d)` copie l'ancien écran (`.gm-sort`) et l'enlève après 260 ms ; un test qui mesure doit attendre qu'il soit parti (`fits` le fait).
- **Pas vérifié** : la fluidité sur le téléphone du propriétaire.

## Les vingt autres familiers (27e passe, 30 déc. 2026)
- **Règles** dans `garde-engine.js` : un mot par pouvoir dans `FAM` (`early`, `drum`, `hour`, `puff`, `loot`, `water`, `bun`, `frost`, `ends`, `seal`, `honey`, `crush`, `harp`, `flock`, `trap`, `brew`, `tide`, `points`, `mirror`, `hue`). Au coup : `attack`. Toutes les x secondes : bloc `C.bun … C.hue` de `step` (compteur `u.bt`). Vitesse des voisins : `speedMul`. Butin : `lootMul`. Une règle par test dans `garde.test.js` (« vingt familiers de plus »).
- **Flaques** (`st.pools`) : `k` = espèce (absent = Infusette), `trap` = piège qui saute au premier passage, `slow`, `gel`.
- **`shove`** : chaque poussée d'un même monstre est plus faible que la précédente (`f.pu`), sinon trois Souffletine bloquent le chemin pour toujours.
- **Miroitin** copie `force` d'un voisin (sa règle comprise), jamais celle d'un autre Miroitin (boucle sans fin).
- **Force mesurée** (`force.js` : même groupe, une place change, contre Plumencre, 60 duels, victoires) : 8 à 38 %, comme les vingt premiers (0 à 43 %). Le Plumencre bat presque tout le monde ; les robots placent mal les familiers de voisinage (Cardinelle, Arrosin, Miroitin) : un humain en tire plus.
- **Rivaux** : neuf styles. `eco` des quatre nouveaux trouvé par `eco.js` (moitiés successives, 24 duels) : 57 à 70 % / 47 à 70 % / 23 à 33 % pour le joueur simulé aux niveaux 5, 9 et 11.
- Ajouter une espèce : `FAM`, `RAR`, `RUNES` ; `ROLE`, `KINDS`, `SHOT`, `RUNE`, `RUNE_ART` (et `UPG`, `ruleTx` au besoin) dans `garde-ui.js` ; `RIG` et `DIR` dans `mouvement.js` ; `GF_OF` ; `boardVal` ; comptes de `garde-browser.js`.

## Boutique du jour (28e passe, 30 déc. 2026)
- `bqSt()` refait l'offre si le jour a changé et ne l'enregistre pas : la même graine (le jour et le nombre de renouvellements) redonne la même offre tant qu'aucun familier n'éclot. Au premier achat, tout est gardé dans `S.fshop`.
- `S.fshop` est dans `CB_AUTO` (firebase.js) : deux appareils le même jour ne créent pas de conflit, le plus récent gagne. Au pire, le cadeau se prend deux fois (5 portions). L'Or et les familiers, eux, se réunissent comme avant.
- Deux chemins d'achat : `bqHatch` (Garde, sans changer le familier qui accompagne) et `bqEgg` puis `compPick` (Couvoir, qui en fait le familier du moment, comme avant). Sans premier familier (`compSt().act` vide), rien ne s'achète : le premier œuf se choisit au Refuge.
- Un doublon qui attend (`S.famDup`) bloque les achats, comme avant.
- Aucun bouton de pub tant que `window.RLPub` n'existe pas (test dans `refuge-browser.js`).
- **Pas vérifié** : l'effet du nouveau rythme sur l'Or des joueurs (un œuf commun = environ 20 séances ou 60 duels gagnés, sans compter coffres et quêtes).
- Fermer une fenêtre de la Garde : toujours `data-g="pop-x"`, sur le X et sur le fond. Un nom inconnu ne fait rien et ne donne aucune erreur (X de la fiche d'un œuf, 30 déc. 2026) ; `garde.test.js` vérifie que chaque bouton a son action.

## Nouvelle allure (29e passe, 30 déc. 2026)
- **Sur les cases** : `plSrc(k)` = `assets/garde/plateau/<image>.webp` (240 px, un seul dessin par espèce, le même à tous les rangs). Il manque l'image = un rond de couleur. **Nouvelle espèce : ajouter aussi ce dessin** (tous de trois quarts, grosse tête, contour épais). Plus de film ni de clin d'œil sur le plateau ; `FamMove` ne sert plus qu'à la fiche.
- **Socle** : `GardeMap.socle(rang, couleur, r, d)`, le blason du rang aplati avec une épaisseur, gardé en mémoire.
- **Chemin plein** : `DU.n` monstres par vague, chacun `q` fois moins costaud, `fill` grossit les premières vagues ; `DU.out` : un monstre ordinaire n'est pas visé avant ce point du chemin, en duel seulement (boss et Reflet, si). Un essai qui pose un monstre à la main le met donc plus loin que 0,32. Mesuré : chemin vide 2 à 3 % du temps (avant 63 à 85 %), 5 à 6 monstres en vue dès la vague 1, duel d'environ 6 min (bon joueur) ou 5 min (débutant) ; joueur simulé : 100 % de victoires aux niveaux 0 et 5, 61 % au 9, 39 % au 11.
- Des monstres plus nombreux mais aussi lents se marchent dessus à la sortie du portail : c'est `fs` (vitesse) qui les espace.
- **Fiche `.gf`** : les deux panneaux `.gf-p` sont posés l'un sur l'autre (celui qu'on ne voit pas est `inert`), donc le bas ne bouge pas. `.gm-pop.re` : la fiche ne refait pas son entrée quand on change d'onglet, de Rune ou de familier.
- Les paliers de Runes 10 et 15 ne sont plus annoncés sur la fiche tant qu'ils n'existent pas.
- **Héros** : `assets/garde/heros/<classe>.webp` 700 × 760, même hauteur de corps pour les dix ; `heros/tete/` pour les portraits.
- **Pas vérifié** : la difficulté ressentie par de vrais joueurs, et la fluidité sur le téléphone du propriétaire.

## Arbre de Runes (30e passe, 30 déc. 2026)
- **Noms** : espèce + `1a`, `1b` (les deux de départ, qui gardent aussi leur vieux nom, `RUNE_AT`), `5a`, `5b`, `10a`, `10b`, `15`. Le même nom sert au texte (`garde-arbres.js`), à l'effet (`on(st, id)` ou `X('5a')` dans `dmgTree`, `speedTree`, `hitTree`, `killTree`, `clockTree`) et à l'image. **Un chiffre changé dans le moteur se change aussi dans le texte, en français et en anglais** : rien ne le vérifie.
- **Choix du joueur** : `runelift-garde`.tr[espèce] = 'ab' (niveau 5, niveau 10 ; `-` = pas choisi), dans ce téléphone seulement, comme `ru`. `treeOf(k)` ne laisse passer que ce que le niveau ouvre ; la finale est automatique.
- **Rival** : son arbre est aussi ouvert que le mien (`part` dans `duel`), et la vie des monstres monte avec (`d.P`, 16 % par étage) ; sans cela un duel à arbres pleins durait dix minutes.
- **Garde-fous** : `weaken` (dégâts subis en plus) garde la plus forte, ne s'additionne pas ; `stunF` compte de moins en moins sur le même monstre (`f.et`) ; `clockTree` a une seule horloge par espèce (cinq Globelins ne balaient pas cinq fois) ; `st.c.creux` arrête les réactions en chaîne ; Coffre-fort, Part du boss et Intérêts sont plafonnés.
- **Avis de Gemini** (30 déc. 2026) : une trentaine de Runes changées parce qu'elles doublaient un autre familier, en rendaient une autre inutile ou n'étaient qu'un chiffre. Pas suivi : ses demandes sur les Runes de départ (déjà approuvées) et le plafond du Miroitin (chez nous, un Miroitin de rang 1 attaque lentement, il ne copie pas le rang).
- **Mesures** (banc : même plateau, 120 s, gain de tout le plateau) : une Rune seule vaut 0 à 37 % ; un arbre entier 10 à 115 %. Les Runes de contrôle et d'Éclats valent plus que ce que le banc dit (il compte les dégâts). Duels simulés, 40 par ligne : niveau 5 : 34 à 38 victoires, 309 à 422 s ; niveau 9 : 18 à 28 victoires, 397 à 550 s.
- **Ajouter une espèce** : cinq lignes dans `garde-arbres.js`, leurs effets, sept images ; `garde.test.js` refuse une Rune sans texte, sans image ou sans code.
- Chiffres de vie : `lifeAt` ne dessine pas un chiffre qui tomberait sur un autre (les plus avancés d'abord).
- **Pas vérifié** : l'équilibre entre vrais joueurs ; quelle Rune ils trouvent inutile.

## Passe de saison de la Garde (31e passe, 30 déc. 2026)
- `S.gpas = {m, x, p, t, l}` : quelques octets, remis à zéro chaque mois par `gpasSt()` après `gpasSweep` (ce qui était gagné et pas touché est versé). `gpasMerge` réunit deux appareils (points au plus haut, récompenses touchées réunies) ; `gpas` est aussi dans `CB_AUTO`. Au pire, une même récompense touchée hors ligne sur deux appareils compte deux fois.
- Un duel gagné donne 10 points, un niveau en demande 60 : environ 75 parties pour finir la piste. **Pas vérifié** avec de vrais joueurs.
- La piste d'entraînement ne paie rien elle-même : `psSync` (passe-saison.js) le fait. Seuls les œufs (`GPAS_E`) se prennent ici, et seulement après le premier familier (`bqOpen`).
- Pas encore : le costume de héros au bout (dessin à lui montrer d'abord). Rien ne l'annonce dans l'appli.
- `pg…` est déjà pris (`pgOpen`, programme-objectif.js) : ici, tout commence par `gpas`.
- **Images de Runes** : Gemini a une limite d'environ 110 images par période. Faits : 27 familiers sur 40 (ordre de `Garde.KEYS`). Restent les 28e à 40e (Givrelin à Pigmente ; pour les 28e à 31e, il avait cessé de suivre la liste de sujets : la redonner dans chaque demande), `raton5a` (son sac portait un emblème trop proche de celui d'un jeu connu) et `ours15` (trop semblable à `ours10a`). En attendant : vieille Rune pour les deux de départ, le familier lui-même pour les autres.

## Attaques et monstres battus (32e passe, 30 déc. 2026)
- **Bogue du propriétaire** (« nos personnages n'attaquent pas… les ennemis disparaissent », surtout au début d'une manche) : le moteur retire le monstre dès que le coup est compté, et le tir met 0,3 s à arriver. Maintenant `killWait` garde le monstre dans `ghosts` jusqu'à l'arrivée du tir (`ghostHit`), puis `killFx` joue la chute. `vus` / `vusB` : les monstres du dernier dessin (l'événement « kill » n'a que le numéro). Un boss n'attend pas. Jamais plus de 0,55 s.
- `DU.out` baisse de 0,32 à 0,08 : les familiers visent dès la sortie du portail. Le chemin reste plein parce que les monstres sont plus nombreux (48) et plus fragiles ; 3 en vue à la vague 1, 8 à la vague 5.
- **`garde-tirs.js`** : élan (`move`), vol (`fly`), impact (`hit`) par espèce. Fait : Renuit (étoile), Follet (comète), Rouillard (marteau), Globelin (glace qui tombe du ciel), Méduse (lanière de braise), Suiron (fiole). Les autres gardent l'ancien tir. Objets : `assets/garde/tirs/<espèce>.webp`, découpés des images de Runes avec `rembg` (modèle isnet-general-use).
- États peints : venin (`fx-venin`, `fx-flaque`, bulles), encre (`fx-encre`), froid (brume), étourdi (étoiles).
- Un familier se retourne d'un coup (`an.fs`) : la rotation progressive le faisait passer par une image mince comme une feuille.
- `land` : au plus un effet d'impact par monstre toutes les 85 ms, sinon les coups groupés font une boule blanche.

## Choisir un familier pour le groupe (33e passe, 30 déc. 2026)
- Demande du propriétaire (trois captures du jeu modèle). Toucher une carte de la collection → `famMenu` (Nourrir si la nourriture suffit, Sélectionner, Voir sa fiche) ; « Sélectionner » → `choixGo` : variable `choix`, le groupe du haut tremble (`.tremble`, `data-g="repl"`), la collection est cachée ; toucher une place → `choixVole` (la carte vole, l'ancienne tombe), puis retour à la même hauteur de liste (`listY`). Depuis la fiche, « Prendre dans le groupe » mène au même écran. L'ancienne bande `.gx-repl` n'existe plus.
- Styles : `garde-choix.css`. Pièges : le menu se place d'après la carte et `offsetWidth`, jamais d'après `getBoundingClientRect` du menu (il est encore en train de s'ouvrir) ; les tests touchent une carte qui tremble avec `force: true`.
- Une carte pas encore éclose ouvre directement sa fiche. Changer d'onglet ou fermer annule le choix.

## Attaques de 38 familiers sur 40 (34e passe, 30 déc. 2026)
- Le propriétaire a dit oui au style. `garde-tirs.js` : `T` (vol), `AUTRE` (sol, mord, rayon, jet, onde : sans objet qui voyage), `HIT` (impacts décrits par des nombres). Restent Pliselle (`cygne`, oiseau de papier) et Cardinelle (`boussole`, aiguille) : il manque leur image ; elles gardent l'ancien tir.
- Ajouter une attaque : une ligne dans `T`, une dans `HIT`, une image 128 × 128 dans `assets/garde/tirs/` (sauf fouet, rayon, jet, onde : `GardeTirs.nu`). Un objet pointu (`file`) a besoin de `o`, l'angle de sa pointe dans l'image. `q` : le coup touche avant la fin du dessin.
- **Comparaison par Gemini avec des vidéos** (demandée le 30 déc.) : deux vidéos de moins de 3,8 Mo (combat, interfaces). Une fois la limite atteinte, son modèle de secours répond qu'il ne peut ouvrir aucune vidéo : attendre la remise à zéro. Le propriétaire accepte lui-même l'avis « droits sur les vidéos ».

## Le combat « ne file pas » comme le jeu modèle (35e passe, 30 déc. 2026, 22 h 36)
Comparé image par image avec un vrai duel (vidéo z_JLmkyspMU, 2 min 20 à 3 min 56) : même planche des deux côtés (`/tmp/nous.js` pour la nôtre).
- **Le vide** : chez eux 10 à 25 petits monstres serrés, chez nous 1 à 3 gros. `DU` : 90 monstres par vague (48), plus lents (`fs` 0,75), plus fragiles (`q` 0,34), vague 1 douce puis vagues 2 et 3 plus garnies (`fill`). Monstres environ un quart plus petits (`TA`, garde-map.js). Mesuré au niveau 8 : 7 présents en moyenne à la vague 1 (2,6 avant), 12 à la 4, 28 à la 6.
- Un chemin plein fait tomber les rivaux faibles trop vite : leur butin est remonté (`DU.lv`). Durées moyennes : 5,8 min au niveau 0, 9 min au niveau 10. Toujours mesurer avec 5 niveaux quand on touche à `DU` ; quelques duels de niveau 0 finissent encore à la vague 1.
- **Chiffres** : blancs, en Lilita, un par coup (regroupés sur 170 ms au lieu de 500), en colonne. Critiques jaunes. Plus de « +4 » sur les monstres ordinaires.
- **Éclair de tir** : une petite étoile au bord du familier, du côté de sa cible, à chaque coup. **Fumée blanche** quand un monstre tombe (`puf`).
- Le monstre ordinaire presque noir est éclairé vers le violet (`sheet`, garde-map.js) : une file de monstres noirs faisait une tache. Les ombres d'arbres (`.mv-om`) grisaient le plateau jusqu'à un tiers : opacité 0,38.
- Coût mesuré : 71 monstres à l'écran, même temps par image qu'avant.

## Les grands moments (36e passe, 30 déc. 2026, « continue, je suis sûr qu'il y a encore beaucoup de choses »)
Comparé à 15 et 30 images par seconde avec le même duel du jeu modèle (invocation 118 s, fusion 250 s, renfort 321 s, boss 243 s, défaite 338 s). `src/js/compagnon/garde-moments.js` (dessin seul, rien du moteur) :
- **Invocation** : anneau doré, chute du ciel, écrasement dans la poussière (0,5 s). Seulement au rang 1 ; fusion et copie grossissent sur place. Les familiers du départ tombent un après l'autre (`st.t < 0.3`).
- **Renfort** : « Plus fort! » et des flèches sur chaque familier de l'espèce, qui sautent (`forts`, `an.hop`).
- **Pouvoir du héros, boss battu** : tout le groupe saute en vague (`sauts`).
- **Prendre un familier** : ceux qui ne vont pas avec lui s'assombrissent (sauf si le Rouillard est tenu : il va avec tout le monde).
- **Avant chaque manche** : loterie des boss au milieu, puis le nom (`boule`), dessinée après `drawBar`.
- **Fin** : monstres en fumée, commandes qui se retirent (`gw-fin`), un portail avale les familiers du perdant, puis l'écran de fin (2,3 s ; toucher pour passer ; égalité ou mouvement réduit : 0,9 s comme avant).
- Film pour vérifier : `/tmp/mom.js` (temps truqué). Reste à comparer : musique et sons, écrans de menu, ouverture d'arène avec les nuages.

## Effets peints et corps souples (37e passe, 30 déc. 2026)
- Propriétaire : « on dirait des animations d'un vieux jeu… les graphismes des animations sont comme en plastique ». Causes : effets en ronds pleins et cercles au trait, tout en « lumière ajoutée » (donc blanc sur le sable clair), et familiers qui pivotaient d'un bloc.
- **`garde-fx.js`** : textures fabriquées une fois en mémoire (`onde`, `grain`, `trait`, `etoile`, `nuage` 9 images, `choc` 6 images, `goutte`, `flaque`, `trou`) et `ruban` (traînée fuselée). Ne jamais tracer un effet au trait ou en rond plein : ajouter une texture ici.
- Les particules se dessinent en mélange normal, pas en `lighter`. Seuls les rubans et la lueur des objets lancés sont en `lighter`.
- **`souple`** (garde-ui.js) : le bas du familier reste, le haut suit en courbe avec du retard (`an.pli`, `an.elan`) ; douze tranches seulement pendant un geste, sinon une simple inclinaison.
- Coût mesuré (`/tmp/perf.js`) : 19 ms par image avec 73 monstres, comme avant.
- Gemini pourra peindre de vraies planches d'effets (fumée, flammes, éclaboussures) si celles-ci ne suffisent pas.

## Attaques par la carte graphique (38e passe, 31 déc. 2026) : montrées d'abord, « c'est bcp mieux »
- Il garde le style actuel (pas la 3D, pas Unity) ; il trouve que les attaques font amateur. `garde-gl.js` : une toile WebGL, un seul programme, dix formes à trois tons qui se déchirent avec du bruit. `garde-tirs.js` : `E` (énergie, couleurs, impact de chaque espèce), `vol`. Sans WebGL : l'ancien dessin.
- Huit objets seulement restent des images (marteau, fiole, pièce, engrenage, aiguille, clé, enclume, potion), repassés en style dessin animé cerné.
- Un seul grand éclat par 170 ms, sinon les coups groupés font une roue illisible.
- Si la partie saccade encore à la finesse la plus basse, `GardeGL.stop()` revient au dessin simple. Pas encore mesuré sur un vrai téléphone.

## Choix qui comptent, et la vedette (39e passe, 31 déc. 2026)
Propriétaire : « j'ai beaucoup moins de fun », « mes choix changent pas grand-chose », « nos unités ont aucun rapport ».
- **Mesuré** (joueur simulé, un choix changé à la fois, 24 à 48 duels, donc ± 10 points) : au niveau 5, fusionner au hasard, ignorer les boss ou ne pas lancer le héros gagne autant que bien jouer (94 à 98 %). Seuls comptent : remplir avant de fusionner, et renforcer. Au niveau 10 : bien jouer 69 %, fusions au hasard 52 %, sans héros 48 %, ignorer les boss 67 %.
- **Cause trouvée** : à la fin de la minuterie, les monstres restants disparaissaient sans conséquence (vague 5 : plus de dix fois la vie du boss).
- **Trois tutos de joueurs lus (transcriptions) et Gemini (4 vidéos ; ses minutes recoupées en partie seulement)** : une vedette fait environ 80 % des dégâts, quatre aides la servent.
- **Fait, pour tous les duels** : `DU.rest` (6 % de la vie restante, plafond `restM` × la vie du boss) s'ajoute aux boss de ce camp ; `menace(st)` : un boss abattu avant la fin de son attaque ne la termine pas (événement `sauve`) ; monstres du rival : lueur rouge et « +N du rival ».
- **Essai** (bouton « Essai : le Follet vedette », onglet Combat) : `star: 'renard'` dans `Garde.start`, règles `VD`, `starAt`, `feed` ; dessin `garde-vedette.js`. Sans récompense, sans effet sur le rang. `st.vd` vide = aucune différence pour les autres parties. Mesuré : bien jouer 63 %, au hasard 42 %.
- **Pas réglé** : ignorer les pouvoirs des boss ne coûte toujours presque rien ; la vedette ne fait que 57 % des dégâts ; les réactions du joueur simulé aux boss sont grossières.
- Piège : la couronne doit rester sur le même Follet à rang égal (`u.vd`), sinon elle saute à chaque fusion.

## Boss qui font peur (40e passe, 31 déc. 2026, « je te donne le défi de rendre le jeu parfait »)
- **Une seule règle** : dès la vague `DU.dur` (3) d'un duel, une attaque de boss non contrée coûte UN RANG (`perdRang`). Sommeil fini, venin fini, chaos, rangée poussée (celui qui tombe du bout). Les vagues 1 et 2 restent douces. Le boss abattu annule tout, sommeil compris. En solo, rien ne change.
- Boss plus vifs : premier coup à 1,5 s (`p1`), `pw2` 1,2 au lieu de 1,7 ; 3 endormis pendant 5 s ; 5 sbires.
- Essai vedette : aides à 35 %, vedette à 1,7.
- **Mesuré** (160 duels, niveau 5, Follet vedette) : bien jouer 74 %, fusions au hasard 51 %, ignorer les boss 69 %, sans héros 69 %. Niveau 10, groupes ordinaires (90 duels) : 63 % contre 51 % en ignorant les boss. La vedette fait 65 % des dégâts.
- **Pas encore** : contre un rival moyen, les boss et le héros comptent peu (5 points, dans la marge d'erreur).

## Rythme et tension (41e passe, 31 déc. 2026) : avis de Gemini en vidéo, trié
Gemini a ouvert nos deux vidéos et deux du jeu modèle (minutes données ; regarde environ une image par seconde, donc rate les animations courtes). Son constat, confirmé par nos mesures : nos monstres mouraient avant 15 % du chemin (là-bas : 50 à 85 %), et le plus rapide attendait 37 à 56 s par duel après son boss.
- **Fait** : `DU.att` (4 s, puis la vague suivante part ; le boss du plus lent reste, emballé) ; attente ramenée à 7 à 10 s par duel. `DU.rue` / `rueK` : dès la vague 2, les monstres courent au début du chemin (15 % par vague, 45 % au plus). Bord rouge qui bat quand un monstre passe 62 %. Case teintée de la couleur du familier, losanges de rang plus gros. Trois chiffres de vie chez le rival, neuf chez moi. Annonce du boss plus courte. Gagner sans perdre une vie : deux niveaux de rival d'un coup. Cadeau du jour ouvert comme un coffre. Dégâts des familiers avant le tableau de fin.
- **Mesuré** (12 duels par niveau) : au niveau 10, monstre le plus avancé 23 % en moyenne (avant 15 %), au-delà de la moitié 13 % du temps (avant 6 %). **Un duel serré dure environ 6 min au lieu de 8 à 10** : à dire au propriétaire, qui avait choisi 8 à 10. Débutant contre le premier rival : 54 sur 60, aucun tombé avant la vague 3.
- **Faux chez Gemini** : pas d'animation de fusion, d'invocation ni de coffre ; rien qui dise qui peut monter de niveau (la carte a déjà sa jauge et sa pastille).
- **Reste** : teintes trop proches (Renuit et Suiron ; Rouillard, Mange-Rouille, Reliquaire, Racinier, Vitrelle, Tictac) ; gros paliers du passe plus visibles ; niveau gagné sur la fiche plus fêté ; mort d'un boss.

## Couleurs, passe et dernières Runes (42e passe, 31 déc. 2026)
- `CASE` (garde-ui.js) : couleur de la case pour 22 familiers dont la teinte se confondait (sable, orange) ; planche de contrôle : `/tmp/col.js` à refaire au besoin (les 40 côte à côte sur fond sable).
- Passe : œufs (niveaux 4 et 8) et niveau 10 agrandis et colorés, boss du mois montré (`--bm`, `boss/bc<mois>.webp`), icône du passe = billet à patte.
- `rangsDraw` : les losanges de rang se dessinent après tous les familiers (la rangée du dessous les cachait).
- Runes : les 280 images sont faites (planche `p3.webp`, 28 à 40, plus `ours15`, `raton5a`), chacune regardée contre sa liste. Gemini peut rendre une série en retard : elle s'ajoute à la suivante (37 arrivée avec 38).

## « Fais-toi un plan de match, corrige-toi, demande à Gemini à chaque fois » (43e passe, 31 déc. 2026, 3 h)
- **Méthode** : `cine.js` (duel filmé en temps truqué), quatre demandes à Gemini en vidéo. Il se trompe souvent sur les espèces (il a vu une licorne, un mouton) et n'ouvre pas toujours YouTube : ne garder que ce qui se vérifie à l'image ou par simulation.
- **Rien à faire dès la vague 5** (4 cartes au maximum sur 5) → **Déchaînement** (`SUR`, `surge`) : toucher une carte au maximum, vitesse doublée 8 s, 300 Éclats puis +150.
- **Première minute vide** : 150 Éclats au départ, vague 1 plus tôt, premier Élite à 13 s ; monstres envoyés deux fois plus tendres aux vagues 1 et 2 (`DU.xdoux`).
- **Lisibilité** : rang en pastille chiffrée (`RANG`), dessinée avec le mot d'action (`motsBoss` : « Touche! », « Fusionne! ») APRÈS les effets ; pastilles « +72 % » montrées 1,3 s quand elles changent ; six chiffres blancs au plus ; bulles et bandeau de héros hors des cases ; monstres décalés sur le chemin (`foeAt`) ; éclair blanc au coup, un seul par 0,38 s sinon le boss reste blanc.
- **Boss** : états peints (`assets/garde/etats`), tir du boss vers sa victime (`lance`), bouclier quand l'attaque est annulée, onde de mort plus petite.
- **Vedettes à l'essai** : Follet (flamme), Renuit (chaîne, `chaine`, pluie d'étoiles à 6), Suiron (compte juste 1, 4, 7, 10). Mesuré sur 30 duels, bien jouer / au hasard : 70 / 40, 77 / 13, 67 / 20 %. Mange-Rouille essayé et retiré (33 %).
- Refusé à Gemini : assombrir la carte (choix du propriétaire), recycler un familier, remplacer des attaques qu'il n'a pas reconnues.

### 44e passe (31 déc. 2026) : les menus, écran par écran, critiqués par Gemini
- **Fiche** : « Va bien avec » remplit l'onglet Pouvoir (`garde-amis.js`, `amisBox`) : trois compagnons et ce qu'ils apportent. PIÈGE : `fantome` est la Méduse, `parasite` la larve : familiers SECRETS, jamais proposés (test dans `garde.test.js`). Un nouveau familier = une ligne dans `L`.
- **Nourrir** : `feedFx` (la nourriture vole, il saute, « Niveau 6! »). Se pose après `tree(k)`, s'enlève seul.
- **Coffre** : la boîte épouse son contenu et n'apparaît plus vide. **Remplacer** : dit ce que fait le nouveau. **Héros** : bouton vers la Maison (`data-g="maison"`). **Émotes** : bande basse, plateau visible. **Fin** : noms entiers. **Essai** : règles en deux phrases.
- Refusé à Gemini : textes « sous 12 px » (mesuré : 11,5 à 13 px en réalité, 10 px seulement pour les noms de 9 lettres et plus), disposition de l'accueil (choix du propriétaire), une seule colonne au passe (deux chemins = sa décision).

### 45e passe (31 déc. 2026) : on fusionnait 3 fois par minute dans un jeu de fusion
- Mesuré : 3 fusions par minute, rang 3 au plus, jusqu'à 97 s sans rien changer sur le plateau. Cause : un rang 3 valait MOINS que deux rangs 2, et chaque invocation coûtait 10 de plus.
- `DU.cs` 5 (prix de l'invocation, +5 au lieu de +10), butin × 1,4, `DU.rm` 1,4 (`rkMul` : force de plus par rang, EN DUEL seulement, `st.hold`), vie des monstres montée en conséquence (`h0` à `h3`), monstres plus rapides (`sp` 0,8). Résultat : 9 fusions par minute, rang 5, gestes par minute 13 → 22, durée 4,5 à 8,5 min, échelle des rivaux toujours en pente (24/24 au niveau 0, moitié-moitié au niveau 10), débutant 58/60.
- Le rival fusionne si le plateau garde 85 % de sa valeur (`DU.mgv`) : il ne reste plus figé.
- Vedettes recalées avec `rm` : `VD.base` 1,05, `VK` {stot 0.78, chaine 0.08, cielD 0.5, cielT 8, pan 7, juste 1.9, faux 0.65}. Bien jouer / au hasard : Follet 79 / 50, Renuit 92 / 17, Suiron 88 / 25 %.
- PIÈGE : toucher `cs`, `rm` ou `rew` oblige à refaire vedettes, échelle des rivaux, débutant et vie des monstres ensemble. Test : « on fusionne souvent… » dans `garde.test.js`.

### 46e passe (31 déc. 2026) : le moment de la fusion
- `garde-fusion.js` : l'un glisse dans l'autre (130 ms, sauf si le doigt l'a déjà posé), éclair en étoile, anneau de la couleur du rang (`RANG`), le nouveau jaillit (0,4 → 1,24 → 1). Rayons dès le rang 4, deuxième anneau au rang 5. Signal du moteur : événement `fus` {a, b, k, rk}, pour les deux camps. L'invocation garde son nuage : les deux ne se confondent plus.
- Tirs du rival : 18 à la fois au plus et plus petits (Gemini : « soupe jaune » au-dessus de son plateau). Chiffres critiques plus petits et plus brefs.
- Pour revoir la fusion image par image : film à horloge fausse (`requestAnimationFrame` remplacé), une image toutes les 40 ms.
- Gemini a avoué ne pas pouvoir compter les fusions dans une vidéo du jeu modèle : ne pas citer de chiffre comparatif comme mesuré.

### 47e passe (31 déc. 2026, après-midi) : deux critiques à neuf, un joueur au doigt
- MÉTHODE : `humain.js` (hors dépôt) filme un duel joué par de vrais événements de doigt ; chaque film va dans une NOUVELLE conversation Gemini, sans lui dire ce qui a changé. Les deux premières notes (lisibilité 4 et 3 sur 10) pointaient le même endroit : le chemin de gauche.
- **Chemin lisible** : un petit monstre a une barre (`foeBar`), plus de chiffre de vie ni de dégâts ; chiffres seulement pour le premier de la file, Élites, boss, Reflet, coups critiques. Croissants et tirs plus petits, grosseur selon le rang (`s.rk`).
- **L'élan** (idée d'un testeur) : en duel, une fusion fait attaquer ses 4 voisins 2 fois plus vite pendant `DU.fouT` + 0,5 × rang secondes (`u.fou`). Chevrons montants (`GardeFusion.elan`), voisins allumés pendant qu'on tient (`promis`), conseil `e`. Les rivaux en tiennent compte (`elanVal`). OÙ on fusionne compte.
- **Plus de temps mort** : le Reflet donne `DU.goutte` Éclats par seconde quand on le frappe, le boss `DU.dix` à chaque dixième de vie, le premier à finir `DU.avance` ; Reflet 6 s, pause 2,4 s. Récompense du boss baissée d'autant (210 → 100).
- **Boss** : bandeau = nom + quoi faire (`B.g`), 1,6 s. **Héros** : onde du bouton au bout du chemin (`ondeDraw`).
- PIÈGE shader : un bruit pris sur l'angle (`atan`) laisse une couture à gauche ; prendre `cos, sin`. Grand anneau : `cer` (net), pas `ring`.

### 48e passe (31 déc. 2026, après-midi) : les sons, et une échelle de rivaux sans trou
- Mesure : `son.js` (hors dépôt) enregistre le vrai son d'un duel et compte les déclenchements. Avant : la même pièce 113 fois en 50 s, aucun son d'attaque.
- `garde-sons.js` : une voix par matière d'attaque (`VOIX`, tiré de `GardeTirs.T[k].h`), hauteurs jamais pareilles, au plus un coup toutes les 85 ms ; « poc » qui monte à la file ; fusion en accord qui grandit avec le rang ; danger, cinq dernières secondes, Éclats, vie perdue. Écoute à l'aveugle contre l'ancienne version : la nouvelle préférée « sans hésiter » (agréable 7 contre 2,5), mais trop basse, d'où `V` = 1,5 et `RogueMusic.fond(0.6)` pendant un combat.
- Un nouveau familier : son `h` dans `GardeTirs.T` doit avoir une entrée dans `VOIX` (sinon « bois »). Test dans `garde.test.js`.
- **Échelle** : le rival 5 était plus facile que le 3 (24/24 contre 21/24). Butins 5 à 9 relevés. `DU.deb` : les deux premières vagues poussent plus dès le rival 2.

### 49e passe (31 déc. 2026, après-midi) : le Reflet se comprend, la fin de duel donne envie d'une autre partie
- **Reflet** : dans la barre du milieu, une jauge bleue contre rouge (`d.jr`) remplace « Envoyé / Reçu ». **Élite** : cercle d'or au sol. **Élan** : trait vers chaque voisin au moment de la fusion. **+N du rival** : pastille rouge (`texts[].pil`). Conseils : lettrage du jeu, espaces insécables (`wrapTx`). « Au suivant! » attend qu'il ne reste aucun boss (celui qui se dédouble).
- **Verdict** (`GardeMoments.verdict`) : bandeau en travers de l'écran dès la chute, or et confettis ou ardoise.
- **Bilan** (`garde-bilan.js`) : après une défaite, un fait mesuré puis quoi essayer (`st.rl` rangs perdus aux boss, `st.hn` pouvoirs lancés). Barre du passe (`passBar`), coffre montré avec sa progression, pas deux fois les mêmes tuiles.
- **Écran « Contre »** : la ruse du rival sous sa carte ; phrases sans « il » (l'Économe a un portrait de femme).

### 50e passe (31 déc. 2026, après-midi) : les dalles, où fusionner compte enfin
- Deux testeurs à l'aveugle ont demandé la même chose : des cases bonus. **Dalles** (`dalles()`, `st.dal` {f, v}, duel seulement) : rouge = `DU.dal` (2) fois plus fort, bleue = 2 fois plus vite, les mêmes des deux côtés, tirées à chaque vague. Une fusion qui ARRIVE sur une dalle garde l'espèce (`surDalle`, `DU.dalK`).
- Mesure au rival 8, 80 duels : bien choisir ses fusions gagne 75 %, au hasard 43 %. Avant les dalles : 58 contre 43 ; sans la règle de l'espèce, 63 contre 48. C'est « garder l'espèce » qui fait la différence, pas la force du bonus (2,5 ne change rien).
- `boardVal` et `mergeVal` connaissent les dalles : les rivaux s'en servent. Dessin : `garde-dalles.js` (`sol`, `coin`, `vol`). Conseil `c`.
- Vedettes recalées (rivaux 5 et plus relevés) : `VD.base` 1,6 ; `VK` stot 1,4, pan 9,5, juste 2,4, faux 0,85.
- Barre des boss : même dessin que le Reflet, bande claire qui suit ; l'Archonte compte d'avance ses deux moitiés. Pastilles de rang peintes une fois (`PAST`).

### 51e passe (31 déc. 2026, soir) : la mort d'un boss, la lame du héros, moins de mots sur le plateau
- **Boss battu** (`morts`, `GardeMoments.eclate`) : il gonfle, la lumière le perce, puis il éclate. Le corps vient de `vus` : le moteur l'a déjà retiré.
- **Pouvoir du héros** : `GardeMoments.lame`, une comète le long du chemin (la file de cercles ressemblait à un ressort). PIÈGE : au départ la file n'a que trois points, ne jamais lire `T[3]` sans garde. Test dans `garde-browser.js`.
- « Plus fort! » une seule fois par renfort (le plus haut rang), flèches sur les autres. Un pouvoir dont le chiffre bouge sans arrêt (`fil` : Cirelle, Loutre…) ne le montre que touché. « ×2 » au coin d'une dalle. Paroles en duel : 1 par 14 s, jamais à l'arrivée d'un boss.
- La carte à renforcer qui rapporterait le plus bat doucement (`.gd-up.bon`). Invoquer : +5 par invocation jusqu'à la 36e (`DU.csn`), puis +3 (`DU.cs2`) : moins d'attente en milieu de partie. Mesuré : 24/24 au rival 0, 17/24 au 8, 13/24 au 10.
- Outil : `humain.js` ne lançait jamais le héros (le bouton dit « Prêt », pas « 100 % ») : une critique « il n'utilise pas son héros » venait du film.

### 52e passe (31 déc. 2026, soir) : chaque familier lance SON objet
- Avis à l'aveugle sur les 40 attaques filmées une par une : « sept comètes jaunes », on ne savait plus qui tirait. Les meilleures notes allaient toutes aux objets peints. Donc 30 familiers sur 40 en lancent un (`E[k].o`, `f: 4` = traînée sans tête) : 12 images neuves faites avec Gemini, 13 anciennes ressorties et cernées de nuit.
- Une image de tir : 128 × 128, fond transparent, contour nuit (#17112e) d'environ 5 px, lisible à 34 px. `o` dans `T` = angle où pointe le dessin ; `oiseau` et `vire` = ne pas voler la tête en bas ou à l'envers.
- PIÈGE : tous les objets à la fois cachaient le plateau. Au plus 7 en l'air chez moi, 4 chez le rival (`s.vide`), les autres coups gardent leur traînée ; l'objet naît petit et grossit.
- Restent en énergie pure : Renuit, Follet, Globelin, Méduse (tentacule qui ondule, rayon `f: 2`), Vitrelle, Racinier, Harpelune, Tambourin.
- **Le coup se sent** : le monstre recule dans le sens du tir (`f._ri`, `_rx`, `_ry`, posés par `land`, dessinés par `GardeMap.monster`), s'écrase plus, des morceaux retombent.
- Réparé : un carré gris sous le cercle du Parchelin (alpha gardé hors du cercle dans le shader).
- Outil : `quarante.js` (hors dépôt) filme chaque familier avec le vrai moteur et le vrai WebGL.

### 53e passe (31 déc. 2026, soir) : dessins comparés au jeu modèle, écran par écran
- Demande du propriétaire (16 h 42) : « gemini te juge sur les animations, les dessins… aussi beau que [le jeu modèle] ». Cinq écrans jugés d'un coup, notés contre les siens (nous 4,5 à 5,5, lui 7,5 à 8,5).
- **Cases** : `GardeMap.relief` peint par-dessus la map des pierres épaisses (tranche, lumière en haut à gauche, usures), couleur prise dans la map elle-même. Coût nul en jeu : peint une fois dans `back`.
- **Barre du milieu et cœurs** : panneau indigo cerclé de bronze, au lieu d'un rectangle gris.
- **Un seul visage par familier** : cartes, groupe, rival, fin de partie et menus montrent le dessin du plateau (`plSrc`). La grande peinture (`famSrc`) reste pour l'accueil, la fiche, la boutique et l'éclosion. Avant, le même Rouillard avait deux allures, et même un gant dans la barre du rival.
- `garde-finition.css` (dernière feuille de la Garde) : nom sur sa bande, cartes fermées lisibles, œuf dans un macaron, halo de rareté en boutique, ombres sous les pattes.
- **Plus d'attente après le boss** : coureurs dorés (type `o`, `DU.orT`, butin `rew.o`), dès que mon boss est battu et jusqu'à la vague suivante ; ils ne coûtent jamais de vie et ne se touchent qu'après 20 % du chemin. Invocation : +5 jusqu'à la 32e, puis +2. Mesuré : 24/24 au rival 0, 14/24 au 8, 12/24 au 10, débutant 59/60.
- Le nom d'un boss et sa barre de vie ne se croisent plus (la barre attend la fin du bandeau).

### 54e passe (31 déc. 2026, soir) : les animations jugées au ralenti
- Méthode : filmer à 30 images par seconde, rendre à 10 (`lent.mp4`), cadré sur mon plateau. Gemini regarde environ une image par seconde : en vitesse réelle il dit « aucune animation » pour des gestes qui existent. À vérifier soi-même sur une planche d'images qui se suivent avant de corriger.
- Vrais défauts trouvés ainsi : une traînée sans objet finissait en rectangle (`f: 4` sans image : tête ronde maintenant) ; respiration de 2 pixels, invisible (doublée) ; gestes d'attaque grossis de moitié ; un monstre battu s'aplatissait sans force (il gonfle en blanc puis part dans le sens du coup, `ghostDraw`) ; rebond de marche plus fort ; éclair blanc des coups plus franc.
- Arrivée du boss : secousse, portail qui explose, écran qui s'assombrit (`entree`). Mort : l'éclat façon autocollant est remplacé par une onde et de la fumée.
- Portraits du Moine et du Rôdeur noir recadrés (le menton était coupé). « +3 du rival » passe à côté du portail, plus sur les monstres.

### 55e passe (31 déc. 2026, soir) : les écrans rejugés
- Chemin des ruines et de la grotte : pavés peints (`GardeMap.pave`, `pav: 1`), seulement entre le portail et la porte (sinon ils recouvrent les deux). Fiche : un vrai socle de pierre. Silhouettes secrètes en violet nuit, plus en noir pur. Les petits textes du combat rapetissent au lieu de laisser un fantôme gris.
- Pas suivi : redessiner la grande peinture de la fiche et de l'accueil (elle bouge, `FamMove`, choix du propriétaire) ni les portraits de rivaux. Reste ouvert : quatre styles de rendu cohabitent (familiers cernés, peintures, icônes de nourriture, boutons plats).

### 63e passe (31 déc. 2026, 23 h 45) : nouveau style des familiers, essais seulement (rien dans le jeu)
- Le propriétaire trouvait nos familiers sans personnalité et leur pouvoir impossible à deviner. Rejetés : réaliste debout, costumé détaillé, bête sauvage (illisibles en petit). Il a choisi, parmi 20 styles, le **style 1 : vu d'en haut**, gros couvre-chef, petit outil devant, visage calme ; il le préfère à la version « gros outils, grosses faces ».
- Case : jeton rond pâle, un anneau de la couleur de l'espèce, rien ne dépasse, et le rang en petits points sur le bord (1 à 3 blancs, 4 à 6 = 1 à 3 dorés, 7 = une étoile) au lieu du gros chiffre.
- Animation : deux images par familier (corps sans outil, outil seul), posées comme une marionnette ; l'outil prend son élan, frappe, revient. Il ne doit jamais cacher le visage plus d'un instant.
- Gemini (modèle allégé, quota atteint), à côté du jeu modèle : beauté 6,5 / 7,5, personnalité 6 / 8, pouvoir deviné 4 / 6, lisibilité 5 / 7,5, animation 3,5 / 7, encombrement 4,5 / 7. À faire : contour plus épais, moins de petits traits, geste plus net, effets posés sur la grille moins opaques.

### 62e passe (31 déc. 2026, 21 h 15) : des chiffres, demandés à Gemini (demande du propriétaire, 21 h : lui demander des conseils à chaque fois)
- Il ne regarde les vidéos qu'à une image par seconde : ses durées du jeu modèle sont en partie estimées, toujours vérifier sur notre film. Repris : impact 0,72 case au plus et 160 ms, éclair blanc à 50 % pendant 55 ms, critique 27 % de la case pendant 360 ms, plus de « +6 » au-dessus du Reliquaire.

### 61e passe (31 déc. 2026, 21 h) : l'éclair essayé et retiré
- Essai : Renuit, taupe, grenouille et boussole en éclair ou en rayon (`rayon` f 3 du shader, encore là). Sixième comparaison : attaques 4 (contre 5), encombrement 4,5. Un trait qui traverse le plateau cache les familiers : NE PAS refaire sur un familier qui tire souvent. Retour aux étoiles.
- Gardé : le jeton pousse et s'allume quand son familier tire, élan puis recul plus longs (`move`), monstre battu qui éclate (`gerbe` f 1 et `souffle`).

- Menus comparés au jeu modèle (une seule fiche trouvée en vidéo : 7 contre 8,5) : accueil 7, boutique 6,5, collection 6, passe 7, fiche 7, défaite 7. Ensuite : cartes de la collection encadrées (border-image sur la carte elle-même, pas en pseudo-élément, sinon le niveau et le nom passent dessous), « Nourrir » vert quand on peut, barres de dégâts vides à zéro.

### 60e passe (31 déc. 2026, 20 h 30) : la forme de la case dit le rang
- Quatre comparaisons de suite avec le jeu modèle donnaient 5 contre 9 en lisibilité, toujours pour la même raison. `GardeMap.jeton` : un jeton à plat aussi grand que la case (forme = rang, bord = couleur du rang, milieu = couleur de l'espèce). Il remplace la case colorée et le socle couché (le socle ne sert plus qu'à celui qu'on tient).
- `files()` : trois files et un écart dans chaque file, seulement à l'écran (`f._dp`, `f._f`) ; le moteur garde `f.p`, donc les portées et l'équilibre ne changent pas.
- Cinquième comparaison (jeu modèle entre parenthèses) : lisibilité 6 (9), couleurs 8 (7,5), plateau 8 (7,5), encombrement 5,5 (8), monstres 5,5 (8), attaques 5 (8), impact 5 (8,5). Ensuite : monstres gelés bleus, empoisonnés verts (`teinte`), « Plus fort! » sans le mot, un chevron par côté.
- Impacts selon la matière (`gerbe`, f : 0 étincelles, 2 glace, 3 feu, 4 venin ou éclaboussure), table `E`, champ `i`.

### 59e passe (31 déc. 2026, 20 h) : comparé au jeu modèle À CHAQUE FOIS (demande du propriétaire, 19 h 40)
- Méthode : nouvelle conversation Gemini, mon film ralenti trois fois en pièce jointe + un vrai duel du jeu modèle par son lien vidéo, même tableau de sept notes pour les deux jeux. Première comparaison : beauté du plateau 8 contre 7,5 ; lisibilité 5 contre 9 ; encombrement 4,5 contre 8.
- Lisibilité : familiers plus petits (0,85 case), pastille de rang en forme (rond, losange, écusson, hexagone, fleur, étoile, soleil), bord de la case à la couleur du rang et de plus en plus épais, couleur de l'espèce plus franche. Le chiffre de la règle (« +72 % ») seulement quand on touche le familier.
- Trois comparaisons de suite (jeu modèle entre parenthèses) : plateau 8, 8, 8,5 (7 à 7,5) ; impact 6,5, 5, 6 (8) ; monstres 6, 4, 5,5 (7,5 à 8) ; lisibilité 5, 5, 4,5 (9) ; encombrement 4,5, 4, 4,5 (8). Après la troisième : un seul éclat par endroit toutes les 170 ms.
- Chemin : chiffres de dégâts seulement sur les boss et les critiques (deux au plus), petits monstres qui rebondissent, boss qui soulèvent la poussière, recul des familiers à chaque tir.

### 58e passe (31 déc. 2026, 19 h 30) : on voit les familiers pendant les coups
- Gemini, deux conversations neuves de suite : « impact 3, encombrement 3 ». Traînées raccourcies et qui s'effacent (`comete`), coup qui part du bord de la case, éclat de départ au plus trois fois par seconde, impact en `gerbe` (sorte 11 du shader, étincelles dans le sens du coup) au lieu d'une étoile, éclats radiaux seulement sur un critique. Terrain entier assombri d'un cran (`paint`, multiplication, `m.nuit` pour une map qui voudrait sa propre teinte) : sol sombre, familiers clairs, coups vifs. Chiffres de dégâts plus petits. Butin du coffre qui retombe à côté.
- À garder : un effet de plus sur un impact ne se juge que sur un duel filmé à la vague 4 ou plus, jamais sur un seul tir.

### 57e passe (31 déc. 2026, 19 h) : la matière des menus
- Gemini (nouvelle conversation) a dit la même chose que le propriétaire : les boutons jaunes à trait blanc font « plastique ». `garde-matiere.css` (toujours la dernière feuille de la Garde) : boutons ambre mats peints à la brosse (`assets/garde/ui/pinceau.webp`, tuile transparente, 25 Ko). Un nouveau bouton prend ces règles ; jamais de trait blanc en haut ni de reflet qui passe.
- Puis les CADRES PEINTS (Gemini, `assets/garde/ui/` : `bois-ambre`, `bois-vert`, `ardoise`, `panneau`, `creux`, `ruban-v`, `ruban-d`, `choc`) posés par `border-image` (variables `--ambre`, `--vert`, `--ardoise`, `--panneau`, `--creux`). Bouton principal = ambre, deuxième chemin = vert, retour ou fermé = ardoise. Pièges : écrire `border:` après `border-image` l'efface (utiliser `border-width`) ; la feuille de fin a une bordure du bas de 18 px pour que rien ne défile sous le cadre. Les cases gardent la couleur de leur map (`relief`, assombri et brossé).
- `.gw-vie` est la couche de vie posée sur TOUTE la map : ne jamais lui donner un fond. Les cœurs sont `.gw-mid .gd-hearts`. La barre du milieu est peinte dans le canevas (`GardeMoments.cadre`, même image `ardoise`). Vérifier les menus aussi en 360 x 640 (cadres plus minces sous 720 px de haut).
- Notes de Gemini, trois conversations neuves : passe 4 puis 3 puis 4,5 ; défaite 3 puis 4 puis 5 ; victoire 4 puis 5,5 puis 5 ; boutique 5 puis 6 ; duel 6 puis 6,5. Reste : portraits lisses, butin du coffre sans ombre, texte à contour épais.
- « Contre » : affiche plein écran (`vsMoitie`, `.gv`), un coup de pinceau au lieu d'une pilule qui ressemblait à un bouton. Victoire et défaite : ruban peint (`verdict`). Fiche de fin : deux boutons côte à côte, plus de ligne coupée. Coffre : cadre sombre bordé d'or. Passe : images et nombres au lieu de phrases, paliers fermés en retrait.
- Piège : `:not(.no)` et `:not(.sold)` obligatoires sur les boutons peints, sinon un bouton fermé a l'air ouvert.

### 56e passe (31 déc. 2026, 18 h) : plus rien de « plastique », et huit boss qui ne se ressemblent plus
- Propriétaire (17 h 46), devant les anneaux peints posés par les boss : « on dirait trop plastique ». Règle à garder : un EFFET est une matière vivante calculée (`GardeGL`), jamais un objet peint luisant à contour épais, ni un anneau plein.
- `etat` (sorte 10 du shader) : 0 feu, 1 givre, 2 eau, 3 venin, 4 vent, 5 fissures ; appelé par `vif()`, l'ancienne image ne sert que sans carte graphique. `souffle` : onde de lumière effilochée. `fumee` : volutes douces.
- Boss : couleurs `BC`, cri avant d'agir (`crie`, `_sa`), chacun sa mort (`mortBoss`), plus grands et jamais coupés par le bord (`foeAt`), coups répartis sur le corps. L'Archonte : ses deux moitiés se séparent sur le chemin. Le Léviathan passe du violet à l'eau.
- Outils : `huit.js` (les huit boss, 6 s chacun), `etats.js` (tous les états à la fois, avant et après).
