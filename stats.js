'use strict';
/* Runelift : statistiques (Séances et calendrier, Statistiques, Bilans, Ton année, Muscles, Records, historique d'une activité).
   Sorti de index.html en 12.128.0 : seulement des déclarations de fonctions, chargées avant le grand script ; elles lisent S, T, VIEWS… quand elles sont appelées. */
function vRecords() {
  const recs = computeRecords();
  if (!recs.length) return `<div class="empty">Tes records apparaîtront après ta première séance.<br><button class="btn primary sm" data-tab="train" style="margin-top:12px">${T('Démarrer une séance', 'Start a workout')}</button></div>`;
  if (recSort === 'az') recs.sort((a, b) => a.name.localeCompare(b.name, 'fr')); else recs.sort((a, b) => b.date.localeCompare(a.date));
  const recent = d => Date.now() - new Date(d) <= 14 * 864e5;
  const n30 = recs.filter(r => Date.now() - new Date(r.date) <= 30 * 864e5).length;
  return `<div class="row between" style="margin-bottom:10px"><span class="muted small">${recs.length} exercices · ${n30} record${n30 > 1 ? 's' : ''} ces 30 derniers jours</span>
    <span class="row" style="white-space:nowrap;flex-shrink:0"><button class="btn sm ${recSort === 'recent' ? 'on' : ''}" data-act="rec-sort" data-s="recent">Récents</button><button class="btn sm ${recSort === 'az' ? 'on' : ''}" data-act="rec-sort" data-s="az">A-Z</button></span></div>` +
    recs.map(r => `<div class="card">
      <div class="row between"><h3>${exl(r.name)}${recent(r.date) ? ' <span class="chip main" style="font-size:11px;padding:2px 8px">Nouveau</span>' : ''}</h3><span class="tag">${new Date(r.date).toLocaleDateString(LOC(), {day: 'numeric', month: 'short', year: 'numeric'})}</span></div>
      <div class="row" style="margin-top:8px;align-items:stretch">${r.best ? `
        <div class="stat"><span class="muted small">${T('Meilleure série', 'Best set')}</span><b class="pr">${DN(r.best.w)}×${r.best.r}</b></div>
        <div class="stat"><span class="muted small">1RM estimé</span><b>${Math.round(r.best.v)}</b></div>
        <div class="stat"><span class="muted small">Charge max</span><b>${r.heavy ? DN(r.heavy.w) + '×' + r.heavy.r : '—'}</b></div>` : r.cardio ? `
        <div class="stat"><span class="muted small">${T('Durée max', 'Longest')}</span><b class="pr">${hm(r.cmin)}</b></div>
        ${r.ckm ? `<div class="stat"><span class="muted small">${T('Distance max', 'Longest distance')}</span><b>${DN(Math.round(r.ckm * 100) / 100)} ${kmU()}</b></div>` : ''}
        <div class="stat"><span class="muted small">${T('Séances', 'Sessions')}</span><b>${r.count}</b></div>` : `
        <div class="stat"><span class="muted small">${r.timed ? 'Durée max' : 'Rép. max'}</span><b class="pr">${r.timed ? fmtSec(r.reps.r) : r.reps.r}</b></div>
        <div class="stat"><span class="muted small">Séances</span><b>${r.count}</b></div>`}
      </div></div>`).join('');
}

function vVolume() {
  const ws = weekStart(new Date()), DAY = 864e5;
  let from, to, div = 1, label;
  if (volPeriod === 'cur') { from = ws; to = new Date(+ws + 7 * DAY); label = 'cette semaine'; }
  else if (volPeriod === 'last') { from = new Date(+ws - 7 * DAY); to = ws; label = 'la semaine dernière'; }
  else { from = new Date(+ws - 28 * DAY); to = ws; div = 4; label = 'en moyenne par semaine (4 dernières semaines)'; }
  const {out, unk, sessions} = volumeBy(from, to);
  const rows = Object.entries(out).map(([m, v]) => [m, v / div]).sort((a, b) => b[1] - a[1]);
  const max = Math.max(10, ...rows.map(r => r[1]));
  const fmt = v => dec1(v);
  const seg = `<div class="seg"><button class="${volPeriod === 'cur' ? 'on' : ''}" data-act="vol-p" data-p="cur">Cette sem.</button><button class="${volPeriod === 'last' ? 'on' : ''}" data-act="vol-p" data-p="last">Sem. passée</button><button class="${volPeriod === 'avg' ? 'on' : ''}" data-act="vol-p" data-p="avg">Moy. 4 sem.</button></div>`;
  return seg + `<div class="card"><h3>Séries par muscle</h3><p class="muted small" style="margin:2px 0 8px">${esc(label)} · ${sessions} séance${sessions > 1 ? 's' : ''}</p>` +
    (rows.length ? rows.map(([m, v]) => `<div class="bar"><span>${esc(musN(m))}</span><div class="track"><div class="fill" style="width:${Math.max(3, v / max * 100)}%"></div></div><b>${fmt(v)}</b></div>`).join('') : '<div class="empty">Aucune donnée pour cette période.</div>') +
    `<p class="muted small" style="margin:10px 0 0">${T('Comment on compte', 'How it counts')}${ib(T('Comment on compte', 'How it counts'), T('Muscle principal = 1 série, muscle secondaire = 0,5. Les séries d\'échauffement ne comptent pas.', 'Main muscle = 1 set, secondary muscle = 0.5. Warm-up sets do not count.'))}</p></div>` +
    (unk.length ? `<div class="card"><h3>Exercices sans muscle connu</h3><p class="muted small">Touche un nom puis « Choisir l'exercice lié » pour qu'il soit compté.</p><div class="chips">${unk.map(n => `<button class="chip" data-act="exo" data-n="${esc(n)}">${esc(n)}</button>`).join('')}</div></div>` : '');
}

function vHistAll() { // 9.192 : le calendrier en haut, la liste des séances en dessous
  let cal = ''; try { cal = vCal2(); } catch (e) {}
  return `<div class="hcal">${cal}${calMode === 'day' || calMode === 'week' ? '' : `<div class="hcl">${vHistList()}</div>`}</div>`; /* 12.17.3 : un seul bloc, pour que la barre du haut reste collée aussi sur la liste */
}

function vHistList() {
  const L = histFilt(histAllL());
  const focus = cur().focusWorkout;
  const limit = Math.max(histLim, focus ? L.findIndex(o => o.h?.id === focus || (o.x && (o.x.id || o.x.date) === focus)) + 1 : 0);
  const more = L.length - limit;
  return ''/* le bouton « Ajouter une séance oubliée » est déjà sous le calendrier */ +
    (L.length ? L.slice(0, limit).map(o => histItem(o, focus)).join('') + (more > 0 ? `<button class="btn block" data-act="hist-more">${T(`Voir plus (${more} autres)`, `Show more (${more} more)`)}</button>` : '') : `<div class="empty">${T('Aucune séance pour l’instant.', 'No workouts yet.')}<button class="btn primary sm" data-tab="train" style="margin-top:12px">${T('Démarrer une séance', 'Start a workout')}</button></div>`);
}

