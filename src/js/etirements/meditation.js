/* ===================== 12.17 : Méditation (méditation libre et respiration guidée) =====================
   Réglages sur l'appareil (localStorage 'rl-med') : dur (minutes, 0 = ∞), bell ('se' début + fin, '5' toutes les 5 min, 'none'), snd (id de MED_TRACKS), vib (vibration de la respiration),
   voice (voix guidée), vv (volume de la voix, 0 à 100), av (volume de l'ambiance, 0 à 100).
   12.18.0 : 3 ambiances propres à la méditation (assets/meditation/ambiances/), voix guidées fr / en (assets/meditation/fr|en/, scripts/generate-meditation-audio.py),
   panneau Son en séance (#medaud). Les Étirements gardent leurs pistes Lo-Fi (LOFI).
   Séance plein écran (#medplayer) : même gabarit que les lecteurs d'étirements et d'intervalles. Journal synchronisé : S.medLog [{id, date, kind, name, sec}]. */
const MED_DURS = [5, 10, 15, 20, 30, 0];
const MED_BELLS = [['se', 'Début + fin', 'Start + end'], ['5', 'Toutes les 5 min', 'Every 5 min'], ['none', 'Aucune', 'None']];
/* Ambiances : Silence puis les 3 morceaux de méditation ; ajouter une ambiance = une ligne ici (fichier dans assets/meditation/ambiances/) */
const MED_AMB_DIR = 'assets/meditation/ambiances/';
const MED_TRACKS = [{id: 'none', n: ['Silence', 'Silence']}, {id: 'a1', n: ['Détente profonde', 'Deep Relaxation'], src: MED_AMB_DIR + 'ambiance-1.mp3'},
  {id: 'a2', n: ['Sanctuaire zen', 'Zen Sanctuary'], src: MED_AMB_DIR + 'ambiance-2.mp3'}, {id: 'a3', n: ['Lumière douce', 'Soft Light'], src: MED_AMB_DIR + 'ambiance-3.mp3'},
  {id: 'mix', n: ['Aléatoire', 'Shuffle'], src: 'mix'}]; /* les 3 ambiances l'une après l'autre, dans le désordre */
const MED_SHOW = [MED_TRACKS[4], ...MED_TRACKS.slice(0, 4)]; /* ordre à l'écran */
const BREATH = {
  coh: {n: ['Cohérence cardiaque', 'Coherent breathing'], min: 5, ic: 'wind', ph: [['in', 5], ['out', 5]], d: ['5 s inspire · 5 s expire', '5 s in · 5 s out'], g: ['Équilibre et calme', 'Balance & calm']},
  box: {n: ['Respiration carrée', 'Box breathing'], min: 4, ic: 'repeat', ph: [['in', 4], ['hold', 4], ['out', 4], ['rest', 4]], d: ['4-4-4-4', '4-4-4-4'], g: ['Concentration et gestion du stress', 'Focus & stress relief']},
  '478': {n: ['Détente 4-7-8', '4-7-8 relaxation'], min: 5, ic: 'moon', ph: [['in', 4], ['hold', 7], ['out', 8]], d: ['4 s inspire · 7 s retiens · 8 s expire', '4 s in · 7 s hold · 8 s out'], g: ['Calme et sommeil', 'Calm & sleep']}
};
const BR_ORDER = ['coh', 'box', '478']; /* ordre d'affichage (une clé « 478 » passerait sinon devant les autres) */
/* Voix de la respiration : phrase courte si la phase dure 5 s ou moins (sinon la phrase longue déborde sur la phase suivante) */
const brVoKey = (k, sec) => (k === 'in' ? 'inspire' : k === 'out' ? 'expire' : 'retiens') + (sec <= 5 ? '_court' : '');
const BR_TXT = {in: ['Inspire', 'Breathe in'], hold: ['Retiens', 'Hold'], out: ['Expire', 'Breathe out'], rest: ['Retiens', 'Hold']};
const medVol = (v, d) => Number.isFinite(+v) && v !== null && v !== '' ? Math.max(0, Math.min(100, Math.round(+v))) : d;
const medPref = () => medOv ? {...medPref0(), ...medOv} : medPref0(); /* 12.92 : une méditation perso prête ses réglages le temps de la séance */
const medPref0 = () => { let o = {}; try { o = JSON.parse(localStorage.getItem('rl-med') || '{}') || {}; } catch (e) {}
  const snd = MED_TRACKS.some(t => t.id === o.snd) ? o.snd : LOFI.some(x => x[0] === o.snd) ? 'a1' : 'none'; /* ancienne piste Lo-Fi choisie → 1re ambiance */
  return {dur: MED_DURS.includes(o.dur) ? o.dur : 15, bell: MED_BELLS.some(b => b[0] === o.bell) ? o.bell : 'se', snd, vib: o.vib !== false, voice: o.voice !== false, vv: medVol(o.vv, 80), av: medVol(o.av, 50)}; };
