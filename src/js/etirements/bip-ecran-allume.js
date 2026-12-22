/* ---------- Bip de fin de repos et écran allumé ---------- */
let actx = null, lastTick = -1, wakeLock = null;
function ensureAudio() {
  try {
    if (!actx) { const C = window.AudioContext || window.webkitAudioContext; if (C) actx = new C(); }
    if (actx && actx.state !== 'running' && actx.state !== 'closed') actx.resume();
  } catch (e) {}
}
document.addEventListener('pointerdown', ensureAudio, {passive: true});
document.addEventListener('touchend', ensureAudio, {passive: true});
document.addEventListener('visibilitychange', () => { if (!document.hidden) ensureAudio(); });
/* 12.92 : musiques « mélangées ». Un lecteur <audio> prend la main sur le son du téléphone (Android coupe Spotify, YouTube Music…).
   Avec S.settings.mixAudio (oui par défaut), les musiques de l'appli (Lo-Fi, ambiances de méditation, Village, Donjon) sont décodées
   et jouées par Web Audio, qui ne prend pas la main : la musique du téléphone continue. MixAudio imite ce que l'appli utilise d'un <audio>
   (src, loop, volume, play, pause, currentTime, duration, paused, ended, événements play / playing / pause / ended / timeupdate / error).
   Sortie : mediaNode(ctx, a) (à la place de ctx.createMediaElementSource). Cache : 2 pistes décodées au plus. */
const MIX_BUF = new Map();
const mixOn = () => { try { return S.settings.mixAudio !== false; } catch (e) { return true; } };
function mixAmbient() { try { if (navigator.audioSession) navigator.audioSession.type = mixOn() ? 'ambient' : 'auto'; } catch (e) {} }
function mixBuf(ctx, src) {
  let e = MIX_BUF.get(src);
  if (e) { MIX_BUF.delete(src); MIX_BUF.set(src, e); return e; }
  e = fetch(src).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.arrayBuffer(); }).then(b => new Promise((res, rej) => { const q = ctx.decodeAudioData(b, res, rej); if (q && q.then) q.then(res, rej); }));
  MIX_BUF.set(src, e); e.catch(() => { if (MIX_BUF.get(src) === e) MIX_BUF.delete(src); });
  while (MIX_BUF.size > 2) MIX_BUF.delete(MIX_BUF.keys().next().value);
  return e;
}
class MixAudio {
  constructor(src) { this.isMix = true; this.preload = 'auto'; this.$loop = false; this.$vol = 1; this.$ev = {}; this.$buf = null; this.$n = null; this.$t0 = 0; this.$off = 0; this.$tu = 0; this.$wired = false; this.$g = null; this.$src = ''; this.paused = true; this.ended = false; this.error = null; if (src) this.src = src; }
  $ctx() { ensureAudio(); return actx; }
  $gain() { const c = this.$ctx(); if (!c) return null; if (!this.$g) { this.$g = c.createGain(); this.$g.gain.value = this.$vol; } return this.$g; }
  $emit(t) { (this.$ev[t] || []).slice().forEach(f => { try { f.call(this, {type: t, target: this}); } catch (e) {} }); }
  addEventListener(t, f) { (this.$ev[t] = this.$ev[t] || []).push(f); }
  removeEventListener(t, f) { this.$ev[t] = (this.$ev[t] || []).filter(x => x !== f); }
  get src() { return this.$src; }
  set src(v) { this.$stop(); this.$src = String(v || ''); this.$buf = null; this.$off = 0; this.ended = false; this.paused = true; if (this.$src && this.preload !== 'none') this.$load().catch(() => {}); }
  getAttribute(k) { return k === 'src' ? this.$src || null : null; }
  removeAttribute(k) { if (k === 'src') this.src = ''; }
  load() {}
  get loop() { return this.$loop; }
  set loop(v) { this.$loop = !!v; if (this.$n) try { this.$n.loop = this.$loop; } catch (e) {} }
  get volume() { return this.$vol; }
  set volume(v) { this.$vol = Math.max(0, Math.min(1, +v || 0)); if (this.$g) try { this.$g.gain.value = this.$vol; } catch (e) {} }
  get duration() { return this.$buf ? this.$buf.duration : NaN; }
  get currentTime() { if (!this.$n || !this.$buf) return this.$off; const t = this.$ctx().currentTime - this.$t0, d = this.$buf.duration; return this.$loop ? t % d : Math.min(t, d); }
  set currentTime(v) { const t = Math.max(0, +v || 0); if (this.$n) { this.$stop(); this.$off = t; this.$start(); } else this.$off = t; }
  $load() {
    const c = this.$ctx(), src = this.$src; if (!c || !src) return Promise.reject(new Error('audio'));
    return mixBuf(c, src).then(b => { if (this.$src === src) { this.$buf = b; this.$emit('loadedmetadata'); this.$emit('canplay'); } return b; }, err => { if (this.$src === src) { this.error = err; this.$emit('error'); } throw err; });
  }
  $start() {
    const c = this.$ctx(), g = this.$gain(), b = this.$buf; if (!c || !g || !b) return;
    if (!this.$wired) { g.connect(c.destination); this.$wired = true; }
    const n = c.createBufferSource(); n.buffer = b; n.loop = this.$loop; n.connect(g);
    const off = this.$off >= b.duration ? 0 : this.$off; n.start(0, off); this.$t0 = c.currentTime - off; this.$n = n;
    n.onended = () => { if (this.$n !== n) return; this.$n = null; this.$off = b.duration; this.paused = true; this.ended = true; clearInterval(this.$tu); this.$emit('pause'); this.$emit('ended'); };
    clearInterval(this.$tu); this.$tu = setInterval(() => this.$emit('timeupdate'), 250); this.$emit('playing');
  }
  $stop() { const n = this.$n; this.$n = null; clearInterval(this.$tu); if (n) { try { n.onended = null; n.stop(); } catch (e) {} try { n.disconnect(); } catch (e) {} } }
  play() {
    if (!this.paused && this.$n) return Promise.resolve();
    if (this.ended) { this.$off = 0; this.ended = false; }
    this.paused = false; this.$emit('play');
    const go = () => { if (!this.paused && !this.$n) this.$start(); };
    if (this.$buf) { go(); return Promise.resolve(); }
    return this.$load().then(go, err => { this.paused = true; this.$emit('pause'); throw err; });
  }
  pause() { if (this.paused) return; this.$off = this.currentTime; this.$stop(); this.paused = true; this.$emit('pause'); }
}
/* Nouveau lecteur de musique : mélangé (Web Audio) ou <audio> classique selon le réglage */
function mkAudio(src) { mixAmbient(); const C = window.AudioContext || window.webkitAudioContext; if (mixOn() && C && window.fetch) return new MixAudio(src || ''); const a = new Audio(); if (src) a.src = src; return a; }
function mediaNode(ctx, a) { if (a && a.isMix) { const g = a.$gain(); a.$wired = true; return g; } return ctx.createMediaElementSource(a); }
const SOUNDS = {
  classique: {fr: 'Classique', en: 'Classic', w: 'sine', tick: [660, 0.1], fin: [[880, 0, 0.18], [880, 0.25, 0.18], [1320, 0.5, 0.35]]},
  doux: {fr: 'Doux', en: 'Soft', w: 'triangle', tick: [520, 0.12], fin: [[660, 0, 0.3], [784, 0.3, 0.3], [988, 0.6, 0.6]]},
  cloche: {fr: 'Cloche', en: 'Bell', w: 'sine', tick: [1046, 0.25], fin: [[1568, 0, 1.0], [1175, 0.4, 1.4]]},
  digital: {fr: 'Montre digitale', en: 'Digital watch', w: 'square', tick: [1000, 0.06], fin: [[2000, 0, 0.08], [2000, 0.15, 0.08], [2000, 0.3, 0.08], [2000, 0.45, 0.08]], k: 0.35},
  alarme: {fr: 'Alarme', en: 'Alarm', w: 'sawtooth', tick: [900, 0.1], fin: [[1200, 0, 0.25], [900, 0.3, 0.25], [1200, 0.6, 0.25], [900, 0.9, 0.25]], k: 0.45},
  arcade: {fr: 'Arcade', en: 'Arcade', w: 'square', tick: [440, 0.08], fin: [[523, 0, 0.12], [659, 0.12, 0.12], [784, 0.24, 0.12], [1046, 0.36, 0.35]], k: 0.35}};
