type: correctif
fr: Aliments et restos partagés : une fiche est retirée pour tout le monde quand deux joueurs la signalent. Si tu la signales, tu ne la vois plus tout de suite.
en: Shared foods and restaurants: an entry is removed for everyone once two players report it. If you report it, you stop seeing it right away.
fr: Recherche dans les aliments partagés : un mot déjà cherché ne se recharge plus pendant 24 heures.
en: Shared food search: a word you already searched is not reloaded for 24 hours.
journal: Audit du 25 déc. 2026 (S7, P7). `food.js` : `SH_RP_HIDE`, `shHidden` (2 signalements, ou le mien), `fdShPut` et `restoShPut` gardent `rp` si les valeurs ne changent pas, `shSite` (source d'un resto), mémoire de 24 h des recherches (`shqGet`, `shqSet`, `shqClear`, `rl-fdq`, `rl-rsq`). Règles (étape 1, sur main avant cette version) : `perOk`, `words10`, `nutr`, suppression et remise à zéro par la modération, 20 signalements au plus. Étape 2 dans la branche de règles en attente : les signalements ne se vident que si les valeurs changent. Tests : `tests/audit-browser.js` étape 14, `tests/food-browser.js`, `tests/rules-emulator.mjs` (bloc des aliments).
