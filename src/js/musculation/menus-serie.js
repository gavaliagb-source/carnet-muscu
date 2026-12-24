/* ---------- Menus de série / d'exercice ---------- */
let setCtx = null;
function openSetMenu(sets, si, name, onchange) {
  if (!sets || !sets[si]) { render(); return; } /* série retirée entre-temps */
  setCtx = {sets, si, name, onchange};
  const s = sets[si];
  const TYPES = [['N', 'Normale'], ['W', 'Échauffement'], ['F', "À l'échec"], ['D', 'Série dégressive']];
  modal(`
    <h2>Série ${si + 1} · ${esc(name)}</h2>
    <label>Type de série</label>
    <div class="grid2" id="sttypes">${TYPES.map(([c, l]) => `<button class="btn ${(s.t || 'N') === c ? 'on' : ''}" data-act="st-type" data-t="${c}">${l}</button>`).join('')}</div>
    <label>RIR : répétitions encore possibles en réserve <span class="muted">(0 = échec)</span></label>
    <div class="rirs">${['', 0, 1, 2, 3, 4, 5].map(v => `<button class="btn sm ${String(s.rir ?? '') === String(v) ? 'on' : ''}" data-act="st-rir" data-v="${v}">${v === '' ? '—' : v === 5 ? '5+' : v}</button>`).join('')}</div>
    <label>Note sur cette série</label>
    <input id="stnote" value="${esc(s.n || '')}" placeholder="Ex. : douleur à l'épaule, tempo lent…" data-stnote="1">
    <div class="row" style="margin-top:14px">
      ${sets.length > 1 ? `<button class="btn danger" data-act="st-del">${ic('trash', 16)} ${s.t === 'W' ? T('Supprimer cet échauffement', 'Delete this warm-up set') : T('Supprimer cette série', 'Delete this set')}</button>` : ''}
      <button class="btn primary" style="flex:1" data-act="close">OK</button>
    </div>`, {onclose: () => { if (setCtx && setCtx.onchange) setCtx.onchange(); }});
}
function sideMenu(n) { // « Comment tu écris la charge » : total ou par côté
  const x = exercisePreference(S.side, n) || {}, on = !!x.on, bar = x.bar != null ? +x.bar : sideBarDef(n), bars = U() === 'kg' ? [0, 10, 15, 20] : [0, 15, 25, 35, 45];
  if (!bars.includes(bar)) bars.push(bar);
  const conv = S.history.reduce((a, h) => a + (h.exercises || []).filter(e => exerciseKey(e.name) === exerciseKey(n)).reduce((b, e) => b + e.sets.filter(st => st.sc != null).length, 0), 0);
  return `<label>${T('Comment tu écris la charge', 'How you write the weight')}</label>
    <div class="seg"><button class="${on ? '' : 'on'}" data-act="side-set" data-n="${esc(n)}" data-v="">${T('Le total', 'The total')}</button><button class="${on ? 'on' : ''}" data-act="side-set" data-n="${esc(n)}" data-v="1">${T('Un seul côté', 'One side')}</button></div>
    ${on ? `<label>${T('Barre ou machine à vide', 'Empty bar or machine')}</label><div class="chips">${bars.map(v => `<button class="chip ${bar === v ? 'on' : ''}" data-act="side-bar" data-n="${esc(n)}" data-v="${v}">${v ? dec1(v) + ' ' + U() : T('Aucune', 'None')}</button>`).join('')}</div>
      <p class="small muted" style="margin:6px 0 0">${T(`Ex. : 50 de chaque côté${bar ? ` + barre de ${dec1(bar)}` : ''} = ${dec1(100 + bar)} ${U()}. Ton volume, tes records et tes statistiques utilisent le total.`, `E.g. 50 on each side${bar ? ` + ${dec1(bar)} bar` : ''} = ${dec1(100 + bar)} ${U()}. Your volume, records and stats use the total.`)}</p>
      <p class="small muted" style="margin:6px 0 0">${T('Si une ancienne charge est incorrecte, tu peux modifier cette séance dans ton historique.', 'If an old weight is wrong, you can edit that workout in your history.')}</p>` : ''}
    ${conv ? `<button class="linkbtn small" style="margin-top:6px" data-act="side-unconv" data-n="${esc(n)}">${T(`Annuler la correction des anciennes séances (${conv} séries)`, `Undo the fix of past workouts (${conv} sets)`)}</button>` : ''}`;
}
let xmOpen = null; /* réglage ouvert dans le menu d'un exercice (gardé quand le menu se redessine) */
document.addEventListener('toggle', ev => { const d = ev.target; if (d && d.dataset && d.dataset.xm) { if (d.open) { xmOpen = d.dataset.xm; document.querySelectorAll('details[data-xm]').forEach(x => { if (x !== d) x.open = false; }); } else if (xmOpen === d.dataset.xm) xmOpen = null; } }, true);
function openExMenu(ei) {
  const e = S.active.exercises[ei];
  const next = S.active.exercises[ei + 1];
  const RS = [['', T('Par défaut', 'Default')], [-1, T('Désactivé', 'Off')], 30, 60, 90, 120, 150, 180, 240, 300].map(x => Array.isArray(x) ? x : [x, x + ' s']);
  const tile = (a, i, l) => `<button class="btn xmt" ${a}>${ic(i, 20)}<span>${l}</span></button>`;
  const restV = e.rest === -1 ? T('Désactivé', 'Off') : e.rest ? `${e.rest} s` : T('Par défaut', 'Default');
  const row = (k, l, v, body) => `<details class="xmrow" data-xm="${k}"${xmOpen === k ? ' open' : ''}><summary><span class="xml">${l}${CLN()}</span><span class="xmv${k === 'inc' ? ' xmb' : ''}">${v}</span></summary><div class="xmbody">${body}</div></details>`;
  modal(`${shHead(esc(e.name))}
    <div class="msect">${T('Actions', 'Actions')}</div>
    <div class="xmgrid">
      ${tile(`data-act="exo" data-n="${esc(e.name)}"`, 'eye', T('Voir l’exercice', 'View exercise'))}
      ${tile(`data-act="ex-replace" data-e="${ei}"`, 'repeat', T('Remplacer', 'Replace'))}
      ${tile(`data-act="ex-hurt" data-e="${ei}"`, 'alert', T('Ça fait mal', 'It hurts'))}
      ${tile(`data-act="coach-form" data-e="${ei}"`, 'film', T('Analyser ma technique', 'Check my form'))}
      ${tile('data-act="wo-reorder"', 'move', T('Réorganiser', 'Reorder'))}
      ${e.ss ? tile(`data-act="ex-ss-off" data-e="${ei}"`, 'link', T('Retirer du superset', 'Remove from superset')) : S.active.exercises.length > 1 ? tile(`data-act="wo-ss-pick" data-e="${ei}"`, 'link', T('Superset avec…', 'Superset with…')) : ''}
      ${tile(`data-act="warm-auto-m" data-e="${ei}"`, 'flame', T('Échauffement automatique', 'Automatic warm-up'))}
      ${tile(`data-act="plates" data-e="${ei}"`, 'calc', T('Disques', 'Plates'))}
      ${tile(`data-act="conv" data-e="${ei}"`, 'scale', T('Convertir lb ↔ kg', 'Convert lb ↔ kg'))}
    </div>
    <div class="msect" style="margin-top:16px">${T('Réglages', 'Settings')}</div>
    <div class="xmset">
      ${row('side', T('Comment tu écris la charge', 'How you write the weight'), sideOf(e.name) ? T('Un seul côté', 'One side') : T('Le total', 'The total'), sideMenu(e.name))}
      ${row('inc', T('Augmentation suggérée', 'Suggested increase'), `+${dec1(incFor(e.name))} ${U()}`, `<div class="chips">${INC_OPTS().map(v => `<button class="chip ${incFor(e.name) === v ? 'on' : ''}" data-act="inc-set" data-n="${esc(e.name)}" data-v="${v}">+${dec1(v)} ${U()}</button>`).join('')}</div>`)}
      ${(() => { const pm = progOf(e.name), P = PROG_R(), c = P.find(x => x[0] === pm); return row('prog', T('Quand augmenter', 'When to increase'), c[1], `<div class="chips">${P.map(([k, l]) => `<button class="chip ${k === pm ? 'on' : ''}" data-act="prog-set" data-n="${esc(e.name)}" data-v="${k}">${l}</button>`).join('')}</div><p class="small muted progd" style="margin:8px 0 0">${c[2]}</p><button class="linkbtn small" style="margin-top:6px" data-act="prog-all" data-n="${esc(e.name)}">${T('Utiliser pour tous mes exercices', 'Use for all my exercises')}</button>`); })()}
      ${row('uni', T('Un côté à la fois', 'One side at a time'), uniOn(e) ? (uniRest(e.name) ? T(`Oui · ${uniRest(e.name)} s entre les côtés`, `Yes · ${uniRest(e.name)} s between sides`) : T('Oui · sans pause', 'Yes · no pause')) : T('Non', 'No'), `<div class="chips"><button class="chip ${uniOn(e) ? 'on' : ''}" data-act="uni-set" data-n="${esc(e.name)}" data-k="on" data-v="1">${T('Oui', 'Yes')}</button><button class="chip ${uniOn(e) ? '' : 'on'}" data-act="uni-set" data-n="${esc(e.name)}" data-k="on" data-v="0">${T('Non', 'No')}</button></div><p class="small muted" style="margin:6px 0">${T('La série se coche en deux : G, puis D. Repos entre les côtés :', 'The set is checked in two taps: L, then R. Rest between sides:')}</p><div class="chips">${[0, 15, 30, 45, 60, 90].map(v => `<button class="chip ${uniRest(e.name) === v ? 'on' : ''}" data-act="uni-set" data-n="${esc(e.name)}" data-k="r" data-v="${v}">${v ? v + ' s' : T('Aucun', 'None')}</button>`).join('')}</div>`)}
      ${row('rest', T('Repos après chaque série', 'Rest after each set'), restV, `<select data-exrest="${ei}">${RS.map(([v, l]) => `<option value="${v}" ${String(e.rest || '') === String(v) ? 'selected' : ''}>${l}</option>`).join('')}</select>`)}
      ${row('note', T('Note', 'Note'), exNote(e.name) ? esc(exNote(e.name)) : `<span class="muted">${T('Ajouter', 'Add')}</span>`, `<textarea class="short" data-exnote="${ei}" placeholder="${T('Ex. : banc au cran 3, prise large…', 'E.g. bench on notch 3, wide grip…')}">${esc(exNote(e.name))}</textarea><p class="small muted" style="margin:6px 0 0">${T('Gardée pour toutes tes séances, peu importe la routine.', 'Kept for all your workouts, in any routine.')}</p>`)}
    </div>
    <div class="xmfoot"><button class="btn xmdel" data-act="ex-del" data-e="${ei}">${ic('trash', 17)} ${T('Supprimer l’exercice', 'Delete exercise')}</button>
    <button class="btn primary" data-act="close">OK</button></div>`, {onclose: () => { xmOpen = null; save(); render(); }, id: 'exmenu'});
}

