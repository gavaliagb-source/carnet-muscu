/* ---------- Semaine de décharge ---------- */
const deloadOn = () => !!(S.settings.deload && dkey(new Date()) <= S.settings.deload.until);
function openDeload() {
  modal(`<div class="row between"><h2>🪶 Semaine de décharge</h2><button class="btn sm" data-act="close">✕</button></div>
    <p class="small">Pendant 7 jours, les charges proposées en séance sont réduites automatiquement. Tes routines ne changent pas, et les suggestions de charge sont mises en pause.</p>
    <div class="grid2" style="margin-top:10px">${[30, 40, 50].map(pc => `<button class="btn" data-act="deload-on" data-p="${pc}">−${pc} %</button>`).join('')}</div>
    <p class="muted small">Le plus courant : −40 % de charge en gardant les mêmes exercices.</p>`);
}

/* ---------- Calculateur de disques ---------- */
const PLATES = {lb: [45, 35, 25, 10, 5, 2.5], kg: [25, 20, 15, 10, 5, 2.5, 1.25]};
const plN = v => { const s = String(+v); return isEN() ? s : s.replace('.', ','); }; /* disques : valeur exacte (1,25) */
const PLATES_ALL = {lb: [55, 45, 35, 25, 15, 10, 5, 2.5, 1.25], kg: [25, 20, 15, 10, 5, 2.5, 2, 1.25, 1, 0.5]};
function platesFor(total, bar, sides = 2) {
  let side = (total - bar) / sides; const out = [];
  if (side < 0) return {out, rest: 0, under: true};
  const own = (S.settings.plates || {})[U()], list = own && own.length ? PLATES_ALL[U()].filter(x => own.includes(x)) : PLATES[U()];
  for (const pl of list) while (side >= pl - 1e-9) { out.push(pl); side = Math.round((side - pl) * 1000) / 1000; }
  return {out, rest: Math.round(side * sides * 100) / 100};
}
let pltEx = '';
const pltSides = () => pltEx ? ((S.settings.plSide || {})[pltEx] || 2) : (window._pltS || 2);
function openPlates(w, exName) {
  pltEx = exName ? norm(exName) : '';
  const bar = S.settings.bar != null ? S.settings.bar : (U() === 'kg' ? 20 : 45);
  const bars = U() === 'kg' ? [20, 15, 10, 0] : [45, 35, 25, 15, 0];
  modal(`${shHead(T('Calculateur de disques', 'Plate calculator'))}
    <div class="grid2 pltin"><div><label>${T('Charge totale', 'Total weight')} (${U()})</label><input id="pltw" inputmode="decimal" maxlength="7" value="${esc(w || '')}"></div>
    <div><label>${T('Barre', 'Bar')}</label><select id="pltb">${bars.map(b => `<option value="${b}" ${b === bar ? 'selected' : ''}>${b ? b + ' ' + U() : T('Aucune (machine)', 'None (machine)')}</option>`).join('')}</select></div></div>
    <label>${T('Où places-tu les disques?', 'Where do the plates go?')}</label><div class="seg pltseg" id="pltsd"><button class="${pltSides() === 2 ? 'on' : ''}" data-act="plt-sides" data-n="2">${T('2 côtés', '2 sides')}</button><button class="${pltSides() === 1 ? 'on' : ''}" data-act="plt-sides" data-n="1">${ic('arrowr', 14)} ${T('1 seul côté', '1 side only')}</button></div>
    <p class="muted small" style="margin:6px 0 0">${T('« 1 seul côté » : machines à mollets, T-bar, presse à un chargement…', '“1 side only”: calf machines, T-bar, single-load press…')}${pltEx ? ' ' + T('Retenu pour cet exercice.', 'Remembered for this exercise.') : ''}</p>
    <div id="pltres" style="margin-top:12px"></div><button class="btn primary block" data-act="close" style="margin-top:14px">OK</button>`, {id: 'plates'});
  renderPlates();
}
function renderPlates() {
  const t = parseFloat(($('#pltw').value || '').replace(',', '.')), bar = +$('#pltb').value, box = $('#pltres');
  if (!(t > 0)) { box.innerHTML = '<p class="muted small">Entre une charge.</p>'; return; }
  const tmax = U() === 'kg' ? 700 : 1500;
  if (t > tmax) { box.innerHTML = `<p class="muted small">${T('Maximum', 'Maximum')} ${tmax} ${U()}.</p>`; return; }
  const sides = pltSides(), {out, rest, under} = platesFor(t, bar, sides);
  const big = PLATES[U()][0];
  box.innerHTML = under ? `<p class="muted">C'est moins que la barre (${bar} ${U()}).</p>` :
    `<div class="pltcard"><p class="pltsum">${sides === 1 ? T('À mettre :', 'Load:') : T('De chaque côté :', 'Each side:')} ${out.length ? [...new Set(out)].map(pl => { const n = out.filter(x => x === pl).length; return n > 1 ? `${pl} × ${n}` : `${pl}`; }).join(' + ') + ' ' + U() : bar ? T('rien, la barre seule', 'nothing, just the bar') : T('rien', 'nothing')}</p>
     <div class="pltviz2"><span class="pbar l"></span><span class="pcol"></span>${out.map(pl => `<span class="pl2" style="height:${Math.round(40 + pl / big * 92)}px;--pw:${pl / big > .5 ? 34 : 26}px">${pl}</span>`).join('')}<span class="pcol"></span><span class="pbar r"></span></div></div>
     ${rest > 0.001 ? `<p class="small" style="color:var(--warm)">⚠️ Impossible exactement : il manque ${rest} ${U()} avec ${(S.settings.plates || {})[U()] ? T('les disques de ton gym', 'your gym’s plates') : T('les disques standards', 'standard plates')}.</p>` : ''}`;
}

