/* ---------- Utilitaires séries ---------- */
const U = () => S.settings.unit;
const MU = () => U() === 'lb' ? 'po' : 'cm';
const CLN = () => isEN() ? ':' : ' :';
const DN = v => (v === '' || v == null || isNaN(+v)) ? v : (+v).toLocaleString(LOC(), {maximumFractionDigits: 2});
const fmtW = w => (w === '' || w == null) ? BWL() : `${DN(w)} ${U()}`;
const isW = s => s.t === 'W';
const fmtRest = v => v < 0 ? 'Désactivé' : v >= 60 ? `${Math.floor(v / 60)} min${v % 60 ? ' ' + (v % 60) + ' s' : ''}` : `${v} s`;
const RPE_VALUES = [6, 7, 7.5, 8, 8.5, 9, 9.5, 10];
function rpeOpen(ei, si) {
  const set = S.active?.exercises?.[ei]?.sets?.[si];
  if (!set) return;
  const attrs = `data-act="rpe-set" data-e="${ei}" data-s="${si}"`;
  modal(`<div class="row between"><h2 style="margin:0">${T('Effort ressenti (RPE)', 'Perceived effort (RPE)')}</h2>
    <button class="btn sm" data-act="close" aria-label="${T('Annuler', 'Cancel')}">${ic('x', 17)}</button></div>
    <p class="small muted">${T('Évalue l’effort de cette série. À 10, tu ne pouvais plus faire une répétition.', 'Rate the effort for this set. At 10, you couldn’t do another rep.')}</p>
    <div class="rpe-options">${RPE_VALUES.map(value => `<button class="btn${+set.rpe === value ? ' primary' : ''}" ${attrs} data-v="${value}" aria-pressed="${+set.rpe === value}">${dec1(value)}</button>`).join('')}</div>
    ${+set.rpe ? `<button class="btn block" ${attrs} data-v="">${T('Effacer la note', 'Clear rating')}</button>` : ''}`, {id: 'rpe-sheet'});
}
const REST_OPTS = [30, 45, 60, 90, 120, 150, 180, 240, 300];
const work = sets => sets.filter(s => !isW(s));
/* Série qui a fait tomber le boss (bs) : une charge exceptionnelle, ignorée pour le « précédent » et le poids proposé. Elle prend la valeur de la série voisine. */
function noBoss(sets) {
  if (!sets.some(s => s.bs)) return sets;
  const ok = sets.filter(s => !s.bs); if (!ok.length) return [];
  return sets.map((s, i) => { if (!s.bs) return s; const n = sets.slice(i + 1).find(x => !x.bs && (x.t === s.t || (!x.t && !s.t))) || sets.slice(0, i).reverse().find(x => !x.bs) || ok[0]; return {...n}; });
}
const fmtSec = v => { v = Math.round(+v || 0); return v >= 60 ? `${Math.floor(v / 60)}:${pad2(v % 60)}` : `${v} s`; };
/* 12.181.0 : une position tenue (« Hold », « tenu », isométrique, équilibre) se compte en secondes ; une planche ou une chaise avec un mouvement (pompes, dips, montées, genou à la poitrine) se compte en répétitions */
const TIMED_RE = {test: n => { n = String(n || ''); return /\bhold\b|\btenue?s?\b|isom[ée]tri|\bl-?sit\b|arm hang|\bstand\b|tandem|[ée]quilibre (debout|sur une)/i.test(n) || (/planche|plank|gainage|wall ?sit|chaise|hollow|dead ?hang|suspension/i.test(n) && !/push.?up|pompes?\b|\bdips\b|knee tuck|genou à la poitrine|leg lift|levée de jambe|raises\b|montées|to plank|vers planche|chaise romaine/i.test(n)); }};
function bestFull(name) {
  let best = null, bv = -1;
  exSessions(name).forEach(({e}) => { const ws = work(e.sets).filter(s => s.u !== 's' && !s.bs); if (!ws.length) return;
    const v = Math.max(...ws.map(s => e1rm(s.w, s.r) || (+s.r / 1000))); if (v >= bv) { bv = v; best = noBoss(e.sets); } });
  return best || lastFull(name);
}
const prevFor = name => S.settings.prevMode === 'best' ? bestFull(name) : lastFull(name);
function lastFull(name) {
  const sessions = exSessions(name, true);
  for (let i = sessions.length - 1; i >= 0; i--) { const ns = noBoss(sessions[i].e.sets); if (ns.length) return ns; }
  return null;
}
const isTimed = e => e.timed === false || (e.target && e.target.timed === false) ? false : !!(e.timed || (e.target && e.target.timed) || TIMED_RE.test(e.name) || ((lastFull(e.name) || []).some(s => s.u === 's')));
function fmtSet(s, short, n) { /* 12.103.0 : n = nom de l'exercice ; charge par côté : on écrit la charge d'un côté (« 35×12 /côté »), le total reste aux stats */
  if (s.u === 'c') return [s.r ? s.r + ' min' : '', s.km ? dec1(s.km) + ' ' + kmU() : '', s.inc ? s.inc + (short ? '' : ' %') : '', s.eff === 1 ? T('effort léger', 'light effort') : s.eff === 3 ? T('effort intense', 'hard effort') : '', +s.steps > 0 ? Math.round(+s.steps).toLocaleString(LOC()) + ' ' + T('pas', 'steps') : '', !short && s.kc ? '≈' + s.kc + ' kcal' : ''].filter(Boolean).join(' · ');
  const bw = s.w === '' || s.w == null || +s.w === 0;
  const sd = n && !bw ? sideOf(n) : null, wv = sd ? DN(+wShow(n, s.w)) : DN(s.w);
  let x = s.u === 's' ? (bw ? fmtSec(s.r) : `${wv}×${fmtSec(s.r)}`) : `${bw ? BWL() : wv}×${s.r}`;
  if (sd) x += T(' /côté', ' /side');
  if (s.rir != null && s.rir !== '') x += ` RIR ${s.rir}`;
  if (s.t === 'W') x += short ? ' (É)' : ' (échauffement)';
  else if (s.t === 'D') x += short ? ' (D)' : T(' (dégressive)', ' (drop set)');
  else if (s.t === 'F' && !(short && S.settings.failDefault)) x += short ? ' (F)' : ' (échec)';
  if (s.n) x += short ? ' 📝' : ` [${s.n}]`;
  return x;
}
/* Notes attachées à l'exercice (pas à la routine) : les mêmes dans toutes les séances */
function exNotes() {
  if (!S.exNotes || S.exNotesV !== 1) { // reprise des anciennes notes : routines, puis dernière note de séance
    const N = S.exNotes = S.exNotes || {};
    S.routines.forEach(r => r.exercises.forEach(e => { const k = norm(e.name); if (e.note && !N[k]) N[k] = e.note; }));
    S.history.forEach(h => h.exercises.forEach(e => { const k = norm(e.name); if (e.note && !N[k]) N[k] = e.note; }));
    S.exNotesV = 1; try { save(); } catch (e) {}
  }
  return S.exNotes;
}
const exNote = name => exercisePreference(exNotes(), name) || '';
function setExNote(name, t) { const N = exNotes(), k = exerciseKey(name); t = String(t || '').trim(); N[k] = t; S.routines.forEach(r => r.exercises.forEach(e => { if (exerciseKey(e.name) === k) { if (t) e.note = t; else delete e.note; } })); }
/* Poids attachés à l'exercice : ceux de ta dernière séance (peu importe la routine), sauf si tu les as changés dans la routine depuis */
function liveWeights(e) {
  const last = lastFor(e.name); let wi = 0;
  return setsOf(e).map(ts => { const warm = ts.t === 'W'; let ls = null; if (!warm && last) { ls = last.sets[wi] || last.sets[last.sets.length - 1]; wi++; if (e.wAt && e.wAt > last.date && ts.w !== '' && ts.w != null) ls = {...ls, w: ts.w}; }
    return (ls && ls.w !== '' && ls.w != null) ? ls.w : (ts.w !== '' && ts.w != null ? ts.w : (warm ? '' : (e.weight ?? ''))); });
}
function lastFor(name, beforeId) {
  const sessions = exSessions(name);
  for (let i = sessions.length - 1; i >= 0; i--) {
    const {h, e} = sessions[i]; if (h.id === beforeId) continue;
    const ws = work(noBoss(e.sets)); if (ws.length) return {date: h.date, sets: ws, note: e.note};
  }
  return null;
}
function mkSets(n, last, targetW, reps) {
  return Array.from({length: n}, (_, i) => {
    const ls = last && (last.sets[i] || last.sets[last.sets.length - 1]);
    const o = {w: (ls && ls.w !== '' && ls.w != null) ? ls.w : (targetW ?? ''), r: '', done: false, ph: ls ? ls.r : String(reps || '10').split('-').pop()};
    if (S.settings.failDefault) o.t = 'F';
    return o;
  });
}
/* Un superset garde son étiquette tant qu'au moins 2 exercices l'ont (même s'ils ne se suivent pas) */
function fixSS(list) {
  list.forEach(e => { if (e.ss && list.filter(x => x.ss === e.ss).length < 2) delete e.ss; });
}
const ssMates = (list, e) => e.ss ? list.filter(x => x !== e && x.ss === e.ss) : [];
function newSSTag(list) {
  const used = new Set(list.map(e => e.ss).filter(Boolean));
  for (const c of 'ABCDEFGH') if (!used.has(c)) return c;
  return 'Z';
}

