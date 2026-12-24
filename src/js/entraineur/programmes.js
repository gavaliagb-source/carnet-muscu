/* ===================== Entraîneur et clients : programmes suivis et rendez-vous =====================
   Programme : un message « r » avec pg = {id, v, d: routine de chaque jour (−1 = aucune), w: semaines (0 = sans fin), s: début, ids: routines de l'entraîneur ; ss, si, sd : pareil pour ses étirements (partage, étirements, jours)}. kd « s » avec pg = seulement des étirements. Le même id avec v + 1 = une mise à jour : elle remplace l'ancien message.
   Entraîneur : le contenu est dans programme-client.js ; S.pt.p.pg = [{id, u, n, v, h, w, s}] garde seulement ce qui a été envoyé (h = empreinte : si le programme a changé depuis, l'écran propose la mise à jour).
   Client : S.pt.c.pg = [{id, v, n, w, s, auto, dy, m: {routine de l'entraîneur: ma routine}, ms: {ses étirements: les miens}, nt: {exercice: consigne posée}}]. Rien ne change sans son accord, sauf s'il a coché « tout seul ». */
const PT_SPREAD = {1: [0], 2: [0, 3], 3: [0, 2, 4], 4: [0, 1, 3, 4], 5: [0, 1, 2, 3, 4], 6: [0, 1, 2, 3, 4, 5], 7: [0, 1, 2, 3, 4, 5, 6]};
let ptPI = null, ptAutoB = false;
const PT_RID = /^[\w.-]{1,40}$/;
function ptPgIn(v) {
  v = ptObj(v); const o = {id: /^[a-z0-9]{4,24}$/i.test(v.id) ? String(v.id) : '', v: sInt(v.v, 1, 1, 9999), d: ptArr(v.d, 7).map(x => sInt(x, -1, -1, 13)), w: sInt(v.w, 0, 0, 52), s: ptKey(v.s), ids: ptArr(v.ids, 14).map(x => PT_RID.test(x) ? String(x) : ''), si: ptArr(v.si, 14).map(x => PT_RID.test(x) ? String(x) : ''), sd: ptArr(v.sd, 7).map(x => sInt(x, -1, -1, 13)), ss: /^[A-Za-z0-9]{8}$/.test(v.ss) ? v.ss : ''};
  if (v.u === 'kg' || v.u === 'lb') o.u = v.u; return o.id && o.s && o.d.length === 7 && (o.ids.length || o.si.length) && o.ids.every(Boolean) && o.si.every(Boolean) && (!o.si.length || (o.ss && o.sd.length === 7)) ? o : null;
}
const ptWeekNo = p => Math.floor(ptGap(ptWk(p.s), dkey(new Date())) / 7) + 1;
const ptLeft = p => p.w ? ptGap(dkey(new Date()), ptShift(ptWk(p.s), p.w * 7)) : 999;
const ptPgTx = p => { const n = Math.max(1, ptWeekNo(p)); return p.w ? n > p.w ? T('terminé', 'finished') : T(`semaine ${n} sur ${p.w}`, `week ${n} of ${p.w}`) : T(`semaine ${n}`, `week ${n}`); };
const ptMyPg = () => ((ptP() || {}).pg || []).filter(x => x && x.u); /* un programme par client */

