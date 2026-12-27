/* ===================== Notifications entre amis, appli fermée (web et iPhone) =====================
   Un ami m'envoie quelque chose : son appli passe par le petit serveur PUSH_URL (serveur/notifications/worker.js), qui dépose le message dans ma boîte
   avec SON jeton (les règles Firestore décident) puis réveille mon téléphone. sw.js écrit le texte ici, avec le nom pris dans MA liste d'amis.
   PUSH_URL vide (runelift-config.js) : rien ne change, les messages partent comme avant. Le choix est propre à l'appareil : localStorage « rl-wp »
   {on, ep adresse, u compte, sig réglages envoyés, t}. Appli Android : waSync (jeton Google, réglage « Nouvelles de mes amis » qui existait déjà). Coquille iPhone : pas concernée. */
const WP_T = ['sh', 'req', 'add', 'acc', 'cheer', 'ch', 'cha', 'go'];
const wpGet = () => { try { return JSON.parse(localStorage.getItem('rl-wp') || '{}') || {}; } catch (e) { return {}; } };
const wpPut = o => { try { localStorage.setItem('rl-wp', JSON.stringify(o)); } catch (e) {} };
/* '' = rien à offrir, 'ios' = il faut d'abord l'icône à l'écran d'accueil, 'off', 'no' = bloquées, 'on' */
function wpState() {
  if (!PUSH_URL || isNative() || !('serviceWorker' in navigator)) return '';
  if (isIOS && !isStandalone()) return 'ios';
  if (!('PushManager' in window) || !('Notification' in window)) return '';
  if (Notification.permission === 'denied') return 'no';
  return wpGet().on && Notification.permission === 'granted' ? 'on' : 'off';
}
/* « ready » ne répond jamais sans service worker : sans limite, la suppression du compte restait figée */
const wpReg = () => Promise.race([navigator.serviceWorker.ready, new Promise((_, no) => setTimeout(() => no(new Error('sw')), 8000))]);
async function wpCall(path, body, auth) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), 8000), h = {'Content-Type': 'application/json'};
  try { if (auth) h.Authorization = 'Bearer ' + await firebase.auth().currentUser.getIdToken(); return await fetch(PUSH_URL + path, {method: body ? 'POST' : 'GET', headers: h, signal: c.signal, ...(body ? {body: JSON.stringify(body)} : {})}); } finally { clearTimeout(t); }
}
/* Dépose un message dans la boîte d'un ami. Serveur absent ou en panne : écriture directe, comme avant (il le voit en ouvrant l'appli). */
async function inboxPut(to, mid, data) {
  if (PUSH_URL && WP_T.includes(data.type)) {
    let st = 0; try { st = (await wpCall('/m', {to, id: mid, d: data}, true)).status; } catch (e) {}
    if (st === 200) return; if (st === 403) { const e = new Error('permission-denied'); e.code = 'permission-denied'; throw e; }
  }
  await fbDb().collection('inbox').doc(to).collection('m').doc(mid).set(data);
}
/* Active sur cet appareil. À appeler directement d'un toucher : sinon l'iPhone refuse la question. */
async function wpOn() {
  const st = wpState(); if (st === 'ios') { delete S.settings.iosHintOff; iosHint(); return false; }
  if (!st) { toast(T('Notifications non disponibles sur ce navigateur', 'Notifications not available in this browser')); return false; }
  const p = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
  if (p !== 'granted') { toast(T('⚠️ Autorise les notifications pour Runelift dans les réglages du téléphone', '⚠️ Allow notifications for Runelift in your phone settings')); render(); return false; }
  wpPut({...wpGet(), on: 1, sig: ''}); const ok = await wpSync(true); if (!ok) wpPut({...wpGet(), on: 0});
  toast(ok ? T('Notifications d’amis activées', 'Friend notifications are on') : T('⚠️ Activation impossible : vérifie ta connexion et réessaie', '⚠️ Couldn’t turn on: check your connection and try again')); render(); return ok;
}
async function wpOff() {
  const o = wpGet(); wpPut({on: 0, ask: 1}); if (!PUSH_URL) return;
  try { if (o.ep && o.u) await wpCall('/u', {u: o.u, e: o.ep}); } catch (e) {}
  try { const g = await navigator.serviceWorker.getRegistration(), s = g && await g.pushManager.getSubscription(); if (s) await s.unsubscribe(); } catch (e) {}
  try { await (await caches.open('carnet-remind')).delete('./__amis.json'); } catch (e) {}
}
/* Au démarrage et quand la liste d'amis change : noms gardés pour sw.js, abonnement renouvelé s'il a changé (téléphone, compte, réglages) ou après 30 jours */
let wpBusy = false, wpT = 0;
const wpSoon = () => { clearTimeout(wpT); wpT = setTimeout(() => wpSync(false), 3000); };
async function wpSync(now) {
  if (wpBusy || wpState() !== 'on') return false; wpBusy = true;
  try {
    const u = firebase.auth().currentUser; if (!u) return false;
    const n = {}; FRS().list.forEach(f => { if (fbIs(f.c)) n[f.c.slice(3)] = String(((frData[f.c] || {}).d || {}).name || f.n || '').slice(0, 40); });
    await (await caches.open('carnet-remind')).put('./__amis.json', new Response(JSON.stringify({n, l: isEN() ? 'en' : 'fr'}), {headers: {'Content-Type': 'application/json'}}));
    const pm = (await wpReg()).pushManager; let s = await pm.getSubscription();
    if (!s) { const {k} = await (await wpCall('/k')).json(); s = await pm.subscribe({userVisibleOnly: true, applicationServerKey: Uint8Array.from(atob(k.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))}); }
    const o = wpGet(), no = S.settings.wpGo === false ? ['go'] : [], sig = u.uid + '|' + no; if (!now && o.ep === s.endpoint && o.sig === sig && Date.now() - o.t < 30 * 864e5) return true;
    if (o.ep && o.u && (o.u !== u.uid || o.ep !== s.endpoint)) await wpCall('/u', {u: o.u, e: o.ep}).catch(() => {});
    const r = await wpCall('/s', {s: s.toJSON(), no}, true); if (!r.ok) return false; wpPut({on: 1, ask: 1, ep: s.endpoint, u: u.uid, sig, t: Date.now()}); return true;
  } catch (e) { console.warn('wp', e); return false; } finally { wpBusy = false; }
}
/* Appli Android : même serveur, livré par Google et écrit par l'APK (RLPushService.kt, status().ami = 1 ; un APK plus vieux garde sa vérification aux 2 heures). Appelé par bgSync (telephone.js), donc au démarrage,
   à la connexion, à la déconnexion et quand le réglage change. Rend true si les notifications rapides marchent. */
