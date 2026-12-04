/* Donjon roguelite : musique d'ambiance, 100 % instrumentale.
   Trois ambiances en boucle : calm (carte, boutique, feu de camp), fight (combat normal et Élite), boss (Gardien et Boss).
   Si un fichier existe dans assets/audio/ (son nom doit être listé dans TRACKS), il est joué. Sinon, une boucle est synthétisée
   en Web Audio : rien à télécharger, et la musique ne bloque jamais le jeu.
   Réglages : S.settings.musicVol (0 à 100), S.settings.sfxVol (0 à 100), S.settings.audioMute. La musique se met en pause quand l'appli passe en arrière-plan. */
const RogueMusic = (() => {
  /* Fichiers présents dans assets/audio/ : ajouter ici 'dungeon_calm', 'dungeon_fight' ou 'dungeon_boss' quand le .mp3 est dans le dépôt */
  const TRACKS = new Set([]);
  const DIR = 'assets/audio/', LOOK = .35, TICK = 90;
  const hz = midi => 440 * Math.pow(2, (midi - 69) / 12);
  /* Chaque ambiance : tempo, 4 accords (note de basse en MIDI et intervalles), et ce que joue chaque pas de double-croche */
  const MOODS = {
    calm: {bpm: 64, level: 1.3, chords: [[45, [0, 3, 7]], [41, [0, 4, 7]], [48, [0, 4, 7]], [43, [0, 4, 7]]]},
    fight: {bpm: 112, level: 1, chords: [[38, [0, 3, 7]], [38, [0, 3, 7]], [34, [0, 4, 7]], [36, [0, 4, 7]]]},
    boss: {bpm: 134, level: 1, chords: [[36, [0, 3, 6]], [36, [0, 3, 7]], [39, [0, 3, 7]], [35, [0, 3, 6]]]}
  };
  let ctx = null, out = null, filter = null, noiseBuf = null, timer = null, mood = null, wanted = null, step = 0, nextAt = 0, audio = null, hidden = false;

  const setting = (key, fallback) => { try { const v = S.settings[key]; return v == null ? fallback : v; } catch (e) { return fallback; } };
  const muted = () => !!setting('audioMute', false) || setting('sfx', true) === false;
  const volume = () => muted() ? 0 : Math.max(0, Math.min(1, setting('musicVol', 40) / 100));

  function ready() {
    if (ctx) return true;
    try {
      ctx = ac();
      out = ctx.createGain(); out.gain.value = 0;
      filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 5200;
      out.connect(filter); filter.connect(ctx.destination);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let k = 0; k < d.length; k++) d[k] = Math.random() * 2 - 1;
      return true;
    } catch (e) { ctx = null; return false; }
  }
  /* Une note : oscillateur, enveloppe, filtre doux. Tout se libère tout seul à la fin. */
  function tone(type, freq, at, dur, peak, attack = .01, cutoff = 0) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, at);
    g.gain.setValueAtTime(.0001, at); g.gain.exponentialRampToValueAtTime(peak, at + attack); g.gain.exponentialRampToValueAtTime(.0001, at + dur);
    if (cutoff) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cutoff; o.connect(f); f.connect(g); } else o.connect(g);
    g.connect(out); o.start(at); o.stop(at + dur + .05);
  }
  function drum(at, from, to, dur, peak) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(from, at); o.frequency.exponentialRampToValueAtTime(to, at + dur);
    g.gain.setValueAtTime(peak, at); g.gain.exponentialRampToValueAtTime(.0001, at + dur);
    o.connect(g); g.connect(out); o.start(at); o.stop(at + dur + .05);
  }
  function hiss(at, dur, peak, type, freq) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noiseBuf; f.type = type; f.frequency.value = freq;
    g.gain.setValueAtTime(peak, at); g.gain.exponentialRampToValueAtTime(.0001, at + dur);
    s.connect(f); f.connect(g); g.connect(out); s.start(at, Math.random() * .5, dur + .05);
  }

  /* Ce que joue un pas (double-croche) de chaque ambiance. n = pas dans la mesure (0 à 15), bar = mesure (0 à 3). */
  const PLAY = {
    calm(at, n, bar, len, [root, tri]) {
      if (n === 0) {
        /* Nappe : l'accord tenu toute la mesure, deux voix légèrement désaccordées */
        tri.forEach((iv, k) => { tone('sine', hz(root + 12 + iv), at, len * 16.5, .085, len * 3); tone('triangle', hz(root + 12 + iv) * 1.004, at, len * 16.5, .03, len * 4, 900 + k * 200); });
        tone('sine', hz(root), at, len * 16, .13, len * 2);
      }
      /* Quelques notes cristallines, jamais au même endroit deux mesures de suite */
      const spots = [[2, 2], [6, 1], [10, 0], [13, 2]][(n + bar) % 4];
      if ((n === spots[0] && bar % 2 === 0) || (n === 6 + bar && bar % 2 === 1)) tone('triangle', hz(root + 24 + tri[spots[1]]), at, len * 5, .05, .01, 2400);
      if (n === 12 && bar === 3) tone('sine', hz(root + 31), at, len * 6, .035, .02);
    },
    fight(at, n, bar, len, [root, tri]) {
      /* Basse en croches, grosse caisse sur les temps 1 et 3, charleston à contretemps, arpège en doubles-croches */
      if (n % 2 === 0) tone('sawtooth', hz(root + (n % 8 === 6 ? 12 : 0)), at, len * 1.7, .1, .008, 520);
      if (n === 0 || n === 8 || (n === 14 && bar === 3)) drum(at, 120, 44, .16, .34);
      if (n === 4 || n === 12) hiss(at, .09, .11, 'bandpass', 1900);
      if (n % 4 === 2) hiss(at, .035, .05, 'highpass', 7000);
      const up = [0, 1, 2, 1, 0, 2, 1, 2][(n + bar * 3) % 8];
      if (n % 2 === 1 || bar % 2 === 1) tone('triangle', hz(root + 24 + tri[up]), at, len * 1.4, .034, .006, 2600);
      if (n === 0) tri.forEach(iv => tone('sine', hz(root + 12 + iv), at, len * 15, .028, len * 2));
    },
    boss(at, n, bar, len, [root, tri]) {
      /* Basse martelée à l'octave, grosse caisse sur chaque temps, toms, accords dissonants */
      tone('sawtooth', hz(root + (n % 4 === 3 ? 12 : 0)), at, len * .95, .1, .005, 430 + (n % 4) * 60);
      if (n % 4 === 0) drum(at, 135, 40, .15, .4);
      if (n === 4 || n === 12) hiss(at, .12, .14, 'bandpass', 1500);
      if (n % 2 === 1) hiss(at, .03, .04, 'highpass', 8000);
      if (n === 13 || n === 15 || (bar === 3 && n >= 10)) drum(at, 190 - n * 4, 70, .11, .2);
      if (n === 0 || n === 10) tri.concat(bar % 2 ? [10] : [13]).forEach(iv => tone('square', hz(root + 24 + iv), at, len * (n ? 2.5 : 5), .017, .008, 1500));
      if (bar % 2 === 1 && n % 4 === 2) tone('triangle', hz(root + 36 + tri[(n >> 2) % 3]), at, len * 1.8, .03, .006, 3000);
    }
  };

  function schedule() {
    if (!ctx || !mood || hidden) return;
    const m = MOODS[mood], len = 60 / m.bpm / 4, target = volume() * m.level;
    out.gain.setTargetAtTime(target, ctx.currentTime, .25);
    if (!target) { nextAt = Math.max(nextAt, ctx.currentTime + .05); return; }
    if (nextAt < ctx.currentTime) nextAt = ctx.currentTime + .06;
    while (nextAt < ctx.currentTime + LOOK) {
      const n = step % 16, bar = Math.floor(step / 16) % 4;
      try { PLAY[mood](nextAt, n, bar, len, m.chords[bar]); } catch (e) {}
      step++; nextAt += len;
    }
  }
  function stopSynth() { if (timer) { clearInterval(timer); timer = null; } if (ctx && out) { try { out.gain.setTargetAtTime(0, ctx.currentTime, .12); } catch (e) {} } }
  function stopFile() { if (audio) { try { audio.pause(); } catch (e) {} audio = null; } }
  function startSynth() {
    if (!ready()) return;
    step = 0; nextAt = 0;
    if (!timer) timer = setInterval(schedule, TICK);
    schedule();
  }
  function start() {
    stopFile(); stopSynth();
    if (!mood || hidden) return;
    const file = 'dungeon_' + mood;
    if (TRACKS.has(file)) {
      try {
        const a = new Audio(DIR + file + '.mp3');
        a.loop = true; a.volume = volume(); audio = a;
        a.addEventListener('error', () => { if (audio === a) { audio = null; startSynth(); } });
        const p = a.play(); if (p && p.catch) p.catch(() => { if (audio === a) { audio = null; startSynth(); } });
        if (!timer) timer = setInterval(() => { if (audio) audio.volume = volume(); }, 400);
        return;
      } catch (e) { audio = null; }
    }
    startSynth();
  }
  /* Demande une ambiance ('calm', 'fight', 'boss') ou null pour couper */
  function play(name) {
    wanted = MOODS[name] ? name : null;
    if (wanted === mood && (timer || audio)) return;
    mood = wanted;
    if (!mood) { stopFile(); stopSynth(); return; }
    start();
  }
  const stop = () => play(null);
  function onVisibility() {
    hidden = document.hidden;
    if (hidden) { stopFile(); stopSynth(); } else if (wanted) { mood = wanted; start(); }
  }
  try { document.addEventListener('visibilitychange', onVisibility); } catch (e) {}

  /* Lignes à insérer dans Réglages (les curseurs sont gérés ici, la case Muet par le réglage générique de l'appli) */
  function settingsRows() {
    const row = (key, fr, en, value) => `<div class="srow col" data-st="${esc(T(fr, en))}"><span class="stx"><b>${T(fr, en)} <span class="muted" style="font-weight:500" data-dnjvl="${key}">${value} %</span></b></span><input type="range" min="0" max="100" step="5" value="${value}" data-dnjvol="${key}" style="--p:${value}%;margin:0"></div>`;
    return row('musicVol', 'Volume de la musique du Donjon', 'Dungeon music volume', setting('musicVol', 40)) + row('sfxVol', 'Volume des effets sonores', 'Sound effects volume', setting('sfxVol', 100))
      + sTog('audioMute', !!setting('audioMute', false), T('Couper le son du jeu', 'Mute game audio'), T('Musique et effets. Le bip de fin de repos n’est pas touché.', 'Music and effects. The end-of-rest beep is not affected.'));
  }
  try {
    document.addEventListener('input', e => {
      const t = e.target, key = t && t.dataset ? t.dataset.dnjvol : null;
      if (!key) return;
      S.settings[key] = +t.value; t.style.setProperty('--p', t.value + '%');
      const label = document.querySelector(`[data-dnjvl="${key}"]`); if (label) label.textContent = t.value + ' %';
      try { save(); } catch (err) {}
    });
  } catch (e) {}

  return {play, stop, settingsRows, MOODS, TRACKS, get mood() { return mood; }, get playing() { return !!(timer || audio) && !!mood && !hidden; }, volume};
})();

if (typeof module !== 'undefined') module.exports = RogueMusic;