const medSet = o => { if (medOv) Object.keys(o).forEach(k => { if (k in medOv) medOv[k] = o[k]; }); try { localStorage.setItem('rl-med', JSON.stringify({...medPref0(), ...o})); } catch (e) {} };
/* Cloche douce (bol chantant) synthétisée en Web Audio : quelques partiels inharmoniques qui s'éteignent lentement */
function medBell(strike = 1) {
  ensureAudio(); if (!actx) return;
  try {
    const t0 = actx.currentTime + .02, out = actx.createGain(); out.gain.value = .32 * strike; out.connect(actx.destination);
    [[1, .55, 6], [2.76, .22, 4.2], [5.4, .1, 2.8], [8.93, .05, 1.8]].forEach(([r, g, dur]) => {
      const o = actx.createOscillator(), v = actx.createGain(); o.type = 'sine'; o.frequency.value = 196 * r;
      v.gain.setValueAtTime(0.0001, t0); v.gain.exponentialRampToValueAtTime(g, t0 + .015); v.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(v); v.connect(out); o.start(t0); o.stop(t0 + dur + .05);
    });
  } catch (e) {}
}
/* Ambiance : deux lecteurs du même fichier pour une boucle sans trou (fondu de la fin vers le début), fondu de 1,5 s au départ,
   en pause et à la fin. Volume par Web Audio (le volume d'un lecteur ne bouge pas sur iPhone) ; sans Web Audio, par le lecteur. Fichier manquant : silence. */