/* ---------- Client : recevoir ---------- */
async function ptProgGet(m) {
  const get = async (sid, K, n) => { if (!n) return []; const d = await ptRace(shareGet(sid)); if (!d || typeof d.z !== 'string') return null; const o = cleanShare(await unpackShare(d.z)); return o && K.includes(o.k) && o.items.length === n ? o.items : null; };
  const items = await get(m.sid, ['r', 'f'], m.pg.ids.length), st = await get(m.pg.ss, ['s'], m.pg.si.length); return items && st ? {items, st} : null;
}
const ptStN = r => T(r.n[0], r.n[1] || r.n[0]);
const ptDaysTx = (m, d) => m.pg.d.map((q, i) => { const a = q >= 0 && d.items[q] ? d.items[q].name : '', s = m.pg.sd[i] >= 0 && d.st[m.pg.sd[i]] ? ptStN(d.st[m.pg.sd[i]]) : ''; return a || s ? `<div class="row between small" style="padding:3px 0;gap:12px"><span>${days()[i]}</span><b style="text-align:right">${esc([a, s].filter(Boolean).join(' + '))}</b></div>` : ''; }).join('');
async function ptProgIn(m) {
  toast(T('Ouverture…', 'Opening…')); let d = null; try { d = await ptProgGet(m); } catch (e) { toast(ptErr(e)); return; } if (!d) { toast(T('Programme introuvable : demande-lui de le renvoyer', 'Program not found: ask them to send it again')); return; } const c = ptC(); if (!c) return;
  const old = (c.pg || []).find(x => x.id === m.pg.id), D = ptDaysTx(m, d); ptPI = {m, d};
  modal(`${shHead(esc(m.n), old ? T(`${esc(c.n)} l’a modifié`, `${esc(c.n)} changed it`) : esc(T(`De ${c.n}`, `From ${c.n}`)))}<div class="sbd">${m.x ? `<p class="ptx" style="margin:0 0 12px">${ptLink(m.x)}</p>` : ''}${d.items.map(r => `<div class="preview"><b>${esc(r.name)}</b><br><span class="small muted">${r.exercises.map(e => `${esc(exerciseLabel(e.name))} : ${+e.sets || 0} × ${esc(e.reps)}`).join('<br>')}</span></div>`).join('')}${d.st.map(r => `<div class="preview"><b>${esc(ptStN(r))}</b> <span class="small muted">${T('Étirements', 'Stretching')}</span><br><span class="small muted">${r.items.map(it => `${esc(stName(it))} : ${stVolTxt(it)}`).join('<br>')}</span></div>`).join('')}
    ${D ? `<h4 class="pth">${T('Jours proposés', 'Suggested days')}</h4>${D}<label class="ptck"><input type="checkbox" id="ptpiD" ${!old || old.dy ? 'checked' : ''}><span>${m.kd !== 'r' ? T('Mettre ces jours dans mon horaire. Il remplace mon horaire actuel.', 'Use these days as my schedule. It replaces my current one.') : T('Mettre ces jours dans mon horaire.', 'Add these days to my schedule.')}</span></label>` : ''}
    <label class="ptck"><input type="checkbox" id="ptpiA" ${old && old.auto ? 'checked' : ''}><span>${T(`Appliquer automatiquement les prochains changements de ${esc(c.n)} à ce programme.`, `Automatically apply ${esc(c.n)}’s future changes to this program.`)}</span></label>${old ? `<p class="small muted">${T('Tes séances déjà faites restent. Ce que tu as changé toi-même dans ces routines sera remplacé.', 'Your finished workouts stay. Anything you changed yourself in these routines will be replaced.')}</p>` : ''}</div>
    <div class="sft"><button class="btn primary block" data-act="pt-pi-ok">${old ? T('Mettre à jour', 'Update') : T('Ajouter à mon appli', 'Add to my app')}</button></div>`, {fs: true, id: 'ptpi', onclose: () => { ptPI = null; }});
}
/* Une charge écrite dans l'unité u, dans la mienne (arrondie à 2,5 lb ou 0,5 kg) */
function ptCv(w, u) { if (w === '' || w == null || !u || u === U()) return w; const s = U() === 'kg' ? .5 : 2.5; return Math.round(w * (u === 'kg' ? KG : 1 / KG) / s) * s; }
/* Un exercice de l'entraîneur chez moi : charges dans mon unité ; ses charges passent devant ma dernière séance seulement s'il les a changées ; sa consigne (« Alex : … ») se met devant ma note, et remplace seulement sa consigne d'avant */
function ptExIn(e, r, u, on, nt, phs) {
  const k = exerciseKey(e.name), cv = w => ptCv(w, u), N = exNotes(), mine = exercisePreference(N, e.name) || '', sg = x => JSON.stringify([x.weight ?? '', (x.sl || []).map(s => s.w ?? '')]);
  if (nt[k] == null) { const own = (on[k] ? mine.split(on[k]).join('') : mine).replace(/^ · | · $/g, '').trim(), l = e.note ? `${(ptC() || {}).n || T('Entraîneur', 'Coach')} : ${e.note}` : ''; if (l || on[k]) N[k] = [l, own].filter(Boolean).join(' · '); if (l) nt[k] = l; } e = {...e}; delete e.note;
  const o = shExIn(e, phs); if (o.weight != null) o.weight = cv(o.weight); if (o.sl) o.sl = o.sl.map(s => ({...s, w: cv(s.w)})); if (sg(o).replace(/[^1-9]/g, '')) { const p = r && r.exercises.find(x => exerciseKey(x.name) === k); if (!p || sg(p) !== sg(o)) o.wAt = new Date().toISOString(); else if (p.wAt) o.wAt = p.wAt; } return o;
}
/* Ses étirements : même principe, dans « Mes routines » d'Étirements et son horaire (S.plan.st) */
function ptStPut(m, L, om, dy, phs) {
  const map = {}, add = []; S.stretches = S.stretches || []; if (!L.length && !Object.keys(om).length) return map;
  L.forEach((it, i) => { const k = m.pg.si[i], o = {...it, items: it.items.map(x => { const y = {...x}; if (y.ph) { phs.push([stName(y), y.ph]); delete y.ph; } return y; })}, j = S.stretches.findIndex(x => x.id === om[k]); o.id = j >= 0 ? om[k] : 's' + uid(); if (j >= 0) S.stretches[j] = o; else S.stretches.push(o); add.push(o); map[k] = o.id; });
  const gone = Object.entries(om).filter(([k]) => !map[k]).map(([, id]) => id); S.stretches = S.stretches.filter(x => !gone.includes(x.id)); const has = (m.pg.sd || []).some(q => q >= 0);
  if (gone.length || (dy && has)) { const p = plOf('st'); p.week = p.week.map(x => gone.includes(x) ? '' : x); p.order = (p.order || []).filter(x => !gone.includes(x)); if (dy && has) { p.cyc = false; p.week = m.pg.sd.map(q => q >= 0 && m.pg.si[q] ? map[m.pg.si[q]] : ''); } }
  setTimeout(() => add.forEach(rt => { try { stWgFill(rt); } catch (e) {} }), 400); return map;
}
/* Pose le programme : les routines déjà reçues sont remplacées sur place, les nouvelles ajoutées, celles que l'entraîneur a retirées partent */
function ptProgPut(m, d, dy, auto) {
  const c = ptC(); if (!c) return; c.pg = c.pg || []; const old = c.pg.find(x => x.id === m.pg.id) || {}, om = old.m || {}, map = {}, nt = {}, phs = [], first = Object.values(om).map(id => S.routines.find(r => r.id === id)).find(Boolean), f = (first && first.folder) || (m.kd === 'f' ? m.n : T(`De ${c.n}`, `From ${c.n}`)).slice(0, 60) || DEF_FOLDER;
  if (d.items.length && !S.folders.includes(f)) S.folders.push(f);
  d.items.forEach((it, i) => { const k = m.pg.ids[i]; let r = S.routines.find(x => x.id === om[k]); const ex = it.exercises.map(e => ptExIn(e, r, m.pg.u, old.nt || {}, nt, phs)); if (r) { r.name = it.name; r.exercises = ex; } else { r = {id: uid(), name: it.name, folder: f, exercises: ex}; S.routines.push(r); } map[k] = r.id; });
  const gone = Object.entries(om).filter(([k]) => !map[k]).map(([, id]) => id), mine = new Set([...Object.values(map), ...gone]);
  if (gone.length) { S.routines = S.routines.filter(r => !gone.includes(r.id)); S.schedule = (S.schedule || []).map(x => gone.includes(x) ? '' : x); if (S.cycle && S.cycle.order) S.cycle.order = S.cycle.order.filter(x => !gone.includes(x)); }
  if (dy && m.pg.d.some(q => q >= 0)) { if (S.cycle) S.cycle.on = false; const q = m.pg.d.map(j => j >= 0 && m.pg.ids[j] ? map[m.pg.ids[j]] : ''), s = Array.from({length: 7}, (_, i) => (S.schedule || [])[i] || ''); S.schedule = m.kd === 'f' ? q.map(x => x || 'rest') : s.map((x, i) => q[i] || (mine.has(x) ? '' : x)); }
  const ms = ptStPut(m, d.st || [], old.ms || {}, dy, phs);
  c.pg = [...c.pg.filter(x => x.id !== m.pg.id), {id: m.pg.id, v: m.pg.v, n: m.n, w: m.pg.w, s: m.pg.s, auto: auto ? 1 : 0, dy: dy ? 1 : 0, m: map, ms, nt}].slice(-6); save(); ptAckSet(m.id, 'ok'); if (phs.length) shImpPh(phs).then(() => save()).catch(() => {});
}
/* Mise à jour toute seule, si le client l'a choisi. Jamais pendant une séance */
async function ptAuto() {
  if (ptAutoB || S.active || !ptC()) return; ptAutoB = true;
  try { for (const m of ptMs.slice()) { const c = ptC(), p = c && m.pg && !ptAck(m.id) && (c.pg || []).find(x => x.id === m.pg.id && x.auto && x.v < m.pg.v); if (!p) continue; const d = await ptProgGet(m); if (!d || S.active || ptC() !== c) continue; ptProgPut(m, d, p.dy, 1); notifAdd({type: 'pt', key: 'ptu:' + m.id, name: c.n, txt: T(`${c.n} a mis à jour « ${m.n} »`, `${c.n} updated “${m.n}”`)}); toast(T(`${c.n} a mis à jour « ${m.n} »`, `${c.n} updated “${m.n}”`)); if (!modals.length && !ptTyping()) render(); } } catch (e) {} ptAutoB = false;
}
function ptPgCard(c) {
  const L = (c.pg || []).filter(p => ptLeft(p) > -7); if (!L.length) return '';
  return `<div class="card"><h3 style="margin:0">${T('Mon programme', 'My program')}</h3>${L.map(p => `<div class="ptgoal"><div class="row between small"><b>${esc(p.n)}</b><span>${ptPgTx(p)}</span></div>${p.w ? `<div class="goal"><div style="width:${Math.min(100, Math.round(Math.max(1, ptWeekNo(p)) / p.w * 100))}%"></div></div>` : ''}<label class="ptck" style="margin-top:8px"><input type="checkbox" data-ptauto="${p.id}" ${p.auto ? 'checked' : ''}><span>${T(`Appliquer ses changements automatiquement`, `Apply their changes automatically`)}</span></label></div>`).join('')}</div>`;
}

