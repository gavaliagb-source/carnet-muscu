/* 12.150.0 : règles des exercices partagés, jouées dans l'émulateur Firestore (GitHub Actions seulement : .github/workflows/rules.yml) */
import {initializeTestEnvironment, assertSucceeds as ok, assertFails as no} from '@firebase/rules-unit-testing';
import {readFileSync} from 'node:fs';
import {doc, getDoc, setDoc, updateDoc, deleteDoc, writeBatch, serverTimestamp, arrayUnion, collection, query, where, limit, getDocs} from 'firebase/firestore';
const env = await initializeTestEnvironment({projectId: 'demo-runelift', firestore: {rules: readFileSync('firestore.rules', 'utf8')}});
const A = env.authenticatedContext('alice').firestore(), B = env.authenticatedContext('bob').firestore(), Z = env.unauthenticatedContext().firestore();
const X = (by, o = {}) => ({k: 'm', n: 'Développé test', e: 'Test Press', p: ['delts'], s: ['triceps'], eq: 'barbell', df: 'Cale la barre.', de: 'Set the bar.', l: '', w: '', wa: '', im: true, t: 'data:image/jpeg;base64,AAAA', q: ['m:tes', 'm:press'], by, ts: serverTimestamp(), rp: [], ...o});
const img = (by, d = 'data:image/jpeg;base64,' + 'A'.repeat(109000)) => ({d, by, ts: serverTimestamp()}), E = (db, id) => doc(db, 'exos', id), I = (db, id) => doc(db, 'exoimg', id);
const both = (db, id, x, i) => { const b = writeBatch(db); b.set(E(db, id), x); if (i) b.set(I(db, id), i); return b.commit(); };
/* audit du 2026-12-25 (S8) : le code d'ami et la fiche du joueur partent dans la même opération (fbEnsureCode) */
const codeAmi = (db, uid, c, fiche) => { const b = writeBatch(db); b.set(doc(db, 'codes', c), {uid}); b.set(doc(db, 'users', uid), fiche || {code: c}, {merge: true}); return b.commit(); };
let n = 0; const t = async (name, p) => { try { await p; n++; console.log('ok   ' + name); } catch (e) { console.error('ECHEC ' + name, e.message || e); process.exitCode = 1; } };
await t('créer fiche + photo', ok(both(A, 'm_test-press', X('alice'), img('alice'))));
await t('créer avec image wger', ok(both(A, 'm_wger-one', X('alice', {im: false, t: '', w: 'https://wger.de/media/x.png', wa: 'Moi'}))));
await t('créer étirement avec image de la bibliothèque', ok(both(A, 's_slow-hold', X('alice', {k: 's', im: false, t: '', l: '0025'}))));
await t('chercher, 12 au plus', ok(getDocs(query(collection(B, 'exos'), where('q', 'array-contains', 'm:tes'), limit(12)))));
await t('lire la photo', ok(getDoc(I(B, 'm_test-press'))));
await t('refus : liste sans limite', no(getDocs(collection(B, 'exos')))); await t('refus : liste des photos', no(getDocs(query(collection(B, 'exoimg'), limit(5)))));
await t('refus : sans compte', no(getDoc(E(Z, 'm_test-press')))); await t('refus : au nom d’un autre', no(both(B, 'm_faux-nom', X('alice'))));
await t('refus : sans image', no(both(A, 'm_sans-image', X('alice', {im: false, t: ''})))); await t('refus : autre site', no(both(A, 'm_autre-site', X('alice', {im: false, w: 'https://mal.example/wger.de/x.png'}))));
await t('refus : champ en trop', no(both(A, 'm_trop-champ', X('alice', {z: 1})))); await t('refus : type et identifiant différents', no(both(A, 's_pas-pareil', X('alice'))));
await t('refus : photo sans fiche', no(setDoc(I(B, 'm_orpheline'), img('bob')))); await t('refus : photo sur la fiche d’un autre', no(setDoc(I(B, 'm_test-press'), img('bob'))));
await t('refus : photo trop lourde', no(both(A, 'm_trop-lourd', X('alice'), img('alice', 'data:image/jpeg;base64,' + 'A'.repeat(125000))))); await t('refus : pas une photo', no(both(A, 'm_pas-photo', X('alice'), img('alice', 'data:text/html;base64,AAAA'))));
await t('refus : écraser la fiche d’un autre', no(setDoc(E(B, 'm_test-press'), X('bob')))); await t('l’auteur corrige', ok(both(A, 'm_test-press', X('alice', {df: 'Mieux écrit.'}), img('alice'))));
/* Signalements et modération (12.151.0) */
const R = (db, id, uid, why, o = {}) => ({r: doc(db, 'xrep', id + '_' + uid), x: {id, uid, n: 'Test', why, txt: '', ts: serverTimestamp(), v: '1', ...o}});
const flag = (db, id, uid, why) => { const b = writeBatch(db), q = R(db, id, uid, why); b.set(q.r, q.x); b.update(E(db, id), {hd: true}); return b.commit(); };
const put = (db, id, uid, why, o) => { const q = R(db, id, uid, why, o); return setDoc(q.r, q.x); };
await env.withSecurityRulesDisabled(c => setDoc(doc(c.firestore(), 'mod', 'chef'), {adm: true}));
const C = env.authenticatedContext('chef').firestore(), D = env.authenticatedContext('dave').firestore();
await t('signaler un muscle', ok(put(B, 'm_test-press', 'bob', 'mus'))); await t('refus : signaler deux fois', no(put(B, 'm_test-press', 'bob', 'mus')));
await t('signaler la bibliothèque', ok(put(B, 'lib_0043', 'bob', 'mus'))); await t('refus : signaler au nom d’un autre', no(put(B, 'm_test-press', 'carl', 'mus')));
await t('refus : cacher sans signalement', no(updateDoc(E(D, 'm_test-press'), {hd: true}))); await t('refus : cacher pour un simple muscle', no(flag(D, 'm_test-press', 'dave', 'mus')));
await t('refus : lire les signalements', no(getDocs(query(collection(B, 'xrep'), limit(5))))); await t('refus : effacer un signalement', no(deleteDoc(doc(A, 'xrep', 'm_test-press_bob'))));
await t('signaler une nudité cache la fiche', ok(flag(D, 'm_test-press', 'dave', 'nude'))); await t('refus : photo cachée pour les autres', no(getDoc(I(B, 'm_test-press'))));
await t('refus : l’auteur change une fiche cachée', no(both(A, 'm_test-press', X('alice'), img('alice')))); await t('refus : l’auteur efface la preuve', no(deleteDoc(I(A, 'm_test-press')))); await t('refus : l’auteur efface la fiche cachée', no(deleteDoc(E(A, 'm_test-press')))); await t('refus : l’auteur la remet', no(updateDoc(E(A, 'm_test-press'), {hd: false})));
await t('modération : lire', ok(getDocs(query(collection(C, 'xrep'), limit(40))))); await t('modération : voir la photo', ok(getDoc(I(C, 'm_test-press')))); await t('modération : remettre', ok(updateDoc(E(C, 'm_test-press'), {hd: false, ok: true})));
await t('refus : recacher une fiche approuvée', no(flag(B, 'm_test-press', 'bob', 'nude'))); await t('modération : effacer un signalement', ok(deleteDoc(doc(C, 'xrep', 'm_test-press_bob'))));
await t('refus : changer la photo sans la fiche', no(setDoc(I(A, 'm_test-press'), img('alice'))));
await t('refus : se nommer modérateur', no(setDoc(doc(B, 'mod', 'bob'), {adm: true}))); await t('refus : se débannir ou sanctionner', no(setDoc(doc(B, 'mod', 'alice'), {ban: true, n: 0, why: 'nude', ts: serverTimestamp()})));
await t('refus : la modération ne donne pas de droits', no(setDoc(doc(C, 'mod', 'bob'), {ban: false, n: 0, why: '', ts: serverTimestamp(), adm: true})));
const card = {name: 'Al', code: 'abc', up: 'x', fr: ['bob']}, lb = () => ({n: 'Al', l: 3, xp: 10, ts: serverTimestamp()});
await t('avant : carte d’ami', ok(setDoc(doc(A, 'users', 'alice'), card, {merge: true}))); await t('avant : classement', ok(setDoc(doc(A, 'lb', 'alice'), lb())));
await t('avant : guilde', ok(setDoc(doc(A, 'guilds', 'G1'), {name: 'Loups', owner: 'alice', on: 'Al', c: 'x'}))); await t('avant : fiche de membre', ok(setDoc(doc(A, 'guilds', 'G1', 'm', 'alice'), {n: 'Al', l: 3, t: 'x', xp: 5, wk: 1, rp: 1, ts: serverTimestamp()}))); await t('avant : fiche de membre, suite (chat)', ok(setDoc(doc(A, 'guilds', 'G1', 'm', 'alice'), {cm: ['salut']}, {merge: true})));
await t('avant : membre bob', ok(setDoc(doc(B, 'guilds', 'G1', 'm', 'bob'), {n: 'Bo', l: 3, t: 'x', ts: serverTimestamp()}))); const day = Math.floor(Date.now() / 864e5) * 864e5, mail = n => doc(A, 'inbox', 'bob', 'm', 'alice_' + day + '_' + n), msg = {from: 'alice', type: 'req', name: 'Al'}; await t('avant : message', ok(setDoc(mail(0), msg)));
await t('avertir', ok(setDoc(doc(C, 'mod', 'alice'), {ban: false, n: 1, why: 'image', ts: serverTimestamp()}))); await t('averti : peut encore publier', ok(both(A, 'm_encore-un', X('alice'), img('alice'))));
await t('bannir', ok(setDoc(doc(C, 'mod', 'alice'), {ban: true, n: 1, why: 'nude', ts: serverTimestamp()}))); await t('banni : lit sa sanction', ok(getDoc(doc(A, 'mod', 'alice')))); await t('refus : lire la sanction d’un autre', no(getDoc(doc(B, 'mod', 'alice'))));
await t('banni : plus de fiche', no(both(A, 'm_apres-ban', X('alice'), img('alice')))); await t('banni : plus de carte d’ami', no(setDoc(doc(A, 'users', 'alice'), card, {merge: true}))); await t('banni : plus de chat', no(setDoc(doc(A, 'guilds', 'G1', 'm', 'alice'), {cm: ['hé']}, {merge: true}))); await t('banni : plus de message', no(setDoc(mail(1), msg))); await t('banni : plus de signalement', no(put(A, 'm_wger-one', 'alice', 'mus')));
await t('banni : plus de guilde', no(setDoc(doc(A, 'guilds', 'G2'), {name: 'X', owner: 'alice'}))); await t('banni : sa sauvegarde marche', ok(setDoc(doc(A, 'private', 'alice'), {n: 1})));
await t('banni : laisse sa place de Chef', ok(setDoc(doc(A, 'guilds', 'G1'), {owner: 'bob', of: []}, {merge: true}))); await t('banni : quitte la guilde', ok(deleteDoc(doc(A, 'guilds', 'G1', 'm', 'alice'))));
await t('modération : ses fiches', ok(getDocs(query(collection(C, 'exos'), where('by', '==', 'alice'), limit(200))))); await t('modération : efface fiche et photo', ok((() => { const b = writeBatch(C); b.delete(I(C, 'm_test-press')); b.delete(E(C, 'm_test-press')); return b.commit(); })())); await t('modération : efface carte et classement', ok(Promise.all([deleteDoc(doc(C, 'users', 'alice')), deleteDoc(doc(C, 'lb', 'alice'))])));
await t('refus : modération sans accès aux sauvegardes', no(getDoc(doc(C, 'private', 'alice')))); await t('modération : joueurs bannis', ok(getDocs(query(collection(C, 'mod'), where('ban', '==', true), limit(40)))));
await t('débannir', ok(setDoc(doc(C, 'mod', 'alice'), {ban: false, n: 0, why: '', ts: serverTimestamp()}))); await t('débanni : republie', ok(both(A, 'm_retour-ok', X('alice'), img('alice'))));
await t('effacer sa photo', ok(deleteDoc(I(A, 'm_retour-ok')))); await t('refus : effacer la fiche d’un autre', no(deleteDoc(E(B, 'm_retour-ok')))); await t('effacer sa fiche', ok(deleteDoc(E(A, 'm_retour-ok'))));
/* 12.252.0 : limites de taille sur ce que tout joueur connecté peut écrire (boîte de réception, rapports de bug, signalements, pseudos) */
{ const day2 = Math.floor(Date.now() / 864e5) * 864e5, to = n => doc(D, 'inbox', 'bob', 'm', 'dave_' + day2 + '_' + n), big = 'x'.repeat(5000), iso = new Date().toISOString();
  await t('message : demande d’ami', ok(setDoc(to(0), {from: 'dave', type: 'req', name: 'Dave', t: iso, h: 'dave.d'})));
  /* audit du 2026-12-25 (S6) : hors demande d'ami et message d'entraîneur, il faut être dans la liste d'amis du destinataire ; une personne bloquée n'écrit plus */
  await t('refus message : défi d’un inconnu', no(setDoc(to(1), {from: 'dave', type: 'ch', name: 'Dave', t: iso, id: 'mb1x2y3zabcde', k: 'vol'})));
  await t('refus message : encouragement d’un inconnu', no(setDoc(to(1), {from: 'dave', type: 'cheer', name: 'Dave', t: iso, e: '🔥'})));
  await t('message d’un inconnu : entraîneur', ok(setDoc(doc(D, 'inbox', 'erin', 'm', 'dave_' + day2 + '_0'), {from: 'dave', type: 'pt', name: 'Dave', t: iso, k: 'm'})));
  await t('message d’un inconnu : ajouté en ami, demande acceptée', ok(Promise.all([setDoc(doc(D, 'inbox', 'erin', 'm', 'dave_' + day2 + '_1'), {from: 'dave', type: 'add', name: 'Dave', t: iso}), setDoc(doc(D, 'inbox', 'erin', 'm', 'dave_' + day2 + '_2'), {from: 'dave', type: 'acc', name: 'Dave', t: iso, h: 'dave.d'})])));
  await t('avant : bob a dave dans ses amis', ok(setDoc(doc(B, 'users', 'bob'), {name: 'Bo', code: 'b', up: 'x', fr: ['dave']}, {merge: true})));
  await t('liste de blocage : la mienne', ok(setDoc(doc(B, 'blk', 'bob'), {u: ['mallory']}))); await t('liste de blocage : je la relis', ok(getDoc(doc(B, 'blk', 'bob'))));
  await t('refus liste de blocage : celle d’un autre (écrire, lire)', Promise.all([no(setDoc(doc(D, 'blk', 'bob'), {u: []})), no(getDoc(doc(D, 'blk', 'bob')))]));
  await t('refus liste de blocage : champ en trop, trop longue, pas une liste', Promise.all([no(setDoc(doc(B, 'blk', 'bob'), {u: [], z: 1})), no(setDoc(doc(B, 'blk', 'bob'), {u: Array.from({length: 201}, (_, i) => 'u' + i)})), no(setDoc(doc(B, 'blk', 'bob'), {u: 'dave'}))]));
  { const M = env.authenticatedContext('mallory').firestore(); await env.withSecurityRulesDisabled(c => setDoc(doc(c.firestore(), 'users', 'bob'), {fr: ['dave', 'mallory']}, {merge: true}));
    await t('refus message : personne bloquée, même amie', no(setDoc(doc(M, 'inbox', 'bob', 'm', 'mallory_' + day2 + '_0'), {from: 'mallory', type: 'cheer', name: 'Mal', t: iso, e: '🔥'})));
    await t('refus message : personne bloquée, même une demande d’ami', no(setDoc(doc(M, 'inbox', 'bob', 'm', 'mallory_' + day2 + '_0'), {from: 'mallory', type: 'req', name: 'Mal', t: iso})));
    await t('débloquée : elle écrit de nouveau', (async () => { await ok(setDoc(doc(B, 'blk', 'bob'), {u: []})); await ok(setDoc(doc(M, 'inbox', 'bob', 'm', 'mallory_' + day2 + '_0'), {from: 'mallory', type: 'cheer', name: 'Mal', t: iso, e: '🔥'})); })()); }
  await t('message : défi', ok(setDoc(to(1), {from: 'dave', type: 'ch', name: 'Dave', t: iso, id: 'mb1x2y3zabcde', k: 'vol'})));
  await t('message : invitation de guilde', ok(setDoc(to(2), {from: 'dave', type: 'gi', name: 'Dave', t: iso, gid: 'ABC123', gn: 'Les Loups du Nord'})));
  await t('message : partage', ok(setDoc(to(3), {from: 'dave', type: 'sh', name: 'Dave', t: iso, id: 'Ab12Cd34', k: 'r', n: 'Push du lundi'})));
  await t('message : séance commencée, encouragement', ok(Promise.all([setDoc(to(4), {from: 'dave', type: 'go', name: 'Dave', t: iso, rn: 'Jambes'}), setDoc(to(5), {from: 'dave', type: 'cheer', name: 'Dave', t: iso, e: '🔥'})])));
  await t('refus message : champ inconnu', no(setDoc(to(6), {from: 'dave', type: 'req', name: 'Dave', t: iso, z: 'x'})));
  await t('refus message : champ énorme', no(setDoc(to(6), {from: 'dave', type: 'sh', name: 'Dave', t: iso, id: 'Ab12Cd34', k: 'r', n: big})));
  await t('refus message : identifiant énorme', no(setDoc(to(6), {from: 'dave', type: 'ch', name: 'Dave', t: iso, id: big, k: 'vol'})));
  await t('refus message : nom trop long', no(setDoc(to(6), {from: 'dave', type: 'req', name: 'N'.repeat(61), t: iso})));
  await t('refus message : texte à la place d’une date énorme', no(setDoc(to(6), {from: 'dave', type: 'req', name: 'Dave', t: big})));
  const bug = (o = {}) => ({m: 'TypeError: x is undefined', s: 'at f (index.html:1:2)', l: '12:34', v: '12.252.0', w: 'train', a: 0, p: 'web', ua: 'Mozilla/5.0', t: iso, u: 'dave12', ...o});
  /* audit du 2026-12-25 (S9) : identifiant imposé = empreinte du compte (16 caractères), jour, numéro de 0 à 19 */
  const {createHash} = await import('node:crypto'), fp = u => createHash('sha256').update(u).digest('hex').slice(0, 16), bid = (k, u = 'dave', j = day2) => fp(u) + '_' + j + '_' + k;
  await t('rapport de bug', ok(setDoc(doc(D, 'bugs', bid(0)), bug()))); await t('rapport de bug : pile longue (1 500)', ok(setDoc(doc(D, 'bugs', bid(1)), bug({s: 's'.repeat(1500), ua: 'u'.repeat(160), m: 'm'.repeat(300)}))));
  await t('rapport de bug : le 20e du jour', ok(setDoc(doc(D, 'bugs', bid(19)), bug())));
  await t('refus bug : identifiant libre, 21e du jour, autre jour, empreinte d’un autre, compte en clair', Promise.all([no(setDoc(doc(D, 'bugs', 'b1'), bug())), no(setDoc(doc(D, 'bugs', bid(20)), bug())), no(setDoc(doc(D, 'bugs', bid(2, 'dave', day2 - 864e5)), bug())), no(setDoc(doc(D, 'bugs', bid(2, 'bob')), bug())), no(setDoc(doc(D, 'bugs', 'dave_' + day2 + '_2'), bug()))]));
  await t('refus bug : place déjà prise', no(setDoc(doc(D, 'bugs', bid(0)), bug({m: 'autre'}))));
  await t('refus bug : pile énorme', no(setDoc(doc(D, 'bugs', bid(3)), bug({s: big})))); await t('refus bug : champ inconnu', no(setDoc(doc(D, 'bugs', bid(3)), bug({z: big}))));
  await t('refus bug : navigateur énorme', no(setDoc(doc(D, 'bugs', bid(3)), bug({ua: big})))); await t('refus bug : sans compte', no(setDoc(doc(Z, 'bugs', bid(3)), bug())));
  const rp = (o = {}) => ({by: 'dave', who: 'bob', why: 'harc', ctx: 'chat', txt: 'un message', n: 'Bo', t: iso, v: '12.252.0', ...o});
  const rid = (k, j = day2) => 'dave_' + j + '_' + k; /* audit du 2026-12-25 (S9) : identifiant imposé, 10 par jour */
  await t('signalement d’un joueur', ok(setDoc(doc(D, 'reports', rid(0)), rp()))); await t('signalement d’une réponse de l’IA', ok(setDoc(doc(D, 'reports', rid(1)), rp({who: 'ia', why: 'ia_autre', ctx: 'coach', n: 'Réponse de l’IA'}))));
  await t('signalement : le 10e du jour', ok(setDoc(doc(D, 'reports', rid(9)), rp())));
  await t('refus signalement : identifiant libre, 11e du jour, autre jour, place d’un autre, place déjà prise', Promise.all([no(setDoc(doc(D, 'reports', 'r1'), rp())), no(setDoc(doc(D, 'reports', rid(10)), rp())), no(setDoc(doc(D, 'reports', rid(2, day2 + 864e5)), rp())), no(setDoc(doc(D, 'reports', 'bob_' + day2 + '_2'), rp())), no(setDoc(doc(D, 'reports', rid(0)), rp()))]));
  await t('refus signalement : contexte énorme', no(setDoc(doc(D, 'reports', rid(3)), rp({ctx: big})))); await t('refus signalement : nom énorme', no(setDoc(doc(D, 'reports', rid(3)), rp({n: big}))));
  { const J = Math.floor(Date.now() / 864e5) * 864e5, T = (db, n, u = 'dave') => doc(db, 'tickets', u + '_' + J + '_' + n), tk = (o = {}) => ({by: 'dave', txt: 'Le bouton ne marche pas', w: 'train', v: '12.290.0', p: 'web', ua: 'M', log: '', ni: 1, st: 'new', ts: serverTimestamp(), ...o}), im = (o = {}) => ({d: 'data:image/jpeg;base64,' + 'A'.repeat(200000), by: 'dave', ...o});
    const send = (db, n, x, ims, u) => { const b = writeBatch(db); b.set(T(db, n, u), x); ims.forEach(([k, i]) => b.set(doc(T(db, n, u), 'i', k), i)); return b.commit(); };
    await t('bug avec 3 captures', ok(send(D, 0, tk({ni: 3}), [['0', im()], ['1', im()], ['2', im()]]))); await t('bug sans capture', ok(send(D, 1, tk({ni: 0}), [])));
    await t('refus bug : 6e du jour', no(send(D, 5, tk(), []))); await t('refus bug : même numéro', no(send(D, 0, tk(), []))); await t('refus bug : au nom d’un autre', no(send(B, 2, tk(), [], 'dave'))); await t('refus bug : sans compte', no(send(Z, 2, tk(), [])));
    await t('refus bug : 4e capture', no(send(D, 2, tk(), [['3', im()]]))); await t('refus bug : capture énorme', no(send(D, 2, tk(), [['0', im({d: 'data:image/jpeg;base64,' + 'A'.repeat(301000)})]]))); await t('refus bug : pas une image', no(send(D, 2, tk(), [['0', im({d: 'data:text/html;base64,' + 'A'.repeat(300)})]])));
    await t('refus bug : texte énorme', no(send(D, 2, tk({txt: big}), []))); await t('refus bug : champ inconnu', no(send(D, 2, tk({z: 1}), []))); await t('refus bug : déjà réglé', no(send(D, 2, tk({st: 'done'}), [])));
    await t('refus : capture ajoutée après coup', no(setDoc(doc(T(D, 1), 'i', '0'), im()))); await t('refus : capture sur le bug d’un autre', no(setDoc(doc(T(B, 1), 'i', '1'), im({by: 'bob'}))));
    await t('l’auteur lit son rapport', ok(getDoc(T(D, 0)))); await t('l’auteur liste les siens', ok(getDocs(query(collection(D, 'tickets'), where('by', '==', 'dave'))))); await t('refus : lire celui d’un autre', no(getDoc(T(B, 0)))); await t('refus : tout lister', no(getDocs(query(collection(B, 'tickets'), limit(5))))); await t('refus : voir la capture d’un autre', no(getDoc(doc(T(B, 0), 'i', '0'))));
    await t('refus : l’auteur se dit réglé', no(updateDoc(T(D, 0), {st: 'done'}))); await t('responsable : liste', ok(getDocs(query(collection(C, 'tickets'), where('st', '==', 'new'), limit(20))))); await t('responsable : capture', ok(getDoc(doc(T(C, 0), 'i', '0'))));
    await t('refus : le responsable change le texte', no(updateDoc(T(C, 0), {txt: 'autre'}))); await t('responsable : réglé', ok(updateDoc(T(C, 0), {st: 'done'}))); await t('responsable : efface la capture', ok(deleteDoc(doc(T(C, 0), 'i', '0'))));
    await t('refus : effacer celui d’un autre', no(deleteDoc(T(B, 1)))); await t('l’auteur efface une capture', ok(deleteDoc(doc(T(D, 0), 'i', '1')))); await t('l’auteur efface son rapport', ok(deleteDoc(T(D, 0)))); }
  await t('pseudo', ok(setDoc(doc(D, 'handles', 'dave.d'), {uid: 'dave', n: 'Dave', nl: 'dave', l: 12}))); await t('pseudo : mise à jour', ok(setDoc(doc(D, 'handles', 'dave.d'), {uid: 'dave', n: 'David', nl: 'david', l: 13})));
  await t('refus pseudo : champ inconnu', no(setDoc(doc(D, 'handles', 'dave.e'), {uid: 'dave', n: 'Dave', nl: 'dave', l: 12, z: big}))); await t('refus pseudo : nom énorme', no(setDoc(doc(D, 'handles', 'dave.e'), {uid: 'dave', n: big, nl: 'dave', l: 12})));
  await t('refus pseudo : gonfler le sien', no(setDoc(doc(D, 'handles', 'dave.d'), {uid: 'dave', n: 'Dave', nl: big, l: 12}))); await t('refus pseudo : celui d’un autre', no(setDoc(doc(B, 'handles', 'dave.d'), {uid: 'bob', n: 'Bo', nl: 'bo', l: 1}))); }
