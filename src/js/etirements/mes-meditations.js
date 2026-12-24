/* ----- Mes méditations ----- */
let mdD = null, medOv = null;
const MD_KINDS = [['free', ['Libre', 'Free']], ...BR_ORDER.map(b => [b, BREATH[b].n])];
const mdAuto = () => mdD ? `${T(...MD_KINDS.find(x => x[0] === mdD.kind)[1])} ${mdD.dur ? mdD.dur + ' min' : '∞'}` : '';
function openMedEdit(id) {
  const m = (S.meds || []).find(x => x.id === id), p = medPref0();
  mdD = m ? {...m} : {id: 'md' + uid(), n: '', kind: 'free', dur: 10, snd: p.snd, bell: p.bell !== 'none', voice: p.voice, isNew: true};
  modal(`${shHead(m ? T('Modifier la méditation', 'Edit meditation') : T('Nouvelle méditation', 'New meditation'))}<div id="mdbox" class="sbd"></div><div class="sft"><button class="btn primary block" data-act="md-save">${T('Enregistrer', 'Save')}</button></div>`, {fs: true, id: 'mdsheet'});
  mdDraw();
}
function mdDraw() {
  const b = $('#mdbox'); if (!b || !mdD) return;
  const ch = (act, v, on, lab) => `<button class="chip${on ? ' on' : ''}" data-act="${act}" data-v="${v}">${lab}</button>`;
  b.innerHTML = `<label>${T('Nom', 'Name')}</label><input id="mdname" maxlength="40" value="${esc(mdD.n)}" placeholder="${esc(mdAuto())}">
    <label>${T('Type', 'Type')}</label><div class="chips">${MD_KINDS.map(([k, n]) => ch('md-kind', k, mdD.kind === k, esc(T(...n)))).join('')}</div>
    ${mdD.kind !== 'free' ? `<p class="small muted" style="margin:2px 0 0">${esc(T(...BREATH[mdD.kind].d))}</p>` : ''}
    <label>${T('Durée', 'Duration')}</label><div class="chips">${[3, 5, 10, 15, 20, 30, 45, 0].map(d => ch('md-dur', d, mdD.dur === d, d ? d + ' min' : '∞')).join('')}</div>
    <label>${T('Ambiance', 'Ambience')}</label><div class="chips">${MED_SHOW.map(t => ch('md-snd', t.id, mdD.snd === t.id, esc(T(...t.n)))).join('')}</div>
    <div class="sgrp" style="margin-top:14px"><label class="srow">${sLab(T('Cloche début et fin', 'Bell at start and end'))}<input type="checkbox" class="tgl" id="mdbell" ${mdD.bell ? 'checked' : ''}></label><label class="srow">${sLab(T('Voix guidée', 'Voice guide'))}<input type="checkbox" class="tgl" id="mdvoice" ${mdD.voice ? 'checked' : ''}></label></div>
    ${mdD.isNew ? '' : `<button class="btn block ghost" data-act="md-del" style="margin-top:14px;color:var(--danger,#e5534b)">${T('Supprimer', 'Delete')}</button>`}`;
  const nm = $('#mdname'); if (nm) nm.addEventListener('input', () => { mdD.n = nm.value; });
  ['mdbell', 'mdvoice'].forEach(id => { const x = $('#' + id); if (x) x.addEventListener('change', () => { mdD[id === 'mdbell' ? 'bell' : 'voice'] = x.checked; }); });
}
function medMy(id) {
  const m = (S.meds || []).find(x => x.id === id); if (!m) return;
  medOv = {snd: m.snd, bell: m.bell ? (medPref0().bell === 'none' ? 'se' : medPref0().bell) : 'none', voice: !!m.voice};
  medStart(m.kind === 'free' ? 'free' : m.kind, {dur: m.dur, n: m.n, pid: m.id});
}
function medMine() {
  const L = S.meds || [];
  return `<div class="sh-h"><h3>${T('Mes méditations', 'My meditations')}</h3><span class="row" style="gap:6px"><button class="btn sm" data-act="pl-open" data-k="med" aria-label="${T('Planning', 'Schedule')}">${ic('calendar', 16)}</button><button class="btn sm" data-act="md-new">＋ ${T('Créer', 'Create')}</button></span></div>
    ${L.length ? `<div class="sh-rail md-rail">${L.map(m => `<div class="card sh-card md-br" data-act="md-go" data-id="${m.id}" role="button" tabindex="0"><div class="md-bt"><span class="md-bi">${ic(m.kind === 'free' ? 'person' : BREATH[m.kind].ic, 30)}</span><span class="md-min">${m.dur ? m.dur + ' min' : '∞'}</span></div><b>${esc(m.n)}</b><span class="sh-sub">${esc(T(...MD_KINDS.find(x => x[0] === m.kind)[1]))} · ${esc(T(...(MED_TRACKS.find(t => t.id === m.snd) || MED_TRACKS[0]).n))}</span><span class="row" style="justify-content:space-between;align-items:center"><span class="md-go">${ic('play', 14)} ${T('Démarrer', 'Start')}</span><button class="btn sm" data-act="md-edit" data-id="${m.id}" aria-label="${T('Modifier', 'Edit')}">${ic('more', 16)}</button></span></div>`).join('')}</div>`
      : `<p class="muted small" style="margin:0 0 8px">${T('Crée tes propres méditations : type, durée, ambiance, cloche et voix, accessibles d’un seul toucher.', 'Create your own meditations: type, length, ambience, bell and voice, ready in one tap.')}</p>`}`;
}
