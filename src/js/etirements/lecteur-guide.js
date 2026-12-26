/* ----- Lecteur guidé ----- */
let stp = null, stWake = null;
function stSteps(rt) { const out = []; rt.items.forEach((it, k) => { const L = stLib(it), n = stSets(it); for (let set = 1; set <= n; set++) { if (it.sides) { out.push({it, L, k, side: 1, set, n}); out.push({it, L, k, side: 2, set, n}); } else out.push({it, L, k, side: 0, set, n}); } }); return out; }
function startStretch(id) { const rt = stAll().find(x => x.id === id); if (rt) startStretchObj(rt); }
function startStretchObj(rt) {
  if (!rt || !rt.items.length) return;
  if ((stp && !stp.done) || S.syncStretch) { closeAll(); if (!ask(T('Une séance d\'étirements est déjà en cours. L\'abandonner pour commencer celle-ci?', 'A stretching session is already running. Quit it to start this one?'))) { stRestore(S.syncStretch); go('stplay'); return; } }
  if (stp) clearInterval(stp.int);
  closeAll(); ensureAudio();
  const r2 = JSON.parse(JSON.stringify(rt));
  const p0 = r2.free ? 5 : stPrep();
  stp = {rt: r2, steps: stSteps(r2), i: 0, phase: 'prep', end: Date.now() + p0 * 1000, dur: p0, paused: null, t0: Date.now(), last: -1, held: 0};
  stRun(); stSave(); Lofi.start(); go('stplay'); setTimeout(() => liveSync(true), 300);
  setTimeout(() => { try { if (stp && !stp.done && cur().v === 'stplay') FamVoice.say('st_start', {}, {silent: true, top: 1}); } catch (e) {} }, 900); /* 12.208.0 : un mot au début, sans son ; rien pendant les étirements */
}
function stWakeOn() { try { if ('wakeLock' in navigator && !stWake && !document.hidden) navigator.wakeLock.request('screen').then(w => { stWake = w; w.addEventListener('release', () => { if (stWake === w) stWake = null; }); }).catch(() => {}); } catch (e) {} }
function stRun() { stWakeOn(); clearInterval(stp.int); stp.int = setInterval(stTick, 200); }
function saveSessionState(key, value) {
  const old = S[key];
  if (sameData(old ? {...old, updatedAt: undefined} : old ?? null, value ? {...value, updatedAt: undefined} : null)) return;
  S[key] = value ? {...clone(value), updatedAt: Date.now()} : null;
  save();
}
function stSave() {
  if (!stp || stp.done) saveSessionState('syncStretch', null);
  else {
    const {rt, i, phase, end, dur, paused, t0, held, r0, off} = stp;
    saveSessionState('syncStretch', {rt, i, phase, end, dur, paused, t0, held, ...(r0 ? {r0} : {}), ...(off ? {off: Math.round(off)} : {})});
  }
  try { localStorage.removeItem('rn_st'); } catch (e) {}
}
function stRestore(snapshot) {
  try { const o = snapshot ?? (S.syncStretch === undefined ? JSON.parse(localStorage.getItem('rn_st') || 'null') : null); if (!o || !o.rt || !Array.isArray(o.rt.items) || !o.rt.items.length || stp) return;
    stp = {...o, steps: stSteps(o.rt), last: -1, off: (+o.off || 0) + (o.updatedAt ? Math.max(0, Date.now() - o.updatedAt) : 0)}; if (stp.i >= stp.steps.length) stp.i = stp.steps.length - 1;
    if (stp.paused == null) { const left = stp.end - Date.now(); if (left > 0 && stp.phase !== 'reps') stp.paused = left; else if (stp.phase !== 'reps') { stp.phase = 'prep'; stp.dur = stPrep(); stp.paused = stp.dur * 1000; } }
    stRun(); stSave();
  } catch (e) {}
}
function stopStretch(persist = true) { if (stp) clearInterval(stp.int); stp = null; vidLofi = false; Lofi.stop(); if (persist) stSave(); setTimeout(() => liveSync(true), 100); try { if (stWake) stWake.release(); } catch (e) {} stWake = null; }
function vStPlay() {
  if (!stp) return `<div class="empty">${T('Aucune séance d\'étirements en cours.', 'No stretching session running.')}<button class="btn primary block" data-act="st-done" style="margin-top:12px">${T('Retour aux étirements', 'Back to stretching')}</button></div>`;
  setTimeout(() => stDraw(false), 0);
  const lang = T('fr', 'en');
  if (!TXT[lang]) {
    const session = stp;
    loadTxt(lang).then(data => {
      if (data && stp === session && lang === T('fr', 'en')) stDraw(true);
    });
  }
  return `<div id="stpl" data-noswipe>${stHtml()}</div>`;
}
const sideTxt = s => s === 1 ? T('Côté gauche', 'Left side') : s === 2 ? T('Côté droit', 'Right side') : '';
const stDurTxt = it => stK(it) === 'reps' ? `${+it.reps || 10} ${T('rép.', 'reps')}` : `${+it.sec || 30} s`;
/* Même image, floutée et agrandie derrière : elle remplit la carte sans bande de couleur autour */
const stBgImg = img => { const m = /src="([^"]+)"/.exec(img || ''); return m ? `<img class="stbgi" src="${m[1]}" alt="" aria-hidden="true" referrerpolicy="no-referrer">` : ''; };
/* Consignes d'un étirement : note perso, sinon pas-à-pas de la bibliothèque, puis bouton vidéo ; vide si rien */
function stHowHtml(st) {
  const it = st.it, steps = (st.L && (isEN() ? st.L.en : st.L.fr)) || [], vid = it.yt && ytAt(it.yt, it.ts);
  const body = (it.note ? `<p class="stcons">${esc(it.note)}</p>` : '') + (steps.length ? `<ol>${steps.map(t => `<li>${esc(t)}</li>`).join('')}</ol>` : '');
  const vb = vid ? `<a class="btn block stvid" href="${esc(vid)}" target="_blank" rel="noopener">${ic('play', 16)} ${T('Voir la vidéo', 'Watch the video')}${it.ts != null ? ' · ' + vidMmss(it.ts) : ''}</a>` : '';
  return body || vb ? `<div class="sthowt">${body}</div>${vb}` : '';
}
/* « Ensuite » de l'Étirement libre : le maintien après une préparation, sinon la transition (ou le tour suivant) */
function stFreeNext(st) {
  const f = stp.rt.free, mmss = x => `${pad2(Math.floor(x / 60))}:${pad2(x % 60)}`;
  if (stp.phase === 'prep') return `${T('Tiens la position', 'Hold the position')} · ${mmss(f.h)}`;
  if (f.n && st.set >= f.n) return T('Fin de la séance', 'End of the session');
  return f.r ? `${T('Transition', 'Transition')} · ${f.r} s` : `${T('Tour', 'Round')} ${st.set + 1} · ${mmss(f.h)}`;
}
const icf = (k, sz) => ic(k, sz).replace('class="ico"', 'class="ico fill"');
/* Texte de la pilule « Ensuite » : le prochain côté ou la prochaine série du même étirement, sinon le prochain étirement */
function stNextTxt(st, nx) {
  if (!nx) return T('Dernier étirement', 'Last stretch');
  if (nx.k !== st.k) return stName(nx.it);
  const what = nx.set === st.set ? sideTxt(nx.side) : T(`Série ${nx.set}`, `Set ${nx.set}`) + (nx.side ? ' · ' + sideTxt(nx.side).toLowerCase() : '');
  return `${what} (${stDurTxt(nx.it)})`;
}
function stHtml() {
  if (stp.done) return `<div class="stp"><div class="stfinw">${stp.fin || ''}</div></div>`;
  const st = stp.steps[stp.i], nx = stp.steps[stp.i + 1], reps = stp.phase === 'reps', it = st.it, K = stp.rt.items.length;
  const rn = T(stp.rt.n[0], stp.rt.n[1] || stp.rt.n[0]), img = stp.rt.free ? '' : stImg(st), how = stp.rt.free ? '' : stHowHtml(st), art = img ? 'img' : how ? 'txt' : 'none';
  const sub = stp.rt.free ? [T(`Maintien ${stp.rt.free.h} s`, `Hold ${stp.rt.free.h} s`), stp.rt.free.r ? T(`transition ${stp.rt.free.r} s`, `transition ${stp.rt.free.r} s`) : T('sans transition', 'no transition')].join(' · ') : [sideTxt(st.side), st.n > 1 ? T(`Série ${st.set}/${st.n}`, `Set ${st.set}/${st.n}`) : '',
    stDurTxt(it) + (stK(it) === 'reps' && +it.hold > 0 ? ' · ' + T(`tenir ${+it.hold} s`, `hold ${+it.hold} s`) : '')].filter(Boolean).join(' · ');
  const fr = stp.rt.free, NR = fr ? fr.n : K, cur = fr ? st.set : st.k + 1;
  const dots = NR > 1 && NR <= 18 ? `<div class="stdots" aria-hidden="true">${Array.from({length: NR}, (_, k) => `<i class="${k === cur - 1 ? 'on' : k < cur - 1 ? 'past' : ''}"></i>`).join('')}</div>` : '';
  const ctr = fr ? (fr.n ? T(`Tour ${cur} / ${fr.n}`, `Round ${cur} / ${fr.n}`) : T(`Tour ${cur}`, `Round ${cur}`)) : `${T('Étirement', 'Stretch')} ${cur} / ${K}`;
  const more = `<button class="stcb" data-act="st-more" aria-label="${T('Plus d\'options', 'More options')}">${ic('more', 20)}</button>`;
  const right = fr ? (fr.n ? `<span class="strest">${T('Reste', 'Left')} <b id="strest">${stMmss(stFreeLeft() || 0)}</b></span>` : '') + more
    : `<button class="stcb" data-act="st-help" aria-label="${T('Comment faire', 'How to')}">${ic('help', 20)}</button>${more}`;
  /* 12.185.0 : ← revient à l'écran d'avant, la séance continue (barre en bas) ; Terminer et Abandonner sont dans ••• et sous le × de la barre */
  return `<div class="stp art-${art}${stp.phase === 'prep' ? ' prep' : ''}" id="stpw">
    <div class="stbar">
      <div class="stbl"><button class="stcb" data-act="st-back" aria-label="${T('Retour (la séance continue)', 'Back (the session keeps going)')}">${ic('back', 20)}</button><b class="strn2">${esc(rn)}</b></div>
      <div class="stbc"><span>${ctr}</span>${dots}</div>
      <div class="stbr">${right}</div>
    </div>
    <div class="stmain">
      <div class="stleft">
        ${art === 'img' ? `<div class="stcard">${stBgImg(img)}${img}</div>` : art === 'txt' ? `<div class="sthow">${how}</div>` : ''}
        <h2 class="sttitle">${esc(stName(it))}</h2>
        <p class="stsub2">${esc(sub)}</p>
      </div>
      <div class="stright">
        <div class="stclock">
          <button class="stpill${reps ? ' hid' : ''}" data-act="st-sub15" ${reps ? 'disabled aria-hidden="true" tabindex="-1"' : ''} aria-label="${T('Retirer 15 secondes', 'Remove 15 seconds')}">-15s</button>
          <div class="string2"><svg viewBox="0 0 200 200" aria-hidden="true"><circle class="sttrack" cx="100" cy="100" r="88" fill="none" stroke-width="10"/>
            <circle id="string" cx="100" cy="100" r="88" fill="none" stroke-width="10" stroke-linecap="round" transform="rotate(-90 100 100)" stroke-dasharray="552.9" stroke-dashoffset="0"/></svg>
            <div class="stnum" aria-live="polite"><span><b id="sttxt">0</b><small id="stunit">s</small></span><em id="stph"></em></div></div>
          <button class="stpill${reps ? ' hid' : ''}" data-act="st-add15" ${reps ? 'disabled aria-hidden="true" tabindex="-1"' : ''} aria-label="${T('Ajouter 15 secondes', 'Add 15 seconds')}">+15s</button>
        </div>
        <button class="stnextp" data-act="st-next"><span>${T('Ensuite : ', 'Next: ')}${esc(stp.rt.free ? stFreeNext(st) : stNextTxt(st, nx))}</span>${ic('arrowr', 16)}</button>
        <div class="stmedia">
          <button class="stmb" data-act="st-prev">${ic('skipb', 26)}<span>${T('Précédent', 'Previous')}</span></button>
          ${reps ? `<button class="stbig" data-act="st-next" id="stpb" aria-label="${T('Fait', 'Done')}">${ic('check', 34)}</button>`
            : `<button class="stbig" data-act="st-pause" id="stpb" aria-label="${stp.paused ? T('Reprendre', 'Resume') : 'Pause'}">${stp.paused ? icf('play', 34) : icf('pause', 32)}</button>`}
          <button class="stmb" data-act="st-next">${ic('skipf', 26)}<span>${T('Suivant', 'Next')}</span></button>
        </div>
        ${Lofi.pill()}
      </div>
    </div></div>`;
}
function stDraw(full) {
  const box = $('#stpl'); if (!box || !stp) return;
  const st = stp.steps[stp.i], reps = stp.phase === 'reps', it = st.it, pv = stp.steps[stp.i - 1], same = pv && pv.k === st.k;
  if (full) { box.innerHTML = stHtml(); stSave(); }
  if (stp.done) return;
  stHowFit();
  const w = $('#stpw'); if (w) w.classList.toggle('prep', stp.phase === 'prep');
  const r = $('#string'), tx = $('#sttxt'), ph = $('#stph'), un = $('#stunit');
  if (reps) { if (tx) tx.textContent = String(it.reps || 10); if (un) un.textContent = ''; if (ph) ph.textContent = T('répétitions', 'reps'); if (r) r.setAttribute('stroke-dashoffset', '0'); return; }
  const left = Math.max(0, ((stp.paused ?? stp.end) - (stp.paused ? 0 : Date.now())) / 1000);
  const sx = Math.ceil(left - 1e-6);
  if (tx) tx.textContent = sx >= 60 ? `${Math.floor(sx / 60)}:${pad2(sx % 60)}` : sx;
  if (un) un.textContent = sx >= 60 ? '' : 's';
  { const re = $('#strest'), fl = stFreeLeft(); if (re && fl != null) re.textContent = stMmss(fl); }
  if (ph) ph.textContent = stp.paused ? T('En pause', 'Paused') : stp.phase === 'prep' && stp.rt.free && stp.i ? T('Transition', 'Transition') : stp.phase === 'prep' ? (same && pv.set !== st.set ? T('Repos', 'Rest') : same && st.side === 2 ? T('Change de côté', 'Switch sides') : T('Prépare-toi', 'Get ready')) : T('Tiens la position', 'Hold the position');
  if (r) r.setAttribute('stroke-dashoffset', String(552.9 * (1 - Math.min(1, left / Math.max(1, stp.dur)))));
}
/* Carte de consignes : si le texte ne tient pas, fondu en bas et « Lire la suite » (ouvre le tiroir ? avec tout le texte) au lieu d'une coupure en pleine phrase */
function stHowFit() {
  const h = $('#stpl .sthow'); if (!h || h.dataset.fit) return; h.dataset.fit = '1';
  const t = h.querySelector('.sthowt'); if (!t || t.scrollHeight <= t.clientHeight + 2) return;
  h.classList.add('clip');
  const b = document.createElement('button'); b.className = 'sthmore'; b.dataset.act = 'st-help'; b.textContent = T('Lire la suite', 'Read more');
  t.after(b);
}
addEventListener('resize', () => { const h = $('#stpl .sthow'); if (h) { delete h.dataset.fit; h.classList.remove('clip'); h.querySelectorAll('.sthmore').forEach(x => x.remove()); stHowFit(); } });
/* Tiroir « ? » : consignes et vidéo ; le chrono se met en pause à l'ouverture et repart à la fermeture s'il tournait. */
function openStHelp() {
  if (!stp || stp.done) return;
  const st = stp.steps[stp.i], it = st.it, img = stImg(st), how = stHowHtml(st);
  const wasRunning = !stp.paused && stp.phase !== 'reps';
  if (wasRunning) { stp.paused = Math.max(0, stp.end - Date.now()); stDraw(true); }
  modal(`<div class="sthelp"><div class="row between"><h2 style="margin:0">${T('Comment faire', 'How to')}</h2><button class="btn sm" data-act="close" aria-label="${T('Fermer', 'Close')}">${ic('x', 18)}</button></div>
    <p class="muted" style="margin:4px 0 12px">${esc(stName(it))}</p>
    ${img ? `<div class="stcard">${stBgImg(img)}${img}</div>` : ''}
    ${how || `<p class="muted">${T('Pas encore de consignes pour cet étirement.', 'No instructions for this stretch yet.')}</p>`}
    <button class="btn primary block" data-act="close" style="margin-top:12px">${wasRunning ? T('Reprendre', 'Resume') : 'OK'}</button></div>`,
    {onclose: () => { if (wasRunning && stp && !stp.done && stp.paused != null) { stp.end = Date.now() + stp.paused; stp.paused = null; vidLofiBack(); stDraw(true); } }});
}
/* Menu « ••• » : actions rares, à l'écart pour éviter un toucher par erreur */
function openStMore() {
  if (!stp || stp.done) return;
  const fr = stp.rt.free;
  modal(`<div class="stmenu"><h2 style="margin-top:0">${esc(fr ? T('Étirement libre', 'Free stretch') : stName(stp.steps[stp.i].it))}</h2>
    ${fr ? '' : `<button class="btn block" data-act="st-addset">${ic('plus', 18)} ${T('Ajouter une série', 'Add a set')}</button>`}
    <button class="btn block" data-act="st-fin">${ic('ccheck', 18)} ${T('Terminer et enregistrer', 'Finish and save')}</button>
    <button class="btn block stquit2" data-act="st-quit" data-sure="1">${ic('trash', 18)} ${T('Abandonner la séance', 'Discard the session')}</button>
    <button class="btn block" data-act="close">${T('Fermer', 'Close')}</button></div>`);
}
/* × de la barre du bas (12.185.0) : terminer et enregistrer, abandonner, ou continuer */
function openStExit() {
  if (!stp || stp.done) return;
  modal(`<div class="stmenu"><h2 style="margin-top:0">${T('Quitter la séance?', 'Leave the session?')}</h2>
    <p class="muted" style="margin:0 0 6px">${T('« Terminer » l’enregistre avec le temps fait. « Abandonner » la supprime sans l’enregistrer.', '“Finish” saves it with the time you did. “Discard” deletes it without saving.')}</p>
    <button class="btn primary block" data-act="st-fin">${ic('ccheck', 18)} ${T('Terminer et enregistrer', 'Finish and save')}</button>
    <button class="btn block stquit2" data-act="st-quit" data-sure="1">${ic('trash', 18)} ${T('Abandonner la séance', 'Discard the session')}</button>
    <button class="btn block" data-act="close">${T('Continuer la séance', 'Keep going')}</button></div>`);
}
/* Lecteur Lo-Fi : 3 pistes jouées à la suite en boucle ; le choix on/off et la piste sont gardés dans les réglages. */
/* Ordre mélangé d'une liste ; la première n'est jamais « last » (la piste qui vient de jouer) */
function mixOrder(L, last) { const o = L.slice(); for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } if (o.length > 1 && o[0] === last) o.push(o.shift()); return o; }
const LOFI = [['sunlight_through_curtains', 'Sunlight Through Curtains'], ['measured_reach', 'Measured Reach'], ['windowpane_warmth', 'Windowpane Warmth']];
const Lofi = (() => {
  /* Choix gardé sur l'appareil (localStorage 'rl-lofi') : {i: dernière piste, off: true si « Aucune musique »}.
     sh = Aléatoire (par défaut si rien n'a jamais été choisi) : les pistes s'enchaînent dans le désordre, jamais deux fois la même de suite.
     Sinon la piste choisie joue en boucle (loop) jusqu'à la fin de la séance ; Pause est seulement pour la séance en cours. */
  let a = null, src = '', hidPause = false, fadeT = null;
  const KEY = 'rl-lofi', lofiV = () => Math.max(0, Math.min(100, S.settings.lofiVol ?? 50)) / 100; /* 12.92 : volume réglable (50 % = le niveau d'avant) */
  const pref = () => { try { const o = JSON.parse(localStorage.getItem(KEY) || '{}'); return {i: o.i >= 0 && o.i < LOFI.length ? +o.i : 0, off: !!o.off, sh: 'sh' in o ? !!o.sh : !('i' in o || 'off' in o)}; } catch (e) { return {i: 0, off: false, sh: true}; } };
  const setPref = o => { try { localStorage.setItem(KEY, JSON.stringify({...pref(), ...o})); } catch (e) {} };
  const playing = () => !!a && !a.paused;
  let si = -1, bag = []; /* Aléatoire : piste en cours, puis les suivantes déjà tirées */
  const fill = () => { if (!bag.length) bag = mixOrder(LOFI.map((x, i) => i), si); };
  const adv = () => { fill(); si = bag.shift(); fill(); };
  const idx = () => { const p = pref(); if (!p.sh) return p.i; if (si < 0) adv(); return si; };
  const file = i => `assets/lofi/${LOFI[i][0]}.mp3`;
  const el = () => {
    if (!a) { a = mkAudio(); a.preload = 'none'; a.loop = true; a.volume = lofiV(); a.addEventListener('play', upd); a.addEventListener('pause', upd);
      a.addEventListener('ended', () => { if (src && pref().sh && !pref().off) { adv(); play(); } });
      a.addEventListener('timeupdate', () => { if (a.isMix && !a.loop && bag.length && a.duration - a.currentTime < 15) mixBuf(actx, file(bag[0])).catch(() => {}); }); /* la suivante est prête : pas de trou */ }
    return a;
  };
  function load() { const f = file(idx()); if (src !== f) { src = f; el().src = f; } el().loop = !pref().sh; }
  function play() { clearInterval(fadeT); load(); el().volume = lofiV(); const p = el().play(); if (p && p.catch) p.catch(() => upd()); upd(); }
  function free() { clearInterval(fadeT); if (!a) return; a.pause(); a.removeAttribute('src'); try { a.load(); } catch (e) {} src = ''; }
  const label = () => pref().off ? T('Aucune musique', 'No music') : LOFI[idx()][1];
  function upd() {
    const b = document.getElementById('lofib'), t = document.getElementById('lofit');
    if (b) { b.innerHTML = playing() ? icf('pause', 16) : icf('play', 16); b.setAttribute('aria-label', playing() ? T('Mettre la musique en pause', 'Pause music') : T('Lancer la musique', 'Play music')); }
    if (t) t.textContent = label();
    const k = document.getElementById('lofii'); if (k) k.innerHTML = pillIc();
  }
  const pillIc = () => ic(pref().sh && !pref().off ? 'shuffle' : 'music', 18);
  function pick(i) { if (i === -2) { const p = pref(); if (!p.sh || si < 0) { if (playing()) { si = p.i; bag = []; fill(); } else adv(); } setPref({sh: true, off: false}); play(); return; }
    if (i < 0) { setPref({off: true}); free(); upd(); return; } setPref({i, sh: false, off: false}); play(); }
  return {
    playing, label, pick,
    setVol() { clearInterval(fadeT); if (a) a.volume = lofiV(); },
    start() { const p = pref(); if (!p.off) { if (p.sh && !src) adv(); play(); } else upd(); }, /* Aléatoire : chaque séance commence par une autre piste */
    toggle() { if (playing()) el().pause(); else { if (pref().off) setPref({off: false}); play(); } },
    next() { const p = pref(); if (p.sh) { adv(); setPref({off: false}); play(); return; } pick(p.off ? p.i : (p.i + 1) % LOFI.length); },
    stop() {
      if (!a || a.paused) { free(); return; }
      const v0 = a.volume; let k = 0; clearInterval(fadeT);
      fadeT = setInterval(() => { k++; a.volume = Math.max(0, v0 * (1 - k / 10)); if (k >= 10) free(); }, 50);
    },
    hide() { if (playing()) { hidPause = true; a.pause(); } },
    show() { if (hidPause && stp && !stp.done && !pref().off) play(); hidPause = false; },
    menu() {
      const p = pref(), on = i => i === -2 ? !p.off && p.sh : i < 0 ? p.off : !p.off && !p.sh && p.i === i;
      modal(`<div class="stmenu"><h2 style="margin-top:0">${T('Musique', 'Music')}</h2>
        <button class="btn block stlopt${on(-2) ? ' on' : ''}" data-act="lofi-pick" data-i="-2">${ic(on(-2) ? 'check' : 'shuffle', 18)} ${T('Aléatoire : les pistes s’enchaînent', 'Shuffle: plays one after another')}</button>
        ${LOFI.map(([, t], i) => `<button class="btn block stlopt${on(i) ? ' on' : ''}" data-act="lofi-pick" data-i="${i}">${ic(on(i) ? 'check' : 'music', 18)} ${esc(t)}</button>`).join('')}
        <button class="btn block stlopt${on(-1) ? ' on' : ''}" data-act="lofi-pick" data-i="-1">${ic(on(-1) ? 'check' : 'x', 18)} ${T('Aucune musique', 'No music')}</button>
        <div class="sgrp" style="margin-top:12px">${volRow('lofiVol', T('Volume de la musique', 'Music volume'), S.settings.lofiVol ?? 50)}</div>
        <button class="btn block ghost" data-act="snd-panel" style="margin-top:8px">${ic('vol', 18)} ${T('Tous les sons et la musique', 'All sounds and music')}</button></div>`);
    },
    pill() {
      const on = playing();
      return `<div class="stlofi"><span id="lofii" style="display:contents">${pillIc()}</span><button class="stlt" data-act="lofi-menu" aria-haspopup="dialog"><b>${T('Lo-Fi Étirements', 'Lo-Fi Stretching')}</b> · <span id="lofit">${esc(label())}</span></button>
        <button id="lofib" data-act="lofi-tog" aria-label="${on ? T('Mettre la musique en pause', 'Pause music') : T('Lancer la musique', 'Play music')}">${on ? icf('pause', 16) : icf('play', 16)}</button>
        <button data-act="lofi-next" aria-label="${T('Piste suivante', 'Next track')}">${icf('skipf', 16)}</button></div>`;
    }
  };
})();
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { Lofi.hide(); return; }
  if (stp && !stp.done) { stWakeOn(); Lofi.show(); }
});
/* Image d'un étirement : ta photo, sinon l'animation de la bibliothèque (couleurs inversées pour le thème sombre) */
function stImg(st) {
  if (imgOk(st.it.img)) return `<div class="stgif"><img src="${esc(imgOk(st.it.img))}" alt="" referrerpolicy="no-referrer" onerror="this.parentNode.classList.add('none');this.remove()">${st.it.yt ? `<a class="styt" href="${esc(ytAt(st.it.yt, st.it.ts))}" target="_blank" rel="noopener">${ic('play', 16)} ${T('Vidéo', 'Video')}</a>` : ''}</div>`; /* 12.103.0 */
  const own = stOwn(st.it);
  if (own) return `<div class="stgif own"><img src="${own}" alt=""></div>`;
  if (st.L && rdOf(st.L)) return `<div class="stgif rd"><img src="${gifUrl(st.L)}" alt="" referrerpolicy="no-referrer" onerror="this.parentNode.classList.add('none');this.remove()"></div>`;
  const wg = wgOf(st.it.wg); /* 12.109.0 : image de wger.de, avec son auteur */
  if (wg) return `<div class="stgif wg"><img src="${esc(wg.u)}" alt="" referrerpolicy="no-referrer" onerror="this.parentNode.classList.add('none');this.remove()"><span class="wgby">${esc(wgBy(wg))}</span>${st.it.yt ? `<a class="styt" href="${esc(ytAt(st.it.yt, st.it.ts))}" target="_blank" rel="noopener">${ic('play', 16)} ${T('Vidéo', 'Video')}</a>` : ''}</div>`;
  const yt = ytThumb(st.it.yt); /* 12.92 : pas d'image dans la bibliothèque : on montre l'image de la vidéo, sans devoir l'ouvrir */
  if (yt) return `<div class="stgif yt"><img src="${yt}" alt="" referrerpolicy="no-referrer" onerror="this.parentNode.classList.add('none');this.remove()"><a class="styt" href="${esc(ytAt(st.it.yt, st.it.ts))}" target="_blank" rel="noopener" aria-label="${T('Voir la vidéo', 'Watch the video')}">${ic('play', 16)} ${T('Vidéo', 'Video')}</a></div>`;
  return '';
}
function stGoto(i) {
  stp.i = i; const st = stp.steps[i], pv = stp.steps[i - 1], same = pv && pv.k === st.k;
  stp.phase = 'prep'; stp.dur = stp.rt.free ? (i ? stp.rt.free.r : 5) : same ? (pv.set !== st.set ? (stK(st.it) === 'reps' ? 15 : 10) : stPrep()) : stPrep(); /* 12.92 : même pause pour changer de côté que pour changer d'exercice */ stp.end = Date.now() + stp.dur * 1000; stp.last = -1; if (stp.paused) stp.paused = stp.dur * 1000; else vidLofiBack();
  stDraw(true); stSave();
  if (typeof notifOn === 'function' && notifOn()) notify(stName(st.it), (sideTxt(st.side) ? sideTxt(st.side) + ' · ' : '') + (stK(st.it) === 'reps' ? String(st.it.reps || 10) + ' ' + T('rép.', 'reps') : (+st.it.sec || 30) + ' s'), {silent: true});
}
/* 12.185.0 : pause et « Fait » partagés par le lecteur et la barre du bas (lecteur fermé : rien à redessiner, on enregistre quand même) */
function stPauseTog() { if (!stp || stp.done) return; if (stp.paused) { stp.end = Date.now() + stp.paused; stp.paused = null; vidLofiBack(); } else stp.paused = Math.max(0, stp.end - Date.now()); stDraw(true); stSave(); }
function stNextStep() { if (!stp || stp.done) return; stFreeMore(); if (stp.phase === 'reps') { stp.held += Math.round((Date.now() - (stp.r0 || Date.now())) / 1000); haptic([60, 40, 60]); } if (stp.i + 1 >= stp.steps.length) stFinish(); else stGoto(stp.i + 1); }
/* 12.289.0 : durée vraiment faite. stp.off = temps à ne pas compter : pauses, et appli fermée ou endormie (plus de 2 min sans battement).
   Avant, une séance mise en pause ou reprise le lendemain s'enregistrait avec toutes ces heures. */
