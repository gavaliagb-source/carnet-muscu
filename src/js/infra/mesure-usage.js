/* ===================== Mesure d'usage anonyme =====================
   Quelles fonctionnalités sont vraiment ouvertes (boutique, dé, raid, défis, défi de la semaine) : une fois par fonctionnalité et par ouverture
   de l'appli, cumulé dans la journée, puis envoyé le lendemain en UN seul document anonyme (identifiant tiré au hasard, pas ton compte). */
const USE_K = ['shop', 'dice', 'raid', 'ch', 'dg'], useSeen = new Set();
const useOn = () => useAgreed() && GAME(); /* seulement avec l'accord du joueur (accord-diagnostic.js) */
function useMark(k) {
  try { if (!useOn() || !USE_K.includes(k) || useSeen.has(k)) return; useSeen.add(k); const d = dkey(new Date());
    if (!S.use || S.use.d !== d) { if (S.use && S.use.d) (S.useQ = S.useQ || []).push(S.use); S.use = {d, c: {}}; }
    S.use.c[k] = Math.min(500, (+S.use.c[k] || 0) + 1); saveLocal(); } catch (e) {}
}
async function useFlush() { // les journées terminées partent (une écriture par jour), dès qu'on est connecté
  try { const today = dkey(new Date()); if (S.use && S.use.d && S.use.d < today) { (S.useQ = S.useQ || []).push(S.use); S.use = null; }
    const Q = (S.useQ || []).filter(x => x && x.d && Object.keys(x.c || {}).length && x.d >= dkey(new Date(Date.now() - 7 * 864e5))); S.useQ = Q; if (!Q.length || !useOn()) return;
    const u = fbMe(); if (!u) return; if (!S.useId) S.useId = Array.from({length: 12}, () => 'abcdefghijklmnopqrstuvwxyz0123456789'[Math.floor(Math.random() * 36)]).join('');
    for (const x of Q.slice()) { const c = {}; USE_K.forEach(k => { if (x.c[k]) c[k] = Math.min(500, Math.round(+x.c[k])); });
      await fbDb().collection('use').doc(x.d + '_' + S.useId).set({d: x.d, c, v: APP_VERSION, l: isEN() ? 'en' : 'fr'}); S.useQ = S.useQ.filter(y => y !== x); }
    saveLocal(); } catch (e) {}
}
setTimeout(useFlush, 9000);
