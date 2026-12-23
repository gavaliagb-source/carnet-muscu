type: nouveau
fr: 12 nouvelles victoires plein écran à la fin de ta séance : l'écran qui gèle puis éclate, le trou noir qui avale tout, le mur de flammes et plus encore. Tu gagnes chaque victoire avec l'anneau du même nom.
en: 12 new full-screen victories at the end of your workout: a screen that freezes then shatters, a black hole that swallows everything, a wall of flames and more. You earn each victory along with the ring of the same name.
fr: Dans l'Armurerie, touche une victoire pour la voir en grand, même si tu ne l'as pas encore gagnée. L'Or des anciennes victoires achetées est rendu.
en: In the Armory, tap a victory to see it full screen, even before you earn it. Gold spent on the old victories is refunded.
journal: `src/js/social/victoires.js` (`VI_FX`, `viPlay`, `viDraw`, `viWarm`, `viTh`, `viMove`), `confetti(true)` = victoire équipée (fin de séance, étirements, intervalles, essai), `confetti()` = confettis simples ; 14 vieilles victoires retirées de `confetti` (seance.js), `COS.cele` = `FRAMES`, `dragon:20` et `mimic:12` remboursés par `rgRefund`, ensembles Dragon, Mimique et Grand Maître mis à jour, vignettes `vic/`. Test `victoires-browser.js`.
