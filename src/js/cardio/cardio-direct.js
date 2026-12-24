/* ===================== Cardio en direct : chrono, pouls et zone (montre), distance GPS, calories ===================== */
const CL_NAMES = {walk: ['Tapis roulant (marche)', 'Marche extérieure'], run: ['Tapis roulant (course)', 'Course'], bike: ['Vélo stationnaire', 'Vélo extérieur'], ell: ['Elliptique'], stair: ['Escaliers (StairMaster)'], row: ['Rameur'], rope: ['Corde à sauter']};
const CL_ZONES = [['#7dd3fc', 'Z1', 0, 'Très léger', 'Very light'], ['#4ade80', 'Z2', .6, 'Endurance', 'Endurance'], ['#facc15', 'Z3', .7, 'Tempo', 'Tempo'], ['#fb923c', 'Z4', .8, 'Seuil', 'Threshold'], ['#ef4444', 'Z5', .9, 'Maximal', 'Maximum']];
const CL_GPSK = ['walk', 'run', 'bike'];
const clStepsOn = c => !!c && !c.gps && ['walk', 'run'].includes(c.k);
let clTi = null, clW = null, clLast = null, clGpsOn = true, clK = 'run';
const clMaxHr = () => { const a = ME().age; return a ? 220 - a : 190; };
const clMs = () => { const a = S.active, c = a && a.cl; return c ? Math.max(0, (c.pat || Date.now()) - c.t0 - (c.pms || 0)) : 0; };
/* Vitesse mesurée par la montre (m/s), si elle a parlé depuis moins de 8 s ; sinon null */
const clWv = c => c && c.wvT && Date.now() - c.wvT < 8000 && c.wv >= 0 ? c.wv : null;
/* Cadence (pas par minute) sur les 20 à 25 dernières secondes, d'après les pas de la montre */
function clCad(c) {
  if (!c || !(c.steps > 0)) return 0; const now = Date.now(), Q = c.cq = (c.cq || []).filter(x => now - x[0] < 30000);
  if (!Q.length || Q[Q.length - 1][1] !== c.steps) Q.push([now, c.steps]); const a = Q.find(x => now - x[0] <= 25000) || Q[0], dt = (now - a[0]) / 60000;
  return dt > .12 ? Math.round((c.steps - a[1]) / dt) : 0;
}
const clKm = () => { const c = S.active && S.active.cl; return c ? (c.m || 0) / 1000 / (kmU() === 'mi' ? 1.609 : 1) : 0; };
function clZone(b) { const f = b / clMaxHr(); let z = CL_ZONES[0]; CL_ZONES.forEach(x => { if (f >= x[2]) z = x; }); return z; }
function clHav(a, b) { const R = 6371000, r = Math.PI / 180, dLa = (b.lat - a.lat) * r, dLo = (b.lon - a.lon) * r, h = Math.sin(dLa / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLo / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); }
/* 12.249.0 : tracé de la séance (règles dans cardio-track.js). clTr vit pendant la séance (copie dans localStorage rl-cltr pour survivre à un rechargement) ;
   à la fin, seul son résumé part avec la séance (set.tk). Appli Android : le GPS vient du service RLGps (branche android), qui continue écran éteint
   et garde les positions ; la page vient les chercher (clPull). Ailleurs, ou avec un vieil APK : GPS du navigateur, écran allumé. */
