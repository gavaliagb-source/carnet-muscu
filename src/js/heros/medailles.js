/* ----- Médailles ----- */
const isBench = n => /couche|bench press/.test(n) && !/inclin|declin|haltere|dumbbell|smith|serre|close|guillotine|floor/.test(n);
const isSquat = n => /squat/.test(n) && !/goblet|split|bulgar|hack|front|avant|sissy|jump|saut|haltere|dumbbell|smith|pistol|bosu|overhead|wall|band/.test(n);
const isDead = n => /souleve de terre|deadlift/.test(n) && !/roumain|romanian|jambes tendues|stiff|haltere|dumbbell|trap|hex/.test(n);
const isOHP = n => /militaire|military press|overhead press|developpe debout|strict press/.test(n) && !/haltere|dumbbell|machine|smith|assis|seated|arnold/.test(n);
const isPushUp = n => /pompe|push.?up/.test(n) && !/machine|bande|band/.test(n);
const isPullUp = n => /traction|pull.?up|chin.?up/.test(n) && !/poulie|lat|assist|machine|band|bande|tirage/.test(n);
const RKS = ['E', 'D', 'C', 'B', 'A', 'S'], RKC = {E: '#9aa3ad', D: '#4ade80', C: '#38bdf8', B: '#a78bfa', A: '#fb923c', S: '#f43f5e', 'S+': '#f5c542', M: '#8b5cf6'};
const MCATS = [['n', ['Les débuts', 'The beginning']], ['cst', ['Constance', 'Consistency']], ['str', ['Force', 'Strength']], ['vol', ['Volume et endurance', 'Volume & endurance']], ['qst', ['Quêtes spéciales', 'Special quests']], ['car', ['Cardio', 'Cardio']], ['sys', ['La Guilde', 'The Guild']]];
function medalDefs() {
  const kg = U() === 'kg', u = U();
  const L = (key, cat, ic, fr, en, arr, kgArr, sub) => { const a = kg ? kgArr : arr; return a.map((v, i) => ({id: key + v, ic, g: key, v, cat, rk: RKS[Math.min(5, a.length === 1 ? 0 : Math.round(i / (a.length - 1) * 5))], t: (x => v === 1 && /^#/.test(fr) ? x.replace(/(\p{L}{3,})s\b/gu, '$1') : x)(T(fr.replace('#', v.toLocaleString(LOC())), en.replace('#', v.toLocaleString(LOC())))), s: sub ? T(sub[0], sub[1]) : ''})); };
  const one = (id, g, v, cat, ic, rk, fr, en, sub) => ({id, g, v, cat, ic, rk, t: T(fr, en), s: sub ? T(sub[0], sub[1]) : ''});
  return [
    one('n1', 'n', 1, 'n', '🏋️', 'E', 'Premier pas', 'First step', ['Ta toute première séance', 'Your very first workout']),
    ...L('n', 'n', '🏋️', '# séances', '# workouts', [10, 25, 50, 100, 250, 500, 1000], [10, 25, 50, 100, 250, 500, 1000]),
    ...L('wk', 'cst', '🔥', '# semaines de suite', '# weeks in a row', [4, 8, 12, 26, 52, 104], [4, 8, 12, 26, 52, 104]),
    ...L('day', 'cst', '📅', '# jours d\'entraînement de suite', '# training days in a row', [3, 5, 7, 14], [3, 5, 7, 14]),
    ...L('mon', 'cst', '🗓️', '# séances en un mois', '# workouts in one month', [12, 16, 20, 25], [12, 16, 20, 25]),
    ...L('yr', 'cst', '🏅', '# séances en une année', '# workouts in one year', [50, 100, 150, 200, 250], [50, 100, 150, 200, 250]),
    one('back1', 'back', 1, 'cst', '🔁', 'D', 'Le retour de l\'aventurier', 'The adventurer returns', ['Revenir après 2 semaines de pause', 'Come back after a 2-week break']),
    ...L('bp', 'str', '🛏️', `# ${u} au développé couché`, `# ${u} bench press`, [135, 185, 225, 275, 315, 405], [60, 80, 100, 120, 140, 180]),
    ...L('sq', 'str', '🦵', `# ${u} au squat`, `# ${u} squat`, [135, 225, 315, 405, 495], [60, 100, 140, 180, 220]),
    ...L('dl', 'str', '⛓️', `# ${u} au soulevé de terre`, `# ${u} deadlift`, [135, 225, 315, 405, 495, 585], [60, 100, 140, 180, 220, 260]),
    ...L('ohp', 'str', '⬆️', `# ${u} au développé militaire`, `# ${u} overhead press`, [95, 135, 185, 225], [40, 60, 80, 100]),
    ...L('b3', 'str', '👑', `Club des # ${u}`, `# ${u} club`, [500, 750, 1000, 1200, 1500], [225, 340, 450, 545, 680], ['Couché + squat + soulevé de terre', 'Bench + squat + deadlift']),
    ...L('vol', 'vol', '🏗️', `# ${u} soulevées au total`, `# ${u} lifted in total`, [100000, 500000, 1000000, 5000000, 10000000], [50000, 250000, 500000, 2500000, 5000000]),
    ...L('svol', 'vol', '⚡', `# ${u} en une seule séance`, `# ${u} in a single workout`, [10000, 20000, 30000, 40000], [5000, 10000, 15000, 20000]),
    ...L('hr', 'vol', '⏱️', '# heures d\'entraînement', '# hours of training', [10, 50, 100, 250, 500, 1000], [10, 50, 100, 250, 500, 1000]),
    ...L('sets', 'vol', '✅', '# séries complétées', '# sets completed', [100, 500, 1000, 5000, 10000], [100, 500, 1000, 5000, 10000]),
    ...L('reps', 'vol', '🔢', '# répétitions au total', '# total reps', [1000, 10000, 50000, 100000, 250000], [1000, 10000, 50000, 100000, 250000]),
    ...L('long', 'vol', '⏳', 'Donjon interminable × #', 'Endless dungeon × #', [1, 10, 25], [1, 10, 25], ['Séances de 90 min ou plus', 'Workouts of 90 min or more']),
    one('pr1', 'pr', 1, 'qst', '🏆', 'E', 'Premier record battu', 'First record broken'),
    ...L('pr', 'qst', '🏆', '# records battus', '# records broken', [10, 50, 100, 250, 500], [10, 50, 100, 250, 500]),
    ...L('night', 'qst', '🌙', 'Aventurier de nuit × #', 'Night adventurer × #', [1, 25, 100], [1, 25, 100], ['Séances commencées après 21 h', 'Workouts started after 9 PM']),
    ...L('early', 'qst', '✨', 'Lève-tôt × #', 'Early bird × #', [1, 25, 100], [1, 25, 100], ['Séances commencées avant 7 h', 'Workouts started before 7 AM']),
    ...L('wknd', 'qst', '🎯', 'Guerrier du week-end × #', 'Weekend warrior × #', [10, 50, 100], [10, 50, 100], ['Séances le samedi ou le dimanche', 'Workouts on Saturday or Sunday']),
    ...L('ex', 'qst', '📚', 'Arsenal de # exercices', 'Arsenal of # exercises', [10, 25, 50, 100], [10, 25, 50, 100], ['Exercices différents essayés', 'Different exercises tried']),
    ...L('push', 'qst', '💪', '# pompes en une séance', '# push-ups in one workout', [50, 100, 200], [50, 100, 200], ['Dans une seule séance', 'In a single workout']),
    ...L('pull', 'qst', '🧗', '# tractions au total', '# total pull-ups', [100, 500, 1000, 5000], [100, 500, 1000, 5000]),
    ...L('mpr', 'qst', '🏆', '# records en une séance', '# records in one workout', [3, 5, 8], [3, 5, 8], ['Une journée où tout passe', 'A day where everything goes up']),
    ...L('ssets', 'vol', '✅', '# séries en une séance', '# sets in one workout', [25, 35, 50], [25, 35, 50]),
    one('dbl1', 'dbl', 1, 'qst', '⚡', 'C', 'Double séance', 'Two-a-day', ['Deux séances le même jour', 'Two workouts on the same day']),
    one('nyd1', 'nyd', 1, 'qst', '🎉', 'B', 'Pas de pause au Nouvel An', 'No break on New Year\'s', ['Une séance le 1er janvier', 'A workout on January 1st']),
    ...L('cmin', 'car', '🏃', '# minutes de cardio', '# minutes of cardio', [60, 300, 1000, 3000, 10000], [60, 300, 1000, 3000, 10000]),
    ...L('ckm', 'car', '🚴', `# km parcourus`, `# km covered`, [10, 50, 100, 500, 1000], [10, 50, 100, 500, 1000]),
    ...L('csess', 'car', '❤️', '# séances avec du cardio', '# workouts with cardio', [10, 50, 100, 250], [10, 50, 100, 250]),
    // ----- La Guilde (mode jeu) -----
    ...L('lvl', 'sys', '⭐', 'Niveau #', 'Level #', [10, 20, 30, 40, 50, 60, 70, 80, 90, 100], [10, 20, 30, 40, 50, 60, 70, 80, 90, 100], ['Atteins ce niveau de héros', 'Reach this hero level']),
    ...L('pst', 'sys', '🌟', 'Palier #', 'Tier #', [1, 2, 3, 5, 10], [1, 2, 3, 5, 10], ['Atteins un palier : niveau 100, puis tous les 50 niveaux', 'Reach a tier: level 100, then every 50 levels']),
    ...L('qd', 'sys', '✨', '# quêtes quotidiennes', '# daily quests', [1, 7, 30, 100, 200, 365, 500], [1, 7, 30, 100, 200, 365, 500]),
    ...L('qrow', 'sys', '🔥', 'Quêtes réussies # jours de suite', 'Quests completed # days in a row', [3, 7, 14, 30], [3, 7, 14, 30], ['Les jours de repos ne cassent pas la série', 'Rest days don\'t break the streak']),
    one('redeem1', 'redeem', 1, 'sys', '🔁', 'D', 'Rédemption', 'Redemption', ['Réussir la quête le lendemain d\'une quête ratée', 'Complete the quest the day after missing one']),
    ...L('dg', 'sys', '⚔️', '# défis de la semaine réussis', '# weekly challenges cleared', [1, 4, 12, 26, 52, 100], [1, 4, 12, 26, 52, 100]),
    ...L('boss', 'sys', '☠️', 'Tueur de boss × #', 'Boss slayer × #', [1, 3, 6, 12, 24], [1, 3, 6, 12, 24]),
    ...L('sh', 'sys', '⚔️', '# trophées de records', '# record trophies', [5, 15, 30, 50, 75], [5, 15, 30, 50, 75]),
    ...L('shs', 'sys', '👑', '# armes de rang S', '# S-rank weapons', [1, 3, 5], [1, 3, 5], ['50 records sur un même exercice', '50 records on the same exercise']),
    ...L('raid', 'sys', '🛡️', '# raids réussis', '# raids cleared', [1, 5, 10, 25], [1, 5, 10, 25], ['Avec tes amis', 'With your friends']),
    ...L('chw', 'sys', '🏆', '# défis gagnés', '# challenges won', [1, 5, 10, 25], [1, 5, 10, 25], ['Contre tes amis', 'Against your friends']),
    ...L('sea', 'sys', '👑', 'Champion de saison × #', 'Season champion × #', [1, 3, 6, 12], [1, 3, 6, 12]),
    ...L('evt', 'sys', '🎪', '# événements réussis', '# events completed', [1, 3, 8], [1, 3, 8]),
    ...L('x2', 'sys', '⚡', '# séances en double XP', '# double XP workouts', [1, 5, 15], [1, 5, 15])];
}
/* 12.303.0 (décision du propriétaire) : une séance compte pour 4 h au plus dans les heures (« Terminer » oublié). Une petite marche seule ne compte plus comme une séance dans « en un mois », « en une année », « jours de suite »,
   « deux le même jour » et « avec du cardio » : 15 min de cardio ou 30 de marche (wcCardio), ou une vraie série. Seulement à partir de MED_WALK : rien de gagné avant n'est retiré. */
const MED_HMAX = 240, MED_WALK = '2026-12-24';
let medMemo = null, huMemo = null;
const medKey = () => { const h = S.history; return [h.length, h.length && h[h.length - 1].id, h.length && h[h.length - 1].date, Object.keys(S.questLog || {}).length, Object.keys(S.dungeonLog || {}).length, Object.keys(S.bossLog || {}).length, (S.xpb || []).length, Object.keys(S.qFail || {}).length, Object.values(S.seasonWon || {}).filter(Boolean).length, GAME(), isEN(), S.settings.unit, (S.body || []).length, (S.prestige || []).length].join('|'); }; // signature des données dont dépendent médailles et niveau
function medalsEarned(hist) {
  if (!hist) { const k = medKey();
    if (medMemo && medMemo.k === k && !(S.eco2 && !Array.isArray(S.eco2.med))) return medMemo.v; const v = medalsEarned0(); medMemo = {k, v};
    if (S.eco2 && !Array.isArray(S.eco2.med)) { S.eco2.med = Object.keys(v.got); try { saveLocal(); } catch (e) {} } // médailles déjà gagnées : leur XP reste, pas d'Or en plus
    return v; }
  return medalsEarned0(hist);
}
function medalsEarned0(hist) {
  const H = (hist || S.history).slice().sort((a, b) => a.date.localeCompare(b.date));
  const st = {n: 0, wk: 0, hr: 0, vol: 0, pr: 0, bp: 0, sq: 0, dl: 0, ohp: 0, b3: 0, day: 0, mon: 0, yr: 0, back: 0, svol: 0, sets: 0, reps: 0, long: 0, night: 0, early: 0, wknd: 0, ex: 0, push: 0, pull: 0, mpr: 0, ssets: 0, dbl: 0, nyd: 0, cmin: 0, ckm: 0, csess: 0};
  const dayN = {};
  const weeks = new Set(), days = new Set(), mons = {}, yrs = {}, exs = new Set(), best = {}, got = {}, defs = medalDefs();
  let prevT = null, wkRun = 0;
  H.forEach(h => {
    const d = new Date(h.date), hr = d.getHours(), dk = dkey(d);
    st.n++; st.hr += Math.min(MED_HMAX, +h.duration || 0) / 60; const eff = wcCardio(h) >= WKC.cardio - .01, old = dk < MED_WALK, real = old || eff || h.exercises.some(e => work(e.sets).some(x => x.u !== 'c'));
    const sv = sessVol(h); st.vol += sv; st.svol = Math.max(st.svol, sv);
    if ((+h.duration || 0) >= 90) st.long++;
    if (hr >= 21) st.night++; if (hr < 7 && hr >= 3) st.early++; if (d.getDay() === 0 || d.getDay() === 6) st.wknd++;
    if (prevT != null && (d - prevT) >= 14 * 864e5) st.back++; prevT = +d;
    const wk = weekStart(h.date), wkk = dkey(wk);
    /* 12.248.0 : série de semaines comptée au fur et à mesure (les séances sont en ordre de date). Avant : on recomptait toute la série à chaque séance, donc 200 semaines de suite × 1 000 séances */
    if (!weeks.has(wkk)) { const p7 = new Date(wk); p7.setDate(p7.getDate() - 7); wkRun = weeks.has(dkey(p7)) ? wkRun + 1 : 1; weeks.add(wkk); } st.wk = Math.max(st.wk, wkRun);
    if (real && !days.has(dk)) { days.add(dk); const d2 = new Date(d); let c = 0; while (days.has(dkey(d2))) { c++; d2.setDate(d2.getDate() - 1); } st.day = Math.max(st.day, c); }
    if (real) { const mk = d.getFullYear() + '-' + d.getMonth(); mons[mk] = (mons[mk] || 0) + 1; st.mon = Math.max(st.mon, mons[mk]);
    yrs[d.getFullYear()] = (yrs[d.getFullYear()] || 0) + 1; st.yr = Math.max(st.yr, yrs[d.getFullYear()]);
    dayN[dk] = (dayN[dk] || 0) + 1; if (dayN[dk] >= 2) st.dbl = 1; } if (d.getMonth() === 0 && d.getDate() === 1) st.nyd = 1;
    let push = 0, spr = 0, sset = 0, car = 0;
    h.exercises.forEach(e => {
      e.sets.forEach(x => { if (x.u === 'c' && x.done !== false) { car += +x.r || 0; st.ckm += (+x.km || 0) * (kmU() === 'mi' ? MI : 1); /* toujours en km : changer d'unité ne retire aucune médaille */ } });
      const nn = norm(e.name), ws0 = work(e.sets);
      if (ws0.length) exs.add(nn);
      st.sets += ws0.length; sset += ws0.length;
      const rs = ws0.filter(s => s.u !== 's' && s.u !== 'c').reduce((a, s) => a + (+s.r || 0), 0); st.reps += rs;
      if (isPushUp(nn)) push += rs; if (isPullUp(nn)) st.pull += rs;
      const ws = ws0.filter(s => s.u !== 's'); if (!ws.length) return;
      const v = Math.max(...ws.map(s => e1rm(s.w, s.r))), mw = Math.max(...ws.map(s => +s.w || 0)), c = prScore(ws, +d);
      if (best[nn] != null && prBeat(c, best[nn])) { st.pr++; spr++; }
      best[nn] = prMerge(best[nn], c);
      if (isBench(nn)) st.bp = Math.max(st.bp, mw); if (isSquat(nn)) st.sq = Math.max(st.sq, mw); if (isDead(nn)) st.dl = Math.max(st.dl, mw); if (isOHP(nn)) st.ohp = Math.max(st.ohp, mw);
    });
    st.mpr = Math.max(st.mpr, spr); st.ssets = Math.max(st.ssets, sset); st.cmin += car; if (old ? car > 0 : eff) st.csess++; st.ckm = Math.round(st.ckm * 10) / 10;
    st.push = Math.max(st.push, push); st.ex = exs.size; st.b3 = st.bp + st.sq + st.dl;
    defs.forEach(x => { if (!got[x.id] && st[x.g] >= x.v) got[x.id] = h.date; });
  });
  if (!hist) {
    const add = (g, log) => { const ks = Object.keys(log).sort(); st[g] = ks.length; defs.filter(x => x.g === g).forEach(x => { if (!got[x.id] && ks.length >= x.v) got[x.id] = log[ks[x.v - 1]] || new Date().toISOString(); }); };
    add('qd', S.questLog || {}); add('dg', S.dungeonLog || {}); add('boss', Object.fromEntries(Object.entries(S.bossLog || {}).map(([k, v]) => [k, v.d || v])));
    const sh = S.history.length ? shadowArmy() : []; st.sh = sh.length; const shd = sh.map(x => x.last || x.first).sort();
    defs.filter(x => x.g === 'sh').forEach(x => { if (!got[x.id] && sh.length >= x.v) got[x.id] = shd[x.v - 1] || new Date().toISOString(); });
    const now = new Date().toISOString(), addD = (g, ds) => { ds = ds.filter(Boolean).sort(); st[g] = ds.length; defs.filter(x => x.g === g).forEach(x => { if (!got[x.id] && ds.length >= x.v) got[x.id] = ds[x.v - 1] || now; }); };
    const xb = k => [...Object.entries(S.xpbOld || {}).flatMap(([m, b]) => Array((+(b.c || {})[k] || 0)).fill(m + '-15T12:00:00.000Z')), ...xpRaw().filter(x => x.k === k).map(x => x.d || now)]; /* 12.128.0 : + mois regroupés */
    addD('raid', xb('raid')); addD('chw', xb('ch')); addD('evt', xb('ev')); addD('x2', xb('x2'));
    addD('sea', Object.keys(S.seasonWon || {}).filter(k => S.seasonWon[k]).map(k => monKey(new Date(+monEnd(k) + 864e5)) + '-01'));
    addD('shs', sh.filter(x => x.prs >= 50).map(x => x.last));
    // quêtes réussies de suite (un jour de repos ou sans quête ne casse pas la série, une quête ratée oui)
    const qk = Object.keys(S.questLog || {}).sort(), qf = S.qFail || {}; let run = 0, bestRun = 0, runD = {}, prev = null;
    qk.forEach(k => { const failBetween = prev && Object.keys(qf).some(f => f > prev && f < k); run = prev && !failBetween ? run + 1 : 1; prev = k; bestRun = Math.max(bestRun, run); if (!runD[run]) runD[run] = k; });
    st.qrow = bestRun; defs.filter(x => x.g === 'qrow').forEach(x => { if (!got[x.id] && bestRun >= x.v) got[x.id] = (runD[x.v] || now) + 'T12:00'; });
    const red = Object.keys(qf).sort().map(f => { const n = new Date(f + 'T12:00'); n.setDate(n.getDate() + 1); return dkey(n); }).find(k => (S.questLog || {})[k]);
    st.redeem = red ? 1 : 0; if (red && !got.redeem1) got.redeem1 = red + 'T12:00';
    // niveau : calculé sans les médailles de niveau (sinon elles se donneraient de l'XP entre elles)
    const nm0 = Object.keys(got).filter(k => !/^lvl/.test(k)).length;
    const xp0 = st.n * 100 + st.sets * 5 + st.pr * 40 + xpOld(got) + (typeof xpBonus === 'function' ? xpBonus() : 0); // nm0 : déjà compté dans xpOld
    const PS = S.prestige || [], plv = Math.floor(Math.sqrt(Math.max(0, st.n * 100 + st.sets * 5 + st.pr * 40 + (typeof xpBonus === 'function' ? xpBonus() : 0)) / 60)) + 1; st.pst = Math.max(PS.length, plv >= 100 ? 1 + Math.floor((plv - 100) / 50) : 0); /* 12.53.0 : paliers de niveau 100, 150, 200… */ defs.filter(x => x.g === 'pst').forEach(x => { if (!got[x.id] && st.pst >= x.v) got[x.id] = PS[x.v - 1] ? new Date(PS[x.v - 1].t).toISOString() : new Date().toISOString(); });
    st.lvl = Math.floor(Math.sqrt(Math.max(0, xp0) / 60)) + 1; defs.filter(x => x.g === 'lvl').forEach(x => { if (!got[x.id] && st.lvl >= x.v) got[x.id] = now; });
  }
  return {got, st, defs};
}
