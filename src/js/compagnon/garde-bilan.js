/* Garde du Refuge : ce que dit la feuille de fin (31 déc. 2026 : « je ne sais pas pourquoi j'ai perdu »). Un fait mesuré dans CE duel, puis quoi essayer ; jamais un reproche.
   dire(A, B, nom) : A = mon camp, B = le rival, nom(k) = nom d'un familier. Rend {presque: [fr, en] ou null, fait: [fr, en]}. Du plus utile au plus général. Tests : tests/garde.test.js. */
const GardeBilan = (() => {
  function dire(A, B, nom) {
    const pres = B.lives === 1 ? ['Il ne lui restait qu’une vie!', 'Only one life left on their side!'] : null, L = [], c = Garde.cost(A), lib = Garde.free(A).length, s = Math.round(A.shards);
    if (s >= 2.5 * c && s >= 250) L.push([`Il te restait ${s} Éclats. Invoque ou renforce dès que tu le peux.`, `You had ${s} Shards left. Summon or power up as soon as you can.`]);
    if ((A.rl || 0) >= 4) L.push([`Les boss t’ont coûté ${A.rl} rangs. Touche ou fusionne les familiers visés.`, `Bosses cost you ${A.rl} ranks. Tap or merge the targeted familiars.`]);
    if (!(A.hn > 0) && A.wave >= 2) L.push(['Ton héros n’a pas servi. Touche son bouton rond quand il brille.', 'Your hero was never used. Tap the round button when it glows.']);
    if (A.merges < B.merges * 0.7 && B.merges - A.merges >= 6) L.push([`Ton rival a fusionné ${B.merges} fois, toi ${A.merges}. Fusionne plus souvent pour monter en rang.`, `Your rival merged ${B.merges} times, you ${A.merges}. Merge more often to climb ranks.`]);
    const n = st => st.deck.reduce((x, k) => x + Garde.lvOf(st, k) - 1, 0), a = n(A), b = n(B); if (b >= a + 3) L.push([`Ton rival a renforcé ${b} fois, toi ${a}. Mise sur ton meilleur frappeur.`, `Your rival powered up ${b} times, you ${a}. Bet on your best hitter.`]);
    if (lib >= 4) L.push([`${lib} cases étaient vides à la fin. Un plateau plein frappe bien plus fort.`, `${lib} tiles were empty at the end. A full board hits much harder.`]);
    const D = Object.entries(A.dm || {}).filter(([k]) => k !== 'hero').sort((x, y) => y[1] - x[1])[0]; if (D) L.push([`${nom(D[0])} a frappé le plus fort. Nourris ce familier et garde ses copies.`, `${nom(D[0])} hit the hardest. Feed this familiar and keep its copies.`]);
    return {presque: pres, fait: L[0] || ['Essaie un autre groupe : trois frappeurs, deux qui aident.', 'Try another party: three hitters, two helpers.']};
  }
  return {dire};
})();
if (typeof module !== 'undefined') module.exports = GardeBilan;
