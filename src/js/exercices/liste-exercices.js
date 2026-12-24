/* ---------- Exercices ---------- */
let exQ = '', exMetric = '1rm';
function allExNames() {
  const m = new Map();
  S.history.forEach(h => {
    for (const e of sessionExercises(h.exercises)) {
      const k = exerciseKey(e.name), r = m.get(k) || {name: e.name, n: 0, last: h.date};
      r.n++; if (h.date > r.last) r.last = h.date;
      m.set(k, r);
    }
  });
  S.routines.forEach(r => r.exercises.forEach(e => { const k = exerciseKey(e.name); if (!m.has(k)) m.set(k, {name: e.name, n: 0, last: null}); }));
  return [...m.values()].sort((a, b) => a.name.localeCompare(b.name, 'fr'));
}
function exListHtml() {
  const q = norm(exQ), L2 = allExNames().filter(x => !q || exerciseSearchMatches(x.name, q));
  const mineH = L2.length ? L2.map(x => `<button class="mrow" data-act="go" data-v="exdetail" data-n="${esc(x.name)}">${thumb(x.name, 40)}<span style="flex:1;min-width:0"><b>${esc(exerciseLabel(x.name))}</b><br><span class="muted small">${x.n ? x.n + ' séance' + (x.n > 1 ? 's' : '') + ' · dernière : ' + dateFr(x.last) : 'Pas encore fait'}</span></span><span class="muted">›</span></button>`).join('') : '';
  let libH = '';
  if (q) { // aussi dans la bibliothèque : les exercices que tu n'as pas encore faits
    const mine = new Set(L2.map(x => exerciseId(x.name)).filter(Boolean)), L = searchLib(exQ, {limit: 300}).filter(x => !mine.has(canonicalExId(x.id))).sort((x, y) => (rdOf(y) ? 1 : 0) - (rdOf(x) ? 1 : 0)).slice(0, 20);
    if (L.length) libH = `<div class="pkh" style="margin:12px 0 6px">${T('Dans la bibliothèque', 'In the library')}</div>` + L.map(x => `<button class="mrow" data-act="go" data-v="exdetail" data-n="${esc(x.name)}">${thumbL(x, 40)}<span style="flex:1;min-width:0"><b>${esc(exerciseLabel(x.name))}</b><br><span class="muted small">${esc([x.p.map(m => musN(m)).join(', '), eqN(x.eq)].filter(Boolean).join(' · '))}</span></span><span class="muted">›</span></button>`).join('');
  }
  if (!mineH && !libH) return `<div class="empty">${T('Aucun exercice trouvé.', 'No exercise found.')}</div>`;
  return (mineH ? (q ? `<div class="pkh" style="margin:0 0 6px">${T('Mes exercices', 'My exercises')}</div>` : '') + mineH : '') + libH;
}
function vExList() {
  return `<input id="exq" placeholder="Rechercher un exercice…" value="${esc(exQ)}" autocomplete="off"><div class="gap"></div><div id="exlist">${exListHtml()}</div>
    <button class="btn block" data-act="lib-browse" style="margin-top:10px">📚 ${T('Parcourir la bibliothèque', 'Browse the library')}</button>`;
}
/* Séances d'un exercice : index construit une fois par affichage (avant : tout l'historique relu pour chaque exercice) */
/* 12.269.0 : pendant une séance, l'historique ne bouge pas : son index par exercice et la stagnation restent gardés d'une série cochée à l'autre (WC),
   au lieu d'être refaits à chaque toucher. Vidé dès qu'un autre écran s'affiche (render) ou que l'historique change (autre tableau, longueur, dernière séance, jour, réglages lus). */