async function waSync(on) {
  try {
    if (!PUSH_URL || !isNative() || isIOSApp()) return false; const FM = Capacitor.Plugins && Capacitor.Plugins.FirebaseMessaging, o = wpGet(); if (!FM || !FM.getToken) return false;
    if (on) { const st = await LV().status(); if (!st || st.ami !== 1) return false; }
    if (on) { const p = await FM.checkPermissions(); on = !!p && p.receive === 'granted'; }
    if (!on) { if (o.ep && o.u) { wpPut({}); await wpCall('/u', {u: o.u, e: o.ep}); } return false; }
    const u = firebase.auth().currentUser; if (!u) return false;
    const g = (await FM.getToken()).token, no = S.settings.wpGo === false ? ['go'] : [], sig = u.uid + '|' + no;
    if (o.ep === g && o.sig === sig && Date.now() - o.t < (o.g ? 720 : 1) * 36e5) return !!o.g;
    if (o.ep && o.u && (o.u !== u.uid || o.ep !== g)) await wpCall('/u', {u: o.u, e: o.ep}).catch(() => {});
    const r = await wpCall('/s', {g, no}, true); if (!r.ok) return !!o.g; const j = await r.json(); wpPut({ep: g, u: u.uid, sig, g: j.g ? 1 : 0, t: Date.now()}); return !!j.g;
  } catch (e) { return !!wpGet().g; }
}
/* Carte dans Amis et dans les notifications, tant que ce n'est pas réglé */
function wpCard() {
  const st = wpState(); if (!(st === 'off' || st === 'ios') || wpGet().no || !FRS().fb || !FRS().list.length) return '';
  return `<div class="card wpc"><div class="row" style="gap:10px;align-items:flex-start">${ic('bell', 20)}<div style="flex:1;min-width:0"><b>${T('Reçois les nouvelles de tes amis tout de suite', 'Hear from your friends right away')}</b><div class="small muted" style="margin-top:2px">${st === 'ios' ? T('Sur iPhone, il faut d’abord ajouter Runelift à ton écran d’accueil.', 'On iPhone, add Runelift to your home screen first.') : T('Partages, demandes, encouragements et défis, même quand l’appli est fermée.', 'Shares, requests, cheers and challenges, even when the app is closed.')}</div></div></div>
    <div class="row" style="gap:8px;margin-top:10px"><button class="btn primary sm" style="flex:1" data-act="wp-on">${st === 'ios' ? T('Voir comment', 'Show me how') : T('Activer', 'Turn on')}</button><button class="btn sm" data-act="wp-no">${T('Non merci', 'No thanks')}</button></div></div>`;
}
/* Réglages → Notifications → Amis */
function wpSet() {
  const st = wpState(); if (!st) return ''; if (st === 'ios') return sBtn('wp-on', T('Notifications de tes amis', 'Friend notifications'), {sub: T('Ajoute d’abord Runelift à ton écran d’accueil', 'Add Runelift to your home screen first')});
  return sTog('wpush', st === 'on', T('Notifications de tes amis', 'Friend notifications'), T('Partages, demandes, encouragements et défis, même quand l’appli est fermée. Réglage de cet appareil.', 'Shares, requests, cheers and challenges, even when the app is closed. This device only.')) +
    (st === 'on' ? sTog('wpGo', S.settings.wpGo !== false, T('Quand un ami commence une séance', 'When a friend starts a workout')) : '') + (st === 'no' ? sWarn(T('Les notifications de Runelift sont bloquées dans les réglages de ton téléphone ou de ton navigateur.', 'Runelift notifications are blocked in your phone or browser settings.')) : '');
}
/* Une seule fois par appareil, quand j'ai au moins un ami et que rien n'est ouvert */
setTimeout(() => { try { if (wpState() !== 'off' || wpGet().ask || !FRS().fb || !FRS().list.length || S.active || modals.length || document.querySelector('.ob, .reqpop, #tour')) return; wpPut({...wpGet(), ask: 1});
  modal(`<h2 style="margin-top:0">${T('Reçois les nouvelles de tes amis tout de suite', 'Hear from your friends right away')}</h2><p>${T('Quand un ami te partage une séance, t’encourage ou te lance un défi, ton téléphone te prévient, même si l’appli est fermée.', 'When a friend shares a workout, cheers you on or challenges you, your phone tells you, even if the app is closed.')}</p>
    <button class="btn primary block" data-act="wp-on">${T('Activer', 'Turn on')}</button><button class="btn block ghost" data-act="close" style="margin-top:8px">${T('Plus tard', 'Later')}</button>`); } catch (e) {} }, 9000);
