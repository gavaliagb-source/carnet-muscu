/* ===================== Montre : ordres numérotés ===================== */
/* Pendant une séance, la montre garde chaque ordre (série faite, ajoutée, retirée, terminer…) et le renvoie tant que le téléphone n'a pas répondu
   « reçu jusqu'au numéro n » (S.active.wq, renvoyé dans l'état). Un ordre peut donc arriver en retard, en double ou après un redémarrage :
   il s'applique une seule fois, dans l'ordre, et seulement à SA séance (id). Côté montre : Cmds.kt (branche android) ; copie pour les tests : tests/fausse-montre.js. */
let wearDirect = false; /* série chronométrée validée à la montre : validée, au lieu de lancer le chronomètre du téléphone */
let wearLog = []; /* derniers ordres appliqués, rejoués si « Annuler » remet une copie d'avant */
function wearQueue(d) {
  let n = 0;
  for (const c of Array.isArray(d.q) ? d.q : []) {
    const A = S.active; if (!A || !c || A.start !== c.id || !(+c.n > (+A.wq || 0))) continue;
    A.wq = +c.n; n++;
    wearLog.push(c); if (wearLog.length > 60) wearLog.shift();
    try { wearQDo(A, c); } catch (e) { console.warn('montre', e); }
  }
  if (n) { save(); saveLocalNow(); } /* « reçu » ne part qu'après l'écriture : une appli fermée par Android ne perd rien */
  wearPush(true, 1);
}
/* Après « Annuler » : la copie remise date d'avant les derniers ordres de la montre. */
function wearRedo() { if (S.active && wearLog.length) wearQueue({q: wearLog.slice()}); }
/* Chaque exercice et chaque série de la séance porte un petit identifiant (wk), envoyé à la montre : l'ordre vise la bonne série même si le téléphone
   a déplacé un exercice, ajouté un échauffement ou retiré une série entre-temps. Écrits tout de suite ; jamais gardés dans l'historique. */
function wearIds(A) {
  const seen = new Set(); let n = 0;
  const one = x => { if (!x.wk || seen.has(x.wk)) { do x.wk = Math.random().toString(36).slice(2, 7); while (seen.has(x.wk)); n++; } seen.add(x.wk); };
  A.exercises.forEach(e => { one(e); (e.sets || []).forEach(one); });
  if (n) saveLocalNow();
}
function wearQEx(X, c) {
  const i = X.findIndex(x => x.wk && x.wk === c.ek); if (i >= 0) return i;
  return X.findIndex(x => x.name === c.nm);
}
function wearQDo(A, c) {
  const now = Date.now(), t = +c.t > new Date(A.start).getTime() && +c.t < now ? +c.t : now, age = now - t;
  if (c.a === 'cancel') { sayYes(() => fakeAct('cancel-workout', {})); if (!S.active) clStop(); return; }
  if (c.a === 'finish') { if (age > 60000) A.endAt = t; sayYes(() => fakeAct('finish', {})); if (S.active === A && age > 60000) delete A.endAt; return; }
  if (c.a === 'clfinish') { if (A.cl) clFinish(true); return; }
  const ei = wearQEx(A.exercises, c), e = A.exercises[ei]; if (!e) return;
  if (c.a === 'swap') { if (c.nn) replaceExercise(ei, {name: String(c.nn), lib: c.l || undefined}); return; }
  if (c.a === 'add-set') { fakeAct('add-set', {e: ei}); if (c.nk) e.sets[e.sets.length - 1].wk = String(c.nk); return; }
  let si = e.sets.findIndex(y => y.wk && y.wk === c.sk);
  if (si < 0 && c.a === 'done') { /* série disparue au téléphone entre-temps : elle a été faite, elle est remise (jamais mise à la place d'une autre) */
    fakeAct('add-set', {e: ei}); si = e.sets.length - 1; const y = e.sets[si]; y.wk = String(c.sk || ''); if (c.ty === 'W') y.t = 'W';
  }
  const x = e.sets[si]; if (!x) return;
  if (c.a === 'del-set') { if (e.sets.length > 1) { e.sets.splice(si, 1); render(); } return; }
  if (c.a === 'type') { if (['W', 'D', 'F'].includes(c.v)) x.t = c.v; else delete x.t; render(); return; }
  if (c.a === 'done') wearDone(A, ei, si, c, age);
}
/* Série validée à la montre. hf = premier côté seulement ; age = temps écoulé depuis le geste (message en retard). */
function wearDone(A, ei, si, d, age) {
  const e = A.exercises[ei], x = e && e.sets[si]; if (!x || x.done) return;
  if (d.hf && (x.h || !uniOn(e))) return;
  if (d.w != null && d.w !== '' && !isNaN(+d.w)) setLiveWeight(x, wSave(e.name, String(+d.w)), sideOf(e.name) ? 'side' : 'total');
  if (d.r != null && +d.r > 0) x.r = String(Math.round(+d.r));
  if (d.n && !d.hf && uniOn(e)) x.h = 1;
  const end0 = timerEnd, tot0 = timerTot, t0 = Date.now();
  wearDirect = !(sw && sw.ei === ei && sw.si === si);
  try { fakeAct('done', {e: ei, s: si}); } finally { wearDirect = false; }
  if (x.done) wearTicked(A, ei, si);
  if (age > 3000) {
    if (x.done) x.ta = t0 - age;
    /* Le repos a commencé au moment du geste, pas à l'arrivée du message ; un repos plus récent lancé au téléphone reste. */
    if (timerEnd > t0 && timerEnd !== end0) {
      timerEnd -= age; if (end0 > timerEnd) { timerEnd = end0; timerTot = tot0; }
      if (timerEnd <= t0 + 1000) stopTimer(); else { restSave(); wearPush(); lockSync(); scheduleBeeps((timerEnd - t0) / 1000); restSW(timerEnd); tickTimer(); }
    }
  }
  /* Record : la montre le montre (éclair et double vibration) */
  try { if (x.done && age < 15000 && livePR(ei, si)) wearPr = Date.now(); } catch (er) {}
}
