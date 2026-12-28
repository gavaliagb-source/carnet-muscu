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
- **Retour en arrière après l'ajout d'un familier** : `compSt()` retire de `S.comp.own` toute espèce que la version ne connaît pas (règle faite pour les créatures retirées) ; il garde les cœurs et le nom dans `c.keep` et redonne un œuf à choisir. Donc si on revient à une version d'avant le 28 déc. 2026 (ou si un joueur ouvre un 2e appareil pas encore à jour), un joueur qui a fait éclore Infusette, Vitrelle, Filandre, Cirelle, Plumencre ou Tictac le perd sur cet appareil, puis partout après la synchro. Même chose pour tout familier ajouté plus tard. Pas corrigé (toucher `compSt()` touche tous les joueurs) : à décider avec le propriétaire ; une piste sans risque pour l'avenir : ne retirer que les espèces écloses avant une date (`o.at`).
- Premiers pas (`tut`) : un conseil ne s'efface que par le geste fait à l'écran (`tutDone`), pas par les règles : un test qui appelle `Garde.spawn` ou `Garde.merge` sans passer par l'écran ne le valide pas. Le conseil se dessine sur le canevas : dans le ciel au-dessus du chemin quand on joue seul, juste au-dessus de la barre du milieu en duel ; il se tait pendant les boss.
- Ajouter un familier : `COMP` (avec `pup` : sans lui, pas de clignement), `COMP_SL`, `FAM_SKILL`, `VO`, `scripts/voix/<p>.txt` + `node scripts/build_voix.js`, 10 images `fam/<p>-*`, `Garde.FAM`/`RAR`/`RUNES` et les tables de `garde-ui.js`, puis les nombres des tests (`fam-voice.test.js` : 20 familiers ; `refuge-browser.js` : 15 œufs au Couvoir, 16 dans `compList()`). Pièges : le nom d'adulte ne doit pas contenir « doré » (la forme dorée l'ajoute) ; un familier sans classe a `k: ''` et `compSugg()` doit rester vide pour un joueur sans classe ; dans une voix, une phrase ne peut pas se répéter dans le même moment, même entre deux stades (`[set 1]` et `[set]`).
- Duel (boucle du 28 déc. après-midi : minuterie → Reflet → boss) : `Garde.duelRun({level, seed, meEvery})` simule un duel entier ; pour un joueur débutant, bâtir le duel à la main et mettre `d.a.iq = 0`. Tout chiffre de `DU` se juge sur 40 duels par rival, pour les DEUX profils (habitué `iq` 1, débutant `iq` 0) : sur 12 ou 16, le hasard déplace le résultat de 15 points. Ce qu'il faut savoir avant d'y toucher : (1) le Reflet grossit le moindre écart (les dégâts du plus fort deviennent la vie des boss de l'autre) : 0,04 de butin (`DU.lv`) déplace le taux de victoire d'environ 15 points, d'où l'échelle serrée ; tout gain d'Éclats du rival passe par `st.eco`. (2) Chemin vivant ou chemin sûr, il faut choisir : tant que les familiers abattent plus vite que les monstres n'arrivent, tout meurt au portail et le chemin reste vide ; dès que ce n'est plus vrai, la file grossit et des vies tombent. `hpFlow` est donc doux pendant les deux premières vagues (personne ne doit tomber pendant qu'on remplit son plateau : le test « personne ne tombe avant la vague 3 » le garde) puis raide ; mesuré : habitué 220, 370, 700, 1 000, 1 170, 1 500 dégâts par seconde aux vagues 1 à 6, débutant 215, 295, 425, 575, 800, 800. Avec une vie par vague (essai du matin) on voyait en moyenne 0,1 monstre sur le chemin. (3) Les rivaux 0 à 4 jouent en débutants, les 5 à 10 en habitués : c'est pourquoi le butin du rival 5 repart plus bas que celui du 4. (4) `duelStep` ne fait plus rien une fois le duel fini : une boucle de test « tant que `d.ph === 'boss'` » sans limite tourne sans fin si un camp tombe (arrivé : utiliser `past(d, ph)` de `tests/garde.test.js`). (5) La cadence est exacte (`u.cd = Math.max(u.cd, -dt) + intervalle`) : avec l'ancienne remise à zéro, un Renuit de rang 7 frappait 30 % moins vite à 30 calculs par seconde qu'à 60, donc les simulations mentaient sur les familiers rapides. (6) Des boss qu'on retient sans les battre bloqueraient le duel (les deux camps doivent en finir) : `DU.rage`. (7) Captures et essais : avancer la partie par `Garde.duelStep` depuis la page en vidant `st.ev` saute les bandeaux (ils naissent des événements) ; s'arrêter 0,1 s avant la phase voulue et laisser l'écran faire le reste. (8) Le bandeau d'arrivée des boss passe sur la barre du milieu : `drawBar` ne se dessine pas dessous. À 320 px en anglais, les textes de la barre sont au plus juste (« Escaped », pas « Got through »). (9) Les huit boss et le Reflet prennent leurs images dans `assets/dungeon/` (domaine `donjon`) : `tests/garde-browser.js` vérifie qu'elles existent. Pièges : `drawRival` échange `st` et `geo` (toute fonction de dessin qui garde `geo` dans une variable avant l'échange dessine au mauvais endroit) ; `.gd button { font: inherit }` pèse plus qu'une classe seule (un nouveau bouton qui règle sa police s'écrit `.gd .gd-x`) ; pas de `ctx.filter` (absent sur de vieux iPhone) : une teinte se peint une fois dans un canevas à part ; un texte dessiné sur le canevas se coupe avec `wrapTx`, sinon il sort à 360 px.
- Le canevas suit sa taille par `ResizeObserver` : la barre du bas grandit quand ses images arrivent, et un plateau calculé trop tôt dépassait en bas.
- Jamais le nom d'un autre jeu dans les textes ; les images viennent toutes du dépôt.
- Pouvoirs qui se croisent (Rouillard, Lutin, Mousselin, Mange-Rouille) : au lâcher, c'est `Garde.drop` qui choisit, selon le familier TENU. Tout nouveau pouvoir « au lâcher » doit y entrer, avec ses croisements dans le test « pouvoirs qui se croisent ».
