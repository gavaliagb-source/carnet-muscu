/* ===================== Événements (mode jeu) ===================== */
const EVENTS = [
  {id: "ny", f: "01-01", t: "01-14", n: ["Résolution de fer", "Iron Resolution"], d: ["Commence l'année fort : 6 séances en 2 semaines.", "Start the year strong: 6 workouts in 2 weeks."], q: {"k": "sess", "g": 6, "xp": 600}},
  {id: "val", f: "02-10", t: "02-16", n: ["Cœur d'acier", "Heart of Steel"], d: ["La semaine du cardio : 60 minutes de cardio.", "Cardio week: 60 minutes of cardio."], q: {"k": "car", "g": 60, "xp": 300}},
  {id: "spr", f: "03-20", t: "03-26", n: ["La Fonte des neiges", "The Thaw"], d: ["Double XP sur toutes tes séances.", "Double XP on all your workouts."], x2: 1},
  {id: "may", f: "05-05", t: "05-11", n: ["L'épreuve des mille", "Trial of a Thousand"], d: ["1 000 répétitions en une semaine.", "1,000 reps in one week."], q: {"k": "reps", "g": 1000, "xp": 400}},
  {id: "sum", f: "07-01", t: "07-07", n: ["La Forge d'été", "The Summer Forge"], d: ["Double XP sur toutes tes séances.", "Double XP on all your workouts."], x2: 1},
  {id: "sep", f: "09-01", t: "09-07", n: ["Retour au donjon", "Back to the Dungeon"], d: ["Les portes du donjon se rouvrent : 4 séances cette semaine.", "The dungeon gates reopen: 4 workouts this week."], q: {"k": "sess", "g": 4, "xp": 400}},
  {id: "hal", f: "10-25", t: "11-01", n: ["La nuit des revenants", "Night of the Revenants"], d: ["Soulève {g} de volume au total pendant l'événement.", "Lift {g} of total volume during the event."], q: {"k": "vol", "g": 6666, "xp": 666}},
  {id: "xm", f: "12-20", t: "12-31", n: ["Le festin du géant", "The Giant's Feast"], d: ["Brûle le festin : 5 séances avant le Nouvel An.", "Burn off the feast: 5 workouts before New Year's."], q: {"k": "sess", "g": 5, "xp": 500}}];
