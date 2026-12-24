/* ===================== Entraîneur : le programme de CHAQUE client (vue ptprog, u = client, ou _m = mes modèles) =====================
   Les routines d'un client ne sont jamais mêlées à celles de l'entraîneur (S.routines) : elles sont dans private/{moi}/ptr/{client}, un document par client, lu quand on ouvre son programme.
   Forme : {n: nom, L: [{id, name, exercises}], d: [id de la routine de chaque jour, '' = repos], w: semaines (0 = sans fin), x: mot, st: [étirements {id, n, items}], sd: [id de ceux de chaque jour], u: unité des charges}. En mémoire dans PTR ; copie en attente dans le téléphone (rl-ptr:…) tant que ce n'est pas enregistré en ligne.
   L'éditeur est celui de l'appli (page-routine.js) avec rdraft.cl = client : ni dossier, ni notes, ni charges de l'entraîneur. */
const PTR = {}, PT_MOD = '_m', PT_RMAX = 14, ptNew = () => ({n: '', L: [], d: Array(7).fill(''), w: 0, x: '', st: [], sd: Array(7).fill(''), u: U()}), ptRKey = u => 'rl-ptr:' + ((fbMe() || {}).uid || '') + ':' + u;
const ptNm = u => u === PT_MOD ? T('Mes modèles', 'My templates') : (ptCli(u) || {}).n || '';
function ptCrIn(v) {
  v = ptObj(v); const L = sArr(v.L, PT_RMAX).map(r => ({id: PT_RID.test(r.id) ? String(r.id) : uid(), name: sStr(r.name, 80).trim() || 'Routine', exercises: sArr(r.exercises, 80).map(cleanEx).filter(Boolean).map(e => ({...e, weight: ptCv(e.weight, v.u), ...(e.sl ? {sl: e.sl.map(s => ({...s, w: ptCv(s.w, v.u)}))} : {})}))})), I = new Set(L.map(r => r.id)), st = sArr(v.st, PT_RMAX).map(r => { const o = cleanStretch(r); return o ? {...o, id: PT_RID.test(r.id) ? String(r.id) : 's' + uid()} : null; }).filter(Boolean), J = new Set(st.map(r => r.id));
  return {n: sStr(v.n, 60), L, d: Array.from({length: 7}, (_, i) => I.has((v.d || [])[i]) ? v.d[i] : ''), w: sInt(v.w, 0, 0, 52), x: sStr(v.x, 300), st, sd: Array.from({length: 7}, (_, i) => J.has((v.sd || [])[i]) ? v.sd[i] : ''), u: U()};
}
const ptRDoc = (me, u) => fbDb().collection('private').doc(me).collection('ptr').doc(u);
function ptPend(u, v) { try { const k = ptRKey(u); if (v === undefined) return JSON.parse(localStorage.getItem(k) || 'null'); if (v) localStorage.setItem(k, JSON.stringify(v)); else localStorage.removeItem(k); } catch (e) {} return null; }
async function ptCrGet(u) {
  if (PTR[u]) return PTR[u]; if (PTD.demo) return PTR[u] = ptNew(); const me = await ptUser(); if (!me) throw new Error('auth'); const w = ptPend(u); if (w) { PTR[u] = ptCrIn(w); ptCrPut(u); return PTR[u]; }
  const d = await ptRace(ptRDoc(me.uid, u).get()); let v = null; try { v = d.exists ? JSON.parse(String((d.data() || {}).j || '')) : null; } catch (e) {} return PTR[u] || (PTR[u] = v ? ptCrIn(v) : ptNew());
}
/* Enregistre. Sans réseau : gardé dans le téléphone et renvoyé à la prochaine ouverture */
const ptPutT = {};
async function ptCrPut(u) {
  const o = PTR[u]; if (!o || PTD.demo) return; const j = JSON.stringify(o); ptPend(u, o); ptPutT[u] = j; const me = fbMe(); if (!me) return;
  try { await ptRace(ptRDoc(me.uid, u).set({j, ts: ptNow()})); if (ptPutT[u] === j) ptPend(u, null); } catch (e) {}
}
const ptCrT = {}; function ptCrSoon(u) { if (PTD.demo) return; clearTimeout(ptCrT[u]); ptPend(u, PTR[u]); ptCrT[u] = setTimeout(() => ptCrPut(u), 1200); }
function ptCrDrop(u) { delete PTR[u]; clearTimeout(ptCrT[u]); ptPend(u, null); const me = fbMe(); if (me && !PTD.demo) ptRDoc(me.uid, u).delete().catch(() => {}); }

