/* ===================== Système : quêtes, donjons, titres, armée des ombres ===================== */
const hashStr = s => { let x = 2166136261; for (let i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 16777619); } return x >>> 0; };
const rnd5 = (v, s) => Math.max(s, Math.round(v / s) * s);
const hsSets = hs => hs.reduce((n, x) => n + x.exercises.reduce((m, e) => m + work(e.sets).length, 0), 0);
const hsReps = hs => hs.reduce((n, x) => n + sessReps(x), 0);
const hsVol = hs => hs.reduce((n, x) => n + sessVol(x), 0);
const hsDur = hs => hs.reduce((n, x) => n + (+x.duration || 0), 0);
const hsPush = hs => hs.reduce((n, x) => n + x.exercises.filter(e => isPushUp(norm(e.name))).reduce((m, e) => m + work(e.sets).reduce((a, s) => a + (+s.r || 0), 0), 0), 0);
const hsEx = hs => new Set(hs.flatMap(x => x.exercises.filter(e => work(e.sets).length).map(e => norm(e.name)))).size;
const hsPR = hs => hs.reduce((n, x) => n + (S.history.includes(x) ? (prCounts().get(x.id) || 0) : sessPRs(x).length), 0); // séances enregistrées : calcul rapide
const qLog = () => (S.questLog = S.questLog || {}), dLog = () => (S.dungeonLog = S.dungeonLog || {});
function baseAvg(beforeKey) {
  const L = S.history.filter(x => dkey(x.date) < beforeKey).slice(-20);
  const n = L.length || 1;
  return {n: L.length, sets: hsSets(L) / n, reps: hsReps(L) / n, vol: hsVol(L) / n, dur: hsDur(L) / n, ex: hsEx(L.slice(-1))};
}
/* Quête du jour pendant la séance : progression en direct (séances d'aujourd'hui + séries cochées de celle-ci) */
function woQuest(a) {
  try {
    if (!GAME() || !S.history.length) return '';
    const live = {date: new Date().toISOString(), routineName: a.routineName, duration: Math.max(0, Math.round((Date.now() - new Date(a.start)) / 60000)), exercises: a.exercises.map(e => ({...e, sets: e.sets.filter(s => s.done)}))};
    const q = dailyQuest(new Date(), [live]); if (q.rest) return '';
    const pc = Math.min(100, Math.round(q.cur / Math.max(1, q.goal) * 100)), fmt = v => Math.round(v).toLocaleString(LOC());
    return `<div class="row between small" style="margin-top:6px;gap:8px;cursor:pointer" data-act="q-full" data-t="${esc(q.text)}"><span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${q.done ? '✅' : '✨'} ${T('Quête', 'Quest')}${CLN()} ${esc(q.text)}</span><b style="flex:none;color:${q.done ? 'var(--ok)' : 'var(--text)'}">${q.done ? T(`Réussie! +${GOLD.q} Or`, `Done! +${GOLD.q} Gold`) : fmt(q.cur) + ' / ' + fmt(q.goal)}</b></div>${q.done ? '' : `<div class="pbar" style="height:4px;margin-top:4px"><div style="width:${pc}%;background:var(--ok)"></div></div>`}`;
  } catch (e) { return ''; }
}
function dailyQuest(d, extra) { // version mémorisée pendant un affichage (appelée souvent)
  if (d === undefined && extra === undefined) return RC.dq || (RC.dq = dailyQuest0());
  return dailyQuest0(d, extra);
}
/* Routine du jour pour la quête : la séance faite ce jour-là, sinon celle en cours, sinon celle prévue au planning.
   La quête colle à cette routine : pas de pompes un jour de Pull, jamais plus de séries ou d'exercices que la routine en a. */
