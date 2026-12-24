/* ----- Bilan cardio : effort de 0 à 21, courbes (pouls coloré par zone, vitesse, cadence) et image à partager ----- */
const cdNum = n => Math.round(n).toLocaleString(LOC());
const cdEfTxt = ef => ef >= 18 ? T('Très dur', 'All out') : ef >= 14 ? T('Dur', 'Hard') : ef >= 10 ? T('Soutenu', 'Solid') : ef >= 6 ? T('Modéré', 'Moderate') : T('Léger', 'Light');
const cdEfCol = ef => ef >= 18 ? '#ef4444' : ef >= 14 ? '#fb923c' : ef >= 10 ? '#facc15' : ef >= 6 ? '#4ade80' : '#7dd3fc';
/* Distance du bilan en mètres : GPS, sinon montre ou tapis */
const cdDist = tk => tk.m > 20 ? tk.m : tk.dm || 0;
/* Moyenne d'une courbe sans les zéros (arrêts) */
const cdAvg = a => { const v = (a || []).filter(x => x > 0); return v.length ? v.reduce((p, x) => p + x, 0) / v.length : 0; };

/* En-tête : anneau d'effort et durée */
function cdHeadHtml(tk, o) {
  o = o || {}; const ef = tk.ef || 0, du = o.min ? o.min * 60 : tk.du || tk.mv || 0;
  if (!ef && !du) return '';
  const R = 44, L = 2 * Math.PI * R, f = Math.min(1, ef / 21);
  return `<div class="cdk-top">${ef ? `<div class="cdk-ring"><svg viewBox="0 0 110 110" aria-hidden="true"><circle cx="55" cy="55" r="${R}" fill="none" stroke="var(--line)" stroke-width="10"/><circle cx="55" cy="55" r="${R}" fill="none" stroke="${cdEfCol(ef)}" stroke-width="10" stroke-linecap="round" stroke-dasharray="${(L * f).toFixed(1)} ${L.toFixed(1)}" transform="rotate(-90 55 55)"/></svg><b>${DN(ef)}</b><span class="small muted">/ 21</span></div>` : ''}
    <div class="cdk-tx">${ef ? `<div class="small muted">${T('Effort', 'Effort')}</div><div class="cdk-big" style="color:${cdEfCol(ef)}">${cdEfTxt(ef)}</div>` : ''}${du ? `<div class="small muted" style="margin-top:4px">${T('Durée', 'Duration')} <b class="cdk-du">${cdClock(du)}</b>${o.kc ? ` · ${cdNum(o.kc)} kcal` : ''}</div>` : ''}</div></div>`;
}
/* Cases en plus pour le tapis et la marche : distance de la montre, pas, cadence, vitesse */
function cdStepCells(tk, st) {
  const out = [], mi = tk.u === 'mi', U = mi ? 1609.344 : 1000;
  if (!(tk.m > 20) && tk.dm > 0) out.push(st(T('Distance', 'Distance'), (tk.wd || tk.dk ? '' : '≈') + DN(Math.round(tk.dm / U * 100) / 100), (mi ? 'mi' : 'km') + (tk.wd ? ' · ' + T('montre', 'watch') : tk.dk ? ' · ' + T('tapis', 'treadmill') : '')));
  if (tk.st) out.push(st(T('Pas', 'Steps'), cdNum(tk.st), ''));
  if (tk.cd) out.push(st(T('Cadence moy.', 'Avg cadence'), Math.round(cdAvg(tk.cd)), T('pas/min', 'steps/min')));
  if (tk.vs) { const k = mi ? 1.609 : 1, mx = Math.max(...tk.vs) / 10 / k; out.push(st(T('Vitesse max', 'Top speed'), (tk.ve ? '≈' : '') + DN(Math.round(mx * 10) / 10), (mi ? 'mi' : 'km') + '/h')); }
  return out;
}
/* Courbe : a = valeurs, lo/hi = bornes ; stroke = couleur ou dégradé ; rend le SVG et ses étiquettes (texte hors du SVG pour ne pas l'étirer) */
let cdGid = 0;
function cdChart(a, o) {
  if (!a || a.length < 3) return ''; const W = 300, H = 90, n = a.length, lo = o.lo, hi = o.hi > lo ? o.hi : lo + 1;
  const x = i => (i / (n - 1) * W).toFixed(1), y = v => (H - 4 - (Math.max(lo, Math.min(hi, v)) - lo) / (hi - lo) * (H - 12)).toFixed(1);
  const line = a.map((v, i) => `${x(i)},${y(v)}`).join(' '), id = 'cdg' + (++cdGid);
  const grad = o.stops ? `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${H}" y2="0">${o.stops.map(s => `<stop offset="${Math.max(0, Math.min(1, (s[0] - lo) / (hi - lo))).toFixed(3)}" stop-color="${s[1]}"/>`).join('')}</linearGradient>` : '';
  const col = o.stops ? `url(#${id})` : o.color;
  return `<div class="cdk-ch"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><defs>${grad}<linearGradient id="${id}f" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${o.stops ? o.stops[o.stops.length - 1][1] : o.color}" stop-opacity=".28"/><stop offset="1" stop-color="${o.stops ? o.stops[0][1] : o.color}" stop-opacity="0"/></linearGradient></defs>
    <polygon points="0,${H} ${line} ${W},${H}" fill="url(#${id}f)"/><polyline points="${line}" fill="none" stroke="${col}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>
    <span class="cdk-ax t">${o.top}</span><span class="cdk-ax b">${o.bot}</span>${o.du ? `<span class="cdk-ax r">${cdClock(o.du)}</span>` : ''}</div>`;
}
/* Pouls : la couleur de la courbe change avec la zone (même seuils que l'écran en direct) */
const cdZoneStops = mh => CL_ZONES.flatMap((z, i) => { const a = z[2] * mh, b = i < 4 ? CL_ZONES[i + 1][2] * mh : 999; return [[a || 0, z[0]], [b - .01, z[0]]]; });
function cdChartsHtml(tk) {
  let h = ''; const mi = tk.u === 'mi', k = mi ? 1.609 : 1, du = tk.du || 0;
  if (tk.hc && tk.hc.length > 3) { const mh = tk.mh || 190, lo = Math.min(...tk.hc) - 5, hi = Math.max(...tk.hc) + 5;
    h += `<div class="cdk-h">${T('Pouls pendant la séance', 'Heart rate during the session')}</div>` + cdChart(tk.hc, {lo, hi, stops: cdZoneStops(mh), top: `${Math.max(...tk.hc)} bpm`, bot: `${Math.min(...tk.hc)}`, du}); }
  if (tk.vs && tk.vs.length > 3) { const v = tk.vs.map(x => x / 10 / k), hi = Math.max(...v);
    h += `<div class="cdk-h">${T('Vitesse', 'Speed')}${tk.ve ? ` <span class="small muted">${T('(estimée avec tes pas)', '(estimated from your steps)')}</span>` : ''}</div>` + cdChart(v, {lo: 0, hi: hi * 1.08, color: 'var(--accent)', top: `${DN(Math.round(hi * 10) / 10)} ${mi ? 'mi' : 'km'}/h`, bot: '0', du}); }
  if (tk.cd && tk.cd.length > 3) { const hi = Math.max(...tk.cd), lo = Math.max(0, Math.min(...tk.cd.filter(x => x > 0)) - 10);
    h += `<div class="cdk-h">${T('Cadence', 'Cadence')}</div>` + cdChart(tk.cd, {lo, hi: hi + 5, color: '#a78bfa', top: `${hi} ${T('pas/min', 'steps/min')}`, bot: String(lo), du}); }
  return h;
}
/* Bouton Partager sous un bilan ; id = celui d'AH_SRC.cardio */
const cdShareBtn = id => id ? `<button class="btn block cdk-share" data-act="cd-share" data-id="${esc(id)}">${ic('share', 16)} ${T('Partager en image', 'Share as image')}</button>` : '';
const cdLastId = () => { try { const H = S.history, h = H[H.length - 1], L = h.exercises.filter(e => e.sets.some(s => s.u === 'c')); const i = L.findIndex(e => e.sets.some(s => s.tk)); return i < 0 ? '' : h.id + ':' + i; } catch (e) { return ''; } };

