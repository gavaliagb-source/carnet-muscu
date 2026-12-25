/* Essai de l'outil du propriétaire « effacer un compte » (scripts/effacer-compte.js) dans l'émulateur Firestore.
   Lancé par GitHub (.github/workflows/effacer-compte.yml, à chaque changement de l'outil) :
     npx firebase-tools emulators:exec --only firestore --project demo-runelift "node tests/effacer-compte-emulator.mjs"
   Aucun secret, aucune vraie base. On remplit la base de deux joueurs (« cible » et « autre »), on efface « cible »,
   et on vérifie que tout ce qui est à lui a disparu, que rien de l'autre n'a bougé, et que ce qui doit rester est resté. */
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require = createRequire(import.meta.url);
const {initializeApp} = require('firebase-admin/app'), {getFirestore} = require('firebase-admin/firestore');
const {effacer, menage, empreinte, lundis} = require('../scripts/effacer-compte.js');
if (!process.env.FIRESTORE_EMULATOR_HOST) { console.error('À lancer dans l’émulateur seulement.'); process.exit(1); }
initializeApp({projectId: 'demo-runelift'}); const db = getFirestore();

const U = 'cibleCible123', V = 'autreAutre456', wk = lundis(2)[1], vieux = '2026-01-05';
const pour = uid => ({
  ['users/' + uid]: {name: 'x', code: 'ABC-1234'}, ['users/' + uid + '/x/soc']: {j: '{}'}, ['users/' + uid + '/x/live']: {v: null, up: 'x'}, ['users/' + uid + '/ph/p1']: {d: 'x'},
  ['private/' + uid]: {n: 2}, ['private/' + uid + '/b/0']: {d: 'a'}, ['private/' + uid + '/b/1']: {d: 'b'}, ['private/' + uid + '/b/ph-abc']: {d: 'c'}, ['private/' + uid + '/ptr/c1']: {j: '{}'},
  ['inbox/' + uid + '/m/zed_1_0']: {from: 'zed', type: 'req'}, ['inbox/' + uid + '/m/zed_1_1']: {from: 'zed', type: 'cheer'},
  ['handles/h.' + uid.toLowerCase()]: {uid, n: 'x'}, ['codes/' + (uid === U ? 'CIB-1234' : 'AUT-12345')]: {uid}, ['lb/' + uid]: {xp: 5},
  ['lg/' + wk + '_2/j/' + uid]: {n: 3, t: new Date()}, ['guilds/GGGGGG/m/' + uid]: {n: 'x'}, ['guilds/HHHHHH/req/' + uid]: {n: 'x'},
  ['shares/s-' + uid]: {by: uid}, ['shimg/i-' + uid]: {by: uid}, ['blk/' + uid]: {u: []},
  ['exos/e-' + uid]: {by: uid}, ['exoimg/e-' + uid]: {d: 'x'},
  ['coachs/' + uid]: {n: 'x'}, ['coachs/' + uid + '/c/zed']: {n: 'z'}, ['coachs/' + uid + '/m/zed']: {t: 'z'}, ['coachs/' + uid + '/b/b1']: {t: 'z'},
  ['coachs/leCoach/c/' + uid]: {n: 'x'}, ['coachs/leCoach/m/' + uid]: {t: 'x'},
  ['tickets/t-' + uid]: {by: uid}, ['tickets/t-' + uid + '/i/0']: {d: 'x'},
  ['bugs/' + empreinte(uid) + '_1766620800000_0']: {m: 'x'}, ['bugs/' + empreinte(uid) + '_1766620800000_1']: {m: 'y'},
  ['reports/' + uid + '_1766620800000_0']: {by: uid},
  /* ce qui reste */
  ['mod/' + uid]: {ban: false, n: 1}, ['foods/f-' + uid]: {by: uid, n: 'Pomme'},
});
const commun = {'guilds/GGGGGG': {name: 'G', owner: 'zed'}, 'guilds/HHHHHH': {name: 'H', owner: 'zed'}, 'guilds/SEULE1': {name: 'Seule', owner: U}, ['guilds/SEULE1/m/' + U]: {n: 'x'},
  'guilds/CHEF22': {name: 'Chef', owner: U}, ['guilds/CHEF22/m/' + U]: {n: 'x'}, 'guilds/CHEF22/m/zed': {n: 'z'}, 'coachs/leCoach': {n: 'c'}, ['lg/' + wk + '_2']: {n: 3},
  ['lg/' + vieux + '_1']: {n: 40}, ['lg/' + vieux + '_1/j/zed']: {n: 1, t: new Date('2026-01-06')}, ['lg/' + vieux + '_1/j/' + V]: {n: 2, t: new Date('2026-01-06')}};
