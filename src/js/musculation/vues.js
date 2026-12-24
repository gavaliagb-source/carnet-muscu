/* ===================== Vues ===================== */
const exl = n => `<span class="exlink" data-act="exo" data-n="${esc(n)}">${esc(exerciseLabel(n))}</span>`;
let sw = null;
function prevCell(prev, s, k, n) {
  if (!prev) return '—';
  const list = s.t === 'W' ? prev.filter(x => x.t === 'W') : prev.filter(x => x.t !== 'W');
  const p = list[k]; if (!p) return '—';
  return p.u === 's' ? fmtSec(p.r) : `${p.w === '' || p.w == null ? BWL() : DN(wShow(n, p.w))}×${p.r}`;
}
function vWorkout() {
  const a = S.active;
  if (!a) { setRoot('train'); return vTrain(); }
  if (!a.exercises.length) return `<div class="empty">Séance vide. Ajoute ton premier exercice.</div><button class="btn primary block" data-act="add-exo">＋ Ajouter un exercice</button><div class="gap"></div><button class="btn danger block" data-act="cancel-workout">Abandonner</button>`;
  const {d: dS, n: nS} = woStats(), ce = curEx();
  const ftog = ''; // 9.194 : le mode focus est un petit bouton dans la barre du haut (la 1re série reste visible sans défiler)
  const prog = `<div class="wprog"><div class="row between small"><span>${ce >= 0 ? T(`Exercice ${ce + 1}/${a.exercises.length}`, `Exercise ${ce + 1}/${a.exercises.length}`) : T('✅ Tout est fait!', '✅ All done!')}</span><span class="row" style="gap:10px"><span id="hrlive">${hrLiveTxt()}</span><span class="muted">${dS}/${nS} ${T('séries', 'sets')}</span>${(FRS().list || []).length ? `<button class="wfoc" data-act="wo-invis" aria-pressed="${invisNow()}" aria-label="${invisNow() ? T('Séance invisible pour tes amis', 'Workout hidden from your friends') : T('Cacher cette séance à mes amis', 'Hide this workout from my friends')}" style="${invisNow() ? '' : 'opacity:.55'}">${ic(invisNow() ? 'eyeOff' : 'eye', 16)}</button>` : ''}<button class="wfoc" data-act="focus-tog" aria-label="${focusOn ? T('Voir toute la séance', 'Show the whole workout') : T('Mode focus', 'Focus mode')}">${focusOn ? '☰' : '⛶'}</button></span></div><div class="pbar"><div style="width:${nS ? Math.round(dS / nS * 100) : 0}%"></div></div>${woQuest(a)}</div>`;
  if (focusOn) return prog + vFocus();
  return prog + ftog + (deloadOn() ? `<div class="card" style="border-color:var(--warm);padding:10px 14px"><span class="small">🪶 Semaine de décharge : charges −${S.settings.deload.pct} %</span></div>` : '') + a.exercises.map((e, ei) => {
    const last = lastFor(e.name), prev = prevFor(e.name), tm = isTimed(e), uni = uniOn(e);
    const mates = ssMates(a.exercises, e);
    if (isCardio(e)) return cardioCard(e, ei, last, mates);
    let wi = 0, wu = 0;
    return `<div class="card ${e.ss ? 'ss' : ''}" id="wex${ei}" ${ssSty(e)}>
      ${mates.length ? `<div class="sshead"><span class="sspill">Superset</span><span class="muted small">${T('avec', 'with')} ${mates.map(x => esc(exerciseLabel(x.name))).join(', ')}</span></div>` : ''}
      <div class="wxh">${thumb(e.name, 44)}<div class="wxt"><h3>${exl(e.name)}</h3><span class="wxs">${e.target.sets}×${esc(e.target.reps)}${tm ? ' s' : ''}${e.rest ? ` · ${ic('timer', 13)} ${esc(fmtRest(e.rest))}` : ''}</span></div><button class="btn sm ghost wxm" data-act="ex-menu" data-e="${ei}" aria-label="${T('Options de l’exercice', 'Exercise options')}">${ic('more', 20)}</button></div>
      ${e.target && e.target.vid ? `<div class="wvid">${vidBtn(e.target.vid, e.target.vt)}</div>` : ''}
      ${exNote(e.name) || sideOf(e.name) ? `<div class="last exnote wxn" data-act="ex-menu" data-e="${ei}">${[exNote(e.name) ? esc(exNote(e.name)) : '', sideOf(e.name) ? `<span class="wxside">${T('Charge par côté', 'Weight per side')}</span>` /* 12.101.0 : plus de total ici, il ne sert qu'aux statistiques */ : ''].filter(Boolean).join(' · ')}</div>` : ''}
      ${e.gg ? `<div class="last" style="color:var(--accent);font-weight:700">${esc(e.note || T('Gage', 'Forfeit'))} · ${T('coche la série pour le payer', 'check the set to pay it')}</div>` : !last ? `<div class="last">${T('Première fois', 'First time')}${isBWEx(e.name) ? '' : ` · <button class="linkbtn small" data-act="fl-open" data-e="${ei}">${ic('scale', 13)} ${T('Trouver ma charge', 'Find my weight')}</button>`}</div>` : ''}
      ${stagBtn(e.name, ei)}
      ${bossLine(e.name, ei)}
      ${hurtNote(e.name, ei)}
      ${e.mach ? `<div class="last" data-act="conv" data-e="${ei}">${ic('scale', 13)} ${T('Machine', 'Machine')}${CLN()} ${dec1(e.mach.v)} ${e.mach.u} = ${dec1(e.mach.u === 'kg' ? e.mach.v * KG : e.mach.v / KG)} ${U()}</div>` : ''}
      ${(() => { const sg = suggestFor(e); return sg ? `<div class="sug sug2"><button class="btn sm ghost" data-act="coach-why" data-e="${ei}" style="float:right;margin:-4px -4px 0 6px">${T('Pourquoi?', 'Why?')}</button><span>${sg.down ? T('Sous ta plage de répétitions 2 séances de suite', 'Below your rep range 2 workouts in a row') : progOf(e.name) === 'first' ? T('Haut de la fourchette atteint à la 1re série', 'Top of the range reached on the first set') : T('Haut de la fourchette atteint', 'Top of the range reached')} (${esc(sg.from)}). ${T('Essaie', 'Try')} <b>${sideOf(e.name) && !sg.bw ? dec1(+wShow(e.name, sg.top)) : dec1(sg.top)} ${U()}${sg.bw ? ' de lest' : ''}</b>${sideOf(e.name) && !sg.bw ? ' ' + T('par côté', 'per side') : ''}${sg.down ? ' ' + T('pour repartir', 'to rebuild') : ''}.${sg.down ? '' : (() => { const lw = Math.max(...e.sets.filter(s => s.t !== 'W').map(s => +s.w || 0)); return lw > 0 && (sg.top - lw) / lw > 0.1 ? `<br><span class="small muted">${T('Grosse hausse : vise d\'abord le bas de ta plage de répétitions avec la nouvelle charge.', 'Big jump: aim for the bottom of your rep range with the new weight first.')}</span>` : ''; })()}</span><span class="sugr"><button class="btn primary sm" data-act="apply-sug" data-e="${ei}">${T('Appliquer', 'Apply')}</button><button class="linkbtn small" data-act="inc-menu" data-e="${ei}">${isDB(e.name) && +S.settings.dbStep > 0 ? T('haltères ', 'dumbbells ') + dec1(+S.settings.dbStep) : '+' + dec1(incFor(e.name))} ${U()}${sideOf(e.name) ? T('/côté', '/side') : ''} ${ic('gear', 14)}</button></span></div>` : ''; })()}
      <div class="colhead w5${S.settings.rpeCol ? ' rpe' : ''}"><span>#</span><span>${S.settings.prevMode === 'best' ? T('Meilleur', 'Best') : T('Précédent', 'Previous')}</span><span>${isBWEx(e.name) ? '+' + U() : sideOf(e.name) ? U() + T('/côté', '/side') : U()}</span><span>${tm ? 'Sec' : T('Rép.', 'Reps')}</span>${S.settings.rpeCol ? '<span>RPE</span>' : ''}<span></span></div>
      ${e.sets.map((s, si) => {
        const k = s.t === 'W' ? wu++ : wi++;
        const running = sw && sw.ei === ei && sw.si === si;
        const chk = tm && !s.done && (s.r === '' || s.r == null) ? (running ? `<span id="swv">${fmtSec((Date.now() - sw.t0) / 1000)}</span>` : '▶') : !s.done && uni ? (s.h ? T('D', 'R') : T('G', 'L')) : '✓';
        return `<div class="swrap" data-noswipe><button class="swdel" data-act="sw-del" data-e="${ei}" data-s="${si}" tabindex="-1"><span>${T('Supprimer', 'Delete')}</span></button><div class="setrow w5${S.settings.rpeCol ? ' rpe' : ''} ${s.done ? 'done' : ''}" data-se="${ei}-${si}">
          <button class="nb t-${s.t || 'N'} ${s.n || (s.rir != null && s.rir !== '') ? 'hasn' : ''}" data-act="set-menu" data-e="${ei}" data-s="${si}" aria-label="Type, RIR et note de la série">${s.t === 'W' ? 'É' : s.t === 'D' ? 'D' : wi}</button>
          <button class="prev" data-act="use-prev" data-e="${ei}" data-s="${si}" aria-label="Reprendre la performance précédente">${prevCell(prev, s, k, e.name)}</button>
          <input inputmode="decimal" value="${esc(wIn(e.name, s.w))}" placeholder="${isBWEx(e.name) ? BWL() : '—'}" data-in="w" data-e="${ei}" data-s="${si}">
          <input inputmode="numeric" value="${esc(s.r)}" placeholder="${esc(s.ph)}" data-in="r" data-e="${ei}" data-s="${si}">
          ${S.settings.rpeCol ? `<button class="rpeb${s.rpe ? ' on' : ''}" data-act="rpe-open" data-e="${ei}" data-s="${si}" aria-haspopup="dialog" aria-label="${s.rpe ? T(`RPE ${dec1(+s.rpe)} · Modifier`, `RPE ${dec1(+s.rpe)} · Edit`) : T('Choisir le RPE', 'Choose RPE')}">${s.rpe ? dec1(+s.rpe) : '—'}</button>` : ''}
          <button class="check ${running ? 'run' : ''} ${s.done && s.pr ? 'pr' : ''} ${!s.done && uni ? 'uni' + (s.h ? ' half' : '') : ''} ${justChk === ei + '-' + si ? 'pop' : ''}" data-act="done" data-e="${ei}" data-s="${si}" aria-label="${tm ? T('Chronomètre et validation', 'Timer / log') : !s.done && uni ? (s.h ? T('Deuxième côté fait', 'Second side done') : T('Premier côté fait', 'First side done')) : T('Valider la série', 'Log the set')}">${s.done && s.pr ? '🏆' : chk}</button>
        </div></div>${s.n || (s.rir != null && s.rir !== '') ? `<div class="last">${s.rir != null && s.rir !== '' ? 'RIR ' + esc(s.rir) + ' ' : ''}${s.n ? '📝 ' + esc(s.n) : ''}</div>` : ''}`;
      }).join('')}
      ${setCtl(e, ei)}
    </div>`;
  }).join('') + `
    <button class="btn block" data-act="add-exo">＋ Ajouter un exercice</button>
    <button class="cardiobtn" data-act="cardio-add"><span class="ci">🏃</span><span><b>${T('Ajouter du cardio', 'Add cardio')}</b><small>${T('Tapis, vélo, elliptique, escaliers…', 'Treadmill, bike, elliptical, stairs…')}</small></span><span class="ar">›</span></button>
    <div class="wofoot"><button class="btn" data-act="finish">${ic('check', 17)} ${T('Terminer la séance', 'Finish workout')}</button><button class="btn wocancel" data-act="cancel-workout">${ic('trash', 16)} ${T('Abandonner', 'Discard')}</button></div>
    <div class="wospace" aria-hidden="true"></div>`;
}