function vStats() { /* 12.17.2 : 4 KPIs (Médailles ouvre la collection) et 4 blocs */
  const B = [['bilans', 'calendar', T('Bilans', 'Reviews'), T('Semaine, mois et bilan de l’année', 'Week, month and year in review')],
    ['muscles', 'person', T('Muscles', 'Muscles'), T('Carte thermique, radar et rangs S–E', 'Heat map, radar and S–E ranks')],
    ['compare', 'scale', T('Comparer deux périodes', 'Compare two periods'), T('Force et volume sur 1 à 12 mois', 'Strength and volume over 1 to 12 months')],
    ['rectop', 'trophy', T('Records et meilleurs exercices', 'Records & top exercises'), T('Meilleures performances et favoris', 'Best performances and favorites')]];
  return (S.history.length >= 3 ? `<div style="margin:0 0 10px">${coachQBtn('stats')}</div>` : '') + (S.history.length ? `<div class="stkpi">${sysStatsCard().replace('data-act="stat-info" data-k="med"', `data-act="go" data-v="medals" role="button" aria-label="${T('Médailles', 'Medals')}"`)}</div>` : '')
    + B.map(([v, i, t, d]) => `<button class="mrow st4" data-act="go" data-v="${v}"><span class="mic">${ic(i, 22)}</span><span style="flex:1;min-width:0"><b>${t}</b><br><span class="muted small">${d}</span></span><span class="st4c">${ic('chevr', 18)}</span></button>`).join('');
}

function vBilans() {
  const body = bilT === 'mo' ? vMonth() : bilT === 'yr' ? `<div class="yrpg">${vYear()}</div>` : (() => { const r = wkRecapHtml(); return `<div class="card"><h3 style="margin:0 0 2px">${T('Ta dernière semaine', 'Your last week')}</h3>${r.html}</div>`; })();
  return pgSeg('bil', bilT, [['wk', T('Semaine', 'Week')], ['mo', T('Mois', 'Month')], ['yr', T('Année', 'Year')]]) + body;
}

function vMuscles() {
  radP = bmP;
  const strip = h => h.replace(/^\s*<div class="seg">[\s\S]*?<\/div>/, '');
  /* 12.127.0 : une seule carte du corps, 4 onglets (Récupération et Rangs par muscle n'ont plus d'écran à part) */
  const body = musT === 'radar' ? strip(vRadar()) : musT === 'rank' ? vMuscleRanks() : musT === 'recov' ? vRecovery() : strip(vBodyMap());
  return pgSeg('mus', musT, [['map', T('Carte', 'Map')], ['radar', 'Radar'], ['rank', T('Rangs', 'Ranks')], ['recov', T('Récup.', 'Recovery')]])
    + (musT === 'rank' || musT === 'recov' ? '' : pgSeg('musp', bmP, [[7, T('7 jours', '7 days')], [30, T('30 jours', '30 days')], [90, T('3 mois', '3 months')]], 'pgsub')) + body;
}

function vRecTop() {
  return pgSeg('rt', rtT, [['rec', T('Records', 'Records')], ['top', T('Meilleurs exercices', 'Top exercises')]]) + (rtT === 'top' ? vTopEx() : vRecords());
}

function vRadar() {
  const now = new Date(), D = 864e5;
  const cv = grpVals(volumeBy(new Date(+now - radP * D), new Date(+now + D)).out);
  const pv = grpVals(volumeBy(new Date(+now - 2 * radP * D), new Date(+now - radP * D)).out);
  const max = Math.max(1, ...cv, ...pv), C = 160, R = 105, n = RGROUPS.length;
  const pt = (i, v) => { const a = -Math.PI / 2 + i * 2 * Math.PI / n; return [(C + Math.cos(a) * R * v).toFixed(1), (C + Math.sin(a) * R * v).toFixed(1)]; };
  let g = '';
  [0.25, 0.5, 0.75, 1].forEach(f => g += `<polygon points="${RGROUPS.map((_, i) => pt(i, f).join(',')).join(' ')}" style="fill:none;stroke:var(--line)"/>`);
  RGROUPS.forEach(([l], i) => { const [x, y] = pt(i, 1), [lx, ly] = pt(i, 1.22); g += `<line x1="${C}" y1="${C}" x2="${x}" y2="${y}" style="stroke:var(--line)"/><text x="${lx}" y="${+ly + 4}" text-anchor="middle" style="fill:var(--text);font-size:12px">${l}</text>`; });
  const poly = (vals, st) => `<polygon points="${vals.map((v, i) => pt(i, v / max).join(',')).join(' ')}" style="${st}"/>`;
  g += poly(pv, 'fill:var(--muted);fill-opacity:.12;stroke:var(--muted);stroke-dasharray:4 3;stroke-width:1.5');
  g += poly(cv, 'fill:var(--accent);fill-opacity:.3;stroke:var(--accent);stroke-width:2');
  const seg = [[7, '7 jours'], [30, '30 jours'], [90, '3 mois']].map(([k, l]) => `<button class="${radP === k ? 'on' : ''}" data-act="rad-p" data-p="${k}">${l}</button>`).join('');
  return `<div class="seg">${seg}</div><div class="card"><svg viewBox="0 0 320 320" width="100%" role="img" aria-label="Répartition musculaire">${g}</svg>
    <div class="row wrap" style="justify-content:center;gap:16px"><span class="small"><span class="sw" style="background:var(--accent)"></span>${radP} derniers jours</span><span class="small"><span class="sw" style="background:var(--muted)"></span>${radP} jours précédents</span></div></div>
    <div class="card">${RGROUPS.map(([l], i) => `<div class="row between" style="padding:7px 0;border-bottom:1px dashed var(--line)"><span>${l}</span><span><b>${f1c(cv[i])}</b> <span class="muted small">séries (avant : ${f1c(pv[i])})</span></span></div>`).join('')}
    <p class="muted small" style="margin:10px 0 0">${T('Comment on compte', 'How it counts')}${ib(T('Comment on compte', 'How it counts'), T('Muscle principal = 1 série, muscle secondaire = 0,5. Les séries d\'échauffement ne comptent pas.', 'Main muscle = 1 set, secondary muscle = 0.5. Warm-up sets do not count.'))}</p></div>`;
}

function heatLegend() {
  return `<div class="heatleg"><span class="small muted">${T('Peu', 'Little')}</span>${HEAT.map(c => `<i style="background:${c}"></i>`).join('')}<span class="small muted">${T('Beaucoup', 'A lot')}</span></div>`;
}

