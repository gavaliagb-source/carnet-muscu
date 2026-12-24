/* ----- Récupération musculaire ----- */
const EXP_ORD = ['beg', 'int', 'adv'];
const EXP_REQ = {int: {n: 36, mo: 3}, adv: {n: 150, mo: 12}}; // séances et mois d'entraînement pour passer au niveau suivant
function recovery() {
  const now = Date.now(), f = {}, last = {}, heads = {};
  S.history.forEach(h => {
    const hrs = (now - new Date(h.date)) / 36e5 - (+h.duration || 0) / 60; if (hrs > 100 || hrs < -1) return;
    h.exercises.forEach(e => {
      const n = work(e.sets).length, L = libEntry(e.name); if (!n || !L) return;
      const xr = expRecov(), add = (m, k) => { const rt = (['pectorals', 'lats', 'upper back', 'quads', 'hamstrings', 'glutes', 'spine'].includes(m) ? 72 : 48) * xr;
        f[m] = (f[m] || 0) + Math.min(1, n * k / 6) * Math.max(0, 1 - Math.max(0, hrs) / rt); if (!last[m] || hrs < last[m]) last[m] = Math.max(0, hrs); };
      L.p.forEach(m => add(m, 1)); L.s.forEach(m => add(m, 0.5));
      const dk = L.p.includes('delts') ? 1 : L.s.includes('delts') ? 0.5 : 0;
      if (dk) { const rt = 48 * xr, v = Math.min(1, n * dk / 6) * Math.max(0, 1 - Math.max(0, hrs) / rt); deltHeads(e.name, L).forEach(hd => heads[hd] = (heads[hd] || 0) + v); }
    });
  });
  Object.keys(f).forEach(m => f[m] = Math.min(1, f[m])); Object.keys(heads).forEach(m => heads[m] = Math.min(1, heads[m]));
  if ('delts' in f && Object.keys(heads).length) f.delts = Math.max(...Object.values(heads)); /* 12.149.1 : le groupe = sa partie la plus fatiguée */
  return {f, last, heads};
}
/* 10.5.27 : l'épaule a trois faisceaux. Des élévations latérales hier ne fatiguent pas l'arrière d'épaule d'aujourd'hui. */
/* 12.149.1 : lit aussi le nom de la bibliothèque (avant, seulement le nom affiché) ; [] = l'épaule ne fait que tenir (shrug, gainage, poignets). */
function deltHeads(name, L) {
  const n = norm(String(name || '') + ' ' + String(L && L.name || '')).replace(/[-_]/g, ' '), P = L && L.p || [], main = P.includes('delts');
  if (/external (shoulder )?rotation|rotation externe/.test(n)) return ['rear'];
  if (/internal rotation|rotation interne/.test(n)) return ['front'];
  if (/\by raise|elevations? en y\b/.test(n)) return ['side', 'rear'];
  if (/\by fly\b|en y aux sangles/.test(n)) return ['side', 'rear'];
  if (/rear (delt|lateral|fly|raise)|pull apart|deltoid rear|arriere|reverse? (fly|pec|butterfly)|face ?pull|visage|oiseau|(butterfly|deck|papillon|ecartes?) inverse|bent over.*(raise|fly)|\bt raise/.test(n)) return ['rear'];
  if (/upright row|(rowing|tirage) (au )?menton|\bhigh pull\b/.test(n)) return ['side'];
  if (!main && (P.includes('lats') || P.includes('upper back'))) return ['rear'];
  if (/side lying/.test(n) && main) return ['side', 'rear'];
  if (/lateral|lateraux|side raise|iron cross|full can|dumbbell raise$/.test(n) && !P.includes('pectorals')) return /\bfront\b/.test(n) ? ['front', 'side'] : ['side'];
  if (/front.*raise|forward raise|incline raise|elevations?.*(avant|frontale)|frontale|skier|hook/.test(n)) return ['front'];
  if (main ? /press|jerk|developpe|militaire|arnold|overhead|ohp|around world|round arm|thruster|pike/.test(n) : /(shoulder|overhead|military) press/.test(n)) return ['front', 'side'];
  if (!main) return P.some(m => ['pectorals', 'triceps', 'biceps', 'serratus anterior'].includes(m)) || /press|push|pompe|dips?\b|fly|ecarte/.test(n) ? ['front'] : [];
  return ['front', 'side', 'rear'];
}
/* 12.149.1 : une seule règle pour « ce muscle est-il reposé ? », partout (coach, forme du jour, séance du jour) : l'épaule se lit par faisceau, jamais en bloc. */
const musKeys = (name, L, list) => (list || L && L.p || []).flatMap(m => m === 'delts' ? deltHeads(name, L).map(h => 'delts:' + h) : [m]);
const recOf = (k, rc) => (/^delts:/.test(k) ? (rc.heads || {})[k.slice(6)] : (rc.f || {})[k]) || 0;
const exTired = (name, L, rc, lim = .6) => L ? musKeys(name, L).filter(k => recOf(k, rc) >= lim) : [];
/* Étiquettes de muscles d'un exercice : « Côté d'épaule » au lieu de « Épaules » */
const musChips = (name, L) => [[L.p, 'chip main'], [L.s, 'chip']].map(([l, c]) => l.flatMap(m => { const k = m === 'delts' ? musKeys(name, L, [m]) : []; return k.length && k.length < 3 ? k : [m]; }).map(m => `<span class="${c}">${esc(musTN(m))}</span>`).join('')).join('');
const DELT_N = {front: ['Avant d’épaule', 'Front delts'], side: ['Côté d’épaule', 'Side delts'], rear: ['Arrière d’épaule', 'Rear delts']};
const musTN = m => /^delts:/.test(m) ? T(...DELT_N[m.slice(6)]) : musN(m);
/* Les contours de gauche sont réfléchis à droite. Les faisceaux gardent le score du groupe musculaire de la bibliothèque. */
const MUSCLE_MAP_OUTLINE = 'M80 5 C68 5 61 13 62 26 C59 24 58 29 61 34 L65 38 Q66 44 70 47 L68 53 C65 57 58 59 48 61 C37 61 31 67 28 79 L23 107 Q20 117 20 125 C14 138 11 154 8 166 L2 174 Q0 178 4 178 L10 174 L6 184 Q4 188 7 189 Q9 190 11 186 L14 180 L12 191 Q12 195 15 193 L19 181 L18 190 Q19 194 21 190 L24 180 L25 186 Q27 188 29 183 L30 173 Q31 165 27 160 L37 135 Q42 125 42 117 L48 99 Q49 113 54 126 Q54 138 51 150 C44 172 49 187 53 210 Q55 217 53 225 C49 249 59 270 60 279 Q61 284 57 288 L51 293 Q47 298 54 300 Q68 302 75 297 Q77 294 75 288 L72 276 Q71 264 74 245 Q76 230 72 219 Q75 208 77 191 L79 167 H81 L83 191 Q85 208 88 219 Q84 230 86 245 Q89 264 88 276 L85 288 Q83 294 85 297 Q92 302 106 300 Q113 298 109 293 L103 288 Q99 284 100 279 C101 270 111 249 107 225 Q105 217 107 210 C111 187 116 172 109 150 Q106 138 106 126 Q111 113 112 99 L118 117 Q118 125 123 135 L133 160 Q129 165 130 173 L131 183 Q133 188 135 186 L136 180 L139 190 Q141 194 142 190 L141 181 L145 193 Q148 195 148 191 L146 180 L149 186 Q151 190 153 189 Q156 188 154 184 L150 174 L156 178 Q160 178 158 174 L152 166 C149 154 146 138 140 125 Q140 117 137 107 L132 79 C129 67 123 61 112 61 C102 59 95 57 92 53 L90 47 Q94 44 95 38 L99 34 C102 29 101 24 98 26 C99 13 92 5 80 5Z';
const MUSCLE_MAP_FOREARMS = ['forearms', 'M21 128 C22 136 24 140 27 143 C23 150 20 158 15 166 L10 166 C13 151 16 139 21 128Z M28 141 Q36 133 39 126 Q38 137 33 146 L26 162 L19 166 Q24 151 28 141Z'];
const MUSCLE_MAP_REGIONS = {
  front: [
    ['levator scapulae', 'M69 48 Q72 53 76 55 L79 72 Q72 69 70 61Z'],
    ['traps', 'M67 55 Q59 62 50 62 L65 65 L73 69 Q69 63 67 55Z'],
    ['delts', 'M47 64 C37 63 30 71 29 83 L29 91 Q34 81 40 77 C42 72 46 68 51 67Z M41 79 Q46 73 53 69 L56 72 Q52 81 46 89 L37 94 Q39 85 41 79Z'],
    ['pectorals', 'M54 71 C64 67 74 68 78 74 L78 94 Q75 102 65 103 C54 103 48 99 45 92 Q47 81 54 71Z'],
    ['biceps', 'M31 93 Q36 91 41 87 Q46 95 42 110 Q39 123 32 128 Q26 125 26 118 Q27 105 31 93Z M26 98 Q23 112 23 120 Q23 125 27 127 Q23 119 28 104Z'],
    MUSCLE_MAP_FOREARMS,
    ['serratus anterior', 'M46 98 Q51 102 56 104 L57 109 Q50 108 48 105Z M49 108 Q54 110 57 111 L57 116 Q53 115 50 112Z M51 115 L57 118 L57 122 Q53 121 51 115Z'],
    ['abs', 'M59 106 Q69 102 78 100 L78 111 Q69 110 59 114Z M59 117 Q69 113 78 114 L78 123 Q67 122 59 126Z M59 129 Q68 125 78 126 L78 136 Q68 135 60 138Z M62 141 Q70 138 78 139 L78 159 Q73 158 69 153Z M51 122 Q56 125 57 130 L59 146 Q55 144 53 140 Q54 132 51 122Z'],
    ['quads', 'M52 150 Q56 154 60 167 Q58 186 60 203 L55 209 Q50 201 49 185 Q47 163 52 150Z M57 152 Q62 150 65 155 Q70 169 68 186 Q66 199 62 206 Q57 190 61 172 Q61 161 57 152Z M67 170 Q73 183 70 199 Q69 213 63 215 L60 212 Q64 199 67 190Z'],
    ['adductors', 'M62 149 Q68 145 75 156 L79 166 Q76 177 74 190 Q71 170 68 163Z M68 163 Q73 173 74 189 L72 204 L70 207 Q74 186 68 174Z'],
    ['calves', 'M55 223 Q59 220 63 227 Q64 236 61 246 L65 274 L61 276 Q56 260 53 242 Q51 229 55 223Z M66 230 Q71 228 72 238 Q73 249 69 258 L67 270 L64 250 Q65 238 66 230Z']
  ],
  back: [
    ['traps', 'M69 49 Q73 47 77 50 L77 69 L79 82 L79 111 Q76 108 72 101 Q69 87 62 78 Q56 71 46 66 L62 60 Q67 56 69 49Z'],
    ['delts', 'M46 65 Q32 64 29 80 L28 88 Q35 83 39 80 Q44 74 52 71Z M44 78 Q49 72 54 73 L58 80 Q51 88 41 89Z'],
    ['upper back', 'M55 75 Q66 83 69 97 Q61 99 54 95 L48 90 Q54 86 59 83Z M53 96 Q59 101 68 100 L72 108 Q64 108 58 105Z'],
    ['lats', 'M47 94 Q52 96 58 106 Q65 111 74 110 Q69 127 63 137 L56 142 Q54 132 54 122 Q50 109 47 94Z'],
    ['spine', 'M78 113 L79 151 Q73 145 63 145 Q67 134 73 127 Q76 120 78 113Z'],
    ['triceps', 'M29 91 Q34 86 41 87 Q38 102 34 110 Q28 118 26 124 Q24 119 26 107Z M41 90 Q45 95 43 105 Q41 116 36 125 L32 130 Q29 130 29 126 Q33 116 38 110Z'],
    MUSCLE_MAP_FOREARMS,
    ['abductors', 'M54 144 Q58 142 63 142 L59 149 Q54 157 53 169 L50 177 Q48 163 54 144Z'],
    ['glutes', 'M59 150 Q68 145 77 152 Q81 163 75 174 Q69 181 59 177 L54 174 Q54 160 59 150Z M56 155 Q59 148 65 149 Q72 148 77 152 L78 156 Q71 151 65 153 Q60 154 56 160Z'],
    ['hamstrings', 'M53 178 Q57 181 61 181 Q62 195 60 205 L55 216 Q51 207 50 193 Q49 183 53 178Z M63 182 Q68 182 72 178 Q71 192 67 203 L63 214 L61 207 Q64 196 63 182Z M73 175 L78 167 Q76 190 72 207 L68 216 L65 215 Q71 194 73 175Z'],
    ['calves', 'M55 222 Q57 218 60 223 Q66 233 62 248 Q61 254 56 252 Q52 245 52 234 Q52 225 55 222Z M62 224 Q66 219 69 224 Q73 233 71 243 L67 254 Q62 253 63 246 Q67 233 62 224Z M57 255 Q62 258 64 251 L65 275 L61 277 Q59 266 57 255Z']
  ]
};
const MUSCLE_MAP_LANDMARKS = {
  front: 'M64 37 Q71 52 80 51 Q89 52 96 37 M68 55 L79 71 L92 55 M22 170 L17 173 M138 170 L143 173 M55 214 Q61 219 69 216 M91 216 Q99 219 105 214 M60 281 Q65 278 73 281 M87 281 Q95 278 100 281',
  back: 'M67 39 Q72 47 80 46 Q88 47 93 39 M79 49 Q77 67 80 79 Q83 67 81 49 M22 170 L17 173 M138 170 L143 173 M55 216 Q61 211 69 217 M91 217 Q99 211 105 216 M63 279 L67 254 M97 279 L93 254'
};
const RECOVERY_COLORS = {
  low: ['#802c48', '#e98095'],
  mid: ['#715027', '#e7ba75'],
  high: ['#1b594f', '#63c9b2'],
  unknown: ['#253044', '#4d5b73']
};
const recoveryBand = score => score == null ? 'unknown' : score < 50 ? 'low' : score < 75 ? 'mid' : 'high';
let recoverySelection = '';
function paintMuscleMap(colors, selection, pick) {
  document.querySelectorAll('[data-muscle-map]').forEach(canvas => {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    ctx.clearRect(0, 0, 160, 300);
    const outline = new Path2D(MUSCLE_MAP_OUTLINE), side = canvas.dataset.muscleMap;
    const shade = ctx.createLinearGradient(0, 0, 160, 0);
    shade.addColorStop(0, '#273143');
    shade.addColorStop(.5, '#1b2433');
    shade.addColorStop(1, '#273143');
    ctx.fillStyle = shade;
    ctx.fill(outline);
    ctx.strokeStyle = '#58657c';
    ctx.lineWidth = .8;
    ctx.stroke(outline);
    ctx.strokeStyle = '#68768c';
    ctx.lineWidth = .55;
    ctx.stroke(new Path2D(MUSCLE_MAP_LANDMARKS[side]));
    const hits = [];
    for (const [muscle, shape] of MUSCLE_MAP_REGIONS[side]) {
      const path = new Path2D(), half = new Path2D(shape);
      path.addPath(half);
      path.addPath(half, new DOMMatrix([-1, 0, 0, 1, 160, 0]));
      const [base, edge] = colors(muscle, side);
      const tint = ctx.createLinearGradient(22, 0, 138, 0);
      tint.addColorStop(0, edge);
      tint.addColorStop(.5, base);
      tint.addColorStop(1, edge);
      ctx.fillStyle = tint;
      ctx.fill(path);
      ctx.strokeStyle = muscle === selection ? '#f5f6fa' : edge;
      ctx.lineWidth = muscle === selection ? 1.25 : .60;
      ctx.stroke(path);
      hits.push([muscle, path]);
    }
    canvas.onclick = e => {
      const rect = canvas.getBoundingClientRect();
      const x = (e.clientX - rect.left) * canvas.width / rect.width;
      const y = (e.clientY - rect.top) * canvas.height / rect.height;
      const hit = hits.findLast(([, path]) => ctx.isPointInPath(path, x, y));
      if (hit) pick(hit[0]);
    };
  });
}
/* Forme du jour (9.195) : la forme du matin (montre) et les muscles de la séance prévue, en une carte qui agit */
const LIGHT_PCT = 10;
function rtTired(r, lim = .6) { // muscles principaux de la routine encore fatigués
  if (!r || !S.history.length) return []; let rc; try { rc = recovery(); } catch (e) { return []; } const out = new Set();
  (r.exercises || []).forEach(e => exTired(e.name, libEntry(e.name), rc, lim).forEach(k => out.add(k))); return [...out];
}
function formeData() {
  let rs = null; try { rs = recScore(); } catch (e) {}
  const today = new Date(), index = dayIdx(today), planned = schedR(index);
  const done = !!planned && S.history.some(h => dkey(h.date) === dkey(today) &&
    (h.routineId ? h.routineId === planned.id : norm(h.routineName || '') === norm(planned.name)));
  const r = done ? (cycleOn() ? cycSeq(2)[1]?.r : schedR((index + 1) % 7)) : planned;
  let rc = {f: {}}; try { rc = recovery(); } catch (e) {} const f = rc.f;
  const ms = new Set(); if (r) (r.exercises || []).forEach(e => { const L = libEntry(e.name); if (L) musKeys(e.name, L).forEach(m => ms.add(m)); });
  const list = ms.size ? [...ms] : Object.keys(f), mu = list.length ? Math.round(100 * (1 - list.reduce((t, m) => t + recOf(m, rc), 0) / list.length)) : 100;
  const sc = rs ? Math.round(rs.sc * .6 + mu * .4) : mu; return {sc, rs, mu, r, done, usesRoutine: ms.size > 0, tired: r ? rtTired(r) : [], f};
}
function formeCard() {
  if (!S.history.length) return recCard(); // pas encore de séance : seulement l'invitation à connecter la montre, s'il y a lieu
  const d = formeData();
  if (d.done && !d.tired.length) return `<button class="card recc forme fline" data-act="go" data-v="recov" aria-label="${T('Détail des muscles', 'Muscle details')}"><span class="fl-t"><b>${T('Forme du jour', 'Today’s readiness')}</b><span class="muted"> · ${T('Récupération en cours', 'Recovering')}</span></span><span class="fl-c">${CHEV}</span></button>`;
  const lvl = d.sc >= 75 ? 2 : d.sc >= 50 ? 1 : 0, col = ['var(--bad)', 'var(--warm)', 'var(--ok)'][lvl];
  const light = !d.done && d.r?.id && lvl === 0 && (d.rs || d.tired.length > 0);
  const lab = d.rs
    ? [T('Forme faible', 'Low readiness'), T('Forme correcte', 'Okay'), T('Pleine forme', 'Fully charged')][lvl]
    : [T('Récupération estimée faible', 'Low estimated recovery'), T('Récupération estimée moyenne', 'Moderate estimated recovery'), T('Récupération estimée élevée', 'High estimated recovery')][lvl];
  const tip = d.done ? T('Séance du jour terminée · récupération en cours', 'Today’s workout is complete · recovering')
    : d.rs
    ? (lvl === 2 ? T('Bonne journée pour viser un record.', 'A good day to go for a record.') : lvl === 1 ? T('Séance normale, sans forcer les records.', 'Normal workout, no need to chase records.') : T(`Mieux vaut une séance allégée : −${LIGHT_PCT} % de charge et une série de moins.`, `Better go light today: −${LIGHT_PCT} % weight and one set fewer.`))
    : (d.usesRoutine ? T('Estimation pour les muscles de ta séance prévue.', 'Estimate for the muscles in your planned workout.')
      : T('Estimation pour les muscles travaillés récemment.', 'Estimate for the muscles you trained recently.'));
  const x = d.rs && d.rs.x || {}, hm2 = m => `${Math.floor(m / 60)} h ${String(Math.round(m % 60)).padStart(2, '0')}`, det = [];
  if (x.sl) det.push(`${T('Sommeil', 'Sleep')} ${hm2(x.sl)}`); if (x.rhr) det.push(`${T('Pouls au repos', 'Resting pulse')} ${x.rhr}`); if (x.hrv) det.push(`${T('VFC', 'HRV')} ${x.hrv} ms`);
  const chip = m => `<span class="rcchip" style="--rh:${Math.round(120 * (1 - (d.f[m] || 0)))}">${esc(musN(m))} ${Math.round((1 - (d.f[m] || 0)) * 100)}&nbsp;%</span>`;
  const tired = Object.entries(d.f).filter(([m, v]) => v >= .5 && !/^cardio$/i.test(m)).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([m]) => m);
  return `<div class="card recc forme" style="--rc:${col}"><div class="row" style="gap:14px;align-items:center"><div class="recring" style="--p:${d.sc}"><b>${d.sc}</b><small>%</small></div>
    <div style="flex:1;min-width:0"><div class="row between"><span class="small muted">${d.rs ? T('Forme du jour', 'Today\'s readiness') : T('Récupération musculaire', 'Muscle recovery')}</span><button class="btn sm ghost" data-act="go" data-v="recov" aria-label="${T('Détail des muscles', 'Muscle details')}">${CHEV}</button></div>
    <b style="color:var(--rc)">${lab}</b><div class="small">${tip}</div>${det.length ? `<div class="small muted" style="margin-top:2px">${det.join(' · ')}</div>` : !d.rs ? `<div class="small muted" style="margin-top:2px">${T('D\'après tes séances des 4 derniers jours.', 'From your workouts of the last 4 days.')}</div>` : ''}</div></div>
    ${d.r && d.tired.length ? `<div class="small" style="margin-top:8px;color:var(--warm)">${d.done
      ? T(`Pour ${esc(d.r.name)} demain · `, `For ${esc(d.r.name)} tomorrow · `)
      : T(`Encore fatigués pour ${esc(d.r.name)} : `, `Still tired for ${esc(d.r.name)}: `)}${d.tired.map(m => esc(musTN(m))).join(', ')}</div>` : !d.done && tired.length ? `<div class="rcchips" style="margin-top:8px">${tired.map(chip).join('')}</div>` : ''}
    ${light ? `<button class="btn primary block" data-act="light-go" data-rid="${d.r.id}" style="margin-top:10px">${T(`Séance allégée : ${esc(d.r.name)}`, `Light workout: ${esc(d.r.name)}`)}</button>` : ''}${HC() && !hcOn() && !S.settings.recHide ? `<button class="btn sm block" data-act="hc-on" style="margin-top:8px;background:none">${ic('heart', 14)} ${T('Ajouter le sommeil et le pouls (montre)', 'Add sleep and pulse (watch)')}</button>` : ''}</div>`;
}
function lightStart(rid) { // séance allégée : charges −10 %, une série de travail en moins par exercice
  startWorkout(rid); const a = S.active; if (!a) return; const inc = incr();
  a.exercises.forEach(e => { if (isCardio(e) || isTimed(e)) return; const ws = e.sets.map((x, i) => x.t === 'W' ? -1 : i).filter(i => i >= 0);
    if (ws.length > 1) e.sets.splice(ws[ws.length - 1], 1);
    e.sets.forEach(x => { if (x.t === 'W') return; ['w', 'ph'].forEach(k => {}); if (x.w !== '' && x.w != null && +x.w > 0) x.w = String(Math.max(inc, Math.round(+x.w * (1 - LIGHT_PCT / 100) / inc) * inc)); });
    if (e.target && +e.target.sets > 1) e.target.sets = +e.target.sets - 1; });
  a.light = 1; a.routineName = a.routineName + T(' (allégée)', ' (light)'); saveLocal(); render(); toast(T(`Séance allégée : −${LIGHT_PCT} % et une série de moins`, `Light workout: −${LIGHT_PCT} % and one set fewer`));
}