function cardioCard(e, ei, last, mates) {
  const k = CARDIO_KIND(e.name), incL = k === 'walk' || k === 'run' ? T('Incl. %', 'Incl. %') : T('Niveau', 'Level');
  const tot = e.sets.reduce((a, s) => { const c = cardioCalc(k, s.r || s.ph, s.km, s.inc, bodyKg()); return c && s.done ? {kcal: a.kcal + c.kcal, steps: a.steps + c.steps} : a; }, {kcal: 0, steps: 0});
  return `<div class="card ${e.ss ? 'ss' : ''}" id="wex${ei}" ${ssSty(e)}>
    ${mates.length ? `<div class="sshead"><span class="sspill">Superset</span><span class="muted small">${T('avec', 'with')} ${mates.map(x => esc(exerciseLabel(x.name))).join(', ')}</span></div>` : ''}
    <div class="row between"><div class="row" style="gap:10px;min-width:0">${thumb(e.name, 40)}<div style="min-width:0"><h3>${exl(e.name)}</h3><span class="tag">🏃 Cardio</span></div></div><button class="btn sm" data-act="ex-menu" data-e="${ei}" aria-label="Options">⋯</button></div>
    ${exNote(e.name) ? `<div class="last">📌 ${esc(exNote(e.name))}</div>` : ''}
    ${last ? `<div class="last">${T('Dernière fois', 'Last time')}${CLN()} ${last.sets.map(s => fmtSet(s)).join(' · ')}</div>` : ''}
    <div class="colhead w5"><span>#</span><span>Min</span><span>${kmU()}</span><span>${incL}</span><span></span></div>
    ${e.sets.map((s, si) => { const ls = last && last.sets[si]; return `<div class="setrow w5 ${s.done ? 'done' : ''}">
      <button class="nb" data-act="set-menu" data-e="${ei}" data-s="${si}">${si + 1}</button>
      <input inputmode="decimal" value="${esc(s.r)}" placeholder="${esc(s.ph || (ls && ls.r) || '15')}" data-in="r" data-e="${ei}" data-s="${si}" aria-label="Minutes">
      <input inputmode="decimal" value="${esc(s.km || '')}" placeholder="${ls && ls.km ? esc(ls.km) : '—'}" data-in="km" data-e="${ei}" data-s="${si}" aria-label="${kmU()}">
      <input inputmode="decimal" value="${esc(s.inc || '')}" placeholder="${ls && ls.inc ? esc(ls.inc) : '—'}" data-in="inc" data-e="${ei}" data-s="${si}" aria-label="${incL}">
      <button class="check ${justChk === ei + '-' + si ? 'pop' : ''}" data-act="done" data-e="${ei}" data-s="${si}" aria-label="${T('Valider', 'Done')}">✓</button>
    </div><div class="last" id="cl${ei}_${si}">${cardioLine(e, s)}</div>`; }).join('')}
    ${tot.kcal ? `<div class="sug"><span>🔥 ${T('Total', 'Total')}${CLN()} ≈ <b>${tot.kcal} kcal</b> · 👣 ≈ <b>${tot.steps.toLocaleString(LOC())}</b> ${T('pas', 'steps')}</span></div>` : ''}
    <div class="row wrap" style="margin-top:8px"><button class="btn sm" data-act="add-set" data-e="${ei}">＋ ${T('Intervalle', 'Interval')}</button>${e.sets.length > 1 ? `<button class="btn sm" data-act="rm-set" data-e="${ei}">− ${T('Intervalle', 'Interval')}</button>` : ''}<button class="btn sm" data-act="cardio-calc">👣 ${T('Convertir', 'Convert')}</button></div>
  </div>`;
}

