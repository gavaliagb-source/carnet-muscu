/* ===================== @pseudo, demandes d'ami et notifications ===================== */
var H_RE = /^[a-z0-9._]{3,20}$/;
function hNorm(s) { return norm(String(s || '')).trim().replace(/^@+/, '').replace(/\s+/g, '.').replace(/[^a-z0-9._]/g, '').slice(0, 20); }
function myH() { return S.settings.handle || ''; }
function NOTIFS() { return (S.notifs = S.notifs || []); }
function notifChallengeId(n) {
  if (n.chid) return n.chid;
  return /^(?:ch|cha|chn|chx|ch-end|ggm|ggt|chl|chw|bet):([^:]+)/.exec(n.key || '')?.[1] || '';
}
function notifDestination(n) {
  if (n.type === 'req' || n.type === 'acc') return {view: 'friends', target: 'requests'};
  const challenge = notifChallengeId(n);
  if (challenge || ['ch', 'cha', 'chn', 'chx', 'gg', 'chl'].includes(n.type)) return {view: 'friends', target: 'challenge', id: challenge};
  if (['react', 'cmt'].includes(n.type)) return {view: 'history', target: 'workout', id: notifSid(n)};
  if (n.type === 'raidCombo') return {view: 'graid', target: 'combo'};
  if (['raidEvent', 'raid', 'raide', 'rah'].includes(n.type)) return {view: 'graid'};
  if (n.type === 'moon' || (n.key || '').startsWith('raid-tiers:')) return {view: 'garmory', target: 'chests'};
  if (n.type === 'league') return {view: 'gleague'};
  if (n.type === 'dungeon') return {view: 'gquests'};
  if (n.type === 'gi') return {view: 'guild', target: 'invite'};
  if (n.type === 'egg') return {view: 'guild', target: 'egg'};
  if (n.type === 'cheer' || n.type === 'ty') return {view: 'friends'};
  if (n.type === 'reward') return {view: 'guild'};
  return {view: n.view && n.view !== 'notifs' && Object.hasOwn(VIEWS, n.view) ? n.view : 'profile'};
}
/* Avant 12.14.4, chaque toast allait dans le centre. Les anciennes entrées sans « imp » ne s'affichent plus ;
   un seul passage garde celles qui ressemblent à un vrai événement et efface le reste du stockage local. */
