/* 12.150.0 : un joueur crée un exercice, l'IA le vérifie, un autre joueur le trouve avec image, muscles et consignes (fausse base, fausse IA) */
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const url = process.argv[2] || 'http://localhost:8770/', shots = process.argv[3];
(async () => {
  const b = await chromium.launch(), errs = [];
  const DB = {exos: {}, exoimg: {}, xrep: {}}; /* base partagée entre les deux joueurs */
  async function player(uid, locale) {
    const c = await b.newContext({viewport: {width: 412, height: 900}, serviceWorkers: 'block', locale}), p = await c.newPage(); p.on('pageerror', e => errs.push(uid + ' ' + e));
    await p.route(/^https:/, r => r.abort()); await p.exposeFunction('dbGet', (col, id) => DB[col][id] || null); await p.exposeFunction('dbSet', (col, id, v) => { if (v) DB[col][id] = v; else delete DB[col][id]; });
    await p.exposeFunction('dbFind', (t, n) => Object.entries(DB.exos).filter(([, v]) => v.q.includes(t)).slice(0, n));
    await p.goto(url); await p.waitForFunction(() => typeof xsOpen === 'function' && typeof openPicker === 'function' && LIB.length > 1000);
    await p.evaluate(uid => {
      document.querySelectorAll('body > *').forEach(x => { if (getComputedStyle(x).position === 'fixed' && x.offsetHeight > 600) x.remove(); });
      window.reads = 0; window.ai = []; window.AI = {};
      window.firebase = {firestore: Object.assign(() => window.DBX, {FieldValue: {serverTimestamp: () => 'ts', arrayUnion: u => ({u})}}), auth: () => ({currentUser: {uid}})}; fbSignIn = async () => ({uid});
      const ref = (col, id) => ({col, id, get: async () => { window.reads++; const v = await dbGet(col, id); return {exists: !!v, data: () => v}; }, delete: async () => dbSet(col, id, null), update: async o => { const v = await dbGet(col, id); v.rp.push(o.rp.u); await dbSet(col, id, v); }});
      window.DBX = ({collection: col => ({doc: id => ref(col, id), where: (f, op, t) => ({limit: n => ({get: async () => { const L = await dbFind(t, n); window.reads += Math.max(1, L.length); return {docs: L.map(([id, v]) => ({id, data: () => v}))}; }})})}), batch: () => { const W = []; return {set: (r, v) => W.push([r, v]), update: (r, v) => W.push([r, v, 1]), commit: async () => { for (const [r, v, m] of W) await dbSet(r.col, r.id, {...(m ? await dbGet(r.col, r.id) : {}), ...JSON.parse(JSON.stringify(v))}); }}; }});
      localStorage.setItem('rl-gem', JSON.stringify({k: 'x'})); gemAsk = async (p, o) => { window.ai.push({p, imgs: (o.imgs || []).length}); await new Promise(r => setTimeout(r, 60)); if (window.AI.err) throw gemErr('quota'); return JSON.stringify(/modères/.test(p) ? window.AI.check : window.AI.fill); };
      wgFind = async () => null; S.settings.ugcOk = '2026-12-16'; S.settings.aiOk = 1; S.settings.xsSh = true; /* IA 18+ confirmée ; partage choisi avant (décoché de base depuis 2026-12-23) */ /* 12.171.0 : règles de la communauté déjà acceptées */
    }, uid); return p;
  }
  const fill = {reel: true, nom_fr: 'Développé Zercher Penché', nom_en: 'Leaning Zercher Press', principal: ['delts', 'nimporte'], secondaires: ['triceps', 'delts'], materiel: 'barbell', consignes_fr: ['Cale la barre.', 'Pousse.', 'Redescends.'], consignes_en: ['Set the bar.', 'Press.', 'Lower.']};
  const check = {ok: true, photo_ok: true, muscles_ok: true, nom_fr: fill.nom_fr, nom_en: fill.nom_en, consignes_fr: fill.consignes_fr, consignes_en: fill.consignes_en};
  const A = await player('alice123', 'fr-CA');
  /* Création par le vrai sélecteur */
  await A.evaluate(([fill, check]) => { AI.fill = fill; AI.check = check; window.got = null; openPicker({title: 'x', cb: p => { window.got = p; }}); }, [fill, check]);
  await A.fill('#pkq', 'developpe zercher penche'); await A.waitForTimeout(600); await A.click('#pkres .pkrow:last-child');
  await A.waitForFunction(() => document.querySelector('#xsde') && /Cale la barre/.test(document.querySelector('#xsde').value));
  assert.deepEqual(await A.evaluate(() => [xsX.p, xsX.s, xsX.eq]), [['delts'], ['triceps'], 'barbell'], 'muscle inconnu refusé');
  await A.waitForTimeout(150); assert.match(await A.textContent('#xsb'), /Aucune image libre/);
  /* Photo avec un redessin */
  await A.evaluate(() => { const c = document.createElement('canvas'); c.width = 900; c.height = 700; const g = c.getContext('2d'); for (let i = 0; i < 4000; i++) { g.fillStyle = `hsl(${i % 360} 70% 50%)`; g.fillRect(Math.random() * 900, Math.random() * 700, 30, 30); } xsX.img = {t: 'own', d: c.toDataURL('image/jpeg', .9)}; xsDraw(); });
  if (shots) { await A.waitForTimeout(200); await A.screenshot({path: shots + '/creer1.png'}); await A.evaluate(() => { const s = document.querySelector('#xsb'); s.scrollTop = 9999; let e = s; while (e) { e.scrollTop = 99999; e = e.parentElement; } }); await A.waitForTimeout(200); await A.screenshot({path: shots + '/creer2.png'}); }
  await A.click('[data-act="xs-save"]'); await A.waitForFunction(() => (xsFind('developpe zercher penche') || {}).sh === 1);
  assert.equal(await A.evaluate(() => window.got.name), 'developpe zercher penche'); assert.equal(await A.evaluate(() => window.ai[window.ai.length - 1].imgs), 1, 'la photo est vérifiée');
  const id = 'm_leaning-zercher-press', d = DB.exos[id]; assert.ok(d, Object.keys(DB.exos).join()); assert.ok(d.im && d.t.length <= 7000 && d.t.startsWith('data:image/jpeg')); assert.ok(DB.exoimg[id].d.length <= 110000); assert.ok(d.q.length <= 80);
  assert.equal(d.by, 'alice123'); assert.deepEqual(d.rp, []);
  assert.deepEqual(await A.evaluate(() => { const L = libEntry('developpe zercher penche'); return [L.p, L.s, deltHeads('developpe zercher penche', L)]; }), [['delts'], ['triceps'], ['front', 'side']]);
  /* Un autre joueur, en anglais, le trouve */
  const B = await player('bob456', 'en-CA'); await B.evaluate(() => { S.settings.lang = 'en'; window.got = null; openPicker({title: 'x', cb: p => { window.got = p; }}); });
  await B.fill('#pkq', 'zercher press'); await B.waitForSelector('#pkres .xsbox .pkrow'); const r0 = await B.evaluate(() => window.reads); assert.ok(r0 <= 2, 'peu de lectures : ' + r0);
  assert.match(await B.textContent('#pkres .xsbox'), /Zercher/); if (shots) await B.screenshot({path: shots + '/trouver.png'});
  await B.click('#pkres .xsbox .pkrow'); await B.waitForFunction(() => window.got && exMediaImg(window.got.name).startsWith('data:image'));
  const name = await B.evaluate(() => window.got.name); const s = await B.evaluate(n => { const c = xsFind(n), L = libEntry(n); openExo(n); return {sh: c.sh, p: L.p, steps: T(L.fr, L.en).length, up: phIds().some(x => /^xs_/.test(x))}; }, name);
  assert.deepEqual(s, {sh: 2, p: ['delts'], steps: 3, up: false}); if (shots) { await B.waitForTimeout(300); await B.screenshot({path: shots + '/fiche.png'}); }
  /* Signalement : caché pour les autres */
  await B.evaluate(([n, id]) => { closeAll(); mdrReport(id, n); mdrR.k = 'nude'; return mdrSend(); }, [name, id]); assert.equal(DB.exos[id].hd, true); assert.equal(DB.xrep[id + '_bob456'].why, 'nude'); assert.equal(await B.evaluate(n => exMediaImg(n), name), '');
  const C = await player('carl789', 'fr-CA'); assert.deepEqual(await C.evaluate(() => xsSearch('m', 'zercher', null)), []);
  /* Photo refusée, IA en panne : rien n'est publié */
  const n0 = Object.keys(DB.exos).length;
  const bad = await C.evaluate(async check => { const img = document.createElement('canvas'); img.width = img.height = 50; const put = async n => { xsPut({name: n, p: ['quads'], s: [], eq: 'band', en: n, df: 'Fais le.', de: 'Do it.'}); await exmPut(norm(n), img.toDataURL('image/jpeg')); };
    await put('Truc un'); AI.check = {...check, photo_ok: false, raison_fr: 'photo hors sujet'}; await xsPublish('Truc un'); await put('Truc deux'); AI.err = 1; await xsPublish('Truc deux'); AI.err = 0;
    xsPut({name: 'Sans image', p: ['quads'], s: [], df: 'x', de: 'x'}); await xsPublish('Sans image'); return S.custom.map(c => [c.name, c.sh, c.pend, c.no]); }, check);
  assert.equal(Object.keys(DB.exos).length, n0); assert.match(bad[0][3], /hors sujet/); assert.equal(bad[1][2], 1, 'nouvel essai plus tard'); assert.match(bad[2][3], /image/);
  /* Étirement : créé, partagé avec une image de la bibliothèque, trouvé dans le sélecteur d'étirements */
  await C.evaluate(async () => { AI.check = {ok: true, photo_ok: true, muscles_ok: true, nom_fr: 'Étirement du papillon lent', nom_en: 'Slow Butterfly Hold', consignes_fr: ['Assis, pieds joints.'], consignes_en: ['Sit, feet together.']}; xsPut({name: 'Papillon lent', st: 1, p: ['adductors'], s: [], eq: 'stretch', en: 'Slow Butterfly Hold', df: 'Assis, pieds joints.', de: 'Sit, feet together.', li: Object.keys(RD).find(k => LIBMAP[k])}); await xsPublish('Papillon lent'); });
  assert.ok(DB.exos['s_slow-butterfly-hold'] && !DB.exoimg['s_slow-butterfly-hold']);
  await A.evaluate(() => { closeAll(); openStEdit(null); onClickAct({target: document.querySelector('[data-act="st-add"]'), preventDefault() {}, stopPropagation() {}}); }); await A.waitForSelector('#pkres .xsbox .pkrow'); assert.match(await A.textContent('#pkres .xsbox'), /papillon/);
  await A.click('#pkres .xsbox .pkrow'); await A.waitForFunction(() => stDraft && stDraft.items.length === 1); assert.ok(await A.evaluate(() => !!stItImg(stDraft.items[0]) && stHowHtml({it: stDraft.items[0], L: stLib(stDraft.items[0])}).includes('pieds joints')));
  await A.evaluate(() => { closeAll(); openStEdit(null); }); await A.click('[data-act="st-custom"]'); await A.waitForSelector('#xsd, #xsb'); assert.match(await A.textContent('.sheet:last-of-type, #xsd'), /étirement/i);
  /* Ne plus partager : fiche effacée, exercice gardé */
  await C.evaluate(() => { askConfirm = async () => true; return xsUnshare('Papillon lent'); }); assert.ok(!DB.exos['s_slow-butterfly-hold']); assert.ok(await C.evaluate(() => !!xsFind('Papillon lent') && !xsFind('Papillon lent').sh));
  /* Contenu piégé de la base : rien n'est exécuté */
  const ev = await A.evaluate(() => [xsMap('m_x', {n: '<img src=x onerror=1>', p: ['quads'], t: 'data:image/svg+xml;base64,AAAA', w: 'javascript:alert(1)', rp: []}), xsThumb({t: '', li: '', wg: 'https://wger.de/"onerror="x'})]); assert.equal(ev[0], null); assert.doesNotMatch(ev[1], /"onerror="/);
  /* Muscles de la bibliothèque : plus d'erreurs de récupération */
  const mus = await A.evaluate(() => ['Lever Leg Extension', 'Lever Seated Fly', 'Cable Seated Row', 'Lever Shoulder Press', 'Sled 45° Leg Press (Side POV)', 'Front Plank', 'Farmers Walk', 'Cable Lateral Raise'].map(n => { const L = LIBMAP[LIBBYNAME[norm(n)]]; return L.p.join() + '<' + L.s.join(); }));
  assert.deepEqual(mus, ['quads<', 'pectorals<delts', 'upper back<lats,biceps,delts,forearms', 'delts<triceps', 'quads<glutes,adductors', 'abs<glutes', 'forearms<traps,abs', 'delts<traps']);
  assert.ok(await A.evaluate(() => LIB.every(L => /^cardio/.test(L.p[0]) || L.p.concat(L.s).every(m => MUS_LIST.includes(m) || /serratus|levator|cardio/.test(m)))), 'aucun muscle inconnu');
  assert.deepEqual(errs, []); console.log('exos-share OK'); await b.close();
})().catch(e => { console.error(e); process.exit(1); });
