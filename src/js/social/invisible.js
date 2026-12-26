/* ===================== Mode invisible (12.30x, demande du propriétaire : « comme Messenger ») =====================
   Cache aux amis le « en train de s'entraîner » : notification de départ (frGo), carte En direct (liveState), séance en cours sur la fiche (o.lw de frSocial).
   Permanent : S.settings.invis ; pour une seule séance : S.active.inv (bouton œil de la barre de séance). La séance finie reste visible comme avant (fil, défis, classements). */
/* Choix avant la 1re utilisation (2026-12-23, Loi 25 + demande du propriétaire) : goShare encore indéfini = rien n'est montré aux amis ;
   au 1er départ de séance avec des amis en ligne, une fenêtre demande. Oui : notification + En direct ; Non : mode invisible. */
const invisNow = () => !!(S.settings.invis || S.settings.goShare == null || (S.active && S.active.inv));
const shAsk = () => S.settings.goShare == null && !S.settings.invis && (FRS().list || []).some(f => fbIs(f.c));
function shChoose() {
  if ($('#shch')) return;
  modal(`${shHead(T('Montrer à tes amis quand tu t’entraînes?', 'Show your friends when you’re training?'))}<div class="sbd">
    <p class="small" style="margin:0 0 8px">${T('Si tu acceptes, tes amis reçoivent une notification quand tu commences une séance (avec le nom de ta routine), voient ta séance « En direct » et peuvent la faire avec toi, sans voir tes charges prévues.', 'If you accept, your friends get a notification when you start a workout (with your routine’s name), see it “Live” and can do it with you, without seeing your planned weights.')}</p>
    <p class="small muted" style="margin:0 0 12px">${T('Dans tous les cas, tes séances finies restent visibles par tes amis. Tu peux changer d’avis dans Réglages > Notifications et rappels, ou cacher une seule séance avec l’œil.', 'Either way, your finished workouts stay visible to your friends. You can change your mind in Settings > Notifications and reminders, or hide a single workout with the eye.')}</p>
    <button class="btn primary block" data-act="sh-yes">${T('Oui, montrer', 'Yes, show')}</button>
    <button class="btn block" data-act="sh-no" style="margin-top:8px">${T('Non, rester invisible', 'No, stay invisible')}</button></div>`, {id: 'shch'});
}
function shPick(yes) {
  S.settings.goShare = !!yes; if (yes) delete S.settings.invis; else S.settings.invis = true;
  save(); closeModal(); render();
  try { liveSync(true); if (frOn()) frQueue(false); } catch (e) {}
  if (yes) { try { frGo.k = 0; frGo(); } catch (e) {} }
}
function invisTog() {
  const a = S.active; if (!a) return;
  if (S.settings.goShare == null) { shChoose(); return; }
  if (S.settings.invis) { toast(T('Le mode invisible est activé dans Réglages > Amis', 'Invisible mode is on in Settings > Friends')); return; }
  a.inv = !a.inv; save(); render();
  toast(a.inv ? T('Séance invisible : tes amis ne voient pas que tu t’entraînes', 'Invisible workout: your friends don’t see you training') : T('Tes amis peuvent voir que tu t’entraînes', 'Your friends can see you training'));
  try { liveSync(true); if (typeof frQueue === 'function' && frOn()) frQueue(false); } catch (e) {}
}
