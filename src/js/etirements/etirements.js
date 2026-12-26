/* ===================== Étirements et mobilité (minuteur guidé) ===================== */
const SI = (fr, en, lib, sec, sides) => ({n: [fr, en], lib, sec, sides: !!sides});
const ST_PRESETS = [
  {id: 'p_upper', n: ['Après Upper', 'After Upper'], d: ['Pectoraux, épaules, dos, bras', 'Chest, shoulders, back, arms'], items: [
    SI('Pectoraux et avant des épaules', 'Chest and front shoulders', 'Chest And Front Of Shoulder Stretch', 30, 1),
    SI('Dorsaux à genoux', 'Kneeling lats', 'Kneeling Lat Stretch', 30),
    SI('Étirement latéral debout', 'Standing side stretch', 'Standing Side Bend', 30, 1),
    SI('Arrière des épaules', 'Rear delts', 'Rear Deltoid Stretch', 30, 1),
    SI('Triceps au-dessus de la tête', 'Overhead triceps', 'Overhead Triceps Stretch', 30, 1),
    SI('Haut du dos (enfiler l’aiguille)', 'Upper back (thread the needle)', 'Thread the Needle', 30, 1),
    SI('Cou sur le côté', 'Neck side stretch', 'Neck Side Stretch', 20, 1),
    SI('Poignets et avant-bras', 'Wrists and forearms', 'Kneeling Wrist Stretch', 30)]},
  {id: 'p_lower', n: ['Après Lower', 'After Lower'], d: ['Quadriceps, ischios, fessiers, mollets, hanches', 'Quads, hamstrings, glutes, calves, hips'], items: [
    SI('Quadriceps couché sur le côté', 'Side-lying quads', 'Lying (Side) Quads Stretch', 30, 1),
    SI('Fléchisseurs de hanche', 'Hip flexors', 'Kneeling Hip Flexor Stretch', 30, 1),
    SI('Ischio-jambiers', 'Hamstrings', 'Bench Hamstring Stretch', 30, 1),
    SI('Fessiers assis', 'Seated glutes', 'Seated Glute Stretch', 30, 1),
    SI('Piriforme', 'Piriformis', 'Seated Piriformis Stretch', 30, 1),
    SI('Adducteurs (papillon)', 'Adductors (butterfly)', 'Butterfly Yoga Pose', 40),
    SI('Mollets au mur', 'Calves against the wall', 'Calf Stretch With Hands Against Wall', 30, 1),
    SI('Posture de l’enfant', 'Child’s pose', 'Child\'s Pose', 30)]},
  {id: 'p_full', n: ['Corps complet', 'Full body'], d: ['Tout le corps, idéal les jours de repos', 'Whole body, great on rest days'], items: [
    SI('Le meilleur étirement du monde', 'World’s greatest stretch', 'World Greatest Stretch', 30, 1),
    SI('Pectoraux et avant des épaules', 'Chest and front shoulders', 'Chest And Front Of Shoulder Stretch', 30, 1),
    SI('Dorsaux à genoux', 'Kneeling lats', 'Kneeling Lat Stretch', 30),
    SI('Triceps au-dessus de la tête', 'Overhead triceps', 'Overhead Triceps Stretch', 30, 1),
    SI('Fléchisseurs de hanche', 'Hip flexors', 'Kneeling Hip Flexor Stretch', 30, 1),
    SI('Ischio-jambiers', 'Hamstrings', 'Head-to-Knee Pose', 30, 1),
    SI('Fessiers assis', 'Seated glutes', 'Seated Glute Stretch', 30, 1),
    SI('Mollets au mur', 'Calves against the wall', 'Calf Stretch With Hands Against Wall', 30, 1),
    SI('Colonne vertébrale', 'Spine', 'Spine Stretch', 30),
    SI('Cou sur le côté', 'Neck side stretch', 'Neck Side Stretch', 20, 1)]},
  {id: 'p_warm', n: ['Échauffement mobilité', 'Mobility warm-up'], d: ['5 min avant la séance, mouvements dynamiques', '5 min before training, dynamic moves'], items: [
    SI('Cercles de poignets', 'Wrist circles', 'Wrist Circles', 20),
    SI('Cercles de chevilles', 'Ankle circles', 'Ankle Circles', 20, 1),
    SI('Inchworm (marche des mains)', 'Inchworm', 'Inchworm', 40),
    SI('Le meilleur étirement du monde', 'World’s greatest stretch', 'World Greatest Stretch', 20, 1),
    SI('Montées de genoux', 'High knees', 'High Knees', 30),
    SI('Balancer de jambe', 'Leg swings', 'Front-to-Back Leg Swing', 20, 1),
    SI('Rotations du torse', 'Torso twists', 'Torso Twists', 30)]},
  {id: 'p_back', n: ['Dos et bas du dos', 'Back and lower back'], d: ['Soulage le dos après une grosse journée', 'Relieves your back after a long day'], items: [
    SI('Colonne vertébrale', 'Spine', 'Spine Stretch', 40),
    SI('Posture de l’enfant', 'Child’s pose', 'Child\'s Pose', 40),
    SI('Dorsaux à genoux', 'Kneeling lats', 'Kneeling Lat Stretch', 30),
    SI('Torsion couchée', 'Lying twist', 'Supine Spinal Twist', 30, 1),
    SI('Chat-vache', 'Cat-cow', 'Cat-Cow', 40),
    SI('Grenouille', 'Rocking frog', 'Rocking Frog Stretch', 40),
    SI('Haut du dos (enfiler l’aiguille)', 'Upper back (thread the needle)', 'Thread the Needle', 30, 1)]},
  {id: 'p_hips', n: ['Hanches et mobilité', 'Hips and mobility'], d: ['Pour un squat plus profond et des hanches souples', 'For a deeper squat and looser hips'], items: [
    SI('Chat-vache', 'Cat-cow', 'Cat-Cow', 30),
    SI('Hanches 90/90', '90/90 hold', '90/90 Hold', 40, 1),
    SI('Pigeon', 'Pigeon stretch', 'Pigeon Stretch', 40, 1),
    SI('Psoas à genoux', 'Kneeling hip flexor', 'Kneeling Hip Flexor Stretch', 40, 1),
    SI('Posture du lézard', 'Lizard stretch', 'Lizard Stretch', 30, 1),
    SI('Adducteurs debout', 'Standing adductors', 'Standing Adductor Stretch', 30, 1),
    SI('Squat profond', 'Deep squat', 'Garland Pose', 40)]},
  {id: 'p_night', n: ['Avant de dormir', 'Before bed'], d: ['Lent et couché, pour relâcher le corps', 'Slow and lying down, to unwind'], items: [
    SI('Posture de l’enfant', 'Child’s pose', 'Child\'s Pose', 60),
    SI('Genou vers la poitrine', 'Knee to chest', 'Knee-to-Chest Stretch', 30, 1),
    SI('Torsion couchée', 'Lying twist', 'Supine Spinal Twist', 40, 1),
    SI('Bébé heureux', 'Happy baby', 'Happy Baby Pose', 40),
    SI('Papillon couché', 'Reclined butterfly', 'Reclined Butterfly', 60),
    SI('Jambes au mur', 'Legs up the wall', 'Legs-Up-the-Wall Pose', 90)]}];
