/* ---------- Mode écran déplié (téléphone pliable, tablette) : séance à gauche, chrono et historique à droite ---------- */
let foldEx = null;
let VW = innerWidth; addEventListener('resize', () => { VW = innerWidth; }, {passive: true});
const foldWide = () => S.settings.fold !== false && VW >= 700;
const foldActive = () => foldWide() && cur().v === 'workout' && !!S.active;
function foldSpark(name) {
  const ss = exSessions(name).slice().sort((a, b) => a.h.date.localeCompare(b.h.date)).slice(-12);
  /* bestVal donne le 1RM, ou les répétitions / 1000 sans charge : les deux ne vont pas sur la même courbe (« 0 → 0 lb » aux tractions) */
  const all = ss.map(x => bestVal(x.e)).filter(x => x > 0 && x < 5000), kg = all.filter(x => x >= 1), rp = kg.length < 2, v = rp ? all.filter(x => x < 1).map(x => Math.round(x * 1000)) : kg;
  if (v.length < 2) return '';
  const W = 300, H = 70, mn = Math.min(...v), mx = Math.max(...v), r = mx - mn || 1;
  const pts = v.map((y, i) => [Math.round(i / (v.length - 1) * (W - 8) + 4), Math.round(H - 6 - (y - mn) / r * (H - 16))]);
  const d = pts.map((q, i) => (i ? 'L' : 'M') + q[0] + ' ' + q[1]).join(' ');
  return `<div class="small muted" style="margin:10px 0 2px">${rp ? T('Répétitions max, dernières séances', 'Max reps, recent workouts') : T('1RM estimé, dernières séances', 'Est. 1RM, recent workouts')} · ${Math.round(v[0])} → <b style="color:var(--text)">${Math.round(v[v.length - 1])}${rp ? '' : ' ' + U()}</b></div>
    <svg viewBox="0 0 ${W} ${H}" width="100%" height="${H}" preserveAspectRatio="none" aria-hidden="true"><path d="${d} L${W - 4} ${H} L4 ${H}Z" fill="color-mix(in srgb,var(--accent) 16%,transparent)" stroke="none"/><path d="${d}" fill="none" stroke="var(--accent)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/>${pts.map(q => `<circle cx="${q[0]}" cy="${q[1]}" r="2.5" fill="var(--accent)"/>`).join('')}</svg>`;
}
/* 12.17.6 : en paysage, le panneau de droite sert à valider la série sans chercher la ligne */
function foldAct(e, ei, nx, si, k, works) {
  if (!nx || isCardio(e)) return `<div class="fdcard"><span class="small muted">${T('Prochaine série', 'Next set')}</span><div class="fdnext">${nx ? esc(e.name) : T('Exercice terminé', 'Exercise done')}</div><div class="small muted">${esc(e.name)}</div></div>`;
  const tm = isTimed(e), side = sideOf(e.name);
  return `<div class="fdcard fdact"><div class="fdah"><b>${T('Prochaine série', 'Next set')} — ${nx.t === 'W' ? T('Échauffement', 'Warm-up') : `${T('Série', 'Set')} ${k} / ${works.length}`}</b><span class="small muted">${esc(e.name)}</span>
      <div class="fdots">${e.sets.map((x, i) => `<i class="${x.done ? 'on' : ''} ${i === si ? 'cur' : ''} ${x.t === 'W' ? 'w' : ''}"></i>`).join('')}</div></div>
    <div class="fdstep"><div class="fdbox"><span class="small muted">${isBWEx(e.name) ? '+' + U() : side ? U() + T(' par côté', ' per side') : U()}</span><div class="fdrow"><button class="btn" data-act="f-step" data-k="w" data-d="-1" data-e="${ei}" data-s="${si}" aria-label="${T('Moins', 'Less')}">${ic('minus', 16)}</button><input inputmode="decimal" value="${esc(wIn(e.name, nx.w))}" placeholder="${isBWEx(e.name) ? BWL() : '—'}" data-in="w" data-e="${ei}" data-s="${si}"><button class="btn" data-act="f-step" data-k="w" data-d="1" data-e="${ei}" data-s="${si}" aria-label="${T('Plus', 'More')}">${ic('plus', 16)}</button></div>${side && +nx.w > 0 ? `<span class="ftot">= ${DN(+nx.w)} ${U()} ${T('au total', 'total')}</span>` : ''}</div>
      <div class="fdbox"><span class="small muted">${tm ? T('Secondes', 'Seconds') : T('Répétitions', 'Reps')}</span><div class="fdrow"><button class="btn" data-act="f-step" data-k="r" data-d="-1" data-e="${ei}" data-s="${si}" aria-label="${T('Moins', 'Less')}">${ic('minus', 16)}</button><input inputmode="numeric" value="${esc(nx.r)}" placeholder="${esc(nx.ph)}" data-in="r" data-e="${ei}" data-s="${si}"><button class="btn" data-act="f-step" data-k="r" data-d="1" data-e="${ei}" data-s="${si}" aria-label="${T('Plus', 'More')}">${ic('plus', 16)}</button></div></div></div>
    <button class="btn primary block fdgo" data-act="done" data-e="${ei}" data-s="${si}">${ic('check', 17)} ${uniOn(e) && !nx.done ? (nx.h ? T('Deuxième côté fait', 'Second side done') : T('Premier côté fait', 'First side done')) : T('Valider la série', 'Log the set')}</button></div>`;
}
function foldSide() {
  const A = S.active; if (!A) return '';
  let ei = foldEx != null && A.exercises[foldEx] ? foldEx : curEx(); if (ei < 0) ei = A.exercises.length - 1;
  const e = A.exercises[ei]; if (!e) return '';
  const tEl = $('#timer'), resting = tEl && tEl.classList.contains('show') && !tEl.classList.contains('fin');
  const left = restLeft();
  let si = e.sets.findIndex(s => !s.done), works = e.sets.filter(x => x.t !== 'W');
  const nx = si >= 0 ? e.sets[si] : null, k = nx ? (nx.t === 'W' ? 0 : works.indexOf(nx) + 1) : 0;
  const top = resting
    ? `<div class="fdcard frest2"><span class="small muted">${T('Repos', 'Rest')} · ${T('touche le chrono pour le plein écran', 'tap the timer for full screen')}</span><b id="fdv" data-act="bigtimer" title="${T('Plein écran', 'Full screen')}">${Math.floor(left / 60)}:${pad2(left % 60)}</b><div class="row" style="gap:8px;justify-content:center"><button class="btn sm" data-act="timer-sub">−15 s</button><button class="btn sm" data-act="timer-add">+30 s</button><button class="btn sm primary" data-act="timer-stop">${T('Passer', 'Skip')}</button></div></div>`
    : foldAct(e, ei, nx, si, k, works);
  const rec = computeRecords().find(r => exerciseKey(r.name) === exerciseKey(e.name));
  const ss = exSessions(e.name).slice().sort((a, b) => b.h.date.localeCompare(a.h.date)).filter(x => x.h.id !== A.id).slice(0, 5);
  const tabs = A.exercises.length > 1 ? `<div class="fdtabs">${A.exercises.map((x, i) => `<button class="${i === ei ? 'on' : ''}" data-act="fold-ex" data-e="${i}" title="${esc(x.name)}">${thumb(x.name, 30)}</button>`).join('')}</div>` : '';
  return `${top}${tabs}${resting ? '' : `<div class="grid2 fdadd"><button class="btn sm" data-act="add-exo">${ic('plus', 15)} ${T('Ajouter un exercice', 'Add exercise')}</button><button class="btn sm" data-act="cardio-add">${ic('plus', 15)} ${T('Ajouter du cardio', 'Add cardio')}</button></div>`}
    <div class="fdcard"><div class="row" style="gap:10px;align-items:center">${thumb(e.name, 44)}<div style="min-width:0;flex:1"><b>${esc(e.name)}</b><div class="small muted">${T('Exercice', 'Exercise')} ${ei + 1} / ${A.exercises.length}</div></div><button class="btn sm" data-act="exo" data-n="${esc(e.name)}" aria-label="${T('Instructions', 'Instructions')}">📖</button></div>
      ${rec && rec.best ? `<div class="row" style="gap:8px;margin-top:10px"><div class="stat"><span class="muted small">${T('Meilleure série', 'Best set')}</span><b class="pr">${DN(rec.best.w)}×${rec.best.r}</b></div><div class="stat"><span class="muted small">${T('1RM estimé', 'Est. 1RM')}</span><b>${Math.round(rec.best.v)} ${U()}</b></div></div>` : ''}
      ${foldSpark(e.name)}</div>
    <p class="muted small" style="margin:14px 0 6px">${T('Dernières fois', 'Recent sets')}</p>
    ${ss.length ? ss.map(({h: hs, e: ex}) => { let n = 0; return `<div class="fdcard fdh"><div class="row between"><b class="small">${esc(hs.routineName || '')}</b><span class="tag">${new Date(hs.date).toLocaleDateString(LOC(), {day: 'numeric', month: 'short'})}</span></div>${ex.sets.map(s => `<div class="row between small" style="padding:1px 0"><span class="muted">${s.t === 'W' ? T('Échauff.', 'Warm-up') : T('Série', 'Set') + ' ' + (++n)}</span><span>${fmtSet(s, true, ex.name)}</span></div>`).join('')}</div>`; }).join('')
      : `<div class="empty">${T('Première fois pour cet exercice.', 'First time doing this exercise.')}</div>`}`;
}
function foldPaint() {
  const on = foldActive(); document.body.classList.toggle('fold', on);
  if (!on) return;
  const a = document.getElementById('foldside'); if (!a) return;
  a.innerHTML = foldSide();
  try { iconize(a); } catch (e) {}
}
document.addEventListener('click', ev => {
  if (!document.body.classList.contains('fold')) return;
  const c = ev.target.closest('#app .foldmain [id^="wex"]'); if (!c) return;
  if (ev.target.closest('input,button,select,textarea,[data-act]')) { setTimeout(foldPaint, 0); return; }
  const i = +c.id.slice(3); if (i !== foldEx) { foldEx = i; foldPaint(); }
});
document.addEventListener('focusin', ev => {
  if (!document.body.classList.contains('fold')) return;
  const c = ev.target.closest && ev.target.closest('#app .foldmain [id^="wex"]'); if (!c) return;
  const i = +c.id.slice(3); if (i !== foldEx) { foldEx = i; foldPaint(); }
});
/* 12.326.0 : un téléphone pliable qu'on ferme n'annonce pas toujours sa nouvelle largeur (événement resize perdu ou trop tôt) : la séance restait en deux colonnes sur l'écran étroit.
   On compare donc la largeur réelle et ce qui est affiché à chaque signal possible, et une fois par seconde pendant une séance (updElapsed). */
