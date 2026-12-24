/* ===================== 12.299.0 : le défi de la semaine, en trois paliers =====================
   Rien à planifier : le but vient de ce que le joueur fait vraiment (décision du propriétaire, 23 déc. 2026).
   1. Départ : le premier jour actif donne un peu d'Or. 2. Ta semaine normale : ta moyenne de jours actifs, le coffre mystère et l'Or. 3. Mieux que d'habitude : plus de records,
   de cardio ou d'étirements qu'une semaine normale, un bonus (payé une fois le palier 2 réussi).
   On compte des JOURS, jamais des séances : muscu et marche le même jour = un jour. Changer un nombre : relancer tests/defi-semaine-browser.js (sortes de joueurs) avant. */
const WKC = {weeks: 8, min: 1, max: 5, start: 2, cardio: 15, walk: 30, stretch: 5, kmh: 6, inc: 5, first: 20, plusG: 60, plusM: 3};
const WC_FROM = '2026-12-21', WC_BOSS = '2027-01-01'; /* les semaines d'avant gardent leur vieux résultat ; le boss du mois suit la règle de marche à partir de janvier */
/* Minutes d'effort d'une série de cardio : une marche compte pour la moitié (30 min de marche = 15 min de cardio). La vitesse décide, pas le nom : une « course » sous 6 km/h est une marche.
   Sans distance (ou distance absurde, moins de 1 km/h : téléphone posé), on se fie au nom. Tapis incliné à 5 % ou plus = cardio. */
