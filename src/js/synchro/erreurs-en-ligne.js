/* ===================== Erreurs du service en ligne (audit du 2026-12-25, B2) =====================
   Avant, presque toutes les erreurs de la base en ligne étaient avalées en silence : quota du jour atteint ou règle trop stricte après
   une publication, le joueur voyait des classements vides et des amis figés sans explication, et le propriétaire ne l'apprenait pas.
   Un seul passage, fbErr(erreur, où) :
   - simple coupure réseau : rien ;
   - quota atteint (resource-exhausted) : un message au joueur, une fois par minute au plus ;
   - refus (permission-denied) : pas de message (c'est aussi la réponse normale à un compte suspendu ou à deux écritures trop rapprochées),
     mais comme le quota il part dans les rapports de bugs (console.warn est repris par infra/bugs.js) : le propriétaire voit une règle trop stricte.
   Rend le code de l'erreur, pour l'appelant qui veut décider. */
let fbErrAt = 0;
function fbErr(e, where) {
  const c = String((e && e.code) || '').replace(/^firestore\//, '');
  if (!c || c === 'unavailable' || c === 'cancelled' || c === 'deadline-exceeded' || c === 'failed-precondition') return c;
  if (c === 'resource-exhausted' && Date.now() - fbErrAt > 60000) {
    fbErrAt = Date.now();
    try { toast(T('Service en ligne indisponible pour l’instant. Tes données restent sur ce téléphone.', 'Online service unavailable right now. Your data stays on this phone.')); } catch (x) {}
  }
  if (c === 'resource-exhausted' || c === 'permission-denied') { try { console.warn('Firestore', String(where || ''), c); } catch (x) {} }
  return c;
}
