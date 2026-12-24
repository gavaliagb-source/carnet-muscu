/* ===================== Minuteurs d'intervalles (style « Interval Timer ») ===================== */
const TM_COL = ['#0a8f45', '#1e7ad3', '#c85000', '#c0392b', '#8e44ad', '#c99a06', '#13917e', '#5b6470'];
const TMS = (n, sec, c) => ({n, sec, c});
const TM_PRESETS = [
  {id: 't_3x', n: ['3 séries · 1 min / 2 min de repos', '3 sets · 1 min / 2 min rest'], prep: 10, rounds: 3, skipLast: true, cool: 0, steps: [TMS(['Travail', 'Work'], 60, '#0a8f45'), TMS(['Repos', 'Rest'], 120, '#1e7ad3')]},
  {id: 't_tabata', n: ['Tabata 20 s / 10 s × 8', 'Tabata 20 s / 10 s × 8'], prep: 10, rounds: 8, skipLast: true, cool: 0, steps: [TMS(['Travail', 'Work'], 20, '#c0392b'), TMS(['Repos', 'Rest'], 10, '#1e7ad3')]},
  {id: 't_hiit', n: ['HIIT 40 s / 20 s × 10', 'HIIT 40 s / 20 s × 10'], prep: 10, rounds: 10, skipLast: true, cool: 0, steps: [TMS(['Travail', 'Work'], 40, '#0a8f45'), TMS(['Repos', 'Rest'], 20, '#1e7ad3')]},
  {id: 't_emom', n: ['EMOM 10 min', 'EMOM 10 min'], prep: 10, rounds: 10, skipLast: false, cool: 0, steps: [TMS(['Chaque minute', 'Every minute'], 60, '#8e44ad')]},
  {id: 't_tempo', n: ['Tempo : 4 s descente × 12', 'Tempo: 4 s down × 12'], prep: 5, rounds: 12, skipLast: false, cool: 0, steps: [TMS(['Descends', 'Lower'], 4, '#0a8f45'), TMS(['Monte', 'Lift'], 1, '#c99a06')]},
  {id: 't_plank', n: ['Gainage 3 × 45 s', 'Plank 3 × 45 s'], prep: 10, rounds: 3, skipLast: true, cool: 0, steps: [TMS(['Gainage', 'Plank'], 45, '#13917e'), TMS(['Repos', 'Rest'], 30, '#1e7ad3')]}];