const tout = {...pour(U), ...pour(V), ...commun};
{ const w = db.bulkWriter(); Object.entries(tout).forEach(([p, v]) => w.set(db.doc(p), v)); await w.close(); }
const la = async p => (await db.doc(p).get()).exists, liste = async L => { const o = []; for (const p of L) if (await la(p)) o.push(p); return o; };

/* 1. Voir : compte, n'efface rien */
const vu = await effacer(db, null, U, {voir: true});
assert.equal((await liste(Object.keys(tout))).length, Object.keys(tout).length, 'voir : rien n’est effacé');
assert.equal(vu['sauvegarde privée'], 5); assert.equal(vu['fiche et photos partagées'], 4); assert.equal(vu['messages reçus'], 2); assert.equal(vu['guilde vide'], 1); assert.equal(vu['guildes (membre, demande)'], 4); assert.equal(vu['rapports d’erreur automatiques'], 2);
assert.equal(vu['signalements envoyés'], undefined, 'signalements : seulement sur demande');

/* 2. Effacer */
const fait = await effacer(db, null, U, {});
const restes = await liste(Object.keys(pour(U)));
assert.deepEqual(restes.sort(), ['foods/f-' + U, 'mod/' + U, 'reports/' + U + '_1766620800000_0'].sort(), 'il ne reste que ce que la politique dit garder');
assert.deepEqual(await liste(Object.keys(pour(V))), Object.keys(pour(V)), 'l’autre joueur n’a rien perdu');
assert.equal(await la('guilds/SEULE1'), false, 'guilde dont il était le seul membre : effacée'); assert.equal(await la('guilds/CHEF22'), true, 'guilde avec d’autres membres : gardée');
assert.equal(await la('guilds/CHEF22/m/zed'), true); assert.equal(await la('guilds/CHEF22/m/' + U), false); assert.equal(await la('coachs/leCoach'), true); assert.equal(await la('lg/' + wk + '_2'), true);
assert.deepEqual(fait, vu, 'effacer retire ce que voir avait compté');
const apres = await effacer(db, null, U, {voir: true}); assert.equal(Object.values(apres).reduce((a, b) => a + b, 0), 0, 'après : plus rien');

/* 3. Signalements : sur demande */
const sig = await effacer(db, null, U, {signalements: true}); assert.equal(sig['signalements envoyés'], 1); assert.equal(await la('reports/' + U + '_1766620800000_0'), false); assert.equal(await la('reports/' + V + '_1766620800000_0'), true);

/* 4. Identifiant refusé s'il n'en a pas la forme (pas d'effacement par erreur avec un champ vide) */
await assert.rejects(effacer(db, null, '', {})); await assert.rejects(effacer(db, null, 'a/b', {}));

/* 5. Ménage : les ligues de plus de 8 semaines partent avec leurs fiches témoins, celles de la semaine restent */
const m = await menage(db, null, {}); assert.equal(m['ligues de plus de 8 semaines'], 3);
assert.equal(await la('lg/' + vieux + '_1'), false); assert.equal(await la('lg/' + vieux + '_1/j/' + V), false); assert.equal(await la('lg/' + wk + '_2'), true); assert.equal(await la('lg/' + wk + '_2/j/' + V), true);
console.log('Outil d’effacement : ' + Object.values(vu).reduce((a, b) => a + b, 0) + ' fiches du compte effacées, rien d’un autre joueur, ce qui doit rester est resté, ménage des vieilles ligues'); process.exit(0);