const MED_FADE = 1.5, MED_XLOOP = 3;
const MedAmb = (() => {
  let decks = [], k = 0, playing = false, duck = 1, tk = 0, id = '', bag = [], last = '';
  const mixSrc = () => { if (!bag.length) bag = mixOrder(MED_TRACKS.filter(t => t.src && t.id !== 'mix').map(t => t.src), last); return (last = bag.shift()); };
  const tr = () => MED_TRACKS.find(t => t.id === medPref().snd) || MED_TRACKS[0];
  const lvl = () => medPref().av / 100 * .8 * duck;
  function ramp(p, to, sec) {
    p.v = to; clearInterval(p.it);
    if (p.g) { try { const g = p.g.gain, t = actx.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(to, t + Math.max(.03, sec)); } catch (e) { try { p.g.gain.value = to; } catch (e2) {} } return; }
    const from = p.a.volume || 0, n = Math.max(1, Math.round(sec * 20)); let i = 0;
    p.it = setInterval(() => { i++; try { p.a.volume = Math.max(0, Math.min(1, from + (to - from) * i / n)); } catch (e) {} if (i >= n) clearInterval(p.it); }, 50);
  }
  function deck(src) {
    const a = mkAudio(); a.preload = 'auto'; a.loop = true; a.src = src; const p = {a, g: null, v: 0};
    try { ensureAudio(); if (actx) { const n = mediaNode(actx, a); p.g = actx.createGain(); p.g.gain.value = 0; n.connect(p.g); p.g.connect(actx.destination); } } catch (e) { p.g = null; }
    if (!p.g) try { a.volume = 0; } catch (e) {}
    return p;
  }
  function drop(L, sec = MED_FADE) { L.forEach(p => { ramp(p, 0, sec); setTimeout(() => { try { p.a.pause(); p.a.removeAttribute('src'); p.a.load(); } catch (e) {} try { if (p.g) p.g.disconnect(); } catch (e) {} }, sec * 1000 + 80); }); }
  function load() { const t = tr(); if (id === t.id && decks.length) return; if (decks.length) drop(decks); decks = t.id === 'mix' ? [deck(mixSrc())] : t.src ? [deck(t.src), deck(t.src)] : []; k = 0; id = t.id; }
  function start(p, sec) { if (p.hold) { clearTimeout(p.hold); p.hold = 0; } const r = p.a.play(); if (r && r.catch) r.catch(() => {}); ramp(p, lvl(), sec); }
  /* Fondu de boucle : à 3 s de la fin, l'autre lecteur repart du début pendant que celui-ci s'éteint */
  function loop() {
    if (!playing || !decks.length) return;
    if (id === 'mix') { /* Aléatoire : la suivante se charge 25 s avant la fin et prend le relais en fondu ; si elle ne charge pas, celle-ci reprend au début */
      const p = decks[0], q = decks[1], left = p.a.duration - p.a.currentTime;
      if (p.a.error && (p.n || 0) < 2) { drop([p], 0); decks = [deck(mixSrc())]; decks[0].n = (p.n || 0) + 1; start(decks[0], MED_FADE); return; } /* fichier introuvable au départ : on essaie une autre ambiance */
      if (!(left < 25)) { p.no = 0; return; } if (p.no) return;
      if (!q) { decks.push(deck(mixSrc())); return; }
      if (q.a.error) { p.no = 1; drop([decks.pop()], 0); return; }
      if (left < MED_XLOOP && q.a.duration > 0) { decks = [q]; start(q, MED_XLOOP); drop([p], MED_XLOOP); }
      return;
    }
    const p = decks[k], q = decks[1 - k], d = p.a.duration;
    if (d > MED_XLOOP * 3 && p.a.currentTime > d - MED_XLOOP) {
      try { q.a.currentTime = 0; } catch (e) {} start(q, MED_XLOOP); ramp(p, 0, MED_XLOOP);
      p.hold = setTimeout(() => { p.hold = 0; try { p.a.pause(); } catch (e) {} }, MED_XLOOP * 1000 + 100); k = 1 - k;
    }
  }
  return {
    on: () => playing, has: () => !!tr().src, name: () => T(...tr().n),
    play() { if (!tr().src) { playing = false; return; } load(); playing = true; start(decks[k], MED_FADE); clearInterval(tk); tk = setInterval(loop, 250); },
    pause() { playing = false; clearInterval(tk); decks.forEach(p => { ramp(p, 0, MED_FADE); clearTimeout(p.hold); p.hold = setTimeout(() => { p.hold = 0; try { p.a.pause(); } catch (e) {} }, MED_FADE * 1000 + 60); }); },
    stop() { playing = false; clearInterval(tk); drop(decks); decks = []; id = ''; },
    swap() { const was = playing; if (decks.length) drop(decks); decks = []; id = ''; playing = false; clearInterval(tk); if (was) this.play(); },
    setVol() { if (playing && decks[k]) ramp(decks[k], lvl(), .25); },
    duck(d) { if (duck === d) return; duck = d; if (playing && decks[k]) ramp(decks[k], lvl(), .5); },
    _state: () => ({playing, n: decks.length, k, levels: decks.map(p => p.v), src: decks[0] ? decks[0].a.getAttribute('src') : '', loop: () => loop(), end: () => { const p = decks[k]; if (p) Object.defineProperty(p.a, 'duration', {configurable: true, get: () => 60}), Object.defineProperty(p.a, 'currentTime', {configurable: true, get: () => 58.5, set: () => {}}); }})
  };
})();
/* Voix guidée : fichiers mp3 de assets/meditation/<fr|en>/ décodés au départ (Web Audio, un clic débloque tout).
   S'il manque un fichier : la voix du téléphone dans la bonne langue, sinon rien. La voix baisse un peu l'ambiance pendant qu'elle parle. */