function vBodyMap() {
  const {out, sessions, max} = RC.bodyVolumeMap = bodyVolumeMap();
  const seg = [[7, T('7 jours', '7 days')], [30, T('30 jours', '30 days')], [90, T('3 mois', '3 months')]].map(([k, l]) => `<button class="${bmP === k ? 'on' : ''}" data-act="bm-p" data-p="${k}">${l}</button>`).join('');
  const rows = Object.entries(out).sort((a, b) => b[1] - a[1]);
  const count = f1c(out[bmSelection] || 0);
  return `<div class="seg">${seg}</div>
    <div class="card">${muscleMapFigures()}${heatLegend()}
      <div class="recovery-selection" aria-live="polite">${bmSelection ? `<b>${esc(musN(bmSelection))}</b><span>${T(`${count} séries sur cette période`, `${count} sets in this period`)}</span>` : `<span>${T('Touche un muscle pour voir son volume.', 'Tap a muscle to see its training volume.')}</span>`}</div>
    </div>
    <div class="card"><h3>${T('Séries par muscle', 'Sets per muscle')}</h3><p class="muted small" style="margin:2px 0 8px">${T(`${sessions} séance${sessions > 1 ? 's' : ''} sur ${bmP} jours`, `${sessions} workout${sessions !== 1 ? 's' : ''} over ${bmP} days`)}</p>
    ${rows.length ? rows.map(([m, v]) => `<button class="bar bm-muscle" data-act="bm-muscle" data-m="${esc(m)}" aria-pressed="${m === bmSelection}"><span>${esc(musN(m))}</span><span class="track"><span class="fill" style="display:block;width:${Math.max(3, v / max * 100)}%;background:${HEAT[Math.max(0, heatLv(v, max))]}"></span></span><b>${f1c(v)}</b></button>`).join('') : `<div class="empty">${T('Aucune donnée pour cette période.', 'No data for this period.')}</div>`}</div>`;
}

function vTopEx() {
  const from = topP ? Date.now() - topP * 864e5 : 0, m = new Map();
  S.history.forEach(h => {
    if (+new Date(h.date) < from) return;
    h.exercises.forEach(e => { const n = work(e.sets).length; if (!n) return; const k = exerciseKey(e.name); const r = m.get(k) || {name: e.name, n: 0, sets: 0}; r.n++; r.sets += n; m.set(k, r); });
  });
  const list = [...m.values()].sort((a, b) => b.n - a.n || b.sets - a.sets);
  const seg = [[30, '30 jours'], [90, '3 mois'], [0, 'Tout']].map(([k, l]) => `<button class="${topP === k ? 'on' : ''}" data-act="top-p" data-p="${k}">${l}</button>`).join('');
  return `<div class="seg">${seg}</div>` + (list.length ? list.slice(0, 40).map((r, i) => `<button class="mrow" data-act="go" data-v="exdetail" data-n="${esc(r.name)}"><b class="muted" style="width:22px;text-align:center">${i + 1}</b>${thumb(r.name, 40)}<span style="flex:1;min-width:0"><b>${esc(r.name)}</b><br><span class="muted small">${r.n} séance${r.n > 1 ? 's' : ''} · ${r.sets} séries</span></span><span class="muted">›</span></button>`).join('') : '<div class="empty">Aucune séance sur cette période.</div>');
}

function monthStats(y, m, upTo = 99) { /* 12.59.0 : upTo = dernier jour compté (mois en cours : même date le mois d'avant) */
  const hs = S.history.filter(h => { const d = new Date(h.date); return d.getFullYear() === y && d.getMonth() === m && d.getDate() <= upTo; });
  const st = {n: hs.length, dur: 0, vol: 0, sets: 0, reps: 0, days: new Set(), ex: new Map()};
  hs.forEach(h => {
    st.dur += +h.duration || 0; st.vol += sessVol(h); st.reps += sessReps(h); st.days.add(dkey(h.date));
    h.exercises.forEach(e => { if (isCardio(e)) return; /* 12.17.2 : la marche ou la course ne comptent pas comme séries de muscu */ const n = work(e.sets).length; st.sets += n; const k = exerciseKey(e.name); const r = st.ex.get(k) || {name: e.name, sets: 0}; r.sets += n; st.ex.set(k, r); });
  });
  return st;
}

function prEvents() {
  const best = new Map(), ev = [];
  S.history.slice().sort((a, b) => a.date.localeCompare(b.date)).forEach(h => h.exercises.forEach(e => {
    const ws = work(e.sets); if (!ws.length) return;
    const top = ws.reduce((b, s) => e1rm(s.w, s.r) > e1rm(b.w, b.r) ? s : b, ws[0]), v = e1rm(top.w, top.r); if (!v) return;
    const k = exerciseKey(e.name), pv = best.get(k);
    if (pv != null && v > pv) ev.push({name: e.name, date: h.date, s: top});
    if (pv == null || v > pv) best.set(k, v);
  }));
  return ev;
}

function vMonth() {
  const now = new Date(), live = now.getFullYear() === mon.y && now.getMonth() === mon.m;
  const a = monthStats(mon.y, mon.m), b = monthStats(mon.m ? mon.y : mon.y - 1, mon.m ? mon.m - 1 : 11, live ? now.getDate() : 99);
  const title = new Date(mon.y, mon.m, 1).toLocaleDateString(LOC(), {month: 'long', year: 'numeric'});
  const dl = (x, y) => { if (!y) return ''; const pc = Math.round((x - y) / y * 100); return `<span class="small" style="white-space:nowrap;color:${pc >= 0 ? 'var(--ok)' : 'var(--danger)'}">${pc >= 0 ? '▲' : '▼'} ${Math.abs(pc)} %</span>`; };
  const prs = [...prEvents().filter(e => { const d = new Date(e.date); return d.getFullYear() === mon.y && d.getMonth() === mon.m && !isCardio({name: e.name}); }).reduce((m, e) => { const k = exerciseKey(e.name), o = m.get(k); if (!o || e1rm(e.s.w, e.s.r) > e1rm(o.s.w, o.s.r)) m.set(k, e); return m; }, new Map()).values()];
  const top = [...a.ex.values()].sort((x, y) => y.sets - x.sets).slice(0, 5);
  const mus = Object.entries(volumeBy(new Date(mon.y, mon.m, 1), new Date(mon.y, mon.m + 1, 1)).out).sort((x, y) => y[1] - x[1]).slice(0, 6);
  const mmax = Math.max(1, ...mus.map(x => x[1]));
  const tile = (l, v, d) => `<div class="stat"><span class="muted small">${l}</span><b>${v}</b>${d}</div>`;
  return `<div class="row between" style="margin-bottom:12px"><button class="btn sm" data-act="month-prev" aria-label="Mois précédent">‹</button><h3 style="text-transform:capitalize">${esc(title)}</h3><button class="btn sm" data-act="month-next" aria-label="Mois suivant">›</button></div>
    ${a.n ? `<div class="grid2">${tile('Séances', a.n, dl(a.n, b.n))}${tile('Durée totale', hm(a.dur), dl(a.dur, b.dur))}${tile('Volume', Math.round(a.vol).toLocaleString(LOC()) + ' ' + U(), dl(a.vol, b.vol))}${tile('Séries', a.sets, dl(a.sets, b.sets))}${tile('Répétitions', a.reps.toLocaleString(LOC()), dl(a.reps, b.reps))}${tile('Jours actifs', a.days.size, '')}</div>
    <p class="muted small">${live ? T(`Les flèches comparent avec le mois précédent, du 1er au ${now.getDate()}.`, `Arrows compare with the previous month, from the 1st to the ${now.getDate()}th.`) : T('Les flèches comparent avec le mois précédent.', 'Arrows compare with the previous month.')}</p>
    <div class="card"><h3>🏆 Records du mois (${prs.length})</h3>${prs.length ? prs.map(e => `<div class="row between" style="padding:5px 0"><span>${esc(e.name)}</span><span class="pr">${DN(e.s.w)}×${e.s.r}</span></div>`).join('') : '<p class="muted small">Aucun record ce mois-ci.</p>'}</div>
    <div class="card"><h3>Exercices les plus travaillés</h3>${top.map(t => `<div class="row between mtop" style="padding:5px 0;gap:10px"><span class="row" style="gap:8px;min-width:0;flex:1">${thumb(t.name, 28)}<span style="min-width:0">${esc(t.name)}</span></span><span class="muted small" style="white-space:nowrap;flex:none">${t.sets} ${T('séries', 'sets')}</span></div>`).join('')}</div>
    <div class="card"><h3>Muscles</h3>${mus.map(([m, v]) => `<div class="bar"><span>${esc(musN(m))}</span><div class="track"><div class="fill" style="width:${Math.max(3, v / mmax * 100)}%"></div></div><b>${f1c(v)}</b></div>`).join('')}</div>`
    : '<div class="empty">Aucune séance ce mois-ci.</div>'}`;
}

