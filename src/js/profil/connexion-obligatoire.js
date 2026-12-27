/* ===================== Connexion obligatoire =====================
   Personne n'a à se demander s'il est connecté : si la connexion Google est coupée (ou n'a jamais été faite),
   une page s'ouvre toute seule avec un seul bouton. Jamais pendant une séance. */
const G_SVG = '<svg width="20" height="20" viewBox="0 0 48 48"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.7 13.3l7.9 6.2C12.5 13.6 17.8 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.7 6c4.5-4.2 6.9-10.3 6.9-17.7z"/><path fill="#FBBC05" d="M10.5 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.2C1 16.5 0 20.1 0 24s1 7.5 2.7 10.7l7.8-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.7-6c-2.2 1.5-5 2.3-8.2 2.3-6.2 0-11.5-4.1-13.4-9.8l-7.9 6.1C6.6 42.6 14.6 48 24 48z"/></svg>';
let agLater = 0, agBusy = false;
async function authGate() {
  try {
    if (!S.settings.onboarded || obSt || document.getElementById('ob') || document.getElementById('authgate') || S.active || modals.length || !navigator.onLine || Date.now() < agLater) return;
    let u = null; try { await fbReady(); u = firebase.auth().currentUser || await natSilent(true); } catch (e) { return; } // Google injoignable : on ne peut pas savoir, on ne dérange pas
    if (u || document.getElementById('authgate') || S.active || modals.length) return;
    const g = document.createElement('div'); g.id = 'authgate'; g.className = 'ob'; g.style.zIndex = 60;
    g.innerHTML = `<div class="ob-logo" style="margin-top:14vh"><img src="icon-192.png" alt=""></div><h1 class="ob-h1 center">${T('Connexion requise', 'Sign-in required')}</h1>
      <p class="muted center" style="margin:8px 0 0">${T('Tu n\'es pas connecté à ton compte Google. Tant que tu ne l\'es pas, tes séances ne sont pas sauvegardées en ligne et tes amis ne voient pas ton activité.', 'You are not signed in to your Google account. Until you are, your workouts aren’t backed up online and your friends can’t see your activity.')}</p>
      <div class="ob-feats"><div><span>${ic('cloud', 16)}</span>${T('Sauvegarde automatique de tes séances', 'Automatic backup of your workouts')}</div><div><span>${ic('users', 16)}</span>${T('Tes amis et ta Guilde', 'Your friends and your Guild')}</div></div>
      <div class="ob-bot"><button id="ag_btn" class="ob-gbtn" data-act="ag-login">${signLab(T('Se reconnecter avec Google', 'Sign in with Google'), T('Se reconnecter', 'Sign in'))}</button>
      <p id="ag_err" class="small center" style="color:var(--bad,#ff6b6b);margin:4px 0 0;min-height:1em"></p>
      <button class="ob-ghost" data-act="ag-later">${T('Plus tard', 'Later')}</button></div>`;
    document.body.appendChild(g);
  } catch (e) {}
}
async function agLogin() {
  if (agBusy) return; agBusy = true; const b = document.getElementById('ag_btn'), er = document.getElementById('ag_err'); if (b) b.disabled = true; if (er) er.textContent = '';
  try {
    const u = await fbSignIn(true, true); if (!u) throw new Error(T('Connexion impossible', 'Could not sign in'));
    const fr = FRS(), known = fr.fbPtr || '';
    if (known && known !== 'fb:' + u.uid) { try { await firebase.auth().signOut(); } catch (e) {} throw new Error(T('Ce n\'est pas le compte Google que tu utilises dans Runelift. Choisis le même compte.', 'This is not the Google account you use in Runelift. Pick the same account.')); }
    const g = document.getElementById('authgate'); if (g) g.remove();
    if (known) { fbWatch(); raNoticeObserve(); fbAllowSync(); if (fr.on) frQueue(true); if (cbOn()) cbPush(false); }
    else { // première connexion de ce téléphone : on récupère le carnet du compte s'il existe, sinon on branche tout
      let m = null; try { m = await cbMeta(u.uid); } catch (e) {}
      if (m && (m.sess || m.rout) && await askConfirm(T(`Un carnet existe déjà sur ce compte (${m.sess || 0} séances, ${m.rout || 0} routines). Le récupérer sur ce téléphone?\n\nOK = récupérer · Annuler = garder ce téléphone`, `A log already exists on this account (${m.sess || 0} workouts, ${m.rout || 0} routines). Restore it on this phone?\n\nOK = restore · Cancel = keep this phone`))) { try { await cbRestore(false); } catch (e) {} }
      await obCloudOn(u, null);
    }
    toast(T('✅ Connecté', '✅ Signed in')); render();
  } catch (e) { if (e && e.code !== 'auth/popup-closed-by-user' && e.code !== 'auth/cancelled-popup-request' && er) er.textContent = String(e.message || e).slice(0, 200); }
  agBusy = false; if (b) b.disabled = false;
}
setTimeout(authGate, 3500);
setInterval(authGate, 45000);
window.addEventListener('online', () => setTimeout(authGate, 1500));
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') setTimeout(authGate, 1500); });
function obFinish(go2) { /* go2 : 'wo' = première séance tout de suite, 'village' = le Village, sinon la page Jour */
  if (obSt && obSt.mode === 'demo') { obClose(); closeAll(); setRoot('train'); render(); window.scrollTo(0, 0); toast(T('Fin de l\'aperçu : rien n\'a été changé', 'End of preview: nothing was changed')); setTimeout(() => { if (!tourSt && !modals.length) tourStart('main'); }, 700); return; } // comme un vrai nouveau : la visite « Les bases » suit
  const u = obSt && obSt.u, mode = obSt && obSt.mode, obSt0h = obSt && obSt.d.h, dg = document.getElementById('ob_diag'); obApply(); S.settings.onboarded = true; if (dg && mode === 'new') diagAnswer(dg.checked); /* rapports d'erreur et statistiques : la réponse donnée sur le dernier écran */ if (mode !== 'edit') cguOk(); /* « En continuant, tu acceptes… » (écran d'accueil) : version et date gardées, audit du 2026-12-25 */
  if (mode === 'new') { S.settings.tourPending = true;
    const seed = new Set(obSt.seedIds || []); if (seed.size) { S.routines = S.routines.filter(r => !seed.has(r.id)); if (S.schedule) S.schedule = S.schedule.map(x => seed.has(x) ? '' : x); }
    if (!obSt.d.prog && !obSt.steps.includes('prog') && !S.history.length) { obSt.d.start = 'pre'; obSt.d.prog = obProgs(obSt.d)[0].k; } // 9.194 : programme conseillé installé sans étape de plus
    if ((obSt.d.start || 'pre') === 'pre' && obSt.d.prog) { const r = progInstall(obSt.d.prog); if (r) S.schedule = obSched(r.rs, +S.settings.goal || 4); }
    if (obSt.d.start === 'imp' && obSt.imp && obSt.d.h2r !== false) h2rAuto(T('Mes routines', 'My routines')); }
  save(); obClose(); applyTheme(); render(); if (mode !== 'edit') setTimeout(() => { try { hlthNote(); } catch (e) {} }, 500);
  if (mode === 'edit') { toast(T('✅ Profil mis à jour', '✅ Profile updated')); if (frOn()) frQueue(false); return; }
  /* plus de bulle « Bienvenue » ici : « Tout est prêt » vient de le dire, et elle cachait l'onglet Muscu ou le compteur de séries (audit des 9 lois, 27 déc. 2026) */
  if (u) obCloudOn(u, obSt0h);
  if (go2 === 'wo') { const id = (S.schedule || []).map(x => x).find(x => x && x !== 'rest' && S.routines.some(r => r.id === x)); if (id) { startWorkout(id); return; } }
  if (go2 === 'village' && GAME()) { setRoot('village'); return; }
  setTimeout(checkImport, 250); setTimeout(maybeTourMain, 700);
}
/* Strength level : 1RM estimé / poids du corps (repères généraux) */
function needsKcal() {
  const st = S.settings, age = ageOf(), lastW = S.body.some(b => b.w != null); if (!st.ht || !age || !lastW || !['m', 'f'].includes(st.sex)) return null;
  const kg = bodyKg(), bmr = 10 * kg + 6.25 * st.ht - 5 * age + (st.sex === 'm' ? 5 : -161);
  const days = +st.goal || 3, tdee = bmr * (days <= 2 ? 1.375 : days <= 4 ? 1.55 : 1.725);
  let adj = ({muscle: 250, force: 150, fat: -400})[st.obj] || 0; if (adj < 0 && nFragile(+age, kg, +st.ht / 100)) adj = 0; /* jamais de déficit pour une personne mineure ou un poids déjà bas (plan-nutrition.js) */
  return {tdee: Math.round(tdee / 10) * 10, target: Math.round((tdee + adj) / 10) * 10, prot: Math.round(kg * (st.obj === 'fat' ? 2 : 1.8))};
}
function meCard() {
  const st = S.settings, age = ageOf(), lw = S.body.filter(b => b.w != null).sort((a, b) => a.d.localeCompare(b.d)).pop();
  if (!st.sex && !age && !st.ht) return `<div class="card"><h3>🧍 ${T('Toi', 'You')}</h3><p class="muted small" style="margin:6px 0">${T('Ajoute ton sexe, ton âge et ta taille pour voir ton IMC et tes besoins en calories.', 'Add your sex, age and height to see your BMI and calorie needs.')}</p><button class="btn primary sm" data-act="ob-edit">${T('Compléter', 'Complete')}</button></div>`;
  const kg = bodyKg(), bmi = st.ht && lw ? kg / Math.pow(st.ht / 100, 2) : null, nk = needsKcal(), g = OB_GOALS().find(x => x[0] === st.obj);
  const htTxt = st.ht ? (U() === 'kg' ? Math.round(st.ht) + ' cm' : (() => { let f = Math.floor(st.ht / 30.48), i = Math.round((st.ht / 2.54) % 12); if (i === 12) { f++; i = 0; } return `${f}'${i}"`; })()) : '—';
  return `<div class="card"><div class="row between"><h3 style="margin:0">🧍 ${T('Toi', 'You')}</h3><button class="btn sm" data-act="ob-edit">${T('Modifier', 'Edit')}</button></div>
    <div class="row" style="margin:10px 0 4px;align-items:stretch">
      <div class="stat"><span class="muted small">${T('Âge', 'Age')}</span><b>${age || '—'}</b></div><div class="stat"><span class="muted small">${T('Taille', 'Height')}</span><b>${htTxt}</b></div>
      <div class="stat"><span class="muted small">${T('IMC', 'BMI')}</span><b>${bmi ? dec1(bmi) : '—'}</b></div></div>
    ${(() => { const nx = expNext(); return `<p class="small" style="margin:8px 0 0">🎓 ${T('Niveau', 'Level')}${CLN()} <b>${EXP_NAME(expLv())}</b>${nx ? ` <span class="muted">· ${T('prochain', 'next')}${CLN()} ${EXP_NAME(nx.k)} (${nx.dn}/${nx.n} ${T('séances', 'workouts')}, ${nx.dmo}/${nx.mo} ${T('mois', 'months')})</span>` : ''}</p>`; })()}
    ${g ? `<p class="small" style="margin:8px 0 0">${g[1]} ${T('Objectif', 'Goal')}${CLN()} <b>${g[2]}</b> · ${+st.goal || '—'} ${T('séances/sem.', 'workouts/wk')}</p>` : ''}

  </div>`;
}
/* Après l'accueil : proposer la sauvegarde Google en un toucher (la visite guidée suit) */
function maybeTourMain() {
  const t = S.settings.tour || {};
  if (!S.settings.tourPending || t.main || tourSt || modals.length || cur().v !== 'train' || Date.now() - (window._wlGd || 0) < 15000) return;
  S.settings.tourPending = false; saveLocal(); tourStart('main');
}
if (!S.settings.onboarded) openOnboard('new');
else if (isIOS && !isStandalone() && !S.settings.iosHintOff) setTimeout(() => { if (!modals.length && !$('#ob') && !$('#tour')) iosHint(); }, 1200);
if (S.settings.onboarded) setTimeout(() => { if (!S.settings.sex && !S.settings.obAsk && !S.active && !modals.length && !$('#ob') && !$('#tour') && S.history.length) { S.settings.obAsk = true; saveLocal(); modal(`<div style="text-align:center"><div style="font-size:46px">🧍</div><h2 style="margin:4px 0">${T('Nouveau : ton profil', 'New: your profile')}</h2></div><p class="small">${T('Ajoute ton sexe, ton âge, ta taille et ton objectif pour voir ton IMC et tes <b>besoins en calories</b>. Ça reste privé : tes amis ne le voient pas.', 'Add your sex, age, height and goal to see your BMI and <b>calorie needs</b>. It stays private.')}</p><button class="btn primary block" data-act="ob-edit">${T('Compléter (30 secondes)', 'Complete (30 seconds)')}</button><button class="btn block" data-act="close" style="margin-top:8px">${T('Plus tard', 'Later')}</button>`); } }, 3500);
checkNews();
if (S.settings.onboarded) setTimeout(checkImport, 450);
setTimeout(restResume, 200);
/* Chrono d'une série, minuteur d'intervalles et routine d'étirements : gardés sur le téléphone pour reprendre après un rafraîchissement. */
function runSave() {
  try {
    const o = {ts: Date.now()};
    if (sw && S.active) o.sw = {ei: sw.ei, si: sw.si, t0: sw.t0};
    if (tmp && !tmp.done) o.tm = {id: tmp.t.id, i: tmp.i, end: tmp.end, paused: tmp.paused, t0: tmp.t0};
    if (stp && !stp.done) stSave(); // les étirements ont leur propre sauvegarde (rn_st)
    if (o.sw || o.tm || o.st) localStorage.setItem('rn_run', JSON.stringify(o)); else if (localStorage.getItem('rn_run')) localStorage.removeItem('rn_run');
  } catch (e) {}
}
function runResume() {
  let o = null; try { o = JSON.parse(localStorage.getItem('rn_run') || 'null'); } catch (e) {}
  try {
    if (o && Date.now() - o.ts < 15 * 60e3) {
      if (o.sw && S.active && !S.active.setStopwatch) {
        const e = S.active.exercises[o.sw.ei], st = e && e.sets[o.sw.si];
        if (st && !st.done) { S.active.setStopwatch = o.sw; save(); }
      }
      if (o.tm && S.syncInterval === undefined && !$('.modal.show')) { startTimerRun(o.tm.id); if (tmp && tmp.seq[o.tm.i]) { tmp.i = o.tm.i; tmp.t0 = o.tm.t0; tmp.last = -1; if (o.tm.paused != null) tmp.paused = o.tm.paused; else tmp.end = Math.max(o.tm.end, Date.now() + 1000); tmSave(); tmDraw(true); } }
      // (étirements : repris par stRestore)
    }
  } catch (e) {}
  if (S.active?.setStopwatch) { sw = S.active.setStopwatch; render(); }
  setInterval(runSave, 1500); addEventListener('pagehide', runSave);
}
setTimeout(runResume, 350);
setTimeout(wearInit, 600);
setTimeout(phoneInit, 700);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && hcOn()) hcStepsFill().then(n => { if (n) { render(); toast(T('👣 Distance du tapis corrigée avec les pas de ta montre', '👣 Treadmill distance corrected with your watch steps')); } }); });
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && hcOn()) hcHrFill().then(n => { if (n) { render(); toast(T('❤️ Fréquence cardiaque ajoutée à ta séance', '❤️ Heart rate added to your workout')); } }); });
setTimeout(() => { if (hcOn()) hcHrFill().then(n => { if (n) render(); }).then(() => hcStepsFill()).then(n => { if (n) render(); }); if (hcOn() && Date.now() - (+S.settings.hcW || 0) > 6 * 3600e3) hcWeights().then(n => { if (n) { render(); toast(T(`❤️ ${n} poids reçu${n > 1 ? 's' : ''} de Health Connect`, `❤️ ${n} weight${n > 1 ? 's' : ''} received from Health Connect`)); } }); }, 3000);
window.addEventListener('hashchange', checkImport);
setTimeout(checkFriendLink, 600); window.addEventListener('hashchange', checkFriendLink);
setTimeout(() => frLoad(), 2500);
setTimeout(() => { try { const fr = FRS(); if (frOn() && fr.fb && fr.pubName !== (S.settings.name || '').trim()) frQueue(false); } catch (e) {} }, 4000); // nom changé (ou ancienne version) : republier la carte document.addEventListener('visibilitychange', () => { if (!document.hidden) frLoad(); });
{ const bad = brokenImports(); if (bad.length) modal(`<h2>🛠️ Dates de séances à réparer</h2>
  <p>J'ai trouvé <b>${bad.length} séances importées de Hevy</b> qui ont toutes reçu la même date à cause d'un bug de l'import (les mois en français comme « août » ou « juil. » n'étaient pas reconnus). C'est corrigé.</p>
  <p class="muted small">Pour les récupérer avec les bonnes dates : supprime-les, puis réimporte ton fichier CSV de Hevy (Hevy → Profil → Réglages → Exporter les données). Les séances déjà correctes ne seront pas dupliquées.</p>
  <button class="btn primary block" data-act="fix-import">Supprimer et réimporter le CSV</button>
  <button class="btn block" data-act="close" style="margin-top:8px">Plus tard</button>`); }
{ const q = new URLSearchParams(location.search).get('go');
  if (q) {
    try { history.replaceState(null, '', location.pathname); } catch (e) {}
    if (q === 'workout' && S.active) openWorkout();
    if (q === 'today') { if (S.active) openWorkout(); else { const r = schedR(dayIdx(new Date())); if (r) startWorkout(r.id); else toast(T('Rien de prévu aujourd\'hui dans ton horaire', 'Nothing planned today in your schedule')); } }
    else if (q === 'empty') startEmpty();
    else if (q === 'food') go('food', {d: dkey(new Date())});
    else if (q === 'day') { setRoot('day'); } /* 12.139.0 : notification du coach */
    else if (q === 'friends') { closeAll(); setRoot('friends'); render(); } /* notification d'un ami (sw.js) */
    else if (q === 'profile') { setRoot('profile'); render(); }
    else if (q === 'medals' || q === 'guild') { S.settings.gTab = q === 'guild' ? 'raid' : 'coll'; setRoot(GAME() ? 'guild' : 'profile'); render(); if (!GAME()) go('medals'); else if (q === 'guild') go('graid'); }
    else if (q === 'quest') { setRoot(GAME() ? 'guild' : 'train'); render(); if (GAME()) go('gquests'); }
  } }