const MED_VO_DIR = 'assets/meditation/';
const MED_VO = {intro: ['Installe-toi confortablement. Relâche les épaules et ferme doucement les yeux.', 'Get comfortable. Relax your shoulders and gently close your eyes.'],
  inspire: ['Inspire lentement par le nez.', 'Breathe in slowly through your nose.'], retiens: ['Retiens doucement ta respiration.', 'Gently hold your breath.'],
  inspire_court: ['Inspire.', 'Breathe in.'], retiens_court: ['Retiens.', 'Hold.'], expire_court: ['Expire.', 'Breathe out.'], /* phases de 5 s ou moins */
  expire: ['Expire longuement par la bouche et laisse partir la tension.', 'Exhale slowly through your mouth and let the tension go.'],
  scan_tete: ['Desserre la mâchoire, relâche le front et les yeux.', 'Unclench your jaw, and soften your forehead and eyes.'],
  scan_epaules: ['Laisse tes épaules tomber lourdement, loin de tes oreilles.', 'Let your shoulders drop heavily, away from your ears.'],
  scan_dos: ['Relâche le haut du dos, les lombaires et le ventre.', 'Release your upper back, lower back, and belly.'],
  scan_jambes: ['Sens tes jambes devenir lourdes et complètement détendues.', 'Feel your legs grow heavy and completely relaxed.'],
  focus_avant: ['Visualise ta séance. Calme, précis, présent sur chaque répétition.', 'Picture your workout. Calm, focused, present on every single rep.'],
  recup_apres: ['Ton corps a bien travaillé. Laisse ton rythme cardiaque redescendre tranquillement.', 'Your body worked hard. Let your heart rate slow down naturally.'],
  pensee: ['Si une pensée passe, observe-la sans la suivre et reviens simplement à ton souffle.', 'If a thought drifts by, notice it without following it, and simply return to your breath.'],
  fin: ['Prends une dernière grande inspiration. Quand tu es prêt, rouvre doucement les yeux.', 'Take one last deep breath. Whenever you\'re ready, gently open your eyes.']};
const MedVoice = (() => {
  const buf = {}, bad = {}; let src = null, gain = null, utt = null, tok = 0;
  const lang = () => isEN() ? 'en' : 'fr';
  function preload(keys) {
    if (!actx || !window.fetch) return;
    keys.forEach(key => { const idk = lang() + '/' + key; if (buf[idk] || bad[idk]) return;
      buf[idk] = fetch(MED_VO_DIR + idk + '.mp3').then(r => { if (!r.ok) throw new Error('404'); return r.arrayBuffer(); })
        .then(ab => new Promise((ok, ko) => { try { const pr = actx.decodeAudioData(ab, ok, ko); if (pr && pr.catch) pr.catch(ko); } catch (e) { ko(e); } }))
        .catch(() => { bad[idk] = 1; return null; }); });
  }
  const phoneVoice = () => { try { return 'speechSynthesis' in window && speechSynthesis.getVoices().some(v => (v.lang || '').toLowerCase().startsWith(lang())); } catch (e) { return false; } };
  function unlock() { try { if ('speechSynthesis' in window) { speechSynthesis.getVoices(); const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); } } catch (e) {} }
  function stop() { tok++; try { if (src) src.stop(); } catch (e) {} src = null; gain = null; try { if (utt) speechSynthesis.cancel(); } catch (e) {} utt = null; MedAmb.duck(1); }
  async function say(key) {
    const p = medPref(); if (!p.voice || !MED_VO[key]) return;
    stop(); const my = tok, idk = lang() + '/' + key; medVoiceLast = key;
    if (!buf[idk] && !bad[idk]) preload([key]);
    const b = buf[idk] ? await buf[idk] : null;
    if (my !== tok) return;
    if (b && actx) {
      try { const n = actx.createBufferSource(), g = actx.createGain(); n.buffer = b; g.gain.value = p.vv / 100; n.connect(g); g.connect(actx.destination);
        n.onended = () => { if (src === n) { src = null; gain = null; MedAmb.duck(1); } }; src = n; gain = g; MedAmb.duck(.55); n.start(); } catch (e) {}
      return;
    }
    if (!phoneVoice()) return;
    try { const u = new SpeechSynthesisUtterance(T(...MED_VO[key])); u.lang = isEN() ? 'en-US' : 'fr-FR'; u.rate = .85; u.volume = p.vv / 100;
      u.onend = u.onerror = () => { if (utt === u) { utt = null; MedAmb.duck(1); } }; utt = u; MedAmb.duck(.55); speechSynthesis.speak(u); } catch (e) {}
  }
  return {preload, unlock, say, stop, setVol: () => { try { if (gain) gain.gain.value = medPref().vv / 100; } catch (e) {} }, speaking: () => !!(src || utt)};
})();
let medVoiceLast = '';
/* 12.239.0 : méditations guidées (choix du propriétaire). Un seul fichier par méditation et par langue, assets/meditation/<fr|en>/g_<id>.mp3,
   voix Laomedeia (Gemini TTS), silences déjà allongés jusqu'à la durée prévue (scripts/med/). Le fichier est pris en entier (fetch → blob : gardé hors ligne
   par sw.js), puis joué par un <audio> ; le temps de la séance est celui du fichier (medEl), la fin est celle du fichier. */