function ntfClean() {
  if (S.ntfV === 1) return;
  for (const n of S.appMessages || []) if (n.type === 'toast' && !n.imp && NTF_KEEP.test(n.txt || '') && !NTF_NOISE.test(n.txt || '')) n.imp = 1;
  S.appMessages = (S.appMessages || []).filter(ntfShown);
  S.ntfV = 1;
  saveLocal();
}
function notifEntries() {
  ntfClean();
  return [...NOTIFS(), ...(S.appMessages || []).filter(ntfShown)].sort((a, b) => new Date(b.t) - new Date(a.t));
}
function notifTrim() {
  const seen = S.notifSeen = S.notifSeen || {};
  const actorsOf = n => n.actors || [{c: n.c || n.name, name: n.name, e: n.e}];
  const entries = [], byWorkout = new Map();
  for (const n of notifEntries()) {
    if (n.key && !Object.hasOwn(seen, n.key)) seen[n.key] = Date.now();
    if (n.type !== 'react' || !n.s || !byWorkout.has(n.s)) {
      if (n.type === 'react' && n.s) byWorkout.set(n.s, n);
      entries.push(n);
      continue;
    }
    const group = byWorkout.get(n.s), actors = actorsOf(group);
    group.actors = [...actors, ...actorsOf(n).filter(x => !actors.some(a => a.c === x.c))].slice(0, 30);
    group.read = !!group.read && !!n.read;
  }
  const keep = new Set(entries.slice(0, NOTIF_MAX));
  S.notifs = NOTIFS().filter(n => keep.has(n));
  S.appMessages = (S.appMessages || []).filter(n => keep.has(n));
}
function notifUnread() { return notifEntries().slice(0, NOTIF_MAX).filter(n => !n.read).length; }
function rememberToast(txt, persist = true) {
  if (obSt?.mode === 'demo') return;
  const now = Date.now();
  if (notifEntries().some(n => n.txt === txt && now - new Date(n.t).getTime() < 60000)) return;
  (S.appMessages = S.appMessages || []).unshift({id: uid(), type: 'toast', imp: 1, txt, view: cur().v, t: new Date(now).toISOString(), read: false});
  notifTrim();
  if (persist) saveLocal();
  bellUpd();
}
function notifAdd(n, read) {
  const a = NOTIFS(), seen = S.notifSeen = S.notifSeen || {};
  if (n.key) {
    if (Object.hasOwn(seen, n.key) || a.some(x => x.key === n.key)) return false;
    seen[n.key] = Date.now();
    const keys = Object.keys(seen);
    if (keys.length > 4000) keys.slice(0, 500).forEach(key => delete seen[key]);
  }
  if (n.type === 'react' && n.s) {
    const group = a.find(x => x.type === 'react' && x.s === n.s);
    if (group) {
      const actors = group.actors || [{c: group.c, name: group.name, e: group.e}];
      group.actors = [{c: n.c, name: n.name, e: n.e}, ...actors.filter(x => x.c !== n.c)].slice(0, 30);
      if (new Date(n.t) >= new Date(group.t)) {
        Object.assign(group, {t: n.t, c: n.c, name: n.name, e: n.e});
      }
      if (!read) group.read = false;
    } else a.unshift({id: uid(), t: new Date().toISOString(), read: !!read, ...n});
  } else a.unshift({id: uid(), t: new Date().toISOString(), read: !!read, ...n});
  notifTrim();
  saveLocal();
  bellUpd();
  return true;
}
function moonNotice() {
  if (!moonOn()) return;
  notifAdd({type: 'moon', key: 'moon:' + monKey(new Date()),
    txt: T('La Lune de chance est levée · +1 au dé des coffres', 'The Luck Moon is up · +1 to chest dice')});
}
function bellUpd() { try { if (BELL_VIEWS.includes(cur().v)) { $('#hdr').innerHTML = headerRight(cur().v); iconize($('#hdr')); } if (cur().v === 'notifs' && !modals.length) render(); } catch (e) {} }
var BELL_VIEWS = ['train', 'friends', 'profile', 'guild', 'village'];
function bellBtn() { const k = notifUnread(); return `<button class="hbtn bellb" data-act="go" data-v="notifs" aria-label="${T('Notifications', 'Notifications')}">${IC('bell', '🔔', 24)}${k ? `<b>${k > 9 ? '9+' : k}</b>` : ''}</button>`; }
function fbMe() { return (typeof firebase !== 'undefined' && firebase.apps.length && firebase.auth().currentUser) || null; }
var myLvlSafe = () => { try { return hunter().lvl || 0; } catch (e) { return 0; } };
/* Qui a le droit de lire ma carte : seulement mes amis (et ceux à qui j'ai envoyé une demande) */
var allowT = null;
function fbAllowSync() { clearTimeout(allowT); allowT = setTimeout(async () => { const u = fbMe(), fr = FRS(); if (!u || !fr.fb) return;
  const ids = [...new Set([...fr.list.filter(f => fbIs(f.c)).map(f => f.c.slice(3)), ...(fr.reqOut || []).map(r => r.uid)])];
  try { await fbDb().collection('users').doc(u.uid).set({fr: ids}, {merge: true}); fr.allowV = 1; saveLocal(); } catch (e) { console.warn('allow', e); } }, 600); }