function foldSync() {
  VW = innerWidth;
  if (cur().v !== 'workout' || !S.active) return;
  if (foldActive() !== !!document.getElementById('foldside')) render();
}
addEventListener('resize', () => { foldSync(); setTimeout(foldSync, 350); });
addEventListener('pageshow', foldSync);
document.addEventListener('visibilitychange', () => { if (!document.hidden) foldSync(); });
try { matchMedia('(min-width:700px)').addEventListener('change', foldSync); } catch (e) {}

document.addEventListener('toggle', e => { const d = e.target; if (!d || !d.dataset || !d.dataset.gid) return; S.settings.gOpen = S.settings.gOpen || {}; S.settings.gOpen[d.dataset.gid] = d.open; save();
  const fb = d.querySelector(':scope > .gfb'); if (d.open && fb && !fb.childElementCount && GSB[d.dataset.gid]) { try { fb.innerHTML = GSB[d.dataset.gid](); iconize(fb); friFill(); } catch (e2) {} } }, true);
let animNext = true, ANIM = true; // les graphiques s'animent seulement à l'ouverture d'un écran (pas à chaque mise à jour)
/* 12.269.0 : écran de séance mis à jour sur place. Quand la séance se redessine (série cochée, poids changé), seuls les nœuds qui changent sont touchés
   au lieu de tout recréer : le téléphone ne recalcule plus le style et la mise en page de tout l'écran à chaque toucher.
   Le HTML produit est le même qu'avant ; un champ en cours de saisie garde sa valeur et le focus. Retour à innerHTML en cas d'erreur. */