const tmAll = () => [...(S.timers || []), ...TM_PRESETS];
const tmPre = () => preSort(TM_PRESETS.filter(x => !hidPre().includes(x.id)), 't');
const tmN = x => Array.isArray(x.n) ? T(x.n[0], x.n[1] || x.n[0]) : x.n;
/* Un minuteur = des blocs. Chaque bloc a un nombre de répétitions et des étapes (en temps ou en réps). */
function tmBlocks(t) {
  if (t.blocks) return t.blocks;
  const b = [];
  if (+t.prep > 0) b.push({reps: 1, steps: [TMS(['Préparer', 'Get ready'], +t.prep, '#c85000')]});
  b.push({reps: Math.max(1, +t.rounds || 1), skipLast: !!t.skipLast, steps: t.steps});
  if (+t.cool > 0) b.push({reps: 1, steps: [TMS(['Récupération', 'Cool down'], +t.cool, '#5b6470')]});
  return b;
}
function tmSeq(t) {
  const out = [];
  tmBlocks(t).forEach(b => {
    const R = Math.max(1, +b.reps || 1), part = [];
    for (let r = 1; r <= R; r++) b.steps.forEach(s => part.push({n: tmN(s), sec: +s.sec || 0, reps: s.mode === 'reps' ? Math.max(1, +s.reps || 1) : 0, c: s.c, r: R > 1 ? r : 0, R}));
    if (b.skipLast && b.steps.length > 1 && part.length) part.pop();
    out.push(...part);
  });
  return out.filter(x => x.reps || x.sec > 0);
}
const tmTotal = t => tmSeq(t).reduce((a, x) => a + (x.reps ? 0 : x.sec), 0);
const tmHasReps = t => tmSeq(t).some(x => x.reps);
const blkTotal = b => tmTotal({blocks: [b]});
const mmss = s => `${pad2(Math.floor(s / 60))}:${pad2(Math.round(s % 60))}`;
/* 12.16.5 : carte de minuteur épurée — titre et durée, pilules sombres à point de couleur, ••• et Commencer */
function tmCard(t) {
  const own = (S.timers || []).some(x => x.id === t.id);
  if (selX && selX.k === 't') return selCard(t.id, tmN(t), own);
  const pill = (s) => `<span class="tm-pill"><span class="tm-pn"><i style="background:${esc(s.c)}"></i>${esc(tmN(s))}</span><b>${s.mode === 'reps' ? `${s.reps} ${T('rép.', 'reps')}` : mmss(s.sec)}</b></span>`;
  return `<div class="card sh-card tm-card" data-lp="t" data-id="${t.id}"><div class="tm-ch"><b>${esc(tmN(t))}</b><span class="tm-tot">${mmss(tmTotal(t))}${tmHasReps(t) ? '+' : ''}</span></div>
    <div class="tm-pills">${tmBlocks(t).map(b => (+b.reps > 1 ? `<span class="tm-x">${b.reps}×</span>` : '') + b.steps.map(pill).join('')).join('')}</div>
    <div class="tm-cf"><button class="sh-round ghost" data-act="tm-menu" data-id="${t.id}" aria-label="${T('Options du minuteur', 'Timer options')}">${ic('more', 20)}</button>${own ? '' : `<span class="tm-pre">${T('prêt', 'preset')}</span>`}
    <button class="btn primary tm-go" data-act="tm-go" data-id="${t.id}">${ic('play', 16)} ${T('Commencer', 'Start')}</button></div></div>`;
}
function vTimers() {
  if (selX) return `${selX.k === 't' ? selHint() : ''}${(S.timers || []).length ? `<p class="muted small" style="margin:0 0 6px">${T('Mes minuteurs', 'My timers')}</p><div class="sellistx" data-k="t">` + S.timers.map(tmCard).join('') + '</div>' : ''}
    ${tmPre().length ? `<p class="muted small" style="margin:14px 0 6px">${T('Minuteurs prêts', 'Ready-made timers')}</p><div class="sellistx" data-k="tp">${tmPre().map(tmCard).join('')}</div>` : ''}`;
  const mine = S.timers || [];
  return `${cdSeg('timers')}<div class="sthome tmhome">${chrCard()}
    ${S.syncInterval ? `<button class="card sh-card tm-resume" data-act="tm-resume"><span class="sh-round">${ic('play', 20)}</span><span class="sh-rn" style="flex:1"><b>${T('Minuteur en cours', 'Timer in progress')}</b><span class="sh-sub">${esc(tmN(S.syncInterval.t || {n: ''}))}</span></span><b style="color:var(--accent)">${T('Reprendre', 'Resume')}</b></button>` : ''}
    <div class="sh-h"><h3>${T('Mes minuteurs', 'My timers')}</h3><button class="btn sm primary sh-new" data-act="tm-newmenu">${ic('plus', 16)} ${T('Nouveau', 'New')}</button></div>
    ${mine.length ? `<div class="sellistx tm-list" data-k="t">${mine.map(tmCard).join('')}</div>` : `<button class="stempty" data-act="tm-newmenu">${ic('plus', 22)}<span><b>${T('Crée ton minuteur', 'Create your timer')}</b><br><span class="muted small">${T('Travail, repos, tempo, tabata… ou colle un minuteur partagé.', 'Work, rest, tempo, tabata… or paste a shared timer.')}</span></span></button>`}
    ${tmPre().length ? `<div class="sh-h"><h3>${T('Minuteurs prêts', 'Ready-made timers')}</h3></div><div class="sellistx tm-list" data-k="tp">${tmPre().map(tmCard).join('')}</div>` : ''}
    ${tmPre().length < TM_PRESETS.length ? `<button class="btn sm ghost block" data-act="pre-restore" data-k="t" style="margin-top:6px">${ic('refresh', 15)} ${T('Remettre les minuteurs prêts supprimés', 'Restore deleted ready-made timers')}</button>` : ''}</div>`;
}
function openTmNewMenu() {
  const opt = (act, k, icon, t, d) => `<button class="sh-opt" data-act="tmn-pick" data-a="${act}"${k ? ` data-k="${k}"` : ''}><span class="sh-oic">${ic(icon, 20)}</span><span class="sh-rn"><b>${t}</b><span class="sh-sub">${d}</span></span></button>`;
  modal(`<div class="sh-menu"><h2 style="margin-top:0">${T('Nouveau minuteur', 'New timer')}</h2>
    ${opt('tm-new', '', 'pencil', T('Créer un minuteur', 'Create a timer'), T('Blocs, étapes, durée ou répétitions', 'Blocks, steps, time or reps'))}
    ${opt('pcode', 't', 'clip', T('Coller un minuteur', 'Paste a timer'), T('Un code ou un texte partagé', 'A shared code or text'))}
    <button class="btn block" data-act="close" style="margin-top:6px">${T('Annuler', 'Cancel')}</button></div>`, {id: 'tmnew'});
}
/* ----- Éditeur ----- */
let tmDraft = null;
function openTmEdit(t) {
  const src = t ? JSON.parse(JSON.stringify(t)) : null;
  tmDraft = src ? {id: src.id, n: tmN(src), blocks: JSON.parse(JSON.stringify(tmBlocks(src)))} : {id: 'tm' + uid(), n: T('Mon minuteur', 'My timer'), blocks: [
    {reps: 1, steps: [TMS(T('Préparer', 'Get ready'), 10, '#c85000')]},
    {reps: 3, skipLast: true, steps: [TMS(T('Travail', 'Work'), 60, '#0a8f45'), TMS(T('Repos', 'Rest'), 90, '#1e7ad3')]}]};
  tmDraft.blocks.forEach(b => b.steps.forEach(s => { s.n = tmN(s); if (!s.mode) s.mode = 'time'; if (!s.reps) s.reps = 10; }));
  const isNew = !(S.timers || []).some(x => x.id === tmDraft.id);
  modal(`<div class="tme"><div class="stbar tme-bar"><div class="stbl"><button class="stcb" data-act="close" aria-label="${T('Fermer sans enregistrer', 'Close without saving')}">${ic('x', 20)}</button></div>
    <div class="stbc"><span><b>${isNew ? T('Nouveau minuteur', 'New timer') : T('Modifier le minuteur', 'Edit timer')}</b></span></div>
    <div class="stbr"><button class="btn primary sm tme-save" data-act="tm-save">${T('Enregistrer', 'Save')}</button></div></div>
    <div class="tme-body" id="tmedscroll"><div id="tmedbox"></div></div>
    <div class="tme-foot"><button class="btn tme-add" data-act="tm-addblock">${ic('plus', 18)} ${T('Ajouter un bloc', 'Add a block')}</button><span class="tme-tot">${T('Durée totale', 'Total time')}${CLN()} <b id="tmtot"></b></span></div></div>`, {id: 'tmedit'});
  renderTmEdit();
}
function tmStepCard(s, bi, i) {
  const reps = s.mode === 'reps', val = reps ? `${s.reps}` : mmss(+s.sec);
  return `<div class="reo tme-step" data-i="${i}" style="--sc:${esc(s.c)}">
    <button class="tme-bar2" data-act="tm-colmenu" data-b="${bi}" data-i="${i}" aria-label="${T('Couleur de l\'étape', 'Step color')}"></button>
    <div class="tme-sm">
      <div class="tme-r1"><input class="tme-n" data-tmn="${bi}-${i}" value="${esc(s.n)}" placeholder="${T('Nom de l\'étape', 'Step name')}" aria-label="${T('Nom de l\'étape', 'Step name')}"><span class="handle" aria-label="${T('Glisser pour déplacer', 'Drag to move')}">≡</span></div>
      <div class="tme-r2">
        <div class="tme-val"><button class="tme-pm" data-act="tm-step" data-b="${bi}" data-i="${i}" data-d="-1" aria-label="${T('Moins', 'Less')}">${ic('minus', 16)}</button><button class="tme-v" data-act="tm-type" data-b="${bi}" data-i="${i}" aria-label="${T('Entrer la valeur', 'Type the value')}">${val}${reps ? ` <small>${T('rép.', 'reps')}</small>` : ''}</button><button class="tme-pm" data-act="tm-step" data-b="${bi}" data-i="${i}" data-d="1" aria-label="${T('Plus', 'More')}">${ic('plus', 16)}</button></div>
        <div class="seg tme-mode"><button class="${reps ? '' : 'on'}" data-act="tm-mode" data-b="${bi}" data-i="${i}" data-v="time">${T('Temps', 'Time')}</button><button class="${reps ? 'on' : ''}" data-act="tm-mode" data-b="${bi}" data-i="${i}" data-v="reps">${T('Rép.', 'Reps')}</button></div>
        <span class="tme-acts"><button class="tme-ib" data-act="tm-dup" data-b="${bi}" data-i="${i}" aria-label="${T('Dupliquer l\'étape', 'Duplicate step')}">${ic('copy', 18)}</button><button class="tme-ib" data-act="tm-rm" data-b="${bi}" data-i="${i}" aria-label="${T('Supprimer l\'étape', 'Delete step')}">${ic('trash', 18)}</button></span>
      </div></div></div>`;
}
function renderTmEdit() {
  const box = $('#tmedbox'), d = tmDraft; if (!box || !d) return;
  const sc = $('#tmedscroll'), y = sc ? sc.scrollTop : 0;
  box.innerHTML = `<label class="tme-l">${T('Nom', 'Name')}</label><input class="tme-name" data-tmf="n" value="${esc(d.n)}">
    ${d.blocks.map((b, bi) => `<div class="tme-block">
      <div class="tme-bh"><span class="tme-rl">${T('Répétitions', 'Repetitions')}</span>
        <div class="tme-val"><button class="tme-pm" data-act="tm-breps" data-b="${bi}" data-d="-1" aria-label="${T('Moins de répétitions', 'Fewer repetitions')}">${ic('minus', 16)}</button><b class="tme-rn">${b.reps}×</b><button class="tme-pm" data-act="tm-breps" data-b="${bi}" data-d="1" aria-label="${T('Plus de répétitions', 'More repetitions')}">${ic('plus', 16)}</button></div>
        <button class="tme-ib" data-act="tm-bmenu" data-b="${bi}" aria-label="${T('Options du bloc', 'Block options')}">${ic('more', 20)}</button></div>
      <div class="tmsteps" data-b="${bi}">${b.steps.map((s, i) => tmStepCard(s, bi, i)).join('')}</div>
      <div class="tme-bf"><button class="tme-addst" data-act="tm-add" data-b="${bi}">${ic('plus', 16)} ${T('Étape', 'Step')}</button><span class="small muted">${b.skipLast && b.steps.length > 1 && b.reps > 1 ? T('Sans la dernière étape à la fin', 'Without the last step at the end') : ''}</span><b>${mmss(blkTotal(b))}${b.steps.some(s => s.mode === 'reps') ? '+' : ''}</b></div></div>`).join('')}
    <p class="muted small tme-tip">${T('Touche la durée pour la modifier, et la barre de couleur pour changer la couleur. Une étape en répétitions attend que tu touches « Fait » pendant le minuteur.', 'Tap the time to edit it, and the color bar to change the color. A Reps step waits for you to tap “Done” during the timer.')}</p>`;
  const tot = $('#tmtot'); if (tot) tot.textContent = mmss(tmTotal(d)) + (tmHasReps(d) ? ' + ' + T('rép.', 'reps') : '');
  box.querySelectorAll('.tmsteps').forEach(el => { const bi = +el.dataset.b; makeSortable(el, sc, order => { d.blocks[bi].steps = order.map(i => d.blocks[bi].steps[i]); renderTmEdit(); }); });
  if (sc) sc.scrollTop = y;
}
/* ----- Lecteur plein écran ----- */
let tmp = null, tmWake = null;
function startTimerRun(id, snapshot) {
  const t = snapshot?.t || tmAll().find(x => x.id === id); if (!t) return; const seq = tmSeq(t); if (!seq.length) return;
  /* 12.185.0 : le minuteur continue quand son lecteur est fermé ; en lancer un autre demande d'arrêter le premier */
  if (tmp && !tmp.done) { closeAll(); if (!ask(T('Un minuteur est déjà en cours. L’arrêter pour lancer celui-ci?', 'A timer is already running. Stop it to start this one?'))) { tmShow(); return; } stopTimerRun(); }
  closeAll(); ensureAudio();
  tmp = {t, seq, i: 0, end: Date.now() + (seq[0].reps ? 864e5 : seq[0].sec * 1000), dur: seq[0].sec, paused: null, last: -1, t0: Date.now()};
  if (snapshot && seq[snapshot.i]) {
    tmp.i = snapshot.i; tmp.t0 = snapshot.t0; tmp.end = snapshot.end; tmp.off = (+snapshot.off || 0) + (snapshot.updatedAt ? Math.max(0, Date.now() - snapshot.updatedAt) : 0);
    tmp.paused = snapshot.paused ?? Math.max(1000, Math.min(seq[tmp.i].sec * 1000, snapshot.end - Date.now()));
    tmp.dur = Math.max(seq[tmp.i].sec, Math.ceil((tmp.paused ?? 0) / 1000));
  }
  tmSave();
  tmModal();
  tmWakeOn();
  tmDraw(true); tmp.int = setInterval(tmTick, 150); try { if (S.settings.sound !== false) playSnd(false, actx.currentTime, false); } catch (e) {}
}
/* Écran allumé pendant le minuteur ou le chronomètre en marche ; repris au retour dans l'appli */
function tmWakeOn() { try { if ('wakeLock' in navigator && !tmWake && !document.hidden) navigator.wakeLock.request('screen').then(w => { tmWake = w; w.addEventListener('release', () => { if (tmWake === w) tmWake = null; }); }).catch(() => {}); } catch (e) {} }
function tmWakeOff() { try { if (tmWake) tmWake.release(); } catch (e) {} tmWake = null; }
document.addEventListener('visibilitychange', () => { if (!document.hidden && ((tmp && !tmp.done) || ($('#chrplayer') && chr.start))) tmWakeOn(); });
function tmSave() {
  if (!tmp || tmp.done) saveSessionState('syncInterval', null);
  else { const {t, i, end, paused, t0, off} = tmp; saveSessionState('syncInterval', {t, i, end, paused, t0, ...(off ? {off: Math.round(off)} : {})}); }
}
const tmRemTxt = remain => tmp && tmp.t.inf ? T('Tours illimités', 'Unlimited rounds') : `${T('Reste', 'Left')} ${mmss(Math.ceil(remain))}`;
function stopTimerRun() { stfLog(); if (tmp) clearInterval(tmp.int); tmp = null; tmSave(); tmWakeOff(); }
/* 12.185.0 : fermer le lecteur (←, geste retour) laisse tourner le minuteur, la barre du bas le rouvre ; seul « Arrêter » ou la fin l'arrêtent */
function tmModal() { modal(`<div id="tmpl"></div>`, {id: 'tmplayer', onclose: () => { if (!tmp || tmp.done) stopTimerRun(); else tmSave(); }}); }
function tmShow() { if (!tmp || tmp.done) return; if (!$('#tmpl')) tmModal(); tmDraw(true); }
function tmPauseTog() { if (!tmp || tmp.done) return; if (tmp.paused != null) { tmp.end = Date.now() + tmp.paused; tmp.paused = null; } else tmp.paused = Math.max(0, tmp.end - Date.now()); tmSave(); tmDraw(true); }
function tmDoneStep() { if (!tmp || tmp.done) return; try { if (S.settings.sound !== false) playSnd(true, actx.currentTime, false); } catch (e) {} if (tmp.i + 1 >= tmp.seq.length) tmFinish(); else tmGoto(tmp.i + 1); }
function tmExitAsk() { if (!tmp || tmp.done) return; modal(`<div class="stmenu"><h2 style="margin-top:0">${T('Arrêter le minuteur?', 'Stop the timer?')}</h2><p class="muted" style="margin:0 0 6px">${T('Tu pourras le relancer depuis Intervalles.', 'You can start it again from Intervals.')}</p>
  <button class="btn block stquit2" data-act="tm-quit">${ic('trash', 18)} ${T('Arrêter le minuteur', 'Stop the timer')}</button><button class="btn block" data-act="close">${T('Continuer', 'Keep going')}</button></div>`); }
