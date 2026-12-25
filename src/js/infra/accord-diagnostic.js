/* ===================== Accord pour les rapports d'erreur automatiques et les statistiques d'usage =====================
   Audit du 2026-12-25 (L4 ; Loi 25, art. 9.1 : le plus haut niveau de confidentialité sans intervention de la personne) et décision du propriétaire :
   rien ne part tant que le joueur n'a pas répondu. La question est posée à l'accueil (nouveaux joueurs, case non cochée) et une seule fois
   aux joueurs déjà inscrits. La réponse est gardée avec sa date (S.settings.diag = {a: 1 oui | 0 non, t}) ; les deux réglages de
   Confidentialité restent, pour changer d'avis. Un bug signalé à la main (signaler-bug.js) ne dépend pas de cet accord. */
const diagSet = () => !!(S.settings.diag && typeof S.settings.diag === 'object');
const bugAuto = () => diagSet() && !S.settings.bugOff;
const useAgreed = () => diagSet() && S.settings.useStats !== false;
function diagAnswer(yes) { S.settings.diag = {a: yes ? 1 : 0, t: new Date().toISOString()}; S.settings.bugOff = !yes; S.settings.useStats = !!yes; if (!yes) BUG.q.length = 0; save(); }
const diagWhat = () => T('Les erreurs que l’appli rencontre (le message d’erreur, l’écran, la version et le type de téléphone, jamais tes séances) et, une fois par jour, quelles fonctions du jeu ont été ouvertes. Sans ton nom.',
  'The errors the app runs into (the error message, the screen, the version and the phone type, never your workouts) and, once a day, which game features were opened. Without your name.');
let diagT = 0;
function diagAsk() {
  clearTimeout(diagT);
  if (diagSet() || !S.settings.onboarded || $('#diagq') || (navigator.webdriver && !window.diagTest)) return; /* tests automatisés : pas de fenêtre surprise */
  if (S.active || modals.length || $('#ob') || !hlthDone()) { diagT = setTimeout(diagAsk, 30000); return; } /* jamais au milieu d'une séance ni par-dessus une autre fenêtre */
  modal(`${shHead(T('Aider à améliorer Runelift?', 'Help improve Runelift?'))}<div class="sbd"><p style="margin:0 0 8px">${T('Avec ton accord, l’appli envoie deux choses :', 'With your agreement, the app sends two things:')}</p>
    <p class="small muted" style="margin:0 0 8px">${diagWhat()}</p><p class="small muted" style="margin:0">${T('Tu peux changer d’avis en tout temps dans Réglages, section Confidentialité.', 'You can change your mind anytime in Settings, under Privacy.')}</p></div>
    <div class="sft"><button class="btn primary block" data-act="diag-yes">${T('Oui, j’aide', 'Yes, I’ll help')}</button><button class="btn block" data-act="diag-no" style="margin-top:8px">${T('Non merci', 'No thanks')}</button></div>`,
    {id: 'diagq', onclose: () => { if (!diagSet()) diagAnswer(false); }}); /* fermée sans répondre : c'est non, et la question ne revient pas */
}
setTimeout(diagAsk, 15000);
