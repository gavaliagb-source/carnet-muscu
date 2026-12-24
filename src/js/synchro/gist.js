/* ---------- Sauvegarde automatique dans un Gist GitHub privé ---------- */
const TKEY = 'carnet-muscu-token', GFILE = 'carnet-muscu-backup.json', GRE = /^carnet-muscu.*\.json$/;
const cfile = () => (S.cloud && S.cloud.file) || GFILE;
const slug = s => norm(s).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'moi';
const profLabel = f => f === GFILE ? 'Sauvegarde sans prénom' : f.replace(/^carnet-muscu-|\.json$/g, '').replace(/-/g, ' ').replace(/^./, c => c.toUpperCase());
let cloudTimer = null, cloudBusy = false, cloudDirty = false;
const ghTok = () => { try { return localStorage.getItem(TKEY) || ''; } catch (e) { return ''; } };
const cloudOn = () => !!(ghTok() && S.cloud && S.cloud.gist);
/* Petit bouton « i » : l'explication s'ouvre au toucher au lieu d'encombrer l'écran */
const IBX = {};
const ib = (title, html) => { const k = 'i' + strHash(title + html).replace(/\W/g, ''); IBX[k] = [title, html]; return `<button class="ibtn" data-act="ibx" data-k="${k}" aria-label="${T('Plus d\'infos', 'More info')}"><svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><circle cx="12" cy="12" r="9.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 10.8v5.6" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><circle cx="12" cy="7.6" r="1.3" fill="currentColor"/></svg></button>`; };
const strHash = s => { let x = 5381; for (let i = 0; i < s.length; i++) x = ((x << 5) + x + s.charCodeAt(i)) | 0; return s.length + ':' + x; };
const backupBody = () => JSON.stringify({...S, active: null, cloud: undefined, gd: undefined, cb: undefined});
async function gh(path, opt = {}) {
  const r = await fetch('https://api.github.com' + path, {...opt, headers: {'Accept': 'application/vnd.github+json', 'Authorization': 'Bearer ' + ghTok(), ...(opt.body ? {'Content-Type': 'application/json'} : {})}});
  if (!r.ok) { const err = new Error(r.status === 401 ? 'Clé GitHub invalide ou expirée' : r.status === 404 ? 'Sauvegarde introuvable' : r.status === 403 ? 'Accès refusé par GitHub (vérifie la case « gist »)' : 'Erreur GitHub ' + r.status); err.status = r.status; throw err; }
  return r.status === 204 ? null : r.json();
}
function queueCloud(delay = 15000) { if (!cloudOn()) return; cloudDirty = true; clearTimeout(cloudTimer); cloudTimer = setTimeout(() => cloudPush(), delay); }
async function cloudPush(force) {
  if (!cloudOn() || cloudBusy) return;
  const body = backupBody(), hs = strHash(body);
  if (!force && hs === S.cloud.hash) { cloudDirty = false; return; }
  if (!navigator.onLine) { S.cloud.err = 'Hors ligne — envoi au retour du réseau'; cloudDirty = true; saveLocal(); return; }
  cloudBusy = true;
  try {
    await gh('/gists/' + S.cloud.gist, {method: 'PATCH', body: JSON.stringify({files: {[cfile()]: {content: body}}})});
    S.cloud.last = new Date().toISOString(); S.cloud.hash = hs; delete S.cloud.err; cloudDirty = false;
  } catch (e) { S.cloud.err = e.message; cloudDirty = true; }
  cloudBusy = false; saveLocal();
  if (onSet()) render();
}
async function cloudFetch() {
  const g = await gh('/gists/' + S.cloud.gist);
  const f = g.files && g.files[cfile()]; if (!f) throw new Error('Fichier de sauvegarde introuvable');
  const txt = f.truncated ? await (await fetch(f.raw_url)).text() : f.content;
  return JSON.parse(txt);
}
/* Remet TOUTES les données d'une sauvegarde (routines, historique, étirements, minuteurs, exercices perso, réglages…) */
function restoreAll(d) {
  if (!d || !Array.isArray(d.history) || !Array.isArray(d.routines)) throw new Error(T('Cette sauvegarde est vide ou abîmée : rien n’a été changé', 'This backup is empty or damaged: nothing was changed'));
  const keep = {cloud: S.cloud, gd: S.gd, cb: S.cb, photos: S.photos || []}; const x = {...d}; delete x.exportedAt; delete x.photoData;
  const ph = [...(Array.isArray(d.photos) ? d.photos : [])]; keep.photos.forEach(p => { if (!ph.some(q => q.id === p.id)) ph.push(p); });
  ph.sort((a, b) => (a.d || '').localeCompare(b.d || ''));
  S = migrate({...x, active: null, cloud: keep.cloud, gd: keep.gd, cb: keep.cb, photos: ph});
  PC = {}; prcMemo = null; bwMemo.clear();
}
/* Photos de progrès : les images sont dans IndexedDB ; pour les sauvegardes on les regroupe {id: image} */
const PH_SESS = 3; // photos par séance au plus
const hPhs = h => h ? [h.ph, ...(Array.isArray(h.phx) ? h.phx : [])].filter(Boolean) : []; // h.ph = la première (cartes d'amis, anciennes versions), h.phx = les suivantes
function hPhDrop(h, id) { if (!h) return; const L = hPhs(h).filter(x => x !== id); if (L[0]) h.ph = L[0]; else delete h.ph; if (L.length > 1) h.phx = L.slice(1); else delete h.phx; }
const phIds = () => [...(S.photos || []).map(p => p.id), ...S.history.flatMap(hPhs), ...Object.values(S.exerciseMedia || {}).filter(Boolean), ...Object.values((S.food && S.food.ph) || {}).flatMap(o => Object.values(o || {}).flat()), ...((S.food && S.food.rec) || []).map(r => r && r.ph).filter(Boolean)];
async function phBackupData() { const out = {}; for (const id of phIds()) { try { const d = await phGet(id); if (d) out[id] = d; } catch (e) {} } return out; }
async function phRestore(map) { let n = 0; for (const [id, d] of Object.entries(map || {})) { if (typeof d === 'string' && d.startsWith('data:image')) { try { await phPut(id, d); phCache[id] = d; n++; } catch (e) {} } } return n; }
function cloudRestoreData(d) {
  const c = S.cloud;
  restoreAll(d);
  S.cloud = c; S.cloud.hash = strHash(backupBody());
  saveLocal(); applyTheme(); setRoot('train'); closeAll(); render();
  toast(`✅ ${S.history.length} séances et ${S.routines.length} routines restaurées`);
}
async function cloudConnect() {
  const tok = (($('#ghtok') || {}).value || '').trim();
  const name = (($('#ghname') || {}).value || '').trim();
  if (!name) { toast('Écris ton prénom'); return; }
  if (!tok) { toast('Colle ta clé GitHub'); return; }
  try { localStorage.setItem(TKEY, tok); } catch (e) {}
  if (!S.settings.name) S.settings.name = name;
  const msg = $('#cloudmsg'); if (msg) msg.textContent = '⏳ Connexion à GitHub…';
  try {
    const me = await gh('/user');
    const gists = await gh('/gists?per_page=100');
    const g = gists.find(x => x.files && Object.keys(x.files).some(k => GRE.test(k)));
    const mine = `carnet-muscu-${slug(name)}.json`;
    S.cloud = {user: me.login, want: mine, wantName: name};
    if (!g) {
      const ng = await gh('/gists', {method: 'POST', body: JSON.stringify({description: 'Runelift — sauvegardes automatiques', public: false, files: {[mine]: {content: backupBody()}}})});
      Object.assign(S.cloud, {gist: ng.id, file: mine, profile: name, last: new Date().toISOString(), hash: strHash(backupBody())});
      saveLocal(); render(); toast('☁️ Sauvegarde automatique activée'); return;
    }
    S.cloud.gist = g.id; saveLocal();
    const files = Object.keys(g.files).filter(k => GRE.test(k));
    modal(`<h2>☁️ Qui utilise ce téléphone?</h2>
      <p class="muted small">Ce compte GitHub contient déjà ${files.length > 1 ? 'ces profils' : 'ce profil'}. Choisis le tien pour le restaurer, ou crée un nouveau profil.</p>
      ${files.map(f => `<button class="btn block" style="margin-bottom:8px;text-align:left" data-act="cloud-pick" data-f="${esc(f)}">👤 ${esc(profLabel(f))}${f === mine ? ' <span class="muted small">(ton prénom)</span>' : ''}</button>`).join('')}
      ${files.includes(mine) ? '' : `<button class="btn primary block" data-act="cloud-new">＋ Nouveau profil « ${esc(name)} »</button>`}
      <p class="muted small">Chaque profil a son propre fichier : les données ne se mélangent jamais.</p>`);
  } catch (e) {
    try { localStorage.removeItem(TKEY); } catch (x) {}
    S.cloud = {}; saveLocal();
    if ($('#cloudmsg')) $('#cloudmsg').textContent = '⚠️ ' + e.message; else toast('⚠️ ' + e.message);
  }
}
async function cloudPick(f) {
  S.cloud.file = f; S.cloud.profile = profLabel(f); saveLocal(); closeAll();
  try {
    const d = await cloudFetch();
    window._cloudData = d;
    modal(`<h2>👤 ${esc(profLabel(f))}</h2>
      <p>Sauvegarde : <b>${(d.history || []).length} séances</b> et <b>${(d.routines || []).length} routines</b>.</p>
      <p class="muted small">Sur ce téléphone : ${S.history.length} séances et ${S.routines.length} routines.</p>
      <button class="btn primary block" data-act="cloud-restore-ok">⬇ Restaurer ce profil sur ce téléphone</button>
      <button class="btn block" data-act="cloud-keep" style="margin-top:8px">Garder ce téléphone (remplace la sauvegarde de ce profil)</button>`);
  } catch (e) { toast('⚠️ ' + e.message); }
}
async function cloudNew() {
  const f = S.cloud.want; S.cloud.file = f; S.cloud.profile = S.cloud.wantName; saveLocal(); closeAll();
  await cloudPush(true); render(); toast(S.cloud.err ? '⚠️ ' + S.cloud.err : `☁️ Profil « ${S.cloud.profile} » créé et sauvegardé`);
}
const ago = iso => { const m = Math.round((Date.now() - new Date(iso)) / 60000); return isEN() ? (m < 1 ? 'just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : 'on ' + dateFr(iso)) : m < 1 ? "à l'instant" : m < 60 ? `il y a ${m} min` : m < 1440 ? `il y a ${Math.round(m / 60)} h` : 'le ' + dateFr(iso); };
function cloudCard() {
  const c = S.cloud || {};
  if (!cloudOn()) return `<details class="card"><summary><b>☁️ ${T('Sauvegarde automatique (avancé, compte GitHub)', 'Automatic backup (advanced, GitHub account)')}</b></summary>
    <p class="small" style="margin:6px 0">Tes données sont copiées toutes seules dans ton compte GitHub (gratuit, privé) après chaque modification. Sur un nouveau téléphone, tu remets la même clé et tout revient. À faire une seule fois :</p>
    <ol class="small" style="padding-left:20px;margin:6px 0">
      <li>Pas de compte GitHub? <a href="https://github.com/signup" target="_blank" rel="noopener" style="color:var(--accent);font-weight:700">Crée-en un gratuitement</a> (courriel + mot de passe), puis reviens ici.</li>
      <li>Ouvre <a href="https://github.com/settings/tokens/new?scopes=gist&description=Runelift" target="_blank" rel="noopener" style="color:var(--accent);font-weight:700">ce lien GitHub</a> (connecté à ton compte).</li>
      <li><b>Expiration</b> : choisis « No expiration ». La case <b>gist</b> est déjà cochée, ne touche à rien d'autre.</li>
      <li>Touche <b>Generate token</b>, copie la clé (elle commence par ghp_) et colle-la ici.</li></ol>
    <label>Ton prénom (un fichier de sauvegarde par personne)</label>
    <input id="ghname" placeholder="Ex. : Alissa" value="${esc(S.settings.name || '')}">
    <label>Clé GitHub</label>
    <input id="ghtok" placeholder="ghp_…" autocomplete="off" autocapitalize="off" spellcheck="false">
    <p class="muted small" style="margin:6px 0 0">🔒 Ta clé donne accès à toutes les sauvegardes de ton compte : partage-la seulement avec une personne de confiance (ex. ta conjointe), qui écrit son prénom pour avoir son propre profil. Tes amis doivent créer <b>leur propre clé</b>.</p>
    <button class="btn primary block" data-act="cloud-connect" style="margin-top:8px">Connecter</button><p class="small muted" id="cloudmsg" style="margin:6px 0 0"></p>
    <p class="muted small" style="margin:10px 0 0">⚠️ ${T('GitHub affiche « Too many requests »? C\'est GitHub qui bloque les inscriptions faites trop vite ou depuis l\'appli. Attends 15 à 30 minutes, puis crée ton compte dans <b>Chrome ou Safari</b> (pas dans l\'appli) ou sur un <b>ordinateur</b>, sans VPN. Une fois le compte créé, reviens ici pour la clé. En attendant, utilise la sauvegarde simple.', 'GitHub says “Too many requests”? GitHub blocks sign-ups made too fast or from inside the app. Wait 15 to 30 minutes, then create your account in <b>Chrome or Safari</b> (not in the app) or on a <b>computer</b>, without a VPN. Once the account exists, come back here for the key. Meanwhile, use the simple backup.')}</p></details>`;
  return `<div class="card"><h3>☁️ Sauvegarde automatique</h3>
    <p class="small" style="margin:6px 0">${c.err ? '⚠️ ' + esc(c.err) : c.last ? '✅ Sauvegardé ' + ago(c.last) : '⏳ Première sauvegarde en cours…'}<br><span class="muted">Profil : <b>${esc(c.profile || profLabel(cfile()))}</b> · compte GitHub ${esc(c.user || '')}<br>Envoi automatique après chaque modification</span></p>
    <div class="grid2"><button class="btn sm" data-act="cloud-push">⬆ Sauvegarder maintenant</button><button class="btn sm" data-act="cloud-restore">⬇ Restaurer</button></div>
    <button class="btn sm danger block" data-act="cloud-off" style="margin-top:8px">Déconnecter</button></div>`;
}
function cloudNag() {
  if (cbOn() || cloudOn() || (gdOn() && S.gd.last && Date.now() - new Date(S.gd.last) < 7 * 864e5) || !S.history.length || (S.settings.nagUntil && Date.now() < S.settings.nagUntil)) return '';
  const lb = S.settings.lastBackup; if (lb && Date.now() - new Date(lb) < 7 * 864e5) return '';
  /* 12.127.0 : une seule ligne, et un seul jour par semaine (le rappel revient 7 jours plus tard) */
  const td = dkey(new Date()), nd = S.settings.nagDay;
  if (nd && nd !== td && Date.now() - new Date(nd + 'T12:00') < 7 * 864e5) return '';
  if (nd !== td) { S.settings.nagDay = td; setTimeout(saveLocal, 0); }
  const g = !cbOn();
  return `<div class="card nag nag1">${ic('save', 18)}<b>${lb ? T('Sauvegarde de la semaine', 'Weekly backup') : T('Protège tes données', 'Protect your data')}</b><button class="btn primary sm" data-act="${g ? 'cb-on' : 'export'}">${g ? T('Activer', 'Turn on') : T('Fichier', 'File')}</button><button class="nagx" data-act="nag-later" aria-label="${T('Plus tard', 'Later')}">${ic('x', 16)}</button></div>`;
}
window.addEventListener('online', () => { if (cloudDirty) cloudPush(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && cloudDirty) cloudPush(); });

