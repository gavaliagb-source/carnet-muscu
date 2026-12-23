/* ===================== Entraîneur et clients : programmes suivis et rendez-vous =====================
   Programme : un message « r » avec pg = {id, v, d: routine de chaque jour (−1 = aucune), w: semaines (0 = sans fin), s: début, ids: routines de l'entraîneur}. Le même id avec v + 1 = une mise à jour : elle remplace l'ancien message.
   Entraîneur : S.pt.p.pg = [{id, k, src, n, v, h, d, w, s, to}] (h = empreinte de ce qui a été envoyé : si la routine a changé depuis, l'écran propose la mise à jour).
   Client : S.pt.c.pg = [{id, v, n, w, s, auto, dy, m: {routine de l'entraîneur: ma routine}}]. Rien ne change sans son accord, sauf s'il a coché « tout seul ». */
const PT_PGN = 40, PT_SPREAD = {1: [0], 2: [0, 3], 3: [0, 2, 4], 4: [0, 1, 3, 4], 5: [0, 1, 2, 3, 4], 6: [0, 1, 2, 3, 4, 5], 7: [0, 1, 2, 3, 4, 5, 6]};
let ptPO = null, ptPI = null, ptAutoB = false;
const PT_RID = /^[\w.-]{1,40}$/;
function ptPgIn(v) {
  v = ptObj(v); const o = {id: /^[a-z0-9]{4,24}$/i.test(v.id) ? String(v.id) : '', v: sInt(v.v, 1, 1, 9999), d: ptArr(v.d, 7).map(x => sInt(x, -1, -1, 13)), w: sInt(v.w, 0, 0, 52), s: ptKey(v.s), ids: ptArr(v.ids, 14).map(x => PT_RID.test(x) ? String(x) : '')};
  return o.id && o.s && o.d.length === 7 && o.ids.length && o.ids.every(Boolean) ? o : null;
}
const ptItems = (k, src) => (k === 'r' ? S.routines.filter(r => r.id === src) : S.routines.filter(r => (r.folder || DEF_FOLDER) === src)).filter(r => r.exercises.length).slice(0, 14);
const ptPHash = I => strHash(JSON.stringify(I.map(r => [r.id, shMedia(cleanRoutine(r))])));
const ptWeekNo = p => Math.floor(ptGap(ptWk(p.s), dkey(new Date())) / 7) + 1;
const ptLeft = p => p.w ? ptGap(dkey(new Date()), ptShift(ptWk(p.s), p.w * 7)) : 999;
const ptPgTx = p => { const n = Math.max(1, ptWeekNo(p)); return p.w ? n > p.w ? T('terminé', 'finished') : T(`semaine ${n} sur ${p.w}`, `week ${n} of ${p.w}`) : T(`semaine ${n}`, `week ${n}`); };
const ptMyPg = () => ((ptP() || {}).pg || []);