function evWindow(e, y) { const a = new Date(`${y}-${e.f}T00:00:00`), b = new Date(`${y}-${e.t}T00:00:00`); b.setDate(b.getDate() + 1); return [a, b]; }
function wkndEvent(y, m) { // le dernier week-end complet du mois = week-end double XP
  const d = new Date(y, m + 1, 0); while (d.getDay() !== 0) d.setDate(d.getDate() - 1); const sat = new Date(d); sat.setDate(d.getDate() - 1); sat.setHours(0, 0, 0, 0);
  const end = new Date(d); end.setDate(d.getDate() + 1); end.setHours(0, 0, 0, 0);
  return {id: `wk${y}${m}`, n: ['Week-end double XP', 'Double XP Weekend'], d: ['Toutes tes séances du week-end valent le double d\'XP.', 'All your weekend workouts are worth double XP.'], x2: 1, a: sat, b: end};
}
function eventsAround(now = new Date()) {
  const y = now.getFullYear(), L = [];
  [y - 1, y, y + 1].forEach(yy => EVENTS.forEach(e => { const [a, b] = evWindow(e, yy); L.push({...e, id: e.id + yy, a, b}); }));
  for (let k = -1; k <= 2; k++) { const d = new Date(y, now.getMonth() + k, 1); const w = wkndEvent(d.getFullYear(), d.getMonth()); if (!L.some(x => x.a < w.b && x.b > w.a)) L.push(w); }
  return L.sort((p, q) => p.a - q.a);
}
const evNow = (t = new Date()) => GAME() ? eventsAround(t).find(e => t >= e.a && t < e.b) || null : null;
function evProg(e) {
  const hs = S.history.filter(h => { const t = new Date(h.date); return t >= e.a && t < e.b; }), q = e.q; if (!q) return 0;
  if (q.k === 'sess') return hs.length;
  if (q.k === 'reps') return hs.reduce((t, h) => t + h.exercises.reduce((u, x) => isCardio(x) ? u : u + work(x.sets).reduce((v, s) => v + (s.u === 's' || s.u === 'c' ? 0 : (+s.r || 0)), 0), 0), 0);
  if (q.k === 'car') return Math.round(hs.reduce((t, h) => t + h.exercises.reduce((u, x) => u + x.sets.reduce((v, s) => v + (s.u === 'c' ? (+s.r || 0) : 0), 0), 0), 0));
  return Math.round(hs.reduce((t, h) => t + sessVol(h), 0) * (U() === 'kg' ? 1 : 1 / 2.20462));
}
const EV_START = '2026-11-12'; // les événements comptent à partir de leur arrivée dans l'appli (pas rétroactif)
function evCheck() {
  if (!GAME()) return;
  if (!S.evFix) { // retire l'XP donnée par erreur pour des événements passés
    const old = new Set(eventsAround().filter(e => dkey(e.b) <= EV_START).map(e => e.id));
    S.xpb = (S.xpb || []).filter(x => !(x.k === 'ev' && old.has(x.id))); S.evFix = 1; save();
  }
  const now = new Date();
  eventsAround().filter(e => e.q && e.a <= now && dkey(e.b) > EV_START && now < new Date(+e.b + 3 * 864e5)).forEach(e => {
    if (evProg(e) >= e.q.g && giveGold('ev', e.id, evGold(e), '')) setTimeout(() => evWin(e), 400);
  });
}
const evGold = e => Math.round((+(e.q && e.q.xp) || 0) / 10); // quête d'événement : payée en Or (économie v2)
/* Annonce d'un événement : une fenêtre la première fois que tu ouvres l'appli pendant l'événement */
function evAnnounce() {
  if (S.active) return; // pas de fenêtre pendant une séance
  if (!GAME() || modals.length || S.active || (navigator.webdriver && !window.evTest)) return; /* tests automatisés : pas de fenêtre surprise selon la date (12.248.1) */
  const e = evNow(); if (!e) return; S.evSeen = S.evSeen || {}; if (S.evSeen[e.id]) return;
  const end = new Date(+e.b - 1).toLocaleDateString(LOC(), {weekday: 'long', day: 'numeric', month: 'long'});
  const fmt = v => e.q.k === 'vol' ? `${Math.round(U() === 'kg' ? v : v * 2.20462).toLocaleString(LOC())} ${U()}` : e.q.k === 'car' ? `${v} min` : v.toLocaleString(LOC());
  setTimeout(() => { if (modals.length || S.active || S.evSeen[e.id]) return; S.evSeen[e.id] = 1; save(); modal(`<div style="text-align:center"><div class="sysh" style="color:#f5c542">[ ${T('NOUVEL ÉVÉNEMENT', 'NEW EVENT')} ]</div><div style="font-size:46px;margin:8px 0">🎪</div>
    <h2 style="margin:0 0 6px">${esc(T(e.n[0], e.n[1]))}</h2><p style="margin:0 0 8px">${esc(T(e.d[0], e.d[1])).replace('{g}', e.q ? fmt(e.q.g) : '')}</p>
    ${e.x2 ? `<div class="evx2">2× XP</div>` : `<b style="color:var(--ok)">${T('Récompense', 'Reward')}${CLN()} +${evGold(e)} ${T('Or', 'Gold')}</b>`}
    <p class="small muted" style="margin:10px 0 0">${T('Jusqu\'au', 'Until')} ${end}. ${T('Tu suis ta progression dans l\'onglet Entraînement.', 'Track your progress in the Training tab.')}</p>
    <button class="btn primary block" style="margin-top:14px" data-act="close">${T('C\'est parti!', 'Let\'s go!')}</button></div>`); }, 900);
}
function evWin(e) {
  if (navigator.webdriver && !window.evTest) return; /* tests automatisés : la fenêtre de victoire s'ouvrait selon la date et cachait les boutons (30 déc. 2026) */
  confetti();
  modal(`<div style="text-align:center"><div class="sysh" style="color:#f5c542">[ ${T('ÉVÉNEMENT RÉUSSI', 'EVENT COMPLETE')} ]</div><div style="font-size:46px;margin:8px 0">🎪</div>
    <h2 style="margin:0 0 6px">${esc(T(e.n[0], e.n[1]))}</h2><p class="small muted" style="margin:0 0 10px">${esc(T(e.d[0], e.d[1])).replace('{g}', '')}</p>
    <b style="color:var(--ok);font-size:20px">+${evGold(e)} ${T('Or', 'Gold')}</b><button class="btn primary block" style="margin-top:14px" data-act="close">${T('Super!', 'Awesome!')}</button></div>`);
}
function evDoubleXp(h) { // appelée à la fin d'une séance
  const e = evNow(new Date(h.date)); if (!e || !e.x2) return 0;
  const xp = 100 + work(h.exercises.flatMap(x => x.sets)).length * 5;
  return giveXp('x2', h.id, xp, '') ? xp : 0;
}
function eventCard() {
  if (!GAME()) return '';
  const now = new Date(), e = evNow(now);
  if (!e) { const nx = eventsAround(now).find(x => x.a > now); if (!nx) return ''; const dd = Math.ceil((nx.a - now) / 864e5); return dd <= 7 ? `<div class="evsoon small">🎪 ${T('Prochain événement', 'Next event')}${CLN()} <b>${esc(T(nx.n[0], nx.n[1]))}</b> ${T(`dans ${dd} j`, `in ${dd} d`)}</div>` : ''; }
  const left = Math.ceil((e.b - now) / 864e5), pr = e.q ? evProg(e) : 0, done = e.q && pr >= e.q.g;
  const fmt = v => e.q.k === 'vol' ? `${Math.round(U() === 'kg' ? v : v * 2.20462).toLocaleString(LOC())} ${U()}` : e.q.k === 'car' ? `${v} min` : v.toLocaleString(LOC());
  return `<div class="card evcard"><div class="row between"><div class="sysh">[ ${T('ÉVÉNEMENT', 'EVENT')} ]</div><span class="small muted">${left} ${T(left > 1 ? 'jours restants' : 'jour restant', left > 1 ? 'days left' : 'day left')}</span></div>
    <b class="bossn">🎪 ${esc(T(e.n[0], e.n[1]))}</b><p class="small" style="margin:2px 0 6px">${esc(T(e.d[0], e.d[1])).replace('{g}', e.q ? fmt(e.q.g) : '')}</p>
    ${e.x2 ? `<div class="evx2">2× XP</div>` : `<div class="goal"><div style="width:${Math.min(100, Math.round(pr / e.q.g * 100))}%"></div></div>
    <div class="row between small muted"><span>${done ? `<b style="color:var(--ok)">${T('Réussi!', 'Complete!')}</b>` : `+${evGold(e)} ${T('Or', 'Gold')}`}</span><span>${fmt(Math.min(pr, e.q.g))} / ${fmt(e.q.g)}</span></div>`}</div>`;
}
function streakWeeks() {
  const set = new Set(S.history.map(h => dkey(weekStart(h.date)))); (S.powWeeks || []).forEach(w => set.add(w)); // Discipline du Moine : semaine protégée
  const w = weekStart(new Date()); if (!set.has(dkey(w))) w.setDate(w.getDate() - 7);
  let n = 0; while (set.has(dkey(w))) { n++; w.setDate(w.getDate() - 7); }
  return n;
}

