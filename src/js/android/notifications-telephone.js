/* ===================== Notifications (cell + Galaxy Watch) ===================== */
const notifOn = () => S.settings.notif === true && 'Notification' in window && Notification.permission === 'granted';
function nextSetInfo() {
  const a = S.active; if (!a) return '';
  const i = curEx(); if (i < 0) return T('✅ Toutes les séries sont faites', '✅ All sets done');
  const e = a.exercises[i], si = e.sets.findIndex(s => !s.done), s = e.sets[si];
  const work = e.sets.filter(x => x.t !== 'W'), k = s.t === 'W' ? 0 : work.indexOf(s) + 1;
  const w = s.w === '' || s.w == null ? BWL() : `${dec1(+s.w)} ${U()}`, r = s.r || s.ph || '?';
  return `${e.name} · ${w} × ${r}${isTimed(e) ? ' s' : ''}` + (s.t === 'W' ? T(' (échauffement)', ' (warm-up)') : ` (${T('série', 'set')} ${k}/${work.length})`);
}
async function notify(title, body, opts = {}) {
  if (!notifOn()) return;
  try {
    const reg = await navigator.serviceWorker.ready;
    await reg.showNotification(title, {body, tag: 'carnet-rest', renotify: !opts.silent, silent: !!opts.silent, icon: 'icon-192.png', badge: 'icon-192.png',
      vibrate: opts.silent ? undefined : [300, 120, 300], timestamp: opts.ts || Date.now(), requireInteraction: false, data: {go: 'workout'}});
  } catch (e) { try { if (!opts.silent) new Notification(title, {body, tag: 'carnet-rest', icon: 'icon-192.png'}); } catch (x) {} }
}
/* La fin du repos est confiée au service worker : il envoie la notification à l'heure même si Chrome
   met la page en pause quand l'écran est éteint (c'est ce qui permet à la montre de la recevoir). */
function restSW(at) {
  try {
    const c = navigator.serviceWorker && navigator.serviceWorker.controller; if (!c) return false;
    if (!at) { c.postMessage({type: 'rest-cancel'}); return true; }
    if (!notifOn()) return false;
    c.postMessage({type: 'rest-at', at, title: T('✅ Repos terminé', '✅ Rest over'), body: T('À toi : ', 'Your turn: ') + nextSetInfo()});
    return true;
  } catch (e) { return false; }
}
async function clearNotif() { try { const reg = await navigator.serviceWorker.ready; (await reg.getNotifications({tag: 'carnet-rest'})).forEach(n => n.close()); } catch (e) {} }
async function askNotif() {
  if (!('Notification' in window)) { if (isIOS && !isStandalone()) { S.settings.iosHintOff = false; iosHint(); } else toast(T('Notifications non disponibles sur ce navigateur', 'Notifications not available in this browser')); return false; }
  let p = Notification.permission; if (p !== 'granted') p = await Notification.requestPermission();
  if (p !== 'granted') { toast(T('⚠️ Autorise les notifications pour Runelift dans les réglages du téléphone', '⚠️ Allow notifications for Runelift in your phone settings')); return false; }
  return true;
}
if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', e => { if (e.data && e.data.type === 'open-food' && cur().v !== 'food') { closeAll(); go('food', {d: dkey(new Date())}); } });
if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', e => { if (e.data && e.data.type === 'open-friends' && !S.active && cur().v !== 'friends') { closeAll(); setRoot('friends'); render(); } });
if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', e => { if (e.data && e.data.type === 'open-workout' && S.active && cur().v !== 'workout') { closeAll(); openWorkout(); } });
let timerFinT = null;
let bigT = null, timerTot = 0;
function timerBtns() {
  clearTimeout(timerFinT); $('#timer').classList.remove('fin');
  $('#tlab').textContent = timerSide ? T('Change de côté', 'Switch sides') : T('Repos', 'Rest');
  $('#tbtns').innerHTML = `<button data-act="timer-add">+30 s</button><button data-act="timer-stop">${T('Passer', 'Skip')}</button>`;
}
function timerDone() {
  clearInterval(timerInt); sched = []; restForget(); setTimeout(() => lockSync(true), 0);
  const swc = navigator.serviceWorker && navigator.serviceWorker.controller;
  const fT = timerSide ? T('Côté suivant', 'Other side') : T('✅ Repos terminé', '✅ Rest over'), fB = timerSide ? T('À ton autre côté', 'On to your other side') : T('À toi : ', 'Your turn: ') + nextSetInfo();
  if (swc && notifOn()) swc.postMessage({type: 'rest-fire', at: timerEnd, title: fT, body: fB});
  else notify(fT, fB);
  const el = $('#timer'); el.classList.add('show', 'fin'); setTimeout(bigTimerSync, 0);
  $('#tlab').textContent = timerSide ? T('Côté suivant', 'Other side') : T('✅ Repos terminé', '✅ Rest over'); $('#tval').textContent = '';
  const onWo = cur().v === 'workout';
  $('#tbtns').innerHTML = (onWo ? '' : `<button data-act="timer-go">↩ ${T('Retour à la séance', 'Back to workout')}</button>`) + `<button data-act="timer-stop">OK</button>`;
  haptic([300, 150, 300]);
  clearTimeout(timerFinT); timerFinT = setTimeout(() => { el.classList.remove('show', 'fin'); bigTimerClose(); }, 20000);
}
/* 12.205.0 : exercice fait un côté à la fois (split squat, fentes, un bras…) : la série se coche en deux (G puis D), court repos entre les côtés.
   S.uni[exerciseKey] = {on: 0|1, r: secondes} ; sans réglage, reconnu par le nom. */
