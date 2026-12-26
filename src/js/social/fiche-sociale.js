/* ---------- Fiche sociale à part : users/{uid}/x/soc ----------
   Un « j'aime », un commentaire ou un coup au boss ne renvoie plus toute la fiche à chaque ami : seulement cette petite fiche. */
const SOCK = ['re', 'cm', 'ch', 'ca', 'cb', 'cpf', 'cn', 'cp', 'gg', 'rd', 'rdp', 'lw', 'sx', 'sxp', 'cw'];
async function fbSocOut(body, uid) {
  const fr = FRS(), o = JSON.parse(body), soc = {}; SOCK.forEach(k => { if (k in o) soc[k] = o[k]; });
  const j = JSON.stringify(soc);
  if (j !== fr.socJ || !fr.socOk) { try { await fbDb().collection('users').doc(uid).collection('x').doc('soc').set({j, up: new Date().toISOString()}); fr.socJ = j; fr.socOk = 1; } catch (e) { fr.socOk = 0; return body; } } // règles pas encore là : tout reste dans la fiche
  SOCK.forEach(k => delete o[k]); o.so = 1; return JSON.stringify(o);
}
const frSocPend = {};
function frSocIn(c, j) { // fiche sociale reçue d'un ami : vérifiée, puis fusionnée dans sa fiche
  let raw; try { raw = JSON.parse(j); } catch (e) { return null; } if (!raw || typeof raw !== 'object') return null;
  const d = safeCard({app: 'carnet-muscu', name: '', ...raw}); if (!d) return null; const o = {}; SOCK.forEach(k => { if (k in d) o[k] = d[k]; }); return o;
}
function frSocMerge(c) { const x = frData[c], so = frSocPend[c]; if (x && x.d && x.d.so && so) Object.assign(x.d, so); }

/* ---------- Photos des amis hors de la fiche ----------
   Avant : les photos étaient dans la fiche (jusqu'à 900 Ko), renvoyée en entier à chaque « j'aime ». Avec des milliers d'utilisateurs, c'est
   des dizaines de Go par mois. Maintenant : users/{uid}/ph/{id}, envoyée une seule fois, lue seulement quand elle arrive à l'écran, puis gardée sur le téléphone. */