/* ---------- Image à partager (1080 × 1350, format des publications) ---------- */
function cdShareCanvas(x) {
  const tk = x.tk || {}, W = 1080, H = 1350, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
  const css = n => { try { return getComputedStyle(document.documentElement).getPropertyValue(n).trim(); } catch (e) { return ''; } };
  const acc = css('--accent') || '#22c55e', F = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif', mi = tk.u === 'mi', U = mi ? 1609.344 : 1000, uk = mi ? 'mi' : 'km';
  const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#141821'); bg.addColorStop(1, '#0b0d12'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
  const txt = (s, X, Y, sz, col, wt, al) => { g.font = `${wt || 600} ${sz}px ${F}`; g.fillStyle = col || '#fff'; g.textAlign = al || 'left'; g.fillText(s, X, Y); };
  txt('RUNELIFT', 72, 110, 34, acc, 800); txt(new Date(x.date).toLocaleDateString(LOC(), {weekday: 'long', day: 'numeric', month: 'long'}), W - 72, 110, 30, '#9aa3b2', 500, 'right');
  txt(String(x.name || '').slice(0, 34), 72, 185, 58, '#fff', 800);
  /* anneau d'effort */
  const ef = tk.ef || 0, cx = 230, cy = 380, R = 130;
  g.lineWidth = 30; g.lineCap = 'round'; g.strokeStyle = 'rgba(255,255,255,.09)'; g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.stroke();
  if (ef) { g.strokeStyle = cdEfCol(ef); g.beginPath(); g.arc(cx, cy, R, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, ef / 21)); g.stroke(); }
  txt(ef ? DN(ef) : '–', cx, cy + 22, 96, '#fff', 800, 'center'); txt(T('EFFORT / 21', 'EFFORT / 21'), cx, cy + 72, 24, '#9aa3b2', 600, 'center');
  if (ef) txt(cdEfTxt(ef), 440, 340, 64, cdEfCol(ef), 800);
  txt(cdClock((x.min || 0) * 60 || tk.du || 0), 440, 430, 54, '#fff', 700); txt(T('durée', 'duration'), 440, 470, 26, '#9aa3b2', 500);
  /* chiffres */
  const cells = [], d = cdDist(tk);
  if (d > 20) cells.push([DN(Math.round(d / U * 100) / 100), uk + (tk.m > 20 || tk.wd || tk.dk ? '' : ' ≈'), T('Distance', 'Distance')]);
  if (tk.st) cells.push([cdNum(tk.st), '', T('Pas', 'Steps')]);
  if (tk.hr) cells.push([String(tk.hr[0]), 'bpm', T('Pouls moyen', 'Avg heart rate')]);
  if (tk.hr) cells.push([String(tk.hr[1]), 'bpm', T('Pouls max', 'Max heart rate')]);
  if (x.kc) cells.push([cdNum(x.kc), 'kcal', T('Calories', 'Calories')]);
  if (tk.vs) cells.push([(tk.ve ? '≈' : '') + DN(Math.round(Math.max(...tk.vs) / 10 / (mi ? 1.609 : 1) * 10) / 10), uk + '/h', T('Vitesse max', 'Top speed')]);
  else if (tk.cd) cells.push([String(Math.round(cdAvg(tk.cd))), T('pas/min', 'steps/min'), T('Cadence', 'Cadence')]);
  cells.slice(0, 6).forEach((c, i) => { const X = 72 + (i % 3) * 320, Y = 590 + Math.floor(i / 3) * 170;
    g.fillStyle = 'rgba(255,255,255,.06)'; if (g.roundRect) { g.beginPath(); g.roundRect(X, Y, 296, 146, 26); g.fill(); } else g.fillRect(X, Y, 296, 146);
    txt(c[2], X + 26, Y + 44, 25, '#9aa3b2', 600); g.font = `800 52px ${F}`; const w = g.measureText(c[0]).width; txt(c[0], X + 26, Y + 112, 52, '#fff', 800); txt(c[1], X + 34 + w, Y + 112, 26, '#9aa3b2', 600); });
  /* courbe : pouls coloré par zone, sinon vitesse */
  const a = tk.hc && tk.hc.length > 3 ? tk.hc : tk.vs && tk.vs.length > 3 ? tk.vs : null, top = 980, ch = 230, X0 = 72, CW = W - 144;
  if (a) { const isHr = a === tk.hc, lo = isHr ? Math.min(...a) - 5 : 0, hi = Math.max(...a) * (isHr ? 1 : 1.08) + (isHr ? 5 : 0), Y = v => top + ch - (v - lo) / (hi - lo) * ch, Xp = i => X0 + i / (a.length - 1) * CW;
    txt(isHr ? T('Pouls', 'Heart rate') : T('Vitesse', 'Speed'), X0, top - 24, 28, '#fff', 700);
    let stroke = acc; if (isHr) { const mh = tk.mh || 190, gr = g.createLinearGradient(0, top + ch, 0, top); cdZoneStops(mh).forEach(s => gr.addColorStop(Math.max(0, Math.min(1, (s[0] - lo) / (hi - lo))), s[1])); stroke = gr; }
    g.beginPath(); a.forEach((v, i) => i ? g.lineTo(Xp(i), Y(v)) : g.moveTo(Xp(i), Y(v))); g.lineTo(X0 + CW, top + ch); g.lineTo(X0, top + ch); g.closePath();
    const fl = g.createLinearGradient(0, top, 0, top + ch); fl.addColorStop(0, 'rgba(255,255,255,.16)'); fl.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = fl; g.fill();
    g.beginPath(); a.forEach((v, i) => i ? g.lineTo(Xp(i), Y(v)) : g.moveTo(Xp(i), Y(v))); g.lineWidth = 6; g.lineJoin = 'round'; g.strokeStyle = stroke; g.stroke(); }
  /* zones */
  if (tk.z && tk.z.some(v => v > 0)) { const tot = tk.z.reduce((p, v) => p + v, 0); let X = X0; tk.z.forEach((v, i) => { if (!v) return; const w = v / tot * CW; g.fillStyle = CL_ZONES[i][0]; g.fillRect(X, 1250, Math.max(2, w - 4), 22); X += w; }); }
  txt(T('Fait avec Runelift', 'Made with Runelift'), W / 2, 1320, 24, '#5b6474', 600, 'center');
  return cv;
}
async function cdShare(id) {
  const x = AH_SRC.cardio().find(y => y.id === id); if (!x || !x.tk) return;
  try { const cv = cdShareCanvas(x), b = await new Promise(ok => cv.toBlob(ok, 'image/png')); if (!b) throw new Error('blob');
    const r = await shareOut(new File([b], 'runelift-cardio-' + String(x.date).slice(0, 10) + '.png', {type: 'image/png'}), x.name); if (r === 'dl') toast(T('Image enregistrée', 'Image saved')); }
  catch (e) { toast(T('Partage impossible', 'Could not share')); }
}