const MED_GUIDED = [
  {id: 'souffle', s: [246, 255], ic: 'wind', n: ['Respiration pour débutant', 'Breathing for beginners'], d: ['Suivre son souffle, sans rien forcer', 'Follow your breath, nothing to force']},
  {id: 'scan', s: [435, 443], ic: 'person', n: ['Scan du corps', 'Body scan'], d: ['Détendre le corps, des pieds à la tête', 'Relax the body, from feet to head']},
  {id: 'apres', s: [266, 276], ic: 'heart', n: ['Récupération après la séance', 'Recovery after your workout'], d: ['Ralentir le cœur et relâcher les muscles', 'Slow your heart and release your muscles']},
  {id: 'avant', s: [166, 172], ic: 'target', n: ['Concentration avant la séance', 'Focus before your workout'], d: ['Arriver, respirer, choisir une intention', 'Arrive, breathe, pick an intention']},
  {id: 'stress', s: [276, 291], ic: 'leaf', n: ['Relâcher le stress', 'Letting go of stress'], d: ['Déposer ce qui pèse, le temps de respirer', 'Set down what weighs on you and breathe']},
  {id: 'sommeil', s: [409, 437], ic: 'moon', n: ['S’endormir', 'Falling asleep'], d: ['Alourdir le corps et glisser vers le sommeil', 'Let the body grow heavy and drift off']},
  {id: 'reveil', s: [286, 267], ic: 'sun', n: ['Réveil en douceur', 'A gentle wake-up'], d: ['Réveiller le corps et choisir sa journée', 'Wake the body and set up your day']},
  {id: 'gratitude', s: [283, 277], ic: 'smile', n: ['Gratitude', 'Gratitude'], d: ['Regarder ce qui va bien', 'Notice what is going well']}];
