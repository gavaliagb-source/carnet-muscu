/* ===================== Import / export ===================== */
function importHelp() { return `
      <p class="small" style="margin:0 0 10px">${T('Importe tout ton <b>historique</b> (séances, charges, records) depuis une autre appli. Ensuite, l\'appli te propose de recréer tes routines.', 'Import your whole <b>history</b> (workouts, weights, records) from another app. Then the app offers to rebuild your routines.')}</p>
      <details class="card" style="margin:0 0 8px;padding:10px 12px"><summary><b>Hevy</b></summary><ol class="small" style="margin:8px 0 0;padding-left:18px"><li>${T('Dans Hevy : Profil → ⚙️ Réglages → <b>Exporter et importer des données</b>.', 'In Hevy: Profile → ⚙️ Settings → <b>Export & Import Data</b>.')}</li><li>${T('Touche <b>Exporter les séances</b> et enregistre le fichier .csv.', 'Tap <b>Export Workouts</b> and save the .csv file.')}</li><li>${T('Reviens ici et touche le bouton plus bas.', 'Come back here and tap the button below.')}</li></ol></details>
      <details class="card" style="margin:0 0 8px;padding:10px 12px"><summary><b>Strong</b></summary><ol class="small" style="margin:8px 0 0;padding-left:18px"><li>${T('Dans Strong : Profil → ⚙️ Paramètres → <b>Exporter les données</b> (Export Data).', 'In Strong: Profile → ⚙️ Settings → <b>Export Data</b>.')}</li><li>${T('Enregistre le fichier .csv.', 'Save the .csv file.')}</li><li>${T('Reviens ici et touche le bouton plus bas.', 'Come back here and tap the button below.')}</li></ol></details>
      <details class="card" style="margin:0 0 10px;padding:10px 12px"><summary><b>${T('Autre appli', 'Other app')}</b></summary><p class="small" style="margin:8px 0 0">${T('Si ton appli peut exporter un fichier <b>CSV</b> (avec la date, l\'exercice, le poids et les répétitions), il fonctionne aussi. Sinon, utilise l\'Assistant IA avec des captures d\'écran de tes routines.', 'If your app can export a <b>CSV</b> file (with date, exercise, weight and reps), it works too. Otherwise, use the AI assistant with screenshots of your routines.')}</p></details>
      <button class="btn primary block" data-act="import">${ic('down', 16)} ${T('Choisir le fichier CSV', 'Choose the CSV file')}</button>
      <button class="btn block" data-act="ai-guide" data-k="transfer" style="margin-top:8px">${ic('phone', 16)} ${T('Pas de fichier? Transférer avec l\'IA', 'No file? Transfer with AI')}</button>`; }
