/* ===================== Séances passées → routines dans un dossier ===================== */
var selH = null; // Set des séances cochées
const HVIEWS = ['history', 'profile'];
function selHStart(id) { selR = null; selX = null; selH = new Set(id ? [id] : []); render(); selHBar(); }
function selHEnd() { selH = null; const b = $('#selbar'); if (b) b.remove(); document.body.classList.remove('selon'); render(); }
function selHBar() {
  let b = $('#selbar'); document.body.classList.toggle('selon', !!selH); if (!selH) { if (b) b.remove(); return; }
  if (!b) { b = document.createElement('div'); b.id = 'selbar'; document.body.appendChild(b); }
  const n = selH.size;
  b.innerHTML = `<span><b>${n}</b> ${T(n > 1 ? 'séances' : 'séance', n > 1 ? 'workouts' : 'workout')}</span>
    <button class="btn sm" data-act="h2r-sel" ${n ? '' : 'disabled'}>📁 ${T('En routines', 'As routines')}</button>
    <button class="btn sm danger" data-act="selh-del" ${n ? '' : 'disabled'} aria-label="${T('Supprimer', 'Delete')}">🗑</button>
    <button class="btn sm ghost" data-act="selh-end" aria-label="${T('Terminer', 'Done')}">✕</button>`;
}
/* Une séance par nom (la plus récente) : pour recréer ses routines après un import de Hevy */
function h2rLatest() {
  const m = new Map(); S.history.slice().sort((a, b) => new Date(b.date) - new Date(a.date)).forEach(x => { const k = norm(x.routineName); if (!m.has(k)) m.set(k, x.id); });
  selHStart(); [...m.values()].forEach(id => selH.add(id)); render(); selHBar(); h2rModal([...selH]);
}
function h2rModal(ids) {
  const hs = ids.map(id => S.history.find(x => x.id === id)).filter(Boolean); if (!hs.length) return;
  window._h2r = hs.map(x => x.id);
  const one = hs.length === 1, fs = folders();
  modal(`<div class="row between"><h2 style="margin:0">📁 ${one ? T('Créer une routine', 'Create a routine') : T(`Créer ${hs.length} routines`, `Create ${hs.length} routines`)}</h2><button class="btn sm" data-act="close">✕</button></div>
    <p class="muted small">${T('Les exercices, les séries, les répétitions et les charges de ' + (one ? 'cette séance' : 'ces séances') + ' deviennent ' + (one ? 'une routine' : 'des routines') + ' prête' + (one ? '' : 's') + ' à refaire. Ton historique ne change pas.', 'The exercises, sets, reps and weights of ' + (one ? 'this workout become a routine' : 'these workouts become routines') + ' ready to use again. Your history doesn’t change.')}</p>
    ${one ? `<label>${T('Nom de la routine', 'Routine name')}</label><input id="h2n" value="${esc(hs[0].routineName)}">` : `<div class="small" style="margin:6px 0">${hs.map(x => '• ' + esc(x.routineName) + ` <span class="muted">(${dateFr(x.date)})</span>`).join('<br>')}</div>`}
    <label>${T('Dans quel dossier?', 'Which folder?')}</label>
    <select id="h2f">${fs.map(f => `<option>${esc(f)}</option>`).join('')}<option value="__new" ${fs.length ? '' : 'selected'}>＋ ${T('Nouveau dossier…', 'New folder…')}</option></select>
    <input id="h2nf" placeholder="${T('Nom du nouveau dossier', 'New folder name')}" style="margin-top:8px;${fs.length ? 'display:none' : ''}">
    <button class="btn primary block" data-act="h2r-ok" style="margin-top:14px">${T('Créer', 'Create')}</button>`);
  const sel = $('#h2f'), nf = $('#h2nf');
  sel.addEventListener('change', () => { nf.style.display = sel.value === '__new' ? '' : 'none'; if (sel.value === '__new') nf.focus(); });
}
function h2rMake(hh, n, f) { // une séance de l'historique devient une routine (mêmes exercices, séries et charges)
  return {id: uid(), name: n, folder: f, exercises: hh.exercises.map(e => {
    const o = {name: e.name, sets: 0, reps: '', weight: '', note: '', sl: e.sets.map(s => { const x = {w: s.w, r: String(s.r)}; if (s.t === 'W' || s.t === 'D') x.t = s.t; if (s.u) x.u = s.u; return x; })};
    if (e.ss) o.ss = e.ss; if (e.rest) o.rest = e.rest; return syncSummary(o);
  })};
}
function h2rNames() { const m = new Map(); S.history.slice().sort((a, b) => new Date(b.date) - new Date(a.date)).forEach(x => { const k = norm(x.routineName || ''); if (k && !m.has(k)) m.set(k, x); }); return [...m.values()]; }
function h2rAuto(f) { // à l'accueil, sans fenêtre : la dernière séance de chaque nom devient une routine
  const hs = h2rNames(); if (!hs.length) return 0; if (!folders().includes(f)) { S.folders = S.folders || []; S.folders.push(f); }
  const taken = new Set(S.routines.filter(r => inFolder(r, f)).map(r => norm(r.name)));
  hs.reverse().forEach(hh => { let n = hh.routineName, base = n, k = 2; while (taken.has(norm(n))) n = `${base} (${k++})`; taken.add(norm(n)); S.routines.push(h2rMake(hh, n, f)); });
  return hs.length;
}
function h2rApply() {
  const sel = $('#h2f'); let f = sel.value === '__new' ? ($('#h2nf').value || '').trim() : sel.value;
  if (!f) { toast(T('Écris le nom du nouveau dossier', 'Type the new folder name')); return; }
  if (!folders().includes(f)) { S.folders = S.folders || []; S.folders.push(f); }
  const hs = window._h2r.map(id => S.history.find(x => x.id === id)).filter(Boolean).sort((a, b) => new Date(a.date) - new Date(b.date));
  const one = hs.length === 1, taken = new Set(S.routines.filter(r => inFolder(r, f)).map(r => norm(r.name)));
  hs.forEach(hh => {
    let n = one ? (($('#h2n') || {}).value || '').trim() || hh.routineName : hh.routineName, base = n, k = 2;
    while (taken.has(norm(n))) n = `${base} (${k++})`;
    taken.add(norm(n));
    S.routines.push(h2rMake(hh, n, f));
  });
  S.settings.folded = S.settings.folded || {}; delete S.settings.folded[f];
  save(); closeAll(); if (selH) selHEnd(); else render();
  toast(T(`📁 ${hs.length} routine${hs.length > 1 ? 's' : ''} ajoutée${hs.length > 1 ? 's' : ''} dans « ${f} »`, `📁 ${hs.length} routine${hs.length > 1 ? 's' : ''} added to “${f}”`));
}


