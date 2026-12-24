/* ----- Séance ----- */
function medStart(kind, o = {}) {
  /* 12.185.0 : la méditation continue quand son lecteur est fermé ; en commencer une autre demande d'arrêter la première */
  if (medp && !medp.done) { closeAll(); if (!ask(T('Une méditation est déjà en cours. L’arrêter pour commencer celle-ci?', 'A meditation is already running. Stop it to start this one?'))) { medShow(); return; } medStop(); }
  if (!o.pid) medOv = null;
  const p = medPref(), br = BREATH[kind], gd = medGuide(kind);
  if (gd) o = {...o, dur: medGSec(gd) / 60, n: T(...gd.n), pid: kind};
  closeAll(); ensureAudio(); MedVoice.stop(); MedVoice.unlock(); MedGuide.stop();
  medp = {kind, pid: o.pid || (br ? 'br_' + kind : 'mf'), name: o.n || (br ? T(...br.n) : T('Méditation libre', 'Free meditation')), dur: (o.dur != null ? o.dur : br ? br.min : p.dur) * 60000, t0: Date.now(), acc: 0, run: null, bells: 0, ph: -1, prep: {left: MED_PREP, t: Date.now()}};
  medp.cues = br || gd ? [] : medCues(medp.dur);
  if (gd) { medp.g = gd.id; medp.saidFin = 1; MedGuide.load(gd.id, ok => { if (!medp || medp.g !== gd.id || medp.done) return; if (!ok) { medStop(); closeAll(); toast(T('⚠️ Méditation introuvable : une connexion Internet est nécessaire la première fois', '⚠️ Meditation not found: an internet connection is needed the first time')); return; } medp.gok = 1; if (!medp.prep && medp.run) { MedGuide.play(); MedAmb.duck(.6); } }); }
  try { medp.fvp = FamVoice.stillHtml('med_pre'); } catch (e) {} /* 12.208.0 : un mot du familier, déjà écrit et sans son, seulement pendant la préparation */
  if (p.voice && !gd) MedVoice.preload(['intro', ...(br ? [...new Set(br.ph.map(([k, sec]) => brVoKey(k, sec))), 'fin'] : [...new Set(medp.cues.map(x => x[1]).concat('fin'))])]);
  medModal();
  tmWakeOn();
  if (MedAmb.has()) MedAmb.play();
  if (!gd) setTimeout(() => { if (medp && medp.prep && medp.prep.t) MedVoice.say('intro'); }, 700);
  medDraw(true); cancelAnimationFrame(medRaf); medLoop();
}
/* 12.18.2 : 10 s pour s'installer avant le départ (l'ambiance monte, la voix dit l'accueil), puis cloche et chrono. Toucher le cercle = commencer tout de suite. */
const MED_PREP = 10000;
const medPrepLeft = () => medp && medp.prep ? Math.max(0, medp.prep.left - (medp.prep.t ? Date.now() - medp.prep.t : 0)) : 0;
function medBegin() {
  if (!medp || !medp.prep || medp.done) return;
  medp.prep = null; medp.acc = 0; medp.run = Date.now(); medp.t0 = Date.now(); medp.ph = -1;
  if (medPref().bell !== 'none') medBell(BREATH[medp.kind] ? .6 : 1);
  if (!MedAmb.on() && MedAmb.has()) MedAmb.play(); tmWakeOn();
  if (medp.g && medp.gok) { MedGuide.play(); MedAmb.duck(.6); }
  medDraw(true);
}
function medLoop() { if (!medp || medp.done) return; medTick(); medRaf = requestAnimationFrame(medLoop); }
/* 12.185.0 : fermer le lecteur (←, geste retour) laisse la séance tourner, la barre du bas le rouvre ; « Abandonner » ou la fin l'arrêtent */
function medModal() { modal(`<div id="medbox"></div>`, {id: 'medplayer', onclose: () => { if (!medp || medp.done) medStop(); }}); }
function medShow() { if (!medp || medp.done) return; if (!$('#medbox')) medModal(); medDraw(true); }
function medExitAsk() { if (!medp || medp.done) return; modal(`<div class="stmenu"><h2 style="margin-top:0">${T('Quitter la séance?', 'Leave the session?')}</h2><p class="muted" style="margin:0 0 6px">${T('« Terminer » l’enregistre avec le temps fait. « Abandonner » la supprime sans l’enregistrer.', '“Finish” saves it with the time you did. “Discard” deletes it without saving.')}</p>
  <button class="btn primary block" data-act="med-xfin">${ic('ccheck', 18)} ${T('Terminer et enregistrer', 'Finish and save')}</button><button class="btn block stquit2" data-act="med-quit">${ic('trash', 18)} ${T('Abandonner la séance', 'Discard the session')}</button><button class="btn block" data-act="close">${T('Continuer la séance', 'Keep going')}</button></div>`); }
