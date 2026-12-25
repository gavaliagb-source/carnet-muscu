/* ===================== Glisser pour changer de page ===================== */
/* Entraînement ⇄ Profil en glissant; sur une sous-page, glisser vers la droite = retour. */
let swp = null, swpAnim = false;
/* Remet la page en place si un glissement a été interrompu (sinon elle restait décalée et sombre) */
let movT = null;
function moving() { const h = document.documentElement; if (!h.classList.contains('moving')) h.classList.add('moving'); clearTimeout(movT); movT = setTimeout(() => { if (!swpAnim) h.classList.remove('moving'); }, 220); }
window.addEventListener('scroll', moving, {passive: true});
function swpReset() { if (swp || swpAnim) return; if (ghost) { ghost.el.classList.remove('on'); ghost.el.style.transform = ''; ghost = null; } const a = $('#app'); if (a && (a.style.transform || a.style.opacity || a.style.willChange)) { a.style.transition = ''; a.style.transform = ''; a.style.opacity = ''; a.style.willChange = ''; } }
window.addEventListener('scroll', () => { if (swp && !swp.lock && Math.abs(scrollY - (swp.sy || 0)) > 10) swp.lock = 'v'; swpReset(); }, {passive: true}); // la page défile avant que le geste soit décidé : c'est un défilement
document.addEventListener('visibilitychange', swpReset);
setInterval(() => { if (swp && Date.now() - (swp.lt || swp.t) > 2500) swp = null; swpReset(); }, 1500); // geste resté « ouvert » (fin du toucher jamais reçue)
/* ---------- Onglet voisin déjà prêt à côté : il suit le doigt comme dans une vraie appli ----------
   On garde une copie figée du dernier affichage de chaque onglet principal, et les deux voisins de l'onglet
   courant sont préparés à l'avance (cachés). Pendant le glissement on ne fait que déplacer des images déjà
   prêtes : rien à construire, donc pas d'accroc. Le vrai onglet est construit une fois l'animation finie. */
