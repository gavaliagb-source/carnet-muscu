/* ===================== Événements ===================== */
document.addEventListener('click', e => onClickAct(e));
/* Ligne de série (9.194) : toucher la ligne hors des cases, ou la glisser vers la droite, valide la série */
document.addEventListener('click', e => { const r = e.target.closest && e.target.closest('.setrow[data-se]'); if (!r || e.target.closest('input,button,select,textarea,a,label')) return; const c = r.querySelector('.check'); if (c && !r.classList.contains('done')) c.click(); });
/* 12.15.9 : glisser à gauche = la ligne s'arrête sur le bouton rouge « Supprimer » (comme Hevy) ; il faut le toucher pour supprimer. */
(() => { const OPEN = 104; let g = null;
  const closeOpen = keep => document.querySelectorAll('.swrap.open').forEach(w => { if (w !== keep) { w.classList.remove('open'); w.querySelector('.setrow').style.transform = ''; w.querySelector('.swdel').style.width = ''; } });
  const paint = (w, x) => { const r = w.querySelector('.setrow'), d = w.querySelector('.swdel'); r.style.transform = x ? `translateX(${x}px)` : ''; d.style.width = x < 0 ? -x + 'px' : ''; r.classList.toggle('swok', x > 70); };
  document.addEventListener('touchstart', e => {
    const t = e.touches[0], w = e.target.closest && e.target.closest('.swrap');
    if (!w || !e.target.closest('.swdel')) closeOpen(w);
    g = w && !e.target.closest('.swdel') && e.touches.length === 1 ? {w, sx: t.clientX, sy: t.clientY, base: w.classList.contains('open') ? -OPEN : 0, lock: null} : null;
  }, {passive: true});
  document.addEventListener('touchmove', e => {
    if (!g) return; const t = e.touches[0], dx = t.clientX - g.sx, dy = t.clientY - g.sy;
    if (!g.lock) { if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return; g.lock = Math.abs(dx) > Math.abs(dy) * 1.3 ? 'h' : 'v'; if (g.lock === 'h') { g.w.classList.add('drag'); g.w.classList.remove('open'); } }
    if (g.lock !== 'h') { g = null; return; }
    const done = g.w.querySelector('.setrow').classList.contains('done');
    let x = g.base + dx; x = Math.max(-OPEN, Math.min(x, g.base || done ? 0 : 90)); paint(g.w, x);
  }, {passive: true});
  const end = e => {
    if (!g) return; const o = g; g = null; if (o.lock !== 'h') return;
    const t = e.changedTouches[0], w = o.w, r = w.querySelector('.setrow'), x = o.base + (t.clientX - o.sx);
    w.classList.remove('drag'); r.classList.remove('swok');
    if (x > 70 && !o.base && !r.classList.contains('done')) { r.style.transition = 'none'; paint(w, 0); void r.offsetWidth; r.style.transition = ''; /* 12.270.0 : la ligne revient en place tout de suite, sinon l'effet de série cochée se plaçait sur le bouton encore décalé, au bord droit de l'écran */ const c = r.querySelector('.check'); if (c) c.click(); return; }
    if (x < -40) { r.style.transform = ''; w.querySelector('.swdel').style.width = ''; w.classList.add('open'); return; }
    paint(w, 0);
  };
  document.addEventListener('touchend', end, {passive: true});
  document.addEventListener('touchcancel', end, {passive: true});
})();
function onClickAct(e) {
  const b0 = e.target && e.target.closest && e.target.closest('[data-act]'); actCtx = b0 ? {b: b0} : null;
  try { return onClickAct0(e); } catch (err) { setTimeout(() => { try { render(); } catch (x) {} }, 0); throw err; /* l'écran se remet à jour au lieu de rester figé sur un bouton périmé */ } finally { actCtx = null; }
}
function onClickAct0(e) {
  const gs = e.target.closest('[data-gsec]');
  if (gs && e.target.closest('.gstrip')) { const sec = gs.dataset.gsec; navAnim = false; if (sec === 'status') { go('ghero'); return; } S.settings.qTab = {q: 'd', d: 'w', b: 'm'}[sec] || 'd'; save(); go('gquests'); return; } /* 12.127.0 : quêtes au Monument, statut au Miroir */
  const n = e.target.closest('[data-tab]');
  if (n) { const ti = ROOT_TABS.indexOf(n.dataset.tab), fi = ROOT_TABS.indexOf(stack[0].v); navAnim = false; let t0 = n.dataset.tab; if (t0 === 'cardio' && tabOf(stack[0].v) !== 'cardio' && S.settings.cdSub === 'timers') t0 = 'timers'; if (t0 === 'train' && n.closest('nav') && tabOf(stack[0].v) !== 'train') t0 = 'day'; /* 12.92 : l'onglet Entraînement s'ouvre sur Aujourd'hui (plus sur le dernier sous-onglet) */ /* l'onglet du bas rouvre le dernier sous-onglet */ const same = stack.length === 1 && stack[0].v === t0; if (stack.length === 1) TABY[stack[0].v] = Math.round(scrollY); setRoot(t0); render(); const y0 = same ? 0 : (TABY[t0] || 0); window.scrollTo(0, y0); if (y0) setTimeout(() => window.scrollTo(0, y0), 60); return; } // onglets du bas : affichage net immédiat, sans fondu
  const b = e.target.closest('[data-act]'); if (!b) return;
  const act = b.dataset.act, rid = b.dataset.rid, r = S.routines.find(x => x.id === rid);
  if (act.startsWith('vl-')) { Village.act(act, b); return; }
  if (act.startsWith('gv-')) { gldAct(act, b); return; }
  if (act.startsWith('r11-')) { r11Act(act, b); return; } /* Phase 5.1 : raid aux 5 dés (guild.js) */ /* Phase 5.0 : Guilde v2 (guild.js) */
  if (act.startsWith('gr-')) { Gear.act(act, b); return; }
  if (act.startsWith('grm-')) { Grimoire.act(act, b); return; } /* 12.47.0 : grimoire de l'Arbre du héros (grimoire.js) */
  if (act.startsWith('in-')) { Interiors.act(act, b); return; } /* 3.0b : intérieurs des bâtiments (interiors.js) */ /* Phase 3 : l'équipement (gear.js) */ /* Runelift 2.0 : le Village (village.js) */
  const ei = +b.dataset.e, si = +b.dataset.s;
  const A = S.active;
  if (['ai-copy', 'ai-share', 'ai-all', 'ai-history', 'paste', 'edit', 'dup-routine'].includes(act) && b.closest('.sheet') && !b.closest('#pv')) closeModal();
  if (b.closest('#daypv') && ['start', 'st-go', 'cdp-go', 'md-day', 'open-routine'].includes(act)) closeAll(); /* 12.133.0 : aperçu de Jour */
  if (act && act.startsWith('fdx-') && fdxAct(act, b)) return; /* dictée et roue de raccourcis du journal (src/js/nutrition/raccourcis.js) */
  if (act && act.startsWith('fd-') && fdAct(act, b)) return;
  if (act && act.startsWith('pg-') && pgAct(act, b)) return; /* programmes du coach */
  if (act && act.startsWith('sport-') && sportAct(act, b)) return; /* sports du cardio (src/js/cardio/sports.js) */
  if (act && act.startsWith('oj-') && ojAct(act, b)) return; /* suivi d'objectif par le coach (src/js/coach/suivi-*.js) */
  if (act && act.startsWith('jc-') && jcAct(act, b)) return; /* calendrier de Jour */
  if (act && act.startsWith('fs-') && fsAct(act, b)) return; /* score du jour et progrès nutrition */
  if (act && act.startsWith('rq-') && rqAct(act, b)) return; /* recettes de l'appli (recettes-base.js) */
  if (act === 'ios-in') { iosPickAct(b); return; } /* iPhone : Apple ou Google */
  if (act && act.startsWith('mod-') && mdrAct(act, b)) return; /* 12.151.0 : modération */
  if (act && act.startsWith('xs-') && xsAct(act, b)) return; /* 12.150.0 : exercices des joueurs */
  if (act && act.startsWith('gem-') && gemAct(act, b)) return;
  if (act && act.startsWith('pt-') && ptAct(act, b)) return;
  /* 12.304.0 : entraîneur et clients */
  if (act && (act === 'coach' || act.startsWith('coach-')) && coachAct(act, b)) return;
  switch (act) {
    case 'start': { const rr = S.routines.find(x => x.id === rid), td = !b.dataset.force && !S.active && rr ? rtTired(rr, .7) : [];
      if (td.length) { modal(`<h2 style="margin:0 0 6px">${T('Muscles encore fatigués', 'Muscles still tired')}</h2><p class="small">${T(`Pour ${esc(rr.name)}, ces muscles n'ont pas fini de récupérer : `, `For ${esc(rr.name)}, these muscles have not recovered yet: `)}<b>${td.map(m => esc(musTN(m))).join(', ')}</b>.</p>
        <button class="btn primary block" data-act="light-go" data-rid="${rid}" style="margin-top:10px">${T(`Séance allégée (−${LIGHT_PCT} %, une série de moins)`, `Light workout (−${LIGHT_PCT} %, one set fewer)`)}</button>
        <button class="btn block" data-act="start" data-rid="${rid}" data-force="1" style="margin-top:8px">${T('Démarrer quand même', 'Start anyway')}</button>
        <button class="btn block" data-act="close" style="margin-top:8px;background:none">${T('Choisir une autre routine', 'Pick another routine')}</button>`, {id: 'tiredq'}); break; }
      closeAll(); startWorkout(rid); break; }
    case 'light-go': closeAll(); lightStart(rid); break;
    case 'back': back(); break;
    case 'test-vib': if (navigator.vibrate || isIOS) { const ok = haptic([200, 100, 200]); toast(ok ? T('📳 Vibration envoyée. Tu n’as rien senti? Consulte les conseils plus bas.', '📳 Vibration sent. Didn’t feel anything? See the tips below.') : T('⚠️ Le téléphone a bloqué la vibration', '⚠️ The phone blocked the vibration')); } else toast(T('⚠️ Vibration non disponible dans ce navigateur', '⚠️ Vibration not available in this browser')); break;
    case 'test-notif': { const swc = navigator.serviceWorker && navigator.serviceWorker.controller; if (notifOn() && swc) { swc.postMessage({type: 'rest-at', at: Date.now() + 8000, title: T('✅ Repos terminé (test)', '✅ Rest over (test)'), body: T('À toi : Développé couché · 185 lb × 8 (série 2/3)', 'Your turn: Bench press · 185 lb × 8 (set 2/3)')}); toast(T('⌚ Notification dans 8 s : éteins l\'écran maintenant et regarde ta montre', '⌚ Notification in 8 s: turn off the screen now and look at your watch')); break; } toast(T('⌚ Notification dans 5 s : éteins l\'écran ou regarde ta montre', '⌚ Notification in 5 s: turn off the screen or look at your watch')); setTimeout(() => notify(T('✅ Repos terminé (test)', '✅ Rest over (test)'), T('À toi : Développé couché · 185 lb × 8 (série 2/3)', 'Your turn: Bench press · 185 lb × 8 (set 2/3)')), 5000); break; }
    case 'test-beep': ensureAudio(); setTimeout(() => beep(true), 60); break;
    case 'test-lock': ensureAudio(); startTimer(10); toast('🔒 Éteins l\'écran maintenant : bip dans 10 s'); break;
    case 'ss-pick': { const {list, ei: i0, onDone} = ssCtx; const nl = ssJoin(list, i0, +b.dataset.j); closeModal(); onDone(nl); toast(T('✓ Superset créé', '✓ Superset created')); break; }
    case 'ss-remove': { const {list, ei: i0, onDone} = ssCtx; delete list[i0].ss; fixSS(list); closeModal(); onDone(list); break; }
    case 'rd-ss-pick': closeModal(); openSSPicker(rdraft.exercises, ei, nl => { rdraft.exercises = nl; rdirty = true; render(); }); break;
    case 'wo-ss-pick': closeModal(); openSSPicker(A.exercises, ei, nl => { A.exercises = nl; save(); render(); }); break;
    case 'sched-edit': closeAll(); openSched(); break;
    case 'sched-mode': cyc().on = b.dataset.m === '1'; save(); renderSched(); break;
    case 'cyc-day': { const c = cyc(), i = +b.dataset.i; c.days[i] = !c.days[i]; if (!c.days.some(Boolean)) c.days[i] = true; save(); renderSched(); break; }
    case 'cyc-mv': { const o = cyc().order, rs = cycRs().map(r => r.id), i = +b.dataset.i, j = i + +b.dataset.d; [rs[i], rs[j]] = [rs[j], rs[i]]; S.cycle.order = rs; save(); renderSched(); break; }
    case 'cyc-rm': { const rs = cycRs().map(r => r.id); rs.splice(+b.dataset.i, 1); S.cycle.order = rs; save(); renderSched(); break; }
    case 'accent-pick': S.settings.accent = b.dataset.c; save(); applyTheme(); render(); break;
    case 'bg-pick': S.settings.bg = b.dataset.c; save(); applyTheme(); render(); break;
    case 'bg-reset': delete S.settings.bg; save(); applyTheme(); render(); break;
    case 'accent-reset': delete S.settings.accent; save(); applyTheme(); render(); break;
    case 'rd-reorder': if (b.closest('.sheet')) closeModal(); openReorder(rdraft.exercises, arr => { rdraft.exercises = arr; fixSS(arr); rdirty = true; render(); }); break;
    case 'wo-reorder': closeModal(); openReorder(A.exercises, arr => { A.exercises = arr; fixSS(arr); save(); render(); }); break;
    case 'reo-del': b.closest('.reo').remove(); break;
    case 'reo-done': { const idx = [...document.querySelectorAll('#reolist .reo')].map(x => +x.dataset.i); const arr = idx.map(i => reo.list[i]); const cb = reo.onDone; closeModal(); cb(arr); break; }
    case 'fix-import': { const bad = new Set(brokenImports()); hTomb([...bad].map(x => x.id)); S.history = S.history.filter(x => !bad.has(x)); save(); closeAll(); render(); toast(`🧹 ${bad.size} séances retirées — choisis ton fichier CSV Hevy`); $('#fileIn').click(); break; }
    case 'amb-tog': Amb.panel(); break; /* 12.60.4 : panneau Son (interrupteurs + volumes) */
    case 'go': if (b.dataset.v === 'friends') { closeAll(); setRoot('friends'); render(); window.scrollTo(0, 0); break; } if (b.dataset.v === 'settings' && b.closest('.nag, .card') && !cloudOn() && !cbOn() && /Activer|Turn on/.test(b.textContent)) { go('settings'); go('setp', {k: 'cloud'}); break; } go(b.dataset.v, {n: b.dataset.n, rid: b.dataset.rid}); break;
    case 'setp': go('setp', {k: b.dataset.k, hl: b.dataset.hl || ''}); break;
    case 'recovery-muscle': {
      recoverySelection = b.dataset.m;
      render();
      document.querySelector('.recovery-row[aria-pressed="true"]')?.focus({preventScroll: true});
      break;
    }
    case 'start-empty': startEmpty(); break;
    case 'gen-open': genSt.lightAsk = b.dataset.light === '1'; openGen(); break;
    case 'gen-min': genSt.min = +b.dataset.m; openGen(true); break;
    case 'gen-other': genSt.seed++; openGen(true); break;
    case 'gen-go': genStart(); break;
    case 'share-r': case 'share-f': { closeAll(); const ds = b.dataset.rid ? `data-rid="${b.dataset.rid}"` : `data-f="${esc(b.dataset.f)}"`;
      modal(`<h2>📤 ${T('Partager', 'Share')}</h2><p class="muted small">${T('Ton ami a sûrement ses propres charges. Sans les tiennes, chaque exercice affiche « ? », et son appli reprend ses propres poids s\'il a déjà fait l\'exercice.', 'Your friend probably has their own weights. Without yours, each exercise shows “?”, and their app fills in their own weights if they’ve done the exercise before.')}</p>
        <div class="menu"><button class="btn primary block" data-act="share-go" data-w="0" ${ds}>${T('Sans mes charges (recommandé)', 'Without my weights (recommended)')}</button>
        <button class="btn block" data-act="share-go" data-w="1" ${ds}>${T('Avec mes charges', 'With my weights')}</button></div>`); break; }
    case 'share-go': { closeAll(); const keepW = b.dataset.w === '1';
      const prep = r => { const c = cleanRoutine(r); if (!keepW) c.exercises = c.exercises.map(e => { const o = {...e}, sl = Array.isArray(o.sl) ? o.sl : []; /* 12.225.0 : les séries restent (échauffement, drop set, échec, reps de chaque série), seules les charges partent */
        if ((o.weight !== '' && o.weight != null) || sl.some(x => x && x.w !== '' && x.w != null)) o.nw = true; o.weight = ''; if (sl.length) o.sl = sl.map(x => ({...x, w: ''})); return o; }); return c; };
      if (b.dataset.rid) { const r2 = S.routines.find(x => x.id === b.dataset.rid); if (r2) shareItem('r', [prep(r2)], r2.name, r2.folder && r2.folder !== DEF_FOLDER ? r2.folder : null); }
      else { const f = b.dataset.f, rs = S.routines.filter(x => (x.folder || DEF_FOLDER) === f); if (rs.length) shareItem('f', rs.map(prep), f, f); }
      break; }
    case 'st-share': { const rt = stAll().find(x => x.id === b.dataset.id); closeAll(); if (rt) { const c = JSON.parse(JSON.stringify(rt)); delete c.id; shareItem('s', [c], T(rt.n[0], rt.n[1] || rt.n[0])); } break; }
    case 'imp-ok': doImport(); break;
    case 'sh-to': shSendTo(b); break;
    case 'sh-add': closeAll(); setRoot('friends'); render(); try { openFrAdd(); } catch (e) {} break;
    case 'sh-in': { const p = document.getElementById('shpop'); if (p) p.remove(); shOpen(b.dataset.id); break; }
    case 'wp-on': closeAll(); wpOn(); break;
    case 'wp-no': wpPut({...wpGet(), no: 1, ask: 1}); render(); break;
    case 'sh-later': { const p = document.getElementById('shpop'); if (p) p.remove(); break; }
    case 'sh-login': (async () => { let u = null; try { u = await fbSignIn(true, true); } catch (e) { if (e && e.code !== 'auth/popup-closed-by-user' && e.code !== 'auth/cancelled-popup-request') toast('⚠️ ' + (e.message || e)); return; } if (!u) return; const p = shPending; shPending = null; closeAll(); if (p) shareItem(...p); })(); break; /* 12.223.0 */
    case 'avatar': if (S.settings.avatar) { modal(`<h2>${T('Photo de profil', 'Profile photo')}</h2><div class="menu"><button class="btn block" data-act="avatar-new">📷 ${T('Changer la photo', 'Change photo')}</button><button class="btn block" data-act="av-crop">${T('Recadrer la photo', 'Crop the photo')}</button><button class="btn danger block" data-act="avatar-del">${T('Retirer la photo', 'Remove photo')}</button><button class="btn block" data-act="close">${T('Annuler', 'Cancel')}</button></div>`); break; } // sinon : choisir tout de suite
    case 'avatar-new': closeAll(); pickImage(f => avCrop(f), true); break;
    case 'av-crop': { const a = S.settings.avatar; if (!a) break; closeAll(); fetch(a).then(r => r.blob()).then(b => avCrop(new File([b], 'avatar.jpg', {type: b.type || 'image/jpeg'}))).catch(() => {}); break; }
    case 'cr-ok': crDone(); break;
    case 'avatar-del': delete S.settings.avatar; save(); closeAll(); render(); if (frOn()) frQueue(false); break;
    case 'bw-quick': bwQuick(); break;
    case 'n-log': nLog(); break;
    case 'n-log-save': { const v = id => { const x = (($('#' + id) || {}).value || '').replace(',', '.').trim(); return x !== '' && !isNaN(x) && +x >= 0 ? Math.round(+x) : null; }, k = v('nlk'), pr = v('nlp');
      if (k == null && pr == null) { toast(T('Entre au moins une valeur', 'Enter at least one value')); break; }
      const d = dkey(new Date()); let e = S.body.find(x => x.d === d); if (!e) { e = {id: uid(), d, w: null, m: {}}; S.body.push(e); }
      e.n = Object.assign(e.n || {}, k != null ? {kcal: k} : {}, pr != null ? {prot: pr} : {}); save(); closeAll(); render(); toast(T('Noté', 'Logged')); break; }
    case 'nck-ok': S.settings.nckSeen = S.settings.nck && S.settings.nck.wk; save(); render(); break;
    case 'bw-quick-ok': { const v = ($('#bwq').value || '').replace(',', '.').trim(), d = $('#bwqd').value || dkey(new Date()); if (!okKg(v)) { toast(T('Entre ton poids', 'Enter your weight')); break; } let e2 = S.body.find(x => x.d === d); if (!e2) { e2 = {id: uid(), d, w: null, m: {}}; S.body.push(e2); } e2.w = +v; save(); closeAll(); render(); toast(T('✅ Poids enregistré', '✅ Weight saved')); try { ojAfter(); } catch (e) {} try { fdPayWeigh(); } catch (e) {} break; }
    case 'ph-add': addProgressPhoto(); break;
    case 'ph-all': phPage = 30; phAll(); break;
    case 'ph-more': phPage += 30; closeAll(); phAll(); break;
    case 'ph-view': photoView(b.dataset.id); break;
    case 'ph-cmp': photoCompare(b.dataset.id); break;
    case 'ph-del': { if (!ask(T('Supprimer cette photo?', 'Delete this photo?'))) break; const id = b.dataset.id; S.photos = (S.photos || []).filter(x => x.id !== id); S.history.forEach(h => { if (hPhs(h).includes(id)) hPhDrop(h, id); }); phDel(id).catch(() => {}); delete phCache[id]; cpGone(id); save(); closeAll(); render(); break; }
    case 'cardio-add': openCardioAdd(); break;
    case 'cardio-add-ok': { const m = ($('#cad_m') || {}).value; closeModal(); addCardio(b.dataset.n, m); break; }
    case 'cardio-other': closeModal(); openPicker({title: T('Ajouter du cardio', 'Add cardio'), cb: p => addCardio(p.name, 15)}); break;
    case 'cardio-calc': navAnim = true; setRoot('cardio'); render(); window.scrollTo(0, 0); break;
    case 'fr-start': closeAll(); frStart(); break;
    case 'fr-stop': frStop(); break;
    case 'fr-code': frShowCode(); break;
    case 'fr-code-old': closeAll(); frShowCode(true); break;
    case 'fr-train': frTrainAsk(b.dataset.c, b.dataset.s); break;
    case 'fr-train-go': frTrainGo(b.dataset.c, b.dataset.s); break;
    case 'fr-train-save': frTrainSave(b.dataset.c, b.dataset.s); break;
    case 'fr-stjoin': frStJoin(b.dataset.c); break;
    case 'fr-join': frJoin(b.dataset.c); break;
    case 'sh-pers': sessPersPick(b.dataset.v === '1'); break;
    case 'fr-copy': copyTxt(frMsg(), T('📋 Code copié : envoie-le à ton ami', '📋 Code copied: send it to your friend')); break;
    case 'fr-share': shareText(frMsg()); break;
    case 'fr-add': openFrAdd(); break;
    case 'fr-paste': (async () => { try { const t = await navigator.clipboard.readText(); const i = $('#frin'); if (i) i.value = t.trim(); if (frCodeOf(t)) frAdd(t); else toast(T('⚠️ Aucun code ami dans le presse-papiers', '⚠️ No friend code in clipboard')); } catch (e) { toast(T('Garde le doigt dans la case, puis « Coller »', 'Long-press the box, then “Paste”')); const i = $('#frin'); if (i) i.focus(); } })(); break;
    case 'frl-copy': copyTxt(window._frPend, T('📋 Code copié! Ouvre ton appli Runelift', '📋 Code copied! Open your Runelift app')); break;
    case 'frl-here': closeModal(); frAdd(window._frPend); break;
    case 'ph-share': { const id = b.dataset.id, fr = FRS(); fr.ph = fr.ph || [];
      if (fr.ph.includes(id)) { fr.ph = fr.ph.filter(x => x !== id); save(); closeAll(); render(); toast(T('🔒 Photo retirée de ta carte Amis', '🔒 Photo removed from your Friends card')); if (frOn()) frPublish(true); break; }
      if (!ask(T('Partager cette photo avec tes amis? Toute personne qui a ton code ami pourra la voir. Tu peux arrêter quand tu veux.', 'Share this photo with your friends? Anyone with your friend code will be able to see it. You can stop anytime.'))) break;
      fr.ph.push(id); save(); closeAll(); render();
      if (frOn()) { frPublish(true); toast(T('👥 Photo partagée avec tes amis', '👥 Photo shared with your friends')); }
      else modal(`<h2>👥 ${T('Active le partage', 'Turn on sharing')}</h2><p>${T('Ta photo sera visible par tes amis dès que tu actives le partage avec Google.', 'Your photo will be visible to your friends as soon as you turn on sharing with Google.')}</p><button class="btn primary block" data-act="fr-start">${T('Activer le partage', 'Turn on sharing')}</button><button class="btn block" data-act="close" style="margin-top:8px">${T('Plus tard', 'Later')}</button>`);
      break; }
    case 'fr-phbig': modal(`<div class="row between"><b>${esc((frData[b.dataset.c] || {d: {}}).d.name || '')}</b><button class="btn sm" data-act="close">✕</button></div><img src="${b.src}" alt="" style="width:100%;border-radius:14px;margin-top:10px;display:block">`); break;
    case 'fr-add-ok': frAdd(($('#frin') || {}).value || ($('#frsq') || {}).value); break;
    case 'h-edit': openHandlePick(!myH()); break;
    case 'ntf-open': notifOpen(b.dataset.id); break;
    case 'ntf-read-all': notifEntries().forEach(n => { n.read = true; }); saveLocal(true); bellUpd(); break;
    case 'req-send': frReqSend(b.dataset.u, b.dataset.n, b.dataset.h); break;
    case 'req-ok': frReqAccept(b.dataset.u); break;
    case 'req-no': frReqDecline(b.dataset.u); break;
    case 'req-later': { const p = document.getElementById('reqpop'); if (p) p.remove(); break; }
    case 'h-pick': { const i = $('#hin'); if (i) { i.value = b.dataset.h; hCheck(); } break; }
    case 'h-save': { const h = hNorm(($('#hin') || {}).value); if (!H_RE.test(h)) { toast(T('Pseudo invalide', 'Invalid username')); break; } if (wBad(h.replace(/[._]/g, ' '))) { toast(T('Ce pseudo n\'est pas permis', 'This username is not allowed')); break; } if (!S.settings.ugcOk) { ugcGate().then(ok => { if (ok && b.isConnected) onClickAct({target: b}); }); break; } b.disabled = true; hClaim(h).then(() => { closeAll(); render(); toast(T(`✅ Ton pseudo : @${h}`, `✅ Your username: @${h}`)); }, e => { b.disabled = false; S.settings.hAsk = false; saveLocal(); toast(e.message === 'taken' ? T('Ce pseudo est déjà pris', 'Username taken') : '⚠️ ' + e.message); hCheck(); }); break; }
    case 'fb-popup': closeAll(); fbStart.popup = true; fbStart().finally(() => { fbStart.popup = false; }); break;
    case 'fb-popup-add': { const cc = b.dataset.c; closeAll(); frAdd.popup = true; frAdd(cc).finally(() => { frAdd.popup = false; }); break; }
    case 'cb-on': cbEnable(); break;
    case 'cb-popup-on': closeAll(); cbEnable.popup = true; cbEnable().finally(() => { cbEnable.popup = false; }); break;
    case 'cb-off': CB().on = false; save(); render(); break;
    case 'cb-push': cbPush(true).then(done => toast(done ? T('Sauvegardé', 'Backed up') : CB().err || T('Sauvegarde en attente', 'Backup pending'))); break;
    case 'cb-restore': cbRestore(); break;
    case 'cb-conflict': closeAll(); cbConflictAsk(); break;
    case 'cb-later': cbConflictLater = CB().conflict?.rev || ''; closeAll(); render(); break;
    case 'cb-keep': { const keep = b.dataset.v; closeAll(); cbConflictPick(keep).then(done => { render(); toast(done ? (keep === 'there' ? T('Version du cloud gardée', 'Cloud version kept') : T('Version de cet appareil gardée', 'This device’s version kept')) : CB().err || T('Synchro en attente', 'Sync pending')); }); break; }
    case 'cp-drive': cpFromDrive(); break;
    case 'bug-list': bugList(); break;
    case 'bug-new': brOpen(); break;
    case 'br-shk': closeModal(); brOpen(); break;
    case 'br-shkoff': closeModal(); shkSet(false); toast(T('Désactivé. Tu peux le réactiver dans Réglages > Aide.', 'Turned off. You can turn it back on in Settings > Help.')); break;
    case 'br-send': brSend(); break;
    case 'br-rm': if (brD) { brD.im.splice(+b.dataset.i, 1); brImgs(); } break;
    case 'br-list': brList(); break;
    case 'br-img': case 'br-see': case 'br-share': case 'br-done': case 'br-del': brAct(act, b); break;
    case 'bug-copy': navigator.clipboard.writeText(window._bugTxt || '').then(() => toast(T('📋 Copié', '📋 Copied')), () => {}); break;
    case 'cb-popup-restore': closeAll(); cbRestore.popup = true; cbRestore().finally(() => { cbRestore.popup = false; }); break;
    case 'fr-cheer': frCheer(b.dataset.c); break;
    case 'fr-thank': frThank(b.dataset.u, b.dataset.id); break;
    case 'lb-on': (async () => { try { const u = await fbSignIn(true, true); if (!u) return; S.settings.lbOn = true; S.settings.lbJ = 1; delete S.settings.lbOff; delete S.settings.lbDel; save(); await lbPush(); lbData = null; try { localStorage.removeItem(LBKEY); } catch (e) {} render(); } catch (e) { toast('⚠️ ' + e.message); } })(); break;
    case 'lb-off': S.settings.lbOn = false; S.settings.lbOff = 1; save(); try { localStorage.removeItem(LBKEY); } catch (e) {} lbData = null; (async () => { try { const u = firebase.auth().currentUser; if (u) await fbDb().collection('lb').doc(u.uid).delete(); } catch (e) {} })(); render(); break;
    case 'lb-tab': lbTab = b.dataset.t; lbData = null; render(); break;
    case 'lb-refresh': toast('↻'); lbLoad(true); break;
    case 'fr-refresh': toast('↻'); frLoad(true).then(() => { const bad = FRS().list.filter(f => f.err); if (bad.length) toast('⚠️ ' + bad.map(f => `${f.n} : ${f.err}`).join(' · ')); }); break;
    case 'pow-use': powUse(b.dataset.c); break;
    case 'tal-open': closeAll(); attrOpen(); break; // Talents : dans l'Arbre du héros
    case 'ct2': { const ct = ctCombat(), id = b.dataset.id, lv = attrLvl(); if (RuneliftV2.ctValid(ct, lv).includes(id) ? !RuneliftV2.ctCanDel(ct, id) : !ct[id] && !RuneliftV2.ctCanAdd(ct, id, lv)) break; if (ct[id]) delete ct[id]; else ct[id] = 1; saveHero(); RC = {}; DV++; attrRe(); break; }
    case 'rt-open': e.preventDefault(); S.settings.rtOpen = !S.settings.rtOpen; saveLocal(); attrRe(); break;
    case 'ct-pick': { const k = clsCur(), i = +b.dataset.i, j = +b.dataset.j; if (!k || attrLvl() < CT_LV[i]) break; const P = ctPick(k); P[i] = P[i] === j ? null : j; save(); RC = {}; DV++; render(); attrRe(); break; }
    case 'ct-done': closeAll(); RC = {}; render(); toast(T('Talents enregistrés', 'Talents saved')); break;
    case 'egg-info': eggInfo(); break;
    case 'bw-clear': { const ex = S.active && S.active.exercises[+b.dataset.e]; if (ex) { ex.sets.forEach(st => { if (!st.done || +b.dataset.s === ex.sets.indexOf(st)) setLiveWeight(st, ''); }); save(); } closeAll(); render(); break; }
    case 'gs-claim': gsClaim(); break;
    case 'gc-send': gcSend(); break;
    case 'gc-unmute': S.gmute = {}; save(); render(); break;
    case 'gc-rx': gcReact(b.dataset.k, +b.dataset.e, b.classList.contains('mine')); break;
    case 'gc-who': { const uid = b.dataset.u, nm = b.dataset.n, lastTx = gcLastOf(uid); modal(`<h2 style="margin-top:0">${esc(nm)}</h2><div class="menu"><button class="btn block" data-act="usr-rep" data-u="${esc(uid)}" data-n="${esc(nm)}" data-x="chat" data-t="${esc(lastTx)}">${ic('alert', 16)} ${T('Signaler ses messages', 'Report their messages')}</button><button class="btn block" data-act="gc-mute" data-u="${esc(uid)}">${T('Masquer ses messages', 'Hide their messages')}</button>${S.guild && S.guild.owner === S.guild.me ? `<p class="small muted" style="margin:6px 0">${T('Tu es le chef : tu peux aussi le retirer de la guilde dans Ma guilde.', 'You are the leader: you can also remove them from the guild in My guild.')}</p>` : ''}<button class="btn block" data-act="close">${T('Annuler', 'Cancel')}</button></div>`); break; }
    case 'gc-mute': { (S.gmute = S.gmute || {})[b.dataset.u] = 1; save(); closeModal(); gcRefresh(); toast(T('Messages masqués. Tu peux les réafficher en bas du chat.', 'Messages hidden. You can show them again at the bottom of the chat.')); break; }
    case 'q-full': toast(b.dataset.t || ''); break;
    case 'pow-open': closeAll(); attrOpen(); break;
    case 'pow-open-old': modal(`<div class="row between"><h2 style="margin:0">${T('Pouvoir de la semaine', 'Power of the week')}</h2><button class="btn sm" data-act="close">✕</button></div>${powRow()}`); break;
    case 'story-open': modal(`<div class="row between"><h2 style="margin:0">${T('Histoire de classe', 'Class story')}</h2><button class="btn sm" data-act="close">✕</button></div><div style="margin-top:10px">${storyFull()}</div>`); break;
    case 'eq-open': eqOpen(); break;
    case 'gtab': S.settings.gTab = b.dataset.k; saveLocal(); navAnim = false; render(); window.scrollTo(0, 0); break;
    case 'fr-pub': frPublish(true).then(() => toast(FRS().pending ? T('⚠️ L’opération a échoué. Réessaie.', '⚠️ That didn\'t work. Try again.') : T('✅ Ta carte est à jour', '✅ Your card is up to date'))); break;
    case 'start-express': startExpress(b.dataset.rid); break;
    case 'open-express': openExpress(b.dataset.rid); break;
    case 'start-exp-t': startExpressT(b.dataset.rid, +b.dataset.t); break;
    case 'title-set': S.settings.title = b.dataset.id; save(); armRefresh(); if (frOn()) frQueue(false); toast(b.dataset.id ? T(`🏷️ Titre : ${titleOf(b.dataset.id)}`, `🏷️ Title: ${titleOf(b.dataset.id)}`) : T('Titre retiré', 'Title removed')); break;
    case 'title-how': toast(T(`🔒 « ${b.dataset.t} » : débloque la médaille « ${b.dataset.h} »`, `🔒 “${b.dataset.t}”: unlock the medal “${b.dataset.h}”`)); break;
    case 'g-fold': { S.settings.gOpen = S.settings.gOpen || {}; S.settings.gOpen[b.dataset.id] = !S.settings.gOpen[b.dataset.id]; save(); render(); break; }
    case 'arm-tab': { armTab = b.dataset.t; armRefresh(true); b.scrollIntoView({inline: 'nearest', block: 'nearest', behavior: 'smooth'}); break; }
    case 'prestige': { break; const hu = hunter(); if (hu.lvl < 100) break; modal(`<h2>🌟 Prestige ${hu.p + 1}</h2>
      <p>${T(`Tu retournes au <b>niveau 1, ${huTitle('E')}</b>, et tu recommences l'ascension avec une étoile 🌟 à côté de ton niveau.`, `You go back to <b>level 1, ${huTitle('E')}</b>, and start the climb again with a 🌟 next to your level.`)}</p>
      <p class="small">✅ ${T('Tu gardes : médailles, classe, cosmétiques débloqués, titres, historique.', 'You keep: medals, class, unlocked cosmetics, titles, history.')}</p>
      <p class="small">🎁 ${T('Prestige 1 : cadre et emblème « Étoile du Prestige », aura « Chute d\'étoiles », titre « Renaissant ». Prestige 2, 3 et 5 : encore plus.', 'Prestige 1: “Prestige star” frame and emblem, “Starfall” aura, “Reborn” title. Prestige 2, 3 and 5: even more.')}</p>
      <div class="row" style="gap:8px;margin-top:12px"><button class="btn block" data-act="close">${T('Pas maintenant', 'Not now')}</button><button class="btn primary block" data-act="prestige-go">🌟 ${T('Confirmer', 'Confirm')}</button></div>`); break; }
    case 'prestige-go': { break; const hu = hunter(); if (hu.lvl < 100) break; S.prestige = (S.prestige || []).concat([{t: Date.now(), xp: hu.raw - (S.prestige || []).reduce((a, x) => a + (+x.xp || 0), 0)}]); RC = {}; DV++; saveHero(); closeModal();
      const n = S.prestige.length, o = document.createElement('div'); o.id = 'prestigeo';
      o.innerHTML = `<div class="awk"><div class="sysh">[ ${T('GUILDE', 'GUILD')} ]</div><div class="pbig">🌟</div><div class="awt" style="font-size:26px;letter-spacing:5px">PRESTIGE ${n}</div><div class="awn">${T('L\'ascension recommence.', 'The climb begins again.')}</div><div class="muted small awtap">${T('Touche pour continuer', 'Tap to continue')}</div></div>`;
      o.addEventListener('click', () => { o.remove(); render(); }); document.body.appendChild(o); confetti(200); if (S.settings.haptic !== false) haptic([80, 60, 80, 60, 400]); break; }
    case 'stat-info': { const K = {
      for: [T('Big 3', 'Big 3'), T('Tes vrais résultats (à ne pas confondre avec l\'attribut Force de ton personnage) : la somme de ton meilleur 1RM estimé au développé couché, au squat et au soulevé de terre (les 3 mouvements de base), en ' + U() + '.', 'Your real results (not the Strength attribute of your character): the sum of your best estimated 1RM on bench press, squat and deadlift, in ' + U() + '.')],
      end: [T('Heures', 'Hours'), T('Le temps total que tu as passé à t\'entraîner, en heures, toutes séances confondues.', 'The total time you have spent training, in hours, across all workouts.')],
      con: [T('Série', 'Streak'), T('Ta meilleure série de semaines consécutives avec au moins une séance.', 'Your best streak of consecutive weeks with at least one workout.')],
      med: [T('Médailles', 'Medals'), T('Le nombre de médailles que tu as débloquées sur le total disponible.', 'The number of medals you have unlocked out of the total available.')]}[b.dataset.k];
      if (K) modal(`<h2>${K[0]}</h2><p class="muted">${K[1]}</p><button class="btn primary block" data-act="close">OK</button>`); break; }
    case 'xp-info': modal(`<h2>${T('Comment gagner de l\'XP', 'How to earn XP')}</h2><p class="small" style="margin:0 0 6px">${T('L\'XP vient seulement de la salle :', 'XP comes only from the gym:')}</p><div class="xpl">${[[T('Séance', 'Workout'), 100], [T('Série', 'Set'), 5], [T('Record', 'Record'), 40]].map(([l, v]) => `<div class="row between"><span>${l}</span><b style="color:var(--ok)">+${v} XP</b></div>`).join('')}</div><p class="small muted">${T('Ta classe, tes talents, ton pouvoir, le bonus de retour et les week-ends double XP augmentent l\'XP de tes séances. Les coffres gagnés en séance et par un record contiennent aussi un bonus d\'XP.', 'Your class, talents, power, the welcome-back bonus and double XP weekends boost the XP of your workouts. Chests earned in a workout or from a record also hold an XP bonus.')}</p>
      <p class="small" style="margin:10px 0 6px">${T('Le reste rapporte de l’Or :', 'Everything else earns Gold:')}</p><div class="xpl">${[[T('Quête du jour', 'Daily quest'), GOLD.q], [T('Défi hebdomadaire', 'Weekly challenge'), '50-150'], [T('Boss du mois', 'Monthly bosses'), '150-400'], [T('Raid réussi', 'Raid cleared'), GOLD2.raid], [T('Défi gagné', 'Challenge won'), GOLD2.ch], [T('Médaille', 'Medal'), GOLD2.med], [T('Chapitre d\'histoire', 'Story chapter'), GOLD2.story]].map(([l, v]) => `<div class="row between"><span>${l}</span><b style="color:#f8cf4a">+${v} ${T('Or', 'Gold')}</b></div>`).join('')}</div><p class="small muted">${T('L\'XP gagnée avant ce changement reste à toi.', 'XP earned before this change stays yours.')}</p><button class="btn primary block" data-act="close">OK</button>`); break;
    case 'cos-set': S.settings.cos = S.settings.cos || {}; S.settings.cos[b.dataset.k] = b.dataset.id; save(); armRefresh(); if (frOn() && ['banner', 'emblem'].includes(b.dataset.k)) frQueue(false); if (b.dataset.k === 'cele') confetti(true); break;
    case 'cos-prev': cosPreview(b.dataset.kind, b.dataset.id); break;
    case 'ch-buy': { const x = rwList(b.dataset.kind).find(y => y.id === b.dataset.id); if (!x || !x.r || !x.r.fr || chOwned(x.r)) break; const pr = chPrice(x.r); if (goldN() < pr) { toast(T('Pas assez d\'Or', 'Not enough Gold')); break; }
      S.gold = goldN() - pr; (S.chOwn = S.chOwn || {})[chKey(x.r)] = 1; RC = {}; DV++; save(); closeModal(); confetti(80); toast(T(`« ${x.n[0]} » débloqué : équipe-le dans l'Armurerie`, `“${x.n[1]}” unlocked: equip it in the Armory`)); try { armRefresh(); } catch (e) { render(); } break; }
    case 'hero-big': heroBig(); break;
    case 'bl-st': blSet(document.getElementById('bl-' + b.dataset.g), b.dataset.s); break;
    case 'bl-all': document.querySelectorAll('#app .blc .bart, .modal .blc .bart').forEach(x => blSet(x, b.dataset.s)); break;
    case 'bl-hit': blHit(b.dataset.g); break;
    case 'bl-kill': blKill(b.dataset.k, +b.dataset.i); break;
    case 'set-eq': setEquip(b.dataset.id); break;
    case 'rv-eq': { eqItem(b.dataset.k, b.dataset.id); save(); RC = {}; DV++; if (frOn()) frQueue(false); toast(T('Équipé', 'Equipped')); closeModal(); if (['guild', 'profile'].includes(cur().v)) render(); break; }
    case 'gld-new': gldAsk('new'); break;
    case 'gld-join': gldAsk('join'); break;
    case 'gld-inv': gldInvite(); break;
    case 'lore-world': modal(`<div class="row between"><h2 style="margin:0">${T('Le monde d\'Aldrun', 'The world of Aldrun')}</h2><button class="btn sm" data-act="close">✕</button></div><p style="line-height:1.55">${T(LORE_WORLD[0], LORE_WORLD[1])}</p><p class="small muted">${T('Touche une classe pour lire son histoire.', 'Tap a class to read its story.')}</p>`, {id: 'lore'}); break;
    case 'gldl-ok': (async () => { const c = b.dataset.c; try { closeAll(); if (S.guild && S.guild.id !== c && typeof gldLeave === 'function') await gldLeave(true); await gldJoin(c); setRoot('guild'); render(); toast(T('Bienvenue dans la guilde!', 'Welcome to the guild!')); } catch (e) { toast(e.message || String(e)); } })(); break;
    case 'gld-invs': closeModal && closeModal(); gldInviteShare(); break;
    case 'gld-invf': { const g = S.guild; if (g) { gldPreAccept(b.dataset.c); chSend(b.dataset.c, {type: 'gi', gid: g.id, gn: g.name}); b.disabled = true; b.textContent = '✓'; toast(T('Invitation envoyée', 'Invite sent')); } break; }
    case 'diag-yes': diagAnswer(true); closeModal(); toast(T('Merci!', 'Thank you!')); break;
    case 'diag-no': diagAnswer(false); closeModal(); break;
    case 'gld-op-yes': gldOpAnswer(true); break;
    case 'gld-op-no': gldOpAnswer(false); break;
    case 'gi-ok': giAnswer(b.dataset.id, true); break;
    case 'gi-no': giAnswer(b.dataset.id, false); break;
    case 'gld-edit': gldEdit(); break;
    case 'gld-sync': gldSync(true).then(() => render()); toast(T('Mise à jour de la guilde…', 'Updating guild…')); break;
    case 'gld-leave': if (ask(T('Quitter la guilde? Ta contribution sera retirée du niveau de la guilde.', 'Leave the guild? Your contribution will be removed from the guild level.'))) gldLeave().then(() => { render(); toast(T('Tu as quitté la guilde.', 'You left the guild.')); }, e => toast(String(e && e.message || e))); break;
    case 'gld-kick': if (ask(T('Retirer ce membre de la guilde? Il ne pourra plus revenir.', 'Remove this member from the guild? They won\'t be able to come back.'))) gldKick(b.dataset.u).then(() => render(), e => toast(String(e && e.message || e))); break;
    case 'ag-day': { const k = b.dataset.k, hs = S.history.filter(h => dkey(new Date(h.date)) === k), dt = new Date(k + 'T12:00').toLocaleDateString(LOC(), {weekday: 'long', day: 'numeric', month: 'long'});
      toast(hs.length ? `${dt} · ${hs.map(h => h.routineName).join(', ')} · ${Math.round(hs.reduce((a, h) => a + sessVol(h), 0)).toLocaleString(LOC())} ${U()}` : `${dt} · ${T('repos', 'rest')}`); break; }
    case 'chest-open': chestOpen(b.dataset.id); break;
    case 'pot-bag': modal(potBag(true), {id: 'potm'}); break;
    case 'shop': shopOpen(); break;
    case 'rogue': RogueUI.open(); break;
    case 'inv-use': { const k = b.dataset.id; if (RaidFamiliars.hasItem(k) || !INV[k] || !invN(k) || invOn(k)) break; const wk = wkKey(new Date());
      if (k === 'sleeper') { const ws = dkey(weekStart(new Date())); if ((S.powWeeks || []).includes(ws) || S.history.some(h => dkey(weekStart(h.date)) === ws)) { toast(T('Ta semaine compte déjà : garde ta fiole pour une semaine difficile.', 'This week already counts: keep your vial for a tough week.')); break; } (S.powWeeks = S.powWeeks || []).push(ws); toast(T('Fiole du dormeur bue : ta série de semaines est protégée cette semaine.', 'Sleeper\'s vial drunk: your week streak is protected this week.')); }
      else if (k === 'scroll' && raidTacGone() && !(S.guild && S.guild.id)) { toast(T('Le Parchemin sert au raid de ta guilde : rejoins une guilde d’abord.', 'The Scroll is for your guild raid: join a guild first.')); break; }
      else if (k === 'scroll' && raidTacGone()) { const ok = r11Bonus(2); if (!ok) { toast(T('Ton énergie de raid est déjà pleine : garde ton parchemin.', 'Your raid energy is already full: keep your scroll.')); break; } toast(T('Parchemin lu : +2 énergie de raid.', 'Scroll read: +2 raid energy.')); } /* 5.2 */
      else if (k === 'scroll') { const B = S.raBon = S.raBon && S.raBon.wk === wk ? S.raBon : {wk, n: 0}; B.n += 5; const day = dkey(new Date()), days = B.days ||= {}; days[day] = (days[day] || 0) + 5; toast(T('Parchemin lu : +5 énergie de raid cette semaine.', 'Scroll read: +5 raid energy this week.')); }
      else if (k === 'rincense') { S.incense = 3; toast(T('Encens royal allumé : +150 % d\'éclats à ta prochaine séance.', 'Royal incense lit: +150% shards on your next workout.')); }
      else if (k === 'incense') { S.incense = 1; toast(T('Encens allumé : +50 % d\'éclats à ta prochaine séance.', 'Incense lit: +50% shards on your next workout.')); }
      else if (k === 'echo') { S.echo = 1; toast(T('Potion d\'écho bue : ton prochain coffre de séance aura un double.', 'Echo potion drunk: your next workout chest will have a twin.')); }
      S.inv[k] = invN(k) - 1; save(); confetti(50); potRe(); break; }
    case 'force-drink': { if (!(+S.forceN > 0) || forceOn()) break; S.forceN = +S.forceN - 1; S.forceU = Date.now() + FORCE_H * 3600e3; save(); confetti(60); toast(T('Élixir de force actif pendant 24 h.', 'Strength elixir active for 24 hours.')); potRe(); RC = {}; DV++; render(); break; }
    case 'shop-intro-x': S.shopIntro = 1; save(); render(); toast(T('Tu retrouves le marchand sur la fiche de ton personnage', 'Find the merchant on your character sheet')); break;
    case 'ghost-tap': ghostTap(); break;
    case 'barn-tap': { window.barnN = (window.barnN || 0) + 1; const L = [[1, 'Oui?', 'Yes?'], [3, 'Tu veux quelque chose?', 'You want something?'], [5, 'Arrête de me tapoter.', 'Stop poking me.'], [6, 'Je te préviens…', 'I\'m warning you…']].find(x => x[0] === window.barnN);
      if (L) toast(`Barnabé : « ${T(L[1], L[2])} »`);
      if (window.barnN >= 7) { window.barnN = 0; const wk = shopWeek().wk; if (S.barnDisc !== wk) { S.barnDisc = wk; save(); toast(T('Barnabé : « Bon, bon! Pour que tu me laisses tranquille : −15 % sur tout, cette semaine. »', 'Barnaby: "Fine, fine! If it makes you stop: −15% on everything, this week."')); shopRe(); } secretGet('barn', T('Titre secret : Ami de Barnabé.', 'Secret title: Barnaby\'s friend.')); }
      break; }
    case 'shop-ask': shopAsk(b.dataset.id); break;
    case 'shop-buy': shopBuy(b.dataset.id); break;
    case 'pot-fuse': {
      if (b.dataset.id) {
        const id = b.dataset.id, made = RaidFamiliars.craft(id, potN('luck'), {[id]: invN(id)}, potionMax(id));
        if (!made) break;
        pots().luck = made.vials; invAdd(id); save(); potRe();
        toast(T(`Fusion réussie · +1 ${INV[id].n[0]}`, `Combined · +1 ${INV[id].n[1]}`)); break;
      }
break; }
    case 'pcl-pick': closeAll(); attrOpen(); break;
    case 'at-u': { const A = attrSt(), k = b.dataset.k; if (!ATTR[k] || !A.cls || attrPts() - attrSpent() - atDT() <= 0) break; if (!A.pm) { A.pm = 'man'; saveHero(); } atD[k] = (atD[k] || 0) + 1; attrRe(); break; }
    case 'at-d': { const k = b.dataset.k; if (!(atD[k] > 0)) break; atD[k]--; if (!atD[k]) delete atD[k]; attrRe(); break; }
    case 'at-x': atD = {}; attrRe(); break;
    case 'at-ok': { const A = attrSt(), n = atDT(); if (!A.cls || !n || n > attrPts() - attrSpent()) { atD = {}; attrRe(); break; } Object.keys(atD).forEach(k => { if (ATTR[k]) A.p[k] = attrPl(k) + atD[k]; }); atD = {}; saveHero(); RC = {}; DV++; render(); attrRe(); toast(T(`${n} point${n > 1 ? 's' : ''} placé${n > 1 ? 's' : ''}`, `${n} point${n > 1 ? 's' : ''} placed`)); break; }
    case 'at-cls': { const A = attrSt(), k = b.dataset.k, was = A.cls; if (!PCL[k] || A.cls === k) break; if (!pclSwitch(k)) break; const mir = mirrorOn; mirrorOn = false; closeAll(); render(); if (!was) confetti(60); toast(T(`Ta classe : ${pclName(k)}`, `Your class: ${pclName(k)}`)); if (mir) heroMirror(); else if (attrPts() - attrSpent() > 0) setTimeout(attrOpen, 400); break; } /* 12.57.0 : le grimoire s'ouvre seulement s'il y a des points à placer ; 12.190.0 : choisie au Miroir, on y revient */
    case 'at-man': { const A = attrSt(); A.pm = 'man'; attrAuto(); saveHero(); RC = {}; if (Grimoire.live()) { Grimoire.refresh(); break; } render(); closeAll(); attrOpen(false, true); break; }
    case 'at-pm': { const A = attrSt(); A.pm = 'man'; attrAuto(); saveHero(); RC = {}; if (Grimoire.live()) { Grimoire.refresh(); break; } render(); closeAll(); attrOpen(false, true); break; }
    case 'at-free': { const A = attrSt(); if (!A.free) break; if (!ask(T('Replacer tous tes points gratuitement? Tu pourras les placer comme tu veux.', 'Respec all your points for free? You can place them however you like.'))) break; A.p = {}; delete A.free; A.freeUsed = 1; A.pm = 'man'; saveHero(); RC = {}; render(); closeAll(); attrOpen(); break; }
    case 'at-tx': txOpen(); break; /* 12.190.0 */
    case 'tip-cls': closeAll(); clsChoose(); break; /* 12.57.0 : la classe se choisit dès la première visite du Village */
    case 'at-det': S.settings.atDet = S.settings.atDet ? 0 : 1; save(); attrRe(); break;
    case 'at-evoopen': closeAll(); clsEvoOpen(); break;
    case 'at-evo': { const A = attrSt(), h = b.dataset.k, k = clsCur(); if (!clsCanEvo() || !PCL_HY.includes(h) || !h.includes(k)) break; if (!ask(T(`Évoluer en ${pclName(h)}?`, `Evolve into ${pclName(h)}?`))) break; A.from = k; A.cls = h; saveHero(); RC = {}; DV++; closeAll(); render(); confetti(80); notice(T(`Ta classe évolue : tu deviens ${pclName(h)}`, `Your class evolves: you are now a ${pclName(h)}`)); setTimeout(attrOpen, 400); break; }
    case 'at-stone': { const A = attrSt(); if (!(matN('soulStone') > 0) || !attrSpent()) break; if (!ask(T('Utiliser une Pierre d\'âme? Tous tes points placés te sont rendus. Ta classe ne change pas.', 'Use a Soul stone? All your placed points are refunded. Your class stays.'))) break; matAdd('soulStone', -1); A.p = {}; saveHero(); RC = {}; DV++; render(); closeAll(); attrOpen(); break; }
    case 'tree-reset': { const A = attrSt(); if (!attrSpent()) break; const how = A.free ? 'free' : matN('soulStone') > 0 ? 'stone' : 'gold'; if (how === 'gold' && goldN() < TREE_RESET) { toast(T('Pas assez d\'Or', 'Not enough Gold')); break; }
      if (!ask(how === 'gold' ? T(`Replacer tous tes points pour ${TREE_RESET} Or? Ta classe et tes talents ne changent pas.`, `Respec all your points for ${TREE_RESET} Gold? Your class and talents stay.`) : T('Replacer tous tes points? Ta classe et tes talents ne changent pas.', 'Respec all your points? Your class and talents stay.'))) break;
      if (how === 'free') { delete A.free; A.freeUsed = 1; } else if (how === 'stone') matAdd('soulStone', -1); else S.gold = goldN() - TREE_RESET; A.p = {}; A.pm = 'man'; atD = {}; saveHero(); RC = {}; DV++; render(); attrRe(); toast(T('Points rendus : place-les comme tu veux', 'Points refunded: place them however you like')); break; }
    case 'tr-story': e.preventDefault(); S.settings.trSt = !S.settings.trSt; saveLocal(); attrRe(); break;
    case 'at-look': S.settings.look = b.dataset.v === 'f' ? 'f' : 'm'; save(); closeAll(); render(); if (mirrorOn) heroMirror(); else attrOpen(); break;
    case 'at-skin': S.settings.skin = [1, 2, 3].includes(+b.dataset.v) ? +b.dataset.v : 0; save(); closeAll(); render(); if (mirrorOn) heroMirror(); else attrOpen(); break;
    case 'at-classes': mirrorOn = !!document.querySelector('.mirmodal'); attrClasses(); break;
    case 'pcl-look': S.settings.look = b.dataset.v === 'f' ? 'f' : 'm'; save(); closeAll(); render(); attrOpen(); break;
    case 'pcl-info': pclInfo(b.dataset.k); break;
    case 'lore-f': { const k = b.dataset.i, F = (() => { try { return FamVoice.fiche(k); } catch (e) { return null; } })(); if (F && COMP[k]) { const own = compSt().own[k], o = own ? compOfSp(k) : null; loreModal(`<div class="lorei"><img src="${o && o.st >= 0 ? o.img : compPic(k, 0)}" alt="" width="150" height="150" style="object-fit:contain"></div>`, T(...COMP[k].s), T(...F.lore)); } break; } /* 12.208.0 : légende du familier */
    case 'lore-c': { const k = b.dataset.i; if (CLS_LORE[k]) loreModal(`<div class="lorei">${pclImg(k, 150)}</div>`, pclName(k), T(CLS_LORE[k][0], CLS_LORE[k][1])); break; }
    case 'lore-b': { const i = +b.dataset.i; if (BOSS_LORE_L[i]) loreModal(`<div class="lorei">${bossArt(i)}</div>`, T(BOSSES[i][0], BOSSES[i][1]), T(BOSS_LORE_L[i][0], BOSS_LORE_L[i][1])); break; }
    case 'lore-r': { const i = +b.dataset.i; if (RAID_LORE[i]) loreModal(`<div class="lorei"><span class="bart"><img src="boss/rc${i}.webp" alt=""></span></div>`, T(RAID_BOSS[i][0], RAID_BOSS[i][1]).replace(/^./, c => c.toUpperCase()), T(RAID_LORE[i][0], RAID_LORE[i][1])); break; }
    case 'ibx': { const x = IBX[b.dataset.k]; if (x) modal(`<div class="row between"><h2 style="margin:0">${x[0]}</h2><button class="btn sm" data-act="close">✕</button></div><p style="line-height:1.55;margin:12px 0 4px">${x[1]}</p><button class="btn block" style="margin-top:12px" data-act="close">${T('Compris', 'Got it')}</button>`); break; }
    case 'chest-next': { const o = document.getElementById('chesto'); if (o) o.remove(); const c = chestsPending()[0]; if (c) chestOpen(c.id); break; }
    case 'chest-close': { const o = document.getElementById('chesto'); if (o) o.remove(); RC = {}; DV++; render(); break; }
    case 'cos-eq': { const k = b.dataset.kind, id = b.dataset.id; closeModal();
      if (k === 'title') { S.settings.title = id; toast(T(`🏷️ Titre : ${titleOf(id)}`, `🏷️ Title: ${titleOf(id)}`)); }
      else if (k === 'frame') S.settings.frame = id;
      else if (k === 'theme') { const t = REWARD_THEMES.find(x => x.id === id); if (t) { S.settings.theme = 'noir'; S.settings.accent = t.acc; S.settings.bg = t.bg; applyTheme(); } }
      else { S.settings.cos = S.settings.cos || {}; S.settings.cos[k] = id; }
      save(); armRefresh(); if (frOn() && ['title', 'frame', 'banner', 'emblem'].includes(k)) frQueue(false);
      if (k === 'cele') confetti(true); break; }
    case 'cos-try2': if (b.dataset.k === 'fx') setFx(document.querySelector('.modal .audemo') || b, false, b.dataset.id); else { celeForce = b.dataset.id; confetti(true); celeForce = null; } break;
    case 'cos-how': toast(T(`🔒 Se débloque avec : ${b.dataset.h}`, `🔒 Unlocks with: ${b.dataset.h}`)); break;
    case 'cos-try': confetti(true); break;
    case 'frame-set': S.settings.frame = b.dataset.id; save(); armRefresh(); if (frOn()) frQueue(false); break;
    case 'rtheme': { const t = REWARD_THEMES.find(x => x.id === b.dataset.id); if (!t) break; S.settings.theme = 'noir'; S.settings.accent = t.acc; S.settings.bg = t.bg; save(); applyTheme(); armRefresh(); toast(T(`🎨 Thème ${t.n[0]}`, `🎨 ${t.n[1]} theme`)); break; }
    case 'noop': toast(T('🔒 Monte de niveau pour le débloquer', '🔒 Level up to unlock it')); break;
    case 'pr-why': modal(`<div class="row between"><h2 style="margin:0">🏆 ${T('Tes records d\'aujourd\'hui', 'Today\'s records')}</h2><button class="btn sm" data-act="close">✕</button></div>
      <p class="small muted">${T('Pour réussir la quête : à ta prochaine séance, fais <b>ce qui est en vert</b> sur <b>un seul</b> exercice. C\'est tout!', 'To complete the quest: next workout, do <b>what is in green</b> on <b>just one</b> exercise. That\'s it!')}</p>${prExplain()}`); break;
    case 'hist-more': { const y = scrollY; histLim += 60; render(); window.scrollTo(0, y); break; }
    case 'ch-new': closeAll(); chNew(b.dataset.c, b.dataset.k, b.dataset.g); break;
    case 'ch-hist': chHist(); break;
    case 'rk-gld': e.preventDefault(); S.settings.rkGld = !S.settings.rkGld; saveLocal(); render(); break;
    case 'gld-all': gldAll = !gldAll; render(); break;
    case 'fr-rkall': frRkAll = !frRkAll; render(); break;
    case 'fr-feedmore': frFeedN += 6; render(); break;
    case 'ch-f': chDraft.f = b.dataset.c; chPaint(); break;
    case 'ch-k': if (CH_CREATE.includes(b.dataset.k)) { chDraft.k = b.dataset.k; chRead(); chDraft.d = chDurations(chDraft.k).reduce((a, x) => Math.abs(x - chDraft.d) < Math.abs(a - chDraft.d) ? x : a); chPaint(); } break;
    case 'ch-tab': chDraft.cu = b.dataset.mode === 'custom'; if (!chDraft.cu && !CH_PRE.some(x => x[0] === chDraft.k)) chDraft.k = 'race'; chPaint(); break;
    case 'cr-x': chRead(); if (CRS[b.dataset.x]) { chDraft.x = b.dataset.x; chDraft.n = CRS[chDraft.x].pre[1]; const i = $('#crn'); if (i) i.value = chDraft.n; chPaint(); } break;
    case 'cr-n': { const i = $('#crn'); if (i) i.value = b.dataset.n; chPaint(); break; }
    case 'cr-cam': crCam(b.dataset.id); break;
    case 'ggc-open': ggCamOpen(b.dataset.id); break;
    case 'ggc-lab': ggCamLab(); break;
    case 'ggc-try': closeModal(); ggCamOpen('', b.dataset.g); break;
    case 'ggc-go': case 'ggc-mute': case 'ggc-flip': ggCamAct(act); break;
    case 'gg-add': { const x = ggMine().find(y => y.c.id === b.dataset.id), i = document.getElementById('gga-' + b.dataset.id), v = Math.round(+(i && i.value) || 0); if (!x) break; if (!(v > 0) || v > 999) { toast(T('Entre un nombre', 'Enter a number')); break; }
      const A = S.gageAdd = S.gageAdd || {}; A[x.c.id] = (+A[x.c.id] || 0) + v; save(); ggCheck(); const y = ggMine().find(z => z.c.id === x.c.id); if (y && !y.st) toast(T(`Gage : ${ggFmt(y.g, y.p)}`, `Forfeit: ${ggFmt(y.g, y.p)}`)); render(); break; }
    case 'gg-done': { const x = ggPending().find(y => y.c.id === b.dataset.id); if (!x || !ask(T(`Tu as fait ton gage : ${ggName(x.g)}?`, `Did you do your forfeit: ${ggName(x.g)}?`))) break; (S.gageSelf = S.gageSelf || {})[x.c.id] = 1; ggCheck(); ggSendPending(); render(); break; }
    case 'ch-g': if (GG[b.dataset.g] || b.dataset.g === 'x') { chDraft.g = b.dataset.g; chPaint(); } break;
    case 'ch-d': { const v = +b.dataset.d; if (chDurations(chDraft.k).includes(v)) { chDraft.d = v; chPaint(); } break; }
    case 'ch-tx': chTaunt(b.dataset.id, b.dataset.e); break;
    case 'ch-b': { const v = +b.dataset.b; if (BET_OPTS.includes(v) && v <= goldN()) { chDraft.b = v; chPaint(); } break; }
    case 'ch-go': { const fr = FRS(); if (!chDraft || !fr.list.some(f => f.c === chDraft.f && !f.gone)) { toast(T('Choisis un ami', 'Pick a friend')); break; }
      if (chActive() >= CH_ACT) { toast(T('Tu as déjà 3 défis en cours', 'You already have 3 active challenges')); break; }
      if (!CH_CREATE.includes(chDraft.k) || !chDurations(chDraft.k).includes(chDraft.d)) break; chRead();
      const race = chDraft.k === 'race' ? {x: chDraft.x, n: crTarget()} : null, gx = chDraft.g === 'x' ? safeIn(chDraft.gx.trim().slice(0, 60)) : '';
      if (race && !crOk(race)) { toast(T(`Entre un nombre entre 1 et ${CRS_MAX}`, `Enter a number between 1 and ${CRS_MAX}`)); break; }
      if (chDraft.g === 'x' && !gx) { toast(T('Écris ton gage, ou choisis « Pas de gage »', 'Write your forfeit, or pick “No forfeit”')); break; } if (gx && wMask(gx) !== gx) { toast(T('Ce gage contient un mot refusé. Change-le.', 'This forfeit contains a blocked word. Change it.')); break; }
      const bet = 0; /* économie v2 : plus de mises d'Or (les mises déjà en cours se règlent avec betCheck) */ if (bet > goldN()) { toast(T('Pas assez d\'Or pour cette mise', 'Not enough Gold for this bet')); break; }
      const now = new Date(); fr.ch = fr.ch || []; const cid = 'c' + uid(); if (bet) betEsc(cid, bet); fr.ch.push({id: cid, to: chDraft.f, k: chDraft.k, ...(gx ? {gx} : GG[chDraft.g] && chDraft.g !== 'no' ? {g: chDraft.g} : {}), ...(race || {}), ...(bet ? {b: bet} : {}), ...(chDraft.d !== 7 ? {d: chDraft.d} : {}), from: now.toISOString(), until: new Date(+now + 10 * 864e5).toISOString(), v: 4});
      save(); closeAll(); render(); frQueue(true); chSend(chDraft.f, {type: 'ch', id: cid, k: chDraft.k}); toast(T('⚔️ Défi envoyé! Il commence dès que ton ami accepte.', '⚔️ Challenge sent! It starts as soon as your friend accepts.')); break; }
    case 'ch-ok': { if (chActive() >= CH_ACT) { toast(T(`Tu as déjà ${CH_ACT} défis en cours : termine-en un avant d'accepter.`, `You already have ${CH_ACT} challenges running: finish one before accepting.`)); break; } { const c0 = chList().find(x => x.id === b.dataset.id), bt = betOf(c0); if (bt) { if (goldN() < bt) { toast(T(`Il te faut ${bt} Or pour accepter cette mise`, `You need ${bt} Gold to accept this bet`)); break; } if (!(S.betEsc || {})[c0.id]) betEsc(c0.id, bt); const frb = FRS(); (frb.chB = frb.chB || {})[c0.id] = bt; } } const fr = FRS(); fr.chOk = fr.chOk || {}; fr.chOk[b.dataset.id] = new Date().toISOString(); const c = chList().find(x => x.id === b.dataset.id); NOTIFS().forEach(n => { if (n.key === 'ch:' + b.dataset.id) { n.read = true; n.done = 'ok'; } }); save(); render(); frQueue(true); if (c) chSend(c.by, {type: 'cha', id: c.id, k: c.k}); { const dd = (c && +c.d) || 7; toast(T(`⚔️ Défi accepté! ${dd} jour${dd > 1 ? 's' : ''}, que le meilleur gagne.`, `⚔️ Challenge accepted! ${dd} day${dd > 1 ? 's' : ''}, may the best win.`)); } break; }
    case 'ch-no': { const e0 = (S.betEsc || {})[b.dataset.id]; if (!ask(e0 && !e0.done ? T(`Abandonner ce défi? Ta mise de ${e0.b} Or sera perdue.`, `Quit this challenge? Your ${e0.b} Gold bet will be lost.`) : T('Refuser ce défi?', 'Decline this challenge?'))) break; if (e0 && !e0.done) { e0.done = 'quit'; } const fr = FRS(), c = chList().find(x => x.id === b.dataset.id); fr.chNo = fr.chNo || []; fr.chNo.push(b.dataset.id); NOTIFS().forEach(n => { if (n.key === 'ch:' + b.dataset.id) { n.read = true; n.done = 'no'; } }); save(); render(); frQueue(true); if (c) chSend(c.by, {type: 'chn', id: c.id, k: c.k}); break; }
    case 'fr-cm': frCmOpen(b.dataset.c, b.dataset.s); break;
    case 'fr-cm-send': { const t = (($('#cmin') || {}).value || '').trim().slice(0, 200); if (!t) break; if (!S.settings.ugcOk) { ugcGate().then(ok => { if (ok && b.isConnected) onClickAct({target: b}); }); break; } const fr = FRS();
      if (!frOn()) { toast(T('💡 Active le partage pour que tes amis voient tes commentaires', '💡 Turn on sharing so friends see your comments')); break; }
      fr.cm = fr.cm || []; fr.cm.push({to: b.dataset.c, s: b.dataset.s, t, d: new Date().toISOString(), ...(b.dataset.r ? {r: b.dataset.r.slice(0, 40)} : {})}); save(); closeModal(); frCmOpen(b.dataset.c, b.dataset.s); render(); frQueue(true); break; }
    case 'fr-cm-rep': closeModal(); frCmOpen(b.dataset.c, b.dataset.s, b.dataset.n); break;
    case 'fr-cm-del': { const fr = FRS(); if (!ask(T('Supprimer ce commentaire?', 'Delete this comment?'))) break; fr.cm = (fr.cm || []).filter(x => !(x.to === b.dataset.c && x.s === b.dataset.s && (x.d || '') === b.dataset.d)); save(); closeModal(); frCmOpen(b.dataset.c, b.dataset.s); render(); frQueue(true); break; }
    case 'fr-likers': frLikersOpen(b.dataset.c, b.dataset.s); break;
    case 'usr': usrMenu(b.dataset.u, b.dataset.n, b.dataset.x, b.dataset.t); break;
    case 'usr-rep': usrReport(b.dataset.u, b.dataset.n, b.dataset.x, b.dataset.t); break;
    case 'rep-send': repSend(b.dataset.k); break;
    case 'ai-rep-send': aiRepSend(b.dataset.k); break;
    case 'ugc-ok': ugcDone(true); break;
    case 'ugc-no': ugcDone(false); break;
    case 'ugc-rules': ugcRulesShow(); break;
    case 'hlth-ok': hlthOk(); closeModal(); render(); break;
    case 'hlth-show': hlthNote(true); break;
    case 'usr-blk': if (ask(T(`Bloquer ${b.dataset.n || 'cette personne'}?`, `Block ${b.dataset.n || 'this person'}?`))) { closeAll(); usrBlock(b.dataset.u, b.dataset.n); render(); } break;
    case 'usr-unblk': closeAll(); usrUnblock(b.dataset.u); render(); break;
    case 'fr-more': { const k = b.dataset.k; if (FRX.has(k)) FRX.delete(k); else FRX.add(k); render(); break; }
    case 'fr-now': FRS().noW = b.checked; save(); frQueue(false); break;
    case 'fr-hide': { const fr = FRS(), id = b.dataset.id; fr.hide = fr.hide || []; const i = fr.hide.indexOf(id); if (i >= 0) fr.hide.splice(i, 1); else fr.hide.push(id); save(); render(); frQueue(false); break; }
    case 'fr-react': { const fr = FRS(), {c, s, e} = b.dataset; fr.re = fr.re || []; const i = fr.re.findIndex(x => x.to === c && x.s === s);
      if (i >= 0 && fr.re[i].e === e) fr.re.splice(i, 1); else { if (i >= 0) fr.re.splice(i, 1); fr.re.push({to: c, s, e, d: new Date().toISOString()}); }
      save();
      if (b.classList.contains('lk')) { const on = fr.re.some(x => x.to === c && x.s === s); b.classList.toggle('on', on); b.dataset.e = on ? fr.re.find(x => x.to === c && x.s === s).e : '🔥'; const n = [...new Set(Object.values(frReacts(c, s)).flat())].length, sp = b.querySelector('span'); if (sp) sp.textContent = n || ''; if (on) { b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); } if (!b.closest('.modal')) setTimeout(render, 450); }
      else { const row = b.closest('.row'); if (row && b.closest('.modal')) { const tmp = document.createElement('div'); tmp.innerHTML = frReactRow({c}, {id: s}); const nw = tmp.firstElementChild; row.replaceWith(nw); try { iconize(nw); } catch (e2) {} } else render(); }
      if (S.settings.haptic !== false) haptic(15);
      if (frOn()) frQueue(true); else if (!fr.nagRe) { fr.nagRe = 1; save(); setTimeout(() => toast(T('💡 Active le partage pour que tes amis voient tes réactions', '💡 Turn on sharing so friends see your reactions')), 400); } break; }
    case 'fr-who': { const me = b.dataset.c === 'me' || b.dataset.c === FRS().file, c = me ? 'me' : b.dataset.c;
      const f = me ? frMe().f : FRS().list.find(x => x.c === c), d = me ? frMe().d : frData[c] && frData[c].d; if (!f) break;
      const items = frFeed(c), nS = (d && d.s || []).length;
      modal(`<button class="fsx frx" data-act="close" aria-label="${T('Fermer', 'Close')}">${ic('x', 18)}</button>
        <div class="frhero${GAME() && d && d.hu ? bannerCls(d.hu.b) : ''}${GAME() && d && d.hu && SETC[d.hu.s] ? ' hsetf' : ''}" style="text-align:center;margin-top:-8px${GAME() && d && d.hu && SETC[d.hu.s] ? ';--sc:' + SETC[d.hu.s].c : ''}">${d && d.av ? `<img src="${d.av}" alt="" style="width:110px;height:110px;border-radius:50%;object-fit:cover;border:3px solid var(--accent)">` : `<span class="frav" style="width:110px;height:110px;font-size:44px">${esc(((d && d.name) || f.n || '?')[0].toUpperCase())}</span>`}
          <h2 style="margin:8px 0 2px">${esc((d && d.name) || f.n || '')} ${GAME() && d && d.hu ? emblemOf(d.hu.e, true) : ''} ${GAME() ? seasonTrophies(d) : ''}</h2>${GAME() && d && d.hu ? `<div style="margin:2px 0 6px">${frLv(d, true)}</div>` : ''}
          ${d ? `<p class="small muted" style="margin:0">🔥 ${d.wk || 0} ${T('sem. de suite', 'weeks in a row')} · ${nS} ${T('séance' + (nS > 1 ? 's' : ''), 'workout' + (nS > 1 ? 's' : ''))} · ${(d.p || []).length} 📸</p>` : ''}${frBossRow(d)}</div>${me ? '' : ggWith(c)}
        <div style="margin-top:12px">${items.length ? items.map(frPost).join('') : `<p class="muted center">${T('Rien de partagé pour l\'instant.', 'Nothing shared yet.')}</p>`}</div>
        ${me ? `<button class="btn block" data-act="fr-code" style="margin-top:8px">${T('Mon code ami', 'My friend code')}</button>` : `<button class="btn primary block" data-act="ch-new" data-c="${f.c}" style="margin-top:8px">⚔️ ${T('Défier', 'Challenge')} ${esc((d && d.name) || f.n || '')}</button><button class="btn block" data-act="fr-del" data-c="${f.c}" style="color:var(--bad);margin-top:8px">${T('Retirer de mes amis', 'Remove friend')}</button>`}`);
      if (!me && fbIs(c)) { const sh = document.querySelector('.modal:last-child .sheet') || document.querySelector('.sheet'); if (sh) sh.insertAdjacentHTML('beforeend', `<div class="row" style="gap:8px;margin-top:8px"><button class="btn sm" style="flex:1" data-act="usr-rep" data-u="${c.slice(3)}" data-n="${esc((d && d.name) || f.n || '')}" data-x="profile">${T('Signaler', 'Report')}</button><button class="btn sm" style="flex:1;color:var(--bad)" data-act="usr-blk" data-u="${c.slice(3)}" data-n="${esc((d && d.name) || f.n || '')}">${T('Bloquer', 'Block')}</button></div>`); }
      setTimeout(phFill, 0); break; }
    case 'fr-del': { const fr = FRS(); fr.list = fr.list.filter(x => x.c !== b.dataset.c); fr.re = (fr.re || []).filter(x => x.to !== b.dataset.c); delete frData[b.dataset.c]; frSaveCache(); save(); closeAll(); render(); if (frOn()) frQueue(false); fbAllowSync(); fbWatch(); break; }
    case 'cv-kind': { cv.k = clK = b.dataset.k; const y = scrollY, sl = ($('.cd-kinds') || {}).scrollLeft || 0; render(); window.scrollTo(0, y); const kk = $('.cd-kinds'); if (kk) kk.scrollLeft = sl; if (cv.k === 'sport' && !sportChoisi()) sportSheet(); /* premier toucher : choisir le sport */ break; }
    case 'med-dur': medSet({dur: +b.dataset.v}); render(); break;
    case 'med-bell': { const L = MED_BELLS.map(x => x[0]), i = L.indexOf(medPref().bell); medSet({bell: L[(i + 1) % L.length]}); if (medPref().bell !== 'none') medBell(.6); render(); break; }
    case 'med-snd': medSndMenu(); break;
    case 'med-sndpick': medSet({snd: b.dataset.v}); closeModal(); render(); break;
    case 'med-go': medStart('free'); break;
    case 'md-new': openMedEdit(); break;
    case 'md-edit': openMedEdit(b.dataset.id); break;
    case 'md-go': medMy(b.dataset.id); break;
    case 'md-day': { const id = b.dataset.id; if (id === 'mf') medStart('free'); else if (id.startsWith('br_')) medStart(id.slice(3)); else medMy(id); break; }
    case 'md-kind': mdD.kind = b.dataset.v; if (mdD.kind !== 'free' && mdD.dur === 0) mdD.dur = 5; mdDraw(); break;
    case 'md-dur': mdD.dur = +b.dataset.v; mdDraw(); break;
    case 'md-snd': mdD.snd = b.dataset.v; mdDraw(); break;
    case 'md-save': { const m = {...mdD, n: String(mdD.n || '').trim().slice(0, 40) || mdAuto()}; delete m.isNew; S.meds = S.meds || []; const i = S.meds.findIndex(x => x.id === m.id); if (i >= 0) S.meds[i] = m; else S.meds.push(m); save(); closeAll(); render(); toast(T('Méditation enregistrée', 'Meditation saved')); break; }
    case 'md-del': S.meds = (S.meds || []).filter(x => x.id !== mdD.id); save(); closeAll(); render(); break;
    case 'cdp-new': openCdpEdit(); break;
    case 'cdp-edit': openCdpEdit(b.dataset.id); break;
    case 'cdp-go': cdpGo(b.dataset.id); break;
    case 'cdp-k': case 'cdp-tpl': case 'cdp-add': case 'cdp-addblk': case 'cdp-rm': case 'cdp-save': case 'cdp-del': cdpAct(act, b); break;
    case 'cl-next': { const c = S.active && S.active.cl; if (c && c.ws) { cdpNext(c, clMs(), clKm()); save(); clTick(); } break; }
    case 'pl-open': openPlan(b.dataset.k); break;
    case 'day-edit': dayEdit = !dayEdit; render(); break;
    case 'day-pv': dayPv(b.dataset.k, b.dataset.id); break;
    case 'day-tog': { const h = S.settings.dayHide = (S.settings.dayHide || []).slice(), k = b.dataset.k, i = h.indexOf(k); if (i >= 0) h.splice(i, 1); else h.push(k); save(); render(); break; }
    case 'pl-mode': case 'pl-day': case 'pl-rm': case 'pl-mv': plAct(act, b); break;
    case 'med-br': medStart(b.dataset.k); break;
    case 'med-g': medStart('g_' + b.dataset.k); break;
    case 'med-pause': medPauseTog(); break;
    case 'med-now': if (medp && medp.prep) { ensureAudio(); medBegin(); } break;
    case 'med-aud': medAudOpen(); break;
    case 'med-trk': medSet({snd: b.dataset.v}); if (medp && !medp.done) { if (medp.run) { ensureAudio(); MedAmb.swap(); if (!MedAmb.on() && MedAmb.has()) MedAmb.play(); } else MedAmb.stop(); } medAudDraw(); break;
    case 'med-vib': medSet({vib: !medPref().vib}); medDraw(true); break;
    case 'med-end': medFinish(false); break;
    case 'med-x': if (medp && !medp.done) medExitAsk(); else closeAll(); break;
    case 'med-xfin': closeModal(); medFinish(false); break;
    case 'med-quit': closeAll(); medStop(); break;
    case 'ah-open': go('ahist', {k: b.dataset.k}); break;
    case 'ah-per': { const st = ahS(b.dataset.k); st.p = b.dataset.v; if (st.p !== 'month') { const n = new Date(); if (st.p === 'week') { st.y = n.getFullYear(); st.mo = n.getMonth(); } } render(); break; }
    case 'ah-met': ahS(b.dataset.k).m = b.dataset.v; render(); break;
    case 'ah-mo': { const st = ahS(b.dataset.k), d = new Date(st.y, st.mo + +b.dataset.d, 1); st.y = d.getFullYear(); st.mo = d.getMonth(); st.sel = null; if (st.p === 'week') st.p = 'month'; render(); break; }
    case 'ah-day': { const st = ahS(b.dataset.k); st.sel = st.sel === b.dataset.d ? null : b.dataset.d; const y = scrollY; render(); window.scrollTo(0, y); break; }
    case 'cv-mode': cv.mode = b.dataset.m; render(); break;
    case 'cv-save': cvSave(); break;
    case 'me-edit': closeAll(); openOnboard('edit'); break;
    case 'me-sex': window._meSex = b.dataset.s; b.parentNode.querySelectorAll('.btn').forEach(x => x.classList.toggle('primary', x === b)); break;
    case 'me-ok': saveMe(); break;
    case 'pimg-cam': case 'pimg-alb': { // le champ fichier est ajouté à la page : sinon certains téléphones (iPhone, WebView Android) ne préviennent jamais quand la photo est choisie
      const cb = window._pimgCb; closeModal(); document.querySelectorAll('input.pimgin').forEach(x => x.remove());
      const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.className = 'pimgin'; i.style.cssText = 'position:fixed;left:-9999px;top:0;width:1px;height:1px;opacity:0';
      if (act === 'pimg-cam') i.setAttribute('capture', window._pimgFront ? 'user' : 'environment');
      const done = () => { const f = i.files && i.files[0]; setTimeout(() => i.remove(), 1000); if (f && cb) cb(f); };
      i.addEventListener('change', done); document.body.appendChild(i); i.click(); break; }
    case 'rt-upd': applyRoutineUpdate(); break;
    case 'rt-keep': { window._rtUpd = null; const c = $('#rtupd'); if (c) c.innerHTML = `<span class="small muted">✅ ${T('Routine gardée comme avant. Les changements restent dans cette séance seulement.', 'Routine kept as it was. The changes stay in this workout only.')}</span>`; break; }
    case 'h2r': h2rModal([b.dataset.hid]); break;
    case 'h2r-sel': h2rModal([...selH]); break;
    case 'h2r-ok': h2rApply(); break;
    case 'h2r-latest': h2rLatest(); break;
    case 'h2r-after-import': closeAll(); go('history'); setTimeout(h2rLatest, 200); break;
    case 'selh-t': { const id = b.dataset.hid; selH.has(id) ? selH.delete(id) : selH.add(id); render(); selHBar(); break; }
    case 'selh-end': selHEnd(); break;
    case 'selh-del': { const n = selH.size; if (!n || !ask(T(`Supprimer ${n} séance${n > 1 ? 's' : ''} de ton historique?`, `Delete ${n} workout${n > 1 ? 's' : ''} from your history?`))) break; snap(); [...selH].filter(id => S.gk && S.gk['w' + id] != null || (S.xpb || []).some(x => x.id === id)).forEach(forgetSession); /* une par une : l'Or et l'XP de ces séances repartent aussi */ hTomb([...selH]); S.history = S.history.filter(x => !selH.has(x.id)); RC = {}; DV++; PC = {}; prcMemo = null; save(); selHEnd(); undoToast(T(`🗑 ${n} séance${n > 1 ? 's' : ''} supprimée${n > 1 ? 's' : ''}`, `🗑 ${n} workout${n > 1 ? 's' : ''} deleted`)); break; }
    case 'selx-start': closeAll(); selXStart(b.dataset.k, b.dataset.id); break;
    case 'selx-t': { if (e.target.closest('.handle')) break; const id = b.dataset.id; selX.ids.has(id) ? selX.ids.delete(id) : selX.ids.add(id); render(); selXBar(); break; }
    case 'selx-all': { const all = selXAll(); if (all.every(id => selX.ids.has(id))) selX.ids.clear(); else all.forEach(id => selX.ids.add(id)); render(); selXBar(); break; }
    case 'selx-del': selXDelete(); break;
    case 'selx-end': selXEnd(); break;
    case 'chr-open': chrOpen(true); break;
    case 'chr-toggle': chrTog(); haptic(15); break;
    case 'chr-zero': closeModal(); chr = {acc: 0, start: null, laps: []}; chrSave(); if (!(tmp && !tmp.done) && !(medp && !medp.done)) tmWakeOff(); chrDraw(true); if (cur().v === 'timers') render(); else updRunbars(); break;
    case 'chr-lap': { if (!chr.start) break; const t = chrNow(), prev = chr.laps.length ? chr.laps[chr.laps.length - 1].t : 0; chr.laps.push({t, d: t - prev}); chrSave(); haptic(15); chrDraw(true); break; }
    case 'chr-reset': chr = {acc: 0, start: null, laps: []}; chrSave(); tmWakeOff(); chrDraw(true); break;
    case 'cpick': openColorPicker(b.dataset.k); break;
    case 'pg': { PGS[b.dataset.k] = (PGS[b.dataset.k] || 0) + +b.dataset.d; if (b.dataset.k.startsWith('arm:')) armRefresh(true); else { const y = scrollY; render(); window.scrollTo(0, y); } break; }
    case 'cl-kind': clK = cv.k = b.dataset.k; { const y = scrollY; render(); window.scrollTo(0, y); } break;
    case 'cl-gpsopt': clGpsOn = !clGpsOn; { const y = scrollY; render(); window.scrollTo(0, y); } break;
    case 'cl-start': clK = cv.k; clStart(clK, clGpsOn); break;
    case 'cl-pause': { const c = S.active && S.active.cl; if (!c) break; if (c.pat) { (c.pz = c.pz || []).push([c.pat, Date.now()]); c.pms = (c.pms || 0) + Date.now() - c.pat; c.pat = 0; clLast = null; } else { c.pat = Date.now(); try { clPull(); CardioTrack.cut(clTrGet()); } catch (e) {} } save(); clTick(); break; }
    case 'cl-finish': if (ask(T('Terminer la séance cardio?', 'Finish the cardio session?'))) clFlush().then(() => clFinish()); break;
    case 'cd-sum': cdSumOpen(b.dataset.id); break;
    case 'cd-share': cdShare(b.dataset.id); break;
    case 'cl-cancel': if (ask(T('Abandonner cette séance cardio? Rien ne sera enregistré.', 'Discard this cardio session? Nothing will be saved.'))) { S.active = null; clStop(); clTrDrop(); save(); stopTimer(); setRoot('cardio'); render(); } break;
    case 'gcust': secEdit = 'g'; { const y = scrollY; render(); window.scrollTo(0, y); } break;
    case 'pfcust': secEdit = 'pf'; { const y = scrollY; render(); window.scrollTo(0, y); } break;
    case 'sec-done': secEdit = null; { const y = scrollY; render(); window.scrollTo(0, y); } break;
    case 'sec-hide': case 'sec-show': { const [c, id] = b.dataset.s.split(':'), k = SECCFG[c].hide, h = (S.settings[k] || []).filter(x => x !== id); if (act === 'sec-hide') h.push(id); S.settings[k] = h; save(); const y = scrollY; render(); window.scrollTo(0, y); break; }
    case 'pf-vis': { const h = S.settings.pfHide = (S.settings.pfHide || []).filter(x => x !== b.dataset.id); if (!b.checked) h.push(b.dataset.id); save(); render(); break; }
    case 'pf-mv': { const o = pfOrder(), i = o.indexOf(b.dataset.id), j = i + +b.dataset.d; if (j >= 0 && j < o.length) { [o[i], o[j]] = [o[j], o[i]]; S.settings.pfOrder = o; save(); closeModal(); render(); pfCustom(); } break; }
    case 'gc-vis': { const h = S.settings.gHide = (S.settings.gHide || []).filter(x => x !== b.dataset.id); if (!b.checked) h.push(b.dataset.id); save(); render(); break; }
    case 'gc-mv': { const o = gSecOrder(), i = o.indexOf(b.dataset.id), j = i + +b.dataset.d; if (j >= 0 && j < o.length) { [o[i], o[j]] = [o[j], o[i]]; S.settings.gOrder = o; save(); closeModal(); render(); gCustom(); } break; }
    case 'med-f': medFilter = b.dataset.f; Object.keys(PGS).forEach(k => { if (k.startsWith('med:')) PGS[k] = 0; }); render(); break;
    case 'rpe-open': rpeOpen(+b.dataset.e, +b.dataset.s); break;
    case 'rpe-set': {
      const ei = +b.dataset.e, si = +b.dataset.s, set = S.active?.exercises?.[ei]?.sets?.[si];
      const value = b.dataset.v === '' ? '' : +b.dataset.v;
      if (!set || (value !== '' && !RPE_VALUES.includes(value))) break;
      set.rpe = value;
      save();
      closeModal();
      render();
      document.querySelector(`[data-act="rpe-open"][data-e="${ei}"][data-s="${si}"]`)?.focus({preventScroll:true});
      break;
    }
    case 'boss-fold': e.preventDefault(); if (S.active) { S.active.bossOpen = !S.active.bossOpen; saveLocal(); render(); } break;
    case 'wo-invis': invisTog(); break;
    case 'sh-yes': shPick(true); break;
    case 'sh-no': shPick(false); break;
    case 'ai-age-ok': aiGateAct(true); break;
    case 'hcons-ok': hconsPick(true); break;
    case 'hcons-no': hconsPick(false); break;
    case 'hcons-off': hconsOff(); break;
    case 'ai-age-no': aiGateAct(false); break;
    case 'focus-tog': focusOn = !focusOn; focusKeep(); focusEx = null; focusWakeSet(focusOn); render(); window.scrollTo(0, 0); break;
    case 'f-go': focusEx = +b.dataset.e; render(); break;
    case 'f-nav': { const A2 = S.active; if (!A2) break; const c0 = focusEx != null ? focusEx : Math.max(0, curEx()); focusEx = Math.max(0, Math.min(A2.exercises.length - 1, c0 + +b.dataset.d)); render(); break; }
    case 'boss-fill': { const A3 = S.active, e3 = A3 && A3.exercises[+b.dataset.e]; if (!e3) break;
      const s3 = e3.sets.find(x => !x.done && x.t !== 'W');
      if (!s3) { toast(T('Toutes tes séries sont faites. Ajoute une série pour tenter l\'épreuve.', 'All your sets are done. Add a set to try the trial.')); break; }
      setLiveWeight(s3, String(b.dataset.w)); s3.r = String(b.dataset.r); save(); render();
      toast(T(`☠ ${b.dataset.w} × ${b.dataset.r} mis dans ta prochaine série`, `☠ ${b.dataset.w} × ${b.dataset.r} put in your next set`)); break; }
    case 'f-step': { const A2 = S.active; if (!A2) break; const s2 = A2.exercises[ei].sets[si], k2 = b.dataset.k, tm2 = isTimed(A2.exercises[ei]);
      const step = k2 === 'w' ? (+S.settings.inc > 0 ? +S.settings.inc : U() === 'kg' ? 2.5 : 5) : tm2 ? 5 : 1;
      const base = s2[k2] === '' || s2[k2] == null ? (k2 === 'r' ? +s2.ph || 0 : 0) : +String(s2[k2]).replace(',', '.') || 0;
      const sn = A2.exercises[ei].name; if (k2 === 'w' && sideOf(sn)) { const b0 = +wShow(sn, s2.w) || 0, st2 = U() === 'kg' ? 1.25 : 2.5; setLiveWeight(s2, wSave(sn, String(Math.max(0, Math.round((b0 + +b.dataset.d * st2) * 100) / 100))), 'side'); save(); render(); break; }
      const value = String(Math.max(0, Math.round((base + +b.dataset.d * step) * 100) / 100));
      if (k2 === 'w') setLiveWeight(s2, value, 'total'); else s2[k2] = value;
      save(); render(); break; }
    case 'cmp-m': cmpM = +b.dataset.m; render(); break;
    case 'bigtimer': bigTimerOpen(); break;
    case 'q-tog': S.settings.qOpen = !(S.settings.qOpen === true); save(); render(); break;
    case 'mr-pick': mrSel = mrSel === b.dataset.m ? null : b.dataset.m; render(); break;
    case 'frs-login': fbSignIn(true, true).then(() => frSearch()).catch(e => toast(T('Connexion annulée', 'Sign-in cancelled'))); break;
    case 'noel-egg': noelPrendre(); break;
    case 'comp-info': compInfo(); break;
    case 'comp-pet': { const z = document.querySelector('#cpinfo [data-pet]'); if (z) { const sc = z.closest('.cpfscroll'); if (sc) sc.scrollTop = 0; petAuto(z); } break; }
    case 'enc-sup': encSupSet(b.dataset.k); break;
    case 'enc-who': encTripWho = b.dataset.k; Village.refugeTab('trip'); break;
    case 'enc-go': encTripGo(b.dataset.k); break;
    case 'enc-take': encTripTake(); break;
    case 'bf-tro': trfSet(b.dataset.n); break;
    case 'bf-goal': monTake('g'); break;
    case 'bf-chest': monTake('c'); break;
    case 'po-tab': posteTab(b.dataset.b, b.dataset.k); break;
    case 'enc-form': encFormPick(b.dataset.k, +b.dataset.i); break;
    case 'enc-tab': Village.refugeTab(b.dataset.k); break;
    case 'upd-go': if (UPD.ready) updWoGo(); else updApply(); break;
    case 'upd-x': UPD.hid[b.dataset.k] = 1; updDraw(); break;
    case 'upd-apk': { toast(T('Le téléchargement commence. Touche ensuite le fichier pour installer la mise à jour. Tes données sont conservées.', 'The download is starting. Then tap the file to install the update. Your data is kept.')); const a = document.createElement('a'); a.href = APK_URL; a.target = '_blank'; a.rel = 'noopener'; a.dataset.ext = '1'; document.body.appendChild(a); a.click(); a.remove(); UPD.hid.a = 1; updDraw(); break; }
    case 'upd-check': checkUpdate(true); break;
    case 'ver-tap': { window._vt = (window._vt || 0) + 1; clearTimeout(window._vtT); window._vtT = setTimeout(() => window._vt = 0, 2500); if (window._vt >= 7) { window._vt = 0; S.settings.lab = true; save(); render(); labOpen(); } else if (window._vt >= 4) toast(T(`Encore ${7 - window._vt}…`, `${7 - window._vt} more…`)); break; }
    case 'lab': labOpen(); break;
    case 'lab-ghost': if (S.settings.lab && GHOST_ART) labGhost(); break;
    case 'lab-garde': if (S.settings.lab) { closeAll(); GardeUI.open(); } break;
    case 'lab-ghost-cancel': labGhostRun = null; ghostPaint(cur()); break;
    case 'lab-cls': labCls(); break;
    case 'lab-c': labC[b.dataset.k] = b.dataset.k === 'lv' ? +b.dataset.v : b.dataset.v; labCls(); break;
    case 'lab-chests': labChests(); break;
    case 'lab-chest': { const r = +b.dataset.r || 0, C = CHR[r]; chestOpen(null, {id: 'lab' + r, t: Date.now(), rar: r, xp: C[6][0], gold: GOLD_CH[r], open: false}); break; }
    case 'lab-set': labSel[b.dataset.k] = b.dataset.k === 'bl' ? +b.dataset.v : b.dataset.v; labOpen(); break;
    case 'lab-choose': compChoose(true); break;
    case 'comp-choose': closeAll(); compChoose(false); break;
    case 'comp-sel': { const k = b.dataset.k; chFav = chFav.includes(k) ? [] : [k]; compChoose(); break; }
    case 'comp-hatch': compHatch(); break;
    case 'comp-pick': compPick(b.dataset.k); break;
    case 'lab-evo': { const z = compFake(labSel.sp, labSel.bl < 0 ? 0 : labSel.bl, 'happy'), a = z.st <= 0 ? compFake(labSel.sp, -1, 'happy') : compFake(labSel.sp, SBL[z.st - 1], 'happy'); compEvolve(a, {...z, fake: 1}); break; }
    case 'lab-off': labGhostRun = null; S.settings.lab = false; save(); closeModal(); render(); break;
    case 'comp-evo': if (window._cpEvo) { const [a, z] = window._cpEvo; window._cpEvo = null; b.remove(); compEvolve(a, z); } break;
    case 'comp-name': { const c = compSt(), me = c.own[c.act]; if (!me || !$('#compnm')) break; const v = famNameOk($('#compnm').value); if (!v) break; me.n = v; save(); closeModal(); render(); toast(T('Nom enregistré', 'Name saved')); break; }
    case 'comp-ren': famRename(b.dataset.k); break; /* 12.190.0 */
    case 'comp-renok': { const me = compSt().own[b.dataset.k], f = $('#famnm'); if (!me || !f) break; const v = famNameOk(f.value); if (v) me.n = v; else delete me.n; save(); closeModal(); if (document.getElementById('cpinfo')) { closeModal(); compInfo(); } render(); Village.refresh('refuge'); toast(T('Nom enregistré', 'Name saved')); break; }
    case 'fold-ex': foldEx = +b.dataset.e; foldPaint(); { const t = document.getElementById('wex' + foldEx); if (t) t.scrollIntoView({block: 'start', behavior: 'smooth'}); } break;
    case 'remind-test': remindTest(); break;
    case 'mythm': { const t = myThemes().find(x => x.id === b.dataset.id); if (t) thmApply(t); break; }
    case 'mythm-save': {
      askText(T('Nom de ton thème :', 'Name your theme:'), T('Mon thème', 'My theme') + ' ' + (myThemes().length + 1), {max: 30}).then(v => { const n = (v || '').trim(); if (!n) return;
        myThemes().push({id: uid(), n: n.slice(0, 30), ...thmNow(), ...thmSwatch()}); save(); render(); toast(T('🎨 Thème enregistré', '🎨 Theme saved')); }); break; }
    case 'mythm-menu': { const t = myThemes().find(x => x.id === b.dataset.id); if (!t) break;
      modal(`<h2>🎨 ${esc(t.n)}</h2><div class="menu" style="margin-top:10px">
        <button class="btn block" data-act="mythm-upd" data-id="${t.id}">🔄 ${T('Remplacer par mes couleurs actuelles', 'Replace with my current colors')}</button>
        <button class="btn block" data-act="mythm-ren" data-id="${t.id}">✏️ ${T('Renommer', 'Rename')}</button>
        <button class="btn danger block" data-act="mythm-del" data-id="${t.id}">🗑 ${T('Supprimer', 'Delete')}</button>
        <button class="btn block" data-act="close">${T('Annuler', 'Cancel')}</button></div>`); break; }
    case 'mythm-upd': { const t = myThemes().find(x => x.id === b.dataset.id); if (t) Object.assign(t, thmNow(), thmSwatch()); save(); closeAll(); render(); toast(T('🎨 Thème mis à jour', '🎨 Theme updated')); break; }
    case 'mythm-ren': { const t = myThemes().find(x => x.id === b.dataset.id); if (!t) break; askText(T('Nouveau nom :', 'New name:'), t.n, {max: 30}).then(v => { const n = (v || '').trim(); if (n) { t.n = n.slice(0, 30); save(); } closeAll(); render(); }); break; }
    case 'mythm-del': { snap(); S.settings.myThemes = myThemes().filter(x => x.id !== b.dataset.id); save(); closeAll(); render(); undoToast(T('Thème supprimé', 'Theme deleted')); break; }
    case 'cp-set': { [cpS.hh, cpS.s, cpS.v] = rgb2hsv(hex2rgb(b.dataset.c)); cpDraw(true); break; }
    case 'cp-ok': cpApply(); break;
    case 'cp-cancel': cpRestore(); closeAll(); break;
    case 'gd-connect': gdConnect(); break;
    case 'wl-cb': closeModal(); cbEnable(); break;
    case 'wl-gd': window._wlGd = Date.now(); closeModal(); gdConnect(); setTimeout(maybeTourMain, 16000); break;
    case 'rec-hide': S.settings.recHide = 1; save(); render(); break;
    case 'hc-on': (async () => { if (!HC()) return; let r; try { r = await HC().request(); } catch (e) { toast('⚠️ ' + T(`${HCN()} indisponible`, `${HCN()} unavailable`)); return; } hcSt = Object.assign(hcSt || {available: true}, {granted: r.granted || []}); if (!(r.granted || []).length) { toast(T(`Accès refusé dans ${HCN()}`, `Access denied in ${HCN()}`)); render(); return; } S.settings.hc = true; save(); render(); const n = await hcSyncAll(), w = await hcWeights(); render(); toast(T(`❤️ ${HCN()} activé · ${n} séance${n > 1 ? 's' : ''} envoyée${n > 1 ? 's' : ''}${w ? ` · ${w} poids reçu${w > 1 ? 's' : ''}` : ''}`, `❤️ ${HCN()} on · ${n} workout${n !== 1 ? 's' : ''} sent${w ? ` · ${w} weight${w > 1 ? 's' : ''} received` : ''}`)); })(); break;
    case 'wear-refresh': wearSt = null; wearPush(true); render(); break;
    case 'hc-off': S.settings.hc = false; save(); render(); toast(T(`${HCN()} désactivé`, `${HCN()} turned off`)); break;
    case 'hc-sync': hcSyncAll().then(n => toast(T(`❤️ ${n} séance${n > 1 ? 's' : ''} envoyée${n > 1 ? 's' : ''} à ${HCN()}`, `❤️ ${n} workout${n !== 1 ? 's' : ''} sent to ${HCN()}`))); break;
    case 'hc-settings': if (HC()) HC().openSettings().catch(() => {}); hcSt = null; break;
    case 'gd-push': gdSync(true).then(() => { render(); toast(S.gd && S.gd.err ? '⚠️ ' + S.gd.err : T('☁️ Sauvegardé dans Google Drive', '☁️ Saved to Google Drive')); }); break;
    case 'gd-restore': gdRestore(); break;
    case 'gd-restore-ok': try { gdRestoreData(window._gdData); } catch (e) { toast('⚠️ ' + e.message); } break;
    case 'gd-keep': closeAll(); gdPush(true).then(() => { render(); toast(T('☁️ Sauvegarde remplacée par ce téléphone', '☁️ Backup replaced with this phone')); }); break;
    case 'gd-off': if (ask(T('Arrêter la sauvegarde Google Drive sur ce téléphone? (la sauvegarde reste dans ton Drive)', 'Stop Google Drive backup on this phone? (the backup stays in your Drive)'))) { const t = gdTok(); try { localStorage.removeItem(GDKEY); if (t && window.google) google.accounts.oauth2.revoke(t, () => {}); } catch (e) {} S.gd = {}; saveLocal(); render(); } break;
    case 'delf-all': { const f = b.dataset.f; snap(); const ids = new Set(S.routines.filter(r => inFolder(r, f)).map(r => r.id)); S.routines = S.routines.filter(r => !ids.has(r.id)); if (S.schedule) S.schedule = S.schedule.map(x => ids.has(x) ? '' : x); dropFolder(f); save(); closeAll(); render(); undoToast(T(`🗑 « ${f} » supprimé`, `🗑 “${f}” deleted`)); break; }
    case 'delf-move': { const f = b.dataset.f, to = $('#delf-to').value; snap(); S.routines.forEach(r => { if (inFolder(r, f)) r.folder = to; }); if (!(S.folders || []).includes(to)) S.folders.push(to); dropFolder(f); save(); closeAll(); render(); undoToast(T(`🗑 « ${f} » supprimé, routines dans « ${to} »`, `🗑 “${f}” deleted, routines moved to “${to}”`)); break; }
    case 'sel-start': selStart(b.dataset.f); break;
    case 'sel-end': selEnd(); break;
    case 'sel-r': { if (e.target.closest('.handle')) break; const id = b.dataset.rid; selR.has(id) ? selR.delete(id) : selR.add(id); render(); selBar(); break; }
    case 'sel-f': { const rs = S.routines.filter(r => inFolder(r, b.dataset.f)), all = rs.every(r => selR.has(r.id)); rs.forEach(r => all ? selR.delete(r.id) : selR.add(r.id)); render(); selBar(); break; }
    case 'sel-del': selDelete(); break;
    case 'sel-move': selMove(); break;
    case 'sel-move-to': selMoveTo(b.dataset.f); break;
    case 'sel-move-new': askText(T('Nom du nouveau dossier :', 'New folder name:'), '', {max: 40}).then(v => { const nf = (v || '').trim(); if (nf) selMoveTo(nf); }); break;
    case 'ai-guide': if (obSt && obSt.mode === 'demo') { toast(T('Dans l\'aperçu, rien n\'est importé', 'Nothing is imported in the preview')); break; } aiGuide(b.dataset.k, b.dataset.f || null); break;
    case 'aig-open': { const g = AI_KINDS[aiG && aiG.k], base = AI_URL[b.dataset.ai]; if (!g || !base) break; const t = g.prompt();
      if (!t) { toast(T('Aucune séance dans les 30 derniers jours', 'No workouts in the last 30 days')); break; }
      const q = encodeURIComponent(t), url = b.dataset.ai !== 'gemini' && q.length < 6000 ? base + '?q=' + q : base;
      try { window.open(url, '_blank', 'noopener'); } catch (e) {}
      copy(t); aiG.copied = true; const el = $('#aig'); if (el) el.innerHTML = aiGuideBody(); break; }
    case 'aig-copy': { const g = AI_KINDS[aiG && aiG.k]; if (!g) break; const t = g.prompt(); if (!t) { toast(T('Aucune séance dans les 30 derniers jours', 'No workouts in the last 30 days')); break; } copy(t); aiG.copied = true; const el = $('#aig'); if (el) el.innerHTML = aiGuideBody(); break; }
    case 'aig-paste': { const g = AI_KINDS[aiG.k]; closeAll(); openPaste('', aiG.folder || null); if (navigator.clipboard && navigator.clipboard.readText) navigator.clipboard.readText().then(t => { const ta = $('#pasteTa'); if (ta && t && /ROUTINE|DOSSIER|FOLDER/i.test(t)) { ta.value = t; ta.dispatchEvent(new Event('input')); } }).catch(() => {}); break; }
    case 'xfer-open': modal(`<div class="row between"><h2 style="margin:0">📥 ${T('Importer d\'une autre appli', 'Import from another app')}</h2><button class="btn sm" data-act="close">✕</button></div><div style="margin-top:10px">${importHelp()}</div>`); break;
    case 'acc-del': closeAll(); openDelAccount(); break;
    case 'acc-del-go': delAccount(b); break;
    case 'frhint-hide': S.settings.frHintHide = true; save(); render(); break;
    case 'xfer-hide': S.settings.xferHide = true; save(); render(); break;
    case 'ios-hint-off': S.settings.iosHintOff = true; save(); closeAll(); break;
    case 'ios-install': iosHint(); break;
    case 'tour': tourReplay(b.dataset.k || 'main'); break;
    case 'pre-restore': { const L = b.dataset.k === 't' ? TM_PRESETS : ST_PRESETS; S.settings.hidePre = hidPre().filter(id => !L.some(x => x.id === id)); save(); render(); toast(T('↺ Remis', '↺ Restored')); break; }
    case 'fold-reo': closeAll(); openFolderReo(); break;
    case 'news': openNews(true); break;
    case 'pcode': openPasteCode(b.dataset.k); break;
    case 'pcode-ok': pasteCodeOk(); break;
    case 'pcode-clip': navigator.clipboard.readText().then(t => { $('#pcode').value = t; }).catch(() => toast(T('Colle avec un appui long dans la case', 'Long-press the box to paste'))); break;
    case 'tm-go': if (b.dataset.id === 'st_free') stFreeGo(); else startTimerRun(b.dataset.id); break;
    case 'stf-set': { const c = stfCfg(); c[b.dataset.f] = +b.dataset.v; S.settings.stFree = c; save(); const el = $('#stfree'); if (el) el.outerHTML = stfCard(); break; }
    case 'stf-go': stFreeGo(); break;
    case 'stf-tog': { stfOpen = !stfOpen; const el = $('#stfree'); if (el) el.outerHTML = stfCard(); break; }
    case 'st-newmenu': openStNewMenu(); break;
    case 'stn-pick': { const a = b.dataset.a, k = b.dataset.k; closeModal(); setTimeout(() => fakeAct(a, k ? {k} : {}), 0); break; }
    case 'vid-import': openVidImport(b.dataset.k); break;
    case 'vid-copy': copy(vidPrompt(vidK)); break;
    case 'vid-clip': navigator.clipboard.readText().then(t => { const a = $('#vidta'); if (a) { a.value = t; vidPv(t); } }).catch(() => toast(T('Appuie longuement dans la zone et fais « Coller »', 'Long-press the box and choose “Paste”'))); break;
    case 'vid-type': if (vidD) { vidD.type = b.dataset.v === 'workout' ? 'workout' : 'stretch'; vidDraw(); } break;
    case 'vid-rm': if (vidD) { vidD.items.splice(+b.dataset.i, 1); vidDraw(); } break;
    case 'vid-side': if (vidD && vidD.items[+b.dataset.i]) { vidD.items[+b.dataset.i].sides = !vidD.items[+b.dataset.i].sides; vidDraw(); } break;
    case 'vid-save': vidSave(); break;
    case 'tm-resume': if (tmp && !tmp.done) tmShow(); else if (S.syncInterval) startTimerRun('', S.syncInterval); break;
    case 'tm-new': openTmEdit(null); break;
    case 'tm-newmenu': openTmNewMenu(); break;
    case 'tmn-pick': { const a = b.dataset.a, k = b.dataset.k; closeModal(); setTimeout(() => fakeAct(a, k ? {k} : {}), 0); break; }
    case 'tm-share': { const t = tmAll().find(x => x.id === b.dataset.id); if (t) { const c = JSON.parse(JSON.stringify(t)); c.n = tmN(t); c.blocks = JSON.parse(JSON.stringify(tmBlocks(t))); ['prep', 'rounds', 'steps', 'skipLast', 'cool'].forEach(k => delete c[k]); delete c.id; shareItem('t', [c], c.n); } break; }
    case 'tm-menu': { const t = tmAll().find(x => x.id === b.dataset.id), own = (S.timers || []).some(x => x.id === t.id);
      modal(`<div class="sh-menu"><h2 style="margin-top:0">${esc(tmN(t))}</h2>
        <button class="sh-opt" data-act="tm-share" data-id="${t.id}"><span class="sh-oic">${ic('share', 20)}</span><span class="sh-rn"><b>${T('Partager', 'Share')}</b></span></button>
        ${own ? `<button class="sh-opt" data-act="tm-edit" data-id="${t.id}"><span class="sh-oic">${ic('pencil', 20)}</span><span class="sh-rn"><b>${T('Modifier', 'Edit')}</b></span></button>` : ''}
        <button class="sh-opt" data-act="tm-copy" data-id="${t.id}"><span class="sh-oic">${ic('copy', 20)}</span><span class="sh-rn"><b>${own ? T('Dupliquer', 'Duplicate') : T('Dupliquer et modifier', 'Duplicate and edit')}</b></span></button>
        <button class="sh-opt sh-danger" data-act="tm-del" data-id="${t.id}"><span class="sh-oic">${ic('trash', 20)}</span><span class="sh-rn"><b>${T('Supprimer', 'Delete')}</b></span></button>
        <button class="btn block" data-act="close" style="margin-top:6px">${T('Annuler', 'Cancel')}</button></div>`); break; }
    case 'tm-edit': { const t = (S.timers || []).find(x => x.id === b.dataset.id); closeAll(); openTmEdit(t); break; }
    case 'tm-copy': { const t = JSON.parse(JSON.stringify(tmAll().find(x => x.id === b.dataset.id))); t.id = 'tm' + uid(); t.n = tmN(t) + T(' (copie)', ' (copy)'); t.blocks = JSON.parse(JSON.stringify(tmBlocks(t))); closeAll(); openTmEdit(t); break; }
    case 'tm-del': { snap(); if (TM_PRESETS.some(x => x.id === b.dataset.id)) hidPre().push(b.dataset.id); S.timers = (S.timers || []).filter(x => x.id !== b.dataset.id); save(); closeAll(); render(); undoToast(T('Minuteur supprimé', 'Timer deleted')); break; }
    case 'tm-mode': { const s = tmDraft.blocks[+b.dataset.b].steps[+b.dataset.i]; s.mode = b.dataset.v; renderTmEdit(); break; }
    case 'tm-step': { const s = tmDraft.blocks[+b.dataset.b].steps[+b.dataset.i], d = +b.dataset.d;
      if (s.mode === 'reps') s.reps = Math.max(1, (+s.reps || 1) + d); else { const st = +s.sec >= 120 ? 15 : +s.sec >= 30 ? 5 : 1; s.sec = Math.max(1, (+s.sec || 0) + d * st); } renderTmEdit(); break; }
    case 'tm-type': { const s = tmDraft.blocks[+b.dataset.b].steps[+b.dataset.i];
      if (s.mode === 'reps') askText(T('Nombre de répétitions :', 'Number of reps:'), s.reps, {num: 1, max: 4}).then(x => { const v = parseInt(x, 10); if (v > 0) { s.reps = v; renderTmEdit(); } });
      else askText(T('Durée (min:s, ex. 1:30) :', 'Duration (min:s, e.g. 1:30):'), mmss(+s.sec), {max: 8}).then(x => { const m = String(x || '').trim().match(/^(\d+)(?::(\d{1,2}))?$/); if (m) { s.sec = Math.max(1, m[2] != null ? +m[1] * 60 + +m[2] : +m[1]); renderTmEdit(); } });
      break; }
    case 'tm-colmenu': { const bi = b.dataset.b, i = b.dataset.i; modal(`<h2>🎨 ${T('Couleur', 'Color')}</h2><div class="chips">${TM_COL.concat(['#d81b60', '#2e7d32', '#37474f', '#000000']).map(c => `<button class="chip" data-act="tm-col" data-b="${bi}" data-i="${i}" data-c="${c}" style="background:${c};width:44px;height:44px;padding:0;border:2px solid #fff3"></button>`).join('')}</div>`); break; }
    case 'tm-col': tmDraft.blocks[+b.dataset.b].steps[+b.dataset.i].c = b.dataset.c; closeModal(); renderTmEdit(); break;
    case 'tm-dup': { const st = tmDraft.blocks[+b.dataset.b].steps; st.splice(+b.dataset.i + 1, 0, JSON.parse(JSON.stringify(st[+b.dataset.i]))); renderTmEdit(); break; }
    case 'tm-rm': { const bl = tmDraft.blocks[+b.dataset.b]; bl.steps.splice(+b.dataset.i, 1); if (!bl.steps.length && tmDraft.blocks.length > 1) tmDraft.blocks.splice(+b.dataset.b, 1); else if (!bl.steps.length) bl.steps.push(TMS(T('Travail', 'Work'), 30, '#0a8f45')); renderTmEdit(); break; }
    case 'tm-add': { const st = tmDraft.blocks[+b.dataset.b].steps; st.push(Object.assign(TMS(T('Étape', 'Step') + ' ' + (st.length + 1), 30, TM_COL[st.length % TM_COL.length]), {mode: 'time', reps: 10})); renderTmEdit(); break; }
    case 'tm-breps': { const bl = tmDraft.blocks[+b.dataset.b]; bl.reps = Math.max(1, Math.min(99, (+bl.reps || 1) + +b.dataset.d)); renderTmEdit(); break; }
    case 'tm-addblock': tmDraft.blocks.push({reps: 1, steps: [Object.assign(TMS(T('Récupération', 'Cool down'), 60, '#5b6470'), {mode: 'time', reps: 10})]}); renderTmEdit(); break;
    case 'tm-bmenu': { const bi = +b.dataset.b, bl = tmDraft.blocks[bi]; modal(`<h2>${T('Bloc', 'Block')} ${bi + 1}</h2><div class="menu">
      <button class="btn block" data-act="tm-bskip" data-b="${bi}">${ic(bl.skipLast ? 'checksq' : 'square', 16)} ${T('Ne pas faire la dernière étape à la fin du bloc (ex. le dernier repos)', 'Skip the last step at the end of the block (e.g. last rest)')}</button>
      <button class="btn block" data-act="tm-bdup" data-b="${bi}">⧉ ${T('Dupliquer le bloc', 'Duplicate block')}</button>
      ${bi > 0 ? `<button class="btn block" data-act="tm-bmove" data-b="${bi}" data-d="-1">↑ ${T('Monter le bloc', 'Move block up')}</button>` : ''}${bi < tmDraft.blocks.length - 1 ? `<button class="btn block" data-act="tm-bmove" data-b="${bi}" data-d="1">↓ ${T('Descendre le bloc', 'Move block down')}</button>` : ''}
      ${tmDraft.blocks.length > 1 ? `<button class="btn danger block" data-act="tm-bdel" data-b="${bi}">${T('Supprimer le bloc', 'Delete block')}</button>` : ''}<button class="btn block" data-act="close">${T('Fermer', 'Close')}</button></div>`); break; }
    case 'tm-bskip': { const bl = tmDraft.blocks[+b.dataset.b]; bl.skipLast = !bl.skipLast; closeModal(); renderTmEdit(); break; }
    case 'tm-bdup': { const bi = +b.dataset.b; tmDraft.blocks.splice(bi + 1, 0, JSON.parse(JSON.stringify(tmDraft.blocks[bi]))); closeModal(); renderTmEdit(); break; }
    case 'tm-bmove': { const bi = +b.dataset.b, j = bi + +b.dataset.d, B = tmDraft.blocks; [B[bi], B[j]] = [B[j], B[bi]]; closeModal(); renderTmEdit(); break; }
    case 'tm-bdel': tmDraft.blocks.splice(+b.dataset.b, 1); closeModal(); renderTmEdit(); break;
    case 'tm-done': tmDoneStep(); break;
    case 'tm-save': { if (!$('#tmedbox')) break; ['prep', 'rounds', 'steps', 'skipLast', 'cool'].forEach(k => delete tmDraft[k]); S.timers = S.timers || []; const i = S.timers.findIndex(x => x.id === tmDraft.id); if (i >= 0) S.timers[i] = tmDraft; else S.timers.unshift(tmDraft); save(); tmDraft = null; closeAll(); render(); toast(T('⏱ Minuteur enregistré', '⏱ Timer saved')); break; }
    case 'tm-x': if (tmp && !tmp.done) tmExitAsk(); else closeAll(); break;
    case 'tm-quit': stopTimerRun(); closeAll(); break;
    case 'tm-sub15': case 'tm-add15': if (tmp && !tmp.seq[tmp.i].reps) { const d = act === 'tm-add15' ? 15 : -15; if (tmp.paused != null) tmp.paused = Math.max(1000, tmp.paused + d * 1000); else tmp.end = Math.max(Date.now() + 1000, tmp.end + d * 1000); tmp.dur = Math.max(1, (tmp.dur || tmp.seq[tmp.i].sec) + d); tmSave(); tmDraw(false); } break;
    case 'tm-pause': tmPauseTog(); break;
    case 'tm-next': if (tmp) { if (tmp.i + 1 >= tmp.seq.length) tmFinish(); else tmGoto(tmp.i + 1); } break;
    case 'tm-prev': if (tmp) tmGoto(Math.max(0, (tmp.end - Date.now()) / 1000 < tmp.seq[tmp.i].sec - 2 ? tmp.i : tmp.i - 1)); break;
    case 'ob-google': if (obSt && obSt.mode === 'demo') { obSt.u = {demo: 1}; obSt.i = 1; obRender(); break; } obGoogle(); break;
    case 'first-save': firstSave(b); break;
    case 'sv-no': S.settings.svNo = 1; saveLocal(); { const c = b.closest('.svcard'); if (c) c.remove(); } break;
    case 'ob-try': if (obSt) { obSt.i = 1; obRender(); } break; // essai sans compte : la connexion se propose après la 1re séance
    case 'ag-login': agLogin(); break;
    case 'ag-later': agLater = Date.now() + 15 * 60e3; { const g = document.getElementById('authgate'); if (g) g.remove(); } break;
    case 'ob-noacc': obSt.i = 1; obRender(); break;
    case 'ob-back': obCollect(); obSt.i = Math.max(0, obSt.i - 1); if (obSt.steps[obSt.i] === 'home' && obSt.steps.includes('back')) obSt.steps = ['home', 'prof', 'toi', 'obj', 'style', 'prog', 'ready']; obRender(); break;
    case 'ob-later': obClose(); break;
    case 'ob-cancel-toi': {
      if (obSt?.steps[obSt.i] !== 'toi') break;
      if (obSt.mode === 'edit' || obSt.i === 0) obClose();
      else { obSt.i--; obRender(); }
      break;
    }
    case 'ob-skip': obSt.i++; obRender(); break;
    case 'ob-end': if (obSt) obFinish(b.dataset.go); break;
    case 'ob-next': obCollect(); if (obSt.steps[obSt.i] === 'prof' && !obSt.d.name.trim()) { toast(T('Entre ton nom', 'Enter your name')); break; }
      if (obSt.steps[obSt.i] === 'pseudo' && hOk !== obSt.d.h && obSt.mode !== 'demo') { toast(H_RE.test(obSt.d.h || '') ? T('Choisis un pseudo disponible', 'Pick an available username') : T('3 caractères minimum', '3 characters minimum')); break; } if (obSt.i >= obSt.steps.length - 1) obFinish(); else { obSt.i++; obRender(); window.scrollTo && document.getElementById('ob').scrollTo(0, 0); } break;
    case 'ob-seg': { obCollect(); const k = b.dataset.k, v = b.dataset.v; if (k === 'unit' && v !== obSt.d.unit && +obSt.d.w > 0) obSt.d.w = Math.round(obSt.d.w * (v === 'kg' ? 1 / 2.20462 : 2.20462) * 10) / 10; obSt.d[k] = k === 'game' ? v === '1' : k === 'days' ? +v : v; obRender(); break; }
    case 'ob-avatar': obCollect(); pickImage(async f => { try { obSt.d.avatar = await shrinkImg(f, 240, .82); obRender(); } catch (e) { toast('⚠️ ' + e.message); } }, true); break;
    case 'ob-restore': { const done = () => { obClose(); try { frLoad(); } catch (e) {} }; cbRestore(false).then(done, done); break; }
    case 'ob-fresh': if (!ask(T('Repartir à zéro? Ta sauvegarde en ligne sera remplacée par ce nouveau carnet vide à la fin.', 'Start fresh? Your online backup will be replaced by this new empty log at the end.'))) break; obSt.steps = ['home', 'prof', 'toi', 'obj', 'style', 'prog', 'ready']; obSt.i = 1; obRender(); break;
    case 'ob-edit': closeAll(); openOnboard('edit'); break;
    case 'ob-demo': closeAll(); openOnboard('demo'); break;
    case 'wl-lang': if (obSt && obSt.mode === 'demo') { S.settings.lang = b.dataset.v; obRender(); break; } if (b.dataset.v !== (isEN() ? 'en' : 'fr')) { S.settings.lang = b.dataset.v; save(); location.reload(); } break;
    case 'wl-game': S.settings.game = b.dataset.v === '1'; save(); b.parentElement.querySelectorAll('.btn').forEach(x => x.classList.toggle('on', x === b)); break;
    case 'wl-unit': convertWeightUnit(b.dataset.v); b.parentElement.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); break;
    case 'wl-eff': S.settings.effort = b.dataset.v; S.settings.failDefault = b.dataset.v === 'fail'; save(); b.parentElement.querySelectorAll('.btn').forEach(x => x.classList.toggle('on', x === b)); break;
    case 'wl-ok': { const n = (($('#wlname') || {}).value || '').trim(); if (n) S.settings.name = n; S.settings.onboarded = true; save(); closeAll(); render(); toast(T(`💪 Bienvenue ${n}!`, `💪 Welcome ${n}!`).replace(' !', '!')); break; }
    case 'st-go': startStretch(b.dataset.id); break;
    case 'st-ex': stExOpen(b.dataset.id, b.dataset.i); break;
    case 'st-ex-nav': if (stEx) { stEx.i += +b.dataset.d; stEx.img = 0; stExDraw(); const m = $('#stexb'); if (m && m.closest('.modal')) m.closest('.modal').scrollTop = 0; } break;
    case 'st-ex-go': stExGo(); break;
    case 'st-ex-edit': stExEdit(); break;
    case 'st-ex-img': if (stEx) { stEx.img = !stEx.img; stExDraw(); } break;
    case 'st-ex-url': stExUrl(); break;
    case 'st-open': openStDetail(b.dataset.id); break;
    case 'st-open-it': { const i = +b.dataset.i; stOpen = stOpen === i ? -1 : i; renderStEdit(); break; }
    case 'st-new': openStEdit(null); break;
    case 'st-menu': { const rt = stAll().find(x => x.id === b.dataset.id), own = (S.stretches || []).some(x => x.id === rt.id);
      modal(`<h2>🧘 ${esc(T(rt.n[0], rt.n[1] || rt.n[0]))}</h2><div class="menu">${own ? `<button class="btn block" data-act="st-edit" data-id="${rt.id}">✏️ ${T('Modifier', 'Edit')}</button>` : ''}
        <button class="btn block" data-act="st-copy" data-id="${rt.id}">⧉ ${own ? T('Dupliquer', 'Duplicate') : T('Copier et modifier', 'Copy and edit')}</button>
        ${own ? `<button class="btn block" data-act="st-eq" data-id="${rt.id}">${ic('repeat', 16)} ${T('Adapter à mon matériel', 'Fit to my equipment')}</button>` : ''}
        ${own ? `<button class="btn block" data-act="st-aifill" data-id="${rt.id}">${ic('sparkles', 16)} ${T('Compléter avec le coach (images et vidéos)', 'Complete with the coach (pictures and videos)')}</button>` : ''}
        <button class="btn block" data-act="st-share" data-id="${rt.id}">📤 ${T('Partager avec un ami', 'Share with a friend')}</button>
        <button class="btn danger block" data-act="str-del" data-id="${rt.id}">${T('Supprimer', 'Delete')}</button><button class="btn block" data-act="close">${T('Annuler', 'Cancel')}</button></div>`); break; }
    case 'st-edit': { const rt = (S.stretches || []).find(x => x.id === b.dataset.id); closeAll(); openStEdit(rt); break; }
    case 'st-copy': { const rt = stAll().find(x => x.id === b.dataset.id); closeAll(); const c = JSON.parse(JSON.stringify(rt)); c.id = 's' + uid(); c.n = [c.n[0] + T(' (copie)', ' (copy)'), (c.n[1] || c.n[0]) + ' (copy)']; delete c.d; openStEdit(c); break; }
    case 'str-del': { snap(); if (ST_PRESETS.some(x => x.id === b.dataset.id)) hidPre().push(b.dataset.id); S.stretches = (S.stretches || []).filter(x => x.id !== b.dataset.id); save(); closeAll(); render(); undoToast(T('Routine supprimée', 'Routine deleted')); break; }
    case 'st-sides': { const it = stDraft.items[+b.dataset.i]; it.sides = !it.sides; renderStEdit(); break; }
    case 'st-kind': { const it = stDraft.items[+b.dataset.i]; it.k = b.dataset.v; if (it.k === 'reps' && !it.reps) it.reps = '10'; if (it.k === 'hold' && !it.sec) it.sec = 30; renderStEdit(); break; }
    case 'st-num': { const it = stDraft.items[+b.dataset.i], f = b.dataset.f, d = +b.dataset.d;
      if (f === 'sec') { const L = [10, 15, 20, 30, 40, 45, 60, 90, 120, 180, 300], c = +it.sec || 30, ix = L.findIndex(v => v >= c); it.sec = L[Math.max(0, Math.min(L.length - 1, (ix < 0 ? L.length - 1 : ix) + d))]; }
      else if (f === 'sets') it.sets = Math.max(1, Math.min(10, stSets(it) + d));
      else if (f === 'reps') it.reps = String(Math.max(1, Math.min(50, stRepsN(it) + d)));
      else if (f === 'hold') it.hold = Math.max(0, Math.min(60, (+it.hold || 0) + d));
      renderStEdit(); break; }
    case 'st-custom': xsOpen({name: '', st: 1, cb: p => { stDraft.items.push({n: [p.name, p.name], k: 'hold', sec: 30, sides: false}); stOpen = stDraft.items.length - 1; renderStEdit(); }}); break;
    case 'st-ai': openStAi(); break;
    case 'st-ai-copy': copy(stAiPrompt()); break;
    case 'st-aifill': closeAll(); stFillOpen(b.dataset.id); break;
    case 'st-eq': closeAll(); stEqOpen(b.dataset.id); break;
    case 'st-eq-k': S.settings.stEq = b.dataset.k; save(); if ($('#steqb')) stEqDraw(); if (typeof gemD !== 'undefined' && gemD && $('#gemdb')) { gemD.hint = stEqChips('st-eq-k') + (gemD.hint0 || ''); gemDlgDraw(); } break;
    case 'st-eq-go': stEqGo(); break;
    case 'st-eq-ok': stEqOk(); break;
    case 'st-fill-copy': { const rt = (S.stretches || []).find(x => x.id === stFillId); if (rt) copy(stFillPrompt(rt)); break; }
    case 'st-fill-go': stFillApply(); break;
    case 'st-ai-clip': navigator.clipboard.readText().then(t => { $('#staita').value = t; stAiPv(); }).catch(() => toast(T('Appuie longuement dans la zone et fais « Coller »', 'Long-press the box and choose “Paste”'))); break;
    case 'st-ai-ok': stAiAdd(($('#staita') || {}).value); break;
    case 'st-rm': stDraft.items.splice(+b.dataset.i, 1); stOpen = -1; renderStEdit(); break;
    case 'st-add': openPicker({title: T('Ajouter un étirement', 'Add a stretch'), libOnly: true, st: 1, cb: pkd => { const L = LIBMAP[pkd.lib] || libEntry(pkd.name); const nm = L && !pkd.c ? EX_LABELS.get(canonicalExId(L.id)) : null; stDraft.items.push(SI(nm ? nm[0] : pkd.name, nm ? nm[1] : pkd.name, L ? L.name : pkd.name, 30, !!(L && L.uni))); renderStEdit(); }}); break; /* 12.170.0 : la liste des étirements illustrés s'affiche d'elle-même */
    case 'st-save': { if (!stDraft.items.length) { toast(T('Ajoute au moins un étirement', 'Add at least one stretch')); break; } if (stDraft.cl) { ptStSave(); break; } /* étirements d'un client : src/js/entraineur/programme-client.js */ S.stretches = S.stretches || []; const i = S.stretches.findIndex(x => x.id === stDraft.id); if (i >= 0) S.stretches[i] = stDraft; else S.stretches.push(stDraft); save(); stDraft = null; closeAll(); render(); toast(T('🧘 Routine enregistrée', '🧘 Routine saved')); break; }
    case 'st-pause': stPauseTog(); break;
    case 'vid-keep': vidKeep(b.dataset.q || ''); break;
    case 'st-next': stNextStep(); break;
    case 'sthist-routine': {
      const session = (S.stretchLog || []).find(x => (x.id || x.date) === b.dataset.id);
      if (!session) break;
      const items = stHistItems(session), name = session.name || T('Mes étirements', 'My stretches');
      if (items.length) openStEdit({id: 's' + uid(), n: [name, name], items});
      break;
    }
    case 'sthist-edit': openStHistEdit(b.dataset.id); break;
    case 'sthist-save': {
      const x = (S.stretchLog || []).find(o => o.id === b.dataset.id); if (!x) { closeModal(); break; }
      const num = id => Math.max(0, Math.floor(+String(($('#' + id) || {}).value || '0').replace(',', '.')) || 0);
      const sec = num('sthe-h') * 3600 + Math.min(59, num('sthe-m')) * 60 + Math.min(59, num('sthe-s'));
      if (!sec) { toast(T('Entre une durée', 'Enter a duration')); break; }
      const dv = ($('#sthe-d') || {}).value, d = dv ? new Date(dv) : null;
      snap(); x.sec = sec; x.name = (($('#sthe-n') || {}).value || '').trim() || x.name;
      if (d && !isNaN(d)) x.date = d.toISOString();
      save(); closeModal(); render(); undoToast(T('Séance modifiée', 'Session updated')); break;
    }
    case 'sthist-del': if (ask(T('Supprimer cette séance d\'étirements?', 'Delete this stretching session?'))) { snap(); S.stretchLog = (S.stretchLog || []).filter(x => (x.id || x.date) !== b.dataset.id); save(); render(); undoToast(T('Séance supprimée', 'Session deleted')); } break;
    case 'st-end': if (stp && !stp.done && ask(T('Terminer la séance d\'étirements maintenant?', 'Finish the stretching session now?'))) stFinish(); break;
    case 'st-quit': closeAll(); if (stp && (b.dataset.sure || ask(T('Abandonner la séance? Elle ne sera pas enregistrée.', 'Quit the session? It will not be saved.')))) { stopStretch(); clearNotif(); if (cur().v === 'stplay') setRoot('stretch'); render(); } break; /* 12.185.0 : depuis la barre, on reste sur l'écran ouvert */
    case 'st-back': if (!stp || stp.done) stopStretch(); if (stack.length > 1) back(); else { setRoot('stretch'); render(); } break;
    case 'st-done': stopStretch(); if (cur().v === 'stplay' && stack.length > 1) back(); else { setRoot('stretch'); render(); } break; /* 12.185.0 : retour à l'écran d'avant (séance de muscu, Jour…) */
    case 'st-resume': stRestore(S.syncStretch); Lofi.start(); go('stplay'); break;
    case 'st-item': if (stp) { const k = stp.steps[stp.i].k + (+b.dataset.d), j = stp.steps.findIndex(x => x.k === k); if (j >= 0) stGoto(j); } break;
    case 'st-addset': closeAll(); if (stp) { const st = stp.steps[stp.i], it = stp.rt.items[st.k]; if (stSets(it) >= 10) { toast(T('10 séries maximum', '10 sets max')); break; } it.sets = stSets(it) + 1; stp.steps = stSteps(stp.rt); stp.i = stp.steps.findIndex(x => x.k === st.k && x.set === st.set && x.side === st.side); stDraw(true); toast(T('Série ajoutée', 'Set added')); } break;
    case 'st-help': openStHelp(); break;
    case 'st-more': openStMore(); break;
    case 'st-x': if (stp && stp.done) { stopStretch(); setRoot('stretch'); render(); } else openStExit(); break;
    case 'st-fin': closeAll(); if (stp && !stp.done) stFinish(); break;
    case 'lofi-tog': Lofi.toggle(); break;
    case 'lofi-next': Lofi.next(); break;
    case 'lofi-menu': Lofi.menu(); break;
    case 'snd-panel': closeAll(); soundPanel(); break;
    case 'lofi-pick': closeModal(); Lofi.pick(+b.dataset.i); break;
    case 'st-sub15': if (stp && stp.phase !== 'reps') { if (stp.paused) stp.paused = Math.max(1000, stp.paused - 15000); else stp.end = Math.max(Date.now() + 1000, stp.end - 15000); stp.dur = Math.max(1, stp.dur - 15); stDraw(false); } break;
    case 'st-add15': if (stp && stp.phase !== 'reps') { if (stp.paused) stp.paused += 15000; else stp.end += 15000; stp.dur += 15; stDraw(false); } break;
    case 'st-prev': if (stp) stGoto(Math.max(0, stp.phase === 'hold' || stp.phase === 'reps' || stp.i === 0 ? stp.i : stp.i - 1)); break;
    case 'new-routine': editRoutine(null, b.dataset.f || null); break;
    case 'open-routine': go('routine', {rid}); break;
    case 'edit-routine': closeAll(); editRoutine(rid); break;
    case 'routine-menu': openRoutineMenu(rid); break;
    case 'dup-routine': { if (!r) break; const c = clone(r); c.id = uid(); c.name = r.name + ' (copie)'; S.routines.splice(S.routines.indexOf(r) + 1, 0, c); save(); render(); toast('⧉ Routine dupliquée'); break; }
    case 'ai-menu': closeAll(); setRoot('coach'); render(); break; /* 12.144.0 : une seule porte, le Coach */
    case 'fold': { e.preventDefault(); const f = b.dataset.f; S.settings.folded[f] = !S.settings.folded[f]; save(); render(); break; }
    case 'folder-menu': openFolderMenu(b.dataset.f); break;
    case 'new-folder': askText(T('Nom du nouveau dossier :', 'New folder name:'), '', {max: 40}).then(v => { const nf = (v || '').trim(); if (!nf) return; if (folders().includes(nf)) { toast(T('Ce dossier existe déjà', 'This folder already exists')); return; } S.folders.push(nf); save(); render(); }); break;
    case 'rename-folder': renameFolder(b.dataset.f); break;
    case 'del-folder': deleteFolder(b.dataset.f); break;
    case 'save-as-routine': saveAsRoutine(b.dataset.hid); break;
    case 'pf-metric': pfMetric = b.dataset.m; try { localStorage.setItem('cm-pfm', JSON.stringify(pfMetric)); } catch (e) {} animNext = true; render(); break;
    case 'bar': {
      const i = +b.dataset.i; pfSel = pfSel === i ? null : i;
      document.querySelectorAll('#chs [data-act="bar"] rect:last-child').forEach((r, j) => r.style.opacity = pfSel == null || pfSel === j ? 1 : 0.45);
      const tp = $('#chtip'); if (tp) tp.innerHTML = pfSel != null ? window._chtips[pfSel] : '';
      break;
    }
    case 'rt-metric': rtMetric = b.dataset.m; animNext = true; render(); break;
    case 'ex-metric': exMetric = b.dataset.m; animNext = true; render(); break;
    case 'rad-p': radP = +b.dataset.p; render(); break;
    case 'bm-p': bmP = +b.dataset.p; render(); break;
    case 'bm-muscle': bmSelection = b.dataset.m; render(); break;
    case 'top-p': topP = +b.dataset.p; render(); break;
    case 'month-prev': mon.m--; if (mon.m < 0) { mon.m = 11; mon.y--; } render(); break;
    case 'month-next': mon.m++; if (mon.m > 11) { mon.m = 0; mon.y++; } render(); break;
    case 'cal-more': calLoadMore(); break;
    case 'cal-mode': modal(`${shHead(T('Affichage', 'View'))}${mSec('', [['day', 'clock', T('Aujourd\'hui', 'Today')], ['week', 'calendar', T('Semaine', 'Week')], ['month', 'calendar', T('Mois', 'Month')], ['year', 'calendar', T('Année', 'Year')]].map(([m, i, l]) => mItem(`data-act="cal-set" data-m="${m}" aria-pressed="${calMode === m}"`, i, l, calMode === m ? 'mon' : '')))}`, {id: 'calmode'}); break;
    case 'cal-set': closeModal(); if (calMode !== b.dataset.m) { calMode = b.dataset.m; calYear = new Date().getFullYear(); calOff = 0; cur().scrolled = false; render(); window.scrollTo(0, 0); } break;
    case 'cal-off': calOff = Math.min(0, calOff + +b.dataset.d); render(); break;
    case 'cal-week': calMode = 'month'; calOff = 0; go('history'); break; /* la semaine est déjà sur la carte : on ouvre le mois */
    case 'cal-yr': calYear += +b.dataset.d; render(); window.scrollTo(0, 0); break;
    case 'cal-ym': { const y = +b.dataset.y, m = +b.dataset.m, n = new Date(); calMode = 'month'; calMonths = Math.max(calMonths, (n.getFullYear() - y) * 12 + n.getMonth() - m + 1, 1); cur().scrolled = true; render(); const t = document.getElementById(`m-${y}-${m + 1}`); if (t) t.scrollIntoView(); else window.scrollTo(0, document.body.scrollHeight); break; }
    case 'cal2-day': { const d = actByDay()[b.dataset.d], its = calItems(d); modal(`${shHead(new Date(b.dataset.d + 'T12:00').toLocaleDateString(LOC(), {weekday: 'long', day: 'numeric', month: 'long'}))}${d ? `<div class="calsps" style="margin:0 0 12px">${calSplit([d])}</div>` : ''}${its.map(it => it.o.h ? histCard(it.o.h, true) : histItem(it.o)).join('')}`, {id: 'calday'}); break; }
    case 'pk-more': if (pk) { pk.more = true; renderPicker(); } break;
    case 'lib-browse': openPicker({title: T('Bibliothèque', 'Library'), libOnly: true, sh: 1, cb: p => go('exdetail', {n: p.name})}); break;
    case 'rd-set-type': { const s = rdraft.exercises[ei].sl[si]; s.t = !s.t ? 'W' : s.t === 'W' ? 'F' : s.t === 'F' ? 'D' : undefined; if (!s.t) delete s.t; rdraft.exercises[ei].fplan = true; rdirty = true; render(); break; }
    case 'smart-all': { if (!ask(T('Ajouter les échauffements et les séries à l\'échec à toutes tes routines? Tes séries, tes répétitions et tes charges ne changent pas. Tu pourras annuler.', 'Add warm-ups and failure sets to all your routines? Your sets, reps and weights don\'t change. You can undo.'))) break;
      snap(); S.routines.forEach(r => smartPlan(r.exercises)); save(); undoToast(T(`⚡ Plan appliqué à ${S.routines.length} routines`, `⚡ Plan applied to ${S.routines.length} routines`)); break; }
    case 'rd-smart': { smartPlan(rdraft.exercises); rdraft.exercises.forEach(e => { e.sl = setsOf(e).map(s => ({...s})); }); rdirty = true; render(); toast(T('⚡ Échauffements et séries à l\'échec ajoutés : modifie-les si tu veux', '⚡ Warm-ups and failure sets added: edit them if you want')); break; }
    case 'rd-set-del': { const sl = rdraft.exercises[ei].sl; if (sl.length > 1) { sl.splice(si, 1); rdirty = true; render(); } else toast('Il faut au moins une série'); break; }
    case 'rd-add-set': { const sl = rdraft.exercises[ei].sl; const l = sl.filter(s => s.t !== 'W').pop() || sl[sl.length - 1] || {w: '', r: '8-12'}; sl.push({w: l.w ?? '', r: l.r || '8-12'}); rdirty = true; render(); break; }
    case 'rd-add-ex': if ($('#rdq')) { $('#rdq').focus(); break; } openPicker({title: 'Ajouter un exercice', cb: rdAddEx}); break;
    case 'rdk-chip': { const i = +b.dataset.i; rdInl.chip = rdInl.chip === i ? -1 : i; rdInl.more = false; rdCatRender(); break; }
    case 'rdk-more': rdInl.more = true; rdCatRender(); break;
    case 'rdk-pick': { const i = +b.dataset.i; if (!rdInl.res[i]) break; pk = rdPk(); pkResults = rdInl.res; doPick(i); break; }
    case 'rd-ex-menu': openRdExMenu(ei); break;
    case 'rd-ex-replace': closeModal(); openPicker({title: `Remplacer « ${rdraft.exercises[ei].name} »`, alt: rdraft.exercises[ei].name, cb: p => { if (exerciseKey(rdraft.exercises[ei].name) === exerciseKey(p.name)) return; if (p.lib) S.links[norm(p.name)] = p.lib; rdraft.exercises[ei].name = p.name; rdirty = true; render(); }}); break;
    case 'rd-ex-up': case 'rd-ex-down': { const L2 = rdraft.exercises, j = act === 'rd-ex-up' ? ei - 1 : ei + 1; if (j >= 0 && j < L2.length) { [L2[ei], L2[j]] = [L2[j], L2[ei]]; fixSS(L2); rdirty = true; } closeModal(); render(); break; }
    case 'rd-ex-ss': { const L2 = rdraft.exercises; if (!L2[ei + 1]) break; const tg = L2[ei].ss || newSSTag(L2); L2[ei].ss = tg; L2[ei + 1].ss = tg; rdirty = true; closeModal(); render(); break; }
    case 'rd-ex-ss-off': { const L2 = rdraft.exercises; delete L2[ei].ss; fixSS(L2); rdirty = true; closeModal(); render(); break; }
    case 'rd-ex-del': { rdraft.exercises.splice(ei, 1); fixSS(rdraft.exercises); rdirty = true; closeModal(); render(); break; }
    case 'rd-text': openDraftText(); break;
    case 'rd-text-ai': aiSend(aiPrompt([draftRoutine()]), {q: T('Améliore cette routine', 'Improve this routine')}); break;
    case 'rd-text-ok': applyDraftText(); break;
    case 'rd-save': saveRoutineDraft(); break;
    case 'go-workout': closeAll(); openWorkout(); break;
    case 'rb-go': case 'rb-pause': case 'rb-x': rbAct(act.slice(3), b.dataset.k); break;
    case 'ai-copy': aiSend(aiPrompt([r]), {q: T(`Améliore ma routine « ${r.name} »`, `Improve my routine “${r.name}”`)}); break;
    case 'ai-share': shareText(aiPrompt([r])); break;
    case 'ai-all': coachTopic('improve'); break;
    case 'ai-fresh': closeModal(); coachTopic('fresh'); break;
    case 'ai-folder': { const rs = S.routines.filter(x => (x.folder || DEF_FOLDER) === b.dataset.f); closeModal(); if (rs.length) aiSend(aiPrompt(rs).replace(/^/, T(`(Programme du dossier « ${b.dataset.f} ». Commence ta réponse par la ligne DOSSIER: ${b.dataset.f} — ou un nouveau nom si tu changes le programme.)\n\n`, `(Program from folder “${b.dataset.f}”. Start your answer with the line FOLDER: ${b.dataset.f} — or a new name if you change the program.)\n\n`))); break; }
    case 'paste-folder': { const f = b.dataset.f; closeModal(); openPaste('', f); break; }
    case 'ai-history': coachTopic('analyse'); break;
    case 'paste': openPaste(rid); break;
    case 'paste-clip':
      navigator.clipboard.readText().then(t => { $('#pasteTa').value = t; previewPaste(b.closest('.sheet').querySelector('[data-act="paste-ok"]').dataset.rid); })
        .catch(() => toast('Appuie longuement dans la zone et fais « Coller »'));
      break;
    case 'paste-ok': applyPaste(rid); break;
    case 'edit': openEdit(rid); break;
    case 'edit-add-ex': openPicker({title: 'Ajouter un exercice', cb: p => {
      if (p.lib) S.links[norm(p.name)] = p.lib;
      const ta = $('#pasteTa'); if (!ta) return;
      if (!/ROUTINE\s*:/i.test(ta.value)) ta.value = 'ROUTINE: ' + editName + '\n' + ta.value;
      ta.value = ta.value.replace(/\s+$/, '') + `\n- ${p.name} | 2 x 8-12 | PDC`;
      renderRestPick(); const ok = document.querySelector('[data-act="paste-ok"]'); previewPaste(ok ? ok.dataset.rid : '');
    }}); break;
    case 'del-routine': if (r) { snap(); S.routines = S.routines.filter(x => x.id !== rid); rdraft = null; rdirty = false; save(); closeAll(); setRoot('train'); render(); undoToast(T(`« ${r.name} » supprimée`, `“${r.name}” deleted`)); } break;
    case 'close': closeModal(); break;
    case 'undo': if (undoSnap) {
      /* l'état des sauvegardes reste celui de maintenant : sinon, si la sauvegarde est partie entre les deux, la séance rendue par « Annuler » était effacée de nouveau à la synchro (12.289.0) */
      const keep = {}; ['cloud', 'appMessages', 'cb', 'gd'].forEach(k => { if (S[k] !== undefined) keep[k] = S[k]; });
      S = migrate({...JSON.parse(undoSnap), ...keep});
      undoSnap = null; save(); try { wearRedo(); } catch (e) {} closeAll(); render();
      clearTimeout(toastT); toastOn = false; $('#toast').classList.remove('show');
      toast(T('↩ Annulé', '↩ Undone'));
    } break;

    /* fiche exercice / bibliothèque */
    case 'exo': openExo(b.dataset.n); break;
    case 'exo-link': { const nm = b.dataset.n; closeModal(); openPicker({title: T(`Lier « ${nm} »`, `Link “${nm}”`), libOnly: true, cb: p => { if (p.lib) { S.links[norm(nm)] = p.lib; save(); render(); toast(T('Exercice lié', 'Exercise linked')); openExo(nm); } }}); break; }
    case 'exo-unlink': { const nm = b.dataset.n; S.links[norm(nm)] = 0; save(); closeModal(); render(); toast(T('Lien retiré', 'Link removed')); break; }
    case 'pk-chip': { const i = +b.dataset.i; pk.chip = pk.chip === i ? -1 : i; renderPicker(); break; }
    case 'pick': doPick(+b.dataset.i); break;

    /* séance */
    case 'done': {
      const s = A.exercises[ei].sets[si], e = A.exercises[ei];
      if (s.done && wearTickKeep(A, ei, si)) break; /* vient d'être cochée par la montre */
      if (isTimed(e) && !s.done && !wearDirect && (s.r === '' || s.r == null)) {
        if (sw && sw.ei === ei && sw.si === si) { s.r = String(Math.max(1, Math.round((Date.now() - sw.t0) / 1000))); sw = null; delete A.setStopwatch; }
        else { sw = A.setStopwatch = {ei, si, t0: Date.now()}; save(); ensureAudio(); render(); break; }
      }
      if (!s.done && !s.h && uniOn(e)) { /* 12.205.0 : premier côté : court repos, la série reste ouverte */ s.h = 1; justChk = ei + '-' + si; if (S.settings.haptic !== false) haptic([30]); save(); render(); const r = uniRest(e.name); if (r > 0) startTimer(r, 1); else if (timerEnd) fakeAct('timer-stop'); break; }
      delete s.h;
      s.done = !s.done;
      if (s.done && s.r === '') s.r = s.ph;
      s.pr = s.done && livePR(ei, si);
      if (s.done) { s.ta = Date.now(); justChk = ei + '-' + si; if (S.settings.haptic !== false) haptic([45]); }
      if (s.done) autoNext(ei);
      if (s.done) { try { flAdjust(e, si); } catch (er) {} } /* 12.291 : charge en réglage */
      if (!s.pr) delete s.pr;
      if (s.done && s.t !== 'W' && s.u !== 's' && GAME()) { try { const b = curBoss(); if (b && !b.done && b.ty !== 'c' && b.ty !== 's' && exerciseKey(b.ex) === exerciseKey(e.name) && (b.ty === 'r' || +s.w > 0) && +s.r > 0) { const v = bossVal(b, s), pv = Math.max(b.cur || 0, A.bossBest || 0), h0 = bossHpPts(b, pv), h1 = bossHpPts(b, Math.max(pv, v)); A.bossBest = Math.max(pv, v); A.bossFx = {t: Date.now(), d: h0 - h1}; } } catch (er) {} }
      save(); render();
      if (s.done) { setFloat(ei, si, e, s); try { compReact(!!s.pr, e.name, s.t === 'W'); } catch (er) {} }
      if (s.done && s.t !== 'W' && !A.bossHit && GAME()) { try { const b = curBoss(); if (b && !b.done && b.ty !== 'c' && b.ty !== 's' && exerciseKey(b.ex) === exerciseKey(e.name) && (b.ty === 'r' || +s.w > 0) && bossVal(b, s) >= b.target) { A.bossHit = 1; s.bs = 1; save(); render(); setTimeout(() => bossKill(b), 250); } } catch (er) {} }
      if (s.pr) { confetti(); if (GAME()) { notice(T(`Nouveau record! ${s.w || BWL()}×${s.r}`, `New record! ${s.w || BWL()}×${s.r}`)); try { (A.prQ = A.prQ || []).push({n: e.name, w: s.w, r: s.r}); } catch (er) {} } else notice(T(`🏆 Nouveau record! ${s.w || BWL()}×${s.r}`, `🏆 New record! ${s.w || BWL()}×${s.r}`)); if (S.settings.sound !== false) { ensureAudio(); setTimeout(() => beep(true), 30); } haptic([80, 60, 80, 60, 200]); }
      if (s.done) {
        const grp = e.ss ? A.exercises.map((x, i) => x.ss === e.ss ? i : -1).filter(i => i >= 0) : [];
        const inSS = grp.length > 1 && ei !== grp[grp.length - 1];
        const allDn = A.exercises.every(x => (x.sets || []).every(st => st.done)); // toute dernière série : séance finie, pas de minuteur
        const rOf = x => +x.rest === -1 || isCardio(x) ? 0 : +x.rest > 0 ? +x.rest : (+S.settings.rest || 150);
        let nx = null; if (grp.length > 1) { const pos = grp.indexOf(ei); for (let k = 1; k <= grp.length; k++) { const j = grp[(pos + k) % grp.length]; if (A.exercises[j].sets.some(x => !x.done)) { nx = j; break; } } }
        if (allDn) { if (timerEnd) fakeAct('timer-stop'); }
        else if (grp.length > 1 && nx != null && S.settings.ssSmart !== 'off' && s.t !== 'W') {
          /* Superset réparti (10.5.27) : le repos de l'exercice est divisé à parts égales. 3 min en superset de 2 = 1 min 30 après chaque exercice. */
          const r = Math.round(rOf(e) / grp.length);
          if (r >= 5) startTimer(r); else if (timerEnd) fakeAct('timer-stop');
        }
        else if (inSS) { if (+S.settings.restSS > 0) startTimer(+S.settings.restSS); }
        else if (+e.rest !== -1 && !isCardio(e)) startTimer(s.t === 'W' ? (+S.settings.restWarm > 0 ? +S.settings.restWarm : 45) : s.t === 'D' && +S.settings.restDrop > 0 ? +S.settings.restDrop : (+e.rest > 0 ? +e.rest : (+S.settings.rest || 150)));
      }
      break;
    }
    case 'add-set': { const st = A.exercises[ei].sets; const l = st[st.length - 1]; const o = {w: l ? l.w : '', r: '', done: false, ph: l ? l.ph : ''}; if (l && l.t === 'F') o.t = 'F'; if (l && l.weightEntry) o.weightEntry = l.weightEntry; st.push(o); save(); render(); break; }
    case 'add-warm': { const st = A.exercises[ei].sets; st.unshift({w: '', r: '', done: false, ph: '10', t: 'W'}); save(); render(); break; }
    case 'sw-del': {
      const st = A.exercises[ei] && A.exercises[ei].sets; if (!st || !st[si]) break;
      if (st.length <= 1) { toast(T('Il faut garder au moins une série', 'Keep at least one set')); render(); break; }
      const warm = st[si].t === 'W'; snap(); st.splice(si, 1); save(); render();
      undoToast(warm ? T('Échauffement supprimé', 'Warm-up set deleted') : T('Série supprimée', 'Set deleted')); break;
    }
    case 'rm-set': {
      const st = A.exercises[ei].sets, warm = b.dataset.k === 'W', i = setToRemove(st, warm); if (i < 0) break;
      if (st[i].done && !ask(warm ? T('Tous tes échauffements sont cochés. Retirer le dernier quand même?', 'All your warm-up sets are checked. Remove the last one anyway?') : T('Toutes tes séries sont cochées. Retirer la dernière quand même?', 'All your sets are checked. Remove the last one anyway?'))) break;
      snap(); st.splice(i, 1); save(); render();
      undoToast(warm ? T('Échauffement retiré', 'Warm-up set removed') : T('Série retirée', 'Set removed')); break;
    }
    case 'use-prev': {
      const e = A.exercises[ei], s = e.sets[si], prev = prevFor(e.name); if (!prev) break;
      const list = s.t === 'W' ? prev.filter(x => x.t === 'W') : prev.filter(x => x.t !== 'W');
      const k = e.sets.slice(0, si).filter(x => (x.t === 'W') === (s.t === 'W')).length, pv = list[k]; if (!pv) break;
      setLiveWeight(s, pv.w ?? ''); s.r = String(pv.r); save(); render(); break;
    }
    case 'plates': { const e = A.exercises[ei], ws = e.sets.find(x => x.t !== 'W' && +x.w > 0); closeModal(); openPlates(ws ? ws.w : '', e.name); break; }
    case 'plt-sides': { const n = +b.dataset.n; if (pltEx) { S.settings.plSide = S.settings.plSide || {}; if (n === 2) delete S.settings.plSide[pltEx]; else S.settings.plSide[pltEx] = n; save(); } else window._pltS = n;
      b.parentNode.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); renderPlates(); break; }
    case 'plates-free': openPlates(''); break;
    case 'st-rir': { const s = setCtx.sets[setCtx.si]; if (b.dataset.v === '') delete s.rir; else s.rir = +b.dataset.v; document.querySelectorAll('.rirs .btn').forEach(x => x.classList.toggle('on', x === b)); break; }
    case 'deload-menu': closeAll();
    // fallthrough
    case 'deload-menu2': openDeload(); break;
    case 'deload-on': { const u = new Date(); u.setDate(u.getDate() + 6); S.settings.deload = {until: dkey(u), pct: +b.dataset.p}; save(); closeAll(); render(); toast('🪶 Semaine de décharge activée'); break; }
    case 'deload-off': delete S.settings.deload; save(); render(); break;
    case 'hero-look': closeAll(); heroMirror(); break;
    case 'mir-stat': mirrorOn = false; closeAll(); if (cur().v !== 'ghero') go('ghero'); break; /* 12.190.0 : niveau et XP depuis le Miroir */
    case 'q-tab': S.settings.qTab = b.dataset.k; save(); render(); break;
    case 'trk-rew': if (b.dataset.c) closeModal(); trkRew(b.dataset.k, +b.dataset.n); break;
    case 'trk-take': trkTake(b.dataset.k, +b.dataset.n, b.dataset.r); break;
    case 'bc-open': bcOpen(+b.dataset.i); break;
    case 'bc-hit': bcHit(); break;
    case 'bm-spin': bmSpin(b); break;
    case 'bc-use': bcUse(+b.dataset.i); break;
    case 'tw-tab': S.settings.twTab = b.dataset.k; if (cur().k) delete cur().k; save(); render(); window.scrollTo(0, 0); break;
    case 'rk-tab': S.settings.rkTab = b.dataset.k; save(); render(); break;
    case 'gox': closeAll(); go(b.dataset.v, b.dataset.k ? {k: b.dataset.k} : {}); break; /* 12.127.0 : ouvrir une vue depuis un panneau d'intérieur */
    case 'nag-later': S.settings.nagUntil = Date.now() + 7 * 864e5; save(); render(); break;
    case 'cloud-connect': cloudConnect(); break;
    case 'share-app': {
      const k = myH() ? '@' + myH() : (frOn() ? frMyCode() : '');
      shareText(T(`Viens t'entraîner avec moi sur Runelift : séances, étirements, cardio et défis entre amis. Touche ce lien, installe l'appli${k ? ' et on sera amis' : ''}.\n${APP_URL}${k ? '#ami=' + k : ''}`, `Train with me on Runelift: workouts, stretching, cardio and challenges with friends. Tap this link, install the app${k ? ' and we\'ll be friends' : ''}.\n${APP_URL}${k ? '#ami=' + k : ''}`));
      break;
    }
    case 'cloud-pick': cloudPick(b.dataset.f); break;
    case 'cloud-new': cloudNew(); break;
    case 'cloud-push': cloudPush(true).then(() => toast(S.cloud && S.cloud.err ? '⚠️ ' + S.cloud.err : '☁️ Sauvegardé')); break;
    case 'cloud-restore': if (ask('Remplacer les données de ce téléphone par la sauvegarde GitHub?')) cloudFetch().then(cloudRestoreData).catch(err => toast('⚠️ ' + err.message)); break;
    case 'cloud-restore-ok': try { cloudRestoreData(window._cloudData); } catch (e) { toast('⚠️ ' + e.message); } break;
    case 'cloud-keep': closeAll(); cloudPush(true).then(() => { render(); toast('☁️ Sauvegarde remplacée par ce téléphone'); }); break;
    case 'cloud-off': if (ask('Arrêter la sauvegarde automatique sur ce téléphone? (la sauvegarde reste sur GitHub)')) { try { localStorage.removeItem(TKEY); } catch (x) {} S.cloud = {}; saveLocal(); render(); } break;
    case 'rd-timed': { const e = rdraft.exercises[ei]; e.timed = !isTimed(e); if (!e.timed && TIMED_RE.test(e.name)) e.timed = false; rdirty = true; closeModal(); render(); break; }
    case 'set-menu': openSetMenu(A.exercises[ei].sets, si, A.exercises[ei].name, () => { save(); render(); }); break;
    case 'st-type': { const s = setCtx.sets[setCtx.si]; if (b.dataset.t === 'N') delete s.t; else s.t = b.dataset.t; document.querySelectorAll('#sttypes .btn').forEach(x => x.classList.toggle('on', x === b)); break; }
    case 'st-del': { snap(); setCtx.sets.splice(setCtx.si, 1); closeModal(); undoToast(T('Série supprimée', 'Set deleted')); break; }
    case 'ex-menu': openExMenu(ei); break;
    case 'side-set':
    case 'side-enable':
    case 'side-bar':
    case 'side-unconv': {
      const n = b.dataset.n, k = exerciseKey(n);
      if (act === 'side-unconv') {
        let c = 0;
        S.history.forEach(h => (h.exercises || []).forEach(e => {
          if (exerciseKey(e.name) !== k) return;
          e.sets.forEach(st => { if (st.sc != null) { st.w = st.sc; delete st.sc; c++; } });
        }));
        toast(T(`${c} séries remises comme avant`, `${c} sets restored`));
      } else {
        const settings = S.side || (S.side = {});
        const x = settings[k] || (settings[k] = {...(exercisePreference(settings, n) || {on: false, bar: sideBarDef(n)})});
        if (x.bar == null) x.bar = sideBarDef(n);
        if (act === 'side-set' || act === 'side-enable') {
          const on = act === 'side-enable' || !!b.dataset.v;
          if (!!x.on === on) break;
          if (act === 'side-set' && on && S.active?.exercises.some(e => exerciseKey(e.name) === k && e.sets.some(st => st.weightEntry === 'total'))) {
            modal(`<h2>${T('Les charges que tu viens de saisir', 'The weights you just entered')}</h2>
              <p>${T('Ces chiffres représentent-ils la charge d’un côté ou la charge totale?', 'Are those numbers the weight on one side or the total weight?')}</p>
              <button class="btn primary block" data-act="side-enable" data-n="${esc(n)}">${T('La charge d’un côté', 'The weight on one side')}</button>
              <button class="btn block" style="margin-top:8px" data-act="side-enable" data-n="${esc(n)}" data-total="1">${T('La charge totale', 'The total weight')}</button>
              <button class="btn block" style="margin-top:8px" data-act="close">${T('Annuler', 'Cancel')}</button>`);
            break;
          }
          x.on = on;
          sideUpdateLive(n, null, !!b.dataset.total);
        } else {
          const previousBar = +x.bar || 0;
          x.bar = +b.dataset.v;
          sideUpdateLive(n, previousBar);
        }
        x.updatedAt = Math.max(Date.now(), (+x.updatedAt || 0) + 1);
      }
      save(); closeAll(); render();
      const i = S.active?.exercises.findIndex(e => e.name === n);
      if (i >= 0) openExMenu(i);
      break;
    }
    case 'ex-hurt': closeModal(); coachHurtOpen(ei); break; /* 12.136.0 : « Ça fait mal » (coach.js) */
    case 'ex-replace': closeModal(); openPicker({title: `Remplacer « ${A.exercises[ei].name} »`, alt: A.exercises[ei].name, cb: p => replaceExercise(ei, p)}); break;
    case 'ex-ss': {
      const list = A.exercises, e = list[ei], nx = list[ei + 1];
      const tag = e.ss || newSSTag(list); e.ss = tag; nx.ss = tag;
      save(); closeModal(); toast(T('✓ Superset créé', '✓ Superset created')); break;
    }
    case 'ex-ss-off': {
      const list = A.exercises, e = list[ei], tag = e.ss;
      delete e.ss; fixSS(list);
      save(); closeModal(); break;
    }
    case 'ex-del': { snap(); const nm = A.exercises[ei].name; A.exercises.splice(ei, 1); fixSS(A.exercises); save(); closeModal(); undoToast(T(`« ${nm} » retiré`, `“${nm}” removed`)); break; }
    case 'add-exo': openPicker({title: 'Ajouter un exercice', cb: addExercise}); break;
    case 'finish': finishWorkout(); if (!S.active && S.guild) setTimeout(() => gldSync(true), 4000); if (!S.active) hcPush(S.history[S.history.length - 1]); if (frOn() && !S.active) frPublish(true); if (!S.active) { liveSync(true); if (cbOn()) cbPush(false); } if (gdOn() && !S.active) { if (gdTok()) gdPush(); else if (!cbOn() && (!S.gd.last || Date.now() - new Date(S.gd.last) > 20 * 3600e3)) gdSync(); else { S.gd.pending = true; saveLocal(); } } break;
    case 'wofg-end': case 'wofg-go': case 'wofg-drop': woForgotDo(act.slice(5)); break;
    case 'cancel-workout': if (ask('Abandonner cette séance sans l\'enregistrer?')) { S.active = null; save(); liveSync(true); stopTimer(); setRoot('train'); render(); } break;
    case 'hurt-lv': { S.settings.hurt = S.settings.hurt || {}; const v = +b.dataset.v; if (v > 0) S.settings.hurt[b.dataset.z] = v; else delete S.settings.hurt[b.dataset.z]; save(); render(); break; }
    case 'prog-set': { const v = b.dataset.v, c = PROG_R().find(x => x[0] === v); if (!c) break; S.prog = S.prog || {}; S.prog[exerciseKey(b.dataset.n)] = v; if (v === 'rir') S.settings.rpeCol = true; save(); const d = b.closest('details'); d.querySelectorAll('.chip').forEach(x => x.classList.toggle('on', x === b)); d.querySelector('.xmv').textContent = c[1]; d.querySelector('.progd').textContent = c[2]; break; }
    case 'prog-all': { const v = progOf(b.dataset.n); S.settings.prog = v; S.prog = {}; if (v === 'rir') S.settings.rpeCol = true; save(); toast(T('Règle utilisée pour tous tes exercices', 'Rule used for all your exercises')); break; }
    case 'uni-set': { uniSet(b.dataset.n, b.dataset.k, +b.dataset.v); const ex = A.exercises.findIndex(x => x.name === b.dataset.n); if (b.dataset.k === 'on' && +b.dataset.v === 0 && ex >= 0) A.exercises[ex].sets.forEach(x => delete x.h); closeModal(); openExMenu(ex >= 0 ? ex : 0); render(); break; }
    case 'inc-set': { S.incs = S.incs || {}; S.incs[exerciseKey(b.dataset.n)] = +b.dataset.v; save(); b.parentElement.querySelectorAll('.chip').forEach(x => x.classList.toggle('on', x === b)); { const v = b.closest('details') && b.closest('details').querySelector('.xmv'); if (v) v.textContent = b.textContent; } if (!b.closest('.sheet .chips[data-ret]')) {} break; }
    case 'inc-menu': { const e = A.exercises[ei]; modal(`<h2>${T('Augmentation suggérée', 'Suggested increase')}</h2><p class="muted small">${esc(e.name)} · ${T("Quand tu atteins le haut de ta plage de répétitions, l'appli propose d'ajouter ce poids.", 'When you reach the top of your rep range, the app suggests adding this weight.')}</p>
      <div class="chips">${INC_OPTS().map(v => `<button class="chip ${incFor(e.name) === v ? 'on' : ''}" data-act="inc-set" data-n="${esc(e.name)}" data-v="${v}">+${dec1(v)} ${U()}</button>`).join('')}</div>
      <button class="btn primary block" data-act="close" style="margin-top:12px">OK</button>`, {onclose: () => render()}); break; }
    case 'conv': { closeModal(); openConv(ei); break; }
    case 'conv-apply': {
      const e = A.exercises[+b.dataset.e], me = U(), other = me === 'lb' ? 'kg' : 'lb', pair = convPair(), v = convRound(pair[me]);
      if (!(v > 0)) { toast(T('Entre une charge', 'Enter a weight')); break; }
      const ref = warmRef(e), from = ref && !ref.done ? +ref.w : 0;
      e.sets.forEach(s => { if (!s.done && s.t !== 'W') setLiveWeight(s, String(v)); });
      const n = from ? warmRescale(e, from, v) : 0;
      e.mach = {u: other, v: convRound(pair[other] || convTo(v, other))};
      save(); closeModal(); render();
      toast(`${dec1(v)} ${me} = ${dec1(e.mach.v)} ${other}${n ? T(', échauffement recalculé', ', warm-up updated') : ''}`); break;
    }
    case 'timer-sub': timerEnd = Math.max(Date.now() + 1000, timerEnd - 15000); restSave(); wearPush(); lockSync(); scheduleBeeps(Math.max(0, (timerEnd - Date.now()) / 1000)); restSW(timerEnd); tickTimer(); break;
    case 'timer-stop-big': closeModal(); stopTimer(); break;
    case 'timer-add': timerTot += 30; timerEnd += 30000; restSave(); wearPush(); lockSync(); scheduleBeeps(Math.max(0, (timerEnd - Date.now()) / 1000)); restSW(timerEnd); tickTimer(); break;
    case 'timer-stop': stopTimer(); break;
    case 'timer-big': bigTimerOpen(); break;
    case 'timer-go': if (!S.active) break; if (cur().v === 'workout' && $('#timer').classList.contains('show') && !$('#timer').classList.contains('fin')) { bigTimerOpen(); break; } if ($('#timer').classList.contains('fin')) stopTimer(); if (cur().v !== 'workout') { closeAll(); openWorkout(); } else scrollCur(); break;

    /* historique */
    case 'hist-mode': histMode = b.dataset.m; render(); break;
    case 'cal-prev': cal.m--; if (cal.m < 0) { cal.m = 11; cal.y--; } cal.sel = null; render(); break;
    case 'cal-next': cal.m++; if (cal.m > 11) { cal.m = 0; cal.y++; } cal.sel = null; render(); break;
    case 'cal-day': cal.sel = cal.sel === b.dataset.d ? null : b.dataset.d; render(); break;
    case 'del-hist': { snap(); forgetSession(b.dataset.hid); save(); closeAll(); render(); undoToast(T('Séance supprimée', 'Workout deleted')); break; }
    case 'hist-edit': openEditor(b.dataset.hid); break;
    case 'hist-img': if ($('#shmenu')) closeModal(); shareImage(b.dataset.hid); break;
    case 'hist-sharemenu': modal(`<h2>📤 ${T('Partager la séance', 'Share the workout')}</h2><div class="menu"><button class="btn block" data-act="hist-img" data-hid="${b.dataset.hid}">🖼️ ${T('En image (Instagram, Messenger…)', 'As an image (Instagram, Messenger…)')}</button><button class="btn block" data-act="hist-share" data-hid="${b.dataset.hid}">📝 ${T('En texte', 'As text')}</button><button class="btn block" data-act="close">${T('Annuler', 'Cancel')}</button></div>`, {id: 'shmenu'}); break;
    case 'hcx-add': hcxAdd(b.dataset.id); break;
    case 'hc-nut': { S.settings.hcNut = !S.settings.hcNut; saveLocal(); if (S.settings.hcNut) { S.hcNsDay = ''; const go = () => { hcNutCatch(); toast(T(`Tes repas des 7 derniers jours partent vers ${HCN()}`, `Your meals from the last 7 days are going to ${HCN()}`)); };
      if (!(hcSt && (hcSt.granted || []).includes('nut'))) HC().request().then(r => { hcSt = {...(hcSt || {}), granted: r.granted || []}; if ((r.granted || []).includes('nut')) go(); else toast(T(`Accès aux repas refusé dans ${HCN()}`, `Meal access refused in ${HCN()}`)); render(); }, () => render()); else go(); } render(); break; }
    case 'hcx-no': { const X = S.hcx || {}; X.pend = (X.pend || []).filter(p => p.id !== b.dataset.id); saveLocal(); render(); break; }
    case 'rec-stretch': closeAll(); setRoot('stretch'); render(); startStretch('p_full'); break;
    case 'nutri-info': S.settings.nutriSeen = 1; save(); modal(`<div class="row between"><h2 style="margin:0">${T('Mon plan nutrition', 'My nutrition plan')}</h2><button class="btn sm" data-act="close">✕</button></div>${nutriCard(true)}`); render(); break;
    case 'guide-off': S.settings.guideOff = 1; save(); render(); break;
    case 'guide-hurt': S.settings.hurtSeen = 1; save(); setRoot('profile'); go('setp', {k: 'hurt'}); break;
    case 'cd-sub': { const v = b.dataset.v; if (stack[0].v !== v) { setRoot(v); if (v === 'cardio' || v === 'timers') S.settings.cdSub = v; if (v === 'stretch' || v === 'med') S.settings.recSub = v; S.settings.trSub = v; render(); window.scrollTo(0, 0); } break; }
    case 'exm-pick': exmPick(b.dataset.n, () => { if ($('.exmbox')) { closeModal(); openExo(b.dataset.n); } }); break;
    case 'exm-rm': exmPut(norm(b.dataset.n), null).then(() => { closeModal(); openExo(b.dataset.n); render(); }); break;
    case 'exm-yt': { const v = (($('#exmyt') || {}).value || '').trim(); if (v && !ytOk(v)) { toast(T('Colle un lien complet, qui commence par https://', 'Paste a full link, starting with https://')); break; } exYtSet(b.dataset.n, v); save(); closeModal(); openExo(b.dataset.n); render(); toast(v ? T('Lien vidéo enregistré', 'Video link saved') : T('Lien retiré', 'Link removed')); break; }
    case 'stag': openStag(b.dataset.n, b.dataset.e != null ? +b.dataset.e : null); break;
    case 'stag-ign': { S.settings.stagIgn = S.settings.stagIgn || {}; S.settings.stagIgn[norm(b.dataset.n)] = Date.now() + 28 * 864e5; save(); closeModal(); render(); toast(T('🔕 Alerte masquée 4 semaines', '🔕 Alert hidden for 4 weeks')); break; }
    case 'stag-ai': { const t = stagPrompt(b.dataset.n); closeModal(); aiSend(t, {q: T(`Pourquoi est-ce que je stagne sur ${b.dataset.n}?`, `Why am I plateauing on ${b.dataset.n}?`)}); break; }
    case 'sp-on': { const n = b.dataset.n, pl = spMake(n); if (!pl) break; (S.stagPlan = S.stagPlan || {})[norm(n)] = {...pl, s: Date.now() - 6e4 * 0}; save(); closeModal(); render(); toast(T('Plan de relance activé : suis les charges affichées sur l\'exercice.', 'Comeback plan started: follow the weights shown on the exercise.'));
      if (b.dataset.e != null) setTimeout(() => fakeAct('sp-fill', {e: b.dataset.e}), 50); break; }
    case 'sp-stop': { if (S.stagPlan) delete S.stagPlan[norm(b.dataset.n)]; save(); closeModal(); render(); break; }
    case 'sp-fill': { const e = S.active && S.active.exercises[+b.dataset.e], x = e && spStep(e.name); if (!x) break; let n = 0; e.sets.forEach(st => { if (st.done || isW(st)) return; n++; if (n > x.st.n) return; if (x.st.w > 0) setLiveWeight(st, String(x.st.w)); st.r = String(x.st.r); }); save(); render(); toast(T('Charges du plan remplies', 'Plan weights filled in')); break; }
    case 'stag-deload': { const e = S.active && S.active.exercises[+b.dataset.e]; if (e) { e.sets.forEach(s => { if (!s.done && !isW(s) && +s.w > 0) setLiveWeight(s, Math.round(+s.w * 0.9 / incr()) * incr()); }); save(); closeModal(); render(); toast(T('🪶 −10 % appliqué', '🪶 −10 % applied')); } break; }
    case 'programs': closeAll(); openPrograms(); break;
    case 'tr-new': openTrNew(); break;
    case 'ai-sub': openAiSub(b.dataset.k); break;
    case 'r-ai': closeAll(); openRoutineAi(b.dataset.rid); break;
    case 'paste-clr': { const ta = $('#pasteTa'); if (ta) { ta.value = ''; ta.dispatchEvent(new Event('input')); ta.focus(); } break; }
    case 'rd-tips': modal(`${shHead(T('Astuces de séries', 'Set tips'))}<p style="margin:0;line-height:1.5">${T(`Touche le numéro d'une série pour la changer : échauffement (É), à l'échec (F) ou dégressive (D). « Plan automatique » ajoute 1 ou 2 échauffements sur les exercices lourds et la dernière série à l'échec seulement là où c'est sans risque (isolation, machines). Laisse ${U()} vide pour le poids du corps.`, `Tap a set number to change it: warm-up (W), to failure (F) or drop set (D). “Automatic plan” adds 1-2 warm-ups on heavy lifts and the last set to failure only where it's safe (isolation, machines). Leave ${U()} empty for bodyweight.`)}</p>`); break;
    case 'train-more': modal(`${shHead(T('Plus', 'More'))}${mSec('', [mItem('data-act="programs"', 'book', T('Programmes connus prêts à importer', 'Popular programs ready to import'), 'chv'), deloadOn() ? '' : mItem('data-act="deload-menu"', 'feather', T('Semaine de décharge', 'Deload week'), 'chv')])}<p class="muted small" style="margin:12px 2px 0">${T('Appuie longtemps sur une routine pour en sélectionner plusieurs, ou sur un dossier pour changer l\'ordre.', 'Long-press a routine to select several, or a folder to reorder.')}</p>`, {id: 'trmore'}); break;
    case 'prog-add': addProgram(b.dataset.k); break;
    case 'yr': yrSel = +b.dataset.y; render(); break;
    case 'go-year': yrSel = +b.dataset.y; bilT = 'yr'; go('bilans'); break;
    case 'yb-x': try { localStorage.setItem('rl-yb', b.dataset.y); } catch (e) {} render(); break;
    case 'pg-tab': { const k = b.dataset.k, v = b.dataset.v;
      if (k === 'bil') bilT = v; else if (k === 'mus') musT = v; else if (k === 'musp') { bmP = radP = +v; } else if (k === 'rt') rtT = v;
      else if (k === 'bt') { bodyTab = v; try { localStorage.setItem('rl-bt', v); } catch (e) {} }
      render(); window.scrollTo(0, 0); break; }
    case 'h-filt': histF = b.dataset.k; try { localStorage.setItem('rl-hf', histF); } catch (e) {} histLim = 40; render(); break;
    case 'ph-tabmore': phTabN += 30; render(); break;
    case 'medh-del': if (ask(T('Supprimer cette séance de méditation?', 'Delete this meditation session?'))) { snap(); S.medLog = (S.medLog || []).filter(x => (x.id || x.date) !== b.dataset.id); save(); render(); undoToast(T('Séance supprimée', 'Session deleted')); } break;
    case 'yr-share': shareYearImage(+b.dataset.y); break;
    case 'yr-text': shareText(yearText(+b.dataset.y)); break;
    case 'hist-share': { if ($('#shmenu')) closeModal(); const hh = S.history.find(x => x.id === b.dataset.hid); if (hh) shareText(workoutText(hh)); break; }
    case 'hist-new': openNewPast(); break;
    case 'hist-ph': addSessionPhoto(b.dataset.hid); break;
    case 'hist-phrm': { const hh = S.history.find(x => x.id === b.dataset.hid), L = hPhs(hh); if (!L.length || !ask(L.length > 1 ? T('Retirer les photos de cette séance?', 'Remove the photos from this workout?') : T('Retirer la photo de cette séance?', 'Remove the photo from this workout?'))) break; L.forEach(id => { phDel(id).catch(() => {}); delete phCache[id]; cpGone(id); }); delete hh.ph; delete hh.phx; save(); render(); if (frOn()) frPublish(true); break; }
    case 'sph-rm': { const hh = S.history.find(x => x.id === b.dataset.hid), id = b.dataset.id; if (!hh || !hPhs(hh).includes(id) || !ask(T('Retirer cette photo?', 'Remove this photo?'))) break; hPhDrop(hh, id); phDel(id).catch(() => {}); delete phCache[id]; cpGone(id); save(); const box = $('#sessph'); if (box) box.innerHTML = sessPhBox(hh.id); if (frOn()) frPublish(true); break; }
    case 'sph-big': case 'hist-phbig': phView(b.dataset.hid, b.dataset.id, b.src); break;
    case 'new-past-ok': createPast(); break;
    case 'ed-set-menu': openSetMenu(draft.exercises[ei].sets, si, draft.exercises[ei].name, () => showEditor()); break;
    case 'ed-set-del': draft.exercises[ei].sets.splice(si, 1); showEditor(); break;
    case 'ed-add-set': { const st = draft.exercises[ei].sets; const l = st[st.length - 1]; const o = {w: l ? l.w : '', r: ''}; if (l && l.t === 'F') o.t = 'F'; st.push(o); showEditor(); break; }
    case 'ed-ex-del': if (ask('Retirer cet exercice de la séance?')) { draft.exercises.splice(ei, 1); showEditor(); } break;
    case 'ed-add-ex': openPicker({title: 'Ajouter un exercice', cb: p => { if (p.lib) S.links[norm(p.name)] = p.lib; draft.exercises.push({name: p.name, sets: [{w: '', r: ''}]}); showEditor(); }}); break;
    case 'ed-save': if (saveEditor()) { closeAll(); render(); toast('✅ Séance enregistrée'); } break;

    /* progrès */
    case 'prog-tab': progTab = b.dataset.p; render(); break;
    case 'ph-full': { const src = b.currentSrc || b.src; if (!src) break; const o = document.createElement('div'); o.className = 'phfull'; o.innerHTML = `<img src="${src}" alt="">`; o.onclick = () => o.remove(); document.body.appendChild(o); break; }
    case 'cl-inc': { const i = $('#clinc'); if (i) i.value = b.dataset.v; b.parentNode.querySelectorAll('.btn').forEach(x => x.classList.toggle('on', x === b)); if (window._clCalc) window._clCalc(); break; }
    case 'cl-save': window._clPend = window._clRead ? window._clRead() : null; closeModal(); break;
    case 'cl-skip': window._clPend = null; closeModal(); break;
    case 'bm-pick': bodyMetric = b.dataset.k; render(); break;
    case 'theme': themePick(b.dataset.t); save(); applyTheme(); render(); break;
    case 'rec-sort': recSort = b.dataset.s; render(); break;
    case 'apply-sug': {
      const e = A.exercises[ei], sg = suggestFor(e); if (!sg) break;
      const ref = warmRef(e), from = ref ? +ref.w : 0;
      let k = 0;
      e.sets.forEach(s => { if (s.t === 'W' || s.done) return; setLiveWeight(s, sg.next[Math.min(k, sg.next.length - 1)].w); s.ph = String(sg.lo); k++; });
      const n = ref ? warmRescale(e, from, +ref.w) : 0;
      save(); render(); toast(n ? T('Nouvelle charge appliquée, échauffement recalculé', 'New weight applied, warm-up updated') : T('Nouvelle charge appliquée', 'New weight applied')); break;
    }
    case 'fl-open': openFirstLoad(ei); break;
    case 'fl-rir': if (flCtx) { const w = $('#flw'), r = $('#flr'); if (w) flCtx.w = w.value.replace(',', '.'); if (r) flCtx.r = r.value; flCtx.rir = +b.dataset.v; flDraw(); } break;
    case 'fl-again': if (flCtx && A) { const w0 = $('#flw'), r0 = $('#flr'); if (w0) flCtx.w = w0.value.replace(',', '.'); if (r0) flCtx.r = r0.value; const e = A.exercises[flCtx.ei], res = e && flCalc(e, +flCtx.w, +flCtx.r, flHeavy(e) ? flCtx.rir : 0); if (!res) break; flKeep(e); save(); render(); flCtx.w = String(res.light); flCtx.r = ''; flDraw(); startTimer(120); } break;
    case 'fl-apply': {
      const w0 = $('#flw'), r0 = $('#flr'); if (w0) flCtx.w = w0.value.replace(',', '.'); if (r0) flCtx.r = r0.value;
      const e = A.exercises[flCtx.ei], res = e && flCalc(e, +flCtx.w, +flCtx.r, flHeavy(e) ? flCtx.rir : 0); if (!res) break;
      const ref = warmRef(e), from = ref ? +ref.w : 0;
      e.sets.forEach(s => { if (s.t === 'W' || s.done) return; setLiveWeight(s, String(res.w)); s.ph = String(res.lo); });
      if (ref && from > 0) warmRescale(e, from, +ref.w);
      flKeep(e); save(); closeAll(); render(); startTimer(120); toast(T(`${dec1(res.w)} ${U()} appliqué aux séries`, `${dec1(res.w)} ${U()} applied to sets`)); break;
    }
    case 'warm-auto': openWarmAuto(ei); break;
    case 'warm-auto-m': closeModal(); openWarmAuto(ei); break;
    case 'warm-apply': {
      const {ei: wi, plans} = warmCtx; const arr = plans[+b.dataset.k][1]; const e = A.exercises[wi];
      e.sets = e.sets.filter(s => !(s.t === 'W' && !s.done));
      e.sets.unshift(...arr.map(x => ({w: x.w > 0 ? x.w : '', r: '', done: false, ph: String(x.r), t: 'W'})));
      save(); closeModal(); render(); toast(T('Échauffement ajouté', 'Warm-up added')); break;
    }
    case 'vol-p': volPeriod = b.dataset.p; render(); break;
    case 'body-save': saveBody(); break;
    case 'meas-open': measOpen(); break;
    case 'meas-add': measAdd(b.dataset.n || ($('#msn') || {}).value, b.dataset.n ? b.dataset.u : ($('#msu') || {}).value); break;
    case 'meas-del': S.settings.meas = measMine().filter(x => x.k !== b.dataset.k); if (bodyMetric === b.dataset.k) bodyMetric = 'w'; save(); closeModal(); render(); measOpen(); break;
    case 'wg-open': wgPace = null; wGoalOpen(); break;
    case 'wg-obj': { const v = ($('#wgv') || {}).value; S.settings.obj = b.dataset.v; save(); closeAll(); wGoalOpen(); if ($('#wgv') && v) $('#wgv').value = v; break; }
    case 'wg-recomp': { const ws = bodySeries('w'); S.settings.obj = 'recomp'; delete S.settings.wGoal; if (ws.length) S.settings.recomp = {v: +ws[ws.length - 1].v, u: U()}; save(); closeAll(); render(); toast(T('Objectif enregistré', 'Goal saved')); break; }
    case 'wg-pace': { wgPace = +b.dataset.v; document.querySelectorAll('[data-act="wg-pace"]').forEach(x => x.classList.toggle('on', x === b)); break; }
    case 'wk-recap': weekRecap(false); break;
    case 'wg-del': delete S.settings.wGoal; save(); closeAll(); render(); break;
    case 'wg-save': { const v = parseFloat(String($('#wgv').value).replace(',', '.')), ws = bodySeries('w');
      if (!(v > 0) || v > 1500 || !ws.length) { toast(T('Entre un poids valide.', 'Enter a valid weight.')); break; }
      const old = S.settings.wGoal; S.settings.wGoal = {v, u: U(), p: wgPace ?? (old ? old.p ?? 1 : 1), from: old && old.u === U() && Math.abs(old.v - v) < .01 ? old.from : +ws[ws.length - 1].v}; wgPace = null;
      save(); closeAll(); render(); toast(T('Objectif enregistré', 'Goal saved')); break; }
    case 'body-del': { snap(); S.body = S.body.filter(x => x.id !== b.dataset.id); save(); render(); undoToast(T('Mesure supprimée', 'Measurement deleted')); break; }

    /* réglages */
    case 'export': exportData(); break;
    case 'export-csv': exportCsv(); break;
    case 'plate-tog': { const u = U(), own = (S.settings.plates = S.settings.plates || {})[u] || PLATES[u].slice(), v = +b.dataset.v; S.settings.plates[u] = own.includes(v) ? own.filter(x => x !== v) : [...own, v]; save(); render(); break; }
    case 'plate-reset': if (S.settings.plates) delete S.settings.plates[U()]; save(); render(); break;
    case 'import': if (obSt && obSt.mode === 'demo') { toast(T('Dans l\'aperçu, rien n\'est importé', 'Nothing is imported in the preview')); break; } $('#fileIn').click(); break;
    case 'reset': openReset(); break;
    case 'reset-go': closeAll(); S = migrate(seed()); try { localStorage.removeItem(KEY_SOS); } catch (e) {} carClear(); phTx('readwrite', st => st.clear()).catch(() => {}); Object.keys(phCache).forEach(k => delete phCache[k]); save(); stack = [{v: 'train'}]; render(); toast(T('Tout a été effacé sur ce téléphone', 'Everything was erased on this phone')); break;
  }
}
document.addEventListener('toggle', e => { const d = e.target; if (d && d.classList && d.classList.contains('mcatd')) { S.settings.medOpen = S.settings.medOpen || {}; S.settings.medOpen[d.dataset.c] = d.open; saveLocal(); } }, true);
document.addEventListener('input', e => {
  if (e.target && e.target.id === 'setq') { setSearch(e.target.value); return; }
  if ((e.target.id === 'clinc' || e.target.id === 'cldist') && window._clCalc) { window._clCalc(); if (e.target.id === 'clinc') document.querySelectorAll('[data-act="cl-inc"]').forEach(x => x.classList.toggle('on', x.dataset.v === e.target.value.trim())); }
  if (e.target.id === 'hin') { hCheck(); return; }
  if (e.target.id === 'frsq') { frSearch(); return; }
  const t = e.target;
  if (t.dataset.cv) { cv[t.dataset.cv] = t.value; const r = $('#cvres'); if (r) r.innerHTML = cvResult(); }
  if (t.dataset.phd) { const p = (S.photos || []).find(x => x.id === t.dataset.phd); if (p && t.value) { p.d = t.value; save(); } }
  if (t.dataset.in && S.active) {
    const ce = S.active.exercises[+t.dataset.e], s = ce.sets[+t.dataset.s], value = t.value.replace(',', '.');
    if (t.dataset.in === 'w') setLiveWeight(s, wSave(ce.name, value), sideOf(ce.name) ? 'side' : 'total');
    else s[t.dataset.in] = value;
    save();
    if (isCardio(ce)) { const l = document.getElementById('cl' + t.dataset.e + '_' + t.dataset.s); if (l) l.innerHTML = cardioLine(ce, s); }
  }
  if (t.dataset.edw && draft) { const de = draft.exercises[+t.dataset.e], ds = de.sets[+t.dataset.s], tv = t.value.replace(',', '.'); ds[t.dataset.edw] = t.dataset.edw === 'w' ? wSave(de.name, tv) : tv; if (t.dataset.edw === 'w') delete ds.sc; }
  if (t.dataset.edm && draft) {
    const k = t.dataset.edm;
    if (k === 'date') { const d = new Date(t.value); if (!isNaN(d)) draft.date = d.toISOString(); } else draft[k] = t.value;
  }
  if (t.dataset.stnote !== undefined && setCtx) { const s = setCtx.sets[setCtx.si]; if (t.value.trim()) s.n = t.value; else delete s.n; }
  if (t.dataset.exnote !== undefined && S.active) { const x = S.active.exercises[+t.dataset.exnote]; setExNote(x.name, t.value); x.note = t.value.trim(); const v = t.closest('details') && t.closest('details').querySelector('.xmv'); if (v) v.textContent = x.note || T('Ajouter', 'Add'); }
  if (t.dataset.set) {
    if (t.dataset.set === 'unit') { convertWeightUnit(t.value); return; }
    if (t.dataset.set === 'goShare' && t.checked) { S.settings.goShare = true; delete S.settings.invis; save(); render(); try { liveSync(true); if (frOn()) frQueue(false); } catch (e) {} return; } /* montrer à mes amis : quitte aussi le mode invisible */
    if (t.dataset.set === 'invis') { S.settings.invis = !!t.checked; save(); try { liveSync(true); if (frOn()) frQueue(false); } catch (e) {} return; } /* mode invisible : retire tout de suite « En direct » chez les amis */
    if (t.dataset.set === 'wpush') { if (t.checked) wpOn(); else wpOff().then(render); return; } /* propre à l'appareil : jamais dans S */
    if (t.dataset.set === 'wpGo') { S.settings.wpGo = !!t.checked; save(); if (isNative()) bgSync(); else wpSync(true); return; }
    if (t.dataset.set === 'dist') { convertDist(t.value); render(); return; }
    if (t.dataset.set === 'effort') { S.settings.effort = t.value; S.settings.failDefault = t.value === 'fail'; save(); return; }
    if (t.dataset.set === 'gameMode') { S.settings.game = t.value === '1'; save(); render(); try { if (frOn()) frQueue(false); } catch (e) {} toast(GAME() ? T('⚔️ Mode jeu activé', '⚔️ Game mode on') : T('📒 Mode classique', '📒 Classic mode')); return; }
    if (t.dataset.set === 'stagOn') S.settings.stagOff = !t.checked;
    else if (t.dataset.set === 'shakeOn') { shkSet(t.checked); return; }
    /* un réglage touché avant d'avoir répondu à la question vaut réponse : l'autre réglage reste éteint (accord-diagnostic.js) */
    else if (t.dataset.set === 'bugOn') { if (!diagSet()) { S.settings.diag = {a: t.checked ? 1 : 0, t: new Date().toISOString()}; S.settings.useStats = false; } S.settings.bugOff = !t.checked; }
    else if (t.dataset.set === 'useStats') { if (!diagSet()) { S.settings.diag = {a: t.checked ? 1 : 0, t: new Date().toISOString()}; S.settings.bugOff = true; } S.settings.useStats = t.checked; } // mesure d'usage anonyme (9.193)
    else if (t.dataset.set === 'notif') { if (t.checked) { askNotif().then(ok => { S.settings.notif = ok; save(); render(); if (ok) toast(T('⌚ Notifications activées', '⌚ Notifications on')); }); return; } S.settings.notif = false; save(); render(); return; }
    else if (t.type === 'checkbox') { S.settings[t.dataset.set] = t.checked; if (t.dataset.set === 'wake') syncWake(); }
    else if (t.dataset.set === 'inc') { const v = parseFloat(t.value.replace(',', '.')); if (v > 0) S.settings.inc = v; else delete S.settings.inc; }
    else S.settings[t.dataset.set] = t.dataset.set === 'rest' ? (parseInt(t.value, 10) || 150) : ['goal', 'bar', 'restWarm'].includes(t.dataset.set) ? +t.value : t.dataset.set === 'weekSun' ? !!t.value : t.value;
    if (t.dataset.set === 'fontScale') applyTheme();
    if (t.dataset.set === 'ssSmart') { save(); render(); return; }
    if (t.dataset.set === 'name') { try { if (frOn()) frQueue(false); } catch (e) {} }
    if (t.dataset.set === 'lockOn' || t.dataset.set === 'bgNotif') setTimeout(() => { lockSync(); bgSync(); }, 0);
    if (/^remind/.test(t.dataset.set)) { if (t.dataset.set === 'remind' && t.checked && !notifOn() && !natRemind()) askNotif().then(ok => { if (ok) { S.settings.notif = true; save(); } remindSync(); render(); }); setTimeout(remindSync, 0); if (t.dataset.set === 'remind') setTimeout(render, 0); }
    save();
    if (t.dataset.set === 'lang') { setTimeout(() => location.reload(), 150); return; }
  }
  if (t.id === 'pasteTa') { const ok = document.querySelector('[data-act="paste-ok"]'); previewPaste(ok ? ok.dataset.rid : ''); renderRestPick(); }
  if (t.id === 'pkq' && pk) renderPicker();
  if (t.id === 'rdq') { rdInl.q = t.value; rdInl.more = false; rdCatRender(); }
  if (t.dataset.rd && rdraft && t.tagName !== 'SELECT') { rdraft[t.dataset.rd] = t.value; rdirty = true; }
  if (t.dataset.rdnote !== undefined && rdraft) { rdraft.exercises[+t.dataset.rdnote].note = t.value; rdirty = true; }
  if (t.dataset.rdw !== undefined && rdraft) { rdraft.exercises[+t.dataset.rdw].sl[+t.dataset.s].w = t.value.replace(',', '.'); rdirty = true; }
  if ((t.dataset.rdlo !== undefined || t.dataset.rdhi !== undefined) && rdraft) {
    const ins = t.parentElement.querySelectorAll('input'), lo = ins[0].value.trim(), hi = ins[1].value.trim();
    rdraft.exercises[+(t.dataset.rdlo ?? t.dataset.rdhi)].sl[+t.dataset.s].r = lo && hi ? (lo === hi ? lo : `${lo}-${hi}`) : (lo || hi);
    rdirty = true;
  }
  if (t.dataset.rdr !== undefined && rdraft) { rdraft.exercises[+t.dataset.rdr].sl[+t.dataset.s].r = t.value.replace(/[–—]/g, '-'); rdirty = true; }
  if (t.id === 'exq') { exQ = t.value; $('#exlist').innerHTML = exListHtml(); }
  if (t.id === 'pltw') renderPlates();
  if (t.dataset.accent !== undefined) { S.settings.accent = t.value; saveLocal(); applyTheme(); }
  if (t.dataset.bgc !== undefined) { S.settings.bg = t.value; saveLocal(); applyTheme(); }
  if (t.dataset.bvol !== undefined) { S.settings.beepVol = +t.value; /* 12.248.0 : le panneau Son ouvert par-dessus Réglages > Sons a le même curseur : les deux suivent */ document.querySelectorAll('[id="bvl"]').forEach(l => { l.textContent = t.value + ' %'; }); document.querySelectorAll('[data-bvol]').forEach(x => { if (x !== t) x.value = t.value; x.style.setProperty('--p', t.value + '%'); }); save(); }
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.dataset.in === 'w' && S.active) { try { const ex = S.active.exercises[+t.dataset.e], v = parseFloat(String(t.value).replace(',', '.')), bw = bwAt(new Date().toISOString()) || (U() === 'kg' ? 70 : 155); // poids du corps noté par erreur comme charge
    if (ex && isBWEx(ex.name) && v >= Math.max(bw * .6, U() === 'kg' ? 40 : 90)) { window.bwWarn = window.bwWarn || {}; if (!window.bwWarn[ex.name]) { window.bwWarn[ex.name] = 1; /* après le toucher en cours : ouverte tout de suite, elle avalait le toucher sur « coché » */ setTimeout(() => { if (S.active) modal(`<h2 style="margin-top:0">${T('Exercice au poids du corps', 'Bodyweight exercise')}</h2><p>${T(`Tu as écrit <b>${esc(String(v))} ${U()}</b> sur <b>${esc(ex.name)}</b>. Ici, écris seulement le <b>poids ajouté</b> (gilet, ceinture lestée, haltère). Ton poids du corps est déjà compté automatiquement.`, `You entered <b>${esc(String(v))} ${U()}</b> on <b>${esc(ex.name)}</b>. Here, only enter the <b>added weight</b> (vest, dip belt, dumbbell). Your body weight is already counted.`)}</p><p class="small muted">${T('Si tu ne portes rien de plus, laisse la case vide.', 'If you carry nothing extra, leave the box empty.')}</p><div class="row" style="gap:8px"><button class="btn" style="flex:1" data-act="close">${T('C\'est bien un poids ajouté', 'It is added weight')}</button><button class="btn primary" style="flex:1" data-act="bw-clear" data-e="${t.dataset.e}" data-s="${t.dataset.s}">${T('Mettre au poids du corps', 'Set to bodyweight')}</button></div>`); }, 350); } } } catch (er) {} }
  if (t.tagName === 'SELECT' && t.closest('.srow.ss')) { const v = t.closest('.srow.ss').querySelector('.sval'); if (v && t.selectedIndex >= 0) v.textContent = t.options[t.selectedIndex].text; }
  if (t.id === 'exmyt' && t.dataset.n) { const v = t.value.trim(); if (v && ytOk(v) && v !== exYt(t.dataset.n)) { exYtSet(t.dataset.n, v); save(); toast(T('Lien vidéo enregistré', 'Video link saved')); } } /* gardé même si on ferme la fiche sans toucher OK */
  if (t.id === 'exSel') { progEx = t.value; render(); }
  if (t.id === 'bodySel') { bodyMetric = t.value; render(); }
  if (t.dataset.set === 'stPrep') { S.settings.stPrep = +t.value; save(); render(); }
  if (['unit', 'dist', 'icons', 'weekSun', 'prevMode', 'bwVol'].includes(t.dataset.set)) { bwMemo.clear(); render(); }
  if (t.dataset.rd === 'folder' && rdraft) {
    if (t.value === '__new') askText(T('Nom du nouveau dossier :', 'New folder name:'), '', {max: 40}).then(v => { const nf = (v || '').trim(); if (!rdraft) return; if (nf) { if (!S.folders.includes(nf)) S.folders.push(nf); rdraft.folder = nf; rdirty = true; } render(); });
    else rdraft.folder = t.value;
    rdirty = true;
  }
  if (t.dataset.rdrest !== undefined && rdraft) { const e2 = rdraft.exercises[+t.dataset.rdrest]; if (t.value === '') delete e2.rest; else if (t.value === 'off') e2.rest = -1; else e2.rest = +t.value; rdirty = true; }
  if (t.dataset.pf === 'range') { pfWeeks = +t.value; pfSel = null; render(); }
  if (t.id === 'pltb') { S.settings.bar = +t.value; save(); renderPlates(); }
  if (t.dataset.sched !== undefined) { S.schedule[+t.dataset.sched] = t.value; save(); }
  if (tmDraft && t.dataset.tmf === 'n') tmDraft.n = t.value;
  if (tmDraft && t.dataset.tmn) { const [bi, i] = t.dataset.tmn.split('-').map(Number); tmDraft.blocks[bi].steps[i].n = t.value; }
  if (t.dataset.stsec !== undefined && stDraft) { stDraft.items[+t.dataset.stsec].sec = +t.value; renderStEdit(); }
  if (t.dataset.stnote !== undefined && stDraft) { const it = stDraft.items[+t.dataset.stnote]; if (t.value.trim()) it.note = t.value.slice(0, 400); else delete it.note; }
  if (t.dataset.stimg !== undefined && stDraft) { const it = stDraft.items[+t.dataset.stimg], v = t.value.trim(); if (imgOk(v)) it.img = imgOk(v); else { delete it.img; if (v) toast(T('Ce lien n’est pas une image : copie l’adresse de l’image elle-même (appui long sur l’image, « Copier l’adresse de l’image »)', 'This link is not a picture: copy the address of the picture itself (long-press the picture, “Copy image address”)')); } }
  if (t.dataset.styt !== undefined && stDraft) { const it = stDraft.items[+t.dataset.styt], v = t.value.trim(); if (ytOk(v)) it.yt = v; else delete it.yt; }
  if (t.dataset.stts !== undefined && stDraft) { const it = stDraft.items[+t.dataset.stts], v = t.value.trim() ? vidSec(t.value) : null; if (v != null) it.ts = v; else delete it.ts; }
  if (t.dataset.cycfold !== undefined && t.value) { const c = cyc(); S.routines.filter(r => (r.folder || DEF_FOLDER) === t.value).forEach(r => { if (!c.order.includes(r.id)) c.order.push(r.id); }); save(); renderSched(); }
  if (t.dataset.cycadd !== undefined && t.value) { const c = cyc(); if (!c.order.includes(t.value)) c.order.push(t.value); save(); renderSched(); }
  if (t.dataset.cycnext !== undefined) { cyc().next = {rid: t.value, at: new Date().toISOString()}; save(); renderSched(); }
  // Pas de render() ici : sur iPhone, l'événement « change » arrive dès qu'on touche le sélecteur de couleur,
  // et redessiner la page fermait le sélecteur avec la première couleur touchée. La couleur s'applique déjà en direct.
  if (t.dataset.accent !== undefined || t.dataset.bgc !== undefined) { save(); document.querySelectorAll('.chip.on[data-act="accent-pick"], .chip.on[data-act="bg-pick"]').forEach(c => c.classList.remove('on')); }
  if (t.dataset.bvol !== undefined) { ensureAudio(); setTimeout(() => beep(true), 30); }
  if (t.dataset.set === 'beepSnd') { ensureAudio(); setTimeout(() => beep(true), 30); }
  if (t.dataset.move !== undefined) {
    const r2 = S.routines.find(x => x.id === t.dataset.move); if (!r2) return;
    const mv = f => { if (!S.folders.includes(f)) S.folders.push(f); r2.folder = f; save(); closeAll(); render(); toast(T('📁 Routine déplacée dans « ' + f + ' »', '📁 Routine moved to “' + f + '”')); };
    if (t.value === '__new') askText(T('Nom du nouveau dossier :', 'New folder name:'), '', {max: 40}).then(v => { const f = (v || '').trim(); if (!f) { closeAll(); return; } mv(f); });
    else mv(t.value);
  }
  if (t.dataset.restpick !== undefined) {
    const res = parseText($('#pasteTa').value, editName); if (!res.length) return;
    const r = res[0], i = +t.dataset.restpick;
    if (t.value) r.exercises[i].rest = +t.value; else delete r.exercises[i].rest;
    $('#pasteTa').value = routineToText(r); renderRestPick();
    const ok = document.querySelector('[data-act="paste-ok"]'); previewPaste(ok ? ok.dataset.rid : '');
  }
  if (t.dataset.exrest !== undefined && S.active) {
    const x = S.active.exercises[+t.dataset.exrest]; x.rest = t.value ? +t.value : undefined; { const v = t.closest('details') && t.closest('details').querySelector('.xmv'); if (v) v.textContent = t.options[t.selectedIndex].text; }
    save();
  }
});
$('#fileIn').addEventListener('change', e => { const f = e.target.files[0]; if (f) importFile(f); e.target.value = ''; });
window.addEventListener('resize', () => afterRender(cur()));
/* Rotation de l'écran : la page reste à la même place (ancre = élément visible en haut ; si l'écran est redessiné, on le retrouve par son chemin) */
let rotA = null, rotW = innerWidth, rotT = 0, rotBusy = 0;
function rotPath(e, app) { const p = []; for (let x = e; x && x !== app; x = x.parentElement) { if (!x.parentElement) return null; p.unshift(Array.prototype.indexOf.call(x.parentElement.children, x)); } return p; }
function rotFind(p, app) { let x = app; for (const i of p) { x = x && x.children[i]; if (!x) return null; } return x; }
function rotCap() {
  if (rotBusy || innerWidth !== rotW) return;
  try { const app = document.getElementById('app'), e = app && document.elementsFromPoint(innerWidth / 2, 110).find(x => app.contains(x) && x !== app && getComputedStyle(x).position !== 'fixed');
    if (e) rotA = {e, t: e.getBoundingClientRect().top, p: rotPath(e, app), v: cur().v, r: scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight)}; } catch (x) {}
}
addEventListener('scroll', () => { if (rotT) return; rotT = requestAnimationFrame(() => { rotT = 0; rotCap(); }); }, {passive: true});
function rotGo() {
  if (innerWidth === rotW) return;
  const a = rotA; rotW = innerWidth; rotBusy = 1; if (!a) { rotBusy = 0; return; }
  const fix = () => { try { if (cur().v !== a.v) return; let e = a.e; if (!e.isConnected) e = a.p && rotFind(a.p, document.getElementById('app'));
    if (e) scrollTo(0, Math.max(0, e.getBoundingClientRect().top + scrollY - a.t)); else scrollTo(0, a.r * Math.max(0, document.documentElement.scrollHeight - innerHeight)); } catch (x) {} };
  [0, 60, 150, 300, 600, 1000].forEach(ms => setTimeout(fix, ms)); setTimeout(() => { rotBusy = 0; rotCap(); }, 1200);
}
addEventListener('resize', rotGo); addEventListener('orientationchange', () => setTimeout(rotGo, 120));
setTimeout(rotCap, 800);

