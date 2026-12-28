type: nouveau
fr: La Garde du Refuge (mode test) : tu peux maintenant affronter un rival. Son plateau est en haut, le tien en bas : chaque monstre que tu bats repart chez lui, et les siens arrivent chez toi en rouge. Le premier Refuge qui tombe a perdu.
fr: Le rival est un robot pour l'instant. Si tu gagnes, le suivant est plus fort (11 niveaux, du Mannequin de paille au Gardien sans pareil) ; si tu perds, il redescend d'un cran. « Défendre seul » reste là.
fr: Le texte qui annonce un boss tient maintenant dans l'écran, même sur un petit téléphone.
en: Guarding the Refuge (test mode): you can now face a rival. Their board is at the top, yours at the bottom: every monster you beat goes over to them, and theirs come to you in red. The first Refuge to fall loses.
en: The rival is a bot for now. Win and the next one is stronger (11 levels, from the Straw dummy to the Peerless warden); lose and it drops one step. "Defend alone" is still there.
en: The text that announces a boss now fits the screen, even on a small phone.
journal: Garde du Refuge, duel contre un rival robot. garde-engine.js : duel, duelStep, duelSend, duelRun, KIND.x, st.hold, st.eco. garde-ui.js : play(true), rivalSet, RIVAL, geoB, drawRival, paintBoard, sentImg, wrapTx, feuille de fin de duel ; localStorage runelift-garde.duel = {lv, w, l}. Tests : tests/garde.test.js (duel), tests/garde-browser.js (duel, victoire, défaite, niveau gardé). Réglage sur 24 graines par niveau, voir la fiche compagnon.
