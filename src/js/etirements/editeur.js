/* ----- Éditeur ----- */
let stDraft = null, stOpen = -1;
function openStEdit(rt) {
  stDraft = rt ? JSON.parse(JSON.stringify(rt)) : {id: 's' + uid(), n: [T('Mes étirements', 'My stretches'), ''], items: []};
  if (!stDraft.n[1]) stDraft.n[1] = stDraft.n[0];
  stOpen = -1;
  modal(`<div class="row between"><h2>${T('Routine d\'étirement', 'Stretching routine')}</h2><button class="btn sm" data-act="close">✕</button></div><div id="stedbox"></div>`, {id: 'stedit'});
  renderStEdit();
}
function renderStEdit() {
  const box = $('#stedbox'); if (!box || !stDraft) return;
  const step = (i, f, v, lab, unit = '') => `<div class="ststep"><span class="small muted">${lab}</span><div class="row" style="gap:4px"><button class="btn sm stpm" data-act="st-num" data-i="${i}" data-f="${f}" data-d="-1">−</button><b>${v}${unit}</b><button class="btn sm stpm" data-act="st-num" data-i="${i}" data-f="${f}" data-d="1">+</button></div></div>`;
  box.innerHTML = `<label>${T('Nom', 'Name')}</label><input id="stname" value="${esc(T(stDraft.n[0], stDraft.n[1]))}">
    <p class="muted small" style="margin:10px 0 6px">${stDraft.items.length} ${T('exercices', 'exercises')} · ≈ ${fmtMin(stDur(stDraft))} · ${T('touche un exercice pour régler durée et séries', 'tap an exercise to set time and sets')}</p>
    <div id="stitems">${stDraft.items.map((it, i) => { const k = stK(it); return `<div class="reo stedc${stOpen === i ? ' open' : ''}" data-i="${i}">
      <div class="row" style="gap:10px;width:100%"><span class="handle">≡</span><button class="sttog" data-act="st-open-it" data-i="${i}">${stTh(it, i, 44)}<span class="reon"><b>${esc(stName(it))}</b><br><span class="muted small">${stVolTxt(it)}</span></span><span class="stchev"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${stOpen === i ? 'm6 15 6-6 6 6' : 'm6 9 6 6 6-6'}"/></svg></span></button><button class="reodel" data-act="st-rm" data-i="${i}" aria-label="${T('Retirer', 'Remove')}">−</button></div>
      ${stOpen !== i ? '' : `<div class="seg stkind"><button class="${k === 'hold' ? 'on' : ''}" data-act="st-kind" data-i="${i}" data-v="hold">${T('Tenir', 'Hold')}</button><button class="${k === 'reps' ? 'on' : ''}" data-act="st-kind" data-i="${i}" data-v="reps">${T('Répétitions', 'Reps')}</button></div>
      <div class="ststeps">${k === 'hold' ? step(i, 'sec', +it.sec || 30, T('Durée', 'Time'), ' s') : step(i, 'reps', esc(String(it.reps || 10)), T('Répétitions', 'Reps')) + step(i, 'hold', +it.hold || 0, T('Tenir', 'Hold'), ' s')}${step(i, 'sets', stSets(it), T('Séries', 'Sets'))}
        <button class="chip ${it.sides ? 'on' : ''}" data-act="st-sides" data-i="${i}">${T('Chaque côté', 'Each side')}</button></div>
      <details class="stmore"${it.note || it.yt || it.img ? ' open' : ''}><summary class="small muted">${T('Consignes, image et vidéo', 'Instructions, picture and video')}</summary>
        <textarea data-stnote="${i}" rows="2" maxlength="400" placeholder="${T('Comment le faire (optionnel)', 'How to do it (optional)')}">${esc(it.note || '')}</textarea>
        <input data-styt="${i}" inputmode="url" placeholder="${T('Lien vidéo : YouTube, TikTok, Instagram… (optionnel)', 'Video link: YouTube, TikTok, Instagram… (optional)')}" value="${esc(it.yt || '')}" style="margin-top:6px"><input data-stimg="${i}" inputmode="url" placeholder="${T('Lien d’une image ou d’un GIF (optionnel)', 'Link to a picture or GIF (optional)')}" value="${esc(it.img || '')}" style="margin-top:6px"><input data-stts="${i}" inputmode="numeric" placeholder="${T('Début dans la vidéo, mm:ss (optionnel)', 'Start in the video, mm:ss (optional)')}" value="${it.ts != null ? vidMmss(it.ts) : ''}" style="margin-top:6px"></details>`}</div>`; }).join('')}</div>
    <div class="row" style="gap:8px;margin-top:10px"><button class="btn" style="flex:1" data-act="st-add">＋ ${T('De la bibliothèque', 'From the library')}</button><button class="btn" style="flex:1" data-act="st-custom">＋ ${T('Le mien', 'My own')}</button></div>
    <button class="btn primary block" data-act="st-save" style="margin-top:10px">${T('Enregistrer', 'Save')}</button>${stDraft.cl && stDraft.old ? `<button class="btn danger block" data-act="pt-st-del" style="margin-top:8px">${T('Supprimer', 'Delete')}</button>` : ''}`;
  makeSortable($('#stitems'), box.closest('.sheet'), order => { stDraft.items = order.map(i => stDraft.items[i]); renderStEdit(); });
  $('#stname').addEventListener('input', e => { stDraft.n = [e.target.value, e.target.value]; });
}