if (cloudOn()) setTimeout(() => cloudPush(), 4000);
setTimeout(remindSync, 3000); setTimeout(() => xsRetry(), 25000); setTimeout(() => mdrLoad(), 8000); try { exmLoad(); } catch (e) {}
setTimeout(finResume, 1200);
if (loadErr) setTimeout(() => { console.warn('carnet illisible', loadErr);
  modal(`<h2>${T('Ton carnet n’a pas pu s’ouvrir', 'Couldn’t open your log')}</h2><p>${T('Rien n’est perdu : tes données sont gardées de côté sur ce téléphone et reviendront automatiquement avec la prochaine mise à jour. Tu peux aussi remettre ta sauvegarde en ligne.', 'Nothing is lost: your data is set aside on this phone and will come back automatically with the next update. You can also restore your online backup.')}</p>
    <button class="btn primary block" data-act="cb-restore">${T('Restaurer ma sauvegarde', 'Restore my backup')}</button><button class="btn block" data-act="close" style="margin-top:8px">${T('Plus tard', 'Later')}</button>`); }, 1500);
try { (S.chests || []).forEach(c => { if (c && !c.open && c.gold == null) c.gold = GOLD_CH[Math.max(0, Math.min(3, c.rar | 0))]; }); } catch (e) {}
try { parGrant(false); } catch (e) {}
V2_READY = true; ECO_READY = true; try { ecoMigrate(S); migrateToV2(S); potMigrate(); oldMigrate(); arsenalNotice(); attrNotice(); if (S.eco2 && !Array.isArray(S.eco2.med)) { medMemo = null; medalsEarned(); } saveLocal(); } catch (e) { console.warn('eco2', e); } // économie v2
try { const n = (S.xpb || []).length; xpCompact(S); if ((S.xpb || []).length !== n) saveLocal(); } catch (e) {} /* 12.128.0 : gains de plus d'un an regroupés par mois (après les migrations) */
setTimeout(() => { try { if (GAME()) medGold(); } catch (e) {} try { shopChestFix(); } catch (e) {} try { if (GAME()) { rgRefund(); auMove(); viMove(); emMove(); bnMove(); } } catch (e) {} try { ecoNotice(); } catch (e) {} }, 2500);
if (bootRe) render(); // tout le script est maintenant chargé
setTimeout(() => { window.rlBoot = 1; if (cur().v === 'workout' && S.active && S.active.cl) render(); }, 0); // rechargée pendant un cardio en direct : on y retourne
setTimeout(() => { try { const fr = FRS(), x = frHu(); if (frOn() && x && fr.huL !== x.l) { fr.huL = x.l; save(); frQueue(false); } } catch (e) {} }, 6000);
setTimeout(() => loadTxt(), 5000);
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
/* Hors ligne (9.195) : les images des exercices de tes routines et de tes dernières séances sont mises en cache, une fois par jour ou quand elles changent */
function offlinePrep() { try {
  if (!('serviceWorker' in navigator) || !navigator.serviceWorker.controller || !navigator.onLine) return;
  const names = new Set(); S.routines.forEach(r => (r.exercises || []).forEach(e => names.add(e.name))); S.history.slice(-10).forEach(h => h.exercises.forEach(e => names.add(e.name)));
  const urls = []; names.forEach(n => { const k = rdOf(exerciseGuideEntry(n)); if (k) urls.push(`rd/${k}-t.webp`, `rd/${k}.webp`); });
  const sig = dkey(new Date()) + ':' + strHash(urls.join('|')); let old = ''; try { old = localStorage.getItem('rl-offp') || ''; } catch (e) {}
  if (!urls.length || old === sig) return; navigator.serviceWorker.controller.postMessage({type: 'precache', urls}); try { localStorage.setItem('rl-offp', sig); } catch (e) {}
} catch (e) {} }
setTimeout(offlinePrep, 9000);
