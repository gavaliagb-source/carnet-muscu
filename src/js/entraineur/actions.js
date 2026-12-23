/* ===================== Entraîneur et clients : les boutons (pt-…), les fenêtres d'envoi et l'exemple ===================== */
let ptTo = null; /* {u, ref} : le client à qui on écrit */
function ptMsgOpen(u, ref) { const x = ptCli(u); if (!x) return; ptTo = {u, ref: String(ref || '').slice(0, 80)}; modal(`${shHead(T(`Un mot pour ${esc(x.n)}`, `Message for ${esc(x.n)}`), ref ? esc(ref) : '')}<div class="sbd"><textarea id="ptmx" class="short" maxlength="600" style="min-height:130px" placeholder="${T('Beau travail! La prochaine fois…', 'Great work! Next time…')}"></textarea></div><div class="sft"><button class="btn primary block" data-act="pt-msg-ok">${ic('send', 16)} ${T('Envoyer', 'Send')}</button></div>`, {id: 'ptms'}); setTimeout(() => { const t = $('#ptmx'); if (t) t.focus(); }, 60); }
/* Choisir une routine, un dossier (programme) ou des étirements */
function ptRtOpen(u) {
  const x = ptCli(u); if (!x) return; ptTo = {u}; const F = [...new Set(S.routines.map(r => r.folder || DEF_FOLDER))], row = (k, id, n, sub, i) => `<button class="mitem ptrt" data-act="pt-rt-ok" data-k="${k}" data-id="${esc(id)}"><span class="pti">${ic(i, 16)}</span><span style="flex:1;text-align:left;min-width:0"><b>${esc(n)}</b><small class="muted">${esc(sub)}</small></span>${ic('send', 16)}</button>`;
  modal(`${shHead(T('Envoyer une routine', 'Send a routine'), esc(T(`À ${x.n}`, `To ${x.n}`)))}<div class="sbd"><label for="ptrx">${T('Un mot avec (facultatif)', 'Add a note (optional)')}</label><input id="ptrx" maxlength="300" placeholder="${T('ex. Monte doucement les charges', 'e.g. Add weight slowly')}">
    ${F.map(f => { const L = S.routines.filter(r => (r.folder || DEF_FOLDER) === f && r.exercises.length); return L.length ? `<h4 class="pth">${esc(f)}</h4><div class="mgrp">${L.length > 1 && L.length <= 14 ? row('f', f, T('Tout le programme', 'The whole program'), T(`${L.length} routines`, `${L.length} routines`), 'folder') : ''}${L.map(r => row('r', r.id, r.name, T(`${r.exercises.length} exercice${r.exercises.length > 1 ? 's' : ''}`, `${r.exercises.length} exercise${r.exercises.length > 1 ? 's' : ''}`), 'dumbbell')).join('')}</div>` : ''; }).join('')}
    ${(S.stretches || []).length ? `<h4 class="pth">${T('Étirements', 'Stretching')}</h4><div class="mgrp">${S.stretches.map(r => row('s', r.id, T(r.n[0], r.n[1] || r.n[0]), T(`${r.items.length} étirement${r.items.length > 1 ? 's' : ''}`, `${r.items.length} stretch${r.items.length > 1 ? 'es' : ''}`), 'yoga')).join('')}</div>` : ''}${S.routines.length || (S.stretches || []).length ? '' : `<p class="small muted">${T('Crée d’abord une routine dans l’onglet Entraînement.', 'Create a routine in the Training tab first.')}</p>`}</div>`, {fs: true, id: 'ptrts'});
}
async function ptRtSend(k, id) {
  const to = ptTo; if (!to) return; const items = k === 'r' ? S.routines.filter(r => r.id === id).map(cleanRoutine) : k === 'f' ? S.routines.filter(r => (r.folder || DEF_FOLDER) === id && r.exercises.length).map(cleanRoutine) : (S.stretches || []).filter(r => r.id === id); if (!items.length) return;
  const n = (k === 'f' ? id : k === 'r' ? items[0].name : T(items[0].n[0], items[0].n[1] || items[0].n[0])).slice(0, 60), x = String(($('#ptrx') || {}).value || '').trim().slice(0, 300); let sid = 'Exemple1';
  if (!PTD.demo) { const u = await ptNeedUser(); if (!u) return; toast(T('Préparation…', 'Preparing…')); try { sid = await sharePack(k, items, k === 'f' ? id : '', u); } catch (e) { toast(ptErr(e)); return; } }
  if (await ptSend(to.u, {k: 'r', kd: k, sid, n, x})) { closeAll(); render(); if (!PTD.demo) toast(T('Routine envoyée', 'Routine sent')); }
}
/* Objectif alimentaire : les macros suivent les calories */
function ptGfOpen(u) {
  const x = ptCli(u); if (!x) return; ptTo = {u}; const g = (x.o && x.o.f && x.o.f.g) || [2000, 130, 220, 65];
  modal(`${shHead(T('Proposer un objectif', 'Suggest a goal'), esc(T(`À ${x.n}`, `To ${x.n}`)))}<div class="sbd">${x.o && x.o.f ? '' : `<p class="small muted" style="margin:0 0 8px">${T('Cette personne ne partage pas son alimentation : tu ne vois pas son objectif actuel.', 'This person doesn’t share their food: you can’t see their current goal.')}</p>`}<label for="ptg0">${T('Calories par jour', 'Calories per day')}</label><input id="ptg0" inputmode="numeric" value="${g[0]}"><div class="grid2" style="grid-template-columns:repeat(3,1fr)">${[T('Protéines', 'Protein'), T('Glucides', 'Carbs'), T('Lipides', 'Fat')].map((n, i) => `<div><label for="ptg${i + 1}">${n} (g)</label><input id="ptg${i + 1}" inputmode="numeric" value="${g[i + 1]}"></div>`).join('')}</div><p class="small muted" id="ptgh" style="margin:8px 0"></p><label for="ptgx">${T('Un mot avec (facultatif)', 'Add a note (optional)')}</label><input id="ptgx" maxlength="300"><p class="small muted" style="margin:10px 0 0">${T(`${PT_KMIN} kcal au minimum. Pour un régime médical, dirige-la vers un ou une diététiste.`, `${PT_KMIN} kcal minimum. For a medical diet, refer them to a dietitian.`)}</p></div><div class="sft"><button class="btn primary block" data-act="pt-gf-ok">${T('Envoyer la proposition', 'Send the suggestion')}</button></div>`, {id: 'ptgf'}); ptGfHint();
}
const ptGfGet = () => [0, 1, 2, 3].map(i => Math.max(0, Math.round(parseFloat(String(($('#ptg' + i) || {}).value || '').replace(',', '.')) || 0)));
function ptGfHint() { const h = $('#ptgh'); if (!h) return; const g = ptGfGet(), s = g[1] * 4 + g[2] * 4 + g[3] * 9; h.textContent = T(`Les macros font ${s} kcal.`, `The macros add up to ${s} kcal.`); h.style.color = g[0] && Math.abs(s - g[0]) > g[0] * .15 ? 'var(--warm)' : ''; }
function ptGwOpen(u) { const x = ptCli(u); if (!x) return; ptTo = {u}; const n = (x.o && x.o.gl) || 0; modal(`${shHead(T('Objectif de la semaine', 'Weekly goal'), esc(T(`À ${x.n}`, `To ${x.n}`)))}<div class="sbd"><p class="small" style="margin:0 0 10px">${T('Combien de jours actifs par semaine? Musculation, cardio et étirements comptent tous.', 'How many active days per week? Strength, cardio and stretching all count.')}</p><div class="ptcir">${[1, 2, 3, 4, 5, 6, 7].map(v => `<button class="${v === n ? 'on' : ''}" data-act="pt-gw-ok" data-v="${v}">${v}</button>`).join('')}</div></div>`, {id: 'ptgw'}); }
function ptSetOpen() {
  const p = ptP(); if (!p) return;
  modal(`${shHead(T('Réglages d’entraîneur', 'Coach settings'))}<div class="sbd"><label for="ptname2">${T('Le nom que tes clients voient', 'The name your clients see')}</label><input id="ptname2" maxlength="40" value="${esc(p.n || '')}"><button class="btn primary block" data-act="pt-name" style="margin-top:10px">${T('Enregistrer', 'Save')}</button><button class="btn block" data-act="pt-demo" style="margin-top:16px">${T('Voir l’exemple', 'See the example')}</button><button class="btn block frstop" data-act="pt-off" style="margin-top:8px">${T('Arrêter d’être entraîneur', 'Stop being a coach')}</button><p class="small muted">${T('Arrêter retire tous tes clients et efface tes messages.', 'Stopping removes all your clients and erases your messages.')}</p></div>`, {id: 'ptset'});
}
/* Accepter ou refuser une proposition */
async function ptAnswer(id, v) {
  const c = ptC(), m = ptMs.find(x => x.id === id); if (!c || !m) return; if (v === 'no') { ptAckSet(id, 'no'); render(); return; }
  if (m.k === 'r' && m.pg) { await ptProgIn(m); return; }
  if (m.k === 'd') { c.rv = [...ptRvOn(c.rv).filter(x => x.id !== m.rv), {id: m.rv, at: m.at}].slice(-10); toast(T('Rendez-vous accepté', 'Appointment accepted')); setTimeout(() => { try { remindSync(); } catch (e) {} }, 0); }
  if (m.k === 'r') { window._impPt = {id, sid: m.sid}; if (!ptAck(id)) ptAckSet(id, 'vu'); await shOpen(m.sid); return; }
  if (m.k === 'g') { if (!ptGoalOk(m.g)) return; S.settings.fdGoal = {on: 1, mode: 'g', kcal: m.g[0], p: m.g[1], c: m.g[2], f: m.g[3]}; toast(T('Objectif alimentaire changé', 'Food goal updated')); } else if (m.k === 'w') { c.goal = m.w; toast(T(`Objectif : ${m.w} jours par semaine`, `Goal: ${m.w} days per week`)); }
  ptAckSet(id, 'ok'); render();
}
/* Une routine de l'entraîneur vient d'être ajoutée (appelé par doImport) */
function ptImported() { const x = window._impPt; window._impPt = null; if (x && ptC()) ptAckSet(x.id, 'ok'); }
function ptAct(act, b) {
  const u = b.dataset.u, v = b.dataset.v;
  switch (act) {
    case 'pt-find': ptFindGo(); break;
    case 'pt-ask-sh': if (ptAskO) { ptAskO.ok = $('#ptok') && $('#ptok').checked ? 1 : 0; ptAskO.sh[b.dataset.k] = +v; ptAsk(); } break;
    case 'pt-join': { const a = ptAskO; if (!a || a.busy) break; if (!($('#ptok') || {}).checked) { toast(T('Coche la case pour accepter', 'Check the box to agree')); break; } a.busy = 1; b.disabled = true; ptJoin(a.co, a.sh).then(ok => { if (ok) { closeAll(); render(); toast(T(`${a.co.n} est maintenant ton entraîneur`, `${a.co.n} is now your coach`)); } else { a.busy = 0; b.disabled = false; } }); break; }
    case 'pt-sh': { const c = ptC(); if (!c || !PT_SH().some(x => x[0] === b.dataset.k)) break; const less = +v < +(c.sh || {})[b.dataset.k]; c.sh = {f: 0, w: 0, h: 0, g: 0, ...(c.sh || {}), [b.dataset.k]: +v}; save(); render(); ptSync(true).then(ok => { if (!ok && !ptBusy && !ptAgain) toast(less ? T('Pas de réseau : il voit encore l’ancienne version jusqu’à ton retour en ligne', 'No network: they still see the old version until you’re back online') : T('Ce sera envoyé quand tu seras en ligne', 'It will be sent when you’re online')); }); break; }
    case 'pt-me': go('client', {u: 'me'}); break;
    case 'pt-stop': askConfirm(T('Couper l’accès? Ton entraîneur ne verra plus rien, et ses messages seront effacés.', 'Remove access? Your coach will no longer see anything, and their messages will be erased.'), T('Couper l’accès', 'Remove access'), true).then(ok => { if (ok) ptStop(); }); break;
    case 'pt-stop-go': ptStop(); break;
    case 'pt-ans': ptAnswer(b.dataset.id, v); break;
    case 'pt-ci': ptCiOpen(); break;
    case 'pt-ci-v': if (ptCiO) { ptCiO[b.dataset.k] = +v; b.parentElement.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); } break;
    case 'pt-ci-ok': { const c = ptC(), o = ptCiO; if (!c || !o) break; o.x = String(($('#ptcix') || {}).value || '').trim().slice(0, 400); if (!o.e && !o.s && !o.f && !o.m && !o.x) { toast(T('Donne au moins une note', 'Rate at least one thing')); break; } o.t = Date.now(); c.ci = [...(c.ci || []).filter(x => x.wk !== o.wk), o].slice(-8); ptCiO = null; save(); closeModal(); render(); ptSync(true).then(ok => { if (ok) ptPing(c.u, 'b'); return ok; }).then(ok => toast(ok ? T('Bilan envoyé', 'Check-in sent') : T('Il sera envoyé quand tu seras en ligne', 'It will be sent when you’re online'))); break; }
    /* entraîneur */
    case 'pt-pro': { const n = String(($('#ptname') || {}).value || '').trim().slice(0, 40); if (!n || wBad(n)) { toast(T('Écris un nom correct', 'Enter a proper name')); break; } if (!($('#ptpok') || {}).checked) { toast(T('Coche la case pour continuer', 'Check the box to continue')); break; } if (!ptAllowed()) break; b.disabled = true; (async () => { const ok = await ugcGate() && await ptPro(n); if (ok) { PTD.L = null; PTD.demo = false; render(); } else b.disabled = false; })(); break; }
    case 'pt-inv': { const p = ptP(); if (!p) break; const t = T(`Je te suis sur Runelift! Installe l’appli : ${APP_URL}\nPuis va dans Profil → Réglages → Mon entraîneur et entre mon code : ${p.code}`, `I’ll coach you on Runelift! Get the app: ${APP_URL}\nThen go to Profile → Settings → My coach and enter my code: ${p.code}`); if (navigator.share) navigator.share({text: t}).catch(() => {}); else navigator.clipboard.writeText(t).then(() => toast(T('Invitation copiée', 'Invitation copied')), () => toast(p.code)); break; }
    case 'pt-re': PTD.err = ''; ptLoad(true).then(() => { if (cur().v === 'clients') ptListDraw(); }); break;
    case 'pt-f': ptF = v; ptListDraw(); break;
    case 'pt-open': if (cur().v === 'client') { const c = cur(); if (c.u !== u) { stack[stack.length - 1] = {v: 'client', u}; render(); window.scrollTo(0, 0); } } else go('client', {u}); break; /* ordinateur : la liste reste à gauche */
    case 'pt-w': cur().w = +v; cur().d = ''; render(); break;
    case 'pt-d': cur().d = b.dataset.k; render(); break;
    case 'pt-msg': ptMsgOpen(u, b.dataset.r); break;
    case 'pt-msg-ok': { const x = String(($('#ptmx') || {}).value || '').trim().slice(0, 600); if (!x || !ptTo) { toast(T('Écris quelque chose', 'Write something')); break; } b.disabled = true; ptSend(ptTo.u, {k: 'x', x, ...(ptTo.ref ? {ref: ptTo.ref} : {})}).then(ok => { if (ok) { closeModal(); render(); if (!PTD.demo) toast(T('Envoyé', 'Sent')); } else b.disabled = false; }); break; }
    case 'pt-rt': ptRtOpen(u); break;
    case 'pt-rt-ok': if (b.disabled) break; if (b.dataset.k !== 's') { ptProgOpen({k: b.dataset.k, id: b.dataset.id, u: ptTo.u}); break; } b.disabled = true; ptRtSend(b.dataset.k, b.dataset.id).finally(() => { b.disabled = false; }); break;
    case 'pt-say': ptSayGo(b); break;
    case 'pt-po-u': if (ptPO) { if (ptPO.to.has(u)) ptPO.to.delete(u); else ptPO.to.add(u); ptPO.x = ($('#ptpx') || {}).value || ''; ptProgDraw(); } break;
    case 'pt-po-d': if (ptPO) { ptPO.d[+v] = ptPO.d[+v] >= 0 ? -1 : 0; ptPO.x = ($('#ptpx') || {}).value || ''; ptProgDraw(); } break;
    case 'pt-po-w': if (ptPO) { ptPO.w = +v; ptPO.x = ($('#ptpx') || {}).value || ''; ptProgDraw(); } break;
    case 'pt-po-ok': ptProgSend(b); break;
    case 'pt-pg': { const p = ptMyPg().find(x => x.id === b.dataset.id); if (p) ptProgOpen({k: p.k, id: p.src, pid: p.id}); break; }
    case 'pt-pg-x': askConfirm(T('Arrêter de suivre ce programme? Tes clients le gardent, mais tu ne pourras plus le modifier chez eux.', 'Stop tracking this program? Your clients keep it, but you can no longer change it for them.'), T('Arrêter', 'Stop'), true).then(ok => { const p = ptP(); if (ok && p) { p.pg = (p.pg || []).filter(x => x.id !== b.dataset.id); save(); render(); } }); break;
    case 'pt-pi-ok': { const q = ptPI; if (!q) break; ptProgPut(q.m, q.d, !!($('#ptpiD') || {}).checked, !!($('#ptpiA') || {}).checked); closeAll(); render(); toast(T('Programme ajouté à tes routines', 'Program added to your routines')); break; }
    case 'pt-rv': ptRvOpen(u); break;
    case 'pt-rv-ok': ptRvSend(b); break;
    case 'pt-rv-x': ptRvOff(b.dataset.id); break;
    case 'pt-pr': ptPrOpen(u); break;
    case 'pt-pr-n': if (ptPrO) { ptPrO.n = +v; ptPrOpen(ptPrO.u); } break;
    case 'pt-pr-ok': { const q = ptPrO, x = q && ptCli(q.u); if (!x || !x.o) break; if (!q.on.size) { toast(T('Choisis au moins une partie', 'Choose at least one part')); break; } const h = ptReport(x, q.n, q.on); closeModal(); ptPrint(h, T(`Suivi ${x.n} ${dkey(new Date())}`, `Follow-up ${x.n} ${dkey(new Date())}`)); break; }
    case 'pt-sheet': { const o = ptPO; if (!o) break; const I = ptItems(o.k, o.id), n = o.k === 'f' ? o.id : I[0].name; ptPrint(ptSheet(I, n), n); break; }
    case 'pt-gf': ptGfOpen(u); break;
    case 'pt-gf-ok': { const g = ptGfGet(); if (!ptGoalOk(g)) { toast(g[0] < PT_KMIN ? T(`Au moins ${PT_KMIN} kcal`, `At least ${PT_KMIN} kcal`) : T('Les macros doivent correspondre aux calories', 'The macros must match the calories')); break; } b.disabled = true; ptSend(ptTo.u, {k: 'g', g, x: String(($('#ptgx') || {}).value || '').trim().slice(0, 300)}).then(ok => { if (ok) { closeModal(); render(); if (!PTD.demo) toast(T('Proposition envoyée', 'Suggestion sent')); } else b.disabled = false; }); break; }
    case 'pt-gw': ptGwOpen(u); break;
    case 'pt-gw-ok': if (b.parentElement.dataset.b) break; b.parentElement.dataset.b = 1; ptSend(ptTo.u, {k: 'w', w: +v}).then(ok => { closeModal(); if (ok) { render(); if (!PTD.demo) toast(T('Proposition envoyée', 'Suggestion sent')); } }); break;
    case 'pt-rm': { const x = ptCli(u); if (!x) break; modal(`<h2>${T(`Retirer ${esc(x.n)}?`, `Remove ${esc(x.n)}?`)}</h2><p class="small">${T('Tu ne verras plus rien, et tes messages seront effacés chez cette personne.', 'You’ll no longer see anything, and your messages will be erased on their side.')}</p><button class="btn danger block" data-act="pt-rm-ok" data-u="${esc(u)}">${T('Retirer', 'Remove')}</button><button class="btn block" data-act="pt-rm-ok" data-u="${esc(u)}" data-v="b" style="margin-top:8px">${T('Retirer et empêcher de revenir', 'Remove and prevent from returning')}</button><button class="btn block ghost" data-act="close" style="margin-top:8px">${T('Annuler', 'Cancel')}</button>`, {id: 'ptrm'}); break; }
    case 'pt-rm-ok': b.disabled = true; ptKick(u, v === 'b').then(ok => { if (ok) { closeAll(); if (cur().v === 'client') back(); else render(); toast(T('Retiré', 'Removed')); } else b.disabled = false; }); break;
    case 'pt-set': ptSetOpen(); break;
    case 'pt-name': { const n = String(($('#ptname2') || {}).value || '').trim().slice(0, 40); if (!n || wBad(n)) { toast(T('Écris un nom correct', 'Enter a proper name')); break; } ptPro(n).then(ok => { if (ok) { closeAll(); render(); toast(T('Enregistré', 'Saved')); } }); break; }
    case 'pt-off': askConfirm(T('Arrêter? Tous tes clients seront retirés.', 'Stop? All your clients will be removed.'), T('Arrêter', 'Stop'), true).then(async ok => { if (!ok) return; const me = await ptNeedUser(); if (!me) return; try { await ptWipePro(me.uid); } catch (e) { toast(ptErr(e)); return; } S.pt.p = null; PTD.L = null; PTD.m = {}; save(); closeAll(); render(); }); break;
    case 'pt-demo': closeAll(); ptDemo(); if (cur().v !== 'clients') go('clients'); else render(); break;
    case 'pt-demo-off': PTD.demo = false; PTD.L = null; PTD.m = {}; PTD.t = 0; ptF = 'all'; render(); break;
    default: return false;
  }
  return true;
}
document.addEventListener('input', e => { const t = e.target; if (!t || !t.id) return; if (t.id === 'ptq') { ptQ = t.value; ptListDraw(); } else if (/^ptg[0-3]$/.test(t.id)) ptGfHint(); else if (t.id === 'ptnote' && ptP() && !PTD.demo) { const p = ptP(), n = p.notes = p.notes || {}, x = t.value.slice(0, 1000); if (x.trim()) n[t.dataset.u] = x; else delete n[t.dataset.u]; save(); } });
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target && e.target.id === 'ptcode') { e.preventDefault(); ptFindGo(); } });
/* ---------- L'exemple : 4 clients inventés, calculés à partir d'aujourd'hui ---------- */
function ptDemo() {
  const today = dkey(new Date()), D = n => ptShift(today, -n), wk = ptWk(today), now = Date.now(), ses = (n, nm, r, c, e, p) => ({id: 'd' + n + nm, k: D(n), t: 17, n: nm, m: r ? 58 : c, c, r, p: p || 0, ...(e ? {e} : {})});
  const push = [[T('Développé couché (Barre)', 'Bench Press (Barbell)'), '135 × 8, 135 × 8, 135 × 7'], [T('Développé incliné (Haltères)', 'Incline Press (Dumbbell)'), '45 × 10, 45 × 10, 45 × 9'], [T('Extension des triceps', 'Triceps Extension'), '40 × 12, 40 × 12']], legs = [[T('Squat (Barre)', 'Squat (Barbell)'), '185 × 5, 185 × 5, 185 × 5'], [T('Presse à cuisses', 'Leg Press'), '300 × 10, 300 × 10']], food = (g, k, miss = []) => ({g, d: Object.fromEntries([...Array(21)].map((_, i) => i).filter(i => !miss.includes(i)).map(i => { const v = Math.round(k + ((i * 73) % 7 - 3) * 60); return [D(i), [v, Math.round(g[1] * (.86 + (i % 5) * .05)), g[2], g[3]]]; }))}), wt = (a, b, n = 12) => [...Array(n)].map((_, i) => [D((n - 1 - i) * 4), Math.round((a + (b - a) * i / (n - 1) + (i % 3 - 1) * .4) * 10) / 10]);
  const mk = (u, n, up, t0, o, seen = 0) => ({u: 'demo' + u, n: n + T(' (exemple)', ' (example)'), o: ptSafe(JSON.stringify({v: 1, d: today, u: 'lb', pl: 3, gl: 0, st: [], a: {}, ci: [], ...o})), sh: {f: 1, w: 1, h: 1, g: 1}, up: now - up, t0: now - t0 * 864e5, seen});
  const F2 = food([2100, 140, 220, 70], 2080); F2.i = {[D(0)]: [[T('Déjeuner', 'Breakfast'), T('Gruau aux bleuets', 'Blueberry oatmeal'), '1 bol', 340, 12], [T('Déjeuner', 'Breakfast'), T('Yogourt grec', 'Greek yogurt'), '175 g', 130, 17], [T('Dîner', 'Lunch'), T('Bol de poulet et riz', 'Chicken rice bowl'), '1 bol', 620, 45]]};
  PTD.demo = true; PTD.err = ''; PTD.L = [
    mk(1, 'Camille', 40 * 60e3, 60, {ob: 'muscle', gl: 4, w8: [3, 4, 4, 3, 4, 4, 4, ptGap(wk, today) + 1 > 3 ? 3 : 2], s: [ses(0, 'Push A', 9, 0, push, 1), ses(2, T('Jambes', 'Legs'), 8, 0, legs), ses(3, 'Cardio', 0, 28, [[T('Course à pied', 'Running'), '28 min · 4,6 km']]), ses(7, 'Push A', 9, 0, push), ses(9, T('Jambes', 'Legs'), 8, 0, legs)], st: [{k: D(1), n: T('Souplesse du soir', 'Evening stretch'), m: 14}, {k: D(5), n: T('Souplesse du soir', 'Evening stretch'), m: 12}], f: F2, w: {s: wt(142, 143.5), t: 143.4}, ci: [{wk: ptShift(wk, -7), t: now - 2 * 864e5, e: 4, s: 3, f: 4, m: 2, x: T('Bonne semaine! Le squat commence à être lourd.', 'Good week! Squats are starting to feel heavy.')}], rp: [{id: 'demor', t: now - 2 * 3600e3, x: T('Merci! Je monte à 140 lb la prochaine fois?', 'Thanks! Should I go up to 140 lb next time?')}]}),
    mk(2, 'Marc', 9 * 3600e3, 45, {ob: 'fat', w8: [3, 3, 2, 3, 2, 1, 1, 0], s: [ses(8, 'Full body', 14, 0, legs), ses(12, 'Full body', 13, 0, legs)], f: food([2300, 170, 210, 80], 2750, [0, 1, 2, 3]), w: {s: wt(231, 229), t: 229.2}, h: [['lowback', 2]]}),
    mk(3, 'Sofia', 3 * 3600e3, 30, {ob: 'fat', w8: [0, 0, 0, 0, 4, 5, 5, 3], s: [ses(1, 'Pull A', 12, 0, push), ses(3, 'Push A', 9, 0, push), ses(4, 'Cardio', 0, 40, null)], f: food([1700, 120, 170, 60], 1290), w: {s: wt(168, 158, 8), t: 158.4}}),
    mk(4, 'Jules', 30 * 60e3, 1, {ob: 'force', w8: [2, 3, 3, 3, 2, 3, 3, 1], s: [ses(1, T('Force A', 'Strength A'), 15, 0, legs)]})];
  PTD.L.forEach(x => { x.o.w8[7] = ptWeekN(x.o, wk); }); PTD.L[3].sh = {f: 0, w: 0, h: 0, g: 0}; PTD.m = {demo1: [{id: 'demoa', t: now - 3 * 864e5, k: 'x', x: T('Super progression sur le développé couché!', 'Great progress on the bench press!'), ref: 'Push A'}, {id: 'demob', t: now - 26 * 3600e3, k: 'w', w: 4, x: ''}], demo2: [], demo3: [], demo4: []}; PTD.L[0].o.a = {demoa: 'vu', demob: 'ok'}; ptF = 'all'; ptQ = '';
}
