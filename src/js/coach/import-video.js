/* ----- Routine tirée d'une vidéo YouTube (réponse de Gemini) -----
   Gemini regarde la vidéo et rend un bloc JSON, ou à défaut des lignes « 01:15 Nom · 30 s ».
   Chaque exercice garde le lien de la vidéo et son moment de début (en secondes) : yt + ts pour un étirement, vid + vt pour la musculation. */
function vidSec(v) {
  if (typeof v === 'number') return isFinite(v) && v >= 0 ? Math.min(36000, Math.round(v)) : null;
  const s = String(v ?? '').trim().toLowerCase().replace(/^[[(]|[\])]$/g, '').replace(',', '.').trim();
  let m = s.match(/^(\d{1,2}):(\d{1,2}):(\d{2})$/);
  if (m) return Math.min(36000, +m[1] * 3600 + +m[2] * 60 + +m[3]);
  m = s.match(/^(\d{1,3}):(\d{2})$/);
  if (m) return Math.min(36000, +m[1] * 60 + +m[2]);
  m = s.match(/^(?:(\d+)\s*h\s*)?(?:(\d+)\s*(?:min|mn|m)\.?\s*)?(?:(\d+(?:\.\d+)?)\s*(?:secondes?|seconds?|secs?|s)?)?$/);
  if (m && (m[1] || m[2] || m[3])) return Math.min(36000, Math.round((+m[1] || 0) * 3600 + (+m[2] || 0) * 60 + (+m[3] || 0)));
  return null;
}
const vidMmss = s => { s = Math.max(0, Math.round(+s || 0)); const p = n => String(n).padStart(2, '0'); return s >= 3600 ? `${Math.floor(s / 3600)}:${p(Math.floor(s / 60) % 60)}:${p(s % 60)}` : `${p(Math.floor(s / 60))}:${p(s % 60)}`; };
function ytId(u) {
  let x; try { x = new URL(String(u || '').trim()); } catch (e) { return ''; }
  const h = x.hostname.toLowerCase().replace(/^(?:www|m|music)\./, ''), ok = id => /^[\w-]{11}$/.test(id || '') ? id : '';
  if (h === 'youtu.be') return ok(x.pathname.split('/')[1]);
  if (h !== 'youtube.com' && h !== 'youtube-nocookie.com') return '';
  if (x.searchParams.get('v')) return ok(x.searchParams.get('v'));
  const m = x.pathname.match(/^\/(?:shorts|embed|live|v)\/([\w-]{11})/);
  return m ? m[1] : '';
}
/* Lien qui ouvre la vidéo au moment exact : YouTube → watch?v=…&t=75 ; autre site → ?t=75 ajouté au lien */
function ytAt(url, sec) {
  const u = String(url || '').trim(); if (!/^https?:\/\/\S+$/i.test(u)) return '';
  const t = vidSec(sec), id = ytId(u);
  if (id) return `https://www.youtube.com/watch?v=${id}${t > 0 ? '&t=' + t : ''}`;
  if (!(t > 0)) return u;
  try { const x = new URL(u); x.searchParams.set('t', String(t)); return x.toString(); } catch (e) { return ''; }
}
const vidNorm = s => String(s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
/* Séries, répétitions, durée, repos et côtés dans un texte libre (« 3 x 10 », « 30 s par côté », « repos 15 s ») */
function vidVol(v) {
  let t = vidNorm(v); const o = {}; let m;
  const sec = (n, u) => /^m/.test(u || '') ? +n * 60 : +n;
  if ((m = t.match(/(?:repos|rest|pause|recup\w*|transition)\s*:?\s*(\d+)\s*(min|mn|s|sec\w*)?/))) { o.rest = sec(m[1], m[2]); t = t.replace(m[0], ' '); }
  if ((m = t.match(/(\d+)\s*[x×]\s*(\d+(?:\s*-\s*\d+)?)\s*(min|s\b|sec\w*)?/))) { o.sets = +m[1]; if (m[3]) o.sec = sec(m[2], m[3]); else o.reps = m[2].replace(/\s/g, ''); t = t.replace(m[0], ' '); }
  if (!o.sets && (m = t.match(/(\d+)\s*(?:series?|sets?|tours?|rounds?)\b/))) o.sets = +m[1];
  if (!o.reps && (m = t.match(/(\d+(?:\s*(?:-|–|a|to)\s*\d+)?)\s*(?:repetitions?|reps?|rep\b|fois|times)/))) o.reps = m[1].replace(/\s*(?:–|a|to)\s*/, '-').replace(/\s/g, '');
  if (o.sec == null && (m = t.match(/(\d+)\s*(?:min|mn)\b/))) o.sec = +m[1] * 60;
  if (o.sec == null && (m = t.match(/(\d+)\s*(?:secondes?|seconds?|secs?|s)\b/))) o.sec = +m[1];
  if (/(?:par|chaque|de chaque|each|per)\s+(?:cote|side|jambe|leg|bras|arm)|gauche.{0,20}droite|left.{0,20}right|deux cotes|both sides/.test(t)) o.sides = true;
  return o;
}
function vidSides(v) {
  if (typeof v === 'boolean') return v; if (typeof v === 'number') return v > 0;
  const t = vidNorm(v).trim();
  if (!t || /^(?:non|no|false|aucun|none|0|-|n\/a|null)$/.test(t)) return false;
  return /^(?:oui|yes|true|vrai|1)$|deux|both|chaque|each|par cote|per side|gauche|droite|left|right|bilateral|unilateral/.test(t);
}
/* Le bloc JSON, même entouré de texte, dans un bloc ```json, avec virgules en trop ou guillemets typographiques */
function vidJson(txt) {
  const s = String(txt || '').replace(/\r/g, '').replace(/```[\w-]*/g, '\n');
  const fix = x => x.replace(/^\s*\/\/.*$/gm, '').replace(/,\s*([}\]])/g, '$1');
  const at = ch => { const i = s.indexOf(ch); return i < 0 ? 1e9 : i; };
  for (const [o, c] of [['{', '}'], ['[', ']']].sort((a, b) => at(a[0]) - at(b[0]))) {
    const a = s.indexOf(o), b = s.lastIndexOf(c); if (a < 0 || b <= a) continue;
    const raw = s.slice(a, b + 1);
    for (const x of [raw, fix(raw), fix(raw.replace(/[“”„]/g, '"').replace(/[‘’]/g, '\''))]) { try { const j = JSON.parse(x); if (j && typeof j === 'object') return j; } catch (e) {} }
  }
  return null;
}
function vidPick(o, keys) {
  if (!o || typeof o !== 'object' || Array.isArray(o)) return undefined;
  const map = {}; Object.keys(o).forEach(k => { const n = vidNorm(k).replace(/[^a-z0-9]/g, ''); if (!(n in map)) map[n] = o[k]; });
  for (const k of keys) if (map[k] !== undefined && map[k] !== null && map[k] !== '') return map[k];
  return undefined;
}
/* 12.270.0 (demande du propriétaire : un programme de 3 jours finissait dans une seule séance) : « seances » = une liste de séances, chacune avec ses exercices ;
   le résultat garde tous les exercices dans items (x.g = numéro de la séance) et les noms des séances dans groups */
function vidParse(txt, kind) {
  const VID_SESS = ['seances', 'sessions', 'jours', 'days', 'workouts', 'entrainements', 'programme', 'program', 'seance'];
  const ITEMS = ['exercices', 'exercises', 'items', 'etirements', 'stretches', 'mouvements', 'movements', 'routine', 'liste', 'list'];
  let j = vidJson(txt), title = '', type = '', url = '', rows = [];
  if (j && !Array.isArray(j)) { const ks = Object.keys(j); if (ks.length === 1 && j[ks[0]] && typeof j[ks[0]] === 'object' && !Array.isArray(j[ks[0]])) j = j[ks[0]]; }
  const ss = j && !Array.isArray(j) ? vidPick(j, VID_SESS) : null;
  if (Array.isArray(ss) && ss.filter(x => x && typeof x === 'object' && !Array.isArray(x) && Array.isArray(vidPick(x, ITEMS))).length > 1) {
    const top = k => vidPick(j, k), ty0 = top(['type', 'categorie', 'category', 'genre']) || '', u0 = top(['url', 'video', 'lien', 'link', 'youtube', 'source']) || '';
    const subs = ss.map(x => x && typeof x === 'object' && !Array.isArray(x) ? vidParse(JSON.stringify({type: ty0, url: u0, ...x}), kind) : null).filter(Boolean);
    if (subs.length > 1) { const items = []; subs.forEach((d, g) => d.items.forEach(x => items.push({...x, g})));
      return {title: String(top(['titre', 'title', 'nom', 'name']) || '').replace(/\s+/g, ' ').trim().slice(0, 60), type: subs[0].type, url: subs.find(d => d.url) ? subs.find(d => d.url).url : '', items: items.slice(0, 80), groups: subs.map((d, g) => d.title || T(`Séance ${g + 1}`, `Workout ${g + 1}`))}; }
  }
  const list = Array.isArray(j) ? j : vidPick(j, ITEMS);
  if (Array.isArray(list)) {
    title = vidPick(j, ['titre', 'title', 'nom', 'name', 'routine']) || ''; type = vidPick(j, ['type', 'categorie', 'category', 'genre']) || ''; url = vidPick(j, ['url', 'video', 'lien', 'link', 'youtube', 'source']) || '';
    rows = list.map(r => {
      if (typeof r === 'string') return {line: r};
      const g = k => vidPick(r, k);
      return {name: g(['nom', 'name', 'exercice', 'exercise', 'etirement', 'stretch', 'titre', 'title', 'mouvement']), en: g(['nomen', 'nameen', 'englishname', 'nomanglais', 'en', 'english']), t: g(['debut', 'start', 'timestamp', 'horodatage', 'moment', 'temps', 'time', 'at', 't', 'debutvideo', 'starttime']),
        sec: g(['durees', 'dureesec', 'dureesecondes', 'duree', 'duration', 'durations', 'durationsec', 'durationseconds', 'secondes', 'seconds', 'sec', 'maintien', 'hold', 'holds', 'effort']), sets: g(['series', 'sets', 'tours', 'rounds', 'nbseries']),
        reps: g(['reps', 'repetitions', 'rep', 'repetition']), rest: g(['repos', 'reposs', 'repossec', 'rest', 'rests', 'restsec', 'restseconds', 'pause', 'transition', 'recuperation']),
        day: g(['jour', 'day', 'seance', 'session', 'workout']), sides: g(['cotes', 'cote', 'sides', 'side', 'chaquecote', 'eachside', 'bilateral', 'gauchedroite', 'leftright']), note: g(['consignes', 'consigne', 'instructions', 'instruction', 'note', 'notes', 'conseil', 'conseils', 'description', 'tips', 'cue', 'cues'])};
    });
  }
  if (!rows.length) {
    String(txt || '').replace(/\r/g, '').split('\n').forEach(line => {
      const L = line.replace(/[*_`]+/g, '').trim(); let m;
      if (!L) return;
      if (!title && (m = L.match(/^(?:#+\s*|(?:titre|title|nom de la routine|routine)\s*:\s*)(.+)$/i))) { title = m[1]; return; }
      if ((m = L.match(/^(?:type|categorie|catégorie|category)\s*:\s*(.+)$/i))) { type = m[1]; return; }
      const link = L.match(/https?:\/\/\S+/);
      if (link && !url) url = link[0];
      if (/^[-•]?\s*\[?\d{1,2}:\d{2}/.test(L) || /^\d{1,2}[.)]\s*\[?\d{1,2}:\d{2}/.test(L)) rows.push({line: L});
    });
  }
  const items = rows.map(r => {
    if (r.line) {
      const m = String(r.line).replace(/https?:\/\/\S+/g, ' ').match(/^\s*(?:[-•]|\d{1,2}[.)])?\s*[[(]?(\d{1,2}:\d{2}(?::\d{2})?)[\])]?\s*[-–—|:.)]?\s*(.+)$/);
      if (!m) return null;
      const parts = m[2].split(/\s*(?:\||·|•|;|\s[-–—]\s|,\s)\s*/);
      r = {name: parts[0], t: m[1], vol: parts.slice(1).join(' ')};
    }
    const name = String(r.name ?? '').replace(/https?:\/\/\S+/g, ' ').replace(/\s+/g, ' ').replace(/^[\s:•·-]+|[\s:•·-]+$/g, '').trim().slice(0, 80);
    if (name.length < 2) return null;
    const v = {...vidVol(r.vol || ''), ...vidVol([r.sec, r.reps, r.rest].filter(x => typeof x === 'string').join(' '))};
    const num = (x, d) => typeof x === 'number' ? x : x != null && String(x).trim() !== '' ? (vidSec(x) ?? d) : d;
    const t = num(r.t, null), sec = Math.max(0, Math.min(600, Math.round(num(r.sec, v.sec ?? 0) || 0))), rest = Math.max(0, Math.min(600, Math.round(num(r.rest, v.rest ?? 0) || 0)));
    const sets = Math.max(0, Math.min(10, Math.round(parseInt(r.sets, 10) || v.sets || 0)));
    const rs = typeof r.reps === 'number' ? String(Math.round(r.reps)) : (String(r.reps ?? '').match(/\d+\s*(?:-|–|à|to)\s*\d+|\d+/) || [''])[0].replace(/\s*(?:–|à|to)\s*/, '-').replace(/\s/g, '');
    let reps = rs || v.reps || '';
    if (reps === '0') reps = '';
    const note = typeof r.note === 'string' ? r.note.replace(/\s+/g, ' ').trim().slice(0, 400) : '';
    const en = typeof r.en === 'string' ? r.en.replace(/\s+/g, ' ').trim().slice(0, 80) : '';
    return {name, ...(en ? {en} : {}), t: t == null ? null : Math.min(36000, t), sec, sets, reps, rest, sides: r.sides !== undefined ? vidSides(r.sides) : !!v.sides, note, ...(r.day != null && String(r.day).trim() ? {day: String(r.day).trim().slice(0, 40)} : {})};
  }).filter(Boolean).slice(0, 80);
  if (!items.length) return null;
  const days = [...new Set(items.map(x => x.day).filter(Boolean))]; let groups;
  if (days.length > 1 && items.every(x => x.day)) { groups = days.map(d => /^\d+$/.test(d) ? T(`Jour ${d}`, `Day ${d}`) : d); items.forEach(x => { x.g = days.indexOf(x.day); }); items.sort((a, b) => a.g - b.g); }
  items.forEach(x => { delete x.day; });
  const tn = vidNorm(type);
  let ty = /muscu|workout|strength|renfo|entrain|force|gym|hypertroph|training/.test(tn) ? 'workout' : /etir|stretch|mobil|yoga|souplesse|flex/.test(tn) ? 'stretch' : '';
  if (!ty) ty = kind === 'workout' || kind === 'stretch' ? kind : items.filter(x => x.reps).length > items.length / 2 ? 'workout' : 'stretch';
  url = String(url || '').trim();
  return {title: String(title || '').replace(/\s+/g, ' ').trim().slice(0, 60), type: ty, url: /^https?:\/\/\S+$/i.test(url) ? url.replace(/^http:/i, 'https:') : '', items, ...(groups ? {groups} : {})};
}
/* Brouillon validé → routine d'étirement (S.stretches) */
function vidToStretch(d, id) {
  const url = d.url || '', title = d.title || T('Routine vidéo', 'Video routine');
  return {id, n: [title, title], ...(url ? {src: url} : {}), items: d.items.map(x => {
    const reps = !!x.reps && !(x.sec > 0);
    return {n: [x.name, x.name], k: reps ? 'reps' : 'hold', sec: Math.max(5, Math.min(600, x.sec || 30)), sets: Math.max(1, Math.min(10, x.sets || 1)), ...(reps ? {reps: x.reps} : {}), sides: !!x.sides,
      ...(x.note ? {note: x.note} : {}), ...(url ? {yt: url} : {}), ...(x.t != null ? {ts: x.t} : {}), ...(x.en || (typeof isEN === 'function' && isEN()) ? {en: x.en || x.name} : {})};
  })};
}
/* Brouillon validé → routine de musculation (S.routines). Un exercice sans répétitions mais avec une durée devient un exercice en temps. */
function vidToRoutine(d, id, folder) {
  const url = d.url || '', snap = s => REST_OPTS.reduce((a, b) => Math.abs(b - s) < Math.abs(a - s) ? b : a, REST_OPTS[0]);
  return {id, name: d.title || T('Routine vidéo', 'Video routine'), folder, exercises: d.items.map(x => {
    const timed = !x.reps && x.sec > 0;
    return {name: x.name, sets: Math.max(1, Math.min(10, x.sets || 3)), reps: timed ? String(x.sec) : x.reps || '10', weight: '', ...(timed ? {timed: true} : {}),
      ...(x.rest > 0 ? {rest: snap(x.rest)} : {}), ...(url ? {vid: url} : {}), ...(x.t != null ? {vt: x.t} : {})};
  })};
}
function vidPrompt(kind) {
  const w = kind === 'workout';
  return T(`Regarde cette vidéo YouTube et transforme-la en routine pour mon appli Runelift. C'est probablement une routine ${w ? 'de musculation' : 'd\'étirements'}.
Réponds UNIQUEMENT avec un bloc JSON valide, sans texte avant ni après, dans ce format exact :
{
  "titre": "Nom court de la routine",
  "type": "${w ? 'musculation' : 'étirement'}",
  "url": "lien complet de la vidéo",
  "exercices": [
    {"nom": "Nom de l'exercice en français", "nom_en": "Its usual English name", "debut": "00:17", "duree_s": ${w ? 0 : 30}, "series": ${w ? 3 : 1}, "reps": "${w ? '10' : ''}", "repos_s": ${w ? 60 : 10}, "cotes": ${w ? 'false' : 'true'}, "consignes": "une phrase utile"}
  ]
}
Règles :
- "type" : "étirement" pour étirements, mobilité ou yoga ; "musculation" pour renforcement, poids ou exercices comptés en répétitions.
- "nom_en" : le nom anglais courant de l'exercice (ex. "Incline Dumbbell Press"), pour trouver son image.
- "debut" : moment exact (mm:ss, ou h:mm:ss) où l'exercice commence dans la vidéo. Vérifie chaque moment.
- "duree_s" : secondes de maintien ou d'effort (0 si l'exercice se compte en répétitions).
- "reps" : nombre ou plage de répétitions ("10" ou "8-12"), vide si c'est en temps.
- "series" : nombre de séries ou de tours (1 si l'exercice est fait une seule fois).
- "repos_s" : secondes de repos ou de transition après l'exercice.
- "cotes" : true si c'est fait côté gauche puis côté droit, sinon false. Si la vidéo montre les deux côtés comme deux exercices, fusionne-les en un seul avec "cotes": true et le moment du premier côté.
- Garde l'ordre de la vidéo et n'invente aucun exercice.
- Si la vidéo donne un programme en plusieurs jours ou séances (ex. Jour 1 : pectoraux et dos, Jour 2 : épaules et bras, Jour 3 : jambes), ne mélange JAMAIS les séances : remplace "exercices" par "seances": [ ... ], une liste avec une entrée par séance, dans l'ordre ; chaque entrée a son "titre" (ex. "Jour 1 - Pectoraux et dos") et ses propres "exercices", au même format que plus haut.

Lien de la vidéo : `,
  `Watch this YouTube video and turn it into a routine for my Runelift app. It's probably a ${w ? 'strength training' : 'stretching'} routine.
Reply ONLY with a valid JSON block, no text before or after, in this exact format:
{
  "title": "Short routine name",
  "type": "${w ? 'strength' : 'stretching'}",
  "url": "full video link",
  "exercises": [
    {"name": "Exercise name in English", "start": "00:17", "duration_s": ${w ? 0 : 30}, "sets": ${w ? 3 : 1}, "reps": "${w ? '10' : ''}", "rest_s": ${w ? 60 : 10}, "sides": ${w ? 'false' : 'true'}, "instructions": "one useful sentence"}
  ]
}
Rules:
- "type": "stretching" for stretching, mobility or yoga; "strength" for strength work, weights or exercises counted in reps.
- "start": exact moment (mm:ss, or h:mm:ss) the exercise starts in the video. Double-check each one.
- "duration_s": seconds of hold or work (0 if the exercise is counted in reps).
- "reps": number or range of reps ("10" or "8-12"), empty if it's timed.
- "sets": number of sets or rounds (1 if it's done once).
- "rest_s": seconds of rest or transition after the exercise.
- "sides": true if it's done on the left side then the right side, otherwise false. If the video shows both sides as two exercises, merge them into one with "sides": true and the start of the first side.
- Keep the video's order and don't make up any exercise.
- If the video gives a program over several days or workouts (e.g. Day 1: chest and back, Day 2: shoulders and arms, Day 3: legs), NEVER mix the workouts: replace "exercises" with "sessions": [ ... ], a list with one entry per workout, in order; each entry has its own "title" (e.g. "Day 1 - Chest and back") and its own "exercises", in the same format as above.

Video link: `);
}
/* Petit bouton : icône vidéo + moment, ouvre la vidéo à cet endroit */
function vidBtn(url, sec) {
  const u = ytAt(url, sec); if (!u) return '';
  const t = vidSec(sec), lab = t != null ? vidMmss(t) : T('Vidéo', 'Video');
  return `<a class="vidts" href="${esc(u)}" target="_blank" rel="noopener" aria-label="${t != null ? T(`Voir la vidéo à ${lab}`, `Watch the video at ${lab}`) : T('Voir la vidéo', 'Watch the video')}">${ic('film', 14)}<span>${lab}</span></a>`;
}