/* ---------- L'écran ---------- */
function vPtProg() {
  const u = cur().u, m = u === PT_MOD, x = m ? null : ptCli(u); if (!m && !x) { if (ptP() && !PTD.L) { ptLoad().then(() => { if (cur().v === 'ptprog') render(); }); return `<div class="empty">${T('Chargement…', 'Loading…')}</div>`; } return `<div class="empty">${T('Ce client n’est plus dans ta liste.', 'This client is no longer in your list.')}</div>`; }
  if (PTR[u] && PTR[u].u !== U()) PTR[u] = ptCrIn(PTR[u]); /* l'unité a été changée dans Réglages */
  const o = PTR[u]; if (!o) { const p = cur(); if (!p.er) ptCrGet(u).catch(e => { p.er = 1; }).then(() => { if (cur() === p) render(); }); return p.er ? `<div class="empty">${T('Connexion trop lente ou coupée.', 'Connection too slow or lost.')}<br><button class="btn sm" data-act="pt-cr-re" style="margin-top:10px">${T('Réessayer', 'Try again')}</button></div>` : `<div class="empty">${T('Chargement…', 'Loading…')}</div>`; }
  const P = m ? null : ptMyPg().find(y => y.u === u), same = P && P.h === ptCrHash(o), ok = o.L.some(r => r.exercises.length) || o.st.length, W = [0, 4, 6, 8, 12], D = days();
  return `${m ? `<p class="small muted" style="margin:0 2px 12px">${T('Des routines prêtes à copier chez un client. Tu les adaptes ensuite pour lui : ton modèle ne change pas.', 'Routines ready to copy to a client. You then adapt them: your template doesn’t change.')}</p>` : `<div class="card"><div class="row" style="gap:12px">${ptAv(x.n)}<div style="flex:1;min-width:0"><b style="font-size:17px">${T('Programme de', 'Program for')} ${esc(x.n)}</b><div class="small muted">${P ? `${T('Envoyé', 'Sent')} · ${ptPgTx(P)}` : T('Pas encore envoyé', 'Not sent yet')}</div></div></div>${(x.o && x.o.h || []).length ? `<div class="ptals" style="margin-top:10px">${x.o.h.map(([z, v]) => `<span class="ptal l${v >= 2 ? 2 : 1}">${T('Douleur : ', 'Pain: ')}${esc(hurtZN(z).toLowerCase())}</span>`).join('')}</div>` : ''}
      <label for="ptcrn">${T('Nom du programme', 'Program name')}</label><input id="ptcrn" maxlength="60" value="${esc(o.n)}" placeholder="${esc(ptCrName(u, o))}"></div>`}
    ${o.L.map(r => `<div class="card ptro"><div class="row" style="gap:10px"><div style="flex:1;min-width:0"><b style="font-size:16.5px">${esc(r.name)}</b><div class="small muted">${T(`${r.exercises.length} exercice${r.exercises.length > 1 ? 's' : ''}`, `${r.exercises.length} exercise${r.exercises.length === 1 ? '' : 's'}`)}</div></div><button class="btn sm" data-act="pt-cr-ed" data-id="${esc(r.id)}">${ic('pencil', 15)} ${T('Modifier', 'Edit')}</button></div>
      ${r.exercises.length ? `<div class="small muted" style="margin-top:8px">${r.exercises.map(e => `${esc(exerciseLabel(e.name))} ${+e.sets || 0} × ${esc(e.reps)}`).join('<br>')}</div>` : ''}
      ${m ? '' : `<div class="ptcir ptj" role="group" aria-label="${T('Jours', 'Days')}">${D.map((n, i) => `<button class="${o.d[i] === r.id ? 'on' : ''}" aria-pressed="${o.d[i] === r.id}" aria-label="${n}" data-act="pt-cr-d" data-id="${esc(r.id)}" data-v="${i}">${n.slice(0, 2)}</button>`).join('')}</div>`}</div>`).join('')}
    ${o.st.map(r => `<div class="card ptro ptst2"><div class="row" style="gap:10px"><div style="flex:1;min-width:0"><b style="font-size:16.5px">${esc(ptStN(r))}</b><div class="small muted">${T('Étirements', 'Stretching')} · ${fmtMin(stDur(r))}</div></div><button class="btn sm" data-act="pt-st-ed" data-id="${esc(r.id)}">${ic('pencil', 15)} ${T('Modifier', 'Edit')}</button></div><div class="small muted" style="margin-top:8px">${r.items.map(it => `${esc(stName(it))}, ${stVolTxt(it)}`).join('<br>')}</div>
      ${m ? '' : `<div class="ptcir ptj" role="group" aria-label="${T('Jours', 'Days')}">${D.map((n, i) => `<button class="${o.sd[i] === r.id ? 'on' : ''}" aria-pressed="${o.sd[i] === r.id}" aria-label="${n}" data-act="pt-st-d" data-id="${esc(r.id)}" data-v="${i}">${n.slice(0, 2)}</button>`).join('')}</div>`}</div>`).join('')}
    ${o.L.length || o.st.length ? '' : `<div class="empty">${m ? T('Aucun modèle pour l’instant.', 'No templates yet.') : T(`Rien pour l’instant pour ${esc(x.n)}. Crée sa première routine, ou pars d’une copie.`, `Nothing yet for ${esc(x.n)}. Create a first routine, or start from a copy.`)}</div>`}
    <div class="grid2">${o.L.length < PT_RMAX ? `<button class="btn primary" data-act="pt-cr-new">${ic('dumbbell', 16)} ${T('Créer une routine', 'Create a routine')}</button>` : ''}${o.st.length < PT_RMAX ? `<button class="btn primary" data-act="pt-st-new">${ic('yoga', 16)} ${T('Créer des étirements', 'Create stretches')}</button>` : ''}</div><button class="btn block" data-act="pt-cr-cp" style="margin-top:8px">${ic('copy', 16)} ${T('Partir d’une copie', 'Start from a copy')}</button>
    ${m || !ok ? '' : `<div class="card" style="margin-top:14px"><h3 style="margin:0 0 8px">${T('Pendant combien de temps?', 'For how long?')}</h3><div class="chips" style="margin:0">${W.map(w => `<button class="chip${o.w === w ? ' on' : ''}" aria-pressed="${o.w === w}" data-act="pt-cr-w" data-v="${w}">${w ? T(`${w} semaines`, `${w} weeks`) : T('Sans fin', 'No end')}</button>`).join('')}</div><label for="ptcrx">${T('Un mot avec (facultatif)', 'Add a note (optional)')}</label><input id="ptcrx" maxlength="300" value="${esc(o.x)}" placeholder="${T('ex. Monte doucement les charges', 'e.g. Add weight slowly')}"></div>
    <button class="btn primary block" data-act="pt-cr-send" ${same ? 'disabled' : ''}>${same ? `${ic('check', 16)} ${T('Déjà envoyé, rien n’a changé', 'Already sent, nothing changed')}` : `${ic('send', 16)} ${P ? T('Envoyer la mise à jour', 'Send the update') : T(`Envoyer à ${esc(x.n)}`, `Send to ${esc(x.n)}`)}`}</button>
    <button class="btn block" data-act="pt-sheet" style="margin-top:8px">${ic('printer', 16)} ${T('Imprimer la feuille à remplir', 'Print the fill-in sheet')}</button>`}`;
}
const ptCrName = (u, o) => o.n.trim() || T(`Programme de ${ptNm(u).split(' ')[0]}`, `${ptNm(u).split(' ')[0]}’s program`).slice(0, 60);
const ptCrOk = o => o.L.filter(r => r.exercises.length);
const ptCrHash = o => strHash(JSON.stringify([o.n, o.d, o.w, ptCrOk(o), ...(o.st.length ? [o.st, o.sd] : [])]));

