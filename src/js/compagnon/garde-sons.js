/* Garde du Refuge : les sons du combat (31 déc. 2026). Enregistré avant : 113 fois la même pièce en 50 secondes, et aucun son d'attaque.
   Tout est synthétisé avec les outils de sons.js (osc, nz, hit). Règles : un coup de familier se sent plus qu'il ne s'entend, chaque matière a sa voix, rien ne se répète à la même hauteur,
   et ce qui compte (fusion, boss, vie perdue) passe toujours par-dessus. La musique ne baisse que pour ce qui compte. */
const GardeSons = (() => {
  /* plus fort que les sons bruts : mesuré trop bas sous la musique (écoute à l'aveugle, 31 déc. 2026) */
  const V = 1.5, W = typeof window === 'object' ? window : {}, fort = p => Math.min(1.25, p * V), osc = (y, a, b, t, d, p, at) => W.osc(y, a, b, t, d, fort(p), at), nz = (t, d, y, a, b, q, p, at) => W.nz(t, d, y, a, b, q, fort(p), at), hit = (t, k) => W.hit(t, k);
  const G5 = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.7, 1318.5, 1568, 1760, 2093], R = Math.random, j = (v, a = 0.08) => v * (1 + (R() * 2 - 1) * a);
  /* la matière de chaque attaque ; c = force déjà douce */
  const M = {
    feu: (t, p, c) => { nz(t, .1, 'bandpass', 700 * p, 1900 * p, 1, .16 * c, .012); osc('sine', 210 * p, 90 * p, t, .08, .12 * c); },
    glace: (t, p, c) => { osc('sine', 2300 * p, 1700 * p, t, .07, .045 * c, .002); osc('triangle', 1500 * p, 1300 * p, t + .02, .06, .03 * c, .002); },
    eau: (t, p, c) => { osc('sine', 420 * p, 860 * p, t, .055, .11 * c, .004); nz(t, .05, 'bandpass', 1300, 700, 1.5, .06 * c); },
    lumiere: (t, p, c) => { osc('sine', 1180 * p, 1480 * p, t, .09, .05 * c, .003); osc('sine', 1770 * p, 0, t + .015, .07, .025 * c, .003); },
    vent: (t, p, c) => nz(t, .13, 'bandpass', 900 * p, 2400 * p, 1.4, .13 * c, .035),
    metal: (t, p, c) => { osc('triangle', 720 * p, 640 * p, t, .06, .09 * c, .001); osc('square', 1430 * p, 1330 * p, t, .03, .016 * c, .001); osc('sine', 150 * p, 70, t, .07, .2 * c, .002); },
    mou: (t, p, c) => { osc('sine', 250 * p, 420 * p, t, .06, .15 * c, .005); nz(t + .01, .04, 'lowpass', 800, 300, 1, .1 * c); },
    ombre: (t, p, c) => { osc('triangle', 330 * p, 165 * p, t, .1, .12 * c, .006); nz(t, .06, 'lowpass', 600, 200, 1, .07 * c); },
    bois: (t, p, c) => { osc('triangle', 440 * p, 260 * p, t, .045, .14 * c, .001); nz(t, .02, 'bandpass', 1700, 0, 2, .09 * c, .001); },
    corde: (t, p, c) => { osc('triangle', 660 * p, 655 * p, t, .16, .07 * c, .002); osc('sine', 1320 * p, 0, t, .1, .025 * c, .002); }
  };
  const VOIX = {etoiles: 'lumiere', feu: 'feu', choc: 'metal', glace: 'glace', braise: 'feu', venin: 'mou', spores: 'mou', vague: 'eau', or: 'lumiere', cendre: 'vent', scie: 'metal', feuilles: 'bois', acide: 'mou', poudre: 'glace', the: 'eau', vitrail: 'glace', laine: 'mou', cire: 'feu', encre: 'ombre', temps: 'corde', lumiere: 'lumiere', tambour: 'bois', sable: 'vent', vent: 'vent', eau: 'eau', miettes: 'bois', sceau: 'ombre', miel: 'mou', enclume: 'metal', harpe: 'corde', potion: 'ombre', miroir: 'glace', cristal: 'glace', peinture: 'mou'};
  let der = {}, serie = 0, serieT = 0;
  const pret = (k, ms) => { const n = performance.now(); if (n - (der[k] || -9e9) < ms) return false; der[k] = n; return true; };
  const jouer = (f, baisse) => { try { if (!sfxOn()) return; f(ac().currentTime + .012); if (baisse) try { RogueMusic.duck(0); } catch (e) {} } catch (e) {} };
  const S_ = {
    /* un coup qui part ; rk = son rang : plus haut = plus grave et un peu plus fort */
    coup(k, rk) { if (!pret('coup', 85) || !pret('c' + k, 190)) return; const T = GardeTirs.T[k], v = M[VOIX[T && T.h] || 'bois']; jouer(t => v(t, j(1.12 - 0.05 * (rk || 1), .07), 0.6 + 0.08 * (rk || 1))); },
    /* un petit monstre tombe : un « poc » ; à la file, la hauteur monte marche par marche */
    mort() { if (!pret('mort', 75)) return; const n = performance.now(); serie = n - serieT < 420 ? Math.min(7, serie + 1) : 0; serieT = n; jouer(t => { const f = G5[serie] * .5; osc('sine', f * 1.9, f * .7, t, .1, .2, .002); nz(t + .02, .07, 'bandpass', 1000, 420, 1, .09, .004); }); },
    elite() { jouer(t => { osc('sine', 190, 48, t, .26, .75, .002); hit(t, .4); [0, .06, .12, .18].forEach((d, i) => osc('triangle', G5[4 + i], 0, t + .07 + d, .13, .09, .002)); }, 1); },
    /* invoquer : ça tombe, ça se pose */
    tombe() { if (!pret('tombe', 60)) return; jouer(t => { osc('sine', j(170, .1), 62, t, .1, .42, .002); nz(t, .07, 'lowpass', 1400, 300, 1, .2, .002); }); },
    appel() { jouer(t => { nz(t, .16, 'bandpass', 2600, 800, 1.6, .16, .03); osc('sine', 1046, 523, t, .15, .09, .01); }); },
    /* fusion : le glissement, l'éclat, puis l'accord ; il monte et grandit avec le rang */
    fusion(rk, loin) { if (!pret('fus' + (loin ? 1 : 0), 90)) return; const c = loin ? .22 : 1; jouer(t => { if (!loin) nz(t, .1, 'bandpass', 700, 3400, 1.3, .24, .05); const h = t + (loin ? .13 : .05), b = Math.min(6, rk - 1); osc('sine', 150 + 8 * rk, 52, h, .16 + .03 * rk, (.4 + .07 * rk) * c, .002);
      [0, 2, 4].forEach((d, i) => { osc('triangle', G5[Math.min(10, b + d)], 0, h + i * .045, .2 + .04 * rk, .13 * c, .002); osc('sine', G5[Math.min(10, b + d)] * 2, 0, h + i * .045, .14, .035 * c, .002); });
      if (rk >= 4 && !loin) { hit(h, .5); osc('triangle', G5[Math.min(10, b + 5)], 0, h + .14, .42, .13, .003); nz(h + .05, .4, 'highpass', 5200, 0, .6, .06, .05); } if (rk >= 5 && !loin) [0, 2, 4, 6].forEach((d, i) => osc('sine', G5[Math.min(10, 2 + d)] * 2, 0, h + .22 + i * .05, .28, .06, .003)); }, !loin); },
    elan() { if (!pret('elan', 200)) return; jouer(t => { osc('triangle', 523, 784, t + .16, .09, .08, .01); osc('triangle', 784, 1175, t + .24, .1, .07, .01); }); },
    /* Tictac arrête le temps : deux battements d'horloge qui ralentissent */
    temps() { jouer(t => { [[0, 1568], [.09, 1175], [.22, 784]].forEach(([d, f]) => { osc('triangle', f, f * .98, t + d, .06, .08, .001); nz(t + d, .012, 'highpass', 4000, 0, 1, .05, .001); }); }); },
    /* une poignée d'Éclats prise au boss */
    butin() { if (!pret('butin', 240)) return; jouer(t => { const i = 5 + Math.floor(R() * 3); osc('sine', G5[i] * 1.5, 0, t, .08, .08, .002); osc('sine', G5[i] * 2, 0, t + .05, .12, .07, .002); }); },
    vie(moi) { jouer(t => { if (moi) { osc('sine', 120, 34, t, .5, .95, .002); hit(t, .8); osc('sawtooth', 220, 104, t + .04, .34, .13, .01); osc('sawtooth', 233, 110, t + .04, .34, .1, .01); } else { osc('sine', 150, 60, t, .16, .3, .002); [0, .08].forEach((d, i) => osc('triangle', G5[5 + i * 2], 0, t + d, .15, .1, .003)); } }, 1); },
    heros() { jouer(t => { nz(t, .28, 'bandpass', 300, 3800, 1, .42, .16); osc('sawtooth', 65, 190, t, .26, .12, .2); const h = t + .26; osc('sine', 130, 32, h, .55, 1, .002); hit(h, .9); [0, 2, 4, 5].forEach((d, i) => osc('triangle', G5[d + 1], 0, h + i * .03, .5, .12, .003)); }, 1); },
    /* les cinq dernières secondes d'une vague : un battement qui monte */
    fin(n) { jouer(t => { osc('sine', 110, 62, t, .1, .4, .002); osc('triangle', n <= 1 ? 1175 : 880, 0, t, .06, .1, .002); if (n <= 2) osc('triangle', n <= 1 ? 1175 : 880, 0, t + .13, .06, .08, .002); }); },
    /* danger : un monstre arrive à ma porte */
    danger() { if (!pret('danger', 1800)) return; jouer(t => { [0, .16].forEach(d => { osc('triangle', 988, 932, t + d, .1, .17, .004); osc('sine', 494, 466, t + d, .1, .14, .004); }); }, 1); },
    renforce() { jouer(t => { [0, 2, 4, 7].forEach((d, i) => osc('triangle', G5[d], 0, t + i * .05, .16, .12, .002)); hit(t, .25); osc('sine', 180, 90, t, .12, .35, .002); }, 1); }
  };
  return {...S_, VOIX, M};
})();
if (typeof module !== 'undefined') module.exports = GardeSons;
