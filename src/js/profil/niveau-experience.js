/* ===================== Niveau d'expérience : choisi à l'accueil, puis il monte tout seul avec tes séances ===================== */
function EXP_NAME(k) { return ({beg: T('Débutant', 'Beginner'), int: T('Intermédiaire', 'Intermediate'), adv: T('Avancé', 'Advanced')})[k] || ''; }
function expMonths() { if (!S.history.length) return 0; const f = S.history.reduce((a, h) => h.date < a ? h.date : a, S.history[0].date); return (Date.now() - new Date(f)) / (30.4 * 864e5); }
function expAuto() { const n = S.history.length, mo = expMonths(); return n >= EXP_REQ.adv.n && mo >= EXP_REQ.adv.mo ? 'adv' : n >= EXP_REQ.int.n && mo >= EXP_REQ.int.mo ? 'int' : 'beg'; }
function expLv() { const st = S.settings; if (!st.exp) st.exp = expAuto(); const a = expAuto(); return EXP_ORD.indexOf(a) > EXP_ORD.indexOf(st.exp) ? a : st.exp; }
function expNext() { const k = EXP_ORD[EXP_ORD.indexOf(expLv()) + 1]; if (!k) return null; const r = EXP_REQ[k]; return {k, n: r.n, mo: r.mo, dn: Math.min(S.history.length, r.n), dmo: Math.min(r.mo, Math.floor(expMonths()))}; }
function defSets() { return expLv() === 'beg' ? 2 : 3; }
function expRecov() { return ({beg: 1.2, adv: .9})[expLv()] || 1; } // un débutant récupère plus lentement
function expTxt() { const lv = expLv(), g = (typeof OB_GOALS === 'function' ? OB_GOALS() : []).find(x => x[0] === S.settings.obj);
  return T(`, mon niveau : ${EXP_NAME(lv).toLowerCase()} (${S.history.length} séances)${g ? ', mon objectif : ' + g[2].toLowerCase() : ''}`, `, my level: ${EXP_NAME(lv).toLowerCase()} (${S.history.length} workouts)${g ? ', my goal: ' + g[2].toLowerCase() : ''}`); }
function EXP_WHAT() { return ({beg: T('2 séries proposées par exercice, des temps de récupération plus longs, et l\'IA garde des programmes simples avec les exercices de base.', '2 sets suggested per exercise, longer recovery times, and the AI keeps programs simple with basic exercises.'),
  int: T('3 séries proposées par exercice, une récupération normale, et l\'IA peut ajouter plus de variété et de volume.', '3 sets suggested per exercise, normal recovery, and the AI can add more variety and volume.'),
  adv: T('3 séries et plus, une récupération plus rapide, et l\'IA peut utiliser des techniques avancées (séries dégressives, périodisation, surcharge plus précise).', '3+ sets, faster recovery, and the AI can use advanced techniques (drop sets, periodization, finer overload).')}); }
function expCheck() { // après une séance : on monte de niveau si on a assez d'expérience
  const st = S.settings; if (!st.exp) { st.exp = expAuto(); return; } const before = st.exp, now = expLv(); if (now === before) return;
  st.exp = now; save();
  setTimeout(() => modal(`<div style="text-align:center"><div style="font-size:48px">🎓</div><h2 style="margin:6px 0">${T('Tu passes', 'You\'re now')} ${EXP_NAME(now)}!</h2>
    <p class="small">${T(`${S.history.length} séances sur ${Math.floor(expMonths())} mois : ton expérience grandit, l'appli s'adapte.`, `${S.history.length} workouts over ${Math.floor(expMonths())} months: your experience grows, the app adapts.`)}</p></div>
    <div class="card" style="margin:10px 0"><b>${T('Ce qui change', 'What changes')}</b><p class="small" style="margin:6px 0 0">${EXP_WHAT()[now]}</p></div>
    <button class="btn primary block" data-act="close">${T('Super!', 'Great!')}</button>`), 2600);
}
/* Programme de départ, fait selon l'objectif, les séances par semaine et le niveau */
