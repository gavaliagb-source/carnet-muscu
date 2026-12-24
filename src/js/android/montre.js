/* ===================== Montre (appli Runelift sur Wear OS) ===================== */
/* Montre : si le service montre de Google n'existe pas sur ce téléphone, on ne l'appelle plus (il bloquait le téléphone plusieurs secondes) */
let noWear = false;
const wearNo = r => { if (r && /API_UNAVAILABLE|^17:|not available/i.test(String(r.err || r.message || r))) { noWear = true; return true; } return false; };
function WR() { try { return !noWear && isNative() && window.Capacitor && Capacitor.Plugins && Capacitor.Plugins.RLWear || null; } catch (e) { return null; } }
var wearImgs = new Set(), wearLast = '', wearT = 0, wearBpm = 0, wearBpmT = 0, wearSeen = 0, wearSt = null, wearPr = 0;
const WEAR_IMG = `https://raw.githubusercontent.com/${REPO}/main/images/`;
function wearImg(n) { return ''; }
function wearAlt(n, k = 8) { try { return altExercises(n, k).map(L => ({n: exerciseLabel(L.name), l: L.id, i: ''})); } catch (e) { return []; } }
function wearMine() { try { return myNames().slice(0, 40).map(n => ({n, i: wearImg(n)})); } catch (e) { return []; } }
function wearAcc() { try { return getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#c6f135'; } catch (e) { return '#c6f135'; } }
function wearPrev(e, x, si) {
  try { const pv = prevFor(e.name); if (!pv || !pv.length) return ''; const L = x.t === 'W' ? pv.filter(y => y.t === 'W') : pv.filter(y => y.t !== 'W'); const k = e.sets.slice(0, si).filter(y => (y.t === 'W') === (x.t === 'W')).length, p = L[k]; if (!p) return ''; return (p.w === '' || p.w == null ? '' : (+wShow(e.name, p.w)) + ' ' + U() + ' ') + '× ' + p.r; } catch (er) { return ''; }
}
/* Montre : superset (étiquette) et exercice fait un côté à la fois (court repos entre les côtés). */
function wearExtra(e) { const o = {}; try { if (e.ss) o.ss = String(e.ss).slice(0, 3); if (uniOn(e)) { o.un = 1; o.ur = uniRest(e.name); } } catch (er) {} return o; }
/* Montre : séance hors musculation menée par le téléphone (12.260.0). Une seule à la fois : étirements, minuteur, méditation, chronomètre.
   e = heure de fin, t0 = départ d'un temps qui monte, l = secondes figées (pause), x = texte à la place du temps (répétitions), nx = bouton Suivant. */
let wearChrT = 0, wearRbLast = null, wearRbOn = null;
function wearRb() {
  try {
    const now = Date.now(), cut = (x, n) => String(x || '').slice(0, n);
    if (stp && !stp.done) {
      const st = stp.steps[stp.i], fr = stp.rt.free, reps = stp.phase === 'reps', pz = stp.paused != null && !reps, sd = sideTxt(st.side);
      const pos = fr ? (fr.n ? `${st.set}/${fr.n}` : `${T('Tour', 'Round')} ${st.set}`) : `${st.k + 1}/${stp.rt.items.length}`;
      const o = {k: 'st', n: cut(fr ? T('Étirement libre', 'Free stretch') : stName(st.it), 40), s: cut((stp.phase === 'prep' ? T('Prépare-toi', 'Get ready') : sd || T('Tiens', 'Hold')) + ' · ' + pos, 40), p: pz ? 1 : 0, nx: 1};
      if (reps) o.x = `${+st.it.reps || 10} ${T('rép.', 'reps')}`; else if (pz) o.l = Math.ceil(stp.paused / 1000); else o.e = stp.end;
      return o;
    }
    if (tmp && !tmp.done) {
      const ph = tmp.seq[tmp.i], pz = tmp.paused != null && !ph.reps;
      const o = {k: 'tm', n: cut(ph.n, 40), s: cut((ph.r ? `${ph.r}${tmp.t.inf ? '' : '/' + ph.R}` : `${tmp.i + 1}/${tmp.seq.length}`) + ' · ' + tmN(tmp.t), 40), p: pz ? 1 : 0, nx: 1};
      if (ph.reps) o.x = `${ph.reps} ${T('rép.', 'reps')}`; else if (pz) o.l = Math.ceil(tmp.paused / 1000); else o.e = tmp.end;
      return o;
    }
    if (medp && !medp.done) {
      const el = medEl(), prep = !!medp.prep, run = prep ? !!medp.prep.t : !!medp.run, o = {k: 'md', n: cut(medp.name, 40), s: prep ? T('Prépare-toi', 'Get ready') : '', p: run ? 0 : 1, nx: 0};
      if (prep) { if (run) o.e = now + medPrepLeft(); else o.l = Math.ceil(medPrepLeft() / 1000); }
      else if (medp.dur) { if (run) o.e = now + Math.max(0, medp.dur - el); else o.l = Math.ceil(Math.max(0, medp.dur - el) / 1000); }
      else if (run) o.t0 = now - el; else o.l = Math.floor(el / 1000);
      return o;
    }
    if (chr.start) wearChrT = now;
    if (chr.start || (chr.acc && now - wearChrT < 120000)) {
      const o = {k: 'ch', n: '', s: chr.laps.length ? `${T('Tour', 'Lap')} ${chr.laps.length + 1}` : '', p: chr.start ? 0 : 1, nx: chr.start ? 1 : 0};
      if (chr.start) o.t0 = chr.start - chr.acc; else o.l = Math.floor(chrNow() / 1000);
      return o;
    }
  } catch (e) {}
  return null;
}
/* Cinq fois par seconde : n'envoie que si l'étape, la pause ou l'heure de fin a vraiment changé. */
/* Listes pour les pages Étirements et Minuteurs de la montre : les routines du joueur d'abord, 14 au plus, noms courts. */
function wearLists() {
  try {
    const nm = x => String(Array.isArray(x.n) ? T(x.n[0], x.n[1] || x.n[0]) : x.n || '').slice(0, 36);
    return {sts: [...(S.stretches || []), ...ST_PRESETS].filter(r => r.items && r.items.length).slice(0, 14).map(r => ({id: r.id, n: nm(r), c: r.items.length})),
      tms: tmAll().slice(0, 14).map(t => ({id: t.id, n: nm(t)}))};
  } catch (e) { return {}; }
}
/* Séance lancée depuis une page de la montre : seulement si rien d'autre ne tourne (pas de question à poser sur le téléphone). */
function wearRbStart(d) {
  const t = +d.t || Date.now(); if (Date.now() - t > 600000 || S.active || wearRb()) return;
  const id = String(d.id || '');
  if (d.k === 'st') { if (S.syncStretch) return; startStretch(id); }
  else if (d.k === 'tm') startTimerRun(id);
  else if (d.k === 'ch') { if (!chr.start) chrTog(); }
  else if (d.k === 'md') fakeAct('md-day', {id});
  else return;
  toast(T('Lancé depuis ta montre', 'Started from your watch'));
}
/* Montre, page et tuile « Aujourd'hui » (12.273.0) : séance du jour, étirement et méditation du jour, calories et eau du journal.
   mu/st/md = {id, n, d (fait)} ; fd = {k mangé, g objectif (0 = aucun), w eau en ml, wg objectif d'eau, gl verre}. */
function wearDay() {
  try {
    const tk = dkey(new Date()), cut = x => String(x || '').slice(0, 40), wp = weekPlan()[dayIdx(new Date())] || {}, r = wp.r, o = {};
    if (r && r.id) o.mu = {id: r.id, n: cut(r.name), d: S.history.some(h => dkey(h.date) === tk) ? 1 : 0}; else if (wp.rest) o.mu = {rest: 1};
    [['st', 'st'], ['med', 'md']].forEach(([k, w]) => { const id = plToday(k); if (id) { const p = S.plan[k]; o[w] = {id, n: cut(plName(k, id)), d: p.dd === tk && p.did === id ? 1 : 0}; } });
    if (typeof FD === 'function') { const d = fdToday(), g = fdGoalFor(d), t = fdSum(fdDay(d)), m = fdMealNow();
      o.fd = {k: Math.round(t.k), g: g ? Math.round(g.kcal) : 0, p: Math.round(t.p), c: Math.round(t.c), f: Math.round(t.f), pg: g ? Math.round(g.prot || 0) : 0, cg: g ? Math.round(g.carb || 0) : 0, fg: g ? Math.round(g.fat || 0) : 0, w: Math.round(fdWml(d)), wg: fdWGoalMl(g), gl: fdWc().ml || 250};
      /* 12.274.0 : 5 aliments souvent pris à ce repas (puis les plus récents), ajoutés d'un toucher avec la dernière portion */
      const M = (FD().mine || []).filter(f => f.per && !f.rec && f.id !== 'q'), sc = f => ((f.mc || {})[m] || 0) * 1e13 + (f.last || 0);
      o.fd.top = M.slice().sort((a, b) => sc(b) - sc(a)).slice(0, 5).map(f => { const dq = fdDefQ(f), u = dq.units[dq.ui]; return {i: String(f.id).slice(0, 60), n: cut(f.n), k: Math.round(fdTot({per: f.per, q: dq.q, ug: u.g}).k), l: cut(u.g === 1 ? DN(dq.q) + ' ' + u.l : +dq.q === 1 ? u.l : DN(dq.q) + ' × ' + u.l).slice(0, 24)}; }); }
    return o;
  } catch (e) { return null; }
}
/* Commandes de la page « Aujourd'hui » : un verre d'eau (v = +1 ou -1), ou des calories en ajout rapide (v = kcal). */
function wearDayCmd(d) {
  if (+d.t && Math.abs(Date.now() - +d.t) > 600000) return;
  const day = fdToday();
  if (d.c === 'water') { const W = FD().wm = FD().wm || {}, v = Math.max(0, Math.min(10000, fdWml(day) + (+d.v < 0 ? -1 : 1) * (fdWc().ml || 250))); if (FD().w) delete FD().w[day]; if (v) W[day] = v; else delete W[day]; }
  else if (d.c === 'kcal') { const k = Math.round(+d.v), mc = x => Math.max(0, Math.min(500, Math.round(+x || 0))); if (!(k > 0 && k <= 5000)) return; const L = FD().log[day] = FD().log[day] || [], h = new Date().getHours(), m = Math.min(FDM().length - 1, h < 11 ? 0 : h < 15 ? 1 : h < 21 ? 2 : 3);
    L.push({id: 'f' + uid(), m, n: T('Ajout rapide (montre)', 'Quick add (watch)'), ref: 'q', qa: 1, per: {k, p: mc(d.p), c: mc(d.c2), f: mc(d.f)}, q: 1, ul: T('1 portion', '1 serving'), ug: 100}); fdSync(day); }
  else if (d.c === 'food') { const f = fdMine(String(d.v || '')); if (!f || !f.per) return; const dq = fdDefQ(f), u = dq.units[dq.ui], m = fdMealNow(); fdRemember(f, m, {q: dq.q, ul: u.l, ug: u.g}); const L = FD().log[day] = FD().log[day] || []; L.push(fdEntry(f, dq.q, u, m)); fdSync(day); } /* 12.274.0 : aliment fréquent touché sur la montre */
  else return;
  save(); if (['food', 'foodm', 'day'].includes(cur().v)) render();
}
let wearDayLast = '', wearDayT = 0;
function wearRbTick() {
  if (!WR() || wearNodes === 0 || S.active) { wearRbLast = null; return; }
  if (Date.now() - wearDayT > 3000) { wearDayT = Date.now(); const dj = JSON.stringify(wearDay()); if (dj !== wearDayLast) { const first = !wearDayLast; wearDayLast = dj; if (!first) { wearPush(true, 1); return; } } }
  const o = wearRb(), a = wearRbLast, sg = x => x ? [x.k, x.n, x.s, x.p, x.nx, x.x || '', x.l == null ? '' : x.l].join('|') : '';
  const lim = o && o.k === 'md' ? 1000 : 250; /* méditation guidée : son heure vient de la lecture audio, qui avance par petits sauts */
  if (sg(o) === sg(a) && (!o || (Math.abs((o.e || 0) - (a.e || 0)) < lim && Math.abs((o.t0 || 0) - (a.t0 || 0)) < lim))) return;
  wearRbLast = o; wearPush(true, 1);
}
setInterval(wearRbTick, 200);
function wearRbCmd(d) {
  /* Une commande gardée en attente (appli du téléphone fermée) ne doit pas mettre en pause une séance lancée plus tard. */
  if (+d.t && Math.abs(Date.now() - +d.t) > 20000) return;
  const k = String(d.k || ''), o = wearRb(); if (!o || o.k !== k) return;
  if (d.c === 'pause') rbAct('pause', k);
  else if (d.c === 'next') {
    if (k === 'st') stNextStep();
    else if (k === 'tm') { if (tmp.i + 1 >= tmp.seq.length) tmFinish(); else tmGoto(tmp.i + 1); }
    else if (k === 'ch') fakeAct('chr-lap', {});
    updRunbars();
  }
  /* 12.273.0 : arrêter depuis la montre. end = terminer et enregistrer (étirements, méditation), quit = abandonner, sans question sur le téléphone. */
  else if (d.c === 'end' || d.c === 'quit') {
    const q = d.c === 'quit';
    if (k === 'st') fakeAct(q ? 'st-quit' : 'st-fin', q ? {sure: 1} : {});
    else if (k === 'md') fakeAct(q ? 'med-quit' : 'med-xfin', {});
    else if (k === 'tm') fakeAct('tm-quit', {});
    else fakeAct('chr-zero', {});
    updRunbars();
  }
}
function wearState() {
  const A = S.active, lang = isEN() ? 'en' : 'fr', acc = wearAcc();
  if (!A) {
    let td = ''; try { const p = weekPlan()[dayIdx(new Date())]; if (p && p.r && p.r.id && !p.done) td = p.r.id; } catch (e) {}
    const rs = S.routines.slice(0, 20), L = td ? [...rs.filter(r => r.id === td), ...rs.filter(r => r.id !== td)] : rs;
    const exOf = e => { let sl = []; try { const ss = mkSetsFromRoutine(e, lastFor(e.name)); sl = ss.map((x, si) => ({w: x.w === '' || x.w == null ? '' : +wShow(e.name, x.w), r: +x.r || +x.ph || 0, t: x.t || '', p: wearPrev({name: e.name, sets: ss}, x, si)})); } catch (er) {}
      return {n: e.name, i: wearImg(e.name), alt: wearAlt(e.name, 6), s: sl.length || +e.sets || 0, rest: +e.rest === -1 ? 0 : (+e.rest > 0 ? +e.rest : (+S.settings.rest || 150)), c: isCardio(e) || isTimed(e) ? 1 : 0, ...wearExtra(e), sl}; };
    return {on: 0, lang, acc, u: U(), kg: Math.round(bodyKg()), ssm: S.settings.ssSmart !== 'off' ? 1 : 0, rss: +S.settings.restSS > 0 ? +S.settings.restSS : 0, rw: +S.settings.restWarm > 0 ? +S.settings.restWarm : 45, rd: +S.settings.restDrop > 0 ? +S.settings.restDrop : 0, mine: wearMine(), rts: L.map(r => ({id: r.id, n: r.name, td: r.id === td ? 1 : 0, ex: (r.exercises || []).map(exOf)}))};
  }
  const clS = A.cl ? (() => { const km = clKm(), min = Math.max(1, Math.round(clMs() / 60000)), cc = cardioCalc(CARDIO_KIND(A.exercises[0].name), min, A.cl.gps || (clStepsOn(A.cl) && A.cl.steps > 30) ? Math.round(km * 100) / 100 : '', '', bodyKg()); return {t0: A.cl.t0, pms: A.cl.pms || 0, pat: A.cl.pat || 0, g: A.cl.gps || clStepsOn(A.cl) ? 1 : 0, k: A.cl.k, st: clStepsOn(A.cl) ? 1 : 0, sp: A.cl.k === 'bike' || clStepsOn(A.cl) ? 1 : 0, km: Math.round(km * 100) / 100, kc: cc ? cc.kcal : 0, mx: clMaxHr()}; })() : null;
  return {...(clS ? {cl: clS} : {}), on: 1, id: A.start, st: A.start, n: A.routineName || '', u: U(), lang, acc, ssm: S.settings.ssSmart !== 'off' ? 1 : 0, rss: +S.settings.restSS > 0 ? +S.settings.restSS : 0, kg: Math.round(bodyKg()), rw: +S.settings.restWarm > 0 ? +S.settings.restWarm : 45, rd: +S.settings.restDrop > 0 ? +S.settings.restDrop : 0, mine: wearMine(), re: timerEnd > Date.now() ? timerEnd : 0, rt: timerTot || 0, ...(wearPr && Date.now() - wearPr < 20000 ? {pr: wearPr} : {}),
    ex: A.exercises.map(e => ({n: e.name, i: wearImg(e.name), alt: wearAlt(e.name), rest: +e.rest === -1 ? 0 : (+e.rest > 0 ? +e.rest : (+S.settings.rest || 150)), c: isCardio(e) || isTimed(e) ? 1 : 0, ...wearExtra(e),
      s: e.sets.map((x, si) => ({w: x.w === '' || x.w == null ? '' : +wShow(e.name, x.w), r: x.r !== '' && x.r != null ? +x.r : (+x.ph || 0), d: x.done ? 1 : 0, ...(x.h && !x.done ? {h: 1} : {}), t: x.t || '', p: wearPrev(e, x, si)}))}))};
}
/* Montre : l'état n'est recalculé que si une montre est jumelée, quand l'appli ne fait rien, et seulement s'il a pu changer
   (avant : après chaque affichage, ce qui bloquait le téléphone juste après un changement d'onglet). */
let wearNodes = -1, wearNodesT = 0, wearKey = '', wearIdle = null;
const ric = (f, o) => window.requestIdleCallback ? window.requestIdleCallback(f, o) : setTimeout(f, 50);
function wearNodesChk() { if (!WR() || Date.now() - wearNodesT < 60000) return; wearNodesT = Date.now(); WR().status().then(r => { const was = wearNodes; wearNodes = +(r && r.nodes) || 0; wearNo(r); if ((was > 0) !== (wearNodes > 0) && cur().v === 'cardio') render(); }, e => { wearNodes = 0; wearNo(e); }); }
/* 12.289.1 : les heures des minuteurs partent tout de suite dans un petit message. L'état complet (toute la séance, toutes les routines) suit, plus lourd et plus lent :
   avant, la montre attendait cet envoi pour changer d'étape ou lancer le repos. Une vieille appli Android ne connaît pas « live » : l'état complet suffit alors. */
let wearLvLast = '';
function wearLive() {
  try {
    const W = WR(); if (!W || !W.live || wearNodes === 0) return;
    const A = S.active, o = A ? {on: 1, id: A.start, re: timerEnd > Date.now() ? timerEnd : 0, rt: timerTot || 0, ...(A.cl ? {cl: {t0: A.cl.t0, pms: A.cl.pms || 0, pat: A.cl.pat || 0}} : {})} : {on: 0, rb: wearRb()};
    const j = JSON.stringify(o); if (j === wearLvLast) return; wearLvLast = j;
    W.live({json: JSON.stringify({...o, pn: Date.now()})}).catch(() => {});
  } catch (e) {}
}
function wearPush(force, fast) {
  if (!WR()) return; clearTimeout(wearT); wearNodesChk();
  wearLive();
  if (!force && wearNodes === 0) return; // aucune montre : rien à préparer
  const A = S.active, key = A ? '' : [S.routines.length, strHash(JSON.stringify(S.routines)), (S.stretches || []).length, (S.timers || []).length, S.history.length, S.settings.lang, U(), getComputedStyle(document.documentElement).getPropertyValue('--accent'), dkey(new Date())].join('|');
  if (!force && !A && key === wearKey) return; // rien n'a changé depuis le dernier envoi
  wearT = setTimeout(() => ric(() => {
    const W = WR(); if (!W) return;
    wearKey = key; let o;
    if (!S.active && wearIdle && wearIdle.k === key) o = wearIdle.o; else { o = wearState(); if (!S.active) o = {...o, ...wearLists()}; wearIdle = S.active ? null : {k: key, o}; }
    const rb = S.active ? null : wearRb(); if (rb) o = {...o, rb};
    if (!S.active) { const dy = wearDay(); if (dy) o = {...o, day: dy}; }
    const j = JSON.stringify(o); if (!force && j === wearLast) return; wearLast = j;
    /* pn = heure du téléphone à l'envoi : la montre en tire l'écart entre les deux horloges, pour finir repos et étapes à la même seconde (12.273.0) */
    W.setState({json: JSON.stringify({...o, pn: Date.now()})}).catch(() => {});
    /* Une séance vient de démarrer sur le téléphone : la montre s'ouvre toute seule (pas au premier envoi après l'ouverture de l'appli). */
    { const on = o.on ? 'w' + o.id : rb ? rb.k : ''; if (on && wearRbOn !== null && on !== wearRbOn && W.open) { try { W.open().catch(() => {}); } catch (e) {} } wearRbOn = on; }
    try { const U2 = new Set(), k = i => i && U2.add(WEAR_IMG + i + '.jpg'), ex = e => { k(e.i); (e.alt || []).forEach(a => k(a.i)); };
      (o.ex || []).forEach(ex); (o.rts || []).forEach(r => (r.ex || []).forEach(ex)); (o.mine || []).forEach(m => k(m.i));
      const nu = [...U2].filter(u => !wearImgs.has(u)); if (nu.length && W.sendImages) { nu.forEach(u => wearImgs.add(u)); W.sendImages({urls: nu}).catch(() => {}); } } catch (e) {}
  }, {timeout: fast ? 300 : 2000}), fast ? 0 : 400);
}
function fakeAct(act, ds) { const x = document.createElement('button'); x.dataset.act = act; Object.entries(ds || {}).forEach(([k, v]) => x.dataset[k] = String(v)); x.style.display = 'none'; document.body.appendChild(x); try { x.click(); } finally { x.remove(); } }
function hrLiveTxt() { return wearBpm && Date.now() - wearBpmT < 20000 ? `<span style="color:#ef5a6f;font-weight:700">${IC('heart', '♥', 13)} ${wearBpm}</span>` : ''; }
function hrLive() { const el = document.getElementById('hrlive'); if (el) el.innerHTML = hrLiveTxt(); }
/* Série cochée par la montre : sur le téléphone, le même bouton la DÉCOCHERAIT. Le message peut arriver au moment où on ouvre le téléphone,
   ou on touche par habitude : pendant 2 minutes, le premier toucher ne décoche rien et le dit, le deuxième décoche. */
let wearTick = {k: '', m: new Map()};
const wearTickKey = (e, s) => e + '-' + s;
function wearTicked(A, e, s) { if (wearTick.k !== A.start) wearTick = {k: A.start, m: new Map()}; wearTick.m.set(wearTickKey(e, s), Date.now()); }
function wearTickKeep(A, e, s) {
  if (wearTick.k !== A.start) return false;
  const k = wearTickKey(e, s), t = wearTick.m.get(k); wearTick.m.delete(k);
  if (!t || Date.now() - t > 120000) return false;
  toast(T('Déjà cochée avec ta montre. Touche encore pour la décocher.', 'Already checked from your watch. Tap again to uncheck it.')); return true;
}
function wearCmd(d) {
  wearSeen = Date.now(); const A = S.active;
  if (d.a === 'ping') return; /* mesure d'horloge : l'extension Android y répond elle-même */
  if (d.a === 'import') { wearImport(d.s); return; }
  if (d.a === 'imgs') { wearImgs.clear(); wearPush(true); return; }
  if (d.a === 'start' && +d.t && Date.now() - +d.t > 90000) return;
  if (d.a === 'start') { if (!A) { if (d.rid) startWorkout(d.rid); else startEmpty(); if (S.active) { S.active.wst = +d.t || 0; save(); } } wearPush(true); return; }
  if (d.a === 'clstart') { // cardio lancé depuis la montre (jusqu'à 10 min plus tard si l'appli était fermée)
    const t = +d.t || Date.now(); if (Date.now() - t > 600000 || (A && !A.cl)) { wearPush(true); return; }
    if (!A) { const k = CL_NAMES[d.k] ? String(d.k) : 'run'; clStart(k, +d.gps === 1 && CL_GPSK.includes(k)); if (S.active && S.active.cl) { S.active.cl.t0 = Math.min(Date.now(), t); S.active.start = new Date(S.active.cl.t0).toISOString(); save(); } toast(T('Cardio lancé depuis ta montre', 'Cardio started from your watch')); }
    wearPush(true); return; }
  if (d.a === 'start-cancel') { if (A && +d.t && A.wst === +d.t && !A.exercises.some(e => e.sets.some(x => x.done))) { S.active = null; save(); stopTimer(); setRoot('train'); render(); } wearPush(true); return; }
  if (d.a === 'day') { wearDayCmd(d); wearDayLast = ''; wearPush(true, 1); return; }
  if (d.a === 'rbstart') { wearRbStart(d); wearRbLast = null; wearPush(true, 1); return; }
  if (d.a === 'rb') { if (!A) wearRbCmd(d); wearPush(true, 1); return; }
  if (d.a === 'hello' || !A) { wearPush(true); return; }
  if (d.a === 'cancel') { sayYes(() => fakeAct('cancel-workout', {})); if (!S.active) clStop(); wearPush(true); return; }
  if (d.a === 'clpause') { fakeAct('cl-pause', {}); wearPush(true); return; }
  if (d.a === 'clfinish') { if (A.cl) { clFinish(true); } wearPush(true); return; }
  if (d.a === 'swap') { const e = A.exercises[+d.e]; if (e && d.n) replaceExercise(+d.e, {name: String(d.n), lib: d.l || undefined}); wearPush(true); return; }
  if (d.a === 'add-set') { const e = A.exercises[+d.e]; if (e) fakeAct('add-set', {e: +d.e}); wearPush(true); return; }
  if (d.a === 'del-set') { const e = A.exercises[+d.e]; if (e && e.sets[+d.s] && e.sets.length > 1) { e.sets.splice(+d.s, 1); save(); render(); } wearPush(true); return; }
  if (d.a === 'type') { const x = A.exercises[+d.e] && A.exercises[+d.e].sets[+d.s]; if (x) { if (['W', 'D', 'F'].includes(d.t)) x.t = d.t; else delete x.t; save(); render(); } wearPush(true); return; }
  if (d.a === 'finish') { sayYes(() => fakeAct('finish', {})); wearPush(true); return; }
  if (d.a === 'done') {
    const e = A.exercises[+d.e], x = e && e.sets[+d.s];
    if (x && !x.done) {
      if (d.w != null && d.w !== '' && !isNaN(+d.w)) setLiveWeight(x, wSave(e.name, String(+d.w)), sideOf(e.name) ? 'side' : 'total');
      if (d.r != null && +d.r > 0) x.r = String(Math.round(+d.r));
      fakeAct('done', {e: +d.e, s: +d.s});
      if (x.done) wearTicked(A, +d.e, +d.s);
      if (document.hidden) saveLocalNow(); /* téléphone en veille : Android peut fermer l'appli avant l'écriture différée */
      /* Record : la montre le montre (éclair et double vibration) */
      try { if (x.done && livePR(+d.e, +d.s)) wearPr = Date.now(); } catch (er) {}
    }
  } else if (d.a === 'bigtimer') {
    if (timerEnd > Date.now()) bigTimerOpen();
  } else if (d.a === 'rest') {
    if (d.skip) stopTimer(); else if (+d.add && timerEnd > Date.now()) { const n = Math.max(5, Math.min(120, Math.round(+d.add))); if (n === 30) fakeAct('timer-add', {}); else { timerTot += n; timerEnd += n * 1000; restSave(); wearPush(); lockSync(); scheduleBeeps(Math.max(0, (timerEnd - Date.now()) / 1000)); restSW(timerEnd); tickTimer(); } }
  } else if (d.a === 'dbg') {
    if (A.cl) { A.cl.dbg = String(d.m || '').slice(0, 140); const el = document.getElementById('cl-dbg'); if (el) el.textContent = T('Montre', 'Watch') + ' : ' + A.cl.dbg; } return;
  } else if (d.a === 'st') {
    const c = A.cl; if (!clStepsOn(c) || (+d.t0 && +d.t0 !== c.t0)) return; const n = Math.max(0, Math.round(+d.n || 0)), dl = n - (c.stRaw || 0);
    if (dl < 0) { c.stOff = n - (c.steps || 0); c.stRaw = n; return; } if (c.pat) c.stOff = (c.stOff || 0) + dl; c.stRaw = n; c.steps = Math.max(0, n - (c.stOff || 0));
    if (!(c.wd > 0)) c.m = c.steps * (c.k === 'run' ? strideR() : strideW()); return;
  } else if (d.a === 'sp') {
    /* Vitesse et distance mesurées par la montre (Health Services, tapis) : plus justes que pas × longueur de pas */
    const c = A.cl; if (!clStepsOn(c) || (+d.t0 && +d.t0 !== c.t0)) return; const v = +d.v, m = +d.d;
    if (v >= 0 && v < 15) { c.wv = c.pat ? 0 : v; c.wvT = Date.now(); }
    if (m >= 0 && m < 2e5) { const dl = m - (c.wdRaw || 0); if (dl < 0) { c.wdOff = m - (c.wd || 0); } else if (c.pat) c.wdOff = (c.wdOff || 0) + dl; c.wdRaw = m; c.wd = Math.max(0, m - (c.wdOff || 0)); if (c.wd > 0) c.m = c.wd; }
    return;
  } else if (d.a === 'hr') {
    const b = Math.round(+d.bpm); if (!(b > 25 && b < 250)) return;
    const t = Math.round(((+d.t || Date.now()) - new Date(A.start).getTime()) / 1000);
    A.hrl = A.hrl || []; A.hrl.push([t, b]); if (A.hrl.length > 1600) A.hrl = A.hrl.filter((x, i) => i % 2 === 0);
    wearBpm = b; wearBpmT = Date.now(); hrLive(); if (A.hrl.length % 6 === 0) saveLocal(); return;
  }
  wearPush(true);
}
/* Séance faite sur la montre sans le téléphone : on l'ajoute à l'historique comme une séance normale. */
function wearImport(x) {
  if (!x || !Array.isArray(x.ex) || !x.id) return;
  if (S.history.some(h => h.wid === x.id)) return;
  const rt = S.routines.find(r => r.id === x.rid), keep = S.active;
  S.active = {routineId: rt ? rt.id : null, routineName: x.n || T('Séance montre', 'Watch workout'), start: x.st || x.id, endAt: +x.end > new Date(x.st || x.id).getTime() ? +x.end : Date.now(), wid: x.id, hrl: Array.isArray(x.hr) ? x.hr : [],
    exercises: x.ex.map(e => { const r = rt && (rt.exercises || []).find(y => y.name === e.n) || {}; return {name: e.n, orig: e.n, n0: (e.s || []).length, ss: r.ss, rest: r.rest, note: '', target: {...r},
      sets: (e.s || []).map(z => ({w: z.w === '' || z.w == null ? '' : String(wSave(e.n, String(z.w))), r: z.d ? String(z.r) : '', ph: String(z.r || ''), done: !!z.d, ...(z.t ? {t: z.t} : {})}))}; })};
  try { sayYes(() => fakeAct('finish', {})); } catch (e) { console.warn('import montre', e); }
  S.history.sort((p, q) => String(p.date).localeCompare(String(q.date))); RC = {}; DV++; save(); /* faite il y a longtemps, reçue maintenant : à sa place dans l'historique */
  if (S.active && S.active.wid === x.id) S.active = null;
  if (keep && !S.active) { S.active = keep; save(); render(); }
  toast(T('⌚ Séance de la montre ajoutée', '⌚ Watch workout added'));
}