function wcMin(name, s) {
  const m = s.u === 'c' && s.done !== false ? +s.r || 0 : 0, k = CARDIO_KIND(name || ''); if (!m || (k !== 'run' && k !== 'walk')) return m;
  const v = (+s.km || 0) * (kmU() === 'mi' ? 1.609 : 1) / m * 60; return (+s.inc || 0) >= WKC.inc ? m : (v >= 1 ? v < WKC.kmh : k === 'walk') ? m * WKC.cardio / WKC.walk : m;
}
const wcCardio = h => (h.exercises || []).reduce((a, e) => a + (e.sets || []).reduce((b, s) => b + wcMin(e.name, s), 0), 0);
/* Les jours actifs de [from, to[ : 3 séries de muscu, 15 min de cardio (ou 30 de marche), ou 5 min d'étirements dans la journée */
const wcDays = (from, to) => wcAct((t, k) => k >= from && k < to);
function wcAct(inn) { /* inn(instant, jour) : ce qui est dans la période */
  const D = {}, at = d => { const k = dkey(new Date(d)); return inn(+new Date(d), k) ? (D[k] = D[k] || {s: 0, c: 0, e: 0}) : null; };
  S.history.forEach(h => { const o = h.date && at(h.date); if (o) { o.s += (h.exercises || []).reduce((a, e) => a + work(e.sets || []).filter(s => s.u !== 'c').length, 0); o.c += wcCardio(h); } });
  (S.stretchLog || []).forEach(x => { const o = x && x.date && at(x.date); if (o) o.e += (+x.sec || 0) / 60; });
  return new Set(Object.keys(D).filter(k => D[k].s >= 3 || D[k].c >= WKC.cardio - .01 || D[k].e >= WKC.stretch));
}
/* Une semaine (lundi ws, à minuit) : jours actifs, records, minutes d'effort de cardio, minutes d'étirements */
function wcWeek(ws) {
  const e = new Date(ws); e.setDate(e.getDate() + 7); const inn = x => x && x.date && +new Date(x.date) >= +ws && +new Date(x.date) < +e, hs = S.history.filter(inn);
  return {n: wcDays(dkey(ws), dkey(e)).size, pr: hsPR(hs), c: Math.round(hs.reduce((a, h) => a + wcCardio(h), 0)), e: Math.round((S.stretchLog || []).filter(inn).reduce((a, x) => a + (+x.sec || 0) / 60, 0))};
}
const wcMed = L => { const s = L.slice().sort((a, b) => a - b), i = s.length >> 1; return !s.length ? 0 : s.length % 2 ? s[i] : (s[i - 1] + s[i]) / 2; };
/* Le défi d'une semaine. Tout se calcule sur les semaines d'avant : le but ne bouge pas du lundi au dimanche. */
function weekDungeon() { return RC.wd || (RC.wd = weekDungeon0()); }
function weekDungeon0(ref) {
  const k = calendarWeekKey(ref || new Date()), ws = new Date(k + 'T00:00:00'), P = []; /* toujours du lundi au dimanche, comme le raid et les ligues */
  for (let i = 1; i <= WKC.weeks; i++) { const d = new Date(ws); d.setDate(d.getDate() - 7 * i); const w = wcWeek(d); if (w.n) P.push(w); } /* vacances, maladie : une semaine vide ne compte pas */
  const N = P.map(w => w.n).sort((a, b) => a - b), /* la moyenne, mais jamais plus que ce que le joueur a fait au moins 6 semaines sur 10 : un joueur irrégulier garde un but faisable */
    goal = N.length ? Math.max(WKC.min, Math.min(WKC.max, Math.round(N.reduce((a, n) => a + n, 0) / N.length), N[Math.floor((N.length - 1) * .4)])) : WKC.start, w = wcWeek(ws), up5 = v => Math.ceil(v / 5 - 1e-9) * 5;
  const plus = [
    {id: 'pr', ic: 'trophy', n: T('Records', 'Records'), cur: w.pr, goal: Math.max(2, Math.floor(wcMed(P.map(x => x.pr))) + 1)},
    {id: 'c', ic: 'crun', n: T('Cardio', 'Cardio'), cur: w.c, goal: Math.max(WKC.cardio, up5(wcMed(P.map(x => x.c)) * 1.1)), min: 1},
    {id: 'e', ic: 'yoga', n: T('Étirements', 'Stretching'), cur: w.e, goal: Math.max(10, up5(wcMed(P.map(x => x.e)) * 1.1)), min: 1}].map(x => ({...x, ok: x.cur >= x.goal}));
  const ok = w.n >= goal; return {k, cur: w.n, goal, ok, done: ok || !!dLog()[k], plus, better: plus.some(x => x.ok), paid: (S.gk || {})['dp' + k] != null};
}
/* Paie les paliers 2 et 3, une seule fois. Le palier 1 est la première salle (dgRoomLoot, push.js). out : ce qui vient d'être gagné, pour le bilan de séance */
function wcPay(out) {
  const dg = weekDungeon();
  if (dg.ok && !dLog()[dg.k]) { dLog()[dg.k] = new Date().toISOString(); out.dungeon = dg; out.dgChest = dgChest(dg); out.dgGold = dgGold(dg); goldAdd('d' + dg.k, out.dgGold); notifAdd({type: 'dungeon', key: 'dgw:' + dg.k, txt: T(`Semaine normale réussie : +${out.dgGold} Or et un coffre à ouvrir.`, `Normal week done: +${out.dgGold} Gold and a chest to open.`)}); }
  if (GAME() && dLog()[dg.k] && dg.better && !dg.paid && goldAdd('dp' + dg.k, WKC.plusG)) { ['ore', 'wood', 'herb'].forEach(m => matGain(m, WKC.plusM)); dg.paid = true; out.dgPlus = 1; notifAdd({type: 'dungeon', key: 'dgp:' + dg.k, txt: T(`Mieux que d’habitude : ${wcPlusTxt()}.`, `Better than usual: ${wcPlusTxt()}.`)}); }
  if (potDgCheck(dg).length) save();
}
const wcPlusTxt = () => T(`+${WKC.plusG} Or, ${WKC.plusM} éclats, ${WKC.plusM} bois et ${WKC.plusM} herbes`, `+${WKC.plusG} Gold, ${WKC.plusM} shards, ${WKC.plusM} wood and ${WKC.plusM} herbs`);
/* La carte : une barre de jours partout ; big (Tableau des quêtes) = les trois paliers en détail */
function dgLine(big) {
  if (!GAME()) return ''; const dg = weekDungeon(), n = Math.min(dg.cur, dg.goal), J = g => T(`${g} ${g > 1 ? 'jours actifs' : 'jour actif'}`, `${g} active day${g > 1 ? 's' : ''}`), left = dg.goal - n;
  const rooms = Array.from({length: dg.goal}, (_, i) => `<i class="${i < n || dg.done ? 'on' : ''}${i === dg.goal - 1 ? ' dgl' : ''}"></i>`).join('');
  const head = `<div class="row between small"><b>${T('Défi de la semaine', 'Weekly challenge')}</b><span class="muted">${T(`${dg.cur} / ${dg.goal} ${dg.goal > 1 ? 'jours' : 'jour'}`, `${dg.cur} / ${dg.goal} day${dg.goal > 1 ? 's' : ''}`)}</span></div><div class="dgrooms">${rooms}</div>`;
  if (!big) return `<div class="dgline">${head}<div class="small muted">${dg.paid ? T('Les trois paliers sont réussis. Le défi revient lundi.', 'All three tiers are complete. The challenge comes back on Monday.') : dg.done ? T('Coffre gagné. Il reste le bonus « Mieux que d’habitude ».', 'Chest won. The “Better than usual” bonus is still up.') : T(`Encore ${J(left)} pour le coffre mystère.`, `${J(left)} to go for the mystery chest.`)}</div></div>`;
  const row = (ok, t, d, r, x = '') => `<div class="wcs${ok ? ' ok' : ''}"><span class="wci">${ok ? ic('check', 16) : ''}</span><div><b>${t}</b><small>${d}</small></div><span class="wcr">${r}</span>${x}</div>`;
  const opts = `<div class="wcp">${dg.plus.map(x => `<span class="${x.ok ? 'ok' : ''}">${ic(x.ic, 15)}<em>${x.n}</em><b>${Math.min(x.cur, x.goal)}/${x.goal}${x.min ? ' min' : ''}</b><i><u style="width:${Math.min(100, Math.round(x.cur / x.goal * 100))}%"></u></i></span>`).join('')}</div>`;
  return `<div class="dgline big">${head}
    ${dg.goal > 1 ? row(dg.cur > 0 || dg.done, T('Départ', 'Start'), J(1), `+${WKC.first} ${T('Or', 'Gold')}`) : ''}
    ${row(dg.done, T('Ta semaine normale', 'Your normal week'), J(dg.goal), T('Coffre mystère et Or', 'Mystery chest and Gold'))}
    ${row(dg.paid, T('Mieux que d’habitude', 'Better than usual'), dg.better && !dg.done ? T('Réussi : payé dès que tu atteins ta semaine normale.', 'Done: paid as soon as you reach your normal week.') : T('Une seule des trois suffit', 'Any one of the three'), `+${WKC.plusG} ${T('Or', 'Gold')}<br>+${WKC.plusM * 3} ${T('matériaux', 'materials')}`, opts)}
    <p class="small muted wcn">${T(`Un jour actif : 3 séries, ${WKC.cardio} min de cardio, ${WKC.walk} min de marche ou ${WKC.stretch} min d’étirements. Ta semaine normale vient de tes ${WKC.weeks} dernières semaines, sans les semaines vides. Certains jours cachent aussi un petit trésor.`, `An active day: 3 sets, ${WKC.cardio} min of cardio, ${WKC.walk} min of walking or ${WKC.stretch} min of stretching. Your normal week comes from your last ${WKC.weeks} weeks, without the empty ones. Some days also hide a small treasure.`)}</p></div>`;
}
