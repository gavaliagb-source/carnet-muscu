/* ===================== 12.304.0 : Entraîneur et clients (mode test) =====================
   Un vrai entraîneur suit ses clients dans Runelift. Le client décide de tout : il donne accès avec le code de l'entraîneur, choisit ce qu'il montre, et coupe quand il veut.
   État : S.pt = {c: mon entraîneur {u, n, t, sh, goal, ack, ci, rp, pg, rv, stop}, p: moi entraîneur {on, n, code, notes, seen, pg, rv}}. Les données des clients ne sont JAMAIS gardées sur le téléphone de l'entraîneur (PTD, en mémoire seulement).
   Ce fichier : le résumé que le client envoie (ptSnap), sa vérification à l'arrivée (ptSafe) et ce qui demande l'attention de l'entraîneur (ptAlerts). Base : lien.js. Écrans : ecran-client.js, ecran-coach.js. */
const PT_DAYS = 35, PT_FULL = 14, PT_IDLE = 5, PT_MAXJ = 58000, PT_KMIN = 1200;
const ptC = () => (S.pt && S.pt.c) || null, ptP = () => (S.pt && S.pt.p && S.pt.p.on ? S.pt.p : null);
const ptOn = () => !!(S.settings.lab || ptC() || ptP()); /* caché dans le mode test ; une personne déjà liée garde ses écrans, pour toujours pouvoir couper */
const ptShift = (k, n) => { const x = new Date(k + 'T12:00:00'); x.setDate(x.getDate() + n); return dkey(x); };
const ptGap = (a, b) => Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 864e5);
const ptWk = k => calendarWeekKey(new Date(k + 'T12:00:00'));
/* Ce que le client peut montrer. Les séances sont toujours montrées (sinon rien à suivre) ; le reste est à cocher */
const PT_SH = () => [
  ['f', 'utensils', T('Mon alimentation', 'My food'), [[0, T('Non', 'No')], [1, T('Totaux du jour', 'Daily totals')], [2, T('Chaque aliment', 'Every food')]], T('Totaux : calories, protéines, glucides et lipides, et ton objectif.', 'Totals: calories, protein, carbs and fat, and your goal.')],
  ['w', 'scale', T('Mon poids', 'My weight'), [[0, T('Non', 'No')], [1, T('Oui', 'Yes')]], T('Tes pesées des 3 derniers mois. Jamais tes photos ni tes autres mesures.', 'Your weigh-ins from the last 3 months. Never your photos or other measurements.')],
  ['h', 'alert', T('Mes douleurs', 'My pain'), [[0, T('Non', 'No')], [1, T('Oui', 'Yes')]], T('Les zones notées dans Réglages, pour qu’il adapte tes exercices.', 'The areas set in Settings, so they can adapt your exercises.')]]; /* le jeu n'est plus montré à l'entraîneur (choix du propriétaire, 23 déc. 2026) ; « g » reste dans sh, toujours sans effet, car les règles Firestore l'exigent */
