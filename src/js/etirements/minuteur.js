/* ---------- Minuteur ---------- */
let timerEnd = 0, timerInt = null;
/* Secondes de repos restantes, arrondies vers le haut comme tous les autres minuteurs et comme la montre : « 1 » dure une vraie seconde et 0 tombe avec le signal
   (avant 12.290.0 : au plus proche, donc une demi-seconde d'avance sur la montre et sur le son). */
function restLeft() { return Math.max(0, Math.ceil((timerEnd - Date.now()) / 1000)); }
/* Le repos en cours est gardé sur le téléphone : si la page se rafraîchit ou se recharge, le minuteur reprend où il en était. */
function restSave() {
  const rest = {e: timerEnd, t: timerTot};
  if (S.active) { S.active.restState = rest; save(); }
  try { localStorage.setItem('rn_rest', JSON.stringify(rest)); } catch (e) {}
}
function restForget() {
  if (S.active?.restState) { delete S.active.restState; save(); }
  try { localStorage.removeItem('rn_rest'); } catch (e) {}
}
function restResume() {
  try {
    const r = S.active?.restState || JSON.parse(localStorage.getItem('rn_rest') || 'null');
    if (!r || !S.active || !(r.e > Date.now() + 500) || r.e - Date.now() > 3600e3) { restForget(); return; }
    timerEnd = r.e; timerTot = Math.max(1, +r.t || 1);
    timerBtns(); $('#timer').classList.add('show');
    restSW(timerEnd); clearInterval(timerInt); tickTimer(); timerInt = setInterval(tickTimer, 250);
    if (focusOn && cur().v === 'workout') setTimeout(render, 0); else setTimeout(foldPaint, 0);
  } catch (e) {}
}