function muscleMapFigures() {
  const figure = (side, label) => `<figure><canvas data-muscle-map="${side}" width="320" height="600" role="img" aria-label="${label}"></canvas><figcaption>${label}</figcaption></figure>`;
  return `<div class="recovery-figures">${figure('front', T('Avant', 'Front'))}${figure('back', T('Arrière', 'Back'))}</div>`;
}

function vRecovery() {
  const {f, last, heads} = RC.recoveryMap = recovery();
  const dh = m => m !== 'delts' ? '' : ['front', 'side', 'rear'].map(h => `${T(...{front: ['Avant', 'Front'], side: ['Côté', 'Side'], rear: ['Arrière', 'Rear']}[h])} ${h in heads ? Math.round((1 - heads[h]) * 100) + '&nbsp;%' : T('reposé', 'rested')}`).join(' · ');
  const rows = Object.entries(f).filter(([m]) => !/^cardio/i.test(m)).sort((a, b) => b[1] - a[1]);
  const scoreOf = m => m in f ? Math.round((1 - f[m]) * 100) : null;
  const score = scoreOf(recoverySelection);
  const legend = (band, label) => `<span style="--tone:${RECOVERY_COLORS[band][1]}"><i></i>${label}</span>`;
  return `<div class="recovery-layout">
    <section class="card recovery-map">
      <div class="row between"><h3>${T('Carte musculaire', 'Muscle map')}</h3>${ib(T('Récupération', 'Recovery'), T('Estimation d’après tes séries des quatre derniers jours. Le gris indique une zone sans activité récente enregistrée.', 'Estimated from your sets over the last four days. Gray shows an area with no recent activity logged.'))}</div>
      ${muscleMapFigures()}
      <div class="recovery-legend">
        ${legend('low', T('Encore fatigué', 'Still fatigued'))}${legend('mid', T('En récupération', 'Recovering'))}${legend('high', T('Bien récupéré', 'Well recovered'))}${legend('unknown', T('Sans données', 'No data'))}
      </div>
      <div class="recovery-selection" aria-live="polite">${recoverySelection
        ? `<b>${esc(musN(recoverySelection))}</b><span>${score == null ? T('Aucune série récente', 'No recent sets') : `${score}&nbsp;% · ${T(`il y a ${Math.round(last[recoverySelection])} h`, `${Math.round(last[recoverySelection])} h ago`)}`}</span>`
        : `<span>${T('Sélectionne un muscle pour voir son détail.', 'Select a muscle to see its details.')}</span>`}</div>
    </section>
    <section class="card recovery-muscles"><h3>${T('Muscles travaillés récemment', 'Recently trained muscles')}</h3>
      ${rows.length ? `<div class="recovery-list">${rows.map(([m]) => {
        const n = scoreOf(m), tone = RECOVERY_COLORS[recoveryBand(n)][1];
        return `<button class="recovery-row" data-act="recovery-muscle" data-m="${esc(m)}" aria-pressed="${m === recoverySelection}" style="--tone:${tone}"><span><b>${esc(musN(m))}</b><small>${T(`il y a ${Math.round(last[m])} h`, `${Math.round(last[m])} h ago`)}</small>${dh(m) ? `<small>${dh(m)}</small>` : ''}</span><strong>${n}&nbsp;%</strong><span class="recovery-meter"><i style="width:${n}%"></i></span></button>`;
      }).join('')}</div>` : `<p class="small muted">${T('Aucune série de musculation enregistrée ces quatre derniers jours.', 'No strength sets logged in the last four days.')}</p>`}
    </section></div>`;
}

function mrRow(r) {
  const f1 = v => (Math.round(v * 10) / 10).toLocaleString(LOC());
  return `<button class="mrrow ${r.m === mrSel ? 'on' : ''}" data-act="mr-pick" data-m="${r.m}" style="--rc:${r.rk ? RKC[r.rk] : 'var(--muted)'}">
    ${r.rk ? rkBadge(r.rk, 'mrk lvrk') : '<span class="mrk lvrk" style="--rc:var(--muted)">–</span>'}
    <span style="flex:1;min-width:0;text-align:left"><b>${esc(musN(r.m))}</b>
      <span class="mrbars"><span class="small muted">${T('Volume', 'Volume')}</span><span class="goal"><span style="width:${Math.max(r.vol > 0 ? 3 : 0, r.vol)}%"></span></span><span class="small">${f1(r.wk)} / ${r.tgt} ${T('séries/sem.', 'sets/wk')}</span></span>
      ${r.str != null ? `<span class="mrbars"><span class="small muted">${T('Force', 'Strength')}</span><span class="goal"><span style="width:${Math.max(3, r.str)}%"></span></span><span class="small">${f1(r.ex.r)} × ${T('ton poids', 'your weight')}</span></span>` : ''}
    </span></button>`;
}

