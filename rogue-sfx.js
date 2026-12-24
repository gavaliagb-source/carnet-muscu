/* Donjon roguelite : sons synthétisés (WebAudio), aucun fichier audio.
   On réutilise le moteur de sons de l'appli (ac, osc, nz, hit) : même volume, même réglage « Sons du jeu ».
   Chaque son est court et sec, pensé pour s'enchaîner pendant un combo sans saturer. */
const RogueSfx = (() => {
  const partial = (type, freq, t, dur, peak) => osc(type, freq, freq * .996, t, dur, peak, .002);
  /* Un claquement de dé : clic aigu très court, corps boisé, et un souffle sec. p = hauteur (1 = normal), k = force. Rien ne dure plus de 40 ms. */
  const knock = (t, p = 1, k = 1) => { osc('square', 2300 * p, 1300 * p, t, .012, .16 * k, .0005); osc('triangle', 760 * p, 430 * p, t, .032, .42 * k, .001); nz(t, .014, 'highpass', 4200, 0, 1, .42 * k, .0005); };
  const S_ = {
    /* Impact sourd : un « boum » grave qui descend, un claquement de chair et un petit clic d'attaque. k = force de 0,4 à 1 */
    /* v12.5 : n = rang du coup dans la cascade, le son monte d'un quart de ton à chaque coup (une octave au plus) */
    impact(t, k = .7, n = 0) { const up = Math.pow(2, Math.min(24, n) / 24); osc('sine', 165 * up, 44 * up, t, .2, .95 * k, .003); hit(t, .75 * k); nz(t, .035, 'highpass', 3200 * up, 0, 1, .22 * k, .001); },
    /* Gros coup : plus long, plus bas, avec un souffle de poussière */
    slam(t) { osc('sine', 130, 30, t, .42, 1, .003); osc('triangle', 230, 60, t, .22, .4, .002); hit(t, 1); hit(t + .028, .7); nz(t + .02, .32, 'lowpass', 700, 110, 1, .5, .01); },
    /* Critique : le gros coup, doublé d'un tintement aigu qui reste une demi-seconde */
    crit(t) { S_.slam(t); [0, .06, .12].forEach((d, k) => partial('triangle', 1319 * Math.pow(1.26, k), t + .05 + d, .2, .1)); partial('sine', 1760, t + .03, .55, .13); partial('sine', 2637, t + .05, .42, .08); nz(t, .06, 'highpass', 5000, 0, 1, .3, .001); },
    /* Clang métallique : partiels non harmoniques, comme une lame sur un bouclier */
    clang(t, k = 1) {
      [[523, .5, .2], [1187, .42, .17], [1873, .33, .13], [2794, .26, .1], [3961, .18, .07]].forEach(([f, d, p]) => partial('square', f, t, d, p * k * .55));
      partial('triangle', 311, t, .3, .3 * k); nz(t, .03, 'highpass', 6000, 0, 1, .35 * k, .001); hit(t, .25 * k);
    },
    /* Bouclier gagné : un clang étouffé, plus grave */
    shield(t) { [[392, .28, .2], [884, .2, .12], [1405, .14, .08]].forEach(([f, d, p]) => partial('triangle', f, t, d, p)); nz(t, .02, 'highpass', 4000, 0, 1, .15, .001); },
    /* Pop d'une Rune : il monte d'un ton à chaque Rune de la chaîne (n = rang dans la chaîne) */
    pop(t, n = 0) { const f = 392 * Math.pow(2, Math.min(18, n) * 2 / 12); osc('triangle', f, f * 1.06, t, .085, .34, .002); osc('sine', f * 2, f * 2.02, t, .06, .13, .002); nz(t, .012, 'highpass', 7000, 0, 1, .12, .001); },
    /* Rune multiplicative : même note, avec une octave brillante en plus */
    mult(t, n = 0) { S_.pop(t, n); const f = 392 * Math.pow(2, Math.min(18, n) * 2 / 12); osc('sine', f * 3, f * 3.4, t + .015, .12, .12, .002); },
    /* Puits des Runes (12.244.0) : le total se verrouille, un coup sourd et court */
    lock(t) { osc('sine', 170, 46, t, .24, .85, .003); osc('triangle', 96, 60, t, .16, .4, .002); nz(t, .05, 'lowpass', 900, 0, 1, .3, .001); },
    retrigger(t, n = 0) { const k = Math.min(9, n); S_.pop(t, 9 + k); S_.pop(t + .07, 12 + k); },
    /* Tu encaisses : un coup mat et un grognement grave */
    hurt(t) { osc('sawtooth', 96, 48, t, .24, .32, .004); osc('sine', 140, 50, t, .2, .7, .003); hit(t, .9); },
    bleed(t) { nz(t, .09, 'bandpass', 900, 300, 2, .35, .005); osc('sine', 220, 120, t, .08, .2, .003); },
    heal(t) { [523, 659, 784].forEach((f, k) => partial('sine', f, t + k * .06, .28, .16)); },
    potion(t) { [0, .07, .14, .2].forEach((d, k) => osc('sine', 320 + k * 90, 520 + k * 120, t + d, .07, .22, .004)); nz(t, .25, 'bandpass', 1400, 2600, 3, .08, .02); },
    /* Achat en Boutique : pièces qui tombent, puis un petit « clac » de tiroir */
    buy(t) { [0, .045, .09].forEach((d, k) => partial('sine', 1760 + k * 330, t + d, .12, .16)); partial('triangle', 2637, t + .15, .22, .14); hit(t + .16, .32); nz(t + .16, .03, 'highpass', 4500, 0, 1, .16, .001); },
    /* Relance : trois cartes battues, de plus en plus aiguës */
    /* v12.7.1 : sons de dés secs et présents, jamais deux fois pareils (hauteur et timbre tirés au hasard à chaque dé).
       reroll = les dés secoués et jetés : n claquements serrés. land = un dé qui touche la table, puis son petit rebond. toss = les dés quittent la table. */
    reroll(t, n = 3) { const count = Math.max(2, Math.min(6, (n || 3) + 1)); for (let k = 0; k < count; k++) { const at = t + k * .034 + Math.random() * .012, p = .8 + Math.random() * .5; knock(at, p, 1 - k * .08); } },
    land(t, n = 0, delay = 0) { const at = t + delay, p = (.86 + ((n * 37) % 5) * .07) * (.96 + Math.random() * .08); knock(at, p, .9); osc('sine', 150 * p, 70, at, .07, .5, .002); knock(at + .085 + Math.random() * .02, p * 1.18, .34); },
    toss(t) { nz(t, .09, 'bandpass', 900, 2600, 1.2, .45, .01); for (let k = 0; k < 3; k++) knock(t + .01 + k * .028, 1 + Math.random() * .4, .75); },
    gold(t) { partial('sine', 1568, t, .16, .2); partial('sine', 2093, t + .07, .24, .2); },
    ap(t) { osc('triangle', 660, 990, t, .1, .25, .003); osc('triangle', 990, 1320, t + .08, .14, .22, .003); },
    tick(t) { const p = .94 + Math.random() * .12; osc('square', 1500 * p, 900 * p, t, .018, .2, .001); osc('triangle', 620 * p, 420 * p, t, .03, .3, .001); nz(t, .01, 'highpass', 6000, 0, 1, .28, .0005); },
    drop(t) { const p = .92 + Math.random() * .16; knock(t, .8 * p, .7); osc('sine', 170 * p, 80, t, .06, .45, .002); },
    enemy(t) { osc('sawtooth', 70, 110, t, .16, .22, .02); nz(t, .14, 'lowpass', 300, 600, 1, .25, .02); },
    /* Boss ou Gardien abattu : coup sourd, grondement, puis l'accord de victoire une octave plus bas */
    doom(t) { osc('sine', 110, 28, t, .95, 1, .004); osc('triangle', 170, 40, t, .5, .5, .003); nz(t + .02, .7, 'lowpass', 420, 70, 1, .55, .01); [262, 330, 392, 523].forEach((f, k) => { partial('triangle', f, t + .42 + k * .1, .7, .2); partial('sine', f / 2, t + .42 + k * .1, .6, .12); }); },
    win(t) { [523, 659, 784, 1047].forEach((f, k) => { partial('triangle', f, t + k * .09, .5, .2); partial('sine', f * 2, t + k * .09, .3, .06); }); },
    /* 12.217.0, le Puits des Runes : sons de cartes (papier, pas de dés) et du duel */
    /* une carte qui claque : souffle bref et petit toc ; n fait monter un peu la hauteur (cartes distribuées ou choisies à la suite) */
    card(t, n = 0) { const p = (1 + Math.min(10, n || 0) * .045) * (.95 + Math.random() * .1); nz(t, .028, 'bandpass', 2600 * p, 1500 * p, 1.4, .42, .001); osc('triangle', 420 * p, 250 * p, t, .03, .2, .001); },
    /* des cartes qui glissent sur la table */
    slide(t) { nz(t, .13, 'bandpass', 700, 2600, .9, .3, .02); nz(t + .03, .07, 'highpass', 5200, 0, 1, .07, .01); },
    flip(t) { S_.card(t, 2); S_.card(t + .09, 6); },
    /* × multi : la note du multi, un coup sourd dessous et un éclat dessus */
    xmult(t, n = 0) { S_.mult(t, n); osc('sine', 120, 52, t, .2, .7, .003); const f = 392 * Math.pow(2, Math.min(18, n) * 2 / 12); partial('sine', f * 4, t + .03, .3, .09); nz(t, .04, 'highpass', 6000, 0, 1, .2, .001); },
    /* une pièce : elle monte d'un ton à chaque pièce */
    coin(t, n = 0) { const f = 1320 * Math.pow(2, Math.min(14, n || 0) / 12); partial('sine', f, t, .11, .19); partial('sine', f * 1.5, t + .045, .2, .15); nz(t, .012, 'highpass', 7000, 0, 1, .1, .0005); },
    /* le calcul s'enflamme */
    blaze(t) { nz(t, .5, 'bandpass', 300, 2400, .8, .38, .05); osc('sawtooth', 70, 150, t, .4, .16, .04); },
    burn(t) { nz(t, .38, 'lowpass', 2200, 320, 1, .42, .01); for (let k = 0; k < 4; k++) nz(t + .04 + k * .06 + Math.random() * .03, .02, 'highpass', 3600, 0, 1, .2, .001); },
    zap(t) { osc('sawtooth', 1800, 240, t, .1, .22, .001); osc('square', 2600, 600, t + .03, .07, .1, .001); nz(t, .07, 'highpass', 4500, 0, 1, .28, .001); },
    glass(t) { [2093, 2794, 3520, 4699, 5588].forEach((f, k) => partial('sine', f * (.97 + Math.random() * .06), t + k * .012, .22 + k * .03, .1)); nz(t, .09, 'highpass', 5200, 0, 1, .42, .001); nz(t + .07, .2, 'highpass', 7000, 0, 1, .12, .01); },
    levelup(t) { [523, 659, 784, 1047, 1319].forEach((f, k) => { partial('triangle', f, t + k * .055, .3, .17); partial('sine', f * 2, t + k * .055, .2, .05); }); nz(t + .26, .2, 'highpass', 6000, 0, 1, .07, .02); },
    lose(t) { [392, 330, 262, 196].forEach((f, k) => partial('triangle', f, t + k * .14, .5, .2)); osc('sine', 98, 49, t + .5, .7, .5, .01); },
    /* 12.76.1 : la voix du familier à la fin d'une descente : une syllabe très courte, p = hauteur (chaque personnage a la sienne, et elle bouge un peu à chaque syllabe) */
    /* 12.208.0 : w = timbre propre à chaque familier, même style court : 0 pépiement, 1 métal, 2 souffle, 3 pierre, 4 crépitement (braise, suie), 5 doux, 6 mou */
    talk(t, p = 1, w = 0) {
      if (w === 1) { osc('square', 300 * p, 262 * p, t, .045, .1, .002); osc('triangle', 600 * p, 540 * p, t, .05, .2, .002); return; }
      if (w === 2) { osc('sine', 720 * p, 640 * p, t, .07, .2, .006); nz(t, .03, 'highpass', 5200, 0, 1, .05, .004); return; }
      if (w === 3) { osc('triangle', 250 * p, 205 * p, t, .07, .34, .003); nz(t, .02, 'lowpass', 900, 300, 1, .12, .001); return; }
      if (w === 4) { osc('triangle', 430 * p, 380 * p, t, .05, .24, .003); nz(t, .012, 'highpass', 4800, 0, 1, .1, .0008); return; }
      if (w === 5) { osc('sine', 360 * p, 320 * p, t, .09, .3, .01); osc('sine', 720 * p, 650 * p, t, .06, .05, .01); return; }
      if (w === 6) { osc('sine', 300 * p, 520 * p, t, .065, .28, .004); return; }
      osc('triangle', 430 * p, 390 * p, t, .055, .26, .003); osc('sine', 860 * p, 760 * p, t, .04, .07, .002);
    }
  };
  function play(name, arg, arg2) {
    try { if (!sfxOn() || !S_[name]) return; const c = ac(); S_[name](c.currentTime + .012, arg, arg2);
      /* v12.7 : la musique s'efface un court instant sous chaque effet, pour qu'il ressorte nettement */
      if (name !== 'talk') try { RogueMusic.duck(name === 'land' ? arg2 : 0); } catch (e) {} } catch (e) {}
  }
  return {play, names: Object.keys(S_)};
})();

if (typeof module !== 'undefined') module.exports = RogueSfx;
