/* ===================== Mode invisible (12.30x, demande du propriétaire : « comme Messenger ») =====================
   Cache aux amis le « en train de s'entraîner » : notification de départ (frGo), carte En direct (liveState), séance en cours sur la fiche (o.lw de frSocial).
   Permanent : S.settings.invis ; pour une seule séance : S.active.inv (bouton œil de la barre de séance). La séance finie reste visible comme avant (fil, défis, classements). */
const invisNow = () => !!(S.settings.invis || (S.active && S.active.inv));
function invisTog() {
  const a = S.active; if (!a) return;
  if (S.settings.invis) { toast(T('Le mode invisible est activé dans Réglages > Amis', 'Invisible mode is on in Settings > Friends')); return; }
  a.inv = !a.inv; save(); render();
  toast(a.inv ? T('Séance invisible : tes amis ne voient pas que tu t’entraînes', 'Invisible workout: your friends don’t see you training') : T('Tes amis peuvent voir que tu t’entraînes', 'Your friends can see you training'));
  try { liveSync(true); if (typeof frQueue === 'function' && frOn()) frQueue(false); } catch (e) {}
}