/* ---------- Rendez-vous : message « d » {rv, at, off} ; le même rv remplace l'ancien ---------- */
const ptAt = ms => { const d = new Date(ms); return `${d.toLocaleDateString(LOC(), {weekday: 'long', day: 'numeric', month: 'long'})}, ${d.toLocaleTimeString(LOC(), {hour: '2-digit', minute: '2-digit'})}`; };
const ptRvOn = L => (L || []).filter(x => x.at > Date.now() - 2 * 3600e3).sort((a, b) => a.at - b.at);
function ptRvOpen(u) {
  const x = ptCli(u); if (!x) return; ptTo = {u}; const t = ptShift(dkey(new Date()), 1);
  modal(`${shHead(T('Proposer un rendez-vous', 'Suggest an appointment'), esc(T(`À ${x.n}`, `To ${x.n}`)))}<div class="sbd"><div class="grid2"><div><label for="ptrd">${T('Jour', 'Day')}</label><input id="ptrd" type="date" value="${t}" min="${dkey(new Date())}"></div><div><label for="ptrh">${T('Heure', 'Time')}</label><input id="ptrh" type="time" value="17:00"></div></div><label for="ptrl">${T('Lieu ou message (facultatif)', 'Place or message (optional)')}</label><input id="ptrl" maxlength="300" placeholder="${T('Au gym, en vidéo…', 'At the gym, by video…')}"></div><div class="sft"><button class="btn primary block" data-act="pt-rv-ok">${T('Envoyer', 'Send')}</button></div>`, {id: 'ptrv'});
}
async function ptRvSend(b) {
  const d = ($('#ptrd') || {}).value, h = ($('#ptrh') || {}).value, at = +new Date(`${d}T${h}`), to = ptTo; if (!to) return; if (!isFinite(at) || at < Date.now() || at > Date.now() + 400 * 864e5) { toast(T('Choisis un moment à venir', 'Choose a time in the future')); return; }
  b.disabled = true; const rv = uid().replace(/[^a-z0-9]/gi, '').slice(0, 20), id = await ptSend(to.u, {k: 'd', rv, at, x: String(($('#ptrl') || {}).value || '').trim().slice(0, 300)}); b.disabled = false; if (!id) return;
  const p = ptP(); if (p && !PTD.demo) { p.rv = [...ptRvOn(p.rv), {id: rv, u: to.u, at, mid: id}].slice(-40); save(); try { remindSync(); } catch (e) {} } closeModal(); render(); if (!PTD.demo) toast(T('Rendez-vous proposé', 'Appointment suggested'));
}
async function ptRvOff(id) { const p = ptP(), r = p && (p.rv || []).find(x => x.id === id); if (!r) return; if (!(await askConfirm(T('Annuler ce rendez-vous? Ton client sera prévenu.', 'Cancel this appointment? Your client will be notified.'), T('Annuler le rendez-vous', 'Cancel appointment'), true))) return; if (ptCli(r.u) && !(await ptSend(r.u, {k: 'd', rv: r.id, at: r.at, off: 1, x: ''}))) return; p.rv = p.rv.filter(x => x.id !== id); save(); try { remindSync(); } catch (e) {} render(); }
/* Les prochains rendez-vous de l'entraîneur (u = un seul client) */
function ptRvP(u) {
  const L = ptRvOn((ptP() || {}).rv).filter(x => ptCli(x.u) && (!u || x.u === u)); if (!L.length || PTD.demo) return '';
  return `<div class="card"><h3 style="margin:0 0 4px">${T('Rendez-vous à venir', 'Upcoming appointments')}</h3>${L.map(r => { const c = ptCli(r.u), a = ((c.o || {}).a || {})[r.mid]; return `<div class="ptpg"><div style="flex:1;min-width:0"><b>${esc(ptAt(r.at).replace(/^./, z => z.toUpperCase()))}</b><small class="muted">${u ? '' : esc(c.n) + ' · '}${a === 'ok' ? T('accepté', 'accepted') : a === 'no' ? T('refusé', 'declined') : T('en attente de sa réponse', 'waiting for a reply')}</small></div><button class="btn sm ghost" data-act="pt-rv-x" data-id="${r.id}" aria-label="${T('Annuler', 'Cancel')}">${ic('x', 16)}</button></div>`; }).join('')}</div>`;
}
/* Le client a reçu une annulation : on l'enlève de ses rappels */
function ptRvClean() { const c = ptC(); if (!c || !(c.rv || []).length) return; const off = new Set(ptMs.filter(m => m.k === 'd' && m.off).map(m => m.rv)), n = c.rv.filter(x => !off.has(x.id) && x.at > Date.now() - 864e5); if (n.length !== c.rv.length) { c.rv = n; save(); try { remindSync(); } catch (e) {} } }
/* Rappel le jour même (liste « co » des rappels de l'appli, déjà lue appli fermée). Jamais le nom d'un client */
function ptRemind() {
  const O = [], c = ptC(), p = ptP(), h = ms => new Date(ms).toLocaleTimeString(LOC(), {hour: '2-digit', minute: '2-digit'}), add = (r, w) => O.push({id: 'ptd' + r.id, d: dkey(new Date(r.at)), t: T('Rendez-vous aujourd’hui', 'Appointment today'), b: T(`À ${h(r.at)}${w}`, `At ${h(r.at)}${w}`)});
  if (c && !c.stop) ptRvOn(c.rv).forEach(r => add(r, T(` avec ${c.n}`, ` with ${c.n}`))); if (p) ptRvOn(p.rv).forEach(r => { const x = ptCli(r.u); if (x && ((x.o || {}).a || {})[r.mid] === 'no') return; add(r, T(' avec un client', ' with a client')); }); return O;
}
document.addEventListener('change', e => { const t = e.target; if (!t || !t.dataset) return; if (t.dataset.ptauto) { const p = ((ptC() || {}).pg || []).find(x => x.id === t.dataset.ptauto); if (p) { p.auto = t.checked ? 1 : 0; save(); if (p.auto) ptAuto(); } } });
