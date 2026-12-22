function hunter(me) { // niveau, rang, XP : recalculé seulement quand les données changent (sauvegarde), pas à chaque affichage
  const cur = !me || (medMemo && me === medMemo.v), k = cur ? medKey() + '|' + DV : '';
  if (cur && huMemo && huMemo.k === k) return huMemo.v;
  const v = hunter0(me || medalsEarned()); if (cur) huMemo = {k, v}; return v;
}
function hunter0(me) {
  const st = me.st, nm = Object.keys(me.got).filter(k => !/^lvl/.test(k)).length;
  let xp = Math.round(st.n * 100 + st.sets * 5 + st.pr * 40 + xpOld(me.got) + (typeof xpBonus === 'function' ? xpBonus() : 0));
  const PR = S.prestige || [], pOff = PR.reduce((a, x) => a + (+x.xp || 0), 0), p = PR.length, raw = xp;
  const peak = Math.floor(Math.sqrt(Math.max(0, raw) / 60)) + 1; // plus haut niveau jamais atteint (garde les cosmétiques après un Prestige)
  xp = raw; const lvl = Math.floor(Math.sqrt(Math.max(0, xp) / 60)) + 1; /* 12.53.0 : plus de Prestige, le niveau monte sans fin */
  const r = HRANKS.filter(x => lvl >= x[0]).pop(), nx = HRANKS.find(x => x[0] > lvl);
  const p2 = Math.max(p, lvl >= 100 ? 1 + Math.floor((lvl - 100) / 50) : 0); /* paliers cosmétiques : 100, 150, 200… */
  return {xp, raw, peak, p: p2, lvl, rk: r[1], title: T(r[2][0], r[2][1]), col: RKC[r[1]], cur: xp - xpAt(lvl), need: xpAt(lvl + 1) - xpAt(lvl), nextRank: nx ? {lvl: nx[0], rk: nx[1]} : null, st, nm};
}
const rkBadge = (rk, cls = 'mrk') => `<span class="${cls}" style="--rc:${RKC[rk] || '#9aa3ad'}">${esc(rk)}</span>`;
/* Rang du héros : un chiffre romain dans le badge, le titre (Recrue… Légende) dans le texte */
const HRK_N = {E: 'I', D: 'II', C: 'III', B: 'IV', A: 'V', S: 'VI', 'S+': 'VII', M: 'VIII'};
const rkBadgeH = (rk, cls = 'mrk') => { const n = HRK_N[rk] || rk || ''; return `<span class="${cls} hrn${n.length > 2 ? ' hrn3' : ''}" style="--rc:${RKC[rk] || '#9aa3ad'}" title="${esc(huTitle(rk))}">${esc(n)}</span>`; };