/* 12.16.5 : même gabarit que le lecteur d'étirements (sans musique). L'anneau, le halo et le gros bouton prennent la couleur de l'étape. */
const tmInk = c => /^#[0-9a-f]{6}$/i.test(c || '') ? gcBubbleInk(c) : 'var(--accent-ink)';
const tmSer = ph => ph.r ? `${T('Série', 'Set')} ${ph.r}${tmp.t.inf ? '' : ' / ' + ph.R}` : `${T('Étape', 'Step')} ${tmp.i + 1} / ${tmp.seq.length}`;
function tmDraw(full) {
  const box = $('#tmpl'); if (!box || !tmp) return;
  const ph = tmp.seq[tmp.i], nx = tmp.seq[tmp.i + 1];
  const left = ph.reps ? 0 : Math.max(0, tmp.paused != null ? tmp.paused / 1000 : (tmp.end - Date.now()) / 1000);
  const remain = left + tmp.seq.slice(tmp.i + 1).reduce((a, x) => a + (x.reps ? 0 : x.sec), 0);
  if (full) {
    const c = ph.c || 'var(--accent)';
    box.innerHTML = `<div class="stp art-none tmrun" id="tmpw" style="--ph:${esc(c)};--ph-ink:${tmInk(ph.c)}" data-noswipe>
    <div class="stbar">
      <div class="stbl"><button class="stcb" data-act="close" aria-label="${T('Retour (le minuteur continue)', 'Back (the timer keeps going)')}">${ic('back', 20)}</button></div>
      <div class="stbc"><span class="tm-bt"><b class="tm-bn">${esc(tmN(tmp.t))}</b></span></div>
      <div class="stbr"><span class="strest" id="tmrem">${tmRemTxt(remain)}</span><button class="stcb" data-act="tm-x" aria-label="${T('Plus d\'options', 'More options')}">${ic('more', 20)}</button></div>
    </div>
    <div class="stmain"><div class="stright">
      <div class="stclock">
        <button class="stpill" data-act="tm-sub15" ${ph.reps ? 'disabled' : ''} aria-label="${T('Retirer 15 secondes', 'Remove 15 seconds')}">-15s</button>
        <div class="string2"><svg viewBox="0 0 200 200" aria-hidden="true"><circle class="sttrack" cx="100" cy="100" r="88" fill="none" stroke-width="10"/>
          <circle id="string" cx="100" cy="100" r="88" fill="none" stroke-width="10" stroke-linecap="round" transform="rotate(-90 100 100)" stroke-dasharray="552.9" stroke-dashoffset="0"/></svg>
          <div class="stnum tmnum" aria-live="polite"><em>${esc(ph.n)}</em><b id="tmbig">${ph.reps ? ph.reps : mmss(Math.ceil(left))}</b><small>${ph.reps ? T('rép.', 'reps') : esc(tmSer(ph))}</small></div></div>
        <button class="stpill" data-act="tm-add15" ${ph.reps ? 'disabled' : ''} aria-label="${T('Ajouter 15 secondes', 'Add 15 seconds')}">+15s</button>
      </div>
      <button class="stnextp" data-act="tm-next">${nx ? `<i class="tm-dot" style="background:${esc(nx.c || 'var(--accent)')}"></i>` : ''}<span>${nx ? T('Ensuite : ', 'Next: ') + esc(nx.n) + ' · ' + (nx.reps ? nx.reps + ' ' + T('rép.', 'reps') : mmss(nx.sec)) : T('Dernière étape', 'Last step')}</span>${ic('arrowr', 16)}</button>
      <div class="stmedia">
        <button class="stmb" data-act="tm-prev">${ic('skipb', 26)}<span>${T('Précédent', 'Previous')}</span></button>
        ${ph.reps ? `<button class="stbig tm-done" data-act="tm-done" aria-label="${T('Fait', 'Done')}">${ic('check', 30)}<span>${T('Fait', 'Done')}</span></button>`
          : `<button class="stbig" data-act="tm-pause" aria-label="${tmp.paused != null ? T('Reprendre', 'Resume') : 'Pause'}">${tmp.paused != null ? icf('play', 34) : icf('pause', 32)}</button>`}
        <button class="stmb" data-act="tm-next">${ic('skipf', 26)}<span>${T('Suivant', 'Next')}</span></button>
      </div>
    </div></div></div>`;
  }
  const big = $('#tmbig'), r = $('#tmpl #string'), rm = $('#tmrem');
  if (big && !ph.reps) big.textContent = mmss(Math.ceil(left));
  if (r) r.setAttribute('stroke-dashoffset', ph.reps ? '0' : String(552.9 * (1 - Math.min(1, left / Math.max(0.001, tmp.dur || ph.sec)))));
  if (rm) rm.textContent = tmRemTxt(remain);
}
function tmGoto(i) { tmp.i = i; tmp.end = Date.now() + (tmp.seq[i].reps ? 864e5 : tmp.seq[i].sec * 1000); tmp.dur = tmp.seq[i].sec; tmp.last = -1; if (tmp.paused != null) tmp.paused = tmp.seq[i].sec * 1000; tmSave(); tmDraw(true); }
/* Durée vraiment faite : sans les pauses ni le temps où l'appli était fermée ou endormie (même règle que stSec, lecteur-guide.js) */
const tmSec = () => Math.max(0, Math.round((Date.now() - tmp.t0 - (tmp.off || 0)) / 1000));
function tmTick() {
  if (tmp && !tmp.done) { const now = Date.now(), dt = now - (tmp.lt || now); tmp.lt = now; if (tmp.paused != null || dt > 120000) tmp.off = (tmp.off || 0) + dt; }
  if (!tmp || tmp.paused != null || tmp.seq[tmp.i].reps) return;
  const left = (tmp.end - Date.now()) / 1000, s = Math.ceil(left);
  if (s !== tmp.last && s <= 3 && s >= 1 && tmp.seq[tmp.i].sec > 3 && S.settings.sound !== false) { try { playSnd(false, actx.currentTime, false); } catch (e) {} }
  tmp.last = s;
  if (left <= 0) {
    if (tmp.i + 1 >= tmp.seq.length) { tmFinish(); return; }
    tmGoto(tmp.i + 1);
    const ph = tmp.seq[tmp.i];
    try { if (S.settings.sound !== false) playSnd(true, actx.currentTime, false); } catch (e) {}
    haptic(ph.sec > 3 ? [200, 80, 200] : 60);
    if ((ph.reps || ph.sec >= 10) && typeof notifOn === 'function' && notifOn()) notify(`⏱ ${ph.n} · ${ph.reps ? ph.reps + ' ' + T('rép.', 'reps') : mmss(ph.sec)}`, ph.r ? `${T('Tour', 'Round')} ${ph.r}/${ph.R}` : tmN(tmp.t));
    return;
  }
  tmDraw(false);
}
function tmFinish() {
  if (!$('#tmpl')) tmModal(); /* 12.185.0 : fini pendant que le lecteur était fermé : il se rouvre sur « Terminé » */
  stfLog(); const sec = tmSec(); clearInterval(tmp.int); tmp.done = true; tmSave(); tmWakeOff();
  try { if (S.settings.sound !== false) playSnd(true, actx.currentTime, false); } catch (e) {}
  haptic([300, 120, 300, 120, 500]);
  $('#tmpl').innerHTML = `<div class="stp art-none tmrun"><div class="stfinw" style="text-align:center"><div class="stfin">${ic('ccheck', 46)}</div><h2>${T('Terminé!', 'Done!')}</h2><p class="muted">${esc(tmN(tmp.t))} · ${mmss(sec)}</p>${sec >= 60 ? (() => { try { return FamVoice.fin('cd_end'); } catch (e) { return ''; } })() : ''}
    <button class="btn block" data-act="tm-go" data-id="${tmp.t.id}" style="margin-bottom:8px">${ic('refresh', 16)} ${T('Recommencer', 'Restart')}</button><button class="btn primary block" data-act="close">OK</button></div></div>`;
  confetti(true);
}
function tmText(t) { return `⏱ ${tmN(t)} (${mmss(tmTotal(t))})\n` + tmBlocks(t).map(b => `${b.reps} × [ ${b.steps.map(s => `${tmN(s)} ${s.mode === 'reps' ? s.reps + ' ' + T('rép.', 'reps') : mmss(s.sec)}`).join(' → ')} ]`).join('\n') + '\n— Runelift 💪'; }


