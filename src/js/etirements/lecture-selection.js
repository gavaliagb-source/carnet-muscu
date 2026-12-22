/* ===================== Icônes de lecture ===================== */
const PI = {
  play: '<svg viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.4-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z" fill="currentColor"/></svg>',
  pause: '<svg viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true"><rect x="6" y="4.5" width="4.2" height="15" rx="1.4" fill="currentColor"/><rect x="13.8" y="4.5" width="4.2" height="15" rx="1.4" fill="currentColor"/></svg>',
  prev: '<svg viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true"><rect x="4.5" y="5" width="2.6" height="14" rx="1.2" fill="currentColor"/><path d="M19.5 6.2v11.6a.9.9 0 0 1-1.4.75L9.6 12.75a.9.9 0 0 1 0-1.5l8.5-5.8a.9.9 0 0 1 1.4.75z" fill="currentColor"/></svg>',
  next: '<svg viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true"><rect x="16.9" y="5" width="2.6" height="14" rx="1.2" fill="currentColor"/><path d="M4.5 6.2v11.6a.9.9 0 0 0 1.4.75l8.5-5.8a.9.9 0 0 0 0-1.5L5.9 5.45a.9.9 0 0 0-1.4.75z" fill="currentColor"/></svg>',
  flag: '<svg viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true"><path d="M6 21V4m0 0h10.5l-2 4 2 4H6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  reset: '<svg viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true"><path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3M4.5 4v4.5H9" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
};

/* ===================== Sélection multiple : minuteurs et étirements ===================== */
var selX = null; // {k: 't' | 's', ids: Set}
const selXView = k => k === 't' ? 'timers' : 'stretch';
const selHint = () => `<p class="muted small" style="margin:0 0 10px">☑️ ${T('Touche pour cocher · glisse ≡ pour changer l\'ordre', 'Tap to select · drag ≡ to reorder')}</p>`;
const selCard = (id, name, own) => `<div class="card rcard selc reo ${selX.ids.has(id) ? 'on' : ''}" data-act="selx-t" data-id="${id}"><div class="row" style="gap:10px;width:100%"><span class="selbox ${selX.ids.has(id) ? 'on' : ''}">${selX.ids.has(id) ? '✓' : ''}</span><h3 style="margin:0;flex:1;min-width:0">${esc(name)}</h3>${own ? '' : `<span class="tag">${T('prêt', 'ready')}</span>`}<span class="handle" aria-label="${T('Glisser', 'Drag')}">≡</span></div></div>`;
function selXStart(k, id) { selR = null; selH = null; selX = {k, ids: new Set(id ? [id] : [])}; render(); selXBar(); }
function selXEnd() { selX = null; const b = $('#selbar'); if (b) b.remove(); document.body.classList.remove('selon'); render(); }
function selXBar() {
  let b = $('#selbar'); document.body.classList.toggle('selon', !!selX); if (!selX) { if (b) b.remove(); return; }
  if (!b) { b = document.createElement('div'); b.id = 'selbar'; document.body.appendChild(b); }
  const n = selX.ids.size;
  b.innerHTML = `<span><b>${n}</b> ${T(n > 1 ? 'sélectionnés' : 'sélectionné', 'selected')}</span>
    <button class="btn sm" data-act="selx-all">${T('Tout', 'All')}</button>
    <button class="btn sm danger" data-act="selx-del" ${n ? '' : 'disabled'}>🗑 ${T('Supprimer', 'Delete')}</button>
    <button class="btn sm ghost" data-act="selx-end" aria-label="${T('Terminer', 'Done')}">✕</button>`;
}
function selXAll() { return selX.k === 't' ? [...(S.timers || []), ...tmPre()].map(x => x.id) : [...stPre(), ...(S.stretches || [])].map(x => x.id); }
function selXDelete() {
  const n = selX.ids.size; if (!n) return;
  if (!ask(T(`Supprimer ${n} élément${n > 1 ? 's' : ''}?`, `Delete ${n} item${n > 1 ? 's' : ''}?`))) return;
  snap();
  const ids = selX.ids, P = selX.k === 't' ? TM_PRESETS : ST_PRESETS, key = selX.k === 't' ? 'timers' : 'stretches';
  P.forEach(x => { if (ids.has(x.id) && !hidPre().includes(x.id)) hidPre().push(x.id); });
  S[key] = (S[key] || []).filter(x => !ids.has(x.id));
  save(); selXEnd(); undoToast(T(`🗑 ${n} supprimé${n > 1 ? 's' : ''}`, `🗑 ${n} deleted`));
}
function selXSortables() {
  if (!selX) return;
  const k = selX.k, key = k === 't' ? 'timers' : 'stretches';
  const own = document.querySelector(`#app .sellistx[data-k="${k}"]`), pre = document.querySelector(`#app .sellistx[data-k="${k}p"]`);
  if (own) makeSortable(own, winScroller, order => { const L = S[key]; S[key] = order.map(i => L[i]); save(); render(); selXBar(); });
  if (pre) makeSortable(pre, winScroller, order => { const L = k === 't' ? tmPre() : stPre(); S.settings.preOrder = S.settings.preOrder || {}; S.settings.preOrder[k] = order.map(i => L[i].id); save(); render(); selXBar(); });
}

