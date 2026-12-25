/* ===================== Photos dans la sauvegarde Runelift =====================
   Une copie légère (~80 Ko) de chaque photo de progrès et de séance va dans la sauvegarde privée du compte (toi seul y as accès).
   Plus besoin de Google Drive. Limite : PH_MAX photos par personne (les plus récentes d'abord). */
const PH_MAX = 500;
let cpBusy = false, cpT = null, cpPulled = false;
const cpChunks = v => v.match(/.{1,650000}/gs) || [];
function cpPhotoRef(base, id, suffix = '') { return base.collection('b').doc('ph-' + id + suffix); }
async function cpWritePhoto(base, id, data) {
  const parts = cpChunks(data), ref = cpPhotoRef(base, id), batch = fbDb().batch();
  if (parts.length > 1) {
    parts.forEach((d, i) => batch.set(cpPhotoRef(base, id, '-' + i), {d}));
    batch.set(ref, {n: parts.length});
  } else batch.set(ref, {d: data});
  batch.set(base, {phs: firebase.firestore.FieldValue.arrayUnion(id)}, {merge: true});
  await batch.commit();
}
async function cpDeletePhoto(base, id) {
  const ref = cpPhotoRef(base, id), batch = fbDb().batch();
  if (id.startsWith('he')) {
    const snap = await ref.get();
    for (let i = 0; i < (snap.data()?.n || 0); i++) batch.delete(cpPhotoRef(base, id, '-' + i));
  }
  batch.delete(ref);
  batch.set(base, {phs: firebase.firestore.FieldValue.arrayRemove(id)}, {merge: true});
  await batch.commit();
}
function phLight(src) {
  return new Promise(ok => { const im = new Image(); im.onload = () => { const enc = (mx, q) => { const k = Math.min(1, mx / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', q); };
    let d = enc(1080, .72); if (d.length > 115000) d = enc(1080, .6); if (d.length > 115000) d = enc(900, .58); ok(d); }; im.onerror = () => ok(''); im.src = src; });
}
const cpQueue = (ms = 5000) => { clearTimeout(cpT); cpT = setTimeout(cpSync, ms); };
function cpGone(id) { if (!id) return; const c = CB(); c.phDel = c.phDel || []; if (!c.phDel.includes(id)) c.phDel.push(id); saveLocal(); cpQueue(3000); }
async function cpBase() { let u = null; try { u = await fbSignIn(false); } catch (e) {} return u ? fbDb().collection('private').doc(u.uid) : null; }
async function cpInit(base, c) { if (c.phInit) return; const m = await base.get(); c.phUp = [...new Set([...((m.exists && m.data().phs) || []), ...(c.phUp || [])])]; c.phInit = 1; saveLocal(); }
async function cpSync() {
  if (!cbOn() || cpBusy || !navigator.onLine) return;
  if (typeof hconsOk === 'function' && !hconsOk()) return; /* photos de progrès = données de santé : accord d'abord */
  const base = await cpBase(); if (!base) return;
  cpBusy = true; const c = CB(); c.phUp = c.phUp || [];
  try {
    await cpInit(base, c);
    for (const id of (c.phDel || []).slice()) { await cpDeletePhoto(base, id); c.phUp = c.phUp.filter(x => x !== id); c.phDel = c.phDel.filter(x => x !== id); saveLocal(); }
    const want = phIds().slice().reverse(); let full = false;
    for (const id of want) {
      if (c.phUp.includes(id)) continue; if (c.phUp.length >= PH_MAX) { full = true; break; }
      if (document.visibilityState !== 'visible' || S.active) break; // jamais pendant une séance, ni appli en arrière-plan
      await new Promise(r => (window.requestIdleCallback ? requestIdleCallback(r, {timeout: 4000}) : setTimeout(r, 400))); await new Promise(r => setTimeout(r, 1500));
      const src = await phSrc(id); if (!src) continue;
      const d = id.startsWith('he') ? src : await phLight(src); if (!d) continue;
      await cpWritePhoto(base, id, d); c.phUp.push(id); saveLocal();
    }
    if (full && !c.phFull) notice(T(`📸 Limite de ${PH_MAX} photos sauvegardées atteinte : supprime de vieilles photos pour sauvegarder les nouvelles.`, `📸 Limit of ${PH_MAX} saved photos reached: delete old photos to back up new ones.`));
    c.phFull = full ? 1 : 0;
    c.phErr = ''; c.phLast = new Date().toISOString();
  } catch (e) { c.phErr = e.message || String(e); }
  cpBusy = false; saveLocal(); cpRetireDrive();
}
/* Nouveau téléphone (ou après une restauration) : les photos qui manquent ici reviennent de la sauvegarde */
async function cpPull(force, knownIds) {
  if (!cbOn() || !navigator.onLine) return 0;
  const c = CB(); let n = 0;
  try {
    if (knownIds) {
      c.phUp = [...new Set([...(c.phUp || []), ...knownIds])];
      c.phInit = 1;
      if (!(await cpMissing()).some(id => knownIds.includes(id))) return 0;
    }
    const base = await cpBase(); if (!base) return 0;
    await cpInit(base, c);
    if (force) { const m = await base.get(); if (m.exists) c.phUp = [...new Set([...(m.data().phs || []), ...(c.phUp || [])])]; }
    for (const id of phIds()) {
      if (!c.phUp.includes(id) || await phSrc(id)) continue;
      const snap = await cpPhotoRef(base, id).get(), info = snap.data();
      if (!info) continue;
      let value = info.d;
      if (id.startsWith('he') && info.n && !value) {
        const parts = await Promise.all(Array.from({length: info.n}, (_, i) => cpPhotoRef(base, id, '-' + i).get()));
        if (parts.every(p => p.exists)) value = parts.map(p => p.data().d).join('');
      }
      if (value) { await phPut(id, value); phCache[id] = value; n++; }
    }
  } catch (e) {}
  cpPulled = true; if (n) { render(); toast(T(`📸 ${n} photo${n > 1 ? 's' : ''} récupérée${n > 1 ? 's' : ''}`, `📸 ${n} photo${n > 1 ? 's' : ''} restored`)); }
  return n;
}
async function cpMissing() { const out = []; for (const id of phIds()) if (!(await phSrc(id))) out.push(id); return out; }
/* Quand toutes les photos sont dans la sauvegarde Runelift, l'ancienne sauvegarde Google Drive n'est plus utilisée (plus de fenêtre Google Drive). */
async function cpRetireDrive() {
  try {
    if (!gdOn() || !cbOn()) return; const c = CB();
    if ((await cpMissing()).length || phIds().some(id => !(c.phUp || []).includes(id)) && !c.phFull) return;
    S.gd.on = false; saveLocal(); if (onSet()) render();
    toast(T('☁️ Tes photos sont maintenant dans ta sauvegarde Runelift. Google Drive n\'est plus utilisé.', '☁️ Your photos are now in your Runelift backup. Google Drive is no longer used.'));
  } catch (e) {}
}
/* Photos encore seulement sur Google Drive (ex. : nouveau téléphone) : on les récupère une dernière fois, sur un toucher. */
async function cpFromDrive() {
  closeAll(); toast(T('⏳ Récupération de tes photos…', '⏳ Retrieving your photos…'));
  try { if (!gdTok()) await gdAuth(false); const n = await gdPullPhotos(); if (!n) toast(T('Aucune photo trouvée sur Google Drive', 'No photos found on Google Drive')); cpQueue(1500); }
  catch (e) { toast('⚠️ ' + (e.message || e)); }
}
setTimeout(async () => {
  try {
    if (!cbOn() || !S.settings.onboarded) return;
    await cpPull(); cpQueue(2000);
    const miss = await cpMissing(); if (!miss.length || !gdOn()) return;
    const k = 'cpAsk' + dkey(new Date()); if (CB()[k] || S.active || modals.length) return; CB()[k] = 1; saveLocal();
    modal(`<h2>📸 ${T('Tes photos', 'Your photos')}</h2><p>${T(`${miss.length} photo${miss.length > 1 ? 's sont' : ' est'} encore seulement sur ton Google Drive. Récupère-${miss.length > 1 ? 'les' : 'la'} une dernière fois : ensuite tout est dans ta sauvegarde Runelift et Google Drive n'est plus utilisé.`, `${miss.length} photo${miss.length > 1 ? 's are' : ' is'} still only on your Google Drive. Get ${miss.length > 1 ? 'them' : 'it'} one last time: after that everything is in your Runelift backup and Google Drive is no longer used.`)}</p>
      <button class="btn primary block" data-act="cp-drive">${T('Récupérer mes photos', 'Get my photos')}</button><button class="btn block" data-act="close" style="margin-top:8px">${T('Plus tard', 'Later')}</button>`);
  } catch (e) {}
}, 7000);
setInterval(() => { if (cbOn()) cpSync(); }, 300000);
window.addEventListener('online', () => { if (cbOn()) { cpQueue(4000); cbAutoPull(); if (!cbClean(CB())) cbQueue(); } });
setInterval(() => { if (cbOn() && !cbSlow()) cbPush(false); }, 120000);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && cbOn()) { if (!cbSlow()) cbPush(false); } else if (document.visibilityState === 'visible' && cbOn() && Date.now() - cbPullT > 5000) cbAutoPull(); });
setTimeout(() => { if (cbOn()) cbAutoPull(); }, 4000);
setInterval(() => { if (cbOn() && document.visibilityState === 'visible') cbAutoPull(); }, 600000); /* 9.199 : quota Firebase */

