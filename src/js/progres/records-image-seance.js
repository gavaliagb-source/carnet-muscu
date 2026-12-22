/* ----- Records d'une séance ----- */
/* Nombre de records par séance, calculé en un seul passage (bien plus rapide que sessPRs pour toute l'année) */
let prcMemo = null;
function prCounts() {
  const k = S.history.length + '|' + (S.history.length && S.history[S.history.length - 1].id); if (prcMemo && prcMemo.k === k) return prcMemo.v;
  const best = {}, out = new Map();
  S.history.slice().sort((a, b) => a.date.localeCompare(b.date)).forEach(h => { let n = 0; const upd = [];
    sessionExercises(h.exercises).forEach(e => { const ws = work(e.sets).filter(s => s.u !== 's'); if (!ws.length) return; const k2 = exerciseKey(e.name), c = prScore(ws, +new Date(h.date));
      if (best[k2] && prBeat(c, best[k2])) n++; upd.push([k2, c]); });
    upd.forEach(([k2, c]) => { best[k2] = prMerge(best[k2], c); }); if (n) out.set(h.id, n); });
  prcMemo = {k, v: out}; return out;
}
/* Score d'un exercice pour les records : 1RM estimé pour les séries avec charge, nombre de reps pour le poids du corps (tractions, dips…) */
const REP_PR_DAYS = 90; // un record de reps à la même charge compte si tu as fait cette charge dans les 3 derniers mois
function prScore(ws, t = Date.now()) {
  ws = ws.filter(s => s.u !== 's' && s.u !== 'c');
  const wt = ws.filter(s => +s.w > 0), bw = ws.filter(s => !(+s.w > 0));
  const wr = {}; wt.forEach(s => { const k = String(+s.w); wr[k] = {r: Math.max(wr[k] ? wr[k].r : 0, +s.r || 0), t}; }); // meilleur nombre de reps à chaque charge (+ date)
  const vol = {v: wt.reduce((a, s) => a + (+s.w) * (+s.r || 0), 0), b: bw.reduce((a, s) => a + (+s.r || 0), 0), n: ws.length, t}; // volume total de la séance
  return {v: wt.length ? Math.max(...wt.map(s => e1rm(s.w, s.r))) : 0, b: bw.length ? Math.max(...bw.map(s => +s.r || 0)) : 0, wr, vol};
}
/* Record de volume : plus de poids × reps au total que ton meilleur des 3 derniers mois, en comparant seulement aux séances avec AU MOINS autant de séries (ajouter des séries ne suffit pas) */
const volBest = (prev, c) => { const l = ((prev && prev.vh) || []).filter(e => e.t <= c.t && c.t - e.t <= REP_PR_DAYS * 864e5 && e.n >= c.n && (c.v > 0 ? e.v > 0 : e.b > 0)); return l.length ? Math.max(...l.map(e => c.v > 0 ? e.v : e.b)) : null; };
const volPr = (cur, prev) => { const c = cur.vol; if (!c || c.n < 2 || !(c.v > 0 || c.b > 0)) return false; const m = volBest(prev, c); return m != null && (c.v > 0 ? c.v : c.b) > m + 1e-9; };
/* Record si : meilleur 1RM estimé, OU plus de reps au poids du corps, OU plus de reps qu'avant à la même charge (ex. 30 lb × 11 après 30 lb × 10) */
/* Meilleur nombre de reps à une charge, seulement parmi les séances des 3 derniers mois (null si pas fait à ce poids récemment) */
const bestAtW = (prev, k, t) => { const l = ((prev && prev.wr && prev.wr[k]) || []).filter(e => e.t <= t && t - e.t <= REP_PR_DAYS * 864e5); return l.length ? Math.max(...l.map(e => e.r)) : null; };
const repPrAt = (cur, prev) => Object.keys(cur.wr || {}).find(k => { const b = bestAtW(prev, k, cur.wr[k].t); return b != null && cur.wr[k].r > b; });
const prBeat = (cur, prev) => (cur.v > 0 && prev.v > 0 && cur.v > prev.v + 1e-9) || (cur.b > 0 && prev.b > 0 && cur.b > prev.b) || repPrAt(cur, prev) != null || volPr(cur, prev);
const prMerge = (o, c) => { o = o || {v: 0, b: 0, wr: {}}; const wr = {...o.wr}; Object.keys(c.wr || {}).forEach(k => { wr[k] = (wr[k] || []).concat([{r: c.wr[k].r, t: c.wr[k].t}]); }); return {v: Math.max(o.v, c.v), b: Math.max(o.b, c.b), vh: (o.vh || []).concat(c.vol ? [c.vol] : []), wr}; };
function sessPRs(h) {
  const prs = [], old = S.history.filter(x => x.date < h.date); /* 12.248.0 : calculé une fois par séance, plus une fois par exercice */
  sessionExercises(h.exercises).forEach(e => {
    const ws = work(e.sets).filter(s => s.u !== 's'); if (!ws.length) return;
    const ek = exerciseKey(e.name), same = old.map(x => [x, x.exercises.filter(y => exerciseKey(y.name) === ek)]).filter(p => p[1].length);
    const prev = same.flatMap(p => p[1].flatMap(y => work(y.sets))).filter(s => s.u !== 's');
    if (!prev.length) return;
    const cur = prScore(ws, +new Date(h.date)); let pv = null;
    same.forEach(([x, L]) => L.forEach(y => { const w2 = work(y.sets).filter(s => s.u !== 's'); if (w2.length) pv = prMerge(pv, prScore(w2, +new Date(x.date))); }));
    if (pv && prBeat(cur, pv)) { const rk = repPrAt(cur, pv);
      const isBw = cur.b > 0 && pv.b > 0 && cur.b > pv.b;
      if (!(cur.v > pv.v && cur.v > 0) && rk == null && !isBw) { prs.push({name: e.name, set: `${T('volume', 'volume')} ${Math.round(cur.vol.v > 0 ? cur.vol.v : cur.vol.b)}${cur.vol.v > 0 ? ' ' + U() : ' reps'} (${cur.vol.n} ${T('séries', 'sets')})`}); return; }
      const b = cur.v > pv.v && cur.v > 0 ? ws.reduce((m, s) => e1rm(s.w, s.r) > e1rm(m.w, m.r) ? s : m) : rk != null ? {w: rk, r: cur.wr[rk].r} : ws.reduce((m, s) => (+s.r || 0) > (+m.r || 0) && !(+s.w > 0) ? s : m);
      prs.push({name: e.name, set: +b.w > 0 ? `${DN(b.w)}×${b.r}` : `${b.r} reps`}); }
  });
  return prs;
}

