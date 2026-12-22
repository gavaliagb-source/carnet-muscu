/* ===================== Appui long : sélectionner / déplacer ===================== */
const winScroller = {getBoundingClientRect: () => ({top: 0, bottom: innerHeight}), get scrollTop() { return scrollY; }, set scrollTop(v) { scrollTo(0, v); }};
function selSortables() {
  if (!selR) return;
  document.querySelectorAll('#app .sellist').forEach(box => {
    makeSortable(box, winScroller, order => {
      const f = box.dataset.f, ids = S.routines.filter(r => inFolder(r, f)).map(r => r.id), now = order.map(i => ids[i]);
      let k = 0; const byId = Object.fromEntries(S.routines.map(r => [r.id, r]));
      S.routines = S.routines.map(r => inFolder(r, f) ? byId[now[k++]] : r);
      save(); render(); selBar();
    });
  });
}
let lp = null, lpFired = 0;
document.addEventListener('pointerdown', e => {
  lpFired = 0;
  if (modals.length || (e.pointerType === 'mouse' && e.button !== 0)) return;
  const c = e.target.closest('#app .rcard[data-rid], #app .fhead[data-f], #app [data-lp][data-id], #app details.hist[data-hid]');
  if (!c || e.target.closest('input, textarea, select, .handle') || !['train', 'timers', 'stretch', ...HVIEWS].includes(cur().v)) return;
  clearTimeout(lp && lp.t);
  lp = {x: e.clientX, y: e.clientY, t: setTimeout(() => {
    lp = null; lpFired = Date.now(); haptic(30);
    if (c.matches('details.hist')) { if (!selH) selHStart(c.dataset.hid); else { selH.add(c.dataset.hid); render(); selHBar(); } return; }
    if (c.dataset.lp) { const k = c.dataset.lp; if (!selX || selX.k !== k) selXStart(k, c.dataset.id); else { selX.ids.add(c.dataset.id); render(); selXBar(); } return; }
    if (c.classList.contains('rcard')) {
      const id = c.dataset.rid;
      if (!selR) selStart(); selR.add(id); render(); selBar();
    } else {
      const f = c.dataset.f;
      if (selR) { const rs = S.routines.filter(r => inFolder(r, f)), all = rs.length && rs.every(r => selR.has(r.id)); rs.forEach(r => all ? selR.delete(r.id) : selR.add(r.id)); render(); selBar(); }
      else if (folders().length > 1) openFolderReo(); else openFolderMenu(f);
    }
  }, 480)};
}, {passive: true});
const lpCancel = () => { if (lp) { clearTimeout(lp.t); lp = null; } };
document.addEventListener('pointermove', e => { if (lp && Math.hypot(e.clientX - lp.x, e.clientY - lp.y) > 10) lpCancel(); }, {passive: true});
['pointerup', 'pointercancel'].forEach(t => document.addEventListener(t, lpCancel, {passive: true}));
addEventListener('scroll', lpCancel, {passive: true});
// le « clic » qui suit un appui long ne doit pas ouvrir la routine
document.addEventListener('click', e => { if (Date.now() - lpFired < 700) { e.stopPropagation(); e.preventDefault(); lpFired = 0; } }, true);
document.addEventListener('contextmenu', e => { if (e.target.closest('#app .rcard, #app .fhead, #app [data-lp], #app details.hist > summary')) e.preventDefault(); });


