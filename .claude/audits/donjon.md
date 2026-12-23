# Audit : Donjon (Puits des Runes)

Le Puits des Runes : duel aux cartes, Runes, boutique, boss.
Comment c'est fait : `.claude/domaines/donjon.md`.

## Fragile (à lire avant de toucher)
- `rf-engine.js` est pur : aucune règle dans l'écran, sinon le robot de mesure ne voit plus la vraie difficulté.
- Toute modification d'équilibre se mesure avec `RF.botRun` avant d'être publiée.
- Une run en cours a un numéro de format (`v: 4`) : changer sa forme sans l'augmenter casse les runs commencées.
- Aucun nom ni couleur de Balatro.

## Si ça casse
| Signe | Où regarder | Quoi faire |
|---|---|---|
| Run bloquée | `localStorage` `runelift-rf`, `RFUI.open` | Abandonner la run rend l'écran ; `tests/rf-browser.js` |
| Encaisser grisé après une victoire | `rf-ui.js` `winHtml`, `tally`, `enterWin` (bouton et lignes suivent `tallyOn` ; tout redessin pendant le décompte, comme `picFail` → `upd`, doit garder l'écran jouable) | `tests/puits-encaisser-browser.js` |
| Clé prise sans jouer | `payRun`, `S.rogue` | Journal `runelift-rf-log` |
| Trop facile ou trop dur | `TUNE` | 500 parties du robot, comparer à la fiche |

## Trouvé par les audits
- 22 déc. 2026 (12.289.0) : Récompenses, Clés, reprise de run et raid dans `rf-ui.js` relus ; le moteur `rf-engine.js` par ses 500 parties simulées et 18 runs du robot (`PUITS=1`) : 0 erreur.
- 22 déc. 2026 : analyse automatique du code et ouverture de tous les écrans : rien de cassé.

<!-- mesure -->
## Ce que les tests vérifient (mesuré le 2026-12-22, refaire avec `node scripts/couverture.js`)
410 fonctions sur 444 tournent dans au moins un test d'écran (92 %). Tests à lancer d'abord : `tests/rf-browser.js`, `tests/raid-dice-browser.js`, `tests/tour-browser.js`, `tests/en-scan.js`, `tests/ux-browser.js`.

Jamais lancées par un test d'écran (à vérifier à la main si on y touche, ou écrire le test) :
- `rf-engine.js` : RF, isFace, gemPeek, armCopy, destroy, ripOf, goEndless, move, reroll, special, subsets, botBest, botFight, botShop, botRun
- `rf-ui.js` : RFUI, heroLine, cardDesc, failHtml, doRetreat, armCopyFx, selLog
- `rf-fx.js` : RFFX
- `rogue-ui.js` : RogueUI
- `rogue-sfx.js` : RogueSfx
- `rogue-music.js` : RogueMusic, hz, drum, hiss, schedule, startSynth, state, _loopWindow, _reset
<!-- /mesure -->
