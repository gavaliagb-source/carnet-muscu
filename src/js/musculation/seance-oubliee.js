/* ===================== 12.301.0 : séance restée ouverte =====================
   Demandé par le propriétaire : « tu as oublié de fermer ta séance ». Chaque série cochée garde son heure (s.ta) ; au retour dans l'appli, si plus rien n'a été coché depuis un bon moment, on propose de finir à
   la bonne heure. Sans réponse, « Terminer » donne quand même la bonne durée (woEnd). Jamais pendant un cardio en direct, un repos ou des étirements. */
const WO_IDLE = 90 * 60e3, WO_IDLE_ALL = 30 * 60e3, WO_TAIL = 5 * 60e3; /* oubliée après 90 min sans série, 30 min si tout est coché ; la fin est mise 5 min après la dernière série */
const woLast = a => Math.max(0, ...a.exercises.flatMap(e => e.sets.map(s => s.done ? +s.ta || 0 : 0)));
const woKept = s => s.done || (s.r !== '' && s.r != null && +s.r > 0);
const woSets = a => a.exercises.flatMap(e => e.sets);
const woIdle = a => { const L = woSets(a); return L.length && L.every(s => s.done) ? WO_IDLE_ALL : WO_IDLE; };
/* Fin réelle : l'heure choisie dans la fenêtre, sinon 5 min après la dernière série si « Terminer » a été oublié, sinon maintenant */
function woEnd(a) {
  const now = Date.now(), t0 = +new Date(a.start), last = woLast(a); if (+a.endAt) return +a.endAt;
  if (last > t0) return now - last > woIdle(a) ? Math.min(now, last + WO_TAIL) : now;
  const n = woSets(a).filter(woKept).length; /* répétitions écrites mais rien de coché : pas d'heure, environ 4 min par série */
  return n && now - t0 > 4 * 3600e3 ? t0 + n * 4 * 60e3 : now;
}
function woForgot() {
  const a = S.active; if (!a || a.cl || !Array.isArray(a.exercises) || timerEnd > Date.now() || (stp && !stp.done) || (tmp && !tmp.done)) return false;
  return Date.now() - Math.max(+new Date(a.start), woLast(a), +a.fgOk || 0) > woIdle(a);
}
function woForgotAsk(n = 0) {
  if (document.visibilityState !== 'visible' || !woForgot() || $('#wofg')) return;
  if (modals.length) { if (n < 40) setTimeout(() => woForgotAsk(n + 1), 3000); return; } /* une autre fenêtre est ouverte : juste après elle */
  const a = S.active, d0 = new Date(a.start), last = woLast(a), end = new Date(woEnd(a)), hh = d => d.toLocaleTimeString(LOC(), {hour: 'numeric', minute: '2-digit'});
  const day = dkey(d0) === dkey(new Date()) ? T('aujourd’hui', 'today') : d0.toLocaleDateString(LOC(), {weekday: 'long', day: 'numeric', month: 'long'});
  const L = woSets(a), any = L.some(woKept), miss = L.filter(s => !woKept(s)).length, min = Math.round((end - d0) / 60000);
  modal(`<h2>${T('Tu as oublié de fermer ta séance', 'You forgot to finish your workout')}</h2>
    <p><b>${esc(a.routineName || '')}</b><br>${T(`Commencée ${day} à ${hh(d0)}.`, `Started ${day} at ${hh(d0)}.`)} ${last ? T(`Dernière série cochée à ${hh(new Date(last))}.`, `Last set checked at ${hh(new Date(last))}.`) : any ? '' : T('Aucune série cochée.', 'No set checked.')}</p>
    ${any && miss ? `<p class="muted small">${T(miss > 1 ? `${miss} séries vides ne seront pas comptées.` : 'Une série vide ne sera pas comptée.', miss > 1 ? `${miss} empty sets won’t be counted.` : 'One empty set won’t be counted.')}</p>` : ''}
    ${any ? `<button class="btn primary block" data-act="wofg-end">${T(`Terminer à ${hh(end)} · ${hm(min)}`, `Finish at ${hh(end)} · ${hm(min)}`)}</button>` : `<button class="btn primary block" data-act="wofg-drop">${T('Effacer cette séance vide', 'Delete this empty workout')}</button>`}
    <button class="btn block" data-act="wofg-go" style="margin-top:8px">${T('Je m’entraîne encore', 'I’m still working out')}</button>`, {id: 'wofg'});
}
function woForgotDo(k) {
  const a = S.active; closeModal(); if (!a) return;
  if (k === 'go') { a.fgOk = Date.now(); save(); openWorkout(); return; }
  if (k === 'drop') { sayYes(() => fakeAct('cancel-workout', {})); return; }
  a.endAt = woEnd(a); sayYes(() => fakeAct('finish', {}));
  if (S.active === a) { delete a.endAt; openWorkout(); } /* charge invalide à corriger : la séance reste ouverte */
}
setTimeout(() => woForgotAsk(), 1800);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') setTimeout(() => woForgotAsk(), 900); });