const UNI_RE = /bulgar|split.?squat|fente|lunge|un bras|une jambe|unilat|single.?(arm|leg)|one.?(arm|leg)|step.?up|pistol|concentration|cossack/i;
function uniPref(name) { return exercisePreference(S.uni, name) || {}; }
function uniOn(e) { if (!e || isTimed(e) || isCardio(e)) return false; const p = uniPref(e.name); if (p.on != null) return !!p.on; const L = libEntry(e.name); return UNI_RE.test(e.name + ' ' + ((L && L.name) || '')); }
function uniRest(name) { const r = uniPref(name).r; return r == null ? 30 : +r; }
function uniSet(name, k, v) { S.uni = S.uni || {}; const key = exerciseKey(name); S.uni[key] = {...(S.uni[key] || {}), [k]: v}; save(); }
let timerSide = false;
function startTimer(sec, side) {
  timerSide = !!side;
  timerEnd = Date.now() + sec * 1000; timerTot = sec; restSave(); wearPush(); lockSync();
  timerBtns();
  if (notifOn() && S.settings.notifStart !== false) { const t = new Date(timerEnd); notify(T(`⏱ Repos ${fmtRest(Math.round(sec))} — fin à ${t.getHours()}:${pad2(t.getMinutes())}`, `⏱ Rest ${fmtRest(Math.round(sec))} — ends at ${t.getHours()}:${pad2(t.getMinutes())}`), T('Ensuite : ', 'Next: ') + nextSetInfo(), {silent: true, ts: timerEnd}); }
  $('#timer').classList.add('show'); try { compRestPaint(); } catch (e) {}
  scheduleBeeps(sec); restSW(timerEnd);
  clearInterval(timerInt); tickTimer(); timerInt = setInterval(tickTimer, 250);
  if (focusOn && S.active && cur().v === 'workout') setTimeout(render, 0);
  else setTimeout(foldPaint, 0);
}
/* Les bips sont programmés d'avance dans le moteur audio du téléphone : ils sonnent à l'heure même si l'écran
   est éteint et que l'appli est en pause. Un son inaudible garde le moteur audio actif pendant le repos. */
let sched = [];
function cancelBeeps() { sched.forEach(n => { try { n.stop(); } catch (e) {} try { n.disconnect(); } catch (e) {} }); sched = []; }
function schedTone(freq, at, dur, vol, wave) {
  const o = actx.createOscillator(), g = actx.createGain();
  o.type = wave || 'sine'; o.frequency.value = freq; vol = Math.max(0.0002, vol);
  g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(vol, at + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  o.connect(g); g.connect(actx.destination); o.start(at); o.stop(at + dur + 0.05); sched.push(o);
}
function scheduleBeeps(sec) {
  cancelBeeps();
  if (S.settings.sound === false) return;
  ensureAudio(); if (!actx) return;
  try {
    const t0 = actx.currentTime;
    const keep = actx.createOscillator(), kg = actx.createGain();
    keep.frequency.value = 30; kg.gain.value = 0.0005;
    keep.connect(kg); kg.connect(actx.destination); keep.start(t0); keep.stop(t0 + sec + 1.5); sched.push(keep);
    [3, 2, 1].forEach(k => { if (sec - k > 0.3) playSnd(false, t0 + sec - k, true); });
    playSnd(true, t0 + sec, true);
  } catch (e) {}
}
function tickTimer() {
  const left = restLeft();
  $('#tval').textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
  const ftv = $('#ftv'); if (ftv) ftv.textContent = $('#tval').textContent;
  const fdv = $('#fdv'); if (fdv) fdv.textContent = $('#tval').textContent;
  bigTimerSync();
  if (left <= 0) timerDone();
}
function stopTimer() { timerEnd = 0; wearPush(); lockSync(); restForget(); bigTimerClose(); clearInterval(timerInt); cancelBeeps(); restSW(0); clearNotif(); clearTimeout(timerFinT); $('#timer').classList.remove('show', 'fin'); if (focusOn && S.active && cur().v === 'workout') setTimeout(render, 0); else setTimeout(foldPaint, 0); }