/* ===================== Fin de séance : mettre la routine à jour? ===================== */
function routineChanges(a, r) {
  if (!r) return [];
  const ch = [], key = x => norm(x.orig || x.name), RE = r.exercises, WE = a.exercises;
  WE.forEach(x => { if (x.orig && norm(x.orig) !== norm(x.name)) ch.push(T(`« ${x.orig} » remplacé par « ${x.name} »`, `“${x.orig}” replaced with “${x.name}”`)); });
  WE.forEach(x => { if (!x.orig) ch.push(T(`Ajouté : ${x.name}`, `Added: ${x.name}`)); });
  RE.forEach(y => { if (!WE.some(x => x.orig && norm(x.orig) === norm(y.name))) ch.push(T(`Retiré : ${y.name}`, `Removed: ${y.name}`)); });
  const ord = WE.filter(x => x.orig).map(x => norm(x.orig)), rord = RE.map(y => norm(y.name)).filter(n => ord.includes(n));
  if (ord.join('|') !== rord.join('|')) ch.push(T('Ordre des exercices', 'Exercise order'));
  const grp = (L, k) => { const m = {}; L.forEach(x => { if (x.ss) m[k(x)] = L.filter(y => y.ss === x.ss).map(k).sort().join('+'); }); return m; };
  const g1 = grp(RE, y => norm(y.name)), g2 = grp(WE, x => key(x));
  const ssDiff = [...new Set([...Object.keys(g1), ...Object.keys(g2)])].some(k => (g1[k] || '') !== (g2[k] || ''));
  if (ssDiff) ch.push(T('Supersets', 'Supersets'));
  WE.forEach(x => { const a0 = x.n0w != null ? x.n0w : x.n0, a1 = x.n0w != null ? x.sets.filter(s => s.t !== 'W').length : x.sets.length; if (x.orig && a0 != null && a1 !== a0) ch.push(T(`${x.name} : ${a0} → ${a1} séries`, `${x.name}: ${a0} → ${a1} sets`)); });
  WE.forEach(x => { const y = x.orig && RE.find(z => norm(z.name) === norm(x.orig)); if (y && (+x.rest || 0) !== (+y.rest || 0)) ch.push(T(`Repos de ${x.name}`, `${x.name} rest`)); });
  return [...new Set(ch)];
}
function applyRoutineUpdate() {
  const u = window._rtUpd; if (!u) return;
  const r = S.routines.find(x => x.id === u.rid); if (!r) return;
  const used = new Set();
  r.exercises = u.ex.map(x => {
    const base = x.orig && r.exercises.find((y, i) => !used.has(i) && norm(y.name) === norm(x.orig) && used.add(i));
    const changedSets = !base || norm(x.orig) !== norm(x.name) || x.sets.length !== x.n0;
    const o = base ? JSON.parse(JSON.stringify(base)) : {name: x.name, sets: 0, reps: '8-12', weight: '', note: ''};
    o.name = x.name;
    if (x.ss) o.ss = x.ss; else delete o.ss;
    if (x.rest) o.rest = x.rest; else delete o.rest;
    if (changedSets) {
      if (base && Array.isArray(base.sl) && norm(x.orig) === norm(x.name)) { const L = base.sl; o.sl = x.sets.map((s, i) => ({...(L[i] || L[L.length - 1])})); }
      else o.sl = x.sets.map(s => { const y = {w: s.w === '' || s.w == null ? '' : +s.w, r: String(s.r || s.ph || (base && base.reps) || '8-12')}; if (s.t === 'W' || s.t === 'D') y.t = s.t; return y; });
      syncSummary(o);
    }
    return o;
  });
  fixSS(r.exercises);
  window._rtUpd = null; save();
  const c = $('#rtupd'); if (c) c.innerHTML = `<b>✅ ${T('Routine mise à jour', 'Routine updated')}</b><p class="muted small" style="margin:4px 0 0">${T('Tes prochaines séances de « ' + esc(r.name) + ' » auront ces changements.', 'Your next “' + esc(r.name) + '” workouts will have these changes.')}</p>`;
}


