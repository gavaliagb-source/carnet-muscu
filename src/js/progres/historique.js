/* ----- Historique ----- */
function histCard(h, open) {
  if (hPhs(h).length) setTimeout(phFill, 0);
  const tit = h.routineName === 'Cardio' && h.exercises.length === 1 && sportReste(h.exercises[0].name) ? cdNom(h.exercises[0].name) : h.routineName; /* un sport : son nom plutôt que « Cardio » (src/js/cardio/sports.js) */
  if (selH) return `<div class="card rcard selc ${selH.has(h.id) ? 'on' : ''}" data-act="selh-t" data-hid="${h.id}"><div class="row" style="gap:10px;width:100%"><span class="selbox ${selH.has(h.id) ? 'on' : ''}">${selH.has(h.id) ? '✓' : ''}</span><div style="flex:1;min-width:0"><h3 style="margin:0">${esc(tit)}</h3><span class="muted small">${new Date(h.date).toLocaleDateString(LOC(), {weekday: 'short', day: 'numeric', month: 'short'})} · ${h.exercises.length} exos</span></div></div></div>`;
  return `<details class="card hist" data-hid="${h.id}" ${open ? 'open' : ''}><summary>
      <div class="row between"><div><h3>${esc(tit)}</h3><span class="muted small">${new Date(h.date).toLocaleDateString(LOC(), {weekday: 'long', day: 'numeric', month: 'long'})} · ${hm(h.duration)}${h.hr ? ` · ${IC('heart', '♥', 12)} ${h.hr.avg}` : ''}</span></div><span class="tag">${h.exercises.length} ${h.exercises.length > 1 ? T('exercices', 'exercises') : T('exercice', 'exercise')} ▾</span></div>
    </summary>
    <ul class="exlist">${h.exercises.map(e => `<li><span class="row" style="gap:8px;align-items:flex-start">${thumb(e.name, 28)}<span>${exl(e.name)}${e.ss ? ` <span class="sspill sm" ${ssSty(e)}>Superset</span>` : ''}${e.note ? `<br><span class="small muted">📝 ${esc(e.note)}</span>` : ''}${e.sets.map((s, i) => s.n ? `<br><span class="small muted">Série ${i + 1} : ${esc(s.n)}</span>` : '').join('')}</span></span><span class="tag">${e.sets.map(s => fmtSet(s, true, e.name)).join(', ')}</span></li>`).join('')}</ul>
    ${hrBlock(h)}${hPhs(h).length ? `<div class="sphg n${hPhs(h).length}" style="margin:4px 0 10px">${hPhs(h).map(id => `<span class="sph"><img data-ph="${id}" alt="" data-act="hist-phbig" data-hid="${h.id}" data-id="${id}"></span>`).join('')}</div>` : ''}
    <div class="row hacts"><button class="btn sm" data-act="hist-edit" data-hid="${h.id}">✏️ Modifier</button>
    ${hPhs(h).length < PH_SESS ? `<button class="btn sm" data-act="hist-ph" data-hid="${h.id}">📷 ${T('Photo', 'Photo')}${hPhs(h).length ? ` (${hPhs(h).length} / ${PH_SESS})` : ''}</button>` : ''}${h.ph ? `<button class="btn sm" data-act="hist-phrm" data-hid="${h.id}">✕ ${T(hPhs(h).length > 1 ? 'Photos' : 'Photo', hPhs(h).length > 1 ? 'Photos' : 'Photo')}</button>` : ''}
    ${(() => { const L = h.exercises.filter(e => e.sets.some(s => s.u === 'c')), i = L.findIndex(e => e.sets.some(s => s.tk)); return i < 0 ? '' : `<button class="btn sm" data-act="cd-sum" data-id="${esc(h.id + ':' + i)}">${ic('chart', 14)} ${T('Bilan', 'Summary')}</button>`; })()}
    <button class="btn sm" data-act="hist-sharemenu" data-hid="${h.id}">📤 ${T('Partager', 'Share')}</button>
    <button class="btn sm" data-act="h2r" data-hid="${h.id}">📁 ${T('En routine', 'As routine')}</button>
    <button class="btn danger sm" data-act="del-hist" data-hid="${h.id}">Supprimer</button></div>
    </details>`;
}
function workoutText(h) {
  const d = new Date(h.date).toLocaleDateString(LOC(), {weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'});
  const vol = sessVol(h), nS = h.exercises.reduce((n, e) => n + work(e.sets).length, 0);
  const lines = [h.routineName, `${d} · ${hm(h.duration)}`, T(`Volume : ${Math.round(vol).toLocaleString(LOC())} ${U()} · ${nS} séries`, `Volume: ${Math.round(vol).toLocaleString(LOC())} ${U()} · ${nS} sets`), ''];
  h.exercises.forEach(e => {
    lines.push(e.name + (e.ss ? ` (superset ${e.ss})` : ''));
    let k = 0;
    e.sets.forEach(s => {
      const lab = s.t === 'W' ? T('Échauffement', 'Warm-up') : (++k, T('Série ', 'Set ') + k);
      const v = s.u === 's' ? ((s.w === '' || s.w == null) ? '' : `${s.w} ${U()} × `) + fmtSec(s.r) : (s.w === '' || s.w == null ? BWL() : `${s.w} ${U()}`) + ` × ${s.r}`;
      const tag = s.t === 'F' ? T(' (échec)', ' (failure)') : s.t === 'D' ? ' (drop set)' : '';
      lines.push(`${lab} : ${v}${tag}`.replace(' : ', isEN() ? ': ' : ' : '));
    });
    if (e.note) lines.push('📝 ' + e.note);
    lines.push('');
  });
  lines.push('— Runelift 💪');
  return lines.join('\n');
}

/* ----- Progrès ----- */
let recSort = 'recent';
function computeRecords() {
  const map = new Map();
  S.history.slice().sort((a, b) => a.date.localeCompare(b.date)).forEach(h => sessionExercises(h.exercises).forEach(e => {
    const ws = work(e.sets); if (!ws.length) return;
    const k = exerciseKey(e.name);
    let r = map.get(k); if (!r) { r = {name: e.name, best: null, heavy: null, reps: null, count: 0}; map.set(k, r); }
    r.count++; r.name = e.name;
    ws.forEach(s => {
      if (s.u === 'c') { r.cardio = true; const m = +s.r || 0, k = +s.km || 0; if (m > (r.cmin || 0)) r.cmin = m; if (k > (r.ckm || 0)) r.ckm = k; if (!r.reps || m > r.reps.r) r.reps = {r: m, date: h.date}; return; }
      const tm = s.u === 's', v = tm ? 0 : e1rm(s.w, s.r), w = tm ? 0 : (+s.w || 0), n = +s.r || 0; if (tm) r.timed = true;
      if (v > 0 && (!r.best || v > r.best.v)) r.best = {w, r: n, v, date: h.date};
      if (w > 0 && (!r.heavy || w > r.heavy.w)) r.heavy = {w, r: n, date: h.date};
      if (w === 0 && n > 0 && (!r.reps || n > r.reps.r)) r.reps = {r: n, date: h.date};
    });
  }));
  return [...map.values()].filter(r => r.best || r.reps).map(r => ({...r, date: (r.best || r.reps).date}));
}
function weekStart(d) { const x = new Date(d); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() - wOff(x)); return x; }
function volumeBy(from, to) {
  const out = {}, unk = {}; let sessions = 0;
  S.history.forEach(h => {
    const t = new Date(h.date); if (t < from || t >= to) return; sessions++;
    h.exercises.forEach(e => {
      const n = work(e.sets).length; if (!n) return;
      const L = libEntry(e.name);
      if (!L) { unk[e.name] = 1; return; }
      L.p.forEach(m => out[m] = (out[m] || 0) + n);
      L.s.forEach(m => out[m] = (out[m] || 0) + n * 0.5);
    });
  });
  return {out, unk: Object.keys(unk), sessions};
}