/* 12.105.0 : image (IMG:) et vidéo (VID:) d'un exercice venues de l'IA : rangées sous l'identité de l'exercice (comme la photo et le lien perso), sans écraser ce que tu as mis toi-même */
function exMediaFrom(e) {
  const known = !!exerciseGuideEntry(e.name), L = !known && e.en ? libFind(e.en) : null; /* 12.109.0 : nom anglais → exercice de la bibliothèque (lien gardé, comme un lien fait à la main) */
  if (L) { S.links = S.links || {}; if (!(norm(e.name) in S.links)) S.links[norm(e.name)] = L.id; }
  if (!known && !L && !e.img && !exMediaImg(e.name)) { const nm = e.name, q = e.en || e.name; wgFind(q).then(v => { if (v && !exMediaImg(nm)) { const m = S.exImgUrl = S.exImgUrl && typeof S.exImgUrl === 'object' ? S.exImgUrl : {}; m[exerciseKey(nm)] = v.u; const by = S.exImgBy = S.exImgBy && typeof S.exImgBy === 'object' ? S.exImgBy : {}; by[exerciseKey(nm)] = wgKey(q); save(); try { render(); } catch (er) {} } }); }
  delete e.en;
  if (e.img) { const m = S.exImgUrl = S.exImgUrl && typeof S.exImgUrl === 'object' ? S.exImgUrl : {}, k = exerciseKey(e.name); if (!m[k] && !Object.hasOwn(S.exerciseMedia || {}, k)) m[k] = e.img; }
  if (e.vidl && !exYt(e.name)) { try { exYtSet(e.name, e.vidl); } catch (er) {} }
  delete e.img; delete e.vidl;
}
/* ---------- Augmentation par exercice venue de l'IA (INC:5) ---------- */
function incsFrom(res) { let n = 0; (res || []).forEach(r => (r.exercises || []).forEach(e => { if (+e.inc > 0) { S.incs = S.incs || {}; S.incs[exerciseKey(e.name)] = +e.inc; n++; } delete e.inc; exMediaFrom(e); })); return n; }
/* ===================== Douleurs et blessures : prises en compte par l'IA, la séance générée et pendant la séance ===================== */
const HURT_Z = [
  ['neck', ['Cou et nuque', 'Neck'], /haussement|hausse.*epaule|shrug|upright|rowing menton|tirage menton|neck|nuque/, []],
  ['shoulder', ['Épaules', 'Shoulders'], /militaire|overhead|ohp|arnold|elevation|lateral raise|front raise|dips|developpe|bench|shoulder press|chest press|incline press|dumbbell press|upright|ecarte|\bfly|pull.?over|pompe|push.?up|handstand/, ['delts']],
  ['elbow', ['Coudes', 'Elbows'], /curl|triceps|skull|barre au front|dips|pushdown|kickback|close.?grip|prise serree/, ['biceps', 'triceps']],
  ['wrist', ['Poignets', 'Wrists'], /poignet|wrist|front squat|pompe|push.?up|planche|plank|farmer|fermier/, ['forearms']],
  ['upback', ['Haut du dos', 'Upper back'], /rowing|\brow\b|tirage|traction|pull.?up|chin.?up|face pull/, []],
  ['lowback', ['Bas du dos', 'Lower back'], /souleve|deadlift|good.?morning|rowing.*barre|barbell row|bent.?over|pendlay|t.?bar|squat|hyperext|back ext|extension.*(dos|lomb)|clean|snatch|arrache|epaule.?jete|swing|superman/, ['spine']],
  ['hip', ['Hanches', 'Hips'], /squat|fente|lunge|hip thrust|abduct|adduct|souleve|deadlift|presse|leg press|step.?up|bulgare/, ['abductors', 'adductors']],
  ['knee', ['Genoux', 'Knees'], /squat|fente|lunge|leg extension|extension.*jambe|presse|leg press|saut|jump|step.?up|bulgare|hack|sissy|box/, ['quads']],
  ['ankle', ['Chevilles', 'Ankles'], /mollet|calf|saut|jump|corde|skipping|course|\brun/, ['calves']]];