function morphTo(el, html) { const t = document.createElement('template'); t.innerHTML = html; morphKids(el, t.content); }
function morphKids(a, b) {
  const bn = Array.from(b.childNodes);
  for (let i = 0; i < bn.length; i++) {
    const x = a.childNodes[i], y = bn[i];
    if (!x) { a.appendChild(y); continue; }
    if (x.nodeType !== y.nodeType || x.nodeName !== y.nodeName || (x.nodeType === 1 && x.id !== y.id)) { a.replaceChild(y, x); continue; }
    if (x.nodeType !== 1) { if (x.nodeValue !== y.nodeValue) x.nodeValue = y.nodeValue; continue; }
    morphEl(x, y);
  }
  while (a.childNodes.length > bn.length) a.removeChild(a.lastChild);
}
function morphEl(x, y) {
  const xa = x.attributes, ya = y.attributes, keepOk = x.nodeName === 'IMG' && x.classList.contains('ok') && x.getAttribute('src') === y.getAttribute('src'); /* image déjà chargée : son onload ne repassera pas */
  for (let i = xa.length - 1; i >= 0; i--) { const n = xa[i].name; if (!y.hasAttribute(n)) x.removeAttribute(n); }
  for (let i = 0; i < ya.length; i++) { const at = ya[i]; if (x.getAttribute(at.name) !== at.value) x.setAttribute(at.name, at.value); }
  if (keepOk && !x.classList.contains('ok')) x.classList.add('ok');
  const tag = x.nodeName, mine = x === document.activeElement;
  if (tag === 'INPUT') { if (!mine) { if (x.type === 'checkbox' || x.type === 'radio') x.checked = y.hasAttribute('checked'); else x.value = y.getAttribute('value') || ''; } return; }
  if (tag === 'TEXTAREA') { if (!mine) x.value = y.textContent; return; }
  morphKids(x, y);
  if (tag === 'SELECT' && !mine) { const o = y.querySelector('option[selected]'); if (o) x.value = o.value; else if (x.options.length) x.selectedIndex = 0; }
}
function render() {
  if (window.rlBoot && cur().v === 'workout' && S.active && S.active.cl) stack = [{v: 'cardio'}, {v: 'clive'}]; // pas au tout premier affichage : l'écran du cardio a besoin de tout le script
  setTimeout(() => { try { Amb.sync(); } catch (e) {} }, 0); /* 12.60.0 : ambiance du lieu */
  RC = {}; if (cur().v !== 'workout') WC = null; { const g = pcSig(); if (PC.sig !== g) PC = {sig: g}; } if (GAME()) try { pclXpSync(); } catch (e) {} /* 12.53.0 : XP de la classe active */ wearPush(); if (cur().v !== 'gchat') document.documentElement.classList.remove('gcfull');
  ANIM = !!navAnim || animNext; animNext = false;
  if (selR && cur().v !== 'train') { selR = null; const sb = document.getElementById('selbar'); if (sb) sb.remove(); document.body.classList.remove('selon'); }
  if (selH && !HVIEWS.includes(cur().v)) { selH = null; const sb = document.getElementById('selbar'); if (sb) sb.remove(); document.body.classList.remove('selon'); }
  if (selX && cur().v !== selXView(selX.k)) { selX = null; const sb = document.getElementById('selbar'); if (sb) sb.remove(); document.body.classList.remove('selon'); }
  applyLang();
  renderChrome();
  if (!VIEWS[cur().v]) setRoot('train');
  let html = mdrBan() && MDR_SOC.includes(cur().v) ? mdrCard() : vueDecor(cur().v, VIEWS[cur().v][1]()); /* 12.151.0 ; vueDecor : scène du poste en tête des écrans du jeu (src/js/village/decor.js) */ setTimeout(() => { try { a11yFix(document.getElementById('app')); } catch (e) {} }, 0);
  const c = cur();
  const fold2 = foldActive(); document.body.classList.toggle('fold', fold2);
  if (fold2) html = `<div class="foldwrap"><div class="foldmain">${html}</div><aside class="foldside" id="foldside">${foldSide()}</aside></div>`;
  $('#title').textContent = c.v === 'workout' && S.active ? S.active.routineName : c.v === 'setp' ? setpTitle() : TR_SUB.includes(c.v) && stack.length === 1 ? T('Entraînement', 'Training') /* 12.17.5 : même en-tête sur les 5 sous-onglets (plus de saut) */ : typeof VIEWS[c.v][0] === 'function' ? VIEWS[c.v][0]() : VIEWS[c.v][0];
  $('#back').style.visibility = stack.length > 1 ? 'visible' : 'hidden'; $('#back').style.display = stack.length > 1 ? '' : 'none'; /* 12.286.0 : sans flèche, le titre s'aligne avec les cartes */
  $('#hdr').innerHTML = headerRight(c.v);
  { const ap = $('#app'); let done = false; if (c.v === 'workout' && ap.dataset.mv === 'workout' && !navAnim) { try { morphTo(ap, html); done = true; } catch (e) {} } if (!done) ap.innerHTML = html; ap.dataset.mv = c.v; }
  try { const sk = GAME() && GM_SKIN.includes(c.v); document.body.classList.toggle('gmskin', sk); if (sk) document.querySelectorAll('#app .sysh').forEach(e => { const t = e.textContent.trim(); if (/^\[.*\]$/.test(t)) e.textContent = t.replace(/^\[\s*|\s*\]$/g, ''); }); } catch (e) {} /* 12.49.0 : peau des écrans du jeu */
  document.querySelectorAll('nav button').forEach(b => b.classList.toggle('on', b.dataset.tab === tabOf(stack[0].v)));
  try { const nb = document.querySelector('nav [data-tab="friends"]'); if (nb) nb.classList.toggle('new', frNewN() > 0 && stack[0].v !== 'friends'); } catch (e) {}
  if (stack[0].v === 'cardio' || stack[0].v === 'timers') S.settings.cdSub = stack[0].v;
  if (TR_SUB.includes(stack[0].v)) S.settings.trSub = stack[0].v; // dernier sous-onglet ouvert dans Entraînement
  try { if (ROOT_TABS.includes(stack[0].v)) localStorage.setItem('cm-tab', stack[0].v); } catch (e) {}
  afterRender(c);
  try { iconize($('#app')); iconize($('#hdr')); } catch (e) {}
  if (c.v === 'workout') setTimeout(maybeTourWo, 700);
  else if (TOUR_VIEW[c.v]) setTimeout(() => maybeTourView(c.v), 700);
  else if (c.v === 'train' && S.settings.tourPending) setTimeout(maybeTourMain, 900);
  if (c.v === 'train' && selR) selSortables();
  if (selX && c.v === selXView(selX.k)) selXSortables();
  updWobar();
  updElapsed();
  justChk = null;
  if (!icoObs) { try { startIconObs(); } catch (e) { setTimeout(startIconObs, 0); } }
  document.body.classList.toggle('focusing', !!(focusOn && S.active && cur().v === 'workout'));
  document.body.classList.toggle('stimm', cur().v === 'stplay'); updRunbars(); /* 12.185.0 : après stimm, pour mesurer les barres affichées */
  { const hd = document.querySelector('header'), nv = document.querySelector('nav'); if (hd && hd.offsetHeight) document.documentElement.style.setProperty('--hdh', hd.offsetHeight + 'px'); if (nv && nv.offsetHeight) document.documentElement.style.setProperty('--navh', nv.offsetHeight + 'px'); }
  { const sg = document.querySelector('#app .trseg'), on = sg && sg.querySelector('button.on'); if (on && sg.scrollWidth > sg.clientWidth) sg.scrollLeft = on.offsetLeft - (sg.clientWidth - on.offsetWidth) / 2; }
  if (navAnim) { const d = navAnim === true ? 'fade' : navAnim; navAnim = false; const a = $('#app'); a.classList.remove('enter', 'nv-fwd', 'nv-back', 'nv-fade'); void a.offsetWidth; a.classList.add('enter', 'nv-' + d); clearTimeout(enterT); enterT = setTimeout(() => a.classList.remove('enter', 'nv-fwd', 'nv-back', 'nv-fade'), 450); } // l'apparition en fondu une seule fois : les mises à jour suivantes ne la rejouent plus
  syncWake();
  snapLater();
  try { friFill(); } catch (e) {}
  if (LV()) { lockSync(); widgetSync(); }
  if (GAME() && !S.active && S.history.length) setTimeout(revealCheck, 1500);
}
document.addEventListener('visibilitychange', raNoticeObserve);
function afterRender(c) {
  raNoticeObserve();
  if (c.v === 'foodm') setTimeout(phFill, 0);
  coachFit(c);
  try { fdFab(c); } catch (e) {}
  if (c.v === 'graid' && c.focusRaidCombo) setTimeout(() => { if (cur() === c) focusRaidNotice(); }, 0);
  if (c.v === 'notifs') setTimeout(notifRestorePending, 0);
  if (GAME() && moonOn()) setTimeout(moonNotice, 0);
  if (c.v === 'st-body' || (c.v === 'muscles' && musT === 'map')) {
    const {out, max} = RC.bodyVolumeMap || bodyVolumeMap();
    paintMuscleMap(m => {
      const color = HEAT[heatLv(out[m] || 0, max)];
      return color ? [color, color] : RECOVERY_COLORS.unknown;
    }, bmSelection, m => { bmSelection = m; render(); });
  }
  if (c.v === 'recov' || (c.v === 'muscles' && musT === 'recov')) {
    const {f, heads} = RC.recoveryMap || recovery();
    /* 12.149.1 : vue de dos = arrière d'épaule, vue de face = avant et côté */
    const fv = (m, side) => m !== 'delts' ? f[m] : side === 'back' ? heads.rear : heads.front == null && heads.side == null ? undefined : Math.max(heads.front || 0, heads.side || 0);
    paintMuscleMap((m, side) => { const v = fv(m, side); return RECOVERY_COLORS[recoveryBand(v == null ? null : Math.round((1 - v) * 100))]; }, recoverySelection,
      m => { recoverySelection = m; render(); });
  }
  if (c.v === 'murank' || (c.v === 'muscles' && musT === 'rank')) {
    const {res} = RC.muscleRankMap || muscleRanks();
    paintMuscleMap(m => res[m]?.rk ? ['#263044', RKC[res[m].rk]] : RECOVERY_COLORS.unknown, mrSel,
      m => { if (res[m]) { mrSel = mrSel === m ? null : m; render(); } });
  }
  try { ghostPaint(c); } catch (e) {}
  try { fdSelAct(); } catch (e) {}
  document.body.classList.toggle('rdw', c.v === 'redit' && rdWide());
  if (c.v === 'redit') { if (rdWas !== null && rdWas !== rdWide()) { render(); return; } rdCatRender(); }
  if (c.v === 'routine') { const r = S.routines.find(x => x.id === c.rid); if (r) drawChart(routinePoints(r)); }
  if (c.v === 'exdetail') { const P = exPoints(c.n); drawChart(P, exMetric === 'vol' ? [] : projPts(P)); }
  if (c.v === 'measures') { const P = bodySeries(bodyMetric).map(p => ({d: p.d + 'T12:00', v: +p.v})); drawChart(P, NUTRI.some(x => x[0] === bodyMetric) || measMine().some(x => x.k === bodyMetric) ? [] : projPts(P)); }
  if (false && c.v === 'calendar' && !c.scrolled) { c.scrolled = true; setTimeout(() => window.scrollTo(0, calMode === 'year' ? 0 : document.body.scrollHeight), 0); }
  if (false) calWatch(); else if (calObs) { calObs.disconnect(); calObs = null; }
}
const fmtDur = ms => { const s = Math.max(0, Math.floor(ms / 1000)), hh = Math.floor(s / 3600), mm = Math.floor(s / 60) % 60, ss = s % 60; return hh ? `${hh}:${pad2(mm)}:${pad2(ss)}` : `${mm}:${pad2(ss)}`; };
function woStats() { const a = S.active; let d = 0, n = 0; a.exercises.forEach(e => e.sets.forEach(s => { n++; if (s.done) d++; })); return {d, n}; }
/* 12.159.0 : bas libre d'un écran qui ne défile pas (Coach, chat de guilde) : au-dessus de la barre de séance et du minuteur de repos quand ils sont affichés */
function wobFree(bot) { ['#wobar', '#timer', '#runbars.show'].forEach(q => { const w = $(q), r = w && w.getBoundingClientRect(); if (r && r.height && r.top > 100 && r.top < bot) bot = r.top; }); return bot; }
function updWobar() {
  const el = $('#wobar'); if (!el) return;
  const on = !!S.active && cur().v !== 'workout' && cur().v !== 'clive';
  el.classList.toggle('show', on); document.body.classList.toggle('wob', on);
  if (!on) return;
  const {d, n} = woStats();
  el.innerHTML = `<span class="wt">${IC('timer', '⏱', 18)} <span id="wobt">${fmtDur(Date.now() - new Date(S.active.start))}</span></span><span class="wn">${esc(S.active.routineName)}</span><span class="small muted">${d}/${n} ${T('séries', 'sets')}</span><b style="color:var(--accent)">›</b>`;
}
/* 12.185.0 : une barre par séance en cours hors de son lecteur : Étirements (vue `stplay`), Intervalles (`#tmplayer`), Méditation (`#medplayer`), Chronomètre (`#chrplayer`).
   Toucher = rouvrir le lecteur ; bouton rond = pause / reprise (« Fait » pour une étape en répétitions) ; × = la question Terminer / Abandonner du lecteur.
   Le HTML n'est refait que si une barre change (rbKey) ; sinon seul le temps bouge, deux fois par seconde. */