const stSec = () => Math.max(0, Math.round((Date.now() - stp.t0 - (stp.off || 0)) / 1000));
function stTick() {
  if (!stp || stp.done) return;
  { const now = Date.now(), dt = now - (stp.lt || now); stp.lt = now; if (stp.paused != null || dt > 120000) stp.off = (stp.off || 0) + dt; }
  { const el = $('#stel'); if (el) { const t = stSec(); el.textContent = t >= 3600 ? `${Math.floor(t / 3600)}:${pad2(Math.floor(t / 60) % 60)}:${pad2(t % 60)}` : `${Math.floor(t / 60)}:${pad2(t % 60)}`; } }
  if (stp.paused || stp.phase === 'reps') return;
  const left = (stp.end - Date.now()) / 1000, s = Math.ceil(left);
  if (s !== stp.last && s <= 3 && s >= 1 && S.settings.sound !== false) { try { playSnd(false, actx.currentTime, false); } catch (e) {} }
  stp.last = s;
  if (left <= 0) {
    if (stp.phase === 'prep') {
      const st = stp.steps[stp.i];
      if (stK(st.it) === 'reps') { stp.phase = 'reps'; stp.r0 = Date.now(); haptic(120); stDraw(true); return; }
      stp.phase = 'hold'; stp.dur = +st.it.sec || 30; stp.end = Date.now() + stp.dur * 1000; stp.last = -1;
      if (stp.rt.free) stDraw(true); /* la pilule « Ensuite » change avec la phase */
      haptic(120);
      if (typeof notifOn === 'function' && notifOn()) notify(T('Tiens : ', 'Hold: ') + stName(st.it), (sideTxt(st.side) ? sideTxt(st.side) + ' · ' : '') + stp.dur + ' s');
    } else {
      stp.held += stp.dur;
      haptic([150, 80, 150]);
      try { if (S.settings.sound !== false) playSnd(true, actx.currentTime, false); } catch (e) {}
      stFreeMore();
      if (stp.i + 1 >= stp.steps.length) { stFinish(); return; }
      stGoto(stp.i + 1); return;
    }
  }
  stDraw(false);
}
function stFinish() {
  if (!stp || stp.done) return;
  const sec = stSec(), rt = stp.rt;
  const rounds = rt.free ? Math.max(1, stp.steps[stp.i].set) : 0;
  const items = rt.items.map(({n, lib, k, sets, reps, hold, sides, sec, img, yt, ts, en, wg, note}) => ({n: [...n], lib, k, sets: rt.free ? rounds : sets, reps, hold, sides, sec, ...(rt.id === 'live' ? {img, yt, ts, en, wg, note} : {})})); /* séance d'un ami (live) : pas de routine d'origine chez moi, elle garde donc ses images et ses consignes */
  setTimeout(() => { try { stCheck(); } catch (e) {} }, 800);
  if (!rt.free) try { plDone('st', rt.id); } catch (e) {}
  if (!rt.free || sec >= 30) { (S.stretchLog = S.stretchLog || []).push({id: 'stretch-' + stp.t0, date: new Date().toISOString(), rid: rt.id, name: T(rt.n[0], rt.n[1] || rt.n[0]), sec, items}); if (!rt.free) try { sessEnd('s', 'stretch-' + stp.t0, rt); } catch (e) {} try { actGrant('st', {id: 'stretch-' + stp.t0, sec}, 1500); } catch (e) {} }
  try { if (compOn() && GAME()) { const ck = compOf(); if (ck.st >= 0) { const a = bondAdd('st'); if (a) setTimeout(() => notice(T(`${ck.name} : +${a} cœurs d’amitié`, `${ck.name}: +${a} friendship hearts`)), 900); } } } catch (e) {}
  save(); clearInterval(stp.int); clearNotif(); try { if (frOn()) frQueue(false); } catch (e) {}
  stp.done = true; stSave(); setTimeout(() => liveSync(true), 100); stp.fin = `<div style="text-align:center"><div class="stfin">${ic('ccheck', 46)}</div><h2>${T('Bravo, séance terminée!', 'Well done, session complete!')}</h2><p class="muted">${esc(T(rt.n[0], rt.n[1] || rt.n[0]))} · ${fmtDur(sec * 1000)}</p><div class="stchips" style="justify-content:center;margin-bottom:14px"><span>${ic('person', 15)} ${rt.free ? `${rounds} ${T(rounds > 1 ? 'tours' : 'tour', rounds > 1 ? 'rounds' : 'round')}` : `${rt.items.length} ${T('étirements', 'stretches')}`}</span><span>${ic('flame', 15)} ${(S.stretchLog || []).filter(x => new Date(x.date) >= weekStart(new Date())).length} ${T('cette semaine', 'this week')}</span></div>${(() => { try { return FamVoice.fin('st_end', {}, {silent: true}); } catch (e) { return ''; } })()}<button class="btn primary block" data-act="st-done">${T('Terminer', 'Finish')}</button></div>`;
  try { if (stWake) stWake.release(); } catch (e) {} stWake = null; Lofi.stop();
  if (cur().v === 'stplay') render(); else go('stplay'); confetti(true);
}
function stSuggest(h) {
  const LEG = ['quads', 'hamstrings', 'glutes', 'calves', 'adductors', 'abductors']; let lo = 0, up = 0;
  h.exercises.forEach(e => { const L = libEntry(e.name), n = work(e.sets).length; if (!L) return; if (L.p.some(m => LEG.includes(m))) lo += n; else up += n; });
  return lo > up ? 'p_lower' : 'p_upper';
}


