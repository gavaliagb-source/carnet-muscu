/* ---------- Onglet Entraînement ---------- */
function vTrain() {
  const a = S.active;
  let h = trSeg('train'); /* 12.127.0 : la Lune de chance (coffres) est dans Aventure */
  if (a) h += `<div class="card" style="border-color:var(--accent)"><div class="row between"><div><h3>Séance en cours</h3><span class="muted small">${esc(a.routineName)} · ⏱ <span id="elapsed2">${fmtDur(Date.now() - new Date(a.start))}</span></span></div><button class="btn primary sm" data-act="go-workout">Reprendre</button></div></div>`;
  if (!a) h += formeCard(); /* 9.195 : une seule carte « Forme du jour » (forme du matin + muscles) */
  if (!a) h += startGuide();
  syncSystem(); /* 12.93.0 : la grosse carte Cycle est remplacée par le petit calendrier (en-tête Routines) ; la séance du jour est dans Jour */ if (GAME()) { clsSync(); evCheck(); setTimeout(evAnnounce, 0); } /* 12.127.0 : carte Guilde dans l'onglet Jour */
  h += cloudNag();
  if (deloadOn()) h += `<div class="card" style="border-color:var(--warm)"><div class="row between"><div><b>🪶 Semaine de décharge</b><br><span class="muted small">Charges −${S.settings.deload.pct} % jusqu'au ${new Date(S.settings.deload.until + 'T12:00').toLocaleDateString(LOC(), {day: 'numeric', month: 'long'})}</span></div><button class="btn sm" data-act="deload-off">Arrêter</button></div></div>`;
  if (!S.history.length && !S.settings.xferHide) h += `<div class="card" style="border-color:var(--accent)"><div class="row between" style="align-items:flex-start"><div><b>📲 ${T('Tu viens d\'une autre appli?', 'Coming from another app?')}</b><br><span class="muted small">${T('Importe ton historique, tes records et tes routines de Hevy, de Strong ou de toute autre appli qui exporte un fichier CSV.', 'Bring your history, records and routines from Hevy, Strong or any app that exports a CSV file.')}</span></div><button class="btn sm ghost" data-act="xfer-hide" aria-label="${T('Masquer', 'Hide')}">✕</button></div><button class="btn primary block" data-act="xfer-open" style="margin-top:10px">📥 ${T('Importer mon fichier CSV', 'Import my CSV file')}</button></div>`;
  if (FRS().fb && !FRS().list.length && !(FRS().reqOut || []).length && !S.settings.frHintHide) h += `<div class="card" style="border-color:var(--accent)"><div class="row between" style="align-items:flex-start"><div><b>👥 ${T('Entraîne-toi avec tes amis', 'Train with your friends')}</b><br><span class="muted small">${T('Ajoute tes amis avec leur @pseudo pour voir vos séances, vous encourager et faire des raids ensemble.', 'Add friends by @username: see each other\'s workouts, cheer each other on and raid together.')}</span></div><button class="btn sm ghost" data-act="frhint-hide" aria-label="${T('Masquer', 'Hide')}">✕</button></div><button class="btn primary block" data-act="fr-add" style="margin-top:10px">＋ ${T('Ajouter des amis', 'Add friends')}</button></div>`;
  h += `<div class="qact"><button class="btn" data-act="gen-open" aria-label="${T('Séance générée selon ma récupération', 'Workout generated from my recovery')}">${ic('spark', 18)} ${T('Suggestion', 'Suggested')}</button><button class="btn" data-act="start-empty" aria-label="${T('Démarrer un entraînement vide', 'Start an empty workout')}">${ic('plus', 18)} ${T('Séance vide', 'Empty workout')}</button></div>
    <div class="rt-h"><h2>Routines</h2><button class="btn sm" data-act="sched-edit" aria-label="${T('Horaire', 'Schedule')}">${ic('calendar', 16)}</button><button class="btn sm rt-new" data-act="tr-new">${ic('plus', 16)} ${T('Nouvelle', 'New')}</button><button class="btn sm ghost rt-more" data-act="train-more" aria-label="${T('Plus', 'More')}">${ic('more', 20)}</button></div>`;
  if (selR) h += `<p class="muted small" style="margin:0 0 10px">☑️ ${T('Touche pour cocher · glisse ≡ pour changer l\'ordre · « Déplacer » pour changer de dossier', 'Tap to select · drag ≡ to reorder · “Move” to change folder')}</p>`;
  if (!folders().length) h += `<p class="muted small" style="margin:4px 0 12px">${T('Aucune routine. Crée-en une, choisis un programme connu (⋯) ou utilise l\'Assistant IA.', 'No routines. Create one, pick a popular program (⋯) or use the AI assistant.')}</p>`;
  folders().forEach(f => {
    const rs = S.routines.filter(r => (r.folder || DEF_FOLDER) === f);
    const closed = !!S.settings.folded[f];
    if (selR) {
      const all = rs.length && rs.every(r => selR.has(r.id));
      h += `<div class="folder"><div class="row between fhead" data-act="sel-f" data-f="${esc(f)}"><span class="muted">${esc(f)} (${rs.length})</span><span class="selbox ${all ? 'on' : ''}">${all ? '✓' : ''}</span></div>`;
      h += `<div class="sellist" data-f="${esc(f)}">` + rs.map(r => `<div class="card rcard selc reo ${selR.has(r.id) ? 'on' : ''}" data-act="sel-r" data-rid="${r.id}"><div class="row" style="gap:10px;width:100%"><span class="selbox ${selR.has(r.id) ? 'on' : ''}">${selR.has(r.id) ? '✓' : ''}</span><h3 style="margin:0;flex:1;min-width:0">${esc(r.name)}</h3><span class="handle" aria-label="${T('Glisser', 'Drag')}">≡</span></div></div>`).join('') + '</div></div>';
      return;
    }
    h += `<div class="folder"><div class="row between fhead" data-act="fold" data-f="${esc(f)}"><span class="fhn"><span class="fhic">${ic('folder', 17)}</span><span class="fhtx"><b>${esc(f)}</b><span class="muted small">${rs.length} ${T('routine' + (rs.length > 1 ? 's' : ''), 'routine' + (rs.length !== 1 ? 's' : ''))}</span></span></span><span class="fhch${closed ? '' : ' open'}">${ic('chevr', 18)}</span><button class="btn sm ghost fhm" data-act="folder-menu" data-f="${esc(f)}" aria-label="${T('Options du dossier', 'Folder options')}">${ic('more', 20)}</button></div>`;
    if (!closed) h += rs.length ? rs.map(routineCard).join('') : `<div class="fempty"><button data-act="new-routine" data-f="${esc(f)}">＋ ${T('Nouvelle routine', 'New routine')}</button><button data-act="ai-guide" data-k="fresh" data-f="${esc(f)}">✨ ${T('Créer avec l\'IA', 'Create with AI')}</button></div>`;
    h += '</div>';
  });
  return h;
}
/* Un seul bouton vif par écran (audit des 9 lois, 27 déc. 2026) : seule la prochaine séance prévue garde son « Démarrer » en couleur */
let rtNx = {t: 0, id: ''};
function rtNextId() {
  if (Date.now() - rtNx.t < 800) return rtNx.id;
  let id = '';
  try { const wp = weekPlan(), di = dayIdx(new Date()); for (let k = 0; k < 7 && !id; k++) { const x = wp[(di + k) % 7]; if (x && x.r && x.r.id && S.routines.some(r => r.id === x.r.id)) id = x.r.id; } } catch (e) {}
  if (!id) id = (S.routines[0] || {}).id || '';
  rtNx = {t: Date.now(), id}; return id;
}
function routineCard(r) {
  const n = r.exercises.length;
  return `<div class="card rcard rc2" data-act="open-routine" data-rid="${r.id}">
    <div class="rc2-h"><h3>${esc(r.name)}</h3>${n ? `<span class="rc2-n">${n} ${T(n > 1 ? 'exercices' : 'exercice', n > 1 ? 'exercises' : 'exercise')}</span>` : ''}<button class="btn sm ghost rc2-m" data-act="routine-menu" data-rid="${r.id}" aria-label="${T('Options de la routine', 'Routine options')}">${ic('more', 20)}</button></div>
    <p class="rc2-x">${n ? esc(r.exercises.map(e => e.name).join(', ')) : T('Aucun exercice', 'No exercises')}</p>
    <button class="btn${r.id === rtNextId() ? ' primary' : ''} block rc2-go" data-act="start" data-rid="${r.id}">${icf('play', 15)} ${T('Démarrer', 'Start')}</button></div>`;
}
/* 12.17.1 : gabarit commun des feuilles (en-tête avec ×, sections de menu) */
const shHead = (t, sub) => `<div class="fsh"><div class="fsht"><h2>${t}</h2>${sub ? `<p class="fssub">${sub}</p>` : ''}</div><button class="fsx" data-act="close" aria-label="${T('Fermer', 'Close')}">${ic('x', 18)}</button></div>`;
const mItem = (attrs, icn, label, cls = '', sub = '') => `<button class="mitem ${cls}" ${attrs}>${ic(icn, 19)}<span class="mil">${label}${sub ? `<small>${sub}</small>` : ''}</span></button>`;
const mSec = (t, items) => { items = items.filter(Boolean); return items.length ? `<div class="msec">${t ? `<div class="msect">${t}</div>` : ''}<div class="mgrp">${items.join('')}</div></div>` : ''; };
function openTrNew() {
  modal(`${shHead(T('Nouvelle', 'New'))}${mSec('', [mItem('data-act="new-routine"', 'clip', T('Nouvelle routine', 'New routine')), mItem('data-act="new-folder"', 'folderp', T('Nouveau dossier', 'New folder')), mItem('data-act="ai-sub" data-k="imp"', 'login', T('Importer une routine', 'Import a routine'), '', T('Autre appli, capture d’écran, texte ou vidéo YouTube', 'Another app, screenshot, text or YouTube video')), mItem('data-act="coach-topic" data-k="fresh"', 'bot', T('Créer avec le coach', 'Create with the coach'), '', T('Indique ton objectif et tes jours libres', 'Tell it your goal and free days'))])}`, {id: 'trnew'});
}
function openRoutineMenu(rid) {
  const r = S.routines.find(x => x.id === rid); if (!r) return;
  modal(`${shHead(esc(r.name))}
    ${mSec(T('Édition', 'Editing'), [mItem(`data-act="edit-routine" data-rid="${rid}"`, 'pencil', T('Modifier la routine', 'Edit routine')), mItem(`data-act="edit" data-rid="${rid}"`, 'file', T('Modifier en texte', 'Edit as text')), mItem(`data-act="dup-routine" data-rid="${rid}"`, 'copy', T('Dupliquer', 'Duplicate'))])}
    ${mSec(T('Partage et IA', 'Sharing & AI'), [mItem(`data-act="r-ai" data-rid="${rid}"`, 'spark', T('Optimiser avec l\'IA', 'Optimize with AI'), 'chv'), mItem(`data-act="share-r" data-rid="${rid}"`, 'share', T('Partager à un ami', 'Share with a friend'))])}
    <div class="msec"><div class="msect">${T('Organisation', 'Organization')}</div><label class="mselect">${ic('folder', 19)}<span class="ms-l">${T('Dossier', 'Folder')}${CLN()}</span><select data-move="${rid}" aria-label="${T('Dossier', 'Folder')}">${folders().map(f => `<option ${f === (r.folder || DEF_FOLDER) ? 'selected' : ''}>${esc(f)}</option>`).join('')}<option value="__new">＋ ${T('Nouveau dossier…', 'New folder…')}</option></select></label>
    <div class="mgrp" style="margin-top:8px">${mItem(`data-act="del-routine" data-rid="${rid}"`, 'trash', T('Supprimer la routine', 'Delete routine'), 'danger')}</div></div>`, {id: 'rmenu'});
}
function openRoutineAi(rid) {
  const r = S.routines.find(x => x.id === rid); if (!r) return;
  modal(`${shHead(T('Optimiser avec l\'IA', 'Optimize with AI'), esc(r.name))}<p class="muted small" style="margin:0 0 10px">${T('Copie la routine pour ChatGPT, Claude ou Gemini, demande-lui ce que tu veux changer, puis colle sa réponse ici.', 'Copy the routine for ChatGPT, Claude or Gemini, ask for the changes you want, then paste its answer here.')}</p>
    ${mSec('', [mItem(`data-act="ai-copy" data-rid="${rid}"`, 'copy', T('Copier pour l\'IA', 'Copy for the AI')), mItem(`data-act="paste" data-rid="${rid}"`, 'clip', T('Coller la réponse', 'Paste the answer')), mItem(`data-act="ai-share" data-rid="${rid}"`, 'share', T('Envoyer le texte à l\'IA', 'Send the text to the AI'))])}`);
}

