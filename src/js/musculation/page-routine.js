/* ---------- Page d'une routine ---------- */
let rtMetric = 'vol';
const routineSessions = r => S.history.filter(h => h.routineId === r.id || norm(h.routineName) === norm(r.name));
const BW_RE = /traction|\bdips?\b|pull.?up|chin.?up|pompe|push.?up|muscle.?up|inverted row|rowing invers/i;
const bwMemo = new Map();
const bwRaw = new Map();
function isBWEx(name) { const q = bwRaw.get(name); if (q !== undefined) return q; const k = norm(name); if (!bwMemo.has(k)) { const L = libEntry(name); bwMemo.set(k, (L && ['body weight', 'weighted'].includes(L.eq)) || BW_RE.test(name)); } const v = bwMemo.get(k); bwRaw.set(name, v); return v; }
function bwAt(iso) { if (S.settings.bwVol === false || !S.body.length) return 0; const d = dkey(iso); /* 12.248.0 : le jour d'ici, pas celui de Londres : une séance du soir prenait la pesée du lendemain */ let v = 0; for (const b of (PC.bodyS || (PC.bodyS = S.body.slice().sort((a, c) => a.d.localeCompare(c.d))))) { if (b.d <= d && +b.w > 0) v = +b.w; } return v || (+S.body.filter(b => +b.w > 0).sort((a, c) => a.d.localeCompare(c.d))[0]?.w || 0); }
const sessVol = h => { let bw = null; return h.exercises.reduce((t, e) => { const add = isBWEx(e.name) ? (bw ?? (bw = bwAt(h.date))) : 0; return t + work(e.sets).reduce((a, s) => a + (s.u === 's' ? 0 : ((+s.w || 0) + add) * (+s.r || 0)), 0); }, 0); };
const sessReps = h => h.exercises.reduce((t, e) => t + work(e.sets).reduce((a, s) => a + (s.u === 's' || s.u === 'c' ? 0 : (+s.r || 0)), 0), 0);
function routinePoints(r) {
  return routineSessions(r).map(h => ({d: h.date, v: rtMetric === 'vol' ? sessVol(h) : rtMetric === 'reps' ? sessReps(h) : (+h.duration || 0)}));
}
function setTable(e) {
  let n = 0; const lw = liveWeights(e);
  return `<table class="stbl"><thead><tr><th>SÉRIE</th><th>${U().toUpperCase()}</th><th>${isTimed(e) ? 'DURÉE (SEC)' : T('RÉPÉTITIONS', 'REP RANGE')}</th></tr></thead><tbody>${setsOf(e).map((s, i) =>
    `<tr><td>${s.t === 'W' ? '<b style="color:var(--warm)">É</b>' : s.t === 'D' ? '<b style="color:var(--drop)">D</b>' : ++n}</td><td>${(lw[i] ?? s.w) === '' || (lw[i] ?? s.w) == null ? '—' : esc(lw[i] ?? s.w)}</td><td>${esc(s.r || '—')}</td></tr>`).join('')}</tbody></table>`;
}
function vRoutineDetail() {
  const r = S.routines.find(x => x.id === cur().rid);
  if (!r) { setRoot('train'); return vTrain(); }
  const ss = routineSessions(r), lastH = ss[ss.length - 1];
  const chips = [['vol', 'Volume'], ['reps', 'Réps'], ['dur', 'Durée']].map(([k, l]) => `<button class="chip ${rtMetric === k ? 'on' : ''}" data-act="rt-metric" data-m="${k}">${l}</button>`).join('');
  return `<h2 style="font-size:22px">${esc(r.name)}</h2>
    <p class="muted small" style="margin:0 0 12px">📁 ${esc(r.folder || DEF_FOLDER)} · ${r.exercises.length} exercice${r.exercises.length > 1 ? 's' : ''}${lastH ? ' · dernière fois le ' + dateFr(lastH.date) : ''}</p>
    <button class="btn primary block" data-act="start" data-rid="${r.id}">${ic('play', 16)} ${T('Démarrer la routine', 'Start the routine')}</button>${expressBtn(r)}<div style="margin-top:8px">${coachQBtn('rt', r.id)}</div>
    <div class="card" style="margin-top:12px">${ss.length ? '<canvas id="chart"></canvas>' : '<div class="empty">Le graphique apparaîtra après ta première séance de cette routine.</div>'}
      <div class="chips" style="margin-bottom:0">${chips}</div></div>
    <div class="row between" style="margin:16px 0 0"><span class="muted">Exercices</span><button class="linkbtn" data-act="edit-routine" data-rid="${r.id}">Modifier la routine</button></div>
    ${r.exercises.map(e => `<div class="rex ${e.ss ? 'ssl' : ''}" ${ssSty(e)}>
      <div class="row" style="gap:12px">${thumb(e.name, 48)}<span class="exlink acc" data-act="go" data-v="exdetail" data-n="${esc(e.name)}">${esc(exerciseLabel(e.name))}</span>${e.ss ? ` <span class="sspill sm" ${ssSty(e)}>Superset</span>` : ''}${e.vid ? `<span style="margin-left:auto">${vidBtn(e.vid, e.vt)}</span>` : ''}</div>
      ${exNote(e.name) ? `<div class="last">📌 ${esc(exNote(e.name))}</div>` : ''}
      ${stagBtn(e.name)}
      <div class="last" style="margin:8px 0">⏱ Minuteur de repos : ${e.rest ? fmtRest(e.rest) : 'par défaut (' + fmtRest(+S.settings.rest || 150) + ')'}</div>
      ${setTable(e)}</div>`).join('')}
    ${r.exercises.length ? '' : '<div class="empty">Aucun exercice. Touche « Modifier la routine ».</div>'}`;
}