function questRoutine(d) {
  const k = dkey(d), find = (id, n) => (id && S.routines.find(r => r.id === id)) || (n && S.routines.find(r => norm(r.name) === norm(n))) || null;
  const hs = S.history.filter(x => dkey(x.date) === k);
  if (hs.length) { const h = hs.reduce((a, x) => +new Date(x.date) < +new Date(a.date) ? x : a); return find(h.routineId, h.routineName); }
  if (k !== dkey(new Date())) return cycleOn() ? null : find((S.schedule || [])[dayIdx(d)]);
  const a = S.active; if (a && dkey(a.start) === k) return find(a.routineId, a.routineName);
  const p = weekPlan()[dayIdx(d)]; return p && p.r && p.r.id ? find(p.r.id) : null;
}
function dailyQuest0(d, extra) {
  d = d || new Date(); const k = dkey(d), di = dayIdx(d);
  if (dkey(new Date()) === k) { const p = weekPlan()[di]; if (p && p.rest && !S.history.some(x => dkey(x.date) === k)) return {k, rest: true}; }
  const b = baseAvg(k), u = U(), sd = hashStr('q' + k), vs = u === 'kg' ? 250 : 500, fl = (v, s) => Math.floor(v / s) * s;
  // Routine du jour et dernière fois que tu l'as faite : les objectifs en découlent. goal null = quête qui n'a pas de sens ce jour-là (on prend la suivante).
  const R = questRoutine(d), P = R ? routineSessions(R).filter(x => dkey(x.date) < k).reduce((a, x) => !a || +new Date(x.date) > +new Date(a.date) ? x : a, null) : null;
  const tw = e => setsOf(e).filter(s => s.t !== 'W');
  const nSets = R ? R.exercises.reduce((n, e) => n + tw(e).length, 0) : 0, nEx = R ? new Set(R.exercises.map(e => norm(e.name))).size : 0;
  const pushEx = R ? R.exercises.filter(e => isPushUp(norm(e.name))) : [];
  const pPush = P ? hsPush([P]) : 0, tPush = pushEx.reduce((n, e) => n + tw(e).reduce((m, s) => m + (parseInt(String(s.r || e.reps || '10'), 10) || 10), 0), 0);
  const pReps = P ? sessReps(P) : 0, pVol = P ? sessVol(P) : 0, pDur = Math.min(120, (P && +P.duration) || b.dur || 50);
  const pool = [
    {id: 'sets', ic: qIc('ccheck'), goal: R ? (nSets >= 3 ? nSets : null) : Math.max(12, Math.round(b.sets || 15)), t: ['Complète # séries', 'Complete # sets'], cur: hsSets},
    {id: 'reps', ic: qIc('hash'), goal: R ? (pReps >= 20 ? fl(pReps, 5) : null) : rnd5(Math.max(100, (b.reps || 120) * 1.1), 10), t: ['Fais # répétitions', 'Do # reps'], cur: hsReps},
    {id: 'pr', ic: qIc('trophy'), goal: 1, t: ['Bats # record', 'Break # record'], cur: hsPR},
    {id: 'push', ic: qIc('dumbbell'), goal: pushEx.length ? Math.max(10, fl(pPush || tPush, 5)) : null, t: ['Fais # pompes', 'Do # push-ups'], cur: hsPush},
    {id: 'dur', ic: qIc('timer'), goal: R ? Math.max(20, fl(pDur * 0.9, 5)) : Math.max(45, rnd5(b.dur || 60, 5)), t: ['Entraîne-toi # minutes', 'Train for # minutes'], cur: hsDur},
    {id: 'ex', ic: qIc('book'), goal: R ? (nEx >= 3 ? Math.min(8, nEx) : null) : Math.max(4, Math.min(8, b.ex || 5)), t: ['Fais # exercices différents', 'Do # different exercises'], cur: hsEx},
    {id: 'vol', ic: qIc('hammer'), goal: R ? (pVol >= vs ? fl(pVol, vs) : null) : (b.vol > 0 ? rnd5(b.vol * 1.1, vs) : null), t: [`Soulève # ${u} en tout`, `Lift # ${u} in total`], cur: hsVol}];
  // Quête de cardio (classes d'endurance) : hors de la liste de base pour ne pas changer les quêtes des jours passés
  const hsCardio = hs => Math.round(hs.reduce((a, h) => a + h.exercises.reduce((b2, e) => b2 + e.sets.filter(x => x.u === 'c' && x.done !== false).reduce((c2, x) => c2 + (+x.r || 0), 0), 0), 0));
  const cmin = () => { const L = S.history.filter(x => +new Date(x.date) > Date.now() - 42 * 864e5).map(x => hsCardio([x])).filter(v => v > 0), av = L.length ? L.reduce((a, v) => a + v, 0) / L.length : 20; return {id: 'cmin', ic: qIc('crun'), goal: Math.min(60, Math.max(15, rnd5(av, 5))), t: ['Fais # minutes de cardio', 'Do # minutes of cardio'], cur: hsCardio}; };
  // Quêtes qui demandent un vrai effort (v9.109) : battre sa dernière fois sur un exercice, plus de volume, des étirements
  const exBest = e => Math.max(0, ...work(e.sets).filter(x => x.u !== 's' && x.u !== 'c').map(x => e1rm(x.w, x.r)));
  const over = pin => { // pin : exercice déjà choisi ce jour-là (gardé dans qPick, pour que la vérification du lendemain porte sur le même)
    if (!pin && (!R || !P)) return null;
    const lastWith = n => (P && P.exercises.some(e => exerciseKey(e.name) === exerciseKey(n)) ? P : S.history.filter(x => dkey(x.date) < k && x.exercises.some(e => exerciseKey(e.name) === exerciseKey(n))).pop());
    const L = (pin ? [pin] : [...new Set(R.exercises.map(e => e.name))].filter(n => !isBWEx(n))).map(n => { /* poids du corps : la charge notée n'est qu'un lest */ const PP = lastWith(n), pe = PP && PP.exercises.find(e => norm(e.name) === norm(n)); if (!pe) return null;
      const ws = work(pe.sets).filter(x => x.u !== 's' && x.u !== 'c' && +x.w > 0 && +x.r > 0); if (!ws.length) return null;
      const top = ws.reduce((a, x) => e1rm(x.w, x.r) > e1rm(a.w, a.r) ? x : a); let st = null; if (!pin) try { st = stagnation(n); } catch (e) {}
      return {n, pb: e1rm(top.w, top.r), w: +top.w, r: +top.r, st: !!st}; }).filter(Boolean);
    if (!L.length) return null; const sg = L.filter(x => x.st), C = sg.length ? sg : L, x = C[sd % C.length], wv = (+x.w.toFixed(2)).toLocaleString(LOC());
    const tdS = S.history.filter(h => dkey(h.date) === k).flatMap(h => h.exercises.filter(e => exerciseKey(e.name) === exerciseKey(x.n))).flatMap(e => work(e.sets)).filter(y => y.u !== 's' && y.u !== 'c' && +y.w > 0 && +y.r > 0), tb = tdS.length ? tdS.reduce((a, y) => e1rm(y.w, y.r) > e1rm(a.w, a.r) ? y : a) : null;
    const tbx = tb && e1rm(tb.w, tb.r) <= x.pb + 1e-9 ? [` (aujourd'hui : ${(+(+tb.w).toFixed(2)).toLocaleString(LOC())}×${tb.r}${Math.abs(e1rm(tb.w, tb.r) - x.pb) < 1e-6 ? ', égalité : il faut faire mieux' : ''})`, ` (today: ${(+(+tb.w).toFixed(2)).toLocaleString(LOC())}×${tb.r}${Math.abs(e1rm(tb.w, tb.r) - x.pb) < 1e-6 ? ', a tie: you need to do better' : ''})`] : ['', ''];
    const tie = tb && Math.abs(e1rm(tb.w, tb.r) - x.pb) < 1e-6, tbs = tb && e1rm(tb.w, tb.r) <= x.pb + 1e-9 ? [tie ? 'égalité aujourd\'hui, fais mieux' : `aujourd'hui : ${(+(+tb.w).toFixed(2)).toLocaleString(LOC())}×${tb.r}`, tie ? 'tied today, do better' : `today: ${(+(+tb.w).toFixed(2)).toLocaleString(LOC())}×${tb.r}`] : null;
    return {id: 'over', pk: 'over|' + x.n, ic: qIc('chart'), goal: 1, t: [`Bats ton ${wv}×${x.r} sur ${x.n}${tbx[0]}`, `Beat your ${wv}×${x.r} on ${x.n}${tbx[1]}`], ts: [`Bats ton ${wv}×${x.r}`, `Beat your ${wv}×${x.r}`], sub: [x.n, x.n], note: tbs,
      cur: hs => hs.some(h => h.exercises.some(e => exerciseKey(e.name) === exerciseKey(x.n) && exBest(e) > x.pb + 1e-9)) ? 1 : 0};
  };
  const vst = u === 'kg' ? 50 : 100;
  const volp = pin => { const g = pin > 0 ? pin : P && pVol >= vs ? Math.ceil(pVol * 1.02 / vst) * vst : 0; return g ? {id: 'volp', pk: 'volp|' + g, ic: qIc('hammer'), goal: g, t: [`Soulève plus que la dernière fois : # ${u}`, `Lift more than last time: # ${u}`], cur: hsVol} : null; }; // objectif gardé dans qPick
  const stretch = () => ({id: 'stretch', ic: qIc('yoga'), goal: 1, t: ['Fais une séance d\'étirements', 'Do a stretching session'], cur: () => (S.stretchLog || []).filter(x => dkey(x.date) === k).length});
  const NEWQ = {over, volp, stretch};
  const byId = id => id === 'cmin' ? cmin() : String(id).startsWith('over|') ? over(String(id).slice(5)) : String(id).startsWith('volp|') ? volp(+String(id).slice(5)) : NEWQ[id] ? NEWQ[id]() : pool.find(x => x.id === id && x.goal != null);
  const today = dkey(new Date()) === k; let qp = (S.qPick || {})[k];
  if (today && R && qp && !qLog()[k] && (S.qPickR || {})[k] && S.qPickR[k] !== R.id) qp = null; // quête choisie pour la routine prévue, mais tu en fais une autre : on la rechoisit pour celle-ci
  if (today && qp && String(qp).startsWith('over|') && !qLog()[k] && isBWEx(String(qp).slice(5))) qp = null; // ancienne quête sur un exercice au poids du corps : on la rechoisit
  if (today && R && qp && String(qp).startsWith('over|')) { const n = norm(String(qp).slice(5)); // quête choisie pour une autre routine (prévue Push B, faite Push A) : impossible à réussir, on la rechoisit
    if (!R.exercises.some(e => norm(e.name) === n) && !S.history.some(x => dkey(x.date) === k && x.exercises.some(e => norm(e.name) === n)) && !(S.active && S.active.exercises.some(e => norm(e.name) === n))) { delete S.qPick[k]; qp = null; } }
  let q = qp ? byId(qp) : null;
  if (!q) {
    // Ta classe oriente la quête du jour (7 jours sur 10) ; une fois choisie, la quête du jour ne change plus.
    const ck = today && GAME() ? clsCur() : '';
    if (today) { // nouvelles quêtes : plus de « entraîne-toi X minutes » ni de séries à compter, seulement des défis qui demandent un effort
      if (false && ck && (sd >> 4) % 10 < 7) { /* 12.53.0 : la classe n'oriente plus la quête du jour */ const pref = [...new Set(pclParts(ck).flatMap(x => CLS_Q2[x] || []))]; for (let n = 0; n < pref.length && !q; n++) q = byId(pref[(sd + n) % pref.length]) || null; }
      const rec = S.history.filter(x => +new Date(x.date) > Date.now() - 28 * 864e5), noW = !R && !rec.some(x => x.exercises.some(e => !isCardio(e) && work(e.sets).some(s => s.u !== 'c' && +s.r > 0))), run = rec.some(x => hsCardio([x]) > 0);
      const L = noW && run ? ['cmin', 'cmin', 'stretch', 'cmin'] : noW ? ['stretch'] : ['over', 'pr', 'volp', 'over', 'stretch', 'push']; /* 12.294.0 : que du cardio ou que des étirements = une quête qu'il peut réussir */ for (let n = 0; n < L.length && !q; n++) q = byId(L[(sd + n) % L.length]) || null;
    }
    if (!q) { let i = sd % pool.length; for (let n = 0; n < pool.length && pool[i].goal == null; n++) i = (i + 1) % pool.length; q = pool[i]; }
    if (today) { const P = S.qPick = S.qPick || {}; P[k] = q.pk || q.id; const PR_ = S.qPickR = S.qPickR || {}; PR_[k] = R ? R.id : ''; Object.keys(PR_).forEach(d0 => { if (d0 < dkey(new Date(Date.now() - 60 * 864e5))) delete PR_[d0]; }); Object.keys(P).forEach(d0 => { if (d0 < dkey(new Date(Date.now() - 60 * 864e5))) delete P[d0]; }); }
  }
  const hs = S.history.filter(x => dkey(x.date) === k).concat(extra || []), cur = q.cur(hs);
  return {k, ...q, rid: (S.qPickR || {})[k], cur, done: cur >= q.goal, text: T(q.t[0], q.t[1]).replace('#', q.goal.toLocaleString(LOC()))};
}
/* Note la quête du jour et le défi de la semaine quand ils sont réussis. Renvoie ce qui vient d'être accompli. */
/* Quêtes ratées : −100 XP chacune (−10 avant la v9.40). Une quête est ratée si c'était un jour d'entraînement prévu et qu'elle n'a pas été accomplie.
   On compte seulement à partir du jour où cette règle existe (S.qStart), jamais en arrière. */
