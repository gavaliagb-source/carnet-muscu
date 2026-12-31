/* Donjon roguelite : musique d'ambiance, 100 % instrumentale.
   Sept ambiances : calm (hall, carte, boutique, salles Mystère), camp (Feu de camp), fight (combat normal), elite (Élite), guardian (Gardien de l'étage 6),
   boss (Boss de l'étage 12 et Abîme), victory (écran de fin de run).
   v12.7 : un seul thème pour toute la run (music_run). Les ambiances ne changent plus de fichier : elles changent sa couleur (TONE), en douceur et
   sans jamais relancer la piste. Calme : un peu moins fort et filtre passe-bas plus fermé. Combat : la piste telle quelle. Élite, Gardien, Boss et
   Abîme : un peu plus de présence. Seule la fin de run a sa propre piste.
   Chaque fichier de assets/audio/ (listé dans TRACKS) joue en boucle avec un fondu enchaîné : la fin de la piste se fond dans son début.
   Changer de fichier fait aussi un fondu, et une piste reprend là où elle s'était arrêtée. Si un fichier manque ou ne se charge pas,
   une boucle synthétisée en Web Audio prend le relais : la musique ne bloque jamais le jeu.
   Réglages : S.settings.musicVol (0 à 100), S.settings.sfxVol (0 à 100), S.settings.audioMute. La musique se met en pause quand l'appli passe en arrière-plan. */