/* ---------- Entraîneur : envoyer, modifier ---------- */
function ptProgOpen(o) {
  const I = ptItems(o.k, o.id); if (!I.length) { toast(T('Cette routine n’existe plus', 'This routine no longer exists')); return; } const P = o.pid ? ptMyPg().find(x => x.id === o.pid) : null, x = String(($('#ptrx') || {}).value || '').slice(0, 300);
  let d = Array(7).fill(-1); if (P) { const at = new Map(I.map((r, i) => [r.id, i])); d = P.d.map(q => at.has((P.ids || [])[q]) ? at.get(P.ids[q]) : -1); } else if (o.k === 'f' && PT_SPREAD[I.length]) PT_SPREAD[I.length].forEach((j, i) => { d[j] = i; });
  ptPO = {k: o.k, id: o.id, pid: o.pid || '', to: new Set(P ? P.to : [o.u]), d, w: P ? P.w : 0, x}; closeAll(); ptProgDraw();
}
function ptProgDraw() {
  const o = ptPO; if (!o) return; const I = ptItems(o.k, o.id), C = (PTD.L || []).slice().sort((a, b) => a.n.localeCompare(b.n)), old = document.getElementById('ptpo'), W = [0, 4, 6, 8, 12];
  const html = `<h4 class="pth" style="margin-top:0">${T('Pour qui?', 'For who?')}</h4><div class="chips">${C.map(c => `<button class="chip${o.to.has(c.u) ? ' on' : ''}" aria-pressed="${o.to.has(c.u)}" data-act="pt-po-u" data-u="${esc(c.u)}">${esc(c.n)}</button>`).join('')}</div>
    <h4 class="pth">${T('Quels jours?', 'Which days?')}</h4>${o.k === 'r' ? `<div class="ptcir">${days().map((n, i) => `<button class="${o.d[i] >= 0 ? 'on' : ''}" aria-pressed="${o.d[i] >= 0}" aria-label="${n}" data-act="pt-po-d" data-v="${i}">${n.slice(0, 2)}</button>`).join('')}</div>` : `<div class="ptdays">${days().map((n, i) => `<label for="ptpd${i}">${n}</label><select id="ptpd${i}" data-ptd="${i}"><option value="-1">${T('Repos', 'Rest')}</option>${I.map((r, j) => `<option value="${j}" ${o.d[i] === j ? 'selected' : ''}>${esc(r.name)}</option>`).join('')}</select>`).join('')}</div>`}<p class="small muted" style="margin:6px 0 0">${T('Facultatif. Ton client décide s’il les met dans son horaire.', 'Optional. Your client decides whether to add them to their schedule.')}</p>
    <h4 class="pth">${T('Pendant combien de temps?', 'For how long?')}</h4><div class="chips">${W.map(w => `<button class="chip${o.w === w ? ' on' : ''}" aria-pressed="${o.w === w}" data-act="pt-po-w" data-v="${w}">${w ? T(`${w} semaines`, `${w} weeks`) : T('Sans fin', 'No end')}</button>`).join('')}</div>
    <label for="ptpx">${T('Un mot avec (facultatif)', 'Add a note (optional)')}</label><input id="ptpx" maxlength="300" value="${esc(o.x)}" placeholder="${T('ex. Monte doucement les charges', 'e.g. Add weight slowly')}">
    <button class="btn block" data-act="pt-sheet" style="margin-top:14px">${ic('printer', 16)} ${T('Imprimer la feuille à remplir', 'Print the fill-in sheet')}</button>`;
  if (old) { const b = old.querySelector('.sbd'), y = b.scrollTop; b.innerHTML = html; b.scrollTop = y; try { iconize(b); } catch (e) {} }
  else modal(`${shHead(esc(o.k === 'f' ? o.id : I[0].name), o.pid ? T('Mise à jour', 'Update') : T('Programme pour tes clients', 'Program for your clients'))}<div class="sbd">${html}</div><div class="sft"><button class="btn primary block" data-act="pt-po-ok">${ic('send', 16)} ${o.pid ? T('Envoyer la mise à jour', 'Send the update') : T('Envoyer', 'Send')}</button></div>`, {fs: true, id: 'ptpo', onclose: () => { ptPO = null; }});
}
async function ptProgSend(b) {
  const o = ptPO; if (!o || o.busy) return; o.x = String(($('#ptpx') || {}).value || '').trim().slice(0, 300); const I = ptItems(o.k, o.id), to = [...o.to]; if (!to.length) { toast(T('Choisis au moins un client', 'Choose at least one client')); return; } if (!I.length) return;
  o.busy = 1; b.disabled = true; const n = (o.k === 'f' ? o.id : I[0].name).slice(0, 60), P = ptMyPg().find(x => x.id === o.pid), ids = I.map(r => String(r.id)), pg = {id: P ? P.id : uid().replace(/[^a-z0-9]/gi, '').slice(0, 20), v: P ? P.v + 1 : 1, d: o.d, w: o.w, s: P && P.w === o.w ? P.s : dkey(new Date()), ids}; let sid = 'Exemple1', done = [], off = false;
  try {
    if (!PTD.demo) { const u = await ptNeedUser(); if (!u) return; toast(T('Préparation…', 'Preparing…')); try { sid = await sharePack(o.k, I.map(cleanRoutine), o.k === 'f' ? o.id : '', u); } catch (e) { toast(ptErr(e)); return; } }
    for (const u of to) if (await ptSend(u, {k: 'r', kd: o.k, sid, n, x: o.x, ...(ids.every(x => PT_RID.test(x)) ? {pg} : {})})) done.push(u); else if (!navigator.onLine) { off = true; break; }
  } finally { o.busy = 0; b.disabled = false; }
  if (!done.length) return; const p = ptP();
  /* un envoi raté : la personne reste dans la liste de l'ancienne version et l'empreinte ne change pas, pour que « mise à jour » reste proposée */
  if (p && !PTD.demo) { const part = done.length < to.length, keep = to.filter(u => done.includes(u) || (P && P.to.includes(u) && ptCli(u))); p.pg = [...(p.pg || []).filter(x => x.id !== pg.id), {id: pg.id, k: o.k, src: o.id, n, v: pg.v, h: part && P ? '' : ptPHash(I), d: o.d, w: o.w, s: pg.s, ids, to: keep}].slice(-PT_PGN); save(); }
  closeAll(); render(); if (!PTD.demo) toast(done.length < to.length ? T(`Envoyé à ${done.length} client${done.length > 1 ? 's' : ''} sur ${to.length}${off ? ' : connexion coupée' : ''}`, `Sent to ${done.length} of ${to.length} clients${off ? ': connection lost' : ''}`) : T(`Envoyé à ${done.length} client${done.length > 1 ? 's' : ''}`, `Sent to ${done.length} client${done.length > 1 ? 's' : ''}`));
}
/* « Mes programmes » dans la liste des clients : ce qui a changé depuis l'envoi passe en premier */
function ptProgs() {
  const L = ptMyPg().filter(x => x.to.length).map(x => { const I = ptItems(x.k, x.src); return {x, gone: !I.length, ch: I.length && ptPHash(I) !== x.h}; }).sort((a, b) => (b.ch ? 1 : 0) - (a.ch ? 1 : 0)); if (!L.length || PTD.demo) return '';
  return `<div class="card"><h3 style="margin:0 0 4px">${T('Mes programmes envoyés', 'Programs I sent')}</h3>${L.map(({x, gone, ch}) => `<div class="ptpg"><div style="flex:1;min-width:0"><b>${esc(x.n)}</b><small class="muted">${T(`${x.to.length} client${x.to.length > 1 ? 's' : ''}`, `${x.to.length} client${x.to.length > 1 ? 's' : ''}`)} · ${ptPgTx(x)}</small>${ch ? `<small style="color:var(--warm)">${T('Tu l’as modifié depuis l’envoi', 'You changed it since sending')}</small>` : gone ? `<small class="muted">${T('Effacé de tes routines', 'Deleted from your routines')}</small>` : ''}</div>${gone ? '' : `<button class="btn sm${ch ? ' primary' : ''}" data-act="pt-pg" data-id="${x.id}">${ch ? T('Mettre à jour', 'Update') : T('Ouvrir', 'Open')}</button>`}<button class="btn sm ghost" data-act="pt-pg-x" data-id="${x.id}" aria-label="${T('Arrêter de suivre', 'Stop tracking')}">${ic('x', 16)}</button></div>`).join('')}</div>`;
}

