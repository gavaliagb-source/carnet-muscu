/* Programmes du coach avec un objectif daté (choix du propriétaire, 25 déc. 2026). Règles pures : rien ici ne lit S ni la page.
   Bloc écrit par Gemini :
     <<<PROGRAMME
     NOM: Marathon de Montréal
     OBJECTIF: course | 2027-05-23 | Marathon 42,2 km        (types : course, poids, force, libre ; poids : « 150 lb » ou « 68 kg » ; force : « Squat (Barre) 315 lb »)
     SEANCE: EF45 | run | Footing facile 45 min               (cardio : activité walk/run/bike/ell/stair/row/rope, puis les étapes comme un bloc CARDIO)
     - run | time | 2700
     SEANCE: MOB | etirement | Nom d'une routine d'étirement
     NUTRITION: 1-8 | 2300 kcal | 180 g
     SEMAINE: 1-3 | Base | lun Push A ; mar EF45 ; jeu FRAC ; sam SL ; dim MOB
     SEMAINE: 4 | Légère | lun Push A léger ; mar EF30
     >>>
   Une séance du jour = un code SEANCE (cardio ou étirement) ou le nom d'une routine de musculation, « léger » = séance allégée. */
(function (G) {
  'use strict';
  const MAXW = 52, KINDS = ['walk', 'run', 'bike', 'ell', 'stair', 'row', 'rope'];
  const DAY = [/^(lun|lu|mon|mo)/i, /^(mar|ma|tue|tu)/i, /^(mer|me|wed|we)/i, /^(jeu|je|thu|th)/i, /^(ven|ve|fri|fr)/i, /^(sam|sa|sat)/i, /^(dim|di|sun|su)/i];
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim();
  const num = s => parseFloat(String(s || '').replace(',', '.'));
  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const at = s => new Date(s + 'T12:00:00');
  const monday = s => { const d = at(s); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return iso(d); };
  const addD = (s, n) => { const d = at(s); d.setDate(d.getDate() + n); return iso(d); };
  const weeksBetween = (a, b) => Math.round((at(monday(b)) - at(monday(a))) / (7 * 864e5)) + 1;
  const range = s => { const m = String(s).match(/(\d+)\s*(?:-|à|a|to|–)\s*(\d+)/); if (m) return [+m[1], +m[2]]; const n = parseInt(s, 10); return n > 0 ? [n, n] : null; };
  const LITE = /\s+(l[ée]g[eè]re?|light|lite|all[ée]g[ée]e?)\s*$/i;
  function step(c) {
    const ty = (c[0] || '').toLowerCase().replace(/[^a-z]/g, ''), by = /dist/i.test(c[1] || '') ? 'dist' : /open|libre/i.test(c[1] || '') ? 'open' : 'time', v = num(c[2]);
    if (!['warm', 'run', 'rest', 'cool'].includes(ty)) return null; if (by === 'open') return {t: ty, by, v: 0};
    return v > 0 ? {t: ty, by, v: by === 'dist' ? Math.min(100, v) : Math.min(5 * 3600, Math.round(v))} : null;
  }
  /* opt : {today: 'AAAA-MM-JJ', unit: 'lb'|'kg'} */
  function parse(body, opt) {
    opt = opt || {}; const today = opt.today || iso(new Date()), L = String(body || '').split(/\r?\n/).map(x => x.trim()).filter(Boolean);
    const P = {n: '', g: null, ses: {}, nu: [], wk: [], err: [], a: monday(today)};
    let cur = null, blk = null;
    const cells = s => s.split('|').map(x => x.trim());
    L.forEach(l => {
      const m = l.match(/^([A-ZÉa-zé]+)\s*:\s*(.*)$/); const key = m ? norm(m[1]) : '';
      if (key === 'nom' || key === 'name') { P.n = m[2].slice(0, 40); cur = null; return; }
      if (key === 'objectif' || key === 'goal') { const c = cells(m[2]), k = norm(c[0]); const kk = /^(course|race|epreuve|event|run)/.test(k) ? 'course' : /^(poids|weight)/.test(k) ? 'poids' : /^(force|strength)/.test(k) ? 'force' : 'libre';
        const d = (c[1] || '').match(/\d{4}-\d{2}-\d{2}/); const g = {k: kk, d: d ? d[0] : '', t: (c[2] || '').slice(0, 60)};
        if (kk === 'poids') { const w = (c[2] || '').match(/(\d+(?:[.,]\d+)?)\s*(lb|lbs|livres?|kg)?/i); if (w) { g.v = num(w[1]); g.u = w[2] ? (/kg/i.test(w[2]) ? 'kg' : 'lb') : opt.unit || 'lb'; } }
        if (kk === 'course') { const km = (c[2] || '').match(/(\d+(?:[.,]\d+)?)\s*km/i); g.km = km ? num(km[1]) : /semi|half/i.test(c[2] || '') ? 21.1 : /marathon/i.test(c[2] || '') ? 42.2 : 0; }
        if (kk === 'force') { const w = (c[2] || '').match(/^(.*?)\s+(\d+(?:[.,]\d+)?)\s*(lb|lbs|kg)?\s*$/i); if (w) { g.ex = w[1].trim(); g.v = num(w[2]); g.u = w[3] ? (/kg/i.test(w[3]) ? 'kg' : 'lb') : opt.unit || 'lb'; } }
        P.g = g; cur = null; return; }
      if (key === 'seance' || key === 'session') { const c = cells(m[2]), code = (c[0] || '').replace(/\s+/g, '').slice(0, 16), k = norm(c[1]);
        if (!code) return; const st = /^(etirement|stretch|mobilit)/.test(k);
        cur = {code, k: st ? 'st' : 'cd', a: st ? '' : (KINDS.includes(k) ? k : 'run'), n: (c[2] || code).slice(0, 48), steps: []}; blk = null; P.ses[code.toLowerCase()] = cur; return; }
      if (key === 'nutrition') { const c = cells(m[2]), r = range(c[0]), kc = Math.round(num((c[1] || '').replace(/[^\d.,]/g, ''))), p = Math.round(num((c[2] || '').replace(/[^\d.,]/g, '')));
        if (r && kc > 0) P.nu.push({a: r[0], b: r[1], kcal: kc, p: p > 0 ? p : 0}); cur = null; return; }
      if (key === 'semaine' || key === 'week' || key === 'semaines' || key === 'weeks') { const c = cells(m[2]), r = range(c[0]); if (!r) return;
        const f = c.length > 2 ? c[1].slice(0, 40) : '', items = (c.length > 2 ? c.slice(2).join('|') : c[1] || '').split(/[;,]/).map(x => x.trim()).filter(Boolean), it = [];
        items.forEach(x => { const di = DAY.findIndex(rx => rx.test(x)); if (di < 0) return; let ref = x.replace(/^\S+\s*/, '').trim(); if (!ref || /^(repos|rest|—|-)$/i.test(ref)) return;
          const lite = LITE.test(ref); ref = ref.replace(LITE, '').trim(); it.push({d: di, ref: ref.slice(0, 48), lite: lite ? 1 : 0}); });
        for (let w = r[0]; w <= Math.min(r[1], MAXW); w++) P.wk[w - 1] = {f, dl: /l[ée]g[eè]re|light|deload|r[ée]cup|taper|aff[uû]t/i.test(f) ? 1 : 0, it: it.map(o => ({...o}))};
        cur = null; return; }
      if (cur && cur.k === 'cd') { const rp = l.match(/^-\s*x\s*(\d+)/i); if (rp) { blk = {x: Math.max(1, Math.min(50, +rp[1])), s: []}; cur.steps.push(blk); return; }
        if (/^--/.test(l)) { const s = step(cells(l.replace(/^--\s*/, ''))); if (s && blk) blk.s.push(s); return; }
        if (/^-/.test(l)) { blk = null; const s = step(cells(l.replace(/^-\s*/, ''))); if (s) cur.steps.push(s); } }
    });
    Object.values(P.ses).forEach(s => { if (s.k === 'cd') s.steps = s.steps.filter(x => !x.s || x.s.length); });
    /* Durée : jusqu'à la date de l'objectif (sa semaine comprise) */
    if (!P.g || !P.g.d) P.err.push('date');
    else if (P.g.d < today) P.err.push('past');
    const w = P.g && P.g.d && P.g.d >= today ? weeksBetween(today, P.g.d) : P.wk.length;
    P.w = Math.max(1, Math.min(MAXW, w || P.wk.length || 1));
    if (P.g && P.g.d && weeksBetween(today, P.g.d) > MAXW) P.err.push('long');
    for (let i = 0; i < P.w; i++) if (!P.wk[i]) P.wk[i] = {f: '', dl: 0, it: [], miss: 1};
    P.wk.length = P.w;
    P.dl = P.wk.map((x, i) => x.dl ? i + 1 : 0).filter(Boolean);
    if (!P.n) P.n = P.g && P.g.t ? P.g.t.slice(0, 40) : 'Programme';
    return P;
  }
  /* Volume d'une séance cardio : {sec, km} (une distance sans temps compte 6 min/km pour comparer les semaines) */
  function sesVol(s) { let sec = 0, km = 0; const one = (x, n) => { if (x.by === 'time') sec += x.v * n; else if (x.by === 'dist') km += x.v * n; }; (s.steps || []).forEach(x => x.s ? x.s.forEach(y => one(y, x.x)) : one(x, 1)); return {sec, km}; }
  function weekVol(P, i) { let sec = 0, km = 0, n = 0; const W = P.wk[i]; (W ? W.it : []).forEach(o => { const s = P.ses[o.ref.toLowerCase()]; if (s && s.k === 'cd') { const v = sesVol(s); sec += v.sec; km += v.km; n++; } }); return {sec, km, n, load: sec / 60 + km * 6}; }
  /* Sécurité : danger = le bouton Appliquer est bloqué ; warn = affiché, applicable.
     ctx : {w0 (poids actuel, dans g.u), u (unité du joueur), today} */
  function check(P, ctx) {
    ctx = ctx || {}; const out = [], add = (lv, code, v) => out.push({lv, code, ...(v || {})});
    P.err.forEach(e => add('danger', e));
    const g = P.g || {}, weeks = P.w, lb = u => u === 'kg' ? 2.2046 : 1;
    if (g.k === 'poids') {
      if (!(g.v > 0)) add('danger', 'wnone');
      else if (!(ctx.w0 > 0)) add('warn', 'w0');
      else { const w0 = ctx.w0 * lb(ctx.u) / lb(g.u), d = w0 - g.v, per = d / Math.max(1, weeks), pct = per / w0 * 100;
        if (g.v * lb(g.u) < 88) add('danger', 'wlow');
        if (pct > 1) add('danger', 'wfast', {pct: Math.round(pct * 10) / 10, per: Math.round(per * 10) / 10, u: g.u, ok: Math.ceil(d / (w0 * .01))});
        else if (pct > .75) add('warn', 'wbrisk', {pct: Math.round(pct * 10) / 10});
        if (-pct > .5) add('warn', 'wgain', {pct: Math.round(-pct * 10) / 10}); }
    }
    P.nu.forEach(n => { if (n.kcal < 1200) add('danger', 'kcal', {kcal: n.kcal}); else if (n.kcal < 1500) add('warn', 'kcallow', {kcal: n.kcal}); if (n.p > 350) add('warn', 'prot', {p: n.p}); });
    if (g.k === 'course' && g.km) { const min = g.km >= 40 ? 12 : g.km >= 20 ? 8 : g.km >= 10 ? 4 : 2; if (weeks < min) add(g.km >= 20 ? 'danger' : 'warn', 'racefast', {min, km: g.km}); }
    /* Volume de cardio : +35 % ou plus d'une semaine à l'autre (hors retour d'une semaine légère) */
    for (let i = 1; i < weeks; i++) { const a = weekVol(P, i - 1), b = weekVol(P, i); if (P.wk[i - 1].dl) continue; if (a.load >= 60 && b.load > a.load * 1.35) { add('warn', 'jump', {w: i + 1}); break; } }
    const used = new Set(); P.wk.forEach(W => W.it.forEach(o => used.add(o.ref.toLowerCase())));
    if (P.wk.some(W => W.it.length > 0) === false) add('danger', 'empty');
    if (P.wk.filter(W => W.miss).length > 0 && P.wk.some(W => !W.miss)) add('warn', 'holes', {n: P.wk.filter(W => W.miss).length});
    return out;
  }
  /* Le jour d'un programme appliqué : semaine (1…w) et jour (0 = lundi) d'une date */
  function dayOf(a, w, date) { const n = Math.floor((at(date) - at(a)) / 864e5); if (n < 0) return null; const wi = Math.floor(n / 7); return wi < w ? {w: wi + 1, d: n % 7} : null; }
  /* Poids attendu à une date (ligne droite du départ à l'objectif) */
  function lineAt(a, w0, v, end, date) { const T0 = at(a), T1 = at(end), t = Math.max(0, Math.min(1, (at(date) - T0) / Math.max(1, T1 - T0))); return w0 + (v - w0) * t; }
  const API = {parse, check, sesVol, weekVol, dayOf, lineAt, monday, addD, weeksBetween, MAXW};
  G.ProgRules = API; if (typeof module !== 'undefined') module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