const phHash = v => { let h = 0; for (let i = Math.max(0, v.length - 200); i < v.length; i++) h = (h * 31 + v.charCodeAt(i)) | 0; return (v.length.toString(36) + (h >>> 0).toString(36)).slice(0, 14); };
async function fbPhOut(o, uid) {
  /* 12.127.0 : 8 photos de séance (s0-s7) et 8 de progrès (p0-p7) au plus, à emplacement fixe (règle Firestore) ;
     la fiche garde « emplacement-empreinte » (ex. s3-1kx9a) pour que le cache des amis change avec la photo. */
  const fr = FRS(), col = fbDb().collection('users').doc(uid).collection('ph');
  const prev = fr.phSlot && typeof fr.phSlot === 'object' ? fr.phSlot : {}, next = {};
  if (Array.isArray(fr.phUp)) { for (const pid of fr.phUp) col.doc(pid).delete().catch(() => {}); delete fr.phUp; } /* anciennes photos (noms libres) */
  const put = async (pid, img, d) => { const h = phHash(img); next[pid] = h; if (prev[pid] === h) return h; try { await col.doc(pid).set({img, d: String(d || '').slice(0, 40)}); return h; } catch (e) { delete next[pid]; return ''; } };
  let i = 0; for (const x of o.s || []) if (x.img && i < 8) { const pid = 's' + i++, h = await put(pid, x.img, x.d); if (h) { x.pi = pid + '-' + h; delete x.img; } }
  i = 0; for (const x of o.p || []) if (x.img && i < 8) { const pid = 'p' + i++, h = await put(pid, x.img, x.d); if (h) { x.pi = pid + '-' + h; delete x.img; } }
  for (const pid of Object.keys(prev)) if (!next[pid]) col.doc(pid).delete().catch(() => {}); /* emplacement libéré */
  fr.phSlot = next; return o;
}
const FRP_MAX = 150; // photos d'amis gardées sur le téléphone (les plus anciennes sont effacées)
async function frpGet(c, pid) {
  const k = 'fr:' + c + ':' + pid; let d = await phSrc(k); if (d) return d;
  const u = await fbSignIn(false).catch(() => null); if (!u || !fbIs(c)) return '';
  try { const doc = await fbDb().collection('users').doc(c.slice(3)).collection('ph').doc(/^[sp][0-7]-/.test(pid) ? pid.slice(0, 2) : pid).get(); d = doc.exists ? String(doc.data().img || '') : ''; } catch (e) { return ''; }
  if (!/^data:image\/(jpeg|png|webp);base64,/.test(d)) return '';
  phCache[k] = d; phPut(k, d).catch(() => {});
  try { const L = JSON.parse(localStorage.getItem('cm-frp') || '[]').filter(x => x !== k); L.push(k); while (L.length > FRP_MAX) { const o = L.shift(); phDel(o).catch(() => {}); delete phCache[o]; } localStorage.setItem('cm-frp', JSON.stringify(L)); } catch (e) {}
  return d;
}
async function fbFetch(c) {
  const u = await fbSignIn(false); if (!u) throw new Error(T('connexion Amis requise', 'Friends sign-in required'));
  const doc = await fbDb().collection('users').doc(c.slice(3)).get();
  if (!doc.exists || !doc.data().card) throw new Error('gone');
  const d = cardIn(JSON.parse(doc.data().card), doc.data().h); if (!d) throw new Error('gone');
  if (d.so) { try { const sd = await fbDb().collection('users').doc(c.slice(3)).collection('x').doc('soc').get(); const o = sd.exists ? frSocIn(c, String(sd.data().j || '')) : null; if (o) { frSocPend[c] = o; Object.assign(d, o); } } catch (e) {} }
  return d;
}
async function fbResolve(code) {
  const d = await fbDb().collection('codes').doc(code.toUpperCase()).get();
  const id = d.exists ? sUid(d.data().uid) : ''; if (!id) throw new Error('gone'); return 'fb:' + id;
}
/* Prévenir un ami que je l'ai ajouté : il m'ajoute automatiquement de son côté */
async function fbNotifyAdd(c) {
  const fr = FRS(), u = firebase.auth().currentUser; if (!u || !fr.fb || !fbIs(c)) return;
  try { await inboxAdd(c.slice(3), inboxPayload(u.uid, myNm(), {type: 'add'})); } catch (e) { console.warn('inbox', e); }
}
const fbRerender = () => { clearTimeout(fbRT); fbRT = setTimeout(() => { frSaveCache(); saveLocal(); try { socialCheck(); } catch (e) {} if (['friends', 'profile', 'guild'].includes(cur().v) && !modals.length && cur().v !== 'workout') render(); }, 400); };
/* Écoute en direct : les cartes de mes amis + les nouvelles demandes d'amis */
const fbSocSubs = {};
function fbWatch() {
  if (typeof firebase === 'undefined' || !firebase.apps.length) return;
  const u = firebase.auth().currentUser; if (!u) return;
  const fr = FRS(), want = fr.list.filter(f => fbIs(f.c)).map(f => f.c);
  Object.keys(fbSubs).forEach(c => { if (!want.includes(c)) { fbSubs[c](); delete fbSubs[c]; } });
  want.forEach(c => {
    if (fbSubs[c]) return;
    fbSubs[c] = fbDb().collection('users').doc(c.slice(3)).onSnapshot(doc => {
      const f = FRS().list.find(x => x.c === c);
      if (!doc.exists || !doc.data().card) { if (f) f.gone = true; fbRerender(); return; }
      const raw = doc.data().card, live = safeLive(doc.data().live), prev = frData[c], hd = sH(doc.data().h);
      if (prev && prev.raw === raw && (prev.d.h || '') === hd && JSON.stringify(prev.live || null) === JSON.stringify(live)) return; // rien de nouveau : pas de rechargement de la page
      let d; try { d = cardIn(JSON.parse(raw), hd); } catch (e) { return; } if (!d) return;
      frData[c] = {d, raw, t: Date.now(), live}; frSocMerge(c); if (f) { f.n = d.name; f.gone = false; f.err = ''; } fbRerender();
    }, e => {
      const f = FRS().list.find(x => x.c === c); if (f) f.err = e.code || e.message;
      /* 12.15.7 : une écoute coupée par une erreur ne revenait qu'en relançant l'appli ; on la recrée plus tard. */
      delete fbSubs[c]; clearTimeout(fbWatch.retry); fbWatch.retry = setTimeout(fbWatch, 30000);
    });
  });
  Object.keys(fbSocSubs).forEach(c => { if (!want.includes(c)) { fbSocSubs[c](); delete fbSocSubs[c]; delete frSocPend[c]; delete frLiveX[c]; } });
  blkSync(); wpSoon();
  want.forEach(c => {
    if (fbSocSubs[c]) return;
    /* une seule écoute pour les deux petites fiches de l'ami : « soc » (défis, réactions) et « live » (séance en cours, audit du 2026-12-25) */
    fbSocSubs[c] = fbDb().collection('users').doc(c.slice(3)).collection('x').onSnapshot(qs => {
      qs.docChanges().forEach(ch => { const doc = ch.doc;
        if (doc.id === 'live') { const L = ch.type === 'removed' ? null : liveIn(doc.data()); if (JSON.stringify(L) === JSON.stringify(frLiveX[c] || null)) return; frLiveX[c] = L; fbRerender(); return; }
        if (doc.id !== 'soc' || ch.type === 'removed') return; const j = String(doc.data().j || ''); if (frSocPend[c] && frSocPend[c]._j === j) return;
        const o = frSocIn(c, j); if (!o) return; Object.defineProperty(o, '_j', {value: j, enumerable: false}); frSocPend[c] = o; frSocMerge(c); fbRerender(); });
    }, () => { delete fbSocSubs[c]; }); // coupée : recréée au prochain fbWatch
  });
  if (!fbInbox) fbInbox = fbDb().collection('inbox').doc(u.uid).collection('m').onSnapshot(qs => {
    qs.docChanges().forEach(ch => {
      if (ch.type !== 'added') return; try { fbInboxMsg(ch.doc.data(), u.uid); } catch (e) { console.warn('msg', e); }
      ch.doc.ref.delete().catch(() => {});
    });
  }, e => { console.warn('inbox', e); fbInbox = null; clearTimeout(fbWatch.retry); fbWatch.retry = setTimeout(fbWatch, 30000); }); /* une écoute coupée par une erreur ne revient jamais seule : sans ça, plus aucune demande d'ami avant de relancer l'appli */
}
/* Arrêt du partage : tout ce que mes amis pouvaient encore lire est effacé (carte, séance en direct, dernière séance, fiche sociale, photos) */
async function fbUnshare(uid) {
  const fr = FRS(), me = fbDb().collection('users').doc(uid), ok = p => p.catch(() => {});
  await me.set({card: '', live: null, last: null}, {merge: true});
  await Promise.all([ok(me.collection('x').doc('soc').delete()), ok(me.collection('x').doc('live').delete()), ...Object.keys(fr.phSlot || {}).map(pid => ok(me.collection('ph').doc(pid).delete()))]);
  delete fr.phSlot; delete fr.socJ; delete fr.cardJ; delete fr.lastId; fr.socOk = 0; liveLast = ''; try { localStorage.removeItem(LIVE_KEY); } catch (e) {}
}
/* Activer (ou passer à) l'amitié Firebase */
/* Ancienne carte Drive : supprimée 30 jours après le passage au nouveau système (le temps que les amis suivent le lien) */
async function fbCleanDrive() { const fr = FRS(); if (!fr.drv) return; fr.drvT = fr.drvT || new Date().toISOString(); if (Date.now() - new Date(fr.drvT) < 30 * 864e5 || !frTokOk()) return;
  try { await fetch(`https://www.googleapis.com/drive/v3/files/${fr.drv}`, {method: 'DELETE', headers: {Authorization: 'Bearer ' + gdTok()}}); } catch (e) {} delete fr.drv; delete fr.drvT; saveLocal(); }