/* Constantes du centre de notifications : déclarées avant le premier affichage (sinon « Cannot access … before initialization »). */
const NOTIF_MAX = 30;
const NTF_KEEP = /(\+\s?\d+\s?(Or|Gold|XP|cœur|heart)|Or pour|Gold for|record|plateau|titre|title|débloqu|unlocked|évolue|evolves|coffre|chest|clé de donjon|dungeon key|rune|guilde|guild|raid|\bamis?\b|friend|défi|challenge|mise à jour|updating|œuf|egg|histoire|story|conflit|conflict|mémoire du navigateur|storage is full|limite de|limit reached|potion|encens|incense|bon retour|welcome back)/i;
const NTF_NOISE = /(série|\bsets?\b|échauf|warm-up|charge|weight|copi|annul|undo|thème|theme|\bexport(é|ée|és|ées|ed)\b|lien vidéo|video link|pas assez|not enough|(tu es|vous êtes) déjà|already (in|friends|have|used)|choisis (un|une|d’abord|d'abord)|\bpick (a|an)\b|\bentre |\benter |colle|paste|indisponible|unavailable|impossible de|could not|refus|reject|invalide|invalid|connecte-toi|sign in|réessaie|try again|⏳|🔒)/i;
const ntfShown = n => n.type !== 'toast' || !!n.imp;
let bootRe = 0; try { render(); } catch (e) { bootRe = 1; console.warn('premier affichage reporté', e); } // un écran (ex. Cardio) peut avoir besoin d'une partie du script plus bas : on le refait à la fin, sinon tout le reste du démarrage sautait
try { const sc = sessionStorage.getItem('cm-scroll'); sessionStorage.removeItem('cm-scroll'); if (sc && stack.length === 1) { const [t, y] = sc.split(':'); if (t === stack[0].v && +y > 0) requestAnimationFrame(() => window.scrollTo(0, +y)); } } catch (e) {}
