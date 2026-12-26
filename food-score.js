/* Score du jour et note des repas sur 100 (demande du propriétaire, 26 déc. 2026, idée prise dans une appli de nutrition en mode jeu).
   Règles pures : rien ici ne lit S ni la page. L'écran (src/js/nutrition/score-repas.js) traduit les codes en texte.

   Journée (100) : Manger 30 (calories près de l'objectif), Protéines 25, Qualité 20 (fibres 8, sucres et sodium 6, vitamines 6),
   Bouger 25 (activité ou jour de repos prévu 15, pas 10). Aujourd'hui, l'objectif est ramené à la part de la journée déjà passée
   (frac) pour les protéines, les fibres et les pas ; les calories sont comparées à toute la journée (trop peu ne compte qu'une fois
   la journée finie) : manger peu le matin n'est pas une faute. Une valeur inconnue (aucun aliment ne la donne) compte à moitié, jamais à zéro.

   Repas (100) : Protéines 35 (g par 100 kcal), Taille 20 (près de la part du repas), Qualité 25 (Nutri-Score, sinon fibres), Sucres 20. */
(function (G) {
  'use strict';
  const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const n0 = v => (Number.isFinite(+v) ? +v : 0);
  const R = v => Math.round(v);

  /* Part de la journée passée : 0 avant 7 h, 1 à 20 h et après (au moins 0,15 pour que le matin compte un peu) */
  function frac(hour) { return cl((n0(hour) - 7) / 13, .15, 1); }

  /* x = {cnt, k, p, fi, fin, su, sun, na, nan, vit: [0..1], kcal, prot, frac, moved, rest, steps, stepGoal} */
  function day(x) {
    x = x || {}; if (!(n0(x.cnt) > 0)) return null;
    const f = cl(n0(x.frac) || 1, .15, 1), k = n0(x.k), p = n0(x.p), why = [];
    /* Manger (30) */
    let pk;
    if (n0(x.kcal) > 0) {
      const over = k / x.kcal - 1; /* toujours comparé à l'objectif de toute la journée : les repas ne tombent pas à heure fixe */
      if (over > 0) pk = 30 * cl(1 - Math.max(0, over - .1) / .4); /* 10 % de trop : rien perdu ; 50 % de trop : 0 */
      else pk = f < 1 ? 30 : 30 * cl(1 - Math.max(0, -over - .15) / .45); /* trop peu : seulement une fois la journée finie */
      why.push(over > .1 ? {c: 'kover', g: 0, v: R(k - x.kcal)} : -over > .15 && f >= 1 ? {c: 'kunder', g: 0, v: R(x.kcal - k)} : {c: 'kok', g: 1});
    } else { pk = 15; why.push({c: 'nogoal', g: 0}); }
    /* Protéines (25) */
    let pp;
    if (n0(x.prot) > 0) { const r = p / (x.prot * f * .9); pp = 25 * cl(r); why.push(r >= 1 ? {c: 'pok', g: 1} : {c: 'plow', g: 0, v: R(x.prot * f - p)}); }
    else { pp = 25 * cl(p / 100); }
    /* Qualité (20) */
    const fiG = n0(x.kcal) > 0 ? x.kcal / 1000 * 14 : 30;
    let pf = 4; if (n0(x.fin) > 0) { const r = n0(x.fi) / (fiG * f); pf = 8 * cl(r); why.push(r >= .8 ? {c: 'fiok', g: 1} : {c: 'filow', g: 0}); }
    const suMax = n0(x.kcal) > 0 ? x.kcal * .1 / 4 : 50, lim = (v, max) => cl(1 - Math.max(0, v / (max * Math.max(f, .5)) - 1) / .5);
    let pl = 0;
    if (n0(x.sun) > 0) { const s = lim(n0(x.su), suMax); pl += 3 * s; if (s < 1) why.push({c: 'suhi', g: 0}); } else pl += 1.5;
    if (n0(x.nan) > 0) { const s = lim(n0(x.na), 2300); pl += 3 * s; if (s < 1) why.push({c: 'nahi', g: 0}); } else pl += 1.5;
    const vit = (Array.isArray(x.vit) ? x.vit : []).filter(v => Number.isFinite(+v));
    const pv = vit.length >= 2 ? 6 * cl(vit.reduce((a, v) => a + cl(+v), 0) / vit.length / f) : 3;
    if (vit.length >= 2 && pv >= 4.5) why.push({c: 'vitok', g: 1});
    /* Bouger (25) */
    const act = x.moved ? 15 : x.rest ? 15 : 0;
    const sg = n0(x.stepGoal) > 0 ? x.stepGoal : 8000;
    const stp = x.steps != null && Number.isFinite(+x.steps) ? 10 * cl(+x.steps / (sg * f)) : x.moved ? 10 : x.rest ? 5 : 0;
    why.push(x.moved ? {c: 'moved', g: 1} : x.rest ? {c: 'rest', g: 1} : {c: 'still', g: 0});
    if (x.steps != null && +x.steps >= sg) why.push({c: 'steps', g: 1, v: R(+x.steps)});
    const parts = {eat: R(pk), prot: R(pp), qual: R(pf + pl + pv), move: R(act + stp)};
    const tot = cl(parts.eat + parts.prot + parts.qual + parts.move, 0, 100);
    return {tot, parts, max: {eat: 30, prot: 25, qual: 20, move: 25}, grade: grade(tot), why, today: f < 1};
  }

  /* x = {cnt, k, p, fi, fin, su, sun, ns: ['a'..'e'], target} */
  function meal(x) {
    x = x || {}; if (!(n0(x.cnt) > 0) || !(n0(x.k) > 0)) return null;
    const k = n0(x.k), p = n0(x.p), why = [];
    const dens = p / k * 100; /* g de protéines pour 100 kcal */
    const pp = 35 * cl((dens - 1.5) / 5.5); why.push(dens >= 6 ? {c: 'mprot', g: 1, v: R(p)} : dens < 3.5 ? {c: 'mplow', g: 0, v: R(p)} : {c: 'mpmid', g: 1, v: R(p)});
    let ps = 14;
    if (n0(x.target) > 0) { const dv = Math.abs(k / x.target - 1); ps = 20 * cl(1 - Math.max(0, dv - .25) / .75); if (dv > .5) why.push({c: k > x.target ? 'mbig' : 'msmall', g: 0, v: R(x.target)}); }
    let pq = 15; const NS = {a: 1, b: .8, c: .5, d: .25, e: 0}, ns = (Array.isArray(x.ns) ? x.ns : []).filter(g => g in NS);
    if (ns.length) { const a = ns.reduce((s, g) => s + NS[g], 0) / ns.length; pq = 25 * a; why.push(a >= .7 ? {c: 'mnsok', g: 1} : a < .4 ? {c: 'mnslow', g: 0} : {c: 'mnsmid', g: 1}); }
    else if (n0(x.fin) > 0) { const fd = n0(x.fi) / k * 100; pq = 25 * cl(fd / 1.6); if (fd >= 1.4) why.push({c: 'mfib', g: 1}); }
    let pu = 14;
    if (n0(x.sun) > 0) { const sh = n0(x.su) * 4 / k; pu = 20 * cl(1 - Math.max(0, sh - .1) / .25); if (sh > .2) why.push({c: 'msug', g: 0, v: R(n0(x.su))}); }
    const tot = cl(R(pp + ps + pq + pu), 0, 100);
    return {tot, grade: grade(tot), why};
  }

  /* 0 : à améliorer, 1 : correct, 2 : bien, 3 : excellent */
  function grade(t) { return t >= 85 ? 3 : t >= 70 ? 2 : t >= 50 ? 1 : 0; }

  /* Paliers de poids vers l'objectif : 1 kg ou 2 lb chacun. Retourne {n (paliers atteints), all (total), next (reste avant le prochain)} */
  function steps(from, goal, cur, unit) {
    from = n0(from); goal = n0(goal); cur = n0(cur); if (!(from > 0) || !(goal > 0) || !(cur > 0) || from === goal) return null;
    const st = unit === 'lb' ? 2 : 1, dir = goal < from ? -1 : 1, done = (cur - from) * dir, all = Math.max(1, Math.floor(Math.abs(goal - from) / st));
    const n = Math.max(0, Math.min(all, Math.floor(done / st + 1e-9)));
    return {n, all, st, next: n >= all ? 0 : Math.round(((n + 1) * st - done) * 10) / 10, dir};
  }

  const API = {day, meal, grade, frac, steps};
  G.FoodScore = API; if (typeof module !== 'undefined') module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
