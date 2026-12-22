const verCmp = (a, b) => { const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number); for (let i = 0; i < 3; i++) { const d = (x[i] || 0) - (y[i] || 0); if (d) return d; } return 0; };
let chlogOld = null; // anciennes versions (changelog.json), chargées seulement quand on en a besoin
async function chlogLoad() { if (chlogOld) return chlogOld; try { const r = await fetch('changelog.json', {cache: 'no-cache'}); if (r.ok) { const a = await r.json(); if (Array.isArray(a)) chlogOld = a.filter(c => c && c.v && c.d && Array.isArray(c.fr) && Array.isArray(c.en)); } } catch (e) {} return chlogOld; }
function openNews(all) {
  const seen = S.settings.seenVer, oldest = CHANGELOG[CHANGELOG.length - 1];
  if ((all || !seen || verCmp(seen, oldest.v) < 0) && !chlogOld && !openNews.busy) { // il faut l'historique : on le charge d'abord
    openNews.busy = 1; chlogLoad().finally(() => { openNews.busy = 0; openNews0(all); }); return; }
  openNews0(all);
}
function openNews0(all) {
  const seen = S.settings.seenVer, full = CHANGELOG.concat((chlogOld || []).filter(c => !CHANGELOG.some(x => x.v === c.v)));
  const list = all || !seen ? full : full.filter(c => verCmp(c.v, seen) > 0);
  /* Un seul bloc par jour : toutes les petites mises à jour de la journée sont regroupées */
  const days = []; list.forEach(c => { let g = days.find(x => x.d === c.d); if (!g) days.push(g = {d: c.d, v: c.display || 'v' + c.v, items: []}); (isEN() ? c.en : c.fr).forEach(x => { if (!g.items.includes(x)) g.items.push(x); }); });
  S.settings.newsDay = dkey(new Date()); saveLocal();
  modal(`<div class="row between"><h2>🆕 ${T('Nouveautés', 'What\'s new')}</h2><button class="btn sm" data-act="close">✕</button></div>
    ${all ? '' : `<p class="muted small" style="margin:2px 0 8px">${T('Voici ce qui a changé depuis ta dernière visite :', 'Here\'s what changed since your last visit:')}</p>`}
    ${(all ? days : days.slice(0, 3)).map(g => `<div class="card" style="margin:8px 0"><div class="row between"><b>${new Date(g.d + 'T12:00').toLocaleDateString(LOC(), {weekday: 'long', day: 'numeric', month: 'long'})}</b><span class="muted small">${g.v}</span></div>
      <ul style="margin:6px 0 0;padding-left:18px">${(all ? g.items : g.items.slice(0, 8)).map(x => `<li style="margin:4px 0">${esc(x)}</li>`).join('')}${!all && g.items.length > 8 ? `<li style="margin:4px 0" class="muted">${T(`et ${g.items.length - 8} autres changements`, `and ${g.items.length - 8} more changes`)}</li>` : ''}</ul></div>`).join('')}
    ${all && !chlogOld ? `<p class="muted small center">${T('Historique complet indisponible hors ligne.', 'Full history unavailable offline.')}</p>` : ''}<button class="btn primary block" data-act="close" style="margin-top:6px">${T('Super!', 'Great!')}</button>`, {onclose: () => { S.settings.seenVer = APP_VERSION; saveLocal(); }});
}
/* Les nouveautés s'affichent toutes seules au plus une fois par jour (le reste attend le lendemain ou le bouton « Nouveautés ») */
const newsPending = () => !!S.settings.seenVer && verCmp(APP_VERSION, S.settings.seenVer) > 0;
function checkNews() {
  if (!S.settings.onboarded) { S.settings.seenVer = APP_VERSION; saveLocal(); return; }
  if (!S.settings.seenVer) { S.settings.seenVer = '7.2.1'; }
  if (newsPending() && S.settings.newsDay !== dkey(new Date())) setTimeout(() => { if (!modals.length && !$('#ob') && !$('#tour')) openNews(false); }, 700);
}


