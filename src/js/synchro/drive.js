/* ===================== Sauvegarde automatique Google Drive =====================
   L'appli écrit un seul fichier dans le dossier caché « appDataFolder » du Google Drive de l'utilisateur.
   Elle n'a accès à rien d'autre dans son Drive. Le jeton d'accès dure 1 h et reste seulement sur ce téléphone
   (jamais dans les exports ni les sauvegardes). */
const GCLIENT = '554873199012-o85416v41ihc3vkqtuafdcuk68u04464.apps.googleusercontent.com'; // ← ID client OAuth Google (…apps.googleusercontent.com)
const GSCOPE = 'https://www.googleapis.com/auth/drive.appdata https://www.googleapis.com/auth/drive.file https://www.googleapis.com/auth/userinfo.email', GDKEY = 'carnet-muscu-gtoken', GDFILE = 'carnet-muscu.json';
const gdReady = () => !!GCLIENT;
const gdOn = () => !!(S.gd && S.gd.on);
let gdTokC = null, gdWait = null, gdBusy = false, gdTimer = null;
function gdTok() { try { const t = JSON.parse(localStorage.getItem(GDKEY) || 'null'); return t && t.exp > Date.now() + 60000 ? t.v : ''; } catch (e) { return ''; } }
function gdLoadLib() {
  if (window.google && google.accounts && google.accounts.oauth2) return Promise.resolve();
  return new Promise((ok, ko) => { const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.async = true; s.onload = ok; s.onerror = () => ko(new Error(T('Impossible de joindre Google (connexion Internet?)', 'Can\'t reach Google (Internet connection?)'))); document.head.appendChild(s); });
}
/* Demande un jeton à Google. Doit partir d'un toucher (bouton) : sinon le navigateur bloque la petite fenêtre Google. */
/* Appli Android (Capacitor) : connexion Google native, car la petite fenêtre Google est bloquée dans une appli. */
function isNative() { try { return !!(window.Capacitor && Capacitor.isNativePlatform && Capacitor.isNativePlatform()); } catch (e) { return false; } }
let natInit = null;
let natIdTok = null;
const FB_NATIVE_WEB = '504976972486-tg7ulkukdijakbshvno61reu87v1n2j9.apps.googleusercontent.com';
/* iPhone (25 déc. 2026) : ID client OAuth de type iOS (Google Cloud, identifiant app.runelift). Vide = pas de connexion Google sur iPhone, seulement Apple.
   Ce n'est pas un secret (il est aussi dans l'appli iOS), mais il n'existe qu'une fois créé par le propriétaire. */
const FB_IOS_CLIENT = '';
function natSlCfg() { const ios = (() => { try { return isIOSApp(); } catch (e) { return false; } })();
  return ios ? {google: FB_IOS_CLIENT ? {webClientId: FB_NATIVE_WEB, iOSClientId: FB_IOS_CLIENT, iOSServerClientId: FB_NATIVE_WEB, mode: 'online'} : undefined, apple: {}} : {google: {webClientId: FB_NATIVE_WEB, mode: 'online'}}; }
