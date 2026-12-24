/* ===================== Prédiction ===================== */
function predict(pts) { // régression linéaire sur les 90 derniers jours
  const now = Date.now(), P = pts.map(p => ({t: (+new Date(p.d) - now) / 864e5, v: +p.v})).filter(p => p.t > -90 && p.v > 0);
  if (P.length < 4 || P[P.length - 1].t - P[0].t < 14) return null;
  const n = P.length, mt = P.reduce((a, p) => a + p.t, 0) / n, mv = P.reduce((a, p) => a + p.v, 0) / n;
  const sxx = P.reduce((a, p) => a + (p.t - mt) ** 2, 0); if (!sxx) return null;
  const slope = P.reduce((a, p) => a + (p.t - mt) * (p.v - mv), 0) / sxx, v0 = mv - slope * mt;
  const span = P[P.length - 1].t - P[0].t, h = Math.round(Math.min(56, Math.max(14, span)) / 7) * 7; // on ne prédit pas plus loin que l'historique disponible
  return {slope, v0, h, at: d => v0 + slope * d};
}
const fmtDay = d => new Date(Date.now() + d * 864e5).toLocaleDateString(LOC(), {day: 'numeric', month: 'short'});
function predictHtml(pts, kind) {
  const p = predict(pts); if (!p) return pts.length ? `<p class="muted small" style="margin:8px 0 0">📈 ${T('La prédiction apparaîtra après 4 séances sur au moins 2 semaines.', 'The prediction will appear after 4 sessions over at least 2 weeks.')}</p>` : '';
  const u = kind === 'reps' ? ' reps' : kind === 'pct' ? ' %' : kind === 'cm' ? ' ' + MU() : ' ' + U();
  const r = v => (kind === 'pct' || kind === 'cm' ? dec1(v) : Math.round(v)) + u, wk = p.slope * 7, H = p.h, inW = T(`dans ${H / 7} semaines`, `in ${H / 7} weeks`);
  if (kind === 'body' || kind === 'pct' || kind === 'cm') {
    if (Math.abs(wk) < (kind === 'body' ? .1 : .05)) return `<p class="small" style="margin:8px 0 0">📈 ${T('Tendance : stable ces 3 derniers mois.', 'Trend: steady over the last 3 months.')}</p>`;
    return `<p class="small" style="margin:8px 0 0">📈 ${T('Tendance', 'Trend')}${CLN()} <b>${wk > 0 ? '+' : '−'}${r(Math.abs(wk))}</b> / ${T('sem.', 'wk')} → ${T('environ', 'about')} <b>${r(p.at(H))}</b> ${inW} (${fmtDay(H)}).</p>`;
  }
  if (p.slope <= 0) return `<p class="small" style="margin:8px 0 0">📈 ${T('Pas de hausse ces 3 derniers mois. Essaie d\'ajouter une répétition ou un peu de poids à la prochaine séance.', 'No increase over the last 3 months. Try adding a rep or a bit of weight next session.')}</p>`;
  const best = Math.max(...pts.map(x => +x.v)), stp = kind === 'reps' ? 5 : U() === 'kg' ? 10 : 25, goal = Math.floor(Math.max(best, p.at(0)) / stp + 1) * stp, dG = (goal - p.v0) / p.slope;
  return `<p class="small" style="margin:8px 0 0">📈 ${T('À ce rythme', 'At this pace')}${CLN()} <b>${r(p.at(H))}</b> ${inW} (${fmtDay(H)})${dG > 0 && dG < 365 ? `. ${T('Prochain cap', 'Next milestone')}${CLN()} <b>${r(goal)}</b> ${T('vers le', 'around')} <b>${fmtDay(dG)}</b>` : ''}</p>`;
}
function projPts(pts) { const p = predict(pts); return p && pts.length ? [{d: new Date(Date.now() + p.h * 864e5).toISOString(), v: p.at(p.h)}] : []; }
