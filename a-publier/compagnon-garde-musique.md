type: correctif
fr: La Garde du Refuge (mode test) : la musique joue maintenant pendant la partie, et elle change à l'arrivée d'un boss.
en: Guarding the Refuge (test mode): music now plays during the game, and it changes when a boss arrives.
journal: garde-ui.js : music() appelle RogueMusic.play (calm à l'accueil, fight en partie, boss à la vague de boss) et RogueMusic.stop à la fermeture. Test : tests/garde-browser.js.
