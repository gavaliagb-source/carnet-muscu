const assert = require('node:assert/strict');
const {chromium} = require('playwright');
/* 12.171.0 : exigences Google Play : signaler une réponse de l'IA, signaler un message du chat de guilde,
   règles de la communauté acceptées une fois (16 ans et plus), avertissement santé une fois.
   Usage : node tests/playstore-browser.js http://localhost:8770/ */
const BASE = process.argv[2] || 'http://localhost:8770/';
(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({viewport: {width: 390, height: 844}, hasTouch: true, isMobile: true, locale: 'fr-CA', serviceWorkers: 'block'});
  const page = await ctx.newPage(); page.setDefaultTimeout(7000); const errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.route(/^https:\/\//, r => r.abort());
  await page.addInitScript(() => { if (!localStorage.getItem('carnet-muscu-v1')) localStorage.setItem('carnet-muscu-v1', JSON.stringify({settings: {onboarded: true, aiOk: 1, lang: 'fr', unit: 'lb', newsDay: '2099-01-01', obAsk: true, tour: {main: 1, wo: 1}}})); });
  await page.goto(BASE); await page.waitForFunction(() => typeof ugcGate === 'function' && typeof coachS === 'object'); await page.evaluate(() => { S.settings.aiOk = 1; }); /* IA 18+ déjà confirmée */
  await page.evaluate(() => { try { obClose(); } catch (e) {} closeAll(); });

  /* 1. Coach : « Signaler » sous une réponse de l'IA, pas sous un message local */
  await page.evaluate(() => { coachS.msgs = [{r: 'u', t: 'Combien de protéines ?'}, {r: 'a', t: 'Environ 1,6 g par kilo.'}, {r: 'a', t: 'Note locale', loc: 1}]; setRoot('coach'); render(); });
  assert.equal(await page.locator('.cbrep').count(), 1, 'un seul bouton Signaler');
  await page.evaluate(() => document.querySelector('.cbrep').click());
  await page.waitForSelector('#airep'); assert.match(await page.locator('#airep').textContent(), /Conseil dangereux[\s\S]*Faux ou inventé[\s\S]*Choquant/);
  await page.evaluate(() => document.querySelector('#airep [data-k="ia_faux"]').click());
  await page.waitForSelector('#airep2'); /* pas connecté : courriel prérempli */
  const href = await page.locator('#airep2 a').getAttribute('href'); assert.match(href, /^mailto:runelift\.app@gmail\.com\?/); assert.match(decodeURIComponent(href), /Combien de protéines[\s\S]*1,6 g/);
  await page.evaluate(() => closeAll()); await page.evaluate(() => render());
  assert.match(await page.locator('.cbrep').textContent(), /Signalé/); assert.equal(await page.locator('.cbrep').isDisabled(), true);
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('rl-coach')).msgs[1].rep), 1, 'gardé après fermeture');

  /* 2. Règles de la communauté : refus, puis acceptation une seule fois */
  let p = page.evaluate(() => ugcGate()); await page.waitForSelector('#ugcr'); assert.match(await page.locator('#ugcr').textContent(), /harcèlement[\s\S]*16 ans/);
  await page.evaluate(() => document.querySelector('[data-act="ugc-no"]').click()); assert.equal(await p, false); assert.equal(await page.evaluate(() => !!S.settings.ugcOk), false);
  p = page.evaluate(() => ugcGate()); await page.waitForSelector('#ugcr'); await page.evaluate(() => document.querySelector('[data-act="ugc-ok"]').click()); assert.equal(await p, true);
  assert.equal(await page.evaluate(() => ugcGate()), true, 'pas redemandé'); assert.equal(await page.locator('#ugcr').count(), 0);
  /* moins de 16 ans : refusé sans fenêtre */
  assert.equal(await page.evaluate(() => { const o = S.settings.ugcOk; delete S.settings.ugcOk; const d = new Date(); S.settings.dob = (d.getFullYear() - 14) + '-01-01'; return ugcGate().then(r => { S.settings.ugcOk = o; delete S.settings.dob; return r; }); }), false);
  assert.equal(await page.locator('#ugcr').count(), 0);
  /* dans Réglages, Confidentialité */
  await page.evaluate(() => { closeAll(); setRoot('settings'); go('set', {s: 'data'}); });
  await page.evaluate(() => { const b = document.querySelector('[data-act="ugc-rules"]'); if (b) b.click(); });
  if (await page.locator('[data-act="ugc-rules"]').count()) await page.waitForSelector('#ugcr2');
  else assert.match(await page.evaluate(() => setData()), /ugc-rules/);

  /* 3. Chat de guilde : l'avatar propose de signaler, avec les derniers messages du membre */
  await page.evaluate(() => { closeAll(); S.guild = {id: 'g1', me: 'meuid000001', owner: 'meuid000001', mem: [{uid: 'meuid000001', n: 'Moi', cm: []}, {uid: 'otheruid0001', n: 'Bob', cm: [{t: new Date().toISOString(), x: 'salut la guilde'}]}]}; });
  const last = await page.evaluate(() => gcLastOf('otheruid0001')); assert.match(last, /salut la guilde/);
  await page.evaluate(() => { const b = document.createElement('button'); b.dataset.act = 'gc-who'; b.dataset.u = 'otheruid0001'; b.dataset.n = 'Bob'; document.body.appendChild(b); b.click(); b.remove(); });
  const rep = page.locator('.modal:last-child [data-act="usr-rep"]'); assert.equal(await rep.getAttribute('data-x'), 'chat'); assert.match(await rep.getAttribute('data-t'), /salut la guilde/);
  assert.equal(await page.locator('.modal:last-child [data-act="gc-mute"]').count(), 1, 'Masquer reste');
  await page.evaluate(() => closeAll());

  /* 4. Avertissement santé (audit du 2026-12-25) : accepté seulement par son bouton, version et date gardées ; fermer autrement ne compte pas, il revient */
  await page.evaluate(() => { try { obClose(); } catch (e) {} closeAll(); window.hlthTest = 1; S.settings.onboarded = true; S.settings.hlthOk = 1; delete S.settings.hlth; delete S.settings.cgu; S.active = null; hlthNote(); });
  await page.waitForSelector('#hlth'); const hl = await page.locator('#hlth').textContent(); assert.match(hl, /pas un service médical/); assert.match(hl, /médecin/); assert.match(hl, /911/); assert.match(hl, /moins de 18 ans/); assert.match(hl, /conditions d’utilisation/);
  await page.evaluate(() => closeAll()); assert.equal(await page.evaluate(() => hlthDone()), false, 'fermer ne vaut pas acceptation'); await page.waitForSelector('#hlth', {timeout: 5000});
  await page.evaluate(() => document.querySelector('[data-act="hlth-ok"]').click());
  assert.deepEqual(await page.evaluate(() => [S.settings.hlth.v, /^20\d\d-/.test(S.settings.hlth.t), S.settings.cgu.v, 'hlthOk' in S.settings]), [2, true, '2026-12-25', false]);
  await page.evaluate(() => hlthNote()); await page.waitForTimeout(1800); assert.equal(await page.locator('#hlth').count(), 0, 'pas deux fois');
  await page.evaluate(() => fakeAct('hlth-show', {})); assert.match(await page.locator('#hlthv').textContent(), /pas un service médical/); await page.evaluate(() => closeAll());

  /* 5. 12.174.0 : clé Gemini plus simple : 5 demandes partagées, rappel à 3, bouton Coller, enregistrement tout seul, clé trouvée au retour */
  const KEY = 'AIzaSyTEST_' + 'x'.repeat(28);
  await page.evaluate(k => { closeAll(); localStorage.removeItem('rl-gem'); localStorage.removeItem('rl-gemrm'); localStorage.removeItem('rl-gemsh'); delete S.aiq; window.__clip = ''; navigator.clipboard.readText = async () => window.__clip; gemModels = async key => { window.__tested = key; return ['gemini-flash-latest']; }; }, KEY);
  assert.equal(await page.evaluate(() => [GEM_SH_MAX, gemShLeft()].join()), '5,5');
  await page.evaluate(() => { coachS.msgs = [{r: 'u', t: 'a'}, {r: 'a', t: 'b'}]; setRoot('coach'); render(); });
  assert.equal(await page.locator('.gemrm').count(), 0, 'pas de rappel à 5');
  await page.evaluate(() => { gemShPut({...gemShSt(), n: 2}); render(); });
  assert.match(await page.locator('.gemrm').textContent(), /Plus que 3 demande/);
  await page.evaluate(() => document.querySelector('[data-act="gem-rm-x"]').click()); assert.equal(await page.locator('.gemrm').count(), 0, 'fermé pour la journée');
  await page.evaluate(() => gemSetup()); await page.waitForSelector('#gemset'); assert.match(await page.locator('#gemset').textContent(), /18 ans[\s\S]*Create API key/);
  await page.evaluate(() => document.querySelector('[data-act="gem-paste"]').click());
  await page.waitForFunction(() => /Aucune clé/.test(document.getElementById('gemst').textContent));
  await page.evaluate(k => { window.__clip = 'ma clé : ' + k; document.querySelector('[data-act="gem-paste"]').click(); }, KEY);
  await page.waitForFunction(() => !!localStorage.getItem('rl-gem')); assert.equal(await page.evaluate(() => [window.__tested, JSON.parse(localStorage.getItem('rl-gem')).k, !!document.getElementById('gemset')].join()), `${KEY},${KEY},false`);
  /* collée à la main : enregistrée sans toucher de bouton */
  await page.evaluate(() => { localStorage.removeItem('rl-gem'); window.__tested = ''; gemSetup(); }); await page.waitForSelector('#gemk');
  await page.fill('#gemk', KEY); await page.waitForFunction(() => !!localStorage.getItem('rl-gem'));
  /* retour d'AI Studio avec la clé copiée */
  await page.evaluate(k => { localStorage.removeItem('rl-gem'); gemSetup(); window.__clip = k; const a = document.querySelector('[data-act="gem-aistudio"]'); a.removeAttribute('href'); a.click(); document.dispatchEvent(new Event('visibilitychange')); }, KEY);
  await page.waitForSelector('.modal:last-child .sheet >> text=Clé Gemini trouvée'); await page.evaluate(() => { const b = [...document.querySelectorAll('.modal:last-child button')].find(x => /Utiliser cette clé/.test(x.textContent)); b.click(); });
  await page.waitForFunction(() => !!localStorage.getItem('rl-gem'));
  await page.evaluate(() => { closeAll(); render(); }); assert.equal(await page.locator('.gemrm').count(), 0, 'pas de rappel avec une clé');

  /* 6. 12.176.0 : coach plus juste : muscles à prioriser (pas une douleur), toutes les routines, séries par muscle, modèle Flash */
  const cs = await page.evaluate(() => { const ex = ['Développé couché incliné (Barre)', 'Butterfly', 'Élévation latérale (Haltères)', 'Extension triceps poulie', 'Crunch', 'Dips'];
    S.routines = ['Push A', 'Pull A', 'Jambes A', 'Push B', 'Pull B', 'Jambes B', 'Upper', 'Épaule bras', 'Full body', 'Bras C'].map((n, i) => ({id: 'q' + i, name: n, exercises: ex.map(e => ({name: e, sets: 3, reps: '8-12', weight: 100, rest: 120, note: 'Contrôle la descente, 2 s en bas'}))}));
    const day = n => new Date(Date.now() - n * 864e5).toISOString(); S.history = []; for (let n = 1; n < 30; n += 2) S.history.push({id: 'q' + n, routineName: 'Jambes A', date: day(n), duration: 60, exercises: [{name: 'Hack squat', sets: [1, 2, 3].map(() => ({w: 300, r: 8, done: true}))}]});
    const s = coachSys(); return {bras: s.includes('ROUTINE: Bras C'), vol: /SÉRIES PAR MUSCLE[\s\S]*Quadriceps : \d/.test(s), faible: /points faibles/.test(s), honest: /vrai avis honnête/.test(s)}; });
  assert.deepEqual(cs, {bras: true, vol: true, faible: false, honest: true});
  assert.deepEqual(await page.evaluate(() => gemBest(['gemini-3.5-flash-lite', 'gemini-3.8-flash'], {best: 1})), ['gemini-3.8-flash', 'gemini-3.5-flash-lite']);

  /* 7. 12.179.0 : Bilan complet : demande structurée, message marqué big ; 12.180.0 : Flash (best), plus de Pro */
  assert.deepEqual(await page.evaluate(() => gemBest(['gemini-3.5-flash-lite', 'gemini-3.8-flash', 'gemini-3.5-pro'], {best: 1, pro: 1})), ['gemini-3.5-pro', 'gemini-3.8-flash', 'gemini-3.5-flash-lite']);
  const big = await page.evaluate(async () => { localStorage.setItem('rl-gem', JSON.stringify({k: 'AIzaX', m: ['gemini-3.5-flash-lite', 'gemini-3.8-flash', 'gemini-3.5-pro'], mt: Date.now(), pv: 1})); window.__o = null; const g0 = gemAsk; gemAsk = async (p, o) => { window.__o = o; window.__p = p; return 'ok'; };
    coachTopic('analyse'); await new Promise(r => setTimeout(r, 400)); gemAsk = g0; const m = coachS.msgs[0]; return {big: m.big, pro: !!(window.__o || {}).best && !(window.__o || {}).pro, head: /1\. Ce qui progresse[\s\S]*2\. Ce qui stagne[\s\S]*3\. Trois changements/.test(m.p), q: m.t}; });
  assert.deepEqual(big, {big: 1, pro: true, head: true, q: 'Fais le bilan complet de mes 30 derniers jours'});

  /* 8. 12.182.0 : trois points animés pendant que le coach réfléchit */
  assert.equal(await page.evaluate(() => { coachS = {...coachNew(), msgs: [{r: 'u', t: 'a'}], busy: true}; setRoot('coach'); render(); const r = document.querySelectorAll('.cdots i').length; coachS.busy = false; render(); return r; }), 3);

  /* 9. 12.183.0 : routine coupée (pas de « >>> ») = avertissement + Refaire avec Flash ; suite d'une conversation « big » reste en Flash */
  const cut = await page.evaluate(async () => { coachS = {...coachNew(), msgs: [{r: 'u', t: 'Améliore', p: 'x', big: 1}, {r: 'a', t: 'ok'}, {r: 'u', t: 'moins d’exos'}, {r: 'a', t: 'Voici :\n<<<ROUTINE\nROUTINE: Jambes A\n- Hack Squat (Machine) | 3 x 8-10 | 85 lb | R:180 | F:0 | W:'}]}; setRoot('coach'); render();
    const warn = !!document.querySelector('[data-act="coach-redo"]'); const g0 = gemAsk; let o = null; gemAsk = async (p, x) => { o = x; return 'Voici :\n<<<ROUTINE\nROUTINE: Jambes A\n- Hack Squat (Machine) | 3 x 8-10 | 85 lb | R:180\n>>>'; };
    document.querySelector('[data-act="coach-redo"]').click(); await new Promise(r => setTimeout(r, 500)); gemAsk = g0; render(); return {warn, best: !!(o || {}).best, after: !!document.querySelector('[data-act="coach-redo"]'), n: coachS.msgs.length}; });
  assert.deepEqual(cut, {warn: true, best: true, after: false, n: 4});

  /* 10. 12.184.0 : réflexion réglée (minimale, basse pour les analyses ; réessai sans si refusée), questions toutes faites structurées, suites selon le sujet */
  assert.deepEqual(await page.evaluate(() => [gemThink('gemini-3.5-flash', {}), gemThink('gemini-3.8-flash', {think: 'low'}), gemThink('gemini-2.5-flash', {}), gemThink('gemini-2.5-pro', {}), gemThink('gemini-flash-latest', {})]),
    [{thinkingLevel: 'MINIMAL'}, {thinkingLevel: 'LOW'}, {thinkingBudget: 0}, {thinkingBudget: 128}, {thinkingLevel: 'MINIMAL'}]);
  const th = await page.evaluate(async () => { localStorage.setItem('rl-gem', JSON.stringify({k: 'AIzaX', m: ['gemini-3.5-flash-lite'], mt: Date.now(), pv: 1})); const f0 = window.fetch, B = [];
    window.fetch = async (u, o) => { const b = JSON.parse(o.body); B.push(b.generationConfig.thinkingConfig || null); if (b.generationConfig.thinkingConfig && B.length === 1) return new Response('{}', {status: 400}); return new Response(JSON.stringify({candidates: [{content: {parts: [{text: 'ok'}]}}]}), {status: 200}); };
    const r = await gemAsk('x', {}); window.fetch = f0; return {r, B}; });
  assert.deepEqual(th, {r: 'ok', B: [{thinkingLevel: 'MINIMAL'}, null]}, 'refusé par le modèle : réessayé sans réglage');
  const tp = await page.evaluate(async () => { const g0 = gemAsk; let o = null; gemAsk = async (p, x) => { o = x; return 'Voici.'; }; coachTopic('improve'); await new Promise(r => setTimeout(r, 400)); gemAsk = g0; render();
    return {think: o.think, best: o.best, k: coachS.msgs[0].k, head: /1\. Diagnostic[\s\S]*3\. Routines/.test(coachS.msgs[0].p), chips: [...document.querySelectorAll('[data-act="coach-chip"]')].map(b => b.dataset.k)}; });
  assert.deepEqual(tp, {think: 'low', best: 1, k: 'improve', head: true, chips: ['nx0', 'nx1']});
  assert.equal(await page.evaluate(() => COACH_TOPICS().find(t => t.k === 'stretch').web), undefined, 'étirements sans recherche web (lente)');

  /* 11. 12.186.0 : le coach voit le programme PLANIFIÉ (jours, exercices, séries par muscle, durée) ; réponse coupée détectée même sans routine */
  const pl = await page.evaluate(() => { S.cycle = {on: false}; S.routines = [{id: 'pa', name: 'Push A', exercises: [{name: 'Développé couché (Barre)', sets: 3, reps: '6-8', weight: 70, rest: 180}, {name: 'Élévation latérale (Haltères)', sets: 4, reps: '12-15', weight: 17.5, rest: 75}]}, {id: 'ja', name: 'Jambes A', exercises: [{name: 'Hack squat', sets: 3, reps: '8-10', weight: 85, rest: 180}]}];
    S.schedule = ['pa', 'ja', 'rest', 'pa', '', 'ja', 'rest']; const s = coachPlanP(), imp = COACH_TOPICS().find(x => x.k === 'improve').p();
    return {mon: /Lundi : Push A — 2 exercices, 7 séries, environ \d+ min/.test(s), ex: /- Développé couché \(Barre\) 3×6-8 · 70 lb · repos 180 s/.test(s), wed: /Mercredi : repos/.test(s), vol: /Séries planifiées par muscle et par semaine[^\n]*: .*Quadriceps 6/.test(s), sys: coachSys().includes('PROGRAMME PLANIFIÉ'), imp: /analyse le bloc « PROGRAMME PLANIFIÉ »/.test(imp)}; });
  assert.deepEqual(pl, {mon: true, ex: true, wed: true, vol: true, sys: true, imp: true});
  assert.deepEqual(await page.evaluate(() => { const r = []; gemLast = {fin: 'MAX_TOKENS'}; r.push(coachCutOf('Bonjour.')); gemLast = {fin: 'STOP'}; r.push(coachCutOf('Bonjour, des séances Push A et Pull A qui s')); gemLast = {fin: ''}; r.push(coachCutOf('x'.repeat(130) + ' des séances Push A et Pull A qui s'), coachCutOf('y'.repeat(130) + ' Veux-tu que je les applique ?')); return r; }), [true, false, true, false]);
  assert.equal(await page.evaluate(() => { coachS = {...coachNew(), msgs: [{r: 'u', t: 'a'}, {r: 'a', t: 'Diagnostic : des séances qui s', cut: 1}]}; setRoot('coach'); render(); return !!document.querySelector('[data-act="coach-redo"]'); }), true);

  /* 12. 12.188.0 : cycle compté sur un tour complet (ramené à la semaine), épaule séparée en avant, côté et arrière, cartes de routine avec nom et changements */
  const cy = await page.evaluate(() => { S.routines = [{id: 'ca', name: 'Push', exercises: [{name: 'Développé Couché (Barre)', sets: 3, reps: '6-8'}, {name: 'Élévation Latérale (Haltère)', sets: 3, reps: '12'}]}, {id: 'cb', name: 'Pull', exercises: [{name: 'Tractions', sets: 3, reps: '8'}, {name: 'Oiseau (Haltère)', sets: 3, reps: '12'}]}, {id: 'cc', name: 'Jambes', exercises: [{name: 'Squat (Barre)', sets: 3, reps: '5'}]}];
    S.cycle = {on: true, order: ['ca', 'cb', 'cc'], days: [true, true, true, true, true, false, false]}; const s = coachPlanP();
    const d = coachRtDiff('**ROUTINE: Pull**\n- Tractions | 4 x 8 | PDC\n- Rowing Poulie Assis | 3 x 10 | 100\n\nROUTINE: Bras\n- Curl Barre | 3 x 10 | 50');
    return {order: /1\. Push — [\s\S]*2\. Pull — [\s\S]*3\. Jambes — /.test(s), lats: /Dorsaux 5[,\n]/.test(s), freq: /Fréquence par semaine[^\n]*Dorsaux 1\.7/.test(s), rear: /Épaules \(arrière\) /.test(s), side: /Épaules \(côté\) 5/.test(s), next: /Les 14 prochains jours/.test(s), d}; });
  assert.deepEqual(cy, {order: true, lats: true, freq: true, rear: true, side: true, next: true, d: [{n: 'Pull', L: ['Tractions : séries 3 → 4', '+ Rowing Poulie Assis', '− Oiseau (Haltère)']}, {n: 'Bras', L: ['Nouvelle routine : 1 exercice']}]});
  assert.equal(await page.evaluate(() => /Mes muscles les moins|à prioriser/.test(coachSys())), false, 'plus de « muscles à prioriser » inventés');

  /* 13. 12.189.0 : avant / après dans l'aperçu « Coller » et sur la carte du coach (exercices, séries, charge, repos, échauffement, échec, ordre, notes) */
  const df = await page.evaluate(() => { S.routines = [{id: 'pb', name: 'Push B', folder: DEF_FOLDER, exercises: [{name: 'Développé Couché (Barre)', sets: 3, reps: '6-8', weight: 70, rest: 180}, {name: 'Dips', sets: 3, reps: '8-12', weight: 15, rest: 150}, {name: 'Élévation Latérale (Haltère)', sets: 3, reps: '12-15', weight: 20, rest: 75, note: 'Sans élan'}, {name: 'Crunch (Poulie)', sets: 3, reps: '12', weight: 50}]}];
    const txt = 'ROUTINE: Push B\n- Élévation Latérale (Haltère) | 4 x 12-15 | 20 lb | Lent | R:75\n- Développé Couché (Barre) | 3 x 6-8 | 75 lb | R:180 | F:0 | W:2\n- Dips | 3 x 8-12 | 15 lb | R:150\n- Écarté (Haltère) | 3 x 12 | 25 lb';
    const D = rtDiff(S.routines[0], parseText(txt)[0]); openPaste('', null); const ta = document.querySelector('#pasteTa'); ta.value = txt; ta.dispatchEvent(new Event('input'));
    const pv = document.querySelector('#pv'), r = {n: D.n, t: D.rows.map(x => x.t + ':' + x.name.split(' ')[0]), dch: D.rows[1].ch.map(c => c.l + ' ' + c.a + '>' + c.b), mv: D.rows.find(x => x.mv) ? D.rows.find(x => x.mv).name.split(' ')[0] : '',
      old: [...pv.querySelectorAll('.dfo')].length > 0, add: !!pv.querySelector('.dfr.add'), del: !!pv.querySelector('.dfr.del .dfnm'), card: coachRtDiff(txt)[0].L.slice(0, 2)}; closeModal(); return r; });
  assert.deepEqual(df, {n: 4, t: ['chg:Élévation', 'chg:Développé', 'same:Dips', 'add:Écarté', 'del:Crunch'], dch: ['charge 70 lb>75 lb', 'échauffement 0>2'], mv: 'Élévation', old: true, add: true, del: true, card: ['Élévation Latérale (Haltère) : séries 3 → 4, note Sans élan → Lent, déplacé', 'Développé Couché (Barre) : charge 70 lb → 75 lb, échauffement 0 → 2']});

  assert.deepEqual(await page.evaluate(async () => { const g0 = gemAsk; gemAsk = async () => 'ok'; coachAsk('Analyse mon alimentation', 'x', {big: 1, k: 'food'}); await new Promise(r => setTimeout(r, 300)); gemAsk = g0; const t = coachWaitTxt(coachS.msgs[0].k); return [coachS.msgs[0].k, /alimentation/.test(t), /secondes|séances/.test(t)]; }), ['food', true, false], 'attente : le bon sujet, sans durée');

  /* 14. 12.193.0 : plan de repas : aliments prévus, cochés un par un ou d'un coup, jour à venir, carte PREVU du coach, synchro */
  const mp = await page.evaluate(async () => { const t = fdToday(), tm = fdShift(t, 1), f = {id: 'm:pt', man: 1, n: 'Poulet test', per: {k: 150, p: 30, c: 0, f: 3}, srv: [{l: '1 portion', g: 100}]};
    FD().log[t] = []; FD().plan = {}; fdCtx = {d: t, m: 1, pl: 1}; fdPush([fdEntry(f, 1, f.srv[0], 1), fdEntry(f, 2, f.srv[0], 1), fdEntry(f, 1, f.srv[0], 2)]);
    const r = {plan0: fdPlan(t).length, log0: fdDay(t).length}; go('food', {d: t}); await new Promise(z => setTimeout(z, 200));
    r.rows = document.querySelectorAll('.fjplr').length; r.line = /Avec ton plan/.test((document.querySelector('.fjplt') || {}).textContent || '');
    document.querySelector('.fjplc').click(); await new Promise(z => setTimeout(z, 200)); r.after1 = [fdPlan(t).length, fdDay(t).length];
    document.querySelector('[data-act="fd-plall"]') ? document.querySelector('[data-act="fd-plall"]').click() : null; await new Promise(z => setTimeout(z, 200));
    fdPlEat(t, fdPlan(t).map(e => e.id)); r.after2 = [fdPlan(t).length, fdDay(t).length];
    fdAdd(tm, 0); r.futPl = fdCtx.pl === 1; closeAll();
    const body = 'PREVU: souper | ' + tm + '\n- Riz blanc | 1 tasse | 205 | 4 | 45 | 0'; const cd = coachCard({type: 'PREVU', body}, 0, 0, false); r.card = /Repas prévu/.test(cd) && /Ajouter à mon plan/.test(cd);
    coachS = {...coachNew(), msgs: [{r: 'a', t: '<<<PREVU\n' + body + '\n>>>'}]}; coachDo(0, 0); await new Promise(z => setTimeout(z, 200)); r.coach = [fdPlan(tm).length, fdDay(tm).length, (fdPlan(tm)[0] || {}).m];
    r.sync = typeof cbListKey('food.plan.' + tm) === 'function'; FD().plan = {}; FD().log[t] = []; FD().log[tm] = []; save(); closeAll(); return r; });
  assert.deepEqual(mp, {plan0: 3, log0: 0, rows: 3, line: true, after1: [2, 1], after2: [0, 3], futPl: true, card: true, coach: [1, 0, 2], sync: true});
  assert.deepEqual(await page.evaluate(() => { const tm = fdShift(fdToday(), 1), f = {id: 'm:pt', man: 1, n: 'Oeufs', per: {k: 70, p: 6, c: 0, f: 5}, srv: [{l: '1 oeuf', g: 50}]};
    FD().log[tm] = [fdEntry(f, 3, f.srv[0], 0)]; fdCatch(); const a = [fdDay(tm).length, fdPlan(tm).length];
    fdCtx = {d: tm, m: 1}; fdPush([fdEntry(f, 1, f.srv[0], 1)]); fdCopy(tm, -1); const b = [fdDay(tm).length, fdPlan(tm).length]; FD().plan = {}; delete FD().log[tm]; save(); closeAll(); return [a, b]; }), [[0, 1], [0, 2]], 'jour à venir : tout chemin donne « prévu » (12.198.0)');

  /* 12.199.0 : le plan de repas se coupe dans les options du journal */
  assert.deepEqual(await page.evaluate(() => { const tm = fdShift(fdToday(), 1), f = {id: 'm:pt', man: 1, n: 'Oeufs', per: {k: 70, p: 6, c: 0, f: 5}, srv: [{l: '1 oeuf', g: 50}]};
    const on = [fdO('plan'), /<<<PREVU/.test(coachSys())]; S.settings.fdOpt = {...(S.settings.fdOpt || {}), plan: 0}; fdAdd(tm, 1); const pl = !!fdCtx.pl; closeAll(); fdCtx = {d: tm, m: 1}; fdPush([fdEntry(f, 1, f.srv[0], 1)]);
    const r = [on, pl, fdDay(tm).length, fdPlan(tm).length, /<<<PREVU/.test(coachSys()), FD_OPT_TXT()[0][0]]; delete S.settings.fdOpt.plan; delete FD().log[tm]; FD().plan = {}; save(); return r; }), [[true, true], false, 1, 0, false, 'plan'], 'option Plan de repas');

  assert.deepEqual(errors, []); await browser.close(); console.log('OK Play Store : signaler l’IA, signaler le chat, règles de la communauté, avertissement santé, clé Gemini simple, coach plus juste, bilan complet, attente animée, réponse coupée, IA rapide, programme planifié, cycle complet et épaules séparées, avant / après, plan de repas');
})().catch(e => { console.error(e); process.exit(1); });