/* Menus des restos partagés (12.155.0) */
const RS = (by, o = {}) => ({n: 'Poutine (Grand)', ch: 'mcd', s: 'mcdonalds.com', per: {k: 1730, p: 43, c: 225, f: 74}, q: ['poutine'], by, ts: serverTimestamp(), rp: [], ...o}), RD = (db, id) => doc(db, 'resto', id);
await t('resto : partager une fiche', ok(setDoc(RD(B, 'mcd-poutine-grand'), RS('bob'))));
await t('resto : chercher, 12 au plus', ok(getDocs(query(collection(D, 'resto'), where('q', 'array-contains', 'poutine'), limit(12)))));
await t('refus resto : liste sans limite', no(getDocs(collection(D, 'resto')))); await t('refus resto : sans compte', no(getDoc(RD(Z, 'mcd-poutine-grand'))));
await t('refus resto : écraser la fiche d’un autre', no(setDoc(RD(D, 'mcd-poutine-grand'), RS('dave', {per: {k: 10, p: 0, c: 0, f: 0}}))));
await t('refus resto : sans source', no(setDoc(RD(D, 'mcd-sans-source'), RS('dave', {s: ''})))); await t('refus resto : calories folles', no(setDoc(RD(D, 'mcd-fou'), RS('dave', {per: {k: 99999, p: 0, c: 0, f: 0}}))));
await t('refus resto : champ en trop', no(setDoc(RD(D, 'mcd-trop'), RS('dave', {z: 1})))); await t('resto : signaler', ok(updateDoc(RD(D, 'mcd-poutine-grand'), {rp: arrayUnion('dave')})));
await t('refus resto : effacer', no(deleteDoc(RD(B, 'mcd-poutine-grand'))));
/* audit du 2026-12-25 (S7) : valeurs et mots bornés, signalements gardés par l'auteur tant que les valeurs ne changent pas, modération */
await t('refus resto : valeur en texte, valeur négative, valeur absente', Promise.all([no(setDoc(RD(D, 'mcd-texte'), RS('dave', {per: {k: 500, p: 'x'.repeat(5000), c: 1, f: 1}}))), no(setDoc(RD(D, 'mcd-moins'), RS('dave', {per: {k: 500, p: -1, c: 1, f: 1}}))), no(setDoc(RD(D, 'mcd-sans'), RS('dave', {per: {k: 500, p: 1, c: 1}})))]));
await t('refus resto : mot énorme, mot qui n’est pas un texte, 11 mots', Promise.all([no(setDoc(RD(D, 'mcd-mot'), RS('dave', {q: ['x'.repeat(41)]}))), no(setDoc(RD(D, 'mcd-mot2'), RS('dave', {q: [{a: 'x'.repeat(5000)}]}))), no(setDoc(RD(D, 'mcd-mot3'), RS('dave', {q: Array.from({length: 11}, (_, i) => 'mot' + i)})))]));
await t('resto : l’auteur réenregistre en gardant le signalement', ok(setDoc(RD(B, 'mcd-poutine-grand'), RS('bob', {rp: ['dave']})))); await t('refus resto : l’auteur s’invente un signalement de moins parmi deux', (async () => { await updateDoc(RD(A, 'mcd-poutine-grand'), {rp: arrayUnion('alice')}); await no(setDoc(RD(B, 'mcd-poutine-grand'), RS('bob', {rp: ['alice']}))); })());
await t('refus resto : signaler deux fois, signaler au nom d’un autre', Promise.all([no(updateDoc(RD(D, 'mcd-poutine-grand'), {rp: arrayUnion('dave')})), no(updateDoc(RD(D, 'mcd-poutine-grand'), {rp: ['dave', 'alice', 'zoe']}))]));
await t('refus resto : l’auteur vide les signalements sans changer les valeurs', no(setDoc(RD(B, 'mcd-poutine-grand'), RS('bob')))); await t('resto : l’auteur corrige les valeurs, les signalements repartent à zéro', ok(setDoc(RD(B, 'mcd-poutine-grand'), RS('bob', {per: {k: 1700, p: 43, c: 225, f: 74}}))));
await t('refus resto : la modération change les valeurs', no(setDoc(RD(C, 'mcd-poutine-grand'), RS('chef')))); await t('resto : la modération remet la fiche en service, puis la retire', (async () => { await updateDoc(RD(D, 'mcd-poutine-grand'), {rp: arrayUnion('dave')}); await ok(updateDoc(RD(C, 'mcd-poutine-grand'), {rp: []})); await ok(deleteDoc(RD(C, 'mcd-poutine-grand'))); })());
/* Base commune d'aliments (foods) : mêmes principes, plus la correction proposée (alt) et confirmée par un autre joueur */
{ const FS = (by, o = {}) => ({n: 'Yogourt grec nature', b: 'Marque', l: '1 portion', g: 175, u: 'g', per: {k: 59, p: 10, c: 3.6, f: 0.4, na: 36}, q: ['yogourt', 'grec'], by, ts: serverTimestamp(), rp: [], ...o}), FD = (db, c) => doc(db, 'foods', c), code = '0055872001234';
  await t('aliment : partager par code-barres, et sans code-barres', ok(Promise.all([setDoc(FD(B, code), FS('bob')), setDoc(FD(B, 'nbabcdefgh12'), FS('bob'))])));
  await t('aliment : lire et chercher, 10 au plus', ok(Promise.all([getDoc(FD(D, code)), getDocs(query(collection(D, 'foods'), where('q', 'array-contains', 'yogourt'), limit(10)))])));
  await t('refus aliment : liste sans limite, sans compte, identifiant inventé, au nom d’un autre', Promise.all([no(getDocs(collection(D, 'foods'))), no(getDoc(FD(Z, code))), no(setDoc(FD(D, 'nimporte'), FS('dave'))), no(setDoc(FD(D, '0055872009999'), FS('bob')))]));
  await t('refus aliment : valeur en texte, énorme, négative, inconnue', Promise.all([no(setDoc(FD(D, '0055872000001'), FS('dave', {per: {k: 59, p: 'x'.repeat(5000)}}))), no(setDoc(FD(D, '0055872000001'), FS('dave', {per: {k: 59, na: 1e9}}))),
    no(setDoc(FD(D, '0055872000001'), FS('dave', {per: {k: 59, c: -4}}))), no(setDoc(FD(D, '0055872000001'), FS('dave', {per: {k: 59, zz: 1}})))]));
  await t('refus aliment : calories folles, mot énorme, mot qui n’est pas un texte, 11 mots', Promise.all([no(setDoc(FD(D, '0055872000001'), FS('dave', {per: {k: 951}}))), no(setDoc(FD(D, '0055872000001'), FS('dave', {q: ['x'.repeat(41)]}))),
    no(setDoc(FD(D, '0055872000001'), FS('dave', {q: [{a: 'x'.repeat(5000)}]}))), no(setDoc(FD(D, '0055872000001'), FS('dave', {q: Array.from({length: 11}, (_, i) => 'mot' + i)})))]));
  await t('refus aliment : créé déjà signalé, champ en trop, effacé par un joueur', Promise.all([no(setDoc(FD(D, '0055872000001'), FS('dave', {rp: ['bob']}))), no(setDoc(FD(D, '0055872000001'), FS('dave', {z: 1}))), no(deleteDoc(FD(B, code)))]));
  await t('aliment : signaler', ok(updateDoc(FD(D, code), {rp: arrayUnion('dave')}))); await t('refus aliment : signaler deux fois, au nom d’un autre, en vidant la liste', Promise.all([no(updateDoc(FD(D, code), {rp: arrayUnion('dave')})), no(updateDoc(FD(D, code), {rp: ['dave', 'alice']})), no(updateDoc(FD(D, code), {rp: []}))]));
  await t('aliment : l’auteur corrige le nom en gardant le signalement', ok(setDoc(FD(B, code), FS('bob', {n: 'Yogourt grec nature 0 %', rp: ['dave']})))); await t('refus aliment : l’auteur change la liste des signalements', no(setDoc(FD(B, code), FS('bob', {rp: ['alice']}))));
  await t('refus aliment : l’auteur vide les signalements sans changer les valeurs', no(setDoc(FD(B, code), FS('bob')))); await t('aliment : l’auteur corrige les valeurs, les signalements repartent à zéro', ok(setDoc(FD(B, code), FS('bob', {per: {k: 61, p: 10, c: 3.6, f: 0.4, na: 36}}))));
  await t('aliment : l’auteur corrige la portion, les signalements repartent à zéro', (async () => { await updateDoc(FD(D, code), {rp: arrayUnion('dave')}); await ok(setDoc(FD(B, code), FS('bob', {g: 150, per: {k: 61, p: 10, c: 3.6, f: 0.4, na: 36}}))); })());
  await t('refus aliment : écraser la fiche d’un autre', no(setDoc(FD(D, code), FS('dave', {per: {k: 100}}))));
  const alt = by => ({n: 'Yogourt grec nature', b: 'Marque', l: '1 portion', g: 175, u: 'g', per: {k: 97, p: 9, c: 4, f: 5}, by, ts: serverTimestamp()});
  await t('aliment : correction proposée par un autre', ok(updateDoc(FD(D, code), {alt: alt('dave')}))); await t('refus aliment : correction avec une valeur en texte', no(updateDoc(FD(A, code), {alt: {...alt('alice'), per: {k: 97, p: 'beaucoup'}}})));
  await t('refus aliment : confirmer sa propre correction', no(setDoc(FD(D, code), FS('dave', {per: {k: 97, p: 9, c: 4, f: 5}})))); await t('refus aliment : confirmer en gardant un signalement', no(setDoc(FD(A, code), FS('alice', {per: {k: 97, p: 9, c: 4, f: 5}, rp: ['zoe']}))));
  await t('aliment : correction confirmée par un troisième joueur', ok(setDoc(FD(A, code), FS('alice', {per: {k: 97, p: 9, c: 4, f: 5}}))));
  await t('refus aliment : la modération change les valeurs', no(setDoc(FD(C, code), FS('chef')))); await t('aliment : la modération remet la fiche en service, puis la retire', (async () => { await updateDoc(FD(D, code), {rp: arrayUnion('dave')}); await ok(updateDoc(FD(C, code), {rp: []})); await ok(deleteDoc(FD(C, code))); })());
}
/* Partage par petit lien (12.223.0) */
const SH = (by, o = {}) => ({k: 's', from: 'Gavalia', z: 'z' + 'A'.repeat(1800), by, ts: serverTimestamp(), ...o}), SD = (db, id) => doc(db, 'shares', id);
await t('lien : créer un partage', ok(setDoc(SD(B, 'K7f2Qx9a'), SH('bob'))));
await t('lien : lire sans compte', ok(getDoc(SD(Z, 'K7f2Qx9a')))); await t('lien : lire avec un compte', ok(getDoc(SD(D, 'K7f2Qx9a'))));
await t('refus lien : liste', no(getDocs(query(collection(D, 'shares'), limit(5))))); await t('refus lien : sans compte', no(setDoc(SD(Z, 'Abcdefgh'), SH('x'))));
await t('refus lien : au nom d’un autre', no(setDoc(SD(D, 'Abcdefg2'), SH('bob')))); await t('refus lien : écraser', no(setDoc(SD(D, 'K7f2Qx9a'), SH('dave'))));
await t('refus lien : modifier le sien', no(setDoc(SD(B, 'K7f2Qx9a'), SH('bob', {from: 'Autre'})))); await t('refus lien : mauvais identifiant', no(setDoc(SD(D, 'trop-long-id'), SH('dave'))));
await t('lien : recette', ok(setDoc(SD(B, 'Recette2'), SH('bob', {k: 'c'})))); await t('lien : repas', ok(setDoc(SD(B, 'Repas234'), SH('bob', {k: 'm'}))));
await t('refus lien : mauvais type', no(setDoc(SD(D, 'Abcdefg3'), SH('dave', {k: 'x'})))); await t('refus lien : trop gros', no(setDoc(SD(D, 'Abcdefg4'), SH('dave', {z: 'z' + 'A'.repeat(200001)}))));
await t('refus lien : champ en trop', no(setDoc(SD(D, 'Abcdefg5'), SH('dave', {x: 1})))); await t('refus lien : effacer celui d’un autre', no(deleteDoc(SD(D, 'K7f2Qx9a'))));
await t('lien : l’auteur l’efface', ok(deleteDoc(SD(B, 'K7f2Qx9a'))));
/* Photo jointe à un partage (12.225.0) */
const PI = (by, o = {}) => ({d: 'data:image/jpeg;base64,' + 'A'.repeat(4000), by, ts: serverTimestamp(), ...o}), PD = (db, id) => doc(db, 'shimg', id), PH = 'Abc_def-ghij1234567890';
await t('photo : la joindre', ok(setDoc(PD(B, PH), PI('bob')))); await t('photo : lire sans compte', ok(getDoc(PD(Z, PH))));
await t('refus photo : liste', no(getDocs(query(collection(D, 'shimg'), limit(5))))); await t('refus photo : sans compte', no(setDoc(PD(Z, 'Zbc_def-ghij1234567890'), PI('x'))));
await t('refus photo : écraser', no(setDoc(PD(D, PH), PI('dave')))); await t('refus photo : modifier la sienne', no(setDoc(PD(B, PH), PI('bob', {d: 'data:image/jpeg;base64,' + 'B'.repeat(4000)}))));
await t('refus photo : pas une image', no(setDoc(PD(D, 'Ybc_def-ghij1234567890'), PI('dave', {d: 'text/html;' + 'A'.repeat(4000)}))));
await t('refus photo : trop grosse', no(setDoc(PD(D, 'Xbc_def-ghij1234567890'), PI('dave', {d: 'data:image/jpeg;base64,' + 'A'.repeat(400001)}))));
await t('refus photo : mauvais identifiant', no(setDoc(PD(D, 'court'), PI('dave')))); await t('refus photo : champ en trop', no(setDoc(PD(D, 'Wbc_def-ghij1234567890'), PI('dave', {x: 1}))));
await t('refus photo : effacer celle d’un autre', no(deleteDoc(PD(D, PH)))); await t('photo : l’auteur l’efface', ok(deleteDoc(PD(B, PH))));
await env.withSecurityRulesDisabled(c => setDoc(doc(c.firestore(), 'mod', 'dave'), {ban: true, n: 1, why: 'nude'}));
await t('refus lien : banni', no(setDoc(SD(D, 'Abcdefg6'), SH('dave'))));
await t('refus photo : banni', no(setDoc(PD(D, 'Vbc_def-ghij1234567890'), PI('dave'))));
/* 12.288.0 : aucune liste complète des joueurs, du classement ni des guildes ; les demandes de l'appli passent ; arrêt du partage et suppression du compte */
{ const F = env.authenticatedContext('fanny').firestore(), G = env.authenticatedContext('gus').firestore();
  await t('pseudo : le prendre', ok(setDoc(doc(F, 'handles', 'fanny.f'), {uid: 'fanny', n: 'Fanny', nl: 'fanny', l: 3})));
  await t('pseudo : recherche de l’appli', ok(getDocs(query(collection(G, 'handles'), where('nl', '>=', 'fan'), where('nl', '<', 'fan\uf8ff'), limit(8)))));
  await t('pseudo : par joueur', ok(getDocs(query(collection(G, 'handles'), where('uid', '==', 'fanny'), limit(1))))); await t('pseudo : un seul', ok(getDoc(doc(G, 'handles', 'fanny.f'))));
  await t('refus : liste de tous les pseudos', no(getDocs(collection(G, 'handles')))); await t('refus : 500 pseudos', no(getDocs(query(collection(G, 'handles'), limit(500)))));
  await t('classement : 100 au plus', ok(getDocs(query(collection(G, 'lb'), where('lk', '==', 'x'), limit(100))))); await t('refus : classement au complet', no(getDocs(collection(G, 'lb'))));
  await t('guilde : par son code', ok(getDoc(doc(G, 'guilds', 'G1')))); await t('refus : liste des guildes', no(getDocs(collection(G, 'guilds')))); await t('refus : compteurs de ligue', no(getDocs(collection(G, 'lg'))));
  await t('partage : carte et fiche', ok(Promise.all([setDoc(doc(F, 'users', 'fanny'), {card: 'x', name: 'F', code: 'FAN-1234', up: 'x', fr: ['gus'], live: {r: 'Push'}, last: {id: '1'}}), setDoc(doc(F, 'users', 'fanny', 'x', 'soc'), {j: '{}', up: 'x'}), setDoc(doc(F, 'users', 'fanny', 'ph', 's0'), {img: 'data:', d: ''})])));
  /* audit du 2026-12-25 (P2) : la séance en cours a sa petite fiche x/live, lue par les amis seulement */
  { const live = doc(F, 'users', 'fanny', 'x', 'live'), up = new Date().toISOString(), v = {r: 'Push', st: up, s: 3, e: 1, n: 5};
    await t('séance en direct : petite fiche', ok(setDoc(live, {v, up}))); await t('séance en direct : étirements (25 étapes au plus)', ok(setDoc(live, {v: {...v, k: 'st', it: Array.from({length: 25}, () => ({n: 'Étape', sec: 30}))}, up})));
    await t('séance en direct : terminée', ok(setDoc(live, {v: null, up}))); await t('séance en direct : un ami la lit, la collection aussi', ok(Promise.all([getDoc(doc(G, 'users', 'fanny', 'x', 'live')), getDocs(collection(G, 'users', 'fanny', 'x'))])));
    await t('refus séance en direct : un inconnu la lit', no(getDoc(doc(D, 'users', 'fanny', 'x', 'live')))); await t('refus séance en direct : écrite par un autre', no(setDoc(doc(G, 'users', 'fanny', 'x', 'live'), {v: null, up})));
    await t('refus séance en direct : champ en trop, trop de champs, trop d’étapes, autre fiche', Promise.all([no(setDoc(live, {v, up, z: 1})), no(setDoc(live, {v: Object.fromEntries(Array.from({length: 11}, (_, i) => ['k' + i, 1])), up})),
      no(setDoc(live, {v: {...v, it: Array.from({length: 26}, () => 1)}, up})), no(setDoc(doc(F, 'users', 'fanny', 'x', 'autre'), {v: null, up}))])); }
  await t('arrêt du partage', ok(Promise.all([setDoc(doc(F, 'users', 'fanny'), {card: '', live: null, last: null}, {merge: true}), deleteDoc(doc(F, 'users', 'fanny', 'x', 'soc')), deleteDoc(doc(F, 'users', 'fanny', 'x', 'live')), deleteDoc(doc(F, 'users', 'fanny', 'ph', 's0'))])));
  await t('compte : code ami, pseudo et fiche effacés', ok((async () => { await setDoc(doc(F, 'codes', 'FAN-1234'), {uid: 'fanny'}); for (const p of [['codes', 'FAN-1234'], ['handles', 'fanny.f'], ['users', 'fanny'], ['private', 'fanny']]) await deleteDoc(doc(F, ...p)); })()));
  await t('refus : effacer le pseudo d’un autre', no((async () => { await setDoc(doc(G, 'handles', 'gus.g'), {uid: 'gus', n: 'G', nl: 'g', l: 1}); await deleteDoc(doc(F, 'handles', 'gus.g')); })()));
}
/* 12.304.0 : entraîneur et clients. Qui peut lire et écrire quoi, avant, pendant et après l'accès */
{ const P = env.authenticatedContext('pro').firestore(), C1 = env.authenticatedContext('cli').firestore(), X = env.authenticatedContext('intrus').firestore(), P2 = env.authenticatedContext('pro2').firestore();
  const now = () => serverTimestamp(), co = (db, id = 'pro') => doc(db, 'coachs', id), c = (db, u = 'cli', id = 'pro') => doc(db, 'coachs', id, 'c', u), m = (db, u = 'cli', id = 'pro') => doc(db, 'coachs', id, 'm', u), b = (db, u = 'cli', id = 'pro') => doc(db, 'coachs', id, 'b', u);
  const L = (o = {}) => ({n: 'Camille', sh: {f: 1, w: 0, h: 1, g: 1}, j: '{"v":1}', cv: 1, t0: now(), ts: now(), ...o}), up = (o = {}) => { const {t0, ...x} = L(o); return x; }, M = (o = {}) => ({j: '{"l":[]}', ts: now(), ...o});
  await t('client : refus sans entraîneur activé', no(setDoc(c(C1), L())));
  await t('entraîneur : activer', ok(setDoc(co(P), {n: 'Alex', ts: now()}))); await t('refus : activer pour un autre', no(setDoc(co(X), {n: 'Faux', ts: now()}))); await t('refus : champ en trop', no(setDoc(co(P2, 'pro2'), {n: 'A', ts: now(), z: 1}))); await t('refus : nom vide', no(setDoc(co(P2, 'pro2'), {n: '', ts: now()})));
  await t('client : voir le nom de l’entraîneur', ok(getDoc(co(C1)))); await t('refus : sans compte', no(getDoc(co(Z)))); await t('refus : liste des entraîneurs', no(getDocs(query(collection(X, 'coachs'), limit(5)))));
  await t('refus : l’entraîneur s’ajoute un client lui-même', no(setDoc(c(P), L()))); await t('refus : un intrus ajoute quelqu’un', no(setDoc(c(X), L()))); await t('refus : être son propre client', no(setDoc(c(P, 'pro'), L()))); await t('refus : l’entraîneur écrit avant l’accès', no(setDoc(m(P), M())));
  await t('refus : sans consentement', no(setDoc(c(C1), L({cv: 0})))); await t('refus : partage inconnu', no(setDoc(c(C1), L({sh: {f: 1, w: 0, h: 1, g: 1, photos: 1}})))); await t('refus : partage incomplet', no(setDoc(c(C1), L({sh: {f: 1}})))); await t('refus : valeur folle', no(setDoc(c(C1), L({sh: {f: 9, w: 0, h: 1, g: 1}}))));
  await t('refus : champ en trop', no(setDoc(c(C1), L({z: 1})))); await t('refus : trop gros', no(setDoc(c(C1), L({j: 'x'.repeat(60001)})))); await t('refus : date de début inventée', no(setDoc(c(C1), L({t0: new Date(0)}))));
  { const g = db => doc(db, 'private', 'pro', 'ptr', 'cli'); await t('entraîneur : ranger le programme d’un client', ok(setDoc(g(P), {j: '{}', ts: now()}))); await t('entraîneur : le relire', ok(getDoc(g(P)))); await t('refus : le client lit le brouillon', no(getDoc(g(C1)))); await t('refus : un intrus le lit', no(getDoc(g(X)))); await t('refus : un intrus l’écrit', no(setDoc(g(X), {j: 'x', ts: now()}))); }
  await t('client : donner accès', ok(setDoc(c(C1), L()))); await t('entraîneur : lire son client', ok(getDoc(c(P)))); await t('entraîneur : sa liste', ok(getDocs(query(collection(P, 'coachs', 'pro', 'c'), limit(100)))));
  await t('refus : liste sans limite', no(getDocs(collection(P, 'coachs', 'pro', 'c')))); await t('refus : un intrus lit le client', no(getDoc(c(X)))); await t('refus : un intrus lit la liste', no(getDocs(query(collection(X, 'coachs', 'pro', 'c'), limit(10))))); await t('refus : le client lit la liste', no(getDocs(query(collection(C1, 'coachs', 'pro', 'c'), limit(10))))); await t('refus : sans compte', no(getDoc(c(Z))));
  await t('client : mettre à jour', ok(updateDoc(c(C1), up({j: '{"v":2}'})))); await t('refus : changer la date de début', no(updateDoc(c(C1), {t0: now(), ts: now()}))); await t('refus : l’entraîneur change les données du client', no(updateDoc(c(P), up({j: '{}'})))); await t('refus : l’entraîneur s’ouvre plus de droits', no(updateDoc(c(P), {sh: {f: 2, w: 1, h: 1, g: 1}, ts: now()})));
  await t('entraîneur : un mot', ok(setDoc(m(P), M()))); await t('client : le lire', ok(getDoc(m(C1)))); await t('refus : un intrus lit le mot', no(getDoc(m(X)))); await t('refus : un intrus écrit un mot', no(setDoc(m(X), M()))); await t('refus : le client écrit à la place de l’entraîneur', no(setDoc(m(C1), M()))); await t('refus : mot énorme', no(setDoc(m(P), M({j: 'x'.repeat(20001)})))); await t('refus : écrire à un inconnu', no(setDoc(m(P, 'intrus'), M())));
  await t('refus : liste des mots', no(getDocs(query(collection(P, 'coachs', 'pro', 'm'), limit(5)))));
  await t('client : couper l’accès', ok(deleteDoc(c(C1)))); await t('client : efface les mots', ok(deleteDoc(m(C1)))); await t('refus : l’entraîneur écrit après la coupure', no(setDoc(m(P), M()))); await t('refus : mise à jour d’un accès coupé', no(updateDoc(c(C1), up())));
  await t('client : revenir', ok(setDoc(c(C1), L()))); await t('entraîneur : retirer le client', ok(deleteDoc(c(P)))); await t('entraîneur : le refuser', ok(setDoc(b(P), {ts: now()}))); await t('refus : un refusé ne revient pas', no(setDoc(c(C1), L()))); await t('refus : il lève lui-même le refus', no(deleteDoc(b(C1)))); await t('refus : un autre voit les refusés', no(getDoc(b(C1)))); await t('entraîneur : ses refusés', ok(getDocs(query(collection(P, 'coachs', 'pro', 'b'), limit(100))))); await t('entraîneur : lever le refus', ok(deleteDoc(b(P)))); await t('client : accepté de nouveau', ok(setDoc(c(C1), L())));
  await env.withSecurityRulesDisabled(z => setDoc(doc(z.firestore(), 'mod', 'pro'), {ban: true, n: 1, why: 'harc'}));
  await t('entraîneur banni : ne lit plus', no(getDoc(c(P)))); await t('entraîneur banni : plus de liste', no(getDocs(query(collection(P, 'coachs', 'pro', 'c'), limit(100))))); await t('entraîneur banni : plus de mot', no(setDoc(m(P), M()))); await t('client d’un banni : peut couper', ok(deleteDoc(c(C1)))); await t('modération : retirer l’entraîneur', ok(deleteDoc(co(C))));
}
/* Audit du 2026-12-25 : fiches lues par tout le monde bornées, sauvegarde privée bornée, liste des guildes fermée, partages retirables.
   Les « refus » étaient acceptés par les règles d'avant ; les autres lignes vérifient que l'appli continue de marcher. */
{ const H = env.authenticatedContext('hugo').firestore(), N = env.authenticatedContext('ines').firestore(), gros = 'x'.repeat(5000), iso = new Date().toISOString();
  const G = (o = {}) => ({name: 'Test', emb: 'swords', bn: 'system', owner: 'hugo', on: 'Hugo', c: iso, ban: [], pid: 'k3v9x2m7q', ...o}), gd = db => doc(db, 'guilds', 'HUGO01'), gm = db => doc(db, 'guilds', 'HUGO01', 'm', 'hugo');
  await t('refus : liste des guildes, même 20 à la fois', no(getDocs(query(collection(H, 'guilds'), limit(20)))));
  await t('refus guilde : champ inconnu', no(setDoc(gd(H), G({z: gros})))); await t('refus guilde : emblème énorme', no(setDoc(gd(H), G({emb: gros}))));
  await t('guilde : création par l’appli', ok(setDoc(gd(H), G()))); await t('guilde : réglages par le Chef', ok(setDoc(gd(H), {name: 'Test 2', emb: 'tower', bn: 'gwar'}, {merge: true})));
  await t('refus guilde : champ inconnu ajouté après', no(setDoc(gd(H), {z: gros}, {merge: true}))); await t('refus guilde : identifiant public énorme', no(setDoc(gd(H), {pid: gros}, {merge: true})));
  const M = (o = {}) => ({n: 'Hugo', l: 3, r: 'E', f: '', x0: 0, xp: 5, wk: 1, wkk: '2026-12-21', rp: 0, rk: '2026-12-21', qp: 0, qk: '2026-12-14', t: iso, ts: serverTimestamp(), cl: 'g', lk: 'm', cv: 0, ...o});
  await t('membre : fiche écrite par l’appli', ok(setDoc(gm(H), M()))); await t('membre : message de chat', ok(setDoc(gm(H), {cm: [{t: iso, x: 'salut'}]}, {merge: true})));
  await t('refus membre : nom énorme', no(setDoc(gm(H), {n: gros}, {merge: true}))); await t('refus membre : cadre énorme', no(setDoc(gm(H), {f: gros}, {merge: true}))); await t('refus membre : semaine énorme', no(setDoc(gm(H), {rk: gros}, {merge: true})));
  const L = (o = {}) => ({n: 'Hugo', l: 3, p: 0, rk: 'E', xp: 10, w: 2, f: '', e: '', t: iso, ts: serverTimestamp(), lk: '2026-12-21:0', lx: 300, lt: 0, gid: 'k3v9x2m7q', gn: 'Test', ge: 'swords', gl: 1, gc: 1, gs: 24323 * 100000000 + 50, ...o});
  await t('classement : fiche écrite par l’appli', ok(setDoc(doc(H, 'lb', 'hugo'), L()))); await t('classement : ancienne appli (code de guilde)', ok(setDoc(doc(N, 'lb', 'ines'), L({n: 'Ines', gid: 'HUGO01'}))));
  await t('refus classement : nom de guilde énorme', no(setDoc(doc(N, 'lb', 'ines'), L({n: 'Ines', gn: gros})))); await t('refus classement : cadre énorme', no(setDoc(doc(N, 'lb', 'ines'), L({n: 'Ines', f: gros})))); await t('refus classement : date énorme', no(setDoc(doc(N, 'lb', 'ines'), L({n: 'Ines', t: gros}))));
  const P = (...p) => doc(H, 'private', 'hugo', ...p);
  await t('sauvegarde : morceaux et tête', ok((() => { const b = writeBatch(H); b.set(P('b', '0'), {d: 'x'.repeat(1000)}); b.set(P('b', '1'), {d: 'y'.repeat(1000)}); b.set(P(), {n: 2, t: iso, size: 2000, h: '2000:1', sess: 0, rout: 0}, {merge: true}); return b.commit(); })()));
  await t('sauvegarde : photo et liste des photos', ok((() => { const b = writeBatch(H); b.set(P('b', 'ph-phabc123'), {d: 'data:image/jpeg;base64,AAAA'}); b.set(P(), {phs: arrayUnion('phabc123')}, {merge: true}); return b.commit(); })()));
  await t('sauvegarde : photo en plusieurs morceaux', ok((() => { const b = writeBatch(H); b.set(P('b', 'ph-heabc-0'), {d: 'A'.repeat(650000)}); b.set(P('b', 'ph-heabc'), {n: 2}); return b.commit(); })()));
  await t('sauvegarde : appareil ouvert (synchro en direct)', ok(setDoc(P(), {lv: {ab12cd: Date.now()}}, {merge: true}))); await t('refus sauvegarde : présence qui n’est pas une liste d’appareils', no(setDoc(P(), {lv: gros}, {merge: true})));
  await t('sauvegarde : programme d’un client', ok(setDoc(P('ptr', 'cli'), {j: '{}', ts: serverTimestamp()})));
  await t('refus sauvegarde : fiche inventée', no(setDoc(P('zzz', 'a'), {d: gros}))); await t('refus sauvegarde : fiche inventée plus profonde', no(setDoc(P('b', '0', 'x', 'y'), {d: gros})));
  await t('refus sauvegarde : nom de morceau inventé', no(setDoc(P('b', 'nimportequoi'), {d: 'x'}))); await t('refus sauvegarde : morceau trop gros', no(setDoc(P('b', '2'), {d: 'x'.repeat(720001)})));
  await t('refus sauvegarde : champ en trop', no(setDoc(P('b', '2'), {d: 'x', z: gros}))); await t('refus sauvegarde : tête gonflée', no(setDoc(P(), {z: gros}, {merge: true})));
  await t('refus sauvegarde : celle d’un autre', no(setDoc(doc(N, 'private', 'hugo', 'b', '0'), {d: 'x'}))); await t('refus sauvegarde : lire celle d’un autre', no(getDoc(doc(N, 'private', 'hugo', 'b', '0'))));
  await t('sauvegarde : relire puis effacer', ok((async () => { await getDoc(P('b', '0')); await getDoc(P()); await getDocs(collection(H, 'private', 'hugo', 'b')); await deleteDoc(P('b', '0')); await deleteDoc(P('b', 'ph-phabc123')); })()));
  await t('refus : code ami au mauvais format', no(setDoc(doc(H, 'codes', 'n-importe-quoi-de-tres-long'), {uid: 'hugo'}))); await t('refus : code ami en minuscules', no(setDoc(doc(H, 'codes', 'hug-4321'), {uid: 'hugo'})));
  await t('code ami créé par l’appli, avec la fiche', ok(codeAmi(H, 'hugo', 'HUG-4321'))); await t('code ami à 5 chiffres', ok(codeAmi(N, 'ines', 'INE-54321')));
  await t('carte : écrite par l’appli (non-régression)', ok(setDoc(doc(H, 'users', 'hugo'), {card: '{}', name: 'Hugo', code: 'HUG-4321', up: iso, fr: ['ines'], live: {r: 'Push', st: iso, s: 3, e: 1, n: 5, up: iso}, last: {id: 'a1', n: 'Push', d: iso}}, {merge: true})));
  await t('carte : arrêt du partage', ok(setDoc(doc(H, 'users', 'hugo'), {card: '', live: null, last: null}, {merge: true})));
  const sh = id => ({k: 's', from: 'Hugo', z: 'z' + 'A'.repeat(1800), by: 'hugo', ts: serverTimestamp()});
  await t('modération : retirer un partage', ok((async () => { await setDoc(doc(H, 'shares', 'Hugo1234'), sh()); await deleteDoc(doc(C, 'shares', 'Hugo1234')); })()));
  await t('refus : un autre joueur retire le partage', no((async () => { await setDoc(doc(H, 'shares', 'Hugo5678'), sh()); await deleteDoc(doc(N, 'shares', 'Hugo5678')); })()));
  await t('mes partages : j’en fais la liste', ok(getDocs(query(collection(H, 'shares'), where('by', '==', 'hugo'), limit(100)))));
  await t('refus : liste des partages d’un autre', no(getDocs(query(collection(N, 'shares'), where('by', '==', 'hugo'), limit(100))))); await t('refus : liste de tous les partages', no(getDocs(query(collection(N, 'shares'), limit(5)))));
  await t('mes photos de partage : j’en fais la liste', ok(getDocs(query(collection(H, 'shimg'), where('by', '==', 'hugo'), limit(100)))));
}
/* audit du 2026-12-25 (S5), étape 1 : la fiche témoin d'une ligue est permise, écrite avec le compteur dans la même opération */
{ const Le = env.authenticatedContext('lea').firestore(), Ma = env.authenticatedContext('max').firestore(), Xe = env.authenticatedContext('xena').firestore(), lid = '2026-12-21_2';
  const L = db => doc(db, 'lg', lid), J = (db, u) => doc(db, 'lg', lid, 'j', u);
  const entre = (db, u, v, premier, temoin) => { const b = writeBatch(db); if (premier) b.set(L(db), {n: v}); else b.update(L(db), {n: v}); b.set(J(db, u), temoin || {t: serverTimestamp(), n: v}); return b.commit(); };
  await t('ligue : compteur et fiche témoin ensemble', ok(entre(Le, 'lea', 1, true))); await t('ligue : deuxième joueur', ok(entre(Ma, 'max', 2)));
  await t('ligue : je relis ma fiche témoin', ok(getDoc(J(Le, 'lea')))); await t('refus ligue : lire la fiche témoin d’un autre', no(getDoc(J(Ma, 'lea'))));
  await t('refus ligue : fiche témoin au nom d’un autre', no(entre(Xe, 'max2', 3)));
  await t('refus ligue : rang inventé', no(entre(Xe, 'xena', 3, false, {t: serverTimestamp(), n: 7}))); await t('refus ligue : champ en trop', no(entre(Xe, 'xena', 3, false, {t: serverTimestamp(), n: 3, z: 1})));
  await t('refus ligue : heure choisie par l’appareil', no(entre(Xe, 'xena', 3, false, {t: new Date(Date.now() - 20 * 864e5), n: 3})));
  await t('refus ligue : fiche témoin sans le compteur', no(setDoc(J(Xe, 'xena'), {t: serverTimestamp(), n: 5})));
  await t('refus ligue : modifier ou effacer sa fiche témoin pendant la semaine', Promise.all([no(updateDoc(J(Le, 'lea'), {n: 9})), no(deleteDoc(J(Le, 'lea')))]));
  await env.withSecurityRulesDisabled(c => setDoc(doc(c.firestore(), 'lg', '2026-11-02_2', 'j', 'lea'), {t: new Date(Date.now() - 20 * 864e5), n: 4}));
  await t('ligue : fiche témoin de plus de 14 jours, je peux l’effacer', ok(deleteDoc(doc(Le, 'lg', '2026-11-02_2', 'j', 'lea'))));
  /* étape 2 : le compteur ne monte plus sans la fiche témoin, et un joueur ne compte qu'une fois */
  await t('refus ligue : une version d’avant monte le compteur seule', no(updateDoc(L(Xe), {n: 3}))); await t('refus ligue : créer un compteur seul', no(setDoc(doc(Xe, 'lg', '2026-12-21_3'), {n: 1})));
  await t('refus ligue : compter une deuxième fois', no(entre(Le, 'lea', 3))); await t('ligue : troisième joueur, avec sa fiche témoin', ok(entre(Xe, 'xena', 3)));
  await t('refus ligue : identifiant de ligue inventé', no((() => { const b = writeBatch(Xe); b.set(doc(Xe, 'lg', 'nimportequoi'), {n: 1}); b.set(doc(Xe, 'lg', 'nimportequoi', 'j', 'xena'), {t: serverTimestamp(), n: 1}); return b.commit(); })()));
  /* codes d'ami : un seul par joueur, écrit avec la fiche, et il ne change plus */
  await t('refus code ami : créé seul, sans la fiche', no(setDoc(doc(Xe, 'codes', 'XEN-1111'), {uid: 'xena'}))); await t('refus code ami : la fiche en porte un autre', no(codeAmi(Xe, 'xena', 'XEN-1111', {code: 'XEN-2222'})));
  await t('code ami : le premier', ok(codeAmi(Xe, 'xena', 'XEN-1111', {code: 'XEN-1111', name: 'Xena'}))); await t('refus code ami : un deuxième', no(codeAmi(Xe, 'xena', 'XEN-3333')));
  await t('refus code ami : le changer dans ma fiche', no(setDoc(doc(Xe, 'users', 'xena'), {code: 'XEN-3333'}, {merge: true}))); await t('refus code ami : le vider (version d’avant sans code en mémoire)', no(setDoc(doc(Xe, 'users', 'xena'), {card: '{}', code: ''}, {merge: true})));
  await t('refus code ami : l’effacer en réécrivant la fiche', no(setDoc(doc(Xe, 'users', 'xena'), {card: '{}', name: 'Xena'}))); await t('fiche réécrite avec le même code', ok(setDoc(doc(Xe, 'users', 'xena'), {card: '{}', name: 'Xena', code: 'XEN-1111'}, {merge: true})));
  await t('fiche mise à jour sans parler du code', ok(setDoc(doc(Xe, 'users', 'xena'), {card: '{"a":1}', up: 'x'}, {merge: true}))); await t('refus code ami : trop long dans la fiche', no(setDoc(doc(Ma, 'users', 'max'), {code: 'X'.repeat(13)}, {merge: true})));
  await env.withSecurityRulesDisabled(c => setDoc(doc(c.firestore(), 'users', 'lea'), {name: 'Lea', code: ''}));
  await t('code ami : une fiche d’avant au code vide en reçoit un', ok(codeAmi(Le, 'lea', 'LEA-12345')));
  await env.withSecurityRulesDisabled(c => setDoc(doc(c.firestore(), 'users', 'max'), {name: 'Max', code: 'MAX-7777'}));
  await t('code ami : fiche d’avant qui a le code sans sa réservation, réparée', ok(setDoc(doc(Ma, 'codes', 'MAX-7777'), {uid: 'max'})));
  /* décision du propriétaire : une nouvelle guilde est créée « sur demande » */
  await t('guilde créée sur demande', ok(setDoc(doc(Le, 'guilds', 'SURDEM'), {name: 'Les Prudents', emb: 'swords', bn: 'system', owner: 'lea', on: 'Lea', c: new Date().toISOString(), ban: [], pid: 'abcdefgh2', op: false})));
}
console.log(n + ' vérifications réussies'); await env.cleanup(); process.exit();
