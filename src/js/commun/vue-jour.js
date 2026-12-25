/* ----- Vue Aujourd'hui : ce que ton planning prévoit pour chaque activité ----- */
function vDay() {
  const now = new Date(), tk = dkey(now), di = dayIdx(now), wp = weekPlan(), mr = wp[di] && wp[di].r && wp[di].r.id ? wp[di].r : null;
  const done = {mu: S.history.some(x => dkey(x.date) === tk && !(x.routineName === 'Cardio')), st: (S.stretchLog || []).some(x => dkey(x.date) === tk), cd: S.history.some(x => dkey(x.date) === tk && x.routineName === 'Cardio'), med: (S.medLog || []).some(x => dkey(x.date) === tk)};
  /* Séance faite un jour de repos plus tôt cette semaine : celle d'aujourd'hui est couverte (calendrier-jour.js, jcCover) */
  const cov = {}; ['mu', 'st', 'cd', 'med'].forEach(k => { if (!done[k]) { const by = jcCovOf(tk, k); if (by) { cov[k] = by; done[k] = true; } } });
  const covTxt = k => cov[k] ? ` <span class="small muted">· ${T(`faite d’avance ${jcWDay(cov[k])}`, `done ahead on ${jcWDay(cov[k])}`)}</span>` : '';
  const pgOn = (() => { try { return !!progOn() && (pgHas('mu') || pgHas('cd') || pgHas('st')); } catch (e) { return false; } })(); /* programme du coach */
  const muSet = pgOn || cycleOn() || (S.schedule || []).some(x => x === 'rest' || S.routines.some(r => r.id === x));
  const hid = S.settings.dayHide || [], edit = !!dayEdit;
  const row = (key, icn, lab, what, isDone, go, plan, pid) => {
    if (hid.includes(key) && !edit) return '';
    const off = hid.includes(key);
    const pv = !edit && pid ? ` data-act="day-pv" data-k="${key}" data-id="${esc(pid)}" role="button" tabindex="0"` : '';
    return `<div class="card sh-card dyrow${off ? ' off' : ''}${pv ? ' dypv' : ''}"${pv}><div class="row" style="gap:12px;align-items:center"><span class="sh-round dyic">${ic(isDone ? 'check' : icn, 20)}</span><div style="flex:1;min-width:0"><span class="sh-sub">${lab}</span><b class="dyn">${what}${pv ? `<span class="dychev">${ic('chevr', 16)}</span>` : ''}</b></div>
      ${edit ? `<button class="btn sm" data-act="day-tog" data-k="${key}">${off ? T('Afficher', 'Show') : T('Masquer', 'Hide')}</button>` : `${plan}${isDone ? `<span class="small" style="color:var(--accent);font-weight:700">${T('Fait', 'Done')}</span>` : ''}`}</div>
      ${!edit && !isDone && go ? `<div style="margin-top:10px">${go}</div>` : ''}</div>`;
  };
  const pl = (act, k) => `<button class="btn sm" data-act="${act}"${k ? ` data-k="${k}"` : ''} aria-label="${T('Planning', 'Schedule')}">${ic('calendar', 16)}</button>`;
  const goBtn = (act, attr) => `<button class="btn primary block" data-act="${act}" ${attr}>${ic('play', 16)} ${T('Démarrer', 'Start')}</button>`;
  const muDoneX = !mr && done.mu && !cov.mu ? (S.history.filter(x => dkey(x.date) === tk && x.routineName !== 'Cardio').pop() || {}).routineName : '';
  const muWhat = mr ? esc(mr.name) + covTxt('mu') : muDoneX ? esc(muDoneX) + ` <span class="small muted">· ${T('séance d’avance', 'extra session')}</span>` : wp[di] && wp[di].rest ? T('Repos', 'Rest') : muSet ? T('Rien de prévu', 'Nothing planned') : T('Pas encore planifié', 'Not scheduled yet');
  const rows = [row('mu', 'dumbbell', T('Musculation', 'Lifting'), muWhat, done.mu, mr ? ((() => { try { return coachAdBtns(mr); } catch (e) { return ''; } })() || goBtn('start', `data-rid="${mr.id}"`)) : '', pl('sched-edit'), mr ? mr.id : '')]; /* 12.144.0 : séance adaptée dans la même carte */
  [['st', 'yoga', 'st-go'], ['cd', 'heartp', 'cdp-go'], ['med', 'moon', 'md-day']].forEach(([k, icn, act]) => {
    const id = plToday(k), what = id ? esc(plName(k, id)) + covTxt(k) : plSet(k) ? T('Rien de prévu', 'Nothing planned') : T('Pas encore planifié', 'Not scheduled yet');
    rows.push(row(k, icn, T(...PL_NAME[k]), what, done[k] && (!!cov[k] || !!id || !plSet(k) || (S.plan[k].dd === tk)), id ? goBtn(act, `data-id="${esc(id)}"`) : '', pl('pl-open', k), id));
  });
  const any = muSet || PL_KINDS_SET();
  /* 12.127.0 : rien de planifié = une seule carte « Planifie ta semaine » au lieu de 4 cartes vides */
  if (!any && !edit) rows.splice(0, rows.length, `<div class="card sh-card dyplan"><b>${T('Planifie ta semaine', 'Plan your week')}</b><p class="muted small" style="margin:4px 0 10px">${T('Choisis quoi faire chaque jour : cette page te le rappellera.', 'Pick what to do each day: this page will remind you.')}</p><div class="dyplb"><button class="btn sm" data-act="sched-edit">${ic('dumbbell', 15)} ${T('Musculation', 'Lifting')}</button>${['st', 'cd', 'med'].map(k => `<button class="btn sm" data-act="pl-open" data-k="${k}">${ic({st: 'yoga', cd: 'heartp', med: 'moon'}[k], 15)} ${T(...PL_NAME[k])}</button>`).join('')}</div></div>`);
  if (!edit && (any || pgOn)) try { rows.unshift(jcStrip()); } catch (e) {} /* calendrier de planning (calendrier-jour.js) */
  let ojInv = ''; if (!edit) { try { const oj = ojCard(); if (oj && ojOn()) rows.unshift(oj); else ojInv = oj; } catch (e) {} } /* suivi d'objectif par le coach (src/js/coach/suivi-ecrans.js) : en cours = en haut, sous les suivis du coach ; l'invitation à choisir un objectif = tout en bas */
  if (!edit) { try { const wk = coachWkCard(); if (wk) rows.unshift(wk); const fu = coachFuCards(); if (fu) rows.unshift(fu); const md = mdrDay(); if (md) rows.unshift(md); const br = brDay(); if (br) rows.unshift(br); } catch (e) {} } /* 12.136.0 : suivis et conseils du coach */ /* 12.135.0 : bilan de la semaine (coach.js) */
  if (!hid.includes('food') || edit) rows.push(edit ? row('food', 'apple', T('Alimentation', 'Food'), T('Journal alimentaire', 'Food diary'), false, '', '') : foodDayCard());
  if (ojInv) rows.push(ojInv);
  if (!edit && GAME()) try { rows.push(guildStrip()); } catch (e) {} /* 12.127.0 : carte Guilde (quête, défi, épreuve) venue de Muscu */
  return `${trSeg('day')}<div class="sthome dyhome"><div class="sh-h" style="margin-top:2px"><h3>${esc((d => d.charAt(0).toUpperCase() + d.slice(1))(now.toLocaleDateString(LOC(), {weekday: 'long', day: 'numeric', month: 'long'})))}</h3><button class="btn sm${edit ? ' primary' : ''}" data-act="day-edit">${edit ? T('OK', 'Done') : T('Modifier', 'Edit')}</button></div>
    ${edit ? `<p class="muted small" style="margin:0 0 10px">${T('Masque les activités que tu ne fais pas : elles n’apparaîtront plus dans Jour.', 'Hide the activities you don’t do: they won’t appear in Today.')}</p>` : ''}
    ${rows.join('') || `<p class="muted small">${T('Tout est masqué. Touche « Modifier » pour réafficher une activité.', 'Everything is hidden. Tap “Edit” to show an activity again.')}</p>`}</div>`;
}
/* 12.133.0 : toucher une carte de Jour = aperçu de la séance prévue (exercices, séries, étapes), avec Démarrer en bas */
function dayPv(k, id) {
  const li = (a, b, th, at) => at ? `<button class="dpvi" ${at}>${th || ''}<div style="min-width:0;flex:1"><b>${a}</b>${b ? `<span class="sh-sub">${b}</span>` : ''}</div>${ic('chevr', 16)}</button>` : `<div class="dpvi">${th || ''}<div style="min-width:0;flex:1"><b>${a}</b>${b ? `<span class="sh-sub">${b}</span>` : ''}</div></div>`; /* 12.177.0 : chaque exercice s'ouvre (fiche de l'exercice ou de l'étirement) */
  const go = (act, attr) => `<button class="btn primary block" data-act="${act}" ${attr}>${ic('play', 16)} ${T('Démarrer', 'Start')}</button>`;
  let h = '', sub = '', foot = '';
  if (k === 'mu') {
    const r = S.routines.find(x => x.id === id); if (!r) return;
    h = esc(r.name); sub = `${r.exercises.length} ${T(r.exercises.length > 1 ? 'exercices' : 'exercice', r.exercises.length > 1 ? 'exercises' : 'exercise')}`;
    foot = go('start', `data-rid="${r.id}"`) + `<button class="btn block ghost" data-act="open-routine" data-rid="${r.id}" style="margin-top:8px">${T('Voir la routine', 'View routine')}</button>`;
    h = [h, r.exercises.map(e => {
      const ss = setsOf(e), lw = liveWeights(e), wk = ss.map((x, i) => ({...x, w: lw[i] ?? x.w})).filter(x => x.t !== 'W'), tm = isTimed(e);
      const reps = [...new Set(wk.map(x => String(x.r || '').trim()).filter(Boolean))].join(' / ');
      const ws = wk.map(x => +x.w).filter(x => x > 0), wm = ws.length ? Math.max(...ws) : 0;
      const wt = wm ? (sideOf(e.name) ? `${DN(+wShow(e.name, wm))} ${U()} ${T('/côté', '/side')}` : `${DN(wm)} ${U()}`) : '';
      const txt = [`${wk.length} × ${reps ? esc(reps) + (tm ? ' s' : '') : '—'}`, wt, ss.length > wk.length ? T(`${ss.length - wk.length} échauff.`, `${ss.length - wk.length} warm-up`) : ''].filter(Boolean).join(' · ');
      return li(esc(exerciseLabel(e.name)), txt, thumb(e.name, 44), `data-act="exo" data-n="${esc(e.name)}"`);
    }).join('') || `<p class="muted small">${T('Aucun exercice.', 'No exercises.')}</p>`];
  } else if (k === 'st') {
    const rt = stAll().find(x => x.id === id); if (!rt) return;
    sub = `${rt.items.length} ${T('étirements', 'stretches')} · ≈ ${fmtMin(stDur(rt))}`;
    h = [esc(T(rt.n[0], rt.n[1] || rt.n[0])), rt.items.map((it, i) => li(esc(stName(it)), stVolTxt(it), stTh(it, i, 44), `data-act="st-ex" data-id="${esc(rt.id)}" data-i="${i}"`)).join('')]; /* 12.177.0 : image de chaque étirement, comme pour la musculation */
    foot = go('st-go', `data-id="${esc(rt.id)}"`);
  } else if (k === 'cd') {
    const c = (S.cplans || []).find(x => x.id === id); if (!c) return;
    const st = cdpSteps(c), one = x => li(esc(T(...CDP_T[x.t])), esc(cdpVal(x)));
    sub = [T(...(CV_KINDS.find(x => x[0] === c.k) || CV_KINDS[1])[2]), cdpTotTxt(st)].filter(Boolean).map(esc).join(' · ');
    h = [esc(c.n), st.map(x => x.s ? `<div class="dpvb"><span class="sh-sub">${x.x} × </span>${x.s.map(one).join('')}</div>` : one(x)).join('') + (c.note ? `<p class="muted small" style="margin:8px 0 0">${esc(c.note)}</p>` : '')];
    foot = go('cdp-go', `data-id="${esc(c.id)}"`);
  } else {
    const m = (S.meds || []).find(x => x.id === id), br = BREATH[m ? m.kind : id.startsWith('br_') ? id.slice(3) : ''];
    const dur = m ? m.dur : br ? br.min : medPref().dur;
    sub = `${br ? esc(T(...br.n)) : T('Méditation libre', 'Free meditation')} · ${dur ? dur + ' min' : '∞'}`;
    h = [esc(plName('med', id) || T('Méditation', 'Meditation')), br ? li(esc(T(...br.d)), esc(T(...br.g))) : li(T('Assis, au calme', 'Seated, quiet'), T('Cloche au début et à la fin, ambiance au choix', 'Bell at start and end, ambience of your choice'))];
    foot = go('md-day', `data-id="${esc(id)}"`);
  }
  modal(`<div id="daypv"><h2 style="margin:0 0 2px">${h[0]}</h2><p class="muted small" style="margin:0 0 12px">${sub}</p><div class="dpvl">${h[1]}</div><div style="margin-top:14px">${foot}</div></div>`);
}
let dayEdit = false;
const PL_KINDS_SET = () => ['st', 'cd', 'med'].some(plSet);
