function notifScan() {
  const fr = FRS(); if (!fr.file) return; const first = !S.notifInit;
  fr.list.forEach(f => { const d = frData[f.c] && frData[f.c].d; if (!d) return;
    (d.re || []).forEach(x => { if (x.to !== fr.file || x.d && Date.now() - new Date(x.d) > 30 * 864e5) return; const hs = S.history.find(y => y.id === x.s); notifAdd({type: 'react', key: 'r:' + f.c + ':' + x.s + ':' + x.e, name: d.name, e: x.e, s: x.s, c: f.c, txt: hs ? hs.routineName || '' : '', t: x.d || new Date().toISOString()}, first); });
    (d.cm || []).forEach(x => { if (x.to !== fr.file || x.d && Date.now() - new Date(x.d) > 30 * 864e5) return; notifAdd({type: 'cmt', key: 'c:' + f.c + ':' + (x.d || x.t), name: d.name, txt: x.t, s: x.s, c: f.c, t: x.d || new Date().toISOString()}, first); }); });
  if (first) { S.notifInit = 1; saveLocal(); }
}
function notifLine(n) {
  const nm = `<b>${esc(n.name || '')}</b>`;
  const txt = n.type === 'cheer' ? T(`${nm} t'a envoyé ${esc(n.e || '🔥')} pendant ta séance`, `${nm} sent you ${esc(n.e || '🔥')} during your workout`)
    : n.type === 'raid' ? T(`${nm} a lancé ${esc(n.txt || '')} sur le boss : ${n.bl ? 'bloqué, ' : n.cr ? 'critique! ' : ''}−${(+n.d || 0).toLocaleString(LOC())}`, `${nm} used ${esc(n.txt || '')} on the boss: ${n.bl ? 'blocked, ' : n.cr ? 'critical! ' : ''}−${(+n.d || 0).toLocaleString(LOC())}`)
    : n.type === 'raide' ? T(`Raid : ${nm} est enragé et bloque plus souvent!`, `Raid: ${nm} is enraged and blocks more often!`)
    : n.type === 'rah' ? T(`Raid : ${nm} a regagné ${(+n.d || 0).toLocaleString(LOC())} PV. Personne ne s'est battu depuis 2 jours.`, `Raid: ${nm} healed ${(+n.d || 0).toLocaleString(LOC())} HP. Nobody fought for 2 days.`)
    : n.type === 'dungeon' ? `<b>${T('Défi de la semaine', 'Weekly challenge')}</b><br>${esc(n.txt)}`
    : n.type === 'reward' ? `<b>${esc(n.name)}</b><br>${esc(n.txt)}`
    : n.type === 'egg' || n.type === 'gg' || n.type === 'chl' ? esc(n.txt || '')
    : n.type === 'ty' ? T(`${nm} te remercie pour ton encouragement`, `${nm} thanks you for your cheer`)
    : n.type === 'react' && n.actors?.length > 1 ? T(`${n.actors.length} amis ont réagi à ${n.txt ? 'ton ' + esc(n.txt) : 'ta séance'} · ${n.actors.map(x => esc(x.e)).join(' ')}`, `${n.actors.length} friends reacted to ${n.txt ? 'your ' + esc(n.txt) : 'your workout'} · ${n.actors.map(x => esc(x.e)).join(' ')}`)
    : n.type === 'react' ? T(`${nm} a réagi ${esc(n.e || '')} à ${n.txt ? 'ton ' + esc(n.txt) : 'ta séance'}`, `${nm} reacted ${esc(n.e || '')} to ${n.txt ? 'your ' + esc(n.txt) : 'your workout'}`)
    : n.type === 'cmt' ? T(`${nm} a commenté : « ${esc(n.txt || '')} »`, `${nm} commented: “${esc(n.txt || '')}”`)
    : n.type === 'sh' ? T(`${nm} te partage ${SH_KIND(n.k)}${n.txt ? ' « ' + esc(n.txt) + ' »' : ''}`, `${nm} shared ${SH_KIND(n.k)}${n.txt ? ' “' + esc(n.txt) + '”' : ''}`)
    : n.type === 'acc' ? T(`${nm} a accepté ta demande d'ami 🤝`, `${nm} accepted your friend request 🤝`)
    : n.type === 'ch' ? (n.done === 'ok' ? T(`Défi accepté contre ${nm}`, `Challenge accepted against ${nm}`) : n.done === 'no' ? T(`Défi de ${nm} refusé`, `Challenge from ${nm} declined`) : T(`${nm} te lance un défi ⚔️`, `${nm} challenges you ⚔️`))
    : n.type === 'gi' ? (n.done === 'ok' ? T(`Tu as rejoint « ${esc(n.gn || '')} »`, `You joined "${esc(n.gn || '')}"`) : n.done === 'no' ? T(`Invitation de ${nm} refusée`, `Invite from ${nm} declined`)
      : T(`${nm} t’invite dans « ${esc(n.gn || '')} »`, `${nm} invites you to "${esc(n.gn || '')}"`))
    : n.type === 'chx' ? T(`${nm} te provoque ${esc(n.e || '')} dans votre défi`, `${nm} taunts you ${esc(n.e || '')} in your challenge`)
    : n.type === 'cha' ? T(`${nm} a accepté ton défi ⚔️`, `${nm} accepted your challenge ⚔️`) : n.type === 'chn' ? T(`${nm} a refusé ton défi`, `${nm} declined your challenge`)
    : n.type === 'req' ? (n.done === 'ok' ? T(`Tu es maintenant ami avec ${nm}`, `You're now friends with ${nm}`) : n.done === 'no' ? T(`Demande de ${nm} refusée`, `Request from ${nm} declined`) : T(`${nm} veut être ton ami`, `${nm} wants to be your friend`)) : esc(n.txt || '');
  const avatar = n.type === 'egg' ? eggImg(S.egg ? S.egg.bi : 0, 32) :
    `<span class="frav sm">${n.name ? esc(n.name[0].toUpperCase()) : ic(n.type === 'reward' ? 'trophy' : 'bell', 16)}</span>`;
  return `<div class="ntf${n.read ? '' : ' unread'}"><button class="ntf-hit row" data-act="ntf-open" data-id="${esc(n.id)}">
    ${avatar}<span class="small" style="flex:1;min-width:0"><span class="ntf-message">${txt}</span><span class="muted" style="display:block">${frAgo(n.t)}</span></span>
    ${n.read ? '' : '<i class="ndot"></i>'}<span class="muted" aria-hidden="true">›</span></button>
    ${(n.type === 'cheer' || n.type === 'react' && !n.actors?.length) && (n.uid || n.c) ? thankBtn(n) : ''}</div>`;
}
/* Ouvrir la séance (ou photo) que l'ami a likée ou commentée */
function notifSid(n) {
  if (n.s) return n.s;
  if (n.type === 'react' && n.key) { const p = n.key.split(':'); return p[p.length - 2]; }
  if (n.type === 'cmt') { const fr = FRS(); let sid = null; fr.list.forEach(f => { const d = frData[f.c] && frData[f.c].d; (d && d.cm || []).forEach(x => { if (x.to === fr.file && x.t === n.txt) sid = x.s; }); }); return sid; }
  return null;
}
function mySessOpen(sid) {
  const fr = FRS(), h = S.history.find(x => x.id === sid), ph = !h && (S.photos || []).find(x => x.id === sid);
  if (!h && !ph) { toast(T('Cette séance n\'existe plus', 'This workout no longer exists')); return; }
  const re = frReacts(fr.file, sid), cs = frComments(fr.file, sid);
  if (ph) setTimeout(phFill, 0);
  modal(`<div class="row between"><h2 style="margin:0">${h ? esc(h.routineName) : '📸 ' + T('Ta photo', 'Your photo')}</h2><button class="btn sm" data-act="close">✕</button></div>
    <p class="muted small" style="margin:2px 0 10px">${dateFr(h ? h.date : ph.d + 'T12:00')}${h ? ` · ${hm(h.duration)} · ${h.exercises.length} ${T('exercices', 'exercises')}` : ''}</p>
    ${h ? `<ul class="exlist" style="margin:0 0 6px">${h.exercises.slice(0, 10).map(e => `<li><span class="row" style="gap:8px">${thumb(e.name, 26)}<span>${exl(e.name)} <span class="muted small">· ${work(e.sets).length} ${T('séries', 'sets')}</span></span></span></li>`).join('')}${h.exercises.length > 10 ? `<li class="muted small">+ ${h.exercises.length - 10}</li>` : ''}</ul>` : `<img data-ph="${ph.id}" alt="" style="width:100%;max-height:260px;object-fit:cover;border-radius:12px;display:block;background:var(--card2);min-height:120px">`}
    ${Object.keys(re).length ? `<div class="sec-t">${T('RÉACTIONS', 'REACTIONS')}</div>${Object.entries(re).map(([e, w]) => `<div class="small" style="margin:4px 0"><span style="font-size:18px;vertical-align:middle">${esc(e)}</span> ${w.map(esc).join(', ')}</div>`).join('')}` : ''}
    <div class="sec-t">${T('COMMENTAIRES', 'COMMENTS')}</div>${cs.length ? cs.map(c => `<div class="frcm" style="margin-top:6px"><b>${esc(c.n)}</b> <span class="muted small">· ${c.d ? frAgo(c.d) : ''}</span><br>${esc(c.t)}</div>`).join('') : `<p class="muted small" style="margin:4px 0">${T('Pas encore de commentaire.', 'No comments yet.')}</p>`}
    <textarea id="cmin" maxlength="200" rows="2" style="margin-top:10px" placeholder="${T('Répondre…', 'Reply…')}" data-noic></textarea>
    <button class="btn primary block" style="margin-top:8px" data-act="fr-cm-send" data-c="${esc(fr.file)}" data-s="${esc(sid)}">${T('Envoyer', 'Send')}</button>`);
}
function reqRow(r) { return `<div class="ntf unread"><span class="frav sm">${esc((r.name || '?')[0].toUpperCase())}</span><div style="flex:1;min-width:0"><b>${esc(r.name || '')}</b> ${r.h ? `<span class="muted small">@${esc(r.h)}</span>` : ''}<div class="muted small">${T('veut être ton ami', 'wants to be your friend')} · ${frAgo(r.t)}</div></div></div>
  <div class="row" style="gap:8px;margin:-2px 0 10px"><button class="btn primary sm" style="flex:1" data-act="req-ok" data-u="${esc(r.uid)}">${T('Accepter', 'Accept')}</button><button class="btn sm" style="flex:1" data-act="req-no" data-u="${esc(r.uid)}">${T('Refuser', 'Decline')}</button></div>`; }