let rbKey = '';
const rbT = sec => fmtDur(Math.max(0, sec) * 1000); /* même écriture que la barre de muscu : 0:55, 12:04, 1:02:10 */
function runBars() {
  const L = [], v = cur().v;
  if (stp && !stp.done && v !== 'stplay') {
    const st = stp.steps[stp.i], fr = stp.rt.free, reps = stp.phase === 'reps', left = Math.max(0, ((stp.paused ?? stp.end) - (stp.paused ? 0 : Date.now())) / 1000);
    L.push({k: 'st', i: 'person', t: reps ? `${+st.it.reps || 10} ${T('rép.', 'reps')}` : rbT(Math.ceil(left - 1e-6)), n: fr ? T('Étirement libre', 'Free stretch') : stName(st.it),
      s: fr ? (fr.n ? `${st.set}/${fr.n}` : `${T('Tour', 'Round')} ${st.set}`) : `${st.k + 1}/${stp.rt.items.length}`, p: reps ? 'ok' : stp.paused ? 'play' : 'pause'});
  }
  if (tmp && !tmp.done && !$('#tmplayer')) {
    const ph = tmp.seq[tmp.i], left = ph.reps ? 0 : Math.max(0, tmp.paused != null ? tmp.paused / 1000 : (tmp.end - Date.now()) / 1000);
    L.push({k: 'tm', i: 'repeat', c: /^#[0-9a-f]{6}$/i.test(ph.c || '') ? ph.c : '', t: ph.reps ? `${ph.reps} ${T('rép.', 'reps')}` : rbT(Math.ceil(left)), n: `${ph.n} · ${tmN(tmp.t)}`,
      s: ph.r ? `${ph.r}${tmp.t.inf ? '' : '/' + ph.R}` : `${tmp.i + 1}/${tmp.seq.length}`, p: ph.reps ? 'ok' : tmp.paused != null ? 'play' : 'pause'});
  }
  if (medp && !medp.done && !$('#medplayer')) {
    const el = medEl(), prep = !!medp.prep, run = prep ? !!medp.prep.t : !!medp.run;
    L.push({k: 'md', i: BREATH[medp.kind] ? 'wind' : 'moon', t: rbT(prep ? Math.ceil(medPrepLeft() / 1000) : medp.dur ? Math.ceil(Math.max(0, medp.dur - el) / 1000) : Math.floor(el / 1000)), n: medp.name, s: prep ? T('Prépare-toi', 'Get ready') : '', p: run ? 'pause' : 'play'});
  }
  if ((chr.start || chr.acc) && !$('#chrplayer')) L.push({k: 'ch', i: 'timer', t: rbT(Math.floor(chrNow() / 1000)), n: T('Chronomètre', 'Stopwatch'), s: chr.laps.length ? `${T('Tour', 'Lap')} ${chr.laps.length + 1}` : '', p: chr.start ? 'pause' : 'play'});
  return L;
}
const RB_NAME = {st: ['la séance d’étirements', 'the stretching session'], tm: ['le minuteur', 'the timer'], md: ['la méditation', 'the meditation'], ch: ['le chronomètre', 'the stopwatch']};
function updRunbars() {
  const el = $('#runbars'); if (!el) return;
  const L = runBars(), key = L.map(b => [b.k, b.n, b.s, b.p, b.c].join('|')).join('§') + '§' + T('f', 'e') + ($('#wobar.show') ? 'w' : '');
  if (key === rbKey) { L.forEach(b => { const t = el.querySelector(`[data-rbt="${b.k}"]`); if (t && t.textContent !== b.t) t.textContent = b.t; }); return; }
  rbKey = key;
  el.innerHTML = L.map(b => { const nm = T(...RB_NAME[b.k]);
    return `<div class="rbar rb-${b.k}" data-act="rb-go" data-k="${b.k}" role="button" tabindex="0" aria-label="${T('Ouvrir', 'Open')} ${nm}"${b.c ? ` style="--rbc:${b.c}"` : ''}><span class="wt">${ic(b.i, 18)}<span data-rbt="${b.k}">${esc(b.t)}</span></span><span class="wn">${esc(b.n)}</span>${b.s ? `<span class="small muted rbs">${esc(b.s)}</span>` : ''}`
      + `<button class="rbb" data-act="rb-pause" data-k="${b.k}" aria-label="${b.p === 'ok' ? T('Fait', 'Done') : b.p === 'play' ? T('Reprendre', 'Resume') : 'Pause'}">${b.p === 'ok' ? ic('check', 18) : icf(b.p, 16)}</button>`
      + `<button class="rbb" data-act="rb-x" data-k="${b.k}" aria-label="${T('Terminer ou abandonner', 'Finish or discard')} ${nm}">${ic('x', 18)}</button></div>`; }).join('');
  el.classList.toggle('show', L.length > 0); document.body.classList.toggle('rb', L.length > 0); rbFit();
}
function rbFit() { const el = $('#runbars'), w = $('#wobar'), st = document.body.style; st.setProperty('--rbh', (el && el.offsetHeight ? el.offsetHeight + 8 : 0) + 'px'); st.setProperty('--wobh', (w && w.offsetHeight ? w.offsetHeight + 8 : 0) + 'px'); }
window.addEventListener('resize', () => { rbKey = ''; });
/* Actions des barres : k = st | tm | md | ch */
function rbAct(act, k) {
  if (act === 'go') { if (k === 'st') { if (cur().v !== 'stplay') go('stplay'); } else if (k === 'tm') tmShow(); else if (k === 'md') medShow(); else chrOpen(false); }
  else if (act === 'pause') {
    if (k === 'st') { if (stp && stp.phase === 'reps') stNextStep(); else stPauseTog(); }
    else if (k === 'tm') { if (tmp && tmp.seq[tmp.i].reps) tmDoneStep(); else tmPauseTog(); }
    else if (k === 'md') medPauseTog(); else chrTog();
    haptic(15);
  } else {
    if (k === 'st') openStExit(); else if (k === 'tm') tmExitAsk(); else if (k === 'md') medExitAsk();
    else modal(`<div class="stmenu"><h2 style="margin-top:0">${T('Remettre le chronomètre à zéro?', 'Reset the stopwatch?')}</h2><p class="muted" style="margin:0 0 6px">${T('Le temps et les tours seront effacés.', 'The time and laps will be cleared.')}</p>
      <button class="btn block stquit2" data-act="chr-zero">${ic('trash', 18)} ${T('Remettre à zéro', 'Reset')}</button><button class="btn block" data-act="close">${T('Annuler', 'Cancel')}</button></div>`);
  }
  updRunbars();
}
setInterval(updRunbars, 500);
function updElapsed() {
  { const w = $('#wobt'); if (w && S.active) w.textContent = fmtDur(Date.now() - new Date(S.active.start)); }
  if (!S.active) return;
  if (!document.hidden && innerWidth !== VW) foldSync();
  const t = fmtDur(Date.now() - new Date(S.active.start));
  const el = $('#elapsed'); if (el) el.textContent = '⏱ ' + t;
  const el2 = $('#elapsed2'); if (el2) el2.textContent = t;
  const sv = $('#swv'); if (sv && sw) sv.textContent = fmtSec((Date.now() - sw.t0) / 1000);
}
setInterval(updElapsed, 1000);