/* ---------- Horaire de la semaine ---------- */
const dayIdx = d => (d.getDay() + 6) % 7;
/* Deux modes : semaine fixe (une routine par jour) ou cycle en rotation (Push → Pull → Legs → Push…)
   sur les jours d'entraînement choisis. Le cycle suit ta dernière séance faite : si tu sautes un jour, il reprend où tu étais. */
const cyc = () => S.cycle || (S.cycle = {on: false, order: [], days: [true, true, true, true, true, false, false]});
const cycleOn = () => !!(S.cycle && S.cycle.on && cycRs().length);
const cycRs = () => (S.cycle && S.cycle.order || []).map(id => S.routines.find(r => r.id === id)).filter(Boolean);
function cycInRot(h) { const rs = cycRs(); return rs.findIndex(r => h.routineId === r.id || norm(h.routineName) === norm(r.name)); }
function cycSeq(n) {
  const rs = cycRs(), c = S.cycle, out = [], today = new Date(); today.setHours(12, 0, 0, 0);
  const hs = S.history.slice().sort((a, b) => a.date.localeCompare(b.date)).filter(h => cycInRot(h) >= 0);
  const last = hs[hs.length - 1];
  let idx = last ? (cycInRot(last) + 1) % rs.length : 0;
  if (c.next && rs.some(r => r.id === c.next.rid) && (!last || last.date < c.next.at)) idx = rs.findIndex(r => r.id === c.next.rid);
  const doneToday = last && dkey(last.date) === dkey(today) ? rs[cycInRot(last)] : null;
  for (let k = 0; k < n; k++) {
    const d = new Date(today); d.setDate(d.getDate() + k); const wi = dayIdx(d);
    if (k === 0 && doneToday) { out.push({d, r: doneToday, done: true}); continue; }
    if (!c.days[wi]) { out.push({d, rest: true}); continue; }
    out.push({d, r: rs[idx]}); idx = (idx + 1) % rs.length;
  }
  return out;
}
function weekPlan() {
  const di = dayIdx(new Date()), out = [];
  try { const tp = coachTmpOn(); if (tp) return days().map((d, i) => ({r: S.routines.find(x => x.id === tp.s[i]), rest: tp.s[i] === 'rest', tmp: 1})); } catch (e) {} /* 12.136.0 : horaire temporaire du coach */
  try { const pw = pgWeekPlan(); if (pw) return pw; } catch (e) {} /* programme du coach (programme-objectif.js) */
  if (!cycleOn()) return days().map((d, i) => ({r: S.routines.find(x => x.id === S.schedule[i]), rest: S.schedule[i] === 'rest'}));
  const seq = cycSeq(7 - di);
  for (let i = 0; i < 7; i++) {
    if (i >= di) { out.push(seq[i - di]); continue; }
    const dd = new Date(); dd.setDate(dd.getDate() - (di - i));
    const hh = S.history.find(x => dkey(x.date) === dkey(dd));
    out.push(hh ? {r: S.routines.find(r => r.id === hh.routineId) || {name: hh.routineName}, done: true, past: true} : {rest: !S.cycle.days[i], past: true, none: true});
  }
  return out;
}
const schedR = i => { const p = weekPlan()[i]; return p && p.r && p.r.id ? p.r : null; };
function openSched() {
  modal(`${shHead(T('Mon horaire', 'My schedule'))}<div id="schedbox" class="sbd"></div><div class="sft"><button class="btn primary block" data-act="close">OK</button></div>`, {onclose: () => render(), fs: true, id: 'schedsheet'});
  renderSched();
}
function renderSched() {
  const box = $('#schedbox'); if (!box) return;
  const c = cyc(), on = c.on;
  let h = `<div class="seg"><button class="${on ? '' : 'on'}" data-act="sched-mode" data-m="0">${T('Semaine fixe', 'Fixed week')}</button><button class="${on ? 'on' : ''}" data-act="sched-mode" data-m="1">${T('Cycle en rotation', 'Rotating cycle')}</button></div>`;
  if (!on) {
    h += `<p class="muted small">Choisis la routine de chaque jour. L'onglet Entraînement te proposera la séance du jour.</p>
    ${days().map((d, i) => `<label>${d}</label><select data-sched="${i}"><option value="">— Rien</option><option value="rest" ${S.schedule[i] === 'rest' ? 'selected' : ''}>Repos</option>${S.routines.map(r => `<option value="${r.id}" ${S.schedule[i] === r.id ? 'selected' : ''}>${esc(r.name)}</option>`).join('')}</select>`).join('')}`;
  } else {
    const rs = cycRs(), seq = rs.length ? cycSeq(14) : [];
    h += `<p class="muted small">${T('Tes routines tournent dans l\'ordre sur tes jours d\'entraînement (ex. Push → Pull → Legs → Push…). Le cycle suit ta dernière séance : si tu sautes un jour, il reprend où tu étais.', 'Your routines rotate in order on your training days (e.g. Push → Pull → Legs → Push…). The cycle follows your last workout: if you skip a day, it picks up where you left off.')}</p>
      <label>${T('Jours d\'entraînement', 'Training days')} (${c.days.filter(Boolean).length}/7)</label>
      <div class="chips cycdays">${days().map((d, i) => `<button class="chip ${c.days[i] ? 'on' : ''}" data-act="cyc-day" data-i="${i}" aria-pressed="${!!c.days[i]}">${d.slice(0, 3)}</button>`).join('')}</div>
      <label>${T('Ordre du cycle', 'Cycle order')}</label>
      ${rs.length ? `<div id="cycbox">${rs.map((r, i) => `<div class="reo" data-i="${i}"><span class="handle" aria-label="${T('Glisser', 'Drag')}">≡</span><b class="muted" style="width:20px">${i + 1}.</b><span class="reon">${esc(r.name)}</span><button class="reodel" data-act="cyc-rm" data-i="${i}" aria-label="${T('Retirer', 'Remove')}">−</button></div>`).join('')}</div><p class="muted small" style="margin:4px 0 0">${T('Glisse ≡ pour changer l\'ordre. Touche − pour retirer.', 'Drag ≡ to change the order. Tap − to remove.')}</p>` : `<p class="muted small">${T('Aucune routine. Ajoute un dossier ou des routines ci-dessous.', 'No routines yet. Add a folder or routines below.')}</p>`}
      <div class="grid2" style="margin-top:8px">
        <select data-cycfold aria-label="${T('Ajouter un dossier', 'Add a folder')}"><option value="">＋ ${T('Dossier', 'Folder')}</option>${folders().map(f => `<option value="${esc(f)}">${esc(f)}</option>`).join('')}</select>
        <select data-cycadd aria-label="${T('Ajouter une routine', 'Add a routine')}"><option value="">＋ ${T('Routine', 'Routine')}</option>${S.routines.map(r => `<option value="${r.id}">${esc(r.name)}</option>`).join('')}</select>
      </div>
      ${rs.length ? `<label>${T('Prochaine séance du cycle', 'Next workout in the cycle')}</label>
      <select data-cycnext>${rs.map(r => `<option value="${r.id}" ${seq.find(x => x.r && !x.done) && seq.find(x => x.r && !x.done).r.id === r.id ? 'selected' : ''}>${esc(r.name)}</option>`).join('')}</select>
      <label>${T('Aperçu des 2 prochaines semaines', 'Preview of the next 2 weeks')}</label>
      <div class="cycprev">${seq.map(x => `<div class="${x.rest ? 'rest' : ''}"><b>${x.d.toLocaleDateString(LOC(), {weekday: 'short', day: 'numeric'})}</b><span>${x.rest ? '😴' : (x.done ? '✓ ' : '') + esc(x.r.name)}</span></div>`).join('')}</div>` : ''}`;
  }
  box.innerHTML = h; try { iconize(box); } catch (e) {}
  const cb = $('#cycbox'); if (cb) makeSortable(cb, box.closest('.sheet'), order => { const ids = cycRs().map(r => r.id); S.cycle.order = order.map(i => ids[i]); save(); renderSched(); });
}
function schedTxt() {
  if (cycleOn()) { const c = S.cycle; return T(`\n\nJe fais un cycle en rotation : ${cycRs().map(r => r.name).join(' → ')}, puis je recommence, sur mes jours d'entraînement (${days().filter((d, i) => c.days[i]).join(', ').toLowerCase()}). Repos les autres jours.`, `\n\nI follow a rotating cycle: ${cycRs().map(r => r.name).join(' → ')}, then repeat, on my training days (${days().filter((d, i) => c.days[i]).join(', ')}). Rest on the other days.`); }
  if (!(S.schedule || []).some(x => x)) return '';
  return T('\n\nMon horaire de la semaine : ', '\n\nMy weekly schedule: ') + days().map((d, i) => `${d}: ${S.schedule[i] === 'rest' ? T('repos', 'rest') : schedR(i) ? schedR(i).name : '—'}`).join(', ') + '.';
}

