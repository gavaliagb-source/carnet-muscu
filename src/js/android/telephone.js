/* ===================== Téléphone Android : écran verrouillé, widget, nouvelles des amis appli fermée ===================== */
const LV = () => { try { return isNative() && window.Capacitor && Capacitor.Plugins && Capacitor.Plugins.RLLive || null; } catch (e) { return null; } };
function accRgb() { try { const c = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim(); const m = c.match(/^#([0-9a-f]{6})$/i); return m ? parseInt(m[1], 16) : 0x4d9bff; } catch (e) { return 0x4d9bff; } }
const accInt = () => accRgb() - 16777216; // couleur Android (opaque)
const onAccInt = () => { const v = accRgb(), l = (((v >> 16) & 255) * .299 + ((v >> 8) & 255) * .587 + (v & 255) * .114); return l > 150 ? 0x0d0f12 - 16777216 : -1; };
function liveCur() {
  const a = S.active; if (!a) return null;
  for (const e of a.exercises) { const i = e.sets.findIndex(x => !x.done); if (i < 0) continue; const ws = e.sets.filter(x => x.t !== 'W'); return {n: e.name, w: e.sets[i].t === 'W', k: e.sets.slice(0, i + 1).filter(x => x.t !== 'W').length, tot: ws.length}; }
  return null;
}
let lockLast = '', lockT = null, lockHold = 0;
function lockSync(alert) { // fin du repos : alerte tout de suite, puis on la laisse quelques secondes avant de la remplacer
  if (!LV()) return; clearTimeout(lockT);
  if (alert) { lockSync0(true); lockHold = Date.now() + 5000; return; }
  lockT = setTimeout(() => lockSync0(false), Math.max(150, lockHold - Date.now()));
}
function lockSync0(alert) {
  try {
    const a = S.active; let o;
    if (!a || S.settings.lockOn === false) o = {mode: 'off'};
    else {
      const c = liveCur(), wt = c ? `${c.n} · ${c.w ? T('échauffement', 'warm-up') : T('série', 'set') + ' ' + c.k + '/' + c.tot}` : T('Toutes les séries sont faites', 'All sets done');
      if (!alert && timerEnd > Date.now() + 400) o = {mode: 'rest', title: T('Repos', 'Rest') + ' · ' + a.routineName, text: c ? T('Ensuite : ', 'Next: ') + wt : '', end: timerEnd, start: +new Date(a.start), wtitle: a.routineName, wtext: wt, add: '+30 s', skip: T('Passer', 'Skip')};
      else o = {mode: 'work', title: (alert ? T('Repos terminé · ', 'Rest over · ') : '') + a.routineName, text: wt, start: +new Date(a.start), alert: !!alert};
      if (c) { o.done = T('Série faite', 'Set done'); o.doneOk = T('Série validée', 'Set logged'); } // bouton « Série faite » sur l'écran verrouillé
      o.color = accInt();
    }
    const j = JSON.stringify(o); if (j === lockLast) return; lockLast = j; LV().live(o).catch(() => {});
  } catch (e) {}
}
let wgLast = '', wgT = null;
function widgetSync(force) { if (!LV()) return; clearTimeout(wgT); wgT = setTimeout(() => widgetSync0(force), force ? 0 : 1500); }
function widgetSync0(force) {
  try {
    const now = new Date(), di = dayIdx(now), p = weekPlan()[di], done = S.history.some(h => dkey(h.date) === dkey(now)), st = streakWeeks(), a = S.active;
    let title, btn = T('Ouvrir', 'Open'), start = 'open';
    if (a) { title = a.routineName; btn = T('Reprendre', 'Resume'); }
    else if (done) title = T('Séance faite aujourd\'hui', 'Workout done today');
    else if (p && p.rest) title = T('Jour de repos', 'Rest day');
    else if (p && p.r && p.r.id && S.routines.some(r => r.id === p.r.id)) { title = p.r.name; btn = T('Commencer', 'Start'); start = p.r.id; }
    else title = T('Prêt à t\'entraîner?', 'Ready to train?');
    const sub = st > 0 ? T(`${st} semaine${st > 1 ? 's' : ''} de suite`, `${st} week${st > 1 ? 's' : ''} in a row`) : T('Commence ta série cette semaine', 'Start your streak this week');
    const o = {head: T('Runelift · aujourd\'hui', 'Runelift · today'), title, sub, btn, start, acc: accInt(), onAcc: onAccInt(), lang: isEN() ? 'en' : 'fr'};
    const j = JSON.stringify(o); if (j === wgLast && !force) return; wgLast = j; LV().widget(o).catch(() => {});
  } catch (e) {}
}
let bgLast = '';
async function bgSync() {
  const L = LV(); if (!L) return;
  try {
    let u = null; try { await fbReady(); u = firebase.auth().currentUser; } catch (e) {}
    const on = S.settings.bgNotif !== false && (!!FRS().fb || !!ptC() || !!ptP()) && !!u;
    if (!on) { if (bgLast !== 'off') { bgLast = 'off'; if (S.settings.bgNotif === false) waSync(false); L.bg({on: false}).catch(() => {}); } return; }
    const fr = (FRS().list || []).filter(f => fbIs(f.c)).map(f => [f.c.slice(3), String(f.n || '')]);
    /* bl : les personnes bloquées. L'appli Android ne montre jamais de notification venant d'elles (audit du 2026-12-25, S6). */
    const ra = raBrief(), o = {on: true, rt: u.refreshToken, key: FB_CFG.apiKey, pid: FB_CFG.projectId, uid: u.uid, fr, bl: BLK().map(x => x.u).slice(-200), lang: isEN() ? 'en' : 'fr', ...(ra ? {ra, rm: raRm()} : {}), ...(ptC() && !ptC().stop ? {pt: ptC().u} : {}), ...(ptP() ? {pc: 1} : {})};
    waSync(!!FRS().fb);
    const j = JSON.stringify(o); if (j === bgLast) return; bgLast = j; L.bg(o).catch(() => {});
  } catch (e) {}
}
function liveAct(a) { if (a === 'add30' && timerEnd > Date.now()) fakeAct('timer-add'); else if (a === 'skip' && timerEnd) fakeAct('timer-stop'); else if (a === 'done') liveDone(); }
function liveDone() { // « Série faite » depuis la notification : valide la prochaine série non cochée
  const A = S.active; if (!A) return; for (let ei = 0; ei < A.exercises.length; ei++) { const e = A.exercises[ei], si = e.sets.findIndex(x => !x.done); if (si < 0) continue; if (isCardio(e) || (isTimed(e) && (e.sets[si].r === '' || e.sets[si].r == null))) return; fakeAct('done', {e: ei, s: si}); return; }
}
function launchAct(v) {
  if (!v || !S.settings.onboarded) return;
  if (v === 'friends') { closeAll(); setRoot('friends'); render(); return; }
  if (v === 'mycoach' || v === 'clients') { closeAll(); setRoot('profile'); go(v); return; } /* avis de l'entraîneur ou d'un client, appli fermée */
  if (v === 'raid') { closeAll(); S.settings.gTab = 'raid'; setRoot(GAME() ? 'guild' : 'profile'); render(); if (GAME()) go('graid'); return; }
  if (S.active) { if (cur().v !== 'workout') openWorkout(); return; }
  if (v !== 'open' && S.routines.some(r => r.id === v)) startWorkout(v);
}
function phoneInit() {
  const L = LV(); if (!L || phoneInit.done) return; phoneInit.done = 1;
  L.addListener('live', d => liveAct(d && d.a));
  L.addListener('launch', () => L.launch().then(r => launchAct(r && r.start), () => {}));
  const chk = () => { L.pending().then(r => (r && r.items || []).forEach(x => liveAct(x.a)), () => {}); L.launch().then(r => launchAct(r && r.start), () => {}); };
  chk(); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { chk(); widgetSync(true); bgSync(); } else bgSync(); });
  /* Déconnexion : le jeton gardé par l'appli Android pour les nouvelles en arrière-plan part tout de suite (audit du 2026-12-25, S12). */
  setTimeout(() => { lockSync(); widgetSync(true); bgSync(); fbReady().then(() => firebase.auth().onAuthStateChanged(u => { if (!u) { waSync(false); bgSync(); } })).catch(() => {}); }, 2500);
}
function phoneBody() {
  if (!phoneSt && !phoneBody.wait) { phoneBody.wait = 1; LV().status().then(r => { phoneSt = r || {}; render(); }, () => { phoneSt = {}; }); }
  const st = phoneSt || {};
  return `${st.notif === false ? `<p class="small" style="color:var(--warm);margin:0 0 8px">⚠️ ${T('Les notifications de Runelift sont bloquées. Ouvre Paramètres Android → Applications → Runelift → Notifications.', 'Runelift notifications are blocked. Open Android Settings → Apps → Runelift → Notifications.')}</p>` : ''}
    <label class="row" style="margin-top:4px;color:var(--text);font-size:15px"><input type="checkbox" style="width:22px;height:22px" data-set="lockOn" ${S.settings.lockOn !== false ? 'checked' : ''}> ${T('Séance et repos sur l\'écran verrouillé', 'Workout and rest on the lock screen')}</label>
    <p class="muted small" style="margin:4px 0 0">${T('Compte à rebours du repos avec « +30 s » et « Passer », sans ouvrir l\'appli.', 'Rest countdown with “+30 s” and “Skip”, without opening the app.')}</p>
    <label class="row" style="margin-top:12px;color:var(--text);font-size:15px"><input type="checkbox" style="width:22px;height:22px" data-set="bgNotif" ${S.settings.bgNotif !== false ? 'checked' : ''}> ${T('Nouvelles de mes amis, même appli fermée', 'News from my friends, even with the app closed')}</label>
    <p class="muted small" style="margin:4px 0 0">${T('Séance terminée par un ami, demande d\'ami, défi, encouragement. Le téléphone vérifie environ toutes les 15 minutes.', 'A friend finished a workout, friend request, challenge, cheer. The phone checks about every 15 minutes.')}</p>
    <h3 style="margin:14px 0 4px">${T('Widget', 'Widget')}</h3>
    <p class="muted small" style="margin:0">${T('Appui long sur l\'écran d\'accueil → Widgets → Runelift : ta routine du jour, ta série de semaines et un bouton pour commencer.', 'Long-press your home screen → Widgets → Runelift: today\'s routine, your weekly streak and a start button.')}${st.widgets ? ' ✅ ' + T('Widget installé', 'Widget added') : ''}</p>`;
}
let phoneSt = null;