function vMuscleRanks() {
  const {res, bw} = RC.muscleRankMap = muscleRanks(), L = MR_MUS.map(m => res[m]);
  const trained = L.filter(r => r.rk), weak = L.slice().sort((a, b) => a.score - b.score).slice(0, 3);
  const best = trained.slice().sort((a, b) => b.score - a.score)[0];
  const avg = trained.length ? trained.reduce((a, r) => a + r.score, 0) / MR_MUS.length : 0, ov = (MR_TH.find(t => avg >= t[0]) || [0, 'E'])[1];
  const sel = mrSel && res[mrSel];
  return `<div class="card sysw"><div class="sysh">[ ${T('RANGS PAR MUSCLE', 'MUSCLE RANKS')} ]</div>
      <div class="row" style="gap:12px;align-items:center;margin-bottom:8px">${rkBadge(ov, 'rkbig')}<div style="flex:1;min-width:0"><div class="muted small">${T('Rang global du corps', 'Overall body rank')}</div>
        ${best ? `<div class="small" style="margin-top:4px">💪 ${T('Point fort', 'Strongest')}${CLN()} <b>${esc(musN(best.m))}</b> (${best.rk})</div>` : ''}
        <div class="small" style="margin-top:2px">⚠️ ${T('Points faibles', 'Weak points')}${CLN()} <b>${weak.map(r => esc(musN(r.m)) + ' (' + (r.rk || T('pas travaillé', 'not trained')) + ')').join(', ')}</b></div></div></div>
      ${muscleMapFigures()}
      <div class="row" style="justify-content:center;gap:6px;flex-wrap:wrap;margin-top:6px">${RKS.slice().reverse().map(r => rkBadge(r, 'mrk lvrk')).join('')}<span class="small muted" style="align-self:center">${T('Touche un muscle', 'Tap a muscle')}</span></div>
      ${sel ? `<div style="margin-top:12px">${mrRow(sel)}</div>` : ''}
    </div>
    ${bw > 0 ? '' : `<div class="card" style="border-color:var(--warm)"><b>⚖️ ${T('Ajoute ton poids', 'Add your bodyweight')}</b><p class="small muted" style="margin:4px 0 8px">${T('Sans ton poids, le rang se base seulement sur ton volume. Avec ton poids, ta force compte aussi (ex. couché à 1,5 × ton poids).', 'Without your weight, the rank uses only your volume. With it, your strength counts too (e.g. bench at 1.5 × bodyweight).')}</p><button class="btn sm" data-act="go" data-v="measures">${T('Ajouter mon poids', 'Add my weight')}</button></div>`}
    <h3 style="margin:16px 0 8px">${T('Tous les muscles', 'All muscles')}${ib(T('Comment le rang est calculé', 'How ranks work'), T('Le rang combine ton volume (séries par semaine sur les 8 dernières semaines, objectif 12 pour les gros muscles et 6 à 9 pour les petits) et ta force sur 6 mois, comparée à ton poids sur les grands exercices : couché, squat, soulevé de terre, développé militaire, rowing barre, tractions, dips, curl barre et hip thrust. S = 85 et plus, A = 70, B = 55, C = 40, D = 22.', 'The rank combines your volume (sets per week over the last 8 weeks, target 12 for big muscles and 6 to 9 for small ones) and your strength over 6 months compared to your bodyweight on the big lifts: bench, squat, deadlift, overhead press, barbell row, pull-ups, dips, barbell curl and hip thrust. S = 85+, A = 70, B = 55, C = 40, D = 22.'))}</h3>
    ${L.slice().sort((a, b) => b.score - a.score).map(mrRow).join('')}`;
}

function vCompare() {
  if (!vCompare.pick) { vCompare.pick = 1; const f = S.history.length ? Math.min(...S.history.map(x => +new Date(x.date))) : Date.now(), mo = (Date.now() - f) / (30.44 * 864e5); cmpM = mo >= 13 ? 12 : mo >= 7 ? 6 : mo >= 4 ? 3 : 1; }
  const D = 864e5, now = Date.now(), W = 30 * D, aEnd = now - cmpM * 30.44 * D, aStart = aEnd - W, bStart = now - W;
  const inR = (x, s, e) => { const t = +new Date(x.date); return t >= s && t < e; };
  const A = S.history.filter(x => inR(x, aStart, aEnd)), B = S.history.filter(x => inR(x, bStart, now + D));
  const seg = `<div class="seg" style="margin-bottom:12px">${[1, 3, 6, 12].map(m => `<button class="${m === cmpM ? 'on' : ''}" data-act="cmp-m" data-m="${m}">${m} ${T('mois', 'mo')}</button>`).join('')}</div>`;
  const lbl = ms => new Date(ms).toLocaleDateString(LOC(), {day: 'numeric', month: 'short', year: 'numeric'});
  const head = `<p class="small muted" style="margin:0 0 10px">${T('Avant', 'Before')}${CLN()} ${lbl(aStart)} – ${lbl(aEnd)}<br>${T('Maintenant', 'Now')}${CLN()} ${T('30 derniers jours', 'last 30 days')}</p>`;
  if (!A.length) return seg + head + `<div class="empty">${T(`Pas de séance il y a ${cmpM} mois. Choisis une autre période.`, `No workouts ${cmpM} months ago. Pick another period.`)}</div>`;
  const pc = (a, b) => a > 0 ? Math.round((b - a) / a * 100) : null;
  const delta = (a, b) => { const v = pc(a, b); return v == null ? '' : `<span class="small" style="color:${v > 0 ? 'var(--ok)' : v < 0 ? 'var(--danger)' : 'var(--muted)'}">${v > 0 ? '▲' : v < 0 ? '▼' : '='}&nbsp;${Math.abs(v)}&nbsp;%</span>`; };
  const row = (l, a, b, f) => `<div class="row between" style="padding:7px 0;border-bottom:1px solid var(--line)"><span class="muted">${l}</span><span>${f(a)} → <b>${f(b)}</b> ${delta(a, b)}</span></div>`;
  const nf = v => Math.round(v).toLocaleString(LOC());
  const best = hs => { const m = new Map(); hs.forEach(x => x.exercises.forEach(e => { const ws = work(e.sets).filter(s => s.u !== 's'); if (!ws.length) return; const v = Math.max(...ws.map(s => e1rm(s.w, s.r))); if (v <= 0) return; const k = exerciseKey(e.name); const r = m.get(k); if (!r || v > r.v) m.set(k, {name: e.name, v}); })); return m; };
  const ba = best(A), bb = best(B);
  const ex = [...bb.entries()].filter(([k]) => ba.has(k)).map(([k, r]) => ({name: r.name, a: ba.get(k).v, b: r.v, p: pc(ba.get(k).v, r.v)})).sort((x, y) => y.p - x.p);
  return seg + head + `<div class="card">${row(T('Séances', 'Workouts'), A.length, B.length, nf)}${row(T('Séries', 'Sets'), hsSets(A), hsSets(B), nf)}${row(T('Volume', 'Volume'), hsVol(A), hsVol(B), v => nf(v) + ' ' + U())}${row(T('Durée moyenne', 'Average duration'), hsDur(A) / A.length, B.length ? hsDur(B) / B.length : 0, v => hm(v))}${row(T('Records battus', 'Records broken'), hsPR(A), hsPR(B), nf)}</div>
    <h3 style="margin:18px 0 8px">${T('Force par exercice', 'Strength by exercise')} <span class="muted small">(${T('1RM estimé', 'est. 1RM')})</span></h3>
    ${ex.length ? ex.map(r => `<button class="card cmprow" data-act="exo" data-n="${esc(r.name)}"><span style="flex:1;min-width:0;text-align:left"><b>${esc(r.name)}</b><br><span class="small muted">${Math.round(r.a)} → <b style="color:var(--text)">${Math.round(r.b)}</b> ${U()}</span></span>${delta(r.a, r.b)}</button>`).join('')
      : `<div class="empty">${T('Aucun exercice fait dans les deux périodes.', 'No exercise done in both periods.')}</div>`}`;
}

