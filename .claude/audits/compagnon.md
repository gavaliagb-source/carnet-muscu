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
- Réglage : `Garde.botRun` (joueur simulé). Sans Rune il tombe vers la vague 10, avec 5 Runes vers la 16 ; un changement de chiffres se juge sur 30 graines, pas sur une partie.
- **Retour en arrière après l'ajout d'un familier** : `compSt()` retire de `S.comp.own` toute espèce que la version ne connaît pas (règle faite pour les créatures retirées) ; il garde les cœurs et le nom dans `c.keep` et redonne un œuf à choisir. Donc si on revient à une version d'avant le 28 déc. 2026 (ou si un joueur ouvre un 2e appareil pas encore à jour), un joueur qui a fait éclore Infusette, Vitrelle, Filandre, Cirelle, Plumencre ou Tictac le perd sur cet appareil, puis partout après la synchro. Même chose pour tout familier ajouté plus tard. Pas corrigé (toucher `compSt()` touche tous les joueurs) : à décider avec le propriétaire ; une piste sans risque pour l'avenir : ne retirer que les espèces écloses avant une date (`o.at`).
- Premiers pas (`tut`) : un conseil ne s'efface que par le geste fait à l'écran (`tutDone`), pas par les règles : un test qui appelle `Garde.spawn` ou `Garde.merge` sans passer par l'écran ne le valide pas. Le conseil se dessine sur le canevas, à la place de l'étiquette de vague en duel.
- Ajouter un familier : `COMP` (avec `pup` : sans lui, pas de clignement), `COMP_SL`, `FAM_SKILL`, `VO`, `scripts/voix/<p>.txt` + `node scripts/build_voix.js`, 10 images `fam/<p>-*`, `Garde.FAM`/`RAR`/`RUNES` et les tables de `garde-ui.js`, puis les nombres des tests (`fam-voice.test.js` : 20 familiers ; `refuge-browser.js` : 15 œufs au Couvoir, 16 dans `compList()`). Pièges : le nom d'adulte ne doit pas contenir « doré » (la forme dorée l'ajoute) ; un familier sans classe a `k: ''` et `compSugg()` doit rester vide pour un joueur sans classe ; dans une voix, une phrase ne peut pas se répéter dans le même moment, même entre deux stades (`[set 1]` et `[set]`).
- Duel : `Garde.duelRun({level, seed, meEvery})` simule un duel entier. Un changement de `eco`, de `SEND`, de `WAVE_MAX` ou d'un effet de niveau (`lvp`) se juge sur 60 graines par niveau (0, 2, 4, 6, 8, 10) : sur 10 ou 24, le hasard fait bouger le résultat de 10 à 15 points sans que rien ait changé. Tout gain d'Éclats du rival doit passer par `st.eco`, sinon son niveau ne veut plus rien dire. Pièges : `drawRival` échange `st` et `geo` (toute fonction de dessin qui garde `geo` dans une variable avant l'échange dessine au mauvais endroit) ; `.gd button { font: inherit }` pèse plus qu'une classe seule (un nouveau bouton qui règle sa police s'écrit `.gd .gd-x`) ; pas de `ctx.filter` (absent sur de vieux iPhone) : une teinte se peint une fois dans un canevas à part ; un texte dessiné sur le canevas se coupe avec `wrapTx`, sinon il sort à 360 px.
- Le canevas suit sa taille par `ResizeObserver` : la barre du bas grandit quand ses images arrivent, et un plateau calculé trop tôt dépassait en bas.
- Jamais le nom d'un autre jeu dans les textes ; les images viennent toutes du dépôt.

