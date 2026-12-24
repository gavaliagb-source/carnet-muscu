'use strict';
/* 12.203.0 : faire son gage devant la caméra. L'appli compte à voix haute (1, 2, 3…) et valide le gage toute seule.
   Tout se passe dans le téléphone : aucune image gardée ni envoyée. Chargé avant index.html : rien ne doit l'appeler au chargement.
   GageCount (pur, testé en Node) : make(genre) → {push(ms, p, w) → état}. p = repères [x, y, visible], w = repères 3D en mètres (PoseKit.live). */
const GageCount = (() => {
  const KIND = {pu10: 'push', pu20: 'push', sq30: 'squat', lu20: 'lunge', bu10: 'burpee', pl60: 'plank'};
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], len = v => Math.hypot(v[0], v[1], v[2]) || 1e-6;
  const ang = (a, b, c) => { const u = sub(a, b), v = sub(c, b); return Math.acos(Math.max(-1, Math.min(1, (u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / len(u) / len(v)))) * 180 / Math.PI; };
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], avg = L => L.reduce((a, x) => a + x, 0) / L.length;
  /* Mesures d'une image : tilt = buste par rapport à la verticale (0 debout, 90 à l'horizontale), angles moyens des côtés bien visibles */
  function read(p, w) {
    const sh = mid(w[11], w[12]), hp = mid(w[23], w[24]), t = sub(sh, hp), T = len(t), seen = (...L) => L.every(i => p[i][2] >= .5);
    const sides = L => [0, 1].filter(o => seen(...L.map(i => i + o))), A = (S, a, b, c) => S.length ? avg(S.map(o => ang(w[a + o], w[b + o], w[c + o]))) : null;
    let arm = sides([11, 13, 15]); const av = o => Math.min(p[13 + o][2], p[15 + o][2]); if (arm.length > 1 && Math.abs(av(0) - av(1)) > .05) arm = [av(0) > av(1) ? 0 : 1]; /* de côté, le bras caché est deviné trop tendu : on garde celui qu'on voit le mieux */
    const leg = sides([23, 25, 27]), low = i => arm.length ? avg(arm.map(o => w[i + o][1] - w[11 + o][1])) / T : 0;
    return {tilt: Math.acos(Math.max(-1, Math.min(1, -t[1] / T))) * 180 / Math.PI, arm: arm.length, leg: leg.length, el: A(arm, 11, 13, 15), kn: A(leg, 23, 25, 27), hip: A(sides([11, 23, 25]), 11, 23, 25),
      split: Math.abs(ang(w[11], w[23], w[25]) - ang(w[12], w[24], w[26])), wrist: low(15), elbow: low(13)};
  }
  /* Seuils : mesurés avec le vrai modèle (pompe : environ 106° en bas, 155° en haut ; squat et fente : 65 à 108° en bas, 165° en haut) */
  const R = {
    push: {ok: (m, on) => m.arm && m.tilt > (on ? 33 : 45) && m.wrist > .2, /* de face, bras tendus, le buste mesure 40 à 50° : plus de marge une fois en position (vidéo du propriétaire, 12.209.0) */ a: m => m.el, down: 122, half: 137, up: 142},
    squat: {ok: m => m.leg && m.tilt < 65, a: m => m.kn, down: 110, half: 135, up: 148},
    lunge: {ok: m => m.leg && m.tilt < 50, a: m => m.kn, down: 112, half: 135, up: 148}
  };
  function make(kind) {
    let n = 0, st = '', lo = 999, split = 0, tUp = 0, tPrev = 0, tOk = 0, body = 0, buf = [], zone = '', zn = 0, slow = false, gap = 0, tBad = 0, rdy = 0;
    const steady = z => { if (z === zone) zn++; else { zone = z; zn = 1; } return zn >= (slow ? 1 : 2) ? z : ''; }; /* 2 images de suite : un repère qui saute ne compte pas ; téléphone lent (moins de 6 images par seconde) : chaque image compte */
    const out = (hint, hit) => ({n: kind === 'plank' ? Math.floor(n + 1e-6) : n, hint: hint || '', hit: !!hit, ready: st !== ''});
    const lost = t => { tBad = tBad || t; if (t - tBad > 800 && kind !== 'burpee' && kind !== 'plank') { st = ''; lo = 999; split = 0; } }; /* 12.209.0 : position quittée : on repart à neuf, sans « Descends plus bas » pendant qu'on se replace */
    return {push(t, p, w) {
      const dt = tPrev ? Math.min(600, t - tPrev) : 0; tPrev = t; if (dt) { gap = gap ? gap * .7 + dt * .3 : dt; slow = gap > 160; }
      if (!p || !w) { lost(t); buf = []; zone = ''; zn = 0; if (t - body > 1500) return out('body'); return out(''); }
      const m = read(p, w); body = t;
      if (kind === 'plank') { const ok = m.arm && m.tilt > 55 && m.elbow > .28 && m.hip != null && m.hip > 142 && (m.kn == null || m.kn > 138);
        if (ok) { const was = Math.floor(n + 1e-6); if (tOk && t - tOk < 900) n += (t - tOk) / 1000; tOk = t; st = 'up'; return out('', Math.floor(n + 1e-6) > was); }
        return out(tOk && t - tOk < 900 ? '' : m.tilt <= 55 || m.elbow <= .28 ? 'plank' : 'straight'); }
      if (kind === 'burpee') { const z = steady(m.tilt < 40 && m.leg && m.kn > 142 ? 'stand' : m.tilt > 58 && m.arm && m.wrist > .25 && m.hip != null && m.hip > 130 ? 'floor' : '');
        if (z === 'stand') { if (st === 'floor' && t - tUp > 900) { n++; st = 'stand'; tUp = t; return out('', true); } if (st !== 'floor') { st = 'stand'; tUp = tUp || t; } return out(st === 'stand' ? 'floor' : ''); }
        if (z === 'floor' && st === 'stand') st = 'floor'; return out(!st ? 'stand' : st === 'floor' ? 'stand' : 'floor'); }
      const r = R[kind]; if (!r || !r.ok(m, st !== '')) { lost(t); buf = []; zone = ''; zn = 0; return out(kind === 'push' ? (m.arm ? 'push' : 'body') : m.leg ? 'stand' : 'legs'); }
      tBad = 0; buf.push(r.a(m)); while (buf.length > (slow ? 1 : 3)) buf.shift(); const a = buf.slice().sort((x, y) => x - y)[Math.floor(buf.length / 2)];
      const z = steady(a < r.down ? 'down' : a > r.up ? 'up' : 'mid');
      if (a < lo) { lo = a; } if (a < r.down) split = Math.max(split, m.split);
      if (z === 'down' && st === 'up') { st = 'down'; }
      else if (z === 'up') { const was = st, low = lo, sp = split; lo = 999; split = 0;
        if (was === 'down') { st = 'up'; if (kind === 'lunge' && sp < 22) { tUp = t; return out('split'); } if (t - tUp < 450) return out(''); n++; tUp = t; return out('', true); }
        st = 'up'; if (!was) { tUp = t - 450; rdy = t; } if (was && t - rdy > 700 && low < r.half) return out('low'); }
      return out(st ? '' : kind === 'push' ? 'up' : 'stand');
    }, get n() { return kind === 'plank' ? Math.floor(n + 1e-6) : n; }};
  }
  /* 12.209.0 : qui est le joueur ? La personne la plus grande et la plus au centre de l'image. box = taille et place d'une personne ; better = celle qu'il faut suivre à la place de l'actuelle, ou null */
  function box(p, W, H) {
    const v = p.filter(q => q[2] >= .5); if (v.length < 4) return null; const x = v.map(q => q[0]), y = v.map(q => q[1]), x0 = Math.min(...x), x1 = Math.max(...x), y0 = Math.min(...y), y1 = Math.max(...y);
    const cx = (p[11][0] + p[12][0] + p[23][0] + p[24][0]) / 4, cy = (p[11][1] + p[12][1] + p[23][1] + p[24][1]) / 4;
    return {x0, x1, y0, y1, cx, cy, ext: Math.max((x1 - x0) / W, (y1 - y0) / H), big: Math.max(x1 - x0, y1 - y0), sc: Math.sqrt((x1 - x0) * (y1 - y0)) * (1 - Math.min(1, Math.abs(cx / W - .5) * 2) * .5)};
  }
  function better(cur, list, W, H) {
    const c = cur && box(cur, W, H), b = list.map(p => box(p, W, H)).filter(Boolean).sort((a, z) => z.sc - a.sc)[0]; if (!b) return null; if (!c) return b;
    return Math.hypot(b.cx - c.cx, b.cy - c.cy) > .3 * b.big && b.sc > 1.35 * c.sc ? b : null;
  }
  return {KIND, make, read, box, better};
})();
if (typeof module === 'object' && module.exports) module.exports = {GageCount};

