# Carte des liens de l'ancien raid (2026-12-12, version 12.56.1)

Préparée pour la passe fiabilité (étape 6 du plan revu). Le propriétaire avait demandé cette carte **avant** tout retrait de code. Rien n'a été retiré.

## Fichiers et ce qui s'en sert encore
| Fichier | Lignes | Encore utilisé par | Peut-on le retirer ? |
|---|---|---|---|
| `raid-engine.js` | 112 | `RaidEngine.lootThreshold` : butin et classement de l'ancien raid (`index.html`, `raLoot` et l'écran de l'ancien raid) | Oui, avec `raLoot` et l'ancien écran (déjà neutralisés : `raidContext` nul) |
| `raid-tactics.js` | 412 | `RaidTactics.actionTerms` : aperçu d'une attaque de l'ancien raid | Oui, avec l'ancien écran |
| `raid-beta.js` | 679 | `raidBetaWatch`, `raidBetaKey`, `raidBetaStored`, `raidBetaSnapshot`, `raidBetaContext` (`index.html`, `guild.js`) ; test `raid-beta-browser` | Oui, après avoir retiré ses appels dans `guild.js` et le test |
| `raid-talents.js` | 63 | **`ctOpts` → `RaidTalents.choices`** : les talents de classe du grimoire (page Classe) | **Non** : c'est la source des talents de classe. À renommer plutôt (ex. `class-talents.js`) |
| `raid-familiars.js` | 128 | `RaidFamiliars.items` / `hasItem` (marchand, sac, coffres), `rollChest` (coffre de séance), `craft` (potions de l'Alchimiste), `species` et `profile` (fiche du familier : élément, lien) | **Non** pour l'instant : il porte les objets, les potions et les données d'espèce. À scinder : données familiers et objets d'un côté, pouvoirs de raid de l'autre |

## Ordre proposé pour le retrait
1. Retirer l'ancien écran du raid et `raLoot` (`index.html`, autour de « raidCard » et « raLoot »), puis `raid-engine.js` et `raid-tactics.js`.
2. Retirer `raid-beta.js`, ses appels dans `guild.js` (`raidBetaContext`, `raidBetaSnapshot`, `raidBetaStored`) et le test `raid-beta-browser` (remplacé par `raid-dice-browser`).
3. Renommer `raid-talents.js` en fichier de talents de classe.
4. Scinder `raid-familiars.js` (objets et potions d'un côté, pouvoirs de raid retirés).
5. À chaque étape : `sw.js` (`FILES`), les `<script src>`, `scripts/check_syntax.py`, `.github/workflows/verif.yml` et toute la suite de tests.

Gain attendu : environ 1 200 lignes de moins et 3 fichiers de moins à charger.
