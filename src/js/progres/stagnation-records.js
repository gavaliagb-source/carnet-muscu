/* ===================== v5 : stagnation, records en direct, maximums, récupération, programmes, image, médailles, bilan ===================== */
const bestVal = e => { const ws = work(e.sets).filter(s => s.u !== 's'); if (!ws.length) return 0; const v = Math.max(...ws.map(s => e1rm(s.w, s.r))); return v > 0 ? v : Math.max(...ws.map(s => +s.r || 0)) / 1000; };
/* Plateau = aucune progression (charge, reps ou 1RM estimé) depuis au moins 4 séances ET 3 semaines,
   sur un exercice fait récemment. On compare seulement aux 10 dernières semaines (une vieille marque d'avant une sèche ne compte pas). */
const STAG_N = 4, STAG_DAYS = 21, STAG_WIN = 70, STAG_RECENT = 21;
const sesMet = e => {
  const ws = work(e.sets).filter(s => s.u !== 's'); if (!ws.length) return null;
  const top = Math.max(...ws.map(s => +s.w || 0));
  return {top, reps: ws.filter(s => (+s.w || 0) === top).reduce((a, s) => a + (+s.r || 0), 0), e: Math.max(...ws.map(s => e1rm(s.w, s.r))), maxR: Math.max(...ws.map(s => +s.r || 0))};
};
function stagnation(name) { const wc = wcGet(), m = wc ? (wc.stag || (wc.stag = new Map())) : PC.stag || (PC.stag = new Map()), k = name + '|' + dkey(new Date()); if (!m.has(k)) m.set(k, stagnation0(name)); return m.get(k); }
function stagnation0(name) {
  if (S.settings.stagOff) return null;
  const ign = exercisePreference(S.settings.stagIgn, name); if (ign && Date.now() < ign) return null;
  const now = Date.now();
  const ss = exSessions(name).slice().sort((a, b) => a.h.date.localeCompare(b.h.date)).filter(x => now - new Date(x.h.date) <= STAG_WIN * 864e5);
  if (ss.length < STAG_N + 1 || ss.some(x => x.e.sets.some(s => s.u === 's'))) return null;
  if (now - new Date(ss[ss.length - 1].h.date) > STAG_RECENT * 864e5) return null;
  let best = null, bestReps = {}, lastProg = 0;
  ss.forEach((x, i) => {
    const m = sesMet(x.e); if (!m) return;
    if (!best) { best = m; bestReps[m.top] = m.reps; lastProg = i; return; }
    const bw = m.top === 0 && best.top === 0;
    const prog = bw ? m.maxR > best.maxR || m.reps > (bestReps[0] || 0)
      : m.e > best.e * 1.01 || m.top > best.top || m.reps > (bestReps[m.top] ?? Infinity);
    if (prog) lastProg = i;
    if (m.e > best.e || m.top > best.top || (bw && m.maxR > best.maxR)) best = {...best, e: Math.max(best.e, m.e), top: Math.max(best.top, m.top), maxR: Math.max(best.maxR, m.maxR)};
    bestReps[m.top] = Math.max(bestReps[m.top] || 0, m.reps);
  });
  const k = ss.length - 1 - lastProg, days = (now - new Date(ss[lastProg].h.date)) / 864e5;
  if (k < STAG_N || days < STAG_DAYS) return null;
  const b = ss[lastProg].e, bs = work(b.sets).filter(s => s.u !== 's').reduce((m, s) => (e1rm(s.w, s.r) || (+s.r / 1000)) > (e1rm(m.w, m.r) || (+m.r / 1000)) ? s : m);
  return {k, wk: Math.floor(days / 7), date: ss[lastProg].h.date, best: `${bs.w === '' || bs.w == null ? BWL() : DN(bs.w)}×${bs.r}`, last: ss.slice(lastProg).slice(-7)};
}
/* ---------- Plan de relance : 6 séances concrètes pour casser un plateau ---------- */
const SP_N = 6;
function spMake(name) { // à partir de ta meilleure série : 2 séances allégées, 3 séances dans une autre plage de reps, puis l'essai du record
  const st = stagnation(name); if (!st) return null; const b = st.last[0] && st.last[0].e; const bs = b && work(b.sets).filter(x => x.u !== 's' && +x.r > 0).reduce((m, x) => !m || e1rm(x.w, x.r) > e1rm(m.w, m.r) ? x : m, null); if (!bs) return null;
  const w = +bs.w || 0, r = +bs.r, rd = v => w > 0 ? Math.max(incr(), Math.round(v / incr()) * incr()) : 0, hiRep = r <= 8;
  return {w, r, steps: [
    {w: rd(w * .9), r, n: 3, t: ['Allège', 'Lighter']}, {w: rd(w * .9), r: r + 1, n: 3, t: ['Allège', 'Lighter']},
    {w: rd(hiRep ? w * .85 : w * 1.07), r: hiRep ? 12 : Math.max(4, r - 4), n: 3, t: [hiRep ? 'Plus de reps' : 'Plus lourd', hiRep ? 'More reps' : 'Heavier']},
    {w: rd(hiRep ? w * .85 : w * 1.1), r: hiRep ? 13 : Math.max(4, r - 4), n: 3, t: [hiRep ? 'Plus de reps' : 'Plus lourd', hiRep ? 'More reps' : 'Heavier']},
    {w: rd(hiRep ? w * .88 : w * 1.14), r: hiRep ? 14 : Math.max(4, r - 3), n: 3, t: [hiRep ? 'Plus de reps' : 'Plus lourd', hiRep ? 'More reps' : 'Heavier']},
    {w: w, r: r + 1, n: 3, t: ['Bats ton record', 'Beat your record']}]};
}
/* plan rangé sous le nom écrit (norm) ; un nom lié au même exercice le retrouve aussi */
const spGet = name => { const P = S.stagPlan || {}; if (P[norm(name)]) return P[norm(name)]; const k = exerciseKey(name), f = Object.keys(P).find(x => exerciseKey(x) === k); return f ? P[f] : null; };
const spDone = (P, name) => exSessions(name).filter(x => +new Date(x.h.date) >= P.s).length; // séances faites depuis le début du plan
function spStep(name) { const P = spGet(name); if (!P) return null; const i = spDone(P, name); if (i >= SP_N || Date.now() - P.s > 60 * 864e5) return null; return {P, i, st: P.steps[i]}; }
const spW = v => v > 0 ? `${DN(v)} ${U()}` : BWL();
function spCheck(h) { // fin de séance : record battu ou plan terminé
  const P = S.stagPlan; if (!P || !h) return; let ch = false;
  Object.keys(P).forEach(k => { const p = P[k], e = h.exercises.find(x => norm(x.name) === k) || h.exercises.find(x => exerciseKey(x.name) === exerciseKey(k)); if (!e) { if (Date.now() - p.s > 60 * 864e5) { delete P[k]; ch = true; } return; }
    const best = Math.max(0, ...work(e.sets).filter(x => x.u !== 's').map(x => e1rm(x.w, x.r))), beat = best > e1rm(p.w, p.r) + 1e-9;
    if (beat || spDone(p, e.name) >= SP_N) { delete P[k]; ch = true; (S.settings.stagIgn = S.settings.stagIgn || {}); delete S.settings.stagIgn[k];
      setTimeout(() => notice(beat ? T(`Plateau surmonté sur ${e.name}! Nouveau record.`, `Plateau broken on ${e.name}! New record.`) : T(`Plan de relance terminé sur ${e.name}.`, `Comeback plan finished on ${e.name}.`)), 3000); } });
  if (ch) save();
}
function spLine(name, ei) { const x = spStep(name); if (!x) return '';
  return `<div class="last spline"><span>${ic('chart', 13)} ${T('Plan de relance', 'Comeback plan')} ${x.i + 1}/${SP_N}${CLN()} <b>${esc(T(x.st.t[0], x.st.t[1]))}</b> · ${x.st.n}×${x.st.r} ${T('à', 'at')} ${spW(x.st.w)}</span>${ei != null ? `<button class="btn sm" data-act="sp-fill" data-e="${ei}">${T('Remplir', 'Fill in')}</button>` : ''}</div>`; }
