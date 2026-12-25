const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {APP_VERSION} = require('../runelift-config');

/* Corrections de l'audit du 2026-12-25, côté appli :
   guildes (le code d'invitation ne sort plus, personne bloquée muette dans le chat, données des autres membres filtrées, fiche réécrite seulement si elle change),
   erreurs du service en ligne (quota : message ; coupure : rien), ligue (une coupure ne range plus au hasard), pseudo réécrit seulement s'il change,
   plan nutrition (jamais de déficit pour une personne mineure ou un poids déjà bas).   Usage : node tests/audit-browser.js http://localhost:8770/ */
(async () => {
  const browser = await chromium.launch(), page = await browser.newPage({viewport: {width: 390, height: 844}, serviceWorkers: 'block'}), errors = []; page.on('pageerror', e => errors.push(e.message)); page.on('dialog', d => d.accept());
  await page.route(/^https:\/\//, r => r.abort());
  await page.addInitScript(v => { if (!localStorage.getItem('carnet-muscu-v1')) localStorage.setItem('carnet-muscu-v1', JSON.stringify({settings: {onboarded: true, game: true, lang: 'fr', unit: 'kg', seenVer: v, newsDay: '2099-01-01', obAsk: true, tour: {main: 1, wo: 1}, name: 'Moi', handle: 'moi.test', sfx: false, sound: false, lbOn: true, lbJ: 1, lbMig: 1, ugcOk: '2026-01-01', sex: 'm', ht: 175, dob: '1990-05-05', obj: 'fat', goal: 4,
    fr: {list: [], re: [], hide: [], block: [{u: 'vilain', n: 'Vilain'}]}}, history: [], routines: [], body: [{id: 'b1', d: '2026-12-20', w: 80}]})); }, APP_VERSION);
  await page.goto(process.argv[2] || 'http://localhost:8770/'); await page.waitForFunction(() => window.rlBoot);
  await page.evaluate(() => { closeAll(); window.toasts = []; const t0 = toast; toast = (m, ...a) => { toasts.push(String(m)); return t0(m, ...a); };
    /* fausse base : compte les écritures, peut refuser avec un code d'erreur */
    const db = window.DB = new Map(); window.W = []; window.panne = null;
    const fail = (op, p) => { const c = window.panne && window.panne(op, p); if (c) { const e = new Error(c); e.code = c; throw e; } };
    const snap = p => ({id: p.split('/').pop(), exists: db.has(p), data: () => db.get(p), ref: doc(p)});
    const kids = p => [...db.keys()].filter(k => k.startsWith(p + '/') && !k.slice(p.length + 1).includes('/'));
    const doc = p => ({path: p, collection: n => col(p + '/' + n), get: async () => { fail('get', p); return snap(p); }, delete: async () => { fail('delete', p); db.delete(p); },
      set: async (v, o) => { fail('set', p); W.push(p); db.set(p, JSON.parse(JSON.stringify(o && (o.merge || o.mergeFields) ? {...db.get(p), ...v} : v))); }, update: async v => { fail('set', p); W.push(p); db.set(p, {...db.get(p), ...v}); }, onSnapshot: () => () => {}});
    const col = p => { const q = {doc: i => doc(p + '/' + i), where: () => q, limit: () => q, orderBy: () => q, get: async () => { fail('list', p); return {docs: kids(p).map(snap)}; }, onSnapshot: () => () => {}}; return q; };
    const f = {collection: col, runTransaction: async fn => { fail('tx', ''); return fn({get: r => r.get(), set: (r, v, o) => r.set(v, o)}); }};
    window.firebase = {apps: [1], auth: () => ({currentUser: {uid: 'moi'}}), firestore: Object.assign(() => f, {FieldValue: {serverTimestamp: () => new Date().toISOString(), delete: () => null}})};
    fbSignIn = async () => ({uid: 'moi'}); fbReady = async () => ({uid: 'moi'}); });

  /* 1. Guildes : identifiant public tiré à part, jamais le code d'invitation dans le classement */
  const pid = await page.evaluate(() => [gldPid(), gldPid(), gldCode()]);
  assert.match(pid[0], /^[a-z2-7]{9}$/); assert.notEqual(pid[0], pid[1]); assert.match(pid[2], /^[A-Z2-9]{6}$/);
  const iso = new Date().toISOString();
  await page.evaluate(iso => { DB.set('guilds/CODE42', {name: 'Les Forts', emb: 'swords', bn: 'system', owner: 'moi', on: 'Moi', c: iso, ban: []});
    DB.set('guilds/CODE42/m/vilain', {n: 'Vilain', l: 5, r: 'E', xp: 50, x0: 0, t: iso, rk: 'x'.repeat(5000), qk: 'y'.repeat(5000), ra: {wk: 'z'.repeat(5000), d: 5, b: ['a'.repeat(9000)], g: {gros: 'b'.repeat(9000)}, h: ['c'.repeat(9000)], kl: 2, ds: [1], enplus: 'd'.repeat(9000)}, cm: [{t: iso, x: 'message du bloqué'}], cr: [{k: 'moi|' + iso, e: 1, t: iso}]});
    DB.set('guilds/CODE42/m/ami', {n: 'Ami', l: 4, r: 'E', xp: 20, x0: 0, t: iso, cm: [{t: iso, x: 'salut la guilde'}], cr: []});
    S.guild = {id: 'CODE42', name: 'Les Forts', emb: 'swords', bn: 'system', owner: 'moi', me: 'moi', x0: 0, xp: 0, lvl: 1, mem: []}; }, iso);
  assert.deepEqual(await page.evaluate(() => glbFields()), {}, 'sans identifiant public : rien dans le classement, surtout pas le code');
  await page.evaluate(() => gldSync(true));
  const g1 = await page.evaluate(() => ({pid: S.guild.pid, base: DB.get('guilds/CODE42').pid, f: glbFields(), err: S.guild.err, taille: JSON.stringify(S.guild.mem).length, noms: gcMsgs().map(m => m.n), rx: Object.keys(gcRxOf()).length, ra: S.guild.mem.find(m => m.uid === 'vilain').ra}));
  assert.match(g1.pid, /^[a-z2-7]{9}$/); assert.equal(g1.base, g1.pid, 'le Chef crée l’identifiant public manquant'); assert.equal(g1.f.gid, g1.pid); assert.ok(!JSON.stringify(g1.f).includes('CODE42'), 'le code ne sort pas'); assert.equal(g1.err, '');
  assert.ok(g1.taille < 2500, 'rien de gros ne vient des autres membres : ' + g1.taille); assert.deepEqual(g1.ra, {wk: 'zzzzzzzzzz', d: 5, b: [], g: {}, h: [], kl: 2, ds: []});
  assert.deepEqual(g1.noms, ['Ami'], 'la personne bloquée ne parle plus dans mon chat de guilde'); assert.equal(g1.rx, 0, 'ni par ses réactions');
  /* fiche de membre : réécrite seulement si elle change (chaque écriture coûte une lecture à chaque membre) */
  const w = async f => { await page.evaluate(() => { W.length = 0; gldT = 0; }); await page.evaluate(f); return page.evaluate(() => W.filter(p => p === 'guilds/CODE42/m/moi').length); };
  assert.equal(await w(() => gldSync(true)), 0, 'rien n’a changé : pas d’écriture'); assert.equal(await w(() => gldSync(false)), 0);
  assert.equal(await w(() => { S.guild.x0 = -500; return gldSync(false); }), 1, 'un changement : une écriture');
  assert.equal(await w(() => { S.guild.sigAt = Date.now() - 7 * 3600e3; return gldSync(false); }), 1, 'au moins toutes les 6 heures (passation du Chef)');
  assert.equal(await w(() => { DB.delete('guilds/CODE42/m/moi'); return gldSync(false); }), 1, 'fiche effacée ailleurs : remise');

  /* 2. Erreurs du service en ligne */
  const fe = await page.evaluate(() => { const warn = console.warn; let n = 0; console.warn = () => { n++; }; toasts.length = 0; const o = [];
    for (const c of ['unavailable', 'resource-exhausted', 'resource-exhausted', 'permission-denied', '']) { fbErr({code: c}, 'test'); o.push([toasts.length, n]); } console.warn = warn; return o; });
  assert.deepEqual(fe, [[0, 0], [1, 1], [1, 2], [1, 3], [1, 3]], 'coupure : rien ; quota : un message par minute ; refus : rapport sans message');
  /* 3. Ligue : une coupure de réseau ne range plus le joueur dans le groupe 0 ; un refus des règles, oui */
  const lg = await page.evaluate(async () => { const wk = calendarWeekKey(new Date()); S.lg = {t: 0, wk, best: 0, h: []}; panne = op => op === 'tx' ? 'unavailable' : ''; await lgJoin(); const a = S.lg.gw === wk; panne = op => op === 'tx' ? 'permission-denied' : ''; await lgJoin(); const b = [S.lg.gw === wk, S.lg.g]; panne = null; return [a, b]; });
  assert.deepEqual(lg, [false, [true, 0]]);
  /* 4. Pseudo : réécrit seulement s'il change */
  const hp = await page.evaluate(async () => { W.length = 0; delete S.hSig; hPub(); await new Promise(r => setTimeout(r, 50)); hPub(); await new Promise(r => setTimeout(r, 50)); const a = W.filter(p => p === 'handles/moi.test').length; S.settings.name = 'Moi 2'; hPub(); await new Promise(r => setTimeout(r, 50)); return [a, W.filter(p => p === 'handles/moi.test').length]; });
  assert.deepEqual(hp, [1, 2]);

  /* 4 bis. Signalements : identifiant imposé, 10 par jour au plus (une place prise est refusée par les règles : on prend la suivante) */
  const rep = await page.evaluate(async () => { const jour = Math.floor(Date.now() / 864e5) * 864e5; panne = (op, p) => op === 'set' && p.startsWith('reports/') && (DB.has(p) || !p.includes('_' + jour + '_')) ? 'permission-denied' : ''; /* comme les règles : place prise ou autre jour = refus */ const o = []; for (let i = 0; i < 11; i++) o.push(await fsDaily('reports', 'moi', REP_MAX, {by: 'moi', who: 'x', why: 'harc', txt: 't' + i})); panne = null;
    const day = Math.floor(Date.now() / 864e5) * 864e5; return [o.filter(Boolean).length, o[10], [...DB.keys()].filter(k => k.startsWith('reports/')).sort().join(',') === Array.from({length: 10}, (_, k) => 'reports/moi_' + day + '_' + k).join(','), DB.get('reports/moi_' + day + '_3').txt]; });
  assert.deepEqual(rep, [10, false, true, 't3']);

  /* 5. Plan nutrition : adulte de poids normal en perte de gras = déficit ; personne mineure ou poids déjà bas = maintien, et l'objectif n'est plus offert */
  const plan = () => page.evaluate(() => { delete S.settings.nck; delete S.settings.nAdj; const n = nutriPlan(); return {deficit: n.kcal < n.tdee - 50, frag: !!n.frag, choix: (() => { wGoalOpen(); const o = [...document.querySelectorAll('#wgoal [data-act="wg-obj"]')].map(b => b.dataset.v), t = document.querySelector('#wgoal').textContent.includes('professionnel de la santé'); closeAll(); return [o.includes('fat'), t]; })()}; });
  assert.deepEqual(await plan(), {deficit: true, frag: false, choix: [true, false]});
  await page.evaluate(() => { S.settings.dob = (new Date().getFullYear() - 16) + '-01-01'; }); assert.deepEqual(await plan(), {deficit: false, frag: true, choix: [false, true]}, '16 ans');
  await page.evaluate(() => { S.settings.dob = '1990-05-05'; S.body = [{id: 'b1', d: dkey(new Date()), w: 52}]; }); assert.deepEqual(await plan(), {deficit: false, frag: true, choix: [false, true]}, 'poids déjà bas (IMC 17)');
  await page.evaluate(() => { S.settings.obj = 'muscle'; }); assert.equal((await plan()).frag, false, 'prise de masse : pas d’avertissement');
  /* 6. Appli Android : la liste de blocage part avec les réglages des nouvelles en arrière-plan (la notification d'une personne bloquée n'est jamais montrée),
     un membre de guilde bloqué n'y a plus de nom, et la déconnexion efface tout de suite le jeton gardé par l'appli */
  const bg = await page.evaluate(async () => { const sent = []; window.Capacitor = {isNativePlatform: () => true, Plugins: {RLLive: {bg: async o => { sent.push(JSON.parse(JSON.stringify(o))); }}}};
    FRS().fb = 1; FRS().list = [{c: 'fb:ami', n: 'Ami'}]; S.guild = {id: 'CODE42', name: 'Les Forts', me: 'moi', mem: [{uid: 'moi', n: 'Moi'}, {uid: 'vilain', n: 'Vilain'}, {uid: 'ami', n: 'Ami'}]};
    await bgSync(); const rm = raRm(), au = firebase.auth; firebase.auth = () => ({currentUser: null}); await bgSync(); firebase.auth = au; delete window.Capacitor;
    return {bl: sent[0] && sent[0].bl, fr: sent[0] && sent[0].fr, rm, off: sent[1], n: sent.length}; });
  assert.deepEqual(bg.bl, ['vilain'], 'la liste de blocage part vers l’appli Android'); assert.deepEqual(bg.fr, [['ami', 'Ami']]);
  assert.deepEqual(bg.rm, [['vilain', ''], ['ami', 'Ami']], 'membre bloqué : pas de nom'); assert.deepEqual(bg.off, {on: false}, 'déconnexion : les nouvelles en arrière-plan sont coupées, le jeton part'); assert.equal(bg.n, 2);
  /* 7. Séance en direct : écrite dans la petite fiche x/live (plus dans la carte d'ami), tout de suite au début et à la fin, une fois par minute au plus entre les deux,
     jamais à l'ouverture quand il n'y a pas de séance ; côté lecture, la plus récente des deux sources (petite fiche, ancien champ des vieilles versions) */
  const live = await page.evaluate(async () => { const o = {}, n = () => W.filter(p => p === 'users/moi/x/live').length; FRS().fb = 1; FRS().on = 1; let st = null; liveState = () => st;
    W.length = 0; localStorage.setItem('rl-live', 'null'); liveLast = 'null'; liveAt = 0; await liveSync(false); o.repos = W.length;
    st = {r: 'Push', st: 'x', s: 0, e: 0, n: 3}; await liveSync(false); o.debut = [n(), W.length]; W.length = 0;
    st = {...st, s: 1}; await liveSync(false); o.vite = W.length;
    liveAt = Date.now() - 61000; await liveSync(false); o.minute = [n(), DB.get('users/moi/x/live').v.s]; W.length = 0;
    liveAt = Date.now() - 100000; await liveSync(false); o.pareil = W.length;
    liveAt = Date.now() - 241000; await liveSync(false); o.battement = n(); W.length = 0;
    st = null; await liveSync(false); o.fin = [n(), DB.get('users/moi/x/live').v, localStorage.getItem('rl-live')]; o.carte = W.includes('users/moi');
    const up = new Date().toISOString(), vieux = new Date(Date.now() - 20 * 60000).toISOString();
    frData['fb:ami'] = {d: {}, live: {r: 'Vieux', up: vieux}}; frLiveX['fb:ami'] = liveIn({v: {r: 'Jambes', st: up, s: 2, e: 1, n: 4}, up}); o.lu = [frLive('fb:ami').r, frLive('fb:ami').s];
    frLiveX['fb:ami'] = liveIn({v: null, up}); o.fini = frLive('fb:ami'); frData['fb:ami'].live = {r: 'Ancienne version', up}; o.ancien = frLive('fb:ami').r; delete frData['fb:ami']; delete frLiveX['fb:ami']; return o; });
  assert.deepEqual(live, {repos: 0, debut: [1, 1], vite: 0, minute: [1, 1], pareil: 0, battement: 1, fin: [1, null, 'null'], carte: false, lu: ['Jambes', 2], fini: null, ancien: 'Ancienne version'});

  /* 8. Liste de blocage gardée aussi en ligne (les règles refusent tout message d'une personne bloquée) : écrite seulement quand elle change */
  const blk = await page.evaluate(async () => { const o = {}, attends = ms => new Promise(r => setTimeout(r, ms)), n = () => W.filter(p => p === 'blk/moi').length; W.length = 0; FRS().block = []; delete FRS().blkS;
    blkSync(); await attends(1000); o.vide = [n(), DB.has('blk/moi')];
    usrBlock('nuisible', 'Nuisible'); await attends(1100); o.bloque = [n(), DB.get('blk/moi')]; blkSync(); await attends(1000); o.pareil = n();
    usrUnblock('nuisible'); await attends(1100); o.debloque = [n(), DB.get('blk/moi')]; closeAll(); return o; });
  assert.deepEqual(blk, {vide: [0, false], bloque: [1, {u: ['nuisible']}], pareil: 1, debloque: [2, {u: []}]});

  /* 9. Rapports d'erreur automatiques : 20 par jour au plus, sous une empreinte du compte (jamais l'identifiant en clair), sans refus en série */
  const bugs = await page.evaluate(async () => { const jour = Math.floor(Date.now() / 864e5) * 864e5, cle = await uidPrint('moi'), liste = () => [...DB.keys()].filter(k => k.startsWith('bugs/')).sort();
    const un = m => ({m, s: '', l: '1:1', v: '1', w: '', a: 0, p: 'web', ua: 'x', t: 'x'}); clearTimeout(BUG.t); BUG.q.length = 0; liste().forEach(k => DB.delete(k)); localStorage.removeItem('rl-fsd'); S.settings.bugOff = false;
    panne = (op, p) => op === 'set' && p.startsWith('bugs/') && (DB.has(p) || !p.includes('_' + jour + '_')) ? 'permission-denied' : '';
    BUG.q.push(un('a'), un('b'), un('c')); await bugSend(); const ids = liste(), u = DB.get(ids[0]).u;
    clearTimeout(BUG.t); BUG.q.length = 0; localStorage.setItem('rl-fsd', JSON.stringify({bugs: [jour, 19, cle]})); BUG.q.push(un('d'), un('e'), un('f')); await bugSend(); panne = null;
    return {cle, ids, attendu: [0, 1, 2].map(k => 'bugs/' + cle + '_' + jour + '_' + k), u, total: liste().length, reste: JSON.parse(localStorage.getItem('rl-fsd')).bugs[1]}; });
  assert.match(bugs.cle, /^[0-9a-f]{16}$/); assert.ok(!bugs.cle.includes('moi')); assert.deepEqual(bugs.ids, bugs.attendu); assert.equal(bugs.u, 'moi'); assert.equal(bugs.total, 4, 'le 20e du jour part, les suivants non'); assert.equal(bugs.reste, 20);
  assert.deepEqual(errors, []); await browser.close(); console.log('Audit du 25 déc. : code de guilde jamais publié, bloqué muet dans le chat, données des membres filtrées, fiche réécrite seulement si elle change, erreurs en ligne visibles, ligue, pseudo, plan nutrition protégé, séance en direct dans sa petite fiche, liste de blocage en ligne, rapports d’erreur limités par jour');
})().catch(e => { console.error(e); process.exit(1); });