async function gdAuthNative() {
  const SL = Capacitor.Plugins.SocialLogin; if (!SL) throw new Error(T('Connexion Google indisponible dans cette version de l\'appli', 'Google sign-in unavailable in this app version'));
  if (!natInit) natInit = SL.initialize(natSlCfg());
  await natInit;
  let r;
  try { r = await SL.login({provider: 'google', options: {scopes: GSCOPE.split(' ').filter(x => /drive/.test(x))}}); }
  catch (e) { const m = String(e && (e.message || e) || ''); throw new Error(/cancel/i.test(m) ? T('Connexion annulée', 'Sign-in cancelled') : m); }
  const res = r && r.result || {}, tok = res.accessToken && res.accessToken.token; natIdTok = res.idToken || null;
  if (!tok) throw new Error(T('Google n\'a pas donné l\'accès au Drive', 'Google did not grant Drive access'));
  const em = res.profile && res.profile.email; if (em) { S.gd = S.gd || {}; if (!S.gd.email) { S.gd.email = em; saveLocal(); } }
  try { localStorage.setItem(GDKEY, JSON.stringify({v: tok, exp: Date.now() + 55 * 60e3, sc: GSCOPE})); } catch (e) {}
  return tok;
}
async function gdAuth(consent) {
  if (isNative() && isIOSApp() && !FB_IOS_CLIENT) throw new Error(T('Google Drive n’est pas encore offert sur iPhone : ta sauvegarde en ligne (compte Runelift) garde déjà tout.', 'Google Drive isn’t available on iPhone yet: your online backup (Runelift account) already keeps everything.'));
  if (isNative()) return gdAuthNative();
  await gdLoadLib();
  if (!gdTokC) gdTokC = google.accounts.oauth2.initTokenClient({client_id: GCLIENT, scope: GSCOPE, callback: r => {
    const w = gdWait; gdWait = null; if (!w) return;
    if (r.error) return w.ko(new Error(r.error_description || r.error));
    try { localStorage.setItem(GDKEY, JSON.stringify({v: r.access_token, exp: Date.now() + (r.expires_in || 3600) * 1000, sc: r.scope || ''})); } catch (e) {}
    w.ok(r.access_token);
  }, error_callback: e => { const w = gdWait; gdWait = null; if (w) w.ko(new Error(e.type === 'popup_closed' ? T('Connexion annulée', 'Sign-in cancelled') : (e.message || e.type))); }});
  // Avec l'adresse du compte (hint), Google ne redemande pas quel compte choisir : la petite fenêtre se ferme toute seule.
  const hint = S.gd && S.gd.email;
  return new Promise((ok, ko) => { gdWait = {ok, ko}; gdTokC.requestAccessToken(consent ? {prompt: 'consent'} : {prompt: '', ...(hint ? {hint, login_hint: hint} : {})}); });
}
async function gdWho() { // retient l'adresse du compte pour les prochaines fois
  if (!S.gd || S.gd.email || !gdTok()) return;
  try { const r = await gdApi('https://www.googleapis.com/oauth2/v3/userinfo'); const j = await r.json(); if (j.email) { S.gd.email = j.email; saveLocal(); } } catch (e) {}
}
async function gdApi(url, opt = {}) {
  const r = await fetch(url, {...opt, headers: {Authorization: 'Bearer ' + gdTok(), ...(opt.headers || {})}});
  if (r.status === 401) { try { localStorage.removeItem(GDKEY); } catch (e) {} throw new Error('auth'); }
  if (!r.ok) throw new Error('Google Drive ' + r.status);
  return r;
}
const GDPHOTOS = 'carnet-muscu-photos.json';
async function gdFind(name = GDFILE) {
  const q = encodeURIComponent(`name='${name}'`);
  const r = await gdApi(`https://www.googleapis.com/drive/v3/files?spaces=appDataFolder&q=${q}&fields=files(id,modifiedTime,size)&pageSize=1`);
  return ((await r.json()).files || [])[0] || null;
}
async function gdPush(force) {
  if (!gdOn() || gdBusy) return;
  if (!gdTok()) { S.gd.pending = true; saveLocal(); return; } // la prochaine fois qu'on touche « Terminer » ou « Sauvegarder », ça part
  const body = backupBody(), hs = strHash(body);
  if (!force && hs === S.gd.hash) return;
  if (!navigator.onLine) { S.gd.pending = true; saveLocal(); return; }
  gdBusy = true;
  try {
    let id = S.gd.file;
    if (!id) { const f = await gdFind(); id = f && f.id; }
    if (id) {
      await gdApi(`https://www.googleapis.com/upload/drive/v3/files/${id}?uploadType=media`, {method: 'PATCH', headers: {'Content-Type': 'application/json'}, body});
    } else {
      const fd = new FormData();
      fd.append('metadata', new Blob([JSON.stringify({name: GDFILE, parents: ['appDataFolder']})], {type: 'application/json'}));
      fd.append('file', new Blob([body], {type: 'application/json'}));
      const r = await gdApi('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id', {method: 'POST', body: fd});
      id = (await r.json()).id;
    }
    Object.assign(S.gd, {file: id, hash: hs, last: new Date().toISOString(), err: '', pending: false});
    await gdPushPhotos();
  } catch (e) {
    if (e.message === 'auth') { S.gd.pending = true; S.gd.err = ''; }
    else { S.gd.err = e.message; S.gd.pending = true; }
  }
  gdBusy = false; saveLocal();
  if (onSet()) render();
}
/* Les images des photos de progrès vont dans un 2e fichier du dossier caché (seulement quand la liste change). */
async function gdPushPhotos() {
  const ids = phIds(), ph = ids.join(',');
  if (ph === (S.gd.phHash || '')) return;
  const map = await phBackupData();
  if (ids.some(id => !map[id])) return; // une image manque sur ce téléphone : on n'écrase pas la copie complète du Drive
  const body = JSON.stringify(map);
  let id = S.gd.phFile;
  if (!id) { const f = await gdFind(GDPHOTOS); id = f && f.id; }
  if (id) await gdApi(`https://www.googleapis.com/upload/drive/v3/files/${id}?uploadType=media`, {method: 'PATCH', headers: {'Content-Type': 'application/json'}, body});
  else {
    const fd = new FormData();
    fd.append('metadata', new Blob([JSON.stringify({name: GDPHOTOS, parents: ['appDataFolder']})], {type: 'application/json'}));
    fd.append('file', new Blob([body], {type: 'application/json'}));
    id = (await (await gdApi('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id', {method: 'POST', body: fd})).json()).id;
  }
  S.gd.phFile = id; S.gd.phHash = ph;
}
async function gdPullPhotos() {
  try {
    const f = await gdFind(GDPHOTOS); if (!f) return 0;
    const n = await phRestore(await (await gdApi(`https://www.googleapis.com/drive/v3/files/${f.id}?alt=media`)).json());
    S.gd.phFile = f.id; saveLocal(); if (n) { render(); toast(T(`📸 ${n} photo${n > 1 ? 's' : ''} de progrès restaurée${n > 1 ? 's' : ''}`, `📸 ${n} progress photo${n > 1 ? 's' : ''} restored`)); }
    return n;
  } catch (e) { return 0; }
}
function gdQueue(delay = 20000) { if (!gdOn()) return; clearTimeout(gdTimer); gdTimer = setTimeout(() => gdPush(), delay); }
/* Appelé sur un toucher (Terminer la séance, Sauvegarder maintenant) : renouvelle l'accès si besoin, puis envoie. */
async function gdSync(force) {
  if (!gdOn()) return;
  try { if (!gdTok()) await gdAuth(false); gdWho(); await gdPush(force); }
  catch (e) { S.gd.err = e.message; S.gd.pending = true; saveLocal(); }
}
async function gdConnect() {
  try {
    toast(T('⏳ Connexion à Google…', '⏳ Connecting to Google…'));
    await gdAuth(true);
    S.gd = {on: true}; saveLocal(); await gdWho();
    const f = await gdFind();
    if (f) {
      S.gd.file = f.id;
      const r = await gdApi(`https://www.googleapis.com/drive/v3/files/${f.id}?alt=media`), d = await r.json();
      window._gdData = d;
      const nh = (d.history || []).length, nr = (d.routines || []).length;
      modal(`<h2>☁️ ${T('Sauvegarde trouvée', 'Backup found')}</h2>
        <p>${T(`Ton Google Drive contient déjà une sauvegarde du <b>${dateFr(f.modifiedTime)}</b> : ${nh} séances et ${nr} routines.`, `Your Google Drive already has a backup from <b>${dateFr(f.modifiedTime)}</b>: ${nh} workouts and ${nr} routines.`)}</p>
        <p class="muted small">${T(`Ce téléphone : ${S.history.length} séances et ${S.routines.length} routines.`, `This phone: ${S.history.length} workouts and ${S.routines.length} routines.`)}</p>
        <button class="btn primary block" data-act="gd-restore-ok">⬇ ${T('Restaurer la sauvegarde sur ce téléphone', 'Restore the backup on this phone')}</button>
        <button class="btn block" data-act="gd-keep" style="margin-top:8px">⬆ ${T('Garder ce téléphone (remplace la sauvegarde)', 'Keep this phone (replaces the backup)')}</button>`);
    } else { await gdPush(true); render(); toast(T('☁️ Sauvegarde automatique activée', '☁️ Automatic backup on')); }
  } catch (e) { if (!gdOn() || !S.gd.file) S.gd = {}; saveLocal(); toast('⚠️ ' + e.message); }
}
async function gdRestore() {
  try {
    if (!gdTok()) await gdAuth(false);
    const f = await gdFind(); if (!f) { toast(T('Aucune sauvegarde dans Google Drive', 'No backup in Google Drive')); return; }
    if (!await askConfirm(T(`Remplacer les données de ce téléphone par la sauvegarde Google Drive du ${dateFr(f.modifiedTime)}?`, `Replace this phone's data with the Google Drive backup from ${dateFr(f.modifiedTime)}?`))) return;
    const r = await gdApi(`https://www.googleapis.com/drive/v3/files/${f.id}?alt=media`); gdRestoreData(await r.json());
  } catch (e) { toast('⚠️ ' + e.message); }
}
function gdRestoreData(d) {
  const g = S.gd; restoreAll(d); S.gd = g; S.gd.hash = strHash(backupBody()); S.gd.phHash = '';
  saveLocal(); applyTheme(); setRoot('train'); closeAll(); render();
  setTimeout(gdPullPhotos, 400);
  toast(T(`✅ ${S.history.length} séances et ${S.routines.length} routines restaurées`, `✅ ${S.history.length} workouts and ${S.routines.length} routines restored`));
}
function gdCard() {
  if (!gdReady()) return '';
  const g = S.gd || {};
  if (!gdOn()) return `<div class="card" style="border-color:var(--accent)"><h3>☁️ ${T('Sauvegarde automatique Google Drive', 'Automatic Google Drive backup')}</h3>
    <p class="small" style="margin:6px 0">${T('Connecte-toi une seule fois avec ton compte Google (Gmail). Ensuite, tes données sont sauvegardées <b>automatiquement</b> dans ton Google Drive à la fin de chaque séance. Sur un nouveau téléphone, reconnecte-toi et tout revient.', 'Sign in once with your Google account (Gmail). Then your data is backed up <b>automatically</b> to your Google Drive at the end of each workout. On a new phone, sign in again and everything comes back.')}</p>
    <p class="muted small" style="margin:6px 0">🔒 ${T('L\'appli a accès seulement à son propre dossier caché, pas à tes autres fichiers.', 'The app only accesses its own hidden folder, not your other files.')}</p>
    <button class="btn primary block" data-act="gd-connect"><b>G</b>&nbsp; ${T('Se connecter avec Google', 'Sign in with Google')}</button></div>`;
  return `<div class="card" style="border-color:var(--accent)"><h3>☁️ Google Drive</h3>${g.email ? `<p class="muted small" style="margin:2px 0 0">${esc(g.email)}</p>` : ''}
    <p class="small" style="margin:6px 0">${g.err ? '⚠️ ' + esc(g.err) + '<br>' : ''}${g.last ? '✅ ' + T('Sauvegardé ', 'Backed up ') + ago(g.last) : '⏳ ' + T('Pas encore sauvegardé', 'Not backed up yet')}${g.pending ? '<br><span class="muted">' + T('Changements en attente : ils seront envoyés automatiquement à ta prochaine séance (au plus une fois par jour, une petite fenêtre Google peut s\'ouvrir et se fermer). Ou touche « Sauvegarder maintenant ».', 'Pending changes: they\'ll be sent automatically at your next workout (at most once a day, a small Google window may open and close). Or tap “Back up now”.') + '</span>' : ''}</p>
    <div class="grid2"><button class="btn sm" data-act="gd-push">⬆ ${T('Sauvegarder maintenant', 'Back up now')}</button><button class="btn sm" data-act="gd-restore">⬇ ${T('Restaurer', 'Restore')}</button></div>
    <button class="btn sm danger block" data-act="gd-off" style="margin-top:8px">${T('Déconnecter', 'Disconnect')}</button></div>`;
}
window.addEventListener('online', () => { if (gdOn() && S.gd.pending && gdTok()) gdPush(); });
setTimeout(() => { if (gdOn() && S.gd.pending && gdTok()) gdPush(); }, 3000);