function spHtml(name, ei) {
  const cur = spGet(name), pl = cur || spMake(name); if (!pl) return '';
  const i = cur ? Math.min(SP_N - 1, spDone(cur, name)) : -1;
  return `<h3>${T('Plan de relance (6 séances)', 'Comeback plan (6 workouts)')}</h3><div class="card small" style="margin:6px 0 10px">${pl.steps.map((x, j) => `<div class="row between" style="padding:3px 0;${j === i ? 'font-weight:700;color:var(--accent)' : j < i ? 'opacity:.55' : ''}"><span>${j + 1}. ${esc(T(x.t[0], x.t[1]))}</span><span>${x.n}×${x.r} ${T('à', 'at')} ${spW(x.w)}</span></div>`).join('')}
    <p class="muted" style="margin:6px 0 0">${T(`Ta meilleure série : ${spW(pl.w)} × ${pl.r}. On allège pour récupérer, on change de plage pour relancer le muscle, puis tu attaques ton record.`, `Your best set: ${spW(pl.w)} × ${pl.r}. Lighten to recover, switch rep range to wake the muscle up, then go for your record.`)}</p></div>
    ${cur ? `<button class="btn block" data-act="sp-stop" data-n="${esc(name)}">${T('Arrêter le plan', 'Stop the plan')}</button>` : `<button class="btn primary block" data-act="sp-on" data-n="${esc(name)}"${ei != null ? ` data-e="${ei}"` : ''}>${T('Activer ce plan', 'Start this plan')}</button>`}`;
}
function stagBtn(name, ei) {
  if (spStep(name)) return spLine(name, ei);
  const st = stagnation(name); if (!st) return '';
  return `<button class="stag" data-act="stag" data-n="${esc(name)}" ${ei != null ? `data-e="${ei}"` : ''}>⚠️ ${T(`Plateau depuis ${st.wk} semaines (${st.k} séances)`, `Plateau for ${st.wk} weeks (${st.k} workouts)`)} <span class="muted">· ${T('voir les solutions', 'see options')} ›</span></button>`;
}
function openStag(name, ei) {
  const st = stagnation(name); if (!st) return;
  const re = S.routines.flatMap(r => r.exercises).find(x => exerciseKey(x.name) === exerciseKey(name));
  const rr = re ? String(re.reps || '') : '';
  const m = rr.match(/(\d+)\s*-\s*(\d+)/), lo = m ? +m[1] : 8;
  const alt = lo <= 8 ? '10-15' : '5-8';
  const hist = st.last.map(({h: hh, e}) => `${dateFr(hh.date)} : ${work(e.sets).map(s => `${s.w === '' || s.w == null ? BWL() : DN(s.w)}×${s.r}`).join(', ')}`).join('<br>');
  modal(`<div class="row between"><h2>⚠️ ${esc(name)}</h2><button class="btn sm" data-act="close">✕</button></div>
    <p class="muted small">${T(`Ta dernière progression date du <b>${dateFr(st.date)}</b> (${st.best}). Depuis, <b>${st.k} séances</b> en ${st.wk} semaines sans faire mieux : ni plus de charge, ni plus de répétitions à la même charge.`, `Your last progress was on <b>${dateFr(st.date)}</b> (${st.best}). Since then, <b>${st.k} workouts</b> over ${st.wk} weeks without doing better: no more weight, no more reps at the same weight.`)}</p>
    <div class="card small">${hist}</div>
    ${spHtml(name, ei)}
    <h3>${T('Autres solutions', 'Other options')}</h3>
    <ol class="small" style="padding-left:20px;margin:6px 0 12px">
      <li style="margin:6px 0"><b>${T('Change la plage de répétitions', 'Change the rep range')}</b> : ${T(`passe à ${alt} répétitions pendant 3-4 semaines${rr ? ` (au lieu de ${esc(rr)})` : ''}, puis reviens.`, `switch to ${alt} reps for 3-4 weeks${rr ? ` (instead of ${esc(rr)})` : ''}, then come back.`)}</li>
      <li style="margin:6px 0"><b>${T('Mini-décharge', 'Mini deload week')}</b> : ${T('baisse la charge de 10 % pendant une séance, puis remonte. Le record tombe souvent 1 ou 2 séances plus tard.', 'drop the weight by 10 % for one workout, then go back up. You often beat your record 1-2 workouts later.')}</li>
      <li style="margin:6px 0"><b>${T('Remplace l\'exercice', 'Replace the exercise')}</b> : ${T('une variante proche (haltères au lieu de barre, machine, autre angle) pendant un bloc.', 'a close variation (dumbbells instead of barbell, machine, another angle) for a block.')}</li>
      <li style="margin:6px 0"><b>${T('Vérifie la récupération', 'Check recovery')}</b> : ${T('sommeil, protéines et nombre de séries sur ce muscle cette semaine.', 'sleep, protein and number of sets on that muscle this week.')}</li>
      <li style="margin:6px 0"><b>${T('En perte de poids?', 'Cutting?')}</b> : ${T('garder tes charges en mangeant moins, c\'est déjà une réussite. Tu peux ignorer l\'alerte.', 'keeping your weights while eating less is already a win. You can ignore the alert.')}</li>
    </ol>
    <div class="menu">
      ${ei != null ? `<button class="btn block" data-act="stag-deload" data-e="${ei}">🪶 ${T('Appliquer −10 % sur cet exercice aujourd\'hui', 'Apply −10 % to this exercise today')}</button>
      <button class="btn block" data-act="ex-replace" data-e="${ei}">🔄 ${T('Remplacer l\'exercice', 'Replace the exercise')}</button>` : ''}
      <button class="btn block" data-act="stag-ai" data-n="${esc(name)}">${ic('bot', 16)} ${T('Demander au coach quoi faire', 'Ask the coach what to do')}</button>
      <button class="btn block" data-act="stag-ign" data-n="${esc(name)}">🔕 ${T('Ignorer pour cet exercice (4 semaines)', 'Ignore for this exercise (4 weeks)')}</button>
    </div>`);
}
function stagPrompt(name) {
  const st = stagnation(name);
  const lines = st.last.map(({h: hh, e}) => `${new Date(hh.date).toLocaleDateString(LOC())} : ${work(e.sets).map(s => `${s.w === '' || s.w == null ? BWL() : s.w}×${s.r}`).join(', ')}`).join('\n');
  return T(`Je stagne sur « ${name} » depuis ${st.k} séances (${st.wk} semaines) (charges en ${U()}${effTxt()}). Mes dernières séances :\n${lines}\n\nQue me conseilles-tu (plage de reps, deload, variante, volume)? Si tu modifies ma routine, donne-la dans ce format :\nROUTINE: Nom\n- Exercice | séries x plage de reps (ex. 3 x 8-10) | charge ${U()} | note | R:90\n\nMa question : `,
    `I've stalled on “${name}” for ${st.k} workouts (${st.wk} weeks) (weights in ${U()}${effTxt()}). My latest workouts:\n${lines}\n\nWhat do you suggest (rep range, deload, variation, volume)? If you change my routine, give it in this format:\nROUTINE: Name\n- Exercise | sets x rep range (e.g. 3 x 8-10) | weight ${U()} | note | R:90\n\nMy question: `);
}
function stagCard() {
  const names = [...new Set(S.routines.flatMap(r => r.exercises.map(e => e.name)))].filter(n => stagnation(n));
  if (!names.length) return '';
  return `<div class="card" style="border-color:var(--warm)"><b>⚠️ ${T(`${names.length} exercice${names.length > 1 ? 's' : ''} qui stagne${names.length > 1 ? 'nt' : ''}`, `${names.length} stalled exercise${names.length > 1 ? 's' : ''}`)}</b>
    <div class="chips" style="margin:8px 0 0">${names.map(n => `<button class="chip" data-act="stag" data-n="${esc(n)}">${esc(n)}</button>`).join('')}</div></div>`;
}

