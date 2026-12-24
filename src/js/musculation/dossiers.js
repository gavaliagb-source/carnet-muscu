/* ---------- Dossiers ---------- */
function folders() {
  const f = [...(S.folders || [])];
  S.routines.forEach(r => { const n = r.folder || DEF_FOLDER; if (!f.includes(n)) f.push(n); });
  return f;
}
function openFolderMenu(f) {
  const n = S.routines.filter(r => (r.folder || DEF_FOLDER) === f).length;
  modal(`<div class="fsh"><div class="fsht"><h2>${ic('folder', 20)} ${esc(f)}</h2></div><button class="fsx" data-act="close" aria-label="${T('Fermer', 'Close')}">${ic('x', 18)}</button></div>
    ${mSec(T('IA', 'AI'), [n ? mItem(`data-act="ai-folder" data-f="${esc(f)}"`, 'bot', T('Modifier ce dossier avec l\'IA', 'Edit this folder with AI'), '', T(`${n} routine${n > 1 ? 's' : ''}`, `${n} routine${n > 1 ? 's' : ''}`)) : '',
      mItem(`data-act="paste-folder" data-f="${esc(f)}"`, 'clip', T('Coller la réponse de l\'IA dans ce dossier', 'Paste the AI\'s answer into this folder'), '', T('Les autres dossiers ne changent pas.', 'Other folders stay unchanged.'))])}
    ${mSec(T('Partage et modification', 'Sharing & editing'), [n ? mItem(`data-act="share-f" data-f="${esc(f)}"`, 'share', T('Partager le dossier avec un ami', 'Share the folder with a friend')) : '', mItem(`data-act="rename-folder" data-f="${esc(f)}"`, 'pencil', T('Renommer', 'Rename'))])}
    ${mSec(T('Organisation', 'Organization'), [mItem(`data-act="del-folder" data-f="${esc(f)}"`, 'trash', T('Supprimer le dossier', 'Delete folder'), 'danger')])}`, {id: 'fmenu'});
}
function openFolderReo() {
  const fs = folders();
  const m = modal(`<div class="row between"><h2>↕ ${T('Ordre des dossiers', 'Folder order')}</h2><button class="btn sm" data-act="close">✕</button></div>
    <p class="muted small">${T('Glisse ≡ pour changer l\'ordre.', 'Drag ≡ to change the order.')}</p>
    <div id="foldbox">${fs.map((f, i) => `<div class="reo" data-i="${i}">${IC('folder', '📁', 20)}<span class="reon">${esc(f)} <span class="muted small">(${S.routines.filter(r => (r.folder || DEF_FOLDER) === f).length})</span></span><span class="handle" aria-label="${T('Glisser', 'Drag')}">≡</span></div>`).join('')}</div>
    <button class="btn primary block" data-act="close" style="margin-top:14px">${T('Terminé', 'Done')}</button>`);
  makeSortable(m.querySelector('#foldbox'), m.querySelector('.sheet'), order => { S.folders = order.map(i => fs[i]); save(); render(); closeModal(); openFolderReo(); });
}
async function renameFolder(f) {
  const n = ((await askText(T('Nouveau nom du dossier :', 'New folder name:'), f, {max: 40})) || '').trim();
  if (!n || n === f) return;
  if (folders().includes(n)) { toast(T('Ce dossier existe déjà', 'This folder already exists')); return; }
  S.folders = S.folders.map(x => x === f ? n : x); if (!S.folders.includes(n)) S.folders.push(n);
  S.routines.forEach(r => { if ((r.folder || DEF_FOLDER) === f) r.folder = n; });
  S.settings.folded[n] = S.settings.folded[f]; delete S.settings.folded[f];
  save(); closeAll(); render();
}
const inFolder = (r, f) => (r.folder || DEF_FOLDER) === f;
function dropFolder(f) { S.folders = (S.folders || []).filter(x => x !== f); delete S.settings.folded[f]; }
function deleteFolder(f) {
  const rs = S.routines.filter(r => inFolder(r, f)), others = folders().filter(x => x !== f);
  closeAll();
  if (!rs.length) { snap(); dropFolder(f); save(); render(); undoToast(T(`🗑 Dossier « ${f} » supprimé`, `🗑 Folder “${f}” deleted`)); return; }
  modal(`<h2>🗑 ${T('Supprimer', 'Delete')} « ${esc(f)} »</h2>
    <p class="muted small">${T(`Ce dossier contient ${rs.length} routine${rs.length > 1 ? 's' : ''}. Ton historique de séances est toujours gardé.`, `This folder has ${rs.length} routine${rs.length > 1 ? 's' : ''}. Your workout history is always kept.`)}</p>
    <button class="btn danger block" data-act="delf-all" data-f="${esc(f)}">${T(`Supprimer le dossier et ses ${rs.length} routine${rs.length > 1 ? 's' : ''}`, `Delete the folder and its ${rs.length} routine${rs.length > 1 ? 's' : ''}`)}</button>
    ${others.length ? `<label style="margin-top:14px">${T('Ou garder les routines et les déplacer vers :', 'Or keep the routines and move them to:')}</label>
      <select id="delf-to">${others.map(o => `<option>${esc(o)}</option>`).join('')}</select>
      <button class="btn block" data-act="delf-move" data-f="${esc(f)}" style="margin-top:8px">${T('Déplacer les routines et supprimer le dossier', 'Move the routines and delete the folder')}</button>` : ''}
    <button class="btn ghost block" data-act="close" style="margin-top:8px">${T('Annuler', 'Cancel')}</button>`);
}
/* ---------- Sélection multiple de routines ---------- */
var selR = null; // Set des routines cochées (mode sélection)
function selStart(f) { selX = null; selH = null; selR = new Set(f ? S.routines.filter(r => inFolder(r, f)).map(r => r.id) : []); closeAll(); render(); selBar(); }
function selEnd() { selR = null; const b = $('#selbar'); if (b) b.remove(); document.body.classList.remove('selon'); render(); }
function selBar() {
  let b = $('#selbar'); document.body.classList.toggle('selon', !!selR); if (!selR) { if (b) b.remove(); return; }
  if (!b) { b = document.createElement('div'); b.id = 'selbar'; document.body.appendChild(b); }
  const n = selR.size;
  b.innerHTML = `<span><b>${n}</b> ${T(n > 1 ? 'sélectionnées' : 'sélectionnée', 'selected')}</span>
    <button class="btn sm" data-act="sel-move" ${n ? '' : 'disabled'}>📁 ${T('Déplacer', 'Move')}</button>
    <button class="btn sm danger" data-act="sel-del" ${n ? '' : 'disabled'}>🗑 ${T('Supprimer', 'Delete')}</button>
    <button class="btn sm ghost" data-act="sel-end" aria-label="${T('Terminer', 'Done')}">✕</button>`;
}
function selDelete() {
  const n = selR.size; if (!n) return;
  if (!ask(T(`Supprimer ${n} routine${n > 1 ? 's' : ''}? Ton historique de séances est gardé.`, `Delete ${n} routine${n > 1 ? 's' : ''}? Your workout history is kept.`))) return;
  snap();
  S.routines = S.routines.filter(r => !selR.has(r.id));
  if (S.schedule) S.schedule = S.schedule.map(x => selR.has(x) ? '' : x);
  save(); selEnd(); undoToast(T(`🗑 ${n} routine${n > 1 ? 's' : ''} supprimée${n > 1 ? 's' : ''}`, `🗑 ${n} routine${n > 1 ? 's' : ''} deleted`));
}
function selMove() {
  modal(`<h2>📁 ${T('Déplacer vers…', 'Move to…')}</h2><div class="menu">${folders().map(f => `<button class="btn block" data-act="sel-move-to" data-f="${esc(f)}">📁 ${esc(f)}</button>`).join('')}
    <button class="btn block" data-act="sel-move-new">＋ ${T('Nouveau dossier', 'New folder')}</button></div>`);
}
function selMoveTo(f) {
  if (!f) return; if (!folders().includes(f)) { S.folders = S.folders || []; S.folders.push(f); }
  S.routines.forEach(r => { if (selR.has(r.id)) r.folder = f; });
  const n = selR.size; save(); closeAll(); selEnd(); toast(T(`📁 ${n} routine${n > 1 ? 's' : ''} déplacée${n > 1 ? 's' : ''} dans « ${f} »`, `📁 ${n} routine${n > 1 ? 's' : ''} moved to “${f}”`));
}