const stLibEn = new Map(); /* 12.170.0 : routine déjà enregistrée, sans image : le nom anglais donné par l'IA retrouve le dessin ajouté depuis */
const stLib = it => {
  const L = LIBMAP[LIBBYNAME[norm(it.lib)]] || exerciseGuideEntry(it.lib || stName(it)); if (!it.en || (L && rdOf(L))) return L;
  if (!stLibEn.has(it.en)) { const i = EX_IDS.get(exToken(it.en)), M = i && LIBMAP[i]; stLibEn.set(it.en, M && rdOf(M) ? M : null); }
  return stLibEn.get(it.en) || L;
};
const stName = it => T(it.n[0], it.n[1] || it.n[0]);
/* Ma photo d'un étirement : rangée sous un nom, retrouvée par l'autre (changer la langue de l'appli ne la perd plus) */
const stNames = it => [...new Set([stName(it), it.n[0], it.n[1]].filter(Boolean))];
const stOwn = it => { for (const n of stNames(it)) { const u = exMediaImg(n); if (u) return u; } return ''; };
const hidPre = () => (S.settings.hidePre = S.settings.hidePre || []);
/* ordre perso des éléments « prêts » (glisser ≡ en mode sélection) */
const preSort = (L, k) => { const o = ((S.settings.preOrder || {})[k]) || []; const ix = id => { const i = o.indexOf(id); return i < 0 ? 1e6 + L.findIndex(x => x.id === id) : i; }; return L.slice().sort((a, b) => ix(a.id) - ix(b.id)); };
const stPre = () => preSort(ST_PRESETS.filter(x => !hidPre().includes(x.id)), 's');
const stAll = () => [...ST_PRESETS, ...(S.stretches || [])];
const stPrep = () => +S.settings.stPrep > 0 ? +S.settings.stPrep : 5;
const stK = it => it.k === 'reps' ? 'reps' : 'hold';
const stSets = it => Math.max(1, Math.min(10, +it.sets || 1));
const stRepsN = it => +String(it.reps || 10).split('-').pop() || 10;
const stItemSec = it => stK(it) === 'reps' ? stSets(it) * stRepsN(it) * Math.max(3, +it.hold || 0) * (it.sides ? 2 : 1) + (stSets(it) - 1) * 15 : stSets(it) * (+it.sec || 30) * (it.sides ? 2 : 1) + (stSets(it) - 1) * 10;
const stDur = rt => rt.items.reduce((t, it) => t + stItemSec(it) + stPrep() + (it.sides ? stPrep() * stSets(it) : 0), 0);
const stVolTxt = it => { const n = stSets(it), sd = it.sides ? T(' par côté', ' per side') : '';
  if (stK(it) === 'reps') return `${n > 1 ? n + ' × ' : ''}${esc(String(it.reps || 10))} ${T('rép.', 'reps')}${+it.hold > 0 ? ' · ' + T(`tenir ${+it.hold} s`, `hold ${+it.hold} s`) : ''}${sd}`;
  return `${n > 1 ? n + ' × ' : ''}${+it.sec || 30} s${sd}`; };