let ggC = null; /* séance caméra ouverte : {id, g, t, p0, cnt, pose, st, n, face…} */
const GGC_HINT = {
  near: ['Place-toi devant le téléphone', 'Get in front of the phone'],
  body: ['Recule un peu : je dois voir ton corps', 'Step back a little: I need to see your body'], legs: ['Recule : je dois voir tes jambes', 'Step back: I need to see your legs'],
  push: ['Mets-toi en position de pompe', 'Get into push-up position'], up: ['Tends les bras pour commencer', 'Straighten your arms to start'], low: ['Descends plus bas', 'Go lower'],
  stand: ['Tiens-toi debout', 'Stand up straight'], floor: ['Va au sol, en position de planche', 'Get down into a plank'], split: ['Mets un pied loin devant l’autre', 'Step one foot far in front of the other'],
  plank: ['Mets-toi en planche, bras ou avant-bras au sol', 'Get into a plank, hands or forearms down'], straight: ['Garde le corps bien droit', 'Keep your body straight']};
const ggCamOk = () => !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
const ggCamOf = id => ggPending().find(x => x.c.id === id);
function ggCamTip(k) {
  return k === 'push' || k === 'plank' ? T('Pose ton téléphone au sol, debout contre un mur ou une bouteille, à environ 2 mètres. De côté, c’est encore mieux.', 'Stand your phone on the floor against a wall or a bottle, about 2 meters away. From the side is even better.')
    : T('Pose ton téléphone debout, à environ 2 mètres. Tu dois être visible de la tête aux pieds.', 'Stand your phone up, about 2 meters away. You should be visible from head to toe.'); }
