/* ===================== Mon entraîneur : l'écran du client (vue mycoach) =====================
   Pas encore de coach : le code, puis la fenêtre de consentement (ptAsk). Avec un coach : ses mots, le bilan de la semaine, ce qu'il voit, et couper. */
const ptAv = (n, sz = '') => `<span class="frav ${sz}">${esc((String(n || '?')[0] || '?').toUpperCase())}</span>`;
const ptWhen = ms => ms ? frAgo(new Date(ms).toISOString()) : '';
const ptKd = k => ({r: T('une routine', 'a routine'), f: T('un programme', 'a program'), s: T('une routine d’étirements', 'a stretching routine')})[k] || '';
function ptMsgTxt(m) {
  return m.k === 'r' ? T(`t’envoie ${ptKd(m.kd)} « ${m.n} »`, `sent you ${ptKd(m.kd)} “${m.n}”`) : m.k === 'g' ? T(`propose un objectif : ${m.g[0]} kcal, ${m.g[1]} g de protéines`, `suggests a goal: ${m.g[0]} kcal, ${m.g[1]} g of protein`) : m.k === 'w' ? T(`propose ${m.w} jour${m.w > 1 ? 's' : ''} d’entraînement par semaine`, `suggests ${m.w} training day${m.w > 1 ? 's' : ''} per week`) : m.x;
}
const ptSt = a => a === 'ok' ? `<span class="ptst ok">${ic('check', 13)} ${T('Accepté', 'Accepted')}</span>` : a === 'no' ? `<span class="ptst">${T('Refusé', 'Declined')}</span>` : a === 'vu' ? `<span class="ptst">${T('Vu', 'Seen')}</span>` : '';
/* Choix de partage : un groupe de boutons par sorte. act = pt-sh (écran) ou pt-ask-sh (consentement) */
function ptShHtml(sh, act) {
  return PT_SH().map(([k, icn, n, opt, sub]) => `<div class="ptsh"><div class="row" style="gap:10px;align-items:flex-start"><span class="pti">${ic(icn, 18)}</span><div style="flex:1;min-width:0"><b>${n}</b><p class="small muted" style="margin:2px 0 8px">${sub}</p></div></div>
    <div class="seg" role="group" aria-label="${esc(n)}">${opt.map(([v, l]) => `<button class="${+sh[k] === v ? 'on' : ''}" aria-pressed="${+sh[k] === v}" data-act="${act}" data-k="${k}" data-v="${v}">${l}</button>`).join('')}</div></div>`).join('');
}
function vMyCoach() {
  const c = ptC(); if (!c) return ptJoinHtml();
  if (c.stop) return `<div class="card"><h3>${T('Accès en cours de coupure', 'Removing access')}</h3><p class="small">${T('Ton entraîneur ne reçoit plus rien de nouveau. Ce qu’il voyait déjà sera effacé dès que tu seras en ligne.', 'Your coach gets nothing new. What they could already see will be erased as soon as you’re online.')}</p><button class="btn primary block" data-act="pt-stop-go">${T('Réessayer maintenant', 'Try again now')}</button></div>`;
  const L = ptMs.slice().reverse(), top = m => !ptAck(m.id) || (m.k === 'x' && Date.now() - m.t < 3 * 864e5) /* un mot reste en vue 3 jours, même lu */, wait = L.filter(top), rest = L.filter(m => !top(m)), wk = calendarWeekKey(new Date()), ci = (c.ci || []).find(x => x.wk === wk), n = wcDays(wk, ptShift(wk, 7)).size;
  setTimeout(ptSeenAll, 1500);
  return `<div class="card ptcoach"><div class="row" style="gap:12px">${ptAv(c.n)}<div style="flex:1;min-width:0"><b style="font-size:17px">${esc(c.n)}</b><div class="small muted">${T('Ton entraîneur depuis le', 'Your coach since')} ${dateFr(c.t)}</div></div><button class="btn sm ghost" data-act="usr-rep" data-u="${esc(c.u)}" data-n="${esc(c.n)}" data-x="coach" data-t="${esc((ptMs.filter(m => m.x).pop() || {}).x || '')}" aria-label="${T('Signaler', 'Report')}">${ic('alert', 16)}</button></div>
      ${c.goal ? `<div class="ptgoal"><div class="row between small"><span>${T('Objectif de la semaine', 'Weekly goal')}</span><b>${T(`${n} jour${n > 1 ? 's' : ''} sur ${c.goal}`, `${n} of ${c.goal} days`)}</b></div><div class="goal"><div style="width:${Math.min(100, Math.round(n / c.goal * 100))}%"></div></div></div>` : ''}</div>
    ${wait.length ? `<h3 class="pth">${T('De ton entraîneur', 'From your coach')}</h3>${wait.map(m => ptMsgCard(m, c)).join('')}` : ''}
    <div class="card"><div class="row between" style="gap:10px"><div style="min-width:0"><h3 style="margin:0">${T('Bilan de la semaine', 'Weekly check-in')}</h3><p class="small muted" style="margin:2px 0 0">${ci ? T('Envoyé. Tu peux encore le changer.', 'Sent. You can still change it.') : T('30 secondes pour lui dire comment ça va.', '30 seconds to tell them how it’s going.')}</p></div><button class="btn sm${ci ? '' : ' primary'}" data-act="pt-ci">${ci ? T('Modifier', 'Edit') : T('Remplir', 'Fill in')}</button></div></div>
    <div class="card"><h3 style="margin:0 0 4px">${T('Ce que ton entraîneur voit', 'What your coach sees')}</h3><p class="small muted" style="margin:0 0 12px">${T('Toujours : tes séances, étirements et cardio des 5 dernières semaines, ton objectif et ton nombre de jours prévus. Le reste, c’est toi qui choisis.', 'Always: your workouts, stretching and cardio from the last 5 weeks, your goal and your planned days. The rest is up to you.')}</p>
      ${ptShHtml(c.sh || {}, 'pt-sh')}<button class="btn block" data-act="pt-me" style="margin-top:12px">${ic('eye', 16)} ${T('Voir exactement ce qu’il voit', 'See exactly what they see')}</button></div>
    ${rest.length ? `<details class="card ptold"><summary><b>${T('Messages plus vieux', 'Older messages')} (${rest.length})</b></summary>${rest.map(m => ptMsgCard(m, c)).join('')}</details>` : ''}
    <button class="btn block frstop" data-act="pt-stop">${T('Arrêter le suivi et couper l’accès', 'End coaching and remove access')}</button>
    <p class="small muted" style="margin:10px 2px 0">${T('Runelift ne vérifie pas les diplômes des entraîneurs. Pour une douleur ou un problème de santé, parle à un professionnel de la santé.', 'Runelift doesn’t verify coaches’ credentials. For pain or a health issue, talk to a health professional.')}</p>`;
}
function ptMsgCard(m, c) {
  const a = ptAck(m.id), btn = (x, l, p) => `<button class="btn sm${p ? ' primary' : ''}" style="flex:1" data-act="pt-ans" data-id="${m.id}" data-v="${x}">${l}</button>`, cur0 = m.k === 'g' ? fdTarget() : null;
  return `<div class="card ptmsg${a ? '' : ' new'}"><div class="row between small muted"><span>${m.ref ? esc(T('À propos de : ', 'About: ') + m.ref) : esc(c.n)}</span><span>${ptWhen(m.t)}</span></div>
    ${m.k === 'x' ? '' : `<p class="ptmt">${m.k === 'g' ? T('Propose un nouvel objectif alimentaire', 'Suggests a new food goal') : esc(ptMsgTxt(m).replace(/^./, x => x.toUpperCase()))}</p>`}${m.k === 'g' ? `<div class="ptmac"><span><b>${m.g[0]}</b> kcal</span><span><b>${m.g[1]}</b> g ${T('protéines', 'protein')}</span><span><b>${m.g[2]}</b> g ${T('glucides', 'carbs')}</span><span><b>${m.g[3]}</b> g ${T('lipides', 'fat')}</span></div>${cur0 && !a ? `<p class="small muted" style="margin:6px 0 0">${T(`Maintenant : ${cur0.kcal} kcal et ${cur0.prot} g de protéines.`, `Right now: ${cur0.kcal} kcal and ${cur0.prot} g of protein.`)}</p>` : ''}` : ''}
    ${m.x ? `<p class="ptx">${esc(m.x)}</p>` : ''}
    ${a ? ptSt(a) : m.k === 'x' ? '' : `<div class="row" style="gap:8px;margin-top:10px">${m.k === 'r' ? btn('ok', T('Voir', 'View'), 1) : btn('ok', T('Accepter', 'Accept'), 1)}${btn('no', T('Refuser', 'Decline'))}</div>`}${a && m.k === 'r' && a !== 'no' ? ` <button class="btn sm" data-act="pt-ans" data-id="${m.id}" data-v="ok" style="margin-top:8px">${T('Revoir', 'View again')}</button>` : ''}</div>`;
}
/* Un simple mot affiché est « vu » ; les propositions attendent une réponse */
function ptSeenAll() { if (cur().v !== 'mycoach' || document.hidden || modals.length) return; const L = ptMs.filter(m => m.k === 'x' && !ptAck(m.id)); if (!L.length) return; const c = ptC(); if (!c) return; c.ack = {...(c.ack || {}), ...Object.fromEntries(L.map(m => [m.id, 'vu']))}; NOTIFS().forEach(n => { if (L.some(m => n.key === 'pt:' + m.id)) n.read = true; }); save(); bellUpd(); ptSync(true); }
function ptJoinHtml() {
  return `<div class="card"><h3 style="margin:0 0 6px">${T('Entraîne-toi avec un vrai entraîneur', 'Train with a real coach')}</h3><p class="small" style="margin:0 0 12px">${T('Il voit tes séances ici, t’envoie des routines et te guide. C’est toi qui choisis ce que tu lui montres, et tu coupes quand tu veux.', 'They see your workouts here, send you routines and guide you. You choose what to show them, and you can stop anytime.')}</p>
      <label for="ptcode">${T('Code de ton entraîneur', 'Your coach’s code')}</label><input id="ptcode" autocapitalize="characters" autocomplete="off" spellcheck="false" maxlength="10" placeholder="ABC-1234" enterkeyhint="go"><button class="btn primary block" data-act="pt-find" style="margin-top:12px">${T('Continuer', 'Continue')}</button>
      <p class="small muted" style="margin:10px 0 0">${T('Il te donne ce code. Rien n’est partagé avant que tu acceptes.', 'They give you this code. Nothing is shared until you agree.')}</p></div>
    ${ptP() ? '' : `<div class="card"><h3 style="margin:0 0 6px">${T('Tu es entraîneur?', 'Are you a coach?')}</h3><p class="small muted" style="margin:0 0 12px">${T('Suis tes clients dans Runelift : séances, étirements, cardio et alimentation au même endroit.', 'Follow your clients in Runelift: workouts, stretching, cardio and food in one place.')}</p><button class="btn block" data-act="go" data-v="clients">${T('Ouvrir l’espace entraîneur', 'Open the coach area')}</button></div>`}`;
}
/* Consentement : rien n'est coché d'avance pour les données sensibles (Loi 25 : geste clair, pour chaque sorte) */
let ptAskO = null;
async function ptFindGo() {
  const m = String(($('#ptcode') || {}).value || '').trim().toUpperCase().match(/^([A-Z]{2,4})[\s-]?(\d{4})$/); if (!m) { toast(T('Le code ressemble à ABC-1234', 'The code looks like ABC-1234')); return; } if (!ptAllowed()) return; const code = m[1] + '-' + m[2], u = await ptNeedUser(); if (!u) return;
  if (!await ugcGate()) return; let co = null; try { co = await ptFind(code); } catch (e) { toast(ptErr(e)); return; }
  if (!co) { toast(T('Aucun entraîneur avec ce code', 'No coach with this code')); return; } if (co.u === u.uid) { toast(T('C’est ton propre code', 'That’s your own code')); return; } if (isBlk(co.u)) { toast(T('Tu as bloqué cette personne', 'You blocked this person')); return; }
  ptAskO = {co, sh: {f: 0, w: 0, h: 0, g: 1}, ok: 0}; ptAsk();
}
function ptAsk() {
  const a = ptAskO; if (!a) return; const n = esc(a.co.n), old = document.getElementById('ptask');
  const html = `<div class="row" style="gap:12px;margin-bottom:12px">${ptAv(a.co.n)}<div><b style="font-size:17px">${n}</b><div class="small muted">${T('C’est bien ton entraîneur?', 'Is this really your coach?')}</div></div></div>
    <p class="small" style="margin:0 0 12px">${T(`${n} verra toujours tes séances (exercices, charges, répétitions, durée), tes étirements et ton cardio des 5 dernières semaines, ton nom, ton objectif et tes jours prévus. Pour le reste, choisis :`, `${n} will always see your workouts (exercises, weights, reps, duration), stretching and cardio from the last 5 weeks, your name, your goal and your planned days. For the rest, you choose:`)}</p>${ptShHtml(a.sh, 'pt-ask-sh')}
    <label class="ptck"><input type="checkbox" id="ptok" ${a.ok ? 'checked' : ''}><span>${T(`J’ai 18 ans ou plus et j’accepte que ${n} voie ces informations, seulement pour m’entraîner. Je peux changer mes choix ou couper l’accès n’importe quand.`, `I’m 18 or older and I agree that ${n} can see this information, only to coach me. I can change my choices or remove access anytime.`)}</span></label>`;
  if (old) { const b = old.querySelector('.sbd'), y = b.scrollTop; b.innerHTML = html; b.scrollTop = y; } else modal(`${shHead(T('Donner accès', 'Give access'))}<div class="sbd">${html}</div><div class="sft"><button class="btn primary block" data-act="pt-join">${T('Donner accès', 'Give access')}</button><button class="btn block ghost" data-act="close">${T('Annuler', 'Cancel')}</button></div>`, {fs: true, id: 'ptask', onclose: () => { ptAskO = null; }});
}
/* Bilan de la semaine : 4 notes de 1 à 5 et un mot */
const PT_CI = () => [['e', T('Énergie', 'Energy'), T('À plat', 'Drained'), T('En feu', 'Great')], ['s', T('Sommeil', 'Sleep'), T('Mauvais', 'Poor'), T('Excellent', 'Excellent')], ['f', T('Alimentation', 'Eating'), T('Difficile', 'Hard'), T('Comme prévu', 'On plan')], ['m', T('Stress', 'Stress'), T('Très calme', 'Very calm'), T('Très stressé', 'Very stressed')]];
let ptCiO = null;
function ptCiOpen() {
  const c = ptC(), wk = calendarWeekKey(new Date()); if (!c) return; ptCiO = {e: 0, s: 0, f: 0, m: 0, x: '', ...((c.ci || []).find(x => x.wk === wk) || {}), wk};
  modal(`${shHead(T('Bilan de la semaine', 'Weekly check-in'), esc(T(`Pour ${c.n}`, `For ${c.n}`)))}<div class="sbd">${PT_CI().map(([k, n, a, b]) => `<div class="ptci"><b>${n}</b><div class="ptcir" data-k="${k}" role="group" aria-label="${n}">${[1, 2, 3, 4, 5].map(v => `<button class="${ptCiO[k] === v ? 'on' : ''}" data-act="pt-ci-v" data-k="${k}" data-v="${v}" aria-label="${v} / 5">${v}</button>`).join('')}</div><div class="row between small muted"><span>${a}</span><span>${b}</span></div></div>`).join('')}
    <label for="ptcix">${T('Un mot (facultatif)', 'A note (optional)')}</label><textarea id="ptcix" class="short" maxlength="400" placeholder="${T('Ce qui a bien été, ce qui bloque…', 'What went well, what’s in the way…')}">${esc(ptCiO.x)}</textarea></div><div class="sft"><button class="btn primary block" data-act="pt-ci-ok">${T('Envoyer', 'Send')}</button></div>`, {fs: true, id: 'ptci'});
}
/* Carte du Profil : seulement si on a un entraîneur ou des clients */
function ptCard() {
  if (!ptC() && !ptP()) return ''; const n = ptC() ? ptMs.filter(m => !ptAck(m.id)).length : 0;
  return `<div class="ptcards">${ptC() ? `<button class="card row ptlink" data-act="go" data-v="mycoach">${ptAv(ptC().n, 'sm')}<span style="flex:1;text-align:left;min-width:0"><b>${T('Mon entraîneur', 'My coach')}</b><small class="muted">${esc(ptC().n)}</small></span>${n ? `<b class="ptbd">${n}</b>` : ''}<span class="chev">${CHEV}</span></button>` : ''}${ptP() ? `<button class="card row ptlink" data-act="go" data-v="clients"><span class="pti">${ic('users', 18)}</span><span style="flex:1;text-align:left"><b>${T('Mes clients', 'My clients')}</b></span><span class="chev">${CHEV}</span></button>` : ''}</div>`;
}