/* ----- Record en direct ----- */
function livePR(ei, si) {
  const e = S.active.exercises[ei], s = e.sets[si];
  if (isW(s) || isTimed(e)) return false;
  const w = +s.w || 0, r = +s.r || 0; if (!r) return false;
  const hs = S.history.flatMap(h => h.exercises.filter(x => exerciseKey(x.name) === exerciseKey(e.name)).flatMap(x => work(x.sets).map(y => ({...y, _t: +new Date(h.date)})))).filter(x => x.u !== 's');
  if (!hs.length) return false;
  const others = e.sets.filter((x, j) => j !== si && x.done && !isW(x));
  const all = hs.concat(others);
  if (w > 0) { const v = e1rm(w, r), b = Math.max(0, ...all.map(x => e1rm(x.w, x.r))); if (b > 0 && v > b + 1e-9) return true; const same = all.filter(x => +x.w === w && (!x._t || Date.now() - x._t <= REP_PR_DAYS * 864e5)); return same.some(x => x._t) && r > Math.max(...same.map(x => +x.r || 0)); }
  const bw = all.filter(x => !(+x.w > 0)); return bw.length > 0 && r > Math.max(...bw.map(x => +x.r || 0));
}

/* ----- Tableau des maximums ----- */
function maxTable(rec) {
  if (!rec || !rec.best || !(rec.best.v > 0)) return '';
  const one = rec.best.v, inc = incr(), rnd = v => Math.round(v / inc) * inc;
  const rows = [1, 2, 3, 5, 6, 8, 10, 12, 15].map(r => { const w = r === 1 ? one : one / (1 + r / 30); return `<tr><td>${r}</td><td><b>${rnd(w)} ${U()}</b></td><td class="muted">${Math.round(w / one * 100)} %</td></tr>`; }).join('');
  return `<div class="card"><h3>📐 ${T('Tes maximums estimés', 'Your estimated maxes')}</h3>
    <p class="muted small" style="margin:2px 0 8px">${T(`Calculé à partir de ta meilleure série (${DN(rec.best.w)}×${rec.best.r}). Utile quand l'IA te donne une nouvelle plage de répétitions.`, `Based on your best set (${DN(rec.best.w)}×${rec.best.r}). Handy when the AI gives you a new rep range.`)}</p>
    <table class="stbl mxt"><thead><tr><th>${T('RÉP.', 'REPS')}</th><th>${T('CHARGE', 'WEIGHT')}</th><th>% 1RM</th></tr></thead><tbody>${rows}</tbody></table></div>`;
}

