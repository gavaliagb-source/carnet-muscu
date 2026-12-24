const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {APP_VERSION} = require('../runelift-config');

/* 12.288.0 : ce qui ne doit JAMAIS arriver à un carnet. Carnet illisible (jamais écrasé, revient tout seul), fichier de sauvegarde vide ou étranger
   refusé, import de Hevy et de Strong sans charge arrondie ni faux repos, sauvegardes Google Drive et GitHub (anciens comptes).
   Usage : node tests/sauvegarde-browser.js http://localhost:8770/ */
const BASE = process.argv[2] || 'http://localhost:8770/', KEY = 'carnet-muscu-v1';
const H = (id, d) => ({id, date: `2026-12-${d}T18:00:00.000Z`, routineName: 'Jour A', duration: 40, exercises: [{name: 'Squat (Barre)', sets: [{w: 100, r: 5, done: true}]}]});
const carnet = () => ({settings: {onboarded: true, game: true, lang: 'fr', unit: 'kg', seenVer: APP_VERSION, newsDay: '2099-01-01', obAsk: true, tour: {main: 1, wo: 1}, name: 'Test', sfx: false}, routines: [{id: 'r1', name: 'Jour A', exercises: [{name: 'Squat (Barre)', sets: 3, reps: '5'}]}], history: [H('h1', '01'), H('h2', '03')]});