/* ---------- Client : recevoir ---------- */
async function ptProgGet(m) { const d = await ptRace(shareGet(m.sid)); if (!d || typeof d.z !== 'string') return null; const o = cleanShare(await unpackShare(d.z)); return o && ['r', 'f'].includes(o.k) && o.items.length === m.pg.ids.length ? o : null; }
const ptDaysTx = (m, d) => m.pg.d.map((q, i) => q >= 0 && d.items[q] ? `<div class="row between small" style="padding:3px 0"><span>${days()[i]}</span><b>${esc(d.items[q].name)}</b></div>` : '').join('');
async function ptProgIn(m) {
  toast(T('Ouverture…', 'Opening…')); let d = null; try { d = await ptProgGet(m); } catch (e) { toast(ptErr(e)); return; } if (!d) { toast(T('Programme introuvable : demande-lui de le renvoyer', 'Program not found: ask them to send it again')); return; } const c = ptC(); if (!c) return;
  const old = (c.pg || []).find(x => x.id === m.pg.id), D = ptDaysTx(m, d); ptPI = {m, d};
  modal(`${shHead(esc(m.n), old ? T(`${esc(c.n)} l’a modifié`, `${esc(c.n)} changed it`) : esc(T(`De ${c.n}`, `From ${c.n}`)))}<div class="sbd">${m.x ? `<p class="ptx" style="margin:0 0 12px">${ptLink(m.x)}</p>` : ''}${d.items.map(r => `<div class="preview"><b>${esc(r.name)}</b><br><span class="small muted">${r.exercises.map(e => `${esc(exerciseLabel(e.name))} : ${+e.sets || 0} × ${esc(e.reps)}`).join('<br>')}</span></div>`).join('')}
    ${D ? `<h4 class="pth">${T('Jours proposés', 'Suggested days')}</h4>${D}<label class="ptck"><input type="checkbox" id="ptpiD" ${!old || old.dy ? 'checked' : ''}><span>${m.kd === 'f' ? T('Mettre ces jours dans mon horaire. Il remplace mon horaire actuel.', 'Use these days as my schedule. It replaces my current one.') : T('Mettre ces jours dans mon horaire.', 'Add these days to my schedule.')}</span></label>` : ''}
    <label class="ptck"><input type="checkbox" id="ptpiA" ${old && old.auto ? 'checked' : ''}><span>${T(`Appliquer tout seul les prochains changements de ${esc(c.n)} à ce programme.`, `Automatically apply ${esc(c.n)}’s future changes to this program.`)}</span></label>${old ? `<p class="small muted">${T('Tes séances déjà faites restent. Ce que tu as changé toi-même dans ces routines sera remplacé.', 'Your finished workouts stay. Anything you changed yourself in these routines will be replaced.')}</p>` : ''}</div>
    <div class="sft"><button class="btn primary block" data-act="pt-pi-ok">${old ? T('Mettre à jour', 'Update') : T('Ajouter à mon appli', 'Add to my app')}</button></div>`, {fs: true, id: 'ptpi', onclose: () => { ptPI = null; }});
}
/* Pose le programme : les routines déjà reçues sont remplacées sur place, les nouvelles ajoutées, celles que l'entraîneur a retirées partent */
function ptProgPut(m, d, dy, auto) {
  const c = ptC(); if (!c) return; c.pg = c.pg || []; const old = c.pg.find(x => x.id === m.pg.id) || {}, om = old.m || {}, map = {}, phs = [], first = Object.values(om).map(id => S.routines.find(r => r.id === id)).find(Boolean), f = (first && first.folder) || (m.kd === 'f' ? m.n : T(`De ${c.n}`, `From ${c.n}`)).slice(0, 60) || DEF_FOLDER;
  if (!S.folders.includes(f)) S.folders.push(f);
  d.items.forEach((it, i) => { const k = m.pg.ids[i], ex = it.exercises.map(e => shExIn(e, phs)); let r = S.routines.find(x => x.id === om[k]); if (r) { r.name = it.name; r.exercises = ex; } else { r = {id: uid(), name: it.name, folder: f, exercises: ex}; S.routines.push(r); } map[k] = r.id; });
  const gone = Object.entries(om).filter(([k]) => !map[k]).map(([, id]) => id), mine = new Set([...Object.values(map), ...gone]);
  if (gone.length) { S.routines = S.routines.filter(r => !gone.includes(r.id)); S.schedule = (S.schedule || []).map(x => gone.includes(x) ? '' : x); if (S.cycle && S.cycle.order) S.cycle.order = S.cycle.order.filter(x => !gone.includes(x)); }
  if (dy && m.pg.d.some(q => q >= 0)) { if (S.cycle) S.cycle.on = false; const q = m.pg.d.map(j => j >= 0 && m.pg.ids[j] ? map[m.pg.ids[j]] : ''), s = Array.from({length: 7}, (_, i) => (S.schedule || [])[i] || ''); S.schedule = m.kd === 'f' ? q.map(x => x || 'rest') : s.map((x, i) => q[i] || (mine.has(x) ? '' : x)); }
  c.pg = [...c.pg.filter(x => x.id !== m.pg.id), {id: m.pg.id, v: m.pg.v, n: m.n, w: m.pg.w, s: m.pg.s, auto: auto ? 1 : 0, dy: dy ? 1 : 0, m: map}].slice(-6); save(); ptAckSet(m.id, 'ok'); if (phs.length) shImpPh(phs).then(() => save()).catch(() => {});
}
/* Mise à jour toute seule, si le client l'a choisi. Jamais pendant une séance */
async function ptAuto() {
  if (ptAutoB || S.active || !ptC()) return; ptAutoB = true;
  try { for (const m of ptMs.slice()) { const c = ptC(), p = c && m.pg && !ptAck(m.id) && (c.pg || []).find(x => x.id === m.pg.id && x.auto && x.v < m.pg.v); if (!p) continue; const d = await ptProgGet(m); if (!d || S.active || ptC() !== c) continue; ptProgPut(m, d, p.dy, 1); notifAdd({type: 'pt', key: 'ptu:' + m.id, name: c.n, txt: T(`${c.n} a mis à jour « ${m.n} »`, `${c.n} updated “${m.n}”`)}); toast(T(`${c.n} a mis à jour « ${m.n} »`, `${c.n} updated “${m.n}”`)); if (!modals.length && !ptTyping()) render(); } } catch (e) {} ptAutoB = false;
}
function ptPgCard(c) {
  const L = (c.pg || []).filter(p => ptLeft(p) > -7); if (!L.length) return '';
  return `<div class="card"><h3 style="margin:0">${T('Mon programme', 'My program')}</h3>${L.map(p => `<div class="ptgoal"><div class="row between small"><b>${esc(p.n)}</b><span>${ptPgTx(p)}</span></div>${p.w ? `<div class="goal"><div style="width:${Math.min(100, Math.round(Math.max(1, ptWeekNo(p)) / p.w * 100))}%"></div></div>` : ''}<label class="ptck" style="margin-top:8px"><input type="checkbox" data-ptauto="${p.id}" ${p.auto ? 'checked' : ''}><span>${T(`Appliquer ses changements tout seul`, `Apply their changes automatically`)}</span></label></div>`).join('')}</div>`;
}