const snd = () => SOUNDS[S.settings.beepSnd] || SOUNDS.classique;
const bvol = () => Math.min(1.8, Math.max(0, (S.settings.beepVol ?? 70) / 100 * 1.8)) * (snd().k || 1);
function playSnd(final, t, push) {
  const s = snd(), f = push ? schedTone : tone;
  if (final) s.fin.forEach(([fr, o, d]) => f(fr, t + o, d, Math.min(0.99, 0.55 * bvol()), s.w));
  else f(s.tick[0], t, s.tick[1], Math.min(0.99, 0.3 * bvol()), s.w);
}
function tone(freq, at, dur, vol, wave) {
  const o = actx.createOscillator(), g = actx.createGain();
  o.type = wave || 'sine'; o.frequency.value = freq; vol = Math.max(0.0002, vol);
  g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(vol, at + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  o.connect(g); g.connect(actx.destination); o.start(at); o.stop(at + dur + 0.02);
}
function beep(final) {
  if (S.settings.sound === false || !actx) return;
  try {
    const t = actx.currentTime;
    playSnd(!!final, t, false);
  } catch (e) {}
}
async function syncWake() {
  const want = !!S.active && S.settings.wake === true && !document.hidden;
  try {
    if (want && !wakeLock && 'wakeLock' in navigator) { wakeLock = await navigator.wakeLock.request('screen'); wakeLock.addEventListener('release', () => { wakeLock = null; }); }
    else if (!want && wakeLock) { await wakeLock.release(); wakeLock = null; }
  } catch (e) {}
}
document.addEventListener('visibilitychange', syncWake);

