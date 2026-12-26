/* ===================== Accueil : connexion Google + création du profil ===================== */
const OB_GOALS = () => [['muscle', '💪', T('Prendre de la masse', 'Gain mass'), T('8 à 12 répétitions', '8 to 12 reps')], ['force', '⚡', T('Gagner en force', 'Get stronger'), T('4 à 6 répétitions, charges lourdes', '4 to 6 reps, heavy weights')], ['fat', '🔥', T('Perdre du gras', 'Lose fat'), T('10 à 15 répétitions et cardio', '10 to 15 reps and cardio')], ['recomp', '⚖️', T('Recomposition', 'Recomposition'), T('8 à 12 répétitions, poids stable', '8 to 12 reps, stable weight')], ['fit', '❤️', T('Rester en forme', 'Stay fit'), T('Équilibré', 'Balanced')]];
const defReps = () => ({force: '4-6', fat: '10-15'})[S.settings.obj] || '8-12';
function dobAge(dob) { if (!/^\d{4}-\d{2}-\d{2}$/.test(dob || '')) return null; const [y, m, d] = dob.split('-').map(Number), n = new Date(); let a = n.getFullYear() - y; if (n.getMonth() + 1 < m || (n.getMonth() + 1 === m && n.getDate() < d)) a--; return a > 0 && a < 120 ? a : null; }
function ageOf() { return dobAge(S.settings.dob) || (S.settings.by ? new Date().getFullYear() - S.settings.by : null); } // déclaration hissée : utilisable dès le premier affichage
/* 12.158.0 : toute demande de photo ou de vidéo propose « Prendre une photo » (ou « Filmer ») et « Choisir dans le téléphone » (Android récent n'offre plus la caméra dans son sélecteur de photos).
   Sur un écran tactile, un <input type="file"> d'image ou de vidéo sans « capture » ouvre ce petit menu ; le choix rouvre le même champ (caméra = capture="environment"), donc ses écouteurs ne changent pas.
   data-nopick = déjà un bouton « Photo déjà prise » à côté d'un bouton caméra. Les champs créés dans le code (createElement + click) passent aussi par ici. */
const picFileClick = HTMLInputElement.prototype.click;
const picNeed = i => i && i.type === 'file' && !i.dataset.nopick && (!i.hasAttribute('capture') || i.dataset.pkcap) && /image|video/.test(i.accept || '') && matchMedia('(pointer: coarse)').matches;
HTMLInputElement.prototype.click = function () { if (!this._pk && picNeed(this)) { picOpen(this); return; } this._pk = 0; return picFileClick.call(this); };
document.addEventListener('click', e => { const i = e.target && e.target.closest && e.target.closest('input[type="file"]'); if (!i) return; if (i._pk) { i._pk = 0; return; } if (!picNeed(i)) return; e.preventDefault(); picOpen(i); }, true);
function picOpen(inp) {
  const vid = /video/.test(inp.accept || '') && !/image/.test(inp.accept || ''); let o = document.getElementById('pick'); if (o) o.remove();
  o = document.createElement('div'); o.id = 'pick'; o.className = 'dpk pick'; o.setAttribute('role', 'dialog');
  o.innerHTML = `<div class="dpkb pickb"><button class="btn block" data-pk="cam">${ic(vid ? 'film' : 'camera', 20)} ${vid ? T('Filmer maintenant', 'Record now') : T('Prendre une photo', 'Take a photo')}</button>
    <button class="btn block" data-pk="lib" style="margin-top:8px">${ic('image', 20)} ${vid ? T('Choisir une vidéo dans le téléphone', 'Choose a video from the phone') : T('Choisir dans le téléphone', 'Choose from the phone')}</button>
    <button class="btn block ghost" data-pk="x" style="margin-top:8px">${T('Annuler', 'Cancel')}</button></div>`;
  o.addEventListener('click', e => { const b = e.target.closest('[data-pk]'); if (e.target !== o && !b) return; o.remove(); try { hSync(); } catch (er) {} if (!b || b.dataset.pk === 'x') return;
    if (b.dataset.pk === 'cam') { inp.setAttribute('capture', 'environment'); inp.dataset.pkcap = '1'; } else if (inp.dataset.pkcap) { inp.removeAttribute('capture'); delete inp.dataset.pkcap; }
    inp._pk = 1; picFileClick.call(inp); });
  document.body.appendChild(o); try { iconize(o); } catch (e) {} try { hSync(); } catch (e) {}
}
/* 12.151.0 : notre propre calendrier pour toutes les dates de l'appli : un champ <input type="date"> garde sa valeur et ses écouteurs, mais le toucher ouvre ce calendrier au lieu de celui du téléphone.
   Un jour touché = choisi tout de suite ; « Aujourd'hui » dedans ; min/max respectés ; data-dots="food" = point sous les jours notés au journal alimentaire ; toucher le mois = choisir l'année. */
