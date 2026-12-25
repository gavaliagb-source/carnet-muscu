/* ---------- Globelin : familier secret de Noël. Une activité terminée un 25 décembre (séance, cardio, étirement ou méditation), et un œuf apparaît dans la neige.
   Rien n'est gardé à part le familier lui-même (S.comp.own.globelin) : tant que l'œuf n'est pas pris, il revient à la prochaine ouverture. Jamais annoncé ni expliqué dans l'appli. ---------- */
const NOEL_AN = 2026; /* premier Noël du Globelin : les vieilles séances importées ne comptent pas */
function noelJour(d) { const x = new Date(d); return x.getMonth() === 11 && x.getDate() === 25 && x.getFullYear() >= NOEL_AN; }
function noelMerite() { return [S.history, S.stretchLog, S.medLog].some(L => (L || []).some(x => x && x.date && noelJour(x.date))); }
const noelEu = () => !!((compSt().own || {}).globelin);
var noelVu = 0, noelTm = 0;
/* On attend que l'écran soit libre : pas pendant une activité, un bilan de séance ni une autre fenêtre */
function noelLibre() { return !S.active && !(typeof stp !== 'undefined' && stp) && !(typeof medp !== 'undefined' && medp) && !document.hidden && !document.querySelector('.modal') && (cur().v !== 'workout'); }
function noelVoir(n = 0) {
  clearTimeout(noelTm);
  try {
    if (noelVu || !GAME() || !compOn() || noelEu() || !noelMerite()) return;
    if (!noelLibre()) { if (n < 200) noelTm = setTimeout(() => noelVoir(n + 1), 3000); return; }
    noelVu = 1; noelOeuf();
  } catch (e) {}
}
function noelOeuf() {
  modal(`<div style="text-align:center"><img src="${compEgg('globelin')}" alt="" style="width:170px;height:170px;object-fit:contain;filter:drop-shadow(0 0 18px #a5d8f388)"><h2 style="margin:8px 0 4px">${T('Un œuf dans la neige', 'An egg in the snow')}</h2><p class="muted">${T('Quelqu’un a bougé un jour où tout le monde se repose. Une petite lumière t’a remarqué, et elle a glissé lentement jusqu’à ta porte.', 'Someone was moving on a day when everyone rests. A small light noticed you, and slowly made its way to your door.')}</p><button class="btn primary block" data-act="noel-egg">${T('Le prendre au chaud', 'Bring it in from the cold')}</button></div>`);
  try { sfx('bless'); } catch (e) {}
}
function noelPrendre() {
  if (noelEu() || !noelMerite()) return; const c = compSt(), from = compOf();
  c.own.globelin = {h: 0, at: new Date().toISOString()}; c.act = 'globelin'; save(); closeAll(); render();
  try { compEvolve({...from, st: -1, img: compEgg('globelin'), sp: '', mood: 'egg', name: T('Œuf de neige', 'Snow egg'), ready: true}, compOfSp('globelin')); } catch (e) {}
}
/* Vérification automatique ; pas dans un navigateur piloté par les tests, sinon l'œuf s'ouvre par-dessus les autres essais le 25 décembre (ils appellent noelVoir eux-mêmes) */
const noelAuto = d => { if (!navigator.webdriver) setTimeout(() => noelVoir(), d); };
noelAuto(6000);