let clTr = null, clRecTi = null, clNat = 0, clNoNat = false, clPulling = false, clKeepN = 0;
const CL_TRK = 'rl-cltr';
function GPSN() { try { return !clNoNat && isNative() && window.Capacitor && Capacitor.Plugins && Capacitor.Plugins.RLGps || null; } catch (e) { return null; } }
function clTrGet() {
  const a = S.active, c = a && a.cl; if (!c) return null; if (clTr && clTr.id === a.start) return clTr;
  let t = null; try { const o = JSON.parse(localStorage.getItem(CL_TRK) || 'null'); if (o && o.id === a.start && Array.isArray(o.p) && Array.isArray(o.h)) t = o; } catch (e) {}
  if (!t) { t = CardioTrack.make(c.k); t.id = a.start; } else CardioTrack.cut(t); /* après un rechargement : nouveau morceau */
  return (clTr = t);
}
function clTrKeep() { try { if (clTr) localStorage.setItem(CL_TRK, JSON.stringify(clTr)); } catch (e) {} }
function clTrDrop() { clTr = null; try { localStorage.removeItem(CL_TRK); } catch (e) {} }
function clPoint(lat, lon, tms, acc, alt) {
  const a = S.active, c = a && a.cl; if (!c || !c.gps) return; c.gpsOk = 1;
  if (tms < c.t0 || (c.pat && tms >= c.pat) || (c.pz || []).some(z => tms >= z[0] && tms <= z[1])) return; /* pendant une pause : rien */
  const d = CardioTrack.add(clTrGet(), lat, lon, (tms - c.t0) / 1000, acc, alt); if (d) c.m = (c.m || 0) + d;
}
function clGpsWeb() {
  const c = S.active && S.active.cl; if (!c || !c.gps || clW != null || !navigator.geolocation) return;
  try { clW = navigator.geolocation.watchPosition(pos => { const q = pos.coords; clPoint(q.latitude, q.longitude, pos.timestamp, q.accuracy, q.altitude); },
    () => { const cc = S.active && S.active.cl; if (cc) cc.gpsErr = 1; }, {enableHighAccuracy: true, maximumAge: 2000, timeout: 25000}); } catch (e) {}
}
function clGps() {
  const c = S.active && S.active.cl; if (!c) return; if (!clRecTi) clRecTi = setInterval(clRec, 2000); if (!c.gps) return;
  const N = GPSN(); if (!N) { clGpsWeb(); return; } if (clNat) return; clNat = 1;
  N.start({keep: !!c.gn}).then(r => { if (!r || !r.ok) throw new Error((r && r.err) || 'no'); clNat = 2; const cc = S.active && S.active.cl; if (cc) { cc.gn = 1; cc.gpsErr = 0; } clPull(); })
    .catch(e => { clNat = 0; if (/perm/.test(String((e && e.message) || e))) { const cc = S.active && S.active.cl; if (cc) cc.gpsErr = 1; return; } clNoNat = true; clGpsWeb(); });
}
function clPull() {
  const N = GPSN(), c = S.active && S.active.cl; if (!N || clNat !== 2 || !c || !c.gps || clPulling) return Promise.resolve(); clPulling = true;
  return N.pull({from: c.gi || 0}).then(r => { clPulling = false; const cc = S.active && S.active.cl; if (!cc || !r) return; (r.pts || []).forEach(p => clPoint(p[0], p[1], p[2], p[3], p[4])); cc.gi = r.n || 0; if (r.on === false) clNat = 0; }).catch(() => { clPulling = false; });
}
/* toutes les 2 s, écran Cardio ouvert ou non : pouls de la montre, positions du service Android, copie du tracé */
function clRec() {
  const a = S.active, c = a && a.cl; if (!c) { clearInterval(clRecTi); clRecTi = null; return; }
  const tr = clTrGet(); if (!c.pat && wearBpm && Date.now() - wearBpmT < 20000) CardioTrack.hr(tr, (Date.now() - c.t0) / 1000, wearBpm);
  if (!c.pat && clStepsOn(c) && c.steps > 0) CardioTrack.steps(tr, (Date.now() - c.t0) / 1000, c.steps, clWv(c)); /* pas et vitesse de la montre : courbes du bilan */
  if (c.gps && !c.gpsErr && !clNat && clW == null) clGps(); clPull(); if (!(++clKeepN % 10)) clTrKeep();
}
function clFlush() { return Promise.race([clPull() || Promise.resolve(), new Promise(ok => setTimeout(ok, 1500))]); }
setTimeout(() => { try { if (S.active && S.active.cl) clGps(); } catch (e) {} }, 1500); /* séance en cours au démarrage : le tracé reprend sans attendre l'écran Cardio */
