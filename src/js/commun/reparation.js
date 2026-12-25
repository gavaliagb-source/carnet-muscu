/* ===================== Réparation du carnet =====================
   Une seule ligne abîmée (séance vide, liste devenue un nombre…) ne doit jamais empêcher l'appli de s'ouvrir ni vider un écran.
   Appelée par migrate() : à l'ouverture, après une synchro et après une restauration. Ne retire que ce qui est inutilisable ; ne change rien à un carnet normal. */
const RP_LIST = ['history', 'routines', 'body', 'stretchLog', 'medLog', 'timers', 'stretches', 'photos', 'chests', 'custom', 'notifs', 'appMessages', 'xpb', 'cplans', 'meds', 'coachMem', 'coachSw', 'coachFu'];
const RP_OBJ = ['attr', 'pcl', 'comp', 'rogue', 'mats', 'inv', 'village', 'familiars', 'food', 'links', 'exNotes', 'side', 'incs', 'exYt', 'exerciseMedia', 'exImgUrl', 'gk', 'pots', 'act', 'v2', 'plan', 'cb', 'guild', 'lg', 'eco2', 'xpbOld', 'chOwn', 'shopOwn', 'questLog', 'dungeonLog', 'bossLog', 'bossX', 'race', 'qFail', 'qPick', 'story', 'rf', 'r11', 'tips', 'seasonWon', 'gage', 'betEsc', 'forge', 'cellar', 'notifSeen', 'coachDay', 'coachTmp', 'coachProg', 'cloud', 'gd', 'stagPlan', 'suivi'];
const rpObj = v => !!v && typeof v === 'object' && !Array.isArray(v), rpTime = v => typeof v === 'string' && isFinite(+new Date(v));
const rpId = (v, def) => typeof v === 'number' && isFinite(v) ? String(v) : def; /* un numéro reste le même, écrit en texte */
let rpN = 0; /* nombre de réparations depuis l'ouverture (signalé une fois dans les rapports de bugs) */
function carnetRepare(s) {
  if (!rpObj(s)) return s; const fix = () => { rpN++; };
  const rows = (o, k, ok = rpObj) => { const v = o[k]; if (v == null) return; if (!Array.isArray(v)) { delete o[k]; fix(); return; } if (!v.every(ok)) { o[k] = v.filter(ok); fix(); } };
  const maps = (o, k) => { if (o[k] != null && !rpObj(o[k])) { delete o[k]; fix(); } };
  if (s.settings != null) maps(s, 'settings');
  RP_LIST.forEach(k => rows(s, k)); RP_OBJ.forEach(k => maps(s, k)); rows(s, 'folders', x => typeof x === 'string'); rows(s, 'hDel', x => typeof x === 'string'); rows(s, 'powWeeks', x => typeof x === 'string'); rows(s, 'medG', x => typeof x === 'string');
  const exos = o => { if (!Array.isArray(o.exercises)) { o.exercises = []; fix(); } if (!o.exercises.every(e => rpObj(e) && typeof e.name === 'string')) { o.exercises = o.exercises.filter(e => rpObj(e) && typeof e.name === 'string'); fix(); } };
  const sets = e => { if (!Array.isArray(e.sets)) { e.sets = []; fix(); } else if (!e.sets.every(rpObj)) { e.sets = e.sets.filter(rpObj); fix(); } };
  (s.history || []).forEach(h => { exos(h); h.exercises.forEach(sets); if (!rpTime(h.date)) { h.date = typeof h.date === 'number' && isFinite(h.date) && Math.abs(h.date) < 8e15 ? new Date(h.date).toISOString() : '2000-01-01T12:00:00.000Z'; fix(); } if (typeof h.id !== 'string') { h.id = rpId(h.id, 'rp-' + h.date + '-' + h.exercises.length); fix(); } });
  /* 24 déc. : routine dont les séries sont une liste (import, partage, IA) : le nombre de séries s'affichait « [object Object] » ; la liste devient sl, comme « En faire une routine » */
  (s.routines || []).forEach(r => { (Array.isArray(r && r.exercises) ? r.exercises : []).forEach(e => { if (rpObj(e) && Array.isArray(e.sets)) { if (!Array.isArray(e.sl)) e.sl = e.sets.filter(rpObj).map(x => ({w: x.w == null ? '' : x.w, r: String(x.r == null ? '' : x.r), ...(x.t === 'W' || x.t === 'D' ? {t: x.t} : {})})); e.sets = e.sl.filter(x => x.t !== 'W').length || e.sets.length; if (!e.reps && e.sl.length) e.reps = e.sl[0].r; fix(); } }); });
  (s.routines || []).forEach((r, i) => { exos(r); if (typeof r.name !== 'string') { r.name = 'Routine ' + (i + 1); fix(); } if (typeof r.id !== 'string') { r.id = rpId(r.id, 'rp-r' + i); fix(); } r.exercises.forEach(e => { if (e.sl != null) rows(e, 'sl'); }); });
  rows(s, 'body', b => rpObj(b) && /^\d{4}-\d\d-\d\d/.test(b.d || '')); (s.body || []).forEach(b => maps(b, 'm')); rows(s, 'photos', p => rpObj(p) && typeof p.id === 'string');
  for (const k of ['stretchLog', 'medLog']) rows(s, k, x => rpObj(x) && rpTime(x.date)); rows(s, 'xpb', x => rpObj(x) && typeof x.k === 'string');
  const nom = n => typeof n === 'string' || (Array.isArray(n) && typeof n[0] === 'string');
  (s.stretches || []).forEach((r, i) => { rows(r, 'items', it => rpObj(it) && nom(it.n)); if (!r.items) r.items = []; if (!nom(r.n)) { r.n = ['Étirements', 'Stretching']; fix(); } if (typeof r.id !== 'string') { r.id = rpId(r.id, 'rp-s' + i); fix(); } });
  (s.timers || []).forEach((t, i) => { if (t.blocks != null) { rows(t, 'blocks'); (t.blocks || []).forEach(b => { rows(b, 'steps'); if (!b.steps) b.steps = []; }); } if (t.steps != null) rows(t, 'steps'); if (!nom(t.n)) { t.n = 'Minuteur ' + (i + 1); fix(); } if (typeof t.id !== 'string') { t.id = rpId(t.id, 'rp-t' + i); fix(); } });
  rows(s, 'timers', t => rpObj(t) && ((t.blocks || []).some(b => b.steps.length) || (t.steps || []).length > 0 || (!t.blocks && !t.steps && (t.w != null || t.work != null || t.sec != null))));
  if (s.food) { const F = s.food; ['log', 'wm', 'w', 'wc', 'note', 'ph', 'plan'].forEach(k => maps(F, k)); const ids = (L, p) => (L || []).forEach((x, i) => { if (x.id == null) { x.id = 'rp-' + p + i; fix(); } }); ['mine', 'meals', 'rec', 'shop'].forEach(k => { rows(F, k); ids(F[k], k); }); ['log', 'plan'].forEach(k => Object.keys(F[k] || {}).forEach(d => { rows(F[k], d); ids(F[k][d], d + '-'); })); /* un aliment sans numéro est gardé : il en reçoit un */ }
  if (s.settings) { const S1 = s.settings; ['fr', 'tour', 'fdGoal', 'fdOpt', 'dayHide', 'folded', 'wGoal', 'recomp', 'hurt', 'hurtD', 'eqp'].forEach(k => { if (S1[k] != null && typeof S1[k] !== 'object') { delete S1[k]; fix(); } }); ['name', 'avatar', 'lang', 'theme', 'accent', 'bg'].forEach(k => { if (S1[k] != null && typeof S1[k] !== 'string') { delete S1[k]; fix(); } }); if (S1.fr) { ['list', 're', 'hide', 'cm', 'ch', 'reqIn', 'reqOut', 'block', 'ph'].forEach(k => rows(S1.fr, k, x => ['hide', 'ph'].includes(k) ? typeof x === 'string' : rpObj(x))); rows(S1.fr, 'list', f => rpObj(f) && typeof f.c === 'string'); if (!S1.fr.list) S1.fr.list = []; } }
  if (s.active != null) { if (!rpObj(s.active) || !Array.isArray(s.active.exercises)) { s.active = null; fix(); } else { exos(s.active); s.active.exercises.forEach(sets); if (!rpTime(s.active.start)) { s.active.start = new Date().toISOString(); fix(); } } }
  if (s.gold != null && !(isFinite(+s.gold) && +s.gold >= 0)) { delete s.gold; fix(); }
  if (s.suivi) { const J = s.suivi; rows(J, 'ci', x => rpObj(x) && typeof x.w === 'string'); rows(J, 'h', x => rpObj(x) && typeof x.id === 'string'); rows(J, 'nh', Array.isArray); ['au', 'pz'].forEach(k => maps(J, k)); if (J.on && (typeof J.k !== 'string' || typeof J.a !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(J.a))) { delete J.on; fix(); } } /* suivi d'objectif (src/js/coach/suivi-donnees.js) : un suivi illisible s'éteint, l'historique reste */
  return s;
}
/* À l'ouverture : si quelque chose a été réparé, le carnet d'avant est gardé une fois à côté, tel quel, pour pouvoir y retourner (effacé avec le compte) */
const KEY_AVANT = KEY + '-avant-reparation';
function rpKeep() { if (!rpN) return; try { const raw = localStorage.getItem(KEY); if (raw && !localStorage.getItem(KEY_AVANT)) localStorage.setItem(KEY_AVANT, raw); } catch (e) {} }
setTimeout(() => { if (rpN) console.warn('carnet réparé', rpN); }, 6000);