const HURT_LV = [['Aucune', 'None'], ['Gêne légère', 'Mild discomfort'], ['Douleur', 'Pain'], ['Blessure', 'Injury']];
const hurtMap = () => S.settings.hurt || {};
const hurtOn = () => Object.values(hurtMap()).some(v => +v > 0);
const hurtZN = z => { const x = HURT_Z.find(y => y[0] === z); return x ? T(x[1][0], x[1][1]) : z; };
function hurtOf(name) { // zones en douleur sollicitées par cet exercice : [{z, lv}], la plus grave en premier
  if (!hurtOn()) return []; const H = hurtMap(), k = norm(name); let L = null; try { L = libEntry(name); } catch (e) {}
  return HURT_Z.filter(([z, n, re, m]) => +H[z] > 0 && (re.test(k) || (L && (L.p || []).some(x => m.includes(x))))).map(([z]) => ({z, lv: +H[z]})).sort((a, b) => b.lv - a.lv);
}
function hurtNote(name, ei) {
  const h = hurtOf(name); if (!h.length) return ''; const w = h[0];
  const msg = w.lv >= 3 ? T('à éviter tant que ce n\'est pas guéri', 'avoid until it has healed') : w.lv === 2 ? T('charge plus légère et amplitude sans douleur', 'lighter weight, pain-free range') : T('vas-y doucement', 'take it easy');
  return `<div class="last hurtnote${w.lv >= 2 ? ' hi' : ''}" data-act="ex-replace" data-e="${ei}">${ic('alert', 13)} ${esc(h.map(x => hurtZN(x.z)).join(', '))} : ${msg}${w.lv >= 2 ? ` · <u>${T('Remplacer', 'Replace')}</u>` : ''}</div>`;
}
function hurtTxt() {
  if (!hurtOn()) return ''; const H = hurtMap();
  const parts = HURT_Z.filter(([z]) => +H[z] > 0).map(([z, n]) => `${T(n[0], n[1]).toLowerCase()} (${T(HURT_LV[+H[z]][0], HURT_LV[+H[z]][1]).toLowerCase()})`);
  const note = String(S.settings.hurtNote || '').replace(/\s+/g, ' ').trim().slice(0, 300);
  return T(`\n\nIMPORTANT, douleurs et blessures à respecter : ${parts.join(', ')}.${note ? ' Précisions : ' + note + '.' : ''} Adapte en conséquence : évite les exercices qui chargent une zone en douleur ou blessée, propose des variantes plus sûres (machine, appui, amplitude réduite, charge plus légère), continue d'entraîner le reste du corps, et ajoute une courte note de prudence sur les exercices qui touchent ces zones.`,
    `\n\nIMPORTANT, pain and injuries to respect: ${parts.join(', ')}.${note ? ' Details: ' + note + '.' : ''} Adapt accordingly: avoid exercises that load a painful or injured area, suggest safer variations (machine, supported, reduced range, lighter weight), keep training the rest of the body, and add a short caution note on exercises that involve these areas.`);
}
/* 12.105.0 : l'IA cherche une image (GIF animé de préférence) et une vidéo explicative pour les exercices que l'appli ne connaît pas */
const aiMediaTxt = () => T(` Pour chaque exercice peu connu (ou au nom inventé), cherche sur le web et ajoute à la fin de sa ligne EN:nom standard de l'exercice en anglais, IMG:https://… (adresse directe du fichier image : GIF animé du mouvement, sinon une photo) et VID:https://www.youtube.com/watch?v=… (vraie courte vidéo qui explique l'exercice). Pour les exercices classiques, ne mets rien.${AI_LINK_FR}`, ` For each lesser-known (or custom-named) exercise, search the web and add at the end of its line EN:standard English name of the exercise, IMG:https://… (direct address of the picture file: animated GIF of the movement, otherwise a photo) and VID:https://www.youtube.com/watch?v=… (real short video explaining the exercise). For classic exercises, add nothing.${AI_LINK_EN}`);
function aiExtra() {
  return T(` Pour CHAQUE exercice avec charge, ajoute INC: avec l'augmentation de charge qui convient pour progresser (petite pour les épaules, les bras et les isolations, plus grande pour les jambes et les gros mouvements; garde mes INC actuels s'ils sont bons).`, ` For EACH weighted exercise, add INC: with the right weight increase to progress (small for shoulders, arms and isolation, bigger for legs and big lifts; keep my current INC values if they are good).`) + aiMediaTxt() + hurtTxt();
}
function setHurt() {
  const H = hurtMap();
  return sGrp(T('Où as-tu mal?', 'Where does it hurt?'), HURT_Z.map(([z, n]) => `<div class="srow col" data-st="${esc(T(n[0], n[1]))}"><span class="stx"><b>${T(n[0], n[1])}</b></span><div class="seg hurtseg">${HURT_LV.map((l, v) => `<button class="${(+H[z] || 0) === v ? 'on' : ''}" data-act="hurt-lv" data-z="${z}" data-v="${v}">${T(l[0], l[1])}</button>`).join('')}</div></div>`).join(''),
      T('Les séances générées évitent les zones en douleur ou blessées, chaque exercice qui les sollicite est signalé pendant ta séance, et tout ce que tu copies pour l\'IA lui demande d\'adapter ton programme.', 'Generated workouts avoid painful or injured areas, each exercise that involves them is flagged during your workout, and everything you copy for the AI asks it to adapt your program.')) +
    sGrp(T('Précisions', 'Details'), `<div class="srow col" data-st="${esc(T('Précisions', 'Details'))}"><textarea data-set="hurtNote" maxlength="300" rows="3" style="width:100%;font:inherit" placeholder="${esc(T('Ex. : hernie discale L5, opéré du genou droit en 2023, douleur en fin d\'amplitude au développé…', 'E.g. L5 disc herniation, right knee surgery in 2023, pain at the end of range on presses…'))}">${esc(S.settings.hurtNote || '')}</textarea></div>`,
      T('Runelift ne remplace pas un médecin ou un physiothérapeute : si la douleur est vive, augmente ou dure, consulte un professionnel.', 'Runelift doesn\'t replace a doctor or physiotherapist: if the pain is sharp, getting worse or lasting, see a professional.'));
}