async function exportCsv() {
  const sep = isEN() ? ',' : ';', q = v => { const s = v == null ? '' : String(v); return /[";,\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  const num = v => v === '' || v == null ? '' : (isEN() ? String(v) : String(v).replace('.', ','));
  const head = isEN() ? ['Date', 'Time', 'Routine', 'Duration (min)', 'Exercise', 'Set', 'Type', 'Weight', 'Unit', 'Reps', 'Seconds', 'RIR', 'Set note', 'Exercise note', 'RPE', 'Cardio minutes', 'Distance (km)', 'Incline (%)', 'Calories', 'Steps', 'Timestamp', 'Rep range', 'Superset', 'Trial set']
    : ['Date', 'Heure', 'Routine', 'Durée (min)', 'Exercice', 'Série', 'Type', 'Charge', 'Unité', 'Réps', 'Secondes', 'RIR', 'Note série', 'Note exercice', 'RPE', 'Minutes cardio', 'Distance (km)', 'Pente (%)', 'Calories', 'Pas', 'Horodatage', 'Plage de reps', 'Superset', 'Série épreuve'];
  const TY = {W: T('Échauffement', 'Warm-up'), F: T('Échec', 'Failure'), D: 'Drop set'};
  const rows = [head.join(sep)];
  S.history.slice().sort((a, b) => a.date.localeCompare(b.date)).forEach(h => {
    const d = new Date(h.date), ds = `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`, ts = `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
    h.exercises.forEach(e => { let k = 0; e.sets.forEach(s => { const n = s.t === 'W' ? 'W' : ++k;
      rows.push([ds, ts, h.routineName, h.duration, e.name, n, TY[s.t] || T('Normale', 'Normal'), num(s.w), U(),
        s.u ? '' : s.r, s.u === 's' ? s.r : '', s.rir ?? '', s.n || '', e.note || '', s.rpe,
        s.u === 'c' ? s.r : '', num(s.km), num(s.inc), s.kc, s.st, Number.isFinite(+d) ? d.toISOString() : '',
        e.rg, e.ss, s.bs ? 1 : ''].map(q).join(sep)); }); });
  });
  const name = `carnet-muscu-${new Date().toISOString().slice(0, 10)}.csv`;
  const file = new File(['﻿' + rows.join('\r\n')], name, {type: 'text/csv'});
  const r = await shareOut(file, name); if (r === 'dl') toast(T(`✅ ${rows.length - 1} séries exportées`, `✅ ${rows.length - 1} sets exported`));
}
async function exportData() {
  let photoData = {}; try { photoData = await phBackupData(); } catch (e) {}
  const data = JSON.stringify({...S, active: null, cloud: undefined, gd: undefined, photoData, exportedAt: new Date().toISOString()});
  const name = `carnet-muscu-${new Date().toISOString().slice(0, 10)}.json`;
  const file = new File([data], name, {type: 'application/json'});
  const done = () => { S.settings.lastBackup = new Date().toISOString(); save(); if (onSet() || cur().v === 'train') render(); };
  const r = await shareOut(file, name);
  if (r === 'shared' || r === 'dl') { done(); toast(r === 'dl' ? T('✅ Fichier exporté', '✅ File exported') : T('✅ Choisis où garder ta sauvegarde', '✅ Pick where to keep your backup')); }
}
function parseCsv(txt, separator = ',') {
  const rows = []; let row = [], f = '', q = false;
  for (let i = 0; i < txt.length; i++) {
    const c = txt[i];
    if (q) { if (c === '"') { if (txt[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
    else if (c === '"') q = true;
    else if (c === separator) { row.push(f); f = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && txt[i + 1] === '\n') i++; row.push(f); rows.push(row); row = []; f = ''; }
    else f += c;
  }
  if (f || row.length) { row.push(f); rows.push(row); }
  return rows;
}
const MONTHS = [['janv', 0], ['jan', 0], ['fevr', 1], ['fev', 1], ['feb', 1], ['mars', 2], ['mar', 2], ['avr', 3], ['apr', 3], ['mai', 4], ['may', 4],
  ['juin', 5], ['jun', 5], ['juil', 6], ['jul', 6], ['aout', 7], ['aug', 7], ['sept', 8], ['sep', 8], ['oct', 9], ['nov', 10], ['dec', 11]];
function monthIdx(w) { w = norm(w).replace(/[^a-z]/g, ''); for (const [k, i] of MONTHS) if (w.startsWith(k)) return i; return -1; }
function hm12(hh, ap) { hh = +hh; ap = (ap || '').toLowerCase(); if (ap.startsWith('p') && hh < 12) hh += 12; if (ap.startsWith('a') && hh === 12) hh = 0; return hh; }
function parseHevyDate(s) {
  s = String(s).trim();
  let m = s.match(/(\d{1,2})\s+([A-Za-zÀ-ÿ.]+)\s+(\d{4}),?\s+(?:à\s+|at\s+)?(\d{1,2}):(\d{2})\s*([ap]\.?\s?m\.?)?/i);
  if (m) { const mo = monthIdx(m[2]); if (mo >= 0) return new Date(+m[3], mo, +m[1], hm12(m[4], m[6]), +m[5]); }
  m = s.match(/([A-Za-zÀ-ÿ.]+)\s+(\d{1,2}),?\s+(\d{4}),?\s+(?:à\s+|at\s+)?(\d{1,2}):(\d{2})\s*([ap]\.?\s?m\.?)?/i);
  if (m) { const mo = monthIdx(m[1]); if (mo >= 0) return new Date(+m[3], mo, +m[2], hm12(m[4], m[6]), +m[5]); }
  m = s.match(/(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/);
  if (m) return new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]);
  return new Date(s);
}
/* Séances importées avec la mauvaise date (ancien bug) : plusieurs séances Hevy à la même minute */
function brokenImports() {
  const by = {};
  S.history.forEach(x => { if (x.routineId) return; const k = String(x.date).slice(0, 16); (by[k] = by[k] || []).push(x); });
  return Object.values(by).filter(a => a.length >= 3).flat();
}
let importBad = 0;
function importHevyCsv(txt) {
  const rows = parseCsv(txt.replace(/^﻿/, ''));
  const h = rows[0].map(x => x.trim().toLowerCase());
  const col = n => h.findIndex(x => x === n || x.startsWith(n));
  const cT = col('title'), cS = col('start_time'), cE = col('end_time'), cX = col('exercise_title'), cY = col('set_type'),
        cW = h.findIndex(x => x.startsWith('weight_')), cR = col('reps'), cN = col('exercise_notes'), cSS = col('superset_id');
  if (cX < 0 || cS < 0 || cR < 0) throw new Error('format');
  const toKg = cW >= 0 && h[cW].includes('kg') && U() === 'lb' ? 2.20462 : (cW >= 0 && h[cW].includes('lb') && U() === 'kg' ? 1 / 2.20462 : 1);
  const map = new Map();
  rows.slice(1).forEach(r => {
    if (!r[cX]) return;
    const key = r[cS];
    if (!map.has(key)) {
      const d = parseHevyDate(r[cS]); const e = cE >= 0 ? parseHevyDate(r[cE]) : d;
      map.set(key, {id: uid(), routineName: r[cT] || 'Séance Hevy', date: isNaN(d) ? null : d.toISOString(),
        duration: isNaN(e - d) ? 0 : Math.max(0, Math.round((e - d) / 60000)), exercises: [], _ss: {}});
    }
    const s = map.get(key);
    let e = s.exercises.find(x => x.name === r[cX]);
    if (!e) {
      e = {name: r[cX], sets: []};
      if (cN >= 0 && r[cN]) e.note = r[cN];
      if (cSS >= 0 && r[cSS] !== '') { const g = r[cSS]; if (!s._ss[g]) s._ss[g] = String.fromCharCode(65 + Object.keys(s._ss).length); e.ss = s._ss[g]; }
      s.exercises.push(e);
    }
    const w = cW >= 0 && r[cW] !== '' ? (toKg === 1 ? +r[cW] || 0 : Math.round(+r[cW] * toKg * 2) / 2) : ''; /* même unité : la vraie charge (11,25 kg reste 11,25) */
    const cD = col('duration_seconds'); const dsec = cD >= 0 ? +r[cD] || 0 : 0;
    const reps = +r[cR] || dsec || 0;
    if (reps > 0) {
      const set = {w: w === 0 ? '' : w, r: reps}; if (!(+r[cR]) && dsec) set.u = 's';
      const ty = cY >= 0 ? r[cY].toLowerCase() : '';
      if (/warm/.test(ty)) set.t = 'W'; else if (/fail/.test(ty)) set.t = 'F'; else if (/drop/.test(ty)) set.t = 'D';
      e.sets.push(set);
    }
  });
  const known = new Set(S.history.map(x => x.date.slice(0, 16)));
  const all = [...map.values()]; importBad = all.filter(s => !s.date).length;
  const add = all.filter(s => s.date && s.exercises.some(e => e.sets.length) && !known.has(s.date.slice(0, 16)));
  add.forEach(s => { delete s._ss; fixSS(s.exercises); });
  S.history.push(...add); S.history.sort((a, b) => a.date.localeCompare(b.date)); RC = {}; DV++;
  return add.length;
}
/* Import CSV des autres applis (Strong, FitNotes, etc.) : on repère les colonnes par leur nom */
function importOtherCsv(txt) {
  txt = txt.replace(/^﻿/, '');
  const first = txt.split(/\r?\n/)[0] || '', semi = (first.match(/;/g) || []).length > (first.match(/,/g) || []).length;
  const rows = parseCsv(txt, semi ? ';' : ',');
  const hd = (rows[0] || []).map(x => norm(x.trim()));
  const col = (...ns) => { for (const n of ns) { const i = hd.findIndex(x => x === n); if (i >= 0) return i; } for (const n of ns) { const i = hd.findIndex(x => x.startsWith(n)); if (i >= 0) return i; } return -1; };
  const cD = col('date', 'start time', 'start_time', 'workout date'), cN = col('workout name', 'title', 'workout', 'routine', 'routine name'),
        cX = col('exercise name', 'exercise', 'exercise_title', 'exercice'), cW = col('weight', 'poids', 'charge'), cWU = col('weight unit', 'unit', 'unite'),
        cR = col('reps', 'repetitions', 'repetition'), cClock = hd.findIndex(x => x === 'time' || x === 'heure'), cO = col('set order', 'set', 'serie'),
        cDur = col('duration', 'duree'), cType = col('type', 'set type'), cRir = col('rir'), cRpe = col('rpe'),
        cSetNote = col('set note', 'note serie'), cNote = col('exercise note', 'note exercice', 'notes', 'exercise notes', 'note'),
        cCardio = col('cardio minutes', 'minutes cardio'), cKm = col('distance (km)'), cInc = col('incline (%)', 'pente (%)'),
        cKc = col('calories'), cSteps = col('steps', 'pas'), cStamp = col('timestamp', 'horodatage'),
        cRange = col('rep range', 'plage de reps'), cSuper = hd.indexOf('superset'), cTrial = col('trial set', 'serie epreuve');
  if (cD < 0 || cX < 0 || cR < 0) throw new Error('format');
  const ownFormat = cClock >= 0 && hd[cN] === 'routine' && cSetNote >= 0 && cType >= 0;
  const cSec = col('seconds', 'secondes', 'duration_seconds', ...(ownFormat ? [] : ['time']));
  const number = v => v == null || !String(v).trim() ? null : Number(String(v).replace(',', '.'));
  const unitOf = (r) => { const u = (r[cWU] || hd[cW] || '').toLowerCase(); return /kg/.test(u) ? 'kg' : /lb/.test(u) ? 'lb' : U(); };
  const durMin = s => { s = String(s || '').toLowerCase().trim(); if (!s) return 0; if (/^\d+$/.test(s)) return +s > 600 ? Math.round(+s / 60) : +s;
    const hh = (s.match(/(\d+)\s*h/) || [])[1] || 0, mm = (s.match(/(\d+)\s*m/) || [])[1] || 0; return (+hh) * 60 + (+mm); };
  const map = new Map();
  rows.slice(1).forEach(r => {
    if (!r[cX] || !String(r[cX]).trim()) return;
    if (cO >= 0 && /^(rest|note|repos)/i.test(String(r[cO] || '').trim())) return; /* Strong écrit aussi ses minuteurs de repos et ses notes : ce ne sont pas des séries */
    const day = String(r[cD] || '').trim(), clock = String(r[cClock] || '').trim();
    const stamp = ownFormat && r[cStamp] && new Date(r[cStamp]);
    const dRaw = stamp && Number.isFinite(+stamp) ? stamp.toISOString()
      : /^\d{4}-\d{2}-\d{2}$/.test(day) && /^\d{1,2}:\d{2}(:\d{2})?$/.test(clock) ? day + ' ' + clock : day;
    const name = cN >= 0 && r[cN] ? r[cN].trim() : T('Séance importée', 'Imported workout'), key = dRaw + '|' + name;
    if (!map.has(key)) {
      const d = stamp && Number.isFinite(+stamp) ? stamp : /^\d{4}-\d{2}-\d{2}$/.test(dRaw) ? new Date(dRaw + 'T12:00') : parseHevyDate(dRaw);
      map.set(key, {id: uid(), routineName: name, date: isNaN(d) ? null : d.toISOString(), duration: cDur >= 0 ? durMin(r[cDur]) : 0, exercises: []});
    }
    const s = map.get(key), xn = r[cX].trim();
    let e = s.exercises.find(x => x.name === xn);
    if (!e) { e = {name: xn, sets: []}; s.exercises.push(e); }
    if (cNote >= 0 && r[cNote] && !e.note) e.note = r[cNote];
    if (ownFormat) {
      const range = sRg(r[cRange]);
      if (range) e.rg = range;
      if (/^[A-Z]$/.test(r[cSuper] || '')) e.ss = r[cSuper];
    }
    const weight = number(r[cW]), weightUnit = unitOf(r), cardio = number(r[cCardio]);
    const sec = +r[cSec] || 0, reps = parseInt(r[cR]) || 0;
    if (reps > 0 || sec > 0 || cardio > 0) {
      const set = {w: Number.isFinite(weight) ? weight : '', r: cardio > 0 ? cardio : reps || sec};
      if (weightUnit !== U()) scaleAmount(set, 'w', U() === 'kg' ? 1 / KG : KG);
      if (cardio > 0) {
        set.u = 'c'; set.w = '';
        for (const [k, i] of [['km', cKm], ['inc', cInc], ['kc', cKc], ['st', cSteps]]) {
          const v = number(r[i]); if (Number.isFinite(v)) set[k] = v;
        }
      } else if (!reps && sec) set.u = 's';
      const order = String(r[cO] || '').toUpperCase(), type = norm(r[cType] || '');
      if (order === 'W' || /^(warm|echauf)/.test(type)) set.t = 'W';
      else if (order === 'D' || type.startsWith('drop')) set.t = 'D';
      else if (order === 'F' || /^(fail|echec)/.test(type)) set.t = 'F';
      for (const [k, i] of [['rir', cRir], ['rpe', cRpe]]) {
        const v = number(r[i]); if (Number.isFinite(v)) set[k] = v;
      }
      if (r[cSetNote]) set.n = r[cSetNote];
      if (ownFormat && r[cTrial] === '1') set.bs = 1;
      e.sets.push(set);
    }
  });
  const identity = h => h.date.slice(0, ownFormat && cStamp >= 0 ? undefined : 16) + (ownFormat ? '|' + h.routineName : '');
  const known = new Set(S.history.map(identity));
  const all = [...map.values()]; importBad = all.filter(s => !s.date).length;
  const add = all.filter(s => s.date && s.exercises.some(e => e.sets.length) && !known.has(identity(s)));
  add.forEach(s => s.exercises = s.exercises.filter(e => e.sets.length));
  S.history.push(...add); S.history.sort((a, b) => a.date.localeCompare(b.date)); RC = {}; DV++;
  return add.length;
}
function importFile(file) {
  const rd = new FileReader();
  rd.onload = () => {
    const txt = String(rd.result);
    try {
      if (/\.csv$/i.test(file.name) || /^﻿?"?title"?,/i.test(txt)) {
        const hevy = /exercise_title/i.test(txt.split(/\r?\n/)[0]);
        const n = hevy ? importHevyCsv(txt) : importOtherCsv(txt); save(); render(); if (obSt) { obSt.imp = (obSt.imp || 0) + n; obRender(); return; } toast(T(`✅ ${n} séances importées`, `✅ ${n} workouts imported`) + (hevy ? ' (Hevy)' : '') + (importBad ? T(` · ${importBad} ignorées (date illisible)`, ` · ${importBad} skipped (unreadable date)`) : ''));
        if (n) setTimeout(() => modal(`<h2>✅ ${T(`${n} séances importées`, `${n} workouts imported`)}</h2><p>${T('Veux-tu recréer tes routines à partir de tes dernières séances? Chaque séance différente (ex. Push, Pull, Legs) devient une routine avec tes dernières charges, prête à continuer.', 'Do you want to rebuild your routines from your latest workouts? Each different workout (e.g. Push, Pull, Legs) becomes a routine with your latest weights, ready to continue.')}</p>
          <button class="btn primary block" data-act="h2r-after-import">📁 ${T('Oui, créer mes routines', 'Yes, create my routines')}</button><button class="btn block" data-act="close" style="margin-top:8px">${T('Plus tard', 'Later')}</button>`), 600);
        return;
      }
      const d = JSON.parse(txt);
      if (!d || !Array.isArray(d.routines) || !Array.isArray(d.history)) throw new Error('format');
      if (!ask(T(`Remplacer tes données actuelles par ce fichier (${d.history.length} séances, ${d.routines.length} routines)?`, `Replace your current data with this file (${d.history.length} workouts, ${d.routines.length} routines)?`))) return;
      restoreAll(d); if (obSt) obClose(); // une sauvegarde Runelift complète : l'accueil n'a plus de raison d'être
      save(); applyTheme(); setRoot('train'); render(); toast(T('✅ Données importées', '✅ Data imported'));
      if (d.photoData) phRestore(d.photoData).then(n => { if (n) { render(); toast(T(`✅ Données et ${n} photo${n > 1 ? 's' : ''} importées`, `✅ Data and ${n} photo${n > 1 ? 's' : ''} imported`)); } });
    } catch (e) { toast(T('⚠️ Fichier non reconnu', '⚠️ File not recognized')); }
  };
  rd.readAsText(file);
}
function historyPrompt() {
  const since = Date.now() - 30 * 864e5;
  const hs = S.history.filter(h => new Date(h.date) >= since);
  if (!hs.length) return null;
  if (isEN()) return `Here are my workouts from the last 30 days (weights in ${U()}, weight×reps format${effTxt()}):\n\n` +
    hs.map(h => `${new Date(h.date).toLocaleDateString('en-CA')} — ${h.routineName} (${hm(h.duration)})\n` +
      h.exercises.map(e => `  ${e.name}: ${e.sets.map(s => fmtSet(s, false, e.name).replace(' (échec)', '')).join(', ')}${e.note ? ' — note: ' + e.note : ''}`).join('\n')).join('\n\n') +
    `\n\nMy current routines:\n\n${S.routines.map(routineToText).join('\n\n')}\n\n` +
    `If you suggest routine changes, give them in EXACTLY this format so I can paste them into my app:\nROUTINE: Name\n- Exercise | sets x rep range (e.g. 3 x 8-10) | weight ${U()} | note | R:90 (rest in s, optional) | SS:A (optional, for a superset) | F:1 (optional: number of last sets to take to failure) | W:2 (optional: warm-up sets) | INC:5 (weight increase in ${U()} for the next progression)\nALWAYS give a rep range (e.g. 8-10, 10-12, 12-15), never a single number, except for timed exercises. ${aiExtra()}\n\nMy question (if I write nothing here: tell me what is progressing, what is stalling, and give me 3 concrete changes): `;
  return `Voici mes séances d'entraînement des 30 derniers jours (charges en ${U()}, format charge×reps${effTxt()}) :\n\n` +
    hs.map(h => `${new Date(h.date).toLocaleDateString(LOC())} — ${h.routineName} (${hm(h.duration)})\n` +
      h.exercises.map(e => `  ${e.name} : ${e.sets.map(s => fmtSet(s, false, e.name).replace(' (échec)', '')).join(', ')}${e.note ? ' — note : ' + e.note : ''}`).join('\n')).join('\n\n') +
    `\n\nMes routines actuelles :\n\n${S.routines.map(routineToText).join('\n\n')}\n\n` +
    `Si tu proposes des changements de routines, donne-les dans EXACTEMENT ce format pour que je puisse les coller dans mon appli :\nROUTINE: Nom\n- Exercice | séries x plage de reps (ex. 3 x 8-10) | charge ${U()} | note | R:90 (repos en s, optionnel) | SS:A (optionnel pour un superset) | F:1 (optionnel : nombre de dernières séries à faire à l'échec) | W:2 (optionnel : séries d'échauffement) | INC:5 (augmentation de charge en ${U()} pour la prochaine progression)\nDonne TOUJOURS une plage de reps (ex. 8-10, 10-12, 12-15), jamais un seul chiffre, sauf pour les exercices en durée. ${aiExtra()}\n\nMa question (si je n'écris rien ici : dis-moi ce qui progresse, ce qui stagne, et donne-moi 3 changements concrets) : `;
}

