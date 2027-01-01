/* Les mêmes sons synthétisés que dans l'appli (WebAudio), et la musique du donjon */
const Son = (() => {
  let c = null, m = null, mus = null, coupe = false;
  const ac = () => { if (!c) { c = new (window.AudioContext || window.webkitAudioContext)(); m = c.createGain(); m.gain.value = .55; m.connect(c.destination); } if (c.state === 'suspended') c.resume(); return c; };
  const env = (g, t, a, p, d) => { g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(p, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); };
  const osc = (ty, f0, f1, t, d, p, a = .004) => { const o = c.createOscillator(), g = c.createGain(); o.type = ty; o.frequency.setValueAtTime(f0, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + d); env(g, t, a, p, d); o.connect(g); g.connect(m); o.start(t); o.stop(t + a + d + .05); };
  const bruit = d => { const b = c.createBuffer(1, Math.ceil(c.sampleRate * d), c.sampleRate), x = b.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1; const s = c.createBufferSource(); s.buffer = b; return s; };
  const nz = (t, d, ty, f0, f1, q, p, a = .004) => { const s = bruit(d + .1), f = c.createBiquadFilter(), g = c.createGain(); f.type = ty; f.Q.value = q; f.frequency.setValueAtTime(f0, t); if (f1) f.frequency.exponentialRampToValueAtTime(f1, t + d); env(g, t, a, p, d); s.connect(f); f.connect(g); g.connect(m); s.start(t); s.stop(t + a + d + .1); };
  const S = {
    pose: (t, n) => { const f = 330 * Math.pow(2, n * 3 / 12); osc('triangle', f, f * 1.06, t, .1, .4, .002); nz(t, .02, 'highpass', 5000, 0, 1, .12); },
    retire: t => osc('triangle', 420, 240, t, .08, .3, .002), clic: t => { osc('triangle', 620, 420, t, .05, .3, .001); nz(t, .015, 'highpass', 6000, 0, 1, .2, .001); },
    saut: t => nz(t, .16, 'bandpass', 500, 2200, 1.2, .3, .03),
    fiole: t => { [2093, 2794, 3520].forEach((f, k) => osc('sine', f, f * .99, t + k * .012, .2, .09)); nz(t, .1, 'highpass', 5000, 0, 1, .35, .001); for (let i = 0; i < 5; i++) osc('sine', 260 + Math.random() * 200, 520 + Math.random() * 300, t + .08 + i * .06, .07, .2); },
    bombe: (t, k = 1) => { osc('sine', 130, 28, t, .5, .9 * k, .003); osc('triangle', 200, 45, t, .25, .4 * k); nz(t, .55, 'lowpass', 2600, 110, 1, .75 * k, .004); nz(t, .05, 'highpass', 4000, 0, 1, .35, .001); },
    horloge: t => { for (let i = 0; i < 4; i++) { osc('square', i % 2 ? 1250 : 1560, 900, t + i * .09, .02, .16, .001); nz(t + i * .09, .012, 'highpass', 6000, 0, 1, .2, .001); } [1319, 1760].forEach((f, k) => osc('sine', f, f, t + .36 + k * .06, .5, .14)); },
    enclume: t => { osc('sine', 120, 30, t, .4, .95, .003); [622, 1244, 1871, 2793].forEach((f, k) => osc('triangle', f, f * .995, t, .55 - k * .1, .2 - k * .035, .002)); nz(t, .05, 'highpass', 4500, 0, 1, .4, .001); nz(t + .02, .3, 'lowpass', 700, 100, 1, .5, .01); },
    fleche: (t, n = 0) => { const u = Math.pow(2, Math.min(n, 10) / 12); nz(t, .07, 'bandpass', 2600, 1100, 2, .4, .004); osc('sine', 220 * u, 70, t + .03, .12, .7, .002); osc('triangle', 1320 * u, 1300 * u, t + .03, .16, .12); },
    brise: t => { [1800, 2600, 3300, 4500].forEach((f, k) => osc('sine', f, f * .97, t + k * .02, .28, .1)); nz(t, .2, 'highpass', 3500, 0, 1, .5, .001); },
    bouclier: t => [392, 588, 884].forEach((f, k) => osc('triangle', f, f, t + k * .04, .35, .2)), soin: t => [523, 659, 784].forEach((f, k) => osc('sine', f, f, t + k * .07, .35, .2)),
    mal: t => { osc('sawtooth', 110, 46, t, .28, .32); osc('sine', 150, 42, t, .3, .9, .002); nz(t, .16, 'lowpass', 1600, 220, 1, .7, .001); }, grogne: t => { osc('sawtooth', 78, 128, t, .22, .2, .05); osc('sawtooth', 120, 58, t + .2, .35, .2, .02); nz(t, .5, 'bandpass', 420, 240, 1, .22, .06); },
    poison: t => { for (let i = 0; i < 4; i++) osc('sine', 200 + i * 60, 380 + i * 60, t + i * .05, .06, .22); }, bloque: t => { osc('square', 170, 120, t, .12, .2); osc('square', 130, 90, t + .12, .16, .2); },
    or: t => [1568, 2093, 2637].forEach((f, k) => osc('sine', f, f, t + k * .06, .2, .18)), relique: t => [523, 659, 784, 1047, 1319].forEach((f, k) => { osc('triangle', f, f, t + k * .07, .45, .18); osc('sine', f * 2, f * 2, t + k * .07, .3, .06); }),
    gagne: t => [[523, 0], [659, .12], [784, .24], [1047, .38], [784, .5], [1047, .62]].forEach(([f, d]) => { osc('triangle', f, f, t + d, .5, .22); osc('sine', f / 2, f / 2, t + d, .4, .16); }), perdu: t => [392, 330, 262, 196].forEach((f, k) => osc('triangle', f, f, t + k * .17, .55, .22)),
    rupture: t => { nz(t, .3, 'bandpass', 3000, 400, 2, .5, .002); osc('sawtooth', 500, 60, t, .3, .25); }
  };
  const musique = (q, vol = .32) => { const f = q === 'fin' ? 'son/music_victoire.mp3' : 'son/music_run.mp3'; if (!mus) { mus = new Audio(); mus.loop = true; } mus.volume = vol; mus.muted = coupe; if (!mus.src.endsWith(f)) mus.src = f; if (mus.paused) { const p = mus.play(); if (p) p.catch(() => {}); } };
  document.addEventListener('visibilitychange', () => { if (!mus) return; if (document.hidden) mus.pause(); else if (!coupe) mus.play().catch(() => {}); });
  return {joue: (n, x) => { if (coupe || !c) return; try { S[n](c.currentTime + .01, x); } catch (e) {} }, reveil: () => { try { ac(); } catch (e) {} }, musique, coupe: v => { if (v !== undefined) { coupe = v; if (mus) { mus.muted = v; } } return coupe; }};
})();