const medGuide = k => MED_GUIDED.find(g => 'g_' + g.id === k);
/* 12.262.0 : s = vraie durée du fichier en secondes [fr, en] (pauses de respiration seulement là où le texte en veut, plus de durée ronde étirée) */
const medGSec = g => g.s[isEN() ? 1 : 0];
const MedGuide = (() => {
  let a = null, url = '', node = null, gain = null, tok = 0;
  function stop() { tok++; try { if (a) { a.onended = a.onerror = null; a.pause(); a.removeAttribute('src'); a.load(); } } catch (e) {} try { if (node) node.disconnect(); if (gain) gain.disconnect(); } catch (e) {} try { if (url) URL.revokeObjectURL(url); } catch (e) {} a = null; url = ''; node = gain = null; }
  /* prend le fichier en entier, puis prévient (ok = prêt à jouer) */
  function load(id, done) {
    stop(); const my = tok;
    fetch(MED_VO_DIR + (isEN() ? 'en' : 'fr') + '/g_' + id + '.mp3').then(r => { if (!r.ok) throw new Error('http'); return r.blob(); }).then(b => { if (my !== tok) return;
      url = URL.createObjectURL(b); a = new Audio(); a.preload = 'auto'; a.src = url;
      try { if (actx) { node = actx.createMediaElementSource(a); gain = actx.createGain(); gain.gain.value = medPref().vv / 100; node.connect(gain); gain.connect(actx.destination); } else a.volume = medPref().vv / 100; } catch (e) { try { a.volume = medPref().vv / 100; } catch (x) {} }
      a.onended = () => { if (medp && medp.g && !medp.done) medFinish(true); };
      a.onloadedmetadata = () => { if (my === tok && medp && medp.g === id && isFinite(a.duration) && a.duration > 30) medp.dur = Math.round(a.duration * 1000); }; /* le fichier fait foi pour le temps restant */
      done(true); }).catch(() => { if (my === tok) done(false); });
  }
  return {load, stop, ready: () => !!a, len: () => a && isFinite(a.duration) ? a.duration : 0, play: () => { try { const p = a && a.play(); if (p && p.catch) p.catch(() => {}); } catch (e) {} }, pause: () => { try { if (a) a.pause(); } catch (e) {} },
    ms: () => a ? Math.round((a.currentTime || 0) * 1000) : 0, setVol: () => { try { if (gain) gain.gain.value = medPref().vv / 100; else if (a) a.volume = medPref().vv / 100; } catch (e) {} }};
})();
/* Méditation libre : accueil, une phrase selon la journée (après ou avant une séance), détente du corps, rappels doux espacés, phrase de fin */
function medCues(durMs) {
  const D = durMs / 1000, c = [];
  let ctx = '';
  try { const last = S.history.slice().sort((x, y) => new Date(y.date) - new Date(x.date))[0], today = dkey(new Date());
    if (last && Date.now() - (+new Date(last.date) + (+last.duration || 0) * 60000) < 3 * 36e5) ctx = 'recup_apres';
    else if (plannedDay(new Date()) && !S.history.some(h => dkey(h.date) === today)) ctx = 'focus_avant'; } catch (e) {}
  if (ctx) c.push([12, ctx]);
  const s0 = ctx ? 32 : 20; ['scan_tete', 'scan_epaules', 'scan_dos', 'scan_jambes'].forEach((key, i) => c.push([s0 + i * 22, key]));
  const gap = D ? Math.max(90, Math.round(D / 4)) : 240, endAt = D ? D - 45 : 6 * 3600;
  for (let t = s0 + 3 * 22 + 40; t < endAt; t += gap) c.push([t, 'pensee']);
  if (D >= 60) c.push([D - 11, 'fin']);
  return c.sort((x, y) => x[0] - y[0]).filter(x => !D || x[0] < D);
}
let medp = null, medRaf = 0;
const medEl = () => !medp ? 0 : medp.g ? (medp.prep ? 0 : MedGuide.ms()) : medp.acc + (medp.run ? Date.now() - medp.run : 0);
function medWeek() {
  const log = S.medLog || [], ws = weekStart(new Date()), wk = log.filter(x => new Date(x.date) >= ws);
  const days = Array.from({length: 7}, (_, d) => { const a = new Date(ws); a.setDate(a.getDate() + d); const k = a.toDateString(); return {on: wk.some(x => new Date(x.date).toDateString() === k), today: k === new Date().toDateString(), l: a.toLocaleDateString(isEN() ? 'en' : 'fr', {weekday: 'narrow'})}; });
  const min = Math.round(wk.reduce((t, x) => t + (+x.sec || 0), 0) / 60);
  return `<div class="card sh-card sh-week ah-link" data-act="ah-open" data-k="med" role="button" tabindex="0" aria-label="${T('Historique des méditations', 'Meditation history')}"><div class="sh-wl"><b>${T('Cette semaine', 'This week')}</b><span class="sh-sub">${wk.length} ${T(wk.length > 1 ? 'séances' : 'séance', wk.length !== 1 ? 'sessions' : 'session')} · ${min} min</span></div>
    <div class="sh-days">${days.map(d => `<span class="${d.on ? 'on' : ''}${d.today ? ' td' : ''}"><i></i>${esc(d.l)}</span>`).join('')}</div><span class="ah-chev in">${ic('chevr', 18)}</span></div>`;
}
function vMed() {
  const p = medPref(), bell = MED_BELLS.find(b => b[0] === p.bell), snd = MED_TRACKS.find(t => t.id === p.snd);
  const card = (k, b) => `<div class="card sh-card md-br" data-act="med-br" data-k="${k}" role="button" tabindex="0"><div class="md-bt"><span class="md-bi">${ic(b.ic, 30)}</span><span class="md-min">${b.min} min</span></div>
    <b>${T(...b.n)}</b><span class="sh-sub">${T(...b.d)} · ${T(...b.g)}</span><span class="md-go">${ic('play', 14)} ${T('Démarrer', 'Start')}</span></div>`;
  const gcard = g => `<div class="card sh-card md-br" data-act="med-g" data-k="${g.id}" role="button" tabindex="0"><div class="md-bt"><span class="md-bi">${ic(g.ic, 30)}</span><span class="md-min">${Math.round(medGSec(g) / 60)} min</span></div>
    <b>${T(...g.n)}</b><span class="sh-sub">${T(...g.d)}</span><span class="md-go">${ic('play', 14)} ${T('Démarrer', 'Start')}</span></div>`;
  return `${cdSeg('med')}<div class="sthome medhome">${medWeek()}
    <div class="sh-h"><h3>${T('Méditations guidées', 'Guided meditations')}</h3></div>
    <div class="sh-rail md-rail">${MED_GUIDED.map(gcard).join('')}</div>
    <div class="card sh-card md-free"><div class="cd-h"><b>${T('Méditation libre', 'Free meditation')}</b><span class="sh-sub">${T('Minuteur de pleine conscience', 'Mindfulness timer')}</span></div>
      <div class="md-durs" role="radiogroup" aria-label="${T('Durée', 'Duration')}">${MED_DURS.map(d => `<button class="chip${p.dur === d ? ' on' : ''}" data-act="med-dur" data-v="${d}" role="radio" aria-checked="${p.dur === d}">${d ? d + ' min' : '∞'}</button>`).join('')}</div>
      <div class="md-opts"><button class="md-opt" data-act="med-bell">${ic('bellr', 17)}<span><small>${T('Cloche', 'Bell')}</small><b>${T(bell[1], bell[2])}</b></span></button><button class="md-opt" data-act="med-snd">${ic('music', 17)}<span><small>${T('Ambiance', 'Ambience')}</small><b>${esc(T(...snd.n))}</b></span></button></div>
      <label class="md-vo"><span>${ic('mic', 17)}<b>${T('Voix guidée', 'Voice guide')}</b></span><input type="checkbox" class="tgl" data-medtg="voice" ${p.voice ? 'checked' : ''}></label>
      <button class="btn primary block cd-go" data-act="med-go">${ic('play', 18)} ${T('Commencer la méditation', 'Start meditating')}</button>${actGain('med')}</div>
    ${medMine()}
    <div class="sh-h"><h3>${T('Respiration guidée', 'Guided breathing')}</h3></div>
    <div class="sh-rail md-rail">${BR_ORDER.map(k => card(k, BREATH[k])).join('')}</div></div>`;
}
function medSndMenu() {
  const cur = medPref().snd;
  modal(`<div class="sh-menu">${shHead(T('Ambiance', 'Ambience'))}<div class="mdtrs">${MED_SHOW.map(t => medTrk(t, cur, 'med-sndpick')).join('')}</div></div>`);
}
const medTrk = (t, cur, act) => `<button class="mdtr${t.id === cur ? ' on' : ''}" data-act="${act}" data-v="${t.id}" aria-pressed="${t.id === cur}">${ic(t.id === cur ? 'check' : t.id === 'mix' ? 'shuffle' : t.src ? 'music' : 'x', 18)}<span>${esc(t.id === 'mix' ? T('Aléatoire : les ambiances s’enchaînent', 'Shuffle: plays one after another') : T(...t.n))}</span></button>`;
/* Panneau Son en séance : voix guidée, ambiance, cloche (et vibreur en respiration). Tout change en direct. */
function medAudHtml() {
  const p = medPref(), br = medp && BREATH[medp.kind];
  const tg = (k, on, t, sub) => `<label class="srow">${sLab(t, sub)}<input type="checkbox" class="tgl" data-medtg="${k}" ${on ? 'checked' : ''}></label>`;
  const rg = (k, v, off, lab) => `<div class="srow mdvol${off ? ' off' : ''}">${ic('vol', 18)}<input type="range" min="0" max="100" step="5" value="${v}" data-medvol="${k}" style="--p:${v}%;margin:0" aria-label="${lab}"><b data-medvl="${k}">${v} %</b></div>`;
  return `${shHead(T('Son de la séance', 'Session sound'))}
    <div class="shd">${T('Voix guidée', 'Voice guide')}</div><div class="sgrp">${tg('voice', p.voice, T('Voix guidée', 'Voice guide'), br ? T('« Inspire », « Retiens », « Expire » à chaque phase', '“Breathe in”, “Hold”, “Breathe out” at each phase') : T('Accueil, détente du corps, rappels doux et fin', 'Welcome, body scan, gentle reminders and ending'))}${rg('vv', p.vv, !p.voice, T('Volume de la voix', 'Voice volume'))}</div>
    <div class="shd">${T('Ambiance', 'Ambience')}</div><div class="sgrp"><div class="mdtrs">${MED_SHOW.map(t => medTrk(t, p.snd, 'med-trk')).join('')}</div>${rg('av', p.av, p.snd === 'none', T('Volume de l’ambiance', 'Ambience volume'))}</div>
    <div class="sgrp" style="margin-top:14px">${tg('bell', p.bell !== 'none', T('Cloche (bol) début et fin', 'Bell (bowl) at start and end'))}${br ? tg('vib', p.vib, T('Vibration', 'Vibrate'), T('Une vibration à chaque phase', 'A vibration at each phase')) : ''}</div>
    <button class="btn primary block" data-act="close" style="margin-top:16px">OK</button>`;
}
function medAudOpen() { modal(`<div id="medaudb">${medAudHtml()}</div>`, {id: 'medaud'}); }
function medAudDraw() { const b = document.getElementById('medaudb'); if (b) b.innerHTML = medAudHtml(); try { iconize(b); } catch (e) {} }
document.addEventListener('input', e => {
  const t = e.target, k = t && t.dataset ? t.dataset.medvol : null; if (!k) return;
  const v = +t.value; medSet({[k]: v}); t.style.setProperty('--p', v + '%'); const l = document.querySelector(`[data-medvl="${k}"]`); if (l) l.textContent = v + ' %';
  if (k === 'av') MedAmb.setVol(); else { MedVoice.setVol(); MedGuide.setVol(); }
});
document.addEventListener('change', e => {
  const t = e.target, k = t && t.dataset ? t.dataset.medtg : null; if (!k) return;
  if (k === 'voice') { medSet({voice: t.checked}); if (!t.checked) MedVoice.stop(); else MedVoice.preload(Object.keys(MED_VO)); }
  else if (k === 'bell') { medSet({bell: t.checked ? (medPref().bell === 'none' ? 'se' : medPref().bell) : 'none'}); if (t.checked) medBell(.5); }
  else if (k === 'vib') medSet({vib: t.checked});
  medAudDraw(); if (medp && !medp.done) medDraw(true);
});
