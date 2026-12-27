/* ===== Séances de ta montre (Samsung Health, Garmin Connect, Fitbit… via Health Connect) : proposées dans l'onglet Cardio ===== */
const HCX_T = {56: ['Course', 'Outdoor run'], 57: ['Tapis roulant (course)', 'Treadmill run'], 79: ['Marche extérieure', 'Outdoor walk'], 8: ['Vélo extérieur', 'Outdoor bike'], 9: ['Vélo stationnaire', 'Stationary bike'], 25: ['Elliptique', 'Elliptical'], 54: ['Rameur', 'Rowing machine'], 53: ['Cardio · Aviron', 'Cardio · Rowing'], 68: ['Escaliers (StairMaster)', 'Stairs'], 69: ['Escaliers (StairMaster)', 'Stair machine'], 37: ['Cardio · Randonnée', 'Cardio · Hike'], 36: ['Cardio · HIIT', 'Cardio · HIIT'], 73: ['Cardio · Natation', 'Cardio · Swim'], 74: ['Cardio · Natation', 'Cardio · Swim'], 61: ['Cardio · Ski', 'Cardio · Ski'], 64: ['Cardio · Soccer', 'Cardio · Soccer'], 5: ['Cardio · Basketball', 'Cardio · Basketball'], 76: ['Cardio · Tennis', 'Cardio · Tennis'], 16: ['Cardio · Danse', 'Cardio · Dance'], 11: ['Cardio · Boxe', 'Cardio · Boxing'], 60: ['Cardio · Patin', 'Cardio · Skating'], 39: ['Cardio · Patin', 'Cardio · Skating'],
  /* autres sports de src/js/cardio/sports.js (mêmes noms : même dépense, même ligne dans l'historique). Numéros : ExerciseSessionRecord.EXERCISE_TYPE_* de Health Connect.
     Pas le 46 (pagaie) : l'appli iPhone envoie ce numéro pour la corde à sauter. */
  2: ['Cardio · Badminton', 'Cardio · Badminton'], 4: ['Cardio · Baseball', 'Cardio · Baseball'], 65: ['Cardio · Balle-molle', 'Cardio · Softball'], 28: ['Cardio · Football', 'Cardio · Football'], 32: ['Cardio · Golf', 'Cardio · Golf'],
  38: ['Cardio · Hockey', 'Cardio · Hockey'], 52: ['Cardio · Hockey', 'Cardio · Hockey'], 44: ['Cardio · Arts martiaux', 'Cardio · Martial arts'], 51: ['Cardio · Escalade', 'Cardio · Climbing'], 55: ['Cardio · Rugby', 'Cardio · Rugby'],
  62: ['Cardio · Planche à neige', 'Cardio · Snowboarding'], 63: ['Cardio · Raquette à neige', 'Cardio · Snowshoeing'], 66: ['Cardio · Squash', 'Cardio · Squash'], 75: ['Cardio · Tennis de table', 'Cardio · Table tennis'], 78: ['Cardio · Volleyball', 'Cardio · Volleyball']};
