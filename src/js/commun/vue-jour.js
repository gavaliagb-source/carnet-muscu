/* ----- Vue Aujourd'hui : ce que ton planning prévoit pour chaque activité -----
   26 déc. 2026 (choix du propriétaire, « séance en vedette ») : la séance de musculation du jour en grande carte avec le seul gros
   bouton « Démarrer » ; la semaine en bande compacte ; « Aussi aujourd'hui » en lignes courtes (activités non prévues cachées) ;
   l'alimentation sur une ligne ; en bas les messages du coach, puis la Guilde. Les boutons de planning sont dans « Modifier ». */
function vDay() {
  const now = new Date(), tk = dkey(now), di = dayIdx(now), wp = weekPlan(), mr = wp[di] && wp[di].r && wp[di].r.id ? wp[di].r : null;
  const done = {mu: S.history.some(x => dkey(x.date) === tk && !(x.routineName === 'Cardio')), st: (S.stretchLog || []).some(x => dkey(x.date) === tk), cd: S.history.some(x => dkey(x.date) === tk && x.routineName === 'Cardio'), med: (S.medLog || []).some(x => dkey(x.date) === tk)};
  /* Séance faite un jour de repos plus tôt cette semaine : celle d'aujourd'hui est couverte (calendrier-jour.js, jcCover) */
  const cov = {}; ['mu', 'st', 'cd', 'med'].forEach(k => { if (!done[k]) { const by = jcCovOf(tk, k); if (by) { cov[k] = by; done[k] = true; } } });
  const covTxt = k => cov[k] ? ` <span class="small muted">· ${T(`faite d’avance ${jcWDay(cov[k])}`, `done ahead on ${jcWDay(cov[k])}`)}</span>` : '';
  const pgOn = (() => { try { return !!progOn() && (pgHas('mu') || pgHas('cd') || pgHas('st')); } catch (e) { return false; } })(); /* programme du coach */
  const muSet = pgOn || cycleOn() || (S.schedule || []).some(x => x === 'rest' || S.routines.some(r => r.id === x));
  const hid = S.settings.dayHide || [], edit = !!dayEdit;
  const pl = (act, k) => `<button class="btn sm" data-act="${act}"${k ? ` data-k="${k}"` : ''} aria-label="${T('Planning', 'Schedule')}">${ic('calendar', 16)}</button>`;
  const doneTag = `<span class="dydone">${ic('check', 14)} ${T('Fait', 'Done')}</span>`;
  /* Mode « Modifier » : toutes les activités, avec Afficher / Masquer et le planning de chacune */
  const editRow = (key, icn, lab, what, plan) => { const off = hid.includes(key);
    return `<div class="card sh-card dyrow${off ? ' off' : ''}"><div class="row" style="gap:12px;align-items:center"><span class="sh-round dyic">${ic(icn, 20)}</span><div style="flex:1;min-width:0"><span class="sh-sub">${lab}</span><b class="dyn">${what}</b></div>${plan || ''}<button class="btn sm" data-act="day-tog" data-k="${key}">${off ? T('Afficher', 'Show') : T('Masquer', 'Hide')}</button></div></div>`; };
  const muDoneX = !mr && done.mu && !cov.mu ? (S.history.filter(x => dkey(x.date) === tk && x.routineName !== 'Cardio').pop() || {}).routineName : '';
  const rest = !mr && wp[di] && wp[di].rest;
  const muWhat = mr ? esc(mr.name) + covTxt('mu') : muDoneX ? esc(muDoneX) + ` <span class="small muted">· ${T('séance d’avance', 'extra session')}</span>` : rest ? T('Repos', 'Rest') : muSet ? T('Rien de prévu', 'Nothing planned') : T('Pas encore planifié', 'Not scheduled yet');
  const KS = [['st', 'yoga', 'st-go'], ['cd', 'heartp', 'cdp-go'], ['med', 'moon', 'md-day']];
  if (edit) {
    const rows = [editRow('mu', 'dumbbell', T('Musculation', 'Lifting'), muWhat, pl('sched-edit'))];
    KS.forEach(([k, icn]) => { const id = plToday(k); rows.push(editRow(k, icn, T(...PL_NAME[k]), id ? esc(plName(k, id)) : plSet(k) ? T('Rien de prévu', 'Nothing planned') : T('Pas encore planifié', 'Not scheduled yet'), pl('pl-open', k))); });
    rows.push(editRow('food', 'apple', T('Alimentation', 'Food'), T('Journal alimentaire', 'Food diary'), ''));
    return `${trSeg('day')}<div class="sthome dyhome"><div class="sh-h dyh"><h3>${T('Modifier Jour', 'Edit Today')}</h3><button class="btn sm primary" data-act="day-edit">${T('OK', 'Done')}</button></div>
      <p class="muted small" style="margin:0 0 10px">${T('Masque les activités que tu ne fais pas, et règle le planning de chacune avec le calendrier.', 'Hide the activities you don’t do, and set each one’s schedule with the calendar.')}</p>${rows.join('')}</div>`;
  }
  const top = [], also = [], low = [];
  try { const md = mdrDay(); if (md) top.push(md); const br = brDay(); if (br) top.push(br); } catch (e) {} /* avis d'administration (rares) : restent en haut */
  /* 1. La séance du jour */
  if (!hid.includes('mu')) {
    if (mr) {
      const n = mr.exercises.length, mn = (() => { try { return estMin(mr.exercises); } catch (e) { return 0; } })();
      const go = done.mu ? '' : ((() => { try { return coachAdBtns(mr); } catch (e) { return ''; } })() || `<button class="btn primary block dygo" data-act="start" data-rid="${mr.id}">${ic('play', 18)} ${T('Démarrer', 'Start')}</button>`); /* 12.144.0 : séance adaptée par le coach dans la même carte */
      top.push(`<div class="card dyhero${done.mu ? ' ok' : ''}"><div class="dyhb" data-act="day-pv" data-k="mu" data-id="${esc(mr.id)}" role="button" tabindex="0"><span class="sh-sub">${T('Séance du jour', 'Today’s workout')}</span><b class="dyht">${esc(mr.name)}${ic('chevr', 18)}</b>
        <span class="small muted">${n} ${T(n > 1 ? 'exercices' : 'exercice', n > 1 ? 'exercises' : 'exercise')}${mn ? ` · ≈ ${mn} min` : ''}${covTxt('mu')}</span></div>${done.mu ? doneTag : ''}${go ? `<div class="dyhgo">${go}</div>` : ''}</div>`);
    } else if (muDoneX) {
      top.push(`<div class="card dyhero ok"><div class="dyhb"><span class="sh-sub">${T('Séance du jour', 'Today’s workout')}</span><b class="dyht">${esc(muDoneX)}</b><span class="small muted">${T('Séance d’avance : elle compte pour la prochaine séance prévue de la semaine.', 'Extra session: it counts for the next planned workout this week.')}</span></div>${doneTag}</div>`);
    } else if (rest) {
      top.push(`<div class="card dyhero rest"><div class="dyhb"><span class="sh-sub">${T('Séance du jour', 'Today’s workout')}</span><b class="dyht">${T('Jour de repos', 'Rest day')}</b><span class="small muted">${T('Tes muscles se reconstruisent aujourd’hui. Envie de bouger quand même? Une séance faite aujourd’hui compte pour la prochaine de la semaine.', 'Your muscles rebuild today. Want to move anyway? A workout done today counts for the next one this week.')}</span></div>
        <div class="dyhgo"><button class="btn block" data-act="cd-sub" data-v="train">${ic('dumbbell', 16)} ${T('Choisir une séance', 'Pick a workout')}</button></div></div>`);
    } else if (muSet) {
      top.push(`<div class="card dyhero rest"><div class="dyhb"><span class="sh-sub">${T('Séance du jour', 'Today’s workout')}</span><b class="dyht">${T('Rien de prévu', 'Nothing planned')}</b></div><div class="dyhgo"><button class="btn block" data-act="cd-sub" data-v="train">${ic('dumbbell', 16)} ${T('Choisir une séance', 'Pick a workout')}</button></div></div>`);
    }
  }
  /* 2. Aussi aujourd'hui : seulement ce qui est prévu ou déjà fait (le reste revient avec « Modifier ») */
  KS.forEach(([k, icn, act]) => {
    if (hid.includes(k)) return; const id = plToday(k), isDone = done[k] && (!!cov[k] || !!id || !plSet(k) || (S.plan[k].dd === tk));
    if (!id && !isDone) return;
    const nm = id ? esc(plName(k, id)) : T('Séance faite', 'Session done');
    also.push(`<div class="dyline${id ? ' dypv' : ''}"${id ? ` data-act="day-pv" data-k="${k}" data-id="${esc(id)}" role="button" tabindex="0"` : ''}><span class="dyli">${ic(isDone ? 'check' : icn, 18)}</span><span class="dyln"><span class="sh-sub">${T(...PL_NAME[k])}</span><b>${nm}${covTxt(k)}</b></span>${isDone ? doneTag : id ? `<button class="btn sm dyplay" data-act="${act}" data-id="${esc(id)}" aria-label="${T('Démarrer', 'Start')} : ${nm}">${ic('play', 15)}<span class="dypl">${T('Démarrer', 'Start')}</span></button>` : ''}</div>`);
  });
  /* 3. Alimentation : une ligne (anneau, calories, score du jour s'il existe, +) */
  let food = '';
  if (!hid.includes('food')) try {
    fdCatch(); const d = tk, t = fdSum(fdDay(d)), n = fdGoalFor(d), pc = n ? Math.min(1, t.k / n.kcal) : 0, R = 15, C = 2 * Math.PI * R, over = n && t.k > n.kcal * 1.1;
    let sc = null; try { sc = typeof fdScore === 'function' ? fdScore(d) : null; } catch (e) {}
    food = `<div class="card dyfood"><div class="dyfb" data-act="fd-open" data-d="${d}" role="button" tabindex="0"><svg viewBox="0 0 36 36" width="40" height="40" aria-hidden="true"><circle cx="18" cy="18" r="${R}" fill="none" stroke="var(--line)" stroke-width="4"/>${pc > 0 ? `<circle cx="18" cy="18" r="${R}" fill="none" stroke="${over ? '#f97316' : '#22c55e'}" stroke-width="4" stroke-linecap="round" stroke-dasharray="${(C * pc).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 18 18)"/>` : ''}</svg>
      <span class="dyln"><span class="sh-sub">${T('Alimentation', 'Food')}${sc ? ` · ${T('score', 'score')} <b style="color:${typeof FS_COL !== 'undefined' ? FS_COL[sc.grade] : 'inherit'}">${sc.tot}</b>` : ''}</span><b>${fdKc(t.k)}${n ? ' / ' + fdKc(n.kcal) : ''} kcal</b></span></div><button class="btn sm dyadd" data-act="fd-add" data-d="${d}" aria-label="${T('Ajouter un aliment', 'Add a food')}">${ic('plus', 18)}</button></div>`;
  } catch (e) { try { food = foodDayCard(); } catch (e2) {} }
  /* 4. En bas : les messages du coach, puis la Guilde */
  try { const fu = coachFuCards(); if (fu) low.push(fu); const wk = coachWkCard(); if (wk) low.push(wk); } catch (e) {} /* 12.136.0 : suivis et conseils du coach ; 12.135.0 : bilan de la semaine */
  try { const oj = ojCard(); if (oj) low.push(oj); } catch (e) {} /* suivi d'objectif par le coach (src/js/coach/suivi-ecrans.js) : en cours ou invitation */
  if (GAME()) try { const g = guildStrip(); if (g) low.push(g.replace(/\[\s*(GUILDE|GUILD)\s*\]/, '$1').replace('class="card sysw qcard', 'class="card dyguild sysw qcard')); } catch (e) {} /* 12.127.0 : carte Guilde, ici sans les crochets du style jeu */
  const any = muSet || PL_KINDS_SET();
  /* 12.127.0 : rien de planifié = une seule carte « Planifie ta semaine » */
  const plan = !any ? `<div class="card sh-card dyplan"><b>${T('Planifie ta semaine', 'Plan your week')}</b><p class="muted small" style="margin:4px 0 10px">${T('Choisis quoi faire chaque jour : cette page te le rappellera.', 'Pick what to do each day: this page will remind you.')}</p><div class="dyplb"><button class="btn sm" data-act="sched-edit">${ic('dumbbell', 15)} ${T('Musculation', 'Lifting')}</button>${['st', 'cd', 'med'].map(k => `<button class="btn sm" data-act="pl-open" data-k="${k}">${ic({st: 'yoga', cd: 'heartp', med: 'moon'}[k], 15)} ${T(...PL_NAME[k])}</button>`).join('')}</div></div>` : '';
  let strip = ''; if (any || pgOn) try { strip = jcStrip(); } catch (e) {} /* calendrier de planning (calendrier-jour.js) */
  const body = [...top, plan, strip, also.length ? `<div class="card dyalso"><span class="dyst">${T('Aussi aujourd’hui', 'Also today')}</span>${also.join('')}</div>` : '', food, low.length ? `<div class="dylow">${low.join('')}</div>` : ''].filter(Boolean).join('');
  return `${trSeg('day')}<div class="sthome dyhome"><div class="sh-h dyh"><h3>${esc((d => d.charAt(0).toUpperCase() + d.slice(1))(now.toLocaleDateString(LOC(), {weekday: 'long', day: 'numeric', month: 'long'})))}</h3><button class="btn sm" data-act="day-edit">${T('Modifier', 'Edit')}</button></div>
    ${body || `<p class="muted small">${T('Tout est masqué. Touche « Modifier » pour réafficher une activité.', 'Everything is hidden. Tap “Edit” to show an activity again.')}</p>`}</div>`;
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