function focusNotifTarget(selector, expand = false) {
  const target = document.querySelector(selector);
  if (!target) return false;
  if (expand && target.tagName === 'DETAILS') target.open = true;
  target.classList.add('ntf-focus');
  target.scrollIntoView({block: 'nearest'});
  return true;
}
function focusRaidNotice() {
  if (!cur().focusRaidCombo) return;
  if (focusNotifTarget('[data-raid-combo]')) cur().focusRaidCombo = false;
  else focusNotifTarget('.raidbox');
}
function notifOpen(id) {
  const n = notifEntries().find(entry => entry.id === id);
  if (!n) return;
  n.read = true;
  saveLocal(true);
  if (n.type === 'sh') { bellUpd(); if (/^[A-Za-z0-9]{8}$/.test(n.sid || '')) shOpen(n.sid); return; }
  const {view, target, id: entity} = notifDestination(n);
  if (view === 'friends') {
    setRoot('friends');
    if (target === 'challenge') cur().challenge = entity;
    if (target === 'requests') cur().friendRequests = true;
    render();
    window.scrollTo(0, 0);
    if (target === 'requests') {
      if (!focusNotifTarget('[data-friend-requests]')) focusNotifTarget('.frlist, .frfind');
    } else if (target === 'challenge') {
      const find = () => entity && focusNotifTarget(`[data-challenge-id="${CSS.escape(entity)}"]`);
      if (!find()) {
        focusNotifTarget('[data-challenges]');
        if (entity) frLoad(true).then(() => {
          if (cur().v !== 'friends' || cur().challenge !== entity) return;
          render();
          find();
        }).catch(() => {});
      }
    }
    hSync();
    return;
  }
  if (target === 'workout') {
    setRoot('profile');
    go(view, {focusWorkout: entity});
    if (entity && !focusNotifTarget(`details[data-hid="${CSS.escape(entity)}"]`, true) &&
        (S.photos || []).some(x => x.id === entity)) mySessOpen(entity);
    return;
  }
  if (target === 'chests') armTab = 'chest';
  if (['guild', 'graid', 'garmory', 'gquests', 'gleague'].includes(view)) setRoot('guild');
  if (view === 'guild') { render(); window.scrollTo(0, 0); hSync(); }
  else {
    go(view, {focusRaidCombo: target === 'combo'});
    if (target === 'combo') focusRaidNotice();
  }
  if (target === 'chests') focusNotifTarget('#app .chbtn, #app .armbody');
  if (target === 'invite' && !n.done) giShow(n, true);
  if (target === 'egg') eggInfo();
}
function notifRestorePending() {
  const add = n => { if (!NOTIFS().some(x => x.key === n.key) && !Object.hasOwn(S.notifSeen || {}, n.key)) notifAdd(n); };
  for (const r of FRS().reqIn || []) add({type: 'req', key: 'req:' + r.uid, uid: r.uid, name: r.name, t: r.t || new Date().toISOString()});
  for (const c of chInvites()) add({type: 'ch', key: 'ch:' + c.id, chid: c.id, name: ggFriendName(c), k: c.k, t: c.c0});
}
function vNotifs() {
  (S.appMessages || []).forEach(n => { if (!n.id) n.id = uid(); });
  notifTrim();
  const list = notifEntries();
  return `<div class="row between" style="margin:0 0 10px"><span class="small muted">${T('Récent', 'Recent')}</span>
    <button class="btn sm" data-act="ntf-read-all" ${list.some(x => !x.read) ? '' : 'disabled'}>${T('Tout marquer comme lu', 'Mark all as read')}</button></div>
    ${list.length ? list.map(notifLine).join('') : `<p class="muted center" style="margin:30px 0">${T('Rien de nouveau pour l’instant.', 'Nothing new yet.')}</p>`}`;
}
/* Recherche d'amis par @pseudo ou par nom */
var frsT = null, frsRes = [], frsQ = '';
function frSearch() {
  clearTimeout(frsT); const i = $('#frsq'); if (!i) return; const raw = i.value.trim(), q = hNorm(raw), qn = norm(raw.replace(/^@/, '')).trim();
  if (frCodeOf(raw) && !/^@/.test(raw)) { frsRes = []; frsQ = ''; const r = $('#frsr'); if (r) r.innerHTML = `<button class="btn primary block" data-act="fr-add-ok">${T('Ajouter avec ce code', 'Add with this code')}</button>`; return; }
  if (q.length < 2) { frsRes = []; frsQ = ''; frSearchRender(); return; }
  frsT = setTimeout(async () => { try { let u = await fbSignIn(false); if (!u) try { u = await fbSignIn(true); } catch (e) {} // connexion silencieuse avant de chercher
    if (!u) { const r = $('#frsr'); if (r) r.innerHTML = `<p class="muted small center" style="margin:10px 0">${T('Reconnecte-toi pour chercher tes amis.', 'Sign in again to search for friends.')}</p><button class="btn primary block" data-act="frs-login">${T('Se reconnecter', 'Sign in')}</button>`; return; }
    const db = fbDb(), col = db.collection('handles'), FP = firebase.firestore.FieldPath.documentId();
    const [a, b] = await Promise.all([col.where(FP, '>=', q).where(FP, '<', q + '').limit(8).get(), qn.length >= 2 ? col.where('nl', '>=', qn).where('nl', '<', qn + '').limit(8).get() : Promise.resolve({docs: []})]);
    const me = fbMe(), seen = new Set(); frsRes = [...a.docs, ...b.docs].map(d => safeHandle(d.id, d.data())).filter(x => x && (!me || x.uid !== me.uid) && !isBlk(x.uid) && !seen.has(x.uid) && seen.add(x.uid)).slice(0, 10); frsQ = q; frSearchRender();
  } catch (e) {
    if (e.code === 'permission-denied') { // la recherche par liste est bloquée par les règles : on essaie au moins le @pseudo exact
      try { const d = await fbDb().collection('handles').doc(q).get(), me = fbMe(), x = d.exists ? safeHandle(d.id, d.data()) : null;
        frsRes = x && (!me || x.uid !== me.uid) ? [x] : []; frsQ = q; frSearchRender();
        const r = $('#frsr'); if (r && !frsRes.length) r.innerHTML = `<p class="muted small center" style="margin:14px 0">${T('Aucun pseudo exact', 'No exact username')} « @${esc(q)} ».<br>${T('Pour l\'instant, tape le @pseudo complet de ton ami (la recherche par nom sera bientôt réactivée).', 'For now, type your friend\'s full @username (search by name will be back soon).')}</p>`;
        return; } catch (e2) {}
    }
    const r = $('#frsr'); if (r) r.innerHTML = `<p class="muted small">⚠️ ${e.code === 'permission-denied' ? T('Recherche indisponible pour le moment. Demande le code ami de ton ami (« Partager mon profil ») et colle-le ici.', 'Search unavailable right now. Ask your friend for their friend code (“Share my profile”) and paste it here.') : esc(e.message || '')}</p>`; } }, 350);
}
function frSearchRender() {
  const r = $('#frsr'); if (!r) return; const fr = FRS();
  if (!frsQ) { r.innerHTML = ''; return; }
  r.innerHTML = frsRes.length ? frsRes.map(x => { const c = 'fb:' + x.uid, st = fr.list.some(f => f.c === c) ? 'fr' : (fr.reqOut || []).some(o => o.uid === x.uid) ? 'out' : (fr.reqIn || []).some(o => o.uid === x.uid) ? 'in' : '';
    return `<div class="ntf"><span class="frav sm">${esc((x.n || x.h || '?')[0].toUpperCase())}</span><div style="flex:1;min-width:0"><b>${esc(x.n || x.h)}</b><div class="muted small">@${esc(x.h)}${x.l ? ' · ' + T('Niv. ', 'Lv. ') + x.l : ''}</div></div>${st === 'fr' ? `<span class="pill2">✓ ${T('Amis', 'Friends')}</span>` : st === 'out' ? `<span class="pill2">⏳ ${T('Envoyée', 'Sent')}</span>` : `<button class="btn primary sm" data-act="${st === 'in' ? 'req-ok' : 'req-send'}" data-u="${esc(x.uid)}" data-n="${esc(x.n || '')}" data-h="${esc(x.h)}">${st === 'in' ? T('Accepter', 'Accept') : '+ ' + T('Ajouter', 'Add')}</button>`}</div>`; }).join('')
    : `<p class="muted small center" style="margin:14px 0 6px">${T('Aucun résultat pour', 'No results for')} « ${esc(frsQ)} »</p><p class="muted small center" style="margin:0 0 10px">${T('Ton ami apparaît ici une fois qu\'il a ouvert l\'appli en étant connecté. Sinon, demande-lui son code ami (Amis → Ajouter → « Partager mon profil ») et colle-le avec « Coller un code ».', 'Your friend shows up here once they have opened the app while signed in. Otherwise, ask for their friend code (Friends → Add → “Share my profile”) and paste it with “Paste a code”.')}</p>`;
}
function openFrAdd() {
  if (!FRS().fb) { modal(`<div class="row between"><h2 style="margin:0">＋ ${T('Ajouter un ami', 'Add a friend')}</h2><button class="btn sm" data-act="close">✕</button></div><p class="small">${T('Colle le code que ton ami t\'a envoyé.', 'Paste the code your friend sent you.')}</p><div class="row" style="gap:8px"><input id="frin" style="flex:1" placeholder="${T('Code ami', 'Friend code')}"><button class="btn" data-act="fr-paste" style="flex:none">📋 ${T('Coller', 'Paste')}</button></div><button class="btn primary block" data-act="fr-add-ok" style="margin-top:12px">${T('Ajouter', 'Add')}</button>`); return; }
  frsRes = []; frsQ = '';
  modal(`<div class="row between"><h2 style="margin:0">＋ ${T('Ajouter un ami', 'Add a friend')}</h2><button class="btn sm" data-act="close">✕</button></div>
    <div class="hin-wrap"><span>🔍</span><input id="frsq" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="${T('@pseudo, nom ou code ami', '@username, name or friend code')}"></div><input id="frin" type="hidden">
    <div id="frsr" style="margin-top:10px"></div>
    <div class="row" style="gap:8px;margin-top:12px"><button class="btn sm" style="flex:1" data-act="fr-paste">📋 ${T('Coller un code', 'Paste a code')}</button><button class="btn sm" style="flex:1" data-act="fr-share">📤 ${T('Partager mon profil', 'Share my profile')}</button></div>
    <button class="btn sm block" style="margin-top:8px" data-act="fr-code">${ic('hash', 15)} ${T('Mon code ami', 'My friend code')}</button>
    ${myH() ? `<p class="muted small center" style="margin:10px 0 0">${T('Ton pseudo', 'Your username')}${CLN()} <b>@${esc(myH())}</b></p>` : ''}`, {id: 'fradd'});
  setTimeout(() => { const i = $('#frsq'); if (i) i.focus(); }, 80);
}
var obSt = null;
