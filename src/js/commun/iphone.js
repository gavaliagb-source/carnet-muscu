/* ===================== iPhone ===================== */
const isIOS = /iP(hone|od|ad)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
if (isIOS) document.documentElement.classList.add('ios');

const isStandalone = () => window.navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
/* iPhone, appli installée (iOS 26/27) : l'appli passe sous l'heure, et Apple floute une bande sous la barre d'état
   (plus large que la barre elle-même ; et la marge du haut annoncée vaut parfois 0). On descend le haut de l'appli sous cette bande. */
function iosTop() {
  try {
    if (!isIOS || !isStandalone()) return;
    const p = document.createElement('div'); p.style.cssText = 'position:fixed;top:0;height:env(safe-area-inset-top,0px);width:1px;visibility:hidden;pointer-events:none';
    document.body.appendChild(p); const sat = p.getBoundingClientRect().height; p.remove();
    const bar = sat > 0 ? sat : (screen.height >= 800 ? 59 : 20);
    document.documentElement.style.setProperty('--sat', (bar + (screen.height >= 800 ? 30 : 12)) + 'px');
  } catch (e) {}
}
if (document.body) iosTop(); else document.addEventListener('DOMContentLoaded', iosTop);
window.addEventListener('orientationchange', () => setTimeout(iosTop, 400));
let hapEl = null;
/* Safari sur iPhone n'a pas navigator.vibrate. Depuis iOS 18, toucher un interrupteur (<input switch>) fait une petite vibration :
   on en cache un et on le « touche » quand il faut vibrer. */
function haptic(pattern) {
  if (navigator.vibrate) return navigator.vibrate(pattern);
  if (!isIOS) return false;
  try {
    if (!hapEl) { hapEl = document.createElement('label'); hapEl.setAttribute('aria-hidden', 'true'); hapEl.style.cssText = 'position:fixed;left:-99px;top:0;width:1px;height:1px;overflow:hidden;opacity:0;pointer-events:none';
      hapEl.innerHTML = '<input type="checkbox" switch tabindex="-1">'; document.body.appendChild(hapEl); }
    const n = Array.isArray(pattern) ? Math.ceil(pattern.length / 2) : 1;
    for (let i = 0; i < Math.min(n, 3); i++) setTimeout(() => hapEl.click(), i * 180);
    return true;
  } catch (e) { return false; }
}
function iosHint() {
  if (!isIOS || isStandalone() || S.settings.iosHintOff) return;
  modal(`<h2>📱 ${T('Installe l\'appli sur ton iPhone', 'Install the app on your iPhone')}</h2>
    <p>${T('Sur iPhone, Safari peut <b>effacer tes données</b> si le site n\'est pas ouvert pendant 7 jours. Installée sur l\'écran d\'accueil, l\'appli garde tout, s\'ouvre en plein écran et peut envoyer les notifications de repos (aussi sur l\'Apple Watch).', 'On iPhone, Safari may <b>erase your data</b> if the site isn\'t opened for 7 days. Installed on the home screen, the app keeps everything, opens full screen and can send rest notifications (also to Apple Watch).')}</p>
    <ol style="padding-left:20px;line-height:1.7">
      <li>${T('Touche le bouton <b>Partager</b> (le carré avec la flèche ⬆️) en bas de Safari.', 'Tap the <b>Share</b> button (square with arrow ⬆️) at the bottom of Safari.')}</li>
      <li>${T('Choisis <b>Sur l\'écran d\'accueil</b> (fais défiler si besoin).', 'Choose <b>Add to Home Screen</b> (scroll if needed).')}</li>
      <li>${T('Touche <b>Ajouter</b>, puis ouvre Runelift depuis son icône.', 'Tap <b>Add</b>, then open Runelift from its icon.')}</li></ol>
    <p class="muted small">${T('Tes séances déjà faites dans Safari ne se transfèrent pas automatiquement dans l\'appli installée. Va d\'abord dans Réglages → Sauvegarde → Créer un fichier, puis restaure ce fichier dans l\'appli installée.', 'Workouts already logged in Safari don\'t transfer automatically. First go to Settings → Backup → Create a file, then restore that file in the installed app.')}</p>
    <button class="btn primary block" data-act="close">${T('Compris', 'Got it')}</button>
    <button class="btn ghost block" data-act="ios-hint-off" style="margin-top:8px">${T('Ne plus afficher', 'Don\'t show again')}</button>`);
}


