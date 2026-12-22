/* ===== Récupération du matin (comme Whoop) : sommeil, pouls au repos et VFC de Health Connect, plus la charge d'hier ===== */
const recOk = () => hcOn() && !!hcSt && (hcSt.granted || []).some(k => ['sleep', 'rhr', 'hrv'].includes(k));
function dayLoad(k) { let n = 0; S.history.forEach(h => { if (dkey(h.date) !== k) return; h.exercises.forEach(e => work(e.sets).forEach(x => { n += x.u === 'c' ? (+x.r || 0) / 3 : 1; })); }); return n; }
let recBusy = false;
async function recFetch(force) {
  if (!hcOn() || recBusy) return; if (!hcSt) await hcStatus(); if (!recOk()) return;
  const now = new Date(), k = dkey(now); if (now.getHours() < 4) return;
  const R = S.rec = S.rec || {}, x0 = R[k];
  if (!force && x0 && x0.v3 && (x0.sl || Date.now() - x0.t < 2 * 3600e3)) return; // une fois par jour ; si le sommeil n'est pas encore arrivé, on réessaie toutes les 2 h
  recBusy = true;
  try {
    const a = new Date(now); a.setDate(a.getDate() - 1); a.setHours(18, 0, 0, 0);
    const r = await HC().readRecovery({start: a.toISOString(), end: now.toISOString()});
    // Plusieurs applis (ou la même deux fois) peuvent écrire la même nuit : on fusionne les périodes qui se chevauchent au lieu de les additionner, et on garde seulement la nuit principale (pas les siestes)
    const iv = y => [+new Date(y.s), +new Date(y.e)], uni = L => { const o = []; L.filter(z => z[1] > z[0]).sort((p, q) => p[0] - q[0]).forEach(z => { const l = o[o.length - 1]; if (l && z[0] <= l[1]) l[1] = Math.max(l[1], z[1]); else o.push([z[0], z[1]]); }); return o; };
    const len = L => L.reduce((t, z) => t + z[1] - z[0], 0) / 60000, clip = (L, c) => L.map(z => [Math.max(z[0], c[0]), Math.min(z[1], c[1])]).filter(z => z[1] > z[0]);
    const ss = []; (r.sleep || []).filter(y => +new Date(y.e) > +a).sort((p, q) => (iv(q)[1] - iv(q)[0]) - (iv(p)[1] - iv(p)[0])).forEach(y => { const v = iv(y); if (!ss.some(z => { const w = iv(z); return v[0] < w[1] && w[0] < v[1]; })) ss.push(y); }); // une seule source par nuit : la plus longue, ses phases seulement
    const cl = []; uni(ss.map(iv)).forEach(z => { const l = cl[cl.length - 1]; if (l && z[0] - l[l.length - 1][1] < 2 * 3600e3) l.push(z); else cl.push([z]); });
    const main = cl.sort((p, q) => len(q) - len(p))[0] || [], span = main.length ? [main[0][0], main[main.length - 1][1]] : [0, 0];
    const stg = ks => uni(clip(ss.flatMap(y => (y.st || []).filter(z => ks.includes(+z.k)).map(iv)), span));
    const awake = len(stg([1, 3, 7])), sl = Math.max(0, len(main) - awake), deep = len(stg([5])), rem = len(stg([6])), s0 = span[0], e0 = span[1];
    let rhr = (r.rhr || []).length ? +r.rhr[r.rhr.length - 1].bpm : 0, rs = rhr ? 'hc' : '';
    if (!rhr && s0 && (hcSt.granted || []).includes('heart')) { try { // pas de pouls au repos enregistré : le pouls le plus bas de la nuit (10e centile)
      const hr = await HC().readHeartRate({start: new Date(s0).toISOString(), end: new Date(e0).toISOString()}); const v = (hr.items || []).map(z => +z.bpm).filter(z => z > 30).sort((p, q) => p - q);
      if (v.length >= 20) { rhr = v[Math.floor(v.length * .1)]; rs = 'nuit'; } } catch (e) {} }
    const hv = (r.hrv || []).map(z => +z.ms).filter(z => z > 0), hrv = hv.length ? Math.round(hv.reduce((t, z) => t + z, 0) / hv.length) : 0;
    R[k] = {v3: 1, sl: Math.round(sl), deep: Math.round(deep), rem: Math.round(rem), rhr: Math.round(rhr), rs, hrv, t: Date.now()};
    Object.keys(R).sort().slice(0, -40).forEach(z => delete R[z]);
    saveLocal(); if (cur().v === 'train' && !modals.length) render();
  } catch (e) {} finally { recBusy = false; }
}
