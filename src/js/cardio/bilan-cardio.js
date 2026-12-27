/* ----- Bilan d'une séance cardio (12.249.0) : parcours dessiné, temps par kilomètre, pouls et zones, meilleurs temps. tk = résumé fait par CardioTrack.summary ----- */
const cdClock = s => { s = Math.max(0, Math.round(s)); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s % 60).padStart(2, '0'); };
function cdTkHtml(tk, k, o) {
  if (!tk) return ''; k = k || tk.k || 'run'; o = o || {};
  const mi = tk.u === 'mi', U = mi ? 1609.344 : 1000, un = mi ? 'mi' : 'km', dist = (tk.m || 0) / U, bike = k === 'bike', mv = tk.mv || 0;
  const st = (lab, v, u) => `<div class="clst"><span class="muted small">${lab}</span><b>${v}</b><i>${u || ''}</i></div>`;
  let h = cdHeadHtml(tk, o);
  if (tk.rt) { const d = CardioTrack.draw(CardioTrack.unpack(tk.rt), 320, 170, 14); if (d) h += `<div class="cdk-map"><svg viewBox="0 0 320 170" role="img" aria-label="${T('Parcours', 'Route')}"><path d="${d.d}" fill="none" stroke="var(--accent)" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${d.a[0]}" cy="${d.a[1]}" r="5.5" fill="#4ade80" stroke="var(--card)" stroke-width="2"/><circle cx="${d.z[0]}" cy="${d.z[1]}" r="5.5" fill="#f87171" stroke="var(--card)" stroke-width="2"/></svg><div class="cdk-leg small muted"><span><i style="background:#4ade80"></i>${T('Départ', 'Start')}</span><span><i style="background:#f87171"></i>${T('Arrivée', 'Finish')}</span></div></div>`; }
  const cells = [];
  if (tk.m > 20) { cells.push(st(T('Distance', 'Distance'), DN(Math.round(dist * 100) / 100), un)); cells.push(st(T('En mouvement', 'Moving time'), cdClock(mv), ''));
    if (dist > .05 && mv > 0) cells.push(bike ? st(T('Vitesse moyenne', 'Average speed'), DN(Math.round(dist / (mv / 3600) * 10) / 10), un + '/h') : st(T('Allure moyenne', 'Average pace'), cdClock(mv / dist), '/' + un)); }
  if (tk.up) cells.push(st(T('Dénivelé', 'Elevation gain'), '+' + tk.up, 'm'));
  cells.push(...cdStepCells(tk, st));
  if (tk.hr) { cells.push(st(T('Pouls moyen', 'Average heart rate'), tk.hr[0], 'bpm')); cells.push(st(T('Pouls max', 'Max heart rate'), tk.hr[1], 'bpm')); }
  if (cells.length) h += `<div class="clgrid cdk-grid">${cells.join('')}</div>`;
  const sp = tk.sp || [];
  if (sp.length) { const fast = Math.min(...sp), slow = Math.max(...sp), row = (lab, sec, w, best) => `<div class="cdk-sp${best ? ' best' : ''}"><span class="cdk-n">${lab}</span><span class="cdk-bar"><i style="width:${Math.round(w)}%"></i></span><b>${bike ? DN(Math.round(3600 / sec * 10) / 10) : cdClock(sec)}</b></div>`;
    h += `<div class="cdk-h">${bike ? T(`Vitesse par ${mi ? 'mille' : 'kilomètre'}`, `Speed per ${mi ? 'mile' : 'kilometer'}`) : T(`Temps par ${mi ? 'mille' : 'kilomètre'}`, `Time per ${mi ? 'mile' : 'kilometer'}`)}</div><div class="cdk-sps">${sp.map((x, i) => row(i + 1, x, 35 + 65 * fast / x, sp.length > 1 && x === fast)).join('')}${tk.lp && tk.lp[0] > 50 && tk.lp[1] > 0 ? row(DN(Math.round(tk.lp[0] / U * 100) / 100), tk.lp[1] / (tk.lp[0] / U), 35 + 65 * Math.min(1, fast / (tk.lp[1] / (tk.lp[0] / U))), false) : ''}</div>`; }
  h += cdChartsHtml(tk);
  if (tk.z && tk.z.some(x => x > 0)) { const tot = tk.z.reduce((a, x) => a + x, 0) || 1; h += `<div class="cdk-h">${T('Temps par zone', 'Time in each zone')}</div><div class="cdk-zb">${tk.z.map((x, i) => x > 0 ? `<i style="flex:${x};background:${CL_ZONES[i][0]}"></i>` : '').join('')}</div><div class="cdk-zl small">${tk.z.map((x, i) => x >= 30 ? `<span><b style="color:${CL_ZONES[i][0]}">${CL_ZONES[i][1]}</b> ${Math.round(x / 60)} min</span>` : '').join('')}</div>`; }
  if (tk.be) { const B = [['a', '1 km'], ['b', '5 km'], ['c', '10 km']].filter(x => tk.be[x[0]]); if (B.length) { const R = cdRecords(); h += `<div class="cdk-h">${T('Meilleurs temps de la séance', 'Best times this session')}</div><div class="cdk-be">${B.map(x => `<span${R[x[0]] && R[x[0]].s === tk.be[x[0]] ? ' class="rec"' : ''}>${x[1]} <b>${cdClock(tk.be[x[0]])}</b>${R[x[0]] && R[x[0]].s === tk.be[x[0]] ? ' ' + ic('trophy', 14) : ''}</span>`).join('')}</div>`; } }
  return h ? `<div class="cdk">${h}${cdShareBtn(o.id)}</div>` : '';
}
/* Records de tout l'historique : meilleur 1, 5 et 10 km (course et marche), plus longue sortie */
function cdRecords() {
  const R = {};
  (S.history || []).forEach(hh => (hh.exercises || []).forEach(e => (e.sets || []).forEach(x => { const tk = x.tk; if (!tk) return; const k = tk.k || CARDIO_KIND(e.name);
    if (k !== 'bike' && tk.be) ['a', 'b', 'c'].forEach(q => { if (tk.be[q] && (!R[q] || tk.be[q] < R[q].s)) R[q] = {s: tk.be[q], d: hh.date}; });
    if (tk.m && (!R.m || tk.m > R.m.m)) R.m = {m: tk.m, d: hh.date}; })));
  return R;
}
function cdRecCard() {
  const R = cdRecords(); if (!R.m) return '';
  const dt = d => new Date(d).toLocaleDateString(LOC(), {day: 'numeric', month: 'short'}), U = kmU() === 'mi' ? 1609.344 : 1000;
  const c = (lab, v, d) => `<div class="clst"><span class="muted small">${lab}</span><b>${v}</b><i>${dt(d)}</i></div>`;
  return `<div class="card sh-card cdk-rec"><div class="cd-h"><b>${ic('trophy', 18)} ${T('Mes records', 'My records')}</b><span class="sh-sub">${T('Tirés de tes séances avec GPS', 'From your GPS sessions')}</span></div><div class="clgrid cdk-grid">${[['a', '1 km'], ['b', '5 km'], ['c', '10 km']].filter(x => R[x[0]]).map(x => c(x[1], cdClock(R[x[0]].s), R[x[0]].d)).join('')}${c(T('Plus longue sortie', 'Longest outing'), DN(Math.round(R.m.m / U * 100) / 100) + ' ' + kmU(), R.m.d)}</div></div>`;
}
function cdSumOpen(id) {
  const x = AH_SRC.cardio().find(y => y.id === id); if (!x || !x.tk) return;
  modal(`<h2 style="margin:0 0 2px">${esc(x.name)}</h2><p class="muted small" style="margin:0 0 10px">${new Date(x.date).toLocaleDateString(LOC(), {weekday: 'long', day: 'numeric', month: 'long'})} · ${Math.round(x.min)} min${x.kc ? ` · ${Math.round(x.kc).toLocaleString(LOC())} kcal` : ''}</p>${cdTkHtml(x.tk, x.k, {id, min: x.min})}<button class="btn block" data-act="close" style="margin-top:14px">${T('Fermer', 'Close')}</button>`, {id: 'cdsum'});
}
/* bilan de la séance qu'on vient de finir, dans la fenêtre « Séance enregistrée » */
function cdTkLast() { try { const nh = S.history[S.history.length - 1]; for (const e of nh.exercises) for (const x of e.sets) if (x.tk) return cdTkHtml(x.tk, CARDIO_KIND(e.name), {id: cdLastId(), kc: x.kc, min: +x.r || 0}); } catch (e) {} return ''; }
document.addEventListener('visibilitychange', () => { if (!document.hidden && S && S.active && S.active.cl) { clPull(); try { if (cur().v === 'clive') clTick(); } catch (e) {} } });
function clStop() { if (clW != null) { try { navigator.geolocation.clearWatch(clW); } catch (e) {} clW = null; } clLast = null; clearInterval(clTi); clTi = null; clearInterval(clRecTi); clRecTi = null; clTrKeep();
  if (clNat) { clNat = 0; try { const N = GPSN(); if (N) N.stop().catch(() => {}); } catch (e) {} } }
