/* ===================== Amis via Firebase (pas de fenêtre Google à chaque séance, code court permanent) ===================== */
/* authDomain = adresse montrée par Google à la connexion et dans son courriel (site Hosting du même projet). Elle doit rester dans : domaines autorisés d'Authentication, URI de redirection du client OAuth, sites autorisés de la Browser key */
const FB_CFG = {apiKey: 'AIzaSyBHzpyNNMHcGFwMlkfNFYos60YNOXx7PXo', authDomain: 'runelift.web.app', projectId: 'carnet-muscu-d4a6a', storageBucket: 'carnet-muscu-d4a6a.firebasestorage.app', messagingSenderId: '504976972486', appId: '1:504976972486:web:91436db62e3271f80855c7'};
const FB_V = '10.12.2';
let fbLastErr = null, fbP = null, fbReadyP = null, fbSubs = {}, fbInbox = null, fbRT = null;
const fbIs = c => typeof c === 'string' && c.startsWith('fb:');
const FBCODE = /\b([A-Za-z]{2,4}-\d{4,5})\b/; /* 5 chiffres quand un préfixe est presque plein (audit du 2026-12-25, S8) */
function fbLoad() {
  if (fbP) return fbP;
  const one = src => new Promise((ok, ko) => { const sc = document.createElement('script'); sc.src = src; sc.onload = ok; sc.onerror = () => ko(new Error(T('Connexion Internet requise', 'Internet connection required'))); document.head.appendChild(sc); });
  const b = `https://www.gstatic.com/firebasejs/${FB_V}/`;
  fbP = (async () => { await one(b + 'firebase-app-compat.js'); await Promise.all([one(b + 'firebase-auth-compat.js'), one(b + 'firebase-firestore-compat.js')]); if (!firebase.apps.length) firebase.initializeApp(FB_CFG); return firebase; })();
  fbP.catch(() => { fbP = null; });
  return fbP;
}
const fbDb = () => firebase.firestore();
function fbReady() { if (fbReadyP) return fbReadyP; fbReadyP = fbLoad().then(() => new Promise(ok => { const off = firebase.auth().onAuthStateChanged(u => { off(); ok(u); }); })); fbReadyP.catch(() => { fbReadyP = null; }); return fbReadyP; }
/* Connexion : une seule fois. Firebase la garde ensuite pour toujours (pas de fenêtre après les séances). */
let natSilentT = 0;
async function natGoogleId() { // Android : connexion Google simple (nom + courriel), sans accès Drive, donc sans écran d'autorisation
  const SL = Capacitor.Plugins.SocialLogin; if (!SL) return null;
  if (!natInit) natInit = SL.initialize({google: {webClientId: FB_NATIVE_WEB, mode: 'online'}}); await natInit;
  let r; try { r = await SL.login({provider: 'google', options: {}}); } catch (e) { const m = String(e && (e.message || e) || ''); throw new Error(/cancel/i.test(m) ? T('Connexion annulée', 'Sign-in cancelled') : m); }
  const res = r && r.result || {}, em = res.profile && res.profile.email; if (em) { S.gd = S.gd || {}; if (!S.gd.email) { S.gd.email = em; saveLocal(); } }
  natIdTok = res.idToken || null; return natIdTok;
}
async function natSilent(force) { // Android : récupère la connexion Google déjà autorisée, sans rien demander
  if (!isNative() || (natSilentT && !force) || Date.now() - natSilentT < 60e3) return null; natSilentT = Date.now();
  try {
    const SL = Capacitor.Plugins.SocialLogin; if (!SL) return null;
    if (!natInit) natInit = SL.initialize({google: {webClientId: FB_NATIVE_WEB, mode: 'online'}}); await natInit;
    const r = await SL.login({provider: 'google', options: {style: 'bottom', filterByAuthorizedAccounts: true, autoSelectEnabled: true}});
    const tok = r && r.result && r.result.idToken; if (!tok) return null;
    await firebase.auth().signInWithCredential(firebase.auth.GoogleAuthProvider.credential(tok, null)); return firebase.auth().currentUser;
  } catch (e) { return null; }
}
async function fbSignIn(touch, popup) {
  await fbReady(); const a = firebase.auth(); if (a.currentUser) return a.currentUser;
  if (!touch) return natSilent();
  if (!popup || isNative()) try { if (isNative()) { let tk = null; try { tk = await natGoogleId(); } catch (e) { if (/annul|cancel/i.test(String(e.message || e))) throw e; fbLastErr = e; } if (!tk) { await gdAuthNative(); tk = natIdTok; } if (tk) await a.signInWithCredential(firebase.auth.GoogleAuthProvider.credential(tk, null)); else if (gdTok()) await a.signInWithCredential(firebase.auth.GoogleAuthProvider.credential(null, gdTok())); } else { if (!gdTok()) await gdAuth(false); if (gdTok()) await a.signInWithCredential(firebase.auth.GoogleAuthProvider.credential(null, gdTok())); } if (a.currentUser) return a.currentUser; } catch (e) { console.warn('fb cred', e); fbLastErr = e; }
  if (isNative()) throw new Error(T('Connexion Google impossible', 'Google sign-in failed') + (fbLastErr ? ' : ' + String(fbLastErr.message || fbLastErr).slice(0, 160) : ''));
  if (!popup) throw new Error('needpopup'); // la fenêtre Firebase doit s'ouvrir directement depuis un toucher
  const pr = new firebase.auth.GoogleAuthProvider(); if (S.gd && S.gd.email) pr.setCustomParameters({login_hint: S.gd.email});
  await a.signInWithPopup(pr); return a.currentUser;
}
async function fbEnsureCode(uid) {
  const db = fbDb(), me = await db.collection('users').doc(uid).get();
  if (me.exists && me.data().code) return me.data().code;
  const nm = norm((S.settings.name || '').trim()).replace(/[^a-z]/g, '').toUpperCase(), base = (nm + 'AMI').slice(0, 3);
  /* Audit du 2026-12-25 (S8) et décision du propriétaire. Le code et ma fiche sont écrits ensemble : plus de code pris pour rien si la seconde écriture échouait.
     Après 8 essais ratés (préfixe presque plein, 9 000 codes à 4 chiffres), on passe à 5 chiffres : 90 000 codes de plus. */
  const meRef = db.collection('users').doc(uid);
  for (let i = 0; i < 16; i++) {
    const wide = i >= 8, code = base + '-' + String(wide ? 10000 + Math.floor(Math.random() * 90000) : 1000 + Math.floor(Math.random() * 9000));
    try {
      await db.runTransaction(async t => { const r = db.collection('codes').doc(code), d = await t.get(r); if (d.exists) throw new Error('taken'); t.set(r, {uid}); t.set(meRef, {code}, {merge: true}); });
      return code;
    } catch (e) { if (e.message !== 'taken') throw e; }
  }
  throw new Error(T('Impossible de créer ton code', 'Could not create your code'));
}
/* Ma carte sur Firebase (même contenu que l'ancienne carte Drive, photos réduites si trop gros) */
async function fbPublish(touch) {
  const fr = FRS(); if (!fr.on || !fr.fb) return;
  if (frBusy) { frAgain = true; return; } // un envoi est déjà en cours : on en refait un juste après, avec les dernières données
  let u = null; try { u = await fbSignIn(touch); } catch (e) {}
  if (!u || !navigator.onLine) { fr.pending = true; saveLocal(); return; }
  frBusy = true;
  try {
    let body = await frCardBody();
    try { body = JSON.stringify(await fbPhOut(JSON.parse(body), u.uid)); } catch (e) {} // si les règles ne le permettent pas encore : photos dans la fiche comme avant
    try { body = await fbSocOut(body, u.uid); } catch (e) {} // encouragements, commentaires, raid… dans une petite fiche à part
    const cardKey = body.replace(/"up":"[^"]*"/, '');
    if (cardKey === fr.cardJ && !touch && !fr.pendingCard) { fr.pending = false; fr.err = ''; fr.last = new Date().toISOString(); fr.sig = frSig(); frBusy = false; saveLocal(); lbPush(); if (frAgain) { frAgain = false; setTimeout(() => frPublish(false), 300); } return; } // rien de neuf dans la fiche principale
    if (body.length > 900000) { const o = JSON.parse(body); o.p = (o.p || []).slice(-3); body = JSON.stringify(o); if (body.length > 900000) { o.p = []; (o.s || []).forEach(x => delete x.img); body = JSON.stringify(o); } }
    const sig = frSig();
    if (fbPubW) { throw new Error(T('envoi précédent pas encore arrivé', 'previous send not arrived yet')); }
    const w = fbPubW = fbDb().collection('users').doc(u.uid).set({card: body, name: (S.settings.name || '').trim(), ...(fr.code ? {code: fr.code} : {}), up: new Date().toISOString()}, {merge: true}); /* le code n'est jamais remplacé par du vide : une fois posé, il ne change plus */
    w.then(() => { if (fbPubW === w) fbPubW = null; if (FRS().pending) frQueue(false); }, () => { if (fbPubW === w) fbPubW = null; });
    await Promise.race([w, new Promise((_, no) => setTimeout(() => no(new Error(T('connexion trop lente', 'connection too slow'))), 25000))]);
    fr.pending = false; fr.err = ''; fr.last = new Date().toISOString(); fr.sig = sig; fr.pubName = (S.settings.name || '').trim(); fr.cardJ = body.replace(/"up":"[^"]*"/, '');
    try { const hid = new Set(fr.hide || []), hs = S.history.filter(h => !hid.has(h.id)), L = hs[hs.length - 1]; if (L && fr.lastId !== L.id) fbDb().collection('users').doc(u.uid).set({last: {id: String(L.id), n: String(L.routineName || '').slice(0, 60), d: new Date(L.date).toISOString()}}, {merge: true}).then(() => { FRS().lastId = L.id; saveLocal(); }, () => {}); } catch (e) {}
  } catch (e) { fr.pending = true; fr.err = e.message || String(e); }
  frBusy = false; saveLocal(); lbPush(); hPub();
  if (frAgain) { frAgain = false; setTimeout(() => frPublish(false), 300); }
  if (cur().v === 'friends') render();
}
