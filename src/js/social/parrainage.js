/* ---------- Parrainage : un nouveau venu qui rejoint grâce à toi = de l'Or pour vous deux (de l'XP avant l'économie v2) ---------- */
const refNew = () => !S.refBy && FRS().list.length === 0 && S.history.length < 5;
const refCount = () => xpRaw().filter(x => x.k === 'ref').length + Object.values(S.xpbOld || {}).reduce((a, b) => a + (+(b.c || {}).ref || 0), 0);
function refWin(id, name) { // je suis le parrain : mon ami vient d'arriver
  if (!giveGold('ref', sUid(id), GOLD2.ref, T(`${name || 'Ton ami'} t'a rejoint! +${GOLD2.ref} Or`, `${name || 'Your friend'} joined you! +${GOLD2.ref} Gold`))) return;
  const n = refCount(), t = n === 1 ? 'ref0' : n === 3 ? 'ref1' : n === 10 ? 'ref2' : ''; if (t) setTimeout(() => notice(T('Nouveau titre débloqué : ', 'New title unlocked: ') + titleOf(t)), 2600);
}
function refWelcome(id, name) { giveGold('refw', sUid(id), GOLD2.ref, T(`Bienvenue! ${name || 'Ton ami'} t'a invité : +${GOLD2.ref} Or`, `Welcome! ${name || 'Your friend'} invited you: +${GOLD2.ref} Gold`)); }
const refLine = () => `<p class="small muted" style="margin:10px 0 0">${T(`Un ami qui découvre Runelift grâce à toi : <b>+${GOLD2.ref} Or</b> pour vous deux.`, `A friend who discovers Runelift through you: <b>+${GOLD2.ref} Gold</b> for both of you.`)}${ib(T('Inviter des amis', 'Inviting friends'), T(`Ça compte quand ton ami t'envoie sa toute première demande d'ami, avant sa 5e séance, et que tu l'acceptes. Chacun reçoit ${GOLD2.ref} Or. Titres : Recruteur (1 ami), Rassembleur (3 amis), Chef de clan (10 amis).`, `It counts when your friend sends you their very first friend request, before their 5th workout, and you accept it. You both get ${GOLD2.ref} Gold. Titles: Recruiter (1 friend), Rallier (3 friends), Clan chief (10 friends).`))}${refCount() ? ' · ' + T(`${refCount()} recruté${refCount() > 1 ? 's' : ''}`, `${refCount()} recruited`) : ''}</p>`;
async function frReqSend(id, name, h) {
  const u = fbMe(), fr = FRS(); if (!u) return; if (id === u.uid) { toast(T('😄 C\'est toi!', '😄 That\'s you!')); return; }
  const c = 'fb:' + id; if (fr.list.some(f => f.c === c)) { toast(T('Vous êtes déjà amis', 'Already friends')); return; }
  if ((fr.reqIn || []).some(r => r.uid === id)) return frReqAccept(id);
  const ref = refNew() ? 1 : 0; if (ref) S.refBy = id;
  fr.reqOut = (fr.reqOut || []).filter(r => r.uid !== id); fr.reqOut.push({uid: id, name: name || '', h: h || '', t: new Date().toISOString()}); save(); fbAllowSync();
  try { const msg = inboxPayload(u.uid, myNm(), {type: 'req', h: myH()});
    if (ref) { try { await inboxAdd(id, {...msg, ref: 1}); } catch (e) { await inboxAdd(id, msg); } } else await inboxAdd(id, msg); /* règles qui refusent « ref » : la demande part quand même */ toast(T(`📨 Demande envoyée${name ? ' à ' + name : ''}`, `📨 Request sent${name ? ' to ' + name : ''}`)); }
  catch (e) { /* pas partie : on ne la montre pas comme envoyée, et le parrainage reste possible */
    fr.reqOut = fr.reqOut.filter(r => r.uid !== id); if (ref) delete S.refBy; save(); fbAllowSync();
    toast(/inbox-full|permission|insufficient/i.test(String((e && (e.code || e.message)) || '')) ? T('⚠️ Cette personne ne peut pas recevoir de demande pour le moment : réessaie demain', '⚠️ This person can’t receive requests right now: try again tomorrow') : T('⚠️ Demande non envoyée : vérifie ta connexion Internet', '⚠️ Request not sent: check your Internet connection')); }
  frSearchRender();
}
async function frReqAccept(id) {
  const fr = FRS(), r = (fr.reqIn || []).find(x => x.uid === id) || {uid: id}, c = 'fb:' + id, u = fbMe();
  fr.reqIn = (fr.reqIn || []).filter(x => x.uid !== id); fr.reqOut = (fr.reqOut || []).filter(x => x.uid !== id);
  if (!fr.list.some(f => f.c === c)) { fr.list.push({c, n: r.name || '…', add: new Date().toISOString()}); if (r.ref) refWin(id, r.name); }
  NOTIFS().forEach(n => { if (n.key === 'req:' + id) { n.read = true; n.done = 'ok'; } }); save(); fbAllowSync(); fbWatch();
  if (u) try { await inboxAdd(id, inboxPayload(u.uid, myNm(), {type: 'acc', h: myH()})); } catch (e) {}
  notice(T(`✅ ${r.name || ''} est maintenant ton ami`, `✅ ${r.name || ''} is now your friend`).replace('  ', ' ')); const p = document.getElementById('reqpop'); if (p) p.remove(); bellUpd(); if (['friends', 'notifs'].includes(cur().v) && !modals.length) render();
}
function frReqDecline(id) {
  const fr = FRS(); fr.reqIn = (fr.reqIn || []).filter(x => x.uid !== id); NOTIFS().forEach(n => { if (n.key === 'req:' + id) { n.read = true; n.done = 'no'; } }); save(); bellUpd(); if (['friends', 'notifs'].includes(cur().v) && !modals.length) render();
}
function giShow(n, manual = false) {
  if (document.getElementById('reqpop') || !manual && (S.active || !S.settings.onboarded)) return;
  const o = document.createElement('div'); o.id = 'reqpop'; o.className = 'reqpop';
  o.innerHTML = `<div class="row" style="gap:10px"><span class="frav sm">${esc((n.name || '?')[0].toUpperCase())}</span><div style="flex:1;min-width:0"><b>${esc(n.name || '')}</b><div class="muted small">${T('t\'invite dans la guilde', 'invites you to the guild')} « ${esc(n.gn || '')} »</div></div></div>
    <div class="row" style="gap:8px;margin-top:10px"><button class="btn primary sm" style="flex:1" data-act="gi-ok" data-id="${esc(n.id)}">${T('Accepter', 'Accept')}</button><button class="btn sm" style="flex:1" data-act="gi-no" data-id="${esc(n.id)}">${T('Refuser', 'Decline')}</button></div>`;
  document.body.appendChild(o); if (S.settings.haptic !== false) haptic([40, 30, 40]); setTimeout(() => { if (o.isConnected) o.remove(); }, 15000);
}
async function giAnswer(id, ok) {
  const n = NOTIFS().find(x => x.id === id), p = document.getElementById('reqpop'); if (p) p.remove(); if (!n || n.done) return;
  if (!ok) { n.done = 'no'; n.read = true; saveLocal(); bellUpd(); render(); return; }
  if (S.guild) { toast(T('Quitte d\'abord ta guilde actuelle', 'Leave your current guild first')); return; }
  try { await gldJoin(n.gid); n.done = 'ok'; n.read = true; saveLocal(); toast(T('Tu as rejoint la guilde!', 'You joined the guild!')); }
  catch (e) { toast('⚠️ ' + (e.message || e)); return; }
  bellUpd(); render();
}
function reqShow(r) {
  if (S.active || document.getElementById('reqpop') || !S.settings.onboarded) return;
  const o = document.createElement('div'); o.id = 'reqpop'; o.className = 'reqpop';
  o.innerHTML = `<div class="row" style="gap:10px"><span class="frav sm">${esc((r.name || '?')[0].toUpperCase())}</span><div style="flex:1;min-width:0"><b>${esc(r.name || '')}</b> ${r.h ? `<span class="muted small">@${esc(r.h)}</span>` : ''}<div class="muted small">${T('veut être ton ami', 'wants to be your friend')}</div></div></div>
    <div class="row" style="gap:8px;margin-top:10px"><button class="btn primary sm" style="flex:1" data-act="req-ok" data-u="${esc(r.uid)}">${T('Accepter', 'Accept')}</button><button class="btn sm" style="flex:1" data-act="req-later">${T('Plus tard', 'Later')}</button></div>`;
  document.body.appendChild(o); if (S.settings.haptic !== false) haptic([40, 30, 40]); setTimeout(() => { if (o.isConnected) o.remove(); }, 12000);
}
/* Message reçu dans ma boîte (Firebase) */
function fbInboxMsg(m, me) {
  m = safeIn(m); if (!m || typeof m !== 'object' || Array.isArray(m)) return;
  const fr = FRS(), from = sUid(m.from); if (!from || from === me || isBlk(from)) return;
  m.type = sStr(m.type, 10); m.h = sH(m.h); m.name = sName(m.name, m.h); m.e = sStr(m.e, 8); m.t = sStr(m.t, 40); m.id = sStr(m.id, 80); m.k = sStr(m.k, 12); m.gid = sStr(m.gid, 6).toUpperCase().replace(/[^A-Z0-9]/g, ''); m.gn = sStr(m.gn, 30); m.ref = m.ref === 1 && m.type === 'req' ? 1 : 0;
  if (m.type === 'pt') { ptInbox(from, m.k).catch(() => {}); return; } /* entraîneur et clients : la fiche est vérifiée avant de croire le message */
  const c = 'fb:' + from, isFr = fr.list.some(f => f.c === c);
  if (!isFr && !['req', 'add', 'acc'].includes(m.type)) return; // encouragements et défis : seulement entre amis
  if (m.type === 'gi') { if (m.gid.length !== 6 || (S.guild && S.guild.id === m.gid)) return; if (notifAdd({type: 'gi', key: 'gi:' + from + ':' + m.gid, uid: from, name: m.name, gid: m.gid, gn: m.gn})) { toast(T(`🛡️ ${m.name} t'invite dans la guilde « ${m.gn} »`, `🛡️ ${m.name} invites you to the guild "${m.gn}"`), true, false); const n = NOTIFS().find(x => x.key === 'gi:' + from + ':' + m.gid); if (n) giShow(n); } return; }
  if (m.type === 'sh') { /* 12.227.0 : un ami me partage une routine, un programme, un minuteur ou des étirements (contenu dans shares/<id>) */
    const n = sStr(m.n, 60); if (!/^[A-Za-z0-9]{8}$/.test(m.id) || !['r', 'f', 't', 's', 'c', 'm'].includes(m.k)) return;
    /* le même contenu garde le même lien : l'heure de l'envoi est dans la clé, sinon un partage renvoyé était jeté sans rien dire */
    const old = NOTIFS().findIndex(x => x.type === 'sh' && x.uid === from && x.sid === m.id && !String(x.key).endsWith(':' + m.t)); if (old >= 0) NOTIFS().splice(old, 1);
    if (notifAdd({type: 'sh', key: 'sh:' + from + ':' + m.id + ':' + m.t, uid: from, name: m.name, k: m.k, sid: m.id, txt: n})) { if (S.active) toast(T(`${m.name} te partage ${SH_KIND(m.k)}`, `${m.name} shared ${SH_KIND(m.k)}`), true, false); else shInShow({name: m.name, k: m.k, n, id: m.id}); }
    return; }
  if (m.type === 'cheer') { const nid = uid(); notifAdd({id: nid, type: 'cheer', name: m.name, e: m.e || '🔥', uid: from}); cheerShow(Object.assign({}, m, {from, nid})); return; }
  if (m.type === 'ty') { if (Date.now() - new Date(m.t || 0) > 7 * 864e5) return; if (notifAdd({type: 'ty', key: 'ty:' + from + ':' + m.t, name: m.name, uid: from, t: m.t})) toast(T(`${m.name} te remercie pour ton encouragement`, `${m.name} thanks you for the cheer`), true, false); return; }
  if (m.type === 'go') { if (Date.now() - new Date(m.t || 0) < 3 * 3600e3 && !S.active) { const rn = sStr(m.rn, 40); toast(rn ? T(`${m.name} commence sa séance : ${rn}`, `${m.name} is starting a workout: ${rn}`) : T(`${m.name} commence sa séance`, `${m.name} is starting a workout`), true, false); } return; }
  if (m.type === 'add' || m.type === 'req') {
    if (isFr) { if (m.type === 'req') inboxAdd(from, inboxPayload(me, (S.settings.name || '').trim(), {type: 'acc', h: myH()})).catch(() => {}); return; }
    if ((fr.reqOut || []).some(r => r.uid === from)) { fr.reqIn = (fr.reqIn || []).concat([{uid: from, name: m.name, h: m.h || '', t: m.t, ...(m.ref ? {ref: 1} : {})}]); frReqAccept(from); return; } // demande croisée : amis direct
    fr.reqIn = (fr.reqIn || []).filter(r => r.uid !== from); fr.reqIn.push({uid: from, name: m.name || '', h: m.h || '', t: m.t || new Date().toISOString(), ...(m.ref ? {ref: 1} : {})}); save();
    notifAdd({type: 'req', key: 'req:' + from, uid: from, name: m.name, h: m.h || ''}); reqShow({uid: from, name: m.name, h: m.h}); return;
  }
  if (m.type === 'gage') {
    const c = chList().find(x => x.id === m.id);
    if (m.id && (!c || c.other === 'fb:' + from && ggOf(c) && c.st === 'on' && Date.now() >= +new Date(c.until))) notifAdd({type: 'gg', key: 'ggt:' + m.id, chid: m.id, name: m.name,
      txt: T(`${m.name} a accompli son gage`, `${m.name} completed their forfeit`)});
    return;
  }
  if (m.type === 'ch') { notifAdd({type: 'ch', key: 'ch:' + m.id, uid: from, name: m.name, k: m.k, chid: m.id}); toast(T(`⚔️ ${m.name} te lance un défi!`, `⚔️ ${m.name} challenges you!`), true, false); setTimeout(() => { try { frLoad(true); } catch (e) {} }, 500); return; }
  if (m.type === 'chx') { const e = CH_TX.includes(m.e) ? m.e : '👀'; notifAdd({type: 'chx', key: 'chx:' + m.id + ':' + (m.t || Date.now()), uid: from, name: m.name, e, chid: m.id}); toast(`${m.name} : ${e}`, true, false); return; }
  if (m.type === 'chr') { const txt = m.k === 'w' ? T(`${m.name} est au bout de votre course!`, `${m.name} finished your race!`) : T(`${m.name} est à la moitié de votre course`, `${m.name} is halfway through your race`); if (notifAdd({type: 'gg', key: `chr:${m.id}:${m.k === 'w' ? 'w' : 'h'}`, uid: from, name: m.name, chid: m.id, txt})) toast(txt, true, false); setTimeout(() => { try { frLoad(true); } catch (e) {} }, 500); return; } /* 12.300.0 : course « Premier à… » */
  if (m.type === 'cha' || m.type === 'chn') { notifAdd({type: m.type, key: m.type + ':' + m.id, uid: from, name: m.name, k: m.k, chid: m.id}); toast(m.type === 'cha' ? T(`⚔️ ${m.name} a accepté ton défi!`, `⚔️ ${m.name} accepted your challenge!`) : T(`${m.name} a refusé ton défi`, `${m.name} declined your challenge`), true, false); setTimeout(() => { try { frLoad(true); } catch (e) {} }, 500); return; }
  if (m.type === 'acc') {
    if (!isFr && !(fr.reqOut || []).some(r => r.uid === from)) return; // je ne lui ai rien demandé : personne ne peut s'ajouter tout seul à mes amis
    fr.reqOut = (fr.reqOut || []).filter(r => r.uid !== from);
    if (!isFr) { fr.list.push({c, n: m.name || '…', add: new Date().toISOString()}); save(); setTimeout(fbWatch, 0); }
    if (S.refBy === from) refWelcome(from, m.name);
    fbAllowSync(); notifAdd({type: 'acc', key: 'acc:' + from, name: m.name, h: m.h || '', uid: from}); toast(T(`🤝 ${m.name} a accepté ta demande d'ami`, `🤝 ${m.name} accepted your friend request`), true, false);
  }
}
/* Notifs tirées des cartes des amis : réactions, commentaires */