function clStart(k, gps) {
  if (k === 'sport' && !sportChoisi()) { sportSheet(); return; } /* pas encore de sport choisi : la liste d'abord */
  if (S.active && !S.active.cl && !ask(T('Une séance est déjà en cours. La remplacer?', 'A workout is already in progress. Replace it?'))) { openWorkout(); return; }
  const nm = (CL_NAMES[k] || CL_NAMES.run), name = k === 'sport' ? SPORT_PRE + sportChoisi() : CL_GPSK.includes(k) ? nm[gps ? 1 : 0] : nm[0];
  S.active = {routineId: null, routineName: 'Cardio', start: new Date().toISOString(), exercises: [{name, sets: [{w: '', r: '', done: false}]}], cl: {k, t0: Date.now(), pms: 0, pat: 0, m: 0, gps: gps && CL_GPSK.includes(k) ? 1 : 0}};
  clTrDrop(); clNat = 0; save(); clLast = null; setRoot('cardio'); go('clive'); clGps();
  setTimeout(() => { try { if (cur().v === 'clive') FamVoice.say('cd_start'); } catch (e) {} }, 1200); /* 12.208.0 */
}
function clTick() {
  if (cur().v !== 'clive' || !document.getElementById('cl-t')) { clearInterval(clTi); clTi = null; return; }
  const a = S.active, c = a && a.cl; if (!c) return;
  const ms = clMs(), min = ms / 60000, km = clKm(), set = (id, v) => { const e = document.getElementById(id); if (e && e.innerHTML !== v) e.innerHTML = v; };
  if (min >= 10 && !c.pat && !c.fvm) { c.fvm = 1; try { FamVoice.say('cd_mid'); } catch (e) {} } /* 12.208.0 : un mot après 10 minutes */
  { const t = Math.floor(ms / 1000), h = Math.floor(t / 3600); set('cl-t', (h ? h + ':' + String(Math.floor(t / 60) % 60).padStart(2, '0') : Math.floor(t / 60)) + ':' + String(t % 60).padStart(2, '0')); }
  const live = wearBpm && Date.now() - wearBpmT < 20000, z = live ? clZone(wearBpm) : null;
  set('cl-b', live ? `<span style="color:${z[0]}">${wearBpm}</span>` : '<span class="muted">–</span>');
  set('cl-z', live ? `<b style="color:${z[0]}">${z[1]}</b> · ${T(z[3], z[4])}` : T('Pouls de la montre : en attente', 'Watch heart rate: waiting'));
  const zb = document.getElementById('cl-zb'); if (zb) zb.style.setProperty('--zp', live ? Math.min(100, Math.round(wearBpm / clMaxHr() * 100)) + '%' : '0%');
  if (c.gps) { set('cl-km', km.toFixed(2)); set('cl-p', km > .05 ? (a.cl.k === 'bike' ? (km / (min / 60)).toFixed(1) : (() => { const pm = min / km; return Math.floor(pm) + ':' + String(Math.round((pm % 1) * 60) % 60).padStart(2, '0'); })()) : '–'); }
  if (clStepsOn(c)) { /* vitesse du moment : celle de la montre, sinon cadence × longueur de pas (≈) ; plus la moyenne depuis le début, qui ne voulait rien dire en fractionné */
    const cad = clCad(c), wv = clWv(c), U = kmU() === 'mi' ? 1.609 : 1, v = wv != null ? wv * 3.6 / U : cad ? cad * (c.k === 'run' ? strideR() : strideW()) * 60 / 1000 / U : 0;
    set('cl-st', c.steps ? c.steps.toLocaleString(LOC()) : '–'); set('cl-cad', cad ? String(cad) : '–'); set('cl-km', c.steps ? DN(Math.round(km * 100) / 100) : '–');
    set('cl-p', v > .3 ? (wv != null ? '' : '≈') + DN(Math.round(v * 10) / 10) : '–'); set('cl-pu', kmU() + '/h' + (wv != null ? ' · ' + T('montre', 'watch') : '')); }
  const cc = cardioCalc(CARDIO_KIND(a.exercises[0].name), Math.max(1, Math.round(min)), c.gps || (clStepsOn(c) && c.steps > 30) ? Math.round(km * 100) / 100 : '', '', bodyKg()); set('cl-c', cc ? cc.kcal + '' : '–');
  if (c.ws) { const r = cdpTick(c, ms, km), e = document.getElementById('cl-iv'); if (e) { e.className = 'cliv' + (r && r.st ? ' ph-' + r.st.t : ''); set('cl-iv', cdpHtml(r)); } }
  const pb = document.getElementById('cl-pause'); if (pb) { const t = c.pat ? T('Reprendre', 'Resume') : T('Pause', 'Pause'); if (pb.textContent !== t) pb.textContent = t; }
  if (!(Math.floor(ms / 1000) % 10)) saveLocal();
  if (!(Math.floor(ms / 1000) % 5)) wearPush();
}
function vCLive() {
  const a = S.active, c = a && a.cl; if (!c) { setTimeout(() => { if (stack.length > 1) back(); else render(); }, 0); return ''; }
  clGps(); clearInterval(clTi); clTi = setInterval(clTick, 1000); setTimeout(clTick, 30);
  const st = (id, lab, unit, uid) => `<div class="clst"><span class="muted small">${lab}</span><b id="${id}">–</b><i${uid ? ` id="${uid}"` : ''}>${unit}</i></div>`;
  return `<div class="card clcard"><div class="muted small" style="text-align:center">${c.pn ? esc(c.pn) + ' · ' : ''}${esc(cdNom(a.exercises[0].name))}${c.goal ? ' · ' + T(`objectif ${c.goal} min`, `goal ${c.goal} min`) : ''}</div>${c.ws ? `<div id="cl-iv" class="cliv">${cdpHtml(cdpTick(c, clMs(), clKm()))}</div><button class="btn sm block" data-act="cl-next" style="margin-top:6px">${ic('skipf', 14)} ${T('Étape suivante', 'Next step')}</button>` : ''}${c.note ? `<div class="small" style="text-align:center;margin-top:2px">${esc(c.note)}</div>` : ''}
    <div id="cl-t" class="clbig">0:00</div>
    <div class="clhr"><span class="clheart">${IC('heart', '♥', 30)}</span><b id="cl-b" class="clbpm">–</b><span class="muted">bpm</span></div>
    <div id="cl-z" class="small" style="text-align:center;margin:2px 0 8px"></div><div class="clzb" id="cl-zb"><i></i></div>
    <div class="clzl">${CL_ZONES.map(z => `<span style="color:${z[0]}">${z[1]}</span>`).join('')}</div>
    <div class="clgrid">${clStepsOn(c) ? st('cl-st', T('Pas', 'Steps'), T('montre', 'watch')) + st('cl-cad', T('Cadence', 'Cadence'), T('pas/min', 'steps/min')) + st('cl-km', T('Distance', 'Distance'), kmU()) + st('cl-p', T('Vitesse', 'Speed'), kmU() + '/h', 'cl-pu') : ''}${c.gps ? st('cl-km', T('Distance', 'Distance'), kmU()) + (c.k === 'bike' ? st('cl-p', T('Vitesse', 'Speed'), kmU() + '/h') : st('cl-p', T('Allure', 'Pace'), '/' + kmU())) : ''}${st('cl-c', 'Calories', 'kcal')}</div>
    ${c.gps && c.gpsErr ? `<p class="small" style="color:var(--warm);text-align:center">${T('GPS indisponible : autorise la localisation pour Runelift.', 'GPS unavailable: allow location for Runelift.')}</p>` : ''}
    <p class="muted small" id="cl-dbg" style="text-align:center;margin:8px 0 0">${c.dbg ? T('Montre', 'Watch') + ' : ' + esc(c.dbg) : ''}</p>
    <p class="muted small" style="text-align:center;margin:8px 0 0">${T('Pouls et zone viennent de ta montre (zones selon une fréquence max estimée à', 'Heart rate and zone come from your watch (zones from an estimated max rate of')} ${clMaxHr()}${T(' bpm).', ' bpm).')}</p>
    <div class="row" style="gap:8px;margin-top:14px"><button class="btn" id="cl-pause" style="flex:1" data-act="cl-pause">${T('Pause', 'Pause')}</button><button class="btn primary" style="flex:1.4" data-act="cl-finish">${T('Terminer', 'Finish')}</button></div>
    <button class="linkbtn" style="margin:10px auto 0;display:block;color:var(--bad)" data-act="cl-cancel">${T('Abandonner', 'Discard')}</button></div>`;
}
function clSave(min, km, inc, eff) { /* eff : effort d'un sport, 1 léger ou 3 intense (sports.js) */
  const a = S.active; if (!a || !a.cl) return;
  let tk = null; try { const tr = clTr && clTr.id === a.start ? clTr : null; if (tr && (tr.p.length > 2 || tr.h.length > 2 || (tr.s || []).length > 2)) { const cc = a.cl; tk = CardioTrack.summary(tr, {unit: kmU() === 'mi' ? 1609.344 : 1000, maxHr: clMaxHr(), stride: cc.k === 'run' ? strideR() : strideW(), dm: clStepsOn(cc) ? cc.m : 0}); tk.u = kmU(); tk.k = cc.k; if (cc.wd > 0) tk.wd = 1; if (!tk.m && !tk.hr && !tk.st) tk = null; } } catch (e) { tk = null; }
  const c = a.cl, auto = clStepsOn(c) && (!(km > 0) || Math.abs(km - Math.round(clKm() * 100) / 100) < .011); // distance tirée des pas de la montre, ou vide
  if (tk && km > 0 && !auto) { tk.dm = Math.round(km * (kmU() === 'mi' ? 1609.344 : 1000)); delete tk.wd; tk.dk = 1; } /* distance du tapis entrée à la main */
  a.exercises[0].sets = [{w: '', r: min, done: true, ...(km > 0 ? {km} : {}), ...(inc > 0 ? {inc} : {}), ...(eff === 1 || eff === 3 ? {eff} : {}), ...(auto ? {ka: 1, k: c.k, steps: Math.round(c.steps || 0)} : {}), ...(tk ? {tk} : {})}]; delete a.cl; clStop(); clTrDrop(); save();
  fakeAct('finish', {});
}
function clFinish(fromWatch) {
  const a = S.active, c = a && a.cl; if (!c) return;
  const min = Math.max(1, Math.round(clMs() / 60000)), km = Math.round(clKm() * 100) / 100;
  const skm = clStepsOn(c) && c.steps > 30 ? km : 0;
  if (c.k === 'sport') { if (fromWatch) clSave(min, 0, 0, sportEffPouls(sportPouls()) || 2); else sportFin(min); return; } /* un sport : l'effort (demandé, ou tiré du pouls si la montre termine) */
  if (fromWatch || c.gps || !['walk', 'run'].includes(c.k)) { clSave(min, c.gps ? km : skm, 0); return; }
  if (!c.pat) c.pat = Date.now(); clStop(); save(); window._clPend = null;
  const n = v => { v = String(v || '').replace(',', '.').trim(); return v !== '' && !isNaN(v) && +v > 0 ? +v : 0; };
  window._clRead = () => ({inc: Math.min(40, n(($('#clinc') || {}).value)), km: n(($('#cldist') || {}).value)});
  window._clCalc = () => { const el = $('#clkc'); if (!el) return; const v = window._clRead(), r = cardioCalc(c.k, min, v.km, v.inc, bodyKg()); 
    // Pas réels (montre), puis leur équivalent à plat avec la pente : 127 pas, avec la pente de 15 % = ≈ 339 pas
    const r0 = v.inc ? cardioCalc(c.k, min, v.km, 0, bodyKg()) : r, real = clStepsOn(c) && c.steps > 30 && v.km && Math.abs(v.km - Math.round(clKm() * 100) / 100) < .011 ? Math.round(c.steps) : 0;
    const base = real || (v.km && r0 ? r0.steps : 0), eq = base && v.inc && r0 && r0.steps ? Math.round(base * r.steps / r0.steps) : 0, f = n => n.toLocaleString(LOC());
    const line = !base ? '' : `${real ? '' : '≈ '}${f(base)} ${T('pas', 'steps')}${eq ? `, ${T(`avec la pente de ${DN(v.inc)} %`, `with a ${DN(v.inc)}% incline`)} = <b>≈ ${f(eq)} ${T('pas à plat', 'flat steps')}</b>` : ''}`;
    el.innerHTML = r ? `<b style="font-size:22px">${f(r.kcal)}</b> kcal${line ? `<div class="muted small" style="margin-top:4px">${line}</div>` : ''}` : ''; };
  modal(`<h2 style="margin:0 0 4px">${T('Séance sur tapis', 'Treadmill session')}</h2>
    <p class="muted small" style="margin:0 0 6px">${hm(min)} · ${T('Facultatif : l\'inclinaison et la distance de ton tapis donnent des calories plus justes.', 'Optional: your treadmill incline and distance give more accurate calories.')}</p>
    <label>${T('Inclinaison moyenne (%)', 'Average incline (%)')}</label>
    <div class="chips">${[0, 2, 4, 6, 8, 10, 12, 15].map(v => `<button class="btn sm" data-act="cl-inc" data-v="${v}">${v} %</button>`).join('')}</div>
    <input id="clinc" inputmode="decimal" placeholder="${T('ex. 8', 'e.g. 8')}">
    <label>${T('Distance', 'Distance')} (${kmU()})</label><input id="cldist" inputmode="decimal" value="${skm ? DN(skm) : ''}" placeholder="${T('facultatif', 'optional')}">${skm ? `<p class="muted small" style="margin:4px 0 0">${T(`D'après tes ${c.steps.toLocaleString(LOC())} pas comptés par la montre. Corrige avec le chiffre du tapis si tu l'as.`, `From the ${c.steps.toLocaleString(LOC())} steps counted by your watch. Use the treadmill's number if you have it.`)}</p>` : clStepsOn(c) && c.steps > 0 ? `<p class="muted small" style="margin:4px 0 0">${T(`Ta montre a compté ${c.steps.toLocaleString(LOC())} pas : trop peu pour calculer la distance. Entre celle du tapis, ou laisse vide : Runelift relira tes pas dans ${HCN()} après la séance.`, `Your watch counted ${c.steps.toLocaleString(LOC())} steps: too few to work out the distance. Enter the treadmill's, or leave it empty: Runelift will read your steps from ${HCN()} after the workout.`)}</p>` : clStepsOn(c) ? `<p class="muted small" style="margin:4px 0 0">${T(`Ta montre n'a envoyé aucun pas. Entre la distance du tapis, ou laisse vide : Runelift relira tes pas dans ${HCN()} après la séance.`, `Your watch sent no steps. Enter the treadmill distance, or leave it empty: Runelift will read your steps from ${HCN()} after the workout.`)}</p>` : ''}
    <div class="card" style="margin:14px 0 0;text-align:center;padding:12px"><div class="muted small">${T('Résultat', 'Result')}</div><div id="clkc"></div></div>
    <button class="btn primary block" data-act="cl-save" style="margin-top:12px">${T('Enregistrer', 'Save')}</button>
    <button class="btn block" data-act="cl-skip" style="margin-top:8px">${T('Passer', 'Skip')}</button>`, {onclose: () => { const p = window._clPend || {}; window._clPend = null; window._clCalc = null; setTimeout(() => clSave(min, p.km || 0, p.inc || 0), 0); }});
  window._clCalc();
}
function cardioLiveCard() {
  const a = S.active;
  if (a && a.cl) return `<div class="card sh-card cd-live"><div class="cd-h"><b>${T('Cardio en direct', 'Live cardio')}</b><span class="sh-sub">${T('Une séance cardio est en cours.', 'A cardio session is in progress.')}</span></div><button class="btn primary block cd-go" data-act="go" data-v="clive">${ic('play', 18)} ${T('Reprendre la séance', 'Resume the session')}</button></div>`;
  try { wearNodesChk(); } catch (e) {}
  const gpsOk = CL_GPSK.includes(cv.k), kinds = CV_KINDS.map(([k, emo, n, ik]) => `<button class="cd-k${cv.k === k ? ' on' : ''}" data-act="cv-kind" data-k="${k}" role="radio" aria-checked="${cv.k === k}"><span>${IC(ik, emo, 24)}</span>${T(n[0], n[1])}</button>`);
  kinds.splice(3, 0, `<button class="cd-k${cv.k === 'sport' ? ' on' : ''}" data-act="cv-kind" data-k="sport" role="radio" aria-checked="${cv.k === 'sport'}"><span>${ic('csport', 24)}</span>${T('Sport', 'Sport')}</button>`); /* 4e : visible sans faire glisser la rangée */
  return `<div class="card sh-card cd-live"><div class="cd-h"><b>${T('Cardio en direct', 'Live cardio')}</b><span class="sh-sub">${T('Durée, distance (GPS), pouls et calories', 'Time, distance (GPS), heart rate and calories')}</span></div>
    <div class="cvkinds cd-kinds" role="radiogroup" aria-label="${T('Activité', 'Activity')}">${kinds.join('')}</div>${cv.k === 'sport' ? sportRow() : ''}
    ${gpsOk ? `<div class="cd-gps"><span class="cd-gt"><b>${T('GPS extérieur', 'Outdoor GPS')}</b><span class="sh-sub">${clGpsOn ? T('Activé (distance et allure)', 'On (distance and pace)') : T('Désactivé (intérieur)', 'Off (indoor)')}</span></span><button class="cd-sw${clGpsOn ? ' on' : ''}" data-act="cl-gpsopt" role="switch" aria-checked="${clGpsOn}" aria-label="${T('GPS extérieur', 'Outdoor GPS')}"><i></i></button></div>` : ''}
    <button class="btn primary block cd-go" data-act="cl-start">${ic('play', 18)} ${T('Démarrer la séance', 'Start the session')}</button></div>`;
}
const cdSeg = v => trSeg(v); // ancien sélecteur Cardio/Intervalles : remplacé par celui de l'onglet Entraînement
/* 12.101.0 : 4 onglets en haut (Jour, Muscu, Cardio, Récup) ; Cardio = Cardio + Intervalles, Récup = Étirements + Méditation (petit choix dessous, le dernier ouvert est gardé) */
const TR_GRP = {cardio: ['cardio', 'timers'], timers: ['cardio', 'timers'], stretch: ['stretch', 'med'], med: ['stretch', 'med']};
const trSeg = v => {
  const cdV = ['cardio', 'timers'].includes(S.settings.cdSub) ? S.settings.cdSub : 'cardio', rcV = ['stretch', 'med'].includes(S.settings.recSub) ? S.settings.recSub : 'stretch';
  const main = [['day', T('Jour', 'Today'), ['day']], ['train', T('Muscu', 'Lifting'), ['train']], [cdV, 'Cardio', ['cardio', 'timers']], [rcV, T('Récup', 'Recovery'), ['stretch', 'med']]];
  const sub = TR_GRP[v] ? (v === 'cardio' || v === 'timers' ? [['cardio', 'Cardio'], ['timers', T('Intervalles', 'Intervals')]] : [['stretch', T('Étirements', 'Stretching')], ['med', T('Méditation', 'Meditation')]]) : null;
  return `<div class="seg cdseg trseg">${main.map(([k, l, g]) => `<button class="${g.includes(v) ? 'on' : ''}" data-act="cd-sub" data-v="${k}">${l}</button>`).join('')}</div>` +
    (sub ? `<div class="trsub">${sub.map(([k, l]) => `<button class="chip${v === k ? ' on' : ''}" data-act="cd-sub" data-v="${k}" aria-pressed="${v === k}">${l}</button>`).join('')}</div>` : '');
};
function vCardio() {
  const _m = ME(); setTimeout(() => hcxFetch(false), 0);
  return `${cdSeg('cardio')}<div class="sthome cdhome">${cvWeek()}${S.history.some(h => h.routineName === 'Cardio') ? `<div style="margin:0 0 10px">${coachQBtn('cd')}</div>` : ''}${cardioLiveCard()}${cdpMine()}${cdRecCard()}
    <div class="card sh-card cd-conv"><div class="cd-h"><b>${T('Convertisseur et saisie', 'Converter and log')}</b><span class="sh-sub">${T('Ajoute une séance ou convertis tes pas de machine', 'Add a session or convert your machine steps')} · <b class="cd-kn">${cv.k === 'sport' ? esc(sportNom(sportChoisi())) || T('Sport', 'Sport') : T(...CV_KINDS.find(x => x[0] === cv.k)[2])}</b></span></div>
      <div id="cvin">${cvInputs()}</div>
      <div id="cvres">${cvResult()}</div>
      <button class="btn block cd-save" data-act="cv-save">${ic('save', 18)} ${T('Ajouter à mon historique', 'Add to my history')}</button></div>
    ${hcxCard()}${_m.h && _m.age && _m.sex ? '' : meLine()}</div>`;
}
function cvSave() {
  const r = window._cvR; if (!r) { toast(T('Entre d\'abord tes valeurs', 'Enter your values first')); return; }
  const spo = cv.k === 'sport'; if (spo && !sportChoisi()) { sportSheet(); return; }
  const n = spo ? SPORT_PRE + sportChoisi() : T(...CV_KINDS.find(x => x[0] === cv.k)[2]), names = {walk: 'Tapis roulant (marche)', run: 'Tapis roulant (course)', bike: 'Vélo stationnaire', ell: 'Elliptique', stair: 'Escaliers (StairMaster)', row: 'Rameur', rope: 'Corde à sauter'};
  const set = {w: '', r: Math.round(r.min), u: 'c', kc: r.kcal, st: Math.round(r.steps / 10) * 10};
  if (['walk', 'run'].includes(cv.k)) { set.km = Math.round((kmU() === 'mi' ? r.realKm / 1.609 : r.realKm) * 100) / 100; if (+cv.inc) set.inc = +cv.inc; if (r.realSteps) set.steps = r.realSteps; } else if (spo) { if (cv.eff === 1 || cv.eff === 3) set.eff = cv.eff; } else if (+cv.level) set.inc = +cv.level;
  S.history.push({id: uid(), routineName: 'Cardio', date: new Date(Date.now() - r.min * 60000).toISOString(), duration: Math.round(r.min), exercises: [{name: names[cv.k] || n, sets: [set]}]}); RC = {}; DV++;
  try { actWorkout(S.history.at(-1)); } catch (e) {}
  S.history.sort((a, b) => a.date.localeCompare(b.date));
  save(); render(); toast(T('✅ Cardio ajouté à ton historique', '✅ Cardio added to your history')); if (frOn()) frPublish(true);
  setTimeout(() => { try { FamVoice.say('cd_end'); } catch (e) {} }, 1600); /* 12.208.0 */
}