function vYear() {
  const ys = [...new Set(S.history.map(h => new Date(h.date).getFullYear()))].sort();
  if (!ys.length) return `<div class="empty">${T('Ton bilan apparaîtra après ta première séance.', 'Your review will appear after your first workout.')}<button class="btn primary sm" data-tab="train" style="margin-top:12px">${T('Démarrer une séance', 'Start a workout')}</button></div>`;
  const y = yrSel && ys.includes(yrSel) ? yrSel : ys[ys.length - 1], st = yearStats(y);
  const big = (ic, v, l) => `<div class="card ybig"><div class="mic2">${ic}</div><b>${v}</b><span class="muted small">${l}</span></div>`;
  const mName = st.n ? new Date(y, st.bestM, 1).toLocaleDateString(LOC(), {month: 'long'}) : '—';
  return `${ys.length > 1 ? `<div class="seg">${ys.map(v => `<button class="${v === y ? 'on' : ''}" data-act="yr" data-y="${v}">${v}</button>`).join('')}</div>` : ''}
    <div class="card" style="text-align:center;border-color:var(--accent)"><div style="font-size:44px">🎉</div><h2 style="margin:4px 0">${T(`Ton année ${y}`, `Your ${y}`)}</h2><p class="muted small" style="margin:0">${T('d’entraînement', 'in the gym')}</p></div>
    <div class="grid2">
      ${big('🏋️', st.n, T('séances', 'workouts'))}${big('⏱️', hm(st.dur), T('d\'entraînement', 'of training'))}
      ${big('🏗️', Math.round(st.vol).toLocaleString(LOC()), U() + ' ' + T('soulevées', 'lifted'))}${big('📅', st.days.size, T('jours actifs', 'active days'))}
      ${big('🏆', st.prs, T('records battus', 'records broken'))}${big('🔥', st.wk, T('semaines de suite (max)', 'weeks in a row (best)'))}
    </div>
    ${st.fav ? `<div class="card"><span class="muted small">❤️ ${T('Ton exercice préféré', 'Your favorite exercise')}</span><h3 style="margin:4px 0">${esc(st.fav.name)}</h3><span class="small muted">${T(`${st.fav.n} séances`, `${st.fav.n} workouts`)}</span></div>` : ''}
    ${st.gain && st.gain.pc > 0 ? `<div class="card"><span class="muted small">🚀 ${T('Ton plus gros progrès', 'Your biggest progress')}</span><h3 style="margin:4px 0">${esc(st.gain.name)}</h3><span class="small" style="color:var(--ok)">+${Math.round(st.gain.pc)} % ${T('sur ton 1RM estimé', 'on your estimated 1RM')}</span></div>` : ''}
    <div class="card"><span class="muted small">🗓️ ${T('Ton meilleur mois', 'Your best month')}</span><h3 style="margin:4px 0;text-transform:capitalize">${mName}</h3><span class="small muted">${T(`${st.months[st.bestM]} séances`, `${st.months[st.bestM]} workouts`)} · 🏅 ${T(`${st.medals} médailles gagnées cette année`, `${st.medals} medals earned this year`)}</span>
      <div class="ymonths">${st.months.map((v, i) => `<div title="${v}"><span style="height:${Math.round(v / Math.max(1, ...st.months) * 100)}%"></span><i>${new Date(y, i, 1).toLocaleDateString(LOC(), {month: 'narrow'})}</i></div>`).join('')}</div></div>
    <button class="btn primary block" data-act="yr-share" data-y="${y}">${T('Partager mon bilan (image)', 'Share my review (image)')}</button><button class="linkbtn" style="display:block;margin:10px auto calc(80px + env(safe-area-inset-bottom))" data-act="yr-text" data-y="${y}">${T('Copier en texte', 'Copy as text')}</button>`;
}

function ahVal(L, m) { return m === 'n' ? L.length : m === 'st' ? L.reduce((a, x) => a + (+x.st || 0), 0) : L.reduce((a, x) => a + (+x[m] || 0), 0); }