const fmtMin = s => s >= 60 ? Math.round(s / 60) + ' min' : s + ' s';
/* Un étirement sans exercice identifié peut afficher sa photo personnelle. */
/* 12.109.0 : images quand l'IA n'en donne pas. 1) Bibliothèque de l'appli, trouvée par le nom anglais standard que l'IA donne (libFind).
   2) Sinon wger.de (base libre d'exercices, images CC BY-SA : on affiche l'auteur). Résultat gardé : S.wgImg[nom] = {u, a} ou {x: date} (rien trouvé, réessai après 30 j). */
function libFind(en) {
  const q = norm(en || ''); if (!q) return null;
  const hasImg = l => { try { return !!thumbUrl(l); } catch (e) { return !!l.media; } };
  if (LIBBYNAME[q] && hasImg(LIBMAP[LIBBYNAME[q]])) return LIBMAP[LIBBYNAME[q]];
  const xi = EX_IDS.get(exToken(q)); if (xi && LIBMAP[xi] && hasImg(LIBMAP[xi])) return LIBMAP[xi]; /* 12.170.0 : autres noms (« Pigeon Pose » = « Pigeon Stretch ») */
  const ws = words(en).filter(w => w.length > 2); if (!ws.length) return null;
  const c = LIB.filter(l => ws.every(w => l.nameWords.includes(w)) && hasImg(l)).sort((a, b) => a.name.length - b.name.length); /* seulement un exercice qui a une image */
  return c[0] || null;
}
const wgKey = t => norm(t || '').slice(0, 60);
const wgOf = t => { const v = (S.wgImg || {})[wgKey(t)]; return v && v.u ? v : null; };
const wgBusy = {};
async function wgFind(term) {
  const k = wgKey(term); if (!k || wgBusy[k]) return null;
  const m = S.wgImg = S.wgImg && typeof S.wgImg === 'object' ? S.wgImg : {}, old = m[k];
  if (old && (old.u || Date.now() - (old.x || 0) < 30 * 864e5)) return old.u ? old : null;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return null;
  wgBusy[k] = 1;
  try {
    let sg = [];
    for (const lang of ['english', 'en']) { try { const r = await fetch('https://wger.de/api/v2/exercise/search/?language=' + lang + '&term=' + encodeURIComponent(term)); if (r.ok) { const j = await r.json(); sg = (j.suggestions || []).filter(x => x.data && x.data.image); if (sg.length) break; } } catch (e) {} }
    if (!sg.length) { m[k] = {x: Date.now()}; return null; }
    const d = sg[0].data, u = /^https?:/.test(d.image) ? d.image : 'https://wger.de' + d.image, base = d.base_id || d.id;
    let a = '';
    for (const q of ['exercise_base', 'exercise']) { try { const r = await fetch('https://wger.de/api/v2/exerciseimage/?' + q + '=' + base); if (r.ok) { const j = await r.json(), im = (j.results || []).find(x => x.image && u.endsWith(String(x.image).split('/').pop())) || (j.results || [])[0]; if (im) { a = im.license_author || ''; break; } } } catch (e) {} }
    m[k] = {u: u.replace(/^http:/, 'https:'), a: String(a).slice(0, 60)};
    return m[k];
  } finally { delete wgBusy[k]; }
}
const wgBy = v => v ? T('Image', 'Picture') + ' : ' + (v.a ? v.a + ' · ' : '') + 'wger.de · CC BY-SA' : '';
/* Étirements : cherche une image wger pour chaque exercice qui n'a ni image de l'IA, ni image de la bibliothèque */
async function stWgFill(rt) {
  let n = 0;
  for (const it of rt.items) {
    if (imgOk(it.img) || wgOf(it.wg) || stOwn(it) || thumbUrl(stLib(it))) continue;
    const v = await wgFind(it.en || it.lib || stName(it)); if (v) { it.wg = wgKey(it.en || it.lib || stName(it)); n++; }
  }
  if (n) { save(); try { render(); } catch (e) {} }
  return n;
}
/* 12.121.1 : l'appli ouvre chaque image donnée par l'IA ; une adresse qui ne charge pas (inventée ou retirée) est enlevée, et l'image de l'appli prend le relais */
const imgCheck = u => new Promise(ok => { const i = new Image(); let d = false; const fin = v => { if (!d) { d = true; ok(v); } }; i.referrerPolicy = 'no-referrer'; i.onload = () => fin(i.naturalWidth > 8); i.onerror = () => fin(false); setTimeout(() => fin(true), 9000); i.src = u; });
async function imgFix(items) { if (!navigator.onLine) return 0; let n = 0; await Promise.all(items.map(async it => { const u = imgOk(it.img); if (u && !(await imgCheck(u))) { delete it.img; n++; } })); return n; }
/* 12.107.0 : une vraie image seulement (fichier .gif/.jpg/.png/.webp, ou un hébergeur d'images connu) ; jamais une page de recherche ou une page YouTube */
const imgOk = u => { const v = String(u || '').trim(); if (!/^https?:\/\/[^\s"'<>]+$/i.test(v)) return ''; if (/youtube\.com|youtu\.be|google\.[a-z.]+\/search|[?&](q|search_query)=/i.test(v)) return '';
  if (/^https?:\/\/([\w-]+\.)*(giphy\.com|tenor\.com|gfycat\.com)\//i.test(v)) return ''; /* 12.121.0 : les IA y inventent des adresses (GIF retiré « content not available » ou sans rapport) : jamais affichées, l'appli prend son image à elle */
  return /\.(gif|jpe?g|png|webp)(\?|#|$)/i.test(v) || /^https?:\/\/(upload\.wikimedia\.org|i\.imgur\.com|i\.pinimg\.com|images\.unsplash\.com)\//i.test(v) ? v.replace(/^http:/, 'https:') : ''; };
const stItImg = it => imgOk(it.img) || stOwn(it) || thumbUrl(stLib(it)) || (wgOf(it.wg) || {}).u || ytThumb(it.yt); /* 12.92 : exercice inconnu de la bibliothèque = miniature de sa vidéo */
const stItBig = it => imgOk(it.img) || stOwn(it) || gifUrl(stLib(it)) || (wgOf(it.wg) || {}).u || ytThumb(it.yt); /* 12.103.0 : image donnée par l'IA (ou collée), sinon bibliothèque, sinon image de la vidéo */
const stCover = rt => { for (const it of rt.items) { const u = stItBig(it); if (u) return u; } return ''; };
const stTh = (it, i, sz = 44) => { const u = stItImg(it); return u ? `<span class="stth" style="--s:${sz}px"><img src="${u}" alt="" loading="lazy" onerror="this.parentNode.classList.add('none');this.remove()"></span>` : `<span class="stth none" style="--s:${sz}px">${i + 1}</span>`; };
const stMeta = rt => `${fmtMin(stDur(rt))} · ${rt.items.length} ${T('étirements', 'stretches')}`;
function stSugId() {
  const h = (S.history || []).slice().sort((a, b) => new Date(b.date) - new Date(a.date))[0];
  const pre = stPre(); if (!pre.length) return '';
  if (h && Date.now() - new Date(h.date) < 36 * 36e5) { const id = stSuggest(h); if (pre.some(x => x.id === id)) return id; }
  return (pre.find(x => x.id === 'p_full') || pre[0]).id;
}
function vStretch() {
  if (selX && selX.k === 's') return vStretchSel();
  return trSeg('stretch') + vStretch0();
}
function vStretch0() {
  const log = S.stretchLog || [], ws = weekStart(new Date()), wk = log.filter(x => new Date(x.date) >= ws);
  const days = Array.from({length: 7}, (_, d) => { const a = new Date(ws); a.setDate(a.getDate() + d); const k = a.toDateString(); return {on: wk.some(x => new Date(x.date).toDateString() === k), today: k === new Date().toDateString(), l: a.toLocaleDateString(isEN() ? 'en' : 'fr', {weekday: 'narrow'})}; });
  const sid = stSugId(), sug = sid ? stAll().find(x => x.id === sid) : null, h0 = (S.history || []).length;
  const cov = (rt, cls) => { const u = stCover(rt); return u ? `<img class="${cls}" src="${u}" alt="" loading="lazy" onerror="this.remove()">` : ''; };
  const nm = rt => esc(T(rt.n[0], rt.n[1] || rt.n[0])), nEt = rt => `${rt.items.length} ${T(rt.items.length > 1 ? 'étirements' : 'étirement', rt.items.length > 1 ? 'stretches' : 'stretch')}`;
  const tile = rt => `<div class="sh-tile" data-lp="s" data-id="${rt.id}" data-act="st-open" role="button" tabindex="0"><div class="sh-timg">${cov(rt, 'stti')}<span class="stico">${ic('person', 30)}</span></div><div class="sh-tfoot"><b>${nm(rt)}</b><span>${stMeta(rt)}</span></div></div>`;
  const row = rt => `<div class="sh-row" data-lp="s" data-id="${rt.id}"><button class="sh-rw" data-act="st-open" data-id="${rt.id}"><span class="sh-dur">${Math.max(1, Math.round(stDur(rt) / 60))}m</span><span class="sh-rn"><b>${nm(rt)}</b><span class="sh-sub">${nEt(rt)}</span></span></button><button class="sh-round" data-act="st-go" data-id="${rt.id}" aria-label="${T('Commencer', 'Start')}">${ic('play', 20)}</button></div>`;
  const mine = S.stretches || [], pre = stPre().filter(x => !sug || x.id !== sug.id);
  const stretch = stp && !stp.done ? stp : S.syncStretch;
  const run = stretch ? `<button class="card strun sh-card" data-act="st-resume"><span class="sh-round">${ic('play', 20)}</span><span class="sh-rn" style="flex:1"><b>${T('Séance en cours', 'Session in progress')}</b><span class="sh-sub">${esc(T(stretch.rt.n[0], stretch.rt.n[1] || stretch.rt.n[0]))}</span></span><b style="color:var(--accent)">${T('Reprendre', 'Resume')}</b></button>` : '';
  const min = Math.round(wk.reduce((t, x) => t + (+x.sec || 0), 0) / 60);
  return `<div class="sthome">` + run + `<div class="card sh-card sh-week ah-link" data-act="ah-open" data-k="stretch" role="button" tabindex="0" aria-label="${T('Historique des étirements', 'Stretching history')}"><div class="sh-wl"><b>${T('Cette semaine', 'This week')}</b><span class="sh-sub">${wk.length} ${T(wk.length > 1 ? 'séances' : 'séance', wk.length !== 1 ? 'sessions' : 'session')} · ${min} min</span></div>
      <div class="sh-days">${days.map(d => `<span class="${d.on ? 'on' : ''}${d.today ? ' td' : ''}"><i></i>${esc(d.l)}</span>`).join('')}</div><span class="ah-chev in">${ic('chevr', 18)}</span></div>
    ${sug ? `<div class="card sh-card sh-hero" data-act="st-open" data-id="${sug.id}" role="button" tabindex="0">
      <div class="sh-hc"><span class="sh-tag">${h0 && sid !== 'p_full' ? T('Après ta dernière séance', 'After your last workout') : T('Suggestion du jour', 'Today\'s pick')}</span><h2>${nm(sug)}</h2><span class="sh-sub">${stMeta(sug)}</span>
      <button class="btn primary sh-go" data-act="st-go" data-id="${sug.id}">${ic('play', 16)} ${T('Commencer', 'Start')}</button>${actGain('st')}</div>
      <div class="sh-himg">${cov(sug, 'sthi')}<span class="stico">${ic('person', 40)}</span></div></div>` : ''}
    ${stfCard()}
    <div class="sh-h"><h3>${T('Mes routines', 'My routines')}</h3><span class="row" style="gap:6px"><button class="btn sm" data-act="pl-open" data-k="st" aria-label="${T('Planning', 'Schedule')}">${ic('calendar', 16)}</button><button class="btn sm primary sh-new" data-act="st-newmenu">${ic('plus', 16)} ${T('Nouvelle', 'New')}</button></span></div>
    ${mine.length ? `<div class="card sh-card sh-list">${mine.map(row).join('')}</div><div style="margin:8px 0 0">${coachQBtn('st')}</div>` : `<button class="stempty" data-act="st-newmenu">${ic('plus', 22)}<span><b>${T('Crée ta routine', 'Create your routine')}</b><br><span class="muted small">${T('Manuellement, avec le coach, en collant un texte ou à partir d’une vidéo.', 'Manually, with the coach, from pasted text or from a video.')}</span></span></button>`}
    ${pre.length ? `<div class="sh-h"><h3>${T('Routines prêtes', 'Ready-made routines')}</h3></div><div class="sh-rail">${pre.map(tile).join('')}</div>` : ''}
    ${stPre().length < ST_PRESETS.length ? `<button class="btn sm ghost block" data-act="pre-restore" data-k="s" style="margin-top:14px">${ic('refresh', 15)} ${T('Remettre les routines prêtes supprimées', 'Restore deleted ready-made routines')}</button>` : ''}</div>`;
}
/* Menu « + Nouvelle » : toutes les façons de créer une routine d'étirement */
function openStNewMenu() {
  const opt = (act, k, icon, t, d) => `<button class="sh-opt" data-act="stn-pick" data-a="${act}"${k ? ` data-k="${k}"` : ''}><span class="sh-oic">${ic(icon, 20)}</span><span class="sh-rn"><b>${t}</b><span class="sh-sub">${d}</span></span></button>`;
  modal(`<div class="sh-menu"><h2 style="margin-top:0">${T('Nouvelle routine', 'New routine')}</h2>
    ${opt('st-new', '', 'pencil', T('Créer manuellement', 'Create manually'), T('Choisis tes étirements un par un', 'Pick your stretches one by one'))}
    ${opt('st-ai', '', 'spark', T('Créer avec le coach', 'Create with the coach'), T('Décris ce que tu veux, le coach écrit la routine avec images et vidéos', 'Describe what you want, the coach writes the routine with pictures and videos'))}
    ${opt('pcode', 's', 'clip', T('Coller une routine', 'Paste a routine'), T('Un code ou un texte copié', 'A code or text you copied'))}
    ${opt('vid-import', 'stretch', 'film', T('Importer depuis une vidéo', 'Import from a video'), T('Une vidéo YouTube, lue par le coach', 'A YouTube video, read by the coach'))}
    <button class="btn block" data-act="close" style="margin-top:6px">${T('Annuler', 'Cancel')}</button></div>`, {id: 'stnew'});
}
/* 12.123.0 : fiche d'un exercice d'étirement (toucher une ligne de la routine) : grande image, durée, consignes, vidéo jouée dans l'appli au bon moment,
   exercice précédent ou suivant, commencer la séance ici, modifier l'exercice, changer son image (adresse ou photo) */
let stEx = null;
const stExRt = () => stEx && stAll().find(x => x.id === stEx.id);
const stExOwn = rt => (S.stretches || []).includes(rt);
function stExOpen(id, i) { stEx = {id, i: +i || 0}; modal(`<div id="stexb"></div>`, {id: 'stex', onclose: () => { stEx = null; }}); stExDraw(); }
function stExDraw() {
  const b = $('#stexb'), rt = stExRt(); if (!b || !rt) return; const n = rt.items.length, i = Math.max(0, Math.min(n - 1, stEx.i)), it = rt.items[i]; stEx.i = i;
  const big = stItBig(it), wg = wgOf(it.wg), yid = ytId(it.yt), ts = vidSec(it.ts), own = stExOwn(rt), how = stHowHtml({it, L: stLib(it)});
  const nav = d => `<button class="btn sm" data-act="st-ex-nav" data-d="${d}" ${i + d < 0 || i + d >= n ? 'disabled' : ''} aria-label="${d < 0 ? T('Exercice précédent', 'Previous exercise') : T('Exercice suivant', 'Next exercise')}">${ic(d < 0 ? 'chevl' : 'chevr', 18)}</button>`;
  b.innerHTML = `<div class="stdh">${big ? `<img src="${esc(big)}" alt="" referrerpolicy="no-referrer" onerror="this.remove()">` : `<span class="stico">${ic('person', 44)}</span>`}${wg && wg.u === big ? `<span class="wgby">${esc(wgBy(wg))}</span>` : ''}<button class="btn sm stdx" data-act="close" aria-label="${T('Fermer', 'Close')}">✕</button></div>
    <div class="row between" style="margin:12px 0 2px;gap:8px">${nav(-1)}<span class="small muted">${T(`Exercice ${i + 1} sur ${n}`, `Exercise ${i + 1} of ${n}`)}</span>${nav(1)}</div>
    <h2 style="margin:6px 0 4px">${esc(stName(it))}</h2>
    <div class="stchips"><span>${ic('clock', 15)} ${stVolTxt(it)}</span>${it.sides ? `<span>${T('Chaque côté', 'Each side')}</span>` : ''}</div>
    ${how ? `<div class="stexhow">${how.replace(/<a class="btn block stvid"[\s\S]*?<\/a>/, '')}</div>` : ''}
    ${yid ? `<div class="stexv"><iframe src="https://www.youtube-nocookie.com/embed/${yid}?playsinline=1&rel=0${ts != null ? '&start=' + ts : ''}" title="${esc(stName(it))}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>${ts != null ? `<p class="small muted" style="margin:4px 0 0">${T(`La vidéo commence à ${vidMmss(ts)}, au moment de l’exercice.`, `The video starts at ${vidMmss(ts)}, at the exercise.`)}</p>` : ''}`
      : it.yt ? `<a class="btn block" href="${esc(ytAt(it.yt, it.ts))}" target="_blank" rel="noopener" style="margin-top:10px">${ic('film', 16)} ${ytQ(it.yt) ? T('Choisir la vidéo', 'Choose the video') : T('Voir la vidéo', 'Watch the video')}</a>` : ''}
    <button class="btn primary block" data-act="st-ex-go" style="margin-top:14px;height:50px">${ic('play', 18)} ${T('Commencer la séance ici', 'Start the session here')}</button>
    <div class="row" style="gap:8px;margin-top:8px">${own ? `<button class="btn" style="flex:1" data-act="st-ex-edit">${ic('pencil', 16)} ${T('Modifier', 'Edit')}</button>` : ''}<button class="btn" style="flex:1" data-act="st-ex-img">${ic('image', 16)} ${T('Changer l’image', 'Change picture')}</button></div>
    <div id="stexim" ${stEx.img ? '' : 'hidden'} style="margin-top:10px">
      <div class="row" style="gap:8px"><label class="btn" style="flex:1;margin:0">${ic('camera', 16)} ${T('Appareil photo', 'Camera')}<input type="file" accept="image/*" capture="environment" data-stexph="1" hidden></label><label class="btn" style="flex:1;margin:0">${ic('image', 16)} ${T('Photo déjà prise', 'Existing photo')}<input type="file" accept="image/*" data-stexph="1" data-nopick="1" hidden></label></div>
      ${own ? `<label style="margin-top:10px">${T('Ou l’adresse d’une image (.gif, .jpg, .png)', 'Or an image address (.gif, .jpg, .png)')}</label><div class="row" style="gap:8px"><input id="stexurl" inputmode="url" placeholder="https://…" style="flex:1;margin:0"><button class="btn primary" data-act="st-ex-url">OK</button></div>` : ''}
      <p class="small muted" id="stexst" style="margin:6px 0 0"></p></div>`;
  try { iconize(b); } catch (e) {}
}
function stExRefresh() { const s = stEx && {...stEx}; if (!s) return; save(); closeAll(); openStDetail(s.id); stExOpen(s.id, s.i); }
async function stExPhoto(file) {
  const rt = stExRt(); if (!rt) return; const it = rt.items[stEx.i], st = $('#stexst'); if (st) st.textContent = T('Enregistrement…', 'Saving…');
  try { const u = await shrinkImg(file, 900, .82); await exmPut(stName(it), u); if (stExOwn(rt)) delete it.img; stEx.img = 0; stExRefresh(); toast(T('Image changée', 'Picture changed')); }
  catch (e) { if (st) st.textContent = String((e && e.message) || T('Photo illisible', 'Unreadable photo')).slice(0, 140); }
}
async function stExUrl() {
  const rt = stExRt(); if (!rt || !stExOwn(rt)) return; const it = rt.items[stEx.i], v = imgOk((($('#stexurl') || {}).value || '').trim()), st = $('#stexst');
  if (!v) { if (st) st.textContent = T('Ce n’est pas l’adresse d’une image : fais « Copier l’adresse de l’image » sur l’image elle-même.', 'That’s not an image address. Use “Copy image address” on the picture itself.'); return; }
  if (st) st.textContent = T('Vérification de l’image…', 'Checking the picture…');
  if (!(await imgCheck(v))) { if (st) st.textContent = T('Cette image ne s’ouvre pas. Essaie une autre adresse.', 'This picture won’t open. Try another address.'); return; }
  it.img = v; stEx.img = 0; stExRefresh(); toast(T('Image changée', 'Picture changed'));
}
function stExGo() {
  const rt = stExRt(); if (!rt) return; const k = stEx.i; stEx = null; startStretchObj(rt);
  if (stp && !stp.done && stp.rt.id === rt.id) { const j = stp.steps.findIndex(s => s.k === k); if (j > 0) stGoto(j); }
}
function stExEdit() { const rt = stExRt(); if (!rt || !stExOwn(rt)) return; const k = stEx.i; stEx = null; closeAll(); openStEdit(rt); stOpen = k; renderStEdit(); setTimeout(() => { const e = document.querySelector(`#stitems [data-i="${k}"]`); if (e) e.scrollIntoView({block: 'center'}); }, 60); }
/* Fiche d'une routine d'étirement : aperçu avant de commencer */
function openStDetail(id) {
  const rt = stAll().find(x => x.id === id); if (!rt) return;
  if (!rt.wgk && (S.stretches || []).includes(rt)) { rt.wgk = 1; stWgFill(rt).then(n => { if (n && $('.stdh')) { closeAll(); openStDetail(id); } }); } /* 12.109.0 */
  if (!rt.vchk && (S.stretches || []).includes(rt)) { rt.vchk = 1; vidFix(rt.items, 'yt', it => stName(it) + T(' étirement', ' stretch')).then(n => { save(); if (n) { toast(T(`${n} vidéo${n > 1 ? 's' : ''} introuvable${n > 1 ? 's' : ''} remplacée${n > 1 ? 's' : ''} par une recherche YouTube`, `${n} missing video${n > 1 ? 's' : ''} replaced with a YouTube search`)); if ($('.stdh')) { closeAll(); openStDetail(id); } } }); } /* 12.103.0 : routines déjà là, une fois */
  const u = stCover(rt), wgc = rt.items.map(it => wgOf(it.wg)).find(v => v && v.u === u);
  modal(`<div class="stdh">${u ? `<img src="${u}" alt="" referrerpolicy="no-referrer" onerror="this.remove()">` : `<span class="stico">${ic('person', 44)}</span>`}${wgc ? `<span class="wgby">${esc(wgBy(wgc))}</span>` : ''}<button class="btn sm stdx" data-act="close" aria-label="${T('Fermer', 'Close')}">✕</button></div>
    <h2 style="margin:14px 0 4px">${esc(T(rt.n[0], rt.n[1] || rt.n[0]))}</h2>${rt.d ? `<p class="muted small" style="margin:0 0 8px">${esc(T(rt.d[0], rt.d[1]))}</p>` : ''}
    <div class="stchips"><span>${ic('clock', 15)} ${fmtMin(stDur(rt))}</span><span>${ic('person', 15)} ${rt.items.length} ${T('étirements', 'stretches')}</span></div>
    <div class="stdl">${rt.items.map((it, i) => `<button class="stdi" data-act="st-ex" data-id="${rt.id}" data-i="${i}">${stTh(it, i, 46)}<span class="strn" style="flex:1"><b>${esc(stName(it))}</b><span class="muted small">${stVolTxt(it)}</span></span>${it.yt ? `<span class="vidts">${ic('film', 14)}<span>${vidSec(it.ts) != null ? vidMmss(vidSec(it.ts)) : T('Vidéo', 'Video')}</span></span>` : ''}<span class="stchev">${ic('chevr', 16)}</span></button>`).join('')}</div>
    <div class="row between stprep"><span class="small">${T('Pause entre deux étirements et entre les côtés', 'Break between stretches and between sides')}</span><select data-set="stPrep">${[3, 5, 10, 15].map(v => `<option value="${v}" ${stPrep() === v ? 'selected' : ''}>${v} s</option>`).join('')}</select></div>
    <div class="row" style="gap:8px;margin-top:12px"><button class="btn" data-act="st-menu" data-id="${rt.id}" aria-label="Options" style="width:52px">${ic('more', 20)}</button><button class="btn primary" style="flex:1;height:52px;font-size:17px" data-act="st-go" data-id="${rt.id}">${ic('play', 18)} ${T('Commencer', 'Start')}</button></div>`, {id: 'stdetail'});
}
function vStretchSel() {
  const log = S.stretchLog || [], ws = weekStart(new Date()), wk = log.filter(x => new Date(x.date) >= ws);
  const card = (rt, own) => selX && selX.k === 's' ? selCard(rt.id, T(rt.n[0], rt.n[1] || rt.n[0]), own) : `<div class="card" data-lp="s" data-id="${rt.id}"><div class="row between"><div style="min-width:0"><h3 style="margin:0">${esc(T(rt.n[0], rt.n[1] || rt.n[0]))}</h3><span class="muted small">${rt.d ? esc(T(rt.d[0], rt.d[1])) + ' · ' : ''}${rt.items.length} ${T('étirements', 'stretches')} · ≈ ${fmtMin(stDur(rt))}</span></div>
    <button class="btn sm" data-act="st-menu" data-id="${rt.id}" aria-label="Options">⋯</button></div>
    <div class="row" style="gap:6px;margin:10px 0;overflow:hidden">${rt.items.slice(0, 6).map(it => { const u = stItImg(it); return u ? `<span class="th" style="--s:36px"><img src="${u}" alt="" class="thi ok"></span>` : thumbL(null, 36); }).join('')}</div>
    <button class="btn primary block" data-act="st-go" data-id="${rt.id}">▶ ${T('Commencer', 'Start')}</button></div>`;
  return `${selX && selX.k === 's' ? selHint() : ''}<div class="card"><div class="row between"><span>🧘 ${T('Cette semaine', 'This week')}</span><b>${wk.length} ${T('séance' + (wk.length > 1 ? 's' : ''), 'session' + (wk.length !== 1 ? 's' : ''))} · ${fmtMin(wk.reduce((t, x) => t + (+x.sec || 0), 0))}</b></div>
      <label>${T('Pause entre deux étirements et entre les côtés', 'Break between stretches and between sides')}</label>
      <select data-set="stPrep">${[3, 5, 10, 15].map(v => `<option value="${v}" ${stPrep() === v ? 'selected' : ''}>${v} s</option>`).join('')}</select></div>
    ${stPre().length ? `<p class="muted" style="margin:16px 0 8px">${T('Routines prêtes', 'Ready-made routines')}</p><div class="sellistx" data-k="sp">${stPre().map(rt => card(rt)).join('')}</div>` : ''}
    <div class="row between" style="margin:16px 0 8px"><p class="muted" style="margin:0">${T('Mes routines d\'étirement', 'My stretching routines')}</p><span class="row" style="gap:6px"><button class="btn sm" data-act="coach-topic" data-k="stretch">${ic('bot', 15)} ${T('Coach', 'Coach')}</button><button class="btn sm" data-act="pcode" data-k="s">📥 ${T('Coller', 'Paste')}</button><button class="btn sm" data-act="st-new">＋ ${T('Créer', 'Create')}</button></span></div>
    ${(S.stretches || []).length ? '<div class="sellistx" data-k="s">' + S.stretches.map(rt => card(rt, true)).join('') + '</div>' : `<p class="muted small">${T('Crée ta propre routine, ou copie une routine prête avec son menu ⋯ pour la modifier.', 'Create your own routine, or copy a ready-made one with its ⋯ menu to edit it.')}</p>`}
    ${stPre().length < ST_PRESETS.length ? `<button class="btn sm ghost block" data-act="pre-restore" data-k="s" style="margin-top:14px">↺ ${T('Remettre les routines prêtes supprimées', 'Restore deleted ready-made routines')}</button>` : ''}`;
}
