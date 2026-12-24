/* ----- Mes plans cardio (12.95.0 : vrai constructeur de séance, comme une montre de course) -----
   Plan = {id, n, k, gps, note, steps}. steps = liste d'étapes {t: warm|run|rest|cool, by: time|dist|open, v (secondes ou km)}
   et de blocs {x: nombre de répétitions, s: [étapes]}. En direct : S.active.cl.ws = {f (étapes à plat), i, at (ms), km}.
   Préfixe cdp : cpDraw, cpS… appartiennent au sélecteur de couleur des thèmes. */
let cdpD = null;
const CDP_T = {warm: ['Échauffement', 'Warm-up'], run: ['Effort', 'Work'], rest: ['Récupération', 'Recovery'], cool: ['Retour au calme', 'Cool-down']};
const CDP_TS = {warm: ['Échauff.', 'Warm-up'], run: ['Effort', 'Work'], rest: ['Récup', 'Recover'], cool: ['Calme', 'Cool-down']}, CDP_BYS = {time: ['Temps', 'Time'], dist: ['Dist.', 'Dist.'], open: ['Libre', 'Open']};
const cdpStep = (t, by, v) => ({t, by, v});
const CDP_TPL = {
  easy: () => [cdpStep('run', 'time', 1800)],
  dist: () => [cdpStep('run', 'dist', 5)],
  frac: () => [cdpStep('warm', 'time', 600), {x: 6, s: [cdpStep('run', 'dist', .4), cdpStep('rest', 'time', 90)]}, cdpStep('cool', 'time', 600)],
  hiit: () => [cdpStep('warm', 'time', 300), {x: 8, s: [cdpStep('run', 'time', 30), cdpStep('rest', 'time', 90)]}, cdpStep('cool', 'time', 300)]
};
const CDP_TPLN = {easy: ['Footing 30 min', 'Easy 30 min'], dist: ['5 km', '5 km'], frac: ['Fractionné 6 × 400 m', 'Intervals 6 × 400 m'], hiit: ['HIIT 8 × 30 s', 'HIIT 8 × 30 s']};
/* Anciens plans (12.92 : min ; 12.93 : iv) → étapes */
function cdpSteps(c) {
  if (Array.isArray(c.steps) && c.steps.length) return c.steps;
  if (c.iv) return [...(c.iv.u ? [cdpStep('warm', 'time', c.iv.u)] : []), {x: c.iv.n, s: [cdpStep('run', 'time', c.iv.w), cdpStep('rest', 'time', c.iv.r)]}];
  return [cdpStep('run', 'time', (+c.min || 30) * 60)];
}
const cdpFlat = steps => { const f = []; steps.forEach(x => { if (x.s) for (let r = 1; r <= x.x; r++) x.s.forEach(y => f.push({...y, r, n: x.x})); else f.push({...x}); }); return f; };
const cdpKmTxt = km => kmU() === 'mi' ? DN(Math.round(km / 1.609 * 100) / 100) + ' mi' : km < 1 ? Math.round(km * 1000) + ' m' : DN(Math.round(km * 100) / 100) + ' km';
const cdpVal = st => st.by === 'time' ? vidMmss(st.v).replace(/^0(\d):/, '$1:') : st.by === 'dist' ? cdpKmTxt(st.v) : T('libre', 'open');
function cdpSum(steps) {
  const one = st => cdpVal(st);
  return steps.map(x => x.s ? `${x.x} × (${x.s.map(one).join(' / ')})` : one(x)).join(' + ');
}
function cdpTot(steps) { let sec = 0, km = 0, open = false; cdpFlat(steps).forEach(st => { if (st.by === 'time') sec += st.v; else if (st.by === 'dist') km += st.v; else open = true; }); return {sec, km, open}; }
const cdpTotTxt = steps => { const t = cdpTot(steps); return [t.sec ? Math.round(t.sec / 60) + ' min' : '', t.km ? cdpKmTxt(t.km) : '', t.open ? T('+ libre', '+ open') : ''].filter(Boolean).join(' + '); };
const cdpAuto = () => { if (!cdpD) return ''; const a = T(...(CV_KINDS.find(x => x[0] === cdpD.k) || CV_KINDS[1])[2]), b = cdpD.steps.find(x => x.s); return b ? `${a} · ${b.x} × ${cdpVal(b.s[0])}` : `${a} · ${cdpTotTxt(cdpD.steps)}`; };
function openCdpEdit(id) {
  const c = (S.cplans || []).find(x => x.id === id);
  cdpD = c ? {...JSON.parse(JSON.stringify(c)), steps: JSON.parse(JSON.stringify(cdpSteps(c)))} : {id: 'cp' + uid(), n: '', k: 'run', gps: false, note: '', steps: CDP_TPL.easy(), isNew: true};
  delete cdpD.min; delete cdpD.iv;
  modal(`${shHead(c ? T('Modifier le plan cardio', 'Edit cardio plan') : T('Nouveau plan cardio', 'New cardio plan'))}<div id="cdpbox" class="sbd"></div><div class="sft"><button class="btn primary block" data-act="cdp-save">${T('Enregistrer', 'Save')}</button></div>`, {fs: true, id: 'cdpsheet'});
  cdpDraw();
}
function cdpRow(st, i, j) {
  const p = `data-i="${i}" data-j="${j}"`, u = kmU() === 'mi' ? 'mi' : 'km';
  const val = st.by === 'time' ? `<input class="cdpv" ${p} data-cdpf="v" inputmode="numeric" value="${vidMmss(st.v)}" aria-label="${T('Durée mm:ss', 'Time mm:ss')}">`
    : st.by === 'dist' ? `<span class="cdpu"><input class="cdpv" ${p} data-cdpf="v" inputmode="decimal" value="${DN(Math.round((u === 'mi' ? st.v / 1.609 : st.v) * 1000) / 1000)}" aria-label="${T('Distance', 'Distance')}"><i>${u}</i></span>` : `<span class="cdpv muted small" style="display:inline-flex;align-items:center">${T('jusqu’à « Suivante »', 'until “Next”')}</span>`;
  return `<div class="cdpst t-${st.t}"><select ${p} data-cdpf="t">${Object.entries(CDP_TS).map(([k, n]) => `<option value="${k}" ${st.t === k ? 'selected' : ''}>${T(...n)}</option>`).join('')}</select>
    <select ${p} data-cdpf="by">${Object.entries(CDP_BYS).map(([k, n]) => `<option value="${k}" ${st.by === k ? 'selected' : ''}>${T(...n)}</option>`).join('')}</select>${val}
    <button class="reodel" data-act="cdp-rm" ${p} aria-label="${T('Retirer', 'Remove')}">−</button></div>`;
}
function cdpDraw() {
  const b = $('#cdpbox'); if (!b || !cdpD) return;
  const ch = (act, v, on, lab) => `<button class="chip${on ? ' on' : ''}" data-act="${act}" data-v="${v}">${lab}</button>`;
  const steps = cdpD.steps.map((x, i) => x.s ? `<div class="cdpblk"><div class="row between" style="align-items:center"><b>${T('Répéter', 'Repeat')} <input class="cdpx" data-i="${i}" data-j="-1" data-cdpf="x" inputmode="numeric" value="${x.x}"> ${T('fois', 'times')}</b><button class="reodel" data-act="cdp-rm" data-i="${i}" data-j="-1" aria-label="${T('Retirer le bloc', 'Remove the block')}">−</button></div>
      ${x.s.map((y, j) => cdpRow(y, i, j)).join('')}<button class="btn sm ghost" data-act="cdp-add" data-i="${i}">＋ ${T('Étape dans le bloc', 'Step in the block')}</button></div>` : cdpRow(x, i, -1)).join('');
  b.innerHTML = `<label>${T('Nom', 'Name')}</label><input id="cdpname" maxlength="40" value="${esc(cdpD.n)}" placeholder="${esc(cdpAuto())}">
    <label>${T('Activité', 'Activity')}</label><div class="chips">${CV_KINDS.map(([k, , n]) => ch('cdp-k', k, cdpD.k === k, esc(T(...n)))).join('')}</div>
    ${CL_GPSK.includes(cdpD.k) ? `<div class="sgrp" style="margin-top:12px"><label class="srow">${sLab(T('Dehors avec le GPS', 'Outdoors with GPS'), T('Les étapes en distance s’enchaînent automatiquement. Sur une machine, touche « Suivante ».', 'Distance steps move on automatically. On a machine, tap “Next”.'))}<input type="checkbox" class="tgl" id="cdpgps" ${cdpD.gps ? 'checked' : ''}></label></div>` : ''}
    <label>${T('Partir d’un modèle', 'Start from a template')}</label><div class="chips">${Object.keys(CDP_TPL).map(k => ch('cdp-tpl', k, false, esc(T(...CDP_TPLN[k])))).join('')}</div>
    <div class="row between" style="align-items:flex-end"><label>${T('Étapes', 'Steps')}</label><span class="small muted">${T('Total', 'Total')} : ${esc(cdpTotTxt(cdpD.steps)) || '—'}</span></div>
    <div class="cdpsteps">${steps || `<p class="muted small">${T('Aucune étape.', 'No steps.')}</p>`}</div>
    <div class="row" style="gap:8px;margin-top:8px"><button class="btn" style="flex:1" data-act="cdp-add" data-i="-1">＋ ${T('Étape', 'Step')}</button><button class="btn" style="flex:1" data-act="cdp-addblk">＋ ${T('Répétition', 'Repeat')}</button></div>
    <p class="small muted" style="margin:6px 0 0">${T('Temps en mm:ss (ex. 1:30), distance en ', 'Time as mm:ss (e.g. 1:30), distance in ')}${kmU() === 'mi' ? 'mi' : 'km'} ${T('(ex. 0,4 = 400 m)', '(e.g. 0.4 = 400 m)')}. ${T('« Libre » : tu passes toi-même à l’étape suivante.', '“Open”: you decide when to move on.')}</p>
    <label>${T('Note (optionnelle)', 'Note (optional)')}</label><textarea id="cdpnote" rows="2" maxlength="200" placeholder="${T('Ex. zone 2, allure 5:30/km…', 'E.g. zone 2, 5:30/km pace…')}">${esc(cdpD.note || '')}</textarea>
    ${cdpD.isNew ? '' : `<button class="btn block ghost" data-act="cdp-del" style="margin-top:14px;color:var(--danger,#e5534b)">${T('Supprimer', 'Delete')}</button>`}`;
  const nm = $('#cdpname'); if (nm) nm.addEventListener('input', () => { cdpD.n = nm.value; });
  const nt = $('#cdpnote'); if (nt) nt.addEventListener('input', () => { cdpD.note = nt.value; });
  const g = $('#cdpgps'); if (g) g.addEventListener('change', () => { cdpD.gps = g.checked; });
  try { iconize(b); } catch (e) {}
}
const cdpAt = (i, j) => { const x = cdpD.steps[i]; return j >= 0 ? x.s[j] : x; };
document.addEventListener('change', e => {
  const t = e.target; if (!t || !t.dataset || !t.dataset.cdpf || !cdpD || !$('#cdpbox') || !$('#cdpbox').contains(t)) return;
  const i = +t.dataset.i, j = +t.dataset.j, f = t.dataset.cdpf, x = cdpAt(i, j); if (!x) return;
  if (f === 'x') x.x = Math.max(1, Math.min(50, Math.round(+t.value) || 1));
  else if (f === 't') x.t = t.value;
  else if (f === 'by') { x.by = t.value; x.v = x.by === 'time' ? 60 : x.by === 'dist' ? 1 : 0; }
  else if (f === 'v') {
    if (x.by === 'time') { const v = vidSec(t.value); x.v = Math.max(5, Math.min(36000, v > 0 ? v : x.v)); }
    else { const v = parseFloat(String(t.value).replace(',', '.')); if (v > 0) x.v = Math.min(200, Math.round((kmU() === 'mi' ? v * 1.609 : v) * 1000) / 1000); }
  }
  cdpDraw();
});
function cdpAct(a, b) {
  const i = +b.dataset.i, j = +b.dataset.j;
  if (a === 'cdp-k') cdpD.k = b.dataset.v;
  else if (a === 'cdp-tpl') { cdpD.steps = CDP_TPL[b.dataset.v](); if (b.dataset.v !== 'easy' && b.dataset.v !== 'dist' && !cdpD.n) cdpD.n = ''; }
  else if (a === 'cdp-add') { const st = cdpStep(i >= 0 ? 'rest' : 'run', 'time', i >= 0 ? 60 : 300); if (i >= 0) cdpD.steps[i].s.push(st); else cdpD.steps.push(st); }
  else if (a === 'cdp-addblk') cdpD.steps.push({x: 4, s: [cdpStep('run', 'time', 60), cdpStep('rest', 'time', 60)]});
  else if (a === 'cdp-rm') { if (j >= 0) { cdpD.steps[i].s.splice(j, 1); if (!cdpD.steps[i].s.length) cdpD.steps.splice(i, 1); } else cdpD.steps.splice(i, 1); }
  else if (a === 'cdp-save') {
    if (!cdpD.steps.length) { toast(T('Ajoute au moins une étape', 'Add at least one step')); return; }
    const c = {...cdpD, n: String(cdpD.n || '').trim().slice(0, 40) || cdpAuto()}; delete c.isNew;
    S.cplans = S.cplans || []; const k = S.cplans.findIndex(x => x.id === c.id); if (k >= 0) S.cplans[k] = c; else S.cplans.push(c);
    save(); closeAll(); render(); toast(T('Plan cardio enregistré', 'Cardio plan saved')); return;
  }
  else if (a === 'cdp-del') { S.cplans = (S.cplans || []).filter(x => x.id !== cdpD.id); save(); closeAll(); render(); return; }
  cdpDraw();
}
function cdpGo(id) {
  const c = (S.cplans || []).find(x => x.id === id); if (!c) return;
  clStart(c.k, !!c.gps && CL_GPSK.includes(c.k));
  if (S.active && S.active.cl) { const cl = S.active.cl; cl.pn = c.n; cl.note = c.note || ''; cl.ws = {f: cdpFlat(cdpSteps(c)), i: 0, at: 0, km: 0}; save(); render(); }
  plDone('cd', c.id);
}
/* En direct : étape en cours, ce qui reste, passage automatique (temps, distance si GPS ou podomètre), bip et vibration */
let cdpBeep = '';
function cdpTick(c, ms, km) {
  const w = c.ws; if (!w || !w.f) return null; km = (c.m || 0) / 1000; /* les étapes sont en km, même quand l'affichage est en milles (avant, une étape de 1 km durait 1 mille) */
  const distOk = !!(c.gps || clStepsOn(c));
  let st = w.f[w.i];
  if (st && !c.pat) {
    const done = st.by === 'time' ? (ms - w.at) / 1000 >= st.v : st.by === 'dist' && distOk ? km - w.km >= st.v : false;
    if (done) { cdpNext(c, ms, km); st = w.f[w.i]; }
  }
  if (!st) return {end: true};
  const left = st.by === 'time' ? Math.max(0, Math.ceil(st.v - (ms - w.at) / 1000)) : st.by === 'dist' ? Math.max(0, st.v - (km - w.km)) : null;
  if (st.by === 'time' && left <= 3 && left >= 1 && !c.pat && cdpBeep !== w.i + ':' + left) { cdpBeep = w.i + ':' + left; try { beep(false); } catch (e) {} }
  return {st, left, distOk, nx: w.f[w.i + 1]};
}
function cdpNext(c, ms, km) {
  const w = c.ws; if (!w || w.i >= w.f.length) return; km = (c.m || 0) / 1000;
  w.i++; w.at = ms; w.km = km; try { beep(true); haptic([200, 100, 200]); } catch (e) {} saveLocal();
  if (w.i < w.f.length && w.i % 2 === 1) try { FamVoice.say('cd_step'); } catch (e) {} /* 12.208.0 : une étape sur deux */
}
function cdpHtml(r) {
  if (!r) return '';
  if (r.end) return `<b>${T('Plan terminé', 'Plan done')}</b><small>${T('continue librement ou termine', 'keep going or finish')}</small>`;
  const st = r.st, lab = T(...CDP_T[st.t]) + (st.r ? ` ${st.r}/${st.n}` : ''), mm = x => Math.floor(x / 60) + ':' + String(x % 60).padStart(2, '0');
  const big = st.by === 'time' ? mm(r.left) : st.by === 'dist' ? (r.distOk ? cdpKmTxt(Math.round(r.left * 1000) / 1000) : cdpKmTxt(st.v)) : T('Libre', 'Open');
  const sub = st.by === 'dist' && !r.distOk ? T('touche « Suivante » à la fin', 'tap “Next” at the end') : r.nx ? T('Ensuite', 'Next') + ' : ' + T(...CDP_T[r.nx.t]) + ' ' + cdpVal(r.nx) : T('dernière étape', 'last step');
  return `<b>${esc(lab)}</b><span>${esc(big)}</span><small>${esc(sub)}</small>`;
}
function cdpMine() {
  const L = S.cplans || [];
  return `<div class="sh-h"><h3>${T('Mes plans cardio', 'My cardio plans')}</h3><span class="row" style="gap:6px"><button class="btn sm" data-act="pl-open" data-k="cd" aria-label="${T('Horaire', 'Schedule')}">${ic('calendar', 16)}</button><button class="btn sm" data-act="cdp-new">＋ ${T('Créer', 'Create')}</button></span></div>
    ${L.length ? L.map(c => `<div class="card sh-card"><div class="row between" style="gap:10px"><div style="min-width:0"><b>${esc(c.n)}</b><div class="sh-sub">${esc(T(...(CV_KINDS.find(x => x[0] === c.k) || CV_KINDS[1])[2]))} · ${esc(cdpSum(cdpSteps(c)))}${c.gps && CL_GPSK.includes(c.k) ? ' · GPS' : ''}</div>${c.note ? `<div class="sh-sub">${esc(c.note)}</div>` : ''}</div><span class="row" style="gap:6px;flex:none"><button class="btn sm" data-act="cdp-edit" data-id="${c.id}" aria-label="${T('Modifier', 'Edit')}">${ic('more', 16)}</button><button class="btn primary sm" data-act="cdp-go" data-id="${c.id}">${ic('play', 14)} ${T('Démarrer', 'Start')}</button></span></div></div>`).join('')
      : `<p class="muted small" style="margin:0 0 8px">${T('Crée tes séances de cardio : footing, distance, fractionné (ex. 6 × 400 m avec 1:30 de récupération), en temps ou en distance, pour les lancer en un toucher.', 'Create your cardio sessions: easy run, distance, intervals (e.g. 6 × 400 m with 1:30 recovery), by time or distance, to start them in one tap.')}</p>`}`;
}
