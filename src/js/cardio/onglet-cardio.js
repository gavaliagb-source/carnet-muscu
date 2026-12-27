/* ===================== Onglet Cardio ===================== */
const CV_KINDS = [['walk', '🚶', ['Tapis / marche', 'Treadmill / walk'], 'cwalk'], ['run', '🏃', ['Course', 'Run'], 'crun'], ['bike', '🚴', ['Vélo', 'Bike'], 'cbike'], ['ell', '⛷️', ['Elliptique', 'Elliptical'], 'cell'], ['stair', '🪜', ['Escaliers', 'Stairs'], 'cstair'], ['row', '🚣', ['Rameur', 'Rower'], 'crow'], ['rope', '🪢', ['Corde à sauter', 'Jump rope'], 'crope']];
let cv = {k: 'run', mode: 'time', steps: '', min: '', kmh: '', inc: '', level: '', eff: 2}; /* k « sport » : cv.sp = le sport choisi, cv.eff = l'effort 1, 2 ou 3 (sports.js) */
const spdU = () => kmU() === 'mi' ? 'mph' : 'km/h';
function meLine() {
  const m = ME(), kgv = bodyKg(), wv = U() === 'kg' ? Math.round(kgv) : Math.round(kgv * 2.20462);
  const hh = m.h ? (U() === 'kg' ? m.h + ' cm' : `${Math.floor(m.h / 2.54 / 12)}'${Math.round(m.h / 2.54 % 12)}"`) : null;
  const ok = m.h && m.age && m.sex && S.body.some(b => b.w != null);
  return `<div class="card" style="${ok ? '' : 'border-color:var(--accent)'}"><div class="row between"><div style="min-width:0"><span class="muted small" style="display:inline-flex;align-items:center;gap:5px">${IC('user', '👤', 15)} ${T('Mes renseignements', 'My info')}</span><br>
    <b>${wv} ${U()}${hh ? ' · ' + hh : ''}${m.age ? ' · ' + m.age + T(' ans', ' y') : ''}${m.sex ? ' · ' + (m.sex === 'f' ? T('Femme', 'Female') : T('Homme', 'Male')) : ''}</b>
    ${ok ? '' : `<br><span class="small" style="color:var(--accent)">${T('Complète ton profil pour des calculs précis', 'Fill in your info for accurate results')}</span>`}</div>
    <button class="btn sm" data-act="me-edit">${T('Modifier', 'Edit')}</button></div></div>`;
}
function saveMe() {
  const num = id => { const el = $('#' + id); const v = el ? (el.value || '').replace(',', '.').trim() : ''; return v !== '' && !isNaN(v) ? +v : null; };
  const me = S.settings.me = S.settings.me || {};
  const cm = U() === 'kg' ? num('me_cm') : (num('me_ft') != null ? Math.round(((num('me_ft') || 0) * 12 + (num('me_in') || 0)) * 2.54) : null);
  if (cm >= 90 && cm <= 250) me.h = cm; const db = ($('#me_dob') || {}).value || ''; if (dobAge(db)) { S.settings.dob = db; S.settings.by = +db.slice(0, 4); delete me.age; } if (window._meSex) me.sex = window._meSex;
  const w = num('me_w'); if (w && okKg(w)) { const d = dkey(new Date()); let e = S.body.find(x => x.d === d); if (!e) { e = {id: uid(), d, w: null, m: {}}; S.body.push(e); } e.w = w; }
  save(); closeAll(); render(); toast(T('✅ Renseignements enregistrés', '✅ Info saved'));
}
function cvInputs() {
  const k = cv.k, wr = k === 'walk' || k === 'run';
  const fld = (key, lab, ph) => `<div class="cd-f"><label>${lab}</label><input inputmode="decimal" data-cv="${key}" value="${esc(cv[key])}" placeholder="${ph}"></div>`;
  if (k === 'sport') return `${fld('min', T('Durée (min)', 'Time (min)'), 'ex. 60')}<div class="cd-f cdsp-ef"><label>${T('Effort', 'Effort')}</label>${sportSeg('sport-eff', cv.eff || 2)}</div>`;
  if (wr) return `<div class="seg cd-seg"><button class="${cv.mode === 'steps' ? 'on' : ''}" data-act="cv-mode" data-m="steps" aria-pressed="${cv.mode === 'steps'}">${T('Par pas', 'By steps')}</button><button class="${cv.mode === 'time' ? 'on' : ''}" data-act="cv-mode" data-m="time" aria-pressed="${cv.mode === 'time'}">${T('Temps et vitesse', 'Time and speed')}</button></div>
    <div class="cd-grid">${cv.mode === 'steps' ? fld('steps', T('Pas faits', 'Steps done'), 'ex. 1000') + fld('inc', T('Inclinaison (%)', 'Incline (%)'), 'ex. 15') + fld('kmh', `${T('Vitesse', 'Speed')} (${spdU()})`, T('facult.', 'optional'))
      : fld('min', T('Durée (min)', 'Time (min)'), 'ex. 20') + fld('kmh', `${T('Vitesse', 'Speed')} (${spdU()})`, k === 'run' ? 'ex. 9.5' : 'ex. 5') + fld('inc', T('Inclinaison (%)', 'Incline (%)'), '0')}</div>`;
  return `<div class="cd-grid two">${fld('min', T('Durée (min)', 'Time (min)'), 'ex. 20')}${fld('level', T('Niveau (1-20)', 'Level (1-20)'), T('facultatif', 'optional'))}</div>`;
}
function cvResult() {
  const sp = +String(cv.kmh).replace(',', '.') || 0, spo = cv.k === 'sport';
  const r = cardioCompute({kind: spo ? sportKind() : cv.k, steps: cv.mode === 'steps' ? +String(cv.steps).replace(',', '.') : 0, min: cv.mode === 'time' || !['walk', 'run'].includes(cv.k) ? +String(cv.min).replace(',', '.') : 0,
    kmh: kmU() === 'mi' ? sp * 1.609 : sp, inc: +String(cv.inc).replace(',', '.') || 0, level: spo ? SPORT_NIV[cv.eff || 2] : +String(cv.level).replace(',', '.') || 0});
  window._cvR = r;
  const info = spo ? ib(T('Estimations', 'Estimates'), T('Estimations selon ton poids, ta taille, ton âge, ton sexe et la dépense moyenne de ce sport à l’effort choisi (Compendium of Physical Activities 2024). Une montre peut donner des résultats différents. Les pas équivalents ramènent ton effort à des pas de marche à plat.', 'Estimates from your weight, height, age, sex and this sport’s average energy cost at the effort you picked (2024 Compendium of Physical Activities). A watch may give different numbers. Equivalent steps turn your effort into flat walking steps.'))
    : ib(T('Estimations', 'Estimates'), T('Estimations selon ton poids, ta taille, ton âge et ton sexe (formules ACSM et Mifflin-St Jeor). Une montre peut donner des résultats légèrement différents. Les pas équivalents ramènent ton effort (pente, vitesse, autre machine) à des pas de marche à plat.', 'Estimates from your weight, height, age and sex (ACSM and Mifflin-St Jeor formulas). A watch may give slightly different numbers. Equivalent steps turn your effort (incline, speed, other machine) into flat walking steps.'));
  if (!r) return `<div class="cd-est"><span>${T('Entre tes valeurs pour voir l’estimation', 'Enter your values to see the estimate')}</span>${info}</div>`;
  const d = x => dec1(kmU() === 'mi' ? x / 1.609 : x), N = x => Math.round(x / 10) * 10, wr = ['walk', 'run'].includes(cv.k);
  return `<div class="cd-est"><span>${T('Valeurs estimées', 'Estimated values')}${CLN()} <b>~${r.kcal.toLocaleString(LOC())} kcal</b>${spo ? '' : ` · <b>${d(wr ? r.realKm : r.km)} ${kmU()}</b>`} · <b>${N(r.steps).toLocaleString(LOC())}</b> ${T('pas éq.', 'eq. steps')}</span>${info}</div>
    ${wr && r.realSteps && +cv.inc ? `<p class="cd-eq">${r.realSteps.toLocaleString(LOC())} ${T('pas', 'steps')} ${T('à', 'at')} ${DN(+cv.inc)} % ≈ <b>${N(r.steps).toLocaleString(LOC())} ${T('pas à plat', 'flat steps')}</b>${r.ratio > 1.05 ? ` (×${dec1(r.ratio)})` : ''}</p>` : ''}`;
}
function cvWeek() {
  const day0 = new Date(); day0.setHours(0, 0, 0, 0);
  const days = Array.from({length: 7}, (_, i) => { const d = new Date(day0); d.setDate(d.getDate() - 6 + i); return {d, min: 0, l: d.toLocaleDateString(isEN() ? 'en' : 'fr', {weekday: 'narrow'})}; });
  const t0 = +days[0].d; let min = 0, kc = 0, st = 0;
  S.history.filter(h => +new Date(h.date) >= t0).forEach(h => h.exercises.forEach(e => e.sets.forEach(s => {
    if (s.u !== 'c') return; min += +s.r || 0; kc += +s.kc || 0; st += +s.st || 0;
    const i = Math.floor((+new Date(h.date) - t0) / 864e5); if (days[i]) days[i].min += +s.r || 0; })));
  const mx = Math.max(30, ...days.map(x => x.min)), f = n => Math.round(n).toLocaleString(LOC());
  return `<div class="card sh-card cd-week ah-link" data-act="ah-open" data-k="cardio" role="button" tabindex="0" aria-label="${T('Historique de cardio', 'Cardio history')}"><span class="ah-chev">${ic('chevr', 18)}</span><span class="sh-tag cd-tag">${T('7 derniers jours', 'Last 7 days')}</span>
    <div class="cd-wrow"><div class="cd-stats"><div><b>${f(min)}</b><span>min</span></div><div><b>${f(kc)}</b><span>kcal</span></div><div><b>${f(Math.round(st / 10) * 10)}</b><span>${T('pas éq.', 'eq. steps')}</span></div></div>
    <div class="cd-bars" aria-label="${T('Minutes de cardio par jour', 'Cardio minutes per day')}">${days.map((x, i) => `<span class="${x.min ? 'on' : ''}${i === 6 ? ' td' : ''}" title="${f(x.min)} min"><i><em style="height:${x.min ? Math.max(18, Math.round(x.min / mx * 100)) : 0}%"></em></i>${esc(x.l)}</span>`).join('')}</div></div></div>`;
}