/* ---------- Créer, modifier (l'éditeur de l'appli) ---------- */
function ptCrEdit(u, id) {
  const o = PTR[u]; if (!o) return; const r = o.L.find(x => x.id === id);
  rdraft = {id: r ? r.id : null, cl: u, name: r ? r.name : '', folder: DEF_FOLDER, exercises: r ? r.exercises.map(e => ({...clone(e), sl: clone(setsOf(e))})) : []}; rdirty = false; go('redit');
}
/* Dernière fois que CE client a fait l'exercice, sous son nom dans l'éditeur */
function ptCrLast(name) {
  const x = rdraft && rdraft.cl && ptCli(rdraft.cl); if (!x || !x.o) return ''; const k = norm(exerciseLabel(name)), S1 = x.o.s.filter(s => s.e).sort((a, b) => b.k.localeCompare(a.k)); for (const s of S1) { const e = s.e.find(y => norm(y[0]) === k); if (e) return `<div class="ptlast">${T('Sa dernière fois', 'Last time')}, ${ptD(s.k)} : <b>${esc(e[1])}</b> ${x.o.u}</div>`; } return '';
}
function ptCrSave() {
  const d = rdraft, u = d.cl, o = PTR[u]; if (!o) return; if (!d.exercises.length) { toast(T('Ajoute au moins un exercice', 'Add at least one exercise')); return; }
  const ex = d.exercises.map(e => { const q = clone(e); q.sl = (q.sl || []).filter(Boolean); if (q.rest == null) delete q.rest; if (!q.note) delete q.note; delete q._w0; delete q.wAt; return syncSummary(q); }), r = o.L.find(y => y.id === d.id), name = d.name.trim().slice(0, 80) || T(`Routine ${o.L.length + 1}`, `Routine ${o.L.length + 1}`);
  if (r) { r.name = name; r.exercises = ex; } else o.L.push({id: uid(), name, exercises: ex}); rdirty = false; rdraft = null; ptCrPut(u); stack.pop(); if (cur().v !== 'ptprog') stack.push({v: 'ptprog', u}); render(); window.scrollTo(0, 0); toast(u === PT_MOD ? T('Modèle enregistré', 'Template saved') : T('Enregistré. Envoie-le quand tu es prêt.', 'Saved. Send it when you’re ready.'));
}
function ptCrDel() { const d = rdraft; if (!d || !d.cl) return; askConfirm(T('Supprimer cette routine? Elle partira chez ton client à la prochaine mise à jour.', 'Delete this routine? It will be removed for your client with the next update.'), T('Supprimer', 'Delete'), true).then(ok => { const o = PTR[d.cl]; if (!ok || !o || rdraft !== d) return; o.L = o.L.filter(r => r.id !== d.id); o.d = o.d.map(x => x === d.id ? '' : x); rdirty = false; rdraft = null; ptCrPut(d.cl); closeAll(); back(); }); }

