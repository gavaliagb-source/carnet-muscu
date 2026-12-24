/* ===================== Entraîneur et clients : la base (Firestore coachs/{entraîneur}/c|m|b/{client}, règles dans firestore.rules) =====================
   Le client écrit SA fiche (c), l'entraîneur écrit SES mots (m). Une fiche effacée ne revient jamais toute seule : le client met à jour avec update(), qui échoue si elle n'existe plus (ptSync → ptLost).
   Lectures : le client écoute un seul document ; l'entraîneur lit une fiche par client quand il ouvre sa liste (100 au plus). */
const PT_EVERY = 4 * 60e3, PTD = {L: null, t: 0, m: {}, b: null, demo: false, err: ''};
let ptBusy = false, ptAgain = false, ptOff = null, ptMs = [], ptWait = null;
const ptCol = u => fbDb().collection('coachs').doc(u), ptNow = () => firebase.firestore.FieldValue.serverTimestamp();
const ptTs = v => { try { return v && typeof v.toMillis === 'function' ? v.toMillis() : +new Date(v) || 0; } catch (e) { return 0; } };
const ptRace = (p, ms = 15000) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('slow')), ms))]);
const ptLs = v => { try { if (v === undefined) return JSON.parse(localStorage.getItem('rl-pt') || '{}') || {}; if (v) localStorage.setItem('rl-pt', JSON.stringify(v)); else localStorage.removeItem('rl-pt'); } catch (e) {} return {}; };
async function ptUser() { let u = null; try { u = await fbSignIn(false); } catch (e) {} return u; }
/* Compte Google exigé ; sinon une fenêtre qui explique */
async function ptNeedUser() {
  if (!navigator.onLine) { toast(T('Il faut une connexion Internet', 'You need an Internet connection')); return null; }
  const u = await ptUser(); if (u) return u;
  modal(`${shHead(T('Connecte-toi d’abord', 'Sign in first'))}<div class="sbd"><p>${T('Il faut ton compte Google pour relier un entraîneur et un client.', 'Your Google account is needed to link a coach and a client.')}</p></div><div class="sft"><button class="btn primary block" data-act="cb-on">${T('Se connecter avec Google', 'Sign in with Google')}</button></div>`, {id: 'ptlog'}); return null;
}
/* Réservé aux 18 ans et plus au début (données de santé) ; un joueur banni n'y a pas accès */
function ptAllowed() {
  if (typeof mdrBan === 'function' && mdrBan()) { toast(T('Ton accès aux fonctions en ligne est suspendu', 'Your access to online features is suspended')); return false; }
  if (ugcAge() < 18) { toast(T('Réservé aux 18 ans et plus', 'For ages 18 and up')); return false; } return true;
}
const ptErr = e => /permission|insufficient/i.test(String((e && (e.code || e.message)) || '')) ? T('Refusé par le serveur', 'Refused by the server') : T('Connexion trop lente ou coupée : réessaie', 'Connection too slow or lost: try again');

