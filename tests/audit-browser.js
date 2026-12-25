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
    const col = p => { const q = {doc: i => doc(p + '/' + i), where: () => q, limit: () => q, orderBy: () => q, get: async () => { fail('list', p); const docs = kids(p).map(snap); return {docs, size: docs.length, empty: !docs.length, forEach: f => docs.forEach(f)}; }, onSnapshot: () => () => {}}; return q; };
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
    const un = m => ({m, s: '', l: '1:1', v: '1', w: '', a: 0, p: 'web', ua: 'x', t: 'x'}); clearTimeout(BUG.t); BUG.q.length = 0; liste().forEach(k => DB.delete(k)); localStorage.removeItem('rl-fsd'); diagAnswer(true);
    panne = (op, p) => op === 'set' && p.startsWith('bugs/') && (DB.has(p) || !p.includes('_' + jour + '_')) ? 'permission-denied' : '';
    BUG.q.push(un('a'), un('b'), un('c')); await bugSend(); const ids = liste(), u = DB.get(ids[0]).u;
    clearTimeout(BUG.t); BUG.q.length = 0; localStorage.setItem('rl-fsd', JSON.stringify({bugs: [jour, 19, cle]})); BUG.q.push(un('d'), un('e'), un('f')); await bugSend(); panne = null;
    return {cle, ids, attendu: [0, 1, 2].map(k => 'bugs/' + cle + '_' + jour + '_' + k), u, total: liste().length, reste: JSON.parse(localStorage.getItem('rl-fsd')).bugs[1]}; });
  assert.match(bugs.cle, /^[0-9a-f]{16}$/); assert.ok(!bugs.cle.includes('moi')); assert.deepEqual(bugs.ids, bugs.attendu); assert.equal(bugs.u, 'moi'); assert.equal(bugs.total, 4, 'le 20e du jour part, les suivants non'); assert.equal(bugs.reste, 20);
  /* 10. Rapports d'erreur automatiques et statistiques d'usage : rien ne part tant que le joueur n'a pas répondu ; la question est posée une fois, un refus est gardé,
     une fenêtre fermée sans réponse vaut refus, et un réglage touché avant de répondre vaut réponse */
  const diag = await page.evaluate(async () => { const o = {}, un = m => ({m, s: '', l: '1:1', v: '1', w: '', a: 0, p: 'web', ua: 'x', t: 'x'}), nb = () => [...DB.keys()].filter(k => k.startsWith('bugs/')).length, clic = a => document.querySelector(`[data-act="${a}"]`).click();
    window.diagTest = 1; closeAll(); delete S.settings.diag; S.settings.bugOff = false; delete S.settings.useStats; S.settings.hlth = {v: HLTH_V, t: 'x'}; const avant = nb();
    o.sans = [diagSet(), bugAuto(), useAgreed()]; clearTimeout(BUG.t); BUG.q.length = 0; BUG.q.push(un('avant accord')); await bugSend(); o.rien = [nb() - avant, BUG.q.length];
    diagAsk(); o.fenetre = !!document.querySelector('#diagq'); clic('diag-no'); o.non = [S.settings.diag.a, S.settings.bugOff, S.settings.useStats, bugAuto(), !!document.querySelector('#diagq')]; diagAsk(); o.plusDemande = !document.querySelector('#diagq');
    delete S.settings.diag; diagAsk(); clic('diag-yes'); o.oui = [S.settings.diag.a, bugAuto(), useAgreed()]; closeAll();
    delete S.settings.diag; diagAsk(); closeModal(); o.fermee = [diagSet(), S.settings.diag && S.settings.diag.a, bugAuto()];
    delete S.settings.diag; S.settings.bugOff = false; delete S.settings.useStats; const t = document.createElement('input'); t.type = 'checkbox'; t.checked = true; t.dataset.set = 'bugOn'; document.body.appendChild(t); t.dispatchEvent(new Event('input', {bubbles: true})); t.remove();
    o.reglage = [diagSet(), bugAuto(), useAgreed()]; window.diagTest = 0; diagAnswer(true); closeAll(); return o; });
  assert.deepEqual(diag, {sans: [false, false, false], rien: [0, 0], fenetre: true, non: [0, true, false, false, false], plusDemande: true, oui: [1, true, true], fermee: [true, 0, false], reglage: [true, true, false]});

  /* 11. Guildes : une nouvelle guilde est « sur demande » ; un ami invité par le Chef est accepté d'avance ; le Chef d'une guilde ouverte d'avant reçoit la question une seule fois */
  const gop = await page.evaluate(async () => { const o = {}; closeAll(); DB.delete('guilds/CODE42'); S.guild = null; S.settings.gOpAsk = 0; await gldCreate('Les Prudents'); const id = S.guild.id, doc = () => DB.get('guilds/' + id);
    o.cree = [doc().op, S.guild.op, S.settings.gOpAsk]; await gldPreAccept('fb:ami'); o.invite = doc().acc; await gldPreAccept('fb:ami'); o.uneFois = doc().acc.length; await Promise.all([gldPreAccept('fb:b1'), gldPreAccept('fb:b2')]); o.deux = doc().acc.join(); /* deux invitations coup sur coup : les deux restent */
    window.gldOpTest = 1; DB.set('guilds/' + id, {...doc(), op: true}); S.guild.op = true; S.settings.gOpAsk = 0; gldOpAsk(); o.question = !!document.querySelector('#gldop');
    document.querySelector('[data-act="gld-op-yes"]').click(); await new Promise(r => setTimeout(r, 300)); o.passe = [doc().op, S.settings.gOpAsk, !!document.querySelector('#gldop')];
    DB.set('guilds/' + id, {...doc(), op: true}); S.guild.op = true; gldOpAsk(); o.plus = !document.querySelector('#gldop'); window.gldOpTest = 0; closeAll(); return o; });
  assert.deepEqual(gop, {cree: [false, false, 1], invite: ['ami'], uneFois: 1, deux: 'ami,b1,b2', question: true, passe: [false, 1, false], plus: true});
  /* 12. Code d'ami : le code et la fiche du joueur sont écrits ensemble ; préfixe presque plein : 5 chiffres ; un code à 5 chiffres est reconnu partout où on en tape un */
  const code = await page.evaluate(async () => { const o = {}; [...DB.keys()].filter(k => k.startsWith('codes/')).forEach(k => DB.delete(k)); DB.set('users/moi', {name: 'Moi'}); S.settings.name = 'Moi'; W.length = 0;
    const c1 = await fbEnsureCode('moi'); o.c1 = [/^MOI-\d{4}$/.test(c1), (DB.get('codes/' + c1) || {}).uid, DB.get('users/moi').code === c1, DB.get('users/moi').name, W.filter(p => p === 'codes/' + c1 || p === 'users/moi').length];
    W.length = 0; o.deja = [await fbEnsureCode('moi') === c1, W.length];
    const has0 = DB.has.bind(DB); DB.has = k => /^codes\/MOI-\d{4}$/.test(k) || has0(k); DB.set('users/moi', {name: 'Moi'}); const c2 = await fbEnsureCode('moi'); DB.has = has0;
    o.c2 = [/^MOI-\d{5}$/.test(c2), DB.get('users/moi').code === c2, frCodeOf(c2) === c2, frCodeOf('Code ami : ' + c2) === c2, FBCODE.test(c2), frCodeOf('MOI-123456')]; return o; });
  assert.deepEqual(code, {c1: [true, 'moi', true, 'Moi', 2], deja: [true, 0], c2: [true, true, true, true, true, '']});
  /* 13. Ligue : un joueur ne compte qu'une fois par semaine. La fiche témoin est écrite avec le compteur ; sur un autre appareil (même compte), on retrouve
     le même rang sans faire monter le compteur ; la fiche est retenue pour être effacée avec le compte */
  const lg2 = await page.evaluate(async () => { const o = {}, wk = calendarWeekKey(new Date()), lid = wk + '_0'; [...DB.keys()].filter(k => k.startsWith('lg/')).forEach(k => DB.delete(k)); S.settings.lbOn = true;
    DB.set('lg/' + lid, {n: 30}); DB.set('lg/2026-11-02_0/j/moi', {n: 4}); S.lg = {t: 0, wk, best: 0, h: [], j: ['2026-11-02_0']}; W.length = 0; await lgJoin(); await new Promise(r => setTimeout(r, 100));
    o.premier = [DB.get('lg/' + lid).n, (DB.get('lg/' + lid + '/j/moi') || {}).n, S.lg.g, S.lg.gw === wk, S.lg.j, W.filter(p => p.startsWith('lg/')).length]; o.vieille = DB.has('lg/2026-11-02_0/j/moi');
    DB.set('lg/' + lid, {n: 75}); S.lg = {t: 0, wk, best: 0, h: []}; W.length = 0; await lgJoin(); /* autre appareil du même compte : déjà compté */
    o.autre = [DB.get('lg/' + lid).n, S.lg.g, W.filter(p => p.startsWith('lg/')).length]; return o; });
  const wkNow = await page.evaluate(() => calendarWeekKey(new Date()));
  assert.deepEqual(lg2, {premier: [31, 31, 1, true, [wkNow + '_0'], 2], vieille: false, autre: [75, 1, 0]});
  /* 14. Aliments et restos partagés (S7, P7) : cachés pour tous à 2 signalements, tout de suite pour celui qui signale ; l'auteur ne vide plus les signalements
     en réenregistrant les mêmes valeurs ; le même mot cherché deux fois ne relit rien pendant 24 h ; la source d'un resto n'est montrée que si c'est un nom de site */
  const al = await page.evaluate(async () => { const o = {}, lus = []; S.settings.fdOpt = {...(S.settings.fdOpt || {}), share: true}; window.panne = (op, p) => { if (op === 'list') lus.push(p); return null; };
    try { localStorage.removeItem('rl-fdq'); localStorage.removeItem('rl-rsq'); } catch (e) {}
    const F = (rp, by = 'autre', per = {k: 59, p: 10, c: 3.6, f: 0.4}) => ({n: 'Yogourt grec', b: 'Marque', l: '1 portion', g: 175, u: 'g', per, q: ['yogourt'], by, rp, ts: 'x'});
    o.vu = [[], ['a'], ['a', 'b'], ['moi'], ['a', 'moi']].map(rp => !!fdShMap('0055872001234', F(rp))).join();
    /* recherche : une lecture, puis plus aucune pour le même mot, même après un redémarrage (mémoire vidée) */
    DB.set('foods/0055872001234', F([])); DB.set('foods/0055872005678', F(['a', 'b']));
    await fdShSearch('yogourt'); o.trouve = fdShQC.yogourt.map(f => f.code).join(); Object.keys(fdShQC).forEach(w => delete fdShQC[w]); await fdShSearch('yogourt'); o.lectures = lus.filter(p => p === 'foods').length; o.garde = fdShQC.yogourt.length;
    /* je signale : la fiche sort de mes résultats, la mémoire de 24 h est vidée */
    const up0 = firebase.firestore.FieldValue; firebase.firestore.FieldValue = {...up0, arrayUnion: u => ({__au: u})}; const col0 = fbDb().collection('foods').doc('0055872001234');
    await fdShFlag('0055872001234'); firebase.firestore.FieldValue = up0; DB.set('foods/0055872001234', F(['moi'])); await fdShSearch('yogourt'); o.apres = [fdShQC.yogourt.length, lus.filter(p => p === 'foods').length];
    /* l'auteur réenregistre : mêmes valeurs = signalements gardés ; valeurs corrigées = remis à zéro */
    const mine = per => ({code: '0055872009999', n: 'Barre tendre', b: 'Marque', per, srv: [{l: '1 barre', g: 35}]});
    DB.set('foods/0055872009999', {...F(['a'], 'moi', {k: 400, p: 8, c: 60, f: 12}), g: 35}); await fdShPut(mine({k: 400, p: 8, c: 60, f: 12}), '1 barre'); o.memes = DB.get('foods/0055872009999').rp.join();
    await fdShPut(mine({k: 450, p: 8, c: 60, f: 12}), '1 barre'); o.corrige = DB.get('foods/0055872009999').rp.length;
    /* restos : seuil, mémoire de 24 h, source ramenée à un nom de site, chiffres d'un autre joueur ramenés à des nombres */
    const R = (id, rp, s, per = {k: 730, p: 20, c: 80, f: 30}) => DB.set('resto/' + id, {n: 'Poutine ' + id, ch: 'mcd', s, per, q: ['poutine'], by: 'autre', rp, ts: 'x'});
    R('a', [], 'mcdonalds.com'); R('b', ['x'], 'Va voir www.exemple.com/arnaque'); R('c', ['x', 'y'], 'mcdonalds.com'); R('d', ['moi'], 'mcdonalds.com'); R('e', [], 'texte libre', {k: 500, p: 'beaucoup', c: -3, f: 9});
    const rows = await restoShFor('poutine'); o.restos = rows.map(r => r[8] + ':' + r[7] + ':' + [r[4], r[5], r[6]].join('/')).join(' ');
    Object.keys(restoShC).forEach(w => delete restoShC[w]); await restoShFor('poutine'); o.restoLu = lus.filter(p => p === 'resto').length;
    window.panne = null; return o; });
  assert.deepEqual(al, {vu: 'true,true,false,false,false', trouve: '0055872001234', lectures: 1, garde: 1, apres: [0, 2], memes: 'a', corrige: 0,
    restos: 'a:mcdonalds.com:20/80/30 b::20/80/30 e::0/0/9', restoLu: 1});
  assert.deepEqual(errors, []); await browser.close(); console.log('Audit du 25 déc. : code de guilde jamais publié, bloqué muet dans le chat, données des membres filtrées, fiche réécrite seulement si elle change, erreurs en ligne visibles, ligue, pseudo, plan nutrition protégé, séance en direct dans sa petite fiche, liste de blocage en ligne, rapports d’erreur limités par jour, accord pour les rapports et les statistiques, guildes sur demande, code d’ami en une écriture, ligue comptée une fois, aliments partagés (2 signalements, mémoire de 24 h)');
})().catch(e => { console.error(e); process.exit(1); });
