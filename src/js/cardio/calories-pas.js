/* ===================== Cardio : calories et pas ===================== */
const CARDIO_RE = /tapis roulant|treadmill|v[ée]lo stationnaire|stationary bike|spinning|elliptique|elliptical|stairmaster|stepmill|escaliers \(|corde à sauter|jump rope|rameur|rowing machine|ergom|^course\b|^marche ext|^v[ée]lo ext|^run\b|^walk(ing)?\b(?!.*lunge)|cardio/i;
const isCardio = e => !!(e && (e.cardio || (e.target && e.target.cardio) || CARDIO_RE.test(e.name || '')));
const CARDIO_KIND = n => sportReste(n) ? (sportDe(n) || ['other'])[0] /* « Cardio · Hockey » : le sport, ou « other » pour un nom libre (jamais marche ni course : son effort n'est pas une pente) */ : /course|run|jog/i.test(n) && !/v[ée]lo|bike/i.test(n) ? 'run' : /tapis|treadmill|marche|walk/i.test(n) ? 'walk' : /v[ée]lo|bike|spin/i.test(n) ? 'bike' : /ellipti/i.test(n) ? 'ell' : /escalier|stair|step/i.test(n) ? 'stair' : /corde|rope/i.test(n) ? 'rope' : /rameur|row/i.test(n) ? 'row' : 'other';
const CARDIO_MET = {bike: 7, ell: 5, stair: 9, rope: 11, row: 7, other: 6, walk: 3.5, run: 9};
function bodyKg() { const L = S.body.filter(b => b.w != null).sort((a, b) => a.d.localeCompare(b.d)).pop(); const w = L ? +L.w : (+S.settings.bwDefault || (U() === 'kg' ? 75 : 170)); return U() === 'kg' ? w : w / 2.20462; }
const kmU = () => S.settings.dist || 'km';
/* min = minutes, dist = km ou mi, inc = inclinaison (%) ou niveau, kg = poids du corps */
/* ---- Infos du corps (Profil) ---- */
function ME() { // une seule source : le profil (accueil / « Mes infos »), avec l'ancien carnet cardio en secours
  const st = S.settings, m = st.me || {};
  if (!st.sex && m.sex) st.sex = m.sex; if (!st.ht && m.h) st.ht = m.h; if (!st.by && m.age) st.by = new Date().getFullYear() - m.age;
  return {h: st.ht || m.h, age: ageOf() || m.age, sex: st.sex || m.sex};
}
const meH = () => +ME().h || (ME().sex === 'f' ? 163 : 176); // taille en cm
const meAge = () => +ME().age || 30, meF = () => ME().sex === 'f';
const strideW = () => meH() / 100 * (meF() ? 0.413 : 0.415); // longueur d'un pas de marche (m)
const strideR = () => meH() / 100 * 0.62;                     // longueur d'un pas de course (m)
const rmrMin = kg => Math.max(0.6, (10 * kg + 6.25 * meH() - 5 * meAge() + (meF() ? -161 : 5)) / 1440); // métabolisme de repos (kcal/min), Mifflin-St Jeor
const vo2W = (v, g) => 0.1 * v + 1.8 * v * g + 3.5; // ACSM marche, v en m/min
const vo2R = (v, g) => 0.2 * v + 0.9 * v * g + 3.5; // ACSM course
const kcalOf = (vo2, min, kg) => ((vo2 - 3.5) * kg * 5 / 1000 + rmrMin(kg)) * min;
const FLAT_V = 83.3; // marche à plat de référence : 5 km/h
function flatStepKcal(kg) { const spm = FLAT_V / strideW(); return kcalOf(vo2W(FLAT_V, 0), 1, kg) / spm; }
/* Calcul principal.
   o = {kind, steps, min, kmh, inc, level, kg}
   Retour : {kcal, steps (équivalent à plat), km (équivalent), realSteps, realKm, min} */
function cardioCompute(o) {
  const kg = o.kg || bodyKg(), g = Math.max(0, +o.inc || 0) / 100, k = o.kind;
  if (k === 'walk' || k === 'run') {
    const run = k === 'run' || (+o.kmh || 0) >= 8, sl = run ? strideR() : strideW();
    let v = (+o.kmh || (run ? 9.5 : 5)) * 1000 / 60, steps = +o.steps || 0, min = +o.min || 0, dist;
    if (steps) { dist = steps * sl; min = dist / v; }
    else if (min) { dist = v * min; steps = Math.round(dist / sl); }
    else return null;
    const vo2 = run ? vo2R(v, g) : vo2W(v, g), kcal = kcalOf(vo2, min, kg);
    const eq = Math.round(kcal / flatStepKcal(kg));
    return {kcal: Math.round(kcal), steps: eq, km: eq * strideW() / 1000, realSteps: Math.round(steps), realKm: dist / 1000, min, ratio: steps ? eq / steps : 0};
  }
  const min = +o.min || 0; if (!min) return null;
  let met = CARDIO_MET[k] || 6; const lv = +o.level || 0, sm = sportMet(k, lv); /* un sport : sa dépense selon l'effort (sports.js) */
  if (sm) met = sm; else if (lv) met *= 0.7 + Math.min(20, lv) / 33;
  const kcal = kcalOf(met * 3.5, min, kg), eq = Math.round(kcal / flatStepKcal(kg));
  return {kcal: Math.round(kcal), steps: eq, km: eq * strideW() / 1000, min};
}
/* compatibilité : cartes cardio dans les séances (min, distance, inclinaison ou niveau) */
function cardioCalc(kind, min, dist, inc, kg) {
  min = +min || 0; if (!min) return null;
  const km = (+dist || 0) * (kmU() === 'mi' ? 1.609 : 1);
  const r = (kind === 'walk' || kind === 'run') ? cardioCompute({kind, min, kmh: km ? km / (min / 60) : 0, inc, kg}) : cardioCompute({kind, min, level: inc, kg});
  return r && {kcal: r.kcal, steps: Math.round(r.steps / 10) * 10};
}
const cardioLine = (e, s) => { const c = cardioCalc(CARDIO_KIND(e.name), s.r || s.ph, s.km, s.inc, bodyKg()); return c ? `🔥 ≈ ${c.kcal} kcal · 👣 ≈ ${c.steps.toLocaleString(LOC())} ${T('pas', 'steps')}` : ''; };
function openCardioAdd() {
  const L = [['Tapis roulant (marche)', '🚶'], ['Tapis roulant (course)', '🏃'], ['Vélo stationnaire', '🚴'], ['Elliptique', '⛷️'], ['Escaliers (StairMaster)', '🪜'], ['Rameur', '🚣'], ['Corde à sauter', '🪢'], ['Course extérieure', '🏃'], ['Marche extérieure', '🚶']];
  modal(`<div class="row between"><h2 style="margin:0">🏃 ${T('Ajouter du cardio', 'Add cardio')}</h2><button class="btn sm" data-act="close">✕</button></div>
    <label>${T('Durée prévue (min)', 'Planned time (min)')}</label><input id="cad_m" inputmode="numeric" value="15">
    <div class="cvgrid">${L.map(([n, i]) => `<button class="cvk" data-act="cardio-add-ok" data-n="${esc(n)}"><span>${i}</span>${esc(n.replace(' (StairMaster)', ''))}</button>`).join('')}</div>
    <button class="btn ghost block" data-act="cardio-other" style="margin-top:6px">🔎 ${T('Autre (chercher)', 'Other (search)')}</button>`);
}
function addCardio(name, min) {
  const a = S.active; if (!a) return;
  min = String(+min || 15);
  a.exercises.push({name, cardio: true, note: '', target: {name, sets: 1, reps: min, weight: '', note: '', cardio: true}, sets: [{w: '', r: '', ph: min, done: false}]});
  save(); render(); toast(T('🏃 Cardio ajouté', '🏃 Cardio added'));
  setTimeout(() => window.scrollTo(0, document.body.scrollHeight), 50);
}