/* Étirements : l'éditeur de l'appli (etirements/editeur.js) avec stDraft.cl = client */
function ptStEdit(u, id) { const o = PTR[u], r = o && o.st.find(x => x.id === id); if (!o) return; openStEdit(r || {id: 's' + uid(), n: [T('Étirements', 'Stretching'), T('Étirements', 'Stretching')], items: []}); stDraft.cl = u; if (r) stDraft.old = 1; renderStEdit(); }
function ptStSave() {
  const {cl: u, old, ...d} = stDraft, o = PTR[u], c = cleanStretch(d); if (!o || !c) return; const i = o.st.findIndex(x => x.id === d.id), r = {...c, id: d.id}; if (i >= 0) o.st[i] = r; else o.st.push(r); stDraft = null; ptCrPut(u); closeAll(); render(); toast(u === PT_MOD ? T('Modèle enregistré', 'Template saved') : T('Enregistré. Envoie-le quand tu es prêt.', 'Saved. Send it when you’re ready.'));
}
function ptStDel() { const d = stDraft, o = d && PTR[d.cl]; if (!o) return; askConfirm(T('Supprimer ces étirements? Ils partiront chez ton client à la prochaine mise à jour.', 'Delete these stretches? They will be removed for your client with the next update.'), T('Supprimer', 'Delete'), true).then(ok => { if (!ok) return; o.st = o.st.filter(r => r.id !== d.id); o.sd = o.sd.map(x => x === d.id ? '' : x); stDraft = null; ptCrPut(d.cl); closeAll(); render(); }); }

