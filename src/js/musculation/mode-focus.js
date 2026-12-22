/* ----- Mode focus pendant la séance ----- */
let focusOn = (() => { try { return !!(S.active && localStorage.getItem('rn_focus') === '1'); } catch (e) { return false; } })(), focusEx = null, focusWake = null;
function focusKeep() { try { if (focusOn && S.active) localStorage.setItem('rn_focus', '1'); else localStorage.removeItem('rn_focus'); } catch (e) {} }
async function focusWakeSet(on) {
  try { if (on && 'wakeLock' in navigator && !focusWake) focusWake = await navigator.wakeLock.request('screen'); else if (!on && focusWake) { focusWake.release(); focusWake = null; } } catch (e) {}
}
function vFocus() {
  const A = S.active;
  if (focusEx != null && (!A.exercises[focusEx] || (!A.exercises[focusEx].sets.some(x => !x.done) && justChk && justChk.startsWith(focusEx + '-')))) focusEx = null;
  const ei = focusEx != null ? focusEx : curEx();
  const exit = `<button class="btn block fexit" data-act="focus-tog">${T('Voir toute la séance', 'Show the whole workout')}</button>`;
  const strip = A.exercises.length > 1 ? `<div class="fdtabs fstrip">${A.exercises.map((x, i) => `<button class="${i === (focusEx != null ? focusEx : curEx()) ? 'on' : ''}${x.sets.every(z => z.done) ? ' dn' : ''}" data-act="f-go" data-e="${i}" title="${esc(x.name)}" aria-label="${esc(x.name)}">${thumb(x.name, 34)}</button>`).join('')}</div>` : '';
  if (ei < 0) return `<div class="card focus" style="text-align:center"><h2>✅ ${T('Tout est fait!', 'All done!')}</h2><p class="muted">${T('Belle séance, aventurier.', 'Nice work, adventurer.')}</p><button class="btn primary block fdone" data-act="finish">${T('Terminer la séance', 'Finish workout')}</button></div>` + exit;
  const e = A.exercises[ei];
  if (isCardio(e)) return `<div class="card focus"><h3>${esc(e.name)}</h3><p class="muted">${T('Exercice de cardio : remplis-le dans la séance complète.', 'Cardio exercise: fill it in the full workout view.')}</p></div>` + exit;
  let si = e.sets.findIndex(s => !s.done); const allDone = si < 0; if (allDone) si = e.sets.length - 1;
  const s = e.sets[si], tm = isTimed(e), works = e.sets.filter(x => x.t !== 'W'), k = s.t === 'W' ? 0 : works.indexOf(s) + 1;
  const prev = prevFor(e.name); let pv = null;
  if (prev) { const list = s.t === 'W' ? prev.filter(x => x.t === 'W') : prev.filter(x => x.t !== 'W'); pv = list[e.sets.slice(0, si).filter(x => (x.t === 'W') === (s.t === 'W')).length]; }
  const resting = $('#timer') && $('#timer').classList.contains('show') && !$('#timer').classList.contains('fin');
  const left = Math.max(0, Math.round((timerEnd - Date.now()) / 1000));
  return `<div class="card focus">
    <div class="row between" style="align-items:center"><button class="btn fnav" data-act="f-nav" data-d="-1" ${ei <= 0 ? 'disabled' : ''} aria-label="${T('Exercice précédent', 'Previous exercise')}">‹</button>
      <div style="text-align:center;min-width:0;flex:1"><div class="row fnrow">${thumb(e.name, 34)}<b class="fname">${esc(e.name)}</b></div><div class="small muted">${T('Exercice', 'Exercise')} ${ei + 1} / ${A.exercises.length}</div></div>
      <button class="btn fnav" data-act="f-nav" data-d="1" ${ei >= A.exercises.length - 1 ? 'disabled' : ''} aria-label="${T('Exercice suivant', 'Next exercise')}">›</button></div>
    <div class="fset">${allDone ? `✅ ${T('Exercice terminé', 'Exercise done')}` : s.t === 'W' ? T('Échauffement', 'Warm-up') : `${T('Série', 'Set')} ${k} / ${works.length}`}</div>
    <div class="fdots">${e.sets.map((x, i) => `<i class="${x.done ? 'on' : ''} ${i === si && !allDone ? 'cur' : ''} ${x.t === 'W' ? 'w' : ''}"></i>`).join('')}</div>
    <div class="small muted" style="text-align:center;margin-bottom:10px">${pv ? `${T('Dernière fois', 'Last time')}${CLN()} ${pv.w === '' || pv.w == null || +pv.w === 0 ? BWL() : DN(+wShow(e.name, pv.w))}×${pv.r}${tm ? ' s' : ''}` : T('Première fois', 'First time')}</div>
    ${!allDone && s.t !== 'W' && !resting ? bossLine(e.name, ei) : ''}
    ${resting ? `<div class="frest"><span class="small muted">${T('Repos', 'Rest')}</span><b id="ftv" data-act="bigtimer">${Math.floor(left / 60)}:${pad2(left % 60)}</b><div class="row" style="gap:8px;justify-content:center"><button class="btn sm" data-act="timer-sub">−15 s</button><button class="btn sm" data-act="timer-add">+30 s</button><button class="btn sm primary" data-act="timer-stop">${T('Passer', 'Skip')}</button></div></div>` : ''}
    ${allDone ? '' : `<div class="fgrid">
      <div class="fbox"><span class="small muted">${isBWEx(e.name) ? `${T('Charge ajoutée', 'Added weight')} (${U()}) · ${T('vide = poids du corps', 'empty = bodyweight')}` : sideOf(e.name) ? U() + T(' par côté', ' per side') : U()}</span><div class="fstep"><button class="btn" data-act="f-step" data-k="w" data-d="-1" data-e="${ei}" data-s="${si}">−</button><input inputmode="decimal" value="${esc(wIn(e.name, s.w))}" placeholder="${isBWEx(e.name) ? BWL() : '—'}" data-in="w" data-e="${ei}" data-s="${si}"><button class="btn" data-act="f-step" data-k="w" data-d="1" data-e="${ei}" data-s="${si}">+</button></div>${sideOf(e.name) && +s.w > 0 ? `<span class="ftot">= ${DN(+s.w)} ${U()} ${T('au total', 'total')}</span>` : ''}</div>
      <div class="fbox"><span class="small muted">${tm ? T('Secondes', 'Seconds') : 'Reps'}</span><div class="fstep"><button class="btn" data-act="f-step" data-k="r" data-d="-1" data-e="${ei}" data-s="${si}">−</button><input inputmode="numeric" value="${esc(s.r)}" placeholder="${esc(s.ph)}" data-in="r" data-e="${ei}" data-s="${si}"><button class="btn" data-act="f-step" data-k="r" data-d="1" data-e="${ei}" data-s="${si}">+</button></div></div></div>
    <button class="btn primary block fdone" data-act="done" data-e="${ei}" data-s="${si}">${ic('check', 18)} ${uniOn(e) && !s.done ? (s.h ? T('Deuxième côté fait', 'Second side done') : T('Premier côté fait', 'First side done')) : T('Valider la série', 'Log the set')}</button>`}
    ${exit}</div>` + strip;
}
