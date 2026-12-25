/* ===================== Health Connect (appli Android seulement) ===================== */
/* iPhone (25 déc. 2026) : la coquille iOS donne le même module RLHealth, branché sur Apple Santé ; seul le nom affiché change */
function isIOSApp() { try { return isNative() && Capacitor.getPlatform() === 'ios'; } catch (e) { return false; } }
const HCN = () => isIOSApp() ? T('Apple Santé', 'Apple Health') : 'Health Connect';
function HC() { try { return isNative() && window.Capacitor && Capacitor.Plugins && Capacitor.Plugins.RLHealth || null; } catch (e) { return null; } }
function hcOn() { return !!(HC() && S.settings.hc); }
var hcSt = null, hcBusy = false;
let hcP = null;
/* Une seule vérification à la fois : pendant qu'elle tourne, tout le monde attend la même réponse (avant : réponse vide tout de suite → les Réglages se redessinaient sans fin) */
function hcStatus() { if (!HC()) return Promise.resolve(hcSt); if (hcP) return hcP; hcBusy = true; hcP = HC().status().then(r => { hcSt = r; }, () => { hcSt = {available: false, reason: 'missing', granted: []}; }).then(() => { hcBusy = false; hcP = null; return hcSt; }); return hcP; }
function hcKcal(h) { const kc = h.exercises.every(isCardio) ? h.exercises.reduce((t, e) => t + e.sets.reduce((u, s) => u + (+s.kc || 0), 0), 0) : 0; return kc > 0 ? Math.round(kc) : Math.round(5 * bodyKg() * Math.max(1, +h.duration || 1) / 60); }
function hcSave(h) { const a = new Date(h.date), b = new Date(a.getTime() + Math.max(1, +h.duration || 1) * 60000); return HC().saveWorkout({id: String(h.id), start: a.toISOString(), end: b.toISOString(), title: h.routineName || 'Runelift', kcal: hcKcal(h), bpm: (h.hr && h.hr.pts) || []}); }
/* 12.169.0 : repas du journal alimentaire → Health Connect (Samsung Health, Google Fit…). Option S.settings.hcNut (sur l'appareil),
   accès « nut » (WRITE_NUTRITION, APK ver 7). Un enregistrement par repas et par jour, remplacé quand le repas change ; un repas vidé est effacé.
   S.hcNs = {jour: [repas envoyés]} (14 derniers jours, sur l'appareil seulement). Jours planifiés d'avance : rien tant qu'ils ne sont pas arrivés. */
const HC_MT = [[8, 1], [12, 2], [18, 3], [15, 4]], hcNutQ = new Set(); let hcNutT = 0;
const hcNutOn = () => !!(hcOn() && S.settings.hcNut && hcSt && (hcSt.granted || []).includes('nut') && typeof HC().saveNutrition === 'function');
function hcNutQueue(d) { if (!S.settings.hcNut || !HC() || !d || d > dkey(new Date())) return; hcNutQ.add(d); clearTimeout(hcNutT); hcNutT = setTimeout(hcNutFlush, 4000); }
async function hcNutFlush() {
  if (!hcSt) await hcStatus(); if (!hcNutOn()) { hcNutQ.clear(); return; }
  const sent = S.hcNs = S.hcNs || {}, meals = [], del = [], ds = [...hcNutQ]; hcNutQ.clear();
  ds.forEach(d => { const L = fdDay(d), ms = [...new Set(L.map(e => +e.m || 0))], was = sent[d] || [];
    ms.forEach(m => { const t = fdSum(L.filter(e => (+e.m || 0) === m)), [h, mt] = HC_MT[m] || [20, 4], a = new Date(d + 'T00:00:00'); a.setHours(h, 0, 0, 0); const nm = FDM()[m];
      meals.push({key: d + '-' + m, start: a.toISOString(), end: new Date(a.getTime() + 30 * 60000).toISOString(), mt, name: nm ? T(nm[0], nm[1]) : 'Runelift', kcal: Math.round(t.k), p: r1(t.p), c: r1(t.c), f: r1(t.f), ...(t.fin ? {fi: r1(t.fi)} : {}), ...(t.sun ? {su: r1(t.su)} : {}), ...(t.nan ? {na: Math.round(t.na)} : {})}); });
    was.filter(m => !ms.includes(m)).forEach(m => del.push(d + '-' + m)); sent[d] = ms; if (!ms.length) delete sent[d]; });
  if (!meals.length && !del.length) return;
  try { await HC().saveNutrition({meals, del, v: Date.now()}); const lim = dkey(new Date(Date.now() - 14 * 864e5)); Object.keys(sent).forEach(d => { if (d < lim) delete sent[d]; }); saveLocal(); }
  catch (e) { ds.forEach(d => hcNutQ.add(d)); console.warn('hc nut', e); }
}
/* Rattrapage une fois par jour : les 7 derniers jours */
function hcNutCatch() { if (!S.settings.hcNut || !HC()) return; const k = dkey(new Date()); if (S.hcNsDay === k) return; S.hcNsDay = k; for (let i = 0; i < 7; i++) hcNutQueue(dkey(new Date(Date.now() - i * 864e5))); }
setTimeout(() => { try { hcNutCatch(); } catch (e) {} }, 9000);
/* une séance venue de Health Connect (src 'hc') n'y est jamais renvoyée : elle apparaîtrait deux fois dans Samsung Health */
function hcPush(h) { if (!hcOn() || !h || h.src === 'hc') return; hcSave(h).then(() => { h.hcOk = 1; S.settings.hcLast = new Date().toISOString(); saveLocal(); }, e => console.warn('hc', e)); }
/* Rattrapage : à chaque ouverture, les séances des 14 derniers jours pas encore arrivées dans Health Connect y sont envoyées
   (l'envoi au moment de « Terminer » peut rater). Avec la nouvelle appli (ver 2), les séances récentes sont renvoyées une fois comme « musculation ». */
