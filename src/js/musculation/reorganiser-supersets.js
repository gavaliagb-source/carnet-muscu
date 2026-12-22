/* ---------- Réorganiser (glisser-déposer) ---------- */
let reo = null;
function openReorder(list, onDone) {
  reo = {list, onDone};
  const m = modal(`<div class="row between"><h2>↕ Réorganiser</h2><button class="btn sm" data-act="close">✕</button></div>
    <p class="muted small">Glisse ≡ pour changer l'ordre. Touche − pour retirer un exercice.</p>
    <div id="reolist">${list.map((e, i) => `<div class="reo" data-i="${i}"><button class="reodel" data-act="reo-del" aria-label="Retirer">−</button>${thumb(e.name, 40)}<span class="reon">${esc(e.name)}</span><span class="handle" aria-label="Glisser pour déplacer">≡</span></div>`).join('')}</div>
    <button class="btn primary block" data-act="reo-done" style="margin-top:14px">Terminé</button>`);
  const box = m.querySelector('#reolist'), sheet = m.querySelector('.sheet');
  let d = null;
  const shiftOthers = () => {
    d.items.forEach((it, k) => {
      if (k === d.from) return;
      let s = 0;
      if (d.from < k && k <= d.to) s = -d.h; else if (d.to <= k && k < d.from) s = d.h;
      it.style.transform = s ? `translateY(${s}px)` : '';
    });
  };
  box.addEventListener('pointerdown', e => {
    const hd = e.target.closest('.handle'); if (!hd) return;
    const item = hd.closest('.reo'), items = [...box.querySelectorAll('.reo')];
    const rects = items.map(x => x.getBoundingClientRect());
    d = {item, items, rects, from: items.indexOf(item), to: items.indexOf(item), y0: e.clientY, s0: sheet.scrollTop, h: rects[items.indexOf(item)].height};
    items.forEach(x => { if (x !== item) x.style.transition = 'transform .18s ease'; });
    item.classList.add('dragging');
    try { hd.setPointerCapture(e.pointerId); } catch (x) {}
    haptic(12);
    e.preventDefault();
  });
  box.addEventListener('pointermove', e => {
    if (!d) return;
    const sr = sheet.getBoundingClientRect();
    if (e.clientY > sr.bottom - 50) sheet.scrollTop += 8; else if (e.clientY < sr.top + 50) sheet.scrollTop -= 8;
    const dy = e.clientY - d.y0 + (sheet.scrollTop - d.s0);
    d.item.style.transform = `translateY(${dy}px) scale(1.02)`;
    const c = d.rects[d.from].top + d.h / 2 + dy;
    let to = 0;
    d.rects.forEach((r, k) => { if (k !== d.from && c > r.top + r.height / 2) to++; });
    if (to !== d.to) { d.to = to; shiftOthers(); haptic(5); }
    e.preventDefault();
  });
  const end = () => {
    if (!d) return;
    const {item, items, from, to} = d;
    items.forEach(x => { x.style.transition = ''; x.style.transform = ''; });
    item.classList.remove('dragging');
    const rest = items.filter(x => x !== item);
    if (to >= rest.length) box.appendChild(item); else box.insertBefore(item, rest[to]);
    d = null;
  };
  box.addEventListener('pointerup', end); box.addEventListener('pointercancel', end);
}
/* Glisser-déposer réutilisable (même geste que « Réorganiser ») */
function makeSortable(box, scroller, onEnd) {
  let d = null;
  const shift = () => d.items.forEach((it, k) => { if (k === d.from) return; let s = 0; if (d.from < k && k <= d.to) s = -d.h; else if (d.to <= k && k < d.from) s = d.h; it.style.transform = s ? `translateY(${s}px)` : ''; });
  box.addEventListener('pointerdown', e => {
    const hd = e.target.closest('.handle'); if (!hd) return;
    const item = hd.closest('.reo'), items = [...box.querySelectorAll('.reo')], rects = items.map(x => x.getBoundingClientRect());
    d = {item, items, rects, from: items.indexOf(item), to: items.indexOf(item), y0: e.clientY, s0: scroller.scrollTop, h: rects[items.indexOf(item)].height};
    items.forEach(x => { if (x !== item) x.style.transition = 'transform .18s ease'; });
    item.classList.add('dragging'); try { hd.setPointerCapture(e.pointerId); } catch (x) {}
    haptic(12); e.preventDefault();
  });
  box.addEventListener('pointermove', e => {
    if (!d) return;
    const sr = scroller.getBoundingClientRect();
    if (e.clientY > sr.bottom - 50) scroller.scrollTop += 8; else if (e.clientY < sr.top + 50) scroller.scrollTop -= 8;
    const dy = e.clientY - d.y0 + (scroller.scrollTop - d.s0);
    d.item.style.transform = `translateY(${dy}px) scale(1.02)`;
    const c = d.rects[d.from].top + d.h / 2 + dy; let to = 0;
    d.rects.forEach((r, k) => { if (k !== d.from && c > r.top + r.height / 2) to++; });
    if (to !== d.to) { d.to = to; shift(); haptic(5); }
    e.preventDefault();
  });
  const end = () => {
    if (!d) return;
    const {item, items, from, to} = d; d = null;
    items.forEach(x => { x.style.transition = ''; x.style.transform = ''; }); item.classList.remove('dragging');
    const order = items.map((x, i) => i); order.splice(from, 1); order.splice(to, 0, from);
    if (from !== to) onEnd(order);
  };
  box.addEventListener('pointerup', end); box.addEventListener('pointercancel', end);
}
/* ---------- Superset avec n'importe quel exercice ---------- */
const SS_COL = {A: '#a855f7', B: '#34d399', C: '#f59e0b', D: '#f472b6', E: '#60a5fa', F: '#f87171', G: '#a3e635', H: '#22d3ee'};
const ssColor = t => SS_COL[t] || '#7dd3fc';
const ssSty = e => e.ss ? `style="--ss:${ssColor(e.ss)}"` : '';
let ssCtx = null;
function openSSPicker(list, ei, onDone) {
  ssCtx = {list, ei, onDone};
  const c = list[ei];
  modal(`<div class="row between"><h2>Superset</h2><button class="btn sm" data-act="close">✕</button></div>
    <p class="muted small" style="margin:2px 0 8px">Superset <b>${esc(c.name)}</b> avec…</p>
    ${list.map((x, j) => `<button class="ssrow" data-act="ss-pick" data-j="${j}" ${j === ei ? 'disabled' : ''}><span class="ssbar" style="background:${x.ss ? ssColor(x.ss) : 'transparent'}"></span>${thumb(x.name, 34)}<span style="flex:1;min-width:0">${esc(x.name)}</span>${j === ei ? '<span style="color:var(--accent);font-size:22px">✓</span>' : ''}</button>`).join('')}
    ${c.ss ? '<button class="btn danger block" data-act="ss-remove" style="margin-top:12px">Retirer du superset</button>' : ''}
    <p class="muted small">${T('Les exercices d\'un même superset ont la même couleur. Ils restent à leur place : pendant la séance, l\'appli t\'amène automatiquement de l\'un à l\'autre.', 'Exercises in the same superset share a color. They stay in place: during the workout, the app takes you from one to the other automatically.')}</p>`);
}
function ssJoin(list, ei, j) { // les exercices restent à leur place
  const a = list[ei], b = list[j];
  const tag = b.ss || a.ss || newSSTag(list);
  a.ss = tag; b.ss = tag;
  fixSS(list); return list;
}