async function fbStart() {
  if (!await ugcGate()) return; /* 12.171.0 : règles de la communauté avant d'activer les amis */
  const fr = FRS(); fr.list = fr.list || []; fr.hide = fr.hide || [];
  toast(T('⏳ Connexion…', '⏳ Signing in…'));
  let u; try { u = await fbSignIn(true, fbStart.popup); } catch (e) {
    if (e.message === 'needpopup') { modal(`<h2>👥 ${T('Dernière étape', 'Last step')}</h2><p>${T('Connecte-toi avec Google pour activer les amis. C\'est la seule fois : après, plus jamais de fenêtre.', 'Sign in with Google to turn on friends. This is the only time: after that, no more windows.')}</p><button class="btn primary block" data-act="fb-popup">${T('Se connecter avec Google', 'Sign in with Google')}</button>`); return; }
    toast('⚠️ ' + (e.code === 'auth/popup-closed-by-user' ? T('Connexion annulée', 'Sign-in cancelled') : e.message)); return; }
  if (!u) { toast(T('⚠️ Connexion annulée', '⚠️ Sign-in cancelled')); return; }
  try { fr.code = await fbEnsureCode(u.uid); } catch (e) { toast('⚠️ ' + e.message); return; }
  const fbc = 'fb:' + u.uid;
  // Ancienne carte Drive : on y laisse un lien vers la nouvelle, pour que les amis passent tout seuls au nouveau système
  if (fr.on && fr.file && !fbIs(fr.file)) { fr.fbPtr = fbc; try { await frPublishDrive(true); } catch (e) {} fr.drv = fr.file; }
  fr.fbPtr = fbc; fr.file = fbc; fr.on = true; fr.fb = true; if (fr.drv) fr.drvT = new Date().toISOString(); if (!S.cb || S.cb.on === undefined) CB().on = true; save();
  if (cbOn()) setTimeout(() => cbPush(true), 1500);
  await fbPublish(true);
  fbWatch(); fbAllowSync(); fr.list.filter(f => fbIs(f.c)).forEach(f => fbNotifyAdd(f.c));
  render(); if (!myH()) openHandlePick(true); else frShowCode();
}

