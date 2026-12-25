/* Suivi d'objectif par le coach (choix du propriétaire, 25 déc. 2026). Règles pures : rien ici ne lit S ni la page.
   Les textes et les écrans sont dans src/js/coach/suivi-*.js ; ici, seulement des codes et des nombres.
   Un objectif g = {k, a (jour de départ), d (jour visé, ou ''), v0 (départ), v (cible), la et lv (nouveau départ de la ligne prévue après un ajustement), …} :
     poids  : v0 → v dans l'unité du joueur (perte ou prise), ligne droite du départ à la date visée
     maint  : garder le poids v pendant w semaines (après un objectif de poids atteint)
     force  : tv = 1RM estimé visé (charge × répétitions), v0 = 1RM estimé au départ
     course : v km en une seule sortie, v0 = plus longue sortie au départ
     regul  : n séances par semaine pendant w semaines (les semaines réussies comptent, elles n'ont pas à se suivre)
     plan   : suivre un programme de w semaines (réussi à 75 % des séances prévues)
   Sécurité : mêmes seuils que coach-prog.js (check) et que la consigne du coach (coachSys) : les changer aux trois endroits
   (tests/coach-suivi.test.js compare les deux fichiers). Le coach ne coupe jamais les calories de quelqu'un d'épuisé ou qui n'a pas suivi son plan. */