let WC = null;
function wcGet() {
  try {
    if (!S.active || cur().v !== 'workout') { WC = null; return null; }
    const h = S.history, st = S.settings, k = [h.length, h.length ? h[h.length - 1].id : '', dkey(new Date()), LOC(), st.unit || '', st.stagOff ? 1 : 0, JSON.stringify(st.stagIgn || {})].join('|');
    if (!WC || WC.h !== h || WC.k !== k) WC = {h, k};
    return WC;
  } catch (e) { WC = null; return null; }
}
function exSessions(name, includeWarmupsOnly = false) {
  const wc = wcGet(); if (!RC.exIdx && wc && wc.exIdx) RC.exIdx = wc.exIdx;
  if (!RC.exIdx) {
    const index = new Map();
    for (const h of S.history) {
      for (const e of sessionExercises(h.exercises)) {
        if (!e.sets.length) continue;
        const key = exerciseKey(e.name);
        if (!index.has(key)) index.set(key, []);
        index.get(key).push({h, e});
      }
    }
    RC.exIdx = index; if (wc) wc.exIdx = index;
  }
  const sessions = RC.exIdx.get(exerciseKey(name)) || [];
  return includeWarmupsOnly ? sessions.slice() : sessions.filter(({e}) => e.sets.some(s => !isW(s)));
}
function exPoints(name) {
  return exSessions(name).map(({h, e}) => {
    const ws = work(e.sets);
    const v = exMetric === '1rm' ? Math.max(...ws.map(s => e1rm(s.w, s.r))) : exMetric === 'max' ? Math.max(...ws.map(s => +s.w || 0))
      : exMetric === 'vol' ? ws.reduce((a, s) => a + (+s.w || 0) * (+s.r || 0), 0) : Math.max(...ws.map(s => +s.r || 0));
    return {d: h.date, v};
  }).filter(p => p.v > 0);
}
function vExDetail() {
  const name = cur().n, L = exerciseGuideEntry(name), ss = exSessions(name);
  const rec = computeRecords().find(r => exerciseKey(r.name) === exerciseKey(name));
  const pts = exPoints(name);
  const chips = [['1rm', '1RM estimé'], ['max', 'Charge max'], ['vol', 'Volume'], ['reps', 'Rép. max']].map(([k, l]) => `<button class="chip ${exMetric === k ? 'on' : ''}" data-act="ex-metric" data-m="${k}">${l}</button>`).join('');
  const wgb = (() => { const k = exercisePreference(S.exImgBy, name); return k ? wgBy(wgOf(k)) : ''; })(); /* 12.109.0 : auteur d'une image wger */
  return `<div class="card" style="text-align:center">${exMediaImg(name) ? `<img class="gifbig own" src="${exMediaImg(name)}" alt="" referrerpolicy="no-referrer">${wgb ? `<div class="small muted" style="margin-top:4px">${esc(wgb)}</div>` : ''}` : rdOf(L) ? `<img class="gifbig" src="${gifUrl(L)}" alt="" referrerpolicy="no-referrer" onerror="this.remove()">` : thumb(name, 96)}
      <h2 style="margin-top:8px">${esc(exerciseLabel(name))}</h2>
      ${L ? `<div class="chips" style="justify-content:center">${musChips(name, L)}</div>` : ''}
      <button class="btn sm" data-act="exo" data-n="${esc(name)}">📖 ${T('Instructions, photo et vidéo', 'Instructions, photo and video')}</button>${exYt(name) ? ` <a class="btn sm" href="${esc(exYt(name))}" target="_blank" rel="noopener">${ic('play', 16)} ${T('Vidéo', 'Video')}</a>` : ''}</div>
    ${rec ? `<div class="row" style="align-items:stretch;margin-bottom:12px">${rec.best ? `<div class="stat"><span class="muted small">Meilleure série</span><b class="pr">${DN(rec.best.w)}×${rec.best.r}</b></div><div class="stat"><span class="muted small">1RM estimé</span><b>${Math.round(rec.best.v)}</b></div><div class="stat"><span class="muted small">Charge max</span><b>${rec.heavy ? DN(rec.heavy.w) : '—'}</b></div>` : `<div class="stat"><span class="muted small">Rép. max</span><b class="pr">${rec.reps.r}</b></div><div class="stat"><span class="muted small">Séances</span><b>${rec.count}</b></div>`}</div>` : ''}
    ${stagBtn(name)}
    <div class="card">${pts.length ? '<canvas id="chart"></canvas>' : '<div class="empty">Pas encore de données pour ce graphique.</div>'}${exMetric === 'vol' ? '' : predictHtml(pts, exMetric === 'reps' ? 'reps' : 'w')}<div class="chips" style="margin-bottom:0">${chips}</div></div>
    ${maxTable(rec)}
    <p class="muted" style="margin:16px 0 8px">${T('Historique', 'History')}${sideOf(name) ? T(` · charges totales (${U()})`, ` · total weights (${U()})`) : ''}</p>
    ${ss.length ? ss.slice().reverse().slice(0, 30).map(({h, e}) => `<div class="card"><div class="row between"><b>${esc(h.routineName)}</b><span class="row" style="gap:6px"><span class="tag">${new Date(h.date).toLocaleDateString(LOC(), {day: 'numeric', month: 'short', year: 'numeric'})}</span><button class="btn sm" data-act="hist-edit" data-hid="${h.id}" aria-label="${T('Modifier', 'Edit')}">✏️</button></span></div>
      <div class="small" style="margin-top:6px">${(() => { let n = 0; return e.sets.map(s => `<div class="row between" style="padding:2px 0"><span class="muted">${s.t === 'W' ? 'Échauffement' : 'Série ' + (++n)}</span><span>${fmtSet(s, true, e.name)}</span></div>`).join(''); })()}</div></div>`).join('') : '<div class="empty">Tu n\'as pas encore fait cet exercice.</div>'}`;
}