async function hcCatchUp() {
  try {
    if (!hcOn() || S.active) return; if (!hcSt) await hcStatus(); if (!hcSt || !hcSt.available) return;
    const retype = (hcSt.ver || 0) >= 3 && S.settings.hcType !== 3, lim = Date.now() - (retype ? 30 : 14) * 864e5; let n = 0;
    for (const h of S.history.filter(x => x.src !== 'hc' && new Date(x.date).getTime() > lim && (retype || !x.hcOk))) {
      try { await hcSave(h); h.hcOk = 1; n++; } catch (e) { if (/no_permission|unavailable/.test(String(e && e.message || e))) return; }
    }
    if (retype) S.settings.hcType = 3; if (n || retype) { S.settings.hcLast = new Date().toISOString(); saveLocal(); }
  } catch (e) {}
}
setTimeout(hcCatchUp, 9000);
/* Les gros calculs (médailles, niveau, classe) sont préparés pendant que l'appli ne fait rien, pour que le premier changement d'onglet soit immédiat */
setTimeout(() => { const go = () => { try { medalsEarned(); } catch (e) {} }; window.requestIdleCallback ? requestIdleCallback(go, {timeout: 3000}) : go(); }, 1200);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') setTimeout(hcCatchUp, 4000); });
async function hcSyncAll() { if (!hcOn()) return 0; const lim = Date.now() - 30 * 864e5; let n = 0; for (const h of S.history.filter(x => x.src !== 'hc' && new Date(x.date).getTime() > lim)) { try { await hcSave(h); h.hcOk = 1; n++; } catch (e) { if (/no_permission|unavailable/.test(String(e && e.message || e))) break; } } return n; }
async function hcWeights() {
  if (!hcOn()) return 0; let r; try { r = await HC().readWeight({days: 60}); } catch (e) { return 0; }
  let n = 0;
  for (const it of (r && r.items) || []) {
    const kg = +it.kg; if (!(kg > 0)) continue;
    const d = dkey(new Date(it.t)), v = U() === 'kg' ? Math.round(kg * 10) / 10 : Math.round(kg * 2.20462 * 10) / 10;
    let e = S.body.find(x => x.d === d); if (e && e.w != null) continue;
    if (!e) { e = {id: uid(), d, w: null, m: {}}; S.body.push(e); } e.w = v; n++;
  }
  S.settings.hcW = Date.now(); if (n) save(); else saveLocal(); return n;
}
function hrSum(pts) {
  pts = (pts || []).filter(x => x[1] > 25 && x[1] < 250).sort((x, y) => x[0] - y[0]); if (pts.length < 3) return null;
  const v = pts.map(x => x[1]), st = Math.ceil(pts.length / 120);
  return {avg: Math.round(v.reduce((p, c) => p + c, 0) / v.length), max: Math.max(...v), min: Math.min(...v), pts: pts.filter((x, i) => i % st === 0 || i === pts.length - 1)};
}
