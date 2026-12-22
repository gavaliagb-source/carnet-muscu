/* ===================== v3 : écrans principaux ===================== */
/* ---------- Miniatures rondes ---------- */
const thumbUrl = L => rdOf(L) ? `rd/${rdOf(L)}-t.webp` : '';
const thumbL = (L, sz = 42) => `<span class="th${rdOf(L) ? '' : ' noimg'}" style="--s:${sz}px">${rdOf(L) ? `<img src="${thumbUrl(L)}" alt="" decoding="async" referrerpolicy="no-referrer" class="thi" onload="this.classList.add('ok')" onerror="this.parentNode.classList.add('noimg');this.remove()">` : ''}</span>`;
const thumb = (name, sz = 42) => { const own = typeof exMediaImg === 'function' ? exMediaImg(name) : ''; return own ? `<span class="th" style="--s:${sz}px"><img src="${own}" alt="" class="thi ok" referrerpolicy="no-referrer" onerror="this.remove()"></span>` : thumbL(exerciseGuideEntry(name), sz); };

/* ---------- Séries détaillées des routines ---------- */
const setsOf = e => (Array.isArray(e.sl) && e.sl.length) ? e.sl : Array.from({length: Math.max(1, +e.sets || 1)}, () => ({w: e.weight ?? '', r: String(e.reps ?? '')}));
function syncSummary(e) {
  if (!Array.isArray(e.sl) || !e.sl.length) { delete e.sl; return e; }
  e.sl.forEach(s => { if (s.w !== '' && s.w != null && !isNaN(s.w)) s.w = +s.w; if (s.w == null) s.w = ''; s.r = String(s.r ?? '').trim(); });
  const wk = e.sl.filter(s => s.t !== 'W'), f = wk[0] || e.sl[0];
  e.sets = wk.length || e.sl.length; e.reps = f.r || '8-12'; e.weight = f.w ?? '';
  if (!e.sl.some(s => s.t) && e.sl.every(s => String(s.w) === String(f.w) && s.r === f.r)) delete e.sl;
  return e;
}
/* Plan d'intensité intelligent :
   - isolation (curl, extensions, élévations, mollets…) et machines/poulies/poids du corps : dernière série à l'échec
   - gros mouvements lourds en poids libre (squat, soulevé de terre, développé, rowing barre, fentes…) : pas d'échec (1-2 reps en réserve)
   - échauffements : 2 sur le 1er exercice chargé de la séance, 1 sur les autres mouvements lourds */
function exKind(name) {
  const n = norm(name), l = libEntry(name), eq = (l && l.eq) || '';
  if (TIMED_RE.test(name) || isCardio({name})) return 'skip';
  if (/curl|extension|elevation|lateral|ecarte|fly|pec deck|butterfly|mollet|calf|kickback|shrug|haussement|face pull|crunch|abduct|adduct|pull ?over|oiseau|wrist|poignet|releve|raise|twist|gainage|planche|plank/.test(n)) return 'iso';
  const mach = /machine|cable|lever|smith|sled|assisted/.test(eq) || /machine|poulie|cable|smith|presse a cuisses|leg press|hack|guide|assiste/.test(n);
  if (eq === 'body weight' || /traction|pull ?up|chin ?up|dips|pompe|push ?up/.test(n)) return 'comp';
  if (!mach && /squat|soulev|deadlift|developpe|bench|press|militaire|overhead|rowing|row\b|fente|lunge|hip thrust|good morning|clean|snatch|arrache|epaule-jete/.test(n)) return 'heavy';
  return mach ? 'comp' : 'iso';
}
const autoFailN = name => { const k = exKind(name); return k === 'iso' || k === 'comp' ? 1 : 0; };
function smartPlan(exs) {
  let firstLoaded = true;
  exs.forEach(e => {
    if (e.cardio || isTimed(e)) return;
    const k = exKind(e.name); if (k === 'skip') return;
    const base = setsOf(e).filter(s => s.t !== 'W').map(s => ({w: s.w ?? '', r: String(s.r ?? e.reps ?? '')}));
    const loaded = k !== 'iso' && !(k === 'comp' && libEntry(e.name) && libEntry(e.name).eq === 'body weight');
    const nW = loaded && firstLoaded ? 2 : k === 'heavy' ? 1 : 0; if (loaded) firstLoaded = false;
    const nF = Math.min(base.length, autoFailN(e.name));
    base.forEach((s, i) => { if (i >= base.length - nF) s.t = 'F'; });
    e.sl = [...Array.from({length: nW}, () => ({w: '', r: '', t: 'W'})), ...base]; e.fplan = true;
    syncSummary(e);
  });
  return exs;
}
function mkSetsFromRoutine(e, last) {
  let wi = 0;
  const planned = e.fplan || (Array.isArray(e.sl) && e.sl.some(s => s.t)), autoF = S.settings.failDefault && !planned ? autoFailN(e.name) : 0;
  const nWork = setsOf(e).filter(s => s.t !== 'W').length; let wk = 0;
  return setsOf(e).map(ts => {
    const warm = ts.t === 'W'; let ls = null;
    if (!warm && last) { ls = last.sets[wi] || last.sets[last.sets.length - 1]; wi++; if (e.wAt && e.wAt > last.date && ts.w !== '' && ts.w != null) ls = {...ls, w: ts.w}; }
    const rg = String(ts.r || e.reps || '10');
    const o = {w: (ls && ls.w !== '' && ls.w != null) ? ls.w : (ts.w !== '' && ts.w != null ? ts.w : (warm ? '' : (e.weight ?? ''))), r: '', done: false, ph: ls ? ls.r : rg.split('-').pop()};
    if (warm) o.t = 'W'; else if (ts.t) o.t = ts.t; else if (autoF && wk >= nWork - autoF) o.t = 'F';
    if (!warm) wk++;
    if (!warm && deloadOn() && o.w !== '' && +o.w > 0) { const inc = incr(); o.w = Math.max(inc, Math.round(+o.w * (1 - S.settings.deload.pct / 100) / inc) * inc); }
    return o;
  });
}

