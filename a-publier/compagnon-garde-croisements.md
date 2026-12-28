type: correctif
fr: Garde du Refuge : quand deux pouvoirs se croisent, c’est le familier que tu tiens qui décide. Le Rouillard glissé sur un Mousselin change bien de place avec lui, et le Mange-Rouille mange.
en: Guarding the Refuge: when two powers meet, the familiar you are holding decides. Dragging Rustling onto a familiar that merges with anyone now swaps places, and Rusteater eats.
journal: Garde.drop(st, a, b) dans garde-engine.js choisit l'action au lâcher (swap, eat, merge) selon le familier tenu ; garde-ui.js up() passe par lui (avant : fusion, puis manger, puis échange, dans cet ordre fixe ; un Rouillard glissé sur un Lutin se faisait copier). Test « pouvoirs qui se croisent » et glisser Rouillard sur Lutin dans garde-browser.
