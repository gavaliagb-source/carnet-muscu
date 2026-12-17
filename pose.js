'use strict';
/* 12.163.0 : mesure du corps pour l'analyse de technique (coach.js).
   PoseKit : charge MediaPipe Pose Landmarker (Google, Apache 2.0) à la demande ; bibliothèque dans assets/lib/pose1/ (hors FILES), modèle pris chez Google
   (storage.googleapis.com) la première fois, puis gardé par le service worker (cache « carnet-lib »). Tout tourne sur le téléphone : aucune image ne part pour ça.
   PoseRules : calculs purs (aussi `require` en Node) à partir des 33 repères par image : côté visible, répétitions, angles, balancement du buste, constats par famille d'exercice.
   PoseDraw : squelette et flèche dessinés sur la vraie image, à partir des vrais repères.
   Une image = {t: secondes, p: [[x, y, visibilité] × 33] en pixels, ou p absent si personne n'est trouvé}. Rien n'est appelé au chargement. */
const PoseRules = (() => {
  const TT = (fr, en) => typeof T === 'function' ? T(fr, en) : fr;
  const med = L => { const a = L.filter(v => v != null && !isNaN(v)).sort((x, y) => x - y); return a.length ? a[Math.floor(a.length / 2)] : NaN; };
  const pct = (L, q) => { const a = L.filter(v => v != null && !isNaN(v)).sort((x, y) => x - y); return a.length ? a[Math.min(a.length - 1, Math.max(0, Math.round(q * (a.length - 1))))] : NaN; };
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const ang = (a, b, c) => { const ux = a[0] - b[0], uy = a[1] - b[1], vx = c[0] - b[0], vy = c[1] - b[1], n = Math.hypot(ux, uy) * Math.hypot(vx, vy); return n ? Math.acos(Math.max(-1, Math.min(1, (ux * vx + uy * vy) / n))) * 180 / Math.PI : NaN; };
  /* Famille de l'exercice d'après son nom (anglais de la bibliothèque et nom affiché) */
  function kindOf(...names) {
    const n = names.filter(Boolean).join(' ').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    if (/upright row|tirage menton/.test(n)) return '';
    /* 12.165.0 : 8 familles de plus */
    if (/inverse|nordic|kick/.test(n) && /curl/.test(n)) return '';
    if (/leg curl|curl (des )?ischio|flexion (des )?jambes|hamstring curl/.test(n)) return 'legcurl';
    if (/leg extension|extension (des )?jambes|extension (des )?quadri/.test(n)) return 'legext';
    if (/calf|mollet/.test(n) && !/reverse|stretch|etirement/.test(n)) return 'calf';
    if (/leg (\w+ )?press|sled .*press|presse (a |inclinee |horizontale )?(cuisses|jambes)|presse inclinee/.test(n)) return 'legpress';
    if (/hip thrust|glute bridge|pont fessier|releve de bassin|poussee de hanche/.test(n)) return 'thrust';
    if (/lateral raise|side raise|elevations? laterales?/.test(n) && !/rear|arriere|oiseau|incline|lying|couche/.test(n)) return 'lat';
    if (/front raise|elevations? frontales?/.test(n) && !/over ?head|pullover|lateral to/.test(n)) return 'fraise';
    if (/\bdips?\b|barres paralleles/.test(n)) return 'dip';
    if (/lunge|fentes?\b|split squat|step.?up|montee sur banc/.test(n)) return 'lunge';
    if (/\brow\b|rowing|tirage horizontal/.test(n)) return 'row';
    if (/squat/.test(n)) return 'squat';
    if (/deadlift|souleve de terre|good morning|romanian/.test(n)) return 'hinge';
    if (/overhead|shoulder press|military|developpe (militaire|epaules?|arnold)|arnold/.test(n)) return 'ohp';
    if (/bench|developpe (couche|incline|decline)|chest press|push.?up|pompes?\b/.test(n)) return 'push';
    if (/pulldown|pull.?up|chin.?up|tirage (vertical|poitrine|nuque|haut)|traction/.test(n)) return 'pull';
    if (/pushdown|triceps|skull|barre au front|french press/.test(n)) return 'tri';
    if (/curl/.test(n)) return 'curl';
    /* autres développés nommés seulement « press » */
    if (/\bpress\b/.test(n) && !/pallof|squeeze|anti gravity|french/.test(n)) return /lying|incline|decline|floor|chest|hammer|close.?grip|ball/.test(n) ? 'push' : /seated|standing|push press|alternat|kettlebell|palm in|side press|cuban/.test(n) ? 'ohp' : '';
    return '';
  }
  const JN = {epaule: ['l’épaule', 'the shoulder'], coude: ['le coude', 'the elbow'], poignet: ['le poignet', 'the wrist'], hanche: ['la hanche', 'the hip'], genou: ['le genou', 'the knee'], cheville: ['la cheville', 'the ankle']};
  const JK = {epaule: 's', coude: 'e', poignet: 'w', hanche: 'h', genou: 'k', cheville: 'a'};
  function analyze(F, kind, sub) {
    const G = F.filter(f => f && f.p && f.p.length >= 33); if (G.length < 8) return null;
    const mv = L => med(G.map(f => L.reduce((a, i) => a + f.p[i][2], 0) / L.length));
    const left = mv([11, 13, 23, 25]) > mv([12, 14, 24, 26]), o = left ? 0 : 1, I = {s: 11 + o, e: 13 + o, w: 15 + o, h: 23 + o, k: 25 + o, a: 27 + o, he: 29 + o, t: 31 + o};
    const vis = i => med(G.map(f => f.p[i][2])), ok = (...L) => L.every(k => vis(I[k]) >= .5);
    if (!ok('s', 'h')) return null;
    /* lissage léger pour les angles (0,2 / 0,6 / 0,2) ; le dessin, lui, prend les repères bruts de l'image */
    const P = G.map((f, n) => { const q = {}; for (const k of Object.keys(I)) { let x = 0, y = 0, c = 0; for (let d = -1; d <= 1; d++) { const g = G[n + d]; if (g) { const w = d ? .2 : .6; x += g.p[I[k]][0] * w; y += g.p[I[k]][1] * w; c += w; } } q[k] = [x / c, y / c]; } return q; });
    const Lt = med(P.map(q => dist(q.s, q.h))) || 1;
    const dir = med(G.map((f, n) => ok('t', 'he') && vis(I.t) >= .6 ? P[n].t[0] - P[n].he[0] : f.p[0][0] - P[n].s[0])) >= 0 ? 1 : -1;
    const wide = med(G.map(f => Math.abs(f.p[11][0] - f.p[12][0]))) / Lt, view = wide < .3 ? 'side' : wide < .7 ? 'q' : 'front';
    const ser = {el: ok('e', 'w') ? P.map(q => ang(q.s, q.e, q.w)) : null, sh: ok('e') ? P.map(q => ang(q.e, q.s, q.h)) : null, hp: ok('k') ? P.map(q => ang(q.s, q.h, q.k)) : null, kn: ok('k', 'a') ? P.map(q => ang(q.h, q.k, q.a)) : null, an: kind === 'calf' && ok('k', 'a', 't') ? P.map(q => ang(q.k, q.a, q.t)) : null};
    const lean = P.map(q => Math.atan2((q.s[0] - q.h[0]) * dir, q.h[1] - q.s[1]) * 180 / Math.PI);
    /* coude par rapport à la ligne du dos : > 0 = derrière, en part de la longueur du buste */
    const eb = ok('e') ? P.map(q => { let ux = q.h[0] - q.s[0], uy = q.h[1] - q.s[1]; const n = Math.hypot(ux, uy) || 1; ux /= n; uy /= n; let nx = uy, ny = -ux; if (nx * dir < 0) { nx = -nx; ny = -ny; } return -((q.e[0] - q.s[0]) * nx + (q.e[1] - q.s[1]) * ny) / Lt; }) : null;
    const rng = {}; let drv = '', best = 0;
    for (const k of Object.keys(ser)) if (ser[k]) { const a = pct(ser[k], .04), b = pct(ser[k], .96); rng[k] = [Math.round(a), Math.round(b)]; if (b - a > best) { best = b - a; drv = k; } }
    /* 12.165.0 : l'articulation qui compte les répétitions est celle de l'exercice (les bras d'un pistol squat bougent autant que les genoux) */
    const PREF = {squat: 'kn', lunge: 'kn', legpress: 'kn', legext: 'kn', legcurl: 'kn', hinge: 'hp', thrust: 'hp', calf: 'an', lat: 'sh', fraise: 'sh', push: 'el', ohp: 'el', dip: 'el', tri: 'el', curl: 'el', row: 'el', pull: 'el'}[kind], lim = kind === 'calf' ? 12 : 25;
    if (PREF && rng[PREF] && rng[PREF][1] - rng[PREF][0] >= lim) { drv = PREF; best = rng[PREF][1] - rng[PREF][0]; }
    const out = {side: left ? 'g' : 'd', dir, view, n: G.length, Lt, I, G, P, kind: kind || '', drv: best >= lim ? drv : '', rng, lean: [Math.round(pct(lean, .04)), Math.round(pct(lean, .96))], reps: 0, flex: [], ext: [], facts: [], cands: []};
    /* répétitions : passages par la zone pliée et la zone tendue de l'articulation qui bouge le plus */
    /* 12.203.0 : sommets et creux qui s'écartent d'au moins 35 % de l'amplitude (au lieu de seuils fixes : l'installation au début, ou moins d'images par seconde sur toute la vidéo, faisaient rater les répétitions) */
    if (out.drv) { const V = ser[out.drv];
      const zig = th => { const vs = []; let mode = 0, iMax = 0, iMin = 0;
        V.forEach((v, n) => { if (v > V[iMax]) iMax = n; if (v < V[iMin]) iMin = n;
          if (mode !== -1 && V[iMax] - v >= th) { vs.push({z: 'x', n: iMax}); mode = -1; iMin = n; }
          else if (mode !== 1 && v - V[iMin] >= th) { vs.push({z: 'f', n: iMin}); mode = 1; iMax = n; } });
        const last = vs[vs.length - 1]; if (last && mode === 1 && V[iMax] - V[last.n] >= th) vs.push({z: 'x', n: iMax}); else if (last && mode === -1 && V[last.n] - V[iMin] >= th) vs.push({z: 'f', n: iMin}); return vs; };
      /* deuxième passage : un aller-retour plus petit que la moitié d'une répétition normale (à-coup, pause) ne compte pas */
      let vs = zig(Math.max(8, .35 * best)); const amp = vs.slice(1).map((x, i) => Math.abs(V[x.n] - V[vs[i].n])); if (amp.length >= 3) vs = zig(Math.max(8, .35 * best, .55 * med(amp)));
      out.flex = vs.filter(x => x.z === 'f').map(x => x.n); out.ext = vs.filter(x => x.z === 'x').map(x => x.n); out.reps = vs.length >= 2 ? Math.max(1, Math.min(out.flex.length, out.ext.length)) : 0; /* 12.165.0 : cycles complets (un départ ou un arrêt en bas n'est pas une répétition de plus) */
      const D = {fx: [], xf: []}; for (let i = 1; i < vs.length; i++) D[vs[i - 1].z + vs[i].z].push(G[vs[i].n].t - G[vs[i - 1].n].t);
      const avg = L => L.length ? L.reduce((a, b) => a + b, 0) / L.length : 0; out.tempo = {plier: avg(D.xf), tendre: avg(D.fx)}; }
    const at = L => L.map(n => G[n].t), r1 = v => { const x = (Math.round(v * 10) / 10).toFixed(1); return TT(x.replace('.', ','), x); }, N = out.reps;
    const NM = {el: TT('Coude', 'Elbow'), sh: TT('Bras par rapport au buste', 'Arm relative to torso'), hp: TT('Hanche', 'Hip'), kn: TT('Genou', 'Knee'), an: TT('Cheville', 'Ankle')};
    const fr = kind === 'lat'; /* élévations latérales : la vue de face est la bonne */
    out.facts.push(fr ? TT(`Vue : ${view === 'front' ? 'de face ou de dos (bonne vue pour cet exercice)' : 'de côté ou de trois quarts (hauteur des bras approximative)'}, côté ${left ? 'gauche' : 'droit'} visible`, `View: ${view === 'front' ? 'front or back (right view for this exercise)' : 'side or three-quarter (arm height approximate)'}, ${left ? 'left' : 'right'} side visible`) : TT(`Vue : ${view === 'side' ? 'de côté' : view === 'q' ? 'de trois quarts (mesures approximatives)' : 'de face ou de dos (angles peu fiables)'}, côté ${left ? 'gauche' : 'droit'} visible`, `View: ${view === 'side' ? 'side-on' : view === 'q' ? 'three-quarter (approximate measures)' : 'front or back (angles unreliable)'}, ${left ? 'left' : 'right'} side visible`));
    if (N) out.facts.push(TT(`${N} répétition${N > 1 ? 's' : ''} comptée${N > 1 ? 's' : ''}`, `${N} rep${N > 1 ? 's' : ''} counted`));
    for (const k of Object.keys(rng)) if (rng[k][1] - rng[k][0] >= 20) out.facts.push(TT(`${NM[k]} : de ${rng[k][0]}° à ${rng[k][1]}°`, `${NM[k]}: from ${rng[k][0]}° to ${rng[k][1]}°`));
    const sw = out.lean[1] - out.lean[0]; out.swing = sw;
    out.facts.push(TT(`Buste : bouge de ${sw}° pendant le mouvement`, `Torso: moves ${sw}° during the movement`));
    if (out.tempo && N) out.facts.push(TT(`Tempo moyen : ${r1(out.tempo.plier)} s pour plier, ${r1(out.tempo.tendre)} s pour tendre`, `Average tempo: ${r1(out.tempo.plier)} s to bend, ${r1(out.tempo.tendre)} s to extend`));
    if (out.drv && out.flex.length > 1) { const V = out.flex.map(n => ser[out.drv][n]), d = Math.max(...V) - Math.min(...V); if (d > 15) out.facts.push(TT(`Amplitude inégale d'une répétition à l'autre (${Math.round(d)}° d'écart)`, `Uneven range from rep to rep (${Math.round(d)}° apart)`)); }
    /* Constats mesurés par famille. Vue de face : aucun (les angles ne veulent rien dire). */
    const C = (joint, dir2, n, fr, en) => out.cands.push({joint, dir: dir2, t: G[n].t, n, end: out.flex.includes(n) ? 'B' : 'A', titre: TT(fr[0], en[0]), constat: TT(fr[1], en[1]), conseil: TT(fr[2], en[2])});
    const all = (L, f) => L.length > 0 && L.every(f), mid = L => L[Math.floor(L.length / 2)], reps = TT(`aux ${N} répétitions`, `on all ${N} reps`);
    const swingC = lim => { if (sw > lim && out.flex.length) C('epaule', '', mid(out.flex), ['Garde le buste plus fixe', `Ton buste bouge de ${sw}° à chaque répétition.`, 'Laisse le buste presque immobile : le mouvement vient des bras et du dos, pas de l’élan.'], ['Keep your torso steadier', `Your torso moves ${sw}° on each rep.`, 'Keep your torso almost still: the movement comes from your arms and back, not momentum.']); };
    if (N && (view !== 'front' || fr)) {
      const el = ser.el, sh = ser.sh, kn = ser.kn, hp = ser.hp;
      if (kind === 'row' && eb && el) {
        if (all(out.flex, n => eb[n] < -.02)) C('coude', 'arriere', mid(out.flex), ['Tire le coude plus loin', `À la fin du tirage, ton coude reste devant la ligne de ton dos (${reps}).`, 'Amène le coude un peu derrière toi, sans monter l’épaule.'], ['Pull your elbow further back', `At the end of the pull, your elbow stays in front of your back line (${reps}).`, 'Bring your elbow a bit behind you, without shrugging.']);
        if (all(out.ext, n => el[n] < 150)) C('coude', 'avant', mid(out.ext), ['Allonge plus les bras au retour', `Au retour, ton coude reste plié (${Math.round(Math.max(...out.ext.map(n => el[n])))}° au plus).`, 'Laisse les bras s’allonger presque au bout, en contrôle.'], ['Reach further on the way back', `On the way back your elbow stays bent (${Math.round(Math.max(...out.ext.map(n => el[n])))}° at most).`, 'Let your arms reach almost straight, under control.']);
        swingC(25);
      } else if (kind === 'squat' && kn) {
        const B = out.drv === 'kn' || out.drv === 'hp' ? out.flex : [], th = med(P.map(q => dist(q.h, q.k))) || 1;
        if (all(B, n => (P[n].k[1] - P[n].h[1]) / th > .15 && kn[n] > 95)) C('hanche', 'bas', mid(B), ['Descends un peu plus bas', `En bas, ta hanche reste au-dessus de ton genou (${reps}).`, 'Si ça ne fait pas mal, descends jusqu’à ce que la hanche arrive à la hauteur du genou.'], ['Go a little deeper', `At the bottom, your hip stays above your knee (${reps}).`, 'If it doesn’t hurt, go down until your hip reaches knee height.']);
        if (all(B, n => lean[n] > 55)) C('epaule', 'haut', mid(B), ['Redresse un peu le buste', `En bas, ton buste est penché de ${Math.round(Math.max(...B.map(n => lean[n])))}°.`, 'Garde la poitrine plus haute en descendant.'], ['Keep your chest up', `At the bottom, your torso leans ${Math.round(Math.max(...B.map(n => lean[n])))}°.`, 'Keep your chest higher on the way down.']);
      } else if (kind === 'hinge' && hp) {
        const top = out.drv === 'hp' ? out.ext : [];
        if (all(top, n => hp[n] < 160)) C('hanche', 'avant', mid(top), ['Finis bien debout', `En haut, ta hanche reste pliée (${Math.round(Math.max(...top.map(n => hp[n])))}°).`, 'Termine chaque répétition debout, hanches en avant, sans te cambrer.'], ['Finish standing tall', `At the top your hip stays bent (${Math.round(Math.max(...top.map(n => hp[n])))}°).`, 'End each rep standing tall, hips forward, without leaning back.']);
      } else if ((kind === 'push' || kind === 'ohp' || kind === 'dip') && el) {
        if (all(out.ext, n => el[n] < 150)) C('coude', kind === 'ohp' ? 'haut' : '', mid(out.ext), ['Tends plus les bras', `Au bout de la poussée, ton coude reste plié (${Math.round(Math.max(...out.ext.map(n => el[n])))}°).`, 'Pousse jusqu’à avoir les bras presque tendus.'], ['Extend your arms more', `At the end of the press your elbow stays bent (${Math.round(Math.max(...out.ext.map(n => el[n])))}°).`, 'Press until your arms are almost straight.']);
        if (all(out.flex, n => el[n] > 105)) C('coude', 'bas', mid(out.flex), ['Descends plus bas', `En bas, ton coude ne plie qu’à ${Math.round(Math.min(...out.flex.map(n => el[n])))}°.`, 'Descends la charge plus bas, en contrôle, si tes épaules le permettent.'], ['Lower further', `At the bottom your elbow only bends to ${Math.round(Math.min(...out.flex.map(n => el[n])))}°.`, 'Lower the weight further, under control, if your shoulders allow it.']);
        if (kind === 'ohp' && out.lean[0] < -15) C('hanche', 'avant', mid(out.ext), ['Reste droit', `Ton buste part de ${-out.lean[0]}° vers l’arrière.`, 'Serre les abdos et les fessiers pour ne pas te cambrer.'], ['Stay upright', `Your torso leans ${-out.lean[0]}° backward.`, 'Brace your abs and glutes so you don’t arch back.']);
      } else if (kind === 'curl' && el && sh) {
        if (rng.sh[1] - rng.sh[0] > 30) C('coude', '', mid(out.flex), ['Garde le coude près du corps', `Le haut de ton bras bouge de ${rng.sh[1] - rng.sh[0]}°.`, 'Colle le coude contre tes côtes : seul l’avant-bras bouge.'], ['Keep your elbow by your side', `Your upper arm moves ${rng.sh[1] - rng.sh[0]}°.`, 'Pin your elbow to your ribs: only the forearm moves.']);
        if (all(out.ext, n => el[n] < 140)) C('poignet', 'bas', mid(out.ext), ['Descends jusqu’en bas', `En bas, ton coude reste plié (${Math.round(Math.max(...out.ext.map(n => el[n])))}°).`, 'Allonge presque complètement le bras à chaque répétition.'], ['Lower all the way', `At the bottom your elbow stays bent (${Math.round(Math.max(...out.ext.map(n => el[n])))}°).`, 'Straighten your arm almost fully on each rep.']);
        swingC(15);
      } else if (kind === 'tri' && el && sh) {
        if (rng.sh[1] - rng.sh[0] > 25) C('coude', '', mid(out.flex), ['Garde le haut du bras fixe', `Le haut de ton bras bouge de ${rng.sh[1] - rng.sh[0]}°.`, 'Bloque le coude : seul l’avant-bras bouge.'], ['Keep your upper arm still', `Your upper arm moves ${rng.sh[1] - rng.sh[0]}°.`, 'Lock your elbow in place: only the forearm moves.']);
        if (all(out.ext, n => el[n] < 155)) C('poignet', '', mid(out.ext), ['Tends les bras au bout', `Au bout, ton coude reste plié (${Math.round(Math.max(...out.ext.map(n => el[n])))}°).`, 'Finis chaque répétition bras presque tendus.'], ['Lock out at the end', `At the end your elbow stays bent (${Math.round(Math.max(...out.ext.map(n => el[n])))}°).`, 'Finish each rep with your arms almost straight.']);
      } else if (kind === 'lunge' && kn) {
        /* les deux genoux plient vers 90° dans une fente : on lit le genou visible, quelle que soit la jambe devant */
        const B = out.drv === 'kn' || out.drv === 'hp' ? out.flex : [];
        if (all(B, n => kn[n] > 115)) C('hanche', 'bas', mid(B), ['Descends un peu plus bas', `En bas, ton genou ne plie qu’à ${Math.round(Math.min(...B.map(n => kn[n])))}° (${reps}).`, 'Si ça ne fait pas mal, descends jusqu’à ce que les genoux soient pliés à peu près à angle droit.'], ['Go a little lower', `At the bottom your knee only bends to ${Math.round(Math.min(...B.map(n => kn[n])))}° (${reps}).`, 'If it doesn’t hurt, go down until your knees are bent to about a right angle.']);
        if (all(B, n => lean[n] > 45)) C('epaule', 'haut', mid(B), ['Redresse un peu le buste', `En bas, ton buste est penché de ${Math.round(Math.max(...B.map(n => lean[n])))}°.`, 'Garde la poitrine plus haute en descendant.'], ['Keep your chest up', `At the bottom your torso leans ${Math.round(Math.max(...B.map(n => lean[n])))}°.`, 'Keep your chest higher on the way down.']);
      } else if (kind === 'legpress' && kn) {
        if (all(out.flex, n => kn[n] > 110)) C('genou', '', mid(out.flex), ['Descends un peu plus', `En bas, ton genou ne plie qu’à ${Math.round(Math.min(...out.flex.map(n => kn[n])))}°.`, 'Si ça ne fait pas mal et que ton bas du dos reste collé au dossier, laisse la charge descendre un peu plus.'], ['Lower a little further', `At the bottom your knee only bends to ${Math.round(Math.min(...out.flex.map(n => kn[n])))}°.`, 'If it doesn’t hurt and your lower back stays on the pad, let the weight come down a little further.']);
      } else if (kind === 'thrust' && hp) {
        if (all(out.ext, n => hp[n] < 160)) C('hanche', 'haut', mid(out.ext), ['Monte les hanches plus haut', `En haut, ta hanche reste pliée (${Math.round(Math.max(...out.ext.map(n => hp[n])))}°).`, 'Pousse jusqu’à ce que les épaules, les hanches et les genoux soient presque alignés, en serrant les fessiers.'], ['Drive your hips higher', `At the top your hip stays bent (${Math.round(Math.max(...out.ext.map(n => hp[n])))}°).`, 'Push until your shoulders, hips and knees are almost in line, squeezing your glutes.']);
      } else if ((kind === 'lat' && view === 'front' || kind === 'fraise' && view !== 'front') && sh && out.drv === 'sh') {
        const T2 = out.ext.map(n => sh[n]);
        if (all(out.ext, n => sh[n] < 65)) C('coude', 'haut', mid(out.ext), ['Monte un peu plus haut', `En haut, ton bras s’arrête à ${Math.round(Math.max(...T2))}° du corps.`, 'Monte les bras jusqu’à la hauteur des épaules, sans hausser les épaules.'], ['Raise a little higher', `At the top your arm stops at ${Math.round(Math.max(...T2))}° from your body.`, 'Raise your arms to shoulder height, without shrugging.']);
        if (all(out.ext, n => sh[n] > 115)) C('coude', 'bas', mid(out.ext), ['Arrête à hauteur d’épaule', `En haut, ton bras monte à ${Math.round(Math.min(...T2))}° du corps.`, 'Arrête quand les bras sont à la hauteur des épaules : plus haut, ce sont surtout les trapèzes qui travaillent.'], ['Stop at shoulder height', `At the top your arm reaches ${Math.round(Math.min(...T2))}° from your body.`, 'Stop when your arms reach shoulder height: higher up, it’s mostly your traps working.']);
        if (kind === 'fraise') swingC(15);
      } else if (kind === 'calf' && ser.an && out.drv === 'an') {
        if (rng.an[1] - rng.an[0] < 25) C('cheville', 'haut', mid(out.ext.length ? out.ext : out.flex), ['Fais toute l’amplitude', `Ta cheville ne bouge que de ${rng.an[1] - rng.an[0]}°.`, 'Laisse le talon descendre bien bas, puis monte le plus haut possible sur la pointe des pieds.'], ['Use the full range', `Your ankle only moves ${rng.an[1] - rng.an[0]}°.`, 'Let your heel drop low, then rise as high as you can onto your toes.']);
      } else if (kind === 'legcurl' && kn && out.drv === 'kn') {
        if (all(out.flex, n => kn[n] > 95)) C('cheville', '', mid(out.flex), ['Plie un peu plus', `Au bout du mouvement, ton genou ne plie qu’à ${Math.round(Math.min(...out.flex.map(n => kn[n])))}°.`, 'Ramène le talon plus près des fesses, en contrôle.'], ['Curl a little further', `At the end of the curl your knee only bends to ${Math.round(Math.min(...out.flex.map(n => kn[n])))}°.`, 'Bring your heel closer to your glutes, under control.']);
        if (all(out.ext, n => kn[n] < 145)) C('cheville', '', mid(out.ext), ['Allonge plus au retour', `Au retour, ton genou reste plié (${Math.round(Math.max(...out.ext.map(n => kn[n])))}°).`, 'Laisse la jambe s’allonger presque au bout avant de remonter.'], ['Straighten more on the way back', `On the way back your knee stays bent (${Math.round(Math.max(...out.ext.map(n => kn[n])))}°).`, 'Let your leg straighten almost fully before curling again.']);
      } else if (kind === 'legext' && kn && out.drv === 'kn') {
        if (all(out.ext, n => kn[n] < 160)) C('cheville', 'haut', mid(out.ext), ['Tends complètement la jambe', `En haut, ton genou reste plié (${Math.round(Math.max(...out.ext.map(n => kn[n])))}°).`, 'Monte jusqu’à avoir la jambe presque droite et garde une seconde en haut.'], ['Fully straighten your leg', `At the top your knee stays bent (${Math.round(Math.max(...out.ext.map(n => kn[n])))}°).`, 'Lift until your leg is almost straight and hold for a second at the top.']);
      } else if (kind === 'pull' && el) {
        if (all(out.ext, n => el[n] < 150)) C('coude', 'haut', mid(out.ext), ['Allonge les bras en haut', `En haut, ton coude reste plié (${Math.round(Math.max(...out.ext.map(n => el[n])))}°).`, 'Laisse les bras s’allonger presque au bout, en contrôle.'], ['Reach up fully', `At the top your elbow stays bent (${Math.round(Math.max(...out.ext.map(n => el[n])))}°).`, 'Let your arms reach almost straight, under control.']);
        swingC(25);
      }
    }
    /* 12.165.0 : profondeur mesurée atteinte à chaque répétition (pour contredire « descends plus bas ») */
    if (N && view !== 'front' && out.flex.length) { const th = med(P.map(q => dist(q.h, q.k))) || 1;
      if ((kind === 'squat') && ser.kn) out.deep = out.flex.every(n => (P[n].k[1] - P[n].h[1]) / th <= .05 || ser.kn[n] <= 85); /* genou très plié = assez bas, même si la hanche paraît au-dessus (pistol) */
      else if ((kind === 'lunge' || kind === 'legpress') && ser.kn) out.deep = out.flex.every(n => ser.kn[n] <= 100);
      else if ((kind === 'push' || kind === 'dip') && ser.el) out.deep = out.flex.every(n => ser.el[n] <= 95); }
    out.ser = ser; out.leanS = lean; out.eb = eb; out.flexT = at(out.flex); out.extT = at(out.ext);
    /* 12.164.0 : hauteur de la hanche par rapport à la cheville ou au genou (assis = elle ne bouge presque pas) et zone des répétitions.
       S'installer ou se relever à la fin n'est pas une répétition : hors zone, rien n'est mesuré ni montré à l'IA (le père se relevait à la fin : « décolle du siège »). */
    const fx = vis(I.a) >= .6 ? 'a' : ok('k') ? 'k' : '', raw = fx ? P.map(q => (q[fx][1] - q.h[1]) / Lt) : null, hk = raw && raw.map((v, n) => med(raw.slice(Math.max(0, n - 2), n + 3))); /* cheville (sinon genou) : fixe quand on est assis ; médiane sur 5 images contre les repères qui sautent */ out.zone = [G[0].t, G[G.length - 1].t];
    if (N >= 2 && out.flex.length) { const ev = out.flex.concat(out.ext).sort((a, b) => a - b), c0 = out.flex[0], c1 = out.flex[out.flex.length - 1], core = hk ? hk.slice(c0, c1 + 1) : [];
      const lo = pct(core, .04) - .1, hi = pct(core, .96) + .1, keep = n => !hk || (hk[n] >= lo && hk[n] <= hi);
      let z0 = c0, z1 = c1; while (z0 > 0 && G[z0 - 1].t >= G[ev[0]].t - .6 && keep(z0 - 1)) z0--; while (z1 < G.length - 1 && G[z1 + 1].t <= G[ev[ev.length - 1]].t + .6 && keep(z1 + 1)) z1++;
      if (hk) out.hkS = Math.round((pct(core, .96) - pct(core, .04)) * 100) / 100;
      if (!sub && (G[z0].t - G[0].t > .7 || G[G.length - 1].t - G[z1].t > .7) && z1 - z0 >= 7) { const B = analyze(G.slice(z0, z1 + 1), kind, 1); if (B && B.reps >= 2) { B.zone = [G[z0].t, G[z1].t]; B.cut = 1; B.full = [G[0].t, G[G.length - 1].t];
        B.facts.splice(1, 0, TT(`Répétitions entre ${r1(B.zone[0])} s et ${r1(B.zone[1])} s ; le reste de la vidéo (s'installer, se relever) n'est pas jugé`, `Reps between ${r1(B.zone[0])} s and ${r1(B.zone[1])} s; the rest of the video (getting set, standing up) isn't judged`)); return B; } } }
    out.seatOk = !!(hk && out.hkS != null && out.hkS < .22 && N >= 2 && ['row', 'pull', 'push', 'ohp', 'curl', 'tri'].includes(kind));
    if (out.seatOk) out.facts.push(TT(`Hanche : reste à la même hauteur par rapport aux jambes pendant les répétitions (le bassin ne décolle pas)`, `Hip: stays at the same height relative to the legs during the reps (the hips don't lift)`));
    return out;
  }
  /* Image la plus proche d'un moment, parmi celles où le corps est trouvé */
  /* 12.164.0 : une phrase de l'IA que les mesures contredisent (siège, élan, bras pas tendus). '' = rien à redire */
  function contra(A, txt) {
    if (!A || !A.reps || A.view === 'front' && A.kind !== 'lat') return ''; const s = String(txt || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    if (A.seatOk && /assis|siege|banc|decoll|fesse|bassin (monte|se leve|quitte)|seat|bench|lift(s|ing)? (off|up from)|butt|hips? (rise|lift|come up)/.test(s)) return 'seat';
    if (A.swing < 15 && A.kind !== 'hinge' && /elan|balanc|bascul|momentum|swing|jerk|a-coup|to-and-fro/.test(s)) return 'swing';
    if (A.deep && /descend\w* (encore |un peu )?(plus|davantage) (bas|loin)|plus profond|pas assez (bas|profond)|go (a little )?(deeper|lower)|(squat|lower) deeper|not (going )?deep enough|more depth/.test(s)) return 'depth';
    const kt = A.rng.kn && A.rng.kn[1]; if (A.kind === 'legext' && kt >= 165 && /(tend|allonge)\w* (plus|davantage|completement|bien|la jambe|les jambes)|straighten (more|fully|your leg)|extend (more|fully|your leg)|full extension|lock ?out/.test(s)) return 'ext';
    const top = A.rng.el && A.rng.el[1]; if (top >= 155 && ['row', 'pull', 'push', 'ohp', 'tri', 'dip'].includes(A.kind) && /(tend|allonge)\w* (plus|davantage|completement|bien|les bras)|bras (restent |reste )?plies|reach (further|fully|up)|straighten (more|fully|your arms)|extend (more|fully|your arms)|full extension|lock ?out/.test(s)) return 'ext';
    return '';
  }
  const near = (A, t) => A.G.reduce((a, f, n) => Math.abs(f.t - t) < Math.abs(A.G[a].t - t) ? n : a, 0);
  return {analyze, kindOf, near, ang, contra, JN, JK};
})();
const PoseDraw = (() => {
  const seg = [['s', 'e'], ['e', 'w'], ['s', 'h'], ['h', 'k'], ['k', 'a']];
  /* Dessine l'image n de l'analyse A dans le canvas : squelette du côté visible, puis flèche (joint + direction) ou cercle */
  function frame(cv, img, A, n, o = {}) {
    const g = cv.getContext('2d'), w = cv.width, h = cv.height, f = A.G[n], k = w / (o.w || w), u = Math.max(2, A.Lt * k * .035), col = o.color || '#38bdf8';
    g.drawImage(img, 0, 0, w, h); g.lineCap = 'round'; g.lineJoin = 'round';
    const pt = j => [f.p[A.I[j]][0] * k, f.p[A.I[j]][1] * k], seen = j => f.p[A.I[j]][2] >= .5;
    for (const pass of [0, 1]) for (const [a, b] of seg) { if (!seen(a) || !seen(b)) continue; g.strokeStyle = pass ? col : '#0b0d11'; g.lineWidth = pass ? u : u * 1.9; g.beginPath(); g.moveTo(...pt(a)); g.lineTo(...pt(b)); g.stroke(); }
    for (const j of ['s', 'e', 'w', 'h', 'k', 'a']) { if (!seen(j)) continue; g.fillStyle = '#0b0d11'; g.beginPath(); g.arc(...pt(j), u * 1.5, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(...pt(j), u, 0, 7); g.fill(); }
    const jk = PoseRules.JK[o.joint]; if (!jk || !seen(jk)) return false;
    const [x, y] = pt(jk), L = A.Lt * k, V = {avant: [A.dir, 0], arriere: [-A.dir, 0], haut: [0, -1], bas: [0, 1]}[o.dir], hot = '#f97316';
    if (!V) { for (const pass of [0, 1]) { g.strokeStyle = pass ? hot : '#0b0d11'; g.lineWidth = pass ? u * 1.3 : u * 2.4; g.beginPath(); g.arc(x, y, L * .2, 0, 7); g.stroke(); } return true; }
    const x0 = x + V[0] * L * .1, y0 = y + V[1] * L * .1, x1 = x + V[0] * L * .62, y1 = y + V[1] * L * .62, hd = L * .2, px = -V[1], py = V[0];
    for (const pass of [0, 1]) { const e = pass ? 0 : u * .7; g.strokeStyle = g.fillStyle = pass ? hot : '#0b0d11'; g.lineWidth = (pass ? u * 1.8 : u * 3.2);
      g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1 - V[0] * hd * .6, y1 - V[1] * hd * .6); g.stroke();
      g.beginPath(); g.moveTo(x1 + V[0] * e, y1 + V[1] * e); g.lineTo(x1 - V[0] * hd + px * (hd * .62 + e), y1 - V[1] * hd + py * (hd * .62 + e)); g.lineTo(x1 - V[0] * hd - px * (hd * .62 + e), y1 - V[1] * hd - py * (hd * .62 + e)); g.closePath(); g.fill(); }
    return true;
  }
  return {frame};
})();
const PoseKit = (() => {
  const DIR = 'assets/lib/pose1/', MODEL = 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/1/pose_landmarker_full.task';
  let P = null, bad = 0;
  /* Rend {detect(canvas, ms) → repères en pixels ou null, close()} ; null si l'outil ne peut pas se charger (l'analyse continue sans mesures) */
  function load(ms = 45000) {
    if (bad > Date.now()) return Promise.resolve(null);
    if (!P) P = (async () => { const V = await import(new URL(DIR + 'vision_bundle.mjs', location.href).href), fs = {wasmLoaderPath: DIR + 'vision_wasm_internal.js', wasmBinaryPath: DIR + 'vision_wasm_internal.wasm'};
      const mk = d => V.PoseLandmarker.createFromOptions(fs, {baseOptions: {modelAssetPath: (typeof window !== 'undefined' && window.POSE_MODEL) || MODEL, delegate: d}, runningMode: 'IMAGE', numPoses: 1}); /* 12.163.2 : chaque image analysée seule : en mode VIDEO, le lissage d'une image à l'autre mettait le squelette en retard sur un mouvement rapide */
      let L; try { L = await mk('GPU'); } catch (e) { L = await mk('CPU'); }
      return {detect(cv) { const r = L.detect(cv), m = r && r.landmarks && r.landmarks[0]; return m && m.length >= 33 ? m.map(l => [l.x * cv.width, l.y * cv.height, l.visibility == null ? 1 : l.visibility]) : null; }, close() {}}; })();
    return Promise.race([P, new Promise((_, no) => setTimeout(() => no(new Error('délai')), ms))]).catch(() => { P = null; bad = Date.now() + 10 * 60000; return null; });
  }
  /* 12.203.0 : en direct devant la caméra (gage-cam.js) : mode VIDEO, qui suit le corps d'une image à l'autre. Rend {detect(canvas, ms) → {p: repères en pixels, w: repères 3D en mètres} ou null, close()} */
  async function live(ms = 60000) {
    const go = (async () => { const V = await import(new URL(DIR + 'vision_bundle.mjs', location.href).href), fs = {wasmLoaderPath: DIR + 'vision_wasm_internal.js', wasmBinaryPath: DIR + 'vision_wasm_internal.wasm'};
      const mk = (d, all) => V.PoseLandmarker.createFromOptions(fs, {baseOptions: {modelAssetPath: window.POSE_MODEL || MODEL, delegate: d}, runningMode: all ? 'IMAGE' : 'VIDEO', numPoses: all ? 4 : 1});
      let L, A = null, last = 0; try { L = await mk('GPU'); } catch (e) { L = await mk('CPU'); }
      try { A = await mk('GPU', 1); } catch (e) { try { A = await mk('CPU', 1); } catch (x) {} }
      return {detect(cv, t) { last = Math.max(last + 1, Math.round(t)); const r = L.detectForVideo(cv, last), m = r && r.landmarks && r.landmarks[0], w = r && r.worldLandmarks && r.worldLandmarks[0]; return m && w && m.length >= 33 && w.length >= 33 ? {p: m.map(l => [l.x * cv.width, l.y * cv.height, l.visibility == null ? 1 : l.visibility]), w: w.map(l => [l.x, l.y, l.z])} : null; },
        /* tout le monde dans l'image, regardée à neuf (le suivi, lui, reste accroché à la première personne vue) ; [] si impossible */
        all(cv) { const r = A && A.detect(cv); return r ? r.landmarks.filter(m => m.length >= 33).map(m => m.map(l => [l.x * cv.width, l.y * cv.height, l.visibility == null ? 1 : l.visibility])) : []; },
        close() { for (const x of [L, A]) try { if (x) x.close(); } catch (e) {} }}; })();
    let to = 0; try { return await Promise.race([go, new Promise((_, no) => { to = setTimeout(() => { go.then(x => x.close(), () => {}); no(new Error('délai')); }, ms); })]); } finally { clearTimeout(to); }
  }
  return {load, live, MODEL, DIR};
})();
if (typeof module === 'object' && module.exports) module.exports = {PoseRules, PoseDraw};