/* Une série en clair : « 100 × 5 », « 45 s », « 20 min · 3,2 km » */
function ptSet(x) {
  if (x.u === 'c') return `${dec1(+x.r || 0)} min${+x.km > 0 ? ` · ${dec1(+x.km)} ${kmU()}` : ''}${+x.inc > 0 ? ` · ${dec1(+x.inc)} %` : ''}`;
  if (x.u === 's') return `${+x.r || 0} s`; return +x.w > 0 ? `${dec1(+x.w)} × ${+x.r || 0}` : `${+x.r || 0}`;
}
/* Le résumé envoyé : 35 jours, jamais de photos, de notes personnelles, d'âge ni de courriel */
function ptSnap(sh = (ptC() || {}).sh || {}) {
  const c = ptC() || {}, today = dkey(new Date()), from = ptShift(today, -PT_DAYS + 1), H = S.history.filter(h => h.date && dkey(h.date) >= from).slice(-70), pr = (() => { try { return prCounts(); } catch (e) { return new Map(); } })();
  const o = {v: 1, d: today, u: U(), ob: S.settings.obj || '', pl: 0, gl: +c.goal || 0, w8: [], s: [], st: [], a: c.ack || {}, ci: (c.ci || []).slice(-4), rp: (c.rp || []).slice(-20)};
  try { o.pl = weekPlan().filter(x => x && x.r && x.r.id).length; } catch (e) {}
  { const w0 = ptWk(today); for (let i = 7; i >= 0; i--) { const a = ptShift(w0, -7 * i); o.w8.push(wcDays(a, ptShift(a, 7)).size); } }
  o.s = H.map((h, i) => ({id: String(h.id), k: dkey(h.date), t: new Date(h.date).getHours(), n: String(h.routineName || '').slice(0, 60), m: Math.min(MED_HMAX, Math.round(+h.duration || 0)), c: Math.round(wcCardio(h)), r: (h.exercises || []).reduce((a, e) => a + work(e.sets || []).filter(x => x.u !== 'c').length, 0), p: pr.get(h.id) || 0,
    ...(i >= H.length - PT_FULL ? {e: (h.exercises || []).slice(0, 20).map(e => [String(exerciseLabel(e.name)).slice(0, 60), work(e.sets || []).slice(0, 10).map(ptSet).join(', ')])} : {})}));
  o.st = (S.stretchLog || []).filter(x => x && x.date && dkey(x.date) >= from).slice(-60).map(x => ({k: dkey(x.date), n: String(x.name || '').slice(0, 60), m: Math.max(1, Math.round((+x.sec || 0) / 60))}));
  if (+sh.f) { const g = fdGoalFor(today), F = o.f = {g: g ? [g.kcal, g.prot, g.carb, g.fat].map(v => Math.round(+v || 0)) : null, d: {}};
    for (let i = 0; i < 28; i++) { const k = ptShift(today, -i), L = S.food ? fdDay(k) : []; if (!L.length) continue; const t = fdSum(L); F.d[k] = [t.k, t.p, t.c, t.f].map(v => Math.round(v));
      if (+sh.f === 2 && i < 8) (F.i = F.i || {})[k] = L.slice(0, 40).map(e => { const z = fdTot(e); return [fdMN(e.m), String(e.n || '').slice(0, 60), `${DN(r1(+e.q || 0))} ${e.ul || ''}`.slice(0, 24), Math.round(z.k), Math.round(z.p)]; }); } }
  if (+sh.w) { const lim = ptShift(today, -90), L = bodySeries('w').filter(x => x.d >= lim).slice(-60), t = trendW(); if (L.length) o.w = {s: L.map(x => [x.d, r1(+x.v)]), t: t ? r1(t.cur) : r1(+L[L.length - 1].v)}; }
  if (+sh.h) o.h = Object.entries(hurtMap()).filter(([, v]) => +v > 0).map(([z, v]) => [z, +v]);
  try { const j = ojPtSum(sh); if (j) o.g = j; } catch (e) {} /* objectif suivi (src/js/coach/suivi-donnees.js) : le poids visé n'y est que si le poids est partagé */
  /* trop gros (très longues séances) : le détail des plus vieilles part en premier */
  for (const x of o.s) { if (JSON.stringify(o).length <= PT_MAXJ) break; delete x.e; } if (o.f && o.f.i) for (const k of Object.keys(o.f.i).sort()) { if (JSON.stringify(o).length <= PT_MAXJ) break; delete o.f.i[k]; }
  return o;
}
/* Résumé reçu d'un autre téléphone : types et tailles vérifiés, textes sans code. null si ce n'en est pas un */
const PT_K = /^\d{4}-\d{2}-\d{2}$/, ptKey = v => typeof v === 'string' && PT_K.test(v) && isFinite(+new Date(v + 'T12:00:00')) ? v : '';
const ptObj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {}, ptArr = (v, n) => Array.isArray(v) ? v.slice(0, n) : [];
const ptTxt = (v, n) => wMask(sStr(v, n)).trim();
function ptAckIn(v) { return Object.fromEntries(Object.entries(ptObj(v)).slice(0, 40).filter(([k, x]) => /^[a-z0-9]{4,24}$/i.test(k) && ['ok', 'no', 'vu'].includes(x))); }
const ptCiIn = v => sArr(v, 8).map(x => ({wk: ptKey(x.wk), t: sNum(x.t), e: sInt(x.e, 0, 0, 5), s: sInt(x.s, 0, 0, 5), f: sInt(x.f, 0, 0, 5), m: sInt(x.m, 0, 0, 5), x: ptTxt(x.x, 400)})).filter(x => x.wk);
function ptSafe(raw) {
  let r = raw; if (typeof r === 'string') { try { r = JSON.parse(r); } catch (e) { return null; } } r = safeIn(r); if (!r || typeof r !== 'object' || Array.isArray(r) || r.v !== 1 || !ptKey(r.d)) return null;
  const o = {d: r.d, u: r.u === 'kg' ? 'kg' : 'lb', ob: sStr(r.ob, 12), pl: sInt(r.pl, 0, 0, 7), gl: sInt(r.gl, 0, 0, 7), w8: ptArr(r.w8, 8).map(x => sInt(x, 0, 0, 7)), a: ptAckIn(r.a), ci: ptCiIn(r.ci), rp: ptRpIn(r.rp)};
  o.s = sArr(r.s, 70).map(x => ({id: sStr(x.id, 60), k: ptKey(x.k), t: sInt(x.t, 0, 0, 23), n: ptTxt(x.n, 60), m: sInt(x.m, 0, 0, 1440), c: sInt(x.c, 0, 0, 1440), r: sInt(x.r, 0, 0, 400), p: sInt(x.p, 0, 0, 99), e: Array.isArray(x.e) ? x.e.slice(0, 20).filter(Array.isArray).map(y => [ptTxt(y[0], 60), sStr(y[1], 400)]) : null})).filter(x => x.k);
  o.st = sArr(r.st, 60).map(x => ({k: ptKey(x.k), n: ptTxt(x.n, 60), m: sInt(x.m, 1, 1, 1440)})).filter(x => x.k);
  const four = v => ptArr(v, 4).map(x => sInt(x, 0, 0, 30000)), f = ptObj(r.f);
  if (r.f) { o.f = {g: Array.isArray(f.g) && f.g.length === 4 ? four(f.g) : null, d: {}, i: null}; Object.entries(ptObj(f.d)).slice(0, 40).forEach(([k, v]) => { if (ptKey(k) && Array.isArray(v) && v.length === 4) o.f.d[k] = four(v); });
    if (f.i) { o.f.i = {}; Object.entries(ptObj(f.i)).slice(0, 10).forEach(([k, L]) => { if (ptKey(k)) o.f.i[k] = ptArr(L, 40).filter(Array.isArray).map(e => [ptTxt(e[0], 30), ptTxt(e[1], 60), sStr(e[2], 24), sInt(e[3], 0, 0, 30000), sInt(e[4], 0, 0, 3000)]); }); } }
  if (r.w) { const s = ptArr(ptObj(r.w).s, 60).filter(Array.isArray).map(x => [ptKey(x[0]), sNum(x[1])]).filter(x => x[0] && x[1] > 0 && x[1] < 2000); if (s.length) o.w = {s, t: sNum(r.w.t, s[s.length - 1][1])}; }
  if (r.h) o.h = ptArr(r.h, 12).filter(Array.isArray).map(x => [HURT_Z.some(z => z[0] === x[0]) ? x[0] : '', sInt(x[1], 0, 0, 3)]).filter(x => x[0] && x[1]);
  if (r.g) { const g = ptObj(r.g), k = ['poids', 'maint', 'force', 'course', 'regul', 'plan'].includes(g.k) ? g.k : ''; if (k) o.g = {k, t: ptTxt(g.t, 60), p: sInt(g.p, 0, 0, 100), st: ['debut', 'ok', 'avance', 'retard', 'atteint', 'fini'].includes(g.st) ? g.st : 'debut', d: ptKey(g.d), w: sInt(g.w, 0, 0, 99), wn: sInt(g.wn, 0, 0, 99), by: g.by === 'pt' ? 'pt' : 'app'}; }
  return o;
}
/* Mots et propositions de l'entraîneur : x mot, r partage (routine, programme, étirements ; pg = programme suivi, programmes.js), g objectif alimentaire, w jours par semaine, d rendez-vous */
function ptMsgIn(raw) {
  let r = raw; if (typeof r === 'string') { try { r = JSON.parse(r); } catch (e) { return []; } } r = safeIn(r); const seen = new Set();
  return sArr(ptObj(r).l, 20).map(x => { const id = sStr(x.id, 24), o = {id: /^[a-z0-9]{4,24}$/i.test(id) ? id : '', t: sNum(x.t), k: sStr(x.k, 1), x: ptTxt(x.x, 600), ref: ptTxt(x.ref, 80)};
    if (!o.id || seen.has(o.id)) return null; seen.add(o.id);
    if (o.k === 'x') return o.x ? o : null;
    if (o.k === 'r') { o.kd = ['r', 'f', 's'].includes(x.kd) ? x.kd : ''; o.sid = /^[A-Za-z0-9]{8}$/.test(x.sid) ? x.sid : ''; o.n = ptTxt(x.n, 60); if (x.pg) { const pg = ptPgIn(x.pg); if (pg) o.pg = pg; } return o.kd && o.sid ? o : null; }
    if (o.k === 'd') { o.rv = /^[a-z0-9]{4,24}$/i.test(x.rv) ? String(x.rv) : ''; o.at = sNum(x.at); if (x.off) o.off = 1; return o.rv && o.at > 1.7e12 && o.at < Date.now() + 500 * 864e5 ? o : null; }
    if (o.k === 'g') { o.g = ptArr(x.g, 4).map(v => sInt(v, 0, 0, 10000)); return o.g.length === 4 && ptGoalOk(o.g) ? o : null; }
    if (o.k === 'w') { o.w = sInt(x.w, 0, 0, 7); return o.w ? o : null; } return null; }).filter(Boolean);
}
/* Objectif raisonnable : 1200 à 6000 kcal, et des macros qui vont avec les calories (à 15 % près). Un entraîneur ne peut pas proposer un régime extrême */
function ptGoalOk(g) { const [k, p, c, f] = g; return k >= PT_KMIN && k <= 6000 && p > 0 && p <= 500 && Math.abs(p * 4 + c * 4 + f * 9 - k) <= k * .15; }
/* Dernier jour où la personne a bougé (séance, cardio ou étirements) */
const ptLast = o => [...o.s, ...o.st].reduce((a, x) => x.k > a ? x.k : a, '');
/* Les 8 dernières semaines vues d'aujourd'hui : si le client n'a pas ouvert l'appli depuis, ses semaines glissent et les nouvelles sont vides */
function ptW8(o) { if (o.w8.length !== 8) return null; const g = Math.max(0, Math.min(8, Math.round(ptGap(ptWk(o.d), ptWk(dkey(new Date()))) / 7))); return [...o.w8.slice(g), ...Array(g).fill(0)]; }
const ptGoalN = o => o.gl || o.pl || 0;
/* Ce qui demande l'attention, du plus important au moins important : [{k, lv: 2 important | 1 à voir | 0 info, t}] */
function ptAlerts(x) {
  const o = x.o, A = [], today = dkey(new Date()), add = (k, lv, t) => A.push({k, lv, t}); if (!o) return [{k: 'bad', lv: 1, t: T('Données illisibles : il doit mettre l’appli à jour', 'Unreadable data: they need to update the app')}];
  const t0 = dkey(new Date(x.t0 || Date.now())), last = ptLast(o), idle = Math.max(0, ptGap(last || t0, today)), old = Math.max(0, ptGap(o.d, today)), since = ptGap(t0, today);
  if (since <= 3) add('new', 0, T('Nouveau client', 'New client'));
  if ((o.h || []).some(z => z[1] >= 2)) add('pain', 2, T('Douleur : ', 'Pain: ') + o.h.filter(z => z[1] >= 2).map(z => hurtZN(z[0]).toLowerCase()).join(', '));
  if (old >= PT_IDLE) add('off', 2, T(`Appli non ouverte depuis ${old} jours`, `App not opened for ${old} days`));
  else if (idle >= PT_IDLE && (last || since >= PT_IDLE)) add('idle', 2, last ? T(`Aucun entraînement depuis ${idle} jours`, `No training for ${idle} days`) : T('Aucune séance pour l’instant', 'No workout yet'));
  const n = ptGoalN(o), W8 = ptW8(o), lw = W8 ? W8[6] : null; if (n && lw != null && since >= 7 && lw < Math.ceil(n / 2) && idle < PT_IDLE) add('low', 1, T(`Semaine passée : ${lw} jour${lw > 1 ? 's' : ''} sur ${n}`, `Last week: ${lw} of ${n} days`));
  if (o.f) { const D = Object.keys(o.f.d).sort(), l = D[D.length - 1]; if (l && ptGap(l, today) >= 3 && D.length >= 3 && old < PT_IDLE) add('food', 1, T(`Alimentation non notée depuis ${ptGap(l, today)} jours`, `Food not logged for ${ptGap(l, today)} days`)); }
  const w = ptWeight(o); if (w && w.pc <= -1.2 && w.n >= 4) add('drop', 2, T('Poids en baisse rapide', 'Weight dropping fast'));
  const rp = o.rp[o.rp.length - 1]; if (rp && rp.t > (x.seen || 0)) add('msg', 1, T('Message à lire', 'Message to read'));
  ptMyPg().forEach(p => { if (p.u !== x.u) return; const l = ptLeft(p); if (l <= 7 && l > -14) add('end', 1, l > 0 ? T(`Programme fini dans ${l} jour${l > 1 ? 's' : ''}`, `Program ends in ${l} day${l > 1 ? 's' : ''}`) : T('Programme terminé', 'Program finished')); });
  const ci = o.ci[o.ci.length - 1]; if (ci && ci.t > (x.seen || 0)) add('ci', 1, T('Bilan de la semaine à lire', 'Weekly check-in to read'));
  if (o.s.some(s => s.p && ptGap(s.k, today) <= 2)) add('pr', 0, T('Record battu', 'New record'));
  return A.sort((a, b) => b.lv - a.lv);
}
/* Vitesse du poids : % par semaine sur les 28 derniers jours, droite de régression (une seule pesée bizarre ne crée pas d'alerte) */
function ptWeight(o) {
  if (!o.w) return null; const s = o.w.s, end = s[s.length - 1][0], L = s.filter(x => ptGap(x[0], end) <= 28).map(x => [ptGap(s[0][0], x[0]), x[1]]), n = L.length, span = n ? L[n - 1][0] - L[0][0] : 0; if (n < 3 || span < 10) return {cur: o.w.t, wk: null, pc: 0, n};
  const mx = L.reduce((a, x) => a + x[0], 0) / n, my = L.reduce((a, x) => a + x[1], 0) / n, b = L.reduce((a, x) => a + (x[0] - mx) * (x[1] - my), 0) / L.reduce((a, x) => a + (x[0] - mx) ** 2, 0); return {cur: o.w.t, wk: b * 7, pc: b * 7 / my * 100, n};
}
const ptNeed = x => ptAlerts(x).some(a => a.lv === 2) ? 2 : ptAlerts(x).some(a => a.lv === 1) ? 1 : 0;