/* ----- Image de séance ----- */
function cssv(n, d) { return getComputedStyle(document.documentElement).getPropertyValue(n).trim() || d; }
async function shareImage(hid) { // format story (1080×1920) : ta carte de héros en haut, la séance en dessous
  const h = S.history.find(x => x.id === hid); if (!h) return;
  const W = 1080, H = 1920, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  const bg = '#0d1018', card = '#171b26', txt = '#f4f6fb', mut = '#9aa3b5', acc = cssv('--accent', '#c6f135');
  const F = (w, sz) => `${w} ${sz}px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`;
  const img = src => new Promise(r => { if (!src) return r(null); const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = src; });
  const rr = (x, y, w, hh, r) => { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, hh, r) : g.rect(x, y, w, hh); };
  const fit = (t, max) => { let s0 = String(t); while (s0.length > 1 && g.measureText(s0).width > max) s0 = s0.slice(0, -2) + '…'; return s0; };
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  // Bannière (ta bannière équipée si c'est une image, sinon un dégradé)
  const hu = GAME() ? hunter() : null, bn = GAME() ? myCos('banner') : '', art = bn && typeof BN_ART === 'object' && BN_ART[bn] ? 'ban/bn-' + bn + '.webp' : '';
  const bi = await img(art), TOP = 700;
  if (bi) { const sc = Math.max(W / bi.width, TOP / bi.height), dw = bi.width * sc, dh = bi.height * sc; g.drawImage(bi, (W - dw) / 2, (TOP - dh) * .6, dw, dh); }
  else { const gr = g.createLinearGradient(0, 0, W, TOP); gr.addColorStop(0, '#1d2540'); gr.addColorStop(1, '#0d1018'); g.fillStyle = gr; g.fillRect(0, 0, W, TOP); }
  const fade = g.createLinearGradient(0, TOP * .35, 0, TOP); fade.addColorStop(0, 'rgba(13,16,24,0)'); fade.addColorStop(1, bg); g.fillStyle = fade; g.fillRect(0, 0, W, TOP);
  // Avatar, nom, niveau, classe
  const nm = (S.settings.name || '').trim().split(' ')[0].slice(0, 18) || T('Aventurier', 'Adventurer'), col = hu ? hu.col : acc, ax = 170, ay = 500, ar = 105;
  const av = await img(S.settings.avatar || '');
  g.save(); g.beginPath(); g.arc(ax, ay, ar, 0, Math.PI * 2); g.closePath(); g.fillStyle = card; g.fill(); g.clip();
  if (av) { const sc = Math.max(ar * 2 / av.width, ar * 2 / av.height); g.drawImage(av, ax - av.width * sc / 2, ay - av.height * sc / 2, av.width * sc, av.height * sc); }
  else { g.fillStyle = txt; g.font = F(800, 110); g.textAlign = 'center'; g.fillText(nm[0].toUpperCase(), ax, ay + 40); g.textAlign = 'left'; }
  g.restore(); g.lineWidth = 10; g.strokeStyle = col; g.beginPath(); g.arc(ax, ay, ar + 4, 0, Math.PI * 2); g.stroke();
  g.fillStyle = txt; g.font = F(800, 72); g.fillText(fit(nm, 640), 320, 485);
  if (hu) { g.fillStyle = col; g.font = F(700, 38); g.fillText(fit(T(`Niv. ${hu.lvl} · ${hu.title}`, `Lv. ${hu.lvl} · ${hu.title}`) + (clsCur() ? ' · ' + pclName(clsCur()) : ''), 680), 320, 543); }
  // La séance
  g.fillStyle = txt; g.font = F(800, 64); g.fillText(fit(h.routineName || T('Séance', 'Workout'), W - 140), 70, 770);
  g.fillStyle = mut; g.font = F(500, 34); g.fillText(new Date(h.date).toLocaleDateString(LOC(), {weekday: 'long', day: 'numeric', month: 'long'}), 70, 822);
  const prs = sessPRs(h), nS = h.exercises.reduce((n, e) => n + work(e.sets).length, 0);
  const tiles = [[T('Durée', 'Duration'), hm(h.duration)], [T('Volume', 'Volume'), Math.round(sessVol(h)).toLocaleString(LOC()) + ' ' + U()], [T('Séries', 'Sets'), nS], [T('Records', 'Records'), prs.length]];
  tiles.forEach(([l, v], i) => { const x = 70 + (i % 2) * 480, y = 862 + Math.floor(i / 2) * 166;
    g.fillStyle = card; rr(x, y, 460, 150, 28); g.fill(); if (i === 3 && prs.length) { g.strokeStyle = acc; g.lineWidth = 4; rr(x, y, 460, 150, 28); g.stroke(); }
    g.fillStyle = mut; g.font = F(500, 30); g.fillText(l, x + 34, y + 52); g.fillStyle = i === 3 && prs.length ? acc : txt; g.font = F(800, 56); g.fillText(String(v), x + 34, y + 120); });
  let y = 1250; const exs = h.exercises.slice(0, 5);
  exs.forEach(e => { const ws = work(e.sets), b = ws.filter(x => x.u !== 's').reduce((m, x) => !m || e1rm(x.w, x.r) > e1rm(m.w, m.r) ? x : m, null), isPR = prs.some(q => exerciseKey(q.name) === exerciseKey(e.name));
    const det = `${ws.length} × ` + (b ? `${b.w === '' || b.w == null || +b.w === 0 ? BWL() : b.w + ' ' + U()} × ${b.r}` : ws[0] ? fmtSec(ws[0].r) : '');
    g.font = F(500, 32); const dw = g.measureText(det).width; g.fillStyle = mut; g.textAlign = 'right'; g.fillText(det, W - 70, y); g.textAlign = 'left';
    let x0 = 70; if (isPR) { g.font = F(800, 22); const tw = g.measureText('RECORD').width + 24; g.fillStyle = acc; rr(x0, y - 28, tw, 36, 18); g.fill(); g.fillStyle = '#10130a'; g.fillText('RECORD', x0 + 12, y - 2); x0 += tw + 14; }
    g.fillStyle = txt; g.font = F(700, 36); g.fillText(fit(e.name, W - 70 - dw - 30 - x0), x0, y); y += 60; });
  if (h.exercises.length > exs.length) { g.fillStyle = mut; g.font = F(500, 30); g.fillText(T(`+ ${h.exercises.length - exs.length} autres exercices`, `+ ${h.exercises.length - exs.length} more exercises`), 70, y); }
  // Arme équipée
  try { const e = GAME() && eqCur(); if (e) { const l = e.fl || 0; g.fillStyle = card; rr(70, 1580, W - 140, 110, 26); g.fill(); g.fillStyle = mut; g.font = F(500, 28); g.fillText(T('Arme équipée', 'Equipped weapon'), 104, 1624);
    g.fillStyle = txt; g.font = F(800, 36); g.fillText(fit(`${wpTypeName(e)} · ${e.name}${l ? ' +' + l : ''}`, W - 220), 104, 1670); } } catch (e) {}
  // Pied
  g.fillStyle = '#2a2f3d'; g.fillRect(70, 1735, W - 140, 2);
  g.fillStyle = acc; g.font = F(800, 50); try { g.letterSpacing = '6px'; } catch (e) {} g.fillText('RUNELIFT', 70, 1815); try { g.letterSpacing = '0px'; } catch (e) {}
  g.fillStyle = mut; g.font = F(500, 28); g.fillText(T('Ton entraînement devient une aventure', 'Turn your workouts into an adventure'), 70, 1860);
  const blob = await new Promise(r => c.toBlob(r, 'image/png'));
  const r = await shareOut(new File([blob], 'seance-' + dkey(h.date) + '.png', {type: 'image/png'})); if (r === 'dl') toast(T('Image téléchargée', 'Image downloaded'));
}