const dpK = {};
function dpOpen(inp) {
  if (!inp || inp.disabled || inp.readOnly) return;
  const v = /^\d{4}-\d\d-\d\d$/.test(inp.value) ? inp.value : '', base = v || (inp.max && dkey(new Date()) > inp.max ? inp.max : inp.min && dkey(new Date()) < inp.min ? inp.min : dkey(new Date()));
  Object.assign(dpK, {inp, v, y: +base.slice(0, 4), m: +base.slice(5, 7) - 1, yr: false}); dpDraw();
}
function dpDraw() {
  let o = document.getElementById('dpk'); if (!o) { o = document.createElement('div'); o.id = 'dpk'; o.className = 'dpk'; o.setAttribute('role', 'dialog'); document.body.appendChild(o);
    o.addEventListener('click', e => { const b = e.target.closest('[data-dp]'); if (e.target === o) return dpClose(); if (!b) return; dpAct(b.dataset.dp, b.dataset.v); }); try { hSync(); } catch (e) {} }
  const {inp, v, y, m} = dpK, mn = inp.min || '', mx = inp.max || '', td = dkey(new Date()), ok = k => (!mn || k >= mn) && (!mx || k <= mx);
  const MO = T('janvier février mars avril mai juin juillet août septembre octobre novembre décembre', 'January February March April May June July August September October November December').split(' ');
  const dots = inp.dataset.dots === 'food' && typeof fdDay === 'function' ? k => { try { return fdDay(k).length > 0; } catch (e) { return false; } } : () => false;
  let body;
  if (dpK.yr) { const y0 = mn ? +mn.slice(0, 4) : y - 100, y1 = mx ? +mx.slice(0, 4) : y + 10, ys = []; for (let k = y1; k >= y0; k--) ys.push(k);
    body = `<div class="dpky">${ys.map(k => `<button data-dp="year" data-v="${k}" class="${k === y ? 's' : ''}">${k}</button>`).join('')}</div>`; }
  else { const f = new Date(y, m, 1), st = f.getDay(), cells = [];
    for (let i = 0; i < 42; i++) { const dt = new Date(y, m, 1 - st + i), k = dkey(dt), om = dt.getMonth() !== m; if (i >= 35 && om && cells.length >= 35) break;
      cells.push(`<button class="dpkd${om ? ' o' : ''}${k === td ? ' t' : ''}${k === v ? ' s' : ''}" data-dp="day" data-v="${k}"${ok(k) ? '' : ' disabled'} aria-label="${k}">${dt.getDate()}${dots(k) ? '<i></i>' : ''}</button>`); }
    body = `<div class="dpkg">${T('D L M M J V S', 'S M T W T F S').split(' ').map(x => `<span class="dpkw">${x}</span>`).join('')}${cells.join('')}</div>`; }
  o.innerHTML = `<div class="dpkb"><div class="dpkh"><button class="btn sm" data-dp="prev" aria-label="${T('Mois d’avant', 'Previous month')}"${dpK.yr ? ' style="visibility:hidden"' : ''}>${ic('chevl', 18)}</button><button class="dpkt" data-dp="yr">${dpK.yr ? y : MO[m].replace(/^./, c => c.toUpperCase()) + ' ' + y} <span style="display:inline-block;vertical-align:middle;transform:rotate(${dpK.yr ? -90 : 90}deg)">${ic('chevr', 14)}</span></button><button class="btn sm" data-dp="next" aria-label="${T('Mois d’après', 'Next month')}"${dpK.yr ? ' style="visibility:hidden"' : ''}>${ic('chevr', 18)}</button></div>${body}
    <div class="dpkf"><button class="btn" data-dp="close">${T('Annuler', 'Cancel')}</button>${ok(td) ? `<button class="btn primary" data-dp="day" data-v="${td}">${ic('calendar', 15)} ${T('Aujourd’hui', 'Today')}</button>` : ''}</div></div>`;
  try { iconize(o); } catch (e) {}
}
function dpAct(a, val) {
  if (a === 'close') return dpClose();
  if (a === 'prev' || a === 'next') { dpK.m += a === 'prev' ? -1 : 1; if (dpK.m < 0) { dpK.m = 11; dpK.y--; } if (dpK.m > 11) { dpK.m = 0; dpK.y++; } return dpDraw(); }
  if (a === 'yr') { dpK.yr = !dpK.yr; return dpDraw(); }
  if (a === 'year') { dpK.y = +val; dpK.yr = false; return dpDraw(); }
  if (a === 'day') { const inp = dpK.inp; dpClose(); if (!inp || !inp.isConnected) return; inp.value = val; inp.dispatchEvent(new Event('input', {bubbles: true})); inp.dispatchEvent(new Event('change', {bubbles: true})); }
}
function dpClose() { const o = document.getElementById('dpk'); if (o) o.remove(); dpK.inp = null; try { hSync(); } catch (e) {} }
document.addEventListener('click', e => { const i = e.target && e.target.closest && e.target.closest('input[type="date"]'); if (!i) return; e.preventDefault(); dpOpen(i); }, true);
document.addEventListener('keydown', e => { if (e.key === 'Escape' && document.getElementById('dpk')) { e.stopPropagation(); dpClose(); } else if ((e.key === 'Enter' || e.key === ' ') && e.target && e.target.matches && e.target.matches('input[type="date"]')) { e.preventDefault(); dpOpen(e.target); } }, true);
const dobInput = (id, v) => `<input id="${id}" type="date" value="${esc(v || '')}" min="1920-01-01" max="${dkey(new Date())}" style="color-scheme:dark">`;
/* ===================== Supprimer mon compte (exigé par Google Play et l'App Store) ===================== */
function openReset() {
  const on = cbOn() || cloudOn() || gdOn();
  modal(`<div class="row between"><h2 style="margin:0">${T('Tout effacer?', 'Erase everything?')}</h2><button class="btn sm" data-act="close" aria-label="${T('Fermer', 'Close')}">✕</button></div>
    <p class="small">${T('Ceci efface <b>de ce téléphone</b> :', 'This erases <b>from this phone</b>:')}</p>
    <ul class="small" style="margin:4px 0 10px;padding-left:18px;line-height:1.6"><li>${(() => { const h = S.history.length, r = S.routines.length, pl = n => n > 1 ? 's' : ''; return T(`${h ? h + ' séance' + pl(h) : 'tes séances'}, ${r ? r + ' routine' + pl(r) : 'tes routines'} et tes mesures`, `${h ? h + ' workout' + (h === 1 ? '' : 's') : 'your workouts'}, ${r ? r + ' routine' + (r === 1 ? '' : 's') : 'your routines'} and your measurements`); })()}</li><li>${T('tes photos, tes récompenses et tes réglages', 'your photos, rewards and settings')}</li></ul>
    <p class="small" style="color:${on ? 'var(--muted)' : 'var(--warm)'}">${on ? T('Ta sauvegarde en ligne n\'est pas effacée : tu pourras la restaurer dans Réglages → Sauvegarde.', 'Your online backup is not erased: you can restore it in Settings → Backup.') : T('Tu n\'as pas de sauvegarde automatique : sans copie, tout sera perdu pour toujours.', 'You have no automatic backup: without a copy, everything will be lost forever.')}</p>
    <button class="btn block" data-act="export" style="margin-top:4px">${T('Créer une copie d\'abord', 'Make a copy first')}</button>
    <button class="btn danger block" style="margin-top:8px" data-act="reset-go">${T('Tout effacer', 'Erase everything')}</button>
    <button class="btn ghost block" style="margin-top:8px" data-act="close">${T('Annuler', 'Cancel')}</button>`);
}
function openDelAccount() {
  const u = fbMe();
  modal(`<div class="row between"><h2 style="margin:0">⚠️ ${T('Supprimer mon compte', 'Delete my account')}</h2><button class="btn sm" data-act="close">✕</button></div>
    <p class="small">${T('Ceci efface <b>pour toujours</b> :', 'This <b>permanently</b> erases:')}</p>
    <ul class="small" style="margin:4px 0 10px;padding-left:18px;line-height:1.6">
      <li>${T('toutes tes séances, routines, mesures, photos et récompenses sur ce téléphone', 'all your workouts, routines, measurements, photos and rewards on this phone')}</li>
      ${u ? `<li>${T('ta sauvegarde en ligne, ta carte d\'ami, ton @pseudo, ta place au classement mondial et tes messages', 'your online backup, friend card, @username, world ranking entry and messages')}</li><li>${T('ton compte de connexion (Google)', 'your sign-in account (Google)')}</li>` : ''}
    </ul>
    <p class="small muted">${T('Tes amis ne te verront plus. On ne peut pas annuler. Exporte d\'abord tes données (Réglages → Sauvegarde) si tu veux les garder.', 'Your friends won\'t see you anymore. This can\'t be undone. Export your data first (Settings → Backup) if you want to keep it.')}</p>
    <label class="small">${T('Écris SUPPRIMER pour confirmer', 'Type DELETE to confirm')}</label><input id="delconf" autocomplete="off" autocapitalize="characters">
    <button class="btn danger block" style="margin-top:12px" data-act="acc-del-go">${T('Supprimer définitivement', 'Delete permanently')}</button>`);
}
async function delAccount(btn) {
  const v = (($('#delconf') || {}).value || '').trim().toUpperCase(); if (v !== T('SUPPRIMER', 'DELETE') && v !== 'SUPPRIMER' && v !== 'DELETE') { toast(T('Écris SUPPRIMER pour confirmer', 'Type DELETE to confirm')); return; }
  btn.disabled = true; btn.textContent = T('Suppression…', 'Deleting…');
  const u = fbMe(), errs = []; let appleCode = '';
  /* Google refuse d'effacer un compte connecté depuis longtemps : on redemande la connexion AVANT d'effacer quoi que ce soit */
  if (u && Date.now() - +new Date(u.metadata && u.metadata.lastSignInTime || Date.now()) > 4 * 60e3) {
    try { const GP = firebase.auth.GoogleAuthProvider;
      if (fbApple(u) && isIOSApp()) { const c = await natAppleCred(); await u.reauthenticateWithCredential(c.cred); appleCode = c.code; } /* iPhone, compte Apple : on se reconnecte avec Apple */
      else if (isNative()) { const tk = await natGoogleId(); if (!tk) throw new Error('auth'); await u.reauthenticateWithCredential(GP.credential(tk, null)); }
      else { const pr = new GP(); if (u.email) pr.setCustomParameters({login_hint: u.email}); await u.reauthenticateWithPopup(pr); }
    } catch (e) { btn.disabled = false; btn.textContent = T('Supprimer définitivement', 'Delete permanently'); toast(fbApple(u) ? T('Rien n’a été effacé : reconnecte-toi avec Apple pour confirmer', 'Nothing was erased: sign in again with Apple to confirm') : T('Rien n’a été effacé : reconnecte-toi avec le même compte Google pour confirmer', 'Nothing was erased: sign in again with the same Google account to confirm')); return; }
  }
  if (u) { const db = fbDb(), id = u.uid, del = r => r.delete().catch(e => errs.push(e.code || e.message));
    try { const h = myH(); if (h) await del(db.collection('handles').doc(h)); } catch (e) {}
    try { if (S.guild) await gldLeave(); } catch (e) {} // quitte la guilde (le chef la passe au membre suivant)
    try { const q = await db.collection('inbox').doc(id).collection('m').get(); await Promise.all(q.docs.map(d => del(d.ref))); } catch (e) {}
    try { const m = await db.collection('private').doc(id).get(), n = m.exists ? +m.data().n || 0 : 0; for (let i = 0; i < n + 2; i++) await db.collection('private').doc(id).collection('b').doc(String(i)).delete().catch(() => {}); } catch (e) {} // morceaux de la sauvegarde
    try { const q = await db.collection('private').doc(id).collection('b').get(); await Promise.all(q.docs.map(d => del(d.ref))); } catch (e) {} // tout le reste de la sauvegarde, dont les copies des photos de progrès (ph-…)
    try { const me = await db.collection('users').doc(id).get(), cd = (me.exists && me.data().code) || FRS().code; if (cd) await del(db.collection('codes').doc(String(cd))); } catch (e) {} // code ami
    try { const q = await db.collection('users').doc(id).collection('ph').get(); await Promise.all(q.docs.map(d => del(d.ref))); } catch (e) {} // photos partagées
    try { const ex = (S.custom || []).filter(c => c.sh === 1 && c.cid); if (ex.length) await xsWipe(ex); } catch (e) {} // exercices partagés et leurs photos (12.150.0)
    try { await ptWipe(id); } catch (e) { errs.push(e.code || e.message); } // entraîneur et clients (12.304.0)
    try { await brWipe(db, id); } catch (e) { errs.push(e.code || e.message); } // rapports de bugs et captures
    /* Audit du 2026-12-25 (B3) : restaient en ligne les partages par lien, la demande d'entrée dans une guilde, et sur Android le jeton de connexion */
    for (const col of ['shares', 'shimg']) { try { for (let i = 0; i < 20; i++) { const q = await db.collection(col).where('by', '==', id).limit(100).get(); await Promise.all(q.docs.map(d => del(d.ref))); if (q.docs.length < 100) break; } } catch (e) { errs.push(e.code || e.message); } }
    try { if (S.gReq && S.gReq.id) await del(db.collection('guilds').doc(S.gReq.id).collection('req').doc(id)); } catch (e) {}
    try { const L = LV(); if (L) await L.bg({on: false}); } catch (e) {} try { await wpOff(); } catch (e) {}
    await del(db.collection('users').doc(id).collection('x').doc('soc')); // fiche sociale
    await del(db.collection('users').doc(id).collection('x').doc('live')); await del(db.collection('blk').doc(id)); // séance en direct, liste de blocage (audit du 2026-12-25)
    /* fiches témoins des ligues : celles de plus de 14 jours s'effacent ; celle de la semaine en cours est refusée par les règles (elle part au ménage suivant), sans que ce soit un reste à signaler */
    for (const lid of ((S.lg && S.lg.j) || []).slice(-12)) { try { await db.collection('lg').doc(String(lid)).collection('j').doc(id).delete(); } catch (e) {} }
    await del(db.collection('private').doc(id)); await del(db.collection('lb').doc(id)); await del(db.collection('users').doc(id));
    /* Une panne de réseau ne doit pas laisser des restes que plus personne n'aurait le droit d'effacer : le compte est gardé, le joueur réessaie */
    if (errs.some(c => /unavailable|deadline|exhausted|aborted|network|offline|failed to fetch/i.test(String(c)))) {
      btn.disabled = false; btn.textContent = T('Réessayer la suppression', 'Retry deletion');
      toast(T('La suppression n’est pas terminée (réseau?). Ton compte est gardé pour que tu puisses réessayer.', 'Deletion is not finished (network?). Your account is kept so you can retry.'));
      return;
    }
    if (errs.length) console.warn('delAccount', id, errs.join(',').slice(0, 160)); /* part dans les rapports de bugs : le propriétaire sait qu'il reste des données à retirer à la main, et pour quel compte */
    /* Compte Apple : Apple exige de révoquer l'accès quand le compte est supprimé (code d'autorisation donné par la connexion Apple) */
    if (fbApple(u) && isIOSApp()) try { if (!appleCode) appleCode = (await natAppleCred()).code; const A = firebase.auth(); if (appleCode && typeof A.revokeAccessToken === 'function') await A.revokeAccessToken(appleCode); } catch (e) {}
    try { await u.delete(); } catch (e) { errs.push('compte'); try { await firebase.auth().signOut(); } catch (e2) {} }
  }
  clearTimeout(saveT); saveT = 0; // une sauvegarde différée en attente ne doit pas réécrire les données effacées
  try { Object.keys(localStorage).filter(k => /^(carnet|cm-|rl-|rn_|runelift)/.test(k) || [KEY, TKEY, GDKEY, LBKEY, FRCACHE].includes(k)).forEach(k => localStorage.removeItem(k)); } catch (e) {}
  try { if (phDB) { phDB.close(); phDB = null; } } catch (e) {} /* une base ouverte bloque son effacement */
  try { indexedDB.deleteDatabase('carnet-muscu-photos'); indexedDB.deleteDatabase('rl-media'); } catch (e) {}
  closeAll(); S = migrate(seed()); try { localStorage.removeItem(KEY); } catch (e) {} carClear();
  toast(errs.includes('compte') ? T('Tes données sont effacées, mais Google n’a pas pu supprimer la connexion. Écris à runelift.app@gmail.com', 'Your data is erased, but Google couldn’t delete the sign-in. Please write to runelift.app@gmail.com') : errs.length ? T('Compte supprimé. Quelques données en ligne n’ont pas pu être effacées : écris à runelift.app@gmail.com pour les faire retirer.', 'Account deleted. Some online data could not be erased: write to runelift.app@gmail.com to have it removed.') : T('✅ Ton compte a été supprimé', '✅ Your account was deleted'));
  setTimeout(() => location.reload(), 1200);
}
