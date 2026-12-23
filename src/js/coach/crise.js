/* ===================== Ressources de crise du coach (2026-12-23) =====================
   Si un message envoyé au coach parle de suicide, de se faire du mal ou de troubles alimentaires, l'appli affiche elle-même
   les ressources sous le message, sans attendre l'IA (elle peut être lente, hors ligne ou refuser de répondre).
   Le coach a aussi une consigne dans coachSys(). Les phrases d'effort du gym (« cette séance m'a tué ») ne déclenchent rien. */
const CRISIS_RE = new RegExp([
  'suicid', 'me tuer', 'me foutre en l.air', 'en finir avec (la|ma) vie', 'envie de mourir', 'veux mourir', 'plus envie de vivre',
  'me faire du mal', 'automutil', 'me scarifi', 'me couper (les|la|le) (bras|veines?|poignets?|peau)', 'me faire vomir', 'je me fais vomir',
  'anorexi', 'boulimi', 'bulimi', 'kill myself', 'end my life', 'want to die', 'self[- ]?harm', 'hurt myself', 'cut myself',
  'make myself (throw up|vomit|puke)', 'purging'].join('|'), 'i');
const crisisHit = t => CRISIS_RE.test(String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’]/g, "'"));
function crisisCard() {
  const row = (href, b, sub) => `<a href="${href}"${/^https/.test(href) ? ' target="_blank" rel="noopener"' : ''} style="display:flex;align-items:center;gap:10px;width:100%;box-sizing:border-box;margin-top:6px;padding:9px 12px;border-radius:12px;background:var(--card2, rgba(255,255,255,.06));color:inherit;text-decoration:none">${ic('phone', 16)}<span style="display:block;line-height:1.25"><b>${b}</b><br><span class="small muted">${sub}</span></span></a>`;
  return `<div class="crisis" role="note" style="display:block;width:100%;box-sizing:border-box;margin:8px 0 4px;padding:12px;border:1px solid var(--warm);border-radius:16px"><b>${T('Tu n’as pas à vivre ça seul.', 'You don’t have to go through this alone.')}</b>
    <p class="small" style="margin:4px 0 2px">${T('Parle à quelqu’un maintenant, 24 h sur 24 :', 'Talk to someone now, 24/7:')}</p>
    ${typeof rgNA !== 'function' || rgNA() ? row('tel:988', T('9-8-8 : appeler', '988: call'), T('Ligne de crise, Canada et États-Unis', 'Crisis line, Canada and US')) + row('sms:988', T('9-8-8 : texto', '988: text'), T('Si tu préfères écrire', 'If you would rather write')) + (!isEN() && (typeof rgCA !== 'function' || rgCA()) ? row('tel:18662773553', '1 866 APPELLE', T('Prévention du suicide, Québec', 'Suicide prevention, Quebec')) : '') + row('tel:911', '911', T('Si tu es en danger maintenant', 'If you are in danger right now'))
      : row('https://findahelpline.com', T('Trouver une ligne d’aide dans ton pays', 'Find a helpline in your country'), 'findahelpline.com') + row('tel:112', T('112 ou ton numéro d’urgence', '112 or your emergency number'), T('Si tu es en danger maintenant (112 en Europe)', 'If you are in danger right now (112 in Europe)'))}</div>`;
}