/* ---------- Côté client ---------- */
/* Le nom de l'entraîneur derrière un code, ou null */
async function ptFind(code) {
  const id = sUid(((await ptRace(fbDb().collection('codes').doc(code).get())).data() || {}).uid); if (!id) return null;
  const d = await ptRace(ptCol(id).get()); return d.exists ? {u: id, n: sName(safeIn((d.data() || {}).n))} : null;
}
async function ptJoin(co, sh) {
  const u = await ptNeedUser(); if (!u) return false; const c = {u: co.u, me: u.uid, n: co.n, t: new Date().toISOString(), sh, goal: 0, ack: {}, ci: []};
  S.pt = S.pt || {}; const old = S.pt.c; S.pt.c = c; const o = ptSnap(sh);
  try { await ptRace(ptCol(co.u).collection('c').doc(u.uid).set({n: myNm().slice(0, 40), sh, j: JSON.stringify(o), cv: 1, t0: ptNow(), ts: ptNow()})); }
  catch (e) { S.pt.c = old || null; toast(/permission|insufficient/i.test(String(e.code || e.message)) ? T('Cet entraîneur n’accepte pas ta demande', 'This coach isn’t accepting your request') : ptErr(e)); return false; }
  ptLs({h: strHash(JSON.stringify(o)), t: Date.now()}); save(); ptWatch(); ptPing(co.u, 'n'); return true;
}
/* Envoie le résumé s'il a changé. force = tout de suite (choix de partage, réponse, bilan) */
async function ptSync(force) {
  const c = ptC(); if (!c || !navigator.onLine) return false; if (c.stop) return ptStop(true); if (ptBusy) { if (force) ptAgain = true; return false; }
  const st = ptLs(), now = Date.now(); if (!force && now - (+st.t || 0) < PT_EVERY) return false;
  const j = JSON.stringify(ptSnap()), h = strHash(j + JSON.stringify(c.sh) + myNm()); if (!force && h === st.h) return true;
  ptBusy = true; let ok = false;
  try { const u = await ptUser(); if (!u || (c.me && c.me !== u.uid)) return false; const ref = ptCol(c.u).collection('c').doc(u.uid);
    try { await ptRace(ref.update({n: myNm().slice(0, 40), sh: c.sh, j, cv: 1, ts: ptNow()})); ptLs({h, t: Date.now()}); ok = true; }
    catch (e) { let gone = false; if (String(e.message) !== 'slow') try { gone = !(await ptRace(ref.get())).exists; } catch (x) {} if (gone && ptC() === c && !c.stop) ptLost(); }
  } finally { ptBusy = false; if (ptAgain) { ptAgain = false; setTimeout(() => ptSync(true), 50); } }
  return ok;
}
/* L'entraîneur t'a retiré, ou l'accès a été coupé depuis un autre appareil */
function ptLost() { const n = (ptC() || {}).n || ''; ptUnlink(); notifAdd({type: 'pt', key: 'ptx:' + Date.now(), name: n, txt: T(`Le suivi avec ${n} est terminé. Il ne voit plus rien.`, `Coaching with ${n} has ended. They no longer see anything.`)}); if (cur().v === 'mycoach') render(); }
function ptUnlink() { if (ptOff) { try { ptOff(); } catch (e) {} ptOff = null; } ptMs = []; ptLs(null); if (S.pt) S.pt.c = null; save(); }
/* Couper l'accès : la fiche et les mots sont effacés. Sans réseau, on le retient et on recommence jusqu'à ce que ce soit fait */
async function ptStop(quiet) {
  const c = ptC(); if (!c) return true; c.stop = 1; save(); let ok = false;
  try { const u = await ptUser(); if (u && navigator.onLine) { const r = ptCol(c.u); await ptRace(r.collection('c').doc(c.me || u.uid).delete()); ok = true; r.collection('m').doc(c.me || u.uid).delete().catch(() => {}); } } catch (e) {}
  if (ok) { ptUnlink(); if (!quiet) toast(T('Accès coupé : ton entraîneur ne voit plus rien', 'Access removed: your coach no longer sees anything')); } else if (!quiet) toast(T('Pas de réseau : l’accès sera coupé dès que tu seras en ligne', 'No network: access will be removed as soon as you’re online'));
  if (cur().v === 'mycoach') render(); return ok;
}
/* Écoute les mots de l'entraîneur : un seul document */
function ptWatch() {
  const c = ptC(); if (!c || c.stop || ptOff || typeof firebase === 'undefined' || !firebase.apps.length) return; const u = fbMe(); if (!u || (c.me && c.me !== u.uid)) return;
  ptOff = ptCol(c.u).collection('m').doc(u.uid).onSnapshot(d => { if (ptC() !== c && (ptC() || {}).u !== c.u) return; ptMs = d.exists ? ptMsgIn(String((d.data() || {}).j || '')) : []; ptRvClean();
    ptMs.forEach(m => { if (!ptAck(m.id) && Date.now() - m.t < 21 * 864e5) notifAdd({type: 'pt', key: 'pt:' + m.id, name: c.n, uid: c.u, txt: `${c.n} : ${ptMsgTxt(m)}`.slice(0, 140)}); });
    bellUpd(); if (cur().v === 'mycoach') ptRedraw(); else if (cur().v === 'profile' && !modals.length) render(); ptAuto(); }, () => { ptOff = null; clearTimeout(ptWait); ptWait = setTimeout(ptWatch, 60000); });
}
const ptAck = id => ((ptC() || {}).ack || {})[id] || '';
function ptAckSet(id, v) { const c = ptC(); if (!c) return; const keep = new Set(ptMs.map(m => m.id)); c.ack = Object.fromEntries(Object.entries({...(c.ack || {}), [id]: v}).filter(([k]) => keep.has(k) || k === id)); NOTIFS().forEach(n => { if (n.key === 'pt:' + id) n.read = true; }); save(); bellUpd(); ptSync(true); }