/* ---------- Éditeur visuel de routine ---------- */
let rdraft = null, rdirty = false;
function editRoutine(rid, folder) {
  const r = S.routines.find(x => x.id === rid);
  rdraft = r ? {id: r.id, name: r.name, folder: r.folder || DEF_FOLDER, exercises: r.exercises.map(e => { const lw = liveWeights(e), sl = clone(setsOf(e)).map((x, i) => ({...x, w: lw[i] ?? x.w})); return {...clone(e), note: exNote(e.name), sl, _w0: JSON.stringify(sl.map(x => String(x.w ?? '')))}; })}
             : {id: null, name: '', folder: folder || DEF_FOLDER, exercises: []};
  rdirty = false; go('redit');
}
function vRoutineEditor() {
  const d = rdraft;
  if (!d) { setRoot('train'); return vTrain(); }
  const RS = [['', T('Défaut', 'Default') + ' · ' + fmtRest(+S.settings.rest || 150)], ['off', 'Désactivé'], ...REST_OPTS.map(v => [v, fmtRest(v)])];
  const fl = folders(); if (!fl.includes(d.folder)) fl.push(d.folder);
  rdWas = rdWide();
  const body = vRoutineEditor0(d, RS, fl);
  return rdWas ? `<div class="rdwide">${rdCatHtml()}<div class="rdmain">${body}</div></div>` : body;
}
function vRoutineEditor0(d, RS, fl) {
  return `<label>${T('Nom de la routine', 'Routine name')}</label><input class="tinput" data-rd="name" placeholder="${T('Nom de la routine', 'Routine name')}" value="${esc(d.name)}">
    ${d.cl ? `<p class="small muted" style="margin:8px 2px 0">${d.cl === PT_MOD ? T('Ce modèle ne s’ajoute pas à tes propres routines.', 'This template isn’t added to your own routines.') : T(`Pour ${esc(ptNm(d.cl))} seulement. Cette routine ne s’ajoute pas à tes propres routines.`, `For ${esc(ptNm(d.cl))} only. This routine isn’t added to your own.`)}</p>` : `<label>${T('Dossier', 'Folder')}</label><select data-rd="folder">${fl.map(f => `<option ${f === d.folder ? 'selected' : ''}>${esc(f)}</option>`).join('')}<option value="__new">＋ ${T('Nouveau dossier…', 'New folder…')}</option></select>`}
    <div class="gap"></div>
    ${d.exercises.length ? '' : `<div class="empty">${T('Commence par ajouter un exercice.', 'Start by adding an exercise.')}</div>`}
    ${d.exercises.map((e, ei) => {
      const rv = e.rest > 0 ? String(e.rest) : e.rest === -1 ? 'off' : '';
      let n = 0;
      return `<div class="card ${e.ss ? 'ss' : ''}" ${ssSty(e)}>
      <div class="row between"><div class="row" style="gap:10px;min-width:0">${thumb(e.name, 44)}<span class="exlink acc" data-act="exo" data-n="${esc(e.name)}">${esc(e.name)}</span></div><button class="btn sm ghost" data-act="rd-ex-menu" data-e="${ei}" aria-label="Options de l'exercice">⋯</button></div>
      ${e.ss ? `<span class="sspill" style="margin-top:8px">Superset</span>` : ''}${d.cl ? ptCrLast(e.name) : ''}
      <input class="ninput" data-rdnote="${ei}" placeholder="${d.cl ? T('Consigne pour ton client…', 'Instruction for your client…') : T('📌 Note (gardée pour cet exercice dans toutes tes routines)…', '📌 Note (kept for this exercise in every routine)…')}" value="${esc(e.note || '')}">
      <div class="row between" style="margin-top:10px"><span class="small muted">⏱ Minuteur de repos</span><select style="width:170px" data-rdrest="${ei}">${RS.map(([v, l]) => `<option value="${v}" ${rv === String(v) ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
      <div class="colhead c3"><span>SÉRIE</span><span>${U().toUpperCase()}</span><span>${isTimed(e) ? 'DURÉE (SEC)' : T('RÉPÉTITIONS', 'REP RANGE')}</span><span></span></div>
      ${e.sl.map((s, si) => `<div class="setrow c3">
        <button class="nb t-${s.t || 'N'}" data-act="rd-set-type" data-e="${ei}" data-s="${si}" aria-label="Type de série">${s.t === 'W' ? 'É' : s.t === 'D' ? 'D' : ++n}</button>
        <input inputmode="decimal" placeholder="—" value="${esc(weightText(s.w) ?? '')}" data-rdw="${ei}" data-s="${si}">
        <div class="rng">${(() => { const [lo, hi] = String(s.r ?? '').split('-'); return `<input inputmode="numeric" placeholder="${isTimed(e) ? '30' : '8'}" value="${esc(lo || '')}" data-rdlo="${ei}" data-s="${si}"><span>${T('à', 'to')}</span><input inputmode="numeric" placeholder="${isTimed(e) ? '60' : '12'}" value="${esc(hi || '')}" data-rdhi="${ei}" data-s="${si}">`; })()}</div>
        <button class="check" data-act="rd-set-del" data-e="${ei}" data-s="${si}" aria-label="Supprimer la série">✕</button></div>`).join('')}
      <button class="btn sm block" style="margin-top:10px" data-act="rd-add-set" data-e="${ei}">＋ Ajouter une série</button>
    </div>`; }).join('')}
    <button class="btn primary block" data-act="rd-add-ex">＋ Ajouter un exercice</button>
    <div class="gap"></div>
    ${d.exercises.length ? `<button class="btn block" data-act="rd-smart" style="margin-bottom:8px">⚡ ${T('Plan automatique : échauffements et échec', 'Automatic plan: warm-ups and failure')}</button>
    <div class="grid2"><button class="btn" data-act="rd-reorder">↕ ${T('Réorganiser', 'Reorder')}</button><button class="btn" data-act="rd-text">${ic('file', 17)} ${T('Mode texte / IA', 'Text / AI mode')}</button></div>`
      : `<button class="btn block" data-act="rd-text">${ic('file', 17)} ${T('Mode texte / IA', 'Text / AI mode')}</button>`}
    <button class="linkbtn rdtips" data-act="rd-tips">${ic('info', 16)} ${T('Astuces de séries', 'Set tips')}</button>
    ${d.id && d.cl ? `<button class="btn danger block" data-act="pt-cr-del">${T('Supprimer la routine', 'Delete routine')}</button>` : d.id ? `<button class="btn danger block" data-act="del-routine" data-rid="${d.id}">Supprimer la routine</button>` : ''}`;
}
function openRdExMenu(ei) {
  const L2 = rdraft.exercises, e = L2[ei];
  modal(`<div class="row between"><h2>${esc(e.name)}</h2><button class="btn sm" data-act="close">✕</button></div>
    <div class="menu" style="margin-top:10px">
      <button class="btn block" data-act="exo" data-n="${esc(e.name)}">🎞 Voir l'exercice</button>
      <button class="btn block" data-act="rd-ex-replace" data-e="${ei}">🔄 Remplacer l'exercice</button>
      <button class="btn block" data-act="rd-reorder">↕ Réorganiser</button>
      <button class="btn block" data-act="rd-timed" data-e="${ei}">⏱ Exercice en durée : ${isTimed(e) ? 'oui' : 'non'}</button>
      ${e.ss ? `<button class="btn block" data-act="rd-ex-ss-off" data-e="${ei}">⛓ Retirer du superset</button>` : ''}
      ${L2.length > 1 ? `<button class="btn block" data-act="rd-ss-pick" data-e="${ei}">⛓ Superset avec…</button>` : ''}
      <button class="btn danger block" data-act="rd-ex-del" data-e="${ei}">Retirer l'exercice</button>
    </div>`);
}
const draftRoutine = () => ({name: rdraft.name.trim() || 'Nouvelle routine', exercises: rdraft.exercises.map(e => syncSummary(clone(e)))});
function openDraftText() {
  modal(`<h2>Mode texte / IA</h2>
    <p class="muted small">Format : <code>- Exercice | séries x reps | charge | note | R:90 | SS:A</code>. Copie pour l'IA, puis colle sa réponse ici et touche Appliquer.</p>
    <textarea id="rdTa">${esc(routineToText(draftRoutine()))}</textarea>
    <div class="row wrap" style="margin-top:10px">
      <button class="btn" data-act="rd-text-ai">${ic('bot', 16)} ${T('Copier pour une autre IA', 'Copy for another AI')}</button>
      <button class="btn" data-act="close">Annuler</button>
      <button class="btn primary" style="flex:1" data-act="rd-text-ok">Appliquer</button>
    </div>`);
}
function applyDraftText() {
  const res = parseText($('#rdTa').value, rdraft.name || 'Nouvelle routine');
  if (!res.length) { toast('Aucun exercice reconnu'); return; }
  const x = res[0];
  rdraft.name = x.name;
  rdraft.exercises = x.exercises.map(ne => {
    const old = rdraft.exercises.find(o => exerciseKey(o.name) === exerciseKey(ne.name));
    if (old) { const os = syncSummary(clone(old)); if (os.rest && !ne.rest) ne.rest = os.rest; if (os.vid && !ne.vid) { ne.vid = os.vid; if (os.vt != null) ne.vt = os.vt; } if (os.sl && +os.sets === +ne.sets && String(os.reps) === String(ne.reps) && String(os.weight ?? '') === String(ne.weight ?? '')) ne.sl = os.sl; }
    return {...ne, sl: clone(setsOf(ne))};
  });
  rdirty = true; closeModal(); render(); toast('✅ Texte appliqué (pas encore enregistré)');
}
function saveRoutineDraft() {
  const d = rdraft; if (!d) return; if (d.cl) { ptCrSave(); return; } /* routine d'un client : src/js/entraineur/programme-client.js */
  const now = new Date().toISOString();
  d.exercises.forEach(e => setExNote(e.name, e.note || ''));
  const exs = d.exercises.map(e => { const o = clone(e); o.sl = (o.sl || []).filter(s => s); if (o.rest == null) delete o.rest; if (o._w0 === undefined || o._w0 !== JSON.stringify(o.sl.map(x => String(x.w ?? '')))) o.wAt = now; delete o._w0; if (!o.note) delete o.note; return syncSummary(o); });
  const name = d.name.trim() || 'Nouvelle routine';
  if (!S.folders.includes(d.folder)) S.folders.push(d.folder);
  let id = d.id;
  if (id) { const r = S.routines.find(x => x.id === id); if (r) { r.name = name; r.folder = d.folder; r.exercises = exs; } else id = null; }
  if (!id) { id = uid(); S.routines.push({id, name, folder: d.folder, exercises: exs}); }
  save(); rdirty = false; rdraft = null;
  stack.pop();
  if (cur().v !== 'routine') stack.push({v: 'routine', rid: id});
  render(); window.scrollTo(0, 0); toast('💾 Routine enregistrée');
}