const RogueMusic = (() => {
  /* Fichier .mp3 de chaque ambiance, dans assets/audio/. Une ambiance sans fichier est synthétisée. */
  const TRACKS = {calm: 'music_run', camp: 'music_run', fight: 'music_run', elite: 'music_run', guardian: 'music_run', boss: 'music_run', victory: 'music_victoire'};
  /* Couleur de chaque ambiance : gain (1 = niveau normal), cut = fréquence du passe-bas en Hz, lift = dB de présence ajoutés autour de 2,8 kHz,
     bass = dB de poids ajoutés sous 110 Hz. v12.7.1 : calme nettement plus feutré (48 %, 1,4 kHz), tension plus perceptible (présence et poids).
     Un limiteur en sortie de bus garantit qu'aucune crête ne dépasse −2,85 dB, même au volume 100 % : la tension ne sature jamais. */
  const QUIET = {gain: .48, cut: 1400, lift: 0, bass: 0}, NORMAL = {gain: 1, cut: 18000, lift: 0, bass: 0}, TENSE = {gain: 1.12, cut: 20000, lift: 4, bass: 3};
  const TONE = {calm: QUIET, camp: QUIET, fight: NORMAL, elite: TENSE, guardian: TENSE, boss: TENSE, victory: NORMAL};
  const TONE_TIME = .35, LIMIT_TRIM = Math.pow(10, -1.71 / 20);
  /* SWAP : fondu entre deux ambiances. LOOP : fondu de la fin d'une piste vers son début. FILE_LEVEL : niveau des fichiers au volume 100 %. */
  const DIR = 'assets/audio/', LOOK = .35, TICK = 90, SWAP = .6, LOOP = 2.4, FILE_LEVEL = .8;
  const hz = midi => 440 * Math.pow(2, (midi - 69) / 12);
  /* Chaque ambiance : tempo, 4 accords (note de basse en MIDI et intervalles), et ce que joue chaque pas de double-croche */
  const MOODS = {
    calm: {bpm: 64, level: 1.3, chords: [[45, [0, 3, 7]], [41, [0, 4, 7]], [48, [0, 4, 7]], [43, [0, 4, 7]]]},
    fight: {bpm: 112, level: 1, chords: [[38, [0, 3, 7]], [38, [0, 3, 7]], [34, [0, 4, 7]], [36, [0, 4, 7]]]},
    boss: {bpm: 134, level: 1, chords: [[36, [0, 3, 6]], [36, [0, 3, 7]], [39, [0, 3, 7]], [35, [0, 3, 6]]]}
  };
  /* Ambiances sans partition à elles : en synthèse, le Gardien reprend celle du Boss et la fin de run celle du calme */
  const SYNTH = {calm: 'calm', camp: 'calm', fight: 'fight', elite: 'fight', guardian: 'boss', boss: 'boss', victory: 'calm'};
  let ctx = null, out = null, filter = null, bus = null, busCut = null, busLift = null, busBass = null, busEnd = null, noiseBuf = null, timer = null, mood = null, wanted = null, step = 0, nextAt = 0, hidden = false;
  /* decks : pour chaque ambiance, deux lecteurs du même fichier (le 2e sert au fondu de boucle). broken : fichiers qui n'ont pas pu se charger. */
  const decks = {}, broken = new Set();
  let fileTimer = null, synthOn = false, retry = null, loopWindow = LOOP;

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
      /* Bus des fichiers : passe-bas puis présence, réglés par l'ambiance (color) */
      bus = ctx.createGain(); bus.gain.value = 1;
      busCut = ctx.createBiquadFilter(); busCut.type = 'lowpass'; busCut.Q.value = .5; busCut.frequency.value = NORMAL.cut;
      busLift = ctx.createBiquadFilter(); busLift.type = 'peaking'; busLift.frequency.value = 2800; busLift.Q.value = .7; busLift.gain.value = 0;
      busBass = ctx.createBiquadFilter(); busBass.type = 'lowshelf'; busBass.frequency.value = 110; busBass.gain.value = 0;
      /* Limiteur : seuil −3 dB, rapport 20. Le compresseur Web Audio ajoute tout seul 1,71 dB de rattrapage avec ces réglages : busEnd les retire. */
      busEnd = ctx.createGain(); busEnd.gain.value = LIMIT_TRIM;
      bus.connect(busCut); busCut.connect(busLift); busLift.connect(busBass);
      try { const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -3; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = .003; lim.release.value = .15; busBass.connect(lim); lim.connect(busEnd); }
      catch (e) { busBass.connect(busEnd); busEnd.gain.value = 1; }
      busEnd.connect(ctx.destination);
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
    if (!synthOn) return;
    const key = SYNTH[mood] || 'calm', m = MOODS[key], len = 60 / m.bpm / 4, target = volume() * m.level;
    out.gain.setTargetAtTime(target, ctx.currentTime, .25);
    if (!target) { nextAt = Math.max(nextAt, ctx.currentTime + .05); return; }
    if (nextAt < ctx.currentTime) nextAt = ctx.currentTime + .06;
    while (nextAt < ctx.currentTime + LOOK) {
      const n = step % 16, bar = Math.floor(step / 16) % 4;
      try { PLAY[key](nextAt, n, bar, len, m.chords[bar]); } catch (e) {}
      step++; nextAt += len;
    }
  }
  function stopSynth() { synthOn = false; if (timer) { clearInterval(timer); timer = null; } if (ctx && out) { try { out.gain.setTargetAtTime(0, ctx.currentTime, .12); } catch (e) {} } }
  function startSynth() {
    if (!ready()) return;
    synthOn = true; step = 0; nextAt = 0;
    if (!timer) timer = setInterval(schedule, TICK);
    schedule();
  }

  /* ---------- Lecture des fichiers ---------- */
  /* Un lecteur : la balise audio, et si possible un gain Web Audio (sur iPhone, audio.volume ne se règle pas) */
  const toneOf = name => TONE[name] || NORMAL;
  /* Applique la couleur de l'ambiance au bus, en fondu. Sans Web Audio (vieux navigateur), seul le gain suit, par le volume du lecteur. */
  function color() {
    if (!ctx || !busCut) return;
    const k = toneOf(mood);
    try { busCut.frequency.setTargetAtTime(k.cut, ctx.currentTime, TONE_TIME); busLift.gain.setTargetAtTime(k.lift, ctx.currentTime, TONE_TIME); busBass.gain.setTargetAtTime(k.bass, ctx.currentTime, TONE_TIME); } catch (e) {}
  }
  /* Un effet sonore vient de partir : le bus de la musique baisse d'environ 7 dB en quelques millisecondes, puis remonte en un tiers de seconde.
     Pendant une cascade, les appels s'enchaînent et la musique reste en retrait jusqu'au dernier coup. */
  const DUCK = .45;
  let ducks = 0, duckEnd = 0;
  /* later = secondes avant que l'effet sonne (l'atterrissage d'un dé lancé) : la musique reste en retrait jusque-là */
  /* niveau de repos de la musique : un combat plein d'effets la veut plus basse (la Garde, 31 déc. 2026) ; 1 = normal */
  let fondV = 1;
  function fond(v) { fondV = v; try { if (bus) { bus.gain.cancelScheduledValues(ctx.currentTime); bus.gain.setTargetAtTime(v, ctx.currentTime, .3); } } catch (e) {} }
  function duck(later = 0) {
    if (!ctx || !bus || !mood || hidden) return;
    try { const now = ctx.currentTime; duckEnd = Math.max(duckEnd, now + Math.max(0, Math.min(2, later || 0)) + .2); bus.gain.cancelScheduledValues(now); bus.gain.setTargetAtTime(DUCK * fondV, now, .012); bus.gain.setTargetAtTime(fondV, duckEnd, .2); ducks++; } catch (e) {}
  }
  function player(name) {
    const a = typeof mkAudio === 'function' ? mkAudio(DIR + name + '.mp3') : new Audio(DIR + name + '.mp3'); /* 12.92 : ne coupe plus la musique du téléphone */
    a.preload = 'auto'; a.loop = false;
    const p = {a, g: null, level: 0, goal: 0, on: false};
    try { if (ready()) { const src = typeof mediaNode === 'function' ? mediaNode(ctx, a) : ctx.createMediaElementSource(a); p.g = ctx.createGain(); p.g.gain.value = 0; src.connect(p.g); p.g.connect(bus || ctx.destination); } } catch (e) { p.g = null; }
    if (!p.g) a.volume = 0;
    a.addEventListener('error', () => fail(name));
    return p;
  }
  const setLevel = (p, v) => { p.level = v; try { if (p.g) p.g.gain.value = v; else p.a.volume = Math.max(0, Math.min(1, v)); } catch (e) {} };
  function fail(name) {
    broken.add(name);
    const d = decks[name]; if (d) { d.forEach(p => { try { p.a.pause(); } catch (e) {} }); delete decks[name]; }
    if (TRACKS[mood] === name && !hidden) startSynth();
  }
  function begin(p, name) {
    p.on = true;
    let started;
    try { started = p.a.play(); } catch (e) { started = null; }
    /* Lecture refusée (aucun toucher récent) : on réessaie au prochain toucher de l'écran */
    if (started && started.catch) started.catch(err => {
      if (err && err.name === 'NotAllowedError') {
        p.on = false;
        if (!retry) { retry = () => { document.removeEventListener('pointerdown', retry, true); retry = null; if (mood && !hidden && !synthOn) start(); }; document.addEventListener('pointerdown', retry, true); }
      } else if (err && err.name !== 'AbortError') fail(name);
    });
  }
  function tickFiles() {
    const step = TICK / 1000, vol = volume() * FILE_LEVEL * toneOf(mood).gain;
    let alive = false;
    for (const [name, pair] of Object.entries(decks)) {
      const active = name === TRACKS[mood] && !hidden;
      pair.forEach((p, k) => {
        const other = pair[1 - k], a = p.a;
        /* Boucle : à l'approche de la fin, l'autre lecteur repart du début et les deux se croisent */
        if (active && p.on && p.goal > 0 && a.duration && a.currentTime > a.duration - loopWindow && !other.on) { other.a.currentTime = 0; other.goal = 1; begin(other, name); p.goal = 0; p.ending = true; }
        const want = active ? p.goal * vol : 0, speed = (p.ending ? step / LOOP : step / SWAP) * Math.max(vol, .2);
        if (p.level !== want) setLevel(p, p.level < want ? Math.min(want, p.level + speed) : Math.max(want, p.level - speed));
        if (p.on && p.level === 0 && want === 0 && (!active || p.ending)) { try { a.pause(); } catch (e) {} p.on = false; if (p.ending) { p.ending = false; try { a.currentTime = 0; } catch (e) {} } }
        if (p.on && a.ended) { p.on = false; p.ending = false; }
        if (p.on) alive = true;
      });
    }
    if (!alive && !(mood && decks[TRACKS[mood]])) { clearInterval(fileTimer); fileTimer = null; }
  }
  function startFile(name) {
    const pair = decks[name] || (decks[name] = [player(name), player(name)]);
    /* On reprend le lecteur qui jouait déjà cette piste, là où il s'était arrêté */
    const lead = pair.find(p => p.goal > 0 && !p.ending) || pair[0];
    pair.forEach(p => { if (p !== lead && !p.on) p.goal = 0; });
    lead.goal = 1; lead.ending = false;
    if (!lead.on) begin(lead, name);
    if (!fileTimer) fileTimer = setInterval(tickFiles, TICK);
  }
  const hasFile = name => !!TRACKS[name] && !broken.has(TRACKS[name]);
  function start() {
    stopSynth();
    if (!mood || hidden) return;
    if (hasFile(mood)) { try { startFile(TRACKS[mood]); color(); return; } catch (e) { broken.add(TRACKS[mood]); } }
    startSynth();
  }
  /* Demande une ambiance ('calm', 'fight', 'guardian', 'boss', 'victory') ou null pour couper */
  function play(name) {
    wanted = TRACKS[name] || SYNTH[name] ? name : null;
    if (wanted === mood && (synthOn || (mood && decks[TRACKS[mood]] && decks[TRACKS[mood]].some(p => p.on)))) return;
    mood = wanted;
    if (!mood) { stopSynth(); if (!fileTimer && Object.keys(decks).length) fileTimer = setInterval(tickFiles, TICK); return; }
    start();
  }
  const stop = () => play(null);
  function onVisibility() {
    hidden = document.hidden;
    if (hidden) { stopSynth(); for (const pair of Object.values(decks)) pair.forEach(p => { if (p.on) { try { p.a.pause(); } catch (e) {} p.on = false; setLevel(p, 0); } }); }
    else if (wanted) { mood = wanted; start(); }
  }
  try { document.addEventListener('visibilitychange', onVisibility); } catch (e) {}

  /* Lignes à insérer dans Réglages (les curseurs ; le son se coupe avec « Sons du jeu » de l'appli) */
  function settingsRows() {
    const row = (key, fr, en, value) => `<div class="srow col" data-st="${esc(T(fr, en))}"><span class="stx"><b>${T(fr, en)} <span class="muted" style="font-weight:500" data-dnjvl="${key}">${value} %</span></b></span><input type="range" min="0" max="100" step="5" value="${value}" data-dnjvol="${key}" style="--p:${value}%;margin:0"></div>`;
    return row('musicVol', 'Volume de la musique', 'Music volume', setting('musicVol', 40)) + row('sfxVol', 'Volume des effets sonores', 'Sound effects volume', setting('sfxVol', 100));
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

  /* Pour les tests et le diagnostic : ce qui joue en ce moment */
  const deck = () => mood ? decks[TRACKS[mood]] : null;
  const state = () => ({mood, source: !mood || hidden ? null : synthOn ? 'synth' : deck() && deck().some(p => p.on) ? 'file' : null,
    file: deck() ? TRACKS[mood] : null, time: deck() ? Math.max(...deck().map(p => p.on ? p.a.currentTime : 0)) : 0,
    level: deck() ? Math.max(...deck().map(p => p.level)) : 0, tone: {...toneOf(mood)}, cut: busCut ? Math.round(busCut.frequency.value) : null, lift: busLift ? +busLift.gain.value.toFixed(2) : null, bass: busBass ? +busBass.gain.value.toFixed(2) : null, players: Object.values(decks).flat().filter(p => p.on).length, broken: [...broken]});
  /* Tests : fait croire que la piste arrive à sa fin (fenêtre de boucle très large), pour vérifier le fondu de boucle sans attendre 2 minutes */
  const _loopWindow = seconds => { loopWindow = seconds == null ? LOOP : seconds; };
  const _reset = () => { for (const [name, pair] of Object.entries(decks)) { pair.forEach(p => { try { p.a.pause(); } catch (e) {} }); delete decks[name]; } broken.clear(); stopSynth(); mood = null; };
  return {play, stop, duck, fond, DUCK, get _ducks() { return ducks; }, get _busIn() { return bus; }, settingsRows, MOODS, TRACKS, TONE, FILE_LEVEL, LOOP, state, get _bus() { return busEnd; }, _loopWindow, _reset, get mood() { return mood; }, get playing() { const s = state(); return !!s.source; }, volume};
})();

if (typeof module !== 'undefined') module.exports = RogueMusic;
