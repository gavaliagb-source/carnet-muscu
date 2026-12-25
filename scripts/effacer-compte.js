/* Outil du propriétaire : effacer tout ce qui porte l'identifiant d'un compte, et faire le ménage du mois.
   Audit du 2026-12-25 (L5 : une demande d'effacement reçue par courriel doit être traitée en 30 jours) et décision du propriétaire
   (compte inactif effacé après 24 mois). Lancé par GitHub Actions (.github/workflows/effacer-compte.yml), jamais depuis l'appli.

   LE JOURNAL D'UN PASSAGE GITHUB EST PUBLIC : cet outil n'y écrit jamais un identifiant, un courriel ni un nom. Seulement des nombres.

   Ce qui est effacé (la même liste que « Supprimer mon compte » dans l'appli, delAccount, plus ce que le joueur ne peut pas effacer lui-même) :
     fiche et photos partagées (users), sauvegarde privée (private), messages reçus (inbox), pseudo (handles), code d'ami (codes), classement (lb),
     fiches témoins des ligues (lg/…/j), fiche de membre et demande d'entrée dans les guildes, guilde dont il était le seul membre, partages par lien
     (shares, shimg), liste de blocage (blk), exercices partagés et leurs images (exos, exoimg), espace d'entraîneur et fiches de client (coachs),
     bugs écrits à la main et leurs captures (tickets), rapports d'erreur automatiques sous son empreinte (bugs), et le compte Google lui-même.
   Ce qui reste, comme le dit la politique de confidentialité : avertissements et bannissements (mod), aliments et restos partagés (foods, resto),
     lignes des raids passés, et les signalements qu'il a envoyés (reports) sauf si l'effacement est demandé (option signalements). */
'use strict';
const crypto = require('crypto');

const lots = (L, n) => { const o = []; for (let i = 0; i < L.length; i += n) o.push(L.slice(i, i + n)); return o; };
/* tout ce qu'il y a sous une fiche (sous-collections comprises), que la fiche elle-même existe ou non */
async function dessous(ref) { const o = []; for (const c of await ref.listCollections()) for (const d of await c.listDocuments()) { o.push(d, ...await dessous(d)); } return o; }
async function existants(db, refs) { const o = []; for (const g of lots(refs, 200)) if (g.length) (await db.getAll(...g)).forEach(s => { if (s.exists) o.push(s.ref); }); return o; }
async function requete(q) { return (await q.get()).docs.map(d => d.ref); }
const lundis = n => { const d = new Date(); d.setUTCHours(12, 0, 0, 0); d.setUTCDate(d.getUTCDate() - (d.getUTCDay() + 6) % 7); const o = []; for (let i = -1; i < n; i++) { const x = new Date(d.getTime() - i * 7 * 864e5); o.push(x.toISOString().slice(0, 10)); } return o; };
const empreinte = uid => crypto.createHash('sha256').update(String(uid)).digest('hex').slice(0, 16);

/* opt.voir : compte sans rien effacer. opt.signalements : efface aussi les signalements envoyés. Rend {nom du lot: nombre de fiches}. */
async function effacer(db, auth, uid, opt = {}) {
  if (!/^[A-Za-z0-9_-]{6,128}$/.test(String(uid || ''))) throw new Error('identifiant de compte invalide');
  const {FieldPath} = require('firebase-admin/firestore'), n = {}, voir = !!opt.voir;
  const lot = async (nom, refs) => { const vus = new Set(); refs = refs.filter(r => r && !vus.has(r.path) && vus.add(r.path)); n[nom] = (n[nom] || 0) + refs.length; if (voir || !refs.length) return; const w = db.bulkWriter(); refs.forEach(r => { w.delete(r).catch(() => {}); }); await w.close(); };
  const avec = async ref => [...await dessous(ref), ...await existants(db, [ref])];

  await lot('fiche et photos partagées', await avec(db.doc('users/' + uid)));
  await lot('sauvegarde privée', await avec(db.doc('private/' + uid)));
  await lot('messages reçus', await avec(db.doc('inbox/' + uid)));
  await lot('pseudo', await requete(db.collection('handles').where('uid', '==', uid)));
  await lot('code d’ami', await requete(db.collection('codes').where('uid', '==', uid)));
  await lot('classement', await existants(db, [db.doc('lb/' + uid)]));
  await lot('ligues (fiches témoins)', await existants(db, lundis(14).flatMap(wk => [0, 1, 2, 3, 4, 5, 6].map(t => db.doc(`lg/${wk}_${t}/j/${uid}`)))));

  /* guildes : sa fiche de membre et sa demande d'entrée partout ; une guilde dont il est le Chef et le seul membre est effacée en entier,
     sinon elle reste (un membre en devient le Chef après 14 jours, règle de passation) */
  const guildes = await db.collection('guilds').listDocuments();
  await lot('guildes (membre, demande)', await existants(db, guildes.flatMap(g => [g.collection('m').doc(uid), g.collection('req').doc(uid)])));
  for (const g of await requete(db.collection('guilds').where('owner', '==', uid))) {
    const autres = (await g.collection('m').listDocuments()).filter(m => m.id !== uid);
    if (!autres.length) await lot('guilde vide', (await avec(g)).filter(r => r.id !== uid)); /* sa propre fiche de membre est déjà dans le lot d'avant */
  }
  for (const c of ['shares', 'shimg']) await lot('partages par lien', await requete(db.collection(c).where('by', '==', uid)));
  await lot('liste de blocage', await existants(db, [db.doc('blk/' + uid)]));
  const exos = await requete(db.collection('exos').where('by', '==', uid));
  await lot('exercices partagés', [...exos, ...await existants(db, exos.map(r => db.doc('exoimg/' + r.id)))]);
  await lot('entraîneur', await avec(db.doc('coachs/' + uid)));
  const coachs = (await db.collection('coachs').listDocuments()).filter(c => c.id !== uid);
  await lot('fiches de client', await existants(db, coachs.flatMap(c => [c.collection('c').doc(uid), c.collection('m').doc(uid)])));
  for (const t of await requete(db.collection('tickets').where('by', '==', uid))) await lot('bugs écrits', await avec(t));
  const fp = empreinte(uid);
  await lot('rapports d’erreur automatiques', await requete(db.collection('bugs').where(FieldPath.documentId(), '>=', fp + '_').where(FieldPath.documentId(), '<', fp + '_\uf8ff')));
  if (opt.signalements) await lot('signalements envoyés', await requete(db.collection('reports').where('by', '==', uid)));
  if (auth) {
    let la = 0; try { await auth.getUser(uid); la = 1; } catch (e) { if (e.code !== 'auth/user-not-found') throw e; }
    n['compte Google'] = la; if (la && !voir) await auth.deleteUser(uid);
  }
  return n;
}

