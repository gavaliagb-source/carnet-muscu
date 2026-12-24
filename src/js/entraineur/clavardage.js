/* ===================== Entraîneur et clients : le clavardage, et prévenir l'autre =====================
   Aucune nouvelle collection : les mots de l'entraîneur sont dans coachs/{e}/m/{client} (lui seul écrit), les réponses du client dans SA fiche c/{client} (champ rp du résumé, lui seul écrit).
   Prévenir l'autre : un tout petit message de boîte de réception « pt » SANS contenu (ptPing) ; l'appli Android le lit même fermée (RLBgWorker), l'appli ouverte va chercher le vrai mot.
   Pas de photo ni de vidéo envoyée : un lien YouTube écrit dans le mot devient touchable. */
const PT_RPX = 500, PT_RPN = 20, ptDraft = {}, ptPg = {}; let ptLv = null;
const ptRpIn = v => sArr(v, PT_RPN).map(x => ({id: /^[a-z0-9]{4,24}$/i.test(x.id) ? String(x.id) : '', t: sNum(x.t), x: ptTxt(x.x, PT_RPX)})).filter(x => x.id && x.x);
const ptLink = t => esc(t).replace(/https:\/\/(?:www\.|m\.)?(?:youtube\.com|youtu\.be)\/[^\s<>"']+/g, u => `<a href="${u}" target="_blank" rel="noopener noreferrer">${u}</a>`);
/* Une ligne : bulle (mot) ou proposition. mine = écrit par celui qui regarde */
function ptBub(m, mine, st) { return `<div class="ptb${mine ? ' me' : ''}"><div class="ptbx">${m.ref ? `<small class="ptbr">${esc(m.ref)}</small>` : ''}${ptLink(m.x)}</div><small class="muted">${ptWhen(m.t)}${st || ''}</small></div>`; }
const ptProp = (m, tx, st) => `<div class="ptsent"><div class="row between small muted"><span>${ptWhen(m.t)}</span>${st}</div><div>${esc(tx)}${m.x ? `<p class="small" style="margin:4px 0 0">${ptLink(m.x)}</p>` : ''}</div></div>`;
function ptThrIn(L) { const n = L.length, O = L.sort((a, b) => a.t - b.t).map(x => x.h); return !n ? `<p class="small muted" style="margin:0">${T('Aucun message pour l’instant.', 'No messages yet.')}</p>` : n > 10 ? `<details><summary class="small muted">${T('Voir les messages précédents', 'See earlier messages')} (${n - 8})</summary>${O.slice(0, -8).join('')}</details>${O.slice(-8).join('')}` : O.join(''); }
/* Vue du client : ses réponses, les mots de l'entraîneur, et les propositions déjà répondues */
function ptThrC() {
  const c = ptC(); if (!c) return ''; const L = (c.rp || []).map(m => ({t: m.t, h: ptBub(m, 1)}));
  ptMs.forEach(m => { const a = ptAck(m.id); if (ptIsX(m)) L.push({t: m.t, h: ptBub(m.k === 'x' ? m : {...m, x: ptMsgTxt(m).replace(/^./, z => z.toUpperCase()), ref: ''}, 0)}); else if (a) L.push({t: m.t, h: ptProp(m, ptMsgTxt(m).replace(/^./, z => z.toUpperCase()), ptSt(a)) + (m.k === 'r' && a !== 'no' && !m.pg ? `<button class="btn sm" data-act="pt-ans" data-id="${m.id}" data-v="ok">${T('Revoir', 'View again')}</button>` : '')}); });
  return ptThrIn(L);
}
/* Vue de l'entraîneur */
function ptThrP(x) {
  const a = (x.o && x.o.a) || {}, L = ((x.o && x.o.rp) || []).map(m => ({t: m.t, h: ptBub(m, 0)}));
  (PTD.m[x.u] || []).forEach(m => L.push({t: m.t, h: m.k === 'x' ? ptBub(m, 1, a[m.id] ? ' · ' + T('Vu', 'Seen') : '') : ptProp(m, ptSentTxt(m), ptSt(a[m.id]) || `<span class="ptst">${T('Envoyé', 'Sent')}</span>`)})); return ptThrIn(L);
}
const ptIsX = m => m.k === 'x' || (m.k === 'd' && m.off); /* rien à répondre */
const ptSay = (u, ph) => `<div class="ptsay"><textarea id="ptsay" data-u="${esc(u)}" rows="1" maxlength="${PT_RPX}" placeholder="${ph}" aria-label="${ph}">${esc(ptDraft[u] || '')}</textarea><button class="btn primary" data-act="pt-say" data-u="${esc(u)}" aria-label="${T('Envoyer', 'Send')}">${ic('send', 18)}</button></div>`;
const ptChat = (u, body) => `<div class="card ptchat"><h3 style="margin:0 0 8px">${T('Messages', 'Messages')}</h3><div id="ptthr" aria-live="polite">${body}</div>${ptSay(u, T('Écrire un message', 'Write a message'))}</div>`;
const ptTyping = () => !!document.activeElement && ['ptsay', 'ptnote'].includes(document.activeElement.id);
/* Redessine : tout l'écran, ou seulement la conversation si la personne est en train d'écrire */
function ptRedraw() { if (modals.length) return; const v = cur().v; if (!['mycoach', 'client'].includes(v)) return; if (!ptTyping()) { render(); return; } const el = $('#ptthr'), x = v === 'client' ? ptCli(cur().u) : null; if (el && (v === 'mycoach' || x)) { el.innerHTML = v === 'mycoach' ? ptThrC() : ptThrP(x); try { iconize(el); } catch (e) {} } }
async function ptSayGo(b) {
  const t = $('#ptsay'), u = b.dataset.u, x = String((t && t.value) || '').trim().slice(0, PT_RPX); if (!x || b.disabled) return; b.disabled = true; let ok = false;
  if (u === 'me') { const c = ptC(); if (c) { c.rp = [...(c.rp || []), {id: uid().replace(/[^a-z0-9]/gi, '').slice(0, 20), t: Date.now(), x}].slice(-PT_RPN); save(); ok = true;
    ptSync(true).then(s => { if (s || ptAgain || ptBusy) ptPing(c.u, 'r'); else toast(T('Ce sera envoyé quand tu seras en ligne', 'It will be sent when you’re online')); }); } }
  else ok = await ptSend(u, {k: 'x', x});
  b.disabled = false; if (!ok) return; delete ptDraft[u]; if (t) { t.value = ''; t.style.height = ''; t.blur(); } ptRedraw();
}
/* Prévenir l'autre, sans rien dire de ce qui est écrit. Entraîneur → m (mot), p (proposition) ; client → r (réponse), b (bilan), n (nouveau client). Au plus un par 5 minutes */
async function ptPing(to, k) {
  if (PTD.demo || !to || Date.now() - (ptPg[to + k] || 0) < 3e5) return; const u = fbMe(); if (!u) return; ptPg[to + k] = Date.now(); const n = ['m', 'p'].includes(k) ? (ptP() || {}).n : myNm();
  try { await inboxAdd(to, inboxPayload(u.uid, n, {type: 'pt', k})); } catch (e) {}
}
/* Reçu : on ne croit pas le message, on va lire la fiche (une lecture). Si elle existe, c'est vraiment un client */
async function ptInbox(from, k) {
  if (!ptP() || !['r', 'b', 'n'].includes(k) || isBlk(from)) return; const me = await ptUser(); if (!me) return; let x = null; try { const d = await ptRace(ptCol(me.uid).collection('c').doc(from).get()); if (d.exists) x = ptRowOf(from, d.data() || {}); } catch (e) {} if (!x) return;
  if (PTD.L && !PTD.demo) PTD.L = [...PTD.L.filter(y => y.u !== from), x]; if (cur().v === 'client' && cur().u === from && !document.hidden) return;
  ptNews(x).forEach(t => { if (!S.active) toast(t, true, false); }); bellUpd(); if (cur().v === 'clients' && !modals.length) ptListDraw();
}
/* Ce qui est nouveau chez un client, dans le centre de notifications (jamais le contenu) */
function ptNews(x) {
  const O = [], add = (key, txt) => { if (notifAdd({type: 'pt', k: 'c', key, uid: x.u, name: x.n, txt})) O.push(txt); };
  ptAlerts(x).forEach(a => { if (a.k === 'new') add('ptn:' + x.u + ':' + Math.round(x.t0 / 1000), T(`${x.n} est maintenant ton client`, `${x.n} is now your client`)); else if (a.k === 'ci') add('ptc:' + x.u + ':' + x.o.ci[x.o.ci.length - 1].wk, T(`${x.n} a envoyé son bilan de la semaine`, `${x.n} sent their weekly check-in`)); else if (a.k === 'msg') add('ptr:' + x.u + ':' + x.o.rp[x.o.rp.length - 1].id, T(`${x.n} t’a répondu`, `${x.n} replied to you`)); }); return O;
}
/* Sans partage entre amis, la boîte n'est pas écoutée : on lit seulement nos messages, au démarrage et au retour */
async function ptInboxOnce(u) { if (fbInbox) return; try { const q = await ptRace(fbDb().collection('inbox').doc(u.uid).collection('m').where('type', '==', 'pt').limit(20).get()); for (const d of q.docs) { const m = d.data() || {}; if (m.type !== 'pt') continue; const f = sUid(m.from); d.ref.delete().catch(() => {}); if (f) await ptInbox(f, sStr(m.k, 1)); } } catch (e) {} }
/* L'entraîneur regarde une fiche : elle se met à jour toute seule (un document écouté, coupé en quittant l'écran) */
function ptLiveOff() { const L = ptLv; ptLv = null; if (L && L.off) try { L.off(); } catch (e) {} }
function ptLive(u) {
  if (PTD.demo || !u || u === 'me') { ptLiveOff(); return; } if (ptLv && ptLv.u === u) return; ptLiveOff(); const me = fbMe(); if (!me || !ptP()) return; const L = ptLv = {u, off: null};
  const off = ptCol(me.uid).collection('c').doc(u).onSnapshot(d => { if (ptLv !== L) return; if (cur().v !== 'client' || cur().u !== u) { ptLiveOff(); return; }
    if (!d.exists) { PTD.L = (PTD.L || []).filter(x => x.u !== u); ptLiveOff(); if (!modals.length) render(); return; }
    const x = ptRowOf(u, d.data() || {}), o = ptCli(u); if (!x || !o || x.raw === o.raw) return; PTD.L = PTD.L.map(y => y.u === u ? x : y); ptSeenP(x); ptRedraw(); }, () => { if (ptLv === L) ptLv = null; });
  if (ptLv === L) L.off = off; else try { off(); } catch (e) {}
}
function ptSeenP(x) { const P = ptP(); x.seen = Date.now(); if (P && !PTD.demo) { P.seen = {...(P.seen || {}), [x.u]: x.seen}; save(); } }
document.addEventListener('input', e => { const t = e.target; if (!t || t.id !== 'ptsay') return; ptDraft[t.dataset.u] = t.value; t.style.height = ''; t.style.height = Math.min(140, t.scrollHeight + 2) + 'px'; });
/* Au clavier d'un ordinateur, Entrée envoie et Maj+Entrée change de ligne */
document.addEventListener('keydown', e => { if (e.key !== 'Enter' || e.shiftKey || e.isComposing || !e.target || e.target.id !== 'ptsay' || !matchMedia('(pointer:fine)').matches) return; e.preventDefault(); const b = document.querySelector('[data-act="pt-say"]'); if (b) ptSayGo(b); });
