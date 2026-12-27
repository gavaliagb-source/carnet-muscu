/* ===================== Calendrier de planning dans Jour (choix du propriétaire, 25 déc. 2026) =====================
   Bande de la semaine en haut de Jour (flèches pour changer de semaine) + « Voir le mois » (grille) ; toucher un jour = ce qui est prévu, fait, la pesée, l'objectif.
   Prévu : le programme du coach s'il y en a un (pgDay, programme-objectif.js), sinon l'horaire habituel (weekPlan pour la semaine en cours, S.schedule / S.cycle,
   S.plan pour étirements, cardio, méditation). Fait : S.history (muscu, Cardio), S.stretchLog, S.medLog. Pesées : bodySeries('w'). Objectif : S.coachProg.g.d ou S.settings.wGoal.d.
   Préfixe jc (calOff, calMode… appartiennent au calendrier de l'historique). */
let jcOff = 0, jcYM = null;
const JC_K = {mu: ['dumbbell', 'Musculation', 'Lifting'], cd: ['heartp', 'Cardio', 'Cardio'], st: ['yoga', 'Étirements', 'Stretching'], med: ['moon', 'Méditation', 'Meditation']};
const jcDate = dk => new Date(dk + 'T12:00:00');
/* Rotations : la vraie séance de chaque jour à venir (un an au plus). Gardée une demi-seconde : la grille du mois demande 42 jours d'un coup. */
let jcCyc = {t: 0, s: null};
function jcCycMu(d) {
  if (!jcCyc.s || Date.now() - jcCyc.t > 500) { jcCyc = {t: Date.now(), s: new Map(cycSeq(371).map(x => [dkey(x.d), x.r || null]))}; }
  return jcCyc.s.get(dkey(d)) || null;
}
/* Étirements, cardio, méditation en rotation : on avance d'un rang par jour actif à partir d'aujourd'hui (même règle que plToday) */
function jcCycPl(k, d) {
  const p = S.plan[k], ord = p.order.filter(id => plItems(k).some(x => x.id === id)), t = new Date(); t.setHours(12, 0, 0, 0); if (!ord.length || !p.days[dayIdx(d)]) return '';
  const n = Math.round((d - t) / 864e5), fait = p.dd === dkey(t); if (n < 0 || n > 371) return ''; if (!n && fait) return p.did;
  let r = p.i || 0; for (let i = fait ? 1 : 0; i < n; i++) { const x = new Date(t); x.setDate(t.getDate() + i); if (p.days[dayIdx(x)]) r++; }
  return ord[r % ord.length];
}
/* Ce qui est prévu un jour : [{k, n, l, id, cyc}] (cyc = vient d'une rotation, donc se décale si un jour est sauté) */
function jcPlan(dk) {
  const d = jcDate(dk), di = dayIdx(d), today = dkey(new Date()), out = [];
  let pd = null; try { pd = pgDay(d); } catch (e) {}
  const pt = (() => { try { return progOn().t || ''; } catch (e) { return ''; } })();
  if (pd && !(dk < today && pt && dk < pt)) pd.it.forEach(o => out.push({k: o.k, n: o.n, l: o.l, id: o.id, pg: 1})); /* avant le jour où il a été appliqué : rien de « manqué » */
  const has = k => out.some(x => x.k === k), progK = k => { try { return pgHas(k); } catch (e) { return false; } };
  if (!has('mu') && !progK('mu')) {
    const m0 = new Date(); m0.setHours(12, 0, 0, 0); m0.setDate(m0.getDate() - dayIdx(m0)); const wi = Math.round((d - m0) / 864e5);
    if (wi >= 0 && wi < 7) { const p = weekPlan()[wi]; if (p && p.r && p.r.name && !p.past) out.push({k: 'mu', n: p.r.name, l: p.lite, id: p.r.id, cyc: cycleOn() && dk > today}); }
    else if (dk > today) { if (!cycleOn()) { const r = S.routines.find(x => x.id === (S.schedule || [])[di]); if (r) out.push({k: 'mu', n: r.name, id: r.id}); } else { const r = jcCycMu(d); if (r) out.push({k: 'mu', n: r.name, id: r.id, cyc: true}); } }
  }
  if (dk >= today) ['st', 'cd', 'med'].forEach(k => { if (has(k) || progK(k)) return; const p = S.plan && S.plan[k]; if (!p) return;
    if (!p.cyc) { const id = p.week[di]; if (id && plName(k, id)) out.push({k, n: plName(k, id), id}); } else { const id = jcCycPl(k, d); if (id && plName(k, id)) out.push({k, n: plName(k, id), id, cyc: dk > today}); } });
  return out;
}
function jcDone(dk) {
  const out = [], on = x => dkey(x.date) === dk;
  S.history.filter(on).forEach(h => out.push({k: h.routineName === 'Cardio' ? 'cd' : 'mu', n: h.routineName === 'Cardio' ? ((h.exercises || [])[0] || {}).name || 'Cardio' : h.routineName}));
  (S.stretchLog || []).filter(on).forEach(s => out.push({k: 'st', n: s.name || T('Étirements', 'Stretching')}));
  (S.medLog || []).filter(on).forEach(s => out.push({k: 'med', n: s.name || T('Méditation', 'Meditation')}));
  return out;
}
/* Séance faite un jour où rien de cette sorte n'était prévu (choix du propriétaire, 25 déc. 2026) : elle couvre la prochaine séance prévue
   de la même semaine (lundi à dimanche), de préférence la même routine ; s'il n'y en a plus, la dernière manquée avant (rattrapage).
   Horaire fixe et programme du coach seulement : en rotation, l'ordre se décale déjà tout seul. Renvoie {'AAAA-MM-JJ|k': jour où elle a été faite}. */
