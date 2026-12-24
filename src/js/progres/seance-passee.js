/* ===================== Éditeur de séance passée ===================== */
let draft = null;
function openEditor(hid) {
  const h = S.history.find(x => x.id === hid); if (!h) return;
  draft = clone(h); showEditor();
}
function showEditor() {
  const html = editorHtml();
  const sh = $('#editorSheet');
  if (sh) sh.innerHTML = html; else modal(html, {id: 'editorSheet'});
}
function editorHtml() {
  const d = draft;
  return `<h2>${d.isNew ? 'Nouvelle séance' : 'Modifier la séance'}</h2>
    <label>Nom</label><input data-edm="routineName" value="${esc(d.routineName)}">
    <div class="grid2" style="grid-template-columns:minmax(0,1.9fr) minmax(0,1fr)"><div><label>Date et heure</label><input type="datetime-local" data-edm="date" value="${toLocalInput(d.date)}"></div>
    <div><label>Durée (min)</label><input inputmode="numeric" data-edm="duration" value="${esc(d.duration)}"></div></div>
    <div class="gap"></div>
    ${d.exercises.map((e, ei) => `<div class="card">
      <div class="row between"><h3>${exl(e.name)}</h3><button class="btn danger sm" data-act="ed-ex-del" data-e="${ei}">🗑</button></div>
      <div class="colhead"><span></span><span>${U()}${sideOf(e.name) ? T('/côté', '/side') : ''}</span><span>${e.sets.some(s => s.u === 'c') ? 'Min' : e.sets.some(s => s.u === 's') ? T('Sec', 'Sec') : 'Reps'}</span><span></span></div>
      ${e.sets.map((s, si) => `<div class="setrow">
        <button class="nb t-${s.t || 'N'} ${s.n ? 'hasn' : ''}" data-act="ed-set-menu" data-e="${ei}" data-s="${si}">${s.t === 'W' ? 'É' : s.t === 'D' ? 'D' : si + 1}</button>
        <input inputmode="decimal" value="${esc(wIn(e.name, s.w))}" placeholder="—" data-edw="w" data-e="${ei}" data-s="${si}">
        <input inputmode="numeric" value="${esc(s.r)}" data-edw="r" data-e="${ei}" data-s="${si}">
        <button class="check" data-act="ed-set-del" data-e="${ei}" data-s="${si}">🗑</button></div>`).join('')}
      <div class="row" style="margin-top:8px"><button class="btn sm" data-act="ed-add-set" data-e="${ei}">＋ Série</button></div>
    </div>`).join('')}
    <button class="btn block" data-act="ed-add-ex">＋ Ajouter un exercice</button>
    <div class="row" style="margin-top:14px"><button class="btn" data-act="close">Annuler</button><button class="btn primary" style="flex:1" data-act="ed-save">Enregistrer</button></div>`;
}
function saveEditor() {
  const d = draft;
  const exercises = d.exercises.map(e => ({...e, sets: e.sets.filter(s => +s.r > 0).map(s => ({
    ...s, w: s.w === '' || s.w == null ? '' : +s.w, r: +s.r
  }))})).filter(e => e.sets.length);
  if (!exercises.length) { toast(T('Ajoute au moins une série avec des répétitions', 'Add at least one set with reps')); return false; }
  if (exercises.some(e => e.sets.some(s => s.w !== '' && !Number.isFinite(s.w)))) {
    toast(T('Corrige la charge invalide avant d’enregistrer.', 'Fix the invalid weight before saving.'));
    return false;
  }
  d.exercises = exercises;
  d.duration = +d.duration || 0; delete d.isNew; d.editedAt = Date.now();
  const i = S.history.findIndex(x => x.id === d.id);
  if (i >= 0) S.history[i] = d; else S.history.push(d); RC = {}; DV++;
  S.history.sort((a, b) => a.date.localeCompare(b.date));
  PC = {}; prcMemo = null; save(); return true;
}
function openNewPast() {
  modal(`<h2>Ajouter une séance oubliée</h2>
    <label>Routine</label><select id="npr">${S.routines.map(r => `<option value="${r.id}">${esc(r.name)}</option>`).join('')}</select>
    <label>Date</label><input type="date" id="npd" value="${dkey(new Date())}">
    <div class="row" style="margin-top:14px"><button class="btn" data-act="close">Annuler</button><button class="btn primary" style="flex:1" data-act="new-past-ok">Continuer</button></div>`);
}
function createPast() {
  const r = S.routines.find(x => x.id === $('#npr').value); if (!r) return;
  const day = $('#npd').value || dkey(new Date());
  const date = new Date(day + 'T18:00').toISOString();
  draft = {id: uid(), isNew: true, routineId: r.id, routineName: r.name, date, duration: 60,
    exercises: r.exercises.map(e => {
      const l = lastFor(e.name);
      const o = {name: e.name, sets: Array.from({length: e.sets}, (_, i) => { const ls = l && (l.sets[i] || l.sets[l.sets.length - 1]); const s = {w: ls && ls.w != null ? ls.w : (e.weight ?? ''), r: ''}; if (ls && ls.t === 'F') s.t = 'F'; return s; })};
      if (e.ss) o.ss = e.ss; return o;
    })};
  closeModal(); showEditor();
}