/* ---------- Rendez-vous : message « d » {rv, at, off} ; le même rv remplace l'ancien ---------- */
const ptAt = ms => { const d = new Date(ms); return `${d.toLocaleDateString(LOC(), {weekday: 'long', day: 'numeric', month: 'long'})}, ${d.toLocaleTimeString(LOC(), {hour: '2-digit', minute: '2-digit'})}`; };
const ptRvOn = L => (L || []).filter(x => x.at > Date.now() - 2 * 3600e3).sort((a, b) => a.at - b.at);
function ptRvOpen(u) {
  const x = ptCli(u); if (!x) return; ptTo = {u}; const t = ptShift(dkey(new Date()), 1);
  modal(`${shHead(T('Proposer un rendez-vous', 'Suggest an appointment'), esc(T(`À ${x.n}`, `To ${x.n}`)))}<div class="sbd"><div class="grid2"><div><label for="ptrd">${T('Jour', 'Day')}</label><input id="ptrd" type="date" value="${t}" min="${dkey(new Date())}"></div><div><label for="ptrh">${T('Heure', 'Time')}</label><input id="ptrh" type="time" value="17:00"></div></div><label for="ptrl">${T('Où, ou un mot (facultatif)', 'Where, or a note (optional)')}</label><input id="ptrl" maxlength="300" placeholder="${T('Au gym, en vidéo…', 'At the gym, by video…')}"></div><div class="sft"><button class="btn primary block" data-act="pt-rv-ok">${T('Envoyer', 'Send')}</button></div>`, {id: 'ptrv'});
}
async function ptRvSend(b) {
  const d = ($('#ptrd') || {}).value, h = ($('#ptrh') || {}).value, at = +new Date(`${d}T${h}`), to = ptTo; if (!to) return; if (!isFinite(at) || at < Date.now() || at > Date.now() + 400 * 864e5) { toast(T('Choisis un moment à venir', 'Choose a time in the future')); return; }
  b.disabled = true; const rv = uid().replace(/[^a-z0-9]/gi, '').slice(0, 20), id = await ptSend(to.u, {k: 'd', rv, at, x: String(($('#ptrl') || {}).value || '').trim().slice(0, 300)}); b.disabled = false; if (!id) return;
  const p = ptP(); if (p && !PTD.demo) { p.rv = [...ptRvOn(p.rv), {id: rv, u: to.u, at, mid: id}].slice(-40); save(); try { remindSync(); } catch (e) {} } closeModal(); render(); if (!PTD.demo) toast(T('Rendez-vous proposé', 'Appointment suggested'));
}
async function ptRvOff(id) { const p = ptP(), r = p && (p.rv || []).find(x => x.id === id); if (!r) return; if (!(await askConfirm(T('Annuler ce rendez-vous? Ton client sera prévenu.', 'Cancel this appointment? Your client will be told.'), T('Annuler le rendez-vous', 'Cancel appointment'), true))) return; if (ptCli(r.u) && !(await ptSend(r.u, {k: 'd', rv: r.id, at: r.at, off: 1, x: ''}))) return; p.rv = p.rv.filter(x => x.id !== id); save(); try { remindSync(); } catch (e) {} render(); }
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
document.addEventListener('change', e => { const t = e.target; if (!t || !t.dataset) return; if (t.dataset.ptd != null && ptPO) ptPO.d[+t.dataset.ptd] = +t.value; else if (t.dataset.ptauto) { const p = ((ptC() || {}).pg || []).find(x => x.id === t.dataset.ptauto); if (p) { p.auto = t.checked ? 1 : 0; save(); if (p.auto) ptAuto(); } } });
