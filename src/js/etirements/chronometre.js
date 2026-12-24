/* ===================== Chronomètre ===================== */
let chr = S.syncChrono || (() => { try { return JSON.parse(localStorage.getItem('carnet-muscu-chrono') || 'null'); } catch (e) { return null; } })() || {acc: 0, start: null, laps: []};
let chrInt = null;
const chrSave = () => {
  saveSessionState('syncChrono', chr);
  try { localStorage.removeItem('carnet-muscu-chrono'); } catch (e) {}
};
const chrNow = () => chr.acc + (chr.start ? Date.now() - chr.start : 0);
function chrFmt(ms, cs = true) { const t = Math.floor(ms / 10), c = t % 100, s = Math.floor(t / 100) % 60, m = Math.floor(t / 6000) % 60, hh = Math.floor(t / 360000);
  return (hh ? hh + ':' + pad2(m) : pad2(m)) + ':' + pad2(s) + (cs ? '<small>.' + pad2(c) + '</small>' : ''); }
function chrCard() {
  const on = chr.start || chr.acc;
  return `<div class="card sh-card tm-chcard"><span class="tm-chi">${ic('timer', 22)}</span><span class="sh-rn" style="flex:1"><b>${T('Chronomètre', 'Stopwatch')}</b><span class="sh-sub" id="chrmini">${on ? (chr.start ? '▶ ' : '⏸ ') + chrFmt(chrNow(), false) + (chr.laps.length ? ` · ${chr.laps.length} ${T('tours', 'laps')}` : '') : T('Chronomètre avec des tours', 'Time anything, with laps')}</span></span>
    <button class="sh-round" data-act="chr-open" aria-label="${on ? T('Ouvrir le chronomètre', 'Open the stopwatch') : T('Démarrer le chronomètre', 'Start the stopwatch')}">${ic('play', 20)}</button></div>`;
}
function chrTog() { if (chr.start) { chr.acc += Date.now() - chr.start; chr.start = null; tmWakeOff(); } else { chr.start = Date.now(); tmWakeOn(); } chrSave(); chrDraw(true); if (!$('#chrplayer') && cur().v === 'timers') render(); }
function chrOpen(autostart) {
  if (autostart && !chr.start && !chr.acc) { chr.start = Date.now(); chrSave(); }
  modal(`<div id="chrbox"></div>`, {id: 'chrplayer', onclose: () => { clearInterval(chrInt); chrInt = null; tmWakeOff(); if (cur().v === 'timers') render(); }});
  if (chr.start) tmWakeOn();
  chrDraw(true); clearInterval(chrInt); chrInt = setInterval(() => chrDraw(false), 47);
}
/* Cadran discret : 60 graduations, chiffres toutes les 5 s, arc des secondes de la minute en cours */
function chrDial() {
  let g = '';
  for (let i = 0; i < 60; i++) { const a = i * 6 * Math.PI / 180, r1 = i % 5 ? 90 : 86, x1 = 100 + r1 * Math.sin(a), y1 = 100 - r1 * Math.cos(a), x2 = 100 + 95 * Math.sin(a), y2 = 100 - 95 * Math.cos(a); g += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" class="${i % 5 ? 'chtk' : 'chtk b'}"/>`; }
  for (let i = 0; i < 60; i += 5) { const a = i * 6 * Math.PI / 180; g += `<text x="${(100 + 74 * Math.sin(a)).toFixed(1)}" y="${(100 - 74 * Math.cos(a) + 3.5).toFixed(1)}" class="sw-tx">${pad2(i)}</text>`; }
  return g;
}
const chrDiff = ms => `${ms < 0 ? '−' : '+'}${chrFmt(Math.abs(ms))}`;
function chrDraw(full) {
  const box = $('#chrbox'); if (!box) { clearInterval(chrInt); return; }
  const t = chrNow(), run = !!chr.start, laps = chr.laps;
  if (full) {
    const best = laps.length > 1 ? Math.min(...laps.map(l => l.d)) : -1, worst = laps.length > 1 ? Math.max(...laps.map(l => l.d)) : -1;
    box.innerHTML = `<div class="stp chrun" data-noswipe>
      <div class="stbar"><div class="stbl"><button class="stcb" data-act="close" aria-label="${T('Retour (le chronomètre continue)', 'Back (the stopwatch keeps going)')}">${ic('back', 20)}</button></div>
        <div class="stbc"><span><b>${T('Chronomètre', 'Stopwatch')}</b></span></div><div class="stbr"></div></div>
      <div class="stmain chmain">
        <div class="chdial"><svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="96" class="chface"/>${chrDial()}<circle id="charc" cx="100" cy="100" r="99" fill="none" stroke-width="3" stroke-linecap="round" transform="rotate(-90 100 100)" stroke-dasharray="622" stroke-dashoffset="622"/></svg>
          <div class="chread"><b class="sw-big" id="chrbig">${chrFmt(t)}</b><span class="chlap" id="chrlap">${laps.length ? T('Tour ', 'Lap ') + (laps.length + 1) + ' · ' + chrFmt(t - laps[laps.length - 1].t) : ''}</span></div></div>
        <div class="sw-pane">
          <div class="stmedia chctl">
            <button class="stmb" data-act="chr-lap" ${run ? '' : 'disabled'} aria-label="${T('Tour', 'Lap')}"><i class="chcb">${PI.flag}</i><span>${T('Tour', 'Lap')}</span></button>
            <button class="stbig" data-act="chr-toggle" aria-label="${run ? 'Pause' : T('Démarrer', 'Start')}">${run ? icf('pause', 32) : icf('play', 34)}</button>
            <button class="stmb" data-act="chr-reset" ${t ? '' : 'disabled'} aria-label="${T('Réinitialiser', 'Reset')}"><i class="chcb">${ic('refresh', 22)}</i><span>${T('Réinitialiser', 'Reset')}</span></button>
          </div>
          <div class="chlaps2">${laps.length ? laps.map((l, i) => ({l, i})).reverse().map(({l, i}) => { const df = i ? l.d - laps[i - 1].d : null; return `<div class="sw-lap${l.d === best ? ' best' : l.d === worst ? ' worst' : ''}"><span>${T('Tour', 'Lap')} ${i + 1}</span><b>${chrFmt(l.d)}</b><em class="${df == null ? '' : df > 0 ? 'up' : 'down'}">${df == null ? '' : chrDiff(df)}</em></div>`; }).join('') : `<p class="muted small chempty">${T('Touche « Tour » pendant que le chronomètre tourne pour noter un tour.', 'Tap “Lap” while the stopwatch runs to record a lap.')}</p>`}</div>
        </div>
      </div></div>`;
  }
  const big = $('#chrbig'); if (big) big.innerHTML = chrFmt(t);
  const lp = $('#chrlap'); if (lp && laps.length) lp.innerHTML = T('Tour ', 'Lap ') + (laps.length + 1) + ' · ' + chrFmt(t - laps[laps.length - 1].t);
  const arc = $('#charc'); if (arc) arc.setAttribute('stroke-dashoffset', String(622 * (1 - (t % 60000) / 60000)));
}
setInterval(() => { const m = $('#chrmini'); if (m && chr.start) m.innerHTML = '▶ ' + chrFmt(chrNow(), false) + (chr.laps.length ? ` · ${chr.laps.length} ${T('tours', 'laps')}` : ''); }, 1000);