let jcCovC = {t: 0, m: '', v: null};
function jcCover(dk) {
  const mon = ProgRules.monday(dk), sig = [mon, dkey(new Date()), S.history.length, (S.history[S.history.length - 1] || {}).date, (S.stretchLog || []).length, (S.medLog || []).length, (S.schedule || []).join(), cycleOn(), JSON.stringify(S.plan || {}).length, (S.coachProg || {}).id, (S.coachProg || {}).x].join('|');
  if (jcCovC.m === sig && Date.now() - jcCovC.t < 2000) return jcCovC.v; /* gardé le temps d'un affichage (le mois demande 42 jours), refait dès que l'historique ou l'horaire change */
  const today = dkey(new Date()), prog = k => { try { return !!pgHas(k); } catch (e) { return false; } };
  /* En rotation, rien n'est couvert. On le demande à l'horaire lui-même : avant le 27 déc. 2026 on regardait si un jour à venir de la semaine était « en rotation »,
     et le dimanche il n'y en a plus (la séance du jour s'affichait « faite d'avance », sans bouton Démarrer, sans avoir été faite) */
  const rot = k => !prog(k) && (k === 'mu' ? cycleOn() : !!(S.plan && S.plan[k] && S.plan[k].cyc));
  /* Étirements, cardio, méditation : jcPlan ne liste leur horaire qu'à partir d'aujourd'hui (rien de « manqué » pour eux). Pour savoir si ce qui a été fait un jour passé
     était prévu ce jour-là, on relit donc l'horaire fixe ; sinon les étirements d'hier, faits comme prévu, couvraient ceux d'aujourd'hui */
  const prevu = d => { const pl = jcPlan(d); if (d < today) { const di = dayIdx(jcDate(d)); ['st', 'cd', 'med'].forEach(k => { const p = S.plan && S.plan[k]; if (!p || p.cyc || prog(k) || pl.some(x => x.k === k)) return; const id = (p.week || [])[di]; if (id && plName(k, id)) pl.push({k, n: plName(k, id), id}); }); } return pl; };
  const ds = Array.from({length: 7}, (_, i) => ProgRules.addD(mon, i)), P = ds.map(prevu), D = ds.map(jcDone), out = {};
  ['mu', 'cd', 'st', 'med'].forEach(k => {
    if (rot(k)) return;
    const open = ds.map((_, i) => i).filter(i => P[i].some(x => x.k === k) && !D[i].some(x => x.k === k));
    ds.forEach((_, e) => { if (P[e].some(x => x.k === k) || !open.length) return; D[e].filter(x => x.k === k).forEach(dn => {
      if (!open.length) return; const same = j => P[j].some(x => x.k === k && norm(x.n) === norm(dn.n)), after = open.filter(j => j > e), before = open.filter(j => j < e).reverse();
      const j = after.find(same) ?? after[0] ?? before.find(same) ?? before[0]; if (j == null) return; open.splice(open.indexOf(j), 1); out[ds[j] + '|' + k] = ds[e]; }); });
  });
  jcCovC = {t: Date.now(), m: sig, v: out}; return out;
}
const jcCovOf = (dk, k) => { try { return jcCover(dk)[dk + '|' + k] || ''; } catch (e) { return ''; } };
const jcWDay = dk => jcDate(dk).toLocaleDateString(LOC(), {weekday: 'long'});
const jcWeights = () => { try { const m = {}; bodySeries('w').forEach(x => { m[x.d] = +x.v; }); return m; } catch (e) { return {}; } };
function jcGoal() { const p = (() => { try { return progOn(); } catch (e) { return null; } })(); if (p && p.g && p.g.d) return {d: p.g.d, n: p.n}; const g = S.settings.wGoal; return g && g.d ? {d: g.d, n: T(`Objectif : ${DN(g.v)} ${g.u || U()}`, `Goal: ${DN(g.v)} ${g.u || U()}`)} : null; }
/* Pastilles d'un jour : une par sorte, pleine = faite, contour = prévue, barrée = manquée (jour passé) */
function jcDots(dk, W, G) {
  const pl = jcPlan(dk), dn = jcDone(dk), past = dk < dkey(new Date()), ks = ['mu', 'cd', 'st', 'med'].filter(k => pl.some(x => x.k === k) || dn.some(x => x.k === k));
  const dots = ks.map(k => `<i class="jcd jc-${k} ${dn.some(x => x.k === k) ? 'on' : jcCovOf(dk, k) ? 'cov' : past ? 'miss' : 'plan'}"></i>`).join('');
  return `${dots}${W[dk] != null ? '<i class="jcd jcw"></i>' : ''}${G && G.d === dk ? `<span class="jcg">${ic('trophy', 11)}</span>` : ''}`;
}
function jcStrip() {
  const t = new Date(); t.setHours(12, 0, 0, 0); const m = new Date(t); m.setDate(t.getDate() - dayIdx(t) + jcOff * 7);
  const W = jcWeights(), G = jcGoal(), tk = dkey(t), dn = days();
  const cells = Array.from({length: 7}, (_, i) => { const d = new Date(m); d.setDate(m.getDate() + i); const dk = dkey(d);
    return `<button class="jcc${dk === tk ? ' today' : ''}" data-act="jc-day" data-d="${dk}"><small>${esc(dn[i].slice(0, 1).toUpperCase())}</small><b>${d.getDate()}</b><span class="jcdots">${jcDots(dk, W, G)}</span></button>`; }).join('');
  const p = (() => { try { return progOn(); } catch (e) { return null; } })(), pw = p ? ProgRules.dayOf(p.a, p.w, tk) : null;
  /* 26 déc. 2026 : semaine en cours = une petite légende à la place du titre « Cette semaine » ; autre semaine = sa date */
  const lab = jcOff ? `<b class="small">${m.toLocaleDateString(LOC(), {day: 'numeric', month: 'short'})}</b>` : `<span class="jcmini"><span><i class="jcdl on"></i>${T('fait', 'done')}</span><span><i class="jcdl plan"></i>${T('prévu', 'planned')}</span><span><i class="jcdl miss"></i>${T('manqué', 'missed')}</span></span>`;
  return `<div class="card sh-card jcstrip"><div class="row between" style="align-items:center;margin-bottom:6px"><button class="btn sm ghost" data-act="jc-wk" data-o="-1" aria-label="${T('Semaine d’avant', 'Previous week')}">${ic('chevl', 16)}</button>${lab}<button class="btn sm ghost" data-act="jc-wk" data-o="1" aria-label="${T('Semaine suivante', 'Next week')}">${ic('chevr', 16)}</button></div>
    <div class="jcrow">${cells}</div>
    <div class="row between jcfoot">${p && p.v === 2 ? `<button class="btn sm ghost" data-act="pg-live">${ic('target', 14)} ${esc(p.n)}${pw ? T(` · sem. ${pw.w}/${p.w}`, ` · wk ${pw.w}/${p.w}`) : ''}</button>` : G ? `<span class="small muted">${ic('trophy', 13)} ${esc(G.n)} · ${jcDate(G.d).toLocaleDateString(LOC(), {day: 'numeric', month: 'short'})}</span>` : '<span></span>'}<button class="btn sm ghost" data-act="jc-month">${ic('calendar', 14)} ${T('Voir le mois', 'View month')}</button></div></div>`;
}
function jcMonthHtml() {
  const [y, mo] = jcYM, first = new Date(y, mo, 1, 12), start = new Date(first); start.setDate(1 - dayIdx(first));
  const W = jcWeights(), G = jcGoal(), tk = dkey(new Date()), dn = days();
  const cells = Array.from({length: 42}, (_, i) => { const d = new Date(start); d.setDate(start.getDate() + i); const dk = dkey(d), out = d.getMonth() !== mo;
    return `<button class="jcc${dk === tk ? ' today' : ''}${out ? ' out' : ''}" data-act="jc-day" data-d="${dk}"><b>${d.getDate()}</b><span class="jcdots">${jcDots(dk, W, G)}</span></button>`; }).join('');
  return `<div class="row between" style="align-items:center;margin-bottom:8px"><button class="btn sm" data-act="jc-m" data-o="-1" aria-label="${T('Mois d’avant', 'Previous month')}">${ic('chevl', 16)}</button><b>${esc(first.toLocaleDateString(LOC(), {month: 'long', year: 'numeric'}))}</b><button class="btn sm" data-act="jc-m" data-o="1" aria-label="${T('Mois suivant', 'Next month')}">${ic('chevr', 16)}</button></div>
    <div class="jcgrid jchead">${dn.map(x => `<small>${esc(x.slice(0, 1).toUpperCase())}</small>`).join('')}</div><div class="jcgrid">${cells}</div>
    <div class="jcleg small muted">${['mu', 'cd', 'st', 'med'].map(k => `<span><i class="jcd jc-${k} on"></i>${T(JC_K[k][1], JC_K[k][2])}</span>`).join('')}<span><i class="jcd jcw"></i>${T('Pesée', 'Weigh-in')}</span><span><i class="jcd jc-mu plan"></i>${T('Prévu', 'Planned')}</span><span><i class="jcd jc-mu miss"></i>${T('Manqué', 'Missed')}</span><span><i class="jcd jc-mu cov"></i>${T('Faite un autre jour', 'Done another day')}</span></div>`;
}
function jcMonth() { const t = new Date(); jcYM = jcYM || [t.getFullYear(), t.getMonth()]; modal(`${shHead(T('Calendrier', 'Calendar'))}<div class="sbd" id="jcmbox">${jcMonthHtml()}</div><div class="sft"><button class="btn primary block" data-act="close">OK</button></div>`, {fs: true, id: 'jcmsheet'}); }
/* Contenu d'une séance prévue : [résumé, liste], et l'élément à ouvrir s'il existe encore */
function jcInfo(x) {
  try {
    if (x.k === 'mu') { const r = S.routines.find(y => y.id === x.id) || S.routines.find(y => norm(y.name) === norm(x.n)); if (!r) return null; const n = r.exercises.length, m = estMin(r.exercises); return {id: r.id, a: `${n} ${T(n > 1 ? 'exercices' : 'exercice', n > 1 ? 'exercises' : 'exercise')}${n ? ` · ${T('environ', 'about')} ${m} min` : ''}`, b: r.exercises.map(e => exerciseLabel(e.name)).join(', ')}; }
    if (x.k === 'st') { const r = stAll().find(y => y.id === x.id); if (!r) return null; const n = r.items.length; return {id: r.id, a: `${n} ${T(n > 1 ? 'étirements' : 'étirement', n > 1 ? 'stretches' : 'stretch')} · ${Math.max(1, Math.round(stDur(r) / 60))} min`, b: r.items.map(stName).join(', ')}; }
    if (x.k === 'cd') { const p = (S.cplans || []).find(y => y.id === x.id); return p ? {id: p.id, a: [T('Cardio', 'Cardio'), cdpTotTxt(cdpSteps(p))].filter(Boolean).join(' · '), b: p.note || ''} : null; }
    return x.id && plItems('med').some(y => y.id === x.id) ? {id: x.id, a: T('Méditation', 'Meditation'), b: ''} : null;
  } catch (e) { return null; }
}
function jcDay(dk) {
  const pl = jcPlan(dk), dn = jcDone(dk), W = jcWeights(), G = jcGoal(), past = dk < dkey(new Date());
  const li = (x, st) => `<div class="pgday"><span class="pgdk pg-${x.k === 'med' ? 'st' : x.k}">${ic(JC_K[x.k][0], 14)}</span><div class="pgdt"><b>${esc(x.k === 'cd' ? cdNom(x.n) : x.n)}${x.l ? ` <span class="pgl">${T('allégée', 'lighter')}</span>` : ''}</b><small>${T(JC_K[x.k][1], JC_K[x.k][2])}${st ? ' · ' + st : ''}</small></div></div>`;
  const plan = x => { const i = jcInfo(x); if (!i) return li(x); return `<button class="pgday jcpv" data-act="day-pv" data-k="${x.k}" data-id="${esc(i.id)}"><span class="pgdk pg-${x.k === 'med' ? 'st' : x.k}">${ic(JC_K[x.k][0], 14)}</span><span class="pgdt"><b>${esc(x.n)}${x.l ? ` <span class="pgl">${T('allégée', 'lighter')}</span>` : ''}</b><small>${esc(i.a)}</small>${i.b ? `<small class="jcex">${esc(i.b)}</small>` : ''}</span>${ic('chevr', 16)}</button>`; };
  const cov = pl.filter(x => !dn.some(y => y.k === x.k) && jcCovOf(dk, x.k)), left = pl.filter(x => !cov.includes(x));
  const miss = past ? left.filter(x => !dn.some(y => y.k === x.k)) : [], todo = past ? [] : left.filter(x => !dn.some(y => y.k === x.k && norm(y.n) === norm(x.n)));
  const covH = cov.length ? `<div class="pgsec"><b>${T('Couvert', 'Covered')}</b>${cov.map(x => { const by = jcCovOf(dk, x.k); return li(x, by < dk ? T(`faite d’avance ${jcWDay(by)}`, `done ahead on ${jcWDay(by)}`) : T(`rattrapée ${jcWDay(by)}`, `made up on ${jcWDay(by)}`)); }).join('')}</div>` : '';
  const body = [dn.length ? `<div class="pgsec"><b>${T('Fait', 'Done')}</b>${dn.map(x => li(x)).join('')}</div>` : '', covH, todo.length ? `<div class="pgsec"><b>${T('Prévu', 'Planned')}</b>${todo.map(plan).join('')}${todo.some(x => x.cyc) ? `<p class="muted small jccyc">${T('Selon ta rotation. Si tu sautes un jour, l’ordre se décale.', 'Based on your rotation. If you skip a day, the order shifts.')}</p>` : ''}</div>` : '', miss.length ? `<div class="pgsec"><b>${T('Manqué', 'Missed')}</b>${miss.map(x => li(x)).join('')}</div>` : '',
    W[dk] != null ? `<p class="small" style="margin:0">${ic('scale', 14)} ${T('Pesée', 'Weigh-in')} : <b>${DN(W[dk])} ${U()}</b></p>` : '', G && G.d === dk ? `<p class="small" style="margin:0;color:var(--accent)">${ic('trophy', 14)} ${esc(G.n)}</p>` : ''].filter(Boolean).join('');
  modal(`${shHead(esc((s => s.charAt(0).toUpperCase() + s.slice(1))(jcDate(dk).toLocaleDateString(LOC(), {weekday: 'long', day: 'numeric', month: 'long'}))))}<div class="sbd pgbody">${body || `<p class="muted small">${T('Rien de prévu ce jour-là.', 'Nothing planned that day.')}</p>`}</div><div class="sft"><button class="btn primary block" data-act="close">OK</button></div>`, {id: 'jcdsheet'});
}
function jcAct(act, b) {
  if (act === 'jc-day') { jcDay(b.dataset.d); return true; }
  if (act === 'jc-wk') { jcOff = Math.max(-52, Math.min(52, jcOff + +b.dataset.o)); render(); return true; }
  if (act === 'jc-month') { jcYM = null; jcMonth(); return true; }
  if (act === 'jc-m') { let [y, m] = jcYM; m += +b.dataset.o; if (m < 0) { m = 11; y--; } if (m > 11) { m = 0; y++; } jcYM = [y, m]; const x = $('#jcmbox'); if (x) x.innerHTML = jcMonthHtml(); return true; }
  return false;
}