/* Ménage du mois : compteurs de ligue et fiches témoins de plus de 8 semaines (ils ne servent que la semaine même) ; comptes sans connexion depuis 23 et 24 mois (comptés seulement). */
async function menage(db, auth, opt = {}) {
  const n = {}, limite = new Date(Date.now() - 56 * 864e5).toISOString().slice(0, 10), vieux = (await db.collection('lg').listDocuments()).filter(r => /^\d{4}-\d{2}-\d{2}_/.test(r.id) && r.id.slice(0, 10) < limite);
  let refs = []; for (const r of vieux) refs.push(r, ...await dessous(r)); n['ligues de plus de 8 semaines'] = refs.length;
  if (!opt.voir && refs.length) { const w = db.bulkWriter(); refs.forEach(r => { w.delete(r).catch(() => {}); }); await w.close(); }
  if (auth) {
    const m23 = Date.now() - 23 * 30.44 * 864e5, m24 = Date.now() - 24 * 30.44 * 864e5; let a = 0, b = 0, page;
    do { const r = await auth.listUsers(1000, page); page = r.pageToken;
      r.users.forEach(u => { const t = Math.max(+new Date(u.metadata.lastRefreshTime || 0) || 0, +new Date(u.metadata.lastSignInTime || 0) || 0, +new Date(u.metadata.creationTime || 0) || 0); if (t && t < m24) b++; else if (t && t < m23) a++; });
    } while (page);
    n['comptes sans connexion depuis 23 mois (à prévenir par courriel)'] = a; n['comptes sans connexion depuis 24 mois (à effacer)'] = b;
  }
  return n;
}

module.exports = {effacer, menage, empreinte, lundis};

if (require.main === module) (async () => {
  const E = process.env, uid = String(E.UID_IN || '').trim(), dire = (titre, n) => { console.log(titre); Object.keys(n).forEach(k => console.log('  ' + String(n[k]).padStart(5) + '  ' + k)); console.log('  ' + String(Object.values(n).reduce((a, b) => a + b, 0)).padStart(5) + '  en tout'); };
  try {
    if (!E.FIREBASE_ADMIN_SA) throw new Error('secret FIREBASE_ADMIN_SA absent : voir .claude/domaines/infra.md, « Effacer un compte »');
    const {initializeApp, cert} = require('firebase-admin/app'), {getFirestore} = require('firebase-admin/firestore'), {getAuth} = require('firebase-admin/auth');
    initializeApp({credential: cert(JSON.parse(E.FIREBASE_ADMIN_SA))}); const db = getFirestore(), auth = getAuth();
    if (E.ACTION === 'menage') { dire('Ménage du mois', await menage(db, auth, {})); return; }
    if (E.ACTION === 'effacer' && E.CONFIRMER !== 'EFFACER') throw new Error('pour effacer, écris EFFACER dans la case « confirmer »');
    const voir = E.ACTION !== 'effacer';
    dire(voir ? 'Ce compte a (rien n’est effacé) :' : 'Effacé :', await effacer(db, auth, uid, {voir, signalements: E.SIGNALEMENTS === 'true'}));
    if (!voir) dire('Vérification après effacement (tout doit être à 0) :', await effacer(db, auth, uid, {voir: true, signalements: E.SIGNALEMENTS === 'true'}));
  } catch (e) { console.log('::error::' + String(e && e.message || e).split(uid || '\u0000').join('…').slice(0, 300)); process.exit(1); }
})();