/* Mode test (S.settings.lab) : essayer le compteur sans gage en cours ; rien n'est enregistré */
function ggCamLab() {
  if (!S.settings.lab) return;
  modal(`<div class="row between"><h2 style="margin:0">${T('Essai de la caméra', 'Camera trial')}</h2><button class="btn sm" data-act="close" aria-label="${T('Fermer', 'Close')}">${ic('x', 16)}</button></div><p class="small muted">${T('Choisis un gage. C’est un essai : rien n’est enregistré ni envoyé.', 'Pick a forfeit. This is a trial: nothing is saved or sent.')}</p><div class="menu">${GG_PICK.filter(g => GageCount.KIND[g]).map(g => `<button class="btn block" data-act="ggc-try" data-g="${g}">${esc(ggName(g))}</button>`).join('')}</div>`, {id: 'ggclab'});
}
function ggCamOpen(id, g, race) { /* race : une course « Premier à… » (course.js) au lieu d'un gage */
  if (race) { if (ggC) return; const kd = CRS[race.x].cam; ggC = {id, race, kd, nm: crName(race), tot: +race.n, p0: crMine(race).v, ck: Date.now().toString(36), n: 0, face: 'user', st: 'tip', mute: S.settings.ggMute === true, sec: kd === 'plank'}; ggCamShow(); return; }
  const x = g ? S.settings.lab && GageCount.KIND[g] ? {g, p: 0} : null : ggCamOf(id); if (!x || ggC) return; const tot = GG[x.g][1];
  ggC = {id, free: !!g, g: x.g, kd: GageCount.KIND[x.g], nm: ggName(x.g), tot, p0: Math.min(tot, x.p), n: 0, face: 'user', st: 'tip', mute: S.settings.ggMute === true, sec: !!GG[x.g][3]}; ggCamShow();
}
function ggCamShow() {
  modal(`<div class="ggc"><video id="ggcv" playsinline muted></video><canvas id="ggcc"></canvas>
    <div class="ggct"><button class="btn sm" data-act="close" aria-label="${T('Fermer', 'Close')}">${ic('x', 18)}</button><h2>${esc(ggC.nm)}</h2><button class="btn sm" data-act="ggc-mute" id="ggcm"></button></div>
    <div id="ggcb"></div></div>`, {fs: true, id: 'ggcam', onclose: ggCamEnd});
  ggCamDraw();
}
const ggCamTot = C => `${crNum(C.race, Math.min(C.tot, C.p0 + C.n))} / ${crNum(C.race, C.tot)}`;
function ggCamDraw() {
  const C = ggC, b = $('#ggcb'), m = $('#ggcm'); if (!C || !b) return;
  if (m) { m.textContent = C.mute ? T('Son coupé', 'Sound off') : T('Son', 'Sound'); m.setAttribute('aria-pressed', String(!C.mute)); }
  const v = C.race ? C.n : C.p0 + C.n;
  b.className = 'ggcb ' + C.st;
  b.innerHTML = C.st === 'tip' ? `<div class="ggcard"><b>${T('L’appli compte pour toi', 'The app counts for you')}</b><p>${ggCamTip(C.kd)}</p><p class="small muted">${T('Tout reste dans ton téléphone : aucune image n’est gardée ni envoyée. La première fois, il y a environ 20 Mo à télécharger.', 'Everything stays on your phone: no image is kept or sent. The first time, about 20 MB must be downloaded.')}</p><button class="btn primary block" data-act="ggc-go">${ic('camera', 18)} ${T('Ouvrir la caméra', 'Open the camera')}</button></div>`
    : C.st === 'load' ? `<div class="ggcard" role="status"><b>${T('Préparation…', 'Getting ready…')}</b><p>${T('Plus long la première fois.', 'Longer the first time.')}</p></div>`
    : C.st === 'err' ? `<div class="ggcard" role="alert"><b>${T('Une erreur est survenue', 'Something went wrong')}</b><p>${esc(C.err)}</p><button class="btn primary block" data-act="ggc-go">${T('Réessayer', 'Try again')}</button></div>`
    : C.st === 'done' ? `<div class="ggcard" role="status"><b class="ggcok">${C.free ? T('Essai réussi', 'Trial complete') : C.race ? T('Tu as réussi!', 'You made it!') : T('Gage validé', 'Forfeit complete')}</b><p>${esc(C.nm)}${C.sec || C.race ? '' : T(` en ${fmtSec(C.took)}`, ` in ${fmtSec(C.took)}`)}</p><button class="btn primary block" data-act="close">${T('Terminer', 'Done')}</button></div>`
    : `<div class="ggcn" aria-live="polite"><b id="ggcnum">${v}</b><small>${C.race ? `${C.sec ? 's' : ''}<span class="crs" id="crtot">${ggCamTot(C)}</span>` : `/ ${C.tot}${C.sec ? ' s' : ''}`}</small></div><div class="ggch" id="ggch"></div><button class="btn sm" data-act="ggc-flip">${T('Autre caméra', 'Other camera')}</button>`;
}
function ggCamSay(n, end) {
  const C = ggC; if (!C || C.mute) return; let ok = false;
  try { const l = isEN() ? 'en' : 'fr'; if ('speechSynthesis' in window && speechSynthesis.getVoices().some(v => (v.lang || '').toLowerCase().startsWith(l))) { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(end ? `${n}. ${C.free ? T('Essai réussi!', 'Trial complete!') : C.race ? T('Tu as réussi!', 'You made it!') : T('Gage validé!', 'Forfeit complete!')}` : String(n)); u.lang = isEN() ? 'en-US' : 'fr-FR'; u.rate = 1.15; speechSynthesis.speak(u); ok = true; } } catch (e) {}
  if (!ok) try { ensureAudio(); if (actx) { tone(end ? 880 : 620, actx.currentTime, end ? .5 : .14, .25); if (end) tone(1175, actx.currentTime + .18, .5, .25); } } catch (e) {}
}
function ggCamHalt(C) { clearTimeout(C.tm); C.run = 0; if (C.cam) { C.cam.getTracks().forEach(t => t.stop()); C.cam = null; } if (C.wl) { try { C.wl.release(); } catch (e) {} C.wl = null; } }
async function ggCamCam(C) {
  if (C.cam) { C.cam.getTracks().forEach(t => t.stop()); C.cam = null; }
  const cam = await navigator.mediaDevices.getUserMedia({video: {facingMode: {ideal: C.face}, width: {ideal: 960}, height: {ideal: 720}}, audio: false});
  const v = $('#ggcv'); if (ggC !== C || !v) { cam.getTracks().forEach(t => t.stop()); return false; }
  C.cam = cam; v.srcObject = cam; const box = v.parentNode; box.classList.toggle('mir', C.face === 'user'); await v.play().catch(() => {}); return true;
}
async function ggCamGo() {
  const C = ggC; if (!C || C.st === 'load') return; C.st = 'load'; ggCamDraw();
  try { if ('speechSynthesis' in window) { speechSynthesis.getVoices(); const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); } } catch (e) {}
  const fail = t => { if (ggC !== C) return; ggCamHalt(C); C.st = 'err'; C.err = t; ggCamDraw(); };
  if (!ggCamOk()) return fail(T('Ce téléphone ne donne pas accès à la caméra ici.', 'This phone doesn’t give camera access here.'));
  try { if (!await ggCamCam(C)) return; } catch (e) { return fail(T('Caméra refusée ou introuvable. Autorise la caméra pour Runelift dans les réglages du téléphone.', 'Camera denied or not found. Allow the camera for Runelift in your phone settings.')); }
  if (!C.pose) { let ps = null; try { ps = await PoseKit.live(); } catch (e) {} if (ggC !== C) { if (ps) ps.close(); return; } if (!ps) return fail(T('L’outil qui compte n’a pas pu se charger. Vérifie ta connexion.', 'The counting tool couldn’t load. Check your connection.')); C.pose = ps; }
  try { if ('wakeLock' in navigator) navigator.wakeLock.request('screen').then(w => { if (C.run) C.wl = w; else w.release(); }).catch(() => {}); } catch (e) {}
  C.cnt = C.cnt || GageCount.make(C.kd); C.st = 'on'; C.run = 1; C.bad = 0; ggCamDraw(); ggCamLoop(C);
}
/* 12.209.0 : garder la bonne personne dans un gym plein. Le suivi est regardé à neuf quand rien n'est compté depuis 2,5 s ou qu'il saute ; s'il est sur quelqu'un d'autre,
   le reste de l'image est caché un instant pour qu'il s'accroche au joueur. Pendant une série, rien ne change. Rend null quand il n'y a personne à compter. */
