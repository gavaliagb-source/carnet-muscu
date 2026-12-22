/* ---------- Chrono plein écran : lisible de loin ---------- */
function bigTimerOpen() {
  if (document.getElementById('fstimer')) return;
  const o = document.createElement('div'); o.id = 'fstimer';
  const visible = restCompanionOn(), ck = visible && compRest();
  o.classList.toggle('minimal', !visible);
  o.innerHTML = `<div class="btprog"><b id="btp"></b></div>${ck ? `<div class="btcomp"><img src="${ck.img}" alt="${esc(ck.name)}"><span id="btcq">${esc(T(...compLineNow()))}</span></div>` : ''}<div class="btlab">${T('REPOS', 'REST')}</div><div id="btv">${$('#tval') ? $('#tval').textContent : '0:00'}</div>
    <div class="btbtns"><button data-act="timer-sub">−15 s</button><button data-act="timer-add">+30 s</button><button data-act="timer-stop">${T('Passer', 'Skip')}</button></div>
    <div class="bthint">${T('Touche l’écran pour fermer', 'Tap the screen to close')}</div>`;
  o.addEventListener('click', ev => { if (ev.target.closest('button')) return; bigTimerClose(); });
  document.body.appendChild(o); bigTimerSync();
  if (ck) try { const q = document.getElementById('btcq'); if (q) FamVoice.typeIn(q, q.textContent, ck.sp); } catch (e) {} /* 12.208.0 : la phrase du repos s'écrit avec sa voix */
  // pas de vrai « plein écran » du navigateur : il affiche un message par-dessus. Le minuteur couvre déjà tout l'écran.
  focusWakeSet(true);
}
function bigTimerClose() {
  const o = document.getElementById('fstimer'); if (!o) return; o.remove();
  try { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); } catch (e) {}
  if (!focusOn) focusWakeSet(false);
}
function bigTimerSync() {
  const o = document.getElementById('fstimer'); if (!o) return;
  const t = $('#timer'), fin = t && t.classList.contains('fin'), on = t && t.classList.contains('show');
  o.classList.toggle('fin', !!fin);
  const v = document.getElementById('btv'); if (v) v.textContent = fin ? T('GO!', 'GO!') : on ? $('#tval').textContent : '0:00';
  const pb = document.getElementById('btp'); if (pb) { const left = Math.max(0, (timerEnd - Date.now()) / 1000); pb.style.width = (fin ? 0 : Math.min(100, left / Math.max(1, timerTot) * 100)) + '%'; }
  const l = o.querySelector('.btlab'); if (l) l.textContent = fin ? T('C\'EST REPARTI', 'BACK TO WORK') : T('REPOS', 'REST');
}