/* Pseudo */
async function hFree(h) { if (!H_RE.test(h)) return false; const d = await fbDb().collection('handles').doc(h).get(); const u = fbMe(); return !d.exists || (u && d.data().uid === u.uid); }
async function hClaim(h) {
  const u = fbMe(); if (!u) throw new Error(T('Connexion requise', 'Sign-in required')); h = hNorm(h); if (!H_RE.test(h)) throw new Error(T('Pseudo invalide', 'Invalid username'));
  const db = fbDb(), old = myH(), nm = (S.settings.name || '').trim();
  await db.runTransaction(async t => { const r = db.collection('handles').doc(h), d = await t.get(r); if (d.exists && d.data().uid !== u.uid) throw new Error('taken'); t.set(r, {uid: u.uid, n: nm, nl: norm(nm), l: myLvlSafe()}); });
  if (old && old !== h) { try { await db.collection('handles').doc(old).delete(); } catch (e) {} }
  S.settings.handle = h; save(); try { await db.collection('users').doc(u.uid).set({h}, {merge: true}); } catch (e) {}
  return h;
}
/* Tout le monde doit être trouvable : si quelqu'un n'a pas choisi de pseudo, on lui en donne un d'après son nom (modifiable dans Amis) */
async function hAuto() {
  if (myH() || !fbMe()) return;
  let b = norm((S.settings.name || '').trim()).replace(/\s+/g, '').replace(/[^a-z0-9._]/g, '').slice(0, 16);
  if (b.length < 3) b = (b + 'aventurier').slice(0, 12);
  const tries = [b, ...[2, 3, 4, 5, 6, 7, 8, 9].map(n => b + n), b + Math.floor(100 + Math.random() * 900), b + Math.floor(1000 + Math.random() * 9000)];
  for (const h of tries) { try { await hClaim(h); toast(T(`Ton pseudo : @${h} (tu peux le changer dans Amis)`, `Your username: @${h} (change it in Friends)`)); render(); return; } catch (e) { if (e.message !== 'taken') { console.warn('hAuto', e); return; } } }
}
function hPub() { const u = fbMe(), h = myH(); if (!u || !h) return; const nm = (S.settings.name || '').trim(); fbDb().collection('handles').doc(h).set({uid: u.uid, n: nm, nl: norm(nm), l: myLvlSafe()}).catch(() => {}); }
async function hByUid(id) { try { const q = await fbDb().collection('handles').where('uid', '==', id).limit(1).get(); const d = q.docs[0]; return d ? safeHandle(d.id, d.data()) : null; } catch (e) { return null; } }
/* Champ « @pseudo » (accueil, choix ou changement) : vérifie en direct et propose des variantes */
var hField = (val) => `<div class="hin-wrap"><span>@</span><input id="hin" value="${esc(val)}" autocomplete="off" autocapitalize="none" spellcheck="false" maxlength="21" placeholder="${T('ton.pseudo', 'your.name')}"><em id="hst"></em></div>
  <div id="hsug"></div><p class="muted small" style="margin:6px 0 0">${T('Lettres, chiffres, . et _ · 3 à 20 caractères', 'Letters, numbers, . and _ · 3 to 20 characters')}</p>`;
var hT = null, hOk = '';
function hCheck() {
  clearTimeout(hT); const i = $('#hin'), st = $('#hst'), sg = $('#hsug'); if (!i) return; const h = hNorm(i.value); hOk = '';
  if (i.value !== h && i.value.replace(/^@/, '') !== h) { const p = i.selectionStart; i.value = h; try { i.setSelectionRange(p, p); } catch (e) {} }
  if (!H_RE.test(h)) { st.className = ''; st.textContent = h.length ? T('3 caractères min.', '3 characters min.') : ''; sg.innerHTML = ''; return; }
  st.className = ''; st.textContent = '…';
  hT = setTimeout(async () => { try { await fbReady(); const ok = await hFree(h); if (hNorm($('#hin') ? $('#hin').value : '') !== h) return;
    st.className = ok ? 'ok' : 'bad'; st.textContent = ok ? '✓ ' + T('disponible', 'available') : '✕ ' + T('déjà pris', 'taken'); if (ok) { hOk = h; sg.innerHTML = ''; return; }
    const base = h.replace(/[._]?\d+$/, '').slice(0, 14), y = String(new Date().getFullYear()).slice(2), cand = [...new Set([base + '.muscu', base + '_fit', base + y, base + '.lift', base + (10 + Math.floor(Math.random() * 89))])].filter(x => H_RE.test(x) && x !== h);
    const free = []; for (const c of cand) { if (free.length >= 3) break; try { if (await hFree(c)) free.push(c); } catch (e) {} }
    if (hNorm($('#hin') ? $('#hin').value : '') === h) sg.innerHTML = free.length ? `<p class="muted small" style="margin:8px 0 4px">${T('Disponibles :', 'Available:')}</p>${free.map(c => `<button class="hchip" data-act="h-pick" data-h="${c}">@${c}</button>`).join('')}` : '';
  } catch (e) { if (e.code === 'permission-denied' || /permission/i.test(e.message || '')) { hOk = h; st.className = ''; st.textContent = T('vérifié bientôt', 'checked soon'); } else { st.className = 'bad'; st.textContent = '⚠️'; } } }, 450);
}
function openHandlePick(first) {
  const nm = myH() || hNorm(S.settings.name || '');
  modal(`<div class="row between"><h2 style="margin:0">@ ${first ? T('Choisis ton pseudo', 'Pick your username') : T('Mon @pseudo', 'My @username')}</h2><button class="btn sm" data-act="close">✕</button></div>
    <p class="small">${T('Unique. Tes amis te trouvent avec, sans code à copier. Ton nom affiché reste libre.', 'Unique. Friends find you with it, no code to copy. Your display name stays free.')}</p>${hField(nm)}
    <button class="btn primary block" data-act="h-save" style="margin-top:14px">${T('Enregistrer', 'Save')}</button>`, {id: 'hpick'});
  setTimeout(hCheck, 50);
}
/* Demandes d'ami */
