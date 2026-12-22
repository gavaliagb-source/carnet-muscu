/* ===== Mode édition façon Samsung Santé : appui long = déplacer / masquer des sections ===== */
let secEdit = null, secLP = 0;
const SECCFG = {pf: {ids: () => pfOrder(), hide: 'pfHide', ord: 'pfOrder', names: () => PF_NAMES, all: () => PF_IDS},
  g: {ids: () => gSecOrder().filter(id => !['quests', 'next', 'arm'].includes(id)), hide: 'gHide', ord: 'gOrder', names: () => G_NAMES, all: () => G_IDS}};
const secName = (c, id) => { const n = SECCFG[c].names()[id]; return n ? T(n[0], n[1]) : id; };
function secWrap(c, id, html) {
  if (secEdit !== c) return `<div class="secw" data-sec="${c}:${id}">${html}</div>`;
  return `<div class="secw edit" data-sec="${c}:${id}"><div class="secbar"><button class="secx" data-act="sec-hide" data-s="${c}:${id}" aria-label="${T('Masquer', 'Hide')}">−</button><span>${esc(secName(c, id))}</span><span class="sech" aria-label="${T('Déplacer', 'Move')}">≡</span></div><div class="secinner">${html}</div></div>`;
}
const secTop = c => secEdit !== c ? '' : `<div class="sectop"><span class="small muted">${T('Glisse ≡ pour déplacer, − pour masquer', 'Drag ≡ to move, − to hide')}</span><button class="btn sm primary" data-act="sec-done">${T('Terminé', 'Done')}</button></div>`;
const secHidden = c => { if (secEdit !== c) return ''; const hid = (S.settings[SECCFG[c].hide] || []).filter(id => SECCFG[c].ids().includes(id)); return hid.length ? `<div class="sechid"><div class="small muted" style="margin-bottom:6px">${T('Masquées : touche pour ajouter', 'Hidden: tap to add')}</div>${hid.map(id => `<button class="btn sm" data-act="sec-show" data-s="${c}:${id}">＋ ${esc(secName(c, id))}</button>`).join(' ')}</div>` : ''; };
function secSave(c, ids) { const cf = SECCFG[c], rest = cf.all().filter(x => !ids.includes(x)); S.settings[cf.ord] = ids.concat(rest); save(); }
/* appui long sur une section = entrer en mode édition */
(function () {
  let t = null, x0 = 0, y0 = 0;
  const stop = () => { clearTimeout(t); t = null; };
  document.addEventListener('pointerdown', e => {
    if (secEdit || e.pointerType === 'mouse' && e.button !== 0) return;
    const w = e.target.closest && e.target.closest('.secw'); if (!w || e.target.closest('input,select,textarea')) return;
    x0 = e.clientX; y0 = e.clientY; stop();
    t = setTimeout(() => { t = null; const c = w.dataset.sec.split(':')[0]; secEdit = c; secLP = Date.now(); try { navigator.vibrate && navigator.vibrate(30); } catch (er) {} const y = scrollY; render(); window.scrollTo(0, y); }, 550);
  });
  document.addEventListener('pointermove', e => { if (t && Math.hypot(e.clientX - x0, e.clientY - y0) > 10) stop(); });
  ['pointerup', 'pointercancel', 'scroll'].forEach(ev => document.addEventListener(ev, stop, true));
  document.addEventListener('click', e => { if (Date.now() - secLP < 700) { e.stopPropagation(); e.preventDefault(); } }, true);
  document.addEventListener('contextmenu', e => { if (e.target.closest && e.target.closest('.secw')) e.preventDefault(); });
  /* glisser par la poignée ≡ */
  document.addEventListener('pointerdown', e => {
    const h = e.target.closest && e.target.closest('.sech'); if (!h) return;
    const it = h.closest('.secw'), par = it.parentElement; e.preventDefault();
    const c = it.dataset.sec.split(':')[0], r0 = it.getBoundingClientRect(), grab = e.clientY - r0.top; let ty = 0, raf = 0, cy = e.clientY;
    it.classList.add('drag');
    const place = () => {
      const nat = it.getBoundingClientRect().top - ty; ty = cy - grab - nat; it.style.transform = `translateY(${ty}px)`;
      const cen = cy - grab + it.offsetHeight / 2, sibs = [...par.children].filter(n => n.classList.contains('secw') && n !== it);
      for (const n of sibs) { const r = n.getBoundingClientRect(), m = r.top + r.height / 2; const after = n.compareDocumentPosition(it) & Node.DOCUMENT_POSITION_FOLLOWING;
        if (after && cen < m) { par.insertBefore(it, n); break; } if (!after && cen > m) { par.insertBefore(it, n.nextSibling); break; } }
      const nat2 = it.getBoundingClientRect().top - ty; ty = cy - grab - nat2; it.style.transform = `translateY(${ty}px)`;
    };
    const loop = () => { if (cy < 90) window.scrollBy(0, -12); else if (cy > innerHeight - 110) window.scrollBy(0, 12); place(); raf = requestAnimationFrame(loop); };
    const mv = ev => { cy = ev.clientY; };
    const up = () => { cancelAnimationFrame(raf); document.removeEventListener('pointermove', mv); document.removeEventListener('pointerup', up); document.removeEventListener('pointercancel', up);
      const ids = [...par.querySelectorAll('.secw.edit')].map(n => n.dataset.sec.split(':')[1]); secSave(c, ids); const y = scrollY; render(); window.scrollTo(0, y); };
    document.addEventListener('pointermove', mv); document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up); raf = requestAnimationFrame(loop);
  });
})();