function medStop() { medOv = null; cancelAnimationFrame(medRaf); MedAmb.stop(); MedGuide.stop(); if (!medp || !medp.done) MedVoice.stop(); tmWakeOff(); medp = null; if (cur().v === 'med') render(); }
function medPauseTog() {
  if (!medp || medp.done) return;
  if (medp.prep) {
    if (medp.prep.t) { medp.prep.left = medPrepLeft(); medp.prep.t = null; MedAmb.pause(); MedVoice.stop(); tmWakeOff(); }
    else { ensureAudio(); medp.prep.t = Date.now(); if (MedAmb.has()) MedAmb.play(); tmWakeOn(); }
    return medDraw(true);
  }
  if (medp.run) { medp.acc = medEl(); medp.run = null; MedAmb.pause(); MedVoice.stop(); if (medp.g) MedGuide.pause(); tmWakeOff(); }
  else { ensureAudio(); medp.run = Date.now(); MedAmb.play(); if (medp.g && medp.gok) { MedGuide.play(); MedAmb.duck(.6); } tmWakeOn(); }
  medDraw(true);
}
function medDraw(full) {
  const box = $('#medbox'); if (!box || !medp) return;
  const br = BREATH[medp.kind], prep = !!medp.prep, run = !!medp.run || (prep && !!medp.prep.t);
  if (full) box.innerHTML = medp.done ? medp.fin : `<div class="stp art-none medrun${br ? ' br' : ''}" data-noswipe>
    <div class="stbar"><div class="stbl"><button class="stcb" data-act="close" aria-label="${T('Retour (la séance continue)', 'Back (the session keeps going)')}">${ic('back', 20)}</button></div>
      <div class="stbc"><span class="tm-bt"><b class="tm-bn">${esc(medp.name)}</b></span></div><div class="stbr"><span class="strest" id="mdrem"></span><button class="stcb" data-act="med-x" aria-label="${T('Plus d\'options', 'More options')}">${ic('more', 20)}</button></div></div>
    <div class="stmain"><div class="stright">
      <div class="stclock${prep ? ' md-prep' : ''}"${prep ? ` data-act="med-now" role="button" aria-label="${T('Commencer maintenant', 'Start now')}"` : ''}>${br ? `<div class="md-breath"><span class="md-glow" id="mdglow"></span><span class="md-orb" id="mdorb"></span><div class="md-in"><em id="mdph"></em><b id="mdcnt"></b></div></div>`
        : `<div class="string2"><svg viewBox="0 0 200 200" aria-hidden="true"><circle class="sttrack" cx="100" cy="100" r="88" fill="none" stroke-width="6"/><circle id="string" cx="100" cy="100" r="88" fill="none" stroke-width="6" stroke-linecap="round" transform="rotate(-90 100 100)" stroke-dasharray="552.9" stroke-dashoffset="0"/></svg>
          <div class="stnum tmnum md-num"><em>${prep ? T('Prépare-toi', 'Get ready') : run ? T('Respire calmement', 'Breathe gently') : T('En pause', 'Paused')}</em><b id="mdbig"></b><small id="mdsub"></small></div></div>`}</div>
      ${prep ? `<p class="md-hint">${T('Installe-toi. Touche le cercle pour commencer tout de suite.', 'Settle in. Tap the circle to start right away.')}</p>${medp.fvp || ''}` : ''}
      <div class="stmedia">
        <button class="stmb" data-act="med-end"><i class="chcb">${ic('check', 22)}</i><span>${T('Terminer', 'Finish')}</span></button>
        <button class="stbig" data-act="med-pause" aria-label="${run ? 'Pause' : T('Reprendre', 'Resume')}">${run ? icf('pause', 32) : icf('play', 34)}</button>
        <button class="stmb md-aud" data-act="med-aud" aria-label="${T('Son de la séance : voix, ambiance, cloche', 'Session sound: voice, ambience, bell')}"><i class="chcb">${ic('music', 20)}</i><span>${T('Ambiance', 'Ambience')}</span></button>
      </div></div></div></div>`;
  medTick();
}
function medTick() {
  if (!medp || medp.done) return;
  const br = BREATH[medp.kind], el = medEl(), dur = medp.dur, left = dur ? Math.max(0, dur - el) : 0, set = (id, v) => { const e = document.getElementById(id); if (e && e.textContent !== v) e.textContent = v; };
  set('mdrem', dur ? `${T('Reste', 'Left')} ${stMmss(left / 1000)}` : stMmss(el / 1000));
  if (medp.prep) {
    const pl = medPrepLeft(), n = String(Math.max(1, Math.ceil(pl / 1000)));
    if (br) { set('mdph', medp.prep.t ? T('Prépare-toi', 'Get ready') : T('En pause', 'Paused')); set('mdcnt', n); const orb = document.getElementById('mdorb'), glow = document.getElementById('mdglow'); if (orb) orb.style.transform = 'scale(.55)'; if (glow) glow.style.transform = 'scale(.616)'; }
    else { set('mdbig', n); set('mdsub', T('avant le départ', 'until start')); const r = $('#medplayer') && document.getElementById('string'); if (r) r.setAttribute('stroke-dashoffset', String(552.9 * (pl / MED_PREP))); }
    if (pl <= 0 && medp.prep.t) medBegin();
    return;
  }
  if (br) {
    const cyc = br.ph.reduce((a, x) => a + x[1], 0) * 1000, pos = el % cyc; let t = 0, i = 0;
    while (i < br.ph.length && pos >= t + br.ph[i][1] * 1000) { t += br.ph[i][1] * 1000; i++; }
    const [k, sec] = br.ph[Math.min(i, br.ph.length - 1)], f = Math.min(1, (pos - t) / (sec * 1000));
    const sc = k === 'in' ? .55 + .45 * f : k === 'hold' ? 1 : k === 'out' ? 1 - .45 * f : .55;
    const orb = document.getElementById('mdorb'), glow = document.getElementById('mdglow');
    if (orb) orb.style.transform = `scale(${sc.toFixed(4)})`; if (glow) glow.style.transform = `scale(${(sc * 1.12).toFixed(4)})`;
    const ph = Math.floor(el / cyc) * 10 + i;
    if (ph !== medp.ph) { if (medp.run) { if (medp.ph >= 0 && medPref().vib) haptic(k === 'in' ? 40 : [25, 60, 25]); MedVoice.say(brVoKey(k, sec)); } medp.ph = ph; }
    set('mdph', medp.run ? T(...BR_TXT[k]) : T('En pause', 'Paused')); set('mdcnt', String(Math.max(1, Math.ceil(sec - (pos - t) / 1000))));
  } else {
    set('mdbig', stMmss((dur ? left : el) / 1000)); set('mdsub', medp.g && !medp.gok ? T('Chargement…', 'Loading…') : dur ? `${Math.round(dur / 60000)} min` : T('Sans limite', 'No limit'));
    const r = document.getElementById('string'); if (r && $('#medplayer')) r.setAttribute('stroke-dashoffset', dur ? String(552.9 * (el / dur)) : '0');
    if (medp.run && medp.cues) while (medp.cues.length && el / 1000 >= medp.cues[0][0]) { const [t, key] = medp.cues.shift(); if (el / 1000 - t < 8) { if (key === 'fin') medp.saidFin = 1; MedVoice.say(key); } }
    if (medp.run && !medp.g && medPref().bell === '5') { const b = Math.floor(el / 300000); if (b > medp.bells) { medp.bells = b; if (!dur || el < dur - 2000) medBell(.7); } }
  }
  if (dur && el >= dur && !medp.g) medFinish(true); /* guidée : la fin vient du fichier (MedGuide, onended) */
}
function medFinish(auto) {
  if (!medp || medp.done) return;
  const sec = Math.round(Math.min(medEl(), medp.dur || 4 * 3600e3) / 1000), /* téléphone endormi : jamais plus que la durée choisie */ br = BREATH[medp.kind];
  if (medp.run) { medp.acc = medEl(); medp.run = null; }
  if (medp.g) { medp.acc = medEl(); MedGuide.stop(); }
  medp.done = true; cancelAnimationFrame(medRaf); MedAmb.stop(); tmWakeOff();
  if (medPref().bell !== 'none') medBell(auto ? 1 : .7);
  if (!medp.saidFin) { medp.saidFin = 1; if (MedVoice.speaking() && medVoiceLast !== 'fin') MedVoice.stop(); if (medVoiceLast !== 'fin' || !MedVoice.speaking()) setTimeout(() => MedVoice.say('fin'), medPref().bell !== 'none' ? 1400 : 200); }
  if (auto) haptic([60, 80, 60]);
  const saved = sec >= 30;
  if (saved) { try { plDone('med', medp.pid); } catch (e) {} (S.medLog = S.medLog || []).push({id: 'med-' + medp.t0, date: new Date(medp.t0).toISOString(), kind: medp.kind, name: medp.name, sec}); try { actGrant('med', {id: 'med-' + medp.t0, sec}, 1500); } catch (e) {} save(); }
  if (!$('#medbox')) medModal(); /* 12.185.0 : finie pendant que le lecteur était fermé : il se rouvre sur le résumé */
  medp.fin = `<div class="stp art-none medrun"><div class="stfinw" style="text-align:center"><div class="stfin">${ic('ccheck', 46)}</div><h2>${T('Séance terminée', 'Session complete')}</h2><p class="muted">${esc(medp.name)} · ${stMmss(sec)}</p>
    ${saved ? '' : `<p class="small muted">${T('Moins de 30 secondes : séance non enregistrée.', 'Under 30 seconds: session not saved.')}</p>`}${saved ? (() => { try { return FamVoice.fin('med_end', {}, {silent: true, wait: 2600}); } catch (e) { return ''; } })() : ''}<button class="btn primary block" data-act="close">OK</button></div></div>`; /* 12.208.0 : le familier dit un mot à la fin, sans son, après la cloche */
  medDraw(true);
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && medp && !medp.done && medp.run) tmWakeOn(); });
