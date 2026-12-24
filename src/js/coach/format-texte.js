/* ---------- Format texte (partage IA) ---------- */
function routineToText(r) {
  return 'ROUTINE: ' + r.name + '\n' + r.exercises.map(e => {
    const f = [e.name, `${e.sets} x ${e.reps}`, e.nw && (e.weight === '' || e.weight == null) ? '? ' + U() : fmtW(e.weight)];
    if (e.note) f.push(e.note);
    if (e.timed) f.push(T('DURÉE', 'TIMED'));
    if (e.rest) f.push('R:' + (e.rest < 0 ? 0 : e.rest));
    if (e.ss) f.push('SS:' + e.ss);
    { const v = exercisePreference(S.incs, e.name); if (+v > 0) f.push('INC:' + dec1(+v)); }
    if (Array.isArray(e.sl) && e.sl.some(s => s.t)) { const nw = e.sl.filter(s => s.t === 'W').length, nf = e.sl.filter(s => s.t === 'F').length; f.push('F:' + nf); if (nw) f.push('W:' + nw); }
    return '- ' + f.join(' | ');
  }).join('\n');
}
function parseText(txt, defaultName) {
  const out = []; let cur = null, curF = null;
  String(txt).split(/\r?\n/).forEach(raw => {
    let l = raw.replace(/[`*]/g, '').trim();
    if (!l) return;
    const fm = l.match(/^#*\s*(?:DOSSIER|FOLDER|PROGRAMME|PROGRAM)\s*:\s*(.+)$/i);
    if (fm) { curF = fm[1].trim(); return; }
    const m = l.match(/^#*\s*ROUTINE\s*:\s*(.+)$/i);
    if (m) { cur = {name: m[1].trim(), exercises: []}; if (curF) cur.folder = curF; out.push(cur); return; }
    if (!l.includes('|')) return;
    if (!cur) { if (!defaultName) return; cur = {name: defaultName, exercises: []}; out.push(cur); }
    l = l.replace(/^(?:[-•–]|\d+[.)])\s*/, '');
    const p = l.split('|').map(s => s.trim());
    if (!p[0]) return;
    const sr = (p[1] || '').match(/(\d+)\s*[x×*]\s*(.+)/i);
    let sets = sr ? parseInt(sr[1], 10) : 2;
    sets = Math.max(1, Math.min(sets || 2, 10));
    const reps = sr ? sr[2].trim().replace(/[–—]/g, '-').replace(/\s*reps?$/i, '') : (p[1] || '8-12');
    const wm = (p[2] || '').replace(',', '.').match(/\d+(\.\d+)?/);
    let ss = null, rest = null, timed = false, fF = null, fW = 0, inc = 0, img = '', vidl = '', en = ''; const notes = [];
    p.slice(3).forEach(f => {
      const sm = f.match(/^SS\s*:?\s*([A-Za-z0-9]+)$/i);
      const rm = f.match(/^(?:R|REPOS|REST)\s*:?\s*(\d+(?:[.,]\d+)?)\s*(s|sec|secondes?|m|min|minutes?)?$/i);
      const fm2 = f.match(/^(?:F|ECHEC|ÉCHEC|FAIL(?:URE)?)\s*:\s*(\d+|all|toutes?|tout)$/i), wm2 = f.match(/^(?:W|É|ECH|ÉCH|WARM(?:UP)?|ÉCHAUF\w*)\s*:\s*(\d+)$/i);
      const im2 = f.match(/^(?:INC|AUG(?:MENTATION)?|INCREMENT)\s*:?\s*\+?\s*(\d+(?:[.,]\d+)?)\s*(?:lbs?|kg)?$/i);
      if (im2) { const v = parseFloat(im2[1].replace(',', '.')); if (v > 0 && v <= 50) inc = v; return; }
      const me = f.match(/^(?:EN|ANGLAIS|ENGLISH)\s*:\s*(.{2,60})$/i); if (me) { en = me[1].trim(); return; }
      const mi = f.match(/^(?:IMG|IMAGE|GIF|PHOTO)\s*:\s*(https?:\/\/\S+)$/i), mv = f.match(/^(?:VID|VIDEO|VIDÉO)\s*:\s*(https?:\/\/\S+)$/i); /* 12.105.0 */
      if (mi) { img = imgOk(mi[1]); return; }
      if (mv) { if (ytOk(mv[1])) vidl = mv[1].replace(/^http:/, 'https:'); return; }
      if (fm2) { fF = /^\d+$/.test(fm2[1]) ? +fm2[1] : 99; return; }
      if (wm2) { fW = Math.min(4, +wm2[1]); return; }
      if (/^(DUR[EÉ]E|TEMPS|TIMED|CHRONO|DURATION|TIME)$/i.test(f)) timed = true;
      else if (sm) ss = sm[1].toUpperCase();
      else if (rm) { const n = parseFloat(rm[1].replace(',', '.')); rest = Math.round(/^m/i.test(rm[2] || '') ? n * 60 : n); }
      else if (f) notes.push(f);
    });
    const o = {name: p[0], sets, reps, weight: wm ? +wm[0] : '', note: notes.join(' | ')};
    if (!wm && /\?/.test(p[2] || '')) o.nw = true;
    if (rest === 0) o.rest = -1; else if (rest >= 5 && rest <= 900) o.rest = rest;
    if (ss) o.ss = ss;
    if (inc) o.inc = inc;
    if (img) o.img = img;
    if (vidl) o.vidl = vidl;
    if (en) o.en = en;
    if (timed || TIMED_RE.test(p[0])) o.timed = true;
    if (fF != null || fW) { // séries planifiées : échauffements + dernières séries à l'échec
      o.fplan = true; const nf = Math.min(sets, fF || 0);
      o.sl = [...Array.from({length: fW}, () => ({w: '', r: '', t: 'W'})), ...Array.from({length: sets}, (_, i) => Object.assign({w: o.weight, r: String(reps)}, i >= sets - nf ? {t: 'F'} : {}))];
    }
    out[out.length - 1].exercises.push(o);
  });
  out.forEach(r => fixSS(r.exercises));
  return out.filter(r => r.exercises.length);
}
/* Intensité des séries (pour l'IA) : à l'échec / 1-2 reps en réserve / normal */
const EFFORTS = () => [['fail', T('À l\'échec (0 répétition en réserve)', 'To failure (0 reps in reserve)')], ['rir', T('Proche de l\'échec (1 ou 2 répétitions en réserve)', 'Close to failure (1-2 reps in reserve)')], ['normal', T('Normal ou je ne sais pas', 'Normal or not sure')]];
function effTxt() { let p = ''; try { p = expTxt(); } catch (e) {} return p + effTxt0(); }
function effTxt0() {
  const e = S.settings.effort || (S.settings.failDefault ? 'fail' : 'normal');
  if (e === 'fail') return T(", j'aime m'entraîner à l'échec : indique avec F: quelles séries le méritent", ', I like training to failure: use F: to say which sets are worth it');
  if (e === 'rir') return T(', je garde environ 1 ou 2 répétitions en réserve (RIR 1-2)', ', I keep about 1-2 reps in reserve (RIR 1-2)');
  return '';
}
function aiPrompt(routines) {
  const blocks = routines.map(r => {
    const perf = r.exercises.map(e => {
      const l = lastFor(e.name);
      return l ? `${e.name} : ${l.sets.map(s => `${s.w || BWL()}×${s.r}`).join(', ')} (${dateFr(l.date)})${l.note ? ' — note : ' + l.note : ''}` : null;
    }).filter(Boolean);
    return routineToText(r) + (perf.length ? T('\nMes dernières performances :\n', '\nMy latest performances:\n') + perf.join('\n') : '');
  }).join('\n\n');
  if (isEN()) return `Here is my workout ${routines.length > 1 ? 'program' : 'routine'} (weights in ${U()}${effTxt()}).\n\n${blocks}${routines.length > 1 ? schedTxt() : ''}\n\n` +
    `Reply with the modified version in EXACTLY this format, one exercise per line:\n` +
    `ROUTINE: Routine name\n- Exercise | sets x rep range (e.g. 3 x 8-10) | weight ${U()} | note (optional) | R:90 (rest in seconds, optional) | SS:A (optional) | F:1 (optional: number of last sets to take to failure) | W:2 (optional: warm-up sets) | INC:5 (weight increase in ${U()} for the next progression) | TIMED (optional, if reps are seconds)\n` +
    `ALWAYS give a rep range (e.g. 8-10, 10-12, 12-15), never a single number, except for timed exercises. For EACH exercise, decide what's best: put F:1 (or F:2) only where training to failure is useful (often the last set of isolation and machine exercises), and F:0 on heavy compound lifts (squat, deadlift, heavy bench…) where it's risky. Add W:1 to W:3 on the first heavy exercises that need a warm-up. Write BW for bodyweight (“?” = weight to be determined: suggest a starting weight). Keep my R:… (rest in seconds) values, or adjust them if relevant. For a superset, put the same SS:A (or SS:B…) on consecutive exercises done together. ` +
    `Keep the same routine name so my app replaces it.${aiExtra()}\n\nMy request: `;
  return `Voici ${routines.length > 1 ? 'mon programme' : 'ma routine'} d'entraînement (charges en ${U()}${effTxt()}).\n\n${blocks}${routines.length > 1 ? schedTxt() : ''}\n\n` +
    `Réponds avec la version modifiée dans EXACTEMENT ce format, un exercice par ligne :\n` +
    `ROUTINE: Nom de la routine\n- Exercice | séries x plage de reps (ex. 3 x 8-10) | charge ${U()} | note (optionnelle) | R:90 (repos en secondes, optionnel) | SS:A (optionnel) | F:1 (optionnel : nombre de dernières séries à faire à l'échec) | W:2 (optionnel : séries d'échauffement) | INC:5 (augmentation de charge en ${U()} pour la prochaine progression) | DURÉE (optionnel, si les reps sont des secondes)\n` +
    `Donne TOUJOURS une plage de reps (ex. 8-10, 10-12, 12-15), jamais un seul chiffre, sauf pour les exercices en durée. Pour CHAQUE exercice, décide ce qui est le mieux : mets F:1 (ou F:2) seulement là où aller à l'échec est utile (souvent la dernière série des exercices d'isolation et des machines), et F:0 sur les gros mouvements lourds (squat, soulevé de terre, développé couché lourd…) où c'est risqué. Ajoute W:1 à W:3 sur les premiers exercices lourds qui ont besoin d'échauffement. Écris PDC pour le poids du corps (« ? » = charge à déterminer : propose une charge de départ). Garde les R:… (repos en secondes) de mes exercices, ou ajuste-les si c'est pertinent. Pour un superset, mets le même SS:A (ou SS:B…) sur les exercices consécutifs faits ensemble. ` +
    `Garde le même nom de routine pour que mon appli la remplace.${aiExtra()}\n\nMa demande : `;
}
function freshPrompt() {
  const since = Date.now() - 90 * 864e5, best = {}, cnt = {};
  S.history.filter(x => new Date(x.date) >= since).forEach(x => x.exercises.forEach(e => {
    const k = e.name; cnt[k] = (cnt[k] || 0) + 1;
    work(e.sets).filter(s => s.u !== 's').forEach(s => { const v = e1rm(s.w, s.r); if (!best[k] || v > best[k].v || (!v && +s.r > +best[k].r)) best[k] = {v, w: s.w, r: s.r}; });
  }));
  const ks = Object.keys(best).sort((a, b) => cnt[b] - cnt[a]).slice(0, 30);
  const perf = ks.map(k => `${k} : ${best[k].w === '' || best[k].w == null ? BWL() : best[k].w}×${best[k].r}`).join('\n');
  if (isEN()) return `Create a NEW workout program for me from scratch (weights in ${U()}${effTxt()}). ` +
    `Choose the exercises and structure freely: do NOT base it on my old routines, new exercises are welcome. ` +
    (perf ? `To help you estimate starting weights, here are my best recent sets (last 90 days):\n${perf}\n\n` : '\n') +
    `Reply in EXACTLY this format, one ROUTINE: line per workout day, one exercise per line:\n` +
    `FOLDER: Program name\nROUTINE: Routine name\n- Exercise | sets x rep range (e.g. 3 x 8-10) | weight ${U()} | note (optional) | R:90 (rest in seconds) | SS:A (optional, superset) | F:1 (optional: number of last sets to take to failure) | W:2 (optional: warm-up sets) | INC:5 (weight increase in ${U()} for the next progression) | TIMED (optional, if reps are seconds)\n` +
    `ALWAYS give a rep range (e.g. 8-10, 10-12, 12-15), never a single number, except for timed exercises. For EACH exercise, decide what's best: put F:1 (or F:2) only where training to failure is useful (often the last set of isolation and machine exercises), and F:0 on heavy compound lifts (squat, deadlift, heavy bench…) where it's risky. Add W:1 to W:3 on the first heavy exercises that need a warm-up. Write BW for bodyweight. Start with a FOLDER: line with a short program name (e.g. FOLDER: PPL 5 days), then give each routine a new, clear name (e.g. Push A, Pull A, Legs A).${aiExtra()}\n\nMy request (number of days per week, split, goals…): `;
  return `Crée-moi un NOUVEAU programme d'entraînement à partir de zéro (charges en ${U()}${effTxt()}). ` +
    `Choisis librement les exercices et la structure : ne te base PAS sur mes anciennes routines, tu peux proposer de nouveaux exercices. ` +
    (perf ? `Pour t'aider à estimer mes charges de départ, voici mes meilleures séries récentes (90 derniers jours) :\n${perf}\n\n` : '\n') +
    `Réponds dans EXACTEMENT ce format, une ligne ROUTINE: par séance, un exercice par ligne :\n` +
    `DOSSIER: Nom du programme\nROUTINE: Nom de la routine\n- Exercice | séries x plage de reps (ex. 3 x 8-10) | charge ${U()} | note (optionnelle) | R:90 (repos en secondes) | SS:A (optionnel, superset) | F:1 (optionnel : nombre de dernières séries à faire à l'échec) | W:2 (optionnel : séries d'échauffement) | INC:5 (augmentation de charge en ${U()} pour la prochaine progression) | DURÉE (optionnel, si les reps sont des secondes)\n` +
    `Donne TOUJOURS une plage de reps (ex. 8-10, 10-12, 12-15), jamais un seul chiffre, sauf pour les exercices en durée. Pour CHAQUE exercice, décide ce qui est le mieux : mets F:1 (ou F:2) seulement là où aller à l'échec est utile (souvent la dernière série des exercices d'isolation et des machines), et F:0 sur les gros mouvements lourds (squat, soulevé de terre, développé couché lourd…) où c'est risqué. Ajoute W:1 à W:3 sur les premiers exercices lourds qui ont besoin d'échauffement. Écris PDC pour le poids du corps. Commence par une ligne DOSSIER: avec un nom court pour le programme (ex. DOSSIER: PPL 5 jours), puis donne à chaque routine un nouveau nom clair (ex. Push A, Pull A, Jambes A).${aiExtra()}\n\nMa demande (nombre de jours par semaine, split, objectifs…) : `;
}
async function copy(t) {
  try { await navigator.clipboard.writeText(t); toast('✅ Copié! Colle-le dans ton IA'); return; } catch (e) {}
  const ta = document.createElement('textarea'); ta.value = t; document.body.appendChild(ta); ta.select();
  try { document.execCommand('copy'); toast('✅ Copié! Colle-le dans ton IA'); } catch (e) { toast('Copie impossible'); }
  ta.remove();
}
/* Partage d'un fichier : fenêtre « Partager » d'Android dans l'appli, du navigateur sinon, ou téléchargement */
const blobB64 = b => new Promise((ok, ko) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = ko; r.readAsDataURL(b); });
async function shareOut(file, title) { // 'shared' | 'dl' | 'abort' | 'none'
  if (typeof isNative === 'function' && isNative()) {
    const L = LV(); if (L && L.shareFile) { try { await L.shareFile({data: await blobB64(file), name: file.name, mime: file.type || 'application/octet-stream', title: title || ''}); return 'shared'; } catch (e) {} }
    modal(`<h2>${T('Mise à jour nécessaire', 'Update needed')}</h2><p>${T('Pour partager ou enregistrer des fichiers depuis l\'appli, installe la dernière version de l\'APK. En attendant, c’est possible depuis le navigateur.', 'To share or save files from the app, install the latest APK. Until then, you can do it from the browser.')}</p><button class="btn primary block" data-act="close">OK</button>`); return 'none';
  }
  if (navigator.canShare && navigator.canShare({files: [file]})) { try { await navigator.share({files: [file], title: title || file.name}); return 'shared'; } catch (e) { if (e.name === 'AbortError') return 'abort'; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); return 'dl';
}
async function shareText(t) {
  try { const L = typeof isNative === 'function' && isNative() ? LV() : null; if (L && L.shareText) { await L.shareText({text: t}); return; } } catch (e) {}
  if (navigator.share) { try { await navigator.share({text: t}); return; } catch (e) { if (e.name === 'AbortError') return; } }
  copy(t);
}

/* ---------- Coller / modifier une routine ---------- */
let pasteFolder = null;
function openPaste(rid, folder) {
  pasteFolder = folder || null;
  const r = S.routines.find(x => x.id === rid);
  const m = modal(`${shHead(T('Coller la version de l\'IA', 'Paste the AI version'))}
    <p class="muted small" style="margin:0 0 10px">${r ? T(`Remplace « ${esc(r.name)} ». `, `Replaces “${esc(r.name)}”. `) : ''}${pasteFolder ? `${esc(pasteFolder)}${CLN()} ` : ''}${T('Colle la réponse de l\'IA au complet ; l\'appli détecte les routines automatiquement.', 'Paste the AI\'s whole answer; the app finds the routines automatically.')}</p>
    <div class="pastew"><textarea id="pasteTa" class="pasteta" placeholder="ROUTINE: Upper A&#10;- Développé couché | 2 x 6-10 | 185 lb"></textarea><button class="pclr hid" data-act="paste-clr" type="button">${T('Effacer', 'Clear')}</button></div>
    <div id="pv"></div>
    <div class="grid2 pbtns"><button class="btn" data-act="close">${T('Annuler', 'Cancel')}</button><button class="btn primary" data-act="paste-ok" data-rid="${rid || ''}">${T('Appliquer', 'Apply')}</button></div>`, {id: 'pastesheet'});
  const ta = m.querySelector('#pasteTa');
  ta.addEventListener('input', () => { previewPaste(rid); m.querySelector('.pclr').classList.toggle('hid', !ta.value); });
  ta.focus(); setTimeout(() => { if (ta.isConnected && document.activeElement !== ta) ta.focus(); }, 80);
}
/* 12.189.0 : avant / après d'une routine remplacée (aperçu « Coller » et cartes du coach). Mêmes valeurs que applyPaste : charge « ? », repos absent et séries planifiées gardés de l'ancienne. */
function rtDiff(old, nw) {
  const O = (old && old.exercises) || [], N = (nw && nw.exercises) || [], k = e => exerciseKey(e.name), cnt = (sl, t) => Array.isArray(sl) ? sl.filter(x => x.t === t).length : 0;
  const oi = N.map(e => O.findIndex(o => k(o) === k(e))), used = new Set(oi.filter(i => i >= 0));
  /* plus longue suite dans le même ordre : les autres exercices communs sont « déplacés » */
  const C = oi.map((v, i) => [v, i]).filter(x => x[0] >= 0), L = C.map(() => 1), P = C.map(() => -1);
  C.forEach((c, i) => { for (let j = 0; j < i; j++) if (C[j][0] < c[0] && L[j] + 1 > L[i]) { L[i] = L[j] + 1; P[i] = j; } });
  const keep = new Set(); let bi = L.length ? L.indexOf(Math.max(...L)) : -1; while (bi >= 0) { keep.add(C[bi][1]); bi = P[bi]; }
  const rows = [], dels = O.map((o, i) => i).filter(i => !used.has(i)); let n = 0;
  const flush = lim => { while (dels.length && dels[0] < lim) { const o = O[dels.shift()]; rows.push({t: 'del', name: o.name, e: o}); n++; } };
  N.forEach((e, i) => { const j = oi[i]; if (j < 0) { rows.push({t: 'add', name: e.name, e}); n++; return; } flush(j); const o = O[j], ch = [];
    const w = e.nw && (e.weight === '' || e.weight == null) && o.weight !== '' && o.weight != null ? o.weight : e.weight, rest = e.rest || o.rest;
    const sl = o.sl && +o.sets === +e.sets && String(o.reps) === String(e.reps) && String(o.weight ?? '') === String(w ?? '') ? o.sl : e.sl || o.sl;
    const add = (l, a, b) => { if (String(a ?? '') !== String(b ?? '')) ch.push({l, a, b}); };
    add(T('séries', 'sets'), o.sets, e.sets); add(T('répétitions', 'reps'), o.reps, e.reps); if (!(e.nw && (w === '' || w == null))) add(T('charge', 'weight'), fmtW(o.weight), fmtW(w));
    if (rest) add(T('repos', 'rest'), o.rest ? fmtRest(o.rest) : '—', fmtRest(rest));
    if (e.sl || o.sl) { add(T('échauffement', 'warm-up'), cnt(o.sl, 'W'), cnt(sl, 'W')); add(T('à l’échec', 'to failure'), cnt(o.sl, 'F'), cnt(sl, 'F')); }
    add('superset', o.ss || '—', e.ss || '—'); add(T('note', 'note'), o.note || '—', e.note || '—'); if (!!o.timed !== !!e.timed) add(T('durée', 'timed'), o.timed ? T('oui', 'yes') : T('non', 'no'), e.timed ? T('oui', 'yes') : T('non', 'no'));
    if (+e.inc > 0) add(T('augmentation', 'increment'), +exercisePreference(S.incs, e.name) > 0 ? dec1(+exercisePreference(S.incs, e.name)) + ' ' + U() : '—', dec1(+e.inc) + ' ' + U());
    const mv = keep.has(i) ? null : [j + 1, i + 1]; if (ch.length || mv) n++;
    rows.push({t: ch.length || mv ? 'chg' : 'same', name: e.name, e: {...e, weight: w, rest, sl}, ch, mv}); });
  flush(Infinity); return {rows, n};
}
function rtDiffHtml(D) {
  const cut = v => { v = String(v); return v.length > 70 ? v.slice(0, 68) + '…' : v; };
  const sum = e => `${e.sets}×${esc(e.reps)} · ${esc(fmtW(e.weight))}${e.rest ? ' · ' + fmtRest(e.rest) : ''}`;
  return `<div class="dfsum ${D.n ? '' : 'muted'}">${D.n ? T(`${D.n} changement${D.n > 1 ? 's' : ''} : l’ancienne valeur est barrée, la nouvelle en vert.`, `${D.n} change${D.n > 1 ? 's' : ''}: the old value is crossed out, the new one in green.`) : T('Aucun changement.', 'No changes.')}</div>` + D.rows.map(r =>
    r.t === 'add' ? `<div class="dfr add"><span class="dfnm">${esc(r.name)}</span><span class="dft">${T('Nouveau', 'New')}</span><span class="dfch">${sum(r.e)}</span></div>`
    : r.t === 'del' ? `<div class="dfr del"><span class="dfnm">${esc(r.name)}</span><span class="dft">${T('Retiré', 'Removed')}</span><span class="dfch">${sum(r.e)}</span></div>`
    : r.t === 'same' ? `<div class="dfr same">${esc(r.name)} — ${sum(r.e)}</div>`
    : `<div class="dfr"><b>${esc(r.name)}</b>${r.mv ? ` <span class="dfmv">${T(`déplacé : ${r.mv[0]}e → ${r.mv[1]}e`, `moved: #${r.mv[0]} → #${r.mv[1]}`)}</span>` : ''}${r.ch.map(c => `<span class="dfch">${esc(c.l)} : <span class="dfo">${esc(cut(c.a))}</span> → <span class="dfn">${esc(cut(c.b))}</span></span>`).join('')}</div>`).join('');
}
/* résumé court pour une carte : « − Crunch », « Développé couché : charge 70 lb → 75 lb » */
function rtDiffShort(D) {
  return D.rows.filter(r => r.t !== 'same').map(r => r.t === 'add' ? '+ ' + r.name : r.t === 'del' ? '− ' + r.name : `${r.name} : ${[...r.ch.map(c => `${c.l} ${String(c.a).slice(0, 30)} → ${String(c.b).slice(0, 30)}`), ...(r.mv ? [T('déplacé', 'moved')] : [])].join(', ')}`);
}
function previewPaste(rid) {
  const r = S.routines.find(x => x.id === rid);
  const res = parseText($('#pasteTa').value, r && r.name);
  $('#pv').innerHTML = res.length ? res.map(x => {
    const fx = pasteFolder || x.folder || null;
    const exists = S.routines.some(y => (!fx || (y.folder || DEF_FOLDER) === fx) && norm(y.name) === norm(x.name)) || (r && res.length === 1);
    const t = S.routines.find(y => (!fx || (y.folder || DEF_FOLDER) === fx) && norm(y.name) === norm(x.name)) || (r && res.length === 1 ? r : null);
    if (t) return `<div class="preview"><b>${esc(x.name)}</b> <span class="tag">${T('avant → après', 'before → after')}</span>${fx ? ` <span class="tag">📁 ${esc(fx)}</span>` : ''}${rtDiffHtml(rtDiff(t, x))}</div>`;
    return `<div class="preview"><b>${esc(x.name)}</b> <span class="tag">${exists ? 'mise à jour' : 'nouvelle'}</span>${fx ? ` <span class="tag">📁 ${esc(fx)}</span>` : ''}<br>${x.exercises.map(e => `${e.ss ? '<span class="sspill sm" style="--ss:' + ssColor(e.ss) + '">SS</span> ' : ''}${esc(e.name)} — ${e.sets}×${esc(e.reps)} · ${esc(fmtW(e.weight))}${e.rest ? ' · ⏱' + fmtRest(e.rest) : ''}${e.sl ? (() => { const nw = e.sl.filter(s => s.t === 'W').length, nf = e.sl.filter(s => s.t === 'F').length; return (nw ? ` · <span style="color:var(--warm)">${nw} ${T('échauf.', 'warm-up')}</span>` : '') + (nf ? ` · <span style="color:#ff9f43">${nf} ${T('à l\'échec', 'to failure')}</span>` : ''); })() : ''}`).join('<br>')}</div>`;
  }).join('') : '<p class="muted small">Aucun exercice reconnu pour l\'instant.</p>';
}
/* Charge « ? » : on reprend la meilleure charge de travail de ta dernière séance sur cet exercice */
function ownW(e) {
  if (!(e.nw && (e.weight === '' || e.weight == null))) return e;
  const l = lastFull(e.name); if (!l) return e;
  const ws = work(l).filter(s => s.u !== 's' && +s.w > 0); if (!ws.length) return e;
  return {...e, weight: Math.max(...ws.map(s => +s.w)), nw: false};
}
function applyPaste(rid) {
  const r = S.routines.find(x => x.id === rid);
  const res = parseText($('#pasteTa').value, r && r.name);
  if (!res.length) { const vd = vidParse($('#pasteTa').value); if (vd && vd.items.some(x => x.t != null)) { const v = $('#pasteTa').value; closeModal(); openVidImport(vd.type, v); return; } }
  if (!res.length) { const sts = stParseAIAll($('#pasteTa').value), st = sts[0]; if (st) { const v = $('#pasteTa').value, nx = sts.reduce((t, r) => t + r.items.length, 0); askConfirm(sts.length > 1 ? T(`On dirait un plan d'étirements de ${sts.length} séances (${nx} exercices). Les ajouter dans Étirements, une routine par séance?`, `This looks like a ${sts.length}-session stretching plan (${nx} exercises). Add them to Stretching, one routine per session?`) : T(`On dirait une routine d'étirements ou de mobilité (${st.items.length} exercices). L'ajouter dans Étirements?`, `This looks like a stretching or mobility routine (${st.items.length} exercises). Add it to Stretching?`), T('Ajouter', 'Add')).then(ok => { if (ok) stAiAdd(v); else toast('Aucun exercice reconnu'); }); return; } toast('Aucun exercice reconnu'); return; }
  incsFrom(res);
  const newF = new Set();
  res.forEach(x => {
    const fx = pasteFolder || x.folder || null;
    if (fx && !folders().includes(fx)) { S.folders.push(fx); newF.add(fx); }
    const inF = y => !fx || (y.folder || DEF_FOLDER) === fx;
    let t = S.routines.find(y => inF(y) && norm(y.name) === norm(x.name));
    if (!t && r && res.length === 1) t = r;
    if (t) {
      x.exercises = x.exercises.map(ownW);
      x.exercises.forEach(ne => { const old = t.exercises.find(o => exerciseKey(o.name) === exerciseKey(ne.name)); if (old && ne.nw && (ne.weight === '' || ne.weight == null) && old.weight !== '' && old.weight != null) { ne.weight = old.weight; ne.nw = false; } if (old && old.rest && !ne.rest) ne.rest = old.rest; if (old && old.vid && !ne.vid) { ne.vid = old.vid; if (old.vt != null) ne.vt = old.vt; } if (old && old.sl && +old.sets === +ne.sets && String(old.reps) === String(ne.reps) && String(old.weight ?? '') === String(ne.weight ?? '')) ne.sl = old.sl; });
      t.name = x.name; t.exercises = x.exercises;
    } else S.routines.push({id: uid(), name: x.name, folder: fx || DEF_FOLDER, exercises: x.exercises.map(ownW)});
  });
  save(); closeModal(); render();
  toast(`✅ ${res.length} routine${res.length > 1 ? 's' : ''} mise${res.length > 1 ? 's' : ''} à jour` + (newF.size ? T(` · 📁 dossier « ${[...newF].join(', ')} » créé`, ` · 📁 folder “${[...newF].join(', ')}” created`) : ''));
}
let editName = 'Nouvelle routine';
function openEdit(rid) {
  const r = S.routines.find(x => x.id === rid);
  editName = r ? r.name : 'Nouvelle routine';
  modal(`
    <h2>Modifier ${r ? '« ' + esc(r.name) + ' »' : 'une nouvelle routine'}</h2>
    <p class="muted small">Format : <code>- Exercice | séries x reps | charge | note | R:90 | SS:A</code> (R = repos en secondes, SS = superset)</p>
    <textarea id="pasteTa">${esc(r ? routineToText(r) : 'ROUTINE: Nouvelle routine\n- Exercice | 2 x 8-12 | PDC | R:90')}</textarea>
    <button class="btn sm block" data-act="edit-add-ex" style="margin-top:8px">＋ Ajouter un exercice de la bibliothèque</button>
    <div id="restpick"></div>
    <div id="pv"></div>
    <div class="row" style="margin-top:10px">
      ${r ? `<button class="btn danger" data-act="del-routine" data-rid="${r.id}">Supprimer</button>` : ''}
      <button class="btn" data-act="close">Annuler</button>
      <button class="btn primary" style="flex:1" data-act="paste-ok" data-rid="${r ? r.id : ''}">Enregistrer</button>
    </div>`);
  renderRestPick();
}
function renderRestPick() {
  const box = $('#restpick'); if (!box) return;
  const res = parseText($('#pasteTa').value, editName);
  const exs = res.length ? res[0].exercises : [];
  box.innerHTML = exs.length ? `<label>Le minuteur de repos démarre quand tu coches une série</label>` + exs.map((e, i) => {
    const opts = REST_OPTS.includes(e.rest) || !e.rest ? REST_OPTS : [...REST_OPTS, e.rest].sort((a, b) => a - b);
    return `<div class="row between" style="margin:6px 0"><span class="small" style="flex:1">${esc(e.name)}</span><select style="width:150px" data-restpick="${i}"><option value="">Défaut (${fmtRest(+S.settings.rest || 150)})</option>${opts.map(v => `<option value="${v}" ${e.rest === v ? 'selected' : ''}>${fmtRest(v)}</option>`).join('')}</select></div>`;
  }).join('') : '';
}

