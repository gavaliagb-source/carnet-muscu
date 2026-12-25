/* ===================== 12.92 : Mes méditations, mes plans cardio, planning de chaque activité, vue Aujourd'hui =====================
   S.meds = [{id, n, kind: free|coh|box|478, dur (min, 0 = ∞), snd, bell, voice}] ; S.cplans = [{id, n, k (CL_NAMES), min, gps, note}] ;
   S.plan[st|cd|med] = {cyc, week[7] (id ou ''), order[ids], days[7], i (rang dans le cycle), dd/did (fait aujourd'hui)}. Muscu garde S.schedule / S.cycle. */
const PL_NAME = {st: ['Étirements', 'Stretching'], cd: ['Cardio', 'Cardio'], med: ['Méditation', 'Meditation']};
function plItems(k) {
  if (k === 'st') return stAll().map(r => ({id: r.id, n: T(r.n[0], r.n[1] || r.n[0])}));
  if (k === 'cd') return (S.cplans || []).map(p => ({id: p.id, n: p.n}));
  return [...(S.meds || []).map(m => ({id: m.id, n: m.n})), {id: 'mf', n: T('Méditation libre', 'Free meditation')}, ...BR_ORDER.map(b => ({id: 'br_' + b, n: T(...BREATH[b].n)}))];
}
const plOf = k => { S.plan = S.plan || {}; return S.plan[k] || (S.plan[k] = {cyc: false, week: ['', '', '', '', '', '', ''], order: [], days: [true, true, true, true, true, true, true], i: 0}); };
const plName = (k, id) => { const x = plItems(k).find(y => y.id === id); return x ? x.n : ''; };
function plToday(k) {
  try { const x = pgToday(k); if (x !== null) return x; } catch (e) {} /* programme du coach (programme-objectif.js) */
  const p = S.plan && S.plan[k]; if (!p) return '';
  const di = dayIdx(new Date()), ok = id => !!id && plItems(k).some(x => x.id === id);
  if (!p.cyc) return ok(p.week[di]) ? p.week[di] : '';
  if (p.dd === dkey(new Date()) && ok(p.did)) return p.did;
  const ord = p.order.filter(ok); if (!ord.length || !p.days[di]) return '';
  return ord[(p.i || 0) % ord.length];
}
/* Une séance planifiée faite : le cycle passe à la suivante (une fois par jour) */
function plDone(k, id) {
  const p = S.plan && S.plan[k]; if (!p || !id || p.dd === dkey(new Date())) return;
  if (p.cyc) { const ord = p.order.filter(x => plItems(k).some(y => y.id === x)), j = ord.indexOf(id); if (j < 0) return; p.i = j + 1; }
  p.dd = dkey(new Date()); p.did = id;
}
const plSet = k => !!(S.plan && S.plan[k] && (S.plan[k].cyc ? S.plan[k].order.length : S.plan[k].week.some(Boolean)));
let plK = 'st';
function openPlan(k) { plK = k; plOf(k); modal(`${shHead(T('Planning', 'Schedule') + ' · ' + T(...PL_NAME[k]))}<div id="plbox" class="sbd"></div><div class="sft"><button class="btn primary block" data-act="close">OK</button></div>`, {onclose: () => { save(); render(); }, fs: true, id: 'plsheet'}); plDraw(); }
function plDraw() {
  const box = $('#plbox'); if (!box) return;
  const k = plK, p = plOf(k), it = plItems(k), opt = (cur, none) => `<option value="">${none}</option>${it.map(x => `<option value="${esc(x.id)}" ${cur === x.id ? 'selected' : ''}>${esc(x.n)}</option>`).join('')}`;
  let h = `<div class="seg"><button class="${p.cyc ? '' : 'on'}" data-act="pl-mode" data-m="0">${T('Semaine fixe', 'Fixed week')}</button><button class="${p.cyc ? 'on' : ''}" data-act="pl-mode" data-m="1">${T('Cycle en rotation', 'Rotating cycle')}</button></div>`;
  if (!it.length) h += `<p class="muted small">${k === 'cd' ? T('Crée d’abord un plan cardio (bouton « Nouveau plan » de l’onglet Cardio).', 'First create a cardio plan (“New plan” button in the Cardio tab).') : T('Rien à planifier pour l’instant.', 'Nothing to schedule yet.')}</p>`;
  else if (!p.cyc) h += `<p class="muted small">${T('Choisis quoi faire chaque jour. L’écran Aujourd’hui te le proposera.', 'Pick what to do each day. The Today screen will suggest it.')}</p>${days().map((d, i) => `<label>${d}</label><select data-plw="${i}">${opt(p.week[i], '— ' + T('Rien', 'Nothing'))}</select>`).join('')}`;
  else {
    const ord = p.order.filter(x => it.some(y => y.id === x)), cur = plToday(k);
    h += `<p class="muted small">${T('Tes séances tournent dans l’ordre sur les jours choisis. Si tu sautes un jour, le cycle reprend où tu étais.', 'Your sessions rotate in order on the chosen days. If you skip a day, the cycle picks up where you left off.')}</p>
      <label>${T('Jours', 'Days')} (${p.days.filter(Boolean).length}/7)</label><div class="chips">${days().map((d, i) => `<button class="chip ${p.days[i] ? 'on' : ''}" data-act="pl-day" data-i="${i}" aria-pressed="${!!p.days[i]}">${d.slice(0, 3)}</button>`).join('')}</div>
      <label>${T('Ordre du cycle', 'Cycle order')}</label>
      ${ord.map((id, i) => `<div class="reo" style="background:var(--card2);border-radius:12px;margin-bottom:6px"><b class="muted" style="width:22px">${i + 1}.</b><span class="reon">${esc(plName(k, id))}${id === cur ? ` <span class="muted small">· ${T('prochaine', 'next')}</span>` : ''}</span><button class="btn sm" data-act="pl-mv" data-i="${i}" data-d="-1" ${i ? '' : 'disabled'} aria-label="${T('Monter', 'Up')}">↑</button><button class="reodel" data-act="pl-rm" data-i="${i}" aria-label="${T('Retirer', 'Remove')}">−</button></div>`).join('')}
      <select data-pladd>${opt('', '＋ ' + T('Ajouter au cycle', 'Add to the cycle'))}</select>
      ${ord.length > 1 ? `<label>${T('Prochaine séance du cycle', 'Next session in the cycle')}</label><select data-plnext>${ord.map((id, i) => `<option value="${i}" ${id === cur ? 'selected' : ''}>${esc(plName(k, id))}</option>`).join('')}</select>` : ''}`;
  }
  box.innerHTML = h; try { iconize(box); } catch (e) {}
}
document.addEventListener('change', e => {
  const t = e.target; if (!t || !t.dataset || !$('#plbox') || !$('#plbox').contains(t)) return;
  const p = plOf(plK);
  if (t.dataset.plw != null) p.week[+t.dataset.plw] = t.value;
  else if (t.dataset.pladd != null) { if (t.value) p.order = p.order.filter(x => plItems(plK).some(y => y.id === x)).concat(t.value); }
  else if (t.dataset.plnext != null) { p.i = +t.value; p.dd = ''; }
  else return;
  save(); plDraw();
});
function plAct(a, b) {
  const p = plOf(plK), ord = () => p.order.filter(x => plItems(plK).some(y => y.id === x));
  if (a === 'pl-mode') p.cyc = b.dataset.m === '1';
  else if (a === 'pl-day') p.days[+b.dataset.i] = !p.days[+b.dataset.i];
  else if (a === 'pl-rm') { const o = ord(); o.splice(+b.dataset.i, 1); p.order = o; }
  else if (a === 'pl-mv') { const o = ord(), i = +b.dataset.i, j = i + +b.dataset.d; if (j >= 0 && j < o.length) [o[i], o[j]] = [o[j], o[i]]; p.order = o; }
  save(); plDraw();
}