function ggCamWho(C, ps, cv, t) {
  const W = cv.width, H = cv.height, g = cv.getContext('2d');
  if (C.hold) { const b = C.hold, m = .06 * b.big, x0 = Math.max(0, b.x0 - m), x1 = Math.min(W, b.x1 + m); g.fillStyle = '#000'; g.fillRect(0, 0, x0, H); g.fillRect(x1, 0, W - x1, H); }
  let r = ps.detect(cv, t); const b = r && GageCount.box(r.p, W, H);
  if (C.hold) { const on = b && Math.hypot(b.cx - C.hold.cx, b.cy - C.hold.cy) < .3 * C.hold.big; if (on || t - C.holdT > 1500) C.hold = null; if (!on) return null; }
  const jump = b && C.lb && Math.hypot(b.cx - C.lb.cx, b.cy - C.lb.cy) > .5 * Math.max(b.big, C.lb.big);
  if (ps.all && (jump || t - (C.hitT || -1e9) > 2500 && t - (C.ckT || -1e9) > 700)) { C.ckT = t; let o = null; try { o = GageCount.better(r && r.p, ps.all(cv), W, H); } catch (e) {} if (o && r) { C.hold = o; C.holdT = t; C.lb = null; C.sz = []; return null; } }
  if (b) C.lb = b;
  /* trop petit depuis 4 s : quelqu'un au fond, pas le joueur */
  C.sz = (C.sz || []).filter(z => t - z[0] < 4000); if (b) C.sz.push([t, b.ext]); C.far = !!b && Math.max(...C.sz.map(z => z[1])) < .42; return C.far ? null : r;
}
function ggCamLoop(C) {
  if (ggC !== C || !C.run) return; const v = $('#ggcv'), cv = $('#ggcc'); if (!v || !cv) return; const t0 = performance.now();
  if (v.readyState >= 2 && v.videoWidth) {
    const k = Math.min(1, 640 / Math.max(v.videoWidth, v.videoHeight)), W = Math.round(v.videoWidth * k), H = Math.round(v.videoHeight * k), off = C.off = C.off || document.createElement('canvas');
    if (off.width !== W || off.height !== H) { off.width = W; off.height = H; cv.width = W; cv.height = H; }
    off.getContext('2d').drawImage(v, 0, 0, W, H); let r = null;
    try { r = ggCamWho(C, C.pose, off, t0); C.bad = 0; } catch (e) { if (++C.bad > 20) { C.st = 'err'; C.err = T('L’outil qui compte s’est arrêté.', 'The counting tool stopped.'); C.pose.close(); C.pose = null; ggCamHalt(C); ggCamDraw(); return; } }
    ggCamBones(cv, r && r.p); const s = C.cnt.push(t0, r && r.p, r && r.w); if (s.n > 0 && !C.t0) C.t0 = t0; if (s.ready && !C.tr) C.tr = t0;
    if (s.hit) { C.n = s.n; C.hitT = t0; const num = $('#ggcnum'); if (num) { num.textContent = C.race ? C.n : Math.min(C.tot, C.p0 + C.n); num.classList.remove('pop'); void num.offsetWidth; num.classList.add('pop'); }
      if (C.race) { const q = $('#crtot'); if (q) q.textContent = ggCamTot(C); if (C.n % 5 === 0) crKeep(C); }
      if (C.p0 + C.n >= C.tot) { ggCamWin(C, t0); return; } if (!C.sec || (C.race ? C.n : C.p0 + C.n) % 10 === 0 || C.tot - C.p0 - C.n <= 5) ggCamSay(C.race ? C.n : C.p0 + C.n); C.hint = ''; }
    if (C.far && s.hint === 'body') s.hint = 'near';
    /* consigne : 0,7 s de suite avant de s'afficher, pour ne pas clignoter entre deux répétitions (« plus bas » tout de suite) */
    if (s.hint !== C.hw) { C.hw = s.hint; C.ht = t0; } if (s.hint === 'low' || s.hint === 'split') { C.hint = s.hint; C.hk = t0 + 1800; } else if (t0 > (C.hk || 0) && t0 - C.ht > 700) C.hint = s.hint;
    const h = $('#ggch'), tx = C.hint && GGC_HINT[C.hint] ? T(...GGC_HINT[C.hint]) : ''; if (h && h.textContent !== tx) h.textContent = tx;
  }
  C.tm = setTimeout(() => ggCamLoop(C), Math.max(8, 45 - (performance.now() - t0)));
}
function ggCamBones(cv, p) {
  const g = cv.getContext('2d'); g.clearRect(0, 0, cv.width, cv.height); if (!p) return; g.lineCap = 'round';
  for (const pass of [0, 1]) { g.strokeStyle = pass ? '#38bdf8' : '#0b0d11'; g.lineWidth = (pass ? 1 : 1.9) * Math.max(3, cv.width / 130);
    for (const [a, b] of [[11, 13], [13, 15], [12, 14], [14, 16], [11, 12], [23, 24], [11, 23], [12, 24], [23, 25], [25, 27], [24, 26], [26, 28]]) if (p[a][2] >= .5 && p[b][2] >= .5) { g.beginPath(); g.moveTo(p[a][0], p[a][1]); g.lineTo(p[b][0], p[b][1]); g.stroke(); } }
}
/* Ce qui est compté s'ajoute au gage, même si on arrête avant la fin (le reste se fait plus tard) */
function ggCamKeep(C) { if (!(C.n > 0) || C.kept || C.free) return; C.kept = 1; if (C.race) { crKeep(C, true); return; } const A = S.gageAdd = S.gageAdd || {}; A[C.id] = (+A[C.id] || 0) + Math.min(C.n, C.tot - C.p0); const V = S.gageCam = S.gageCam || {}; V[C.id] = (+V[C.id] || 0) + Math.min(C.n, C.tot - C.p0); save(); ggCheck(); ggSendPending(); }
function ggCamWin(C, t) { C.took = Math.max(1, Math.round((t - (C.tr || t)) / 1000)); ggCamHalt(C); ggCamKeep(C); ggCamSay(C.race ? C.n : C.tot, true); C.st = 'done'; const cv = $('#ggcc'); if (cv) cv.getContext('2d').clearRect(0, 0, cv.width, cv.height); ggCamDraw(); try { navigator.vibrate && navigator.vibrate([80, 60, 160]); } catch (e) {} }
function ggCamEnd() {
  const C = ggC; if (!C) return; ggC = null; ggCamHalt(C); if (C.pose) C.pose.close(); const part = C.n > 0 && C.st !== 'done' && !C.free; ggCamKeep(C);
  if (part && C.race) toast(T(`+${crNum(C.race, C.n)} ${crUnit(C.race)} · ${ggCamTot(C)}`, `+${crNum(C.race, C.n)} ${crUnit(C.race)} · ${ggCamTot(C)}`));
  else if (part) toast(T(`Gardé : ${Math.min(C.tot, C.p0 + C.n)} sur ${C.tot}. Tu peux finir plus tard.`, `Saved: ${Math.min(C.tot, C.p0 + C.n)} of ${C.tot}. You can finish later.`)); render();
}
function ggCamAct(a) {
  const C = ggC; if (!C) return;
  if (a === 'ggc-go') ggCamGo();
  else if (a === 'ggc-mute') { C.mute = !C.mute; S.settings.ggMute = C.mute; saveLocal(); try { if (C.mute) speechSynthesis.cancel(); } catch (e) {} const m = $('#ggcm'); if (m) { m.textContent = C.mute ? T('Son coupé', 'Sound off') : T('Son', 'Sound'); m.setAttribute('aria-pressed', String(!C.mute)); } }
  else if (a === 'ggc-flip' && C.st === 'on' && !C.flip) { C.flip = 1; C.face = C.face === 'user' ? 'environment' : 'user'; ggCamCam(C).catch(() => { C.face = C.face === 'user' ? 'environment' : 'user'; return ggCamCam(C); }).catch(() => {}).finally(() => { C.flip = 0; }); }
}
if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (typeof cur !== 'function') return; /* chargé avant index.html */ if (document.hidden && ggC && (ggC.st === 'on')) { ggCamHalt(ggC); ggC.st = 'tip'; ggCamDraw(); } });
