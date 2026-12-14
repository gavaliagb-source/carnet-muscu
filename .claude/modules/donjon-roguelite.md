# Donjon

Depuis la 12.102.0, le Donjon est l'Arène : tout est décrit dans `.claude/modules/arene.md`.

L'ancien Donjon roguelite (carte à chemins, boutique, événements, sac de dés, sbires, Compétence de classe, 103 Runes, Reliques, Potions, Arcanes, Chartes) a été retiré d'un coup sur décision du propriétaire le 2026-12-14 : fichiers `rogue-engine.js`, `rogue-dice.js`, `rogue-runes.js`, `rogue-map.js`, `rogue-log.js`, leurs tests (`rogue-*.test.js`, `rogue-browser.js`) et les simulateurs `scripts/rogue-sim.js` et `rogue-gauntlet.js`. L'historique git les garde (dernier commit avec l'ancien jeu : 12.100.0).

Restent de cette époque :
- `rogue-ui.js` : réduit au lien avec l'appli (`RogueUI` : Clés dans `S.rogue`, `_sheet`, `status`, `summary`, `open`, `dailyPub`).
- `rogue-sfx.js`, `rogue-music.js` : sons et musiques, utilisés par l'Arène.
- `assets/dungeon/` : ennemis, décors et faces encore utilisés ; les anciennes images (96 `rune_*.webp`, événements, reliques, potions, arcanes, chartes, cartes de biome) ne sont plus appelées et peuvent être supprimées à la passe poids.