function vActHist() {
  const k = AH_SRC[cur().k] ? cur().k : 'cardio', st = ahS(k), all = AH_SRC[k]().filter(x => x.date && !isNaN(new Date(x.date))), f = n => Math.round(n).toLocaleString(LOC());
  const mets = AH_MET[k]; if (!mets.some(x => x[0] === st.m)) st.m = 'min';
  /* Période et barres */
  let a, b, bars = [];
  if (st.p === 'week') {
    a = weekStart(new Date()); b = new Date(+a + 7 * 864e5);
    bars = Array.from({length: 7}, (_, i) => { const d0 = new Date(+a + i * 864e5); return {l: d0.toLocaleDateString(LOC(), {weekday: 'narrow'}), a: +d0, b: +d0 + 864e5, on: dkey(d0) === dkey(new Date())}; });
  } else if (st.p === 'month') {
    a = new Date(st.y, st.mo, 1); b = new Date(st.y, st.mo + 1, 1); const nd = new Date(st.y, st.mo + 1, 0).getDate();
    for (let w = 0; w * 7 < nd; w++) bars.push({l: T('S', 'W') + (w + 1), a: +new Date(st.y, st.mo, 1 + w * 7), b: +new Date(st.y, st.mo, Math.min(nd, w * 7 + 7) + 1), on: false});
  } else {
    a = new Date(st.y, 0, 1); b = new Date(st.y + 1, 0, 1);
    bars = Array.from({length: 12}, (_, i) => ({l: new Date(st.y, i, 1).toLocaleDateString(LOC(), {month: 'narrow'}), a: +new Date(st.y, i, 1), b: +new Date(st.y, i + 1, 1), on: i === new Date().getMonth() && st.y === new Date().getFullYear()}));
  }
  const inP = all.filter(x => { const t = +new Date(x.date); return t >= +a && t < +b; });
  bars.forEach(x => { x.v = ahVal(all.filter(e => { const t = +new Date(e.date); return t >= x.a && t < x.b; }), st.m); });
  const mx = Math.max(1, ...bars.map(x => x.v));
  const tots = k === 'cardio' ? [[f(ahVal(inP, 'min')), 'min'], [f(ahVal(inP, 'kc')), 'kcal'], [String(inP.length), T(inP.length > 1 ? 'séances' : 'séance', inP.length !== 1 ? 'sessions' : 'session')]]
    : [[f(ahVal(inP, 'min')), 'min'], [String(inP.length), T(inP.length > 1 ? 'séances' : 'séance', inP.length !== 1 ? 'sessions' : 'session')]];
  const PER = [['week', T('Semaine', 'Week')], ['month', T('Mois', 'Month')], ['year', T('Année', 'Year')]];
  const periodTxt = st.p === 'week' ? T('Cette semaine', 'This week') : st.p === 'month' ? new Date(st.y, st.mo, 1).toLocaleDateString(LOC(), {month: 'long', year: 'numeric'}) : String(st.y);
  /* Calendrier du mois affiché */
  const first = new Date(st.y, st.mo, 1), nd = new Date(st.y, st.mo + 1, 0).getDate(), byDay = {};
  all.forEach(x => { const kk = dkey(new Date(x.date)); (byDay[kk] = byDay[kk] || []).push(x); });
  const today = dkey(new Date());
  let cells = wdl().map(d => `<span class="ah-wd">${d}</span>`).join('');
  for (let i = 0; i < wOff(first); i++) cells += '<span></span>';
  for (let d = 1; d <= nd; d++) {
    const kk = `${st.y}-${pad2(st.mo + 1)}-${pad2(d)}`, L = byDay[kk] || [];
    cells += `<button class="ah-d${L.length ? ' has' : ''}${kk === today ? ' td' : ''}${kk === st.sel ? ' sel' : ''}" data-act="ah-day" data-k="${k}" data-d="${kk}" aria-label="${new Date(kk + 'T12:00').toLocaleDateString(LOC(), {day: 'numeric', month: 'long'})}${L.length ? ' · ' + L.length : ''}"><b>${d}</b><small>${L.length ? esc(L[0].short) : ''}</small></button>`;
  }
  const monthTitle = first.toLocaleDateString(LOC(), {month: 'long', year: 'numeric'});
  const list = (st.sel ? byDay[st.sel] || [] : all.filter(x => { const t = new Date(x.date); return t.getFullYear() === st.y && t.getMonth() === st.mo; })).slice().sort((x, y) => new Date(y.date) - new Date(x.date));
  const listTitle = st.sel ? new Date(st.sel + 'T12:00').toLocaleDateString(LOC(), {weekday: 'long', day: 'numeric', month: 'long'}) : T('Séances du mois', 'This month’s sessions');
  const row = x => `<div class="ah-row"${x.tk ? ` data-act="cd-sum" data-id="${esc(x.id)}" role="button" tabindex="0"` : ''}><span class="ah-ic">${ic(x.ic, 22)}</span><span class="sh-rn" style="flex:1"><b>${esc(x.name)}</b><span class="sh-sub">${new Date(x.date).toLocaleDateString(LOC(), {weekday: 'long', day: 'numeric', month: 'long'})} · ${f(x.min)} min${x.km ? ` · ${DN(x.km)} ${kmU()}` : ''}${x.steps ? ` · ${f(x.steps)} ${T('pas', 'steps')}` : ''}${x.kc ? ` · ${f(x.kc)} kcal` : ''}${x.tk && x.tk.ef ? ` · ${T('effort', 'effort')} ${DN(x.tk.ef)}` : ''}</span></span>${x.tk ? `<span class="muted">${ic('chevr', 18)}</span>` : ''}</div>`;
  if (!all.length) return `<div class="sthome ahist"><div class="card sh-card"><p class="muted" style="margin:0">${T('Rien à afficher pour l’instant : tes séances apparaîtront ici, avec un graphique et un calendrier.', 'Nothing to show yet: your sessions will appear here, with a chart and a calendar.')}</p></div></div>`; /* 12.127.0 : état vide plutôt qu'un graphique à zéro */
  return `<div class="sthome ahist">
    <div class="seg ah-per">${PER.map(([v, l]) => `<button class="${st.p === v ? 'on' : ''}" data-act="ah-per" data-k="${k}" data-v="${v}" aria-pressed="${st.p === v}">${l}</button>`).join('')}</div>
    <div class="card sh-card ah-sum"><div class="ah-sh"><b>${T('Résumé et graphique', 'Summary and chart')}</b><span class="sh-sub ah-pt">${esc(periodTxt)}</span></div>
      <div class="ah-top"><div class="cd-stats">${tots.map(([v, l]) => `<div><b>${v}</b><span>${l}</span></div>`).join('')}</div>
      <div class="seg ah-met">${mets.map(([v, fr, en]) => `<button class="${st.m === v ? 'on' : ''}" data-act="ah-met" data-k="${k}" data-v="${v}" aria-pressed="${st.m === v}">${T(fr, en)}</button>`).join('')}</div></div>
      <div class="ah-chart" role="img" aria-label="${T('Graphique', 'Chart')}"><div class="ah-grid"><i></i><i></i><i></i><i></i></div>${bars.map(x => `<div class="ah-col${x.on ? ' on' : ''}" title="${f(x.v)}"><span class="ah-bw"><em style="height:${x.v ? Math.max(4, Math.round(x.v / mx * 100)) : 0}%"></em></span><small>${esc(x.l)}</small></div>`).join('')}</div></div>
    <div class="card sh-card ah-cal"><div class="ah-ch"><b>${esc(monthTitle)}</b><span class="row" style="gap:4px"><button class="sh-round ghost ah-nav" data-act="ah-mo" data-k="${k}" data-d="-1" aria-label="${T('Mois précédent', 'Previous month')}">${ic('chevl', 18)}</button><button class="sh-round ghost ah-nav nx" data-act="ah-mo" data-k="${k}" data-d="1" aria-label="${T('Mois suivant', 'Next month')}">${ic('chevr', 18)}</button></span></div>
      <div class="ah-grid7">${cells}</div></div>
    <div class="sh-h"><h3 style="text-transform:capitalize">${esc(listTitle)}</h3>${st.sel ? `<button class="linkbtn small" data-act="ah-day" data-k="${k}" data-d="${st.sel}">${T('Tout le mois', 'Whole month')}</button>` : ''}</div>
    ${list.length ? `<div class="card sh-card ah-list">${list.slice(0, 40).map(row).join('')}</div>` : `<p class="muted ah-empty">${st.sel ? T('Rien ce jour-là.', 'Nothing that day.') : T('Rien ce mois-ci pour l’instant.', 'Nothing this month yet.')}</p>`}</div>`;
}

function sysStatsCard() { // Big 3, heures, série, médailles : tes vrais résultats, dans Statistiques
  const me = medalsEarned(), {st, defs} = me, n = Object.keys(me.got).length, fmtN = v => Math.round(v).toLocaleString(LOC());
  return `<div class="card sysw" style="padding:10px 10px 12px"><div class="sysstats" style="margin-top:0"><div data-act="stat-info" data-k="for"><span>${T('BIG 3', 'BIG 3')}</span><b>${fmtN(st.b3)}</b><i>${U()}</i></div><div data-act="stat-info" data-k="end"><span>${T('HEURES', 'HOURS')}</span><b>${fmtN(st.hr)}</b><i>h</i></div><div data-act="stat-info" data-k="con"><span>${T('SÉRIE', 'STREAK')}</span><b>${st.wk}</b><i>${T('sem.', 'wk')}</i></div><div data-act="stat-info" data-k="med"><span>${T('MÉDAILLES', 'MEDALS')}</span><b>${n}</b><i>/ ${defs.length}</i></div></div></div>`;
}

function calRing(d) { /* anneau : parts au prorata du temps, ou plein si un filtre est actif */
  if (!calOn(d)) return '';
  if (histF !== 'all') return `var(--c-${histF})`;
  const tot = ACT_K.reduce((a, k) => a + d[k], 0); let acc = 0;
  return `conic-gradient(${ACT_K.filter(k => d[k] > 0).map(k => { const a = acc / tot * 360; acc += d[k]; return `var(--c-${k}) ${a.toFixed(1)}deg ${(acc / tot * 360).toFixed(1)}deg`; }).join(',')})`;
}

function calLabel(d) { /* muscu d'abord ; avec un filtre, le nom de cette activité */
  const its = calItems(d);
  const main = histF !== 'all' ? its[0] : its.find(it => it.kind === 'lift') || its.slice().sort((a, b) => d[b.kind] - d[a.kind])[0];
  return main ? esc(main.n) + (its.length > 1 ? ' +' + (its.length - 1) : '') : '';
}

function calBar(withWd) {
  const sw = streakWeeks(), ser = isEN() ? `Streak: <b>${sw}</b> week${sw > 1 ? 's' : ''}` : `Série de <b>${sw}</b> semaine${sw > 1 ? 's' : ''}`;
  return `<div class="calsticky"><div class="calbar"><div>${ic('flame', 18)} ${ser}</div></div><div class="calf">${histChips()}</div>${withWd ? `<div class="calwd">${calWd().map(d => `<span>${d}</span>`).join('')}</div>` : ''}</div>`;
}