/* ---------- Partir d'une copie : mes modèles, un autre client, ou mes routines à moi ---------- */
let ptCpO = null;
function ptCpOpen(u) { ptCpO = {u, f: '', on: new Set()}; modal(`${shHead(T('Partir d’une copie', 'Start from a copy'), esc(ptNm(u)))}<div class="sbd" id="ptcpb"></div><div class="sft"><button class="btn primary block" data-act="pt-cp-ok">${T('Copier', 'Copy')}</button></div>`, {fs: true, id: 'ptcp', onclose: () => { ptCpO = null; }}); ptCpFrom(u === PT_MOD ? 'me' : PT_MOD); }
async function ptCpFrom(f) { const q = ptCpO; if (!q) return; q.f = f; q.on = new Set(); q.er = 0; if (!['me', 'pre'].includes(f) && !PTR[f]) { ptCpDraw(); try { await ptCrGet(f); } catch (e) { q.er = 1; } } if (ptCpO === q && q.f === f) ptCpDraw(); }
const ptCpS = f => f === 'me' ? S.stretches || [] : f === 'pre' ? ST_PRESETS : PTR[f] ? PTR[f].st : [];
const ptCpL = f => f === 'pre' ? [] : f === 'me' ? S.routines.filter(r => r.exercises.length) : PTR[f] ? ptCrOk(PTR[f]) : null;
function ptCpDraw() {
  const q = ptCpO, b = $('#ptcpb'); if (!q || !b) return; const L = ptCpL(q.f), F = [...(q.u === PT_MOD ? [] : [[PT_MOD, T('Mes modèles', 'My templates')]]), ...(PTD.L || []).filter(x => x.u !== q.u).map(x => [x.u, x.n]), ['pre', T('Étirements déjà prêts', 'Ready-made stretches')], ['me', T('Mes propres routines', 'My own routines')]];
  b.innerHTML = `<label for="ptcpf">${T('Copier de', 'Copy from')}</label><select id="ptcpf">${F.map(([k, n]) => `<option value="${esc(k)}" ${k === q.f ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select>
    ${q.er ? `<p class="small muted">${T('Connexion trop lente ou coupée : réessaie.', 'Connection too slow or lost: try again.')}</p>` : !L ? `<div class="empty">${T('Chargement…', 'Loading…')}</div>` : L.map(r => `<label class="ptck" style="margin-top:8px"><input type="checkbox" data-ptcp="${esc(r.id)}" ${q.on.has(r.id) ? 'checked' : ''}><span><b>${esc(r.name)}</b><br><small class="muted">${r.exercises.map(e => esc(exerciseLabel(e.name))).join(', ')}</small></span></label>`).join('') + ptCpS(q.f).map(r => `<label class="ptck" style="margin-top:8px"><input type="checkbox" data-ptcp="${esc(r.id)}" ${q.on.has(r.id) ? 'checked' : ''}><span><b>${esc(ptStN(r))}</b> <small class="muted">${T('Étirements', 'Stretching')}</small><br><small class="muted">${r.items.map(it => esc(stName(it))).join(', ')}</small></span></label>`).join('') || `<div class="empty">${T('Rien à copier ici.', 'Nothing to copy here.')}</div>`}
    <p class="small muted" style="margin:12px 0 0">${T('Les charges ne sont pas copiées : elles dépendent de chaque personne.', 'Weights aren’t copied: they depend on each person.')}</p>`;
}
function ptCpGo() {
  const q = ptCpO, o = q && PTR[q.u], L = q && ptCpL(q.f); if (!o || !L) return; const R = L.filter(r => q.on.has(r.id)).slice(0, PT_RMAX - o.L.length); const Z = ptCpS(q.f).filter(r => q.on.has(r.id)).slice(0, PT_RMAX - o.st.length); if (!R.length && !Z.length) { toast(T('Choisis au moins une routine', 'Choose at least one routine')); return; }
  R.forEach(r => o.L.push({id: uid(), name: r.name, exercises: r.exercises.map(e => { const c = cleanEx({...e, weight: '', note: q.f === 'me' ? '' : e.note, sl: setsOf(e).map(s => ({...s, w: ''}))}); return c; }).filter(Boolean)}));
  Z.forEach(r => { const c = cleanStretch(JSON.parse(JSON.stringify(r))); if (c) o.st.push({...c, id: 's' + uid()}); });
  /* premier contenu : les jours sont répartis tout seuls, l'entraîneur peut changer */
  if (q.u !== PT_MOD && !o.d.some(Boolean) && PT_SPREAD[o.L.length]) PT_SPREAD[o.L.length].forEach((j, i) => { o.d[j] = o.L[i].id; }); ptCrPut(q.u); closeAll(); render(); toast(T('Copié : adapte-le pour cette personne', 'Copied: adapt it for this person'));
}

/* ---------- Envoyer ---------- */
async function ptCrSend(b) {
  const u = cur().u, o = PTR[u], I = o ? ptCrOk(o) : [], Z = o ? o.st : []; if ((!I.length && !Z.length) || b.disabled) return; b.disabled = true; const n = ptCrName(u, o), P = ptMyPg().find(x => x.u === u), ids = I.map(r => r.id), h = ptCrHash(o), pg = {id: P ? P.id : uid().replace(/[^a-z0-9]/gi, '').slice(0, 20), v: P ? P.v + 1 : 1, d: o.d.map(x => ids.indexOf(x)), w: o.w, s: P && P.w === o.w && (!P.w || ptLeft(P) > 0) ? P.s : dkey(new Date()), ids, u: U(), ...(Z.length ? {si: Z.map(r => r.id), sd: o.sd.map(x => Z.findIndex(r => r.id === x)), ss: 'Exemple1'} : {})}; let sid = 'Exemple1', ok = false;
  try { if (!PTD.demo) { const me = await ptNeedUser(); if (!me) return; toast(T('Préparation…', 'Preparing…')); try { if (I.length) sid = await sharePack('f', I.map(r => ({...cleanRoutine(r), cl: 1})), n, me); if (Z.length) { pg.ss = await sharePack('s', Z, '', me); if (!I.length) sid = pg.ss; } } catch (e) { toast(ptErr(e)); return; } } ok = await ptSend(u, {k: 'r', kd: I.length ? 'f' : 's', sid, n, x: o.x.trim(), pg}); }
  finally { b.disabled = false; } if (!ok) return;
  o.x = ''; ptCrPut(u); const p = ptP(); if (p && !PTD.demo) { p.pg = [...ptMyPg().filter(x => x.u !== u), {id: pg.id, u, n, v: pg.v, h, w: o.w, s: pg.s}].slice(-100); save(); } if (cur().v === 'ptprog') render(); if (!PTD.demo) toast(T(`Envoyé à ${ptNm(u)}`, `Sent to ${ptNm(u)}`));
}
document.addEventListener('input', e => { const t = e.target; if (!t || !['ptcrn', 'ptcrx'].includes(t.id) || cur().v !== 'ptprog') return; const o = PTR[cur().u]; if (!o) return; o[t.id === 'ptcrn' ? 'n' : 'x'] = t.value; if (!PTD.demo) ptCrSoon(cur().u); const b = document.querySelector('[data-act="pt-cr-send"]'); if (b && b.disabled && t.id === 'ptcrn') { b.disabled = false; b.textContent = T('Envoyer la mise à jour', 'Send the update'); } });
document.addEventListener('change', e => { const t = e.target; if (!t || !ptCpO) return; if (t.id === 'ptcpf') ptCpFrom(t.value); else if (t.dataset && t.dataset.ptcp) { if (t.checked) ptCpO.on.add(t.dataset.ptcp); else ptCpO.on.delete(t.dataset.ptcp); } });