const TABH = {}, GH = {};   // TABH[onglet] = {h: HTML figé, dv: version des données}
let ghost = null, snapT = null;
function swTabs() { const tr = stack[0] && TR_SUB.includes(stack[0].v) ? stack[0].v : 'day'; return [tr, ...(GAME() ? ['village'] : []), 'coach', 'friends', 'profile']; } // glisser : d'un onglet du bas à l'autre
const snapOk = v => TABH[v] && TABH[v].dv === DV;
/* Copie de l'onglet affiché (avec ses images déjà chargées) */
function tabSnap() {
  if (stack.length !== 1 || modals.length || swp || swpAnim || foldActive()) return;
  const v = stack[0].v, a = $('#app'); if (!ROOT_TABS.includes(v) || !a || !a.firstElementChild) return;
  try {
    const cl = a.cloneNode(true), cs = a.querySelectorAll('canvas'), cd = cl.querySelectorAll('canvas');
    cs.forEach((c, i) => { try { const im = document.createElement('img'); im.src = c.toDataURL(); im.style.cssText = `display:block;width:${c.clientWidth}px;height:${c.clientHeight}px`; cd[i].replaceWith(im); } catch (e) {} });
    cl.querySelectorAll('[id]').forEach(e => e.removeAttribute('id'));
    TABH[v] = {h: cl.innerHTML, dv: DV};
  } catch (e) {}
  tabPreAll();
}
/* Onglet pas encore ouvert (ou données changées) : on le construit en coulisse, sans rien afficher ni déclencher */
function tabPre(v) {
  if (!VIEWS[v]) return;
  const st0 = stack, sT = window.setTimeout; let html = '';
  try { stack = [{v}]; window.setTimeout = () => 0; html = vueDecor(v, VIEWS[v][1]()); } catch (e) { html = ''; }
  finally { window.setTimeout = sT; stack = st0; RC = {}; }
  if (!html) return;
  const d = document.createElement('div'); d.innerHTML = html;
  try { iconize(d); iconizeAll(d); } catch (e) {}
  d.querySelectorAll('[id]').forEach(e => e.removeAttribute('id'));
  TABH[v] = {h: d.innerHTML, dv: DV};
}
function tabPreAll() {
  if (stack.length !== 1 || swp || swpAnim || modals.length || S.settings.swipe === false) return;
  const T0 = swTabs(), i = T0.indexOf(stack[0].v); if (i < 0) return;
  // d'abord les deux voisins (ceux qu'on peut atteindre en glissant), puis les autres
  const order = [T0[i - 1], T0[i + 1], ...T0].filter((v, k, A) => v && v !== stack[0].v && A.indexOf(v) === k);
  const v = order.find(x => !snapOk(x));
  ghostPrep();
  if (v) { tabPre(v); ric(tabPreAll, {timeout: 2500}); }
}
function ghostEl(dest) {
  const el = document.createElement('div'); el.className = 'tabghost'; el.setAttribute('aria-hidden', 'true');
  el.innerHTML = '<main>' + TABH[dest].h + '</main>'; el.dataset.v = dest; el.dataset.dv = TABH[dest].dv;
  document.body.appendChild(el); return el;
}
function ghostPrep() {
  if (stack.length !== 1 || swp || swpAnim) return;
  const T0 = swTabs(), i = T0.indexOf(stack[0].v), L = T0[i - 1], Rr = T0[i + 1], want = i < 0 ? [] : [L, Rr].filter(v => v && TABH[v]);
  Object.keys(GH).forEach(v => { if (!want.includes(v) || GH[v].dataset.dv !== String(TABH[v].dv)) { GH[v].remove(); delete GH[v]; } });
  want.forEach(v => { if (!GH[v]) GH[v] = ghostEl(v); GH[v].classList.toggle('gl', v === L); });
  const hb = document.querySelector('header'), top = (hb ? Math.round(hb.getBoundingClientRect().bottom) : 0) + 'px';
  Object.values(GH).forEach(el => { if (el.style.top !== top) el.style.top = top; });
}
function ghostFor(dest) {
  if (ghost && ghost.dest === dest) return ghost;
  if (ghost) { ghost.el.classList.remove('on'); ghost.el.style.transform = ''; ghost = null; }
  if (!dest || dest === 'back' || !GH[dest] || foldActive()) return null;
  GH[dest].classList.add('on'); return (ghost = {el: GH[dest], dest});
}
function snapLater() { clearTimeout(snapT); if (stack.length === 1) snapT = setTimeout(() => ric(tabSnap, {timeout: 1200}), 150); }
function hScrollAt(el) { for (let n = el; n && n !== document.body && n.id !== 'app'; n = n.parentElement) { if (n.scrollWidth > n.clientWidth + 4) { const o = getComputedStyle(n).overflowX; if (o === 'auto' || o === 'scroll') return true; } } return false; }
function swipeTarget(dx) {
  if (['food', 'foodm'].includes(stack[stack.length - 1].v)) return null; /* le journal change de jour au glissement */
  if (stack.length > 1) return dx > 0 ? 'back' : null;
  const TABS = swTabs(), i = TABS.indexOf(stack[0].v);
  if (i < 0) return null;
  return dx < 0 ? (TABS[i + 1] || null) : (TABS[i - 1] || null);
}
document.addEventListener('touchstart', e => {
  swp = null; swpReset();
  if (swpAnim || modals.length || e.touches.length > 1 || S.settings.swipe === false) return;
  const t = e.target;
  // On bloque le glissement d'onglet seulement là où le doigt sert à autre chose : champs, graphiques, et rangées qui défilent vraiment de côté
  if (!t.closest('#app, header') || t.closest('header button, input[type=range], input[type=checkbox], button.check, .chs, .armgrid, .agw, canvas, [data-noswipe]') || (t.tagName === 'TEXTAREA' && t === document.activeElement) || hScrollAt(t)) return; // comme les autres applis : on peut glisser partout, même depuis une case en cours d'écriture
  const p = e.touches[0]; if (isIOS && (p.clientX < 24 || p.clientX > innerWidth - 24)) return;
  swp = {x: p.clientX, y: p.clientY, t: Date.now(), lock: null, dx: 0, sy: scrollY};
}, {passive: true});
document.addEventListener('touchmove', e => {
  if (!swp) return;
  swp.lt = Date.now(); const p = e.touches[0], dx = p.clientX - swp.x, dy = p.clientY - swp.y;
  if (!swp.lock && (Math.abs(dx) > 12 || Math.abs(dy) > 12)) swp.lock = Math.abs(dx) > Math.abs(dy) * 1.6 && swipeTarget(dx) ? 'h' : 'v';
  if (swp.lock !== 'h') return;
  if (!swipeTarget(dx)) { swp.dx = 0; const a = $('#app'); a.style.transform = ''; a.style.opacity = ''; if (ghost) { ghost.el.classList.remove('on'); ghost.el.style.transform = ''; ghost = null; } return; }
  swp.dx = dx;
  // Une seule mise à jour par image (le doigt envoie souvent plus d'événements que l'écran n'affiche d'images)
  if (!swp.raf) swp.raf = requestAnimationFrame(() => { const s = swp; if (!s) return; s.raf = 0; if (s.lock !== 'h') return; moving(); const a = $('#app'); if (!a.style.willChange) a.style.willChange = 'transform, opacity'; a.style.transition = 'none';
    const g = ghostFor(swipeTarget(s.dx));
    if (g) { a.style.transform = `translateX(${s.dx}px)`; g.el.style.transform = `translateX(${(s.dx < 0 ? innerWidth : -innerWidth) + s.dx}px)`; }
    else a.style.transform = `translateX(${s.dx * 0.6}px)`; });
}, {passive: true});
document.addEventListener('touchend', () => {
  if (!swp) return;
  const s = swp; swp = null; const a = $('#app');
  if (s.lock !== 'h') return;
  const dest = swipeTarget(s.dx), fast = Math.abs(s.dx) > 35 && Date.now() - s.t < 320;
  a.style.transition = 'transform .18s ease, opacity .18s ease';
  if (s.raf) cancelAnimationFrame(s.raf);
  const g = ghost && ghost.dest === dest ? ghost : null;
  if (g && a.animate) {
    // Mode « vraie appli » : les deux pages finissent leur course ensemble (hors du fil principal), puis le vrai onglet remplace la copie.
    swpAnim = true; clearTimeout(movT); document.documentElement.classList.add('moving');
    const W = innerWidth, go = Math.abs(s.dx) > W * .28 || fast, sg = s.dx < 0 ? -1 : 1, gx0 = (s.dx < 0 ? W : -W) + s.dx;
    const left = go ? (W - Math.abs(s.dx)) / W : Math.abs(s.dx) / W, dur = Math.round(140 + 160 * Math.min(1, left));
    const ez = 'cubic-bezier(.2,.75,.25,1)';
    a.style.transition = 'none'; g.el.style.transition = 'none';
    const ta = a.animate([{transform: `translateX(${s.dx}px)`}, {transform: go ? `translateX(${sg * W}px)` : 'translateX(0)'}], {duration: dur, easing: ez, fill: 'forwards'});
    const tg = g.el.animate([{transform: `translateX(${gx0}px)`}, {transform: go ? 'translateX(0)' : `translateX(${s.dx < 0 ? W : -W}px)`}], {duration: dur, easing: ez, fill: 'forwards'});
    a.style.transform = ''; g.el.style.transform = '';
    if (go) { try { $('#title').textContent = TR_SUB.includes(dest) ? T('Entraînement', 'Training') : typeof VIEWS[dest][0] === 'function' ? VIEWS[dest][0]() : VIEWS[dest][0]; document.querySelectorAll('nav button').forEach(x => x.classList.toggle('on', x.dataset.tab === dest)); } catch (e) {} }
    let fin = false;
    const end = () => {
      if (fin) return; fin = true;
      if (go) { try { const f = document.activeElement; if (f && /^(INPUT|TEXTAREA|SELECT)$/.test(f.tagName)) f.blur(); navAnim = false; animNext = false; setRoot(dest); render(); window.scrollTo(0, 0); } catch (e) {} }
      ta.cancel(); tg.cancel(); g.el.classList.remove('on'); g.el.style.transform = ''; if (ghost === g) ghost = null;
      swpAnim = false; a.style.willChange = ''; a.style.transition = ''; document.documentElement.classList.remove('moving'); swpReset();
      if (go) { delete GH[dest]; g.el.remove(); snapLater(); }
    };
    tg.onfinish = end; setTimeout(end, dur + 250);
    return;
  }
  if (ghost) { ghost.el.classList.remove('on'); ghost.el.style.transform = ''; ghost = null; }
  if (dest && (Math.abs(s.dx) > 65 || fast) && a.animate) {
    /* L'ancienne page finit de glisser pendant que la nouvelle se prépare : ces animations tournent hors du fil
       principal, donc le mouvement reste fluide même si l'onglet met un peu de temps à se construire. */
    swpAnim = true; clearTimeout(movT); document.documentElement.classList.add('moving'); // animations décoratives en pause pendant le glissement
    const dir = s.dx > 0 ? 1 : -1, from = a.style.transform || 'none';
    a.style.transition = 'none'; a.style.transform = ''; a.style.opacity = ''; a.style.willChange = 'transform, opacity';
    const out = a.animate([{transform: from, opacity: 1}, {transform: `translateX(${dir * 30}%)`, opacity: .35}], {duration: 150, easing: 'cubic-bezier(.3,0,.8,.6)', fill: 'forwards'});
    // On laisse l'ancienne page glisser ~90 ms avant de construire la nouvelle : pas de coupure brusque ni d'écran noir.
    setTimeout(() => {
      try { const f = document.activeElement; if (f && /^(INPUT|TEXTAREA|SELECT)$/.test(f.tagName)) f.blur(); if (dest === 'back') back(); else { setRoot(dest); render(); window.scrollTo(0, 0); } } catch (e) {}
      out.cancel();
      const inn = a.animate([{transform: `translateX(${-dir * 22}%)`, opacity: .35}, {transform: 'none', opacity: 1}], {duration: 210, easing: 'cubic-bezier(.2,.8,.2,1)'});
      const done = () => { if (!swpAnim) return; swpAnim = false; a.style.willChange = ''; a.style.transition = ''; document.documentElement.classList.remove('moving'); swpReset(); };
      inn.onfinish = done; inn.oncancel = done; setTimeout(done, 450);
    }, 90);
  } else if (dest && (Math.abs(s.dx) > 65 || fast)) {
    // Nouvel onglet affiché tout de suite : il glisse en place depuis le côté (plus d'écran vide entre les deux)
    swpAnim = true; a.style.transition = 'none';
    if (dest === 'back') back(); else { setRoot(dest); render(); window.scrollTo(0, 0); }
    a.style.opacity = ''; a.style.transform = `translateX(${s.dx > 0 ? -22 : 22}%)`; void a.offsetWidth;
    requestAnimationFrame(() => { a.style.transition = 'transform .16s cubic-bezier(.2,.8,.2,1)'; a.style.transform = ''; setTimeout(() => { swpAnim = false; a.style.transition = ''; a.style.willChange = ''; swpReset(); }, 200); });
  } else { a.style.transform = ''; a.style.opacity = ''; setTimeout(() => { if (!swp) a.style.willChange = ''; }, 250); }
}, {passive: true});
document.addEventListener('touchcancel', () => { swp = null; if (ghost && !swpAnim) { ghost.el.classList.remove('on'); ghost.el.style.transform = ''; ghost = null; } swpReset(); }, {passive: true});

document.addEventListener('toggle', e => { const d = e.target; if (d.dataset && d.dataset.sec) { if (d.open) secOpen.add(d.dataset.sec); else secOpen.delete(d.dataset.sec); } }, true);
/* Toucher une case de chiffres (charge, reps, durée…) sélectionne tout : on tape directement la nouvelle valeur */
document.addEventListener('focusin', e => {
  const t = e.target;
  if (t.tagName !== 'INPUT' || !(/^(numeric|decimal)$/.test(t.inputMode) || t.type === 'number')) return;
  const sel = () => { try { if (document.activeElement === t) t.setSelectionRange(0, t.value.length); } catch (x) { try { t.select(); } catch (y) {} } };
  sel(); setTimeout(sel, 0); setTimeout(sel, 60);
});