function calCell(k, d, num, today, cls = '') {
  const on = calOn(d);
  return `<button class="cday ${on ? 'has' : ''} ${k === today ? 'today' : ''} ${cls}" ${on ? `data-act="cal2-day" data-d="${k}" style="--ring:${calRing(d)}"` : 'tabindex="-1"'}><span class="dn">${num}</span>${on ? `<span class="dl">${calLabel(d)}</span>` : ''}</button>`;
}

function vCal2() {
  if (calMode === 'year') return vCalYear();
  if (calMode === 'day') return vCalDay();
  if (calMode === 'week') return vCalWeek();
  const byDay = actByDay(), max = calMaxMonths();
  if (calMonths > max) calMonths = Math.max(1, max);
  let h = calBar(true) + calLegend() + (calMonths < max ? `<button class="calmore" id="calmore" data-act="cal-more">${T('Afficher les mois précédents', 'Show previous months')}</button>` : '');
  const now = new Date(), today = dkey(now);
  for (let i = calMonths - 1; i >= 0; i--) {
    const first = new Date(now.getFullYear(), now.getMonth() - i, 1), Y = first.getFullYear(), M = first.getMonth();
    const days = new Date(Y, M + 1, 0).getDate(), lead = wOff(first);
    h += `<h3 class="mtitle" id="m-${Y}-${M + 1}">${first.toLocaleDateString(LOC(), {month: 'long', year: 'numeric'})}</h3><div class="cal2">`;
    for (let j = 0; j < lead; j++) h += '<div></div>';
    for (let d = 1; d <= days; d++) { const k = `${Y}-${pad2(M + 1)}-${pad2(d)}`; h += calCell(k, byDay[k], d, today); }
    h += '</div>';
  }
  return h + `<button class="btn sm block" data-act="hist-new" style="margin-top:16px">＋ ${T('Ajouter une séance oubliée', 'Add a missed workout')}</button>`;
}

function vCalDay() {
  const byDay = actByDay(), dd = new Date(); dd.setDate(dd.getDate() + calOff); const k = dkey(dd), d = byDay[k], its = calItems(d);
  const tot = d ? ACT_K.filter(x => histF === 'all' || x === histF).reduce((a, x) => a + d[x], 0) : 0;
  const lbl = calOff === 0 ? T('Aujourd\'hui', 'Today') : calOff === -1 ? T('Hier', 'Yesterday') : dd.toLocaleDateString(LOC(), {weekday: 'long', day: 'numeric', month: 'long'});
  return calBar(false) + `<div class="calnav"><button class="btn sm" data-act="cal-off" data-d="-1" aria-label="${T('Jour précédent', 'Previous day')}">${ic('chevl', 18)}</button><h3>${lbl}</h3><button class="btn sm" data-act="cal-off" data-d="1" ${calOff >= 0 ? 'disabled style="visibility:hidden"' : ''} aria-label="${T('Jour suivant', 'Next day')}">${ic('chevr', 18)}</button></div>
    <div class="card calday"><div class="calbig" style="--ring:${calRing(d) || 'var(--line)'}"><b>${calMinTxt(tot)}</b><span class="muted small">${T('au total', 'in total')}</span></div><div class="calsps">${calSplit([d]) || `<p class="muted small" style="margin:0">${T('Rien ce jour-là.', 'Nothing that day.')}</p>`}</div></div>${calList(its)}`;
}

function vCalWeek() {
  const byDay = actByDay(), ws = weekStart(new Date()); ws.setDate(ws.getDate() + calOff * 7); const today = dkey(new Date());
  const ks = Array.from({length: 7}, (_, i) => { const a = new Date(ws); a.setDate(a.getDate() + i); return a; });
  const ds = ks.map(a => byDay[dkey(a)]), its = ds.flatMap(d => calItems(d));
  const fd = a => a.toLocaleDateString(LOC(), {day: 'numeric', month: 'short'});
  const lbl = calOff === 0 ? T('Cette semaine', 'This week') : calOff === -1 ? T('La semaine dernière', 'Last week') : `${fd(ks[0])} – ${fd(ks[6])}`;
  return calBar(true) + `<div class="calnav"><button class="btn sm" data-act="cal-off" data-d="-1" aria-label="${T('Semaine précédente', 'Previous week')}">${ic('chevl', 18)}</button><h3>${lbl}</h3><button class="btn sm" data-act="cal-off" data-d="1" ${calOff >= 0 ? 'disabled style="visibility:hidden"' : ''} aria-label="${T('Semaine suivante', 'Next week')}">${ic('chevr', 18)}</button></div>
    <div class="cal2 calwk">${ks.map((a, i) => calCell(dkey(a), ds[i], a.getDate(), today)).join('')}</div>
    <div class="card calsps calwks"><p class="small muted" style="margin:0 0 6px">${its.length} ${T(its.length > 1 ? 'activités' : 'activité', its.length !== 1 ? 'activities' : 'activity')}</p>${calSplit(ds) || ''}</div>${calList(its)}`;
}

function vCalYear() {
  const byDay = actByDay(), Y = calYear, today = dkey(new Date());
  const yrs = [...S.history, ...(S.stretchLog || []), ...(S.medLog || [])].map(h => new Date(h.date).getFullYear()).filter(Boolean), minY = Math.min(new Date().getFullYear(), ...yrs), maxY = new Date().getFullYear();
  let tot = 0, act = 0;
  let g = '';
  for (let M = 0; M < 12; M++) {
    const first = new Date(Y, M, 1), days = new Date(Y, M + 1, 0).getDate(), lead = wOff(first);
    let cells = '', n = 0;
    for (let j = 0; j < lead; j++) cells += '<i></i>';
    for (let d = 1; d <= days; d++) {
      const k = `${Y}-${pad2(M + 1)}-${pad2(d)}`, dd = byDay[k], c = calItems(dd).length;
      if (c) { n += c; act++; }
      cells += `<i class="${c ? 'has' : ''} ${k === today ? 'today' : ''}"${c ? ` style="background:${calRing(dd)}"` : ''}>${d}</i>`;
    }
    tot += n;
    g += `<button class="ymon" data-act="cal-ym" data-y="${Y}" data-m="${M}"><b>${first.toLocaleDateString(LOC(), {month: 'long'})}</b><div class="ymg">${cells}</div><span class="yc">${n ? (isEN() ? `${n} activit${n > 1 ? 'ies' : 'y'}` : `${n} activité${n > 1 ? 's' : ''}`) : '—'}</span></button>`;
  }
  return calBar(false) + calLegend() + `<div class="yhead"><button class="btn sm" data-act="cal-yr" data-d="-1" ${Y <= minY ? 'disabled style="visibility:hidden"' : ''}>‹</button><h3>${Y}</h3><button class="btn sm" data-act="cal-yr" data-d="1" ${Y >= maxY ? 'disabled style="visibility:hidden"' : ''}>›</button></div>
    <p class="muted small ysum">${isEN() ? `${tot} activit${tot > 1 ? 'ies' : 'y'} · ${act} active day${act > 1 ? 's' : ''}` : `${tot} activité${tot > 1 ? 's' : ''} · ${act} jour${act > 1 ? 's' : ''} actif${act > 1 ? 's' : ''}`}</p>
    <div class="ygrid">${g}</div>`;
}