const QFAIL_XP = 100; // les anciennes quêtes ratées (valeur 1, avant la v9.40) gardent −10 XP
const qfXP = v => v === 1 || v === true ? 10 : +v || 0;
const qFailSum = (o, f) => Object.keys(o || {}).filter(f || (() => true)).reduce((a, k) => a + qfXP(o[k]), 0);
const qFail = () => (S.qFail = S.qFail || {});
const qfMsg = () => { const k = dkey(new Date(Date.now() - 864e5)); return ecoOld(k) ? T(`Quête d'hier ratée : −${qfXP(qFail()[k])} XP.`, `Yesterday's quest failed: −${qfXP(qFail()[k])} XP.`) : T('Quête d\'hier ratée. Celle d\'aujourd\'hui compte aussi contre le boss du mois.', 'Yesterday\'s quest was missed. Today\'s also counts against the boss of the month.'); }; // économie v2 : plus de pénalité d'XP
function plannedDay(d) {
  const i = dayIdx(d);
  if (cycleOn()) return !!(S.cycle && S.cycle.days && S.cycle.days[i]);
  const v = S.schedule && S.schedule[i]; return !!v && v !== 'rest' && S.routines.some(r => r.id === v);
}
function qUnfair(q, d) { // la quête ne pouvait pas être réussie avec la séance faite ce jour-là
  try { const k = dkey(d), R = questRoutine(d), hs = S.history.filter(x => dkey(x.date) === k);
    if (q.rid && R && q.rid !== R.id) return true;
    if (q.id === 'over' && q.pk) { const n = norm(String(q.pk).slice(5)); return !hs.some(h => h.exercises.some(e => norm(e.name) === n)) && !(R && R.exercises.some(e => norm(e.name) === n)); }
  } catch (e) {} return false;
}
function qFailFix() { // une fois : on rend les −100 XP des quêtes ratées qui visaient une autre routine (bug corrigé en 9.161)
  if (S.qfFix1) return; S.qfFix1 = 1; let n = 0;
  Object.keys(qFail()).forEach(k => { const d = new Date(k + 'T12:00:00'); if (Date.now() - d > 60 * 864e5 || !S.history.some(x => dkey(x.date) === k)) return; if (qUnfair(dailyQuest(d), d)) { delete S.qFail[k]; n++; } });
  save(); if (n) setTimeout(() => notice(T(`${n} quête${n > 1 ? 's' : ''} ratée${n > 1 ? 's' : ''} par erreur : ${n * QFAIL_XP} XP rendus`, `${n} quest${n > 1 ? 's' : ''} failed by mistake: ${n * QFAIL_XP} XP returned`)), 2500);
}
function syncQuestFails() {
  try { qFailFix(); } catch (e) {}
  if (!S.history.length) return;
  const today = dkey(new Date());
  if (!S.qStart) { S.qStart = today; save(); return; }
  const d = new Date(S.qChk && S.qChk > S.qStart ? S.qChk : S.qStart); d.setHours(12, 0, 0, 0);
  let changed = false;
  for (let n = 0; n < 60 && dkey(d) < today; n++, d.setDate(d.getDate() + 1)) {
    const k = dkey(d); if (k < S.qStart || qLog()[k] || qFail()[k] || (S.qSafe && S.qSafe[k])) continue;
    const trained = S.history.some(x => dkey(x.date) === k);
    if (!plannedDay(d) && !trained) continue;
    const dq = dailyQuest(new Date(d)); if (dq.done) { qLog()[k] = new Date(d).toISOString(); changed = true; continue; }
    if (trained && qUnfair(dq, d)) continue; // quête qui visait une autre routine que celle faite ce jour-là : pas de pénalité
    qFail()[k] = QFAIL_XP; changed = true;
  }
  if (S.qChk !== today) { S.qChk = today; changed = true; }
  if (changed) save();
}
/* Supprimer une séance = comme si elle n'avait jamais existé : on retire aussi les quêtes, donjon, boss, coffre et bonus qu'elle avait donnés */
function forgetSession(hid) {
  const h = S.history.find(x => x.id === hid); if (!h) return;
  S.history = S.history.filter(x => x.id !== hid); hTomb([hid]); RC = {}; DV++;
  const k = dkey(new Date(h.date)), today = dkey(new Date()), d = new Date(k + 'T12:00');
  // quête du jour
  if (qLog()[k] && !dailyQuest(new Date(d)).done) { delete qLog()[k]; if (k < today && k >= (S.qStart || '') && (plannedDay(d) || S.history.some(x => dkey(x.date) === k))) qFail()[k] = QFAIL_XP; }
  // défi de la semaine
  const wk = calendarWeekKey(d); if (dLog()[wk] && !weekDungeon0(d).done) { delete dLog()[wk]; S.chests = (S.chests || []).filter(c => !(c.id === 'dg' + wk && !c.open)); }
  // boss du mois (si c'est cette séance qui l'avait vaincu)
  const mk = k.slice(0, 7), bl = bLog()[mk]; if (bl && bl.d && !bl.f && dkey(new Date(bl.d)) === k) { delete bLog()[mk]; if (S.boss && S.boss.k === mk) delete S.boss.done; } trkForget(mk, k);
  goldRevert('w' + hid); goldRevert('alift:' + hid); goldRevert('acardio:' + hid); // l'Or de cette séance
  // coffre de cette séance
  const ch = (S.chests || []).find(c => c.id === hid); if (ch) S.chests = S.chests.filter(c => c.id !== hid);
  // bonus d'XP liés à cette séance (coffre, double XP) et événements qui ne sont plus réussis
  RC = {}; DV++; const evs = typeof eventsAround === 'function' ? eventsAround() : [];
  S.xpb = (S.xpb || []).filter(x => { if (['chest', 'x2', 'cls', 'pow', 'tal', 'attr', 'back'].includes(x.k) && x.id === hid) return false; if (x.k === 'act' && (x.id === 'lift:' + hid || x.id === 'cardio:' + hid)) return false; /* 12.289.0 : l'XP de classe, de retour et d'activité part aussi avec la séance supprimée */ if (x.k === 'ev') { const e = evs.find(y => y.id === x.id); if (e && e.q && evProg(e) < e.q.g) { if (x.g) S.gold = Math.max(0, goldN() - x.g); return false; } } return true; });
  RC = {}; DV++; prcMemo = null;
}
/* Le coffre au bout du défi de la semaine (9.192) : chaque séance de la semaine ouvre une salle ; au bout, un coffre épique, à ouvrir comme ceux de fin de séance */
const DG_ROOMS = [["la Fosse aux chaînes", "the Chain Pit"], ["le Couloir des échos", "the Hall of Echoes"], ["la Crypte des runes éteintes", "the Crypt of Dead Runes"], ["la Salle du brouillard", "the Fog Chamber"], ["le Puits sans fond", "the Bottomless Well"], ["l'Armurerie rouillée", "the Rusted Armory"], ["le Pont de cordes", "the Rope Bridge"], ["la Chapelle noyée", "the Drowned Chapel"], ["la Galerie des statues", "the Statue Gallery"], ["le Nid des chauves-souris", "the Bat Roost"], ["la Forge froide", "the Cold Forge"], ["l'Escalier qui tourne", "the Turning Stair"]], DG_LAST = ["la Salle du coffre", "the Vault"];
function dgRoom(dg, i) { if (i >= dg.goal - 1) return DG_LAST; const o = hashStr('room' + dg.k) % DG_ROOMS.length; return DG_ROOMS[(o + i * 5) % DG_ROOMS.length]; }
function dgLine(big) { // la progression du donjon, affichée avec les coffres de séance
  if (!GAME()) return ''; const dg = weekDungeon(), n = Math.min(dg.cur, dg.goal);
  const rooms = Array.from({length: dg.goal}, (_, i) => `<i class="${i < n ? 'on' : ''}${i === dg.goal - 1 ? ' dgl' : ''}" title="${esc((r => T(r[0], r[1]))(dgRoom(dg, i)))}"></i>`).join(''), nx = dg.done ? null : dgRoom(dg, n);
  return `<div class="dgline${big ? ' big' : ''}"><div class="row between small"><b>${T('Défi de la semaine', 'Weekly challenge')}</b><span class="muted">${dg.done ? T('terminé', 'cleared') : T(`salle ${n} / ${dg.goal}`, `room ${n} / ${dg.goal}`)}</span></div><div class="dgrooms">${rooms}</div>${nx ? `<div class="small dgnext">${T('Prochaine salle', 'Next room')}${CLN()} <b>${esc(T(nx[0], nx[1]).replace(/^./, c => c.toUpperCase()))}</b></div>` : ''}<div class="small muted">${dg.done ? T('Coffre du défi gagné cette semaine. Le défi revient lundi.', 'Challenge chest won this week. The challenge comes back on Monday.') : T('Chaque séance ouvre une salle. Certaines cachent un trésor… d\'autres rien du tout. Au bout : un coffre mystère.', 'Each workout opens a room. Some hide a treasure… others nothing at all. At the end: a mystery chest.')}</div></div>`;
}
const dgGold = dg => 50 + hashStr('dgg' + dg.k) % 101; /* 50 à 150 Or, la surprise du bout */
function dgChest(dg) {
  try { S.chests = S.chests || []; const id = 'dg' + dg.k; if (S.chests.some(c => c.id === id)) return null;
    const h = hashStr('dgc' + dg.k) % 100, rr = h < 15 ? 3 : h < 55 ? 2 : 1, c = chestFill({id, t: Date.now(), open: false, dg: 1, noxp: 1}, rr); /* coffre mystère : rare, épique ou légendaire */ /* le donjon paie en Or (économie v2) */ // même contenu qu'un coffre de séance de cette rareté
    S.chests.push(c); return c; } catch (e) { return null; }
}
function syncSystem() {
  syncQuestFails();
  const out = {}, q = dailyQuest(), dg = weekDungeon();
  if (q.done && !qLog()[q.k]) { qLog()[q.k] = new Date().toISOString(); out.quest = q; goldAdd('q' + q.k, GOLD.q); }
  if (dg.done && !dLog()[dg.k]) { dLog()[dg.k] = new Date().toISOString(); out.dungeon = dg; out.dgChest = dgChest(dg); if (dg.hard) giveGold('dgh', dg.k, GOLD2.dgh, ''); out.dgGold = dgGold(dg); goldAdd('d' + dg.k, out.dgGold); }
  if (potDgCheck(dg).length) save();
  const bw = trkSync(); if (bw.length) { out.boss = bw; try { sfx(MB_SND[bossMon(trkK())], .6); sfx('kill', 1.6); } catch (e) {} }
  if (out.quest || out.dungeon || out.boss) save();
  return out;
}
function questPenalty() {
  const y = new Date(); y.setDate(y.getDate() - 1);
  return !!qFail()[dkey(y)];
}
function weekDungeon() { return RC.wd || (RC.wd = weekDungeon0()); }
function weekDungeon0(ref) {
  const ws = new Date(calendarWeekKey(ref || new Date()) + 'T00:00:00'), k = dkey(ws), // semaine du jeu : toujours du lundi au dimanche, comme le raid, les ligues et le pouvoir
    sd = hashStr('d' + k), u = U();
  const past = S.history.filter(x => x.date < ws.toISOString() && +new Date(x.date) > +ws - 56 * 864e5), wkN = 8;
  const per = past.length / wkN;
  const pool = [
    {id: 'n', ic: qIc('dumbbell'), goal: Math.max(2, Math.min(6, Math.ceil(per || 3))), t: ['Termine # séances cette semaine', 'Finish # workouts this week'], cur: hsS => hsS.length},
    {id: 'sets', ic: qIc('ccheck'), goal: rnd5(Math.max(40, hsSets(past) / wkN * 1.1), 5), t: ['Complète # séries cette semaine', 'Complete # sets this week'], cur: hsSets},
    {id: 'pr', ic: qIc('trophy'), goal: 3, t: ['Bats # records cette semaine', 'Break # records this week'], cur: hsPR},
    {id: 'dur', ic: qIc('timer'), goal: Math.max(180, rnd5(hsDur(past) / wkN * 1.1, 15)), t: ['Accumule # d\'entraînement', 'Log # of training'], cur: hsDur, fmt: v => hm(v)}];
  if (hsVol(past) > 0) pool.push({id: 'vol', ic: qIc('hammer'), goal: rnd5(hsVol(past) / wkN * 1.1, u === 'kg' ? 500 : 1000), t: [`Soulève # ${u} cette semaine`, `Lift # ${u} this week`], cur: hsVol});
  const DOOR = {n: ['Porte de l\'endurance', 'Door of endurance'], sets: ['Porte de la forge', 'Door of the forge'], pr: ['Porte du champion', 'Door of the champion'], dur: ['Porte du temps', 'Door of time'], vol: ['Porte du titan', 'Door of the titan']};
  const d1 = pool[sd % pool.length], d2 = pool[(sd % pool.length + 1 + (sd >>> 4) % (pool.length - 1)) % pool.length], pk = S.dgPick && S.dgPick[k], pick = pk && (pk.id || pk), pkT = pk && (pk.t || Date.now()) || 0; // ancien choix sans date : on laisse changer
  const hardG = x => x.id === 'pr' ? x.goal + 2 : x.id === 'n' ? x.goal + 1 : rnd5(x.goal * 1.4, x.id === 'vol' ? (u === 'kg' ? 500 : 1000) : x.id === 'dur' ? 15 : 5), d2h = {...d2, goal: hardG(d2), hard: 1};
  const hard = false, g = pool[0], doors = [d1, d2h].map(x => ({id: x.id, hard: !!x.hard, n: (x.hard ? T('Porte difficile · ', 'Hard door · ') : '') + T(DOOR[x.id][0], DOOR[x.id][1]), t: T(x.t[0], x.t[1]).replace('#', (x.fmt || (v => Math.round(v).toLocaleString(LOC())))(x.goal))})), hsW = S.history.filter(x => +new Date(x.date) >= +ws && +new Date(x.date) < +ws + 7 * 864e5), cur = g.cur(hsW);
  const fmt = g.fmt || (v => Math.round(v).toLocaleString(LOC()));
  const left = 7 - dayIdx(new Date());
  const rk = RKS[Math.min(5, sd % 3 + RKS.indexOf(hunterRankBase()))] || 'C';
  return {k, ...g, hard, cur, done: cur >= g.goal, fmt, left, rk, doors: [], picked: true, canSwap: !!pick && !S.history.some(x => +new Date(x.date) > pkT && +new Date(x.date) >= +ws), text: T(g.t[0], g.t[1]).replace('#', fmt(g.goal))};
}
const hunterRankBase = () => { const r = hunter().rk; return RKS.includes(r) ? r : 'S'; };
const sysBar = (cur, goal) => `<div class="goal sysbar" style="margin:8px 0 4px"><div style="width:${Math.min(100, Math.round(cur / Math.max(1, goal) * 100))}%"></div></div>`;
/* « Quoi battre » : pour chaque exercice fait aujourd'hui, ce qu'il fallait dépasser pour que ce soit un record */
function prExplain() {
  const k = dkey(new Date()), today = S.history.filter(x => dkey(x.date) === k);
  if (!today.length) return `<p class="muted">${T('Aucune séance enregistrée aujourd\'hui. Fais ta séance, et une série qui bat ton meilleur validera la quête.', 'No workout logged today. Do your workout, and a set that beats your best will complete the quest.')}</p>`;
  const rows = [];
  today.forEach(h => h.exercises.forEach(e => {
    const ws = work(e.sets).filter(s => s.u !== 's' && s.u !== 'c'); if (!ws.length) return;
    const t = +new Date(h.date), cur = prScore(ws, t); let pv = null, nPrev = 0;
    S.history.filter(x => x.date < h.date).forEach(x => x.exercises.forEach(y => { if (exerciseKey(y.name) === exerciseKey(e.name)) { const w2 = work(y.sets).filter(s => s.u !== 's'); if (w2.length) { nPrev++; pv = prMerge(pv, prScore(w2, +new Date(x.date))); } } }));
    const ok = pv && prBeat(cur, pv); let why;
    if (!pv) why = T('Première fois : pas encore de record à battre.', 'First time: no record to beat yet.');
    else {
      const parts = [];
      if (cur.v > 0) parts.push(T(`1RM estimé ${Math.round(cur.v)} (ton meilleur : ${Math.round(pv.v)})`, `Est. 1RM ${Math.round(cur.v)} (your best: ${Math.round(pv.v)})`));
      Object.keys(cur.wr).forEach(w => { const p = bestAtW(pv, w, cur.wr[w].t); if (p != null) parts.push(T(`${w} ${U()} : ${cur.wr[w].r} reps (ton meilleur à ce poids, 3 derniers mois : ${p})`, `${w} ${U()}: ${cur.wr[w].r} reps (your best at this weight, last 3 months: ${p})`)); else if (pv.wr[w]) parts.push(T(`${w} ${U()} : pas fait à ce poids dans les 3 derniers mois`, `${w} ${U()}: not done at this weight in the last 3 months`)); else parts.push(T(`${w} ${U()} : jamais fait avant à ce poids`, `${w} ${U()}: never done at this weight before`)); });
      if (cur.b > 0) parts.push(T(`poids du corps : ${cur.b} reps (ton meilleur : ${pv.b || '—'})`, `bodyweight: ${cur.b} reps (your best: ${pv.b || '—'})`));
      if (cur.vol.n > 1) { const vb = volBest(pv, cur.vol), cv = cur.vol.v > 0 ? cur.vol.v : cur.vol.b, un = cur.vol.v > 0 ? U() : 'reps'; if (cv > 0) parts.push(vb != null ? T(`volume ${Math.round(cv)} ${un} en ${cur.vol.n} séries (ton meilleur, 3 derniers mois : ${Math.round(vb)})`, `volume ${Math.round(cv)} ${un} in ${cur.vol.n} sets (your best, last 3 months: ${Math.round(vb)})`) : T(`volume : pas de séance comparable (${cur.vol.n} séries ou plus) dans les 3 derniers mois`, `volume: no comparable workout (${cur.vol.n}+ sets) in the last 3 months`)); }
      why = parts.join(' · ');
    }
    /* Objectif concret pour la prochaine fois (en tenant compte d'aujourd'hui), dans ta zone de reps */
    const nx = prMerge(pv, cur), now2 = Date.now(), cand = [];
    const tr = (e.target && e.target.reps) || ((S.routines.flatMap(r => r.exercises || []).find(x => exerciseKey(x.name) === exerciseKey(e.name)) || {}).reps), rg = repRange(tr || ''), hi = rg ? rg[1] : 15;
    const add = (txt, r, pri) => { if (r > 0 && !cand.some(c => c.txt === txt)) cand.push({txt, r, pri}); };
    const ks = Object.keys(cur.wr).sort((x, y) => +y - +x);
    ks.slice(0, 2).forEach(w => { const bb = bestAtW(nx, w, now2); if (bb != null) add(`${w} ${U()} × ${bb + 1}`, bb + 1, 1); });
    { const c = cur.vol, vb = volBest(nx, {...c, t: now2});
      if (vb != null && c.n > 1) { if (c.v > 0 && ks.length === 1 && c.b === 0) { const W = +ks[0], tot = Math.floor(vb / W + 1e-9) + 1; add(T(`${c.n} séries à ${W} ${U()} pour ${tot} reps au total`, `${c.n} sets at ${W} ${U()} for ${tot} total reps`), Math.ceil(tot / c.n), 2); }
        else if (c.v === 0 && c.b > 0) add(T(`${c.n} séries pour ${vb + 1} reps au total`, `${c.n} sets for ${vb + 1} total reps`), Math.ceil((vb + 1) / c.n), 2); } }
    if (cur.v > 0) { const W = +ks[0], st = isDB(e.name) && +S.settings.dbStep > 0 ? +S.settings.dbStep : Math.max(incFor(e.name) || 0, U() === 'kg' ? 2 : 5);
      for (let k = 1; k <= 3; k++) { const Wn = Math.round((W + st * k) * 100) / 100, bb = bestAtW(nx, String(Wn), now2), rE = Math.max(1, Math.floor(30 * (nx.v / Wn - 1) + 1e-9) + 1), r = bb != null ? Math.min(bb + 1, rE) : rE;
        if (r <= hi) { add(`${Wn} ${U()} × ${r}`, r, 3); break; } } }
    if (cur.b > 0) add(`${(nx.b || cur.b) + 1} reps`, (nx.b || cur.b) + 1, 1);
    const inR = cand.filter(c => c.r <= hi).sort((a, b) => a.pri - b.pri), outR = cand.filter(c => c.r > hi).sort((a, b) => a.r - b.r);
    const goals = (inR.length ? inR : outR).slice(0, 3).map(c => c.txt);
    const goal = goals.length ? `<div class="small prgoal">🎯 ${T('Prochaine fois, fais', 'Next time, do')} <b>${esc(goals[0])}</b>${goals.length > 1 ? ` <span class="muted">(${T('ou', 'or')} ${goals.slice(1).map(esc).join(` ${T('ou', 'or')} `)})</span>` : ''}</div>` : '';
    rows.push(`<div class="prx ${ok ? 'ok' : ''}"><b>${ok ? '🏆' : '·'} ${esc(e.name)}</b>${goal}<div class="small muted" style="margin-top:4px">${T('Détail', 'Details')}${CLN()} ${esc(why)}</div></div>`);
  }));
  return rows.join('');
}
function questCard(compact) {
  if (!S.history.length && compact) return '';
  const q = dailyQuest(), dg = weekDungeon(), pen = questPenalty();
  const qh = q.rest
    ? `<div class="qrow" data-gq="q"><span class="qic">${qIc('moon')}</span><div style="flex:1"><b>${T('Jour de repos', 'Rest day')}</b><div class="small muted">${T('La Guilde te laisse récupérer aujourd\'hui. Pas de quête.', 'The Guild lets you rest today. No quest.')}</div></div></div>`
    : `<div class="qrow" data-gq="q"><span class="qic">${q.ic}</span><div style="flex:1;min-width:0"><b>${esc(q.text)}</b>${q.id === 'pr' ? ` <button class="linkbtn small" data-act="pr-why">${ic('search', 14)} ${T('Quoi battre?', 'What to beat?')}</button>` : ''}${sysBar(q.cur, q.goal)}<div class="row between small muted"><span>${Math.min(q.cur, q.goal).toLocaleString(LOC())} / ${q.goal.toLocaleString(LOC())}</span><span>${q.done ? `<b style="color:var(--ok)">${T('ACCOMPLIE', 'COMPLETE')}</b>` : `+${GOLD.q} ${T('Or', 'Gold')}`}</span></div></div></div>`;
  const dh = `<div class="qrow" data-gq="d" style="margin-top:12px"><span class="qic">${rkBadge(dg.rk, 'mrk lvrk')}</span><div style="flex:1;min-width:0"><b>${T('Défi de rang', 'Rank')} ${dg.rk}${T('', ' challenge')} · ${esc(dg.text)}</b>${!dg.picked && !dg.done && GAME() ? `<div class="small muted" style="margin:6px 0 4px">${T('Choisis ton défi pour cette semaine :', 'Pick your challenge for this week:')}</div><div class="rdatks">${dg.doors.map(d => `<button class="rdatk${d.hard ? ' dghard' : ''}" data-act="dg-pick" data-k="${dg.k}" data-id="${d.id}"${d.hard ? ' data-h="1"' : ''}><b>${esc(d.n)}</b><span class="small muted">${esc(d.t)}</span><span class="small" style="color:${d.hard ? '#f59e0b' : 'var(--accent)'};font-weight:700">${d.hard ? T(`+${GOLD.dg + GOLD2.dgh} Or et un meilleur coffre`, `+${GOLD.dg + GOLD2.dgh} Gold and a better chest`) : T(`+${GOLD.dg} Or et un coffre`, `+${GOLD.dg} Gold and a chest`)}</span></button>`).join('')}</div>` : ''}${dgMap(dg)}${dg.canSwap && !dg.done ? `<button class="linkbtn small" data-act="dg-swap" data-k="${dg.k}">${T('Changer de défi', 'Change challenge')}</button>` : ''}<div class="row between small muted"><span>${dg.fmt(Math.min(dg.cur, dg.goal))} / ${dg.fmt(dg.goal)}</span><span>${dg.done ? `<b style="color:var(--ok)">${T('DONJON NETTOYÉ', 'DUNGEON CLEARED')}</b>` : `${dg.left} ${T('j restants', 'days left')} · +${dg.hard ? 900 : 500} XP`}</span></div></div></div>`;
  const open = compact === 'full' || compact === 'inner' || compact === 'day' || S.settings.qOpen === true, bo = trk();
  const pc = (a, b) => Math.min(100, Math.round(a / Math.max(1, b) * 100));
  const chip = (ic, label, pct, done) => `<span class="qchip ${done ? 'ok' : ''}" data-gsec="quests"><span class="qci">${ic}</span><span>${label}</span><i><b style="width:${done ? 100 : pct}%"></b></i></span>`;
  const head = compact === 'full' ? `<div class="sysh" style="margin:0">[ ${T('QUÊTES', 'QUESTS')} ]</div>` : `<button class="qhead" data-act="q-tog" aria-expanded="${open}"><span class="sysh" style="margin:0">[ ${T('QUÊTES', 'QUESTS')} ]</span><span class="qchev">${open ? '▴' : '▾'}</span></button>`;
  if (!open) return `<div class="card sysw qcard qmin">${head}<div class="qchips">
      ${q.rest ? chip(qIc('moon'), T('Repos', 'Rest'), 100, true) : chip(q.ic, T('Quête', 'Quest'), pc(q.cur, q.goal), q.done)}
      ${bo ? chip(qIc('skull'), T('Boss', 'Boss'), pc(bo.hp - bo.left, bo.hp), bo.done) : ''}</div>
      ${pen && !q.rest ? `<div class="small" style="margin-top:8px;color:var(--warm)">⚠️ ${qfMsg()}</div>` : ''}</div>`;
  if (compact === 'inner' || compact === 'day') return `${qh}${pen && !q.rest ? `<div class="small" style="margin-top:8px;color:var(--warm)">⚠️ ${qfMsg()}</div>` : ''}${compact === 'day' ? '' : bossRow()}`; /* 12.127.0 : « day » = onglet Jour du Tableau des quêtes */
  return `<div class="card sysw qcard">${head}<div style="height:10px"></div>${qh}
    ${pen && !q.rest ? `<div class="small" style="margin-top:8px;color:var(--warm)">⚠️ ${qfMsg()}</div>` : ''}
    ${bossRow()}</div>`;
}