const HCX_APP = p => /^com\.apple\./i.test(p) ? T('Apple Forme', 'Apple Fitness') : /samsung|shealth/.test(p) ? 'Samsung Health' : /garmin/.test(p) ? 'Garmin' : /fitbit/.test(p) ? 'Fitbit' : /google\.android\.apps\.fitness/.test(p) ? 'Google Fit' : /polar/.test(p) ? 'Polar' : /strava/.test(p) ? 'Strava' : /withings|nokia/.test(p) ? 'Withings' : /huawei/.test(p) ? 'Huawei' : /xiaomi|mi\.health/.test(p) ? 'Mi Fitness' : T('une autre appli', 'another app');
let hcxBusy = false;
async function hcxFetch(force) {
  const H = HC(); if (!hcOn() || hcxBusy || !H || typeof H.readExercise !== 'function' || S.settings.hcxOff) return; if (!hcSt) await hcStatus(); if (!hcSt || !(hcSt.granted || []).includes('exr')) return;
  const X = S.hcx = S.hcx || {seen: [], pend: [], t: 0}; if (!force && Date.now() - X.t < 20 * 60000) return; X.t = Date.now(); hcxBusy = true;
  try {
    const since = Math.max(Date.now() - 7 * 864e5, X.t0 || 0); if (!X.t0) X.t0 = Date.now() - 3 * 864e5; // la première fois : les 3 derniers jours
    const r = await H.readExercise({start: new Date(Math.min(since, X.t0)).toISOString(), end: new Date().toISOString()}); let n = 0;
    (r.items || []).forEach(x => {
      if (!x || !x.id || X.seen.includes(x.id) || !HCX_T[+x.ty]) return; const s0 = +new Date(x.s), e0 = +new Date(x.e), min = Math.round((e0 - s0) / 60000); if (min < 3) return;
      if (S.history.some(h => { const a = +new Date(h.date), b = a + (+h.duration || 30) * 60000; return a < e0 && b > s0 && h.exercises.some(isCardio); })) { X.seen.push(x.id); return; } // déjà fait dans Runelift
      X.pend.push({id: x.id, ty: +x.ty, s: x.s, min, km: +x.m > 0 ? Math.round(x.m / 10) / 100 : 0, kc: Math.round(+x.kc || 0), bpm: +x.bpm || 0, src: String(x.src || '')}); X.seen.push(x.id); n++;
    });
    X.seen = X.seen.slice(-300); X.pend = X.pend.slice(-20);
    if (n && S.settings.hcxAuto) X.pend.slice().forEach(p => hcxAdd(p.id, true));
    saveLocal(); if (n && ['cardio', 'train'].includes(cur().v) && !modals.length) render();
  } catch (e) {} finally { hcxBusy = false; }
}
function hcxAdd(id, quiet) {
  const X = S.hcx || {}, i = (X.pend || []).findIndex(p => p.id === id); if (i < 0) return; const p = X.pend.splice(i, 1)[0], nm = HCX_T[p.ty] || ['Cardio', 'Cardio'];
  const set = {w: '', r: p.min, u: 'c'}; if (p.km) set.km = kmU() === 'mi' ? Math.round(p.km / 1.609 * 100) / 100 : p.km; if (p.kc) set.kc = p.kc;
  if (!set.kc) { const c = cardioCalc(CARDIO_KIND(nm[0]), p.min, set.km || '', '', bodyKg()); if (c) set.kc = c.kcal; }
  S.history.push({id: uid(), routineName: 'Cardio', date: new Date(p.s).toISOString(), duration: p.min, src: 'hc', ...(p.bpm ? {hrAvg: p.bpm} : {}), exercises: [{name: nm[0], sets: [set], note: T('De ', 'From ') + HCX_APP(p.src)}]});
  try { if (dkey(new Date(p.s)) === dkey(new Date())) actWorkout(S.history.at(-1), quiet ? -1 : 1200); } catch (e) {} /* seulement le cardio du jour : un import d'anciennes séances ne paie pas */
  S.history.sort((a, b) => a.date.localeCompare(b.date)); RC = {}; DV++; save(); if (!quiet) { render(); toast(T('Cardio ajouté à ton historique', 'Cardio added to your history')); } try { if (frOn()) frPublish(true); } catch (e) {}
}
function hcxCard() {
  const P = ((S.hcx || {}).pend || []); if (!P.length || !hcOn()) return '';
  return `<div class="card"><div class="row between"><b>${T('Séances de ta montre', 'Workouts from your watch')}</b><span class="small muted">${P.length}</span></div>
    ${P.slice().reverse().map(p => { const nm = HCX_T[p.ty] || ['Cardio', 'Cardio']; return `<div class="row between hcxr" style="gap:8px"><span style="min-width:0"><b>${esc(T(nm[0], nm[1]).replace(/^Cardio · /, ''))}</b><br><span class="small muted">${dateFr(p.s)} · ${p.min} min${p.km ? ' · ' + DN(kmU() === 'mi' ? Math.round(p.km / 1.609 * 100) / 100 : p.km) + ' ' + kmU() : ''}${p.kc ? ' · ' + p.kc + ' kcal' : ''} · ${esc(HCX_APP(p.src))}</span></span><span class="row" style="gap:6px"><button class="btn sm" data-act="hcx-no" data-id="${esc(p.id)}" aria-label="${T('Ignorer', 'Ignore')}">${ic('x', 14)}</button><button class="btn sm primary" data-act="hcx-add" data-id="${esc(p.id)}">${T('Ajouter', 'Add')}</button></span></div>`; }).join('')}
    <label class="row" style="gap:10px;margin:10px 0 0;font-size:14px"><input type="checkbox" style="width:auto" data-set="hcxAuto" ${S.settings.hcxAuto ? 'checked' : ''}> ${T('Ajouter automatiquement les prochaines', 'Add the next ones automatically')}</label></div>`;
}
setTimeout(() => hcxFetch(false), 8000);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') setTimeout(() => hcxFetch(false), 4000); });
function recScore(k = dkey(new Date())) {
  const R = S.rec || {}, x = R[k]; if (!x || !(x.sl || x.rhr || x.hrv)) return null;
  const past = Object.keys(R).filter(d => d < k).sort().slice(-14).map(d => R[d]);
  const avg = f => { const v = past.map(f).filter(z => z > 0); return v.length >= 3 ? v.reduce((t, z) => t + z, 0) / v.length : 0; };
  const P = [], bR = avg(z => z.rhr), bH = avg(z => z.hrv);
  if (x.sl) P.push(['sl', .4, Math.min(100, x.sl / 480 * 100)]); // 8 h = 100
  if (x.rhr && bR) P.push(['rhr', .25, Math.max(20, Math.min(100, 90 - (x.rhr - bR) * 8))]); // chaque battement au-dessus de ta moyenne coûte 8 points
  if (x.hrv && bH) P.push(['hrv', .25, Math.max(10, Math.min(100, 85 + (x.hrv / bH - 1) * 150))]);
  if (!P.length) return null;
  const y = new Date(); y.setDate(y.getDate() - 1); const L = dayLoad(dkey(y)), D = [];
  for (let i = 2; i <= 29; i++) { const d = new Date(); d.setDate(d.getDate() - i); const v = dayLoad(dkey(d)); if (v > 0) D.push(v); }
  const Tn = D.length ? D.reduce((t, z) => t + z, 0) / D.length : 0;
  if (Tn > 0) P.push(['ld', .1, L <= Tn * 1.2 ? 100 : Math.max(40, 100 - (L / Tn - 1.2) * 60)]); // grosse journée hier = un peu moins frais
  const w = P.reduce((t, z) => t + z[1], 0), sc = Math.round(P.reduce((t, z) => t + z[1] * z[2], 0) / w);
  return {sc, x, bR, bH, L, Tn};
}
const HC_APPS = 'Samsung Health, Google Fit, Pixel Watch, Fitbit, Garmin (avec Health Sync), Polar, Withings, Oura, Xiaomi, Amazfit/Zepp';
function recCard() {
  if (!HC()) return '';
  if (!S.settings.hc) return S.settings.recHide ? '' : `<div class="card recc"><div class="row between"><b>${ic('heart', 17)} ${T('Ta récupération du matin', 'Your morning recovery')}</b><button class="btn sm ghost" data-act="rec-hide" aria-label="${T('Masquer', 'Hide')}">✕</button></div>
    <p class="small" style="margin:6px 0">${T('Connecte ta montre ou ta bague pour voir chaque matin si tu es prêt : sommeil, pouls au repos et VFC.', 'Connect your watch or ring to see each morning if you are ready: sleep, resting pulse and HRV.')}</p>
    <p class="small muted" style="margin:0 0 10px">${T(`Fonctionne avec toute appli reliée à ${HCN()} : `, `Works with any app connected to ${HCN()}: `)}${isIOSApp() ? T('Apple Forme, Strava, Garmin Connect, Polar…', 'Apple Fitness, Strava, Garmin Connect, Polar…') : HC_APPS}. ${T(`Dans ton appli de montre, active le partage avec ${HCN()}.`, `In your watch app, turn on sharing with ${HCN()}.`)}</p>
    <button class="btn primary block" data-act="hc-on">${T(`Connecter avec ${HCN()}`, `Connect with ${HCN()}`)}</button></div>`; setTimeout(() => recFetch(false), 0);
  const r = recScore(); if (!r) return S.settings.recHide ? '' : `<div class="card recc"><div class="row between"><b>${ic('heart', 17)} ${T('Récupération', 'Recovery')}</b><button class="btn sm ghost" data-act="rec-hide" aria-label="${T('Masquer', 'Hide')}">✕</button></div><p class="small muted" style="margin:6px 0 0">${T('Pas encore de sommeil ni de pouls reçu. Porte ta montre la nuit, et vérifie dans ton appli de montre que le partage avec Health Connect est activé (sommeil, fréquence cardiaque, VFC).', 'No sleep or pulse received yet. Wear your watch at night, and check that your watch app shares with Health Connect (sleep, heart rate, HRV).')}</p></div>`;
  const c = r.sc >= 75 ? 'var(--ok)' : r.sc >= 50 ? '#f5c542' : 'var(--bad)', x = r.x;
  const lab = r.sc >= 75 ? T('Pleine forme', 'Fully charged') : r.sc >= 50 ? T('Correct', 'Okay') : T('Récupération faible', 'Low recovery');
  const tip = r.sc >= 75 ? T('Bonne journée pour viser un record.', 'A good day to go for a record.') : r.sc >= 50 ? T('Séance normale, sans forcer les records.', 'Normal workout, no need to chase records.') : T('Vas-y doucement : séance légère, cardio doux ou étirements.', 'Take it easy: light workout, easy cardio or stretching.');
  const hm2 = m => `${Math.floor(m / 60)} h ${String(Math.round(m % 60)).padStart(2, '0')}`, d = [];
  if (x.sl) d.push(`${T('Sommeil', 'Sleep')} ${hm2(x.sl)}${x.deep ? ` (${T('profond', 'deep')} ${hm2(x.deep)})` : ''}`);
  if (x.rhr) d.push(`${T(x.rs === 'nuit' ? 'Pouls de nuit' : 'Pouls au repos', x.rs === 'nuit' ? 'Night pulse' : 'Resting pulse')} ${x.rhr}${r.bR ? ` (${x.rhr - Math.round(r.bR) > 0 ? '+' : ''}${x.rhr - Math.round(r.bR)})` : ''}`);
  if (x.hrv) d.push(`${T('VFC', 'HRV')} ${x.hrv} ms${r.bH ? ` (${x.hrv >= r.bH ? '+' : ''}${Math.round((x.hrv / r.bH - 1) * 100)} %)` : ''}`);
  return `<div class="card recc" style="--rc:${c}"><div class="row" style="gap:14px;align-items:center"><div class="recring" style="--p:${r.sc}"><b>${r.sc}</b><small>%</small></div>
    <div style="flex:1;min-width:0"><div class="row between"><span class="small muted">${T('Récupération', 'Recovery')}</span>${ib(T('Récupération', 'Recovery'), T('Calculée chaque matin avec les données de ta montre dans Health Connect : ta nuit de sommeil (8 h = parfait), ton pouls au repos et ta variabilité cardiaque (VFC) comparés à ta moyenne des 2 dernières semaines, et la charge de ta séance d\'hier. Il faut environ 3 nuits avant que le pouls et la VFC comptent.', 'Worked out each morning from your watch data in Health Connect: last night\'s sleep (8 h = perfect), your resting pulse and heart rate variability (HRV) compared with your average of the last 2 weeks, and yesterday\'s workout load. It takes about 3 nights before pulse and HRV count.'))}</div>
    <b style="color:var(--rc)">${lab}</b><div class="small">${tip}</div>${d.length ? `<div class="small muted" style="margin-top:2px">${d.join(' · ')}</div>` : ''}</div></div>${recMore(r)}</div>`;
}
/* Plus loin : tendance des 7 derniers matins, dette de sommeil, et quoi faire aujourd'hui */
function recMore(r) {
  const days = [...Array(7)].map((_, i) => { const d = new Date(); d.setDate(d.getDate() - 6 + i); const k = dkey(d), q = recScore(k); return {k, v: q ? q.sc : null, l: OB_DAY3()[(d.getDay() + 6) % 7].slice(0, 1)}; });
  const R = S.rec || {}, sl3 = [0, 1, 2].map(i => { const d = new Date(); d.setDate(d.getDate() - i); return (R[dkey(d)] || {}).sl || 0; }).filter(v => v > 0);
  const debt = sl3.length === 3 && sl3.reduce((t, v) => t + v, 0) / 3 < 390;
  const known = days.filter(x => x.v != null), avg = known.length >= 3 ? Math.round(known.reduce((t, x) => t + x.v, 0) / known.length) : null;
  const bars = known.length >= 2 ? `<div class="recwk">${days.map(x => `<span title="${x.v ?? ''}"><i style="height:${x.v == null ? 4 : Math.max(8, x.v)}%;background:${x.v == null ? 'var(--line)' : x.v >= 75 ? 'var(--ok)' : x.v >= 50 ? '#f5c542' : 'var(--bad)'}"></i><small>${x.l}</small></span>`).join('')}</div>` : '';
  const act = S.active ? '' : r.sc < 50 ? `<div class="row" style="gap:8px;margin-top:10px"><button class="btn sm" style="flex:1" data-act="gen-open" data-light="1">${T('Séance légère', 'Light workout')}</button><button class="btn sm" style="flex:1" data-act="rec-stretch">${T('Étirements doux', 'Gentle stretching')}</button></div>`
    : r.sc < 75 ? `<button class="btn sm block" style="margin-top:10px" data-act="gen-open">${T('Séance adaptée à ma forme', 'Workout matched to my energy')}</button>` : '';
  return `${bars}${avg != null ? `<p class="small muted" style="margin:6px 0 0">${T(`Moyenne de la semaine : ${avg} %`, `Week average: ${avg}%`)}${debt ? ' · ' + T('ton sommeil est court depuis 3 nuits : vise 30 à 60 min de plus ce soir.', 'your sleep has been short for 3 nights: aim for 30 to 60 more minutes tonight.') : ''}</p>` : debt ? `<p class="small muted" style="margin:6px 0 0">${T('Ton sommeil est court depuis 3 nuits : vise 30 à 60 min de plus ce soir.', 'Your sleep has been short for 3 nights: aim for 30 to 60 more minutes tonight.')}</p>` : ''}${act}`;
}
setTimeout(() => recFetch(false), 6000);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') setTimeout(() => recFetch(false), 3000); });
async function hcHrFill() {
  if (!hcOn()) return 0; if (!hcSt) await hcStatus(); if (!hcHeart()) return 0;
  const now = Date.now(); let n = 0;
  for (const h of S.history.slice(-40)) {
    const a = new Date(h.date).getTime(), b = a + Math.max(1, +h.duration || 1) * 60000;
    if (h.hr || now - b < 3 * 60000 || now - b > 3 * 864e5 || (hrTried[h.id] && now - hrTried[h.id] < 20 * 60000)) continue;
    hrTried[h.id] = now;
    let r; try { r = await HC().readHeartRate({start: new Date(a).toISOString(), end: new Date(b).toISOString()}); } catch (e) { break; }
    const pts = ((r && r.items) || []).map(x => [Math.round((new Date(x.t).getTime() - a) / 1000), Math.round(+x.bpm)]).filter(x => x[1] > 25 && x[1] < 250).sort((x, y) => x[0] - y[0]);
    const sm = hrSum(pts); if (!sm) continue;
    h.hr = sm; n++;
  }
  if (n) save(); return n;
}
function hrBlock(h) {
  const r = h.hr;
  if (!r) return hcHeart() && Date.now() - new Date(h.date).getTime() < 3 * 864e5 ? `<p class="muted small" style="margin:2px 0 10px">${IC('heart', '❤️', 14)} ${T('Fréquence cardiaque : en attente des données de ta montre (synchro Samsung Health).', 'Heart rate: waiting for your watch data (Samsung Health sync).')}</p>` : '';
  const P = r.pts || [], W = 300, H = 64, t1 = Math.max(1, P.length ? P[P.length - 1][0] : 1), lo = Math.min(r.min, r.avg) - 5, hi = r.max + 5;
  const X = t => (t / t1 * W).toFixed(1), Y = v => (H - (v - lo) / Math.max(1, hi - lo) * H).toFixed(1);
  const d = P.map((p, i) => (i ? 'L' : 'M') + X(p[0]) + ' ' + Y(p[1])).join('');
  return `<div style="background:var(--card2);border-radius:12px;padding:10px 12px;margin:2px 0 10px">
    <div class="row between small"><b style="white-space:nowrap">${IC('heart', '❤️', 15)} ${T('Cardio', 'Heart rate')}</b><span class="muted" style="white-space:nowrap">${T('moy.', 'avg')} <b style="color:var(--text)">${r.avg}</b> · max <b style="color:var(--text)">${r.max}</b> bpm</span></div>
    ${P.length > 2 ? `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" style="width:100%;height:56px;display:block;margin-top:6px"><line x1="0" x2="${W}" y1="${Y(r.avg)}" y2="${Y(r.avg)}" stroke="currentColor" stroke-opacity=".25" stroke-dasharray="4 4" vector-effect="non-scaling-stroke"/><path d="${d}" fill="none" stroke="#ef5a6f" stroke-width="2" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg><div class="row between muted" style="font-size:11px"><span>0 min</span><span>${Math.round(t1 / 60)} min</span></div>` : ''}
  </div>`;
}
function hcBody() {
  const st = hcSt; if (!st) { if (!hcBody.wait) { hcBody.wait = 1; hcStatus().then(() => { hcBody.wait = 0; if (hcSt) render(); }); } return `<p class="muted small">${T(`Vérification de ${HCN()}…`, `Checking ${HCN()}…`)}</p>`; }
  if (!st.available) return `<p class="muted small" style="margin:4px 0 10px">${st.reason === 'update' ? T(`${HCN()} doit être mis à jour pour fonctionner avec Runelift.`, `${HCN()} needs an update to work with Runelift.`) : T(`${HCN()} n'est pas installé sur ce téléphone. Installe « ${HCN()} » depuis le Play Store, puis reviens ici.`, `${HCN()} isn't installed on this phone. Install "${HCN()}" from the Play Store, then come back here.`)}</p><button class="btn block" data-act="hc-settings">${T(`Ouvrir ${HCN()}`, `Open ${HCN()}`)}</button>`;
  const g = st.granted || [], miss = [['workout', T('séances', 'workouts')], ['calories', T('calories', 'calories')], ['weight', T('poids', 'weight')], ['heart', T('fréquence cardiaque', 'heart rate')], ['steps', T('pas (cardio sur tapis)', 'steps (treadmill cardio)')], ['sleep', T('sommeil (récupération)', 'sleep (recovery)')], ['rhr', T('pouls au repos (récupération)', 'resting pulse (recovery)')], ['hrv', T('variabilité cardiaque (récupération)', 'heart rate variability (recovery)')], ['heartw', T('écriture du pouls', 'writing heart rate')], ['tcal', T('calories totales', 'total calories')], ['exr', T('séances de ta montre (Samsung Health, Garmin…)', 'workouts from your watch (Samsung Health, Garmin…)')], ['nut', T('repas (alimentation)', 'meals (nutrition)')]].filter(([k]) => !g.includes(k) && (k !== 'steps' || +st.ver >= 4) && (!['sleep', 'rhr', 'hrv'].includes(k) || +st.ver >= 5) && (k !== 'exr' || +st.ver >= 6) && (k !== 'nut' || (+st.ver >= 7 && S.settings.hcNut))).map(x => x[1]); // « pas » : seulement avec l'APK qui sait les lire
  return `<p class="muted small" style="margin:4px 0 10px">${isIOSApp() ? T('Chaque séance terminée est envoyée à Apple Santé (heure, durée, nom, calories et pouls de ta montre). Ton poids noté dans Santé ou une balance connectée arrive dans tes Mesures, et ton sommeil sert à ta récupération. L’accès se règle dans l’appli Santé : Partage > Apps > Runelift.', 'Each finished workout is sent to Apple Health (time, duration, name, calories and your watch’s heart rate). Your weight logged in Health or a smart scale shows up in your Measurements, and your sleep feeds your recovery. Access is managed in the Health app: Sharing > Apps > Runelift.') : T('Chaque séance terminée est envoyée à Health Connect (heure, durée, nom et calories estimées). Samsung Health et ta Galaxy Watch peuvent la voir. Ton poids noté dans Samsung Health ou une balance connectée arrive dans tes Mesures. La fréquence cardiaque mesurée par ta montre pendant la séance s\'affiche dans ton historique (moyenne, max et graphique). Pour une mesure précise, lance aussi un entraînement « Musculation » sur la montre.', 'Each finished workout is sent to Health Connect (time, duration, name and estimated calories). Samsung Health and your Galaxy Watch can see it. Your weight logged in Samsung Health or a smart scale shows up in your Measurements. The heart rate your watch measures during the workout shows in your history (average, max and chart). For an accurate reading, also start a "Weight training" workout on the watch.')}</p>
    ${hcOn() ? `${miss.length ? `<p class="small" style="color:var(--warn,#e0b341);margin:0 0 8px">${T('Accès manquant : ', 'Missing access: ')}${miss.join(', ')}</p><button class="btn sm block" data-act="hc-on" style="margin-bottom:8px">${T('Autoriser les accès manquants', 'Allow missing access')}</button>` : ''}
      ${+st.ver >= 7 ? `<label class="row" style="gap:10px;margin:0 0 10px;font-size:14px;align-items:flex-start"><input type="checkbox" style="width:auto;margin-top:2px" data-act="hc-nut" ${S.settings.hcNut ? 'checked' : ''}> <span>${T('Envoyer mes repas du journal alimentaire (calories, protéines, glucides, lipides, par repas)', 'Send my food diary meals (calories, protein, carbs, fat, per meal)')}</span></label>` : `<p class="small muted" style="margin:0 0 8px">${T('Mets à jour l’appli Android pour envoyer aussi tes repas.', 'Update the Android app to also send your meals.')}</p>`}
      <div class="grid2"><button class="btn sm" data-act="hc-sync">${T('Envoyer les 30 derniers jours', 'Send the last 30 days')}</button><button class="btn sm" data-act="hc-settings">${T('Gérer les accès', 'Manage access')}</button></div>
      <button class="btn sm danger block" data-act="hc-off" style="margin-top:8px">${T('Désactiver', 'Turn off')}</button>`
    : `<button class="btn primary block" data-act="hc-on">${T(`Activer ${HCN()}`, `Turn on ${HCN()}`)}</button>`}`;
}