(async () => {
  const browser = await chromium.launch(), ctx = await browser.newContext({viewport: {width: 390, height: 844}, locale: 'fr-CA', reducedMotion: 'reduce'}), page = await ctx.newPage(), errors = [];
  page.on('pageerror', e => errors.push(e.message)); await page.route(/^https:\/\//, r => r.abort());
  const open = async () => { await page.goto(BASE); await page.waitForFunction(() => typeof render === 'function' && window.rlBoot); };
  const put = txt => page.evaluate(([k, t]) => { saveLocalNow = () => {}; saveLocal = () => {}; localStorage.clear(); localStorage.setItem(k, t); }, [KEY, txt]);
  await open();

  /* 1. Carnet abîmé : mis de côté, jamais écrasé */
  const abime = JSON.stringify(carnet()).slice(0, -40); await put(abime); await open();
  assert.equal(await page.evaluate(k => localStorage.getItem(k + '-secours'), KEY), abime, 'le carnet illisible est gardé tel quel');
  assert.equal(await page.evaluate(() => !!document.getElementById('ob')), false, 'pas d’accueil de nouveau joueur');
  await page.waitForFunction(() => modals.length && /pas pu s’ouvrir/.test(modals.at(-1).textContent), null, {timeout: 5000});
  await page.evaluate(() => { closeAll(); S.history.push({id: 'h9', date: '2026-12-09T18:00:00.000Z', routineName: 'Entre-temps', duration: 10, exercises: [{name: 'Pompes', sets: [{w: '', r: 10}]}]}); save(); saveLocalNow(); });
  await open(); assert.equal(await page.evaluate(k => localStorage.getItem(k + '-secours'), KEY), abime, 'toujours gardé au redémarrage suivant');
  /* une mise à jour sait enfin le lire : tout revient, avec la séance faite entre-temps */
  await page.evaluate(([k, t]) => localStorage.setItem(k + '-secours', t), [KEY, JSON.stringify(carnet())]); await open();
  assert.deepEqual(await page.evaluate(k => [S.history.map(h => h.id), S.routines.map(r => r.name), localStorage.getItem(k + '-secours'), loadErr], KEY), [['h1', 'h2', 'h9'], ['Jour A'], null, null]);
  /* carnet déjà restauré et plus complet : c'est lui qui reste */
  await page.evaluate(([k, t]) => { S.routines[0].name = 'Changé après'; saveLocalNow(); localStorage.setItem(k + '-secours', t); }, [KEY, JSON.stringify({...carnet(), history: [H('vieux', '02')]})]); await open();
  assert.deepEqual(await page.evaluate(() => [S.history.map(h => h.id), S.routines[0].name]), [['h1', 'vieux', 'h2', 'h9'], 'Changé après']);

  /* seulement des réglages (rien à perdre) : aucune alerte */
  await put(JSON.stringify({settings: {onboarded: true}})); await open(); assert.deepEqual(await page.evaluate(k => [loadErr, localStorage.getItem(k + '-secours')], KEY), [null, null]);

  /* 2. Fichier vide ou étranger : refusé, rien ne bouge */
  await put(JSON.stringify(carnet())); await open();
  for (const bad of [{}, null, {error: 'x'}, {history: []}, {routines: 'x', history: 'y'}]) assert.match(await page.evaluate(d => { try { restoreAll(d); return 'accepté'; } catch (e) { return e.message; } }, bad), /vide ou endommagée/);
  await page.evaluate(() => { window._gdData = {error: {code: 500}}; window._cloudData = {}; for (const a of ['gd-restore-ok', 'cloud-restore-ok']) { const b = document.createElement('button'); b.dataset.act = a; document.getElementById('app').appendChild(b); b.click(); b.remove(); } });
  assert.deepEqual(await page.evaluate(() => S.history.map(h => h.id)), ['h1', 'h2']);

  /* 3. Imports : Hevy (kg vers kg jamais arrondi, superset, échauffement, cardio), Strong (minuteurs de repos et notes ignorés) */
  const imp = (name, txt) => page.evaluate(async ([name, txt]) => { const n = S.history.length; importFile(new File([txt], name)); for (let i = 0; i < 40 && S.history.length === n; i++) await new Promise(r => setTimeout(r, 25)); closeAll(); return S.history.slice().filter(h => !/^h\d$/.test(h.id)); }, [name, txt]);
  const hevy = await imp('hevy.csv', 'title,start_time,end_time,description,exercise_title,superset_id,exercise_notes,set_index,set_type,weight_kg,reps,distance_km,duration_seconds,rpe\n'
    + '"Haut","12 août 2026, 18:05","12 août 2026, 19:00","","Élévation latérale",0,"Coude haut",0,"warmup",6.25,15,,,\n"Haut","12 août 2026, 18:05","12 août 2026, 19:00","","Élévation latérale",0,"",1,"normal",11.25,12,,,\n"Haut","12 août 2026, 18:05","12 août 2026, 19:00","","Planche",0,"",0,"failure",,,,45,\n');
  assert.equal(hevy.length, 1); assert.equal(new Date(hevy[0].date).getMonth(), 7); assert.equal(hevy[0].duration, 55);
  assert.deepEqual(hevy[0].exercises.map(e => e.sets), [[{w: 6.25, r: 15, t: 'W'}, {w: 11.25, r: 12}], [{w: '', r: 45, u: 's', t: 'F'}]]); assert.equal(hevy[0].exercises[0].note, 'Coude haut');
  const all = await imp('strong.csv', 'Date,Workout Name,Duration,Exercise Name,Set Order,Weight,Reps,Distance,Seconds,Notes,Workout Notes,RPE\n'
    + '"2026-07-02 07:30:00","Legs","1h 5m","Squat (Barbell)",1,102.5,5,0,0,"","",8\n"2026-07-02 07:30:00","Legs","1h 5m","Squat (Barbell)",Rest Timer,,,,180,"","",\n"2026-07-02 07:30:00","Legs","1h 5m","Squat (Barbell)",Note,,,,,"lourd","",\n"2026-07-02 07:30:00","Legs","1h 5m","Squat (Barbell)",W,60,5,0,0,"","",\n');
  const strong = all.find(h => h.routineName === 'Legs'); assert.equal(strong.duration, 65); assert.deepEqual(strong.exercises[0].sets, [{w: 102.5, r: 5, rpe: 8}, {w: 60, r: 5, t: 'W'}]);
  assert.equal((await imp('strong.csv', 'Date,Workout Name,Exercise Name,Reps\n"2026-07-02 07:30:00","Legs","Squat (Barbell)",5\n')).length, 2, 'pas de doublon');
  await page.evaluate(() => importFile(new File(['pas un carnet'], 'photo.json'))); await page.waitForTimeout(150); assert.equal(await page.evaluate(() => S.history.length), 4);

  /* 4. Anciennes sauvegardes : Google Drive et GitHub, avec un faux serveur */
  const old = await page.evaluate(async () => {
    const files = {}, gist = {}, real = window.fetch, J = (o, s = 200) => new Response(JSON.stringify(o), {status: s}); let n = 0;
    window.fetch = async (u, o = {}) => { u = String(u);
      if (u.includes('googleapis.com')) { const id = (u.match(/files\/(f\d+)/) || [])[1];
        if (u.includes('/oauth2/')) return J({email: 'x@y.z'});
        if (o.method === 'PATCH') { files[id].body = o.body; return J({}); }
        if (o.method === 'POST') { const m = JSON.parse(await o.body.get('metadata').text()), k = 'f' + ++n; files[k] = {name: m.name, body: await o.body.get('file').text()}; return J({id: k}); }
        if (id) return new Response(files[id].body); const q = decodeURIComponent(u).match(/name='([^']+)'/)[1]; return J({files: Object.entries(files).filter(([, f]) => f.name === q).map(([k]) => ({id: k, modifiedTime: '2026-12-01T00:00:00Z'}))}); }
      if (u.includes('api.github.com')) { if (u.endsWith('/user')) return J({login: 'moi'}); if (o.method === 'POST' || o.method === 'PATCH') { Object.assign(gist, JSON.parse(o.body).files); return J({id: 'g1'}); } if (u.includes('/gists/g1')) return J({id: 'g1', files: gist}); return J(gist.x ? [{id: 'g1', files: gist}] : []); }
      return real(u, o); };
    localStorage.setItem(GDKEY, JSON.stringify({v: 'jeton', exp: Date.now() + 36e5, sc: GSCOPE}));
    const out = {}; S.photos = [{id: 'p1', d: '2026-12-01'}]; await phPut('p1', 'data:image/jpeg;base64,AAAA');
    S.gd = {on: true}; await gdSync(true); out.drive = [S.gd.err, S.gd.pending, Object.values(files).map(f => f.name).sort()];
    const want = S.history.map(h => h.id); S.history = []; S.routines = []; await phDel('p1'); delete phCache.p1;
    askConfirm = async () => true; await gdRestore(); await new Promise(r => setTimeout(r, 700)); out.back = [S.history.map(h => h.id).join() === want.join(), S.routines.length, await phGet('p1')];
    files.f1.body = '{"error":"panne"}'; await gdRestore(); out.panne = S.history.length;
    localStorage.setItem(TKEY, 'jeton'); S.cloud = {gist: 'g1', file: 'carnet-muscu-moi.json'}; await cloudPush(true); out.git = [S.cloud.err || '', Object.keys(gist)];
    S.history = []; cloudRestoreData(await cloudFetch()); out.gitBack = S.history.length; window.fetch = real; return out;
  });
  assert.deepEqual(old, {drive: ['', false, ['carnet-muscu-photos.json', 'carnet-muscu.json']], back: [true, 1, 'data:image/jpeg;base64,AAAA'], panne: 4, git: ['', ['carnet-muscu-moi.json']], gitBack: 4});

  /* 5. Tout effacer : les photos aussi */
  assert.equal(await page.evaluate(async () => { const b = document.createElement('button'); b.dataset.act = 'reset-go'; document.getElementById('app').appendChild(b); b.click(); await new Promise(r => setTimeout(r, 300)); return (await phGet('p1')) || 'effacée'; }), 'effacée');
  assert.deepEqual(errors, []); await browser.close();
  console.log('Sauvegarde : carnet illisible gardé et récupéré, fichiers abîmés refusés, imports Hevy et Strong exacts, Drive et GitHub aller-retour, tout effacer');
})().catch(e => { console.error(e); process.exit(1); });
