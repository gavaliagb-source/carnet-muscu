const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {APP_VERSION} = require('../runelift-config');

/* 12.288.0 : amis, avec une fausse base Firestore dans la page. Fiche d'ami abîmée ou piégée, demande d'ami qui ne part pas, demande croisée, parrainage,
   arrêt du partage (plus rien de lisible), écoute coupée qui revient, blocage, défi complet avec mise, suppression du compte.
   Usage : node tests/amis-securite-browser.js http://localhost:8770/ */
const BASE = process.argv[2] || 'http://localhost:8770/';

(async () => {
  const browser = await chromium.launch(), page = await browser.newPage({viewport: {width: 390, height: 844}, locale: 'fr-CA', reducedMotion: 'reduce', serviceWorkers: 'block'}), errors = [];
  page.on('pageerror', e => errors.push(e.message)); await page.route(/^https:\/\//, r => r.abort());
  await page.addInitScript(v => { if (!localStorage.getItem('carnet-muscu-v1') && !localStorage.getItem('fini')) localStorage.setItem('carnet-muscu-v1', JSON.stringify({settings: {onboarded: true, game: true, lang: 'fr', unit: 'kg', seenVer: v, newsDay: '2099-01-01', obAsk: true, ugcOk: '2026-01-01', tour: {main: 1, wo: 1}, name: 'Moi', handle: 'moi.test', sfx: false, fr: {list: [{c: 'fb:ami1', n: 'Ana'}, {c: 'fb:ami2', n: 'Bob'}], re: [], hide: [], on: true, fb: true, file: 'fb:moi', fbPtr: 'fb:moi', code: 'MOI-1234', allowV: 1}}, routines: [], gold: 500, cb: {on: false},
    history: [{id: 'h1', date: new Date(Date.now() - 864e5).toISOString(), routineName: 'Push', duration: 40, exercises: [{name: 'Pompes', sets: [{w: '', r: 20}]}]}]})); }, APP_VERSION);
  const boot = async () => { await page.goto(BASE); await page.waitForFunction(() => typeof render === 'function' && window.rlBoot); await page.evaluate(() => {
    const db = window.DB = new Map(), subs = window.SUBS = new Map(); window.refuse = null;
    const deny = (op, p) => { const no = window.refuse && window.refuse(op, p); if (no) { const e = new Error('permission'); e.code = typeof no === 'string' ? no : 'permission-denied'; throw e; } }; /* refuse rend vrai (refus des règles) ou le code d'une autre panne */
    const snap = p => ({id: p.split('/').pop(), exists: db.has(p), data: () => db.get(p), ref: doc(p)});
    const kids = p => [...db.keys()].filter(k => k.startsWith(p + '/') && !k.slice(p.length + 1).includes('/'));
    const doc = p => ({path: p, collection: n => col(p + '/' + n), get: async () => { deny('get', p); return snap(p); }, delete: async () => { deny('delete', p); db.delete(p); },
      set: async (v, o) => { deny('set', p); db.set(p, JSON.parse(JSON.stringify(o && o.merge ? {...db.get(p), ...v} : v))); }, onSnapshot: (ok, ko) => { subs.set(p, {ok, ko, n: ((subs.get(p) || {}).n || 0) + 1}); return () => subs.delete(p); }});
    const col = p => { const q = {doc: i => doc(p + '/' + i), where: (k, op, v) => { if (op === '==') q.w = [k, v]; return q; }, limit: () => q, orderBy: () => q, get: async () => ({docs: kids(p).filter(k => !q.w || (db.get(k) || {})[q.w[0]] === q.w[1]).map(snap)}), add: async v => { deny('set', p); db.set(p + '/a' + db.size, v); }, onSnapshot: (ok, ko) => { subs.set(p, {ok, ko, n: ((subs.get(p) || {}).n || 0) + 1}); return () => subs.delete(p); }}; return q; };
    const f = {collection: col, batch: () => { const w = []; return {set: (r, v, o) => w.push(() => r.set(v, o)), delete: r => w.push(() => r.delete()), commit: async () => { for (const x of w) await x(); }}; }, runTransaction: async fn => fn({get: r => r.get(), set: (r, v, o) => r.set(v, o)})};
    const u = window.USER = {uid: 'moi', email: 'x@y.z', metadata: {lastSignInTime: new Date(Date.now() - 9e8).toUTCString()}, reauth: 0, reauthenticateWithPopup: async () => { if (window.noReauth) throw new Error('closed'); u.reauth++; }, delete: async () => { if (!u.reauth) { const e = new Error('x'); e.code = 'auth/requires-recent-login'; throw e; } u.gone = 1; }};
    class GP { setCustomParameters() {} } const auth = () => ({currentUser: u, signOut: async () => {}}); auth.GoogleAuthProvider = GP;
    window.firebase = {apps: [1], auth, firestore: Object.assign(() => f, {FieldValue: {serverTimestamp: () => new Date().toISOString()}, FieldPath: {documentId: () => 'id'}})};
    fbSignIn = async () => u; fbReady = async () => u; fbLoad = async () => firebase; askConfirm = async () => true; setInterval = () => 0;
    window.toasts = []; const t0 = toast; toast = (m, ...a) => { toasts.push(String(m)); return t0(m, ...a); }; closeAll();
  }); };
  await boot();

  /* 1. Fiche d'ami abîmée ou piégée : l'écran Amis s'ouvre, rien n'est exécuté */
  const bad = await page.evaluate(() => {
    const out = [], base = {app: 'carnet-muscu', name: '<img src=x onerror=window.pirate=1>', s: [{id: 's1', d: new Date().toISOString(), n: '"><script>window.pirate=1</script>', ex: [{n: 'Squat', w: 1e999}]}]};
    for (const x of [{ch: [{id: 'c1', to: 'fb:moi', k: 'vol', v: 3}]}, {ch: [{id: 'c2', to: 'fb:moi', k: 'vol', v: 3, from: 'n’importe quoi', until: {}}]}, {ch: 'texte', ca: 5, cn: 7, cp: [], cpf: 9, gg: 'x', gv: {}, cw: 3, cb: null}, {ca: {mien: 'pas une date'}, cn: 'mien', cp: {mien: {}}}, {re: 'x', cm: [{to: 5, s: {}, t: '<b>'}], p: [{id: 'p', img: 'javascript:alert(1)'}], av: 'data:text/html,<script>', hu: {r: '__proto__'}, bo: 7}, {s: null, p: 3, lw: {st: 1, ex: [null, 5]}, rd: 'x', rdp: [], sx: 4}]) {
      try { FRS().ch = [{id: 'mien', to: 'fb:ami1', k: 'vol', v: 3, d: 7, from: new Date().toISOString(), until: new Date(Date.now() + 9e7).toISOString()}];
        const d = cardIn(JSON.parse(JSON.stringify({...base, ...x})), 'ana'); frData['fb:ami1'] = {d, t: Date.now()}; RC = {}; socialCheck(); chList(); setRoot('friends'); render(); out.push(document.querySelector('#app').textContent.length > 50 ? 'ok' : 'vide'); } catch (e) { out.push(JSON.stringify(x).slice(0, 60) + ' : ' + e.message); } }
    return out; });
  assert.deepEqual(bad, Array(6).fill('ok')); assert.equal(await page.evaluate(() => window.pirate), undefined);

  /* 2. Demande d'ami refusée par le serveur : pas montrée comme envoyée, parrainage encore possible ; puis elle part */
  const req = await page.evaluate(async () => { const o = {}; FRS().list = []; FRS().ch = []; delete S.refBy; refuse = (op, p) => op === 'set' && p.startsWith('inbox/');
    await frReqSend('zoe', 'Zoé', 'zoe'); o.fail = [FRS().reqOut.length, S.refBy, toasts.at(-1)]; refuse = null; localStorage.removeItem('rl-inb'); await frReqSend('zoe', 'Zoé', 'zoe'); o.ok = [FRS().reqOut.map(r => r.uid), S.refBy];
    const m = [...DB.entries()].find(([k]) => k.startsWith('inbox/zoe/m/')); o.msg = [m[1].type, m[1].from, m[1].ref]; const g = S.gold;
    fbInboxMsg({from: 'zoe', type: 'acc', name: 'Zoé', t: new Date().toISOString()}, 'moi'); o.friend = [FRS().list.map(f => f.c), FRS().reqOut.length, S.gold - g > 0];
    fbInboxMsg({from: 'intrus', type: 'acc', name: 'Intrus'}, 'moi'); fbInboxMsg({from: 'intrus', type: 'cheer', e: '🔥'}, 'moi'); o.intrus = FRS().list.length; fbInboxMsg({from: 'max', type: 'req', name: 'Max', t: new Date().toISOString()}, 'moi'); o.in = FRS().reqIn.map(r => r.uid); await frReqAccept('max'); o.acc = [FRS().list.length, FRS().reqIn.length, [...DB.values()].some(v => v.type === 'acc' && v.from === 'moi')]; return o; });
  assert.deepEqual(req.fail.slice(0, 2), [0, undefined]); assert.match(req.fail[2], /réessaie demain/);
  assert.deepEqual([req.ok, req.msg, req.friend, req.intrus, req.in, req.acc], [[['zoe'], 'zoe'], ['req', 'moi', 1], [['fb:zoe'], 0, true], 1, ['max'], [2, 0, true]]);

  /* 2b. Le même partage renvoyé s'affiche encore (une seule ligne, non lue) ; un message livré deux fois ne compte qu'une fois */
  assert.deepEqual(await page.evaluate(() => { const L = () => NOTIFS().filter(n => n.type === 'sh'), m = t => ({from: 'zoe', type: 'sh', name: 'Zoé', id: 'abcd1234', k: 'r', n: 'Jambes', t}), o = [];
    for (const t of ['2026-12-26T10:00:00Z', '2026-12-26T10:00:00Z', '2026-12-26T12:00:00Z']) { document.getElementById('shpop')?.remove(); fbInboxMsg(m(t), 'moi'); o.push([L().length, !!document.getElementById('shpop'), !!L()[0].read]); L().forEach(n => { n.read = true; }); }
    document.getElementById('shpop')?.remove(); return o; }), [[1, true, false], [1, false, true], [1, true, false]]);
  /* 2c. Il ne m'a pas dans ses amis : le vrai message, sa demande repart, et le partage passe dès qu'il accepte, le même jour */
  assert.deepEqual(await page.evaluate(async () => { localStorage.removeItem('rl-inb'); let open = false; refuse = (op, p) => op === 'set' && p.startsWith('inbox/zoe/') && !open && !pass; let pass = false; const add0 = fbNotifyAdd; let re = 0; fbNotifyAdd = async () => { re++; };
    shOut = {id: 'abcd1234', kind: 'r', label: 'Jambes', uid: 'moi'}; const b = document.createElement('button'); b.dataset.c = 'fb:zoe'; b.innerHTML = '<span data-shst></span>'; toasts.length = 0;
    await shSendTo(b); const o = [/doit d’abord accepter/.test(toasts.at(-1)), re, b.disabled]; open = true; await shSendTo(b); o.push(b.textContent.includes('Envoyé')); refuse = null; fbNotifyAdd = add0; return o; }), [true, 1, false, true]);

  /* 3. Écoute coupée par une erreur : la boîte de réception revient */
  const sub = await page.evaluate(async () => { const st = setTimeout; fbWatch(); const k = 'inbox/moi/m', a = SUBS.get(k).n; setTimeout = (f, ms, ...x) => st(f, ms === 30000 ? 20 : ms, ...x); SUBS.get(k).ko(new Error('coupée')); await new Promise(r => st(r, 120)); setTimeout = st; return [a, SUBS.get(k).n]; });
  assert.deepEqual(sub, [1, 2]);

  /* 4. Bloquer : plus d'écoute de cette personne */
  assert.deepEqual(await page.evaluate(() => { usrBlock('max', 'Max'); return [SUBS.has('users/max'), SUBS.has('users/zoe'), FRS().list.map(f => f.c)]; }), [false, true, ['fb:zoe']]);

  /* 5. Défi avec mise, du lancement au résultat payé une seule fois */
  const duel = await page.evaluate(() => { const end = Date.now() - 36e5, id = 'duel1', from = new Date(end - 3 * 864e5).toISOString(), until = new Date(end).toISOString(); FRS().ch = [{id, to: 'fb:zoe', k: 'reps', v: 3, d: 3, b: 50, g: 'pu10', from, until}]; S.gold = 500; betEsc(id, 50); const o = [S.gold];
    const card = me => cardIn({app: 'carnet-muscu', name: 'Zoé', up: new Date().toISOString(), s: [], ca: {[id]: from}, cb: {[id]: 50}, cp: {[id]: me}, cpf: [id]}, 'zoe');
    frData['fb:zoe'] = {d: card(5), t: Date.now()}; RC = {}; socialCheck(); medGold(); o.push(S.gold); socialCheck(); betCheck(); o.push(S.gold, S.betEsc[id].done); return o; });
  assert.equal(duel[0], 450); assert.ok(duel[1] >= 550, 'mise remportée'); assert.equal(duel[2], duel[1], 'payé une seule fois'); assert.equal(duel[3], 'win');

  /* 6. Arrêter le partage : plus rien de lisible par les amis ; échec réseau = le partage n'est pas annoncé comme arrêté */
  const stop = await page.evaluate(async () => { ask = () => true; const o = {}; DB.set('users/moi', {card: 'x', live: {r: 'Push'}, last: {n: 'Push'}, fr: ['zoe']}); DB.set('users/moi/x/soc', {j: '{}'}); DB.set('users/moi/ph/s0', {img: 'x'}); FRS().phSlot = {s0: 'abc'};
    refuse = () => true; await frStop(); o.panne = [FRS().on, DB.get('users/moi').card]; refuse = null; await frStop(); o.fini = [FRS().on, DB.get('users/moi'), DB.has('users/moi/x/soc'), DB.has('users/moi/ph/s0'), FRS().phSlot]; return o; });
  assert.deepEqual(stop, {panne: [true, 'x'], fini: [false, {card: '', live: null, last: null, fr: ['zoe']}, false, false, undefined]});

  /* 7. Supprimer mon compte : Google redemande la connexion avant d'effacer ; ensuite plus rien en ligne ni sur le téléphone */
  const fill = () => page.evaluate(() => { for (const k of ['handles/moi.test', 'codes/MOI-1234', 'inbox/moi/m/a', 'private/moi', 'private/moi/b/0', 'private/moi/b/ph-1', 'lb/moi', 'users/moi/ph/s1', 'users/moi/x/soc']) DB.set(k, {n: 1, uid: 'moi'}); DB.set('users/moi', {code: 'MOI-1234'}); DB.set('users/zoe', {card: 'à garder'}); DB.delete('inbox/zoe/m/x');
    /* audit du 2026-12-25 : partages par lien, photo de partage et demande d'entrée dans une guilde partent aussi ; ceux des autres restent */
    DB.set('shares/partmoi1', {by: 'moi'}); DB.set('shimg/imgmoi', {by: 'moi'}); DB.set('shares/partzoe1', {by: 'zoe'}); DB.set('guilds/G1/req/moi', {n: 'Moi'}); S.gReq = {id: 'G1', n: 'Guilde', t: Date.now()};
    localStorage.setItem('rl-gem', 'cle-perso'); localStorage.setItem('rl-coach', '[]'); localStorage.setItem('runelift-rf', '{}'); openDelAccount(); document.getElementById('delconf').value = 'supprimer'; });
  await fill(); assert.deepEqual(await page.evaluate(async () => { window.noReauth = 1; const n = DB.size, b = document.querySelector('[data-act="acc-del-go"]'); await delAccount(b); return [DB.size === n, b.disabled, S.history.length, toasts.at(-1)]; }), [true, false, 1, 'Rien n’a été effacé : reconnecte-toi avec le même compte Google pour confirmer']);
  /* panne de réseau pendant l'effacement : le compte est gardé (sinon plus personne n'aurait le droit d'effacer les restes), et on peut réessayer */
  assert.deepEqual(await page.evaluate(async () => { window.noReauth = 0; window.refuse = (op, p) => op === 'delete' && p === 'lb/moi' ? 'unavailable' : 0; const b = document.querySelector('[data-act="acc-del-go"]'); await delAccount(b); window.refuse = null; return [!!USER.gone, b.disabled, b.textContent, S.history.length, DB.has('lb/moi'), toasts.at(-1)]; }),
    [false, false, 'Réessayer la suppression', 1, true, 'La suppression n’est pas terminée (réseau?). Ton compte est gardé pour que tu puisses réessayer.']);
  await fill();
  const del = await page.evaluate(async () => { window.noReauth = 0; const st = setTimeout; setTimeout = (f, ms, ...x) => /reload/.test(String(f)) ? 0 : st(f, ms, ...x); localStorage.setItem('fini', '1'); await delAccount(document.querySelector('[data-act="acc-del-go"]')); return {ligne: [...DB.keys()].filter(k => /moi/.test(k) && !/^inbox\/(zoe|max)/.test(k)), autre: DB.has('users/zoe') && DB.has('shares/partzoe1'), compte: USER.gone, tel: Object.keys(localStorage).filter(k => k !== 'fini'), msg: toasts.at(-1)}; });
  assert.deepEqual(del, {ligne: [], autre: true, compte: 1, tel: [], msg: '✅ Ton compte a été supprimé'});
  assert.deepEqual(errors, []); await browser.close();
  console.log('Amis : fiches piégées sans effet, demandes, écoute qui revient, blocage, défi payé une fois, partage arrêté pour vrai, compte supprimé au complet');
})().catch(e => { console.error(e); process.exit(1); });
