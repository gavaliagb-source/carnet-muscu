/* ---------- Vidéos jouées dans l'appli (12.140.0) ----------
   Tout lien vidéo touché (YouTube, TikTok, Instagram, Vimeo, fichier vidéo) s'ouvre dans la fenêtre #vidp ; un lien de recherche YouTube ouvre la fenêtre « colle le lien ».
   L'écouteur est en phase de capture : aucun bouton n'a rien à faire de spécial. Un lien marqué data-ext sort de l'appli. */
function vidUrlT(u) {
  let x; try { x = new URL(u); } catch (e) { return null; }
  const v = x.searchParams.get('t') || x.searchParams.get('start') || ''; if (!v) return null;
  const m = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/.exec(v); return m ? (+m[1] || 0) * 3600 + (+m[2] || 0) * 60 + (+m[3] || 0) : null;
}
/* Adresse du lecteur à intégrer : {src, v (vertical), file}, ou null si ce site ne peut pas jouer ici */
function vidEmb(url) {
  let x; try { x = new URL(String(url || '').trim()); } catch (e) { return null; }
  if (x.protocol !== 'https:') return null;
  const h = x.hostname.toLowerCase().replace(/^(?:www|m)\./, ''), id = ytId(x.href), t = vidUrlT(x.href); let m;
  if (id) return {src: `https://www.youtube-nocookie.com/embed/${id}?playsinline=1&rel=0&autoplay=1${t > 0 ? '&start=' + t : ''}`, v: /^\/shorts\//.test(x.pathname)};
  if (h === 'tiktok.com' && (m = /\/(?:video|v)\/(\d{8,25})/.exec(x.pathname))) return {src: `https://www.tiktok.com/player/v1/${m[1]}?autoplay=1&rel=0`, v: true};
  if (h === 'instagram.com' && (m = /\/(?:p|reel|reels|tv)\/([\w-]{5,40})/.exec(x.pathname))) return {src: `https://www.instagram.com/p/${m[1]}/embed/`, v: true};
  if ((h === 'vimeo.com' || h === 'player.vimeo.com') && (m = /\/(\d{6,12})(?:\/|$)/.exec(x.pathname))) return {src: `https://player.vimeo.com/video/${m[1]}?autoplay=1${t > 0 ? '#t=' + t + 's' : ''}`};
  if (/\.(?:mp4|webm|m4v|mov)$/i.test(x.pathname)) return {src: x.href + (t > 0 && !x.hash ? '#t=' + t : ''), file: true};
  return null;
}
const ytQ = u => { try { const x = new URL(String(u || '').trim()); return /^(?:www\.|m\.)?youtube\.com$/i.test(x.hostname) && x.pathname === '/results' ? (x.searchParams.get('search_query') || x.searchParams.get('q') || '').trim() : ''; } catch (e) { return ''; } };
let vidLofi = false; /* la musique a été coupée par une vidéo : elle repart quand le joueur relance le minuteur */
function vidPause() {
  if (!stp || stp.done) return;
  if (Lofi.playing()) { Lofi.toggle(); vidLofi = true; }
  if (!stp.paused && stp.phase !== 'reps') { stp.paused = Math.max(1, stp.end - Date.now()); stDraw(true); stSave(); }
}
function vidLofiBack() { if (vidLofi) { vidLofi = false; if (!Lofi.playing()) Lofi.start(); } }
function vidOpen(url, title) {
  const e = vidEmb(url); if (!e) return false;
  vidPause();
  const t = vidUrlT(url), yt = !!ytId(url), nm = esc(title || T('Vidéo', 'Video'));
  modal(`<div class="row between" style="gap:10px;margin-bottom:10px"><h2 style="margin:0;font-size:18px;min-width:0">${nm}</h2><button class="btn sm" data-act="close" aria-label="${T('Fermer', 'Close')}">✕</button></div>
    <div class="vpw${e.v ? ' v' : ''}">${e.file ? `<video src="${esc(e.src)}" controls autoplay playsinline></video>` : `<iframe src="${esc(e.src)}" title="${nm}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`}</div>
    ${t > 0 ? `<p class="small muted" style="margin:8px 0 0">${T(`La vidéo commence à ${vidMmss(t)}, au moment de l’exercice.`, `The video starts at ${vidMmss(t)}, at the exercise.`)}</p>` : ''}
    <p class="small muted" style="margin:10px 0 0;text-align:center"><a href="${esc(url)}" target="_blank" rel="noopener" data-ext style="color:inherit">${yt ? T('La vidéo ne se lance pas? Ouvrir dans YouTube', 'Video not playing? Open in YouTube') : T('La vidéo ne se lance pas? Ouvrir le lien', 'Video not playing? Open the link')}</a></p>`, {id: 'vidp'});
  return true;
}
/* Exercice qui n'a qu'une recherche YouTube : le joueur colle le lien trouvé, gardé pour toujours à la place de la recherche */
function vidFindOpen(url) {
  vidPause(); const q = ytQ(url);
  modal(`<h2 style="margin-top:0">${T('Choisir la vidéo', 'Choose the video')}</h2>
    <p class="small muted">${T('Cet exercice n’a pas encore de vidéo, seulement une recherche YouTube. Trouve celle que tu aimes, touche Partager puis Copier le lien, et colle-le ici. Elle se lancera ensuite directement dans l’appli.', 'This exercise has no video yet, only a YouTube search. Find one you like, tap Share then Copy link, and paste it here. It will always play in the app after that.')}</p>
    <a class="btn" href="${esc(url)}" target="_blank" rel="noopener" data-ext style="display:flex;align-items:center;justify-content:center;gap:6px;width:100%;box-sizing:border-box;margin-top:12px;text-decoration:none">${ic('search', 16)} ${T('Chercher sur YouTube', 'Search on YouTube')}</a>
    <input id="vidfu" inputmode="url" placeholder="https://youtu.be/…" aria-label="${T('Lien de la vidéo', 'Video link')}" style="margin:12px 0 0">
    <p class="small" id="vidfe" style="margin:6px 0 0;color:var(--danger)"></p>
    <button class="btn primary block" data-act="vid-keep" data-q="${esc(q)}" style="margin-top:8px">${ic('play', 16)} ${T('Enregistrer et regarder', 'Save and watch')}</button>
    <button class="btn block ghost" data-act="close" style="margin-top:8px">${T('Fermer', 'Close')}</button>`, {id: 'vidf'});
}
/* Remplace la recherche par la vraie vidéo partout où elle est rangée */
function vidSwap(q, url) {
  let n = 0; const st = L => (L || []).forEach(it => { if (it && ytQ(it.yt) === q) { it.yt = url; delete it.ts; n++; } });
  const wo = o => { if (o && ytQ(o.vid) === q) { o.vid = url; delete o.vt; n++; } };
  (S.stretches || []).forEach(r => st(r.items)); if (stp) { st(stp.rt && stp.rt.items); st((stp.steps || []).map(x => x.it)); }
  (S.routines || []).forEach(r => (r.exercises || []).forEach(wo)); ((S.active && S.active.exercises) || []).forEach(e => wo(e.target));
  if (S.exYt) Object.keys(S.exYt).forEach(k => { if (ytQ(S.exYt[k]) === q) { S.exYt[k] = url; n++; } });
  if (n) { save(); if (stp) stSave(); }
  return n;
}
function vidKeep(q) {
  const m = /https?:\/\/\S+/i.exec((($('#vidfu') || {}).value || '')), err = $('#vidfe'); let u = m ? m[0].replace(/^http:/i, 'https:') : '';
  if (!u || !vidEmb(u)) { if (err) err.textContent = T('Ce lien ne peut pas être lu ici. Colle le lien d’une vidéo YouTube, TikTok, Instagram ou Vimeo.', 'This link can’t be played here. Paste a YouTube, TikTok, Instagram or Vimeo video link.'); return; }
  try { const x = new URL(u); x.searchParams.delete('si'); u = x.toString(); } catch (e) {}
  if (!q) return; vidSwap(q, u); closeModal();
  document.querySelectorAll('a[href]').forEach(a => { if (ytQ(a.href) === q) a.href = u; });
  const f = $('#exmyt'); if (f && ytQ(f.value) === q) f.value = u;
  if (stEx) stExDraw(); if (stp && !stp.done) stDraw(true);
  vidOpen(u);
}
document.addEventListener('click', e => {
  const a = e.target.closest && e.target.closest('a[href]'); if (!a || a.dataset.ext !== undefined || e.ctrlKey || e.metaKey) return;
  const q = ytQ(a.href); if (!q && !vidEmb(a.href)) return;
  e.preventDefault(); e.stopPropagation();
  if (q) { vidFindOpen(a.href); return; }
  let nm = a.dataset.vt || ''; const st = stp && a.closest('#stpw, #stpl') ? stp.steps[stp.i] : null; if (!nm && st) nm = stName(st.it);
  if (!nm) { const c = a.closest('.card, .sheet'), h = c && c.querySelector('h3, h2'); if (h) nm = h.textContent.trim().slice(0, 80); }
  vidOpen(a.href, nm);
}, true);
let vidD = null, vidK = 'stretch';
function openVidImport(kind, txt) {
  if (txt) { openVidImportOld(kind, txt); return; } const k = kind === 'workout' ? 'workout' : 'stretch';
  gemDlg({title: T('Importer depuis une vidéo', 'Import from a video'), hint: T('Colle le lien d’une vidéo YouTube : le coach la regarde et en tire les exercices.', 'Paste a YouTube video link: the coach watches it and lists the exercises.'), yt: true, extra: T('ex. seulement la partie étirements', 'e.g. only the stretching part'),
    prompt: (url, x) => vidPrompt(k) + '\n' + url + (x ? '\n' + x : ''), done: t => openVidImportOld(k, t), fallback: () => openVidImportOld(k)});
}
function openVidImportOld(kind, txt) {
  vidK = kind === 'workout' ? 'workout' : 'stretch'; vidD = null;
  modal(`<div class="row between"><h2>${T('Importer depuis une vidéo', 'Import from a video')}</h2><button class="btn sm" data-act="close" aria-label="${T('Fermer', 'Close')}">✕</button></div>
    <p class="small muted" style="margin:0 0 8px">1. ${T('Copie ce message, colle-le dans Gemini, puis ajoute le lien de ta vidéo YouTube à la fin.', 'Copy this message, paste it into Gemini, then add your YouTube video link at the end.')}</p>
    <button class="btn primary block" data-act="vid-copy">${ic('copy', 16)} ${T('Copier le message pour Gemini', 'Copy the message for Gemini')}</button>
    <details class="vidpr"><summary class="small muted">${T('Voir le message', 'Show the message')}</summary><pre>${esc(vidPrompt(vidK))}</pre></details>
    <p class="small muted" style="margin:14px 0 8px">2. ${T('Colle ici la réponse de Gemini, au complet.', 'Paste Gemini\'s whole answer here.')}</p>
    <textarea id="vidta" class="short" style="min-height:120px" spellcheck="false"></textarea>
    <button class="btn sm" data-act="vid-clip" style="margin-top:6px">${ic('down', 15)} ${T('Coller', 'Paste')}</button>
    <div id="vidpv"></div>`, {id: 'vidimp'});
  const ta = $('#vidta');
  ta.addEventListener('input', () => vidPv(ta.value));
  $('#vidpv').addEventListener('input', vidIn);
  if (txt) { ta.value = txt; vidPv(txt); }
}
function vidPv(txt) { vidD = vidParse(txt, vidK); vidDraw(); }
function vidDraw() {
  const box = $('#vidpv'), d = vidD; if (!box) return;
  if (!d) { const v = (($('#vidta') || {}).value || '').trim(); box.innerHTML = v ? `<p class="small muted" style="margin:10px 0 0">${T('Aucun exercice reconnu pour l\'instant.', 'No exercise recognized yet.')}</p>` : ''; return; }
  const st = d.type === 'stretch', num = (f, i, v, lab) => `<label class="vidf"><span>${lab}</span><input data-vid="${f}" data-i="${i}" type="number" inputmode="numeric" min="0" value="${v ?? ''}"></label>`;
  const txtF = (f, i, v, lab) => `<label class="vidf"><span>${lab}</span><input data-vid="${f}" data-i="${i}" value="${esc(v || '')}"></label>`;
  box.innerHTML = `<p class="small" style="margin:16px 0 8px"><b>3. ${T('Vérifie et ajuste', 'Check and adjust')}</b></p>
    <input data-vid="title" value="${esc(d.title)}" placeholder="${T('Nom de la routine', 'Routine name')}" aria-label="${T('Nom de la routine', 'Routine name')}">
    <div class="seg" style="margin:8px 0">${[['stretch', T('Étirements', 'Stretching')], ['workout', T('Musculation', 'Strength')]].map(([k, l]) => `<button class="${d.type === k ? 'on' : ''}" data-act="vid-type" data-v="${k}">${l}</button>`).join('')}</div>
    <input data-vid="url" inputmode="url" value="${esc(d.url)}" placeholder="${T('Lien de la vidéo YouTube', 'YouTube video link')}" aria-label="${T('Lien de la vidéo', 'Video link')}">
    <p class="muted small" style="margin:10px 0 6px">${d.groups ? `<b>${T(`${d.groups.length} séances`, `${d.groups.length} workouts`)}</b> · ` : ''}${d.items.length} ${T('exercices', 'exercises')} · ${T('à gauche : début dans la vidéo (mm:ss)', 'on the left: start in the video (mm:ss)')}</p>
    <div class="vidlist">${d.items.map((x, i) => `${d.groups && (i === 0 || d.items[i - 1].g !== x.g) ? `<input class="vidgt" data-vid="gt" data-i="${x.g}" value="${esc(d.groups[x.g] || '')}" aria-label="${T('Nom de la séance', 'Workout name')}" style="margin:${i ? 16 : 4}px 0 6px;font-weight:700">` : ''}<div class="vidrow"><div class="row" style="gap:6px"><input class="vidt" data-vid="t" data-i="${i}" value="${x.t != null ? vidMmss(x.t) : ''}" placeholder="mm:ss" aria-label="${T('Début dans la vidéo', 'Start in the video')}"><input class="vidn" data-vid="name" data-i="${i}" value="${esc(x.name)}" aria-label="${T('Nom', 'Name')}"><button class="reodel" data-act="vid-rm" data-i="${i}" aria-label="${T('Retirer', 'Remove')}">−</button></div>
      <div class="vidfs">${st ? (x.reps && !(x.sec > 0) ? txtF('reps', i, x.reps, T('Répétitions', 'Reps')) : num('sec', i, x.sec || 30, T('Tenir (s)', 'Hold (s)'))) + num('sets', i, x.sets || 1, T('Séries', 'Sets')) + `<button class="chip${x.sides ? ' on' : ''}" data-act="vid-side" data-i="${i}">${T('Chaque côté', 'Each side')}</button>`
        : num('sets', i, x.sets || 3, T('Séries', 'Sets')) + txtF('reps', i, x.reps, T('Rép.', 'Reps')) + num('sec', i, x.sec || '', T('ou durée (s)', 'or time (s)')) + num('rest', i, x.rest || '', T('Repos (s)', 'Rest (s)'))}</div></div>`).join('')}</div>
    ${d.groups && !st ? `<label class="row" style="gap:8px;margin-top:12px;align-items:flex-start;font-size:14px"><input type="checkbox" id="vidcyc" style="width:18px;height:18px;flex:none;margin-top:2px"${d.cyc ? ' checked' : ''}><span>${T(`Mettre ces ${d.groups.length} séances dans mon horaire, en cycle (elles remplacent mon programme actuel ; mes anciennes routines restent dans leur dossier)`, `Put these ${d.groups.length} workouts in my schedule, as a cycle (they replace my current program; my old routines stay in their folder)`)}</span></label>` : ''}
    <button class="btn primary block" data-act="vid-save" style="margin-top:12px">${d.groups ? (st ? T(`Ajouter ${d.groups.length} routines d’étirement`, `Add ${d.groups.length} stretching routines`) : T(`Créer les ${d.groups.length} séances`, `Create the ${d.groups.length} workouts`)) : st ? T('Ajouter à mes étirements', 'Add to my stretches') : T('Ajouter à mes routines', 'Add to my routines')}</button>`;
}
function vidIn(e) {
  const el = e.target, f = el.dataset.vid, d = vidD; if (!f || !d) return;
  const x = d.items[+el.dataset.i], v = el.value;
  if (f === 'title') d.title = v.slice(0, 60);
  else if (f === 'gt' && d.groups) d.groups[+el.dataset.i] = v.slice(0, 60);
  else if (f === 'url') d.url = v.trim();
  else if (!x) return;
  else if (f === 'name') x.name = v.slice(0, 80);
  else if (f === 't') x.t = v.trim() ? vidSec(v) : null;
  else if (f === 'reps') x.reps = v.trim().slice(0, 12);
  else x[f] = Math.max(0, Math.min(f === 'sets' ? 10 : 600, Math.round(+v || 0)));
}
/* 12.272.0 (demande du propriétaire) : après un import vidéo, image cherchée pour chaque exercice inconnu (bibliothèque par le nom anglais, puis wger), comme pour une routine écrite par l'IA */
function vidImgs(kind, objs, items) {
  try {
    if (kind === 'stretch') objs.forEach(rt => { rt.wgk = 1; stWgFill(rt).then(() => save()).catch(() => {}); });
    else objs.forEach(r => r.exercises.forEach((e, k) => { const x = items(r)[k]; if (!x) return; const en = x.en || (isEN() ? x.name : ''); exMediaFrom({name: e.name, ...(en ? {en} : {})}); }));
    save();
  } catch (e) {}
}
function vidSave() {
  const d = vidD; if (!d) { toast(T('Colle d\'abord la réponse de Gemini', 'Paste Gemini\'s answer first')); return; }
  d.items = d.items.filter(x => String(x.name || '').trim()).map(x => ({...x, name: x.name.trim()}));
  if (!d.items.length) { toast(T('Aucun exercice à ajouter', 'No exercise to add')); return; }
  if (d.url && !/^https?:\/\/\S+$/i.test(d.url)) { toast(T('Le lien de la vidéo doit commencer par https://', 'The video link must start with https://')); return; }
  d.url = d.url.replace(/^http:/i, 'https:'); d.title = d.title.trim() || T('Routine vidéo', 'Video routine');
  if (d.groups) { /* 12.270.0 : une routine par séance de la vidéo */
    const cy = !!($('#vidcyc') && $('#vidcyc').checked), G = d.groups.map((n, g) => ({...d, title: String(n || '').trim() || T(`Séance ${g + 1}`, `Workout ${g + 1}`), items: d.items.filter(x => x.g === g), groups: undefined})).filter(x => x.items.length);
    if (d.type === 'stretch') { const RS = G.map(x => vidToStretch(x, 's' + uid())); RS.forEach(rt => (S.stretches = S.stretches || []).push(rt)); vidImgs('stretch', RS); save(); vidD = null; closeAll(); setRoot('stretch'); render(); toast(T(`${G.length} routines d’étirement ajoutées`, `${G.length} stretching routines added`)); return; }
    const fd = d.title.slice(0, 40); if (!S.folders.includes(fd)) S.folders.push(fd); const RR = G.map(x => { const r = vidToRoutine(x, uid(), fd); S.routines.push(r); r._g = x; return r; }), ids = RR.map(r => r.id); vidImgs('workout', RR, r => r._g.items); RR.forEach(r => { delete r._g; });
    if (cy) { const c = cyc(); c.on = true; c.order = ids; }
    save(); vidD = null; closeAll(); setRoot('train'); render();
    toast(T(`${ids.length} séances créées dans « ${fd} »${cy ? ', en cycle dans ton horaire' : ''}`, `${ids.length} workouts created in “${fd}”${cy ? ', as a cycle in your schedule' : ''}`)); return;
  }
  if (d.type === 'stretch') {
    const rt = vidToStretch(d, 's' + uid()); (S.stretches = S.stretches || []).push(rt); vidImgs('stretch', [rt]); save(); vidD = null; closeAll(); setRoot('stretch'); render();
    toast(T(`Routine « ${d.title} » ajoutée : ${rt.items.length} étirements`, `Routine “${d.title}” added: ${rt.items.length} stretches`));
  } else {
    const r = vidToRoutine(d, uid(), DEF_FOLDER); if (!S.folders.includes(DEF_FOLDER)) S.folders.push(DEF_FOLDER); S.routines.push(r); vidImgs('workout', [r], () => d.items); save(); vidD = null; closeAll(); setRoot('train'); stack.push({v: 'routine', rid: r.id}); render();
    toast(T(`Routine « ${r.name} » ajoutée : ${r.exercises.length} exercices`, `Routine “${r.name}” added: ${r.exercises.length} exercises`));
  }
}