/* ---------- Côté entraîneur ---------- */
async function ptPro(n) {
  const u = await ptNeedUser(); if (!u) return false;
  try { const code = await ptRace(fbEnsureCode(u.uid)); await ptRace(ptCol(u.uid).set({n, ts: ptNow()})); S.pt = S.pt || {}; S.pt.p = {...(S.pt.p || {}), on: 1, n, code, t: new Date().toISOString()}; save(); return true; } catch (e) { toast(ptErr(e)); return false; }
}
async function ptLoad(force) {
  if (PTD.demo) return PTD.L; if (!ptP()) return null; if (!force && PTD.L && Date.now() - PTD.t < 60e3) return PTD.L; if (PTD.p) return PTD.p;
  PTD.p = (async () => { try { const u = await ptUser(); if (!u) throw new Error('auth'); const q = await ptRace(ptCol(u.uid).collection('c').limit(100).get());
    PTD.L = q.docs.map(d => ptRowOf(sUid(d.id), d.data() || {})).filter(Boolean); PTD.t = Date.now(); PTD.err = ''; }
    catch (e) { PTD.err = String(e.message) === 'auth' ? T('Connecte-toi avec Google pour voir tes clients', 'Sign in with Google to see your clients') : ptErr(e); } PTD.p = null; return PTD.L; })(); return PTD.p;
}
/* Une fiche reçue, contrôlée ; raw sert à voir si elle a changé */
const ptRowOf = (id, x) => id && !isBlk(id) ? {u: id, n: sName(safeIn(x.n)), o: ptSafe(String(x.j || '')), sh: ptShIn(x.sh), up: ptTs(x.ts), t0: ptTs(x.t0), seen: +(((ptP() || {}).seen || {})[id]) || 0, raw: String(x.j || '') + JSON.stringify(x.sh || {})} : null;
const ptShIn = v => { v = ptObj(v); return {f: sInt(v.f, 0, 0, 2), w: v.w ? 1 : 0, h: v.h ? 1 : 0, g: v.g ? 1 : 0}; };
const ptCli = u => (PTD.L || []).find(x => x.u === u);
async function ptMsgs(u) { if (PTD.demo) return PTD.m[u] || []; const me = await ptUser(); if (!me) return []; try { const d = await ptRace(ptCol(me.uid).collection('m').doc(u).get()); PTD.m[u] = d.exists ? ptMsgIn(String((d.data() || {}).j || '')) : []; } catch (e) { return PTD.m[u] || []; } return PTD.m[u]; }
/* Envoyer un mot ou une proposition : relit la liste (autre appareil), ajoute, garde les 20 derniers */
let ptSending = false;
async function ptSend(u, m) {
  if (PTD.demo) { (PTD.m[u] = PTD.m[u] || []).push({...m, id: uid(), t: Date.now()}); toast(T('Exemple : rien n’est réellement envoyé', 'Example: nothing is actually sent')); return 'demo'; }
  if (ptSending) return false; ptSending = true;
  try { const me = await ptNeedUser(); if (!me) return false; const ref = ptCol(me.uid).collection('m').doc(u), d = await ptRace(ref.get()), id = uid().replace(/[^a-z0-9]/gi, '').slice(0, 20), L = (d.exists ? ptMsgIn(String((d.data() || {}).j || '')) : []).filter(x => !(m.pg && x.pg && x.pg.id === m.pg.id) && !(m.rv && x.rv === m.rv)) /* une nouvelle version remplace l'ancienne */; L.push({...m, id, t: Date.now()}); while (L.length > 20 || (L.length > 1 && JSON.stringify({l: L}).length > 19000)) L.shift();
    await ptRace(ref.set({j: JSON.stringify({l: L}), ts: ptNow()})); PTD.m[u] = L; ptPing(u, m.k === 'x' ? 'm' : 'p'); return id; }
  catch (e) { toast(/permission|insufficient/i.test(String(e.code || e.message)) ? T('Cette personne a coupé l’accès', 'This person removed access') : ptErr(e)); PTD.t = 0; return false; } finally { ptSending = false; }
}
async function ptKick(u, block) {
  if (PTD.demo) { PTD.L = PTD.L.filter(x => x.u !== u); return true; } const me = await ptNeedUser(); if (!me) return false; const r = ptCol(me.uid);
  try { if (block) await ptRace(r.collection('b').doc(u).set({ts: ptNow()})); await ptRace(r.collection('c').doc(u).delete()); r.collection('m').doc(u).delete().catch(() => {}); } catch (e) { toast(ptErr(e)); return false; }
  PTD.L = (PTD.L || []).filter(x => x.u !== u); delete PTD.m[u]; const p = ptP(); if (p) { if (p.notes) delete p.notes[u]; if (p.seen) delete p.seen[u]; if (p.rv) p.rv = p.rv.filter(r => r.u !== u); if (p.pg) p.pg = p.pg.filter(x => x.u !== u); save(); } ptCrDrop(u); delete ptDraft[u]; return true;
}
/* Bloquer quelqu'un coupe aussi le suivi, dans les deux sens */
function ptBlocked(u) { if (ptC() && ptC().u === u) ptStop(true); if (ptP()) ptKick(u, true); }
/* Tout effacer en ligne (arrêter d'être entraîneur, ou supprimer le compte) : mes clients, mes mots, mes refus, ma fiche ; et mon accès chez mon entraîneur */
async function ptWipePro(uid) { const r = ptCol(uid); for (let i = 0; i < 20; i++) { const q = await r.collection('c').limit(100).get(); if (!q.docs.length) break; for (const d of q.docs) { await d.ref.delete(); await r.collection('m').doc(d.id).delete().catch(() => {}); } } const b = await r.collection('b').limit(100).get(); for (const d of b.docs) await d.ref.delete().catch(() => {}); await r.delete(); try { const q = await fbDb().collection('private').doc(uid).collection('ptr').get(); for (const d of q.docs) await d.ref.delete().catch(() => {}); } catch (e) {} Object.keys(PTR).forEach(k => { delete PTR[k]; }); }
async function ptWipe(uid) { const c = ptC(); if (c) { await ptCol(c.u).collection('c').doc(uid).delete(); await ptCol(c.u).collection('m').doc(uid).delete().catch(() => {}); } if (S.pt && S.pt.p) await ptWipePro(uid); }
/* Au démarrage et au retour : envoyer ce qui a changé, écouter, et prévenir l'entraîneur (une lecture de la liste par 6 h au plus) */
async function ptBoot() {
  if (!ptC() && !ptP()) return; const me = await ptUser(); if (!me) return; if (ptC()) { await ptSync(false); ptWatch(); ptAuto(); } if (ptP()) await ptInboxOnce(me);
  const p = ptP(), k = 'rl-ptn'; if (!p) return; let l = 0; try { l = +localStorage.getItem(k) || 0; } catch (e) {} if (Date.now() - l < 6 * 3600e3) return; try { localStorage.setItem(k, String(Date.now())); } catch (e) {}
  const L = await ptLoad(true); if (!L) return; let ch = 0; const today = dkey(new Date());
  L.forEach(x => { if (ptNews(x).length) ch = 1; });
  const n = L.filter(x => ptNeed(x) === 2).length; if (n) ch |= notifAdd({type: 'pt', k: 'c', key: 'pta:' + ptWk(today), name: '', txt: n > 1 ? T(`${n} clients ont besoin de ton attention`, `${n} clients need your attention`) : T('Un client a besoin de ton attention', 'A client needs your attention')}) ? 1 : 0; if (ch) bellUpd();
}
setTimeout(() => { ptBoot().catch(() => {}); }, 7000);
setInterval(() => { if (ptLv && (document.hidden || cur().v !== 'client')) ptLiveOff(); if (!document.hidden && ptC()) { ptSync(false).catch(() => {}); ptAuto(); } }, 90e3);
document.addEventListener('visibilitychange', () => { if (!ptC() && !ptP()) return; if (!document.hidden && cur().v === 'client') ptLive(cur().u); if (document.hidden) { if (ptC()) ptSync(false).catch(() => {}); } else setTimeout(() => ptBoot().catch(() => {}), 2500); });