(function (G) {
  'use strict';
  const LIM = {pct: 1, brisk: .75, gain: .5, lowLb: 88, bmi: 18.5, kcal: 1200, kf: 1300, km: 1600, plan: .75, diet: 12};
  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const at = s => new Date(s + 'T12:00:00');
  const addD = (s, n) => { const d = at(s); d.setDate(d.getDate() + n); return iso(d); };
  const gap = (a, b) => Math.round((at(b) - at(a)) / 864e5);
  const clamp = v => Math.max(0, Math.min(1, v));
  const r1 = v => Math.round(v * 10) / 10;
  const e1 = (w, r) => (+w > 0 && +r > 0) ? +w * (1 + +r / 30) : 0;
  /* Zone de maintien : 1,5 % du poids, au moins 1 kg */
  const band = (v, kgU) => Math.max(1 * (kgU || 1), v * .015);
  /* Semaines qu'il faut pour préparer une distance (mêmes paliers que ProgRules.check) ; moitié moins si la personne court déjà 70 % de la distance */
  function runWeeks(km, cur) { const b = km >= 40 ? 12 : km >= 20 ? 8 : km >= 10 ? 4 : 2; return cur > 0 && cur >= km * .7 ? Math.max(1, Math.round(b / 2)) : b; }
  /* Semaines qu'il faut pour un écart de poids à pct % du poids par semaine */
  const paceWeeks = (w0, v, pct) => Math.max(1, Math.ceil(Math.abs(v - w0) / Math.max(.01, w0 * pct / 100)));

  /* Vérification d'un objectif avant de commencer. danger = bloqué, warn = montré.
     poids  : {w0, v, kgU (1 en kg, 2,2046 en lb), weeks, hm (taille en mètres), fragile (mineur ou poids déjà bas)}
     force  : {cur (1RM estimé actuel), tv, weeks} ; course : {cur, v (km), weeks} ; regul : {n, cur (séances par semaine en ce moment)} */
  function checkGoal(k, o) {
    o = o || {}; const out = [], add = (lv, code, v) => out.push({lv, code, ...(v || {})}), weeks = Math.max(1, +o.weeks || 1);
    if (k === 'poids') {
      const w0 = +o.w0, v = +o.v, kgU = +o.kgU || 1;
      if (!(w0 > 0)) { add('danger', 'w0'); return out; }
      if (!(v > 0)) { add('danger', 'wnone'); return out; }
      const d = w0 - v, per = d / weeks, pct = per / w0 * 100;
      if (Math.abs(d) < .5 * kgU) { add('danger', 'same'); return out; }
      if (d > 0) {
        if (o.fragile) add('danger', 'fragile');
        if (v / kgU * 2.2046 < LIM.lowLb) add('danger', 'wlow');
        else if (+o.hm > 0 && v / kgU / (o.hm * o.hm) < LIM.bmi) add('danger', 'bas', {min: Math.ceil(LIM.bmi * o.hm * o.hm * kgU)});
        if (pct > LIM.pct) add('danger', 'wfast', {pct: r1(pct), per: r1(per), ok: paceWeeks(w0, v, LIM.pct)});
        else if (pct > LIM.brisk) add('warn', 'wbrisk', {pct: r1(pct)});
      } else if (-pct > LIM.gain) add('warn', 'wgain', {pct: r1(-pct)});
    }
    if (k === 'force') {
      const cur = +o.cur || 0, tv = +o.tv;
      if (!(tv > 0)) add('danger', 'fnone');
      else if (cur > 0 && tv <= cur) add('danger', 'deja');
      else if (cur > 0) { const up = (tv / cur - 1) * 100; if (up / weeks > 2.5) add('warn', 'ffast', {ok: Math.ceil(up / 1.5)}); }
      else add('warn', 'fnew');
    }
    if (k === 'course') {
      const v = +o.v, cur = +o.cur || 0;
      if (!(v > 0)) add('danger', 'cnone');
      else if (cur >= v) add('danger', 'deja');
      else { const min = runWeeks(v, cur); if (weeks < min) add(v >= 20 ? 'danger' : 'warn', 'racefast', {min, km: v}); }
    }
    if (k === 'regul') {
      const n = +o.n;
      if (!(n >= 1 && n <= 7)) add('danger', 'rnone');
      else { if (n >= 6) add('warn', 'rrepos'); if (o.cur != null && n - +o.cur >= 3) add('warn', 'rsaut', {cur: +o.cur}); }
    }
    return out;
  }

  /* Où en est l'objectif. m (mesures) selon le type :
       poids  : {cur (moyenne des pesées des 7 derniers jours), n7 (pesées en 7 jours), lag (âge moyen de ces pesées, en jours : la ligne prévue est lue à ce jour-là),
                 nAll (pesées depuis le départ), kgU}
       maint  : {cur, kgU, wkIn (semaines finies dans la zone)}
       force  : {cur (meilleur 1RM estimé depuis le départ), hit (série visée réussie)} ; course : {cur (plus longue sortie depuis le départ)}
       regul  : {wk: [{n, t}] semaines finies depuis le départ} ; plan : {done, plan (séances faites et prévues jusqu'à hier)}
     Réponse : {p (0 à 1), exp (part attendue à cette date, ou null), st, hit, over (date dépassée), wkN, wks, left, line, gapV}
     st : debut (trop tôt pour juger), ok, avance, retard, atteint, fini (date passée sans y être). */
  function prog(g, m, today) {
    m = m || {}; const days = Math.max(0, gap(g.a, today)), o = {p: 0, exp: null, st: 'debut', hit: false, over: !!(g.d && today > g.d), wkN: Math.floor(days / 7) + 1, wks: g.d ? Math.max(1, Math.ceil((gap(g.a, g.d) + 1) / 7)) : null, left: 0};
    /* La ligne prévue : du départ à la date visée ; après un ajustement (rythme plus doux, nouvelle date) elle repart de g.la / g.lv sans effacer le chemin déjà fait */
    const line = (v0, tv, lag) => { if (!g.d) return null; const a = g.la || g.a, s0 = g.la ? +g.lv : v0, t = clamp((gap(a, today) - (lag || 0)) / Math.max(1, gap(a, g.d))); return s0 + (tv - s0) * t; };
    if (g.k === 'poids') {
      const tot = g.v - g.v0, dir = tot < 0 ? -1 : 1, cur = +m.cur, kgU = +m.kgU || 1;
      if (!(cur > 0) || !tot) return o;
      o.p = clamp((cur - g.v0) / tot); o.left = Math.max(0, r1(dir * (g.v - cur)));
      o.hit = m.n7 >= 2 && dir * (cur - g.v) >= 0; /* atteint = la moyenne de la semaine y est (au moins 2 pesées), jamais une seule pesée */
      { const L = line(g.v0, g.v, m.lag); if (L != null) { o.line = L; o.exp = clamp((L - g.v0) / tot); o.gapV = cur - L; } }
      if (o.hit) { o.st = 'atteint'; o.p = 1; o.left = 0; }
      else if (o.over) o.st = 'fini';
      else if (days < 10 || (m.nAll || 0) < 3 || o.exp == null) o.st = days >= 10 && (m.nAll || 0) >= 3 ? 'ok' : 'debut';
      else { const thr = Math.max(.5 * kgU, cur * .004), d = dir * (cur - o.line); o.st = d < -thr ? 'retard' : d > 2 * thr ? 'avance' : 'ok'; }
      return o;
    }
    if (g.k === 'maint') {
      const cur = +m.cur, kgU = +m.kgU || 1, b = band(g.v, kgU), w = Math.max(1, +g.w || 4);
      o.wks = w; o.over = days >= w * 7; o.band = b; if (!(cur > 0)) return o;
      o.drift = cur - g.v; const inB = Math.abs(o.drift) <= b;
      o.p = clamp(days / (w * 7)); o.left = Math.max(0, w - Math.floor(days / 7));
      o.hit = o.over && inB; o.st = o.hit ? 'atteint' : o.over ? 'fini' : days < 7 ? 'debut' : inB ? 'ok' : 'retard';
      return o;
    }
    if (g.k === 'force' || g.k === 'course') {
      const tv = g.k === 'force' ? +g.tv : +g.v, v0 = Math.max(0, +g.v0 || 0), cur = Math.max(+m.cur || 0, v0), span = tv - v0;
      o.p = span > 0 ? clamp((cur - v0) / span) : 1; o.left = Math.max(0, r1(tv - cur));
      o.hit = g.k === 'force' ? !!m.hit : (+m.cur || 0) >= tv - .05;
      { const L = line(v0, tv); if (L != null) o.exp = span > 0 ? clamp((L - v0) / span) : 1; }
      if (o.hit) { o.st = 'atteint'; o.p = 1; o.left = 0; }
      else if (o.over) o.st = 'fini';
      else if (days < 14 || o.exp == null) o.st = o.exp == null && days >= 14 ? 'ok' : 'debut';
      else o.st = o.p < o.exp - .12 ? 'retard' : o.p > o.exp + .15 ? 'avance' : 'ok';
      return o;
    }
    if (g.k === 'regul') {
      const W = Array.isArray(m.wk) ? m.wk : [], w = Math.max(1, +g.w || 1), ok = W.filter(x => x.n >= x.t).length, n = W.length;
      o.wks = w; o.okW = ok; o.p = clamp(ok / w); o.left = Math.max(0, w - ok); o.hit = ok >= w; o.over = false;
      o.miss2 = n >= 2 && W.slice(-2).every(x => x.n < x.t);
      o.st = o.hit ? 'atteint' : !n ? 'debut' : o.miss2 ? 'retard' : 'ok';
      if (o.hit) o.p = 1;
      return o;
    }
    if (g.k === 'plan') {
      const w = Math.max(1, +g.w || 1), pl = +m.plan || 0, dn = Math.min(+m.done || 0, pl);
      o.wks = w; o.adh = pl ? dn / pl : 1; o.p = clamp(days / (w * 7)); o.left = Math.max(0, w - Math.floor(days / 7));
      o.over = days >= w * 7; o.hit = o.over && o.adh >= LIM.plan;
      o.st = o.hit ? 'atteint' : o.over ? 'fini' : days < 7 || pl < 2 ? 'debut' : o.adh >= LIM.plan ? 'ok' : 'retard';
      return o;
    }
    return o;
  }

  /* Le verdict du bilan de la semaine : un seul constat, au plus UN ajustement proposé (toujours à confirmer), un focus.
     W (la semaine passée) : {wk (lundi du bilan), ses, sesP (séances faites, prévues), wn (pesées), rate (unité par semaine, signé, ou null : écart entre deux moyennes de 7 jours),
        bw (poids actuel), pw (rythme prévu, signé), age (jours depuis le départ), pzW (semaines depuis une semaine de maintien), pzIn (la semaine regardée était au maintien), kgU, kcSrc ('r' le plan se corrige seul avec la vraie dépense, 'f' formule, 'man' objectif entré à la main),
        kcT (calories visées), floor (plancher), fdN (jours notés), kc (moyenne notée), defW (semaines de déficit de suite), pace (rythme 0 à 2),
        exD (jours depuis l'exercice visé), stall (semaines sans progrès), dlW (semaines depuis une décharge), jump (volume de cardio en hausse brusque), cdN (sorties), w1 (moyenne de la semaine)}
     q : réponses 0 bien, 1 moyen, 2 difficile : f faim ou appétit, e énergie, s sommeil, m stress, p douleur, r récupération, v motivation, a plan suivi ; o obstacle (temps, fatigue, envie, imprevu)
     H : bilans d'avant [{w, c, q}] ; ctx : {by: 'app' | 'pt', fragile}
     Réponse : {tone: bravo | ok | attention | pause, code, adj, focus, flags} ; adj : {k: 'kcal', d} | {k: 'maint', days} | {k: 'pace'} | {k: 'ses', n} | {k: 'deload'} | {k: 'stop'} */
  function verdict(g, P, W, q, H, ctx) {
    q = q || {}; W = W || {}; H = H || []; ctx = ctx || {}; P = P || {};
    const prev = H.length ? H[H.length - 1] : null, last = prev && W.wk && gap(prev.w, W.wk) <= 8 ? prev : {}, lq = last.q || {};
    const out = {tone: 'ok', code: 'bien', adj: null, focus: 'continuer', flags: []};
    const set = (tone, code, adj, focus) => { out.tone = tone; out.code = code; out.adj = adj || null; out.focus = focus || 'continuer'; return fin(); };
    const fin = () => { if (ctx.by === 'pt' && out.adj) { out.adj = null; out.pt = 1; } return out; };
    const bad = k => q[k] === 2, two = k => q[k] === 2 && lq[k] === 2;
    if (bad('p')) out.flags.push('douleur');
    const tired = (bad('e') && (bad('s') || bad('f') || bad('r'))) || two('e') || two('f');
    const sesLow = W.sesP >= 2 && W.ses < W.sesP / 2, canK = W.kcSrc !== 'r';
    const easy = () => bad('s') || bad('m') ? 'sommeil' : W.sesP && W.ses < W.sesP ? 'seances' : 'continuer';
    if (g.k === 'poids') {
      const dir = g.v < g.v0 ? -1 : 1, rate = W.rate, ratio = rate != null && W.pw ? rate / W.pw : null;
      const pctWk = rate != null && W.bw > 0 ? rate / W.bw * 100 : 0;
      const off = W.fdN >= 4 && W.kcT > 0 && (dir < 0 ? W.kc > W.kcT * 1.1 : W.kc < W.kcT * .9);
      const adhLow = q.a === 2 || off || sesLow, slow = ratio != null && ratio < .6;
      const slowBefore = ['attendre', 'lent', 'lentauto', 'plancher', 'manger'].includes(last.c);
      if (dir < 0) {
        const fast = rate != null && -pctWk > LIM.pct, early = !(W.age >= 21);
        if (ctx.fragile) return set('pause', 'bas', {k: 'stop'}, 'recup');
        if (W.pzIn) return set('ok', 'retour', null, 'continuer'); /* la semaine regardée était une semaine de maintien : on ne juge pas la balance */
        if (fast && !early) { out.flags.push('vite'); return set('attention', 'vite', canK ? {k: 'kcal', d: -pctWk > 1.5 ? 200 : 150} : null, 'manger'); }
        if (tired) {
          if (ratio != null && ratio < .3) return set('pause', 'fatigue', null, 'sommeil'); /* le poids ne baisse pas : ce n'est pas le déficit qui épuise */
          if (W.pzW < 2) return set('pause', 'fatigue2', W.pace > 0 ? {k: 'pace'} : null, 'sommeil'); /* une semaine de maintien vient de finir */
          return set('pause', 'epuise', {k: 'maint', days: 7}, 'sommeil');
        }
        if (W.defW >= LIM.diet) return set('pause', 'longue', {k: 'maint', days: 7}, 'continuer');
        if (rate == null || W.wn < 2) return set('ok', 'peser', null, 'peser3');
        if (fast) return set('ok', 'eau', null, 'prot'); /* les 3 premières semaines : surtout de l'eau */
        if (slow && adhLow) {
          if (bad('v') && last.c === 'suivre' && W.pace > 0) return set('ok', 'ralentir', {k: 'pace'}, 'simplifier');
          return set('ok', 'suivre', null, sesLow ? 'seances' : bad('s') || bad('m') ? 'sommeil' : W.fdN < 4 ? 'noter' : 'simplifier');
        }
        if (slow) {
          if (!slowBefore || early) return set('ok', 'attendre', null, W.wn < 3 ? 'peser3' : 'continuer'); /* jamais d'ajustement avant 3 semaines : la balance n'est pas encore lisible */
          if (!canK) return set('attention', 'lentauto', null, 'bouger');
          const step = ratio <= 0 ? 150 : 100;
          if (W.kcT > 0 && W.kcT - step < Math.max(LIM.kcal, +W.floor || 0)) return set('attention', 'plancher', null, 'bouger');
          return set('attention', 'lent', {k: 'kcal', d: -step}, 'bouger');
        }
        if (ratio != null && ratio > 1.4) return set('ok', 'rapide', canK && (q.e >= 1 || q.f >= 1) ? {k: 'kcal', d: 100} : null, 'prot');
        return set('bravo', 'bien', null, bad('f') ? 'faim' : W.wn < 3 ? 'peser3' : easy());
      }
      if (rate == null || W.wn < 2) return set('ok', 'peser', null, 'peser3');
      if (ratio != null && ratio > 1.5 && pctWk > LIM.gain) return set('attention', 'gras', canK ? {k: 'kcal', d: -100} : null, 'continuer');
      if (tired) return set('pause', 'fatigue', null, 'sommeil');
      if (slow && adhLow) return set('ok', 'suivre', null, sesLow ? 'seances' : bad('f') ? 'liquide' : W.fdN < 4 ? 'noter' : 'simplifier');
      if (slow) {
        if (!slowBefore || !(W.age >= 21)) return set('ok', 'attendre', null, 'continuer');
        return set('attention', 'manger', canK ? {k: 'kcal', d: 150} : null, bad('f') ? 'liquide' : 'continuer');
      }
      return set('bravo', 'bien', null, easy());
    }
    if (g.k === 'maint') {
      if (W.w1 == null || W.wn < 2) return set('ok', 'peser', null, 'peser3');
      const b = band(g.v, W.kgU), d = W.w1 - g.v;
      if (d < -b) return set('attention', 'descend', canK ? {k: 'kcal', d: 150} : null, 'manger');
      if (d > b) { if (last.c !== 'attendre' && last.c !== 'remonte') return set('ok', 'attendre', null, 'peser3'); return set('attention', 'remonte', canK ? {k: 'kcal', d: -100} : null, 'bouger'); }
      return set('bravo', 'stable', null, easy());
    }
    if (g.k === 'force') {
      if (bad('p')) return set('attention', 'douleur', null, 'recup');
      if (tired || two('r')) return set('pause', 'fatigue', W.dlW >= 3 ? {k: 'deload'} : null, 'sommeil');
      if (W.exD == null || W.exD > 10) return set('ok', 'pratique', null, 'pratique');
      if (W.stall >= 3) return set('attention', 'plateau', W.dlW >= 6 ? {k: 'deload'} : null, 'varier');
      if (P.st === 'retard') return set('ok', 'patience', null, 'pratique');
      return set('bravo', 'bien', null, easy());
    }
    if (g.k === 'course') {
      if (W.jump) out.flags.push('saut');
      if (bad('p')) return set('attention', 'douleur', null, 'recup');
      if (tired || two('r')) return set('pause', 'fatigue', null, 'recup');
      if (!W.cdN) return set('ok', 'pratique', null, 'sortir');
      if (P.st === 'retard') return set('ok', 'patience', null, 'longue');
      return set('bravo', 'bien', null, W.cdN < 2 ? 'sortir' : 'longue');
    }
    /* regul et plan : la semaine est-elle faite? */
    if (!(W.sesP > 0) || W.ses >= W.sesP) return set('bravo', 'bien', null, bad('s') ? 'sommeil' : 'continuer');
    if (bad('p')) return set('attention', 'douleur', null, 'recup');
    const missed = !!P.miss2 || ['manque', 'baisser', 'adapter'].includes(last.c);
    if (missed && g.k === 'regul' && g.n > 1) return set('ok', 'baisser', {k: 'ses', n: g.n - 1}, 'petit');
    if (missed && g.k === 'plan') return set('ok', 'adapter', null, 'petit');
    return set('ok', 'manque', null, q.o === 'temps' ? 'court' : q.o === 'fatigue' || tired ? 'sommeil' : q.o === 'envie' || bad('v') ? 'petit' : 'seances');
  }

  /* Jalons atteints et pas encore notés. F : {okW (semaines où les séances prévues sont faites), laps (tours de rotation finis), half (moitié du programme), ci (bilans faits)} */
  function miles(g, P, F, have) {
    F = F || {}; have = have || {}; const out = [], add = id => { if (!have[id]) out.push(id); };
    if (['poids', 'force', 'course'].includes(g.k) && P && P.st !== 'debut') [25, 50, 75].forEach(n => { if (P.p >= n / 100) add('p' + n); });
    [4, 8, 12, 16, 24, 36, 52].forEach(n => { if (F.okW >= n) add('s' + n); });
    for (let i = 1; i <= Math.min(40, +F.laps || 0); i++) add('tour' + i);
    if (F.half) add('mi');
    if (F.ci >= 1) add('b1');
    if (F.ci >= 4) add('b4');
    return out;
  }
  /* Le jalon qui mérite la fête parmi les nouveaux (les autres sont notés sans bruit) */
  function topMile(L) {
    const rank = id => /^p(\d+)/.test(id) ? 300 + +id.slice(1) : /^s(\d+)/.test(id) ? 200 + +id.slice(1) : id === 'mi' ? 150 : /^tour/.test(id) ? 100 + +id.slice(4) : id === 'b4' ? 20 : 10;
    return L.slice().sort((a, b) => rank(b) - rank(a))[0] || '';
  }

  /* Rappels selon le niveau choisi : 1 doux (le bilan seulement), 2 normal (plus un point à mi-semaine), 3 serré (plus la fin de semaine et les pesées).
     o : {lv, today, wk (premier jour de la semaine en cours), due (bilan pas encore fait), k, wn, ses, sesP, d (date visée), hit, over (date passée sans y être)}
     Chaque texte doit rester vrai tant que la personne ne fait rien de plus : la liste est refaite à chaque ouverture de l'appli. */
  function notifs(o) {
    const out = [], add = (id, d, code, v) => out.push({id, d, code, ...(v || {})}); if (!o || !(o.lv > 0) || o.hit) return out;
    if (o.over) { add('ojf' + (o.d || o.wk), o.today, 'fin'); return out; } /* la date est passée : un seul mot, pour faire le point */
    const next = addD(o.wk, 7), w = o.k === 'poids' || o.k === 'maint', left = Math.max(0, (+o.sesP || 0) - (+o.ses || 0));
    if (o.due) add('ojb' + o.wk, o.today, 'bilan'); else add('ojb' + next, next, 'bilan');
    if (o.lv >= 2) {
      const mid = addD(o.wk, 3);
      if (w && o.wn < 2 && mid >= o.today) add('ojw' + o.wk, mid, 'peser', {n: +o.wn || 0});
      if (o.sesP >= 2 && o.ses < Math.ceil(o.sesP / 2) && mid >= o.today) add('ojs' + o.wk, mid, 'seances', {n: left});
      if (o.d && gap(o.today, o.d) > 7) add('ojd' + o.d, addD(o.d, -7), 'bientot');
    }
    if (o.lv >= 3) {
      const late = addD(o.wk, 5), early = addD(o.wk, 1);
      if (left > 0 && late >= o.today) add('ojs2' + o.wk, late, 'seances2', {n: left});
      if (w && !o.wn && early >= o.today) add('ojw1' + o.wk, early, 'peser1');
      if (w && o.wn < 3 && late >= o.today) add('ojw2' + o.wk, late, 'peser', {n: +o.wn || 0});
    }
    return out.sort((a, b) => a.d.localeCompare(b.d));
  }

  /* Fin d'un objectif : 'ok' atteint, 'presque' (90 % et plus), 'part' (une partie du chemin), 'debut' (presque rien) ; pct = part du chemin faite */
  function endSum(g, P) {
    const pct = Math.round(clamp(g.k === 'plan' ? (P.adh == null ? 0 : P.adh) : P.p || 0) * 100);
    return {r: P.hit ? 'ok' : pct >= 90 ? 'presque' : pct >= 15 ? 'part' : 'debut', pct: P.hit ? 100 : pct};
  }

  const API = {LIM, e1, band, runWeeks, paceWeeks, checkGoal, prog, verdict, miles, topMile, notifs, endSum, addD, gap};
  G.SuiviRules = API; if (typeof module !== 'undefined') module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
