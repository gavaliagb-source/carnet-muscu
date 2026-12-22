# Audit : Familier

Le familier : œuf, éveil, affection, voix, animation.
Comment c'est fait : `.claude/domaines/compagnon.md`.

## Fragile (à lire avant de toucher)
- `S.familiars` garde l'XP et l'éveil, `S.comp` garde l'espèce, le nom et les cœurs : ne pas mélanger.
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
